# Claude-impl prompt — T-050: downtown and old town grow west

Martin 2026-12-26: "grow downtown and the old town westwards"; he saw `specs/T-050-ref/concept.jpg` and chose this direction. His standing wish: buildings must be refined, not modular-looking; no road may be a dead end; roads between cities come last.
Implementer: Claude-impl, **two PRs one after the other**: stage 1 (downtown west) `claude-impl/T-050-1-downtown-west`, stage 2 (uptown and brook park) `claude-impl/T-050-2-uptown`, stage 2 started after stage 1 is merged. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`. Everything behind `?grow=1` (with the default cities); flag off identical to main. The releaser adds new files to PRECACHE: list them in the report.

The concept picture is a sketch: keep its layout and mood, place streets to suit terrain and the existing code. World metres below (+x east, +z south) were measured on main; re-measure and say where you had to differ.

## Stage 1 — downtown west: x -1165..-840, z -640..200 (flat, 2–8 m)
West of it lies the cliff resort (region from x -1170 westward and south of z -700): nothing of the resort changes.
- **Grid**: two new columns of 120 m blocks (street lines x -960 and -1080), continuing downtown's cross streets (z -640, -520, ... 200) without a jog. The sparse or empty cells of downtown's two western columns in these rows are built too, so there is no green gap between old and new.
- **Character**: a red-brick warehouse and loft quarter, 4–9 storeys, clearly different from the glass core: brick piers and arches, tall steel-framed windows, loading docks with canopies, fire escapes, water tanks and plant on roofs, painted wall adverts (English only), ground floors with cafes, breweries and workshops, cobbled service lanes. No two neighbouring fronts alike; corners get their own buildings.
- **Stadium** (the landmark): about 200 m across, in the two-by-two cells around x -960, z -280: an oval bowl with a real facade (ribs, arches, entrance gates), tiered seats, pitch with lines and goals, a partial roof, four floodlight masts, lit at night; a forecourt with ticket booths, banners and trees. One can walk in through a gate and stand on the pitch. Visible from the downtown core.
- **Market square** (one block): stalls with striped awnings, crates, lamps, a clock.
- **West park strip** x -1165..-1080: trees, lawns, paths, benches, and one drive running the whole length that joins the street grid at both ends and in the middle.
- **Old roads**: the country road `west` (-840,-280 to -1100,-270, a dead end) goes; the grid replaces it. `south-west` must end in a junction, not in the grass.

## Stage 2 — uptown and brook park: x -760..-548 (vineyards to -900), z 340..1300
North-east of nothing may change in the old town east of x -548 except the joins.
- **Uptown** (z 560..1300): a hill quarter of the European city, heights as the land is (about 4–30 m; no flattening of the mountain): a church square with a real church (nave, tower, rose window) and fountain, streets radiating from it and two curved ring streets, stucco and stone houses with tiled roofs, shutters, balconies, arcades on the square, stepped alleys. It must read as one city with the old town: same facade quality or better, streets continuing into it (at least four joins).
- **Vineyards and villa road** (x -900..-700, up to about 60 m): vine rows on terraces, dry-stone walls, cypresses, six to ten villas, and a serpentine road that starts and ends on uptown streets (a loop, grade at most 10 %).
- **Brook park** (z 340..560): a brook from the mountain foot into the river above the weir, two stone arch bridges, lawns, willows, paths; a street through the park joins uptown, the old town's quay and downtown's south-west corner. Water behaves like the other water (wading, no driving through bridges or walls); the river and its weir stay as they are.

## For both stages
- Streets: every road ends in a junction or loop; kerbs, markings, signals or stop signs, street furniture, names in English and Chinese on the HUD (signs on meshes English only).
- Collision for buildings, stadium, walls and bridges; floors under feet and wheels; no floating or sunk things; no z-fighting.
- Minimap, map, fast travel (stadium, church square), traffic graph data and pedestrian areas like the neighbouring city; day and night.
- `tools/world_preview/`: the new areas with labels and camera buttons; regenerate the heightmap if heights change.

## Limits (PHONE_MED unless said, day and night, scene without the car)
- Viewpoints inside the new areas that do not look into the old cities: <= 90 draws, <= 550,000 triangles (PHONE_LOW <= 260,000), TABLET_MED <= 650,000.
- Downtown already exceeds these at some views on main: there the new content may add at most 8 draws and 60,000 triangles; report main and branch side by side.
- Streamed like the other cities (slices <= 8 ms, nothing loaded when far); memory <= +40 MiB with the district loaded; frame time at old views <= +10 %; files <= 600 kB per stage.

## Gates
All existing checks unchanged (cbd_check, town_check, road checks, lock, offline). Add `tools/world2/grow_check.{mjs,py}`: flag off byte-identical scene; no dead end; every new street reachable by car from downtown; nothing overlapping a road, another building or the resort region; grades; budgets; enter the stadium and climb the villa road. All GitHub CI jobs green before reporting, each listed.

## Report
SHA, gates, numbers against the limits, pictures (day and night: aerial of each district, six street views, stadium inside and out, church square, villa road, a bridge) next to the concept, what was not reached, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?grow=1&fps=1`.
