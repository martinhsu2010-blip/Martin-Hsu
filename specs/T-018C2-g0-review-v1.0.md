# T-018C2 Synthetic Prototypes, Test Loader & Replay Driver: Claude G0 review v1.0

Reviewer: Claude. Reviewed text: `specs/T-018C2-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft v1.0, Design BASE `611066c`). Checked on main `e15ce5b` (COLLAB v3.7 effective, CACHE `vh-2026-11-30-01`). Date 2026-11-30.

## Verdict: APPROVE WITH CONDITIONS, recommended as a SPLIT into C2a and C2b

The data, gates and isolation rules are sound, and the canonical fixture checks out exactly (section 3). Three problems stop it from going ahead as one task: (1) the scope does not fit 500 lines with real detail in the prototypes; (2) the replay observation needs a runtime hook into the production render path that the draft leaves open; (3) the draft predates COLLAB v3.7, so the implementer choice (now Codex / Gemini / Claude) must be confirmed. Conditions C2-C1..C2-C18 bind and win over the draft. Martin decides five points (section 5).

## 1. C2-R01..C2-R22

| Item | Result | Notes |
|---|---|---|
| R01 routing | DECISION | Series table lists Codex for C2. The draft's reason (continuity with B/C1) is fair for data and assets. The render-path hook of C2b is judgement-heavy (rule 2 of §5.1). Under v3.7 Martin must also see the Claude option (D-081). |
| R02 nine cells | PASS (blocker kept) | Matrix matches D-069/D-074: {PHONE_LOW, PHONE_MED} on S26 Ultra, TABLET_MED on Tab S11 × {CBD day, CBD night, Suburbs}. Measurement rules in C2-C16. |
| R03 fixture data | PASS | Verified independently (section 3). |
| R04 terrain, protected areas | PASS | Section 3. Existing-world overlap is checked at runtime (C2-C5). |
| R05 dimensions, LOD tolerances | PASS WITH CONDITIONS | C2-C6. |
| R06 representative complexity | CONDITION | C2-C7: real detail to at least half the LOD0 ceiling, no padding. |
| R07 R8 support, upload | CONDITION | C2-C8: sample the mask as `aoMap` (red channel) so upload is provable. |
| R08 C1 minting | PASS WITH CONDITIONS | C2-C9. |
| R09 B API | PASS | `computeOwnerChunk`/`computeCoverageChunks` reproduce all 120 canonical chunks. |
| R10 URL, presets | PASS WITH CONDITIONS | C2-C3. |
| R11 integration points | CONDITION (was open) | C2-C2, C2-C12. |
| R12 batching, cancellation | PASS WITH CONDITIONS | C2-C10. |
| R13 replay arithmetic | PASS WITH NOTE | S3 cannot finish in 80 s (section 3); C2-C11. |
| R14 observation vs teleport | DECISION | C2-C12: observation viewpoint satisfies series B1 for visual tests only. |
| R15 save, camera | PASS WITH CONDITIONS | C2-C12, C2-C13. |
| R16 teardown, cycles | PASS | Draft sections 30 and 34 kept. |
| R17 negative controls | PASS WITH ADDITIONS | C2-C14. |
| R18 500 / 1,000 lines | FAIL as one task | C2-C1. |
| R19 test locks | PASS WITH CONDITIONS | C2-C15. |
| R20 D-029, rendering | PASS | Same method as C1 (C1-C17). |
| R21 post-release device workload | CONDITION | C2-C17. |
| R22 CI, PWA, governance | PASS | C2-C18. |

## 2. Binding conditions

**C2-C1 Split (recommended).** As one task, 500 lines must hold: 120 embedded records with six scenarios (about 135 lines), four prototypes × three LODs with real detail (about 120), two procedural textures (about 30), C1/B integration (about 60), batched init and cancellation (about 50), replay (about 40), observation hook (about 35), teardown (about 30), diagnostics (about 30), URL/preset (about 25), roughly 555 in total. Split, each with its own spec section, PR, tests and review:
- **C2a Fixture and loader**: embedded fixture, prototypes, textures, URL activation, batched init, cancellation, teardown, diagnostics, WS26. Ceiling 450 lines, tests 800. Placement only; no camera change.
- **C2b Replay and observation**: replay driver, observation viewpoint hook (C2-C12), destination switching, replay tests. Ceiling 200 lines, tests 500. Starts only after C2a is accepted.
If Martin prefers one task, the ceiling must be 600 lines and tests 1,200; I do not recommend it, because one PR would carry both the first runtime path and the render-path hook.

**C2-C2 Section, API, placement.** One section `// === WE03C2-FIXTURE BEGIN/END ===` after the C1 END line (C2b adds `WE03C2B-REPLAY` after it). New frozen `window.__VH.we03c2` with functions only; `__VH.we03`, `__VH.we03c1` and `__VH.diag` are never reassigned or mutated. No edit outside the section(s).

