# T-018D PR #199 review v1.0 (Claude-review)

PR #199 `claude-impl/T-018D-collision-streaming` (Claude-impl), BASE `8a4c93c`. Code review by Codex (read-only). Spec `specs/T-018D-spec-v1.1.md` + G0 `specs/T-018D-g0-review-v1.0.md` (D-098). Merged as `32fee42` on 2026-12-01.

## Pre-start audit (main 8a4c93c)
Real cannon-es (`libs/cannon-es`), SAPBroadphase: a 1,500 kg probe (half-extents 1 x 0.75 x 2.25, group 64 / mask 64) at 167.36 m/s is stopped by a static Box (group 1|64) with contacts in `world.contacts`, no tunnelling; the probe does not collide with group-1 bodies. All 120 prototype boxes: no overlap with existing physics bodies or tree colliders, >= 4.3 m from sampled road points, north of the avenue ends (`specs/we03/d_review/prestart_road_clearance.py`). Demand table in the G0 review.

## Rounds
| Head | Codex | Claude-review | Finding |
|---|---|---|---|
| 801af0a | CHANGES REQUESTED | APPROVED (missed both) | F1 (P1): protection counted frames, not completed steps (up to 3 substeps per frame; `world.contacts` holds the last one). F2 (P2): readiness from record state, not world membership. |
| 66d8083 | CHANGES REQUESTED | APPROVED (missed it) | F1 remaining: swept protection not recorded per substep. F2 resolved. |
| ad4647d | CHANGES REQUESTED | APPROVED (judged physically unreachable) | F1 remaining: ACTIVE -> REMOVE_PENDING had no per-step swept history before the transition. |
| 21562fe | APPROVED (relayed by Martin, "通過", 2026-12-01 19:31) | APPROVED | Protection history restarts when a record enters REMOVE_PENDING (reconcile and teardown); NC34. |

Lesson recorded: Codex caught three protection gaps Claude-review approved; keep both reviews for HIGH-risk physics tasks.

## Final head 21562fe
- Size: production 402 (D section only, <= 500, no game-loop edit), tests 579 + 147 = 726 (<= 1,200).
- Design as G0 (option A, class A): D mutates `physicsWorld` only from its own session rAF tick; a session-only read-only `postStep` observer records, per completed step, contacts/constraints referencing D bodies and the swept test for REMOVE_PENDING bodies; removal needs three later observed clear completed steps plus a final recheck; unobserved or data-less steps protect; readiness only for owned bodies that are members of this world; lost bodies dropped without touching the world and re-requested; teardown never forces (TEARDOWN_PENDING).
- Runs: syntax, frozen sections, D Node check (D-G01..G42, NC01..NC30 + F1/F2 = 34 RED, WS12 mid-step 0 over 100 worlds) PASS on 21562fe; D browser check PASS on ad4647d (production change since: two lines); CI 10/10. Main protection checked before the merge.

## Independent live-world evidence (headless, PHONE_MED, `specs/we03/d_review/live_vehicle_probe.py`)
A real game vehicle (production body, group 1) driven at 82 and 167.36 m/s from 400 m toward the B1 fixtures: the D box ahead was in the world 145 m / 225 m before the face; the vehicle was stopped by a streamed D box (B1_R02_001); readiness misses 0, mid-step D mutations 0 (instrumented `step`/`addBody`/`removeBody`), calibration CALIBRATED (max latency 0.033 s simulated). Teardown while the vehicle stood next to a box stayed TEARDOWN_PENDING (SWEPT); after moving the vehicle away it finished with 0 owned bodies. Repeated on 66d8083 with the same result.

## Active-mode physics (information only, C-D15 option A; `specs/we03/d_review/active_mode_physics_cmp.py`)
PHONE_MED headless, 120 fixtures, vehicle passing the B1 fixtures, 241 steps per run, 2 runs: median `physicsWorld.step` 21.1 ms (no D bodies), 23.2-23.3 ms (all 120 boxes resident), 21.4-22.0 ms (D streamed, max 40 owned bodies: above the 32 SOFT target, 120 is stress-only per D-098). D work 0.55-0.61 ms per frame on average; per-step observer 0.15-0.17 ms mean (0.7 ms max) only while bodies await removal. Not device evidence.

## Release (D-099)
`we03-d.yml`; D file allowlist and sw.js check pinned to the #199 merge; frozen-sections check re-pinned at 32fee42 with D accepted (6 self-controls); CACHE `vh-2026-12-01-02` -> `vh-2026-12-01-03`.
