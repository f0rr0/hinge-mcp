# Implementation modernization and retirement roadmap — 7 November 2026

The current Rust client exposes **43 documented operations: 37 typed HTTP operations,
four unary chat RPCs, one server-streaming chat RPC and one internal/raw text-review operation**. It implements a
useful captured-iOS subset. It does not implement all retained native workflows,
Android transport parity, native proof generation or complete stream/media behavior.

## Core implementation status

The product scope is session/login, discovery, Likes/skips, existing matches and
explicit text chat. The [first implementation slice](core-client-2026-11-07.md)
completes M01–M04 and M06. Their criteria below remain as the acceptance record.
M05 requires a new traits capture and is outside the selected core flows.
The [profile/match/permission slice](profile-permission-core-2026-11-07.md) now
implements the selected core read and permission subsets of M07/M12. Remaining
preference/profile-update contracts are now implemented in the
[third core slice](preferences-profile-core-2026-11-07.md), including sparse
writes and dependent cache invalidation. Further work follows the uncovered
contracts below; the native catalogue
is optional backlog rather than a requirement for full app parity.
The [Likes/skip/comment-review slice](ratings-review-core-2026-11-07.md) adds
strict review decisions, explicit continuation and reliable rating outcome/cache
handling. Uncaptured review/skip/respond transactions remain qualified.
The [chat/messaging slice](chat-messaging-core-2026-11-07.md) adds explicit Subscribe,
context-checked receives, cancellation and strict framing. This implements a useful
M10 subset. The [receive lifecycle slice](chat-lifecycle-core-2026-11-07.md) adds
opt-in bounded reconnects, caller foreground/network controls and shared session
cancellation. Native scheduling/acceptance, replay, presence and media remain open.

## Version targets and evidence still needed

The [public engineering supplement](public-engineering-research-2026-11-07.md)
adds dated contribution chains, rollout/retirement disclosures and documented
safety states. These refine the acceptance criteria below without supplying
uncaptured wire schemas or backend enforcement rules.

Target **iOS 10.11.0** and **Android 10.12.0 / 168201331**, checked on
7 November 2026. The [release refresh](native-release-refresh-2026-11-07.md)
records official iOS metadata and the obtained Android package; the
[Android comparison](android-release-delta-2026-11-07.md) records actual changes.
The existing iOS 10.11.0/build 11694 captures remain the current wire baseline.
The original IPA catalogue is 10.6.0/build 11691. A readable current
10.11.0/build 11694 IPA was subsequently supplied and identified; its
[version comparison](ios-release-delta-2026-11-07.md) supplies fresh evidence
rather than relabelling the original catalogue.

Use the newer Android delta alongside the original 10.11.0 inventory for each
selected workflow. Validate current iOS contracts through current captures or
a readable, identified current binary. Retire a contract only with positive
current evidence; absence from one variant or a capture is insufficient.
New native security/platform/stream behavior still needs runtime evidence for
the selected version and feature treatment. Local fixes M01–M04 and M06 are now implemented independently of these remaining
evidence gaps.
Version headers alone do not satisfy any task's completion criteria.

This report guides changes to the implementation. The [machine-readable decision
ledger](captures/unified-2026-11-07.implementation-gaps.json) contains every operation,
source hash, additional Android operation and acceptance criterion. This review
made no runtime changes or Hinge requests. The APK/IPA validation companions examine
the original binary evidence; endpoint presence alone does not establish activation.

## Decisions that should guide the next changes

1. Fix confirmed local session/outcome/security defects before adding more endpoints.
2. Replace the old traits contract only as a complete path/response/API change.
3. Remove obsolete client-only interfaces that cannot perform their advertised work.
4. Retain the captured iOS transport while adding a separately validated Android profile.
5. Implement chosen native transactions end to end; a DTO or path is not a workflow.
6. Treat accepted native proof generation as a real platform dependency, not a header switch.

No current remote endpoint is proven globally retired by this corpus. The Rust
Sendbird transport has already been removed in favor of the native service observed
for this account/build. The older IPA retaining Sendbird does not undo that scoped
decision, and its absence from the capture does not prove global server shutdown.

## Initial local defects, now resolved

The initial audit reproduced these issues through the public API with fixture
credentials and loopback-only traffic. The first core implementation slice fixes
them; the prior source identities and reproduction record remain historical
provenance in the implementation ledger.

| Initial defect | Current behavior |
| --- | --- |
| Configuration discarded session-load errors and could overwrite a corrupt session | Fallible configuration preserves the live client and previous destination on failure |
| A failed cookie save replaced the HTTP result with a Storage error | The remote response is retained; local failure is a separate metadata field, including after successful login |
| Credential DTO Debug exposed the token | Redacted credential Debug preserves explicit serialization for storage |
| REST allowed non-loopback plaintext and interpolated dynamic IDs | Shared HTTPS/origin checks plus path/query encoding and local invalid-input rejection |

These are client correctness/security fixes, not established explanations for an
account restriction. Atomic Unix-0600 session files provide access/update
protection, not encryption. The [implementation record](core-client-2026-11-07.md)
describes the API changes and regression coverage.

## Dependency and request-order rules to preserve

