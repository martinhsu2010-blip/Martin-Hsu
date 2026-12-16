# T-032 L1 S2 — visual terrain, water, boundary and Mount Cresta reshape — spec v0.1 (Claude draft; HIGH; needs Antigravity G0 + Martin approval; implementer proposed: Codex for S2a/S2b, Gemini optional for S2c art parameters)

Parent: `specs/T-032-world2-spec-v1.2.md` (s3.1-3.2, 3.6, R4 #6, R6, C1-C4), H-W2 (merged, D-304: placeholder mesh + soft limits to be replaced). Martin's device test of `?world=2` after H-W2: normal FPS, no fall-through.

## 1. Mount Cresta: is it big enough? (measured on `baseHeightFn`, 4 m samples)
- **Height 234 m: enough for the skyline** (about 10 deg above the horizon from 1.3 km), but only just; raise to about **280 m**.
- **Footprint and slope are the real problem.** Today: area above 100 m = 0.28 km2, above 150 m = 0.13 km2. Slope on land above 20 m: median 0.42 (23 deg), p90 0.74 (36 deg), max 1.6 (58 deg). Flank slope between the 150 m and 50 m contours is 0.6 (31 deg) on the east side: a 10 m wide road cut across it needs about 3 m cuts on both sides (a trench), and a 7 % spiral of 2.2 turns has to follow the contour for 3.5 km along that wall. Nearly rotationally symmetric: it reads as one cone, not as ridges and spurs.
- Room is limited: the west coast is 330 m from the summit and the city mask begins at x = -845, so the massif can grow only north-south (z 100..1340).
- **Reshape (S2a):** summit about 280 m; massif **elongated north-south** (about 400 m x 760 m sigmas), two secondary spurs and a ridge line that a **hairpin (switchback) road** climbs from the south end, west side stays a **sea cliff**; summit plateau >= 90 m x 90 m flat (observatory, car park, deck); two shoulder benches >= 60 m x 60 m (campground, lookout); the Palma gorge and the 18 m waterfall keep their place. Outside Mount Cresta the existing height function, the city mask and the river bed stay as they are (S1 tests re-run).
- **Measurable gates (CI, `tools/world2/mountain_check.mjs`):** summit >= 270 m; area above 100 m >= 0.45 km2; summit plateau flat within 1.5 m over 90 x 90 m; a **route finder** finds a drivable summit route from the I5 point with length 3.5-5.5 km, grade <= 10 % (average <= 8 %), hairpin radius >= 15 m, curvature elsewhere >= 30 m, **cut/fill depth <= 4 m** against `baseHeightFn`, and the ridge loop of WORLD-LAYOUT s8; terrain slope within 20 m of any road <= 0.55 or flagged for retaining wall; no 4 m step > 1.6 m on the visible flank.
- WORLD-LAYOUT-v0.2 s8 is updated (summit 280 m, hairpin road instead of the 2.2-turn spiral: about 4 km, 7-8 %) in the same PR; the Palma river bed and waterfall heights are rechecked.

## 2. Visual terrain tiles (S2b)
Collider and `heightAt` stay the 4 m grid (unchanged). Visual mesh is separate:
- **Tiles 256 m**, lazily built from the grid, 4 LOD rings by distance: L0 8 m cells (<= 384 m, 2,048 triangles per tile), L1 16 m (<= 896 m), L2 32 m (<= 1,800 m), L3 64 m (to the far plane 2,600 m); **skirts** (1.5 m, down) hide LOD cracks; normals from the 4 m grid so lighting is continuous across LODs.
- Material: **procedural vertex-colour splat** (grass / dry grass / rock by slope, sand near the waterline, forest floor by height) + one shared 256 px tiling detail texture (procedural canvas), no per-tile textures. Road beds and junction boxes are tinted by L2 later through the same vertex colours.
- Budgets (CI-binding, v1.2 R4 #6 stays the ceiling): terrain <= **30 draw calls and 60 k triangles on PHONE_LOW**, <= 45 / 90 k on DESKTOP_HIGH, <= 2 geometries and <= 2 textures shared, heap <= +6 MiB, zero per-frame allocations; tile build <= 3 ms per frame (same budget discipline as the collider streamer, distinct queue); `DETAIL_LAYER` not used for terrain (it must appear in water reflections).
- Replaces the H-W2 placeholder mesh; the visual mesh never feeds physics.

## 3. Water (S2c)
`js/world2/water.js`: `waterAt(x, z)` = data only `{level, depth, flow:[x,z], kind}` for sea (level 0), river (bed + level along RIVER centreline) and waterfall; no gameplay (L6 owns swimming/drowning).
- **Sea:** one plane following the camera in 64 m steps, the existing `Water` shader on DESKTOP_HIGH/TABLET, a flat animated normal-map-free shader on PHONE_LOW/PHONE_MED (no planar reflection); shore foam via a distance-to-coast term baked into the terrain vertex colour.
- **River:** ribbon mesh along the Palma centreline (width from `valley()`), shared flow-scrolling material, banks from the terrain; **waterfall**: 18 m drop mesh + 2 mist sprite emitters (<= 40 sprites on PHONE_LOW).
- Budget: <= 6 draw calls, <= 8 k triangles, <= 1 texture on PHONE_LOW; sea reflection only where `q.water` is enabled.

## 4. Boundary (S2d)
`js/world2/boundary.js`: **horizon ring** (a low-poly silhouette ring of far hills and cloud banks, 1 draw call, fog-matched) so the edge of the land never shows an empty horizon; **soft limits**: beyond LAND + 40 m the player and cars get a velocity clamp plus a camera fade and a "turn back" banner (replaces the H-W2 clamp), sea-floor falloff already exists in `baseHeightFn` (-29.4 m at 160 m offshore).

## 5. Acceptance and stop rules
CI-binding: S1 accuracy/stream/physics tests re-run unchanged on the reshaped terrain (corridor fixture updated for the new Mount Cresta only); `mountain_check` gates above; budgets of s2-s3; zero errors; `hw2_check` still PASS (no `index.html` change; everything through `T032-WORLD2-INSTALL` argument objects, no hunk outside the manifest); leak test (C4 as amended, D-305) including tile and water meshes. Device-binding (Martin): FPS per the v1.2 s6 device rule, plus his yes/no on "the mountain feels big" from three screenshots (city, bridge, summit). Stop: any budget exceeded after one tuning attempt, any S1 test regression, route finder cannot find a road within the gates (then Claude revises the shape, not the gates).

## 6. Process
Claude writes this spec -> Antigravity G0 -> Martin approval -> Codex S2a (reshape + `mountain_check`, small PR, checked first) -> S2b -> S2c -> S2d as separate PRs, one active code PR at a time; Claude reviews each with independent measurements (route finder, triangle counts, screenshots). Time: spec review 30-60 min, S2a about 2 h, S2b 3-4 h, S2c 2-3 h, S2d 1-2 h of Codex; my review about 1 h each. Order may be changed by Martin; S2a first because L2's mountain roads depend on it.
