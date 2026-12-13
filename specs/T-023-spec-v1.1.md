# T-023 — City buildings v2 (whole city district): spec v1.1

Date 2026-12-13. Designer: Claude. Status: for G0 re-review (Antigravity). Not registered, not authorized. Risk: **HIGH**.
v1.0 is kept unchanged as history. v1.1 answers the Antigravity G0 review of v1.0 (verdict REVISE); see §14 for the item-by-item answer.
Reference: `specs/T-023-reference/` (`city.js`, `assign.js`, `measure.js`, screenshots). The reference is an art-lab prototype: it shows the method and the measured numbers in §6, but it attaches to the game from outside (it hides old meshes after the fact). §5.6 and §7 define the production integration, which differs.

## 1. Goal
Replace the look of every city-district building with ten building types at the T-022 Site A quality bar, each with its own use and character. Suburbs, the hill and every non-visual system stay as they are. New residential types (for example the WE-02 R01–R10 ideas) must be addable as new generators without touching the core (§5.8).

## 2. Scope and invariants
- **T-023 parcels**: every building created by the main-building loop (`blockSpecs`, `index.html` ~6290–6466) and by `buildCityInfill` (~4895–5170), i.e. `cityDistrict()` ∈ {OLD, HOTEL, CBD, MID}. With `house=1`, parcels overlapping the Site A v2 footprint are excluded (T-022 keeps them).
- Counts depend on the profile (verified with `collision_harness.mjs`):

| Profile | Main | Infill | Total |
|---|---|---|---|
| DESKTOP_HIGH | 150 (OLD 87, MID 18, CBD 27, HOTEL 18) | 554 | 704 |
| TABLET_MED, PHONE_LOW | 64 (OLD 30, MID 12, CBD 10, HOTEL 12) | 776 | 840 |

- Unchanged in every profile, gate on or off: colliders and physics bodies, `WORLD.roofs`, `WORLD.buildings`, `WORLD.cameraBlockers` (same objects, same geometry), roads, traffic, pedestrians, missions, minimap, streaming, `vh_save`, suburbs, Site A v2.
- Gate: only with `?city=1`. Without it the page must equal the base (§8.1).

## 3. Building types
Unchanged from v1.0 §3 (A1 CBD glass tower, A2 resort hotel, A3 Art Deco tower, A4 office over parking, A5 old-town shophouse, B1 corner shop/diner, B2 small office/clinic, B3 parking garage, B4 pastel apartment row, B5 brick apartment/loft), with the same required features. Additionally: on the 4 parcels that carry the game's rooftop billboards (`buildCityDetails`, the 4 tallest non-penthouse roofs), T-023 adds no roof equipment, crown or antenna; the billboards stay.

## 4. Assignment (deterministic)
Rules unchanged from v1.0 §4 (prototype `assign.js`, the `Math.imul` hash). Expected counts per profile (exact; the parcel lists are deterministic):

| Profile | A1 | A2 | A3 | A4 | A5 | B1 | B2 | B3 | B4 | B5 |
|---|---|---|---|---|---|---|---|---|---|---|
| DESKTOP_HIGH | 27 | 18 | 12 | 6 | 87 | 102 | 150 | 45 | 175 | 82 |
| TABLET_MED, PHONE_LOW | 10 | 12 | 6 | 6 | 30 | 160 | 205 | 42 | 201 | 168 |

District shares follow from these counts; the test asserts the exact counts and only reports shares.
- Facing: nearest real road from `ROAD_NET` (avenues, cross streets, ribbon polylines), snapped to 90°.

## 5. Rendering method
1. **Painted facades.** One quad per wall, drawn by a `MeshStandardMaterial` extended with `onBeforeCompile`: windows, frames, brick, curtain wall, shopfronts, parking openings per cell, interior mapping, night lighting from `STATE.night`; receives sun and shadows; brick fades with `fwidth`.
   **Mobile precision rules** (fixes v1.0 review): no `sin`-based hash; per-cell randomness comes from a 64×64 noise texture (nearest filter, no mipmaps) indexed by whole-number keys kept below 2048 (exact in fp16); the cell key uses only per-quad and per-instance values, never world position (no window split across a world grid line); the view vector is computed camera-relative in the vertex shader. The shader must be correct with `precision mediump float` in the fragment stage (§8.11).
