# VICE HORIZON VI — World layout v0.2 (paper layout, T-027 draft). Proposal only; no geometry is authorized.

Date 2026-12-15. Designer: Claude. Replaces v0.1 (never merged). Inputs: WORLD-PLAN s1-s11, T-026/T-026B atlas, ART-DIRECTION, Martin's requests. **3D browser preview (art blockout, not game code): `tools/world_preview/index.html`** — every coordinate below is drawn there. Process: this doc -> Antigravity G0 -> Martin approves -> staged packages.

## 0. What changed from v0.1 (Martin's review of the v0.1 preview)
1. Districts were single-use (all housing or all commerce). v0.2 adds **mixed land use** rules (s4).
2. The city was flat. v0.2 gives the city **terrain**: an old-town hill, a city-park hill, a river valley and a gentle rise from the beach (s5).
3. A **river through the city** with bridges (s6).
4. The elevated road was only a ring. v0.2 has a **freeway network** with 10 interchanges that reach every district (s7).
5. **Mountain roads and the summit** are redesigned: spiral summit road, ridge road loop, gorge road, observatory, cable car (s8).
6. Names copied from other games are removed: the mountain is **Mount Cresta**, the river is the **Palma River**.

## 1. Facts that bound the design (atlas, T-026B)
Ground 3200 x 3200 (x,z -1600..1600), water plane x >= 380, beach x 225..465. Car-reachable area 6.07 km2 reaching the square corners. City grid: avenues x -600..110, cross streets every 120 m z -880..880. Ring road half-width 9 m with 6 ramp pairs 2.8 m apart. Suburb x -1600..-650 z -1020..270. Hill (-620,560) 115 m. Terrain is flat except the hill, so **every landform here is new terrain + colliders + re-placed buildings/roads**, not a re-skin.

## 2. The whole map in one idea
Mountains and forest west (Mount Cresta), the Palma River falls from the mountain through a gorge and waterfall, crosses the city west-east and meets the sea at a marina. North of the river: old town on Palmwood Heights, the CBD inside the ring, Ocean Drive and the resort beach with the pier. South of the river: South Town (housing, shops, school, stadium), Hill Park with the cable car to the summit, Vista Hills villas, Oceanfront Heights on the headland. Suburbs on the western foothills. One drive mountain -> river -> city -> beach -> pier is 8-10 min.

## 3. Boundary
Irregular coast polygon (north ridge, west mountain arc, south bay and headland, east sea with 3 islands); the 3200 square is masked and ringed by horizon silhouettes. No reachable cell within 150 m of the old square corners.

## 4. Mixed land use (rules every content package must follow)
- Each block (about 120 x 120 m) gets a **lead use**; about **70 %** of its parcels follow it, the rest are drawn from the district mix below. No more than 3 consecutive blocks along a street with the same lead use.
- **Avenue frontage**: housing on an avenue becomes shop-house (ground-floor shops). Corner parcels prefer shops/cafes.
- Every point within **400 m walk** of a park or plaza. Gas stations and parking structures near freeway exits.

| District | housing | shop-house | shops | offices | hotels | civic | industry/garage | parks |
|---|---|---|---|---|---|---|---|---|
| Old Town (Palmwood Heights) | 40 | 25 | 8 | 5 | - | 7 | - | 15 |
| CBD | 14 (towers) | - | 14 (podiums) | 48 | 8 | 6 | - | 10 |
| Midtown (north of river) | 34 | 18 | 10 | 14 | - | 4 | 8 | 12 |
| Ocean Drive | 20 | 5 | 22 | - | 45 | - | - | 8 |
| South Town | 38 | 16 | 12 | 6 | - | 8 | 6 | 14 |
| Suburbs | houses on curved streets + neighbourhood centre (shops), school + sports field, park per cluster |

Heights by use: CBD offices 60-210 m, CBD residential towers 40-130 m, mid-rise 12-36 m, old town 8-24 m, hotels 25-70 m (Ocean Drive), shops 6-12 m. Landmarks: City Hall plaza (-60,-100), stadium (-100,760), market hall on the river.

