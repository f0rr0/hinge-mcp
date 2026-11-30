import { readLocalEvidence } from "./local-evidence";

type AndroidCall = {
  method: string;
  path: string;
  resolved_url_template?: string | null;
};
type IosEndpoint = {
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
export const jsonSuccess = (schema: Schema, description = "Successful response.") => ({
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
      "2XX": options.response ?? { description: "Success. No response schema is defined." },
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
  const swiftMethods = new Set<string>();
  for (const endpoint of ios.endpoints) {
    for (const { path } of endpoint.route_associations) {
      for (const { method } of endpoint.method_capabilities) {
        swiftMethods.add(routeKey(method, path));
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

  const candidates = new Set<string>();
  for (const call of android.calls) {
    if (!call.resolved_url_template?.startsWith("https://prod-api.hingeaws.net/")) continue;
    const key = routeKey(call.method, call.path);
    if (observed.has(key) || !swiftMethods.has(key)) continue;
    candidates.add(key);
  }

  let callable = 0;
  for (const key of candidates) {
    const entry = reviewed.get(key);
    if (!entry) throw new Error(`Missing native route review: ${key}`);
    reviewed.delete(key);
    const { path, method, operation } = entry;
    const { description, ...spec } = operation;
    const supported = spec["x-hinge-sdk"] !== "documented";
    if (supported) callable++;
    paths[path] ??= {};
    const methods = paths[path];
    methods[method] = {
      tags: [path.split("/")[1] ?? "REST"],
      ...(supported && typeof description === "string" ? { description } : {}),
      ...spec,
    };
  }
  if (reviewed.size)
    throw new Error(
      `Native review is outside the artifact-only set: ${[...reviewed.keys()].join(", ")}`,
    );
  return { artifactOnly: candidates.size, callable };
}
