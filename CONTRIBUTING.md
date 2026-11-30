# Contributing

Use Bun 1.4.4 or later and Node.js. CI uses Node.js 24.

```sh
bun install --frozen-lockfile
bun run check
bun run --filter @f0rr0/hinge-mcp build
```

## API docs

From `packages/hinge`, use `bun run generate:api` for OpenAPI changes and
`bun run generate:proto` for protobuf changes. Commit the generated TypeScript
with your changes.

Run `bun run docs:build` from the repository root, then serve `.local/docs/` over
HTTP to preview the reference. GitHub Actions deploys it from `main` to GitHub
Pages.

## Releases

Keep the SDK, MCP, and OpenAPI versions in sync. Run `bun run pack:release` and
`bun run check:packages` to create and verify the npm tarballs in `.local/npm/`.

### First npm release

A maintainer with access to the `@f0rr0` npm scope publishes the SDK before the
MCP. Sign in to npm and complete the 2FA prompt.

```sh
npm publish .local/npm/hinge-sdk.tgz --access public
npm publish .local/npm/hinge-mcp.tgz --access public
```

Set up [trusted publishing](https://docs.npmjs.com/trusted-publishers/) for both
packages with repository `f0rr0/hinge-mcp`, workflow `publish.yml`, and
environment `npm`. Complete the first trusted release within two days of setup.
Restrict that environment to release tags and enable GitHub private
vulnerability reporting.

### Later releases

Merge the version bump, then push a tag such as `npm-v0.1.1` on the matching
`main` commit. The workflow tests both tarballs and publishes them with npm
provenance. If you rerun a release, the workflow reuses a published version only
when the tarball matches.
