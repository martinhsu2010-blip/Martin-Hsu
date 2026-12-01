# T-018E1 Predictive Streaming Scheduler: Claude G0 review v1.0 (Claude-review)

Reviewer: Claude (Claude-review role, COLLAB v3.7 §1.1). Reviewed text: `specs/T-018E1-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft v1.0). Checked on main `2bc0c33c69a82c26c8e65b068287c1795a0f30cb` (CACHE `vh-2026-12-01-03`, no open PR). Date 2026-12-01.

## Verdict: APPROVE WITH CONDITIONS
Genuine coordination fits with a smaller seam than the draft assumes: C3 and D already take their frame callback from the injected `env.raf` and expose `tick()`, so one E1 frame callback can own the only frame epoch and run D, then C3, with no second autonomous loop (C-E1). D needs one boot line and no logic edit; C3 needs about 25 lines for the shared budget, speculative demand and class-separated ordering (C-E3). The draft leaves the WS14 visual deadline open; C-E10 fixes it. Conditions C-E1..C-E16 bind and win over the draft. Four choices are Martin's (section 4).

## 1. Facts checked in the code
- C3 (`WE03C3-VISUAL-LIFECYCLE`, frozen at 32fee42): `createController(env)` reads `raf`/`cancelRaf`, `clock`, `getPreset`, `getPlayerPosition`, `lodPolicy`; `tick()` order: budgeted completion drain (R1), retries, `reconcile()` every 250 ms (footprint distance, ENTER 650 / LEAVE 750 fixed, 0.9 / 1.1 x D2OUT in auto), C4 LOD evaluation, evictions (<= 4), activations (<= 2), replacement commits (shared with activations), starts (<= 2, in flight <= 4), replacement starts, collect. Budget: `more = () => units === 0 || now() - t0 < PARAMS.FRAME_MS` (2 ms; the first unit is always allowed). Start order: aged first, then distance, then object_id. Boot: synchronous in its section; auto waits for C4's `bootAuto`. Snapshot exposes the observer (`source`, position).
- D (`WE03D-COLLISION-LIFECYCLE`, frozen at 32fee42): `createController(env)` with `raf`/`cancelRaf`, `world`, `cpuClock`; `tick()` every frame: verify ownership, observe all non-static bodies, contacts/constraints, reconcile, drain, protection, prepare <= 4, add <= 4, remove <= 4; read-only `postStep` observer per session; simulated-time readiness; boots synchronously when `we03collision=1`.
- C4 is policy only (`getPolicy()`); it never executes work.
- Every subsystem loop today is its own `requestAnimationFrame` chain; nothing outside their sections calls `tick()`.
- Reactive visual radius vs the preload formula `D_preload = max(128, 4 s x v + 64)`: 128 m at 0, 264 m at 50, 516 m at 113.08, 733 m at 167.36 m/s; C3 enters at 650 m (fixed) and 585 / 675 / 765 / 1,080 m (auto, PHONE_LOW / PHONE_MED / TABLET_MED / DESKTOP_HIGH). Prediction reaches beyond the reactive envelope only above about 130 m/s (PHONE_LOW auto) or 147 m/s (fixed), and never on DESKTOP_HIGH. Expect a low speculative hit rate below those speeds; E1's main value in v1.0 is the shared epoch and budget.
- Streaming CPU budgets are PENDING_EVIDENCE (D-068); the 2 / 4 ms figures are report-only targets.

## 2. G0-01..G0-20
| Item | Result |
|---|---|
| G0-01 class | A (own frame callback, no game-loop hook), C-E2 |
| G0-02 seams | Injected `env.raf` + `tick()` (no new execution API), C-E1 |
| G0-03 boot | C-E4 |
| G0-04 whitelist | C3 <= 30, D <= 3 changed base lines, C-E3 |
| G0-05 epoch | One E1 frame callback, D then C3, C-E1 |
| G0-06 clocks | Visual wall clock, physical simulated time, never mixed, C-E6 |
| G0-07 corridor | Pass with own B registry query, C-E7 |
| G0-08 thresholds | 100 ms, 120 degrees, 64 m kept; discontinuity as C4, C-E7 |
| G0-09 demand | Speculative visual only; required sets never shrink, C-E8 |
| G0-10 priority/aging | Class before aging, C-E9 |
| G0-11 budget | Shared target, D mandatory first, C-E5 |
| G0-12 atlas | Unchanged (built at session start), C-E5 |
| G0-13 generations | C-E8 |
| G0-14 WS14 oracle | C-E10 (Martin's choice 2 sets the visual deadline) |
| G0-15 D safety | No D logic edit, C-E11 |
| G0-16 matrix | C-E12 |
| G0-17 D-101 | Martin's choice 3, C-E13 |
| G0-18 size | Feasible, C-E14 |
| G0-19 split | Not needed unless the checkpoint fails, C-E14 |
| G0-20 classes | Draft HARD_GATE list stands with C-E10; budgets report-only, C-E15 |

## 3. Conditions (binding)
**C-E1 Execution authority and epoch (G0-02, G0-05).** In predictive mode E1 creates the C3 and D controllers through their exported `createController` with an injected `raf` that only stores the callback (never calls `requestAnimationFrame`) and `cancelRaf` that clears it. E1's single session-owned `requestAnimationFrame` callback is the only frame epoch: it runs D's stored callback first (collision readiness and protection are mandatory, P0), measures it, then runs C3's stored callback with the remaining shared budget (C-E5). No subsystem loop runs on its own, so the same work cannot execute twice; a test asserts exactly one `tick()` per subsystem per E1 frame. No production animate hook, no `physicsWorld.step` change, no `renderer.render` wrapper by E1.

**C-E2 Class A (G0-01).** Normal mode: function definitions and the frozen `__VH.we03e1` export only (no rAF, timer, listener, scene object, body, GPU resource, storage, queue). D-087 class A: structural identity plus task tests; device runs information only.

**C-E3 Allowed edits (G0-04).** D (<= 3 changed base lines): the boot block does not start D when `we03predict=1` is present (E1 creates it). C3 (<= 30 changed base lines): (1) the boot block does not start C3 (fixed or auto) when `we03predict=1`; (2) `more()`/`unit()` use `env.budgetMs()` when provided (else `PARAMS.FRAME_MS`); (3) `reconcile()` adds `env.speculative()` object ids to the desired and retained sets as speculative entries (never removing a required one) and marks them; (4) the start sort puts required before speculative before applying aging, distance and object_id. Without `env.budgetMs`/`env.speculative` every accepted behaviour, snapshot and export is unchanged (C3 Node/browser checks unchanged and green). All other sections stay frozen. The lock PR re-adds a bounded-edit mode for C3 and D whose self-controls pick lines the task does not change (lesson from D-096).

**C-E4 Activation and boot (G0-03).** `we03predict=1` is valid only with a valid `we03stream=N` (40/57/60/120, any `we03slod`) and `we03collision=1`; duplicates, other values, missing stream/collision, `we03test`, unsupported preset fail closed before allocation. E1 boots from its section after D END: it builds one C3 controller (with C4's policy when `we03slod=auto`) and one D controller with the same N and preset, and starts both. `__VH.we03c3`/`we03d` keep their accepted boot snapshots in predictive mode (they own no live session); E1's snapshot embeds both controllers' snapshots. Without `we03predict` nothing changes.

**C-E5 Budget (G0-11, G0-12).** Shared target per frame: 2 ms (PHONE_LOW, PHONE_MED, TABLET_MED), 4 ms (DESKTOP_HIGH), report-only. D's tick is mandatory and always runs; C3 receives `budgetMs = max(0, target - D elapsed)`. C3's accepted first-unit rule stays: when the remainder is 0 the one allowed unit is recorded as a minimum-progress exception (count, duration), never hidden. All accepted subsystem limits unchanged. Atlas/mask creation stays in C3's session preparation (N6); first GPU upload stays indivisible and is reported apart from scheduler CPU time.

**C-E6 Clocks and observations (G0-06).** Visual channel: C3's observer (replay pose when valid, else player) on the wall clock; physical channel: D's relevant bodies on simulated time. Prediction uses the visual channel only; it never changes D's required set or calibration. Deadlines are compared only inside their own clock domain.

**C-E7 Prediction (G0-07, G0-08).** Every 100 ms (wall): origin = visual observer, direction = normalised horizontal velocity, endpoint = origin + direction x `D_preload`; corridor = segment with 64 m lateral padding; candidates = canonical objects whose footprint intersects the corridor, found through E1's own B registry (`queryAABB` on the corridor bounds, then exact footprint-to-segment distance <= 64 m), deduplicated by object_id; below 1 m/s no speculation. Reset on source change, session change, invalid sample, gap > 1,000 ms or implied speed > 200 m/s (C4 rule). Reversal: dot of successive valid directions <= -0.5.

**C-E8 Demand and cancellation (G0-09, G0-13).** Sets as the draft section 13; collision speculation is not in v1.0. A speculative id leaves the set when the corridor no longer covers it; C3's accepted cancel/evict path then applies (queued dropped, loading made stale by its own token, active kept while inside C3's retention radius). Required work is never cancelled because a speculation ended. E1 prediction generation is diagnostic identity only; commit validity stays with C3/C4/D generations. >= 100 delayed/out-of-order speculative completions tested.

**C-E9 Priority (G0-10).** Classes P0 (D, mandatory, own tick) > required visual starts and commits > required LOD replacement > speculative starts > eviction/cleanup; aging (1,000 ms) applies within a class only, so speculation never overtakes required work. C3's accepted in-tick order (drain, evictions, activations, commits, starts) is kept; class ordering governs the start queue. Finite-workload test per draft section 20.

**C-E10 WS14 oracle (G0-14).** An independent oracle computed from the canonical fixture data and the input trace (not from E1's lists):
- Visual: an object is necessary when the visual observer's footprint distance <= `D12` of the session preset (fixed mode: PHONE_MED's 300 m); it must be ACTIVE in C3 (any committed LOD, mesh attached) at that moment, else a miss (Martin's choice 2).
- Collision (physical scenarios only): D's WS13 rule (relevant body within boundingRadius + speed x 3/60 s + 1 m of a box not in the world) evaluated by the oracle from body positions and world membership.
- Events: >= 100 chunk-boundary crossings (128 m chunks, negative coordinates, exact boundaries, diagonals, multi-chunk steps, up to 167.36 m/s) and >= 100 reversals (>= 120 degrees), deterministic seed and trace, each checked at every frame until the next event. Teleports/S5 count as discontinuities, never as crossings. Interrupted or late = miss.

**C-E11 D safety (G0-15).** D runs unmodified apart from the boot line: membership-based readiness, per-step protection, three clear steps, final recheck and TEARDOWN_PENDING stay as accepted; E1 never adds or removes bodies. E1 teardown keeps its frame callback alive (running D's tick) until D reports OFF.

**C-E12 Matrix (G0-16).** Node: WS14 events with the real C3 (fake three) and D (real cannon-es) controllers driven by E1 in one harness. Browser: 4 presets start/teardown; 57 S1/S2/S6 camera traces (visual evidence); a physical probe/vehicle traversal at 82 and 167.36 m/s (collision evidence); 120 stress-only; normal mode inert.

**C-E13 D-101 (G0-17).** Claude-review runs the C3 and C4 browser checks locally on every reviewed head. WS14 is counted only in the deterministic Node harness (never interrupted). Martin's choice 3 decides whether the E1 browser check's live real-time progress assertions follow the D-101 CI rule.

**C-E14 Size (G0-18, G0-19).** Estimate: parse/boot 30, controller wiring and epoch 45, visual observation and discontinuities 30, corridor and own B registry 45, reversal/generation 25, speculative set 30, budget accounting 35, teardown 25, snapshot 40 = about 305, plus C3 <= 30 and D <= 3 changed lines. Ceilings 450 production (added + changed, including C3/D edits) / 1,200 tests, checkpoints 225 / 700. Over: stop and split E1a (epoch, budget, boot) / E1b (prediction, WS14).

**C-E15 Acceptance (G0-20).** Draft section 33 HARD_GATE stands with the C-E10 oracle; 2/4 ms, hit rate, residency, queue age, frame times and device runs are report-only. Comparison as draft section 32 (Control R = accepted reactive C3/C4/D, same traces).

**C-E16 Tests.** Draft E1-G01..G42 and NC01..NC30 stand, plus NC31 (a subsystem loop registered with the real `requestAnimationFrame` in predictive mode) and NC32 (speculative start sorted before a required one by aging).

## 4. Martin's choices
1. **Architecture (recommended: E1 drives D and C3 through injected frame callbacks).** One frame epoch, no double execution, D logic untouched, C3 about 25 lines. Alternative (draft wording, per-unit grants inside both subsystems) needs far larger C3/D edits and likely a split.
2. **WS14 visual deadline (recommended: ACTIVE by the preset's D12, 250-500 m; 300 m in fixed mode).** Stricter (e.g. ACTIVE by the entry radius) would make reactive misses at high speed likely; looser makes WS14 meaningless.
3. **E1 browser live steps under D-101 (recommended: yes, same CI-only rule).** WS14 itself is counted in Node and is never INCONCLUSIVE.
4. **Size (recommended: one task, 450 / 1,200).** Split only if the checkpoint fails.

## 5. Process
Claude-impl implements in its own conversation; Claude-review (this role) verifies in a separate conversation; Codex reviews the code read-only; both reviewers approve the same head SHA before Martin's "合併". After Martin's "批准": registration (TASKS, DECISIONS D-102, spec v1.1), lock PR (C-E3 bounded mode), pre-start audit (boot order, injected-raf wiring probe), handoff with the full BASE SHA. No implementation, CACHE change or T-018E2 authorization before that.
