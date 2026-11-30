T-018C3 — Visual Chunk Lifecycle Spec v1.0

Project: VICE HORIZON VI
Series: WE-03 C+ Hybrid World Streaming
Status: DRAFT / G0 REVIEW ONLY
Author: ChatGPT
Owner: Claude-review
Implementer: Claude (Claude-impl)
Code reviewer: Codex
Independent verification and release: Claude-review
Risk: HIGH
Volume: SMALL
Priority: P1
Measurement class: B (D-087)

1. Authority and baseline

Repository:
martinhsu2010-blip/Martin-Hsu

Current confirmed release:
CACHE vh-2026-11-30-04.

C2b and C2b1 accepted under D-091 at 23:05 on 2026-11-30.

Claude-review must resolve the full current main SHA during G0 and pin the final implementation BASE after tooling maintenance.

Required reading:

- COLLAB.md v3.7
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- WE-03 budget governance specification
- Accepted B, C1, C2a, C2b and C2b1 specifications and reviews
- specs/we03/fixture_plan.json
- specs/we03/proposed_budgets.json
- C2b device evidence.

Binding decisions include D-013, D-021, D-026, D-029, D-065, D-066, D-068, D-070, D-071 and D-075 through D-091 where applicable.

Later approved decisions override earlier conflicting requirements.

2. Implementer and independent review

Martin selected option C: Claude Code for T-018C3 only.

Apply COLLAB v3.7 section 1.1 and D-081.

Claude-impl must work in a dedicated implementation conversation.

Claude-review must remain independent and must not read or continue the implementation conversation.

Codex performs independent code review and deterministic test verification.

Claude-review performs G0, independent browser measurements, governance checks, release and documentation.

Both Codex and Claude-review must approve the exact final PR head.

A change to the reviewed head requires renewed review of the affected evidence.

Martin's explicit merge approval remains mandatory.

No self-approval or self-merge.

3. Objectives

Deliver a bounded visual lifecycle controller integrating:

1. B chunk and object registry.
2. C1 resource ownership and acquisition handles.
3. C2 synthetic assets and fixture sessions.
4. C2b observation positions.
5. Desired-set reconciliation.
6. Budgeted loading.
7. Generation-safe completion.
8. Scene activation and eviction.
9. Bounded retry and failure handling.
10. Resource cleanup and diagnostics.

Preserve fixed LOD throughout C3.

Establish a reusable runtime lifecycle without migrating the existing world.

4. Non-goals

Do not implement:

- Automatic LOD selection or hysteresis.
- LOD replacement.
- Collision streaming.
- Predictive velocity-based loading.
- Production fast-travel readiness.
- HLOD runtime.
- Existing-world building migration.
- New roads, terrain or residential development.
- New prototype art.
- Production camera changes.
- New save fields.
- Dynamic quality changes.
- Network asset loading.
- WE-04 through WE-09.

Do not change WE-01 or WE-02 verdicts.

5. File allowlist and ceilings

Allowed:

- index.html
- tools/test/we03_c3_visual_lifecycle_check.mjs
- tools/test/we03_c3_browser_check.py

Production ceiling:
450 added plus changed lines in index.html, including integration and prerequisite corrections.

Proposed combined test ceiling:
900 lines.

Checkpoints:
225 production lines and 550 test lines.

Report the full forecast at each checkpoint.

STOP if either ceiling is forecast to be exceeded.

No minification, assertion removal or unreviewed scope expansion.

No new runtime files or dependencies.

No implementer edits to sw.js, manifest, CI, existing tests, collaboration documents or specs.

If prerequisite corrections cannot fit, return to G0 for a separately approved task.

6. Runtime integration

Proposed section:

WE03C3-VISUAL-LIFECYCLE BEGIN

WE03C3-VISUAL-LIFECYCLE END

Proposed diagnostic namespace:

window.__VH.we03c3

Preserve accepted B, C1, C2a and C2b APIs.

Use their actual public contracts rather than duplicating registries.

Claude-review must identify exact integration points in the current index.html.

One approved update point in the existing animation loop.

No independent perpetual animation loop.

No production-world asset migration.

Normal-mode integration must be bounded and must early-exit when no eligible streamed objects exist.

