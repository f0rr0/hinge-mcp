#!/usr/bin/env python3
"""Read retained arm64 Mach-O Swift reflection fields without executing the app.

This extracts reflection metadata, not original Swift source or Codable schemas.
Symbolic nominal references are rendered where resolvable; raw bytes survive so
generic/indirect/opaque cases are not silently presented as exact Swift types.
"""

import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess


class MachO:
    def __init__(self, data, fixups=None):
        self.data = data
        self.fixups = fixups or {}
        if data[:4] != b"\xcf\xfa\xed\xfe":
            raise ValueError("expected a little-endian 64-bit thin Mach-O")
        self.sections = []
        self.encryption = []
        pos = 32
        for _ in range(self.u32(16)):
            command, size = struct.unpack_from("<II", data, pos)
            if size < 8 or pos + size > len(data):
                raise ValueError("invalid load command size")
            if command == 0x19:
                for index in range(self.u32(pos + 64)):
                    base = pos + 72 + 80 * index
                    sect, seg, addr, length, offset = struct.unpack_from(
                        "<16s16sQQI", data, base
                    )
                    self.sections.append({
                        "name": sect.rstrip(b"\0").decode(),
                        "segment": seg.rstrip(b"\0").decode(),
                        "address": addr, "size": length, "offset": offset,
                    })
            if command == 0x2C:
                cryptoff, cryptsize, cryptid = struct.unpack_from("<III", data, pos + 8)
                self.encryption.append({"offset": cryptoff, "size": cryptsize, "id": cryptid})
            pos += size

    def u32(self, pos):
        return struct.unpack_from("<I", self.data, pos)[0]

    def i32(self, pos):
        return struct.unpack_from("<i", self.data, pos)[0]

    def address(self, pos):
        for section in self.sections:
            if section["offset"] <= pos < section["offset"] + section["size"]:
                return section["address"] + pos - section["offset"]
        raise ValueError(f"offset outside sections: {pos:#x}")

    def offset(self, addr):
        for section in self.sections:
            if section["address"] <= addr < section["address"] + section["size"]:
                return section["offset"] + addr - section["address"]
        raise ValueError(f"address outside sections: {addr:#x}")

    def relative(self, pos, indirectable=False):
        delta = self.i32(pos)
        if not delta:
            return None
        indirect = indirectable and delta & 1
        target = self.offset(self.address(pos) + (delta & ~1 if indirect else delta))
        if indirect:
            fixup = self.fixups.get(self.address(target))
            if fixup is not None and fixup["kind"] == "rebase":
                target = self.offset(int(fixup["target"], 16))
            elif fixup is not None:
                raise ValueError(f"relative target is externally bound: {fixup['target']}")
            else:
                target = self.offset(struct.unpack_from("<Q", self.data, target)[0] & 0xFFFFFFFFFFFF)
        return target

    def cstring(self, pos):
        if pos is None:
            return None
        return self.data[pos:self.data.index(b"\0", pos)].decode("utf-8", "replace")

    def context(self, pos, seen=()):
        if pos is None or pos in seen:
            return None
        flags = self.u32(pos)
        kind = flags & 0x1F
        parent_delta = self.i32(pos + 4)
        if parent_delta & 1:
            pointer = self.offset(self.address(pos + 4) + (parent_delta & ~1))
            parent = self.indirect_context(pointer, (*seen, pos))
        else:
            parent = self.context(self.relative(pos + 4), (*seen, pos))
        name = self.cstring(self.relative(pos + 8)) if kind in (0, 3, 16, 17, 18) else f"<context:{kind}@{pos:x}>"
        qualified = ((parent["qualified_name"] + ".") if parent else "") + str(name)
        suffix = {0: "", 3: "P", 16: "C", 17: "V", 18: "O"}.get(kind)
        mangling = None
        if name is not None and suffix is not None and (not parent or parent["mangling"] is not None):
            mangling = (parent["mangling"] if parent else "") + str(len(name.encode())) + name + suffix
        return {"offset": pos, "address": self.address(pos), "kind": kind,
                "flags": flags, "name": name, "qualified_name": qualified,
                "mangling": mangling, "parent_offset": parent["offset"] if parent else None}

    def indirect_context(self, pointer, seen=()):
        fixup = self.fixups.get(self.address(pointer))
        if fixup is not None:
            if fixup["kind"] == "rebase":
                return self.context(self.offset(int(fixup["target"], 16)), seen)
            symbol = fixup["target"].rsplit("/", 1)[-1].lstrip("_")
            if symbol.startswith("$s") and symbol.endswith(("Mn", "Mp")):
                return {"offset": None, "address": None, "kind": "external",
                        "qualified_name": fixup["demangled"].removeprefix("nominal type descriptor for ").removeprefix("protocol descriptor for "),
                        "mangling": symbol[2:-2], "binding": fixup["target"],
                        "pointer_offset": pointer}
            raise ValueError(f"unsupported external symbolic target: {fixup['target']}")
        return self.context(self.offset(struct.unpack_from("<Q", self.data, pointer)[0] & 0xFFFFFFFFFFFF), seen)

    def typeref(self, pos):
        if pos is None:
            return None
        cursor = pos
        chunks = []
        rendered = []
        mangling = []
        refs = []
        while self.data[cursor] != 0:
            byte = self.data[cursor]
            if 1 <= byte <= 0x1F:
                size = 8 if 0x18 <= byte <= 0x1F else 4
                raw = self.data[cursor:cursor + size + 1]
                ref = {"offset": cursor, "kind": byte, "raw_hex": raw.hex()}
                # Current arm64 artifact uses relative direct (1) and indirect (2)
                # nominal context references. Other symbolic kinds remain opaque.
                if byte in (1, 2):
                    try:
                        target = self.offset(self.address(cursor + 1) + self.i32(cursor + 1))
                        if byte == 2:
                            context = self.indirect_context(target)
                        else:
                            context = self.context(target)
                        ref["target"] = context
                    except (ValueError, IndexError, struct.error):
                        context = None
                    rendered.append("<" + (context["qualified_name"] if context else f"symbolic:{byte}") + ">")
                    mangling.append(context["mangling"] if context and context["mangling"] else "?")
                else:
                    rendered.append(f"<symbolic:{byte}>")
                    mangling.append("?")
                refs.append(ref)
                chunks.append(raw)
                cursor += size + 1
            else:
                rendered.append(chr(byte))
                mangling.append(chr(byte))
                chunks.append(bytes([byte]))
                cursor += 1
            if cursor - pos > 8192:
                raise ValueError("unterminated typeref")
        literal_parts = "".join(chr(x) if x >= 0x20 else " " for chunk in chunks if len(chunk) == 1 for x in chunk)
        return {"offset": pos, "raw_hex": b"".join(chunks).hex(),
                "symbolic_rendering": "".join(rendered),
                "substituted_mangling": "".join(mangling), "references": refs,
                "demangling_substitution_sensitive": bool(refs and re.search(r"A[A-Z]", literal_parts))}

    def fields(self):
        section = next(x for x in self.sections if x["name"] == "__swift5_fieldmd")
        cursor = section["offset"]
        end = cursor + section["size"]
        out = []
        while cursor < end:
            kind, record_size, count = struct.unpack_from("<HHI", self.data, cursor + 8)
            if record_size < 12 or cursor + 16 + record_size * count > end:
                raise ValueError(f"invalid field descriptor at {cursor:#x}")
            descriptor = {"offset": cursor, "address": self.address(cursor),
                          "type": self.typeref(self.relative(cursor)),
                          "superclass": self.typeref(self.relative(cursor + 4)),
                          "kind": kind, "record_size": record_size, "field_count": count, "fields": []}
            for index in range(count):
                base = cursor + 16 + index * record_size
                descriptor["fields"].append({
                    "offset": base, "flags": self.u32(base),
                    "type": self.typeref(self.relative(base + 4)),
                    "name": self.cstring(self.relative(base + 8)),
                })
            out.append(descriptor)
            cursor += 16 + record_size * count
        assert cursor == end
        return out

    def type_contexts(self):
        out = []
        for section in self.sections:
            if section["name"] not in ("__swift5_types", "__swift5_types2"):
                continue
            for pos in range(section["offset"], section["offset"] + section["size"], 4):
                try:
                    context = self.context(self.relative(pos))
                    context["table_entry_offset"] = pos
                    out.append(context)
                except (ValueError, IndexError, struct.error) as error:
                    out.append({"table_entry_offset": pos, "error": str(error)})
        return out

    def conformances(self):
        section = next(x for x in self.sections if x["name"] == "__swift5_proto")
        out = []
        for entry in range(section["offset"], section["offset"] + section["size"], 4):
            pos = self.relative(entry)
            flags = self.u32(pos + 12)
            kind = (flags >> 3) & 7
            item = {"table_entry_offset": entry, "offset": pos, "address": self.address(pos),
                    "flags": flags, "type_reference_kind": kind}
            for label, pointer, indirect in (("protocol", pos, True), ("type", pos + 4, kind == 1)):
                try:
                    delta = self.i32(pointer)
                    is_indirect = (label == "type" and kind == 1) or (label == "protocol" and delta & 1)
                    relative_delta = delta & ~1 if label == "protocol" and is_indirect else delta
                    target = self.offset(self.address(pointer) + relative_delta) if delta else None
                    if kind in (0, 1) or label == "protocol":
                        item[label] = self.indirect_context(target) if is_indirect else self.context(target)
                    else:
                        item[label] = {"offset": target}
                except (ValueError, IndexError, struct.error) as error:
                    item[label] = {"error": str(error)}
            try:
                witness = self.relative(pos + 8)
                item["witness_table_offset"] = witness
                item["witness_table_address"] = self.address(witness) if witness is not None else None
            except (ValueError, IndexError, struct.error) as error:
                item["witness_error"] = str(error)
            out.append(item)
        return out


