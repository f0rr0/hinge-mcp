#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
output="${1:-$root/.local/npm}"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
cd -- "$root"

bun --no-env-file - <<'CHECK_VERSIONS'
  import sdk from "./packages/hinge/package.json";
  import mcp from "./apps/hinge-mcp-ts/package.json";
  import spec from "./packages/hinge/openapi/hinge.openapi.json";
  if (sdk.version !== mcp.version || sdk.version !== spec.info.version) {
    throw new Error("The SDK, MCP and OpenAPI versions must agree");
  }
  if (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME !== `npm-v${sdk.version}`) {
    throw new Error(`Expected release tag npm-v${sdk.version}`);
  }
CHECK_VERSIONS

for package in packages/hinge apps/hinge-mcp-ts; do
  cmp LICENSE-MIT "$package/LICENSE-MIT"
  cmp LICENSE-APACHE "$package/LICENSE-APACHE"
done

(cd packages/hinge && bun pm pack --ignore-scripts --filename "$output/hinge-sdk.tgz")
(cd apps/hinge-mcp-ts && bun pm pack --ignore-scripts --filename "$output/hinge-mcp.tgz")