2. **Distance detail.** Facades always draw. Detail only for the nearest buildings: infill within 230 m desktop / 130 m lite; main buildings within 340 m / 200 m and only the nearest 24 (desktop) / 12 (lite).
3. **Instancing.**
   - Infill: grouped by (type, floor count, variant 0/1). The ground floor keeps its real height (B1 4.4, B2 4.6, B3 0, B4 4.0, B5 4.2 m); only the part above is stretched to the exact height (instance attribute for detail, CPU stretch for facades).
   - Main buildings: every detail box (sills, balcony slabs and bars, awning stripes, bands, fins, roof units) is an instance record computed once at load; two shared `InstancedMesh` (wall cell, glow cell) are re-packed with the boxes of the live buildings. The few non-box details (signs, tanks, rails, awning fronts) are built on demand, at most 1 building per LOD update, kept in an LRU cache of 32 (desktop) / 16 (lite).
4. **Few materials.** All facades merged (one mesh for main buildings, one for infill). Walls, signs and glow share one atlas: 2048×1024 ×2 on desktop, 1024×512 ×2 on lite, plus the 64×64 noise texture.
5. **Layers and shadows.** All detail meshes (instanced boxes, on-demand parts, infill detail) are on `DETAIL_LAYER` (main camera, sun shadow camera; not the sea reflection). Detail meshes do not cast shadows. Desktop only: one instanced box per parcel as shadow caster on a dedicated layer seen only by `sunLight.shadow.camera` (not by the main camera, so it never reaches `SSAOPass` or any depth/normal pass), colour and depth write off.
6. **Old visuals.** See §7: old visual geometry inside a T-023 parcel is never drawn. Body meshes that are camera blockers are still created, stay in `WORLD.cameraBlockers`, and get `visible = false` at creation (0 draw calls; `batchStaticMeshes` skips invisible meshes, so they stay separate). Everything else that only draws (window instances, night windows, PolyHaven modular facade faces, rooftop units, penthouse and crown visuals) is not created for T-023 parcels. The 4 rooftop billboards stay.
7. **Profiles.** lite = every non-DESKTOP profile. Test override `?citylite=1|0`.
8. **Extensibility.** Types are a registry `{code → generator(kit, w, d, h, seed)}`; generators use only kit helpers; adding a type touches no instancing, LOD or shader code.
9. **Failure.** If the city module fails to load, the gate turns off before world generation and the base city is built (§7.1).

## 6. Budgets (gate on minus gate off, same pose, same preset)
Poses (camera position → look-at, 16.5 m eye-level poses at 1.7 m, aerial at 180 m):

| Pose | Position | Look at |
|---|---|---|
| A1 | (−158, 1.7, −254) | (−180, 22, −204) |
| A2 | (96, 1.7, −442) | (165, 16.8, −420) |
| A3 | (−308, 1.7, −374) | (−330, 22, −321) |
| A4 | (−134, 1.7, 638) | (−60, 22, 660) |
| A5 | (−459, 1.7, −734) | (−481, 6.6, −681) |
| B1 | (−604, 1.7, −654) | (−568, 7, −644) |
| B2 | (−116, 1.7, −322) | (−148, 6.4, −332) |
| B3 | (−424, 1.7, −291) | (−397, 7, −281) |
| B4 | (−604, 1.7, −310) | (−546, 7, −300) |
| B5 | (−416, 1.7, −665) | (−451, 7, −675) |
| aerial | (260, 180, −40) | (−120, 0, −120) |

Counting: `renderer.info.render` summed over every pass of one frame (main, shadow, SSAO, bloom, reflection), after LOD has settled (30 LOD updates at the pose). Measured prototype values in brackets (headless Chrome; DESKTOP via spoofed GPU).