def extract(path):
    data = path.read_bytes()
    demangler = subprocess.run(["xcrun", "--find", "swift-demangle"], capture_output=True, text=True, check=True).stdout.strip()
    fixup_lines = subprocess.run(["xcrun", "dyld_info", "-fixups", str(path)], capture_output=True, text=True, check=True).stdout
    fixups = {}
    for line in fixup_lines.splitlines():
        match = re.match(r"\s+\S+\s+\S+\s+(0x[0-9A-Fa-f]+)\s+(bind|rebase)\s+(\S+)", line)
        if match:
            addr, kind, target = match.groups()
            fixups[int(addr, 16)] = {"kind": kind, "target": target}
    symbols = sorted({v["target"].rsplit("/", 1)[-1].lstrip("_") for v in fixups.values() if v["kind"] == "bind"})
    demangled_symbols = subprocess.run([demangler, "--compact"], input="\n".join(symbols) + "\n", capture_output=True, text=True, check=True).stdout.splitlines()
    assert len(symbols) == len(demangled_symbols)
    external_names = dict(zip(symbols, demangled_symbols))
    for fixup in fixups.values():
        if fixup["kind"] == "bind":
            fixup["demangled"] = external_names[fixup["target"].rsplit("/", 1)[-1].lstrip("_")]
    binary = MachO(data, fixups)
    fields = binary.fields()
    manglings = sorted({t["substituted_mangling"] for model in fields
                        for t in [model["type"], model["superclass"], *(f["type"] for f in model["fields"])]
                        if t is not None and "?" not in t["substituted_mangling"]})
    decoded = subprocess.run([demangler, "--compact"], input="\n".join(m if m.startswith("$s") else "$s" + m for m in manglings) + "\n",
                             capture_output=True, text=True, check=True).stdout.splitlines()
    assert len(decoded) == len(manglings)
    names = dict(zip(manglings, decoded))
    for model in fields:
        for item in [model["type"], model["superclass"], *(f["type"] for f in model["fields"])]:
            if item is not None:
                item["demangled"] = names.get(item["substituted_mangling"])
    return {"format": 1, "source_name": path.name, "source_sha256": hashlib.sha256(data).hexdigest(),
            "limitations": ["Reflection storage fields are not protobuf tag maps or Codable wire keys.",
                            "Substituted symbolic manglings can be partial for generic/opaque contexts; raw bytes and targets remain available.",
                            "Expanding symbolic names can shift Swift substitution indexes (AA/AB/AC/etc); demangled composite rendering is a hint where demangling_substitution_sensitive is true, not an exact associated-value contract."],
            "sections": binary.sections, "encryption": binary.encryption,
            "type_contexts": binary.type_contexts(), "conformances": binary.conformances(),
            "field_descriptors": fields,
            "counts": {"descriptors": len(fields), "fields": sum(x["field_count"] for x in fields)}}


