import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { HingeClient, HingeHttpError, loadSession, newSession, saveSession } from "hinge-sdk";
import { HingeMcpError, id } from "./store";

export const phoneNumberHelp =
  "Enter the number linked to your Hinge account. Start with + and its country code, then the rest of the number without spaces or punctuation, like +12025550123 or +447700900123.";

export const smsCodeHelp =
  "Hinge accepted the SMS request. Delivery status is unknown. If the code does not arrive, check the phone number and country code, then try signing in from the Hinge app.";

function pendingPhoneHash(installId: string, phone: string) {
  return createHash("sha256").update(installId).update(phone).digest("hex");
}

function smsRefusal(data: unknown) {
  // Never echo provider text, identifiers or a six-digit verification code.
  const body = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const code = body.code;
  const detail =
    typeof code === "number" && Number.isInteger(code) && code >= 0 && code < 100_000
      ? `, error code ${code}`
      : "";
  const status = `Hinge rejected SMS verification (HTTP 401${detail}).`;
  for (const reason of [code, body.reason, body.error, body.message, data]) {
    if (typeof reason !== "string") continue;
    switch (reason.toLowerCase().replace(/[_ .-]/g, "")) {
      case "invalidotp":
      case "otpinvalid":
      case "invalidcode":
        return `${status} Hinge reported an invalid code. Check the latest SMS.`;
      case "otpexpired":
      case "expiredotp":
      case "codeexpired":
      case "expiredcode":
        return `${status} The code expired.`;
      case "toomanyattempts":
        return `${status} Too many attempts. Wait before trying again.`;
    }
  }
  return `${status} Check the phone number and the latest SMS. If this continues, sign in through the Hinge app.`;
}

