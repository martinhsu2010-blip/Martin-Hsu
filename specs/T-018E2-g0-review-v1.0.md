# T-018E2 G0 review v1.0 (Claude-review)

Spec reviewed: `specs/T-018E2-draft-v1.0-chatgpt.md` (v1.0 DRAFT, design BASE `2a2507c`). Source audited at `2a2507c` (E1 released, D-103): C3 `reconcile`/`observe`, D `observe`/`reconcile`/`isReady`, E1 `frame`/`predict`/`teardown`, `fastTravelTo`, `teleportTo`, TASKS Gemini qualification, COLLAB §4.3.

## Verdict: APPROVE WITH CONDITIONS

The scope is right (isolated Class A test path, E1 keeps the only frame epoch, additive destination demand, independent oracle, 40/20 matrices). It cannot be approved or registered as written for the reasons in C-E2-1..C-E2-6; the rest are clarifications for spec v1.1.

## Source findings that drive the conditions
1. **D has no destination-demand input.** D's required/retained sets come only from `observe()` = every non-STATIC body in `world.bodies` (position, speed, boundingRadius). The same `relB/relV` list also feeds the swept protection test and the WS13 readiness-miss counter. A virtual destination observer put into `relB` would (a) change protection for bodies near the destination and (b) count WS13 "misses" for an observer that does not exist. The seam must feed `reconcile` only (a separate demand list), never `relB`.
2. **C3 has no "required but remote" class.** `reconcile` derives `desired` from one observer `o`; E1's `env.speculative` ids join desired/retained but are classified speculative (`s.req` = C3's own ENTER set). Reusing `env.speculative` for the destination would start destination visuals in the speculative class, after required LOD replacements (wrong under C-E9). A separate destination-required hook that adds ids to `s.req` is needed.
3. **Both oracle read paths already exist read-only.** C3 `inspect()` exposes `group` (attached meshes) and `chunkReg`; D `inspect()` exposes `world`, `byId`, `owned`. E2 and the oracle need no new accessor.
4. **`teleportTo` zeroes velocity** and sets position/heading, `refreshTreeColliders`, camera, Site A `resetLOD`. The arrival speed of both request types is therefore 0, so D's R_enter at arrival is `max(140, 0*1+64) = 140 m` (R_leave 180 m). WS13's miss envelope (`boundingRadius + speed*3/60 + 1 m`) is a tiny subset of that and is too weak to prove safe continuation.
5. **Test-only withholding.** C3 `completionDelay` and D `delayOf/faultOf` already exist as env hooks. D ignores non-finite delays (`Infinity` => no delay), so tests must withhold with a large finite delay (> 5,000 ms) or a fault.
6. **Production reset paths:** `teleportTo` has two callers (line 9315 and `fastTravelTo`); `fastTravelTo` blocks on `DELIVERY.job` except literal id `SHOWCASE_SITE_A`, at initiation and in the 300 ms callback. The full direct-position-reset inventory is still a pre-start audit item (A1).
7. **Governance:** TASKS says the first Stage 3 high-risk task needs a separate test-completeness assessment by Martin. COLLAB §4.3: two failed review rounds returns Gemini to Stage 2. D and E1 each needed three rounds with Codex catching what Claude-review missed.

