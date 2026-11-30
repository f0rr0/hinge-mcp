# Android chat, presence, realtime and media contracts — 6 November 2026

This audit inventories eight statically referenced gRPC paths and twelve adjacent
HTTP/media operations in the supplied Android **10.11.0 / 168201321** APK. It
extends the [initial schema reconstruction](apk-chat-analysis-2026-11-06.md).
The [machine-readable contract catalogue](captures/android-2026-11-06.chat-paths.json)
contains every recovered protobuf field, enum value, request/response association,
JSON adapter field list, source location and source hash described here.

The earlier iOS trace remains the traffic evidence: 23 chat RPCs plus a health
Watch. An APK call site proves that this build contains a path and constructs a
payload; it does not prove server deployment, active feature rollout, a required
startup sequence, or that an Android request was observed. No APK execution,
live Hinge request, message, reaction or Unmatch was performed for this audit.
Original app code and DEX disassemblies stay in private analysis storage.

The [later iOS IPA audit](ipa-chat-contracts-2026-11-07.md) independently
establishes Subscribe/Connect service cardinality and extends the reconstructed
schemas. Android wrapper behavior below remains Android-specific evidence.

## Service and path inventory

All gRPC calls use HTTP POST, HTTP/2 and `application/grpc`. The shared factory
`b7o.C` creates dedicated Wire/OkHttp clients by subdomain (`binding`).
`xv8` builds the HTTPS origin; `wv8` applies the actual port on each request.
The initial port is **50051**; flag **GHP-ON** changes it to **443**, and Off
restores 50051 (`port_default`, `port_flag`, `port_flag_id`). Omitting the port
from the constructor's URL therefore does not establish final port 443.

| Subdomain | RPC path | Request → response | Android call behavior | Existing Rust operation |
| --- | --- | --- | --- | --- |
| chat | `/chat.v1.ChatService/ListConversations` | ListConversationsRequest → ListConversationsResponse | unary | Yes; iOS capture verified |
| chat | `/chat.v1.ChatService/CreateConversation` | CreateConversationRequest → CreateConversationResponse | unary | Yes; iOS capture verified |
| chat | `/chat.v1.ChatService/ListMessages` | ListMessagesRequest → ListMessagesResponse | unary | Yes; iOS capture verified |
| chat | `/chat.v1.ChatService/SendMessage` | SendMessageRequest → SendMessageResponse | unary | Yes; iOS capture verified |
| chat | `/chat.v1.ChatService/Subscribe` | SubscribeRequest → SubscribeResponse | one empty request then request half-close; streaming response | No |
| presence | `/presence.v1.PresenceService/Connect` | ConnectRequest → ConnectResponse | streaming wrapper; one initial request, no app-level periodic heartbeat found | No |
| realtime | `/realtime.v1.RealtimeService/Open` | OpenRequest → OpenResponse | multiple subscribe/unsubscribe requests, streaming response | No |
| {service} | `/grpc.health.v1.Health/Watch` | HealthCheckRequest → HealthCheckResponse | one request plus streaming health states | No |

Health Watch uses the same factory for service-specific chat/presence hosts;
the payload selects the global service with an empty service string. It sends
one empty protobuf request and closes the send channel (`health_request`).
The Android code can invoke Watch independently of a chat subscription.

## Wire framing and platform differences

The protobuf definitions are shared enough for every original iOS request and
response field to agree with the recovered Android schemas. The surrounding
Android transport is different:

