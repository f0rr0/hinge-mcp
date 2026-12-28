# Changelog

## [3.0.2](https://github.com/f0rr0/hinge-mcp/compare/npm-v3.0.1...npm-v3.0.2) (2026-12-28)


### Bug Fixes

* **mcp:** save verified sessions before loading nullable profile traits ([#75](https://github.com/f0rr0/hinge-mcp/issues/75)) ([b883a67](https://github.com/f0rr0/hinge-mcp/commit/b883a6736d8338b8360224b5395b57d1c3b27373)), refs [#70](https://github.com/f0rr0/hinge-mcp/issues/70) [#73](https://github.com/f0rr0/hinge-mcp/issues/73)
* **mcp:** scope pending SMS sign-ins by phone and report 401 reasons ([#76](https://github.com/f0rr0/hinge-mcp/issues/76)) ([929d1f0](https://github.com/f0rr0/hinge-mcp/commit/929d1f09e0ef76a1c94b25acc997596396940a97)), refs [#72](https://github.com/f0rr0/hinge-mcp/issues/72)
* **sdk:** accept missing Discover flags and hidden profile traits ([#74](https://github.com/f0rr0/hinge-mcp/issues/74)) ([6edfba8](https://github.com/f0rr0/hinge-mcp/commit/6edfba873875053f9d2bb03c0e052a5376f354e7)), refs [#71](https://github.com/f0rr0/hinge-mcp/issues/71) [#73](https://github.com/f0rr0/hinge-mcp/issues/73)

## [3.0.1](https://github.com/f0rr0/hinge-mcp/compare/npm-v3.0.0...npm-v3.0.1) (2026-12-07)

### Documentation

* Use Bun throughout the installation instructions.

## [3.0.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v2.2.0...npm-v3.0.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* **mcp:** Terminal installs of Hinge MCP require Bun 1.4.4 or later. After upgrading, rerun setup for your client. The Claude Desktop extension includes Bun.

### Bug Fixes

* **mcp:** require Bun at runtime ([12f16a5](https://github.com/f0rr0/hinge-mcp/commit/12f16a59ae480d3cf2f5635385f576a5daa88f14)), closes [#59](https://github.com/f0rr0/hinge-mcp/issues/59)

## [2.2.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v2.1.0...npm-v2.2.0) (2026-12-04)


### Features

* edit profile prompts and like Discover photos ([f0ad6b4](https://github.com/f0rr0/hinge-mcp/commit/f0ad6b412f567b51d28ef395db19966ec3fcea51))

## [2.1.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v2.0.0...npm-v2.1.0) (2026-12-03)


### Features

* **skills:** add voice, safe use, reply, and profile coaching ([#51](https://github.com/f0rr0/hinge-mcp/issues/51)) ([4d1515a](https://github.com/f0rr0/hinge-mcp/commit/4d1515a90e7802bd79feb8b6c9acb5388afae77b))

## [2.0.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v1.2.0...npm-v2.0.0) (2026-12-03)


### ⚠ BREAKING CHANGES

* **license:** New distributions use PolyForm Shield 1.0.0. Previously released code retains its existing license grants.

### Features

* **license:** adopt PolyForm Shield for future releases ([#49](https://github.com/f0rr0/hinge-mcp/issues/49)) ([6f8762a](https://github.com/f0rr0/hinge-mcp/commit/6f8762afc602381c24a423c1df6d8cb66e11065f))

## [1.2.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v1.1.0...npm-v1.2.0) (2026-12-03)


### Features

* refresh the homepage and support Node.js installs ([#47](https://github.com/f0rr0/hinge-mcp/issues/47)) ([c15a4ce](https://github.com/f0rr0/hinge-mcp/commit/c15a4ce4e46d128c4a0d52b10cc364085d1ffb44))
* **site:** launch Hinge MCP homepage and demo ([#45](https://github.com/f0rr0/hinge-mcp/issues/45)) ([a3d9025](https://github.com/f0rr0/hinge-mcp/commit/a3d9025bb111a0325720bd3ce20b55ef1ca0f30e))

## [1.1.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v1.0.0...npm-v1.1.0) (2026-12-01)


### Features

* **distribution:** add a Claude Desktop extension ([#42](https://github.com/f0rr0/hinge-mcp/issues/42)) ([081f31d](https://github.com/f0rr0/hinge-mcp/commit/081f31dc56e17b0e51bdb61edaab94a5184e258f))

## [1.0.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v0.2.0...npm-v1.0.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* **mcp:** Use send_message with a fresh conversation context. The prepare_send, get_send_queue, and send_approved tools and terminal approval commands have been removed.

### Features

* **mcp:** add in-chat sign-in and direct messaging ([#39](https://github.com/f0rr0/hinge-mcp/issues/39)) ([fda30c3](https://github.com/f0rr0/hinge-mcp/commit/fda30c3d4826aa9dc434947174eaa0a6d2a6ef88))

## [0.2.0](https://github.com/f0rr0/hinge-mcp/compare/npm-v0.1.0...npm-v0.2.0) (2026-12-01)


### Features

* **mcp:** add SMS sign-in and enable reply tools by default ([#36](https://github.com/f0rr0/hinge-mcp/issues/36)) ([641c007](https://github.com/f0rr0/hinge-mcp/commit/641c00792629cb9ff5f624b40a0ee8eb55c21549))
