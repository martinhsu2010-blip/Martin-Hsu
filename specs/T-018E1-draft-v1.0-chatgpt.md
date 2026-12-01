T-018E1 — WE-03E1 Predictive Streaming Scheduler Spec v1.0

0. Metadata

- Status: DRAFT / PROPOSED — NOT APPROVED
- Author: ChatGPT
- Task: T-018E1
- Series: WE-03 C+ Hybrid World Streaming
- Priority: P1
- Risk: HIGH
- Volume: SMALL
- Implementer: Claude-impl
- Code reviewer: Codex, read-only
- Independent reviewer and release owner: Claude-review
- Final approver: Martin
- Proposed classification: Class A under D-087
- Design BASE: 2bc0c33c69a82c26c8e65b068287c1795a0f30cb
- BASE CACHE: vh-2026-12-01-03
- Latest decision: D-101
- Dependency: T-018D Done, D-100
- Primary series gate: WS14

Routing reason: Martin selected Claude Code under D-071 and D-081 to preserve architectural continuity with C3/C4/D. This requires two separate Claude conversations plus independent Codex review and increases Claude usage.

This draft does not authorize implementation.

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
- Accepted B/C1/C2a/C2b specifications
- specs/T-018C3-spec-v1.1.md
- specs/T-018C3-g0-review-v1.0.md
- specs/T-018C4-spec-v1.1.md
- specs/T-018C4-g0-review-v1.0.md
- specs/T-018D-spec-v1.1.md
- specs/T-018D-g0-review-v1.0.md
- specs/T-018D-review-pr199-v1.0.md

Relevant decisions: D-013, D-029, D-065, D-068, D-071, D-081, D-087, D-092–D-101.

Binding series conditions and later Martin-approved decisions take precedence.

2. Objective

Implement a test-only predictive scheduling coordinator for the accepted synthetic streamed fixture.

Deliver:

1. Velocity-dependent preloading.
2. Directional predictive chunk selection.
3. Unified work priority.
4. Shared cooperative per-frame work accounting.
5. Cancellation of obsolete speculative work.
6. Bounded aging and deterministic ordering.
7. Preservation of required visual and collision readiness.
8. Reproducible WS14 verification.

WS14 requires at least 100 chunk-boundary crossing and reversal tests with zero necessary-resource misses.

Prediction must supplement, not replace, the accepted reactive residency and collision requirements.

3. Non-goals

Do not implement:

- Production-world streaming or migration.
- New districts or buildings.
- Production fast travel.
- Destination readiness or respawn gating.
- E2 implementation.
- New physics behaviour.
- Traffic AI changes.
- Vehicle handling changes.
- Save schema changes.
- HLOD runtime.
- New assets or runtime dependencies.
- Final production performance budgets.
- New production HUD.

WE-04 through WE-09 remain unauthorized.

4. Classification and isolation

Proposed Class A under D-087.

E1 must run only inside an explicitly enabled synthetic test session.

Normal mode must create zero E1-owned:

- Frame callbacks.
- Timers.
- Event listeners.
- Scene objects.
- Physics bodies or shapes.
- GPU resources.
- Storage entries.
- Work queues.

No production animate hook is authorized.

No production physicsWorld.step modification is authorized.

No renderer.render wrapper may be added by E1.

If the proposed integration requires a normal gameplay hook, STOP and return to G0 for classification and scope revision.

5. Architecture and ownership

New section:

WE03E1-PREDICTIVE-SCHEDULER BEGIN/END

Proposed export:

window.__VH.we03e1

E1 owns:

- Predictive policy.
- Observation validation.
- Predictive chunk sets.
- Scheduling priorities.
- Cooperative work grants.
- Shared accounting.
- Speculative request generations.
- Coordinator diagnostics.

C3 retains exclusive ownership of visual lifecycle, meshes, handles and resource commits.

C4 retains exclusive ownership of LOD policy.

D retains exclusive ownership of collision state, physics bodies, readiness and protection.

B remains the canonical spatial registry contract.

C1 remains the asset ownership and reference-counting authority.

E1 must never directly add/remove bodies, create meshes, dispose assets or perform unauthorized lifecycle transitions.

Do not create a second authoritative visual or collision registry.

6. Integration seam and frozen sections

A2/B/C1/C2a/C2b/C4 remain frozen.

