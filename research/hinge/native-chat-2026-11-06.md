# Native gRPC chat — 6 November 2026

The [7 November chat/messaging slice](chat-messaging-core-2026-11-07.md) adds
explicit Subscribe transport, context-checked reads and cancellation. The
capture findings below remain unchanged; missing-stream implementation statements
describe this earlier checkpoint. Native subscription lifecycle traffic is still absent.

The iPhone WireGuard capture establishes native chat at
`https://chat.hingeprod.net:50051/chat.v1.ChatService/…`, over HTTP/2 with
`application/grpc`. The recorded app is **10.11.0/build 11694**, using
`grpc-swift-nio/1.27.0`. The old Sendbird REST/WebSocket implementation has been
replaced at the user's request. Conversation IDs remain opaque strings; some
captured IDs still have a `sendbird_group_channel_` prefix. That prefix does
not require a Sendbird connection or a constructed channel ID.

The private snapshot SHA-256 is
`b47aaad344afe8f3663616ddbdedcea2924e2a900fec023f6ebff251d80705ef`.
It contains **23 chat RPCs**: one `ListConversations`, one `CreateConversation`,
eight `ListMessages`, and thirteen `SendMessage`. All complete with HTTP 200
and trailer `grpc-status: 0`. The thirteen sends comprise **two text messages
(one reply), six read receipts, four typing changes, and one reaction**.
RPC count is not the number of user-visible messages.

The [expanded APK-wide audit](android-api-audit-2026-11-06.md) documents all known
Android HTTP/RPC calls, transport differences, and Android attestation. Android
wire behavior is not applied to the captured iOS profile.

The [7 November IPA audit](ipa-api-audit-2026-11-07.md) adds iOS static evidence,
including exact Subscribe/Presence stream cardinality and additional retained
health/realtime methods. It separates these definitions from implemented clients.

## Implemented API

```rust
use hinge_rs::chat::{ListConversationsRequest, ListMessagesRequest, Reaction, ReactionType, ReactionAction};

let conversations = client.chat().conversations(ListConversationsRequest { page_size: Some(20), cursor: None }).await?;
// Use a conversation ID returned by the service and the actual peer user ID.
let history = client.chat().messages(ListMessagesRequest {
    conversation_id: conversation_id.clone(),
    subject_id: peer_user_id.clone(),
    page_size: Some(30),
    ..Default::default()
}).await?;

let sent = client.chat().send_text(
    &conversation_id, &peer_user_id, "Hello", &dedup_uuid, None,
).await?;
let reply = client.chat().send_text(
    &conversation_id, &peer_user_id, "A reply", &another_dedup_uuid,
    Some(&target_message_id),
).await?;

client.chat().typing(&conversation_id, &peer_user_id, true).await?;
client.chat().typing(&conversation_id, &peer_user_id, false).await?;
client.chat().mark_read(
    &conversation_id, &peer_user_id, &last_message_id, timestamp_ms,
).await?;
client.chat().react(&conversation_id, &peer_user_id, Reaction {
    message_id: target_message_id,
    reaction_type: ReactionType::Emoji as i32,
    action: ReactionAction::Add as i32,
    emoji: "👍".into(),
    replaces_reaction: None,
}).await?;
```

Each call above sends **one RPC**. `create_conversation(peer_user_id)` is
separate and explicit; text sends do not look up or create conversations.
Keep the caller's deduplication UUID stable if reconciling an uncertain send.
No mutation retry, authentication exchange, text-review request, analytics,
receipt, typing event, or startup sequence is generated implicitly. History
anchors use Unix milliseconds. Android identifies before_timestamp and
ascending, message_id anchors, and has_more/next_cursor pagination. Boundary
inclusivity and tie ordering remain unverified; history traversal stays explicit.

`ChatResponse<T>` returns the decoded message, metadata, and `raw_protobuf`.
gRPC errors retain raw status-details and metadata in GrpcDiagnostics, whose
send_message_error() helper unpacks the exact native Any type URL. Debug output
omits diagnostic payload/header values. The original protobuf retains unknown
fields even when the typed model lacks
their meaning. Protobuf map order may normalize in typed re-encoding. Text
sends require the captured message-ID/timestamp acknowledgment; empty responses
are valid for receipts, typing, and reactions. These acknowledgments establish
service acceptance, not recipient delivery or account eligibility.

