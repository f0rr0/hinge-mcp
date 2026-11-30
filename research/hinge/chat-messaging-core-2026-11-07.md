# Core chat and messaging — 7 November 2026

The subsequent [receive lifecycle slice](chat-lifecycle-core-2026-11-07.md) adds
opt-in reconnect/foreground/network handling. This report and its ledger remain
the initial transport checkpoint; native lifecycle traffic is still absent.

This slice retains the four captured unary RPCs and adds an explicit native
`Subscribe` receive stream. It targets useful text conversations, replies,
reactions and history without creating a background app lifecycle. Its basis is
the inspected **Android 10.12.0 / 168201331 APKM**, **iOS 10.11.0 / 11694 IPA**,
and the earlier **23-RPC iOS capture**. No live Hinge call or message was sent.

The [implementation ledger](captures/chat-messaging-2026-11-07.implementation.json)
records source hashes, binary ranges, capture verification, runtime changes and
the exact limits below. The older [chat report](native-chat-2026-11-06.md) is a
historical checkpoint; its statement that subscription transport is missing is
superseded by this slice. Native subscription traffic is still absent.

## Selected behavior and request counts

| Caller action | Application requests | Behavior |
| --- | ---: | --- |
| List conversations | 1 unary RPC | Returns the server's opaque `next_cursor`; no implicit pagination or detail probes. |
| Read a history page or anchored message | 1 unary RPC | Retains `has_more`, explicit timestamp/message anchors and ascending flag. No guessed next-page boundaries. |
| Create a conversation | 1 unary RPC | Explicit only; requires two distinct participants including the current identity. Captured iOS optional `has_match_message=false` remains distinct from Android omission. |
| Text or reply | 1 unary RPC | Exact text, caller-owned stable deduplication ID and optional reply target. Requires the captured ID/timestamp acknowledgment; no local timestamp substitute. |
| Reaction add/remove/replacement | 1 unary RPC | Preserves native enum tags, target and optional replacement. A supplied empty replacement fails locally. |
| Typing or read receipt | 1 unary RPC each | Explicit only. Read identity is the current account; timestamps stay in milliseconds. |
| Subscribe | 1 server-streaming RPC | One empty application request, then request half-close; responses continue on the same stream. |
| Read the next subscribed event | 0 | Checks the calling client's current context, then decodes the next response. No receipt, typing, lookup, history or acknowledgment is generated. |
| Cancel or drop a subscription | 0 additional application requests | Drops the RPC body; the HTTP/2 fixture observes cancellation. |
| Invalid input or stale subscription | 0 additional application requests | Returns an error locally; a stale subscription is closed before yielding another frame. |

History anchors, peer IDs and conversation IDs stay caller-selected and opaque.
The SDK does not construct conversation IDs from account IDs or a retained
`sendbird_group_channel_` prefix. Present-but-blank history message anchors are
rejected; an empty conversation cursor remains representable. No server maximum
page size or equal-timestamp ordering rule is invented.

## Explicit receive API

```rust,no_run
# async fn example(client: &mut hinge_rs::Client) -> Result<(), hinge_rs::errors::HingeError> {
let mut subscription = client.chat().subscribe().await?;
while let Some(event) = client.chat().next_message(&mut subscription).await? {
    // event.message.message is the optional native Message.
    // event.raw_protobuf retains unknown fields for inspection.
}
// Successful final metadata is available from subscription.trailers().
subscription.cancel();
# Ok(())
# }
```

Low-level equivalents are `HingeClient::chat_subscribe` and
`HingeClient::chat_next_message`. Keeping receive on the client lets every read
check identity/token, device/install IDs, native metadata, chat origin and the
local account-session nonce. A successful session restore changes that nonce
even if the saved values are identical. Invalid metadata, missing credentials
and changed context close the stream before reading another event.

The receive future borrows that client while waiting. There is no independent
background task, logout listener or global revocation of clones that still own
the old credentials. Cancel/drop on logout, account switch or backgrounding;
open a new subscription explicitly when appropriate. An unchanged clone may
read the same subscription, but a different context cannot adopt it. This is
local context validation, not a claim about backend token revocation.

All six known incoming alternatives decode: text, file, receipt, reaction,
typing and unsupported content. Unknown enum integers, unknown protobuf fields,
empty envelopes and new/unmapped alternatives remain inspectable. An empty
wrapper is returned as an event with `message=None`, not mistaken for EOF.
Repeated order and metadata lists are preserved. Typed prost re-encoding drops
unknown fields; callers needing the complete original use `raw_protobuf`.

## Transport and outcomes

