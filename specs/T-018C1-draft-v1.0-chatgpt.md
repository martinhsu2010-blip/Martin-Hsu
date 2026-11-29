T-018C1 — Asset Registry Spec v1.0

Project: VICE HORIZON VI
Series: WE-03 C+ Hybrid World Streaming Architecture
Author: ChatGPT
Status: DRAFT — Pending Claude G0 and Martin approval
Owner: Claude
Implementer: Gemini / Antigravity Stage 3
Reviewer: Claude
Design reviewer: ChatGPT
Risk: HIGH
Volume: SMALL
Priority: P1
Depends on: T-018A1, T-018A2, T-018B

1. Baseline and authority

Repository:
martinhsu2010-blip/Martin-Hsu

Design BASE:
e6afd2da166e54ba993cf507dc5238df62a603c4

Current CACHE:
vh-2026-11-29-02

Historical Engineering BASE:
e8d5250fce0ea5f07f68840481cb95d2eca803fb

Historical Engineering BASE is not the current implementation baseline.

Required reading:

- COLLAB.md v3.6
- AGENTS.md
- TASKS.md
- DECISIONS.md
- specs/TEMPLATE.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/WE-03-budget-governance-v1.0.md
- specs/T-018B-spec-v1.1.md
- specs/T-018B-g0-review-v1.0.md
- specs/T-018B-review-pr153-v1.0.md

Binding decisions include D-013, D-021, D-026, D-027, D-029 and D-065..D-077.

Claude must confirm the full latest origin/main SHA after registration and pre-start tooling changes.

2. Implementer selection

Martin selected option B: Gemini Stage 3 under D-071.

Routing reason:

Although resource lifetime management is HIGH risk, this task is limited to an isolated synchronous registry with deterministic ownership, reference-counting and disposal invariants.

These invariants can be independently tested without activating world streaming.

Gemini is selected to distribute implementation workload and conserve Codex usage.

This selection applies to T-018C1 only.

T-018B acceptance does not automatically qualify C1 for implementation.

COLLAB section 4.3 applies in full.

3. Objectives

Deliver:

1. Stable resource keys.
2. Shared Geometry, Material and Texture management.
3. Reference counting through unique acquisition handles.
4. Registry-owned resource isolation.
5. Safe disposal.
6. Explicit zero-reference cache accounting.
7. Deterministic cleanup within the series five-second requirement.
8. Estimated geometry and texture memory accounting.
9. Compatibility with the accepted B resource_handles data contract.
10. Independent automated regression tests.

4. Non-goals

Do not implement:

- Active world streaming.
- Existing-world migration.
- Production residential assets.
- Residential fixture loader.
- Actual LOD switching.
- Visual chunk loading or eviction.
- Collision streaming.
- Predictive loading.
- HLOD runtime.
- Network asset loading.
- Shader prewarming.
- Production texture atlas generation.
- Automatic quality changes.
- New save fields.
- New game UI.

C2 and later remain outside scope.

Do not alter existing Site A, buildings, roads, terrain, vehicles, traffic, police, missions or physics.

5. File allowlist and size ceilings

Allowed:

- index.html
- tools/test/we03_c1_asset_registry_check.mjs
- tools/test/we03_c1_browser_check.py

Production code ceiling:

400 added plus changed lines in index.html.

Combined test ceiling:

Proposed 800 lines across the two new test files.

The 800-line test ceiling requires G0 review and Martin approval.

At approximately 200 production lines or 550 test lines, report the forecast final size.

STOP if the forecast exceeds either approved ceiling.

No minification or test removal to bypass limits.

Forbidden:

- sw.js
- manifest.webmanifest
- .github/
- Existing tests
- Collaboration documents
- specs/
- tools/we01/
- tools/we02/
- tools/we03/
- Binary assets
- New runtime JavaScript files

Claude handles authorized governance and test-lock updates separately.

6. Runtime isolation

New independent section:

WE03C1-ASSET-REGISTRY BEGIN

WE03C1-ASSET-REGISTRY END

Node tests extract the section using the established section() method.

Normal play:

- Zero Asset Registry instances.
- Zero registered resources.
- Zero resource factory invocations.
- Zero additional meshes.
- Zero additional GPU resources.
- Zero additional timers or listeners.
- Zero additional animate calls.
- Zero per-frame allocations.

