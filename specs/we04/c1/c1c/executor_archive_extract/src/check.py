"""C1c checker (c1c_freeze.md 6 + supplement 1). Usage: FREEZE fixtures F... | FREEZE real STAGE ARCHIVE."""
import copy
import hashlib
import json
import os
import re
import sys
import tarfile
from collections import Counter

TY = {"object": dict, "string": str, "integer": int, "boolean": bool, "array": list, "null": type(None)}
S, R = {}, {}


def load(fz):
    for g, n in ((S, "c1c_schemas.json"), (R, "c1c_registry.json")):
        g.update(json.load(open(os.path.join(fz, n))))


def ok(v, s):
    ts = s.get("type") or []
    ts = [ts] if isinstance(ts, str) else ts
    if ts and not any(isinstance(v, TY[t]) and (t != "integer" or not isinstance(v, bool)) for t in ts):
        return False
    if isinstance(v, str) and not re.search(s.get("pattern", ""), v):
        return False
    if isinstance(v, int) and v < s.get("minimum", v):
        return False
    if isinstance(v, list):
        return all(ok(i, s.get("items", {})) for i in v)
    if not isinstance(v, dict):
        return True
    props, extra = s.get("properties", {}), s.get("additionalProperties", True)
    if any(k not in v for k in s.get("required", [])) or (extra is False and set(v) - set(props)):
        return False
    return all(ok(x, props.get(k, extra if isinstance(extra, dict) else {})) for k, x in v.items())


def ss(v):
    return sorted(v) if isinstance(v, list) and all(isinstance(z, str) for z in v) else v


