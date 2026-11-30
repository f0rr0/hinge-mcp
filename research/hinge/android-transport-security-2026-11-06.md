# Android transport, authentication, and attestation — 6 November 2026

Android 10.11.0 contains a first-party **Google Play Integrity Standard API**
attestation flow. It is independent of the iOS attestation mechanism and is
more than a bundled SDK reference. The APK also establishes concrete Android
HTTP/JSON/gRPC differences. The current Rust client deliberately remains the
capture-derived iOS profile; **an Android mode is not implemented**.

This report is static evidence from the supplied APK, with current official
documentation used only to explain Google/Android mechanisms. No APK execution,
Google token issuance, or live Hinge request was performed. APK identity and
decompilation limitations are in the [original forensic report](apk-chat-analysis-2026-11-06.md).
The [machine-readable evidence](captures/android-2026-11-06.transport-security.json)
records source hashes, header observations, contracts, and uncertainty.

## First-party REST clients and interceptors

The dependency-injection graph distinguishes authenticated and unauthenticated
clients, both rooted at `https://prod-api.hingeaws.net/`:

| Client | Construction evidence | Difference |
| --- | --- | --- |
| Authenticated K | pr4:583–584, or4:323–358 | Adds k69 before the shared interceptor collection |
| Unauthenticated H | pr4:457/620, or4:308–322/598–599 | Shared collection, without k69 |
| Unauthenticated metrics X | pr4:473, or4:217–233 | Separate `https://prod-ue1-metrics.hingeprod.net/` origin; uses unauthenticated A |

The shared collection is assembled in pr4.E1:987–1004, in this construction
order: cr1, ic3, dh5, z07, o89, a99, t0d, n9d, cmg, rdi. This documents the
app's configured collection, not a measured HTTP header order. The important
roles are:

| Component | Request/response behavior |
| --- | --- |
| k69 | Requires an install ID and bearer token for the authenticated client; adds Authorization. Locally synthesizes refusal responses if state is missing or requests are blocked during authentication |
| dh5 | Sets device ID and app identifier; adds install ID only when available/nonblank |
| o89 | Adds locale language tag and region |
| a99 | Adds the stored session ID when no nonblank value was supplied |
| cmg | Combines app/build/OS/device/platform headers with request headers |
| cr1 | Inspects HTTP 412 JSON for the match-limit constraint and can raise a typed exception/UI update |
| ic3 | Records a changed X-Hinge-Region-Request response header in client preferences |
| n9d | Changes HTTP 204 to 200 in the application's Response object |
| z07 | Converts caught EOF/improper-response failures into a synthetic 500 |
| t0d / rdi | Request latency and repeated-request logging/telemetry |

After an authenticated response, k69 inspects
`x-auth-state-permissions-checksum`. A changed, nonblank checksum schedules
a deduplicated asynchronous permissions refresh through ws0. The `@k3i`
method annotation skips this response observer on logout, refresh, and identity
deletion. It **does not skip bearer injection**. Rust instead exposes explicit
permissions calls and preserves response metadata; adding an Android profile
must not silently introduce these extra network calls.

The shared OkHttp builder sets **connect/read timeouts to 30 seconds**.
Its untouched write-timeout default is 10 seconds. This is distinct from a
total deadline. Authenticated/noauth clients reuse that builder. The inspected
app builders retain OkHttp's no-cookie persistence default, so no automatic
Set-Cookie acquisition/renewal is established for Android. This does not
invalidate the cookie observed in the separate iOS capture.

## Android headers

The following are supported by concrete constructors/interceptors, not inferred
from an Android-looking User-Agent:

