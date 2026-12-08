T-020 Master Spec v1.1 — Driving & Living World Renaissance

Project: VICE HORIZON VI
Date: 2026-12-08
Author: ChatGPT
Reviewer: Claude-review
Design BASE: 9206fe19c4c1b6eec3903b55b8a81db2396fee68
Protocol: COLLAB v3.8
Gemini qualification: Stage 3
Priority: P1
Status: REVISED DRAFT — G0 RE-REVIEW PENDING
Verification: designed / source-inspected; NOT headless-measured or device-measured.

This document replaces the unregistered Master Spec v1.0 for G0 review and incorporates M1–M8 from Claude-review's 2026-12-08 review.

It does not grant implementation authority.

1. Martin-confirmed decisions

Original direction:

- A: Driving Experience.
- B: Living City.
- D: Performance Optimization.
- Exclude core gameplay, economy, mission and progression expansion.
- Driving style D: GTA × Forza Horizon hybrid.
- Development order A: Driving -> Living City -> Deep Performance Optimization.

Additional confirmed decisions:

M-D1: Martin approves T-020 superseding D-151 development priority for runtime work. All asset governance restrictions remain unchanged.

M-D2: Martin selects Claude-impl as the T-020C implementer and Gemini as the cross-model reviewer under COLLAB v3.8. Claude-review remains the independent reviewer and integrator.

M-D3: Register the umbrella only after v1.1 confirmation review and Martin's explicit approval. T-020A1 is the first child task.

M-D4: Martin captures the device baseline on Galaxy S26 Ultra and Galaxy Tab S11 before A1 implementation.

M-D5: Driving acceptance requires objective scripted tests and Martin's subjective real-device acceptance.

M-D6: All Driving Renaissance tasks must be accepted before Living City implementation begins.

These decisions are supplied by Martin but are not yet registered in DECISIONS.md. Claude-review assigns the actual decision IDs during the authorized registration process.

2. Project status and dependency isolation

Preserve D-121 WE-03 acceptance, including all unresolved evidence limitations:

- F2-C NOT_RUN.
- Combined streaming benefit PENDING_EVIDENCE.
- No budget promotion.
- No production migration authorization.

Preserve D-140 and D-150 negative closures.

Preserve D-163, D-167 and D-170 acceptance of C1a, C1b and C1c.

C1d remains paused and unauthorized.

C2 remains blocked and excluded.

C1c's 54 planning seeds are not admitted assets.

T-020 does not depend on:

- C1d.
- C2/C3.
- B2/B3.
- Production migration.
- Canonical world layout.
- New asset admission.

D-151 is superseded only with respect to runtime development priority, subject to formal registration.

No other D-151 dependency, asset or authorization restriction is superseded.

All unresolved asset rights remain unresolved.

T-020 does not upgrade asset rights or constitute a license clearance decision.

3. Goals and design philosophy

Improve existing player-facing driving quality, city behaviour and actual runtime performance.

Driving philosophy:

- GTA-style accessible controls and freedom.
- Forza Horizon-inspired vehicle weight, grip, suspension response and handling differentiation.
- Mobile usability takes priority over simulation complexity.
- Preserve existing gameplay and accessibility.

Planning allocation:

- Driving: 40%.
- Living City: 35%.
- Performance: 25%.

These are indicative planning weights, not implementation quotas or approved performance budgets.

Performance regression checks apply from the first runtime child task.

Deep performance optimization follows the Driving and Living City phases.

4. Non-goals and hard limits

No map expansion, road reconstruction, terrain redesign or building migration.

No new external assets, asset binaries, textures, vehicle models, asset replacement or removal.

No expanded use of unresolved assets as a means of bypassing asset admission.

No license clearance, CREDITS.txt edits or commercial redistribution authorization.

No economy, mission, reward or progression-system redesign.

No new network dependency, physics engine, renderer or save schema.

No new vh_save keys.

Preserve existing vh_save compatibility.

Preserve offline PWA, existing quality presets and single-renderer architecture.

Preserve WE-03 frozen sections and all existing live LEGACY ownership.

migration_ready_object_ids remains [].

No increase to existing population, rendering, collision or streaming budgets without a separate approved decision.

No automatic quality reduction, population reduction or collision-coverage reduction to manufacture performance improvement.

