# Claude-impl prompt — T-049: north coast polish — English road signs, denser woods, tall grass

Martin 2026-12-26 after driving `?north=1` on his tablet: "roughly fine", but the road signs are still Chinese, the trees are not dense enough, and it needs finer things such as tall grass to make it richer.
Implementer: Claude-impl, one PR on `claude-impl/T-049-north-polish`. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`. Everything stays behind `?north=1`; flag off identical to main.

## Signs
- Every sign of the north coast in English only, US highway style like the forest signs of T-047 (`js/world2/forest/signs.js`): direction boards (Container Port, Tokyo City, ...), stop signs ("STOP"), the port gate, check-in and exit boards. No Chinese character on any sign mesh. HUD and map names keep their two languages.

## Woods and ground (port bank, coast road, the slopes around the three new roads)
- Clearly denser woods, thickest along the roadside where one drives, in clumps with clearings; at least three tree forms with varied size and tone, so it does not read as copies.
- Tall grass: tufts of real blades (not flat green cards seen edge-on), 0.4–1.1 m, in the verges, on banks and under the trees; with seed heads, a few wild flowers, shrubs and ferns for variety; a light sway in the wind; fades in without popping.
- Nothing on the asphalt, in a sight triangle of a junction or in front of a sign; no collision on grass.

## Limits (measure on the port views and along all three roads, day and night)
- PHONE_MED: scene without the car <= 90 draws (now 81) and <= 550,000 triangles (now 399,149); PHONE_LOW <= 260,000 (now 252,497: there, denser means nearer LODs only); TABLET_MED <= 650,000.
- Instancing; grass only within about 60 m (PHONE_MED), 90 m (tablet, desktop). Memory <= +8 MiB. Frame time at the same views <= +15 % on PHONE_MED; report it.
- If density and a limit conflict, keep the limit and say what was reached.

## Gates
All existing `tools/world2/north_check.{mjs,py}` gates, limits unchanged except the TABLET number above; add: sight and sign visibility with the new planting, grass not on roads. All GitHub CI jobs green before reporting, each listed. Update `tools/world_preview/` if its woods come from the changed plan.

## Report
SHA, gate results, draws / triangles / frame time before and after, before/after pictures at the same poses (three roadside views, port bank, each sign; day and night), residuals, phone URL
`https://martinhsu2010-blip.github.io/Martin-Hsu/?north=1&fps=1`.
