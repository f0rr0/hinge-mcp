import { isAbsolute } from "node:path";
import { version } from "../package.json";
import { readLocalEvidence } from "./local-evidence";
import { accountRoutes } from "./native-account";
import { contentRoutes } from "./native-content";
import { moderationRoutes } from "./native-moderation";
import { appendNativeRoutes } from "./native-routes";
import { socialRoutes } from "./native-social";
import { optionalFields, type Schema } from "./response-fields";

// Offline only. The export_corpus.py audit produces this input from HAR and mitmproxy
// recordings. Read only structural facts here and never echo capture data.
type Wire = {
  headers: [string, string][];
  json?: unknown;
};
type Capture = {
  host: string;
  method: string;
  path: string;
  status: number | null;
  request: Wire;
  response: Wire | null;
  is_replay: boolean;
};

const api = "prod-api.hingeaws.net";
const hosts = new Set([
  api,
  "chat.hingeprod.net",
  "presence.hingeprod.net",
  "media.hingenexus.com",
  "client-telemetry.hingeprod.net",
]);
const jsonMedia = "application/json";
const output = new URL("../openapi/hinge.openapi.json", import.meta.url);
const reference = await readLocalEvidence<{
  paths: Record<
    string,
    Record<
      string,
      {
        operationId: string;
        security: unknown[];
        requestBody?: { content: Record<string, unknown>; required?: boolean };
        responses: Record<string, unknown>;
        parameters?: unknown[];
      }
    >
  >;
  components: { schemas: Record<string, unknown> };
}>("native-reference.openapi.json");

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function shape(values: unknown[], request = false): Schema {
  if (!values.length) return {};
  const objects = values.filter(record);
  const arrays = values.filter(Array.isArray);
  const scalars = new Set(
    values
      .filter((value) => !record(value) && !Array.isArray(value))
      .map((value) => (value === null ? "null" : typeof value)),
  );
  if (!objects.length && !arrays.length) {
    const types = [...scalars].sort();
    return { type: types.length === 1 ? (types[0] ?? types) : types };
  }
  const variants: Schema[] = [...scalars].sort().map((type) => ({ type }));
  if (arrays.length) variants.push({ type: "array", items: shape(arrays.flat(), request) });
  if (objects.length) {
    const fields = new Map<string, unknown[]>();
    for (const object of objects) {
      for (const [key, value] of Object.entries(object)) {
        const samples = fields.get(key) ?? [];
        samples.push(value);
        fields.set(key, samples);
      }
    }
    // Large or dynamically keyed objects (locales, UUIDs, prompt names,
    // settings experiments) remain maps. Never preserve their literal keys.
    const fixed =
      fields.size <= 120 &&
      [...fields.keys()].every(
        (key) =>
          /^(?:[a-zA-Z_][a-zA-Z0-9_]{0,47}|[0-9]{1,2})$/.test(key) &&
          !["__proto__", "constructor", "prototype"].includes(key),
      );
    if (!fixed) variants.push({ type: "object", additionalProperties: true });
    else {
      const properties = Object.fromEntries(
        [...fields.entries()]
          .sort(([a], [b]) => a.localeCompare(b, "en"))
          .map(([key, samples]) => [key, shape(samples, request)]),
      );
      const required = Object.keys(properties).filter(
        (key) => fields.get(key)?.length === objects.length,
      );
      variants.push({
        type: "object",
        properties,
        ...(required.length ? { required } : {}),
        additionalProperties: !request,
      });
    }
  }
  return variants.length === 1 && variants[0] ? variants[0] : { anyOf: variants };
}

