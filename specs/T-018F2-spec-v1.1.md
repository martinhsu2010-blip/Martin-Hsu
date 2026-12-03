T-018F2 Spec v1.1 — WE-03F2 Integration, Performance and Device Acceptance

> Stored verbatim from ChatGPT (§§0–46). Status: PROPOSED until Martin approves. Binding addenda: specs/T-018F2-g0-recheck-v1.1.md.

0. Metadata

Project: VICE HORIZON VI

Series: WE-03 C+ Hybrid World Streaming Architecture

Task: T-018F2

Version: 1.1

Status: PROPOSED — Claude G0 re-check and Martin's final specification approval required.

Author: ChatGPT.

Design HEAD:
34ae74bbb11745ca7bf750ab4aa1df5c522ed3e2

Historical normal-mode measurement BASE:
0f756eb4cc631077682547bdf5fdb0c5c5912400

Current CACHE:
vh-2026-12-02-02

Predecessors: T-018F1a and T-018F1b, accepted under D-112 and D-115.

Owner: Claude-review.

Implementer: None for production runtime.

Bulk-test execution assistant: Gemini Antigravity Stage 3.

Independent verifier: Claude-review.

Physical-device tester and final approver: Martin.

Risk: LOW, read-only verification.

Volume: LARGE.

Runtime modification allowance: 0 lines.

Permanent test-code modification allowance: 0 lines.

Gemini tracked-file modification allowance: 0 files.

Routing reason: Gemini executes large-volume reproducible tests and collects evidence. Claude independently verifies correctness, measurement methodology, performance and final conclusions. Martin performs physical-device acceptance.

This is a verification task, not a production implementation task.

No game-code PR is authorized.

This revision incorporates all G0-C1 through G0-C14 from:

specs/T-018F2-g0-review-v1.0.md

PR #223.

1. Martin's explicit decisions

The following three decisions have been explicitly approved by Martin after receiving Claude's G0 verdict.

Decision M1 — Option B

Status: APPROVED.

Gemini supports F2-A bulk-test execution.

Claude-review owns F2-B independent verification.

Martin owns F2-C physical-device acceptance.

Gemini's evidence cannot substitute for Claude's independent measurements.

Decision M2 — Control A alternative

Status: APPROVED.

Adopt:

- Matched fixed-LOD visual comparison.
- Analytical collision comparison.
- Combined C+ streaming benefit remains PENDING_EVIDENCE.

Do not claim that these component comparisons establish a complete combined all-resident-versus-streamed performance benefit.

No new runtime implementation is authorized.

Decision M3 — PHONE_MED

Status: APPROVED AS MANDATORY.

PHONE_MED must be represented in F2 measurement coverage.

The original 51-run Gemini dynamic matrix is expanded by five PHONE_MED scenario runs to 56 required dynamic runs.

PHONE_MED remains part of the mandatory physical-device matrix.

Decision M4 — Benefit-reference miss

Reserved exclusively for Martin under G0-C13.

A missed benefit reference does not authorize any agent to relax the methodology, threshold or acceptance criteria.

Martin will decide after receiving valid evidence.

Exact approval text

Martin:

「Option B：批准；Control A 替代方案：批准；PHONE_MED：列為強制測試。請依照我的決策處理 T-018F2 Spec v1.1，準備 Claude G0 複審交接。」

Claude must record M1–M3 in DECISIONS.md through the authorized documentation process.

These decisions do not constitute approval of the entire v1.1 specification.

2. Source of truth and required reading

Repository:

https://github.com/martinhsu2010-blip/Martin-Hsu

Read:

- COLLAB.md v3.7.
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
- specs/we03/proposed_budgets.json.
- specs/we03/calibration_data.json.
- specs/we01-final/WE-01_B8_runtime_baseline_appendix.md.
- Accepted T-018A1 through T-018F1b specifications and binding addenda.
- specs/T-018F1-spec-v1.1.md.
- specs/T-018F1-g0-review-v1.1.md.
- specs/T-018F1a-review-pr216-v1.0.md.
- specs/T-018F1b-prestart-audit-v1.0.md.
- specs/T-018F1b-review-pr220-v1.0.md.
- tools/test/we03_f1_cases.json.
- tools/we03/we03_baseline.py.
- specs/T-018F2-g0-review-v1.0.md.

Relevant decisions:

D-013, D-026, D-029, D-057, D-064, D-065, D-068, D-070, D-071, D-081, D-087, D-101 and D-102 through D-115.

Precedence:

1. Explicit Martin-approved decisions.
2. Current collaboration rules.
3. Approved series contracts.
4. Accepted predecessor specifications and binding addenda.
5. F2 G0-C1 through G0-C14.
6. This specification.

Unresolved contradictions must return to G0 review before execution.

3. Accepted starting evidence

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

Accepted full F1 profile:

Item| Result
Cases| 122/122 PASS
F1 gates| 30/30 PASS
Negative controls| 30/30 valid RED
Evaluated assertions| 79
Validator self-controls| 3 RED
Unauthorized runtime changes| 0
Offline cache entries| 103
Unauthorized cache entries| 0
Offline initialization| READY

These are Node and headless-browser evidence.

They are not physical-device performance evidence.

BR08 uses fixed LOD1 under binding F1b pre-start addendum C2.

This supersedes the frozen F1a manifest's LOD0 entry.

Do not modify the accepted F1 manifest to resolve this documented supersession.

4. Objectives

F2 must:

1. Complete WS23 independent performance verification.
2. Complete WS24 physical-device acceptance.
3. Complete WS27 CI verification.
4. Complete WS28 existing regression verification.
5. Consolidate evidence for all WS01–WS28.
6. Quantify measurable C+ streaming benefits.
7. Preserve production-mode isolation.
8. Produce an evidence-based performance-budget proposal under D-068.
9. Produce a final WE-03 acceptance report.
10. Preserve WE-01 and WE-02 conclusions.

F2 verifies the accepted streaming architecture.

It does not establish production-world construction capacity.

5. Non-goals

F2 does not authorize:

- Production-world streaming migration.
- New buildings, districts, roads or terrain.
- New assets.
- HLOD runtime.
- New collision or physics logic.
- LOD policy changes.
- Scheduler changes.
- New destination logic.
- New production diagnostics.
- Save-schema changes.
- Existing test changes.
- New dependencies.
- CACHE changes.
- WE-04 through WE-09.

If an accepted runtime defect is discovered, report it with reproducible evidence.

Return to Martin for a separately approved correction task.

Do not repair runtime within F2.

6. Sequential work phases

Phase| Owner| Deliverable
F2-A| Gemini| Bulk-test execution and evidence collection
F2-B| Claude-review| Independent verification and measurement
F2-C| Martin, coordinated by Claude| Physical-device acceptance
Final closure| Claude and Martin| Consolidated evidence, decisions and explicit acceptance

