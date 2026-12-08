"""C1c build: frozen registry/schemas + src/data TSVs -> 4 JSON artifacts. Usage: FREEZE DATA STAGE UTC."""
import json
import os
import sys
import check
FZ, DATA, STAGE, UTC = sys.argv[1:5]
check.load(FZ)
S, R = check.S, check.R


def tsv(n):
    return [ln.rstrip("\n").split("\t") for ln in open(os.path.join(DATA, n), encoding="utf-8")]


req, briefs = {r[0]: r for r in tsv("requirements.tsv")}, {r[0]: r for r in tsv("briefs.tsv")}
ids = R["admission_steps"]
assert all(len(r[1]) <= 200 for r in req.values()) and [r[0] for r in tsv("admission.tsv")] == ids
fields = []
for x in R["fields"]:
    r = req[x["field_id"]]
    u = None if r[4] == "-" else r[4]
    fields.append(dict(x, requirement=r[1], source_clause=r[2], future_gate=r[3], unknown_reason=u))
steps = [{"step_id": s, "order": i + 1, "requires_prior": ([None] + ids)[i], "grants_permission": False,
          "description": d} for i, (s, d) in enumerate(tsv("admission.tsv"))]
ai = dict.fromkeys(("not_mesh", "not_texture_ready", "not_collision_proxy", "not_ownership_proof"), True)
ai.update(default_use="REFERENCE_ONLY", provenance_fields=R["ai_provenance_fields"], grants_asset_permission=False)
ai["grants_rights"] = False
flags = ("production_admitted", "c2_ready", "asset_permission", "acquisition_authorized", "new_dependency_authorized")
std = {"standard_status": "PROPOSAL_ONLY", "flags": dict.fromkeys(flags, False), "fields": fields,
       "collision_classes": R["collision_classes"], "ai_reference": ai, "admission_steps": steps}
WHY = "%s: not measured, chosen or invented in C1c; a future per-asset spec and G0 decide it"
slots = []
for x in R["slots"]:
    b = briefs[x["slot_id"]]
    keys = ("dimensions", "pivot", "material", "lod", "collision")
    ti = {k: {"state": "UNKNOWN", "unknown_reason": WHY % k} for k in keys}
    rid = [] if b[2] == "-" else b[2].split(",")
    refs = [{"asset_id": i, "c1b_status": R["c1b_reuse_status"][i]} for i in sorted(rid)]
    slots.append(dict(x, intended_use=b[3], candidate_route=b[1], reuse_candidate_ids=rid, reuse_status_refs=refs,
                      collision_class="UNKNOWN", validation_requirements=R["validation_requirements"], target_inputs=ti,
                      status="PLANNING_ONLY", assigned_file=None, budget=None, asset_id=None, approved=False))
seed = {k: R[k] for k in ("family_counts", "grade_counts", "family_grade_counts")}
seed["slots"] = slots
out = {"production_standard.json": std, "prototype_seed_plan.json": seed, "c1c_schema.json": {"schemas": S["schemas"]},
       "c1c_dispatch.json": {"dispatch": S["dispatch"]}}
for n, a in out.items():
    sid = S["dispatch"][n]
    a.update(schema_id=sid, schema_version="1.0", generated_utc=UTC)
    a["semantic_hash"] = check.semhash(a, sid)
    open(os.path.join(STAGE, n), "w", encoding="utf-8").write(json.dumps(a, indent=1, ensure_ascii=False) + "\n")
    print(n, sid, a["semantic_hash"])
