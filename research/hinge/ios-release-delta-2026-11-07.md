# iOS 10.11.0 / 11694: fresh artifact comparison

The supplied current IPA closes the version mismatch between the earlier iOS 10.6.0 static audit and the recorded 10.11.0 traffic. This is a fresh extraction from the actual 10.11.0 binary. It adds HTTP capabilities, retry machinery and chat domain changes while retaining the inspected protobuf maps and RPC set. It does **not** certify complete client parity or server acceptance.

The safe machine-readable [comparison](captures/ios-10.11.0-2026-11-07.comparison.json) contains old/current identities, the complete normalized name additions/removals, all selected model changes, architecture fields and offsets, endpoint changes and validation results. The older [iOS validation report](ios-validation-2026-11-07.md) remains the historical baseline; its build-specific offsets continue to describe 10.6.0 only.

## Artifact identity and provenance

| Property | Earlier supplied IPA | Current supplied IPA |
|---|---|---|
| Bundle | `co.hinge.mobile.ios` | `co.hinge.mobile.ios` |
| Version / build | 10.6.0 / 11691 | 10.11.0 / 11694 |
| Build SDK | iphoneos26.5 | iphoneos27.0 |
| Minimum OS | See original identity evidence | iOS 17.0 |
| Main executable bytes | 54,718,752 | 54,559,520 |
| IPA SHA-256 | `ebc32f07074f4e1c9f60352cc0e9c1bd80e7f70ff92bbad54da32a3ea158dee4` | `d6ef17ef20b20f9770dff25eb9c5d5bd7284a6495b3b46904b3d9ccd9c841bd7` |
| Main SHA-256 | `5b2617a420359f9ecb16fa7c5919f306ff305d9658a05c4cb0e637289089038a` | `ded83a063d44881594e3fc05ce856d0b96d5c9fd8d4de129c506c7b662f0a7e3` |

The current archive has 548 ZIP entries. All 389 files under `Payload/Hinge.app` were privately extracted; the HTTP bundle census covers 15 Mach-O files. Its main executable is thin ARM64 with `cryptid=0`. The archived main member equals the extracted main byte for byte. The strict code-signature check fails with modified-code/signature diagnostics. These hashes and observations identify the supplied decrypted artifact; they do not establish an untouched App Store package or that a live account would pass device attestation.

Version and build match the captured 10.11.0 client identity. Version matching strengthens comparison of retained code with those captures; it does not make every static capability an observed request or prove that a modified archive ran to produce the traffic.

## Extraction and comparison coverage

| Evidence unit | 10.6.0 | 10.11.0 |
|---|---:|---:|
| All Swift field descriptors | 9,473 | 9,779 |
| All reflected fields/cases | 33,568 | 34,946 |
| Selected first-party Core value models | 618 | 639 |
| Fields/cases in selected models | 3,188 | 3,251 |
| Networking conformances | 408 | 420 |
| Endpoint types | 187 | 192 |
| Explicit method capabilities | 191 | 197 |
| Route/prefix/error candidates, same expanded filter | 190 | 194 |
| Route-like literals, same expanded filter | 162 | 167 |
| Endpoint types with bounded route association | 139 | 142 |
| RPC paths / typed descriptors | 11 / 11 | 11 / 11 |
| Protobuf name maps / tag-name entries | 53 / 152 | 53 / 152 |

These units differ: a reflected model is not an endpoint, a method capability is not a full method/path contract, and a route candidate can be a prefix. The current catalogues retain each evidence category separately: [models](captures/ios-10.11.0-2026-11-07.models.json), [HTTP](captures/ios-10.11.0-2026-11-07.http-api.json), and [chat contracts](captures/ios-10.11.0-2026-11-07.chat-contracts.json).

The original HTTP filter omitted the `verificationstate/` and `v1/personalized/` namespaces. A bounded expansion recognizes them, and the same change was applied to a private old-build comparison extractor with its old hash guard and reviewed offsets intact. The original old catalogue has 189 candidates / 161 route-like literals; the fair old comparison has 190 / 162 because `/v1/personalized` was already retained. That recognition improvement is not a release addition.

Current HTTP cross-platform comparison uses the actual Android 10.12.0 catalogue. Of 151 Android method/path operations beyond the documented Rust surface, 130 have an iOS literal or prefix match, versus 123 in the equally filtered old iOS binary. Those counts identify research backlog, not certified iOS methods, platform equivalence or missing server features. The 42 documented Rust operation rows include four gRPC operations; 37 of the 38 HTTP rows have a literal/prefix match in both iOS builds. The remaining traits row remains unvalidated by this extractor.

## HTTP additions and a confirmed correction

