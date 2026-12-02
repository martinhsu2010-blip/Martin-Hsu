T-018F1 Spec v1.1 — WE-03F1 Cross-System Stress Test Fixtures

0. Metadata

- Status: PROPOSED — G0 re-check and Martin's final specification approval required.
- Author: ChatGPT.
- Parent task: T-018F1.
- Sequential subtasks: T-018F1a, T-018F1b.
- Series: WE-03 C+ Hybrid World Streaming.
- Design BASE: 16c84fefc9d5d9b24e0b97b0a34567594bec24af.
- CACHE: vh-2026-12-02-02.
- Predecessor: T-018E2, accepted under D-107.
- Owner: Claude-review.
- Implementer: Gemini Antigravity, Stage 3, selected by Martin.
- Reviewer: Claude-review.
- Risk: LOW.
- Volume: LARGE, split into two sequential bounded subtasks.
- Priority: P1.
- Classification: Class A, test-tool-only.
- Runtime modification allowance: 0 lines.

Routing reason: Martin selected Gemini Antigravity for large-volume, mechanically testable, low-risk test automation. The work is divided into F1a and F1b under COLLAB §5.2, with one implementer and one active implementation PR at a time.

Gemini remains Stage 3 following D-106.

This specification incorporates C-F1-1 through C-F1-14 from Claude's G0 verdict on v1.0.

The paired-measurement waiver in §28 has been explicitly approved by Martin on 2026-12-02 at 15:36 (UTC+8). The waiver applies only while production runtime remains byte-identical. F2 measurement requirements remain unchanged.

Neither the G0 verdict, the C-F1-5 approval nor this revision authorizes implementation.

1. Required reading and precedence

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
- specs/we03/a1_findings.md.
- All accepted T-018 predecessor specifications and binding addenda.
- specs/T-018E2-spec-v1.1.md.
- specs/T-018E2-g0-review-v1.1.md, including V1–V8.
- specs/T-018E2-prestart-audit-v1.0.md.
- specs/T-018E2-review-pr211-v1.0.md.

Relevant decisions: D-013, D-026, D-029, D-065, D-068, D-071, D-087 and D-098 through D-107.

Precedence:

1. Explicit accepted Martin decisions.
2. Approved collaboration rules and series contracts.
3. Accepted predecessor specifications and binding addenda.
4. Binding F1 G0 conditions.
5. This F1 v1.1 specification.

Any contradiction must be resolved before implementation.

2. Objectives

Build reproducible cross-system stress testing and browser regression automation for the accepted WE-03 systems.

F1 must:

- Exercise canonical fixture populations.
- Verify C3, C4, D, E1 and E2 interactions.
- Detect lifecycle, ownership and stale-event failures.
- Execute accepted E2 WS15/WS16 regression tests.
- Automate WS17–WS22.
- Preserve predecessor regression coverage.
- Produce independently verifiable evidence for F2.
- Provide targeted negative controls.
- Preserve production runtime, world content and assets.

F1 does not approve WS23, WS24, WS27 or WS28.

3. Non-goals

No implementation of:

- Production-world streaming migration.
- New districts, buildings, roads or terrain.
- New runtime assets or textures.
- Production HLOD.
- Production fast travel or respawn integration.
- New game-loop hooks.
- Physics, collision or scheduler changes.
- LOD policy changes.
- Save schema changes.
- New production diagnostics.
- WE-04 through WE-09.

If an accepted runtime defect is found, record a FAIL finding and reproduction.

Do not repair it within F1.

4. Sequential task split — C-F1-1

T-018F1a — Deterministic Cross-System Stress

Node-only.

Depends on accepted T-018E2.

Allowed new files:

File| Maximum lines
tools/test/we03_f1_cases.json| 250
tools/test/we03_f1_stress_check.mjs| 600
tools/test/we03_f1_report_check.mjs| 200
Total| 1,050

Scope:

- S01–S06.
- 96 deterministic smoke runs.
- Five F2 scenario manifests, schema validation only.
- F1-R02.
- NC01–NC23.
- NC29–NC30.
- F1-G01–G23.
- F1-G27, F1a portion.
- F1-G30, F1a report profile.

No browser automation in F1a.

Claude independently verifies runtime and file integrity for the F1a PR.

T-018F1b — Browser Integration and Regression

Depends on accepted T-018F1a.

Allowed new file:

- tools/test/we03_f1_browser_check.py: maximum 600 lines.

Scope:

- S07 and S08.
- BR01–BR12.
- WS17, WS18 and WS19.
- F1-R01.
- NC24–NC28.
- F1-G24–G26.
- F1-G28.
- Completion of G27 and full F1 evidence validation.

F1b must not modify the accepted F1a files.

Claude independently verifies WS21/WS22 and G29 for each PR and the cumulative implementation scope.

Sequencing

F1a approval → registration → implementation → independent review → CI → Martin merge authorization → merge → Martin acceptance.

Only then may Claude register and authorize F1b.

F1b follows the same process.

No parallel implementation.

One task, one implementer, one implementation PR per subtask.

Claude owns separate registration, CI and documentation PRs.

5. Strict file boundaries

Total new test-file allowance: 1,650 lines.

Runtime allowance: zero.

Gemini may create only the files listed for its currently authorized subtask.

No changes to:

- index.html.
- sw.js.
- CACHE.
- Existing tests.
- Existing fixtures.
- Existing runtime files.
- Assets.
- Specifications.
- Collaboration documents.
- Frozen-section checks.
- CI workflows.
- WE-01 and WE-02 artifacts.

No new dependencies.

Reuse existing Node and Python infrastructure.

Playwright remains pinned to 1.55.0.

All generated reports, mutated copies, temporary worktrees and transient test artifacts must reside under the operating system's temporary directory.

Do not rely on repository .gitignore to hide generated output.

6. Canonical fixtures

Use the existing accepted populations:

- 40 buildings.
- 57 buildings.
- 60 buildings.
- 120 buildings.

