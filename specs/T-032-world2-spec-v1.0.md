# T-032 World 2 (`?world=2`) — interface contract and lane plan, spec v1.0 (S0 folded; awaits Antigravity G0 and Martin's approval)

Status: v1.0 = v0.1 + S0 results (`tools/world2_s0/S0-REPORT.md`, PR #404, merged). Martin chose **flag first, then promote** (D-297). No game code until G0 and Martin's approval. Layout source: `specs/WORLD-LAYOUT-v0.2.md` and the preview `tools/world_preview/`. S0 findings that changed this spec are in s9.

## 1. Goal
Build the v0.2 world (irregular coast, Mount Cresta, Palma River, city terrain, freeway network, connected varied streets, mixed land use, new suburbs, coast, summit) as a **separate world module** switched on by `?world=2`. With the flag off the game is byte-for-byte the current one (WE-03/WE-04 lock tests stay green). When every lane is accepted and Martin's phone tests pass, a separate decision promotes World 2 to default and removes the legacy world (WE-03/WE-04 migration approval).

## 2. Architecture
- **Code**: `js/world2/` ES modules: `index.js` (`installWorld2(hooks)`), `terrain.js`, `water.js`, `roads.js`, `graphs.js`, `parcels.js`, `places.js`, `boundary.js`. Loaded only when `?world=2` (same dynamic-import pattern as `js/city/`).
- **One source of truth**: geometry is computed from small, deterministic JS functions and data tables (no heightmap or collider files; no new binary files without a waiver). A **runtime-baked** Float32 height grid, computed once at install from the function, is allowed and required (s3.1). The same `terrain.js` / `roads.js` are imported by `tools/world2/` (checks, atlas, preview), so tools and game never disagree.
- **Determinism**: fixed seeds; the same build on every device profile (profiles change LOD and density only, never positions).

## 3. Interfaces (the contract)
### 3.1 Terrain (`terrain.js`)
- `heightFn(x, z)` is the pure, deterministic source of truth (may be slow: S0 measured 8.8-25.8 microseconds/call). At install it is sampled once into a **Float32 grid** (spacing <= 4 m on roads/city, <= 12 m elsewhere, tiled) and `heightAt(x, z)` = bilinear lookup of that grid (target <= 0.5 microsecond/call, no allocation); visual tiles, collider chunks and every placement tool read `heightAt`, so they never disagree. Baking time is a stop-rule metric (s8). `heightFn` must be **continuous across the land boundary** (S0 found 78-109 m jumps at the west coast edge in the preview function; the real function eases to the sea floor over >= 60 m).
- `normalAt(x, z)`, `surfaceAt(x, z)` -> `'grass'|'rock'|'sand'|'road'|'water'|...`.
- `tiles(profile)` -> terrain mesh tiles (size and resolution per profile).
- **Collider chunks (streamed)**: square chunks of about 180 m (CANNON.Trimesh, or CANNON.Heightfield if L1 S1 shows it works with RaycastVehicle and is not slower), built from `heightAt` for the area within about 450 m of the player/vehicle, with hysteresis, built under a per-frame time budget, removed when far. Never build the whole land at once (S0: 9 tiles / 145,800 triangles; a pure-JS check built them in about 0.6 s desktop, one 450-triangle chunk in about 1 ms; the headless 5.9 s was host contention). Road beds are cut into the surface so error on drivable cells stays <= 0.15 m (S0 at an 8 m grid: p95 0.022 m, 0.39 % of road cells over 0.15 m; those cells are at coast edges and are removed by the continuity fix and by road-corridor refinement to 4 m).
- Roads are part of the terrain: road beds are cut/filled into `heightAt` (like today's `terrainRoads`), so wheels, NPCs and the visual mesh agree.
### 3.2 Water (`water.js`)
- `waterAt(x, z)` -> `{ level, kind: 'sea'|'river'|'pool' } | null`; river level follows the bed (`bed + 2`), sea level 0.
- Sea mesh, river ribbon mesh, waterfall. Swimming/drowning and vehicle-in-water use `waterAt`.
### 3.3 Roads (`roads.js`)
- `ROADS2 = [{ id, cls, pts: [[x, z], ...], half, deck?: [y, ...], oneway, speed, district }]`, `cls` in `freeway | ramp | avenue | street | lane | mountain | trail | bridge`.
- `deck` present = elevated or bridge (own surface height, piers, rails); otherwise the surface is `heightAt`.
- `JUNCTIONS = [{ id, x, z, roads: [ids], kind: 'cross'|'roundabout'|'interchange'|'merge' }]`.
- Hard rules (checked by tools): no unintended overlaps at equal height; ramps >= 12 m apart edge to edge; merges >= 120 m; vertical clearance >= 5.5 m where decks cross; grades: freeway <= 5 %, avenue <= 6 %, street <= 10 %, mountain <= 9 %; intersection box <= 2 %.
### 3.4 Graphs (`graphs.js`)
- Lane graph and sidewalk graph generated from `ROADS2`/`JUNCTIONS` in the T-026B JSON schema (`tools/world_atlas/` schema); every road segment in both graphs unless `cls` forbids (freeway: no sidewalk; trail: no lanes).
- Spawn zones `{ kind: 'ped'|'car'|'boat', poly, density }` (beach, pier, plazas, parks, shop streets).
### 3.5 Parcels (`parcels.js`)
- `PARCELS = [{ id, district, use, foot: [[x, z] x4], ry, h, floors, frontage: roadId, lead }]`, `use` in `res | mix | ret | off | hot | civ | ind | park`.
- Mixed-use rules of WORLD-LAYOUT s4 are enforced by a tool check (lead-use share, max 3 equal lead blocks in a row, park within 400 m, avenue frontage -> mix).
- Buildings are rendered by the T-025 kit / T-023 city renderers through an adapter; no new building system.
### 3.6 Places and boundary (`places.js`, `boundary.js`)
- Landmarks, lookouts, fast-travel/teleport points, mission anchors, player spawn, garage and save points.
- Boundary polygon, horizon ring, soft limits (cliff/forest/deep water + turn-back), "no reachable cell within 150 m of the old square corners".

## 4. Base hooks (Claude writes them, minimal, like T-031 H0)
H-W2 (one small PR after S0): (a) `terrainHeight` delegates to `world2.heightAt` when active; (b) one gate `WORLD2_ACTIVE` that skips the legacy world-build blocks S0 lists; (c) ground body and ocean handled per S0; (d) spawn/teleport/mission/minimap read World 2 places; (e) save carries `world: 2`; a World 2 save loaded with the flag off spawns at the default spawn. With the flag off, every hook is a no-op (lock tests prove it).

## 5. Lanes (one active code PR at a time unless Martin grants a parallel exception)
| Lane | Content | Implementer | Risk |
|---|---|---|---|
| S0 | feasibility spike + inventory (report only) | Codex | read-only |
| H-W2 | base hooks | Claude | HIGH, tiny |
| L1 | terrain, river, sea, waterfall, boundary, collider tiles | Codex | HIGH |
| L2 | freeways, interchanges, streets, bridges, decks, graphs, junctions | Codex | HIGH |
| L3a-L3f | content per area: CBD/midtown, old town, South Town + stadium, coast (beach, pier, marina, Ocean Drive, Heights), suburbs, mountain (summit, cable car, campground, Vista Hills) | Gemini (Stage 3) or Codex | MEDIUM, testable |
| L4 | lamps/light on World 2 roads (T-031 rules) | after T-031 | MEDIUM |
| L5 | traffic + pedestrians on the new graphs | Codex | HIGH |
Each lane: own spec, G0, Martin approval, its own acceptance checks.

## 6. Acceptance (every lane, plus its own)
Timings are judged on **GitHub CI** under D-283 and on Martin's phone; headless software rendering on shared hosts is not a budget (S0 lesson).
1. Flag off: WE-03 lock tests and `t023_city_check` unchanged; `syntax_check` PASS.
2. Flag on: drive test script covers every road class at its speed limit, every bridge and deck, every ramp: no fall-through, no wheel snag > 0.3 m, no stuck car.
3. Budgets: World 2 total <= legacy world on draw calls, triangles and memory per profile (S0 legacy city pose on DESKTOP_HIGH: 1236 calls / 6.36 M triangles; TABLET_MED 439 / 0.92 M; PHONE_LOW 366 / 0.69 M); install: height bake <= 1.5 s desktop and <= 3 s PHONE_LOW on CI; streaming never makes a frame > 33 ms; PHONE_MED >= 55 FPS on Martin's phone at the T-023 poses moved to World 2.
4. Martin's phone review sheet per lane (fixed poses + free drive).

## 7. Promotion
After L1-L5 and Martin's phone tests: a separate decision makes World 2 default, migrates saves, removes the legacy world blocks and re-baselines the lock tests (WE-03/WE-04 migration approval).

## 8. Stop rules (rebased with S0 data; each lane spec adds its own)
A lane stops and reports (numbers, what was tried) instead of continuing if, measured on GitHub CI or Martin's device:
1. the legacy world needs more than about 15 base gate sites (S0: 11 guarded regions + 2 terrain delegates, PASS);
2. collider chunk build > 4 ms p95 per chunk, or streaming makes any frame > 33 ms, after two tuning attempts;
3. the height bake takes > 1.5 s desktop or > 3 s PHONE_LOW on CI after two tuning attempts, or `heightAt` > 0.5 microsecond/call;
4. vertical error between collider and `heightAt` on drivable cells > 0.15 m at the chosen resolution;
5. physics step time rises > 25 % **in a paired test with the same bodies/cars** (S0's paired numbers compared different populations and are not used);
6. a budget in s6 fails after two tuning attempts.

## 9. S0 findings that shaped v1.0 (PR #404)
- Gate count PASS (11 + 2). Contact runs: no fall-through, no snags (10 % city street, 7 % mountain road, river deck; fixtures plus two Trimesh drives), max suspension compression 0.28 m.
- `terrainHeight` is called only a few times per second while driving; its build-time use (about 60-69 k calls at startup) is what the bake removes.
- S0's collider time, install time, FPS and physics-step figures came from headless software rendering on a shared two-CPU host: not usable as budgets. Real numbers come from L1 S1 on CI.
- Spawn, teleports, missions, minimap and saves inventory: `tools/world2_s0/inventory.md` (input to H-W2).

## 10. Lane L1 S1 (first code step, after approval)
Deliver `js/world2/terrain.js` + `tools/world2/` check: continuous `heightFn`; baked grid + `heightAt`; chunk streaming (Trimesh vs Heightfield decision with numbers); paired physics test; CI timings per profile; stop rules above. No roads, buildings or water in S1.