**C2-C3 Activation.** Read `location.search` once at section load. Exactly one `we03test` with a value in {40, 57, 60, 120}; optional one `we03lod` in {0, 1, 2} (default 2); anything else (missing value, duplicate, other number, `we03lod` without `we03test`) records a failure diagnostic and does nothing else. Normal mode (no `we03test`): no registry instance, no geometry, no texture, no timer, no rAF, no listener, no scene change; the section only defines functions and the export. Supported presets: PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH, read from the game's current `PROFILE`/`STATE.quality`; otherwise fail closed. Preset change during a session is detected inside the test-mode frame callback (C2-C10) and triggers teardown; normal mode has no such check. No localStorage or `vh_save` write.

**C2-C4 Embedded fixture.** One line per object (id, proto, region, kind, phase, bounds, owner chunk, coverage chunks, set membership as the smallest set index); scenarios embedded verbatim. The Node test parses `specs/we03/fixture_plan.json` at the pinned BASE with `git show` and compares field by field (C2-G01); it never derives expected values from the embedded copy.

**C2-C5 Placement.** Instance origin at the footprint centre, `y = terrainHeight(cx, cz)` via the existing function (`__VH.__th` or the in-scope function). The browser test checks each fixture footprint against existing static physics bodies' AABBs and Site A at activation time, and reports exact IDs on conflict; no object is moved or dropped (STOP instead).

**C2-C6 Prototype geometry.** Footprints in the canonical data: R01 34-42 m, R02 48 × 42 m, R05 22-24 m, R08 24-38 m. Each prototype's geometry fits the smallest footprint of its type minus a 2 m margin; no per-instance scaling (shared geometry, transform = translation and rotation only). Height: R01 7-9 m, R02 8-11 m, R05 4-6 m, R08 10-13 m. LOD consistency: horizontal bounds within 0.25 m, roof height within 0.5 m (draft values approved). One material per mesh (atlas-based; no multi-material groups), so one draw call per visible building; at most three shared materials per prototype across LODs. Shadows: `castShadow = false`, `receiveShadow = false` for every fixture mesh (fixed policy; no extra shadow pass).

**C2-C7 Representative complexity.** Detail must be real geometry (window recesses, balconies, roof elements, steps), never duplicate or degenerate faces or hidden geometry. Targets: LOD0 between 50% and 100% of its ceiling, LOD1 between 40% and 100%, LOD2 at most its ceiling and at least 12 triangles; strict ordering LOD0 > LOD1 > LOD2. Report the coverage gap: at 120 objects the analytic LOD0 total at ceilings is 1,028,000 triangles; the PR reports its actual analytic total. Tests check for duplicate faces (identical index triples after sorting) and zero-area triangles.

