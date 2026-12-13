# T-023 — City buildings v2 (whole city district): spec v1.4 (final)

Date 2026-12-13. Designer: Claude. Status: **final for registration**. Antigravity G0 on v1.3: APPROVE WITH CONDITIONS, no further G0 round required; its 4 conditions are folded in here (§14). Not registered, not authorized until Martin approves. Risk: **HIGH**.
v1.0–v1.3 are kept unchanged as history. §14 maps the 4 conditions to the changes (earlier answers: v1.1–v1.3 §14).

**Main change from v1.1: T-023 no longer touches world generation.** The base city is built exactly as today (every builder, `batchStaticMeshes`, camera blockers, colliders). T-023 installs afterwards from one block, hides the old drawn geometry inside its parcels triangle by triangle and instance by instance (§5.7), and adds its own meshes. This removes the builder guards, the `cityParcels` plumbing and the gate before `buildRealisticWorld()`, and it keeps `WORLD.cameraBlockers` identical object for object (§2, verified §6.4).

**Main change from v1.2:** v1.2's per-mesh bounding-box rule missed the old buildings, because `batchStaticMeshes` had already merged them into city-wide meshes (Antigravity was right; the v1.2 screenshots show old bodies). v1.3 decides ownership per triangle / per instance, never edits an original mesh, and draws the part outside the parcels with a remnant mesh that shares the original's vertex buffers. Leftover check: 25 712 (lite) / 47 510 (desktop) old triangles drawn with the city off → 0 with it on, billboards visible, blockers identical (§6.4). Parcel districts now come from the game's own data, not from `cityDistrict(x, z)` (§2).

Reference: `specs/T-023-reference/` — `city.js` (`installCity`), `assign.js`, `poses.js` (pose rule), `measure.js` and `cap.js` (the §6 measurement), screenshots. The reference is an art-lab prototype loaded by a test harness (`?artlab=1`); it uses the same install-after method as §7, so its numbers in §6 apply to the production design.

## 1. Goal
Replace the look of every city-district building with ten building types at the T-022 Site A quality bar, each with its own use and character. Suburbs, the hill and every non-visual system stay as they are. New residential types (for example the WE-02 R01–R10 ideas) must be addable as new generators without touching the core (§5.8).

## 2. Scope and invariants
- **T-023 parcels** = the entries of `WORLD.roofs` at install time (each main building and each infill building pushes exactly one; main buildings first, then infill; entries with `infill: true` are infill).
- **District per parcel** (needed by §4; `WORLD.roofs` has none, and `cityDistrict(r.x, r.z)` on the parcel position is wrong for 27 + 93 = 120 of 704 desktop and 4 + 152 = 156 of 840 lite parcels — verified with `collision_harness.mjs`): infill takes `district` from the `WORLD.cityInfill` entry with the same x, z; a main building takes `cityDistrict(bx, bz)` of its block centre, (bx, bz) = the nearest values in `BLOCK_X = [−510, −330, −180, −60, 55, 165]`, `BLOCK_Z = [−660, −540, −420, −300, −180, −60, 60, 180, 300, 420, 540, 660]` (the `blockX`/`blockZ` grid of the main-building loop; max offset 34.5 m, 0 mismatches in all three presets). The test asserts these two arrays equal the ones in `index.html` (parsed from the source) and the §4 counts exactly.
- All parcels are in districts {OLD, HOTEL, CBD, MID}. With `house=1`, entries overlapping the Site A v2 footprint are excluded (T-022 keeps them). `WORLD.roofs` is read, never written.

| Profile | Main | Infill | Total |
|---|---|---|---|
| DESKTOP_HIGH | 150 (OLD 87, MID 18, CBD 27, HOTEL 18) | 554 | 704 |
| TABLET_MED, PHONE_LOW | 64 (OLD 30, MID 12, CBD 10, HOTEL 12) | 776 | 840 |

  (Verified twice: `collision_harness.mjs` counts and `WORLD.roofs.length` in the running page, 704 desktop / 840 lite.)
