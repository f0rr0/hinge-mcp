# Android 10.12.0 release delta — 7 November 2026

The downloaded 10.12.0 / 168201331 APKM adds **three Retrofit method/path pairs**
and eight JSON adapters compared with the audited 10.11.0 / 168201321 bundle.
No previously retained Retrofit pair disappears. The checked common model,
chat, attestation and transport evidence remains consistent within the explicit
static comparison below. This is a version refresh, not a live Android parity
certification or a reason to change iOS defaults.

## Artifacts and variant scope

| Item | Verified result |
| --- | --- |
| New APKM SHA-256 | `d27f4189ba45100577153adce1d44f79343dc4d1c1a1a4d038eb8ef4f1b424df` |
| New base APK SHA-256 | `8f07cd705ff249169e258a27d3c78a4d8097e1364ed83b8f36ccba1c15648bb1` |
| Binary manifest | `co.hinge.app`, version 10.12.0 / 168201331; compile SDK 37, target SDK 36, min SDK 32 |
| Packaging | Base, arm64 native split, xxhdpi resource split |
| Signatures | All three APKs verify with the same signer certificate as the prior bundle |
| Signer SHA-256 | `3c9e975e34b99eaab1e6ce0955bdb7f5499e36cbba56619c1eeed196c5635e5f` |
| Provenance boundary | Internal signature consistency is verified; official-release identity is not independently authenticated |
| Execution | No APK execution, platform token issuance or Hinge request |

The older audited APKM is an API-29 multi-density variant, while this downloaded
10.12.0 APKM is an API-32 arm64/480dpi variant. Different minimum SDKs and split
counts can reflect packaging variants. They do **not** prove Hinge globally
raised its Android support floor or dropped a density/device class.

The [delta evidence](captures/android-10.12.0-2026-11-07.delta.json) retains
split hashes, signature results, binary-resource observations, source references,
contract differences and limits. Prior [10.11 validation](android-validation-2026-11-07.md)
and its catalogues remain preserved.

## Inventory delta

| Metric | 10.11.0 | 10.12.0 |
| --- | ---: | ---: |
| Retrofit declarations | 191 | 194 |
| Unique method/path pairs | 184 | 187 |
| Service interfaces | 40 | 42 |
| Generated first-party JSON adapters | 542 | 550 |
| Catalogued JSON property entries | 1,941 | 1,961 |
| Referenced/retained JSON enum types | 22 | 22 |
| Enum constants | 199 | 199 |
| Unresolved generic method signatures | 0 | 0 |
| Resolved interface/client bindings | 40 | 42 |
| Direct OkHttp request-builder sites | 8 | 8 |
| Direct network primitive candidates | 31 | 31 |
| Static URL-origin set / DEX-origin set | 51 / 51 | Same sets |

The version-scoped [HTTP inventory](captures/android-10.12.0-2026-11-07.http-api.json)
and [JSON model catalogue](captures/android-10.12.0-2026-11-07.json-models.json)
retain DEX indices, annotations, parameters, response types, source hashes and
uncertainty. They do not turn candidates into active endpoints. The three
direct OTLP paths remain separate from the Retrofit total.

All 184 common method/path pairs agree on the checked parameter annotation
kinds/names/values, declared body types, retained DTO response-type trees and
encoding. Obfuscated framework/enum names are bounded comparison placeholders;
this alone does not prove every wrapper or custom adapter is equivalent.
The current 42-operation Rust surface therefore still has 36 HTTP routes
corroborated by Android declarations and two older HTTP routes unmatched;
151 Android method/path pairs lie outside its documented operations.

## New network contracts and their consumers