These phases belong to one verification task.

They are not separate game-code PRs.

F2-A starts only after:

- Final specification approval.
- Pre-start audit.
- Registration.
- Exact execution HEAD handoff.

F2-B independently obtains the required evidence.

F2-C uses the verified candidate runtime.

Claude may prepare instructions before F2-B is complete but must not declare device acceptance against an unverified candidate.

No phase authorizes the next development series.

7. File boundaries — G0-C11

Gemini tracked-file modification allowance: zero.

Gemini may:

- Read accepted repository files.
- Execute accepted tests.
- Start isolated local servers.
- Create temporary measurement drivers outside the repository.
- Execute scratch probes.
- Collect raw logs.
- Generate machine-readable temporary reports.

Gemini must provide the complete temporary measurement drivers and invocation instructions to Claude.

Temporary instrumentation must not alter the relevant behaviour under measurement.

Gemini may not modify:

- index.html.
- sw.js.
- CACHE.
- Existing tests.
- Fixture manifests.
- Specifications.
- Documentation.
- CI workflows.
- Dependencies.
- Assets.
- Tracked measurement tools.

Do not open a game-code PR.

Any tracked-file modification during Gemini execution is a STOP condition.

Restore nothing silently.

Report the exact change and seek Claude's review.

Claude may prepare separately authorized documentation-only PRs.

If permanent code, test-tool or CI changes become necessary, STOP and request separate authorization.

8. Candidate and baseline identity — G0-C1

Three comparison concepts remain distinct.

8.1 Candidate HEAD

The latest accepted main commit authorized for F2 execution.

Claude must provide the full SHA before starting F2-A.

Record:

- Full commit SHA.
- index.html SHA-256.
- sw.js SHA-256.
- CACHE.
- Relevant accepted-test fingerprints.

The design HEAD is not automatically the execution HEAD.

8.2 Historical normal-mode BASE

Mandatory historical BASE:

0f756eb4cc631077682547bdf5fdb0c5c5912400

This is the accepted A1/B8 reference identified by Claude G0.

Pre-start audit must record:

- Full SHA.
- CACHE at BASE.
- Runtime fingerprints.
- Asset fingerprints where relevant.
- Intervening runtime changes.
- Diagnostics compatibility.
- Identical measurement definitions.
- Equivalent initialization and scenario conditions.

Historical BASE and candidate measurements must use identical definitions.

If an intervening change prevents isolation of streaming overhead, report that limitation explicitly.

Do not substitute a same-build control for historical evidence.

8.3 Same-build normal-mode control

Use the candidate runtime with all WE-03 test streaming disabled.

This evaluates active-test additions relative to the same build.

8.4 Same-build Control A visual reference

Use the accepted C2a all-resident visual fixture at a fixed LOD.

Compare against C+ at the same fixed LOD.

This evaluates the measurable visual component only.

8.5 Analytical collision reference

Use canonical fixture data and the accepted collision shape contract.

Calculate the all-resident collision reference analytically.

Do not represent the reference as a real all-resident physics-world measurement.

9. Reproducibility contract

Every measurement record must include:

- Run ID.
- Operator.
- Historical BASE and candidate HEAD.
- Runtime SHA-256.
- CACHE.
- Exact invocation.
- URL flags.
- Fixture fingerprint.
- Population.
- Preset.
- LOD mode and actual fixed LOD, where applicable.
- Seed where supported.
- Browser version.
- Renderer backend.
- Operating system.
- Hardware.
- Viewport.
- Device pixel ratio.
- resScale.
- fpsCap.
- Observed timeOfDay.
- Initial actor position.
- Initial camera position and orientation.
- Warm-up.
- Measurement duration.
- Clock domain.
- Sample count.
- Raw evidence location.
- Result classification.

Reuse Playwright 1.55.0 for accepted browser-test compatibility.

Preserve accepted deterministic inputs.

Do not invent a production runtime seed interface.

Record unavoidable environmental variability.

10. Performance-budget governance

D-068 remains binding.

10.1 HARD_GATE

Preserve approved structural and correctness gates:

- Collision safety.
- No blank normal LOD replacement.
- No duplicate ownership.
- No invalid resource disposal.
- No persistent resource leak.
- No unauthorized world changes.
- No unauthorized runtime changes.
- Save compatibility.
- Offline compatibility.
- No unauthorized persistent keys.
- Existing approved structural zero-delta requirements.
- B4 device average FPS >= 0.97 × fpsCap.

Required CI and regression checks must pass.

10.2 SOFT_TARGET

Report provisional references for:

- Diagnostic sampling cost.
- Frame time P95 <= 40 ms.
- Frame time P99 <= 66.7 ms.
- Minimum one-second FPS reference: 24.
- Frames exceeding 100 ms reference: <= 0.5%.
- Added rendered-triangle P95.

A missed soft target requires cause analysis and improvement advice.

Do not automatically convert soft targets into hard gates.

10.3 PENDING_EVIDENCE

Collect evidence for:

- Draw-call budgets.
- Resource capacity.
- Streaming CPU.
- Physics-time share.
- Geometry and texture residency.
- Active collision radius.
- LOD distances.
- Combined streaming benefits.

Martin alone may approve changes to numerical values or budget classifications.

Promotions require MEASURED_DEVICE evidence.

Headless evidence cannot independently promote a budget class.

No new numerical budget is approved by this specification.

11. F2-A — Gemini bulk-test execution

Gemini must:

1. Verify candidate identity.
2. Verify clean tracked-file status.
3. Execute accepted Node regressions.
4. Execute accepted browser regressions.
5. Execute F1 full-profile validation.
6. Collect required static-render measurements.
7. Collect B8 paired physics measurements.
8. Execute the 56-run dynamic matrix.
9. Collect approved Control A visual comparison evidence.
10. Collect analytical collision-reference evidence.
11. Collect 120-building stress evidence.
12. Produce reproducible raw logs and reports.

Gemini may reuse the accepted tools/we03/we03_baseline.py in scratch.

Do not modify the tracked tool.

Temporary browser instrumentation may use accepted interfaces, URL flags and read-only probes.

If any tracked-file change is required, STOP.

Gemini must distinguish:

- PASS.
- FAIL.
- INCONCLUSIVE.
- PENDING.
- NOT_RUN.
- Unavailable metrics.

Gemini cannot issue the authoritative WS23 verdict.

Gemini cannot accept WE-03.

12. WS28 — Existing regression suite

Execute all mandatory AGENTS.md checks:

- python3 tools/test/syntax_check.py
- python3 tools/test/i18n_check.py
- node tools/test/i18n_check.mjs
- node tools/test/hud_check.mjs
- node tools/test/camera_check.mjs with its accepted BASE argument
- node tools/test/traffic_check.mjs
- node tools/test/collision_check.mjs
- node tools/test/suburb_check.mjs
- node tools/test/urban_check.mjs

