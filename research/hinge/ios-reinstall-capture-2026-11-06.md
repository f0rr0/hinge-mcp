# Post-reinstall iOS capture: 6 November 2026

Source: the user-provided `05-41-52.har`, SHA-256 `595f22eb7209f6cdf4ad6f77e8cdf27288691fad97be3f37570048645cc00ba5`. The user reports uninstalling/reinstalling before monitoring first launch. All analysis is offline; original captures remain unchanged.

The [continued restart capture](ios-restart-capture-2026-11-06.md) subsequently
records four warm foregrounds and a confirmed cold launch without a new
attestation exchange inside this capture's assertion window.

## What this experiment establishes

The capture contains **86 requests over 34.417 seconds**, from **05:40:56.155 to
05:41:30.572 IST**. All target `prod-api.hingeaws.net` and succeed: 78 HTTP 200s,
five 202s, two 201s and one 204. All 81 authenticated responses carry `select_1`.
There is no rating request or restriction response in this capture.

Comparison with the earlier 04:14 export:

| Property | Result |
| --- | --- |
| Account identity and login phone | Same; values withheld. |
| Device ID | Same across both captures. This does not identify its implementation or prove a hardware identifier. |
| Install ID | Changed. It is absent from the first four request headers, then present from OTP onward. |
| Session ID and bearer | Changed across captures; stable within this new capture after login. |
| Attestation key ID | Changed; the new attest and assertion share the new key. |
| App identity hash in App Attest | Same across captures. |
| App version/build | Changed from **10.10.1/11695** to **10.11.0/11694**. A lower build number does not justify replacing the observed pair with a guess. |
| iOS and network-stack descriptors | Still OS 26.5, CFNetwork 3860.600.12, Darwin 25.5.0. |

This is a **reinstall plus app-version-change baseline**, not a controlled
restart, re-login-only, or expiry test. It shows a new installation/key for an
already seen account/device. The earlier assertion had not reached its reported
expiration, so prior server-side trust may have carried over. Uninstalling local
app data does not establish that the backend forgot that account/device.

## Installation and login ordering

| Entry | Start IST | Operation | Result |
| --- | --- | --- | --- |
| #1 | 05:40:56.155 | `GET /login/config` | HTTP 200; no cookie or install ID in the request. |
| #2 | 05:41:08.644 | `POST /auth/sms/v2/initiate` | HTTP 200; cookie present, install header absent. |
| #4 | 05:41:13.512 | `POST /identity/install` with `{installId}` | HTTP 201; request still omits the install header. |
| #5 | 05:41:13.817 | `POST /auth/sms/v2` | Begins about 20 ms after registration completes; install ID now appears in header and body. Flat auth response succeeds. |

The earlier capture's missing install call did not establish that registration
was obsolete. The fresh-install sequence is now observed: **login config → SMS
initiation → install registration → OTP**. The noauth metric call overlaps the
registration step; it is not made a prerequisite. All five initial calls omit
Authorization. Successful authentication still does not implicitly start chat.

The SDK now registers a previously unknown installation immediately before OTP
submission, not before SMS initiation. Known installations/existing sessions
skip registration. Success retains the install ID and registered state; an OTP
failure does not cause automatic re-registration. Registration refusal stops
before OTP, with no identity rotation or automatic retry.

## Cloudflare acquisition is directly captured

Request #1 has no Cookie header. Its response includes `Set-Cookie` for
`__cf_bm`, with Domain `hingeaws.net`, Path `/`, Secure, HttpOnly, SameSite=None,
and expiration **06:10:56 IST** (about 30 minutes after this first response).
Every request #2–86 carries the issued value unchanged. There is no
`cf_clearance` cookie in the capture.

This resolves the missing acquisition evidence from the earlier HAR: ordinary
`GET /login/config` receives the cookie in this session. No extra bootstrap
endpoint, browser challenge, or attestation proof appears before issuance.
The cookie value is not copied into code or fixtures. The SDK uses reqwest's
cookie-provider interface with `cookie_store` to honor domain/path/Secure/expiry
rules. It retains the cookie through OTP and persists unexpired persistent
cookies with their original attributes and absolute expiry in saved sessions.
Loading a saved session restores its credentials and cookie jar together,
replacing the old state. Saving/loading a session makes cookie updates persist automatically
to that path, independently of optional cache settings and without extra API
requests. Cookie handling does not reproduce every aspect of
Cloudflare scoring or CFNetwork transport.

