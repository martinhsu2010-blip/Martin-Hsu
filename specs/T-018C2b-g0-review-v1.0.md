# T-018C2b Replay Driver & Observation: Claude G0 review v1.0

Reviewer: Claude. Reviewed text: `specs/T-018C2b-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft v1.0). Checked on main `164987c13dd2c7eab212900ee74e955c3f8f7fa0` (CACHE `vh-2026-11-30-02`, no open PR before this review). Date 2026-11-30.

## Verdict: APPROVE WITH CONDITIONS

Scope, gates and isolation rules are right and fit 200 / 500 lines. Two facts in the draft are wrong against the accepted code (C2a has no embedded scenarios and no lifecycle hook usable by C2b; C2b-C2, C2b-C4), and one gap would block the post-release device step: replay can only be started from the test API, which a phone cannot reach without a desktop debugger (C2b-C9). Conditions C2b-C1..C2b-C14 bind and win over the draft. Martin decides two points (section 4).

## 1. C2B-R01..C2B-R20
| Item | Result | Notes |
|---|---|---|
| R01 routing | DECISION | Martin chose Gemini; my G0 recommendation for the render hook was Codex or Claude. Acceptable with C2b-C11 (stronger negative controls); Martin confirms once. |
| R02 device cells | PASS (blocker kept) | Two D-083 cells before start; C2b-C13. |
| R03 scenarios | PASS | Arithmetic re-confirmed from the canonical JSON (C2-C11). |
| R04 C2a API | CORRECTED | C2b-C2: no scenarios embedded in C2a; snapshot() allocates. |
| R05 lifecycle/teardown | PASS WITH CONDITIONS | C2b-C4: group-identity check inside the wrapper; no C2a change. |
| R06 interruption | PASS WITH CONDITIONS | C2b-C7. |
| R07 camera pose | PASS WITH CONDITIONS | C2b-C5. |
| R08 wrapper restore | PASS WITH CONDITIONS | C2b-C6. |
| R09 nested / Water | PASS | C2b-C6: Water's mirror pass is a nested `renderer.render` with its own camera; passes through. |
| R10 direct / PostFX | PASS WITH CONDITIONS | Composer `RenderPass` and `SSAOPass` call `renderer.render(scene, camera)` with the game camera; full-screen passes use their own cameras. |
| R11 matrices, exceptions | PASS WITH CONDITIONS | C2b-C6. |
| R12 production isolation | PASS | Draft section 20 stands. |
| R13 normal mode | PASS WITH CONDITIONS | C2b-C3. |
| R14 negative controls | PASS WITH ADDITIONS | C2b-C11. |
| R15 200 / 500 lines | PASS | Estimate 170-195 production. |
| R16 N-4, locks | DONE / CONDITION | N-4 fix is PR #173 (Claude, Martin's selection); locks C2b-C12. |
| R17 D-029, render grid | PASS | Same method as C2a review. |
| R18 device workload | CONDITION | C2b-C9, C2b-C13. |
| R19 CI, PWA, release | PASS | C2b-C14. |
| R20 no later authorization | PASS | |

## 2. Binding conditions

**C2b-C1 Section and export.** `// === WE03C2B-REPLAY BEGIN/END ===` directly after the C2a END line; new frozen functions-only `window.__VH.we03c2b`; no edit outside the section; A2, B, C1, C2a exports untouched.

**C2b-C2 Scenarios are embedded in C2b (draft section 9 corrected).** C2a did not embed the replay scenarios. C2b embeds the six `replay_scenarios` of `specs/we03/fixture_plan.json` verbatim (name, kind, sim_seconds, speed_mps, waypoints/stops, hold seconds); the Node test compares them with the JSON at the pinned BASE via `git show`.

**C2b-C3 Normal mode.** Without a valid `we03test` the section defines functions, constants and the export only: no wrapper, rAF, timer, listener, replay object or per-frame work; `renderer.render` stays the prototype method (no own property). With `we03test` but no replay started, the same holds for C2b.

**C2b-C4 Lifecycle and C2a teardown (no C2a change).** `start(name, mode)` requires `__VH.we03c2.snapshot().state === 'READY'` and captures the fixture group object (`scene.getObjectByName('we03_c2_fixture')`) once. Inside the wrapper, every frame checks `group.parent === scene` (O(1), no allocation; `snapshot()` is not called per frame because it allocates); when false (teardown, preset auto-teardown, re-activation creates a new group) the replay stops, restores the renderer and records `FIXTURE_GONE`. Replay therefore stops on the first render after C2a teardown; it owns no fixture resources, so nothing is used after disposal. States OFF, RUNNING, COMPLETE, FAILED; a replay session id makes stale stop/setTime calls no-ops with a reason. `stop()` is idempotent.

**C2b-C5 Camera pose.** Position: `(x, terrainHeight(x,z) + 8, z)` (sampled terrain is 0 m along S1/S2/S4/S5/S6 and up to 3.84 m on S3; the coastal water plane is at 1.82 m, so the camera stays above it). Pitch 12 degrees down. Heading: direction of the active segment; at a reversal the outgoing segment; after the path end the last segment. S5: at each stop, heading toward the centroid of the 120-set objects whose owner region equals that stop's region (B1, B3, B2), computed once at start from `__VH.we03c2.getCanonicalObjects(120)`. FOV, near, far, projection and layers untouched. Pose is a pure function of (scenario, t).

