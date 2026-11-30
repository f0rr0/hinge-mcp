# IPA transport, authentication, and attestation — 7 November 2026

The supplied IPA contains **iOS 10.6.0/build 11691**. Its first-party code
implements Apple App Attest, ordinary URLSession cookie handling, and native
iOS request metadata. The current Rust implementation reproduces selected
captured iOS operations; it does **not** implement either platform's native
attestation provider or an Android transport profile.

This is a static audit. The app was not installed or run, and no Hinge request
or platform token issuance was performed. The IPA is older than the Android
10.11.0 APK and the latest captured iOS traffic. A retained capability is not
proof it is enabled for an account or accepted by the server today.

The [main audit](ipa-api-audit-2026-11-07.md) separates implemented operations
from remaining work. [Structured evidence](captures/ios-ipa-2026-11-07.transport-security.json)
contains binary offsets, reference IDs, contract observations, and limitations.
Addresses below are unslid virtual addresses in `Payload/Hinge.app/Hinge`.

## Implemented versus remaining

| Area | Already in Rust | Confirmed native behavior / remaining work |
| --- | --- | --- |
| REST identity and authorization | iOS app/platform/device/install/session headers; configurable version, locale and OS; Hinge Bearer token; auth calls explicitly remove Authorization | Native values come from app/device/state providers. Rust's fixed model identifiers are capture fixtures, not native device discovery. No complete platform profile abstraction |
| JSON and empty requests | Capture-tested iOS slash escaping and zero-length POST handling | IPA endpoint bodies use several serialization paths. Static reflection alone cannot establish every nested JSON key, ordering, omission rule, or multipart body |
| Cookies | Automatic server-cookie ingestion and domain/path/Secure/expiry rules; persistent cookies save/restore with session state; response updates auto-save | Implemented from newer HARs. Platform proof state and all SDK-specific cookie policies remain separate. |
| Response visibility | Full wire response through raw API; typed-call status/headers; auth-state and Retry-After diagnostics | IPA also has native permissions/region state consumers. Their complete side effects are not implemented as automatic Rust lifecycle calls |
| Timeouts | REST 10-second connect / 30-second total timeout; chat 3-second deadline | Native normal REST session sets a 30-second **resource** timeout; request construction starts at 60 seconds and permits an override. These are different timeout layers, not byte-equivalent settings |
| Redirects and retries | Redirects and automatic transport retries disabled; explicit operations | Full native redirect and call-specific REST retry policy was not reconstructed. Do not infer it from SDK retry code or copy Android's policy into iOS |
| iOS first-party attestation | None | Challenge, App Attest key/attestation/assertion, backend submissions, state and expiration scheduling remain unimplemented |
| Android first-party attestation | None | Google Play Integrity provider and `/android/verify` flow remain unimplemented; see the [Android report](android-transport-security-2026-11-06.md) |
| TLS/native stack | Rust TLS with HTTPS; chat uses HTTP/2 | Native URLSession and Swift NIO transport behavior, trust environment and TLS/HTTP2 fingerprint equivalence are not implemented or measured |

Generic raw access can express a route; it does not supply a provider, a typed
workflow, native app identity, or evidence of server acceptance.

## Request construction confirmed in the IPA

`ApiCore.HingeAuthScheme` has a retained `Networking.AuthScheme` conformance.
Its implementation checks stored credentials and the install ID, appends the
literal `Bearer ` prefix, and writes `Authorization` and `X-Install-Id`.
Unavailable state takes a local throwing path. This establishes a real
authorization implementation, not merely a `Bearer` string in an SDK.
Evidence: `auth-scheme`, `0x1010cdd2c–0x1010cdffc`.

The default header builder at `0x1010ce73c–0x1010cef50` constructs:

