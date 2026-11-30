# Research into the native architecture and its upstream mechanisms

Research checked on **7 November 2026**. This report researches the components
identified in the APK/IPA and their primary upstream implementations. It does
not use unofficial Hinge clients as architectural evidence. Read it alongside
the [reconciled architecture](native-client-reconciliation-2026-11-07.md),
[Android byte/source validation](android-validation-2026-11-07.md), and
[iOS byte validation](ios-validation-2026-11-07.md).

The [public engineering supplement](public-engineering-research-2026-11-07.md)
follows company disclosures into engineers' repositories, upstream contributions
and safety documentation. Its scoped backend reports and specific native/library
matches complement the mechanisms below; they do not supply missing wire contracts.

The [release refresh](native-release-refresh-2026-11-07.md) updates the target
versions to iOS 10.11.0 and Android 10.12.0. Dependency versions and call chains
in this report describe the originally inspected artifacts unless the
[Android delta](android-release-delta-2026-11-07.md) independently confirms them
in 10.12.0. The [iOS comparison](ios-release-delta-2026-11-07.md) records fresh
10.11.0 evidence separately from the original IPA findings.

The order of authority is important: first-party construction and captured
traffic establish Hinge behavior; exact-version upstream source can explain
that behavior; general documentation suggests questions to investigate.
Upstream defaults apply only when the app has not overridden them. A dependency
constraint is not the resolved dependency version, and the currently published
version of a library is not necessarily the one embedded in either artifact.

## Android: generated contracts around several separate OkHttp clients

The APK's generated provider graph wires Retrofit/Moshi REST, Wire gRPC,
metrics, OTLP and integrity components separately. Consequently, policy must
be recovered per client: origin, authentication, cookies, interceptors, retry
context, timeouts and content encoding cannot be inferred from the OkHttp
library's presence alone. In particular, inspected core Android builders retain
`NO_COOKIES`; automatic persistent cookies in current Rust follow the iOS capture,
not an established Android policy. Other SDK sessions remain a separate scope.
The [Android validation evidence](captures/unified-2026-11-07.android-validation.json)
records the exact setup, adapter and metadata sources.

### Wire 7.1.0 explains the gRPC details

