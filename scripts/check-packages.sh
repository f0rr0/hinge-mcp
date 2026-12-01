#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
artifacts="$(cd -- "${1:-$root/.local/npm}" && pwd)"
consumer="$(mktemp -d)"
trap 'rm -rf -- "$consumer"' EXIT

cd -- "$consumer"
printf '{"private":true,"type":"module"}\n' > package.json
npm install --ignore-scripts --no-audit --no-fund --no-package-lock \
  --registry=https://registry.npmjs.org -- "$artifacts/hinge-sdk.tgz" "$artifacts/hinge-mcp.tgz"

./node_modules/.bin/hinge-mcp --help

node --input-type=module - <<'CHECK_PACKAGES'
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { HingeClient, newSession } from "hinge-sdk";
import contract from "hinge-sdk/openapi.json" with { type: "json" };
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

assert.equal(contract.openapi, "3.1.0");

const session = newSession({
  deviceId: "device", installId: "install", sessionId: "session",
  appVersion: "1.0.0", buildNumber: "1", osVersion: "26.0",
  model: "iPhone", modelCode: "iPhone15,2", region: "US", language: "en-US",
  userAgent: "Hinge offline fixture",
});
const hinge = new HingeClient({
  session: { ...session, installed: true, auth: { identityId: "fixture", token: "fixture", expires: null } },
  fetch: async () => Response.json({ connections: [], viewToken: "fixture", yourTurnMatchLimit: 8 }),
});
try {
  assert.deepEqual((await hinge.read("listConnections")).data.connections, []);
} finally {
  hinge.close();
}

const client = new Client({ name: "package-check", version: "1.0.0" });
const { mcpServers } = JSON.parse(execFileSync(resolve("node_modules/.bin/hinge-mcp"), [
  "setup", "--print", "--account", "fixture", "--session", resolve("missing-session.json"),
], { encoding: "utf8" }));
const transport = new StdioClientTransport({
  ...mcpServers["hinge-mcp"],
  stderr: "pipe",
});
try {
  await client.connect(transport);
  assert.equal(client.getServerVersion()?.name, "hinge-mcp");
  assert.equal(client.getServerVersion()?.version, contract.info.version);
  const { tools } = await client.listTools();
  assert.ok(tools.some(({ name, annotations }) =>
    name === "get_conversation_context" && annotations?.readOnlyHint === true));
  assert.ok(tools.some(({ name, annotations }) =>
    name === "send_message" && annotations?.readOnlyHint === false));
} finally {
  await client.close();
}
CHECK_PACKAGES

for package in hinge-sdk hinge-mcp; do
  cmp "$root/README.md" "node_modules/$package/README.md"
  cmp "$root/LICENSE-MIT" "node_modules/$package/LICENSE-MIT"
  cmp "$root/LICENSE-APACHE" "node_modules/$package/LICENSE-APACHE"
done
cmp "$root/packages/hinge-sdk/openapi/hinge.openapi.json" \
  "node_modules/hinge-sdk/dist/openapi/hinge.openapi.json"
cmp "$root/apps/hinge-mcp/skills/hinge-mcp/SKILL.md" \
  "node_modules/hinge-mcp/skills/hinge-mcp/SKILL.md"
