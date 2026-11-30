# Android 10.11.0 chat schema inspection — 6 November 2026

The APK inspection was necessary: the iOS capture covered only a subset of
message variants and fields. Compiled Android Wire adapters confirm the four
captured RPC contracts and expose pagination, content, reaction, and subscription
definitions. They also prove that the initial single-string metadata model was
incomplete and the inferred reaction field names were wrong.

The [later IPA chat audit](ipa-chat-contracts-2026-11-07.md) establishes
Subscribe as server streaming and Presence Connect as bidirectional streaming.
The reconstructed services now include those signatures. The Android-only
cardinality uncertainty below describes the original extraction checkpoint;
no live stream client is implemented.

## Artifact and method

- Supplied APKM: `co.hinge.app`, version **10.11.0**, version code **168201321**.
  The binary manifest agrees with APKM metadata.
- APKM SHA-256: `a346d8b546a999678414ffc84123cc9478ed310242a7d803f8d0daf4fdd804dd`.
- Base APK SHA-256:
  `e24c8ff789ef470abba8149539a54f731427049ab5accf6b99c2c1f317995d44`.
- Four embedded APKs inventoried. Only base contains DEX; density/arm64 splits
  contain resources/native libraries. None contains original chat/presence/
  realtime `.proto` files or a corresponding descriptor set.
- Base and arm64 APK signature verification succeeded with the same signer
  certificate SHA-256:
  `3c9e975e34b99eaab1e6ce0955bdb7f5499e36cbba56619c1eeed196c5635e5f`.
  This establishes internal signature validity and matching signers, not an
  independently verified official-release identity.
- JADX **1.5.5**, simple decompilation with method inlining and constant
  replacement disabled. Whole-app decompilation reported 43 errors and exited 3; relevant generated message/enum/adapter files have no
  `JADX ERROR`. Unrelated application/SDK decompilation is not claimed complete.
- Checked Wire forward encoders against decoders, constructors/nullability,
  retained field labels, enum constants, type URLs, and proto source paths.
  DEX constants independently locate the relevant classes.
- The APK was never installed or executed. No account credentials were taken
  from it, and no request was sent to Hinge.

See [machine-readable provenance](captures/android-2026-11-06.chat-schema.json)
for split hashes, class mappings, and decompiled-source hashes. APKs and
decompiler output stay in private local analysis storage.

## Recovered definitions

Thirty protobuf messages, plus reaction and subscription-error enums, are
reconstructed in these files:

| Definition file | Coverage |
| --- | --- |
| [chat/v1/message.proto](../../packages/hinge/proto/chat/v1/message.proto) | Message, metadata lists, text/file/reaction/read/typing/unsupported content |
| [chat/v1/chat.proto](../../packages/hinge/proto/chat/v1/chat.proto) | Four unary RPCs, conversations, requests/responses, send error, Subscribe payloads |
| [presence/v1/presence.proto](../../packages/hinge/proto/presence/v1/presence.proto) | Connect request/response |
| [realtime/v1/realtime.proto](../../packages/hinge/proto/realtime/v1/realtime.proto) | Channel specifications, subscribe/unsubscribe, envelopes, connected/errors |

These are **reconstructions, not extracted original IDL**. Field spelling is
normalized for readability. Field numbers, scalar/message types, repeated/map
shape, optional presence, and oneof membership come from generated code.
Original compiler options, comments, reserved fields, and exact identifiers
cannot be recovered this way. At the original Android-only checkpoint, Chat Subscribe request-stream cardinality
was left unspecified rather than guessing the original IDL. The later IPA audit
establishes the service signature now recorded in the reconstructed schema. The expanded audit confirms
Realtime Open is bidirectional from repeated Subscribe/Unsubscribe writes.

## Confirmed client corrections

