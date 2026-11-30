#!/usr/bin/env python3
"""Validate consolidated native evidence and optional supplied archives, offline."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import plistlib
import re
import tempfile
import tomllib
import zipfile

ROOT = Path(__file__).resolve().parents[3]
RESEARCH = Path("research/hinge")
CAPTURES = RESEARCH / "captures"
HINGE = Path("crates/hinge")
MCP = Path("apps/hinge-mcp")
PREFIX = "unified-2026-11-07."
LIFECYCLE_BUILD_FILES = {"Cargo.toml", "xtask/Cargo.lock", "xtask/src/main.rs"}


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def check_member(archive, name, expected):
    actual = hashlib.sha256(archive.read(name)).hexdigest()
    if actual != expected:
        raise ValueError(f"Archive member hash mismatch: {name}")


def local_path(root, name):
    path = (root / name).resolve()
    path.relative_to(root.resolve())
    return path


def archived_path(root, name):
    # Paths inside the retained manifests describe the original checkout.
    path = Path(name)
    if path.parts[:2] in (("docs", "api"), ("docs", "compatibility.md")):
        path = HINGE / path
    elif path.parts[:1] == ("docs",):
        path = RESEARCH / Path(*path.parts[1:])
    elif path.parts[:1] == ("tools",):
        path = RESEARCH / path
    elif path.parts[:2] == ("mcp", "skills"):
        path = Path(".agents") / Path(*path.parts[1:])
    elif path.parts[:1] == ("mcp",):
        path = MCP / Path(*path.parts[1:])
    elif path.parts[:1] in (("src",), ("proto",), ("openapi",)) or name in (
        "Cargo.toml", "README.md", "CHANGELOG.md",
    ):
        path = HINGE / path
    return local_path(root, path)


def check_runtime_sources(root, document, source_drift=None):
    hashes = document["current_source_sha256"]
    assert set(hashes) == {change["path"] for change in document["runtime_changes"]}
    matched = 0
    for name, expected in hashes.items():
        path = archived_path(root, name)
        if path.is_file() and digest(path) == expected:
            matched += 1
        elif source_drift is not None and name in LIFECYCLE_BUILD_FILES:
            source_drift.add(name)
        else:
            raise AssertionError(f"Current runtime source hash mismatch: {name}")
    return matched


def check_source_refs(document, sources, cache):
    references = 0
    if isinstance(document, dict):
        if {"path", "sha256"} <= document.keys() and document["path"].endswith(".java"):
            name = document["path"]
            if name not in cache:
                path = local_path(sources, name)
                cache[name] = (digest(path), len(path.read_text().splitlines()))
            actual, lines = cache[name]
            assert actual == document["sha256"], name
            if "line" in document:
                assert 1 <= document["line"] <= document.get("end_line", document["line"]) <= lines, name
            references += 1
        references += sum(check_source_refs(value, sources, cache) for value in document.values())
    elif isinstance(document, list):
        references += sum(check_source_refs(value, sources, cache) for value in document)
    return references


def validate(root, apkm=None, ipa=None, android_sources=None, refresh_apkm=None,
             refresh_sources=None, refresh_ipa=None, *, allow_source_drift=False):
    def load(name):
        return json.loads(archived_path(root, name).read_text())

    def capture(name):
        return load(CAPTURES / name)

    android = capture(PREFIX + "android-validation.json")
    ios = capture(PREFIX + "ios-validation.json")
    gaps = capture(PREFIX + "implementation-gaps.json")
    profile_core = capture("profile-permission-2026-11-07.implementation.json")
    update_core = capture("preferences-profile-2026-11-07.implementation.json")
    ratings_core = capture("ratings-review-2026-11-07.implementation.json")
    chat_core = capture("chat-messaging-2026-11-07.implementation.json")
    lifecycle_core = capture("chat-lifecycle-2026-11-07.implementation.json")
    tools_core = capture("tools-core-2026-11-08.implementation.json")
    upstream = capture(PREFIX + "upstream-sources.json")
    inventory = capture("android-2026-11-06.http-api.json")
    ipa_http = capture("ios-ipa-2026-11-07.http-api.json")
    release = capture("native-2026-11-07.release-refresh.json")
    current_android = release["android_current_release"]
    refresh_http = load(current_android["inventory"])
    refresh_models = load(current_android["models"])
    current_ios = release["ios_current_release"]
    refresh_ios_http = capture("ios-10.11.0-2026-11-07.http-api.json")
    refresh_ios_models = capture("ios-10.11.0-2026-11-07.models.json")
    refresh_ios_chat = capture("ios-10.11.0-2026-11-07.chat-contracts.json")
    framework_delta = load(current_ios["framework_ledger"])
    refresh_ios_comparison = load(current_ios["comparison"])
    spec_path = HINGE / "openapi/hinge-api.openapi.json"
    spec = load(spec_path)
    api_keys = {(method.upper(), path) for path, ops in spec["paths"].items()
                for method in ops if method in {"get", "post", "put", "patch", "delete", "head", "options"}}
    ledger_keys = {(row["method"], row["path"]) for row in gaps["operation_decisions"]}
    assert api_keys == ledger_keys and len(api_keys) == 43
    assert gaps["summary"]["typed_grpc_operations"] == 5
    assert spec["paths"]["/chat.v1.ChatService/Subscribe"]["post"]["x-grpc-cardinality"] == "server-streaming"
    assert chat_core["capture_evidence"]["subscribe_calls"] == 0
    assert chat_core["native_targets"]["android"]["apkm_sha256"] == current_android["bundle_sha256"]
    assert chat_core["native_targets"]["ios"]["main_sha256"] == current_ios["main_sha256"]
    # Original before/after hashes describe the historical slice, not later fixes.
    source_drift = set()
    runtime_hashes = check_runtime_sources(root, lifecycle_core, source_drift)
    assert gaps["summary"]["typed_http_operations"] == 37
    assert len(gaps["additional_android_operations"]) == 148
    assert len({(c["method"], c["path"]) for c in inventory["calls"]}) == 184
    assert len(inventory["calls"]) == 191
    assert ipa_http["summary"]["endpoint_types"] == 187
    assert len(android["new_non_retrofit_http_contracts"]) == 3
    assert ios["binary_checks"]["verified_model_fields_or_cases"] == 3188
    assert ios["binary_checks"]["verified_name_map_entries"] == 152
    assert len(ios["binary_checks"]["verified_method_descriptors"]) == 11
    assert len(upstream["upstream_files"]) >= 10
    assert {entry["country"] for entry in release["apple_lookup"]} == {"us", "in", "gb"}
    assert all(entry["version"] == "10.11.0" for entry in release["apple_lookup"])
    assert gaps["release_targets"]["ios"]["version"] == release["ios_current_release"]["version"]
    assert current_android["version"] == gaps["release_targets"]["android"]["version"] == "10.12.0"
    assert current_android["version_code"] == gaps["release_targets"]["android"]["version_code"] == 168201331
    baseline_pairs = {(entry["method"], entry["path"]) for entry in inventory["calls"]}
    refresh_pairs = {(entry["method"], entry["path"]) for entry in refresh_http["calls"]}
    additions = {(entry["method"], entry["path"]) for entry in gaps["additional_android_operations_since_baseline"]}
    assert additions == refresh_pairs - baseline_pairs == {
        ("GET", "/emoji/v1/source"), ("PATCH", "/orbit/configuration"), ("POST", "/orbit/drop")}
    assert not baseline_pairs - refresh_pairs
    assert len(refresh_http["calls"]) == 194 and len(refresh_pairs) == 187
    assert len(refresh_models["models"]) == 550
    assert sum(len(model["properties"]) for model in refresh_models["models"]) == 1961
    # The catalogue's historical key names the input archive, including APKM.
    assert refresh_http["apk_sha256"] == refresh_models["apk_sha256"] == current_android["bundle_sha256"]
    assert gaps["summary"]["additional_android_method_paths_current"] == len(gaps["additional_android_operations"]) + len(additions) == 151
    assert current_ios["inspected_current_version"] == "10.11.0" and current_ios["inspected_current_build"] == "11694"
    assert refresh_ios_http["binary_sha256"] == refresh_ios_models["binary_sha256"] == refresh_ios_chat["source_sha256"] == current_ios["main_sha256"]
    assert refresh_ios_http["ipa_sha256"] == current_ios["ipa_sha256"]
    assert refresh_ios_http["summary"]["endpoint_types"] == 192
    assert refresh_ios_http["summary"]["explicit_method_capabilities"] == 197
    assert refresh_ios_http["summary"]["android_operations_without_documented_rust_operation"] == 151
    assert refresh_ios_models["summary"]["models"] == 639
    assert refresh_ios_models["summary"]["properties_or_enum_cases"] == 3251
    assert refresh_ios_chat["counts"]["methods_with_descriptor_type"] == 11
    assert refresh_ios_chat["counts"]["name_map_entries"] == 152
    assert {task["id"] for task in gaps["backlog"]} == {f"M{number:02}" for number in range(1, 16)}
    assert (root / spec_path).read_bytes() == (root / HINGE / "docs/api/openapi.json").read_bytes()
    tomllib.loads((root / HINGE / "Cargo.toml").read_text())

    references = 0

    def check_archived_hash(name, expected):
        nonlocal references
        path = archived_path(root, name)
        if path.is_file() and digest(path) == expected:
            references += 1
        elif path.is_relative_to(root.resolve() / CAPTURES):
            raise AssertionError(f"Retained evidence hash mismatch: {name}")
        else:
            source_drift.add(name)

    for document in [ios, gaps, tools_core]:
        for name, expected in document["source_sha256"].items():
            check_archived_hash(name, expected)
    for reference in refresh_ios_comparison["source_references"]:
        check_archived_hash(reference["path"], reference["sha256"])
    for name, key in [("android-2026-11-06.audit-validation.json", "file_sha256"),
                      ("ios-ipa-2026-11-07.audit-validation.json", "artifact_sha256"),
                      ("android-10.12.0-2026-11-07.validation.json", "artifact_sha256"),
                      ("unified-2026-11-07.validation.json", "artifact_sha256")]:
        for path, expected in capture(name)[key].items():
            check_archived_hash(path, expected)

    source_refs = 0
    if android_sources:
        for ref in android["source_refs"].values():
            path = local_path(android_sources, ref["path"])
            assert digest(path) == ref["sha256"], ref["path"]
            lines = path.read_text().splitlines()
            assert 1 <= ref["line"] <= ref.get("end_line", ref["line"]) <= len(lines)
            source_refs += 1
    if apkm:
        assert digest(apkm) == android["bundle_sha256"]
        with zipfile.ZipFile(apkm) as archive:
            for split in android["source_reference_validation"]["apk_splits"]:
                check_member(archive, split["name"], split["sha256"])
            with zipfile.ZipFile(io.BytesIO(archive.read("base.apk"))) as base:
                for entry in android["verified_dependency_versions"]:
                    if entry.get("apk") == "base.apk":
                        check_member(base, entry["entry"], entry["sha256"])
    if ipa:
        assert digest(ipa) == ios["binary_checks"]["ipa_sha256"]
        with zipfile.ZipFile(ipa) as archive:
            check_member(archive, "Payload/Hinge.app/Hinge", ios["binary_checks"]["executable_sha256"])
            for framework in framework_delta["frameworks"]:
                check_member(archive, framework["archive_binary_path"], framework["old"]["binary_sha256"])
    if refresh_apkm:
        assert digest(refresh_apkm) == current_android["bundle_sha256"]
        with zipfile.ZipFile(refresh_apkm) as archive:
            for split in current_android["splits"]:
                assert archive.getinfo(split["name"]).file_size == split["bytes"]
                check_member(archive, split["name"], split["sha256"])
    if refresh_ipa:
        assert digest(refresh_ipa) == current_ios["ipa_sha256"]
        with zipfile.ZipFile(refresh_ipa) as archive:
            check_member(archive, current_ios["main_path"], current_ios["main_sha256"])
            metadata = plistlib.loads(archive.read("Payload/Hinge.app/Info.plist"))
            assert metadata["CFBundleShortVersionString"] == "10.11.0" and metadata["CFBundleVersion"] == "11694"
            for framework in framework_delta["frameworks"]:
                check_member(archive, framework["archive_binary_path"], framework["new"]["binary_sha256"])
            main = archive.read(current_ios["main_path"])
            security = load(current_ios["transport_security"])
            for reference in security["source_references"]:
                start = int(reference["file_offset_start"], 16)
                end = int(reference["file_offset_end_exclusive"], 16)
                assert 0 <= start < end <= len(main), reference["id"]
                assert hashlib.sha256(main[start:end]).hexdigest() == reference["range_sha256"], reference["id"]
            selected_ios_refs = [reference for document in [profile_core, update_core, ratings_core, chat_core, lifecycle_core]
                                 for key in ["field_descriptors", "checksum_literal_xrefs", "source_references"]
                                 for reference in document["ios_evidence"].get(key, [])]
            for reference in selected_ios_refs:
                start = int(reference["file_offset_start"], 16)
                end = int(reference["file_offset_end_exclusive"], 16)
                assert 0 <= start < end <= len(main)
                assert hashlib.sha256(main[start:end]).hexdigest() == reference["range_sha256"]
                for field in reference.get("fields", []):
                    name_at = int(field["field_name_offset"], 16)
                    assert main[name_at:main.index(b"\0", name_at)].decode() == field["name"]
    refresh_refs, refresh_cache = 0, {}
    if refresh_sources:
        for path in (root / CAPTURES).glob("android-10.12.0-2026-11-07.*.json"):
            refresh_refs += check_source_refs(json.loads(path.read_text()), refresh_sources, refresh_cache)
        refresh_refs += check_source_refs(profile_core["android_evidence"], refresh_sources, refresh_cache)
        refresh_refs += check_source_refs(update_core["android_evidence"], refresh_sources, refresh_cache)
        refresh_refs += check_source_refs(ratings_core["android_evidence"], refresh_sources, refresh_cache)
        refresh_refs += check_source_refs(chat_core["android_evidence"], refresh_sources, refresh_cache)
        refresh_refs += check_source_refs(lifecycle_core["android_evidence"], refresh_sources, refresh_cache)
        refresh_refs += check_source_refs(tools_core["android_evidence"], refresh_sources, refresh_cache)

    links = 0
    reports = [root / "README.md", root / HINGE / "README.md", root / MCP / "README.md",
               archived_path(root, tools_core["report"]), *(root / RESEARCH).glob("*2026-11-07.md")]
    for report in reports:
        for target in re.findall(r"(?<!!)\[[^\]]*\]\(([^\s)]+)\)", report.read_text()):
            if target.startswith(("http:", "https:", "mailto:", "#")):
                continue
            assert (report.parent / target.split("#")[0]).exists(), (report.name, target)
            links += 1
    if source_drift and not allow_source_drift:
        raise AssertionError("Historical source hashes differ: " + ", ".join(sorted(source_drift)))
    return {"documented_operations": len(api_keys), "typed_http_operations": 37,
            "android_retrofit_method_paths": 184, "additional_direct_otlp_paths": 3,
            "retained_ipa_rpc_paths": 11, "public_hash_references_checked": references,
            "historical_source_drift": sorted(source_drift),
            "android_private_source_references_checked": source_refs, "local_links_checked": links,
            "apkm_and_split_bytes_checked": apkm is not None, "ipa_and_main_bytes_checked": ipa is not None,
            "release_refresh_android_method_paths": len(refresh_pairs),
            "release_refresh_added_method_paths": len(additions),
            "release_refresh_apkm_and_split_bytes_checked": refresh_apkm is not None,
            "release_refresh_private_source_references_checked": refresh_refs,
            "release_refresh_distinct_source_files_checked": len(refresh_cache),
            "release_refresh_ios_endpoint_types": 192,
            "release_refresh_ios_method_capabilities": 197,
            "release_refresh_ios_model_types": 639,
            "release_refresh_ios_properties_or_cases": 3251,
            "release_refresh_ipa_and_framework_bytes_checked": refresh_ipa is not None,
            "scope": "Integrity/coverage checks; detailed binary/call-chain checks are recorded in independent validation appendices.",
            "current_runtime_source_hashes_checked": runtime_hashes,
            "live_requests": 0}


def self_test():
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory).resolve()
        assert archived_path(root, "docs/captures/a.json") == root / CAPTURES / "a.json"
        assert archived_path(root, "src/chat.rs") == root / HINGE / "src/chat.rs"
        path = Path(directory) / "fixture.zip"
        with zipfile.ZipFile(path, "w") as archive:
            archive.writestr("binary", b"fixture")
        with zipfile.ZipFile(path) as archive:
            check_member(archive, "binary", hashlib.sha256(b"fixture").hexdigest())
            try:
                check_member(archive, "binary", "0" * 64)
            except ValueError:
                pass
            else:
                raise AssertionError("corrupt archive identity accepted")
        try:
            local_path(Path(directory), "../outside")
        except ValueError:
            pass
        else:
            raise AssertionError("reference escaped its source root")
        source = Path(directory) / "runtime.rs"
        source.write_text("reviewed current source\n")
        document = {
            "runtime_changes": [{"path": source.name, "after_sha256": "historical snapshot"}],
            "current_source_sha256": {source.name: digest(source)},
        }
        check_runtime_sources(Path(directory), document)
        source.write_text("unreviewed change\n")
        try:
            check_runtime_sources(Path(directory), document)
        except AssertionError:
            pass
        else:
            raise AssertionError("changed current source accepted")
        document["current_source_sha256"].clear()
        try:
            check_runtime_sources(Path(directory), document)
        except AssertionError:
            pass
        else:
            raise AssertionError("incomplete current snapshot accepted")
    print("Native report validation self-checks passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apkm", type=Path)
    parser.add_argument("--ipa", type=Path)
    parser.add_argument("--android-sources", type=Path)
    parser.add_argument("--refresh-apkm", type=Path, help="Release-refresh Android 10.12.0 / 168201331 APKM")
    parser.add_argument("--refresh-sources", type=Path, help="Release-refresh Android 10.12.0 JADX sources")
    parser.add_argument("--refresh-ipa", type=Path, help="Release-refresh iOS 10.11.0 / 11694 IPA")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--allow-source-drift", action="store_true",
                        help="Report drift in historical checkout files while enforcing retained evidence and current runtime hashes")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    else:
        result = validate(ROOT, args.apkm, args.ipa, args.android_sources,
                          args.refresh_apkm, args.refresh_sources, args.refresh_ipa,
                          allow_source_drift=args.allow_source_drift)
        if args.output:
            args.output.write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result, indent=2))
