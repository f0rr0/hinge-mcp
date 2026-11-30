"""Local-only HTTP/TLS, WebSocket and HTTP/2 streaming capture checks."""
import asyncio
import base64
import datetime
from contextlib import suppress
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import socket
import ssl
import tempfile
from types import SimpleNamespace

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
import h2.config
import h2.connection
import h2.events
from mitmproxy import contentviews, ctx, http
from mitmproxy.connection import Client
from mitmproxy.proxy.context import Context
from mitmproxy.proxy.layers import UDPLayer
from mitmproxy import io as flow_io

spec = importlib.util.spec_from_file_location("hinge_capture", Path(__file__).with_name("hinge_capture.py"))
capture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(capture)


def field(tag, value):
    return bytes([tag * 8 + 2, len(value)]) + value


def frame(value, compressed=False):
    if compressed:
        value = gzip.compress(value, mtime=0)
    return bytes([int(compressed)]) + len(value).to_bytes(4, "big") + value


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


class Check:
    def __init__(self):
        self.flows = []
        self.active = {}
        self.release = asyncio.Event()
        self.tasks = set()

    def responseheaders(self, flow):
        self.active[flow.request.path] = flow

    def response(self, flow):
        self.flows.append(flow)

    def websocket_end(self, flow):
        self.flows.append(flow)

    async def h1_server(self, reader, writer):
        try:
            head = await reader.readuntil(b"\r\n\r\n")
            if b"Upgrade: websocket" not in head:
                data = b'{"fixture":"http-json"}'
                writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: " + str(len(data)).encode() + b"\r\n\r\n" + data)
            else:
                key = next(line.split(b":", 1)[1].strip() for line in head.split(b"\r\n") if line.lower().startswith(b"sec-websocket-key:"))
                accept = base64.b64encode(hashlib.sha1(key + b"258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest())
                writer.write(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + b"\r\n\r\n")
                await writer.drain()
                head = await reader.readexactly(2)
                mask = await reader.readexactly(4)
                data = await reader.readexactly(head[1] & 127)
                data = bytes(x ^ mask[i % 4] for i, x in enumerate(data))
                assert data == b"fixture-ws"
                writer.write(bytes([129, len(data)]) + data)
                await writer.drain()
                await reader.readexactly(6)  # Client's empty masked close frame.
                writer.write(b"\x88\x00")
            await writer.drain()
        finally:
            writer.close()

    async def h2_server(self, reader, writer):
        conn = h2.connection.H2Connection(h2.config.H2Configuration(client_side=False, header_encoding="utf-8"))
        conn.initiate_connection()
        writer.write(conn.data_to_send())
        paths, bodies, sent = {}, {}, set()

        async def finish(stream):
            await self.release.wait()
            conn.send_headers(stream, [("grpc-status", "0")], end_stream=True)
            writer.write(conn.data_to_send())
            await writer.drain()

        try:
            while data := await reader.read(65536):
                for event in conn.receive_data(data):
                    if isinstance(event, h2.events.RequestReceived):
                        paths[event.stream_id] = dict(event.headers)[":path"]
                        bodies[event.stream_id] = b""
                    elif isinstance(event, h2.events.DataReceived):
                        bodies[event.stream_id] += event.data
                        conn.acknowledge_received_data(event.flow_controlled_length, event.stream_id)
                        if paths[event.stream_id].endswith("/Connect") and event.stream_id not in sent:
                            body = bodies[event.stream_id]
                            if len(body) >= 5 and len(body) == 5 + int.from_bytes(body[1:5], "big"):
                                sent.add(event.stream_id)
                                conn.send_headers(event.stream_id, [(":status", "200"), ("content-type", "application/grpc")])
                                conn.send_data(event.stream_id, self.connect_response[:3])
                                conn.send_data(event.stream_id, self.connect_response[3:])
                    elif isinstance(event, h2.events.StreamEnded):
                        if paths[event.stream_id].endswith("/Subscribe"):
                            conn.send_headers(event.stream_id, [(":status", "200"), ("content-type", "application/grpc"), ("grpc-encoding", "gzip")])
                            conn.send_data(event.stream_id, self.subscribe_response[:2])
                            conn.send_data(event.stream_id, self.subscribe_response[2:])
                            task = asyncio.create_task(finish(event.stream_id))
                            self.tasks.add(task)
                            task.add_done_callback(self.tasks.discard)
                        else:
                            conn.send_headers(event.stream_id, [("grpc-status", "0")], end_stream=True)
                writer.write(conn.data_to_send())
                await writer.drain()
        finally:
            writer.close()

    async def grpc_client(self, port, path, request, expected, bidi):
        reader, writer = await asyncio.open_connection("127.0.0.1", port, ssl=self.client_h2, server_hostname="localhost")
        conn = h2.connection.H2Connection(h2.config.H2Configuration(header_encoding="utf-8"))
        conn.initiate_connection()
        conn.send_headers(1, [(":method", "POST"), (":scheme", "https"), (":authority", "fixture.hingeprod.net"), (":path", path), ("content-type", "application/grpc"), ("te", "trailers")], end_stream=not bidi)
        if bidi:
            conn.send_data(1, request[:2])
            conn.send_data(1, request[2:])
        writer.write(conn.data_to_send())
        await writer.drain()
        received, trailers, seen_live = b"", {}, False
        while True:
            data = await asyncio.wait_for(reader.read(65536), 3)
            assert data, "proxy closed before trailers"
            ended = False
            for event in conn.receive_data(data):
                if isinstance(event, h2.events.DataReceived):
                    received += event.data
                    conn.acknowledge_received_data(event.flow_controlled_length, 1)
                    if len(received) == len(expected):
                        assert received == expected
                        flow = self.active[path]
                        assert flow.response.raw_content == expected
                        assert flow.response.timestamp_end is None, "fixture did not observe live streaming"
                        rendered = contentviews.prettify_message(flow.response, flow)
                        assert rendered.view_name == "Hinge gRPC" and "Couldn't parse" not in rendered.text
                        seen_live = True
                        if bidi:
                            assert flow.request.raw_content == request
                            conn.end_stream(1)
                        else:
                            self.release.set()
                elif isinstance(event, h2.events.TrailersReceived):
                    trailers = dict(event.headers)
                elif isinstance(event, h2.events.StreamEnded):
                    ended = True
            writer.write(conn.data_to_send())
            await writer.drain()
            if ended:
                break
        assert seen_live and trailers.get("grpc-status") == "0"
        writer.close()
        with suppress(ConnectionResetError):
            await writer.wait_closed()

    def running(self):
        self.task = asyncio.create_task(self.run_checks())

    async def run_checks(self):
        try:
            await self.check()
        except Exception:
            import traceback
            traceback.print_exc()
            print("PROTOCOL CHECK FAILED", flush=True)
        finally:
            ctx.master.shutdown()

    async def check(self):
        temp = tempfile.TemporaryDirectory(prefix="hinge-capture-check-")
        root = Path(temp.name)
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "localhost")])
        now = datetime.datetime.now(datetime.timezone.utc)
        import ipaddress
        cert = x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now - datetime.timedelta(minutes=1)).not_valid_after(now + datetime.timedelta(days=1)).add_extension(x509.SubjectAlternativeName([x509.DNSName("localhost"), x509.IPAddress(ipaddress.ip_address("127.0.0.1"))]), critical=False).add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True).sign(key, hashes.SHA256())
        certfile = root / "cert.pem"
        keyfile = root / "key.pem"
        certfile.write_bytes(cert.public_bytes(serialization.Encoding.PEM))
        keyfile.write_bytes(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL, serialization.NoEncryption()))
        combined = root / "combined.pem"
        combined.write_bytes(keyfile.read_bytes() + certfile.read_bytes())
        def server_ssl(protocol):
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.load_cert_chain(certfile, keyfile)
            context.set_alpn_protocols([protocol])
            return context
        self.client_h2 = ssl.create_default_context(cafile=certfile)
        self.client_h2.set_alpn_protocols(["h2"])
        client_h1 = ssl.create_default_context(cafile=certfile)
        client_h1.set_alpn_protocols(["http/1.1"])
        h1server = await asyncio.start_server(self.h1_server, "127.0.0.1", 0, ssl=server_ssl("http/1.1"))
        h2server = await asyncio.start_server(self.h2_server, "127.0.0.1", 0, ssl=server_ssl("h2"))
        h1port, h2port = free_port(), free_port()
        ctx.options.update(server=True, mode=[f"reverse:https://127.0.0.1:{h1server.sockets[0].getsockname()[1]}@127.0.0.1:{h1port}", f"reverse:https://127.0.0.1:{h2server.sockets[0].getsockname()[1]}@127.0.0.1:{h2port}"], certs=["*=" + str(combined)], ssl_verify_upstream_trusted_ca=str(certfile), keep_host_header=True, store_streamed_bodies=True)
        await ctx.master.addons.get("proxyserver").setup_servers()
        reader, writer = await asyncio.open_connection("127.0.0.1", h1port, ssl=client_h1, server_hostname="localhost")
        writer.write(b"GET /http HTTP/1.1\r\nHost: fixture.hingeprod.net\r\nConnection: close\r\n\r\n")
        await writer.drain()
        data = await asyncio.wait_for(reader.read(), 3)
        assert data.endswith(b'{"fixture":"http-json"}')
        writer.close()
        reader, writer = await asyncio.open_connection("127.0.0.1", h1port, ssl=client_h1, server_hostname="localhost")
        writer.write(b"GET /ws HTTP/1.1\r\nHost: fixture.hingeprod.net\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: Zml4dHVyZS13ZWJzb2NrZXQ=\r\n\r\n")
        await writer.drain()
        assert b"101" in await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 3)
        payload, mask = b"fixture-ws", b"mask"
        writer.write(bytes([129, 128 + len(payload)]) + mask + bytes(x ^ mask[i % 4] for i, x in enumerate(payload)))
        await writer.drain()
        assert await asyncio.wait_for(reader.readexactly(2 + len(payload)), 3) == bytes([129, len(payload)]) + payload
        writer.write(b"\x88\x80mask")
        await writer.drain()
        assert await reader.readexactly(2) == b"\x88\x00"
        writer.close()
        with suppress(ConnectionResetError):
            await writer.wait_closed()
        self.subscribe_response = frame(field(1, field(10, field(1, b"fixture-text"))), True)
        self.connect_response = frame(field(1, b"fixture-message") + field(2, b"fixture-user"))
        await self.grpc_client(h2port, "/chat.v1.ChatService/Subscribe", b"", self.subscribe_response, False)
        await self.grpc_client(h2port, "/presence.v1.PresenceService/Connect", frame(field(1, b"fixture-user")), self.connect_response, True)
        await asyncio.sleep(0)
        ws = next(f for f in self.flows if f.websocket)
        assert [m.content for m in ws.websocket.messages] == [payload, payload]
        buf = io.BytesIO()
        fw = flow_io.FlowWriter(buf)
        for flow in self.flows:
            fw.add(flow)
        saved = list(flow_io.FlowReader(io.BytesIO(buf.getvalue())).stream())
        assert any(f.websocket and len(f.websocket.messages) == 2 for f in saved)
        assert sum(bool(f.response.trailers and f.response.trailers.get("grpc-status") == "0") for f in saved if f.response) == 2
        # Unknown methods stay generic; partial frames stay visible without claiming a decode.
        unknown = self.active["/chat.v1.ChatService/Subscribe"].copy()
        unknown.request.path = "/unknown.Service/Unknown"
        unknown.response.headers.pop("grpc-encoding", None)
        unknown.response.raw_content = frame(field(1, b"unknown-field"))
        rendered = contentviews.prettify_message(unknown.response, unknown)
        assert "conversation_id" not in rendered.text and "unknown-field" in rendered.text
        unknown.response.raw_content = b"\x00\x00"
        assert "gRPC frame" in contentviews.prettify_message(unknown.response, unknown).text
        unknown.response.raw_content = b""
        unknown.response.trailers = http.Headers([(b"grpc-status", b"9"), (b"grpc-message", b"fixture%20blocked"), (b"grpc-status-details-bin", base64.b64encode(b"\x08\x09" + field(2, b"fixture blocked")))])
        error_view = contentviews.prettify_message(unknown.response, unknown).text
        assert "gRPC error 9" in error_view and "fixture blocked" in error_view
        assert "Decoded grpc-status-details-bin" in error_view
        context = Context(Client(peername=("127.0.0.1", 1234), sockname=("127.0.0.1", 1235), transport_protocol="udp"), ctx.options)
        context.server.address = ("127.0.0.1", 443)
        layer = SimpleNamespace(context=context, layer=None)
        capture.next_layer(layer)
        assert isinstance(layer.layer, UDPLayer)
        context.server.address = ("127.0.0.1", 53)
        layer.layer = None
        capture.next_layer(layer)
        assert layer.layer is None
        print(json.dumps({"passed": ["HTTP over verified TLS", "WebSocket bidirectional frames", "server-streamed compressed gRPC before EOF", "bidirectional gRPC before request EOF", "trailers and WebSocket capture roundtrip", "unknown RPC and partial frame display", "decoded gRPC error details", "UDP/443 passthrough selection without changing DNS"], "upstreams": "loopback only", "hinge_requests_sent": 0}), flush=True)
        h1server.close()
        h2server.close()
        await h1server.wait_closed()
        await h2server.wait_closed()
        temp.cleanup()


addons = [Check()]