## Attestation is still asynchronous after login

| Entry | Start IST | Operation | Result |
| --- | --- | --- | --- |
| #19 | 05:41:18.185 | `POST /rec/v2` | Feed succeeds before the first challenge. |
| #61 | 05:41:20.417 | `POST /attestation/v1/challenge` | First challenge; about **6.270 s after OTP success**. |
| #82 | 05:41:24.028 | `POST /attestation/v1/ios/attest` | Matching first challenge and new key; success. |
| #83 | 05:41:24.394 | `POST /attestation/v1/challenge` | Second, distinct challenge. |
| #84 | 05:41:24.807 | `POST /attestation/v1/ios/assert` | Matching second challenge and same new key; success, complete about 05:41:25.123. |

The new proof decodes as `apple-appattest`, with the production AAGUID,
attestation counter **0**, assertion counter **1**, and a credential ID matching
the submitted key ID. Its app-identity hash matches the earlier capture. These
comparisons expose no raw keys/challenges/proofs. The cryptographic chain and
signature verification recorded for the earlier HAR is not claimed for this
second HAR solely from structural decoding.

The first challenge-response-to-attest-submission gap is **3.326 seconds**,
close to **3.369 seconds** in the earlier capture. OTP-success-to-assertion-
completion is **10.976 seconds**, versus **11.374 seconds** earlier. This repeated
timing supports background initialization, while leaving the precise client
trigger and backend enforcement unknown. Profile reads complete before the new
attestation succeeds.

A subscription-related POST (`/store/v2/subscription`, `{transactionID}`) also
returns HTTP 200 before attestation submission. This is evidence of that
particular synchronization/validation operation, not proof that a purchase was
created or that likes bypass attestation. No billing call is added automatically.

The new assertion response reports:

```json
{
  "success": true,
  "assertExpiration": "2026-11-07T00:11:24Z",
  "attestExpiration": "2051-10-31T00:11:24Z",
  "expiration": "2026-11-07T00:11:24Z"
}
```

The latest observed assertion deadline is **7 November 2026, 05:41:24 IST**.
It supersedes the earlier capture's deadline for planning a follow-up test,
unless a later successful assertion replaces it again. This is still a
Hinge-reported expiration, not a reusable Apple proof's native TTL.

## Request metadata and implementation scope

Every request now has a distinct lowercase UUIDv4 `x-hinge-request-id` and
`x-hinge-retry-attempt: 0`. No native retry is observed. The SDK adds per-request
metadata; explicitly configured recommendation retries report the SDK's actual
attempt counter, without claiming that native retry-ID reuse is established.
Transient request IDs are excluded from cache/authorization context comparisons.

Existing request contracts remain: flat OTP auth; POST public data using the
source's IDs and token; prompt catalog including `idea`; wrapped notification
settings; and separate counter names on `/likelimit` and rating responses.
All 30 captured response bodies covered by existing typed APIs parse offline.

The capture changes login registration, header defaults and cookie handling.
It does not establish a need to serialize all startup calls, reproduce telemetry,
perform billing synchronization, or generate Apple device proofs in Rust.
The subsequent force-quit/reopen control of **this installation** records no
new proof exchange during the observed cold-start interval. The remaining
controls are re-login without reinstalling and an expiry observation.

## Every request, in timestamp order

Offsets start at **05:40:56.155 IST** on 6 November. End times include the recorded duration. Overlapping requests are concurrent.