| Aspect | Android static evidence | iOS capture/current Rust |
| --- | --- | --- |
| Implementation | Square Wire over OkHttp | grpc-swift-nio in capture; Tonic/direct Hyper in Rust |
| gRPC User-Agent | Dedicated client supplies no override; OkHttp fallback is `okhttp/5.5.0` (`okhttp_ua`) | `grpc-swift-nio/1.27.0` |
| gRPC metadata | 14 logical application keys listed below | iOS device/install/version/account metadata; fewer keys |
| Compression | Wire threshold 0; gzip request frames, including an empty Subscribe message; advertises gzip response support | Captured frames uncompressed; current transport follows that capture |
| Extra gRPC headers | `grpc-trace-bin:` empty, `grpc-accept-encoding: gzip`, `grpc-encoding: gzip`, `te: trailers` (`grpc_headers`) | Native iOS captured header set differs |
| Deadline | No per-unary timeout mutation found in the inspected Hinge call sites | Approximately 3s deadline captured and enforced by Rust |
| Stream threshold | `u13.l = 3 seconds` controls whether stream uptime resets retry accounting | Must not be mistaken for an Android unary deadline |
| CreateConversation | Constructor supplies member IDs and omits optional has_match_message | iOS explicitly encodes false; Rust preserves it |
| ListConversations | Android helper supplies cursor and omits page_size; follows next_cursor until target set/bound reached, empty cursor, or unchanged cursor | Captured first page requests page_size 20 |
| ListMessages | Callers use page_size 30 for a page and page_size 1 with message_id for a targeted lookup; helper defaults ascending false | Captured page sizes 30/40; API exposes known fields |
| Read receipt | Self user ID and current Unix milliseconds; message_id omitted by this Android caller | iOS supplies a message identifier |
| Text flags | match_message, message_origin, ays derive from send options; ays may be false | Native iOS helper reproduces captured false / Native Chat / true |
| Text ack | Requires message ID; falls back to local clock if created_at is absent | Rust requires ID and timestamp, matching observed iOS acks |
| Retry | Android has a bounded send wrapper (three-attempt budget), and separate streaming retry policies | Rust sends one explicit mutation RPC and does not retry it |

These differences are platform observations, not a reason to silently change an
iOS-matched request. Changing only X-Device-Platform or User-Agent would leave
compression, optional presence, deadlines, request policy and other metadata
inconsistent. A future explicit Android profile would need those choices
together, plus capture validation and legitimate authentication/device inputs.
See the [Android transport/security audit](android-transport-security-2026-11-06.md).

The logical gRPC keys from `nf5.C` are:
`user_id`, `X-Device-Id`, `X-Install-Id`, `X-App-Identifier`,
`X-App-Version`, `X-Build-Number`, `X-Os-Version`, `X-Os-Version-Code`,
`X-Device-Model`, `X-Device-Model-Code`, `X-Device-Manufacturer`,
`X-Device-Platform`, `Authorization` and `Accept-Language`.
Values come from current auth/device/build state; no real identifiers or
credentials are stored in this catalogue. HTTP/2 normalizes header name casing.

Compression was checked beyond string references. The DEX constructor for
`GrpcClient$Builder` only invokes Object's constructor: its long threshold is
zero, with no synthetic/default constructor assigning another value. `xv8`
does not invoke the setter. The unary request body constructs
`GrpcMessageSink(..., "gzip")`; the stream sink does too. Its DEX compares
encoded length to threshold and compresses when length is greater than or equal.
Zero-byte Subscribe protobuf therefore enters the compression branch and writes
gRPC compressed flag **1**. This is **expected static wire behavior**, pending
an Android capture; it is not a claim that the iOS frames were compressed.
Disassembly hashes are recorded in the JSON catalogue.

## All recovered protobuf contracts

Notation: `?` is optional scalar presence, `[]` repeated, `map` a map, and
`oneof:name` mutually exclusive content. Ordinary message fields have message
presence even without an explicit optional keyword. Exact original IDL spelling,
reserved tags and compiler options remain unavailable; names are normalized.
The four reconstructed schema files are [chat](../../packages/hinge/proto/chat/v1/chat.proto),
[message](../../packages/hinge/proto/chat/v1/message.proto), [presence](../../packages/hinge/proto/presence/v1/presence.proto)
and [realtime](../../packages/hinge/proto/realtime/v1/realtime.proto).

### chat.v1 messages