| Header | Android value/source | Current Rust difference |
| --- | --- | --- |
| X-App-Identifier | `co.hinge.app` | Hardcoded iOS identifier |
| X-App-Version | `10.11.0` | Same release, separately configurable |
| X-Build-Number | `168201321` | iOS build `11694` |
| X-Device-Platform | `android`, lowercase | `iOS` |
| X-Os-Version | Build.VERSION.RELEASE | iOS version string |
| X-Os-Version-Code | vad.c.n(), Android API-level provider | Not sent |
| X-Device-Model / X-Device-Model-Code | Both Build.MODEL | iPhone model code / captured unknown model |
| X-Device-Manufacturer | Build.MANUFACTURER | Not sent |
| X-Device-Id | Settings.Secure `android_id`; empty fallback if unavailable | Rust device ID management follows existing client/session behavior |
| X-Install-Id | Current install ID, omitted when absent/blank | Current Rust omits it until installation registration or an existing authenticated session is known |
| X-Session-Id | Stored UUID, generated/stored when missing | Rust session field |
| Accept-Language | First default Locale language tag, Locale.US fallback | Configured iOS language |
| X-Device-Region | Same locale's country | Configured region |
| Authorization | Hinge Bearer token on the authenticated client | Same scheme; login sender explicitly removes it |
| User-Agent | OkHttp bridge fallback `okhttp/5.5.0` | CFNetwork/Darwin-form User-Agent |
| Accept-Encoding | OkHttp fallback gzip, absent for Range or an explicit override | gzip, deflate, br |
| Content-Type | Moshi JSON bodies use `application/json; charset=UTF-8` | application/json shared header |

Device and locale values are runtime observations, not constants that should
be copied from an arbitrary phone. The table does not prove that changing a
platform header changes every server response, or that bearer credentials
are interchangeable across app/install contexts.

A second, initially hidden class matters: Retrofit's synthetic **m80**
Call.Factory was omitted from the initial Java export by anonymous-class
inlining. Targeted JADX with `--no-inline-anonymous --no-move-inner-classes`
recovers it. When a retry context is present, it sets:

- `X-Hinge-Request-ID`: a UUID created by i80.i.
- `X-Hinge-Retry-Attempt`: initial zero, incremented for the inner server-driven retry loop.

The same request ID spans those inner retries. This applies to authenticated,
unauthenticated, and metrics factory variants. It is not a reason to generate
extra attempts.

## JSON and response transformations

Moshi's tgc converter emits compact JSON in generated adapter order. The
writer's concrete escape table **does not escape slash characters**.
It escapes JSON controls, quote/backslash, and U+2028/U+2029. Object properties
with null values are omitted by default; a serializer can opt into different
behavior. Arrays retain null elements. Request adapters determine actual
field order and default/null presence. Map ordering is not a universal
canonical ordering.

The current Rust sender intentionally escapes slashes for the iOS capture.
Changing it globally to Android serialization would break that evidence.
An Android profile needs a separate encoder and correct per-DTO omission
rules; substituting `X-Device-Platform` alone does not provide wire parity.

On input, the configured Moshi converter is lenient; its response converter
strips a UTF-8 BOM and requires the document to be fully consumed. Inspected
generated adapters skip unknown fields and check required/null fields.
Android DTO expectations do not establish an exhaustive server schema: actual
response variants, feature treatments, and values still need traffic evidence.
The n9d 204→200 conversion is local app behavior; Rust's retained wire status
should remain observable.

i80 also has a server-directed retry layer for HTTP 500–599:
`X-Hinge-Max-Retries` defaults to zero, strategy defaults to linear, disabled
stops retries, linear delay is 500ms × retry attempt, and exponential delay is
capped at 30 seconds. Unknown strategies retain a 500ms delay. Outer retry
policies are call-specific. This documents behavior and does not prescribe
automatic mutation retries for the Rust library.

## Authentication strategies

The APK provides multiple selectable strategies. They must remain separate:

| Flow | Evidence | Rust comparison |
| --- | --- | --- |
| GET login/config | jtf.c | Implemented discovery call |
| POST auth/sms/v2/initiate | z5i.b + SendSmsCodeRequest adapter | Same deviceId/phoneNumber body |
| POST auth/sms/v2 | z5i.a + VerifySmsCodeRequest adapter | Same deviceId/installId/phoneNumber/otp body |
| POST auth/device/validate | oh5.b + ValidateDeviceVerificationCodeRequest | Same code/caseId/deviceId/installId body |
| Flat NewAuthResponse | NewAuthResponse adapter | identityId/token/expires/migratedUser/returningUser retained |
| Firebase phone strategy | tl7 → FirebaseAuth; jtf.a auth/sms | Separate FirebaseSmsCredentials flow, not SMS-v2 |
| Google strategy | jtf auth/google and auth/lookup | Separate credential types; unimplemented |
| Conditional install registration | jtf identity/install | installId body; not automatically made a startup requirement |
| Refresh and permissions | jbh auth/refresh, authz/permissions + k69/ws0 | Explicit permissions supported; Android checksum-driven lifecycle absent |

