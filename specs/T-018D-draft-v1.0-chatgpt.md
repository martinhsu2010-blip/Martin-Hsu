T-018D — WE-03D Collision Streaming Spec v1.0

0. Metadata

- Status: DRAFT / PROPOSED — NOT APPROVED
- Author: ChatGPT
- Task: T-018D
- Series: WE-03 C+ Hybrid World Streaming
- Priority: P1
- Risk: HIGH
- Volume: SMALL
- Implementer: Claude-impl
- Code reviewer: Codex, read-only
- Independent reviewer and release owner: Claude-review
- Final approver: Martin
- Proposed classification: Class B under D-087
- Design BASE: fc83810dce6fc1bebaece995161199e29581e6fe
- BASE CACHE: vh-2026-12-01-02
- Latest decision: D-097
- Dependency: T-018C4 Done

Routing reason: Martin selected Claude Code under D-071 and D-081. Claude-impl continues from the accepted C3/C4 architecture. Two separate Claude conversations and independent Codex review are required, increasing Claude usage and review cost.

This draft does not authorize implementation.

1. Required reading

- COLLAB.md v3.7
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- LOG.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/T-018B-spec-v1.1.md
- specs/T-018C3-spec-v1.1.md
- specs/T-018C4-spec-v1.1.md
- specs/T-018C4-g0-review-v1.0.md
- specs/T-018C4-review-pr194-v1.0.md

Relevant decisions: D-013, D-029, D-065, D-071, D-081, D-087, D-092–D-097.

Binding series conditions, particularly N5, N7, N10, and subsequent Martin-approved decisions take precedence over this draft.

2. Objective

Implement an independently managed collision lifecycle for the accepted synthetic streamed fixtures.

The collision subsystem must:

1. Prepare necessary static collision bodies before simulated dynamic objects reach them.
2. Add and remove bodies only at the authorized physics safe point.
3. Retain collision bodies while protected by contacts, constraints or relevant dynamic-object proximity.
4. Remain independent of visual LOD and visual residency.
5. Preserve all existing production-world collision behaviour.
6. Provide deterministic tests and measurable readiness diagnostics.

Primary series acceptance:

WS12: zero body/shape mutations during physics stepping.

WS13: zero duplicate bodies, protected-body removals and necessary collision readiness misses.

3. Non-goals

Do not implement:

- Migration of existing world buildings.
- Changes to existing terrain or road collisions.
- Changes to existing tree collision management.
- Changes to traffic physics.
- Changes to player or vehicle handling.
- Changes to vehicle speed, nitro or upgrades.
- Production fast travel or respawn readiness.
- Predictive chunk residency belonging to E1.
- Destination readiness belonging to E2.
- New building construction.
- Changes to save data.
- New external assets.
- HLOD runtime.
- Final production streaming budgets.

WE-04 through WE-09 remain unauthorized.

4. Test classification and isolation

Proposed Class B under D-087 because D introduces a guarded pre-step integration point in the existing game loop.

Normal gameplay must create:

- Zero D-owned bodies.
- Zero D-owned shapes.
- Zero D-owned collision sessions.
- Zero D-owned scene meshes.
- Zero new timers or animation callbacks.
- Zero new persistent storage.
- Zero new draw calls.

The only proposed normal-path runtime difference is the minimal inactive guard at the authorized pre-step integration point.

Do not claim Class A structural identity when a game-loop hook has been added.

Class B regression requirements apply unless Claude G0 establishes and Martin approves another valid architecture.

5. Runtime architecture

New section:

WE03D-COLLISION-LIFECYCLE BEGIN/END

Proposed public namespace:

window.__VH.we03d

D owns:

- Collision session lifecycle.
- Collision descriptors.
- Canonical collision records.
- Collision request generations.
- Pending preparation.
- Body ownership.
- Safe-point mutation queues.
- Contact and constraint protection.
- Readiness diagnostics.

B remains the canonical spatial-data contract.

C3 and C4 retain ownership of visual resources and visual lifecycle.

D must not mutate C3/C4 meshes, materials, asset handles or visual states.

D must not use visual ACTIVE as a prerequisite for necessary collision activation.

D must not use visual UNLOADED as permission to remove a protected collision body.

G0 must verify whether the accepted B collision_state API supports the required transitions.

