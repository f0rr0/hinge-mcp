# Android evidence validation and architecture — 7 November 2026

The Android inventory is reproducible against the actual supplied APKM, and its
main transport/attestation findings survive independent review. A new concrete
omission was found: three direct protobuf telemetry routes outside the Retrofit
inventory. The existing **191 declarations / 184 unique method-path pairs**
remain correct within their stated annotation scope; they are not an exhaustive
count of every request the app can make.

This review identifies implementation boundaries for modernization. It does not
execute the app, obtain platform tokens, send Hinge requests, or establish
backend enforcement. The [machine-readable validation](captures/unified-2026-11-07.android-validation.json)
contains hashes, source ranges, verification results and the added direct calls.

## What was independently verified

| Check | Result |
| --- | --- |
| Supplied artifact | `co.hinge.app` 10.11.0 / 168201321; APKM SHA-256 `a346d8b546a999678414ffc84123cc9478ed310242a7d803f8d0daf4fdd804dd` |
| APK split bytes | All four split hashes agree with the supplied ZIP and recorded evidence |
| APK signatures | All four splits pass Android `apksigner verify`, with matching signer certificate `3c9e975e34b99eaab1e6ce0955bdb7f5499e36cbba56619c1eeed196c5635e5f` and v3 verification |
| Official-release identity | Not independently established; internal signature consistency is a narrower result |
| DEX/adapter extraction | Rebuilt HTTP JSON, model JSON and HTTP report are byte-identical to the existing catalogues |
| Inventory | 191 declarations, 184 unique method-path pairs, 40 interfaces, 542 JSON adapters, 1,941 keys; zero generic-signature parse failures |
| Source fingerprints | 1,786 cited records across 1,219 unique paths checked; zero missing files, hash mismatches or out-of-range cited lines |
| Critical JSON keys | Independent exact ordered-key checks for six SMS, attestation and user-traits adapters |
| Compiled Android XML | Independently parsed the APK's binary manifest and network-security resource; min SDK 29, target 36, compile SDK 37; system-only trust anchors |
| Selected DEX semantics | `GrpcClient.Builder`'s sole constructor only invokes `Object.<init>` and returns; its instance `long minMessageToCompress` remains zero by JVM initialization |

The source fingerprints bind conclusions to this decompilation. They do not
prove every decompiler reconstruction. Direct DEX annotations, compiled
resources and the selected constructor were checked independently of rendered
Java. The whole-app JADX run still reports 43 errors outside the complete
542-adapter selection, so omitted code cannot be assumed harmless or absent.

## Client architecture the APK supports

The manifest names `co.hinge.app.App`. Retained Hilt-generated UI classes and
`AutoDaggerStartupInitializer` corroborate the dependency-injection stack;
`pr4`/`or4` provide concrete app construction paths. The app combines asynchronous
state/lifecycle flows with repositories, DTO adapters and several distinct
network clients. This is stronger evidence than package-name presence alone,
but is not a recovered original module/build graph.

```mermaid
flowchart TD
  A[App providers and state flows] --> B[Authenticated Retrofit client K]
  A --> C[Preauth Retrofit client H]
  B --> D[Moshi adapters and shared interceptors]
  C --> D
  D --> E[OkHttp REST transport]
  A --> F[Wire gRPC clients]
  F --> G[chat / presence / realtime origins]
  A --> H[Telemetry repository and exporters]
  H --> I[Separate OkHttp protobuf POST sender]
  A --> J[Flagged attestation repository]
  J --> K[Google Standard Integrity provider]
  J --> B
```

| Boundary | Concrete evidence | What it establishes |
| --- | --- | --- |
| Authenticated REST | `pr4` bindings B/K; `or4:323–358`; `k69` | Install/Bearer requirements and response permission-checksum observation are client behavior |
| Preauth REST | `pr4` bindings A/H; `or4:308–322,598–599` | Separate client omits the authenticated interceptor; shared app/device/locale transport remains |
| Legacy metrics REST | `pr4.X`, `frk` | Separate metrics origin and declaration family; do not conflate with the new OTLP stack |
| Serialization | Generated request/response adapters and `tgc` converter | Moshi JSON contracts, omission/order rules and decoding checks; not arbitrary backend schemas |
| Chat transports | `b7o`, `xv8:14–26`, `wv8:18–26`, `nf5.C` | Wire/OkHttp clients, shared metadata and configurable gRPC port, with chat/presence/realtime routing |
| Telemetry | `pr4.f4`, `pr4.g4`, `or4:1030–1048`, `alj`, `clj` | Concrete separate authenticated/preauth OTLP exporter construction |
| Feature/configuration | `x`, `awj.y`, `ng5`, `og5` | Local fallback plus remote treatment selection; source constants do not reveal current remote treatments |
| Local attestation state | `um0` SharedPreferences expiration; `mm0` lifecycle collector | Expiration persistence, scheduled work and logout cleanup; not stored Google backend verdict policy |