Use full Git history where required.

Additionally execute:

- A2 diagnostics checks.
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
- F1 full-profile validation.
- Frozen-section checks.

Claude must enumerate exact accepted filenames and invocation arguments during pre-start audit.

Preserve all strengthened assertions and negative controls.

Do not remove or weaken existing tests.

Preserve the independent integrity input required by the F1 full-profile validator.

A report without required independent integrity evidence must not be counted as PASS.

13. WS27 — CI verification — G0-C9

Claude must independently audit applicable workflows.

Verify:

- Required tests are connected to CI.
- Required jobs actually executed.
- Tested commits are identified.
- Required check results are valid.
- Required Git history was available.
- Playwright matches accepted pins.
- D-013 main protection remains intact.

Record:

- Workflow name.
- Workflow run ID.
- Tested SHA.
- Relevant file fingerprints.
- Job conclusion.
- Applicable accepted exceptions.

Main-HEAD CI gap

The reviewed main HEAD does not have a fresh index.html-triggered CI run.

Claude G0 identifies index.html as unchanged since ae16590.

Do not claim that the current main HEAD itself received an index.html CI run unless such evidence actually exists.

For relevant runtime workflows:

- Cite the last applicable CI run on a byte-identical index.html.
- Independently verify the byte identity.
- Verify other applicable inputs, including tests, workflow definitions, runtime assets and dependencies.
- Run the required regressions locally on the current candidate.

If relevant inputs changed, byte identity of index.html alone is insufficient for transferring the CI result.

Obtain applicable CI evidence or report PENDING.

D-101 boundaries

Preserve existing explicitly authorized exceptions.

In particular:

- C3/C4 live-progress steps may use their existing CI-only INCONCLUSIVE procedure.
- Claude must locally rerun we03_c3_browser_check.py and we03_c4_browser_check.py.
- Obtain actual live-progress evidence.

Any existing E1-specific authorized exception remains limited to its exact accepted conditions.

F2 creates no new exception.

A mandatory readiness, teardown, cleanup, save or correctness failure is not excused by D-101.

Skipped mandatory work is not PASS.

14. Normal-mode structural isolation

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

Report unexplained differences rather than hiding them in aggregate statistics.

No test actor, destination request or fixture state may persist in vh_save.

Verify accepted frozen sections.

Preserve world and asset fingerprints.

15. Static render measurement matrix

Six reference locations:

Location| X| Z
B1| 240| 1080
B2| -700| 945
B3| -490| -710
Site A| -501| -790
CBD| -60| 0
Suburbs| -1060| -238

Original three required headless presets:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.

PHONE_MED is now mandatory under M3.

Times:

- 12:00.
- 23:00.

Proposed expanded Gemini static matrix:

4 presets × 6 locations × 2 times = 48 cells per required comparison condition.

This extends the original 36-cell matrix to include PHONE_MED.

Claude must confirm the expanded static allocation during G0 re-check.

Headless viewport:

800 × 450.

Use accepted WE-01 B8 methodology.

For every cell:

- Open a fresh page.
- Wait for the accepted initialization-ready condition.
- Confirm equivalent loaded state.
- Warm up for at least 20 rendered frames.
- Record at least 120 rendered frames.
- Record actual renderer counters.
- Record camera pose.
- Record actual timeOfDay.

Record:

- Draw calls.
- Render triangles.
- Bodies.
- Shapes.
- Geometry count.
- Texture count.
- Frame-time samples where available.
- Median.
- P95.
- Maximum.
- Sample count.

Document shadow-pass and multi-pass accounting.

Do not substitute analytical estimates for renderer.info.render observations.

Claude's independent static subset must be fixed during pre-start audit and cover all four mandatory presets.

16. Paired physics — G0-C2

The D-108 waiver does not apply to F2.

Use the accepted single-scene B8 paired-physics method.

Do not require a six-location physics matrix.

Use the actual accepted B8 scene and initialization procedure.

Claude must identify and record that scene before execution.

Required presets:

- PHONE_LOW.
- PHONE_MED.
- TABLET_MED.
- DESKTOP_HIGH.

For each required preset and comparison group:

- At least five paired samples.
- Same scene.
- Same actor state.
- Equivalent physics initialization.
- Equivalent simulation inputs.
- Warm-up: 900 physics steps.
- Measurement: 360 physics steps.

Accepted step arguments:

physicsWorld.step(1/60, 1/60, 3)

Record every pair.

Report:

- BASE median step time.
- Candidate median step time.
- Individual paired ratios.
- Median paired ratio.
- Baseline self-control ratio.
- Bodies.
- Shapes.
- Variability.
- Validity classification.

Calculate ratios from unrounded values.

Do not select the best five samples after execution.

Perform comparisons within one appropriately initialized physics scene per measurement instance.

Do not create multiple physics scenes merely to enlarge the measurement workload.

Record any isolated measurement setup needed by the accepted B8 method.

Historical references:

- Normal-mode median ratio: 1.10.
- Active PHONE_LOW: 1.20.
- Active PHONE_MED: 1.20, interpolated historical proposal.
- Active TABLET_MED: 1.20.
- Active DESKTOP_HIGH: 1.25.

These are reference values, not newly approved F2 numerical hard gates.

Preserve any applicable accepted task-specific requirements.

17. Baseline stability and repeat rule

The accepted A1 physics self-control previously produced INCONCLUSIVE evidence.

Do not assume stability.

The reference control interval is:

1 / 1.10 through 1.10, inclusive.

Approximately:

0.90909 through 1.10.

Before interpreting BASE/candidate ratios:

1. Execute the initial baseline self-control group using at least five pairs.
2. Preserve all raw results.
3. Evaluate the control interval.
4. If the control is outside the interval, mark the measurement group INCONCLUSIVE.
5. Investigate initialization, scheduling, process load and environmental differences.
6. Execute a documented fresh repeat under the same approved method.
7. Where further pairs are required, follow a predeclared extension rule.

Proposed extension rule for G0 confirmation:

- Initial group: five pairs.
- One documented fresh repeat: five pairs.
- If additional evidence is required, one predeclared extension of five additional pairs.
- Preserve every group and report why the final group is considered valid.

Do not repeat indefinitely until a favourable result appears.

Do not discard a valid but unfavourable measurement.

If stability remains unresolved, WS23 cannot be marked PASS on that basis.

INCONCLUSIVE is not PASS.

A mandatory unresolved measurement blocks final acceptance unless Martin explicitly approves a valid alternative methodology.

Headless frame-time P95 remains supporting evidence under N8.

Do not treat unstable SwiftShader timing as physical-device performance.

18. Dynamic scenario execution — G0-C4

Use accepted F1 manifests in:

tools/test/we03_f1_cases.json

