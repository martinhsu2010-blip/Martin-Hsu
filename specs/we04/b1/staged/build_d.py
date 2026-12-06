"""NOT_FOR_RUNTIME. Build offline contract artifacts, never execute mutants."""

import collections
import hashlib
import json
import math
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "evidence"
OUT.mkdir(exist_ok=True)
VERSION = "we04b1-offline-contract-1.2"
BASE = "933cecdb950dfd3e497d9d6180bb150915df81bf"


def canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()


def digest(value):
    return hashlib.sha256(value).hexdigest()


def save(name, value):
    envelope = {"label": "NOT_FOR_RUNTIME", "schema_version": VERSION, **value}
    (OUT / name).write_bytes(canonical(envelope) + b"\n")


def quantize(value, scale):
    if not math.isfinite(value):
        raise ValueError("nonfinite audit coordinate")
    return math.floor(value * scale + 0.5)


def rotation(yaw, quaternion):
    angle = quantize((yaw + math.pi) % (2 * math.pi) - math.pi, 1000000)
    length = math.sqrt(sum(v * v for v in quaternion))
    if not math.isfinite(length) or length == 0:
        raise ValueError("invalid quaternion")
    unit = [v / length for v in quaternion]
    sign_component = unit[3] or next(v for v in unit if v != 0)
    signed = [quantize(v * (1 if sign_component > 0 else -1), 1000000000) for v in unit]
    return {"yaw_urad": angle, "quaternion_xyzw_1e9": signed}


