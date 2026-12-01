# T-018D Collision Streaming: Claude G0 review v1.0 (Claude-review)

Reviewer: Claude (Claude-review role, COLLAB v3.7 §1.1). Reviewed text: `specs/T-018D-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft v1.0). Checked on main `fc83810dce6fc1bebaece995161199e29581e6fe` (CACHE `vh-2026-12-01-02`, no open PR). Date 2026-12-01.

## Verdict: APPROVE WITH CONDITIONS
The draft's safety model (D-owned sidecar, generation-safe ownership, protection before removal, readiness from real body membership, physical proof in real cannon-es) is right. The code changes five things: the integration point can avoid the game loop entirely (C-D1, Martin's choice 1), B has no collision API (C-D3), readiness must be measured in simulated time (C-D7), the 120 population exceeds the provisional body budget (C-D9, Martin's choice 2), and constraints do not exist in the game (C-D10). Conditions C-D1..C-D18 bind and win over the draft.

## 1. Facts checked in the code
- One step per frame: `animate()` runs `updateTrafficPhysics(); refreshTreeColliders(dt); recordFps.beforeStep(); physicsWorld.step(FIXED_TIME_STEP, dt, 3)` (lines ~12706-12709). At most 3 substeps of 1/60 s, so the simulation advances at most 50 ms per frame however long the frame takes. JavaScript is single-threaded: any code outside that synchronous call runs between steps.
- `physicsWorld` (exposed as `__VH.physicsWorld`) uses `CitySweepBroadphase` (SAP for every body without `cityBlock`, cell lists for city blocks); `allowSleep = true`; 591 bodies at boot, all `collisionFilterGroup 1 / mask -1` (495 static, 96 dynamic). D bodies have no `cityBlock`, so they take the SAP path; the tree pattern sets `broadphase.dirty = true` after `addBody/removeBody`.
- Tree colliders (`refreshTreeColliders`, every 0.5 s around the player and every visible vehicle) protect by proximity (`treeInteracting`: bounding distance 2 m + 0.5 s × speed) and `treeOccupied`, not by contact lists. The game creates no cannon-es constraints (`Constraint(` appears 0 times); vehicles are `RaycastVehicle` (wheel rays, not contacts).
- Relevant dynamic bodies: `PLAYER.body`, 35 `WORLD.vehicles[].chassisBody` (all in the world, parked ones sleeping), 10 pedestrian bodies, other dynamic props; traffic activates within 160 m of the player.
- B (`createChunkRegistry`) has a `collision_state` field fixed at `UNLOADED` and a `COLLISION_STATES` list, but no collision transition API (only visual transitions). B is frozen.
- Fixture (C2a `PROTOS`, `specs/we03/fixture_plan.json`): R01 30×28×8.4 (+4 roof), R02 44×38×10.4 (+6), R05 18.6×18×5.4 (+2), R08 21×20×12 (+3); buildings centred in their parcel footprint (parcels larger than the prototype), rotation 0 or π, base at `terrainHeight(centre)`. For all 120 objects: no overlap with any existing physics body or tree collider (broadphase query over each footprint, 0.5-15 m above ground); prototype boxes keep >= 4.3 m from sampled road points and lie north of the avenue ends (|z| < 892).
- Speed: A1 code-derived ceilings 81.94 / 113.08 / 121.28 / 167.36 m/s (`specs/we03/a1_findings.md` item 5); the draft's 113 m/s omits the upgrade factor.
- Collision demand (one box per object, worst viewpoint on a 10 m grid, footprint distance):

| Population | R 140 m | R 180 m | R 231 m | R 271 m |
|---|---|---|---|---|
| 40 | 14 | 18 | 18 | 18 |
| 57 | 18 | 24 | 25 | 25 |
| 60 | 18 | 25 | 27 | 27 |
| 120 | 32 | 43 | 49 | 52 |

(R_enter at 167.36 m/s with T_ready 1.0 s = 231 m, R_leave 271 m.) Shapes = bodies (1 box each), far below 128.

## 2. G0-01..G0-18
| Item | Result |
|---|---|
| G0-01 class | Martin's choice 1: own frame callback (class A, recommended) or pre-step hook (class B) |
| G0-02 integration point | C-D1 (0 lines outside the section with option A; 1 guarded line with option B) |
| G0-03 B API | D-owned sidecar, C-D3 |
| G0-04 activation | C-D4 |
| G0-05 descriptors | C-D5 |
| G0-06 filters | C-D6 |
| G0-07 dynamic bodies | C-D7: every non-static body in the world |
| G0-08 speed, T_ready | C-D7/C-D8: 167.36 m/s; T_ready validated in simulated time |
| G0-09 demand | C-D9; 120 exceeds 32 (Martin's choice 2) |
| G0-10 protection | C-D10 |
| G0-11 teardown | C-D11 |
| G0-12 generations | C-D12 |
| G0-13 scheduling | C-D13 |
| G0-14 physical evidence | C-D14 |
| G0-15 D-029 / device | follows choice 1, C-D15 |
| G0-16 frozen sections | C-D16 |
| G0-17 size | C-D17 |
| G0-18 WS12/WS13 | C-D18 |

## 3. Conditions (binding)
**C-D1 Integration (G0-01, G0-02).** Option A (recommended): D runs from a session-owned `requestAnimationFrame` callback, like C3 (D-092 decision 1). Its add/remove calls happen outside `physicsWorld.step` by construction (single thread), so WS12 holds structurally and nothing outside the D section changes: class A, no game-loop edit. Cost: up to one extra frame (at most 50 ms of simulated time) of latency versus a pre-step hook, which T_ready covers (C-D8). This deviates from series N5 ("before `physicsWorld.step` in animate"); N5 is amended for synthetic test sessions only. Option B: one guarded line before `recordFps.beforeStep()` (`if (WE03D_STEP) WE03D_STEP();`, null in normal mode), 1 line outside the section, class B. Either way: no second `physicsWorld.step`, no patching of `step`, no mutation in contact/event listeners, async callbacks, renderer or visual callbacks.

**C-D2 Class.** Option A: class A (D-087): normal mode defines functions and a frozen export only (no rAF, timer, listener, body, shape, scene object or storage). Option B: class B with C-D15.

**C-D3 State authority (G0-03).** B has no collision transitions and stays frozen. D keeps the only authoritative collision state in its own sidecar keyed by canonical `object_id` (states as the draft section 15); B's `collision_state` field is not used and stays `UNLOADED`. D creates its own B registry per D session for `queryAABB` and coverage dedup (B's register/query API only); it never reads or writes C3's registry, assets, meshes or visual states.

**C-D4 Activation (G0-04).** `we03collision=1` is valid only together with a valid `we03stream=N` (40/57/60/120, any `we03slod`) and uses the same N; any other value, a duplicate flag, `we03collision` without `we03stream`, or with `we03test` fails closed before any allocation. Presets: the 4 C2a-supported presets only (D-095). D starts its own session at boot from its own section (after C4 END), independent of C3's visual state (no visual ACTIVE prerequisite, visual UNLOADED never permits removal). C3/C4 parsing and behaviour are unchanged; without `we03collision` nothing in D allocates. A test-only controller can be created with injected world, bodies, clock and frame callback.

**C-D5 Descriptors (G0-05).** One static Box per object (mass 0, `Body.STATIC`): half-extents (w/2, (h + roofM + 2)/2, d/2) of the prototype, centre at the building centre, bottom 2 m below `terrainHeight(centre)` (no gap under the box on sloped ground), rotation 0 or π as the visual fixture. Fixed at session start, never derived from the visual LOD. Pre-start audit (Claude-review) re-checks all 120 boxes against existing bodies, tree colliders and `onStraightRoad`/ribbon road surfaces; an overlap stops the task.

**C-D6 Filters (G0-06).** Production bodies keep `1 / -1`. D boxes use group `1 | 64`, mask `-1`, so every production body collides with them exactly like a city building. Test probes use group 64, mask 64 (they touch only D boxes). Ownership is a D-held `Set` of body objects plus a map object_id -> body; never names, indices or userData.

**C-D7 Relevant bodies and speed (G0-07, G0-08).** Relevant = every body in `physicsWorld.bodies` whose type is not STATIC and that D does not own (player, vehicles including sleeping parked ones, pedestrians, props); speed = full 3-D velocity magnitude. Required set = union over relevant bodies of objects within `R_enter(v) = max(140, v × T_ready + 64)`; retained while within `R_leave = R_enter + 40` of any relevant body. No upper clamp. Invalid (non-finite) positions/velocities: keep the previous required set and count the failure. Camera/replay poses never count.

**C-D8 T_ready (G0-08).** T_ready = 1.0 s is a test parameter. It is valid only if the measured worst readiness latency, in simulated seconds (`physicsWorld.time`), from "object becomes required" to "body in the world", stays <= T_ready in every required scenario at 167.36 m/s; otherwise the configuration is UNCALIBRATED and the test fails. D reconciles every frame (cost ~ bodies × objects, about 0.1 ms; no 250 ms interval). Bursts at session start are initial preparation (must finish before a traversal starts); teleports and destination readiness stay E2.

**C-D9 Demand and budget (G0-09).** Measured worst demand: 18 / 25 / 27 / 52 bodies for 40 / 57 / 60 / 120 at R_leave 271 m (table above), plus any extra from sleeping vehicles or props near fixtures. 32 bodies / 128 shapes stay provisional SOFT targets reported per scenario; a necessary or protected body is never dropped to meet them. Martin's choice 2 decides how 120 is treated.

**C-D10 Protection (G0-10).** A D body is removable only when all hold at the removal moment and at the previous two completed steps (tracked by `physicsWorld.stepnumber`): no relevant body's AABB expanded by `boundingRadius + 2 m + speed × 3/60 s` overlaps the box AABB (swept protection, same idea as `treeInteracting`); no entry in `physicsWorld.contacts` references it; no entry in `physicsWorld.constraints` references it (the game has none today; tested in the isolated world). Missing or non-iterable contact data counts as protected. Checked every frame immediately before each removal.

**C-D11 Teardown (G0-11).** Teardown stops new requests, cancels queued ones, removes unprotected bodies at the next frames and keeps protected ones in TEARDOWN_PENDING until removable; it never forces a removal and never reports complete while it owns a body. A preset change tears down D the same way. An isolated test world may be dropped as a whole after stepping stops.

**C-D12 Generations (G0-12).** Identity = D session id + object_id + collision generation + descriptor revision + world identity, checked at preparation completion and at insertion; injectable preparation delay for tests (production preparation is synchronous within the frame). Stale completions only drop their own prepared body (never added) and are counted; >= 100 tested.

**C-D13 Scheduling (G0-13).** Per frame: at most 4 preparations, 4 additions, 4 removals; priority necessary additions, cancellation/cleanup, retained, non-urgent removals; distance then object_id, with 1,000 ms aging (simulated time). D work is timed separately (`maxFrameMs`, overruns against 2 ms) and reported next to C3's; it is not added to C3's budget. A miss is recorded, never hidden by changing speed, timestep or positions.

**C-D14 Physical evidence (G0-14).** Node: real cannon-es (`libs/`) isolated worlds with `SAPBroadphase`, documented probes (box 2 × 1.5 × 4.5 m, 1,500 kg, 1/60 s, up to 3 substeps, speeds 20 / 82 / 167.36 m/s) prove blocking, contacts, protection and readiness; tunnelling with an already resident box is reported separately (boxes >= 18 m thick vs 2.8 m per substep at 167 m/s). Browser: live-world sessions prove safe-point timing (instrumented `step`), body membership, filters and a group-64 probe (gravity compensated in the test) blocked by a D box. Camera replay is never collision evidence.

**C-D15 Measurements and device (G0-15).** Option A: class A: structural normal-mode identity (bodies, shapes, draw calls, rAF count) plus the task tests; Claude-review adds an active-mode comparison (Control A no D bodies, Control B all 120 resident, D streamed) as information; device run information only. Option B: class B: D-029 five pairs BASE vs PR for normal mode (median <= 1.25) and two device cells (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, fps=1, 30 FPS cap, >= 29.1 average) before acceptance.

**C-D16 Locks (G0-16), by Claude-review before the handoff.** Add `WE03D-COLLISION-LIFECYCLE` to the AUTHORIZED lists of the A2, B, C1, C2a, C2b, C3 and C4 outside-block checks; A2..C4 stay frozen (`we03_frozen_sections_check.mjs`, pinned at a4966fc). Option B also pins the single allowed line outside the section with a self-control.

**C-D17 Size (G0-17).** Estimate (option A): parse/boot 25, descriptors 30, relevant bodies and radii 35, reconcile and dedup 45, lifecycle and queues 80, insert/remove/ownership 45, protection 45, failures/retries 25, readiness 40, teardown 30, snapshot 40 = about 440. Ceilings 500 production (D section only) / 1,200 tests, checkpoints 250 / 700. Over: stop; split D1 (sidecar, lifecycle, safe point, isolated physics) and D2 (live sessions, browser evidence).

**C-D18 Tests (G0-18).** Draft D-G01..D-G42 and NC01..NC28 stand with these changes: D-G13/NC09 use the C-D8 rule; D-G19/NC12 run in the isolated world (no game constraints); D-G21 covers missing contact data; NC28 stays (camera pose must not count). Add NC29 (D mutation inside `physicsWorld.step`, caught by the instrumented step) and NC30 (sleeping vehicle ignored as a relevant body). WS13 readiness miss = a relevant body within `boundingRadius + speed × 3/60 s + 1 m` of a required box that is not in the world.

## 4. Martin's choices
1. **Integration (recommended: A, own frame callback, class A).** B means a game-loop line, D-029 pairs and two device cells before acceptance; A gives the same safety (mutations are between steps by construction) at one extra frame of latency.
2. **120 population (recommended: stress-only report).** 120 needs up to 52 bodies at 167 m/s (> 32). Recommended: 32/128 stay SOFT, 120 is reported, not gated; 40/57/60 are within 32. Alternative: cap at 60 for D.
3. **Size (recommended: one task, 500 / 1,200).** Split only if the checkpoint shows it will not fit.

## 5. Process
Claude-impl implements in its own conversation; Claude-review (this role) verifies in a separate conversation and never reads the implementer's; Codex reviews the code read-only; both reviewers approve the same head SHA before Martin's "合併". After Martin's "批准": registration (TASKS, DECISIONS D-098, spec v1.1), lock PR (C-D16), pre-start audit (C-D5 boxes, physics APIs, filters), handoff with the full BASE SHA. No implementation, CACHE change or T-018E1 authorization before that.
