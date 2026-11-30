# Native client architecture, evidence and modernization plan

Reconciled on **7 November 2026** against the supplied Android APKM, iOS IPA,
three HTTP HARs, the native chat capture and the current Rust checkout.
This is the current entry point. Earlier reports are evidence appendices and
historical checkpoints; their older implementation-status statements do not
override the reconciled status here.

The aim is faithful protocol and lifecycle behavior: correct requests, payloads,
authorization scope, ordering, response handling, state and security boundaries.
Matching headers alone is not native-client parity. A declaration alone does
not establish production use, and client artifacts do not expose the complete
backend implementation or its enforcement policy.

Release targets were rechecked on **7 November 2026**: **iOS 10.11.0** in
Apple's US/India/UK listings, and **Android 10.12.0 / 168201331** in the inspected
APKMirror release. See the [release refresh](native-release-refresh-2026-11-07.md)
and [Android version comparison](android-release-delta-2026-11-07.md).
The original Android 10.11.0 and IPA 10.6.0 catalogues below remain version-scoped
baselines. A readable **iOS 10.11.0 / 11694 IPA** is now identified alongside
the matching captures; its [version comparison](ios-release-delta-2026-11-07.md)
records the refreshed static scope. These reports do not claim full current-client
parity or a device-independent worldwide Android rollout.

## Reading map

| Document | Purpose |
| --- | --- |
| This report | Unified architecture, reconciled conclusions, platform differences and validation boundaries |
| [Release refresh](native-release-refresh-2026-11-07.md) | Current version targets, artifact availability, verified deltas and remaining release coverage |
| [Android version delta](android-release-delta-2026-11-07.md) / [iOS version delta](ios-release-delta-2026-11-07.md) | Fresh version-scoped extraction and source/byte comparison with the original native artifacts |
| [Implementation roadmap](implementation-roadmap-2026-11-07.md) | Current-code findings, disposition of all 43 documented operations, dependencies and completion criteria |
| [Chat/messaging core](chat-messaging-core-2026-11-07.md) | Explicit native Subscribe, account/session checks, minimal chat requests and offline transport verification; native lifecycle remains uncaptured |
| [Receive lifecycle core](chat-lifecycle-core-2026-11-07.md) | Opt-in bounded reconnects, caller signals, shared receive-session cancellation and literal refusal handling; native timing/acceptance remain qualified |
| [Architecture research](native-architecture-research-2026-11-07.md) | Primary upstream documentation/source for libraries and mechanisms actually found in the artifacts |
| [Public engineering research](public-engineering-research-2026-11-07.md) | Dated company/engineer disclosures, second-degree contribution chains, safety states and their native-evidence limits |
| [Android independent validation](android-validation-2026-11-07.md) | APK/DEX/source rechecks, direct telemetry discovery, dependency evidence and limits |
| [iOS independent validation](ios-validation-2026-11-07.md) | Mach-O byte checks, Swift/protobuf reconstruction, signature, HAR chronology and architectural evidence |
| [Android HTTP](android-http-api-2026-11-06.md) / [IPA HTTP](ipa-http-api-2026-11-07.md) | Exhaustive catalogues within their explicitly bounded extraction scopes |
| [Android chat](android-chat-contracts-2026-11-06.md) / [IPA chat](ipa-chat-contracts-2026-11-07.md) | Message fields, errors, streaming definitions, adjacent media and connection workflows |
| [Android security](android-transport-security-2026-11-06.md) / [IPA security](ipa-transport-security-2026-11-07.md) | Detailed transport/auth/proof construction and provenance |
| [Validation manifest](captures/unified-2026-11-07.validation.json) | Reproducible counts, checks, source identities and report hashes |

## Evidence rules and source identity

Use four distinct statements: **observed on the wire**, **established by compiled
client behavior**, **inferred architecture**, and **unresolved**. Combine evidence
only for the platform, version and operation it actually covers. Current upstream
documentation explains mechanisms; it does not replace first-party configuration.
Unofficial Hinge SDKs are not evidence for this report's architecture decisions.