Validate:

- Exact population.
- Unique canonical IDs.
- Canonical footprints.
- Canonical ownership.
- Deterministic ordering.

Preserve the accepted B chunk contract:

- Chunk size: 128 m.
- Ownership determined by footprint centre.
- Half-open chunk bounds.
- Accepted coverage semantics.
- Parent index: Math.floor(c / 2).

Do not modify canonical B1–B3 coordinates.

Do not generate replacement building placements.

Do not modify district_plan.json.

The F1 case manifest describes test inputs, not a new world plan.

7. Configuration matrix

Supported presets:

- PHONE_LOW.
- PHONE_MED.
- TABLET_MED.
- DESKTOP_HIGH.

Seven unmapped presets remain PENDING_EVIDENCE.

Test both fixed and auto LOD.

The fixed LOD value must be selected from accepted values confirmed during pre-start audit.

Do not default every fixed case to LOD2 merely because auto mode initially creates LOD2 objects.

Proposed allocation, subject to interface verification:

- Seed 1801: fixed LOD0.
- Seed 1802: fixed LOD1.
- Seed 1803: fixed LOD2.

Auto cases retain the accepted C4 policy.

If the proposed allocation is infeasible, Claude must document an alternative that provides meaningful fixed-versus-auto coverage.

Basic matrix:

4 populations × 4 presets × 2 LOD modes = 32 configurations.

Three seeds per configuration = 96 smoke runs.

Population| Fixed configurations| Auto configurations| Capacity classification
40| 4| 4| Functional
57| 4| 4| Functional
60| 4| 4| Stress
120| 4| 4| Stress

8. Stress correctness policy — C-F1-9

All four populations retain mandatory correctness assertions.

The following are hard gates even at 60/120:

- Unique visual ownership.
- Unique collision ownership.
- Valid resource reference counts.
- No invalid disposal.
- No protected-body removal.
- No physics-step mutation.
- No false readiness.
- No unready destination commit.
- No unexplained console errors.
- Correct teardown baselines.

Only the following are report-only for 60/120:

- Capacity.
- Latency.
- Provisional CPU budgets.
- Provisional resource budgets.
- Residency peaks.
- Performance measurements.

A stress classification must never conceal a correctness defect.

Do not promote 60/120 stress evidence into production construction capacity or device performance approval.

9. Test identity and meaningful seeds — C-F1-6

Each case must have:

- Stable case ID.
- Fixture population.
- Preset.
- LOD mode and actual fixed value, if applicable.
- Seed.
- Scenario ID.
- Clock mode.
- Initial test actor position.
- Expected assertion IDs.
- Observed counters.
- Result classification.

Seeds:

- 1801. 
- 1802. 
- 1803. 

No runtime seed interface is assumed.

The case manifest must explicitly define which test-side inputs each seed controls.

Required seeded inputs:

1. Ordering of eligible independent test events.
2. Ordering of stale-event injection.
3. Ordering of independently reorderable completion events.

Do not reorder events that have required causal dependencies.

Record an event-order fingerprint per seed.

For the same configuration:

- Different seeds must produce observably different event orderings.
- The required correctness invariants must remain identical.
- Repeating the same seed must reproduce its event ordering and canonical results.

A seed label that changes no executed input is invalid.

Document the exclusion of volatile timestamps and session IDs from deterministic fingerprints.

10. Accepted interface audit — C-F1-14

Before registration, Claude must record the actual interfaces for:

System| Required audit
B| Canonical registry, queries, ownership
C1| Resource ownership and reference counts
C2a| Fixture construction
C2b| Replay and interruption semantics
C3| Lifecycle, completion, limits
C4| Fixed/auto modes, hysteresis
D| Physical membership, protection, simulated clock
E1| Shared frame epoch and execution order
E2| Request API, destination identities, deadline clock
A2| Existing diagnostics

For each interface, record:

- Exact exported name.
- Accepted source location.
- Inputs and outputs.
- Clock domain.
- Work limits.
- Ownership.
- Supported fixture populations.
- Supported test injection methods.
- Observability limitations.

Specifically verify that the page exposes the accepted E2 request API required by repeated destination changes.

Do not assume E2 has a production caller.

Do not add runtime exports.

If an interface cannot support a required assertion, STOP and return to specification review.

11. Scenario families

S01 — Boundary sweep

Exercise positive and negative chunk boundaries using canonical fixtures.

Observe actual owner changes, crossings and reversals.

Verify visual and collision uniqueness, ownership and accepted necessary-resource readiness.

S02 — Reversal and hysteresis

Exercise accepted C4 hysteresis bands and repeated direction changes.

Verify no unintended LOD oscillation, blank replacement frame or stale replacement commit.

For fixed mode, verify the configured LOD remains fixed during the same boundary excursions.

S03 — High-speed traversal

Reuse accepted D and E1 synthetic test scenarios and the accepted calibration envelope.

Verify required-work ordering, physical readiness and protection.

Camera replay is not evidence of physical actor movement.

S04 — Destination sequence

Exercise accepted E2 FAST_TRAVEL and RESPAWN test requests.

Use approved E2 destination definitions.

Verify source retention, independent readiness, single-use commit, request-type mutation sets and mission-policy preservation.

Do not recreate the complete WS15 matrix.

S05 — Timeout and supersession

Exercise finite withholding, exact deadline boundaries, cancellation, valid supersession, invalid replacement and stale completion.

Do not use non-finite delays where the accepted implementation normalizes them to zero.

Do not recreate the complete WS16 matrix.

S06 — Lifecycle endurance

Exercise load, retain, evict, reload and complete teardown.

Verify resource reference counts, disposal safety and final ownership baselines.

S07 — Normal-mode regression

Verify normal-mode initialization, console health, fixture isolation and save behaviour.

S08 — Offline and reload

Verify offline initialization and save persistence through isolated browser contexts.

12. Observed workload allocation — C-F1-8

Each of the 96 deterministic smoke runs must observe:

Operation| Minimum per run| Aggregate minimum
Boundary sweep| 1| 96
Actual boundary crossings| 2| 192
Actual reversals| 1| 96
Completed lifecycle cycles| 2| 192
Injected and processed stale events| 2| 192
Hysteresis oscillations| 2| 192

Counts must derive from observed state transitions, not planned operations.

A boundary crossing requires an actual change in the independently calculated owner chunk.

A lifecycle cycle requires actual load and unload completion.

A stale event must reach the relevant accepted rejection or discard path.

A hysteresis oscillation requires actual test-observer movement across the declared excursion endpoints.

To preserve the v1.0 minimum of at least 100 reversals independently of crossings, add at least four additional observed reversals across the matrix.

Proposed allocation: one additional reversal in each of four predeclared configurations.

Claude must confirm this allocation during G0 re-check.

All 96 runs must complete their required assertions.

Do not multiply a single execution by its number of report entries.

13. F2 scenario manifests

F1a provides five reproducible scenario definitions:

- F2-S01: boundary traversal.
- F2-S02: reversal.
- F2-S03: high-speed traversal.
- F2-S04: repeated destination changes.
- F2-S05: mixed lifecycle and destination workload.

Each manifest must describe at least 60 seconds of simulated scenario time.

Required fields:

- Scenario ID.
- Duration.
- Clock domain.
- Fixture population.
- Preset applicability.
- Initial state.
- Accepted route or operation references.
- Ordered events.
- Expected observable invariants.

F1a validates manifest schema, references and internal consistency only.

Do not execute the complete F2 performance workload in F1a.

Do not report a schema-validated manifest as a completed 60-second performance run.

F2 owns execution and final performance evidence.

14. Frozen WS15/WS16 execution — C-F1-2

Execute the accepted file:

tools/test/we03_e2_destination_readiness_check.mjs

Run it unmodified as a Node subprocess.

Requirements:

1. Capture stdout, stderr and exit status.
2. Require successful subprocess exit.
3. Require exactly one matching E2 report line.
4. Parse the JSON payload.
5. Validate the actual accepted report schema.
6. Require WS15 = 40 successful commits.
7. Require 20 FAST_TRAVEL and 20 RESPAWN.
8. Require WS16 = 20 timeout cases.
9. Require the accepted E2 terminal PASS result.

The exact report-line regexp is:

"^E2 report: (\{[^\r\n]*\})\r?$"

Apply it in multiline mode.

Reject missing, duplicate or malformed report lines.

The regexp matches the accepted source output:

"E2 report: " followed by JSON.stringify(report).

Claude must confirm the exact report field names during pre-start audit.

Do not invent report properties.

F1-G20 and F1-G21 must execute the frozen test during the current F1a run.

Historical PASS records are insufficient.

F1 adds cross-system assertions only.

Do not copy or reimplement the WS15/WS16 matrices.

15. Cross-system invariants

Visual

- At most one committed representation per canonical object.
- Correct session and object identity.
- No stale reactivation.
- No blank normal replacement frame.
- Accepted lifecycle limits.

Resource ownership

- No negative reference counts.
- No disposal while referenced.
- No cross-session ownership leakage.
- Final owned-resource counts return to baseline.

Collision

- No duplicate owned collision bodies.
- Actual physics-world membership.
- No mutation during physics stepping.
- No protected-body removal.
- Accepted readiness semantics.

Scheduler

- One E1 frame epoch.
- Accepted D → C3 → E2 execution order.
- Required initial starts before required LOD replacements and speculation.
- No additional independent scheduler.

Destination

- Independent readiness before commit.
- No stale or duplicate commit.
- No commit at or after the 5,000 ms deadline.
- Correct source-demand retention.
- Presentation restoration.
- Mission-state preservation.

Preserve all accepted C3, C4, D, E1 and E2 work limits.

Do not introduce new runtime policies.

16. Independent test-side oracle

Expected IDs must be independently derived from canonical fixture data and accepted spatial rules.

Do not rely exclusively on subsystem readiness booleans.

Verify:

- Actual committed visual objects.
- Actual collision-body membership.
- Resource ownership.
- Actor state.
- Request identity.
- Terminal state.

Destination visual requirements:

- Auto: accepted preset C4 D12.
- Fixed: 300 m.

Destination collision requirements:

- Entry: 140 m.
- Retention: 180 m.

Use accepted footprint-distance semantics.

Any committed accepted LOD satisfies E2 visual readiness.

17. F1-R02 — REMOVE_PENDING investigation

Assigned to F1a.

Preserve accepted D-106 semantics:

REMOVE_PENDING may count as resident when the body remains in the physical world and required demand is retained.

Construct an observable case using accepted interfaces.

Required assertions:

- A-R02-01: destination-required body is in world.bodies at commit.
- A-R02-02: destination-required body remains in world.bodies after handover.
- A-R02-03: destination demand is retained until valid handover.
- A-R02-04: no false readiness or protected removal occurs.

Observe the actual membership, not only the collision state label.

Do not reject REMOVE_PENDING solely because of its name.

If a required body disappears before commit or during valid handover, report FAIL with exact reproduction.

No D or E2 fix is authorized.

If the state cannot be constructed through accepted interfaces, report the observability blocker before implementation authorization.

18. Browser integration matrix

Assigned to F1b.

ID| Preset| Population| LOD| Focus
BR01| PHONE_LOW| 40| Fixed| Boundary lifecycle
BR02| PHONE_LOW| 57| Auto| Mixed streaming
BR03| PHONE_MED| 40| Auto| LOD reversal
BR04| PHONE_MED| 57| Fixed| Destination sequence
BR05| TABLET_MED| 40| Fixed| Collision lifecycle
BR06| TABLET_MED| 57| Auto| Destination timeout
BR07| DESKTOP_HIGH| 40| Auto| Repeated lifecycle
BR08| DESKTOP_HIGH| 57| Fixed| Full teardown
BR09| PHONE_LOW| 60| Auto| Stress
BR10| TABLET_MED| 60| Auto| Stress
BR11| DESKTOP_HIGH| 120| Fixed| Stress
BR12| DESKTOP_HIGH| 120| Auto| Stress

