# Independent iOS evidence reconciliation — 7 November 2026

The supplied IPA and the three HTTP captures support the existing model, chat
and security inventories within their stated scope. Fresh extraction and direct
byte checks reproduced the reported contracts. The largest remaining risks are
interpreting static presence as active behavior, conflating different app versions,
and treating successful reads as proof that platform verification never matters.

This report validates source evidence and identifies implementation decisions it
can support. It does not claim full native parity. The
[machine-readable validation](captures/unified-2026-11-07.ios-validation.json)
contains exact counts, per-HAR timing evidence, interpretation corrections and
remaining capture criteria.

## Source identity and independent checks

| Source or check | Result | Practical limit |
| --- | --- | --- |
| Supplied IPA | 10.6.0/build 11691, ARM64, cryptid0 | Older than the10.10.1 / 10.11.0 captured apps; do not transplant all defaults |
| IPA SHA256 | `ebc32f07074f4e1c9f60352cc0e9c1bd80e7f70ff92bbad54da32a3ea158dee4` | Identifies this supplied archive, not an authenticated App Store origin |
| Main executable SHA256 | `5b2617a420359f9ecb16fa7c5919f306ff305d9658a05c4cb0e637289089038a` | Extracted binary is byte-identical to the archive member |
| Whole bundle scan | All 15 published Mach-O member hashes match archive bytes; 12 framework Info.plists hashed | Includes the standalone compatibility dylib, which is outside bundle-executable-only counts |
| Strict local code signature | Fails, reproduced independently | Does not identify what changed or establish malicious changes |
| Fresh Swift extraction | 9,473 descriptors/33,568 fields; full private output byte-identical | Includes UI/SDK/infrastructure metadata, not all wire models |
| Public Core model catalogue | 618 types/3,188 fields or cases | All 3,188 names/flags and 1,408 raw type references checked directly against the binary |
| Protobuf name maps | 152 entries/names across55 contracts | Tag/name metadata agrees; field encoding/presence still requires decoder/adapter/capture evidence |
| Generated RPC descriptors | All 11 path literals and call-type stores checked directly | Retained methods do not prove live invocation or feature treatment |
| Security evidence | All 25 published binary-range hashes match | Byte provenance alone is not a proof of all high-level semantics |
| Additional nominal descriptors | 15 types independently checked, including 21 NetworkError cases,32 Permission cases and AppAttest state/repository | Stored native state and wire JSON remain distinct |
| Reproduction | HTTP JSON/Markdown, chat JSON and Core model JSON reproduce byte-for-byte from freshly extracted reflection | Standard-library extractors remain bounded analyses, not full decompilers |

The detailed source references remain in the [HTTP](ipa-http-api-2026-11-07.md),
[model](ipa-models-2026-11-07.md), [chat](ipa-chat-contracts-2026-11-07.md),
[transport/security](ipa-transport-security-2026-11-07.md) and
[earlier security](ipa-10.6.0-analysis-2026-11-06.md) reports.

## Native architecture and library ownership

The IPA exposes multiple collaborating layers, rather than one universal HTTP
client. The selected architecture catalogue adds **41 native types and 226
stored-field names checked directly against binary metadata**, with raw type
references retained in the validation JSON. These are composition relationships;
metadata alone does not establish every call order or runtime branch.