## 5. Terrain in the city
- Base rises from 3 m at the beach edge to about 12 m at the west edge of the grid.
- **Palmwood Heights** (old town): hill centred (-470,-780), +32 m, local streets up to 9-10 % (steep-street views down to the river and CBD); top = lookout park.
- **Hill Park** (-620,560): +45 m park hill, no through roads, cable-car base station.
- South Town swell (-250,780) +10 m; CBD swell (-300,-150) +6 m.
- **River valley**: banks fall from city level to the water over about 95 m; promenades and parks on both banks.
- Limits: avenues <= 6 %, local streets <= 10 %, intersections flattened (<= 2 % across the box), freeway <= 5 %.

## 6. Palma River and bridges
- Source on Mount Cresta's north flank (-1080,380, bed about 52 m) -> **gorge + 18 m waterfall** at x -880 -> leaves the mountain at x -700 (bed 4 m) -> through the city between cross streets 360 and 480 (channel 52 m wide, 80 m at the mouth) -> **marina** at the mouth (about 400,480), south of the pier.
- Bridges: Avenues -240, -120, 0 and 110 (deck about 7 m above water); **landmark cable-stayed bridge on Avenue 0** (70 m pylons, lit at night); footbridge at x -330; freeways F2, F4 and the mountain roads cross on their own decks. Cross streets 360/480 become riverside boulevards (cut where the river takes the line).
- Avenues -600 and -420 still stop at z 300 (Hill Park and F2 lie south of that).

## 7. Freeway network (elevated where it crosses the city, at grade outside)
| Road | Route | Serves |
|---|---|---|
| Ring (rebuilt) | x -600..110, z -600..240, 2+2 lanes, half-width 14 m, ramps >= 12 m apart, 120 m merges | CBD, old town, midtown |
| F2 Western Freeway (N-S) | North-ridge overlook (-640,-1180) -> west edge of city x about -735 -> crosses the river -> Hill Park -> Vista Hills -> Oceanfront Heights (200,1000) | old town, suburbs, river, mountain, south coast |
| F3 Cross-Island Freeway (E-W) | West ridge (-1420,-200) -> suburbs -> F2 -> Ring west (-600,-300) | suburbs, mountain west, ridge road |
| F4 South Spine (N-S) | Ring south (-245,240) -> high bridge over the river -> South Town -> F2 (-285,1060) | South Town, stadium, Heights |
| East spur | Ring east (110,-200) -> Ocean Drive at grade | beach, pier, hotels |

Interchanges (yellow discs in the preview): I1 Ring/F3 west; I2 F2/F3 (suburbs); I3 F2 north (old town); I4 F2 river (gorge road, Hill Park); I5 F2 mountain (summit road); I6 F2/F4 (South Town, Heights); I7 Ring/F4; I8 Ring/east spur (beach); I9 F3 west end (ridge road); I10 Ring north (old town); I11 F2 Vista Hills (Vista Drive). Every district has an exit within about 500 m. All new roads carry the T-026B lane/sidewalk graph schema and pass the clear-width and overlap checks.

## 7b. Street network: connected everywhere, varied blocks (Martin's review of the v0.2 preview)
**Connections** (no dead-end district): Ocean Drive coast road from the north old town to the marina bridge and on to the Heights loop; South Boulevard (z 930) joins every avenue end, Ocean Drive and Vista Drive/I11; river boulevards on both banks; Hill Park road from South Town past the cable-car station to I5; Hill Park bridge from Avenue -420; old-town streets west across F2 into the suburb streets; suburb connector x -1050 down to the gorge road; suburb link west to the Ridge Road; old town north up to the north-ridge overlook; Vista Hills west end on to the campground and the Ridge Road. Every road keeps the T-026B lane/sidewalk graph, so traffic and pedestrians can use the whole loop.
**Block variety** (not all 120 m squares): curved streets in the old town that follow Palmwood Heights; the **Palm Diagonal** (Palmwood lookout -> City Hall roundabout -> pier) cutting triangular blocks and small plazas; **City Hall roundabout**; a **superblock** with a mall and plaza (cross street z -280 removed between Avenues -420 and -240); mid-block lanes (x -330, CBD alleys) making half blocks; river boulevards that follow the river's curve; a **stadium ring** in South Town that interrupts the grid. Buildings turn to face the nearest street.

