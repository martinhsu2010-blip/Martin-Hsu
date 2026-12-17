# T-032 L1 S2e: enlarge World 2 (design v1.0, Claude, 2026-12-17; awaiting Martin's approval)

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
- **Bake grid:** needs x -1700..2820, z -2820..3420 at 4 m = 1131 x 1561 = **1.77 M cells** (now 0.69 M). Float32 = 7.1 MB; **Int16 in centimetres = 3.5 MB** (range -29.4..256 m fits; rounding error <= 0.005 m, below the 0.097 m collider accuracy gate). Proposal: Int16, and the bake budget "+4 MiB" is re-measured on the H-W2 post-GC heap.
- **Bake time:** now 0.32-0.39 s; the same code on the bigger grid takes **0.89-0.92 s** on this machine (limit is 1.0 s, phones are slower), and skipping open-sea blocks or testing the inside of the polygon first saves under 10 %. So the bake must **not** stay one synchronous call: S2e-1 makes it **time-sliced** (rows in chunks of <= 4 ms behind the existing loading state; `heightAt` falls back to the analytic `heightFn` until a row is baked), with gates: no slice > 8 ms, total <= 1.5 s on desktop, results bit-identical to the one-shot bake.
- **Rendering does not grow:** the clipmap is 4 rings around the camera, so the draw calls and triangles stay at 4 / 29,416; the sea, river and mist already follow the camera. Beyond 2 km the golden-hour fog hides the edge.
- **Everything else that is a constant** (`833`, `1664`, `416` in `terrain.js`, `clipmap.js`, `water_check.*`, `cresta_proto.mjs`, `hw2_check.py`) moves to one exported `GRID = {x0,z0,nx,nz,step}`; a test fails if any other file hard-codes it.

## 3. What the new land looks like (so it is not a flat 2.2 m plain)
The base height outside the S1 city mask is a 2.2 m plain, so S2e-2 adds data-driven relief **in the new area only** (3-5 hills of 20-60 m, a second river valley that flows to the east coast, one lagoon/bay on the east coast, a beach strip all round, a low ridge north), designed in my prototype like Cresta and ported by the implementer. Gates: slope <= 0.35 on 90 % of the new land (drivable), no cell above 80 m except the named hills, sea reachable from every district, `heightAt` still <= 0.5 us, accuracy gate unchanged.

## 4. Work split (one task = one implementer = one PR)
1. **S2e-1 (Codex): grid refactor + time-sliced Int16 bake + new polygon + shore recolour + tests** (the 0.000 m "nothing moves" check, bit-identical bake, slice budget, draw calls unchanged, old-index.html test D-320, leak test B5).
2. **S2e-2 (Claude prototype -> Codex port): relief of the new land** (section 3).
3. **S2e-3 (Gemini, Stage 3): water for the new coast and the second river** (reuses `water.js`).
Then S2d boundary (the world edge is now the new coast), then L2 roads over the whole island.

## 5. Risks
- Phone memory: +0.7 MB Int16 vs today's Float32 grid; measured on PHONE_LOW before release, otherwise 8 m grid outside the central 4 m area.
- The bake takes longer on a phone: time-slicing keeps frames alive; Martin times it on the phone.
- Larger land, same 3 km road/traffic budget per area: L2/L5 prompts must say that districts are loaded by distance, not all at once.