The APK retains `wireVersion = 7.1.0`. Matching upstream source has a compression
threshold of zero, emits gzip metadata when compression is enabled, and frames
compressed messages separately. This corroborates the compiled builder/sink
analysis, including the empty Subscribe message case. See the exact-version
[GrpcClient](https://github.com/square/wire/blob/7.1.0/wire-grpc-client/src/jvmMain/kotlin/com/squareup/wire/GrpcClient.kt)
and [GrpcMessageSink](https://github.com/square/wire/blob/7.1.0/wire-grpc-client/src/commonMain/kotlin/com/squareup/wire/internal/GrpcMessageSink.kt).

Wire's shared streaming-call interface can represent server streaming, client
streaming or bidirectional streaming. Therefore an Android `GrpcStreamingCall`
type alone did not establish original service cardinality. The iOS generated
descriptors subsequently resolve that uncertainty. This distinction is explicit
in the [7.1.0 interface](https://github.com/square/wire/blob/7.1.0/wire-grpc-client/src/commonMain/kotlin/com/squareup/wire/GrpcStreamingCall.kt)
and [Wire gRPC documentation](https://square.github.io/wire/wire_grpc/).

This is a concrete reason for a separately validated Android gRPC profile.
Copying an Android platform header into the existing Swift-profile sender
would retain the wrong framing/options. Conversely, a generic library default
must not override the positive newer iOS wire capture.

### Generated JSON adapters are stronger than nominal field names

Moshi supports explicit JSON names, Kotlin non-nullability/defaults and generated
adapters. Its [primary documentation](https://github.com/square/moshi/blob/master/README.md)
explains why generated adapter code is useful evidence. The APK's 542 adapters,
1,941 keys and constructor branches are the actual Hinge source for names,
native adapter required/nullable handling and omissions; the latest README does not establish
the embedded version or every custom adapter choice.

Retrofit runtime declarations establish retained HTTP methods and parameter
bindings. They do not inventory direct OkHttp senders, prove remote activation,
or establish all transformations around an endpoint. The newly traced telemetry
sender demonstrates this extraction boundary in the actual APK.

## iOS: Foundation REST and a separate NIO gRPC subsystem

The original 10.6.0 IPA exposes endpoint/request/auth abstractions, feature repositories and
interactors, independent stores, and native stream-owning wrappers. Selected
dependency/type fields were checked against binary bytes; they are not inferred
from an unofficial SDK or a package manifest.

| Native type/composition | Architectural meaning supported by metadata | Limit |
| --- | --- | --- |
| `LoginInteractor` with auth/config/permission/integrity dependencies | Login composes several feature/state collaborators | A stored dependency does not imply execution on every login |
| `ChatManager` with chat service, keychain, lifecycle and player repositories | Account/lifecycle-aware ownership above the RPC client | Exact startup and reconnection triggers need call/traffic evidence |
| `ChatService` with generated NIO client and server-streaming Subscribe wrapper | Receive ownership is separate from unary request DTOs | Known service shape does not implement Rust receiving |
| gRPC wrapper with EventLoopGroup, channel, lifecycle, retry policy, health service, call and queue | Connection, serialization and call lifecycle have native owners | Field names do not reveal all retry constants or scheduling |
| Realtime transport, actor router, subscriptions and last sequence numbers | Multiplexed subscription state and replay position are client concerns | Server cursor guarantees and all payload variants remain unobserved |
| Realtime channel AsyncStream/status and cancellation continuations | Cancellation, buffering and drop policy belong to stream API design | Buffer limits and runtime overflow behavior are not established by type names |
| Incognia service with filesystem, flexible/secure storage and network | Device-risk state has a distinct integration and persistence boundary | No backend scoring or retention policy follows from those fields |

Exact descriptor offsets, field names and symbolic type references are retained
in the [iOS architecture evidence](captures/unified-2026-11-07.ios-validation.json).
This is a useful ownership map for modernization without copying native class
structure mechanically into Rust.

The [10.11.0 comparison](ios-release-delta-2026-11-07.md) updates this ownership
map: `ChatManager`/`ChatManagerType` and `GRPCModule.ChatService`/its protocol
are absent from current normalized reflection. `ChatCore.ChatGRPCClientWrapper`
now owns the callback, transport client, optional secure store and
lifecycle/player collaborators; `GRPCModule.ChatGRPCClient` retains generated
NIO/Subscribe-stream machinery and host/port. The generic wrapper adds
`GRPCConnectionTelemetry`, which stores a network monitor, service name, port
and last transport error; the host provider gains a `GRPCPort` collaborator.
This is a changed composition, with responsibilities spread across the new
types. It does not establish extra mandatory requests or a removed RPC service.

Current HTTP transport also has a production `HingeRetryScheme`, distinct
from the generic gRPC retry policy. Response-directed server retries preserve
request identity; unreachable-server retries use a separate client budget and
fresh identity. The [release refresh](native-release-refresh-2026-11-07.md)
and roadmap record the bounded policy and remaining runtime validation.

### gRPC Swift and SwiftProtobuf

The newer captured client advertises `grpc-swift-nio/1.27.0`. That release's
[Package.swift](https://github.com/grpc/grpc-swift/blob/1.27.0/Package.swift)
declares NIO, HTTP/2, transport services, SSL and SwiftProtobuf dependencies,
consistent with the native type composition. Its dependency ranges do not prove
the exact versions resolved into Hinge's older IPA.

Its [CallOptions](https://github.com/grpc/grpc-swift/blob/1.27.0/Sources/GRPC/CallOptions.swift)
supports per-call time limits and message encoding; the default time limit is
none. Thus the captured three-second unary deadline is operation/capture evidence,
not a universal consequence of using gRPC Swift. Keep stream lifetime, connection
health timing, per-call deadline and socket timeout separate.

SwiftProtobuf's [UnknownStorage implementation](https://github.com/apple/swift-protobuf/blob/main/Sources/SwiftProtobuf/UnknownStorage.swift)
retains unknown binary fields. The native models retain this storage too. Rust's
typed prost re-encoding is not an unknown-field-preserving relay; retaining the
original protobuf bytes alongside typed responses remains important for inspection.

### Foundation cookie and timeout semantics

Apple documents a shared cookie store for default/background configurations,
automatic cookie sending enabled by default, and an ephemeral store for ephemeral
sessions. This explains the normal first-party session construction and is
independently corroborated by issuance/renewal/restart traffic.
[Cookie storage](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/httpcookiestorage),
[automatic sending](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/httpshouldsetcookies),
[default configuration](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/default).

It does not establish all other SDK sessions' policies. Neither Foundation's
resource timeout nor a request timeout should be translated blindly into one
Rust total timeout. The actual native builder values and exercised operations
are the comparison inputs.

## Telemetry is an independent protocol family

The APK identifies OpenTelemetry Java 1.63.0 and separate disk components. A
first-party provider chain selects authenticated/preauth telemetry origins and
constructs protobuf POSTs for `/v1/logs`, `/v1/traces`, `/v1/metrics`. The upstream
[OTLP specification](https://opentelemetry.io/docs/specs/otlp/)
defines these HTTP paths and signal-specific protobuf request envelopes; transport
may use protobuf or JSON and compression is configured independently. This
corroborates the newly recovered direct sender without proving its feature state,
sampling, batching or Hinge's collector topology.

The version-matched Java [HTTP span-exporter builder](https://github.com/open-telemetry/opentelemetry-java/blob/v1.63.0/exporters/otlp/all/src/main/java/io/opentelemetry/exporter/otlp/http/trace/OtlpHttpSpanExporterBuilder.java)
exposes endpoint, timeout and compression configuration. Its localhost endpoint
is a library default, not Hinge's destination; the APK's actual selected hosts
take precedence.

The IPA independently retains OpenTelemetry HTTP exporters and persistence
decorators. The upstream Swift [package targets](https://github.com/open-telemetry/opentelemetry-swift/blob/main/Package.swift)
separate API, SDK and persistence exporter products, explaining those module
boundaries. Current targets/dependencies do not identify Hinge's resolved package
version or all active exporters.

The implementation implication is separation: product metrics JSON, OTLP,
attribution, crash diagnostics and device-risk integrations are not interchangeable
events. No evidence establishes a fabricated telemetry sequence as a prerequisite
for ordinary API access. Broad host coverage is required to observe them properly.

## Platform proofs are independent of login and analytics

### Apple App Attest

Apple's app-side design uses a device-backed key, persistent key identity,
attestation and later assertions; reinstall requires starting again. Its
[implementation guidance](https://developer.apple.com/documentation/devicecheck/establishing-your-app-s-integrity)
explains the boundary between ordinary HTTP construction and native signing.
Hinge's actual challenge/body/state behavior comes from the IPA and captures.

Apple's [WWDC26 session](https://developer.apple.com/videos/play/wwdc2026/201/)
recommends collecting attestation outside interactive flows and validating it on
the server. It also discusses newer macOS support. Neither point supplies Hinge's
accepted app identity or establishes Hinge's exact enforcement schedule. A late
proof exchange is compatible with asynchronous collection, not proof of indefinite
optional access.

### Google Play Integrity and Firebase phone verification

Google's [Standard request flow](https://developer.android.com/google/play/integrity/standard)
separates provider preparation, token requests, backend verification and backend
decision. Standard requests have replay protection. The APK's exact `requestHash`
input and recovery logic remain authoritative; a generic example is not a reason
to add another hash to Hinge's challenge.

The [overview](https://developer.android.com/google/play/integrity/overview)
allows telemetry-first and tiered enforcement. The
[verdict reference](https://developer.android.com/google/play/integrity/verdicts)
separates request, app, licensing, device and optional environment signals. We do
not know Hinge's enabled verdicts or backend policy. Presence of the API does not
establish universal enforcement; absence of a proof header on ordinary requests
does not establish absence of server-maintained trust state.

Firebase [phone authentication](https://firebase.google.com/docs/auth/android/phone-auth)
has its own app verification, including Play Integrity and a reCAPTCHA fallback.
The APK retains Firebase Auth 24.2.0 and reCAPTCHA 18.6.1 as well as Hinge's separate
Integrity 1.6.0 integration. This explains why not every integrity-related class
belongs to `/attestation/v1/android/verify`, and why Firebase verification fields
must not be inserted into the independently defined Hinge SMS-v2 JSON.

Incognia risk integration and FaceTec liveness remain separate again. Their
native configuration and first-party call chains can be inspected; neither a
marketing capability nor an embedded class reveals Hinge's server rule set.

## Edge, TLS, caching and failure semantics

Captured Cloudflare headers/cookies establish an edge-visible behavior. Cloudflare's
[cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/)
distinguishes encrypted `__cf_bm` bot-management state from `cf_clearance`. This
does not make the cookie an account identifier, reveal a bot threshold or justify
copying a bundled WAF token.

The captures also retain `x-envoy-upstream-service-time`. Envoy's
[router documentation](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/router_filter#x-envoy-upstream-service-time)
defines its timing as upstream processing plus the proxy-to-upstream network
component. It is an Envoy-style proxy signal, not proof of Hinge's service
language, deployment or database. Do not subtract it from a HAR duration and
claim that every remaining millisecond belongs to one backend layer.

Private client freshness/ETags can coexist with edge `CF-Cache-Status: DYNAMIC`.
Client caching and shared edge caching are different layers. Likewise, Android's
[network-security configuration](https://developer.android.com/privacy-and-security/security-config)
distinguishes trust anchors, cleartext policy and pins. Inspect the compiled app
configuration and actual client overrides before asserting app-wide pinning or
trust behavior. Certificate Transparency is a different mechanism again.

The [gRPC HTTP/2 protocol](https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md)
separates HTTP response status from gRPC trailers/status and message framing.
The [status guide](https://grpc.io/docs/guides/status-codes/)
explicitly allows deadline expiry after a state-changing operation has completed.
The [retry guide](https://grpc.io/docs/guides/retry/)
distinguishes transparent retry from an application retry policy. These explain
why the Rust client must retain outcomes/metadata and avoid treating a timeout or
local persistence error as proof that a mutation did not happen.

## Research conclusions that change the remaining work

1. The clients have distinct REST, RPC, proof and telemetry owners. Mirror the
   necessary observable boundaries, not one global header/timeout/retry policy.
2. Exact-version source has corroborated Wire behavior; generated native metadata
   resolves cardinality that a generic streaming wrapper could not.
3. The direct OTLP chain closes a real inventory gap. It remains separate from
   Retrofit counts and from user-operation dependencies.
4. Native state/response observers matter: proof expiry, permission checksum,
   region, cache validators, subscription cursors and cancellation affect behavior
   even when a request's JSON is correct.
5. Backend implementation and enforcement remain inference boundaries. Dated
   professional reports name technologies for selected teams, but do not map a
   mobile route to a database or make every service one language. No evidence
   establishes a safe automation rate or a status code as a universal ban.

The [source ledger](captures/unified-2026-11-07.upstream-sources.json)
records reviewed upstream files, versions/blob hashes and scope. The
[roadmap](implementation-roadmap-2026-11-07.md) turns these conclusions into bounded
implementation tasks and captures. No app execution or Hinge request was needed
to research these mechanisms.