// Photo and answer metadata varies across public profiles, prompts and matches.
// Keep the identity of each response and any data used to authorize writes strict.
function socialResponse(path: string, method: string, schema: Schema) {
  const fields = schema.properties;
  const entry = schema.items?.properties;
  if (path === "/user/v3/public" && entry?.profile?.properties) {
    entry.profile.properties.educationAttained = { type: ["integer", "null"] };
    optionalFields(entry.profile);
    optionalFields(entry.profile.properties.location);
  }
  if (path === "/content/v2/public" || (path === "/content/v2" && method === "GET")) {
    const wrapper = path === "/content/v2/public" ? schema.items : schema;
    optionalFields(wrapper, ["userId"]);
    const content = wrapper?.properties?.content;
    optionalFields(content);
    const media = content?.properties;
    optionalFields(media?.photos?.items, ["url"]);
    const answer = media?.answers?.items;
    optionalFields(answer);
    optionalFields(answer?.properties?.feedback);
    optionalFields(answer?.properties?.transcriptionMetadata);
    optionalFields(media?.endorsements?.items, [
      "contentId",
      "contentType",
      "endorserName",
      "promptId",
      "relationship",
    ]);
    optionalFields(media?.endorsements?.items?.properties?.transcriptionMetadata);
    optionalFields(media?.dateIdea);
    optionalFields(media?.promptPoll);
    optionalFields(media?.videoPrompt);
  }
  if (path === "/rec/v2" && fields) {
    const feed = fields.feeds?.items;
    optionalFields(feed, ["id", "origin", "permission", "subjects"]);
    optionalFields(fields.activePills?.items, ["id", "pillType"]);
    const subject = feed?.properties?.subjects?.items;
    optionalFields(subject, ["subjectId", "ratingToken"]);
    if (subject?.properties) {
      // The original sample only contained null enhancements and placeholder pairing keys.
      subject.properties.enhancements = { type: ["object", "null"], additionalProperties: true };
      const pairing = subject.properties.pairing?.anyOf?.find((part) => part.type === "object");
      optionalFields(pairing);
      optionalFields(pairing?.properties?.sender);
      optionalFields(pairing?.properties?.unused3);
    }
    if (schema.required) schema.required = schema.required.filter((key) => key !== "cacheControl");
  }
  if (path === "/standouts/v3") {
    optionalFields(schema, ["status"]);
    const item = fields?.standouts?.items;
    optionalFields(item, ["subjectId", "ratingToken"]);
    optionalFields(item?.properties?.content);
  }
  if (path === "/likelimit" || path === "/likelimit/consume") {
    optionalFields(schema, ["likesLeft", "freeSuperlikesLeft", "superlikesLeft"]);
  }
  if (path === "/like/v2" || path === "/like/subject/{subjectId}") {
    if (path === "/like/v2")
      optionalFields(schema, ["likes", "hiddenLikes", "sorts", "sortedLikes"]);
    const like = path === "/like/v2" ? fields?.likes?.items : schema;
    optionalFields(like, ["subjectId", "playerId"]);
    optionalFields(like?.properties?.rating);
    optionalLikedContent(like?.properties?.rating?.properties?.content?.items);
  }
  if (path === "/connection/v2" || path === "/connection/subject/{subjectId}") {
    if (path === "/connection/v2") optionalFields(schema, ["connections", "yourTurnMatchLimit"]);
    const match = path === "/connection/v2" ? fields?.connections?.items : schema;
    optionalFields(match, ["subjectId", "chatEnded", "chatEndedByMe", "isHidden", "showLaneNudge"]);
    optionalLikedContent(match?.properties?.sentContent?.items);
  }
}

function optionalLikedContent(item: Schema | undefined) {
  // ApiLikedContent is a union. The captured Like detail happened to contain a photo.
  optionalFields(item);
  for (const name of ["photo", "video", "prompt"]) optionalFields(item?.properties?.[name]);
}

const nativePatches = {
  "/preference/v2/selected": "PreferencesUpdateRequest",
  "/user/v3": "ProfileUpdateRequest",
} as const;

function closedWriteSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(closedWriteSchema);
  if (!record(value)) return value;
  return {
    ...Object.fromEntries(
      Object.entries(value).map(([key, member]) => [key, closedWriteSchema(member)]),
    ),
    ...(value.type === "object" && record(value.properties) ? { additionalProperties: false } : {}),
  };
}

