# Codex prompt — T-032 L1 S2a-1: port the verified Mount Cresta surface into the game (HIGH; start only after Martin's go)

What this is for: the mountain in World 2 gets the final shape that passed every gate in Claude's prototype. You port it; you do not redesign it. Expected time: about 2-3 h Codex, Claude's review about 1 h.

Spec: `specs/T-032-L1S2-spec-v1.0.md` s9.2 (D-315). Reference: `tools/world2/cresta_proto.mjs` and `tools/world2/cresta/` (read `README.md`). Run `tools/world2/cresta/run.sh` first; it must print `FAILS: none` and the s9.2 item 8 numbers. If it does not, stop and report. **Where s9.2 and the prototype differ, the prototype wins.** Earlier drafts #421-#436 stay open; do not build on their formulas.

Task (one PR `codex/T-032-S2a1`; never edit `sw.js` or docs):
1. **Bake tool** `tools/world2/cresta/bake.mjs` (imports or extracts the prototype's station solver and surface; no copy-and-drift):
   - Writes the summit-area heights on the world 4 m grid nodes (x -1660..-852, z 352..1432) as **difference from `baseHeightFn`**, Int16 at 0.01 m.
   - Output goes to `js/world2/cresta-data.js` (an ES module exporting the origin, size and a base64 string), deterministic byte for byte.
   - Report the file size.
2. **`terrain.js`:**
   - Add the Palma bed amendment exactly as in the prototype.
   - `heightFn(x, z)` = `baseHeightFn` plus the baked difference.
   - Inside the area, use bilinear interpolation on the baked nodes. At nodes, the result must match the prototype surface within 0.01 m.
   - No change outside the area, except Palma.
   - `bakeTerrain` keeps its interface.
   - Adding the data must not slow loading by more than 50 ms on TABLET/MED (measure it).
3. **`tools/world2/mountain_check.mjs`** with the frozen gates:
   - It loads the **game** terrain (not the prototype) plus the route from `turtle.json` and the solver.
   - It runs the prototype's survey, road metrics and accuracy checks, with the s9.2 cross-slope exemption.
   - It prints the same summary as `summary.cjs`.
   - It exits non-zero on any failure.
   - Add it to CI next to the existing World 2 checks.
4. **Corridor fixture:** add a new corridor fixture for the summit route (stations every 1 m with deck height) beside the existing World 2 fixtures, and keep the existing road and collision tests green.
5. **`hw2_check.py`:** mountain teleport points (-980, 690) and (-1240, 860), plus a summit-east pose (at the pad, looking east). No falls through the ground and no NaN on any profile.
6. **Re-run everything:**
   - `mountain_check.mjs`;
   - the existing World 2 checks and `hw2_check.py`;
   - the C3/C4 browser checks if `index.html` changed (it should not).
   - Report the draw calls in World 2 before and after (they must not change).

**Stop rule:** if any gate fails in `mountain_check.mjs` on the game terrain, do not tune the formula. Stop and report the gate, the location, the margin and the prototype value at the same place.

Report back:
- the PR link;
- the `mountain_check.mjs` summary next to the s9.2 item 8 numbers;
- the data file size and load time;
- the maximum node difference between the game terrain and the prototype;
- `hw2_check.py` results;
- the new files to add to the `sw.js` cache list (Claude adds them at release).

Leave the PR as a draft; do not merge.
