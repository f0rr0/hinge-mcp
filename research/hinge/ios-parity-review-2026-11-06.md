# Second iOS capture parity review — 6 November 2026

**What this change does:** Rechecks the original HAR against request builders,
transport, response models, schemas, caches, and callers. Fixes confirmed
differences without turning app startup into a required sequence.

Source SHA-256:
`9682b2ce6da0e581a0c3fa70d5c11f0088abae2f617e1c878305f506b115ad29`.
See the [original timeline](ios-capture-2026-11-06.md) and
[per-entry audit results](captures/ios-2026-11-06.parity.json).

## Confirmed findings, now fixed

| # | Problem and concrete consequence | Fix |
| ---: | --- | --- |
| 1 | Successful parsing discarded login `migratedUser`/`returningUser`, self `matchNote`, public `screenshotProtected`/`circleMember`, and a **non-empty** endorsement list. Callers could not inspect those values. | Preserve the flags and note, and retain endorsement elements as opaque JSON. The previously sampled first two public records did not cover the endorsement variant; the new fixture does. |
| 2 | Public `didjustJoin` was accepted but reserialized as `didJustJoin`. | Serialize the captured spelling on public profiles while accepting the older spelling. |
| 3 | OpenAPI described numeric response enums as string labels. A generated client could reject real responses. | Generate numeric wire enum components with their label mapping. Rust DTO display-string serialization remains compatible with existing callers. |
| 4 | Fetching self and preferences before prompts still caused duplicate preparation reads. A later read containing changed preferences could leave an old catalog cached. | Reuse successful raw context reads and invalidate the catalog when either input changes. Profile/preferences mutations invalidate the corresponding input, including raw JSON mutations. Account/header changes cannot reuse another context. Transient request IDs and response-cookie renewals are excluded from cache authorization context. |
| 5 | Empty POSTs omitted `Content-Length: 0`, unlike native telemetry-auth, pool-health, and attestation-challenge requests. | Add zero length to empty POSTs; retain body-free GET behavior. |
| 6 | Native JSON escapes `/`; Rust's default did not. Nine captured bodies had different encoded lengths. | Match solidus escaping in the shared Hinge sender without changing JSON values. All 87 encoded request lengths now match in the transport audit. |
| 7 | Every source request has a cookie, but no supported configuration path existed. | Add explicit secret cookie configuration, bound to its origin. It is redacted, excluded from session persistence, cleared on session load, and excluded from Sendbird headers. No hardcoded value or automatic acquisition/renewal. |
| 8 | JSON-only APIs discarded status/headers and normalized empty bodies to null. The checksum and duplicate headers were unavailable. | Add `raw().hinge_response()` for the full reqwest response. `last_response_metadata()` exposes status and all headers after typed network calls without another request. Debug output omits header values. Other origins do not replace Hinge diagnostics; session loads clear them. |
| 9 | Four older Hinge send paths bypassed the shared sender, allowing inconsistent cookie/header/encoding behavior. | Route chat authentication, answer updates, content deletion, and text review through the shared transport. Media and Sendbird remain separate. |
| 10 | Text review could run before invalid photo coordinates failed locally; a review response missing its ID was accepted. | Serialize/validate the rating first. A missing review ID stops before the rating write. These are local correctness checks; the capture contains no commented like. |
| 11 | A cached recommendation could supply pairing/token context when the caller explicitly chose another origin for the same person. | Apply recommendation context only to the same origin. This fixes local source selection; the capture does not verify an outgoing standout like. |

The expected use is one interactive account client with explicit operations.
This review is not a bulk-automation or load benchmark.

## What was verified

**All 87 entries, across 64 method/path combinations:** each was transported
through a no-proxy loopback fixture supplying the original status, every original
response header, and original decoded body. Chunked responses were framed as
chunked responses. All statuses, headers, and decoded body bytes survived.
Outgoing methods, paths, query strings, JSON values, static headers,
authorization presence, and content lengths were checked. Each exchange sent
exactly one request. Credential/device/session values were substituted in this
transport audit; the cookie was explicitly configured for loopback only.
No request went to Hinge.

The raw path does not construct conditional requests. Its missing
`If-None-Match` at entry 85 is recorded rather than hidden. A **separate typed
trace** exercises original entries **1, 2, 4, 5, 8, 15, 16, 18, 65, 66, 80, 85**:
login, permissions, self/preferences, prompts, recs, public data, the paired like,
and 304 revalidation. Every request header except loopback Host matched the
source. Request JSON matched, allowing a new rating UUID and current creation
timestamp. Revalidation used the original validator and did not restore the
liked subject. Exactly 12 requests were sent, with no duplicate preparation
reads or unrelated startup calls.

**All 29 responses covered by typed APIs:** deserialized and audited recursively
for missing fields, changed types/values, and changed array lengths. No observed
non-null data is silently lost after the fixes. Remaining differences are
documented DTO normalization: numeric enums serialize as display labels, and
`/likelimit` `*Left` counters become shared counter names. Optional missing/null
fields can also normalize to defaults or absence. Use the complete response API
when original JSON presence, names, types, and empty-body distinction are needed.

