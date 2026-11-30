# IPA chat contracts and Rust implementation status

**The four existing Rust chat RPCs agree with the retained iOS protobuf
contracts. Seven additional RPCs are documented but have no Rust transport
implementation.** Voice/file sending, live receiving, presence, realtime,
native stream lifecycle and the adjacent HTTP workflows remain incomplete.

This report inspects the supplied **iOS 10.6.0 / 11691** IPA offline. It is older
than the Android 10.11.0 evidence and captured iOS 10.11.0 chat. The main binary
has cryptid 0; no application code was executed and no Hinge request was sent.
The supplied IPA's local signature verification fails; these findings describe
this artifact and do not certify an untouched official distribution.

The [main status document](ipa-api-audit-2026-11-07.md) is the implementation
summary. The [machine-readable contracts](captures/ios-ipa-2026-11-07.chat-contracts.json)
contain exact offsets, native field spellings, Swift storage types, method
descriptors and Android comparisons. Earlier [captured chat](native-chat-2026-11-06.md)
and [Android contracts](android-chat-contracts-2026-11-06.md) remain separate evidence.

## Implemented versus remaining

| Capability | Rust now | Evidence and remaining work |
| --- | --- | --- |
| List/create conversations, message history | Implemented typed unary calls | Native path, field-number, type and optional-presence evidence corroborates the current models. Pagination edge semantics still need targeted traffic. |
| Text and reply, reactions, typing, read receipt | Implemented through SendMessage | Five outbound oneof variants are retained; reply uses optional quoted-message ID. Actions are explicit. No automatic typing, receipt or conversation creation is added. |
| Received message representation | Implemented decode models | All six native inbound variants are represented. Actual continuous delivery requires Subscribe, which is missing. |
| Rich failures | Raw status/details/metadata retained; typed SendMessageError helper | The IPA contains Google RPC status/detail models and a native harmful-content error case. Other Google detail messages do not have typed Rust helpers. |
| Chat Subscribe | Message models exist; transport missing | IPA establishes a **server-streaming** RPC with one SubscribeRequest and a stream of SubscribeResponse. |
| Presence Connect | Reconstructed definitions only | IPA establishes a **bidirectional** RPC. Heartbeat cadence, foreground/background behavior and cancellation need traffic. |
| Realtime Open | Reconstructed definitions only | Bidirectional subscribe/unsubscribe and envelope/connected/error variants. Cursor replay and native reconnect behavior are not implemented. |
| Realtime Publish, health Check/List/Watch | No transport implementation | Retained generated clients. Publish and health Check/List extend the eight paths documented from Android. Retention does not prove app-level use. |
| Chat files/voice notes | File payload decode exists; sending rejected locally | CDN authorization/upload/transfer/commit and native media processing are not implemented. File protobuf fields alone do not complete uploading. |
| Unmatch and chat moderation/settings | No complete typed workflow | HTTP endpoint evidence exists; no identifiable Unmatch transaction occurs in the supplied iOS capture. |

Rust retains complete response protobuf bytes separately from typed messages.
Swift's generated messages also have unknown-field storage; Rust prost models
discard unknown fields when decoded/re-encoded. The retained raw bytes prevent
loss during inspection, but a typed re-encode is not an unknown-field-preserving
native round trip.

## All retained RPC paths

All use gRPC HTTP POST. Service origin, port, credentials, metadata and call
options are separate from the path. The table does not make these calls startup
requirements. Capture counts refer to the earlier iOS capture, not IPA execution.

| Service / RPC | Request → response | Native cardinality | Rust transport | Earlier iOS calls |
| --- | --- | --- | --- | ---: |
| chat.v1.ChatService/ListConversations | ListConversationsRequest → ListConversationsResponse | Unary | Implemented | 1 |
| chat.v1.ChatService/CreateConversation | CreateConversationRequest → CreateConversationResponse | Unary | Implemented | 1 |
| chat.v1.ChatService/ListMessages | ListMessagesRequest → ListMessagesResponse | Unary | Implemented | 8 |
| chat.v1.ChatService/SendMessage | SendMessageRequest → SendMessageResponse | Unary | Implemented | 13 |
| chat.v1.ChatService/Subscribe | SubscribeRequest → SubscribeResponse | Server streaming | Missing | 0 |
| presence.v1.PresenceService/Connect | ConnectRequest → ConnectResponse | Bidirectional streaming | Missing | 0 |
| realtime.v1.RealtimeService/Open | OpenRequest → OpenResponse | Bidirectional streaming | Missing | 0 |
| realtime.v1.RealtimeService/Publish | PublishRequest → PublishResponse | Unary | Missing | 0 |
| grpc.health.v1.Health/Check | HealthCheckRequest → HealthCheckResponse | Unary | Missing | 0 |
| grpc.health.v1.Health/List | HealthListRequest → HealthListResponse | Unary | Missing | 0 |
| grpc.health.v1.Health/Watch | HealthCheckRequest → HealthCheckResponse | Server streaming | Missing | 1 |

