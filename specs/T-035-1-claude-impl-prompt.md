# Claude-impl prompt — T-035-1: the bay city, part 1 (modern skyline on the South Bay) (HIGH: terrain, water, draw calls, colliders, memory)

What this is for: Martin (2026-12-23) wants a modern city on the bay in the spirit of Shanghai and Dubai; he approved the concept pictures the same day. Part 1 builds the heart: canal, fountain lake, landmarks, downtown and corniche. Part 2 (after his phone test) adds the outer districts and the resort island. Expected: Claude-impl 2-3 days, Claude review about half a day, Martin one 15-minute phone test.

**Role: Claude-impl** (`AGENTS.md` Claude-implementer section; separate conversation; never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`). One PR on `claude-impl/T-035-1-bay-city` from latest `main` (say the SHA). Standing amendments of `specs/T-032-L3a-1-claude-impl-prompt.md` apply (unsolvable item = reported residual, never a question; own thresholds adjustable inside hard limits; equivalent-strict rewrites with a before/after table; new gates first and shown failing on the baseline; Playwright 1.55.0; report once after every GitHub CI job on the final head is green, listing each job).

**Everything is active only with `?world=2&bay=1`** (alone or with `cbd=1`); without `bay=1` terrain, water, roads, towns and minimap are identical to main.

**Two other tasks run at the same time:** T-032 L3b-1 (river: `js/world2/{base,water,terrain,swim}.js`, `js/world2/cbd/*`) and T-034 (sky: `js/world2/sky/*`). Put your work in `js/world2/bay/*`. You may import from `js/world2/cbd/*` but not edit it, except for the fountains (see below). Keep changes in `js/world2/{index,terrain,water,swim}.js` to small flag-guarded hooks. When one of them merges first, merge `main`, reuse its terrain hook if it has one, and rerun your gates.

## Reference (approved by Martin)
`specs/T-035-ref/`: `1-aerial.jpg`, `2-plan.jpg`, `3-fountain-lake.jpg`, `4-canal.jpg`, `5-night.jpg`, `layout-mockup.html` (throw-away sketch code with all positions: read it for layout and proportions, do not ship it). Improve on it: many towers in the sketch look like the same rounded bottle, blocks lack shape, palms are cones. Original designs only: no copies of real towers, islands or brands.

## Measured by the reviewer on main (ellipse coordinate `f = hypot((x-900)/600, (z-2500)/400)`)
- Flat ground 4-5 m for x 320..1480, z 1825..2150 (max 6.3 m at the north edge). Shore: z 2248 at x 900, 2340 at x 600 and 1200, about 2380-2440 at x 400 and 1300. Bay 2-6 m deep to z 2400, 18 m at 2500, 28 m at 2560.
- Roads that already reach the site: freeways Airport2-I14, F8-I18, I15-I17; lanes I14-I18, I14-I17, Airport Town-I14, Cargo Park-I18, Vice Speedway-I18, Southgate-I17; coast road C19-C22, which crosses the bay on a bridge (deck z 2256-2304) and low causeways at both ends. The canal line (f 0.9) meets the coast road at about (587, 2203) and (1314, 2271).
- **Small towns:** Southgate (x 1332..1506, z 1928..2142) and Airport Town (x 508..753, z 1668..1898) overlap the city. Martin 2026-12-23: the small towns do not matter, delete them where they conflict; the cities come first. So with `bay=1` these two towns are not built at all (houses, streets, colliders, minimap, labels, travel entries). Keep the junction names and the main roads. Do not remove other towns.
Check these yourself; if one is wrong, use your value and report it.

## Design
- One city that follows the curve of the bay: corniche and beach, canal, boulevard, avenues in slightly irregular arcs, cross streets that bend; no plain grid, no ring of identical towers. The roads listed above stay drivable and become its avenues, with proper junctions.
- **Canal** about 40 m wide along f 0.9, open to the sea at both ends, water level 0, quay walls, lower and upper walks, small bridges for the cross streets, 30-40 moored boats. Where the coast road crosses: a bridge if that works without touching road data, otherwise the canal ends there in a marina basin.
- **Fountain lake** (centre about (905, 2068), 210 x 155 m) with animated fountains, a raised ring walk (real floor, ramps or stairs), a shell-shaped opera house, a wide plaza with outdoor dining.
- **Five landmarks** around the lake: spiral needle about 400 m plus spire, ringed tower about 325 m, gold tower about 290 m, lantern tower about 280 m, gate tower about 190 m with a sky bridge. The runway line of the future airport runs along x 1050: nothing over 120 m within 50 m of it.
- **Other towers** 60-230 m, highest at the centre, falling towards both ends: at least ten clearly different forms (twisted, stepped, sail, slab with sky gardens, paired, tapered, faceted ...) in blue, teal, silver, white, bronze and gold, with shaped tops, podiums with shops, canopies, roof gardens. No two alike side by side. No black facades.
- Street level is finished: palms that look like palms, shade trees, planting, lamps, benches, cafés with parasols, crossings, traffic lights through the same signal interface as downtown, parked cars.
- **Night is the highlight:** lit windows, crown and edge lights, colour bands moving slowly on landmarks, light lines along canal and corniche, long reflections on the water without a second scene render.

## Real flowing water (Martin 2026-12-23: every fountain and every piece of water must really flow)
Build one shared module `js/world2/fountains.js` and use it for **every** fountain, pool, pond, basin and cascade in the bay city **and in the first city** (all parks, squares and courtyards behind `cbd=1`; today they are flat still surfaces).
- **Jets** are water with a body: streams that rise, arc under gravity and fall back, breaking into drops, with visible motion along the stream; no static cones, sticks or white planes. Speeds and heights agree (`h = v^2 / 2g`).
- **Falling water** (bowls that overflow, steps, water walls) is a moving sheet with a thickness and a ragged edge.
- **Surfaces** ripple outwards where jets land, drift gently elsewhere, show depth and the stone below, reflect sky and lights; foam and light mist where water lands.
- **The large fountain lake** runs a choreographed show (rows, waves, a high centre jet, lit at night) that repeats from the game clock.
- **Contact:** a player or car in the water gets splashes and rings, through the existing splash code where it fits; shallow basins can be waded through, the solid stone rim stays solid. No drop appears through a wall or roof.
- Canal, bay and river keep the World 2 water surface, but it must visibly flow or swell as well.
- Cheap: instanced streams and drops computed in the vertex shader from time; one or two draw calls for all visible fountains; nothing allocated or simulated on the CPU per frame. Far away: simple version, then none.
- Allowed for this item only: replace the fountain and pool parts in `js/world2/cbd/{parks,outskirts,pieces,geometry,index}.js` in a separate commit, as small as possible, because the river task works in the same folder. Any other change there stays forbidden. With `cbd=1` the first city keeps its own approved limits (80 calls, 500 k triangles, PHONE_LOW 240 k).

## Part 1 covers
Plan of the whole city as deterministic data; terrain and water; everything between f 0.62 and about 1.35 for x 560..1290, near and far level, colliders, streaming. The rest of the plan: main streets and far-level towers without detail, reported as part 2. The resort island is part 2 (leave the bridgehead at about (905, 2250)). Travel-menu entry "Bay City" at the lake plaza; with `bay=1` and no `cbd=1` the game starts there.

## Budgets (PHONE_MED, worst of at least 32 views including lake, canal, corniche, from the bay, from the airport, night; report all)
Added draw calls <= 85, triangles <= 520 k (PHONE_LOW <= 250 k); at most 3 atlases <= 1024 (PHONE_LOW 512); retained heap <= 34 MiB for this city, 55 MiB with `cbd=1` too; after leaving <= +0.25 MiB; slices <= 4 ms; hitch <= 100 ms; planning at load <= 300 ms desktop and not at all until needed when starting elsewhere; worst frame <= 1.7 x the demo block of `cbd=1`. Downtown and bay city never hold their near level at the same time. Over budget: near radius, decoration, boats; report which.

## Gates (`tools/world2/bay_check.*`; reuse the code of `cbd_check` by import)
- B1 flag off: terrain, water, roads, towns and minimap hashes equal main. B2 no overlap of buildings, roads, water; nothing floating; deterministic; door sides free.
- B3 every listed road is continuous and drivable through the city, both ways, and over both canal crossings; no car or player falls through a quay, bridge, ring walk or podium; no pass-through of walls; swimmers find steps within 45 m along the canal.
- B4 0 black, NaN or flickering frames, day and night, near and far, driving and from the air. B5 budgets. B6 leaving frees everything (10 cycles). B7 no trace of the two towns with the flag, unchanged without it. B8 `cbd=1&bay=1`: travel both ways between the cities, all limits hold.
- B9 variety: at least 10 tower forms, no equal neighbours, no facade with mean daylight luminance under 12 %.
- B10 water: a list of every fountain, pool and pond of both cities, each served by the shared module; in two frames 0.2 s apart every visible jet and pool changes, with the clock stopped nothing does; jets start at a nozzle and land inside their basin; frame time with the fullest fountain view <= 1.15 x the same view without water. Show main failing for the first city.
- Existing checks (CB1-CB12 too) and CI jobs keep passing; a CB rule that pins the still pools is rewritten equivalent-strict.

Pictures in `tools/world2/bay_compare/` (<= 3 MB): the five reference views, a street, a café terrace, sunset from the corniche, night from the bay, night at the lake, plus two short frame sequences (4 frames, 0.15 s apart) of a lake jet and of a fountain in a park of the first city, before and after. Look at them yourself and improve until they look better than the sketch. Minimap and `tools/world_preview/` updated (label "Bay City", camera button, heightmap if heights change).

Files: `js/world2/bay/*`, `js/world2/fountains.js`, the fountain parts of `js/world2/cbd/*` named above, `tools/world2/cbd_check.*` (equivalent-strict only), small hooks in `js/world2/{index,terrain,water,swim}.js`, `tools/world2/bay*`, `tools/world_preview/*`. Anything else: residual.
Stop rules (only these): the map without the flag would change; one of the listed main roads would be cut; a file outside the list is unavoidable; a budget still exceeded after the cheapest options (deliver, say which).
Report once: SHA, counts, gate numbers, budget table, image paths, CI job list, phone URLs `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&bay=1` and, for the park fountains, `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1`, what was not verified.
