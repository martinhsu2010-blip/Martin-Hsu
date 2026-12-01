# T-018C4 Dynamic LOD Controller: Claude G0 review v1.0 (Claude-review)

Reviewer: Claude (Claude-review role, COLLAB v3.7 §1.1). Reviewed text: `specs/T-018C4-draft-v1.0-chatgpt.md` (verbatim ChatGPT draft v1.0). Checked on main `e745be591f63fbaf1b89d71b1e965803aba7f9b5` (CACHE `vh-2026-12-01-01`, no open code PR). Date 2026-12-01.

## Verdict: APPROVE WITH CONDITIONS
The split of policy (C4) from execution (C3) is right and fits the accepted code. Five points in the draft do not fit the code or the evidence and are corrected here: boot order (C4-C2), the 7 unsupported presets (C4-C3), projected size (C4-C5), the discontinuity rule (C4-C6) and cooldown on staged loading (C4-C7). Conditions C4-C1..C4-C16 bind and win over the draft. Three choices are Martin's (section 4).

## 1. Facts checked in the code
- C3 (`WE03C3-VISUAL-LIFECYCLE`, lines 14100-14462) is fixed-LOD per session: `start({count, lod})`, one `protoRes[p]` per prototype with one `gd` (geometry data), one `gKey` `GEOMETRY:we03c3/<p>-mesh@1#lod<n>` and one `gFactory`; atlas, mask and material keys carry no LOD and are already shareable across LODs. Each object holds its own geometry and material handles (`entry.handles`) and one mesh in group `we03_c2_fixture`.
- C3 parser (`parseStreamQuery`) accepts `we03slod` only as `0|1|2`; `auto` is `INVALID_WE03SLOD`. The C3 tests do not assert on `auto`.
- C3 boots synchronously inside its own IIFE (`live.start(...)` when `bootQ.mode === 'STREAM'`) before anything after C3 END is evaluated. C3 is the last section before `</script>`; the C3 test requires C3 to sit directly after C2b END, so C4 must go after C3 END.
- C3 `start()` rejects any preset outside `we03c2.getConstants().SUPPORTED_PRESETS` = PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH (C2a, frozen). The other 7 presets cannot run a streamed session without changing C3's preset gate.
- C3 params: ENTER 650 / LEAVE 750 m, RECONCILE 250 ms, FRAME 2 ms, starts 2, in flight 4, activations 2, evictions 4, aging 1000 ms, retries 250/1000 ms, `NON_RETRYABLE` (11 C1 codes, R2) and the budgeted completion drain (R1). Commit work runs in C3's own rAF `tick()`, never inside `renderer.render`.
- `QUALITY_CONFIG.presets` has exactly the 11 names in the draft. Camera FOV 60° (68 at speed, 72 with nitro), near 0.5, far 2600.
- Speed: A1 code-derived ceilings 81.94 / 113.08 / 121.28 / 167.36 m/s (base, nitro, max upgrade, both; `specs/we03/a1_findings.md` item 5). Replay S6 peaks at 78 m/s.
- Fixture prototypes (C2a `PROTOS`): R01 30×28×8.4 m (+4 roof), R02 44×38×10.4 (+6), R05 18.6×18×5.4 (+2), R08 21×20×12 (+3); triangle ceilings LOD0/1/2 e.g. R02 20,000 / 5,000 / 600.
- Locks: the C3 Node test's outside-block check has an empty AUTHORIZED list and would fail on a new C4 section; the A2, B, C1, C2a and C2b locks list sections explicitly; the frozen-sections check pins A2..C2b at 7961aa8 and does not cover C3.

## 2. G0-01..G0-16
| Item | Result |
|---|---|
| G0-01 C3 seam | Conditional, C4-C1 (C3 executes, C4 decides; bounded C3 edits) |
| G0-02 parser and boot order | Conditional, C4-C2 (C3 defers auto boot; C4 calls `bootAuto`) |
| G0-03 preset compatibility | Conditional, C4-C3 (4 presets run; 7 fail closed) |
| G0-04 seven extra rows | PENDING_EVIDENCE, C4-C3 (kept as data, not runnable) |
| G0-05 projected size | Deferred, C4-C5 (cannot change any decision for these fixtures) |
| G0-06 look-ahead | Pass with change, C4-C6 (0.5 s / 64 m kept; discontinuity by implied speed) |
| G0-07 staged loading | Pass with change, C4-C7 (cooldown only on reversals) |
| G0-08 generations | Pass, C4-C8 |
| G0-09 atomic replacement | Pass, C4-C9 (geometry swap on the existing mesh only) |
| G0-10 resource keys / textures | Pass, C4-C10 |
| G0-11 one scheduler, R1/R2 | Pass, C4-C11 |
| G0-12 Class A | Pass, C4-C12 |
| G0-13 locks | Conditional, C4-C13 |
| G0-14 size 450 / 1,000 | Feasible without projected size, C4-C14 |
| G0-15 WS06/WS07 evidence | Pass, C4-C15 |
| G0-16 comparison | Pass, C4-C16 |