ID| Scenario| Required duration
F2-S01| Boundary traversal| 60 s
F2-S02| Reversal| 60 s
F2-S03| High-speed traversal| 60 s
F2-S04| Repeated destination changes| 60 s
F2-S05| Mixed lifecycle and destination workload| 90 s

Preserve manifest:

- IDs.
- Population applicability.
- Initial states.
- Route references.
- Event timestamps.
- Ordered events.
- Expected invariants.
- Clock domains.

Claude G0 confirms that manifest operations can be mapped to accepted test actor, C4 and E2 interfaces.

Before execution, Claude must provide the exact operations-to-interface table.

The browser driver may independently evaluate accepted invariants.

Claude must run mutation spot-checks to establish that its assertions detect the intended defects.

No accepted test or runtime file may be changed.

18.1 SWEEP_AND_CYCLE definition

The manifest F2-S05 schedules SWEEP_AND_CYCLE at t = 0 s, followed by DEST_SUPERSEDE at t = 30 s.

The pre-start audit must eliminate ambiguity in SWEEP_AND_CYCLE.

Proposed operation contract:

1. Begin from the manifest's accepted initial actor state.
2. Identify a canonical fixture cluster and its independently derived owner boundaries.
3. Move the accepted test actor through a declared boundary sweep.
4. Observe an actual owner-chunk crossing.
5. Observe the required streamed resources becoming active.
6. Move outside the accepted retention conditions for the selected resources.
7. Observe actual unload and resource-release completion.
8. Return to the selected fixture cluster.
9. Observe actual reload and readiness.
10. Preserve all ownership, reference-count, collision and visual-continuity assertions.

The operation must contain at least one observed boundary crossing and one completed unload/reload cycle.

The planned operation must finish before the scheduled DEST_SUPERSEDE event.

Do not alter the frozen manifest timestamps to accommodate an incomplete operation.

Claude must fix, in the pre-start audit:

- Exact starting state.
- Exact actor path or accepted operation sequence.
- Exact relevant fixture IDs.
- Accepted API calls.
- Expected transitions.
- Clock domain.
- Observation conditions.
- Timing allocation within the first 30 seconds.
- Failure conditions.

The final audited operation sequence, not this conceptual sequence alone, governs execution.

If the operation cannot be executed within the accepted manifest contract, STOP and return to G0.

19. Gemini dynamic matrix — G0-C5

Retain the original 51-run matrix.

Original presets:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.

Scenario| Applicable populations| Runs across three presets
F2-S01| 40, 57, 60, 120| 12
F2-S02| 40, 57, 60, 120| 12
F2-S03| 57, 60, 120| 9
F2-S04| 40, 57| 6
F2-S05| 40, 57, 60, 120| 12
Total| —| 51

Martin approved PHONE_MED as mandatory.

Add five PHONE_MED runs, one per scenario family.

Proposed exact additional allocation:

Run| Scenario| Population| LOD
PM01| F2-S01| 60| Auto
PM02| F2-S02| 60| Auto
PM03| F2-S03| 120| Auto
PM04| F2-S04| 57| Auto
PM05| F2-S05| 60| Auto

All allocations respect manifest applicability.

Total mandatory Gemini dynamic runs:

51 + 5 = 56.

The exact five PHONE_MED population selections are proposed in this revision and require G0 confirmation.

Use auto LOD for the primary dynamic matrix.

Matched fixed-LOD benefit measurements are additional comparison runs.

Do not count them as replacements for the 56 dynamic runs.

20. Dynamic correctness

Every dynamic run must preserve:

- Unique visual ownership.
- Unique collision ownership.
- Valid resource reference counts.
- No invalid resource disposal.
- No blank normal LOD substitution.
- No stale completion reactivation.
- No physics-step mutation.
- No protected collision removal.
- No necessary collision miss.
- No false readiness.
- No unready destination commit.
- No duplicate destination commit.
- No unauthorized persistent state.
- Correct teardown.

Required correctness violation count: zero.

Preserve accepted E2 deadline and mission-state rules.

Camera-only replay does not establish physical collision readiness.

Use the accepted physical test actor for applicable physical assertions.

Do not modify production vehicle controls.

A performance or capacity classification must never hide a correctness failure.

21. Dynamic performance metrics

Collect where supported:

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
- Owned-resource residency.
- Active collision bodies.
- Active collision shapes.
- Physics step time.
- Streaming CPU.
- Queue depth.
- Pending work.
- Readiness latency.
- Stale completion rejection count.
- Load failures.
- Retry count.
- Teardown baseline.

Separate existing-world resources from streaming-owned resources.

Record both simulated time and wall time.

Do not label geometry or texture estimates as measured VRAM.

Do not infer GPU execution duration from CPU submission time.

Unavailable metrics must be identified.

A mandatory unavailable metric prevents establishment of the corresponding conclusion.

22. Approved Control A alternative — G0-C3

22.1 Original comparison limitation

The accepted C2a all-resident loader is:

- Visual-only.
- Fixed LOD.
- Without equivalent all-resident collision bodies.
- Without equivalent dynamic LOD behaviour.

Therefore, a complete runtime comparison of all-resident dynamic-LOD visual and collision systems against C+ is not feasible through accepted interfaces.

22.2 Martin-approved alternative

Use two distinct comparisons:

A-VIS:

Matched fixed-LOD visual comparison.

A-COL:

Analytical collision comparison.

Combined streaming benefit:

PENDING_EVIDENCE.

This alternative is approved by Martin under M2.

22.3 Visual comparison

Use 60 synthetic buildings.

Control A:

Accepted C2a all-resident visual fixture.

Candidate C+:

Accepted regional visual streaming.

Use the same fixed LOD in both configurations.

Hold constant:

- Canonical object identities.
- Population.
- Asset definitions.
- Preset.
- Fixed LOD.
- Camera path.
- Render settings.
- Time of day.
- Measurement duration.
- Resource-accounting rules.

Isolate unrelated collision and destination features from this visual comparison.

Record the exact accepted configuration in the pre-start audit.

Do not compare mismatched visual quality.

Do not artificially increase Control A resource duplication.

Do not treat missing required visual resources as an optimization.

22.4 Analytical collision comparison

Use canonical 60-building fixture data and the accepted D collision representation contract.

Derive:

- Hypothetical all-resident owned body count.
- Hypothetical all-resident shape count.
- Accepted spatial requirements.
- Required collision residency along the declared path.

Compare those analytical references with observed C+ collision residency.

Document:

- Assumptions.
- Body identity rules.
- Shape counts.
- Distance and footprint semantics.
- Sample alignment.
- Protected-body requirements.
- Teardown.

The analytical Control A does not execute an actual all-resident physics world.

Do not claim an all-resident physics-step time, actual contact cost or all-resident device FPS.

22.5 Combined verdict

Component results must be reported separately.

Do not multiply or combine component savings into a fabricated total performance gain.