Only explicit test invocation may create an isolated registry instance.

Do not add a URL fixture loader.

C2 owns fixture activation.

The registry API must not overwrite or remove any accepted B API.

Current B exports a frozen WE03B_API through window.__VH.we03.

Claude must review an additive namespace composition strategy that preserves every B export and existing test.

Do not mutate the frozen B object.

Do not modify the B section itself.

7. Resource types

Supported types:

- GEOMETRY
- MATERIAL
- TEXTURE

Initial implementation supports synchronous factories only.

Factories must create fresh, exclusively registry-owned resources.

No adoption of pre-existing world resources.

No asynchronous Promise factories.

No render targets, skeletons, audio, physics bodies or external asset loaders.

Actual Three.js test resources may be created only in isolated test invocations.

8. Resource identity

Each resource has a stable key composed from:

- Resource type.
- Asset namespace.
- Prototype or shared-resource identity.
- Asset revision.
- Variant or LOD where relevant.
- Canonical descriptor signature.

The key must represent actual resource compatibility.

Do not include object_id, chunk_id or generation_token in a shared asset key unless the resource is genuinely unique.

Texture keys must distinguish relevant format, dimensions, color space, sampling, wrapping and mipmap configuration.

Material keys must distinguish material type, relevant render properties and referenced texture keys.

Geometry keys must distinguish geometry variant and revision.

The registry need not automatically derive every Three.js property.

Callers provide a validated immutable descriptor contract.

Same key plus incompatible descriptor must be rejected before factory invocation or reference-count mutation.

No silent replacement.

No Math.random(), timestamps or Three.js UUIDs as stable asset keys.

9. Resource record

Each canonical resource record contains:

- resource_key
- resource_type
- descriptor
- resource_instance
- ref_count
- cache_policy
- zero_ref_since
- dependency_handles
- estimated_bytes
- lifecycle_state

Lifecycle states:

LIVE
IDLE
DISPOSING
DISPOSE_FAILED

Disposed records are removed from the live registry.

Historical counters may remain.

Registry metadata snapshots must not expose mutable internal records or collections.

10. Acquire contract

Acquire accepts:

- Stable resource key.
- Resource type.
- Canonical descriptor.
- Synchronous creation factory.
- Explicit cache policy.

If a compatible resource already exists:

- Return the same underlying resource instance.
- Create a new unique acquisition handle.
- Increment ref_count exactly once.
- Do not invoke the factory again.

If no compatible resource exists:

- Invoke the factory once.
- Validate the result.
- Register the resource.
- Create the acquisition handle.
- Set ref_count to 1.

If creation fails:

- Return or throw an identifiable failure.
- Do not leave a live resource record.
- Do not leave an acquisition handle.
- Roll back acquired dependencies.

Reject recursive creation of the same resource key.

No partial registration.

11. Acquisition handles

Every successful acquisition returns a unique opaque handle.

Handles must identify their issuing registry and acquisition.

Each handle may be released exactly once.

Reference count equals the number of currently valid acquisition handles, including dependency handles.

The following must be rejected:

- Unknown handle.
- Already released handle.
- Handle issued by another registry.
- Forged handle.
- Stale handle from an earlier resource lifetime.

Rejection must not alter valid reference counts.

Do not use release(resource_key) as the primary ownership operation.

A resource key alone cannot identify which consumer is releasing its reference.

Avoid unbounded retention of historical released handles.

Active handles may be tracked in a bounded-by-live-references collection.

Handle identifiers must not be reused while stale references can exist.

12. Release contract

Release removes exactly one valid acquisition handle.

If remaining ref_count is greater than zero:

- Keep resource alive.
- Do not dispose.
- Do not release its dependency handles.

If ref_count reaches zero:

- Enter IDLE.
- Record zero_ref_since using the injected monotonic clock.
- Apply cache policy.

Reacquiring an IDLE resource before disposal:

- Returns the same resource instance.
- Cancels pending zero-reference cleanup.
- Resets the zero-reference timestamp.
- Creates a new acquisition handle.

Repeated release must not cause negative reference counts.

13. Resource ownership boundary

Registry may dispose only resources created through its own approved factories.