function requestShape(path: string, method: string, samples: unknown[]): Schema {
  const patch = nativePatches[path as keyof typeof nativePatches];
  if (method === "PATCH" && patch) return { $ref: `#/components/schemas/${patch}` };
  const schema = shape(samples, true);
  if (["/user/v3/public", "/content/v2/public"].includes(path)) {
    const ids = schema.properties?.ids;
    const token = schema.properties?.viewToken;
    if (!ids?.items || !token) throw new Error("Missing public profile selection contract");
    ids.minItems = 1;
    ids.maxItems = 21;
    ids.uniqueItems = true;
    ids.items.minLength = 1;
    token.minLength = 1;
  }
  if (path === "/likelimit/consume" && schema.properties) {
    schema.properties.skipUndos = { type: "integer", const: 1 };
  }
  if (path === "/rate/v1/match" && schema.properties) {
    Object.assign(schema.properties, {
      origin: { type: "string", const: "connection" },
      rating: { type: "string", const: "block" },
      secondChanceEligible: { type: "boolean", const: true },
      created: { type: "string", format: "date-time" },
      ratingId: { type: "string", minLength: 1 },
      sessionId: { type: "string", minLength: 1 },
      subjectId: { type: "string", pattern: "^[A-Za-z0-9_-]+$" },
    });
  }
  if (path === "/cdn/token" && schema.properties?.params?.properties) {
    Object.assign(schema.properties.params.properties, {
      phash: { type: "string", minLength: 1 },
      tags: { type: "string", minLength: 1 },
    });
  }
  if (path === "/rec/v2" && schema.properties) {
    schema.properties.genderPrefId = { type: "integer" };
  }
  if (path === "/connection/hide" && schema.properties) {
    schema.properties.subjectId = { type: "string", pattern: "^[A-Za-z0-9_-]+$" };
  }
  if (path === "/content/v1/photos" && schema.properties?.photos) {
    schema.properties.photos.minItems = 1;
    schema.properties.photos.maxItems = 6;
    const photo = schema.properties.photos.items?.properties;
    if (!photo) throw new Error("Missing native photo item contract");
    Object.assign(photo, {
      caption: { type: "string" },
      location: { type: "string" },
      promptId: { type: "string" },
      videoUrl: { type: "string" },
      videos: {
        type: "array",
        items: {
          type: "object",
          properties: {
            height: { type: "integer" },
            width: { type: "integer" },
            url: { type: "string" },
            quality: { type: "string" },
          },
          additionalProperties: false,
        },
      },
    });
  }
  return schema;
}

function accountResponse(path: string, schema: Schema) {
  const fields = schema.properties;
  if (!fields) return;
  switch (path) {
    case "/user/v3": {
      // PlayerResponse and PlayerApiProfileV3 both allow sparse profile data.
      optionalFields(schema, ["userId", "profile", "paused"]);
      optionalFields(fields.profile);
      const profile = fields.profile?.properties;
      optionalFields(profile?.location);
      for (const name of ["works", "jobTitle", "hometown"]) {
        const value = profile?.[name]?.properties?.value;
        if (value) value.type = ["string", "null"];
      }
      break;
    }
    case "/preference/v2/selected":
      // SelectedPreferences, DealBreakers and each gender group are sparse.
      // A supplied range still needs both endpoints.
      optionalFields(schema);
      optionalFields(fields.dealbreakers);
      optionalFields(fields.dealbreakers?.properties?.genderedAge);
      optionalFields(fields.dealbreakers?.properties?.genderedHeight);
      optionalFields(fields.genderedAgeRanges);
      optionalFields(fields.genderedHeightRanges);
      break;
    case "/config/v3/preferences":
      optionalFields(schema);
      optionalFields(fields.genderedAgeRanges);
      optionalFields(fields.genderedHeightRanges);
      optionalFields(fields.vices);
      optionalFields(fields.virtues);
      optionalFields(fields.vitals);
      break;
    case "/config/v3":
      optionalFields(fields.vices);
      optionalFields(fields.virtues);
      optionalFields(fields.vitals);
      break;
    case "/content/v1/settings":
      optionalFields(schema);
      break;
    case "/notification/v1/settings":
      optionalFields(fields.notification_settings);
      optionalFields(fields.notification_settings?.properties?.email);
      optionalFields(fields.notification_settings?.properties?.push);
      break;
    case "/store/v2/account":
      optionalFields(schema);
      optionalFields(fields.account, ["previousSubscriber"]);
      if (fields.subscription?.properties?.billingCycleStart) {
        fields.subscription.properties.billingCycleStart.type = ["string", "null"];
        const required = fields.subscription.required;
        if (required)
          fields.subscription.required = required.filter((k) => k !== "billingCycleStart");
      }
      break;
  }
}