## Wire contracts and uncertainties

The [Android 10.11.0 APK analysis](apk-chat-analysis-2026-11-06.md) checks these
models against compiled Wire adapters and records every confirmed correction.
The [reconstructed schemas](../../packages/hinge/proto/chat/v1/chat.proto) preserve optional
presence, metadata lists, all six received variants, pagination, reaction enums,
conversation flags, and shared text content.

The capture established only a subset. Its reaction bytes mean emoji/add:
tag 2 is reaction type 2; tag 3 is action 1. Creation tag 2 is an optional
has_match_message bool. Text tag 4 is named ays by the APK; its full semantics
are not inferred. Metadata values are lists, not single-string wrappers.

Android confirms a Subscribe path with an empty request and Message in response
tag 1, plus Presence Connect. The SDK exposes those chat payload models but
opens no subscription or presence stream. The later iOS 10.6.0 IPA identifies
Subscribe as server streaming and Presence Connect as bidirectional streaming,
through generated descriptors and wrapper types. The reconstructed service
definitions now record this evidence. Native runtime lifecycle still needs capture.
The earlier health Watch alone did not establish a receive protocol.

Android also points to POST /rate/v1/match with rating end for Unmatch. The full
iOS export still contains no identifiable Unmatch transaction. No destructive
request was repeated; Unmatch remains unimplemented. File payloads decode,
but file sends require a captured upload/send workflow and fail locally.

## Transport and verification

Chat reuses the **same Hinge Bearer token** as the captured REST requests.
Its metadata consists of `authorization`, `user_id`, device/install IDs,
platform, app/build versions, three-component OS version, and the native gRPC
User-Agent. Tonic supplies protobuf framing, `te: trailers`, gRPC content type,
deadlines, and status handling. A direct HTTP/2 client preserves the native
User-Agent without Tonic Channel's appended suffix. The connection pool is
reused, and canceled-request retries are disabled.

The captured deadlines are approximately **3 seconds**, so each RPC has a
three-second deadline. REST cookies, session IDs, locale headers, JSON encoding,
and HTTP/1 connection headers do not enter chat requests. Production origins
require HTTPS and certificate verification; HTTP is accepted only on loopback
for offline fixtures. Chat TLS uses rustls with Mozilla roots, independently
of the REST TLS feature choice. Metadata is rebuilt per call, credentials are
marked sensitive, and account replacement clears the chat transport cache.

Offline validation covers the trace and APK-derived model regressions.
No SDK network call to Hinge was made. See the APK report for schema validation.

Validation includes:

- **23 original request bodies** decode and re-encode to identical bytes.
- **23 original response bodies** preserve every observed field/value/type and
  repeated-message order, allowing only protobuf map-entry ordering changes.
- A fabricated **23-RPC HTTP/2 loopback trace** checks exact request framing,
  native metadata with substituted credentials/device IDs, response payloads,
  connection reuse, and absence of implicit side calls.
- Regression tests cover replies, typing stop's empty oneof, read identity,
  gRPC refusals under HTTP 200, missing status, malformed protobuf, missing text
  acknowledgments, changed credentials, unsafe origins, and invalid metadata.

Original messages, account IDs, credentials, and raw traces remain in private
local storage. Permanent fixtures use fabricated values. No SDK request was
sent to Hinge, and no message, reaction, or Unmatch was performed by the agent.

## Clean API replacement

Use `hinge_rs::chat` models and the new `client.chat()` methods. Old
Sendbird settings, session fields, login-token fields, raw helper, models,
WebSocket module/events, and export API are removed. No compatibility API or migration shim is provided. Secure token loading reads
only `hinge_auth`.

`Settings::chat_url` / `HINGE_CHAT_URL` selects the gRPC origin. Current app
defaults follow the new capture: 10.11.0/build 11694. OpenAPI documents the four
gRPC methods as binary `application/grpc` with decoded-model schema links;
they are not represented as JSON HTTP endpoints. Native live acceptance,
all-account compatibility, full server semantics, fresh attestation, and
native receive-stream behavior remain unverified.
