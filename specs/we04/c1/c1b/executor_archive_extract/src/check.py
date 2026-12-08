"""C1b checks (supplements 1 and 2). Usage: fixtures FREEZE_C1B FILE | real DIR CLONE BASE REV3 C1A_LER FREEZE_C1B."""
import collections
import copy
import json
import os
import sys

from jsonschema import Draft202012Validator

import derive

REQ = {"gltf_buffer": True, "gltf_image": True, "import_map": True, "source_constructed": True, "precache": False}


def check(b, sch):
    f, art, mem, disp = set(), b["artifacts"], b["archive_members"], sch["dispatch"]
    add = lambda c, n: f.add(n) if c else None
    add(any(m.startswith("/") or ".." in m for m in mem), "C1-01/S3_UNSAFE_MEMBER")
    listed = {x["path"] for x in art.get("manifest.json", {}).get("members", [])}
    for m in mem:
        add(m.endswith(".json") and m not in disp, "C1-09/D1_UNLISTED_JSON")
        add(m in disp and m != "manifest.json" and m not in listed, "C1-09/D1_OMITTED_FROM_MANIFEST")
    for n, sid in disp.items():
        add(n not in mem or n not in art, "C1-09/D1_DISPATCH_ARTIFACT_MISSING")
        add(n in art and any(Draft202012Validator(sch["schemas"][sid]).iter_errors(art[n])), "C1-09/SCHEMA_" + sid)
    if any("SCHEMA" in n or "MISSING" in n for n in f):
        return f
    for n in disp:
        add(n != "manifest.json" and derive.semhash(art[n]) != art[n]["semantic_hash"], "C1-09/D2_SEMANTIC_HASH")
    ext = b["external"]
    files = [r for r in art["file_catalog.json"]["records"]]
    F = {r["path"]: r for r in files}
    xf = ext["files"]
    add(len(F) != len(files) or set(F) != set(xf), "C1-01/S1_PATH_SET")
    for p in set(F) & set(xf):
        r, x = F[p], xf[p]
        add([r["sha256"], r["bytes"]] != [x["sha256"], x["bytes"]], "C1-01/S1_LOCAL_BYTES")
        add([r["rights_documentary_status"], r["rights_operational_status"]] != [x["rights_doc"], x["rights_op"]],
            "C1-02/R1_RIGHTS_STATUS")
        add(r["role"] != x["role"], "C1-03/CAT_ROLE")
    xe = ext["edges"]
    if "asset_dir_paths" in ext:
        for p, r in F.items():
            src = [e for e in xe.values() if e["from"] == p]
            want = [sorted({e["to"] for e in src if e["status"] == "VERIFIED_LOCAL" and e["kind"] != "precache"}),
                    sorted({e["to"] for e in src if e["status"] == "EMBEDDED" and "#" in e["to"]}),
                    sorted({e["to"] for e in xe.values() if e["kind"] == "precache"
                            and {"./": "index.html"}.get(e["to"], e["to"]) == p})]
            got = [sorted(r[k]) for k in ("local_dep_ids", "embedded_ids", "precache_entry_refs")]
            add(want != got, "C1-04/CAT_EDGE_FIELDS")
    pro = art["prototype_catalog.json"]["prototypes"]
    P = {p["asset_id"]: p for p in pro}
    add(len(P) != len(pro), "C1-03/CAT_ID_DUPLICATE")
    add(set(P) != set(ext["protos"]), "C1-03/CAT_PROTO_SET")
    for aid, p in P.items():
        paths = [r["path"] for r in p["file_refs"]]
        x = ext["protos"].get(aid, {})
        add([p["kind"], sorted(set(paths))] != [x.get("kind"), sorted(x.get("paths", []))], "C1-03/CAT_PROTO_SET")
        add(any(r["path"] not in F or r["sha256"] != F[r["path"]]["sha256"] for r in p["file_refs"]),
            "C1-03/CAT_ORPHAN_REF")
        cur = sorted("%s:%s" % (q, F[q]["sha256"]) for q in paths if q in F)
        add(len(cur) == len(paths) and p["revision_hash"] != derive.sha("\n".join(cur).encode()),
            "C1-03/CAT_REVISION_BYTES")
        add(p["production_admitted"] is not False, "C1-10/ISO_PRODUCTION_ADMITTED")
    dg = art["dependency_graph.json"]
    E = [e for e in dg["edges"] if e["origin"] == "HISTORICAL_A2"]
    ids = {e["edge_id"]: e for e in E}
    bad = [e for e in E if [e[k] for k in ("from", "to", "kind", "status")] !=
           [xe.get(e["edge_id"], {}).get(k) for k in ("from", "to", "kind", "status")]]
    add(len(ids) != len(E) or set(ids) != set(xe) or bad, "C1-04/DEP_EDGE_SET")
    low = {p.lower() for p in F}
    for e in dg["edges"]:
        t = e["to"]
        esc = t.startswith("/") or ".." in t or "://" in t
        case = t not in F and t != "./" and t.lower() in low
        vl = e["status"] == "VERIFIED_LOCAL"
        add(vl and esc, "C1-04/DEP_PATH_ESCAPE")
        add(vl and case, "C1-04/DEP_CASE")
        add(vl and not (esc or case) and t not in F and t != "./" and t.split("#")[0] not in F, "C1-04/DEP_UNRESOLVED")
        add(e["kind"] in REQ and e["required"] is not REQ[e["kind"]], "C1-04/DEP_REQUIRED_RULE")
        add(e["edge_id"] in ext.get("ext_required", {}) and e["required"] is not ext["ext_required"][e["edge_id"]],
            "C1-04/EXT_REQUIRED")
    cnt = lambda k: dict(collections.Counter(e[k] for e in dg["edges"]))
    add(dg["counts_by_status"] != cnt("status") or dg["counts_by_origin"] != cnt("origin"), "C1-04/DEP_COUNTS")
    uc = art["usage_crosswalk.json"]
    R = {r["row_id"]: r for r in uc["rows"]}
    add(len(R) != len(uc["rows"]) or set(R) != set(ext["rows"]), "C1-05/USE_ROW_SET")
    agg = collections.defaultdict(collections.Counter)
    for rid, r in R.items():
        st = r["states"]
        add(rid in ext["rows"] and st != ext["rows"][rid]["states"], "C1-05/USE_ROW_MISMATCH")
        add(r["interpretation"] != derive.INTERP.get(st["SCENE_REFERENCED"]), "C1-05/USE_INTERPRETATION")
        add(st["RENDER_OBSERVED"] == "TRUE" and not r["render_evidence_ref"], "C1-05/USE_RENDER_UNSUPPORTED")
        agg[r["preset"]].update("%s:%s" % kv for kv in st.items())
    add(uc["aggregates"] != {k: dict(v) for k, v in agg.items()}, "C1-05/USE_AGG")
    C = {c["ur_id"]: c for c in uc["carried_records"]}
    got = {u: derive.sha(c["missing_observation"].encode()) for u, c in C.items()}
    add(got != ext["carried"] or any(c["verbatim_sha256"] != got[u] or c["evidence_locator"] != ext["carried_loc"][u]
                                     for u, c in C.items() if u in ext["carried_loc"]), "C1-05/USE_CARRIED")
    st = art["storage_accounting.json"]
    ma, xs = st["metric_a_file_bytes"], ext["storage"]
    fsum = lambda ps: sum(F[p]["bytes"] for p in ps if p in F)
    sums = [fsum(ext["asset_scope"]) != ma["all_local_bytes"], fsum(F) != ma["runtime_ledger_bytes"]]
    sums.append("asset_dir_paths" in ext and fsum(ext["asset_dir_paths"]) != ma["asset_dir_bytes"])
    add(ma != xs["metric_a"] or any(sums), "C1-05/STO_FILE_SUM")
    pp = {x["preset"]: {k: v for k, v in x.items() if k != "preset"} for x in st["per_preset"]}
    add(pp != xs["per_preset"], "C1-05/STO_PRESET")
    add(st["measured_vram_claimed"] is not False or any(x["gpu_basis"] != "ESTIMATE_KNOWN_FORMAT_SUBSET"
                                                         for x in st["per_preset"]), "C1-05/STO_VRAM_CLAIM")
    add(st["grand_total_across_measures"] is not None, "C1-05/STO_GRAND_TOTAL")
    once = {(r["measure"], r["share_key"]): r["bytes"] for r in st["resources"]}
    tot = collections.Counter()
    for (m, _), v in once.items():
        tot[m] += v
    add(st["resource_totals"] != dict(tot), "C1-05/STO_DOUBLECOUNT")
    return f


