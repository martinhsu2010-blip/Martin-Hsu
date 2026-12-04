# WE-04 Master Specification v1.0 — Road & World Renaissance

**Status:** PROPOSED / for Claude-review G0; not approved, not registered, no construction authorization.
**Author:** ChatGPT (design/analysis). **Date:** 2026-12-04 (Asia/Taipei).
**Repository:** martinhsu2010-blip/Martin-Hsu. **Design reference main:** `e5af456f42e55fafed1fe743fbde81a6a1527aba`.
**Series ID:** WE-04 (proposed umbrella T-019; Claude verifies availability at registration). Umbrella is not a code task.
**Routing:** A1 = Gemini Antigravity Stage 3, LOW/LARGE, read-only audit; selected by Martin. All later implementers TBD by individual D-071/D-081 selections. Reviewer: Claude-review. Acceptance: Martin.
**Companion:** `WE-04A1-spec-v1.0.md` (complete standalone audit proposal). Each subtask needs separate spec, G0, explicit approval, registration, exact execution BASE and acceptance. No inference of implementation authority from this document.

## 1. Goal and non-goals
Deliver visibly improved roads and roadside scenes, a limited production-world migration foundation, and two new external roads for future districts. Combine urban GTA VI-inspired streetscape and Forza Horizon-inspired scenery as art references, not a promise of equivalent rendering or copied assets. Target the existing Three.js/cannon-es offline game and mobile usability. The design emphasis is 50% world quality / 50% world expansion, not a measured cost, time or area split.

Scope B (Full Road & World Evolution): phased existing-road redesign; Midtown West and X01 showcase pilots; X01 and H02 conditional external road construction; controlled road/streetscape asset library; canonical data and limited production streaming for approved areas; B+ selected frontage work only. No blanket city-wide building replacement, no new residential development, no gameplay interiors, no new commerce/interaction systems, no world-boundary expansion, no engine rewrite or HLOD runtime mandate. WE-05 owns terrain/foundations/internal streets, WE-06 residential prototypes, WE-07–09 district buildout. Changes to terrain, demolition, footprints or protected land require separate approval even if convenient for a road. C02 is a second-phase dependency, not authorized here.

## 2. Source of truth and open prerequisites
Rules: COLLAB v3.7, AGENTS, TASKS, DECISIONS, specs/TEMPLATE. Re-read on latest main at every task. D-013/021/026/071/081 apply. Runtime frozen sections, CI and cache policies remain in force; Claude alone changes governance/docs/CI/release. Preserve Three.js r160, cannon-es 0.20, single index.html runtime architecture, one renderer, existing saves and offline PWA; no new network/CDN dependency or binary edit without independent policy/asset approval. Do not add a save field/key or change schema under umbrella authority. One active code PR, sequential acceptance, one system boundary per PR, target ~600 added+changed index.html lines and ~800 data lines/150 keys; exceptions need explicit justification and approval. High-risk tasks split first, risk overrides volume.

D-064 accepted WE-02 planning, not construction. WE-01 audit BASE `84319439243b51aa8d119e33eb62a0637feea887`, polygon rev 2. Sources: `specs/we02/masterplan.md`, `district_plan.json`, `dependency_matrix.md`, `tools/fixtures/we01/e_formal/inputs_manifest.json` and eight hashed formal inputs. Keep original artifacts and verdicts immutable; changed-world audits are separate, with explicit differences and approval. 720,000 m² = planning envelope, not new playable land or world boundary. Phase 1 plan 40 buildings/52 units; Phase 2 57/60, B3 short R01/R05/R08 one each UNVERIFIED; B2 R05 flat proxy only, R06 no verdict. X01 362.908 m and H02 597.306 m = 960.214 m planned external roads; +ST_0305 150 m = 1,110.214 m phase 1, beach 0. Phase 2 +C02 130 m (224 m² conservative beach incursion) +ST_0085 150 m = 1,390.214 m. H01 infeasible, C01 excluded, AVE_110 unverified, U01 existing. No silent substitutions. B1 phase 1 R01 exactly 5 parcels, zero margin; if lost, C02 AND another street (ST_0085 or ST_0115) needed by existing plan, +280 m/+224 m²; STOP and seek new approval, not fallback construction.