function responseShape(path: string, method: string, samples: unknown[]): Schema {
  const schema = shape(samples);
  if (path === "/login/config" && schema.properties?.auth?.properties) {
    // iOS AuthMethod.detail is optional. Android requires the method name.
    schema.required = ["auth"];
    const auth = schema.properties.auth;
    auth.required = ["signIn"];
    const signUp = auth.properties?.signUp;
    if (signUp) signUp.type = ["object", "null"];
    if (schema.properties.treatments) schema.properties.treatments.type = ["array", "null"];
    for (const group of [auth.properties?.signIn, signUp]) {
      const item = group?.properties?.methods?.items;
      if (item?.properties) {
        item.required = ["name"];
        item.properties.detail = { type: ["string", "null"] };
      }
    }
  }
  if (path === "/auth/sms/v2" && method === "POST" && schema.properties?.token) {
    // The direct SMS response and device challenge share NewAuthResponse.
    schema.required = ["expires", "identityId", "token"];
    schema.properties.migratedUser = { type: ["boolean", "null"] };
    schema.properties.returningUser = { type: ["boolean", "null"] };
  }
  if (path === "/rec/v2" && schema.properties?.feeds?.items?.properties?.preview) {
    schema.properties.feeds.items.properties.preview = {
      type: ["object", "null"],
      additionalProperties: true,
    };
  }
  if (path === "/connection/v2" || path === "/connection/subject/{subjectId}") {
    const connection = path === "/connection/v2" ? schema.properties?.connections?.items : schema;
    const video = connection?.properties?.sentContent?.items?.properties?.video;
    const topLeft = video?.properties?.boundingBox?.properties?.topLeft;
    // Later native captures omit the prompt ID and top-left x coordinate on match videos.
    if (video?.required) video.required = video.required.filter((key) => key !== "promptId");
    if (topLeft?.required) {
      const required = topLeft.required.filter((key) => key !== "x");
      if (required.length) topLeft.required = required;
      else delete topLeft.required;
    }
  }
  if (
    ["/rate/v2/initiate", "/rate/v2/respond", "/rate/v1/match"].includes(path) &&
    schema.properties?.limit
  ) {
    schema.properties.limit = { $ref: "#/components/schemas/RatingLimit" };
  }
  socialResponse(path, method, schema);
  if (path === "/preference/v2/selected" && method === "GET" && schema.properties) {
    const range: Schema = { $ref: "#/components/schemas/RangeDetails" };
    Object.assign(schema.properties, {
      ageRange: { anyOf: [range, { type: "null" }] },
      heightRange: { anyOf: [range, { type: "null" }] },
      distancePolygon: {
        type: ["array", "null"],
        items: { type: "array", items: { type: "number" } },
      },
      selfieVerifiedV2: { type: ["integer", "null"] },
      userId: { type: ["string", "null"] },
    });
  }
  if (path === "/cdn/token" && schema.properties) {
    Object.assign(schema.properties, {
      expires: { type: "string", format: "date-time" },
      key: { type: "string", minLength: 1 },
      timestamp: { type: "string", pattern: "^[0-9]+$" },
      token: { type: "string", minLength: 1 },
    });
  }
  if (path === "/store/boost/activate" && schema.properties) {
    Object.assign(schema.properties, {
      start: { type: "string", format: "date-time" },
      end: { type: "string", format: "date-time" },
      remaining: { type: "integer", minimum: 0 },
    });
  }
  if (path === "/user/v3" && method === "GET") {
    const fields = schema.properties?.profile?.properties;
    // Some self-profile attributes were always unset for the captured account.
    // The native profile models define their shapes when populated.
    const optionalText = ["ethnicitiesText", "genderIdentity", "relationshipTypesText"];
    const optionalNumber = ["drugs", "marijuana", "zodiac"];
    const optionalLists = ["languagesSpoken", "pets", "pronouns"];
    if (fields) {
      for (const name of optionalText) fields[name] = { type: ["string", "null"] };
      for (const [names, value] of [
        [optionalNumber, { type: ["integer", "null"] }],
        [optionalLists, { type: ["array", "null"], items: { type: "integer" } }],
      ] as const) {
        for (const name of names) {
          fields[name] = {
            anyOf: [
              { type: "null" },
              {
                type: "object",
                properties: { value, visible: { type: ["boolean", "null"] } },
                additionalProperties: true,
              },
            ],
          };
        }
      }
    }
  }
  if (method === "GET") accountResponse(path, schema);
  return schema;
}

