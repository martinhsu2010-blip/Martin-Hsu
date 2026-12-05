# T-019B1 Stage Q — Claude-review verification (2026-12-05)

File of record (external, not in git): `we04b1_stage_q_NOT_FOR_RUNTIME.tar.xz`, 4,106,176 B, sha256 `a3ec46a6c38e8edf56e056e94184c839114fa1302dbdf353454677d8c54aabb8`. Contains manifest, 8 large JSON evidence files (about 340 MB uncompressed; not committed), the two authored sources and the immutable Stage 1 input archive (`74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded`, 1,012,304 B). Small files are mirrored under `stageq/`.

## Verified independently
- Archive size/SHA; all 18 hashes in `audit_manifest.json`; inner input archive SHA.
- 55 unordered pairs recomputed by `stageq/claude_recompute_pairs.py` from the 33 raw loads (r1): SAME 24,662 / SAME_BUT_ATTRS_DIFFER 4,152 / CHANGED 48 (CITY_INFILL), CITY_ORIGINAL SAME 2,530, SUBURB_HOUSES SAME 10,074 / CHANGED 144, SITE_A SAME 110; PRESET_ONLY totals equal to Codex (orientation differs, sums equal). PHONE_LOW vs DESKTOP_HIGH CITY_INFILL: 173 differing, key set identical to Codex's 173 conflict records, height_m 172, semantic_type 5, CHANGED 2.
- Decision matrix: 3,460 rows = 173 x 20 options; 1,903 H-A hypothetical heights equal the raw preset heights (0 mismatches); H-B/H-C/C-*/OTHER/DEFER hypothetical heights null; no recommend/rank/score/winner/preferred field.
- DESKTOP_HIGH accounting: logical buildings 1,096; tree definitions 1,216 (inactive 1,193, active 23); bodies 560; static shapes 4,030.
- Q1/Q2/Q3 OPEN with null decision IDs; 25 inherited UR (incl. 024/025), DISC-01..05, A1 open notes present; B2/B3/C1 flags false.
- Runtime ledger: index.html d1a2f20a…, sw.js d974281f… equal to BASE; no runtime path in the A2-to-B1 diff.
- NC proposal: 20 fixtures NC-B1-01..20 with named assertions; mutations checked against spec section 6.3 (e.g. NC-07 counts 54/172 of 226; NC-15 coverage [[-1,0],[0,0]]).

## Findings
1. Line cap UNCERTIFIED: early inline extraction/inspection source not retained; only 396 retained lines (43 + 353).
2. Source density: `stage_q.py` 353 lines but 41,679 characters, 57 semicolons, 86 lines over 160 characters, longest 2,083. This weakens the physical-line cap (spec: no minification). Data is unaffected (independently recomputed).
3. Not independently verified yet: protection/district mapping, collision-mapping detail for loads other than DESKTOP_HIGH, non-height metrics (footprint, protection counts), NC mutant execution (Stage V).

## Decision
Martin chose option A (2026-12-05): accept the Stage Q evidence with the recorded line-audit gap (D-127). Stage Q is evidence-complete for decision only; it is NOT a B1 gate PASS and resolves no UR/Q item.