| Source | Identity | What it establishes |
| --- | --- | --- |
| Android APKM | 10.11.0 / 168201321; SHA-256 `a346d8b546a999678414ffc84123cc9478ed310242a7d803f8d0daf4fdd804dd` | DEX declarations, generated JSON/protobuf adapters, concrete first-party setup/call chains, resources and bundled dependency metadata |
| Android release refresh | 10.12.0 / 168201331; SHA-256 `d27f4189ba45100577153adce1d44f79343dc4d1c1a1a4d038eb8ef4f1b424df` | Version comparison adds three HTTP declarations and eight generated adapters; see the separate current-version catalogue and delta |
| iOS IPA | 10.6.0 / 11691; SHA-256 `ebc32f07074f4e1c9f60352cc0e9c1bd80e7f70ff92bbad54da32a3ea158dee4` | Readable ARM64 code, Swift descriptors, native request builders, protobuf name maps and RPC descriptors |
| iOS release refresh | 10.11.0 / 11694; SHA-256 `d6ef17ef20b20f9770dff25eb9c5d5bd7284a6495b3b46904b3d9ccd9c841bd7` | Current readable ARM64 binary; separate version comparison preserves old offsets and identifies new evidence |
| Original HTTP HAR | 10.10.1 / 11695; 87 entries | Actual HTTP payloads, responses, headers and overlapping chronology for that session |
| Reinstall + continued HTTP HARs | 10.11.0 / 11694; 86 entries included in a 267-entry continuation | Initial cookie issuance, conditional install registration, request metadata, cookie renewal and foreground/cold-start observations |
| Native chat capture | iOS 10.11.0 / 11694 | 23 completed application RPCs; text/reply, reaction, typing, read, history and conversation operations; separate stream observations |

The Android split signatures validate internally with a common signer. The
signer's official-release identity was not independently authenticated. Both
inspected IPAs have `cryptid = 0` and **fail local signature verification**.
Their content is identified by hash, not certified as untouched App Store
releases. Original 10.6.0 offsets and conclusions are not silently reassigned
to the current 10.11.0 artifact.

The HTTP corpus contains **354 unique requests**, not 440: the reinstall's 86
requests overlap the continued 267. Normalize timestamp, method and full URL
before joining. Per-operation counts in the older generated parity tables use
the original 87-entry HAR; the roadmap records the combined corpus. Zero in an
older table therefore does not mean zero in all supplied captures.

## Architecture visible from the clients

The clients contain several cooperating transports and state machines. The
following diagram describes client-visible boundaries, not a proven deployment
diagram of backend processes or databases.

```mermaid
flowchart TD
    UI[Explicit user operation] --> DOMAIN[Feature repositories and interactors]
    DOMAIN --> REST[JSON REST request construction]
    DOMAIN --> CHAT[Chat RPC construction]
    DOMAIN --> MEDIA[Media authorization and transfer workflow]
    STATE[Account / install / session / feature state] --> REST
    STATE --> CHAT
    REST --> API[Hinge REST API origin]
    CHAT --> GRPC[Chat / presence / realtime gRPC origins]
    LIFE[Authenticated foreground and expiry work] --> PROOF[Platform proof repository]
    PROOF --> NATIVE[Apple App Attest / Google Play Integrity]
    PROOF --> API
    API --> RESPONSE[Permission checksum / region / cache observations]
    RESPONSE --> STATE
    OBS[Actual app observations] --> TELEMETRY[Separate telemetry exporters]
    TELEMETRY --> INGRESS[Metrics and OTLP ingress]
    RISK[Incognia / identity and liveness integrations] --> VENDOR[Separate provider workflows]
```

### iOS composition

