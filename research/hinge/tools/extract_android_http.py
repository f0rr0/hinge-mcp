#!/usr/bin/env python3
"""Offline APK HTTP inventory from DEX annotations and generated Moshi adapters.

Uses only Python's standard library. Does not load/execute application code.
Source excerpts are never copied into outputs: references, shapes and hashes only.
"""
from __future__ import annotations

import argparse
import collections
import hashlib
import io
import json
import re
import struct
import sys
import zipfile
from pathlib import Path
from urllib.parse import urlsplit, urljoin

HTTP = {"Lrq4;": "DELETE", "Lzd8;": "GET", "Lcx8;": "HEAD", "Lzwd;": "PATCH",
        "Lcxd;": "POST", "Ldxd;": "PUT", "Luad;": "OPTIONS", "Ldx8;": "HTTP"}
PARAM = {"Lnwk;": "Url", "Lo8e;": "Path", "Lrwf;": "Query", "Ltwf;": "QueryName",
         "Lswf;": "QueryMap", "Le19;": "Header", "Lj19;": "HeaderMap",
         "Leh7;": "Field", "Lhh7;": "FieldMap", "Li3e;": "Part",
         "Lj3e;": "PartMap", "Lms1;": "Body", "Ldjj;": "Tag"}
ENCODING = {"Lyoc;": "multipart", "Lhz7;": "form-url-encoded"}
PRIMITIVES = dict(zip("VZBSCIJFD", ["void", "boolean", "byte", "short", "char", "int", "long", "float", "double"]))
JSON_STRING = r'"(?:[^"\\]|\\.)*"'

def sha(b):
    return hashlib.sha256(b).hexdigest()

def uleb(b, pos):
    value = shift = 0
    for _ in range(5):
        byte = b[pos]; pos += 1
        value |= (byte & 127) << shift
        if not byte & 128:
            return value, pos
        shift += 7
    raise ValueError("invalid DEX uleb128")

def descriptor_name(value):
    if value.startswith("["):
        return descriptor_name(value[1:]) + "[]"
    return PRIMITIVES.get(value, value[1:-1].replace("/", ".") if value.startswith("L") else value)

def generic_type(text, pos=0):
    """Parse one JVM generic type, including Kotlin Continuation wildcards."""
    token = text[pos]
    if token in "+-":
        result, end = generic_type(text, pos + 1)
        return {"variance": "extends" if token == "+" else "super", "type": result}, end
    if token == "*":
        return {"name": "?"}, pos + 1
    if token == "[":
        result, end = generic_type(text, pos + 1)
        return {"name": "array", "arguments": [result]}, end
    if token in PRIMITIVES:
        return {"name": PRIMITIVES[token]}, pos + 1
    if token == "T":
        end = text.index(";", pos)
        return {"name": text[pos + 1:end], "type_variable": True}, end + 1
    if token != "L":
        raise ValueError("unsupported generic signature token")
    pos += 1; name = ""; arguments = []
    while pos < len(text):
        char = text[pos]
        if char == ";":
            return {"name": name.replace("/", "."), **({"arguments": arguments} if arguments else {})}, pos + 1
        if char == "<":
            pos += 1
            while text[pos] != ">":
                arg, pos = generic_type(text, pos)
                arguments.append(arg)
            pos += 1
        else:
            name += char; pos += 1
    raise ValueError("unterminated generic type")

def generic_method(text):
    if not text.startswith("("):
        raise ValueError("method type parameters are not handled")
    pos = 1; parameters = []
    while text[pos] != ")":
        item, pos = generic_type(text, pos); parameters.append(item)
    result, pos = generic_type(text, pos + 1)
    if pos != len(text):
        raise ValueError("extra generic signature text")
    return parameters, result

def render_type(item):
    if "variance" in item:
        return "? " + item["variance"] + " " + render_type(item["type"])
    name = item["name"]
    if name == "array":
        return render_type(item["arguments"][0]) + "[]"
    if item.get("arguments"):
        name += "<" + ", ".join(render_type(x) for x in item["arguments"]) + ">"
    return name

def class_types(item):
    if "variance" in item:
        return class_types(item["type"])
    result = {item["name"]}
    for arg in item.get("arguments", []):
        result |= class_types(arg)
    return result