| Header | IPA value/source established | Rust status |
| --- | --- | --- |
| Accept-Language | App locale provider | Configurable; captured iOS value retained |
| X-App-Identifier | `NSBundle.mainBundle.bundleIdentifier` | `co.hinge.mobile.ios` |
| X-App-Version / X-Build-Number | App version/build providers | Configurable; defaults remain captured 10.11.0/11694 |
| Content-Type | `application/json` | Same shared JSON header |
| X-Device-Id | App identity provider | Stored client ID |
| X-Device-Model / X-Device-Model-Code | Separate device/model providers | Capture-derived fixed values `unknown` / `iPhone15,2` |
| X-Device-Platform | `UIDevice.currentDevice.systemName` | `iOS` |
| X-Device-Region | App region provider | Configurable |
| X-Install-Id | Present when the optional state provider supplies an ID | Omitted until installation registration or an existing authenticated session is known |
| X-OS-Version | `UIDevice.currentDevice.systemVersion` | Configurable |
| X-Session-Id | Optional session provider, rendered as UUID string | Stored client session ID |
| X-Hinge-WAF-Token | Added only when a global optional token cache has a value | No dedicated provider/configuration |

Header names also have individual getter functions at
`0x1010cf008–0x1010cf1ec`. The native WAF token's acquisition, lifetime, and
server requirement were **not established**. Its conditional presence is new
evidence; it is not a mandatory header to invent or a reason to reuse an
unrelated token. The earlier Hinge HARs do not establish this header's use.

Default REST User-Agent, Accept-Encoding, precise header ordering and complete
Foundation normalization are not derived from this builder. Their current Rust
values are supported by the separately recorded iOS traffic, not by treating
every imported SDK as the first-party sender.

`Networking.Request` reflection retains an identifier UUID, endpoint, method,
optional resource ID, optional URLQueryItem array, headers, optional generic
body, optional timeout, and cache policy. Its policies include
`useProtocolCachePolicy` and `ignoreLocalCacheData`. Therefore a single endpoint
string does not define all actual resource paths, queries or body variants.

## Cookies, timeouts, responses and TLS

The normal app factory calls `NSURLSessionConfiguration.default` at
`0x100b4a698`, then `Networking.Network`'s initializer at
`0x100b4a6d4 → 0x101070434`. The checked initializer sets
`timeoutIntervalForResource` to 30 seconds and calls
`NSURLSession.sessionWithConfiguration:`; it does not replace or disable the
cookie store in this construction chain. Apple's default configuration uses
shared cookie storage and automatic cookie handling. This supports native
cookie ingestion/reuse in the inspected normal REST path.
[Apple default URLSession configuration](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/default),
[cookie storage](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/httpcookiestorage),
[automatic cookie handling](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/httpshouldsetcookies).

