# Native release refresh — 7 November 2026

The modernization targets are **iOS 10.11.0** and **Android 10.12.0 / 168201331**.
Both current packages were obtained and identified for offline comparison.
The current iOS version is also verified through Apple; its **10.11.0 / 11694**
IPA matches the version/build pair in the supplied captures. Full current-version
workflow parity is not established for either platform.

Read the [Android delta](android-release-delta-2026-11-07.md) and
[iOS delta](ios-release-delta-2026-11-07.md) for their source-level comparisons,
the [release ledger](captures/native-2026-11-07.release-refresh.json)
for identities and verification scope, and the [implementation roadmap](implementation-roadmap-2026-11-07.md)
for the remaining engineering work. The original catalogues remain historical,
version-specific evidence; their hashes and source offsets were not relabelled.

## Release discovery and provenance

| Platform | Previously inspected binary | Target found in this refresh | Evidence boundary |
| --- | --- | --- | --- |
| iOS | 10.6.0 / 11691 | 10.11.0 / 11694 | Apple's US, India and UK lookup responses agree; release date 2 November 2026, minimum iOS 17.0. Readable current IPA independently identified by bytes and bundle metadata. |
| Android | 10.11.0 / 168201321 | 10.12.0 / 168201331 | APKMirror release/variant pages and obtained APKM; package manifests, DEX, resources, signatures and generated adapters examined offline. No Android runtime capture. |