def chunk(bounds, intentional=False):
    if bounds is None or any(v is None or not math.isfinite(v) for v in bounds):
        return {"status": "BLOCKED", "reason": "unknown/nonfinite bounds"}
    values = [quantize(v, 1000) for v in bounds]
    ranges, owner = [], []
    for lo, hi in [(values[0], values[2]), (values[1], values[3])]:
        if lo > hi or (lo == hi and not intentional):
            return {"status": "BLOCKED", "reason": "reversed or unverified degenerate extent"}
        ranges.append([lo // 128000, lo // 128000 if lo == hi else -(-hi // 128000) - 1])
        owner.append((lo + hi) // 256000)
    return {"status": "CANDIDATE", "owner": owner, "coverage_ranges": ranges, "parent": [v // 2 for v in owner]}


def key(record):
    values = list(record["match_key"])
    if record["family"] == "CITY_INFILL":
        values[1] = "city_infill"
    return canonical(values).decode()


gate = json.loads((ROOT / "source_gate_result.json").read_text())
raw_path, q_path = [Path(r["path"]) for r in gate["archives"]]
for item in gate["archives"]:
    assert digest(Path(item["path"]).read_bytes()) == item["sha256"]
runtime = {}
for name, expected in [
    ("index.html", "d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082"),
    ("sw.js", "d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329"),
]:
    runtime[name] = digest((ROOT / "references" / name).read_bytes())
    assert runtime[name] == expected, "STOP runtime differs"
assert "vh-2026-12-02-02" in (ROOT / "references/sw.js").read_text()
load_groups, load_manifest, collisions = {}, [], {}
with tarfile.open(raw_path, "r:xz") as archive:
    for member in sorted(n for n in archive.getnames() if n.startswith("world_inventory/LOAD_")):
        payload = archive.extractfile(member).read()
        load = json.loads(payload)
        lid = Path(member).stem
        grouped = collections.defaultdict(list)
        for record in load["records"]:
            grouped[key(record)].append(record)
        rows, identities, indices = [], [], []
        for record in load["records"]:
            occurrence = lid + "#" + record["audit_id"]
            state = "AMBIGUOUS" if len(grouped[key(record)]) > 1 else "CANDIDATE"
            if record["precision"] == "UNKNOWN":
                state = "UNKNOWN"
            rows.append({"occurrence_ref": occurrence, "identity_state": state, "raw": record})
            identities.append(
                {
                    "occurrence_ref": occurrence,
                    "candidate_key": key(record),
                    "object_id": None,
                    "identity_state": state,
                    "relation": "unresolved",
                    "live_authority": "LEGACY",
                }
            )
            footprint = record["footprint"]
            bounds = footprint if isinstance(footprint, list) else None
            if isinstance(footprint, dict):
                bounds = footprint.get("aabb", footprint.get("padded_aabb", footprint.get("aabb_xz")))
            indices.append(
                {
                    "occurrence_ref": occurrence,
                    "object_id": None,
                    "precision": record["precision"],
                    "bounds_xmin_zmin_xmax_zmax_m": bounds,
                    "index": chunk(bounds),
                }
            )
        provenance = {
            "load_id": lid,
            "source_hash": digest(payload),
            "execution_sha": load["execution_sha"],
            "effective_preset": load["effective_preset"],
            "profile": "A2_FREEZE",
            "source_member": member,
        }
        save(
            lid + ".json",
            {
                "namespace": "PRODUCTION_OBSERVATIONS",
                "provenance": provenance,
                "O": rows,
                "I_candidates": identities,
                "candidate_index": indices,
                "D_authoritative": [],
            },
        )
        load_manifest.append(provenance)
        load_groups[lid] = grouped
        families = collections.Counter(r["family"] for r in load["records"])
        collisions[lid] = {
            "family_counts": dict(families),
            "complete_membership": False,
            "missing_membership_disposition": "BLOCKING_UNKNOWN",
            "definitions_selected": [],
        }
conflicts = []
for run in (1, 2, 3):
    a, b = [load_groups[f"LOAD_{preset}_r{run}"] for preset in ("PHONE_LOW", "DESKTOP_HIGH")]
    for candidate in sorted(a.keys() & b.keys()):
        if len(a[candidate]) != 1 or len(b[candidate]) != 1 or a[candidate][0]["family"] != "CITY_INFILL":
            continue
        left, right = a[candidate][0], b[candidate][0]
        fields = [f for f in ("height_m", "semantic_type", "precision", "l_candidate") if left[f] != right[f]]
        if fields:
            conflicts.append(
                {
                    "run": run,
                    "candidate_key": candidate,
                    "left": left,
                    "right": right,
                    "mismatch_fields": fields,
                    "status": "OPEN",
                    "identity_state": "CANDIDATE",
                    "policy_authority": "D-128",
                    "resolution_authority": None,
                }
            )
assert len(conflicts) == 519 and sum("height_m" in c["mismatch_fields"] for c in conflicts) == 516
save("identity_conflicts.json", {"namespace": "PRODUCTION_OBSERVATIONS", "pairs_per_run": 173, "records": conflicts})
save("collision_observation_accounting.json", {"namespace": "PRODUCTION_OBSERVATIONS", "loads": collisions})
with tarfile.open(q_path, "r:xz") as archive:
    decisions = json.load(archive.extractfile("evidence/decision_register.json"))
    controls = json.load(archive.extractfile("evidence/nc_fixture_proposal.json"))
    for name in ["protection_district_mapping.json", "source_snapshots.json"]:
        (OUT / ("legacy_" + name)).write_bytes(archive.extractfile("evidence/" + name).read())
for fixture in controls["fixtures"]:
    fixture["status"] = "FROZEN_CONTROL_FOR_CLAUDE_REVIEW_NOT_EXECUTED"
    fixture["expected_control"] = "named assertion satisfied; execution deferred to Stage V"
    if fixture["id"] == "NC-B1-09":
        fixture["additional_mutation"] = {"status": "RESOLVED", "Martin_decision_id": "D-128"}
    if fixture["id"] == "NC-B1-18":
        fixture["additional_control"] = {
            "policy_authority": "D-128",
            "migration_ready_object_ids": [],
            "B2_ready": False,
        }
        fixture["additional_mutation"] = {"B2_ready": True}
controls["nonempty_collision_cases"] = json.loads((ROOT / "collision_controls.json").read_text())
controls["schema_version"] = VERSION
save("contract_fixtures.json", controls)
flags = dict.fromkeys(
    [
        "B2_ready",
        "B3_ready",
        "C1_authorized",
        "canonical_layout_selected",
        "Stage_V_authorized",
        "migration_authorized",
        "runtime_change_authorized",
        "asset_import_authorized",
        "CACHE_change_authorized",
        "release_authorized",
        "budget_promotion_authorized",
    ],
    False,
)
save(
    "readiness.json",
    {
        "migration_ready_object_ids": [],
        "migration_ready_count": 0,
        "live_authority": "LEGACY",
        "flags": flags,
        "policy_authority": "D-128",
        "freeze_authority": "D-129",
        "Q1": "H-C",
        "Q2": "C-C",
        "Q3": "DEFER",
        "technical_status": "OPEN",
        "inherited_UR": decisions["inherited_unresolved"],
        "DISC": decisions["DISC"],
        "A1_open": decisions["A1_open"],
        "migration_eligibility": "BLOCKED",
    },
)
examples = [
    ([128, 128, 128, 128], True),
    ([-128, 0, -128, 0], True),
    ([128, -128, 128, 128], True),
    ([-128, 0, 0, 128], False),
    ([-129, -129, 129, 129], False),
    ([0, 0, 128, 128], False),
    ([-384, -384, -256, -256], False),
    ([-256, -256, -128, -128], False),
    ([128, 0, 128, 128], False),
    ([1, 0, -1, 128], False),
    (None, False),
]
save(
    "chunk_index_fixture.json",
    {
        "namespace": "TEST_FIXTURE",
        "cases": [
            {"bounds_m": bounds, "intentional_degenerate": intentional, "expected": chunk(bounds, intentional)}
            for bounds, intentional in examples
        ],
        "rotation_examples": [rotation(0, [0, 0, 0, -1]), rotation(-math.pi, [-1, 0, 0, 0])],
    },
)
save(
    "build_provenance.json",
    {
        "BASE": BASE,
        "archives": gate["archives"],
        "loads": load_manifest,
        "runtime_hash_ledger": runtime,
        "stage": "D_ONLY",
        "gate_result": "NOT_CLAIMED",
    },
)
print("Built observation-only records and controls. No mutants, validator or independent recompute executed.")
