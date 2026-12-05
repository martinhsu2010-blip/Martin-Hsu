# WE-04A2 Stage 1 — Canonical World Gap Report (R03)

- **Execution BASE**: `2549a5066fee52f8ed8a00b75237844fca501511` (facts only; no layout selected, no B1/C1 authorization).

## A2 Stage 1 Observed Discrepancies (New Evidence)
- **DISC-01** (`CITY_ORIGINAL`, `L1`, blocks `B1`): Non-DESKTOP (PHONE/TABLET/IGPU) has 64 original buildings vs DESKTOP 150 (blockSpecs lite branch index.html:4403). Needed: Canonical layout policy decision (separate task).
- **DISC-02** (`CITY_INFILL`, `L1`, blocks `B1`): Non-DESKTOP has 776 infill buildings vs DESKTOP 554; of 226 normalized key matches, 173 differ in attributes (172 height_m, 5 semantic_type). Needed: Canonical layout & height policy decision.
- **DISC-03** (`SUBURB_HOUSES`, `L1/L2`, blocks `B1`): Non-DESKTOP has 210 suburb houses vs DESKTOP 390 (D-019 cap at index.html:5633); parcel height_m unexposed (null). Needed: D-019 cap disposition & house height export.
- **DISC-04** (`STATIC_COLLISION`, `L2`, blocks `B1`): Under FREEZE startup all 33 loads are 100% deterministic (37 active pooled trees on non-DESKTOP, 23 on DESKTOP); in live unpaused gameplay TREE_COLLIDERS.active is proximity-driven. Needed: Separate persistent collision definition from runtime residency.
- **DISC-05** (`DISTRICTS`, `L1`, blocks `B1`): HUD radar-zone (index.html:9624-9636) and districtName() (index.html:10251-10261) disagree on old_town / vice_circle / midtown fallback. Needed: Single canonical district boundary spec.

## Inherited A1 Open Notes (D-123, Kept Separate)
- R04 shares are a rule-table artifact, not 70/30 feasibility; R05 top-3 is a lexical tie-break, not suitability.
- A1 6 non-re-dumped presets (PHONE_MED, TABLET_LOW/MED, DESKTOP_MED, IGPU_LOW/MED) are now directly measured in A2 Stage 1 (33 loads).
- A1 raw archives are external (`SOURCE_UNAVAILABLE` in repo); road reconciliation uses in-repo `specs/we04/a1/stage1/road_inventory.json`.
