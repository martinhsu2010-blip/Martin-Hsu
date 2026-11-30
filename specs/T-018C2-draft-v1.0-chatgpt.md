# T-018C2 — Synthetic Prototypes, Test Loader & Replay Driver Spec v1.0

Project: VICE HORIZON VI
Series: WE-03 C+ Hybrid World Streaming Architecture
Status: DRAFT — Pending Claude G0 and Martin approval
Author: ChatGPT
Owner: Claude
Implementer: Gemini / Antigravity Stage 3
Reviewer: Claude
Design reviewer: ChatGPT
Risk: HIGH
Volume: SMALL
Priority: P1
Dependencies: T-018A1, T-018A2, T-018B, T-018C1

## 1. Source of truth and baseline

Repository:
martinhsu2010-blip/Martin-Hsu

Design BASE:
611066c976e9476f3674e47e966eb94cab1666a0

Current CACHE:
vh-2026-11-30-01

Required reading:

- COLLAB.md v3.6
- AGENTS.md
- TASKS.md
- DECISIONS.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/T-018A2-spec-v1.1.md
- specs/T-018B-spec-v1.1.md
- specs/T-018C1-spec-v1.1.md
- specs/T-018C1-g0-review-v1.0.md
- specs/we03/fixture_plan.json
- specs/we03/a1_findings.md
- specs/we03/proposed_budgets.json
- specs/we02/district_plan.json

Binding decisions include D-013, D-021, D-026, D-027, D-029 and D-065..D-080.

The final implementation BASE must be confirmed by Claude after registration, device evidence completion and test-lock maintenance.

## 2. Implementer selection

Martin selected option B: Gemini Stage 3 under D-071.

Routing justification:

- Gemini implemented the accepted B and C1 systems.
- C2 contains deterministic asset generation and fixture construction.
- The workload benefits from continuity with the existing registry implementations.
- Independent tests can verify fixture identity, asset ownership, rendering and cleanup.

However, C2 is HIGH risk because it introduces the first runtime-active test path.

COLLAB section 4.3 applies in full.

Previous successful tasks do not waive C2's independent review or pre-start gates.

The selection applies to T-018C2 only.

## 3. Mandatory device baseline before implementation

D-080 requires all nine device cells before C2 starts.

Device matrix:

1. S26 Ultra / PHONE_LOW / CBD day.
2. S26 Ultra / PHONE_LOW / CBD night.
3. S26 Ultra / PHONE_LOW / Suburbs.
4. S26 Ultra / PHONE_MED / CBD day.
5. S26 Ultra / PHONE_MED / CBD night.
6. S26 Ultra / PHONE_MED / Suburbs.
7. Tab S11 / TABLET_MED / CBD day.
8. Tab S11 / TABLET_MED / CBD night.
9. Tab S11 / TABLET_MED / Suburbs.

Cell 4 is a required re-measurement, not a previously completed C1 baseline.

Use the current release and A2 diagnostic procedure:

- ?fps=1
- Manually fixed preset.
- Fixed fpsCap.
- Three valid MEASURE windows per cell, following A2-C12/C15.
- Record observed timeOfDay.
- Record player position and movement state.
- Record resScale, viewport, display refresh rate and CACHE.
- Record available thermal and device-state information.
- Preserve raw evidence.

B4:

Average FPS must be at least 97% of the configured cap.

At 30 FPS cap, the threshold is 29.1 FPS.

P95 and P99 targets retain their existing governance classifications.

Do not count COLD or interrupted windows as completed MEASURE evidence.

Claude must review and record the nine-cell results before issuing the implementation start prompt.

Missing or invalid device evidence is a pre-start blocker.

No automatic waiver.

## 4. Objectives

Deliver:

1. Four deterministic synthetic residential prototypes.
2. Three static LOD representations per prototype.
3. Shared registry-owned geometry, materials and textures.
4. Exact 40/57/60/120-object fixture sets.
5. Explicit test-only activation.
6. All-resident visual reference mode.
7. Deterministic replay driver.
8. Isolated test observation and destination switching.
9. Safe complete fixture teardown.
10. Independent automated tests.

## 5. Non-goals

Do not implement:

- Dynamic chunk loading or unloading.
- Automatic LOD switching.
- LOD hysteresis.
- Collision streaming.
- New fixture collision bodies.
- Predictive streaming.
- Production fast-travel readiness.
- HLOD runtime.
- Production residential construction.
- Existing-world migration.
- New roads or terrain.
- Production building art.
- Changes to vehicle handling.
- Changes to traffic or police.
- Changes to missions or save schema.
- Changes to normal game camera behaviour.