If it does not, prefer a D-owned collision sidecar keyed by canonical object_id rather than unauthorized edits to B.

The authoritative collision state must be unambiguous. Do not maintain two conflicting authoritative states.

6. Frozen-section governance

A2, B, C1, C2a, C2b, C3 and C4 remain frozen at their accepted versions.

Claude-review prepares the required lock-maintenance PR before implementation.

The lock must:

- Authorize the new D section.
- Authorize only the exact approved pre-step integration point.
- Preserve all previously frozen sections.
- Pin the accepted BASE.
- Reject unauthorized changes outside the D section and integration whitelist.
- Preserve existing regression assertions.
- Include identifiable negative controls.

Proposed outside-section integration ceiling: 12 added or changed lines.

This ceiling is included in the 500-line production limit.

Any additional integration location requires G0 and Martin approval.

7. Test activation

Proposed explicit test flag:

we03collision=1

Proposed combined URL:

?we03stream=120&we03slod=auto&we03collision=1&fps=1

Valid fixture counts:

40, 57, 60, 120.

Supported presets:

- PHONE_LOW
- PHONE_MED
- TABLET_MED
- DESKTOP_HIGH

Preserve D-095: the seven remaining presets are PENDING_EVIDENCE and fail closed for combined auto sessions.

Reject:

- Duplicate collision flags.
- Invalid flag values.
- Missing or invalid fixture configuration.
- Conflicting Control A configuration.
- Unsupported preset.
- Simultaneous duplicate D sessions.

Do not change existing C3/C4 URL semantics.

The absence of we03collision=1 must leave all existing accepted visual modes unchanged.

A test-only D controller may also be instantiated through an injected deterministic harness.

G0 must confirm the exact boot sequence and compatibility with the existing C3/C4 parser.

8. Observation and physics authority

Collision authority must use actual simulated dynamic-body positions and velocities.

A replay camera pose is not a physical player position.

Do not create collision readiness claims from camera movement alone.

Use the actual active player or vehicle body, plus relevant dynamic bodies whose swept volumes may intersect D-owned colliders.

For automated replay tests, use explicit test-owned physical probes or a deterministic isolated cannon-es harness.

Do not move the real player merely to match the C2b camera.

Do not introduce new production teleport behaviour.

G0 must verify the available player-body, vehicle-body and traffic-body access paths.

9. Canonical fixture contract

Reuse the accepted canonical synthetic fixture data.

Each collision object must retain:

- object_id
- prototype_id
- canonical bounds
- owner chunk
- coverage chunks
- fixed collision descriptor
- collision generation

Use canonical object_id deduplication across coverage chunks.

No independent body may be created for a coverage reference.

The 60/120 fixtures remain stress-only populations.

Do not modify district_plan.json or WE-01/WE-02 capacity verdicts.

10. Collision geometry

Proposed prototype policy:

- R01: one static Box.
- R02: one static Box.
- R05: one static Box.
- R08: one static Box.

Maximum permitted shapes per canonical object: four.

Any use of multiple shapes requires an explicit G0-approved descriptor and justification.

Body mass: 0.

Body type: STATIC.

Collision dimensions derive from canonical prototype dimensions and fixture placement.

The descriptor must include finite positive half-extents, world position and orientation.

Use the same placement and terrain-height reference as the accepted visual fixture.

Do not derive collision geometry from the currently active visual LOD.

Do not include roof decoration, window geometry or other decorative details as individual shapes.

G0 must verify the actual C2a prototype dimensions, orientation and ground alignment before fixing the descriptors.

No invisible collision volume may extend into an unrelated legal road or production object merely because of an incorrect footprint or height.

11. Collision filters and ownership

Use an explicitly reviewed collision group/mask policy.

Do not modify existing production collision filters.

The test-owned collider must interact with the intended physical test probes and approved relevant bodies.

All D-owned bodies must be tracked by exact object identity and canonical object_id.

D must never remove a body it did not create and own.

Do not identify ownership solely through a body name, array index or mutable userData field.

Do not reuse visual asset handles as physics ownership handles.

G0 must audit existing cannon-es filter assignments and approve a compatible test policy.

12. Dynamic activation radius

Binding series formula:

R_enter = max(140 m, v × T_ready + 64 m)

R_leave >= R_enter + 40 m

Where:

- v is the relevant dynamic-object speed in m/s.
- T_ready is the measured and validated upper preparation-time bound in seconds.

T_ready includes:

- Observation sampling delay.
- Reconciliation delay.
- Preparation queue delay.
- Body construction.
- Safe-point commit delay.
- Time until the body is available to the next physics step.

Do not substitute average preparation time or P95 for a validated upper bound.

Initial calibration candidate: T_ready = 1.0 s.

This value is a test hypothesis, not an accepted safety bound.

G0 must inspect A1 speed evidence and determine the required calibration procedure.

If no validated bound exists, mark the radius configuration UNCALIBRATED.

An uncalibrated configuration must not claim physical readiness.

13. Velocity policy

Use finite world-space body velocity.

Use a conservative speed magnitude for radius selection.

For multiple relevant dynamic bodies, compute required coverage for each and use the union of their required canonical objects.

Do not use only the player's speed when another relevant dynamic body may reach a collider first.

Do not clamp the required radius to an arbitrary maximum that violates the readiness formula.

G0 must confirm the maximum supported game speed, including upgrades, nitro and relevant airborne movement.

The series G0 identified approximately 113 m/s before additional upgrade and airborne effects.

This is a reference value, not a verified final maximum.

14. Distance and retention

Use distance to the canonical footprint AABB.

Entry:

An object becomes required at distance <= R_enter.

Retention:

A resident object remains retained at distance <= R_leave.

Removal eligibility begins only beyond R_leave for all relevant dynamic bodies.

Contact, constraint and swept-volume protection override distance-based removal.

Deduplicate canonical objects across overlapping observation envelopes.

Proposed reconciliation interval: 250 ms.

Protection and final removal eligibility must be checked at every relevant pre-step commit, not only at the slower reconciliation interval.

15. Collision lifecycle

Proposed D-owned states:

- UNLOADED
- QUEUED
- PREPARING
- READY_TO_ADD
- ACTIVE
- REMOVE_PENDING
- FAILED

Normal progression:

UNLOADED -> QUEUED -> PREPARING -> READY_TO_ADD -> ACTIVE

Removal progression:

ACTIVE -> REMOVE_PENDING -> UNLOADED

Cancellation before ACTIVE returns to UNLOADED and releases preparation resources.

A pending removal may return to ACTIVE when the object becomes required or protected again.

READY_TO_ADD is not physically READY.

A necessary object is physically READY only after successful insertion into the correct physics world and ownership validation.

No duplicate body may exist for the same canonical object_id.

16. Safe-point integration

The accepted game currently contains one physicsWorld.step call in animate.

Proposed integration position:

After updateTrafficPhysics and refreshTreeColliders, before recordFps.beforeStep and physicsWorld.step.

The D safe-point function is the sole live-world mutation entry.

Preparation may occur outside this function only if it does not mutate physicsWorld.

Body addition, body removal and required broadphase invalidation occur inside the authorized safe point.

No D body or shape mutation is allowed:

- During physicsWorld.step.
- Inside a physics contact callback.
- Inside a collision event listener.
- From an asynchronous completion callback.
- From a visual LOD callback.
- From a renderer callback.

Do not add a second production physicsWorld.step call.

Do not monkey-patch the production step function to bypass the integration contract.

An isolated test harness may instrument stepping for verification.

17. Body insertion

Before insertion, validate:

- Session identity.
- Canonical object_id.
- Collision generation.
- Current requirement.
- Descriptor validity.
- Body ownership.
- Absence of an existing canonical body.
- Correct physics-world identity.

After successful insertion:

- Verify exact body membership.
- Update authoritative collision state.
- Update body and shape accounting.
- Mark broadphase dirty where required by the accepted cannon-es integration pattern.

If insertion fails, do not mark the object ACTIVE or READY.

Report the failure and any required rollback.

18. Contact and constraint protection

A D-owned body must not be removed while:

- It participates in a relevant current or previous-step contact.
- It is referenced by an active constraint.
- A relevant dynamic body's conservative current or swept bounds overlap its protected bounds.
- Required contact information is unavailable and safe removal cannot be established.

Protection must be checked immediately before removal.

Use a conservative fallback when contact data is incomplete.

Do not rely exclusively on contact events that may be delayed or absent.

Do not rely on distance alone.

G0 must verify the actual cannon-es contact and constraint APIs and compare them with the accepted treeInteracting implementation.