Fixed values must follow the pre-start-approved allocation.

All 12 rows require recorded results.

All correctness assertions remain mandatory.

Stress capacity and performance metrics remain report-only.

Also execute normal-mode and offline regression cases.

Do not count browser results as replacement WS15/WS16 evidence.

19. F1-R01 — Deterministic save stabilization

Assigned to F1b.

Address the D-106 saveSame timing sensitivity without modifying the accepted E2 browser test.

Define equivalent initialization state through observed save stabilization:

1. Use isolated matched browser contexts.
2. Confirm the accepted initialization-ready condition.
3. Read and canonicalize the complete save.
4. Read the complete save again at a subsequent observation.
5. Require two consecutive canonicalized saves to be identical.
6. Record the stabilized complete save.

Use a bounded polling procedure.

The exact observation cadence and maximum wait must be confirmed during pre-start audit.

Do not use a fixed sleep as proof of initialization completion.

Canonicalization may normalize object-key ordering.

No field filtering, removal or arbitrary value normalization.

Compare complete stabilized saves at equivalent lifecycle points.

If stabilization does not occur within the approved bound, the mandatory check cannot PASS.

Required assertions:

- A-R01-01: complete save stabilizes.
- A-R01-02: equivalent initialization states are established.
- A-R01-03: complete stabilized save integrity is preserved.
- A-R01-04: no test-only persistent state exists.

20. WS17 — Console and rejection regression

Assigned to F1b.

Capture on HEAD:

- Browser console errors.
- pageerror events.
- Unhandled promise rejections.

Require zero unexplained errors in normal and active test sessions, including stress configurations.

For any proposed pre-existing error exception:

- Record its exact signature.
- Reproduce the same signature on BASE.
- Document the matching environment and scenario.
- Obtain Claude-review confirmation.

Do not require a full BASE browser matrix merely to prove the absence of errors on HEAD.

BASE comparison is required for claimed pre-existing signatures.

No broad suppression filters.

Assertion IDs:

- A-WS17-01: no new console errors.
- A-WS17-02: no unexplained page errors.
- A-WS17-03: no new unhandled rejections.
- A-WS17-04: any accepted existing signature has exact BASE evidence.

21. WS18 — Save compatibility

Assigned to F1b.

Test a fresh save and a representative existing save in isolated contexts.

Verify:

- Existing schema.
- Existing load and save behaviour.
- Preservation of representative values.
- Complete stabilized save comparison.
- No synthetic actor, fixture or E2 request persistence.
- No unauthorized persistent key.

Use no real user save data.

Assertion IDs:

- A-WS18-01: schema unchanged.
- A-WS18-02: representative values preserved.
- A-WS18-03: no test-only persistent keys.
- A-WS18-04: no synthetic state persisted.
- A-WS18-05: fresh and existing save cases pass.

Use the stabilization procedure in §19.

22. WS19 — Independent offline test

Assigned to F1b.

Do not reuse pwatest.py as an authoritative assertion suite.

The existing script lacks the required assertion structure.

Implement an independent Playwright offline check using isolated browser contexts and existing local hosting infrastructure.

Seven mandatory steps:

ID| Operation and assertion
A-WS19-01| Initial online load succeeds and the accepted ready state is reached
A-WS19-02| Service worker installs, activates and controls the page
A-WS19-03| Expected cache is ready; no unauthorized cache entries
A-WS19-04| Browser context is set offline and reload succeeds
A-WS19-05| Normal game initialization completes while offline
A-WS19-06| Representative save persists across offline reload
A-WS19-07| Network state is restored and the isolated context is cleaned up

Every step must have an executable assertion.

Use Playwright context.set_offline for offline simulation.

Validate cache entries against the accepted service-worker contract.

No service-worker or PRECACHE modifications.

No production deployment required.

Restore network state and clean up even on failure.

23. WS20 — Assertion and negative-control quality

Each hard-gate assertion must provide:

- Stable assertion ID.
- Case ID.
- Expected result.
- Observed result.
- Failure reason.
- Result classification.

Negative controls must trigger their designated assertion ID.

A generic exception, syntax error, import failure, unrelated assertion or timeout is not valid RED evidence.

Match the intended assertion ID using an anchored or token-bounded regexp.

For example, an expected A-VIS-01 failure must match that exact assertion token, not a substring of another ID.

Every negative control must first establish a valid positive control.

Do not modify accepted source files in the working tree.

24. WS21/WS22 — Independent integrity verification

C-F1-4 applies.

Both BASE_SHA and HEAD_SHA must be supplied explicitly.

Use full commit SHAs.

CI checkout must use fetch-depth: 0 or equivalent complete availability of the required commits.

Claude owns the authoritative integrity step.

The implementation PR's own test output cannot be the sole authority for its own diff.

Required independent operations:

- git diff --name-status between BASE_SHA and HEAD_SHA.
- SHA-256 of index.html at both commits.
- SHA-256 of sw.js at both commits.
- Verification of approved new-file scope.
- Verification that no unauthorized deletion, rename, symlink or substitution exists.
- Verification that world data, assets and WE-01/WE-02 artifacts are unchanged.

Assertion IDs:

- A-SCOPE-01: exact authorized file whitelist.
- A-SCOPE-02: no unauthorized deletion, rename or substitution.
- A-RUNTIME-01: index.html SHA-256 identical.
- A-RUNTIME-02: sw.js SHA-256 identical.
- A-WORLD-01: production world and asset content unchanged.
- A-WORLD-02: no synthetic fixture visibility in normal mode.
- A-WORLD-03: no synthetic collision bodies in normal mode.

Run the independent integrity step for both implementation PRs.

Also verify cumulative implementation changes against the original F1 design baseline, excluding only separately authorized Claude documentation and CI changes.

