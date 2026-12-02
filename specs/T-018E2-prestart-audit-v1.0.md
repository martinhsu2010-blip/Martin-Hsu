# T-018E2 pre-start audit v1.0 (Claude-review)

Spec `specs/T-018E2-spec-v1.1.md` + `specs/T-018E2-g0-review-v1.1.md` (V1..V8), approved by Martin 2026-12-02 10:48. Audit BASE: main `12ee42e` (spec v1.1 merged, #209). Probe: `specs/we03/e2_prestart/fixture_table.mjs` (Node, real B/C1/C2/D sections).

## Fixture geometry (57 / 40 objects, same extent)
Clusters: B1 x -10..218, z 897..1118 (x>0, z>0; 14 objects in 57 fixture); B2 x -687..-408, z 969..1047 (x<0, z>0; 18); B3 x -646..-260, z -910..-702 (x<0, z<0; 25). Distances: B2 <-> B1 about 640-900 m, B3 <-> B1/B2 about 1,800+ m.

## Destination table (section 8, verified against canonical footprints)
| ID | x | z | y rule | heading | cluster | clearance to nearest footprint (57) | collision set <= 140 m (57 / 40) | retained <= 180 m | visual set (all four presets and fixed 300 m, 57 / 40) |
|---|---|---|---|---|---|---|---|---|---|
| E2_P1 | 108 | 1013 | terrainHeight + 1.35 | 0 | B1 | 8.0 m | 14 / 10 | 14 / 10 | 14 / 10 |
| E2_P2 | 190 | 960 | terrainHeight + 1.35 | pi/2 | B1 | 21.0 m | 9 / 6 | 14 / 10 | 14 / 10 |
| E2_N1 | -547 | 969 | terrainHeight + 1.35 | pi | B2 | 9.0 m | 18 / 12 | 18 / 12 | 18 / 12 |
| E2_N2 | -454 | -806 | terrainHeight + 1.35 | -pi/2 | B3 | 35.0 m | 12 / 9 | 23 / 17 | 25 / 18 |

Body-centre height follows the production car branch of `teleportTo` (ground + 1.35 m); the Node harness uses terrain 0. Every destination is >= 8 m from every footprint, so the 2 x 4.5 m actor (max radius 2.5 m) clears at any heading. Counts are footprint-distance sets (as B/C3/D use); the independent oracle recomputes them from canonical data, not from this table. Note: D12 (250-500 m) covers each whole cluster, so the four presets share the same visual set per destination; the preset dimension is exercised through ENTER radius, budgets and fixed/auto, not through a different set.

## Near / far (source-destination pair)
- **Near:** source in the neighbouring cluster, source-to-destination 640-900 m (B2 <-> B1). Source retention (ENTER) = fixed 650 m, auto 0.9 x D2OUT = PL 585, PM 675, TM 765, DH 1,080 m.
- **Far:** source and destination in different groups, >= 1,700 m (B1/B2 <-> B3).
- **Source positions:** near-to-P: B2 west end (-687, 988); near-to-N1: B1 east end (218, 920); far-to-P/N1: B3 centre (-454, -806); far-to-N2: B1 centre (108, 1013). Near cases for N2 are only possible warm (source inside B3, <= 440 m).
- **Cold feasibility rule:** the destination set must be not fully resident at request start; the test asserts it.

## WS15 assignment revisions (preserving all coverage dimensions and the 40 total)
Cold + near needs a source more than ENTER away from some destination object: infeasible for auto DESKTOP_HIGH (1,080 m > 905 m span), and for any N2 near case. Revised cases:
| Case | v1.1 | Revised |
|---|---|---|
| FT16 | DH 40 A C N N2 K | DH 40 **F** C N **N1** K |
| RS11 | TM 40 A C N N2 K | TM 40 A C N **N1** K (source B1 east, partial cold at 765 m; asserted) |
| RS16 | DH 40 F C N P2 V | unchanged (fixed 650 m < 905 m: cold feasible) |
All other cases keep their v1.1 assignment; N2 appears in near cases only as warm (FT18, RS13). The implementer's test asserts each case's declared initial condition; a case whose condition is not achieved does not count (v1.1 section 27).

## WS16 table (V7)
20 cases TO01..TO20 as v1.1 section 28, with presets and LOD: TO01 PL/F, TO02 PM/A, TO03 TM/F, TO04 DH/A, TO05 PL/A, TO06 PM/F, TO07 TM/A, TO08 DH/F, TO09 PL/F, TO10 PM/A, TO11 TM/F, TO12 DH/A, TO13 PL/A, TO14 PM/F, TO15 TM/A, TO16 DH/F, TO17 PL/F, TO18 PM/A, TO19 TM/F, TO20 DH/A. Each preset 5 times, each of fixed/auto 10 times. Destinations cycle P1, N1, P2, N2 (TOn -> index (n-1) mod 4), source far.

## Test actor and recovery fields (V4)
Actor = D probe body: half-extents 1 x 0.75 x 2.25, mass 1,500 kg, group 64, mask 64 (collides with D boxes, group 1|64), real non-static body in `physicsWorld`. Recovery fields on the actor object: `actor.state.recoveryPending`, `actor.state.overturned` (booleans; pre-set `true` in RESPAWN/FAST_TRAVEL tests; RESPAWN sets both `false`; FAST_TRAVEL leaves both unchanged).

## Seams (V1/V3)
C3 observer `getPlayerPosition` is the real player in production; in an E2 session E1 supplies the E2 test actor's position to C3 and to its own prediction observer (E1 edit category 1). D already sees every non-static body. Hooks are lazy closures over one E1 provider slot with a single attach point; attach fails closed unless E1 is RUNNING. Expected edits stay within E1 25 / C3 15 / D 20 changed base lines (additions are free; only changed/removed base lines are counted) and the 350-line production ceiling.

## A1 position-reset inventory (re-run on 12ee42e)
Direct vehicle/player position writes outside the WE-03 sections: vehicle constructor (line 7871), traffic respawn (8396), police spawn (8688), emergency/traffic placement (9090, 9101), player on/off foot (9159, 9168), `teleportTo` car/foot (9389, 9394). `teleportTo` has exactly two callers (9315 and `fastTravelTo` 10397). No new path since A1; E2 adds none. Frozen-source check target: the text of `fastTravelTo`, `teleportTo`, the `FAST_TRAVEL` table and `DELIVERY` blocks must be identical to `12ee42e` (implemented in the E2 Node check against that SHA).

## BASE regressions and measurements
E1 check set (syntax, frozen sections, C3/C4/D/E1 Node, C3/C4/E1 browser) passed on the E1 release and again with a dummy E2 section in this lock-maintenance PR. Paired measurement protocol (v1.1 section 33): fresh page per run, presets PHONE_LOW / TABLET_MED / DESKTOP_HIGH, five matched camera positions each, 5 paired runs per cell, medians, ratio <= 1.25, bodies/shapes/`renderer.info.render.calls` delta 0; script and raw numbers go under `specs/we03/e2_review/` at review time. The independent destination-oracle probe is written by Claude-review at review time from canonical data.

## Lock maintenance (included)
Frozen-sections check back in bounded mode (C3 15, D 20, E1 25; text pinned at `124d015`; 10 self-controls pass); AUTHORIZED lists and strip chains in the A2/B/C1/C2/C2b/C3/C4/D/E1 tests recognise `WE03E2-DESTINATION-READINESS` (all nine tests pass with a dummy section appended after E1 END); `.github/workflows/we03-e2.yml` (E2 steps run once the test files exist; a step fails if the E2 section exists without its two test files).

## Result
All pre-start items of v1.1 section 37 are complete except the ones that happen at merge time: this PR merged, D-013 re-checked, no other active code PR (none open at audit time), and the full implementation BASE SHA supplied to Gemini.