Proposed minimum protection retention: two consecutive completed physics steps without contact, constraint or swept-volume protection before removal.

This is an additional conservative test parameter subject to G0 review.

19. Removal and teardown

Normal removal requires:

1. Object no longer required.
2. Object outside all relevant retention envelopes.
3. No active protection.
4. Valid current generation.
5. Exact D-owned body identity.
6. Authorized pre-step safe point.

Teardown must cancel pending requests and prevent new requests.

Live-world teardown must not bypass contact protection.

If protected bodies remain, expose TEARDOWN_PENDING and continue safe-point cleanup.

Do not report teardown complete while owned bodies remain.

A test-only isolated world may be destroyed as a whole after stepping has stopped and ownership is verified.

G0 must define the exact live-session shutdown and preset-change behaviour, including protected bodies that cannot immediately be removed.

20. Generation safety

Each collision request identity includes:

- Collision session ID.
- Canonical object_id.
- Collision generation.
- Descriptor revision.
- Physics-world identity.

Validate identity at preparation completion and again at insertion.

Invalidate pending requests on cancellation, incompatible descriptor change, session teardown or restart.

A stale completion must not:

- Insert a body.
- Reactivate an unloaded object.
- Remove a current body.
- Modify another session.
- Modify visual state.
- Remove a foreign body.

Inject delayed and out-of-order preparation completions for deterministic testing.

At least 100 stale completions must be tested.

21. Scheduling

Proposed D limits:

- Reconciliation interval: 250 ms.
- Body preparation starts: at most 4/frame.
- Body additions: at most 4/frame.
- Body removals: at most 4/frame.
- Aging threshold: 1,000 ms.

These are provisional test values.

Priority:

1. Necessary collision readiness.
2. Required cancellation and ownership cleanup.
3. Protected-body retention.
4. Non-urgent removal.

Within equal priority, use deterministic distance and canonical object_id ordering, with aging for finite sustainable workloads.

Do not create an unbounded synchronous body-construction loop.

Do not silently add an independent unrestricted CPU budget to C3/C4.

Measure D work separately and report combined visual/collision streaming CPU work.

The unified predictive scheduler remains E1 scope.

If a collision deadline cannot be met under the proposed limits, record a readiness miss and fail the affected test.

Do not hide a miss by changing production vehicle speed, physics timestep or player position.

22. Readiness contract

A test area may report READY only when every currently required collision object is physically ACTIVE.

Readiness must be calculated from actual body membership and current requirement, not queue length alone.

Track:

- Required object count.
- Ready object count.
- Missing required object count.
- Earliest unmet deadline.
- Maximum readiness delay.
- Readiness misses.

Initial preparation must complete before a controlled physical traversal begins.

For ongoing traversal, readiness must remain valid before the dynamic body can reach a necessary collider.

A body that becomes ready after the probe passes its required collision boundary counts as a miss.

Do not retroactively classify such a traversal as successful.

Production destination readiness and teleport gating remain E2 scope.

23. Resource budgets

Series reference budgets:

- Additional active bodies: 32.
- Additional active shapes: 128.

These remain provisional series budgets, not newly approved production hard gates.

One body per canonical object and no more than four shapes per object are proposed structural requirements.

Recompute actual maximum simultaneous collision demand for:

- 40 fixtures.
- 57 fixtures.
- 60 fixtures.
- 120 fixtures.
- Validated maximum-speed activation radii.
- Multiple relevant dynamic-body envelopes.
- Protected-body retention.

Report any budget exceedance.

Never remove a necessary or protected body merely to satisfy a resource-count target.

If a required scenario exceeds the provisional resource budget, return to G0 for an explicit decision.

24. Failure policy

Invalid descriptors, ownership violations, invalid generations and foreign-world references are non-retryable.

Proposed transient retry delays: 250 ms and 1,000 ms.

Maximum two retries after the initial attempt.

Retry only while the same request generation remains required.

No retry may hide a readiness miss.

A failed necessary collider prevents READY.

Do not create fallback collision geometry with guessed dimensions.

Do not modify the existing production physics configuration to recover from D failures.

25. Diagnostics

Expose immutable diagnostic snapshots through window.__VH.we03d.

Proposed fields:

