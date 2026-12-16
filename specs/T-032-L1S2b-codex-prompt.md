# Codex prompt — T-032 L1 S2b: clipmap visual terrain for World 2 (HIGH; start only after Martin's go)

What this is for: World 2 currently draws one flat-shaded placeholder plane. S2b replaces it with the real visual terrain, so Mount Cresta, the coast and the far hills look right on phones. Expected time: about 3-4 h Codex, Claude's review about 1-1.5 h.

Spec: `specs/T-032-L1S2-spec-v1.0.md`.
- **Binding sections:** s7 B2 (clipmap rings, which replaces the s2 tile plan), s8 C1 (alignment and rebuild cost), s8 C2 (camera clamp and sun callback order), s7 B4 (hooks and lock), s7 B5 (leak test, stop rules) and s5 (acceptance).
- **Material:** the s2 material line still applies: procedural vertex-colour splat plus one shared procedural detail texture.
- **Where they differ:** s7/s8 override s2.
- **Terrain source:** the terrain is the released S2a-1 surface (`js/world2/terrain.js`, D-315/D-316). Do not change it.

Task: one PR `codex/T-032-S2b`. Never edit `sw.js` or docs. `index.html` only inside `T032-WORLD2-INSTALL`.

1. **`js/world2/clipmap.js`:**
   - **Rings:** 4 rings of 64 x 64 cells, cell sizes 8/16/32/64 m, one pooled `BufferGeometry` each, so 4 draw calls and 4 geometries.
   - **Snapping:** all rings snap to one shared 64 m grid. Each inner hole overlaps the next finer ring by at least 1 coarse cell.
   - **Data source:** heights, normals and tint come straight from the baked 4 m `grid`, with no bilinear `heightAt` in the builder.
   - **Rebuild budget:** at most one ring is rebuilt per frame (or toroidal strips), inside the shared 3 ms frame budget, collider first.
   - **Skirts:** slope-scaled, cell x slope, clamped 2-16 m.
   - **Shadows:** `receiveShadow` true, `castShadow` false.
   - **Physics:** the mesh never feeds physics.
   - **Placeholder:** remove `placeholder()` from `js/world2/index.js`.
2. **Material:**
   - Vertex-colour splat: grass, dry grass, rock by slope, sand near the waterline, forest floor by height.
   - One 256 px procedural detail texture: textures <= 2 in total, `DETAIL_LAYER` not used.
   - Rock must read clearly on the Cresta rock face (x <= -1370) and the south sea cliff.
3. **Interface (N1):** `surfaceAt(x,z)`, `normalAt(x,z)` and `setTint(x,z,r,color,mix)` for S2c and L2.
4. **C2 callback:**
   - It is a chained `scene.onBeforeRender` for the main camera only.
   - **Sun:** the sun and its target follow the focus terrain height. Call `updateMatrixWorld` on both. This fixes the old sun bug (target y = 0, light at most 175 m).
   - **Camera clamp:** third-person only, `y >= heightAt + 0.6`, then `camera.updateMatrixWorld(true)`.
   - **Install block:** pass `camera`, `sunVector`, `sunLight`, `DETAIL_LAYER`, `showBanner` and `getQuality()` through the install block. `hw2_lock_check.mjs` must pass with the unchanged HASH and zero hunks outside the manifest.
5. **Minimap coast:**
   - `drawLand` uses the `LAND` polygon, but S2a-1 extended the land about 100 m into the sea south-west of the old coast (spec s9.2 item 9).
   - Make the minimap fill follow the baked heights (land = height > 0) at least inside the Cresta area. Keep the cost per minimap draw within today's order.
6. **Checks (CI-binding, per pose x preset, including any reflection pass):**
   - **Budgets:** terrain <= 8 draw calls and 30 k triangles on PHONE_LOW, <= 12 / 40 k on DESKTOP_HIGH; geometries <= 4; heap <= +4 MiB over the H-W2 post-GC baseline; total `world <= legacy`.
   - **Timing:** `W2.updateMs` p95 <= 4 ms and max <= 8 ms; rebuild ms per ring and the per-frame maximum reported.
   - **Leak test:** B5 (a) on a new route of >= 3 km that crosses every ring snap boundary and climbs the summit road.
   - **Regressions:** `mountain_check.mjs`, `accuracy.mjs`, S1 tests, `hw2_check.py` (all 4 profiles, offline list updated if you add modules), and C3/C4 browser checks run locally if `index.html` changes.
7. **Screenshots for Martin (device-binding item):**
   - Poses at the same camera on TABLET_MED and spoofed DESKTOP_HIGH: city, bridge, summit pad looking east, and a view of the rock face and sea cliff from the north-west (about (-1550, 700) looking south-east).
   - Also say whether the creases along x = -905 and the south sea-cliff diagonal are visible.

**Stop rule:** any budget exceeded after two tuning attempts (B5 b), or any S1 / `hw2_check` / `mountain_check` regression: stop, report the gate, the place, the margin and the smallest change. Do not change terrain or gates.

Report back:
- the PR link;
- the budget table (draw calls, triangles, geometries, textures, heap per pose x preset);
- `updateMs` p95/max and rebuild ms;
- the leak test;
- every check with pass/fail;
- the screenshots;
- new files for the runtime-cache list.

Leave the PR as a draft; do not merge.
