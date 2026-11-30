# Claude scratch: reproducibility of PHONE_LOW 23:00 cells (BASE/BASE vs PR) — C1-C17 INCONCLUSIVE handling.
import json, sys
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); urls = {"BASE": W.serve("/home/claude/c1base"), "PR": W.serve("/home/claude/c1pr")}; out = []
with sync_playwright() as pw:
    for loc, x, z in (("CBD", -60, 0), ("Suburbs", -1060, -238)):
        for i in range(3):
            for side in (("BASE", "PR") if i % 2 == 0 else ("PR", "BASE")):
                r = W.one_session(H, pw, urls[side], "PHONE_LOW", loc, x, z, "23:00", 23.0, side); res = r["resources"]
                row = {"loc": loc, "side": side, "run": i, "dc": r["stats"]["draw_calls"]["p50"], "tri": r["stats"]["triangles"]["p50"], "meshes": res.get("meshes"), "skinned": res.get("skinnedMeshes"), "errors": r["page_errors"]}
                out.append(row); print(json.dumps(row), flush=True)
json.dump(out, open("/home/claude/c1review/night_repro.json", "w"), indent=1)