Swift module/type evidence shows feature Core models and repositories,
`ApiCore` endpoint abstractions, `Networking` request/auth/error machinery,
login orchestration, permissions, attestation, chat and distinct storage
interfaces. `LoginInteractor` depends on authentication, configuration,
permissions and app-integrity collaborators. This is evidence of composition,
not proof that every dependency runs on every login.

Normal REST construction uses Foundation `URLSessionConfiguration.default`.
The inspected session retains default cookie handling and configures a
30-second resource timeout. The request builder starts with a 60-second request
timeout and permits an override. These layers are different from Rust's
10-second connect and 30-second total limit. The auth scheme supplies Bearer
credentials and install state; preauth requests are a separate construction
case. Optional providers determine some headers, including the WAF value.

The fresh 10.11.0 comparison also identifies the production `HingeDomain`
retry scheme. Server-error responses can direct retries through
`X-Hinge-Retry-Strategy` and `X-Hinge-Max-Retries`; an absent/unparseable maximum
permits no server-directed retry. That branch preserves its request UUID and
increments the server attempt. A separate unreachable-server fallback consumes
the client retry budget and creates a new UUID. This source capability is a
remaining parity item, with caller selection, outcome safety and actual native
timing to validate before adopting it. The captured retry-attempt-zero traffic
alone cannot establish those transitions.

Native chat uses Swift gRPC/NIO and SwiftProtobuf-generated contracts, separate
from URLSession JSON. Generated method descriptors distinguish unary,
server-streaming and bidirectional calls. Captured 10.11.0 traffic, rather than
the older IPA alone, determines the current Rust unary wire profile.

In 10.11.0, `ChatCore.ChatGRPCClientWrapper` and
`GRPCModule.ChatGRPCClient` replace the composition around `ChatManager` and
`GRPCModule.ChatService`, whose type/protocol names are absent from normalized
current reflection. The Core wrapper retains callback, account/lifecycle
and optional secure-store collaborators; the transport client retains generated
NIO/Subscribe-stream machinery, host and port. The generic wrapper gains
connection telemetry with a network monitor, service/port and last transport
error. These are composition observations, not proof of extra required network
calls. See the [iOS version delta](ios-release-delta-2026-11-07.md).

Persistent attestation state includes a generated/registered key identity and
assertion expiration. Repositories distinguish incomplete registration,
backend-missing key, expired assertion and still-valid assertion. Filesystem,
flexible storage and secure-store/keychain collaborators also appear in the
Incognia integration. Their existence does not reveal backend scoring rules.

### Android composition

Concrete generated provider wiring separates authenticated/preauth REST,
metrics, native gRPC, telemetry and integrity clients. App/fragment and generated
initializer evidence supports Dagger/Hilt/AutoDagger composition. Retrofit
declarations describe HTTP capabilities; Moshi adapters establish JSON names
and constructor/null/default handling more directly than stored Kotlin fields.
Coroutines, state/lifecycle collectors and channels coordinate asynchronous
work and streaming. None implies a serialized startup checklist.

OkHttp interceptors and wrappers add account/install metadata, observe response
checksums/region, generate request IDs and carry retry context. The inspected core Android builders retain `NO_COOKIES`; current Rust automatic
cookie persistence is an iOS-profile behavior. This does not establish all
provider/SDK cookie policies. Some responses
are transformed locally: the inspected Android client maps 204 to 200, and a
specific caught malformed/EOF response becomes a synthetic 500. These are native
app-visible behaviors, not evidence that the server transmitted those statuses.

Wire gRPC has its own client setup, metadata, routing, compression, streaming
and retry handling. Attestation has a separate manager/provider cache and an
authenticated foreground job with a stored expiration. Logout cancels its job
and clears that expiration. The actual remote feature treatment is unknown.

### Library identities: what is actually known