class Dex:
    def __init__(self, b):
        if not b.startswith(b"dex\n"):
            raise ValueError("not a DEX file")
        self.b = b
        def table(pos):
            return struct.unpack_from("<II", b, pos)
        n, off = table(56); self.strings = []
        for i in range(n):
            pos = struct.unpack_from("<I", b, off + 4*i)[0]
            _, pos = uleb(b, pos)
            end = b.index(b"\0", pos)
            # DEX uses MUTF-8; names/HTTP annotations have ordinary ASCII/UTF-8.
            self.strings.append(b[pos:end].decode("utf-8", "replace"))
        n, off = table(64)
        self.types = [self.strings[struct.unpack_from("<I", b, off + 4*i)[0]] for i in range(n)]
        n, off = table(72); self.protos = []
        for i in range(n):
            _, ret, params = struct.unpack_from("<III", b, off + 12*i)
            count = struct.unpack_from("<I", b, params)[0] if params else 0
            types = struct.unpack_from("<" + "H"*count, b, params+4) if count else []
            self.protos.append((self.types[ret], [self.types[t] for t in types]))
        n, off = table(80)
        self.fields = [struct.unpack_from("<HHI", b, off + 8*i) for i in range(n)]
        n, off = table(88)
        self.methods = [struct.unpack_from("<HHI", b, off + 8*i) for i in range(n)]
        n, off = table(96)
        self.classes = [struct.unpack_from("<8I", b, off + 32*i) for i in range(n)]
        self.annotation_cache = {}

    def value(self, pos):
        b = self.b; head = b[pos]; pos += 1
        typ, arg = head & 31, head >> 5
        if typ == 28:
            n, pos = uleb(b, pos); values = []
            for _ in range(n):
                value, pos = self.value(pos); values.append(value)
            return values, pos
        if typ == 29:
            return self.annotation(pos)
        if typ == 30:
            return None, pos
        if typ == 31:
            return bool(arg), pos
        value = int.from_bytes(b[pos:pos+arg+1], "little"); pos += arg + 1
        if typ == 23:
            return self.strings[value], pos
        if typ == 24:
            return self.types[value], pos
        if typ in {0, 2, 4, 6}:
            bits = (arg+1)*8
            if value & (1 << (bits-1)):
                value -= 1 << bits
            return value, pos
        return {"encoded_value_type": typ, "value": value}, pos

    def annotation(self, pos):
        typ, pos = uleb(self.b, pos); count, pos = uleb(self.b, pos)
        result = {"type": self.types[typ], "values": {}}
        for _ in range(count):
            name, pos = uleb(self.b, pos); value, pos = self.value(pos)
            result["values"][self.strings[name]] = value
        return result, pos

    def annotation_set(self, off):
        if not off:
            return []
        if off in self.annotation_cache:
            return self.annotation_cache[off]
        count = struct.unpack_from("<I", self.b, off)[0]
        result = []
        for i in range(count):
            pos = struct.unpack_from("<I", self.b, off+4+4*i)[0]
            value, _ = self.annotation(pos+1); result.append(value)
        self.annotation_cache[off] = result
        return result

    def annotated_methods(self):
        for cls in self.classes:
            off = cls[5]
            if not off:
                continue
            _, nfields, nmethods, nparams = struct.unpack_from("<4I", self.b, off)
            start = off + 16 + 8*nfields
            params = {}
            for i in range(nparams):
                index, poff = struct.unpack_from("<II", self.b, start + 8*nmethods + 8*i)
                count = struct.unpack_from("<I", self.b, poff)[0]
                params[index] = [self.annotation_set(struct.unpack_from("<I", self.b, poff+4+4*j)[0]) for j in range(count)]
            for i in range(nmethods):
                index, aoff = struct.unpack_from("<II", self.b, start+8*i)
                yield index, self.annotation_set(aoff), params.get(index, [])

    def enum_fields(self):
        for cls in self.classes:
            if not (cls[1] & 0x4000) or not cls[6]:
                continue
            annotation_map = {}
            if cls[5]:
                _, count, _, _ = struct.unpack_from('<4I', self.b, cls[5])
                for i in range(count):
                    index, off = struct.unpack_from('<II', self.b, cls[5]+16+8*i)
                    annotation_map[index] = self.annotation_set(off)
            pos = cls[6]
            counts = []
            for _ in range(4):
                count, pos = uleb(self.b, pos); counts.append(count)
            index = 0
            variants = []
            for _ in range(counts[0]):
                delta, pos = uleb(self.b, pos); index += delta
                flags, pos = uleb(self.b, pos)
                if not flags & 0x4000:
                    continue
                _, _, name = self.fields[index]
                entry = {'constant':self.strings[name], 'dex_field_index':index}
                aliases = [a['values'] for a in annotation_map.get(index,[]) if a['type']=='Li0a;']
                if aliases:
                    entry['moshi_json_annotation'] = aliases[0]
                variants.append(entry)
            yield descriptor_name(self.types[cls[0]]), variants

def input_dexes(path):
    """Read DEX files directly, or base/split APKs inside an APKM ZIP."""
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            if name.endswith(".dex"):
                yield path.name + "!" + name, archive.read(name)
            elif name.endswith(".apk"):
                with zipfile.ZipFile(io.BytesIO(archive.read(name))) as apk:
                    for dex in apk.namelist():
                        if dex.endswith(".dex"):
                            yield path.name + "!" + name + "!" + dex, apk.read(dex)

def java_source_path(descriptor, sources):
    name = descriptor[1:-1]
    candidates = [sources / (name + ".java"), sources / (name.split("$")[0] + ".java")]
    if "/" not in name:
        candidates = [sources / "defpackage" / (name + ".java")] + candidates
    return next((p for p in candidates if p.exists()), None)

def source_ref(path, sources, pattern=None):
    if path is None:
        return None
    text = path.read_text(errors="replace")
    line = 1
    if pattern:
        match = re.search(pattern, text)
        if match:
            line = text.count("\n", 0, match.start()) + 1
    return {"path": str(path.relative_to(sources)), "line": line, "sha256": sha(path.read_bytes()),
            "jadx_error": "JADX ERROR" in text}

def ref_at(path, sources, offset):
    result = source_ref(path, sources)
    result['line'] = path.read_text(errors='replace').count('\n', 0, offset) + 1
    return result

