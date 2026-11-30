import { createRegistry, type DescMessage, equals, fromBinary, toBinary } from "@bufbuild/protobuf";
import type { AnySchema } from "ajv";
import spec from "../openapi/hinge.openapi.json";
import { validate } from "../src/contracts";
import { ChatService } from "../src/generated/proto/chat/v1/chat_pb";
import { Health } from "../src/generated/proto/grpc/health/v1/health_pb";
import { PresenceService } from "../src/generated/proto/presence/v1/presence_pb";
import { readLocalEvidence } from "./local-evidence";

type JsonMedia = { content?: Record<string, { schema: AnySchema } | undefined> };
type CapturedOperation = {
  requestBody?: JsonMedia & { required?: boolean };
  responses: Record<string, JsonMedia>;
  servers?: { url: string }[];
  parameters?: { in: string; name: string; required?: boolean; schema: AnySchema }[];
};
type Exchange = {
  host: string;
  method: string;
  path: string;
  status: number | null;
  is_replay: boolean;
  request: { json?: unknown; frames?: string[]; headers: [string, string][] };
  response: { json?: unknown; frames?: string[]; headers: [string, string][] } | null;
};

const [corpus, frames] = Bun.argv.slice(2);
if (!corpus || !frames) throw new Error("Supply the offline corpus and protobuf roundtrip exports");
const inventory = await readLocalEvidence<{
  operations: { host: string; method: string; path: string }[];
}>("native-2026-11-08.capture-inventory.json");
const paths = spec.paths as unknown as Record<string, Record<string, CapturedOperation>>;
const api = "prod-api.hingeaws.net";
const observed = new Set<string>();
let requests = 0;
let responses = 0;
let wireFrames = 0;
let queryValues = 0;
let wireHeaders = 0;
let mediaResponses = 0;
const types = new Map<string, DescMessage>();
const compareFields = {
  unknown: true,
  registry: createRegistry(ChatService.file, Health.file, PresenceService.file),
};
for (const service of [ChatService, Health, PresenceService]) {
  for (const method of service.methods) {
    const path = `/${service.typeName}/${method.name}`;
    types.set(`request ${path}`, method.input);
    types.set(`response ${path}`, method.output);
  }
}

function contract(host: string, method: string, path: string) {
  const operation = paths[path]?.[method.toLowerCase()];
  const hosts = operation?.servers?.map((server) => new URL(server.url).hostname) ?? [api];
  if (!operation || !hosts.includes(host))
    throw new Error(`Missing route: ${host} ${method} ${path}`);
  return operation;
}

