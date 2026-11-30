#!/usr/bin/env python3
"""Extract retained SwiftProtobuf name maps and chat contracts from this IPA.

Requires the generic Swift reflection JSON and macOS Xcode command-line tools.
Does not execute the binary. A generated client/path or name map establishes a
retained contract, not feature enablement, call-site reachability, or acceptance.
"""

import argparse
from bisect import bisect_right
import hashlib
import json
from pathlib import Path
import plistlib
import re
import struct
import subprocess

from extract_ios_swift import MachO


def uleb(data, pos):
    value = 0
    shift = 0
    while True:
        byte = data[pos]
        pos += 1
        value |= (byte & 127) << shift
        if not byte & 128:
            return value, pos
        shift += 7
        if shift > 63:
            raise ValueError("overlong ULEB128")


def starts(binary):
    off = 32
    for _ in range(binary.u32(16)):
        command, size = struct.unpack_from("<II", binary.data, off)
        if command == 0x26:
            pos, length = struct.unpack_from("<II", binary.data, off + 8)
            end = pos + length
            address = 0x100000000
            out = []
            while pos < end:
                delta, pos = uleb(binary.data, pos)
                if not delta:
                    break
                address += delta
                out.append(address)
            return out
        off += size
    raise ValueError("no LC_FUNCTION_STARTS")


def immediate_registers(code, pc):
    """Track only ADR/ADRP and ADD immediate, recording address candidates.

    No control-flow/execution emulation is claimed. Every resulting static map
    is separately checked against its array layout and valid C string pointers.
    """
    regs = {}
    for index in range(0, len(code), 4):
        insn = struct.unpack_from("<I", code, index)[0]
        here = pc + index
        rd = insn & 31
        if insn & 0x9F000000 in (0x90000000, 0x10000000):
            imm = ((insn >> 5) & 0x7FFFF) << 2 | ((insn >> 29) & 3)
            if imm & 0x100000:
                imm -= 0x200000
            value = (here & ~4095) + imm * 4096 if insn & 0x80000000 else here + imm
            regs[rd] = value
            yield here, rd, value
        elif insn & 0xFF000000 == 0x91000000:
            rn = (insn >> 5) & 31
            if rn in regs:
                regs[rd] = regs[rn] + (((insn >> 10) & 4095) << (12 if insn & (1 << 22) else 0))
                yield here, rd, regs[rd]


def name_map(binary, address, fixups):
    offset = binary.offset(address)
    count, capacity = struct.unpack_from("<QQ", binary.data, offset + 16)
    if not 1 <= count <= 256 or capacity < count:
        raise ValueError("not a plausible static map array")
    entries = []
    for index in range(count):
        base = offset + 32 + index * 56
        number = struct.unpack_from("<q", binary.data, base)[0]
        if not 0 <= number <= 0x1FFFFFFF:
            raise ValueError("invalid protobuf number")
        names = []
        for pointer_offset in (base + 8, base + 32):
            length, flags = struct.unpack_from("<QQ", binary.data, pointer_offset + 8)
            if not length:
                continue
            if length > 1024:
                raise ValueError("invalid static string length")
            target = fixups.get(binary.address(pointer_offset))
            if target is None:
                raise ValueError("static string pointer lacks rebase")
            string_offset = binary.offset(target)
            raw = binary.data[string_offset:string_offset + length]
            if not re.fullmatch(rb"[A-Za-z_][A-Za-z_0-9.]*", raw):
                raise ValueError("not a protobuf field/enum name")
            names.append({"name": raw.decode(), "offset": string_offset, "flags": flags})
        if not names:
            raise ValueError("missing protobuf name")
        entries.append({"number": number, "entry_offset": base, "names": names})
    if len({x["number"] for x in entries}) != count:
        raise ValueError("duplicate protobuf numbers")
    return {"array_offset": offset, "array_address": address, "count": count, "entries": entries}


def protocol_name(swift):
    name = swift.removeprefix("HingeClientServices.")
    for prefix, package in (("Chat_V1_", "chat.v1."), ("Presence_V1_", "presence.v1."),
                            ("Realtime_V1_", "realtime.v1."), ("Google_Rpc_", "google.rpc."),
                            ("Grpc_Health_V1_", "grpc.health.v1.")):
        if name.startswith(prefix):
            name = package + name.removeprefix(prefix)
            break
    return name.replace("Reaction.ReactionType", "Reaction.Type").replace("Reaction.ReactionAction", "Reaction.Action").replace("realtime.v1.SubscribeErrorCode", "realtime.v1.SubscribeError.Code")


