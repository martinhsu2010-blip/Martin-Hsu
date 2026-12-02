# T-018F1a pre-start audit (Claude-review, 2026-12-02)

Spec: `specs/T-018F1-spec-v1.1.md` + `specs/T-018F1-g0-review-v1.1.md` (B1..B10, D-109). Main at `f7d4a06` (design BASE `16c84fe`; only docs changed since). Scope here: F1a (Node only). F1b needs its own audit after F1a acceptance.

## Gates (spec section 32)
1 D-107 on main: yes. 2 Gemini Stage 3: yes (D-106). 3 G0: done (B1..B10). 4 Martin approval: D-109. 5 C-F1-5: D-108, runtime identity condition carried into CI below. 6 split and ceilings: F1a 250 + 600 + 200 = 1,050 lines. 7 interface audit: below. 8 E2 page API: `window.__VH.we03e2` (frozen) exposes `request, cancel, processEvent, snapshot, inspect, attach, setActor, createTestActor, createCoordinator, validateDestination, checkObbClearance`; no production caller. 9 fixture source: `specs/we03/fixture_plan.json` (sets 40/57/60/120 = 40/57/60/120 ids). 10 fixed LOD: `we03slod` in {0,1,2,auto}. 17 BASE regressions: all Node WE-03 checks (A2, B, C1, C2a, C2b, C3, C4, D, E1, E2, frozen sections) PASS at main; CI of the last code merge was 13/13 (D-106). 18 D-013: main protection required PR, enforce_admins true, no force push, no deletion; rulesets empty. 19 no other open PR: 0 open.

## Accepted interfaces (exported names at `16c84fe`)
| System | Exports used by F1a | Clock / ownership notes |
|---|---|---|
| B | `computeOwnerChunk, computeCoverageChunks, createChunkRegistry, worldToChunkIndex, getParentChunkId, compareObjectId` | pure; registry per session |
| C1 | `createAssetRegistry, getAssetRegistryConstants` | owner of handles; cleanup result exposes `outstandingHandleCount` |
| C2a | `getCanonicalObjects, getConstants, createFixtureLoader` | fixture ids from `fixture_plan.json` |
| C2b | `listScenarios, createReplayDriver, samplePose` | camera replay only: never physical evidence |
| C3 | `createController -> start, tick, teardown, snapshot, inspect({group,assetReg,chunkReg,liveTokens,retained})` | injected `completionDelay`, `clock`; limits starts 2 / in-flight 4 / activations 2 / evictions 4 |
| C4 | `getPolicy -> radii, intervalMs, select, createTracker, distance`; consts `HYST_UP 0.9, HYST_DOWN 1.1, COOLDOWN_MS 500` | `select(preset, lod, d, dUp, t, commitAt, dir) -> {target, reason}` |
| D | `createController -> start, tick, teardown, snapshot, inspect({world,owned,byId,records})` | simulated time; `prepDelay`/`prepFault`; never `Infinity` delays |
| E1 | `createCoordinator -> start, teardown, snapshot, inspect, attachDestination` | one rAF epoch, D then C3 then E2 |
| E2 | `createCoordinator -> attach, request, cancel, processEvent, teardown, snapshot, inspect`; `createTestActor, validateActor, applyArrivalMutation, validateDestination, checkObbClearance` | injected monotonic clock, 5,000 ms deadline |
| A2 | existing `?fps=1` diagnostics | F1a does not use |
The E2 test's `loadStack`, `mkSession` and `mkWorld` are not exported, so F1a writes its own loader from the extracted sections (B9).

## Probes (B10), scratch scripts kept outside the repo
- **F1-R02 (REMOVE_PENDING) is constructible with accepted interfaces.** 57 fixtures, PHONE_MED auto, destination E2_P1 (14 required collision ids): visuals withheld with a finite delay so request A stays PREPARING while all 14 bodies become ACTIVE; cancel A -> all 14 become `REMOVE_PENDING` and stay in `world.bodies`; request B on the same destination -> bodies return to ACTIVE before commit (commit at frame 14, 14/14 in `world.bodies`); +150 frames after handover still 14/14 in world, 0 mid-step mutations. Observation uses `d.inspect().records/byId/world.bodies[b.index] === b`. No defect found.
- **NC06, NC07, NC10, NC12, NC16 are feasible as in-memory mutations of the extracted sections (each anchor matches exactly once), RED on an observed assertion and green unmutated:** NC06 `e.mesh.geometry = null` -> 14 of 25 meshes blank (0 unmutated); NC07 hysteresis 1.0/1.0 -> 100 LOD switches over 100 jittered samples (0 unmutated); NC10 evict without release -> teardown `accepted:false, outstandingHandleCount:50` (true / 0 unmutated); NC12 skip addBody and its rollback guard -> 4 of 4 ACTIVE bodies not in `world.bodies` (0 / 12 unmutated; note the mutated session never settles, so the check must not call `settle`); NC16 duplicate rAF -> 40 rAF calls over 20 frames (20 unmutated). Caveat: C4 is not overridable in the E2 loader (`c4B` hard-wired); the F1a loader must accept a C4 override.
- **E2 subprocess (B1/B2):** needs full history (`0304b69`, `12ee42e`); in a depth-1 clone it exits 1. CI uses `fetch-depth: 0`.

## F1b items deferred to its own audit
Save has no time-varying field (F1-R01), offline hosting method, BR feasibility, NC24..NC28.

## CI added by registration (`.github/workflows/we03-f1a.yml`, Claude-owned)
Frozen sections; independent integrity step (full SHAs, `git diff --name-status BASE HEAD`, SHA-256 of `index.html` and `sw.js`, exact F1a whitelist, nothing else changed) written to `integrity.json`; then, once the files exist: `node tools/test/we03_f1_stress_check.mjs` and `node tools/test/we03_f1_report_check.mjs`. The integrity file is passed to the runner as `F1_INTEGRITY_JSON` (B8).
