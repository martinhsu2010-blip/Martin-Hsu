# T-023 — City buildings v2 (whole city district): spec v1.2

Date 2026-12-13. Designer: Claude. Status: for G0 re-review (Antigravity). Not registered, not authorized. Risk: **HIGH**.
v1.0 and v1.1 are kept unchanged as history. v1.2 answers the Antigravity G0 re-review of v1.1 (verdict REVISE); §14 has the item-by-item answer.

**Main change from v1.1: T-023 no longer touches world generation.** The base city is built exactly as today (every builder, `batchStaticMeshes`, camera blockers, colliders). T-023 installs afterwards from one block, hides the old drawn geometry inside its parcels with `visible = false` (or a zero instance matrix), and adds its own meshes. This removes the builder guards, the `cityParcels` plumbing and the gate before `buildRealisticWorld()`, and it keeps `WORLD.cameraBlockers` identical object for object (§2, verified §6.4).

Reference: `specs/T-023-reference/` — `city.js` (`installCity`), `assign.js`, `poses.js` (pose rule), `measure.js` and `cap.js` (the §6 measurement), screenshots. The reference is an art-lab prototype loaded by a test harness (`?artlab=1`); it uses the same install-after method as §7, so its numbers in §6 apply to the production design.

## 1. Goal
Replace the look of every city-district building with ten building types at the T-022 Site A quality bar, each with its own use and character. Suburbs, the hill and every non-visual system stay as they are. New residential types (for example the WE-02 R01–R10 ideas) must be addable as new generators without touching the core (§5.8).

## 2. Scope and invariants
- **T-023 parcels** = the entries of `WORLD.roofs` at install time (each main building and each infill building pushes exactly one), all in `cityDistrict()` ∈ {OLD, HOTEL, CBD, MID}. With `house=1`, entries overlapping the Site A v2 footprint are excluded (T-022 keeps them). `WORLD.roofs` is read, never written.

| Profile | Main | Infill | Total |
|---|---|---|---|
| DESKTOP_HIGH | 150 (OLD 87, MID 18, CBD 27, HOTEL 18) | 554 | 704 |
| TABLET_MED, PHONE_LOW | 64 (OLD 30, MID 12, CBD 10, HOTEL 12) | 776 | 840 |

  (Verified twice: `collision_harness.mjs` counts and `WORLD.roofs.length` in the running page, 704 desktop / 840 lite.)
- **Unchanged, gate on or off, in every profile**: the base world build (no T-023 code runs before the install block); colliders and physics bodies; `WORLD.roofs`, `WORLD.buildings`; `WORLD.cameraBlockers` — the same array, same objects in the same order, same geometry and matrices (T-023 only sets `visible = false` on some of them; three.js raycasting ignores `visible`, so camera collision is unchanged); roads, traffic, pedestrians, missions, minimap, streaming, `vh_save`, suburbs, Site A v2.
- Gate: only with `?city=1`. Without it no T-023 module is requested and the page equals the base (§8.1).

## 3. Building types
Unchanged from v1.0 §3 (A1 CBD glass tower, A2 resort hotel, A3 Art Deco tower, A4 office over parking, A5 old-town shophouse, B1 corner shop/diner, B2 small office/clinic, B3 parking garage, B4 pastel apartment row, B5 brick apartment/loft).
- **Billboards**: the game's 4 rooftop billboards (`buildCityDetails`: the 4 tallest non-penthouse entries of `WORLD.roofs`) stay visible, with their backs and legs. T-023 adds no roof equipment on those 4 parcels: any detail whose bottom is at or above the roof height is dropped there (prototype: `noRoof`, `K.roofCut`).
- **Shop names** (fictional, signs only): SUNRISE DINER, CORAL CAFE, BAYSIDE DELI, LIME & SALT, OCEAN PHARMACY, PIXEL RECORDS, SEAGULL SAVINGS, VERDE FLOWERS, BLUE HERON BOOKS, MARISOL BAKERY, THE BARBER CO., PALM LAUNDRY, CUBANO GRILL, NEON NOODLE, SURF & SKATE, VICE TAILORS, LUCKY 7 MARKET, HARBOR HARDWARE, GELATO MIA, TACO PLAYA, DOWNTOWN DENTAL, CITY CLINIC, METRO OPTICS, MANGO JUICE, BISCAYNE PIZZA, ART DECO GALLERY, SEA BREEZE HOTEL, THE FLAMINGO, ORCHID PLAZA, HORIZON TRUST. No other text, no real brand.