No reCAPTCHA token or attestation clientError field belongs in the shared
SMS-v2 body. Firebase app verification and first-party Hinge attestation are
different flows.

## First-party Android attestation contract

dm0 declares these calls on authenticated Retrofit K (or4:1430–1432), so
the normal install/bearer and shared headers apply. No special endpoint
header annotation is present.

| Call/type | Exact shape from generated adapters |
| --- | --- |
| POST /attestation/v1/challenge | No request body parameter |
| ChallengeResponse | Required nonnull string `challenge` |
| POST /attestation/v1/android/verify | VerifyRequest JSON |
| VerifyRequest | Nullable strings `challenge`, `integrityToken`; nullable/default-null `clientError` |
| ClientError | Required strings `step`, `code`, `message` |
| VerifyResponse | Required bool `success` and required nonnull string `expiration`, parsed as an Instant |

Normal null omission applies: a local failure can result in a ClientError
submission without an integrity token, and a challenge failure can also leave
challenge absent. This is an app error-reporting path, not evidence that
omitting a token satisfies attestation.

The concrete sequence is:

1. Obtain the Hinge challenge through tm0.c → jm0 → dm0.b.
2. Prepare/cache a StandardIntegrityTokenProvider through lne.a/c. The app
   supplies its configured Google Cloud project number.
3. Pass the returned challenge **unchanged** through tm0.e → y3 → lne.f/b
   into `setRequestHash`. No additional digest operation appears in this
   first-party call chain. The challenge may already be an opaque binding value.
4. Obtain the Google-issued StandardIntegrityToken string.
5. Submit challenge/token or client failure details through tm0.f → sm0 →
   dm0.a. The audited orchestrator uses the returned expiration to cache and
   schedule the next evaluation.

