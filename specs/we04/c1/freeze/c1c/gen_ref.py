#!/usr/bin/env python3
"""Reviewer-side: reference C1c bundle built from the frozen registry (shows the artifact shape; not the executor's content)."""
import copy, hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c1c_oracle import canon_hash, SCH, REG
H = lambda s: hashlib.sha256(s).hexdigest()
GATE = {"pipeline": "rights gate before any acquisition", "geometry": "future C2 G0 admission evidence", "provenance": "future admission evidence", "surface": "future per-asset spec",
        "lod": "future approved per asset/scene", "collision": "future collision ownership decision", "road": "separate road engineering gates", "grade": "future per-asset spec"}
def wrap(sid, body):
    a = {"schema_id": sid, "schema_version": "1.0", "generated_utc": "2026-12-08T06:00:00Z"}; a.update(body); a["semantic_hash"] = "0" * 64; a["semantic_hash"] = canon_hash(a, sid); return a
REUSE = {"RAL01-01": ["VHAP-PRC-002", "VHAP-PRC-003"], "RAL01-02": ["VHAP-PRC-003"], "RAL02-01": ["VHAP-PRP-006"], "RAL03-01": ["VHAP-PRP-004"], "RAL03-02": ["VHAP-PRP-001"], "RAL04-01": ["VHAP-PRP-005"]}
FAM = {"RAL01": "surfaces", "RAL02": "road geometry", "RAL03": "furniture", "RAL04": "lighting/signals", "RAL05": "vegetation", "RAL06": "scenic props"}
def build():
    fields = [{"field_id": f["field_id"], "group": f["group"], "requirement": "policy proposal: " + f["field_id"], "source_clause": "WE-04C1 spec 3.3", "state": f["state"],
               "unknown_reason": "future per-asset or per-scene decision; no value invented" if f["state"] == "UNKNOWN_DOCUMENTED" else None, "future_gate": GATE[f["group"]]} for f in REG["fields"]]
    steps = [{"step_id": s, "order": i + 1, "description": "admission step " + s, "requires_prior": None if i == 0 else REG["admission_steps"][i - 1], "grants_permission": False} for i, s in enumerate(REG["admission_steps"])]
    std = wrap("C1C_STD_V1", {"standard_status": "PROPOSAL_ONLY", "fields": fields, "collision_classes": REG["collision_classes"],
       "ai_reference": {"default_use": "REFERENCE_ONLY", "provenance_fields": REG["ai_provenance_fields"], "not_mesh": True, "not_texture_ready": True, "not_collision_proxy": True, "not_ownership_proof": True, "grants_asset_permission": False, "grants_rights": False},
       "admission_steps": steps, "flags": {k: False for k in ["production_admitted", "c2_ready", "asset_permission", "acquisition_authorized", "new_dependency_authorized"]}})
    ti = {k: {"state": "UNKNOWN", "unknown_reason": "no geometry or value invented in C1c"} for k in ["dimensions", "pivot", "material", "lod", "collision"]}
    slots = [{"slot_id": s["slot_id"], "family": s["family"], "grade": s["grade"], "intended_use": "planning brief for " + FAM[s["family"]], "candidate_route": "REUSE_CANDIDATE_UNVERIFIED" if s["slot_id"] in REUSE else "NEW_CUSTOM_FUTURE",
             "reuse_candidate_ids": list(REUSE.get(s["slot_id"], [])), "reuse_status_refs": [{"asset_id": i, "c1b_status": REG["c1b_reuse_status"][i]} for i in REUSE.get(s["slot_id"], [])], "target_inputs": copy.deepcopy(ti), "collision_class": "UNKNOWN", "validation_requirements": ["GEOMETRY", "UV", "LICENSE", "SCALE", "PERFORMANCE"],
             "status": "PLANNING_ONLY", "assigned_file": None, "budget": None, "approved": False, "asset_id": None} for s in REG["slots"]]
    seed = wrap("C1C_SEED_V1", {"slots": slots, "family_counts": REG["family_counts"], "grade_counts": REG["grade_counts"], "family_grade_counts": REG["family_grade_counts"]})
    texts = {"vhap_production_standard.md": "# VHAP 製作標準（提案）\n" + "\n".join("- " + f["field_id"] for f in fields), "asset_admission_checklist.md": "# 資產准入檢查表\n" + "\n".join("- " + s for s in REG["admission_steps"]),
             "art_reference_policy.md": "# 美術參考政策\n" + "\n".join("- " + p for p in REG["ai_provenance_fields"])}
    art = {"c1c_schema.json": wrap("C1C_SCHEMA_V1", {"schemas": SCH["schemas"]}), "c1c_dispatch.json": wrap("C1C_DISPATCH_V1", {"dispatch": SCH["dispatch"]}), "production_standard.json": std, "prototype_seed_plan.json": seed}
    members = sorted(list(art) + list(texts))
    art["manifest.json"] = {"schema_id": "C1C_MANIFEST_V1", "schema_version": "1.0", "generated_utc": "2026-12-08T06:00:00Z",
        "members": [{"path": n, "bytes": len(json.dumps(art[n]) if n in art else texts[n].encode()), "sha256": H(json.dumps(art[n]).encode() if n in art else texts[n].encode())} for n in members]}
    return {"archive_members": sorted(members + ["manifest.json"]), "artifacts": art, "texts": texts}
if __name__ == "__main__":
    from c1c_oracle import check
    b = build(); print(check(b)); json.dump(b, open("ref_bundle.json", "w"), sort_keys=True)
