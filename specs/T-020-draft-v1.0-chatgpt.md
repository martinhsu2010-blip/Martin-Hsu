T-020 Master Spec v1.0 — Driving & Living World Renaissance

Project: VICE HORIZON VI
Date: 2026-12-08
Author: ChatGPT
Design BASE: 9206fe19c4c1b6eec3903b55b8a81db2396fee68
Protocol: COLLAB v3.8
Reviewer: Claude-review
Priority: P1 (proposed)
Status: DRAFT / NOT AUTHORIZED
Verification: designed / partially code-inspected; NOT headless-measured or device-measured.

1. Martin's direction

Martin selected the combination of:

A — Driving Experience
B — Living City
D — Performance Optimization

Driving style: D, GTA × Forza Horizon hybrid.

Development order: A, Driving -> Living City -> Deep Performance Optimization.

Core gameplay expansion, economy expansion, mission expansion and progression-system expansion are excluded.

These selections authorize specification drafting and G0 review only.

2. Project state and dependencies

Preserve D-121 WE-03 acceptance and all associated open evidence limitations.

Preserve D-140 and D-150 negative closures.

Preserve D-163, D-167 and D-170 acceptance of C1a, C1b and C1c respectively.

C1d is paused by Martin's direction and not authorized.

C2 is blocked and is not included in T-020.

C1c's 54 planning seeds are not admitted assets.

All unresolved asset rights remain unresolved.

T-020 must not depend on C1d, C2, B2/B3, production migration or new asset admission.

No existing asset rights status is upgraded by T-020.

The proposed series identifier T-020 must be checked for availability before registration.

3. Goals

Improve player-facing driving quality, city behaviour and real-world runtime performance.

Driving philosophy:

- GTA-style accessible controls and freedom.
- Forza Horizon-inspired weight transfer, grip, suspension response and vehicle differentiation.
- Mobile usability takes priority over simulation complexity.
- Preserve accessible gameplay and existing game systems.

Proposed planning allocation:

- Driving: 40%.
- Living City: 35%.
- Performance: 25%.

These percentages are planning estimates, not approved resource budgets or implementation quotas.

4. Non-goals and hard limits

No map expansion, road reconstruction, terrain redesign or building migration.

No new external assets, asset binaries, textures, vehicle models, asset replacement or removal.

No license clearance, CREDITS.txt edits or commercial redistribution authorization.

No economy, mission, reward or player-progression redesign.

No new network dependency, physics engine, renderer or save schema.

Preserve existing vh_save compatibility.

Preserve offline PWA, existing quality presets and single-renderer architecture.

Preserve WE-03 frozen sections and existing live LEGACY ownership.

migration_ready_object_ids remains [].

No increase to existing population, rendering, collision or streaming budgets without a separate approved decision.

No automatic quality reduction to manufacture performance improvements.

No previous scratch-only exception, measurement waiver, line-cap exception or instrumentation permission is inherited.

5. Existing system boundaries

The Design BASE contains:

- RealisticRaycastVehicle and CANNON.RaycastVehicle.
- updateCameraAndLights().
- Existing touch controls and HUD.
- TRAFFIC and traffic diagnostics.
- updateTrafficPhysics().
- recycleTraffic().
- updateTrafficLights().
- spawnNPCPedestrians().
- QUALITY_CONFIG presets.
- Existing __VH diagnostics.

Relevant accepted predecessors include T-003B/C, T-004B, T-005A/B and T-018.

These symbols establish potential inspection boundaries only. Their complete call graphs, consumers, frozen-section intersections and actual behaviour must be independently verified before child-task registration.

Do not assume every proposed feature is currently missing.

6. Sequential roadmap

T-020 is a planning umbrella, not an implementation PR.

Each child task requires a complete independent spec, G0, registration, pre-start checks, explicit Martin authorization and acceptance.

T-020A — Driving Physics and Handling

Risk: HIGH.
Volume: SMALL per independently scoped child task.
Proposed implementer: Codex.
Routing reason: judgment-heavy vehicle physics and player control.

A1: Input response and speed-sensitive steering.
A2: Suspension, grip, braking and stability.
A3: Existing vehicle handling differentiation and balance.

Requirements:

- Preserve cannon-es and existing vehicle architecture.
- Improve low-speed controllability.
- Progressively reduce steering sensitivity at high speed.
- Make acceleration and braking predictable.
- Improve suspension settling and vehicle stability.
- Preserve existing car selection, entry/exit, nitro, reset and mission behaviour.
- Do not change vehicle models or asset eligibility.

Exact tuning parameters are reserved for individual specs after measured baseline inspection.

T-020B — Immersive Driving Camera and Controls

Risk: HIGH.
Volume: SMALL per child task.
Proposed implementer: Codex.
Routing reason: camera, vehicle and input interactions require narrow judgment-heavy changes.