| Current endpoint type | Explicit capability | Current route evidence | Strength and limitation |
|---|---|---|---|
| `ChatInsightsOptOutEndpoint` | GET and POST | `/user/v3/chat_insights_opt_out` | Endpoint conformance plus bounded caller/witness association; two distinct capabilities. Bodies and responses still need traffic or complete serializer tracing. |
| `IdVerificationSubmitEndpoint` | POST | `/idverification/v2` | Constructor-to-following-endpoint-witness association within the recorded bound. This does not replace every older identity-verification route. |
| `PendingVerificationsEndpoint` | GET | `/verificationstate/pending` | Route constructor and unique caller/witness association. |
| `VerificationStateConsentEndpoint` | POST | `/verificationstate/consent` | Route constructor and unique caller/witness association. |
| `PersonalizedViewEndpoint` | POST | `/v1/personalized/viewed` candidate | Both are newly retained, but a complete binding has not been established. The path getter at `0x1010cd414` loads an instance-stored String. Keep this as an unresolved candidate. |

These are the five added endpoint types; no endpoint type in the old inventory disappears. All five store the shared native `authScheme`, `domain`, and `path` fields. These fields describe request endpoint configuration, not their JSON request schemas.

`PoolHealthEndpoint` is a material shared-type correction: old `Networking.Gettable` and `/preferences/v2/pool-health` become current `Networking.Postable` and `/preference/v2/pool-health`. The current singular path and POST agree with the HAR evidence. The catalogue retains fresh conformance and constructor/witness addresses for review. This resolves the earlier static-versus-capture mismatch; it does not establish all response or request-field branches.

The like-for-like new route candidate set is `/idverification/v2`, `/user/v3/chat_insights_opt_out`, `/verificationstate/pending`, `/verificationstate/consent`, `/v1/personalized/viewed`, and `/preference/v2/pool-health`. The old plural pool-health path and ambiguous `/block` prefix are absent from the new candidate set. Absence of that one-component prefix does not establish removal of blocking functionality.

## Three request-body cases rebound to current bytes

The HTTP source extractor contained three manually reviewed, old-build observation blocks. The current adapter replaces **all three** with fresh instruction locations and range hashes. Merely changing the binary guard would have carried stale evidence forward.

| Family | Current audited behavior | Fresh evidence anchors |
|---|---|---|
| POST `/auth/sms/v2/initiate` | Two named dictionary entries: `deviceId`, `phoneNumber` | `0x1014aeca4..0x1014aecc4`, `0x1014aecf4..0x1014aed1c`; count instruction `0x1014aed58` |
| `/auth/sms/v2` | Four named entries: `deviceId`, `installId`, `phoneNumber`, `otp`; distinct retained POST and PUT branches | Key construction `0x1014adc84..0x1014add40`; count `0x1014add7c`; method tags at `0x1014adc30` and `0x1014adaa4` |
| POST `/rec/v2` | `activeToday`, `filterCircleMembers`, `newHere`, `playerId`; conditional `genderPrefId`; conditional `If-None-Match` | Key ranges around `0x101286ad8..0x101286c10`; four-entry count `0x101286bc0`; ETag header construction `0x101286df8..0x101286e28` |

All addresses are current ARM64 virtual addresses; ranges are end-exclusive. Exact disjoint ranges, file offsets and SHA-256 values are in the current HTTP JSON. Named-key/count behavior agrees with the earlier reviewed cases. Defaults, account/treatment selection, every intermediate transformation, all auth branches, response schemas and general request ordering remain outside this bounded review. The HAR remains evidence of an observed partial order and state reuse, not one mandatory app-wide sequence.

## Chat wire stability and native ownership changes

Every one of the 53 retained protobuf maps and 152 number/name entries matches the old build after normalizing the contract labels. All 11 RPC paths and generated call-type tags also match:

- Chat `Subscribe` is server streaming; `SendMessage`, `CreateConversation`, `ListConversations`, and `ListMessages` are unary.
- Presence `Connect` and Realtime `Open` are bidirectional streaming; Realtime `Publish` is unary.
- Health `Check` and `List` are unary; `Watch` is server streaming.

This establishes stability of the inspected map/descriptor corpus, not identity of every serializer instruction, unknown-field behavior, lifecycle policy or server payload. The catalogue separately retains native optional/repeated storage and explicitly hashes its joins to the earlier reconstructed Android schema corpus. The independent [Android 10.12.0 chat audit](captures/android-10.12.0-2026-11-07.chat-contracts.json) compares 30 custom message adapters / 99 forward-encoder fields with unchanged tag/codec/repetition signatures and separately checks three custom enums. This does not establish all decoders, defaults or oneof control flow. Rust implements four of these operations; native presence does not justify automatically opening every service or health stream.