No synthetic objects without an explicit test flag.

Class B verification applies even if the existing world has no eligible streamed objects.

7. Control A and streamed mode

Preserve the existing C2 all-resident fixture mode as Control A.

Proposed streamed fixture activation:

Existing valid we03test flag plus we03stream=1.

Retain existing we03lod fixed-LOD semantics.

Without we03stream=1, accepted C2 behavior remains unchanged.

Control A and streamed mode must use:

- Identical fixture IDs.
- Identical placements.
- Identical prototype assets.
- Identical fixed LOD.
- Identical quality settings.
- Identical observation paths.

Only the residency policy differs.

No duplicate fixture population.

No URL parameter persistence.

8. Spatial ownership

Reuse B's 128 m level-zero grid.

One canonical object record per object_id.

Owner chunk remains determined by footprint centre.

Coverage chunks remain query references only.

Query the desired spatial region using B's coverage index.

Deduplicate by canonical object_id before requesting assets.

An object remains desired while any valid coverage query requires it.

Leaving one coverage chunk must not evict an object still required by another.

Do not create separate mesh instances for owner and coverage entries.

Preserve half-open boundary and negative-coordinate semantics.

9. Provisional residency policy

C3 uses a fixed-LOD test residency policy, not a final production LOD policy.

Proposed test-only parameters:

Enter distance: 650 m.
Leave distance: 750 m.
Reconciliation interval: at most 250 ms during active test streaming.

Use the minimum horizontal distance from observation position to the object's footprint AABB.

Enter comparison: distance <= enter distance.
Retain comparison: distance <= leave distance.

An object outside the enter distance but inside the leave distance is retained only if already requested or resident.

Claude-review must validate these parameters against the canonical fixture layouts and replay scenarios.

They must not be represented as approved production radii.

No implicit mapping from unsupported quality presets.

The full 11-preset production mapping remains required before enabling a preset-dependent production policy.

10. Observation source

Normal runtime source:
Existing active player position.

Test replay source:
C2b's accepted observation pose while a valid replay is active.

Do not move the player to the observation position.

Do not modify getActivePosition() globally.

Do not alter traffic, tree colliders, lighting, shadows or mission logic to follow the test camera.

When replay ends or becomes invalid, use an explicitly defined test-session fallback or stop the streamed observation session.

Claude-review must confirm exact replay lifecycle semantics.

Never allow stale replay state to control a new fixture session.

11. Desired-set reconciliation

On each reconciliation:

1. Resolve the valid observation source.
2. Query the required spatial region.
3. Deduplicate canonical objects.
4. Calculate desired and retained sets.
5. Request missing desired objects.
6. Cancel no-longer-desired pending requests.
7. Schedule eviction of no-longer-retained active objects.

Do not restart requests for objects already QUEUED, LOADING, READY or ACTIVE under the same valid generation.

Do not scan or mutate unrelated production scene objects.

Ordering must be deterministic for identical inputs.

12. Visual state machine

Use B's accepted visual state transitions.

Normal path:

UNLOADED
QUEUED
LOADING
READY
ACTIVE
EVICTING
UNLOADED

Failure path:

LOADING -> FAILED.

Cancellation and retry must follow B's existing legal transition table.

Do not add an independent conflicting visual state machine.

Do not mutate B's returned snapshot copies as if they were canonical records.

Any new association between resource handles and object generations must be explicit and owned by C3.

13. Generation identity

Every load request must be associated with:

- Fixture session identity.
- Object identity.
- B generation token.
- Fixed LOD.
- Request identity where required.

Validate the complete identity before committing any result.

A result is stale if:

- Its session ended.
- Its generation was cancelled or replaced.
- Its object is no longer desired.
- Its LOD or request identity no longer matches.
- Its record no longer permits the completion transition.

Stale completion must release only its own acquired resources.

It must not attach a mesh, reactivate an object or release resources belonging to a newer generation.

14. Definition of asynchronous work

No network asset loader is required.

Asynchronous completion may arise from:

- Budget-sliced procedural asset creation.
- Deferred work queues.
- Explicitly deferred completion callbacks.
- Promise-based completion where already supported.

Provide an injectable completion delay for tests.