The full combined Control A-versus-C+ benefit remains PENDING_EVIDENCE.

This is the approved limitation of the F2 comparison methodology.

No runtime change is authorized to remove it.

23. Streaming-benefit references

Preserve the original references:

Metric| Reference
Peak added geometry + texture residency| Reduction >= 20%
Active collision bodies P95| Reduction >= 20%
Draw calls P95| Increase <= 5%
Frame time P95| Increase <= 10%
Correctness violations| 0

Reduction:

100 × (Control A - C+) / Control A.

Increase:

100 × (C+ - Control A) / Control A.

Do not calculate a percentage from an invalid or zero denominator.

For each metric report:

- Absolute values.
- Relative difference.
- Evidence classification.
- MET, MISSED or UNMEASURABLE.
- Limitations.

Visual component frame-time evidence remains headless evidence where applicable.

Analytical collision results must be explicitly labelled.

N9 shared-resource breakdown

The shared atlas can remain resident in both conditions.

Report separately:

- Geometry residency.
- Texture residency.
- Combined geometry-plus-texture estimate.
- Shared atlas residency.
- Unique-resource residency.
- Active visual object residency.
- Collision residency.

Do not duplicate shared resources to manufacture savings.

The original reference thresholds remain unchanged as references.

Martin alone determines the consequences of a reference miss.

24. Active-load provisional reference table

Source:

specs/we03/proposed_budgets.json

Metric| PHONE_LOW| PHONE_MED| TABLET_MED| DESKTOP_HIGH
Added draw calls P95| 30| 38| 45| 75
Added triangles P95| 120000| 160000| 200000| 350000
Added geometry estimate, MiB| 16| 20| 24| 48
Added texture estimate, MiB| 32| 40| 48| 96
Added active bodies| 32| 36| 40| 60
Added active shapes| 128| 144| 160| 240
Physics median ratio| 1.20| 1.20| 1.20| 1.25
Streaming CPU P95, ms| 2| 2| 2| 4

PHONE_MED values are existing interpolated proposals recorded by A1.

They are not newly invented values and are not approved numerical budgets.

Preserve their PROPOSED_LIMIT classification and D-068 governance.

A1 analytical triangle estimates including shadow-pass contributions:

Preset| Worst sampled viewpoint| Maximum replay P95 estimate
PHONE_LOW| 138000| 133000
PHONE_MED| 175000| 189000
TABLET_MED| 167000| 193000
DESKTOP_HIGH| 250000| 246700

These are analytical estimates, not measured renderer results.

PHONE_LOW and PHONE_MED therefore require particular attention during measurement.

Do not automatically conclude failure based on these analytical values.

Do not enforce resource-count targets by removing necessary collision bodies.

Seven unmapped presets remain PENDING_EVIDENCE.

No new preset mapping is authorized.

25. 120-building stress classification

120 buildings remain a synthetic expansion stress load.

Mandatory correctness:

- No crash.
- No necessary collision miss.
- No duplicate ownership.
- No false readiness.
- No invalid resource disposal.
- No persistent resource leak.
- Correct teardown.

Capacity and performance values remain report-only unless separately approved.

Do not claim 120-building physical-device 30 FPS acceptance without measured device evidence.

Do not infer legal production construction capacity from synthetic fixtures.

26. F2-B — Claude independent verification — G0-C10

Claude independently obtains:

1. Candidate identity and runtime fingerprints.
2. Normal-mode structural isolation.
3. Static render subset.
4. Single-scene B8 paired physics.
5. Baseline self-control.
6. Fifteen dynamic runs.
7. Control A visual comparison.
8. Analytical collision comparison.
9. Teardown evidence.
10. F1 full-profile validation.
11. CI verification.
12. Existing regressions.
13. WE-01/WE-02 integrity.

Reuse tools/we03/we03_baseline.py in scratch where appropriate.

No tracked modification.

Gemini's raw evidence is supporting evidence only.

26.1 Proposed exact independent dynamic subset

Select 15 existing cells from the 56-run Gemini matrix.

ID| Scenario| Preset| Population
CL01| S01| PHONE_LOW| 40
CL02| S01| PHONE_MED| 60
CL03| S01| DESKTOP_HIGH| 120
CL04| S02| PHONE_LOW| 57
CL05| S02| PHONE_MED| 60
CL06| S02| TABLET_MED| 60
CL07| S03| PHONE_MED| 120
CL08| S03| TABLET_MED| 57
CL09| S03| DESKTOP_HIGH| 120
CL10| S04| PHONE_LOW| 40
CL11| S04| PHONE_MED| 57
CL12| S04| TABLET_MED| 57
CL13| S05| PHONE_LOW| 60
CL14| S05| PHONE_MED| 60
CL15| S05| DESKTOP_HIGH| 120

All rows are members of the proposed Gemini matrix.

Coverage:

- Five scenario families.
- All four mandatory presets.
- All four fixture populations.
- Physical traversal.
- Destination behaviour.
- Lifecycle and teardown.
- 120-building stress.

Claude must confirm the exact subset during G0 re-check.

Do not select only favourable Gemini results after measurement.

26.2 Independent assertion validation

Claude must review the scratch driver's invariants and run targeted mutation spot-checks.

Proposed minimum target categories:

- Missing necessary collision.
- Duplicate or invalid visual ownership.
- Invalid destination commit.
- Resource teardown failure.

The exact injection methods and assertion IDs must be recorded in the pre-start audit.

Use isolated scratch test inputs.

Do not mutate tracked accepted source files.

A generic exception does not establish successful defect detection.

26.3 Independence

Claude must execute the independent set.

Inspecting Gemini's logs alone is insufficient.

Material disagreements must be investigated.

Do not average incompatible results to conceal disagreement.

27. F2-C — Physical-device acceptance — G0-C6

Required devices and presets:

Device| Preset
Galaxy S26 Ultra| PHONE_LOW
Galaxy S26 Ultra| PHONE_MED
Galaxy Tab S11| TABLET_MED

Required populations:

40 and 60.

Three runs per device/preset/population.

Total:

3 × 2 × 3 = 18 valid runs.

This matches the accepted A1 proposed_budgets.json device_protocol.

For each cell:

Repetition| Workload
Run 1| Day
Run 2| Night
Run 3| Chunk-switch workload

Use observed timeOfDay grouping under D-070.

Do not require exact physical-device 12:00 and 23:00 settings.

Each run:

- At least 120 valid measured seconds.
- Fixed manually selected preset.
- Accepted auto-LOD streaming.
- At least three minutes of warm-up before the relevant measurement block.
- Recorded actual workload.
- Recorded player position and environment.
- Actual A2 evidence.

Do not silently replace a required run with a different population or preset.

28. Human-driven device workloads — G0-C8

Physical-device workloads are human-driven inside the game.

