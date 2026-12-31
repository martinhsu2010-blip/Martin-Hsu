# Claude-impl prompt — T-060 stage A2: Starlight Park to a destination-resort standard

Martin's phone test of stage A (vh-2026-12-31-02, 2026-12-31): **the water is not to standard**, he **saw no fireworks**, and the park should be **designed as finely as a large destination park (Disney, Universal)**. He approved the four pictures `specs/T-060-park/06`-`09` as the direction. Stage A2 comes **before** stage B (riding). You are **Claude-impl** (AGENTS.md, Claude implementer). Two parts, **one PR each**, in order, on `claude-impl/T-060-a2-1` and `claude-impl/T-060-a2-2`, everything still behind `?park=1`; without it the game is that of `main`.

Read `specs/T-060-claude-impl-prompt.md` (its rules stay) and `js/world2/park/`. `reference-polish.html` made the pictures: take composition, proportions and colour from it, not code quality; its guests are placeholders (visitors are stage C). Borrow the methods of large parks, **never their designs**: no castle, character, ride, land name or logo that copies an existing one.

## Part 1 — castle, lands, water
**The castle** (`06`), the park's centre and the end of the main street's view, in place of the small figure on its column (move that figure elsewhere or keep it small before the castle). At least 60 m wide and 60 m to the tip of the great spire; a rock base and terraces, battlements, a walk-through pointed-arch gate, rose window, clock, balcony, at least ten turrets of different heights with corbelled crowns, windows, tiled cones, gilt and flags. Paths that the castle stands on are rejoined through its arch or round it: no dead end. It must read from the car park, the old town and the air; a cheap far form is required.

**Main street**: fronts with depth (window frames and sills, flower boxes, striped awnings, lit signs, gables, corner turrets), banners, lamp posts with three globes, bunting (small and sparse), flower beds before the castle.

**Lands**: each has one landmark seen from its entrance, an entrance arch with its name, its own paving and planting, and is screened from its neighbours by earth mounds, dense trees or buildings so that one theme is in view at a time (rides and the castle may show over the screen). Landmarks: Fairytale Woods a storybook tree with a house in it; Speedway a start tower with a giant wheel rim; Splash Lagoon the rock waterfall and slide tower (`08`); Frontier Creek a red stratified rock mountain with a waterfall and a mine train through it (`09`; use the existing family or wooden coaster if its line allows, else a new mine train); the future land a slender chrome spire with rings; Starlight Gardens a glass house. Rock is layered, ledged and normal-mapped as the desert's (`js/world2/desert/material.js`), never faceted single-colour balls.

**Water** (`08`): every lake, the lazy river, the pools and fountain bowls. The standard is the city river and Golden Shore's sea (`js/world2/water.js`, uptown): see-through shallows with a visible bed, colour deepening with depth, moving ripples, sky reflection that changes with the view angle, foam at the edge and under falls, flow along the lazy river. **Smooth shorelines** (no stair steps of a grid at any distance a player can stand), stone coping or a planted bank everywhere, rocks, reeds, steps, bridges. Waterfalls with sheets, spray and sound. On phones no planar reflection pass; it must still look like water, not a flat colour.

## Part 2 — night show and detail
- **Hours**: fireworks, fountains and lit effects from **19:00 to 05:00**, the whole night over midnight (now 20:30-21:30, which is 40 real seconds in a 16-minute day, so Martin never saw them; he asked for a long show: this is 6 min 40 s). Fireworks come in waves with pauses of at most 4 s, launched from behind the castle, seen from the main street as in `07`, each with its bang.
- **Castle show**: washes of colour and patterns that move over the castle's faces (in its shader, no extra passes), searchlights behind it, lit outlines of arches, gables and roofs. No glare: at 1.0 exposure the castle's windows and stones stay readable on every profile.
- **Parade**: at least four lit floats of original design going along a loop (main street and plaza) during the night hours, with music (synthesised). A float never traps, pushes through or drops the player or the car; say how it yields.
- **Detail**: queue lines with rails and switchbacks at every large ride, ride entrance signs in each land's style, carts, benches, bins, planters, umbrellas, themed lamps; synthesised music that changes by land.

## Lessons that are gates (every part)
- Roads and paths: `joints`, `drive`, `walk`, `solid` still pass; no unseen collider; nothing solid can be entered; no dead end.
- Screenshots on **PHONE_MED** and PHONE_LOW of every new view, day and night, beside the matching picture, in the PR (not committed).
- New gate `water`: along each shoreline sample points from both sides: the drawn edge is within 0.3 m of the water's line, coping or bank everywhere, water animates between two frames.
- New gate `show`: at 19:30, 00:30 and 04:30 fireworks, castle wash and floats are present and move; at 12:00 they are not.
- Budgets: plaza ≤ 1.25 × downtown on the same profile; every other view ≤ 1.35 (stage A stood at 1.24-1.38 at the water park on PHONE_LOW: report it before and after). `arrive`, `leave`, `black`, `offline`, `off` as before.
- World preview `tools/world_preview/island.html`: castle and landmarks, labels and a camera button; map landmark updated.
- `index.html` stays H-W2 locked; never edit `sw.js` or docs; list new files for PRECACHE. Playwright 1.55.0; wait for all GitHub CI jobs to be green and list each result. Do not merge, review or release.
