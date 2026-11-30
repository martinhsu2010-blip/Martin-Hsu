# Claude scratch (T-018C1 review, C1-C17): BASE vs PR render grid, reusing the A1 harness session.
import json, sys
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
SIDES = {"BASE": "/home/claude/c1base", "PR": "/home/claude/c1pr"}
GRID = [(p, loc, x, z, t, h) for p in ("PHONE_LOW", "TABLET_MED", "DESKTOP_HIGH") for (loc, x, z) in (("CBD", -60, 0), ("Suburbs", -1060, -238)) for (t, h) in (("12:00", 12.0), ("23:00", 23.0))]
H = W.load_harness(); urls = {k: W.serve(v) for k, v in SIDES.items()}; out = []
with sync_playwright() as pw:
    for i, (p, loc, x, z, t, h) in enumerate(GRID):
        row = {"preset": p, "loc": loc, "time": t}
        for side in (("BASE", "PR") if i % 2 == 0 else ("PR", "BASE")):
            r = W.one_session(H, pw, urls[side], p, loc, x, z, t, h, side)
            row[side] = {"dc": r["stats"]["draw_calls"]["p50"], "tri": r["stats"]["triangles"]["p50"], "dc_set": sorted(set(r["samples"]["draw_calls"])), "tri_set": sorted(set(r["samples"]["triangles"])), "errors": r["page_errors"], "ph": r["ph_done"], "res": r["resources"]}
        row["dc_delta"] = row["PR"]["dc"] - row["BASE"]["dc"]; row["tri_delta"] = row["PR"]["tri"] - row["BASE"]["tri"]
        row["res_equal"] = row["PR"]["res"] == row["BASE"]["res"]
        out.append(row); print(p, loc, t, "dc", row["BASE"]["dc"], row["PR"]["dc"], "tri", row["BASE"]["tri"], row["PR"]["tri"], "res_equal", row["res_equal"], flush=True)
        json.dump(out, open("/home/claude/c1review/render_grid.json", "w"), indent=1)