Do not use arbitrary sleep durations as the primary correctness mechanism.

Tests must control completion order independently of request order.

WS05 requires at least 100 stale completion cases with zero erroneous reactivation.

15. Work scheduling

Proposed initial test scheduling parameters:

CPU work target: 2 ms per rendered frame.
Maximum new load starts: 2 per frame.
Maximum concurrent incomplete loads: 4.
Maximum normal scene activations: 2 per frame.
Maximum normal evictions: 4 per frame.

These are provisional scheduler parameters, not approved performance budgets.

Use an injected monotonic clock for deterministic tests.

Check remaining budget before starting another separable work unit.

An indivisible work unit may exceed the target.

Record its actual duration and overrun.

Do not claim a hard 2 ms maximum unless all indivisible operations are independently bounded.

No synchronous loop that drains the entire pending queue in one frame.

16. Queue priority and starvation

Proposed deterministic priority:

1. Cleanup of invalid or stale work.
2. Required safe lifecycle transitions.
3. Aged desired requests.
4. Nearest desired objects.
5. Stable object_id tie-break.

Proposed aging threshold: 1,000 ms.

A request older than this threshold gains priority over newly queued ordinary requests.

Aging must not override resource safety or generation validation.

Do not promise completion within 1,000 ms.

Record queue age and maximum wait.

Full predictive scheduling belongs to E1.

17. Atlas and mask initialization

Address C2a N-1 and D-091's observed 2.66 s initialization frame.

Separate:

- CPU texture generation.
- Texture object creation.
- GPU upload.
- First-render or shader preparation cost.

Split CPU generation into bounded units where feasible.

Do not change texture content, dimensions, format or visual identity.

Create shared atlas and night mask resources once per required prototype/session according to the accepted asset contract.

Keep shared textures resident during the streamed session.

Do not regenerate or upload them on each chunk transition.

Use an explicit preparation phase before declaring the streamed fixture ready.

Do not hide initialization time by excluding it from all reports.

Record initialization separately from steady-state streaming.

GPU upload may be indivisible.

Do not introduce renderer.compile or unrelated shader prewarming without explicit G0 approval.

18. Initialization acceptance

Required deterministic checks:

- Initialization does not synchronously generate all fixture meshes in one unbounded work unit.
- Separable CPU work respects the approved scheduling mechanism.
- Each shared atlas/mask is created once per approved session lifetime.
- Repeated chunk loads do not recreate shared textures.
- Cancelled initialization releases its owned resources.
- Partial initialization never reports READY.

Report:

- Total initialization time.
- Maximum individual CPU work-unit duration.
- Maximum scheduler work per frame.
- Number of budget overruns.
- First-render time.
- Longest frame during initialization.

The historical 2.66 s frame is a reference observation, not a reproducible hard baseline.

Do not promise a specific percentage reduction without valid matched evidence.

19. Resource acquisition

All streamed mesh resources must use C1's accepted ownership model.

Acquire required geometry and material handles before constructing or activating the mesh.

Material-texture dependencies remain managed by C1.

Do not bypass registry ownership by directly disposing shared resources.

Record handles against the exact object generation.

If any acquisition fails:

- Roll back successful acquisitions from that request.
- Remove any incomplete mesh.
- Record the failure.
- Follow the accepted FAILED transition.

No partially constructed object may become ACTIVE.

20. Scene activation

A READY object becomes ACTIVE only after:

- Its generation is still valid.
- Its required resources are ready.
- Its mesh is complete.
- It remains desired.
- Its fixture session remains valid.

Commit scene attachment and canonical state consistently.

If attachment or transition fails, roll back the partial commit.

At most one attached mesh representation per canonical object in C3.

No collision bodies or shapes.

Do not attach synthetic objects to unrelated production groups.

21. Eviction

Eviction sequence:

1. Validate the exact active generation.
2. Enter EVICTING.
3. Detach its scene representation.
4. Release its acquisition handles.
5. Complete the legal transition to UNLOADED.

Do not release resources while a mesh still requires them.

Do not dispose resources referenced by another active or pending generation.

If the object becomes desired during eviction, finish or safely cancel eviction according to the accepted B transition contract.

Do not invent an illegal EVICTING -> ACTIVE transition.

