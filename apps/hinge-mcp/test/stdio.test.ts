import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { loadSession, saveSession } from "hinge-sdk";
import { session } from "../../../packages/hinge-sdk/test/fixture";

const entry = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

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
        expect(names).toContain("sign_in");
        expect(names).toContain("list_incoming_likes");
        expect(names).toContain("send_message");
        expect(names).not.toContain("send_approved");
        expect(existsSync(state)).toBe(false);
        if (account) {
          const read = await client.callTool({ name: "get_self_profile", arguments: {} });
          expect(read.isError).toBe(true);
          expect(read.structuredContent).toEqual({
            error: "The SDK session does not belong to the configured account",
          });
        }
      } finally {
        await client.close();
      }
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test.each(["hidden traits", "malformed education", "wrong account"])(
  "MCP saves the verified session before checking a profile with %s",
  verifyLogin,
);

async function verifyLogin(scenario: string) {
  const phone = "+447700900123";
  const userId = scenario === "wrong account" ? "other" : session.auth.identityId;
  const educations = scenario === "malformed education" ? { value: [42], visible: true } : null;
  const directory = mkdtempSync(join(tmpdir(), "hinge-ts-login-"));
  const path = join(directory, "missing-session.json");
  const preload = join(directory, "auth.mjs");
  await Bun.write(
    preload,
    `const visible = (value) => ({ value, visible: true });
  const stamp = "2026-01-01T00:00:00Z";
  const numeric = Object.fromEntries(
    ["children", "datingIntention", "drinking", "familyPlans", "genderIdentityId", "politics", "smoking"]
      .map((name) => [name, visible(1)]),
  );
  const lists = Object.fromEntries(
    ["ethnicities", "relationshipTypeIds", "religions", "sexualOrientations"]
      .map((name) => [name, visible([])]),
  );
  globalThis.fetch = async (url, init) => {
    switch (new URL(url).pathname) {
      case "/login/config": return Response.json({
        auth: { signIn: { methods: [{ name: "sms", detail: "v2" }] }, signUp: { methods: [] } },
        treatments: [],
      });
      case "/auth/sms/v2/initiate":
        if (JSON.parse(init.body).phoneNumber !== "${phone}") throw new Error("Wrong phone number");
        return new Response(null, { status: 200 });
      case "/identity/install": return Response.json({}, { status: 201 });
      case "/auth/sms/v2": return Response.json({ caseId: "case", email: "test@example.test" }, { status: 412 });
      case "/auth/device/validate": return Response.json(${JSON.stringify(session.auth)});
      case "/user/v3": return Response.json({
        userId: "${userId}", circleOptIn: false, created: stamp, modified: stamp,
        lastActiveOptIn: false, paused: false, registered: stamp, profile: {
          age: 30, birthday: "1996-01-01", ...numeric, ...lists, datingIntentionText: null, drugs: null,
          educationAttained: null, educations: ${JSON.stringify(educations)},
          email: "fixture@example.test", emailVerified: true, ethnicitiesText: null,
          firstCompletedDate: stamp, firstName: "Fixture", lastName: "", genderId: 1, genderIdentity: null,
          height: 170, hometown: null, jobTitle: null, languagesSpoken: null,
          location: { adminArea1Long: "", adminArea1Short: "", adminArea2: "", countryShort: "US",
            latitude: 0, longitude: 0, metroArea: "", metroAreaV2: "", name: "" },
          marijuana: null, matchNote: "", pets: null, phone: "${phone}", pronouns: null,
          relationshipTypesText: null, selfieVerified: false, works: visible(""), zodiac: null,
        },
      });
      default: throw new Error("Unexpected sign-in request");
    }
  };`,
  );
  const client = new Client({ name: "auth-fixture", version: "1.0.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["--no-env-file", "--preload", preload, entry, "--session", path],
        stderr: "pipe",
      }),
    );
    const login = (step: string, value?: string) =>
      client.callTool({ name: "sign_in", arguments: { step, value } });
    const read = await client.callTool({ name: "get_self_profile", arguments: {} });
    expect(read.structuredContent).toEqual({ error: "Use the sign_in tool to sign in to Hinge" });
    expect((await login("email_code", "123456")).isError).toBe(true);
    for (const invalid of ["7700900123", "+44 7700 900123"]) {
      const result = await login("phone", invalid);
      expect(result.isError).toBe(true);
      expect(result.structuredContent).toEqual({
        error: expect.stringContaining("Start with + and its country code"),
      });
    }
    expect(existsSync(path)).toBe(false);
    expect((await login("phone", phone)).structuredContent).toEqual({
      status: "sms_code",
      message: expect.stringContaining("Delivery status is unknown."),
    });
    expect((await login("phone", phone)).isError).toBe(true);
    expect((await login("cancel")).structuredContent).toEqual({ status: "cancelled" });
    expect((await login("cancel")).isError).toBe(true);
    expect((await login("sms_code", "123456")).isError).toBe(true);
    expect((await loadSession(path)).auth).toBeNull();
    expect((await login("phone", phone)).structuredContent).toMatchObject({
      status: "sms_code",
    });
    expect((await login("sms_code", "123456")).structuredContent).toEqual({ status: "email_code" });
    const completed = await login("email_code", "789012");
    expect(completed.structuredContent).toEqual({ status: "signed_in" });
    expect((await loadSession(path)).auth).toEqual(session.auth);
    const signedIn = await client.callTool({ name: "get_self_profile", arguments: {} });
    if (scenario === "hidden traits") {
      expect(signedIn.structuredContent).toMatchObject({ account_id: session.auth.identityId });
    } else {
      expect(signedIn.isError).toBe(true);
      expect(signedIn.structuredContent).toEqual({
        error: "Could not verify the Hinge profile for the saved session.",
      });
      expect((await loadSession(path)).auth).toEqual(session.auth);
    }
  } finally {
    await client.close();
    rmSync(directory, { force: true, recursive: true });
  }
}