Implementers never edit sw.js, CACHE, collaboration records, registered specs or CI wiring.

Only Claude-review performs separately authorized CACHE updates and release operations.

Each actual production runtime release must receive its appropriate new CACHE version through Claude-review's release process.

No previous scratch-only exception, measurement waiver, instrumentation authority or line-cap exception is inherited.

5. Source-confirmed baseline and gap policy

The following findings originate from Claude-review's read-only G0 source inspection at the exact Design BASE.

These are existing source behaviours, not measured quality verdicts.

5.1 Player vehicle handling

RealisticRaycastVehicle and CANNON.RaycastVehicle are already in use.

Existing steering includes:

- steerSmooth rates 4/6/20.
- Speed-sensitive factor max(0.42, 1 - abs(v)/78).

Therefore, speed-sensitive steering and smoothing are already implemented.

A1 must address measured handling gaps only.

Do not replace the existing response curve merely because a different curve has been proposed.

5.2 Traffic

Existing route AI includes:

- Look-ahead steering.
- Curvature-dependent speed.
- Stopping for vehicles or an on-foot player ahead through trafficBlocks.
- Stuck recovery after approximately five seconds.

T-020C1/C2 must improve demonstrated gaps in these existing behaviours.

Traffic signals currently change visual lamp colours, but route AI does not consume CITY.lightPhase.

Actual traffic signal compliance is a new behaviour and requires a separately bounded high-risk task.

5.3 Camera

Four camera modes already exist:

- Near.
- Far.
- Hood.
- Bird's-eye.

CAMERA_CONFIG and updateCameraAndLights() already include T-003B/C tuning.

T-020B must preserve these accepted modes and address demonstrated deficiencies rather than duplicate existing functionality.

5.4 NPC

Existing NPC animation already has distance-based skipping using QUALITY_CONFIG.npcDrawDist.

T-020D must distinguish animation skipping from other NPC movement, decision and lifecycle costs.

Do not describe all distance-based NPC optimization as missing.

5.5 Source boundaries

Relevant vehicle, traffic, pedestrian and camera code is outside the WE-03 frozen sections according to G0 source inspection.

Approximate BASE ranges:

- Vehicle/traffic/NPC/camera: lines 7273–10470.
- WE-03 frozen blocks: approximately lines 12433–15630.

These ranges are inspection references only, not edit permissions.

E/F may intersect the render loop, FPS diagnostics or resource lifecycle.

Each child spec must identify exact source symbols, applicable ranges, dependencies and frozen-section boundaries at its own BASE.

Pinned frozen-section integrity checks remain mandatory.

5.6 Gap-based implementation rule

Every child spec must list:

- Existing behaviour.
- Measured or reproducibly demonstrated gap.
- Proposed change.
- Expected measurable improvement.
- Protected baseline invariants.

If no relevant gap is demonstrated, do not implement that feature solely to satisfy the roadmap.

A NO_CHANGE recommendation is valid and must be reviewed and disposed of by Martin.

6. Shared vehicle class isolation

RealisticRaycastVehicle is shared by player vehicles, ordinary AI traffic and police.

The DRIFT mission also consumes steering-related state.

A1/A2/A3 must explicitly classify all affected parameters and consumers as:

- Player-only.
- Shared vehicle-class parameters.
- AI-specific.
- Police-specific.
- Mission-dependent.

A2/A3 must separate player handling tuning from shared parameters.

Player-only tuning must not silently alter traffic or police handling.

Any intentional change to shared parameters requires explicit child-spec scope, independent verification and Martin approval.

Mandatory regressions include:

- Ordinary traffic behaviour.
- Police behaviour.
- Player-car controls.
- DRIFT scoring and mission state.
- Other affected missions.
- Vehicle enter/exit, reset and nitro.

Do not change police or mission design as a side effect of player handling improvements.

7. Sequential roadmap

T-020 is a planning umbrella, not a code PR.

Each child requires its own complete spec, G0, registration, pre-start checks, exact-BASE handoff, explicit authorization and acceptance.

Phase I — Driving Renaissance

T-020A — Driving Physics and Handling

Risk: HIGH.
Volume: SMALL per independently scoped child.
Implementer: Codex.
Routing reason: judgment-heavy vehicle physics and player control.

