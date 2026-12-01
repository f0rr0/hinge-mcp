# hinge-sdk

An unofficial TypeScript SDK for Hinge REST and gRPC chat. Runs on Node.js 22+
and Bun.

## Install

```sh
npm install hinge-sdk
```

## Sign in

Run this example in an interactive terminal to sign in to your existing Hinge
account with your phone number and SMS code.

```ts
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { HingeClient, newSession, saveSession } from "hinge-sdk";

const path = join(homedir(), ".config", "hinge-sdk", "session.json");
const terminal = createInterface({ input: process.stdin, output: process.stdout });
const client = new HingeClient({ session: newSession() });

try {
  const phone = await terminal.question("Hinge phone number with country code: ");
  await client.signInWithSms(phone.trim(), () => terminal.question("Hinge SMS code: "));
  await saveSession(path, client.snapshot());
} finally {
  terminal.close();
  client.close();
}
```

## Read your matches

Reuse the private session file from sign-in on subsequent runs.

```ts
import { homedir } from "node:os";
import { join } from "node:path";
import { HingeClient, loadSession } from "hinge-sdk";

const path = join(homedir(), ".config", "hinge-sdk", "session.json");
const client = new HingeClient({
  session: await loadSession(path),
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