const readPosts = new Set([
  "/cdn/v1/token/connection-asset-url",
  "/consent/user/get",
  "/content/v2/public",
  "/flag/textreview",
  "/offers/v2/eligible",
  "/preference/v2/pool-health",
  "/prompts",
  "/rec/v2",
  "/store/v6/product",
  "/user/v3/public",
  "/v1/personalized",
  "/flow",
  "/flow/basics",
]);
const writes: Record<string, { description: string; id?: string }> = {
  "POST /auth/sms/v2/initiate": {
    description:
      "Sends an SMS. Read login config for SMS v2 availability and use the configured device ID on a signed-out client.",
  },
  "POST /auth/sms/v2": {
    description:
      "Use the same signed-out client, phone, and configured device and installation IDs from SMS initiation. Submit the received code after registration.",
  },
  "POST /identity/install": {
    description:
      "Register the configured installation once on a new, signed-out client before submitting the SMS code.",
  },
  "PUT /connection/hide": {
    description: "Hide one explicitly selected connection using its native subject ID.",
  },
  "PUT /content/v1/photos": {
    description:
      "Replaces the gallery. Send all one to six photos to retain in their desired order. The account config determines required slots.",
  },
  "PATCH /preference/v2/selected": {
    description:
      "Send one sparse object in an array. Ranges require minimum ≤ maximum. Polygon points are longitude/latitude pairs. Choose either radius or polygon fields.",
  },
  "PATCH /user/v3": { description: "Send only the profile fields or account flags to change." },
  "POST /notification/v1/settings": {
    id: "registerPushToken",
    description: "Supply a push token issued to the configured device.",
  },
  "POST /rate/v2/initiate": {
    description:
      "Use the current recommendation ticket and session. Likes and notes need one fetched asset or answer. Notes require the exact cleared text and review ID. Skips take no content.",
  },
  "POST /rate/v2/respond": {
    description:
      "Accept a standard incoming Like using the current queue or an exact account-bound Like detail. Use the configured session ID.",
  },
  "POST /inappnotifications/v1/view": {
    description: "Record an actual notification view with its native context and view time.",
  },
  "POST /cdn/token": {
    id: "authorizePhotoUpload",
    description:
      "Issue an expiring upload grant for the selected photo’s hash and tags. Upload and gallery save are separate operations.",
  },
  "POST /likelimit/consume": {
    id: "consumeSkipUndo",
    description:
      "Pass the last acknowledged skip’s subject ID as the SDK’s expectedSubjectId. A known undo allowance is required. A new rating requires a fresh ticket and new rating ID.",
  },
  "POST /rate/v1/match": {
    id: "removeMatch",
    description:
      "Read the active connection first. Use the configured session ID and a stable rating ID.",
  },
  "POST /store/boost/activate": {
    id: "activateBoost",
    description:
      "Activates one owned Boost. Read a positive Boost balance and inactive state within the prior minute.",
  },
};
const rpcNotes: Record<string, string> = {
  ListConversations:
    "Reads one page, up to 20 conversations. Pass the opaque next cursor for another page.",
  ListMessages:
    "Use the exact conversation and peer IDs. The SDK reads a single page, up to 40 messages, without marking it read.",
  Subscribe:
    "One passive subscription per client. An abort signal is required and the call is capped at six minutes.",
  CreateConversation:
    "Requires confirmation and an active match. Returns the existing conversation if available.",
  SendMessage:
    "Text, read receipts, emoji and typing require confirmation, fresh active conversation and head checks, and a foreground acknowledgment. Quotes and reactions target displayed messages. Text requires a stable deduplication ID. Typing composition is capped at 20 seconds. Acknowledgment records service acceptance.",
  Watch:
    "One passive watch per chat or presence service. An abort signal is required and the call is capped at 30 seconds.",
  Connect: "Used by the SDK before a confirmed chat action.",
};
const readNotes: Record<string, string> = {
  getPublicProfiles:
    "Send up to 21 distinct IDs and the view token from the corresponding native listing.",
  getPublicProfileContent:
    "Send up to 21 distinct IDs and the view token from the corresponding native listing.",
  getRecommendations:
    "Use the session account as playerId. The SDK revalidates matching responses with If-None-Match.",
  getStandouts: "The SDK revalidates matching responses using the native ETag request header.",
  reviewMessageText:
    "Submit only the exact text and recipient intended for the action. A cleared review is required for a Like note.",
  getExportStatus: "Reads an existing export’s status. Treat any returned download URL as private.",
};
const publicPaths = new Set([
  "/login/config",
  "/identity/install",
  "/auth/sms/v2",
  "/auth/sms/v2/initiate",
  "/auth/device/validate",
]);
const captureOnly = /^\/(?:attestation|metric|clienttelemetryauth)(?:\/|$)/;

