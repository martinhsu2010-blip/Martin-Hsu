# T-047: forest road signs in English, western style (Codex)

Approved by Martin 2026-12-26 from the sample `specs/T-047-ref/signs.jpg` ("定案"). Implementer: Codex. Risk: low (art of existing signs plus one new small sign). Branch `codex/T-047-road-signs` from the latest `main`, one PR, never merge.

The T-042 car PRs (#568, #570) may be open at the same time: Martin allows this task to run beside them. Do not touch `index.html`, `js/world2/cars/` or their tests.

## Goal
Every road sign of the forest highway (`?forest=1`) is in English only and looks like a US highway sign. The sample shows the look; the geometry and places of today's signs stay.

## Files
- `js/world2/forest/signs.js` (the 512 x 512 sign sheet; main change), `ground.js` (board geometry), `plan.js` (only for the new curve warning), `tools/world2/forest_check.mjs` (add checks, do not loosen any).
- No new files under `js/`, no font or image files, no network fonts, no `sw.js`, no docs. `PLACES` in `data.js` keeps its `[zh, en]` pairs: the HUD and map use the Chinese names. Only the signs use `[1]`.

## Signs
No Chinese character may appear on any sign, in either UI language.
Lettering: bold, white on green or brown, mixed case like US guide signs ("Tokyo City"), one font stack with condensed sans fallbacks (`"Overpass","Roboto Condensed","Arial Narrow",Arial,sans-serif`). It is painted in a worker, so it must be readable with whatever the device has: fit every word with a maximum width, nothing clipped or overlapping its border.

1. **Direction boards** (rows of arrow, name, distance): green `#006b3f`, the white inset border that exists, name in large letters. Names: Tokyo City, Golden Shore, Downtown, East Coast, Summit, Reservoir.
2. **East Coast rows** carry a real Interstate shield "15" (blue body, red crown, white edge, small "INTERSTATE") before the name.
3. **Summit and Reservoir rows** are brown recreation strips (`#6b4423`, white) with a mountain symbol and a water symbol.
4. **City entry boards** (today blue): green with white rounded border, city name large, "CITY LIMIT" small under it (Tokyo City, Golden Shore, Downtown).
5. **Forest entry board**: wood, rounded, cream border: "WELCOME TO" / "FOREST HIGHWAY" / "Vice Horizon National Forest".
6. **Chevrons**: yellow square with a black chevron and a thin black inner border.
7. **Kilometre posts**: narrow green marker with white border, "km" above the number. Units stay metric.
8. **New, curve warning**: yellow diamond, black border, black bent arrow (left or right as the road turns), on the right of the driver, 60 to 90 m before each run of chevrons, one per run and per direction of travel. Leave it out where there is no room (paving, verge, sight triangles, junction mouths, bridge, city edge), and never inside another board. It must not move or remove any tree, lamp or sign that exists except trees that would hide or touch the new diamond.

"NEXT EXIT" in the sample is layout only: the game has no exits, do not add it.

## Limits
- Same single sheet (512 x 512, same layers) and same draws: no new texture, material, mesh or draw call. You may rearrange the cells of the sheet; every user of `CELLS_OF` must still match.
- Added triangles at most 2,000 in any of the 38 measured views. PHONE_MED stays <= 90 draws / <= 550,000 triangles (scene without the player's car). Flag off: identical to `main`.
- No work per frame.

## Checks (all required before you report)
Use the CI tool versions (Playwright 1.55.0).
1. `node tools/world2/forest_check.mjs`: all PASS. Add to FO6: every curve warning is outside paving, verge and sight, points the way the bend goes, and each chevron run either has its warnings or a stated reason.
2. `python3 tools/world2/forest_check.py --only budget,off,drive PHONE_MED` (drive with `--all`; `--part i/n` splits it): all PASS.
3. `node tools/test/hw2_lock_check.mjs` and `python3 tools/test/syntax_check.py`: PASS.
4. Screenshots from the driver's view, day and night, of each of the eight sign kinds, committed to `tools/world2/signs_shots/` and linked in the PR, taken in the real game, plus one picture of the whole sheet.
5. Push, open the PR, then **wait until every GitHub CI job is green before reporting** and list each job with its result. A failure you did not cause is reported with the measured number and the limit, not hidden.

State in the PR what you could not check.
