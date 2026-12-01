T-018C4 — WE-03C4 Dynamic LOD Controller Spec v1.0

0. Metadata

- Status: DRAFT / PROPOSED — NOT APPROVED
- Author: ChatGPT
- Task: T-018C4
- Series: WE-03 C+ Hybrid World Streaming
- Priority: P1
- Risk: HIGH
- Volume: SMALL
- Implementer: Claude-impl
- Code reviewer: Codex, read-only
- Independent reviewer and release owner: Claude-review
- Final approver: Martin
- Proposed test classification: Class A, D-087
- Design BASE: e745be591f63fbaf1b89d71b1e965803aba7f9b5
- BASE CACHE: vh-2026-12-01-01
- Latest decision at design time: D-094
- Dependency: T-018C3 Done, accepted under D-094

Routing reason: Martin selected Claude Code under COLLAB v3.7 §1.1 and D-071. C4 extends the high-risk visual lifecycle implemented in C3. The additional cost of two independent Claude conversations and Codex review is acknowledged.

This document is a design proposal, not implementation authorization.

1. Required reading

- COLLAB.md
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- LOG.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/T-018C3-spec-v1.1.md
- specs/T-018C3-g0-review-v1.0.md
- specs/T-018C3-review-pr189-v1.0.md

Relevant decisions: D-013, D-029, D-065, D-068, D-071, D-081, D-087, D-089–D-094.

Approved series requirements and subsequent Martin-approved decisions take precedence over this draft.

2. Objective

Implement deterministic dynamic visual LOD selection for the accepted synthetic streamed fixtures.

Required levels:

- LOD0: highest available fixture detail.
- LOD1: intermediate detail.
- LOD2: lowest available fixture detail.
- OUT: outside the retained visual residency envelope.

The controller must integrate with the accepted C3 lifecycle while preserving canonical ownership, resource ownership, generation safety and visual continuity.

Primary acceptance targets:

- WS06: zero blank frames during normal LOD replacement.
- WS07: zero unintended LOD switches during 100 oscillations inside a fixed hysteresis interval.
- Preserve WS05 and WS11 regression coverage.

3. Non-goals

Do not implement:

- Existing-world migration.
- New production buildings.
- Collision streaming.
- Predictive chunk loading belonging to E1.
- Destination readiness belonging to E2.
- Production fast-travel changes.
- HLOD runtime.
- Crossfade shaders.
- New external assets.
- New renderer or physics world.
- Changes to terrain, roads, traffic, vehicle control, camera control, saves or existing world visibility.
- Approved numeric streaming performance budgets.

WE-04 through WE-09 remain unauthorized.

4. Runtime isolation

C4 is proposed as Class A under D-087.

Normal gameplay must remain inert with respect to C4:

- No new frame callbacks.
- No new timers or event listeners.
- No new scene objects.
- No new asset registries.
- No new chunk registries.
- No physics bodies or shapes.
- No new draw calls.
- No new persistent storage.
- No production animate-loop hook.

Only function definitions and immutable API exports are permitted in normal mode.

If Class A isolation cannot be maintained, STOP and return to G0. Do not silently convert the task to Class B.

5. Proposed architecture and C3 integration

Create one new section:

WE03C4-LOD-CONTROLLER BEGIN/END

Expose a frozen window.__VH.we03c4 API.

C4 owns:

- Pure LOD selection policy.
- Preset mapping.
- Observation-derived velocity policy.
- Hysteresis and cooldown policy.
- Desired LOD decisions.
- Replacement request identity and diagnostics.

C3 remains the sole owner of:

- Session lifecycle.
- Canonical object residency.
- Asset Registry instance.
- Chunk Registry instance.
- Mesh attachment and detachment.
- Shared scheduler.
- Replay integration.
- Resource acquisition and release.

Current C3 supports fixed LOD only and has no public atomic replacement interface. Therefore this draft proposes narrowly authorized integration edits inside WE03C3-VISUAL-LIFECYCLE.

Permitted integration categories, subject to G0:

1. Optional dynamic policy injection.
2. Per-object LOD resource selection.
3. Budgeted replacement preparation and commit.
4. Replacement cancellation and teardown.
5. Dynamic-mode activation and diagnostics.

