#!/usr/bin/env python3
"""Join the checked-in Android evidence with Rust OpenAPI; never contacts Hinge."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[3]
HTTP = {"get", "post", "put", "patch", "delete", "head", "options"}
RUNTIME = {
    "auth": "crates/hinge/src/client/auth.rs", "authz": "crates/hinge/src/client/auth.rs",
    "identity": "crates/hinge/src/client/auth.rs",
    "login": "crates/hinge/src/client/auth.rs", "connection": "crates/hinge/src/client/connections.rs",
    "content": "crates/hinge/src/client/profiles.rs", "preference": "crates/hinge/src/client/profiles.rs",
    "user": "crates/hinge/src/client/profiles.rs", "like": "crates/hinge/src/client/likes.rs",
    "likelimit": "crates/hinge/src/client/likes.rs", "standouts": "crates/hinge/src/client/connections.rs",
    "rate": "crates/hinge/src/client/ratings.rs", "flag": "crates/hinge/src/client/ratings.rs",
    "rec": "crates/hinge/src/client/recommendations.rs", "prompts": "crates/hinge/src/client/prompts.rs",
    "notification": "crates/hinge/src/client/settings.rs", "store": "crates/hinge/src/client/settings.rs",
}
NOTES = {
    "/identity/install": "Typed conditional install registration, observed in the later reinstall capture. Fresh clients register immediately before OTP; known installations skip the request.",
    "/auth/sms/v2/initiate": "SendSmsCodeRequest confirms deviceId/phoneNumber, matching the iOS body. Platform auth selection and token/header behavior still differ.",
    "/auth/sms/v2": "VerifySmsCodeRequest confirms deviceId/installId/phoneNumber/otp. Matching this body does not establish all auth/challenge behavior.",
    "/auth/device/validate": "Android confirms code/caseId/deviceId/installId, matching the current body; challenge selection remains platform/config dependent.",
    "/preference/v2/selected": "PATCH wraps one Preferences object in an array, corroborating Android List<PreferencesRequest>. Exposed preference fields remain a subset.",
    "/user/v3": "PATCH deliberately updates profile only; Android also supports paused/lastActiveOptIn/circleOptIn. These extra controls are not implemented.",
    "/user/v3/public": "Android supports optional location query; current helper sends ids/viewToken without it.",
    "/content/v1/settings": "All three settings are nullable in Android; Rust now preserves absent/null smart-photo opt-in.",
    "/content/v2/public": "Rust now retains the Android predictionId field.",
    "/user/export/status": "Rust now retains deliverySignedUrl separately from the previously exposed url field.",
    "/likelimit": "Rust normalizes likesLeft-style counters and now retains alcPriorityLikesLeft.",
    "/rec/v2": "Rust now exposes optional integer genderPrefId; None leaves iOS request bytes unchanged.",
    "/rate/v2/initiate": "Rust now exposes topPhotoContentId and string-map data; no values are invented by default.",
    "/rate/v2/respond": "Rust now exposes optional hasPairing/content/data and nullable sortType; iOS defaults remain omitted.",
    "/content/v1/answers": "Array-of-answer-update contract corroborated; no claim of full nested media-workflow parity.",
    "/like/subject/{subjectId}": "No matching retained Android declaration. Absence does not prove removal or iOS unavailability.",
    "/user/v2/traits": "No matching declaration. Android instead declares GET /user/v2/usertraits with UserTraitsResponse; no global route substitution is made without validating its contract.",
}

def path_matches(template, concrete):
    parts = re.split(r"(\{[^{}]+\})", template)
    pattern = "".join("[^/]+" if p.startswith("{") else re.escape(p) for p in parts)
    return re.fullmatch(pattern, concrete) is not None

def properties(schema, schemas, seen=None):
    seen = set() if seen is None else seen
    if not isinstance(schema, dict):
        return None
    ref = schema.get("$ref")
    if ref:
        name = ref.rsplit("/", 1)[-1]
        if name in seen:
            return set()
        return properties(schemas.get(name, {}), schemas, seen | {name})
    if schema.get("type") == "array":
        return properties(schema.get("items", {}), schemas, seen)
    if "properties" in schema:
        return set(schema["properties"])
    if schema.get("oneOf") or schema.get("anyOf"):
        variants = [properties(x, schemas, seen) for x in schema.get("oneOf", schema.get("anyOf", []))]
        known = [x for x in variants if x is not None]
        return set().union(*known) if known else None
    return None

def dto_names(text):
    return re.findall(r"co\.hinge\.[\w.$]+", text or "")

def schema_for(operation, direction):
    if direction == "request":
        return operation.get("requestBody", {}).get("content", {}).get("application/json", {}).get("schema")
    response = operation.get("responses", {}).get("200", {})
    return response.get("content", {}).get("application/json", {}).get("schema")

def compare_shape(operation, declarations, models, schemas, direction):
    rust = properties(schema_for(operation, direction), schemas)
    names = set()
    for call in declarations:
        types = call["body_types"] if direction == "request" else [call["response_type"]]
        for typ in types:
            names.update(dto_names(typ))
    known = [models[n] for n in sorted(names) if n in models]
    android = set().union(*(set(m["json_keys"]) for m in known)) if known else None
    return {
        "android_models": [{"model":m["model"], "keys":m["json_keys"], "source":m["source"]} for m in known],
        "rust_documented_keys": sorted(rust) if rust is not None else None,
        "android_keys_outside_rust_documented_shape": sorted(android - rust) if android is not None and rust is not None else None,
        "rust_keys_not_in_android_adapter": sorted(rust - android) if android is not None and rust is not None else None,
        "scope": "Top-level key catalogue only; differences may be deliberate platform/subset/normalization choices, not automatically defects.",
    }

def audit(root=ROOT):
    load = lambda name: json.loads((root / name).read_text())
    spec = load("crates/hinge/openapi/hinge-api.openapi.json")
    inventory = load("research/hinge/captures/android-2026-11-06.http-api.json")
    model_doc = load("research/hinge/captures/android-2026-11-06.json-models.json")
    models = {m["model"]:m for m in model_doc["models"]}
    captured = load("research/hinge/captures/ios-2026-11-06.parity.json")["entries"]
    grpc = load("research/hinge/captures/ios-2026-11-06.chat-grpc.json")["rpc_counts"]
    rows = []
    for path, ops in sorted(spec["paths"].items()):
        for method, op in ops.items():
            if method not in HTTP:
                continue
            declarations = [c for c in inventory["calls"] if c["method"] == method.upper() and c["path"] == path]
            is_grpc = path.startswith("/chat.v1.")
            key = path.strip("/").split("/")[0]
            runtime = "crates/hinge/src/client/chat.rs" if is_grpc else RUNTIME.get(key)
            if path.startswith("/content/v1/") and path.endswith(("evaluate", "prompt_poll", "video_prompt")):
                runtime = "crates/hinge/src/client/prompts.rs"
            if path in {"/auth/settings", "/user/v2/traits", "/user/export/status", "/content/v1/settings"}:
                runtime = "crates/hinge/src/client/settings.rs"
            if path == "/user/repeat":
                runtime = "crates/hinge/src/client/recommendations.rs"
            count = sum(e["method"] == method.upper() and path_matches(path,e["path"]) for e in captured)
            if is_grpc:
                count = grpc.get(path.rsplit("/",1)[-1], 0)
            rows.append({
                "method":method.upper(), "path":path, "summary":op.get("summary"),
                "surface":"raw_documentation_only" if runtime is None else ("internal_and_raw" if path=="/flag/textreview" else "typed"),
                "rust_source":runtime, "ios_recorded_call_count":count,
                "android_declaration_ids":[c["id"] for c in declarations],
                "android_sources":[c["source"] for c in declarations],
                "status":"grpc_static_and_capture" if is_grpc else ("http_declaration_corroborated" if declarations else "not_found_in_android_declarations"),
                "request":compare_shape(op,declarations,models,spec["components"]["schemas"],"request") if not is_grpc else None,
                "response":compare_shape(op,declarations,models,spec["components"]["schemas"],"response") if not is_grpc else None,
                "notes":NOTES.get(path,"See linked DTO catalogue for fields and nullability limits; matching route is not proof of complete wire parity."),
            })
    sdk = {(r["method"],r["path"]) for r in rows if not r["path"].startswith("/chat.v1.")}
    unimplemented = []
    for key in sorted({(c["method"],c["path"]) for c in inventory["calls"]} - sdk):
        calls=[c for c in inventory["calls"] if (c["method"],c["path"])==key]
        unimplemented.append({"method":key[0],"path":key[1],"declaration_ids":[c["id"] for c in calls],"json_model_refs":sorted({m for c in calls for m in c["json_model_refs"]}),"status":"not_a_documented_typed_Rust_operation; generic raw access is not modernization"})
    summary={"documented_rust_operations":len(rows),"android_corroborated_http_operations":sum(r["status"]=="http_declaration_corroborated" for r in rows),"captured_and_static_chat_operations":sum(r["status"]=="grpc_static_and_capture" for r in rows),"not_found_android_http_operations":sum(r["status"]=="not_found_in_android_declarations" for r in rows),"android_unique_http_operations_without_documented_rust_operation":len(unimplemented)}
    return {"artifact":inventory["artifact"],"scope":"Static Android evidence vs documented Rust surface; no live Hinge calls; platform/subset differences retained explicitly.","summary":summary,"operations":rows,"android_http_without_documented_rust_operation":unimplemented}

def write(root=ROOT):
    data=audit(root)
    (root/"research/hinge/captures/android-2026-11-06.rust-parity.json").write_text(json.dumps(data,indent=2)+"\n")
    lines=["# Rust versus Android API evidence — 6 November 2026","",
           "This table audits every current OpenAPI operation. A matching route corroborates",
           "the contract family; it does not establish full headers, serializer, native-token,",
           "or nested-response parity. Typed helpers can deliberately expose a subset.",
           "HTTP recorded-call counts refer to the original 04:14:14 HAR; the later",
           "[reinstall](ios-reinstall-capture-2026-11-06.md) and [restart](ios-restart-capture-2026-11-06.md) reports add further observations.",
           "The machine-readable audit records request/response key differences and source hashes.","",
           "[Detailed parity data](captures/android-2026-11-06.rust-parity.json) · [HTTP inventory](android-http-api-2026-11-06.md)",
           "","| Method / path | Android evidence | iOS recorded calls | Rust surface | Notes |","| --- | --- | ---: | --- | --- |"]
    for r in data["operations"]:
        label={"http_declaration_corroborated":"Retained HTTP declaration","grpc_static_and_capture":"Wire adapter + recorded RPC","not_found_in_android_declarations":"Not found"}[r["status"]]
        lines.append(f"| {r['method']} {r['path']} | {label} | {r['ios_recorded_call_count']} | {r['surface']} | {r['notes']} |")
    lines += ["","## Interpretation and limits","",
        "- All Android operations without a documented Rust operation remain in the JSON audit, with declaration IDs and DTO links. Raw arbitrary-path access does not mark them implemented.",
        "- Auth and transport differences are detailed in [Android transport/security](android-transport-security-2026-11-06.md). The Rust defaults remain iOS. No cosmetic Android mode is advertised.",
        "- Chat paths, payloads, errors and scheduling are detailed in [Android chat contracts](android-chat-contracts-2026-11-06.md). Static gzip/deadline behavior must not overwrite the captured iOS transport.",
        "- New optional request fields are caller-controlled. None leaves the recorded iOS bodies unchanged; additional response fields are retained without new network calls.",
        "- Nested DTOs, null/default handling, enums, ordering and app/device proofs require the linked evidence and native traffic; a top-level key comparison alone cannot prove parity.",
        "- Calls not present in this Android release can still be valid iOS or older APIs. The audit does not infer removal, account eligibility, or server acceptance from absence.",
        ""]
    (root/"research/hinge/android-rust-parity-2026-11-06.md").write_text("\n".join(lines))
    print(json.dumps(data["summary"],indent=2))

def self_test():
    assert path_matches("/a/{id}", "/a/123") and not path_matches("/a/{id}", "/a/1/2")
    assert not path_matches("/a/{id}", "/a/")
    assert properties({"type":"array","items":{"$ref":"#/components/schemas/A"}},{"A":{"properties":{"x":{}}}})=={"x"}
    assert properties({"oneOf":[{"properties":{"a":{}}},{"properties":{"b":{}}}]},{})=={"a","b"}
    assert dto_names("java.util.List<co.hinge.Foo>")==["co.hinge.Foo"]
    print("parity audit self-checks passed")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--self-test",action="store_true")
    args=parser.parse_args()
    if args.self_test: self_test()
    else: write()
