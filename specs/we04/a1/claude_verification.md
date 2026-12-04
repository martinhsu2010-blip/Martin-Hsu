# WE-04A1 — Claude-review verification record (staged)

Base `4f61a665bd8fc32cead1fa576bd79547fb51da78` (index.html `d1a2f20a…a082`, sw.js `d974281f…4329`, CACHE `vh-2026-12-02-02`; both byte-identical to base throughout). Gemini Antigravity, verification-only, tracked files 0, runtime 0, no PRs. Verdict: **ACCEPTED by Martin (驗收, 2026-12-04, D-123)** with the open notes below.

## Evidence kept in repo (small files only)
`stage1/`, `stage2/`, `stage3/` hold Gemini's markdown/JSON outputs as delivered. NOT in repo: raw archives, raw loads, 27 PNGs, `road_dependency_map.json` (36 MB), scratch sources. Pointers:

| Stage | Archive | Bytes | SHA-256 |
|---|---|---|---|
| 1 | we04a1 stage 1 | 30 files | `da3d5cac…3ce8` (prefix/suffix only recorded) |
| 2 Rev 2 | `we04a1_stage2_raw_evidence.tar.gz` | 4,876,261 | `9cbbef640693fbb6bbaaa822de452cf30644693c7a8c1cb9491d4ceb2fcb0647` |
| 2 `road_dependency_map.json` | inside Rev 2 | 36,288,989 | `f3f2aed5aa6615dfcbf5e38ba97900e2f20be8026c316ff26a51e065ad0c7972` |
| 3 | `we04a1_stage3_raw_evidence.tar.gz` (as uploaded by Martin) | 4,503,445 | `0bfb0c20a14ae3556cd1645a17fecbba33099fc638290a4bf0e3abdced2112b5` |

## Independently verified by Claude (not by running Gemini's assertions)
- Stage 1: denominator 45 roads / 34,158.515 m xz (per-segment integer-mm rounding), 118 junctions, 63 grade-separated crossings, roads preset-independent (15 loads), NC-A1-01..06,10 re-run.
- Stage 2: archive and all files hashed; WORLD.buildings and physicsWorld re-dumped (PHONE_LOW, DESKTOP_HIGH); static collider links per road recomputed from world-space vertices (45 roads; 43 exact, totals within 1 of Gemini: 8125/3985 PHONE_LOW, 8025/3987 DESKTOP_HIGH); building 20 m counts exact (1168 / 1037; direct overlaps 0 / 5); ELEV_RING 131 / 115; WE01_REGION_B3 overlaps (5 roads) against box [-640,-810,-340,-610].
- Stage 3: 46/46 inner hashes; R04 flags (grade, grade-separated count, building overlaps) and triage/label/status/length sums recomputed (sum = 34,158,515 mm); district sets recomputed with the HUD zone predicates (0 mismatches); R05 candidate enumeration 621 (CRS_-240 187, RIB_VICE_BROADWAY 171, CRS_-360 144, AVE_-240 119) and rank top 3 reproduced; R06 X01 362.908204 m / H02 597.305984 m from the road_survey polyline; 2 screenshots viewed.

## Defects found and closed during the stages
- Stage 2 Rev 1: ELEV_RING building screening silently skipped; 6 ConvexPolyhedron shapes mislabelled CONSERVATIVE_PROXY (under-reported overlap); AVE_-600/AVE_-420 B3 overlaps missing. All corrected in Rev 2 and re-verified. Stage 2 Rev 2 validator log was empty (fixed in Stage 3).

## Open notes (binding for any later use of A1 numbers)
1. Stage 3 message gave archive 21,324,983 B / sha `271a3fa9…0846` and audit_manifest sha `3f350120…`; the uploaded archive is 4,503,445 B / `0bfb0c20…` and its audit_manifest differs by 7 B. All 46 inner files verify against the delivered manifest; the delivered file is the one of record. Gemini's message was stale.
2. R04 shares (R-B2 49.61 %, R-B3 19.68 %, UNCLASSIFIED/BLOCKED 30.71 %; OPEN only 10 roads, 12.99 %) are an artefact of the fixed rule table: F_PROFILE_CHANGE is true for every ground grid road (24 m avenues vs 22 m streets), 33 of 45 roads CROSS districts (26 DEFERRED), 9 BLOCKED by WE-01 B1/B3 parcel/region overlaps. They are not evidence on 70/30 feasibility; the rule table needs design review before any ratio is used.
3. R05 top 3 are a mechanical tie-break (lexical ID after many ties), not suitability: #1/#2 lie 57–72 m north of the T-012 east frontage; only #3 (S0540–S0790) spans the MIDTOWN_W anchor. Screenshots show the HUD zone of the spawn point (Ocean Drive); one pedestrian view is half blocked by a pole.
4. The game has two district predicates (HUD zone, `districtName()`); old-town differs. Gemini used the HUD set; district sets differ on only CRS_0 and RB_-240_0. 33 of 45 roads are CROSSES.
5. NC-A1-07/08/09 mutants were read and their assertion conditions verified on real data, but not re-run with Claude-written mutants.
6. Presets PHONE_MED, TABLET_LOW/MED, DESKTOP_MED, IGPU_LOW/MED were not separately re-dumped in Stage 2 (assumed equal via TABLET_HIGH / IGPU_HIGH / DESKTOP_ULTRA hash matches).
7. WORLD.buildings has no per-building height for non-cityInfill buildings (R05 `height_m: null`); building screening is 2D xz (CONSERVATIVE_PROXY), not clearance approval.
8. Staged scratch-line limits chosen by Martin: Stage 2 <= 700 (Rev 2: 696), Stage 3 <= 800 (798).
