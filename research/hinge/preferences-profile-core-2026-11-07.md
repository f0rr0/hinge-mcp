# Core preference and profile updates

Implemented 7 November 2026 after the [profile/match/permission slice](profile-permission-core-2026-11-07.md).
This adds sparse preference and profile/control writes, modernizes selected
preference reads, and keeps dependent caches coherent. It adds no endpoints or
automatic workflow. The [evidence ledger](captures/preferences-profile-2026-11-07.implementation.json)
records current native sources, byte ranges, capture observations and offline checks.
The [following Likes/skip/comment-review slice](ratings-review-core-2026-11-07.md)
adds the selected outgoing review decision flow. This report/ledger keeps its
earlier verification and runtime-hash snapshot.

## Supported contracts

| Surface | Result |
| --- | --- |
| Selected preference read | All 25 Android adapter keys are represented, including metadata, nullable legacy ranges, distance polygon/mode and `selfieVerifiedV2`. Numeric selection IDs remain integers, including unknown values. Missing/null normalize to `None`; empty arrays, false and zero remain distinct. |
| Preference update | One PATCH containing an array with one sparse `Preferences` item. All 20 native item keys are represented. Unselected fields are omitted instead of sending a full preference replacement. |
| Dealbreakers/ranges | All 18 dealbreaker keys, including priority order, polygon and verification flags. Gender keys are exactly `0`, `1`, `3`; omitted genders are not serialized as null. Provided ranges require both bounds in ascending order. |
| Profile update | `ProfileUpdateRequest` is the user-level envelope: optional `profile`, `paused`, `lastActiveOptIn`, `circleOptIn`. Controls can be changed without supplying profile fields. |
| Editable profile fields | All 32 current Android patch keys, including work/education, family plans, pets, pronouns, orientation, display text and location. Existing enum inputs still become numeric wire values. Attribute visibility remains explicit. Read-only/contact/verification fields are not copied into edits. |
| Location | All 15 optional native location keys are represented. Supplied coordinates must be finite and within geographic bounds. Android uses Float coordinates; Rust retains its existing iOS-oriented f64 representation. No Android precision/transport parity is claimed. |

Use `..Default::default()` to select only the fields you intend to edit:

```rust,no_run
use hinge_rs::models::{Preferences, ProfileUpdate, ProfileUpdateRequest, Works};

# async fn edit(client: &mut hinge_rs::Client) -> Result<(), hinge_rs::errors::HingeError> {
client.settings().update_preferences(Preferences {
    max_distance: Some(30), // Native wire value; this helper performs no unit conversion.
    distance_filter_type: Some(1), // Radius; polygon uses 2.
    ..Default::default()
}).await?;

client.profiles().update(ProfileUpdateRequest {
    paused: Some(false),
    profile: Some(ProfileUpdate {
        works: Some(Works { value: "Example company".into(), visible: false }),
        ..Default::default()
    }),
    ..Default::default()
}).await?;
# Ok(())
# }
```

This example makes exactly two PATCH requests. Neither writer reads the account,
permissions, preferences or discovery first. Verification reads are explicit
caller actions. Responses remain raw JSON to retain native acknowledgement
extensions; an empty successful body normalizes to JSON null, with status/headers
available through response metadata.

`None` means omission, not an explicit null clear. Empty strings/lists are sent
when selected; their server-side edit/clear semantics still require native capture.
Empty updates and empty nested objects fail locally. Preference vectors now use
numeric IDs rather than closed Rust preference enums. The enum helpers remain
available when choosing a known ID. Read metadata such as `updated`, `userId`,
`genderPreferenceId`, `ageRange` and `heightRange` is not part of a preference PATCH.

Distance mode 1 is radius and 2 is polygon. Polygon wire points are
`[longitude, latitude]`: the Android request builder and vertex accessors establish
this order. The IPA serialization path independently corroborates the mode mapping.
The client preserves point order and performs no geographic transform, distance
conversion, automatic ring closing or invented selector/default. Nonfinite,
out-of-bounds or incorrectly shaped points and conflicting radius/polygon edits
are rejected before network. Empty polygon arrays remain explicit values. The
numeric verification selector is preserved without guessing a complete UI mapping.

These are API changes: callers must use optional numeric preference fields and
wrap profile edits in `ProfileUpdateRequest`. `ProfileUpdate` remains the nested
editable fields. Updates no longer require resending unrelated selections.

## Minimal requests and cache effects

One valid edit sends one PATCH, with no automatic retry or follow-up read. A
refusal returns its HTTP status/backoff information and stops. A transport failure
can leave the remote write outcome unknown; repeating the write is not a local
recovery step.

A successful profile/preference edit invalidates only that prompt input/catalog
and the discovery generation. A lost response also invalidates these potentially
stale values. An explicit refusal preserves cached data. This policy applies to
typed and raw mutations and is shared across clones. A later explicit discovery
read cannot reuse the old response's max-age or ETag. Cached recommendation
authorizations from that generation cannot authorize a subsequent profile/rating
operation. A response that was in flight during an edit is not adopted as current
and is not automatically retried.

The next prompt fetch reuses unchanged inputs and reloads only the invalidated
input before requesting prompts. Existing match/list authorizations and an
unchanged permission checksum are independent of this discovery generation and
remain reusable. Invalidation itself sends no requests. These are conservative
Rust cache rules, not a claim to reproduce every native UI scheduling decision.

## Evidence and verification limits

Rehashed and inspected 12 Android 10.12.0/build 168201331 adapters plus four
declaration/construction sources. The native preference builder supplies partial
fields, chooses the first verification selector, omits radius for polygon edits,
and emits longitude/latitude pairs. Null/default branches and serializers were
reviewed directly; adapter constructor names alone are not treated as that proof.

For iOS 10.11.0/build 11694, rechecked four reflection descriptors and all 53
selected field records/names/type-reference bytes. Resolved the
`Preferences : PreferencesSerializable` witness slot to `0x101b63a2c`, decoded its
branch to `0x101b5d7c4`, and inspected the bound serialization implementation,
including its distance-mode insertion. Five code/metadata ranges are hashed in
the ledger. This does not reconstruct every serialization-purpose branch or
UI-to-network call chain. Profile-control wire names come from Android serializers,
corroborated by iOS response names and optional request storage; the iOS PATCH
encoder itself was not traced. The supplied readable IPA remains a modified,
invalidly signed dump with the previously documented provenance limits.

Revisited six relevant GET transactions in the two supplied HARs, retaining their
UTC timestamps, durations and JSON keys without personal values. Neither capture
contains a preference/profile PATCH transaction. The new write variants and mock
acknowledgements are explicitly synthetic and native-source-backed. Offline mock
acceptance does not establish production acceptance or complete iOS wire parity.

Offline tests cover full/sparse bodies, native wrappers and numeric enums,
explicit false/zero/empty values, nullable reads, local invalid-input rejection,
read-edit-read flows, exact request counts/order, refusals, malformed successes,
lost acknowledgements, cache reuse/invalidation across clones and an edit during
an in-flight discovery response. Schema checks compare native adapter keys and
describe omitted write options separately from nullable reads. All 118
library/example tests and 14 generator tests pass; Clippy/rustdoc pass with
warnings denied. All network verification uses loopback servers.

Remaining M07 work includes selected moderation decisions and other separately
needed content/chat contracts. Native PATCH captures are still needed for exact
iOS omission/clear behavior, UI timing, units, selector meanings, onboarding/edit
restrictions and actual response/error variants. No live Hinge request was sent.
