# Core client scope and first implementation slice

Implemented 7 November 2026 against the current inspected iOS contract baseline.
The goal is a useful Rust library for selected flows with explicit request
dependencies and observable failures. The native catalogue remains research
evidence and a backlog. Its size does not define the product scope.
The [implementation ledger](captures/core-2026-11-07.implementation.json) records
completed tasks, source changes and checks separately from the original audits.

## Selected flows

1. Restore a session locally or complete the offered SMS/email login workflow.
2. Read your profile/preferences and one discovery page, then request selected
   profiles/content using the view authorization returned by that source.
3. Send an explicit Like/comment/skip with the source's rating authorization.
4. List incoming Likes and existing matches, reusing their profile authorization.
5. List conversations/history and send explicit text/replies to an existing
   conversation with a caller-owned deduplication ID.

Read receipts, reactions and typing stay explicit operations. Reporting,
feedback, commerce, exports, experimental features and a complete onboarding UI
are outside this phase's expansion. Existing auxiliary methods are not a promise
of complete current native coverage. This phase adds no new server endpoints.

Native conventions guide serializers, state, authorization and real dependencies.
They do not require replaying every observed startup request or matching a HAR's
wall-clock gaps. The default remains one discovery fetch with no automatic
retries, and one RPC for an explicit chat operation. A refusal stops its operation.
Transport failure after a mutation can leave its outcome unknown; callers must
not infer that the server did nothing. Submission success also does not prove
delivery, visibility or unrestricted account access.

## Completed foundation

| Roadmap item | Result |
| --- | --- |
| M01, session configuration | `configure` and `with_persistence` return `Result`. Read errors are distinguished from a genuine missing session. Invalid replacement preserves account identity, credentials, cookies, caches, diagnostics and the existing destination. Empty saved identities/credentials are rejected. |
| M02, remote outcome versus local storage | Automatic post-response persistence no longer replaces the HTTP result with a local storage error. `ResponseMetadata.session_persistence_error` records a failure. Successful registration/login retains live state; successful ratings still remove the subject from the local feed. |
| M03, credential diagnostics | `HingeAuthToken` redacts its token in `Debug`, including nested `LoginTokens`. Explicit serialization still supports legitimate session persistence. Authorization headers are marked sensitive. |
| M04, request boundaries | Typed/raw REST and chat validate HTTPS, URL credentials, fragments and origin before connecting. HTTP remains available for loopback fixtures. Dynamic subject IDs are path segments, deletion IDs are query values, and invalid/ambiguous deletion inputs fail locally. |
| M06, misleading helpers | Removed inner/facade tokenless profile methods. `prompt_payload`/`payload` return `Result`; duplicate `try_` aliases and the silent empty-object fallback are removed. |

Storage handling is deliberately separate from remote outcomes. Explicit
`save_session` still returns an error. After an automatic save failure, keep the
live client and retry that local save after fixing storage. Repeating an HTTP
write does not repair a file. Metadata describes the latest Hinge response;
cache hits leave it unchanged and a later response replaces it. Its `Debug`
exposes whether saving failed without printing headers or storage-error contents.

The interactive login example now uses fallible configuration rather than an
existence probe, reuses the library's atomic file saves, and does not overwrite an
SMS refusal with a subsequent local-save error. A final save error explicitly
states that login already succeeded.

## Using a restored session

```rust,no_run
use hinge_rs::{Client, errors::HingeError};

# async fn browse() -> Result<(), HingeError> {
let mut client = Client::builder().phone_number("+15555550123").build()?;
client.persistence().configure(Some(".local/session.json".into()), None, false)?;
if !client.auth().is_session_valid().await? {
    return Err(HingeError::Auth("Complete login first".into()));
}

let page = client.recommendations().get().await?;
if let Some(subject) = page.feeds.iter().flat_map(|feed| &feed.subjects).next() {
    let profiles = client.profiles().public(vec![subject.subject_id.clone()]).await?;
    // Read content only when needed. No token lookup or rating is implied here.
    println!("{} selected profile(s)", profiles.len());
}

if let Some(error) = client.last_response_metadata().and_then(|m| m.session_persistence_error) {
    eprintln!("Remote response received; session needs a local save: {error}");
}
# Ok(())
# }
```

Use the [interactive login example](../../crates/hinge/examples/login.rs) for a fresh login.
Applications should verify that a restored session belongs to the intended account.
No proof-generation, alternate-account behavior or fabricated risk telemetry is
introduced to work around restrictions. Native proof requirements remain a
capability boundary when the server requires them.

## Validation and next core work

Regression checks cover failed configuration, unreadable storage, credential
redaction, typed/raw origin rejection, path/query injection, invalid deletion
inputs, successful/refused responses with failed cookie saves, successful
install/login with failed saves, prompt refusal propagation, and a completed skip
remaining absent from a cached feed. Existing sanitized capture and gRPC checks
continue to exercise actual payloads, request counts, ordering and error trailers.
The all-features/all-targets run passes 95 library/example tests, the generator
passes 11 tests, and Clippy passes with warnings denied. Formatting and public
report hash/link checks pass. All network tests use loopback. No live Hinge
request or real message was sent.

The [next core slice](profile-permission-core-2026-11-07.md) now implements selected
profile/match reads (M07) and explicit permission/region state (M12), with its own
evidence and verification ledger. This document's 95-test result and source
hashes remain the first-slice snapshot. The
[preference/profile-update follow-up](preferences-profile-core-2026-11-07.md)
also implements the selected preference controls and profile writes; their native
PATCH transactions and selected moderation decisions remain M07 backlog. Add receive
subscriptions (M10) only with a defined need and bounded reconnect/cancellation
behavior. Media/Unmatch remain capture-dependent (M11). Android transport and
native proof providers are separate capabilities (M08/M09), not prerequisites to
invent for every current request. M05's traits route/schema needs fresh evidence
and is not part of these core examples. Broad feature expansion remains deferred.

See the [full research roadmap](implementation-roadmap-2026-11-07.md) and
[public engineering context](public-engineering-research-2026-11-07.md).