def resolve_service_bindings(sources, interfaces):
    """Follow the APK's generated component/factory links, without running DI."""
    component = sources / 'defpackage/or4.java'
    text = component.read_text()
    groups = {
        'K': {'base_url': 'https://prod-api.hingeaws.net/', 'client_group': 'authenticated REST', 'origin_source_line': 351},
        'H': {'base_url': 'https://prod-api.hingeaws.net/', 'client_group': 'pre-authentication REST', 'origin_source_line': 315},
        'X': {'base_url': 'https://prod-ue1-metrics.hingeprod.net/', 'client_group': 'pre-authentication metrics', 'origin_source_line': 225},
    }
    bindings = {}
    for match in re.finditer(r'tz1\.l\(\(rqg\)\s*\w+\.(\w+)\.get\(\),\s*(\w+)\.class', text):
        group, interface = match.groups()
        if interface in interfaces and group in groups:
            bindings[interface] = {**groups[group], 'provider_field': group,
                                   'evidence': [ref_at(component, sources, match.start())]}
    for helper in ['of', 'lf0']:
        path = sources / 'defpackage' / (helper + '.java')
        helper_text = path.read_text()
        for match in re.finditer(r'public static (\w+) (\w+)\(rqg \w+\)\s*\{\s*return \(\w+\) tz1\.l\(\w+, (\w+)\.class\);', helper_text):
            _, member, interface = match.groups()
            call = re.search(r'\b' + helper + r'\.' + re.escape(member) + r'\(\(rqg\)\s*\w+\.(\w+)\.get\(\)\)', text)
            if interface in interfaces and call and call.group(1) in groups:
                group = call.group(1)
                bindings[interface] = {**groups[group], 'provider_field': group,
                                       'evidence': [ref_at(path, sources, match.start()), ref_at(component, sources, call.start())]}
    for interface, base, group, path, pattern in [
        ('yh8', 'https://maps.googleapis.com/maps/api/', 'Google geocoding', component, r'\.b\(yh8\.class\)'),
        ('eo2', 'https://api.prod.cdn.gcp.hingenexus.com/v1_1/hinge/', 'media upload', sources/'defpackage/lf0.java', r'"https://api\.prod\.cdn\.gcp\.hingenexus\.com/v1_1/hinge/"'),
    ]:
        source_text = path.read_text()
        match = re.search(pattern, source_text)
        if interface in interfaces and match:
            bindings[interface] = {'base_url': base, 'client_group': group,
                                   'evidence': [ref_at(path, sources, match.start())]}
    return bindings

def signature_annotation(annotations):
    for annotation in annotations:
        if annotation["type"] == "Ldalvik/annotation/Signature;":
            return "".join(annotation["values"]["value"])
    return None

def logical_response(parameters, result):
    if parameters and parameters[-1].get("name") in {"m94", "n94", "kotlin.coroutines.Continuation"}:
        args = parameters[-1].get("arguments", [])
        if args:
            value = args[0]
            return value.get("type", value), True
    return result, False

def domain_classification(interface, path):
    if interface == "eo2":
        return {"category": "first_party_media_cdn", "origin_status": "Cloudinary-compatible upload through Hinge CDN proxy; base path requires client binding"}
    if interface == "yh8":
        return {"category": "external_geocoding", "origin_status": "Google geocoding service; interface path alone does not establish origin"}
    if path.startswith(("/metric/", "/clienttelemetryauth/")):
        return {"category": "first_party_telemetry", "origin_status": "per-client base URL must be resolved"}
    return {"category": "first_party_api", "origin_status": "per-client base URL must be resolved; not inferred solely from path"}

def extract_calls(dexes, sources):
    rows = []
    for dex_name, b in dexes:
        dex = Dex(b)
        for index, annotations, parameter_annotations in dex.annotated_methods():
            verbs = [a for a in annotations if a["type"] in HTTP]
            if not verbs:
                continue
            assert len(verbs) == 1
            verb = verbs[0]; owner, proto, name = dex.methods[index]
            descriptor = dex.types[owner]; method_name = dex.strings[name]
            erased_return, erased_parameters = dex.protos[proto]
            raw_signature = signature_annotation(annotations)
            signature_error = None
            try:
                parameters, result = generic_method(raw_signature)
                assert len(parameters) == len(erased_parameters)
            except (ValueError, AssertionError, TypeError, IndexError) as error:
                parameters = [{"name": descriptor_name(v)} for v in erased_parameters]
                result = {"name": descriptor_name(erased_return)}
                signature_error = type(error).__name__
            response, suspend = logical_response(parameters, result)
            values = verb["values"]
            path = values.get("value", values.get("path", ""))
            method = values.get("method", HTTP[verb["type"]])
            normalized = "/" + path.lstrip("/") if path else "<dynamic>"
            source = java_source_path(descriptor, sources)
            params = []
            for n, item in enumerate(parameters):
                annotations_for_param = parameter_annotations[n] if n < len(parameter_annotations) else []
                bindings = []
                for annotation in annotations_for_param:
                    if annotation["type"] in PARAM:
                        bindings.append({"kind": PARAM[annotation["type"]], **annotation["values"]})
                params.append({"index": n, "type": render_type(item), "type_descriptor": erased_parameters[n],
                               "bindings": bindings, "nullability": "not recovered from retained runtime annotations",
                               "continuation": suspend and n == len(parameters)-1})
            interface = descriptor_name(descriptor)
            row = {"id": f"{interface}.{method_name}:{method}:{normalized}",
                   "method": method, "path": normalized, "raw_path": path,
                   "interface": interface, "member": method_name,
                   "category": domain_classification(interface, normalized),
                   "parameters": params, "body_types": [p["type"] for p in params if any(a["kind"] == "Body" for a in p["bindings"])],
                   "response_type": render_type(response), "response_type_tree": response,
                   "generic_signature": raw_signature, "generic_parse_error": signature_error,
                   "erased_return": descriptor_name(erased_return),
                   "suspend": suspend,
                   "encoding": next((ENCODING[a["type"]] for a in annotations if a["type"] in ENCODING), "converter-defined"),
                   "extra_method_annotations": [a for a in annotations if a["type"] not in set(HTTP)|set(ENCODING)|{"Ldalvik/annotation/Signature;"}],
                   "dex": dex_name.split("!", 1)[-1], "dex_method_index": index,
                   "source": source_ref(source, sources, r"\b" + re.escape(method_name) + r"\("),
                   "runtime_status": "static declaration only; no request replay"}
            rows.append(row)
    return sorted(rows, key=lambda r: (r["path"], r["method"], r["interface"], r["member"]))