**C2-C8 Textures.** Per prototype one 1024 × 1024 RGBA8 atlas (mipmapped) and one 512 × 512 R8 mask (`RedFormat`/`UnsignedByteType`, mipmapped), generated deterministically once per session through C1 mint. The mask is used as `aoMap` (three.js reads the red channel) at a fixed `aoMapIntensity`, so the GPU upload is proven by the isolated renderer and by `info.memory.textures` in the game renderer; no shader change. The browser check asserts WebGL2 and that both textures upload. Estimated texture memory at four prototypes: 4 × (5,592,404 + 349,525) = 23,767,716 bytes; the PR reports it. If any test device lacks WebGL2 the device step reports it and the task STOPs.

**C2-C9 Registry use.** Two isolated registries per session: one C1 asset registry (injected `__VH.THREE`, monotonic clock from `performance.now` in test mode only, default cache limits 0/0, every resource TRANSIENT) and one B chunk registry. Resource keys: `TYPE:we03c2/<proto>-<part>@<revision>#lod<n>`. One handle per resource per session (session residency) plus none per building: buildings share the session's handle; the fixture-session table maps object_id to mesh and LOD, separate from B records. Release order at teardown: remove meshes, release material handles, release texture handles, release geometry handles, collect, shutdown both registries. Consistent cache policy keeps C1 N-1/N-2 out of reach (carried to C3, not fixed).

**C2-C10 Init scheduling.** Test mode only: one `requestAnimationFrame` chain owned by the section, building at most 8 instances per frame into a detached group, attached in one step after all instances and resources validate; a session token rejects stale completions; any failure tears down to FAILED with an identifiable code; no retries. The rAF chain stops at READY (C2a has no per-frame work after READY except the preset check, which runs on the same chain at most once per frame and is removed at teardown).

**C2-C11 Replay (C2b).** Position is a pure function of simulation time t: path distance = speed × t, clamped at the path end, interpolated by segment distance; S5 holds on [0,20), [20,40), [40,60]. Independent arithmetic (Claude, from the canonical JSON): S1 path 1,000 m = 83.333 s, holds 0.667 s; S2 1,200 m = 80.000 s; S3 640.3 m needs 80.039 s but is declared 80 s, so at t = 80 the viewpoint is 0.31 m short of (-240,-510) and this is reported, not fixed; S4 600 m = 100.000 s; S6 5,280 m = 77.647 s, holds 0.353 s. Accelerated mode takes t from the test; real-time mode takes t from the injected clock; never from frame count.

**C2-C12 Observation hook (C2b).** Test mode only, the section replaces `renderer.render` on the renderer instance with a wrapper that, when a replay is active and the camera argument is the game camera, saves the camera position and quaternion, applies the observation pose, calls the original, then restores. The wrapper is installed at replay start and the original function restored at stop/teardown; in normal mode `renderer.render` is the prototype method (asserted). The player, vehicle, physics, missions, saves and `teleportTo` are not touched. Limitation to record: world systems that follow `getActivePosition()` (traffic, facade LOD, tree colliders, Site A LOD) stay centred on the player, so views at a far viewpoint show player-centred world detail; fixture measurements are valid, world-at-viewpoint measurements are not. This satisfies series B1's test-only teleport for visual tests; moving the active position (needed for collision or readiness at the destination) is outside C2 and returns to its own task's G0.

**C2-C13 Save isolation.** Browser test compares `vh_save` and the full localStorage key set before activation, after READY, after replay and after teardown in an isolated context, allowing only ordinary game progression fields that change identically in a BASE control session.

**C2-C14 Tests and negative controls.** Draft C2-G01..G26 and NC01..NC24 stand (C2a carries the subset for its scope, C2b the replay ones). Add: NC25 normal mode installs the render wrapper or any rAF; NC26 multi-material mesh (draw calls per building > 1); NC27 duplicate or zero-area faces counted toward LOD0; NC28 mask not sampled (upload unproven). Node: 100 lifecycle cycles; browser: 20 cycles at 40, 3 at each of 57/60/120, all counters back to baseline after each.

