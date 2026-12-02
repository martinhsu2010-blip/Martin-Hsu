T-018E2 — WE-03E2 Destination Readiness Spec v1.0

0. Metadata

- Status: DRAFT / PROPOSED — NOT APPROVED
- Author: ChatGPT
- Task: T-018E2
- Series: WE-03 C+ Hybrid World Streaming
- Priority: P1
- Risk: HIGH
- Volume: SMALL
- Owner: Claude
- Implementer: Gemini Antigravity, Stage 3
- Independent reviewer and release owner: Claude
- Final approver: Martin
- Proposed classification: Class A under D-087
- Design BASE: 2a2507c82bcd51fc29de974c93850574b27cc6fe
- BASE CACHE: vh-2026-12-02-01
- Latest decision: D-103
- Dependency: T-018E1 formal acceptance
- Primary acceptance gates: WS15 and WS16

Routing reason: Martin explicitly selected Gemini Antigravity under its approved Stage 3 qualification. This HIGH-risk task requires the complete COLLAB §4.3 pre-start and independent measurement gates.

The selection of an implementer does not constitute specification approval or implementation authorization.

1. Required reading

- COLLAB.md v3.7
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- LOG.md
- specs/TEMPLATE.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/we03/a1_findings.md
- Accepted B, C1, C2a and C2b specifications
- specs/T-018C3-spec-v1.1.md
- specs/T-018C4-spec-v1.1.md
- specs/T-018D-spec-v1.1.md
- specs/T-018E1-spec-v1.1.md
- specs/T-018E1-g0-review-v1.0.md
- specs/T-018E1-review-pr205-v1.0.md

Relevant decisions: D-013, D-026, D-029, D-065, D-068, D-071, D-087, D-098–D-103.

Binding series conditions and later approved decisions take precedence.

2. Objective

Implement an isolated destination-readiness coordinator for the accepted synthetic streamed fixture.

Deliver:

1. Test-only fast-travel preparation.
2. Test-only respawn preparation.
3. Destination visual readiness.
4. Destination collision readiness.
5. Five-second preparation timeout.
6. Preservation of source position and existing mission rules on failure.
7. Generation-safe cancellation and supersession.
8. Integration with the accepted E1 scheduling epoch.
9. Deterministic WS15 and WS16 verification.

A destination must not be committed until its independently defined necessary resources are ready.

3. Non-goals

Do not implement:

- Production-world streaming migration.
- Production fast-travel changes.
- Production respawn changes.
- New production fast-travel destinations.
- New districts or buildings.
- New vehicle handling or physics behaviour.
- New mission rules.
- Save-schema changes.
- New production HUD.
- HLOD runtime.
- F1 or F2.
- WE-04 through WE-09.

The existing FAST_TRAVEL list has no destination in B1–B3 according to series N7. E2 therefore remains an isolated test path.

4. Classification

Proposed Class A under D-087.

Normal mode must create zero E2-owned:

- Frame callbacks.
- Timers.
- Event listeners.
- Scene objects.
- Physics bodies or shapes.
- GPU resources.
- Persistent storage entries.
- Pending requests.

No production animate hook.

No production physicsWorld.step modification.

No production renderer.render wrapper.

No modification of existing fastTravelTo, teleportTo or production position-reset paths without a separate approved scope revision.

If genuine destination preparation requires normal-mode integration, STOP and return to G0.

Class A does not automatically waive Gemini Stage 3 independent measurement requirements.

5. Architecture and ownership

New section:

WE03E2-DESTINATION-READINESS BEGIN/END

Proposed export:

window.__VH.we03e2

E2 owns:

- Destination request identity.
- Preparation state.
- Destination demand policy.
- Readiness aggregation.
- Timeout and cancellation policy.
- Commit authorization.
- Test-only fade and message state.
- Immutable diagnostics.

E1 retains the sole scheduling frame epoch.

C3 retains visual lifecycle and resource ownership.

C4 retains LOD policy.

D retains collision lifecycle, protection and authoritative membership checks.

B remains the canonical spatial registry.

C1 remains the asset ownership authority.

E2 must not directly create or dispose visual resources, insert or remove physics bodies, or manipulate subsystem state maps.