## 8. Mountain (Mount Cresta, summit about 230 m)
- **Summit Road**: from I5, a spiral of about 2.2 turns climbing round the mountain, average grade about 7 %, 2 lanes, guard rails, lookout pull-outs every about 600 m, one bridge over the gorge.
- **Ridge Road**: scenic loop F3 west end -> west ridge -> summit road; and north from I9 along the west ridge -> quarry -> north-ridge overlook -> F2. Fast sweeping curves (time-trial route).
- **Gorge Road**: I4 west along the river to the waterfall car park and gorge trail.
- **Summit**: observatory dome (lit at night, skyline landmark from the city), radio mast with red beacon, viewing deck and car park facing the city and sea, cafe, **cable car** from Hill Park (4 towers, red cabins).
- **Vista Hills (B2) roads**: entrance Vista Drive from a new F2 interchange **I11** (-625,965); three terraced contour lanes round the mountain at radius 600/520/450 m from the summit (about 10 m wide, gentle grade), joined by two switchback links; villas (with pools) on both sides facing the view; lookout park at the top lane; a link from the top lane up to the Summit Road. NPC/traffic graphs follow the T-026B schema like every other road.
- Downhill dirt trail summit -> Vista Hills (future off-road / bike), campground on the south-west shoulder, forest everywhere above the suburbs.

## 9. Sample journeys (design tests)
1. **Drive**: Vista Hills villa -> Summit Road -> observatory sunset -> Ridge Road -> F3 -> Ring -> east spur -> pier (about 10 min).
2. **Walk**: hotel on Ocean Drive -> beach -> pier -> marina -> river promenade -> landmark bridge (about 8 min).
3. **Chase**: CBD -> Ring -> F4 over the river -> South Town streets -> F2 -> gorge road (bridges, height changes, long sight lines).
A landmark every 300-400 m: Ferris wheel, cable-stayed bridge, CBD towers, observatory, waterfall, stadium, Heights towers.

## 10. What this costs (honest risk)
City terrain + river means **the existing city is rebuilt**, not edited: every road, building base, collider, traffic and pedestrian graph and lamp position moves to new heights; the river cuts the current grid; the ring is rebuilt. Slopes and bridges must be re-checked for vehicle physics, traffic AI and NPC paths. This is the largest task so far.
- **A (edit the base in place)**: one world, no duplicate; but the game is broken until the rebuild is complete, and WE-03/WE-04 locks need a migration approval.
- **Flag first (`?world=2`, recommended)**: the new world is built as a module beside the current one; the current game keeps working; when it passes Martin's phone tests it is promoted to default (= A at the end). Same final result as A, without a long broken period.
- **Split across AIs** after an interface spec (terrain function, road/graph format, parcel format, placement rules): lane 1 terrain + river + boundary (Codex, high risk); lane 2 freeways + interchanges + bridges + graphs (Codex); lane 3 content areas (Gemini, Stage 3): South Town, suburbs, beach/pier/marina, summit; lane 4 lamps/light on the new roads (whoever finishes T-031). One code PR at a time (shared lock); each lane gets its own spec and approval.

## 11. Next steps
1. Martin: look at the preview, confirm or change (river line, mountain place, which freeways, summit content), and choose A or flag-first.
2. Antigravity G0 on this doc.
3. Claude writes the interface spec + S0 spike (can a module replace terrain, water, ground colliders and the road graph?), then the lane specs.
