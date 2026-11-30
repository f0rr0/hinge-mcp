# Hinge for Bun

An unofficial TypeScript SDK for native Hinge REST and gRPC. The
[OpenAPI contract](openapi/hinge.openapi.json) documents access, prerequisites,
response schemas and evidence for each operation.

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
See the [Android port selector](../../research/hinge/android-chat-contracts-2026-11-06.md#service-and-path-inventory)
and [iOS port cases](../../research/hinge/ios-release-delta-2026-11-07.md#chat-wire-stability-and-native-ownership-changes).

## Development

Run `bun run check` from the repository root. The gRPC fixture requires Node.
The [capture audit](../../research/hinge/capture-parity-2026-11-08.md) and
[artifact audit](../../research/hinge/native-release-refresh-2026-11-07.md)
record the evidence. Rebuild or check it offline from this package.

```sh
bun scripts/capture-spec.ts /absolute/corpus-private.json
bun run generate:api
bun run generate:proto
bun scripts/verify-captures.ts /absolute/corpus-private.json /absolute/rust-protobuf-roundtrips-private.json
```