Do not use camera-only replay as proof of physical movement.

Do not use we03sreplay as a complete 120-second physical workload.

Do not include we03destination=1 in physical-device URLs.

Destination API operations remain covered by the headless F2 scenarios.

Proposed device URLs:

40 buildings:

?we03stream=40&we03slod=auto&we03collision=1&we03predict=1&fps=1

60 buildings:

?we03stream=60&we03slod=auto&we03collision=1&we03predict=1&fps=1

Claude must verify the accepted flag combination before distribution.

For each physical-device workload, provide:

- Starting location.
- Map reference or visible landmark.
- In-game route.
- Required movement and boundary observations.
- Day/night grouping.
- Expected fixture activity.
- Measurement-window instructions.
- Completion evidence.

Confirm that the human-driven route is accessible using existing game functionality.

Do not assume that a synthetic fixture location has an existing accessible road.

Do not require unavailable test APIs on Martin's mobile browser.

If the route cannot activate the intended fixture workload, it is not a valid active-streaming measurement.

Return the route-accessibility problem before device testing.

No new runtime access mechanism is authorized.

29. Device configuration

Use accepted A2 diagnostics with ?fps=1.

Required settings:

- Manual fixed preset.
- Automatic quality reduction disabled.
- Dynamic resolution disabled through accepted diagnostic mode.
- Intended fpsCap = 30.
- Actual fpsCap recorded.
- resScale recorded.
- Display refresh rate recorded.
- Consistent orientation.
- Actual resolution and viewport recorded.
- Candidate CACHE recorded.
- Candidate runtime identity verified.

Do not reduce fpsCap to manufacture a B4 PASS.

If 30 FPS configuration cannot be established, report a configuration blocker.

Uncapped performance runs may be collected as optional headroom evidence.

They do not replace capped acceptance runs.

30. A2 measurement windows — G0-C7

Accepted A2 HUD windows are 60 seconds.

Relevant phases include:

- COLD.
- WARMUP.
- MEASURE_1.
- MEASURE_2.
- MEASURE_3.

Percentile values describe their accepted recent-window sample population.

Segment counters may describe the complete current segment.

Do not assume the displayed percentile and cumulative counter fields cover the same interval.

A valid 120-second device run requires at least two consecutive valid MEASURE windows.

Exclude warm-up from measured gameplay duration.

Record for each window:

- Window ID.
- Start and end.
- Actual measured duration.
- Average FPS.
- Minimum one-second FPS.
- Frame-time percentiles.
- Sample count where available.
- Segment counters.
- Longest frame.
- Relevant anomaly events.

Use the accepted A2 field definitions confirmed during pre-start audit.

Do not double-count cumulative counters.

Where counters are cumulative, derive the applicable interval using valid endpoint differences.

If complete counters or denominators cannot be obtained, mark the metric unavailable.

Do not invent missing frame samples.

31. B4 run-level acceptance

B4 hard gate:

Run average FPS >= 0.97 × fpsCap.

For a 30 FPS cap:

Required run average FPS >= 29.1.

Calculate the run average using duration-weighted valid measurement-window averages.

For windows i:

Run FPS = sum(FPS_i × duration_i) / sum(duration_i).

If exact frame counts and matching durations are available, use the equivalent total-frame-count divided by total-duration calculation.

Do not average together separate device runs to conceal a failing run.

B4 applies to each complete required run, not each individual 60-second window independently.

Example:

Two equal-duration valid windows:

- Window 1: 28.8 FPS.
- Window 2: 29.8 FPS.
- Run average: 29.3 FPS.

The B4 average-FPS requirement passes in this illustrative example.

The slower window must remain visible in the report.

All correctness requirements still apply.

Percentile handling

Do not average window P95 or P99 values.

Report window-level:

- P50.
- P95.
- P99.

Report the worst window values where useful, clearly labelled as worst-window statistics.

A true run-wide percentile may be computed only from the complete valid raw frame samples.

If those raw samples are unavailable, the run-wide percentile is UNAVAILABLE.

Do not reconstruct a run-wide percentile from window summaries.

Soft references

Metric| Reference
Window frame-time P95| <= 40 ms
Window frame-time P99| <= 66.7 ms
Minimum one-second FPS| >= 24
Frames exceeding 100 ms| <= 0.5%

Preserve D-068 SOFT_TARGET treatment.

For the frame-share metric, use the applicable actual count and matching frame denominator.

No invented denominator.

32. Device run validity and interruptions

A valid run must include:

- Correct candidate and CACHE.
- Correct device and preset.
- Correct population.
- Correct flags.
- Completed warm-up.
- At least two consecutive valid MEASURE windows.
- At least 120 measured seconds.
- Verified intended workload.
- Actual A2 evidence.
- Recorded timeOfDay.
- Recorded player position.
- No undocumented app suspension.
- No undocumented quality change.

For an interrupted run:

- Preserve available evidence.
- Record the interruption reason.
- Mark incomplete or invalid where justified.
- Follow the approved repeat procedure.

Do not silently retry a valid but slow run.

Do not remove thermal-throttling evidence merely because it lowers performance.

Record thermal status where available.

Allow ordinary recovery between measurement blocks.

If the device becomes unusually hot or shows a thermal warning, stop testing.

No device modifications, unsafe thermal conditions or external cooling equipment are required.

33. Device evidence template

Claude must provide a concise per-run collection form:

Run ID:

Device:

OS / browser version:

Candidate SHA:

CACHE:

Preset:

Population:

LOD mode:

FPS cap:

Refresh rate:

Resolution / orientation:

resScale:

Automatic quality status:

Warm-up completed:

Workload ID:

Actual timeOfDay:

Starting player position:

Ending player position:

MEASURE window IDs:

Measured duration per window:

Average FPS per window:

Duration-weighted run average FPS:

B4 result:

Minimum one-second FPS:

Window P50:

Window P95:

Window P99:

Longest frame:

Frames exceeding 50 ms:

Frames exceeding 100 ms:

Applicable frame denominator:

Collision or visual anomalies:

Thermal status:

Screenshot or accepted exported diagnostic evidence:

Run validity:

Result:

Claude must confirm exact collection fields and screenshots needed before Martin begins.

Do not require Martin to manually derive unsupported statistics.

34. Evidence classification

Every result must specify its evidence type:

- DETERMINISTIC_NODE.
- HEADLESS_BROWSER.
- HEADLESS_SWIFTSHADER.
- ANALYTICAL_ESTIMATE.
- MEASURED_DEVICE.
- STRUCTURAL_VERIFICATION.
- CI_VERIFICATION.

Do not mix these into one misleading performance claim.

Headless FPS is not device FPS.

CPU submission time is not GPU execution time.

Estimated geometry and texture bytes are not measured VRAM.

Analytical all-resident collision values are not measured physics-world performance.

Synthetic fixture capacity is not legal construction capacity.

