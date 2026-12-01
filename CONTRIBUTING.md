# Contributing

Use Bun 1.4.4+ and Node.js 22+.

```sh
bun install --frozen-lockfile
bun run check
bun run build
```

## API docs

From `packages/hinge-sdk`, use `bun run generate:api` for OpenAPI changes and
`bun run generate:proto` for protobuf changes. Commit the generated TypeScript
with your changes.

Run `bun run docs:build` from the repository root, then serve `.local/docs/` over
HTTP to preview the reference. GitHub Actions deploys it from `main` to GitHub
Pages.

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
Both packages trust `publish.yml` in the tag-only `npm` environment. Rerun a failed
publish from its Actions run, or dispatch it for the existing release tag. The
workflow skips a published version when its tarball matches the registry.

Run `bun run pack:release` and `bun run check:packages` to verify tarballs locally.
