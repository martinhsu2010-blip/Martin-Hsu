"""C1b builder: 7 JSON artifacts (manifest by pack.py). Usage: CLONE BASE REV3 C1A_LER FREEZE_C1B OUT UTC."""
import collections
import json
import os
import sys

import derive

CLONE, BASE, REV3, LER, FZ, OUT, UTC = sys.argv[1:8]
REGISTER = "specs/we04/a2/stage3/unresolved_register.json"
ex = derive.expected(CLONE, BASE, REV3, LER, FZ + "/c1b_asset_id_registry.json", REGISTER)
if ex["_mismatch"]:
    sys.exit("STOP ledger vs git mismatch: %s" % ex["_mismatch"])
SCH = json.load(open(FZ + "/c1b_schemas.json"))
EV = {"gltf_buffer": "glTF buffer the model cannot load without (A2 glb_bin_chunk / buffer uri)",
      "gltf_image": "glTF image referenced by a material texture (A2 image uri / bufferView)",
      "import_map": "index.html import map entry resolved by the module loader",
      "source_constructed": "path constructed in index.html source and loaded at runtime",
      "precache": "service-worker precache entry; cache membership is not a load dependency",
      "extension": "glTF extensionsUsed; required only if listed in extensionsRequired (A2 inventory metadata)",
      "source_literal": "literal path in index.html; requirement not evidenced by A2"}
REQ = {"gltf_buffer": True, "gltf_image": True, "import_map": True, "source_constructed": True, "precache": False}
FAM = {"CHR": "character", "VEH": "vehicle", "PRP": "prop", "PRC": "procedural"}
UNK = {"units": "not recorded in A2; no new decoding in C1b", "axis_pivot_bounds": "not recorded in A2",
       "triangle_count": "per-file triangle count not in A2 (only per-preset scene totals)",
       "lod_variants": "no LOD variant evidence in A2", "collision_proxy": "no collision proxy declaration in A2"}


def write(name, sid, body):
    art = dict(body, schema_id=sid, schema_version="1.0", generated_utc=UTC)
    art["semantic_hash"] = derive.semhash(art)
    open(os.path.join(OUT, name), "w").write(json.dumps(art, indent=1, ensure_ascii=False, sort_keys=True) + "\n")


E, F, a2 = ex["edges"], ex["files"], ex["_a2"]
recs = []
for p, f in sorted(F.items()):
    a = a2.get(p)
    src = [e for e in E.values() if e["from"] == p]
    recs.append({"path": p, "sha256": f["sha256"], "bytes": f["bytes"], "role": f["role"],
                 "media_type": a["container"] if a else {"CREDITS.txt": "text/plain"}.get(p, "text/javascript"),
                 "container": a["container"] if a else "text", "version": a.get("version") if a else None,
                 "evidence_class": a["evidence_class"] if a else "FILE_MEASURED",
                 "rights_ref": p if p in ex["_ler"] else None, "rights_documentary_status": f["rights_doc"],
                 "rights_operational_status": f["rights_op"],
                 "local_dep_ids": sorted({e["to"] for e in src if e["status"] == "VERIFIED_LOCAL"
                                          and e["kind"] != "precache"}),
                 "embedded_ids": sorted({e["to"] for e in src if e["status"] == "EMBEDDED" and "#" in e["to"]}),
                 "precache_entry_refs": sorted({e["to"] for e in E.values() if e["kind"] == "precache"
                                                and {"./": "index.html"}.get(e["to"], e["to"]) == p}),
                 "historical_locators": ["asset_file_inventory.json#files/" + p] if a else [derive.LEDGER],
                 "unknown_reason": None if a else "outside the A2 inventory (102 files); measured from git at BASE"})
