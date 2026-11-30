# Core chat reconnect and lifecycle — 8 November 2026

Work began on 7 November; validation completed on 8 November. Native release
and artifact evidence remains scoped to the inspected 7 November snapshots.

This slice adds an **opt-in, caller-polled receive lifecycle** around the existing
native Subscribe RPC. It pauses for background/offline state, cancels pending
work, bounds reconnect bursts, reports resumed connections and stops on account
changes or refusals. No live Hinge requests were sent.

The [evidence ledger](captures/chat-lifecycle-2026-11-07.implementation.json)
records current APK/IPA byte/source checks and offline results. The
[previous chat slice](chat-messaging-core-2026-11-07.md) remains the snapshot for
the initial explicit transport. Its low-level API still does not reconnect.

## Caller-owned lifecycle

```rust,no_run
# async fn example(client: &mut hinge_rs::Client) -> Result<(), hinge_rs::errors::HingeError> {
use hinge_rs::chat::{ChatReceiver, ChatReceiveEvent};
let mut receiver = ChatReceiver::new(); // Suspended/offline; sends nothing.
let control = receiver.control();
control.update(true, true); // Caller reports foreground and network availability.

while let Some(event) = client.chat().next_event(&mut receiver).await? {
    match event {
        ChatReceiveEvent::Message(message) => { /* apply the original native event */ }
        ChatReceiveEvent::Connected { reconnected: true } => {
            // There may be a gap. Explicitly fetch needed visible history if desired.
        }
        _ => { /* show local connection/retry/suspended state */ }
    }
}
receiver.stop();
# Ok(())
# }
```

Keep a cloned control in the application's lifecycle/network handler. Its
`update(foreground, online)` interrupts pending setup, reads and backoff. Identical
updates do nothing. `network_changed()` represents an actual route change while
still online, such as Wi-Fi to cellular; do not call it for unchanged reachability
observations. `stop()` is terminal for that receiver. Stop/drop before discarding
the receive loop; constructing a new receiver is an explicit new lifecycle.

The receive future drives the state machine. There is no spawned worker, event
queue, polling timer or OS lifecycle detector. Signals take effect when the driver
is polled, including immediately interrupting a pending call. When no receive
future is being polled, `receiver.stop()` or dropping the receiver cancels locally
at once; a control signal is processed on the next poll.

| State/action | Network behavior |
| --- | --- |
| New receiver / background / offline | Zero requests; waits for caller signals. |
| Active foreground and online | Opens one Subscribe: one empty protobuf request, then request half-close. |
| Received message or local lifecycle event | No additional application request. |
| Transient disconnect / clean stream completion | Reports a scheduled retry; the next poll waits until the stored backoff deadline. |
| Retry burst exhausted | No further requests or timer retries; waits for a genuine activation/route-change signal or stop. |
| Background/offline during setup/read/backoff | Cancels that work; opens nothing until active again. |
| Resumed connection | Reports `Connected { reconnected: true }`; no automatic history fetch, receipt or replay. |
| Stop/drop / stale context / terminal refusal | Cancels receive work; no reconnect or outgoing mutation. |

Lifecycle revisions preserve coalesced transitions. A background/foreground pair
or several route-change signals arriving before the next poll still cancels the
old stream and opens at most one replacement. Lifecycle/account cancellation wins
over a buffered message in the same poll. Repeated unchanged active signals do
not refill an exhausted budget or produce requests.

## Bounded receive policy and outcomes

The selected Rust policy permits **three failed attempts per burst**, with
**one- then two-second backoff**. At least three seconds connected resets the
failure burst before the next disconnect. Merely receiving a message does not
reset it. Foreground/online reactivation or an explicit actual route change
starts a new burst. These are conservative Rust choices informed by native
implementations, not a claim that iOS and Android share one retry policy.

Only gRPC DEADLINE_EXCEEDED/UNAVAILABLE, classified transport failures carried
as UNKNOWN, and clean EOF reopen the receive stream. Clean EOF reports no
fabricated error. Authentication/permission/resource refusals, opaque server
UNKNOWN, invalid arguments, malformed protobuf/framing, unsupported behavior,
and changed request context are terminal. Error details/metadata remain available.

With this crate's Tonic feature set, a TCP loss can surface as UNKNOWN. Classification
uses typed connection I/O causes and HTTP/2 REFUSED_STREAM, including `h2::Error`'s
I/O accessor; error-message wording never authorizes a retry. Invalid-data
failures and HTTP/2 cancellation/rate-pressure/protocol errors do not receive
that connection-failure classification.

Non-200 HTTP responses stop independently of gRPC fallback mapping. Otherwise
HTTP 429/503 could become UNAVAILABLE and enter a receive retry. `GrpcDiagnostics`
now retains literal `http_status` and the response headers for these refusals.
Tests cover HTTP 401/403/429/433/503 without a second request. This literal status
is transport evidence, not an account-ban diagnosis. Valid HTTP-200 gRPC error
details remain unchanged. HTTP error bodies are not interpreted as protobuf.