## 3. Conditions (binding)
**C4-C1 Seam (G0-01).** C4 section `WE03C4-LOD-CONTROLLER` (after C3 END) owns only: the preset table, pure policy functions (footprint distance, LOD selection with hysteresis, OUT entry/retention, velocity and look-ahead, cooldown), parsing of `auto`, and `__VH.we03c4` (`getConstants`, pure policy functions, `snapshot`). C3 remains the only owner of the session, registries, handles, mesh, scheduler and replay. C3 receives the policy through one injected `env.lodPolicy` object; with no policy C3 behaves exactly as accepted (fixed mode). Allowed C3 edit categories: (1) accept `lod: 'auto'` with an injected policy; (2) per-LOD geometry data, key and factory per prototype (`protoRes[p].lods[n]`), the accepted fixed-mode keys unchanged; (3) replacement queue, prepare, commit, cancel, retry inside the existing scheduler; (4) dynamic radii in `reconcile()` from the policy; (5) deferred auto boot (C4-C2) and replacement diagnostics in a C3 sub-object `snapshot().lod` that exists only in auto mode. Fixed-mode `snapshot()`, `getConstants()` and export shapes stay identical.

**C4-C2 Boot order (G0-02).** C3 `parseStreamQuery` accepts `we03slod=auto` (mode STREAM, `lod: 'auto'`); every other accepted and rejected case is unchanged. In auto mode the C3 boot does not start; C3 exports one new function `bootAuto(policy)` that starts the single `live` session with the injected policy, only when the boot query is auto, at most once (second call rejected, no second session). The C4 section calls it at the end of its IIFE. `__VH.we03c3.snapshot()/teardown()` keep controlling that one session. Without a valid flag neither section allocates anything.

**C4-C3 Presets (G0-03, G0-04).** C4's table has all 11 rows exactly as the draft (positive, ordered D01 < D12 < D2OUT; tested). Auto sessions run only on the 4 C2a-supported presets; on the other 7 the session fails closed with `UNSUPPORTED_PRESET` (C3's existing gate, not edited). The 7 extra rows stay PENDING_EVIDENCE and are not approved values. No nearest-row fallback. Draft section 25 "all 11 presets" becomes: 4 run, 7 fail closed.

**C4-C4 Radii.** Auto mode: entry 0.90 × D2OUT, retention 1.10 × D2OUT (PHONE_LOW 585/715, PHONE_MED 675/825, TABLET_MED 765/935, DESKTOP_HIGH 1080/1320); the query box covers retention + 1 m; canonical dedup as in C3. Fixed mode keeps 650/750. Comparisons: entry inclusive (`d <= entry`), retained while `d <= retention`, evictable only at `d > retention`. LOD upgrade at `d <= 0.9 × D`, downgrade at `d >= 1.1 × D`, otherwise keep. Residency reconcile stays at 250 ms; LOD evaluation runs at the preset interval as its own budgeted unit.

**C4-C5 Projected size (G0-05): deferred, not implemented.** For the four prototypes the vertical extent reaches 88 reference px only within 78-216 m and 220 px only within 31-100 m (FOV 60°, camera height 1.6-40 m, footprint distance), i.e. always inside the distance thresholds D12 >= 250 and D01 >= 100 of every row. The rule cannot change a decision for this fixture and its thresholds have no evidence. PENDING_EVIDENCE for real buildings (WE-04+); C4-G13 and NC25 are removed.

**C4-C6 Look-ahead (G0-06).** Keep 0.5 s horizon and 64 m cap (167.36 m/s × 0.5 s = 84 m, capped). Replace the fixed "128 m in one sample" discontinuity with: reset when the implied speed between two valid samples exceeds 200 m/s (above the 167.36 m/s ceiling) or the gap exceeds 1,000 ms, or the source changes. Look-ahead affects upgrades only; downgrades and OUT use current distance; never residency.

**C4-C7 Staged loading and cooldown (G0-07).** New objects: LOD2 first, then LOD1, then LOD0, each only after the previous is committed (series N2). The 500 ms cooldown (from successful commit) blocks a change of direction only; consecutive steps in the same direction are not delayed (otherwise a near object needs >= 1 s extra to reach LOD0). Cancellation, eviction and teardown are never blocked. Initial pop-in and staged-upgrade latency are reported separately; WS06 does not cover them.

**C4-C8 Generations (G0-08).** Replacement identity = session id + object_id + B generation token + replacement generation + requested LOD. B stays ACTIVE throughout a replacement; no new B transitions. A stale completion releases only its own handles and never commits, reactivates, overwrites a newer LOD or touches the committed handles.

