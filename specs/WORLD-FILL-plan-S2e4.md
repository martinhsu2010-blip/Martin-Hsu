# Fill plan for the empty land (S2e-4 proposal, Martin 2026-12-19 "可以")

Status: preview only (`tools/world_preview/world.html`, block "FILL DISTRICTS"); not game content. Centres/radii are in `FILL` in `world.js`. Gaps were found as the largest empty circles on new land (distance to towns, Mount Sol, Bayside, airport, farmland, South Bay city).

| # | District | Centre (x,z) | Radius m | Contents |
|---|---|---|---|---|
| 1 | Hillcrest golf and country club | 460, 980 | 330 | 12 fairways, club house, villa ring road + villas |
| 2 | East Gate new district + Vice University | 500, -260 | 340 | 6 x 5 street grid, mid-rise blocks, campus with lawn |
| 3 | Eastside Works (industrial) | 1860, -760 | 230 | container yard, sheds, tank farm, gantry cranes |
| 4 | Vice Land theme park | 2020, 1580 | 260 | ferris wheel, rides, plaza, car park, ring road |
| 5 | Windridge wind farm | 140, -1420 | 360 | 11 turbines on the north ridge, service track |
| 6 | Vice Speedway | -180, 2010 | 330 | closed circuit, grandstand, paddock, car park |
| 7 | Solar fields | 1180, 220 | 280 | panel rows, substation |
| 8 | Airport cargo park | 220, 1700 | 230 | sheds on a road spine, rail siding |
| 9 | Northfield suburb | 500, -860 | 300 | cul-de-sac streets, houses |
| 10 | Orchards | 1060, -1180 | 200 | tree rows |

Each centre is a node of the rural-lane network (nearest-neighbour lanes). Woodland scatter is suppressed inside every radius. Still empty after this plan: only hills/forest and beaches.