**C2-C15 Test locks (Claude, before start, separate PR).** Add `WE03C2-FIXTURE` (and later `WE03C2B-REPLAY`) to the authorized lists of A2, B and C1 outside-block locks; keep each original pin; the six self-controls of draft section 40. The C2 Node test pins the implementation BASE given in the start prompt and ships its own authorized list.

**C2-C16 Pre-start device cells (blocker, Martin measures).** Nine cells, current release, `?fps=1`, preset fixed manually, **fpsCap 30** (Martin's stated mobile target), three COMPLETE MEASURE windows each, record time of day, position and movement, resScale, viewport, refresh rate, CACHE, battery, charging and heat. B4 in normal mode: average >= 29.1 FPS per window (HARD_GATE); P95/P99 keep their SOFT_TARGET classes. A cell failing B4 is a finding for Martin to decide before C2 starts, not an automatic waiver or block of the series. Claude records the cells in `specs/we03/c2_device_baseline/`.

**C2-C17 Post-release device workload.** After C2a: normal mode re-measure of one cell (S26 PHONE_MED CBD day, fpsCap 30, B4 HARD_GATE). After C2b: test mode on S26 PHONE_MED and Tab S11 TABLET_MED, fixtures 57 and 120 at LOD 2, replays S1 and S6, initialization and replay recorded separately; B4 is reported as information in test mode (no budget approved; the 120 fixture has no 30 FPS claim). Missing results are NOT_RUN.

**C2-C18 Measurement, CI, release.** Physics D-029 and the 12-cell render grid exactly as in C1-C17 (normal mode); test-mode rendering reports draw calls, triangles, geometry/texture counts, init and first-render time per fixture size at fixed viewpoints. Claude wires `we03-c2.yml` (Node + browser, playwright 1.55.0, fetch-depth 0). PRECACHE unchanged.

## 3. Independent checks done for this review (scripts in `specs/we03/c2_g0/`)
- `fixture_plan.json` (schema `we03-fixture-plan-v1`, seed 20261128): 120 objects, no duplicate IDs; sets nest 40 ⊂ 57 ⊂ 60 ⊂ 120; compositions match the draft exactly; `SYN_B3_R01_001`, `SYN_B3_R05_001` (B3_DENSITY) and `SYN_B1_R08_001` (GLOBAL_STRESS_ONLY, region B1) are in the 60 set; 16 objects are listed as placed outside their intended region; B3 density status INCONCLUSIVE with `we01_land_constraints_relaxed: false` (D-066 preserved).
- B API: owner chunk and coverage chunks of all 120 objects equal the canonical values (`chunks.mjs`).
- Terrain (current main, `terrainHeight` via the collision harness, 9 × 9 samples per footprint): every footprint has span 0 and minimum height 0, so the proposed 1.5 m / -0.1 m limits hold; no footprint overlaps Site A, the beach band or another footprint (`terrain.mjs`). `terrainHeight` is unchanged since the A1 engineering base.
- Replay arithmetic as in C2-C11.
- Integration: the camera is set every frame by `updateCameraAndLights` from the player, then `renderer.render`/`composer.render`; hence C2-C12.

## 4. Not covered here
Existing-building overlap is verified at runtime (C2-C5), not statically. Device R8 support is verified in the pre-start cells by reading WebGL2 from A2 diagnostics or in the post-release step.

## 5. Decisions needed from Martin
1. Split into C2a and C2b (recommended), or one task at 600 / 1,200 lines.
2. Implementer under COLLAB v3.7: C2a Gemini (recommended: data and assets, fully testable); C2b decided at its own G0 (Codex or Claude recommended for the render-path hook).
3. Representative complexity targets of C2-C7 (LOD0 at least 50% of ceiling).
4. Observation viewpoint as the C2 meaning of series B1's test-only teleport (C2-C12).
5. Device cells at fpsCap 30 with B4 = average >= 29.1 FPS (C2-C16); C2 does not start before the nine cells are recorded.

T-018C3 and later, production streaming, numeric budgets and WE-04..WE-09 stay unauthorized. This review registers nothing.