WE-03: D-119 F2-A raw verification/F2-B supporting headless, 192/192 static, 56/56 +15/15 dynamic zero violations, 9/9 mutations; G2 B3/60 contact-only return stuck; A-VIS no draw/triangle reduction measured; resident fixture mesh and analytical collision reduction only. B8 environment noise and WS28 5 environment failures recorded, Claude independent 31/31; do not overwrite source results. D-120 F2-C 18 device runs NOT_RUN; B4/device FPS NOT_RUN, combined benefit PENDING_EVIDENCE, WS23/budget unapproved. Martin stated WE-03 completed in discussion, but at design SHA TASKS/DECISIONS still await explicit F2/WE-03 closure. G0 can review draft now; register/start A1 only after Claude verifies closure/recorded scope and Martin approves both drafts. Closure with exceptions is not PASS for omitted evidence. If later main records closure, reference exact decision; carry unresolved items forward. No WE-03 production migration previously authorized. D-068 classifications retained; no headless-to-device extrapolation.

## 3. Decision register (discussion choices, not formal approval)
| ID | Selected direction | Interpretation |
|---|---|---|
| MD01 | mixed 50/50 | quality/scale emphasis |
| MD02 | BC | high-fidelity art + adaptive technical method |
| MD03 | C+ roads | existing-road 70% deep, 30% art only |
| MD04 | B | limited world restructure, protected skeleton |
| MD05 | D | Midtown West + X01 sequential showcases |
| MD06 | C | procedural + selective external assets + AI references |
| MD07 | B | controlled VHAP asset library |
| MD08 | B | Standard/Premium/Hero 60/35/5 prototype count |
| MD09 | C | shared core world, device-specific visual detail |
| MD10 | C | independently audited canonical layout, phased migration |
| MD11 | C | alternate engineering and visible art milestones |
| MD12 | B | full scope, not flagship blanket reconstruction |
| MD13 | C | Adaptive Fidelity |
| MD14 | C | hybrid realistic/game road scale |
| MD15 | C | district identity |
| MD16 | C+ | authored/guided/procedural 40/45/15 |
| MD17 | B leaning C | B+ enhanced streetscape integration |
| MD18 | D | tiered art quality Hero/Premium/Standard 90/85/80 |
| MD19 | B | Gemini Stage 3 executes A1 only |

Unselected: building production A modular/B custom/C hybrid. Recommend C with more custom assets, but no confirmed choice; decide before any building asset spec. Candidate numeric profiles below are for G0/audit, not construction tolerances, budgets or approval. B+ label and breakdown are designer interpretation of B leaning C; confirm at G0. Decisions MD01–19 are user discussion selections; approval of spec and any binding revision remains separate.

## 4. Road system and reconstruction accounting
Five layers: network topology/lane navigation; physics/surface height; visual road mesh; details (curb, markings, furniture); environment (vegetation, slopes, scenery). Initially keep road-core collision/network resident; stream optional details only after proving safe. All profiles share canonical topology, lane semantics and surface/collision. Never use visual LOD to change driving surface or required obstacles. Design from actual game vehicle and camera proportions rather than generic real-world widths.

Existing-road baseline: freeze deduplicated physical centerline inventory with grade/layer identity; planimetric m as primary denominator (3D length supplemental), existing network only; count junctions separately without duplicate length, document ramps, elevated roads, rings, terrain paths and excluded non-road surfaces. Missing/unclassified/blocked lengths remain visible, never silently removed to satisfy targets. A1 establishes exact denominator and feasibility gaps; new X01/H02 excluded from 70/30 denominator. Mutually exclusive candidate classes: R-A 30% materials/details, R-B1 35% geometry preserving centerline/topology, R-B2 25% road/intersection reconstruction, R-B3 10% conditional local alignment/grade adjustment. All 70% B combined. Classify highest requested intervention once, report verified vs pending/blocked separately. No ratio quota overrides land/traffic/collision constraints. Tolerance for ratio achievement after audited inventory to be approved, not hard-coded now.

