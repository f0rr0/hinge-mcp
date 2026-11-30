# Hinge 10.6.0 IPA: request flow, attestation and restrictions

Analyzed offline on 2026-11-06. The strongest new findings are a real cached
App Attest state machine, a separate permissions/ban subsystem, an initialized
Incognia integration, and a compiled mapping of **HTTP 433 to
`repeatRequestForbidden`**. They refine the HAR interpretation; they do not
identify the cause of an individual account restriction.

The [selected evidence](captures/ipa-10.6.0.evidence.json) records executable
addresses, type fields, relevant strings, status dispatch results, framework
versions and capture cross-checks. Addresses below are unslid virtual addresses
in this exact executable, with base `0x100000000`.

## What was inspected

| Property | Result |
| --- | --- |
| Supplied archive | `co.hinge.mobile.ios_10.6.0_und3fined.ipa` |
| IPA SHA-256 | `ebc32f07074f4e1c9f60352cc0e9c1bd80e7f70ff92bbad54da32a3ea158dee4` |
| Bundle | `co.hinge.mobile.ios`, **10.6.0 / 11691**, minimum iOS 17.0 |
| Archive | 254,921,662 bytes; 637 entries; 314,205,895 uncompressed bytes |
| Main executable | ARM64; 54,718,752 bytes; encryption `cryptid = 0` |
| Main executable SHA-256 | `5b2617a420359f9ecb16fa7c5919f306ff305d9658a05c4cb0e637289089038a` |
| Signature | Strict verification **fails**, reporting modified code or signature |

This is older than the 10.10.1 and 10.11.0 official-app captures. Its readable
executable permits disassembly, but its failed signature means the archive
cannot be authenticated as a pristine App Store release. A decrypted dump can
have this property; the failure alone does not establish malicious changes.

Inspection covered ZIP inventory, plists, entitlements, privacy manifests,
14 Mach-O executables, 7,707 Swift type descriptors, native imports and targeted
ARM64 disassembly. Important string references were checked against function
boundaries and disassembled branches. Status mappings were decoded through
compiled dispatch tables rather than inferred from nearby strings. No app was
executed and no live Hinge requests were made. Original files remain unchanged;
raw extracted material and bundled credential values remain private.

## Request flow is several cooperating systems

The binary has distinct authentication, networking, attestation, permissions,
device-integrity and ban repositories. Combined with the captures, the useful
model is dependencies and asynchronous work, not a mandatory startup sequence:

```mermaid
flowchart TD
    A[Login config and SMS initiation] --> B[Register unknown install before OTP]
    B --> C[OTP authentication]
    S[Restore existing session] --> D[Authenticated operations]
    C --> D
    D --> E[Permissions and checksum observation]
    D --> F[Feed and profile requests with returned scoped tokens]
    G[Hinge App Attest repository] --> H{Cached attestation state}
    H --> I[Full attestation when incomplete]
    H --> J[Fresh assertion when expired]
    H --> K[Schedule expiry when still valid]
    L[Incognia device-integrity provider] --> M[Account association and login integration]
```

The login ordering comes from the newer [reinstall HAR](ios-reinstall-capture-2026-11-06.md).
The separate attestation branches come from this binary. The diagram does not
assert that every authenticated operation invokes attestation or blocks on it.
`Networking.Request` carries an identifier, endpoint, method, queries, headers,
body, timeout and cache policy. Its cache policies include protocol caching and
ignoring local data. This fits the observed request identifiers and ETag/304
traffic without requiring extra startup traffic in hinge-rs.

## Hinge's App Attest implementation

`AppAttestationCore.AppAttestationRepository` at descriptor `0x10273c9c4`
contains `appAttestService`, `appStateRepo`, `filesystem`, `network`, access and
caching queues, `_status`, `assertionExpirationTask` and `attestOrAssertTask`.
Its status enum at `0x10273caf0` has three cases:

- `notStarted`;
- `keyGenerated(keyId: String)`;
- `registered(keyId: String, assertionExpiration: Date?)`.

The registered state's associated type resolves to Foundation `Date`, and the
state codec includes `assertionExpiration`. This is an expiry-bearing cached
state, not merely a boolean recording that attestation once succeeded.

| Native branch | Direct evidence | Behavior expressed by the client |
| --- | --- | --- |
| Incomplete attestation | Log reference `0x101b65ea0` | Attempt full attestation |
| Assertion still valid | Log reference `0x101b65f80` | Schedule assertion expiry |
| Assertion expired | Log reference `0x101b66064` | Attempt fresh assertion |
| Backend lacks the stored device key | References `0x101b664a8`, `0x101b66638`, `0x101b67494` | Attempt fresh attestation |

This is backed by executable logic: `Date.init()` at `0x101b65f30`, a date
comparison at `0x101b65f3c`, and branching at `0x101b65f54`. The scheduling
path computes a remaining time interval at `0x101b64bd4` and uses cancellable
tasks, `Duration.seconds(Double)` and a continuous clock. An expiry callback
continues into assertion work. It is more evidence than the presence of an
“expired” string alone.

### How proof is obtained

The repository calls the actual Apple APIs:

| Call site | API |
| --- | --- |
| `0x101b60450` | `DCAppAttestService.isSupported` |
| `0x101b61ba8` | `generateKeyWithCompletionHandler:` |
| `0x101b62950` | `attestKey:clientDataHash:completionHandler:` |
| `0x101b65a9c` | `generateAssertion:clientDataHash:completionHandler:` |

Its API endpoint strings are **`attestation/v1/challenge`**,
`attestation/v1/ios/attest` and `attestation/v1/ios/assert`. The challenge route
does not have an `/ios/` component. UTF-8 processing and SHA-256 calls corroborate
the earlier capture's cryptographic result: the challenge string's UTF-8 bytes
are hashed, rather than base64-decoding the challenge first.

The fresh-install HAR shows challenge → native attestation → `/ios/attest`,
then a second challenge → native assertion → `/ios/assert`. Responses contain
`attestExpiration` and `assertExpiration`. Client-side error reporting is a
separate path containing `clientError`; such a report is not a successful proof.

