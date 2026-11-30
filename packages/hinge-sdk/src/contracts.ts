import Ajv, { type AnySchema, type ValidateFunction } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import spec from "../openapi/hinge.openapi.json" with { type: "json" };
import type { operations } from "./generated/api.js";
import { routes } from "./generated/routes.js";

export type Operation = keyof typeof routes;
type Read<N extends Operation> = (typeof routes)[N]["access"] extends "read" ? N : never;
export type ReadOperation = { [N in Operation]: Read<N> }[Operation];
export type WriteOperation = Exclude<Operation, ReadOperation>;
type Parameters<N extends Operation> = operations[N]["parameters"];
export type RequestBody<N extends Operation> =
  NonNullable<operations[N]["requestBody"]> extends never
    ? never
    : NonNullable<operations[N]["requestBody"]> extends {
          content: { "application/json": infer B };
        }
      ? B
      : never;
type Parameter<K extends string, T> = [NonNullable<T>] extends [never]
  ? { [P in K]?: never }
  : undefined extends T
    ? { [P in K]?: NonNullable<T> }
    : { [P in K]: T };

export type RequestInput<N extends Operation> = Parameter<"path", Parameters<N>["path"]> &
  Parameter<"query", Parameters<N>["query"]> &
  Parameter<
    "body",
    undefined extends operations[N]["requestBody"] ? RequestBody<N> | undefined : RequestBody<N>
  > & { signal?: AbortSignal };

export type WriteInput<N extends WriteOperation> = RequestInput<N> & {
  confirm: true;
} & (N extends "consumeSkipUndo" ? { expectedSubjectId: string } : { expectedSubjectId?: never });

type SuccessBody<R> = R extends { content: { "application/json": infer D } } ? D : undefined;
type Success<R> = {
  [K in keyof R]: K extends string | number
    ? `${K}` extends `2${number}` | "2XX"
      ? SuccessBody<R[K]>
      : never
    : never;
}[keyof R];

export type ResponseData<N extends Operation> = Success<operations[N]["responses"]>;

type JsonContent = { content?: { "application/json"?: { schema: AnySchema } } };
export interface Contract {
  security: readonly Record<string, unknown>[];
  parameters?: readonly {
    in: "path" | "query" | "header";
    name: string;
    required?: boolean;
    schema: AnySchema;
  }[];
  requestBody?: JsonContent & { required?: boolean };
  responses: Record<string, (JsonContent & { description: string }) | undefined>;
}

const paths = spec.paths as unknown as Record<string, Record<string, Contract>>;
const ajv = addFormats(new Ajv({ strict: false, ownProperties: true }));
const validators = new Map<AnySchema, ValidateFunction>();

export function contractFor(operation: Operation): Contract {
  const route = routes[operation];
  const contract = paths[route.path]?.[route.method.toLowerCase()];
  if (!contract) throw new Error(`Missing OpenAPI operation: ${operation}`);
  return contract;
}

export function validate(schema: AnySchema, value: unknown, label: string): void {
  let check = validators.get(schema);
  if (!check) {
    check = ajv.compile({ ...(schema as object), components: spec.components });
    validators.set(schema, check);
  }
  if (!check(value)) {
    const details = check.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.keyword}`)
      .join(", ");
    throw new Error(`Invalid ${label}: ${details}`);
  }
}