- **Unchanged, gate on or off, in every profile**: the base world build (no T-023 code runs before the install block); colliders and physics bodies; `WORLD.roofs`, `WORLD.buildings`; `WORLD.cameraBlockers` — the same array, same objects in the same order, same geometry and matrices (T-023 only sets `visible = false` on some of them; three.js raycasting ignores `visible`, so camera collision is unchanged); roads, traffic, pedestrians, missions, minimap, streaming, `vh_save`, suburbs, Site A v2.
- Gate: only with `?city=1`. Without it no T-023 module is requested and the page equals the base (§8.1).

## 3. Building types
Unchanged from v1.0 §3 (A1 CBD glass tower, A2 resort hotel, A3 Art Deco tower, A4 office over parking, A5 old-town shophouse, B1 corner shop/diner, B2 small office/clinic, B3 parking garage, B4 pastel apartment row, B5 brick apartment/loft).
- **Billboards**: the game's 4 rooftop billboards (`buildCityDetails`: the 4 tallest non-penthouse entries of `WORLD.roofs`) stay visible, with their backs and legs. On those 4 parcels (two A3, two A4) nothing of T-023 rises more than 1.2 m above the roof (parapet allowance): every detail box, detail geometry and sign whose top is above roof + 1.2 m is dropped (prototype: `noRoof`, `K.roofCut`, checked in `boxOut`, `put` and `sign`). Facade quads end at the roof.
- **Shop names** (fictional, signs only): SUNRISE DINER, CORAL CAFE, BAYSIDE DELI, LIME & SALT, OCEAN PHARMACY, PIXEL RECORDS, SEAGULL SAVINGS, VERDE FLOWERS, BLUE HERON BOOKS, MARISOL BAKERY, THE BARBER CO., PALM LAUNDRY, CUBANO GRILL, NEON NOODLE, SURF & SKATE, VICE TAILORS, LUCKY 7 MARKET, HARBOR HARDWARE, GELATO MIA, TACO PLAYA, DOWNTOWN DENTAL, CITY CLINIC, METRO OPTICS, MANGO JUICE, BISCAYNE PIZZA, ART DECO GALLERY, SEA BREEZE HOTEL, THE FLAMINGO, ORCHID PLAZA, HORIZON TRUST. No other text, no real brand.

## 4. Assignment (deterministic)
Rules unchanged from v1.0 §4 (`assign.js`, `Math.imul` hash). Exact counts:

| Profile | A1 | A2 | A3 | A4 | A5 | B1 | B2 | B3 | B4 | B5 |
|---|---|---|---|---|---|---|---|---|---|---|
| DESKTOP_HIGH | 27 | 18 | 12 | 6 | 87 | 102 | 150 | 45 | 175 | 82 |
| TABLET_MED, PHONE_LOW | 10 | 12 | 6 | 6 | 30 | 160 | 205 | 42 | 201 | 168 |

