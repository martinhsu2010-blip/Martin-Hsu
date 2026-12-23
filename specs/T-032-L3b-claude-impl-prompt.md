# Claude-impl prompt — T-032 L3b: the wide river and the first part of the European city on the south bank (HIGH: terrain, water, draw calls, colliders, memory)

**Start only after T-032 L3a-4 is merged** (both use `js/world2/cbd/`).

What this is for: Martin wants a grand river with a second city on the far bank, European in style, fusing Paris, Barcelona, London and Munich into one place (not four separate quarters), with designed squares and outdoor dining. Expected: Claude-impl 2-3 days, Claude review about half a day, Martin one 15-minute phone test.

**Role and standing amendments:** as in the L3a-4 prompt. One PR on `claude-impl/T-032-L3b-river-oldtown`. Original designs only: no copies of real buildings, squares, brands.

## Reference (approved by Martin 2026-12-23)
`specs/T-032-L3b-ref/`: `aerial.jpg`, `plan.jpg`, `axis.jpg`, `river-square.jpg`, `layout-mockup.html` (throw-away sketch code: read it for layout and proportions only). Improve on it: fewer and smaller chimneys, more roof colour variety (slate, zinc, copper green, terracotta) so it does not read as red from above.

## Design rules
- One organic city: irregular blocks of **different kinds** (Martin: not every block may be a ring of houses around a courtyard; at most about a third have one): solid blocks of houses back to back, blocks split by a narrow lane or a covered passage, an L or U shape opening onto a small yard or café terrace, a single large building (hotel, theatre, market hall, library, palazzo), stepped houses with stairs on the slope, towers and roof terraces here and there. No two neighbouring blocks of the same kind. Chamfered corners; every frontage a row of different houses (width 9-18 m, 5-7 storeys, cream stone, warm stucco, brick, pastel; mansard or gable; shutters, balconies, shopfronts, awnings). Styles drift gradually, never a hard border between them.
- Curving boulevards and narrow lanes, not a grid. A grand tree-lined axis from a river square up the slope to a domed landmark.
- Squares, each composed differently: the great half-round river square (arcades, column, fountains, gate, cafés), a circus with fountain, a clock-tower church square, a market square with hall, a crescent, a garden square without walls, small café piazzettas. Outdoor dining: tables, chairs, parasols, planters, lamps, on squares and along the river.
- Curving stone embankment with the water directly below: railing, wide walk, trees, lamps, café terraces, steps and small piers.
- Bridges are **not** in this task (L3c). Leave two or three clear bridgehead places on both banks where streets meet the river, and report their coordinates.

## Deliver (separate commits)
1. **River** (World 2 only; the legacy map must not change): widen the reach in front of the two cities to about 200 m by moving the **south** bank, smooth taper back to today's width over at least 200 m at both ends, gentle curve. North bank and north city unchanged except that its riverfront may now reach the water with a promenade and quay wall. Terrain, water mesh, swim, minimap and world preview all follow one source of truth.
2. **Layout of the whole south city** as deterministic data (about x -560..440, from the new bank to z about 1300), using the slope behind for height.
3. **Build phase 1**: embankment, the river square, the circus and every block within about 280 m of the new bank, near and far levels, colliders, streaming. The rest may be far-level silhouettes (roofs and towers, the dome on the hill) with no colliders, and is reported as phase 2.
4. Entry: a travel-menu destination on the river square (there is no bridge yet).

## Budgets (PHONE_MED, worst of at least 24 views on the south bank and 12 across the river; report all)
Added draw calls <= 90 and triangles <= 550 k for whatever is visible from one view, both cities together (PHONE_LOW <= 260 k); at most 3 atlases <= 1024; retained heap <= 45 MiB for both cities, after leaving <= +0.25 MiB; slices <= 4 ms; hitch <= 100 ms; planning at load <= 1.6 x today (build the south plan lazily if needed); worst frame <= 2 x the demo block. Over budget: shrink near radius, decoration, far detail of the other bank; report which.

## Gates
All CB gates apply to the south city too (normals, 0 black/NaN frames including a drive along both embankments, overlaps, no floating pieces, determinism, flag off identical to main, no pass-through, disposal). New CB13: along both embankments every 10 m the walk edge is within 3 m of water and neither player nor car falls through. Existing river, swim, terrain, lagoon, roads and world2 checks and CI jobs keep passing; pinned river values may be rewritten equivalent-strict with a table. No World 2 road may be cut or submerged (check every road sample).

Files: `js/world2/cbd/*`, a new `js/world2/oldtown/*` if cleaner, `js/world2/{base,water,terrain,swim,index}.js` for the river and loader only, `tools/world2/{cbd,river,swim,terrain,lagoon,hw2,expand,road}*`, `tools/world_preview/*`. Not `index.html`. Anything else: residual.
Stop rules (only these): the legacy map changes; a road is cut; a file outside the list is unavoidable; a budget still exceeded after the cheapest options (deliver, say which).
Report once: SHA, counts, gate numbers, budget table, bridgehead coordinates, images (aerial, river square, axis, a lane with café, both banks from the water, night), CI job list, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1`, what was not verified.