Preserve T-003B/C acceptance.

Potential separate child tasks:

- Chase camera follow, FOV and obstruction recovery.
- Touch input response, release handling and mobile driving ergonomics.

Preserve Near/Far, hood and bird's-eye modes where currently supported.

Preserve manual camera controls and existing HUD layout unless a separately approved child spec identifies a specific change.

Prevent camera clipping, excessive oscillation and input remaining active after cancellation or mode changes.

T-020C — Traffic Intelligence 3.0

Risk: HIGH.
Volume: SMALL per independently scoped child.
Proposed implementer: Claude-impl.
Routing reason: traffic behaviour and existing lifecycle integration require architectural judgment.

Cross-model reviewer must be selected by Martin under COLLAB v3.8.

C1: Lane following and turning.
C2: Following distance, speed regulation and stopping.
C3: Traffic signals, intersections and congestion recovery.
C4: Lane changing, recycling and abnormal-state recovery.

Preserve legal traffic-surface and spawn constraints.

Initially preserve existing traffic population limits.

Preserve ordinary traffic asset policy and existing police, mission and player interaction behaviour.

No global road-network reconstruction.

T-020D — Living City Behaviour

Risk: HIGH.
Volume: SMALL per child task.
Proposed implementer: Gemini Stage 3, conditional.
Routing reason: potentially bounded and mechanically testable NPC behaviour changes once contracts are frozen.

Full COLLAB section 4.3 pre-start gate applies. If G0 identifies judgment-heavy core AI work, route that task to Codex instead.

Potential scope:

- Existing pedestrian movement.
- Basic avoidance.
- Contextual activity variation.
- Distance-based NPC update scheduling.

No new assets, population increase or canonical district assignment.

Preserve player interactions, collision correctness and gameplay dependencies.

T-020E — CPU and Physics Optimization

Risk: HIGH.
Volume: SMALL per child task.
Proposed implementer: Codex.
Routing reason: performance-critical runtime paths.

Start from measured bottlenecks, not assumed root causes.

Potential scope:

- Physics stepping.
- Vehicle and pedestrian updates.
- Traffic queries and broadphase-related workload.
- Redundant allocations and repeated calculations.

No reduction in correctness, active collision coverage or gameplay fidelity.

T-020F — GPU and Rendering Optimization

Risk: HIGH.
Volume: SMALL per child task.
Proposed implementer: Codex.
Routing reason: renderer, resource lifecycle and performance-critical code.

Potential scope:

- Draw calls.
- Geometry and material reuse.
- Shadow cost.
- Resource lifecycle.
- GPU frame time.
- Memory growth.

Preserve existing visual fidelity and quality preset semantics.

No production migration, WE-03 ownership takeover or unapproved frozen-section edit.

T-020G — Integration and Acceptance

Risk: LOW only while verification-only.
Volume: LARGE.
Proposed executor: Gemini Stage 3.
Independent reviewer: Claude-review.
Device acceptance: Martin.

No runtime modification under this node.

Any discovered implementation defect requires a separately scoped corrective task.

7. Baseline and evidence requirements

Do not begin tuning without establishing the actual baseline.

Each child spec must freeze:

- Exact BASE and target revision.
- Applicable vehicle types.
- Effective quality presets.
- Routes, camera poses, weather/time settings and test conditions.
- Existing asset path/hash ledger.
- Relevant source boundaries.
- Reproducible tests and independent expected results.
- Line accounting, permitted files and hard caps.
- Performance metrics and exact acceptance methods.

Reuse existing diagnostics where sufficient.

No mandatory repetition of the entire WE-01/02/03/04 audit series.

Reuse historical evidence only within its original scope.

Headless evidence is not device evidence.

Missing measurements must remain NOT_RUN or INCONCLUSIVE.

8. Common acceptance proposal

All numerical thresholds below are proposed, subject to G0 feasibility review and child-spec approval.

Device performance:

- Target average >=30 FPS on applicable S26 Ultra and Tab S11 scenarios.
- If BASE fails the target, disclose and define a separate baseline-relative acceptance method before execution.
- Freeze applicable presets, refresh rate, cap and scenario.
- Report mean FPS, low-frame metrics and frame-time distribution.

Independent paired performance:

- At least five matched physics measurements per required configuration.
- Include PHONE_LOW and DESKTOP_HIGH where required by COLLAB.
- Add actual device-relevant presets, including PHONE_MED and TABLET_MED as applicable.
- Proposed median physics step ratio <=1.10 against exact BASE.
- Draw calls must not increase in equivalent fixed scenes unless separately approved.
- Record actual geometry, texture and triangle counts where applicable.
- No performance claim based only on reducing quality or population.

Correctness:

- Zero unhandled runtime errors.
- Zero P1 regressions.
- Zero new unapproved asset files.
- Zero new runtime network dependencies.
- Preserve save compatibility and offline operation.
- Preserve existing required regression suites.

Long-session verification:

- Proposed 30-minute gameplay session in T-020G.
- Record FPS, errors, memory trend, vehicle/NPC lifecycle and save/reload behaviour.
- No monotonic resource leak or unexplained failure; exact resource tolerance must be frozen in the relevant child spec.

Any environment failure or incomplete measurement is INCONCLUSIVE, not PASS.

9. Task-specific verification requirements

A: steering response, acceleration/braking repeatability, suspension settling, vehicle stability and control release.

B: camera obstruction, teleport/reset behaviour, near/far transitions, input cancellation, touch and HUD regression.

C: legal lane/surface use, traffic signal compliance, following, intersections, recovery, population and collision invariants.

D: pedestrian lifecycle, movement bounds, avoidance, activity distribution and update cost.

E: paired CPU/physics benchmarks, workload equivalence and correctness.

F: fixed-scene rendering comparisons, resource lifecycle, visual parity and GPU-related metrics.

G: all accepted child-task regressions, long-session gameplay, save/reload, offline PWA and real-device acceptance.

Child specs must define quantitative thresholds before execution. This umbrella alone is not sufficient implementation authority.

10. Size and delivery rules

One child task, one implementer, one shared code PR lock.

Suggested starting runtime change allowance: 300–600 added or modified lines per child task, subject to G0.

Large or multi-boundary work must be split further.

Freeze exact line-count methodology before release.

Do not hide source in inline programs, shell commands or generated scripts.

Preserve failed attempts and disclose actual line counts.

No reserve draw or cap expansion without the required written decision before overrun.

Implementers must not modify collaboration records, approved specs, CI wiring or sw.js.

Claude-review owns registration, independent review and any later authorized release.

11. Required regression checks

Run current AGENTS.md mandatory checks, including syntax, i18n, HUD, camera, traffic, collision, suburb and urban checks as applicable.

Preserve and run the relevant WE-03 frozen-section integrity checks.

Claude-review must freeze the exact command inventory and required independent browser/physics measurements per child task.

Existing mandatory checks cannot be silently excluded.

Do not claim PASS for checks not run.

12. Approval and release gates

Master G0 reviews direction, scope and architecture only.

Martin's subsequent explicit Master approval authorizes registration of the umbrella, not implementation of child tasks.

After Master approval, ChatGPT prepares T-020A1 Spec v1.0 first.

A1 requires its own G0, Martin approval, registration, pre-start freeze and explicit implementation authorization.

No subsequent child task may begin before its prerequisite acceptance and individual authorization.

All asset governance blockers and existing WE-04 downstream gates remain unchanged.

---

HANDOFF ChatGPT -> Claude

Task: T-020 Master Spec v1.0 — Driving & Living World Renaissance (G0)
Base commit: 9206fe19c4c1b6eec3903b55b8a81db2396fee68
Read: COLLAB.md v3.8, AGENTS.md, TASKS.md, DECISIONS.md, HANDOFF.md, T-003A/T-004A approved specs, D-121, D-140, D-150, D-163, D-167, D-170.

Context:
Martin selected A+B+D, excluding core gameplay and economy expansion.
Driving style D: GTA × Forza Horizon hybrid.
Development order A: Driving -> Living City -> Deep Performance Optimization.

Deliverable:
Review the complete Master Spec above.

G0 review requests:

1. Confirm that T-020 and its proposed child task IDs are available and have no conflict with existing approved roadmap nodes.

2. Confirm T-020 can be pursued without C1d/C2, B2/B3, production migration or new asset admission.

3. Identify any feature proposals already implemented, any actual source-boundary conflicts and any intersection with WE-03 frozen sections.

4. Review task order, scope partitioning, risk classifications and implementer routing.

5. Assess the proposed performance thresholds and measurement feasibility without inheriting prior waivers.

6. Review whether the proposed A1/A2/A3 split is practical for the existing RealisticRaycastVehicle architecture.

7. Identify the minimum measured baseline and source inspection required for a complete T-020A1 Spec v1.0, avoiding an unnecessary large audit series.

8. Confirm the proposed asset isolation, save compatibility, PWA and regression requirements.

9. Return APPROVE, APPROVE WITH CONDITIONS or CHANGES REQUESTED, with numbered findings and the exact Master changes required.

10. Identify decisions requiring Martin's explicit approval.

SPEC: Complete T-020 Master Spec v1.0 text above.

Register only after Martin explicitly approves the reviewed complete Master Spec.

No implementation authority is granted.

C1d/C2 remain excluded. No runtime, asset, CREDITS.txt, sw.js, CACHE, deployment, migration scope or budget change is authorized.