#!/usr/bin/env python3
"""T-018B independent physics pairs (Claude-owned, COLLAB 4.3 / D-029 method, B-C1/B-C14).

Two checkouts are served side by side: A = BASE, B = PR (use the same checkout twice for the BASE/BASE control).
Per preset: N pairs, each pair = two fresh Chrome sessions (900 warm-up + 360 recorded physicsWorld.step(1/60,1/60,3) at
(-60,0)), order alternating. Reports each pair's median ratio B/A, the overall median, bodies/shapes equality, and the
D-029 verdicts: control validity window [0.75, 1.33]; PR cap median <= 1.25. Headless SwiftShader numbers are not device FPS.
Usage: we03_b_measure.py --a DIR --b DIR --presets PHONE_LOW,TABLET_MED,DESKTOP_HIGH --pairs 5 --out FILE.json
"""
import argparse, json, statistics, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import we03_baseline as W

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--a", required=True); ap.add_argument("--b", required=True)
    ap.add_argument("--presets", default="PHONE_LOW,TABLET_MED,DESKTOP_HIGH")
    ap.add_argument("--pairs", type=int, default=5); ap.add_argument("--out", required=True)
    ap.add_argument("--mode", choices=["control", "pr"], default="control")
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright
    H = W.load_harness(); url = {"A": W.serve(Path(a.a)), "B": W.serve(Path(a.b))}
    out = {"mode": a.mode, "a": a.a, "b": a.b, "pairs_requested": a.pairs, "window": [0.75, 1.33], "cap": 1.25, "presets": {}}
    with sync_playwright() as p:
        for preset in a.presets.split(","):
            rows = []
            for i in range(a.pairs):
                order = ["A", "B"] if i % 2 == 0 else ["B", "A"]; rec = {}; t0 = time.time()
                for s in order: rec[s] = W.physics_side(H, p, url[s], preset)
                ma, mb = (statistics.median(rec[s]["samples"]) for s in "AB")
                rows.append({"order": order, "median_ms_A": round(ma, 5), "median_ms_B": round(mb, 5), "ratio_B_over_A": round(mb / ma, 5),
                             "bodies": {s: rec[s]["bodies"] for s in "AB"}, "shapes": {s: rec[s]["shapes"] for s in "AB"}})
                print(preset, i, order, rows[-1]["ratio_B_over_A"], f"{time.time()-t0:.0f}s", flush=True)
            med = statistics.median(r["ratio_B_over_A"] for r in rows)
            same = all(r["bodies"]["A"] == r["bodies"]["B"] and r["shapes"]["A"] == r["shapes"]["B"] for r in rows)
            verdict = ("VALID" if 0.75 <= med <= 1.33 else "INVALID_CONTROL") if a.mode == "control" else ("PASS" if med <= 1.25 else "FAIL")
            out["presets"][preset] = {"pairs": rows, "median_ratio": round(med, 5), "bodies_shapes_equal": same, "verdict": verdict}
            Path(a.out).write_text(json.dumps(out, indent=1))
    print(json.dumps({k: (v["median_ratio"], v["verdict"], v["bodies_shapes_equal"]) for k, v in out["presets"].items()}))

if __name__ == "__main__":
    main()