Permanent fixtures use fabricated people, IDs, credentials, profile values,
and URLs. Private probes and before/after snapshots are kept in ignored,
owner-only recovery storage. Reports and public fixtures contain no original
personal values or credentials.

## Follow-up cookie evidence: 05:41:52 HAR

Source: `prod-api.hingeaws.net_11-06-2026-05-41-52.har`, **86 entries**,
SHA-256 `595f22eb7209f6cdf4ad6f77e8cdf27288691fad97be3f37570048645cc00ba5`.
This follow-up check covers cookie headers and their reuse; it does not extend
the complete protocol-parity audit to the rest of this new capture.

- Entry **1**, `GET /login/config`, starts at **05:40:56.155 IST** on
  6 November 2026 (`2026-11-06T00:10:56.155Z`) and sends **no Cookie header**.
- Its HTTP **200** response contains `Set-Cookie` for **`__cf_bm`** with
  `Domain=hingeaws.net`, `Path=/`, `HttpOnly`, `Secure`, and `SameSite=None`.
- The response's `Date` is **05:40:56 IST** and the cookie's `Expires` is
  **06:10:56 IST** (`Fri, 06 Nov 2026 00:40:56 GMT`): an observed expiry of
  **1,800 seconds / 30 minutes** relative to that response Date.
- Every subsequent request, entries **2–86**, sends the **exact issued cookie
  value**. All **85** comparisons match, with no missing or different value.
- Entry 1 is the **only** response containing `Set-Cookie`. Renewal, replacement,
  deletion, and behavior after expiry are therefore still unobserved.

The earlier `04:14:14` HAR differs: its first request already carries a cookie,
and none of its 87 responses contains `Set-Cookie`. Statements that issuance was
not captured apply to that earlier file, not to this follow-up.

**Evidence status:** initial server issuance and subsequent reuse are now
confirmed. The 30-minute expiry is an observation from this response, not a
universal refresh policy. The cookie value is omitted from all documentation.

**Updated implementation status (2026-11-07):** the client now ingests server
`Set-Cookie` automatically and applies domain/path/Secure/expiry rules. Saved
sessions persist unexpired persistent cookies with their original attributes
and absolute expiry. Issuance, renewal and deletion auto-save to the configured
session path without extra API requests. Session replacement validates and
replaces credentials and cookies together. The earlier explicit-cookie API was
replaced; the findings table above records the prior review state.
The [continued restart capture](ios-restart-capture-2026-11-06.md) also observes
renewal on an ordinary response. No live Hinge requests were made for adoption.

## Proxyman app inspection: missing native chat traffic

On 6 November 2026, the user reported successfully sending messages even though
neither `/message/authenticate` nor Sendbird appeared in Proxyman. Inspection of
the running macOS app confirmed the following:

- The initial selection was the **pinned `prod-api.hingeaws.net` domain**, not
  all traffic from the iPhone. Both supplied HARs likewise contain only that
  domain: 87 entries in the first and 86 in the second.
- Selecting the iPhone device and searching across its captured domains found
  **no Sendbird URL** and **no `/message/` URL**. The WebSocket-only view was
  also empty with the text search cleared.
- A broader **All / Contains / `sendbird`** search, including captured bodies,
  found only three `POST /consent/user/get` exchanges: flow **688** at
  **04:20:31.159 IST**, **4122** at **05:41:16.783 IST**, and **4170** at
  **05:41:19.564 IST**. These are consent responses, not chat transport.
- SSL Proxying was enabled. Its Include List contained only the Hinge API
  domain and one `api-<application-id>.sendbird.com` host. It had **no Sendbird
  WebSocket host or wildcard**; the Exclude List was empty. The Bypass Proxy
  list contained no Hinge or Sendbird rule.
- Recording remained active. Temporary display searches were cleared and the
  pinned Hinge domain view restored. No interception rules, proxy settings,
  account state, or messages were changed.