The HAR union contains **354 unique HTTP requests**: the original 87 plus the
continued 267. Its first 86 requests overlap the separate reinstall export and are
counted once, using normalized UTC start timestamp, method and original URL. The
23 captured chat RPCs are separate. Counts below cover all three HTTP HARs, unlike
the earlier generated parity tables whose counts used only the original 87.

| Explicit user operation | Requests and dependencies supported by the implementation/evidence |
| --- | --- |
| SMS sign-in | Login config → SMS initiation. Register an unknown installation immediately before OTP. Known installs skip registration. Pre-auth requests omit Bearer; the install header starts once registration/existing session is known. |
| Cookie handling | Responses update the matching cookie jar; persistent cookies save with original absolute expiry/attributes when a session destination exists. No separate cookie bootstrap/refresh call is added. |
| Recommendations | At most one request by default; exact body/account/device/session context controls freshness and ETag/304 reuse. A 304 without matching cached data fails rather than triggering a fallback. |
| Public profile/content | Acquire a source list/feed token only through explicit needed reads. Resolve authorization for every requested subject before sending batches grouped by token. |
| Prompt catalog | Reuse existing self/profile/preferences context; otherwise perform those prerequisite reads, then POST prompts. Profile/preferences mutations invalidate affected input/catalog state. |
| Like with comment | Validate scoped rating context → text review when a comment is supplied → rating write. A plain like/skip does not need an invented telemetry sequence. |
| Native chat | Creation is explicit. Sending text/reply, reaction, receipt or typing sends one selected SendMessage RPC without hidden creation, authentication, typing or receipt actions. |
| Refusal | Preserve actual HTTP/gRPC status, headers, rich errors and body/bytes. Stop that operation; neither 433 alone nor successful reads establish account eligibility. |

Independent startup calls are concurrent work, not a mandatory checklist. Optional
recommendation rate-limit retries are explicit SDK behavior, not a proven native
policy. No arbitrary request spacing or numerical threshold is shown to prevent bans.

## All documented operation decisions

“Retain” preserves a useful current surface, not a claim of complete parity. A zero
capture count means native static evidence still needs runtime validation. The full
ledger gives every operation's acceptance criteria and source hash. Static IPA
prefix-only matches do not certify a dynamic method/body; Android declaration
corroboration is a separate evidence unit.

