# Core workflow tools — 8 November 2026

The original Rust MCP was an independent stdio application using the official
Rust MCP SDK. This report records its 19 workflow tools. This worktree ships the
[TypeScript MCP](../../apps/hinge-mcp-ts/README.md).

## Implemented behavior

| Flow | Requests and state |
| --- | --- |
| Own profile | `get_self_profile`: authenticated `GET /user/v3`, then `GET /content/v2`; existing typed profile/content responses, no caller-supplied profile ID, media downloads or chat activity. Stop on failure without retrying. |
| Filters and discovery | One sparse preference PATCH, then at most one feed read per browse plus batched public vitals/content. Reuse native freshness, rating tokens and selected content internally. No automatic rejection to obtain another page. |
| Likes and rejections | One selected rating. Comment review precedes a commented Like; warnings require editing. Preserve selected photo/video/prompt metadata. |
| Incoming Likes | Fetch the visible queue and profiles, accept without comment, then create/reuse a conversation separately. A failed chat creation never triggers another acceptance. No opening text is implicit. |
| Inbox | All conversation pages and current matches; hidden, waiting on me and waiting on them. Archive new matched profiles and paginate history once, then backfill changed conversations to the previous completed anchor. |
| Open a chat | `open_conversation` starts bounded foreground presence/receiving, fetches the latest page and sends one read receipt through the newest displayed message. No text or typing is implicit. Inbox/history inspection stays read-only. |
| Hide/unhide | One native PUT with `subjectId`; a match need not already have a chat ID. Neither action removes cached history. |
| Messaging | Explicit foreground presence/receiving; typing only during actual composition; one text/reply or reaction. Stop typing after sending. No artificial delays or automatic write retry. |
| Removed matches | Retain fetched profile/content and chats in an account-bound local archive. Mark disappearance only after a complete successful inbox sync; subsequent history reads for these matches stay local. |

Each logical text send is journaled before any presence/send request. Reusing its
`request_id` returns the stored outcome without another RPC, even after an
uncertain result. A confirmed send acknowledgment is reported as `accepted`,
with recipient delivery still unknown. Cache-save errors after acknowledgment
preserve that outcome. Native UUID deduplication IDs are generated internally.

Incoming events do not advance the completed history anchor: after a receive gap,
inbox sync still fetches intervening messages. Typing and receipts are transient,
and are not saved as conversation history. Read tools send no account writes,
receipts, typing or presence.

## Native evidence checked

The [implementation record](captures/tools-core-2026-11-08.implementation.json)
pins the source files, private input/output identities and native references.
The existing APK/IPA release identities and earlier capture reports are unchanged.

* Android 10.12.0: `fih` declares PUT `/connection/hide` and
  `/connection/unhide`; `HideRequestJsonAdapter` serializes `subjectId` only.
  The current iOS endpoint catalogue also retains UnhideConnectionEndpoint.
  Two successful native hide requests are captured. Unhide is supported by
  static evidence and loopback verification, not a retained live unhide capture.
* Own-profile reads reuse the existing SDK operations. The
  [Android HTTP inventory](android-http-api-2026-11-06.md) declares `hyk.g`
  (`GET /user/v3`) and `jbh.q` (`GET /content/v2`); the
  [iOS inventory](ipa-http-api-2026-11-07.md) records two native calls to each.
  The tool returns both typed SDK responses, without guessing public-profile
  authorization or adding unrelated startup requests.
* Android's `hnb`/`orb` enums and `t45` turn classifier establish hidden first,
  the normal last-sender rule, and the initial Like-comment cases. Native pending
  sends are not invented after an uncertain Rust send. An unknown sender remains
  `unknown` rather than being assigned a turn.
* The retained iOS 10.11.0 capture contains 20 presence Connect calls:
  **124 request and 123 response frames**. All identities match request metadata.
  The 107 within-stream request intervals range from 25,001 to 26,625 ms
  (median 25,291 ms). Requests carry user ID/timestamp; acknowledgments carry
  message ID/user ID/timestamp. Header names match chat, without cookies or
  `grpc-timeout`. This observation is scoped to the captured iOS release.

