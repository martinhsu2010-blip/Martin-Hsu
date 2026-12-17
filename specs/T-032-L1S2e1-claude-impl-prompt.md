# Claude-impl prompt — T-032 L1 S2e-1: enlarge the World 2 island (HIGH; start only after Martin's go)

**Your role: Claude-impl** (AGENTS.md "Claude implementer", D-081). You implement; you do not review, merge, release, or touch `sw.js`, docs, `specs/`, `.github/`. Do not read or continue any other Claude conversation. Use only the repo and this prompt.

What this is for: World 2's island is too small (5.6 km2). S2e-1 enlarges it to 19.9 km2 without moving anything that exists, so roads, districts and traffic can be built on the final size. Expected time: about 2-3 h you, 1.5 h Claude-review. Branch `claude-impl/T-032-S2e-1-expand` from the latest `main`; one PR (draft until all checks are green). Use the CI tool versions (Playwright 1.55.0) and wait for all GitHub CI jobs to be green before reporting; list each CI job result.

Spec: `specs/T-032-L1S2e-expand-v1.0.md` (v1.1) is binding; this prompt only adds test detail.

## Work
1. **`js/world2/grid.js` (new):** `export const GRID = {x0:-1664, z0:-2820, step:4, nx:1122, nz:1561}` plus helpers `gridIndex(x,z)`/`gridX(i)`/`gridZ(j)` as needed. Replace every hard-coded `833`, `1664`, `416`, `-1666` in `terrain.js` (`bakeTerrain` + `heightAt`, row-major `j*nx+i`, clamp as today), `clipmap.js` (`N`, `node`, ring `i0/j0`, normals' `N` stride, `meshHeightAt`), `index.js` (minimap mask) and `water.js` (if any) with `GRID`. The `grid` stays a **Float32Array in metres**; `bakeTerrain()` stays one synchronous call with the same return shape (`{grid, heightAt, support}`) plus `GRID`.
2. **`js/world2/base.js`:** replace only the `LAND` array with
   `[[-1450,-1000],[-1300,-1300],[-900,-1450],[-1000,-2050],[-500,-2450],[300,-2650],[1100,-2500],[1900,-2200],[2400,-1600],[2650,-800],[2550,100],[2650,900],[2400,1700],[2600,2400],[2200,3000],[1400,3250],[500,3150],[-300,2900],[-800,2300],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]]`.
   Do not change `terrain()`, `RIVER`, `valley`, `offshore` results, `cresta-data.js`. (You may reorder `offshore` to test inside first if the output is identical; optional.)
3. **Clipmap/sea/water follow the camera:** check that nothing assumes the old ±1664 extent (ring clamps, sea plane, mist, `waterAt`, river end x=-24.5). Heights outside the grid clamp to the edge value, which is the deep-sea value -29.4 on the north, south and east edges (a test checks it).
4. **Minimap mask (`landMask` in `index.js`):** draw the land at **8 m per pixel** from the grid (canvas about 561 x 781, not 1 px per cell) and keep `drawLand(g,x,z,scale)` and `extent` as they are; the map must show the whole island and still pan/zoom (`WMAP.scale` uses `W2.extent`).
5. **Shore:** the old east, north and south coast strips become inland; `surfaceAt` is height-based so no change is expected, but look at (400,0), (2500,0) and (0,3000) and report what you see.
6. `index.html` only inside `T032-WORLD2-INSTALL` and only if unavoidable (hw2 lock hash); a new file `grid.js` must be added to the service-worker replay list in `index.js` (like `water.js`); tell Claude in the PR body that `sw.js` PRECACHE/runtime list needs `grid.js` (you do not edit `sw.js`).

## Tests first (new file `tools/world2/expand_check.mjs` + `.py`; show them failing on the baseline SHA, then passing)
- **E1 nothing moves:** on the 8 m lattice x -1700..2800, z -2800..3400, with the OLD polygon (copy it into the test as a constant), `baseHeightFn` new vs old differs by **exactly 0** at every point that is inside the old polygon **or** has x < -1000 and -1000 < z < 1000. Expected count of such points: **87,073** (assert it).
- **E2 land area:** lattice 8 m, count `baseHeightFn >= 0`: **19.85-19.96 km2** (prototype: 19.9076).
- **E3 grid is exact:** every node on the border and a seeded 2 % sample of all nodes satisfy `grid == Math.fround(heightFn(x,z))` within 1e-6; border nodes on the N, S, E edges equal -29.4; in the old grid window the nodes that E1 calls unchanged are identical to a bake of the baseline code (hash both).
- **E4 no stray constants:** grep-style test: `833`, `1664`, `416` do not occur in `js/world2/*.js` outside `cresta-data.js`.
- **E5 water follows:** `waterAt` is `sea` for 5,000 seeded points with `heightAt < 0` in the new area and `none` for 5,000 with `heightAt >= 0`; the river/waterfall checks of `water_check` still pass.
- **E6 browser:** four profiles; camera at (2500,0), (0,3000), (-300,-2400): terrain 4 draw calls, sea present, no console errors; teleport the focus across 3 km of new land (route spans >= 3 km, crosses ring snaps) for the B5 leak test.
- **Budgets:** `bakeMs` median of 5 **<= 2.6x the baseline's median measured in the same session on the same machine** (Claude measured 2.0-2.2x; absolute 0.87-1.19 s on a busy machine, the old bake 0.32-0.46 s), and <= 1.5 s absolute; `heightAt` <= 0.5 us (unchanged method); draw calls/triangles per pose identical to the baseline (paired runs on PHONE_LOW and DESKTOP_HIGH; print both); `W2.updateMs` p95 <= 4 ms, max <= 8 ms; post-GC heap vs baseline on PHONE_LOW **<= +6 MiB**; textures unchanged.

## Existing tests
Do not relax any threshold. You may change only the grid constants/index mapping inside `water_check.mjs`, `clipmap_check.py`, `hw2_check.py`, `accuracy.mjs`, `mountain_check.mjs` (to read the grid through `GRID`), and you must list every such edit in the PR body. If a test's meaning changes because the polygon changed (e.g. the count of below-zero inland cells in `water_check` test 1), stop and report instead of editing the number.

## Checks before opening the PR (all must pass)
`python3 tools/test/syntax_check.py`; the AGENTS.md list; `node tools/world2/accuracy.mjs`; `node tools/world2/mountain_check.mjs`; `python3 tools/world2/hw2_check.py` for PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH; `python3 tools/world2/clipmap_check.py`; `node tools/world2/water_check.mjs` and `python3 tools/world2/water_check.py`; the new `expand_check`. Wire nothing into `.github/` (Claude does).

## Stop rules
Stop and report (no workaround) if: E1 is not exactly 0, any existing test needs a relaxed threshold, bake over the limit above after one optimisation attempt, heap > +6 MiB, or a draw call is added. Report format: baseline SHA, head SHA, each test before/after, paired budget table, screenshots of the three coast points, list of edited existing test files, CI job list.
