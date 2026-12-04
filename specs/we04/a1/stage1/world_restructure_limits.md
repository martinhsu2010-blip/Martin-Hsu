# WE-04A1 Stage 1 — World Restructure Limits & Protection Register (R07)

- **Audit BASE**: `4f61a665bd8fc32cead1fa576bd79547fb51da78` (`index.html` SHA-256 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`, `sw.js` SHA-256 `d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329`, `CACHE` `vh-2026-12-02-02`)
- **Evidence Class**: `SOURCE+HISTORICAL` (zero runtime mutations, zero WE-01/WE-02 edits).

## 1. Protected Polygons, Parcels & Decisions
- **Site A (`PROT_SITE_A`, PROTECTED)**: `X[-561, -441]`, `Z[-831, -753]`, area `9,360 m²`. No overlap or demolition authorized.
- **B1 Beach / Promenade & Zero Margin (`PROT_B1_BEACH_PROMENADE_ZERO_MARGIN`)**: Phase 1 R01 has zero margin (`B1_R01_002, B1_R01_004, B1_R01_006, B1_R01_012, B1_R01_020` with `X01 + ENVELOPE_B1_ST_0305`); Phase 1 beach encroachment `0 m²`. `C02` (`224 m²` beach) is second-phase only and **not authorized**.
- **B2 Silhouette & H02 (`PROT_B2_SILHOUETTE_H02`)**: `H02` is the sole verified connection; B2 uses `R05` flat proxy (`R06` unresolved); `H01` is `NOT_FEASIBLE` (135.633% grade).
- **B3 Grid (`PROT_B3_GRID`)**: Phase 2 target 28 is `UNVERIFIED` (25 verified direct parcels; short R01 1, R05 1, R08 1).
- **Excluded / Never Planned**: `AVE_110` (UNVERIFIED optional extension), `C01` (excluded, conflict `B1_R02_005`), `H01` (NOT_FEASIBLE), `U01` (existing road).
- **D-019 Caps & Hard Gaps**: Suburb house caps `210` (non-desktop) / `390` (desktop) at `index.html:5633`; hard city-infill gap rules intact. Cross-device differences must not be normalized.
- **Fast-Travel & Mission Anchors (SOURCE static parse `index.html:10212`)**: 12 `FAST_TRAVEL` entries (`OCEAN, PIER, DOWNTOWN, OLDTOWN, SUBURBS, RING, CHILIAD, MARINA, AIRPORT, CIRCLE, MIDTOWN_W, SHOWCASE_SITE_A`). Full runtime dependency graph deferred to Stage 2 (R03).
- **Road-Dependent Static Collider Grouping**: Sidewalk static boxes (`index.html:6176`), roundabout central island cylinder (`index.html:3580-3582`), elevated deck/rail/barrier box colliders (`index.html:6005-6047`), and terrain heightfield trimesh (`index.html:3631-3683`).

## 2. Candidate Screening Thresholds (Proposal Triage ONLY — NOT Authorized Changes)
- Centerline shift: `0–3 m`
- Building shift: `0–5 m`
- Width change: `±15%` (note G0 C3: existing `avenueHalf=12` [24 m] and `crossHalf=11` [22 m]; concept profiles ROAD-01..06 apply only to new roads / later engineering specs)
- Terrain change: `±0.5 m` (any actual terrain edit requires independent approval regardless of magnitude)
- **No protected overlap, demolition, world-boundary change, or construction is authorized by A1.**

## 3. Unresolved WE-05 & Series Dependencies
- WE-05..WE-09 are not authorized; WE-03 combined streaming benefit stays `PENDING_EVIDENCE` (D-121), F2-C `NOT_RUN` (D-120), budget unpromoted, M4 unruled.
- C3/D/E1/E2 frozen locks require separate maintenance approval before any production bridge (C15).