| Component | Evidence and bounded identity | Consequence |
| --- | --- | --- |
| Android OkHttp | Compiled fallback User-Agent reports 5.5.0; concrete first-party clients use it | Inspect each builder/interceptor; do not assume one shared client policy |
| Android Wire | `wireVersion` identifies **7.1.0** | Generated adapters and client implementation explain framing and streaming APIs |
| Android Retrofit / Moshi | Concrete declarations, setup and generated adapters; exact versions not independently recovered | Their contracts matter; do not substitute today's latest defaults for compiled behavior |
| Android Play Integrity | APK `integrity.properties`: **1.6.0** | Standard provider/token flow is distinct from JSON generation |
| Android Firebase Auth / reCAPTCHA | APK properties: **24.2.0 / 18.6.1** | Alternate phone/provider verification is distinct from first-party Hinge attestation |
| Android OpenTelemetry | SDK/API/exporter/sender metadata **1.63.0**; contrib disk components **1.58.0-alpha** | A separate protobuf telemetry transport exists outside the Retrofit inventory |
| iOS Swift gRPC/NIO | Native types and captured UA `grpc-swift-nio/1.27.0` | The UA is capture-version evidence; transitive package constraints are not exact embedded versions |
| iOS SwiftProtobuf | Generated descriptors/name maps and unknown-field storage | Stored fields, protobuf wire fields and JSON contracts remain distinct |
| iOS Incognia | Bundle metadata **6.33.1**, plus actual initialized/account-associated integration | Device-risk integration is real; enabled server rules remain unknown |
| iOS FaceTec | Bundle metadata **10.1.9**, separate liveness/verification subsystem | Not an alternative implementation of App Attest |
| iOS retained Sendbird | Chat SDK **4.39.10**, Auth SDK **1.2.0** in the older IPA | Retention does not make it the selected stack in the newer chat capture |
| iOS analytics | Firebase/Google measurement **12.18.0**; AppsFlyer marketing version **1.0**, build **7.0.2** | Preserve both version fields; SDK presence alone does not establish active traffic |

Exact metadata entries, hashes and source locations are in the independent
validation appendices. The native artifacts' dependency versions and current
upstream versions are deliberately not conflated.

## Backend picture: established surface and inference boundary

| Client-visible surface | Direct evidence | What remains unknown |
| --- | --- | --- |
| REST `prod-api.hingeaws.net` | Auth, identity, permission, profile/feed/rating and other declared/captured families | Gateway topology, application language, databases, queues and deployment model |
| `chat`, `presence`, `realtime.hingeprod.net` | Separate RPC clients, paths and metadata; routing/port configuration | Whether they are separate deployments, shared frontends, or feature-dependent routes |
| Cloudflare edge | Actual response headers and `__cf_bm` issuance/renewal | WAF/bot policy, scoring inputs, enforcement threshold and cause of any refusal |
| Metrics and OTLP ingress | Separate first-party endpoint/configuration chains | Server ingestion pipeline, storage, sampling decisions and production activation of every exporter |
| Media/CDN authorization | Native token/upload/content families and file payload contracts | Complete current transaction order, signed-URL lifetime and error recovery until captured |
| Device proof submissions | First-party challenge/attest/assert or challenge/verify clients | Exact account/action enforcement, remote verdict policy and trust-state binding |

The 354 de-duplicated HTTP responses all retain `Server: cloudflare`,
`CF-Cache-Status: DYNAMIC` and `X-Envoy-Upstream-Service-Time`. These are observed
edge/proxy signals. Private client cache policy and validators remain meaningful
alongside dynamic edge caching. Neither the timing header nor a hostname reveals
the upstream application language or database.

An AWS-looking hostname is not proof of EKS, Lambda, API Gateway or any specific
AWS service. A public library fork is not proof of the backend language or
current deployment. A common Bearer token across surfaces demonstrates credential
reuse in those calls, not the internal implementation of authorization.