The separate 05:41:52 HAR directly demonstrates initial Set-Cookie issuance and
reuse on the next 85 requests. The continued restart HAR also records renewal
and reuse across cold launch. Rust now ingests response cookies automatically,
applies matching and expiry rules, and saves unexpired persistent cookies with
their original attributes and absolute expiry through the shared session store.
Saving/loading a session enables subsequent response-driven persistence without
extra requests. This does not establish all SDK sessions' cookie policies.
[Existing cookie evidence](ios-parity-review-2026-11-06.md#follow-up-cookie-evidence-054152-har).

The URLRequest constructor at `0x101071cb8` starts with 60 seconds, then applies
an optional request timeout and cache policy. The session's resource timeout
limits the transfer as a whole; a URLRequest timeout is a different setting.
[Apple resource timeout semantics](https://developer.apple.com/documentation/foundation/urlsessionconfiguration/timeoutintervalforresource).

The app's response representation retains `Data`, headers and statusCode.
Checked response accessors recognize `x-auth-state-permissions-checksum` and
`x-hinge-region-request`; `PermissionsCore.Permissions` stores a checksum and
permission set, and its repository has a deduplicated fetch task. This proves
state consumers exist. It does not establish a universal extra-request sequence,
nor does a permission/checksum string establish the absence of an account restriction.

The main Info.plist has no global `NSAllowsArbitraryLoads` exception. It records:

- Certificate Transparency keys for `prod-api.hingeaws.net` and the literal
  `*.hingeaws.net` entry.
- Cloudinary-specific insecure HTTP permission and a forward-secrecy exception.
- A development entry with a singular `NSIncludesSubdomain` spelling and a
  string `"NO"` value for Certificate Transparency. These are literal plist
  observations; their spelling/type are not normalized into a claim of effective policy.

ATS governs applicable URL Loading System connections; it is not a general
proof of every SDK's TLS policy. Apple now documents
`NSRequiresCertificateTransparency` as obsolete because current systems enforce
that behavior. A CT setting is not a certificate pin set.
[Apple ATS](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity),
[Apple CT key](https://developer.apple.com/documentation/bundleresources/information-property-list/nsrequirescertificatetransparency).

The inspected normal session construction supplies no custom authentication
challenge delegate. Split certificate-pinning support and generic Security
framework trust functions also exist elsewhere in the binary. Neither their
presence nor the checked default session establishes pinning status for all
SDKs, remote configurations or alternate clients. No trust protection was
changed during this audit.

## First-party iOS attestation

This is concrete first-party code in `AppAttestationCore`, separate from
bundled Firebase App Check and Incognia support. All three endpoints retain
`Networking.Postable` conformances; POST is established from iOS metadata.

| Call | Request/response evidence recovered | Rust |
| --- | --- | --- |
| POST `/attestation/v1/challenge` | Inspected call builds no body; parser requires a JSON `challenge` string | Unimplemented |
| POST `/attestation/v1/ios/attest` | Success body contains string `attestationObject`, `challenge`, `keyId`; attestation bytes become Base64 | Unimplemented |
| POST `/attestation/v1/ios/assert` | Success body contains string `assertionObject`, `challenge`, `keyId`; assertion bytes become Base64. Response parser reads date strings `attestExpiration` and `assertExpiration` | Unimplemented |
| Client-error submission to attest/assert | `clientError: {code, message}`; `challenge` and `keyId` are added only when available. This iOS construction has no Android `step` field | Unimplemented |

These are inspected client construction/parsing contracts, **not an exhaustive
server response schema**. In particular, no complete attestation-submit
response DTO was recovered. Expiration fields are not both universally required:
the assertion parser uses a parseable expired `attestExpiration` to raise
`attestationInvalid`; it separately requires a usable `assertExpiration` for
the successful assertion path.

The code establishes this capability flow:

1. Check `DCAppAttestService.isSupported`, fetch a challenge, and obtain/generate
   a cached device key ID.
2. Convert the challenge string's UTF-8 bytes to Data and compute SHA-256.
3. Pass that hash to `attestKey:clientDataHash:completionHandler:` for full
   attestation or `generateAssertion:clientDataHash:completionHandler:` for
   an assertion, then submit the Base64 artifact with its challenge/key ID.
4. Maintain `notStarted`, `keyGenerated(keyId)`, or
   `registered(keyId, assertionExpiration)` state, use a deduplicated task, and
   schedule assertion expiry. Logs and branches distinguish fresh attestation,
   missing backend attestation, expired assertion and a still-valid assertion.

Apple's documented mechanism likewise creates a device-backed key, attests it
with Apple, binds a server challenge through a hash and verifies later
assertions on the backend. Sending these JSON keys alone cannot produce the
platform artifact. [Apple App Attest client flow](https://developer.apple.com/documentation/devicecheck/establishing-your-app-s-integrity),
[Apple backend validation](https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server).

The feature name `BAD_DeviceAttestation` and `DA-OFF`/`DA-ON` enum values are
retained. Actual remote treatment and backend enforcement were not observed.
No mandatory attestation-before-every-call ordering or complete retry policy
is asserted. Recovered client-error codes are `ERROR_UNKNOWN`,
`ERROR_FAILED_TO_FETCH_CHALLENGE`, `DC_ERROR_UNKNOWN`,
`DC_ERROR_SERVER_UNAVAILABLE`, `DC_ERROR_INVALID_KEY`, `DC_ERROR_INVALID_INPUT`,
`DC_ERROR_UNKNOWN_SYSTEM_FAILURE`, and `DC_ERROR_FEATURE_UNSUPPORTED`.
Reporting an error is not evidence that the backend accepts an unverified device.

## iOS and Android are separate native profiles

| Layer | IPA iOS evidence | Android APK evidence | Rust today |
| --- | --- | --- | --- |
| Platform/app identity | iOS system name; `co.hinge.mobile.ios`; iOS build numbering | `android`; `co.hinge.app`; Android build/API/manufacturer metadata | iOS defaults |
| REST stack | URLSession; default cookie store in inspected normal client | OkHttp; no persistent CookieJar in inspected builders | reqwest; automatic cookies and persistent-cookie session storage |
| JSON | Endpoint-specific Swift/JSON helpers; captured iOS slash escaping | Compact Moshi, no slash escaping, default object-null omission | iOS capture encoder |
| Chat | Swift gRPC; see [IPA chat contracts](ipa-chat-contracts-2026-11-07.md) and newer capture | Wire gRPC gzip framing and different call/lifecycle options | Captured iOS unary transport |
| Attestation challenge binding | SHA-256 of challenge UTF-8 passed as clientDataHash | Challenge passed unchanged into Play Integrity requestHash in checked chain | Neither native provider |
| Backend proof calls | `/ios/attest` and `/ios/assert` | `/android/verify` | No typed workflow |
| Verification artifact | Apple App Attest attestation/assertion | Google Standard Integrity token | Cannot mint either native artifact |
| Expiry result | `attestExpiration` / `assertExpiration` consumed by assertion path | `success` and `expiration` DTO | No native scheduling |
| Client error shape | `code`, `message` | `step`, `code`, `message` | No dedicated model |

The Android flow and error/lifecycle contracts are already recovered in the
[Android report](android-transport-security-2026-11-06.md). Google Standard
Integrity uses a prepared provider and request binding, with backend verification
and replay protection. App identity/device verdicts are not produced by a
header switch. [Google Standard Integrity](https://developer.android.com/google/play/integrity/standard),
[Google verdicts](https://developer.android.com/google/play/integrity/verdicts).

An Android contract/transport profile is feasible as explicit future Rust work.
It needs serializer, headers, framing, timeout/lifecycle choices and native
traffic validation. A native provider integration would still need the
appropriate platform app identity; a desktop process cannot stand in for it.
No Android mode was added in this audit.

Firebase Phone Auth is another separate app-verification system. Its iOS SDK
contains APNs/reCAPTCHA handling; Google's documented iOS flow uses silent APNs
verification with reCAPTCHA fallback. That is not a first-party Hinge SMS-v2
body field or proof that Hinge selects this branch for the current account.
[Firebase iOS phone auth](https://firebase.google.com/docs/auth/ios/phone-auth).
Likewise, Incognia integration types/frameworks and FaceTec code do not by
themselves define the server's attestation verdict or the enabled collection policy.

## Provenance and validation limits

The main arm64 executable has `LC_ENCRYPTION_INFO_64.cryptid = 0`, enabling this
static inspection. Local `codesign --verify --deep --strict` fails with an
invalid-signature/code-modification result. These observations are compatible
with a modified/decrypted package, but do not independently establish who
produced it or whether it matches an official distribution byte for byte.

Extracted entitlements include production APNs, Apple sign-in, associated
domains and app/keychain groups. `appattest-environment` is absent. Absence
alone does not establish App Attest is unusable: Apple's entitlement documentation
describes a sandbox default during development and production behavior for
distributed builds. [Apple App Attest environment](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.devicecheck.appattest-environment).

Static offsets, load commands, plist values, reflected types, protocol
conformances, Objective-C selector targets and selected ARM64 instructions were
cross-checked. Reflection fields remain storage/type evidence unless a request
builder or parser establishes wire keys. Dynamic flags, opaque SDK internals,
TLS fingerprints, native token issuance, live server acceptance and account
restriction decisions remain unvalidated.