The named REST and gRPC origins are client-facing logical boundaries. They do
not establish server languages, database products, deployment units, physical
service separation, deduplication storage or account-risk classifiers. A domain
containing `aws` is insufficient to reconstruct backend infrastructure.

## Added direct telemetry contracts

The earlier HTTP extractor already found `clj` as a direct request-builder
site and the two telemetry domains as static URL candidates. Following actual
providers and exporter calls promotes these particular candidates to concrete
static call chains:

| Method/path | Exporter call | Destination selection |
| --- | --- | --- |
| `POST /v1/logs` | `f32.e:51` → `alj.a` | Authenticated telemetry origin when a telemetry token is supplied; otherwise preauth origin |
| `POST /v1/traces` | `n32.e:51` → `alj.a` | Same selection |
| `POST /v1/metrics` | `ncc.e:48` → `alj.a` | Same selection |

`pr4.f4:1924–1938` sets
`https://client-telemetry.hingeprod.net` and
`https://client-telemetry-preauth.hingeprod.net`. `pr4.g4:2015–2018` creates
`alj(new clj(...), wlj, ...)`; `or4:1034,1036,1046` wires traces, metrics and
logs exporters. `clj.a:25–86` chooses a host according to token presence,
appends the exporter path and constructs a POST. It optionally adds Bearer
credentials supplied through the telemetry-token repository `wlj`. These must
not be assumed to be the ordinary Hinge API bearer token.

`g97` writes the exporter `uib/yib` binary serializer. Its MIME chain through
`dlj`/`ndh` resolves to `application/x-protobuf`. The response worker at
`b5h:282–297` closes a successful response and returns Unit; non-success throws
`ExportRequestFailedException(status)`. It does not parse a protobuf response
body in that inspected worker. `clj` uses a separate default OkHttp construction
through `s4g` case 19 rather than the ordinary REST interceptor assembly.

These are **three additional method/path contracts outside the 184 Retrofit
pairs**, with two conditional hosts. They should not be added to the original
191-declaration checkpoint as if the extraction scope changed. Exact emitted
resource attributes, full batch contents, sampling, compression, token lifetime,
all retry effects and actual runtime activation remain unvalidated. The
presence of standard exporter machinery is not evidence that synthetic
telemetry is necessary to avoid restrictions.

## Library versions and evidence strength

| Component | Version established in this artifact | Provenance |
| --- | --- | --- |
| Wire | 7.1.0 | Retained `com/squareup/wire/BuildConfigKt.java:9` runtime constant |
| OkHttp | 5.5.0 | Compiled default User-Agent in `BridgeInterceptor:54`; this is not a complete dependency lockfile |
| Google Play Integrity | 1.6.0 | APK `integrity.properties` |
| Firebase Auth | 24.2.0 | APK `firebase-auth.properties` |
| reCAPTCHA | 18.6.1 | APK `recaptcha.properties` |
| OpenTelemetry Java API/SDK/OTLP/OkHttp sender | 1.63.0 | Individual `io/opentelemetry/.../version.properties` entries |
| OpenTelemetry incubator API | 1.63.0-alpha | `io/opentelemetry/api/incubator/version.properties` |
| OpenTelemetry contrib disk exporters/processors | 1.58.0-alpha | Individual contrib `version.properties` entries |
| Retrofit, Moshi, Dagger/Hilt/AutoDagger, Kotlin/coroutines | Exact versions not independently recovered here | Concrete retained code and app wiring establish roles, not versions |

Metadata bytes and hashes are in the validation JSON. A packaged version record
identifies an included component; actual app integration is separately shown by
the construction chains above. Do not substitute a public repository's latest
version for the version recovered from the artifact.

The arm64 split contains 11 native libraries: `libPhoenixAndroid.so`,
`libd517.so`, four Crashlytics libraries, and AndroidX/graphics/camera helpers.
This is a bounded native inventory. Native-library names or security-related
strings do not establish active anti-tamper policy or backend ban conditions;
opaque and dynamically constructed native behavior remains outside this audit.

## Attestation, authentication and authorization

The first-party attestation contracts and provider flow remain corroborated:
authenticated `dm0` challenge/verify calls, challenge passed unchanged into the
Standard Integrity request hash, nullable error-reporting fields, and cached
absolute verification expiration. Client-error submission is an error-reporting
branch, not a successful token substitute.

