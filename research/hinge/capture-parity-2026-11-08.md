# Captured contracts and core-flow verification — 8 November 2026

The useful core flows are aligned with the retained native traffic and pass offline
flow tests: discovery and selected profiles, sparse profile/preferences edits,
Likes/skips, conversations/history, text/replies/reactions and incoming events.
This audit found and fixed payload and enum errors; it does not claim all native
features are implemented or that a Rust session has been accepted by production.
No Hinge request, message, Like, purchase or replay was made by the audit tooling.

## Evidence and coverage

Seven frozen inputs combine the three original 6 November HARs, both proxy
recordings and two dashboard exports. The later export includes incoming peer
messages. Deduplication uses host, method, full path and microsecond start time;
completed responses and longer retained stream bodies take precedence. The
request-start interval is **5 November 22:39:17.790 through 7 November
21:13:34.273 UTC** (6 November 04:09 through 8 November 02:43 IST).

| Check | Result |
| --- | --- |
| Distinct first-party requests | 3,835 across 94 host/method/normalized-path operations |
| Inputs read | Seven; no file-read errors |
| Existing SDK helper operations observed | 34; remaining 60 are inventoried separately |
| Rust model/frame/outgoing-payload checks | 1,397 instances; no failures after fixes |
| Actual SDK outgoing JSON compared on loopback | 208 captured operations; no mismatches |
| Independent protobuf decoding | 999 complete frames; no unknown nested tags or decode errors |
| Rust decode/re-encode checked with independent protobuf descriptors | 665 chat frames; no semantic differences |
| Excluded from native parity checks | Two UI request replays |

Checks overlap; their totals are not counts of unique successful transactions.
The [complete inventory](captures/native-2026-11-08.capture-inventory.json) records
all operations, statuses, header names, JSON field paths/types, frame counts and
source SHA-256 hashes. The [Rust checks](captures/native-2026-11-08.rust-parity.json),
[protobuf checks](captures/native-2026-11-08.protobuf-parity.json) and
[native enum evidence](captures/native-2026-11-08.enum-evidence.json) retain the
details without credentials, personal fields, message text or media URLs.

Raw captures and the audit harness remain private under the existing
`hinge-rs-capture/2026-11-06/audit-2026-11-08` directory. JSON parsing alone was
insufficient: the outgoing-payload checks found losses that deserialization did
not expose.

## Corrections

- Preserve `dateIdea` in both self and public content. Its current JSON remains
  readable without inventing a date-idea editing workflow.
- Preserve selected photo `promptId` and `caption`; seven captured Likes exposed
  these losses in the old convenience input.
- Support the observed video Like body, including video prompt/verification
  metadata and the thumbnail as the accompanying `photo`. One selected video
  produces one rating request. Missing video/thumbnail URLs and conflicting
  selections fail locally.
- Preserve prompt-context endorsements. Self-content is reused when already
  fetched, otherwise fetched once on a cold prompt context. The native projection
  omits transcription metadata and supplies full-image bounds when absent.
  Content changes invalidate that input/catalog without refetching profile or
  preferences. Ten prompt requests had unchanged, complete preceding input
  snapshots and now match exactly. Seven others lack an unchanged input snapshot;
  their outgoing values cannot be independently reconstructed from this corpus.
- Correct enum helpers and rendered profile labels as detailed below. Unknown
  read IDs remain numeric instead of acquiring an invented meaning.

## Enum meanings

Android 10.11.0 and 10.12.0 independently agree on the checked integer-to-label
branches and compiled string resources. The evidence includes source hashes,
resource names and the full available static catalogs. Current captured iOS
configuration supplies enabled IDs; it is an availability list, not an independent
proof of every human-readable label. The supplied IPA's existing provenance limits
still apply; this pass does not claim recovery of every Swift raw-value initializer.

