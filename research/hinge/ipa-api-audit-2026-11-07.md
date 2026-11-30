# Hinge native API evidence and implementation status

For current decisions, use the [unified native-client reconciliation](native-client-reconciliation-2026-11-07.md)
and [implementation roadmap](implementation-roadmap-2026-11-07.md). This document
remains a dated evidence appendix; original capture counts and historical
implementation/repository reviews retain their original scope.

**The Rust client implements a useful subset of the native API. It does not yet
have full iOS or Android parity.** The existing runtime remains based on captured
iOS traffic. This audit adds evidence from the supplied IPA and compares it with
the Android APK, the captures, and the current Rust code.

All **42 documented Rust operations** were reviewed. The IPA corroborates a
literal or prefix for **37 of the 38 HTTP operations**; the four existing chat
RPCs are independently retained. The unresolved HTTP route is
`GET /user/v2/traits`: both native artifacts retain `/user/v2/usertraits`
instead. Route corroboration alone is not a full body/header parity pass.
The traits difference also involves the response model, so changing its URL
alone would be insufficient.

## Implemented now

The generated API describes **42 operations: 41 typed operations and one internal
text-review operation also reachable through raw access**. The typed surface
consists of 37 HTTP operations and four unary chat RPCs. Install registration
is now a typed conditional step immediately before OTP for fresh installations;
known installations skip it. These counts describe available interfaces,
not complete native workflows or full wire parity.

| Area | Available in Rust | Status and boundary |
| --- | --- | --- |
| Login | Login configuration, SMS v2 initiation/OTP, conditional install registration, email device validation, permissions | Implemented. Alternate providers, token refresh, logout and all native challenge branches are missing. |
| Discovery | Recommendations, repeat profiles, likes, limits, connections, standouts and match notes | Implemented, with scoped view/rating tokens and explicit reads. Some older detail/traits routes still need current wire validation. |
| Profiles and settings | Self/public profile and content reads, selected profile edits, preferences, content settings, notification/auth/account/export reads | Implemented subset. Native editing, preferences and media cover more than the exposed Rust DTOs. |
| Prompts and ratings | Prompt catalogue, answer evaluation/update, poll/video-prompt JSON calls, content deletion, initiate like/skip and respond | Implemented subset. Uploads and all native rating/moderation flows are incomplete. |
| Chat | List/create conversations, list history, send text/reply, reaction, typing and read receipt through four RPCs | Implemented. Each action is explicit; sending does not create conversations or generate typing/receipts implicitly. |
| Sessions and cookies | One `Storage` interface with `FsStorage` and `MemoryStorage`; server-cookie ingestion, domain/path/Secure/expiry handling and persistent-cookie save/restore | Implemented from the newer reinstall/restart captures. Updates auto-save to the session path without extra requests; session replacement validates credentials and cookies together. Platform proof state remains separate. |
| Diagnostics | HTTP status/headers and literal auth state; gRPC status, metadata, raw response bytes and SendMessageError details | Implemented. Typed JSON responses normalize some wrappers/values; use the full raw response where original representation matters. |

The [operation-by-operation HTTP audit](ipa-http-api-2026-11-07.md) separates
IPA path/method evidence from existing Android and captured evidence. The
[model review](ipa-models-2026-11-07.md) identifies narrower typed contracts.
A raw arbitrary-path helper does not make an unimplemented native workflow
complete.

## What remains

