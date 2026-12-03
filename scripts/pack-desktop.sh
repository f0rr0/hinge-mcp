#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ "$(uname -s)" != Darwin ]]; then
  echo 'Build the Claude Desktop extension on macOS.' >&2
  exit 1
fi
output="${1:-$root/.local/desktop}"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
bundle="$stage/bundle"
mkdir -p -- "$bundle/server"

cd -- "$root"
bun run --filter hinge-sdk build
cd apps/hinge-mcp
jq --arg version "$(jq -er .version package.json)" '.version = $version' \
  desktop/manifest.template.json > "$bundle/manifest.json"
install -m 755 desktop/launch.sh "$bundle/server/hinge-mcp"
cp "$root/LICENSE" "$root/NOTICE" "$bundle/"
cp -R "$root/licenses" "$bundle/"
for architecture in arm64 x64; do
  bun build --compile --target="bun-darwin-$architecture" \
    --no-compile-autoload-dotenv --no-compile-autoload-bunfig \
    --outfile "$bundle/server/hinge-mcp-$architecture" src/cli.ts
done

npm exec --yes --package=@anthropic-ai/mcpb@2.1.2 -- \
  mcpb pack "$bundle" "$stage/hinge-mcp.mcpb"

unpacked="$stage/Installed extension"
unzip -q "$stage/hinge-mcp.mcpb" -d "$unpacked"
file -b "$unpacked/server/hinge-mcp-arm64" | grep -q 'Mach-O 64-bit executable arm64'
file -b "$unpacked/server/hinge-mcp-x64" | grep -q 'Mach-O 64-bit executable x86_64'
HINGE_DESKTOP_UNPACKED="$unpacked" HINGE_DESKTOP_SKILLS="$stage/hinge-mcp-skills.zip" bun --no-env-file - <<'CHECK_DESKTOP'
  import assert from "node:assert/strict";
  import { join } from "node:path";
  import { Client } from "@modelcontextprotocol/sdk/client/index.js";
  import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
  import { exportSkills } from "./src/setup.ts";

  const directory = process.env.HINGE_DESKTOP_UNPACKED;
  const manifest = await Bun.file(join(directory, "manifest.json")).json();
  const command = manifest.server.mcp_config.command.replace("${__dirname}", directory);
  const args = ["--session", join(directory, "absent-session.json")];
  const launchers = [{ command, args }];
  if (process.arch === "arm64" && Bun.spawnSync(["/usr/bin/arch", "-x86_64", "/usr/bin/true"]).success) {
    launchers.push({ command: "/usr/bin/arch", args: ["-x86_64", command, ...args] });
  }

  for (const launcher of launchers) {
    const client = new Client({ name: "desktop-bundle-check", version: "1.0.0" });
    try {
      await client.connect(new StdioClientTransport({ ...launcher, stderr: "pipe" }));
      assert.equal(client.getServerVersion()?.version, manifest.version);
      const { tools } = await client.listTools();
      assert.ok(tools.some(({ name }) => name === "sign_in"));
      const result = await client.callTool({ name: "get_self_profile", arguments: {} });
      assert.equal(result.isError, true);
      assert.match(JSON.stringify(result.structuredContent), /sign_in/);
    } finally {
      await client.close();
    }
  }
  console.log(`Verified ${launchers.length} bundled MCP launcher(s).`);
  await exportSkills(process.env.HINGE_DESKTOP_SKILLS!);
CHECK_DESKTOP

mv -- "$stage/hinge-mcp-skills.zip" "$output/"
mv -- "$stage/hinge-mcp.mcpb" "$output/hinge-mcp.mcpb"
printf '%s\n' "$output/hinge-mcp.mcpb"
