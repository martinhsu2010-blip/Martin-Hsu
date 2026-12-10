# T-020D1 Spec v1.0 — G0 review (Claude-review, 2026-12-10)

Spec: `specs/T-020D1-spec-v1.0.md` (sha256 f1eff282e09246162518bef06eef1ae1f2aa82550213a477f40e5de42ec714af). Design BASE 92a8c9e5 (re-read; sw.js CACHE `vh-2026-12-10-01`).

## Verdict
**APPROVE the source-only disposition; S0a NOT needed.** The spec itself asks whether source-only closure is sufficient. It is: I did the static inventory during this G0 (below), so an S0a scratch script would only repeat it. No S0a, S0b, S1 or S2 is registered or authorized. Recommended disposition: **ACCEPT_EXISTING** (Martin's decision only) with D1 kept on file.

## Sequencing (spec §1 gate)
- Master M-D6 (D-172) requires all Driving Renaissance children (T-020A/B) accepted before Living City implementation. A1 and A2 accepted, A3/B1/B2 closed ACCEPT_EXISTING (D-201, D-203, D-205, D-207): the gate is met.
- C3 (D-231) and C4 (D-233) are PARKED, not closed; D1 touches no traffic, signal, route or recovery code, so it does not depend on them. Martin's choice of direction C and Codex is recorded here; no extra transition decision is needed.

## Independently verified (main 92a8c9e5)
- Locators match: NPC counts 1580-1590 are 8,10,8,12,14,16,16,24,8,12,14 per preset (sum **142**, correct); `spawnNPCPedestrians` 7583-7598; NPC update 9013-9047; `RealisticCharacter` 7359+ (capsule r 0.42, 75 kg, fixed rotation, collide handler sets `knockedTimer` 3.2 s).
- Spawn rule: lanes x = 95.5, 124.5, 14.5, -14.5 (the avenues at x=110 and x=0, offset ±14.5), z = -220 + 28 i, dir = +1 for even i, speed 1.4 + ((37 i) mod 120)/100.
- **G01 (endpoint ordering) is a one-frame effect.** `velocity.z = dir * walkSpeed` is written, then `dir` flips if z passes ±280, then heading follows the new `dir`. So after a crossing there is exactly one more update with the outward command while the model already faces inward. Extra travel = walkSpeed x dt = 0.04 m at 60 FPS, 0.09 m at the 30 FPS device cap, at most 0.13 m at the 0.05 s dt clamp (speeds 1.4-2.6 m/s). Velocity is set directly every frame, so there is no inertia carry-over. This is not visible to a player and is not worth a runtime change.
- **G02 (spawn outside patrol) is real but benign.** Only DESKTOP_ULTRA (24 NPCs) has z > 280: indices 18-23 at z = 284, 312, 340, 368, 396, 424. I evaluated production `terrainHeight`/`inTerrainRegion` at all six points: height 0, not in the hill/suburb region, so they stand on the base ground box (half size 2400), no falling. Even index 18 (and 20, 22) is flipped to inward on its first update; 19, 21, 23 start inward. Walk-back to z = 280 takes about 2, 13, 37, 45, 50 and 95 s (excess 4/32/60/88/116/144 m at speeds 2.06, 2.43, 1.60, 1.97, 2.34, 1.51 m/s). They are on empty flat ground far from the player and are culled by distance; no visible fault is plausible.
- **G03 (unbounded lateral 1.5 x error):** only matters after a collision pushes an NPC sideways; it is a return-to-lane spring, not a defect shown by source.
- **G04 (path support):** the straight patrols cross the cross-streets without any crossing logic, as designed in the original code. That is a design limit (see below), not a bug fixable by an ordering change, and static geometry cannot judge legality.

## What would actually matter for "credible pedestrians"
Not D1 as specified. The visible shortcomings are design-level: pedestrians walk straight through intersections with no crossing or signal awareness, never avoid each other or cars, and have no idle or destination behaviour. Any of those needs a new design (routes/crossings, avoidance, activity) with a geometric inventory and its own device and performance gates. The spec correctly keeps them out of D1.

## Conditions if Martin nevertheless wants S0a
Not recommended. If chosen: single scratch file <= 100 lines (STOP 90), static only, no browser; only items not already settled above (writer/reader inventory of homeX/dir/walkSpeed/heading/knockedTimer; per-preset 142-row table). I would first reduce the cap to 60 lines because most of the work is done.

## Options for Martin (nothing authorized)
- **A. ACCEPT_EXISTING / PARK D1 (recommended).** Existing behaviour stays; evidence above is kept. A real pedestrian project would start from a new ChatGPT design (crossings, avoidance, activity).
- **B. Approve S0a anyway** (repeats my static check).
- **C. Ask ChatGPT for a larger pedestrian design** (crossings/avoidance) as a new multi-stage task.

## Martin's decision (2026-12-10 19:14)
D1 DEFERRED (保留), not closed, nothing authorized.
