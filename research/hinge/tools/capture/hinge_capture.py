"""Read-only Hinge gRPC display and streaming support for mitmproxy 12.2+."""

from pathlib import Path
import base64
from dataclasses import replace
import json
import re
from urllib.parse import unquote

from mitmproxy import contentviews, ctx, http
from mitmproxy.proxy.layers import UDPLayer


PROTO_DIR = Path(__file__).resolve().parents[4] / "packages/hinge/proto"
HINGE_HOST = re.compile(r"(^|\.)(hingeaws\.net|hingeprod\.net|hingenexus\.com)$", re.I)
RPC_PATHS = set()
for path in PROTO_DIR.rglob("*.proto"):
    source = re.sub(r"//[^\n]*", "", path.read_text())
    package = re.search(r"\bpackage\s+([\w.]+)\s*;", source)
    for service, body in re.findall(r"\bservice\s+(\w+)\s*\{(.*?)\}", source, re.S):
        for method in re.findall(r"\brpc\s+(\w+)\s*\(", body):
            RPC_PATHS.add(f"/{package[1]}.{service}/{method}")

REQUEST_STREAMS = {
    "/presence.v1.PresenceService/Connect",
    "/realtime.v1.RealtimeService/Open",
}
RESPONSE_STREAMS = REQUEST_STREAMS | {
    "/chat.v1.ChatService/Subscribe",
    "/grpc.health.v1.Health/Watch",
}


def is_hinge_grpc(flow):
    return (
        isinstance(flow, http.HTTPFlow)
        and HINGE_HOST.search(flow.request.pretty_host) is not None
        and flow.request.headers.get("content-type", "").startswith("application/grpc")
    )


class HingeGrpc(contentviews.Contentview):
    name = "Hinge gRPC"
    syntax_highlight = "yaml"

    def render_priority(self, data, metadata):
        return 2 if is_hinge_grpc(metadata.flow) else -1

    def prettify(self, data, metadata):
        path = metadata.flow.request.path if isinstance(metadata.flow, http.HTTPFlow) else ""
        # Unknown RPCs must not inherit the built-in decoder's first-message fallback.
        metadata.protobuf_definitions = PROTO_DIR if path in RPC_PATHS else None
        offset = 0
        while offset + 5 <= len(data):
            if data[offset] not in (0, 1):
                raise ValueError("Invalid native gRPC frame flag")
            end = offset + 5 + int.from_bytes(data[offset + 1:offset + 5], "big")
            if end > len(data):
                break
            offset = end
        output = contentviews.registry["grpc"].prettify(data[:offset], metadata)
        if offset < len(data):
            state = "Waiting for" if metadata.flow and metadata.flow.live else "Incomplete"
            output += f"\n# {state} gRPC frame: {len(data) - offset} buffered bytes\n"
        output = output or "# Empty gRPC body\n"
        message = metadata.http_message
        if isinstance(message, http.Response):
            trailers = message.trailers or http.Headers()
            status = trailers.get("grpc-status", message.headers.get("grpc-status"))
            if status and status != "0":
                reason = unquote(trailers.get("grpc-message", message.headers.get("grpc-message", "")))
                output += f"\n# gRPC error {status}: {json.dumps(reason, ensure_ascii=False)}\n"
                details = trailers.get("grpc-status-details-bin", message.headers.get("grpc-status-details-bin"))
                if details:
                    try:
                        raw = base64.b64decode(details + "=" * (-len(details) % 4), validate=True)
                        decoded = contentviews.registry["protobuf"].prettify(
                            raw, replace(metadata, protobuf_definitions=None)
                        )
                        output += "\n---\n# Decoded grpc-status-details-bin (wire field numbers):\n" + decoded
                    except ValueError:
                        output += "# Error details could not be decoded; original header is retained.\n"
        return output


def load(loader):
    contentviews.add(HingeGrpc)


def next_layer(layer):
    context = layer.context
    if context.client.transport_protocol == "udp" and context.server.address and context.server.address[1] == 443:
        # The checked mitmproxy/aioquic build crashes on this phone's QUIC handshakes.
        layer.layer = UDPLayer(context, ignore=True)


def observe_stream(flow, message):
    message.raw_content = b""

    def receive(chunk):
        # Forward identical bytes immediately; retain a copy for the live inspector.
        message.raw_content = (message.raw_content or b"") + chunk
        if getattr(ctx.master, "view", None) is not None:
            ctx.master.view.update([flow])
        return chunk

    message.stream = receive


def requestheaders(flow):
    if is_hinge_grpc(flow) and flow.request.path in REQUEST_STREAMS:
        observe_stream(flow, flow.request)


def responseheaders(flow):
    if is_hinge_grpc(flow) and flow.request.path in RESPONSE_STREAMS:
        observe_stream(flow, flow.response)


def response(flow):
    if is_hinge_grpc(flow):
        trailers = flow.response.trailers or http.Headers()
        status = trailers.get("grpc-status", flow.response.headers.get("grpc-status"))
        flow.comment = f"gRPC status {status}" if status is not None else "gRPC status missing"
        if status and status != "0":
            reason = trailers.get("grpc-message", flow.response.headers.get("grpc-message", ""))
            flow.comment += ": " + unquote(reason)
