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

./node_modules/.bin/hinge-ts-mcp --help

bun --no-env-file - <<'CHECK_PACKAGES'
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { HingeClient } from "@f0rr0/hinge";
import contract from "@f0rr0/hinge/openapi.json";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

assert.equal(typeof HingeClient, "function");
assert.equal(contract.openapi, "3.1.0");

const client = new Client({ name: "package-check", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: resolve("node_modules/.bin/hinge-ts-mcp"),
  args: ["--account", "fixture", "--session", resolve("missing-session.json")],
  stderr: "pipe",
});
try {
  await client.connect(transport);
  assert.equal(client.getServerVersion()?.version, contract.info.version);
  const { tools } = await client.listTools();
  assert.ok(tools.some(({ name }) => name === "get_conversation_context"));
  assert.ok(tools.every(({ annotations }) => annotations?.readOnlyHint === true));
} finally {
  await client.close();
}
CHECK_PACKAGES

for package in hinge hinge-mcp; do
  cmp "$root/LICENSE-MIT" "node_modules/@f0rr0/$package/LICENSE-MIT"
  cmp "$root/LICENSE-APACHE" "node_modules/@f0rr0/$package/LICENSE-APACHE"
done