C3, C4, D, E1, E2, F1 and F2 remain unauthorized.

## 6. File allowlist and ceilings

Allowed:

- index.html
- tools/test/we03_c2_fixture_check.mjs
- tools/test/we03_c2_browser_check.py

Production ceiling:

500 added plus changed lines in index.html.

Proposed combined test ceiling:

1,000 lines.

The test ceiling requires G0 review and Martin approval.

Report forecast size at approximately 250 production lines and 650 test lines.

STOP if the forecast exceeds either approved ceiling.

Do not compress code or remove required tests to satisfy limits.

Forbidden:

- sw.js
- manifest.webmanifest
- Existing tests
- .github/
- Collaboration documents
- specs/
- tools/we01/
- tools/we02/
- tools/we03/
- Binary assets
- New runtime JavaScript files
- New external dependencies

Claude handles documentation, test-lock maintenance and CI separately.

## 7. Runtime section and API

Proposed section:

WE03C2-FIXTURE BEGIN

WE03C2-FIXTURE END

Proposed independent API:

window.__VH.we03c2

Preserve:

- __VH.we03
- __VH.we03c1
- __VH.diag

Do not mutate the existing frozen API objects.

Do not modify B or C1 implementation blocks.

Use their actual accepted public APIs.

Do not invent unsupported methods.

The new API must provide read-only fixture diagnostics and explicitly gated test operations.

Claude must confirm exact API exposure and initialization placement during G0.

Any required integration outside the C2 section must be individually listed, justified and protected by an exact-diff regression test.

No unrestricted exception to outside-block identity.

## 8. Test activation

Proposed URL contract:

- ?we03test=40
- ?we03test=57
- ?we03test=60
- ?we03test=120

Optional static LOD selector:

- we03lod=0
- we03lod=1
- we03lod=2

Default test LOD: 2.

The selected LOD remains fixed until explicitly changed by the test harness.

No automatic LOD controller.

The existing fps=1 parameter remains independently usable.

Example:

?we03test=57&we03lod=1&fps=1

Missing, invalid, duplicated or conflicting fixture parameters must fail closed.

Do not silently select a different fixture count.

Normal mode must not create a registry instance, generate a texture, allocate fixture geometry, start replay or attach a fixture group.

Normal mode must not expose active fixture operations.

Test flags must not persist in localStorage or vh_save.

Reloading without the test flag returns to normal mode.

## 9. Preset compatibility

Initial test presets:

- PHONE_LOW
- PHONE_MED
- TABLET_MED
- DESKTOP_HIGH

Other seven existing presets remain unsupported for this test path until their mapping is approved.

Do not silently substitute a nearby preset.

Unsupported preset activation must fail closed with an identifiable test diagnostic.

Do not change the user's selected preset automatically.

Changing to an unsupported preset during an active fixture session must stop the replay and safely deactivate the fixture.

Claude must review whether this can be achieved without adding an unapproved per-frame hook.

## 10. Canonical fixture source

Source:

specs/we03/fixture_plan.json

Schema:

we03-fixture-plan-v1

Seed:

20261128

Use the accepted A1 fixture data verbatim in meaning.

The runtime representation may be compact, but must preserve:

- Object ID.
- Prototype ID.
- Region.
- Classification.
- Phase.
- Bounds.
- Owner chunk.
- Coverage chunks.
- Set membership.
- Replay scenario definitions.
- GLOBAL_STRESS_ONLY exceptions.

Do not generate a new random layout.

Do not relocate objects silently.

No runtime network fetch of the JSON.

No new runtime files.

Use a deterministic embedded representation within the approved C2 section.

Node tests must independently compare the embedded representation against the canonical JSON at the approved BASE.

Do not use the embedded representation as its own expected-result oracle.

## 11. Fixture composition

Required exact counts:

40 objects:
R01 = 9
R02 = 5
R05 = 22
R08 = 4

57 objects:
R01 = 12
R02 = 7
R05 = 33
R08 = 5

60 objects:
R01 = 13
R02 = 7
R05 = 34
R08 = 6

120 objects:
R01 = 26
R02 = 14
R05 = 68
R08 = 12

Set membership must match fixture_plan.json exactly.

The 40/57/60/120 sets must retain their accepted nesting relationship.

No duplicate object IDs.

No duplicate visual instances for cross-chunk coverage.

Do not confuse residential building counts with housing-unit counts.

## 12. Land and planning constraints

All C2 objects are test representations.

WE02_PARCEL records represent planned parcels, not completed construction.

