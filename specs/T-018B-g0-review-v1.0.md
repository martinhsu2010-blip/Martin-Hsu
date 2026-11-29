# T-018B Chunk Registry: Claude G0 review v1.0

Reviewer: Claude. Reviewed text: `specs/T-018B-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft, Design BASE `9658ebf6aee42164f99b3802365bd386c5f242fa`, CACHE `vh-2026-11-29-01`). Date: 2026-11-29.

## Verdict: APPROVE WITH CONDITIONS

The design is sound: a pure data layer, no runtime path, exact math, separated visual and collision state. I found no safety blocker. I found four defects that would make the spec fail or be misread when implemented (B-C1..B-C4) and eleven required clarifications. Martin must decide three points (section 4). Conditions B-C1..B-C15 are binding and win over the draft text where they differ (same precedence rule as T-018A2).

## 1. B-G01..B-G18

| Gate | Result | Notes |
|---|---|---|
| B-G01 D-071 | PASS, pending Martin's one-word confirmation | The handoff says Martin chose Gemini; Claude did not see that message. The reason in section 2 (determinism, exact math, independent tests) satisfies COLLAB 5.1 rule 2; quota balance alone would not. Test-completeness approval for a Gemini Stage 3 high-risk task is this review plus Martin's approval. |
| B-G02 test completeness (COLLAB 4.3) | PASS WITH CONDITIONS | Per-risk tests exist (WS01-05, WS25, NC01-12). Needs B-C1, B-C10, B-C14. |
| B-G03 BASE and CACHE | PASS | main `9658ebf`, `sw.js` CACHE `vh-2026-11-29-01` verified. The Engineering BASE `e8d5250` is only the A1 historical baseline; every B measurement uses the main SHA at start (B-C14). |
| B-G04 128 m grid, negatives | PASS | Rules correct. Strict ID parsing added (B-C6). |
| B-G05 ownership and coverage | PASS | All 57 parcels recomputed independently (section 3). |
| B-G06 contracts and validation | PASS WITH CONDITIONS | B-C7, B-C9. |
| B-G07 query dedup, deletion | PASS WITH CONDITIONS | B-C12. |
| B-G08 lifecycle | PASS WITH CONDITIONS | 12 legal transitions out of 49 state pairs (7 states x 7, self-transitions included); 37 illegal. B-C4, B-C5. |
| B-G09 token and ABA | PASS WITH CONDITIONS | B-C4 (issue and invalidation points are not specified). |
| B-G10 HLOD parent | PASS | Examples checked: floor(-1/2)=-1, floor(-3/2)=-2, floor(3/2)=1. Level 2 is the parent rule applied twice. |
| B-G11 57-parcel fixture | PASS | Numbers confirmed, extra boundary facts added (B-C11). |
| B-G12 WS and NC coverage | PASS WITH CONDITIONS | Three more negative controls (B-C10). |
| B-G13 zero instances in normal play | PASS WITH CONDITIONS | The draft says "existing `__VH.we03`"; it does not exist (B-C2). |
| B-G14 350 / 650 lines | PASS WITH CONDITION | Feasible but tight for tests (B-C13). |
| B-G15 independent measurement | PASS WITH CONDITIONS | The physics gate as written cannot pass (B-C1). |
| B-G16 B4 and missing device cells | DECISION NEEDED | B-C3 and section 4. |
| B-G17 offline, save, CI | PASS | Claude wires CI, runs `pwatest.py`, compares a BASE `vh_save` fixture. |
| B-G18 no early subtasks | PASS | Non-goals are complete. |

## 2. Binding conditions

**B-C1 Physics gate (blocking).** The draft requires a BASE/BASE control median within 1/1.10..1.10, else INCONCLUSIVE, and says a PR without a valid physics measurement must not be released. A1 measured the same self-control on all four presets: ratios 0.865..1.167, INCONCLUSIVE on every preset (`specs/we03/a1_findings.md`). Under the draft's own rule the PR could never be released. Martin already decided this problem for T-009 (D-029): cap median(PR/BASE) <= 1.25 over 5 pairs (extend to 9), control used for validity only with window [0.75, 1.33]. T-018B adopts that method, and adds deterministic gates that do not depend on timing: bodies, shapes and contacts equal BASE (A1 finding 3); a diff proof that no hunk touches `animate`, `physicsWorld.step`, world generation or the A2 block; a runtime spy showing zero registry instances and zero registry calls during load and 120 frames. If the timing control stays outside the window the timing result is INCONCLUSIVE and the deterministic gates decide; it is never reported as PASS.

**B-C2 `__VH.we03` does not exist (blocking).** `index.html` has `__VH` and, only with `?fps=1`, `__VH.diag`; there is no `we03` namespace. B may add one inert assignment `__VH.we03 = Object.freeze({...})` holding only factory and pure functions (no registry instance, no listener, no timer). It counts toward the 350 lines. `__VH.diag` and other debug APIs are untouched.

**B-C3 B4 (decision, section 4).** B4 is "average FPS >= 0.97 x fpsCap" (D-065). D-070 / A2-C14: B4 blocks streaming implementation and F2, not A2. Two definition problems: in the game `fpsCap` 0 means uncapped (`index.html` line 1691), and the A2 device cell ran with `cap 0` (HUD), so B4 was trivially true there; and the phone display varies between 60 and 120 Hz. Any B4 test must set `fpsCap` explicitly (60) and record it.

**B-C4 Generation token (blocking).** Define exactly: a new token is issued only at UNLOADED to QUEUED and FAILED to QUEUED; a request while QUEUED or LOADING returns the existing token and creates no new generation; the current token is cleared at every transition into UNLOADED or FAILED and at object removal; completion events (LOADING to READY, LOADING to FAILED, EVICTING to UNLOADED) and READY to ACTIVE must carry the current token and an allowed state, otherwise they are rejected without any state change. The counter is per registry, never per object, never reused, and registration or issuance fails (explicit error) at `Number.MAX_SAFE_INTEGER`.

**B-C5 Collision state.** `collision_state` has no setter and no transition in B; it stays `UNLOADED`. WS04 "visual change causes collision change = 0" is only meaningful if the test also proves no code path writes it (NC15, B-C10).

**B-C6 Chunk ID.** Provide a strict parser as well as the builder: accept only canonical `L<level>:<cx>:<cz>`, reject `-0`, leading zeros, `+`, spaces, unknown levels, non-safe integers; round trip builder(parser(id)) == id. Covered in WS02 and WS25.

**B-C7 Order and query validation.** Results sort with an explicit comparator: object_id by UTF-16 code-unit order (not `localeCompare`); chunk lists by (cz, cx). Query AABB must satisfy min < max on both axes (zero-area query is rejected, as for objects). Touching edges are not an intersection. A rejected call never changes the registry.

**B-C8 Limits.** Confirmed: 256 chunks per object (the largest WE-02 parcel covers 4) and 4,096 chunks per query (64 x 64 chunks, 8,192 m square; parcel x/z range is -687..218 and -910..1118). Both are named constants; tests exercise exactly at the limit and limit + 1 (256/257, 4,096/4,097); rejection, never truncation. A later task may need a larger query limit and must raise it in its own spec.

**B-C9 Aliasing and keys.** `register` copies bounds; queries and `snapshot` return fresh copies. Tests mutate the input after `register` and the returned value after a query and assert the registry is unchanged. `object_id` must be a non-empty string without leading or trailing whitespace; vectors `__proto__`, `constructor`, `toString` must behave as ordinary ids (use `Map` or a null-prototype object).

**B-C10 Extra negative controls.** Add NC13 (read `bounds_spec` order instead of `bounds_internal`), NC14 (return an internal reference instead of a copy), NC15 (a visual transition writes `collision_state`). Total 15. Each must trigger its own named assertion; table-driven mutations keep the line count down.

**B-C11 Fixture numbers (my recomputation, exact rational arithmetic).** 57 canonical records; 57 owner references; 16 owner chunks; 34 cross-chunk parcels (29 cover 2 chunks, 5 cover 4, 23 cover 1); maximum 4; **101 coverage references**; **22 distinct coverage chunks**. The test must compare per parcel against its own oracle and also assert these totals. Boundary vectors that exist in the data: `B1_R02_003`, `B2_R05_046`, `B3_R05_018` have an edge exactly on a multiple of 128 (the NC03 mutation changes their coverage); `B2_R05_055` ([-508,1013,-484,1035]) has its centre z exactly 1024, so the half-open rule decides its owner (-4, 8). Mutation sensitivity on this data: trunc owner (NC01) changes 43 parcels, minimum-corner owner (NC04) 28. `bounds_internal` is `[xmin,zmin,xmax,zmax]`, `bounds_spec` is `[xmin,xmax,zmin,zmax]`; the polygon bounding box equals `bounds_internal` for all 57.

**B-C12 Removal.** Removal is allowed in any visual state, invalidates the token and removes all owner and coverage references, and returns a copy of the removed record (including `resource_handles` and last `visual_state`) so a later task can dispose resources and cannot leak them silently. WS05 "completion after removal" relies on this.

**B-C13 Size.** index.html <= 350 changed lines (my estimate 220-300). Tests <= 650 combined, split Node <= 450 and Python <= 200 as a reporting guide; STOP rules at the 180 / 450 estimates stay. Martin approves 650 as a new task ceiling (the draft asks for it).

**B-C14 Measurement and CI (Claude-owned).** Independent measurement scripts live in `tools/we03/` (Claude), not in Gemini's allowlist. `we03_b_browser_check.py` stays thin: stability poll for scene content (as A2: scene meshes keep loading, BASE/BASE must be reproducible first), counts of meshes, draw calls, triangles, bodies, shapes, localStorage keys, and the zero-instance spy. Measurements use the main SHA at start; A1 and A2 historical numbers are not evidence. Presets PHONE_LOW, TABLET_MED, DESKTOP_HIGH (headless spoof for DESKTOP/HIGH, `PHONE_LOW` skips facades), CBD (-60,0) and Suburbs (-1060,-238), 800x450, 12:00 and 23:00. Claude adds the B tests to CI (path filter includes `we03_b_*`) and checks they really ran.

**B-C15 Pre-start gates and registration.** After Martin's approval: update T-018B Implementer to Gemini with the D-071 reason, register the spec, re-confirm full main SHA, D-013 protection, no open code PR, CACHE. Gemini does not start before all of these, and never edits `sw.js`, docs, specs or `.github/`.

## 3. Independent fixture verification (B-G11)

Exact `Fraction` arithmetic, no production code, `specs/we02/district_plan.json` `parcels` (the file lists 0 reserved and 4 excluded parcels, which are not in the 57): 57 unique parcel_ids, 57 owner references, 16 owner chunks, 34 cross-chunk, maximum coverage 4. These match ChatGPT's figures. Additional totals are in B-C11.

## 4. Decisions needed from Martin

1. Confirm that you selected Gemini (option B) under D-071 for T-018B only.
2. B4 and the eight pending device cells. Recommended: B has no runtime path, so B4 does not gate B and the eight cells are not required before Gemini starts. After B is released, re-measure the one baselined cell (S26 Ultra / PHONE_MED / CBD day, `?fps=1`, fpsCap fixed) and compare with the A2 numbers; the eight cells are required before the first task that makes runtime code active (C-series), as A2-C14 already says. Alternative: complete the eight cells first.
3. Approve the physics gate of B-C1 (D-029 method plus deterministic gates) and the 650-line test ceiling.

## 5. Not authorized by this review

T-018C1 and later, active streaming, numeric streaming budgets and WE-04..WE-09 stay unauthorized. This review registers nothing.