Proposed bounded edits to C3 and D only, subject to G0 approval:

- Deferred E1-enabled boot.
- Injection of a coordinator interface.
- Submission of eligible work descriptors.
- Cooperative execution grants.
- Shared accounting of completed work.
- Speculative demand and cancellation signals.
- E1-only diagnostics.

Proposed ceilings:

- C3: at most 35 changed BASE lines.
- D: at most 25 changed BASE lines.
- Combined: at most 60 changed BASE lines.

All added and changed lines count toward the total 450-line production ceiling.

These are proposed ceilings, not authorization.

Existing C3/D modes without E1 must retain their accepted behaviour and public snapshot shapes.

G0 must inspect the actual source and identify exact permitted edit categories and boot ordering.

If genuine coordination cannot fit within these seams, STOP and propose a sequential split.

A coordinator that only observes independent queues does not satisfy this specification.

7. Activation

Proposed explicit flag:

we03predict=1

Proposed combined test URL:

?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&fps=1

Supported fixture populations:

40, 57, 60, 120.

Supported presets:

- PHONE_LOW
- PHONE_MED
- TABLET_MED
- DESKTOP_HIGH

The other seven presets remain PENDING_EVIDENCE and fail closed.

Reject:

- Duplicate or invalid prediction flags.
- Missing or invalid stream configuration.
- Unsupported preset.
- Incompatible Control A configuration.
- Duplicate coordinator sessions.
- Inconsistent fixture population across subsystems.

G0 must confirm whether fixed-LOD, visual-only and combined visual/collision modes can share the same activation contract without altering existing accepted URL behaviour.

Without the prediction flag, existing C3/C4/D boot behaviour remains unchanged.

8. Session boot and execution authority

One E1 session coordinates at most one C3 session and one D session.

C4 must not create a second C3 session.

Proposed architecture: a session-owned E1 frame callback grants work to the existing subsystem executors.

When coordinated mode is enabled, autonomous execution of the same governed work must not continue independently.

G0 may approve a shared-ledger alternative if it demonstrably provides one frame epoch, correct accounting, deterministic priority and no double execution.

The approved architecture must identify:

- Boot owner.
- Frame epoch owner.
- Time source.
- Work eligibility.
- Grant consumer.
- Completion reporting.
- Cancellation path.
- Teardown owner.

No monkey-patching of production animation or physics stepping.

Do not introduce a second production physics step.

9. Observation contract

Maintain separate observation channels.

Visual channel:

- Accepted C3/C2b observation source.
- Replay pose when valid.
- Accepted live observation fallback.

Collision channel:

- Actual relevant physical body position and velocity.
- D's accepted physical observation contract.

A camera replay is not a physical observation.

Do not use replay-camera velocity to establish collision readiness.

Each observation contains:

- Source identity.
- Session identity.
- Finite position.
- Finite velocity.
- Timestamp and clock domain.
- Validity status.

Do not mix simulated-time collision deadlines with wall-clock visual preparation latency.

Use the accepted subsystem clocks for their respective deadlines.

10. Discontinuities

Reset speculative prediction when:

- Observation source changes.
- Session changes.
- Position or velocity is invalid.
- Visual observation gap exceeds 1,000 ms.
- Visual implied speed exceeds 200 m/s.
- An accepted subsystem reports a discontinuity.

The last two numeric rules follow C4's accepted discontinuity policy for visual observations.

D retains its accepted physical discontinuity and simulated-time rules.

A discontinuity invalidates speculative prediction, not required collision protection.

Do not treat a position discontinuity as a physical traversal.

Destination readiness remains E2 scope.

11. Velocity-dependent preloading

Series reference formula:

D_preload = max(128 m, 4 s × v + 64 m)

Where v is horizontal movement speed in m/s for the directional visual prediction.

Reference values:

- 0 m/s: 128 m.
- 50 m/s: 264 m.
- 100 m/s: 464 m.
- 167.36 m/s: 733.44 m.

The 167.36 m/s value is the accepted A1 code-derived maximum test-speed reference, not a new device measurement.

Do not silently reduce the required distance to satisfy an arbitrary residency budget.

D's collision requirement remains independently determined by its accepted formula and calibration.

Do not substitute D_preload for D's collision radius.

12. Directional prediction

Proposed initial policy:

- Prediction origin: current valid observation position.
- Direction: normalized horizontal velocity.
- Prediction endpoint: origin + direction × D_preload.
- Corridor: swept horizontal segment with 64 m lateral padding.
- Candidate chunks: every 128 m chunk intersecting the corridor.
- Candidate objects: canonical footprints intersecting the selected corridor or approved chunk-coverage query.

At speed below 1 m/s, suppress directional speculation and retain accepted reactive requirements.

The 64 m padding and 1 m/s threshold are new proposed test parameters.

Use the accepted B coordinate and boundary convention.

Do not assume chunk coordinates are always positive.

Deduplicate by canonical object_id, not coverage reference.

G0 must confirm the exact chunk query API and footprint-intersection method.

13. Prediction scope

Maintain separate sets:

- REQUIRED_VISUAL.
- REQUIRED_COLLISION.
- SPECULATIVE_VISUAL.
- RETAINED.
- OBSOLETE_SPECULATION.

Required sets are determined by accepted C3/C4/D policies.

E1 may expand visual demand through prediction.

E1 must not shrink an accepted required set.

Collision speculation is not required in v1.0 unless G0 demonstrates an explicit safe need and approves its contract.

Necessary collision work receives priority through the shared scheduler.

Speculative work must not be promoted to necessary merely because it was predicted.

14. Reconciliation

Proposed prediction update interval: 100 ms.

Retain the accepted C3/C4/D reconciliation intervals and protection checks.

Prediction updates must not delay:

- Required collision demand.
- Collision protection.
- Stale completion cleanup.
- Existing required visual reconciliation.
- Session teardown.

Prediction must not force a complete rebuild of all work queues every frame.

Record actual update cost.

G0 must assess whether 100 ms is appropriate under the accepted fixture and speed range.

15. Direction reversal

Proposed reversal detection:

For two valid non-stationary horizontal velocity directions, classify a reversal when their normalized dot product is <= -0.5.

This corresponds to a direction change of at least 120 degrees.

On reversal:

1. Recompute the speculative corridor.
2. Increment prediction generation.
3. Reconcile obsolete speculative requests.
4. Preserve requests still required or still useful.
5. Prioritize newly necessary work.
6. Preserve accepted collision protection and visual retention.

Do not discard a committed resource solely because its original speculative generation became obsolete.

Do not cancel work that has become required.

The reversal threshold is a proposal subject to G0.

16. Priority model

Proposed classes:

P0 — Necessary collision readiness and mandatory protection/ownership work.

P1 — Necessary visual activation and valid completion commits.

P2 — Required visual LOD replacement.

P3 — Speculative visual preparation.

P4 — Non-urgent eviction and cleanup.

Mandatory cancellation and stale-resource cleanup must not be indefinitely delayed by this ordering.

Protected-body removal is never an eligible operation.

Within a class:

1. Earliest valid deadline, when available in the same clock domain.
2. Aging.
3. Distance or predicted arrival order.
4. Stable canonical object_id.
5. Stable enqueue sequence.

Do not compare unrelated simulated-time and wall-clock deadlines as raw numbers.

E2 destination priority is reserved but not implemented.

17. Shared cooperative budget

Provisional series references:

- PHONE_LOW: 2 ms/frame.
- PHONE_MED: 2 ms/frame.
- TABLET_MED: 2 ms/frame.
- DESKTOP_HIGH: 4 ms/frame.

These are engineering scheduling targets, not Martin-approved production performance gates.

The coordinator must account for governed work across both C3 and D in one frame epoch.

Do not give each subsystem a separate full E1 budget.

Preserve the existing C3 limits:

- Starts <= 2.
- In-flight <= 4.
- Activations <= 2.
- Evictions <= 4.

Preserve D's accepted limits from its final specification.

Do not increase either subsystem's accepted concurrency or mutation limits.

G0 must audit the actual accepted constants.

18. Budget semantics

Cooperative scheduling is not preemptive.

A work unit already started may finish after the target deadline.

Record:

- Budget target.
- Work elapsed.
- Work-unit count.
- Maximum indivisible unit.
- Overrun duration.
- Overrun reason.
- Mandatory work outside discretionary budget.
- Total accounted work.

Do not start additional discretionary units after the shared deadline has expired.

Necessary protection, ownership cleanup and other mandatory work may not be skipped to improve timing metrics.

Any mandatory exception must be explicitly classified and reported.

