# Hinge TypeScript SDK and MCP

An unofficial TypeScript client for Hinge and a standalone stdio MCP for local
harnesses.

- [TypeScript SDK](packages/hinge/README.md) and [OpenAPI contract](packages/hinge/openapi/hinge.openapi.json)
- [Standalone MCP](apps/hinge-mcp-ts/README.md)
- [Hinge research](research/hinge/README.md) and [native protobuf definitions](packages/hinge/proto/)

```sh
bun install --frozen-lockfile
bun run check
bun run --filter @f0rr0/hinge-mcp build
```

Licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE).