Regional candidate shares (A/B1/B2/B3): CBD 10/40/40/10; Midtown 20/40/30/10; Old Town 30/40/25/5; Suburbs 40/35/20/5; existing scenic 20/25/20/35. Weighted totals unknown; reconcile before rollout. X01/H02 use new standard, not rework classification.

### 4.1 Art profiles (concept width, meters)
| ID | lanes / carway | cross section left to right | total |
|---|---|---|---:|
| ROAD-01 boulevard | 4 / 13 | 3.5 walk+2 green+6.5 lanes+3 median+6.5 lanes+2 green+3.5 walk | 27 |
| ROAD-02 avenue | 2 / 6.5 | 3 walk+1.5 furniture+6.5 lanes+1.5 furniture+3 walk | 15.5 |
| ROAD-03 heritage | 2 / 6 | 2.5 walk+6 lanes+2.5 walk | 11 |
| ROAD-04 residential | 2 / 6 | 1.5 walk+2 green+6 lanes+2 green+1.5 walk | 13 |
| ROAD-05 coastal | 2 / 7 | 2.5 landscape+1 shoulder+7 lanes+1 shoulder+2.5 landscape | 14 |
| ROAD-06 mountain | 2 / 7 | 1.5 shoulder+7 lanes+1.5 shoulder | 10 |
Existing expressways/ramps/roundabouts and other special surfaces are NOT forced into these templates; audit separate subtype and commission later engineering profiles. Road IDs ROAD-xx distinct from WE-02 residential R01–08 and reconstruction R-B*. No uniform narrowing/widening. Audit existing road widths (e.g. ROAD_NET avenueHalf/crossHalf are source half widths, not corridor widths), actual driveable surface and navigation, sidewalk access. Actual X01/H02 corridor geometry takes precedence. Candidate screening only: centerline movement 0–3 m, building translation 0–5 m, width ±15%, terrain ±0.5 m; these are proposal triage flags, NOT safe tolerances/permission; any physical change separately verified and approved. No demolition or protected incursion by default. Preserve major road network, Site A bbox X[-561,-441] Z[-831,-753], shore/world boundaries, B3 grid, B2 mountain silhouette and WE-02 parcels; local protection masks must be audited. Curbs, intersections, markings, sidewalk/entrance access, drainage visual details, smooth transitions must agree with surface and traffic topology; no invisible barrier or double geometry.

## 5. Canonical World and production bridge
L1 world structure (roads, terrain, stable core footprints/positions, landmarks), L2 gameplay structure (collision, navigation, mission/interaction/fast-travel anchors) invariant across all presets within migrated approved area. L3 visual detail (LOD/material/lighting), L4 non-gameplay decoration adaptive. Traffic population can vary under existing rules; traffic route legality and mission function cannot. Different residency is not different world; never remove a core object to meet device load. Current suburban 210/390 caps and city infill differences D-019 unchanged until separate audit/approval; do not adopt mobile or desktop layout automatically. Stable, versioned canonical object IDs and deterministic layout, explicit legacy mapping, source provenance, scope boundary, asset refs and collision definitions. Candidate stable schema: world_revision, object_id, category, district_id, transform, footprint/height, collision_ref, nav/mission_refs, asset_id/version, ownership/migration state; independent of preset. Use WE-03 C-S03 128 m half-open chunk convention and footprint-center owner/coverage where applicable; parent floor(c/2), no runtime HLOD implied. Define schema/precision/mapping in B1 spec, no new runtime format now.

Bridge must start isolated/default-off, identify exactly one owner per core object, transition atomically at safe lifecycle points, avoid duplicate mesh/body/collider, preserve source until replacement ready, rollback complete area, preserve save/mission/fast travel/reset/offline. C3/C4/D/E1/E2 synthetic paths stay isolated; reuse only validated interfaces and with independent frozen-lock maintenance approval. No synthetic stress fixture in production manifest. Road collision initially resident, no missing mandatory colliders. All 11 presets need explicit mapping or validated legacy fail-closed behavior; not just existing four WE-03 mapped presets. Production tests must cover boot, transitions, movement, reversals, fast travel/reset (guard preserved), LOD changes, resource ownership/release, device/preset reload and offline. No auto-quality re-enable; adaptive means authored tiers and separately approved LOD policy.

