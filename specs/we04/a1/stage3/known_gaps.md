# WE-04A1 Stage 3 — Known Gaps (incl. Stage 2 Carry-over)

1. [Stage 2 carry-over 0a] `ELEV_RING` static collider shape `(237, 20)` top sits at the 8.0 m y-filter boundary (float boundary between Claude's recomputation and Stage 2); threshold-adjacent `y_range` values should be reported to 6 decimals in future checks.
2. [Stage 2 carry-over 0b] Static `Cylinder` shapes remain labeled `CONSERVATIVE_PROXY` (AABB).
3. [Stage 2 carry-over 0c] Stage 2 Rev 2 `commands/04_validate_stage2_r2.log` was 0 bytes due to `tee` buffering; Stage 3 flushes all validator stdout/stderr into non-empty `commands/*.log` files before packaging.
4. `index.html:9624,10260` defines `midtown` only as an unbounded default fallback; roads outside explicit sourced polygons are marked `UNKNOWN` / `CROSSES[...,UNKNOWN]`.
5. `F_ART_OBS` is `NONE` across all 45 roads in A1, so `R-A` receives 0 mm in R04; `BR-1/2/4` in R05 remain `UNKNOWN` without an art audit.
6. Non-`cityInfill` buildings in `WORLD.buildings` do not expose per-building `y` height (`height_m: null` in R05).