## 4. Assignment (deterministic)
Rules unchanged from v1.0 §4 (`assign.js`, `Math.imul` hash). Exact counts:

| Profile | A1 | A2 | A3 | A4 | A5 | B1 | B2 | B3 | B4 | B5 |
|---|---|---|---|---|---|---|---|---|---|---|
| DESKTOP_HIGH | 27 | 18 | 12 | 6 | 87 | 102 | 150 | 45 | 175 | 82 |
| TABLET_MED, PHONE_LOW | 10 | 12 | 6 | 6 | 30 | 160 | 205 | 42 | 201 | 168 |

- **Facing**: `front(b)` = the one of the four axis directions (+x, −x, +z, −z) closest to the direction from the parcel centre to the nearest point of the nearest real road (`ROAD_NET` avenues, cross streets within `crossX0…crossX1`, ribbon polylines); ties go to the first in that order. The test recomputes this rule and asserts equality (no angle threshold).

## 5. Rendering method
1. **Painted facades.** One quad per wall, `MeshStandardMaterial` extended with `onBeforeCompile`: windows, frames, brick, curtain wall, shopfronts, parking openings, interior mapping, night lighting from `STATE.night`; receives sun and shadows.
2. **Precision.** T-023 installs only when `renderer.capabilities.isWebGL2` and `renderer.capabilities.precision === 'highp'` (WebGL2 guarantees highp in fragment shaders; the game uses three.js defaults). Otherwise `installCity` throws before changing anything and the base city stays. In addition every hash key is a whole number below 2048, so it is exact even at mediump:
   - per-quad data is a separate `vec2 kind` attribute (type 0–9, seed 0–899), rounded with `floor(x + 0.5)` in the fragment stage; the instance id likewise;
   - cell id = `mod(mod(seed,397) + mod(cell.x,41)·7 + mod(cell.y,12)·83 + mod(inst,31)·13, 2000)` (max 1979);
   - shop-shelf key `pk` = `mod(gc.x,23) + mod(gc.y,7)·23 + mod(id,1800)` (max 1959), and the shelf variations use `fh(pk + k)` (the v1.1 `fh(pick + k)` on a 0–1 value was a bug);
   - brick coordinates repeat every 4.8 m × 3.0 m (20 bricks × 40 courses), so brick values stay below 40 on any wall height;
   - no `sin` hash, no world position in keys, view vector camera-relative from the vertex stage.
