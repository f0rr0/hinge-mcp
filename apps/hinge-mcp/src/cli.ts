#!/usr/bin/env -S bun --no-env-file
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, open, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { type GrpcPort, HingeClient, loadSession, newSession, saveSession } from "hinge-sdk";
import { Account } from "./account";
import { createServer } from "./server";
import { type Approval, approvalId, HingeMcpError, id, report, SendStore } from "./store";

const usage = `Usage:
  hinge-mcp
  hinge-mcp login
  hinge-mcp approve|cancel|reconcile APPROVAL_ID

Options:
  --session /absolute/session.json  Default: ~/.config/hinge-mcp/session.json
  --account ID                     Require this Hinge account
  --state-dir /absolute/directory   Default: ~/.local/state/hinge-ts-mcp/ACCOUNT
  --chat-port 443|50051             Default: 50051
  --presence-port 443|50051         Default: 50051
`;

function port(value: string | undefined): GrpcPort {
  if (value === undefined || value === "50051") return 50051;
  if (value === "443") return 443;
  throw new HingeMcpError("Use native gRPC port 443 or 50051");
}

async function readLocalSession(path: string) {
  try {
    return await loadSession(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new HingeMcpError("Could not read the session. Use a private, owner-only session file.");
  }
}

async function login(path: string, expectedAccount: string | undefined) {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new HingeMcpError("Run hinge-mcp login in an interactive terminal");
  const previous = await readLocalSession(path);
  const boundAccount = previous?.auth?.identityId ?? expectedAccount;
  if (expectedAccount && boundAccount !== expectedAccount)
    throw new HingeMcpError("The saved session belongs to a different Hinge account");

  const session = previous ?? newSession();
  const client = new HingeClient({
    session: {
      ...session,
      device: { ...session.device, sessionId: randomUUID() },
      auth: null,
      cookies: [],
    },
  });
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  let saved = previous;
  const persist = async () => {
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    const lockPath = `${path}.login.lock`;
    const lock = await open(lockPath, "wx", 0o600);
    try {
      const current = await readLocalSession(path);
      if (JSON.stringify(current) !== JSON.stringify(saved))
        throw new HingeMcpError("The session file changed during sign-in");
      saved = client.snapshot();
      await saveSession(path, saved);
    } finally {
      await lock.close();
      await rm(lockPath);
    }
  };
  try {
    const phone = (await terminal.question("Hinge phone number with country code: ")).trim();
    await client.signInWithSms(phone, async () => {
      if (!previous?.auth) await persist();
      return terminal.question("Hinge SMS code: ");
    });
    const account = client.snapshot().auth?.identityId;
    if (!id.safeParse(account).success || (boundAccount && account !== boundAccount))
      throw new HingeMcpError("The sign-in does not match the expected Hinge account");
    const { data } = await client.read("getSelfProfile");
    if (data.userId !== account)
      throw new HingeMcpError("The Hinge profile does not match the signed-in account");
    await persist();
    console.log("Signed in to Hinge. You can now start hinge-mcp.");
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unexpected error";
    throw new HingeMcpError(`Could not sign in. ${reason}`);
  } finally {
    terminal.close();
    client.close();
  }
}

async function confirm(action: "approve" | "reconcile", account: string, row: Approval) {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new HingeMcpError("Approval and reconciliation require an interactive terminal");
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const value = {
      account_id: account,
      ...report(row),
      bubbles: row.intent.bubbles.map((bubble, index) => ({
        ...bubble,
        quoted_text: row.intent.quote_previews[index],
      })),
    };
    console.log(
      JSON.stringify(value, null, 2).replace(/[\p{Cf}\p{Cc}]/gu, (char) =>
        char === "\n" ? char : `\\u{${char.codePointAt(0)?.toString(16)}}`,
      ),
    );
    if (action === "reconcile") {
      console.log(
        "Check the exact conversation in Hinge first. This clears the local pause and preserves the original attempt and its acknowledgments.",
      );
    }
    const phrase = `${action} ${randomBytes(3).toString("hex")}`;
    if ((await terminal.question(`Type "${phrase}" to confirm: `)).trim() !== phrase)
      throw new HingeMcpError("Confirmation did not match");
  } finally {
    terminal.close();
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      account: { type: "string" },
      session: { type: "string" },
      "state-dir": { type: "string" },
      "chat-port": { type: "string" },
      "presence-port": { type: "string" },
      "enable-sends": { type: "boolean" }, // Accepted by existing client configurations.
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (process.platform === "win32") throw new HingeMcpError("Use this build on macOS or Linux");
  process.umask(0o077);
  const path = values.session ?? join(homedir(), ".config", "hinge-mcp", "session.json");
  if (!isAbsolute(path)) throw new HingeMcpError("Use an absolute session file with --session");
  if (values.account !== undefined && !id.safeParse(values.account).success)
    throw new HingeMcpError("Supply the exact Hinge account identity with --account");

  const [command, approval] = positionals;
  if (command === "login") {
    if (positionals.length !== 1) throw new HingeMcpError("Run hinge-mcp login in your terminal");
    await login(path, values.account);
    return;
  }
  const account = id.safeParse(values.account ?? (await readLocalSession(path))?.auth?.identityId);
  if (!account.success) throw new HingeMcpError("Sign in first with hinge-mcp login");
  const accountId = account.data;
  // Keep the existing journal path so renaming the command preserves send history.
  const directory =
    values["state-dir"] ?? join(homedir(), ".local", "state", "hinge-ts-mcp", accountId);
  if (!isAbsolute(directory)) throw new HingeMcpError("Use an absolute state directory");
  if (command) {
    if (
      (command !== "approve" && command !== "cancel" && command !== "reconcile") ||
      positionals.length !== 2 ||
      !approval ||
      !approvalId.safeParse(approval).success
    )
      throw new HingeMcpError("Use approve, cancel or reconcile with an exact approval ID");
    const store = new SendStore(directory, accountId);
    try {
      if (command !== "cancel") await confirm(command, accountId, store.get(approval));
      const result =
        command === "approve"
          ? store.approve(approval, Date.now())
          : command === "cancel"
            ? store.cancel(approval)
            : store.reconcile(approval);
      console.log(JSON.stringify(report(result)));
    } finally {
      store.close();
    }
    return;
  }

  const grpc = { chatPort: port(values["chat-port"]), presencePort: port(values["presence-port"]) };
  let journal: SendStore | undefined;
  const store = () => (journal ??= new SendStore(directory, accountId));
  const hinge = new Account(
    accountId,
    async (signal) => {
      const session = await readLocalSession(path);
      if (!session?.auth) throw new HingeMcpError("Sign in first with hinge-mcp login");
      if (session.auth.identityId !== accountId) {
        throw new HingeMcpError("The SDK session does not belong to the configured account");
      }
      if (session.auth.expires && Date.parse(session.auth.expires) <= Date.now())
        throw new HingeMcpError("The Hinge session expired. Run hinge-mcp login and reconnect.");
      const client = new HingeClient({ session, grpc });
      try {
        const { data } = await client.read("getSelfProfile", { signal });
        if (data.userId !== accountId)
          throw new Error("The native account differs from the configured account");
        return client;
      } catch (error) {
        client.close();
        throw error;
      }
    },
    store,
  );
  const server = createServer(hinge, store);
  server.server.onclose = () => {
    hinge.close();
    journal?.close();
  };
  await server.connect(new StdioServerTransport());
}

await main().catch((error) => {
  console.error(
    error instanceof HingeMcpError
      ? error.message
      : "Could not start hinge-mcp. Use --help to check arguments.",
  );
  process.exitCode = 1;
});
