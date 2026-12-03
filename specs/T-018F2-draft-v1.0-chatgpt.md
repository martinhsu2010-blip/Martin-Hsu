T-018F2 Spec v1.0 — WE-03F2 Integration, Performance and Device Acceptance

0. Metadata

Project: VICE HORIZON VI

Series: WE-03 C+ Hybrid World Streaming Architecture

Task: T-018F2

Status: PROPOSED — Claude G0 review and Martin's explicit approval required.

Author: ChatGPT.

Design BASE:
34ae74bbb11745ca7bf750ab4aa1df5c522ed3e2

Current CACHE:
vh-2026-12-02-02

Predecessor: T-018F1a and T-018F1b, accepted under D-112 and D-115.

Owner: Claude-review.

Test execution assistant: Gemini Antigravity, Stage 3, selected by Martin under Option B.

Independent verifier: Claude-review.

Physical device tester and final approver: Martin.

Risk: LOW, read-only verification.

Volume: LARGE.

Runtime modification allowance: 0 lines.

Permanent test-code modification allowance: 0 lines.

Routing reason: Gemini performs large-volume, reproducible test execution and evidence collection. Claude independently verifies performance, correctness, methodology, CI and final conclusions. Gemini's measurements cannot substitute for Claude's independent evidence.

This is a verification task, not a game implementation task.

No game-code PR is authorized.

1. Source of truth and required reading

Repository:
https://github.com/martinhsu2010-blip/Martin-Hsu

Read:

- COLLAB.md.
- AGENTS.md.
- TASKS.md.
- DECISIONS.md.
- HANDOFF.md.
- LOG.md.
- specs/TEMPLATE.md.
- specs/WE-03-series-spec-v1.0.md.
- specs/WE-03-draft-v1.0-chatgpt.md.
- specs/WE-03-g0-review-v1.0.md.
- specs/WE-03-budget-governance-v1.0.md.
- specs/we03/a1_findings.md.
- specs/we01-final/WE-01_B8_runtime_baseline_appendix.md.
- Accepted T-018A1 through T-018F1b specifications and binding addenda.
- specs/T-018F1-spec-v1.1.md.
- specs/T-018F1-g0-review-v1.1.md.
- specs/T-018F1a-review-pr216-v1.0.md.
- specs/T-018F1b-prestart-audit-v1.0.md.
- specs/T-018F1b-review-pr220-v1.0.md.
- tools/test/we03_f1_cases.json.

Relevant decisions:

D-013, D-026, D-029, D-057, D-064, D-065, D-068, D-070, D-071, D-081, D-087, D-101 and D-102 through D-115.

Binding accepted decisions and addenda take precedence over draft numerical proposals.

Any unresolved contradiction must be returned to G0 review.

2. Accepted starting evidence

F1a:

- PR #216.
- Merged as 598acbc.
- Accepted under D-112.

F1b:

- PR #220.
- Approved head e6de3697d8a76af8651755da55553f3f71efe189.
- Merged as 78071c7.
- Documentation PR #221.
- Accepted under D-115.

Accepted F1 full-profile evidence:

Item| Result
Cases| 122/122 PASS
F1 gates| 30/30 PASS
Negative controls| 30/30 valid RED
Evaluated assertions| 79
Validator self-controls| 3 RED
Unauthorized runtime modifications| 0
Offline cache entries| 103
Unauthorized cache entries| 0
Offline initialization| READY

These are accepted Node and headless-browser results.

They are not physical-device performance evidence.

BR08 uses fixed LOD1 under binding F1b pre-start addendum C2, superseding the frozen manifest's LOD0 entry.

Do not modify the F1 manifest to resolve this documented supersession.

3. Objectives

F2 must:

1. Complete WS23 independent performance verification.
2. Complete WS24 physical-device acceptance.
3. Complete WS27 CI verification.
4. Complete WS28 existing regression verification.
5. Consolidate evidence for all WS01–WS28.
6. Measure the practical benefit of C+ streaming.
7. Confirm production-mode isolation.
8. Establish an evidence-based performance-budget proposal under D-068.
9. Produce a final WE-03 acceptance report.
10. Preserve WE-01 and WE-02 conclusions.

The purpose is to establish whether the accepted streaming architecture is suitable for subsequent development.

F2 does not establish production-world construction capacity.

4. Non-goals

F2 does not authorize:

- Production-world streaming migration.
- New buildings, roads or terrain.
- New world districts.
- New asset generation.
- HLOD runtime.
- New collision or physics logic.
- New LOD policy.
- New scheduler logic.
- New destination logic.
- New runtime diagnostics.
- Save-schema changes.
- Changes to existing tests to make them pass.
- New dependencies.
- CACHE changes.
- WE-04 through WE-09.

If a defect is discovered, record it and return to Martin for a separately approved correction task.

F2 must not silently repair runtime.

5. Work phases and ownership

F2 consists of three sequential verification phases.

These are verification phases within one task, not three implementation PRs.

