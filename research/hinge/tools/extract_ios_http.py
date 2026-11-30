#!/usr/bin/env python3
"""Recover bounded HTTP evidence from the supplied decrypted arm64 Hinge Mach-O.

No app execution, device, credentials, server calls or third-party modules.
Swift protocol conformances establish capabilities; strings alone do not.
"""

import argparse
import bisect
import collections
import hashlib
import json
import re
import struct
from pathlib import Path
from urllib.parse import urlsplit


METHODS = {
    "Gettable": "GET", "Postable": "POST", "Puttable": "PUT",
    "Patchable": "PATCH", "Deleteable": "DELETE", "Deletable": "DELETE",
}
FAMILIES = set("appeal attestation auth authz basic basics block blockedcontacts cdn codeval compatibility config configs connection consent content convotips dlp endorsement ephemeral_prompts fauthn flag flow freshstart idverification identity inappnotifications like likelimit login message metric notification notifications offers orbit preference preferences profilestate prompts rate rec reset-onboarding reset-user-interactions selfieverification set-split-treatment standouts statement store user wemet whatworks".split())
SINGLE_ROUTES = {"/appeal", "/prompts", "/likelimit", "/freshstart", "/identity", "/selfieverification", "/configs"}
AUDITED_BINARY_SHA256 = "5b2617a420359f9ecb16fa7c5919f306ff305d9658a05c4cb0e637289089038a"


def u32(data, off):
    return struct.unpack_from("<I", data, off)[0]


def signed(value, bits):
    return value - (1 << bits) if value & (1 << (bits - 1)) else value


class MachO:
    def __init__(self, data):
        self.data = data
        if data[:4] != b"\xcf\xfa\xed\xfe":
            raise ValueError("Expected thin little-endian 64-bit Mach-O")
        self.sections = []
        self.function_starts = []
        self.encryption = []
        starts = None
        pos = 32
        for _ in range(u32(data, 16)):
            cmd, size = struct.unpack_from("<II", data, pos)
            if size < 8 or pos + size > len(data):
                raise ValueError("Invalid load command")
            if cmd == 0x19:
                seg = data[pos+8:pos+24].rstrip(b"\0").decode()
                vm, _, fileoff, _ = struct.unpack_from("<QQQQ", data, pos+24)
                if seg == "__TEXT":
                    self.base = vm - fileoff
                for j in range(u32(data, pos+64)):
                    p = pos+72+80*j
                    name = data[p:p+16].rstrip(b"\0").decode()
                    addr, length, offset = struct.unpack_from("<QQI", data, p+32)
                    self.sections.append({"segment": seg, "name": name, "address": addr, "size": length, "offset": offset})
            elif cmd == 0x2C:
                off, size_, ident = struct.unpack_from("<III", data, pos+8)
                self.encryption.append({"cryptoff": off, "cryptsize": size_, "cryptid": ident})
            elif cmd == 0x26:
                starts = struct.unpack_from("<II", data, pos+8)
            pos += size
        if any(x["cryptid"] for x in self.encryption):
            raise ValueError("Encrypted code; cannot claim recoverable instruction evidence")
        if starts is None:
            raise ValueError("LC_FUNCTION_STARTS is required for the bounded code associations")
        cur = self.base
        value = shift = 0
        for byte in data[starts[0]:sum(starts)]:
            value |= (byte & 127) << shift
            if byte & 128:
                shift += 7
            else:
                if value == 0:
                    break
                cur += value
                self.function_starts.append(cur)
                value = shift = 0
        self.text = next(s for s in self.sections if s["name"] == "__text")

    def file_offset(self, address):
        for s in self.sections:
            if s["address"] <= address < s["address"]+s["size"]:
                return s["offset"]+address-s["address"]
        raise ValueError(hex(address))

    def cstring(self, address):
        try:
            off = self.file_offset(address)
            end = self.data.index(0, off, min(len(self.data), off+1024))
            value = self.data[off:end].decode("ascii")
            return value if value and all(32 <= ord(c) < 127 for c in value) else None
        except (ValueError, UnicodeDecodeError):
            return None

    def function(self, address):
        idx = bisect.bisect_right(self.function_starts, address)-1
        return self.function_starts[idx] if idx >= 0 else None


def path_candidate(value):
    if not value or len(value) > 180 or any(c in value for c in " \n\t:?@#%"):
        return False
    raw = value.strip("/")
    return raw.split("/")[0] in FAMILIES and re.fullmatch(r"[a-zA-Z0-9_./{}-]+", raw) is not None