| Layer / actual retained type | Direct dependency evidence | Implication for modernization |
| --- | --- | --- |
| Login screen composition | `Hinge.LoginPresenter` has router/interactor; `LoginWireframe` supplies repositories and providers; `LoginInteractor` stores Auth, LoginConfigs, Configs, Permissions, Player, Preferences, Prompts and `AppIntegrityProvider` | Preserve explicit workflow dependencies and configuration-selected auth; a single OTP route is only a subset of native login |
| Generic REST request | `Networking.Request` at file offset `0x2815078` stores UUID, Endpoint, method, optional resourceId/queries/body/timeout, headers and cache policy | Typed endpoint capability, request instance and cached domain model are distinct units; retain original transport diagnostics |
| REST execution | `Networking.Network` at `0x2814dd0` stores URLSession and reachability provider; the inspected factory/initializer are referenced by hashed security ranges | Native Foundation session behavior must be assessed separately from gRPC/NIO behavior |
| REST authentication | `ApiCore.HingeAuthScheme` at `0x2817a84` stores optional SecureDataStore; compiled code checks credential/install state and writes Bearer/Install headers | Auth state is supplied by secure storage, not inferred from every request being a login request |
| Auth repository | `AuthCore.AuthRepository` at `0x2828edc` stores network, secure/flexible/filesystem stores, reachability, queues and deduplicated authentication/validation tasks | Session replacement, cancellation and deduplication are real native concerns; exact retry and invalidation policies still need call-site/runtime evidence |
| App/session state | `SessionCore.SessionRepository` at `0x2829e88` stores flexible storage, session UUID, resetter, background-task and metric providers; AppStateRepository has a synchronized state | Analytics/session rotation and authentication/token lifecycle are not interchangeable |
| Persistent configuration | `ConfigsCore.ConfigsRepository` at `0x284fa54` has filesystem, cacheKey, current config, observers and deduplicated fetch | Static route retention does not establish enabled treatment; config caching can explain different native branches |
| Feature treatment | `ABTesting.SplitTreatmentProviderFactory`, `SplitTreatmentService` and `ImmediateTreatmentService` retain Split client/factory, assigned-treatment cache and queues | Preserve the distinction between bundled flags, cached treatment and the actual remote value; do not mark every retained feature mandatory |
| Event coordination | `Registry.Registry` stores topics/subscriptions and a synchronization queue; LifecycleRepository defines active/background/inactive and app transition events | Lifecycle-driven side work is separate from the dependencies of an explicit API operation |
| Chat domain adapter | `ChatCore.ChatManager` at `0x282ca28` stores native chat service, keychain, lifecycle/player repositories and receive callback | Application chat state and wire protobuf are separate models; handle unsupported variants and unknown fields deliberately |
| Chat transport wrapper | `GRPCModule.ChatService` at `0x282d0b4` owns a generated ChatServiceNIOClient through GRPCClientWrapper; wrapper at `0x282d158` stores EventLoopGroup, GRPCChannel, health service, retry policy, lifecycle, active call and access queue | Streams need ownership, cancellation, health/retry and lifecycle state, beyond compiling a service signature |
| Presence/realtime | Presence owns the analogous bidirectional wrapper; RealtimeTransport at `0x282d8e0` has EventLoopGroup/channel/generated client/optional bidi call | Realtime and chat Subscribe are distinct native service surfaces |
| Realtime routing | `GRPCModule.ChannelRouter` at `0x282d64c` is an actor with subscriptions and lastSequenceNumbers; `RealtimeChannel` exposes AsyncStream envelope/status continuations and cancellation | Resume sequencing and cancellation are native design concerns; their complete protocol behavior remains to be captured |
| App Attest | AppAttestationRepository stores DCAppAttestService, app state, filesystem/network, registry, queues, status, expiry task and deduplicated proof task | Device-key state and proof refresh are a separate synchronized lifecycle, not a header injected by every normal REST call |
| Native storage | DataStores.Filesystem wraps FileManager with cache/appSupport directories; FlexStorage wraps UserDefaults suites; Keychain/KeychainWrapper implement SecureDataStore with a service name | Match credential confidentiality, scope and lifecycle; byte-compatible session JSON is not equivalence to native keychain or device-bound keys |

```mermaid
flowchart LR
    L[Login Presenter and Wireframe] -. stored dependencies .-> I[Login Interactor]
    I -.-> A[Auth and configuration repositories]
    A -.-> R[Networking Request and Endpoint]
    R --> N[Networking Network]
    N --> U[Foundation URLSession]
    C[ChatCore ChatManager] -.-> S[GRPCModule ChatService]
    S -.-> W[GRPCClientWrapper]
    W -.-> G[Generated NIO client and GRPCChannel]
    W -.-> H[Health lifecycle and retry policy]
    G --> P[SwiftProtobuf messages over HTTP/2]
    T[AppAttestationRepository] -.-> D[DCAppAttestService and native key state]
```

Dashed arrows show retained composition. Solid REST execution/native-proof
connections additionally have the inspected call-chain/capture evidence in the
security and chat reports. The diagram is not a startup sequence or a claim that
all account types instantiate every component.

### Libraries with version evidence