| Field/family | Correct meanings and changes |
| --- | --- |
| Drinking, smoking, marijuana, drugs | `0` prefer not to say; `1` Yes; `2` Sometimes; `3` No. Old helpers and rendering reversed these meanings. Marijuana `4=NoPreference` had no support and was removed. |
| Education | `0` prefer not to say; `1` high school; `2` college degree; `3` graduate degree. Remove unsupported trade-school/in-college/in-grad-school variants. |
| Religion | `1` Buddhist; `7` Spiritual. Other checked mappings remain unchanged. |
| Politics | `4` Other; `5` Not Political. These were swapped. |
| Profile `genderId` | `0` Man; `1` Woman; `2` Nonbinary. |
| `genderPreferences` | `0` Men; `1` Women; `2` Everyone; `3` Nonbinary people. The nonbinary helper was missing. |
| Gendered range/dealbreaker keys | `0`, `1`, `3`. The nonbinary key is **3**, although nonbinary profile gender is **2**. Everyone is an aggregate preference, not a range key. |
| Ethnicity | Existing IDs `1..9` agree; add `10` Southeast Asian. |
| Relationship type | `1` Monogamy; `2` Non-monogamy; `3` Figuring out their relationship type; `4` Friends first. The renderer previously invented other meanings for `3..5`. Availability of `4` remains configuration-dependent. |
| Children | `1` don't have children; `2` have children. |
| Family plans | `1` don't want children; `2` want children; `3` open to children; `4` not sure yet; `0` prefer not to say. |
| Other numeric profile catalogs | Gender identities, pronouns, sexual orientations, pets, zodiac and 144 spoken-language IDs are retained in the evidence. Runtime models preserve numeric IDs and future values. `LanguageEnum` locale codes are separate from `languagesSpoken`. |
| Preference Open to all | Native option UI has the `-1` aggregate sentinel; it is separate from profile `0` and from an omitted PATCH field. The Android request builder retains explicitly selected API IDs. No automatic sentinel/default conversion was added. |
| Distance | Mode `1` radius, `2` polygon. Polygon points are `[longitude, latitude]`; preserve order. The Rust input uses wire values and performs no display-unit conversion. This pass does not establish a universal display-unit mapping. |
| Verification filter | Native UI maps `1` to Selfie Verified and also has its aggregate option. Do not infer a complete meaning for every integer accepted by `selfieVerifiedV2`; the SDK retains it numerically. |

Preference vectors use numeric IDs; profile edit helpers accept named enums and
convert them to numbers before sending. Enum names serialize as display/input
labels outside that sender. An omitted field means no edit; `false`, `0`, an empty
string and an empty list remain distinct explicit values. A backend-enabled ID is
not a guarantee that an account can use the corresponding paid or gated filter.

## Core happy paths and minimal requests

| Intent | SDK behavior and verification |
| --- | --- |
| Fetch discovery | One `POST /rec/v2` by default; inject current player identity and explicit filter flags. Retain rating/view tokens, pairing and source. Reuse matching freshness/ETag state; do not treat 304 as an empty feed. All 47 captured outgoing bodies match. |
| Read a selected profile | Use the source's view token for explicit `POST /user/v3/public` and `/content/v2/public`. Each is one batch request within the configured limit. All 82 captured bodies match; no per-subject authorization probe is added. |
| Change preferences/filters | One sparse PATCH containing one object; five captured writes match, including HTTP 202/empty acknowledgments. No pre-read, permission request, automatic feed refresh or retry. A later discovery/read call is explicit and uses fresh context. |
| Change own profile/location | One sparse PATCH; all five captured writes match. Server responses can normalize submitted fields. A readback is explicit. Enum serialization is covered by the corrected wire regression. |
| Like, video Like or skip | One rating POST without a comment. A comment first uses one text review and its exact receiver/text/run ID. All 54 captured initiation payloads match after normalizing generated rating IDs/times. |
| Respond to an incoming Like | One explicit response POST; all five captured bodies match. No automatic conversation creation. Commented responses remain outside this helper's validated workflow. |
| List/refresh conversations | One `ListConversations` RPC. IDs, members, last message/activity, read/frozen/match-message flags are retained. Each explicit refresh reads the service rather than a stale local conversation cache. |
| Read history | One `ListMessages` RPC for the selected conversation/peer and optional pagination anchors. Captured page sizes are 30/40; conversation lists use 20. Preserve message ordering, timestamps, metadata and reply IDs. No automatic read receipt. |
| Send text/reply | One `SendMessage` RPC with the caller's deduplication ID; a reply supplies `quoted_message_id`. Require the server acknowledgment. Do not automatically create a conversation, type, mark read or retry a send. |
| React | One explicit `SendMessage` reaction: type `1` Hinge Like / `2` emoji; action `1` add / `2` remove. Both captured writes are emoji additions; removal/replacement remain native-source-backed and offline-tested. |
| Receive updates | One explicit Subscribe RPC, then local reads of its frames. The optional lifecycle reconnects only receives with bounded backoff under caller foreground/network signals. It never resends messages or silently backfills history. |
| Use receive and send concurrently | Use a cloned client for the receive task. Clones share the existing receive-session invalidation controls. Apply events by conversation/message ID in the application; refresh lists/history explicitly when needed. |
| Fetch prompt catalog | One catalog POST plus only missing profile/preference/self-content reads. An entirely cold context needs three reads; fetched inputs/catalogs are reused until their relevant context changes. This is independent of discovery or chat. |

