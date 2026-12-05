# WE-04A2 — Claude-review verification record (staged)

Base `2549a5066fee52f8ed8a00b75237844fca501511` (index.html `d1a2f20a…a082`, sw.js `d974281f…4329`, CACHE `vh-2026-12-02-02`; byte-identical to base throughout; A2-C10 waiver conditions held). Gemini Antigravity, verification-only, tracked files 0, runtime 0, no PRs. Evidence is descriptive only; no engineering verdict, no B1/C1 authorization, no canonical layout, no asset import, no CACHE change, no budget promotion.

## Files of record (raw archives are NOT in the repo)
| Stage | File | Bytes | SHA-256 |
|---|---|---|---|
| 1 Rev 2 | `we04a2_stage1_raw_evidence.tar.xz` | 1,012,304 | `74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded` |
| 2 Rev 3 | `we04a2_stage2_raw_evidence.tar.xz` | 47,216 | `13d37314b11efae12b0af3d839c8dbeba1dce6f90175c5115c5e932bf80a0e85` |
| 3 | `we04a2_stage3_raw_evidence.tar.xz` | 2,479,952 | `3cc52692967542c44d562fab89f18fdf66fdde78296bf44b5b1793200a6fe9d4` |
Not in the repo: raw loads, `asset_runtime_usage.json` (973 KB), `production_baseline.json` (2.0 MB, identical to the 48 cell files), 48 cell JSONs, 48 screenshots, scratch sources, commands logs. Small stage outputs as delivered are in `stage1/`, `stage2/`, `stage3/`; frozen Claude handoffs in `handoffs/`.

## Stage 1 (R01–R03, 33 loads) — accepted at Rev 2
Rev 1 defects fixed in Rev 2: the diff summary hid height differences and a slot-type inconsistency (F1/F2); scope gap (fonts, css, index.html, manifests); the DESKTOP_MED Rev 1 outlier (7,328,189 triangles) did not reproduce in Rev 2 (triple run matched my value). My 11-preset cold loads, tree collider counts and the nine-script mandatory suite (all pass on BASE) agree. Static family fingerprints are equal across 3 loads only under the FREEZE harness. Gemini's validators check cross-file self-consistency only; Claude recomputes independently.

## Stage 2 (R04–R06) — accepted at Rev 3
Rev 1 and Rev 2 verified in depth; Rev 2 gaps G1 (per-asset usage records) and G2 (SCENE_REFERENCED derivation, NOT_APPLICABLE and FALSE lists) fixed in Rev 3. Checked on Rev 3: archive hash/size, 19 files, manifest hashes (18/18), scratch 728 ≤ 800; 11 presets × 102 = 1,122 per-asset records, each preset's usage_summary recomputed from records (NOT_APPLICABLE = 42 everywhere; TRUE/FALSE/UNKNOWN and FETCHED counts match); my four offline reloads (PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH) PASS (cache `vh-2026-12-02-02`, 103 entries, 0 failed requests, 0 page errors). My Stage 2 mutants: 6 variants fire the named assertions (edge removed, total +1, empty locator, storage doubled, GPU = compressed, reload evidence removed); four consistent-tampering variants are NOT detected by the validator (file bytes and total changed together, license file naming no source, storage doubled in both files, reload present but cache count 0) — consistency-only limit, covered by my independent recompute.

## C5 (full-frame counters) — proved by Claude before Stage 3
On PHONE_LOW (no composer) and DESKTOP_HIGH (composer, multi-pass), `?fps=1` drawCalls/triangles from `__VH.diag.snapshot()` equal `renderer.info.render` and equal an independent per-frame sum at WebGL level (drawArrays/drawElements and instanced variants hooked). Draw/Tri are therefore FULL_FRAME_ALL_PASSES in R07; overlay `output#fps-diagnostics` and `autoReset=false` recorded per cell.

## Stage 3 (R07–R08) — verified
Scope revision (Martin, 2026-12-05, D-125): headless SwiftShader window 120 → 30 consecutive completed frames (2 vCPU VM, 3–7 s/frame; projected 8–9 h at 120). 20 s warmup, 48 cells, anchors, slots, screenshots, raw logs and controls unchanged.
- Archive hash/size match; 110 manifest hashes OK; scratch 567/800; BASE unchanged.
- 48 case IDs in frozen order, 48 COMPLETE, 30 frames each; min/median/P95/max recomputed from raw frames (nearest-rank) — all match; screenshot hashes match; one logged timeOfDay write per cell (10.0 / 21.0); mode FOOT, no vehicle in all cells; poses within 6 m of the anchors; no page errors.
- `sampleCount` wraps to 0 at the diagnostic's 60 s segment boundary (87 wraps, every one lands on 0, none skipped) — consecutive completed frames hold; Gemini's detector text does not mention the wrap.
- Independent rerun of 12 cells (sample fixed before delivery, commitment sha256 `b19cfbcf4bbe2c7b0bfa81647f1d7e55712787bb5a86da7a6d932c5828706c41`; cells: PHONE_LOW DOWNTOWN-noon / OLDTOWN-night / CHILIAD-noon; PHONE_MED MIDTOWN_W-night / SUBURBS-noon / OCEAN-night; TABLET_MED DOWNTOWN-night / MIDTOWN_W-noon / SUBURBS-night; DESKTOP_HIGH OLDTOWN-noon / OCEAN-noon / CHILIAD-night): static counts (meshes, instanced meshes, groups, geometries, materials, textures, active/capacity instances) equal in 12/12; draw calls and triangles equal in the cells with constant scenes and differ by up to 7 % triangles in cells with traffic/pedestrians (TABLET_MED SUBURBS-night: 1.66 M vs my 1.54–1.55 M, stable over my two repeats).
- NC-A2-11/12: my mutants fire the named assertions (dropped case, last-pass scope, headless labelled MEASURED_DEVICE, 29 frames, missing time write; dropped first blocking item, budget flag true, dropped license item, duplicate ID). Not detected (consistency-only): one raw frame value changed with statistics kept; one report-only item removed whose token appears elsewhere.
- NC-A1-07/08/09 (A1 note 5) were NOT re-run with Claude mutants (optional under A2-C9).

## Claude-added unresolved items (not in Gemini's register of 23)
- **UR-A2-024 (report_only):** dynamic per-frame counts (draw calls, triangles, bodies, shapes) are non-deterministic across hosts and runs under traffic/pedestrian content; static counts are exact. Baseline numbers are single-run headless samples on one VM; do not compare across hosts or backends. Missing observation: repeated runs on the same host and device data.
- **UR-A2-025 (report_only):** three OCEAN-noon screenshots (PHONE_MED, TABLET_MED, DESKTOP_HIGH) are nearly all white (camera occluded or on a bright surface) and the CHILIAD camera sits against terrain; counts are valid for the pose but the view is not representative. No repair made. Missing observation: ordinary camera/pose choice per anchor for future baselines.

## Open notes
A1 R04 rule-table design review and NC-A1-07/08/09 remain open. 11 license-provenance items (`UR-A2-001..011`) block C1; `UR-A2-015/016` block B1; `UR-A2-018..022` block the B4 device gate. A2 was accepted by Martin ("驗收", 2026-12-05) and authorizes only PROPOSING B1; no B1/C1 PR, canonical layout, road/terrain/building change, asset import, CACHE change, release or budget promotion.