6. Integration seam and frozen sections

A2, B, C1, C2a, C2b and C4 remain strictly frozen.

Proposed bounded edits, subject to source-level G0 approval:

- E1: destination request adapter, demand routing and one post-execution readiness evaluation hook.
- C3: destination-required visual demand and retention.
- D: destination-required collision demand and membership-based readiness reporting.

Proposed maximum changed BASE lines:

- E1: 25.
- C3: 15.
- D: 20.
- Combined: 60.

All added and changed lines count toward the 350-line production ceiling.

These ceilings are design proposals, not authorized edits.

No accepted protection, generation, retry, budget or ownership rule may be weakened.

Without E2 activation, accepted E1/C3/D behaviour and snapshot contracts must remain unchanged.

G0 must audit the actual source and approve exact edit categories.

If a safe destination-demand seam cannot fit, STOP and propose a sequential split.

7. Activation

Proposed flag:

we03destination=1

Proposed test URL:

?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03destination=1&fps=1

Require the accepted valid E1 activation contract.

Supported fixture populations:

40, 57, 60, 120.

Supported presets:

- PHONE_LOW
- PHONE_MED
- TABLET_MED
- DESKTOP_HIGH

The remaining seven presets stay PENDING_EVIDENCE.

Reject duplicate flags, invalid values, missing dependencies, incompatible modes and unsupported presets before allocating E2-owned resources.

Do not create a second E1, C3 or D session.

G0 must resolve boot ordering and compatibility with existing replay modes.

8. Destination definition

A test destination contains:

- Stable destination_id.
- Finite horizontal position.
- Valid terrain-relative height.
- Valid orientation.
- Request type: FAST_TRAVEL or RESPAWN.
- Fixture and session identity.

Use canonical synthetic-fixture locations.

Validate destination geometry and spawn clearance before accepting the request.

Do not use arbitrary unvalidated coordinates.

Do not add destinations to the production FAST_TRAVEL list.

The G0 review must identify deterministic valid destination coordinates and independent expected-resource sets.

9. Request identity

Each request has:

- E2 session_id.
- Monotonic request_id.
- Request generation.
- Request type.
- Destination identity.
- Start timestamp.
- Deadline.
- Terminal result.

Only one request may be active.

A new valid request may supersede an older pending request.

Supersession must invalidate the old request before publishing the new destination demand.

An obsolete request must never commit, release another request's resources or affect a later session.

Invalid replacement requests must not cancel a valid pending request.

10. State machine

Proposed request states:

- IDLE
- PREPARING
- READY
- COMMITTING
- SUCCEEDED
- TIMED_OUT
- CANCELLED
- FAILED

Allowed transitions:

IDLE -> PREPARING.

PREPARING -> READY, TIMED_OUT, CANCELLED or FAILED.

READY -> PREPARING if readiness is lost before the deadline.

READY -> COMMITTING, TIMED_OUT, CANCELLED or FAILED.

COMMITTING -> SUCCEEDED or FAILED.

Terminal states must not return to PREPARING under the same request identity.

A new request requires a fresh request_id.

Commit authorization is single-use.

11. Source-state preservation

Before preparation, record the test actor's source position and relevant state.

Preparation must not itself:

- Teleport the actor.
- Reset velocity.
- Change orientation.
- Change active mission state.
- Clear navigation.
- Reset stunt state.
- Change player mode.
- Write save data.

Do not implement failure recovery by blindly restoring an old snapshot over legitimate state changes.

In deterministic timeout tests, use a controlled stationary source actor so exact position preservation is independently measurable.

For live moving actors, timeout must cause zero E2-attributable position or mission mutation.

12. Source and destination residency

During PREPARING:

- Existing source-required visual resources remain required.
- Existing source-required collision resources remain required.
- Destination-required resources are added.
- Existing protection and retention rules remain active.

Destination demand must be additive.

Do not replace the source observer with a fake destination observer.

Do not move a physical body to the destination to trigger preparation.

Do not use camera replay as physical readiness evidence.

After cancellation, release only E2-owned destination demand.

Resources still required by another policy or protected by D must remain available.

13. Visual readiness

Use an independent canonical expected-resource set.

Proposed destination visual requirement:

Every canonical fixture object whose footprint distance from the destination is within the accepted E1 visual readiness distance must be ready.

Use:

- The session preset's accepted C4 D12 in auto mode.
- 300 m in fixed mode.

Ready means:

- C3 state ACTIVE.
- A valid committed mesh is attached.
- The mesh belongs to the current object and session.
- Its resource ownership is valid.

Any valid committed LOD may satisfy readiness.

Do not require LOD0 merely because the destination is close.

Queued, loading or detached resources are not ready.

C4's atomic replacement contract remains unchanged.

14. Collision readiness

D remains the sole collision readiness authority.

The destination collision set must be derived independently from:

- Canonical collision boxes.
- The intended test actor's bounding radius.
- Valid destination position.
- Intended post-commit velocity.
- Accepted D safety requirements.

Proposed minimum immediate-arrival requirement:

Every relevant collision box within the accepted WS13 proximity envelope of the intended arrival pose must have its exact owned body in the correct physics world.

G0 must determine whether the larger accepted D entry envelope is required to guarantee safe continuation after arrival.

Use actual world membership, not a sidecar ACTIVE label alone.

Do not alter D's simulated-time readiness calibration.

Do not remove protected source bodies to make destination capacity available.

Destination preparation must not count as physical traversal evidence.

15. Spawn clearance

Destination readiness and spawn clearance are distinct.

A destination with all required resources loaded may still be invalid if the intended actor overlaps an obstruction.

Require a deterministic independent clearance check for the approved test actor.

Do not commit into an occupied or invalid destination.

Do not silently relocate the destination to make a test pass.

Report the failure reason.

G0 must approve the exact clearance method and actor dimensions.

16. Destination scheduling priority

Preserve E1's accepted execution order:

D first, then C3, under one frame epoch.

Destination collision preparation remains within D's existing ownership and safe-mutation rules.

Destination-required visual work must be classified as required rather than speculative.

Proposed priority:

1. Existing mandatory collision protection and ownership work.
2. Necessary source and destination collision readiness.
3. Necessary source visual work.
4. Destination-required visual preparation.
5. Required LOD replacement.
6. Speculative visual preparation.

G0 must reconcile this proposal with the actual accepted C-E9 start ordering.

Do not reorder D's safety-critical operations.

Do not introduce a second full scheduler budget.

17. Budget and overload

Preserve E1's report-only shared targets:

- Mobile/tablet: 2 ms per frame.
- Desktop: 4 ms per frame.

Preserve all accepted C3 and D per-frame limits.

Preserve the recorded C3 minimum-progress exception.

Do not treat destination requests as permission to exceed concurrency or mutation limits.

Under overload:

- Preserve source safety.
- Defer speculative work.
- Continue bounded destination preparation.
- Timeout if readiness cannot be achieved.

Do not weaken readiness to achieve a higher success rate.

The 32-body / 128-shape reference remains SOFT under D-098.

120-fixture collision demand remains stress-only.

18. Timeout

Preparation timeout: 5,000 ms, inherited from series N7.

Use a monotonic wall clock for the request deadline.

Start the deadline when a valid request enters PREPARING.

Do not reset the deadline on partial progress, retry, reversal or temporary readiness.

At or beyond the deadline, an uncommitted request must terminate as TIMED_OUT.

Proposed deterministic tie rule: timeout wins when the commit authorization timestamp is at or beyond the deadline.

G0 must approve the exact boundary convention.

A late completion must not authorize a timed-out request.

The timeout clock must not be confused with D's simulated-time readiness clock.

19. Fade and user feedback

Follow series N7.

Use an isolated test-only presentation adapter.

On successful preparation:

- Complete the test fade transition.
- Commit once.
- Restore visible presentation.

On timeout, cancellation or failure:

- Restore visible presentation.
- Clear any pending fade state.
- Report an explicit terminal reason.

No indefinite black screen.

No production HUD redesign.

The existing production travel-fade implementation remains frozen.

G0 must decide whether the isolated browser test may reuse the existing fade element without changing normal-mode behaviour.

20. Existing mission rules

The series N7 audit identifies:

- DELIVERY.job restriction.
- Restriction checks at initiation and delayed callback.
- SHOWCASE_SITE_A exception.
- Navigation clearing.
- Tree collider refresh.
- Site A LOD reset.
- STUNT-related teleport caller.
- Other direct position-reset paths.

Preserve all production behaviour.

Use an isolated test policy adapter to verify request-time and commit-time restrictions.

A synthetic destination must not inherit the Site A exception merely because it is a test destination.

Do not cancel, reset or replace an active delivery job to make a request succeed.

G0 must audit current production source and A1 reset-path inventory before finalizing the test policy.

A mock policy test alone is not proof that production mission rules are unchanged. Frozen-source checks and existing regression tests are also required.

21. Commit transaction

Immediately before commit, revalidate:

- Current E2 session identity.
- Current request identity and generation.
- Deadline.
- Destination validity.
- Visual readiness.
- Collision membership.
- Spawn clearance.
- Applicable mission restrictions.
- Actor validity.

Commit must be synchronous within an approved safe execution boundary.

No asynchronous gap between final validation and the authorized test position mutation.

The test adapter must define a complete mutation set and a failure-safe contract.

Do not report SUCCEEDED if only part of the intended test state was committed.

G0 must approve the exact commit boundary and failure handling.

Do not invoke production teleportTo as an undocumented shortcut.

22. Fast-travel test adapter

Provide an isolated fast-travel request path.

A successful request commits the approved test actor to the intended destination exactly once.

The adapter must not modify production navigation, save state or mission rules.

Test car-mode and on-foot-mode semantics using isolated actor representations or approved physical test actors.

Clearly distinguish simulated actor-mode coverage from actual production player-mode coverage.

23. Respawn test adapter

Provide a separate RESPAWN request type using the same readiness coordinator.

Respawn must not bypass destination readiness.

Test-only respawn state changes may occur only after commit authorization.

On failure, preserve the pre-request test actor state.

Do not modify production respawn or vehicle recovery code.

Do not claim production respawn integration from an isolated adapter test.

24. Cancellation and stale completion

Cancellation triggers include:

- Explicit cancel.
- Superseding valid request.
- Session teardown.
- Invalidated destination.
- Mission restriction change.
- Timeout.

Cancellation must invalidate request identity before releasing destination demand.

Subsystem resource completions retain their accepted generation checks.

A completion belonging to an old request may be reused only through valid current subsystem ownership and readiness.

It must not directly authorize an old commit.

Test at least 100 stale, delayed or out-of-order request events.

25. Teardown

On teardown:

1. Reject new requests.
2. Invalidate pending request identity.
3. Restore presentation.
4. Release E2-owned demand.
5. Delegate cleanup to E1/C3/D.
6. Preserve D protection.
7. Wait for accepted delegated teardown completion.

E2 must not stop the only E1 frame execution path while D remains TEARDOWN_PENDING.

No forced removal of protected bodies.

No persistent request or fade state after complete teardown.

26. Diagnostics

Expose immutable snapshots through the proposed __VH.we03e2 namespace.

Report:

- Session and request identity.
- Request type and state.
- Destination identity.
- Elapsed preparation time.
- Deadline.
- Required visual count.
- Ready visual count.
- Required collision count.
- Ready collision count.
- Missing object IDs.
- Spawn clearance result.
- Mission restriction result.
- Commit count.
- Timeout count.
- Cancellation count.
- Stale-event count.
- Terminal reason.
- Fade state.
- Source-state mutation count.
- Teardown status.

Do not expose mutable subsystem resource maps.

No persistent diagnostics or production HUD changes.

27. WS15 acceptance

Series minimum: at least 30 destination-preparation tests, zero unready teleports.

Proposed stronger deterministic matrix:

- 20 successful FAST_TRAVEL requests.
- 20 successful RESPAWN requests.
- Total: at least 40 successful commits.

Cover:

- All four supported presets.
- Near and distant destinations.
- Cold and warm resource states.
- Fixed and auto LOD where supported.
- Positive and negative coordinates.
- Visual-first readiness.
- Collision-first readiness.
- Concurrent source demand.
- Repeated destinations.

A successful case must independently verify the destination resources immediately before commit.

Count each request once.

Do not count polling frames as separate requests.