35. WS01–WS28 traceability

Claude must deliver a complete matrix:

WS| Required evidence
WS01| Deterministic registry inputs
WS02| Accepted spatial-index oracle
WS03| Unique object ownership
WS04| Accepted lifecycle-event tests
WS05| Stale-completion protection
WS06| No blank LOD replacement
WS07| Hysteresis correctness
WS08| Valid resource references
WS09| Safe resource disposal
WS10| Complete teardown
WS11| Repeated lifecycle stability
WS12| Physics-step mutation protection
WS13| Collision safety and readiness
WS14| Boundary and predictive readiness
WS15| Accepted 40 successful destination cases
WS16| Accepted 20 timeout cases
WS17| Console and rejection regression
WS18| Save compatibility
WS19| Offline PWA
WS20| Targeted negative controls
WS21| World integrity
WS22| File-scope integrity
WS23| Independent performance verification
WS24| Physical-device acceptance
WS25| HLOD parent-ID contract
WS26| Synthetic fixture isolation
WS27| Actual applicable CI evidence
WS28| Existing regressions

Each row records:

- Applicable specification.
- Binding addenda.
- Exact assertion or test.
- Tested SHA.
- Evidence source.
- Result.
- Known limitations.
- Reviewer.

Preserve strengthened predecessor counts and conditions.

Do not revert to weaker original draft minimums.

36. F2-specific gates

Gate| Requirement
F2-G01| Exact candidate identity
F2-G02| Zero unauthorized tracked-file modifications
F2-G03| Production runtime unchanged during F2
F2-G04| Frozen predecessor sections preserved
F2-G05| Normal-mode structural isolation
F2-G06| AGENTS regressions pass
F2-G07| Accepted WE-03 regressions pass
F2-G08| F1 full-profile validation
F2-G09| Applicable CI evidence verified
F2-G10| Valid static render evidence
F2-G11| Valid B8 paired physics evidence
F2-G12| Baseline stability established
F2-G13| Required 56-run Gemini dynamic matrix
F2-G14| Zero dynamic correctness violations
F2-G15| Correct teardown
F2-G16| Approved Control A component methodology
F2-G17| Component benefit evidence completed and combined limitation disclosed
F2-G18| 120-building stress correctness
F2-G19| Claude independent verification, including 15 dynamic runs
F2-G20| All 18 valid device runs completed
F2-G21| Run-level B4 passes
F2-G22| Zero device correctness violations
F2-G23| Soft-target deviations documented
F2-G24| Required performance-budget decisions resolved
F2-G25| WE-01/WE-02 integrity
F2-G26| Complete WS01–WS28 traceability
F2-G27| Independent final report review
F2-G28| Martin explicitly accepts F2 and WE-03

G16/G17 use the approved M2 component comparison.

The approved analytical limitation must not be relabelled as measured combined benefit PASS.

A component reference miss remains subject to Martin's decision under G0-C13.

G24 requires explicit resolution of all budget decisions necessary for final closure.

Unapproved values remain unapproved.

37. Verdict rules

PASS:

All applicable mandatory requirements are satisfied.

FAIL:

A mandatory correctness, structural, regression or approved performance requirement fails.

INCONCLUSIVE:

Available evidence cannot establish a reliable conclusion.

PENDING:

A required measurement, decision or approval remains outstanding.

PENDING_EVIDENCE:

An evidence-dependent budget or benefit claim cannot yet be established.

NOT_RUN:

The case did not execute.

A mandatory INCONCLUSIVE, PENDING or NOT_RUN blocks acceptance unless an explicit approved alternative resolves the requirement.

The approved combined-benefit PENDING_EVIDENCE limitation must remain separately identified.

It does not authorize claiming a combined-benefit result.

The F2 final report must state how Martin resolves remaining acceptance implications.

A missed soft target does not automatically constitute FAIL.

Missing physical-device evidence blocks WS24.

An unstable mandatory physics comparison is not PASS.

38. Budget and benefit decisions — G0-C13

Claude must prepare an evidence-based budget proposal.

For every relevant metric record:

- Current classification.
- Existing numerical reference.
- Headless evidence.
- Analytical evidence.
- Physical-device evidence where available.
- Observed variability.
- Proposed value.
- Proposed classification.
- Justification.
- Preset.
- Population.
- Limitations.

Only Martin approves changes under D-068.

Do not automatically promote provisional values after F2.

If a benefit reference is missed, report:

- Actual measured or analytical value.
- Reference value.
- Magnitude of miss.
- Validity of the comparison.
- Shared-resource implications.
- Potential causes.
- Remaining uncertainty.

Martin may choose:

A. Retain the reference and authorize a separate correction task.

B. Approve a revised comparison methodology.

C. Approve a justified revised target under D-068.

No agent may make this decision on Martin's behalf.

No unilateral threshold relaxation.

No removal of failed cases.

No artificially inefficient Control A.

If the decision remains outstanding, final F2 closure remains PENDING where the decision affects acceptance.

39. WE-01 and WE-02 integrity

Verify preservation of:

- Approved district envelopes.
- Canonical fixture placements.
- Construction constraints.
- WE-01 feasibility conclusions.
- WE-02 planning conclusions.
- Site A protection.
- Production world content.

40/57 planned populations retain their accepted planning meaning.

60/120 remain synthetic workloads.

The unresolved 60-building production planning target is not validated by F2.

No test building becomes an approved construction parcel.

40. Documentation — G0-C12

All new permanent F2 evidence belongs in:

specs/we03/f2/

Proposed files:

- specs/we03/f2/prestart_audit.md
- specs/we03/f2/bulk_measurement_report.md
- specs/we03/f2/independent_measurement_report.md
- specs/we03/f2/static_render_results.json
- specs/we03/f2/paired_physics_results.json
- specs/we03/f2/dynamic_results.json
- specs/we03/f2/control_a_comparison.md
- specs/we03/f2/device_acceptance.md
- specs/we03/f2/performance_budget_proposal.md
- specs/we03/f2/ws01_ws28_matrix.md
- specs/we03/f2/we03_validation.md

The exact evidence-file schema and permanent file list must be fixed during pre-start audit.

Never overwrite accepted A1 evidence, including:

- specs/we03/baseline_report.md.
- specs/we03/a1_findings.md.
- Existing A1 device evidence.
- Existing device directories or files.
- Existing proposed_budgets.json.
- Existing calibration_data.json.

New F2 budget proposals remain separate from accepted historical proposals.

All permanent evidence commits are Claude-owned documentation work.

Gemini commits nothing.

Preserve source SHAs, raw-evidence provenance, measurement commands and limitations.

Scratch artifacts must remain available until independent review and authorized evidence preservation are complete.

Do not claim that a report was preserved when its source evidence is unavailable.

41. Pre-start audit

Claude must complete:

