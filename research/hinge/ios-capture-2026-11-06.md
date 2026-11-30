# Official iOS capture: 6 November 2026

Source: the user-provided Proxyman HAR, SHA-256 `9682b2ce6da0e581a0c3fa70d5c11f0088abae2f617e1c878305f506b115ad29`. Analysis and verification use local data and loopback fixtures only.

The later [post-reinstall capture](ios-reinstall-capture-2026-11-06.md) adds
registration and Cloudflare cookie-acquisition evidence and changes the observed
app version. This document retains the earlier session's observations; its
initial omission of automatic registration is superseded by conditional
registration immediately before OTP for fresh installations.

## Findings and scope

The [second field-by-field review](ios-parity-review-2026-11-06.md) adds complete
response round-trip and transport checks. Its corrections supersede the initial
verification summary below; the original chronology is unchanged.

The HAR contains **87 requests across 64 method/path combinations**, from
**04:09:17.790 to 04:10:29.484 IST on 6 November 2026** (71.694 seconds).
The filename records the later export time. All traffic in this file targets
`prod-api.hingeaws.net`; it contains no CDN downloads or Sendbird/WebSocket
frames. This is a capture of one app session, not the app's entire protocol.

There are 77 HTTP 200s, seven 202s, one 201, one 204, and one 304. There are no
4xx/5xx responses, retries after a refusal, or observed shadowban failures.
All **83 authenticated requests/responses** use one bearer identity and return
the literal `x-auth-state-id: select_1` and one permissions checksum. The
permissions response includes `rating_send`; the later like actually succeeds.
This establishes that operation in this captured session at that time. It does
not establish what happened to the earlier banned account, explain the old 433,
or define every possible auth-state value. `unban_allowed` is also present in
this session's permission list, so that name alone must not classify an account.

This is a **dependency graph, not a mandatory startup sequence**. All SDK calls
remain driven by caller intent. No bulk startup replay, background polling,
synthetic UI events, sleep schedule copied from this one browsing session, or
automatic account requests have been added.

## Timing and dependencies

| Observation | Evidence | Implementation consequence |
| --- | --- | --- |
| Login configuration precedes SMS | #1 at +0.000; SMS initiate #2 at +8.434; OTP #4 at +13.785. No `/identity/install` appears. | `initiate_sms` checks `/login/config` for SMS v2, then sends just the initiation payload. The historical install route is no longer automatic. Absence in this capture does not prove it never runs elsewhere. |
| OTP returns a flat token | #4 returns `identityId,token,expires,migratedUser,returningUser`. | Parse the flat auth object; retain support for older wrappers. Reject a token-less “success” before changing credentials. No implicit chat authentication. |
| Permission discovery is a separate read | #5 starts at +15.890, after OTP finishes at +14.135. | Expose `auth().permissions()` explicitly. It is not repeated before each endpoint and no undocumented interpretation is attached to its strings. |
| Startup work overlaps | Self profile/content #8–9 start together at +16.676; settings, consent, config, preferences and flow work overlap. Recs #18 and standouts #19 start 1 ms apart. | Do not impose ordering between independent sources or make billing/config/notification calls prerequisites for reading a feed. |
| Each public-data request follows its own source | Standouts #19 completes +19.080, then public reads #61–62 start +21.102/+21.136. Recs #18 completes +19.142, then #65–66 start +21.277. Connections #52 completes +20.824, then #70–71 start +21.600/+21.680. Likes #53 completes +20.909, then #72–73 start +21.786/+21.841. | Await the relevant source, preserve its IDs/token, then fetch public vitals/content. The relative order of vitals/content varies; it is not a fixed rule. |
| Reads do not all wait for attestation | Feed and list responses arrive before attestation completes; #76–78 run later. | Do not invent an attestation prerequisite for every GET. This also does not establish that attestation can be omitted safely. |
| One deliberate write follows viewing | Like #80 starts +36.294, after recommendation vitals/content finish around +21.620/+22.216. | A like remains an explicit caller action, with a fresh rating ID, current session, matching rating token, selected content, origin and pairing context. No automatic likes or timing imitation. |
| Feed refresh revalidates a document | Only two `/rec/v2` calls: #18 at +18.798, then #85 at +59.355. The second body is semantically identical and carries the first response's ETag in `If-None-Match`; it returns empty 304. | Respect the server's 30-second freshness, then conditionally revalidate. A 304 reuses the matching local document, stops extra fetches and never resurrects locally rated subjects. No fallback request is sent for an uncached 304. |