| Message | Fields (tag: name / type) |
| --- | --- |
| `MetadataList` | 1: values / string[] |
| `TextContent` | 1: text / string; 2: match_message / bool?; 3: message_origin / string?; 4: ays / bool? |
| `FileContent` | 1: url / string; 2: cdn_id / string; 3: duration / int32; 4: message_type / string; 5: waveform / int32[] |
| `Reaction` | 1: message_id / string; 2: type / Reaction.Type; 3: action / Reaction.Action; 4: emoji / string; 5: replaces_reaction / string? |
| `ReadReceiptContent` | 1: user_id / string; 2: read_until_timestamp / int64; 3: message_id / string? |
| `TypingIndicated` | 1: is_typing / bool |
| `UnsupportedContent` | 1: text / string?; 2: type_id / string; 3: min_app_version / string; 4: source_message_id / string |
| `Message` | 1: id / string; 2: conversation_id / string; 3: created_by / string; 4: created_at / int64; 5: updated_at / int64; 6: metadata / map<string, chat.v1.MetadataList>; 7: quoted_message_id / string?; 10: text / TextContent; oneof:content; 11: file / FileContent; oneof:content; 13: read_receipt / ReadReceiptContent; oneof:content; 14: reaction / Reaction; oneof:content; 15: typing_indicated / TypingIndicated; oneof:content; 16: unsupported / UnsupportedContent; oneof:content |
| `ListConversationsRequest` | 1: page_size / int32?; 2: cursor / string? |
| `ListConversationsResponse` | 1: conversations / Conversation[]; 2: next_cursor / string |
| `CreateConversationRequest` | 1: member_ids / string[]; 2: has_match_message / bool? |
| `CreateConversationResponse` | 1: conversation / Conversation |
| `Conversation` | 1: conversation_id / string; 2: member_ids / string[]; 3: last_message / Message; 4: read / bool; 5: is_frozen / bool?; 6: has_match_message / bool?; 7: last_activity / int64 |
| `ListMessagesRequest` | 1: conversation_id / string; 2: before_timestamp / int64?; 3: page_size / int32?; 4: subject_id / string; 5: message_id / string?; 6: ascending / bool |
| `ListMessagesResponse` | 1: messages / Message[]; 2: has_more / bool |
| `SendMessageRequest` | 1: conversation_id / string; 2: subject_id / string?; 3: dedup_id / string?; 4: quoted_message_id / string?; 5: text / TextContent; oneof:content; 6: file / FileContent; oneof:content; 7: reaction / Reaction; oneof:content; 8: read_receipt / ReadReceiptContent; oneof:content; 9: typing_indicated / TypingIndicated; oneof:content |
| `SendMessageResponse` | 1: message_id / string?; 2: created_at / int64? |
| `SendMessageError` | 1: error_id / string; 2: message_attempt_id / string? |
| `SubscribeRequest` | Empty |
| `SubscribeResponse` | 1: message / Message |

### presence.v1 messages

| Message | Fields (tag: name / type) |
| --- | --- |
| `ConnectRequest` | 1: user_id / string; 2: timestamp_ms / int64 |
| `ConnectResponse` | 1: message_id / string; 2: user_id / string; 3: timestamp_ms / int64 |

### realtime.v1 messages

| Message | Fields (tag: name / type) |
| --- | --- |
| `ChannelSpec` | 1: channel_id / string; 2: metadata / map<string, string> |
| `Subscribe` | 1: channel / ChannelSpec; 2: from_sequence_number / uint64?; 3: from_datetime_ns / uint64? |
| `Unsubscribe` | 1: channel / ChannelSpec |
| `OpenRequest` | 1: subscribe / Subscribe; oneof:command; 2: unsubscribe / Unsubscribe; oneof:command |
| `Envelope` | 1: channel_id / string; 2: sequence_number / uint64; 3: publish_time_ns / uint64; 4: payload / bytes; 5: payload_type / string; 6: more_in_batch / bool; 7: metadata / string |
| `Connected` | 1: channel_id / string; 2: sequence_number / uint64 |
| `SubscribeError` | 1: channel_id / string; 2: code / SubscribeError.Code |
| `OpenResponse` | 1: envelope / Envelope; oneof:event; 2: connected / Connected; oneof:event; 3: subscribe_error / SubscribeError; oneof:event |

### grpc.health.v1 messages

| Message | Fields (tag: name / type) |
| --- | --- |
| `HealthCheckRequest` | 1: service / string |
| `HealthCheckResponse` | 1: status / grpc.health.v1.HealthCheckResponse.ServingStatus |

### google.rpc and google.protobuf messages

| Message | Fields (tag: name / type) |
| --- | --- |
| `Status` | 1: code / int32; 2: message / string; 3: details / google.protobuf.Any[] |
| `Any` | 1: type_url / string; 2: value / bytes |

### Enums

| Enum | Values |
| --- | --- |
| `chat.v1.Reaction.Type` | REACTION_TYPE_UNSPECIFIED=0, REACTION_TYPE_HINGE_LIKE=1, REACTION_TYPE_EMOJI=2 |
| `chat.v1.Reaction.Action` | REACTION_ACTION_UNSPECIFIED=0, REACTION_ACTION_ADD=1, REACTION_ACTION_REMOVE=2 |
| `realtime.v1.SubscribeError.Code` | SUBSCRIBE_ERROR_CODE_UNSPECIFIED=0, SUBSCRIBE_ERROR_CODE_INTERNAL=1, SUBSCRIBE_ERROR_CODE_UNAUTHORIZED=2, SUBSCRIBE_ERROR_CODE_LIMIT_EXCEEDED=3 |
| `grpc.health.v1.HealthCheckResponse.ServingStatus` | UNKNOWN=0, SERVING=1, NOT_SERVING=2, SERVICE_UNKNOWN=3 |

