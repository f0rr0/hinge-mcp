# Force quit and reopen capture on 6 November 2026

The continued HAR contains **267 requests: 86 already analyzed and 181 new**.
The new traffic includes four app-reported warm foregrounds and one cold
foreground. **No new attestation challenge, attest or assertion request appears.**
The cold launch retains the existing Hinge bearer, device ID and install ID.
It does not repeat SMS login or install registration.

Source: the user-provided `06-02-34.har`, SHA-256
`95540e2f50a96df44d817da72810311d0c5b8fd334d22390b3afad93a66a360e`.
The [previous reinstall report](ios-reinstall-capture-2026-11-06.md) covers the
first 86 requests. Matching by timestamp, method and URL confirms that all 86
have the same request/response bodies and headers in this export. Simultaneous
requests sometimes have a different export order; comparing entry numbers alone
would incorrectly mark some as changed. Their attestation calls are historical,
not a second attestation after force quit.

## Cold restart evidence

Entry **#250** contains an `appLifecycleEvent` with
`appBootType: APP_BOOT_TYPE_COLD` and
`appState: APP_STATE_TYPE_FOREGROUND`. Its event timestamp is
**06:02:01.751 IST**, while the HTTP upload occurs at **06:02:03.146**.
The first request in that cold-start burst is #215 at **06:02:01.191**.
The event timestamp is application telemetry, not an independently measured
process-start time.

| Cold-start observation | Evidence |
| --- | --- |
| Network interval | **06:02:01.191–06:02:13.802 IST**, 12.611 seconds. |
| Requests | **53**: 48 HTTP 200s, four 202s and one 304. |
| First request | `GET /login/config`, without Authorization but with the existing install ID and renewed cookie. |
| Authenticated traffic | The other 52 responses carry `select_1`; requests use the same bearer as the first login. |
| Reads accepted | Auth settings, permissions, own profile/content, connections, likes, prompt catalog and other startup/config reads. |
| New identity setup | No SMS initiation, OTP exchange or `/identity/install`. |
| New device proof | No `/attestation/v1/challenge`, `/ios/attest` or `/ios/assert`. |
| Recommendation request | None in the cold-start segment; the previous warm foreground had revalidated the feed only about 11 seconds earlier. |

The cold launch happens **20 minutes 36 seconds after** the earlier successful
assertion completes. This directly supports: **this already attested
installation can cold-start and perform these reads without another proof in
the observed interval**. It does not establish that every restart behaves that
way or that a fresh proof cannot be requested later. The final upload occurs
about 12 seconds after the cold foreground event; a longer idle observation
would cover delayed work beyond this capture.

## Warm foregrounds and session IDs

The app reports the following foreground lifecycle events. Event timestamps
and the later HTTP delivery are kept separate because analytics are buffered.

| Event time, IST | Boot classification | Evidence entry |
| --- | --- | --- |
| 05:41:18.347 | Cold, initial reinstall session | #51, already in the prior capture |
| 05:48:40.088 | Warm | #108 |
| 05:49:23.563 | Warm | #142 |
| 05:53:28.470 | Warm | #177 |
| 06:01:50.293 | Warm | #196 |
| 06:02:01.751 | Cold, force-quit/reopen control | #250 |

There are six distinct `x-session-id` values, aligned with the initial session
and these five foreground sessions. The authenticated bearer and install/device
IDs remain unchanged. A new analytics session ID therefore does not imply a new
login or a new device proof. Some buffered metric uploads carry a previous
session ID after newer-session requests have begun. That interleaving is not
an observed auth retry or a reason to serialize every startup call.

The repeated background event in #214 and #250 has the same event timestamp;
it is not evidence of two separate background transitions.

## Cookie renewal and persistence

The initial `/login/config` response issued `__cf_bm`, expiring at
**06:10:56 IST**. New entry **#182**, a successful `POST /metric/v2` beginning
**05:58:23.566**, sets a replacement cookie before that expiry. The attributes
remain Secure, HttpOnly, SameSite=None, Domain `hingeaws.net`, Path `/`;
the new expiry is **06:28:23 IST**. Entry #183 and every later request use that
replacement, including the cold launch. There is still no `cf_clearance`.