Do not claim a strict 2 ms or 4 ms frame-time guarantee.

19. Atlas and GPU upload

Follow series N6.

Accepted atlas and night-mask resources remain session-owned and shared.

Do not recreate atlases during predictive streaming.

Retain accepted initialization and first-upload semantics.

Distinguish:

- CPU preparation.
- Sliced geometry work.
- Texture initialization.
- Indivisible first GPU upload.
- Renderer work.

Do not report renderer GPU work as measured scheduler CPU time.

Do not claim GPU upload is preemptible.

20. Aging and starvation

Proposed aging threshold: 1,000 ms.

Track queue age using a monotonic clock appropriate to the work domain.

Aging must improve scheduling priority for continuously eligible work.

Aging must not allow speculative work to displace necessary collision work.

For finite sustainable test workloads, every continuously eligible request must eventually execute or be explicitly cancelled.

Proposed deterministic bounded-work test:

- Finite workload.
- No newly arriving mandatory requests after the defined setup.
- Injected unit cost <= 0.25 ms.
- Queue size <= 16 eligible units.
- Every eligible unit receives a grant within 2,000 ms.

This is a test-harness bound, not a real-device latency guarantee.

Overload must be reported separately.

21. Overload policy

When demand exceeds the shared budget:

1. Preserve necessary collision protection and readiness.
2. Preserve required visual work.
3. Defer speculative work.
4. Cancel obsolete speculative work.
5. Report backlog, deadline misses and budget overruns.

Do not reduce production vehicle speed.

Do not alter physics timestep.

Do not change accepted collision radii or LOD thresholds to make a test pass.

Do not remove protected bodies.

Do not hide necessary-resource misses by classifying them as speculation.

22. Generation and cancellation

E1 speculative request identity includes:

- Coordinator session ID.
- Prediction generation.
- Canonical object_id.
- Work kind.
- Relevant subsystem request identity.

E1 must use accepted C3/C4/D cancellation interfaces or explicitly approved seams.

E1 generation does not replace subsystem generations.

Validate coordinator identity before issuing a speculative grant.

Subsystem executors retain their own completion and commit validation.

Obsolete work must not:

- Reactivate an unloaded object.
- Replace a newer geometry.
- Release a committed handle owned by another request.
- Insert a stale body.
- Remove a protected body.
- Affect a later session.

At least 100 delayed or out-of-order speculative completions must be tested.

23. Visual readiness

Required visual readiness must be determined from accepted C3/C4 committed resource state.

Do not treat queued, loading or prepared work as visible.

Preserve staged LOD2 -> LOD1 -> LOD0 behaviour.

Preserve C4's no-blank atomic replacement contract.

Do not classify a valid lower-detail committed mesh as missing solely because a higher-detail replacement is pending.

Initial pop-in, replacement continuity and predictive preparation latency must be reported separately.

G0 must define the exact WS14 visual deadline and necessary visual set using accepted C3/C4 contracts.

Do not redefine necessary resources retrospectively.

24. Collision readiness

D remains the sole collision readiness authority.

Necessary collision readiness requires exact owned-body membership in the correct physics world.

Preserve:

- D's simulated-time calibration.
- Per-completed-step protection history.
- Three observed clear completed steps before eligible removal.
- Conservative protection for missing observation data.
- Final removal recheck.
- TEARDOWN_PENDING behaviour.

Do not count render frames as completed physics steps.

Do not bypass protection to satisfy a budget.

Do not use visual ACTIVE as collision readiness evidence.

Do not modify D's accepted 167.36 m/s physical test contract.

25. WS14 event definition

Proposed minimum deterministic test population:

- 100 actual chunk-boundary crossing events.
- 100 direction-reversal events.

Each event must be uniquely identified and independently checked.

A stationary sample does not count as a crossing.

A camera discontinuity or teleport does not count as continuous physical traversal.

A direction change below the approved reversal threshold does not count as a reversal.

Include:

- Positive and negative chunk coordinates.
- Exact boundaries.
- Diagonal crossings.
- Multiple-chunk movement.
- High-speed traversal.
- Repeated reversals.
- Delayed speculative completion.
- Competing required work.

Use a documented deterministic seed and fixed input trace.

The proposed 200-event minimum is stronger than the series minimum and requires G0 confirmation.

26. WS14 necessary-resource oracle

Use an independent expected-resource oracle.