The [public engineering supplement](public-engineering-research-2026-11-07.md)
adds independently attributed context: internal gRPC conventions, a scoped
Ray Serve/MLflow/Grafana model platform, and role-specific Go/Kafka/PostgreSQL
accounts. These are reported engineering facts with dates and team boundaries.
They do not bind the captured REST/chat endpoints to a language, database or
specific deployment. Public contribution chains also identify a custom Swift
telemetry exporter and Android AutoDagger initialization library retained in the current
artifacts. Their exact versions, activation and compiled equivalence remain
separate questions.

### Newly established direct telemetry paths

The original Android 10.11.0 Retrofit catalogue contains **191 declarations /
184 unique method-path pairs**. The [10.12.0 refresh](android-release-delta-2026-11-07.md)
contains **194 / 187**, adding emoji and Orbit routes. A separate concrete
provider/exporter chain establishes these
additional **non-Retrofit** static contracts:

| Sender | Path | Body/selection |
| --- | --- | --- |
| Log exporter | POST `/v1/logs` | Protobuf, `application/x-protobuf` |
| Trace exporter | POST `/v1/traces` | Protobuf, `application/x-protobuf` |
| Metric exporter | POST `/v1/metrics` | Protobuf, `application/x-protobuf` |

Configuration selects `client-telemetry.hingeprod.net` or
`client-telemetry-preauth.hingeprod.net`; a separate token provider can supply
Bearer metadata; this is not established as the ordinary Hinge API bearer. The validated chain is recorded in the Android appendix.
The inspected response worker accepts success and closes it, or reports an
export failure; this does not establish consumption of every OTLP response field.
Exact runtime attributes, batching, compression and activation are unobserved.
These are not added to the Retrofit total or to the Rust application API.

This separates JSON product analytics, metrics REST, OTLP transport and risk/
attribution SDKs. None is evidence for manufacturing UI events to make an SDK
look trusted. A future telemetry integration must describe observations the
SDK actually makes and use the correct independent contract.

## Reconciled protocol and lifecycle findings

| Topic | Supported conclusion | Implementation consequence |
| --- | --- | --- |
| Fresh-install login | Reinstall capture: login config → SMS initiation → install registration → OTP; independent telemetry overlaps | Register only unknown installations before OTP; do not replay every startup call |
| iOS cookies / current Rust | Initial config response issues `__cf_bm`; later responses renew it; applicable cookie survives cold restart | Keep iOS automatic matching/expiry and persistent-cookie session storage; inspected Android core clients use `NO_COOKIES`, so an Android profile needs its own validated policy |
| Request IDs | Original 10.10.1 capture has none; captured 10.11.0 requests have unique IDs and retry attempt 0 | Version-scoped parity, not a universal historical invariant; exclude transient IDs from authorization/cache identity |
| Public reads | Current captures use POST with source-scoped IDs/view token | No speculative GET fallback or token lookup traffic for unknown IDs |
| Caching | Server freshness/ETags and 304 occur; authorization context matters | Reuse matching cache, preserve validators, reject unmatched 304 without a fallback request |
| Chat transport | Completed newer application traffic is HTTP/2 gRPC | Keep native gRPC as selected Rust stack; retained old SDK code does not justify restoring Sendbird |
| Subscribe / Presence / Open | IPA descriptors establish server-streaming / bidirectional / bidirectional respectively | Explicit Subscribe and opt-in bounded receive lifecycle are implemented; native scheduling/acceptance, replay, presence and realtime transport remain open |
| Android gRPC | Wire 7.1.0 compiled configuration supports gzip framing, metadata and distinct timeouts | A future Android profile must include framing/behavior; changing platform headers is insufficient |
| HTTP 433 | This IPA maps it to `repeatRequestForbidden`; 422 maps to `flagged` | Preserve status/body/headers; neither the name nor a successful read diagnoses a ban or deduplication cause |
| Permissions | Dedicated permission/checksum consumers exist; account capabilities are separate | Model capability state explicitly; keep opaque identifiers and unknown cases |
| Attestation timing | First-party flow is conditional/background/expiry-driven; reads can precede new proof | Do not turn the whole app into a mandatory proof-first sequence; indefinite optionality is unproven |
| User traits | Native `/user/v2/usertraits` differs from current `/user/v2/traits` and its DTO | Validate route and complete response categories together before replacement; no fallback probe |