Phase| Owner| Deliverable
F2-A| Gemini| Reproducible bulk-test evidence
F2-B| Claude-review| Independent verification and measurement
F2-C| Martin, coordinated by Claude| Physical-device evidence and final acceptance

F2-A may not begin before specification approval and pre-start authorization.

F2-B must independently obtain the required evidence rather than merely accepting Gemini's conclusions.

F2-C uses the same verified candidate runtime and approved device procedure.

Claude may prepare device instructions in advance, but final device acceptance must reference the verified candidate.

No phase may modify production runtime.

No phase may authorize the next development series.

6. File and environment boundaries

Gemini's tracked-file modification allowance: zero.

Gemini may:

- Read the repository.
- Execute existing accepted tests.
- Use isolated local servers.
- Create temporary measurement drivers.
- Generate raw logs and JSON reports outside the tracked repository.
- Collect reproducible evidence.

Temporary drivers must be supplied to Claude for inspection and reproducibility.

Temporary instrumentation must not alter the behaviour being measured.

Gemini may not:

- Edit index.html.
- Edit sw.js.
- Edit existing test files.
- Edit fixture manifests.
- Edit specifications.
- Edit collaboration documents.
- Edit CI.
- Edit assets.
- Commit temporary instrumentation.
- Push to main.
- Merge any PR.

Claude may prepare separately authorized documentation-only PRs containing reports, decisions and task records.

If a permanent measurement tool or CI change becomes necessary, STOP and obtain explicit authorization for its exact scope before proceeding.

7. Candidate and baseline identity

Record three distinct comparison concepts.

7.1 Candidate HEAD

The latest accepted main commit used for F2.

Claude must record its complete SHA before testing.

The design BASE in §0 is not automatically the execution HEAD.

7.2 Historical normal-mode BASE

A valid pre-streaming baseline for evaluating normal-mode overhead.

Claude must audit the accepted A1/A2 and WE-01 B8 baselines.

The selected baseline must be justified with:

- Complete SHA.
- Runtime fingerprints.
- CACHE.
- Diagnostics compatibility.
- Relevant intervening changes.
- Identical measurement definitions.

Do not compare an unrelated historical game build without accounting for intervening changes.

If a historical comparison cannot isolate streaming overhead, report the limitation and request an approved alternative.

7.3 Same-build controls

Use the candidate runtime with test streaming disabled for normal-mode reference measurements.

Use an equivalent all-resident test configuration for Control A benefit measurements.

Use the candidate C+ configuration for active streaming measurements.

These comparisons answer different questions.

Do not substitute same-build normal mode for historical regression evidence.

Do not substitute a historical build for a matched Control A benefit comparison.

8. Reproducibility contract

Every measurement record must include:

- Run ID.
- Operator.
- BASE and HEAD SHA.
- Runtime SHA-256.
- CACHE.
- Test command.
- URL parameters.
- Fixture fingerprint.
- Population.
- Preset.
- LOD mode.
- Seed where supported.
- Browser and version.
- Renderer backend.
- Operating system.
- Hardware information.
- Viewport.
- Device pixel ratio.
- resScale.
- fpsCap.
- Observed timeOfDay.
- Initial player and camera state.
- Warm-up duration.
- Measurement duration.
- Sample count.
- Raw evidence location.
- Result classification.

Use Playwright 1.55.0 for existing browser test compatibility.

Preserve accepted deterministic seeds.

Do not claim that the production runtime has a seed interface unless the accepted interface audit confirms it.

Record environmental variability that cannot be controlled.

9. Performance-budget governance

D-068 governs all performance-budget classifications.

9.1 HARD_GATE

Preserve accepted mandatory correctness and structural requirements:

- Collision safety.
- No blank normal LOD replacement.
- No unauthorized runtime or world changes.
- No unauthorized persistence.
- Save compatibility.
- Offline compatibility.
- No duplicate ownership.
- No invalid resource disposal.
- No persistent resource leak.
- B4 device average FPS >= 0.97 × fpsCap.

All required CI and regression gates must pass.

9.2 SOFT_TARGET

Report the existing provisional targets:

- Frame time P95 <= 40 ms.
- Frame time P99 <= 66.7 ms.
- Minimum one-second FPS reference: 24 at the intended 30 FPS configuration.
- Frames exceeding 100 ms reference: <= 0.5%.
- Diagnostic sampling cost.
- Added rendered-triangle P95.

Missed soft targets require cause analysis and improvement advice.

Do not automatically convert these into hard gates.

9.3 PENDING_EVIDENCE

Collect evidence for:

- Draw-call budgets.
- Geometry and texture residency.
- Streaming CPU cost.
- Physics-time share.
- Resource capacity.
- Active collision radius.
- LOD distances.
- Streaming benefit thresholds.

No numerical promotion is authorized by this specification alone.

Only Martin may approve a budget value or classification change under D-068, supported by MEASURED_DEVICE evidence.

Headless measurements cannot independently promote a budget class.

10. F2-A — Gemini bulk-test execution

Gemini must execute the accepted regression suites and prepare the measurement evidence package.

Required work:

