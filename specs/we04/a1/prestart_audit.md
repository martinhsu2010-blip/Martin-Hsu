# T-019A1 A1-G0 pre-start audit (Claude-review, 2026-12-04)

Result: **PRE-START PASS WITH GATED ITEMS.** Gemini does not start until the docs PR merges and Claude issues the English handoff with the exact SHA (G3).

| Item | Result |
|---|---|
| (a) WE-03 closure | PASS: D-121 (accepted with open notes: F2-C NOT_RUN D-120, benefit PENDING_EVIDENCE, M4 unruled, budget unpromoted, no WS23) |
| (b) approvals | PASS: Martin "批准" 2026-12-04 08:33 for master + A1 with G0 conditions C1-C15 (D-122) |
| (c) locks / registration | PASS: 0 open code PRs; T-019 / T-019A1 unused; D-013 protection re-checked |
| WE-01 fixtures | PASS: 8 of 8 hashes in `inputs_manifest.json` match on disk; base 84319439 |
| Source anchors | PASS: ten anchors present at spec lines (index.html d1a2f20a…, sw.js d974281f…) |
| (d) family coverage plan | PASS with gaps G-A, G-B below |
| (e) scratch/tools/readback | PARTIAL: G-C, G-D, G-E below |

## Road families found in source (all fields live on `ROAD_NET`, which `window.__VH` exposes)
1. Straight avenues `avenuesX` (6, half 12, paved end rules; avenues west of -340 stop at `hillAveZ`) and cross streets `crossZ` (15, half 11, `crossX0/X1`, pavedCrossWest/East).
2. Ribbons from `RIBBON_DEFS`: coastal highway (2 lanes, half 8.5), Vice Broadway (4, half 9), Sunset Diagonal (4, half 9); CatmullRom centripetal, `sampleCurve`.
3. Roundabout (one, at -240,0; rIn 16, rOut 28).
4. Hill/terrain road `hillRoad` and `terrainRoads` (half 7.5, with y), `terrainRegions`.
5. Elevated ring, `ring`, `ringAt`, `spurs` (elevH 10) from `buildElevatedData`.
6. Suburb roads `suburb`, `suburbRoads`.
7. AI `routes` (not roads; must not be counted as roads).
Verified as not exposed: `FAST_TRAVEL` (index.html 10212, module const) and mission anchors.

## Gated items (before or during Stage 1)
- **G-A** FAST_TRAVEL and mission anchors: read by Claude's static source parse; Gemini may use a read-only getter on a scratch copy (C7) only with hash, diff and fingerprint-equality proof.
- **G-B** Determinism: `Math.random` occurs 16 times; Claude lists which can touch road geometry before Stage 1 and the 3x clean-load fingerprints must agree.
- **G-C** Delivery path (C6): Martin uploads one archive file; chunk and size limit set in the Gemini handoff.
- **G-D** Rule table for R04/R05 (C5) written by Claude before Stage 3; Stage 1 does not need it.
- **G-E** Regression list (C11): AGENTS suite plus WE-03 frozen/regression, run once on the exact base; the paired-measurement waiver applies only while index.html and sw.js bytes equal the base.

## Stage plan (C4)
Stage 1 R01 + R02 + R07; Claude verifies denominator; Stage 2 R03; Stage 3 R04-R06; final archive, Claude recomputation (C8) and Martin acceptance. 15 normal loads (3 each PHONE_LOW and DESKTOP_HIGH, 1 each other 9 presets); scratch <= 1,200 lines.

## Not authorized
Any code PR, runtime change, road/terrain/building change, asset import, CACHE change, A2 or later nodes.