3. **Distance detail.** Facades always draw. Infill detail within 230 m desktop / 130 m lite; main-building detail within 340 m / 200 m and only the nearest 24 (desktop) / 12 (lite).
4. **Instancing.** Infill grouped by (type, floor count, variant 0/1); the ground floor keeps its real height (B1 4.4, B2 4.6, B3 0, B4 4.0, B5 4.2 m), only the part above is stretched (instance attribute `iStretch = (G, scale)`; CPU stretch for facades). Main buildings: every detail box is an instance record computed at load; two shared `InstancedMesh` (wall, glow) are re-packed with the live buildings; non-box details are built on demand, at most 1 building per LOD update, LRU cache 32 / 16.
5. **Few materials.** Facades merged (one mesh main, one infill). One atlas: 2048×1024 ×2 desktop, 1024×512 ×2 lite, plus the 64×64 noise texture. Atlas anisotropy comes from `showcaseFacadeAnisotropy()` (passed in, as for T-022).
6. **Layers.** Facades on layer 0 (main camera, shadows and the sea reflection, like the old bodies they replace). Every detail mesh on `DETAIL_LAYER` only (not in the reflection; Water's mirror camera renders layer 0). Detail meshes cast no shadow. Desktop only: one instanced shadow-proxy box per parcel on a layer enabled only by `sunLight.shadow.camera` (never the main camera, so never in SSAO or other depth/normal passes), colour and depth write off.
7. **Hiding the old city** (after `batchStaticMeshes`, at install and again every 2 s, because the game rebuilds some instanced meshes after load — PolyHaven facade pass, window lists):
   - a non-instanced mesh is hidden (`visible = false`) when its world bounding-box centre lies inside a parcel footprint (+1.5 m) and its size fits that parcel (+4 m), unless it stands wholly on one of the 4 billboard roofs (bottom ≥ roof height − 0.5 m);
   - an instanced mesh: each instance inside a parcel by the same rule gets a zero matrix (original kept for `show(false)`); the mesh is hidden when all its instances are;
   - re-scans only meshes whose `instanceMatrix.version` or `count` changed, and new meshes;
   - nothing is removed from the scene or from any `WORLD` list; T-023's own group is skipped.
   - In the base build the merged meshes split cleanly: of the 14 layer-0 camera blockers, 8 are 100 % inside parcels (old bodies) and 6 have 0 % (walls, decks); the 2 infill blockers are instanced. Measured, both profiles.
8. **Profiles.** lite = every non-DESKTOP profile. Test override `?citylite=1|0`.
9. **Extensibility.** Types are a registry `{code → generator(kit, w, d, h, seed)}`; generators use only kit helpers.
10. **Failure.** Import or install failure leaves the base city as it is (it was never removed). `installCity` builds everything into a detached group first; hiding and `scene.add` happen only after that succeeded. If a later step throws, it restores what it hid, removes its group and its render hook, warns once.

## 6. Measurements and budgets (gate on minus gate off, same pose, same preset)

### 6.1 Poses (rule, not a table)
Poses are derived per profile by `poses.js` (`t023Poses`) from the parcels and the scene, so they are valid in every profile and stay valid if parcels move:
- For each type, parcels of that type (infill only if h ≥ 15 m) in (x, z) order; for each face (nearest-road face first, then +x, −x, +z, −z); camera at the first point 10–60 m out from the face (2 m steps) that is on a road surface (`roadNear(...).d ≤ 0`) and outside every parcel (1 m margin), shifted along the face by +s, −s, 0 (s = 10 m infill, 22 m main), at y = 1.7 m; look-at = parcel centre at height min(0.4 h, 7 m) infill, min(0.7 h, 45 m) main.
- Valid when the first parcel box on the sight line is the target, no camera blocker is hit before it, and no drawn object (trees, pillars, props; T-023's own group excluded; hits inside parcel footprints ignored) is hit before it.
- Aerial: (260, 180, −40) → (−120, 0, −120).
- Measured: all 10 types + aerial found in both DESKTOP_HIGH and the lite profile. The pose lists of a run are written into the test report.

### 6.2 Capture determinism (`cap.js`)
`STATE.pauseRender = true`; time of day 16.5 h for street poses, 15.5 h for aerial (`applySkyParams(skyAtHour(h), true)`; v1.1's "16.5" was this hour, not a height); FOV 62°, canvas 1024×768; sun target = look-at, sun at target + (120, 160, 90); LOD settled with 30 `updateLod(true)` calls at the pose; `renderer.info` reset, frame rendered twice, the second counted (all passes: main, shadow, SSAO, bloom, reflection). Film grain (`uGrain`) set to 0 for image comparisons (calls and triangles do not depend on it); no traffic step between gate off and on (same page, `show(false|true)`), PolyHaven pass finished where the preset loads it. The test asserts that the gate-off page made no request under `js/city/`.

### 6.3 Results (prototype, headless Chrome; DESKTOP via spoofed GPU) and budgets

| Check | DESKTOP_HIGH budget [measured] | lite budget [measured] |
|---|---|---|
| Street poses, draw calls | ≤ +70 each [+4…+40] | ≤ +35 each [−22…+30] |
| Street poses, triangles | ≤ +450k each [+30k…+240k] | ≤ 0 each [−155k…−56k] |
| Aerial, draw calls / triangles | ≤ +20 / ≤ 0 [+10 / −58k] | ≤ 0 / ≤ 0 [−22 / −127k] |
| Sea reflection pass (aerial + 2 shore poses), calls / triangles | ≤ +4 / ≤ +25k [−3…+1 / +12k] | ≤ +4 / ≤ +25k [−3…−1 / +14k] |
| Install time | ≤ 300 ms [108] | ≤ 200 ms [70] |
| T-023 geometry + instance buffers, max over the walk route | ≤ 24 MiB [10.1] | ≤ 12 MiB [5.2] |
| New textures incl. mipmaps | ≤ 22 MiB | ≤ 6 MiB |
| Single LOD update (69 stops × 30) | max ≤ 25 ms, p95 ≤ 4 ms [1–2, 0.4] | same [1, 0.2] |

- Aerial desktop is now +10 calls (v1.1: −12) because the 4 billboards are kept (v1.1's prototype hid them, which was wrong).
- Reflection pass = calls/triangles with the ocean visible minus with it hidden, gate on minus gate off. The facades replace the old bodies in the reflection (both on layer 0); details stay out.
- The old geometry stays allocated (hidden, not freed): it is part of the base, unchanged by T-023.
- Walk route: x ∈ {−420, −120, 110}, z = −660…660 step 60, y = 2.
- Real device (Martin's phone, PHONE_MED, same spot gate off vs on, `?fps=1`): average FPS drop ≤ 10 %, worst 1 s ≥ 45; a waiver by Martin is recorded in DECISIONS.

### 6.4 Camera blockers (measured)
Base and gate on: 16 blockers in both profiles; the uuid/vertex-count/matrix list is identical between `show(false)` and `show(true)`; 2000 seeded rays (12 m, the camera's range) give identical first-hit distances (153 hits, 0 differences). Found in passing (base game, not changed by T-023): the 2 infill blockers are instanced meshes on `DETAIL_LAYER`, and the camera raycaster tests layer 0 only, so the camera never collides with infill buildings today. Out of scope; proposed as a separate fix.

## 7. Integration (production)
1. **One block `T023-CITY-INSTALL`** in `index.html`, directly after `// === T022-SITE-A-V2 END ===` (so after `batchStaticMeshes()`, `buildShowcaseSiteA()` and T-022):
   ```js
   // === T023-CITY-INSTALL BEGIN ===
   if (new URLSearchParams(location.search).get('city') === '1') {
       import('./js/city/index.js').then(({ installCity }) => installCity({ WORLD, scene, camera, renderer, ROAD_NET, STATE, PROFILE, DETAIL_LAYER, sunLight, cityDistrict, showcaseFacadeAnisotropy, siteA: WORLD.showcaseSiteA }))
           .catch(error => console.warn('[T-023] city upgrade unavailable', error));
   }
   // === T023-CITY-INSTALL END ===
   ```
   No other edit to `index.html`. Every name passed is in scope at that point in the module script (checked on main: `cityDistrict` at module level ~4395, `showcaseFacadeAnisotropy` ~2520, the T022 block passes the same kind of names).
2. **Per-frame work** chains `scene.onBeforeRender`: the previous handler is called first, then T-023 runs only when the camera argument is the main `camera` (so the mirror camera and post passes do not trigger it): night lighting, LOD at most every 250 ms, re-hide check every 2 s. No own `requestAnimationFrame`, no edit to `animate`, `WE03A2-DIAG` or `window.__VH`. Removal on failure restores the previous handler. (The prototype does exactly this.)
3. **Site A**: with `house=1`, parcels overlapping the Site A v2 footprint are excluded and nothing of Site A is hidden. If T-022 is still loading, T-023 waits for `siteA.v2State` to leave `'loading'` (max 10 s) before hiding.
4. **WE-03 locks** (Claude, in the registration PR, like D-274): the outside-strip lists of the 10 WE-03 locks (`we03_a2`, `b`, `c1`, `c2`, `c2b`, `c3`, `c4`, `d`, `e1`, `e2`) add the exact name `T023-CITY-INSTALL` (one block, at most one occurrence, same as `T022-SITE-A-V2`). No wildcard.
5. **Offline**: `js/city/*.js` are added to `sw.js` PRECACHE by Claude in the release PR (like `site-a-v2.js`); the module has no other network request (textures are canvas-generated).
6. Allowed files for the implementer: `index.html` (only the block above), new `js/city/*.js`, new `tools/test/t023_city_check.py`. Not allowed: `sw.js`, docs, workflows, existing tests.
7. **One PR** is enough: one 6-line block, an isolated module, and a test; nothing in world generation changes.

## 8. Tests (`tools/test/t023_city_check.py`, Playwright, `--base`, presets DESKTOP_HIGH (spoofed GPU) / TABLET_MED / PHONE_LOW)
1. **Strip and gate off**: removing the `T023-CITY-INSTALL` block gives the base file byte for byte; with no query the page makes no request under `js/city/` and renders the same calls and triangles as base at every pose of §6.1 (poses computed on the base page).
2. **Counts**: exactly the §4 table per profile; two loads give identical type and facing per parcel; facing equals the §4 rule for every parcel.
3. **Invariants**: hashes of colliders/bodies, `WORLD.roofs`, `WORLD.buildings` equal gate on vs off; `WORLD.cameraBlockers` identical (length, order of object ids, vertex count, position hash, `matrixWorld`) between a gate-off load and a gate-on load (ids compared by creation order); 2000 seeded rays from the city area cast like the game's camera (layer-0 raycaster, `far` 12 m) give the same first-hit distances (±0.01 m); `vh_save` unchanged after 10 s and after a load with a fixture save.
4. **Leftovers**: with gate on, no drawn old geometry (visible chain, layer enabled by the main camera, non-zero instance) has vertices inside a parcel footprint (1 m < y < 400 m), at install, after `__phDone` (where the preset loads it), and 10 s later. Allowed: the 4 billboards with backs and legs, which must be visible.
5. **Budgets**: §6.3 table, every preset, poses from §6.1, capture rules from §6.2.
6. **Layers**: every T-023 detail mesh is on `DETAIL_LAYER` only; facades on layer 0; the shadow proxy on a layer the main camera does not enable; the reflection-pass row of §6.3.
7. **Night**: render pose B5 at `STATE.night = 1` and `0`; at night ≥ 15 % of window cells in view lit and ≥ 30 % dark; by day ≤ 5 % above the night threshold. Window cells are located from the facade's own cell grid (projected), so lamp posts, signs and reflections are not sampled; thresholds fixed in the test.
8. **Ground floor**: every infill instance's `iStretch.x` equals its type's ground height (B1 4.4, B2 4.6, B3 0, B4 4.0, B5 4.2) exactly, and the facade's first floor line is at that height.
9. **Site A**: with `house=1&city=1`, Site A v2 parcels are untouched and T-022's own test passes.
10. **Precision**: (a) a JS check with `Math.f16round` replays the §5.2 key formulas over all kinds, seeds, cells (0–40 × 0–11) and instance ids (0–30) and asserts every intermediate is exact; (b) the shader compiles and renders poses B3, B4 and B5 with `precision mediump float` forced in the fragment stage, image diff to highp ≤ 2 % of pixels (tolerance 8/255) — this catches compile and logic errors; desktop GPUs run mediump at fp32, which is why (a) exists; (c) with `capabilities.precision` forced to `'mediump'`, install refuses and the page equals gate off.
11. **Failure fallback**: (a) module route aborted; (b) `installCity` forced to throw after building its group: in both, calls and triangles equal gate off, no mesh stays hidden, `scene.onBeforeRender` is the original.
12. **Mutations the test must reject**: one type missing; a type count off by one; an old mesh left visible; a billboard hidden; roof equipment on a billboard parcel; a budget exceeded; a collider or camera blocker changed; the gate check removed; the proxy on layer 0; a detail mesh off `DETAIL_LAYER`; the previous `onBeforeRender` not called.
All existing tests still pass (WE-03 C3/C4 locally, T-022).

## 9. Fixed in the prototype (must stay fixed)
v1.0/v1.1 items (leftovers, canopy, facing, ground floor, instanced detail, layers, lite atlas). v1.2: install after the base build with blockers untouched; `kind` split into a 2-component attribute with rounding; shelf key; brick tiling; WebGL2/highp check; billboards kept and no roof equipment on their parcels; A2 canopy shortened to 3 m deep; chained `onBeforeRender` instead of an own loop; pose rule; two shop names replaced.

## 10. Reference
`specs/T-023-reference/`: `city.js`, `assign.js`, `poses.js`, `measure.js`, `cap.js`; `sheet_v12_desktop.jpg` and `sheet_v12_lite.jpg` (the §6.1 street poses), `sheet_v12_billboards.jpg` (billboards kept).

## 11. Done
All §8 tests pass in CI and locally; independent review ACCEPT; Martin approves the release; released behind `?city=1`. Default-on is T-023B.

## 12. Rollback
Revert the T-023 squash commit; gate off equals the base.

## 13. Known limits (accepted)
Visual only, no collider change: details stick out of the footprint by at most 3.2 m (A2 porte-cochère canopy at 5.7 m height), 2.4 m (B2 entrance canopy at 4.4 m), 2.0 m (B4/B5 front steps, below 1 m), 1.8 m (A3 balconies); everything else ≤ 1.3 m (measured on all 150 main and 40 infill per type). Day-time windows show a dim room and sky reflection. Old geometry stays allocated while hidden. Suburbs and WE-02 districts are out of scope.

## 14. Answer to the Antigravity G0 re-review of v1.1 (REVISE)
| Finding | Answer in v1.2 |
|---|---|
| [BLOCKER] blockers kept with `visible=false` at creation escape `batchStaticMeshes` (≥143 / ≥57 extra objects); §8.3 cannot pass; 20 rays and body scope undefined | Confirmed for the v1.1 text. v1.2 hides after `batchStaticMeshes` and never touches creation (§5.7, §7.1): the blocker list is identical object for object; measured 16 = 16, 2000 rays 0 differences (§6.4). §8.3 defines the ray set and the comparison. |
| [BLOCKER] mirror camera renders layer 0; facades on layer 0 appear in the reflection; equal reflection calls impossible | Confirmed. Rule changed: facades are meant to be in the reflection (they replace the old bodies, which were there too); details are not. Budget instead of equality, measured −3…+1 calls / +12k–14k triangles (§6.3). |
| [BLOCKER] desktop A2 pose inside an A5 wall / under an overpass; poses mismatched across profiles; "16.5 m"; sky preset, determinism, zero module requests | Poses are now a rule evaluated per profile with sight-line and obstacle checks (§6.1, `poses.js`); all 11 found in both profiles. 16.5 was the hour of day; capture rules and the no-request assertion in §6.2, §8.1. |
| [BLOCKER] `cityParcels` local, ≤10 guards vs 11–12 hook points, `scene.add(bGroup)` / `midtown*Pilot`, own rAF, WE-03 wildcard, install failure | No guards and no world-generation hook at all: one install block after T022 (§7.1); parcels from `WORLD.roofs`; nothing of the base is removed, so `bGroup` and the pilots stay; chained `scene.onBeforeRender` (§7.2); exact lock name, no wildcard (§7.4); atomic install with restore (§5.10, §8.11). |
| [HIGH] `kind*1000+base` > 2048; no `floor(+0.5)`; shelf `fh(pick+k)` constant; brick `b.y` quantized; test only B4 | All confirmed and fixed (§5.2): 2-component attribute, rounding, `pk` key, brick tiling. Install requires WebGL2 + highp. Test adds an fp16 replay and B3/B5 (§8.10). |
| [MEDIUM] night/day false positives; 45° facing (44.96° max); ground-floor reading; 30 names; `showcaseFacadeAnisotropy()`; offline import; single-PR scale; real overhang (5.16 m) | Night cells from the facade grid (§8.7); facing tested as an exact rule (§4); ground floor from `iStretch` (§8.8); names listed, two replaced (§3); anisotropy passed in (§5.5, §7.1); PRECACHE in the release PR (§7.5); one PR justified by the single block (§7.7); canopy shortened, overhangs measured and listed (§13). |
