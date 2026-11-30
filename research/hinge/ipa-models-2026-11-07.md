# iOS model evidence and Rust coverage

The supplied iOS 10.6.0 build 11691 binary retains Swift reflection metadata.
The [model catalogue](captures/ios-ipa-2026-11-07.models.json) records **618
first-party Core value types and 3,188 stored properties or enum cases**,
including offsets and recovered types. It supplements the
[HTTP endpoint catalogue](ipa-http-api-2026-11-07.md) and
[native chat wire analysis](ipa-chat-contracts-2026-11-07.md).

## What the metadata establishes

Each record identifies a native struct or enum, its stored fields or cases,
and type references in this exact binary. It includes local edit/cache/domain
types as well as explicitly named network models. These are different layers.
For example, native preferences store `maximumDistance` as a Foundation
measurement, while the captured JSON uses `maxDistance`. A Swift property is
therefore **not automatically a JSON key or request body field**.

The catalogue does not infer Codable key aliases, required server fields,
default values, serialization omissions, enum raw values or protobuf tags.
Those need the endpoint's serialization code, compiled protobuf functions,
or traffic. The existing Android Moshi adapters and captured iOS bodies remain
stronger evidence for many HTTP wire shapes.

Expanded Swift type names can shift substitution indexes in composite
manglings. The catalogue flags these renderings as substitution-sensitive and
retains their raw type-reference bytes and symbolic text. A fully rendered
type is not automatically a verified composite associated-value contract.

## Current implementation and remaining model work

| Area | Evidence in this IPA | Implemented in Rust | Remaining |
| --- | --- | --- | --- |
| Self profile updates | `PlayerCore.PlayerPatchRequest` stores optional `circleOptIn`, `isPaused`, `isLastActiveOptIn`, and `profile` | [Profile update](../../crates/hinge/src/client/profiles.rs) sends a `profile` wrapper with the exposed `ProfileUpdate` fields | Native pause, last-active and Circle controls are not exposed by this typed helper. Property spellings here do not replace captured/Android JSON names. |
| Profile fields | `PlayerCore.PlayerResponse.UserProfileNetworkModel` includes name/contact, family plans, pets, pronouns, orientation, location, work/education and other profile properties | [Models](../../crates/hinge/src/models.rs) represent many read fields; `ProfileUpdate` deliberately exposes fewer editable fields | Read support does not imply a supported update workflow for every field. Full native editing is incomplete. |
| Content | `UserProfileCore.UserContentNetworkModel` includes media, prompt poll, text/voice/video prompts, date ideas, endorsements and ephemeral answers | Existing content reads, answer updates, prompt-poll/video-prompt JSON operations and content deletion | Complete upload, CDN authorization, media replacement, date-idea, endorsement and ephemeral-content workflows are missing. |
| Media | `UserProfileCore.MediaNetworkModel` retains URL, CDN/content IDs, dimensions, crop, source, caption and verification properties; AssetCore retains local/remote asset variants | `PhotoAsset`, content and chat file models retain parts of these contracts | A parsed media object does not upload or commit an asset. Voice/video processing, cancellation and cleanup need their own workflow evidence and implementation. |
| Preferences | `PreferencesCore.Preferences` stores verification selection, distance polygon/type, gender-specific ranges, dealbreakers and other selectors | [Preference update](../../crates/hinge/src/client/payload.rs) serializes the current Rust `Preferences` subset; reads retain some additional fields | Polygon/distance-mode and verification-selector updates are not exposed. Native selection order, unit conversion and default behavior are not established by field metadata. |
| Content settings | `UserSettingsCore.UserContentSettings` stores three optional booleans | `UserSettings` represents all three as `Option<bool>` and preserves explicit `false` | Full wire/default behavior outside the captured and adapter-checked cases remains bounded by those sources. No new mismatch was established by these properties. |
| Recommendations | Native models retain per-feed origin/permission, preview recommendations, grouped view tokens, optional rating token and pairing | [Recommendations](../../crates/hinge/src/client/recommendations.rs) and [public reads](../../crates/hinge/src/client/profiles.rs) preserve scoped authorization, previews and request context | Native UI scheduling, all recommendation pills/treatments and domain transformations are not implemented. A native model's `subject` is not proof of a JSON `subject` key. |
| Ratings | `RatingsCore` distinguishes like, skip, snooze, block and end ratings; like/skip models include optional top-photo identifiers | [Ratings](../../crates/hinge/src/client/ratings.rs) implements initiate like/skip and respond, with optional caller-controlled metadata | Dedicated native snooze, block, end/Unmatch and queued-rating persistence/reconciliation workflows are missing. |
| Text moderation | `TextReviewCore.TextReview` stores `hcmRunId` and `isHarmful` | The internal rating comment review reads `hcmRunId` and supplies it on the rating | The helper does not model the native harmful-text decision flow. Chat moderation, user confirmation and timeout behavior are not implemented. |
| Authentication errors | `AuthCore.AuthError` distinguishes duplicate accounts and untrusted device; `DuplicateAccount` stores identifier/avatar/creation time | [Authentication](../../crates/hinge/src/client/auth.rs) supports SMS v2, email device validation and structured HTTP refusals | Duplicate-account resolution, alternate providers, refresh/logout and all native challenge selection remain outside the typed flow. |
| Notifications | Native types distinguish email/push settings and per-sender chat notification settings | [Settings](../../crates/hinge/src/client/settings.rs) reads the email/push wrapper | Typed push-token registration and conversation-level notification updates are missing. |
| Data export | Native status distinguishes unrequested, processing and completed with an optional URL | `ExportStatus` retains status and optional URL fields including Android-confirmed `deliverySignedUrl` | Export initiation, category choice, download lifecycle and native state transitions are missing. |
| User traits | IPA `UserTraitsCore.UserTraits` stores `userDefined` and `inferred` string lists. Android's UserTraitsResponse adapter has `identity` and `preference`, whose categories use `user_defined` and `inferred` | The older helper calls `/user/v2/traits` and decodes `{traits:[{id,userInput}]}` or a bare array | The retained `/user/v2/usertraits` family needs its own response contract and category behavior. A URL-only replacement would not modernize this DTO. |

These are implementation boundaries, not a list of newly introduced defects.
This audit adds evidence; it does not expand the runtime API or rewrite the
capture-derived defaults to match an older binary.

## Catalogue coverage and reproduction

The generic parser recovered 9,473 field descriptors and 33,568 fields across
the main executable, including SDKs and UI. The public selection retains value
types from first-party Core modules; endpoint objects, classes/protocols,
Hinge UI types and selected infrastructure modules are excluded. Native gRPC
contracts are published separately. The selection rule and module counts are
recorded in the JSON. All selected property types have a nominal rendering;
**three composite type renderings are substitution-sensitive hints**. Their
raw type references, field names and offsets are retained.

The parser resolves relative nominal/protocol references and dyld indirect
references without loading or executing the app. All offsets are file offsets
in the SHA-256 identified main executable, not addresses from a running phone.

```sh
rtk proxy python3 research/hinge/tools/extract_ios_swift.py --help
rtk proxy python3 research/hinge/tools/audit_ios_models.py --self-test
rtk proxy python3 research/hinge/tools/audit_ios_models.py \
  --reflection /private/analysis/swift-fields.json \
  --output research/hinge/captures/ios-ipa-2026-11-07.models.json
```

The input is generated by [extract_ios_swift.py](tools/extract_ios_swift.py)
from the extracted main executable. The catalogue generator is
[audit_ios_models.py](tools/audit_ios_models.py). Full binary/decompiler
output, tokens, account data and SDK key values are excluded from the public
catalogue.
