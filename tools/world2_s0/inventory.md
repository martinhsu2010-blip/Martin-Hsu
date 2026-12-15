# S0 source inventory

Base 90e985ec4456d3c01aa5b60c9ecfdb27b23f6f99. Inclusive index.html lines unless a path is given. **gate** means skippable with the world flag (including descendants of a skipped caller), **replace** means an equivalent input or behavior is required by §3–4, **shared** means the existing mechanism can consume those inputs. Ranges overlap where data and consumers share a function.

## Legacy build boundary

11 conditional regions in the local build. One site means one contiguous guarded region regardless of the number of calls inside. No individual callee counted twice.

|Site|Lines|Class|Inputs and effect|
|---|---|---|---|
|1|2025–2031|gate|MAT_GROUND, flat Box top y=0, 4800 m square|
|2|2876–2945|gate|RIBBON_DEFS controls, curve samples, hill bump → ribbons and banked switchback|
|3|2993–3044|gate|grid, ribbons, lane offsets and rounded corners → base loops|
|4|3090–3099|gate|hillRoad, suburb controls, baseTerrain → terrainRoads and two links|
|5|3142–3211|gate|elevH, ring path, ramp stations → ring and spurs|
|6|3228–3274|gate|ring, suburb, terrain heights → additional routes|
|7|3406–3417|gate|road triangle index and route samples → trafficLegal|
|8|7598|gate|spawnNPCPedestrians, DENSITY|
|9|9004–9008|gate|five unconditional instanceMatrix writes after empty props loop. First trial threw on null at 9004|
|10|12431–12444|gate|world, crosswalks, trees, depots, details, batch, Site A, layer pass, PH assets, vehicles|
|11|15662–15696|gate|house and city query installs, Site A footprints, roofs, roads, optional lighting|

Two additional delegate sites at 3063 and 3121. Prototype installation immediately follows the startup block. Flag binding and measurement probes excluded. The 11 count covers skipping legacy construction only. It excludes replacement of game features below. The harness did not run the ordinary HUD/map loop. In particular 9657, 10177 and 10339 read ring/spurs omitted by site 5.

## World producers and consumers