The following versions are read from **actual framework Info.plists inside the
supplied archive**; each plist hash is retained in the JSON. They identify bundle
metadata claims despite the IPA's invalid signature. Bundle presence is weaker
than a traced initialization or active request.

| Library | Bundled metadata | Evidence level / useful boundary |
| --- | --- | --- |
| Incognia / IncogniaCore / IncogniaTrial | 6.33.1 | Bundled; the first-party IncogniaService initializer and account association were separately traced. The inspected initializer disables SDK location. Server scoring and data retention remain unknown. |
| FaceTecSDK | 10.1.9 | Bundled liveness/verification SDK. Native selfie routes/models are separate from App Attest and do not establish every enrollment/verification step. |
| SendbirdChatSDK / SendbirdAuthSDK | 4.39.10 / 1.2.0 | Legacy stack remains bundled in this older artifact. The newer gRPC capture determines the current Rust target; presence does not establish current selection. |
| FirebaseAnalytics / GoogleAppMeasurement / IdentitySupport | 12.18.0 | Bundled analytics framework versions. This does not automatically establish the versions or selected flows of every statically linked Firebase component. |
| AppsFlyerLib | Short version 1.0, build 7.0.2 | Report both fields; do not mistake a generic framework marketing version for a verified semantic SDK version. |
| GoogleAdsOnDeviceConversion | 3.6.0 | Bundled conversion support; not evidence of a required first-party API sequence. |
| Lottie | 4.6.1 | Bundled UI animation dependency; not part of REST/gRPC wire parity. |
| gRPC Swift, SwiftNIO, SwiftProtobuf, Split, OpenTelemetry | Exact older-IPA package versions not independently established | Concrete retained modules/types establish library/API-family use. The captured newer app's `grpc-swift-nio/1.27.0` UA must not be backfilled as the older IPA's package version. |

The native chat composition is consistent with the gRPC Swift **v1 NIO API
family**: generated NIO clients, GRPCChannel, EventLoopGroup and streaming call
objects. That family identification is stronger than guessing an exact package
version from today's upstream release. SwiftProtobuf's concrete role is
corroborated by name-providing conformances, generated message storage and the
verified maps, rather than just a dependency name.

### Telemetry is several systems

The IPA retains first-party MetricsCore records and repositories, a Core Data
RecordDatabase, queues for no-auth metrics, separate telemetry authentication,
and a Telemetry module using OpenTelemetry logger/meter exporters. The retained
PersistenceExporter decorators include log, metric and span export composition
with files, queue workers, export conditions and performance presets. Those
classes support persistent telemetry machinery; their presence does not prove
all exporters are enabled or reveal every emitted payload.

The HTTP HARs independently show `/metric/v2`, `/metric/analytics/v1` and lifecycle
event fields, including delayed/queued events from earlier transitions. A queued
event's embedded timestamp can differ from the HTTP send time. These streams
should not be collapsed into a fabricated telemetry preflight for normal calls.
No source here establishes that synthetic telemetry clears restrictions.

Separate hosts/services, protobuf namespaces and endpoint families identify
client-facing boundaries. They do **not** reveal whether Hinge deploys one or
many backend processes, its backend language/databases, scoring rules or exact
trust policy. Keep backend architecture claims at that observed boundary.

## Inventory units must remain separate

The IPA's 187 endpoint types,191 explicit method capabilities,189 route candidates
and161 route-like literals are different units.139 endpoint types have a bounded
code association with a candidate route. This is not 187 verified callable URLs.
Android's 184 unique method/path pairs therefore cannot be compared directly with
an IPA type count as if both inventories measured the same thing.

The current 42 documented Rust operations include 37 typed HTTP operations,
four typed chat RPCs and one internal/raw text-review operation. The IPA supplies
a literal or prefix for 37 of 38 HTTP operations, but matching a prefix does not
certify dynamic URL construction, method, body, response, authorization or feature
activation. `/user/v2/traits` remains unmatched; both native artifacts retain
`/user/v2/usertraits`, with different native response structures. Retiring the
old helper requires current traffic and a complete DTO change, not just a URL edit.

The model catalogue's three substitution-sensitive composite type renderings
remain hints. Every verified field name/offset does not thereby become an exact
JSON alias, required server field, omitted-null rule or update capability. JSON
contracts must be joined to actual serialization/parsing code and captured bodies.

## Capture reconciliation and actual timing

