#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
output="${1:-$root/.local/npm}"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
cd -- "$root"

bun --no-env-file - <<'CHECK_VERSIONS'
  import workspace from "./package.json";
  import sdk from "./packages/hinge-sdk/package.json";
  import mcp from "./apps/hinge-mcp/package.json";
  import spec from "./packages/hinge-sdk/openapi/hinge.openapi.json";
  import server from "./server.json";
  if (sdk.version !== workspace.version || sdk.version !== mcp.version || sdk.version !== spec.info.version) {
    throw new Error("The workspace, SDK, MCP and OpenAPI versions must agree");
  }
  if (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME !== `npm-v${sdk.version}`) {
    throw new Error(`Expected release tag npm-v${sdk.version}`);
  }
  const [npmPackage] = server.packages;
  if (server.name !== mcp.mcpName || server.version !== mcp.version ||
      npmPackage.identifier !== mcp.name || npmPackage.version !== mcp.version) {
    throw new Error("MCP Registry metadata must match the npm package");
  }
CHECK_VERSIONS

bun run --filter hinge-sdk build
bun run --filter hinge-mcp build:npm

stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
cp package.json "$stage/"
for package in packages/hinge-sdk apps/hinge-mcp; do
  cmp LICENSE-MIT "$package/LICENSE-MIT"
  cmp LICENSE-APACHE "$package/LICENSE-APACHE"
  mkdir -p "$stage/$package"
  cp "$package/package.json" README.md LICENSE-MIT LICENSE-APACHE "$stage/$package/"
done
cp -R packages/hinge-sdk/dist "$stage/packages/hinge-sdk/"
mkdir -p "$stage/apps/hinge-mcp/dist" "$stage/apps/hinge-mcp/src"
cp apps/hinge-mcp/dist/cli.js "$stage/apps/hinge-mcp/dist/"
cp -R apps/hinge-mcp/skills "$stage/apps/hinge-mcp/"
# Existing npm-based client registrations can still point to this path.
printf 'import "../dist/cli.js";\n' > "$stage/apps/hinge-mcp/src/cli.ts"
(cd "$stage/packages/hinge-sdk" && bun pm pack --ignore-scripts --filename "$output/hinge-sdk.tgz")
(cd "$stage/apps/hinge-mcp" && bun pm pack --ignore-scripts --filename "$output/hinge-mcp.tgz")
