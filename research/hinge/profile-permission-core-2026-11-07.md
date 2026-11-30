# Core profile, matches and permission state

Implemented 7 November 2026, continuing the [first core slice](core-client-2026-11-07.md).
This slice completes the selected read contracts and permission-state handling
needed for profile and existing-match flows. It adds no endpoints or automatic
startup sequence. The [evidence ledger](captures/profile-permission-2026-11-07.implementation.json)
separates captured behavior, native static evidence and deliberate Rust policy.
The [following preference/profile-update slice](preferences-profile-core-2026-11-07.md)
modernizes editable DTOs and adds the user-control envelope. Counts and runtime
hashes in this report/ledger remain the earlier slice's snapshot.

## Read contracts

| Surface | Result |
| --- | --- |
| Self profile | All 39 current Android profile keys and eight response-envelope keys are represented. Nullable names, location, dates and flags no longer prevent decoding a partial profile. |
| Profile attributes | Read-side `ProfileAttribute<T>` preserves nullable `value` and `visible`. Numeric IDs remain integers, including future values; list attributes retain their numeric arrays. `works` and `educations` remain the wire keys. Profile-update inputs keep their separate enum-based types. |
| Public profile | All 36 current Android keys are represented, alongside the captured iOS `didjustJoin` spelling. Android `didJustJoin` is accepted on input. Missing names/locations stay unknown; rendering does not invent them. Unknown education IDs render numerically. |
| Match list/detail | One flat `ConnectionItem` represents both routes. It includes all 20 current Android Match keys and the captured iOS `showLaneButtons` flag. Added fields include pairing/sender, exchange timestamp, enhancements, match-note/meet-nudge flags and last-replied metadata. `phoneNumberExchanged` is a timestamp. |
| List validity | Missing `connections` or a match's `subjectId` is a decoding error. Missing `yourTurnMatchLimit` remains unknown; zero is preserved. Android's absent-value default of eight is not applied to iOS reads. |
| Sent content | All ten Android discriminator keys are retained. Existing prompt/photo/video fields stay typed; voice/video-prompt, poll, date-idea, endorsement and ephemeral-answer bodies remain inspectable JSON. Enhancement keys preserve their mixed camel/snake casing. |

These are normalized read models. `Option` combines absent and explicit null;
it distinguishes both from false, zero and empty collections. Reading and
serializing a DTO does not reproduce every original omission. Use the raw
response API when exact body/header retention is needed. This slice does not
expand profile mutations or introduce media upload/send workflows.

`ConnectionDetailApi` and its speculative `connection` wrapper are removed.
`connections().detail(id)` now returns `ConnectionItem`, rejects a different
subject ID, and caches a supplied subject `viewToken`. An absent optional token
preserves existing list authorization. Reading one detail does not mark an entire
list fetched. `profiles().for_match(id)` therefore reuses an existing list/detail
token; it fetches the list only when that source has not already been loaded and
the subject has no cached token. It never probes the detail route automatically.

These changes break Rust callers that constructed or accessed the old required
profile/match fields: handle optional values and numeric read IDs, and use the
shared detail return type. Editable-profile DTOs retain their existing contract.

## Explicit permissions

| API | Network behavior |
| --- | --- |
| `client.permission_state()` | Local snapshot only. |
| `client.auth().permissions()` | One explicit GET, even with a cached response. |
| `client.auth().permissions_if_changed()` | Zero requests for fresh state; otherwise one GET. Concurrent callers sharing the context share the attempt, including an error. |

Authenticated HTTP responses record nonblank
`x-auth-state-permissions-checksum` values. A different observed checksum makes
the cached permission response stale. Missing/blank headers do not erase earlier
observations. This observer runs on refusals too, while preserving their HTTP
outcome. Unauthenticated login responses do not update account permission state.

`PermissionState::allows(name)` returns `Some(true)` for a literal member,
`Some(false)` for an absent name in a fresh response, and `None` when missing or
stale. Unknown permission names are preserved. A failed refresh invalidates
decisions from the previous response. A response without a checksum cannot
satisfy an already observed checksum; it can be used when no version has yet
been observed. A newer checksum arriving while a refresh body is pending leaves
that completed snapshot stale. There is no loop to chase changing state.

The cache is memory-only and bound to identity, credentials and request context
(service origin and stable device/install/session/settings headers). A successful
session restore/login clears it. Clones share the cache; only matching contexts
can use its state. Another account's cached grants cannot be used. Debug output omits
permission names, checksums and region values.

`region_request` and `region_ingest` record server headers independently of the
configured device region. They do not rewrite `X-Device-Region` or switch hosts.
The Rust observer deliberately leaves refresh scheduling to the caller. Profile,
match, discovery and chat methods gain no hidden permission request, timer,
retry or universal capability preflight. Permission membership is not an
account-ban diagnosis, nor proof of delivery or visibility. Native mappings
from individual permissions to every operation remain outside this slice.

## Evidence and verification

Rechecked the actual Android 10.12.0/build 168201331 decompiled sources: 12 model
adapters and five checksum/refresh/region classes, including nullable/default
branches rather than just constructor registrations. The Android interceptor
deduplicates refreshes; its completion path checks that the triggering state
still matches before applying permissions.

Rechecked iOS 10.11.0/build 11694 executable bytes for seven reflection
descriptors and all 113 selected field records, names and type-reference bytes.
These cover self/public profiles, matches and the permission repository. Three
ADRP/ADD references to the checksum-header literal were decoded and hashed.
The repository contains a checksum, permission set and deduplicated fetch task.
This is storage/composition evidence, not a decoded iOS refresh call chain. The
readable IPA is a modified, invalidly signed dump, so its provenance limits
remain those recorded in the release report.

Revisited 17 relevant transactions in the two supplied HARs, retaining UTC start
times, durations, entry indices, header presence and JSON keys in the ledger.
Each capture has one unchanged checksum across these responses. Neither captures
a checksum transition or a connection-detail transaction. The flat detail model
and additional metadata are Android serializer-backed; iOS domain fields only
corroborate their concepts. Synthetic fixtures exercise those unobserved variants
and transitions, without relabeling them as captured traffic.

Offline checks cover partial self reads, list/profile/content/detail flows,
exact request order/bodies/counts, missing/mismatched detail failures, reuse of
list/detail authorization, concurrent refresh success/refusal, failed and
unversioned refreshes, a checksum change during an in-flight body, account
replacement, unauthenticated headers and session restoration. The generator
compares read-schema keys with the versioned Android adapter catalogue and checks
that nullable read attributes remain separate from update enums.
The all-features/all-targets suite passes 106 library/example tests, and the
generator passes 13 tests. Clippy and rustdoc pass with warnings denied.

M07 and M12 are complete for this core subset. Preference polygons/modes,
profile mutation controls, moderation decisions, full native refresh scheduling,
permission-to-operation mappings and missing native transactions remain explicit
backlog. All verification uses local artifacts and loopback servers; no live
Hinge request or message was sent.