| HAR entry | Start +s | End +s | Method and path | Status | Request body keys |
| ---: | ---: | ---: | --- | ---: | --- |
| 1 | 0.000 | 0.511 | `GET /login/config` | 200 | none |
| 2 | 12.489 | 12.984 | `POST /auth/sms/v2/initiate` | 200 | deviceId, phoneNumber |
| 3 | 17.316 | 17.642 | `POST /metric/v3/noauth` | 204 | array[1] |
| 4 | 17.357 | 17.642 | `POST /identity/install` | 201 | installId |
| 5 | 17.662 | 17.992 | `POST /auth/sms/v2` | 200 | installId, deviceId, otp, phoneNumber |
| 6 | 19.571 | 19.831 | `GET /authz/permissions` | 200 | none |
| 7 | 19.863 | 20.128 | `GET /store/v2/account` | 200 | none |
| 8 | 19.863 | 20.148 | `GET /user/v3/relocationlimit` | 200 | none |
| 9 | 20.265 | 20.566 | `GET /content/v2` | 200 | none |
| 10 | 20.265 | 20.522 | `GET /user/v3` | 200 | none |
| 11 | 20.585 | 20.841 | `GET /inappnotifications/v1/views` | 200 | none |
| 12 | 20.586 | 20.857 | `GET /auth/settings` | 200 | none |
| 13 | 20.619 | 20.937 | `GET /preference/v2/selected` | 200 | none |
| 14 | 20.619 | 20.916 | `GET /config/v3` | 200 | none |
| 15 | 20.621 | 20.908 | `GET /config/v3/preferences` | 200 | none |
| 16 | 20.628 | 20.967 | `POST /consent/user/get` | 200 | categories, consents |
| 17 | 21.002 | 21.592 | `POST /prompts` | 200 | profile, preferences |
| 18 | 21.620 | 21.913 | `POST /flow` | 200 | flowNames, inflectionCriteria |
| 19 | 22.030 | 22.415 | `POST /rec/v2` | 200 | activeToday, filterCircleMembers, newHere, playerId |
| 20 | 22.035 | 22.564 | `GET /standouts/v3` | 200 | none |
| 21 | 22.055 | 22.545 | `GET /bpyk` | 200 | none |
| 22 | 22.055 | 22.543 | `GET /flag/hiddenword` | 200 | none |
| 23 | 22.056 | 22.361 | `GET /config/safetyarticles` | 200 | none |
| 24 | 22.164 | 22.472 | `POST /offers/v2/eligible` | 200 | discountReason |
| 25 | 22.377 | 22.669 | `GET /whatworks/v1/guides` | 200 | none |
| 26 | 22.424 | 22.706 | `GET /profilestate/profile` | 200 | none |
| 27 | 22.490 | 22.767 | `GET /offers/eligible` | 200 | none |
| 28 | 22.558 | 22.884 | `GET /user/v3/chat_insights_opt_out` | 200 | none |
| 29 | 22.558 | 22.973 | `POST /metric/v2` | 202 | array[24] |
| 30 | 22.577 | 22.884 | `GET /user/config` | 200 | none |
| 31 | 22.681 | 22.976 | `POST /store/v6/product` | 200 | storefrontRegion |
| 32 | 22.728 | 23.015 | `GET /user/v3/relocationlimit` | 200 | none |
| 33 | 22.783 | 23.083 | `GET /content/v1/settings` | 200 | none |
| 34 | 22.896 | 23.185 | `GET /report/config` | 200 | none |
| 35 | 22.896 | 23.153 | `GET /user/circle/progress` | 200 | none |
| 36 | 22.982 | 23.276 | `GET /review/request` | 200 | none |
| 37 | 22.984 | 23.243 | `GET /notification/v1/settings/chats` | 200 | none |
| 38 | 23.022 | 23.313 | `GET /flag/config` | 200 | none |
| 39 | 23.092 | 23.408 | `GET /user/export/status` | 200 | none |
| 40 | 23.173 | 23.465 | `POST /preference/v2/pool-health` | 200 | none |
| 41 | 23.193 | 23.481 | `GET /flag/settings` | 200 | none |
| 42 | 23.254 | 23.541 | `GET /selfieverification` | 200 | none |
| 43 | 23.287 | 23.541 | `GET /statement/removedcontent` | 200 | none |
| 44 | 23.409 | 23.700 | `POST /consent/user/get` | 200 | categories, consents |
| 45 | 23.419 | 23.706 | `GET /selfieverification/eligibility` | 200 | none |
| 46 | 23.473 | 23.744 | `GET /consent/user/message` | 200 | none |
| 47 | 23.492 | 23.782 | `GET /notification/v1/settings` | 200 | none |
| 48 | 23.551 | 23.931 | `GET /consent/user/blocking` | 200 | none |
| 49 | 23.551 | 23.818 | `POST /clienttelemetryauth/token` | 200 | none |
| 50 | 23.708 | 23.993 | `GET /store/v2/account` | 200 | none |
| 51 | 23.716 | 24.007 | `POST /metric/analytics/v1` | 202 | events |
| 52 | 23.755 | 24.022 | `GET /boost` | 200 | none |
| 53 | 23.792 | 24.076 | `GET /store/boost` | 200 | none |
| 54 | 23.827 | 24.094 | `POST /v1/personalized` | 200 | interventions |
| 55 | 23.938 | 24.252 | `GET /connection/v2` | 200 | none |
| 56 | 24.006 | 24.308 | `GET /like/v2` | 200 | none |
| 57 | 24.023 | 24.302 | `GET /likelimit` | 200 | none |
| 58 | 24.035 | 24.550 | `POST /prompts` | 200 | profile, preferences |
| 59 | 24.086 | 24.341 | `GET /wemet/config` | 200 | none |
| 60 | 24.104 | 24.458 | `GET /wemet/surveystatus` | 200 | none |
| 61 | 24.262 | 24.547 | `POST /attestation/v1/challenge` | 200 | none |
| 62 | 24.315 | 24.610 | `POST /user/v3/public` | 200 | ids, viewToken |
| 63 | 24.319 | 24.671 | `POST /content/v2/public` | 200 | viewToken, ids |
| 64 | 24.354 | 24.740 | `POST /content/v2/public` | 200 | ids, viewToken |
| 65 | 24.475 | 24.815 | `POST /user/v3/public` | 200 | viewToken, ids |
| 66 | 24.558 | 24.848 | `GET /statement/warning` | 200 | none |
| 67 | 24.565 | 25.508 | `POST /store/v2/subscription` | 200 | transactionID |
| 68 | 24.625 | 24.877 | `POST /metric/v2` | 202 | array[1] |
| 69 | 24.688 | 25.030 | `GET /user/circle/progress` | 200 | none |
| 70 | 24.759 | 25.061 | `GET /content/v2` | 200 | none |
| 71 | 24.824 | 25.085 | `GET /user/v3` | 200 | none |
| 72 | 24.861 | 25.116 | `POST /metric/analytics/v1` | 202 | events |
| 73 | 24.883 | 25.207 | `POST /content/v2/public` | 200 | ids, viewToken |
| 74 | 25.046 | 25.323 | `POST /user/v3/public` | 200 | ids, viewToken |
| 75 | 25.096 | 25.414 | `POST /user/v3/public` | 200 | ids, viewToken |
| 76 | 25.121 | 25.523 | `POST /content/v2/public` | 200 | ids, viewToken |
| 77 | 25.143 | 25.406 | `GET /statement/removedcontent` | 200 | none |
| 78 | 25.589 | 25.891 | `POST /inappnotifications/v1/view` | 201 | contextValue, notificationType, contextKey, viewedAt |
| 79 | 26.684 | 26.984 | `GET /connection/v2` | 200 | none |
| 80 | 26.684 | 26.977 | `GET /store/v2/account` | 200 | none |
| 81 | 26.684 | 27.079 | `POST /store/v6/product` | 200 | storefrontRegion |
| 82 | 27.873 | 28.213 | `POST /attestation/v1/ios/attest` | 200 | challenge, keyId, attestationObject |
| 83 | 28.239 | 28.525 | `POST /attestation/v1/challenge` | 200 | none |
| 84 | 28.652 | 28.968 | `POST /attestation/v1/ios/assert` | 200 | assertionObject, keyId, challenge |
| 85 | 32.322 | 32.585 | `POST /notification/v1/settings` | 200 | push_token |
| 86 | 34.121 | 34.417 | `POST /metric/analytics/v1` | 202 | events |

The [schema inventory](captures/ios-reinstall-2026-11-06.schemas.json) covers every operation, nested field/type, array length, header name, query name, status and request timestamp without private values.