Forbidden:

- Disposing existing Site A atlas or night mask.
- Disposing existing world geometry.
- Disposing existing game materials.
- Disposing existing renderer resources.
- Disposing another registry's resources.
- Traversing the production scene to find disposal targets.

Proposed ownership enforcement:

Use controlled registry creation paths and private resource identity tracking.

Arbitrary external Three.js objects must not be accepted as registry-owned merely because they expose dispose().

A caller-supplied factory returning a borrowed resource is invalid.

Claude must confirm an enforceable ownership mechanism within the line ceiling.

Do not claim ownership protection is proven by a caller-provided boolean alone.

If the ownership contract cannot be enforced adequately, STOP and revise the API.

14. Material and texture dependencies

Materials may depend on one or more registered textures.

Dependency direction in C1:

MATERIAL → TEXTURE only.

Geometry and texture records have no registry dependencies.

Each material record owns its own texture dependency handles.

If a shared material has multiple external users, its texture dependencies remain acquired until that material is actually disposed.

Do not increment texture dependency references for every external acquisition of the same material.

A texture directly acquired by another consumer remains alive independently.

Disposing a material does not automatically dispose its textures.

Material disposal must precede releasing its dependency handles.

A texture can be disposed only after all direct and dependency references reach zero.

No cyclic dependencies.

Repeated texture references within one material dependency list are normalized to one dependency acquisition per distinct texture key.

Creation failure must roll back every dependency acquisition made by the failed operation.

15. Cache policy

Support two explicit policies:

TRANSIENT:
Zero-reference resources become eligible for disposal.

CACHEABLE:
Zero-reference resources may remain resident within configured limits.

Default policy:

TRANSIENT.

Default zero-reference cache budget:

0 bytes and 0 cached records.

Nonzero cache limits may be supplied only to isolated test instances.

No production cache budget is approved by this specification.

Cache accounting must include zero-reference cached resources.

Cached resources must never be reported as disposed.

A cached material retains its texture dependency handles.

Report cache-retained dependencies separately from resources referenced by active external consumers.

16. Five-second cleanup contract

Series requirement:

Zero-reference non-cached resources must be released within five seconds after unloading completes.

C1 provides explicit deterministic cleanup operations.

Proposed policy:

- A transient resource is eligible immediately when its final reference is released.
- Cleanup is performed through an explicit collect operation.
- Cache trimming may dispose eligible zero-reference cache entries.
- No autonomous timer or background scheduling in C1.

Use an injected monotonic clock for tests.

Tests must demonstrate disposal at or before 5,000 ms when the collector is invoked according to the specified contract.

The caller must invoke collection at unload completion and sufficiently often to satisfy the deadline.

C1 cannot guarantee a wall-clock deadline when no caller invokes collection.

Runtime scheduling responsibility belongs to C3/E1.

Do not claim the complete runtime five-second gate has passed during C1.

17. Cache eviction

When a cache exceeds its configured limits:

- Evict zero-reference cacheable entries.
- Use deterministic least-recently-idle order.
- Break timestamp ties using UTF-16 resource-key order.
- Never evict referenced resources.

Cache limits apply to:

- Cached record count.
- Estimated cache bytes, including dependencies retained solely by cached entries.

If a cache dependency is also actively referenced elsewhere, count its physical resource only once.

If an estimate is unavailable, do not treat unknown bytes as zero for cache admission.

Proposed policy:

Unknown-size resources are not eligible for byte-budgeted caching.

No eviction of live resources to satisfy a cache budget.

18. Disposal safety

Before disposal:

- Verify ref_count = 0.
- Verify no valid acquisition handle remains.
- Verify registry ownership.
- Verify the record is not already disposing.

Dispose exactly once on the successful path.

Reject reentrant acquisition or disposal of a record in DISPOSING state.

After successful disposal:

- Remove the live record.
- Release owned dependency handles.
- Update accounting.
- Invalidate all associated resource-lifetime identifiers.

If dispose() throws:

- Mark DISPOSE_FAILED.
- Record the error.
- Keep the resource represented in diagnostics.
- Do not report it as freed.
- Do not automatically retry an operation that may have partially succeeded.
- Preserve dependency handles until the failure is explicitly resolved.