Claude must explicitly enumerate any such exclusions.

25. Negative-control matrix — C-F1-12

The following injection methods are proposed requirements.

Claude must confirm their feasibility against actual accepted interfaces before registration.

F1a: 25 negative controls

NC| Injected defect| Injection method| Expected assertion
NC01| Wrong fixture count| Mutated temporary fixture copy| A-FIX-01
NC02| Duplicate object ID| Mutated temporary fixture copy| A-FIX-02
NC03| Wrong owner chunk| Mutated temporary fixture copy| A-FIX-03
NC04| Duplicate committed visual| Synthetic observed attachment event| A-VIS-01
NC05| Stale visual commit| Synthetic stale completion| A-STALE-01
NC06| Blank replacement| Mutated temporary runtime copy| A-VIS-02
NC07| Unintended LOD switch| Mutated temporary runtime copy| A-LOD-01
NC08| Negative refcount| Synthetic resource event| A-RES-01
NC09| Disposal while referenced| Synthetic disposal event| A-RES-02
NC10| Retained resource leak| Mutated temporary runtime copy| A-RES-03
NC11| Duplicate collision body| Synthetic body insertion| A-COL-01
NC12| False world membership| Mutated temporary runtime copy| A-COL-02
NC13| Mutation during step| Synthetic instrumented step event| A-COL-03
NC14| Protected removal| Mutated temporary runtime copy| A-COL-04
NC15| Wrong scheduler priority| Mutated temporary runtime copy| A-SCH-01
NC16| Duplicate frame epoch| Synthetic frame event| A-SCH-02
NC17| Unready destination commit| Mutated temporary runtime copy| A-DST-01
NC18| Duplicate destination commit| Synthetic duplicate commit event| A-DST-02
NC19| Commit at deadline| Mutated temporary runtime copy| A-DST-03
NC20| Stale destination commit| Synthetic stale commit event| A-DST-04
NC21| Source mutation on timeout| Mutated temporary runtime copy| A-DST-05
NC22| Presentation not restored| Synthetic presentation fault| A-DST-06
NC23| Mission mutation| Synthetic adapter fault| A-DST-07
NC29| Missing mandatory case| Mutated report JSON| A-REP-01
NC30| Inconsistent PASS total| Mutated report JSON| A-REP-02

F1b: 5 negative controls

NC| Injected defect| Injection method| Expected assertion
NC24| New page error| Page-side throw| A-WS17-02
NC25| Unauthorized save key| Extra storage key in isolated context| A-WS18-03
NC26| Offline initialization failure| Isolated browser offline/cache fault| A-WS19-05
NC27| Unauthorized world change| Temporary worktree mutation| A-WORLD-01
NC28| Unauthorized file change| Temporary worktree mutation| A-SCOPE-01

For NC27/NC28, Claude independently validates the integrity-check mechanism.

Every NC must record:

- Injection method.
- Positive-control result.
- Expected assertion ID.
- Observed assertion ID.
- Matching regexp.
- Exit status or caught assertion evidence.
- RED or INVALID result.

Mutating an expected output without exercising its intended assertion is insufficient.

Synthetic event controls must exercise the same assertion path used by the positive test.

All 30 controls must be valid RED by final F1 completion.

26. Explicit gate-to-assertion mapping — C-F1-13

Gate| Phase| Required assertion IDs
G01 File whitelist| F1a + each PR| A-SCOPE-01, A-SCOPE-02
G02 Runtime identity| Both, Claude| A-RUNTIME-01, A-RUNTIME-02
G03 Canonical fixtures| F1a| A-FIX-01, A-FIX-02, A-FIX-03
G04 Determinism| F1a| A-DET-01 same-seed reproduction
G05 Configurations| F1a| A-MAT-01 all 32 configurations
G06 Seeds| F1a| A-MAT-02 all 96 runs; A-DET-02 distinct event orderings
G07 Scenarios| F1a| A-SCN-01 S01–S06 coverage; A-SCN-02 five valid F2 manifests
G08 Crossings/reversals| F1a| A-CNT-01 observed crossings; A-CNT-02 observed reversals
G09 Lifecycle cycles| F1a| A-CNT-03 completed cycles
G10 Stale events| F1a| A-CNT-04 processed stale events
G11 Hysteresis| F1a| A-CNT-05 observed oscillations; A-LOD-01
G12 Visual ownership| F1a| A-VIS-01
G13 Blank replacement| F1a| A-VIS-02
G14 Resource safety| F1a| A-RES-01, A-RES-02
G15 Resource baseline| F1a| A-RES-03
G16 Collision uniqueness| F1a| A-COL-01
G17 Collision readiness| F1a| A-COL-02, A-R02-01–04
G18 Collision safety| F1a| A-COL-03, A-COL-04
G19 Scheduler| F1a| A-SCH-01, A-SCH-02
G20 WS15| F1a| A-E2-01 subprocess success; A-E2-02 exact report; A-E2-03 WS15 counts
G21 WS16| F1a| A-E2-01, A-E2-02, A-E2-04 WS16 counts
G22 Destination correctness| F1a| A-DST-01–05, A-STALE-01
G23 Presentation/mission| F1a| A-DST-06, A-DST-07
G24 WS17| F1b| A-WS17-01–04
G25 WS18| F1b| A-WS18-01–05, A-R01-01–04
G26 WS19| F1b| A-WS19-01–07
G27 Negative controls| Split| A-NC-01 targeted RED evidence; A-NC-02 complete phase coverage
G28 WS21| F1b + Claude| A-WORLD-01–03
G29 WS22| Both, Claude| A-SCOPE-01, A-SCOPE-02
G30 Report validity| F1a profile and final profile| A-REP-01–04

Additional report assertions:

- A-REP-01: mandatory case completeness.
- A-REP-02: aggregate and verdict consistency.
- A-REP-03: identity, schema and finite numeric values.
- A-REP-04: phase-profile correctness.

