# T-018C3 Visual Chunk Lifecycle: Claude G0 review v1.0 (Claude-review)

Reviewer: Claude (Claude-review role for this task, COLLAB v3.7 §1.1). Reviewed text: `specs/T-018C3-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft v1.0). Checked on main `7961aa8605477c96b11966d4aa28f0f73d7b480a` (CACHE `vh-2026-11-30-04`, no open PR). Date 2026-11-30.

## Verdict: APPROVE WITH CONDITIONS
The lifecycle design is sound and the accepted B and C1 APIs support it without change. Four points in the draft do not fit the accepted code and are corrected here (C3-C1, C3-C3, C3-C6, C3-C9); three choices are Martin's (section 4). Conditions C3-C1..C3-C15 bind and win over the draft.

## 1. Facts checked in the code
- B (`__VH.we03`, `createChunkRegistry`): `register`, `remove`, `getObject`, `queryAABB`, `snapshot`, `transitionVisualState`, `completeVisualEvent`; legal visual edges UNLOADED->QUEUED (new token), QUEUED->LOADING|UNLOADED, LOADING->READY|UNLOADED|FAILED, READY->ACTIVE|UNLOADED, ACTIVE->EVICTING, EVICTING->UNLOADED, FAILED->QUEUED (new token)|UNLOADED; stale tokens are rejected and counted. No EVICTING->ACTIVE edge. Sufficient for C3 as is.
- C1 (`__VH.we03c1`): ownership by minting, handles, collect/shutdown. N-1 and N-2 exact wording (`specs/T-018C1-review-pr161-v1.0.md` section 4): N-1 `release()` throws `CLOCK_BACKWARDS` at the last reference instead of returning a rejection (state unchanged); N-2 a cache hit with a different `cachePolicy` silently keeps the creation policy.
- C2a (`__VH.we03c2`): exports `getConstants`, `getCanonicalObjects`, `parseTestQuery`, `buildPrototypeGeometryData`, `createFixtureLoader`, `activate`, `teardown`, `snapshot`, `getTexturesForProbe`. The atlas/mask pixel builders (`buildAtlasPixels`, `buildMaskPixels`) are internal, not exported. A valid `we03test` activates the all-resident fixture automatically at boot.
- C2b (`__VH.we03c2b`): the live driver requires C2a `READY` and a scene group named `we03_c2_fixture`; `createReplayDriver(opts)` is exported and accepts injected `we03c2`, `scene`, `camera`, `renderer`, `clock`, `raf`.
- Residency check (`specs/we03/c3_g0/residency.py`, enter 650 m / leave 750 m, footprint AABB distance, 0.1 s steps): 120 set: S1 52-73 resident, S2 37-75, S5 31-52 with 120 enters and 83 leaves, S6 0-72 with 206 enters and 134 leaves; 57 set: up to 32 resident. The parameters exercise loading and eviction (mainly S5 and S6) and cut peak residency from 120 to at most 75. A destination switch requests up to 73 objects at once, so pop-in for about 1-2 s after an S5 switch is expected and must be reported, not hidden.

## 2. C3-R01..C3-R25 summary
R01 roles PASS (C3-C13). R02 BASE/APIs PASS (section 1). R03 integration boundary DECISION (C3-C2). R04 Control A CORRECTED (C3-C1). R05 spatial ownership PASS (B `queryAABB` + object_id dedup). R06 parameters PASS as provisional test values (section 1). R07 observation source CORRECTED (C3-C6). R08 generation safety PASS (B tokens + C3-owned handle table keyed by object_id and token). R09 async injection PASS (C3-C8). R10 scheduler PASS (draft values). R11 initialization slicing CORRECTED (C3-C3). R12-R14 PASS (draft sections 19-23 with B edges above). R15 C1 notes DECISION (C3-C9). R16 C2 notes PASS (C3-C3, C3-C6). R17 WS05/WS11 PASS, WS06/WS07 stay with C4. R18 tests PASS WITH ADDITIONS (C3-C10). R19 size DECISION (C3-C12). R20 measurement DECISION (C3-C2/C3-C14). R21 Control A comparison PASS (C3-C14). R22 locks PASS (C3-C11). R23 CI PASS. R24 device PASS (C3-C15). R25 PASS.

## 3. Binding conditions
**C3-C1 Separate streamed flags (corrects draft section 7).** `we03test` + `we03stream=1` cannot work: C2a builds the all-resident fixture whenever `we03test` is valid, which would duplicate the population. Streamed mode uses its own parameters: `we03stream=40|57|60|120` (required), `we03slod=0|1|2` (default 2), `we03sreplay=S1_B1_border_sweep|S2_B2_reversal|S5_destination_switch|S6_high_speed_pass` (optional, starts real-time 5 s after the streamed session is READY). `we03stream` together with `we03test` fails closed. Control A stays exactly as accepted (`we03test`, unchanged code). No URL persistence.

**C3-C2 Integration boundary.** One section `// === WE03C3-VISUAL-LIFECYCLE BEGIN/END ===` directly after the C2b END line; frozen functions-only `window.__VH.we03c3`; no other change to `index.html` unless decision 1 selects the animate hook. Without a valid `we03stream` the section only defines functions and the export (no rAF, timer, listener, registry, scene change).

**C3-C3 Assets and initialization slicing (C2a N-1 in streamed mode only).** Geometry from `__VH.we03c2.buildPrototypeGeometryData` (shared, not copied). Atlas and mask pixel code copied verbatim from C2a (content-identical) and generated in row bands across frames under the scheduler's 2 ms target; GPU upload happens at first use and is recorded as indivisible. The browser test proves pixel identity against a Control A session (`getTexturesForProbe`, same prototypes). Control A keeps its accepted behaviour (N-1 remains there; not edited).

