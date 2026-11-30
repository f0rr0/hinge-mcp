# Hinge for Bun

An unofficial TypeScript SDK for native Hinge REST and gRPC. The
[OpenAPI contract](openapi/hinge.openapi.json) documents access, prerequisites,
response schemas and evidence for each operation.

```sh
bun add @f0rr0/hinge
```

```ts
import { HingeClient, loadSession } from "@f0rr0/hinge";

const client = new HingeClient({ session: await loadSession("/private/hinge-session.json") });
try {
  const { data } = await client.read("listConnections");
  console.log(data.connections.length);
} finally {
  client.close();
}
```

REST reads return the native body, status and headers. Each `client.write`
takes `confirm: true`. Reconcile a refusal or uncertain write before creating
another client. `client.chat` returns decoded protobuf with `bigint` timestamps.
Use `presentProfile`, `presentPreferences` and `presentMessage` for display.

Use one writer per session file. `saveSession(path, client.snapshot())` replaces
an owner-only file. Leave opaque credential expiry as `null` and supply the
current app session ID separately from the stable installation ID.

Chat and presence default to port 50051. Set `grpc.chatPort` and
`grpc.presencePort` independently to 443 when verified for your environment.

## Development

Run `bun run check` from the repository root. The gRPC fixture requires Node.
From this package, regenerate TypeScript using the committed OpenAPI and protobuf
files.

```sh
bun run generate:api
bun run generate:proto
```

Optional offline capture checks use locally retained files under the ignored
`research/hinge/captures/` directory and separate corpus exports.

```sh
bun scripts/capture-spec.ts /absolute/corpus-private.json
bun scripts/verify-captures.ts /absolute/corpus-private.json /absolute/rust-protobuf-roundtrips-private.json
```