The isolated test harness must report this as a failure.

No silent swallowing of disposal errors.

19. Clear-cache and shutdown contract

Clear-cache:

Dispose eligible zero-reference cached resources.

Must not dispose referenced resources.

Must process dependencies safely.

Shutdown:

Require all external acquisitions to be released.

If live external handles remain, reject shutdown and report outstanding handles.

Do not force ref_count to zero.

Do not implement force-dispose-all.

After a successful shutdown:

- Live resource records = 0.
- Active handles = 0.
- Dependency handles = 0.
- Cached records = 0.
- Estimated resident bytes = 0.
- Disposal failures = 0.

The shutdown contract must remain safe when materials retain texture dependencies.

20. Memory accounting

Report estimates, not measured VRAM.

Geometry:

Sum the byte lengths of unique backing typed-array buffers used by attributes and index data.

Account for interleaved or shared backing buffers without double counting.

If backing buffers are shared across registry records, distinguish per-record estimates from deduplicated registry totals.

This is CPU-side buffer storage estimation, not exact GPU allocation.

Texture:

Record width, height, format, bytes per texel and mipmap policy.

For supported uncompressed 2D textures:

Estimated bytes = sum of width × height × bytes per texel across all declared mip levels.

Each next mip dimension is floor(previous dimension / 2), with a minimum of 1.

RGBA8 = 4 bytes per texel.

R8 = 1 byte per texel.

Unsupported formats must be marked UNKNOWN rather than estimated as zero.

Material:

Report resource count.

Do not invent exact material GPU byte costs.

Program/shader counts may be reported separately.

Do not interpret renderer.info.memory as measured VRAM.

21. Reference accounting examples

Example A:

Acquire the same geometry for 57 consumers.

Expected:

Geometry instances = 1.
External handles = 57.
Reference count = 57.
Factory calls = 1.

Release 56 handles:

Reference count = 1.
Disposal calls = 0.

Release final handle and collect:

Reference count = 0.
Disposal calls = 1.
Live geometry records = 0.

Example B:

Two distinct materials share one texture.

Expected:

Material records = 2.
Texture records = 1.
Texture dependency handles = 2.

Release and dispose first material:

Texture ref_count = 1.
Texture disposal calls = 0.

Release and dispose second material:

Texture ref_count = 0.
Texture becomes eligible for collection.

Example C:

A cached material references one texture.

Even if the material has no external handles, its texture dependency remains valid.

Clearing the material cache releases the dependency only after material disposal.

22. Chunk Registry compatibility

Accepted B object records contain resource_handles initialized as an empty object.

B currently returns copied records and does not expose a public resource_handles mutation API.

C1 must not pretend that modifying a returned B record updates its canonical record.

C1 provides acquisition handles suitable for future association with:

- object_id
- generation_token
- Resource role
- LOD variant

Do not change B's state machine or record API.

Do not introduce actual chunk-to-resource binding.

C3 will define the authoritative association and stale-completion cleanup.

C1 tests must demonstrate that resource ownership can be associated externally with distinct B object IDs without changing B internals.

23. Diagnostics

Expose isolated registry snapshots containing:

- Geometry record count.
- Material record count.
- Texture record count.
- Active external handle count.
- Active dependency handle count.
- Total reference count.
- Zero-reference record count.
- Cached record count.
- Cache-retained dependency count.
- Estimated geometry bytes.
- Estimated texture bytes.
- Unknown-size resource count.
- Estimated cache bytes.
- Factory invocation count.
- Successful disposal count.
- Disposal failure count.
- Invalid release rejection count.
- Descriptor conflict rejection count.
- Ownership rejection count.

Snapshot must not expose live mutable resource records or internal Maps/Sets.

No per-frame diagnostics.

Do not modify A2 HUD.

24. Test fixtures

Use isolated test resources only.

Node tests:

Use deterministic mock resource factories and dispose spies.

Browser tests:

Use real Three.js BufferGeometry, Material and Texture resources in an isolated test scene.

Proposed browser fixture:

- One shared geometry.
- Two material variants.
- One shared texture.
- Multiple independent consumers.

Use small textures for routine browser regression tests.

Use arithmetic metadata fixtures for 1024² RGBA8 and 512² R8 memory-estimate tests.