Google's documented standard flow similarly prepares a provider, requests a
token with request binding, and sends it to a backend for Google-backed
verification. A provider can expire and must be renewed; tokens have replay
protection. [Google Play Integrity standard requests](https://developer.android.com/google/play/integrity/standard).

The code does not simply run this before every request:

- Feature flag `BAD_DeviceAttestation` gates the flow. Treatments are
  `DA-ON`/`DA-OFF`; the fallback in the checked code is off. Actual remote
  treatment is unknown.
- tm0/mm0 combine authenticated state with foreground lifecycle. A separate
  startup coroutine prepares the provider after an auth-state predicate and
  the flag; that predicate's exact source typing is obscured in simple
  decompilation and is not promoted to a mandatory login ordering.
- A future cached expiration schedules a job after the remaining interval.
  Missing/expired cache runs attestation now. Logout cancels the job and clears
  that expiry cache.
- Provider preparation retries the explicit transient codes −3, −12, −18,
  −8, −9, with exponential base two seconds, 90–100% jitter, and three-attempt
  cap. An invalid provider error −19 clears/reprepares the provider, then
  retries token issuance once.
- Challenge/verify wrappers have their own exponential base one second,
  jitter, and three-attempt outer cap. The shared server-driven HTTP policy
  can be an additional layer; this is not a claim of at most three HTTP calls.
- Error step names are challenge, prepare, token_request, verify. The complete
  numeric-code-to-string map is retained in the JSON evidence.
- The audited om0 orchestrator branches on parsed result/error; no direct
  branch on VerifyResponse.success appears there. Its expiration caching must
  not be treated as proof of a favorable server-side verdict.

The numeric constants correspond to Google's current documented errors, e.g.
−19 is an invalid/outdated provider and −8 is throttling. [StandardIntegrityErrorCode](https://developer.android.com/google/play/integrity/reference/com/google/android/play/core/integrity/model/StandardIntegrityErrorCode).

## Other Android verification and security mechanisms

**Firebase Phone Auth.** tl7 invokes FirebaseAuth phone verification and obtains
Firebase credentials for its alternate Hinge login branch. Bundled SDK code
contains Play Integrity, reCAPTCHA Enterprise/V2 flows, a reCAPTCHA activity,
and related fallback/error handling. These are separate from dm0's first-party
Standard Integrity flow. Current Firebase documentation describes Play Integrity
app verification and conditional reCAPTCHA fallback; the APK alone does not
show which branch any account/device receives. [Firebase Android phone authentication](https://firebase.google.com/docs/auth/android/phone-auth).

Recoverable SDK endpoint families include Identity Toolkit's relyingparty
sendVerificationCode/verifyPhoneNumber, securetoken.googleapis.com/v1,
identitytoolkit.googleapis.com/v2, and reCAPTCHA api3 mri/mlg/mrr. Their
applicability is conditional. Firebase's HTTP helper adds Android package/
certificate and Firebase client/version headers. These are not extra Hinge
SMS-v2 fields. Play Integrity issuance is mediated by Android IPC to the
explicit Google Play Store service; it is not an additional Hinge REST call.
SDK key values are not copied into public evidence or used.

**Incognia.** sm9 actually initializes the SDK and calls account, authorized
login, completed-onboarding, and session-started events. Its checked options
disable location, installed-app collection, and logging. lm9 obtains/caches a
Hinge signal identifier from SignalResponse. This confirms an integration,
not the backend's risk model or an instruction to replay SDK telemetry.

**Other observations.** The APK contains FaceTec and its activity, but that is
a separate verification integration, not evidence of the Play Integrity
policy. The geocoding interceptor adds a configured Google key to a separate
client's query parameters; it is not a Hinge bearer credential. Root/emulator
booleans appear in diagnostic OS/device serialization; these strings alone
do not establish a Hinge API gate. Native security SDK internals were not
exhaustively reversed in this review.

## TLS, trust, and Android capture limits

The manifest targets SDK 36, minimum 29, and references
`res/xml/network_security_config.xml`. Decoding that compiled resource yields
a base trust configuration containing **system certificates only**, with no
user anchor or pin set. The inspected first-party OkHttp constructors use
the platform hostname verifier/default trust setup and show no populated
custom application pin set.

Android distinguishes configured system/user anchors; therefore merely adding
a proxy CA to the user's CA store does not establish that this release app
trusts it. No trust protection was changed for this audit.
[Android Network Security Configuration](https://developer.android.com/privacy-and-security/security-config).

The presence of generic CertificatePinner code in OkHttp is not proof of app
pinning, and the absence of pins in this checked configuration is not a claim
about all third-party/native SDKs. Rust's Mozilla root store or optional native
REST TLS is also not identical to Android's system TLS/trust environment.
TLS/HTTP2 fingerprints were not measured or replicated.

## Can hinge-rs behave as Android?

**It can support Android API contracts and observable transport behavior, but
it cannot currently claim Android client parity.** The current implementation
has hardcoded iOS platform/app/model/UA choices, the iOS JSON encoder, and the
captured three-second uncompressed chat contract.

The [chat transport audit](android-chat-contracts-2026-11-06.md) records the
additional Android differences: Wire gzip framing/encoding metadata, its
streaming settings, and the absence of a caller-set unary deadline in the
audited call sites. Metadata alone is insufficient to implement that transport.

| Layer | Feasibility and current status |
| --- | --- |
| Routes, DTOs, enums, pagination | Recovered contracts can be implemented/tested offline; per-route parity matrix remains the evidence source |
| Headers, JSON formatting, defaults | Feasible as an explicit separate profile; not implemented and should not replace the proven iOS behavior |
| Auth/permissions lifecycle | Can be represented explicitly; automatic checksum refresh/startup calls would conflict with surgical one-operation behavior unless deliberately requested |
| gRPC | Requires actual compression/framing and metadata/timeout behavior, not a header label |
| App/device verification | Requires the platform/Google-backed provider and the service's accepted app identity; current Rust has no such provider |
| Server responses and account acceptance | Cannot be established from static code or a successful decode; requires authorized native traffic/live validation |

Google's verdicts distinguish request binding, app package/certificate/version,
Play licensing, and device integrity. Some Android device verdicts are
hardware-backed. An arbitrary Rust desktop process or differently signed
Android package cannot acquire the same favorable app recognition merely by
sending Hinge-looking headers. Rust can participate in an authorized Android
application and call native SDKs, but this does not make its package Hinge's
recognized distribution. [Google Play Integrity verdicts](https://developer.android.com/google/play/integrity/verdicts).

Android provider integration and native transport validation remain outstanding.
The remaining validation needs are
Android captures for each selectable auth strategy, first-party challenge/
verify, gRPC unary/streams, settings/flag variations, and response/header
normalization. Evidence should record the device/build, chronology, and
redacted payloads without turning that chronology into a mandatory sequence.
