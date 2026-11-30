import { Database } from "bun:sqlite";
import { randomUUID } from "node:crypto";
import { closeSync, lstatSync, mkdirSync, openSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import * as z from "zod";

export const id = z.string().regex(/^[a-zA-Z0-9_-]{1,256}$/);
export const approvalId = z.uuid();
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
  id: approvalId,
  profile_id: id,
  status: states,
  expires_at: z.number(),
  intent: z.string().transform((value) => intentSchema.parse(JSON.parse(value))),
  request_ids: z.string().transform((value) => z.array(approvalId).parse(JSON.parse(value))),
  acknowledgments: z.string().transform((value) => z.array(ackSchema).parse(JSON.parse(value))),
  attempted_at: z.number().nullable(),
  pid: z.number().nullable(),
  reason: z.string().nullable(),
});

export type Approval = z.infer<typeof recordSchema>;

export function report(row: Approval) {
  return {
    approval_id: row.id,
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

export class SendStore {
  #db: Database;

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
      throw new HingeMcpError("The approval journal must be a private regular file");
    }
    this.#db = new Database(path, { strict: true });
    try {
      this.#db.exec("PRAGMA busy_timeout = 1000; PRAGMA synchronous = FULL;");
      this.#db
        .transaction(() => {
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
          this.#db.run("INSERT OR IGNORE INTO account VALUES (1, ?)", [account]);
          const bound = this.#db.query<{ id: string }, []>("SELECT id FROM account").get();
          if (bound?.id !== account)
            throw new HingeMcpError("This journal belongs to another account");
        })
        .immediate();
    } catch (error) {
      this.close();
      throw error;
    }
  }

  close() {
    this.#db.close();
  }

  get(approval: string): Approval {
    const row = this.#db.query("SELECT * FROM sends WHERE id = ?").get(approval);
    if (!row) throw new HingeMcpError("Unknown approval ID");
    return recordSchema.parse(row);
  }

  prepare(intent: Intent, expiresAt: number) {
    const approval = randomUUID();
    const requestIds = intent.bubbles.map(() => randomUUID());
    this.#db.run(
      "INSERT INTO sends (id, profile_id, status, expires_at, intent, request_ids) VALUES (?, ?, 'draft', ?, ?, ?)",
      [
        approval,
        intent.profile_id,
        expiresAt,
        JSON.stringify(intentSchema.parse(intent)),
        JSON.stringify(requestIds),
      ],
    );
    return this.get(approval);
  }

  queue(now: number) {
    return this.#db
      .query("SELECT * FROM sends WHERE status = 'approved' AND expires_at > ? ORDER BY rowid")
      .all(now)
      .map((row) => recordSchema.parse(row));
  }

  approve(approval: string, now: number) {
    if (
      !this.#db.run(
        "UPDATE sends SET status = 'approved' WHERE id = ? AND status = 'draft' AND expires_at > ?",
        [approval, now],
      ).changes
    ) {
      throw new HingeMcpError("The draft expired or is no longer awaiting approval");
    }
    return this.get(approval);
  }

  cancel(approval: string) {
    if (
      !this.#db.run(
        "UPDATE sends SET status = 'cancelled' WHERE id = ? AND status IN ('draft', 'approved')",
        [approval],
      ).changes
    ) {
      throw new HingeMcpError("The draft is no longer cancellable");
    }
    return this.get(approval);
  }

  stale(approval: string) {
    this.#db.run(
      "UPDATE sends SET status = 'stale', reason = 'The conversation changed. Review a new draft.' WHERE id = ? AND status = 'approved'",
      [approval],
    );
    return this.get(approval);
  }

  checkReady(approval: string, now: number) {
    const row = this.get(approval);
    if (row.status !== "approved" || row.expires_at <= now) {
      throw new HingeMcpError("A current terminal-approved send is required");
    }
    const blocked = this.#db
      .query("SELECT 1 FROM sends WHERE status IN ('sending', 'attention')")
      .get();
    if (blocked) throw new HingeMcpError("An earlier send needs local reconciliation");
    const latest = this.#db
      .query<{ profile_id: string; attempted_at: number }, []>(
        "SELECT profile_id, attempted_at FROM sends WHERE attempted_at IS NOT NULL ORDER BY attempted_at DESC LIMIT 1",
      )
      .get();
    if (latest && latest.profile_id !== row.profile_id && now - latest.attempted_at < 60_000) {
      throw new HingeMcpError("Wait 60 seconds between sends to different recipients");
    }
    const replay = this.#db
      .query("SELECT 1 FROM sends WHERE intent = ? AND attempted_at IS NOT NULL")
      .get(JSON.stringify(row.intent));
    if (replay) throw new HingeMcpError("This exact turn already has a recorded attempt");
    return row;
  }

  claim(approval: string, now: number) {
    return this.#db
      .transaction(() => {
        this.checkReady(approval, now);
        // Commit the attempt and its stable native IDs before any send RPC.
        this.#db.run(
          "UPDATE sends SET status = 'sending', attempted_at = ?, pid = ? WHERE id = ?",
          [now, process.pid, approval],
        );
        return this.get(approval);
      })
      .immediate();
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
    this.#db.run(
      "UPDATE sends SET status = ?, acknowledgments = ?, attempted_at = ? WHERE id = ?",
      [status, JSON.stringify(acknowledgments), now, approval],
    );
  }

  attention(approval: string, reason: string, now: number) {
    this.#db.run(
      "UPDATE sends SET status = 'attention', reason = ?, attempted_at = ? WHERE id = ? AND status = 'sending'",
      [reason, now, approval],
    );
    return this.get(approval);
  }

  reconcile(approval: string) {
    return this.#db
      .transaction(() => {
        const row = this.get(approval);
        if (
          row.status !== "attention" &&
          !(row.status === "sending" && row.pid && !isRunning(row.pid))
        ) {
          throw new HingeMcpError("Only an interrupted or uncertain attempt can be reconciled");
        }
        this.#db.run(
          "UPDATE sends SET status = 'reviewed', reason = COALESCE(reason, 'Interrupted attempt reviewed locally') WHERE id = ?",
          [approval],
        );
        return this.get(approval);
      })
      .immediate();
  }
}