for (const exchange of (await Bun.file(corpus).json()) as Exchange[]) {
  if (exchange.is_replay) continue;
  const { host, method, status } = exchange;
  const url = new URL(exchange.path, `https://${host}`);
  const path = url.pathname
    .replace(/^\/(connection|like)\/subject\/[^/]+$/, "/$1/subject/{subjectId}")
    .replace(/^\/(image|video)\/.+$/, "/$1/{asset}");
  const operation = contract(host, method, path);
  observed.add(`${host} ${method} ${path}`);
  const query = new Map(
    operation.parameters
      ?.filter((parameter) => parameter.in === "query")
      .map((parameter) => [parameter.name, parameter]),
  );
  for (const [name, value] of url.searchParams) {
    const parameter = query.get(name);
    if (!parameter)
      throw new Error(`Unexpected or repeated captured query parameter: ${method} ${path}`);
    validate(parameter.schema, value, `${method} ${path} capture query`);
    query.delete(name);
    queryValues++;
  }
  if ([...query.values()].some((parameter) => parameter.required)) {
    throw new Error(`Missing required captured query parameter: ${method} ${path}`);
  }
  const headers = new Headers(exchange.request.headers);
  const knownHeaders = operation.parameters?.filter((parameter) => parameter.in === "header") ?? [];
  if (status === 304 && !knownHeaders.some(({ name }) => headers.has(name))) {
    throw new Error(`Missing captured cache validator: ${method} ${path}`);
  }
  for (const name of ["Range", "ETag", "If-None-Match"]) {
    const value = headers.get(name);
    if (value === null) continue;
    const parameter = knownHeaders.find(
      (parameter) => parameter.name.toLowerCase() === name.toLowerCase(),
    );
    if (!parameter)
      throw new Error(`Unexpected captured request header: ${method} ${path} ${name}`);
    validate(parameter.schema, value, `${method} ${path} capture header`);
    wireHeaders++;
  }
  for (const [direction, message] of [
    ["request", exchange.request],
    ["response", exchange.response],
  ] as const) {
    for (const frame of message?.frames ?? []) {
      const schema = types.get(`${direction} ${path}`);
      if (!schema) throw new Error(`Missing protobuf contract for ${path}`);
      const bytes = Buffer.from(frame, "base64");
      const decoded = fromBinary(schema, bytes);
      if (
        !equals(
          schema,
          decoded,
          fromBinary(schema, bytes, { readUnknownFields: false }),
          compareFields,
        )
      ) {
        throw new Error(`Unmodeled protobuf field in ${direction} ${path}`);
      }
      if (!equals(schema, decoded, fromBinary(schema, toBinary(schema, decoded)), compareFields)) {
        throw new Error(`Wire frame roundtrip failed for ${direction} ${path}`);
      }
      wireFrames++;
    }
  }
  const jsonRequest = operation.requestBody?.content?.["application/json"];
  if (jsonRequest && operation.requestBody?.required && exchange.request.json == null) {
    throw new Error(`Missing required captured JSON body: ${method} ${path}`);
  }
  if (exchange.request.json != null) {
    if (!jsonRequest) throw new Error(`Missing JSON request contract: ${method} ${path}`);
    validate(jsonRequest.schema, exchange.request.json, `${method} ${path} capture request`);
    requests++;
  }
  if (status === null) continue;
  const capturedResponse = operation.responses[status];
  if (!capturedResponse) throw new Error(`Missing status: ${method} ${path} ${status}`);
  if (host === "media.hingenexus.com" && (status === 200 || status === 206)) {
    const mime = new Headers(exchange.response?.headers).get("content-type");
    if (!mime || !capturedResponse.content?.[mime]) {
      throw new Error(`Missing captured media type: ${method} ${path}`);
    }
    mediaResponses++;
  }
  const jsonResponse = capturedResponse.content?.["application/json"];
  if (exchange.response?.json != null) {
    if (!jsonResponse)
      throw new Error(`Missing JSON response contract: ${method} ${path} ${status}`);
    validate(jsonResponse.schema, exchange.response.json, `${method} ${path} capture response`);
    responses++;
  }
}

for (const entry of inventory.operations) {
  const path = entry.path.replace("{id}", "{subjectId}").replace("<asset>", "{asset}");
  contract(entry.host, entry.method, path);
  if (!observed.has(`${entry.host} ${entry.method} ${path}`)) {
    throw new Error("Retained inventory and corpus diverged");
  }
}

let protobuf = 0;
type Frame = { operation: string; original: string; encoded: string };
for (const frame of (await Bun.file(frames).json()) as Frame[]) {
  const schema = types.get(frame.operation);
  if (!schema) throw new Error("Protobuf capture has no registered codec");
  const before = fromBinary(schema, Buffer.from(frame.original, "base64"));
  const independent = fromBinary(schema, Buffer.from(frame.encoded, "base64"));
  const after = fromBinary(schema, toBinary(schema, before));
  if (
    !equals(schema, before, after, compareFields) ||
    !equals(schema, before, independent, compareFields)
  ) {
    throw new Error(`Protobuf codec mismatch for ${frame.operation}`);
  }
  protobuf++;
}
console.log(
  `Verified ${observed.size} native operations, ${requests} JSON requests, ${responses} JSON responses, ${queryValues} query values, ${wireHeaders} cache and range headers, ${mediaResponses} media responses, ${wireFrames} gRPC frames and ${protobuf} independent chat protobuf comparisons`,
);
