# T-026 · World atlas

Run from the repository root with Python 3.12 and Chromium. Install dependencies with
`python -m pip install playwright numpy 'shapely>=2.1' contourpy` and run
`EGL_PLATFORM=surfaceless LP_NUM_THREADS=2 python -B tools/world_atlas/atlas.py`
on Linux with Mesa (omit the environment variables for SwiftShader). If no system Chromium is available,
run `python -m playwright install chromium` first.

[Terrain](terrain.svg) · [Desktop land](desktop.svg) · [Lite land](lite.svg) · [Render counters](render.json)

Coordinates in metres, +x right, +z down. Dashed outlines show WE-02, pink marks the
Site A reserve, purple the ring, orange the spurs and teal the X01/H02 planning lines.
Green on the land maps is the area left after exclusions. SVG outlines simplified
to 0.25 m for display. JSON coordinates rounded to six decimals.

## Terrain and land

[Grid](terrain.json) covers x −1600…600 and z −1100…1400 every 20 m, rows by increasing z.
Height comes from `window.__VH.__th`. Green terrain bands begin at 1, 5, 10, 20,
40, 60, 80 and 100 m. Red marks gradient magnitude above 15% (546
of 13986 nodes, centred differences, one-sided at boundary).
The hill is centred at (−620, 560). Sand colour starts at the task cutoff x=230.
The beach mesh starts at x=225 (|z| ≤ 1100). The water plane starts at x=380.
The terrain function alone does not locate water.

Free area uses 20 m tiles whose maximum bilinear corner grade is strictly below 8%.
Subtract the union of all road footprints including overhead decks, city parcels,
rotated suburb house rectangles, fillCityCoverage protectedAreas, the Site A protection
box and x ≥ 230. Areas in m² are estimates from this surface and the clipped geometry.
The grid can miss sub-tile slopes. Ground support and buildability were not tested.

| Profile | Whole grid | B1 | B2 | B3 |
|---|---:|---:|---:|---:|
| DESKTOP_HIGH | 3,020,300.1 | 112,235.4 | 246,000.0 | 119,234.1 |
| TABLET_MED | 3,064,124.6 | 112,235.4 | 246,000.0 | 123,830.5 |

[Desktop](desktop.json) and [lite](lite.json) contain the ?city=1 parcels, Site A
footprints, houses and protected areas. Tablet and phone dumps matched. district is
the installed assignment, cityDistrict is evaluated at the parcel centre.
Billboard is the runtime noRoof flag. Indices are zero-based.

- DESKTOP_HIGH · 704 parcels {'OLD': 204, 'MID': 296, 'CBD': 186, 'HOTEL': 18}, billboards [18, 41, 98, 129], 390 houses

- TABLET_MED · 840 parcels {'OLD': 276, 'MID': 327, 'CBD': 225, 'HOTEL': 12}, billboards [6, 16, 37, 49], 210 houses

- PHONE_LOW · 840 parcels {'OLD': 276, 'MID': 327, 'CBD': 225, 'HOTEL': 12}, billboards [6, 16, 37, 49], 210 houses

## Corridors

[Profiles](corridors.json) ([SVG](corridors.svg)) use WE-01C build_centerline including fillets. Grades are
absolute height changes per horizontal distance at ≤1 m steps. Contacts use the
WE-01C corridor half-width and round caps against the same exclusions as land.
They include endpoint connections and rotated tree trunk proxies from TREE_COLLIDERS
(lot dumps retain only trunks reaching the corridor latitude range or farther along +z).
Foothill probes run radially from live road ends to the hillBump ellipse.
They measure terrain only. See [graph methods](../GRAPH-SCHEMA.md) for assumptions,
[B2 arithmetic](b2.json), [reach](extents.svg), [walks](pedestrian.svg) and [lanes](vehicle.svg).

| Path | Length m | Peak grade % | Contacts |
|---|---:|---:|---|
| X01 | 362.908 | 0.000 | AVE -240, Cross 880 |
| H02 | 597.306 | 0.000 | AVE -240, Cross 880 |
| Foothill hillRoad start | 76.041 | 0.000 | unmeasured |
| Foothill SUBURB MAIN start | 560.278 | 0.000 | unmeasured |
| Foothill SUBURB MAIN end | 846.119 | 266.868 | unmeasured |
| Foothill MAPLE AVE start | 800.218 | 0.000 | unmeasured |
| Foothill MAPLE AVE end | 717.291 | 54.729 | unmeasured |
| Foothill HILLCREST LOOP start | 637.747 | 39.205 | unmeasured |
| Foothill HILLCREST LOOP end | 846.852 | 265.141 | unmeasured |
| Foothill VALLEY LOOP start | 769.934 | 86.849 | unmeasured |
| Foothill VALLEY LOOP end | 815.710 | 156.396 | unmeasured |
| Foothill AVE -600 end | 20.581 | 8.988 | unmeasured |
| Foothill AVE -420 end | 75.235 | 14.708 | unmeasured |