**C4-C9 Atomic replacement (G0-09).** Only the geometry of the existing C3-owned mesh is swapped (`mesh.geometry = candidate`), inside C3 `tick()` (never inside a render call); the staged second-mesh alternative is not approved. Material and textures are shared across LODs, so the material handle is unchanged. Order: acquire candidate geometry handle (budgeted) -> validate identity -> swap -> release the replaced geometry handle. Failure before the swap keeps the old geometry. A mesh never references a disposed geometry.

**C4-C10 Resources (G0-10).** One C1 registry per session; geometry keys `GEOMETRY:we03c3/<p>-mesh@1#lod<n>` (same scheme as fixed mode); geometry data per LOD prepared in budgeted units (one per prototype per LOD used by the preset); atlas, mask, material shared across LODs (no per-LOD textures). TRANSIENT and the monotonic clock as D-092.

**C4-C11 Scheduler and failures (G0-11).** C3's scheduler only; replacement prepare, commit, cancel cleanup and release are units under `more()`/`unit()`; commits share the 2/frame activation limit, loads share starts 2 and in flight 4. Priority: cancellation/cleanup, initial LOD2, upgrades, downgrades; aging and object_id ties as C3. Replacement retries separate from initial-load retries, 250/1000 ms, superseded requests never retried, `NON_RETRYABLE` -> exhausted immediately with the old LOD kept. C3 R1/R2 tests stay green unchanged.

**C4-C12 Class A (G0-12).** Normal mode: function definitions and frozen exports only (no rAF, timer, listener, registry, scene object, storage, physics). No game-loop hook. D-087 class A: structural checks + task tests; device run information only.

**C4-C13 Locks (G0-13), by Claude-review before the handoff.** One lock PR: add `WE03C4-LOD-CONTROLLER` to the AUTHORIZED lists of the A2, B, C1, C2a, C2b and C3 outside-block checks; extend `we03_frozen_sections_check.mjs` with C3 in bounded-edit mode: the C3 text at e745be5 is pinned, and the C4 PR may remove or change at most 40 of its lines (insertions unlimited but counted in the 450 ceiling); self-controls for 41 changed lines and for an edit to A2..C2b. No assertion in an accepted test is weakened. After C4 is released, the release PR pins the new C3 and C4 text as frozen.

**C4-C14 Size (G0-14).** Estimate without projected size: parser/boot 15, preset table 15, pure policy (distance, hysteresis, OUT, velocity, cooldown) 70, per-LOD resources 30, replacement lifecycle 110, scheduler/priority 30, radii 10, diagnostics 35, teardown 20, exports 10 = about 345 (+-15%). Ceilings: 450 production (added + changed, C3 edits included), 1,000 tests; checkpoints 225/600. Over the ceiling: stop and return to G0 (split: C4a policy + per-LOD resources, C4b replacement).

**C4-C15 Evidence (G0-15).** Node: C4-G01..G36 minus G13, with WS07 as 100 oscillations per boundary in both start states at policy and controller level, and WS05 >= 100 stale replacement completions. Browser: a render-boundary probe (wrap `renderer.render` in the test) asserting for every retained ACTIVE object exactly one attached mesh with a non-disposed geometry, during >= 100 real replacements (WS06); 40-object 100-cycle growth check (WS11); 57/120 S1/S2/S5/S6 on PHONE_MED and TABLET_MED accelerated, one real-time replay; PHONE_LOW S6 high-speed; DESKTOP_HIGH PostFX (GPU spoof); 7 unsupported presets fail closed. The C3 browser test stays unchanged and green.

**C4-C16 Comparison (G0-16).** Claude-review compares Control B (C3 fixed LOD2) with Experimental C as the draft section 26, plus a matched run where C uses C3's 650/750 radii in a test-only controller instance to isolate the LOD effect. No improvement percentage is a gate; timed-out cells are reported.

## 4. Martin's choices
1. **Unsupported presets (recommended: 4 run, 7 fail closed).** The alternative (enable all 11) requires changing the frozen C2a preset list or bypassing it in C3; neither is justified before the 7 mappings have evidence.
2. **Projected size (recommended: defer).** Implementing it adds about 40 lines and tests for a rule that cannot change any decision on this fixture.
3. **Size (recommended: one task at 450 / 1,000).** A split costs a second implementation conversation and second reviews.

## 5. Process
Implementer Claude-impl in its own conversation; Claude-review (this role) in a separate conversation and never reads the implementer's conversation; Codex read-only code review; both reviewers approve the same head SHA before Martin's "合併". Order after Martin's "批准": registration (TASKS, DECISIONS D-095, spec v1.1 entry point), lock PR (C4-C13), pre-start audit of the seam on the then-current main, handoff with the full BASE SHA. No implementation, CACHE change or T-018D authorization before that.
