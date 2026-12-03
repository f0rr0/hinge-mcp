#!/usr/bin/env bash
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
output="${1:-$root/.local/docs}"
mkdir -p -- "$output"
asset="$(mktemp "$output/scalar.XXXXXX")"
trap 'rm -f -- "$asset"' EXIT

version=1.73.1
sha384=kYDGzV91Jnn3TbHINV3nt54riK2uMJDfN5Al8dAkz4FssELTBWbD8rgw32sTKfOi
curl --fail --silent --show-error --proto '=https' --max-time 60 --retry 2 \
  "https://cdn.jsdelivr.net/npm/@scalar/api-reference@$version/dist/browser/standalone.js" -o "$asset"
if [[ "$(openssl dgst -sha384 -binary "$asset" | openssl base64 -A)" != "$sha384" ]]; then
  echo "Scalar bundle checksum did not match" >&2
  exit 1
fi

chmod 644 "$asset"
mv -- "$asset" "$output/scalar.js"
cp "$root/docs/"{index.html,api.html,site.css,tokens.css,sitemap.xml,reference.js,reference-redirect.js,hero-motion.js,setup-prompt.js,github-star.js,scalar.LICENSE.txt} "$output/"
cp -R "$root/docs/watch" "$root/docs/media" "$output/"
cp "$root/packages/hinge-sdk/openapi/hinge.openapi.json" "$output/openapi.json"