| Added declaration | Static request/response | Client evidence and implementation boundary |
| --- | --- | --- |
| `GET /emoji/v1/source` | Optional `If-None-Match` parameter; HTTP response wrapper containing `Map<String, EmojiSetResponse>` | `vu6.a` binds authenticated K; `nt6` uses the request/cache wrapper and labels the operation Get Emoji Source. No Rust typed implementation. |
| `PATCH /orbit/configuration` | `OrbitConfigurationPatchRequest` → `OrbitConfigurationResponse` | `fwd.a` binds authenticated K; caller through `l99`/`ls6`. Side-effecting configuration work, not a discovery bootstrap request. |
| `POST /orbit/drop` | No declared body → existing `OrbitDropResponse` | `fwd.b` binds authenticated K; retained caller/DI chain exists. No Rust helper or native-traffic validation. |

`nt6` has an ETag/cache-aware response path through `j80.b` and expects one
language entry from the returned map, otherwise raising an IOException.
The source also supplies cache/retry duration parameters; this comparison does
not promote their obfuscated constants to a universal refresh schedule. Native
traffic is needed for actual validators, response language grouping, cache
expiry and error behavior.

The new Orbit request wraps `configuration`, a list of
`OrbitConfigItemUpdate` values. Each item recognizes `kind`, `value`, `isUsed`
and `config`; the response also wraps `configuration`. The key-linked adapter
checks reject missing/null `configuration`, and an item requires `kind`.
Other optional/default semantics remain bounded by their actual adapters.

The prior 10.11.0 Retrofit inventory contains no Orbit routes. The 10.12.0
inventory adds `PATCH /orbit/configuration` and `POST /orbit/drop`; its
`fwd.java:16` declaration establishes POST, with no declared request body.
The pre-existing `OrbitDropResponse` model does not establish an older GET
route. No user-facing product name, feature rollout or action sequence is
inferred from the internal Orbit namespace. Implement only the selected flow
after its actual native transaction has been observed.

## Model and enum comparison

The eight added adapters are:

| Model | Recognized keys | Layer |
| --- | --- | --- |
| `EmojiResponse` | `char`, `name`, `category`, `categoryLabel`, `skinTones`, `searchTerms` | Network response item |
| `EmojiSetResponse` | `emojis` | Network response value |
| `SkinToneResponse` | `char` | Nested network response |
| `EmojiCacheData` | `eTag`, `emojis` | Local persistence |
| `OrbitConfigItemUpdate` | `kind`, `value`, `isUsed`, `config` | Request item |
| `OrbitConfigurationPatchRequest` | `configuration` | Request wrapper |
| `OrbitConfigurationResponse` | `configuration` | Response wrapper |
| `OrbitStoredReveal` | `dropId`, `userId` | Local persistence |

The existing `OrbitStoreState` adapter additionally recognizes
`invalidatedDropId` and `revealedCandidate`. These are local state fields;
adding them to an unrelated network body would invent protocol behavior.

The comparison went beyond key lists. Across the 542 common adapters,
normalized imported/nested types, parameterized aliases, enum labels/explicit
JSON names and obfuscated factory names were compared with per-key adapter
registrations, decoded type hints, key-linked missing/null rejection, sealed
discriminators/variants and default-constructor presence. **541 agree on this
bounded shape**; the remaining change is the local OrbitStoreState extension.
A nested SubscriptionBundle.Addon import-spelling difference was checked
against the source and resolves to the same products-package type.

All 22 enum label/explicit JSON-alias multisets, containing 199 constants,
agree after obfuscation normalization. This is not a complete proof of every
custom enum adapter. The comparison also does not establish identical default
values or arbitrary decoder/control-flow equivalence. Existing Rust-used SMS,
attestation, recommendation, rating and profile DTOs fall within the agreeing
shape set; native 10.12 responses and all feature variants remain uncaptured.

## Chat, transport and security refresh

The [chat comparison](captures/android-10.12.0-2026-11-07.chat-contracts.json)
finds all 30 custom chat/presence/realtime message identities retained, with
**99 forward-encoder tag/codec/repetition signatures unchanged**. The two
reaction enums and realtime SubscribeError enum retain their checked names,
ordinals and integer values. Message metadata still uses string keys and
MetadataList values, with repeated strings inside MetadataList. All eight
previously retained RPC paths remain. This does not prove every decoder,
oneof/default rule, stream lifecycle or Android wire behavior unchanged.

