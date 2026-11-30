T-018C2b — Replay Driver & Observation System Spec v1.0

Project: VICE HORIZON VI
Series: WE-03 C+ Hybrid World Streaming
Status: DRAFT / G0 REVIEW ONLY
Author: ChatGPT
Owner: Claude
Implementer: Gemini / Antigravity Stage 3
Reviewer: Claude
Design reviewer: ChatGPT
Risk: HIGH
Volume: SMALL
Priority: P1

1. Baseline and authority

Repository:
martinhsu2010-blip/Martin-Hsu

Last confirmed C2a release commit: bd4b09f
Current CACHE: vh-2026-11-30-02

Claude must resolve the latest full main SHA during G0 and again after tooling maintenance, before implementation.

Required reading:

- COLLAB.md v3.7
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/T-018C2-draft-v1.0-chatgpt.md
- specs/T-018C2-g0-review-v1.0.md
- specs/T-018C2a-spec-v1.1.md
- specs/we03/fixture_plan.json
- Accepted C2a implementation and review evidence.

Binding decisions:

D-013, D-021, D-026, D-029, D-065, D-068, D-070, D-071, D-081, D-082, D-083, D-084 and D-085.

Binding C2 conditions include C2-C11 through C2-C18, as amended by D-083.

2. Implementer selection

Martin explicitly selected option B: Gemini Stage 3.

Reasons:

- Continuity with accepted B, C1 and C2a implementations.
- Existing familiarity with fixture data and registry contracts.
- Deterministic replay mathematics can be independently verified.
- Scope is limited to a small, isolated test subsystem.

The render-path integration remains HIGH risk.

COLLAB section 4.3 applies in full.

This selection applies to C2b only.

3. Mandatory pre-start device evidence

D-083 supersedes the original nine-cell C2 pre-start requirement.

Before C2b implementation:

Cell A:
Galaxy S26 Ultra / PHONE_MED / CBD day.

Cell B:
Galaxy Tab S11 / TABLET_MED / CBD day.

Both cells require:

- Current release.
- ?fps=1.
- Manually fixed preset.
- fpsCap = 30.
- Three complete MEASURE windows.
- Average FPS >= 29.1 per window.
- Recorded CACHE, resScale, viewport, refresh rate, timeOfDay, position and movement state.
- Battery, charging and thermal information where available.

Claude must review and record the evidence.

Any B4 failure requires Martin's explicit decision.

Do not silently waive missing or failed evidence.

All nine original cells remain required before C3.

4. Objectives

Deliver:

1. Pure deterministic replay position calculation.
2. All six canonical A1 scenarios.
3. Accelerated and real-time replay modes.
4. Test-only observation camera integration.
5. Test-only destination switching.
6. Safe start, stop, completion and teardown.
7. Read-only replay diagnostics.
8. Production-state isolation.
9. Independent automated regression tests.

5. Non-goals

Do not implement:

- Production camera changes.
- Production fast travel.
- Player or vehicle teleportation.
- Dynamic chunk loading.
- Automatic LOD switching.
- Collision streaming.
- Predictive loading.
- Destination readiness.
- New residential assets.
- Fixture layout changes.
- Traffic, mission or vehicle handling changes.
- New save fields.
- C1 N-1/N-2 fixes.
- C2a N-4 test-maintenance changes.

C3 and later remain unauthorized.

6. File allowlist

Allowed:

- index.html
- tools/test/we03_c2b_replay_check.mjs
- tools/test/we03_c2b_browser_check.py

Production ceiling:

200 added plus changed lines in index.html.

Combined new test ceiling:

500 lines.

Report forecast at approximately 100 production lines and 300 test lines.

STOP if either ceiling is forecast to be exceeded.

No minification or test removal to fit the ceiling.

Forbidden:

- Existing test files.
- sw.js.
- manifest.webmanifest.
- .github/.
- Collaboration documents.
- specs/.
- New runtime files.
- New dependencies.
- External assets.