- **Facing**: (dx, dz) = vector from the parcel centre to the nearest point of the nearest real road (`ROAD_NET` avenues, cross streets within `crossX0…crossX1`, ribbon polylines). If |dx| > |dz| (strictly): front = +x when dx > 0, else −x; otherwise (including |dx| = |dz|): front = +z when dz > 0, else −z. The test recomputes this rule and asserts equality (no angle threshold).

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
7. **Hiding the old city** (after `batchStaticMeshes`, at install and again every 2 s, because the game rebuilds some instanced meshes after load — PolyHaven facade pass, window lists). `batchStaticMeshes` has merged the old buildings by material into city-wide meshes (some shared with things outside the city, e.g. door glass with the airport tower cab), so ownership is never decided per mesh:
   - **old** = a triangle (non-instanced: its centroid in world space) or an instance (instanced: the world position of its geometry's bounding-box centre) with 0.35 m < y < 400 m, inside a parcel footprint plus a margin, and not inside one of the 4 billboard boxes (board, back and legs: |x − r.x| ≤ bw/2 + 0.6, r.z + r.d/2 − 3 ≤ z ≤ r.z + r.d/2 − 1, y ≥ r.h − 0.5, bw = min(r.w − 4, 18), as `buildCityDetails` places them). **Margin**: 1.9 m for triangles of non-instanced meshes around a main building, because the old main buildings reach outside their footprint (cornice +0.75 m, doors +0.40 m, awnings +1.80 m, PolyHaven facade objects +0.5…1 m); 0.3 m around infill and for every instance (trees, lamps and benches are instanced and keep their place). Checked: in the 0.3–1.9 m ring around main buildings, the only drawn triangles with the city off are old-building parts (PolyHaven facade plaster/objects/trim, awning red `#be123c`, trim `#334155`, door glass `#0f172a`), about 1.0 M on desktop;
   - a mesh with no old part is left alone;
   - a mesh with an old part is **never edited** (no index, attribute or instance-matrix change). It is hidden: a camera blocker by `visible = false` (raycasts ignore it, so camera collision is unchanged); anything else by moving it to layer 31, which no camera enables (so the game's own `visible` toggles, e.g. night windows, keep working). The original layer mask and visibility are recorded for restore;
   - if part of it is not old, a **remnant** draws that part: non-instanced = a new `Mesh` with the same material that shares the original's vertex attributes and has its own index with only the kept triangles; instanced = a new `InstancedMesh` with the same geometry and material holding only the kept instances (matrices and colours copied). Remnants copy the original's world matrix, shadow flags, render order, frustum culling and layer mask, are not camera blockers, never merged, and follow the original's `visible` chain every frame;
   - re-scan: new meshes and meshes whose data changed (geometry/index for non-instanced, `instanceMatrix.version` + `count` for instanced); a changed mesh's remnant is rebuilt; T-023's own group and remnants are skipped;
   - nothing is removed from the scene or from any `WORLD` list; `show(false)` restores every original and drops every remnant.
   - **PolyHaven pass**: the render hook re-runs the scan at once the first time `window.__phDone` is true (not waiting for the 2 s tick); `WORLD.cityV2.hideOld()` runs it synchronously for tests.
   - Measured (v1.4 prototype, after the PolyHaven pass): lite 147 originals hidden, 109 remnants; desktop 167 hidden, 123 remnants. Hiding takes 17 ms (lite) / 23 ms (desktop) of the install.
8. **Profiles.** lite = every non-DESKTOP profile. Test override `?citylite=1|0`.
9. **Extensibility.** Types are a registry `{code → generator(kit, w, d, h, seed)}`; generators use only kit helpers.
10. **Failure.** Import or install failure leaves the base city as it is (it was never removed). `installCity` builds everything into a detached group first; hiding and `scene.add` happen only after that succeeded. If a later step throws, it restores what it hid, drops remnants, removes its group and its render hook, disposes the temporary geometries it merged, and sets `WORLD.cityV2State = 'failed'` (§7.1).

## 6. Measurements and budgets (gate on minus gate off, same pose, same preset)

### 6.1 Poses (rule, not a table)
Poses are derived per profile by `poses.js` (`t023Poses`) from the parcels and the scene, so they are valid in every profile and stay valid if parcels move:
- For each type, parcels of that type (infill only if h ≥ 15 m) in (x, z) order; for each face (nearest-road face first, then +x, −x, +z, −z); camera at the first point 10–60 m out from the face (2 m steps) that is on a road surface (`roadNear(...).d ≤ 0`) and outside every parcel (1 m margin), shifted along the face by +s, −s, 0 (s = 10 m infill, 22 m main), at y = 1.7 m; look-at = parcel centre at height min(0.4 h, 7 m) infill, min(0.7 h, 45 m) main.
- Valid when the first parcel box on the sight line is the target, no camera blocker is hit before it, and no drawn object (trees, pillars, props; T-023's own group excluded; hits inside parcel footprints ignored) is hit before it.
- Aerial: (260, 180, −40) → (−120, 0, −120).
- Measured: all 10 types + aerial found in both DESKTOP_HIGH and the lite profile. The pose lists of a run are written into the test report.

### 6.2 Capture determinism (`cap.js`)
`STATE.pauseRender = true`; time of day 16.5 h for street poses, 15.5 h for aerial (`applySkyParams(skyAtHour(h), true)`; v1.1's "16.5" was this hour, not a height); FOV 62°, canvas 1024×768; sun target = look-at, sun at target + (120, 160, 90); LOD settled with 30 `updateLod(true)` calls at the pose; `renderer.info` reset, frame rendered twice, the second counted (all passes: main, shadow, SSAO, bloom, reflection). Film grain (`uGrain`) set to 0 for image comparisons (calls and triangles do not depend on it); `Math.random` replaced before any page script by a seeded generator (fixed seed, `page.add_init_script`) for gate off and gate on alike; no traffic step between gate off and on (same page, `show(false|true)`), PolyHaven pass finished where the preset loads it. The test asserts that the gate-off page made no request under `js/city/`.
- **Serving**: the test serves the repo through Playwright route interception from memory; variants (stripped block, mutations, forced failures) are built in memory and served the same way. No test writes to or modifies a file in the repo.

### 6.3 Results (prototype, headless Chrome; DESKTOP via spoofed GPU) and budgets

| Check | DESKTOP_HIGH budget [measured] | lite budget [measured] |
|---|---|---|
| Street poses, draw calls | ≤ +60 each [−27…+18] | ≤ +30 each [−39…+12] |
| Street poses, triangles | ≤ +350k each [−900k…+175k] | ≤ 0 each [−349k…−58k] |
| Aerial, draw calls / triangles | ≤ 0 / ≤ 0 [−20 / −849k] | ≤ 0 / ≤ 0 [−39 / −261k] |
| Sea reflection pass (aerial + 2 shore poses), calls / triangles | ≤ 0 / ≤ +20k [−14…−10 / −1.7k…−1.2k] | ≤ 0 / ≤ +20k [−12…−10 / +8.5k…+8.7k] |
| Install time incl. hiding (median of 3 loads) | ≤ 400 ms [108 this run; 108–272 across runs] | ≤ 250 ms [68] |
| T-023 buffers (own geometry + instances + remnant index/instance arrays), max over the walk route | ≤ 24 MiB [13.6] | ≤ 12 MiB [6.4] |
| New textures incl. mipmaps | ≤ 22 MiB | ≤ 6 MiB |
| Single LOD update (69 stops × 30) | max ≤ 25 ms, p95 ≤ 4 ms [3, 0.9] | same [1, 0.2] |

- v1.4 figures: with the wider margin the old PolyHaven facade objects around main buildings are hidden too, so triangles fall sharply (they were most of the old city's triangles). v1.2/v1.3 figures in those specs were taken with old parts still drawn.
- Install time varies between runs of the same build in headless Chrome under load (108–272 ms desktop across this session); hence the margin and the median of 3 loads.
- Reflection pass = calls/triangles with the ocean visible minus with it hidden, gate on minus gate off. Facades are in the reflection (they replace the old bodies, which were there too); details are not.
- The old geometry stays allocated (hidden, not freed): it is part of the base, unchanged by T-023. Remnants share its vertex buffers.
- Walk route: x ∈ {−420, −120, 110}, z = −660…660 step 60, y = 2.
- Real device (Martin's phone, PHONE_MED, same spot gate off vs on, `?fps=1`): average FPS drop ≤ 10 %, worst 1 s ≥ 45; a waiver by Martin is recorded in DECISIONS.

### 6.4 Camera blockers (measured)
Base and gate on: 16 blockers in both profiles; the uuid / vertex-count / matrix / instance-matrix-version list is identical between `show(false)` and `show(true)`; 2000 seeded rays (12 m, the camera's range) give identical first-hit distances, both with the game's layer-0 raycaster (desktop 153 hits, lite 94) and with all layers enabled (264 / 267 hits, which includes the instanced infill blockers): 0 differences in every case. Found in passing (base game, not changed by T-023): the 2 infill blockers are instanced meshes on `DETAIL_LAYER`, and the camera raycaster tests layer 0 only, so the camera never collides with infill buildings today. Out of scope; proposed as a separate fix.

## 7. Integration (production)
1. **One block `T023-CITY-INSTALL`** in `index.html`, directly after `// === T022-SITE-A-V2 END ===` (so after `batchStaticMeshes()`, `buildShowcaseSiteA()` and T-022):
   ```js
   // === T023-CITY-INSTALL BEGIN ===
   if (new URLSearchParams(location.search).get('city') === '1') {
       WORLD.cityV2State = 'loading';
       (async () => {
           try {
               const { installCity } = await import('./js/city/index.js');
               WORLD.cityV2 = await installCity({ WORLD, scene, camera, renderer, ROAD_NET, STATE, PROFILE, DETAIL_LAYER, sunLight, cityDistrict, showcaseFacadeAnisotropy, siteA: WORLD.showcaseSiteA });
               WORLD.cityV2State = 'ready';
           } catch (error) {
               WORLD.cityV2State = error && error.t023Refused ? 'refused' : 'failed';
               console.warn('[T-023] city upgrade unavailable', error);
           }
       })();
   }
   // === T023-CITY-INSTALL END ===
   ```
   `WORLD.cityV2State` is `'loading' | 'ready' | 'failed' | 'refused'` (refused = no WebGL2/highp, §5.2); `installCity` is async (it may wait for Site A, §7.3) and resolves to the handle; `WORLD.cityV2` is that handle, never a Promise (`parcels`, `updateLod(force)`, `show(on)`, `hideOld()`, `stats()`), reachable by tests through the existing `window.__VH.WORLD` without touching `window.__VH`. A later failure inside the module also sets `'failed'`. No other edit to `index.html`. Every name passed is in scope at that point in the module script (checked on main: `cityDistrict` at module level ~4395, `showcaseFacadeAnisotropy` ~2520, the T022 block passes the same kind of names).
2. **Per-frame work** chains `scene.onBeforeRender`: the previous handler is called first, then T-023 runs only when the camera argument is the main `camera` (so the mirror camera and post passes do not trigger it): night lighting, LOD at most every 250 ms, re-hide check every 2 s. The first main render after `window.__phDone` becomes true also re-runs the scan (§5.7). No own `requestAnimationFrame`, no edit to `animate`, `WE03A2-DIAG` or `window.__VH`. Removal on failure restores the previous handler. (The prototype does exactly this.)
3. **Site A**: with `house=1`, parcels overlapping the Site A v2 footprint are excluded and nothing of Site A is hidden. If T-022 is still loading, T-023 waits for `siteA.v2State` to leave `'loading'` (max 10 s) before hiding.
4. **WE-03 locks** (Claude, in the registration PR, like D-274): the outside-strip lists of the 10 WE-03 locks (`we03_a2`, `b`, `c1`, `c2`, `c2b`, `c3`, `c4`, `d`, `e1`, `e2`) add the exact name `T023-CITY-INSTALL` (one block, at most one occurrence, same as `T022-SITE-A-V2`). No wildcard.
5. **Offline**: `js/city/*.js` are added to `sw.js` PRECACHE by Claude in the release PR (like `site-a-v2.js`); the module has no other network request (textures are canvas-generated).
6. Allowed files for the implementer: `index.html` (only the block above), new `js/city/*.js`, new `tools/test/t023_city_check.py`. Not allowed: `sw.js`, docs, workflows, existing tests.
7. **One PR** is enough: one 13-line block, an isolated module, and a test; nothing in world generation changes.
8. **Coexistence**: T-022 and any other `scene.onBeforeRender` user keep working because T-023 always calls the previous handler first; the test installs a counting handler before T-023 and asserts it still runs once per main render.

## 8. Tests (`tools/test/t023_city_check.py`, Playwright, `--base`, presets DESKTOP_HIGH (spoofed GPU) / TABLET_MED / PHONE_LOW)
1. **Strip and gate off** (variants built in memory, §6.2): removing the `T023-CITY-INSTALL` block gives the base file byte for byte; with no query the page makes no request under `js/city/` and renders the same calls and triangles as base at every pose of §6.1 (poses computed on the base page).
2. **Counts and districts**: exactly the §4 table per profile; districts as §2 (block arrays equal the source); two loads give identical type and facing per parcel; facing equals the §4 rule for every parcel.
3. **Invariants**: hashes of colliders/bodies, `WORLD.roofs`, `WORLD.buildings` equal gate on vs off; `WORLD.cameraBlockers` identical (length, order of object ids, vertex count, position hash, `matrixWorld`) between a gate-off load and a gate-on load (ids compared by creation order); 2000 seeded rays from the city area cast like the game's camera (layer-0 raycaster, `far` 12 m) give the same first-hit distances (±0.01 m), and the same with all layers enabled; each ray set must have ≥ 50 hits (so an empty blocker list cannot pass); static physics bodies (count, shapes, positions) equal; `vh_save` unchanged after 10 s and after a load with a fixture save.
4. **Leftovers**: with gate on, no drawn triangle or instance (visible chain, layer enabled by the main camera, non-zero instance) is old by the §5.7 rule (with its margins), at install, right after `__phDone` (where the preset loads it; after `WORLD.cityV2.hideOld()` and also after one render without it, to prove the hook), and 10 s later; with gate off the same check must find old geometry (> 10 000 triangles, so the check itself is live). The 4 billboards (board meshes by `WORLD.billboardMats`) must be visible. No original mesh has a changed index, attribute version or instance matrix (hash before/after).
5. **Budgets**: §6.3 table, every preset, poses from §6.1, capture rules from §6.2.
6. **Layers**: every T-023 detail mesh is on `DETAIL_LAYER` only; facades on layer 0; the shadow proxy on a layer the main camera does not enable; the reflection-pass row of §6.3.
7. **Night**: render pose B5 at `STATE.night = 1` and `0`, time of day fixed (night 23.0 h, day 13.0 h), bloom and grain off for this check; at night ≥ 15 % of window cells in view lit and ≥ 30 % dark; by day ≤ 5 % above the night threshold. Window cells are located from the facade's own cell grid (projected), only cells whose centre is on a T-023 facade in the depth buffer are sampled (no lamp posts, signs, sun glare or reflections); thresholds fixed in the test.
8. **Ground floor**: every infill instance's `iStretch.x` equals its type's ground height (B1 4.4, B2 4.6, B3 0, B4 4.0, B5 4.2) exactly, and the facade's first floor line is at that height.
9. **Site A**: with `house=1&city=1`, Site A v2 parcels are untouched and T-022's own test passes.
10. **Precision**: (a) a check in the Playwright page (Chromium has `Math.f16round`; the test fails loudly if it is missing instead of skipping) replays the §5.2 key formulas over all kinds, seeds, cells (0–40 × 0–11) and instance ids (0–30) and asserts every intermediate is exact; (b) the shader compiles and renders poses B3, B4 and B5 with `precision mediump float` forced in the fragment stage, image diff to highp ≤ 2 % of pixels (tolerance 8/255) — this catches compile and logic errors; desktop GPUs run mediump at fp32, which is why (a) exists; (c) with `capabilities.precision` forced to `'mediump'`, install refuses and the page equals gate off.
11. **Failure fallback**: (a) module route aborted; (b) `installCity` forced to throw after building its group: in both, calls and triangles equal gate off, no mesh stays hidden, `scene.onBeforeRender` is the original.
12. **Mutations the test must reject** (each applied only in memory / through route interception): one type missing; a type count off by one; a district taken from `cityDistrict(r.x, r.z)`; the 1.9 m main margin cut back to 0.3 m; no re-scan after `__phDone`; a Promise stored in `WORLD.cityV2`; an old mesh left visible; an old triangle left in a remnant; an original mesh edited; a billboard hidden; roof equipment or a sign above roof + 1.2 m on a billboard parcel; a budget exceeded; a collider or camera blocker changed; the gate check removed; the proxy on layer 0; a detail mesh off `DETAIL_LAYER`; the previous `onBeforeRender` not called.
13. **Syntax and state**: `node --check js/city/*.js`; `WORLD.cityV2State` reaches `'ready'` (or `'refused'` / `'failed'` in 8.10c / 8.11) within 10 s.
All existing tests still pass: the WE-03 locks (`we03_a2`, `b`, `c1`, `c2`, `c2b`, `c3`, `c4`, `d`, `e1`, `e2`; C3/C4 live replay locally), `we03_frozen_sections_check.mjs`, the `AGENTS.md` required checks, and the T-022 test.

## 9. Fixed in the prototype (must stay fixed)
v1.0/v1.1 items (leftovers, canopy, facing, ground floor, instanced detail, layers, lite atlas). v1.4: 1.9 m margin around main buildings for non-instanced triangles; immediate re-scan after the PolyHaven pass; `hideOld` on the handle. v1.3: per-triangle / per-instance hiding with remnants, originals never edited, non-blockers hidden by layer; districts from the game's data; billboard boxes kept exactly; roof cut by top height incl. signs. v1.2: install after the base build with blockers untouched; `kind` split into a 2-component attribute with rounding; shelf key; brick tiling; WebGL2/highp check; billboards kept and no roof equipment on their parcels; A2 canopy shortened to 3 m deep; chained `onBeforeRender` instead of an own loop; pose rule; two shop names replaced.

## 10. Reference
`specs/T-023-reference/`: `city.js`, `assign.js`, `poses.js`, `measure.js`, `cap.js`; `sheet_v14_desktop.jpg` and `sheet_v14_lite.jpg` (the §6.1 street poses), `sheet_v14_billboards.jpg` (three of the four billboard roofs; the fourth pose is inside a taller neighbour). The v1.2/v1.3 sheets are kept for comparison.

## 11. Done
All §8 tests pass in CI and locally; independent review ACCEPT; Martin approves the release; released behind `?city=1`. Default-on is T-023B.

## 12. Rollback
Revert the T-023 squash commit; gate off equals the base.

## 13. Known limits (accepted)
Visual only, no collider change: details stick out of the footprint by at most 3.2 m (A2 porte-cochère canopy at 5.7 m height), 2.4 m (B2 entrance canopy at 4.4 m), 2.0 m (B4/B5 front steps, below 1 m), 1.8 m (A3 balconies); everything else ≤ 1.3 m (measured on all 150 main and 40 infill per type). Day-time windows show a dim room and sky reflection. Old geometry stays allocated while hidden. Suburbs and WE-02 districts are out of scope.

## 14. Conditions of the Antigravity G0 review of v1.3 (APPROVE WITH CONDITIONS)
| Condition | Done in v1.4 |
|---|---|
| 1. Hide margin +1.9 m for non-instanced triangles of main buildings (cornice, door, awning left visible), 0.3 m for infill and instanced | Confirmed and done (§5.7). Verified: the ring contained only old-building parts (≈ 1.0 M triangles on desktop, mostly PolyHaven facade objects), nothing else; with 1.9 m: 0 leftovers in both profiles, blockers identical, 0 ray differences (153/264 desktop, 94/267 lite), billboards visible, §4 counts exact. Budgets re-measured (§6.3), mutation added (§8.12). |
| 2. Await `installCity` so `WORLD.cityV2` never holds a Promise when it waits for T-022 | Done: async block with `await` (§7.1); mutation added. |
| 3. Re-scan immediately when `__phDone` first turns true; expose `hideOld()` | Done (§5.7, §7.2, §8.4); the prototype does both. |
| 4. In-memory serving and fixed random seed; mutations only in memory / route interception; add `we03_frozen_sections_check.mjs` | Done (§6.2, §8.1, §8.12, §8 last line). The 3 non-blocking notes for the implementer stay in Antigravity's report and are passed on with the handoff. |
