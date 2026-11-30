# Hinge traffic inspection

The optional mitmproxy addon runs separately from the SDK. Install mitmproxy
12.2 or later to use it with the shared
[`proto/`](../../../../packages/hinge/proto/) definitions.

The loopback mitmweb dashboard uses <http://127.0.0.1:8081/> and local
authentication. The explicit HTTP proxy listens on `127.0.0.1:8080`.
The WireGuard profile uses UDP port 51820 on the capture host's current LAN
address. The phone and capture host must share a network.

## Dashboard

Only `hingeaws.net`, `hingeprod.net` and `hingenexus.com`, including their
subdomains, appear in the server-side view and new capture files. The default
browser search `!~d hingenexus.com | !~m GET` hides CDN downloads while retaining API calls, gRPC and
multipart upload requests. Clear that search to see Hinge media downloads.
Filtering the view does not block requests.

Useful searches within the Hinge-only view:

| Search | Shows |
|---|---|
| `!~d hingenexus.com | !~m GET` | API, chat, uploads and other non-asset requests |
| `~t application/grpc` | Chat, presence and health RPCs |
| `~websocket` | WebSocket handshakes and frames, when present |
| `~u attestation` | Native challenge and proof exchanges |
| `~m POST & ~u upload` | Actual uploads, excluding CDN download URLs |
| `~e` | Transport errors; inspect these separately from HTTP/gRPC statuses |

The list keeps millisecond start times, method, path, HTTP status and gRPC
result visible. HTTP version, duration and byte sizes remain available in
the selected flow details and Timing tab. Completed
gRPC responses receive a comment containing their actual gRPC status and any
error reason. Error views also decode `grpc-status-details-bin` into wire fields. HTTP 200
alone does not establish RPC success. Cancellation of a long-lived stream is
also distinct from a failed unary operation.

Select Request or Response and leave `View: auto`. The
[capture addon](hinge_capture.py) selects **Hinge gRPC**, using the
reconstructed schemas already in [`proto/`](../../../../packages/hinge/proto/) and the canonical gRPC health schema.
Known calls show named fields, nested messages and enums. Unknown RPCs retain
generic wire fields rather than inheriting an unrelated message's field names.
Incomplete frames are labelled. Raw/hex views and downloads remain available.
The initial display limit is 10,000 lines; Show more expands longer bodies.

Subscribe and Health Watch responses and both directions of Presence Connect
and Realtime Open are forwarded as streams, with identical bytes. Copies are
available in the inspector before stream completion. Completed captures retain
stream bodies, trailers and WebSocket frames. A running stream is not guaranteed
to be flushed to disk before it ends; stopping the process abruptly can lose it.

## Scope and transport limits

TLS decryption is limited to the first-party domains above and `mitm.it` for
certificate installation. Other services, including Apple location services,
pass through with their original end-to-end TLS. The host allowlist controls
interception rather than access. Upstream certificate verification stays on.

The checked mitmproxy 12.2.3/aioquic build logged QUIC handshake assertions and
HTTP/3 stream failures on this phone. The addon therefore forwards UDP/443
unchanged. **HTTP/3 payloads are not decrypted or decoded.** This keeps those
connections out of the failing QUIC interception path; it does not establish
that every app operation succeeds. Native HTTP/1, HTTP/2 and WebSocket traffic
that traverses the tunnel remains inspectable. The supplied WireGuard profile
routes IPv4; IPv6 coverage is not established. This setup cannot claim complete
capture of every possible app connection.

## Local storage and verification

The later [complete captured-contract audit](../../capture-parity-2026-11-08.md)
compares the retained corpus with Rust, including fresh incoming peer messages,
999 gRPC frames, corrected enum meanings and the selected core flows. Its
machine-readable inventory records the reproducible seven-input cutoff.

The private setup lives under
`~/Library/Application Support/hinge-rs-capture/2026-11-06/`. Its configuration,
CA, tunnel keys and client profile remain owner-only. New first-party traffic
is appended to `hinge-2026-11-08.mitm`; the earlier `traffic.mitm` is retained.
Do not commit or upload these files: they include credentials and private data.

On 8 November 2026, fresh native REST, chat and presence traffic arrived after
the endpoint repair. Named decoding succeeded on 160 captured request/response
bodies, including history, reactions, receipts, typing, Subscribe and health
status. No native WebSocket flow was observed; that transport was checked with
a local fixture instead. The local [`check_protocols.py`](check_protocols.py) harness passed HTTPS,
bidirectional WebSocket frames, compressed server-streamed gRPC before EOF,
bidirectional gRPC before request EOF, capture roundtrips with trailers,
unknown/partial decoding, binary gRPC error details and UDP/443 passthrough selection. All test upstreams
were loopback; the checks generated no Hinge requests.

Location PATCH responses were HTTP 200. Responses return a normalized subset
of submitted location fields, so byte-for-byte readback equality is not assumed.
After a clean listener restart, the user confirmed that both photo upload and
location updates work with the tunnel enabled. Both had worked with the tunnel
off, isolating the regression to the capture path. Boost also worked with the
tunnel off; activation was not repeated after the fix because it consumes a
credit. No post-restart upload or location-write transaction was visible in the
inspected HTTP records, so the user confirmation is not presented as a decoded
upload trace. Media downloads alone do not establish an upload. See the
[sanitized verification record](../../captures/capture-2026-11-08.validation.json).

Restart using the existing private configuration:

```sh
mitmweb --set 'confdir=/private/path/to/mitmproxy'
```

That private configuration's `scripts` option points to the absolute path of
`research/hinge/tools/capture/hinge_capture.py` in this checkout. Update it if the checkout moves;
the addon resolves the protobuf directory relative to its own location.

Run the existing protocol harness with a separate test configuration:

```sh
mitmdump --no-server --quiet --set confdir=/private/path/capture-check-config \
  -s research/hinge/tools/capture/hinge_capture.py -s research/hinge/tools/capture/check_protocols.py
```

It starts loopback-only fixture servers and sends no Hinge requests. Its JSON
result lists the checks, then the test process shuts down.
Use a separate configuration directory so the real tunnel, dashboard and capture
files are not opened by the test process.

Check the Mac's current Wi-Fi address before reconnecting the iPhone. The old
saved QR image predates the endpoint change; use the updated client profile or
the current Capture page rather than that image.

## Native message diagnosis during validation

After the capture process restarted, the native app needed a full force-close
and reopen to reestablish its health, subscription and presence connections.
At **01:40:18** and **01:40:43 IST on 8 November**, two text sends returned
HTTP 200, `grpc-status: 0`, and message-ID/timestamp acknowledgments. Their IDs
were independently present in recorded history/subscription data. This proves
service acceptance and synchronization, not recipient delivery or reading.

At **01:40:34 IST**, a different text returned HTTP 200 with `grpc-status: 9`
and `grpc-message: harmful content detected`. Its decoded `google.rpc.Status`
contains `type.googleapis.com/chat.v1.SendMessageError`, error ID
`message_send_content_warning`, and a message-attempt ID. The dashboard exposes
this response even though the gRPC DATA body is empty. The rejection is a
server content-warning outcome; it is not inferred from the app label or
classified as a transport timeout or account ban. Message text and identifiers
are omitted from the checked-in verification record. No send was made by this
validation tooling.