test("login hides both codes and stops when device email verification is refused", async () => {
  const directory = mkdtempSync(join(tmpdir(), "hinge-ts-login-"));
  const sessionPath = join(directory, "session.json");
  const preload = join(directory, "auth.mjs");
  await Bun.write(
    preload,
    `globalThis.fetch = async (url) => {
      switch (new URL(url).pathname) {
        case "/login/config": return Response.json({
          auth: { signIn: { methods: [{ name: "sms", detail: "v2" }] }, signUp: { methods: [] } },
          treatments: [],
        });
        case "/auth/sms/v2/initiate": return new Response(null, { status: 200 });
        case "/identity/install": return Response.json({}, { status: 201 });
        case "/auth/sms/v2": return Response.json({
          caseId: "fixture-challenge-id", email: "dummy.private@example.test",
        }, { status: 412 });
        case "/auth/device/validate": return new Response(null, { status: 412 });
        default: throw new Error("Unexpected request after sign-in refusal");
      }
    };`,
  );
  let output = "";
  let prompt = 0;
  const decoder = new TextDecoder();
  const child = Bun.spawn(
    [
      process.execPath,
      "--no-env-file",
      "--preload",
      preload,
      entry,
      "login",
      "--session",
      sessionPath,
    ],
    {
      terminal: {
        data(terminal, chunk) {
          output += decoder.decode(chunk, { stream: true });
          if (prompt === 0 && output.includes("Hinge phone number:")) {
            prompt = 1;
            terminal.write("+12025550123\r");
          }
          if (prompt === 1 && output.includes("Hinge SMS code:")) {
            prompt = 2;
            terminal.write("764821\r");
          }
          if (prompt === 2 && output.includes("Hinge email code for d***@example.test:")) {
            prompt = 3;
            terminal.write("449073\r");
          }
        },
      },
    },
  );
  try {
    expect(await child.exited).toBe(1);
    expect(prompt).toBe(3);
    expect(output).toContain("Start with + and its country code");
    expect(output).toContain("Delivery status is unknown.");
    expect(output).toContain("Hinge stopped sign-in (HTTP 412)");
    expect(output).not.toMatch(/764821|449073|dummy\.private|fixture-challenge-id/);
    expect((await loadSession(sessionPath)).auth).toBeNull();
  } finally {
    child.kill();
    child.terminal?.close();
    rmSync(directory, { force: true, recursive: true });
  }
});