SYNTHETIC_ONLY objects are not legal parcels, road-access evidence or construction evidence.

Preserve D-066:

- B3 density test remains INCONCLUSIVE.
- GLOBAL_STRESS_ONLY fallback remains binding.
- WE-01 land restrictions are unchanged.

The 60-object fixture includes:

- SYN_B3_R01_001
- SYN_B3_R05_001
- SYN_B1_R08_001

The B1 fallback must not be relabelled as a B3 building.

Preserve all 120-object region exceptions in the canonical fixture.

Do not modify district_plan.json.

Do not claim that 60 or 120 legal houses are feasible.

## 13. Placement and terrain

Use canonical object bounds.

Visual placement must be derived from the accepted footprint centre.

Building geometry must fit within its associated footprint.

Use the existing read-only terrain-height function.

Do not flatten, excavate or modify terrain.

Preserve Site A protection:

X [-561, -441]
Z [-831, -753]

Preserve the accepted beach exclusion:

X [225, 465]
Z [-1100, 1100]

Check fixture bounds against:

- Other fixture bounds.
- Protected Site A bounds.
- Applicable road corridors.
- Existing buildings.
- Existing static collision inventory.
- Terrain support conditions.

A1's proposed terrain thresholds:

Maximum height span = 1.5 m.
Minimum height = -0.1 m.

These remain proposed fixture limits, not construction standards.

Claude must verify their application against the canonical A1 dataset and current terrain.

If a canonical object conflicts with current terrain or existing world geometry, report its exact ID and evidence.

Do not move, omit or replace it to manufacture a PASS.

STOP for unresolved placement conflicts.

## 14. Synthetic prototype design

Create four visually distinguishable synthetic residential prototypes.

Proposed visual direction:

R01:
Medium-to-large modern residence, layered horizontal volumes.

R02:
Larger residence, multiple major volumes and terraces.

R05:
Compact low-rise residence, simple massing.

R08:
Medium residential building with a distinguishable upper storey.

These are engineering test assets, not final architectural designs.

Use simple deterministic procedural geometry.

Maintain consistent scale and silhouette across LODs.

Avoid expensive transparent materials, dynamic reflections or custom shader systems.

Do not use Higgsfield assets, downloaded models or external textures in this task.

Final residential art belongs to a separately approved later task.

## 15. Static LOD asset contract

Per-prototype triangle ceilings:

R01:
LOD0 = 12,000
LOD1 = 3,000
LOD2 = 300

R02:
LOD0 = 20,000
LOD1 = 5,000
LOD2 = 600

R05:
LOD0 = 5,000
LOD1 = 1,200
LOD2 = 150

R08:
LOD0 = 8,000
LOD1 = 2,000
LOD2 = 240

These are existing provisional asset ceilings.

They are not measured frame-triangle budgets.

Require:

- LOD0 triangles > LOD1 triangles > LOD2 triangles.
- All representations are nonempty.
- Stable origin and footprint.
- Consistent orientation.
- No invalid vertices or indices.
- No duplicated faces added solely to inflate workload.

Proposed visual consistency limits:

- Horizontal bounds deviation between LODs: <= 0.25 m.
- Roof-height deviation: <= 0.5 m.

Claude must review these tolerances and prototype dimensions.

Report actual triangle counts.

Do not claim that a low-complexity fixture represents maximum-budget production art.

## 16. Stress-load fidelity

C2 must distinguish:

- Actual synthetic asset complexity.
- Provisional maximum asset complexity.
- Actual renderer draw triangles.
- Analytic all-resident triangle totals.

Do not add invisible geometry or degenerate triangles to meet a numeric target.

If the generated prototypes are substantially lighter than the provisional budget, report the coverage gap.

Claude must decide whether the fixture is sufficient for later performance comparisons or requires a separately approved representative-complexity fixture.

The same actual asset revision must be used for later Control A and Candidate C+ comparisons.

## 17. Texture and material contract

Per prototype:

- At most one 1024 × 1024 RGBA8 base atlas.
- At most one 512 × 512 R8 night mask.
- At most three shared materials.

Create textures procedurally.

No per-house texture generation.

No external network resources.

Use deterministic texture content.

Validate actual texture format, dimensions, mipmap policy and renderer support.

Do not silently substitute RGBA8 for R8 while reporting R8 memory estimates.

If R8 is unsupported on a required device, STOP and submit a compatibility proposal.

The mask is a test asset.

No production day/night shader changes are authorized.

If the mask is allocated but not sampled by the material, report that limitation and distinguish CPU allocation from verified GPU upload.