Additional F1b integration assertions:

- A-BR-01: all BR01–BR12 executed.
- A-BR-02: mandatory correctness assertions pass.
- A-BR-03: complete teardown and browser cleanup.
- A-BR-04: timing classifications are valid.

All A-BR assertions are required for F1b acceptance.

The implementation must preserve these assertion IDs or obtain explicit approval for a traceable replacement before registration.

27. Timing and resource accounting

Distinguish:

- D simulated time.
- E2 injected monotonic deadline time.
- E1 accepted frame clock.
- Browser frame time.
- Actual wall time.

Preserve the E2 5,000 ms deadline.

Preserve accepted C2b interruption semantics.

Do not add a D-101 exception for F1.

Do not convert readiness, cleanup, ownership or save failures into INCONCLUSIVE.

Record available baseline, peak and final values for:

- Owned geometries.
- Owned materials.
- Owned textures.
- Owned meshes.
- Owned collision bodies and shapes.
- Pending requests.
- In-flight work.
- Retained resources.

Where available through accepted browser diagnostics, report actual renderer counters and frame-time measurements.

Do not invent unavailable measurements.

Do not equate renderer resource counts with GPU memory.

All provisional streaming CPU and resource budgets remain report-only under D-068.

The 32-body/128-shape SOFT reference is not a forced eviction limit.

28. Approved paired-measurement waiver — C-F1-5

28.1 Explicit Martin approval

Status: APPROVED BY MARTIN.

Approval timestamp: 2026-12-02 15:36 (UTC+8).

Exact approval:

「批准 C-F1-5：F1a 與 F1b 豁免重複物理及渲染配對量測，前提是 Runtime 完全一致，F2 完整量測要求不變。」

English interpretation:

Martin approves the exemption of F1a and F1b from repeated paired physics and rendering measurements, conditional on complete runtime identity. All F2 measurement requirements remain unchanged.

28.2 Rationale

F1a and F1b are LOW-risk, test-tool-only tasks.

Neither changes production runtime.

G02 requires independently verified byte identity for index.html and sw.js.

The rationale for the approved waiver is:

- No production execution path changes.
- Repeating paired measurements would primarily measure environmental noise.
- COLLAB §4.3 high-risk runtime implementation measurement requirements are not triggered by this restricted LOW-risk test-only scope.
- Martin has explicitly approved this task-specific exemption.

28.3 Waived requirements

Remove the proposed F1-specific requirements from v1.0 for:

- Physics median ratio <= 1.25.
- Paired body/shape/draw-call delta measurements.
- Rendered triangles delta = 0.

The exemption applies to both F1a and F1b.

28.4 Requirements that remain mandatory

The waiver does not remove:

- Independent BASE_SHA/HEAD_SHA verification.
- SHA-256 identity checks for index.html and sw.js.
- Production runtime, world-content and asset integrity.
- File-scope verification.
- AGENTS regression checks.
- All F1 correctness gates.
- All negative controls.
- Independent Claude-review verification.
- CI execution and verification.
- Existing predecessor measurement evidence.
- Active-session correctness assertions.
- F2 independent performance measurements.
- F2 device acceptance.
- Final WE-03 performance and benefit gates.

The waiver does not promote any provisional streaming budget into an approved budget.

28.5 Invalidating conditions

If runtime identity fails, the LOW-risk classification and waiver basis are invalid.

STOP rather than reclassifying or modifying runtime within F1.

No implementation PR with a runtime modification may rely on this exemption.

The waiver is task-specific and does not establish a general exemption for future Gemini Stage 3 tasks.

28.6 Governance

Claude must record Martin's explicit approval in DECISIONS.md during the authorized documentation process.

The C-F1-5 approval is resolved and does not require a second Martin approval.

However, the complete F1 v1.1 specification still requires Claude G0 re-check and Martin's final specification approval.

C-F1-5 approval alone does not authorize registration, implementation, merge or release.

29. Report schema and phase profiles

Reports must be written only under the OS temporary directory.

Required metadata:

- Schema version.
- Phase profile.
- BASE SHA.
- HEAD SHA.
- CACHE.
- Runtime fingerprints.
- Fixture fingerprints.
- Runner version.
- Environment.
- Browser version where applicable.
- Case IDs.
- Configuration.
- Seed.
- Observed event-order fingerprints.
- Expected and observed assertion results.
- Observed workload counts.
- Raw error events.
- Negative-control results.
- Teardown results.
- WS mapping.

Allowed case statuses:

- PASS.
- FAIL.
- INCONCLUSIVE.
- NOT_RUN.

F1a profile

Requires:

- All 96 smoke runs.
- S01–S06.
- Five schema-validated F2 manifests.
- F1-R02.
- Frozen E2 subprocess evidence.
- NC01–NC23 and NC29–NC30.
- Required F1a gate results.
- Claude's independent F1a integrity evidence.

F1b cases may be NOT_RUN.

Their NOT_RUN status must not block an otherwise complete F1a profile.

They must not be counted as PASS.

Full F1 profile

Requires:

- Accepted F1a evidence.
- BR01–BR12.
- S07/S08.
- F1-R01.
- WS17–WS19.
- NC24–NC28.
- Complete WS20–WS22 evidence.
- Claude's independent F1b and cumulative integrity verification.

No mandatory case may remain NOT_RUN.

The accepted F1a report validator must support both profiles before F1a acceptance.

F1b may supply compatible evidence but must not edit the validator.

Record the F1a and F1b commit identities separately.

Do not mislabel an F1a PASS as full F1 PASS.

30. Verdict rules

PASS:

All mandatory assertions for the selected phase profile pass.

FAIL:

Any mandatory correctness assertion fails, an unauthorized file changes, or a confirmed runtime defect is observed.

INCONCLUSIVE:

Evidence is insufficient because of a documented environmental or measurement limitation.

INCONCLUSIVE is not PASS.

Mandatory correctness evidence cannot be waived by this classification.

NOT_RUN:

The case has not executed.