def small_string(a, b):
    length = (b >> 56) & 15
    if b >> 60 != 14 or not 0 < length <= 15:
        return None
    raw = struct.pack("<QQ", a, b)[:length]
    try:
        value = raw.decode("ascii")
        return value if all(32 <= ord(c) < 127 for c in value) else None
    except UnicodeDecodeError:
        return None


def normalized_route(path):
    return re.sub(r"/\{[^}]+\}", "", path)


def classify_route(path):
    if path.startswith("/auth/") and path.rsplit("/", 1)[-1] in {"internal-error", "invalid-oauth-client-id", "network-request-failed"}:
        return "non_route_sdk_error_identifier"
    if path.count("/") == 1 and path not in SINGLE_ROUTES:
        return "ambiguous_single_component_or_dynamic_prefix"
    return "path_literal_candidate_not_independently_callable"


def scan_bundle(app):
    rows = []
    origins = collections.defaultdict(list)
    paths = sorted(p for p in app.rglob("*") if p.is_file())
    for path in paths:
        data = path.read_bytes()
        rel = str(path.relative_to(app))
        magic = data[:4]
        native = magic in (b"\xcf\xfa\xed\xfe", b"\xca\xfe\xba\xbe", b"\xca\xfe\xba\xbf")
        if native:
            rows.append({"path": rel, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()})
        for match in re.finditer(rb"https?://[A-Za-z0-9][A-Za-z0-9.:%_{}-]*", data):
            value = match.group().decode("ascii")
            try:
                parsed = urlsplit(value)
                host = parsed.hostname
            except ValueError:
                continue
            if host and "." in host:
                origin = parsed.scheme+"://"+parsed.netloc
                origins[origin].append({"path": rel, "file_offset": match.start(), "native": native})
    return {"files_scanned":len(paths),"mach_o_members":rows,"origin_candidates":[{"origin":key,"occurrences":value} for key,value in sorted(origins.items())],"limits":"String-only origins include SDK, documentation, examples, links, configuration and dynamic prefixes. Paths/query values are deliberately excluded; none of these origins alone establishes a callable route."}
def scan(macho):
    """Resolve literal ADRP+ADD references and adjacent MOV-wide Swift strings.

    Only consecutive, same-basic-block register materialization is accepted for
    small strings. Function co-location and one caller hop are explicitly weaker
    evidence than a witnessed method/type conformance.
    """
    data = macho.data
    funcs = collections.defaultdict(lambda: {"refs": [], "small_strings": [], "calls": []})
    text = macho.text
    regs = {}
    pages = {}
    current = None
    for off in range(text["offset"], text["offset"]+text["size"], 4):
        pc = text["address"]+off-text["offset"]
        fn = macho.function(pc)
        if fn != current:
            regs.clear()
            pages.clear()
            current = fn
        ins = u32(data, off)
        rd = ins & 31
        if ins & 0x9F000000 == 0x90000000:
            imm = ((ins >> 29) & 3) | (((ins >> 5) & 0x7FFFF) << 2)
            pages[rd] = ((pc & ~4095)+(signed(imm, 21) << 12), pc)
        elif ins & 0xFFC00000 == 0x91000000:
            rn = (ins >> 5) & 31
            if rn in pages and 0 < pc-pages[rn][1] <= 8:
                target = pages[rn][0]+((ins >> 10) & 4095)
                funcs[fn]["refs"].append({"instruction_address": pc, "target_address": target})
                pages[rd] = (target, pc)
            else:
                pages.pop(rd, None)
        else:
            # Instructions such as LDP can overwrite multiple registers. Only a
            # contiguous ADRP/ADD sequence establishes a usable page reference.
            pages.clear()
        if ins & 0xFF800000 == 0xD2800000:  # MOVZ Xd
            shift = ((ins >> 21) & 3)*16
            regs[rd] = (((ins >> 5) & 65535) << shift, pc, pc)
        elif ins & 0xFF800000 == 0xF2800000 and rd in regs:  # MOVK Xd
            value, start, last = regs[rd]
            if pc-last <= 24:
                shift = ((ins >> 21) & 3)*16
                value = (value & ~(65535 << shift)) | (((ins >> 5) & 65535) << shift)
                regs[rd] = (value, start, pc)
            else:
                regs.pop(rd)
        else:
            # Unknown writes (including paired loads) can affect more than Rd.
            # Only contiguous MOV-wide sequences establish these small strings.
            if ins & 0xFF800000 != 0xD2800000:
                regs.clear()
        for left in (rd-1, rd):
            if left in regs and left+1 in regs:
                a, st, last = regs[left]
                b, st2, last2 = regs[left+1]
                if max(last,last2)-min(st,st2) <= 64:
                    value = small_string(a,b)
                    if value:
                        item = {"value": value, "instruction_address": min(st,st2), "end_instruction_address": max(last,last2), "register_pair": [left,left+1]}
                        if item not in funcs[fn]["small_strings"]:
                            funcs[fn]["small_strings"].append(item)
        if ins & 0xFC000000 == 0x94000000:
            target = pc+4*signed(ins & 0x3FFFFFF, 26)
            funcs[fn]["calls"].append({"instruction_address": pc,"target_address": target})
            regs.clear()
            pages.clear()
        elif ins & 0x7C000000 == 0x14000000 or ins & 0xFF000010 == 0x54000000 or ins & 0x7E000000 in (0x34000000,0x36000000) or ins & 0xFE000000 == 0xD6000000:
            regs.clear()
            pages.clear()
    return funcs