All times below are IST on 6 November 2026. Response ends use HAR start plus total
duration; these are client capture measurements, not precise backend decision times.

| Evidence | Original 04:14:14 HAR | Reinstall 05:41:52 HAR | Continued 06:02:34 HAR |
| --- | --- | --- | --- |
| Entries | 87 | 86 | 267, including the prior 86 plus 181 new |
| Method/path pairs | 64 | 65 | 68 |
| Hosts | prod-api.hingeaws.net only | Same filter | Same filter |
| X-Hinge-Request-ID | Absent on 87/87 | Unique on 86/86 | Unique on 267/267 |
| X-Hinge-Retry-Attempt | Absent on 87/87 | 0 on 86/86 | 0 on 267/267 |
| Set-Cookie | None; request cookie already present | First/login/config response issues `__cf_bm` | First issuance plus renewal at entry 182 |
| Fresh install call | None | Entry 4, POST/identity/install,201 | Earlier call retained; none during cold reopen |
| New proof exchanges in continuation | Not applicable | Two challenges, attest, assert | Zero in 181 new requests |

These files describe 354 unique HTTP transactions, not 440 independent samples:
86 reinstall entries recur in the continuation. Changes in app version/build and
installation occur together, so a changed header cannot be attributed solely
to reinstalling.

The observed fresh-install login dependency is:

| Event | Request start | Response end |
| --- | --- | --- |
| Login/config | 05:40:56.155 | 05:40:56.666 |
| SMS initiation | 05:41:08.644 | 05:41:09.139 |
| Install registration,201 | 05:41:13.512 | 05:41:13.797 |
| OTP | 05:41:13.817 | 05:41:14.147 |
| Recommendation read,200 | 05:41:18.185 | 05:41:18.570 |
| First attestation challenge | 05:41:20.417 | 05:41:20.702 |
| Attest submission | 05:41:24.028 | 05:41:24.368 |
| Second challenge | 05:41:24.394 | 05:41:24.680 |
| Assert submission | 05:41:24.807 | 05:41:25.123 |

The install header is absent before registration and present for OTP. Existing
installation traffic has no repeat registration. These observations justify the
current conditional install helper; they do not justify serializing unrelated
startup reads or adding telemetry to every operation.

Initial cookie issuance and all 85 subsequent exact reuses were checked without
publishing the value. Continued entry 182, POST/metric/v2 starting at 05:58:23.566, receives a
replacement with the same Domain/Path/Secure/HttpOnly/SameSite attributes. Its
recorded Expires is 06:28:23IST. The first confirmed cold-start request at
06:02:01.191 sends that replacement. This supports response-driven cookie
handling and persistent-cookie sessions, which the current Rust client now
implements. It does not establish a universal cookie-refresh endpoint or prove
that one cookie is accepted regardless of context.

The continued capture includes four warm foreground events and a cold foreground
event at 06:02:01.751. The final cold segment contains 53 requests over 12.611 seconds,
with unchanged device/install identity, a changed analytics session ID, and no
SMS/install/proof exchange. This is evidence for reuse/recovery within an
existing trust window, not a completed login-after-expiry experiment.

## Attestation, account restrictions and security

The original assertion response reports an expiry of 7 November 04:09:43 IST. The
reinstall response reports 7 November 05:41:24 IST. The original trust window was
therefore still open when the reinstall test ran. Successful reads before fresh
proof cannot establish behavior for an entirely unverified device or for an
expired trust window. The continuation does not extend the latter deadline.

The captured expiry is server-reported state. It does not make the Apple
assertion a reusable 24-hour bearer token, prove a universal 24-hour policy, or
demonstrate which operations require proof. Absence of a proof header on normal
requests is consistent with backend remembered trust but does not prove that
attestation is optional. Native key generation, challenge binding, private-key
possession and the accepted application identity remain distinct capabilities.

Direct dispatch-table checks confirm the older binary maps 433 to
`repeatRequestForbidden`, 422 to`flagged`, 403 to`forbidden`, 429 to`tooManyRequests`,
444 to`blockingMode` and 460 to`keepAliveTimeout`. The NetworkError case names were
also independently checked through nominal metadata. This establishes native
labels for this version; it does not identify a ban cause or show that duplicate
request IDs triggered an individual refusal. Keep literal status/body/auth state.