**Capture limitation:** [Proxyman's iOS WebSocket documentation](https://proxyman.com/docs/advanced-features/websocket#3-capture-wswss-from-ios)
states that native `URLSessionWebSocketTask` connections can ignore the system
HTTP proxy and connect directly. Its documented workarounds require explicit
SOCKS configuration in the app or integrating Atlantis. A missing SSL rule is
therefore not, by itself, a sufficient explanation or fix for missing rows.
[Sendbird's own announcement](https://community.sendbird.com/t/sendbird-chat-stability-improvements-for-ios-15-users/3928)
documents native iOS WebSocket use in its SDK from v3.0.226 onward.

**Initial interpretation, superseded by the WireGuard evidence below:** a native WebSocket bypassing the Wi-Fi HTTP proxy is a
plausible explanation for working messages with no captured Sendbird host.
This inspection does **not** establish Hinge's current SDK version, actual
socket destination, authentication exchange, or message frames. Absence of
`POST /message/authenticate` also does not distinguish cached authentication
from a changed native authentication flow. Neither possibility is confirmed.
The existing Rust chat flow remains unvalidated against the current native app;
do not treat its authentication endpoint as a mandatory native request or
replace its transport based on these absences. Repeating the same HTTP-proxy
HAR export alone cannot resolve the WebSocket capture limitation.

## WireGuard follow-up: native chat uses gRPC in this session

After the user connected the iPhone's WireGuard tunnel and reported sending a
message, mitmweb captured and decrypted native chat requests to
**`https://chat.hingeprod.net:50051/chat.v1.ChatService/…`**. This is positive
evidence of the transport used by this session, replacing the earlier
Sendbird/WebSocket hypothesis.

The inspected private snapshot, `inspection-2026-11-06.mitm`, contains **196
complete flows**: **80 DNS** and **116 HTTP**. Its SHA-256 is
`f232049f9e4a1d1711999ded00ae215113b71ec3707b885aed1f12941760b56b`.
The live capture continues separately. See the
[expanded sanitized RPC evidence](captures/ios-2026-11-06.chat-grpc.json).

| Native RPC | Count | Request starts on 6 November, IST |
| --- | ---: | --- |
| `ListConversations` | 1 | 06:07:20.983 |
| `ListMessages` | 2 | 06:07:23.606, 06:07:23.648 |
| `SendMessage` | 5 | 06:07:24.085, 06:07:25.562, 06:07:26.350, 06:07:49.800, 06:07:49.801 |
| `CreateConversation` | 1 | 06:07:49.152 |

All nine use **HTTP/2.0**, `Content-Type: application/grpc`, and
`User-Agent: grpc-swift-nio/1.27.0`. Their app headers identify **10.11.0,
build 11694**. Every response has **HTTP 200** and trailer **`grpc-status: 0`**;
none has a flow error. The success conclusion checks the gRPC trailer rather
than relying on HTTP status alone. `SendMessage` counts RPC calls; the protobuf
message types have not yet been mapped to user-visible text messages.

Request metadata includes `authorization` (Bearer), `user_id`, `te`,
`grpc-timeout`, `x-app-version`, `x-build-number`, `x-device-id`,
`x-device-platform`, `x-install-id`, and `x-os-version`. Credential, identifier,
and message values are omitted. The binary request/response bodies remain in
owner-only local storage for further offline schema analysis.

The snapshot contains **zero Sendbird HTTP flows**, **zero WebSocket flows**,
and **no `/message/authenticate` exchange**. Independent live UI searches for
`~d sendbird` and `~websocket` also returned empty flow tables. DNS resolution
for `presence.hingeprod.net` is captured, but this snapshot does not establish
its application protocol. Successful decryption of these chat RPCs confirms
that the tunnel and certificate setup work for the observed chat host.

**Implementation implication:** the Rust Sendbird/WebSocket chat implementation
does not match this session's native transport. Current parity requires work on
Hinge's HTTP/2 gRPC service, protobuf contracts, metadata, and status trailers.
No chat implementation was changed or replayed during this inspection, and no
message was sent by the agent. This evidence does not establish that every
account/app version uses this route, the backend's internal providers, or the
protocol for receiving live updates. The subsequent user-authorized replacement and offline validation are recorded
in the [native chat implementation review](native-chat-2026-11-06.md).

## Parity boundaries

At the earlier REST parity checkpoint, **87 permanent Rust tests** and **11 generator tests** passed. The
two private original-capture probes also pass separately. Clippy runs with
warnings denied; formatting and whitespace checks pass. No live Hinge requests
are part of any of these checks.

| Aspect | Result |
| --- | --- |
| Observed HTTP/JSON contracts and source-token dependencies | Verified offline as described above. |
| Timestamps and overlaps | Retained in the original timeline. No artificial browsing delays or mandatory startup sequence are imposed. |
| JSON key order | Not a dependency: even the two native rec bodies use different key orders. Values and encoded lengths are checked. |
| Typed response serialization | Normalized; use the raw response for the original representation. |
| Cookie transport | Explicit configuration is supported. The follow-up HAR confirms server issuance and reuse; automatic `Set-Cookie` ingestion/storage/expiry remain unimplemented, and renewal is unobserved. |
| Fresh App Attest proofs | Unimplemented. Captured samples do not provide fresh device-key proofs. |
| Native TLS/CFNetwork, connection reuse, and device behavior | Not reproduced or certified by an HTTP HAR and loopback checks. |
| UI analytics/lifecycle telemetry | No UI or telemetry sender is implemented; API calls do not manufacture events. |
| Captured operations without typed methods | Raw transport carries their JSON and retains complete responses. Their UI behavior, eligibility rules, and side effects are not newly implemented. |
| Native chat | The WireGuard follow-up confirms HTTP/2 gRPC calls for this session. The user-authorized gRPC replacement passes offline byte/field and HTTP/2 checks; see the native chat review. Unmatch and receive subscriptions remain unverified. |
| Other uncaptured writes, bans, and future server acceptance | Not established by these captures. |

**Verdict:** Confirmed HTTP/JSON compatibility fixes pass offline verification.
Literal native-app parity is not certified. The HAR cannot establish fresh
attestation, native transport identity, future eligibility, or unbanning.