A1: Input response and speed-sensitive steering.

- Inspect existing steering smoothing and speed factor.
- Establish measured handling gaps.
- Improve response only where evidence supports a change.
- Preserve player control release and existing state consumers.

A2: Suspension, grip, braking and stability.

- Assess existing suspension, traction and braking behaviour.
- Improve settling, predictability and vehicle stability.
- Apply the shared vehicle-class isolation rule.
- Split further if multiple system boundaries are involved.

A3: Existing vehicle handling differentiation.

- Establish reproducible handling profiles for existing eligible test archetypes without changing asset usage or rights.
- Tune only approved player handling parameters.
- Preserve existing vehicle selection, gameplay and mission compatibility.

No vehicle model changes.

No replacement of cannon-es.

Exact tuning parameters and quantitative behaviour targets are reserved for child specs after measured baseline inspection.

T-020B — Immersive Driving Camera and Controls

Risk: HIGH.
Volume: SMALL per independently scoped child.
Implementer: Codex.
Routing reason: camera, vehicle and input interactions require narrow judgment-heavy changes.

Potential child separation:

- B1: Chase camera follow, dynamic FOV and obstruction recovery.
- B2: Touch input response, release handling and mobile ergonomics.

Preserve T-003B/C accepted behaviour.

Preserve existing camera modes, manual rotation and HUD layout unless a demonstrated gap requires a narrowly approved change.

Prevent camera clipping, excessive oscillation and input remaining active after cancellation or mode changes.

Phase I acceptance gate

All T-020A and T-020B child tasks must receive accepted closure before Living City implementation begins.

Acceptance requires:

- Objective scripted behaviour checks.
- Independent performance and regression checks.
- Martin's actual device driving/camera feel acceptance.

No subjective approval substitutes for a failed objective test.

No objective PASS substitutes for Martin's driving feel acceptance.

A child with no demonstrated improvement opportunity may close as NO_CHANGE only through explicit Martin disposition.

Phase II — Living City 3.0

T-020C — Traffic Intelligence 3.0

Risk: HIGH.
Volume: SMALL per independently scoped child.
Implementer: Claude (Claude-impl), explicitly selected by Martin.
Cross-model reviewer: Gemini, explicitly selected by Martin.
Independent reviewer/integrator: fresh Claude-review.

Routing reason:
Traffic behaviour spans existing route following, legal surface selection, activation/recycling and physics lifecycle. Claude-impl is selected for integration across these bounded existing contracts, with mandatory independent cross-model review.

C1: Existing lane following and turning gaps.

C2: Existing following-distance, speed regulation and stopping gaps.

C3: Traffic signal compliance and intersection behaviour.

- This is new AI behaviour.
- Freeze signal-to-route mapping, intersection conflict rules and recovery requirements.
- Preserve legal traffic-surface rules.
- Prevent indefinite queues, deadlocks and uncontrolled population changes.
- Split signal compliance and intersection recovery into separate children where necessary.

C4: Lane-changing, recycling and abnormal-state recovery gaps.

Initially preserve existing traffic population limits.

Preserve ordinary traffic asset policy.

Preserve police, mission and player interaction behaviour.

No global road-network reconstruction.

All Claude-impl child tasks require:

- A separate Claude-impl conversation.
- A fresh independent Claude-review conversation.
- Gemini read-only cross-model review.
- Approval by both reviewers.
- Green required CI.
- Martin's explicit merge authorization.

Gemini's reviewer role does not change its implementation qualification.

T-020D — Living City Behaviour

Risk: HIGH.
Volume: SMALL per independently scoped child.
Proposed implementer: Gemini Stage 3, conditional on child-task approval.

Routing reason:
Bounded NPC behaviour and scheduling changes may be mechanically testable once their source contracts and deterministic tests are frozen.

Full COLLAB section 4.3 requirements apply.

If G0 identifies judgment-heavy core AI architecture rather than bounded testable changes, propose routing that child to Codex for Martin's separate decision.

Potential scope:

- Existing pedestrian movement gaps.
- Basic avoidance.
- Contextual activity variation.
- Remaining distance-based update-cost gaps beyond existing animation skipping.

No new assets, population increase or canonical district reassignment.

Preserve player interaction, collision correctness and gameplay dependencies.