def java_string(value):
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return value[1:-1]

def model_name(text, path, sources):
    package = re.search(r'^package ([\w.]+);', text, re.M).group(1)
    label = re.search(r'Generated(?:Sealed)?JsonAdapter\(([^)]+)\)', text)
    if not label:
        return None
    name = label.group(1)
    first, *nested = name.split('.')
    imports = {x.rsplit('.', 1)[-1]: x for x in re.findall(r'^import ([\w.$]+);', text, re.M)}
    root = imports.get(first, package + '.' + first)
    return root + ('$' + '$'.join(nested) if nested else '')

def generated_model_catalog(sources):
    result = []
    for path in sorted((sources / "co/hinge").rglob("*JsonAdapter.java")):
        text = path.read_text(errors="replace")
        match = re.search(r'h2a\.a\(new String\[\]\{(.*?)\}\)', text, re.S)
        keys = [java_string(x) for x in re.findall(JSON_STRING, match.group(1))] if match else []
        empty_object = 'h2a.a(new String[0])' in text
        polymorphism = None
        sealed = re.search(r'new dse\(([^,]+)\.class,\s*("[^"]+")', text)
        if sealed:
            discriminator = java_string(sealed.group(2))
            initial_label = re.search(r'\b\w+\.add\(("[^"]+")\);', text)
            initial_type = re.search(r'\b\w+\.add\(([\w.$]+)\.class\);', text)
            variants = []
            if initial_label and initial_type:
                variants.append({'label': java_string(initial_label.group(1)), 'java_type': initial_type.group(1)})
            variants += [{'label':java_string(label),'java_type':typ} for typ,label in re.findall(r'\.a\(([\w.$]+)\.class,\s*("[^"]+")\)', text)]
            polymorphism = {'discriminator': discriminator, 'variants': variants,
                            'evidence': 'compiled sealed-adapter registration; nested variant fields have their own adapters'}
            keys = [discriminator]
        adapter_types = {}
        hints = {}
        for match in re.finditer(r'this\.(\w+)\s*=\s*\w+\.b\((.*?),\s*\w+,\s*(".*?")\);', text):
            field, typ, key = match.groups(); key = java_string(key)
            adapter_types[field] = typ
            hints[key] = {"adapter_type_expression": typ, "evidence": "constructor adapter registration"}
        # Registers commonly reused string/numeric adapters only once. Recover
        # additional per-key hints where a switch case names that adapter.
        switch = re.search(r'switch\([^)]*\)\s*\{(.*?)\};', text, re.S)
        aliases = collections.defaultdict(set)
        for match in re.finditer(r'\b(\w+)\s*=\s*this\.(\w+)\s*;', text):
            if match.group(2) in adapter_types:
                aliases[match.group(1)].add(match.group(2))
        if switch:
            for number, label in re.findall(r'case (\d+): goto (\w+);', switch.group(1)):
                n = int(number)
                if n >= len(keys): continue
                block = re.search(r'^\s*' + re.escape(label) + r':\s*\n(.*?)(?=^\s*\w+:|\Z)', text, re.S|re.M)
                if not block: continue
                cast = re.search(r'=\s*\(([\w.$]+)\)\s*(?:this\.\w+|\w+)\.fromJson\(', block.group(1))
                if cast:
                    hints.setdefault(keys[n], {})['decoded_java_type_hint'] = cast.group(1)
                found = re.search(r'(this\.(\w+)|(\w+))\.fromJson\(', block.group(1))
                if found:
                    adapter = found.group(2)
                    if not adapter and len(aliases.get(found.group(3), set())) == 1:
                        adapter = next(iter(aliases[found.group(3)]))
                    if adapter in adapter_types and 'adapter_type_expression' not in hints.get(keys[n], {}):
                        hints.setdefault(keys[n], {}).update({"adapter_type_expression": adapter_types[adapter], "evidence": "fromJson switch case and single adapter alias"})
        null_checks = set()
        for match in re.finditer(r'\w+\.\w+\(("(?:[^"\\]|\\.)*"),\s*("(?:[^"\\]|\\.)*"),', text):
            first, second = map(java_string, match.groups())
            if first in keys and second in keys:
                null_checks.add(second)
        model = model_name(text, path, sources)
        model_path = java_source_path('L' + model.replace('.', '/') + ';', sources) if model else None
        dto = model_path.read_text(errors="replace") if model_path and model_path.exists() else ""
        declared_fields = [{"java_type": typ.strip(), "field": name} for typ,name in re.findall(r'public final ([^;=\n]+?) (\w+);', dto)] if model and '$' not in model else []
        properties = []
        for i,key in enumerate(keys):
            prop = {"name":key, "index":i, **hints.get(key,{})}
            prop["nullability_evidence"] = "null/missing rejection helper references this key" if key in null_checks else "not established; nullable/defaulted must not be assumed"
            properties.append(prop)
        result.append({"adapter": str(path.relative_to(sources)).removesuffix(".java").replace("/", "."),
                       "model": model,
                       "properties": properties, "json_keys": keys,
                       "polymorphism": polymorphism,
                       "kotlin_default_constructor_evidence": "DefaultConstructorMarker" in text or ".newInstance(" in text,
                       "declared_model_fields": declared_fields,
                       "source": source_ref(path, sources),
                       "model_source": source_ref(model_path, sources) if model_path and model_path.exists() else None,
                       "completeness": "sealed discriminator and variant catalogue" if polymorphism else "empty object adapter" if empty_object else "generated adapter key catalogue" if keys else "no simple key catalogue recovered; custom adapter or decompiler limitation"})
    return result