Fixed-LOD behaviour must remain unchanged.

Do not duplicate the complete C3 controller, copy the complete lifecycle, create a second independent scheduler or mutate C3-owned scene objects from an external uncontrolled callback.

G0 must confirm the exact integration seam, initialization order and allowed C3 edits before registration.

6. Frozen-section governance

A2, B, C1, C2a and C2b/C2b1 remain frozen.

C3 may be changed only within the G0-approved integration whitelist.

Claude-review must prepare a pre-start lock-maintenance PR that:

- Authorizes the new C4 section in applicable outside-block checks.
- Preserves the existing frozen sections.
- Pins the accepted C3 BASE.
- Defines reviewable permitted C3 integration changes.
- Retains fixed-mode regression tests.
- Adds negative controls for unauthorized changes.

Do not remove the frozen-sections checker or exempt the entire C3 system from review.

Any existing test modification requires explicit specification authorization. No assertion weakening is allowed.

7. URL activation

Proposed dynamic mode:

?we03stream=120&we03slod=auto&we03sreplay=S1_B1_border_sweep&fps=1

Accepted fixture counts:

40, 57, 60, 120.

Accepted LOD modes:

- 0: existing fixed LOD0.
- 1: existing fixed LOD1.
- 2: existing fixed LOD2.
- auto: new C4 dynamic mode.

Omitting we03slod retains the existing default LOD2.

Preserve the accepted four C3 replay names.

Reject duplicate flags, unsupported values and conflicting Control A flags before allocating streamed resources.

Control A remains the accepted we03test/we03lod/we03replay path.

Dynamic mode must not activate Control A.

A URL without valid activation flags must not start a session.

G0 must resolve how the existing C3 boot parser recognizes auto without changing accepted fixed-mode semantics or introducing two sessions.

8. Preset mapping

All values below are proposed test parameters, not approved production budgets.

Each row defines D01, D12, D2OUT in metres, followed by evaluation interval in milliseconds.

Preset| D01| D12| D2OUT| Interval
PHONE_LOW| 100| 250| 650| 250
PHONE_MED| 120| 300| 750| 200
TABLET_LOW| 120| 300| 750| 250
TABLET_MED| 140| 350| 850| 200
TABLET_HIGH| 160| 400| 950| 150
IGPU_LOW| 100| 250| 650| 250
IGPU_MED| 120| 300| 750| 200
IGPU_HIGH| 140| 350| 850| 200
DESKTOP_MED| 160| 400| 1000| 150
DESKTOP_HIGH| 200| 500| 1200| 100
DESKTOP_ULTRA| 240| 600| 1400| 100

The four original series rows retain their proposed base values. The seven additional rows require G0 comparison with A1 evidence.

All 11 preset names must match QUALITY_CONFIG.presets exactly.

No nearest-preset fallback.

Unknown or unsupported preset: fail closed.

Changing the active preset during a session retains the accepted C3 teardown behaviour. A subsequent valid session may start with the new preset.

G0 must verify whether C2a's supported-preset restriction prevents any proposed dynamic-mode row. Do not change frozen C2a merely to bypass validation.

9. Distance calculation

Use horizontal distance from the observation point to the canonical object's footprint AABB.

Distance is zero when the observation point lies inside the footprint.

Do not substitute distance to the owner chunk centre.

Do not register coverage references as independent objects.

For each dynamic-mode preset:

- Initial entry radius: 0.90 × D2OUT.
- Retention radius: 1.10 × D2OUT.
- Spatial query must cover the complete retention envelope.
- Canonical object_id deduplication is mandatory.

Fixed-mode C3 continues to use its accepted 650 m / 750 m parameters.

Dynamic mode must not remain accidentally limited by the fixed C3 query radius.

10. Hysteresis

For each adjacent LOD boundary D:

- Upgrade toward higher detail when distance is at or below 0.90 × D.
- Downgrade toward lower detail when distance is at or above 1.10 × D.
- Inside the open interval between these thresholds, preserve the current committed LOD.

For an object without a committed LOD, use the initial base-distance policy and the staged initial-loading rule.

