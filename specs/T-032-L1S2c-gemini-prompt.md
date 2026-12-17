# Gemini (Antigravity, Stage 3) prompt — T-032 L1 S2c: sea, river and waterfall for World 2 (HIGH; start only after Martin's go)

What this is for: World 2 gets visible water (sea around the island, the Palma river, the waterfall), so the coast and the Mount Cresta sea cliffs read as a coast. Visual only: no swimming or drowning (L6). Expected time: about 3-4 h Gemini, Claude's review about 1.5 h (independent paired measurements included).

**Role and gates (COLLAB v3.9 s4.3, AGENTS.md Gemini section).**
- **Implementer: Gemini, Stage 3** (Martin, 2026-12-17: "好，改交給 Gemini"; spec s9.3 amends s7 B5 (c)). Rendering and `js/world2/` are high-risk, so s4.3 applies in full.
- **Baseline:** `main` at `0d17b4d37fe2a8b1c94f988f5d396b7b4a5140ca` (release vh-2026-12-17-01). Branch `gemini/T-032-S2c` from it; if `main` has moved, rebase and say so.
- **Files you may touch:** `js/world2/water.js` (new), `js/world2/clipmap.js` (shore colour and the `meshHeightAt` helper only), `js/world2/index.js` (install and update hooks, runtime-cache list), `js/world2/base.js` (export `RIVER` only), `index.html` only inside `T032-WORLD2-INSTALL`, and tests in `tools/world2/`.
- **Never edit:** `sw.js`, docs, `specs/`, `.github/` (Claude wires your new tests into CI and releases), `terrain.js`, `cresta-data.js`, any existing test, baseline or threshold (one exception: the offline file list in `hw2_check.py`, item 6).
- **Tests first:** write the new tests (item 7) before the implementation and show that each fails on the baseline for the right reason. Do not relax, delete or reorder any existing test to get a PASS. Claude reads the test diff.
- **Claude's independent checks** (so build for them): paired baseline-vs-PR `renderer.info.render.calls` and triangles per pose on PHONE_LOW and DESKTOP_HIGH (TABLET_MED if needed), `W2.updateMs`, five paired runs, medians reported. Your numbers are reference only.
- **Size:** if the change exceeds about 600 lines of logic (excluding tests and the shader), stop and report so that it can be split.

**Spec.**
- Binding: `specs/T-032-L1S2-spec-v1.0.md` s3, **s7 B3** (overrides s3: no planar reflection on any preset, no `q.water`, `WORLD.oceanMesh` stays null), s8 C3 (b), s7 B4 / B5 and s5.
- Terrain and clipmap are released (D-315, D-319): do not change `terrain.js`, `base.js`, `cresta-data.js` or the gates.

**Facts Claude measured on the released terrain (use them; if your numbers differ, stop and report).**
- **River bed** along the RIVER centreline (`heightFn`):
  - upstream: -1080: 52.0, -990: 48.6, -900: 43.64, -820: 20.46, -740: 6.78, -660: 3.98;
  - downstream: -330: 2.48, -90: 0.58, 30: -0.39, 150: -1.26, 260: -1.91, 360: -2.31, 480: -15.1 (coast).
- **Waterfall** at z about 361: the bed drops from 44.00 (x -886) to 26.00 (x -874), 18 m over 12 m.
- **Below sea level inside the island (the lower river valley, x -16 to 408, z 340 to 600):** 5,203 grid cells (4 m) inside the `LAND` polygon are below 0 m, all along the lower river (x -200 to 480, z 200 to 600). A plain sea plane at y = 0 would flood them.

Task: one draft PR `gemini/T-032-S2c`.

1. **`js/world2/water.js`**
   - **`waterAt(x, z, out)`:** returns `{level, depth, flow:[x,z], kind}` or `null` on dry land, with no allocations (s8 C3 b).
   - **Kinds:** `'sea'` wherever `heightAt < 0`; `'river'` on the item 3 ribbon; `'fall'` on the item 4 cascade.
   - Export `RIVER` from `base.js` if needed (an export only, no formula change).
2. **Sea (ruling D-323: no land mask)**
   - One camera-following mesh in 64 m steps at y = 0, `polygonOffset`. Do not mask by `LAND`: the terrain depth-tests the plane away wherever the ground is above 0 m, so the 5,203 below-zero inland cells (the lower river valley) simply fill as a lagoon of about 0.12 km2, and the Cresta land outside `LAND` stays dry. No water texture and no mask texture: the water texture count on PHONE_LOW is 0.
   - One cheap Fresnel / sky-colour shader on every preset, sun direction, sun colour and time driven from `W2.update`.
3. **River (ruling D-323: draped ribbon, not a raised water level)**
   - Reason: on the frozen terrain the middle river (x -540 to -50) is not a channel (bed 2.5 to 0.6 m above or level with the 2.20 m plain) and the upstream north bank has no wall, so any `bed + 2` water level floats up to 45 m. (Finding: `base.js` line 55 has `ease(900,1020,z)` where the preview has `1 - sstep(900,1020,z)`, so the city mask is 0 and the city is a flat 2.20 m plain. This is a released S1 behaviour that S2a-1 and the phone tests are built on: **do not fix or work around it here**; Claude records it separately.)
   - **Ribbon:** one strip along RIVER from x = -1080 to the first x where the centreline `heightAt` is below 0.05 m (x = -24.5, measured; downstream the sea plane is the water). Fade the ribbon's alpha to 0 over its last 20 m so it does not end in a step above the sea. Sample every 8 m; 3 vertices across, half-width = the flat-floor half-width in `valley()` (12 m, widening to 26 m by x = -600 and 40 m by x = 480, per its `width` formula). Every vertex y = `heightAt(x, z) + 0.25`, so it follows the ground and can never float. Claude measured this along the centreline (x outside the waterfall): the clipmap mesh is at most 0.05 m (8 m ring), 0.21 m (16 m ring) and 0.41 m (32 m ring) above `heightAt`, so the ribbon is never buried within 1 km; the 64 m ring can bury it along 8 % of the length, beyond 1 km, which is accepted. Across the 2 x half-width the ground differs from the centreline by at most 0.015 m.
   - Layer 0, `polygonOffset` (-4, -4), one shared flow-scrolling material without a texture (procedural in the shader), flow direction along the centreline.
