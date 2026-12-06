"""NOT_FOR_RUNTIME. Package Stage D artifacts without executing Stage V."""

import base64
import hashlib
import json
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def metadata(path):
    data = path.read_bytes()
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(), "lines": len(data.splitlines())}


sources = sorted([*ROOT.glob("*.py"), *ROOT.glob("*.sh"), ROOT / "download_template.html"])
counts = {}
for source in sources:
    original = ROOT / "original_sources" / source.name
    counts[source.name] = {
        "normalized": metadata(source),
        "original": metadata(original if original.exists() else source),
    }
    assert max(map(len, source.read_text().splitlines()), default=0) <= 120, "STOP line width"
total = sum(row["normalized"]["lines"] for row in counts.values()) + 1
assert total < 500, "STOP Stage D line cap"
provenance = json.loads((ROOT / "evidence/build_provenance.json").read_text())
provenance.update(label="NOT_FOR_RUNTIME", authored_sources=counts, physical_source_lines=total)
provenance.update(formatter="black==24.10.0 --line-length 120", total_across_stages="INCONCLUSIVE per D-127")
provenance["one_inline_shell_line"] = (
    "sed -n '56,175p' we04b1_d/references/WE-04B1-spec-v1.1.md | tee we04b1_d/007_read.log"
)
provenance["exact_commands"] = (ROOT / "tool_invocations.txt").read_text()
provenance["shell_scripts"] = {p.name: p.read_text() for p in ROOT.glob("*.sh")}
provenance["stage_result"] = "BLOCKED; Claude review pending; no gate result claimed"
(ROOT / "evidence/input_manifest.json").write_text(json.dumps(provenance, indent=2) + "\n")
listing = ["NOT_FOR_RUNTIME", "", "| Source | Original | Black-normalized |", "|---|---:|---:|"]
listing += [f"| {name} | {v['original']['lines']} | {v['normalized']['lines']} |" for name, v in counts.items()]
listing += [f"\nOne retained inline shell command: 1 line. Stage D total: {total}."]
listing += ["Stage Q aggregate and all-stage total remain INCONCLUSIVE. Evidence JSON is not executable source."]
(ROOT / "evidence/authored_source_listing.md").write_text("\n".join(listing) + "\n")
files = [p for p in ROOT.rglob("*") if p.is_file() and p.suffix not in (".xz", ".pyc")]
files = [p for p in files if p.name not in ("audit_manifest.json", "Download_Stage_D.html", "delivery_receipt.json")]
manifest = {"label": "NOT_FOR_RUNTIME", "files": {str(p.relative_to(ROOT)): metadata(p) for p in sorted(files)}}
manifest_path = ROOT / "audit_manifest.json"
manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
target = ROOT / "we04b1_stage_d_NOT_FOR_RUNTIME.tar.xz"
with tarfile.open(target, "w:xz", preset=6) as archive:
    for path in [manifest_path, *sorted(files)]:
        archive.add(path, arcname=str(path.relative_to(ROOT)), recursive=False)
info = metadata(target)
assert info["bytes"] <= 25 * 1024 * 1024, "STOP delivery unit too large"
payload = base64.b64encode(target.read_bytes()).decode()
page = (ROOT / "download_template.html").read_text()
for marker, value in [("NAME", target.name), ("BYTES", str(info["bytes"])), ("HASH", info["sha256"])]:
    page = page.replace("__" + marker + "__", value)
page = page.replace("__DATA__", "\n".join(payload[i : i + 100] for i in range(0, len(payload), 100)))
(ROOT / "Download_Stage_D.html").write_text(page)
receipt = {"label": "NOT_FOR_RUNTIME", "archive": target.name, "metadata": info, "source_lines": total}
(ROOT / "delivery_receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps(receipt))