All six captured comment reviews were non-harmful and matched the subsequent
rating's receiver, exact text and run ID. Their request-start gaps were
0.332–0.466 seconds. These are observed latencies, not required sleeps. Harmful
Like-review pause/confirmation remains source-backed and covered offline.
Independent startup/config/telemetry calls are not a mandatory global sequence.

## Incoming chat and status evidence

The refreshed snapshot contains **five distinct peer text messages**, 17 self text
echoes, one reaction event, 48 read-receipt events and 20 typing events in Subscribe.
One subscribed message has a reply target. History also contains text, reactions
and nine quoted-message records; these counts include repeated history reads.
All 665 chat protobufs survive Rust decoding and re-encoding with the same meaning
under the independently compiled descriptors, including nested metadata/oneofs.

Twenty native text sends have message-ID/timestamp acknowledgments; 14 of those
IDs also appear in history and 17 in Subscribe. This establishes acceptance and
synchronization in the native traces, not recipient delivery/read status or live
Rust acceptance. Incoming native typing/reaction/text variants use the same
already-tested receive path; there is no text-only decoder that discards them.

HTTP 200 is insufficient for gRPC success. The retained final statuses include
three code-9 sends: two `harmful content detected` warnings and one
`no authorized connection`. All three typed `SendMessageError` details decode and
include attempt IDs. Three history calls return code 7. These are surfaced as
service errors and do not become transport reconnect/send retries.

Native text requests carry both `ays=true` and `ays=false`. Android calls this
`performAreYouSureCheck`; the helper retains the safety check by default and the
low-level request exposes the flag explicitly. A warning never triggers an
automatic false/resend. Hinge's [Are You Sure documentation](https://help.hinge.co/hc/en-us/articles/29975672282899-What-is-Are-You-Sure)
describes an explicit choice to edit or continue. The capture does not establish
a shadowban from a warning, permission denial or UI delivery label.

## Headers, responses and boundaries

Current REST defaults match the main iOS 10.11.0/build 11694 profile: Hinge UA,
CFNetwork/Darwin, app identifier, device/OS/region/language and compression
headers. The earliest HAR's 10.10.1/build 11695 profile and two notification
extension calls are distinct contexts. gRPC uses its separate Swift NIO UA,
HTTP/2 metadata, OS patch spelling, `application/grpc` and `te: trailers`.
Unary deadlines are approximately three seconds; receive lifetime is separate.
Request/session/install identity, cookies, bearer credentials and authorization
tokens remain dynamic. Their values are not copied into checked-in fixtures.

Response checks cover self/public profiles/content, preferences, permissions,
feed/standouts, matches/details, incoming Likes/details, settings, review results,
rating acknowledgments and chat. Like-limit `*Left` aliases normalize to their
existing Rust fields without losing counts; `RecsV2Params` omits `playerId`
because the sender injects it. Typed responses normalize optional/null fields and
aliases; the raw-response API retains original bodies and duplicate headers.

Captured calls outside the selected helper scope stay evidence rather than new
automatic requests. Examples now include CDN authorization/photo persistence,
Boost activation/history, skip undo, Hide, removed-conversation ratings,
attestation, commercial/config/consent/safety and telemetry routes. In particular:

- Photo persistence was `PUT /content/v1/photos` (202) after `POST /cdn/token`;
  this does not supply a complete multipart/CDN upload workflow.
- Both recorded removed-conversation requests used `POST /rate/v1/match` with
  `rating=block`, `origin=connection`. Do not substitute the older Android
  `end` finding as though these were identical observed iOS payloads.
- Hide is separately observed as `PUT /connection/hide` with `subjectId` (202).
- Presence/health schemas decode the retained traffic, but their runtime clients
  are not added to the SDK. Production receive eligibility without native
  presence has not been independently tested.
- No native WebSocket flow appears in this corpus. Chat uses gRPC. OTLP telemetry
  and media binaries are inventoried, not claimed as implemented client flows.
- UDP/443 passes through; HTTP/3 bodies are not captured. IPv6 coverage is not
  established. Some requests lack responses and streams can remain active at the
  cutoff; the complete retained frames do not establish eventual stream success.
- Device-backed attestation remains unimplemented. Matching request contracts
  cannot establish backend trust/eligibility or prove the absence of restrictions.

