# T-032 World 2 (`?world=2`) — interface contract and lane plan, spec v0.1 (DRAFT)

Status: DRAFT. Martin chose **flag first, then promote** (D-297). This draft fixes the contract every lane must follow; S0 (feasibility spike, `specs/T-032-S0-codex-prompt.md`) runs first and its numbers turn this draft into v1.0, which then goes to Antigravity G0 and Martin's approval before any game code. Layout source: `specs/WORLD-LAYOUT-v0.2.md` and the preview `tools/world_preview/` (its terrain/road/parcel code is the reference geometry).

## 1. Goal
Build the v0.2 world (irregular coast, Mount Cresta, Palma River, city terrain, freeway network, connected varied streets, mixed land use, new suburbs, coast, summit) as a **separate world module** switched on by `?world=2`. With the flag off the game is byte-for-byte the current one (WE-03/WE-04 lock tests stay green). When every lane is accepted and Martin's phone tests pass, a separate decision promotes World 2 to default and removes the legacy world (WE-03/WE-04 migration approval).

## 2. Architecture
- **Code**: `js/world2/` ES modules: `index.js` (`installWorld2(hooks)`), `terrain.js`, `water.js`, `roads.js`, `graphs.js`, `parcels.js`, `places.js`, `boundary.js`. Loaded only when `?world=2` (same dynamic-import pattern as `js/city/`).
- **One source of truth**: geometry is computed from small, deterministic JS functions and data tables (no baked binary heightmaps; no new binary files without a waiver). The same `terrain.js` / `roads.js` are imported by `tools/world2/` (checks, atlas, preview), so tools and game never disagree.
- **Determinism**: fixed seeds; the same build on every device profile (profiles change LOD and density only, never positions).

## 3. Interfaces (the contract)
### 3.1 Terrain (`terrain.js`)
- `heightAt(x, z)` pure, deterministic, no allocation; target <= 2 microseconds/call on desktop (S0 measures; it is called by vehicle physics and NPCs every frame).
- `normalAt(x, z)`, `surfaceAt(x, z)` -> `'grass'|'rock'|'sand'|'road'|'water'|...`.
- `tiles(profile)` -> terrain mesh tiles (size and resolution per profile) and **collider tiles** (CANNON.Trimesh) built from the same vertices. Collider resolution may be coarser than the visual only where S0 shows the error <= 0.15 m on drivable surfaces.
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
1. Flag off: WE-03 lock tests and `t023_city_check` unchanged; `syntax_check` PASS.
2. Flag on: drive test script covers every road class at its speed limit, every bridge and deck, every ramp: no fall-through, no wheel snag > 0.3 m, no stuck car.
3. Budgets (provisional, S0 replaces): World 2 total <= legacy world on draw calls and memory per profile; PHONE_MED >= 55 FPS at the T-023 poses moved to World 2; install <= 1.5 s desktop, <= 3 s PHONE_LOW.
4. Martin's phone review sheet per lane (fixed poses + free drive).

## 7. Promotion
After L1-L5 and Martin's phone tests: a separate decision makes World 2 default, migrates saves, removes the legacy world blocks and re-baselines the lock tests (WE-03/WE-04 migration approval).

## 8. Stop rules
S0 or any lane stops and reports instead of continuing if: the legacy world cannot be skipped behind one gate without editing more than about 15 base sites; collider build > 1 s desktop or > 3 s PHONE_LOW; `heightAt` > 5 microseconds/call; physics step time rises > 25 %; or a budget in s6 fails after two tuning attempts.
