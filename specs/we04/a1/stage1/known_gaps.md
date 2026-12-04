# WE-04A1 Stage 1 — Known Gaps & Scope Boundaries

1. **District boundaries (`district = UNKNOWN`)**: Exact district polygons for existing roads are not defined as runtime data structures on `ROAD_NET`; per spec A1-R02, `district` stays `UNKNOWN` rather than guessed.
2. **Corridor width (`corridor_width_m = null`) & cross-street sidewalk widths (`sidewalk_width_m = null`)**: `ROAD_NET` defines carway half-widths (`avenueHalf=12`, `crossHalf=11`, `ribbon.half`, `terrainRoad.half`, `ring.half`, `spur.half`) and avenue/ribbon sidewalk widths (`5.0 m` / `3.0 m`), but does not define an explicit total right-of-way corridor width; unknown widths remain `null`.
3. **Module-scoped constants (`FAST_TRAVEL`, mission anchors)**: Not exposed on `window.__VH`; Stage 1 records `FAST_TRAVEL` IDs via static source parse (`SOURCE`) and defers full runtime dependency mapping to Stage 2 (R03).
4. **Stage 2 / Stage 3 intentionally not run**: R03 (dependency map), R04 (70/30 candidate table), R05 (Midtown West showcase), R06 (X01/H02 desk audit), and NC-A1-07/08/09 are deferred until Claude verifies the Stage 1 denominator.
5. **Headless SwiftShader environment**: All 15 loads ran in Playwright Chromium 140.0.7339.16 (`HEADLESS`); no device FPS or VRAM claims are made.
