# T-032 L1 S2e: enlarge World 2 (design v1.1, Claude, 2026-12-17; awaiting Martin's approval)

**Why:** Martin, after the S2c phone test: the island is too small. Measured today: land 5.6 km2, about 2.1 km (E-W) x 2.95 km (N-S). Doing it before L2 roads, L3 areas and L5 traffic keeps the cost low.

## 1. Target (measured on a prototype, not estimated)
| | now | proposed |
|---|---|---|
| land (heightAt >= 0) | 5.6 km2 | **19.9 km2 (3.6x)** |
| E-W x N-S | 2.1 x 3.0 km | **4.2 x 5.9 km** |
| north-south run at 25 m/s (assumed car speed) | about 2 min | about 4 min |
| on foot at 8.8 m/s | about 6 min | about 11 min |

New `LAND` polygon (only these vertices change; the 5 west-coast vertices and Mount Cresta are kept): `[-1450,-1000],[-1300,-1300],[-900,-1450],[-1000,-2050],[-500,-2450],[300,-2650],[1100,-2500],[1900,-2200],[2400,-1600],[2650,-800],[2550,100],[2650,900],[2400,1700],[2600,2400],[2200,3000],[1400,3250],[500,3150],[-300,2900],[-800,2300],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]`.

**Nothing existing moves.** Prototype check on the 8 m lattice: `baseHeightFn` differs by exactly **0.000 m** at all 87,073 points that are inside the old polygon or on the west coast, so S1 city, roads, Palma river, Cresta, sea cliffs and every S1/S2 test input stay valid. Only the old east, north and south coast strips (inside 160 m outside the old polygon) become inland: they must be re-coloured (beach -> land), which `surfaceAt` already does from height.

## 2. What the bigger world costs (measured)
- **Bake grid (v1.1):** x -1664..2820 (same west edge as today, so old nodes keep their index alignment), z -2820..3420, 4 m: **nx 1122 x nz 1561 = 1.75 M cells** (now 0.69 M). The grid stays **Float32 metres** (7.0 MB, +4.2 MB): no semantic change for clipmap, water, tests. Int16 is held back as a later fallback only if the PHONE_LOW heap budget (+6 MiB post-GC) is missed. The minimap land mask is drawn at 8 m/pixel (about 1.75 MB, less than today's 2.8 MB).
- **Bake time (v1.1):** now 0.32-0.39 s; same code on the bigger grid **0.89-0.92 s** on this machine (inside-test-first and block skipping save < 10 %). Decision: S2e-1 keeps the **one-shot synchronous bake** (simplest, no new states) with a re-based limit of **<= 2.6x the old bake measured in the same session (measured ratio 2.0-2.2x) and <= 1.5 s**; Martin reads `bakeMs` on the phone. Only if the phone shows > 3 s is a time-sliced bake done as a separate S2e-1b.
- **Constants:** `833`, `1664`, `416` in `terrain.js`, `clipmap.js`, `index.js` (minimap), `water_check.mjs` move to one exported `GRID = {x0:-1664, z0:-2820, step:4, nx:1122, nz:1561}` in `js/world2/grid.js`; a test fails if any other runtime file hard-codes them.
- **Rendering does not grow:** the clipmap is 4 rings around the camera, so the draw calls and triangles stay at 4 / 29,416; the sea, river and mist already follow the camera. Beyond 2 km the golden-hour fog hides the edge.
- **Everything else that is a constant** (`833`, `1664`, `416` in `terrain.js`, `clipmap.js`, `water_check.*`, `cresta_proto.mjs`, `hw2_check.py`) moves to one exported `GRID = {x0,z0,nx,nz,step}`; a test fails if any other file hard-codes it.

## 3. What the new land looks like (so it is not a flat 2.2 m plain)
The base height outside the S1 city mask is a 2.2 m plain, so S2e-2 adds data-driven relief **in the new area only** (3-5 hills of 20-60 m, a second river valley that flows to the east coast, one lagoon/bay on the east coast, a beach strip all round, a low ridge north), designed in my prototype like Cresta and ported by the implementer. Gates: slope <= 0.35 on 90 % of the new land (drivable), no cell above 80 m except the named hills, sea reachable from every district, `heightAt` still <= 0.5 us, accuracy gate unchanged.

## 4. Work split (one task = one implementer = one PR)
1. **S2e-1 (Claude-impl, a separate Claude conversation; Martin 2026-12-17 to save Codex quota): grid refactor (`GRID`) + new polygon + 8 m minimap mask + tests** (the 0.000 m "nothing moves" check, grid equals `heightFn`, draw calls unchanged, bake <= 1.2 s, heap +6 MiB, leak test B5). Prompt: `specs/T-032-L1S2e1-claude-impl-prompt.md`.
2. **S2e-2 (Claude prototype -> Codex port): relief of the new land** (section 3).
3. **S2e-3 (Gemini, Stage 3): water for the new coast and the second river** (reuses `water.js`).
Then S2d boundary (the world edge is now the new coast), then L2 roads over the whole island.

## 5. Risks
- Phone memory: +4.2 MB Float32 grid; measured on PHONE_LOW before release (budget +6 MiB), fallback Int16 (3.5 MB) or an 8 m grid outside the central area.
- The bake takes longer on a phone: Martin reads `bakeMs`; above 3 s a time-sliced bake follows as S2e-1b.
- Larger land, same 3 km road/traffic budget per area: L2/L5 prompts must say that districts are loaded by distance, not all at once.
