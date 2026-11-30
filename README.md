# Hinge for Bun

An unofficial TypeScript SDK and local MCP server for Hinge. Use the SDK in a
Bun project or connect the MCP server to read your profile, matches, and chat
history. The MCP starts in read-only mode.

- [TypeScript SDK](packages/hinge/README.md)
- [MCP setup](apps/hinge-mcp-ts/README.md)
- [API reference](https://f0rr0.github.io/hinge-mcp/)

## Install

Use Bun 1.4.4 or later. The npm commands are available after the first release.

```sh
bun add @f0rr0/hinge
bunx --package @f0rr0/hinge-mcp hinge-ts-mcp --help
```

To use the MCP before the npm release, follow the
[source build instructions](apps/hinge-mcp-ts/README.md#build-from-source).

See [Contributing](CONTRIBUTING.md) to develop or release the packages.

Licensed under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE).