For example, the first full path is
`/chat.v1.ChatService/ListConversations`. These are **11 retained method
descriptors**, not 11 independently observed production operations.

Cardinality has two independent sources. The generated GRPCMethodDescriptor
getters store the native call-type tag, with each store address recorded in
JSON. The actual wrapper storage independently identifies
ServerStreamingCall<SubscribeRequest, SubscribeResponse> at reflection record
**42127556**, BidirectionalStreamingCall<ConnectRequest, ConnectResponse> at
**42128920**, and BidirectionalStreamingCall<OpenRequest, OpenResponse> at
**42129684**. Their symbolic type references contain no substitution-sensitive
AA/AB/AC rendering shortcut. Thus Subscribe and Connect cardinality is stronger
evidence than the earlier Android streaming-wrapper inference alone.

## Chat request and response fields

Numbers below are exact retained SwiftProtobuf name-map entries. Names are
normalized for readability; for example, native conversation_i_d and member_i_ds
correspond to conversation_id and member_ids. Original spellings and offsets
remain in JSON. `?` marks optional storage/presence; `[]` repeated; message
references can be absent. Wire encoding details such as packed versus unpacked
arrays come from the linked Android adapter evidence and earlier captures,
not solely from a Swift Int32 storage type.

| Message | Fields by tag |
| --- | --- |
| ListConversationsRequest | 1 page_size:int32?; 2 cursor:string? |
| ListConversationsResponse | 1 conversations:Conversation[]; 2 next_cursor:string |
| CreateConversationRequest | 1 member_ids:string[]; 2 has_match_message:bool? |
| CreateConversationResponse | 1 conversation:Conversation |
| Conversation | 1 conversation_id:string; 2 member_ids:string[]; 3 last_message:Message; 4 read:bool; 5 is_frozen:bool?; 6 has_match_message:bool?; 7 last_activity:int64 |
| ListMessagesRequest | 1 conversation_id:string; 2 before_timestamp:int64?; 3 page_size:int32?; 4 subject_id:string; 5 message_id:string?; 6 ascending:bool |
| ListMessagesResponse | 1 messages:Message[]; 2 has_more:bool |
| SendMessageRequest | 1 conversation_id:string; 2 subject_id:string?; 3 dedup_id:string?; 4 quoted_message_id:string?; oneof: **5 text, 6 file, 7 reaction, 8 read_receipt, 9 typing_indicated** |
| SendMessageResponse | 1 message_id:string?; 2 created_at:int64? |
| SendMessageError | 1 error_id:string; 2 message_attempt_id:string? |
| SubscribeRequest | Empty application message; unknown-field storage only |
| SubscribeResponse | 1 message:Message |
| MetadataList | 1 values:string[] |
| Message | 1 id:string; 2 conversation_id:string; 3 created_by:string; 4 created_at:int64; 5 updated_at:int64; 6 metadata:map<string,MetadataList>; 7 quoted_message_id:string?; oneof: **10 text, 11 file, 13 read_receipt, 14 reaction, 15 typing_indicated, 16 unsupported** |
| TextContent | 1 text:string; 2 match_message:bool?; 3 message_origin:string?; 4 ays:bool? |
| FileContent | 1 url:string; 2 cdn_id:string; 3 duration:int32; 4 message_type:string; 5 waveform:int32[] |
| Reaction | 1 message_id:string; 2 type:ReactionType; 3 action:ReactionAction; 4 emoji:string; 5 replaces_reaction:string? |
| ReadReceiptContent | 1 user_id:string; 2 read_until_timestamp:int64; 3 message_id:string? |
| TypingIndicated | 1 is_typing:bool |
| UnsupportedContent | 1 text:string?; 2 type_id:string; 3 min_app_version:string; 4 source_message_id:string |

Outbound and inbound content tags are different. Treating inbound tag 12 as a
known type would be unsupported; no tag 12 entry exists in this Message map.
Metadata values are lists, not a single scalar. The exact meaning of ays and
all time/unit, pagination-boundary and file-duration semantics are not inferred
from names. Existing captured iOS defaults remain the basis for Rust sends.

