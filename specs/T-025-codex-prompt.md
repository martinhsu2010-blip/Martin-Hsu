# Codex prompt — T-025 S0 only (safe to start before approval: no repo asset changes)

Repo martinhsu2010-blip/Martin-Hsu. Read `AGENTS.md` and `specs/T-025-spec-v1.0-draft.md`. Do **S0 only**, on a branch `codex/T-025-s0-blender-probe`, one PR, no changes to `index.html`, `sw.js`, docs, or any binary asset in the repo.
1. In your sandbox try, in order: `pip install bpy`; else download Blender portable from the official site; else report blocked. Record versions.
2. Write `tools/blender/probe.py`: build a building bay (box wall with a recessed window, frame, sill, vertex colours), export `bpy.ops.export_scene.gltf` GLB to a temp dir (not committed).
3. Install `@gltf-transform/cli` and `gltf-validator`; run optimize + validate; print sizes, triangle counts, and elapsed time.
4. PR contains only `tools/blender/probe.py` and `tools/blender/S0-REPORT.md` (commands run, versions, results, what failed, whether S1 is feasible in your sandbox and how long a full kit build takes).
Stop after S0. If anything is blocked, say so in the report; do not invent results.