| Layer | Latest recheck | Remaining limit |
| --- | --- | --- |
| Wire / OkHttp | Wire 7.1.0 runtime constant and OkHttp 5.5.0 fallback retained | Exact first-party builder configuration takes precedence over generic defaults |
| gRPC setup | Read timeout 0, connect 30 seconds, ping 25 seconds; port fallback 50051 and GHP flag machinery retained | Actual remote treatment, deadline/framing and runtime port need Android traffic |
| REST construction | Authenticated, preauth and metrics provider families; metadata and retry wrappers retained | No complete interceptor/control-flow equivalence proof |
| Cookies | Core OkHttp builder retains default `NO_COOKIES` | The current Rust cookie session behavior belongs to the observed iOS profile |
| Trust | Compiled resource still has system anchors only, no user anchor/pin-set | Not an app-wide no-pinning assertion or SDK trust-policy proof |
| Attestation | Same challenge/verify DTO shape, BAD_DeviceAttestation gate, DA-ON/DA-OFF off fallback, provider/cache/lifecycle machinery | Actual treatment, backend enforcement and verdict policy unknown |
| Native libraries | All 11 native library payloads are byte-identical | Native behavior has not been exhaustively recovered or executed |
| Dependency metadata | Checked Integrity 1.6.0, Firebase Auth 24.2.0, reCAPTCHA 18.6.1, OpenTelemetry 1.63.0/contrib 1.58.0-alpha entries unchanged | Metadata presence is distinct from per-flow activation |
| Telemetry | OTLP logs/traces/metrics paths and both telemetry origins retained | Actual token, batch contents, compression, activation and backend pipeline remain unobserved |

The latest attestation foreground mapping was followed again: `bn0` maps auth
state through `qq` case 6 and `bn` case 11 to `k7l.a`, whose native state label
is isAuthenticated. `um0` combines it with foreground and clears/cancels expiry
work when false. `yg5`/`zg5` retain the gate and treatments; `xte` still passes
the challenge into requestHash and handles expired provider error -19. This
supplies no new evidence that attestation is mandatory for every request, that
an error body replaces proof, or that any specific verdict caused a restriction.

## Reproduction and validation

The old extractor contains build-specific obfuscated names. Running it unchanged
against this APK would misclassify annotations, adapters and direct senders.
A sanitized exact [extractor adaptation](captures/android-10.12.0-2026-11-07.extractor-adaptation.json)
contains the base/adapted script hashes, full unified patch, recovered symbol
bindings, enforced APKM hash guard and expected counts. Applying that patch
privately reconstructs the extraction script byte for byte. It does not change
the preserved 10.11 extractor or earlier evidence.

```sh
# Extract full_unified_patch from the adaptation JSON into a private patch file,
# after checking base_sha256 against research/hinge/tools/extract_android_http.py.
rtk proxy patch -o /private/analysis/extract_android_http_10_12.py \
  research/hinge/tools/extract_android_http.py /private/analysis/extractor.patch
rtk proxy python3 -B /private/analysis/extract_android_http_10_12.py --self-test
rtk proxy python3 -B /private/analysis/extract_android_http_10_12.py \
  --apk /private/downloads/hinge-10.12.0.apkm \
  --sources /private/analysis/jadx-simple/sources \
  --output-dir /private/analysis/inventory
```

Full simple JADX 1.5.5 used no method/anonymous/Kotlin-lambda inlining, no moved
inner classes, no replaced constants and no debug info. It exited 3 with
47 reported decompilation errors elsewhere. All 550 DEX-defined generated
adapter sources are present; none has a recorded adapter decompiler error.
Source hashes and bounds are validated separately from semantic conclusions.
The [version validation](captures/android-10.12.0-2026-11-07.validation.json)
records reproduction, source-reference checks and provenance.

No runtime fixes are made from this refresh. It adds an ETag-aware read family,
feature-specific mutation evidence and newer corroboration for existing work.
Native Android capture, selected UI workflows, complete defaults/decoder rules,
platform proof integration and server acceptance remain the next evidence gaps.