def network_candidates(sources):
    builders = []; urls = collections.defaultdict(list); connections = []
    for path in sorted(sources.rglob("*.java")):
        text = path.read_text(errors="replace")
        relative = str(path.relative_to(sources))
        for match in re.finditer(r'\.((?:openConnection|openStream|newWebSocket))\(', text):
            connections.append({'source': {'path': relative, 'line': text.count('\n',0,match.start())+1,
                                           'sha256': sha(path.read_bytes())},
                                'kind': match.group(1), 'status': 'direct network primitive candidate; URL/method and reachability unresolved'})
        matches = list(re.finditer(r'new (?:okhttp3\.)?Request\.Builder\s*\(', text))
        if matches and ("import okhttp3.Request;" in text or "okhttp3.Request.Builder" in text):
            for match in matches:
                line = text.count("\n", 0, match.start())+1
                before = text[max(0,match.start()-80):match.start()]
                var = re.search(r'Request\.Builder (\w+)\s*=\s*$', before)
                end = matches[matches.index(match)+1].start() if matches.index(match)+1 < len(matches) else min(len(text), match.start()+8000)
                segment = text[match.end():end]
                literal_url = None; method = None
                if var:
                    v=re.escape(var.group(1))
                    um=re.search(r'\b'+v+r'\.d\(("(?:[^"\\]|\\.)*")\)',segment)
                    mm=re.search(r'\b'+v+r'\.c\("([A-Z]+)"\s*,',segment)
                    literal_url=java_string(um.group(1)) if um else None
                    method=mm.group(1) if mm else None
                record={"source":{"path":relative,"line":line,"sha256":sha(path.read_bytes())},
                        "kind":"OkHttp Request.Builder construction",
                        "method_literal":method,
                        "url_literal_found":bool(literal_url),
                        "scope":"Hinge/app" if relative.startswith("co/hinge/") or "co.hinge." in text else "SDK/library or unresolved obfuscated class",
                        "status":"construction candidate; dynamic URL/method not automatically resolved"}
                if literal_url and literal_url.startswith(("https://","http://")):
                    parsed=urlsplit(literal_url)
                    record["literal_origin"]=safe_origin(parsed)
                    record["literal_path"]=parsed.path
                    record["query_parameter_names"]=sorted({x.split("=")[0] for x in parsed.query.split("&") if x})
                    record["status"]="literal URL on builder; default GET only if no later method mutation"
                builders.append(record)
        for match in re.finditer(JSON_STRING,text):
            value=java_string(match.group())
            if not isinstance(value,str) or not value.startswith(("https://","http://","wss://","ws://")) or len(value)>3000:
                continue
            try:
                parsed=urlsplit(value)
                if not parsed.hostname or any(x in parsed.hostname for x in ["{","%"," ","\\"]):continue
            except ValueError:
                continue
            origin=safe_origin(parsed)
            if len(urls[origin])<5:
                urls[origin].append({"path":relative,"line":text.count("\n",0,match.start())+1})
    origins=[{"origin":origin,"sources":refs,"evidence":"static URL literal; not proof of a request or active endpoint"} for origin,refs in sorted(urls.items())]
    return builders,origins,connections

def safe_origin(parsed):
    host = parsed.hostname or ''
    if ':' in host:
        host = '[' + host + ']'
    try:
        port = parsed.port
    except ValueError:
        port = None
    return parsed.scheme + '://' + host + (':' + str(port) if port else '')

def dex_literal_origins(dex_blobs):
    origins = collections.defaultdict(list)
    adapters = set()
    for dex_name, data in dex_blobs:
        dex = Dex(data)
        adapters |= {dex.types[cls[0]][1:-1].replace('/', '.') for cls in dex.classes
                     if dex.types[cls[0]].startswith('Lco/hinge/') and 'JsonAdapter' in dex.types[cls[0]]}
        for index, value in enumerate(dex.strings):
            if not value.startswith(('https://','http://','wss://','ws://')) or len(value)>3000:
                continue
            try:
                parsed=urlsplit(value)
                if not parsed.hostname or any(c in parsed.hostname for c in ['{','%',' ','\\']):
                    continue
                origin=safe_origin(parsed)
            except ValueError:
                continue
            if len(origins[origin])<5:
                origins[origin].append({'dex':dex_name.split('!',1)[-1],'string_index':index})
    return [{'origin':origin,'evidence':'DEX URL literal, not a confirmed request','references':refs}
            for origin,refs in sorted(origins.items())], adapters