|Lines|Class|Block and dependencies|
|---|---|---|
|691–716,1654–1679,1698–1712,9245–9258,10743–10766|shared|vh_save parse, language, progression, purchases and JSON write|
|1654–1657,1676–1679,7581|replace|world discriminator and spawn fallback (§4), absent at base|
|1191–1200,1351–1378,10904–10932|replace|10 hard-coded destination button IDs and 4 exploration cards, dispatched via 10725 and card selector|
|1563–1651,1912–2024|shared|profile/density, physics world, cityBlock broadphase, materials and contacts|
|2088,7581|replace|initial camera and character coordinates|
|2217–2242,2246–2304,2305–2536|shared|WORLD arrays, sky, time and quality, optional ocean uniforms, lighting and windows|
|2537–2651,2663–2759|shared|procedural textures, static boxes and ramp collision/geometry from dimensions and profiles|
|2761–2770,3047,3059–3062,3141|replace|ROAD_NET grid, circle, hill, suburb, regions, elevated height and route containers|
|2773–2857,2948–2992|shared|Catmull-Rom samples, nearest segments, grid/ribbon exclusions, route math on supplied polylines|
|2858–2874,3048–3056,3063–3089,3101–3139|replace|hillBump + suburbBump → baseTerrain, region bounds, road grade, nearest road and terrainHeight blend|
|3213–3226,3279–3405|replace|elevated exclusions, surface triangles and legality checks tied to grid, ribbons, suburb and ring|
|3420–3493|shared|road textures and ribbon geometry from width and sampled heights|
|3494–3590|gate|ribbon asphalt and walks, roundabout island, fountain, collision and palms from ROAD_NET|
|3591–3683|gate|region heights → splat material, terrain mesh, camera blockers, matching Trimesh, hill 6 m and suburb 8/10 m|
|3684–3799|gate|terrain strips, guard posts, slope-filtered forest, station, lookout and mast from hillRoad and summit|
|3800–3818,3819–3965|gate|pocket parks and palm assets used by legacy placement|
|3966–4025,5139–5186|shared|GLTF simplification, instancing, curtain textures and box UV helpers|
|4026–4393|gate|facade bake, placement, LOD and PH replacement on legacy buildings and prop transforms|
|4394–4465,4466–4710|gate|district and lot rules, street trees, road envelope, infill from grid and clearance|
|4710–4852,4853–4999,5000–5138|gate|coverage collisions, sidewalk parks, facade batches, Midtown pilots and infill using parcels, walls, windows|
|5187–5215|replace|tree placement, exclusion and terrain embed on relocated trees|
|5216–5423,5424–5530|shared|leaf/bark assets and instances from TREES, trunk cells selected by player and moving bodies|
|5531–5669,5670–5821,5822–5865|gate|suburb houses, proxies, quotas, verges, slope-tested trees from suburb roads and terrain|
|5866–5936,5937–6085|gate|strip geometry, freeway decks, barriers, pillars and collision from ring and ramps|
|6086–6109,6110–6153|gate|ground, beach, Water normal, WORLD.oceanMesh at (1180,0.06,0) and two coast walls at x=398, z=±560|
|6154–6230|gate|avenues, segmented sidewalks, cross streets, intersections, road and elevated builders|
|6231–6468,6469–6598,6599–6633|gate|grid buildings, infill, roofs, windows, night shader, roof equipment, palms and lamps|
|6634–6678,6679–6735,6736–6810,6811–6830|gate|fixed boardwalk, pier, arch, coaster curve, tower, carousel, arcade and Ferris wheel|
|6831–6869,6870–6895,6896–6925|gate|overpass and approaches, marina and yachts, airport and radar dish from fixed transforms|
|6926–6956,6957–7051,7052–7071|gate|ramp table → jumps, dynamic crates/barrels/cones from density, reward crates from SAVE indices|
|7072–7122,7123–7272,7301–7357|gate|Midtown crossings, signals, seating, bins, parking, roof signs and texture swaps from legacy lots|
|7273–7300,8946–9003,9010–9012,9050–9065|shared|light updates, optional ride and water animation, yacht and prop loops, crate collection|
|7358–7533,7548–7580,7599–7643|shared|capsule bodies, character visuals, animation and collisions using physics and pedestrian list|
|7534–7547,7584–7597,9013–9049|replace|foot support uses zero floor, NPC lanes, homeX, reversal limits and recovery y|
|7644–7823,7824–8387|shared|vehicle FX, assets, chassis and wheel setup given spawn config, default coordinates at 7871|
|8388–8489,8490–8511,8512–8765|shared|route following, three terrain support probes, drive and chase on current bodies and routes|
|8710,8766–8797,9066–9133,9161–9205|replace|pursuit reset, player/AI/police spawns, car creation and exit offsets|
|8798–8939|shared|Ferrari asset loading and simplification on vehicle list|
|2653–2662,9317–9369,12424–12429|replace|mission starts, checkpoints, fixed marker elevation, route 0 and STUNT teleport|
|9370–9409,9410–9449,9495–9627|shared|progress and rewards, teleport, active pose, camera and sun using blockers and destination height|
|9655–9682,10282–10293|replace|HUD zone tests and map district labels use old thresholds|
|9728–9789,9841–9907|shared|jump markers, best distances, delivery state, timing and rewards from anchors|
|9790–9840|replace|depot table, road snap and randomized destination bounds|
|9908–9943,9944–10055,10056–10117|shared|overlay icons, traffic activation, slot search, recycle and diagnostics on routes and trafficLegal|
|10118–10240,10241–10281,10297–10400|replace|radar, travel table, snap, map land, beach, roads, icons and initial centre|
|10294–10296,10401–10535,10725|shared|projection, selection, travel dispatch, waypoint beam and controls using travel data. Site A delivery exception at 10420|
|10933–10991|shared|static batching with dynamic object exclusions|
|10992–11254,11255–11761,11762–12359|gate|Site A asphalt x=−551…−451, z=−795…−785 and walks, A polygon 11167 and B curved rectangle 11184, facade maps, near geometry and LOD|
|12360–12422,12445–12447,12737–12778|shared|body debug, tree index, input/map setup, simulation and render dispatch with required consumer data|
|12464–12679,12781–13499|shared|diagnostics and WE03 registries from scene, physics and profile|
|13500–13934,13935–14130,14131–14737|shared|opt-in WE03 fixture, scripted poses, visuals and LOD from canonical objects, terrain and camera|
|14738–15151,15152–15363,15364–15661|shared|WE03 collision descriptors, scheduling and arrival checks from fixtures, body bounds and heights|

## Optional modules

|File and lines|Class|Block and dependencies|
|---|---|---|
|js/city/index.js 1–46,47–64|replace|type and install inputs, house exclusion, BLOCK_X/Z, WORLD.roofs and cityInfill → parcels and boards|
|65–634,635–695|shared|procedural kit emitters, facade materials, cells and mesh batches from type and dimensions|
|696–786|replace|nearest road and orientation from avenues, crosses and ribbons, parcel transforms|
|787–949|shared|details, distance LOD and visibility packing from camera and parcel cells|
|950–1068|gate|legacy mesh filtering and remnants using footprints, board roofs, camera blockers and scene|
|1069–1171|shared|visibility, rollback, beforeRender, kit and light attachment from city API|
|js/kit/index.js 1–65,66–154,155–195|shared|part pools, layout using parcels, roadNear and sites, assembly and asset load|
|196–282,283–335,336–378|shared|facade swap using remnants, parcel indexing, attach, camera update and disposal|
|js/site-a-v2.js 1–51,52–210,211–360|gate|hide originals, local facade helpers, apartments and offices on Site A polygons|
|361–387,388–552,553–562|gate|fixed street props, texture/batch generation and night sync using site and profile|