The inspected normal REST factory uses default URLSession configuration. The
reported 30-second resource timeout and the request constructor's initial 60-second
timeout are separate layers. Neither is equivalent to Rust's 30-second total
timeout. A bounded constructor without a custom challenge delegate does not
exclude custom trust behavior in every SDK, client or remote treatment. ATS
Certificate Transparency settings are distinct from certificate pinning.

The IPA retains legacy HTTP/Sendbird beside gRPC. The current Rust removal of
Sendbird is justified by the newer positive chat capture and chosen support
scope; it is not proof that all old server routes are globally retired. Likewise,
SDK presence alone does not establish a Hinge-specific ban rule. The three HARs'
prod-api-only filter excludes evidence about other Apple, Incognia, Firebase,
media and native-chat hosts.

## Chat conclusions that can guide implementation

All 11 RPC descriptors were checked against actual instruction stores:
four implemented unary chat operations, server-streaming Subscribe, bidirectional
Presence Connect and Realtime Open, unary Realtime Publish and health Check/List,
and server-streaming health Watch. Separate wrapper fields independently support
Subscribe/Connect/Open cardinality. No stream lifecycle or live availability is
established merely by these signatures.

The raw protobuf response remains valuable: typed prost re-encoding can discard
unknown fields. Name-map agreement establishes field tags/names, not all wire
presence/default behavior or stream scheduling. Implement receive/presence as
explicit operations after collecting cancellation, reconnect, sequence replay,
background transitions and error/trailer behavior. Keep file upload and Unmatch
as separate complete workflows; static payload models are not functioning sends.

## Upstream explanations that fit the recovered architecture

The first-party native metadata is the basis for identifying libraries. Upstream
material explains their documented roles; it does not establish Hinge's exact
package versions or selected configuration.

- The [OpenTelemetry Swift package](https://github.com/open-telemetry/opentelemetry-swift/blob/main/Package.swift)
  exposes API/SDK, OTLP HTTP/gRPC exporter and PersistenceExporter targets. These
  map to retained native module names. Its current dependency versions do not
  identify the versions linked into this IPA.
- The [official Split iOS SDK README](https://github.com/splitio/ios-client)
  shows factory/client construction and treatment evaluation. The pinned
  [Split event manager source](https://github.com/splitio/ios-client/blob/91dd0d9a44a4b7e11db05ed918dedcdd3aadf474/Split/Events/SplitEventsManager.swift)
  distinguishes loaded-from-cache events from fresh update readiness. This
  explains the SDK's separate readiness concepts; Hinge's own cached assignment
  fields remain the artifact evidence. This upstream revision is not claimed
  to be the exact Split version in the IPA. Older help-center links returned
  cached search excerpts but have moved or fail live navigation, so their old
  configuration defaults are not used here.

The three HARs also independently record `Server: cloudflare`,
`CF-Cache-Status: DYNAMIC` and `X-Envoy-Upstream-Service-Time` on every captured
response. After removing the repeated reinstall portion, this covers 354 unique
transactions. Those are observable edge/proxy signals, not proof of Hinge's
backend language, database or deployment topology. The feed's captured private
cache-control policy is an explicit client-visible contract; it should not be
replaced with an invented fixed refresh interval.

## Remaining validation gates

| Priority | Work | Evidence required before completion |
| --- | --- | --- |
| P0 | Attestation lifecycle | Same-install logout/relogin and crossing the latest actual assertion deadline with unchanged clock/version/install; record normal app calls and errors |
| P0 | Wire claim discipline | Each modernization item needs platform/version, complete request and response, headers/trailers, body semantics and source references; do not label route matching full parity |
| P1 | Traits | Current native request plus nonempty category response before replacing route/DTO |
| P1 | Receive/presence/realtime | Incoming event variants, reconnect/resume, cancellation, background/foreground and status trailers |
| P1 | Unmatch/media | Full intentional official-client transaction for each selected action; distinguish Hide, Unmatch and upload stages |
| P2 | SDK/host coverage | Passive broader-host recording with vendor flows kept separate from first-party API conclusions |

All new validation was offline. The app was not executed, no proof was issued
and no Hinge request was sent. Server policy, exact native TLS/HTTP/2 fingerprint,
feature-treatment activation and fresh platform proof generation remain unknown.