Do not create the four production residential prototypes.

Do not insert test objects into the existing game scene.

Do not alter the existing game renderer's render order.

Use a separate test renderer where needed to verify actual GPU-resource upload and disposal.

Dispose the isolated test renderer only after its resources have been independently verified.

25. Automated acceptance gates

WS08 — Reference integrity

At least 10,000 deterministic acquire/release events.

Compare against an independent ownership oracle.

Negative reference counts = 0.

Invalid releases that mutate valid state = 0.

Reference-count mismatch = 0.

WS09 — Disposal safety

Test:

- Multiple consumers.
- Shared material dependencies.
- Direct plus dependency texture references.
- Cached materials.
- Reacquisition before collection.
- Duplicate release.
- Foreign registry handles.
- Borrowed resource rejection.

Disposal while referenced = 0.

Disposal of foreign resources = 0.

Duplicate successful disposal = 0.

WS10 — Complete cleanup

After all acquisitions are released and cache is cleared:

Registry-owned resource counts return to initial values.

Active handles and dependency handles return to zero.

Geometry and texture estimates return to zero.

Actual isolated renderer.info.memory.geometries and textures return to their recorded initial values after the relevant render/dispose operations.

Materials are verified through registry identity counts and disposal-event spies.

Do not infer material count from renderer.info.memory.

Bodies and shapes remain unchanged.

WS11 — Repeated cycles

Although assigned to later visual lifecycle tasks in the series mapping, C1 performs an early resource-layer test.

At least 100 acquire/render/release/collect cycles using isolated resources.

No sustained increase in live registry records, handles, geometry count or texture count.

C3/C4 must still perform the full integrated WS11 test.

26. Additional deterministic tests

C1-G01: Same key and descriptor share the exact resource identity.

C1-G02: Same key and incompatible descriptor rejected.

C1-G03: Different resource types cannot alias.

C1-G04: Distinct handles for each successful acquisition.

C1-G05: Duplicate, foreign, forged and stale handles rejected.

C1-G06: Factory failure leaves no partial record or handle.

C1-G07: Material dependency rollback is complete.

C1-G08: Cache retention and eviction are deterministic.

C1-G09: Reacquisition cancels pending disposal.

C1-G10: Five-second cleanup contract using fake clock.

C1-G11: Geometry and texture byte estimates are correct.

C1-G12: Shared buffers and textures are deduplicated.

C1-G13: Unknown-size resources are reported accurately.

C1-G14: Dispose failure remains visible.

C1-G15: Shutdown rejects outstanding external references.

C1-G16: B API remains intact.

C1-G17: Normal gameplay creates no registry instance.

C1-G18: Existing world and Site A resources remain untouched.

27. Negative controls

At least the following 18 independent mutations:

NC01: Create a new resource on every acquire.

NC02: Ignore descriptor mismatch.

NC03: Omit reference increment.

NC04: Permit duplicate release.

NC05: Permit foreign handle release.

NC06: Reuse stale handle identifiers.

NC07: Dispose with positive reference count.

NC08: Accept borrowed resource as owned.

NC09: Skip dependency acquisition.

NC10: Release dependencies before material disposal.

NC11: Skip dependency rollback after factory failure.

NC12: Count cached resources as freed.

NC13: Evict referenced resources.

NC14: Ignore reacquisition before collection.

NC15: Double-count shared geometry buffers.

NC16: Omit mipmap memory accounting.

NC17: Remove failed-disposal records as if successfully freed.

NC18: Leave one resource or handle after each cycle.

Each mutation must trigger its intended identifiable assertion.

Syntax errors, environment failures or unrelated crashes are not valid negative-control successes.

Expected results must not be calculated using the production implementation under test.

28. Structural regression gates

Compare latest approved BASE and PR.

Normal gameplay:

Added meshes = 0.
Added draw calls = 0.
Added rendered triangles = 0.
Added geometries = 0.
Added textures = 0.
Added materials = 0.
Added bodies = 0.
Added shapes = 0.
Added localStorage keys = 0.
Added network dependencies = 0.
Added per-frame allocations = 0.
Added registry instances = 0.

The isolated test scene is excluded from normal gameplay counters but must have its own measured resource lifecycle.

