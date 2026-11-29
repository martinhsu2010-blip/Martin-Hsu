# T-018B PR #153 independent review v1.0 (Claude)

Head `4e7c0c6` (base `f4e5782`). Verdict: **CHANGES REQUESTED** (2 small, test-only fixes; production code unchanged). Re-review after the fix is a diff read plus the commands below.

## Verified independently
| Check | Result |
|---|---|
| Scope | 3 files, +953/-0: `index.html` +323 (one `WE03B-CHUNK-REGISTRY` block), two test files (630 lines, cap 650). `sw.js`, docs, manifest untouched. |
| Inertness | PR `index.html` with the block removed is byte-identical to BASE `f4e5782` (checked by my own script, not the PR's test). Block ends in `if (window.__VH) window.__VH.we03 = WE03B_API` (frozen, functions only). |
| Node test | `we03_b_chunk_registry_check.mjs` PASS (0.57 s); NC01-NC15 all RED with their named tags. |
| Extra mutants (mine) | 24 further source mutants: 18 killed, 6 survived (see T-1). Production behaviour checked directly for each survivor: correct. |
| A2 lock | `we03_a2_diagnostics_check.mjs` PASS with the D-076 `AUTHORIZED` hook. `we03_a2_browser_check.py` PASS (calls/triangles/meshes/materials/textures/bodies/shapes PASS; contacts INCONCLUSIVE by A2 design). |
| Physics (D-029 + deterministic) | 5 fresh-session alternating pairs per preset, `physicsWorld.step(1/60,1/60,3)`, 900 warm-up + 360 recorded: PHONE_LOW median PR/BASE 0.992, TABLET_MED 1.000, DESKTOP_HIGH 1.022 (cap 1.25; no extension needed). Bodies/shapes equal. Raw data: `we03/b_prestart/physics_pr153_head_4e7c0c6.json`. BASE/BASE window [0.75, 1.33] already validated in PR #151. |
| Settle-time world | PR and BASE both 551 bodies at settle (3 runs each); meshes 939, calls 324, triangles 802,399 identical. |
| CI on head | check, syntax, a2, facade all success. B tests are not wired yet (Claude CI task). |
| Save / spy | B browser check: save and localStorage keys equal; zero registry instances/calls in normal play; standalone registry exercise gives +0 delta. |

## Required fixes (test-only)
**F-1 flaky structural gate (blocks CI wiring).** `we03_b_browser_check.py` compares `bodies` and `shapes` on every one of 120 `gameFrame` steps. The game itself adds/removes a few dynamic mass-75 bodies as it streams (observed at frames ~50, 77, 90), so the count differs by +/-1 between any two runs, BASE vs BASE included. Three consecutive runs of the unmodified test: PR=BASE+1 FAIL, BASE/BASE disagree INCONCLUSIVE, PR=BASE-1 FAIL. The PR did not cause it (settle-time counts are identical). Fix: compare `bodies`/`shapes` from the settled snapshot (before any `gameFrame`), and keep the per-frame comparison for meshes/calls/triangles/geometries/textures/materials only (those were stable in every run). The BASE/BASE INCONCLUSIVE logic stays.

**T-1 binding conditions not pinned by tests.** Production is correct (probed), but these mutants survive:
- B-C4: `READY->ACTIVE` and `EVICTING->UNLOADED` with no token must be rejected (`STALE_TOKEN`, state unchanged).
- B-C7: object-id order is UTF-16 code-unit, so `['a','B','Z','b']` sorts `B,Z,a,b`; a case-insensitive comparator passes today.
- HLOD: `getParentChunkCoord(cx,cz,2)` must throw (level 2 has no parent).
Add one assertion each (about 12 lines in total; combined test size stays <= 650).

## Non-blocking notes
- `computeCoverageChunks` helper has no cap argument of its own (limits are enforced by `register`/`queryAABB`; spec-conformant).
- Subnormal-underflow edge in `floor(min/128)` is the spec formula and irrelevant in practice.
- Two surviving mutants were equivalent or near-equivalent (a no-op statement; non-integer token rejected as `STALE_TOKEN` instead of `INVALID_TOKEN`).
- The B Node test pins BASE `f4e5782`; it will need the same treatment as D-076 when C1 is registered (Claude handles it then).
- Not verified here: render comparison across the full preset x location x hour grid. Reason: stripped-equals-BASE is proven byte-for-byte and the block is definitions only, so the browser check (PHONE_LOW CBD noon) plus A2 check are proportionate. PWA offline (`pwatest.py`) will be run on the release build, where the CACHE bump makes it meaningful.

## Governance re-check (COLLAB v3.5 §9)
`main` protection: PR required, `enforce_admins=true`, no force push, no deletion; rulesets empty. Unchanged.

## After approval
Merge #153 on Martin's "合併"; Claude release PR (CACHE bump + CI wiring for `we03_b_*`); docs for T-018B Done; post-release re-measure of the one baselined cell (S26 Ultra / PHONE_MED / CBD day, `?fps=1`, fpsCap fixed) on Martin's device. Martin decides final acceptance. T-018C1 and later remain unauthorized.

## Re-review at head `c3cb0ca` (2026-11-29): APPROVE
- Diff vs `4e7c0c6`: only the two test files (tests 645 lines combined, cap 650). `index.html` and `sw.js` byte-identical to the reviewed head, so the inertness proof and the physics evidence above still apply.
- F-1 fixed: bodies/shapes are compared on the settled snapshot; render fields stay per-frame; BASE/BASE INCONCLUSIVE logic kept. My 3 consecutive runs: all PASS, settled 551 bodies / 4086 shapes on BASE, BASE and PR.
- T-1 fixed: assertions added for tokenless READY->ACTIVE / EVICTING->UNLOADED, UTF-16 id order, L2 parent throws; each has a named RED mutant. My own mutants M09, M13, M14, M15 are now killed. M23/M24 still survive (equivalent / reason-code-only, non-blocking as noted).
- Node registry check PASS; A2 diagnostics check PASS.