The oracle must not reuse E1's own candidate list as the sole expected result.

For each valid event, record:

- Expected necessary visual objects.
- Expected necessary collision objects.
- Applicable readiness deadline.
- Actual committed visual state.
- Actual collision membership.
- Missing resources.
- Late resources.
- Speculative requests cancelled.

Collision assertions apply to physical observation scenarios.

Camera-only scenarios provide visual evidence only.

Required resources must be ready by their independently defined deadlines.

A resource becoming ready after its deadline remains a recorded miss.

No post-hoc reclassification.

WS14 passes only when all required valid scenarios complete with zero necessary-resource misses.

27. Teardown

E1 teardown must:

- Stop new prediction.
- Invalidate speculative generations.
- Cancel obsolete pending work.
- Stop coordinator-owned callbacks.
- Delegate cleanup to subsystem owners.
- Preserve D protection.

If D remains TEARDOWN_PENDING, E1 must retain the necessary cleanup execution path until D reports completion.

Do not terminate the only execution path while protected D bodies remain.

Do not report complete teardown until all coordinator-owned work is gone and delegated subsystem teardown has completed.

No forced removal.

28. Diagnostics

Expose immutable snapshots through the proposed __VH.we03e1 namespace.

Report:

- Session ID and status.
- Observation sources and clock domains.
- Current speed and direction.
- Prediction generation.
- Preload distance.
- Predicted chunk count.
- Required and speculative object counts.
- Queue counts by priority.
- Oldest eligible queue age.
- Grants by subsystem.
- Frame budget target.
- Governed CPU time.
- Mandatory work time.
- Maximum indivisible work unit.
- Budget overruns.
- Stale and cancelled requests.
- Required-resource misses.
- Completed crossing and reversal counts.
- Collision readiness status.
- Teardown status.

Do not expose mutable resource maps.

No production HUD or persistent diagnostics.

29. Deterministic regression tests

E1-G01: normal-mode structural isolation.

E1-G02: valid activation and invalid flag rejection.

E1-G03: four supported presets; seven fail closed.

E1-G04: one coordinator and one session per subsystem.

E1-G05: unchanged behaviour without E1.

E1-G06: finite observation validation.

E1-G07: clock-domain separation.

E1-G08: preload formula and unit conversion.

E1-G09: zero-speed behaviour.

E1-G10: directional corridor geometry.

E1-G11: positive/negative chunk coordinates.

E1-G12: exact boundary handling.

E1-G13: canonical deduplication.

E1-G14: required-set preservation.

E1-G15: discontinuity reset.

E1-G16: direction reversal.

E1-G17: obsolete speculation cancellation.

E1-G18: preserve work promoted to required.

E1-G19: deterministic priority ordering.

E1-G20: shared frame epoch.

E1-G21: shared cooperative budget accounting.

E1-G22: no double execution.

E1-G23: no discretionary starts after deadline.

E1-G24: indivisible unit overrun reporting.

E1-G25: mandatory work accounting.

E1-G26: preserve accepted subsystem limits.

E1-G27: finite-workload aging.

E1-G28: overload defers speculation.

E1-G29: no starvation of necessary work.

E1-G30: at least 100 stale completions.

E1-G31: stale session rejection.

E1-G32: C4 atomic replacement preservation.

E1-G33: D membership-based readiness.

E1-G34: D per-step protection preservation.

E1-G35: at least 100 boundary crossings.

E1-G36: at least 100 reversals.

E1-G37: independent WS14 oracle.

E1-G38: zero necessary-resource misses.

E1-G39: intentional late-resource detection.

E1-G40: protected teardown.

E1-G41: repeated sessions without sustained resource growth.

E1-G42: frozen sections, file whitelist and offline/save isolation.

30. Negative controls

NC01: activate without valid flag.

NC02: unsupported preset fallback.

NC03: duplicate coordinator or subsystem session.

NC04: incorrect preload formula.

NC05: invalid observation accepted.

NC06: incorrect negative-coordinate chunk mapping.

NC07: duplicate canonical demand.

NC08: shrink necessary resource set.

NC09: use stale prediction after reversal.

NC10: cancel a request promoted to required.

NC11: invert necessary and speculative priority.

NC12: allocate separate full budgets to C3 and D.

NC13: execute the same work twice.

NC14: start discretionary work after deadline.