Claude performs tooling maintenance and CI wiring separately.

7. Runtime section and integration

Proposed section:

WE03C2B-REPLAY BEGIN

WE03C2B-REPLAY END

Proposed export:

window.__VH.we03c2b

Preserve the existing A2, B, C1 and C2a exports.

Use the actual accepted C2a public API.

Do not mutate frozen API objects.

Do not duplicate fixture data or asset generation.

Normal-mode initialization may define functions and an inert export only.

No replay instance, render wrapper, timer, rAF, listener or fixture allocation in normal mode.

Claude must inspect the accepted C2a lifecycle and determine the exact teardown integration.

If a change outside the new section is unavoidable, it requires an exact G0-approved integration point and regression assertion.

Do not weaken outside-block locks.

8. Activation requirements

Replay operations are available only when:

- A valid C2a test flag is active.
- C2a reports READY.
- The fixture session is valid.
- The current preset is supported by C2a.
- The requested replay scenario is valid.

No new production UI.

No automatic replay activation on page load.

No replay URL flag required in v1.0.

Replay is explicitly controlled through the test API.

Unsupported scenarios and invalid operations must fail closed without changing production state.

9. Canonical replay scenarios

Source:

specs/we03/fixture_plan.json

Seed: 20261128.

Reuse the accepted C2a embedded scenario definitions.

Do not modify canonical coordinates, durations, speeds or names.

S1_B1_border_sweep:

Duration: 84 s.
Speed: 12 m/s.
Waypoints:
(-10,1024)
(490,1024)
(-10,1024)

S2_B2_reversal:

Duration: 80 s.
Speed: 15 m/s.
Waypoints:
(-1000,945)
(-400,945)
(-1000,945)

S3_B3_diagonal:

Duration: 80 s.
Speed: 8 m/s.
Waypoints:
(-740,-910)
(-240,-510)

S4_far_view_avenue:

Duration: 100 s.
Speed: 6 m/s.
Waypoints:
(0,-100)
(0,-700)

S5_destination_switch:

Duration: 60 s.
Three 20-second observation holds:
(240,1080)
(-490,-710)
(-700,945)

S6_high_speed_pass:

Duration: 78 s.
Speed: 68 m/s.
Waypoints:
(0,-880)
(0,880)
(0,-880)
(0,880)

All coordinates are synthetic game-world test data.

They are not validated roads or production navigation routes.

10. Deterministic time and position

Replay position is a pure function of scenario and simulation time.

For continuous scenarios:

Distance travelled = declared speed × simulation time.

Interpolate by cumulative segment distance.

Clamp to the final waypoint once the path is exhausted.

Clamp simulation time to the declared scenario duration.

Reject non-finite timestamps and invalid scenarios.

Proposed position comparison tolerance:

Absolute X/Z error <= 0.000001 m against the independent mathematical oracle.

Do not integrate distance from rendered frame count.

Do not use vehicle speed, Math.random() or physics integration to calculate replay position.

11. Endpoint arithmetic

Preserve the independent G0 findings:

S1:
1,000 m.
Travel time 83.333... s.
Final hold approximately 0.667 s.

S2:
1,200 m.
Travel time exactly 80 s.

S3:
640.312... m.
Full traversal requires approximately 80.039 s.
At t = 80 s, the position remains approximately 0.312 m short of the final waypoint.

Do not snap S3 to the endpoint.

S4:
600 m.
Travel time exactly 100 s.

S6:
5,280 m.
Travel time approximately 77.647 s.
Final hold approximately 0.353 s.

For S5:

0 <= t < 20: first destination.
20 <= t < 40: second destination.
40 <= t <= 60: third destination.

No interpolation between S5 destinations.

12. Replay modes

Accelerated mode:

The test harness supplies simulation time directly.

No real-time waiting is required.

Arbitrary valid sample order is allowed for pure position queries.