## Conditions
- **C-E2-1 (E1 acceptance).** Implementation stays blocked until Martin's E1 acceptance is on `main` (D-104; docs PR #207 was open at review time).
- **C-E2-2 (Gemini governance).** Martin explicitly approves (a) E2 as Gemini's first high-risk collision task, i.e. the test-completeness assessment, and (b) the consequence that two failed review rounds means Stage 2. Claude-review recommends also requiring a Codex read-only review of the Gemini head (cheap; D and E1 needed it). Martin decides; it must be settled before implementation (spec §38).
- **C-E2-3 (D seam).** One bounded D edit: an optional env hook returning destination demand points `{x, z}`; `reconcile` treats each as an extra observer with speed 0 for required/retained only. They are never added to `relB/relV`, never feed protection, never count WS13 misses, and are not "relevant bodies". Readiness is D's existing `isReady` (RESIDENT and `inWorld`). D <= 20 changed BASE lines.
- **C-E2-4 (C3 seam).** One bounded C3 edit: an optional env hook returning destination-required ids; they are added to `s.req`, `desired` and `retained` (never cancelled while required) and are classified required initial starts (C-E9 order unchanged: required initial > required LOD replacement > speculative). C3 <= 15 changed BASE lines. Do not reuse `env.speculative`.
- **C-E2-5 (E1 seam).** E1 changes limited to: pass the two hooks into the C3/D envs, one post-execution readiness/commit callback after D then C3 in the same frame (no second rAF, no timer), and teardown delegation. E1 <= 25 changed BASE lines. The 250 ms C3 reconcile cadence is part of the 5,000 ms budget; E2 must not force extra reconciles.
- **C-E2-6 (envelopes).** Destination collision requirement: every canonical box with footprint distance <= `R_enter(v_post)` (v_post = 0, so 140 m) from the destination must be RESIDENT and in the world; retention 180 m. Destination visual requirement: canonical objects within the session preset's C4 D12 (auto) or 300 m (fixed), not C3's larger ENTER set; any committed LOD counts.
- **C-E2-7 (commit).** Commit runs synchronously inside E1's frame callback after D and C3 (between physics steps): revalidate everything, then apply one complete mutation set (position, velocity 0, angular velocity 0, orientation from the destination heading, wake) or none. FAST_TRAVEL and RESPAWN must have defined, different mutation sets (RESPAWN adds upright orientation/state fields of the test actor only). Commit authorization is single-use. No `teleportTo`, no production state write.
- **C-E2-8 (timeout).** Injected monotonic clock (as E1 `env.clock`). Deadline = start + 5,000 ms; commit allowed only if `now < deadline`; `now >= deadline` => TIMED_OUT (timeout wins). Deadline never resets. D's simulated-time clock is not used for it. Browser success cases use the injected clock or a margin so a slow headless run cannot turn a success into a timeout; WS15/WS16 counts are Node-harness gates, browser runs are integration evidence.
- **C-E2-9 (clearance and actor).** Test actor = the approved car body (half-extents 1 x 0.75 x 2.25, as in D's probe) as a real non-static body in `physicsWorld`; clearance = oriented-box overlap test against canonical collision boxes plus terrain-relative height, written independently of E2's own readiness code. The destination is never relocated. Exact destination coordinates are chosen in the pre-start audit from canonical B1-B3 fixture data (positive and negative coordinates, near and far), recorded in spec v1.1.
- **C-E2-10 (mission policy).** Test policy adapter only. Restriction checked at request and at commit. Synthetic ids use a reserved prefix (`E2_`); only the literal production id `SHOWCASE_SITE_A` keeps the exception, and E2 never uses it. A frozen-source check proves `fastTravelTo`, `teleportTo`, `DELIVERY` code are unchanged. The A1 reset-path inventory is re-run in the pre-start audit.
- **C-E2-11 (fade).** E2 uses an injected presentation adapter. Production code never touches `#travel-fade`; the browser test may bind the adapter to that element from the test script. Every terminal path (SUCCEEDED, TIMED_OUT, CANCELLED, FAILED, teardown) restores presentation.
- **C-E2-12 (matrices).** WS15: 40 successful commits (20 FAST_TRAVEL + 20 RESPAWN) from an explicit data table of cases covering the listed dimensions (4 presets, cold/warm, fixed/auto, near/far, positive/negative, visual-first/collision-first, concurrent source demand, repeated destinations), each verified by the independent oracle immediately before commit; unready commits = 0. WS16: >= 20 timeout cases as listed, each asserting the seven spec outcomes. >= 100 stale events (G34). All 30 negative controls must fail their intended assertion; NC27 (protected body removal) and NC28 (teardown while D pending) must edit accepted code through the bounded sections or a mutated test copy, not an unauthorized frozen section.
- **C-E2-13 (limits).** C3 limits (starts 2, in flight 4, activations 2, evictions 4) and D limits (prepare 4, add 4, remove 4, SOFT 32 bodies / 128 shapes) are unchanged. Source plus destination collision demand can exceed the SOFT 32 bodies in dense fixtures: WS15 runs on 40/57 fixtures; 60/120 are stress reports only (D-098).
- **C-E2-14 (D-101).** The E2 browser check must not depend on the C2b live replay for success evidence (camera replay is not physical evidence). If any real-time live step is used, it follows D-101 from the start (rerun once, CI-only INCONCLUSIVE after two interrupted attempts, ready/started and cleanup mandatory, with a self-test of the decision function). No automatic CI exception for E2.
- **C-E2-15 (Stage 3 measurements).** Claude reproduces paired BASE vs head measurements in normal mode: >= 5 matched locations, `PHONE_LOW` and `DESKTOP_HIGH` (plus `TABLET_MED`), physics step median ratio <= 1.25 (T-005B's 1.35 is a reference only), bodies delta 0, shapes delta 0, `renderer.info.render.calls` delta 0, raw numbers and control validity recorded; active-session numbers reported separately. Claude also writes its own independent destination/oracle probe from canonical data (the implementer's oracle is not the only check).
- **C-E2-16 (size and checkpoints).** Production ceiling 350 added+changed lines including bounded edits (E1's production was 224; D's 402), tests 1,000 combined (E1's were 644 for 42 G + 34 NC, so 40 G + 30 NC + two matrices fits only if the matrices are data tables). Checkpoints 175 production / 600 tests. Overrun => STOP and split.
- **C-E2-17 (locks).** Claude does the lock maintenance PR before registration: frozen-sections check back in bounded mode (C3 15, D 20, E1 25; accepted self-controls on pinned base text), AUTHORIZED lists in the C3/C4/D/E1 tests and allowlists add `WE03E2-DESTINATION-READINESS`, E2 workflow. The implementer touches none of them.
- **C-E2-18 (boot).** `we03destination=1` requires a valid E1 activation; E2 attaches to the single E1 session and never creates a second E1/C3/D. An invalid or duplicate `we03destination` fails closed (E2 OFF, reason reported) without altering accepted E1 behaviour. E1's boot lines already skip C3/D when `we03predict` is present; the same ordering must hold with `we03destination`.

## G0-01 .. G0-22
| # | Decision | Verdict |
|---|---|---|
| 01 Class A | Class A holds if no normal-mode hook exists | Approved (C-E2-5/18) |
| 02 Gemini Stage 3 routing | Needs Martin's decision on first high-risk assessment, two-round consequence, Codex review | Condition C-E2-2 |
| 03 Integration seams | Audited; D and C3 need new optional env hooks, E1 wiring | Conditions C-E2-3/4/5 |
| 04 Bounded-edit whitelist | E1 25 / C3 15 / D 20 changed base lines, the categories above only | Approved with categories |
| 05 Activation and boot order | Attach to the one E1 session; fail closed | C-E2-18 |
| 06 Coordinates and actor | Car body, coordinates fixed in pre-start audit from canonical data | C-E2-9 |
| 07 State machine and supersession | As spec; READY -> PREPARING allowed before deadline; fresh request_id per request | Approved |
| 08 Source/destination coexistence | Additive hooks; no fake observer in `relB` | C-E2-3 |
| 09 Visual radius and oracle | Preset D12 / 300 m, any committed LOD | C-E2-6 |
| 10 Collision envelope and clearance | R_enter(v=0) = 140 m, world membership; OBB clearance | C-E2-6/9 |
| 11 Priority and budget | Consistent with C-E9 if destination ids are required initial starts; no second budget | C-E2-4/13 |
| 12 Timeout boundary | `now < deadline` commits; `>=` times out | C-E2-8 |
| 13 Fade adapter | Injected adapter; no production DOM change | C-E2-11 |
| 14 Mission restrictions | Test policy adapter plus frozen-source check; no Site A broadening | C-E2-10 |
| 15 Commit atomicity | One synchronous mutation set or none, single-use authorization | C-E2-7 |
| 16 WS15 40 cases | Approved as a deterministic data table | C-E2-12 |
| 17 WS16 20 cases | Approved; withholding via large finite delay or fault | C-E2-12 |
| 18 Stale/teardown | >= 100 stale events; E2 never stops E1 while D is TEARDOWN_PENDING | Approved |
| 19 Browser matrix and D-101 | Browser is integration evidence; no replay dependence | C-E2-14 |
| 20 Stage 3 measurements | Spec's list plus Claude's own oracle probe | C-E2-15 |
| 21 350 / 1,000 lines | Feasible but tight; checkpoints stay | C-E2-16 |
| 22 Sequential split | Not required now. If checkpoint 175/600 is exceeded, split E2a (request identity, state machine, visual+collision readiness, timeout, teardown) / E2b (adapters, fade, mission policy) | Not required |

## Next
Martin decides C-E2-2 and the Codex-review question; ChatGPT issues spec v1.1 with C-E2-1..18, the exact destination table (after the pre-start audit) and the per-type mutation sets; Claude-review re-checks v1.1, runs the pre-start audit, the lock maintenance PR and the registration PR. Nothing is registered or authorized yet.