## 6. VHAP controlled asset pipeline
Existing assets first (audit models/, textures/, sw.js references and actual use); only approved local vendored external assets, license per asset, source/hash/version/attribution, no runtime CDN. AI concept/material reference is not certified geometry or automatically licensed game-ready model. Pipeline: concept -> orthographic dimensions -> modular/custom source -> optimized asset and LOD -> catalog with immutable ID -> scene assembly -> measured validation -> Claude cache/release. Catalog fields: id/version, source/license/attribution, file SHA256 and dependencies, units/axis/pivot/bounds, triangles/draws/material/texture dimensions/formats/mips, LOD and collision proxy, estimated residency bytes and evidence class, offline inventory. Explicit independent asset-policy PR before binary import/change; AGENTS prohibition remains. Claude controls cache changes. Reject unknown license or missing dependencies; no copied GTA/Forza assets.

54 prototype planning seed (not instance count or required final size): RAL01 surfaces 8, RAL02 road geometry 12, RAL03 furniture 10, RAL04 lighting/signals 8, RAL05 vegetation 10, RAL06 scenic props 6. Asset grade targets Standard 60/Premium 35/Hero 5% prototypes; nearest count 32/19/3 (59.26/35.19/5.56%), not resource/scene percentages. Resolution candidates 512/1024/2048 per grade not budgets; compute actual mip/format storage, shared atlas counted once. Regional instance candidates S/P/H CBD45/45/10, Midtown50/43/7, Old Town60/35/5, Suburbs75/23/2, X01 55/40/5, H02 65/30/5; adjust based on evidence; not globally weighted. No new library for its own sake. Asset grade, placement tier, scene acceptance grade, LOD and road reconstruction classes are distinct axes.

## 7. District Art Bible and C+ composition
| District | Road/material | Scene identity | Palette reference |
|---|---|---|---|
| CBD | newer dark asphalt, large paving | modern metal lamps, ordered palms, cool-white light | #353D45 #777F86 #CBC8BE #DCE5E9 #527858 |
| Midtown | weathered asphalt/concrete | mixed planting, storefront/entry/awnings/seating, warm white | #55565A #B9A28A #D6C5AA #8A6954 #64844B |
| Old Town | aged asphalt/selected brick | compact frontage, traditional lamps, warm light | #77736C #A3614C #C9AE86 #E0D5BD #596B49 |
| Suburbs | muted asphalt | lawns, gardens, varied planting, sparse furnishings | #777A7B #DFD7C8 #9E7956 #8EAC70 #456B40 |
| X01 | sun-weathered asphalt | open coastal view, protect beach, no housing | #65676A #DAD0AE #79A8BD #438E9D #749B58 |
| H02 | scenic asphalt | terrain silhouette, natural forest, no housing | #555C60 #898274 #667951 #365F45 #ABC0C7 |
All palette values concept references, not shader values. Blend style across transitions using deterministic shared material/plant/furniture sets, not dynamic collision, lane count or terrain changes. Details: asphalt grain, cracks, repairs, markings, manholes, drains, curbs, planting, lamps, selective reflection; LOD may simplify details, never remove gameplay-relevant geometry. Use K01 ordinary, K02 commercial frontage, K03 junction, K04 pocket public space, K05 residential entry, K06 coast, K07 mountain, K08 transition composition kits. Authored anchors override guided placements which override procedural fill; exclusion zones and clearance reject conflicts, no core randomization by preset. Preserve negative space, access, visual focal points and repeat diversity. Hero nodes are visual landmarks only (not new interactions or road extensions).