Start times can overlap while response arrival times differ. Some HAR entries
are stored slightly out of timestamp order; the table below sorts by timestamp
and keeps the original HAR number. The HAR's component timings are mostly `-1`
with a constant `connect=1`, so they do not support DNS/TLS/TTFB conclusions.
Only start times and total recorded durations are used here.

## Headers and identity

| Header | Observed value/behavior | Change |
| --- | --- | --- |
| `x-app-version` | `10.10.1` on all 87 | Retained. |
| `x-build-number` | `11695` on all 87 | Updated from 11639. |
| `x-app-identifier` | `co.hinge.mobile.ios` | Added; previously absent. |
| `x-os-version` | `26.5` | Updated the default from 26.0. |
| `user-agent` | `Hinge/11695 CFNetwork/3860.600.12 Darwin/25.5.0` | Updated the observed defaults; build/CFNetwork/Darwin components remain configurable. |
| Device descriptors | iOS, `iPhone15,2`, model `unknown`, region `IN` | Existing descriptors match. Region/language remain caller settings. |
| Negotiation | `Accept: */*`, JSON content type, `en-GB`, `gzip, deflate, br`, keep-alive | Existing headers match. |
| Authorization | Absent #1–4; present #5–87 | Login config/SMS/OTP/email-device validation explicitly omit a stale bearer token. Authenticated reads retain it. |
| Device/install IDs | Stable across all requests; OTP body agrees with the headers | Preserve the supplied identity through login and browsing. Do not rotate it for individual calls. |
| Session ID | Stable except legacy telemetry #58 | #58 is a queued “Time Spent on Tab” event with an older session. It is not evidence that normal browsing should rotate sessions. |
| Cookie | In this original `04:14:14` HAR, one opaque `__cf_bm` value appears on every request and no response contains `Set-Cookie` | The later `05:41:52` HAR confirms initial issuance and reuse; see the [follow-up evidence](ios-parity-review-2026-11-06.md#follow-up-cookie-evidence-054152-har). Automatic ingestion, persistence and expiry handling were adopted on 2026-11-07; see the [reinstall](ios-reinstall-capture-2026-11-06.md) and [restart](ios-restart-capture-2026-11-06.md) reports. |
| Auth-state/checksum | `select_1` and one stable checksum on all authenticated responses | Preserve the literal state; do not send a fabricated server state/checksum back as a request header. |

The proxy records HTTP/1.1 for all 87 entries. A matching header set does not
reproduce CFNetwork's TLS/HTTP behavior; reqwest remains a Rust HTTP client.
Header case/order and JSON object key order are not used as protocol semantics.
No bearer token, cookie, phone number, OTP, real person/content ID, photo URL,
profile text, location, or attestation proof is included in the report/fixtures.

## Authorization, models and payloads

Four different root `viewToken` values are observed. The IDs in each public
batch equal the complete subject set accompanying that token:

| Source | Subjects | Public-data requests | Token handling |
| --- | ---: | --- | --- |
| `/standouts/v3` | 20 | #61 content, #62 vitals | Its own root token. |
| `/rec/v2` | 21 | #65 vitals, #66 content | Its feed token; one paired Most Compatible subject plus 20 unpaired subjects. |
| `/connection/v2` | 3 | #70 content, #71 vitals | Root list token. No `/connection/subject/...` probe occurs. |
| `/like/v2` | 11 | #72 vitals, #73 content | Root list token. No `/like/subject/...` probe occurs. |

All public requests are POST `{ids: string[], viewToken}` without a location
query. Recs/standouts retain source ID order; connections/likes use the same
sets in a different order. Public reads never mix token groups, substitute a
rating token, or guess a missing token. All captured IDs satisfy the existing
numeric/32-hex validation. Explicit-token methods now deduplicate and honor the
configured batch size; empty typed reads send no request. Observed batch sizes
are evidence of these batches, not a discovered server maximum.

List tokens are cached only for their accompanying subjects and bound to the
account/device/session/header context. Refreshing a list without a token clears
the previous source authorization. Convenience helpers use an already fetched
list, fetch the list once on a cold cache, and fail locally when that list does
not authorize the subject. Historical single-subject methods remain available
only when explicitly requested. Persisted recommendation files are display
data until a current feed establishes authorization; old files do not prove a
current token context.

The like's `ratingToken` matches its recommendation subject exactly. That
subject has a non-null opaque `pairing`; the request sends `hasPairing: true`.
The old client discarded the pairing and always sent false. Pairing, `recId`
and enhancements now survive response parsing/persistence. The successful like
sends `rating: like`, `initiatedWith: standard`, `origin: compatibles`, the
selected photo's content/CDN IDs, URL, selfie flag, and bounding box. There is no
comment and no `/flag/textreview` call in this trace. Existing text review for
actual comments is retained; the capture does not verify that separate flow.
Integer photo bounds retain their integer JSON representation, while fractional
crops remain supported and nonfinite coordinates fail before sending.

Other confirmed corrections:

- The 443-prompt catalog includes `idea` alongside media/video/voice/text/poll.
  Both full captured catalogs now parse. Their difference is content-type array
  order; sorting those arrays makes the two catalogs identical.
- Prompt POST payloads now match the captured self/preferences transformation:
  null strings/arrays become observed empty defaults; `content.endorsements`,
  `screenshotProtected`, `matchNote`, and dealbreaker defaults are retained;
  `updated`/`genderPreferenceId` bookkeeping is omitted; gendered ranges are
  limited to the selected genders. Numeric enum values remain numeric.
  A direct offline equality check against the original private payload passed.
- A cold prompt fetch reads self then preferences; its in-memory catalog is
  reused for repeated rendering. Explicit refresh or profile/preferences changes
  invalidates it. An unscoped on-disk catalog is not automatically trusted for a
  different request context.
- `/likelimit` uses `likesLeft,superlikesLeft,freeSuperlikesLeft,freeSuperlikeExpiration,snoozesLeft,skipUndosLeft`.
  Rating responses use `limit.likes,superlikes,snoozes,skipUndos`. Both parse and
  preserve counters, including the observed `-1` values, without inventing their
  full server semantics.
- Notification settings are wrapped in `notification_settings`; legacy direct
  settings remain accepted. Additional content-settings flags, circle opt-in,
  list view tokens, match/lane/chat flags, selected-preference metadata, and pill
  display order are retained instead of silently discarded.
- Empty successful acknowledgements (SMS, metrics, push settings) do not require
  JSON `{}`. Raw JSON helpers return `null` for an empty successful body.

## Attestation, telemetry and remaining boundaries

The observed device flow is **challenge #60 → iOS attest #76 → new challenge
#77 → iOS assert #78**. Both challenge relationships and the reused key ID match
exactly. Both verification responses report success. The assertion response has
separate `assertExpiration`, `attestExpiration` and `expiration` fields; the
observed assertion expires about a day later, while the attestation expiry is
farther in the future. One sample does not establish a universal refresh policy.

Direct evidence, rechecked from the original HAR (times are request starts in
IST on 6 November 2026; A/B/K are redactions, not captured values):

| HAR entry | Time IST | POST route | Request → response |
| --- | --- | --- | --- |
| #60 | 04:09:38.744 | `/attestation/v1/challenge` | Empty body → `{"challenge":"A"}`; HTTP 200 |
| #76 | 04:09:42.362 | `/attestation/v1/ios/attest` | `{"challenge":"A","keyId":"K","attestationObject":"[redacted]"}` → `{"success":true}`; HTTP 200 |
| #77 | 04:09:42.682 | `/attestation/v1/challenge` | Empty body → `{"challenge":"B"}`; HTTP 200 |
| #78 | 04:09:43.052 | `/attestation/v1/ios/assert` | `{"challenge":"B","keyId":"K","assertionObject":"[redacted]"}` → success and expiration fields; HTTP 200 |

The first and second challenges are different. Each matches its submitted
challenge exactly, and both submissions contain the exact same key ID. All four
requests target Hinge's production API and carry the bearer/session/device
headers. The assertion response completes at approximately 04:09:43.299 IST.

The proof objects were also Base64/CBOR-decoded locally, without printing keys,
certificates, signatures or challenge values:

```json
{
  "attestation": {
    "fmt": "apple-appattest",
    "keys": ["attStmt", "authData", "fmt"],
    "attStmtKeys": ["receipt", "x5c"],
    "certificateCount": 2,
    "counter": 0,
    "aaguid": "appattest followed by seven zero bytes",
    "credentialIdMatchesSubmittedKeyId": true
  },
  "assertion": {
    "keys": ["authenticatorData", "signature"],
    "counter": 1,
    "appIdentityHashMatchesAttestation": true
  }
}
```

The certificate issuer fields name **Apple App Attestation CA 1** and
**Apple App Attestation Root CA**. This is direct structural evidence of Apple
App Attest, beyond the route names. The initial local check decoded the
structure and compared identifiers. A subsequent independent check on
6 November also verified the certificate chain at capture time against
[Apple's published App Attestation root](https://www.apple.com/certificateauthority/private/),
matched the leaf public-key hash to the submitted key ID, and checked the
attestation's nonce against its submitted challenge.

The captured assertion signature also verifies against that leaf public key
using the submitted challenge string as client data and the nonce/signature
procedure in the cited [Node verifier](https://github.com/uebelack/node-app-attest/blob/main/src/verifyAssertion.js).
This establishes the cryptographic relationships in this captured example.
It does not independently establish Hinge's expected App ID, prove its backend
enforces every validation rule, or test acceptance of any different request.
No proof was submitted to Hinge during these checks.

The returned expiration fields are:

```json
{
  "success": true,
  "assertExpiration": "2026-11-06T22:39:43Z",
  "attestExpiration": "2051-10-30T22:39:42Z",
  "expiration": "2026-11-06T22:39:43Z"
}
```

The assertion expiry is **04:09:43 IST on 7 November**, about 24 hours later.
This is a Hinge-reported expiration field. The decoded Apple assertion itself
contains a signature and 37-byte authenticator data, with no expiry field; the
response does not establish that the captured proof is reusable for 24 hours.
Likewise, the 2051 `attestExpiration` is not the captured leaf certificate's
`notAfter`, which is **2026-11-07T22:39:42Z**. Registration, certificate validity,
key retention, assertion freshness, and Hinge's reported expirations must be
tracked as separate concepts.

The OTP-issued bearer token is unchanged across every authenticated request.
The nine requests following the assertion keep that bearer and the same cookie;
the assertion response returns no new token or `Set-Cookie`, and no ordinary
request carries an attestation/App Check header. The later like body carries no
fresh assertion. Server-maintained trust state is therefore a plausible model,
but its account/device/session binding and enforcement are not established.

No renewal is captured. OTP succeeds before this flow; feed/list/public-profile
reads overlap or precede it, while the successful like starts afterward at
04:09:54.084 IST. This one session does not establish the app's exact trigger,
whether a previous attestation was still valid, or which actions require it.

This is consistent with Apple's device-key/challenge design. Apple documents
that App Attest uses a device-generated key protected by the Secure Enclave and
fresh server challenges. A captured proof is not a provider of fresh proofs for
a Rust process. Device-backed attestation and its renewal are **not implemented**
here; captured keys/challenges/proofs are never replayed. See Apple's
[app integrity documentation](https://developer.apple.com/documentation/devicecheck/establishing-your-app-s-integrity)
and [server validation flow](https://developer.apple.com/documentation/devicecheck/validating-apps-that-connect-to-your-server).
Raw attestation JSON keys are redacted by the logger.

Telemetry is batched, not sent before every API call: legacy #3 has one auth
attempt event, #51 has 24 events, #58 has one queued tab event, and analytics
#79/#81/#82/#86/#87 contain 17/14/27/42/2 events. Their event timestamps precede
their HTTP send times. The batches include actual visible, tap, scroll, screen,
and app-lifecycle events; the like's tap appears in a batch sent after the like
request. There is no separate public-profile “view” endpoint in this HAR.
That absence does not prove analytics is optional or explain an old restriction.
The library does not manufacture UI activity or run a telemetry sender.

The remaining captured config/consent/flow/billing/boost/safety/selfie/export/
notification endpoints are inventoried below and in the schema file. They can
be called explicitly through the existing raw API where a typed method is not
provided; they are not automatically attached to feed/profile/rating methods.
Their appearance at startup does not prove they are prerequisites for a given
read or action. Push registration and notification-view acknowledgement are
side effects and are not silently reproduced.

No refresh-token exchange, email challenge, skip, comment/superlike, match
response, chat transport, restriction, or ban appeal is captured. Compatibility
for those paths cannot be certified from this file. Offline validation establishes
the observed JSON contracts and request dependencies, not live eligibility,
unbanning, future server acceptance, or complete iOS app parity.

## Verification

- All 87 entries and 64 method/path combinations were decoded and inventoried;
  81 bodies contain JSON and six are empty. The original HAR's hash is unchanged.
- All 29 captured responses covered by existing typed APIs parse offline,
  including both complete prompt catalogs. The original private prompt context
  produces the exact captured request JSON; only the result was recorded.
- Permanent fixtures use fabricated people, IDs, credentials and profile values.
  Wire tests check request methods/bodies/counts, source-token separation,
  cached authorization/session changes, paired likes, local rejection before
  writes, empty acknowledgements, and conditional feed behavior.
- `cargo test --all-targets --all-features --locked`: **87 passed** after the
  second review, plus separate private checks of all 87 HTTP entries and the
  original 12-request typed trace.
- Generator tests: **11 passed**. Generated OpenAPI matches the generator.
- Clippy with warnings denied, formatting, and whitespace checks pass. Artifact
  checks found no copied credentials/person identifiers among 1,891 candidate
  strings from the source; static public schema/permission names were recognized.
- No live Hinge account calls were made. Existing work was snapshotted before
  edits; changes remain local and uncommitted.

## Every request, in timestamp order

Offsets start at **04:09:17.790 IST** (22:39:17.790 UTC on 5 November). The export filename time is later than the captured session. `End` includes the recorded request duration. Equal/overlapping intervals are concurrent; row order does not imply a dependency.

| HAR entry | Start +s | End +s | Duration ms | Method and path | Status | Request body keys |
| ---: | ---: | ---: | ---: | --- | ---: | --- |
| 1 | 0.000 | 0.347 | 346.53 | `GET /login/config` | 200 | none |
| 2 | 8.434 | 9.011 | 577.32 | `POST /auth/sms/v2/initiate` | 200 | deviceId, phoneNumber |
| 3 | 13.619 | 13.933 | 314.04 | `POST /metric/v3/noauth` | 204 | array[1] |
| 4 | 13.785 | 14.135 | 349.92 | `POST /auth/sms/v2` | 200 | phoneNumber, otp, installId, deviceId |
| 5 | 15.890 | 16.127 | 236.81 | `GET /authz/permissions` | 200 | none |
| 6 | 16.350 | 16.588 | 237.61 | `GET /user/v3/relocationlimit` | 200 | none |
| 7 | 16.350 | 16.618 | 267.86 | `GET /store/v2/account` | 200 | none |
| 8 | 16.676 | 16.928 | 251.81 | `GET /user/v3` | 200 | none |
| 9 | 16.676 | 16.928 | 251.82 | `GET /content/v2` | 200 | none |
| 10 | 17.179 | 17.419 | 240.43 | `GET /auth/settings` | 200 | none |
| 11 | 17.179 | 17.459 | 279.95 | `POST /consent/user/get` | 200 | consents, categories |
| 12 | 17.222 | 17.500 | 277.87 | `GET /config/v3` | 200 | none |
| 13 | 17.500 | 17.775 | 275.08 | `GET /inappnotifications/v1/views` | 200 | none |
| 14 | 17.505 | 17.785 | 279.93 | `GET /config/v3/preferences` | 200 | none |
| 15 | 17.505 | 17.792 | 286.84 | `GET /preference/v2/selected` | 200 | none |
| 16 | 17.923 | 18.276 | 352.73 | `POST /prompts` | 200 | profile, preferences |
| 17 | 18.317 | 18.685 | 368.47 | `POST /flow` | 200 | flowNames, inflectionCriteria |
| 18 | 18.798 | 19.142 | 343.81 | `POST /rec/v2` | 200 | playerId, filterCircleMembers, newHere, activeToday |
| 19 | 18.799 | 19.080 | 281.10 | `GET /standouts/v3` | 200 | none |
| 20 | 18.839 | 19.096 | 256.66 | `GET /flag/hiddenword` | 200 | none |
| 21 | 18.839 | 19.080 | 241.09 | `GET /bpyk` | 200 | none |
| 22 | 18.839 | 19.155 | 316.01 | `GET /config/safetyarticles` | 200 | none |
| 23 | 18.970 | 19.213 | 242.70 | `GET /notification/v1/settings` | 200 | none |
| 24 | 19.138 | 19.494 | 355.58 | `POST /store/v6/product` | 200 | storefrontRegion |
| 25 | 19.147 | 19.394 | 246.65 | `GET /flag/settings` | 200 | none |
| 26 | 19.147 | 19.395 | 248.42 | `GET /offers/eligible` | 200 | none |
| 27 | 19.155 | 19.405 | 249.74 | `GET /user/circle/progress` | 200 | none |
| 28 | 19.164 | 19.494 | 330.34 | `GET /selfieverification/eligibility` | 200 | none |
| 29 | 19.296 | 19.539 | 242.88 | `GET /user/v3/chat_insights_opt_out` | 200 | none |
| 30 | 19.495 | 19.741 | 245.55 | `GET /selfieverification` | 200 | none |
| 31 | 19.496 | 19.752 | 256.45 | `GET /profilestate/profile` | 200 | none |
| 32 | 19.544 | 19.790 | 245.98 | `POST /clienttelemetryauth/token` | 200 | none |
| 33 | 19.544 | 19.871 | 326.80 | `GET /user/config` | 200 | none |
| 34 | 19.544 | 19.785 | 240.97 | `GET /flag/config` | 200 | none |
| 35 | 19.547 | 19.820 | 273.42 | `GET /content/v1/settings` | 200 | none |
| 36 | 19.787 | 20.033 | 245.83 | `GET /report/config` | 200 | none |
| 37 | 19.790 | 20.036 | 246.49 | `GET /notification/v1/settings/chats` | 200 | none |
| 38 | 19.797 | 20.041 | 243.83 | `GET /statement/removedcontent` | 200 | none |
| 39 | 19.820 | 20.063 | 243.50 | `GET /user/v3/relocationlimit` | 200 | none |
| 40 | 19.866 | 20.139 | 273.19 | `POST /consent/user/get` | 200 | consents, categories |
| 41 | 19.877 | 20.124 | 247.06 | `POST /v1/personalized` | 200 | interventions |
| 42 | 20.122 | 20.364 | 241.63 | `GET /review/request` | 200 | none |
| 43 | 20.122 | 20.442 | 320.11 | `GET /store/v2/account` | 200 | none |
| 45 | 20.122 | 20.391 | 269.27 | `POST /offers/v2/eligible` | 200 | discountReason |
| 44 | 20.124 | 20.390 | 266.31 | `GET /consent/user/blocking` | 200 | none |
| 46 | 20.219 | 20.542 | 323.35 | `GET /consent/user/message` | 200 | none |
| 47 | 20.288 | 20.542 | 254.41 | `POST /preference/v2/pool-health` | 200 | none |
| 48 | 20.391 | 20.643 | 252.26 | `GET /user/export/status` | 200 | none |
| 49 | 20.396 | 20.642 | 245.95 | `GET /whatworks/v1/guides` | 200 | none |
| 50 | 20.402 | 20.746 | 344.30 | `GET /likelimit` | 200 | none |
| 51 | 20.543 | 20.785 | 241.87 | `POST /metric/v2` | 202 | array[24] |
| 52 | 20.550 | 20.824 | 273.99 | `GET /connection/v2` | 200 | none |
| 53 | 20.560 | 20.909 | 348.84 | `GET /like/v2` | 200 | none |
| 54 | 20.697 | 21.067 | 370.40 | `POST /prompts` | 200 | profile, preferences |
| 55 | 20.699 | 20.944 | 244.66 | `GET /boost` | 200 | none |
| 56 | 20.770 | 21.241 | 471.16 | `GET /store/boost` | 200 | none |
| 58 | 20.849 | 21.180 | 330.77 | `POST /metric/v2` | 202 | array[1] |
| 57 | 20.850 | 21.095 | 245.13 | `GET /wemet/surveystatus` | 200 | none |
| 59 | 20.943 | 21.182 | 239.47 | `GET /wemet/config` | 200 | none |
| 60 | 20.954 | 21.203 | 248.74 | `POST /attestation/v1/challenge` | 200 | none |
| 61 | 21.102 | 21.396 | 293.87 | `POST /content/v2/public` | 200 | viewToken, ids |
| 62 | 21.136 | 21.400 | 263.96 | `POST /user/v3/public` | 200 | viewToken, ids |
| 63 | 21.277 | 21.592 | 314.71 | `POST /notification/v1/settings` | 200 | push_token |
| 64 | 21.277 | 21.592 | 314.76 | `GET /statement/warning` | 200 | none |
| 65 | 21.277 | 21.620 | 343.37 | `POST /user/v3/public` | 200 | viewToken, ids |
| 66 | 21.277 | 22.217 | 939.57 | `POST /content/v2/public` | 200 | viewToken, ids |
| 67 | 21.464 | 21.712 | 247.81 | `GET /user/circle/progress` | 200 | none |
| 68 | 21.596 | 21.833 | 236.64 | `GET /user/v3` | 200 | none |
| 69 | 21.598 | 21.853 | 254.88 | `GET /content/v2` | 200 | none |
| 70 | 21.600 | 21.882 | 282.26 | `POST /content/v2/public` | 200 | ids, viewToken |
| 71 | 21.680 | 21.934 | 254.32 | `POST /user/v3/public` | 200 | ids, viewToken |
| 72 | 21.786 | 22.118 | 332.11 | `POST /user/v3/public` | 200 | ids, viewToken |
| 73 | 21.841 | 22.189 | 347.62 | `POST /content/v2/public` | 200 | ids, viewToken |
| 74 | 21.965 | 22.209 | 244.08 | `GET /statement/removedcontent` | 200 | none |
| 75 | 22.313 | 22.640 | 327.00 | `POST /inappnotifications/v1/view` | 201 | notificationType, contextKey, contextValue, viewedAt |
| 76 | 24.572 | 24.852 | 279.61 | `POST /attestation/v1/ios/attest` | 200 | attestationObject, challenge, keyId |
| 77 | 24.892 | 25.129 | 236.91 | `POST /attestation/v1/challenge` | 200 | none |
| 78 | 25.262 | 25.509 | 246.74 | `POST /attestation/v1/ios/assert` | 200 | keyId, challenge, assertionObject |
| 79 | 28.933 | 29.202 | 269.08 | `POST /metric/analytics/v1` | 202 | events |
| 80 | 36.294 | 36.659 | 365.40 | `POST /rate/v2/initiate` | 200 | sessionId, ratingToken, subjectId, content, rating, origin, ratingId, initiatedWith, hasPairing, created |
| 81 | 39.433 | 39.957 | 523.58 | `POST /metric/analytics/v1` | 202 | events |
| 82 | 50.195 | 50.521 | 325.73 | `POST /metric/analytics/v1` | 202 | events |
| 83 | 57.029 | 57.436 | 407.00 | `GET /statement/warning` | 200 | none |
| 84 | 57.478 | 57.764 | 286.44 | `GET /statement/removedcontent` | 200 | none |
| 85 | 59.355 | 59.681 | 325.98 | `POST /rec/v2` | 304 | filterCircleMembers, playerId, newHere, activeToday |
| 86 | 60.712 | 60.971 | 259.06 | `POST /metric/analytics/v1` | 202 | events |
| 87 | 71.450 | 71.694 | 243.77 | `POST /metric/analytics/v1` | 202 | events |

The [schema inventory](captures/ios-2026-11-06.schemas.json) enumerates every operation, every nested request/response field and type, array lengths, all request/response header names, query names, body sizes, HTTP versions, and all 87 start/end times without credentials or profile values.