write("file_catalog.json", "C1B_FILE_V1", {"records": recs})
srcl = {s["id"]: s["source_locator"] for s in ex["_src"]["procedural_producers"]}
protos = []
for aid, pr in sorted(ex["protos"].items()):
    refs = [{"path": p, "sha256": F[p]["sha256"]} for p in pr["paths"]]
    proc = pr["kind"] == "PROCEDURAL"
    protos.append({"asset_id": aid, "revision": 1, "kind": pr["kind"], "candidate_state": "OBSERVED_EXISTING",
                   "name": pr["key"] if proc else os.path.splitext(os.path.basename(pr["key"]))[0],
                   "category": FAM[aid.split("-")[1]], "lineage": [], "file_refs": refs,
                   "revision_hash": derive.sha("\n".join(sorted("%s:%s" % (r["path"], r["sha256"])
                                                                for r in refs)).encode()),
                   "rights_refs": [] if proc else [pr["key"]], "source_locator": srcl[pr["key"]] if proc else None,
                   "grade": None, "planning_slot_refs": [], "production_admitted": False, "unknowns": UNK})
write("prototype_catalog.json", "C1B_PROTO_V1",
      {"prototypes": protos, "registry_note": "reviewer-frozen registry c1b_asset_id_registry.json"})
edges = []
for k, e in E.items():
    req = ex["ext_required"][k] if e["kind"] == "extension" else REQ.get(e["kind"])
    edges.append({"edge_id": k, "from": e["from"], "to": e["to"], "kind": e["kind"], "status": e["status"],
                  "resolution_rule": e["resolution_rule"], "origin": "HISTORICAL_A2", "delta_note": None,
                  "required": req, "required_evidence": EV[e["kind"]]})
write("dependency_graph.json", "C1B_DEP_V1",
      {"edges": edges, "counts_by_status": dict(collections.Counter(e["status"] for e in edges)),
       "counts_by_origin": dict(collections.Counter(e["origin"] for e in edges)), "delta_ledger": []})
rows, agg = [], {pr: collections.Counter() for pr in derive.PRESETS}
for rid, r in ex["rows"].items():
    p, pr = rid.rsplit("|", 1)
    rows.append({"row_id": rid, "path": p, "preset": pr, "states": r["states"], "interpretation": r["interpretation"],
                 "render_evidence_ref": None,
                 "a2_locator": "asset_runtime_usage.json#presets/%s/per_asset/%s" % (pr, p)})
    agg[pr].update("%s:%s" % kv for kv in r["states"].items())
car = [{"ur_id": u, "evidence_locator": c["evidence"], "severity": c["severity"],
        "responsible_next_task": c["responsible_next_task"], "missing_observation": c["missing_observation"],
        "verbatim_sha256": ex["carried"][u]} for u, c in ex["_car"].items()]
write("usage_crosswalk.json", "C1B_USE_V1",
      {"rows": rows, "aggregates": {k: dict(v) for k, v in agg.items()}, "carried_records": car})
pp = [dict(v, preset=k) for k, v in ex["storage"]["per_preset"].items()]
write("storage_accounting.json", "C1B_STO_V1",
      {"metric_a_file_bytes": ex["storage"]["metric_a"], "per_preset": pp, "resources": [], "resource_totals": {},
       "measured_vram_claimed": False, "grand_total_across_measures": None})
write("catalog_schema.json", "C1B_SCHEMA_V1", {"schemas": SCH["schemas"]})
write("schema_dispatch.json", "C1B_DISPATCH_V1", {"dispatch": SCH["dispatch"]})
cnt = collections.Counter
summ = {"files": len(recs), "edges": len(edges), "rows": len(rows), "protos": len(protos)}
summ["by_status"] = dict(cnt(e["status"] for e in edges))
summ["by_kind"] = dict(cnt(e["kind"] for e in edges))
summ["repeat_rows"] = sum(1 for k in E if not k.endswith("|1"))
summ["ext_required_true"] = sum(ex["ext_required"].values())
summ["sums"] = [sum(len(r[k]) for r in recs) for k in ("local_dep_ids", "embedded_ids", "precache_entry_refs")]
summ["rights"] = str(cnt((r["rights_documentary_status"], r["rights_operational_status"]) for r in recs))
summ["metric_a"] = ex["storage"]["metric_a"]
print(json.dumps(summ, indent=1))