A new load after completed eviction receives a new generation.

22. Cleanup contract

Reuse C1's explicit collection and cache accounting.

Transient resources with no remaining references must become collectible immediately.

Complete eligible noncached cleanup within 5,000 ms under an advancing test clock and active collection schedule.

Cache-retained resources remain counted as resident.

Session teardown must release session-owned atlas and mask handles.

A full teardown plus eligible cache clear must return owned resource counts to the initial baseline.

Never force-dispose resources still referenced.

No cleanup timer independent of the approved runtime integration.

23. Retry and failure policy

Proposed retry limits:

Initial attempt plus at most two retries.

Retry delays:
250 ms and 1,000 ms.

Use monotonic simulation or runtime time.

Retry only if the object remains desired and the session remains valid.

Every retry receives a fresh valid generation.

Do not retry invalid descriptors, ownership violations or disposal failures automatically.

After exhaustion, retain a diagnosable FAILED state.

A later explicit reset or new demand episode may permit a new attempt under a G0-approved policy.

No infinite retry loop.

24. C1 carried notes

C1 N-1 and N-2 remain assigned to C3.

Claude-review must retrieve their exact accepted wording and inspect the current implementation.

The proposed correction scope is limited to:

- Clock monotonicity and cleanup correctness.
- Cache-policy consistency for shared resource identity.

Do not rely on this summary if it differs from the accepted C1 review.

Any required correction must have a dedicated deterministic regression and negative control.

Exact changed lines must be allowlisted during G0.

All corrections count toward the 450-line production ceiling.

If the fixes require an independent task, STOP and return to Martin for approval.

25. C2 carried notes

C2a N-1:
Address initialization scheduling as specified above.

C2a N-2:
Include Water reflection and all applicable render passes in accounting.

C2a N-3:
Report hidden prototype faces as an asset-complexity limitation.

C2b:
World lighting, shadows and proximity systems remain player-centred.

C2b auto-start polling:
Inspect its interaction with streamed preparation.

Do not redesign the replay system unless an exact necessary integration change is approved.

Preserve the C2b1 interruption fix.

26. Render-pass accounting

Use accepted A2 all-pass draw and triangle counters.

Do not suppress Water reflections or shadows.

Do not interpret one mesh as one total frame draw call.

Record:

- Attached fixture mesh count.
- Geometry/material/texture counts.
- Total frame draw calls.
- Total frame triangles.
- Reflection-related contribution where independently observable.

Separate renderer resource counts from estimated bytes.

Do not describe estimated texture storage as measured VRAM.

27. Diagnostics

Provide a read-only snapshot containing:

- Session identity and mode.
- Observation source and position.
- Desired object count.
- Counts by visual state.
- Attached mesh count.
- Pending and in-flight requests.
- Oldest queue age.
- Load attempts and retries.
- Stale completions rejected.
- Activations and evictions.
- Owned resource and handle counts.
- Cache-retained resource counts.
- Scheduler CPU work.
- Work-unit overruns.
- Initialization duration.
- Failure and cleanup status.

No per-frame snapshot construction in normal mode.

No A2 HUD redesign.

No duplicate frame-time aggregation.

28. Deterministic acceptance gates

C3-G01:
Canonical fixture identity and placement preserved.

C3-G02:
Coverage queries produce unique object requests.

C3-G03:
Enter/leave boundary semantics correct.

C3-G04:
Repeated reconciliation does not duplicate requests.

C3-G05:
All visual transitions follow B's contract.

C3-G06:
At least 100 stale completions cause zero reactivations.

C3-G07:
Old generations cannot release newer resources.

C3-G08:
Out-of-order completions preserve ownership.

C3-G09:
Partial acquisition failures roll back.

C3-G10:
Scene attachment failures roll back.

C3-G11:
No duplicate attached object representation.

C3-G12:
Eviction preserves shared live resources.

C3-G13:
Eligible transient cleanup satisfies the five-second contract.

C3-G14:
Retry count and delay policy correct.

C3-G15:
Invalid sessions cannot retry or activate.

C3-G16:
Scheduler starts no extra separable work after budget exhaustion.

C3-G17:
Aging prevents indefinite starvation in a finite deterministic workload.

