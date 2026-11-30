# APK-wide API audit — Android 10.11.0, 6 November 2026

For current decisions, use the [unified native-client reconciliation](native-client-reconciliation-2026-11-07.md)
and [implementation roadmap](implementation-roadmap-2026-11-07.md). This document
remains a dated evidence appendix; original capture counts and historical
implementation/repository reviews retain their original scope.

This audit covers the supplied co.hinge.app APKM, version 10.11.0/build 168201321.
It joins retained DEX HTTP annotations, generated JSON/protobuf adapters,
application/client call sites, the existing Rust implementation, and the earlier
iOS captures. No APK execution or live Hinge request was performed.

## What is documented

| Requested area | Result and evidence |
| --- | --- |
| All known HTTP calls | [HTTP catalogue](android-http-api-2026-11-06.md): 191 retained Retrofit declarations, 184 unique method/path pairs, 40 interfaces, plus direct/dynamic/native candidate inventories with explicit limits |
| Existing Rust calls versus APK | [Parity matrix](android-rust-parity-2026-11-06.md): all 42 documented operations; 36 HTTP route matches, 4 chat RPC matches, 2 older HTTP paths not found |
| Unmodernized calls | [Machine-readable parity audit](captures/android-2026-11-06.rust-parity.json) lists 148 Android HTTP method/path pairs without a documented Rust operation, preserving declaration IDs and DTO links |
| Known request/response fields | [JSON adapter catalogue](captures/android-2026-11-06.json-models.json): 542 Hinge generated adapters and 1,941 key entries, 22 enum types/199 constants, nested-type hints, null/missing rejection evidence, sealed variant labels, hashes and source lines |
| Chat, presence, realtime, media | [Chat contract report](android-chat-contracts-2026-11-06.md): 8 gRPC paths, 12 adjacent HTTP/media operations, 34 protobuf messages, enum/payload/error definitions, sequence and lifecycle observations |
| Android behavior and security | [Transport/auth/attestation report](android-transport-security-2026-11-06.md): 20 header observations, 10 auth contracts, serializer and response transformations, retry/session rules, TLS trust, Play Integrity and other verification integrations |

Counts refer to recovered evidence from this artifact. A retained declaration
is not proof that every account/build treatment calls it or that its server
currently accepts it. A matching path is not a claim of complete nested-model,
header, default-value, platform-proof or native-runtime parity.

## Changes made after comparing the existing implementation

The Rust profile remains capture-derived iOS. Confirmed shared-contract
omissions were corrected without adding startup calls, telemetry, mutations,
or retries:

- Retain alcPriorityLikesLeft, public-content predictionId, and export
  deliverySignedUrl, with the names/types established by Android adapters.
- Accept null/missing smart-photo settings; preserve explicit false for updates.
- Expose optional integer genderPrefId on recommendations.
- Expose caller-controlled topPhotoContentId and string-map data for initiation;
  expose hasPairing/content/data and optional sortType for rating responses.
  Unspecified new inputs are omitted, preserving existing iOS request bytes.
- Preserve gRPC status-details bytes and metadata in redacted Debug diagnostics.
  Unpack the first native SendMessageError using the exact Any type URL;
  malformed/unknown details remain available as raw diagnostics.

The generated OpenAPI and Scalar artifacts include these contract corrections,
including grpc-status-details-bin error metadata. Generic raw access does not
count as a modernized typed implementation of the 148 remaining routes.

The parity JSON also exposes intentional subsets and unresolved gaps: profile
PATCH does not expose paused/circle/last-active controls; preferences do not
expose every Android distance/verification selector; some response wrappers
normalize/discard fields; native account/flow/config/billing/media/verification
families are largely unimplemented. These are not silently marked complete.

The older GET /user/v2/traits helper has no matching declaration in this APK.
Android instead declares GET /user/v2/usertraits. GET /like/subject/{subjectId}
also has no retained match. Neither absence proves an iOS endpoint was removed,
and no speculative fallback request or global route replacement was added.

## Android can change both the request and the app-visible response

Concrete differences include Android platform/build/device metadata; OkHttp UA
and retry-context UUID headers; compact Moshi JSON without iOS slash escaping;
default null omission; gzip negotiation; and native gRPC compressed framing.
The Android unary call sites inspected do not apply the iOS capture's
three-second deadline. Port, feature flags and call selection can be remotely
configured.

Android also transforms local results/state: 204 responses become 200 in its app
response object; region hints are stored; permission checksum changes can
schedule an additional refresh; some protocol failures become synthetic errors.
Wire status, local app status and decoded DTOs must therefore remain separate
observations. The reports preserve this distinction.

An explicit Android transport profile is feasible future work. A platform header
switch would not deliver parity. It needs its own serializer/framing/options,
device/install/session inputs, auth strategy, and authorized Android captures.
The current Rust app does not claim to be an Android native stack.

## Android attestation exists and is platform-backed

The app has a first-party authenticated sequence:

1. POST /attestation/v1/challenge.
2. Prepare/use Google's Standard Integrity token provider, binding the challenge
   through requestHash.
3. POST /attestation/v1/android/verify with challenge/integrityToken or structured
   clientError.
4. Cache/schedule from the returned expiration under feature/lifecycle rules.

The report records exact fields, error mappings, flags, retry/cache behavior,
and Google primary references. This is separate from alternate Firebase phone
auth app verification, reCAPTCHA, Incognia signals, and FaceTec flows.

Rust can represent the protocol, but a desktop process cannot produce Google's
accepted Hinge app/device verdict by reproducing JSON or headers. The Rust client has no Android token provider integration.
Static code does not establish whether a remote treatment currently enforces
attestation for a particular account or call.

## Evidence quality and reproduction

The HTTP extractor parses DEX annotations and generic signatures, so unrelated
JADX method failures do not erase retained Retrofit declarations. Generated
adapter inventories are cross-checked against DEX-defined adapter classes.
Direct builder, dynamic and string-only candidates are kept separate. Source
paths, line numbers and SHA-256 values let findings be rechecked privately.

The APK-wide audit extends the [initial provenance](apk-chat-analysis-2026-11-06.md)
and the [iOS timeline](ios-capture-2026-11-06.md). Android-source behavior and
iOS captured behavior are not conflated. Chronology is event/configuration
dependent; it is not promoted to a mandatory whole-app request sequence.

Run the public evidence join with:

    rtk proxy python3 research/hinge/tools/audit_rust_android_parity.py --self-test
    rtk proxy python3 research/hinge/tools/audit_rust_android_parity.py

The HTTP report documents extraction commands for the supplied APK plus the
private decompiler directory. No app credentials or live server access are
required. Full extracted implementation code, SDK key constants and raw
account captures are excluded from public evidence.

Validation: 75 Rust tests, 11 generator tests, source/extractor self-checks,
schema compilation and static cross-reference checks. The [validation manifest](captures/android-2026-11-06.audit-validation.json)
records completed checks. The native/resource scan covered 11 arm64 libraries
and 186 resources/assets; its 121 distinct string-only URL candidates are not
promoted to callable endpoints. Android client parity still needs runtime
capture. No native Android runtime capture, server acceptance,
full opaque native-SDK reverse engineering, TLS/HTTP2 fingerprint equivalence,
or feature-treatment coverage is claimed.