- Session state and ID.
- Preset.
- Fixture count.
- Required and retained object counts.
- Collision state counts.
- Owned body count.
- Owned shape count.
- Pending additions and removals.
- Protected body count.
- Protection reasons.
- Duplicate body violations.
- Foreign-body mutation attempts.
- Mid-step mutation violations.
- Stale completions.
- Rejected stale commits.
- Readiness misses.
- Maximum readiness delay.
- Preparation latency.
- Queue age.
- Current speed.
- Activation and retention radii.
- T_ready calibration status.
- Scheduler CPU time and overruns.
- Physics step timing.
- Teardown status.

Do not add a production HUD.

Preserve existing A2 and fps=1 diagnostics.

Do not expose mutable ownership maps through the public snapshot.

26. Deterministic regression tests

D-G01: normal-mode structural isolation.

D-G02: URL activation and invalid-flag rejection.

D-G03: supported preset validation.

D-G04: canonical object deduplication across coverage chunks.

D-G05: exact fixture populations and ownership.

D-G06: finite valid prototype collision descriptors.

D-G07: one body per canonical object and shape ceiling.

D-G08: collision geometry invariant across LOD0/1/2/OUT.

D-G09: footprint distance and exact radius boundaries.

D-G10: dynamic radius formula and unit conversion.

D-G11: multiple relevant dynamic-body coverage union.

D-G12: invalid observation and velocity handling.

D-G13: uncalibrated readiness rejection.

D-G14: safe-point insertion.

D-G15: safe-point removal.

D-G16: WS12 zero mutations during physics stepping.

D-G17: WS13 zero duplicate bodies.

D-G18: active-contact removal protection.

D-G19: active-constraint removal protection.

D-G20: swept-volume removal protection.

D-G21: incomplete contact information conservative fallback.

D-G22: protection rechecked immediately before removal.

D-G23: pending removal cancelled on re-entry.

D-G24: at least 100 stale preparation completions.

D-G25: stale completion after session restart.

D-G26: stale completion after object eviction and re-entry.

D-G27: foreign-body mutation rejection.

D-G28: bounded preparation, addition and removal scheduling.

D-G29: deterministic queue ordering and aging.

D-G30: failed insertion does not mark READY.

D-G31: non-retryable failure handling.

D-G32: bounded transient retries.

D-G33: initial collision readiness before physical traversal.

D-G34: ongoing readiness at validated maximum test speed.

D-G35: actual physical blocking in cannon-es.

D-G36: readiness miss detected when a required collider is intentionally delayed.

D-G37: teardown with protected bodies.

D-G38: repeated activation and teardown without sustained resource growth.

D-G39: fixed and auto visual-mode independence.

D-G40: existing production physics and tree-collider behaviour unchanged.

D-G41: frozen-section and integration-whitelist protection.

D-G42: no save, offline or unrelated runtime changes.

27. Negative controls

NC01: activate D without a valid test flag.

NC02: accept unsupported preset.

NC03: duplicate canonical body through coverage references.

NC04: invalid collision dimensions.

NC05: exceed per-object shape ceiling.

NC06: change collision geometry on visual LOD switch.

NC07: incorrect dynamic-radius formula.

NC08: ignore a relevant dynamic body.

NC09: mark an uncalibrated configuration READY.

NC10: mutate physicsWorld during step.

NC11: remove an active-contact body.

NC12: remove an active-constraint body.

NC13: ignore swept-volume protection.

NC14: skip final protection recheck.

NC15: accept stale collision generation.

NC16: accept stale session completion.

NC17: remove a foreign body.

NC18: exceed the shared per-frame mutation limits.

NC19: starve eligible work indefinitely.

NC20: mark failed insertion ACTIVE.

NC21: retry a non-retryable ownership error.

NC22: report READY with missing required bodies.

NC23: delay a necessary collider until after physical arrival.

NC24: force teardown of a protected body.

NC25: leak bodies across repeated sessions.

NC26: modify a frozen visual section.

NC27: change existing production collision behaviour.

NC28: treat camera replay movement as physical collision evidence.

Each negative control must fail the intended assertion, not merely trigger an unrelated exception.

28. Real cannon-es verification

Use the actual cannon-es 0.20 engine.

Deterministic isolated-world tests must verify:

- Static-body collision response.
- Actual contact generation.
- Constraint protection.
- Correct body membership.
- Safe insertion and removal.
- Broadphase update behaviour.
- Collision continuity during visual LOD changes.
- Controlled physical traversal.