## 18. Texture residency

Following series N6:

Create the shared atlas and mask resources during explicit fixture initialization.

Keep them resident for the fixture session through explicit registry handles.

Do not recreate them per building or per LOD.

No texture creation during replay steps.

Do not claim a texture upload is complete merely because its JavaScript object exists.

Verify renderer use or an approved explicit initialization path.

Measure initialization and first-render costs separately.

Release session residency handles only after dependent fixture meshes and materials are removed.

## 19. Asset Registry integration

Use the accepted C1 registry ownership-by-minting contract.

No borrowed resources.

No direct dispose of C1-owned resources by C2.

Use stable resource keys based on prototype, asset revision, LOD and descriptor compatibility.

Do not include per-house object IDs in shared resource keys.

Every acquired handle must have one recorded owner and exactly one release.

C2 must not mutate shared geometry, materials or textures after publication.

Maintain instance-specific transforms outside shared resource objects.

Use consistent cache policy for each resource key.

Default cache budget remains zero.

Do not fix C1 N-1 or N-2 in this task.

Use a monotonic clock and consistent cache policies to avoid triggering the known limitations.

Carry both notes to C3.

## 20. Chunk Registry integration

Use accepted B public APIs.

Register each canonical object once.

Preserve:

- Unique owner chunk.
- Coverage chunks.
- Prototype ID.
- Bounds.
- Existing state-transition contract.

Do not modify copied B records and assume canonical mutation.

Keep any C2-specific mesh/handle association in a separate fixture-session table.

Do not introduce a new canonical resource_handles mutation API.

C3 will define authoritative visual lifecycle integration.

C2 must not implement streaming generation-token logic beyond the minimal fixture-session invalidation needed for safe initialization and teardown.

## 21. All-resident visual reference

C2 provides an all-resident visual fixture reference.

All objects in the selected set have one visual representation at the selected fixed LOD.

The reference must share assets through C1.

Do not create an intentionally inefficient reference implementation.

Do not instantiate duplicate assets to exaggerate future streaming benefits.

All-resident visual reference is not yet the complete Control A:

- No collision fixture bodies exist in C2.
- No dynamic LOD policy exists in C2.
- No final streaming-benefit gate may be evaluated.

Full Control A equivalence is established in later approved tasks.

## 22. Fixture scene isolation

All synthetic visual objects belong to a dedicated test-only group.

Proposed name:

we03_c2_fixture

The group must be distinguishable from existing WORLD and Site A content.

Do not insert fixture objects into existing production batching or collision-generation lists.

Do not modify existing object visibility.

No fixture shadows or additional render passes unless explicitly approved in G0.

Use one fixed shadow policy for all compared fixture runs.

Report the policy.

Normal mode:

Fixture group count = 0.
Fixture meshes = 0.
Fixture resource instances = 0.
Fixture physics bodies = 0.
Fixture physics shapes = 0.

Test mode:

Fixture physics bodies = 0.
Fixture physics shapes = 0.

C2 is a visual-only fixture.

Do not claim collision readiness or traversable new residential districts.

## 23. Initialization contract

Initialization states:

OFF
INITIALIZING
READY
FAILED
TEARING_DOWN

These are fixture-session states, not replacements for B's chunk lifecycle.

Initialization must:

1. Validate explicit test activation.
2. Validate fixture set and preset.
3. Validate canonical fixture data.
4. Create isolated registry instances.
5. Acquire shared resources.
6. Build fixture visual instances.
7. Attach the completed group.
8. Publish READY diagnostics.

Do not publish READY while required resources or visual instances are missing.

A partially initialized fixture must not remain attached to the scene.

Avoid unbounded synchronous construction.

Proposed approach:

Build in bounded batches before attaching the complete group.

Maximum proposed batch: eight object instances.

Record initialization work durations.

The batch limit is a proposed C2 implementation constraint, not an approved streaming CPU budget.

Claude must verify scheduling and cancellation feasibility within the 500-line ceiling.

## 24. Initialization failure and cancellation

If asset creation, validation or fixture construction fails:

- Stop further fixture creation.
- Remove any partially attached fixture content.
- Release all successfully acquired handles.
- Clear fixture-owned caches.
- Preserve existing game resources.
- Report an identifiable error.
- Return to a safe OFF or FAILED state.

Do not automatically retry indefinitely.

A stale initialization completion after cancellation must not attach a fixture group.

Use a minimal session identity or cancellation guard.

C3 owns full asynchronous chunk lifecycle and retry policy.

