# T-032 S0 · World 2 feasibility measurements

**STOP under §8.** Measurement base 90e985ec4456d3c01aa5b60c9ecfdb27b23f6f99, D-297, draft v0.1. Headless Chromium 156.0.8078.79 on a shared Linux host with a two-CPU quota. The three profiles ran on the same host. No physical device was measured.

## Stop rules

|§8 limit|Verdict|Observed|
|---|---|---|
|Legacy build bypass ≤ about 15 sites|PASS|11 guarded regions, plus 2 terrain delegates. [Ranges and dependencies](inventory.md)|
|Collider ≤ 1,000 ms desktop and ≤ 3,000 ms PHONE_LOW|FAIL|5,896.3 and 5,680.4 ms|
|heightAt ≤ 5 µs/call|FAIL|Desktop median 11.466 µs, minimum batch 8.814 µs. §3.1 target 2 µs|
|Physics step increase ≤ 25%|PASS|Largest paired change -54.49%|
|§6 budgets after two tuning attempts|FAIL for initial install, two-attempt result unmeasured|Desktop 8,910.9 / 1,500 ms and PHONE_LOW 8,321.9 / 3,000 ms. Zero tuning attempts after independent stop thresholds were exceeded. PHONE_MED 55 FPS and full-world totals unmeasured|

The build count excludes replacing map, HUD, mission, save and place inputs. It does not count an end-to-end integration. No promotion, migration, lane or production change was tested.

## Local prototype diff and method

Playwright intercepted the HTML response in memory. One additional local module exported the preview height and roadH functions from tools/world_preview/main.js lines 4–38. The ?world=2 branch delegated terrainHeight, enabled support probes over the whole surface, guarded the 11 regions and installed 9 PlaneGeometry tiles and 9 static CANNON.Trimesh bodies from the same positions and indices. Extent ±1,620 m on both axes, tile side 1,080 m, 90 × 90 cells per tile, 12 m spacing, 74,529 vertices including seams and 145,800 triangles. One RealisticRaycastVehicle spawned at (110, height+1, 26). The character body remained in the physics world. No flat ground, water, traffic, pedestrians, buildings, road art or city upgrades were installed in World 2.

Desktop GPU string overridden to RTX 4070 for profile detection. Software WebGL with unsafe SwiftShader enabled, 480 × 270 CSS pixels, DPR 1, desktop/iPad/iPhone user agents, fresh pages, service workers blocked. Browser timings include host scheduling and contention from concurrent checks. One startup per profile per world in the paired sample. Install spans synchronous startup at 12431 through the local insertion before 12446, including tree index initialization, excluding imports, earlier data IIFEs, subsequent asset completion and first render. Collider time sums construction and world insertion over nine tiles. Height timing uses five batches of 50,000 calls to the copied function over deterministic x,z samples, including loop and checksum. Preview segNear and river return objects. Allocation rate unmeasured.

## Driving and physics

Harness paused automatic animation. Each run used the first vehicle in CAR mode, 60 settling steps and 180 throttle steps at 1/60 s. Each step updated traffic activation, timed only physicsWorld.step, then updated vehicles, world entities and recycling. STATE.time stayed fixed. Mean step time includes Cannon callbacks. This compares two whole scenes with different populations. It does not isolate collider cost.

|Profile|Install ms|Collider ms|Height µs median|Step ms legacy → prototype|Δ %|
|---|---:|---:|---:|---:|---:|
|DESKTOP_HIGH|8910.9|5896.3|11.466|79.011 → 17.108|-78.35|
|TABLET_MED|20167.8|13316.0|25.776|52.621 → 17.158|-67.39|
|PHONE_LOW|8321.9|5680.4|17.514|43.463 → 19.778|-54.49|

|Profile / world|Bodies|Cars|Startup calls|Drive calls|Calls/s sim|Calls/s wall|Travel z m|
|---|---:|---:|---:|---:|---:|---:|---:|
|DESKTOP_HIGH legacy|700|57|69346|9|3.00|0.59|32.01|
|DESKTOP_HIGH prototype|11|1|0|540|180.00|167.37|32.09|
|TABLET_MED legacy|595|37|60035|15|5.00|1.52|32.01|
|TABLET_MED prototype|11|1|0|540|180.00|168.58|32.09|
|PHONE_LOW legacy|564|27|60028|15|5.00|1.83|32.01|
|PHONE_LOW prototype|11|1|0|540|180.00|144.10|32.09|

[Height audit](calls.json) counts 69 source lines, 81 tokens and 51 direct calls. The driving counter counted actual terrainHeight entries, excluding direct module calls during tile generation. Rates use three simulated seconds and the measured wall duration of the unpaced update loop. Rendered gameplay calls per wall second were not measured. [Inventory](inventory.md) includes every phase, spawn, teleport, mission and save field.

## Rendering

Camera at (x,y+5,z−10) looking at (x,y+1,z+20), y from roadH for the prototype and terrainHeight for legacy. City (110,26), Avenue 0 bridge (0,468), spiral entrance (−720,700). These are camera locations. The separate test decks were added after capture. Renderer counters reset before each frame, autoReset off, postprocessing according to profile. Prototype FPS = 5 frames divided by elapsed wall time after one warm-up per pose, with requestAnimationFrame and one-pixel readback each frame. Static view, no simulation during render. Legacy counters use one submission per pose. Legacy FPS, GPU bytes, process RSS and steady-state memory unmeasured. Heap is performance.memory.usedJSHeapSize, geometry and texture values are Three.js resource counts.