Reaction type is tag **2** and action tag **3**. The iOS example 2/1 means
**emoji/add**. Replacements have their own optional tag 5. The current Rust
model retains raw enum integers, so an unknown received enum is inspectable.

No SendMessageError error_id enum was recovered: it remains an opaque string.
Health states describe service health, not user eligibility or message delivery.

## Send and receive behavior

`SendMessage` has five request alternatives. They are separate RPC bodies;
typing, read receipts and reactions are not text sends. The Android callers are:

| Alternative | Source behavior | Ack/application handling |
| --- | --- | --- |
| Text (tag 5) | Conversation ID, optional subject ID, stable dedup ID, optional quoted ID; shared TextContent (`sender`) | ID required; created_at may use clock fallback |
| File (tag 6) | Upload result URL, CDN ID, duration, literal message_type voicenote and waveform (`sender`, `cdn_voice_upload`) | Same send-ack handling; upload must have succeeded first |
| Reaction (tag 7) | Target ID, enum type/action, emoji (empty for Hinge-like), optional replaces_reaction (`reaction_sender`) | Frozen conversation rejected in app before network |
| Read (tag 8) | Current account ID and current clock; this Android caller omits message ID (`read_sender`) | No visible message creation required |
| Typing (tag 9) | is_typing bool; false serializes to an empty nested message with oneof presence (`typing_sender`) | Caller sends explicit typing state |

Received `Message` has six alternatives: text, file, read receipt, reaction,
typing, unsupported. A local typing state flow emits Started and, after a
five-second delay, Stopped unless collection is canceled (`typing_state_timeout`,
`typing_states`). This does not imply periodic protobuf presence heartbeats.
The domain mapper `qx.d0` converts text/file/unsupported to
displayable messages. Other event alternatives have separate processing, so a
missing display bubble does not imply an undecoded wire event. Quoted-message
ID is retained at Message tag 7, rather than reconstructed from message text.

The metadata value is a list of strings. Android's lookup helper `qx.T` chooses
the first element for a requested application key; that helper does not change
the repeated wire contract. Its message mapper looks up `dedup_id`,
`pendingHarmfulReview` and `dtbyImpressionV2`. The iOS trace additionally observed
`isMatchMessage`, `origin`, `attemptID`, `X-App-Version` and
`X-Device-Platform`. Rust preserves every list element and the full response
protobuf; it does not restrict metadata to this known key set.

Conversation IDs are server-returned opaque identifiers. A legacy-looking
Sendbird prefix does not select a Sendbird transport. CreateConversation sends
member IDs in self/peer order; Android accepts returned conversation/ID only
after checking they exist. The conversation list uses last_activity for bounds
and matches the other member against the local target set (`create_rpc`,
`conversations_rpc`, `message_mapper`).

## Rich gRPC errors

The native error path is concrete (`status_details`, `status_details_use`):

1. Wire exposes `grpc-status-details-bin` bytes through GrpcException.
2. `cw8.b` parses the outer google.rpc.Status and collects repeated Any messages
   at field 3, skipping other outer fields.
3. It iterates in order and returns the first Any whose **full exact type URL**
   equals `type.googleapis.com/chat.v1.SendMessageError`.
4. The matching bytes decode to opaque error_id and optional message_attempt_id.
5. Missing details, no recognized type or malformed decoding returns null;
   exceptions are caught. Wire's unpackOrNull does not use suffix matching
   (`any_type_url`).

The error ID does not itself prove an account restriction. HTTP 200 likewise
does not prove gRPC success: status trailers still determine the result. Android
has additional domain error classes (for malformed data, missing channels,
frozen channels, acknowledgments, rate limits and send/fetch failures); those
local classes are not automatically server protobuf variants.

The native retry classification recognizes gRPC UNAVAILABLE **14** and
DEADLINE_EXCEEDED **4**. The send wrapper consults a retry policy; stream retries
are separate. This audit does not enable retries in Rust. Rust now preserves
raw rich status/metadata independently of its strict SendMessageError unpack
helper, including when typed decoding fails.

