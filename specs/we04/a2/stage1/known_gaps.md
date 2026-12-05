# WE-04A2 Stage 1 — Known Gaps (Rev 2)

1. `WORLD.suburbHouses` does not expose per-house building height (`height_m: null`).
2. `WORLD.showcaseSiteA` does not expose buildingA/buildingB heights directly on the handle (`height_m: null`).
3. [EXPLICIT SPEC DEVIATION — F3] `STREET_FIXTURES` (`WORLD.lampPositions`, 98 deterministic entries at `index.html:6600-6620`; `WORLD.poleInst`, `WORLD.bulbInst`; billboards=0) has 0 per-record entries in the 33 Stage 1 `world_inventory/*.json` dumps because `extract_a2_s1.py` filtered `scene` meshes by `o.name` while `poleInst`/`bulbInst` have empty names. Full per-instance lamp/fixture accounting is deferred to Stage 2 (R05).
4. [RECONCILED — F4] `STATIC_COLLISION` repeat fingerprints are **100% identical across all 3 repeats of every preset** (24 non-DESKTOP loads: 37 active pooled trees, 4,000 shapes, fp `857275f51282...`; 9 DESKTOP loads: 23 active pooled trees, 4,030 shapes, fp `06411f473166...`). With the A1 `FREEZE` harness pausing `animate()`, `refreshTreeColliders(0, true)` runs deterministically at spawn `[98, 0, 22]` before traffic moves. Under unpaused live gameplay, `TREE_COLLIDERS.active` is proximity-driven and dynamic.
5. `FAST_TRAVEL` is module-scoped (`index.html:10212-10225`) and read via static source parse without any code or getter patch.