Dropping a pending read/backoff future preserves its stream/deadline. Dropping
setup closes that in-flight attempt; a later poll accounts for the interruption
and backs off before another request, rather than resetting the budget. A local
setup interruption is labelled locally, not represented as a server gRPC status.

Outgoing text, replies, reactions, receipts and typing still send exactly one
explicit RPC each. Reconnecting never retries them, creates a conversation,
replays a draft, rotates a deduplication ID or authenticates another session.

## Account and session boundaries

Each receiver binds to the exact chat origin, identity/token, device/install IDs,
native metadata and account-session nonce. Changed public configuration is checked
before another event or reconnect. Successful login/session replacement invalidates
the old receive session through a shared watch signal, waking pending setup,
receive or backoff even on an unchanged clone. Restoring identical saved values
still invalidates the previous receive session.

The low-level Subscribe/next_message API now observes that invalidation too.
Old clones cannot open a new receive stream after their shared receive session
was invalidated; use the current restored/logged-in client. This cancels local
receive work, not server tokens or unrelated explicit operations on another
credential-owning client. Terminal receivers cannot silently adopt new credentials.

## Native observations and deliberate limits

| Evidence | Observation | Selected Rust behavior |
| --- | --- | --- |
| Android 10.12.0 `co/hinge/chatstreaming/a.java`, `f23` | Five failed attempts; at least 3s connected resets accounting; exhaustion waits for foreground/network trigger. | Smaller three-failure burst with the same healthy-duration threshold and explicit triggers. |
| Android `f23`, `f97`, `x61`, `w61` | Nominal exponential 1s base, 30s cap, with approximately 90–100% downward jitter before capping. Earlier reports recorded nominal delay without this jitter detail. | Fixed, slower 1s/2s deadlines for a small bounded burst; Android jitter/compression/header behavior is not imposed on the iOS wire profile. |
| iOS 10.11.0 observer constructor | Initializes retryAttempts=0, isRetryScheduled=false and maxRetryAttempts=3. | Supports bounded attempts and a single pending reconnect; three total failed attempts is intentionally conservative. |
| iOS bound observer retry path | Checks scheduled flag/counter, admits a counter at most 2, forms `0.2 * 2^counter` seconds and dispatches one delayed callback on the main queue. | Does not reproduce native queue scheduling or its full completion-status mapping; uses the explicit Rust policy above. |
| iOS wrapper/observer reflection | Lifecycle repository, player repository, retry state, network monitor and separate unary retry policy are retained. | Caller signals gate receive only; no inferred unary-send retries, health/presence subscriptions or OS callbacks. |
| Captured iOS 23-RPC session | Four unary methods, including text/reply, reaction, receipts and typing; **zero Subscribe/reconnect transactions**. | Existing unary wire behavior remains capture-backed. New lifecycle behavior is static-backed and tested offline. |

The current artifacts are Android **10.12.0 / 168201331** and iOS
**10.11.0 / 11694**. The readable IPA is a modified cryptid=0 dump with an invalid
signature; source/binary checks do not authenticate an untouched official package.
Selected class/conformance/witness bindings and code/literal ranges are retained
in the ledger. Full native callback ordering, every completion-status decision,
rollout, foreground grace periods and server acceptance remain unobserved.

Subscribe has no recovered replay-cursor fields. Reconnection can lose messages;
it cannot establish recipient delivery or an exactly-once receive guarantee.
Every native event is emitted in order, including repeated IDs and changed content;
naive ID deduplication could discard updates. The application may explicitly read
one needed conversation's history after a resumed event. History boundary/tie and
expiry semantics remain qualified; no all-conversation backfill or cursor is invented.

Silent blackholed connections still depend on caller network signals or transport
failure detection. No speculative idle deadline, ping heartbeat or health call is
added. Presence, Realtime, media sending and Unmatch remain separate work.

## Offline validation

Passed **146 crate tests, one example test and 16 generator tests**, Clippy with
warnings denied, Rustdoc, formatting and package checks. Archive/source checks
cover 1,932 current Android references across 1,318 source files. This slice
rechecks 11 Android source references, seven iOS descriptors (47 fields/cases)
and ten bound code/metadata ranges. All five prior implementation ledgers and
16 native catalogues remain unchanged. `h2` moves from dev-only to runtime for
typed failure inspection; package versions are unchanged.

Review cleanup removed 292 net Rust lines: duplicate lifecycle state/error handling,
an overlapping streaming fixture and a redundant caller-orchestration test. The
idle-deadline check now uses virtual time; independent wire/failure regressions remain.

Loopback HTTP/2 tests cover foreground/offline/stop, coalesced transitions, buffered
message cancellation, connection reuse, real TCP loss/reconnect, caller-selected
history recovery, exact Subscribe metadata/framing, backoff timing, exhaustion,
healthy-duration reset, cancelled setup, session save/load across clones, terminal
gRPC/HTTP refusals and corrupt frames. Backoff is checked with a virtual clock;
no production retry or message is used as a test.

The original 23 native exchanges are rechecked against the current models.
Package/native-source validation preserves earlier ledgers and excludes private
captures, credentials and archives. The operation inventory remains **43**; no
new server endpoint, authentication, heartbeat or automatic history call is added.