NC15: omit indivisible-unit overrun.

NC16: omit mandatory work from accounting.

NC17: exceed accepted subsystem limits.

NC18: starve eligible work indefinitely.

NC19: accept stale completion.

NC20: allow stale work to affect a later session.

NC21: create a blank LOD replacement frame.

NC22: report collision readiness without body membership.

NC23: bypass D protection.

NC24: use camera replay as physical evidence.

NC25: falsely count a teleport as a crossing.

NC26: accept a resource after its deadline as on time.

NC27: stop protected teardown prematurely.

NC28: leak resources across sessions.

NC29: modify a frozen section outside the whitelist.

NC30: change existing non-E1 behaviour.

Each negative control must fail its intended assertion.

31. Browser verification

Proposed matrix:

- Four supported presets: activation, coordination and teardown.
- 40/57 fixtures: standard scenarios.
- 60/120 fixtures: stress scenarios.
- S1_B1_border_sweep.
- S2_B2_reversal.
- S5_destination_switch: discontinuity evidence only.
- S6_high_speed_pass.
- Fixed and auto visual modes where approved.
- Actual physical collision traversal at accepted D speeds.
- At least 100 delayed speculative completions.
- Repeated session cleanup.

Use real Three.js and cannon-es where relevant.

Replay S6's accepted speed is not a substitute for D's maximum-speed physical evidence.

Report camera and physical tests separately.

120-fixture collision demand remains stress-only under D-098.

32. Comparison methodology

Use matched deterministic traces and fixture populations.

Control R:

Accepted reactive C3/C4/D behaviour without E1.

Experimental P:

E1-enabled predictive scheduling.

Compare:

- Necessary-resource misses.
- Initial visual readiness latency.
- Speculative hit rate.
- Obsolete work.
- Peak queue age.
- Peak resident objects.
- Work grants and cancellations.
- Combined governed CPU time.
- Mandatory work time.
- Maximum indivisible unit.
- Geometry/texture counts.
- Body/shape counts.

Speculative hit rate:

Number of speculative objects subsequently becoming required divided by the number of speculative objects prepared.

Report zero denominator as N/A.

Do not claim prediction benefit from increased residency alone.

Do not infer device FPS or VRAM from headless results.

33. Acceptance classifications

Proposed HARD_GATE:

- WS14 zero necessary-resource misses in required valid scenarios.
- Zero duplicate work execution.
- Zero stale activation or stale commits.
- Zero unauthorized body/shape mutations.
- Zero protected-body removals.
- Zero collision readiness false positives.
- Zero normal LOD replacement blank frames.
- Zero unauthorized required-set shrinkage.
- No discretionary work start after shared budget expiration.
- Accepted subsystem limits preserved.
- Normal-mode structural identity.
- Required deterministic tests pass.
- Negative controls fail as intended.
- Frozen-section compliance.
- Offline/save compatibility.
- Required CI and independent review pass.

Report-only / calibration:

- 2/4 ms cooperative CPU targets.
- Predictive hit rate.
- Residency benefit.
- Queue age in real browser runs.
- Active-mode frame-time changes.
- Device performance.

Final production numeric budgets remain PENDING_EVIDENCE under D-068.

No promotion to HARD_GATE without Martin approval.

34. D-101 interruption governance

Preserve D-101 exactly.

For existing C3/C4 browser checks on GitHub Actions only:

If both permitted live attempts report INTERRUPTED, only the approved live-progress assertions may be INCONCLUSIVE.

Readiness, teardown, cleanup and save assertions remain mandatory.

Local runs remain unchanged.

Claude-review must run both existing browser checks locally on every reviewed head changing index.html.

Do not automatically extend this exception to E1's own WS14 tests.

An E1 test interruption must not be reported as a completed successful WS14 event.

Any new E1 interruption exception requires explicit G0 and Martin approval.

35. File whitelist and ceilings

Production:

- index.html: new WE03E1-PREDICTIVE-SCHEDULER section.
- Exact G0-approved bounded C3/D seams only.

Total production ceiling: 450 added plus changed lines.

Proposed existing-section ceilings:

- C3: 35 changed BASE lines.
- D: 25 changed BASE lines.

New tests:

- tools/test/we03_e1_predictive_scheduler_check.mjs
- tools/test/we03_e1_browser_check.py

Proposed combined test ceiling: 1,200 lines.