Phase III — Performance 2.0

T-020E — CPU and Physics Optimization

Risk: HIGH.
Volume: SMALL per independently scoped child.
Proposed implementer: Codex.
Routing reason: performance-critical runtime code.

Start from measured bottlenecks.

Potential scope:

- Physics step cost.
- Vehicle and pedestrian update cost.
- Traffic queries.
- Broadphase-related workload.
- Redundant allocation and calculation.

Do not change simulation correctness, collision coverage or gameplay fidelity to improve benchmark results.

Split distinct bottlenecks into independently verifiable child tasks.

T-020F — GPU and Rendering Optimization

Risk: HIGH.
Volume: SMALL per independently scoped child.
Proposed implementer: Codex.
Routing reason: renderer and resource lifecycle correctness.

Potential scope:

- Draw calls.
- Geometry/material reuse.
- Shadow cost.
- GPU frame time.
- Resource lifecycle and memory growth.

Preserve existing visual fidelity and quality preset semantics.

No production migration or WE-03 ownership takeover.

Any proposed edit to a frozen section requires stopping and obtaining separate authorization before proceeding.

Split separate rendering/resource boundaries into separate child tasks.

Phase IV — Integration and Acceptance

T-020G — Integration and Device Acceptance

Risk: LOW only while verification-only.
Volume: LARGE.
Proposed test executor: Gemini Stage 3.
Independent reviewer: Claude-review.
Device acceptance: Martin.

No runtime modification under this node.

Any discovered implementation defect requires a separately scoped corrective task.

G verifies the complete accepted T-020 series, including real-device gameplay and long-session stability.

8. Minimum T-020A1 baseline

Do not establish another broad audit series.

The minimum baseline required to finalize A1 scope consists of:

Source baseline

- Exact BASE commit.
- Relevant player handling code path.
- Steering, throttle, brake, reset and nitro consumers.
- DRIFT mission dependency.
- Player-only, shared, AI and police parameter classification.
- Applicable existing car archetypes.
- Exact source and frozen-section boundaries.

Scripted behaviour baseline

Use reproducible virtual-game tests:

- Straight-line response.
- Slalom response.
- Braking response.

At fixed approved speeds and conditions, record:

- Actual steering angle.
- Yaw rate.
- Input response and release.
- Stopping distance where applicable.
- Relevant archetype/configuration identity.
- Repeatability and observed anomalies.

Freeze the valid scenarios, test speeds, sampling method, run count and target thresholds before A1 implementation.

The baseline is intended to establish actual gaps, not prove that the existing handling is defective.

Device baseline

Martin must capture both device baselines before A1 implementation:

- Galaxy S26 Ultra.
- Galaxy Tab S11.

Use ?fps=1 and the existing diagnostics.

Freeze:

- Runtime version and CACHE.
- Device and effective quality preset.
- Refresh rate and FPS cap.
- Route and test scenario.
- Vehicle archetype.
- Time of day and weather if relevant.
- Warm-up and measurement duration.
- Average FPS and available low-frame metrics.

A1 drafting and G0 may proceed while the device baseline is pending, but no A1 implementation release may occur before both required baselines are accepted.

Existing regression baseline

Run current AGENTS checks and relevant traffic/collision/mission checks.

No full WE-01/02/03/04 re-audit is required.

The exact baseline execution method must be approved before any new instrumentation, temporary source modification or tool implementation.

9. Common acceptance requirements

Numerical thresholds are proposed Master-level targets. Each child spec must freeze exact applicable values and measurement methods before execution.

9.1 Device performance

Target average FPS: at least 30 on applicable S26 Ultra and Tab S11 scenarios.

A matching device BASE is mandatory before any device FPS acceptance.

If BASE does not meet the target, disclose the shortfall and obtain a reviewed baseline-relative acceptance rule before implementation.

Headless FPS is never real-device FPS evidence.

Report headless and device evidence separately.

9.2 Independent paired performance

At least five matched physics measurements per required configuration.

Use the same seed, scene, workload, quality preset and measurement conditions.

Minimum relevant configurations:

- PHONE_LOW.
- DESKTOP_HIGH.
- Additional PHONE_MED and TABLET_MED scenarios where applicable.