After isolated test cleanup, existing game counters must remain unchanged.

Strip the authorized C1 block and verify the remaining index.html is byte-identical to BASE.

Any exception requires separate review and approval.

29. Independent physics verification

Proposed continuation of the accepted B D-029 method.

Presets:

PHONE_LOW
TABLET_MED
DESKTOP_HIGH

At least five fresh-session BASE/PR pairs per preset.

Alternate measurement order.

900 warm-up steps.
360 recorded steps.
physicsWorld.step(1/60, 1/60, 3).

Record absolute times and paired ratios.

Proposed task regression cap:

Median PR/BASE ≤1.25.

Use D-029 BASE/BASE validity window:

[0.75, 1.33].

Extend to nine pairs when required by the D-029 procedure.

Claude must confirm the exact extension and INCONCLUSIVE handling from D-029 and B-C1.

Do not invent a new timing waiver.

Bodies and shapes must satisfy deterministic structural checks.

Use settled snapshots for body/shape comparison, following B review F-1.

Do not compare nondeterministically changing traffic bodies frame by frame as a hard equality gate.

Missing or unexplained invalid evidence blocks release pending Claude review and the applicable governance decision.

30. Independent rendering verification

Minimum presets:

PHONE_LOW
TABLET_MED
DESKTOP_HIGH

Proposed scenes:

CBD (-60, 0).
Suburbs (-1060, -238).

Use fixed headless camera, viewport, quality, timeOfDay and readiness state.

Viewport: 800 × 450.

Wait for existing __phDone readiness.

At least 20 warm-up frames and 120 measured frames.

Use consistent all-pass renderer.info accounting for BASE and PR.

Report actual renderer measurements.

Do not substitute structural estimates for draw-call evidence.

Normal gameplay draw-call and triangle delta = 0 for matched reproducible scenes.

If BASE/BASE does not reproduce, mark the affected comparison INCONCLUSIVE and investigate.

Headless frame time is not device FPS.

31. Device evidence and B4

D-074 and D-077 remain binding.

Eight device cells remain PENDING_EVIDENCE.

B post-release comparison was INCONCLUSIVE because device state differed.

Do not claim B caused a confirmed regression or that all device performance gates passed.

C1 remains runtime-inactive in normal play.

Proposed G0 decision:

Continue the inert-task policy established for B, subject to explicit approval for C1.

Re-measure the existing S26 Ultra / PHONE_MED / CBD day cell after C1 release using ?fps=1 and a fixed fpsCap.

Record observed timeOfDay, player position, resolution, preset, CACHE and available thermal state.

Do not require the eight remaining cells before C1 starts if Claude and Martin approve the inert-task policy.

All eight pending cells must be completed before the first runtime-active task.

Do not move that requirement past C2 if C2 is confirmed to be the first runtime-active task.

No numeric streaming budget promotion.

32. Existing test-lock maintenance

D-076 introduced authorized-section handling for the A2 outside-block lock.

D-077 identifies that the B Node test pins BASE f4e5782.

Before Gemini starts C1, Claude must:

1. Extend A2's authorized-section mechanism to the approved C1 section.
2. Update the B outside-block lock to tolerate only the approved C1 section.
3. Preserve all B-specific assertions.
4. Prove authorized C1 insertion is accepted.
5. Prove unauthorized edits elsewhere are rejected.
6. Prove duplicate or malformed authorized sections are rejected.
7. Re-run the existing A2 and B tests.
8. Record the tooling change through a separate authorized PR.

Gemini must not modify existing A2 or B tests.

Do not weaken the locks by replacing their original baseline with an unrestricted latest-main comparison.

After tooling maintenance, Claude confirms the final implementation BASE SHA.

33. Mandatory regression tests

Run the full current AGENTS.md and CI regression inventory.

Include:

- Syntax checks.
- i18n checks.
- HUD checks.
- Camera checks.
- Traffic checks.
- Collision checks.
- Suburb checks.
- Urban checks.
- Existing Site A facade checks.
- A2 diagnostics Node and browser checks.
- B registry Node and browser checks.
- New C1 Node and browser checks.
- PWA offline checks.
- Save compatibility checks.

Claude must confirm exact filenames and arguments from the current repository and workflows.