Real-time mode:

Simulation time derives from an injected monotonic clock.

Elapsed time is calculated relative to replay start.

Do not accumulate per-frame delta errors.

Do not use frame count.

Proposed hidden-tab policy:

A visibility interruption invalidates the current real-time measurement run and stops replay safely.

Do not silently resume and classify the interrupted run as valid evidence.

Claude must approve the interruption mechanism and ensure it introduces no normal-mode listener.

13. Replay lifecycle

Proposed states:

OFF
RUNNING
COMPLETE
FAILED

Only one active replay session.

Start requires a valid READY fixture.

Starting while RUNNING must reject without modifying the current replay.

At declared duration:

- Enter COMPLETE.
- Retain the final observation pose.
- Stop advancing simulation time.

Explicit stop:

- Restore the renderer integration.
- Remove replay-owned callbacks or listeners.
- Clear active session references.
- Return to OFF.

Fixture teardown must stop the replay automatically.

A stale replay session must not control a new fixture session.

Repeated stop and teardown operations must be safe and idempotent.

14. Test API contract

Proposed operations, exact names subject to G0:

- listScenarios()
- samplePosition(scenario, time)
- start(scenario, mode)
- setTime(time), accelerated mode only
- stop()
- snapshot()

No public mutable state.

No direct exposure of renderer internals, camera objects or registry maps.

Return structured rejection reasons for invalid lifecycle operations.

Use a session identity to prevent stale operations from affecting a new replay.

No arbitrary production player teleport API.

15. Observation camera pose

Use the test observation position independently of the player.

Proposed fixed camera profile:

- Height: terrainHeight(x,z) + 8 m.
- Vertical viewing angle: 12 degrees downward.
- Preserve the existing game camera FOV and projection parameters.
- Continuous routes: horizontal heading follows the active segment.
- At direction reversals: use the outgoing segment heading.
- At the final waypoint: retain the last valid segment heading.
- S5: use a deterministic fixed heading approved during G0.

No camera smoothing that depends on frame count.

The pose must be reproducible from scenario and simulation time.

Claude must approve the proposed height, pitch and heading policy against fixture visibility and coastal viewpoints.

These are test-camera parameters, not production camera changes.

16. Renderer observation hook

Follow C2-C12.

Install an instance-level renderer.render wrapper only when replay starts.

Preserve the exact original function and its ownership state.

The wrapper applies the observation pose only when:

- The current replay session is valid.
- The camera argument is the intended game camera.
- The call is not an unrelated auxiliary camera pass.

Call the original renderer with its correct receiver and arguments.

Restore the camera in a finally-equivalent cleanup path, including when rendering throws.

Do not replace the renderer prototype.

Do not patch EffectComposer globally.

Do not modify production camera update functions.

On stop, restore the original render property descriptor or remove the temporary own property, as applicable.

Normal mode must preserve the original renderer method identity and property ownership.

17. Camera restoration and nested rendering

Preserve all camera state modified by the wrapper.

At minimum:

- Position.
- Quaternion.
- Local matrix.
- World matrix.
- Inverse world matrix.
- Relevant matrix update flags.

Do not change projection settings, near/far planes, layers or FOV.

Claude must inspect the actual three.js r160 rendering path and identify any additional state that requires restoration.

Nested renderer calls must not overwrite the outer saved camera state.

Use a reentrancy guard or equivalent bounded design.

Auxiliary reflection and shadow cameras must retain their intended behaviour.

Do not allocate new temporary vectors, matrices or quaternions on every render call.

Preallocate replay-owned scratch state during activation.

No normal-mode hot-loop allocations.

18. PostFX compatibility

Verify both:

- Direct renderer mode.
- EffectComposer / PostFX mode.

The observation pose must affect the intended world render in both modes.

Do not override full-screen postprocessing cameras.

Do not count an unrelated postprocessing pass as a fixture observation render.