Proposed median physics-step ratio: no more than 1.10 relative to exact BASE.

Report each pair, absolute time, relative ratio and median.

Physics-step cost is not a handling-quality metric.

Draw-call comparison:

- Use actual renderer.info.render.calls.
- Freeze camera, scene, quality and renderer state.
- Report absolute baseline/head values and differences.
- Proposed non-increase in equivalent scenes.
- Exceptions require a separately reviewed and approved threshold before execution.

Report triangle, geometry and texture counts where applicable.

Do not substitute structural estimates for actual renderer measurements.

9.3 Behaviour metrics

A/B/C/D require separate scripted behaviour acceptance metrics.

A: Steering response, yaw rate, braking, suspension settling, control release and stability.

B: Camera obstruction, follow lag, oscillation, reset/teleport transitions and touch cancellation.

C: Legal surface use, following, signal compliance where applicable, queue recovery, collision and population invariants.

D: NPC movement, lifecycle, avoidance, activity distribution and update cost.

Martin's device feel acceptance is mandatory for A/B in addition to objective metrics.

Exact quantitative behaviour tolerances are frozen in the child specs.

9.4 Correctness

Zero unhandled runtime errors.

Zero P1 regressions.

Zero new unauthorized asset files.

Zero new runtime network dependencies.

Zero new vh_save keys.

Preserve save compatibility, offline PWA and required regression suites.

Missing evidence remains NOT_RUN or INCONCLUSIVE.

Do not treat an incomplete or environmentally invalid run as PASS.

9.5 Long-session verification

T-020G includes a proposed 30-minute real-device gameplay session performed by Martin.

This is not a headless session.

Freeze device scenario, diagnostic availability, sampling method and resource tolerances in the G child spec.

Record applicable:

- FPS and low-frame metrics.
- Errors.
- Resource/memory trends.
- Vehicle and NPC lifecycle.
- Save/reload behaviour.

Do not claim memory-leak absence using unavailable or insufficient device data.

Claude-review separately performs reproducible supporting resource lifecycle tests where necessary.

10. Baseline, source and evidence integrity

Every child spec must freeze:

- Exact BASE and review HEAD.
- Applicable vehicle or NPC archetypes.
- Effective quality presets.
- Scene, route, camera and environment.
- Relevant asset path/hash ledger.
- Exact permitted source ranges.
- Test commands.
- Independent expected results and necessary negative controls.
- Quantitative acceptance thresholds.
- Allowed files and line caps.
- Failure and stop conditions.

Reuse existing diagnostics where sufficient.

Historical evidence is valid only within its original scope.

No inherited test or measurement waiver.

Do not weaken a frozen predicate or expected result after observing implementation output.

Any necessary freeze correction must be versioned, reviewed and explicitly recorded before a new attempt.

11. Size, routing and delivery

One child task, one implementer, one shared code PR lock.

Suggested starting Runtime allowance:
300–600 added or modified lines per independently scoped child.

This is a planning estimate only, not a granted allowance.

Each child spec must state its own exact:

- Runtime line cap.
- Test/tool line cap.
- Permitted file list.
- Counting method.
- Checkpoint and stop conditions.

C3 and E/F are particularly likely to require further splitting.

No reserve draw, cap expansion or new scope without prior written approval.

Do not hide source in inline programs, shell commands or generated scripts.

Preserve failed attempts and report actual line counts.

Implementers never modify collaboration records, registered specs, CI wiring, sw.js or CACHE.

Claude-review owns registration, independent verification, authorized CI wiring and release.

12. Regression and release requirements

Run all current AGENTS.md mandatory checks.

Include syntax, i18n, HUD, camera, traffic, collision, suburb and urban checks.

Preserve and run applicable WE-03 frozen-section integrity tests.

Each child must identify additional required scripted behaviour, browser, mission, physics and performance checks.

Mandatory checks cannot be silently excluded.

Claude-review independently acquires BASE, reruns measurements and records actual evidence.

Executor-reported PASS is supporting evidence only.

For Gemini Stage 3 implementations, required regression tests must be connected to applicable CI by Claude-review and must actually execute successfully before acceptance.

No merge with missing or failed mandatory evidence.

No direct push to main.

Respect D-013 branch protection and per-PR verification.