def verdict(name, primary, also, got):
    ok = (not got) if primary is None else (primary in got and got - {primary} <= set(also))
    print(name, "expected", primary, "got", sorted(got), "OK" if ok else "FAIL")
    return ok


def fixtures(path, sch):
    fx = json.load(open(path))
    res = [verdict("valid", None, [], check(fx["valid"], sch))]
    for k, m in fx["mutations"].items():
        also = m.get("allowed_also", sorted(check(m["bundle"], sch)))
        res.append(verdict(k, None if "POSITIVE" in k else m["primary"], also, check(m["bundle"], sch)))
    return all(res)


def shuffle(b):
    for a in b["artifacts"].values():
        for k, v in a.items():
            if isinstance(v, list):
                a[k] = [dict(e, **{q: w[::-1] for q, w in e.items() if derive.strs(w) or q == "file_refs"})
                        if isinstance(e, dict) else e for e in v[::-1]]


def real(d, sch, ex):
    mem = sorted(os.path.relpath(os.path.join(r, n), d) for r, _, ns in os.walk(d) for n in ns)
    rd = lambda p: open(os.path.join(d, p), "rb").read()
    b = {"archive_members": mem, "artifacts": {m: json.loads(rd(m)) for m in mem if m in sch["dispatch"]},
         "external": ex}
    rows = b["artifacts"]["manifest.json"]["members"]
    hb = [x["path"] for x in rows if [x["bytes"], x["sha256"]] != [len(rd(x["path"])), derive.sha(rd(x["path"]))]]
    print("manifest rows", len(rows), "members", len(mem), "bytes_sha_mismatch", hb,
          "missing", sorted(set(mem) - {x["path"] for x in rows} - {"manifest.json"}))
    ok = [verdict("REAL_OUTPUTS", None, [], check(b, sch)), not hb]
    muts = [("SELF_19a_omit", "C1-09/D1_OMITTED_FROM_MANIFEST",
             lambda m: m["artifacts"]["manifest.json"]["members"].pop(
                 [x["path"] for x in rows].index("usage_crosswalk.json"))),
            ("SELF_19b_extra_json", "C1-09/D1_UNLISTED_JSON", lambda m: m["archive_members"].append("extra.json")),
            ("SELF_20a_semantic", "C1-09/D2_SEMANTIC_HASH",
             lambda m: m["artifacts"]["prototype_catalog.json"]["prototypes"][0].update(name="changed")),
            ("SELF_20c_shuffle", None, shuffle)]
    for name, want, fn in muts:
        m = copy.deepcopy(b)
        fn(m)
        ok.append(verdict(name, want, [], check(m, sch)))
    return all(ok)


if __name__ == "__main__":
    a = sys.argv
    SCH = json.load(open((a[2] if a[1] == "fixtures" else a[7]) + "/c1b_schemas.json"))
    if a[1] == "fixtures":
        good = fixtures(a[3], SCH)
    else:
        X = derive.expected(a[3], a[4], a[5], a[6], a[7] + "/c1b_asset_id_registry.json",
                            "specs/we04/a2/stage3/unresolved_register.json")
        good = real(a[2], SCH, X) and not X["_mismatch"]
    print("ALL_OK" if good else "SOME_FAIL")
    sys.exit(0 if good else 1)
