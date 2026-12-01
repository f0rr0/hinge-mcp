# hinge-sdk

An unofficial TypeScript SDK for Hinge REST and gRPC chat. Runs on Node.js 22+
and Bun.

## Install

Available after the first npm release.

```sh
npm install hinge-sdk
```

## Read your matches

Use an authenticated session file for your own account. Keep it private because
it contains credentials.

```ts
import { HingeClient, loadSession } from "hinge-sdk";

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

Use `client.chat` for chat calls and `saveSession(path, client.snapshot())` to
save the current session. Writes require `confirm: true`. Check the outcome in
Hinge before retrying an uncertain write.

See the [API reference](https://f0rr0.github.io/hinge-mcp/) or import the OpenAPI
document from `hinge-sdk/openapi.json`.