|Profile|Pose|Calls legacy → prototype|Triangles legacy → prototype|Geometry legacy → prototype|Textures legacy → prototype|Heap MiB legacy → prototype|Prototype FPS|
|---|---|---:|---:|---:|---:|---:|---:|
|DESKTOP_HIGH|City|1236 → 95|6364825 → 174555|229 → 33|99 → 22|380.87 → 25.00|0.171|
|DESKTOP_HIGH|Bridge|568 → 51|4878973 → 134035|229 → 33|99 → 22|381.82 → 24.84|0.434|
|DESKTOP_HIGH|Spiral|423 → 49|3509895 → 101635|229 → 34|99 → 22|382.24 → 25.19|0.308|
|TABLET_MED|City|439 → 49|916726 → 86972|189 → 33|58 → 17|146.66 → 28.62|0.602|
|TABLET_MED|Bridge|203 → 27|717630 → 66712|189 → 33|58 → 17|148.61 → 28.74|1.032|
|TABLET_MED|Spiral|144 → 26|616442 → 50512|189 → 34|58 → 17|149.09 → 29.06|0.913|
|PHONE_LOW|City|366 → 27|693234 → 85072|149 → 32|37 → 4|101.19 → 47.88|0.505|
|PHONE_LOW|Bridge|140 → 5|517478 → 64812|149 → 32|37 → 4|102.34 → 44.52|0.818|
|PHONE_LOW|Spiral|81 → 4|416290 → 48612|149 → 33|37 → 4|102.57 → 24.37|1.108|

## Scripted contact runs

Fixed 1/60 s, 220 steps, throttle, no steering, starting 35 m before centre. Independent static Box surfaces 12 × 130 m, thickness 0.5 m. Pitch set by nominal grade. The city and mountain grades are controlled fixtures above the terrain. The river deck is a separate body at Avenue 0. No approach seams or exits traversed. A fall counts steps with chassis origin below the nominal surface before support correction. Snag proxy counts consecutive same-wheel ray hit height changes above 0.3 m. Compression = maximum rest length minus suspension length on confirmed hits. Contacts use raycastResult.hasHit and deck body identity.

|Surface|Grade|Centre x,z|Travel m|Hits / rays|Fall steps|Snags|Max hit Δ m|Max compression m|
|---|---:|---|---:|---:|---:|---:|---:|---:|
|City|10%|-330,-780|39.37|880 / 880|0|0|0.03202|0.07787|
|Mountain|7%|-720,700|40.94|880 / 880|0|0|0.02331|0.07800|
|River|0%|0,468|44.55|880 / 880|0|0|0.00000|0.07812|

All three profiles returned the same fixture results. The initial PHONE_LOW fixture trial recorded zero deck hits before refreshing the transformed boxes' AABBs. Its zero compression values are invalid. The table uses the separate corrected PHONE_LOW run, also recorded in browser.json. It did not replace the paired performance sample.

Two additional PHONE_LOW drives used only the 12 m Trimesh under the preview streets. Average grade is the height difference over a 32 m straight chord divided by 32. Each started 1 m above height with no steering. Stop at 32 m forward projection or 240 steps. Cross-track is relative to that chord. A fall is a chassis origin below preview height before support correction.

|Location|Start x,z|Grade|Steps|Forward m|Max cross-track m|Hits / rays|Fall steps|Snags|Max hit Δ m|Max compression m|
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Old Town|-323.000,-780.430|10.011%|210|32.171|0.072|778 / 840|0|0|0.02848|0.12815|
|Spiral|-1249.098,452.481|6.984%|205|32.293|5.107|752 / 820|0|0|0.01731|0.27617|

## Collider interpolation

[grid.mjs](grid.mjs) captures preview city, suburb, mountain and Vista Hills road paths. Unique 1 m cell centres within a swept half-width, inside LAND, roadH equal to height. Elevated freeways, lifted approaches, footbridge and dirt trail excluded. This is a road footprint proxy. No production World 2 drivable mask exists. Absolute vertical error uses Float32 vertex heights and the PlaneGeometry triangle diagonal, origin (−1620,−1620). Analytical interpolation, no raycast sampling. Worst samples are inside the west land edge with adjacent vertices outside LAND. Preview height switches to −3 m or lower outside the polygon.

|Grid m|Samples|p95 m|Maximum m|Over 0.15 m|Worst x,z|
|---:|---:|---:|---:|---:|---|
|4|594215|0.00491|78.07250|739|−1431.5,842.5|
|8|594215|0.02162|101.24759|2300|−1426.5,867.5|
|12|594215|0.04593|109.24208|5427|−1427.5,862.5|

## Verification scope

PR base 63af417c17b940e84336e081eb52dfdc9bf7f709. The intervening T-031 release changed sw.js and three project records. Git comparison showed identical index.html, js/, tools/ and specs/. Syntax and precache, both i18n checks, HUD, camera, traffic, collision, suburb and urban checks passed. Syntax and camera were repeated on 63af417. Source and grid replay matched the JSON byte for byte.

The unmodified base reached renderer.info.render.frame 40 in a separate PHONE_LOW startup check, with zero page or console errors observed. No offline, real-device, WE-03 lock suite, t023_city_check, live save migration, every-road speed-limit run, bridge transition suite or phone review sheet was measured. The prototype omitted the ordinary animation loop and its HUD, radar and map reads.

## Local commands

From repository root with Node 24.22.3, regenerate the source and grid audits and summarize [browser measurements](browser.json).

```sh
node tools/world2_s0/calls.mjs
node tools/world2_s0/grid.mjs
node tools/world2_s0/summary.mjs
```

Local run commands used for the throwaway harness, with the server in a separate terminal. The temporary files were outside the checkout and are absent from this PR. Browser timings cannot be regenerated from the report files alone.

```sh
python -m http.server 3123 --bind 127.0.0.1
python /tmp/s0/run.py p2 t2 d2 p1 t1 d1
python /tmp/s0/drive.py p2
python /tmp/s0/verify.py
```
