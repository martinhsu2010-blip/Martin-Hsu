# Codex prompt — T-026 World atlas (read-only tooling, LOW risk, can start now)

Repo martinhsu2010-blip/Martin-Hsu. Read `AGENTS.md`, `specs/WORLD-PLAN-v1.0.md`, `specs/we02/district_plan.json`, `specs/we02/masterplan.md`. Branch `codex/T-026-world-atlas`, one PR. **No change to `index.html`, `sw.js`, docs or assets.** Add only `tools/world_atlas/` (scripts) and `specs/world-atlas/` (generated report + SVG/PNG maps are text/SVG only).
Build a headless script (Playwright + the game as in `tools/test/`) that loads the base game and dumps, as JSON + a markdown report + SVG map:
1. `ROAD_NET` roads (avenues, crosses, roundabout, elevated ring, ramps) with widths and lengths; **list every place where road geometry overlaps or runs closer than 6 m** (esp. ring-road interchanges); ring road width vs lane count.
2. Parcels (T-023 704/840), districts, Site A footprint, billboards, landmarks.
3. Terrain height samples on a 20 m grid over x −1300…700, z −1100…1400 (hill, coast, water edge, slopes > 15 %).
4. Free land: areas with slope < 8 %, not road, not parcel, not protected; mark overlap with WE-02 B1 (X −10…490, Z 830…1330), B2 (X −1000…−400, Z 720…1170), B3 (X −740…−240, Z −910…−510).
5. Candidate corridors for X01 (→ AVE −240), H02 (→ AVE −240), a Foothill link to the hill (cx −620, cz 560) with length and max slope.
6. Existing draw-call/triangle budget headroom per preset for DESKTOP/TABLET/PHONE_LOW.
Report facts only; no design decisions. Mark anything you could not measure. Add a CI-free local run command in the report.