## 25. Deterministic replay driver

Use the six canonical A1 replay scenarios.

S1_B1_border_sweep:
84 seconds.
12 m/s.
Waypoints:
(-10,1024) → (490,1024) → (-10,1024).

S2_B2_reversal:
80 seconds.
15 m/s.
Waypoints:
(-1000,945) → (-400,945) → (-1000,945).

S3_B3_diagonal:
80 seconds.
8 m/s.
Waypoints:
(-740,-910) → (-240,-510).

S4_far_view_avenue:
100 seconds.
6 m/s.
Waypoints:
(0,-100) → (0,-700).

S5_destination_switch:
60 seconds.
20-second holds.
Stops:
(240,1080) → (-490,-710) → (-700,945).

S6_high_speed_pass:
78 seconds.
68 m/s.
Waypoints:
(0,-880) → (0,880) → (0,-880) → (0,880).

All scenarios are virtual game-world measurement paths.

They are not validated roads or real-world driving routes.

Do not alter the canonical coordinates, durations or nominal speeds.

## 26. Replay time semantics

Use simulation time independent of render FPS.

Proposed deterministic reference sampling interval:

1/60 second.

Interpolate by travelled segment distance at the declared speed.

Clamp to the final waypoint when the path ends before its declared duration.

Hold the final position for the remaining duration.

If a declared duration ends before the full path can be traversed, report the mismatch rather than silently changing the speed.

Claude must independently verify the duration and endpoint arithmetic for all six scenarios.

S5 holds use half-open intervals:

[0,20)
[20,40)
[40,60]

At completion, retain the final observation position until replay teardown.

Replay must not depend on Math.random(), wall-clock scheduling jitter or current vehicle speed.

The same simulation timestamp must produce the same observation position.

## 27. Replay observation and test teleport

Use an isolated test observation path.

Preferred design:

Drive a test camera or virtual observation position rather than the production player vehicle.

S5 switches the test observation destination.

Do not use the production fast-travel menu.

Do not add production FAST_TRAVEL entries.

Do not call normal teleportTo in a way that resets missions, delivery jobs, stunt state or saves.

Do not move production physics bodies merely to collect visual replay data.

If the existing renderer requires an actual camera override, Claude must approve the exact reversible integration point.

The test observation position must be exposed for later C3/D/E1 test consumers.

This does not authorize actual player destination readiness.

If the binding series requirement for test-only teleport cannot be satisfied through isolated observation switching, STOP and return the design to G0.

Do not expand into production teleport logic.

## 28. Camera and replay isolation

Replay activation requires a READY fixture.

Normal gameplay input must not silently control the test observation path.

Replay must have explicit start, stop and reset operations.

Starting a second replay must stop or reject the previous one deterministically.

Only one replay may be active.

Stopping replay must restore any temporary camera state.

No persistent camera preference changes.

No changes to production camera interpolation or vehicle controls.

If replay changes any temporary game state, document and verify its restoration.

Do not disable normal game systems merely to improve measured performance.

## 29. Save isolation

No new save fields.

No new localStorage keys.

Do not serialize fixture objects, registry handles, replay state or test camera coordinates.

Test observation movement must not change persisted player position.

Normal save behaviour must remain unchanged.

Do not globally disable saving to hide a fixture integration defect.

Use isolated browser contexts for automated fixture tests.

Compare existing save schema and relevant state before and after fixture activation, replay and teardown.

Distinguish ordinary game progression from fixture-caused changes.

## 30. Fixture teardown

Teardown must:

1. Stop replay.
2. Invalidate pending fixture initialization.
3. Remove the dedicated fixture group.
4. Release all per-instance resource handles.
5. Release session residency handles.
6. Collect eligible resources.
7. Clear fixture caches.
8. Shut down the isolated registry.
9. Restore temporary observation state.
10. Return to OFF.

No direct disposal of shared C1 resources.

No force-dispose-all.

No production scene traversal for disposal.

Cleanup must satisfy the existing five-second resource contract.

A failed disposal must remain visible in diagnostics and fail the test.

After teardown:

Fixture groups = 0.
Fixture meshes = 0.
Fixture registry records = 0.
Fixture handles = 0.
Fixture dependency handles = 0.
Fixture cached resources = 0.
Fixture geometry/texture estimates = 0.

Existing world resources remain untouched.

## 31. Diagnostics

Expose a read-only snapshot containing:

- Activation state.
- Fixture count.
- Fixture seed.
- Asset revision.
- Fixed LOD.
- Object counts by prototype.
- Object counts by classification.
- Registered object count.
- Owner and coverage chunk counts.
- Fixture mesh count.
- Geometry/material/texture record counts.
- Active handles.
- Dependency handles.
- Estimated resource bytes.
- Actual asset triangle counts.
- Analytic resident triangle total.
- Initialization duration.
- First-render evidence.
- Current replay name.
- Simulation timestamp.
- Observation position.
- Replay completion state.
- Error and cancellation counters.
- Cleanup result.

Do not modify the A2 HUD.

Do not expose mutable internal collections.

No diagnostic per-frame allocations in normal mode.

## 32. Normal-mode regression

WS26 is the primary C2 acceptance gate.

Without a valid test flag:

Added fixture meshes = 0.
Added draw calls = 0.
Added rendered triangles = 0.
Added geometry resources = 0.
Added material resources = 0.
Added texture resources = 0.
Added bodies = 0.
Added shapes = 0.
Added localStorage keys = 0.
Added network dependencies = 0.
Added registry instances = 0.
Added replay work = 0.

No fixture-generated console errors.

No unhandled rejection.

Any approved activation branch must exit before fixture allocation or construction.

No fixture objects may appear in normal play after reloading without the flag.

## 33. Deterministic acceptance gates

C2-G01:
Canonical fixture data matches approved A1 JSON.

C2-G02:
Exact 40/57/60/120 set membership and composition.

C2-G03:
Zero duplicate IDs and duplicate visual instances.

C2-G04:
Owner and coverage chunks match accepted B results.

C2-G05:
No fixture bounds overlap.

C2-G06:
Protected-region and existing-world checks pass.

C2-G07:
All twelve prototype/LOD representations valid.

C2-G08:
Triangle ceilings and LOD ordering satisfied.

C2-G09:
LOD footprint and height consistency.

C2-G10:
Shared resources reused by identity.

C2-G11:
Texture dimensions, formats and memory estimates correct.

C2-G12:
No per-house atlas creation.

C2-G13:
Invalid activation flags fail closed.

C2-G14:
Unsupported presets fail closed.

C2-G15:
Fixture READY only after complete initialization.

C2-G16:
Injected initialization failure rolls back resources.

C2-G17:
Cancelled initialization cannot attach stale content.

C2-G18:
All six replay paths match independent arithmetic.

C2-G19:
Replay positions independent of render FPS.

C2-G20:
Destination observation switching preserves production state.

C2-G21:
Repeated activation rejected or safely serialized.

C2-G22:
Teardown restores all fixture-owned counters.

C2-G23:
Normal-mode structural regression passes.

C2-G24:
Existing B/C1/A2 APIs and tests remain valid.

C2-G25:
Save and offline behaviour unchanged.

C2-G26:
120-object visual stress fixture completes without crash or persistent resource growth.

## 34. Repeated-cycle tests

Proposed minimum:

100 deterministic registry/fixture lifecycle cycles in Node.

At least 20 real browser activation/teardown cycles using the 40-object fixture.

At least three complete real browser cycles for each of 57, 60 and 120 objects.

Run the six replay scenarios against the canonical 60-object visual fixture.

Use deterministic accelerated simulation for CI.

Claude separately runs real-time replay measurements where needed.

After each cycle, fixture-owned resource counts must return to baseline.

Do not substitute page reload for actual teardown.

These are early integration checks.

They do not replace the later full WS11 visual-streaming lifecycle gate.

## 35. Negative controls

At least 24 identifiable mutations:

NC01: Change a canonical object ID.
NC02: Change fixture set membership.
NC03: Duplicate an object.
NC04: Duplicate a cross-chunk visual instance.
NC05: Change owner chunk.
NC06: Move an object into a protected region.
NC07: Exceed a prototype triangle ceiling.
NC08: Reverse LOD complexity ordering.
NC09: Introduce incompatible LOD bounds.
NC10: Create per-house geometry.
NC11: Create per-house texture.
NC12: Misreport R8 as RGBA8 or vice versa.
NC13: Enable fixture without the URL flag.
NC14: Accept unsupported fixture count.
NC15: Accept unsupported preset.
NC16: Publish READY before construction completes.
NC17: Leak a handle after initialization failure.
NC18: Attach a stale cancelled fixture.
NC19: Advance replay by rendered-frame count.
NC20: Alter a canonical replay endpoint.
NC21: Mutate production player or mission state.
NC22: Skip fixture group removal.
NC23: Skip release of a session residency handle.
NC24: Persist a fixture flag or replay state.

Each mutation must fail its intended independent assertion.