def normalized_name(name):
    return re.sub("[^a-z0-9]", "", name.removesuffix("_p").lower())


def extract(path, reflection, repo):
    raw = path.read_bytes()
    binary = MachO(raw)
    text = next(x for x in binary.sections if x["name"] == "__text")
    disassembly = subprocess.run(["xcrun", "dyld_info", "-fixups", str(path)], capture_output=True, text=True, check=True).stdout
    fixups = {int(m[1], 16): int(m[2], 16) for m in re.finditer(r"\s(0x[0-9A-Fa-f]+)\s+rebase\s+(0x[0-9A-Fa-f]+)", disassembly)}
    functions = starts(binary)

    def function(address):
        if not text["address"] <= address < text["address"] + text["size"]:
            return b""
        end_index = bisect_right(functions, address)
        end = functions[end_index] if end_index < len(functions) else text["address"] + text["size"]
        pos = binary.offset(address)
        return raw[pos:pos + end - address]

    contracts = []
    field_models = {m["type"]["demangled"] or m["type"]["symbolic_rendering"]: m for m in reflection["field_descriptors"] if m["type"]}

    def simple_model(model):
        return {"descriptor_offset": model["offset"], "kind": model["kind"],
                "type": model["type"]["demangled"] or model["type"]["symbolic_rendering"],
                "fields": [{"offset": f["offset"], "name": f["name"],
                            "swift_type": f["type"]["demangled"] if f["type"] else None,
                            "symbolic_rendering": f["type"]["symbolic_rendering"] if f["type"] else None,
                            "type_raw_hex": f["type"]["raw_hex"] if f["type"] else None,
                            "demangling_substitution_sensitive": f["type"]["demangling_substitution_sensitive"] if f["type"] else False}
                           for f in model["fields"]]}

    for item in reflection["conformances"]:
        if not item.get("protocol") or item["protocol"].get("qualified_name") != "SwiftProtobuf._ProtoNameProviding":
            continue
        if not item.get("type") or not item["type"].get("qualified_name", "").startswith("HingeClientServices."):
            continue
        witness = item["witness_table_address"]
        getter = fixups.get(witness + 8)
        out = {"swift_type": item["type"]["qualified_name"], "context_offset": item["type"]["offset"],
               "conformance_offset": item["offset"], "witness_table_address": witness, "name_map_getter": getter}
        model = field_models.get(out["swift_type"])
        if model is not None:
            out["reflection"] = simple_model(model)
            if not [f for f in model["fields"] if f["name"] != "unknownFields"]:
                out["empty_message_by_reflection"] = True
        candidates = []
        if getter:
            for pc, reg, target in immediate_registers(function(getter), getter):
                if reg == 1 and text["address"] <= target < text["address"] + text["size"]:
                    candidates.append((pc, target))
        for getter_ref, initializer in candidates:
            for initializer_ref, reg, target in immediate_registers(function(initializer), initializer):
                if reg != 1:
                    continue
                try:
                    recovered = name_map(binary, target, fixups)
                except (ValueError, IndexError, struct.error):
                    continue
                out["name_map"] = recovered
                out["initializer"] = initializer
                out["initializer_reference"] = initializer_ref
                out["getter_initializer_reference"] = getter_ref
        contracts.append(out)
    paths = []
    for section in binary.sections:
        if section["name"] != "__cstring":
            continue
        for match in re.finditer(rb"/(?:chat\.v1\.ChatService|presence\.v1\.PresenceService|realtime\.v1\.RealtimeService|grpc\.health\.v1\.Health)/[A-Za-z]+\0", raw[section["offset"]:section["offset"] + section["size"]]):
            offset = section["offset"] + match.start()
            paths.append({"path": match.group()[:-1].decode(), "offset": offset, "address": binary.address(offset)})
    # Generated GRPCMethodDescriptor getters return name/path/type in 33 bytes.
    # Read the type store only in small getters which reference an exact path;
    # do not classify general call sites from nearby unrelated immediates.
    lookup = {x["address"]: x for x in paths}
    methods = []
    for pc, _, target in immediate_registers(raw[text["offset"]:text["offset"] + text["size"]], text["address"]):
        if target not in lookup:
            continue
        start = functions[bisect_right(functions, pc) - 1]
        code = function(start)
        if len(code) > 128:
            continue
        constants = {31: 0}
        for index in range(0, len(code), 4):
            insn = struct.unpack_from("<I", code, index)[0]
            if insn & 0x7F800000 == 0x52800000:
                constants[insn & 31] = ((insn >> 5) & 65535) << (((insn >> 21) & 3) * 16)
            if insn & 0xFFC00000 == 0x39000000 and (insn >> 5) & 31 == 8 and (insn >> 10) & 4095 == 32:
                call_type = constants.get(insn & 31)
                if call_type in (0, 1, 2, 3):
                    methods.append({"path": lookup[target]["path"], "getter_address": start,
                                    "path_reference_address": pc, "type_store_address": start + index,
                                    "call_type_tag": call_type,
                                    "call_type": ("unary", "clientStreaming", "serverStreaming", "bidirectionalStreaming")[call_type]})
    wrappers = [simple_model(field_models[name]) for name in ("GRPCModule.ChatService", "GRPCModule.PresenceService", "GRPCModule.RealtimeTransport", "GRPC.GRPCCallType", "GRPC.GRPCMethodDescriptor")]
    associated = [simple_model(m) for name, m in field_models.items() if name.lstrip("<").startswith("HingeClientServices.") and (".OneOf_" in name or "._StorageClass" in name)]
    android_path = repo / "research/hinge/captures/android-2026-11-06.chat-paths.json"
    android = json.loads(android_path.read_text())
    android_messages = {m["name"]: m for m in android["protobuf_messages"]}
    android_enums = {m["name"]: m for m in android["protobuf_enums"]}
    rust_models = (repo / "crates/hinge/src/chat.rs").read_text()
    rust_calls = (repo / "crates/hinge/src/client/chat.rs").read_text()
    aliases = {"Message": "ChatMessage", "ReadReceiptContent": "ReadReceipt", "TypingIndicated": "TypingIndicator", "Reaction.Type": "ReactionType", "Reaction.Action": "ReactionAction"}
    for contract in contracts:
        proto_name = protocol_name(contract["swift_type"])
        contract["normalized_contract_name"] = proto_name
        if proto_name.startswith("chat.v1."):
            rust_name = aliases.get(proto_name.removeprefix("chat.v1."), proto_name.removeprefix("chat.v1."))
            contract["rust_model"] = rust_name if re.search(r"pub (?:struct|enum) " + re.escape(rust_name) + r"\b", rust_models) else None
        else:
            contract["rust_model"] = None
        android_model = android_messages.get(proto_name)
        android_enum = android_enums.get(proto_name)
        entries = contract.get("name_map", {}).get("entries", [])
        if android_model is not None:
            number_match = {f["tag"] for f in android_model["fields"]} == {f["number"] for f in entries}
            names_match = {f["tag"]: normalized_name(f["name"]) for f in android_model["fields"]} == {f["number"]: normalized_name(f["names"][0]["name"]) for f in entries}
            contract["android_comparison"] = {"kind": "message", "field_number_set_matches": number_match, "normalized_field_names_match": names_match,
                                              "android_fields": android_model["fields"], "limitations": "Wire encodings cannot be inferred from Swift scalar storage type alone; Android adapters establish the linked wire types."}
        elif android_enum is not None:
            contract["android_comparison"] = {"kind": "enum", "names_and_numbers_match": android_enum["values"] == {e["names"][0]["name"]: e["number"] for e in entries}}
        model_fields = contract.get("reflection", {}).get("fields", [])
        if proto_name == "chat.v1.Conversation":
            model_fields = next(a["fields"] for a in associated if "Chat_V1_Conversation." in a["type"] and "._StorageClass" in a["type"])
        for field in entries:
            matching = [f for f in model_fields if normalized_name(f["name"]) == normalized_name(field["names"][0]["name"])]
            for oneof in associated:
                if oneof["type"].startswith(contract["swift_type"] + ".OneOf_"):
                    matching.extend(f for f in oneof["fields"] if normalized_name(f["name"]) == normalized_name(field["names"][0]["name"]))
            field["reflection_matches"] = matching
    for method in methods:
        method["rust_operation_implemented"] = method["path"] in rust_calls
        method["ios_capture_rpc_count"] = next((x["ios_capture_rpc_count"] for x in android["grpc_paths"] if x["path"] == method["path"]), 0)
    info_path = path.parent / "Info.plist"
    info = plistlib.loads(info_path.read_bytes()) if info_path.exists() else {}
    return {"format": 1, "source_name": path.name, "source_sha256": hashlib.sha256(raw).hexdigest(),
            "artifact": {key: info.get(key) for key in ("CFBundleIdentifier", "CFBundleShortVersionString", "CFBundleVersion", "MinimumOSVersion")},
            "reflection_source_sha256": reflection["source_sha256"],
            "method": "SwiftProtobuf._ProtoNameProviding conformance -> witness getter -> swift_once initializer -> retained static name-map array; no binary execution",
            "limitations": ["Names/numbers are exact retained map entries, not original .proto source.",
                            "Field encodings/cardinality/presence require the reflection/decoder/proto comparisons; enum name maps are not enum runtime call evidence.",
                            "normalized_contract_name joins reconstructed Android labels; nested enum Type/Action/Code labels are normalized, not a claim of original IDL type spelling.",
                            "Retained client paths are not proof that runtime treatments invoke them."],
            "paths": paths, "methods": methods, "contracts": contracts,
            "associated_reflection_types": associated, "stream_cardinality_proof": wrappers,
            "comparison_sources": [{"path": str(p.relative_to(repo)), "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p in (android_path, repo / "crates/hinge/src/chat.rs", repo / "crates/hinge/src/client/chat.rs")],
            "counts": {"paths": len(paths), "methods_with_descriptor_type": len(methods), "rust_operations_implemented": sum(x["rust_operation_implemented"] for x in methods),
                       "contracts": len(contracts), "recovered_name_maps": sum("name_map" in x for x in contracts),
                       "name_map_entries": sum(x.get("name_map", {}).get("count", 0) for x in contracts),
                       "messages_matched_to_android": sum(x.get("android_comparison", {}).get("kind") == "message" for x in contracts),
                       "enums_matched_to_android": sum(x.get("android_comparison", {}).get("kind") == "enum" for x in contracts)}}


def self_test():
    assert uleb(b"\xe5\x8e\x26", 0) == (624485, 3)
    # ADRP x1, here-page; ADD x1,x1,#0x834 -> initializer reference.
    code = struct.pack("<II", 0x90000001, 0x9120D021)
    assert list(immediate_registers(code, 0x101B1BD90))[-1][2] == 0x101B1B834
    class Fixture:
        def __init__(self):
            self.data = bytearray(384)

        @staticmethod
        def offset(address):
            return address

        @staticmethod
        def address(offset):
            return offset

    fixture = Fixture()
    struct.pack_into("<QQ", fixture.data, 16, 2, 4)
    struct.pack_into("<QQQQ", fixture.data, 32, 1, 0, 4, 2)
    struct.pack_into("<QQQQ", fixture.data, 88, 7, 0, 14, 2)
    fixture.data[256:260] = b"text"
    fixture.data[272:286] = b"message_origin"
    parsed = name_map(fixture, 0, {40: 256, 96: 272})
    assert [(e["number"], e["names"][0]["name"]) for e in parsed["entries"]] == [(1, "text"), (7, "message_origin")]
    try:
        name_map(fixture, 0, {40: 256})
        raise AssertionError("missing static-string rebase must be rejected")
    except ValueError:
        pass
    assert normalized_name("_hasMatchMessage_p") == normalized_name("has_match_message")
    assert protocol_name("HingeClientServices.Realtime_V1_SubscribeErrorCode") == "realtime.v1.SubscribeError.Code"
    print("iOS chat extraction self-test passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("binary", type=Path, nargs="?")
    parser.add_argument("--reflection", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[3])
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    if args.binary:
        if args.output is None or args.reflection is None:
            parser.error("--output and --reflection are required with binary")
        result = extract(args.binary, json.loads(args.reflection.read_text()), args.repo)
        args.output.write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result["counts"]))
    elif not args.self_test:
        parser.error("provide binary or --self-test")


if __name__ == "__main__":
    main()
