# Offline validation refresh — 8 November 2026

The old lifecycle manifest described its original implementation snapshot. It
was still being compared directly with a client that had since received the
captured-contract fixes, the Subscribe setup correction and a tooling move.
The first reported failure was `Cargo.toml`; the initial inventory found 51 stale
references across 32 distinct files.

## Review before changing hashes

The exact lifecycle `Cargo.toml` was reconstructed from the retained pre-move
manifest and matched `ba9db0ff7400528eed1341e0f9be9ae4162f11316404342c9b7ea7f2aa05bfbc`.
Parsing both versions established that **only `package.include` changed**.
Dependencies, features, versions, package metadata and workspace settings match.
The current package list excludes capture/research tooling and reports.

The eight affected historical reports and three affected native evidence files
were compared with retained originals: only script paths changed. The six pinned
extractors remain byte-identical. The Android adapter patch and all four iOS
adapter recipes reconstruct their original adapted hashes. Native archive,
executable, framework and Java source identities were checked against the
original evidence, without changing those expected hashes.

The later source behavior was reviewed in the implementation and rechecked using
the retained capture corpus and existing regressions:

| Changed area | Verification before advancing the active hashes |
| --- | --- |
| Profile/content models, photo/video Likes, prompt endorsements and invalidation | 1,397 model/wire checks reproduce the retained report exactly, including 208 outgoing JSON comparisons |
| Chat messages, replies, reactions and metadata | 999 independent protobuf decodes and 665 Rust semantic roundtrips reproduce the retained report |
| Subscribe setup and API documentation | Unary deadlines remain; quiet setup, six-minute waiting, cancellation and request counts pass the lifecycle regression |
| Content-warning diagnostics | Removing only the added regression reconstructs the exact earlier `errors.rs` hash; the regression preserves the typed server error without retry |
| OpenAPI and Scalar output | All four generated artifacts regenerate byte-for-byte from the current SDK |
| Native enums | Both Android versions' extracted labels match; supplementary language-source hashes and captured iOS availability catalogues are independently checked |

Exact historical source copies were not retained for every changed Rust file.
Those files were checked against their documented changes, current source,
native captures and offline regressions; an unavailable historical diff is not
claimed as independently reproduced. No account request or app execution was
used for this refresh.

## Snapshot policy

The lifecycle's original `runtime_changes` before/after hashes remain intact.
Its separate `current_source_sha256` covers exactly the same paths and records
the reviewed current files. The validator rejects changed bytes, missing entries,
extra entries and paths outside the repository.

Active source/artifact maps advance only after the review above. Their previous
maps are retained under `pre_offline_validation_2026_11_08_*`; earlier snapshots,
binary hashes, capture hashes and historical test results are preserved. The
[validation record](captures/offline-2026-11-08.validation.json) records old/current
references and the completed checks. File-hash agreement establishes integrity of
that reviewed snapshot; it is not a new claim of full native parity or live
delivery reliability.

## Reproduction

```sh
python3 -B research/hinge/tools/validate_native_reports.py --self-test
python3 -B research/hinge/tools/validate_native_reports.py
```

Supply `--apkm`, `--ipa`, `--android-sources`, `--refresh-apkm`,
`--refresh-sources` and `--refresh-ipa` to check both archived versions, frameworks,
binary ranges and private source references. These inputs remain outside the
repository. The research self-checks and capture loopback checks are documented
in [`tools/`](tools/README.md) and its
[capture guide](tools/capture/README.md).