const input = Bun.argv.slice(2);
if (!input.length || input.some((path) => !isAbsolute(path))) {
  throw new Error("Supply absolute paths to private offline capture corpus exports");
}
const groups = new Map<string, Capture[]>();
let count = 0;
for (const file of input) {
  const captures = (await Bun.file(file).json()) as Capture[];
  for (const capture of captures) {
    if (capture.is_replay || !hosts.has(capture.host)) continue;
    const pathname = new URL(capture.path, `https://${capture.host}`).pathname
      .replace(/^\/(connection|like)\/subject\/[^/]+$/, "/$1/subject/{subjectId}")
      .replace(/^\/(image|video)\/.+$/, "/$1/{asset}");
    const key = `${capture.host} ${capture.method} ${pathname}`;
    const group = groups.get(key) ?? [];
    group.push(capture);
    groups.set(key, group);
    count++;
  }
}

const paths: Record<string, Record<string, unknown>> = {};
const json = (schema: Schema) => ({ [jsonMedia]: { schema } });
const rpcContent = (message: string) => ({
  "application/grpc": {
    schema: { type: "string", format: "binary" },
    "x-protobuf-message": message,
  },
});
function header(wire: Wire | null, name: string) {
  return wire?.headers.find(([key]) => key.toLowerCase() === name)?.[1];
}
for (const [key, captures] of [...groups].sort(([a], [b]) => a.localeCompare(b, "en"))) {
  const [host, method, path] = key.split(" ") as [string, string, string];
  const verb = method.toLowerCase();
  const earlier = reference.paths[path]?.[verb];
  const rpc = path.match(/^\/(.+)\/([^/]+)$/);
  const isRpc = host === "chat.hingeprod.net" || host === "presence.hingeprod.net";
  const isChat = isRpc && rpc?.[1] === "chat.v1.ChatService";
  const rpcName = isRpc ? rpc?.[2] : undefined;
  const rpcService = isRpc ? rpc?.[1] : undefined;
  const listening = rpcName === "Subscribe" || rpcName === "Watch" || rpcName === "Connect";
  const medium = host === "media.hingenexus.com";
  const action = host === api ? writes[`${method} ${path}`] : undefined;
  const read =
    host === api &&
    path !== "/user/repeat" &&
    !captureOnly.test(path) &&
    (method === "GET" || readPosts.has(path));
  const executable = action
    ? "write"
    : read
      ? "read"
      : rpcName === "Watch" || (isChat && rpcName && Object.hasOwn(rpcNotes, rpcName))
        ? "grpc"
        : rpcName === "Connect"
          ? "internal"
          : medium
            ? "media"
            : "documented";
  const servers: { url: string; description?: string }[] = isRpc
    ? [
        { url: `https://${host}:50051`, description: "Default gRPC port" },
        {
          url: `https://${host}:443`,
          description: "HTTPS gRPC port",
        },
      ]
    : [{ url: `https://${host}` }];
  const operationId =
    action?.id ??
    earlier?.operationId ??
    (isRpc
      ? `${host.split(".")[0]}${rpcName}`
      : `${verb}${path
          .replace(/[{}]/g, "")
          .split(/[^a-zA-Z0-9]+/)
          .filter(Boolean)
          .map((word) => word[0]?.toUpperCase() + word.slice(1))
          .join("")}`);
  const description =
    executable === "documented"
      ? undefined
      : (action?.description ??
        (rpcName ? rpcNotes[rpcName] : readNotes[operationId]) ??
        (medium
          ? "Use the exact native CDN URL. Media GETs carry no account credentials or redirects. The SDK accepts one byte range."
          : undefined));
  const query = captures.map((c) => new URL(c.path, `https://${host}`).searchParams);
  const parameters: unknown[] = [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
    in: "path",
    name,
    required: true,
    schema: { type: "string", minLength: 1 },
  }));
  for (const name of [...new Set(query.flatMap((params) => [...params.keys()]))].sort()) {
    if (!/^[a-zA-Z_][a-zA-Z_0-9]{0,39}$/.test(name))
      throw new Error("Unexpected query key in capture");
    parameters.push({
      in: "query",
      name,
      required: query.every((params) => params.has(name)),
      schema: { type: "string" },
    });
  }
  if (medium && captures.some((c) => header(c.request, "range"))) {
    parameters.push({
      in: "header",
      name: "Range",
      schema: { type: "string", pattern: "^bytes=[0-9]+-[0-9]*$" },
    });
  }
  const requestSamples = captures.flatMap((c) => (c.request.json == null ? [] : [c.request.json]));
  const responses: Record<string, unknown> = {
    default: {
      description: "Unexpected status. Inspect the actual response before taking another action.",
    },
  };
  for (const status of [
    ...new Set(captures.flatMap((c) => (c.status === null ? [] : [c.status]))),
  ].sort()) {
    const observed = captures.filter((c) => c.status === status);
    const samples = observed.flatMap((c) => (c.response?.json == null ? [] : [c.response.json]));
    const mediaTypes = [
      ...new Set(observed.flatMap((c) => header(c.response, "content-type") ?? [])),
    ].sort();
    responses[status] = {
      description: isRpc
        ? "HTTP status. gRPC status and trailers determine RPC success."
        : status >= 200 && status < 300
          ? "Successful response."
          : `HTTP ${status} response.`,
      ...(samples.length ? { content: json(responseShape(path, method, samples)) } : {}),
      ...(medium && status < 300
        ? {
            content: Object.fromEntries(
              mediaTypes.map((name) => [name, { schema: { type: "string", format: "binary" } }]),
            ),
          }
        : {}),
      ...(isRpc && status === 200
        ? {
            content: rpcContent(
              `${rpcService?.split(".").slice(0, -1).join(".")}.${rpcName === "Watch" ? "HealthCheckResponse" : `${rpcName}Response`}`,
            ),
          }
        : {}),
    };
  }
  const authObserved = captures.filter((c) =>
    c.request.headers.some(([name]) => name.toLowerCase() === "authorization"),
  ).length;
  const validators = ["If-None-Match", "ETag"].filter((name) =>
    captures.some((c) => c.status === 304 && header(c.request, name.toLowerCase())),
  );
  for (const name of validators)
    parameters.push({
      in: "header",
      name,
      schema: { type: "string" },
    });
  const operation = {
    operationId,
    ...(description && { description }),
    summary: `${method} ${path}`,
    tags: [
      isRpc
        ? "gRPC"
        : medium
          ? "Media"
          : host === api
            ? (path.split("/")[1] ?? "REST")
            : "Telemetry",
    ],
    ...(host !== api ? { servers } : {}),
    security:
      publicPaths.has(path) || authObserved === 0
        ? []
        : authObserved < captures.length
          ? [{}, { bearerAuth: [] }]
          : [{ bearerAuth: [] }],
    ...(parameters.length ? { parameters } : {}),
    ...(requestSamples.length
      ? {
          requestBody: {
            required: requestSamples.length === captures.length,
            content: json(requestShape(path, method, requestSamples)),
          },
        }
      : {}),
    ...(isRpc
      ? {
          requestBody: {
            required: true,
            content: rpcContent(
              `${rpcService?.split(".").slice(0, -1).join(".")}.${rpcName === "Watch" ? "HealthCheckRequest" : `${rpcName}Request`}`,
            ),
          },
          "x-grpc-cardinality":
            rpcName === "Connect" ? "bidirectional" : listening ? "server-streaming" : "unary",
        }
      : {}),
    responses,
    "x-hinge-sdk": executable,
  };
  const already = paths[path]?.[verb];
  if (already) {
    // Health.Watch has the same protobuf contract on both hosts.
    if (path !== "/grpc.health.v1.Health/Watch") throw new Error(`Ambiguous host for ${path}`);
    const merged = already as typeof operation;
    merged.servers?.push(...servers);
  } else {
    const methods = paths[path] ?? {};
    methods[verb] = operation;
    paths[path] = methods;
  }
}

