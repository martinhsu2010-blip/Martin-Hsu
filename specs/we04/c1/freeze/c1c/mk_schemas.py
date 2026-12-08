import json
STR = {"type": "string"}; NSTR = {"type": ["string", "null"]}; INT = {"type": "integer", "minimum": 0}; BOOL = {"type": "boolean"}; HASH = {"type": "string", "pattern": "^[0-9a-f]{64}$"}
SA = {"type": "array", "items": STR}
def obj(props, req=None): return {"type": "object", "additionalProperties": False, "required": sorted(req or props), "properties": props}
H = {"schema_id": STR, "schema_version": STR, "generated_utc": STR, "semantic_hash": HASH}
def art(extra): p = dict(H); p.update(extra); return obj(p)
field = obj({"field_id": STR, "group": STR, "requirement": STR, "source_clause": STR, "state": STR, "unknown_reason": NSTR, "future_gate": STR})
ai = obj({"default_use": STR, "provenance_fields": SA, "not_mesh": BOOL, "not_texture_ready": BOOL, "not_collision_proxy": BOOL, "not_ownership_proof": BOOL, "grants_asset_permission": BOOL, "grants_rights": BOOL})
step = obj({"step_id": STR, "order": INT, "description": STR, "requires_prior": NSTR, "grants_permission": BOOL})
flags = obj({k: BOOL for k in ["production_admitted", "c2_ready", "asset_permission", "acquisition_authorized", "new_dependency_authorized"]})
ti = obj({"state": STR, "unknown_reason": NSTR})
slot = obj({"slot_id": STR, "family": STR, "grade": STR, "intended_use": STR, "candidate_route": STR, "reuse_candidate_ids": SA, "reuse_status_refs": {"type": "array", "items": obj({"asset_id": STR, "c1b_status": STR})},
  "target_inputs": obj({k: ti for k in ["dimensions", "pivot", "material", "lod", "collision"]}), "collision_class": STR, "validation_requirements": SA,
  "status": STR, "assigned_file": NSTR, "budget": NSTR, "approved": BOOL, "asset_id": NSTR})
cnt = {"type": "object", "additionalProperties": INT}
sch = {"C1C_STD_V1": art({"standard_status": STR, "fields": {"type": "array", "items": field}, "collision_classes": SA, "ai_reference": ai, "admission_steps": {"type": "array", "items": step}, "flags": flags}),
 "C1C_SEED_V1": art({"slots": {"type": "array", "items": slot}, "family_counts": cnt, "grade_counts": cnt, "family_grade_counts": {"type": "object", "additionalProperties": cnt}}),
 "C1C_SCHEMA_V1": obj(H | {"schemas": {"type": "object"}}, ["schema_id", "schema_version", "semantic_hash", "schemas"]),
 "C1C_DISPATCH_V1": obj(H | {"dispatch": {"type": "object", "additionalProperties": STR}}, ["schema_id", "schema_version", "semantic_hash", "dispatch"]),
 "C1C_MANIFEST_V1": obj({"schema_id": STR, "schema_version": STR, "generated_utc": STR, "members": {"type": "array", "items": obj({"path": STR, "bytes": INT, "sha256": HASH})}}, ["schema_id", "schema_version", "members"])}
for k in ("C1C_STD_V1", "C1C_SEED_V1"): sch[k]["required"] = sorted(set(sch[k]["required"]) | set(sch[k]["properties"]))
out = {"id": "C1C_SCHEMAS", "version": "1.0", "draft": "2020-12", "volatile_keys": ["generated_utc", "semantic_hash"],
 "dispatch": {"c1c_schema.json": "C1C_SCHEMA_V1", "c1c_dispatch.json": "C1C_DISPATCH_V1", "production_standard.json": "C1C_STD_V1", "prototype_seed_plan.json": "C1C_SEED_V1", "manifest.json": "C1C_MANIFEST_V1"},
 "sort_keys_for_semantic_hash": {"C1C_STD_V1": ["fields", "field_id"], "C1C_SEED_V1": ["slots", "slot_id"]},
 "extra_sort_for_semantic_hash": {"C1C_STD_V1": [["admission_steps", "step_id"]]}, "schemas": sch}
json.dump(out, open("c1c_schemas.json", "w"), indent=1, sort_keys=True); print(len(json.dumps(out)))