Permitted for F1b-only cases in the F1a profile.

Blocks full F1 acceptance when applied to a mandatory case.

Stress capacity or provisional budget exceedance is report-only.

Stress correctness violations remain FAIL.

31. CI ownership

Claude-review owns:

- CI workflow creation.
- Test dependency configuration.
- Playwright 1.55.0 pin.
- Full-history checkout or equivalent BASE/HEAD availability.
- Independent diff and SHA-256 verification.
- Required check registration.
- Existing allowlist maintenance.
- Frozen-section verification.

F1a CI:

- Deterministic Node stress test.
- Frozen E2 subprocess test.
- F1a report validation.
- Independent scope/runtime integrity verification.

F1b CI:

- Browser integration and offline checks.
- WS17–WS19 assertions.
- F1b negative controls.
- Full report validation.
- Independent scope/runtime integrity verification.

Long-duration performance measurements remain outside deterministic CI timing gates.

No new D-101 exception.

Gemini may not modify CI.

32. Pre-start audit

Before F1a registration, Claude-review must:

1. Confirm D-107 on main.
2. Confirm Gemini Stage 3.
3. Complete G0 re-check.
4. Obtain Martin approval of v1.1.
5. Record Martin's already granted C-F1-5 approval of 2026-12-02 15:36 and confirm that the waiver conditions remain satisfied.
6. Confirm the sequential split and file ceilings.
7. Audit accepted interfaces, clocks and limits.
8. Confirm E2 page request API availability.
9. Confirm canonical fixture sources.
10. Confirm accepted fixed LOD values and allocation.
11. Confirm meaningful seed-driven input orderings.
12. Confirm observed workload allocation.
13. Confirm exact E2 report schema and regexp.
14. Confirm F1a negative-control feasibility.
15. Confirm F1-R02 observability.
16. Confirm both report profiles.
17. Run required BASE regressions.
18. Verify D-013 protection.
19. Confirm no other active implementation PR.
20. Register F1a and provide the exact implementation BASE SHA.

Before F1b registration:

1. Confirm F1a accepted by Martin.
2. Confirm accepted F1a files are frozen.
3. Confirm report compatibility.
4. Confirm all browser integration rows are feasible.
5. Confirm deterministic save stabilization procedure.
6. Confirm offline test infrastructure.
7. Confirm NC24–NC28 feasibility.
8. Confirm BASE_SHA/HEAD_SHA integrity protocol.
9. Confirm Playwright 1.55.0.
10. Confirm no new D-101 exception.
11. Verify D-013 and no other active implementation PR.
12. Register F1b and provide the exact implementation BASE SHA.

Proposed branches:

- gemini/T-018F1a-deterministic-stress
- gemini/T-018F1b-browser-regression

The design BASE is not necessarily either implementation BASE.

33. Independent review and acceptance

Claude-review must independently:

- Verify the exact implementation PR head.
- Verify authorized file scope.
- Verify runtime byte identity.
- Execute the relevant phase regression suite.
- Verify negative-control evidence.
- Inspect independent oracle logic.
- Validate reports.
- Confirm required CI results.

Do not rely solely on Gemini's self-reported PASS.

Preserve applicable COLLAB review-round governance.

Martin must explicitly authorize each merge and accept each subtask.

No runtime release or CACHE increment is required merely because test files are added.

Claude must document any separate release requirement before applying it.

34. F2 evidence package

Final F1 evidence includes:

- Validated F1a report.
- Validated full F1 report.
- 96 deterministic smoke-run results.
- 12 browser integration results.
- Canonical fixture fingerprints.
- Five schema-validated F2 scenario manifests.
- Frozen WS15/WS16 subprocess evidence.
- WS17–WS22 results.
- All 30 targeted negative-control results.
- Independent scope and runtime integrity evidence.
- Reproducible test commands.
- Known limitations.
- Any unresolved findings.

F2 remains responsible for:

- WS23 independent final performance verification.
- WS24 Martin device acceptance.
- WS27 complete CI verification.
- WS28 complete regression verification.
- Final series acceptance.

No claim that WE-03 is complete through F1.

35. Stop conditions

STOP if:

- Runtime modification becomes necessary.
- An accepted interface cannot support a required assertion.
- Canonical fixture data must be changed.
- A predecessor correctness defect is discovered.
- A negative control cannot target its designated assertion.
- An independent verification requirement cannot be satisfied.
- A mandatory case remains incomplete.
- Save or offline behaviour regresses.
- File scope or line ceilings are exceeded.
- Required approval is missing.
- A parallel implementation PR would be required.

Report exact reproduction, affected subsystem and evidence.

Do not repair accepted runtime within F1.

36. Completion definitions

F1a Done

- Approved F1a scope implemented.
- All 96 smoke runs pass.
- Observed workload minimums satisfied.
- Five F2 manifests schema-validated.
- Frozen WS15/WS16 test executed successfully.
- F1-R02 passes.
- NC01–NC23 and NC29–NC30 valid RED.
- F1a report profile passes.
- Independent scope/runtime checks pass.
- Claude-review approves exact head.
- CI passes.
- Martin authorizes merge and explicitly accepts F1a.

F1b Done

- F1a accepted.
- Only authorized new browser test file added.
- BR01–BR12 correctness passes.
- WS17–WS19 pass.
- F1-R01 passes.
- NC24–NC28 valid RED.
- WS21/WS22 independently verified.
- Full report profile passes.
- Claude-review approves exact head.
- CI passes.
- Martin authorizes merge and explicitly accepts F1b.

Parent F1 Done

Both subtasks accepted, all 30 negative controls valid RED, all F1-G01–G30 satisfied, and WS17–WS22 complete.

F1 acceptance does not authorize F2 or production migration.

Appendix A — G0 condition traceability

