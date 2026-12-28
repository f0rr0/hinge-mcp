import { parse as parseLossless } from "lossless-json";
import { Cookie } from "tough-cookie";
import { ChatClient, type GrpcTransport } from "./chat.js";
import {
  contractFor,
  type Operation,
  type ReadOperation,
  type RequestBody,
  type RequestInput,
  type ResponseData,
  validate,
  type WriteInput,
  type WriteOperation,
} from "./contracts.js";
import { routes } from "./generated/routes.js";
import { RatingContext } from "./ratings.js";
import { type Credentials, restoreCookies, type Session, validateSession } from "./session.js";

const restOrigin = "https://prod-api.hingeaws.net";
const restrictions = new Set([401, 403, 412, 422, 426, 428, 429, 433, 444, 451, 460]);
type Input = {
  path?: object | undefined;
  query?: object | undefined;
  body?: unknown;
  signal?: AbortSignal;
  confirm?: true;
  expectedSubjectId?: string;
};
export type RawResponse<T> = Readonly<{
  status: number;
  data: T;
  headers: Headers;
}>;
type Fetch = (input: RequestInfo | URL, init?: BunFetchRequestInit) => Promise<Response>;
export type ClientOptions = { session: Session; grpc?: GrpcTransport; fetch?: Fetch };

export class HingeHttpError extends Error {
  declare readonly response: RawResponse<unknown>;
  readonly retryAfter: string | null;
  readonly authState: string | null;

  constructor(
    readonly operation: Operation,
    response: RawResponse<unknown>,
  ) {
    super(`Hinge ${operation} returned HTTP ${response.status}`);
    this.name = "HingeHttpError";
    this.retryAfter = response.headers.get("retry-after");
    this.authState = response.headers.get("x-auth-state-id");
    Object.defineProperty(this, "response", { value: response });
  }
}

function parseJson(text: string): unknown {
  try {
    return parseLossless(text, null, {
      parseNumber: (source) => {
        const value = Number(source);
        if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
          throw new Error("Unsafe JSON number");
        }
        return value;
      },
    });
  } catch {
    throw new Error("Invalid or numerically unsafe Hinge JSON");
  }
}

function cacheLifetime(headers: Headers): number {
  const policy = headers.get("cache-control") ?? "";
  if (/(?:^|,)\s*(?:no-store|no-cache)(?:,|\s|$)/i.test(policy)) return 0;
  const maxAge = /(?:^|,)\s*max-age=(\d+)(?:,|\s|$)/i.exec(policy)?.[1];
  const age = Number(headers.get("age") ?? 0);
  return maxAge && Number.isFinite(age) && age >= 0 ? Math.max(0, Number(maxAge) - age) * 1000 : 0;
}

type Cached = {
  expiresAt: number;
  result: RawResponse<unknown>;
};
type Skip = Pick<RequestBody<"rateOrSkipUser">, "subjectId" | "ratingToken" | "ratingId">;

function readDeviceChallenge(value: unknown) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("caseId" in value) ||
    typeof value.caseId !== "string" ||
    !/^[\x21-\x7e]{1,256}$/.test(value.caseId) ||
    !("email" in value) ||
    typeof value.email !== "string"
  )
    return undefined;
  const email = /^([a-z0-9*])[^\s@]{0,63}@([a-z0-9.*-]{1,253})$/i.exec(value.email);
  return email ? { caseId: value.caseId, maskedEmail: `${email[1]}***@${email[2]}` } : undefined;
}

/** A single account/device context. Construction performs no I/O. */
export class HingeClient {
  #session: Session;
  #jar: ReturnType<typeof restoreCookies>;
  #fetch: Fetch;
  #headers: Headers;
  #pending = false;
  #lifetime = new AbortController();
  #blocked: Error | undefined;
  #cache = new Map<string, Cached>();
  #rating = new RatingContext();
  #attemptedRatings = new Set<string>();
  #lastActiveMatch: { subjectId: string; isHidden: boolean; observedAt: number } | undefined;
  #lastSkip: Skip | undefined;
  #undoneSkip: Skip | undefined;
  #skipUndosLeft: number | undefined;
  #boostBalance: { remaining: number; observed: number } | undefined;
  #boostStatus: { end: number | null; observed: number } | undefined;
  #smsSupported = false;
  #smsPhone: string | undefined;
  #signingIn = false;
  #deviceChallenge: ReturnType<typeof readDeviceChallenge>;
  readonly chat: ChatClient;