def self_test():
    # Validate relative offsets, optional nominal typeref substitution, and a
    # retained field using a minimal reflection fixture independent of the IPA.
    buf = bytearray(1024)
    struct.pack_into("<IIIIIIII", buf, 0, 0xFEEDFACF, 0x100000C, 0, 2, 1, 152, 0, 0)
    struct.pack_into("<II16sQQQQIIII", buf, 32, 0x19, 152, b"__TEXT", 0x100000000, 1024, 0, 1024, 5, 5, 1, 0)
    struct.pack_into("<16s16sQQIIIIIIII", buf, 104, b"__swift5_fieldmd", b"__TEXT", 0x100000200, 28, 512, 2, 0, 0, 0, 0, 0, 0)
    # Section maps only metadata, so use an encompassing section for refs.
    binary = MachO(bytes(buf))
    binary.sections.append({"name": "fixture", "segment": "__TEXT", "address": 0x100000000, "size": 1024, "offset": 0})
    struct.pack_into("<III", buf, 256, 0, 0, 36)
    buf[300:304] = b"App\0"
    struct.pack_into("<Iii", buf, 320, 17, -68, 32)
    buf[360:366] = b"Model\0"
    buf[400] = 1
    struct.pack_into("<i", buf, 401, -81)
    buf[405:408] = b"Sg\0"
    struct.pack_into("<iiHHI", buf, 512, -112, 0, 0, 12, 1)
    struct.pack_into("<Iii", buf, 528, 2, -132, 24)
    buf[560:566] = b"value\0"
    binary.data = bytes(buf)
    model = binary.fields()[0]
    assert model["type"]["substituted_mangling"] == "3App5ModelVSg"
    assert model["fields"][0]["name"] == "value"
    assert model["fields"][0]["type"]["references"][0]["target"]["qualified_name"] == "App.Model"
    absolute = bytearray(binary.data)
    absolute[600:612] = b"\x18\0\0\0\0\0\0\0\0Sg\0"
    binary.data = bytes(absolute)
    assert binary.typeref(600)["raw_hex"] == absolute[600:611].hex()
    assert binary.typeref(600)["symbolic_rendering"] == "<symbolic:24>Sg"
    parent_fixture = bytearray(binary.data)
    struct.pack_into("<i", parent_fixture, 324, 377)
    # Chained on-disk pointer is deliberately not a usable absolute address.
    struct.pack_into("<Q", parent_fixture, 700, 0x10000000000100)
    binary.data = bytes(parent_fixture)
    binary.fixups = {0x1000002BC: {"kind": "rebase", "target": "0x100000100"}}
    assert binary.context(320)["qualified_name"] == "App.Model"
    assert binary.relative(324, True) == 256
    print("Swift reflection self-test passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("binary", type=Path, nargs="?")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    if args.binary:
        if args.output is None:
            parser.error("--output is required with binary")
        result = extract(args.binary)
        args.output.write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result["counts"]))
    elif not args.self_test:
        parser.error("provide binary or --self-test")


if __name__ == "__main__":
    main()