## Chat Subscribe, presence and realtime lifecycle

**Chat Subscribe.** `u13.c` starts a Wire streaming call and `s13` collects
response messages. The startup callback sends exactly one empty SubscribeRequest,
then closes the request channel at `a4:795`. Responses continue through the
response channel. This establishes the Android client's one-request/half-close
behavior even though original service IDL streaming annotations are unavailable.
Cleanup cancels the call. The stream retries up to five failed attempts; at least
three seconds of healthy uptime resets attempt accounting. Backoff is built
from a one-second base, multiplier two and thirty-second cap. Once exhausted,
it waits for a foreground/network trigger; a separate one-minute unavailable
diagnostic timer is not a unary deadline (`subscribe_retry`, `subscribe_rpc`).

**Presence Connect.** Sends account user ID and clock timestamp once on stream
start (`presence_initial`). The response schema contains message ID, user ID and
timestamp. The inspected path does not establish repeated application-level
heartbeat messages or a request half-close. Call cancellation and reconnect
handling are visible (`presence_cleanup`); transport HTTP/2 ping every 25 seconds
is separate from a protobuf heartbeat. Do not invent a heartbeat request.

**Realtime Open.** This is now a concrete static RPC path, not only retained
schema names (`realtime_rpc`). The client can send multiple OpenRequest
subscribe/unsubscribe commands on one stream; ChannelSpec IDs are supplied
dynamically. It tracks subscribed IDs and last sequence per channel. Reconnect
resubscribes with the stored sequence. Connected and Envelope responses update
the sequence cursor; Envelope payload bytes and payload_type are emitted to
consumers (`realtime_subscribe`, `realtime_commands`, `realtime_events`).
The internal event projection drops publish_time_ns, more_in_batch and the
metadata constructor argument, but the raw wire schema contains them.

Only one decoder registration was located: **sdui_notification_v1**. It decodes
Envelope.payload as UTF-8 JSON SduiNotificationPayload. Unknown payload types
and malformed JSON are logged and skipped (`realtime_registry`,
`realtime_decoder`). Its located consumer is the SDUI notification/live-edit
feature; no registered chat payload type was found there. It must not replace
Chat Subscribe by assumption. The realtime lifecycle has login/foreground/
network-reconnect triggers and HNPRS rollout gating (`realtime_lifecycle`,
`realtime_gate`, `sdui_liveedit`).

**Health Watch.** Global request has empty service string, then request channel
close. Responses use four standard ServingStatus enum values. It may monitor
chat or presence transport separately and carries no chat messages.

## Adjacent HTTP requests and JSON contracts

These operations remain distinct from gRPC. Empty Unit acknowledgments do not
supply a new Message. The Hinge REST base and its interceptors are covered in
the [HTTP API inventory](android-http-api-2026-11-06.md).

| Method/path | Request shape | Response shape |
| --- | --- | --- |
| POST /flag/textreview | text:string, receiverId:string | hcmRunId:string, isHarmful:bool |
| POST /flag/textreview/endchat | same review request | same review response |
| GET /flag/config | no body | areYouSureTimeoutMs integer |
| POST /message/v2/harmfulreview | messageSenderID:string, messageID:string, action:string | muted:bool, muteValidForDays:int? |
| POST /message/v2/harmfulreview/unmute | no typed body | Unit |
| POST /message/voicenote/transcription | subjectID:string, cdnIDs:string[] | transcripts:AudioTranscript[] |
| POST /cdn/token | params:CdnParams | token, timestamp, key, expires |
| POST /cdn/v1/token/connection-asset-url | subjectId:string, cdnId:string | url:string |
| GET /notification/v1/settings/chats | no body | chatSettings:ChatSpecificNotificationForSubject[] |
| POST /notification/v1/settings/chat | senderId:string, enabled:bool | Unit |
| POST /rate/v1/match | MatchRatingRequest; end rating for Unmatch | RatingResponse |
| POST CDN video/upload | multipart voice upload described below | UploadResponse |

AudioTranscript requires `cdnID`; transcript, languageCode and failureReason are nullable.
Field casing matters: transcription uses `subjectID`/`cdnIDs`, whereas voice URL
uses `subjectId`/`cdnId`. The JSON catalogue lists retained serializer field names
for all related adapters, including SDUI payload/node alternatives.