For OUT transitions, use the entry and retention rules in section 9.

At an exact entry or retention boundary, follow the explicit inclusive comparison rules and document the OUT eviction comparison.

For retention: an existing resident at exactly the retention radius remains retained; eviction becomes eligible only beyond that radius.

Normal LOD replacement cooldown: 500 ms after successful commit.

Cooldown does not start at request time.

Cancellation, teardown and leaving the retention envelope are not blocked by cooldown.

A large observation displacement may change the desired level by more than one level. Upgrades must still preserve the lower-detail representation until the next representation is ready.

11. Observation source

Reuse accepted C3/C2b observation semantics:

- Replay pose when RUNNING or COMPLETE.
- Read-only player position otherwise.

Never move the real player to the observation position.

Do not change player-centred lighting, shadows, traffic or world proximity systems.

Record observation source, position, timestamp and derived velocity.

Use a monotonic injected clock.

Invalid observation samples must not create NaN distances or invalid requests.

On an invalid sample, preserve existing valid desired state and record the failure.

12. Velocity look-ahead

Proposed visual-only look-ahead:

- Prediction horizon: 0.5 seconds.
- Maximum predicted displacement: 64 m.
- Estimate velocity from consecutive valid samples of the same observation source.
- Reset velocity history when the observation source changes.
- Reset velocity history after a gap exceeding 1,000 ms.
- Treat displacement exceeding 128 m in one sample as a discontinuity and reset the prediction history.

For resident objects, compute current and predicted footprint distances.

Use the smaller distance for detail-upgrade eligibility.

Use current distance for downgrades and OUT eviction.

Do not use prediction to expand the chunk residency envelope or activate collision objects.

Predictive residency remains E1 scope.

The look-ahead values are provisional. G0 must check the actual maximum supported vehicle speed and canonical replay speeds.

13. Projected size policy

Distance is the primary policy for the current residential fixture.

A projected-size safeguard prevents large nearby-looking objects from being assigned insufficient detail solely because of horizontal distance.

Proposed reference metric:

Projected vertical extent of the conservative world-space bounding box, normalized to a reference viewport height of 1080 pixels.

Use the active observation camera and projection matrix.

Proposed thresholds:

- LOD2 to at least LOD1: 88 reference pixels.
- LOD1 to LOD0: 220 reference pixels.
- Release the respective size constraint below 72 and 180 reference pixels.

The size policy may request higher detail for a retained object but must not prevent OUT eviction beyond the residency envelope.

Do not downgrade below the distance-selected detail level merely because an object is outside the view frustum.

Handle near-plane intersections conservatively.

Invalid projection data falls back to distance policy and increments a diagnostic counter.

G0 must calibrate these thresholds against actual fixture dimensions, camera FOV and A1 findings. If adequate evidence is unavailable, mark the projection policy PENDING_EVIDENCE and obtain a specific decision before implementation. Do not let the implementer invent thresholds.

14. Initial representation

For newly desired objects in dynamic mode:

1. Request LOD2 as the initial representation.
2. Activate LOD2 through the accepted C3 lifecycle.
3. If higher detail is desired, request LOD1.
4. Request LOD0 only after LOD1 is resident when LOD0 is desired.

This satisfies the series requirement that a lower-detail representation is resident before a higher-detail request.

A first-time load is not a LOD replacement.

Initial pop-in latency must be recorded separately and must not be excluded from general visual performance reporting.

No claim of zero initial pop-in is made by WS06.

15. Replacement lifecycle

The canonical B visual state remains ACTIVE throughout a normal LOD replacement.

Maintain separate replacement state:

- IDLE
- QUEUED
- LOADING
- READY
- COMMITTING
- FAILED
- CANCELLED

Each object has:

- Current committed LOD.
- Desired LOD.
- Optional pending LOD.
- Replacement request generation.
- Last successful commit timestamp.

A replacement does not create a second canonical object or change its owner chunk.

Do not introduce illegal B transitions such as ACTIVE to LOADING.

Do not evict the active representation merely to request a different LOD.

16. Atomic replacement

For a retained ACTIVE object:

