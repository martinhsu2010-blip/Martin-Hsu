"""NOT_FOR_RUNTIME. Read-only source gate for Stage D."""

import hashlib
import json
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCES = [
    (
        ROOT.parent / "we04b1_source/we04a2_stage1_raw_evidence.tar.xz",
        1012304,
        "74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded",
    ),
    (
        ROOT.parent / "we04b1_q/we04b1_stage_q_NOT_FOR_RUNTIME.tar.xz",
        4106176,
        "a3ec46a6c38e8edf56e056e94184c839114fa1302dbdf353454677d8c54aabb8",
    ),
]
report = {"label": "NOT_FOR_RUNTIME", "archives": []}
try:
    for path, size, digest in SOURCES:
        data = path.read_bytes()
        assert len(data) == size, f"size mismatch: {path}"
        assert hashlib.sha256(data).hexdigest() == digest, f"hash mismatch: {path}"
        report["archives"].append({"path": str(path), "bytes": size, "sha256": digest})
    for path, size, digest in SOURCES:
        with tarfile.open(path, "r:xz") as archive:
            manifest = json.load(archive.extractfile("audit_manifest.json"))
            for entry in manifest["evidence_files_excluding_self"]:
                payload = archive.extractfile(entry["path"]).read()
                assert len(payload) == entry["bytes"], entry["path"]
                assert hashlib.sha256(payload).hexdigest() == entry["sha256"], entry["path"]
            if path == SOURCES[0][0]:
                loads = [n for n in archive.getnames() if n.startswith("world_inventory/LOAD_")]
                assert len(loads) == 33, "expected 33 LOAD files"
                grouped = {}
                for name in loads:
                    record = json.load(archive.extractfile(name))
                    preset, run = name.removeprefix("world_inventory/LOAD_").removesuffix(".json").rsplit("_", 1)
                    grouped.setdefault(preset, []).append(run)
                assert len(grouped) == 11 and all(sorted(v) == ["r1", "r2", "r3"] for v in grouped.values())
    report["result"] = "SOURCE_BYTES_MATCHED"
except Exception as error:
    report.update(result="SOURCE_UNAVAILABLE", reason=str(error))
finally:
    (ROOT / "source_gate_result.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report))
if report["result"] == "SOURCE_UNAVAILABLE":
    raise SystemExit(2)