If C2-C12's renderer wrapper cannot correctly support the existing composer path within scope, STOP and return to G0.

Do not silently disable PostFX.

19. Ocean reflection accounting

Carry C2a note N-2.

The existing Water reflection may render visible fixture meshes again.

Do not suppress reflections to improve test results.

Report main-pass and reflection-related draws separately where observable.

Use the established A2 all-pass accounting for total frame draw calls and triangles.

Do not claim one draw call per building per frame.

The accepted C2a contract is one draw call per visible building per applicable pass.

20. Production-state isolation

Replay must not modify:

- Player position.
- Vehicle transform or velocity.
- Physics bodies or shapes.
- Active player position.
- Traffic control.
- Delivery job.
- Mission state.
- Stunt state.
- Production fast-travel state.
- Camera preferences.
- Save schema.
- localStorage key set.

Do not call production teleportTo or fastTravelTo.

Do not pause or disable normal gameplay systems to improve benchmark results.

Ordinary game progression is allowed and must be distinguished from replay-caused changes through matched controls.

21. World-at-viewpoint limitation

C2b changes the observation viewpoint, not the active player position.

Existing systems that follow getActivePosition() remain player-centred.

Examples:

- Traffic.
- Tree colliders.
- Facade LOD.
- Site A LOD.
- Other proximity-based systems.

Therefore:

Fixture visibility and fixture rendering measurements are valid within the approved test scope.

Full world-at-viewpoint performance, collision readiness and destination readiness are not established by C2b.

Expose observation position separately from production player position.

Future C3/D/E1/E2 integration requires its own approved specification.

22. Fixture teardown integration

Replay must stop before C2a destroys its fixture session.

Required interruption cases:

- Explicit fixture teardown.
- Unsupported preset transition.
- Fixture session invalidation.
- Initialization or runtime failure.
- Repeated activation.
- Replay stop during rendering.

Do not create a second independent perpetual rAF chain merely to monitor fixture validity.

Use an approved existing lifecycle hook or bounded test-only integration.

If the accepted C2a API cannot guarantee safe teardown without modification, STOP and request an exact G0-approved integration change.

Do not alter asset registry ownership or disposal policy.

23. Diagnostics

Read-only snapshot should contain:

- Replay state.
- Fixture session identity.
- Scenario name.
- Replay mode.
- Simulation time.
- Declared duration.
- Observation X/Y/Z.
- Observation heading and pitch.
- Completion status.
- Interruption reason.
- Renderer wrapper installed status.
- Relevant world-render count.
- Error count.
- Camera restoration status.

Do not change the A2 HUD.

Do not duplicate A2 frame-time aggregation.

Use existing A2 diagnostics for performance evidence.

24. C2a carried notes

N-1:
Synchronous atlas and mask generation.

Record initialization and first-render costs separately from replay performance.

Do not redesign asset initialization in C2b.

N-2:
Water reflection may add rendering passes.

Apply section 19.

N-3:
Some box-built prototype faces are hidden.

Report actual triangles as geometry complexity, not visible architectural detail.

Do not redesign prototype meshes.

N-4:
Flaky world-mesh baseline in the C2a browser test.

Martin selected a separate Claude tooling-maintenance PR.

Gemini must not modify the existing C2a browser test.

25. N-4 maintenance requirements

Claude performs this work separately before the C2b implementation BASE is pinned.

The fixture teardown test must count fixture-owned meshes rather than unstable total world mesh counts.

Preserve independent resource-leak checks.

Required controls:

1. Unrelated world mesh removal does not cause a fixture leak failure.
2. A leaked fixture mesh still causes failure.
3. A leaked fixture resource still causes failure.
4. Missing fixture teardown still causes failure.
5. Existing normal-mode structural comparisons remain intact.

Do not globally remove scene regression checks.

Do not replace all resource assertions with fixture group counts alone.

Record the original failure shape and corrected test evidence.

