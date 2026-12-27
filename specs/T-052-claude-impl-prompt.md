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
