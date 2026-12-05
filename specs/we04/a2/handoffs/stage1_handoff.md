[FROM CLAUDE-REVIEW — T-019A2 / WE-04A2 STAGE 1 (R01–R03; verification-only; Gemini Antigravity Stage 3)]

Read first, in the repo at the BASE below: specs/WE-04A2-spec-v1.0.md, specs/WE-04A2-g0-review-v1.0.md (conditions A2-C1..C12), specs/we04/a2/prestart_audit.md, specs/we04/a1/claude_verification.md, specs/WE-04-g0-review-v1.0.md (C1–C15). This message FREEZES the Stage 1 schemas, rules, samples and controls; do not change them.

BASE (execution): main 2549a5066fee52f8ed8a00b75237844fca501511. Verify: git HEAD equals it, `git status --porcelain` empty, index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, sw.js sha256 d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329 (CACHE vh-2026-12-02-02), all 8 WE-01 fixtures against tools/fixtures/we01/e_formal/inputs_manifest.json. STOP on any mismatch.

Rules (same as A1 plus A2 conditions): tracked files 0, runtime 0, no PRs, no code patches or getter patches, no setters or state writes in Stage 1, no judgment, no recommendation, facts and evidence classes only. Scratch outside the working tree, authored scratch lines <= 1,100 for Stage 1 (count shared helpers once, no compression tricks); report at 90 % and STOP at the cap. One raw archive per upload unit <= 25 MiB compressed: if the evidence is larger, split into numbered parts, each with its own SHA-256, plus a stage manifest listing every part. Upload via Martin as a download HTML like A1; the delivered file is of record, and a mismatch with your message stops the checkpoint. Save stdout/stderr of EVERY run (control, mutants, validators) into non-empty commands/*.log. Report any threshold-adjacent y or distance value with 6 decimals. Do not use synthetic WE-03 flags or fixtures. A2 does not authorize B1, C1, canonical layout, building choices, asset import, CACHE or budget.

## 1. Loads and readiness
33 cold loads (3 x 11 presets), each a fresh disposable context, normal startup, viewport 800x450 CSS, same method as A1 Stage 1 for selecting the preset; record requested + effective preset and PROFILE (STATE.quality, fpsCap, resScale). Readiness: all producers settled and two consecutive static structural counts identical >= 1 s apart, max 90 s, else INCONCLUSIVE. Clock: do not write STATE.timeOfDay in Stage 1; record the start hour (expected 17.6) and the hour at capture. No retries without logging (attempt ID + reason).

## 2. Family table (source ledger seed; Gemini completes source file:line, method and gaps)
| Family key | Source in `window.__VH` / scene | L candidate (mechanical) |
|---|---|---|
| ROADS | ROAD_NET (A1 reference; reconcile only) | L1 |
| TERRAIN | terrainHeight, terrain trimesh bodies | L1 |
| CITY_ORIGINAL | WORLD.buildings (padded AABB, no height) + WORLD.roofs (x,z,w,d,h) | L1 |
| CITY_INFILL | WORLD.cityInfill (x,z,w,d,h,district,infill,body), cityInfillMeshes, cityInfillStats | L1 |
| SUBURB_HOUSES | WORLD.suburbHouses (x,z,y,bottom,rot,c,s,hx), suburbStats, suburbBodies (compound), suburbMeshes, suburbVerge | L1 (parcel) / L2 (bodies) |
| SITE_A | WORLD.showcaseSiteA (footprints, meshes, near) | L1 |
| LANDMARKS | ferrisWheel, coasterCurve/coasterCars, dropGondola, carousel, radarDish, yachts, fountainJets, oceanMesh | L1 (static) / DYNAMIC (animated parts) |
| PARKS | coveragePark, midtownCrosswalks | L3 unless a collision/function link exists |
| TREES | TREES.list, TREE_COLLIDERS | L2 if a collider exists, else L4 |
| STREET_FIXTURES | lampPositions/lampMatrices, poleInst, bulbInst, billboards | L3/L4 (L2 only with a collider) |
| STATIC_PROPS | crateInstancedMesh, barrelInstancedMesh, cone*InstancedMesh, WORLD.props (physics) | DYNAMIC for bodies; L3 for instance meshes |
| INTERACTABLES | WORLD.crates, depots (nearestDepot), stunt jumps (STUNT) | L2 |
| ANCHORS | FAST_TRAVEL (static parse of index.html:10212), MISSION, reset/snap, spawns | L2 |
| STATIC_COLLISION | physicsWorld bodies with mass 0 (shape type, offsets, orientation, y interval) | L2 |
| DYNAMIC | vehicles, policeUnits, pedestrians, TRAFFIC | DYNAMIC (counts only) |
| RENDER_ONLY | winInstanced, window/facade/trim instanced meshes, materials | L3 |
| MIDTOWN_PILOTS | midtownFacadePilot, midtownStreetscapePilot, midtownArtPilot | L3 (note: production vs WE-03 synthetic boundary) |
Rule: a record with a collision definition, mission, navigation or anchor link is L1/L2 by that link; no link at all means L3/L4 per table; anything not covered is UNKNOWN. A family that appears in no preset is reported, not dropped.

## 3. Audit IDs and identity
Audit ID `A2:<FAMILY>:<SLOT>:<ordinal>` where SLOT is the source array or generator name and ordinal is the source order within that load; the ID is per-load only and never reused as a cross-load identity. Cross-load MATCH_KEY = (family, slot-type, x_mm, z_mm, y_mm, footprint hash, yaw_urad) with mm = floor(v*1000+0.5); duplicates of one key are numbered by sort of the remaining attributes then source order. Cross-preset categories: SAME (all attributes equal), CHANGED (same family, type, x_mm, z_mm, different footprint/height/collision/function), PRESET_ONLY, AMBIGUOUS (more than one candidate), UNKNOWN. One-to-one only; AMBIGUOUS groups are listed with candidates and counts, never merged by proximity. Yaw normalised to [-pi, pi) in microradians; shapes with arbitrary orientation use the world-space quaternion with positive w.

## 4. Fingerprints and reproducibility
Per load and per family: sha256 of compact sorted-key UTF-8 JSON of the normalised records (integer mm, microradians), sorted by MATCH_KEY then attributes; no timestamps or memory IDs. Criteria: for the three loads of one preset the fingerprints of all static families (ROADS, TERRAIN, CITY_ORIGINAL, CITY_INFILL, SUBURB_HOUSES, SITE_A, STATIC_COLLISION, ANCHORS, TREES, STREET_FIXTURES) must be exactly equal; any difference is reported with its source or marked INCONCLUSIVE, with all three loads kept and no majority vote. Dynamic families (vehicles, pedestrians, dynamic bodies, TRAFFIC) report counts as min/median/max with no equality demand. A1 reference points: PHONE_LOW 840 buildings / 4000 static shapes / 69 dynamic; DESKTOP_HIGH 704 / 4030 / 140 (reported as reference, not enforced).

## 5. Deliverables Stage 1 (files and top-level keys)
- `world_source_ledger.json`: families[] {key, source_locators[], count_method, expected_count_rule, captured, aliases, exclusions, gaps}.
- `preset_loads.json`: loads[] {load_id, requested_preset, effective_preset, profile{quality,fpsCap,resScale}, viewport, backing_size, start_hour, capture_hour, readiness{...}, execution_sha, index_sha256, sw_sha256, browser, renderer, command, result, reason, attempt_id}.
- `world_inventory/LOAD_<preset>_r<k>.json` (one per load): records[] with the spec's audit-record fields (audit_id, family, slot, preset, semantic_type, transform, footprint, height_m, precision, collision_definition_refs, runtime_body_refs, anchor_refs, visual_refs, districts{hud, districtName} using untranslated keys, l_candidate, evidence_class, unknowns); counts per family; family fingerprints.
- `preset_world_diff.json`: per family and preset pair counts of SAME / CHANGED / PRESET_ONLY / AMBIGUOUS / UNKNOWN, union and intersection of confirmed identities, unresolved groups separate, per-preset reconciliation of unique logical records, raw occurrences, aliases, unresolved, dynamic counts.
- `building_inventory.json`, `collision_links.json`, `layout_comparison.md` (Traditional Chinese): per spec R02, with proxy/exact precision labels; no body count equals building count.
- `canonical_mapping_candidates.json`, `canonical_world_gap_report.md`: per spec R03.
- `known_gaps.md`, `validation_report.json`, `audit_manifest.json`, `commands/*.log` (all non-empty).

## 6. Claude verification rule (fixed before Gemini starts)
Sample: for each preset, all families with >= 1 record, each contributes its first, median and last record by sorted audit ID (and the whole family if < 3); then fill to >= 12 records per preset by sorted-ID positions floor((i+0.5)*n/m); add every protected-zone overlap, every AMBIGUOUS and every unmatched record. Claude recomputes counts for all 11 presets from its own clean loads, repeats any disputed fingerprint twice, and re-derives identity matching on a full family subset. Static counts must match exactly; dynamic counts only within the observed min/max.

## 7. Negative controls frozen for Stage 1 (single mutant each; named assertion must fire, control passes)
| NC | Concrete mutant (scratch data only) | Named assertion |
|---|---|---|
| NC-A2-01 | change the last hex digit of `execution_sha` in one load of `preset_loads.json` | `ASSERT_A2_01_BASE_INTEGRITY` |
| NC-A2-02 | delete `LOAD_IGPU_MED_r2` (32 loads) | `ASSERT_A2_02_PRESET_COVERAGE` |
| NC-A2-03 | add one record with `source: "WE03_SYNTHETIC"` to one load's `world_inventory` | `ASSERT_A2_02_PRODUCTION_ISOLATION` |
| NC-A2-04 | remove the `SUBURB_HOUSES` family from the DESKTOP_HIGH ledger, or count one roof record as a building (use the first) | `ASSERT_A2_03_WORLD_ACCOUNTING` |
| NC-A2-05 | take one AMBIGUOUS group (or a TEST_FIXTURE group if none) and mark its members as one SAME match | `ASSERT_A2_04_IDENTITY_CONSERVATION` |
| NC-A2-06 | set a record's `height_m` from null to 12.0 with evidence class UNKNOWN, or mark an absent pooled body as `definition: none` | `ASSERT_A2_04_EVIDENCE_PRECISION` |
Rows 07-12 are frozen before Stages 2 and 3. Gemini states its own assertion names in advance in `validation_report.json`; they must be these names. Claude runs all six with independently written mutants.

## 8. STOP rules (Stage 1)
STOP and report if: a preset cannot be selected as effective, a load is not READY within 90 s three times, any step would need a code change or a getter patch, the 1,100-line cap is at 90 %, a unit exceeds 25 MiB, or the delivered archive does not match the handoff message.

## 9. Report back
Send, in one message: base verification, scratch line counts per file (total vs 1,100), load table (33 rows: requested vs effective preset, PROFILE, readiness, errors), per-preset family counts, family fingerprint agreement across the 3 repeats per preset, the diff category totals, the six control results (expected/actual assertion, exit, hashes), archive file name, bytes, SHA-256, and a per-file SHA-256 manifest. Stop after Stage 1. Do not start Stage 2.