## Roads

[Inventory](roads.json) uses paved cross extents and plan centreline lengths,
including the closing ring segment. The roundabout uses its mid-radius.
The ring half-width is 9 m. createHighwayTexture(2, true)
marks two lanes per direction, 4.5 m gross per lane before divider and shoulders.
ROAD_NET has one ring traffic route per direction.

[Conflict candidates](conflicts.json) count connected overlap patches per pair.
Roads are flat-ended centreline buffers. A 1 m lattice plus one interior point
per patch samples linear centreline y at nearest station, zero for flat streets.
Banking, paint offsets, slab thickness, self-crossings and between-sample extrema
are unmeasured. Design intent cannot be inferred for remaining junctions.

- 33 equal-height candidates (tolerance 1e−8 m), excluding
  avenue × cross, roundabout approaches and ramp taperS. In this build taperS spans
  each whole spur. This exclusion only applies to equal-height results.
  Pavement overlaps without a centreline meeting in the patch (1 µm tolerance)
  were found for Cross 360 × COASTAL HWY.
- 6 spur pairs with plan edge gap below 6 m.
- 41 patches with sampled 0 < |Δy| < 5 m above tolerance,
  including ramp approaches. Each record gives a minimum witness and maximum in band.

| Spur | Neighbour | Gap m |
|---|---|---:|
| NORTH OFF + | NORTH ON - | 2.802 |
| NORTH ON + | NORTH OFF - | 2.802 |
| WEST OFF + | WEST ON - | 2.802 |
| WEST ON + | WEST OFF - | 2.802 |
| SOUTH OFF + | SOUTH ON - | 2.802 |
| SOUTH ON + | SOUTH OFF - | 2.802 |

| Road | Width m | Length m |
|---|---:|---:|
| AVE -600 | 24 | 1192.00 |
| AVE -420 | 24 | 1192.00 |
| AVE -240 | 24 | 1784.00 |
| AVE -120 | 24 | 1784.00 |
| AVE 0 | 24 | 1784.00 |
| AVE 110 | 24 | 1784.00 |
| Cross -880 | 22 | 845.00 |
| Cross -720 | 22 | 845.00 |
| Cross -600 | 22 | 845.00 |
| Cross -480 | 22 | 845.00 |
| Cross -360 | 22 | 845.00 |
| Cross -240 | 22 | 845.00 |
| Cross -120 | 22 | 845.00 |
| Cross 0 | 22 | 845.00 |
| Cross 120 | 22 | 845.00 |
| Cross 240 | 22 | 845.00 |
| Cross 360 | 22 | 565.00 |
| Cross 480 | 22 | 565.00 |
| Cross 600 | 22 | 565.00 |
| Cross 720 | 22 | 565.00 |
| Cross 880 | 22 | 565.00 |
| COASTAL HWY | 17 | 1792.51 |
| VICE BROADWAY | 18 | 802.46 |
| SUNSET DIAGONAL | 18 | 601.34 |
| hillRoad | 15 | 1367.64 |
| SUBURB MAIN | 13 | 767.57 |
| MAPLE AVE | 13 | 569.26 |
| HILLCREST LOOP | 13 | 755.47 |
| VALLEY LOOP | 13 | 836.87 |
| CHILIAD LINK A | 13 | 78.03 |
| CHILIAD LINK B | 13 | 102.02 |
| ring | 18 | 3017.49 |
| NORTH OFF + | 7.6 | 211.22 |
| NORTH ON + | 7.6 | 211.22 |
| NORTH OFF - | 7.6 | 211.22 |
| NORTH ON - | 7.6 | 211.22 |
| WEST OFF + | 7.6 | 211.22 |
| WEST ON + | 7.6 | 211.22 |
| WEST OFF - | 7.6 | 211.22 |
| WEST ON - | 7.6 | 211.22 |
| SOUTH OFF + | 7.6 | 211.22 |
| SOUTH ON + | 7.6 | 211.22 |
| SOUTH OFF - | 7.6 | 211.22 |
| SOUTH ON - | 7.6 | 211.22 |
| roundabout | 12 | 138.23 |

## Headless rendering

Chromium 156.0.8078.79, T-023 seed 5019, spoofed desktop GPU, pauseRender=true.
Each profile reuses the 11 base T-023 poses and three z-min edge views aimed
at region centres. [Raw data](render.json) records camera positions and targets,
renderer.info.render calls and triangles after a warm-up draw and reset,
and renderer.info.memory geometries and textures at each pose in sequence.
T-023 capture uses 1024×768 and includes active passes. Resource counts can
depend on browser and load order. No device FPS, offline or capacity estimates.
