import { constants, type Stats } from "node:fs";
import { lstat, mkdir, open, rename, rm } from "node:fs/promises";
import { dirname, isAbsolute } from "node:path";
import { Cookie, CookieJar, type SerializedCookie } from "tough-cookie";

export interface Credentials {
  readonly identityId: string;
  readonly token: string;
  readonly expires: string | null;
}

export interface Session {
  readonly version: 1;
  readonly device: Device;
  readonly installed: boolean;
  /** Installation-specific phone digest for an unfinished SMS sign-in. */
  readonly pendingPhoneHash?: string;
  readonly auth: Credentials | null;
  readonly cookies: readonly SerializedCookie[];
}

const deviceKeys = [
  "deviceId",
  "installId",
  "sessionId",
  "appVersion",
  "buildNumber",
  "osVersion",
  "model",
  "modelCode",
  "region",
  "language",
  "userAgent",
] as const;

export type Device = Readonly<Record<(typeof deviceKeys)[number], string>>;
const maxSessionBytes = 1024 * 1024;

const headerValue = (value: unknown): value is string =>
  typeof value === "string" && /^[\x20-\x7e]{1,4096}$/.test(value) && value.trim() === value;

export function validateSession(value: unknown): Session {
  const session = value as Partial<Session> | null;
  if (
    session?.version !== 1 ||
    !session.device ||
    !deviceKeys.every((key) => headerValue(session.device?.[key])) ||
    typeof session.installed !== "boolean" ||
    (session.pendingPhoneHash !== undefined &&
      (typeof session.pendingPhoneHash !== "string" ||
        !/^[0-9a-f]{64}$/.test(session.pendingPhoneHash))) ||
    !Array.isArray(session.cookies) ||
    (session.auth !== null &&
      (!session.installed ||
        !session.auth ||
        !headerValue(session.auth.identityId) ||
        !headerValue(session.auth.token) ||
        (session.auth.expires !== null &&
          (typeof session.auth.expires !== "string" ||
            !Number.isFinite(Date.parse(session.auth.expires))))))
  ) {
    throw new Error("Invalid Hinge session");
  }
  for (const saved of session.cookies) {
    const cookie = Cookie.fromJSON(saved);
    if (!cookie?.domain || !cookie.path || !cookie.key || !cookie.validate()) {
      throw new Error("Invalid cookie in Hinge session");
    }
  }
  // Copy recognized fields only, keeping credentials out of unrelated extension data.
  return {
    version: 1,
    device: Object.fromEntries(
      deviceKeys.map((key) => [key, session.device?.[key]]),
    ) as unknown as Device,
    installed: session.installed,
    ...(!session.auth && session.pendingPhoneHash
      ? { pendingPhoneHash: session.pendingPhoneHash }
      : {}),
    auth: session.auth
      ? {
          identityId: session.auth.identityId,
          token: session.auth.token,
          expires: session.auth.expires,
        }
      : null,
    cookies: structuredClone(session.cookies),
  };
}

export function newSession(device?: Device): Session {
  if (!device) {
    const locale = new Intl.Locale(Intl.DateTimeFormat().resolvedOptions().locale);
    device = {
      deviceId: crypto.randomUUID(),
      installId: crypto.randomUUID(),
      sessionId: crypto.randomUUID(),
      // Use the iOS profile verified with the SMS login flow.
      appVersion: "10.11.0",
      buildNumber: "11694",
      osVersion: "26.5",
      model: "unknown",
      modelCode: "iPhone15,2",
      region: locale.maximize().region ?? "US",
      language: locale.baseName,
      userAgent: "Hinge/11694 CFNetwork/3860.600.12 Darwin/25.5.0",
    };
  }
  return validateSession({
    version: 1,
    device,
    installed: false,
    auth: null,
    cookies: [],
  });
}

export function restoreCookies(session: Session): CookieJar {
  return CookieJar.deserializeSync(
    JSON.stringify({
      ...new CookieJar().serializeSync(),
      cookies: session.cookies,
    }),
  );
}

function privateFile(stat: Stats): boolean {
  return (
    stat.isFile() &&
    stat.nlink === 1 &&
    (stat.mode & 0o077) === 0 &&
    (process.getuid === undefined || stat.uid === process.getuid())
  );
}

export async function loadSession(path: string): Promise<Session> {
  if (!isAbsolute(path)) throw new Error("Use an absolute session path");
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!privateFile(stat) || stat.size > maxSessionBytes) {
      throw new Error("Session must be a private, owner-only regular file");
    }
    return validateSession(JSON.parse(await file.readFile("utf8")));
  } finally {
    await file.close();
  }
}

export async function saveSession(path: string, session: Session): Promise<void> {
  if (!isAbsolute(path)) throw new Error("Use an absolute session path");
  const payload = JSON.stringify(validateSession(session));
  if (Buffer.byteLength(payload) > maxSessionBytes)
    throw new Error("Session exceeds the file size limit");
  const directory = dirname(path);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const parent = await lstat(directory);
  if (
    !parent.isDirectory() ||
    (parent.mode & 0o022) !== 0 ||
    (process.getuid && parent.uid !== process.getuid())
  ) {
    throw new Error("Session directory must be controlled by the current user");
  }
  const previous = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });
  if (previous && !privateFile(previous)) throw new Error("Unsafe session file");
  const temporary = `${path}.${crypto.randomUUID()}.tmp`;
  const file = await open(temporary, "wx", 0o600);
  try {
    try {
      await file.writeFile(payload);
      await file.sync();
    } finally {
      await file.close();
    }
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}