1. Verify candidate identity.
2. Execute accepted WE-03 Node tests.
3. Execute accepted browser tests.
4. Execute the F1 full-profile validation.
5. Collect the normal-mode render matrix.
6. Collect paired physics measurements.
7. Execute the five F2 scenario manifests.
8. Collect Control A and C+ comparison evidence where feasible.
9. Collect 120-building stress evidence.
10. Produce reproducible raw logs and machine-readable reports.

Gemini must distinguish:

- Tests executed successfully.
- Tests that failed.
- Tests not executed.
- Measurements that are inconclusive.
- Interfaces or metrics that are unavailable.

Gemini must not issue a final WS23 PASS.

Gemini must not declare WE-03 accepted.

11. WS28 — Existing regression suite

Run the mandatory AGENTS.md checks:

- python3 tools/test/syntax_check.py
- python3 tools/test/i18n_check.py
- node tools/test/i18n_check.mjs
- node tools/test/hud_check.mjs
- node tools/test/camera_check.mjs with the appropriate accepted BASE SHA
- node tools/test/traffic_check.mjs
- node tools/test/collision_check.mjs
- node tools/test/suburb_check.mjs
- node tools/test/urban_check.mjs

Use full Git history where required.

Additionally execute:

- Accepted WE-03 frozen-section checks.
- Accepted A2 diagnostics checks.
- B registry checks.
- C1 resource checks.
- C2a fixture checks.
- C2b replay checks.
- C3 visual lifecycle checks.
- C4 LOD controller checks.
- D collision lifecycle checks.
- E1 predictive scheduler checks.
- E2 destination readiness checks.
- F1a deterministic stress checks.
- F1b browser regression checks.
- F1 full-profile report validation.

Claude must enumerate the exact accepted filenames and invocation arguments during pre-start audit.

Do not invent missing filenames.

Preserve all accepted negative controls and required assertions.

No test may be removed or weakened to obtain PASS.

12. WS27 — CI verification

Claude independently audits the applicable workflows.

Verify:

- Every required WE-03 regression suite is connected to CI.
- The required jobs actually execute.
- The tested SHA matches the recorded candidate or an explicitly justified byte-identical runtime.
- Required checks pass.
- Required Git history is available.
- Playwright versions match accepted pins.
- No unauthorized workflow changes.
- D-013 main protection remains intact.

Record workflow names, run IDs, tested SHAs and job conclusions.

A skipped mandatory job is not PASS.

A historical green workflow badge is not sufficient evidence for the current candidate.

Preserve existing D-101 exceptions only where explicitly authorized.

An authorized live-progress INCONCLUSIVE result does not constitute measured progress.

Claude must independently obtain the corresponding mandatory local evidence.

No new D-101 exception is authorized.

13. Normal-mode structural isolation

With all WE-03 test flags disabled, verify:

Metric| Required streaming-specific increase
Physics bodies| 0
Physics shapes| 0
Draw calls| 0
Render triangles| 0
Streaming-owned meshes| 0
Streaming-owned geometries| 0
Streaming-owned materials| 0
Streaming-owned textures| 0
Unauthorized persistent keys| 0
Synthetic visible buildings| 0
Synthetic collision bodies| 0

Compare equivalent initialized states.

Separate existing dynamic-world variation from streaming-owned changes.

Do not conceal unexplained differences through averaging.

Verify no test-only actor, destination request or fixture data persists in vh_save.

Verify the accepted frozen sections remain unchanged.

14. Static render measurement matrix

Use the six accepted reference locations:

Location| X| Z
B1| 240| 1080
B2| -700| 945
B3| -490| -710
Site A| -501| -790
CBD| -60| 0
Suburbs| -1060| -238

Presets:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.

Times:

- 12:00.
- 23:00.

Total: 3 × 6 × 2 = 36 scene cells per required comparison condition.

PHONE_MED may be collected as an additional calibration matrix and must be included where required by device-specific budget evaluation.

Headless viewport: 800 × 450.

Use the accepted WE-01 B8 method.

For every scene:

- Open a fresh page.
- Wait for the accepted initialization-ready condition.
- Confirm equivalent loaded state.
- Warm up for at least 20 rendered frames.
- Record at least 120 rendered frames.
- Record actual renderer counters.
- Record camera position and orientation.
- Record actual timeOfDay.

Do not substitute static estimates for renderer.info.render measurements.

Report median, P95, maximum and sample count where applicable.

Document shadow-pass and multi-pass rendering accounting.

15. Paired physics measurements

The D-108 F1 measurement waiver does not apply to F2.

Use the accepted D-029 and WE-01 B8 paired-measurement method.

For each required paired measurement group:

- At least five BASE/candidate pairs.
- Same preset.
- Same scene.
- Same actor state.
- Equivalent physics initialization.
- Equivalent simulation inputs.
- 900 warm-up steps.
- 360 measured steps.
- Accepted step arguments: physicsWorld.step(1/60, 1/60, 3).

Required preset coverage:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.

Claude must confirm the exact scene allocation during G0.

Proposed allocation: all six reference locations, with equivalent day/night conditions where relevant to the accepted measurement procedure.

