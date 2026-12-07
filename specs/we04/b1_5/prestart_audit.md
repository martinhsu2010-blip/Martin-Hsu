# T-019B1.5 pre-start audit (Claude-review, 2026-12-07)

Result: PASS WITH GATED ITEMS. Registration only; no execution started. Martin chose to register with the narrowed universe below (2026-12-07 11:54, "好", on option A).

## Inputs verified
| Check | Result |
|---|---|
| Design/evidence reference | main `72a28f7a92e976c9b6b49b7b7affad61799869d7` (PR #234, D-134 present) |
| Runtime tree | index.html sha `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`, sw.js sha `d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329`, CACHE `vh-2026-12-02-02`: byte-identical to A2 and B1 records |
| Runtime path ledger | 104 tracked runtime files from `git ls-files` (index.html, sw.js, manifest*.webmanifest, CREDITS.txt, css/, fonts/, icons/, libs/, models/, textures/); excluded as non-runtime: specs/, tools/, .github/, handoffs/, *.md, .gitignore, .nojekyll. Ledger `specs/we04/b1_5/runtime_ledger_72a28f7.tsv`, sha256 `7d6b3cc228b27ff103073a511c576c06b1eecba7eec07c90b5065d5700ebce5f`. To be re-derived at the exact execution BASE and re-verified before and after each stage. |
| Archives | Supplied by Martin as HTML download pages; bytes decoded by Claude and checked independently: `we04a2_stage1_raw_evidence.tar.xz` 1,012,304 B `74c9e970...c18ded`; `we04b1_stage_q_NOT_FOR_RUNTIME.tar.xz` 4,106,176 B `a3ec46a6...aabb8`; `we04b1_stage_d_rev2_NOT_FOR_RUNTIME.tar.xz` 14,641,856 B `8cc9c039...e35ad` (full: 8cc9c0395b632f0521a6ffeb30d6b7ef587285fe99369473034cf4e6e31035ad); `we04b1_stage_v_rev2_NOT_FOR_RUNTIME.tar.xz` 649,344 B `fe533575...10152`. All sizes and SHA-256 equal the DECISIONS/B1 records; `xz -t` passes; 374 members, none absolute, `..`, link, device or duplicate. |
| Inner manifests | A2 59/59, Q 18/18, D 114/114, V 179/179 entries match; A2 inner manifest sha `98a6fa75cd5bd4b5d4f922c893bcb553ae31e260545529291330647a3744c398` equals the B1 record. |
| Reviewer-held input ledger | Rebuilt by Claude from archive bytes and all 60 A2 members: `specs/we04/b1_5/input_ledger_B15.json`, sha256 `6119231530dd3ba27122e00e30403c9aaf6718dac31959b55ad71e481bd53c5c`. The NC-B1-20 private oracle is rebuilt from this and Claude's own computations, never from executor-reported hashes. |
| Historical B1 BASE | Stage Q manifest records 9ca593ee...; Stage D provenance and claude_verification record 933cecdb.... Not explained in repo records. Most likely each stage handoff used the then-current main (docs PRs D-127..D-129 landed between Q and D); this is a hypothesis, not verified. It does not affect B1.5 because runtime hashes are verified at the new BASE. P1 reports it as an open note. |

## Feasibility matrix (spec 2.1)
Evidence below is from the archived loads (33 x `world_inventory/LOAD_*.json`) and static source of `index.html` at BASE.

| Gate | In archive | Static source | Status |
|---|---|---|---|
| M01 SOURCE_INTEGRITY | hashes, manifests, runtime ledger | n/a | READY |
| M02 IDENTITY_COVERAGE | 33 loads, `match_key`, no duplicate keys in any load; keys present in all 33: 233 (12 CITY_ORIGINAL, 221 CITY_INFILL); identical height/type/footprint/transform: 65 (12 + 53). Preliminary, from Claude's own simplified comparison, not the frozen B1 rules. | generation loops give lineage for originals | PARTIAL |
| M03 GEOMETRY_AUTHORITY | `height_m`, `transform`, `footprint` (CITY_ORIGINAL footprint is `padded_aabb`, precision CONSERVATIVE_PROXY) | w, d, h come from the generation loop | PARTIAL (static) |
| M04 infill | `runtime_body_refs` like `body:N:shape:K`. All 53 seed infill sit in 26 compound bodies; 0 bodies contain only seed buildings; up to 16 shapes per body | `coverageColliders`: one body per up to 16 parcels per 120 m cell | BLOCKED: shared compound with retained Legacy, not independently handed over |
| M04 original | `collision_definition_refs` label only (`addStaticBoxCollider(+0.7m)`); `runtime_body_refs` empty in 150 of 150 | `addStaticBoxCollider`: one body per building | PARTIAL (static only) |
| M05 PROTECTION_DEPENDENCIES | mask sources identified, no overlap computed (see below) | n/a | OPEN |
| M06 VISUAL_OWNERSHIP | `visual_refs` coarse only (`WORLD.roofs[N]`, `WORLD.cityInfillMeshes`) | shared `windowData`, `nightWindowData`, HVAC array, `WORLD.roofs`/`WORLD.buildings` pushes; infill walls are one shared InstancedMesh per district class | OPEN, pivotal: static derivation only |
| M07 SPATIAL_CONTRACT | computable from transforms | n/a | READY |
| M08 AUTHORIZATION_ISOLATION | n/a | n/a | READY |
| M09 INDEPENDENT_VERIFICATION | accepted B1 sources reusable byte-identical | n/a | READY |
| M10 MARTIN_SCOPE_DECISION | n/a | n/a | FUTURE |

## Narrowed universe (pre-start finding, to be independently recomputed in P1)
- CITY_INFILL: all 53 seed buildings are excluded at M04, because each shares a compound collision body with out-of-scope Legacy buildings (spec 3, M04/M06: shared compound membership must be proven, otherwise BLOCKED). P1 must recompute this on all 33 loads, not only DESKTOP_HIGH r1 (Claude checked one load).
- CITY_ORIGINAL: 12 seeds remain (`WORLD.buildings` indices 97-99, 129-134, 147-149). Observed districts: `midtown_fallback` (97-99, 129-131; x -60 or 55, z 420..660) and `ocean_drive` (132-134, 147-149; x 165, z -660..-420 and 420..660). For these 12 the HUD and districtName labels agree (preliminary). Chunk (128 m) positions: (-1,3),(-1,4),(-1,5),(0,3),(0,4),(0,5),(1,-6),(1,-5),(1,-4),(1,3),(1,4),(1,5). Protection and dependency overlap are not computed yet.
- No candidate is approved, selected or authoritative. Authority stays LEGACY.

## Protection mask sources (spec 2.2); hashes verified, geometry overlap not yet computed
`specs/we02/district_plan.json` e4b74807..., `specs/we02/masterplan.md` 67c1d779..., `specs/we02/dependency_matrix.md` cedc7f54..., and the WE-01 e_formal fixtures (`map_geometry.json` c17cc1ce... carries `site_a`, beach and water regions; also capacity_inventory, conditional_parcels, feasibility, internal_streets, land_inventory, parcel_candidates, road_survey, inputs_manifest) at the hashes in `tools/fixtures/we01/e_formal/inputs_manifest.json`. A1 raw evidence is unavailable (UR-A2-017); any mask whose current source cannot be verified blocks the affected candidates.

## Reusable accepted sources (byte-identical reuse only)
Stage Q archive `authored/stage_q.py` (353 lines) and `package_q.py` (43); Stage D `build_d.py`, `package_d.py`, `rev2/authored/*`; Stage V `validate.py` (197), `controls.py` (189), `gate.py` (31), `package.py` (38). Exact member paths, hashes and line-accounting treatment are fixed in the executor handoff. Any modification is new authored source and is counted.

## Line estimates (condition B)
P1 about 300-450 (intersection recompute, lineage, early M06 static probe); P2 about 600-750 for 4-8 buildings (geometry, window/roof contribution derivation, collision, protection overlap) and is the stage most at risk; P3 about 300-450 for the executor (validator extension, gate report); reviewer-authored NC code is outside the executor cap (G0 condition A). No stage estimate exceeds its cap; P2 is tight and the STOP rule applies.

## Gated items carried into execution
1. P1's first checkpoint is an M06 static-feasibility probe on one CITY_ORIGINAL seed. If static source cannot show the per-object contribution to the shared window, roof and camera data, P1 returns EARLY_STOP/EMPTY and P2 does not start.
2. Mask geometry and overlap checks are not done; they are part of P1/P2.
3. Q3 is not resolved; any need for a new district mapping blocks the candidate.
4. All inherited OPEN items stay open: UR-A2-015/016, Q3, all 25 UR (including UR-A2-024/025), DISC-01..05, A1 notes (NC-A1-07/08/09, R04, R05, UR-A2-017).

## Not authorized
Execution until the registration PR is merged and the executor handoff is issued; migration scope; canonical layout; B2/B3/C1; runtime change; asset import; CACHE; release; budget promotion.