C3-G18:
Shared atlas/mask creation occurs once per approved lifetime.

C3-G19:
Initialization cancellation releases resources.

C3-G20:
At least 100 load/unload cycles show no sustained resource growth.

C3-G21:
Full teardown returns owned resources to baseline.

C3-G22:
Control A remains functional.

C3-G23:
Replay observation and production player positions remain separate.

C3-G24:
No synthetic objects in normal mode.

C3-G25:
No added collision bodies or shapes.

C3-G26:
Existing production render inventories remain unchanged.

C3-G27:
C1 carried corrections pass their dedicated regressions.

C3-G28:
Offline, save and prior task compatibility preserved.

29. Series WS mapping

WS05:
Complete C3 verification with at least 100 controlled stale asynchronous completions.

WS11:
At least 100 actual load/unload cycles without sustained resource growth.

WS06 and WS07:
Preserve applicable lifecycle prerequisites.

Final zero-blank-frame LOD replacement and LOD hysteresis verification belong to C4.

Do not mark WS06 or WS07 fully passed in C3.

Retain WS08, WS09 and WS10 resource safety guarantees.

30. Node test requirements

Use existing section extraction conventions.

Use independent oracles for:

- Desired sets.
- Footprint distance.
- Boundary comparisons.
- Generation identity.
- Resource reference counts.
- Retry deadlines.
- Queue priority.
- Scheduler budget decisions.

Use deterministic injected clocks and completion ordering.

Test:

- Negative coordinates.
- Cross-boundary objects.
- Exact enter/leave distances.
- Cancellation before completion.
- Completion after session teardown.
- Cancel/re-request of the same object.
- Shared-resource overlap.
- Factory and scene failures.
- Retry exhaustion.
- Clock regression.
- Cache-policy conflicts.
- Repeated teardown.

No real-time sleeps required for core correctness tests.

31. Browser test requirements

Use actual three.js r160 and accepted fixture assets.

Minimum proposed coverage:

- 40 and 57 fixture layouts.
- 60 and 120 stress layouts.
- Fixed LOD2 for the main lifecycle matrix.
- Representative LOD0 and LOD1 resource checks.
- Direct and PostFX modes.
- S1, S2 and S5 for boundary, reversal and observation-switch correctness.
- S6 for high-speed lifecycle stress.
- At least 100 load/unload cycles on a bounded actual-renderer fixture.
- Teardown while work remains pending.
- Repeated activation after teardown.
- Normal-mode structural comparison.

Use deterministic accelerated replay timestamps for CI.

Do not treat a high-speed visual gap as proof of a collision or destination-readiness defect.

Predictive readiness belongs to E1/E2.

Report any observed gaps rather than concealing them.

32. Negative controls

NC01:
Duplicate an object through coverage references.

NC02:
Use an incorrect boundary comparison.

NC03:
Restart a valid pending request every reconciliation.

NC04:
Accept a stale generation.

NC05:
Accept a completion from a previous session.

NC06:
Release a newer generation's handles.

NC07:
Skip acquisition rollback.

NC08:
Attach an incomplete mesh.

NC09:
Leave a duplicate attached mesh.

NC10:
Dispose a referenced resource.

NC11:
Omit eviction cleanup.

NC12:
Retry indefinitely.

NC13:
Retry a cancelled generation.

NC14:
Ignore the scheduler budget.

NC15:
Disable aging.

NC16:
Regenerate shared textures on every load.

NC17:
Declare partial initialization READY.

NC18:
Leak resources on initialization cancellation.

NC19:
Leak one resource per load/unload cycle.

NC20:
Move the production player to the observation position.

NC21:
Activate synthetic objects without a test flag.

NC22:
Accept a clock-regression defect.

NC23:
Accept an incompatible cache policy.

NC24:
Modify or bypass an existing protected section outside the approved integration.

Each mutation must trigger an identifiable independent assertion.

Syntax failures and unrelated environment errors do not count.

Claude-review and Codex must confirm feasibility within the test ceiling.

33. Normal-mode structural gates

Without synthetic test activation:

