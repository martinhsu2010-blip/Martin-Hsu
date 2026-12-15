# T-026B graph files

From the repository root, use the dependencies in [the report](out/report.md) and run
`EGL_PLATFORM=surfaceless LP_NUM_THREADS=2 python -B tools/world_atlas/atlas.py --graphs`.
Validate with `python -B tools/world_atlas/check_graphs.py`. The generator refreshes the survey from seeded headless Chromium with `?city=1`, keeping the prior
render section and T-026 layers. Omit `--graphs` for the full atlas including render poses.
The capture instruments only intercepted responses. Files in `out/` use metres,
[x,z] with +z down, six decimal places at most, and zero-based indices.

## Terrain evidence

* `corridors.json` uses WE-01C exact filleted paths for X01/H02. Foothill tests start at
  hillRoad's first point, each suburb road's two ends and the positive-z ends of AVE
  −600 and −420. Each is a radial probe to the unit ellipse of hillBump in scaled
  coordinates ((x−cx)/rx,(z−cz)/rz). No routing or obstacle avoidance is implied.
  For each path segment of length L take ceil(L) equal intervals. `heights` stores
  window.__VH.__th at the first point and then each interval end, sharing vertices.
  `minY`, `maxY`, `maxSlopePct` (100 × largest absolute rise/run), and `at`
  (end of the first peak interval) use unrounded samples. Tiny nonzero values can
  round to zero. Both WE-02 paths lie outside the terrain regions at z ≥ 880.
  Sharp jumps near terrain-road blends deserve inspection before route selection.
* `corridors.svg` plots the sample sequences and desktop B2 deductions.
* `b2.json` lists before, removed and after in m² in application order by profile.
  The first step intersects B2 with the original <8% tile mask. Later steps subtract
  unions of each feature group, counting overlaps only once. See the report for
  exclusions. Tablet and phone share the lite measurements.

## Ground extent

`extents.json` gives live mesh and physics `planes` as [xmin,zmin,xmax,zmax].
The `playable` outline is visible supported ground minus the water rectangle.
`coast` is the water boundary clipped to ground, including the two ends where
the finite water mesh stops. The beach overlaps the water. The physics box
extends beyond visible land and also under the water. This is a dry-land convention.

`reachable` is a polygon with a closed exterior followed by closed holes.
Flood four-neighbour 4 m cell centres from `seed` on AVE 0. Keep a chassis
half-diagonal `radius` inside dry land and away from desktop static collision
boxes (world axis-aligned bounds crossing the 0.4–1.8 m band above local ground),
the island and rotated tree proxies. Reject terrain gradients above 15% using
4 m centred differences of __th in and around terrain regions, matching the
atlas steep-slope screen. This threshold is a planning assumption. Cell sampling
can miss thin barriers or block narrow paths. No steering, wheel contact, moving
traffic, elevated traversal or pier access over water is simulated.

`areaM2` counts whole reached cells. `extremes` gives one centre for each of
min x, max x, min z, max z. `farthest` lists all centres at maximum Euclidean
`distance` from the seed. SVG shows physics in grey, beach in sand, reach in
green, playable outline in navy, water edge in blue and seed/farthest in red.

## Graph topology

In `vehicle.json` and `pedestrian.json`, each `lines` element has a source `road`
in roads.json, signed `offset` along (−tz,tx) for road tangent (tx,tz), and
a `path`. A port [line index, station] locates a point by planar distance along
the exported path. Sort ports per line and join consecutive stations, wrapping
closed lines. A node's `xz` identifies the junction. Ports are projected onto
individual lines, so their coordinates can differ. Multiple pair records at a
multi-road junction share stations or short intervening edges.

Ground nodes use centreline meetings within 0.25 m vertical separation, including
one representative for a shared segment. For disjoint lines, accept a meeting
at the nearest span's midpoint if pavement intersects, the span fits within the
larger half-width and heights agree within tolerance. The roundabout splits
through roads at mid-radius and has four approach nodes. SVG dots mark nodes.

* Vehicle lines run in travel order. Positive offsets follow the source order,
  negative offsets reverse it. Use the game's lateral convention and divide
  width evenly across four lanes for avenues, crosses and ring, ribbon lane
  counts from ROAD_NET, and two lanes on terrain roads. The roundabout uses
  one counterclockwise-in-SVG midline and each spur follows its own point order.
  These are planning lanes. AI routes and markings can use different offsets.
  `ports` permit candidate transfers within a junction. A directed `merge`
  lists source then destination on the nearest forward-compatible lane and
  spur, with lateral `gap`. Turn radii and lane-change legality remain untested.
  `broken` flags rejected ground pairs within 24 m (an avenue width) with
  nearest `edge`, height difference `dy` and `pavementGap`, plus any spur merge
  beyond its half-width. These include possible intentional dead ends.
  `conflicts` carries T-026 sameHeight and rampGap witnesses with road names
  for lookup, using pavement footprints as in the report. SVG uses teal/green
  for forward/reverse, magenta for breaks, red for overlaps and orange for gaps.
* Walking lines are bidirectional. Each node's `arms` holds one port group
  per road. Join opposite ports as a proposed crosswalk and connect arms
  within the junction. The roundabout has only an outer walk. Continuous
  planning strips use 5 m on avenues, 3 m elsewhere, starting at the road
  edge (0.2 m beyond for ribbons). Elevated routes are omitted.
  `tests` by profile report minimum **centred** clear width over the entire
  line, capped at strip width, twice the nearest obstacle distance. `hits`
  gives the worst witness per kind, source array index, nearest walk point
  and number of touching footprints. Use parcel rectangles, rotated house
  and tree boxes, base lamp and signal pole bounding squares, bench, bin
  and parked-car boxes from buildCityDetails and the original meshes.
  These proxies omit replacement mesh detail, kerb cuts and moving obstacles.
  A blockage on the centreline gives zero even if a walker could detour.
  `pass` requires 3 m on avenues and 2.4 m on crosses. Other targets are null.
  Red SVG lines fail either profile. This does not certify built sidewalks.