def semhash(a, sid):
    a = {k: copy.deepcopy(v) for k, v in a.items() if k not in S["volatile_keys"]}
    sk = S["sort_keys_for_semantic_hash"]
    for k, f in ([sk[sid]] if sid in sk else []) + S["extra_sort_for_semantic_hash"].get(sid, []):
        a[k] = sorted(a[k], key=lambda e: e[f])
    for k, v in a.items():
        if isinstance(v, list):
            a[k] = [{x: ss(y) for x, y in e.items()} if isinstance(e, dict) else e for e in ss(v)]
    body = json.dumps(a, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(body.encode("utf-8")).hexdigest()


def c106(s, mem, texts, f):
    reg = {x["field_id"]: x for x in R["fields"]}
    if sorted(x["field_id"] for x in s["fields"]) != sorted(reg):
        f.add("C1-06/STD_FIELD_SET")
    for x in s["fields"]:
        r = reg.get(x["field_id"], x)
        empty = not all(x[k].strip() for k in ("requirement", "source_clause", "future_gate"))
        u, unk = x["unknown_reason"], x["state"] == "UNKNOWN_DOCUMENTED"
        reason = not (u or "").strip() if unk else u is not None
        big = len(x["requirement"]) > R["limits"]["requirement_max_chars"] or not unk and x["state"] != "DEFINED"
        if empty or reason or big or (x["state"], x["group"]) != (r["state"], r["group"]):
            f.add("C1-06/STD_FIELD_DEFINITION")
    if s["standard_status"] != "PROPOSAL_ONLY":
        f.add("C1-06/STD_READY_CLAIM")
    if sorted(s["collision_classes"]) != sorted(R["collision_classes"]):
        f.add("C1-06/STD_COLLISION_CLASSES")
    ai = s["ai_reference"]
    nots = all(ai[k] is True for k in ("not_mesh", "not_texture_ready", "not_collision_proxy", "not_ownership_proof"))
    if ai["default_use"] != "REFERENCE_ONLY" or not nots or ai["grants_asset_permission"] or ai["grants_rights"]:
        f.add("C1-06/AI_NOT_ASSET")
    if sorted(ai["provenance_fields"]) != sorted(R["ai_provenance_fields"]):
        f.add("C1-06/AI_PROVENANCE_SET")
    ids = R["admission_steps"]
    want = [(d, i + 1, ids[i - 1] if i else None, False) for i, d in enumerate(ids)]
    got = sorted((x["step_id"], x["order"], x["requires_prior"], x["grants_permission"]) for x in s["admission_steps"])
    if got != want:
        f.add("C1-06/ADM_STEPS")
    md = {"vhap_production_standard.md": list(reg), "asset_admission_checklist.md": ids,
          "art_reference_policy.md": R["ai_provenance_fields"]}
    if any(m not in mem or m not in texts or any(t not in texts[m] for t in ts) for m, ts in md.items()):
        f.add("C1-06/MD_COVERAGE")


def c107(p, f):
    reg, sl = {x["slot_id"]: x for x in R["slots"]}, p["slots"]
    if sorted(x["slot_id"] for x in sl) != sorted(reg):
        f.add("C1-07/SEED_SLOT_SET")
    fam, gr = Counter(x["family"] for x in sl), Counter(x["grade"] for x in sl)
    rfg = R["family_grade_counts"]
    fg = {k: Counter(x["grade"] for x in sl if x["family"] == k) for k in set(fam) | set(rfg)}
    if p["family_counts"] != R["family_counts"] or fam != Counter(R["family_counts"]):
        f.add("C1-07/SEED_FAMILY_COUNTS")
    if p["grade_counts"] != R["grade_counts"] or gr != Counter(R["grade_counts"]):
        f.add("C1-07/SEED_GRADE_COUNTS")
    if p["family_grade_counts"] != rfg or fg != {k: Counter(rfg.get(k, {})) for k in fg}:
        f.add("C1-07/SEED_FAMILY_GRADE")
    for x in sl:
        r = reg.get(x["slot_id"], x)
        if (x["family"], x["grade"]) != (r["family"], r["grade"]):
            f.add("C1-07/SEED_SLOT_GRADE")
        nulls = (x["assigned_file"], x["budget"], x["asset_id"]) != (None, None, None)
        if x["status"] != "PLANNING_ONLY" or nulls or x["approved"] is not False or not x["intended_use"].strip():
            f.add("C1-07/SEED_PLANNING_ONLY")
        if any(t["state"] != "UNKNOWN" or not (t["unknown_reason"] or "").strip() for t in x["target_inputs"].values()):
            f.add("C1-07/SEED_TARGET_INPUTS")
        ids, reuse = x["reuse_candidate_ids"], x["candidate_route"] == "REUSE_CANDIDATE_UNVERIFIED"
        bad_ids = set(ids) - set(R["c1b_asset_ids"]) or len(set(ids)) != len(ids)
        if x["candidate_route"] not in R["routes"] or bad_ids or reuse != bool(ids):
            f.add("C1-07/SEED_REUSE_REF")
        refs = sorted((r["asset_id"], r["c1b_status"]) for r in x["reuse_status_refs"])
        if refs != sorted((i, R["c1b_reuse_status"].get(i)) for i in ids):
            f.add("C1-07/SEED_REUSE_STATUS")
        if x["collision_class"] not in R["collision_classes"]:
            f.add("C1-07/SEED_COLLISION_CLASS")
        v = x["validation_requirements"]
        if not v or "LICENSE" not in v or set(v) - set(R["validation_requirements"]) or len(set(v)) != len(v):
            f.add("C1-07/SEED_VALIDATION_REQ")


def check(b):
    mem, A, D, f = b["archive_members"], b["artifacts"], S["dispatch"], set()
    if any(m.startswith("/") or ".." in m.split("/") for m in mem):
        f.add("C1-01/S3_UNSAFE_MEMBER")
    js = {m for m in mem if m.endswith(".json")}
    if js - set(D):
        f.add("C1-09/D1_UNLISTED_JSON")
    if any(d not in js or d not in A for d in D):
        f.add("C1-09/D1_DISPATCH_ARTIFACT_MISSING")
    man = {r.get("path") for r in A.get("manifest.json", {}).get("members", []) if isinstance(r, dict)}
    if set(D) - {"manifest.json"} - man:
        f.add("C1-09/D1_OMITTED_FROM_MANIFEST")
    for n, sid in sorted(D.items()):
        a = A.get(n)
        if a is not None and not ok(a, S["schemas"][sid]):
            f.add("C1-09/SCHEMA_" + sid)
    if any(x.startswith("C1-09/SCHEMA_") for x in f):
        return f
    if any((A[n]["schema_id"], A[n]["schema_version"]) != (sid, "1.0") for n, sid in D.items() if n in A):
        f.add("C1-09/SCHEMA_HEADER")
    sch, dis = A.get("c1c_schema.json", {}), A.get("c1c_dispatch.json", {})
    if sch.get("schemas", S["schemas"]) != S["schemas"] or dis.get("dispatch", D) != D:
        f.add("C1-09/SCHEMA_COPY")
    if any(n in A and sid != "C1C_MANIFEST_V1" and A[n]["semantic_hash"] != semhash(A[n], sid) for n, sid in D.items()):
        f.add("C1-09/D2_SEMANTIC_HASH")
    std, seed = A.get("production_standard.json"), A.get("prototype_seed_plan.json")
    if std:
        c106(std, mem, b["texts"], f)
        if any(std["flags"].values()):
            f.add("C1-10/ISO_FLAGS")
    if seed:
        c107(seed, f)
    free = [t for x in (std or {}).get("fields", []) for t in (x["requirement"], x["unknown_reason"], x["future_gate"])]
    free += [x["description"] for x in (std or {}).get("admission_steps", [])]
    for x in (seed or {}).get("slots", []):
        free += [x["intended_use"]] + [t["unknown_reason"] for t in x["target_inputs"].values()]
    if any(p in (t or "").lower() for t in free for p in R["overclaim_phrases"]):
        f.add("C1-10/OVERCLAIM_PHRASE")
    return f


def verdict(name, primary, also, got):
    good = not got if primary is None else primary in got and got - {primary} <= set(also)
    print("PASS" if good else "FAIL", name, "primary=%s" % primary, "got=%s" % sorted(got))
    return good


def fixtures(paths):
    res, valids = [], set()
    for p in paths:
        fx = json.load(open(p))
        valids.add(json.dumps(fx["valid"], sort_keys=True))
        res.append(verdict(os.path.basename(p) + ":valid", None, [], check(fx["valid"])))
        for k, m in sorted(fx["mutations"].items()):
            res.append(verdict(k, m["primary"], m["allowed_also"], check(m["bundle"])))
    print("identical_valid_bundles", len(valids) == 1, "cases", len(res))
    return res + [len(valids) == 1]


def real(stage, arc):
    man = json.load(open(os.path.join(stage, "manifest.json")))
    mem = [r["path"] for r in man["members"]] + ["manifest.json"]
    t = tarfile.open(arc, "r:xz")
    tm = {i.name: i for i in t.getmembers()}
    rows = [(r["path"], r["bytes"], r["sha256"]) for r in man["members"]]
    tar_rows = [(n, i.size, hashlib.sha256(t.extractfile(i).read()).hexdigest()) for n, i in tm.items() if i.isreg()]
    pack_ok = sorted(tm) == sorted(mem) and len(mem) == len(set(mem)) and all(i.isreg() for i in tm.values())
    pack_ok = pack_ok and sorted(rows) == sorted(r for r in tar_rows if r[0] != "manifest.json")
    print("tar_vs_manifest", pack_ok, "members", len(tm), "unpacked", sum(i.size for i in tm.values()))
    b = {"archive_members": mem, "texts": {}, "artifacts": {}}
    for m in mem:
        if m.endswith(".json") or m.endswith(".md"):
            raw = open(os.path.join(stage, m), encoding="utf-8").read()
            b["artifacts" if m.endswith(".json") else "texts"][m] = json.loads(raw) if m.endswith(".json") else raw
    res = [pack_ok, verdict("REAL", None, [], check(b))]
    a = copy.deepcopy(b)
    a["artifacts"]["manifest.json"]["members"] = [r for r in man["members"] if r["path"] != "production_standard.json"]
    res.append(verdict("SELF_19a_omit_from_manifest", "C1-09/D1_OMITTED_FROM_MANIFEST", [], check(a)))
    a = copy.deepcopy(b)
    a["archive_members"].append("extra_unknown.json")
    a["artifacts"]["extra_unknown.json"] = {"schema_id": "UNKNOWN_V1"}
    res.append(verdict("SELF_19b_unlisted_json", "C1-09/D1_UNLISTED_JSON", [], check(a)))
    a = copy.deepcopy(b)
    a["artifacts"]["prototype_seed_plan.json"]["slots"][0]["intended_use"] += " (tampered)"
    res.append(verdict("SELF_20a_semantic_tamper", "C1-09/D2_SEMANTIC_HASH", [], check(a)))
    a = copy.deepcopy(b)
    for n, k in (("production_standard.json", "fields"), ("production_standard.json", "admission_steps"),
                 ("production_standard.json", "collision_classes"), ("prototype_seed_plan.json", "slots")):
        a["artifacts"][n][k].reverse()
    for x in a["artifacts"]["prototype_seed_plan.json"]["slots"]:
        x["validation_requirements"].reverse()
    res.append(verdict("SELF_20c_POSITIVE_CONTROL_shuffle", None, [], check(a)))
    return res


if __name__ == "__main__":
    load(sys.argv[1])
    out = fixtures(sys.argv[3:]) if sys.argv[2] == "fixtures" else real(*sys.argv[3:5])
    print("ALL_PASS" if all(out) else "SOME_FAIL", sum(map(bool, out)), "of", len(out))
    sys.exit(0 if all(out) else 1)
