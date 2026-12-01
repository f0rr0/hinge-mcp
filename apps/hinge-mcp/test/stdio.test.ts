import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { saveSession } from "hinge-sdk";
import { session } from "../../../packages/hinge-sdk/test/fixture";
import { SendStore } from "../src/store";

const entry = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

test("the approval CLI rejects piped confirmation", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-ts-approval-"));
  const account = session.auth.identityId;
  const store = new SendStore(directory, account);
  try {
    const draft = store.prepare(
      {
        profile_id: "fixture_peer",
        conversation_id: "fixture_chat",
        head_id: null,
        source: "0".repeat(64),
        bubbles: [{ text: "Fixture reply" }],
        quote_previews: [null],
      },
      Date.now() + 60_000,
    );
    const child = Bun.spawn(
      [
        process.execPath,
        "--no-env-file",
        entry,
        "--account",
        account,
        "--state-dir",
        directory,
        "approve",
        draft.id,
      ],
      { stdin: "ignore", stdout: "pipe", stderr: "pipe" },
    );
    expect(await child.exited).toBe(1);
    expect(await new Response(child.stderr).text()).toContain("interactive terminal");
    expect(store.get(draft.id).status).toBe("draft");
  } finally {
    store.close();
    rmSync(directory, { force: true, recursive: true });
  }
});

test("stdio exposes reply tools by default and binds the account before native reads", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-ts-stdio-"));
  const sessionPath = join(directory, "session.json");
  try {
    await saveSession(sessionPath, session);
    for (const account of [undefined, "wrong_account"]) {
      const state = join(directory, account ?? "default");
      const client = new Client({ name: "offline-fixture", version: "1.0.0" });
      const transport = new StdioClientTransport({
        command: process.execPath,
        args: [
          "--no-env-file",
          entry,
          ...(account ? ["--account", account] : []),
          "--session",
          sessionPath,
          "--state-dir",
          state,
        ],
        stderr: "pipe",
      });
      try {
        await client.connect(transport);
        const { tools } = await client.listTools();
        const names = tools.map((tool) => tool.name);
        expect(names).toContain("get_conversation_context");
        expect(names).toContain("prepare_send");
        expect(names).toContain("send_approved");
        expect(names).not.toContain("approve");
        expect(existsSync(state)).toBe(false);
        if (account) {
          const read = await client.callTool({ name: "get_self_profile", arguments: {} });
          expect(read.isError).toBe(true);
          expect(read.structuredContent).toEqual({
            error: "The SDK session does not belong to the configured account",
          });
        }
        const queue = await client.callTool({ name: "get_send_queue", arguments: {} });
        expect(queue.structuredContent).toEqual({
          account_id: account ?? session.auth.identityId,
          approved: [],
        });
      } finally {
        await client.close();
      }
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("first-time startup directs users to local, interactive login", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-ts-login-"));
  const path = join(directory, "missing-session.json");
  try {
    for (const [args, message] of [
      [[], "Sign in first with hinge-mcp login"],
      [["login"], "Run hinge-mcp login in an interactive terminal"],
    ] as const) {
      const child = Bun.spawn(
        [process.execPath, "--no-env-file", entry, "--session", path, ...args],
        {
          stdin: "ignore",
          stdout: "pipe",
          stderr: "pipe",
        },
      );
      expect(await child.exited).toBe(1);
      expect(await new Response(child.stderr).text()).toContain(message);
      expect(existsSync(path)).toBe(false);
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});