Blocked, cancelled and timed-out requests must not count toward the proposed successful-commit minimum.

Unready commit count must be zero.

28. WS16 acceptance

Series minimum: at least 10 injected timeout tests.

Proposed stronger deterministic matrix: at least 20 timeout cases.

Include:

- Visual resources withheld.
- Collision resources withheld.
- Both withheld.
- Late visual completion.
- Late collision completion.
- Lost readiness before commit.
- Exact deadline boundary.
- Delayed scheduling progress.

For every timeout verify:

- Commit count = 0.
- E2-attributable source-position mutation = 0.
- Mission-state mutation = 0.
- Presentation restored.
- Pending request terminated.
- Destination demand released.
- No stale commit after late completion.

Timeout must be injected deterministically using a controlled clock.

A browser interruption is not an injected timeout test.

29. Independent oracle

The expected destination resource sets must be computed independently from canonical fixture data and approved geometry rules.

Do not use E2's own required list as the sole expected answer.

The oracle must independently inspect:

- Committed visual mesh attachment.
- Exact collision-body world membership.
- Destination clearance.
- Request identity.
- Deadline.
- Source-state mutation.
- Mission-state mutation.
- Commit count.

Inject missing-resource and stale-membership conditions to prove the oracle detects false readiness.

30. Deterministic regression tests

E2-G01: normal-mode structural isolation.

E2-G02: valid activation and invalid flag rejection.

E2-G03: supported presets and fail-closed unsupported presets.

E2-G04: one E1 epoch and no duplicate sessions.

E2-G05: unchanged behaviour without E2.

E2-G06: valid destination identity and geometry.

E2-G07: invalid destination rejection.

E2-G08: legal request state transitions.

E2-G09: unique request generation.

E2-G10: one active request.

E2-G11: valid supersession.

E2-G12: invalid supersession preserves active request.

E2-G13: source-required visual retention.

E2-G14: source-required collision retention.

E2-G15: additive destination demand.

E2-G16: independent visual readiness.

E2-G17: actual collision membership readiness.

E2-G18: valid lower-LOD readiness.

E2-G19: spawn-clearance rejection.

E2-G20: destination priority and shared epoch.

E2-G21: accepted subsystem limits preserved.

E2-G22: 5,000 ms monotonic timeout.

E2-G23: exact deadline boundary.

E2-G24: request-time mission restriction.

E2-G25: commit-time mission restriction.

E2-G26: Site A exception not broadened.

E2-G27: single-use commit authorization.

E2-G28: readiness recheck before commit.

E2-G29: successful fast-travel adapter.

E2-G30: successful respawn adapter.

E2-G31: timeout preserves source position.

E2-G32: timeout preserves mission state.

E2-G33: fade restoration on all terminal paths.

E2-G34: at least 100 stale request events.

E2-G35: WS15 successful preparation matrix.

E2-G36: WS16 injected timeout matrix.

E2-G37: independent oracle negative controls.

E2-G38: protected teardown.

E2-G39: repeated requests without sustained resource growth.

E2-G40: frozen sections, save and offline compatibility.

31. Negative controls

NC01: allocate E2 resources without valid activation.

NC02: accept an unsupported preset.

NC03: start a second scheduling epoch.

NC04: accept an invalid destination.

NC05: reuse a terminal request identity.

NC06: allow two active requests.

NC07: cancel valid request on invalid replacement.

NC08: remove source-required demand.

NC09: treat queued visual resource as ready.

NC10: treat detached mesh as ready.

NC11: report collision readiness without world membership.

NC12: use replay camera as physical evidence.

NC13: commit into an obstructed destination.

NC14: exceed accepted subsystem limits.

NC15: reset deadline after partial progress.

NC16: commit at or after timeout.

NC17: bypass initial mission restriction.

NC18: bypass final mission restriction.

NC19: broaden Site A exception.

NC20: commit twice.

NC21: commit after readiness is lost.

NC22: mutate source position during preparation.

NC23: mutate mission state on timeout.

NC24: leave fade opaque after failure.

NC25: accept stale request completion.

NC26: release another request's required resources.

NC27: remove protected collision body.

NC28: stop teardown while D remains pending.

NC29: report a timeout as a successful WS15 case.

