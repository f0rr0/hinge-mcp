import { randomUUID } from "node:crypto";
import { closeSync, lstatSync, mkdirSync, openSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join } from "node:path";
import * as z from "zod";

export const id = z.string().regex(/^[a-zA-Z0-9_-]{1,256}$/);
export const sendId = z.uuid();
export const bubbles = z
  .array(
    z.strictObject({
      text: z
        .string()
        .max(2_000)
        .refine((value) => Boolean(value.trim()), "Enter a message"),
      quote_id: id.optional(),
    }),
  )
  .min(1)
  .max(4);

const intentSchema = z.strictObject({
  profile_id: id,
  conversation_id: id,
  head_id: id.nullable(),
  source: z.string().regex(/^[a-f0-9]{64}$/),
  bubbles,
  quote_previews: z.array(z.string().nullable()),
});

export type Intent = z.infer<typeof intentSchema>;
export class HingeMcpError extends Error {}

const states = z.enum([
  "draft",
  "approved",
  "ready",
  "cancelled",
  "stale",
  "sending",
  "sent",
  "attention",
  "reviewed",
]);
const ackSchema = z.strictObject({
  message_id: id,
  created_at: z.string().regex(/^[0-9]+$/),
});
type Ack = z.infer<typeof ackSchema>;

const recordSchema = z.object({
  id: sendId,
  profile_id: id,
  status: states,
  expires_at: z.number(),
  intent: z.string().transform((value) => intentSchema.parse(JSON.parse(value))),
  request_ids: z.string().transform((value) => z.array(sendId).parse(JSON.parse(value))),
  acknowledgments: z.string().transform((value) => z.array(ackSchema).parse(JSON.parse(value))),
  attempted_at: z.number().nullable(),
  pid: z.number().nullable(),
  reason: z.string().nullable(),
});

export type Send = z.infer<typeof recordSchema>;

export function report(row: Send) {
  return {
    send_id: row.id,
    profile_id: row.profile_id,
    conversation_id: row.intent.conversation_id,
    status: row.status,
    valid_until: new Date(row.expires_at).toISOString(),
    confirmed: row.acknowledgments.length,
    acknowledgments: row.acknowledgments,
    recipient_delivery: "unknown",
    reason: row.reason,
  };
}

function isRunning(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "ESRCH";
  }
}

type SqlParameter = string | number;
type JournalDatabase = {
  close(): void;
  exec(sql: string): void;
  prepare(sql: string): {
    get(...parameters: SqlParameter[]): unknown;
    run(...parameters: SqlParameter[]): unknown;
  };
};

const require = createRequire(import.meta.url);

function openJournal(path: string): JournalDatabase {
  if (process.versions.bun) {
    const { Database } = require("bun:sqlite") as typeof import("bun:sqlite");
    return new Database(path, { strict: true });
  }
  const sqlite = process.getBuiltinModule?.("node:sqlite");
  if (!sqlite) throw new HingeMcpError("Use Node.js 22.13 or later to open the send journal");
  return new sqlite.DatabaseSync(path);
}

export class SendStore {
  #db: JournalDatabase;

