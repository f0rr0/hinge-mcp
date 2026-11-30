# Contributing

Install Bun 1.4.4 or later and Node.js for the offline gRPC fixture.

```sh
bun install --frozen-lockfile
bun run check
bun run --filter @f0rr0/hinge-mcp build
```

Commit regenerated API types with OpenAPI changes and generated TypeScript with
protobuf changes. The [SDK guide](packages/hinge/README.md) lists the generation
commands. Keep capture evidence in the ignored `research/` directory.
