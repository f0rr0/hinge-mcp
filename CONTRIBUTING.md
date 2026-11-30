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

## API docs

`bun run docs:build` assembles the static reference in `.local/docs/`. Serve that
directory over HTTP to preview it. CI verifies the pinned Scalar bundle and uses
the committed OpenAPI document. The Docs workflow deploys `main` to GitHub Pages
with GitHub Actions as the publishing source.

## npm releases

Keep the SDK version, MCP version, and OpenAPI `info.version` equal. Run
`bun run pack:release` and `bun run check:packages` to pack both packages into
`.local/npm/` and test them from a separate install.

The first release of each package requires an npm account with access to
`@f0rr0` and interactive 2FA. Publish the verified SDK tarball before the MCP
tarball.

```sh
npm publish .local/npm/hinge-sdk.tgz --access public
npm publish .local/npm/hinge-mcp.tgz --access public
```

Configure both packages' npm trusted publishers for the GitHub repository
`f0rr0/hinge-mcp`, workflow `publish.yml`, and environment `npm`. Complete the
first trusted release within npm's setup window. After merging a version bump,
push a tag such as `npm-v0.1.1` on the corresponding `main` commit. CI tests the
tarballs and publishes with GitHub OIDC and automatic provenance. A rerun skips
a version only when the registry integrity matches the verified tarball.

Before the first public release, enable private vulnerability reporting in the
repository settings and restrict the `npm` environment to release tags.