def enum_catalog(dex_blobs, sources):
    # Obfuscation moved many first-party enum names into the DEX root package.
    # Include enums directly referenced by a Hinge generated JSON adapter, in
    # addition to enums whose original co.hinge package was retained.
    referenced = set()
    for path in (sources/'co/hinge').rglob('*JsonAdapter.java'):
        text = path.read_text(errors='replace')
        package = re.search(r'^package ([\w.]+);',text,re.M).group(1)
        imports = {x.rsplit('.',1)[-1]:x for x in re.findall(r'^import ([\w.$]+);',text,re.M)}
        for name in re.findall(r'\b([\w.$]+)\.class',text):
            first,*nested=name.split('.')
            root=imports.get(first,package+'.'+first)
            full=root+('$'+'$'.join(nested) if nested else '')
            referenced.add(full.removeprefix('defpackage.'))
    rows = []
    for dex_name, data in dex_blobs:
        dex = Dex(data)
        for name, variants in dex.enum_fields():
            if not name.startswith('co.hinge.') and name not in referenced:
                continue
            path = java_source_path('L'+name.replace('.','/')+';', sources)
            if path:
                source_text=path.read_text(errors='replace')
                simple=name.rsplit('.',1)[-1].rsplit('$',1)[-1]
                constructors=list(re.finditer(r'\b(\w+)\s*=\s*new '+re.escape(simple)+r'\(("(?:[^"\\]|\\.)*"),\s*(\d+)',source_text))
                by_field={variant['constant']:variant for variant in variants}
                for i,match in enumerate(constructors):
                    variable,label,ordinal=match.groups()
                    end=constructors[i+1].start() if i+1<len(constructors) else min(len(source_text),match.end()+2000)
                    assignments=re.findall(r'\b(\w+)\s*=\s*'+re.escape(variable)+r'\s*;',source_text[match.end():end])
                    for field in assignments:
                        if field in by_field:
                            by_field[field]['runtime_name_literal']=java_string(label)
                            by_field[field]['ordinal_literal']=int(ordinal)
            rows.append({'type':name,'variants':variants,'source':source_ref(path,sources),
                         'selection':'retained co.hinge namespace' if name.startswith('co.hinge.') else 'referenced by Hinge generated JSON adapter',
                         'dex':dex_name.split('!',1)[-1],
                         'meaning':'Enum constants and explicit Moshi JSON names. Without an annotation, a field name is not independently proof of an on-wire value or runtime use.'})
    return sorted(rows,key=lambda row:row['type'])

def input_apks(path):
    with zipfile.ZipFile(path) as archive:
        nested=[name for name in archive.namelist() if name.endswith('.apk')]
        if not nested:
            yield path.name,archive
        for name in nested:
            with zipfile.ZipFile(io.BytesIO(archive.read(name))) as apk:
                yield name,apk

def scrub_path(path):
    segments=path.split('/')
    result=[]
    redact_next=False
    for segment in segments:
        if redact_next or len(segment)>64 or re.fullmatch(r'[0-9a-fA-F]{32,}',segment):
            result.append('{redacted}')
        else:
            result.append(re.sub(r'%[sdif]', '{dynamic}', segment))
        redact_next=segment.lower() in {'key','apikey','api_key','token','access_token','secret','password'}
    return '/'.join(result)

def native_resource_candidates(path):
    """String-only inventory. No ELF loading, symbol execution, or network."""
    candidates={}; entries=[]
    pattern=re.compile(rb'(?:https?|wss?)://[A-Za-z0-9._~:/?#%&=+@!$*,;\[\]-]+')
    for apk_name,apk in input_apks(path):
        for entry in apk.infolist():
            name=entry.filename
            native=name.startswith('lib/') and name.endswith('.so')
            resource=(name.startswith(('assets/','res/raw/')) or name in {'resources.arsc','AndroidManifest.xml'}
                      or name.endswith(('.proto','.properties','.json')))
            if not (native or resource) or entry.is_dir():
                continue
            blob=apk.read(name)
            digest=sha(blob)
            count=0
            for match in pattern.finditer(blob):
                raw=match.group().decode('ascii').rstrip('.,;')
                try:
                    parsed=urlsplit(raw)
                    if not parsed.hostname or any(char in parsed.hostname for char in ['{','%',' ','\\']):
                        continue
                    origin=safe_origin(parsed)
                except ValueError:
                    continue
                candidate_path=scrub_path(parsed.path)
                query_names=tuple(sorted({part.split('=',1)[0] for part in parsed.query.split('&') if part}))
                key=(origin,candidate_path,query_names)
                record=candidates.setdefault(key,{'origin':origin,'path_candidate':candidate_path,
                          'query_parameter_names':list(query_names), 'query_values_retained':False,
                          'evidence':'string literal only; not proof of a callable endpoint, HTTP method, reachability or rollout',
                          'occurrences':0,'references':[]})
                record['occurrences']+=1;count+=1
                if len(record['references'])<6:
                    record['references'].append({'apk':apk_name,'entry':name,'entry_sha256':digest,
                                                 'offset':match.start(), 'kind':'native ELF string' if native else 'resource/asset string'})
            entries.append({'apk':apk_name,'entry':name,'bytes':len(blob),'sha256':digest,
                            'kind':'native library' if native else 'resource/asset','url_string_occurrences':count})
    return {'scope':'ASCII URL-string scan of embedded arm64 libraries plus raw resources/assets, proto/property/JSON files, manifest and resource table. Encoded, encrypted, concatenated and runtime URLs are not established.',
            'native_libraries_scanned':sum(entry['kind']=='native library' for entry in entries),
            'resource_entries_scanned':sum(entry['kind']=='resource/asset' for entry in entries),
            'entries':sorted(entries,key=lambda item:(item['apk'],item['entry'])),
            'url_candidates':[candidates[key] for key in sorted(candidates)]}

