# Claude-impl prompt — T-037: the western cliff resort town, Southern European (HIGH: terrain, water, roads, draw calls, colliders, memory)

What this is for: Martin wants a resort town on the empty west coast, on the sea cliffs, in the style of three southern places seen together: a white blue-domed cliff village, a pastel harbour town and a red-tiled hill town with a striped cathedral. It must be **fine-grained architecture** and a **dense net of old lanes**. Expected: Claude-impl 4-5 days, Claude review about one day, Martin one 20-minute phone test.

**May start now.** Branch `claude-impl/T-037-resort` from the latest `origin/main`; one PR. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`. T-032 L3b-2 and T-036 run beside this task and may change `js/world2/index.js`, `terrain.js` and `tools/world_preview/`: keep your town in new files (`js/world2/resort/*`) with small hooks in shared files, and merge `main` when they land. Original designs only: the reference places are style only, no copy of a real building, square, sign or brand.

## Reference (approved by Martin 2026-12-24: "定案")
`specs/T-037-ref/`: `road-plan.jpg` (streets), `birdseye.jpg`, `panorama.jpg`, `harbour.jpg`, `white-village.jpg`, `hill-town.jpg`, `seafront.jpg`, `stair-lane.jpg`, `stone-lane.jpg`, `house-close.jpg`, `white-close.jpg`, `layout.json` (streets, squares and landmark keep-outs in world metres), `layout-mockup.html` + `h.json` (throw-away sketch code: serve the repo and open it for positions and proportions; do not copy it). Where a picture and this text differ, the text counts. The pictures are the **minimum**, not the target.

## Place
West coast, about x -1750..-1180, z -620..500. No World 2 road or town is there now. Flag `?world=2&resort=1` (`&fps=1` for tests); flag off is identical to `main`.
- South limit: the Cresta mountain data starts at z 352 (x -1660..-848). Town ground may feather into its edge but the Cresta grid data, its road and the mountain itself do not change; report the largest height change over the Cresta grid.
- Terrain (flag on only): the sketch shows ground the world does not have yet: a half-round harbour cut into the cliff (centre about -1590,-30, 310 x 260 m, water inside), two beach coves (about -1600,330 and -1610,-520), a rough rocky cliff line, a low hill for the old town, a spur for the brick church, and optionally wooded backdrop hills to the east (x -1270..-1100, at most 60 m). Streets are terraced into the slope with retaining walls and stairs, not draped on it.

## Three quarters
- **White cliff village (north):** cube and barrel-vaulted white houses stepped one above the other down the cliff, blue (some gold, white) domes, blue shutters and doors, terraces, pergolas, pools, bougainvillea, three windmills, a blue-domed church with bell wall, viewpoint platforms.
- **Pastel harbour (middle):** 4-6 floor houses in attached rows along the curved seafront and three terraced streets behind; shutters, iron balconies with flower boxes, striped awnings, arched doors, tiled roofs, chimneys, dormers; promenade with palms and lamps, stone wall with rocks, a bastion fort on the north arm, breakwaters with a mouth a boat can pass, a lighthouse, jetties with moored boats and sailing boats at anchor.
- **Red-tiled hill town (south):** dense brick and ochre houses 3-5 floors in irregular rings round the cathedral square; tower houses; a black-and-white striped cathedral with three gabled front, rose window, ribbed blue-grey dome and tall striped bell tower; a brick church across the little ravine.
- Coast: sea stacks, reefs, one natural rock arch, two beaches with parasols, two clifftop resort hotels with pools; vineyards, lemon and olive terraces, cypress and umbrella pines behind.

## Architecture quality (Martin 2026-12-24: the buildings must be fine enough)
- At least **16 house types** (at least 4 per quarter and 4 shared), differing in outline, roof, openings and ground floor, not only colour; no two neighbours alike.
- Near level: every window has depth with frame and sill, most with shutters (open, shut or half); doors with surround; roofs with visible tiles, eaves, ridge and chimneys; balconies with real railings; stone or plaster texture; nothing reads as a plain box from the street. `house-close.jpg` and `white-close.jpg` are the floor.
- Houses in the harbour and hill town **touch** (party walls) with stepped roof heights; no lawn between house fronts. Gaps are passages, stairs, gardens behind walls or terraces.
- No house on a pillar: the sketch has houses in the hill town standing on rock columns; this is a fault. The downhill side of a base more than 1.5 m above ground has a retaining wall, arches or a lower storey, and the ground is terraced to meet it.
- Shopfronts use `js/world2/shops.js` (T-036) once it is on `main`; until then give each shop a trade and a name in the plan data and report that.

## Streets (the sketch: drivable about 7 km, stair lanes about 5.3 km; keep at least 6 km and 4.5 km)
- Main roads 9-10 m and the seafront road; drivable stone lanes 6-6.5 m (at least 4.5 m free past anything parked); foot stair lanes 3-3.4 m (at least 2.2 m free; a car cannot enter).
- Lanes bend and follow the slope; no straight run over 80 m except the seafront. At least 8 small squares, each different, with fountain (`js/world2/fountains.js`, moving water), café tables, parasols. Arches, bridging rooms, pots, lamps, washing lines, signs in the lanes; paved from wall to wall.
- Drivable grade **at most 12 %** everywhere, measured on the built surface over 8 m; one connected network; every drivable end joins another street or ends in a turning place.
- Join the town to the World 2 road net at both ends: there is nothing west of x -1100 now, so build a coast road north to C0-C1 (near -704,-1504) and south to C23-C24 (near -560,1488), passing clear of the Cresta mountain road and downtown, grade <= 10 %. Travel-menu entry on the harbour square.

## Budgets (PHONE_MED; at least 30 views incl. from the sea, the cathedral square and inside lanes; report all)
Added draw calls <= 90 and triangles <= 550 k in any view (PHONE_LOW <= 260 k), at most 3 atlases <= 1024, retained heap <= 45 MiB, after leaving the area <= +0.25 MiB, slices <= 4 ms, hitch <= 100 ms, planning at load <= 1.6 x today (build lazily if needed), worst frame <= 2 x the demo block. Instance and merge; three distance levels. If over budget, cut far detail and decoration first, never the near-level house quality or the street net; report what was cut.

## Gates (new script `tools/world2/resort_check.mjs/.py`, run by hand; report every number)
RS1 flag off identical to main (heights, road arrays, scene counts). RS2 no World 2 road or existing feature cut or submerged (every road sample). RS3 every drivable street driven end to end without contact, grades as above, connectivity one component. RS4 every stair lane walked through; a car cannot get in. RS5 whole outlines: no house, table, car, boat or tree over a street, door, wall or another house; no floating piece; no house base gap over 1.5 m without wall. RS6 boats float inside water, turned along their jetty, harbour mouth passable. RS7 swimming in harbour and coves, climbing out at beaches and steps. RS8 0 black/NaN frames on a drive through all three quarters and a boat trip past the coast. RS9 budgets, determinism, disposal. Existing terrain, lagoon, roads, swim, water, H-W2 and world2 checks and CI jobs keep passing.

`tools/world_preview/`: add the new heightmap, harbour, streets, three quarters and landmarks with labels and a camera button (standing rule).

Files: new `js/world2/resort/*`; hooks in `js/world2/{index,terrain,water,roads,swim}.js` (flag on only); `tools/world2/resort*` and the existing check tools where the flag must be known; `tools/world_preview/*`. Anything else: residual.
Stop rules (only these): the flag-off world changes; an existing road or the Cresta mountain would be cut; a file outside the list is unavoidable; a budget still exceeded after the cheapest options (deliver, say which). Everything else you cannot solve is a reported residual, not a question.

Report once: SHA, counts (houses by type, street km, squares, boats), gate numbers, budget table, largest Cresta-grid height change, images (aerial, from the sea, each quarter close and far, a stair lane, a drivable lane, the cathedral square, day and night), CI job list with each result (Playwright 1.55.0; wait until all jobs are green), phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&resort=1`, what was not verified.