**C3-C4 Registries and handles.** One C1 registry and one B registry per streamed session. Shared atlas/mask/material handles are session-owned (acquired once, released at teardown). Each activated object acquires its geometry and material handle against its exact object_id + generation token and releases them on eviction or stale completion; this exercises C1 reference counts (WS11). Keys follow C2a (`TYPE:we03c2/<proto>-<part>@<rev>#lod<n>` under a `we03c3` namespace), all TRANSIENT, injected monotonic `performance.now` clock.

**C3-C5 Lifecycle.** Only B's edges listed in section 1; cancellation QUEUED/LOADING/READY -> UNLOADED; eviction ACTIVE -> EVICTING -> UNLOADED; retry FAILED -> QUEUED after 250 ms and 1,000 ms (two retries maximum) with B's fresh token; at most one mesh per object_id; no collision bodies.

**C3-C6 Observation and replay (corrects draft section 10).** The streamed group is named `we03_c2_fixture` and attached to the scene. Replay uses C3's own `__VH.we03c2b.createReplayDriver({... we03c2: adapter, scene, camera, renderer ...})` with an adapter whose `snapshot()` reports the streamed session state and whose `getCanonicalObjects` is C2a's; the accepted C2b code and its C2b1 interruption fix are reused unchanged. Observation source: the driver's pose while RUNNING or COMPLETE, otherwise `__VH.getActivePosition()` read-only. Reconciliation at most every 250 ms. Player, vehicle, traffic, lights and saves untouched.

**C3-C7 Parameters (provisional test values only).** Enter 650 m, leave 750 m (AABB distance, `<=`), 2 ms CPU target per frame, 2 load starts, 4 concurrent loads, 2 activations, 4 evictions per frame, aging 1,000 ms, retries 250/1,000 ms. Not budgets.

**C3-C8 Asynchronous completion.** Loads complete through a C3 work queue processed in the session tick; tests inject completion order and delay (no sleeps). WS05: at least 100 stale completions, zero reactivations.

**C3-C9 C1 N-1/N-2 (decision 2).** Recommended: no edit to the accepted C1 section; C3 always uses a monotonic clock and one cache policy (TRANSIENT) per key, so neither case is reachable; both notes are closed as documented C1 behaviour with a C3 Node test that would fail if C3 ever passed a non-monotonic clock or mixed policies.

**C3-C10 Tests.** Draft C3-G01..G28 and NC01..NC23 stand; NC24 becomes "any change outside the C3 section"; add NC25 texture pixels differ from C2a, NC26 `we03stream` with `we03test` accepted (duplicate population), NC27 replay driver created without the adapter (C2a READY dependency). Node 100 load/unload cycles; browser 100 actual-renderer cycles on 40, matrices on 57/120 LOD2, LOD0/LOD1 resource checks, S1/S2/S5/S6 accelerated, direct and PostFX.

**C3-C11 Locks (Claude-review, before start).** Authorize `WE03C3-VISUAL-LIFECYCLE` in the A2, B, C1, C2a and C2b outside-block locks with the self-controls (C2a and C2b lists gain the name); pins unchanged.

**C3-C12 Size (decision 3).** Estimate: flags 25, copied texture code 25 + sliced preparation 35, registries and handles 50, reconciliation 50, lifecycle with tokens and completion queue 75, scheduler and aging 45, activation/eviction 40, retry 25, replay adapter 25, diagnostics 30, teardown 30 = about 455-520 lines. Recommended ceilings: 550 production, 1,000 tests, checkpoints 275/600.

**C3-C13 Roles and merge.** Claude-impl in a separate conversation (branch `claude-impl/T-018C3-visual-lifecycle`); Codex read-only code review with the Node checks; Claude-review independent browser verification, CI wiring, release. Both approve the same head SHA; any new commit needs renewed approval of the affected evidence; Martin's "合併".

**C3-C14 Measurement (decision 1).** Always: structural normal-mode isolation, the task's Node/browser tests, and a Control A vs streamed comparison by Claude-review (57 and 120, LOD2, S1/S2/S6, PHONE_MED and TABLET_MED headless: attached meshes, resident objects, resources, draw calls, triangles, scheduler time, queue age, init cost, pop-in time). Class B additions (D-029 physics pairs, 12-cell render grid) only if decision 1 adds the animate hook.

**C3-C15 Device check after release (D-087).** One phone and one tablet run of `?we03stream=120&we03slod=2&we03sreplay=S1_B1_border_sweep&fps=1`, about 3 minutes each, information only.

## 4. Decisions needed from Martin
1. **Integration (recommended: no animate hook).** As drafted, C3 has no production objects to stream (no world migration), so a hook in the game loop would run every frame for nothing. Recommended: C3 runs only in a streamed test session from a session-owned frame callback, with no change outside its section; it is then inert in normal mode (class A, D-087). The game-loop hook is added later by the first task that streams real world content (class B). Alternative: add the hook now and run the class B measurements.
2. **C1 N-1/N-2 (recommended: close as documented, no C1 edit)**, as in C3-C9.
3. **Size (recommended: one task at 550 / 1,000 lines)** instead of splitting C3 (a split would need two implementation conversations and two Codex reviews).
Implementer: Claude-impl as Martin selected.

T-018C4 and later, production streaming of the existing world, numeric budgets and WE-04..WE-09 stay unauthorized. This review registers nothing.