No production game-code change or CACHE bump for tooling-only maintenance.

26. Deterministic acceptance gates

C2B-G01:
All six scenarios match canonical fixture data.

C2B-G02:
Position calculations match an independent oracle.

C2B-G03:
All segment boundaries and reversal points correct.

C2B-G04:
S3 endpoint shortfall preserved.

C2B-G05:
S5 destination-switch boundaries correct.

C2B-G06:
Replay positions independent of render FPS.

C2B-G07:
Accelerated and real-time modes agree at equal simulation times.

C2B-G08:
Invalid scenarios, timestamps and lifecycle operations rejected.

C2B-G09:
Replay requires a valid READY fixture.

C2B-G10:
Normal mode installs no wrapper, timer, listener or replay instance.

C2B-G11:
Direct rendering uses the intended observation pose.

C2B-G12:
PostFX rendering uses the intended observation pose.

C2B-G13:
Auxiliary cameras remain unaffected.

C2B-G14:
Camera state restored after successful rendering.

C2B-G15:
Camera state restored after an injected render exception.

C2B-G16:
Nested rendering preserves outer restoration state.

C2B-G17:
Stop restores original renderer method identity and property ownership.

C2B-G18:
Fixture teardown stops replay and restores renderer state.

C2B-G19:
Stale sessions cannot affect new fixtures.

C2B-G20:
No replay-caused production player, vehicle, mission or save changes.

C2B-G21:
Repeated replay cycles produce no persistent resource growth.

C2B-G22:
Normal-mode structural regression remains zero.

C2B-G23:
Existing C2a, C1, B and A2 checks remain valid.

C2B-G24:
PWA and save compatibility preserved.

27. Independent replay tests

Node tests:

- Read canonical fixture_plan.json from the approved BASE.
- Use an independent piecewise-distance oracle.
- Sample all six scenarios at 1/60 s intervals.
- Check exact boundaries and samples immediately before and after each boundary.
- Verify endpoint arithmetic.
- Verify invalid inputs and lifecycle transitions.
- Run at least 100 deterministic replay start/stop cycles using isolated test doubles.

Proposed FPS-independence schedules:

15, 30, 60 and 120 FPS.

Compare positions at common simulation timestamps.

Do not require identical rendered-frame counts.

Include an irregular frame schedule with skipped frames.

28. Browser tests

Use actual three.js r160 and the accepted C2a fixture loader.

Proposed minimum:

- All six scenarios in accelerated mode.
- Both PostFX modes.
- At least 20 replay start/stop cycles on a 40-object fixture.
- At least three fixture teardown-during-replay cycles.
- Representative 57/120-object LOD2 runs.
- Injected renderer exception.
- Nested render control.
- Unsupported-preset teardown.
- Renderer identity restoration.
- Save and production-state isolation.

Use deterministic test timestamps for CI.

Claude independently runs representative real-time replay measurements.

Do not replace actual teardown with page reload.

29. Negative controls

NC01:
Alter a canonical scenario coordinate.

NC02:
Alter declared speed or duration.

NC03:
Use rendered-frame count as simulation time.

NC04:
Snap S3 to its final waypoint.

NC05:
Interpolate S5 destinations.

NC06:
Use an incorrect segment at a reversal.

NC07:
Allow replay before fixture READY.

NC08:
Install renderer wrapper in normal mode.

NC09:
Override an auxiliary camera.

NC10:
Omit camera restoration after normal rendering.

NC11:
Omit camera restoration after a render exception.

NC12:
Overwrite saved state during nested rendering.

NC13:
Leave the renderer wrapper installed after stop.

NC14:
Fail to stop replay during fixture teardown.

NC15:
Accept a stale replay session.

NC16:
Mutate production player position.

NC17:
Persist replay state in localStorage.

NC18:
Leak replay-owned callbacks or resources.

Each mutation must fail an identifiable independent assertion.

Syntax failures and unrelated environment errors are not valid negative-control results.

