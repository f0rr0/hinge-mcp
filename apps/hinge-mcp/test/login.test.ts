import { expect, spyOn, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadSession, saveSession } from "hinge-sdk";
import { session } from "../../../packages/hinge-sdk/test/fixture";
import { createLogin } from "../src/login";

const phone = "+910000000001";

async function withRefusal(
  run: (path: string, requests: string[]) => Promise<void>,
  refusal: unknown = {
    code: 1001,
    message: "private text",
    caseId: "private",
    email: "x@example.test",
  },
) {
  const directory = await mkdtemp(join(tmpdir(), "hinge-sms-"));
  const requests: string[] = [];
  const respond = async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input)).pathname;
    requests.push(path);
    switch (path) {
      case "/login/config":
        return Response.json({
          auth: { signIn: { methods: [{ name: "sms", detail: "v2" }] }, signUp: { methods: [] } },
          treatments: [],
        });
      case "/auth/sms/v2/initiate":
        return new Response(null);
      case "/identity/install":
        return Response.json({}, { status: 201 });
      case "/auth/sms/v2": {
        const body = JSON.parse(String(init?.body));
        expect(body.phoneNumber).toBe(phone);
        expect(body.otp).toBe("012345");
        return Response.json(refusal, { status: 401 });
      }
      default:
        throw new Error("Unexpected request");
    }
  };
  const mock = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(respond, { preconnect: fetch.preconnect }),
  );
  try {
    await run(join(directory, "session.json"), requests);
  } finally {
    mock.mockRestore();
    await rm(directory, { recursive: true, force: true });
  }
}

test("a refused SMS stops sign-in and only reports the provider error code", async () => {
  await withRefusal(async (path, requests) => {
    await saveSession(path, session);
    const login = createLogin(path);
    await login.submit("phone", phone);
    await expect(login.submit("sms_code", "012345")).rejects.toThrow(
      new Error(
        "Hinge rejected SMS verification (HTTP 401, error code 1001). Check the phone number and the latest SMS. If this continues, sign in through the Hinge app.",
      ),
    );
    await expect(login.submit("email_code", "123456")).rejects.toThrow("not expected");
    expect(requests).toEqual(["/login/config", "/auth/sms/v2/initiate", "/auth/sms/v2"]);
    expect(await loadSession(path)).toEqual(session);
  });
});

test.each([
  ["expired", { reason: "OTP_EXPIRED" }, "The code expired."],
  ["invalid", { message: "Invalid code" }, "Hinge reported an invalid code. Check the latest SMS."],
  ["limited", { code: "TOO_MANY_ATTEMPTS" }, "Too many attempts. Wait before trying again."],
  [
    "unrecognized",
    { code: 123456, message: `private ${phone} 012345` },
    "Check the phone number and the latest SMS. If this continues, sign in through the Hinge app.",
  ],
] as const)("SMS refusals only expose recognized reasons (%s)", async (_name, body, reason) => {
  await withRefusal(async (path) => {
    const login = createLogin(path);
    await login.submit("phone", phone);
    await expect(login.submit("sms_code", "012345")).rejects.toThrow(
      new Error(`Hinge rejected SMS verification (HTTP 401). ${reason}`),
    );
  }, body);
});

test("legacy signed-out installations have no phone binding", async () => {
  await withRefusal(async (path) => {
    await saveSession(path, { ...session, auth: null });
    const login = createLogin(path);
    await login.submit("phone", phone);
    await login.submit("cancel");
    const saved = await loadSession(path);
    expect(saved.device.installId).not.toBe(session.device.installId);
    expect(saved.pendingPhoneHash).toBeDefined();
  });
});

test("a pending installation stays with the number that requested the SMS", async () => {
  await withRefusal(async (path) => {
    const first = createLogin(path);
    await first.submit("phone", "+12025550123");
    await first.submit("cancel");
    const original = await loadSession(path);
    const second = createLogin(path);
    await second.submit("phone", phone);
    const current = await loadSession(path);
    expect(current.device.deviceId).not.toBe(original.device.deviceId);
    expect(current.device.installId).not.toBe(original.device.installId);
    expect(await Bun.file(path).text()).not.toContain(phone);
    await expect(second.submit("sms_code", "012345")).rejects.toThrow("HTTP 401");
    expect((await loadSession(path)).auth).toBeNull();
    const retry = createLogin(path);
    await retry.submit("phone", phone);
    await retry.submit("cancel");
    expect((await loadSession(path)).device).toMatchObject({
      deviceId: current.device.deviceId,
      installId: current.device.installId,
    });
  });
});