1. Acquire the candidate Geometry and required Material handles.
2. Prepare the candidate representation without exposing it to rendering.
3. Validate session, canonical generation, replacement generation and desired-state eligibility.
4. Commit at a safe synchronous boundary before rendering.
5. Preserve object transform, material contract and shadow flags.
6. Release only the replaced representation's obsolete handles after successful commit.

Preferred implementation: replace the geometry of the existing C3-owned mesh where feasible.

An alternative staged mesh replacement is permitted only if G0 approves its ownership and render-boundary semantics.

At every completed render boundary during normal replacement:

- Exactly one visible representation per retained ACTIVE object.
- No missing representation.
- No duplicate representation.
- No disposed resource still referenced by the committed mesh.

If preparation or commit fails, retain the previous valid representation.

No crossfade is required.

17. Generation safety

Replacement identity must include:

- Session ID.
- Canonical object ID.
- B lifecycle generation token.
- C4 replacement generation.
- Requested LOD.

Every completion validates all relevant identities before commit.

Invalidate pending replacement identity on:

- New incompatible desired LOD.
- Canonical eviction.
- Cancellation.
- Session teardown.
- Session restart.

A stale completion must release only its own acquired handles.

It must not:

- Reactivate an evicted object.
- Overwrite a newer LOD.
- Release current committed resources.
- Change canonical ownership.
- Commit into a newer session.

Inject completion delays and ordering for deterministic tests.

18. Resource ownership

Reuse one C1 Asset Registry per streamed session.

Reuse accepted C2a prototype geometry generation.

Geometry identity includes prototype, revision and LOD.

Atlas and mask textures remain shared by prototype across LODs.

Do not generate one texture set per LOD or per object.

Retain one consistent TRANSIENT cache policy per resource key and the accepted monotonic clock protection.

Preserve C1 N-1/N-2 documented behaviour under D-092.

All candidate resources must have explicit acquisition ownership.

Cancelled or failed requests must release partial acquisitions.

A committed mesh must never reference disposed geometry, material or textures.

Zero-reference cleanup must retain accepted C1/C3 semantics. Report any cleanup work that exceeds the scheduler target.

No forced percentage reduction in geometry memory or texture memory is required.

19. Scheduler

Use the existing C3 scheduler as the only scheduler for streamed work.

Proposed inherited shared limits:

- CPU target: 2 ms/frame.
- Load starts: at most 2/frame.
- Concurrent incomplete loads: at most 4.
- Activation or replacement commits: at most 2/frame combined.
- Evictions: at most 4/frame.
- Aging threshold: 1,000 ms.

Initial loads and replacement loads share these limits.

Do not grant C4 a separate additional 2 ms budget.

Completion processing must use the same budgeted unit mechanism established by C3 R1.

New replacement preparation, commit, cancellation cleanup and resource release work must be accounted for.

Budget checks occur before each separable work unit.

An indivisible operation may exceed the target but must be measured and reported.

Priority order:

1. Required cancellation and safe cleanup.
2. Initial representation for retained objects.
3. Detail upgrades.
4. Detail downgrades.

Within eligible work, preserve deterministic aging and stable object_id tie-breaking. Aging must prevent indefinite starvation under a finite sustainable workload.

Do not hide queue backlog by dropping valid requests.

20. Failure and retry

Retain C3 retry policy:

- Maximum two retries after the initial failed attempt.
- Retry delays: 250 ms and 1,000 ms.

Replacement retry accounting is separate from initial-load retry accounting.

Retry only while the same replacement remains valid.

A superseded request must not be retried.

Preserve the C3 NON_RETRYABLE error-code list and R2 semantics.

Non-retryable failures enter exhausted state immediately.

Replacement exhaustion must preserve the previous committed LOD and expose degraded-detail diagnostics.

Do not retry indefinitely through repeated evaluation of the same failed desired state.

A genuinely new desired-state generation may create a new request, subject to deterministic policy.

21. Diagnostics API

Proposed immutable exports:

window.__VH.we03c4.getConstants()

window.__VH.we03c4.snapshot()

Pure policy functions and injectable controller interfaces for Node tests, exact names to be confirmed by G0.