The SDK adds typed, bidirectional presence using the shared checked HTTP/2
transport. The application sends a heartbeat every 25 seconds during an explicit
renewable 1–300-second foreground lease. The first acknowledgment is required
before sending text. A 10-second setup timeout and a 45-second acknowledgment
cutoff are local policies, rather than claims about native server requirements.
Drop, lease expiry and account/context invalidation close the streams.

## Offline verification and source review

The extended private probe checked **1,644 model/wire cases**, including the 247
presence frames, with no decode failures. Independent protobuf decoding checked
999 frames without unknown fields; **912 Rust semantic roundtrips** have no
differences. `RecsV2Params` omits `playerId` as caller input; the sender injects
the authenticated account's ID into the actual recommendation request. The four
native Like-limit `*Left` counters survive through aliases into Rust fields.
The generic field-name comparison reports those renamed input paths as absent;
that is normalization, not lost counts. These are not full API parity claims.
No private payload, account identifier or credential is included here.

The 16 application tests cover real stdio initialization/tool discovery,
sparse-filter validation, exact workflow request counts, rating review, partial
acceptance, three inbox groups, history pagination/backfill, cached removals,
presence/lease expiry, typing/reply/reaction frames, incoming caching and durable
send outcomes. Archive isolation, exclusive locking, Unix permissions and corrupt
file preservation are checked too. The own-profile regression checks the two
ordered GETs, photos/answers and profile fields, no gRPC/activity/media requests,
and immediate stopping after a refused profile read. The SDK suite has 153 library
tests plus its login-example test; the documentation generator has 16 tests.

## Conversation review and read cutoffs — 9 November update

Rechecked the original iOS snapshot against its pinned SHA-256. All six read
receipts use `SendMessage` fields 1/2/8; the receipt carries reader identity,
`read_until_timestamp` and `message_id`. All six have empty protobuf responses
with successful gRPC status. Four reference the newest message in a ten-message
captured history, using that message's exact creation timestamp. Two reference
the outgoing text's local dedup UUID; their cutoffs precede server acknowledgment
timestamps by 984 and 303 ms. The new workflow uses confirmed history anchors;
it does not synthesize optimistic outgoing messages.

One receipt expresses the read cutoff for the displayed conversation, rather
than one receipt per unread message. The tool uses only messages returned by its
latest history page. A newer Subscribe event is not marked merely because it is
cached. Timestamp-tie boundary behavior is not established by this trace; native
page order is retained for selecting an anchor when timestamps tie. Android's
inspected caller uses current time without a message ID; that separate platform
behavior is not applied to the captured iOS session.

The regression checks one receipt for multiple messages, its exact ID/timestamp
and envelope, no text/typing or REST calls, empty chats, and stopping after a
history refusal. Presence and actual composition typing use the existing lease
and cleanup controls. The skill records this user's paced multi-person workflow;
its default minute between people is a local preference, not a Hinge requirement.

## Audit corrections

The subsequent audit exposed six gaps despite the original passing tests. The
current implementation addresses them with three focused integration regressions:

* Local `get_activity` exposes asynchronous terminal failures. Renewals and chat
  writes cannot silently replace failed activity; deactivation preserves the
  previous error and performs no cleanup RPC after a terminal failure. Explicit
  resumption is appropriate only after the cause is resolved.
* A pending Like profile is persisted before acceptance. Uncertain outcomes
  survive filesystem reload, remain separate from confirmed matches and cannot
  authorize chat creation. Confirmation promotes the saved snapshot without an
  extra profile fetch. A failed pre-write save sends no acceptance request.
* Positive match/profile/conversation observations are saved before history.
  A history refusal returns current groups with `complete=false` and its error,
  stops further history requests, and commits no absence/removal transitions.
  A subsequent complete sync reuses saved profiles and can commit removals.
* `get_profile` returns `match_last_seen_at`, which dates the match observation;
  the misleading `cached_at` name has been removed.
* The MCP manifest declares its license and the SDK dependency version. The
  dependency-policy CI matrix checks both manifests with locked resolution, using
  the action's documented [manifest-path input](https://github.com/EmbarkStudios/cargo-deny-action/blob/v2/action.yml).
* The projection explanation above corrects the earlier interpretation of
  recommendation identity injection and Like-limit aliases. Original private
  corpus/probe output identities and native evidence remain unchanged.

The integrity record retains the pre-fix files' hashes. Active hashes advance
after reviewing these changes and rerunning the relevant offline checks.