def self_test():
    assert signed(0x1FFFFF,21) == -1
    assert small_string(int.from_bytes(b"rec/v2\0\0","little"),0xE600000000000000) == "rec/v2"
    assert small_string(0,0) is None
    assert path_candidate("auth/sms/v2") and path_candidate("/user/v3/public")
    assert not path_candidate("https://example.com/key") and not path_candidate("Hinge/Foo.swift")
    assert normalized_route("/like/subject/{subjectId}") == "/like/subject"
    assert classify_route("/message") == "ambiguous_single_component_or_dynamic_prefix"
    assert classify_route("/auth/internal-error") == "non_route_sdk_error_identifier"
    # A complete synthetic Mach-O exercises load commands, ULEB function starts
    # and the production scanner on a tiny arm64 Swift-small-string routine.
    words = [0xD28CAE40,0xF2A5EC60,0xF2C64EC0,0xD2800001,0xF2FCC001,0xD65F03C0]
    data = bytearray(548)
    struct.pack_into("<8I", data, 0, 0xFEEDFACF,0x100000C,0,2,2,168,0,0)
    struct.pack_into("<II16sQQQQIIII",data,32,0x19,152,b"__TEXT",0x100000000,0x2000,0,len(data),5,5,1,0)
    struct.pack_into("<16s16sQQIIIIIIII",data,104,b"__text",b"__TEXT",0x100001000,len(words)*4,512,2,0,0,0,0,0,0)
    struct.pack_into("<4I",data,184,0x26,16,544,3)
    struct.pack_into("<6I",data,512,*words)
    data[544:547] = bytes([0x80,0x20,0])
    parsed = MachO(bytes(data))
    assert parsed.function_starts == [0x100001000]
    assert parsed.file_offset(0x100001004) == 516
    found = scan(parsed)
    assert any(s["value"] == "rec/v2" for s in found[0x100001000]["small_strings"])
    for page,clobber,add in ((0x90000008,0xF9400108,0x91008100), (0x90000008,0xD63F0120,0x91008100), (0x90000009,0xA94027E8,0x91008120)):  # LDR, BLR, LDP
        stale = bytearray(data)
        struct.pack_into("<6I", stale, 512,page,clobber,add,0xD65F03C0,0xD65F03C0,0xD65F03C0)
        assert not scan(MachO(bytes(stale)))[0x100001000]["refs"]
    print("iOS HTTP extractor self-checks passed")


