# WE-04A1 Stage 2 — Known Gaps

1. `WORLD.buildings` exposes axis-aligned bounding boxes (`minX/maxX/minZ/maxZ`) without height (`y`) per building; building screening (including `ELEV_RING`) is 2D XZ and labeled `CONSERVATIVE_PROXY` (designer screening only, not clearance approval).
2. `ROAD_NET` does not define explicit total right-of-way corridor widths (`corridor_width_m = null`); 20 m screening is measured from carway half-width, plus sidewalk edge where `sidewalk_width_m` exists (`straight_avenues` 5.0 m, `ribbons` 3.0 m).
3. `MISSION` `RACE` checkpoints and `DELIVERY` destinations are generated dynamically at mission start (`index.html:9298-9310, 9798-9809`); Stage 2 records the exact generators and road constraints.
4. `PHONE_MED`, `TABLET_LOW`, `TABLET_MED`, `DESKTOP_MED`, `IGPU_LOW`, `IGPU_MED` were not separately re-dumped in Stage 2; `TABLET_HIGH` and `IGPU_HIGH` match `PHONE_LOW` building hashes and static collider counts, and `DESKTOP_ULTRA` matches `DESKTOP_HIGH`.