NC30: modify an unauthorized frozen section.

Each negative control must fail its intended assertion.

32. Browser verification

Proposed browser matrix:

- Four supported presets: activation and teardown.
- 40/57 fixtures: normal destination preparation.
- 60/120 fixtures: stress reports.
- Successful fast-travel preparation.
- Successful respawn preparation.
- Injected visual timeout.
- Injected collision timeout.
- Mission restriction change while preparing.
- Superseding request.
- Actual visual mesh and physics-world membership checks.
- Fade restoration.
- Repeated request cleanup.
- Normal-mode isolation.

Use real Three.js and cannon-es where applicable.

Use an approved isolated test actor.

Do not equate a camera relocation with physical arrival.

WS15 and WS16 counts are proposed to be deterministic Node-harness gates, with browser tests providing integration evidence.

G0 must confirm this classification.

33. D-101 interruption governance

Preserve D-101 and D-102 exactly.

Existing C3/C4/E1 CI-only interruption exceptions remain limited to their approved live-progress assertions.

Readiness, startup, teardown, cleanup and save assertions remain mandatory.

Claude must execute the applicable local browser regressions on the reviewed head.

Do not extend the CI exception automatically to E2.

WS15 and WS16 deterministic tests must complete.

An interrupted browser run must not be counted as successful destination preparation.

34. Gemini Stage 3 independent measurements

Mandatory COLLAB §4.3 gate.

Claude must independently reproduce the applicable T-005B-style paired measurements on the exact BASE and reviewed PR head.

Include:

- Matched fresh-page loading.
- Identical preset and loading state.
- Existing accepted benchmark locations.
- Physics step-time medians.
- Body and shape counts.
- renderer.info.render.calls.
- Applicable deterministic resource counts.
- Raw measurements and control validity.

Proposed acceptance for normal-mode paired regression:

- Bodies delta = 0.
- Shapes delta = 0.
- Draw-call delta = 0 under matched deterministic conditions.
- PR/BASE physics step-time median ratio <= 1.25, subject to G0 confirmation of the current governing benchmark contract.

Use at least five matched benchmark locations or the currently approved equivalent protocol.

Do not treat the active synthetic destination session as a normal-mode identity comparison.

Report active-session resource and timing changes separately.

Invalid controls require remeasurement or an explicit INCONCLUSIVE verdict under the approved protocol.

Do not waive the Stage 3 gate solely because E2 is proposed Class A.

35. Acceptance classifications

Proposed HARD_GATE:

- WS15 minimum test count satisfied.
- Zero unready commits.
- WS16 minimum timeout count satisfied.
- Zero E2-attributable source-position mutations on timeout.
- Zero mission-state mutations on timeout.
- Zero duplicate commits.
- Zero stale-request commits.
- Zero false collision-readiness reports.
- Zero unauthorized source-demand shrinkage.
- Zero protected-body removals.
- Zero indefinite fade states.
- Accepted subsystem limits preserved.
- Normal-mode structural identity.
- Frozen-section compliance.
- Required regression and negative-control tests pass.
- Stage 3 independent measurement gate passes.
- Required CI passes.

Report-only:

- Destination preparation latency distribution.
- Success rate under stress.
- Peak resident visual resources.
- Peak body and shape counts in synthetic mode.
- E1 shared CPU target overruns.
- Active-session frame-time changes.
- Device FPS.

Do not promote provisional production budgets without Martin approval.

36. File whitelist and ceilings

Production:

- index.html: new WE03E2-DESTINATION-READINESS section.
- Exact G0-approved bounded E1/C3/D edits only.

Production ceiling:

350 added plus changed lines.

Proposed changed BASE line ceilings:

- E1 <= 25.
- C3 <= 15.
- D <= 20.

New tests:

- tools/test/we03_e2_destination_readiness_check.mjs
- tools/test/we03_e2_browser_check.py

Proposed combined test ceiling: 1,000 lines.

Checkpoints:

- Production: 175 lines.
- Tests: 600 lines.

No new runtime files.

No implementer edits to sw.js, CACHE, binary assets, collaboration documents, CI, specs or accepted tests.

Claude owns frozen-section lock maintenance and CI wiring.

If requirements cannot fit, STOP and request a sequential split.

