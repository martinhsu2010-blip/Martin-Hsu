# World layout v0.3 — merged island (proposal, Claude, 2026-12-18)

What this is for: v0.2 laid out only the old 7 km² island. The island is now 19.7 km²; this fixes what each new area is *for* and joins it to the v0.2 layout (Martin chose "resort/countryside + a second city", with an airport, a lighthouse with a coastal highway, and a Dubai-style city on the south bay). Preview: `tools/world_preview/world.html` (old v0.2 layout drawn on the game heightmap + all new areas). Heights come from `tools/world2/relief_proto.mjs`. Art/design only; not game code.

## Old island (unchanged, v0.2)
Districts, freeways F1-F4 / ring, interchanges I1-I11, Mount Cresta, river, Palma lagoon: see `WORLD-LAYOUT-v0.2.md`. `index.html` (the v0.2 page) stays as the old-island-only proposal.

## New areas (z+ = south)
| Area | Where | Terrain (relief_proto) | Use |
|---|---|---|---|
| **Airport** | x 1130-1470, z 520-2180 | flat platform 7.0 m | runway 1500 m (N-S, x 1300), taxiway, terminal + apron, control tower, 9 hangars, cargo sheds, car parks; entrances: South-East Link (I13) and north entrance from the East Expressway |
| **South Bay waterfront city** ("Marina Crescent") | north shore of the South Bay, centre (900,3200), shore r = 0.75 of 700 x 440 m | platform 4.5 m (x 260-1540, z 2520-2820) + bay carve 0.195 km² | Dubai-style: corniche, boulevard and three avenue arcs with radial streets, three skyline rows (120-300 m at the centre falling to low-rise at both ends), beachfront hotels, piers, two resort islands (no landmark hotel), parks; Airport Road ends at I14 |
| **Bayside resort** | south and west shores of the east bay (2540,300) | east bay 0.083 km² | beach hotels, shops, houses with pools, pier, ring street; East Expressway ends at I15 |
| **Lighthouse + coastal highway** | cape (2290,-1540); highway 150 m inland around the whole new coast | 26 m cape | lighthouse, keeper house, spur road; coastal highway (two lanes, yellow) skipping the old island and the South Bay frontage |
| **Mount Sol estates** | Mount Sol (1450,-420), 97 m | hill | three hillside contour lanes with villas and pools on the south face, link road from the East Expressway, summit chapel |
| **Countryside** | east plain x 1480-2380, z 520-2020, South-east Down (1980,1780) | rolling 0-12 m | ~200 fields in three crops, farms, silos, dirt roads, vineyards on the Down |
| **Northern wilds** | north of z -1350, Knoll (-250,-2080), ridge (408,-2132), Ridge End (1750,-1700) | hills + 35 m ridge | forest, loop track from the old Northern ridge look-out to the lighthouse, two huts; no paved roads |
| **Second river** | (1650,-380) to the east bay | valley 997 m | terrain only now; water in S2e-3 |

## Roads added
East Expressway (26 m, extends the F-network east spur from (225,-190) via I12 (1000,-40) to I15 (2250,300)); South-East Link (24 m, old island (330,1000) to airport terminal, I13 (1160,1340)); Airport Road (16 m, terminal to I14 (900,2540) at the city); airport north entrance; coastal highway; Mount Sol lanes; farm and wild tracks. Interchange numbers continue from I11.

## Revision 2 (Martin: connect regions by freeway, no empty land, small towns, country lanes)
- **Freeway loop around the island (pink, 26 m):** F5 East Coast Highway (lighthouse I16 to I15 over river 2), F6 North Link (old island I10 to lighthouse), F7 South-East Loop (I15 to the city's east end I17), F8 South-West Link (city west end I18 to F4/I6), plus the East Expressway, Airport Road (now a freeway), the Sol Village spur. Every region touches one.
- **13 small towns** (main street, two parallel streets, three cross streets, centre of 2-storey shops, houses outside, church and green): Northgate, Knoll, Capeside (fishing village by the lighthouse), Ridgeview, Sol Village, Midvale, Riverside, Eastfield, Downside, Southgate, West Rise, Airport Town, Lowfield. Fields are kept out of the towns.
- **Country lanes (tan, 7 m):** every town and place is joined to its two nearest neighbours by a curved lane, cut where it would touch water.
- Size: the island stays 19.7 km² for now; if it still feels empty in the game, shrink it by moving the polygon edges inward (a base.js change, new S2e task), not by deleting the new content.

## Not done / to confirm with Martin
Cargo harbour, industrial zone and race track were not chosen (the airport carries the cargo sheds). Roads here are art only; L2 builds the real road graph. Buildings are blockouts, not game assets.

## Revision 3 (Martin: too much empty land, shrink the island)
The island shrinks from 19.7 to 13.9 km² (new land 14 to 8.1 km²; polygon `NEWPOLY` in `tools/world2/relief_proto.mjs`; the old island stays identical). All new areas moved inward and were resized: airport runway 1100 m at x 1050, South Bay city on a 600 x 400 m bay at (900,2500), Mount Sol (1236,-420) 68 m, east bay (2090,300), lighthouse (1740,-1560); hills lowered about 20 % to keep slopes drivable. Towns: 15 (added Plainview, Farmgate, Foothill; Lowfield removed). Preview reads the same `island_s2e2.bin`.

## Future fill (Martin 2026-12-18)
The land that is still open after revision 3 (central plain, parts of the north and the strip between the old island and the airport) stays empty for now and is filled in later passes (more towns, parks, industry) once the terrain is in the game.