// Keep separately verified contracts distinct from the replay-filtered corpus.
const voicePath = "/cdn/v1/token/connection-asset-url";
const voice = reference.paths[voicePath]?.post;
if (!voice) throw new Error("Missing verified voice playback reference");
paths[voicePath] ??= {
  post: {
    operationId: voice.operationId,
    summary: "Authorize playback of one known secure voice recording",
    description:
      "Use the exact peer and CDN IDs from the received voice asset. Play the expiring URL as returned through the native CDN.",
    tags: ["cdn"],
    security: voice.security,
    requestBody: {
      required: true,
      content: json({
        type: "object",
        additionalProperties: false,
        required: ["subjectId", "cdnId"],
        properties: {
          subjectId: { type: "string", minLength: 1 },
          cdnId: { type: "string", minLength: 1 },
        },
      }),
    },
    responses: {
      200: {
        description: "Expiring signed playback URL.",
        content: {
          [jsonMedia]: {
            schema: { $ref: "#/components/schemas/VoiceNoteUrlResponse" },
          },
        },
      },
    },
    "x-hinge-sdk": "read",
  },
};

const native = appendNativeRoutes(
  paths,
  accountRoutes,
  contentRoutes,
  moderationRoutes,
  socialRoutes,
);
const schema = {
  openapi: "3.1.0",
  info: {
    title: "Hinge native API",
    version,
    description:
      "Unofficial Hinge API reference. Use x-hinge-sdk to check how an operation is exposed. Operations marked documented are for reference only. SDK writes require confirmation.",
    license: {
      name: "PolyForm Shield 1.0.0",
      url: "https://polyformproject.org/licenses/shield/1.0.0",
    },
  },
  servers: [{ url: `https://${api}` }],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } },
    schemas: {
      VoiceNoteUrlResponse: reference.components.schemas.VoiceNoteUrlResponse,
      RangeDetails: reference.components.schemas.RangeDetails,
      RatingLimit: {
        anyOf: [
          { type: "null" },
          {
            type: "object",
            properties: Object.fromEntries(
              ["likes", "skipUndos", "snoozes", "superlikes"].map((name) => [
                name,
                { type: "integer" },
              ]),
            ),
            additionalProperties: true,
          },
        ],
      },
      ...Object.fromEntries(
        Object.values(nativePatches).map((name) => {
          const schema = reference.components.schemas[name];
          if (!schema) throw new Error(`Missing audited write schema: ${name}`);
          return [name, closedWriteSchema(schema)];
        }),
      ),
    },
  },
  paths: Object.fromEntries(Object.entries(paths).sort(([a], [b]) => a.localeCompare(b, "en"))),
};

await Bun.write(output, `${JSON.stringify(schema, null, 2)}\n`);
console.log(`Indexed ${count} original requests across ${groups.size} host/method/path contracts`);
console.log(
  `Reviewed ${native.artifactOnly} artifact-only contracts with ${native.callable} callable operations`,
);