## Presence, realtime and health fields

| Message | Fields by tag |
| --- | --- |
| presence.v1.ConnectRequest | 1 user_id:string; 2 timestamp_ms:int64 |
| presence.v1.ConnectResponse | 1 message_id:string; 2 user_id:string; 3 timestamp_ms:int64 |
| realtime.v1.ChannelSpec | 1 channel_id:string; 2 metadata:map<string,string> |
| realtime.v1.Subscribe | 1 channel:ChannelSpec; 2 from_sequence_number:uint64?; 3 from_datetime_ns:uint64? |
| realtime.v1.Unsubscribe | 1 channel:ChannelSpec |
| realtime.v1.OpenRequest | oneof: 1 subscribe:Subscribe; 2 unsubscribe:Unsubscribe |
| realtime.v1.OpenResponse | oneof: 1 envelope:Envelope; 2 connected:Connected; 3 subscribe_error:SubscribeError |
| realtime.v1.Connected | 1 channel_id:string; 2 sequence_number:uint64 |
| realtime.v1.SubscribeError | 1 channel_id:string; 2 code:SubscribeErrorCode |
| realtime.v1.Envelope | 1 channel_id:string; 2 sequence_number:uint64; 3 publish_time_ns:uint64; 4 payload:bytes; 5 payload_type:string; 6 more_in_batch:bool; 7 metadata:string |
| realtime.v1.PublishRequest | 1 channel:ChannelSpec; 2 payload:bytes; 3 payload_type:string |
| realtime.v1.PublishResponse | 1 message_id:string; 2 sequence_number:uint64; 3 publish_time_ns:uint64 |
| grpc.health.v1.HealthCheckRequest | 1 service:string |
| grpc.health.v1.HealthCheckResponse | 1 status:ServingStatus |
| grpc.health.v1.HealthListRequest | Empty application message; unknown-field storage only |
| grpc.health.v1.HealthListResponse | 1 statuses:map<string,HealthCheckResponse> |

| Enum | Retained numeric values |
| --- | --- |
| ReactionType | 0 UNSPECIFIED; 1 HINGE_LIKE; 2 EMOJI |
| ReactionAction | 0 UNSPECIFIED; 1 ADD; 2 REMOVE |
| SubscribeErrorCode | 0 UNSPECIFIED; 1 INTERNAL; 2 UNAUTHORIZED; 3 LIMIT_EXCEEDED |
| ServingStatus | 0 UNKNOWN; 1 SERVING; 2 NOT_SERVING; 3 SERVICE_UNKNOWN |

Swift generated enums also retain an UNRECOGNIZED(Int) case. The numeric maps
above match all four corresponding Android enums. An envelope's payload_type
does not itself establish its payload schema; binary versus JSON decoding and
payload registries must be validated per type. Publish's retained declaration
does not establish that iOS app code publishes any particular payload.

## Error detail contracts

The IPA retains **15 Google RPC message types** in HingeClientServices in addition
to the chat error. They are catalogued rather than treated as observed failures.
Any and Duration are referenced from SwiftProtobuf's well-known types.

| google.rpc message | Fields by tag |
| --- | --- |
| Status | 1 code:int32; 2 message:string; 3 details:Any[] |
| ErrorInfo | 1 reason:string; 2 domain:string; 3 metadata:map<string,string> |
| RetryInfo | 1 retry_delay:Duration |
| DebugInfo | 1 stack_entries:string[]; 2 detail:string |
| QuotaFailure | 1 violations:Violation[] |
| QuotaFailure.Violation | 1 subject:string; 2 description:string |
| PreconditionFailure | 1 violations:Violation[] |
| PreconditionFailure.Violation | 1 type:string; 2 subject:string; 3 description:string |
| BadRequest | 1 field_violations:FieldViolation[] |
| BadRequest.FieldViolation | 1 field:string; 2 description:string |
| RequestInfo | 1 request_id:string; 2 serving_data:string |
| ResourceInfo | 1 resource_type:string; 2 resource_name:string; 3 owner:string; 4 description:string |
| Help | 1 links:Link[] |
| Help.Link | 1 description:string; 2 url:string |
| LocalizedMessage | 1 locale:string; 2 message:string |