Report:

- Every individual pair.
- BASE median step time.
- Candidate median step time.
- Candidate/BASE ratio.
- Baseline control ratio.
- Bodies and shapes.
- Variability.
- Any excluded or invalid run and its reason.

Calculate ratios using unrounded measurements.

Do not cherry-pick the best five runs.

The historical draft normal-mode reference ratio is <= 1.10.

The historical active-load references are 1.20 for PHONE_LOW/TABLET_MED and 1.25 for DESKTOP_HIGH.

These are proposed comparison references, not newly approved F2 budget values.

Claude must reconcile applicable accepted task-specific limits with D-068 before finalizing F2 acceptance thresholds.

16. Measurement stability

Perform repeated baseline controls.

The original N8 control interval is:

1 / 1.10 through 1.10.

If the applicable baseline control falls outside its accepted interval:

- Preserve the raw result.
- Record the instability.
- Mark the affected comparison INCONCLUSIVE.
- Investigate the cause.
- Repeat only under a documented procedure.

Do not discard inconvenient samples without an explicit validity reason.

Do not treat SwiftShader frame-time variation as physical-device performance.

Headless frame-time P95 is supporting evidence under N8, not an independent substitute for device acceptance.

Report wall time and simulated time separately.

17. Dynamic F2 scenario execution

Use the accepted manifests in:

tools/test/we03_f1_cases.json

ID| Scenario| Duration
F2-S01| Boundary traversal| 60 simulated seconds
F2-S02| Reversal| 60 simulated seconds
F2-S03| High-speed traversal| 60 simulated seconds
F2-S04| Repeated destination changes| 60 seconds, accepted clock domains
F2-S05| Mixed lifecycle and destination workload| 90 seconds, accepted clock domains

Preserve:

- Manifest identities.
- Supported populations.
- Initial states.
- Route references.
- Ordered events.
- Expected invariants.
- Accepted clock domains.

The manifest is a scenario definition, not proof that its operations have executed.

Claude must verify how every manifest operation maps to an accepted executable interface.

If an operation is only descriptive and cannot be executed without runtime changes, STOP and report the gap.

Do not silently replace an unexecutable scenario with a different one.

18. Dynamic measurement coverage

Required minimum:

- All five F2 scenario families.
- PHONE_LOW, TABLET_MED and DESKTOP_HIGH.
- Every scenario's applicable accepted populations.
- Auto LOD where supported by the accepted scenario.
- Matched fixed-LOD reference runs where required for benefit comparison.

The manifest applicability constraints govern:

- F2-S03: populations 57, 60 and 120.
- F2-S04: populations 40 and 57.
- Other manifests: their declared supported populations.

Do not force unsupported population/scenario combinations.

The minimum five-scenario, three-preset matrix must be represented.

The proposed full applicability expansion is:

Scenario| Population count| Three-preset runs
S01| 4| 12
S02| 4| 12
S03| 3| 9
S04| 2| 6
S05| 4| 12
Total| —| 51

This is a proposed expanded evidence matrix for G0 confirmation.

Claude may propose a smaller non-redundant matrix only before specification approval, with an explicit coverage argument.

Gemini may execute the expanded matrix in batches.

Claude's independent evidence must cover all mandatory scenario families, required presets and applicable correctness gates.

Gemini's 51-run proposal cannot substitute for Claude's required independent measurement set.

19. Dynamic correctness

Every executed dynamic scenario must preserve:

- Unique visual ownership.
- Unique collision ownership.
- Valid resource reference counts.
- No referenced-resource disposal.
- No blank normal LOD substitution.
- No stale completion reactivation.
- No physics-step mutation.
- No protected collision removal.
- No necessary collision miss.
- No false readiness.
- No unready destination commit.
- No duplicate destination commit.
- No persistent synthetic state.
- Correct teardown.

Expected violation count: zero.

The accepted E2 deadline and mission-state rules remain binding.

Camera-only replay is not evidence of physical collision readiness.

Use the accepted physical test actor for physical assertions.

Do not change the game's production vehicle controls.

20. Dynamic performance metrics

Collect, where supported:

- Frame time P50/P95/P99.
- Longest frame.
- Frames exceeding 50 ms.
- Frames exceeding 100 ms.
- Render draw calls.
- Render triangles.
- Geometry count.
- Texture count.
- Geometry buffer-byte estimate.
- Texture-byte estimate.
- Owned resource residency.
- Active collision bodies.
- Active collision shapes.
- Physics step time.
- Streaming CPU time.
- Queue depth.
- Pending work.
- Resource readiness latency.
- Stale completion rejection count.
- Load failures.
- Retry count.
- Final teardown baseline.

Separate baseline world resources from streaming-owned resources.

Do not label geometry/texture estimates as measured VRAM.

Do not infer GPU execution time from CPU submission time.

Unavailable metrics must be explicitly marked unavailable.

A required metric that cannot be measured prevents the corresponding gate from being established.

21. Control A versus Candidate C+

The original streaming-benefit comparison uses 60 synthetic buildings.