The existing [capture setup](tools/capture/README.md) documents transport repairs and limits.
Historical slice reports retain their original cutoffs; this report supersedes
their statements that current detail reads, profile/preference writes, Subscribe
events or selected rating variants had not yet been captured.

## Verification

The library's 152 tests and login-example test pass, together with 16 OpenAPI
generator tests. Checks cover refusal/unknown outcomes as well as successful
flows, cache/session binding, read/write request counts, pagination, reply/reaction
fields, receive cancellation/reconnect and typed gRPC errors. Clippy passes with
all features and warnings denied. Generated API documentation reflects the enum
and media changes. Capture payload comparisons use local fixture servers only.

## All observed operations

Counts include the two excluded UI replays. Asset URLs and subject IDs are
normalized. **SDK** means an existing helper; it does not mean every possible
response or optional variant has been observed. **Schema** means decoded gRPC
without a runtime SDK client. **Observed** remains outside the selected helpers.

| Host | Method/path | Count | Implementation |
| --- | --- | ---: | --- |
| `chat.hingeprod.net` | `POST /chat.v1.ChatService/CreateConversation` | 8 | SDK |
| `chat.hingeprod.net` | `POST /chat.v1.ChatService/ListConversations` | 14 | SDK |
| `chat.hingeprod.net` | `POST /chat.v1.ChatService/ListMessages` | 77 | SDK |
| `chat.hingeprod.net` | `POST /chat.v1.ChatService/SendMessage` | 184 | SDK |
| `chat.hingeprod.net` | `POST /chat.v1.ChatService/Subscribe` | 20 | SDK |
| `chat.hingeprod.net` | `POST /grpc.health.v1.Health/Watch` | 22 | Schema |
| `client-telemetry.hingeprod.net` | `POST /v1/logs` | 105 | Observed |
| `client-telemetry.hingeprod.net` | `POST /v1/metrics` | 108 | Observed |
| `media.hingenexus.com` | `GET /image/<asset>` | 1111 | Observed |
| `media.hingenexus.com` | `GET /video/<asset>` | 719 | Observed |
| `presence.hingeprod.net` | `POST /grpc.health.v1.Health/Watch` | 25 | Schema |
| `presence.hingeprod.net` | `POST /presence.v1.PresenceService/Connect` | 20 | Schema |
| `prod-api.hingeaws.net` | `POST /attestation/v1/challenge` | 4 | Observed |
| `prod-api.hingeaws.net` | `POST /attestation/v1/ios/assert` | 2 | Observed |
| `prod-api.hingeaws.net` | `POST /attestation/v1/ios/attest` | 2 | Observed |
| `prod-api.hingeaws.net` | `GET /auth/settings` | 9 | SDK |
| `prod-api.hingeaws.net` | `POST /auth/sms/v2` | 2 | SDK |
| `prod-api.hingeaws.net` | `POST /auth/sms/v2/initiate` | 2 | SDK |
| `prod-api.hingeaws.net` | `GET /authz/permissions` | 9 | SDK |
| `prod-api.hingeaws.net` | `GET /boost` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /boost/bystart` | 1 | Observed |
| `prod-api.hingeaws.net` | `GET /bpyk` | 9 | Observed |
| `prod-api.hingeaws.net` | `POST /cdn/token` | 1 | Observed |
| `prod-api.hingeaws.net` | `POST /clienttelemetryauth/token` | 2 | Observed |
| `prod-api.hingeaws.net` | `GET /config/safetyarticles` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /config/v3` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /config/v3/preferences` | 11 | Observed |
| `prod-api.hingeaws.net` | `PUT /connection/hide` | 2 | Observed |
| `prod-api.hingeaws.net` | `GET /connection/subject/{id}` | 9 | SDK |
| `prod-api.hingeaws.net` | `GET /connection/v2` | 25 | SDK |
| `prod-api.hingeaws.net` | `GET /consent/user/blocking` | 21 | Observed |
| `prod-api.hingeaws.net` | `POST /consent/user/get` | 8 | Observed |
| `prod-api.hingeaws.net` | `GET /consent/user/message` | 6 | Observed |
| `prod-api.hingeaws.net` | `PUT /content/v1/photos` | 1 | Observed |
| `prod-api.hingeaws.net` | `GET /content/v1/settings` | 9 | SDK |
| `prod-api.hingeaws.net` | `GET /content/v2` | 26 | SDK |
| `prod-api.hingeaws.net` | `POST /content/v2/public` | 41 | SDK |
| `prod-api.hingeaws.net` | `GET /flag/config` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /flag/hiddenword` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /flag/settings` | 9 | Observed |
| `prod-api.hingeaws.net` | `POST /flag/textreview` | 6 | SDK |
| `prod-api.hingeaws.net` | `POST /flow` | 2 | Observed |
| `prod-api.hingeaws.net` | `POST /flow/basics` | 2 | Observed |
| `prod-api.hingeaws.net` | `POST /identity/install` | 1 | SDK |
| `prod-api.hingeaws.net` | `POST /inappnotifications/v1/view` | 2 | Observed |
| `prod-api.hingeaws.net` | `GET /inappnotifications/v1/views` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /like/subject/{id}` | 1 | SDK |
| `prod-api.hingeaws.net` | `GET /like/v2` | 24 | SDK |
| `prod-api.hingeaws.net` | `GET /likelimit` | 24 | SDK |
| `prod-api.hingeaws.net` | `POST /likelimit/consume` | 2 | Observed |
| `prod-api.hingeaws.net` | `GET /login/config` | 7 | SDK |
| `prod-api.hingeaws.net` | `POST /metric/analytics/v1` | 202 | Observed |
| `prod-api.hingeaws.net` | `POST /metric/v2` | 81 | Observed |
| `prod-api.hingeaws.net` | `POST /metric/v3/noauth` | 4 | Observed |
| `prod-api.hingeaws.net` | `GET /notification/v1/inbox` | 18 | Observed |
| `prod-api.hingeaws.net` | `GET /notification/v1/settings` | 6 | SDK |
| `prod-api.hingeaws.net` | `POST /notification/v1/settings` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /notification/v1/settings/chats` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /offers/eligible` | 9 | Observed |
| `prod-api.hingeaws.net` | `POST /offers/v2/eligible` | 24 | Observed |
| `prod-api.hingeaws.net` | `POST /preference/v2/pool-health` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /preference/v2/selected` | 11 | SDK |
| `prod-api.hingeaws.net` | `PATCH /preference/v2/selected` | 5 | SDK |
| `prod-api.hingeaws.net` | `GET /profilestate/profile` | 30 | Observed |
| `prod-api.hingeaws.net` | `POST /prompts` | 17 | SDK |
| `prod-api.hingeaws.net` | `POST /rate/v1/match` | 2 | Observed |
| `prod-api.hingeaws.net` | `POST /rate/v2/initiate` | 54 | SDK |
| `prod-api.hingeaws.net` | `POST /rate/v2/respond` | 5 | SDK |
| `prod-api.hingeaws.net` | `POST /rec/v2` | 47 | SDK |
| `prod-api.hingeaws.net` | `GET /report/config` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /review/request` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /selfieverification` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /selfieverification/eligibility` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /standouts/v3` | 21 | SDK |
| `prod-api.hingeaws.net` | `GET /statement/removedcontent` | 57 | Observed |
| `prod-api.hingeaws.net` | `GET /statement/warning` | 49 | Observed |
| `prod-api.hingeaws.net` | `GET /store/boost` | 24 | Observed |
| `prod-api.hingeaws.net` | `POST /store/boost/activate` | 1 | Observed |
| `prod-api.hingeaws.net` | `GET /store/v2/account` | 12 | SDK |
| `prod-api.hingeaws.net` | `POST /store/v2/subscription` | 1 | Observed |
| `prod-api.hingeaws.net` | `POST /store/v6/product` | 25 | Observed |
| `prod-api.hingeaws.net` | `GET /user/circle/progress` | 26 | Observed |
| `prod-api.hingeaws.net` | `GET /user/config` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /user/export/status` | 24 | SDK |
| `prod-api.hingeaws.net` | `GET /user/repeat` | 1 | SDK |
| `prod-api.hingeaws.net` | `GET /user/v3` | 26 | SDK |
| `prod-api.hingeaws.net` | `PATCH /user/v3` | 5 | SDK |
| `prod-api.hingeaws.net` | `GET /user/v3/chat_insights_opt_out` | 9 | Observed |
| `prod-api.hingeaws.net` | `POST /user/v3/public` | 41 | SDK |
| `prod-api.hingeaws.net` | `GET /user/v3/relocationlimit` | 28 | Observed |
| `prod-api.hingeaws.net` | `POST /v1/personalized` | 24 | Observed |
| `prod-api.hingeaws.net` | `GET /wemet/config` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /wemet/surveystatus` | 9 | Observed |
| `prod-api.hingeaws.net` | `GET /whatworks/v1/guides` | 2 | Observed |