Unrelated exceptions, syntax failures or environment failures are not valid negative-control results.

## 36. Independent normal-mode physics regression

Continue the D-029 method.

Presets:

PHONE_LOW
TABLET_MED
DESKTOP_HIGH

At least five fresh-session BASE/PR pairs per preset.

900 warm-up steps.
360 recorded steps.

Use the accepted physics-step measurement procedure.

Proposed continuation of the accepted task regression cap:

Median PR/BASE <= 1.25.

BASE/BASE validity window:

[0.75, 1.33].

Apply D-029 extension and INCONCLUSIVE handling exactly.

Claude confirms the applicable procedure during G0.

Settled body and shape inventories must match.

Do not compare nondeterministically changing traffic state as exact frame-by-frame evidence.

C2 adds no fixture physics bodies in either mode.

## 37. Independent rendering verification

Normal-mode comparison:

PHONE_LOW, TABLET_MED, DESKTOP_HIGH.

CBD and Suburbs.

12:00 and 23:00.

Total proposed grid: 12 cells.

Use fresh pages, fixed camera, fixed viewport and readiness state.

Viewport: 800 × 450.

Wait for existing __phDone.

Use consistent all-pass renderer accounting.

Normal-mode added draw calls and triangles must be zero for matched reproducible scenes.

If BASE/BASE is not reproducible, report INCONCLUSIVE and investigate.

Test-mode comparison:

Measure each fixture count and fixed LOD using documented representative observation points.

Report:

- Actual draw calls.
- Actual rendered triangles.
- Geometry and texture counts.
- Initialization CPU duration.
- First-render duration.
- Resource estimates.
- Replay frame-time distributions.

Distinguish shadow passes and main rendering passes.

Do not present headless results as device FPS.

## 38. Performance governance

D-068 and D-070 remain binding.

HARD_GATE:

- Normal-mode structural isolation.
- B4 where applicable.
- Save and offline compatibility.
- Approved line ceilings.
- Fixture ownership and cleanup correctness.

SOFT_TARGET:

- Existing frame-time targets.
- Existing provisional added-triangle P95 targets.

PENDING_EVIDENCE:

- Streaming CPU budget.
- Draw-call budget.
- Resource capacity.
- LOD distances.
- Collision radius.
- Final geometry/texture residency targets.

C2's all-resident visual fixture is not an optimized streaming candidate.

Do not apply final C+ benefit thresholds to C2.

Do not promote any numeric streaming budget automatically.

Do not claim 120 objects achieve 30 FPS without device evidence.

Claude must specify the applicable C2 device acceptance workload during G0, including how B4 applies to normal mode and test mode.

## 39. Post-release device verification

Proposed minimum:

Re-measure all nine normal-mode device cells against the approved pre-C2 baseline.

Additionally, run representative test-mode measurements:

- 40-object fixture.
- 57-object fixture.
- 60-object fixture.
- 120-object stress fixture.

Use fixed LOD and documented observation path.

Record initialization and replay separately.

Claude must review the exact device workload, repetitions and practical test duration before registration.

The 120-object stress fixture is not subject to an unapproved 60-object performance budget.

Any missing device result must be labelled NOT_RUN or INCONCLUSIVE as applicable.

No automatic acceptance.

## 40. Existing test-lock maintenance

Before Gemini starts, Claude must inspect:

- A2 outside-block lock.
- B outside-block lock.
- C1 outside-block lock.

Extend authorized-section handling only for the approved C2 section.

Preserve original baseline pins.

If an integration point outside the C2 section is required, define an exact allowlisted change rather than weakening the entire comparison.

Required self-controls:

1. Authorized C2 section accepted.
2. Unrelated outside edit rejected.
3. Adjacent stray edit rejected.
4. Duplicate section rejected.
5. Malformed section rejected.
6. Existing A2/B/C1 assertions preserved.

Claude performs this in a separate authorized tooling PR.

Gemini must not modify existing tests.

## 41. Mandatory regression inventory

Run all current AGENTS.md and CI checks.

Include:

- Syntax.
- i18n.
- HUD.
- Camera.
- Traffic.
- Collision.
- Suburb.
- Urban.
- Site A.
- A2 Node/browser.
- B Node/browser.
- C1 Node/browser.
- C2 Node/browser.
- PWA offline.
- Save compatibility.

Claude confirms exact existing filenames and commands.

Do not invent test results.

Deterministic tests must enter CI.

Use the established Playwright version 1.55.0 unless the repository has an explicitly approved newer version.

Timing-sensitive measurements remain independent review evidence.

## 42. Risk mapping