Snapshot fields include:

- Mode and session ID.
- Preset.
- Observation source and velocity.
- Counts by committed LOD.
- Counts by desired LOD.
- Pending replacements.
- Successful upgrades and downgrades.
- Cancelled replacements.
- Stale completions.
- Rejected stale commits.
- Retry and exhausted counts.
- Blank-frame violations.
- Duplicate-representation violations.
- Cooldown suppressions.
- Hysteresis suppressions.
- Projection fallback count.
- Queue age.
- Replacement latency.
- Scheduler work and overruns.
- Geometry, material and texture record counts.
- Active handles and disposal failures.

No new production HUD is required.

Diagnostics must not expose mutable internal ownership records through the new public snapshot.

22. Test fixtures and controls

Reuse accepted synthetic populations:

40, 57, 60 and 120.

Reuse R01, R02, R05 and R08.

Control A:

Accepted all-resident C2 fixture at fixed LOD.

Control B:

Accepted C3 streamed fixture at fixed LOD.

Experimental C:

C4 streamed fixture with dynamic LOD.

All comparisons use identical fixture population, replay, preset, observation samples and renderer configuration where applicable.

The 60/120 synthetic extras remain stress-only fixtures.

No change to WE-01/WE-02 land capacity verdicts or district_plan.json.

23. Deterministic regression tests

C4-G01: exact 11-preset coverage and ordered positive thresholds.

C4-G02: unsupported preset fails closed.

C4-G03: normal mode structural isolation.

C4-G04: URL parser compatibility and dynamic-mode validation.

C4-G05: Control A and Control B remain unchanged.

C4-G06: canonical object count and ownership unchanged.

C4-G07: footprint distance and exact boundary cases.

C4-G08: all adjacent hysteresis thresholds.

C4-G09: 500 ms cooldown measured from successful commit.

C4-G10: WS07, 100 oscillations per adjacent retained-LOD boundary, in both starting states, zero unintended switches.

C4-G11: OUT entry and retention boundary oscillations.

C4-G12: deterministic observation velocity and prediction reset.

C4-G13: projected-size policy, near-plane and invalid-data handling.

C4-G14: staged initial LOD2 activation before upgrades.

C4-G15: WS06, zero blank frames during normal replacement.

C4-G16: zero duplicate rendered representations.

C4-G17: WS05, at least 100 injected stale replacement completions, zero invalid commits.

C4-G18: stale completion after eviction and re-entry.

C4-G19: stale completion after session restart.

C4-G20: replacement failure retains old representation.

C4-G21: non-retryable errors exhaust immediately.

C4-G22: bounded retries and superseded retry cancellation.

C4-G23: shared scheduler limits across initial and replacement work.

C4-G24: completion drain obeys budget and records overruns.

C4-G25: deterministic queue ordering and aging.

C4-G26: shared textures across all LODs.

C4-G27: no negative reference counts or premature disposal.

C4-G28: WS11, at least 100 load/unload and replacement cycles with no sustained resource growth.

C4-G29: teardown during QUEUED, LOADING, READY and FAILED replacement states.

C4-G30: preset-change teardown.

C4-G31: high-speed and discontinuous observation movement.

C4-G32: direct renderer and PostFX compatibility.

C4-G33: accepted C3 fixed-mode regression suite remains green.

C4-G34: accepted replay interruption fix remains green.

C4-G35: no unauthorized frozen-section changes.

C4-G36: no physics, save, production world or offline dependency changes.

24. Negative controls

Provide identifiable negative controls proving the tests fail when the corresponding defect is introduced.

NC01: missing preset.

NC02: unsupported-preset fallback.

NC03: incorrect footprint distance.

NC04: disabled hysteresis.

NC05: disabled cooldown.

NC06: incorrect velocity reset.

NC07: premature removal of old representation.

NC08: simultaneous duplicate visible representations.

NC09: stale replacement generation accepted.

NC10: stale session completion accepted.

NC11: stale canonical generation accepted.

NC12: release of current committed handles.

NC13: per-LOD duplicate textures.

NC14: leaked candidate handles.

NC15: unbounded retry.

NC16: retry of non-retryable C1 error.