Apple describes App Attest as a hardware-backed key and server-verifiable proof
system. Keys survive app updates but are invalidated by reinstall or device
restore. Its recommended collection outside interactive user flows is consistent
with late asynchronous attestation; it does not prove Hinge's exact trigger.
See [Apple's App Attest explanation](https://developer.apple.com/videos/play/wwdc2026/201/).
The IPA supplies neither the device private key nor a reusable substitute for
native proof generation.

### Why it can happen after other API requests

The newer capture records OTP completion at **05:41:14.147 IST**, a successful
recommendation response at **05:41:18.570**, challenge at **05:41:20.417**,
attestation submission at **05:41:24.028**, and assertion at
**05:41:24.807–05:41:25.123**. Some authenticated work therefore precedes fresh
proof. That reinstall also occurred while the preceding assertion window had
not expired, so it is not a clean test of a never-attested account or device.

The [continued HAR](ios-restart-capture-2026-11-06.md) then contains four warm
foregrounds and one cold launch, all within the valid window, with **no new
challenge, attestation or assertion**. The native valid-state branch explains
why this is plausible: retain state and schedule its remaining lifetime.

The latest captured server deadline was **2026-11-07 05:41:24 IST**. The binary
stores and compares an absolute date; a universal hardcoded 24-hour rule was
not established. Exact logout/re-login invalidation, background scheduling and
behavior after expiry still require observation in the current official app.
An attempted refresh is also different evidence from backend enforcement of a
missing or expired proof. Successful early reads do not establish that proof
will never matter for subsequent operations.

The signature claims App ID `ZJ7R546CUS.co.hinge.mobile.ios`. Its SHA-256 matches
the relying-party hash decoded from assertion authenticator data in both the
first and continued HARs; each checked assertion has counter 1. This corroborates
the metadata against the captures without authenticating the modified archive.

Firebase App Check's App Attest provider and Incognia's own attestation storage
also appear. Those belong to separate integrations; their presence does not
establish runtime selection or a single shared Hinge proof lifetime.

## HTTP 433: a concrete correction to the GitHub interpretation

The native `Networking.NetworkError` mapping is:

| HTTP status | Native case | Native description |
| --- | --- | --- |
| 403 | `forbidden` | User is forbidden from accessing this resource. |
| **422** | **`flagged`** | Something in the request was flagged by our backend. |
| 429 | `tooManyRequests` | Too many requests made |
| **433** | **`repeatRequestForbidden`** | Request is not allowed to be called more than once. |
| 444 | `blockingMode` | Hinge is in maintenance mode. |
| 460 | `keepAliveTimeout` | Keep alive timeout. |

For 433, mapper `0x10107fa80` dispatches via table `0x102499f7a` to
`0x10107fb08`, which constructs enum discriminator 10. The description dispatch
then reaches `0x10107f6c4` and string `0x1025c3be0`. The enum metadata names that
case `repeatRequestForbidden`. The equivalent 422 path constructs discriminator
3, `flagged`. This was checked through both tables and the enum representation.

This gives stronger evidence than [PR #6's report](https://github.com/wrsrsh/hinge-ts/pull/6)
for how this native version labels 433. It does **not** prove that duplicate
request IDs caused the user's refusal, reveal the server's deduplication scope,
or establish that newer backend policies cannot also return that status. It
does undermine treating every 433 as a universal shadowban code. Retain the
literal status, response body and auth-state header; stop the operation. Do
not infer account recovery or blindly replay a refused action.

## Permissions, bans and appeals

`PermissionsCore.Permission` includes `login`, `recommendable`, `ratingSendLike`,
`reportCreate`, `selfieVerification`, `banGate` and `submitAppeal`, among other
product gates. `PermissionsCore.Permissions` stores a checksum and permissions.
Its repository has filesystem persistence and a deduplicated fetch operation.

A response observer at `0x10128708c` reads
`x-auth-state-permissions-checksum`, compares it with stored state, and has a
conditional refresh path. In the continued HAR, **261 responses** carry this
header, with one distinct value. `/authz/permissions` appears at entries 6 and
217; both return `{permissions: string[]}` with 76 entries and equal sets.
The Swift enum describes app-facing gates, not a claim that every wire string
has a one-to-one enum spelling.

Separate types include `PlayerCore.BannedPlayer`, a banned-player repository,
and `BanReasonCore.BanReasonRepository`. The latter stores a fetched statement
of reason and HTML data. This is concrete client machinery for consuming and
displaying backend restrictions and appeal information. It does not contain
the backend scoring system or a client-side “unban” switch.

`AuthCore.AuthError` also distinguishes `untrustedDevice`, duplicate accounts,
offline failures and malformed responses. A device-trust failure, permission
denial, proof error and formal account ban should not be collapsed into one
diagnosis. No device-ban linkage rule, shadowban threshold, or cause for this
account's removal was established from the IPA.

## Incognia and other integrity components

Incognia/IncogniaCore/IncogniaTrial framework metadata reports **6.33.1**.
More substantially, `Hinge.IncogniaService` has filesystem, flexible storage,
keychain, network and `integrityId` fields, and the login interactor depends on
an app-integrity provider. The initializer at `0x1000e5960`:

1. Reads the bundled Incognia application ID and constructs SDK options.
2. Calls `setLogEnabled:` with **true** at `0x1000e5a80`.
3. Calls `setLocationEnabled:` with **false** at `0x1000e5a8c`.
4. Initializes the SDK and associates an account ID; a separate path clears it.

This is an actual integration, rather than an unused SDK name. Incognia's
[own description](https://www.incognia.com/solutions/trusted-device-intelligence)
covers device and behavioral signals for trust decisions. Vendor capabilities
do not establish Hinge's enabled rules, uploaded payloads or retention. In
particular, the traced initializer disables the SDK location option; its
privacy manifest's location declarations do not prove active GPS collection.
`integrityId` was not established as the HAR's `x-device-id` or a permanent
hardware identifier.

FaceTec **10.1.9** and selfie/liveness routes are another subsystem. AppsFlyer
contains jailbreak, simulator and debugging-related selectors, but their
presence in third-party code does not prove a Hinge-specific ban trigger. The
HARs contain only `prod-api.hingeaws.net`, so they cannot inventory Apple,
Firebase or Incognia traffic to other hosts.

## WAF, cookies, TLS and executable hardening

The bundle contains a `waf_token` configuration key, and the request builder
supports `X-Hinge-WAF-Token`. At `0x1010ceed4`, a nil check skips insertion;
the non-nil path inserts the header at `0x1010ceee4–0x1010cef24`. The flow from
the bundled value to that optional variable was not established. Across the
87-entry first HAR and 267-entry continued HAR, **zero request headers** use
that name. Copying an older bundled value into hinge-rs is unsupported by the
captured protocol.

This header is distinct from the server-issued `__cf_bm` cookie. The continued
HAR demonstrates cookie renewal on an ordinary response and reuse after cold
launch; it contains no `cf_clearance` cookie. Cloudflare documents `__cf_bm` as
a bot-management cookie with its own inactivity expiry, not an application
account identifier. See [Cloudflare's cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/).

The main plist has no global arbitrary-load exception and no `NSPinnedDomains`.
Hinge API domain entries request Certificate Transparency. That is not
certificate pinning; Apple now marks the [CT configuration key obsolete](https://developer.apple.com/documentation/bundleresources/information-property-list/nsrequirescertificatetransparency)
because current systems enforce the behavior. A Cloudinary-specific insecure
HTTP exception does not authorize insecure Hinge API transport. Pinning-related
classes were identified in the Split SDK, which does not establish pinning for
Hinge's API. Other custom runtime pinning was not ruled out.

The main executable has PIE enabled and imports stack-canary helpers. Those
are useful build-hardening indicators, not a complete memory-safety audit. The
unverified signature limits conclusions from the entitlements as well; absence
of an App Attest entitlement in this dump cannot override successful native
proof observed in the captures.

## Consequences for hinge-rs and remaining captures

The existing fresh request IDs, refusal handling, scoped authorization,
conditional caching and automatic persistent-cookie storage remain justified.
This older binary does not justify adding startup requests, unconditional
attestation calls, a copied WAF credential, a ban classifier or synthetic device
risk telemetry. No runtime Rust code was changed for this inspection. Genuine
Hinge App Attest integration remains unimplemented; static analysis does not
close that gap.

Two passive official-app captures would answer the remaining lifecycle
questions most directly:

- **Same-install re-login:** record the current proof deadline, log out and
  authenticate once without reinstalling. Observe changes to key identity,
  cached expiry and challenge/attest/assert traffic. A new login alone must not
  be assumed to require a new key.
- **Expiry:** use the latest actual server deadline, since a later assertion
  can move it. Capture while the app is foregrounded across that deadline and
  for 60–90 seconds afterward; separately observe the first foreground after
  an expired background interval. Keep the device clock unchanged. Record when
  refresh starts, whether it is assertion-only, and the responses to ordinary
  UI requests already being made.

Record app/build version and local time with timezone. Broader host coverage,
where available, would distinguish Hinge API traffic from vendor traffic.
These observations can establish when the official client refreshes; they
cannot alone prove all server enforcement rules. The [earlier restart analysis](ios-restart-capture-2026-11-06.md)
already answers cold reopening within the captured valid window and need not
be repeated merely to add traffic.