| Check | DESKTOP_HIGH | TABLET_MED / PHONE_LOW |
|---|---|---|
| Street poses, draw calls | ≤ +70 each [−14…+52] | ≤ +25 each [−20…+15] |
| Street poses, triangles | ≤ +450k each [−5k…+374k] | ≤ 0 each [−152k…−59k] |
| Aerial, draw calls / triangles | ≤ 0 / ≤ 0 [−12 / −117k] | ≤ 0 / ≤ 0 [−38 / −127k] |
| City system build time at load | ≤ 300 ms [105] | ≤ 200 ms [67] |
| T-023 geometry + instance buffers (max over the walk route) | ≤ 24 MiB [10.0] | ≤ 12 MiB [5.1] |
| New textures (incl. mipmaps) | ≤ 22 MiB | ≤ 6 MiB |
| Single LOD update (walk route, 69 stops × 30 updates) | max ≤ 25 ms, p95 ≤ 4 ms [max 18, p95 2.3] | same [max 1, p95 0.2] |

Walk route: x ∈ {−420, −120, 110}, z = −660…660 step 60, y = 2. Real device (Martin's phone, PHONE_MED, same spot gate off vs on, `?fps=1`): average FPS drop ≤ 10 %, worst 1 s ≥ 45; a waiver by Martin is recorded in DECISIONS.

## 7. Integration (production)
1. **`T023-CITY-GATE` block** in `index.html` directly before `buildRealisticWorld();`: if `?city=1`, `await import('./js/city/index.js')` (top-level await in the existing module script) and set `globalThis.__T023 = { skip(x, z, w, d) }` (true for city-district parcels, false for Site A v2 parcels when `house=1`). On import failure: warn once, leave `__T023` undefined, build the base city.
2. **Guard blocks `T023-G1` … `T023-Gn`** (n ≤ 10, each one line plus its BEGIN/END markers) at every builder that creates old visual geometry inside a city parcel. Each guard reads only `globalThis.__T023?.skip(...)`, so `collision_harness.mjs` and every VM-extracted section run unchanged with `__T023` undefined. The PR lists every guard and what it skips.
3. **`T023-CITY-INSTALL` block** after `T022-SITE-A-V2 END`: calls `installCity({ WORLD, scene, camera, ROAD_NET, STATE, PROFILE, DETAIL_LAYER, sunLight, cityDistrict })`. The module drives its own updates (`requestAnimationFrame`, LOD at most every 250 ms); no edit to `animate`, `WE03A2-DIAG` or `window.__VH` (read access to `window.__VH` from the module is allowed).
4. **WE-03 lock maintenance** (Claude, in the registration PR, like D-274): the outside-strip lists of the 10 WE-03 locks (`we03_a2`, `b`, `c1`, `c2`, `c2b`, `c3`, `c4`, `d`, `e1`, `e2`) strip any block whose name starts with `T023-`. No other lock change.
5. Allowed files: `index.html` (only the blocks above), new `js/city/*.js`, new `tools/test/t023_city_check.py`. Not allowed: `sw.js`, docs, workflows, existing tests (Claude does PRECACHE, CI and lock maintenance).

## 8. Tests (`tools/test/t023_city_check.py`, Playwright, `--base`, presets DESKTOP_HIGH (spoofed GPU) / TABLET_MED / PHONE_LOW)
1. **Strip**: removing all `T023-*` blocks from `index.html` gives the base file byte for byte; with no query the gate-off page renders the same calls and triangles as base at the 11 poses.
2. **Counts**: per profile exactly the §4 table; two loads give identical type and facing per parcel.
3. **Invariants**: hashes of colliders/bodies, `WORLD.roofs`, `WORLD.buildings`, and `WORLD.cameraBlockers` (object count, geometry position hash, matrices) equal gate on vs off; camera collision raycast from 20 fixed points gives the same hits; `vh_save` unchanged after 10 s and after a load with a fixture save.
4. **Leftovers**: with gate on, no drawn (visible, layer-enabled, non-zero instance) old geometry has vertices inside any T-023 parcel (1 m < y < 400 m), at load, after the PolyHaven facade pass (`__phDone`, where the preset loads it; PHONE_LOW does not), and 10 s later; the 4 billboards are the only allowed exception.
5. **Budgets**: §6 table, every preset.
6. **Layers**: every T-023 detail mesh is on `DETAIL_LAYER` only; the shadow proxy is on a layer the main camera does not enable; no T-023 object renders in the sea reflection pass (reflection-pass call count equal gate on vs off).
7. **Night**: render pose B5 at `STATE.night = 1` and `0`; at night ≥ 15 % of window cells in view are lit (luminance above a threshold) and ≥ 30 % dark; by day the lit/dark split is absent (≤ 5 % of window cells above the night threshold). Thresholds fixed in the test.
8. **Facing**: every infill front points within 45° of its nearest road.
9. **Ground floor**: within each infill group the ground-floor top differs ≤ 0.05 m between instances.
10. **Site A**: with `house=1&city=1`, Site A v2 parcels are untouched by T-023 and T-022's own test still passes.
11. **Mobile shader**: the facade shader compiles and renders pose B4 with `precision mediump float` forced in the fragment stage; the image differs from the highp image by ≤ 2 % of pixels (tolerance 8/255).
12. **Failure fallback**: with `js/city/index.js` blocked (route abort), `?city=1` builds the base city (calls and triangles equal gate off).
13. **Mutations the test must reject**: one type missing; a type count off by one; an old mesh left visible; a budget exceeded; a collider or camera blocker changed; the gate check removed (city on without `?city=1`); the proxy on layer 0; a detail mesh off `DETAIL_LAYER`.
All existing tests still pass (WE-03 C3/C4 locally, T-022).

## 9. Fixed in the prototype before this spec (must stay fixed)
Leftover old geometry; hotel canopy (≤ 9 m, white with accent); facing from real roads; fixed ground floor; v1.1: mediump-safe hash, camera-relative view vector, shadow proxy layer, detail layer, half-size lite atlas, instanced main-building detail (desktop buffers 122 → 10 MiB, build 2.2 s → 0.1 s).

## 10. Reference
`specs/T-023-reference/city.js` (`installCity`), `assign.js`, `measure.js` (the §6 measurement), `sheet_types_v3.jpg` (lite street views), `sheet_types_desktop.jpg` (desktop street views at the §6 poses).

## 11. Done
All §8 tests pass in CI and locally; independent review ACCEPT; Martin approves the release; released behind `?city=1`. Default-on is T-023B.

## 12. Rollback
Revert the T-023 squash commit; the gate-off path equals the base.

## 13. Known limits (accepted)
Awnings and balconies stick out of colliders by up to 1.5 m (visual only). Day-time window glass shows a dim room and sky reflection (not lit). Suburbs and WE-02 districts are out of scope.

## 14. Answer to the Antigravity G0 review of v1.0 (REVISE)
| Finding | Answer in v1.1 |
|---|---|
| DESKTOP has 150 + 554 = 704 buildings, buffers 128 MB > 80 MB, wrong shares | Confirmed (Claude measured 122 MiB, build 2.2 s). Counts per profile (§2, §4); main-building detail instanced and streamed (§5.3); budgets per profile from new measurements (§6). |
| WE-03 locks, inline branches vs strip check, tick hook in frozen `animate`/`WE03A2-DIAG`, VM boundaries | Named blocks only, lock maintenance listed (§7.4), strip check covers all `T023-*` blocks (§8.1), own rAF instead of a tick hook (§7.3), guards read only `globalThis.__T023` (§7.2). |
| Skipping old meshes drops them from `WORLD.cameraBlockers`; `buildCityDetails` billboards and derived meshes | Blockers kept and hidden (§5.6); billboards kept, no roof equipment on their parcels (§3); leftovers checked after `__phDone` too (§8.4). |
| Shader flicker, fp16 overflow, `floor(fPos.xz)` window split; proxy on layer 0 pollutes SSAO; details in sea reflection; 2 × 2048×1024 on phone | Noise-texture hash, no world position in keys, camera-relative view (§5.1, §8.11); proxy on a shadow-only layer, details on `DETAIL_LAYER` (§5.5, §8.6); lite atlas 1024×512 (§5.4). |
| Poses, presets, pass counting, `vh_save` fixture, failure fallback, gate mutation, day-glow contradiction | §6 pose table and counting rule; §8.3 save fixture; §5.9/§8.12 fallback; §8.13 gate mutation; §8.7 night test rewritten. |