export async function readLocalSession(path: string) {
  try {
    return await loadSession(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new HingeMcpError("Could not read the session. Use a private, owner-only session file.");
  }
}

export async function signIn(
  path: string,
  expectedAccount: string | undefined,
  phone: string,
  readSmsCode: () => Promise<string>,
  readEmailCode: (maskedEmail: string) => Promise<string>,
  signal?: AbortSignal,
) {
  const previous = await readLocalSession(path);
  const boundAccount = previous?.auth?.identityId ?? expectedAccount;
  if (expectedAccount && boundAccount !== expectedAccount)
    throw new HingeMcpError("The saved session belongs to a different Hinge account");
  signal?.throwIfAborted();
  // Older signed-out installations have no number binding and cannot be matched.
  const session =
    previous &&
    (previous.auth ||
      !previous.installed ||
      previous.pendingPhoneHash === pendingPhoneHash(previous.device.installId, phone))
      ? previous
      : newSession();
  const client = new HingeClient({
    session: {
      ...session,
      device: { ...session.device, sessionId: randomUUID() },
      auth: null,
      pendingPhoneHash: pendingPhoneHash(session.device.installId, phone),
      cookies: [],
    },
  });
  const close = () => client.close();
  signal?.addEventListener("abort", close, { once: true });
  let saved = previous;
  const persist = async () => {
    signal?.throwIfAborted();
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    const lockPath = `${path}.login.lock`;
    const lock = await open(lockPath, "wx", 0o600);
    try {
      const current = await readLocalSession(path);
      if (JSON.stringify(current) !== JSON.stringify(saved))
        throw new HingeMcpError("The session file changed during sign-in");
      signal?.throwIfAborted();
      saved = client.snapshot();
      await saveSession(path, saved);
    } finally {
      await lock.close();
      await rm(lockPath);
    }
  };

  try {
    await client.signInWithSms(
      phone,
      async () => {
        if (!previous?.auth) await persist();
        return readSmsCode();
      },
      readEmailCode,
    );
    const account = client.snapshot().auth?.identityId;
    if (!id.safeParse(account).success || (boundAccount && account !== boundAccount))
      throw new HingeMcpError("The sign-in does not match the expected Hinge account");
    const { data } = await client.read("getSelfProfile");
    if (data.userId !== account)
      throw new HingeMcpError("The Hinge profile does not match the signed-in account");
    await persist();
  } catch (error) {
    if (
      error instanceof HingeHttpError &&
      error.operation === "submitSmsOtp" &&
      error.response.status === 401
    ) {
      throw new HingeMcpError(smsRefusal(error.response.data));
    }
    if (error instanceof HingeHttpError && error.response.status === 412) {
      throw new HingeMcpError(
        "Hinge stopped sign-in (HTTP 412). Check the Hinge app for any required verification.",
      );
    }
    throw error;
  } finally {
    signal?.removeEventListener("abort", close);
    close();
  }
}

type CodeStep = "sms_code" | "email_code";
export type LoginStep = "phone" | CodeStep | "cancel";
type LoginResult = { status: CodeStep | "signed_in" | "cancelled"; message?: string };
type LoginFlow = {
  controller: AbortController;
  timer: ReturnType<typeof setTimeout>;
  prompt?: { step: CodeStep; submit: (code: string) => void };
  response: PromiseWithResolvers<LoginResult>;
};

export function createLogin(path: string, account?: string) {
  let active: LoginFlow | undefined;
  const close = (message = "Sign-in expired. Start again if you still want to sign in.") => {
    if (!active) return;
    const flow = active;
    active = undefined;
    clearTimeout(flow.timer);
    flow.controller.abort(new HingeMcpError(message));
  };
  const readCode = (flow: LoginFlow, step: CodeStep) =>
    new Promise<string>((resolve, reject) => {
      const { signal } = flow.controller;
      if (signal.aborted) {
        reject(signal.reason);
        return;
      }
      const abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      flow.prompt = {
        step,
        submit(value) {
          signal.removeEventListener("abort", abort);
          resolve(value);
        },
      };
      flow.response.resolve(
        step === "sms_code" ? { status: step, message: smsCodeHelp } : { status: step },
      );
    });
  return {
    async submit(step: LoginStep, input = ""): Promise<LoginResult> {
      if (step === "cancel") {
        if (!active?.prompt) throw new HingeMcpError("There is no code prompt to cancel.");
        close("Sign-in cancelled.");
        return { status: "cancelled" };
      }
      const value = input.trim();
      if (step === "phone") {
        if (active)
          throw new HingeMcpError("Enter the code for the current sign-in or cancel the attempt.");
        if (!/^\+[1-9]\d{1,14}$/.test(value)) throw new HingeMcpError(phoneNumberHelp);
        const flow: LoginFlow = {
          controller: new AbortController(),
          timer: setTimeout(close, 10 * 60_000).unref(),
          response: Promise.withResolvers<LoginResult>(),
        };
        active = flow;
        void signIn(
          path,
          account,
          value,
          () => readCode(flow, "sms_code"),
          () => readCode(flow, "email_code"),
          flow.controller.signal,
        )
          .then(
            () => flow.response.resolve({ status: "signed_in" }),
            (error: unknown) =>
              flow.response.reject(
                error instanceof HingeMcpError
                  ? error
                  : new HingeMcpError(
                      "Hinge could not verify this sign-in. Check your code and any verification steps in Hinge.",
                    ),
              ),
          )
          .finally(() => {
            clearTimeout(flow.timer);
            if (active === flow) active = undefined;
          });
        return flow.response.promise;
      }
      const flow = active;
      const prompt = flow?.prompt;
      if (!flow || prompt?.step !== step)
        throw new HingeMcpError("That code is not expected. Follow the current sign-in step.");
      if (!/^\d{6}$/.test(value)) throw new HingeMcpError("Enter the six-digit code.");
      flow.response = Promise.withResolvers<LoginResult>();
      delete flow.prompt;
      prompt.submit(value);
      return flow.response.promise;
    },
    close,
  };
}
