# Claude-impl prompt — T-032 L3b-2: the first part of the European city on the south bank (HIGH: terrain, water, draw calls, colliders, memory)

**May start now (2026-12-24): the river (#527), the sky (#529) and the fountain module (#532) are on `main`.** Branch from the latest `origin/main`.

**Start only after T-032 L3b-1 (river and embankments, `specs/T-032-L3b-1-claude-impl-prompt.md`) is merged.** Its river, quays and island are the fixed starting point; the sketch's bank lies about 105 m further north than the real one (z about 560-600), so shift the layout south.

What this is for: Martin wants a grand river with a second city on the far bank, European in style, fusing Paris, Barcelona, London and Munich into one place (not four separate quarters), with designed squares and outdoor dining. Expected: Claude-impl 2-3 days, Claude review about half a day, Martin one 15-minute phone test.

**Role and standing amendments:** as in the L3a-4 prompt. One PR on `claude-impl/T-032-L3b-2-oldtown`. Original designs only: no copies of real buildings, squares, brands.

## Reference (approved by Martin 2026-12-23)
`specs/T-032-L3b-ref/`: `aerial.jpg`, `plan.jpg`, `axis.jpg`, `river-square.jpg`, `layout-mockup.html` (throw-away sketch code: read it for layout and proportions only). Improve on it: fewer and smaller chimneys, more roof colour variety (slate, zinc, copper green, terracotta) so it does not read as red from above.

## Design rules
- One organic city: irregular blocks of **different kinds** (Martin: not every block may be a ring of houses around a courtyard; at most about a third have one): solid blocks of houses back to back, blocks split by a narrow lane or a covered passage, an L or U shape opening onto a small yard or café terrace, a single large building (hotel, theatre, market hall, library, palazzo), stepped houses with stairs on the slope, towers and roof terraces here and there. No two neighbouring blocks of the same kind. Chamfered corners; every frontage a row of different houses (width 9-18 m, 5-7 storeys, cream stone, warm stucco, brick, pastel; mansard or gable; shutters, balconies, shopfronts, awnings). Styles drift gradually, never a hard border between them.
- Curving boulevards and narrow lanes, not a grid. A grand tree-lined axis from a river square up the slope to a domed landmark.
- Squares, each composed differently: the great half-round river square (arcades, column, fountains, gate, cafés), a circus with fountain, a clock-tower church square, a market square with hall, a crescent, a garden square without walls, small café piazzettas. Outdoor dining: tables, chairs, parasols, planters, lamps, on squares and along the river.
- The embankment of L3b-1 stays; add café terraces, kiosks and planting where the squares and streets meet it.
- Bridges are **not** in this task (L3c). Leave two or three clear bridgehead places on both banks where streets meet the river, and report their coordinates.

## Deliver (separate commits)
1. **Layout of the whole south city** as deterministic data (about x -560..440, from the new bank to z about 1300), using the slope behind for height.
2. **Build phase 1**: the river square, the circus and every block within about 280 m of the new bank, near and far levels, colliders, streaming. The rest may be far-level silhouettes (roofs and towers, the dome on the hill) with no colliders, and is reported as phase 2.
3. Entry: a travel-menu destination on the river square (there is no bridge yet).

Small World 2 towns that overlap the south city are simply not built while `cbd=1` is on (Martin 2026-12-23: the cities come first); keep the main roads and report which towns.

All fountains use `js/world2/fountains.js` from T-035-1 (really flowing water, Martin 2026-12-23).

**Shops (Martin 2026-12-24): no two alike.** T-036 (`specs/T-036-claude-impl-prompt.md`) runs beside this task and makes `js/world2/shops.js`: at least 14 trades, the interior matching the sign, and matching tables and stalls outside. Use it for every shopfront and cafe terrace here; do not write a second interior and do not edit the `shop` code in `cbd/material.js` or `cbd/paint.js`. Until it is on `main`, build with the present shopfronts and give every shop a name and a trade in the plan data; then merge `main` and connect it. If it is not there when everything else is done, deliver without it and report that.

**Moored boats, tables, stalls and cars:** check the whole outline of each piece, turned as it is drawn, not only its centre (in the bay city all 40 boats lay across the quay walk, D-375). Nothing may reach over a walk, a road, a door or a wall.

## Budgets (PHONE_MED, worst of at least 24 views on the south bank and 12 across the river; report all)
Added draw calls <= 90 and triangles <= 550 k for whatever is visible from one view, both cities together (PHONE_LOW <= 260 k); at most 3 atlases <= 1024; retained heap <= 45 MiB for both cities, after leaving <= +0.25 MiB; slices <= 4 ms; hitch <= 100 ms; planning at load <= 1.6 x today (build the south plan lazily if needed); worst frame <= 2 x the demo block. Over budget: shrink near radius, decoration, far detail of the other bank; report which.

## Gates
All CB gates apply to the south city too (normals, 0 black/NaN frames including a drive along both embankments, overlaps, no floating pieces, determinism, flag off identical to main, no pass-through, disposal). New CB13: at most a third of the south blocks have a closed courtyard, no two neighbouring blocks are of the same kind, and every square has outdoor dining or a stated reason why not. Existing river (R1-R6 of L3b-1), swim, terrain, lagoon, roads and world2 checks and CI jobs keep passing. No World 2 road may be cut or submerged (check every road sample).

Files: `js/world2/cbd/*`, a new `js/world2/oldtown/*` if cleaner, `js/world2/index.js` for the loader and `js/world2/terrain.js` for levelling the city ground (flag on only), `tools/world2/{cbd,river,swim,terrain,lagoon,hw2,expand,road}*`, `tools/world_preview/*`. Not `index.html`. Anything else: residual.
Stop rules (only these): the legacy map changes; a road is cut; a file outside the list is unavoidable; a budget still exceeded after the cheapest options (deliver, say which).
Report once: SHA, counts, gate numbers, budget table, bridgehead coordinates, images (aerial, river square, axis, a lane with café, both banks from the water, night), CI job list, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1`, what was not verified.