C+ target authored/guided/procedural 40/45/15 by audited road-section length, junction scenes reported separately; candidate CBD50/40/10, Midtown50/40/10, OldTown40/45/15, Suburbs20/50/30, X0145/45/10, H0225/50/25. Actual weighted shares not known. Authored = explicit anchors and arrangement; guided = designer anchors/kit + validated deterministic fill; procedural = constrained deterministic kit. Candidate pure decorative densities PHONE_LOW/MED/TABLET_MED/DESKTOP_HIGH 40/65/85/100% and noncolliding vegetation35/60/80/100%, pending measurement and mapping; no physics or core layout changes. A1 collects candidate lengths, not assigns permanent scene IDs or budgets.

## 8. B+ frontage integration
B+ includes roads, pedestrian space and selected adjacent existing building visual improvement, not city-wide construction. BR-1 material/entry/facade detail; BR-2 complete exterior incl roof/walls/window geometry within approved envelope; BR-3 selected low-quality model replacement, preserve footprint and gameplay unless separately approved; BR-4 candidate local massing/position/footprint change requiring independent engineering spec. Count selected unique buildings only; candidate share20/40/30/10, 80% BR-2+; regional CBD15/40/35/10, Midtown10/35/40/15, OldTown20/45/25/10, Suburbs40/40/15/5. Not verified weighted total; no quantity target until A1. No forced demolition, arbitrary relocation, new building counts or interiors. If BR-3 changes collision or BR-4 required, separate high-risk task/re-audit. D-042 T-013 technical-only NOT ART PASS; D-050a Site A provisional look not rollout permission. Do not use either as blanket art authority. Architecture production choice C recommended pending explicit selection (modular reusable building components + selective custom models, AI reference). No commitment to ratio of custom models.

## 9. Dual showcases and art gates
U: Midtown West provisional 200–300 m, 1–2 junctions, near MIDTOWN_W (-235,-300,h=-pi/2) and T-010–013 work; scope polygon and building list from A1/G0. Road R-B1/B2 candidate, B+ selective frontage, preserve protected sites and all existing mission behavior. S: X01 planned362.908 m to AVE_-240@START, zero beach incursion, no housing; actual corridor and terrain approval independently required. Each pilot gets explicit baseline and camera pose list, art concept, orthographic dimensions, module/LOD breakdown, daytime/night screenshots with fixed camera/FOV, actual game footage and performance evidence, engineering/World/Streaming/Asset/Regression/Expansion gates. U before S, both before district-wide rollout. H02 planned597.306 m to AVE_-240@END, B2 sole external connection; mountain silhouette protected, H01 not alternative. If geometry cannot be built without WE-05 terrain work, STOP/defer by decision; no covert earthworks.

Tiered Quality D: scene grades Hero≥90, Premium≥85, Standard≥80 of 100 (both showcased overall Hero target). Rubric geometry/proportion20, materials15, streetscape20, environment integration20, day/night10, immersion15. Proposed scoring method: score each category 0–5 anchored to approved concept and reproducible in-game evidence (0 absent/broken, 1 major mismatch, 2 substantial issues, 3 acceptable, 4 close, 5 matches approved target); multiply weight/5, sum, report each score and specific evidence. No averaging across failed scenes or devices; scope scene grades and viewpoints before work. Martin ART PASS explicit in addition to scores; independent engineering/perf gates cannot be offset by art. Minimum preset retains identity/core silhouette; maximum preset art ceiling. Standard asset inside Hero scene allowed. No claim of photorealism or rendering parity from concept images. If below grade: targeted revise, re-scope with approval, or no rollout.