4. **Waterfall**
   - A strip on the centreline between x = -890 and x = -870, 2 m steps, same half-width as the river, steeper scroll. **Its y is not `heightAt`:** the 8 m clipmap ring cannot show the 12 m run of the 18 m drop and differs from `heightAt` by up to 3.18 m there (measured, at x = -884), which would bury or float a `heightAt` ribbon. Use y = (height of the ring-0 triangulation at (x, z)) + 0.25, through a small exported helper in `clipmap.js` (e.g. `meshHeightAt(x, z)`: the same 8 m lattice and the same triangle split as `ring()`, values from the 4 m grid). The drop itself is the baked one (about 43.3 to 26.7 m by `heightAt`); never use the analytic 44 / 26.
   - Up to 40 mist sprites on `DETAIL_LAYER` at the base (x about -872), counted in the budget.
5. **Shore**
   - Add a wet-sand / foam band in the clipmap vertex colour by height, -0.8 <= h <= 0.3, inside `clipmap.js` `build()`. Do not use `setTint` for the coast (it loops over every tint per vertex).
   - Keep the `surfaceAt` thresholds consistent with the colour (as in D-318).
6. **Install and robustness (D-320)**
   - Any new install-object field must be optional. With an `index.html` cached before this PR, World 2 must still render.
   - Test this by serving the previous `index.html` with the new modules, as Claude did for D-320.
   - Add `water.js` to the runtime-cache list in `js/world2/index.js`. In `hw2_check.py` you may add **only** `water` to the offline file list (line 301); no other edit to any existing test.
7. **New regression tests** (`tools/world2/water_check.py` and/or `.mjs`; Claude adds them to CI). Each one must be able to fail:
   - **Sea = ground below 0:** for a grid of sampled points, `waterAt` says `'sea'` exactly where `heightAt < 0` (level 0, depth = -heightAt), inside and outside `LAND`; all 5,203 below-zero inland cells are `'sea'`; no point with `heightAt >= 0` is `'sea'`.
   - **Ribbon follows the ground:** every river vertex has y = `heightAt(x, z) + 0.25` within 0.02 m, every waterfall vertex has y = `meshHeightAt(x, z) + 0.25` within 0.02 m and none is below the ring-0 mesh; the strip ends at the first centreline x with `heightAt < 0.05`; half-width matches `valley()`'s `width` within 0.5 m. Report the maximum deviation.
   - **`waterAt`:** returns `null` on dry land, `kind 'sea'` wherever `heightAt < 0` (so (480, 482) is `'sea'`), `'river'` on the ribbon footprint (level = `heightAt` at the centreline + 0.25 and depth 0.5), `'fall'` on the cascade, centreline `heightAt` matches the bed table above at the listed stations (+-0.05 m), zero allocations over 10,000 calls.
   - **Old `index.html`:** serve the previous `index.html` (baseline `0d17b4d`) with the new modules; World 2 must render with zero page errors (D-320).
   - **Budget test:** the water budgets of item 8 per pose x preset (water texture count 0 on PHONE_LOW).
8. **Checks (CI-binding; per pose x preset)**
   - **Water budget:** <= 6 draw calls, <= 8 k triangles and <= 1 texture on PHONE_LOW. Terrain stays 4 draw calls. World 2 total stays `world <= legacy`.
   - **Timing:** `W2.updateMs` p95 <= 4 ms and max <= 8 ms.
   - **Leak test:** B5 (a), now including the water meshes.
   - **Regressions:** `mountain_check.mjs`, `accuracy.mjs`, `clipmap_check.py`, S1 tests and `hw2_check.py` (4 profiles, `WORLD.oceanMesh` null).
   - If `index.html` changes, run the C3/C4 browser checks locally.
9. **Screenshots** (TABLET_MED and spoofed DESKTOP_HIGH, same poses as S2b):
   - city, bridge, summit looking east, south sea cliff, west rock face;
   - two new poses: the waterfall at about (-860, 361) looking west, and the river mouth / lagoon at about (150, 300) looking south-east.

**Tool and CI rules (D-318):**
- Use the CI tool versions (`pip install playwright==1.55.0`).
- Report only after every GitHub CI job on your final head is green, and list each job with its result. Your new tests are not in CI until Claude wires them: run them yourself and attach the output.
- A flaky job that you re-run must be named, with its first failure.

**Stop rule:** any budget exceeded after two tuning attempts, or any regression: stop and report the gate, the place, the margin and the smallest change. Do not change terrain or gates.

Report back:
- the PR link;
- the water budget table per pose x preset;
- `updateMs` and the leak test;
- the lagoon area;
- every check and every CI job with its result;
- the screenshots;
- the old-`index.html` test result;
- the test-first evidence (each new test failing on the baseline);
- new files for the runtime-cache list.

Leave the PR as a draft; do not merge. Do not claim a PASS that you did not run.