AYS requests are UI/action dependent. The APK does not establish that every
ordinary text send must issue a text-review HTTP request first. The SDK should
not silently replay all moderation, settings, read or telemetry calls merely
because they occur somewhere in the app.

### Voice upload dependencies

The inspected flow requires an authenticated user and a prepared local audio
file before the send body is constructed:

1. Get server-issued CDN signature credentials through POST /cdn/token.
   CdnParams carries tags, raw_convert, transformation, eager/eager_async,
   phash, notification_url, type and folder. The voice factory selects
   raw_convert `google_speech` and type `authenticated` (`cdn_params`).
2. Upload through `https://api.prod.cdn.gcp.hingenexus.com/v1_1/hinge/video/upload`.
   Voice multipart parts are file, tags, api_key, signature, timestamp, type,
   folder, raw_convert, notification_url (`cdn_multipart`). The api_key and
   signature are runtime credentials from the server, not copied constants.
   The actual Retrofit base binding is confirmed in lf0.c, alongside the config
   display string. The CDN config has read/write/connect timeouts of 120 seconds.
3. Callback destinations are the first-party Cloudinary webhook host at
   `/cdn/voicenote` or `/cdn/voiceprompt` (`cdn_callbacks`). A callback URL
   sent as an upload parameter is not a separate app-originated POST.
4. Retain the upload response, convert to remote voice-note data, then send
   FileContent via SendMessage with message_type `voicenote` and waveform.
5. Authorized playback URL retrieval and transcription are separate REST calls,
   not an excuse to construct a URL from a CDN identifier.

The APK includes cached CDN credentials; exact refresh/expiry timing needs an
Android capture, because the simplified decompiled cache condition is not a
sufficient basis for reproducing expiry behavior. Media uploads and file sends
remain disabled in Rust pending end-to-end capture validation.

### Unmatch and retained legacy models

The Unmatch chain remains hb4 → pending End rating → MatchRatingRequest →
POST /rate/v1/match, with origin connection. The End enum serializes as
`end`. It is not a delete-conversation gRPC content variant. Separate
`connection/unmatchreporting/unmatches` and `.../remove` manage the past-match
reporting UI, and must not be substituted for Unmatch.

Retained HingeSendMessageRequest and nested MessageData/FileMetadata JSON
adapters describe the old REST payload. No active message/send or
message/authenticate path or defpackage caller was found in this build's
decompiled sources. A retained DTO is not enough evidence to restore removed
Sendbird/legacy REST functionality.

## SDK comparison and evidence still needed

The four implemented unary chat RPCs and current protobuf DTOs cover every
field in the original 23-RPC iOS capture. APK-derived types also expose variants
that the capture did not exercise. The confirmed rich gRPC diagnostics gap is now fixed:
`HingeError::Grpc` retains boxed `GrpcDiagnostics` with original detail bytes and
metadata. Its Debug output shows lengths/keys, and `send_message_error()` matches
the native exact-URL/first-match behavior while retaining malformed or unknown
original bytes for explicit inspection. No retry policy was added. Complete
stream support, presence, realtime subscriptions, media upload/send,
harmful-review UI workflows and Unmatch
remain separate implementation work; this audit documents their static
contracts without executing them.

For an Android profile, the next evidence should cover:

- A fresh Android chat call with full transport headers, gzip frame flag and
  grpc-timeout presence/absence.
- CreateConversation and text/reply/reaction/read/typing operations, including
  optional omissions and an actual rich gRPC refusal if it occurs naturally.
- Subscribe start/half-close, several message events, foreground/background,
  reconnect and account-change behavior.
- Presence Connect responses and whether a newer device/build sends periodic
  application payloads.
- Realtime rollout/channel registration and an SDUI event, if the feature is
  available; do not fabricate a channel name.
- Voice credential acquisition, upload response, FileContent send, URL retrieval
  and transcription, plus a voluntarily recorded Unmatch if that is desired.

Capture consent and operation intent stay with the user. No destructive or
outbound chat action is required merely to complete static documentation.

## Source reference index

References below resolve against the private JADX source root recorded in
`.local/apk-work-path`. The JSON catalogue stores full SHA-256 digests. A source
line is provenance for the finding, not an instruction to execute that code.

