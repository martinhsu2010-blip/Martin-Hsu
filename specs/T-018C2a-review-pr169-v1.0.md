# T-018C2a PR #169 review v1.0 (Claude, independent verification)

PR #169 `gemini/T-018C2a-synthetic-fixture`, head `ec9c4e8f6ea18f536a95f0a4ae319c35c729989c`, BASE `9f601e0b6306a7b2960a7499de66a2447d64f896` (merge base confirmed). Implementer Gemini (D-082). Date 2026-11-30.

## Verdict: ACCEPT (recommend merge). No blocking finding; notes N-1..N-3.

## 1. Scope, size, governance
- Files: `index.html` +435/-0 (one `WE03C2-FIXTURE` section directly after C1 END; <= 450), `we03_c2_fixture_check.mjs` 418 + `we03_c2_browser_check.py` 309 = 727 (<= 800). No other file.
- Outside-section byte identity holds (C2 Node lock plus A2, B and C1 locks, all PASS).
- D-013 protection re-checked: PR required, `enforce_admins` true, no force push, no deletion, rulesets empty. Open PRs: #169 and Claude's docs PR #168 only.
- CI on head: syntax, check, a2, b, c1, facade success. `we03-c2.yml` is wired in the release PR (C2-C18).

## 2. Code review against C2-C1..C2-C18 (section read in full)
| Condition | Result |
|---|---|
| C2-C2 API/placement | PASS. Only `window.__VH.we03c2` (frozen); B/C1/diag untouched. |
| C2-C3 activation | PASS. `URLSearchParams` once; strict regexes; duplicates, LOD-only, invalid values fail closed; presets from `PROFILE` + `STATE.quality`, unsupported fails closed; preset change tears down. Normal mode only defines data/functions and one boot snapshot. |
| C2-C4 embedded fixture | PASS. One row per object; Node test compares against `fixture_plan.json` at the pinned BASE. |
| C2-C5 placement | PASS. Footprint centre, `__VH.__th`; owner chunk checked per object; browser test: 0 conflicts against 3,994 live static shapes. |
| C2-C6 prototypes | PASS. 30×28×8.4, 44×38×10.4, 18.6×18×5.4, 21×20×12.0 m (fit the smallest footprints minus margin, heights in range); identical bounds across LODs; one material per mesh; shadows off. |
| C2-C7 complexity | PASS (see 3.2). |
| C2-C8 textures | PASS. Per prototype RGBA8 1024² + R8 512² mipmapped, mask as `aoMap` (0.55); upload verified. |
| C2-C9 registries | PASS. One C1 + one B registry per session, prototype/LOD keys without object IDs, TRANSIENT, ordered release, collect, shutdown. |
| C2-C10 scheduling | PASS with N-1. 8 instances per rAF frame into a detached group, single attach, session token, failure to FAILED. |
| C2-C13 save isolation | PASS (browser check). |
| C2-C14/C15 tests | PASS. 100 Node cycles; NC01-NC18, NC21-NC28 each RED on its tag (my run); own authorized list `['WE03C2B-REPLAY']` with five self-controls. |

## 3. Independent verification (Claude)
### 3.1 Tests
Node on head: C2, A2, B, C1 PASS. Browser on head: C2 PASS (BASE/BASE reproducible, PR +0 settled physics and render on the normal path, all 4 prototypes upload RGBA8 + R8, 29 cycles with exact GPU memory return, preset auto-teardown, fail-closed flag, save isolated), B PASS, C1 PASS, A2 PASS. `pwatest.py` identical on BASE and PR (`swReg` active, 0 external requests).

### 3.2 Geometry and fixture (`geo.mjs`, independent of the PR's tests)
| Prototype | LOD0 (% ceiling) | LOD1 | LOD2 | duplicate / zero-area faces | LOD bounds deviation |
|---|---|---|---|---|---|
| R01 | 8,904 (74%) | 1,992 (66%) | 168 (56%) | 0 / 0 | 0 |
| R02 | 16,092 (80%) | 3,156 (63%) | 204 (34%) | 0 / 0 | 0 |
| R05 | 3,624 (72%) | 792 (66%) | 144 (96%) | 0 / 0 | 0 |
| R08 | 6,984 (87%) | 1,560 (78%) | 168 (70%) | 0 / 0 | 0 |

All within C2-C7 targets, strictly ordered, no invalid indices or NaN. Analytic LOD0 totals: 40 = 268,260; 57 = 374,004; 60 = 393,516; 120 = 787,032 (77% of the 1,028,000 ceiling total). Embedded fixture: 120 records equal `fixture_plan.json` in every field (id, proto, region, kind, phase, bounds, owner, coverage, classification, intended region); the 40/57/60/120 sets match exactly; `SYN_B3_R01_001`/`SYN_B3_R05_001` (B3_DENSITY) and `SYN_B1_R08_001` (GLOBAL_STRESS_ONLY) are in the 60 set.

