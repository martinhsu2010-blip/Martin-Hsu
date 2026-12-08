"""C1b expected data from sources (Rev 3, BASE git, ledger, C1a, registry) and the semantic hash (supplement 2)."""
import collections
import hashlib
import json
import subprocess

PRESETS = ["PHONE_LOW", "PHONE_MED", "TABLET_LOW", "TABLET_MED", "TABLET_HIGH", "DESKTOP_MED", "DESKTOP_HIGH",
           "DESKTOP_ULTRA", "IGPU_LOW", "IGPU_MED", "IGPU_HIGH"]
STATES = ["FILE_PRESENT", "SOURCE_REFERENCED", "PRECACHE_LISTED", "FETCHED", "DECODED_LOADED", "SCENE_REFERENCED",
          "RENDER_OBSERVED", "FAILED", "UNKNOWN"]
INTERP = {"TRUE": "OBSERVED_AT_BOOT", "FALSE": "UNOBSERVED_AT_BOOT", "NOT_APPLICABLE": "NOT_SCENE_ASSET",
          "UNKNOWN": "UNKNOWN_NO_PATCHING"}
ERRATA = {"css/app.css": ("UNKNOWN", "BLOCKED"), "libs/draco/draco_decoder.js": ("PARTIAL", "REVIEW_REQUIRED"),
          "libs/draco/draco_decoder.wasm": ("PARTIAL", "REVIEW_REQUIRED"),
          "libs/draco/draco_wasm_wrapper.js": ("PARTIAL", "REVIEW_REQUIRED")}
KEYS = {"records": "path", "prototypes": "asset_id", "edges": "edge_id", "rows": "row_id", "per_preset": "preset",
        "carried_records": "ur_id", "resources": "resource_id"}
LEDGER = "specs/we04/c1/freeze/runtime_ledger_BASE_29b06306.tsv"


def sha(b):
    return hashlib.sha256(b).hexdigest()


def strs(v):
    return isinstance(v, list) and all(isinstance(x, str) for x in v)


def elem(e):
    o = {k: sorted(v) if strs(v) else v for k, v in e.items()}
    if "file_refs" in o:
        o["file_refs"] = sorted(o["file_refs"], key=lambda r: r["path"])
    return o


def semhash(art):
    o = {k: v for k, v in art.items() if k not in ("generated_utc", "semantic_hash")}
    for k, v in o.items():
        if strs(v):
            o[k] = sorted(v)
        elif isinstance(v, list):
            o[k] = sorted((elem(e) for e in v), key=lambda e: e[KEYS[k]])
    return sha(json.dumps(o, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode())


def blobs(clone, base, paths):
    inp = "".join("%s:%s\n" % (base, p) for p in paths).encode()
    out = subprocess.run(["git", "-C", clone, "cat-file", "--batch"], input=inp, capture_output=True).stdout
    res, i = {}, 0
    for p in paths:
        j = out.index(b"\n", i)
        n = int(out[i:j].split()[2])
        res[p] = out[j + 1:j + 1 + n]
        i = j + 2 + n
    return res


def expected(clone, base, rev3, c1a_ler, registry, register):
    ld = lambda n: json.load(open(rev3 + "/" + n))
    inv, dep, use, sto = ld("asset_file_inventory.json"), ld("asset_dependency_graph.json"), \
        ld("asset_runtime_usage.json"), ld("asset_storage_accounting.json")
    tsv = [ln.split("\t") for ln in blobs(clone, base, [LEDGER])[LEDGER].decode().splitlines() if ln.strip()]
    tsv = [r for r in tsv if r[0] != "path"]
    git = blobs(clone, base, [r[0] for r in tsv])
    mism = [r[0] for r in tsv if [int(r[1]), r[2]] != [len(git[r[0]]), sha(git[r[0]])]]
    ler = {r["path"]: r for r in json.load(open(c1a_ler))["records"]}
    a2 = {f["path"]: f for f in inv["files"]}
    files = {}
    for p, b in git.items():
        top = p.split("/")[0]
        role = "asset" if top in ("models", "textures", "fonts", "icons") else "runtime-support"
        r = ler.get(p)
        st = ("NOT_IN_C1A_SCOPE",) * 2 if r is None else (r["documentary_status"], r["operational_status"])
        st = ERRATA.get(p, st)
        files[p] = {"sha256": sha(b), "bytes": len(b), "role": "component" if top == "libs" else role,
                    "rights_doc": st[0], "rights_op": st[1]}
    edges, seen = {}, collections.Counter()
    for e in dep["edges"]:
        t = (e["from"], e["to"], e["kind"])
        seen[t] += 1
        edges["%s|%s|%s|%d" % (t + (seen[t],))] = e
    extreq = {k: e["to"] in a2.get(e["from"], {}).get("metadata", {}).get("extensionsRequired", [])
              for k, e in edges.items() if e["kind"] == "extension"}
    reg = json.load(open(registry))["registry"]
    protos = {}
    for key, aid in reg.items():
        own = [e["to"] for e in dep["edges"] if e["from"] == key and e["status"] == "VERIFIED_LOCAL"
               and e["kind"] in ("gltf_buffer", "gltf_image")]
        protos[aid] = {"kind": "PROCEDURAL" if key.startswith("PROC_") else "FILE_MODEL",
                       "paths": ["index.html"] if key.startswith("PROC_") else sorted(set([key] + own)), "key": key}
    tv = lambda v: "TRUE" if v is True else "FALSE" if v is False else "UNOBSERVED" if v is None else v
    rows = {}
    for pr in PRESETS:
        for p, a in use["presets"][pr]["per_asset"].items():
            st = {s: tv(a[s]["fetched"] if s == "FETCHED" else a[s]) for s in STATES}
            rows[p + "|" + pr] = {"states": st, "interpretation": INTERP[st["SCENE_REFERENCED"]]}
    ur = {e["id"]: e for e in json.loads(blobs(clone, base, [register])[register])["entries"]}
    car = {u: ur[u] for u in ("UR-A2-012", "UR-A2-013", "UR-A2-014")}
    tot = inv["totals"]
    asset_dir = [p for p in a2 if p.split("/")[0] + "/" in inv["scope_dirs"]]
    metric_a = {"asset_dir_file_count": tot["tracked_file_count"], "asset_dir_bytes": tot["tracked_file_bytes_total"],
                "all_local_file_count": tot["all_local_dependency_file_count"],
                "all_local_bytes": tot["all_local_dependency_bytes_total"],
                "dedup_view_bytes": tot["all_local_dedup_view_bytes"], "runtime_ledger_file_count": len(tsv),
                "runtime_ledger_bytes": sum(int(r[1]) for r in tsv)}
    pp = {k: dict(v, gpu_basis="ESTIMATE_KNOWN_FORMAT_SUBSET")
          for k, v in sto["metric_2_3_runtime_estimates_by_preset"].items()}
    return {"files": files, "asset_scope": sorted(a2), "asset_dir_paths": sorted(asset_dir), "edges": edges,
            "ext_required": extreq, "protos": protos, "rows": rows,
            "carried": {u: sha(r["missing_observation"].encode()) for u, r in car.items()},
            "carried_loc": {u: r["evidence"] for u, r in car.items()},
            "storage": {"metric_a": metric_a, "per_preset": pp, "resource_totals": {}},
            "_mismatch": mism, "_a2": a2, "_car": car, "_src": ld("asset_source_ledger.json"), "_ler": ler}