| Operation | Decision | All-HAR HTTP / captured RPC calls | Current implementation and next check |
| --- | --- | ---: | --- |
| `POST /auth/device/validate` | retain needs capture | 0 / 0 | Native static declaration exists; no transaction in these three HARs. [src/client/auth.rs:141](../../crates/hinge/src/client/auth.rs#L141). Record one complete legitimate email challenge, rejection and success; validate credentials before replacing live state. |
| `GET /auth/settings` | retain | 3 / 0 | Positive traffic; read-only typed subset. [src/client/settings.rs:26](../../crates/hinge/src/client/settings.rs#L26). Preserve all observed authentication-provider/status variants and optional values. |
| `POST /auth/sms/v2` | retain and canonicalize | 2 / 0 | Flat credential object is observed; a legacy wrapper is still accepted by parser. [src/client/auth.rs:83](../../crates/hinge/src/client/auth.rs#L83). Keep captured flat contract and complete 412 email-challenge detection; separately decide removal of compatibility wrapper after corpus review. |
| `POST /auth/sms/v2/initiate` | retain | 2 / 0 | Positive traffic; native body corroborates deviceId and phoneNumber. [src/client/auth.rs:33](../../crates/hinge/src/client/auth.rs#L33). Exactly config read then one initiation; no automatic retry or identity rotation on failure. |
| `GET /authz/permissions` | retain | 3 / 0 | Positive traffic and native checksum machinery. [src/client/permissions.rs:126](../../crates/hinge/src/client/permissions.rs#L126). Account-scoped snapshots, stale-state decisions and explicit coalesced refresh are implemented; no background traffic or ban inference. Native iOS scheduling/transitions remain uncaptured. |
| `POST /chat.v1.ChatService/CreateConversation` | retain | 0 / 1 | Captured unary bytes; native Android omission differs from captured iOS explicit false. [src/client/chat.rs:294](../../crates/hinge/src/client/chat.rs#L294). Keep explicit creation and platform-specific hasMatchMessage presence; never create implicitly while sending to an existing ID. |
| `POST /chat.v1.ChatService/ListConversations` | retain | 0 / 1 | Captured unary bytes and APK/IPA fields corroborate typed call. [src/client/chat.rs:283](../../crates/hinge/src/client/chat.rs#L283). Record pagination/frozen/hidden states; one explicit RPC; retain raw protobuf and status trailers. |
| `POST /chat.v1.ChatService/ListMessages` | retain | 0 / 8 | Eight captured history RPCs plus native field definitions. [src/client/chat.rs:317](../../crates/hinge/src/client/chat.rs#L317). Capture cursor/anchor/ascending boundaries and deleted/quoted/file variants; do not infer all pagination semantics from tags. |
| `POST /chat.v1.ChatService/SendMessage` | retain expand subset | 0 / 13 | Thirteen captured actions: text/reply, reactions, receipts and typing; files intentionally rejected. [src/client/chat.rs:337](../../crates/hinge/src/client/chat.rs#L337). Preserve oneof/presence/enums, acknowledgement checks and rich errors; capture native restrictions and product semantics before new wire guards. |
| `POST /chat.v1.ChatService/Subscribe` | retain static-backed core | 0 / 0 | Explicit stream plus opt-in bounded receive lifecycle, caller signals and shared session cancellation. [Lifecycle slice](chat-lifecycle-core-2026-11-07.md). No send retry, presence or automatic backfill; native lifecycle traffic is still needed. |
| `GET /connection/subject/{subjectId}` | retain static-backed subset | 0 / 0 | Shared flat Match read model now retains all current Android adapter keys and the captured iOS list flag. [src/client/connections.rs:22](../../crates/hinge/src/client/connections.rs#L22). Reuses optional detail authorization and rejects mismatched IDs. Normal/hidden/ended detail transactions remain uncaptured; iOS domain storage alone does not prove their wire shape. |
| `GET /connection/v2` | retain | 8 / 0 | Positive traffic and scoped list viewToken. [src/client/connections.rs:7](../../crates/hinge/src/client/connections.rs#L7). Preserve list data/token together; one cold-cache authorization read only when explicitly required. |
| `GET /connection/v2/matchnote/{subjectId}` | retain needs capture | 0 / 0 | Native declaration retained, no direct detail call in supplied HARs. [src/client/connections.rs:51](../../crates/hinge/src/client/connections.rs#L51). Capture present/absent match notes and refusal behavior; validate path-ID handling. |
| `DELETE /content/v1` | retain needs capture | 0 / 0 | Native method/path retained; fixture validates body-free success but not full native transaction. [src/client/profiles.rs:381](../../crates/hinge/src/client/profiles.rs#L381). Capture one intended deletion; validate ID/query encoding and invalid input before sending; distinguish local persistence failures from remote outcome. |
| `POST /content/v1/answer/evaluate` | retain needs capture | 0 / 0 | Static endpoint and DTO exist; no direct captured operation. [src/client/prompts.rs:172](../../crates/hinge/src/client/prompts.rs#L172). Record exact body/result for selected prompt types and moderation outcomes before parity claim. |
| `PUT /content/v1/answers` | retain expand subset | 0 / 0 | Native array-of-answer-update contract corroborates helper. [src/client/profiles.rs:364](../../crates/hinge/src/client/profiles.rs#L364). Capture each chosen text/voice answer variant, null/omission and returned body; media transfer is a separate workflow. |
| `POST /content/v1/prompt_poll` | retain needs capture | 0 / 0 | Native method and typed request/response retained. [src/client/prompts.rs:182](../../crates/hinge/src/client/prompts.rs#L182). Capture full create/update behavior including existing content IDs, option order and validation errors. |
| `GET /content/v1/settings` | retain | 3 / 0 | Positive traffic; all three flags represented as nullable optional booleans. [src/client/settings.rs:9](../../crates/hinge/src/client/settings.rs#L9). Preserve false, true, absent and null observations; no default invention. |
| `PATCH /content/v1/settings` | retain needs capture | 0 / 0 | Native contract exists; current optional-field serialization is adapter-backed. [src/client/settings.rs:15](../../crates/hinge/src/client/settings.rs#L15). Capture intended changes and assert exact omission/false/null behavior and resulting acknowledgements. |
| `POST /content/v1/video_prompt` | retain needs capture | 0 / 0 | Top-level Android request/response keys match exposed helper; IPA corroborates method. [src/client/prompts.rs:192](../../crates/hinge/src/client/prompts.rs#L192). Capture authorization/upload/processing/commit/cancellation; JSON endpoint alone must not be advertised as complete video upload. |
| `GET /content/v2` | retain | 9 / 0 | Positive self-content traffic. [src/client/profiles.rs:40](../../crates/hinge/src/client/profiles.rs#L40). Retain supported media/prompt variants and unknown raw response via escape hatch; decode is not upload support. |
| `POST /content/v2/public` | retain | 9 / 0 | Positive traffic confirms token-scoped POST. [src/client/profiles.rs:236](../../crates/hinge/src/client/profiles.rs#L236). Same token grouping/body checks as public profile; preserve received predictionId and nested content variants. |
| `POST /flag/textreview` | retain static-backed core | 0 / 0 | Both native review fields are required. Warning pauses the Like; cancellation is local and explicit continuation consumes the bound review without re-review. [src/client/ratings.rs:361](../../crates/hinge/src/client/ratings.rs#L361). Rust stops on missing/failed review rather than copying native cache-miss fallback; full native UI/gating/expiry and transactions remain unverified. |
| `POST /identity/install` | retain | 1 / 0 | Positive reinstall traffic; typed conditional registration already merged. [src/client/auth.rs:60](../../crates/hinge/src/client/auth.rs#L60). One unknown-install registration immediately before OTP; known installs send none; successful registration persists across OTP refusal. |
| `GET /like/subject/{subjectId}` | quarantine pending capture | 0 / 0 | No retained Android declaration; IPA prefix alone does not establish method/body or current production use. [src/client/likes.rs:25](../../crates/hinge/src/client/likes.rs#L25). Capture official action that emits it, or retire this helper once a supported list-based replacement covers its intended semantics. Absence alone does not prove removal. |
| `GET /like/v2` | retain | 7 / 0 | Positive traffic and scoped list token; current pairing/hidden/enhancement metadata and all content keys retained. [src/client/likes.rs:13](../../crates/hinge/src/client/likes.rs#L13). Hidden rows never grant profile authorization; no implicit single-subject probe. |
| `GET /likelimit` | retain | 7 / 0 | Preserve captured route-specific counter names/aliases; absent counters remain unknown, not invented defaults. [src/client/likes.rs:7](../../crates/hinge/src/client/likes.rs#L7). Zero and negative/unlimited values remain distinct. |
| `GET /login/config` | retain | 3 / 0 | Positive traffic; SMS flow selects advertised method. [src/client/auth.rs:26](../../crates/hinge/src/client/auth.rs#L26). Keep pre-auth headers/cookies and reject unsupported SMS versions before initiation. |
| `GET /notification/v1/settings` | retain and canonicalize | 3 / 0 | Positive traffic uses notification_settings wrapper; helper normalizes it and accepts older shape. [src/client/settings.rs:32](../../crates/hinge/src/client/settings.rs#L32). Preserve current wrapper for wire parity; decide legacy alias removal separately; push-token and per-chat updates are separate contracts. |
| `GET /preference/v2/selected` | retain | 3 / 0 | All 25 current adapter keys, nullable metadata, numeric IDs and full dealbreaker fields are represented; captured raw context remains reusable for prompts. [src/client/profiles.rs:46](../../crates/hinge/src/client/profiles.rs#L46). Additional native variants remain static-backed where absent from traffic. |
| `PATCH /preference/v2/selected` | retain static-backed subset | 0 / 0 | One sparse array item with all 20 native keys and 18 dealbreaker keys, local validation and cache invalidation; no pre-read/retry/follow-up read. [src/client/profiles.rs:341](../../crates/hinge/src/client/profiles.rs#L341). Capture actual native writes, exact iOS omission/clear behavior, units and selector semantics before claiming live parity. |
| `POST /prompts` | retain | 5 / 0 | Positive traffic, captured context body and idea prompt type. [src/client/prompts.rs:12](../../crates/hinge/src/client/prompts.rs#L12). Reuse self/preferences context, fail visibly on prerequisite errors, and invalidate catalog when a relevant input changes. |
| `POST /rate/v2/initiate` | retain captured photo Like and static-backed variants | 1 / 0 | One write for plain/photo/prompt Like or skip; nonblank comment review may pause for a caller decision. Source token/pairing checks, clone/cache/304 coherence and unknown outcomes verified offline. [src/client/ratings.rs:86](../../crates/hinge/src/client/ratings.rs#L86). Skip/review/continuation/superlike native transactions remain uncaptured. |
| `POST /rate/v2/respond` | retain static-backed core | 0 / 0 | Comment-free responses stay explicit, with source fields and remote outcome preserved; no inferred match/chat creation or follow-up. [src/client/ratings.rs:324](../../crates/hinge/src/client/ratings.rs#L324). Comment responses fail locally until their native review/continuation workflow is validated. |
| `POST /rec/v2` | retain | 7 / 0 | Positive traffic; request body, freshness, ETag/304 and source tokens are implemented. [src/client/recommendations.rs:26](../../crates/hinge/src/client/recommendations.rs#L26). Keep exactly matching context/body for 304 reuse; default one request/zero retries; Android-only optional filter stays explicit. |
| `GET /standouts/v3` | retain | 4 / 0 | Positive traffic with list viewToken. [src/client/connections.rs:51](../../crates/hinge/src/client/connections.rs#L51). Preserve token/subject scope, previews/enhancements and empty-list behavior without extra authorization traffic. |
| `GET /store/v2/account` | retain | 6 / 0 | Positive traffic; typed read-only subset. [src/client/settings.rs:65](../../crates/hinge/src/client/settings.rs#L65). Retain billing/account states without triggering purchase, receipt sync or subscription mutations. |
| `GET /user/export/status` | retain | 7 / 0 | Positive traffic; deliverySignedUrl retained separately from old url field. [src/client/settings.rs:71](../../crates/hinge/src/client/settings.rs#L71). Preserve all status/URL variants; signed URL download/initiation/lifecycle is separate and must not leak URLs into logs. |
| `GET /user/repeat` | retain needs capture | 0 / 0 | Static method/path exists; not observed in supplied traffic. [src/client/recommendations.rs:258](../../crates/hinge/src/client/recommendations.rs#L258). Record intentional official repeat behavior, including whether a GET has a state-changing effect; do not auto-call or auto-retry it. |
| `GET /user/v2/traits` | replace after current capture | 0 / 0 | Both native artifacts retain usertraits family with different categorized response; current helper uses unmatched traits path and old DTO. [src/client/settings.rs:51](../../crates/hinge/src/client/settings.rs#L51). Capture current /user/v2/usertraits response/categories; replace path AND DTO/API together with no speculative fallback request. |
| `GET /user/v3` | retain | 9 / 0 | Positive self-profile traffic; prompt preparation reuses raw context. [src/client/profiles.rs:34](../../crates/hinge/src/client/profiles.rs#L34). Retain current fields and distinctions between normalized model and raw JSON; reuse an existing successful prompt context read. |
| `PATCH /user/v3` | retain static-backed subset | 0 / 0 | Explicit user-control envelope plus all 32 editable native profile keys; selected false/zero/empty values survive, None is omitted, and dependent caches invalidate. [src/client/profiles.rs:353](../../crates/hinge/src/client/profiles.rs#L353). Native PATCH transactions and destructive null-clear semantics remain uncaptured. |
| `POST /user/v3/public` | retain | 9 / 0 | Positive traffic confirms POST ids plus server-issued viewToken. [src/client/profiles.rs:223](../../crates/hinge/src/client/profiles.rs#L223). Resolve authorization for every subject before any batch; preserve grouping, scope and captured JSON bytes. Tokenless legacy convenience methods have been removed. |

## What to remove, replace or keep

| Surface | Decision | Why and boundary |
| --- | --- | --- |
| Tokenless public/profile-content unfiltered methods | Remove their facade and inner methods | They cannot supply viewToken, so any nonempty list fails locally. Keep token-aware APIs and the full raw-response escape hatch. This is dead client surface, not proof of server retirement. |
| `prompt_payload()` / `PromptsApi::payload()` | Remove or return Result; migrate callers | It hides a prerequisite failure as `{}`. `try_prompt_payload()` already preserves the failure. Actual `fetch_prompts()` uses the checked path. |
| Old `/user/v2/traits` and wrapper/array DTO | Replace together after current capture | Native artifacts retain `/user/v2/usertraits` and different categorized data. A URL-only substitution would still decode incorrectly. Do not add fallback requests. |
| Flat/wrapped OTP and notification compatibility parsers | Select canonical current-profile contract, then remove unnecessary compatibility | User does not require backwards compatibility. Current captures support flat OTP and wrapped notification settings; explicitly record the public normalization decision before removing branches. |
| LikeLimit aliases/normalization | Retain or split by route | Multiple counter shapes are observed on different current routes. “Alias” alone does not mean obsolete. |
| Single-like/detail/repeat helpers with no current trace | Quarantine/revalidate their contract before broad claims | IPA prefixes and old code are insufficient to prove present method/body/semantics. Replace a helper only when a supported workflow covers its use, or current native traffic establishes the route. |
| Defensive secret-header redaction | Retain | Removing a runtime SDK does not make extra redaction harmful. Avoid deletion based only on grep matches. |
| Raw HTTP API and raw protobuf retention | Retain | They expose untouched response information the normalized DTOs may omit. They do not count as complete typed native workflows. |

## Concrete engineering backlog

Priorities order local correctness/security first, then targeted parity expansion.
They are engineering priorities, not a claim that low-priority native security is
optional to the backend. Native proofs become a hard capability dependency whenever
the selected server/account workflow requires them.

### M01 — P0: Propagate session-load/configuration failures

Classification: `confirmed_local_defect`. Source: [src/client/persistence.rs:127](../../crates/hinge/src/client/persistence.rs#L127), [src/api/persistence.rs:20](../../crates/hinge/src/api/persistence.rs#L20).

Status: **implemented and verified offline**; see the [implementation record](core-client-2026-11-07.md).

Acceptance criteria:

- configure/with_persistence reports unreadable/malformed saved-session errors.
- Invalid replacement keeps live identity, credentials, cookies, diagnostics and active destination unchanged.
- Missing file remains a supported fresh-session case.
- A failed load must not silently authorize subsequent overwriting of the failed path.

### M02 — P0: Keep remote request outcome when response-cookie persistence fails

Classification: `confirmed_local_defect`. Source: [src/client/transport.rs:42](../../crates/hinge/src/client/transport.rs#L42), [src/client/persistence.rs:56](../../crates/hinge/src/client/persistence.rs#L56).

Status: **implemented and verified offline**; see the [implementation record](core-client-2026-11-07.md).

Acceptance criteria:

- Return remote HTTP status/body alongside any local save failure, or otherwise make completed/unknown remote outcome explicit.
- A refusal with Set-Cookie remains inspectable as a refusal even when saving fails.
- No automatic retry of a completed or outcome-unknown write; mutate local cache consistently with known remote success.
- Verify exactly one loopback request for success and refusal cases.

### M03 — P0: Redact credential Debug implementations

Classification: `confirmed_local_security_gap`. Source: [src/models.rs:258](../../crates/hinge/src/models.rs#L258).

Status: **implemented and verified offline**; see the [implementation record](core-client-2026-11-07.md).

Acceptance criteria:

- Debug for HingeAuthToken and LoginTokens never contains fixture secret token text.
- Keep explicit serialization for legitimate persistence; do not confuse redacted Debug with encrypted storage.

### M04 — P1: Enforce HTTPS service origins consistently

Classification: `confirmed_local_security_gap`. Source: [src/client/raw.rs:79](../../crates/hinge/src/client/raw.rs#L79), [src/client/chat.rs:94](../../crates/hinge/src/client/chat.rs#L94).

Status: **implemented and verified offline**; see the [implementation record](core-client-2026-11-07.md).

Acceptance criteria:

- REST and gRPC reject non-loopback http origins before sending credentials.
- Explicit loopback fixtures still work; preserve scheme/host/port credential boundaries and redirect refusal.
- Add path-segment/query encoding and invalid-ID checks for destructive or dynamic-ID helpers.

### M05 — P1: Modernize traits path and response together

Classification: `native_contract_mismatch_requires_capture`. Source: [src/client/settings.rs:51](../../crates/hinge/src/client/settings.rs#L51).

Done when:

- Capture current official /user/v2/usertraits body/categories.
- Replace old route, old UserTrait wrapper/array parser and public response API in one intentional break.
- No fallback request to /traits on failure.

### M06 — P1: Remove tokenless public-profile methods and error-hiding prompt helper

Classification: `confirmed_unused_client_surface`. Source: [src/client/profiles.rs:81](../../crates/hinge/src/client/profiles.rs#L81), [src/client/prompts.rs:139](../../crates/hinge/src/client/prompts.rs#L139).

Status: **implemented and verified offline**; see the [implementation record](core-client-2026-11-07.md).

Acceptance criteria:

- Remove both unfiltered facade/inner methods that cannot supply required viewToken for nonempty IDs.
- Keep typed token-aware and full raw response access.
- Remove or change prompt_payload/PromptsApi::payload so prerequisite failure is a Result, instead of silently returning {}.
- Migrate examples/docs/callers; no compatibility aliases are required.

### M07 — P1: Complete selected DTO/moderation contracts from native evidence

Classification: `deliberate_subset_not_runtime_defect`. Source: [src/client/ratings.rs:361](../../crates/hinge/src/client/ratings.rs#L361), [src/client/payload.rs:67](../../crates/hinge/src/client/payload.rs#L67).

Status: **core profile/match read subset implemented and verified offline**;
see the [implementation record](profile-permission-core-2026-11-07.md). Nullable
read fields, unknown numeric IDs, full Match top-level metadata and scoped
detail/list authorization are covered. Unobserved nested content remains JSON;
normalized `Option` combines missing/null and preserves false/zero.
The [preference/profile-update follow-up](preferences-profile-core-2026-11-07.md)
now covers the selected preference read/write fields, complete editable profile
fields, user controls and conservative cache invalidation. Native write coverage
remains static-backed; no PATCH capture or exact iOS omission/clear claim is added.
The [rating/review follow-up](ratings-review-core-2026-11-07.md) implements the
selected outgoing warning decision flow, expanded incoming reads and conservative
rating outcome/cache handling. It does not claim full native moderation coverage.

Remaining acceptance criteria:

- Capture full connection detail and implemented edit/rating/review writes; incoming-response comments and separate content/chat moderation still need selected workflows.
- Confirm iOS JSON names/defaults through capture or serializer code; Swift storage names alone are insufficient.
- Preserve absent/null/false and route-specific counter/wrapper differences.
- Current iOS reaction representation changes above the existing protobuf schema; Rust already retains replacement tag 5. Trace enum/string mapping and replacement behavior before changing protocol fields or request order.
- Preserve content actions, conversation warnings and education as distinct states; bind them to current serializers/captures before exposing typed behavior.

### M08 — P2: Separate Android REST and gRPC behavior from captured iOS behavior

Classification: `missing_platform_parity`. Source: [src/client/transport.rs:221](../../crates/hinge/src/client/transport.rs#L221), [src/client/chat.rs:94](../../crates/hinge/src/client/chat.rs#L94).

Done when:

- Introduce an explicit platform choice at actual serializer/header/transport boundaries only.
- Use Android locale/ID/header conditions, Moshi omission/encoding, Wire gzip/deadline/metadata and host/port behavior backed by fixtures.
- Do not create a profile flag that only changes app identifier while sending iOS wire behavior.
- Keep native feature/account state separate from platform defaults.

### M09 — P2: Implement native proof lifecycle only with an accepted native provider

Classification: `missing_native_capability_and_unknown_enforcement`. Dependencies: M08.

Done when:

- Separate iOS App Attest key registration/assertion and Android Standard Integrity provider/token contracts.
- Use server challenge and reported expiration, cancellation/logout semantics and native error submissions.
- Keep private keys in supported native/hardware storage; no copied proof, fabricated integrity verdict, bundled WAF token or synthesized risk telemetry.
- Observe current feature treatment and legitimate lifecycle captures; backend mandatory/enforcement rules remain unknown.
- Keep platform proof separate from identity/age verification, device risk and edge state; a required identity step does not establish universal platform-proof enforcement.

### M10 — P2: Implement explicit native receive/presence/realtime lifecycle

Classification: `missing_workflow`. Source: [src/client/chat.rs:180](../../crates/hinge/src/client/chat.rs#L180).

Implemented core subset: explicit Subscribe, opt-in receive reconnects, caller-owned
foreground/network signals, context checks and shared session cancellation. No
background task or side calls. See the [lifecycle slice](chat-lifecycle-core-2026-11-07.md).
The following native lifecycle work remains open.

Done when:

- Subscribe is server streaming; Presence Connect and Realtime Open are bidirectional per retained descriptors.
- Validate cancellation, reconnect/cursor replay, token/account replacement, foreground/background and heartbeat semantics with native captures.
- Do not add health/realtime calls solely because declarations exist; select required service workflow.
- Preserve ordered send/receive and bounded buffers; unary three-second timeout is not a stream policy.

### M11 — P2: Complete chosen media and Unmatch workflows

Classification: `missing_transaction`.

Done when:

- Capture voice/file authorization, transfer, processing/transcription, commit/send, cancellation and error cleanup.
- Capture intended Unmatch separately from Hide/report/removal and stop on refusal; do not guess it from UI labels or unrelated rate/respond traffic.
- Upload URLs need scope/expiry/trust handling and dedicated transfer behavior, not ordinary API Bearer headers.

### M12 — P2: Model permissions/region/session state changes explicitly

Classification: `missing_native_state_behavior`. Source: [src/client/transport.rs:184](../../crates/hinge/src/client/transport.rs#L184).

Status: **core explicit state handling implemented and verified offline**;
see the [implementation record](profile-permission-core-2026-11-07.md). Checksum
observations, coalesced caller-requested refresh, stale/failed/unknown decisions,
account/context isolation and independent region hints are covered. This does
not claim Android lifecycle parity or a captured iOS checksum transition.

Remaining acceptance criteria:

- Record checksum-triggered permission refresh and region-header effects in both platform traces.
- Expose stale/changed permission state and implement only observed refresh dependencies; no universal startup checklist.
- A status/auth-state header is diagnostic, not an invented ban classifier; no numeric safe-request-rate claim.
- Capture held Like delivery, profile visibility restrictions and recipient filtering separately. Submission success does not establish delivery, visibility or account-wide suppression.

### M13 — P3: Remove unnecessary compatibility parsers without losing current variants

Classification: `cleanup_requires_wire_contract_choice`. Source: [src/client/auth.rs:190](../../crates/hinge/src/client/auth.rs#L190), [src/client/settings.rs:32](../../crates/hinge/src/client/settings.rs#L32).

Done when:

- Select flat OTP and current notification wrapper as canonical wire contracts if maintaining current-profile-only support.
- Keep LikeLimit variants used by different current routes, or split their wire DTOs before changing normalized API.
- Recheck all captured responses and generated API before deleting a parser/alias.
- Retained SDK code or missing route in one binary is not proof a server endpoint is removed.
- Hinge explicitly removed voice/video calling; preserve the separate Voice Notes workflow and do not revive calls from historical vendor cases.

### M14 — P3: Implement native families by selected product capability

Classification: `documented_native_backlog`.

Done when:

- Use the original 148 additional Android pairs plus three introduced in 10.12.0 (151 total), alongside the IPA capability catalogue, as a backlog rather than startup requests.
- Choose full auth/account/onboarding/content/safety/notifications/purchase/export flows with dependencies and captures.
- Track SDK/direct/native URL candidates separately from callable first-party endpoints; feature activation and remote acceptance remain unknown.
- Validate each selected workflow against the version targets above; native runtime coverage remains incomplete.
- Capture experiment/market eligibility before enabling Orbit or regional onboarding.

### M15 — P1: Model the current iOS native retry policy and request identity

Classification: `missing_native_retry_capability`. The current Rust sender
generates a new UUID per request ([transport.rs:160](../../crates/hinge/src/client/transport.rs#L160));
it does not implement the newly verified iOS production-domain policy.
The [current iOS comparison](ios-release-delta-2026-11-07.md) records direct
bindings for recommendation and attestation-challenge endpoints, and separates
the server-error branch from the unreachable-server fallback.

Done when:

- Validate selected endpoint/caller policy and native error-response headers/timing;
  keep other providers and mutation outcomes explicit. This is a capability gap,
  not authorization to retry every request.
- For the native server-error branch, match case-insensitive header lookup,
  case-sensitive strategy values, absent/unparseable maximum = zero, disabled
  handling, attempt bounds and the recorded delay formula. Preserve the UUID
  while increasing the server attempt.
- Keep unreachable-server handling separate: its client budget, delay and new
  UUID/reset server attempt have different semantics. The compiled default of
  three client retries is not proof every caller uses that default.
- Keep 401/403/422/433 refusals outside this branch. A local session-save failure
  must preserve its remote outcome and must not trigger another request.
- Verify request count, ID continuity, attempt metadata, timing and final outcome
  with offline fixtures before enabling a selected native policy. Capture any
  deliberate Rust bounds or behavior differences; do not synthesize server directives.

Dependencies: M02 and M04. Native retry handling is independent of attestation
token generation and does not establish account eligibility.

## Platform architecture boundaries

Use the existing request sender, protobuf models and client state. Add a platform
choice only where observed behavior actually diverges; a generic plugin framework
or unused abstraction layer is not required.

| Boundary | Preserve / implement | Dependencies and completion check |
| --- | --- | --- |
| Shared domain operation | Intent, explicitly supplied account/peer/content identifiers and authorization dependencies | Same action remains explicit. No hidden login, creation, telemetry or risk fabrication. Shared DTO fields are shared only when both sources corroborate the wire contract. |
| REST profile | iOS captured headers/JSON and Android native header conditions/Moshi serialization | Golden byte fixtures per platform for omission/null/false, slash escaping, content type, UUID/retry metadata and locale. Keep common HTTP mechanics and origin checks. |
| REST response/state policy | Raw server response first; platform app-side mapping, checksum/region state separately | Test Android 204 mapping or permission refresh independently; do not rewrite raw server evidence or copy Android behavior into iOS globally. |
| gRPC profile | Shared message fields, platform metadata, compression/framing/deadline and routing choices | iOS uncompressed + captured UA/deadline remains valid. Android needs Wire gzip and native call behavior. Compare outgoing envelopes and trailers with Android traffic before claiming parity. |
| Stream lifecycle | Explicit subscriptions, cancellation, reconnect, replay cursor and bounded event handling | Unary call policy is insufficient. Validate login/logout/account replacement and foreground/background transitions. Schema cardinality is known; native runtime schedule remains to be captured. |
| Native proof provider | iOS device key/App Attest vs Android Standard Integrity token provider | Supported accepted app/device identity and real provider execution are required. Server challenges and expirations drive lifecycle; proof objects are not reusable bearer tokens or software-generated stand-ins. |
| Session persistence | Existing Storage with interchangeable file/memory backends | Preserve atomic replacement, cookie expiry and complete validation. Define clone/account ownership of shared session destinations; test an old clone cannot overwrite a newly bound account's persisted state unintentionally. |
| TLS/HTTP2 stack | Secure certificate validation and measured protocol compatibility | Header/JSON parity is not fingerprint equivalence. Measure with native captures; do not disable trust checks, copy WAF credentials or fabricate integrity/risk signals. |

Android-first support cannot be delivered as changing platform/app identifiers
alone. Conversely, Android-specific gzip, null omission and retry rules must not
silently replace the iOS behavior supported by current captures.

## Native backlog beyond the 43 operations


The original Android 10.11.0 inventory records **148 additional method/path pairs**
with no documented Rust operation. The 10.12.0 refresh adds **three**, bringing
this Retrofit backlog to **151**: `GET /emoji/v1/source`,
`PATCH /orbit/configuration`, and `POST /orbit/drop`. Their models, callers,
conditions and verification limits are recorded in the
[current-version comparison](android-release-delta-2026-11-07.md); they require
explicit capability selection and current wire validation. Do not add them to
startup or conflate local store fields with HTTP payloads.

The baseline families include auth/token/logout/account lifecycle, onboarding/flows,
media/CDN, reporting and safety, verification/attestation, purchases/offers/boosts,
notification updates, consent, telemetry and additional connection/rating/content
operations. Every pair and declaration ID is retained in the machine-readable ledger;
the IPA has additional retained capabilities not safely reducible to a single exact
call. These counts are not a union of proven callable production endpoints.

The current iOS comparison adds five endpoint types: chat-insights opt-out,
ID-verification submission, pending verifications, verification consent and
personalized-view reporting. Four types have five directly bound method/path
capabilities; the PersonalizedView POST capability and its candidate literal
remain an unresolved relationship. Keep that distinction in implementation
planning. Current reaction representation changes and native retry policy
are also recorded in M07 and M15; the reaction replacement wire field already
exists in Rust.

The remaining six IPA RPC declarations are Presence Connect, Realtime
Open/Publish, and Health Check/List/Watch. They are evidence of retained contracts,
not proof all must be opened during startup. Implement only services required by the
selected native feature and validated call chain.

For each chosen capability: identify its native caller and feature conditions,
record legitimate UI behavior, capture the complete dependency chain and errors,
map exact wire fields and transformations, implement with bounded local validation,
and assert no extra request or automatic retry. Purchases, messages, ratings and
account mutations must be intentional operations, not test probes or inventory replay.

## Targeted capture checklist

Use iOS 10.11.0 / captured build 11694 or Android 10.12.0 / 168201331 as the
currently checked target. Record the actually installed version/build and
distribution variant before capture; if a newer release appears, repeat the
release comparison instead of silently assigning its traffic to these targets.

| Capture | Resolves | Minimum success evidence |
| --- | --- | --- |
| Current traits/detail routes | Old path/DTO mismatch and unvalidated detail helpers | Exact current method/path, query/header conditions and nonempty normal/edge response variants; no automatic fallback. |
| Same-install re-login and assertion expiry | Native trust lifecycle and state reuse | Latest server expiration, native key/install/session changes and exact challenge/proof requests. Refresh timing does not alone prove all backend enforcement. |
| Android cold start/login plus chosen reads/writes | Real Android profile and call dependencies | Native headers/locale/IDs, Moshi bytes, cookie behavior, region/checksum effects, gRPC compression and actual treatment. Avoid synthesizing a false native integrity result. |
| Incoming chat, reconnect and lifecycle transitions | Stream scheduling and replay correctness | Initial request, half-close/bidirectional behavior, server messages/errors, cursor replay, cancellation and foreground/background timing. |
| Reply edge cases and frozen/restricted conversations | Product versus protocol semantics | Most-recent message/reply-to-reply behavior and real refusal/permission outcome. Official help describes UI restrictions, not proof of an undocumented server rule. |
| Emoji and reaction replacement | Current domain-to-wire mapping and state transitions | Label add, replace and remove actions on an existing reaction; inspect emoji and replacement tag 5, resulting events and refusal outcomes. Do not invent a remove-before-add sequence. |
| Naturally occurring native server errors | Current response-directed retry scheme | Record strategy/max headers, UUID reuse, attempt progression and timing. Exercise failure branches with offline fixtures; do not induce live errors or replay mutations as probes. |
| Chosen edit/moderation workflow | DTO subset and local decision branches | Native field names/defaults, harmful-text result and explicit user-confirmation/error behavior. |
| Intended media transfer/Unmatch | Missing transactions | Authorization, upload/commit/send or exact end-rating operation, resulting events and cleanup; distinguish Hide/report/removal. |

Record version/build/platform, timestamp/timezone, start/end boundaries and any
unrecorded app use. Keep raw HARs/flows/private IDs/proofs out of the repository;
share sanitized schemas, offsets, hashes and fixture values instead. No direct live
Hinge request was sent during this review.
