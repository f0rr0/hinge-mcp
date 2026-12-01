#!/bin/sh
set -eu

case "$(/usr/bin/uname -m)" in
  arm64) binary=hinge-mcp-arm64 ;;
  x86_64) binary=hinge-mcp-x64 ;;
  *) echo 'Hinge MCP supports Apple Silicon and Intel Macs.' >&2; exit 1 ;;
esac
exec "${0%/*}/$binary" "$@"
