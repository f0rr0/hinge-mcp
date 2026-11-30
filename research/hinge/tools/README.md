# Development tools

These tools inspect native artifacts and capture evidence. They run separately
from the TypeScript SDK and MCP.

| Location | Purpose |
| --- | --- |
| [`capture/`](capture/README.md) | Optional MITM dashboard addon and loopback protocol checks |
| `extract_android_http.py` | Offline APK/JADX HTTP and JSON model extraction |
| `extract_ios_swift.py` | Offline Mach-O Swift reflection extraction |
| `extract_ios_http.py` | Offline IPA HTTP contract extraction |
| `extract_ios_chat.py` | Offline IPA protobuf/chat contract extraction |
| `audit_ios_models.py` | Offline Swift model catalogue checks |
| `audit_rust_android_parity.py` | Compare the SDK with retained Android evidence |
| `validate_native_reports.py` | Validate retained reports, hashes and optional private archives |

The research scripts use Python 3.11+ and its standard library; IPA disassembly also uses
the macOS Xcode command-line tools. Run them from the repository root. Each has
`--help` and an offline `--self-test`:

```sh
python3 -B research/hinge/tools/extract_android_http.py --self-test
python3 -B research/hinge/tools/extract_ios_swift.py --self-test
python3 -B research/hinge/tools/extract_ios_http.py --self-test
python3 -B research/hinge/tools/extract_ios_chat.py --self-test
python3 -B research/hinge/tools/audit_ios_models.py --self-test
python3 -B research/hinge/tools/audit_rust_android_parity.py --self-test
python3 -B research/hinge/tools/validate_native_reports.py --self-test
```

The Rust parity audits and full report validator use the native Rust checkout
that produced the reports. Run them in that checkout to compare its source
hashes. The self-tests above can run in this worktree.

```sh
python3 -B research/hinge/tools/validate_native_reports.py --allow-source-drift
```

The flag reports historical source drift. The
[8 November verification](../offline-validation-2026-11-08.md) records the
original reviewed baseline.

The shared [`proto/`](../../../packages/hinge/proto/) directory describes the client's wire contracts
and also supplies named decoding for the optional capture addon. Private captures,
credentials, tunnel profiles and analysis inputs stay outside the repository.

The [TypeScript SDK guide](../../../packages/hinge/README.md) lists the current
OpenAPI and protobuf generation commands.