This separates cookie renewal from device attestation: the cookie changes with
an ordinary response, without a new attestation exchange or dedicated challenge
endpoint in this HAR. It also demonstrates native cookie retention across the
cold launch. A metric endpoint happened to issue the update; it is not made a
required cookie-refresh operation.

The Rust client now serializes unexpired persistent cookies in saved sessions,
preserving their domain, path, Secure/HttpOnly/SameSite attributes and absolute
expiry. Saving/loading a session establishes its path, and updates/deletions from
existing responses are always saved there, independently of cache settings.
No bootstrap or refresh request
is added. Session cookies without expiry are not persisted. Loading a session
replaces its credentials and cookie jar together. This observation does not establish that
persistence is required for every authenticated API operation.

## Conditional responses and the observed write

Four new `POST /rec/v2` requests return HTTP **304**, at 05:48:45.304,
05:49:23.867, 05:53:28.730 and 06:01:50.578. Each sends `If-None-Match`
matching the original feed's ETag. Bodies carry the same player and boolean
filters despite different JSON key ordering. The server repeats
`private; max-age=30, stale-while-revalidate=1800`. These are cache validations,
not empty recommendations or refusals. The fifth new 304 is
`GET /user/v3/chat_insights_opt_out` during the cold launch.

Entry #150 is a successful `POST /rate/v1/match`, with `rating: block` and
`origin: connection`. This is a connection action inside the existing assertion
window, not a recommendation like or an unattested-write experiment. No new
`/rate/v2/initiate` appears. The native call is recorded without replaying it or
adding an automatic operation to the SDK.

Across the 181 new requests, 146 return HTTP 200, 30 return 202, and five return
304. The 180 authenticated responses carry `select_1`; the only anonymous call
is the cold-start login-config read. No HTTP 433 appears. These observations
do not classify account health or establish why an earlier account was banned.
Every new request has its own lowercase UUIDv4 request ID and retry attempt 0.
App version/build remains 10.11.0/11694 throughout.

## What remains to test

| Control | Result so far |
| --- | --- |
| Reinstall and first login | New install/key; attestation and assertion run after login. |
| Warm foreground, existing trust window | Four observed; no new proof exchange. |
| Force quit and cold reopen, existing trust window | One observed; no new proof exchange during 53 requests. |
| Log out and log in again, same installation | Not present in this capture. |
| Reach the reported assertion expiry | Not present in this capture. |

The latest successful assertion remains the original #84, with
`assertExpiration: 2026-11-07T00:11:24Z` — **7 November 2026, 05:41:24 IST**.
This capture does not extend that deadline. Any later successful assertion
would supply a replacement deadline for the expiry experiment.

For the next control, keep the same installation and capture before logging
out, through login, then idle for 60–90 seconds and perform one ordinary
Discover/Standouts browse. Record the logout/login times. For the expiry
control, use the most recent assertion response to choose the boundary; capture
around that time without changing the phone clock, app version, installation or
network. A passive capture reveals when the official app refreshes a proof;
it does not establish every backend condition under which one is required.

No runtime request sequence is added from this continuation. The existing
cookie update and conditional recommendation handling match the observed wire
contracts. Durable cookie persistence is now implemented; native lifecycle/session
rotation and a native proof provider remain separate unresolved parity work.

All **41 new response bodies** covered by existing typed SDK models parse
offline. The shareable report and inventory were checked against 1,049 private
source values; none are copied into them. Both source HARs remain unchanged.

## Every new request

Offsets below are relative to the first cold-start request, **06:02:01.191 IST**.
Negative offsets are earlier continuation traffic. Start times come from the
HAR; end offsets include each recorded duration, so overlapping intervals
remain visible.