## Security and proof boundaries

iOS uses Apple App Attest: device-generated key, registered key identity,
challenge-bound attestation and later assertions. Android uses a Google Standard
Integrity provider and sends its token to `/attestation/v1/android/verify`.
The Android first-party code passes the challenge into `requestHash`; do not
insert an extra hash merely because generic vendor examples do so. Platform
SDK guidance and first-party protocol construction answer different questions.

Android's feature-gated foreground/cache behavior and iOS's cached registration/
expiration explain asynchronous exchanges. They do not reveal whether a backend
requires recent success for a particular account or action. Error-report bodies
without a proof are not evidence of accepted attestation. Optional Google verdict
features such as device recall are not established Hinge integrations.

The captured Hinge expiration is application trust-state evidence, not a claim
that an Apple assertion object is a reusable bearer token for 24 hours. The
reinstall/cold-start observations occurred inside a prior reported trust window.
Same-install re-login and expiry behavior remain distinct missing observations.

TLS trust anchors, certificate pinning, Certificate Transparency and HTTP/2/TLS
fingerprints are separate. Neither an absent pin set nor a pinning class in a
bundled SDK proves the app-wide policy. No fingerprint equivalence was measured.
Native proof requires an accepted platform/app execution path; ordinary Rust
serialization does not supply that identity or a substitute private key.

The initial review reproduced session-load errors being ignored, HTTP outcomes
being obscured by local saves, plaintext REST origins and credential Debug leaks.
The [first core implementation slice](core-client-2026-11-07.md) fixes these and
removes misleading tokenless/error-hiding helpers (M01–M04/M06). These were client
correctness/security defects, not established causes of account restrictions.

## What to retain, replace, remove or defer

The [roadmap](implementation-roadmap-2026-11-07.md) is the detailed disposition
ledger. Apply these decision rules consistently:

- **Retain** positively captured native gRPC, scoped POST public reads, conditional
  caching, flat OTP parsing, actual cookie lifecycle and opaque diagnostics.
- **Replace after validation** the traits route and model together; expand partial
  profile/preferences/moderation workflows from actual construction and traffic.
- **Remove dead SDK APIs** that cannot perform their advertised operation, plus
  unused compatibility plumbing after corpus checks. This is a local API decision,
  not a declaration that Hinge's server removed a route.
- **Keep removed Sendbird runtime out of the selected stack**. Its older IPA
  retention does not prove global server retirement, nor does that uncertainty
  require maintaining an unused parallel implementation.
- **Defer writes with incomplete transactions**: media transfer/commit, Unmatch,
  account lifecycle and native proof integration need their exact workflows.
  Static response models do not implement them.
- **Preserve distinct current wire aliases**: some alternative counter names
  belong to different currently observed endpoints, not obsolete compatibility.

Transport/session hardening and dead-helper removal are implemented. The
[second core slice](profile-permission-core-2026-11-07.md) implements selected
profile/match read models and explicit permission state, with source-backed
metadata and offline request-count checks. Uncaptured detail transactions and
native lifecycle behavior remain qualified. The
[preference/profile-update slice](preferences-profile-core-2026-11-07.md) adds
sparse edits, user controls and dependent cache invalidation; its uncaptured
PATCH flows remain static-backed. The
[rating/review core slice](ratings-review-core-2026-11-07.md) adds explicit warning
decisions and rating outcome/cache handling. These changes do not add native
review/skip/respond transaction evidence. Broader stream/media/platform capabilities
are added only when the chosen product flow needs them. Each task needs a bounded contract, a meaningful offline check and a
specified native observation where static evidence is insufficient.

## Native capture and validation programme