Production release requires the applicable review approvals, required CI and Martin's explicit merge authorization.

CACHE updates and release are performed only by Claude-review.

13. Approval sequence

Master G0 confirmation review:

- Verify M1–M8.
- Verify M-D1–M-D6.
- Confirm no new contradiction with current repo records.

After successful confirmation review:

1. Martin explicitly approves the complete Master Spec v1.1.
2. Claude-review prepares the docs-only registration PR.
3. Claude-review records the Master and approved direction decisions.
4. Registration follows the required merge authorization.
5. ChatGPT prepares T-020A1 Spec v1.0.
6. A1 obtains its own G0 and baseline evidence.
7. Martin separately approves the complete A1 spec.
8. Claude-review registers and freezes A1.
9. A1 receives explicit implementation release.

Master approval is not A1 implementation approval.

No Living City implementation before the Driving Renaissance acceptance gate.

No C1d/C2 release or asset-governance change.

14. G0 condition traceability

M1: Sections 1–2. D-151 runtime priority supersession explicitly confirmed by Martin.

M2: Sections 5, 7–8. Existing steering, traffic, camera and NPC behaviour distinguished from demonstrated gaps.

M3: Section 6. Shared vehicle-class isolation and traffic, police and mission regressions.

M4: Sections 1 and 7. Martin explicitly selects Claude-impl and Gemini cross-model review for T-020C.

M5: Sections 8–9. Dual-device baseline prerequisite and headless/device evidence separation.

M6: Sections 7 and 9. Scripted objective behaviour metrics plus Martin's subjective device acceptance.

M7: Section 9.5. Thirty-minute Martin device session with child-spec tolerances.

M8: Sections 7 and 11. Independent caps, further splitting and no unapproved reserve or extension.

---

HANDOFF ChatGPT -> Claude-review

Task: T-020 Master Spec v1.1 — G0 confirmation review
Base commit: 9206fe19c4c1b6eec3903b55b8a81db2396fee68
Date: 2026-12-08
Read: COLLAB.md v3.8, AGENTS.md, TASKS.md, DECISIONS.md, HANDOFF.md, T-020 Master Spec v1.0, Claude G0 review M1–M8, and the complete revised Master above.

Context:
Martin selected Driving + Living City + Performance, with GTA × Forza Horizon hybrid driving and Driving-first sequencing.

Martin explicitly confirmed M-D1–M-D6:

1. T-020 supersedes D-151 runtime development priority only.
2. T-020C: Claude-impl with Gemini cross-model reviewer.
3. Register Master after confirmation review and explicit approval; A1 first.
4. Martin captures both device baselines before A1 implementation.
5. Objective tests plus Martin's subjective device acceptance.
6. Driving Renaissance acceptance before Living City implementation.

ChatGPT has incorporated all M1–M8 into the complete v1.1 revision.

Deliverable:
Perform a read-only G0 confirmation review.

Review requests:

1. Confirm M1–M8 are fully incorporated.
2. Confirm the Martin decisions are recorded accurately and no new authority is inferred.
3. Verify D-151 supersession is limited to development priority.
4. Confirm shared-class isolation, gap-based scope and exact child-task boundary requirements.
5. Confirm the proposed T-020A1 baseline is sufficient and not an unnecessary broad audit.
6. Confirm both device baselines are hard preconditions for A1 implementation, while specification drafting can proceed.
7. Confirm routing and independent reviewer requirements.
8. Check regression, frozen-section, save, CACHE and asset-isolation requirements.
9. Return APPROVE, APPROVE WITH CONDITIONS or CHANGES REQUESTED, citing any remaining discrepancy precisely.

If APPROVE:
Present the complete reviewed Master Spec v1.1 to Martin for explicit approval.

Register only after Martin explicitly approves the reviewed complete revision.

Do not register or release A1 through this handoff.

SPEC: Complete T-020 Master Spec v1.1 text above.

HARD LIMITS:

- No implementation authority.
- No runtime modification.
- No asset import, replacement or removal.
- No CREDITS.txt change.
- No sw.js or CACHE change.
- No deployment or budget promotion.
- No production migration.
- B2/B3 remain BLOCKED.
- C1d remains paused.
- C2/C3 remain excluded.
- migration_ready_object_ids=[].
- All live ownership remains LEGACY.