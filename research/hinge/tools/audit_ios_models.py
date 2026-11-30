#!/usr/bin/env python3
"""Publish interface metadata from extract_ios_swift.py, without claiming wire schemas."""

import argparse
import collections
import hashlib
import json
from pathlib import Path


EXCLUDED_MODULES = {
    "ApiCore",  # Endpoint instances are covered by the HTTP inventory.
    "AppStateCore",
    "DeveloperOptionsCore",
    "ExperimentationCore",
    "GRPCLogsCore",
    "MetricsCore",
    "NetworkLogsCore",
    "NIOCore",
    "SystemPermissionsCore",
}
KINDS = {0: "struct", 2: "enum", 3: "multi_payload_enum"}


def type_name(value):
    if not value:
        return None
    return value.get("demangled") or value.get("symbolic_rendering")


def build_catalogue(reflection):
    records = []
    for descriptor in reflection["field_descriptors"]:
        name = type_name(descriptor.get("type"))
        if not name or descriptor["kind"] not in KINDS:
            continue
        module = name.lstrip("<").split(".", 1)[0]
        if not module.endswith("Core") or module in EXCLUDED_MODULES:
            continue
        fields = []
        for field in descriptor["fields"]:
            value = field.get("type")
            rendered = type_name(value)
            fields.append(
                {
                    "name": field["name"],
                    "record_offset": field["offset"],
                    "flags": field["flags"],
                    "type": rendered,
                    "type_fully_rendered": rendered is not None
                    and "<symbolic:" not in rendered,
                    "type_reference_offset": value.get("offset") if value else None,
                    "type_reference_raw_hex": value.get("raw_hex") if value else None,
                    "symbolic_type": value.get("symbolic_rendering") if value else None,
                    "demangling_substitution_sensitive": value.get(
                        "demangling_substitution_sensitive"
                    ) if value else None,
                }
            )
        assert descriptor["field_count"] == len(fields)
        records.append(
            {
                "name": name,
                "module": module,
                "kind": KINDS[descriptor["kind"]],
                "descriptor_offset": descriptor["offset"],
                "descriptor_address": descriptor["address"],
                "fields_or_cases": fields,
            }
        )
    records.sort(key=lambda x: (x["name"], x["descriptor_offset"]))
    assert len({r["descriptor_offset"] for r in records}) == len(records)
    return {
        "format": 1,
        "artifact": "Supplied Hinge iOS 10.6.0 build 11691 IPA",
        "binary_sha256": reflection["source_sha256"],
        "scope": "First-party Core module value-type reflection; excludes endpoint objects, SDKs, UI, repositories and selected infrastructure modules.",
        "limitations": [
            "Stored Swift properties and enum case names are not automatically JSON keys, protobuf tags, raw enum values, defaults or required wire fields.",
            "Optional Swift properties describe the recovered native model, not necessarily server validation or serialization omission rules.",
            "Fully rendered does not mean verified: expanding symbolic references can shift substitution indexes. Composite renderings marked substitution-sensitive are hints; raw type-reference bytes are retained.",
            "Local domain, cache, edit and network models are intentionally distinguished by their original names; no automatic endpoint-to-model binding is asserted.",
            "Class/protocol descriptors and the Hinge UI module are excluded by scope, not evidence of absent contracts.",
            "Native gRPC models and wire mappings are covered separately by ios-ipa-2026-11-07.chat-contracts.json.",
        ],
        "selection": {
            "module_rule": "Name ends in Core, excluding the listed modules",
            "excluded_modules": sorted(EXCLUDED_MODULES),
            "descriptor_kinds": KINDS,
        },
        "source_counts": reflection["counts"],
        "summary": {
            "models": len(records),
            "properties_or_enum_cases": sum(len(r["fields_or_cases"]) for r in records),
            "modules": dict(sorted(collections.Counter(r["module"] for r in records).items())),
            "unresolved_property_types": sum(
                f["type"] is not None and not f["type_fully_rendered"]
                for r in records
                for f in r["fields_or_cases"]
            ),
            "substitution_sensitive_property_types": sum(
                f["demangling_substitution_sensitive"] is True
                for r in records
                for f in r["fields_or_cases"]
            ),
        },
        "models": records,
    }


def self_test():
    field = {"offset": 100, "name": "enabled", "flags": 2, "type": {"offset": 200, "demangled": "Swift.Bool?"}}
    base = {"offset": 20, "address": 40, "kind": 0, "field_count": 1, "fields": [field]}
    reflection = {
        "source_sha256": "fixture",
        "counts": {"descriptors": 4, "fields": 4},
        "field_descriptors": [
            {**base, "type": {"demangled": "UserSettingsCore.Settings"}},
            {**base, "offset": 21, "type": {"demangled": "NIOCore.Buffer"}},
            {**base, "offset": 22, "kind": 1, "type": {"demangled": "AuthCore.Repository"}},
            {**base, "offset": 23, "type": {"demangled": None, "symbolic_rendering": "<PreferencesCore.Hidden>"}},
        ],
    }
    result = build_catalogue(reflection)
    assert result["summary"]["models"] == 2
    assert result["summary"]["properties_or_enum_cases"] == 2
    assert result["models"][1]["fields_or_cases"][0]["type"] == "Swift.Bool?"
    assert result["models"][1]["fields_or_cases"][0]["type_reference_offset"] == 200
    assert result["models"][1]["fields_or_cases"][0]["type_reference_raw_hex"] is None
    assert "wire fields" in result["limitations"][0]
    print("iOS model catalogue self-test passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reflection", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        if not args.reflection:
            return
    if not args.reflection or not args.output:
        parser.error("--reflection and --output are required for extraction")
    result = build_catalogue(json.loads(args.reflection.read_text()))
    result["generator_sha256"] = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(result["summary"], indent=2))


if __name__ == "__main__":
    main()