| Prior limitation | Binary evidence | Correction |
| --- | --- | --- |
| One string per metadata key; a second value would overwrite the first | `qac`/`pac`: repeated string tag 1; `g5c`/`z0b`: map value adapter | Preserve every value in MetadataList.values |
| Reaction tag 2 called action, tag 3 called kind | `s2g`/`n2g`; enums `r2g`/`p2g` | Tag 2 is type: unspecified 0, Hinge-like 1, emoji 2. Tag 3 is action: unspecified 0, add 1, remove 2 |
| Only text/reaction receive cases modeled | `i5c`/`g5c` tags 10/11/13/14/15/16 | Decode text, file, read receipt, reaction, typing, unsupported content |
| Received text omitted fields already included in sends | Both use `zqj`/`yqj` | Share TextContent; retain match_message 2, optional message_origin 3, optional ays 4 |
| Reply target retained only on send | `g5c` message tag 7 | Preserve received quoted_message_id |
| Conversation states were anonymous integers | `aa4`/`y94` | Read bool 4, optional is_frozen bool 5, optional has_match_message bool 6, last_activity int64 7 |
| Creation option was anonymous integer | `fj4`/`ej4` | Optional has_match_message bool 2; retain iOS explicit false |
| Conversation pagination absent | `gva`/`fva`, `iva`/`hva` | Optional int32 page_size 1/cursor 2; response next_cursor 2 |
| History anchors and pagination partly unknown | `jwa`/`iwa`, `lwa`/`kwa` | Optional before_timestamp 2/page_size 3, subject_id 4, optional message_id 5, ascending 6; response has_more 2 |
| Optional IDs modeled as always-present strings | `mih`/`lih`, `oih`/`nih`, `y3g`/`x3g` | Preserve optional subject/ack/read message IDs and explicit empty versus absent strings |
| Other content and errors unavailable | `oh7`/`nh7`, `luk`/`kuk`, `kih`/`jih` | File/waveform, unsupported fallback, standalone SendMessageError |

The captured reaction `tag 2 = 2, tag 3 = 1` means **emoji/add**. Previously
the bytes were correct; the names and interpretation were not. `ays` is the
recovered name; its full server semantics are not inferred.

Rust models and facade callers use the confirmed names/types without
compatibility aliases. File content is decoded and represented; file sends
fail locally until the upload/send workflow is captured. No implicit upload,
request sequence, or retry is introduced.

## Receive transport and presence

`u13.c` creates a Wire `GrpcStreamingCall` for
`/chat.v1.ChatService/Subscribe`, with `e3j` requests and `g3j` responses.
The coroutine `a4` sends an empty request once; `f3j` decodes response tag 1
as the complete chat Message. This is static evidence of a receive contract,
beyond the earlier capture's health Watch.

`wxe` similarly opens `/presence.v1.PresenceService/Connect`, using
`nv3`/`pv3`. Realtime envelope/channel definitions are also present. The [expanded chat audit](android-chat-contracts-2026-11-06.md)
traces the concrete /realtime.v1.RealtimeService/Open path and its bidirectional
Subscribe/Unsubscribe commands. Static usage does not establish live server
availability, iOS rollout, or the appropriate iOS reconnect policy.
Original request-stream cardinality cannot be read from Wire's shared
streaming-call wrapper alone.

**The SDK does not open new streams.** Subscribe payload models are available;
live Subscribe/Connect behavior and iOS usage still require capture. Android
metadata includes model/manufacturer/app-identifier/language fields. These
Android headers are not copied into the capture-matched iOS transport.

## Unmatch evidence

The Android implementation supplies this static chain:

1. `hb4` creates a pending rating with `PendingRating$Rating.End`, origin
   `connection`.
2. The ratings dispatcher uses `mbb.V` to build `MatchRatingRequest`.
3. `gwe` invokes `jbh.D`, annotated `rate/v1/match`. `dlh` confirms the
   obfuscated annotation denotes HTTP POST.
4. The rating enum JSON annotation serializes End as `end`.
5. The JSON adapter writes ratingId, subjectId, sessionId, rating, origin,
   hasPairing, content, created, data, initiatedWith, secondChanceEligible.
   Nullable/default handling depends on the actual request.

This points to **POST /rate/v1/match** for Unmatch. The separate
`connection/unmatchreporting/remove` removes a past match from the reporting
UI and must not be substituted.

This is static Android evidence, not a captured iOS Unmatch transaction.
No destructive request was replayed and no Unmatch helper was added.

## Validation and remaining limits

The reconstructed files compile as protobuf schemas. Cross-runtime checks
compare generated Python protobuf messages with Rust DTOs and the original
23-RPC capture. Twenty Rust message models (72 wire fields) also match the
reconstructed descriptors. Regressions cover repeated metadata, quoted/text fields,
pagination, all recovered receive variants, and corrected reaction encoding.
Existing HTTP/2 tests check unchanged captured requests and metadata, connection
reuse, and no extra requests.

The focused-schema checkpoint passed **72 Rust tests**, **11 generator tests**, Clippy with warnings
denied, formatting, and generated-schema consistency. All 23 original request
bodies remain byte-identical; generated Python and Rust agree on every observed
response field. No SDK request to Hinge was made.

See the [expanded audit](android-api-audit-2026-11-06.md) for current validation
and additional known HTTP/RPC contracts.

Static definitions do not establish recipient delivery, account status,
undocumented server limits, media uploads, timestamp boundary/tie behavior, or
native live acceptance. Full raw response protobuf remains available for
future unknown fields.