Control A

All test-building resources resident.

Equivalent asset quality and LOD strategy.

Candidate C+

Accepted regional streaming architecture.

Equivalent asset quality and LOD strategy.

Both conditions must use:

- Same fixture population.
- Same canonical object identities.
- Same asset definitions.
- Same camera path.
- Same physical test inputs where applicable.
- Same preset.
- Same renderer settings.
- Same timeOfDay.
- Same measurement duration.
- Same resource-accounting rules.

Do not make Control A artificially inefficient.

Do not duplicate shared textures or geometries merely to increase apparent savings.

Do not compare a fixed low-detail Control A against an auto-LOD C+ configuration without accounting for the LOD difference.

Do not count a missing required building as an optimization.

22. Control A feasibility gate

The accepted C2a all-resident loader is a possible Control A reference.

Its existence does not prove that it provides equivalent:

- Dynamic LOD policy.
- Physical collision residency.
- Destination semantics.
- Resource ownership.
- Render workload.

Claude must audit actual interfaces before approving the comparison.

If the accepted all-resident configuration cannot support equivalent LOD or collision semantics:

1. Document the mismatch.
2. Do not claim a valid apples-to-apples result.
3. Separate measurable component comparisons from unavailable comparisons.
4. Propose an alternative measurement method.
5. Return the alternative to G0 and Martin for approval.

A matched fixed-LOD component comparison may be useful supporting evidence.

It must not be misrepresented as a complete auto-LOD streaming-benefit comparison.

No new runtime Control A implementation is authorized by F2.

23. Streaming benefit references

Report absolute values and relative differences.

Original draft targets:

Metric| Reference
Peak added geometry + texture residency estimate| Reduction >= 20%
Active collision bodies P95| Reduction >= 20%
Draw calls P95| Increase <= 5%
Frame time P95| Increase <= 10%
Correctness violations| 0

For reduction metrics:

Reduction percentage = 100 × (Control A - C+) / Control A.

For increase metrics:

Increase percentage = 100 × (C+ - Control A) / Control A.

A zero or invalid denominator must not produce a fabricated percentage.

The reference thresholds remain subject to D-068.

Report whether each reference is met, missed or unmeasurable.

Do not equate reference achievement with approved budget promotion.

N9 specifically warns that shared atlas residency may limit geometry-plus-texture savings.

If the 20% combined resource reference is not achievable because both configurations share the same assets, report:

- Geometry savings separately.
- Texture savings separately.
- Combined savings.
- Shared resource residency.
- Unique resource residency.
- Active object residency.
- Collision residency.

Propose alternative benefit indicators only with supporting evidence.

No automatic replacement of the original benefit gate is authorized.

24. Active-load provisional reference table

Preserve the original draft references for reporting:

Metric| PHONE_LOW| TABLET_MED| DESKTOP_HIGH
Added draw calls P95| 30| 45| 75
Added triangles P95| 120000| 200000| 350000
Added geometry estimate| 16 MiB| 24 MiB| 48 MiB
Added texture estimate| 32 MiB| 48 MiB| 96 MiB
Added active bodies| 32| 40| 60
Added active shapes| 128| 160| 240
Physics median ratio| 1.20| 1.20| 1.25
Streaming CPU P95| 2 ms| 2 ms| 4 ms

These are historical provisional references.

They are not approved final F2 numerical budgets.

Use D-068 classifications and accepted predecessor-specific constraints.

Do not enforce a collision count target by removing required collision bodies.

PHONE_MED references must be derived from accepted calibration evidence, not invented through arbitrary interpolation.

The seven unmapped presets remain PENDING_EVIDENCE unless separately approved.

25. 120-building stress classification

The 120-building fixture is an expansion stress test.

It is not a production capacity authorization.

Required:

- No crash.
- No necessary collision miss.
- No duplicate ownership.
- No false readiness.
- No invalid disposal.
- No persistent resource leak.
- Correct teardown.

All correctness requirements are hard gates.

Capacity and performance figures remain report-only unless separately approved.

Do not claim that 120 buildings achieve 30 FPS on physical devices without actual supporting measurements.

Do not infer legal buildable land from synthetic fixture placement.

26. F2-B — Claude independent verification

Claude must independently obtain:

1. Candidate identity and runtime fingerprints.
2. Normal-mode structural isolation evidence.
3. Required static render measurements.
4. Required paired physics measurements.
5. Baseline control stability evidence.
6. Five dynamic scenario families.
7. Required Control A/C+ comparison evidence.
8. Resource teardown evidence.
9. Full F1 regression evidence.
10. CI verification.
11. Existing regression verification.
12. WE-01/WE-02 integrity evidence.

Claude must execute the required independent measurement set.

Reviewing Gemini's report is insufficient.

Claude may reuse accepted scripts and inspect Gemini's temporary drivers, but must obtain independent outputs.

Record the independent commands, environment, raw results and conclusions.

Any material disagreement between Gemini and Claude must be investigated.

Do not average incompatible results together to conceal disagreement.

