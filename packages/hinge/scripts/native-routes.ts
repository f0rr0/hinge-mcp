import { readLocalEvidence } from "./local-evidence";

type AndroidCall = {
  id: string;
  method: string;
  path: string;
  resolved_url_template?: string | null;
  body_types: string[];
  response_type: string;
};
type IosEndpoint = {
  type: string;
  route_associations: { path: string }[];
  method_capabilities: { method: string }[];
};
const [android, ios] = await Promise.all([
  readLocalEvidence<{ calls: AndroidCall[] }>("android-10.12.0-2026-11-07.http-api.json"),
  readLocalEvidence<{ endpoints: IosEndpoint[] }>("ios-10.11.0-2026-11-07.http-api.json"),
]);

type Access = "read" | "write" | "documented";
type NativeOperation = {
  operationId: string;
  responses: Record<string, unknown>;
  "x-hinge-sdk": Access;
} & Record<string, unknown>;

export type NativeRoutes = Readonly<Record<string, Readonly<Record<string, NativeOperation>>>>;
export type Schema = Record<string, unknown>;

const liveReadChecks: Readonly<Record<string, number>> = {
  getMissingProfileBasics: 200,
  getUserTraits: 200,
  getTraitPreferenceOptOut: 200,
  getFreshStartEligibility: 200,
  getCuratedDiscover: 200,
  getPendingVerifications: 200,
  getSelfieVerificationDisclaimer: 200,
  getIdVerificationStatus: 500,
  getAppealNoticeCopy: 433,
};

export const text = { type: "string" };
export const nullableString = { type: ["string", "null"] };
export const boolean = { type: "boolean" };
export const integer = { type: "integer" };
export const list = (items: Schema) => ({ type: "array", items });
export const object = (
  properties: Record<string, Schema>,
  required = Object.keys(properties),
  additionalProperties = true,
) => ({ type: "object", properties, required, additionalProperties });
export const input = (properties: Record<string, Schema>, required?: string[]) =>
  object(properties, required, false);
const json = (schema: Schema) => ({ "application/json": { schema } });
export const jsonBody = (schema: Schema) => ({ required: true, content: json(schema) });
export const jsonSuccess = (schema: Schema, description = "Native success response.") => ({
  description,
  content: json(schema),
});
export const authenticated = [{ bearerAuth: [] }];

export function nativeOperation(
  operationId: string,
  summary: string,
  access: Access,
  options: {
    body?: Schema;
    response?: { description: string };
    description?: string;
    unauthenticated?: true;
  } = {},
): NativeOperation {
  return {
    operationId,
    summary,
    ...(options.description && { description: options.description }),
    security: options.unauthenticated ? [] : authenticated,
    ...(options.body && { requestBody: jsonBody(options.body) }),
    responses: {
      "2XX": options.response ?? { description: "Native success with no decoded body." },
    },
    "x-hinge-sdk": access,
  };
}

function routeKey(method: string, path: string) {
  return `${method.toUpperCase()} ${path.replace(/\{[^}]+\}/g, "{}")}`;
}

export function appendNativeRoutes(
  paths: Record<string, Record<string, unknown>>,
  ...groups: NativeRoutes[]
) {
  const observed = new Set(
    Object.entries(paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => routeKey(method, path)),
    ),
  );
  const swiftMethods = new Map<string, Set<string>>();
  for (const endpoint of ios.endpoints) {
    for (const { path } of endpoint.route_associations) {
      for (const { method } of endpoint.method_capabilities) {
        const key = routeKey(method, path);
        const types = swiftMethods.get(key) ?? new Set<string>();
        types.add(endpoint.type);
        swiftMethods.set(key, types);
      }
    }
  }

  const reviewed = new Map<
    string,
    { path: string; method: string; operation: NativeRoutes[string][string] }
  >();
  for (const routes of groups) {
    for (const [path, methods] of Object.entries(routes)) {
      for (const [method, operation] of Object.entries(methods)) {
        const key = routeKey(method, path);
        if (reviewed.has(key)) throw new Error(`Duplicate native route review: ${key}`);
        reviewed.set(key, { path, method, operation });
      }
    }
  }

  const candidates = new Map<string, typeof android.calls>();
  for (const call of android.calls) {
    if (!call.resolved_url_template?.startsWith("https://prod-api.hingeaws.net/")) continue;
    const key = routeKey(call.method, call.path);
    if (observed.has(key) || !swiftMethods.has(key)) continue;
    const matching = candidates.get(key) ?? [];
    matching.push(call);
    candidates.set(key, matching);
  }

  let callable = 0;
  for (const [key, calls] of candidates) {
    const entry = reviewed.get(key);
    if (!entry) throw new Error(`Missing native route review: ${key}`);
    reviewed.delete(key);
    const { path, method, operation: spec } = entry;
    if (spec["x-hinge-sdk"] !== "documented") callable++;
    const liveStatus = liveReadChecks[spec.operationId];
    if (liveStatus !== undefined && (method !== "get" || spec["x-hinge-sdk"] === "write")) {
      throw new Error(`Live read evidence requires a GET: ${key}`);
    }
    const evidence =
      liveStatus === 200
        ? "HTTP 200 response validated live on December 1, 2026."
        : liveStatus !== undefined
          ? `Live check on December 1, 2026 returned HTTP ${liveStatus}. The success schema is artifact-derived.`
          : "Wire contract derived from native artifacts. Server behavior is unverified.";
    paths[path] ??= {};
    const methods = paths[path];
    methods[method] = {
      tags: [path.split("/")[1] ?? "REST"],
      ...spec,
      description: [spec.description, evidence].filter(Boolean).join(" "),
      ...(liveStatus !== undefined && {
        "x-live-read": {
          date: "2026-12-01",
          status: liveStatus,
          schemaValidated: liveStatus === 200,
        },
      }),
      "x-hinge-native": {
        validation: "artifact-only",
        android: calls.map((record) => ({
          id: record.id,
          requestModels: record.body_types,
          responseModel: record.response_type,
        })),
        ios: [...(swiftMethods.get(key) ?? [])].sort(),
      },
    };
  }
  if (reviewed.size)
    throw new Error(
      `Native review is outside the artifact-only set: ${[...reviewed.keys()].join(", ")}`,
    );
  return { artifactOnly: candidates.size, callable };
}