Preserve the applicable original C2 negative controls, including NC19, NC20, NC21 and NC25.

30. Normal-mode structural regression

Without a valid fixture and explicit replay start:

Added fixture/replay scene meshes = 0.
Added draw calls = 0.
Added rendered triangles = 0.
Added geometry resources = 0.
Added material resources = 0.
Added texture resources = 0.
Added physics bodies = 0.
Added physics shapes = 0.
Added localStorage keys = 0.
Added network dependencies = 0.
Added replay callbacks = 0.
Added normal-mode render-wrapper work = 0.

Renderer method identity remains unchanged.

No additional normal-mode hot-loop allocation.

No fixture activation side effect.

31. Independent physics and rendering

Use D-029 and the accepted C1-C17/C2-C18 measurement procedure.

Physics:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.
- At least five fresh-session BASE/PR pairs per preset.
- 900 warm-up steps.
- 360 recorded steps.
- Median PR/BASE cap <= 1.25.
- Apply the existing BASE/BASE validity and extension procedure.
- Settled bodies and shapes must match.

Rendering:

Use the existing 12-cell normal-mode render grid.

Require matched reproducible inventories.

Normal-mode draw and triangle delta must be zero.

Do not convert an invalid baseline into PASS.

Claude must independently reproduce the measurements.

Headless frame times are not device FPS evidence.

32. Post-release device workload

Follow C2-C17.

Devices:

S26 Ultra / PHONE_MED.
Tab S11 / TABLET_MED.

Fixture sizes:

57 and 120.

Fixed LOD:

LOD2.

Scenarios:

S1 and S6.

This produces eight device/scenario combinations.

Record:

- CACHE.
- Preset and resScale.
- fpsCap.
- Fixture count and LOD.
- Initialization duration.
- First-render cost.
- Replay duration.
- Average FPS.
- P95/P99.
- Long-frame counts.
- Draw calls and triangles.
- Resource counts.
- Thermal/device conditions.
- Reflection and world-at-viewpoint limitations.

Record initialization separately from replay.

Test-mode B4 is informational, not a new performance hard gate.

A2 COMPLETE MEASURE windows and whole-scenario replay statistics must remain distinguishable.

Claude must specify the repeat count and exact measurement-window alignment during G0.

Do not claim 30 FPS capability for the 120-object fixture without valid evidence.

33. Performance governance

Existing HARD_GATE, SOFT_TARGET and PENDING_EVIDENCE classifications remain unchanged.

No new streaming budget.

No final C+ benefit claim.

No collision reduction claim.

No world-at-viewpoint readiness claim.

C2b establishes a reusable visual measurement driver.

34. Test locks and CI

Before implementation, Claude must inspect and maintain the outside-block locks for:

- A2.
- B.
- C1.
- C2a.

Authorize WE03C2B-REPLAY only.

Preserve original BASE pins.

Any approved external integration point must have an exact allowlisted diff.

Required self-controls:

- Authorized section accepted.
- Unrelated outside edit rejected.
- Adjacent stray edit rejected.
- Duplicate section rejected.
- Malformed section rejected.
- Existing assertions preserved.

Claude wires the new deterministic tests into CI.

Playwright 1.55.0 unless an approved newer version exists.

Timing-sensitive measurements remain independent evidence.

PRECACHE unchanged.

35. Mandatory regression inventory

Run all current AGENTS.md and repository CI checks.

Include:

Syntax, i18n, HUD, camera, traffic, collision, suburb, urban, Site A, A2, B, C1, C2a, C2b, PWA offline and save compatibility.

Claude confirms exact filenames and commands from the current repository.

Do not invent missing commands or test results.

36. Risk mapping

R01 — Replay arithmetic:
G01–G07 / NC01–NC06.

R02 — Invalid activation:
G08–G10 / NC07–NC08.

R03 — Renderer interference:
G11–G17 / NC09–NC13.