37. Pre-start audit

Before implementation:

1. Record E1 formal acceptance.
2. Complete E2 G0 review.
3. Obtain Martin's explicit specification approval.
4. Confirm Gemini Stage 3 qualification.
5. Complete COLLAB §4.3 per-task gate.
6. Merge registration.
7. Merge exact frozen-section lock maintenance.
8. Confirm D-013 protection.
9. Confirm no other active code PR.
10. Audit actual E1/C3/D integration interfaces.
11. Audit all relevant production position-reset paths.
12. Confirm destination-demand and retention semantics.
13. Confirm independent readiness and clearance oracles.
14. Confirm commit and timeout boundaries.
15. Establish reproducible independent paired-measurement protocol.
16. Run required BASE regressions.
17. Supply full latest implementation BASE SHA.

Branch:

gemini/T-018E2-destination-readiness

The design BASE is not necessarily the later implementation BASE.

38. Review and release

Gemini owns the entire implementation.

Do not delegate a portion of implementation to Codex.

Gemini opens one code PR.

Claude independently reviews the exact head SHA, reproduces required tests and measurements, and records findings.

An additional Codex read-only review may be proposed but is not automatically required by the Claude-impl-specific rule in COLLAB §1.1.

Any additional reviewer requirement must be established before implementation.

Martin explicitly authorizes merge.

Claude owns:

- CI wiring.
- Frozen-section lock maintenance.
- CACHE update.
- Release verification.
- Documentation.
- Final acceptance handoff.

39. Device verification

Proposed Class A.

Device runs are information only under D-087, subject to G0 confirmation.

Suggested devices:

- Galaxy S26 Ultra.
- Galaxy Tab S11.

Record CACHE, preset, resolution scale, FPS cap and observation source.

Do not claim production fast-travel or respawn readiness from an isolated test.

Do not waive future F2 device acceptance.

40. G0 decision requests

G0-01: Class A classification.

G0-02: Gemini Stage 3 routing and full pre-start gate.

G0-03: Actual E1/C3/D integration seams.

G0-04: Exact bounded-edit whitelist.

G0-05: Activation and boot ordering.

G0-06: Destination coordinates and test actor.

G0-07: Request state machine and supersession.

G0-08: Source and destination demand coexistence.

G0-09: Visual readiness radius and oracle.

G0-10: Collision readiness envelope and clearance.

G0-11: Scheduling priority and budget preservation.

G0-12: Five-second timeout boundary.

G0-13: Fade and message adapter.

G0-14: Existing mission restrictions and reset-path audit.

G0-15: Commit atomicity and failure handling.

G0-16: WS15 proposed 40 successful cases.

G0-17: WS16 proposed 20 timeout cases.

G0-18: Stale request and teardown coverage.

G0-19: Browser matrix and D-101 preservation.

G0-20: Stage 3 paired-measurement protocol.

G0-21: 350 production / 1,000 test line feasibility.

G0-22: Need for sequential split.

41. Stop conditions

STOP if:

- E1 has not been formally accepted.
- Stage 3 pre-start conditions remain unresolved.
- A second scheduling epoch is required.
- Destination preparation can remove necessary source resources.
- Destination collision readiness cannot be independently verified.
- A fake observer is required to claim physical readiness.
- Existing D protection must be weakened.
- Existing production mission rules must change.
- A request can commit after timeout.
- A stale request can commit.
- Failure can leave an indefinite fade.
- A frozen section needs unauthorized changes.
- Independent measurement cannot be reproduced.
- Required tests fail.
- The approved line ceiling cannot be respected.

Report the blocker instead of expanding scope.

42. Completion definition

T-018E2 is Done only after:

- E1 formally accepted.
- E2 specification approved.
- Gemini Stage 3 pre-start gate satisfied.
- Implementation completed.
- WS15 and WS16 accepted.
- Required regression and negative-control tests accepted.
- Claude's independent review and paired measurements pass.
- Required CI passes.
- Martin authorizes merge.
- Claude publishes the release.
- Martin explicitly accepts E2.

Completion does not authorize F1, F2, production-world migration or WE-04 through WE-09.

END OF SPEC — T-018E2 v1.0 DRAFT.