Rust already preserves raw gRPC error details and metadata and unpacks
SendMessageError using the exact Android-confirmed Any URL. This report does
not infer iOS Any URL acceptance rules, retry policy or all business error IDs
from a retained message declaration. Native GRPCUnaryRetryPolicy and streaming
observer types exist, but their presence does not justify adding automatic
mutation retries to Rust.

## Adjacent HTTP and the retained Sendbird branch

The [HTTP inventory](ipa-http-api-2026-11-07.md) associates retained endpoint
types and method capabilities with the following chat/media families. These
are documented capabilities, not complete body/response parity or captured
transactions. None currently has a complete typed Rust workflow.

| HTTP family | IPA evidence |
| --- | --- |
| POST /message/authenticate; POST /message/send | ChatAuthEndpoint and ChatMessageEndpoint; retained older HTTP/Sendbird-related surface |
| POST /message/harmfulreview; POST /message/v2/harmfulreview; POST /message/v2/harmfulreview/unmute | Separate moderation endpoint types |
| POST and PUT /message/voicenote/transcription | Both retained method conformances on ChatVoiceNoteTranscribeEndpoint; operation selection requires call/body evidence |
| POST /cdn/token; POST /cdn/v1/token/connection-asset-url | Separate CDN/token endpoint types |
| GET /notification/v1/settings/chats; POST /notification/v1/settings/chat | Plural settings read and singular settings update are distinct |
| GET and POST /consent/user/message | Read/write message-consent capability |
| POST /rate/v1/match; POST /flag/textreview/endchat | Rating/end-chat families; Android separately establishes an Unmatch end-rating call chain |
| POST /connection/unmatchreporting/remove | Removing an old unmatched/reporting entry; do not reinterpret this as the act of unmatching |
| /connection/unmatchreporting/unmatches | Retained route getter and ConnectionsUnmatchedEndpoint type; this extraction does not establish a method-specific conformance/binding |

SendbirdChatSDK **4.39.10** and SendbirdAuthSDK **1.2.0** are bundled. Native
ChatRelayService, ChatCore.ChatManager, GRPCModule.ChatService and generated
HingeClientServices clients are also retained. The IXN_Chat_Relay_Phase_1
experiment name and control/test enum are present. This establishes coexisting
implementation families, not the selected treatment for any account. The newer
capture positively identifies native gRPC; bundling Sendbird is no reason to
restore the removed Rust implementation or inject /message/authenticate calls.

## Evidence, validation and remaining limits

The extraction follows each SwiftProtobuf._ProtoNameProviding conformance to
its witness getter, static initializer and retained name-map array. It recovers
**53 populated maps / 152 numeric entries**, plus two empty requests, across
**51 messages and four enums**. All 11 paths have method descriptor stores.
The 33 messages shared with the Android catalogue agree on field-number sets
and normalized field names; all four shared enum name/value maps agree. Every
message-map field also joins to a retained Swift storage/oneof field.

The generic Swift extractor resolves local and externally bound symbolic
contexts through Mach-O chained fixups. Composite mangling substitutions can
still make rendered generic/tuple types approximate; raw typeref bytes and a
substitution-sensitive marker are retained. Storage properties are not Codable
schemas, and a Swift integer type alone is not a protobuf wire-encoding proof.
Original .proto source files were not recovered.

The parser follows Swift's documented distinction between ordinary mangled
text and embedded symbolic references, including their embedded null bytes;
field records describe stored properties or enum cases rather than wire keys.
See the primary [Swift mangling ABI](https://github.com/swiftlang/swift/blob/main/docs/ABI/Mangling.rst#symbolic-references)
and [reflection record definitions](https://github.com/swiftlang/swift/blob/main/include/swift/RemoteInspection/Records.h).

Run the parser checks with:

    rtk proxy python3 research/hinge/tools/extract_ios_swift.py --self-test
    rtk proxy python3 research/hinge/tools/extract_ios_chat.py --self-test

To reproduce full extraction, pass the private main executable and an output
path to extract_ios_swift.py; pass that executable, --reflection JSON and
--output JSON to extract_ios_chat.py. No account, network access to Hinge or
application execution is required. Evidence includes the executable hash and
the hashes of comparison sources.

Not established by this audit: production acceptance/rollout, each native call's
complete timing/header/framing/retry policy, complete payload registries, stream
heartbeat/reconnect/backfill behavior, upload/multipart transactions, current
Unmatch request bytes, or TLS/HTTP2 fingerprint equivalence. Rust's captured
iOS three-second unary deadline, uncompressed sends and Swift user agent were
not replaced by Android gzip behavior or assumptions from this older IPA.