1. Confirm D-115 and F1 completion.
2. Confirm current main and CACHE.
3. Verify D-013 protection.
4. Confirm no conflicting active implementation PR.
5. Record approved M1–M3.
6. Confirm M4 remains reserved to Martin.
7. Complete G0 re-check.
8. Obtain Martin's explicit final specification approval.
9. Record historical BASE 0f756eb.
10. Record BASE CACHE and fingerprints.
11. Record intervening runtime changes.
12. Confirm identical comparison definitions.
13. Confirm exact B8 single scene.
14. Confirm the repeat/more-pairs rule.
15. Confirm the 56-run Gemini matrix.
16. Confirm the 15-run Claude subset.
17. Confirm the four-preset static matrix and independent subset.
18. Enumerate exact accepted regression commands.
19. Audit all F2 manifest operations.
20. Finalize exact SWEEP_AND_CYCLE sequence.
21. Confirm independent mutation spot-checks.
22. Confirm matched fixed-LOD visual comparison.
23. Confirm analytical collision methodology.
24. Preserve combined benefit PENDING_EVIDENCE.
25. Confirm the main-HEAD CI gap and applicable equivalent-run evidence.
26. Confirm local C3/C4 browser reruns.
27. Confirm no new D-101 exception.
28. Confirm A2 field and counter semantics.
29. Confirm two consecutive MEASURE windows.
30. Confirm human-driven device route accessibility.
31. Confirm 18 device runs and B4 run-level calculation.
32. Confirm device URLs omit we03destination=1.
33. Confirm new evidence directory.
34. Confirm zero tracked-file modifications for Gemini.
35. Confirm report schema and evidence-transfer procedure.
36. Register F2.
37. Issue exact authorized English Gemini handoff.

Registration and execution remain separate from specification review.

If a required measurement is infeasible, return the blocker before authorizing the affected work.

42. Stop conditions

STOP if:

- Any production runtime change is required.
- Any Gemini tracked-file change occurs.
- Permanent test-tool or CI changes are required without authorization.
- A required manifest operation is not executable.
- Required physical actor observations cannot be obtained.
- A valid Control A component comparison cannot be established.
- Required measurements cannot be reproduced.
- A correctness regression is detected.
- Save or offline behaviour fails.
- Mandatory CI evidence cannot be established.
- A physical-device workload cannot be reached.
- Required device diagnostic evidence is unavailable.
- A mandatory device run remains incomplete.
- A required budget decision is outstanding.
- WE-01/WE-02 constraints would need alteration.
- Production migration would be required.
- A device shows a temperature warning or other unsafe condition.

Report exact evidence and the affected requirement.

Do not expand F2 scope to repair the issue.

43. Completion and WE-03 closure — G0-C14

F2 is complete only after:

- F2-A evidence collection.
- F2-B independent verification.
- F2-C device acceptance.
- WS23 verification.
- WS24 acceptance.
- WS27 verification.
- WS28 verification.
- Complete WS01–WS28 traceability.
- Mandatory correctness gates pass.
- Approved component benefit evidence completed.
- Combined-benefit limitation disclosed.
- Required budget and benefit decisions resolved by Martin.
- WE-01/WE-02 conclusions preserved.
- Independent final report review.
- Martin explicitly accepts F2.

Final WE-03 closure additionally requires Martin's explicit acceptance of the consolidated WE-03 result.

Do not automatically infer WE-03 acceptance from acceptance of F2.

Do not represent the combined streaming benefit as fully measured when it remains PENDING_EVIDENCE.

No WE-04 authorization.

No production-world migration authorization.

44. G0-C1 through G0-C14 traceability

Condition| v1.1 incorporation
G0-C1| §8: exact historical BASE and identical definitions
G0-C2| §§16–17: B8 single-scene physics, stability and repeat rule
G0-C3| §§1, 22–23: Martin-approved component comparison
G0-C4| §18: SWEEP_AND_CYCLE contract and exact pre-start operation sequence
G0-C5| §19: 51 + 5 PHONE_MED = 56 runs
G0-C6| §27: 18 device runs and day/night/chunk-switch mapping
G0-C7| §§30–31: consecutive windows, duration-weighted run-level B4
G0-C8| §28: human-driven device workloads, no destination flag
G0-C9| §13: main-HEAD CI gap and independent local reruns
G0-C10| §26: independent Claude evidence and 15-run subset
G0-C11| §§7, 11, 42: STOP on any Gemini tracked-file modification
G0-C12| §40: new f2 evidence directory, no A1 overwrite
G0-C13| §38: Martin-only benefit-reference decisions
G0-C14| §43: explicit F2 and final WE-03 acceptance

45. G0 re-check items

Claude must confirm:

R1. All G0-C1–C14 are incorporated.

R2. M1–M3 accurately reflect Martin's explicit decisions.

R3. Historical BASE is correct.

R4. Proposed physics repeat and extension rule is sufficient and non-cherry-picked.

R5. Proposed four-preset static matrix is appropriate.

R6. Proposed five PHONE_MED dynamic allocations are appropriate.

R7. Proposed 15-run Claude subset is sufficient and remains a subset of the 56 Gemini cells.

R8. Exact SWEEP_AND_CYCLE operation contract is feasible.

R9. Independent mutation spot-checks exercise real assertions.

R10. Fixed-LOD visual comparison is equivalent.

R11. Analytical collision comparison is correctly labelled.

R12. Combined benefit remains PENDING_EVIDENCE.

R13. Device workloads are physically accessible in the existing game.

R14. A2 run-average calculation and counter scopes are correct.

R15. CI evidence transfer is justified by relevant input identity.

R16. No accepted A1 file is overwritten.

R17. Final F2 and WE-03 acceptance governance is preserved.

Return APPROVE, APPROVE WITH CONDITIONS or CHANGES REQUESTED.

Record any binding addenda explicitly.

46. Design disclosures

The following decisions are explicitly approved by Martin:

- Option B role allocation.
- Control A fixed-LOD visual plus analytical collision alternative.
- PHONE_MED mandatory.

The following are detailed design proposals introduced in v1.1 for G0 confirmation:

- Five exact PHONE_MED dynamic population allocations.
- Four-preset 48-cell expanded static matrix.
- Proposed exact 15-run independent Claude subset.
- B8 repeat and more-pairs limit.
- SWEEP_AND_CYCLE conceptual operation contract.
- Mutation spot-check categories.
- Proposed permanent F2 evidence filenames.

These details have not been independently executed or verified by ChatGPT.

The exact SWEEP_AND_CYCLE actor path, accepted API mapping and timing allocation remain required pre-start audit deliverables.

Device route accessibility must be confirmed.

The combined Control A benefit remains PENDING_EVIDENCE.

No budget value or classification has been promoted.

No repository changes have been made by ChatGPT.

No F2 registration or execution has been authorized.

