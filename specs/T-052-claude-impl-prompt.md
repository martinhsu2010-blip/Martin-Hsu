# Claude-impl prompt — T-052: a real coast (sand, sea, waves, beach things, beach people)

Martin 2026-12-27, with a phone video of the Golden Shore beach: "why are there no people on the beach; the beach things are all flat pictures with no volume; the sand must look and feel like sand, not a plain texture; the sea is too ugly, make it beautiful, ideally with waves; then apply this coast standard to the other places with beaches."
Implementer: Claude-impl, **two PRs one after the other**: stage 1 (Golden Shore) `claude-impl/T-052-1-golden-shore`, stage 2 (every other sand coast) `claude-impl/T-052-2-coasts`, after stage 1 is merged and Martin has seen it on his tablet. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html` (if the sea cannot be done without index.html, stop and report why). Behind a new flag `?coast=1`; flag off identical to main. List new files for PRECACHE.

## Seen on main (verify in the code first)
- No pedestrians on the sand: `walkAt` of `west` in `js/world2/people/places.js` refuses everything seaward of `sandX`, and `beaches: []`.
- Umbrellas, chairs, towels, boxes read as flat coloured shapes; the car drives through them.
- The sand is one rippled texture on a flat plane that ends in a straight edge at the water.
- The sea is a flat grey-brown surface with no waves, no foam and no depth colour; the shoreline is a hard line.
- Beach code: `js/world2/westcoast/` (`data.js` SAND, `land.js` sandX/onSand, `ground.js`, `props.js`, `pieces.js`); resort `BEACHES` in `resort/plan.js`.

## Stage 1 — Golden Shore
1. **Sea**: turquoise shallows grading to deep blue, transparency over the sand near shore, moving normals, sun glitter, sky reflection, day and night. **Waves**: swell that rises near shore, breaks into foam lines that run up the sand and draw back, leaving wet darker sand. Waves stay on visual geometry only: swimming and car rules are unchanged.
2. **Sand**: irregular waterline (no straight edge), a gentle slope into the water, small dunes and a berm with real geometry (within what feet and wheels can cross), grain and ripples that read close up (normal map, not only colour), footprints and tyre tracks, wet band, shells and pebbles, dune grass at the back.
3. **Things with volume**: umbrellas (ribs, scalloped canopy both sides, pole), loungers and deck chairs (frames, cloth sag), thick towels with folds, coolers with lids and handles, surfboards upright in racks, a volleyball net with posts, lifeguard towers with rails and stairs, showers, bins, beach bar with counter and stools. Nothing paper thin from any side. Cars are stopped by towers, posts and the bar; small light things may give way but must not be driven through unchanged.
4. **People**: the sand is walkable for pedestrians; beach cast and poses: walking the waterline, standing in groups, sitting and lying on towels and loungers (new clips if needed, from the existing sources in CREDITS), more by day, few at night. Count scales with profile like the city crowd.
5. Palms and the promenade edge as now or better.

## Stage 2 — the same standard elsewhere
The resort's two beaches, every other sand edge of the island coast that the player can reach (list them with coordinates), and, if T-051 is merged, the new east shore. Shared code in `js/world2/coast/` from stage 1 on, so stage 2 is mostly data.

## Limits (PHONE_MED unless said, scene without the car)
Beach views: at most 110 draws and 700,000 triangles (PHONE_LOW 320,000; TABLET_MED 800,000); views away from the coast at most 4 draws and 30,000 triangles more than main. PHONE_LOW may use a simpler sea. Martin allows somewhat looser limits than earlier tasks; report every number, main beside branch.

## Tests and report
Existing checks unchanged (lock, offline, road, people). Add `tools/world2/coast_check.{mjs,py}`: flag off identical; floors continuous from road to water; nothing floating or sunk; people stand on sand, none in the sea; wave motion present; budgets. Playwright 1.55.0; report only when every GitHub CI job is green and list each result.
Report: SHA, gates, numbers, pictures from the same camera on main and branch (from the car, at walking height, at the waterline; noon, sunset, night), a short video of the waves, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?coast=1&fps=1`.

## Stage 2 addendum (2026-12-27): replaces anything above that conflicts

Martin tested stage 1 on his phone and asked for stage 2. Since vh-2026-12-27-11 the stage 1 beach is **on by default** (D-417, `?coast=0` leaves it out).

**Branch and flag.** `claude-impl/T-052-2-coasts` from current main. New flag `?shores=1`, default off. Without it the build is identical to main (which already has Golden Shore's beach). `?coast=0` also turns stage 2 off.

**Where (list each with its coordinates and a picture in the report):**
1. The resort's two beaches: `BEACHES` in `js/world2/resort/plan.js` (about (-1600, 314), r 46, and (-1606, -522), r 42).
2. The bay city's beach below the corniche steps: "The beach" in `js/world2/bay/ground.js` (the strip from the foot of the steps to below the water).
3. The island's own sand coast (terrain shore below 1.75 m, the rule of `clipmap.js`), excluding the north port, quays, river banks, the weir and rock edges. Find it from the heightmap, not by eye. Full treatment (sand relief, waves, things, people) where a road or walkway passes within 150 m; elsewhere only the sand look, the sea and the waves, with no things, no people and no extra geometry beyond what the profile budget allows.
4. Palm Harbour's sea ends at rocks: keep the rocks, give the sea there the same colours, waves and foam. No sand is added.

**Same standard as Golden Shore**, not a cheaper copy: the sea and waves, sand with relief and a wet band, things with volume that stop or give way to a car, people who walk, sit and lie (fewer on the small and remote beaches, few at night). The sea must read as one body: no visible seam in colour or waves between a beach sheet, the endless sea and the next beach, seen from the shore and from a car. Reuse `js/world2/coast/`; a beach is data (frame, edges, layout) plus at most a small adapter for the city it belongs to. A beach may face any direction (stage 1's `shore.js` assumes the sea towards +x of its own frame).

**Ownership.** Beaches in a city are made and dropped with that city. Island coast outside every city needs its own loading by distance; say how and measure its cost.

**Unchanged:** swimming, car and water rules; roads; existing walkable ground except the sand itself; no dead-end roads.

**Limits.** As above, per beach view. Also report frame time at each new beach view beside main (same camera, no GPU) and keep it no worse than the Golden Shore view; if it cannot be met, say which beach and why.

**Also required.** New files listed for PRECACHE. Add each new beach to `tools/world_preview/island.html` (label and camera button). Extend `tools/world2/coast_check.{mjs,py}` to every beach: flag off identical, continuous floor from road to water, nothing floating or sunk, people on sand and none in the sea, wave motion, budgets. Playwright 1.55.0; wait for every GitHub CI job to be green before reporting and list each job's result. Phone URL: `https://martinhsu2010-blip.github.io/Martin-Hsu/?shores=1&fps=1`.
