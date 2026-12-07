#!/usr/bin/env bun
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { parseArgs } from "node:util";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { type GrpcPort, HingeClient } from "hinge-sdk";
import { engines } from "../package.json";
import { Account } from "./account";
import { createLogin, phoneNumberHelp, readLocalSession, signIn, smsCodeHelp } from "./login";
import { createServer } from "./server";
import { setup } from "./setup";
import { HingeMcpError, id, report, type Send, SendStore, sendId } from "./store";

const usage = `Usage:
  hinge-mcp
  hinge-mcp login
  hinge-mcp setup [chatgpt|codex|claude-code|claude-desktop] [--print]
  hinge-mcp reconcile SEND_ID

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

async function login(path: string, expectedAccount: string | undefined) {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new HingeMcpError("Run hinge-mcp login in an interactive terminal");
  let readingCode = false;
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (readingCode) callback();
      else process.stdout.write(chunk, callback);
    },
  });
  const terminal = createInterface({ input: process.stdin, output, terminal: true });
  const readVerificationCode = async (prompt: string) => {
    process.stdout.write(prompt);
    readingCode = true;
    try {
      return await terminal.question("");
    } finally {
      readingCode = false;
      process.stdout.write("\n");
    }
  };
  try {
    const phone = (await terminal.question(`${phoneNumberHelp}\nHinge phone number: `)).trim();
    await signIn(
      path,
      expectedAccount,
      phone,
      async () => {
        console.log(`${smsCodeHelp} Press Enter without a code to cancel.`);
        const code = await readVerificationCode("Hinge SMS code: ");
        if (!code.trim()) throw new HingeMcpError("No SMS code entered.");
        return code;
      },
      (email) => readVerificationCode(`Hinge email code for ${email}: `),
    );
    console.log("Signed in to Hinge. You can now start hinge-mcp.");
  } catch (error) {
    throw new HingeMcpError(
      `Could not sign in. ${error instanceof Error ? error.message : "Unexpected error"}`,
    );
  } finally {
    terminal.close();
  }
}

async function confirmReconciliation(account: string, row: Send) {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new HingeMcpError("Reconciliation requires an interactive terminal");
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
    console.log(
      "Check the exact conversation in Hinge first. This clears the local pause and preserves the original attempt and its acknowledgments.",
    );
    const phrase = `reconcile ${randomBytes(3).toString("hex")}`;
    if ((await terminal.question(`Type "${phrase}" to confirm: `)).trim() !== phrase)
      throw new HingeMcpError("Confirmation did not match");
  } finally {
    terminal.close();
  }
}

async function main() {
  if (!process.versions.bun || !Bun.semver.satisfies(Bun.version, engines.bun)) {
    throw new HingeMcpError(
      "Hinge MCP requires Bun 1.4.4 or later. Run hinge-mcp setup again if your client uses Node.js.",
    );
  }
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
      print: { type: "boolean" },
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

  const [command, argument] = positionals;
  if (command === "setup") {
    if (positionals.length > 2)
      throw new HingeMcpError("Choose one client or let setup detect them");
    if (values["state-dir"] !== undefined && !isAbsolute(values["state-dir"]))
      throw new HingeMcpError("Use an absolute state directory");
    port(values["chat-port"]);
    port(values["presence-port"]);
    const args = (
      ["session", "account", "state-dir", "chat-port", "presence-port"] as const
    ).flatMap((key) => (values[key] === undefined ? [] : [`--${key}`, values[key]]));
    await setup(args, argument, values.print);
    return;
  }
  if (values.print) throw new HingeMcpError("Use --print with hinge-mcp setup");
  if (command === "login") {
    if (positionals.length !== 1) throw new HingeMcpError("Run hinge-mcp login in your terminal");
    await login(path, values.account);
    return;
  }
  const configuredDirectory = values["state-dir"];
  if (configuredDirectory !== undefined && !isAbsolute(configuredDirectory))
    throw new HingeMcpError("Use an absolute state directory");
  const directory = (accountId: string) =>
    configuredDirectory ?? join(homedir(), ".local", "state", "hinge-ts-mcp", accountId);
  const binding = values.account ?? (await readLocalSession(path))?.auth?.identityId;
  if (command) {
    if (
      command !== "reconcile" ||
      positionals.length !== 2 ||
      !argument ||
      !sendId.safeParse(argument).success
    )
      throw new HingeMcpError("Use reconcile with an exact send ID");
    if (!binding) throw new HingeMcpError("Sign in before reconciling a send");
    const store = new SendStore(directory(binding), binding);
    try {
      await confirmReconciliation(binding, store.get(argument));
      console.log(JSON.stringify(report(store.reconcile(argument))));
    } finally {
      store.close();
    }
    return;
  }

  const grpc = { chatPort: port(values["chat-port"]), presencePort: port(values["presence-port"]) };
  const loginFlow = createLogin(path, binding);
  let journal: SendStore | undefined;
  let hinge: Account | undefined;
  let connectedToken: string | undefined;
  const getAccount = async () => {
    const session = await readLocalSession(path);
    if (!session?.auth) throw new HingeMcpError("Use the sign_in tool to sign in to Hinge");
    const accountId = binding ?? session.auth.identityId;
    if (session.auth.identityId !== accountId || (hinge && hinge.id !== accountId))
      throw new HingeMcpError("The SDK session does not belong to the configured account");
    if (session.auth.expires && Date.parse(session.auth.expires) <= Date.now())
      throw new HingeMcpError("The Hinge session expired. Use the sign_in tool to reconnect.");
    if (hinge && connectedToken === session.auth.token) return hinge;
    hinge?.reset();
    connectedToken = session.auth.token;
    hinge = new Account(
      accountId,
      async (signal) => {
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
      () => (journal ??= new SendStore(directory(accountId), accountId)),
    );
    return hinge;
  };
  const server = createServer(getAccount, loginFlow.submit);
  server.server.onclose = () => {
    loginFlow.close();
    hinge?.close();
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