The old `ChatCore.ChatManager` / `ChatManagerType` and `GRPCModule.ChatService` / `ChatServiceType` reflection names disappear. Current `ChatCore.ChatGRPCClientWrapper` has the message callback, `ChatGRPCClientType`, optional `SecureDataStore`, lifecycle repository and player repository. Separate `GRPCModule.ChatGRPCClient` retains host/port and a generic client wrapper specialized to the generated Chat NIO client and `ServerStreamingCall<SubscribeRequest, SubscribeResponse>`. Reflection therefore supports this current composition:

```text
ChatCore.ChatGRPCClientWrapper
  -> GRPCModule.ChatGRPCClientType / ChatGRPCClient
      -> GRPCClientWrapper<ChatServiceNIOClient, ServerStreamingCall<Subscribe>>
          -> GRPCChannel + EventLoopGroup + lifecycle/retry/health dependencies
```

This is a stored-dependency diagram, not a fully recovered execution schedule. The generic `GRPCClientWrapper` grows from 10 to 11 fields with `telemetry: GRPCConnectionTelemetry`. That new class stores a network monitor, port, service name and `NIOLockedValueBox<Error?>` for the last transport error. `GRPCHostProvider` now stores `GRPCPort`; new `GRPCPort` cases are `https` and `legacy`, and `GRPCNetworkType` includes cellular, disconnected, other and wifi. Case names alone do not establish numeric port choices, fallback order or observed stream use.

Reaction domain storage also changes. `ChatManagerReactionType.emoji` and its GRPCModule counterpart now carry a String. The separate `emoji` property disappears from reaction objects. Native send-reaction structures replace `emoji: String?` with `replacesReaction: ReactionType?`. Crucially, protobuf `Reaction.replaces_reaction` was already optional string tag **5** in both builds, and Rust already preserves it. It is not a newly discovered missing wire field. Exact previous-reaction enum-to-string conversion and runtime replace/remove/reply branches remain unresolved after bounded witness review. Capture a replacement of one existing reaction with another before changing Rust’s wire transformation or inventing an additional RPC.

## Additional first-party model changes

The selected value-model inventory adds 23 types and loses two normalized names, with named field/type changes in 16 shared types. The complete old/new records are in the comparison JSON. Anonymous context addresses are normalized only to prevent relocation noise; raw offsets and type references remain available.

The additions cover emoji category/character storage; verification-on-demand consent and verification state; chat-insights opt-out status; passing-thoughts recommendations; V3 bottom-sheet schema; paywall frequency decisions and entry points; Stripe session type; preference constants; and religion importance. `EmojiRepository` is an empty reflected **struct** in this value-model selection: its name does not prove a repository class or active data flow. Separate protocol/repository classes are included where retained in the architecture delta.

Shared enum/case changes include `pressAndHoldToReact`; six additional flow-step names including `requiredVerifications`; additional gender-identity and orientation cases; orbit/passingThoughts report entries; ID as a selfie-verification type; and paywall-frequency intervention. `NudgeTemplate.bottomSheet` now references `BottomSheetV3Schema` and a V3 template ID appears. `BottomSheetV2Schema` and `PersonalizedTierRepositoryError` no longer occur in this selected model set. These are evidence of native storage changes, not proof that every old wire value or server feature was removed. Swift case spelling and optionality do not establish encoded raw strings, omission rules or server requirements. Three composite model type renderings remain substitution-sensitive and are explicitly marked.

## Transport, proofs and dependencies

The independently reviewed [current transport/security evidence](captures/ios-10.11.0-2026-11-07.transport-security.json) owns the byte-level header, retry, restriction and attestation conclusions. A material current addition is `Networking.HingeRetryScheme`, `LegacyRetryScheme`, `RetryScheme` and five-field `RetryState`, with request-ID and retry metadata not present as corresponding literals/types in the old artifact. Current domain witness selection ties the Hinge scheme to the inspected Hinge domain; the recommendation and attestation endpoint witnesses forward that domain. The inspected selection chain chooses HingeRetryScheme for HingeDomain and LegacyRetryScheme for DevAdminDomain; RecsEndpoint and AttestationChallengeEndpoint forward their domain. The checked convenience wrapper supplies three client retries. Exact per-operation overrides and other SDK transports remain unknown.