| Reference | Decompiled source location |
| --- | --- |
| `binding` | `defpackage/b7o.java:126` |
| `grpc_client` | `defpackage/xv8.java:14` |
| `port_interceptor` | `defpackage/wv8.java:21` |
| `port_default` | `defpackage/or4.java:852` |
| `port_flag` | `defpackage/gr.java:198` |
| `port_flag_id` | `defpackage/gw8.java:15` |
| `metadata` | `defpackage/nf5.java:542` |
| `conversations_rpc` | `defpackage/k13.java:24` |
| `messages_rpc` | `defpackage/k13.java:17` |
| `create_rpc` | `defpackage/n79.java:206` |
| `send_rpc` | `defpackage/u13.java:132` |
| `subscribe_rpc` | `defpackage/u13.java:97` |
| `subscribe_request` | `defpackage/a4.java:802` |
| `subscribe_half_close` | `defpackage/a4.java:795` |
| `subscribe_receive` | `defpackage/s13.java:604` |
| `subscribe_retry` | `co/hinge/chatstreaming/a.java:88` |
| `presence_rpc` | `defpackage/wxe.java:86` |
| `presence_initial` | `defpackage/h9.java:77` |
| `presence_receive` | `defpackage/vx.java:768` |
| `presence_cleanup` | `defpackage/ag1.java:229` |
| `realtime_rpc` | `defpackage/q5g.java:106` |
| `realtime_binding` | `defpackage/tfc.java:381` |
| `realtime_subscribe` | `defpackage/t5g.java:52` |
| `realtime_commands` | `defpackage/qpc.java:349` |
| `realtime_events` | `defpackage/t5e.java:149` |
| `realtime_start` | `defpackage/p5g.java:79` |
| `realtime_registry` | `defpackage/h8h.java:19` |
| `realtime_decoder` | `defpackage/dc0.java:842` |
| `realtime_lifecycle` | `defpackage/h6g.java:14` |
| `realtime_gate` | `defpackage/n6g.java:15` |
| `sdui_liveedit` | `defpackage/j7h.java:18` |
| `health_rpc` | `defpackage/c29.java:42` |
| `health_request` | `defpackage/tb.java:473` |
| `sender` | `defpackage/rih.java:182` |
| `sender_retry` | `defpackage/rih.java:26` |
| `read_sender` | `defpackage/n79.java:250` |
| `typing_sender` | `defpackage/e89.java:46` |
| `reaction_sender` | `defpackage/u79.java:201` |
| `message_mapper` | `defpackage/qx.java:1019` |
| `metadata_first_value` | `defpackage/qx.java:410` |
| `status_details` | `defpackage/cw8.java:33` |
| `status_details_use` | `defpackage/v9c.java:170` |
| `any_type_url` | `com/squareup/wire/AnyMessage.java:146` |
| `grpc_framing` | `com/squareup/wire/internal/GrpcMessageSink.java:57` |
| `grpc_builder` | `com/squareup/wire/GrpcClient.java:33` |
| `grpc_headers` | `com/squareup/wire/GrpcClient.java:202` |
| `unary_timeout` | `com/squareup/wire/internal/RealGrpcCall.java:46` |
| `grpc_stream_encoder` | `com/squareup/wire/internal/GrpcKt.java:174` |
| `okhttp_ua` | `okhttp3/internal/http/BridgeInterceptor.java:54` |
| `rest_chat` | `defpackage/jbh.java:155` |
| `rest_review` | `defpackage/ug0.java:12` |
| `cdn_signature` | `defpackage/jbh.java:284` |
| `cdn_params` | `defpackage/f00.java:2129` |
| `cdn_voice_token` | `defpackage/fil.java:306` |
| `cdn_voice_upload` | `defpackage/fil.java:1337` |
| `cdn_multipart` | `defpackage/lo2.java:169` |
| `cdn_upload_api` | `defpackage/eo2.java:11` |
| `cdn_origin` | `defpackage/fo2.java:49` |
| `cdn_callbacks` | `defpackage/ptd.java:15` |
| `voice_url` | `defpackage/fil.java:573` |
| `unmatch_pending` | `defpackage/hb4.java:724` |
| `unmatch_serializer` | `co/hinge/domain/MatchRatingRequestJsonAdapter.java:333` |
| `unmatch_rpc` | `defpackage/jbh.java:100` |
| `cdn_binding` | `defpackage/lf0.java:28` |
| `typing_state_timeout` | `defpackage/c89.java:50` |
| `typing_states` | `defpackage/hnk.java:12` |
| `retry_classification` | `defpackage/rof.java:108` |