**C2b-C6 Renderer wrapper.** Installed as an own property on the renderer instance at `start()`, removed at stop/teardown (`delete renderer.render`, then assert `renderer.render === Object.getPrototypeOf(renderer).render`). Applies the pose only when the camera argument is the game camera (`__VH.camera`) and the call is not nested (depth counter). It saves and restores `position`, `quaternion`, `matrix`, `matrixWorld`, `matrixWorldInverse`, `matrixWorldNeedsUpdate` in `try/finally`, using scratch objects preallocated at `start()`. Nested calls (Water mirror camera, any auxiliary camera) pass straight through. Known limitation to record: lights and the shadow camera follow the player (set by `updateCameraAndLights` before render), so shadows near a far viewpoint are missing; the AudioListener is not touched (it is not in the scene graph of the camera).

**C2b-C7 Real-time mode and interruption.** Real-time t = (clock() - startClock)/1000 with an injected clock (default `performance.now` in test mode); accelerated t comes from `setTime(t)`. Interruption without a document listener: if two consecutive wrapper calls are more than 250 ms of clock apart, the run is marked `INTERRUPTED` (replay stops, evidence invalid). No `visibilitychange` listener is needed.

**C2b-C8 API.** `listScenarios()`, `samplePose(name, t)` (pure), `start(name, mode)`, `setTime(t)` (accelerated only), `stop()`, `snapshot()` (fresh frozen object: state, session id, fixture session check, scenario, mode, t, duration, pose, completion, interruption reason, wrapper installed, observed main renders, errors, last restore ok). Structured rejections, no throws for lifecycle misuse.

**C2b-C9 Device trigger (decision 2).** For phone measurement only: optional URL `we03replay=S1_B1_border_sweep|S6_high_speed_pass` (exact names, one value), valid only together with a valid `we03test`; starts real-time mode automatically 5 s after C2a READY; anything else fails closed. Without this, the C2-C17 device step cannot be run on the S26 or Tab S11.

**C2b-C10 Ocean reflection.** Report main-pass renders (wrapper calls with the game camera at depth 0) separately from total renderer calls; no claim of one draw call per building per frame (C2a N-2).

**C2b-C11 Tests and negative controls.** Draft C2B-G01..G24 and NC01..NC18 stand, plus NC19 wrapper calls `snapshot()` or allocates per frame (allocation spy), NC20 restore misses `matrixWorldInverse`, NC21 wrapper remains after C2a teardown, NC22 replay URL accepted without `we03test`. FPS independence: schedules 15/30/60/120 FPS plus an irregular schedule; tolerance 1e-6 m against an independent oracle. Browser: both direct and PostFX presets (PHONE_LOW direct, PHONE_MED bloom), 20 start/stop cycles at 40, 3 teardown-during-replay cycles, 57 and 120 at LOD2.

**C2b-C12 Test locks (Claude, before start).** A2, B, C1 and C2a locks authorize `WE03C2B-REPLAY` (C2a's list already does), original pins kept, the six self-controls. The C2b Node test pins the implementation BASE and ships its own empty authorized list with the self-controls.

**C2b-C13 Device steps.** Before start: two D-083 cells (S26 PHONE_MED, Tab S11 TABLET_MED, CBD day, fpsCap 30, three COMPLETE MEASURE windows, B4 average >= 29.1 per window), recorded by Claude in `specs/we03/c2b_device_baseline/`. After release: 8 runs (2 devices × fixtures 57 and 120 at LOD2 × S1 and S6), one run each via C2b-C9; A2 windows that lie entirely inside the replay (from 5 s after start to the end) are the replay evidence; initialization is recorded separately from the C2a snapshot; B4 informational in test mode.

**C2b-C14 Measurement, CI, release.** D-029 physics and the 12-cell normal-mode render grid as in the C2a review; Claude wires `we03-c2b.yml`; PRECACHE unchanged.

## 3. Independent checks for this review
- C2a code: no replay scenarios embedded; `snapshot()` builds a new frozen object (and sub-snapshots) per call; fixture group name `we03_c2_fixture`; meshes named `we03_c2_<id>`.
- Render paths: direct `renderer.render(scene, camera)`; PostFX `composer.render()` with `RenderPass(scene, camera)` and `SSAOPass`; Water (r160 `Water.js`) re-renders in `onBeforeRender` with its own mirror camera.
- Terrain along replay paths and stops (`specs/we03/c2_g0/replay_terrain.mjs`): 0 m except S3 start (3.84 m); water plane 1.82 m.
- N-4: fixed in PR #173 (separate, test-only).

## 4. Decisions needed from Martin
1. Confirm Gemini for C2b (my recommendation was Codex or Claude for the render-path hook; Gemini is acceptable with C2b-C11).
2. Approve the device replay URL `we03replay` (C2b-C9), without which the post-release phone measurements cannot be run.

T-018C3 and later, production streaming, numeric budgets and WE-04..WE-09 stay unauthorized. This review registers nothing.