### 3.3 Test mode (`testmode.py`, `tri.py`)
| Preset | Fixture | READY | Init (headless) | Texture estimate | View over B1: added draw calls / triangles |
|---|---|---|---|---|---|
| TABLET_MED | 120, LOD0 | yes | 691 ms | 23,767,716 B | +100 / +864,192 |
| DESKTOP_HIGH | 120, LOD0 | yes | 978 ms | 23,767,716 B | +100 / +864,192 |
| PHONE_LOW | 57, LOD2 | yes | 291 ms | 23,767,716 B | +28 / +5,208 |

Teardown: state OFF, all registry counts 0, group removed, rAF stopped, 0 disposal failures. Fail-closed: no flag -> OFF/NORMAL; `we03test=50`, duplicate `we03test`, `we03lod` alone, `we03lod=3`, unsupported preset (IGPU_MED) -> FAILED with the matching code, no group, no rAF. One draw call per visible building per pass confirmed (50 buildings in frustum, 432,096 geometry triangles; see N-2 for the factor 2).

### 3.4 Normal-mode rendering, 12 cells (`render_grid.py`)
| Preset | Location | Time | Draw calls BASE / PR | Triangles BASE / PR |
|---|---|---|---|---|
| PHONE_LOW | CBD | 12:00 | 317 / 317 | 672908 / 672908 |
| PHONE_LOW | CBD | 23:00 | 319 / 319 | 678120 / 678120 |
| PHONE_LOW | Suburbs | 12:00 | 150 / 150 | 676106 / 676106 |
| PHONE_LOW | Suburbs | 23:00 | 152 / 169 | 720640 / 725912 |
| TABLET_MED | CBD | 12:00 | 374 / 374 | 2100828 / 2100828 |
| TABLET_MED | CBD | 23:00 | 387 / 387 | 2059808 / 2059808 |
| TABLET_MED | Suburbs | 12:00 | 150 / 150 | 1216921 / 1216921 |
| TABLET_MED | Suburbs | 23:00 | 178 / 178 | 1655235 / 1655235 |
| DESKTOP_HIGH | CBD | 12:00 | 889 / 889 | 6138350 / 6138350 |
| DESKTOP_HIGH | CBD | 23:00 | 1041 / 1041 | 6390532 / 6390532 |
| DESKTOP_HIGH | Suburbs | 12:00 | 418 / 418 | 4485441 / 4485441 |
| DESKTOP_HIGH | Suburbs | 23:00 | 520 / 520 | 4725857 / 4725857 |

11/12 equal. PHONE_LOW Suburbs 23:00 differs (152/169) exactly as BASE itself did in the C1 review (BASE gave 152 and 169). Resource differences in PHONE_LOW cells (meshes 621 vs 724, skinned meshes, dynamic bodies ±1) swap direction between cells, i.e. async loading and live traffic, not the PR; DESKTOP cells differ only in shader program count ±1.

### 3.5 Physics, D-029 (5 alternating pairs, CBD)
| Preset | Pair ratios PR/BASE | Median | Verdict | Settled bodies / shapes |
|---|---|---|---|---|
| PHONE_LOW | 0.941, 0.970, 1.000, 1.000, 1.000 | 1.000 | PASS | 551 / 4086 both sides |
| TABLET_MED | 0.951, 0.956, 0.972, 1.062, 0.949 | 0.956 | PASS | 582 / 4131 both sides |
| DESKTOP_HIGH | 1.039, 0.993, 1.057, 1.053, 0.969 | 1.039 | PASS | 691 / 4219 both sides |

BASE/BASE control on main 9f601e0 (pre-start audit): VALID on all three.

## 4. Non-blocking notes
- **N-1** Atlas and mask pixels for all prototypes are generated synchronously inside `activate()` (about 4.6 M texel writes) before batching starts; headless init 0.3-1.0 s. Test mode only. C2b/C3 should move texture generation into the batched steps before any device FPS claim during activation.
- **N-2** The ocean `Water` reflection re-renders the scene, so everything inside the reflected view is drawn twice (fixtures included: 50 visible -> 100 draw calls). Existing game behaviour, not a C2a defect; it must be accounted for in later draw-call budgets and in C2b viewpoints near the coast (B1).
- **N-3** Prototypes are box-built: some faces are hidden against other boxes (plinth tops under the core, frame backs against walls). That is ordinary modelling, not padding (no duplicate or zero-area faces), but the triangle counts overstate visible detail somewhat; keep in mind when using C2 as a representative-complexity fixture.

## 5. Release plan (after Martin's "合併")
Merge #169, this review PR and #168; release PR by Claude: `.github/workflows/we03-c2.yml` (fetch-depth 0, playwright 1.55.0, C2 Node + browser checks), CACHE bump, TASKS/DECISIONS/LOG/HANDOFF; acceptance after that CI is green. Then: two device reference cells before T-018C2b (D-083).
