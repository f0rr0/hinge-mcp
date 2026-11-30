# Hinge TypeScript SDK and MCP

An unofficial TypeScript client for Hinge and a standalone stdio MCP for local
harnesses. Both packages run on Bun.

- [TypeScript SDK](packages/hinge/README.md)
- [Standalone MCP](apps/hinge-mcp-ts/README.md)
- [API reference](https://f0rr0.github.io/hinge-mcp/) and [OpenAPI contract](packages/hinge/openapi/hinge.openapi.json)
- [Native protobuf definitions](packages/hinge/proto/)

## Install

Once published to npm, install the SDK or start the MCP with Bun 1.4.4 or later.

```sh
bun add @f0rr0/hinge
bunx --package @f0rr0/hinge-mcp hinge-ts-mcp --help
```

## Develop

```sh
bun install --frozen-lockfile
bun run check
bun run --filter @f0rr0/hinge-mcp build
```

See [Contributing](CONTRIBUTING.md) for API docs and releases.

Licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE).