Condition| Incorporated in
C-F1-1| §§4–5, 29, 31–36
C-F1-2| §14, G20/G21
C-F1-3| §22
C-F1-4| §§20, 24, 31
C-F1-5| §28, explicitly approved by Martin 2026-12-02 15:36
C-F1-6| §9
C-F1-7| §§7, 18, 32
C-F1-8| §12
C-F1-9| §§8, 18, 30
C-F1-10| §17
C-F1-11| §19
C-F1-12| §§23, 25
C-F1-13| §§5, 26, 29
C-F1-14| §§10, 27, 31–32

Appendix B — Revision and verification disclosures

This document reproduces the complete previously issued T-018F1 v1.1 specification, including all 37 numbered sections (0–36), tables, scenario definitions, negative controls and acceptance gates.

The following changes incorporate Martin's subsequent explicit approval of C-F1-5:

Location| Change
§0| C-F1-5 approval status updated
§28| Pending waiver replaced with approved waiver and binding conditions
§32, item 5| Require recording the existing approval rather than requesting it again
Appendix A| C-F1-5 traceability updated

No additional implementation scope, file allowance, runtime allowance or acceptance-budget relaxation is introduced.

The following proposed design details remain subject to Claude's G0 re-check:

- Fixed LOD0/LOD1/LOD2 allocation across the three seeds.
- Four additional observed reversals to preserve the original 100-reversal minimum.
- Exact feasibility of each negative-control injection.
- Exact accepted E2 subprocess JSON report schema and regexp compatibility.
- Availability of accepted interfaces required by the cross-system scenarios.
- F1-R02 observability.
- Deterministic save stabilization polling cadence and maximum wait.

ChatGPT has not executed the proposed F1 tests or independently established that all proposed test interfaces are sufficient.

ChatGPT has not modified the repository, registered F1a/F1b or authorized implementation.

The complete specification is supplied directly in this message to resolve the previous transmission failure.

Appendix C — HANDOFF ChatGPT -> Claude

HANDOFF ChatGPT -> Claude

Task: T-018F1 — WE-03F1 Cross-System Stress Test Fixtures, Spec v1.1 G0 re-check.

Base commit: 16c84fefc9d5d9b24e0b97b0a34567594bec24af

CACHE: vh-2026-12-02-02

Implementer: Gemini Antigravity, Stage 3, selected by Martin.

Reviewer: Claude-review.

Risk: LOW.

Volume: LARGE, split sequentially.

Classification: Class A, test-tool-only.

Runtime allowance: zero.

Read: COLLAB.md v3.7, TASKS.md, DECISIONS.md, AGENTS.md, specs/TEMPLATE.md, WE-03 series specifications, accepted predecessor specifications, D-013/D-026/D-029/D-068/D-071/D-087/D-098–D-107.

Context: E2 is accepted under D-107. F1 v1.0 received APPROVE WITH CONDITIONS. ChatGPT has issued a complete replacement v1.1 incorporating C-F1-1 through C-F1-14.

Context: F1 is now split into sequential F1a (Node only, 1,050 lines) and F1b (browser only, 600 lines). One implementation PR at a time. F1b depends on Martin's acceptance of F1a.

Context: Martin explicitly approved C-F1-5 on 2026-12-02 at 15:36 (UTC+8). Both F1a and F1b are exempt from repeated paired physics/render measurements, conditional on complete runtime identity. F2 full measurement requirements remain unchanged.

Deliverable: Perform G0 re-check of the complete v1.1 specification supplied directly in this message.

Verify:

1. All C-F1-1 through C-F1-14 are correctly incorporated.
2. F1a/F1b boundaries and file ceilings are enforceable.
3. F1a profile permits F1b NOT_RUN without falsely reporting full F1 PASS.
4. Frozen E2 test executes unmodified as a subprocess.
5. Exact E2 report regexp and actual JSON schema are validated against the frozen source.
6. WS15/WS16 are not reimplemented.
7. All 96 smoke runs contain meaningful seed-driven event ordering.
8. Fixed LOD allocation provides meaningful coverage.
9. Workload counts derive from observed events.
10. Confirm the additional four reversals proposed to preserve the original 100-reversal minimum.
11. All 60/120 correctness assertions remain hard gates.
12. F1-R02 verifies actual world.bodies membership at commit and after handover.
13. F1-R01 compares complete stabilized saves without field filtering.
14. Offline assertions A-WS19-01 through A-WS19-07 are executable.
15. Each negative control targets its specified assertion ID.
16. Every F1-G gate maps to explicit executable assertion IDs.
17. BASE_SHA/HEAD_SHA integrity verification is independently owned by Claude.
18. Reports and mutated copies reside only under the OS temporary directory.
19. E2 request API, clocks and accepted limits are audited.
20. Playwright remains pinned to 1.55.0; no new D-101 exception.
21. F2 measurement and acceptance responsibilities remain unchanged.

Additionally, verify that the approved C-F1-5 waiver is consistently reflected in §§0, 28, 32 and Appendix A.

Record Martin's exact C-F1-5 approval in the authorized DECISIONS.md documentation process.

Return APPROVE, APPROVE WITH CONDITIONS or CHANGES REQUESTED.

Record any remaining binding addenda explicitly.

Do not register or authorize implementation before Martin approves the final specification.

C-F1-5 is already explicitly approved; do not request duplicate approval of that individual condition.

After final specification approval, perform the F1a pre-start audit and registration only.

F1b must wait for F1a acceptance.

SPEC: Complete T-018F1 Spec v1.1 — WE-03F1 Cross-System Stress Test Fixtures, supplied directly in this message, including §§0–36 and Appendices A–C.

Suggested repository path:

specs/T-018F1-spec-v1.1.md

Transmission confirmation: The complete specification begins with "T-018F1 Spec v1.1" and terminates with the END OF SPEC line below. No external attachment is required.

END OF HANDOFF.

END OF SPEC — T-018F1 v1.1 — G0 RE-CHECK REQUIRED; C-F1-5 APPROVED BY MARTIN 2026-12-02 15:36; REGISTRATION AND IMPLEMENTATION NOT AUTHORIZED.