# Codex prompt — T-053: new map and minimap (light, with relief, landmark teleport markers)

Martin 2026-12-28: a light map "like the GTA 6 map" with every road drawn, mountains and hills that stand up in 3D, a matching minimap, and a teleport marker where each landmark is. He approved the third mock-up ("可以"). Implementer: **Codex**, one PR on `codex/T-053-map`. Never merge, review or release; never touch `sw.js`, docs or `specs/`.

## Look (approved; match it)
`specs/T-053-map/full.jpg`, `hills.jpg`, `minimap.jpg` (phone 844x390). `reference.html` is the throw-away script that drew them: take colours, widths, relief shading, contour lines, woods speckle, marker glyphs (SVG) and card layout from it. Do not ship it; its data file and method (heightfield of 700x760 cells, a texture of 4600x5000) are not a performance design.

## Behind a flag
`?map2=1`, default off. Without it, or with `?map2=0`, the game is identical to main (pixels of HUD and Game Hub, draw calls, files loaded).

## Where the code goes
- New modules under `js/map2/`. List every new file for PRECACHE in the PR.
- `index.html` is H-W2 locked. The only permitted change is inside the `T032-WORLD2-INSTALL` block: install the module and hand it what it needs (`fastTravelTo`, `setWaypoint`, `clearWaypoint`, `STATE`, `getActivePosition`, `getActiveHeading`, `FAST_TRAVEL`, `openGameHub`, `closeWorldMap`, `getQuality`). At most 15 added lines; `node tools/test/hw2_lock_check.mjs` must pass.
- The module puts its own elements over `#radar-container` and into `#world-map` and hides the old canvases; the old radar must stop drawing while hidden.
- `js/world2/*` may be changed only to hand the map the data it already has (the layers given to `drawLand.paint/forest/north/river/oldTown`, the island roads and decks in `landMask`, heights by `world.heightAt`). No change to the world, physics, traffic or saves. `terrain.grid` is freed after the bake: keep it that way.

## Content
- Every road of every area that the old map shows, plus the island roads: none missing, none broken at a junction. Roads are vectors, sharp at every zoom.
- Buildings, parks, river, lake, beaches (land below 1.4 m), port ground; sea with a light rim.
- Relief from the terrain: exaggerated height `pow(h, 0.82) * 3`, light from the north-west, contour lines, woods speckle on hills. Cities stay flat-looking. Markers, labels, player arrow and waypoint sit on the relief surface; tapping the map picks the ground under the finger, also on a slope.
- District names as in `full.jpg`.

## Landmark markers and teleport
One round navy marker with a white glyph per landmark (selected: inverted and larger). Tap: a card at the marker with name, district, distance, **傳送** (existing fast travel, with its fade and delivery rule) and **導航** (existing waypoint). The card never leaves the screen.

| glyph | zh-TW / en | about (x, z); take the exact spot from the game's data |
|---|---|---|
| tower | 東京鐵塔 / Tokyo Tower | 1570, -1680 (`tokyo/data.js` TOWER) |
| wheel | 海邊遊樂場 / Seaside Pier | 2125, 1152 (`westcoast/data.js` MARKS.ferrisWheel) |
| wine | 蒙克萊酒莊 / Domaine Montclair | -860, 1090 (`uptown/map.js` ESTATE) |
| observatory | 天文台 / Observatory | 720, 520 (MARKS.observatory) |
| stadium | 體育場 / Stadium | the CBD stadium cell |
| city | 市中心 / Downtown | -60, -40 |
| anchor | 北岸貨港 / North Port | 256, -2104 |
| church | 峭壁港大教堂 / Cliff Cathedral | -1379, 285 (`resort/plan.js` cathedral) |
| minster | 大教堂廣場 / Minster Square | -606, 853 |
| fountain | 河岸廣場 / River Square | -92, 642 (`oldtown/land.js`) |
| opera | 海灣城歌劇院 / Bay Opera House | 757, 2050 (`bay/plan.js`) |
| boat | 棕櫚港碼頭 / Palm Harbour Marina | the marina of `east/` |
| tree | 森林公園 / Forest Park | 1210, 40 |

Each has a hand-chosen arrival point on a road or walkway near it, facing it: on solid ground, not inside anything, not in water, a car fits. Existing teleports of `W2.PLACES.teleports` that are not near a landmark stay reachable from the list (no marker). If a landmark in the table does not exist in the game, say so instead of inventing it.

## Big map screen
Full screen as in `full.jpg`: a narrow rail (map, garage, world, settings; they open the existing hub tabs, whose design does not change in this task), a close button, ＋ / － / centre, and a place list button (搜尋 is not needed). Drag, pinch, wheel, tap; `M` and Esc as now. Portrait, tablet and desktop must not break or overlap.

## Minimap
Rounded square with a white frame as in `minimap.jpg`, about 30 % larger than the old radar, **turns with the heading** (player arrow points up; a small N shows north). Flat, no tilt. Shows roads, buildings, water, nearby markers, waypoint (at the edge with its direction when off the map), police and traffic dots as the old radar does. Under it, when a landmark is within 250 m: its name, distance and a 傳送 button. It must not cover the existing HUD or touch controls on a 667x375 phone.

## Language
The game's current language (en, zh-TW). Keep the strings in `js/map2/`.

## Performance (PHONE_MED unless said)
- Map closed: the 3D scene's draw calls and triangles unchanged; minimap update at most 10 per second, under 2 ms each on average in headless Chrome, no per-frame allocations.
- No second WebGL context that stays alive. Textures at most 2048 px on PHONE_LOW, 4096 px elsewhere.
- Opening the map: first picture within 1.5 s, without blocking the main thread for more than 100 ms at a time; pan and zoom stay responsive. Build once, redraw only on change.
- Report the measured numbers and the added memory.

## Not in this task
A route line along the roads (導航 stays the existing beam and marker); new design for garage, world and settings pages.

## Tests and report
All existing CI jobs and the checks of AGENTS.md. Add `tools/world2/map2_check.{mjs,py}`: flag off identical; lock; every road layer drawn (count against the data); each landmark teleport arrives on solid ground with no overlap, on foot and by car; marker tap, card buttons, waypoint; north marker and heading rotation; no overlap of HUD at 667x375, 844x390, tablet, desktop, portrait; offline start with the new files; the performance numbers. Playwright 1.55.0; wait until **every GitHub CI job is green** and list each job's result. Report SHA, screenshots from the same views as the three pictures beside them, numbers, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?map2=1&fps=1`.

Do not stop to ask questions: decide, and write the decision in the PR.