27. F2-C — Physical-device acceptance

Required devices:

- Samsung Galaxy S26 Ultra.
- Samsung Galaxy Tab S11.

Proposed minimum device/preset allocation:

Device| Preset
Galaxy S26 Ultra| PHONE_LOW
Galaxy S26 Ultra| PHONE_MED
Galaxy Tab S11| TABLET_MED

Use the accepted supported configurations.

Claude must confirm the exact device/preset mapping during G0.

Required fixture populations:

- 40. 
- 60. 

Required repetitions:

- Three valid runs per device/preset/population cell.

Proposed total:

3 device/preset combinations × 2 populations × 3 runs = 18 valid runs.

Each run:

- At least 120 seconds of valid measured gameplay or accepted test replay.
- Fixed manual preset.
- Accepted auto-LOD configuration where applicable.
- At least three minutes of warm-up before the relevant measurement block.
- Recorded day/night grouping.
- Recorded boundary-transition coverage.

Across the three repetitions of each cell, cover both day and night conditions and boundary transitions.

D-070 observed timeOfDay grouping applies.

Do not require exact physical-device 12:00/23:00 values if the accepted device procedure uses observed grouping.

Claude must confirm that each accepted device replay genuinely covers the required scenario duration.

A completed short replay is not automatically a valid 120-second run.

28. Device test configuration

Use the accepted A2 diagnostics through ?fps=1.

Proposed active-streaming flag combination:

?we03stream=40&we03slod=auto&we03collision=1&we03predict=1&we03destination=1&fps=1

For the 60-building condition, replace we03stream=40 with we03stream=60.

Claude must verify the exact accepted replay parameters and compatibility before distributing the final device URLs.

Do not assume that the flag combination automatically executes every required route or destination operation.

Use only the accepted test-only game interfaces.

Required configuration:

- Fixed manual preset.
- Automatic quality reduction disabled.
- Dynamic resolution disabled through the accepted diagnostic mode.
- Intended mobile fpsCap: 30.
- Recorded actual fpsCap.
- Recorded resScale.
- Recorded display refresh rate.
- Consistent device orientation.
- Recorded viewport and resolution.

Do not change the cap to a lower value to obtain B4 PASS.

If the intended 30 FPS configuration cannot be established, report the configuration blocker.

Uncapped tests may be collected as supplementary headroom evidence.

They do not replace the required capped acceptance procedure.

29. Device metrics and B4

Mandatory B4 hard gate:

Average FPS >= 0.97 × fpsCap.

At fpsCap = 30:

Minimum accepted average FPS = 29.1.

Apply B4 to every valid required run.

Do not average a failing run together with faster runs to conceal a failure.

Report the following provisional soft targets:

Metric| Reference
Frame time P95| <= 40 ms
Frame time P99| <= 66.7 ms
Minimum one-second FPS| >= 24
Frames exceeding 100 ms| <= 0.5%

Preserve their D-068 classification.

Every missed soft target requires:

- Actual measured value.
- Difference from reference.
- Possible cause supported by evidence.
- Suggested improvement.
- Whether the issue is repeatable.

All device correctness requirements remain mandatory.

Do not use video recording FPS as game FPS.

30. Device run validity

A valid run must include:

- Correct CACHE and candidate identity.
- Correct preset.
- Correct fixture population.
- Correct streaming flags.
- Completed warm-up.
- At least 120 seconds of valid measured activity.
- Actual A2 diagnostic evidence.
- Recorded timeOfDay and player position.
- No undocumented application suspension.
- No undocumented replay interruption.
- No unauthorized quality change.

If a run is interrupted:

- Record the interruption.
- Preserve available evidence.
- Mark the run incomplete or invalid with a reason.
- Repeat only under the approved procedure.

Do not silently retry a valid but slow run.

Do not exclude thermal throttling merely because it produces a worse result.

Record available thermal status and environmental conditions.

Allow the device to return to an appropriate normal operating state between measurement blocks.

If the device becomes unusually hot or shows a temperature warning, stop testing.

Do not require device modification, external cooling equipment or unsafe thermal conditions.

31. Device evidence template

Claude must provide Martin with a concise per-run form containing:

Run ID:

Device:

CACHE / candidate SHA:

Preset:

Fixture population:

LOD mode:

FPS cap:

Display refresh rate:

Resolution / orientation:

resScale:

Warm-up completed:

Measured duration:

Observed timeOfDay:

Replay or route ID:

Average FPS:

Minimum one-second FPS:

P50:

P95:

P99:

Longest frame:

Frames over 50 ms:

Frames over 100 ms:

Total measured frames:

Collision or visual anomalies:

Thermal status:

Screenshot or exported diagnostic evidence:

Result:

Use accepted A2 observation and export capabilities.

If the current diagnostic buffer does not cover the complete required 120-second run, Claude must define a valid segment-aggregation procedure before device testing.

Do not calculate a combined P95 by averaging segment P95 values.

Do not invent missing frame samples.

If required statistics cannot be obtained, return the observability limitation to G0.

32. Evidence classification

Every result must identify its evidence type:

- DETERMINISTIC_NODE.
- HEADLESS_BROWSER.
- HEADLESS_SWIFTSHADER.
- ANALYTICAL_ESTIMATE.
- MEASURED_DEVICE.
- STRUCTURAL_VERIFICATION.
- CI_VERIFICATION.

Do not combine these classifications into a single misleading performance number.

Headless results do not represent physical-device GPU performance.

Estimated resource bytes do not represent measured VRAM.

Analytical capacity estimates do not establish legal construction capacity.

33. Final WS01–WS28 evidence matrix

Claude must produce a complete traceability matrix.

WS| Required evidence
WS01| Deterministic registry inputs
WS02| Accepted spatial-index oracle
WS03| Unique object ownership
WS04| Accepted lifecycle-event tests
WS05| Stale-completion protection
WS06| No blank LOD substitution
WS07| Hysteresis correctness
WS08| Valid resource references
WS09| Safe resource disposal
WS10| Complete teardown baseline
WS11| Repeated lifecycle stability
WS12| Physics-step mutation protection
WS13| Collision safety and readiness
WS14| Boundary and predictive readiness
WS15| Accepted 40 successful destination cases
WS16| Accepted 20 timeout cases
WS17| Console and rejection regression
WS18| Save compatibility
WS19| Offline PWA compatibility
WS20| Targeted negative controls
WS21| World integrity
WS22| File-scope integrity
WS23| Independent performance verification
WS24| Physical-device acceptance
WS25| HLOD parent-ID contract
WS26| Synthetic fixture isolation
WS27| Actual CI execution
WS28| Existing regression suite

Each row must record:

- Applicable specification.
- Binding addenda.
- Exact assertion or test.
- Tested SHA.
- Evidence source.
- Result.
- Known limitations.
- Reviewer.

Preserve strengthened predecessor counts and conditions.

Do not downgrade an accepted strengthened requirement to its weaker original draft minimum.

34. F2-specific acceptance gates

Gate| Requirement
F2-G01| Exact candidate identity recorded
F2-G02| Zero unauthorized tracked-file changes
F2-G03| Production runtime unchanged
F2-G04| Frozen predecessor sections unchanged
F2-G05| Normal-mode structural isolation passes
F2-G06| Full AGENTS regression suite passes
F2-G07| Accepted WE-03 regression suite passes
F2-G08| F1 full-profile validation passes
F2-G09| All required CI jobs verified
F2-G10| Valid static render matrix completed
F2-G11| Valid paired physics measurements completed
F2-G12| Baseline stability evaluated
F2-G13| Five F2 scenario families executed
F2-G14| Dynamic correctness violations equal zero
F2-G15| Required resource teardown passes
F2-G16| Control A comparison methodology validated
F2-G17| Streaming benefit evidence completed
F2-G18| 120-building stress correctness passes
F2-G19| Claude independent evidence completed
F2-G20| Required physical-device matrix completed
F2-G21| Every valid required device run passes B4
F2-G22| Device correctness violations equal zero
F2-G23| Soft-target deviations documented
F2-G24| Performance-budget decisions resolved
F2-G25| WE-01/WE-02 conclusions unchanged
F2-G26| Complete WS01–WS28 traceability
F2-G27| Final report independently reviewed
F2-G28| Martin explicitly accepts F2 and final WE-03 result

G10–G12 require valid measurement evidence.

G16–G17 require an approved fair comparison methodology.

An unapproved numerical reference is not automatically a hard performance gate.

G24 requires explicit resolution of budget classifications and values necessary for final series acceptance.

Pending budgets must not be silently described as approved.

35. Verdict rules

PASS:

All applicable mandatory requirements are satisfied.

FAIL:

A mandatory correctness, structural, approved performance or regression requirement fails.

INCONCLUSIVE:

Evidence cannot support a reliable conclusion.

PENDING:

Required measurement, budget decision or approval is outstanding.

NOT_RUN:

A required or optional test has not executed.

A mandatory INCONCLUSIVE, PENDING or NOT_RUN result blocks final acceptance unless an explicit approved alternative resolves the requirement.

A missed SOFT_TARGET does not independently constitute FAIL.

A PENDING_EVIDENCE metric does not become a numerical hard gate automatically.

A missing physical-device result blocks WS24 and final WE-03 acceptance.

36. Budget proposal and final approval

Claude must consolidate measured evidence into a budget proposal.

For each metric, record:

- Current classification.
- Existing provisional reference.
- Headless evidence.
- Physical-device evidence.
- Observed variation.
- Proposed numerical value.
- Proposed classification.
- Justification.
- Affected preset.
- Applicable fixture population.
- Remaining limitations.

Martin must explicitly approve any promotion under D-068.

Do not automatically promote all provisional targets after F2.

If a required budget remains unsupported by device evidence, return a PENDING result and identify the additional evidence needed.

If the original streaming-benefit reference is not met, present the result honestly and propose:

- Retaining the reference and opening a correction task.
- Revising the measurement methodology.
- Revising the target based on justified evidence.