def write_report(result, target):
    s = result["summary"]
    lines = [
        "# IPA HTTP evidence and Rust coverage — 7 November 2026", "",
        "This is the HTTP appendix to the [focused implementation status](ipa-api-audit-2026-11-07.md). "
        "The supplied IPA identifies itself as **iOS 10.6.0/build 11691**. It is older than the Android "
        "10.11.0 artifact and the recorded iOS traffic. Static evidence is kept separate from traffic and Rust implementation.", "",
        "## What was recovered", "",
        f"- **{s['endpoint_types']} retained `Networking.Endpoint` types** and **{s['explicit_method_capabilities']} explicit method capabilities** from Swift protocol-conformance records. These are capabilities, not a count of calls observed at runtime. This is a different unit from Android's Retrofit declarations, despite the coincidentally equal 191 totals.",
        f"- **{s['route_candidates']} distinct route/prefix/error-name candidates**, including **{s['route_like_literals_excluding_ambiguous_prefixes_and_sdk_error_names']} route-like literals** after separating ambiguous one-component prefixes and SDK error names. Long C strings and short Swift strings embedded in ARM64 MOV instructions are both covered.",
        f"- **{s['endpoint_types_with_code_route_association']} endpoint types** have a bounded code association with a route candidate. Full data flow is not claimed; each association retains constructor/caller/witness addresses for review.",
        f"- Every **{s['rust_documented_operations']} documented Rust operation** is listed below. **{s['rust_http_operations_with_ipa_literal_or_prefix']} HTTP operations** have an IPA literal/prefix; **{s['rust_http_operations_without_ipa_literal_or_prefix']} HTTP operation** has none in this extraction. The four gRPC operations are audited separately.",
        f"- The Android backlog still contains **{s['android_operations_without_documented_rust_operation']} method/path pairs without a documented Rust operation**; **{s['android_undocumented_operations_with_ipa_literal_or_prefix']}** have a corresponding IPA literal/prefix. This is route corroboration across different versions, not proof that Android request bodies apply to iOS.", "",
        "The [machine-readable catalogue](captures/ios-ipa-2026-11-07.http-api.json) contains every endpoint type, conformance offset, route candidate, code association, Rust comparison, Android backlog entry, and bundle URL-origin candidate. "
        "The [model appendix](ipa-models-2026-11-07.md) records recoverable field/type evidence; field names are not silently promoted to JSON contracts.", "",
        "`cryptid` is zero for the main executable. The IPA's modified signature fails local verification, so this report identifies the supplied artifact by hash and does not assert that it is an unmodified official release. "
        "No app execution, server request, startup replay, message send, or account mutation was performed.", "",
        "## Already implemented: each documented Rust operation", "",
        "`typed` means an existing Rust helper. `internal_and_raw` and `raw_documentation_only` retain their narrower meaning. "
        "A literal/protocol match corroborates a route family. It does not certify request defaults, query construction, authorization, nested models, response transformations, or platform proof.", "",
        "| Rust operation | Rust surface | IPA evidence | Android / original 04:14:14 HAR evidence |", "| --- | --- | --- | --- |",
    ]
    for op in result["rust_operations"]:
        if op["ipa_route_status"] == "grpc_see_chat_audit":
            evidence = "See [chat contracts](ipa-chat-contracts-2026-11-07.md)"
        elif op["ipa_route_status"] == "not_found_by_extractor":
            evidence = "Not found; IPA retains `/user/v2/usertraits` instead"
        else:
            evidence = "Dynamic prefix literal" if op["ipa_path_is_dynamic_prefix"] else "Path literal"
            if op["ipa_matching_method_capability_types"]:
                evidence += "; matching method capability + bounded code association"
            else:
                evidence += "; method/body not established by this match"
        if op["android_declaration_ids"]:
            prior = "Android declaration"
        elif op["path"].startswith("/chat.v1."):
            prior = "Android schema + captured RPC"
        else:
            prior = "No retained Android declaration"
        prior += f"; {op['ios_recorded_call_count']} recorded iOS call(s)"
        lines.append(f"| `{op['method']} {op['path']}` | `{op['rust_surface']}` | {evidence} | {prior} |")
    lines += ["", "Specific conclusions:", "",
        "- `/like/subject` and `ApiCore.LikeEndpoint` supply iOS static evidence for the route family that the Android audit could not locate. The subject-ID augmentation, HTTP method, query/body, and response are not certified merely by that prefix.",
        "- `/user/v2/traits` remains uncorroborated. The IPA also retains `ApiCore.UserTraitsEndpoint`, an explicit GET capability, and `/user/v2/usertraits`. No speculative Rust route replacement was made.",
        "- `POST /identity/install` is a typed conditional registration flow: fresh clients register immediately before OTP; known installations skip it. The [later reinstall HAR](ios-reinstall-capture-2026-11-06.md) supplies direct traffic evidence beyond the original HAR counts in this table. `POST /flag/textreview` remains an internal/raw facility. Generic arbitrary-path access does not count as implementing the remaining app APIs.",
        "- SMS initiation body construction explicitly uses `deviceId` and `phoneNumber`; the inspected dictionary is allocated with two entries. The SMS verification routine builds `deviceId`, `installId`, `phoneNumber`, `otp` with four entries; separate sign-in and linked/action branches retain different method tags, consistent with the endpoint's POST and PUT capabilities. The recommendation caller builds `activeToday`, `filterCircleMembers`, `newHere`, `playerId` and conditionally `genderPrefId`, then handles `If-None-Match`. Exact reviewed instruction ranges are retained in the JSON observations. Other optional/configuration branches still require their own evidence.",
        "- The older IPA contains legacy chat HTTP and Sendbird integration alongside the newer native stack. Its retention does not justify restoring the removed Rust Sendbird client or making `/message/authenticate` part of every startup.", "",
        "## Remaining work: retained app endpoint capabilities", "",
        "This exhaustive static-type table records method-specific protocol conformances and code-associated path candidates. "
        "`Not resolved` means the extractor did not establish a route association for that nominal type, not that no route exists. "
        "An endpoint with no method-specific protocol can still use generic builders with explicit parameters; `not recovered` is not an unsupported-method claim. "
        "Paths marked by code association must be reviewed with the recorded addresses before treating every method/path combination as an exact contract. Retained fake-auth/admin/testing endpoint types do not establish production availability. "
        "The current Rust association column identifies overlap with documented operations only; it is not a parity pass.", "",
        "| Retained endpoint type (`ApiCore.`) | Explicit capabilities | Code-associated path candidate(s) | Documented Rust route overlap |", "| --- | --- | --- | --- |",
    ]
    for endpoint in result["endpoints"]:
        methods = ", ".join(m["method"] for m in endpoint["method_capabilities"]) or "Not recovered"
        paths = sorted({a["path"] for a in endpoint["route_associations"]})
        overlap = endpoint["rust_status"].startswith("associated_")
        lines.append(f"| `{endpoint['type'].removeprefix('ApiCore.')}` | {methods} | {', '.join('`'+p+'`' for p in paths) or 'Not resolved'} | {'Existing documented route; inspect subset' if overlap else 'Not automatically established'} |")
    assigned = {a["path"] for e in result["endpoints"] for a in e["route_associations"]}
    unassigned = [r for r in result["route_candidates"] if r["classification"] == "path_literal_candidate_not_independently_callable" and r["path"] not in assigned]
    lines += ["", "### Additional route literals without an endpoint association", "",
        "These remain documented evidence candidates. Their HTTP method/body and exact construction have not been assigned from spelling alone.", "",
        "| Literal / possible dynamic prefix | Literal/code provenance |", "| --- | --- |",
    ]
    for row in unassigned:
        addresses = [hex(e["file_offset"]) for e in row["literal_evidence"]]
        addresses += [hex(e["function_address"]) for e in row["code_evidence"]]
        lines.append(f"| `{row['path']}` | `{', '.join(dict.fromkeys(addresses))}` |")
    lines += ["", "## Direct, dynamic, SDK and resource limits", "",
        f"The bundle string sweep covers **{len(result['bundle_scan']['mach_o_members'])} Mach-O members** (main executable, notification extension and bundled libraries/frameworks) and **{result['bundle_scan']['files_scanned']} total extracted files** for URL-origin candidates. "
        "The origin inventory includes documentation/example hosts, web links, telemetry, authentication, media and SDK strings. Origins alone are not API calls. Paths/query values are excluded from that inventory to avoid publishing embedded SDK identifiers or keys.", "",
        "The Swift-type catalogue covers retained first-party endpoint abstractions, not every possible direct URLSession/SDK operation. Dynamic base URLs, feature flags, signed upload/download URLs, runtime paths, SDK internals, conditional payload dictionaries, extension-triggered work and server-directed flows can add behavior. "
        "The IPA is an older version and static retention does not establish current activation or server acceptance. The [Android catalogue](android-http-api-2026-11-06.md) supplies additional first-party and direct/native candidates without treating them as iOS facts.", "",
        "## Reproduce", "",
        "First run the shared Swift extractor documented in the [chat report](ipa-chat-contracts-2026-11-07.md) against the privately extracted `Hinge` executable. Then run:", "",
        "```sh", "rtk proxy python3 research/hinge/tools/extract_ios_http.py --self-test",
        "rtk proxy python3 research/hinge/tools/extract_ios_http.py --binary /private/path/Hinge.app/Hinge --reflection /private/path/swift-fields.json --output research/hinge/captures/ios-ipa-2026-11-07.http-api.json --report research/hinge/ipa-http-api-2026-11-07.md", "```", "",
        "The extractor uses only Python's standard library. It hashes inputs, verifies a thin little-endian 64-bit Mach-O, refuses encrypted code, reads function starts, examines literal ARM64 ADRP/ADD and MOV-wide patterns, and joins existing public Android/Rust evidence. "
        "Its bounded pattern checks are not a general ARM64 emulator or complete Swift decompiler. Unresolved routes, dynamic payloads and possible associations are deliberately retained as limits.", "",
    ]
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text("\n".join(lines))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binary", type=Path)
    parser.add_argument("--reflection", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--rust-parity", type=Path, default=Path("research/hinge/captures/android-2026-11-06.rust-parity.json"))
    parser.add_argument("--android-http", type=Path, default=Path("research/hinge/captures/android-2026-11-06.http-api.json"))
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    if not all((args.binary,args.reflection,args.output)):
        parser.error("--binary, --reflection, and --output are required")
    macho = MachO(args.binary.read_bytes())
    reflection = json.loads(args.reflection.read_text())
    binary_sha256 = hashlib.sha256(macho.data).hexdigest()
    if binary_sha256 != AUDITED_BINARY_SHA256:
        raise ValueError("This audit includes build-specific reviewed offsets and requires the supplied Hinge 10.6.0/11691 binary")
    if reflection.get("source_sha256") != binary_sha256:
        raise ValueError("Swift reflection input does not match the selected Mach-O")
    funcs = scan(macho)
    conforms = [c for c in reflection["conformances"] if c.get("protocol",{}).get("qualified_name","").startswith("Networking.")]
    bytype = collections.defaultdict(list)
    bywit = {}
    for c in conforms:
        name = c.get("type",{}).get("qualified_name")
        if name and c.get("witness_table_address"):
            bytype[name].append(c)
            bywit[c["witness_table_address"]] = c
    endpoints = []
    endpoint_witnesses = {}
    for name, conformances in bytype.items():
        e = next((c for c in conformances if c["protocol"]["qualified_name"] == "Networking.Endpoint"),None)
        if e:
            methods = [c for c in conformances if c["protocol"]["name"] in METHODS]
            entry = {"type": name, "type_descriptor_offset":e["type"]["offset"], "endpoint_conformance_offset":e["offset"], "endpoint_witness_offset":e["witness_table_offset"], "method_capabilities":[{"method":METHODS[c["protocol"]["name"]],"protocol":c["protocol"]["qualified_name"],"conformance_offset":c["offset"],"witness_offset":c["witness_table_offset"]} for c in methods]}
            endpoints.append(entry)
            for c in [e]+methods:
                endpoint_witnesses[c["witness_table_address"]] = name
    literals = {}
    for s in macho.sections:
        if s["name"] != "__cstring":
            continue
        start = s["offset"]
        for m in re.finditer(rb"[ -~]{3,}",macho.data[start:start+s["size"]]):
            value = m.group().decode()
            if path_candidate(value):
                addr = s["address"]+m.start()
                literals[addr] = {"value":value,"file_offset":start+m.start(),"address":addr}
    candidates = collections.defaultdict(lambda:{"literal_evidence":[],"code_evidence":[],"endpoint_associations":[]})
    for addr,lit in literals.items():
        candidates["/"+lit["value"].strip("/")]["literal_evidence"].append(lit)
    fnroutes = collections.defaultdict(set)
    fnendpoints = collections.defaultdict(set)
    callers = collections.defaultdict(set)
    for fn,data in funcs.items():
        for ref in data["refs"]:
            if ref["target_address"] in endpoint_witnesses:
                fnendpoints[fn].add(endpoint_witnesses[ref["target_address"]])
            if ref["target_address"] in literals:
                route = "/"+literals[ref["target_address"]]["value"].strip("/")
                fnroutes[fn].add(route)
                candidates[route]["code_evidence"].append({"kind":"adrp_add_cstring","function_address":fn,**ref})
        for small in data["small_strings"]:
            if path_candidate(small["value"]):
                route = "/"+small["value"].strip("/")
                fnroutes[fn].add(route)
                candidates[route]["code_evidence"].append({"kind":"swift_small_string_mov_wide","function_address":fn,**small})
        for call in data["calls"]:
            callers[call["target_address"]].add(fn)
    endpoint_routes = collections.defaultdict(list)
    for fn,routes in fnroutes.items():
        routes = {r for r in routes if classify_route(r) == "path_literal_candidate_not_independently_callable"}
        if len(routes) != 1:
            continue
        route = next(iter(routes))
        direct = fnendpoints[fn]
        if len(direct) == 1:
            name = next(iter(direct))
            assoc = {"endpoint":name,"kind":"unique_function_colocation","route_function_address":fn,"witness_function_address":fn}
            candidates[route]["endpoint_associations"].append(assoc)
            endpoint_routes[name].append({"path":route,**assoc})
        for caller in callers[fn]:
            if len(fnendpoints[caller]) == 1:
                name = next(iter(fnendpoints[caller]))
                assoc = {"endpoint":name,"kind":"unique_caller_witness_colocation","route_function_address":fn,"witness_function_address":caller}
                candidates[route]["endpoint_associations"].append(assoc)
                endpoint_routes[name].append({"path":route,**assoc})
            # Multiple requests may be constructed in distinct branches of a
            # coroutine. Preserve a tightly bounded following-witness candidate
            # separately; this is not a substitute for control/data-flow review.
            for call in funcs[caller]["calls"]:
                if call["target_address"] != fn:
                    continue
                nearby = [(r["instruction_address"],endpoint_witnesses[r["target_address"]]) for r in funcs[caller]["refs"] if r["target_address"] in endpoint_witnesses and 0 < r["instruction_address"]-call["instruction_address"] <= 96]
                names = {n for _,n in nearby}
                if len(names) == 1:
                    name = next(iter(names))
                    assoc = {"endpoint":name,"kind":"following_caller_witness_within_96_bytes","route_function_address":fn,"witness_function_address":caller,"route_constructor_call_address":call["instruction_address"],"witness_reference_address":min(p for p,_ in nearby)}
                    candidates[route]["endpoint_associations"].append(assoc)
                    endpoint_routes[name].append({"path":route,**assoc})
    for e in endpoints:
        e["route_associations"] = endpoint_routes[e["type"]]
    rust = json.loads(args.rust_parity.read_text())["operations"]
    route_index = {path:{"path":path,"classification":classify_route(path),**v} for path,v in candidates.items()}
    operations = []
    for op in rust:
        route = normalized_route(op["path"])
        found = route_index.get(route)
        assoc = found["endpoint_associations"] if found else []
        caps = [e for e in endpoints if e["type"] in {a["endpoint"] for a in assoc} and op["method"] in {m["method"] for m in e["method_capabilities"]}]
        chat = op["path"].startswith("/chat.v1.")
        operations.append({"method":op["method"],"path":op["path"],"rust_surface":op["surface"],"rust_source":op["rust_source"],"ios_recorded_call_count":op["ios_recorded_call_count"],"ipa_route_status":"grpc_see_chat_audit" if chat else "literal_or_prefix_present" if found else "not_found_by_extractor","ipa_route_literal":route if found else None,"ipa_path_is_dynamic_prefix":found is not None and route != op["path"],"ipa_endpoint_associations":assoc,"ipa_matching_method_capability_types":[e["type"] for e in caps],"body_response_status":"Not certified by a path/protocol match; see model, chat, transport and capture evidence.","android_declaration_ids":op.get("android_declaration_ids",[])})
    rust_keys = {(o["method"],normalized_route(o["path"])) for o in rust}
    android_rows = []
    android = json.loads(args.android_http.read_text())
    for method,path in sorted({(c["method"],c["path"]) for c in android["calls"]}):
        route = normalized_route(path)
        if (method,route) not in rust_keys:
            android_rows.append({"method":method,"path":path,"ipa_literal_or_prefix_present":route in route_index,"ipa_route_literal":route if route in route_index else None,"status":"No documented Rust operation; generic raw requests do not count as typed modernization.","scope":"IPA route evidence is independent of Android method/body evidence; platform and version differences remain possible."})
    used_types = {a["endpoint"] for o in operations for a in o["ipa_endpoint_associations"]}
    for e in endpoints:
        e["rust_status"] = "associated_with_documented_rust_route_not_full_parity" if e["type"] in used_types else "no_automatically_established_documented_rust_route_binding"
    observations = [
        {"operation":"POST /auth/sms/v2/initiate","kind":"manually reviewed dictionary construction","keys":["deviceId","phoneNumber"],"dictionary_entry_count":2,"instruction_ranges":[[0x1014B5B9C,0x1014B5BB8],[0x1014B5BEC,0x1014B5C08]],"entry_count_instruction":0x1014B5C50,"limit":"Actual runtime values and all platform/configuration selections are not established by static construction."},
        {"operation_family":"/auth/sms/v2","kind":"manually reviewed dictionary construction and alternate branches","keys":["deviceId","installId","phoneNumber","otp"],"dictionary_entry_count":4,"instruction_ranges":[[0x1014B4AFC,0x1014B4B18],[0x1014B4B4C,0x1014B4B68],[0x1014B4B74,0x1014B4B94],[0x1014B4BA0,0x1014B4BB8]],"entry_count_instruction":0x1014B4BF4,"sign_in_method_tag_instruction":0x1014B4AA8,"sign_in_method_tag":3,"linked_action_method_tag_instruction":0x1014B491C,"linked_action_method_tag":4,"retained_endpoint_method_capabilities":["POST","PUT"],"limit":"The request family is not collapsed into one mandatory method/sequence; runtime action/configuration selects a branch."},
        {"operation":"POST /rec/v2","kind":"manually reviewed dictionary construction","keys":["activeToday","filterCircleMembers","newHere","playerId"],"conditional_keys":["genderPrefId"],"instruction_ranges":[[0x10127A178,0x10127A2D4]],"conditional_header":"If-None-Match","limit":"Branch coverage, stored state, runtime values and all later transformations require traffic; static constructor does not prove complete parity."},
    ]
    result = {"artifact":"co.hinge.mobile.ios 10.6.0 / 11691","ipa_sha256":"ebc32f07074f4e1c9f60352cc0e9c1bd80e7f70ff92bbad54da32a3ea158dee4","binary_sha256":hashlib.sha256(macho.data).hexdigest(),"extractor_sha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),"reflection_sha256":hashlib.sha256(args.reflection.read_bytes()).hexdigest(),"rust_parity_input_sha256":hashlib.sha256(args.rust_parity.read_bytes()).hexdigest(),"android_http_input_sha256":hashlib.sha256(args.android_http.read_bytes()).hexdigest(),"scope":"offline static capabilities, path literals and bounded code associations; no app execution or Hinge requests","encryption":macho.encryption,"summary":{"function_starts":len(macho.function_starts),"networking_conformances":len(conforms),"endpoint_types":len(endpoints),"explicit_method_capabilities":sum(len(e["method_capabilities"]) for e in endpoints),"route_candidates":len(candidates),"route_like_literals_excluding_ambiguous_prefixes_and_sdk_error_names":sum(classify_route(p)=="path_literal_candidate_not_independently_callable" for p in candidates),"endpoint_types_with_code_route_association":sum(bool(e["route_associations"]) for e in endpoints),"rust_documented_operations":len(operations),"rust_http_operations_with_ipa_literal_or_prefix":sum(o["ipa_route_status"]=="literal_or_prefix_present" for o in operations),"rust_http_operations_without_ipa_literal_or_prefix":sum(o["ipa_route_status"]=="not_found_by_extractor" for o in operations),"android_operations_without_documented_rust_operation":len(android_rows),"android_undocumented_operations_with_ipa_literal_or_prefix":sum(o["ipa_literal_or_prefix_present"] for o in android_rows)},"limitations":["Swift conformance proves a retained method capability, not that a feature/account calls it or a server accepts it.","Function co-location and one direct caller hop are associations rather than full control/data-flow proof; inspect recorded addresses before treating a route/method binding as established.","MOV-wide recovery covers bounded literal patterns; dynamically constructed paths, runtime payloads, compiler folding, native SDK internals and other encodings can remain unknown.","A path prefix or string-only candidate is not a complete callable endpoint. No request body or response schema is inferred from spelling or Android alone.","Endpoint types without a method-specific conformance can still use generic endpoint builders with explicit parameters; absence of Gettable/Postable does not prove the method is unsupported."],"manually_reviewed_observations":observations,"endpoints":sorted(endpoints,key=lambda e:e["type"]),"route_candidates":[route_index[path] for path in sorted(route_index)],"rust_operations":operations,"android_operations_without_documented_rust_operation":android_rows,"bundle_scan":scan_bundle(args.binary.parent)}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,indent=2)+"\n")
    if args.report:
        write_report(result,args.report)
    print(json.dumps(result["summary"],indent=2))


if __name__ == "__main__":
    main()