Added fixture meshes = 0.
Added fixture draw calls = 0.
Added fixture triangles = 0.
Added fixture geometries = 0.
Added fixture materials = 0.
Added fixture textures = 0.
Added physics bodies = 0.
Added physics shapes = 0.
Added localStorage keys = 0.
Added network dependencies = 0.

Existing world content and visual inventories must remain unchanged.

The bounded C3 runtime integration is permitted.

No per-frame allocation for an empty eligible-object set.

Do not misclassify C3 as Class A.

34. Class B independent measurements

D-087 applies.

Claude-review independently performs full D-029 physics verification and the established normal-mode render grid.

Physics:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.
- At least five fresh-session BASE/PR pairs per preset.
- Existing 900 warm-up and 360 measured-step method.
- Median PR/BASE <= 1.25.
- Existing BASE/BASE validity and extension rules.
- Matched settled bodies and shapes.

Rendering:

Use the accepted 12-cell normal-mode render matrix.

Require matched reproducible inventories.

No invalid BASE control may be converted into PASS.

Report headless timing as headless evidence only.

Codex independently reviews deterministic correctness and the actual diff.

Claude-impl's measurements do not replace independent verification.

35. Streamed-mode comparison

Compare Control A against streamed mode using identical fixture data, assets, fixed LOD and replay positions.

Proposed minimum:

57 and 120 fixtures.
LOD2.
S1, S2 and S6.
PHONE_MED and TABLET_MED where supported.

Record:

- Peak and P95 attached meshes.
- Desired and resident object counts.
- Geometry and texture resource counts.
- Estimated resource bytes.
- Draw calls and triangles.
- Scheduler CPU time.
- Queue age.
- Initialization cost.
- Stale completion count.
- Retry count.
- Resource cleanup.

Report visibility differences and unloaded desired objects.

Do not claim equivalent rendering quality if the streamed mode omits visible objects.

Shared textures may show little or no memory reduction.

No mandatory 20% geometry/texture saving.

Collision benefit is outside C3.

36. Post-release device checks

Under D-087:

No pre-start device measurement gate.

After release:

One approximately three-minute phone check.
One approximately three-minute tablet check.

Devices:

Galaxy S26 Ultra.
Galaxy Tab S11.

Use ?fps=1 with a manually fixed supported preset.

Proposed primary workload:
120 fixture, fixed LOD2, streamed mode, S1.

Record initialization separately from steady-state replay.

Record fpsCap, resScale, CACHE and device conditions.

Do not change quality to conceal a regression.

Device evidence is informational under D-087.

Existing series final acceptance requirements remain unchanged unless explicitly amended.

37. Budget governance

No formal streaming budget is approved by this specification.

The following remain provisional test parameters:

- Enter/leave distances.
- Reconciliation interval.
- Per-frame work target.
- Concurrency.
- Queue aging.
- Retry delays.

Existing HARD_GATE, SOFT_TARGET and PENDING_EVIDENCE classifications remain binding.

Do not promote a provisional value based on one successful run.

No final C+ benefit claim.

38. Existing test locks

Claude-review must arrange separate authorized tooling maintenance before implementation.

Inspect A2, B, C1, C2a and C2b outside-block locks.

Authorize the exact C3 section and any explicitly approved integration changes.

Preserve historical BASE pins.

Do not authorize arbitrary modifications to accepted sections.

Required lock self-controls:

- Authorized C3 section accepted.
- Exact authorized integration accepted.
- Unrelated outside edit rejected.
- Adjacent stray edit rejected.
- Duplicate or malformed section rejected.
- Unauthorized edits to accepted C1/C2 code rejected.

Claude-impl must not modify existing tests.

39. CI, offline and save

Run all current AGENTS and repository regression checks.

Include syntax, i18n, HUD, camera, traffic, collision, suburb, urban, Site A, A2, B, C1, C2a, C2b, C2b1 and C3.

Preserve existing PWA offline and save compatibility.

No new runtime files.

PRECACHE unchanged.

Claude-review wires deterministic C3 Node and browser checks into CI.

Use the accepted Playwright version unless separately approved.

Timing-sensitive independent measurements remain outside CI.

Claude-review performs the release CACHE increment.

40. Risk mapping

R01 — Duplicate canonical objects:
G01–G04 / NC01–NC03.

