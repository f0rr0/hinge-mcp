#!/usr/bin/env -S bun --no-env-file
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { type GrpcPort, HingeClient, loadSession } from "hinge-sdk";
import { Account } from "./account";
import { createServer } from "./server";
import { type Approval, approvalId, HingeMcpError, id, report, SendStore } from "./store";

const usage = `Usage:
  hinge-mcp --account ID --session /absolute/session.json [--enable-sends]
  hinge-mcp --account ID approve|cancel|reconcile APPROVAL_ID

Options:
  --state-dir /absolute/directory   Default: ~/.local/state/hinge-ts-mcp/ACCOUNT
  --chat-port 443|50051             Default: 50051
  --presence-port 443|50051         Default: 50051
  --enable-sends                    Add approval queue tools. Defaults to read-only.
`;

function port(value: string | undefined): GrpcPort {
  if (value === undefined || value === "50051") return 50051;
  if (value === "443") return 443;
  throw new HingeMcpError("Use native gRPC port 443 or 50051");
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
      "enable-sends": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (!values.account || !id.safeParse(values.account).success)
    throw new HingeMcpError("Supply the exact Hinge account identity with --account");
  if (process.platform === "win32") throw new HingeMcpError("Use this build on macOS or Linux");
  process.umask(0o077);

  const accountId = values.account;
  // Keep the existing journal path so renaming the command preserves send history.
  const directory =
    values["state-dir"] ?? join(homedir(), ".local", "state", "hinge-ts-mcp", accountId);
  if (!isAbsolute(directory)) throw new HingeMcpError("Use an absolute state directory");
  const [command, approval] = positionals;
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

  const path = values.session;
  if (!path || !isAbsolute(path))
    throw new HingeMcpError("Supply an absolute SDK session file with --session");
  const grpc = { chatPort: port(values["chat-port"]), presencePort: port(values["presence-port"]) };
  let journal: SendStore | undefined;
  const store = () => (journal ??= new SendStore(directory, accountId));
  const account = new Account(
    accountId,
    async (signal) => {
      const session = await loadSession(path);
      if (session.auth?.identityId !== accountId) {
        throw new HingeMcpError("The SDK session does not belong to the configured account");
      }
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
  const server = createServer(account, values["enable-sends"] ? store : undefined);
  server.server.onclose = () => {
    account.close();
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