## Height references

[calls.json](calls.json) gives all 69 matching lines, 81 tokens and 51 literal calls. The declaration at 3121 and comment at 14772 both contain the spelling with a parenthesis. The remaining non-call tokens are parameter bindings, exports or forwarded callbacks. An indirect replay call uses terrainFn at 13982. No terrainHeight token occurs in the three external files.

- Startup calls cover extra routes, legality, terrain vertices, post/forest/summit placement, relocated trees, suburb lots/verges, depots and Site A surfaces. Site A alone accounts for 18 calls across 12 lines.
- 7534 runs once per on-foot player update (7505 returns in CAR). NPC pedestrians use homeX and z limits at 9013–9049, with zero direct calls. At 8497 player and NPC vehicles probe centre and ±1.9 m if visible, unfrozen and inTerrainRegion with 5 m margin. Three calls per qualifying update. Legacy city driving can miss both regions.
- 8395 runs at AI placement, including spawn and recycling, only for missing route y. 10076 runs for eligible recycle candidates without y, up to 64 attempts per checked car every 1.2 s. Legality is written at 3413 and narrowed at 6080, read at 10037 and 10073.
- 9413, 9837, 10250 and 10443 serve teleport, delivery selection, summit and waypoint events. 13886, 14281, 14775, 15405 and 15412 are opt-in fixture and arrival calls.

## Fixed places and persistence

Coordinates below are (x,z) in metres. Initial camera (98,6,12) in xyz, player (98,22), cars (103,26), (235,10), (-45,12), hidden police (-600,-400) and (-600,-425). Vehicle constructor uses x || 103, z || 26, y=1.15. Summon adds (3.5,3.5), exit adds (-3.2,0), y+0.6. Police reset (-600,1,-400) in xyz, pursuit spawn offsets (±12,-52 or -66) at y=1.4, catch-up 70 m behind at y=1.2. Pedestrians start x cycling 95.5,124.5,14.5,-14.5 and z=-220+28i, reverse at ±280.

|FAST_TRAVEL 10243–10256|x,z|Heading degrees|Explicit y|
|---|---|---:|---|
|OCEAN|110,20|0|—|
|PIER|242,0|0|—|
|DOWNTOWN|-60,0|0|—|
|OLDTOWN|-120,-540|0|—|
|SUBURBS|-1060,-238|-90|—|
|RING|104.8,-100|0|11.8|
|CHILIAD|-605,555|145|terrain+1.8|
|MARINA|220,340|0|—|
|AIRPORT|-420,-200|0|—|
|CIRCLE|-240,-60|180|—|
|MIDTOWN_W|-235,-300|-90|—|
|SHOWCASE_SITE_A|-501,-790|0|—|

At 9413 explicit y loses 1.8, otherwise ground = terrainHeight. Car adds 1.35, foot adds 1.2. Map centre (-300,-100), scale 0.35. Radar beach x=235…365, sea x=365…865, both z=±950. Map land starts x=−1700, beach x=235…365, sea x=365…2000, z=±1200. Snap uses avenue x+5, cross z−5 and alternate ribbon/terrain samples within 260 m. No elevated deck lookup there.

- RACE uses the nearest route 0 index plus round(length × k / 8.4), k=1…8. DRIFT has no checkpoints. STUNT starts (-420,-345), then AP1–3. Marker y=4. Jump IDs at 6929–6935 are DT (-60,-15), AP1 (-420,-215), AP2 (-420,-55), AP3 (-420,100), N0 (0,640), M600 (-150,600), OT (-330,-720).
- Six depot seeds at 9793–9799 are PORT (236,-40), CBD (-120,60), OLD (-120,-660), AIR (-480,-240), SUB (-900,-245), NORTH (60,720). Each snaps to a road. Delivery samples x in [-1350,225), z in [-880,880), 60 tries, distance 320–1500 m, ≥60 m from depots.
- 15 crate IDs 0–14 map to x=110/0/−420 for i<8/8–11/12–14 and z=−210+65(i mod 8), y=1.8.
- vh_save carries cash (default 3500), upgrade (1), owned[], jumps{} by ID, deliveries (0), collectedCrates[] by index, rewardCooldowns{} by key and language. No position, heading, active mission, waypoint or world is written by the base. §4 requires world: 2 for World 2 and default spawn when loaded flag-off. Old saves lack the field. No remapping of jump IDs or crate indices is specified. Camera and quality settings use vh_settings.