Apple's [App Store listing](https://apps.apple.com/us/app/hinge-dating-app-match-date/id595287172)
and [US lookup response](https://itunes.apple.com/lookup?id=595287172&country=us)
identify the current iOS release. India and UK were checked separately. The release
history between the old IPA and the target contains 10.7.0, 10.8.0, 10.9.0,
10.10.0, 10.10.1 and 10.11.0. The release notes describe performance improvements;
they do not identify API or attestation changes. The public listing's external
version identifier is **894159124**. That is not `CFBundleVersion`; build 11694
comes from the supplied captures and the obtained current IPA, not the store lookup.

The [Android 10.12.0 variant](https://www.apkmirror.com/apk/hinge/hinge-dating-app-match-date/hinge-dating-app-date-chat-10-12-0-release/hinge-dating-app-date-chat-10-12-0-android-apk-download/)
is arm64-v8a, 480dpi, minimum API 32 and target API 36, with a base APK and two
splits. The bundle is **53,694,937 bytes**, SHA-256
`d27f4189ba45100577153adce1d44f79343dc4d1c1a1a4d038eb8ef4f1b424df`.
Its splits validate with the same signing certificate as the supplied package.
This establishes continuity between the compared packages; it does not independently
authenticate that certificate against an official Google Play installation.

Upload order differs from version order. APKMirror's later 4 November upload
still identifies itself as 10.11.0 / 168201321, with an API 29 arm64 variant;
10.12.0 was uploaded on 2 November. The compared variants therefore do not
establish that Hinge globally raised its minimum Android version. Google's
[public Play listing](https://play.google.com/store/apps/details?id=co.hinge.app&hl=en_US&gl=US)
did not disclose a current package version for the tested client. The highest
version observed in the inspected archive is not proof of universal availability
across devices, countries, staged rollouts or private testing channels.

## Confirmed Android additions and their scope

The refreshed extraction finds **194 Retrofit declarations / 187 unique method-path
pairs / 42 interfaces**, compared with 191 / 184 / 40. All prior method-path pairs
remain. The new declarations resolve through the authenticated REST construction
to the ordinary API origin:

| Added operation | Compiled contract | Implementation consequence |
| --- | --- | --- |
| `GET /emoji/v1/source` | `If-None-Match` parameter; response wraps a map of language keys to emoji sets. Dataset models retain character, name, category, category label, skin tones and search terms. | Optional emoji dataset/cache capability; recover conditional/304 behavior, nullability and language selection before implementation. It is not evidence for an unconditional startup request. |
| `PATCH /orbit/configuration` | `OrbitConfigurationPatchRequest` contains `configuration`; items retain `kind`, `value`, `isUsed` and `config`. Response is `OrbitConfigurationResponse`. | A separate configuration mutation requiring complete serialization, permission/error and feature-state handling. |
| `POST /orbit/drop` | No declared body argument; response is `OrbitDropResponse`. | A distinct user/feature operation. Do not infer that every call requires a preceding PATCH or invent an empty JSON payload from the method alone. |

Generated model adapters increase from **542 to 550**, with **1,941 to 1,961 keys**.
Eight adapters are new. They include local cache/store models as well as network
DTOs. The existing `OrbitStoreState` gains `invalidatedDropId` and
`revealedCandidate`: these are local persistence fields, not proven request-body
additions. The recorded 22 enum types / 199 constants remain the comparison
baseline. Read the delta appendix for the exact comparison scope; an unchanged
key list alone does not prove equivalent types, null handling or serialization.

A broader comparison of the **542 common adapters** finds **541** agreeing on
the checked shape: per-key adapter types/decoded hints, key-linked null/missing
rejection, sealed discriminators/variants and default-constructor presence.
The remaining difference is the local `OrbitStoreState` change. This does not
prove unchanged default values, arbitrary custom-adapter behavior or decoder
control flow. For retained chat models, **30 adapter pairs / 99 forward-encoder
field signatures** match after type-name normalization; this is also narrower
than complete transport/decoder/runtime equivalence.

The original **148 additional Android method/path pairs** outside the documented
Rust surface become **151** in this Retrofit scope. The three separately identified
direct OTLP paths remain a separate count. Presence of these declarations does
not prove activation, remote acceptance or a required request sequence. No prior
endpoint is shown to be retired by this refresh.

## Confirmed iOS changes since 10.6.0

Fresh reflection contains **9,779 descriptors / 34,946 fields**. The selected
Core catalogue contains **639 model types / 3,251 stored properties or cases**,
compared with 618 / 3,188. These are Swift storage/type observations; they are
not automatically JSON keys or complete serializer contracts.

The HTTP catalogue grows from **187 endpoint types / 191 method capabilities**
to **192 / 197**. The five added endpoint types are:

| Type | Current bounded contract |
| --- | --- |
| `ChatInsightsOptOutEndpoint` | GET and POST `/user/v3/chat_insights_opt_out` |
| `IdVerificationSubmitEndpoint` | POST `/idverification/v2` |
| `PendingVerificationsEndpoint` | GET `/verificationstate/pending` |
| `VerificationStateConsentEndpoint` | POST `/verificationstate/consent` |
| `PersonalizedViewEndpoint` | POST capability retained; new `/v1/personalized/viewed` literal is a candidate relationship, with concrete binding unresolved |

`PoolHealth` changes from the older static GET/plural-`preferences` path to
**POST `/preference/v2/pool-health`**, corroborating the current capture and
existing Rust modernization. No endpoint-type removal is observed. Candidate
literal disappearance does not prove a server endpoint is retired. Both
versions were also re-extracted with the same expanded path filter to keep
extractor coverage changes separate from app changes.

All three previously hand-reviewed request constructions were rebound to fresh
10.11.0 bytes: SMS initiation, SMS verification and recommendations retain the
checked body construction. Their earlier offsets were not reused.

The **11 RPC descriptors and 152 protobuf tag/name entries** remain the same in
the checked comparison. Reaction domain types change their emoji/previous-reaction
representation, while the optional protobuf replacement string at **tag 5**
already exists in both builds and in Rust. Its mapping and replacement workflow
need call-chain or labelled capture evidence; these model changes do not justify
adding a new protobuf field or an automatic remove-before-add sequence.

The current production HTTP domain also selects `HingeRetryScheme`. Its
server-error branch reads retry strategy/maximum response headers and preserves
the request UUID while incrementing the server attempt. Missing/unparseable
maximum means zero server-directed retries; `disabled`, nonpositive maxima and
exhausted attempts stop. Strategy values are case-sensitive: default `linear`
uses 500 × attempt milliseconds; `exponential` uses a bounded shift with a
30-second delay cap; another non-disabled value falls back to 500 milliseconds.
A separate unreachable-server branch consumes the client budget, adds a
half-second delay and starts a fresh UUID/server-attempt cycle. These are
distinct from local persistence errors and from 401/403/422/433 refusals.
The [M15 roadmap task](implementation-roadmap-2026-11-07.md#m15--p1-model-the-current-ios-native-retry-policy-and-request-identity)
records the remaining implementation/capture work; no blanket retry policy was
enabled by this audit.

## Current iOS artifact and provenance

The user confirmed a current IPA was downloaded. Its actual bytes identify
`co.hinge.mobile.ios`, **10.11.0 / 11694**, minimum iOS 17.0, built with
`iphoneos27.0`. It is **299,165,973 bytes**, SHA-256
`d6ef17ef20b20f9770dff25eb9c5d5bd7284a6495b3b46904b3d9ccd9c841bd7`.
The readable, thin ARM64 executable is 54,559,520 bytes, SHA-256
`ded83a063d44881594e3fc05ce856d0b96d5c9fd8d4de129c506c7b662f0a7e3`,
with `cryptid = 0`. Strict signature verification reports modified code/signature;
the package is not certified as an untouched App Store release.

The 12 embedded framework names are retained. Bundle metadata changes
FaceTec **10.1.9 → 10.1.19**; other framework version/build records agree.
Version-record equality does not establish identical framework bytes or
per-flow activation. All 12 whole executable hashes differ. Selected nonempty
`__text`/`__const`/`__cstring` payloads match for SendbirdChatSDK, SendbirdAuthSDK
and Lottie; FaceTec's change. Eight other framework executables have empty
`__text` sections, which supply no SDK code-equivalence evidence. The
[framework ledger](captures/ios-10.11.0-2026-11-07.frameworks.json) records the
identities and limits. The new build SDK is a compiler/build property, not the
user device's OS or a reason to change captured OS headers.

The [iOS delta](ios-release-delta-2026-11-07.md) records fresh binary extraction
and comparison, with new offsets and identities. The old 10.6.0 catalogues remain
available as the baseline. Earlier web metadata and unsuccessful download-host
attempts are discovery records only. In particular, archive panels concerning
10.8.0 or other historical version IDs are not used as current 10.11.0 binary
evidence. The release ledger preserves these source outcomes separately.

## Changes to the remaining work

1. Keep the local session/outcome/security fixes and removal of broken client
   surfaces actionable. Their current-code evidence does not depend on release
   metadata or acquiring a new IPA.
2. Use the current Android and iOS deltas and inventories for new native work. Do not copy
   old obfuscated class names, source offsets or extractor bindings into a new
   version without rebinding and validation.
3. Add emoji/Orbit and current iOS opt-out/verification capabilities to the native backlog. Choose a
   capability and validate its complete current workflow before exposing it.
   Local cache fields must stay distinct from network DTOs.
4. Keep iOS defaults tied to the captured **10.11.0 / 11694** profile. Current
   release metadata supplies no reason to alter that pair or substitute Android
   behavior into it.
5. For Android transport, chat and platform proofs, use the refreshed static
   findings together with a legitimate 10.12.0 runtime trace. Static continuity
   does not settle remote flag treatment, proof enforcement, cookies, ordering,
   retries, compression thresholds or lifecycle scheduling for a live account.
   Current iOS server-directed retry behavior is separately tracked in M15.
6. Use fresh iOS 10.11.0 binary evidence together with the matching captures.
   Record differences from 10.6.0 per contract instead of promoting all old
   findings automatically. A missing endpoint in a partial capture or an older
   binary does not justify removing a supported current workflow. Static
   coverage alone does not establish every live lifecycle or feature variant.

Only public metadata and package downloads were requested during this refresh.
No native app was installed or executed, no Hinge account API request was sent,
and no Rust runtime or generated API contract was changed by this release audit.

## Repeating the integrity checks

The [offline validator](tools/validate_native_reports.py) checks both the
original evidence and the separate release refresh. With the downloaded package
and its private JADX output available:

```sh
rtk proxy python3 -B research/hinge/tools/validate_native_reports.py --self-test
rtk proxy python3 -B research/hinge/tools/validate_native_reports.py \
  --refresh-apkm "/path/to/hinge-10.12.0.apkm" \
  --refresh-sources "/path/to/10.12.0/jadx-simple/sources" \
  --refresh-ipa "/path/to/hinge-10.11.0.ipa"
```

Those options check package/split bytes and all published source references in
the new Android catalogues and comparisons. The Android appendix records extraction adaptation,
semantic comparison and additional protocol/security checks. The iOS option
checks the main/framework archive members and 94 security byte ranges. Its
appendix records independent reflection/model/HTTP/chat reproduction and
additional semantic checks. A passing integrity
check verifies the recorded evidence, not future release freshness or live-server
acceptance.