Do not invent missing commands.

Existing tests must not be removed or relaxed.

34. CI and release

Gemini submits one implementation PR.

Claude independently runs new tests and reviews negative controls.

Claude wires deterministic Node and browser checks into the appropriate CI workflows.

Use the established Playwright version and environment.

Time-sensitive physics measurements remain independent review evidence, not flaky CI timing gates.

Claude updates CACHE after merge.

PRECACHE remains unchanged.

PWA offline and save compatibility must be verified.

No acceptance before CI wiring is confirmed.

35. Risk mapping

R01 — Duplicate resource creation:
WS08, C1-G01, NC01.

R02 — Reference corruption:
WS08, C1-G04/G05, NC03–NC06.

R03 — Premature disposal:
WS09, NC07.

R04 — Existing-world resource disposal:
C1-G18, NC08.

R05 — Dependency lifetime errors:
C1-G07, WS09, NC09–NC11.

R06 — Cache leaks or false accounting:
C1-G08/G09, WS10, NC12–NC14.

R07 — Incorrect memory estimates:
C1-G11/G12/G13, NC15/NC16.

R08 — Disposal failures:
C1-G14, NC17.

R09 — Repeated-cycle leaks:
WS11 resource-layer test, NC18.

R10 — B integration regression:
C1-G16, section 32.

R11 — Normal gameplay regression:
Sections 28–31.

R12 — Governance and release regression:
Sections 32–34.

36. STOP conditions

STOP if:

- Approved line ceilings will be exceeded.
- Existing A2/B code must be modified.
- Existing tests must be weakened.
- Ownership protection cannot be enforced.
- Disposal can occur while a resource is referenced.
- Dependency rollback cannot be guaranteed.
- Resource records or handles grow across cleanup cycles.
- Normal gameplay creates a registry instance.
- A new runtime scheduler or fixture loader is required.
- Independent physics or rendering verification is unavailable.
- Stage 3 pre-start gates are incomplete.
- An existing code PR remains open.
- Branch protection cannot be confirmed.
- Required approval or registration is missing.

Do not silently expand scope.

37. PR deliverables

Report:

- Full BASE SHA.
- PR head SHA.
- Branch name.
- API contract.
- Ownership enforcement mechanism.
- File and line counts.
- WS08–10 results.
- Early WS11 resource-layer results.
- C1-G01..G18 results.
- NC01..NC18 results.
- Actual browser resource counts.
- Physics and rendering evidence.
- Cache and memory-estimate methodology.
- Existing regression results.
- Unexecuted tests and limitations.

No fabricated PASS results.

38. G0 review checklist

Claude reviews:

C1-R01: Gemini routing and Stage 3 prerequisites.

C1-R02: Resource identity and descriptor contract.

C1-R03: Ownership enforcement feasibility.

C1-R04: Unique handle semantics.

C1-R05: Material-texture dependency lifetime.

C1-R06: Failure rollback and reentrancy.

C1-R07: Cache accounting and eviction.

C1-R08: Five-second cleanup contract.

C1-R09: Geometry and texture estimation.

C1-R10: Actual Three.js resource disposal tests.

C1-R11: Negative-control completeness.

C1-R12: B frozen API compatibility.

C1-R13: A2/B outside-block lock maintenance.

C1-R14: 400/800-line feasibility.

C1-R15: Independent physics/rendering verification.

C1-R16: B4 and pending device evidence.

C1-R17: Runtime isolation.

C1-R18: PWA, save and CI.

39. Approval and registration

This is a draft, not implementation authorization.

Martin selected Gemini for C1 only.

Claude must complete G0 and obtain Martin's approval of the reviewed specification.

Before implementation:

- Register the task.
- Complete authorized test-lock maintenance.
- Confirm Stage 3 pre-start audit.
- Confirm latest full origin/main SHA.
- Confirm D-013 branch protection.
- Confirm the single-code-PR lock.
- Confirm approved line ceilings and measurement gates.

Suggested branch:

gemini/T-018C1-asset-registry

Claude provides the formal start prompt.

T-018C2 and later remain unauthorized.

Active world streaming remains unauthorized.

WE-04..WE-09 remain unauthorized.

No formal numeric streaming budgets are approved.

END OF SPEC.