  constructor(directory: string, account: string) {
    if (!isAbsolute(directory)) throw new HingeMcpError("Use an absolute state directory");
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const owner = process.getuid?.();
    const local = lstatSync(directory);
    if (!local.isDirectory() || local.mode & 0o077 || local.uid !== owner) {
      throw new HingeMcpError("The state directory must be private and owned by this user");
    }
    const path = join(directory, "hinge-ts-mcp.sqlite");
    try {
      closeSync(openSync(path, "wx", 0o600));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    const existing = lstatSync(path);
    if (
      !existing.isFile() ||
      existing.nlink !== 1 ||
      existing.mode & 0o077 ||
      existing.uid !== owner
    ) {
      throw new HingeMcpError("The send journal must be a private regular file");
    }
    this.#db = openJournal(path);
    try {
      this.#db.exec("PRAGMA busy_timeout = 1000; PRAGMA synchronous = FULL;");
      this.#immediate(() => {
        this.#db.exec(`
          CREATE TABLE IF NOT EXISTS account (singleton INTEGER PRIMARY KEY CHECK (singleton = 1), id TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS sends (
            id TEXT PRIMARY KEY NOT NULL,
            profile_id TEXT NOT NULL,
            status TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            intent TEXT NOT NULL,
            request_ids TEXT NOT NULL,
            acknowledgments TEXT NOT NULL DEFAULT '[]',
            attempted_at INTEGER,
            pid INTEGER,
            reason TEXT
          );
        `);
        this.#db.prepare("INSERT OR IGNORE INTO account VALUES (1, ?)").run(account);
        const bound = this.#db.prepare("SELECT id FROM account").get() as
          | { id: string }
          | undefined;
        if (bound?.id !== account)
          throw new HingeMcpError("This journal belongs to another account");
      });
    } catch (error) {
      this.close();
      throw error;
    }
  }

  #immediate<T>(action: () => T): T {
    this.#db.exec("BEGIN IMMEDIATE");
    try {
      const value = action();
      this.#db.exec("COMMIT");
      return value;
    } catch (error) {
      try {
        this.#db.exec("ROLLBACK");
      } catch {
        // SQLite can already have rolled back after an I/O or disk-full error.
      }
      throw error;
    }
  }

  close() {
    this.#db.close();
  }

  find(id: string): Send | undefined {
    const row = this.#db.prepare("SELECT * FROM sends WHERE id = ?").get(id);
    return row ? recordSchema.parse(row) : undefined;
  }

  get(id: string): Send {
    const row = this.find(id);
    if (!row) throw new HingeMcpError("Unknown send ID");
    return row;
  }

  stage(id: string, intent: Intent, expiresAt: number) {
    const requestIds = intent.bubbles.map(() => randomUUID());
    this.#db
      .prepare(
        "INSERT INTO sends (id, profile_id, status, expires_at, intent, request_ids) VALUES (?, ?, 'ready', ?, ?, ?) ON CONFLICT(id) DO NOTHING",
      )
      .run(
        id,
        intent.profile_id,
        expiresAt,
        JSON.stringify(intentSchema.parse(intent)),
        JSON.stringify(requestIds),
      );
    return this.get(id);
  }

  stale(approval: string) {
    this.#db
      .prepare(
        "UPDATE sends SET status = 'stale', reason = 'The conversation changed. Review a new draft.' WHERE id = ? AND status = 'ready'",
      )
      .run(approval);
    return this.get(approval);
  }

  checkReady(approval: string, now: number) {
    const row = this.get(approval);
    if (row.status !== "ready" || row.expires_at <= now) {
      throw new HingeMcpError("The send request is no longer current");
    }
    const blocked = this.#db
      .prepare("SELECT 1 FROM sends WHERE status IN ('sending', 'attention')")
      .get();
    if (blocked) throw new HingeMcpError("An earlier send needs local reconciliation");
    const latest = this.#db
      .prepare(
        "SELECT profile_id, attempted_at FROM sends WHERE attempted_at IS NOT NULL ORDER BY attempted_at DESC LIMIT 1",
      )
      .get() as { profile_id: string; attempted_at: number } | undefined;
    if (latest && latest.profile_id !== row.profile_id && now - latest.attempted_at < 60_000) {
      throw new HingeMcpError("Wait 60 seconds between sends to different recipients");
    }
    const replay = this.#db
      .prepare("SELECT 1 FROM sends WHERE intent = ? AND attempted_at IS NOT NULL")
      .get(JSON.stringify(row.intent));
    if (replay) throw new HingeMcpError("This exact turn already has a recorded attempt");
    return row;
  }

  claim(approval: string, now: number) {
    return this.#immediate(() => {
      this.checkReady(approval, now);
      // Commit the attempt and its stable native IDs before any send RPC.
      this.#db
        .prepare("UPDATE sends SET status = 'sending', attempted_at = ?, pid = ? WHERE id = ?")
        .run(now, process.pid, approval);
      return this.get(approval);
    });
  }

  acknowledge(approval: string, index: number, ack: Ack, now: number) {
    const row = this.get(approval);
    if (
      row.status !== "sending" ||
      row.acknowledgments.length !== index ||
      index >= row.intent.bubbles.length ||
      row.acknowledgments.some((previous) => previous.message_id === ack.message_id)
    ) {
      throw new HingeMcpError("Could not verify the acknowledgment against the active attempt");
    }
    const acknowledgments = [...row.acknowledgments, ackSchema.parse(ack)];
    const status = acknowledgments.length === row.intent.bubbles.length ? "sent" : "sending";
    this.#db
      .prepare("UPDATE sends SET status = ?, acknowledgments = ?, attempted_at = ? WHERE id = ?")
      .run(status, JSON.stringify(acknowledgments), now, approval);
  }

  attention(approval: string, reason: string, now: number) {
    this.#db
      .prepare(
        "UPDATE sends SET status = 'attention', reason = ?, attempted_at = ? WHERE id = ? AND status = 'sending'",
      )
      .run(reason, now, approval);
    return this.get(approval);
  }

  reconcile(approval: string) {
    return this.#immediate(() => {
      const row = this.get(approval);
      if (
        row.status !== "attention" &&
        !(row.status === "sending" && row.pid && !isRunning(row.pid))
      ) {
        throw new HingeMcpError("Only an interrupted or uncertain attempt can be reconciled");
      }
      this.#db
        .prepare(
          "UPDATE sends SET status = 'reviewed', reason = COALESCE(reason, 'Interrupted attempt reviewed locally') WHERE id = ?",
        )
        .run(approval);
      return this.get(approval);
    });
  }
}
