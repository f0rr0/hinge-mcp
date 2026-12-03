# Contributing

Use Bun 1.4.4+ for development and Node.js 22.13+ to verify the npm package.

```sh
bun install --frozen-lockfile
bun run check
bun run build
```

The standalone MCP executable is `apps/hinge-mcp/dist/hinge-mcp`.

## API docs

From `packages/hinge-sdk`, use `bun run generate:api` for OpenAPI changes and
`bun run generate:proto` for protobuf changes. Commit the generated TypeScript
with your changes.

Run `bun run docs:build` from the repository root, then serve `.local/docs/` over
HTTP to preview the reference. GitHub Actions deploys it from `main` to GitHub
Pages.

## License

New contributions are licensed under [PolyForm Shield 1.0.0](LICENSE).
Identify any third-party material and its license in your pull request.

## Commits and releases

Use [Conventional Commits](https://www.conventionalcommits.org/) for pull request
titles and commits that land on `main`. Use `fix:` for patches, `feat:` for
minor releases, and mark breaking changes with `!` or a `BREAKING CHANGE:` footer.
When squash merging, keep the conventional title in the commit message.

After CI passes on `main`, Release Please proposes a release PR with a changelog
and a shared version for both packages and the OpenAPI reference. GitHub may
require approval to run CI on the release bot's PR. Merging the release PR
creates an `npm-v*` tag and starts npm publishing.

The publishing workflow tests both tarballs and publishes the SDK before the MCP.
Both packages trust `publish.yml` in the `npm` environment. The workflow runs
from `main` and builds the selected GitHub release tag. To retry a release, run
`gh workflow run publish.yml --ref main -f release_tag=npm-vX.Y.Z`. The workflow
skips a published version when its tarball matches the registry.

Run `bun run pack:release` and `bun run check:packages` to verify tarballs locally.
On macOS, `bun run pack:desktop` builds and smoke-tests the Claude Desktop
extension. The release workflow attaches the bundle to the GitHub release.

The MCP Registry job runs after the npm publish and bundle upload when the
repository variable `MCP_REGISTRY_PUBLISH` is `true`. Enable it once the project
has the third-party permission required for listing. [Registry terms](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/terms-of-service.mdx)