R02 — Asynchronous race and stale completion:
G05–G08 / NC04–NC06.

R03 — Partial resource or scene commit:
G09–G12 / NC07–NC10.

R04 — Cleanup and retry:
G13–G15 / NC11–NC13.

R05 — Unbounded scheduler work:
G16–G17 / NC14–NC15.

R06 — Initialization stalls and leaks:
G18–G21 / NC16–NC19.

R07 — Production-state contamination:
G22–G26 / NC20–NC21.

R08 — Carried registry defects:
G27 / NC22–NC23.

R09 — Regression and governance:
G28 / NC24.

R10 — Review independence:
COLLAB v3.7 section 1.1 and D-081.

41. STOP conditions

STOP if:

- Required G0 conditions are unresolved.
- The final BASE SHA is not pinned.
- Another code PR remains active.
- D-013 branch protection is not verified.
- Either line ceiling is forecast to be exceeded.
- Exact C1 carried defects remain unverified.
- Safe resource ownership cannot be maintained.
- Accepted APIs require unapproved modifications.
- Stale completion can reactivate an object.
- A referenced resource can be disposed.
- Initialization requires unbounded synchronous work without an approved exception.
- Existing world objects require migration.
- Normal-mode synthetic objects appear.
- Collision bodies or shapes are added.
- Existing regression assertions must be weakened.
- Independent measurement evidence is invalid or unresolved.
- Claude-impl and Claude-review independence is compromised.

Return to G0 for a corrected specification or explicit task split.

42. PR deliverables

Report:

- Full BASE and head SHAs.
- Branch name.
- File and line counts.
- Exact integration changes.
- Runtime API and lifecycle contract.
- Scheduler parameters.
- Initialization measurements.
- Resource ownership and rollback evidence.
- G01..G28 results.
- NC01..NC24 results.
- WS05 and WS11 evidence.
- Existing regression results.
- Independent physics and render evidence.
- Control A comparison.
- Known limitations.
- Unexecuted tests.

No fabricated PASS results.

43. Claude G0 checklist

C3-R01:
D-081 Claude implementation and independent review arrangement.

C3-R02:
Latest BASE and accepted API contracts.

C3-R03:
Class B integration boundary.

C3-R04:
Control A preservation and test activation.

C3-R05:
Spatial query and canonical ownership.

C3-R06:
Provisional residency parameters.

C3-R07:
Observation-source and replay-session semantics.

C3-R08:
Generation-safe lifecycle.

C3-R09:
Asynchronous completion injection.

C3-R10:
Scheduler budget, concurrency and aging.

C3-R11:
Initialization slicing and indivisible upload handling.

C3-R12:
Resource acquisition and rollback.

C3-R13:
Eviction and cleanup.

C3-R14:
Retry and failure handling.

C3-R15:
Exact C1 N-1/N-2 corrections.

C3-R16:
C2 carried limitations.

C3-R17:
WS05/WS11 coverage and C4 boundary.

C3-R18:
Deterministic tests and negative controls.

C3-R19:
450/900-line feasibility.

C3-R20:
Class B independent measurement procedure.

C3-R21:
Control A comparison validity.

C3-R22:
Test locks and exact external integration allowlist.

C3-R23:
CI, offline and save compatibility.

C3-R24:
Post-release device checks.

C3-R25:
No authorization of production migration or later tasks.

44. Approval and implementation sequence

1. Claude-review completes G0.
2. Martin explicitly approves the reviewed specification.
3. Claude-review registers T-018C3.
4. Required tooling maintenance is completed.
5. Final full BASE SHA is pinned.
6. D-013 branch protection and shared PR lock are verified.
7. Claude-review issues the implementation handoff.
8. A dedicated Claude-impl conversation implements the approved task.
9. Codex independently reviews the PR.
10. Claude-review independently verifies the exact PR head.
11. Both reviewers approve.
12. Martin explicitly approves merge.
13. Claude-review merges and releases.
14. Martin performs the informational device checks and formal acceptance.

Proposed branch:

claude-impl/T-018C3-visual-lifecycle

No implementation is authorized by this draft alone.

C4, D, E1, E2, F1, F2 and WE-04 through WE-09 remain unauthorized.

END OF SPEC.