NC17: completion processing outside scheduler budget.

NC18: independent replacement load budget exceeding shared limit.

NC19: dynamic-mode activation without valid URL.

NC20: simultaneous Control A and dynamic fixture.

NC21: dynamic residency clipped to fixed C3 radius.

NC22: modification of a protected section.

NC23: initial high-detail request without resident lower-detail representation.

NC24: failure removes valid old representation.

NC25: projection policy produces invalid LOD.

NC26: fixed C3 mode changes behaviour.

All negative controls must turn the intended assertion red. Merely throwing an unrelated exception is insufficient.

25. Browser verification

Minimum browser matrix:

- All 11 presets: dynamic activation and valid mapping smoke test.
- 40 objects: at least 100 actual renderer replacement/load/unload cycles.
- 57 and 120 objects: S1, S2, S5 and S6 under PHONE_MED and TABLET_MED.
- PHONE_LOW: high-speed boundary traversal.
- DESKTOP_HIGH: PostFX path.
- 60 objects: deterministic stress-only activation and teardown.

Run both accelerated deterministic replay and at least one real-time replay.

Check actual scene attachment and renderer-boundary continuity, not only controller counters.

For WS06, count blank frames only during replacement of an already active, retained object. Separately report initial loading gaps, OUT transitions and destination discontinuities.

For WS11, compare equivalent quiescent checkpoints after cleanup. Report CPU-side resource counts and renderer.info.memory separately.

Do not infer actual VRAM from estimated byte counts.

26. Independent comparison

Claude-review must compare Control B against Experimental C using:

- 57 and 120 fixtures.
- PHONE_MED and TABLET_MED.
- S1, S2 and S6.
- Matched observation samples.
- Matched renderer settings.
- Identical measurement windows.

Report:

- Attached meshes.
- Resident object counts.
- LOD distribution.
- Draw calls.
- Rendered triangles.
- Geometry and texture estimates.
- Active handles.
- Initialization time.
- Initial pop-in.
- Replacement latency.
- Scheduler work and overruns.
- Queue age.
- Stale completions and failures.

Record renderer.info reset/pass semantics, including PostFX and water reflection, following existing series governance.

Different dynamic residency radii may confound raw comparisons. Include a matched-resident-object comparison to isolate LOD detail effects.

No arbitrary improvement percentage is a release gate.

Incomplete or timed-out measurements must be reported explicitly.

27. Acceptance classification

HARD_GATE:

- Existing mandatory AGENTS checks.
- Existing accepted regression suites.
- WS06 blank replacement frames = 0.
- WS07 unintended switches = 0.
- WS05 invalid stale commits = 0.
- WS11 sustained resource growth = 0 at equivalent quiescent checkpoints.
- Duplicate rendered representations = 0.
- Negative reference counts = 0.
- Premature disposal = 0.
- Normal-mode new bodies/shapes/draw calls = 0.
- Unauthorized file or section changes = 0.
- Required negative controls fail as intended.
- Required CI green.

SOFT_TARGET:

- 2 ms shared scheduler CPU target.
- Reduced rendered triangle count where lower detail is selected.
- Reasonable initial pop-in and replacement latency.
- Bounded temporary resource overhead.

PENDING_EVIDENCE:

- Final production streaming budgets.
- Device-specific dynamic LOD performance.
- Seven additional preset mappings.
- Projected-size calibration.
- Maximum-speed adequacy of look-ahead.
- Production-world scalability.

These proposed classifications require G0 and Martin approval before becoming the task's binding acceptance criteria.

28. File whitelist and size

Proposed production scope:

- index.html: new WE03C4-LOD-CONTROLLER section.
- index.html: explicitly approved C3 integration edits only.

Proposed new tests:

- tools/test/we03_c4_lod_controller_check.mjs
- tools/test/we03_c4_browser_check.py

Production ceiling: 450 added plus changed lines combined, including C3 integration edits.

Proposed test ceiling: 1,000 lines combined.

Implementation checkpoints:

- Production: 225 lines.
- Tests: 600 lines.

If the approved scope cannot fit, STOP and return to G0 for a split or explicitly approved revised ceiling.

