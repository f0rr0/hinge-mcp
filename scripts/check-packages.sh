#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
artifacts="$(cd -- "${1:-$root/.local/npm}" && pwd)"
consumer="$(mktemp -d)"
trap 'rm -rf -- "$consumer"' EXIT

cd -- "$consumer"
# Resolve the MCP's SDK dependency from the same unpublished release.
HINGE_PACKAGE_ARTIFACTS="$artifacts" bun --no-env-file - <<'PREPARE_CONSUMER'
const sdk = `file:${process.env.HINGE_PACKAGE_ARTIFACTS}/hinge-sdk.tgz`;
const mcp = `file:${process.env.HINGE_PACKAGE_ARTIFACTS}/hinge-mcp.tgz`;
await Bun.write("package.json", JSON.stringify({
  private: true,
  type: "module",
  dependencies: { "hinge-sdk": sdk, "hinge-mcp": mcp },
  overrides: { "hinge-sdk": sdk },
}));
PREPARE_CONSUMER
bun install --ignore-scripts --registry=https://registry.npmjs.org

# Upgrading the package must keep earlier Bun-based registrations runnable.
bun --no-env-file ./node_modules/hinge-mcp/src/cli.ts --help >/dev/null

bun --no-env-file - <<'CHECK_PACKAGES'
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, realpathSync, symlinkSync } from "node:fs";
import { resolve } from "node:path";
import { Database } from "bun:sqlite";
import { HingeClient, newSession } from "hinge-sdk";
import contract from "hinge-sdk/openapi.json" with { type: "json" };
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

assert.equal(contract.openapi, "3.1.0");

mkdirSync("bun-only");
symlinkSync(process.execPath, "bun-only/bun");
const env = { ...process.env, PATH: resolve("bun-only") };
const cli = resolve("node_modules/.bin/hinge-mcp");
assert.match(execFileSync(cli, ["--help"], { env, encoding: "utf8" }), /Usage:/);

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
const { mcpServers } = JSON.parse(execFileSync(cli, [
  "setup", "--print", "--account", "fixture", "--session", resolve("missing-session.json"),
], { env, encoding: "utf8" }));
assert.equal(realpathSync(mcpServers["hinge-mcp"].command), realpathSync(process.execPath));
assert.equal(mcpServers["hinge-mcp"].args[0], "--no-env-file");
assert.equal(realpathSync(mcpServers["hinge-mcp"].args[1]), realpathSync(cli));
const transport = new StdioClientTransport({
  ...mcpServers["hinge-mcp"],
  env,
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

const reconcile = spawnSync(cli, [
  "reconcile", "00000000-0000-4000-8000-000000000001", "--account", "fixture",
  "--session", resolve("missing-session.json"), "--state-dir", resolve("journal"),
], { env, encoding: "utf8" });
assert.equal(reconcile.status, 1);
assert.match(reconcile.stderr, /Unknown send ID/);
const journal = new Database(resolve("journal/hinge-ts-mcp.sqlite"), { readonly: true });
try {
  assert.equal(journal.prepare("SELECT id FROM account").get().id, "fixture");
} finally {
  journal.close();
}
CHECK_PACKAGES

for package in hinge-sdk hinge-mcp; do
  for file in README.md LICENSE NOTICE licenses/LICENSE-MIT licenses/LICENSE-APACHE; do
    cmp "$root/$file" "node_modules/$package/$file"
  done
done
cmp "$root/packages/hinge-sdk/openapi/hinge.openapi.json" \
  "node_modules/hinge-sdk/dist/openapi/hinge.openapi.json"
diff -r "$root/apps/hinge-mcp/skills" "node_modules/hinge-mcp/skills"