Martin must explicitly decide.

No unilateral relaxation by Gemini, Claude or ChatGPT.

37. WE-01 and WE-02 integrity

Verify that F2 does not alter:

- Approved district envelopes.
- Canonical fixture placements.
- Approved construction constraints.
- WE-01 feasibility conclusions.
- WE-02 planning conclusions.
- Site A protection.
- Existing production world content.

The accepted 40/57 planned populations retain their existing planning meaning.

The synthetic 60/120 populations remain test loads.

The unresolved 60-building production planning target is not validated by F2.

No synthetic building becomes an approved construction parcel.

38. Documentation deliverables

Proposed Claude-owned documentation outputs:

- specs/we03/f2_prestart_audit.md
- specs/we03/f2_bulk_measurement_report.md
- specs/we03/f2_independent_measurement_report.md
- specs/we03/performance_budget.md
- specs/we03/device_acceptance.md
- specs/we03/we03_validation.md

Claude must audit existing files before choosing whether to create or update them.

Do not overwrite accepted historical evidence.

Record source SHAs and evidence provenance.

Raw temporary measurement artifacts must remain available for independent review until the required evidence is preserved.

Claude may propose compact, reproducible evidence files where necessary.

Any permanent report-file additions require an explicit documentation scope.

Gemini does not commit documentation.

39. Pre-start audit

Before authorizing F2-A, Claude must:

1. Confirm D-115 and accepted F1 completion.
2. Confirm current main SHA and CACHE.
3. Confirm no active implementation PR conflicts.
4. Confirm D-013 protection.
5. Confirm Martin's Option B selection.
6. Confirm Gemini's supporting role and zero tracked-file allowance.
7. Complete G0 review.
8. Obtain Martin's explicit final specification approval.
9. Enumerate exact accepted test commands.
10. Verify available measurement interfaces.
11. Select and justify historical and same-build baselines.
12. Confirm static and paired measurement coverage.
13. Confirm scenario-manifest executability.
14. Confirm Control A comparability.
15. Confirm D-068 classifications.
16. Confirm B4 device configuration.
17. Confirm A2 diagnostic sample coverage.
18. Confirm device replay duration and route coverage.
19. Confirm independent Claude measurement scope.
20. Confirm report and evidence schema.
21. Confirm applicable D-101 exceptions without expansion.
22. Register the verification task and issue the exact authorized Gemini handoff.

If a mandatory measurement cannot be performed using accepted interfaces, return the blocker before starting the affected work.

40. Stop conditions

STOP if:

- Production runtime changes are required.
- A permanent measurement tool requires unauthorized changes.
- A required scenario cannot be executed.
- Control A is not comparable and no approved alternative exists.
- Required measurements cannot be reproduced.
- A correctness regression is detected.
- Save or offline compatibility fails.
- Required CI evidence is missing.
- A mandatory physical-device run is missing.
- Required A2 metrics are unavailable.
- A budget change is proposed without Martin approval.
- WE-01 or WE-02 constraints would need modification.
- The task would expand into production migration.
- Device temperature warnings or other unsafe testing conditions occur.

Report the exact affected requirement and available evidence.

Do not fix the issue by expanding F2 authority.

41. Completion definition

F2 is complete only when:

- F2-A evidence collection is complete.
- F2-B independent verification is complete.
- F2-C physical-device acceptance is complete.
- WS23 passes.
- WS24 passes.
- WS27 passes.
- WS28 passes.
- All WS01–WS28 have valid traceable evidence.
- All mandatory correctness gates pass.
- Required performance-budget decisions are explicitly resolved.
- WE-01/WE-02 conclusions remain unchanged.
- Claude independently approves the final report.
- Martin explicitly accepts F2.
- Martin explicitly accepts final WE-03 completion.

F2 completion does not authorize WE-04.

F2 completion does not authorize production streaming migration.

42. G0 open questions

Claude must explicitly resolve the following before registration.

Q1. Historical normal-mode BASE selection.

Q2. Exact paired physics scene allocation and comparison methodology.

Q3. Feasibility of equivalent all-resident Control A using accepted interfaces.

Q4. Whether the five F2 manifests are fully executable without new runtime logic.

Q5. Whether the proposed 51-run expanded dynamic matrix is necessary or can be reduced without losing required coverage.

Q6. Whether the proposed 18-run device matrix matches all binding device acceptance decisions.

Q7. Whether A2 diagnostics provide valid statistics for complete 120-second device runs.

Q8. How to obtain repeatable physical-device boundary and destination workloads using accepted interfaces.

Q9. Exact budget classifications and any already approved numerical limits that must be preserved.

Q10. Which existing CI exceptions require supplementary local evidence.

Q11. Exact scope of Claude's independent measurements.

Q12. Whether temporary measurement instrumentation is sufficient without permanent tool changes.

Q13. Which final report files already exist and should be updated rather than replaced.

Q14. How to resolve a valid but unmet streaming-benefit reference without weakening D-068 governance.

Return APPROVE, APPROVE WITH CONDITIONS or CHANGES REQUESTED.