Do not compress code or weaken tests merely to meet a line ceiling.

Claude-impl must not modify:

- sw.js
- CACHE
- Collaboration documents
- specs/
- .github/
- Binary assets
- Unrelated existing tests
- Other runtime files

Claude-review owns lock maintenance, CI wiring and release changes.

29. Pre-start gates

Before implementation:

1. G0 review complete.
2. Martin explicitly approves the final specification.
3. TASKS and DECISIONS registration merged.
4. Lock-maintenance PR merged.
5. D-013 branch protection verified.
6. No other open code PR.
7. Actual C3 integration seam verified.
8. All required preset and policy decisions resolved.
9. BASE regression checks complete.
10. Full latest implementation BASE SHA supplied.

Branch:

claude-impl/T-018C4-lod-controller

The design BASE in this draft must not be misrepresented as the later implementation BASE.

30. Review and release

Claude-impl opens one code PR.

Codex performs independent read-only code review.

Claude-review uses a separate fresh conversation and independently verifies the browser tests, comparison evidence and governance.

Both reviewers must approve the same head SHA.

Any revision requires renewed review of affected evidence.

Martin must explicitly authorize merge.

Claude-review handles merge, CI wiring, CACHE update, live/offline verification and release records.

No automatic authorization of T-018D.

31. Post-release device observation

Suggested URL:

?we03stream=120&we03slod=auto&we03sreplay=S1_B1_border_sweep&fps=1

Devices:

- Galaxy S26 Ultra, PHONE_MED.
- Galaxy Tab S11, TABLET_MED.

Approximately three minutes per device.

Record CACHE, preset, resolution scale, FPS cap, refresh rate, average FPS, frame-time percentiles, LOD counts, visible transitions and initial pop-in.

Under the proposed Class A classification, device measurements are informational, not a new mandatory acceptance gate.

At a 30 FPS cap, retain the series reference of 29.1 FPS where applicable. Do not treat this as a newly approved C4 budget.

Martin's explicit acceptance is required.

32. G0 decision requests

G0-01: Confirm the minimum C3 integration seam and exact permitted edits.

G0-02: Confirm safe auto-mode parser and boot initialization order.

G0-03: Confirm C3/C2a preset compatibility for all 11 rows.

G0-04: Review the seven additional preset mappings against A1 evidence.

G0-05: Calibrate projected-size thresholds or propose an explicit deferred policy.

G0-06: Validate the 0.5 s velocity look-ahead and 64 m displacement cap.

G0-07: Confirm staged lower-detail-first loading satisfies N2 without excessive initial latency.

G0-08: Confirm canonical generation and replacement-generation separation.

G0-09: Confirm atomic replacement and rollback semantics.

G0-10: Confirm resource key compatibility and texture sharing.

G0-11: Confirm one shared scheduler and preservation of C3 R1/R2.

G0-12: Confirm Class A isolation under D-087.

G0-13: Confirm lock-maintenance design and fixed-mode compatibility tests.

G0-14: Confirm 450/1,000 line feasibility or propose a sequential split.

G0-15: Confirm WS06/WS07 browser and deterministic evidence adequacy.

G0-16: Confirm comparison methodology and no unauthorized performance budgets.

33. Stop conditions

STOP if:

- A required accepted API cannot support the approved design.
- A frozen section must be modified outside the whitelist.
- A second lifecycle or scheduler becomes necessary.
- The line ceiling cannot be respected.
- A required regression fails.
- Class A isolation cannot be preserved.
- A stale completion can commit.
- A committed representation can disappear during replacement.
- Resource ownership becomes ambiguous.
- A required decision remains unresolved.

Report the blocker instead of opening an out-of-scope PR.

34. Completion definition

T-018C4 is Done only after:

- Final specification approved.
- Implementation completed.
- Codex and Claude-review approve the same SHA.
- Mandatory tests and CI pass.
- Martin authorizes merge.
- Claude-review publishes the release.
- Martin explicitly accepts the task.

C4 completion does not authorize production-world migration, collision streaming, predictive residency, destination readiness or WE-04 through WE-09.

END OF SPEC — T-018C4 v1.0 DRAFT.