| Remaining work | Existing evidence | Implementation state |
| --- | --- | --- |
| Live chat receive and presence | Native Subscribe, Presence Connect and realtime contracts; details in the [chat report](ipa-chat-contracts-2026-11-07.md) | **Missing transport/lifecycle implementation.** Stored protobuf definitions or decode types do not open streams. Reconnect, cancellation, cursor replay and background transitions need native traffic validation. |
| Voice/file chat and media | File payload models, CDN/media HTTP paths and upload-related native types | **Decode support only for chat files.** Sending files fails locally; upload authorization, transfer and commit are not implemented. |
| Unmatch and other connection actions | Native rating/connection endpoint families; Android end-rating call chain | **No typed Unmatch helper.** The existing iOS capture does not contain an identifiable Unmatch transaction. Hide, Unmatch and removal of an old report are separate operations. |
| Profile and preference completeness | Native patch, editable profile, polygon/distance-mode and verification-selection models; Android adapters | **Partial.** Current typed updates expose a subset. The [model table](ipa-models-2026-11-07.md#current-implementation-and-remaining-model-work) names the gaps. |
| Conditional native transport behavior | IPA header builder, auth scheme, timeout/cache inputs; Android interceptor and response rules | **Partial.** For example, the IPA conditionally sends cached X-Hinge-WAF-Token; Rust does not. Its acquisition and server requirement are unresolved. Native retry policies and local response transformations are also incomplete. |
| Platform attestation | iOS challenge/attest/assert and Android challenge/verify flows | **Missing native proof providers and typed lifecycle.** Fresh accepted proofs require the platform-backed app/device mechanism. |
| Remaining native HTTP families | Full [HTTP inventory](ipa-http-api-2026-11-07.md) and [Android inventory](android-http-api-2026-11-06.md) | **Documented, largely unimplemented:** account lifecycle, onboarding/flows, verification, safety/reporting, consents, purchases/boosts/offers, additional content, notification updates and telemetry. Availability can depend on feature treatment and account state. |

The [reinstall](ios-reinstall-capture-2026-11-06.md) and
[restart](ios-restart-capture-2026-11-06.md) captures refine installation and cookie
lifecycle beyond the original HTTP capture; the
[earlier IPA security analysis](ipa-10.6.0-analysis-2026-11-06.md) remains linked
with its executable-address evidence.

No runtime endpoint, default header, serializer or chat behavior was changed
solely to imitate this older IPA. Reconstructed Subscribe and Presence service
definitions now record the recovered stream cardinality; this opens no streams.
New native declarations are evidence for future work, not instructions to add
startup traffic or send mutations.

Request order follows actual dependencies: login configuration precedes SMS
initiation; a fresh installation is registered before OTP; a server-issued
list/feed token precedes the corresponding public read; conversation creation is an explicit separate action; attestation binds a
fresh challenge to a device proof. Independent startup calls are not a mandatory
sequence. Unimplemented media and stream lifecycles are not replayed speculatively.

## What the IPA can establish

| Evidence | Result and scope |
| --- | --- |
| Artifact | Bundle co.hinge.mobile.ios, **10.6.0 / 11691**, arm64, minimum iOS 17.0 |
| Static readability | Main Mach-O cryptid is 0; code and retained metadata can be inspected without running the app |
| Provenance limit | Local code-signature verification fails. Findings describe this supplied artifact; its filename and signature metadata do not certify an untouched official release. |
| HTTP | **187 endpoint types, 191 explicit method capabilities, 161 route-like literals**, plus ambiguous prefixes/error names kept separately. A retained capability is not proof of a current production call. |
| Models | **618 Core value types / 3,188 properties or enum cases** published with offsets; these are not automatically JSON schemas |
| Chat | **11 RPC paths**, 55 generated message/enum contracts and 152 recovered name-map entries; four RPCs implemented. Definitions and wire evidence are separate from the retained Sendbird SDK. |
| Earlier evidence | Android **10.11.0 / 168201321**, captured iOS chat **10.11.0 / 11694**, and the earlier iOS HTTP HARs remain separate versions/sources |

Use newer positive wire evidence for the operation it actually captured. Use
the IPA and APK to fill static contract gaps. Absence in an older binary does
not establish server removal; a declaration does not prove feature activation.
Swift storage fields, wire fields, native decoded state and Rust normalized
responses are kept distinct.

## iOS and Android compatibility

An explicit Android mode is feasible protocol work, but **it is not implemented**.
Changing the app identifier or platform header would leave material differences.

| Layer | Current Rust behavior | Android work still needed |
| --- | --- | --- |
| Identity and headers | Capture-derived iOS app/build/device headers, configurable device/install/session inputs | Android app/build, lowercase platform, model/manufacturer, Android ID and native locale/session semantics; optional header conditions validated on Android |
| HTTP encoding | Compact JSON with captured iOS slash escaping, captured content type and compression negotiation | Moshi null/key/number behavior, unescaped slashes, JSON charset and OkHttp negotiation; no global replacement of the iOS serializer |
| gRPC | Captured Swift UA, uncompressed sends, three-second unary deadline and native Hinge token | Android Wire gzip framing/headers, Android call options, native metadata and routing; static behavior still needs Android capture |
| App-visible response | HTTP status/headers retained; typed Rust models normalize documented fields | Android's local 204-to-200 mapping, permission refresh and region state are app-side behavior, separate from the server response |
| Authentication | SMS v2 and email validation | Android auth selection can include Firebase/Google branches; token and error handling must match the selected flow |
| Device proofs | No native proof provider | Google Play Integrity integration; ordinary Rust JSON/header generation cannot supply the native verdict |

The [Android transport/security report](android-transport-security-2026-11-06.md)
records those differences in depth. The [IPA transport/security report](ipa-transport-security-2026-11-07.md)
adds iOS header construction, auth, timeout/cache layers, TLS and device-proof
evidence. Neither artifact establishes TLS/HTTP2 fingerprint equivalence for Rust.

## Platform attestation

| Platform | First-party flow | Rust status |
| --- | --- | --- |
| iOS | POST /attestation/v1/challenge, then /attestation/v1/ios/attest or /attestation/v1/ios/assert; DCAppAttestService and device-key lifecycle | Protocol evidence documented. Fresh key attestation/assertion, persistence, expiry and native error/lifecycle handling are missing. |
| Android | POST /attestation/v1/challenge, Google Standard Integrity provider/requestHash, then POST /attestation/v1/android/verify | Protocol evidence documented. Native token provider, expiry/cache lifecycle and verification integration are missing. |

These flows are conditional on native configuration/lifecycle. They are not
established as mandatory calls before every API operation. Firebase phone app
verification, Incognia and FaceTec are additional, distinct integrations.
The detailed reports separate imported SDK support, concrete first-party use
and unknown backend enforcement.

## Focused next implementation work

1. Validate the older detail/traits routes against current iOS traffic before
   replacing paths or adding fallback requests.
2. Implement live receive/presence as explicit opt-in streams after recording
   incoming events, reconnect and foreground/background behavior.
3. Complete the chosen profile/preferences/moderation subset using the named
   field and workflow gaps, with offline request/response fixtures.
4. Add media/Unmatch only with their complete native transaction evidence;
   avoid guessing side-effecting request order.
5. Add separate platform profiles and native proof-provider integration only
   when Android behavior is captured and a supported device execution path is
   available.

## Evidence and validation

The reports and machine-readable catalogues retain binary hashes, file offsets
and evidence levels. See the [validation manifest](captures/ios-ipa-2026-11-07.audit-validation.json)
for source hashes and checks. The original IPA and private disassembly remain
outside the repository.

The merged runtime was validated with **87 crate tests and 11 generator tests**
before this documentation import. This import changes no Rust runtime source
or generated OpenAPI. The source audit recorded 75 crate tests at its earlier
baseline; those historical checks remain identified in the manifest.
Extractor self-checks and catalogue/link validation supplement those tests.
The app was not installed or executed, and no request was sent to Hinge.
Native runtime behavior, remote feature treatment and current server acceptance
remain unverified by this static audit.
