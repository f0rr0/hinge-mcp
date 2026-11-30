# Live read-only Rust check — 8 November 2026

The captured native session was accepted for the tested REST and unary chat reads.
The test fetched self profile/preferences, one discovery page with **20 subjects**,
one selected public profile/content pair, **13 conversations**, and one history
page with **6 messages**, including **2 peer messages**. Self and selected-profile
identities matched their expected IDs; personal values and message text stay private.

No Like, message, profile/preference edit, read receipt, typing, presence, health,
login, refresh or purchase call was sent. There were no automatic retries. Cookies
and session restoration used memory; token/device/install/header context came from
the native capture. The opaque token's expiry was unknown; conservative epoch
expiry metadata did not alter the token or start an authentication flow.

## Live operations

The initial reads ran at approximately **03:17 IST on 8 November**. Public profile
and discovery POSTs are read operations. Each was called once.

| Operation | Result | Elapsed |
| --- | --- | --- |
| `GET /user/v3` | 200 | 426 ms |
| `GET /preference/v2/selected` | 200 | 253 ms |
| `POST /rec/v2 (read)` | 200 | 384 ms |
| `POST /user/v3/public (one selected profile)` | 200 | 267 ms |
| `POST /content/v2/public (same selected profile)` | 200 | 280 ms |
| `gRPC ListConversations` | gRPC 0 | 1434 ms |
| `gRPC ListMessages (one conversation, no read receipt)` | gRPC 0 | 595 ms |
| `gRPC Subscribe (open)` | Local setup deadline (fixed) | 3003 ms |

## Receive setup correction

The first Subscribe attempt hit the SDK's local three-second setup deadline.
Native stream evidence independently shows successful response-header delays of
21–41 seconds and **315.405 seconds**. The deadline therefore classified valid
quiet setup as failure. It has been removed from Subscribe; unary calls retain
their deadlines, TCP connection failures remain handled, and cancellation/account
invalidation/receiver lifecycle controls still interrupt pending setup. There is
no new background task, retry loop, presence request or send.

In the native 315.405-second example, the first event was a read receipt whose
creation timestamp precedes the response headers by only **0.739 seconds**. A
41.439-second example begins with a typing event created **0.157 seconds** before
headers. These cases support quiet setup waiting for an event. Other first events
are older read-receipt state and must not be interpreted as fresh message delivery.
The initial Rust probe retained aggregate counts rather than per-event receipt/
creation timestamps, so it cannot establish exact Rust message-delivery latency.

The existing cancellation/budget regression now advances six minutes before
headers and proves that setup remains pending without another RPC. Full offline
library/example and generator checks pass, as does Clippy with warnings denied.

## Passive receive outcome

The receive-only retry ended as `cancelled_after_observation_window` after **360.0 seconds**. Headers arrived after 289.897264125 seconds. It decoded 14 event records, including 0 distinct peer text messages. See the structured record for event kinds and the distinction between queued events and text created during the probe.

The user confirmed that no new incoming peer message arrived in the native app
during the check. There was therefore no new peer-text arrival against which to
measure Rust delivery latency.

The native app's foreground/presence state was not controlled. This check does not
establish complete standalone background delivery, device-proof equivalence,
recipient visibility, or permission for untested writes. The native bearer stays
private and unchanged. The [structured validation record](captures/live-readonly-2026-11-08.validation.json)
retains timestamps, counts, statuses, observation state and the harness hash.
The earlier [offline corpus audit](capture-parity-2026-11-08.md) remains scoped to
its frozen inputs and offline verification.