Use test-owned dynamic probes with documented shape, mass, initial state, timestep and velocity.

Do not use camera-only replay as proof of physical blocking.

Distinguish streaming readiness failures from engine-level discrete-step tunnelling.

If tunnelling occurs with an already-resident collider, report it separately and return to G0 if it prevents a valid acceptance test.

Do not change production physics parameters to make the test pass.

29. Browser verification

Minimum proposed matrix:

- All four supported presets: activation and teardown smoke tests.
- 40 fixtures: real-world safe-point integration.
- 57 fixtures: normal collision demand.
- 60 fixtures: stress-only population.
- 120 fixtures: worst synthetic stress population.
- Fixed LOD2 and auto LOD: collision descriptor invariance.
- At least 100 controlled activation/removal cycles.
- At least 100 stale completion events.
- Contact-protected removal.
- Constraint-protected removal.
- High-speed physical probe traversal.
- Session restart.
- Invalid URL isolation.

Browser tests must distinguish actual game-world physics from isolated test-world physics.

Any required test that cannot safely use the production world must use a clearly labelled isolated harness and retain separate live safe-point integration evidence.

No camera-only result may be reported as WS13 physical proof.

30. Independent paired physics measurements

Class B requires D-029 paired measurements.

Claude-review must independently measure BASE and PR under identical conditions.

At least five paired runs per required scenario, subject to the binding D-029 procedure.

Report:

- Individual physics step measurements.
- Paired ratios.
- Median ratio.
- Bodies and shapes.
- Renderer draw calls.
- Rendered triangles where relevant.
- Scene and preset.
- Fixture count.
- Observation source.
- Test duration.
- Browser and runner configuration.

Normal-mode regression:

- Additional bodies = 0.
- Additional shapes = 0.
- Additional draw calls = 0.
- Physics median ratio <= 1.25, subject to binding D-029 interpretation.

Active-mode comparison:

- Control A: no synthetic collision bodies.
- Control B: all required synthetic collision bodies resident.
- Experimental D: streamed synthetic collision bodies.

Use equivalent physical traversal and matched fixture descriptors.

Report the active-mode benefit separately from normal-mode regression.

Do not require zero additional bodies in the intentionally active collision test.

Do not infer device FPS from headless measurements.

31. Acceptance classification

HARD_GATE:

- WS12 mid-step mutation violations = 0.
- WS13 duplicate bodies = 0.
- Protected-body removals = 0.
- Necessary collision readiness misses = 0 in required valid scenarios.
- Foreign-body mutations = 0.
- Stale insertion commits = 0.
- Collision geometry changes due to LOD = 0.
- Per-object body count <= 1.
- Per-object shape count <= 4.
- Normal-mode additional bodies/shapes/draw calls = 0.
- Required D-029 regression gates.
- No unauthorized frozen-section changes.
- Required regression suites pass.
- Negative controls fail as intended.
- Required CI green.

SOFT_TARGET:

- Reduced resident collision-body count relative to all-resident control.
- Reduced or non-regressing active-mode physics cost.
- Bounded queue delay and preparation cost.
- Provisional 32-body / 128-shape budget.

PENDING_EVIDENCE:

- Final T_ready bound.
- Maximum supported physical traversal speed.
- Final production collision budgets.
- Multi-body coverage demand.
- Device-specific performance.
- Combined visual/collision scheduler budget.
- Production-world migration feasibility.

All proposed classifications require G0 and Martin approval.

32. File whitelist and line ceilings

Production:

- index.html, new WE03D-COLLISION-LIFECYCLE section.
- Exact G0-approved pre-step integration point.

Production ceiling: 500 added plus changed lines.

Proposed outside-section integration ceiling: 12 lines, included in the 500.

New tests:

- tools/test/we03_d_collision_lifecycle_check.mjs
- tools/test/we03_d_browser_check.py

Proposed combined test ceiling: 1,200 lines.

Checkpoints:

- Production: 250 lines.
- Tests: 700 lines.

If the task cannot fit safely, STOP and request a sequential split or explicitly approved revised ceiling.

Do not compress implementation or weaken tests to meet the ceiling.

Claude-impl must not modify:

- sw.js
- CACHE
- specs/
- Collaboration documents
- .github/
- Binary assets
- Existing tests without explicit authorization
- Other runtime files

Claude-review owns lock maintenance, CI wiring and release.

33. Pre-start audit

Before implementation:

1. Complete G0.
2. Obtain Martin's explicit specification approval.
3. Merge task registration.
4. Merge lock maintenance.
5. Verify D-013 protection.
6. Confirm no other open code PR.
7. Audit the actual physicsWorld.step call site.
8. Audit cannon-es contact and constraint access.
9. Audit collision groups and masks.
10. Confirm B collision-state API or approved sidecar.
11. Confirm fixture geometry descriptors.
12. Establish the approved T_ready calibration method.
13. Confirm test-world and live-world isolation.
14. Run required BASE regression checks.
15. Supply the full latest implementation BASE SHA.

Branch:

claude-impl/T-018D-collision-streaming

The design BASE is not the later implementation BASE.

34. Review and release

Claude-impl opens one code PR.

Codex performs independent read-only code review.

Claude-review uses a separate fresh conversation and independently verifies tests, measurements and governance.

Both reviewers must approve the same implementation head SHA.

Any code revision requires renewed review of affected evidence.

Martin explicitly authorizes merge.

Claude-review handles:

- Merge.
- CI wiring.
- CACHE update.
- Live/offline verification.
- Release documentation.
- Final acceptance evidence.

Do not authorize T-018E1 automatically.

35. Device verification

Proposed Class B device cells:

- Galaxy S26 Ultra / PHONE_MED.
- Galaxy Tab S11 / TABLET_MED.

Use fps=1, manually fixed preset and documented resolution scale, FPS cap, refresh rate and CACHE.

Record normal-mode regression evidence and approved active collision test evidence separately.

Target reference: 30 FPS.

At a 30 FPS cap, series average reference: >= 29.1 FPS.

Other frame-time criteria follow binding series governance.

Do not use a camera-only replay to claim collision readiness.

G0 must approve the actual device test route, physical test configuration, measurement duration and required acceptance cells before implementation.

Do not downgrade required Class B device evidence to information-only without explicit approval.

36. G0 decision requests

G0-01: Confirm Class B classification.

G0-02: Confirm exact pre-step integration point and outside-section whitelist.

G0-03: Confirm B collision-state API or D-owned sidecar.

G0-04: Confirm test activation and boot isolation.

G0-05: Confirm canonical prototype collision descriptors.

G0-06: Confirm collision group/mask policy.

G0-07: Confirm relevant dynamic-body observation sources.

G0-08: Confirm maximum-speed evidence and T_ready calibration.

G0-09: Recompute body/shape demand for 40/57/60/120 fixtures.

G0-10: Confirm contact, constraint and swept-volume protection.

G0-11: Confirm protected-body teardown behaviour.

G0-12: Confirm generation and ownership contracts.

G0-13: Confirm scheduling limits and combined CPU accounting.

G0-14: Confirm actual cannon-es physical traversal evidence.

G0-15: Confirm D-029 paired measurements and device acceptance cells.

G0-16: Confirm frozen-section governance.

G0-17: Confirm 500 production / 1,200 test line feasibility.

G0-18: Confirm WS12/WS13 test adequacy and negative controls.

37. Stop conditions

STOP if:

- Required physical APIs are unavailable.
- Existing production physics must be changed beyond the whitelist.
- A frozen section must be modified without authorization.
- Necessary collision readiness cannot be established.
- T_ready cannot be validated.
- A protected body can be removed.
- A foreign body can be modified.
- A stale completion can insert a body.
- Required physical tests cannot distinguish camera movement from actual body movement.
- Required regression fails.
- The line ceiling cannot be respected.
- A required G0 decision remains unresolved.

Report the blocker rather than opening an out-of-scope PR.

38. Completion definition

T-018D is Done only after:

- Final specification approved.
- Implementation completed.
- Codex and Claude-review approve the same SHA.
- Required WS12/WS13 tests pass.
- Required Class B regression and device evidence accepted.
- Mandatory CI passes.
- Martin authorizes merge.
- Claude-review publishes the release.
- Martin explicitly accepts the task.

Completion does not authorize predictive streaming, destination readiness, production-world migration, new construction or WE-04 through WE-09.

END OF SPEC — T-018D v1.0 DRAFT.