A previously obscured lifecycle mapping is now explicit. `tm0.a` maps `jyk.d`
through `mq` case 7 and `ym` case 12. `ym:750` emits `zzk.a`, and the native
`zzk.toString:58` names that field **isAuthenticated**. `mm0:90–110` combines
this Boolean with foreground lifecycle. A false value cancels scheduled work
and clears expiration. This establishes the foreground observer's auth-state
mapping; the separate startup provider-warmup predicate should retain its own
scope and uncertainty.

The `BAD_DeviceAttestation` gate has `DA-ON`/`DA-OFF` treatments and a local
off fallback. Actual treatment for an account/device is unknown. Future expiry
schedules work after the remaining duration; absent/expired state runs it now.
The inspected orchestrator caches the parsed expiration without a direct branch
on `VerifyResponse.success`. Neither that behavior nor successful ordinary reads
establishes what Hinge enforces server-side.

Authentication state, native `isBanned`/`isAuthorized` fields, permissions,
platform proofs, Firebase Phone Auth verification, Incognia and FaceTec remain
separate layers. Their coexistence does not identify the cause of an individual
restriction, a portable proof signer or a client-side unban operation.

## Transport parity and corrections to earlier comparisons

- The current Rust client now omits the install header before registration or
  an existing authenticated session. The older Android transport report's Rust
  comparison column saying it simply supplies an install ID is stale.
- Rust's automatic cookie acquisition/persistence was implemented for the
  observed iOS profile. Inspected Android core OkHttp builders retain
  `NO_COOKIES`; they do not establish native automatic response-cookie
  ingestion/reuse. An Android profile cannot inherit the iOS cookie policy
  without acknowledging this difference.
- The exact JSON/body contracts remain per endpoint. Compact Moshi output
  leaves slashes unescaped, omits object nulls by default and retains array
  nulls; the iOS capture-derived Rust encoder intentionally differs.
- Android Wire compression follows a zero default threshold in this artifact.
  The directly checked DEX constructor confirms that default; source framing
  and builder/call evidence support the documented gzip behavior. It remains
  static evidence until Android traffic is captured.
- The Android interceptor retries some server-directed 5xx responses while
  retaining an inner retry-context request ID. Rust's explicit retry policy,
  request UUIDs and deduplication IDs are different concepts. Preserve that
  distinction when implementing profiles; do not infer safe mutation retries.
- The compiled network-security resource contains system anchors only and no
  user-anchor/pin-set entries. No populated custom pins were found in the
  checked core builders. This does not establish the policy of every SDK or
  justify changing trust protections for capture.
- Android shared streaming wrappers do not recover original IDL cardinality.
  The later iOS metadata independently establishes Subscribe server streaming
  and Presence Connect bidirectional streaming. Keep source attribution intact.

## Decisions this evidence supports

| Work | Evidence available now | Completion criteria |
| --- | --- | --- |
| Add an explicit Android transport profile | Core REST/gRPC constructor and serializer differences | Offline per-profile wire fixtures plus native Android traffic for header conditions, compression, timeouts and cookie policy |
| Modernize traits/detail models | `/user/v2/usertraits` and adapter categories; older route mismatch | Current native response/consumer behavior and typed model tests; a URL-only replacement is insufficient |
| Implement receive/presence | Known fields and stream signatures, with source-specific origin | Native stream open, incoming event, close/cancel, reconnect and lifecycle captures; no implicit stream startup |
| Complete media/Unmatch | Additional static routes, bodies and transaction chains | Capture the whole chosen native transaction, including authorization, upload/commit, or removal confirmation before adding writes |
| Support platform attestation | Concrete Standard Integrity and Hinge challenge/verify flow | Supported native provider, actual treatment/expiry observations and error handling; no claim of backend-policy parity from APK alone |
| Document telemetry accurately | Three direct protobuf routes plus token machinery | Observe normal native export/token/batch behavior if exact parity is required; no fabricated-event replay |
| Retire obsolete client code | Current iOS native-gRPC capture and scoped supported surface | Explicit removal decision backed by actual supported flows; static legacy retention and Android absence alone do not prove server removal |

The remaining capture requirements are concrete: Android app/build/device/API
version, normal preauth/auth calls, raw request/response bytes and timing;
gRPC gzip/deadline/port/trailer behavior; stream lifecycle; actual attestation
flag/expiry transitions; and ordinary telemetry host/token/export behavior.
Server-decrypted Google verdict policy and risk scoring can remain unknowable
from client traffic. The [existing Android transport](android-transport-security-2026-11-06.md),
[HTTP inventory](android-http-api-2026-11-06.md) and
[chat contracts](android-chat-contracts-2026-11-06.md) remain the detailed static
appendices, interpreted with the corrections and limits above.