  constructor(options: ClientOptions) {
    this.#session = validateSession(options.session);
    this.#jar = restoreCookies(this.#session);
    this.#fetch = options.fetch ?? globalThis.fetch;
    const d = this.#session.device;
    this.#headers = new Headers({
      accept: "*/*",
      "accept-encoding": "gzip, deflate, br",
      "content-type": "application/json",
      "accept-language": d.language,
      "user-agent": d.userAgent,
      "x-device-id": d.deviceId,
      "x-session-id": d.sessionId,
      "x-device-platform": "iOS",
      "x-app-identifier": "co.hinge.mobile.ios",
      "x-app-version": d.appVersion,
      "x-build-number": d.buildNumber,
      "x-os-version": d.osVersion,
      "x-device-model": d.model,
      "x-device-model-code": d.modelCode,
      "x-device-region": d.region,
      "x-hinge-retry-attempt": "0",
    });
    this.chat = new ChatClient(
      this.#session.device,
      () => this.#credentials(),
      (error) => {
        this.#blocked = error;
      },
      async (subjectId, signal) => {
        const { data } = await this.read("getConnectionDetail", {
          path: { subjectId },
          ...(signal ? { signal } : {}),
        });
        if (data.chatEnded || data.chatEndedByMe) {
          throw new Error("The peer is no longer in an active match");
        }
      },
      undefined,
      options.grpc,
    );
  }

  #credentials(): Credentials {
    if (this.#blocked)
      throw new Error("Hinge client stopped after a service refusal", {
        cause: this.#blocked,
      });
    const auth = this.#session.auth;
    if (!auth || (auth.expires !== null && Date.parse(auth.expires) <= Date.now()))
      throw new Error("An unexpired Hinge session is required");
    return auth;
  }

  snapshot(): Session {
    const cookies = (this.#jar.serializeSync()?.cookies ?? []).filter((value) => {
      const expiry = value.expires;
      return typeof expiry === "string" && Date.parse(expiry) > Date.now();
    });
    return validateSession({ ...this.#session, cookies });
  }

  /** Request one SMS and handle any device email challenge. SMS delivery status is unknown. */
  async signInWithSms(
    phoneNumber: string,
    readCode: () => Promise<string>,
    readEmailCode?: (maskedEmail: string) => Promise<string>,
  ): Promise<void> {
    if (this.#signingIn) throw new Error("SMS sign-in is already in progress");
    if (this.#session.auth) throw new Error("Start SMS sign-in with a signed-out session");
    if (!/^\+[1-9]\d{1,14}$/.test(phoneNumber))
      throw new Error("Use + and the country code followed by digits only, such as +12025550123");

    const { deviceId, installId } = this.#session.device;
    this.#signingIn = true;
    try {
      await this.read("getLoginConfig");
      await this.write("initiateSmsLogin", { confirm: true, body: { deviceId, phoneNumber } });
      if (!this.#session.installed) {
        await this.write("registerDeviceInstall", { confirm: true, body: { installId } });
      }
      const otp = (await readCode()).trim();
      if (!/^\d{6}$/.test(otp)) throw new Error("Enter the six-digit code from Hinge");
      try {
        await this.write("submitSmsOtp", {
          confirm: true,
          body: { deviceId, installId, phoneNumber, otp },
        });
      } catch (error) {
        const challenge = this.#deviceChallenge;
        if (!challenge || !readEmailCode) throw error;
        const code = (await readEmailCode(challenge.maskedEmail)).trim();
        await this.write("validateDeviceAuthChallenge", {
          confirm: true,
          body: { deviceId, installId, caseId: challenge.caseId, code },
        });
      }
    } finally {
      this.#signingIn = false;
    }
  }

  close(): void {
    this.#deviceChallenge = undefined;
    this.#lifetime.abort();
    this.chat.close();
    this.#cache.clear();
    this.#rating.clear();
    this.#blocked = new Error("Closed");
  }

  read<N extends ReadOperation>(
    operation: N,
    ...args: Record<never, never> extends RequestInput<N>
      ? [input?: RequestInput<N>]
      : [input: RequestInput<N>]
  ): Promise<RawResponse<ResponseData<N>>> {
    return this.#request(operation, args[0] ?? {}, "read");
  }

  write<N extends WriteOperation>(
    operation: N,
    input: WriteInput<N>,
  ): Promise<RawResponse<ResponseData<N>>> {
    return this.#request(operation, input, "write");
  }

  async #request<N extends Operation>(
    operation: N,
    input: Input,
    access: "read" | "write",
  ): Promise<RawResponse<ResponseData<N>>> {
    if (!Object.hasOwn(routes, operation) || routes[operation].access !== access) {
      throw new Error("Unsupported Hinge operation");
    }
    if (this.#blocked && !(operation === "validateDeviceAuthChallenge" && this.#deviceChallenge))
      throw new Error("Hinge client stopped", { cause: this.#blocked });
    input.signal?.throwIfAborted();
    if (access === "write" && input.confirm !== true)
      throw new Error("Explicit action confirmation is required");
    if (access === "write" && this.chat.sending)
      throw new Error("Wait for the current chat action");
    if (this.#pending) throw new Error("Wait for the current Hinge request to settle");

    const route = routes[operation];
    const contract = contractFor(operation);
    const path = new Map(Object.entries(input.path ?? {}));
    const requestedSubjectId: unknown = path.get("subjectId");
    const query = new Map(Object.entries(input.query ?? {}));
    let pathname: string = route.path;
    const search = new URLSearchParams();
    for (const parameter of contract.parameters ?? []) {
      if (parameter.in === "header") continue;
      const source = parameter.in === "path" ? path : query;
      const value: unknown = source.get(parameter.name);
      if (value === undefined && !parameter.required) continue;
      validate(parameter.schema, value, `${operation} ${parameter.name}`);
      if (typeof value !== "string") throw new Error("Expected a string parameter");
      if (parameter.in === "path") {
        if (!/^[a-zA-Z0-9_-]+$/.test(value)) throw new Error("Invalid native path identifier");
        pathname = pathname.replace(`{${parameter.name}}`, encodeURIComponent(value));
      } else search.set(parameter.name, value);
      source.delete(parameter.name);
    }
    if (path.size || query.size) throw new Error("Unknown path or query parameter");
    const url = new URL(pathname, restOrigin);
    url.search = search.toString();
    const body = input.body === undefined ? undefined : JSON.stringify(input.body);
    const requestSchema = contract.requestBody?.content?.["application/json"]?.schema;
    if (
      (body !== undefined && !requestSchema) ||
      (body === undefined && contract.requestBody?.required)
    ) {
      throw new Error(`Unexpected request body for ${operation}`);
    }
    const wireBody = body === undefined ? undefined : parseJson(body);
    if (wireBody !== undefined && requestSchema)
      validate(requestSchema, wireBody, `${operation} request body`);
    if (operation === "validateDeviceAuthChallenge") {
      const challenge = wireBody as RequestBody<"validateDeviceAuthChallenge">;
      const device = this.#session.device;
      if (
        !this.#deviceChallenge ||
        this.#session.auth ||
        challenge.caseId !== this.#deviceChallenge.caseId ||
        challenge.deviceId !== device.deviceId ||
        challenge.installId !== device.installId
      )
        throw new Error("Use the email challenge issued to this Hinge sign-in");
    }
    if (operation === "updateSelfPreferences") {
      const [preferences] = wireBody as RequestBody<"updateSelfPreferences">;
      if (!preferences) throw new Error("Select one set of preference edits");
      const {
        genderedAgeRanges,
        genderedHeightRanges,
        maxDistance,
        distanceFilterType,
        distancePolygon,
      } = preferences;
      for (const ranges of [genderedAgeRanges, genderedHeightRanges]) {
        if (ranges && Object.values(ranges).some((range) => range.min > range.max)) {
          throw new Error("Preference range minimum exceeds its maximum");
        }
      }
      if (
        distancePolygon?.some(
          ([longitude, latitude, ...rest]) =>
            longitude === undefined ||
            latitude === undefined ||
            rest.length > 0 ||
            Math.abs(longitude) > 180 ||
            Math.abs(latitude) > 90,
        )
      ) {
        throw new Error(
          "Distance polygon points require longitude and latitude within geographic bounds",
        );
      }
      if (
        (maxDistance !== undefined && distanceFilterType === 2) ||
        (distancePolygon?.length && (maxDistance !== undefined || distanceFilterType === 1))
      ) {
        throw new Error("Conflicting radius and polygon edits");
      }
    }
    let ratingKey: string | undefined;
    let freshRatingAfterUndo = false;
    const match = this.#lastActiveMatch;
    if (operation === "rateOrSkipUser") {
      const rating = wireBody as RequestBody<"rateOrSkipUser">;
      this.#rating.checkInitiate(rating, this.#session.device.sessionId);
      ratingKey = `rating:${rating.subjectId}`;
      const undone = this.#undoneSkip;
      freshRatingAfterUndo =
        undone?.subjectId === rating.subjectId &&
        undone.ratingToken !== rating.ratingToken &&
        undone.ratingId !== rating.ratingId;
    } else if (operation === "respondToRate") {
      const rating = wireBody as RequestBody<"respondToRate">;
      this.#rating.checkAccept(rating, this.#session.device.sessionId);
      ratingKey = `accept:${rating.subjectId}`;
    } else if (operation === "removeMatch") {
      const removal = wireBody as RequestBody<"removeMatch">;
      if (
        removal.subjectId !== match?.subjectId ||
        removal.subjectId === this.#credentials().identityId ||
        removal.sessionId !== this.#session.device.sessionId ||
        !removal.ratingId.trim()
      ) {
        throw new Error("Match removal requires the exact active connection detail and session");
      }
      ratingKey = `remove:${removal.subjectId}`;
    } else if (operation === "unhideConnection" || operation === "setChatNotificationSettings") {
      const subjectId =
        operation === "unhideConnection"
          ? (wireBody as RequestBody<"unhideConnection">).subjectId
          : (wireBody as RequestBody<"setChatNotificationSettings">).senderId;
      if (
        !match ||
        subjectId !== match.subjectId ||
        subjectId === this.#credentials().identityId ||
        performance.now() - match.observedAt > 60_000 ||
        (operation === "unhideConnection" && !match.isHidden)
      ) {
        throw new Error("Read the exact eligible connection detail before changing this chat");
      }
    } else if (operation === "consumeSkipUndo") {
      if (!this.#lastSkip || input.expectedSubjectId !== this.#lastSkip.subjectId) {
        throw new Error("Skip undo requires the most recent acknowledged skip in this client");
      }
      if (
        this.#skipUndosLeft !== -1 &&
        (!Number.isSafeInteger(this.#skipUndosLeft) || (this.#skipUndosLeft ?? 0) < 1)
      ) {
        throw new Error("Read the current Like limit to verify an available skip undo");
      }
    } else if (operation === "activateBoost") {
      const now = Date.now();
      const balance = this.#boostBalance;
      const status = this.#boostStatus;
      if (
        !balance ||
        !Number.isSafeInteger(balance.remaining) ||
        balance.remaining < 1 ||
        !status ||
        (status.end !== null && status.end > now) ||
        now - Math.min(balance.observed, status.observed) > 60_000
      ) {
        throw new Error("Activate Boost requires a verified owned balance and no active Boost");
      }
    }
    if (ratingKey && this.#attemptedRatings.has(ratingKey) && !freshRatingAfterUndo)
      throw new Error("This rating has already been attempted");
    if (
      operation === "getRecommendations" &&
      (wireBody as RequestBody<"getRecommendations">).playerId !== this.#credentials().identityId
    ) {
      throw new Error("Recommendation playerId must match this account");
    }
    if (
      operation === "registerDeviceInstall" ||
      operation === "initiateSmsLogin" ||
      operation === "submitSmsOtp"
    ) {
      const identity = wireBody as { deviceId?: string; installId?: string; phoneNumber?: string };
      const device = this.#session.device;
      if (
        this.#session.auth ||
        (identity.deviceId !== undefined && identity.deviceId !== device.deviceId) ||
        (identity.installId !== undefined && identity.installId !== device.installId)
      ) {
        throw new Error(
          "Login action does not match the configured device or session is already authenticated",
        );
      }
      if (operation === "submitSmsOtp" && !this.#session.installed)
        throw new Error("Register this installation before submitting OTP");
      if (
        operation === "submitSmsOtp" &&
        (!this.#smsPhone || this.#smsPhone !== identity.phoneNumber)
      ) {
        throw new Error("Submit the OTP for the phone used to start this SMS login");
      }
      if (operation === "registerDeviceInstall" && this.#session.installed)
        throw new Error("This installation is already registered");
      if (operation === "initiateSmsLogin" && !this.#smsSupported) {
        throw new Error("Read login config and verify SMS v2 availability first");
      }
    }

    this.#pending = true;
    let dispatched = false;
    let statusReceived: number | undefined;
    try {
      const headers = new Headers(this.#headers);
      headers.set("x-hinge-request-id", crypto.randomUUID());
      if (this.#session.installed) headers.set("x-install-id", this.#session.device.installId);
      const security = contract.security;
      if (security.length && !security.some((option) => !Object.keys(option).length)) {
        headers.set("authorization", `Bearer ${this.#credentials().token}`);
      }
      const cookie = this.#jar.getCookieStringSync(url.href);
      if (cookie) headers.set("cookie", cookie);
      const validator = contract.parameters?.find(
        (p) => p.in === "header" && ["if-none-match", "etag"].includes(p.name.toLowerCase()),
      );
      // Only recommendation revalidation has a JSON request body. Its fields are scalar.
      const cacheBody =
        operation === "getRecommendations"
          ? Object.entries(wireBody as RequestBody<"getRecommendations">).sort(([a], [b]) =>
              a.localeCompare(b),
            )
          : body;
      const cacheKey = JSON.stringify([operation, url.href, cacheBody]);
      const cached = validator ? this.#cache.get(cacheKey) : undefined;
      if (cached && cached.expiresAt > Date.now()) {
        this.#observe(operation, wireBody, cached.result.data);
        return this.#copy(cached.result) as RawResponse<ResponseData<N>>;
      }
      const etag = cached?.result.headers.get("etag");
      if (etag && validator) headers.set(validator.name, etag);
      const deadline = AbortSignal.timeout(30_000);
      const signal = AbortSignal.any([
        deadline,
        this.#lifetime.signal,
        ...(input.signal ? [input.signal] : []),
      ]);
      signal.throwIfAborted();
      if (operation === "initiateSmsLogin") this.#smsPhone = undefined;
      if (operation === "validateDeviceAuthChallenge") this.#deviceChallenge = undefined;
      if (ratingKey) this.#attemptedRatings.add(ratingKey);
      if (freshRatingAfterUndo) this.#undoneSkip = undefined;
      const undone = operation === "consumeSkipUndo" ? this.#lastSkip : undefined;
      if (ratingKey || operation === "consumeSkipUndo") this.#lastSkip = undefined;
      if (
        access === "write" ||
        operation === "getConnectionDetail" ||
        operation === "listConnections"
      ) {
        this.#lastActiveMatch = undefined;
      }
      if (operation === "activateBoost" || operation === "getStoreBoost") {
        this.#boostBalance = undefined;
      }
      if (operation === "activateBoost" || operation === "getBoost") this.#boostStatus = undefined;
      if (operation === "getLikeSubject") delete this.#rating.likeSubject;
      dispatched = true;
      const response = await this.#fetch(url, {
        method: route.method,
        headers,
        ...(body === undefined ? {} : { body }),
        signal,
        redirect: "manual",
        proxy: false,
        // Bun may replay an unanswered PUT sent on a pooled connection.
        ...(access === "write" ? { keepalive: false } : {}),
      });
      statusReceived = response.status;
      const status = response.status;
      const allowedHeaders = new Headers(response.headers);
      allowedHeaders.delete("set-cookie");
      const revalidated = status === 304 && cached;
      const stopped = restrictions.has(status) || (status >= 300 && status < 400 && !revalidated);
      const possibleChallenge = operation === "submitSmsOtp" && status === 412;
      if (stopped) {
        this.#blocked = new HingeHttpError(operation, {
          status,
          headers: allowedHeaders,
          data: undefined,
        });
        if (!possibleChallenge) this.chat.close();
      }
      const newCookies = response.headers.getSetCookie();
      if (newCookies.length) {
        this.#cache.clear();
        this.#rating.clear();
        for (const value of newCookies) {
          const cookie = Cookie.parse(value);
          if (!cookie) continue;
          // Resolve Max-Age once at issuance. Access and restoration cannot extend it.
          if (typeof cookie.maxAge === "number") {
            cookie.expires = new Date(cookie.maxAge <= 0 ? 0 : Date.now() + cookie.maxAge * 1000);
            cookie.maxAge = null;
          }
          this.#jar.setCookieSync(cookie, url.href, { ignoreError: true });
        }
      }
      if (revalidated) {
        const merged = new Headers(revalidated.result.headers);
        for (const [key, value] of allowedHeaders) merged.set(key, value);
        const result = { status, data: revalidated.result.data, headers: merged };
        if (!newCookies.length) this.#remember(cacheKey, result);
        this.#observe(operation, wireBody, result.data);
        return this.#copy(result) as RawResponse<ResponseData<N>>;
      }
      const source = await response.text().catch((error: unknown) => {
        if (possibleChallenge) this.chat.close();
        if (stopped && this.#blocked) throw this.#blocked;
        throw error;
      });
      const responseContract =
        contract.responses[status] ?? (response.ok ? contract.responses["2XX"] : undefined);
      const schema = responseContract?.content?.["application/json"]?.schema;
      let data: unknown = source || undefined;
      if (source && (schema || allowedHeaders.get("content-type")?.includes("json"))) {
        if (response.ok) data = parseJson(source);
        else {
          try {
            data = parseJson(source);
          } catch {
            /* Preserve unexpected error text. */
          }
        }
      }
      const result = { status, data, headers: allowedHeaders };
      if (possibleChallenge) {
        this.#smsPhone = undefined;
        this.#deviceChallenge = readDeviceChallenge(data);
        if (!this.#deviceChallenge) this.chat.close();
      }
      if (!response.ok) throw new HingeHttpError(operation, result);
      if (!responseContract)
        throw new Error(`Unverified success status ${status} for ${operation}`);
      if (schema) validate(schema, data, `${operation} response`);
      else if (source) throw new Error(`Unverified response body for ${operation}`);
      if (access === "write" && (!ratingKey || operation === "removeMatch")) {
        this.#cache.clear();
        this.#rating.clear();
      }
      if (operation === "registerDeviceInstall")
        this.#session = { ...this.#session, installed: true };
      if (operation === "submitSmsOtp") {
        this.#session = validateSession({ ...this.#session, auth: data });
        this.#smsPhone = undefined;
      }
      if (operation === "validateDeviceAuthChallenge") {
        this.#session = validateSession({ ...this.#session, auth: data });
        this.#blocked = undefined;
      }
      if (operation === "initiateSmsLogin") {
        this.#smsPhone = (wireBody as RequestBody<"initiateSmsLogin">).phoneNumber;
      }
      if (operation === "getConnectionDetail") {
        const detail = data as ResponseData<"getConnectionDetail">;
        if (detail.subjectId !== requestedSubjectId)
          throw new Error("Connection identity mismatch");
        if (!detail.chatEnded && !detail.chatEndedByMe) {
          this.#lastActiveMatch = {
            subjectId: detail.subjectId,
            isHidden: detail.isHidden,
            observedAt: performance.now(),
          };
        }
      }
      if (operation === "getLikeSubject") {
        const like = data as ResponseData<"getLikeSubject">;
        const identity = this.#credentials().identityId;
        if (
          like.subjectId !== requestedSubjectId ||
          like.playerId !== identity ||
          like.subjectId === identity
        ) {
          throw new Error("Incoming Like identity mismatch");
        }
        this.#rating.likeSubject = like.subjectId;
      }
      this.#observe(operation, wireBody, data);
      if (undone) this.#undoneSkip = undone;
      if (validator) this.#remember(cacheKey, result);
      return this.#copy(result) as RawResponse<ResponseData<N>>;
    } catch (error) {
      if (
        access === "write" &&
        dispatched &&
        (statusReceived === undefined ||
          statusReceived >= 500 ||
          !(error instanceof HingeHttpError))
      ) {
        this.#blocked ??= new Error(
          "Write outcome is uncertain. Check native state before another action.",
        );
        this.chat.close();
      }
      throw error;
    } finally {
      this.#pending = false;
    }
  }

  #observe(operation: Operation, body: unknown, data: unknown): void {
    if (operation === "authorizePhotoUpload") {
      const { expires } = data as ResponseData<"authorizePhotoUpload">;
      if (Date.parse(expires) <= Date.now())
        throw new Error("Hinge returned an expired upload authorization");
    }
    if (operation === "rateOrSkipUser") {
      const rating = body as RequestBody<"rateOrSkipUser">;
      const { limit } = data as ResponseData<"rateOrSkipUser">;
      if (rating.rating === "skip") this.#lastSkip = rating;
      if (limit?.skipUndos !== undefined) this.#skipUndosLeft = limit.skipUndos;
    }
    if (operation === "getLikeLimit" || operation === "consumeSkipUndo") {
      this.#skipUndosLeft = (data as ResponseData<"getLikeLimit">).skipUndosLeft ?? undefined;
    }
    if (operation === "getStoreBoost") {
      const { remaining } = data as ResponseData<"getStoreBoost">;
      this.#boostBalance = { remaining, observed: Date.now() };
    }
    if (operation === "getBoost") {
      const boost = data as ResponseData<"getBoost">;
      if (Object.keys(boost).length === 0) this.#boostStatus = { end: null, observed: Date.now() };
      else if (boost.start && boost.end && boost.type !== undefined) {
        const start = Date.parse(boost.start);
        const end = Date.parse(boost.end);
        if (Number.isFinite(start) && end > start)
          this.#boostStatus = { end, observed: Date.now() };
      }
    }
    if (operation === "activateBoost") {
      const boost = data as ResponseData<"activateBoost">;
      const end = Date.parse(boost.end);
      if (end <= Date.now() || end <= Date.parse(boost.start)) {
        throw new Error("Invalid Boost activation interval");
      }
      this.#boostBalance = { remaining: boost.remaining, observed: Date.now() };
      this.#boostStatus = { end, observed: Date.now() };
    }
    if (operation === "authorizeVoiceNotePlayback") {
      const { url } = data as ResponseData<"authorizeVoiceNotePlayback">;
      const signed = URL.parse(url);
      if (
        signed?.origin !== "https://media.hingenexus.com" ||
        signed.username ||
        signed.password ||
        signed.hash
      ) {
        throw new Error("Voice playback URL is outside the verified media origin");
      }
    }
    if (operation === "getLoginConfig") {
      const config = data as ResponseData<"getLoginConfig">;
      this.#smsSupported = config.auth.signIn.methods.some(
        (method) => method.name === "sms" && method.detail === "v2",
      );
    }
    if (operation === "getRecommendations")
      this.#rating.feed = data as ResponseData<"getRecommendations">;
    if (operation === "listLikes") this.#rating.likes = data as ResponseData<"listLikes">;
    if (operation === "getPublicProfileContent")
      this.#rating.observeContent(data as ResponseData<"getPublicProfileContent">);
    if (operation === "reviewMessageText") {
      this.#rating.observeReview(
        body as RequestBody<"reviewMessageText">,
        data as ResponseData<"reviewMessageText">,
      );
    }
  }

  #remember(key: string, result: RawResponse<unknown>): void {
    const etag = result.headers.get("etag");
    const lifetime = cacheLifetime(result.headers);
    if (
      /(?:^|,)\s*no-store(?:,|\s|$)/i.test(result.headers.get("cache-control") ?? "") ||
      (!etag && !lifetime)
    ) {
      this.#cache.delete(key);
      return;
    }
    this.#cache.set(key, { expiresAt: Date.now() + lifetime, result });
    if (this.#cache.size > 32) {
      const oldest = this.#cache.keys().next().value;
      if (oldest) this.#cache.delete(oldest);
    }
  }

  #copy(response: RawResponse<unknown>): RawResponse<unknown> {
    return {
      status: response.status,
      headers: new Headers(response.headers),
      data: structuredClone(response.data),
    };
  }
}