Before advancing active integrity hashes, reviewed the new application and the
SDK presence/shared-transport changes, the depleted-feed fix, manifests and lock
graphs. Removing only the new direct `tokio-stream` declaration reconstructs the
exact previous `Cargo.toml`, root lockfile and generator lockfile hashes; no
dependency version changed in those files. The feed fix only clears local
freshness after removing the last profile;
the next explicit browse makes one conditional read with the retained ETag.
Server freshness after that response is honored. All four generated API artifacts
remain byte-identical. The SDK package contains 77 files and excludes the MCP app
and capture/research tools. Formatting, Clippy, Rustdoc, workflow lint, both Rust
suites, generator tests and full supplied-native-archive validation pass.

Previous active hash maps are retained under `pre_tools_core_2026_11_08_*`.
Historical implementation before/after hashes and native archive/source identities
are preserved. The recorded five facade gRPC operations remain the historical
OpenAPI registry inventory; the new low-level bidirectional presence API is
documented here separately.

## Boundaries

No live account request or write was made for this implementation. Cached removal
cannot establish who unmatched or distinguish unmatch from deletion/moderation.
Only previously fetched/received data is recoverable; media is saved as URLs and
metadata, and those URLs can expire. The archive is private local plaintext.
The first complete inbox sync can require many history pages.

The server supplies schemas, structured results, write annotations and explicit
tool errors through the [official Rust SDK](https://github.com/modelcontextprotocol/rust-sdk).
[MCPB's binary-server manifest](https://github.com/modelcontextprotocol/mcpb/blob/main/MANIFEST.md)
can package this executable later. Bundle construction, signing and platform
binaries are deferred. There is no attestation or account-restriction bypass.

## Embedded profile UI — 10 November update

`show_profiles` renders 1–12 already-fetched profiles using the standard MCP Apps
resource/bridge. The existing Rust stdio server serves one self-contained HTML
resource at `ui://hinge/profiles-v1.html`; there is no additional production server.
The view uses shadcn components for profile selection, photos/enlargement, prompt
answers and public details, with dark/narrow layouts and explicit saved-profile
status. It reads only the bound account’s cache and sends no API calls, presence,
receipts or writes. Media loads directly from Hinge’s CDN and can expire.

The UI projection excludes tokens, private contact details and precise coordinates.
Unknown enum IDs remain unlabeled. Browser checks use fictional profiles and stock
photos through an MCP initialization/tool-result test host; no account session is
loaded. All 20 Rust MCP tests and two UI parsing/security tests pass, with formatting,
Clippy, the release build and the stdio resource contract checked. Actual rendering
in the current desktop host and live CDN audio/video playback remain unverified.
[UI contract, development and sources](../../packages/profile-review-ui/README.md).


### Compact profile/chat review — 10 November follow-up

V2 replaces the introductory gallery with one fixed-height panel: up to 50 people,
a searchable list, selected profile/media and cached chat, with optional
source-backed notes and unsent drafts alongside history. The new resource URI is
`ui://hinge/profiles-v2.html`. The original v1 cards were confirmed visible by the
user in this chat. The v2 browser fixture verifies 50-person search and a constant
560px panel in wide/narrow layouts.

Chat context contains the latest 40 cached displayable messages in chronological
order, with sender identity, timestamps and quote references. Older cached history
and incomplete history are labeled. It is cache-only; no read/presence, chat creation
or send occurs. Caller-provided notes and drafts are validated against the selected
profile IDs and are never persisted into the archive or journal. Actual attachment
playback is outside this chat view; attachments have labeled placeholders. Older
history remains available through the existing explicit `get_messages` tool.


### MCP startup lock fix — 10 November

Session restoration and archive opening now happen on the first account tool
call, rather than before MCP initialization. Tool/resource discovery can therefore
succeed while another loaded connection holds the account archive. All account
operations still require the existing exclusive lock and share one lazily
initialized client per server process. Initialization failures return structured
errors with `automatic_retry=false`; they do not close the MCP connection.

The real stdio regression holds the archive lock through initialization, tool
and UI-resource discovery. It verifies a structured refusal on an account tool,
then releases the test lock and explicitly calls again successfully, with zero
Hinge requests. Existing workflow, activity-latch and send-journal tests still pass.
