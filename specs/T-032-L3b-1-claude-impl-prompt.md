# Claude-impl prompt — T-032 L3b-1: a grand, good-looking river between the two cities (HIGH: terrain, water, colliders, shader cost)

What this is for: Martin wants a wide, impressive river with a city on each side, and asked on 2026-12-23 that it "look better" than today. This task builds the river and both embankments; the south city is the next task (`specs/T-032-L3b-claude-impl-prompt.md`), bridges come after that (L3c). Expected: Claude-impl 1-2 days, Claude review 3-5 h, Martin one 10-minute phone test.

**Role: Claude-impl** (`AGENTS.md` Claude-implementer section; separate conversation; never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`). One PR on `claude-impl/T-032-L3b-1-river` from latest `main` (say the SHA). Standing amendments of `specs/T-032-L3a-1-claude-impl-prompt.md` apply (unsolvable item = reported residual, never a question; own thresholds adjustable inside hard limits; equivalent-strict rewrites with a before/after table; new gates first and shown failing on the baseline; Playwright 1.55.0; report once after every GitHub CI job on the final head is green, listing each job).

**Everything, terrain and water included, is active only with `?world=2&cbd=1`.** Without the flag the terrain grid, water and minimap stay byte-identical to main, so the existing river, swim, terrain and lagoon checks need no change.

## What is there today (measured by the reviewer on main 2026-12-23, `river-before.jpg`)
- `x -600..-24`: a painted ribbon 52 m wide and 0.5 m deep (`riverCenter` +- `riverWidth`), centre z 406-469. Its surface **slopes** from 4.1 m (x -600) to 0 m (x -24).
- `x -24..470`: already a lagoon at level 0 ("sea" kind), z about 345-545 in the middle (x 180), 348-606 at x 420, 0.2-2.4 m deep, closed by a shore at x about 470.
- North quay: z 325-345, x -360..372, ground 1.6-2.6 m. West of x 0 there is 40-80 m of bare grass and sand between its railing and the water. South shore: bare slope up to 2.2 m flat land.
- The water looks washed out, almost sky-coloured, with no visible edge, depth or reflection of the city.
Check these yourself before starting; if one is wrong, use your value and report it.

## Deliver (separate commits)
1. **One level river.** From about x -560 to the lagoon: water level 0, one continuous sheet, no seam with the lagoon.
   - North edge on the existing quay (z about 346). South edge a long gentle curve, about z 560 in the west to 600 at x 400. Width about 200-250 m.
   - Bed 3-5 m deep in the middle, at least 1.5 m within 6 m of the quay walls.
   - The simplest route is probably carving the bed below 0 so that the existing sea and lagoon path takes over; choose what is cleanest. One source of truth for terrain, water, swim, minimap and world preview.
2. **A weir** at about x -600..-560 takes up the 4 m drop: a broad, slightly curved, stepped stone cascade with white water, foam at its foot and light mist. The river widens from 52 m to full width over about 120-200 m next to it, with natural banks. Upstream of it nothing changes.
3. **Embankments on both banks**, following the curve: stone quay wall with coping, darker wet band and a little algae at the waterline, railing, walk of 8-14 m, trees, lamps, benches, plane-tree shade. The water lies directly below the railing. Every 60-90 m something different: wide steps to the water, a lower quay walk, a small pier or landing stage, a round lookout. On the south bank only the embankment and one plain lawn strip behind it; the city comes next. East of x 400 the shore may stay natural, but the change must look intended.
4. **Water that looks good** (day, golden hour, night; from the quay, a car, and above):
   - clearly blue-green water, darker in the middle and clearer at the walls, never the colour of the sky or sand;
   - soft long current lines plus fine ripples, no visible tiling or shimmering in the distance;
   - Fresnel sky reflection, sun glitter at a low sun;
   - a **cheap reflection of the city**: no second scene render; for example a small skyline strip (height and colour along the bank) sampled and stretched in the shader; at night long warm wobbling light streaks from lamps and windows of both banks;
   - thin foam line at walls, piers and the island; no hard polygon edges.
5. **Life on the river:** a small leafy island (about 120 x 35 m, around x -250, mid-river, pointed ends, stone edge, trees, a pavilion, steps to the water; a bridge will reach it in L3c); 10-16 moored boats and barges of at least four original designs, some buoys. Two slow tour boats on a fixed loop, with solid hulls that never push or trap the player; drop them first if over budget.
6. **Safety:** a swimmer always finds steps or a ladder within 45 m along either bank and the island and can climb out. A car that drives in follows the existing deep-water rule. Nothing falls through the bed, quay, weir, piers or island.

## Budgets (PHONE_MED, worst of at least 24 views: 10 quay, 4 south bank, 4 from the water, 4 aerial, 2 weir; report before/after)
City and river together: added draw calls <= 85 and triangles <= 520 k (PHONE_LOW <= 250 k); no new texture over 512; retained heap <= 34 MiB, after leaving <= +0.25 MiB; slices <= 4 ms; hitch <= 100 ms; load time with the flag <= +0.4 s; frame time of a view filled with water <= 1.25 x the same view on main, median of 3 interleaved runs. PHONE_LOW may drop the city reflection and tour boats. Over budget: tour boats, then boat count, then embankment detail; report which.

## Gates (new `tools/world2/cbd_river_check.*`)
- R1 flag off: terrain grid, water data and minimap hashes equal main.
- R2 shape: every 10 m for x -520..380 the width is 190-260 m, level 0, depth as above, and the walk edge is within 3 m of the water on both banks; no step or gap at the lagoon seam.
- R3 no World 2 road, rail, town or existing city building is cut, submerged or left hanging (check every sample; the reviewer found no road in x -480..400, z 335..620).
- R4 walk, swim and drive: along both embankments, weir, island, piers; climbing out as in item 6; no pass-through.
- R5 0 black, NaN or flickering frames in a flight down the river, by day and night.
- R6 colour: in 6 fixed day views the mean water colour differs from the sky just above the horizon by at least 12 % in luminance or 0.10 in saturation (show main failing).
- CB1-CB12 and all existing checks keep passing. Views from the north city that now show the river may change CB pictures, never CB limits.

Comparison PNGs in `tools/world2/river_compare/` (<= 3 MB), before and after: the four views of `river-before.jpg`, weir, steps, island, golden hour, night with light streaks, from the water. Look at them yourself and improve until the river is the best-looking part of the city. Update minimap and `tools/world_preview/` (label "River", camera button, heightmap).

Files: `js/world2/{base,water,terrain,swim,index}.js`, `js/world2/cbd/*`, a new `js/world2/river/*` if cleaner, `tools/world2/{cbd_river,cbd,river}*`, `tools/world_preview/*`. Anything else: residual.
Stop rules (only these): the map without the flag would change; a road or town is cut; a file outside the list is unavoidable; a budget still exceeded after the cheapest options (deliver, say which).
Report once: SHA, widths and depths, gate numbers, budget table, image paths, CI job list, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1`, what was not verified.