R04 — Stale session and teardown:
G18–G19 / NC14–NC15.

R05 — Production-state corruption:
G20 / NC16–NC17.

R06 — Resource and callback leaks:
G21 / NC18.

R07 — Existing-system regression:
G22–G24 / sections 30–35.

R08 — Invalid performance conclusions:
Sections 19, 21, 24, 32 and 33.

R09 — Premature implementation:
Section 3 and pre-start requirements.

37. STOP conditions

STOP if:

- Either D-083 reference device cell is incomplete.
- Required B4 evidence fails without an explicit Martin decision.
- N-4 tooling maintenance is unresolved.
- Existing test-lock maintenance is incomplete.
- Production or test line ceilings are forecast to be exceeded.
- The accepted C2a API cannot support safe replay teardown.
- Production camera or teleport logic requires modification beyond the approved integration.
- Direct or PostFX rendering cannot be isolated.
- Camera restoration fails.
- Auxiliary camera behaviour changes.
- Production state or save isolation fails.
- A replay hook remains installed in normal mode.
- Existing tests must be weakened.
- Independent measurements are invalid or unreproducible.
- Another code PR remains active.
- Stage 3 pre-start or D-013 branch-protection checks are incomplete.

Return to Claude and ChatGPT for a reviewed correction.

No silent scope expansion.

38. PR deliverables

Report:

- Full BASE and head SHAs.
- Branch name.
- File and line counts.
- Exact integration points.
- Replay API.
- Scenario arithmetic.
- Camera pose policy.
- Direct/PostFX evidence.
- Camera restoration evidence.
- Teardown and stale-session evidence.
- G01..G24 results.
- NC01..NC18 results.
- Existing regression results.
- Independent physics and rendering evidence.
- Known limitations.
- Unexecuted tests.

39. Claude G0 checklist

C2B-R01:
Gemini Stage 3 routing and test completeness.

C2B-R02:
D-083 two-cell pre-start requirement.

C2B-R03:
Canonical scenarios and arithmetic.

C2B-R04:
Actual accepted C2a API compatibility.

C2B-R05:
Replay lifecycle and fixture teardown integration.

C2B-R06:
Real-time interruption policy.

C2B-R07:
Observation camera height, pitch and heading.

C2B-R08:
Renderer wrapper and property restoration.

C2B-R09:
Nested rendering and Water reflection.

C2B-R10:
Direct/PostFX compatibility.

C2B-R11:
Camera matrix restoration and exception handling.

C2B-R12:
Production-state and save isolation.

C2B-R13:
Normal-mode structural isolation.

C2B-R14:
Negative controls and independent test coverage.

C2B-R15:
200/500-line feasibility.

C2B-R16:
N-4 independent tooling PR and test locks.

C2B-R17:
D-029 physics and render-grid methodology.

C2B-R18:
Post-release device workload and window alignment.

C2B-R19:
CI, offline compatibility and release.

C2B-R20:
No authorization of later tasks or numeric budgets.

40. Approval and pre-start sequence

This document is a draft only.

Before Gemini starts:

1. Claude completes G0.
2. Martin approves the reviewed specification.
3. Claude registers T-018C2b.
4. Both D-083 device reference cells are completed and reviewed.
5. Claude completes the separate N-4 tooling PR.
6. Required outside-block lock maintenance is merged.
7. Claude completes the Stage 3 pre-start audit.
8. D-013 branch protection is verified.
9. The shared single-code-PR lock is confirmed.
10. Claude supplies the latest full implementation BASE SHA.
11. Claude issues the formal Gemini implementation prompt.

Proposed branch:

gemini/T-018C2b-replay-observation

Claude handles CI, documentation, merge and release.

C3 and later remain unauthorized.

All nine device baseline cells remain required before C3.

Production streaming, formal numeric streaming budgets and WE-04..WE-09 remain unauthorized.

END OF SPEC.