| Checked transition | Request identity and budget | Delay / refusal behavior |
|---|---|---|
| Initial attempt | Seed UUID from original Request; `serverAttempt=0`; lowercase UUID and decimal attempt headers | Zero initial delay |
| Accepted HTTP 500–599 `serverError` | Retain UUID, increment server attempt, preserve client budget | Requires parsed `X-Hinge-Max-Retries >= nextAttempt` and at least 1; absent/unparseable maximum becomes 0 |
| Server strategy | `disabled` blocks; absent strategy selects linear | Linear 500 ms × next attempt; exponential doubles from 500 ms with 30 s cap; other strings use 500 ms; no jitter call observed in this branch |
| `serverUnreachable` client fallback | Decrement client budget; generate a fresh UUID and reset server attempt | Increase client delay by 0.5 s; not a general HTTP-error retry |
| 401/403/422/429/433/444/460 refusals | Excluded from the checked retry path | No automatic retry inferred for these statuses |

Strategy comparisons are case sensitive while header-name lookup is normalized. The inspected parser has no established extra small cap on a positive server retry maximum. These are static branch semantics, not measured retry timing or permission to retry arbitrary mutations. Captured retry attempts were 0; actual retry response headers, cancellation and operation overrides still need evidence. Do not extrapolate the checked policy to every endpoint or SDK.

The fresh review retains optional WAF-cache handling and the attestation challenge/attest/assert paths with rebound anchors. Checked attestation lifecycle handling gates foreground work on Onboarding/Main state and the test value of `BAD_DeviceAttestation`; entering Main also checks the flag. Retained registered state includes optional assertion expiration. A zero-producing flag witness is compatible with a control fallback, but the exact missing-config/default-selection path is not fully recovered, so a universal runtime DA-OFF default is not established. It does not establish that a proof is mandatory for all accounts/requests, that static configuration determines current server enforcement, or that another platform’s proof can substitute. The earlier HAR cookie/state analysis and observed attestation reuse remain historical traffic evidence. Neither an HTTP restriction code nor presence of proof machinery establishes the cause of a ban or a hidden ranking policy.

The [framework comparison](captures/ios-10.11.0-2026-11-07.frameworks.json) records 12 embedded framework version/build pairs. FaceTec metadata changes from 10.1.9 to 10.1.19; the other 11 metadata pairs match. **All 12 whole executable hashes differ.** SendbirdChatSDK, SendbirdAuthSDK and Lottie have equal nonempty selected `__text`, `__const` and `__cstring` sections; FaceTec differs in those sections. Eight other framework executables have empty `__text` in both archives, so equality there says nothing about their SDK implementations. Do not describe 11 SDK binaries or implementations as unchanged or infer where their implementation code resides from carrier metadata alone.

## Reproduction and checks

The [extractor adaptation manifest](captures/ios-10.11.0-2026-11-07.extractor-adaptation.json) records exact source hashes, ordered substitutions, unified patches, adapted hashes and invocations. Reconstruct adapters privately and verify the hashes. Original scripts, old guards and historical catalogues remain intact. The generic Swift extractor needs no adaptation; models and chat receive current-source guards and identities, chat cardinality follows both newly split classes, and HTTP receives the current guard, rebound body ranges and bounded namespace expansion. The old Markdown report writer is explicitly rejected by the current HTTP adapter because it embeds old-build claims.

Validation passed:

- A second fresh reflection extraction and all three current catalogue generations are byte-identical to their published/private reference outputs.
- Independent standard-library reads verify all 639 selected model descriptors, 3,251 field/case names and flags, and 1,425 raw type references; 121 additional current architecture fields were independently checked.
- All 53 protobuf maps / 152 entries, 11 path C strings, 11 call-type stores, 192 endpoint names/conformances and 197 method conformances match current bytes/metadata.
- All 12 rebound request-construction byte ranges match their hashes, and all three dictionary entry-count instructions match. A separate independent rehash also matches all 94 current transport/security source ranges.
- Swift, model, chat and HTTP extractor self-tests pass. All three current adapters reject old-build inputs; the current HTTP adapter rejects the old report writer.

No application code or live network behavior changed in this audit. Rust runtime tests would not establish these documentation and binary-extraction claims and were not substituted for byte validation.

## Work this evidence now supports

Use current PoolHealth path/method evidence when reconciling implementation and retire the old static mismatch. Plan typed, evidence-backed coverage for chat-insights settings, verification consent/pending state and ID-verification submission; first recover exact request/response serialization. Keep the personalized-view route binding explicitly pending. Preserve existing protobuf tag 5 while collecting reaction-replacement behavior. Model stream ownership and connection telemetry separately from message serialization. Review current retry semantics against Rust using controlled offline fixtures rather than introducing blanket retries.

Remaining high-value captures are new-route request/response bodies and headers; consent/verification outcomes; reaction replacement including transition to/from Hinge-like reactions; conversation removal and realtime state propagation; stream reconnect/background/foreground behavior; and naturally occurring retry headers or responses. Existing captures do not establish unused routes, every account treatment, all status branches, every proto variant, or pristine-device proof requirements. Account enforcement and backend implementation details remain unknown unless supported by direct evidence.
