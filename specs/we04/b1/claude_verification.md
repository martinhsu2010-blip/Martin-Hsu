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

## Stage D (2026-12-06)
File of record (external): `we04b1_stage_d_NOT_FOR_RUNTIME.tar.xz`, 14,627,144 B, sha256 `5be81d25442fcc7a75d07acb6c93319f672a446be5124b99ecbec72583d29b17` (BASE 933cecdb950dfd3e497d9d6180bb150915df81bf). Small files mirrored under `staged/`; observation copies, large JSON and reference docs stay external.
Verified independently: archive size/SHA; all 89 manifest hashes; 198,357 observation records across 33 loads equal the raw A2 records (0 differences); every object_id null, every authority LEGACY, D_authoritative empty; 519 conflict records (173 x 3 runs) with the same 173 key set as Claude's recompute, all OPEN/CANDIDATE, D-128 only as policy_authority, resolution_authority null; 11 chunk cases hand-verified (degenerate point/line, negative parents, +/-128 edges); 20 NC fixtures with NC-09/NC-18 addendum variants and nonempty collision fixtures; readiness: migration_ready_object_ids = [], all downstream flags false, 25 UR + DISC-01..05 + A1 notes OPEN; formatting reproduced with black 24.10.0 --line-length 120 (no line > 120, no semicolon chaining); Stage D authored lines 495 (<= 500).
Finding: `build_d.py` as run is black(original_sources/build_d.py) plus one added line (`controls["schema_version"] = VERSION`) that is not in the retained original; counted, not material. Margin is 5 lines. Not yet verified (Stage V): validator, 20 NC mutants, determinism, independent sample. Claude holds a private input-hash ledger (sha256 e970c72573e348bbdf0169b0af1486f0b29234a25a5196fafa04e8c01491ce47) for NC-B1-20.

## Stage V attempt 1 (2026-12-06, Codex report only; archive not yet received)
Codex reported Stage V FAIL: V-F01 (Stage D `schema/records.json` has a single root `$ref` to `observation_load`, so only the 33 LOAD files validate; fixtures, readiness, conflict register and other contract JSON have no schema dispatch; B1-07 FAIL, B1-09 INCONCLUSIVE) and V-F02 (formatted Stage V source 602 lines against the 600 cap; Codex stopped, ran no packager). Claude's Stage D confirmation (D-130) checked the schema's record types but did not validate every JSON end to end, so V-F01 was not caught there. Codex's 22 control/mutant sets (44 cases) and three-run hash equality are UNVERIFIED until the partial archive is received and Claude reruns them.
