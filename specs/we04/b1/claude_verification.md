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

## Stage V attempt 1 follow-up and Rev 2 (2026-12-07, archives received and independently rerun)
Attempt 1 partial archive (16,672 B, sha256 2684faa5afcf... as delivered; 8 member hashes matched): my rerun of validate.py reproduced validation_report sha c88050ce... three times (3 shuffle seeds); 44 NC cases matched; V-F01 confirmed exactly: 13 of 46 Stage D JSON files failed the single root `$ref`, so B1-07 FAIL. A tampered ledger entry stopped NC-20 at its control, so NC-20 is effective.
Counting disposition given to Codex: only new/modified lines count for a Rev 2 stage, byte-identical Rev 1 files are listed with hashes and not recounted, files shipped in both stages count in both; cumulative history (D 495, V 602+31) is reported separately and stays a recorded breach for Martin at acceptance. Workspace maintenance removed Codex's first Rev 2 attempt files: recorded gap, non-blocking, rebuilt cleanly.

### Stage D Rev 2 (we04b1_stage_d_rev2_NOT_FOR_RUNTIME.tar.xz, 14,641,856 B, sha256 8cc9c0395b632f0521a6ffeb30d6b7ef587285fe99369473034cf4e6e31035ad)
Verified: size/SHA; all 114 manifest hashes; only evidence/schema/records.json changed against Rev 1 (old schema kept as records_rev1.txt), 0 removed. check_d.py: 46 JSON files, each mapped to exactly one of 14 definitions, 0 failures. 14 mutations (stray unmapped JSON, extra/missing fields in 9 file types, readiness flag true, non-empty migration_ready_object_ids) were all rejected. Count: 271 - 48 + 244 + 7 = 474 (<= 500); cumulative D 495 + 474 stays a recorded breach.

### Stage V Rev 2 (we04b1_stage_v_rev2_NOT_FOR_RUNTIME.tar.xz, 649,344 B, sha256 fe5335756eaff0b5c50171371b3b1d09dd6505e46c8193b514a279297aa10152)
Verified: size/SHA; all 179 manifest hashes; every Python/shell line <= 120 and no semicolon chaining; gate.py checks all three archives; validate.py dispatches all 46 JSONs. I reran it with my own private ledger (not Codex's) at seeds 11/29/47: validation_report sha 92cb2bb4... identical to Codex's in all four runs; gates B1-01..08 and B1-10 PASS, B1-09 INCONCLUSIVE; 44/44 NC cases matched. Tampered ledger entry and a tampered Stage D observation both made the validator FAIL (B1-01/B1-02). Executor count 599 (<= 600), counted conservatively including unformatted snapshots; cumulative V 602+31+599.
Weaknesses noted (not blocking): validate.py's archive check compares to the gate file's own hashes, not the external ledger (the ledger still covers all 33 raw loads); the 599/600/601 boundary test is an in-code tautology, the real count is verified from finish.sh/authored_counts.txt; negative_controls.json differs per run only in recorded run-directory paths.

### Claude independent recompute (own code, not Codex's)
Over all 33 loads against the raw A2 records: 198,357 O records equal raw (0 differences); counts of O/I/candidate_index equal; all object_id null and D_authoritative empty; candidate_index recomputed by the C-S03 formula: 158,898 CANDIDATE with owner/parent/coverage equal, 39,459 BLOCKED, 0 mismatches. Identity conflicts recomputed from PHONE_LOW vs DESKTOP_HIGH CITY_INFILL: 173 per run, 519 total, counts equal Codex's. Not yet done: the committed private sample (>=12 logical objects per preset with commitment hash) and the 132 preset-record checks.