| Entry | Start IST | Start offset s | End offset s | Operation | Status |
| ---: | --- | ---: | ---: | --- | ---: |
| 87 | 05:44:57.425 | -1023.766 | -1023.435 | `POST /metric/v2` | 202 |
| 88 | 05:44:57.484 | -1023.707 | -1023.428 | `POST /metric/analytics/v1` | 202 |
| 89 | 05:44:57.784 | -1023.407 | -1023.138 | `POST /metric/analytics/v1` | 202 |
| 90 | 05:48:45.271 | -795.920 | -795.560 | `GET /connection/v2` | 200 |
| 91 | 05:48:45.304 | -795.887 | -795.475 | `POST /rec/v2` | 304 |
| 92 | 05:48:45.310 | -795.881 | -795.475 | `POST /preference/v2/pool-health` | 200 |
| 93 | 05:48:45.315 | -795.876 | -795.474 | `GET /user/export/status` | 200 |
| 94 | 05:48:45.317 | -795.874 | -795.575 | `GET /boost` | 200 |
| 95 | 05:48:45.320 | -795.871 | -795.475 | `GET /config/v3` | 200 |
| 96 | 05:48:45.730 | -795.461 | -795.150 | `POST /flow/basics` | 200 |
| 97 | 05:48:45.733 | -795.458 | -795.128 | `GET /likelimit` | 200 |
| 98 | 05:48:45.736 | -795.455 | -795.123 | `GET /like/v2` | 200 |
| 99 | 05:48:45.737 | -795.454 | -795.196 | `GET /user/circle/progress` | 200 |
| 100 | 05:48:45.737 | -795.454 | -795.159 | `GET /consent/user/blocking` | 200 |
| 101 | 05:48:45.750 | -795.441 | -795.162 | `GET /store/boost` | 200 |
| 102 | 05:48:46.001 | -795.190 | -794.930 | `POST /v1/personalized` | 200 |
| 103 | 05:48:46.042 | -795.149 | -794.885 | `GET /user/v3/relocationlimit` | 200 |
| 104 | 05:48:46.042 | -795.149 | -794.717 | `POST /offers/v2/eligible` | 200 |
| 105 | 05:48:46.050 | -795.141 | -794.735 | `GET /standouts/v3` | 200 |
| 106 | 05:48:46.074 | -795.117 | -794.863 | `POST /metric/v2` | 202 |
| 107 | 05:48:46.078 | -795.113 | -794.833 | `GET /profilestate/profile` | 200 |
| 108 | 05:48:46.267 | -794.924 | -794.638 | `POST /metric/analytics/v1` | 202 |
| 109 | 05:48:46.312 | -794.879 | -794.584 | `GET /selfieverification` | 200 |
| 110 | 05:48:46.334 | -794.857 | -794.577 | `POST /store/v6/product` | 200 |
| 111 | 05:48:46.366 | -794.825 | -794.541 | `GET /content/v2` | 200 |
| 112 | 05:48:46.464 | -794.727 | -794.425 | `GET /user/v3` | 200 |
| 113 | 05:48:46.480 | -794.711 | -794.425 | `GET /notification/v1/settings/chats` | 200 |
| 114 | 05:48:46.562 | -794.629 | -794.339 | `GET /inappnotifications/v1/views` | 200 |
| 115 | 05:48:46.614 | -794.577 | -794.321 | `GET /selfieverification/eligibility` | 200 |
| 116 | 05:48:46.622 | -794.569 | -794.296 | `POST /metric/v2` | 202 |
| 117 | 05:48:46.660 | -794.531 | -794.229 | `POST /user/v3/public` | 200 |
| 118 | 05:48:46.774 | -794.417 | -794.103 | `POST /content/v2/public` | 200 |
| 119 | 05:48:46.774 | -794.417 | -794.134 | `POST /metric/analytics/v1` | 202 |
| 120 | 05:48:46.910 | -794.281 | -793.997 | `POST /metric/v2` | 202 |
| 121 | 05:48:46.990 | -794.201 | -793.904 | `GET /statement/warning` | 200 |
| 122 | 05:48:47.343 | -793.848 | -793.586 | `GET /statement/removedcontent` | 200 |
| 123 | 05:49:23.827 | -757.364 | -757.053 | `GET /connection/v2` | 200 |
| 124 | 05:49:23.865 | -757.326 | -757.006 | `GET /likelimit` | 200 |
| 125 | 05:49:23.866 | -757.325 | -756.937 | `POST /preference/v2/pool-health` | 200 |
| 126 | 05:49:23.867 | -757.324 | -756.895 | `POST /rec/v2` | 304 |
| 127 | 05:49:23.869 | -757.322 | -756.909 | `GET /user/export/status` | 200 |
| 128 | 05:49:23.869 | -757.322 | -756.883 | `GET /like/v2` | 200 |
| 129 | 05:49:24.146 | -757.045 | -756.677 | `GET /config/v3` | 200 |
| 130 | 05:49:24.191 | -757.000 | -756.676 | `GET /user/circle/progress` | 200 |
| 131 | 05:49:24.260 | -756.931 | -756.676 | `POST /v1/personalized` | 200 |
| 132 | 05:49:24.288 | -756.903 | -756.609 | `GET /consent/user/blocking` | 200 |
| 133 | 05:49:24.304 | -756.887 | -756.573 | `POST /store/v6/product` | 200 |
| 134 | 05:49:24.317 | -756.874 | -756.598 | `POST /offers/v2/eligible` | 200 |
| 135 | 05:49:24.523 | -756.668 | -756.390 | `GET /boost` | 200 |
| 136 | 05:49:24.524 | -756.667 | -756.416 | `GET /store/boost` | 200 |
| 137 | 05:49:24.524 | -756.667 | -756.415 | `GET /selfieverification` | 200 |
| 138 | 05:49:24.589 | -756.602 | -756.329 | `GET /notification/v1/settings/chats` | 200 |
| 139 | 05:49:24.598 | -756.593 | -756.338 | `GET /user/v3/relocationlimit` | 200 |
| 140 | 05:49:24.625 | -756.566 | -756.248 | `GET /selfieverification/eligibility` | 200 |
| 141 | 05:49:24.782 | -756.409 | -756.135 | `POST /metric/v2` | 202 |
| 142 | 05:49:24.782 | -756.409 | -756.153 | `POST /metric/analytics/v1` | 202 |
| 143 | 05:49:24.806 | -756.385 | -756.134 | `GET /inappnotifications/v1/views` | 200 |
| 144 | 05:49:24.859 | -756.332 | -756.077 | `GET /user/v3` | 200 |
| 145 | 05:49:24.868 | -756.323 | -756.037 | `GET /content/v2` | 200 |
| 146 | 05:49:25.034 | -756.157 | -755.461 | `GET /profilestate/profile` | 200 |
| 147 | 05:49:25.333 | -755.858 | -755.594 | `GET /statement/warning` | 200 |
| 148 | 05:49:25.633 | -755.558 | -755.269 | `GET /statement/removedcontent` | 200 |
| 149 | 05:49:35.673 | -745.518 | -745.147 | `POST /metric/analytics/v1` | 202 |
| 150 | 05:49:37.839 | -743.352 | -742.997 | `POST /rate/v1/match` | 200 |
| 151 | 05:49:46.170 | -735.021 | -734.661 | `POST /metric/analytics/v1` | 202 |
| 152 | 05:49:46.865 | -734.326 | -734.044 | `POST /metric/analytics/v1` | 202 |
| 153 | 05:49:46.865 | -734.326 | -734.039 | `POST /metric/v2` | 202 |
| 154 | 05:53:28.671 | -512.520 | -512.100 | `POST /preference/v2/pool-health` | 200 |
| 155 | 05:53:28.712 | -512.479 | -512.101 | `GET /user/export/status` | 200 |
| 156 | 05:53:28.713 | -512.478 | -512.064 | `GET /connection/v2` | 200 |
| 157 | 05:53:28.730 | -512.461 | -511.985 | `POST /rec/v2` | 304 |
| 158 | 05:53:28.824 | -512.367 | -512.072 | `GET /store/boost` | 200 |
| 159 | 05:53:28.824 | -512.367 | -511.409 | `GET /config/v3` | 200 |
| 160 | 05:53:29.105 | -512.086 | -511.827 | `GET /likelimit` | 200 |
| 161 | 05:53:29.106 | -512.085 | -511.795 | `GET /like/v2` | 200 |
| 162 | 05:53:29.126 | -512.065 | -511.821 | `GET /boost` | 200 |
| 163 | 05:53:29.134 | -512.057 | -511.810 | `GET /profilestate/profile` | 200 |
| 164 | 05:53:29.213 | -511.978 | -511.625 | `GET /consent/user/blocking` | 200 |
| 165 | 05:53:29.372 | -511.819 | -511.535 | `POST /store/v6/product` | 200 |
| 166 | 05:53:29.382 | -511.809 | -511.567 | `POST /v1/personalized` | 200 |
| 167 | 05:53:29.387 | -511.804 | -511.559 | `GET /user/circle/progress` | 200 |
| 168 | 05:53:29.404 | -511.787 | -511.535 | `GET /content/v2` | 200 |
| 169 | 05:53:29.578 | -511.613 | -511.320 | `GET /user/v3` | 200 |
| 170 | 05:53:29.651 | -511.540 | -511.292 | `GET /notification/v1/settings/chats` | 200 |
| 171 | 05:53:29.669 | -511.522 | -511.272 | `GET /user/v3/relocationlimit` | 200 |
| 172 | 05:53:29.672 | -511.519 | -511.272 | `POST /metric/v2` | 202 |
| 173 | 05:53:29.672 | -511.519 | -511.277 | `GET /selfieverification` | 200 |
| 174 | 05:53:29.884 | -511.307 | -511.037 | `POST /offers/v2/eligible` | 200 |
| 175 | 05:53:29.885 | -511.306 | -511.068 | `GET /selfieverification/eligibility` | 200 |
| 176 | 05:53:29.921 | -511.270 | -511.015 | `GET /inappnotifications/v1/views` | 200 |
| 177 | 05:53:29.922 | -511.269 | -511.029 | `POST /metric/analytics/v1` | 202 |
| 178 | 05:53:30.198 | -510.993 | -510.756 | `GET /statement/warning` | 200 |
| 179 | 05:53:30.450 | -510.741 | -510.500 | `GET /statement/removedcontent` | 200 |
| 180 | 05:53:40.359 | -500.832 | -500.590 | `POST /metric/analytics/v1` | 202 |
| 181 | 05:53:51.190 | -490.001 | -489.757 | `POST /metric/analytics/v1` | 202 |
| 182 | 05:58:23.566 | -217.625 | -217.204 | `POST /metric/v2` | 202 |
| 183 | 05:58:24.922 | -216.269 | -215.963 | `POST /metric/analytics/v1` | 202 |
| 184 | 06:01:50.578 | -10.613 | -10.285 | `POST /rec/v2` | 304 |
| 185 | 06:01:50.613 | -10.578 | -10.242 | `GET /store/boost` | 200 |
| 186 | 06:01:50.613 | -10.578 | -10.119 | `POST /preference/v2/pool-health` | 200 |
| 187 | 06:01:50.613 | -10.578 | -10.255 | `GET /connection/v2` | 200 |
| 188 | 06:01:50.614 | -10.577 | -10.272 | `GET /boost` | 200 |
| 189 | 06:01:50.615 | -10.576 | -10.248 | `GET /user/export/status` | 200 |
| 190 | 06:01:50.911 | -10.280 | -9.926 | `GET /config/v3` | 200 |
| 191 | 06:01:50.924 | -10.267 | -9.926 | `GET /likelimit` | 200 |
| 192 | 06:01:50.944 | -10.247 | -9.875 | `GET /like/v2` | 200 |
| 193 | 06:01:50.950 | -10.241 | -9.926 | `POST /metric/v2` | 202 |
| 194 | 06:01:50.955 | -10.236 | -9.926 | `POST /metric/v2` | 202 |
| 195 | 06:01:51.079 | -10.112 | -9.785 | `GET /standouts/v3` | 200 |
| 196 | 06:01:51.275 | -9.916 | -9.592 | `POST /metric/analytics/v1` | 202 |
| 197 | 06:01:51.278 | -9.913 | -9.592 | `GET /user/circle/progress` | 200 |
| 198 | 06:01:51.279 | -9.912 | -9.592 | `POST /v1/personalized` | 200 |
| 199 | 06:01:51.279 | -9.912 | -9.592 | `GET /profilestate/profile` | 200 |
| 200 | 06:01:51.324 | -9.867 | -9.526 | `GET /consent/user/blocking` | 200 |
| 201 | 06:01:51.421 | -9.770 | -9.503 | `GET /user/v3/relocationlimit` | 200 |
| 202 | 06:01:51.610 | -9.581 | -9.270 | `POST /offers/v2/eligible` | 200 |
| 203 | 06:01:51.611 | -9.580 | -9.280 | `GET /selfieverification` | 200 |
| 204 | 06:01:51.611 | -9.580 | -9.303 | `GET /content/v2` | 200 |
| 205 | 06:01:51.625 | -9.566 | -9.299 | `GET /user/v3` | 200 |
| 206 | 06:01:51.671 | -9.520 | -9.242 | `GET /inappnotifications/v1/views` | 200 |
| 207 | 06:01:51.700 | -9.491 | -9.217 | `GET /selfieverification/eligibility` | 200 |
| 208 | 06:01:51.896 | -9.295 | -9.014 | `GET /notification/v1/settings/chats` | 200 |
| 209 | 06:01:51.900 | -9.291 | -8.997 | `POST /store/v6/product` | 200 |
| 210 | 06:01:51.963 | -9.228 | -8.879 | `GET /statement/warning` | 200 |
| 211 | 06:01:52.325 | -8.866 | -8.545 | `GET /statement/removedcontent` | 200 |
| 212 | 06:01:58.832 | -2.359 | -2.114 | `POST /metric/v2` | 202 |
| 213 | 06:01:58.832 | -2.359 | -2.071 | `POST /metric/analytics/v1` | 202 |
| 214 | 06:01:59.568 | -1.623 | -1.305 | `POST /metric/analytics/v1` | 202 |
| 215 | 06:02:01.191 | 0.000 | 0.393 | `GET /login/config` | 200 |
| 216 | 06:02:01.381 | 0.190 | 0.509 | `GET /auth/settings` | 200 |
| 217 | 06:02:01.393 | 0.202 | 0.530 | `GET /authz/permissions` | 200 |
| 218 | 06:02:01.394 | 0.203 | 0.531 | `GET /content/v2` | 200 |
| 219 | 06:02:01.394 | 0.203 | 0.530 | `GET /user/v3` | 200 |
| 220 | 06:02:01.591 | 0.400 | 0.763 | `GET /flag/hiddenword` | 200 |
| 221 | 06:02:01.593 | 0.402 | 0.664 | `GET /bpyk` | 200 |
| 222 | 06:02:01.759 | 0.568 | 0.892 | `GET /config/safetyarticles` | 200 |
| 223 | 06:02:01.770 | 0.579 | 0.892 | `GET /profilestate/profile` | 200 |
| 224 | 06:02:01.771 | 0.580 | 0.892 | `GET /offers/eligible` | 200 |
| 225 | 06:02:01.771 | 0.580 | 0.892 | `POST /offers/v2/eligible` | 200 |
| 226 | 06:02:01.865 | 0.674 | 0.942 | `GET /notification/v1/settings` | 200 |
| 227 | 06:02:01.964 | 0.773 | 1.051 | `GET /review/request` | 200 |
| 228 | 06:02:02.097 | 0.906 | 1.258 | `POST /store/v6/product` | 200 |
| 229 | 06:02:02.097 | 0.906 | 1.171 | `GET /notification/v1/settings/chats` | 200 |
| 230 | 06:02:02.097 | 0.906 | 1.417 | `GET /user/v3/relocationlimit` | 200 |
| 231 | 06:02:02.099 | 0.908 | 1.194 | `GET /consent/user/message` | 200 |
| 232 | 06:02:02.140 | 0.949 | 1.251 | `GET /consent/user/blocking` | 200 |
| 233 | 06:02:02.250 | 1.059 | 1.314 | `GET /flag/config` | 200 |
| 234 | 06:02:02.368 | 1.177 | 1.503 | `GET /selfieverification/eligibility` | 200 |
| 235 | 06:02:02.391 | 1.200 | 1.535 | `POST /consent/user/get` | 200 |
| 236 | 06:02:02.447 | 1.256 | 1.516 | `GET /report/config` | 200 |
| 237 | 06:02:02.455 | 1.264 | 1.585 | `GET /user/circle/progress` | 200 |
| 238 | 06:02:02.510 | 1.319 | 1.570 | `GET /content/v1/settings` | 200 |
| 239 | 06:02:02.616 | 1.425 | 1.676 | `GET /user/config` | 200 |
| 240 | 06:02:02.701 | 1.510 | 1.791 | `GET /selfieverification` | 200 |
| 241 | 06:02:02.717 | 1.526 | 1.799 | `POST /preference/v2/pool-health` | 200 |
| 242 | 06:02:02.735 | 1.544 | 1.942 | `GET /store/v2/account` | 200 |
| 243 | 06:02:02.769 | 1.578 | 1.942 | `POST /metric/v2` | 202 |
| 244 | 06:02:02.784 | 1.593 | 1.942 | `POST /v1/personalized` | 200 |
| 245 | 06:02:02.873 | 1.682 | 1.942 | `GET /statement/removedcontent` | 200 |
| 246 | 06:02:02.989 | 1.798 | 2.096 | `GET /flag/settings` | 200 |
| 247 | 06:02:02.995 | 1.804 | 2.093 | `GET /user/v3/chat_insights_opt_out` | 304 |
| 248 | 06:02:03.143 | 1.952 | 2.211 | `POST /metric/v2` | 202 |
| 249 | 06:02:03.145 | 1.954 | 2.217 | `GET /user/export/status` | 200 |
| 250 | 06:02:03.146 | 1.955 | 2.217 | `POST /metric/analytics/v1` | 202 |
| 251 | 06:02:03.148 | 1.957 | 2.308 | `GET /connection/v2` | 200 |
| 252 | 06:02:03.289 | 2.098 | 2.463 | `GET /boost` | 200 |
| 253 | 06:02:03.293 | 2.102 | 2.465 | `GET /like/v2` | 200 |
| 254 | 06:02:03.410 | 2.219 | 2.552 | `GET /store/boost` | 200 |
| 255 | 06:02:03.415 | 2.224 | 2.749 | `POST /prompts` | 200 |
| 256 | 06:02:03.416 | 2.225 | 2.608 | `GET /wemet/config` | 200 |
| 257 | 06:02:03.505 | 2.314 | 2.628 | `GET /wemet/surveystatus` | 200 |
| 258 | 06:02:03.662 | 2.471 | 2.749 | `GET /likelimit` | 200 |
| 259 | 06:02:03.664 | 2.473 | 2.753 | `GET /notification/v1/inbox` | 200 |
| 260 | 06:02:03.751 | 2.560 | 2.989 | `GET /inappnotifications/v1/views` | 200 |
| 261 | 06:02:03.810 | 2.619 | 2.988 | `GET /config/v3/preferences` | 200 |
| 262 | 06:02:03.825 | 2.634 | 2.888 | `GET /config/v3` | 200 |
| 263 | 06:02:03.950 | 2.759 | 3.008 | `GET /statement/warning` | 200 |
| 264 | 06:02:03.950 | 2.759 | 3.048 | `GET /preference/v2/selected` | 200 |
| 265 | 06:02:03.950 | 2.759 | 3.047 | `POST /notification/v1/settings` | 200 |
| 266 | 06:02:04.216 | 3.025 | 3.292 | `GET /statement/removedcontent` | 200 |
| 267 | 06:02:13.510 | 12.319 | 12.611 | `POST /metric/analytics/v1` | 202 |

The [schema inventory](captures/ios-restart-2026-11-06.schemas.json) records all
267 request timings, marks the 86 previously analyzed requests, and describes
the 56 operations in the continuation using field/type shapes without private values.