| Capture/work item | Exact uncertainty to resolve | Evidence required before implementation |
| --- | --- | --- |
| Same-install re-login | Does app proof/key/expiration change on reauthentication? | Complete normal login trace with stable version/device/install, timestamps and latest proof expiry |
| Crossing proof expiry | Foreground timer versus expired cold start; assertion-only versus registration recovery | Trace spanning the latest actual expiry; no clock changes; distinguish a renewal that moves the deadline |
| Android normal use | Actual flags, headers, serialization, retries, gzip and response transformations | Android app/version + raw HTTP/2 bodies/headers; separate preauth, authenticated and provider traffic |
| Receive/presence/realtime | Inbound variants, heartbeat versus typing, cursor replay, cancellation, reconnect and account switch | Continuous stream frames/trailers across one labelled lifecycle action at a time |
| Media | Authorization, transfer, processing/transcription, commit, cancellation and failure cleanup | A complete user-selected media transaction across relevant hosts; no synthetic upload probes |
| Unmatch / Hide | Distinct actions and their actual REST/RPC payloads | Labelled normal action and its responses; do not infer from disappearing conversations |
| Traits | Current path, identity/preference category wrapper and empty/optional cases | Ordinary native settings/traits read with full response; no broad route guessing |
| Moderation/permission changes | App decision versus server refusal; checksum refresh deduplication | A naturally encountered state transition; do not manufacture harmful content or restrictions |
| Telemetry | Actual exporter routing, envelope, compression and treatment | Broader host coverage and real lifecycle observations, separately classified from API dependencies |

Keep originals private. Preserve start time, duration, HTTP/2/gRPC framing,
duplicate headers, trailers, bytes and platform/version metadata. Label UI actions
and distinguish cached reads from network calls. A trace filtered to one REST
host cannot rule out gRPC, provider or telemetry traffic elsewhere.

Validation must compare method/path/query, conditional headers, exact body types,
null/omission and enum semantics, protobuf presence/oneofs, response wrappers,
trailers/errors, side effects and request count/order. Byte equality is decisive
where the encoding is deterministic; set comparison is appropriate only where
ordering is demonstrably irrelevant. Unknown fields and original payloads must
remain inspectable. A passed fixture proves the exercised contract, not future
server acceptance or unrestricted account eligibility.

## Validation completed and practical limits

The independent appendices record fresh extraction and checks against actual
artifact bytes, not just agreement among reports. The original Android extraction
retains 191/184 HTTP declarations/pairs, 542 adapters and 1,941 keys; the separate
10.12.0 extraction retains 194/187, 550 adapters and 1,961 keys. iOS checks cover
3,188 field/case records, 1,408 raw typerefs, 152 protobuf map entries, 11 RPC
descriptors, 25 security ranges and the status dispatch mappings. The full Swift
reflection reproduces 9,473 descriptors / 33,568 fields.

These totals measure different things: IPA's 187 endpoint **types** and 191
method **capabilities** are not equivalent to Android's unique method-path
pairs. No percentage of complete app parity is justified by dividing them.
Dynamic paths, provider internals, native libraries, feature treatment,
server-directed flows and runtime values remain bounded gaps. Source references,
hashes, extractor checks and loopback reproductions make the conclusions
reviewable; they do not authenticate the IPA or substitute for missing traffic.

This reconciliation changes documentation and evidence tooling. Remaining
runtime modernization is explicit in the roadmap; no app execution, live Hinge
request, account mutation or proof-provider bypass is part of validation.

The consolidated integrity/coverage checks can be repeated offline:

```sh
rtk proxy python3 -B research/hinge/tools/validate_native_reports.py --self-test
rtk proxy python3 -B research/hinge/tools/validate_native_reports.py
```

Supply `--apkm`, `--ipa` and `--android-sources` to additionally recheck the
original archive/split bytes, packaged version entries and the cited private
Android source ranges. These switches do not execute either app or contact a
service. Detailed extraction/byte-dispatch reproductions remain documented in
the independent appendices.