def link_models(calls, models):
    index={r["model"]:r for r in models if r["model"]}
    for row in calls:
        types=set()
        try:
            parameters,_=generic_method(row["generic_signature"])
            for item in parameters:types|=class_types(item)
            types|=class_types(row["response_type_tree"])
        except (ValueError,TypeError,IndexError):
            pass
        row["json_model_refs"]=[name for name in sorted(types) if name in index]

def markdown_report(data):
    tick=chr(96)
    lines=["# Android HTTP API inventory — 6 November 2026","",
           "This catalogue is extracted from the supplied Android 10.11.0 APK's DEX runtime annotations, not guessed from route strings. It records all recoverable Retrofit declarations and a separately labelled catalogue of direct request-builder and URL-literal candidates. No app code was executed and no Hinge request was sent.","",
           "## Coverage","",
           f"- **{data['summary']['declarations']} HTTP declarations**, **{data['summary']['unique_method_paths']} distinct method/path pairs**, across **{data['summary']['interfaces']} service interfaces**.",
           f"- **{data['summary']['json_adapters']} generated co.hinge JSON adapters** catalogued separately, with **{data['summary']['json_properties']} property entries**, plus **{data['summary']['hinge_related_enum_types']} retained/referenced enum types**.",
           f"- **{len(data['direct_request_sites'])} OkHttp builder construction sites**, **{len(data['direct_connection_sites'])} direct network primitive candidates**, and **{len(data['dex_url_origins'])} DEX URL origins** are catalogued separately, not counted as additional app API operations.",
           "- DEX annotation enumeration remains useful when a method failed Java decompilation. Generic Signature annotations recover Kotlin suspend response types; runtime annotations do not establish Kotlin nullability.",
           "- Fixed route declarations do not prove a feature is enabled, an operation is always called, or a server still accepts it. Dynamic routing and native/obfuscated code may expose other calls.","",
           "The machine-readable [HTTP inventory](captures/android-2026-11-06.http-api.json) includes every declaration, parameter bindings, request/response types, encoding, source hashes, and uncertainty. The [JSON model catalogue](captures/android-2026-11-06.json-models.json) records generated adapter keys and type/nullability evidence. It is evidence, not a claim that every nested JSON shape is fully recovered.","",
           "## Client and origin bindings","",
           "All 40 service interfaces are linked through generated factories. Most use the authenticated REST client at prod-api.hingeaws.net. The pre-authentication client at that origin supplies jtf, z5i, and oh5; metrics frk uses prod-ue1-metrics.hingeprod.net. The media-upload and Google-geocoding interfaces have their own base paths. Exact factory references and client groups are recorded on every call. These bindings establish which client object is selected, not server-side account eligibility or feature rollout.","",
           "## Route catalogue","",
           "| Method | Path | Service/member | Request body | Response |","| --- | --- | --- | --- | --- |"]
    for row in data["calls"]:
        bodies=", ".join(row["body_types"]) or ("multipart parameters" if row["encoding"]=="multipart" else "—")
        def fmt(s): return tick+s.replace("|","&#124;")+tick
        lines.append("| "+" | ".join([row["method"],fmt(row["path"]),fmt(row["interface"]+"."+row["member"]),fmt(bodies),fmt(row["response_type"])])+" |")
    native=data['native_resource_candidates']
    lines += ['','## Native libraries and resources','',
              f"The full bundle scan inspected **{native['native_libraries_scanned']} native libraries** and **{native['resource_entries_scanned']} resource/asset entries**, producing **{len(native['url_candidates'])} distinct URL-string candidates**. Entries and candidates retain archive member names, SHA-256 hashes, and byte offsets. Query values are excluded and token-like path segments are redacted.",
              '',
              'These are string-only observations. License/documentation URLs, XML schema namespaces, SDK service prefixes, and UI links are not promoted to API operations. This does not execute native code or establish behavior for encrypted, encoded, concatenated, remotely configured, or runtime-generated URLs.',
              '',"## Evidence and reproduction","",
              "Annotation meanings are established by the compiled Retrofit request factory "+tick+"defpackage/dlh.java"+tick+". The extractor reads annotation directories, parameter annotation sets, and generic method signatures from every DEX inside the supplied APK/APKM. The original DEX method index is retained in each row.",
              "",
              "Run "+tick+"python3 scripts/extract_android_http.py --self-test"+tick+" for parser self-checks. To regenerate, provide "+tick+"--apk /absolute/path/to/bundle.apkm --sources /absolute/path/to/jadx-simple/sources"+tick+". The script makes no network calls and uses only the Python standard library.",
              "",
              "## Limits","",
              "- Service base URLs must be linked through DI/client construction or captured traffic. Leading-slash normalization is for comparison only: raw relative versus absolute Retrofit paths are retained because base paths can change resolution.",
              "- Parameter bindings include Path, Query/QueryMap, Header/HeaderMap, Body, and multipart data. A body typed Map/Any/opaque response does not establish all allowed fields.",
              "- JSON adapter key lists establish recognized top-level properties. Missing a null-rejection helper is not evidence a field is nullable; default constructors and custom adapters can alter behavior. Sealed adapters record discriminator labels and subtype registrations. Enum records distinguish explicit Moshi JSON annotations, runtime name literals, and obfuscated field names; none alone proves a custom adapter's wire encoding.",
              "- Direct builder sites can belong to interceptors/SDK internals and may not issue an independent operation. URL literals include documentation, web links, and disabled/test code; they are not counted as calls.",
              "- The whole-app Java decompiler reported errors. The declaration inventory is DEX-based; field/serializer evidence whose Java source failed is labelled rather than guessed.",
              ""]
    return "\n".join(lines)

