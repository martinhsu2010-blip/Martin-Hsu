"""C1b regression: 22 frozen commands (regression_runner.sh), each via a logger. Usage: CL CLONE BASE ID."""
import subprocess
import sys

CL, CLONE, BASE, ATTEMPT = sys.argv[1:5]
WE03 = ["frozen_sections", "a2_diagnostics", "b_chunk_registry", "c1_asset_registry", "c2_fixture", "c2b_replay",
        "c3_visual_lifecycle", "c4_lod_controller", "d_collision_lifecycle", "e1_predictive_scheduler",
        "e2_destination_readiness", "f1_stress", "f1_report"]
CMDS = [["python3", "tools/test/syntax_check.py"], ["python3", "tools/test/i18n_check.py"],
        ["node", "tools/test/i18n_check.mjs"], ["node", "tools/test/hud_check.mjs"],
        ["node", "tools/test/camera_check.mjs", BASE], ["node", "tools/test/traffic_check.mjs"],
        ["node", "tools/test/collision_check.mjs"], ["node", "tools/test/suburb_check.mjs"],
        ["node", "tools/test/urban_check.mjs"]]
CMDS += [["node", "tools/test/we03_%s_check.mjs" % t] for t in WE03]
codes = []
for c in CMDS:
    p = subprocess.run(["python3", "-I", CL, ATTEMPT, "--"] + c, cwd=CLONE, capture_output=True, text=True)
    codes.append(p.returncode)
    print(p.returncode, " ".join(c), p.stdout.strip().splitlines()[-1])
print("exit0", codes.count(0), "of", len(codes))
