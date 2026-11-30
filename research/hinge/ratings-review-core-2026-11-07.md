# Core Likes, skips and comment review

Implemented 7 November 2026 after the [preference/profile-update slice](preferences-profile-core-2026-11-07.md).
This modernizes selected rating writes and incoming Like reads, preserving explicit
user intent and minimal requests. The [evidence ledger](captures/ratings-review-2026-11-07.implementation.json)
separates native source/binary findings, actual captures and deliberate Rust policy.

## Request dependencies

| Intent | Requests |
| --- | --- |
| Plain, photo or prompt Like; skip | One `POST /rate/v2/initiate`. No text review, permission fetch or source lookup. |
| Comment with `isHarmful: false` | One `POST /flag/textreview`, then one rating POST using that run ID and the exact reviewed comment. |
| Comment with `isHarmful: true` | One review POST, then pause. Dropping the returned intent cancels locally. Explicit confirmation adds one rating POST without another review. |
| Invalid local input/source context | Zero requests. |
| Failed, missing or malformed review data | At most the one review request; no rating follows. |
| Incoming Likes and selected profile/content | One list GET. Existing list authorization supplies the two explicit public POST reads; no per-subject detail probe. Hidden rows do not grant profile authorization. |

The client never starts login, fetches permissions, refreshes the feed, sends
telemetry or repeats a write to make these operations proceed. A successful
submission does not establish delivery, recipient visibility or account eligibility.

`rate_user` now returns `LikeOutcome`:

```rust,no_run
use hinge_rs::LikeOutcome;
# async fn send(client: &mut hinge_rs::Client, input: hinge_rs::models::RateInput)
#     -> Result<(), hinge_rs::errors::HingeError> {
match client.ratings().rate_user(input).await? {
    LikeOutcome::Sent(response) => {
        // The server may omit the limit; absence is unknown, not zero.
        let remaining = response.limit.and_then(|limit| limit.likes);
        println!("Remaining Likes: {remaining:?}");
    }
    LikeOutcome::ReviewRequired(pending) => {
        // Present the native warning and the exact recipient/comment to the caller.
        assert!(pending.review().is_harmful);
        drop(pending); // Cancel locally, with no further request.
    }
}
# Ok(())
# }
```

After a caller explicitly chooses to continue, pass the pending object to
`client.ratings().confirm_reviewed_like(pending).await?`. It is consumed, cannot
be cloned or deserialized, and cannot be edited to change its recipient, comment
or run ID. Its getters expose those facts for the decision. Debug output omits
the comment, recipient, run ID and credentials. Confirmation rejects changed
account/token/device/install/session/settings/discovery context, a rotated source
token, or a successful session restore, even when the restored values match.
Pending reviews are not persisted; native expiry semantics remain unknown.

Both `hcmRunId` and a real boolean `isHarmful` are required. Missing/null/malformed
flags never default to safe; a blank run ID cannot authorize the final write.
Android's cache-miss path can default to not harmful under its broader native
workflow. Rust deliberately stops on missing/failed review data and requires an
explicit decision on a warning. It does not reproduce native feature treatments,
recipient warning limits, draft cache/debounce, text normalization, config fetches
or UI metrics. The review receives exactly the text sent in the final note.

## Payload and read-model changes

The captured photo-Like body is retained, including JSON slash escaping, fresh
uppercase rating UUID, session, UTC timestamp, origin, token and pairing metadata.
Skips omit content, HCM ID and `initiatedWith`. A plain Like no longer invents an
empty prompt. Prompt fields are emitted only when selected; ambiguous photo plus
prompt input, incomplete prompts, blank comments and invalid finite-coordinate
content fail before spending a review request. Omit the comment for a plain Like.
Standard and superlike remain explicit; paid priority-Like workflows are not added.

Cached recommendation token/origin/pairing metadata is checked locally. For an
uncached or different source, `RateInput`/`SkipInput` now require explicit
`origin` and `has_pairing`; the client does not guess those values or fetch them.
These checks cannot prove that a caller-supplied token is accepted by the server.
Selected top-photo IDs and caller metadata pass through without fabricated values.

Incoming Like models retain native pairing, hidden/show-note flags, enhancements
and nullable metadata. Captured iOS `playerId` remains optional because Android's
Impression adapter does not require it. All ten known incoming content keys are
represented; photo/prompt/poll reads tolerate native nullable fields, while other
variants retain JSON without claiming new send/media workflows. Hidden Like
reasons stay opaque strings. Missing/null normalize together in optional fields.

`LikeResponse.limit` and the Likes counter are optional. Preserve zero and the
captured negative/unlimited values, and keep route-specific `likesLeft` versus
`likes` aliases and other captured counters. Do not invent Android's default
counter of ten when the response omits it. Existing comment-free incoming-Like
responses remain one explicit operation. Comments on that response helper now
fail locally until their separate native review/continuation workflow is validated.

## Outcomes and cached data

A known 2xx removes the target before decoding its acknowledgement. Malformed
JSON therefore cannot leave a completed action available to repeat. Local
completion exclusions are shared across clones within the current recommendation
context, so cached and 304-validated pages cannot restore the card or reuse its
recommendation authorization. Other cards remain available without a feed fetch.
The context includes identity, stable headers and discovery revision; session
replacement detaches this state. This is local stale-data suppression, not a
server idempotency guarantee or durable native rating queue.

An explicit refusal preserves the target and returns the actual HTTP error.
Losing a rating response invalidates potentially stale discovery authorization
without marking success or retrying. A later feed read is caller-controlled and
cannot use the old freshness/ETag. Cookie-save failures still preserve the remote
outcome. No mutation's successful submission proves delivery or visibility.

## Evidence and validation

Rehashed and reviewed 18 Android 10.12.0/build 168201331 adapters and eight source
references covering review declarations/cache, warning decisions/continuation,
rating conversion and native action/type strings. Constructor registrations were
checked alongside null/default and serialization branches.

For iOS 10.11.0/build 11694, rechecked eight reflection descriptors and all 44
selected field records/names/type-reference bytes. Resolved the Like and Skip
`OutgoingRating` witness slots and decoded their branches to the bound dictionary
serializers (`0x1012b49b8` and `0x1012b7374`). Reviewed HCM insertion, note/Like
selection and the decoder for both text-review fields. Eleven code/metadata ranges
are hashed. This does not reconstruct every caller, retry queue or UI condition.
The supplied readable IPA retains its modified-dump/invalid-signature provenance
limit; it is not authenticated as an official executable.

The two HARs contain five relevant transactions: two incoming lists, two limit
reads and one standard photo Like. UTC timestamps, durations and JSON keys are
retained without personal values. They contain no skip, comment-review, warning
continuation or incoming response transaction. Those variants are explicitly
native-source-backed synthetic fixtures, not observed production acceptance.

All 130 library/example tests and 15 generator tests pass. Offline tests verify
request order/counts/bodies, captured photo-Like parity, nullable/unknown reads,
warning pause/cancel/confirm, invalid review data, context and restore binding,
source validation, skips/prompts/superlikes, refusals, lost/malformed responses,
clone/cache/304 behavior and hidden-subject authorization. Schema checks compare
native adapter keys and require both review fields. Clippy and rustdoc pass with
warnings denied. All network verification uses loopback; no live Hinge request
or real Like/message was sent.