The new call reuses the existing HTTP/2 pool, verified TLS origins and captured
iOS metadata. There is no REST-cookie/session/locale leakage into chat, separate
chat authentication, compressed Android request profile, health/presence call,
or automatic reconnection. Incoming frames retain the existing 4 MiB per-message
decoding limit. No application-level queue or background consumer is added;
normal HTTP/2/Tonic buffering and flow control still apply.

Unary calls keep their three-second deadline. The initial slice imposed a local
three-second Subscribe setup bound. The [8 November live check](live-readonly-2026-11-08.md)
found native headers can wait minutes for an event, so that bound has been removed.
Subscribe sends no unary `grpc-timeout` and has no idle/lifetime timeout. The
caller controls cancellation and any waiting timeout, including before headers.

Nonzero/missing gRPC status, malformed protobuf and truncated framing return an
error and close the subscription. Rich status bytes and metadata stay available
in `HingeError::Grpc`; there is no retry or silent reconnect. Successful end of
stream exposes final trailers. Initial subscription metadata remains available
separately. `ChatResponse` and `ChatSubscription` Debug output omits message text,
credentials and metadata values; explicit DTO/metadata access remains available.

A loopback regression found Tonic 0.14.9 accepts an incomplete final frame followed
by status 0 as clean EOF. The shared chat HTTP-body adapter now checks the
five-byte frame header and declared payload length without buffering payloads.
Tonic continues to handle framing, decoding, size limits and status. Native
nonzero status/details take precedence over that local EOF check. `http` moves
from dev-only to runtime dependencies and `http-body` becomes direct; both were
already present transitively. No dependency version upgrade was needed.

Text acknowledgment remains service acceptance, not recipient delivery. A lost
response, deadline, UNAVAILABLE or malformed acknowledgment can leave the send
outcome uncertain. The SDK neither claims success nor resends. Keep the same
deduplication ID and exact intent while reconciling; a fresh ID would represent
a different attempt. Server deduplication scope/expiry are unverified.

## Evidence and offline verification

The current Android Subscribe adapters still encode an empty request and a
response containing Message at tag 1. Its actual call site supplies metadata;
the startup callback sends one request and closes the request channel. The
current IPA's generated method descriptor stores server-streaming type tag 2,
and the wrapper's reflection independently identifies
`ServerStreamingCall<SubscribeRequest, SubscribeResponse>`. Selected descriptor,
name-map and method bytes are rechecked against the supplied executable.
The readable IPA is a modified cryptid=0 dump with an invalid signature; this
analysis does not authenticate an untouched official executable.

The private capture contains one ListConversations, one CreateConversation,
eight ListMessages and thirteen SendMessage calls: two text messages (one reply),
six receipts, four typing changes and one reaction. It contains **zero Subscribe
calls**. Its timestamps establish those observed actions and durations, not a
mandatory launch/open-conversation schedule. The snapshot, native request bytes
and response semantics are rechecked offline; originals remain private. Permanent
fixtures contain fabricated values.

Validation passed **136 crate tests, one example test and 16 generator tests**,
Clippy with warnings denied, Rustdoc, formatting and package checks. Archive/source
checks covered 1,921 current Android references across 1,311 source files; the new
ledger rechecks 20 chat adapters, 22 iOS descriptors and 23 iOS metadata/code ranges.
Earlier native catalogues and all four prior implementation ledgers remain unchanged.

Loopback coverage exercises the original fabricated 23-call trace, explicit
pagination/history/reply/reaction order, a concurrent send on the subscribed
connection, split HTTP/2 DATA frames, all incoming variants, unknown bytes,
final trailers, refusals, malformed protobuf, truncated framing, cancellation,
idle periods beyond three seconds, context changes and actual session save/load.
An unavailable-send regression verifies zero automatic retries and byte-identical
intent when the caller explicitly retries. Generated OpenAPI now documents
**43 operations: 37 typed HTTP, five gRPC and one internal/raw review**. Subscribe
is binary server streaming, never a JSON endpoint or a unary response.

## Remaining evidence and excluded workflows

- Capture native Subscribe setup, several events, termination, foreground/background,
  account switch and reconnect timing. Offline transport correctness does not prove
  native scheduling, rollout eligibility, production acceptance or replay guarantees.
- History boundary inclusivity, cursor expiry, quoted/deleted/unsupported-message
  behavior, native send refusals, frozen conversations and deduplication expiry need
  selected traffic. Server errors remain authoritative; no extra eligibility probe is added.
- Presence, Realtime, health monitoring, reconnect/replay, media upload/send,
  Unmatch and chat-specific moderation/settings remain outside this core slice.
  File messages decode but sending still fails locally. The capture does not establish
  a mandatory text-review request before ordinary text; no review side call is added.

These limits remain open in M10/M11; adding one static-backed receive operation
does not complete either native lifecycle or full app parity.
