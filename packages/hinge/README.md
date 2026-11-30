# Hinge SDK

An unofficial TypeScript client for Hinge on Bun 1.4.4 or later.

## Install

Once the SDK is published to npm, install it with Bun.

```sh
bun add @f0rr0/hinge
```

## Read your matches

Use an authenticated SDK session file for your own account. Session files
contain credentials. Keep them private.

```ts
import { HingeClient, loadSession } from "@f0rr0/hinge";

const client = new HingeClient({
  session: await loadSession("/path/to/hinge-session.json"),
});

try {
  const { data } = await client.read("listConnections");
  console.log(data.connections.length);
} finally {
  client.close();
}
```

Use `saveSession(path, client.snapshot())` to save the current session. Keep one
writer per session file.

## API reference

- `client.read()` returns the response body, status, and headers.
- `client.write()` requires `confirm: true`. Check the outcome in Hinge before
  retrying an uncertain write.
- `client.chat` handles gRPC chat calls. Use `presentMessage()` to format
  messages for display.

Chat and presence use port 50051 by default. Set `grpc.chatPort` and
`grpc.presencePort` if your environment uses port 443.

See the [API reference](https://f0rr0.github.io/hinge-mcp/) for operations and
response schemas. The package also exports `@f0rr0/hinge/openapi.json`.