Checkpoints:

- Production: 225 lines.
- Tests: 700 lines.

No new runtime files.

No edits to sw.js, CACHE, binary assets, specs, collaboration documents, CI or existing tests by Claude-impl.

Claude-review owns lock maintenance and CI wiring.

If the approved requirements cannot fit, STOP and request a sequential split.

36. Pre-start audit

Before implementation:

1. Complete G0.
2. Obtain Martin's explicit specification approval.
3. Merge registration.
4. Merge exact frozen-section lock maintenance.
5. Confirm D-013 protection.
6. Confirm no other open code PR.
7. Audit actual C3/C4/D boot ordering.
8. Audit work-unit and completion interfaces.
9. Audit accepted C3/D limits.
10. Establish shared frame epoch and clock contract.
11. Establish independent WS14 readiness oracle.
12. Confirm test activation and teardown.
13. Run required BASE regression checks.
14. Supply full latest implementation BASE SHA.

Branch:

claude-impl/T-018E1-predictive-scheduler

Design BASE is not the later implementation BASE.

37. Review and release

Claude-impl opens one code PR.

Codex performs independent read-only code review.

Claude-review uses a separate fresh conversation for independent verification and release.

Both reviewers must approve the same head SHA.

Required review evidence includes:

- Exact BASE and head SHA.
- Production and test line counts.
- Frozen-section results.
- Deterministic tests and negative controls.
- WS14 event and miss counts.
- Shared budget evidence.
- Actual physical versus camera-only evidence.
- Local C3/C4 browser results under D-101.
- Test limitations.

Martin explicitly authorizes merge.

Claude-review handles merge, CI wiring, CACHE update, release verification and documentation.

38. Device verification

Proposed Class A under D-087.

Device runs are information only for this isolated synthetic task, subject to G0 confirmation.

Suggested devices:

- Galaxy S26 Ultra / PHONE_MED.
- Galaxy Tab S11 / TABLET_MED.

Suggested test configuration:

?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&fps=1

Record CACHE, preset, resolution scale, FPS cap, duration and observation source.

30 FPS remains the project reference target.

Do not claim physical readiness from camera-only device replay.

Do not waive future Class B or F2 device acceptance.

39. G0 decision requests

G0-01: Class A classification.

G0-02: Actual C3/D execution seams.

G0-03: Boot ordering and activation compatibility.

G0-04: Exact bounded-edit whitelist.

G0-05: Shared frame epoch and execution authority.

G0-06: Separate visual/physical clock domains.

G0-07: Directional corridor and canonical queries.

G0-08: Reconciliation and reversal thresholds.

G0-09: Required versus speculative demand contract.

G0-10: Priority and aging policy.

G0-11: Cooperative budget and mandatory exceptions.

G0-12: Atlas initialization and indivisible work.

G0-13: Generation and cancellation integration.

G0-14: Independent WS14 necessary-resource oracle and deadlines.

G0-15: Preservation of D readiness and protection.

G0-16: Physical and visual test matrix.

G0-17: D-101 handling and independent local regressions.

G0-18: 450 production / 1,200 test line feasibility.

G0-19: Need for sequential split.

G0-20: Acceptance classifications and comparison methodology.

40. Stop conditions

STOP if:

- Existing subsystem execution cannot be genuinely coordinated.
- Shared accounting can be bypassed.
- Required work can be starved by speculation.
- E1 needs unauthorized normal-mode integration.
- Accepted C3/C4/D safety contracts must be weakened.
- A frozen section requires unauthorized changes.
- WS14 cannot be independently verified.
- Camera movement is used as physical readiness evidence.
- A protected body can be removed.
- A stale request can commit.
- Required tests fail.
- The line ceiling cannot be respected.
- A binding G0 condition remains unresolved.

Report the blocker rather than expanding scope.

41. Completion definition

T-018E1 is Done only after:

- Final specification approved.
- Implementation completed.
- Required WS14 scenarios complete with zero necessary-resource misses.
- All required regression and negative-control evidence accepted.
- Codex and Claude-review approve the same SHA.
- Required CI passes.
- Martin authorizes merge.
- Claude-review publishes the release.
- Martin explicitly accepts the task.

Completion does not authorize T-018E2, F1, F2, production-world migration or WE-04 through WE-09.

END OF SPEC — T-018E1 v1.0 DRAFT.