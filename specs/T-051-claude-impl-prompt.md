# Claude-impl prompt — T-051: the bay city grows east to meet Golden Shore

Martin 2026-12-27: "widen the bay city east to where it joins Golden Shore and fill the empty land on the right; treat the join so it does not look abrupt"; approved from `specs/T-051-ref/concept.jpg` and added "it must be refined enough". Standing wishes: buildings refined, never modular-looking; no road may be a dead end.
Implementer: Claude-impl, **two PRs one after the other**: stage 1 (roads, terrain, villas, mid-rise) `claude-impl/T-051-1-shore`, stage 2 (towers, canal, marina, hill park) `claude-impl/T-051-2-harbour`, stage 2 after stage 1 is merged. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`. Everything behind a new flag `?east=1` (needs bay and west); flag off identical to main. New files must be listed for the releaser (PRECACHE).

## Where
About x 1100..2100, z 1720..2350 (+x east, +z south): between Golden Shore (region `westcoast/land.js`, BOX x 428..2107, z 247..1835, its south edge is irregular) and the sea, east of the bay city (`bay/land.js`, BOX x 340..1460, z 1800..2470). These are box numbers, not outlines: measure the true free land on main and report it. Nothing existing inside Golden Shore or the bay city changes except the road joins.

## Zones, north to south and west to east (the join is the point)
No hard line anywhere: heights, density, colours, street widths and planting change gradually over at least 120 m.
1. **Villa shore** (against Golden Shore): detached villas of 2-3 storeys like the west city's bungalows at the north edge, becoming larger Mediterranean villas southward: terracotta hip roofs, sand and cream stucco, arches, loggias, roof terraces, a few white curved-roof modern ones; every plot has a wall or hedge, lawn, pool, parked car space, palms. At least 8 distinct designs, mirrored and recoloured so no two neighbours match.
2. **Mid-rise belt**: 4-8 storeys, courtyard blocks with balconies, ground-floor shops and cafes, stepping up southward.
3. **Harbour towers** (stage 2): 10-30 storeys, falling in height eastward from the bay core. One landmark: two towers joined by stacked bridge floors with open voids between them, warm glass with deep horizontal balcony fins, on a podium with columns. Every tower has its own silhouette, podium and roof.
4. **Marina** (stage 2): quay, pontoons, moored yachts of several sizes, rails, lamps, palms.
5. **Canal** (stage 2): a new arm with promenade and footbridges through the tower quarter to the sea; water behaves like the bay canal.
6. **South-east hill park** (stage 2): the existing hill stays (no flattening): winding loop road (grade at most 10 %), lookout terrace, paths, mixed trees.

## Roads
A coastal boulevard (palm median, paved promenade, rock or sand edge, roundabouts) from the bay city's streets to Golden Shore's east beach road; at least four joins into Golden Shore and two into the bay city; curved, not a plain grid. Kerbs, markings, signals or stop signs, street furniture; names English and Chinese on the HUD (signs on meshes English only).

## Quality (Martin's main requirement)
Reference photos are attached to the implementer conversation by Martin (not committed: third-party pictures): beach villa rows with pools and tiled roofs; a linked twin-tower hotel over a marina at sunset; a gated villa resort between two shores with a palm boulevard. Match their level of detail: recessed windows with frames, balconies with rails, roof edges and roof equipment, shaded entrances, planting. No bare boxes, at any viewing distance used on the ground. Day and night.

## Also
Collision for buildings, walls, bridges and pontoons; floors under feet and wheels; nothing floating or sunk; no z-fighting. Minimap, map, fast travel (boulevard, marina), pedestrian areas and traffic graph data like the neighbouring cities. `tools/world_preview/`: the new areas with labels and camera buttons; regenerate the heightmap if heights change.

## Limits (PHONE_MED unless said, scene without the car)
Views inside the new district: at most 110 draws and 700,000 triangles (PHONE_LOW 320,000; TABLET_MED 800,000). Views from existing cities: at most 8 draws and 60,000 triangles more than main. Martin allows these to be somewhat looser than earlier tasks; report every number, main beside branch.

## Tests and report
All existing checks unchanged (lock, offline, road and city checks). Add `tools/world2/east_check.{mjs,py}`: flag off identical; no dead end; every new street reachable by car from the bay city and from Golden Shore; no overlap; grades; budgets. Use Playwright 1.55.0; report only when every GitHub CI job is green and list each job's result.
Report: SHA, gates, numbers against limits, day and night pictures (aerial of each zone, six street views, the two joins, the landmark tower, a villa close up) next to the concept, what was not reached, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?east=1&fps=1`.