R01 — Incorrect fixture identity:
G01–G04, NC01–NC05.

R02 — Protected-area conflict:
G05/G06, NC06.

R03 — Invalid prototype complexity:
G07–G09, NC07–NC09.

R04 — Resource duplication:
G10–G12, NC10–NC12.

R05 — Accidental normal-mode activation:
G13/G14/G23, NC13–NC15.

R06 — Partial initialization:
G15–G17, NC16–NC18.

R07 — Replay nondeterminism:
G18/G19, NC19/NC20.

R08 — Production state corruption:
G20/G25, NC21/NC24.

R09 — Cleanup and resource leaks:
G21/G22/G26, NC22/NC23.

R10 — Existing system regression:
G24, sections 36–41.

R11 — Invalid performance claims:
Sections 16, 37–39.

R12 — Premature implementation:
Section 3 and pre-start gates.

## 43. STOP conditions

STOP if:

- Any of the nine D-080 device cells remains incomplete before implementation.
- Required B4 pre-start evidence fails.
- Approved line ceilings are forecast to be exceeded.
- Canonical fixture data conflicts with current terrain or protected areas.
- Existing registry APIs cannot support the required fixture contract.
- Existing B or C1 code must be modified.
- A2 diagnostics must be changed.
- Production camera or teleport logic requires substantial changes.
- A new runtime dependency is required.
- R8 support cannot be verified.
- Fixture assets appear in normal mode.
- Resource cleanup is incomplete.
- Production state or save isolation fails.
- An existing test must be weakened.
- Claude cannot reproduce the required measurements.
- Another code PR remains open.
- Branch protection or Stage 3 pre-start requirements are incomplete.

Do not silently expand scope.

Return to Claude and ChatGPT for a reviewed specification revision or task split.

## 44. PR deliverables

Report:

- Full implementation BASE SHA.
- PR head SHA.
- Branch name.
- File and line counts.
- Embedded fixture comparison results.
- Exact fixture composition.
- Actual prototype dimensions.
- Actual triangle counts for all twelve representations.
- Texture formats and mipmap policy.
- Resource sharing evidence.
- Initialization and teardown evidence.
- Replay determinism evidence.
- C2-G01..G26 results.
- NC01..NC24 results.
- Normal-mode structural regression.
- Independent physics/rendering results.
- Existing regression results.
- Known limitations.
- Unexecuted tests.

Do not report analytic estimates as measured renderer results.

## 45. Claude G0 checklist

C2-R01: Gemini routing and Stage 3 requirements.
C2-R02: Nine-cell pre-start gate under D-080.
C2-R03: Canonical fixture data and exact membership.
C2-R04: Terrain and protected-area compatibility.
C2-R05: Four prototype dimensions and LOD tolerances.
C2-R06: Representative asset complexity.
C2-R07: Texture format and actual device support.
C2-R08: C1 minting and resource ownership.
C2-R09: B API compatibility.
C2-R10: Test URL activation and preset handling.
C2-R11: Runtime integration points and normal-mode isolation.
C2-R12: Initialization scheduling and cancellation.
C2-R13: Replay arithmetic and deterministic time semantics.
C2-R14: Isolated observation switching versus production teleport.
C2-R15: Save and camera state isolation.
C2-R16: Teardown and repeated-cycle tests.
C2-R17: Negative-control completeness.
C2-R18: 500/1,000-line feasibility.
C2-R19: Existing test-lock maintenance.
C2-R20: D-029 and rendering measurement methodology.
C2-R21: Post-release device workload and B4 scope.
C2-R22: CI, PWA and governance.

## 46. Approval and pre-start requirements

This draft does not authorize implementation.

Before Gemini starts:

1. Claude completes G0.
2. Martin approves the reviewed specification.
3. Claude registers T-018C2.
4. All nine D-080 device cells are completed and reviewed.
5. Applicable B4 pre-start requirements are satisfied.
6. Test-lock maintenance is merged.
7. Claude completes the Stage 3 pre-start audit.
8. D-013 branch protection is confirmed.
9. The single-code-PR lock is confirmed.
10. Claude supplies the latest full implementation BASE SHA.
11. Claude issues the formal implementation start prompt.

Proposed branch:

gemini/T-018C2-synthetic-fixtures

Claude alone handles CI wiring, documentation and CACHE release changes.

PRECACHE remains unchanged.

T-018C3 and later remain unauthorized.

Production world streaming remains unauthorized.

WE-04..WE-09 remain unauthorized.

No formal numeric streaming budget is approved.

END OF SPEC.