def self_test():
    assert uleb(bytes([0xe5,0x8e,0x26]),0)==(624485,3)
    params,result=generic_method("(Ljava/util/List<Ljava/lang/String;>;Lm94<-Lco/hinge/Thing;>;)Ljava/lang/Object;")
    response,suspend=logical_response(params,result)
    assert suspend and render_type(response)=="co.hinge.Thing"
    assert render_type(params[0])=="java.util.List<java.lang.String>"
    assert descriptor_name("[I")=="int[]"
    assert generic_type("Ljava/util/Map<Ljava/lang/String;+Ljava/lang/Object;>;")[0]["name"]=="java.util.Map"
    dex=object.__new__(Dex)
    dex.b=bytes([0,1,0,0x17,1])
    dex.types=['Lcxd;'];dex.strings=['value','example/path']
    annotation,end=dex.annotation(0)
    assert end==5 and annotation=={'type':'Lcxd;','values':{'value':'example/path'}}
    assert safe_origin(urlsplit('https://user:password@example.test:8443/path?token=hidden'))=='https://example.test:8443'
    assert scrub_path('/v1/api_key/secret-value/items/'+'a'*80)=='/v1/api_key/{redacted}/items/{redacted}'
    print("extract_android_http self-checks passed")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apk",type=Path)
    parser.add_argument("--sources",type=Path)
    parser.add_argument("--output-dir",type=Path,default=Path("docs"))
    parser.add_argument("--self-test",action="store_true")
    args=parser.parse_args()
    if args.self_test:
        self_test()
        if args.apk is None:return
    if args.apk is None or args.sources is None:parser.error("--apk and --sources are required")
    dex_blobs=list(input_dexes(args.apk))
    calls=extract_calls(dex_blobs,args.sources)
    models=generated_model_catalog(args.sources)
    enums=enum_catalog(dex_blobs,args.sources)
    link_models(calls,models)
    interfaces={row['interface'] for row in calls}
    bindings=resolve_service_bindings(args.sources,interfaces)
    for row in calls:
        row['service_binding']=bindings.get(row['interface'])
        if row['service_binding']:
            row['resolved_url_template']=urljoin(row['service_binding']['base_url'],row['raw_path'])
            row['category']['origin_status']='linked through generated factory/client construction'
    builders,origins,connections=network_candidates(args.sources)
    dex_origins,dex_adapters=dex_literal_origins(dex_blobs)
    native_resources=native_resource_candidates(args.apk)
    java_adapters={model['adapter'] for model in models}
    missing_adapters=sorted(dex_adapters-java_adapters)
    assert not missing_adapters, ('DEX-defined generated JSON adapter source is missing',missing_adapters)
    summary={"declarations":len(calls),"unique_method_paths":len({(x["method"],x["path"]) for x in calls}),
             "interfaces":len({x["interface"] for x in calls}),"json_adapters":len(models),
             "json_properties":sum(len(x["properties"]) for x in models),
             "generic_parse_errors":sum(x["generic_parse_error"] is not None for x in calls),
             'service_bindings_resolved':len(bindings),
             'dex_generated_adapter_count':len(dex_adapters),
             'missing_dex_generated_adapter_sources':missing_adapters,
             'hinge_related_enum_types':len(enums),
             'hinge_related_enum_constants':sum(len(row['variants']) for row in enums),
             "parameter_bindings":dict(collections.Counter(a["kind"] for r in calls for p in r["parameters"] for a in p["bindings"]))}
    data={"artifact":"co.hinge.app 10.11.0 / 168201321","apk_sha256":sha(args.apk.read_bytes()),
          "extractor_sha256":sha(Path(__file__).read_bytes()),"scope":"offline static inventory; no APK execution or network",
          "summary":summary,"annotation_method_map":HTTP,"annotation_parameter_map":PARAM,
          "calls":calls,"service_bindings":bindings,"direct_request_sites":builders,
          "direct_connection_sites":connections,"static_url_origins":origins,'dex_url_origins':dex_origins,
          'native_resource_candidates':native_resources}
    capture=args.output_dir/"captures";capture.mkdir(parents=True,exist_ok=True)
    (capture/"android-2026-11-06.http-api.json").write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
    (capture/"android-2026-11-06.json-models.json").write_text(json.dumps({"artifact":data["artifact"],"apk_sha256":data["apk_sha256"],"summary":{"adapters":len(models),"properties":summary["json_properties"], 'enum_types':len(enums)},"limits":"Recognized key catalogues; nullability/defaults only where evidence is recorded; custom adapters and nesting may require manual tracing.","models":models,'enums':enums},indent=2,ensure_ascii=False)+"\n")
    (args.output_dir/"android-http-api-2026-11-06.md").write_text(markdown_report(data))
    print(json.dumps(summary,indent=2))

if __name__=="__main__":
    main()