## 10. Performance governance and validation
Adaptive Fidelity priorities P0 correctness, P1 core world, P2 near art, P3 optional expensive effects. Reduce remote decoration/shadows/reflections, then improve LOD/shared assets/residency, then decorative density or expensive asset redesign; if still insufficient, reduce approved work scope (not core world or safety), retest. No automatic dynamic quality change. D-068 HARD_GATE/SOFT_TARGET/PENDING_EVIDENCE, explicit MEASURED_DEVICE promotion only. Proposed carry forward 30 FPS mobile target and cap-aware B4 >=0.97*cap (29.1 @30), review scope and guardband in later per-task spec; F2-C skipped, not measured. P95/P99 and frame spikes, full-frame all-pass draws/tris, geometry/texture estimates and unique resource count, physics paired, scheduler cost, residency and thermal measured with source/class. No numeric draw/triangle/texture/physics budgets approved; WE-03 synthetic 120 stress not proof of capacity. Candidate device plan: S26 Ultra PHONE_LOW/PHONE_MED, Tab S11 TABLET_MED, desktop control, manual preset ?fps=1 autoquality/dynres off, record cap/resScale/refresh/day/night/pose/release, controlled routes, identical baseline/candidate and 120 s stable measurement via approved A2 segments or separately approved new method. Minimum/average/P95/P99 reported appropriately (no averaging percentiles). Exact repetitions, warmup, caps, thresholds, validity bands in each spec. Formal production performance must be resolved before rollout; no automatic waiver inherited from D-120. All correctness regressions named; independent measurements Claude; distinguish PASS/FAIL/INCONCLUSIVE/NOT_RUN/PENDING_EVIDENCE.

## 11. Sequential work map (planning nodes, not registrations)
| Milestone / node | Deliverable | Dependency / exit |
|---|---|---|
| M0 A1 | road/land audit | closure + G0; audit acceptance |
| M0 A2 | cross-preset core/asset inventory, production baseline | A1 |
| M1 B1 | canonical data contract and mapping | A2 |
| M1 B2 | isolated production visual bridge | B1, separate lock approval |
| M1 B3 | collision/legacy ownership and transition | B2, independent correctness |
| M1 C1 | VHAP policy/catalog, license/offline rules | A2; separate policy approval |
| M1 C2 | first local materials/models | C1 + B3; asset permission |
| M1 C3 | modular road geometry | C2; separate physical/nav gates |
| M2 D1 | Midtown art/engineering layout | A1–C3 |
| M2 D2 | Midtown roads/junction geometry | D1 |
| M2 D3 | Midtown B+ frontage/street assets | D2; split BR work separately |
| M2 D4 | Midtown engineering/device/ART PASS | D3 |
| M3 E1 | calibrated streaming/LOD/assets | D4 or approved repair iteration |
| M4 F1 | X01 engineering design and land recheck | E1 |
| M4 F2 | X01 road construction | F1 + any separately approved terrain prerequisite |
| M4 F3 | X01 landscape/acceptance | F2 |
| M5 G1 | CBD phased rebuild | D4,F3,E1 |
| M5 G2 | Midtown/Old Town phased rebuild | G1 |
| M5 G3 | suburbs/existing scenic phased rebuild | G2 |
| M5 G4 | H02 engineering, construction, landscape split | F3/G3, WE-05 dependency if needed |
| M6 H | final integration and acceptance | all approved rollout batches |
21 named nodes, not a fixed PR count. Work must be split further by system boundary, especially bridge, engineering, BR-3/4, H02 and batch rollout. Design/docs can prepare concurrently; no parallel code PR. Every batch remains playable or hidden until independently accepted. Proposed milestone gates: G0 closure + master/A1 approval; G1 isolated bridge correctness; G2 Midtown full acceptance; G3 X01 full acceptance; G4 final. A1/A2 can establish baselines, not remove G0/implementation prerequisites. No automatic authorization of later node.

## 12. G0 requested rulings and stop rules
Claude-review: independently confirm MD list and proposed B+ scope/ratios, pending building production choice, A1 evidence-only boundary, existing road denominator/classification, special road handling, preservation of WE-01/02, current closure/WS23/B4 status, frozen-section/asset policy, and feasible staging. Resolve contradictions with original WE-02 WE-04 external-road scope as explicit proposed scope expansion, not overwrite. Quantities/design profiles/region shares subject to audit; feasibility STOP if source coverage incomplete, protected incursion, lost B1 parcel, unapproved terrain/asset/lock change or failed hard gate. No forced completion of numeric ratios. Return APPROVE / APPROVE WITH CONDITIONS / CHANGES REQUESTED with numbered binding additions and Martin decisions. Approval registers at most umbrella and A1 after explicit approval/pre-start/closure. No actual code, CACHE bump, external asset import, game release or subsequent task registration authorized.
