# T-020C1 S0 Binding Addendum v1.0 (Claude-review, 2026-12-09)

Applies to `specs/T-020C1-spec-v1.0.md` with `specs/T-020C1-g0-review-v1.0.md` (conditions C1-C1..C1-C10, D-208). Martin approved (D-209) and authorized S0 (D-210). Where this addendum and the spec differ, this addendum wins. S0 is diagnostic only: no PR, no repository edit, no runtime change.

## Frozen S0 method
1. **Execution BASE:** main `e026d574275e6015f7ee4be3153df5dc0784a2b4` (index.html/sw.js unchanged since design BASE 6759b16b). Verify the hashes in the handoff before running; any drift is STOP.
2. **Stage A, static (no dynamics):** inventory all 11 routes (id, sample count, spacing min/median/max, tightTurn indices, surface tag, elevation range, closed-loop seam, non-adjacent minimum separation and its location, ordinary-AI reachability via `findInitialTrafficSlot`). Compute metres for lookahead, 15-sample turn window and search window per route (G05). Freeze fixtures (lowest id/index per class plus max-curvature and min-separation cases; class tags kept; ABSENT classes proved) and the legal margin (road half-width minus half chassis width from the Kenney bounds; `elevatedTrafficClearance` for elevated) before any dynamic run, and write the frozen file hash into the report. If Stage A shows no plausible gap, stop with a NO_CHANGE report.
3. **Stage B, dynamic (only if Stage A allows):** `tools/test/traffic_harness.mjs` unchanged; verify tick/step parity against production `physicsWorld.step(FIXED_TIME_STEP, dt, 3)` first. Placed-car cells: dt 1/60, 1/30, 0.05 x seed 1 x two fresh processes (determinism check). Population and model-fallback controls: seeds 1-3. Spawn through `placeOnRoute`, settle <= 10 s, drive from the preceding segment, measure entry to exit + 5 s, cap 60 s, report timeouts. Stress offsets (+/-0.5 m, +/-5 deg) labelled separately. Instrumentation external or in-memory only, with an uninstrumented parity check.
4. **Oracle and metrics:** topology-aware projection using prior progress, unwrapped arc length, elevation to disambiguate stacked surfaces, ambiguity = INCONCLUSIVE. Report p50/p95/max cross-track, signed progress, heading error, steering total variation per metre, completion time, wrong-leg transitions, contact/illegal-footprint events, recovery count, stationary periods separately. Thresholds per C1-C5 (frozen margin may only tighten 1.0 m).
5. **Negative controls (C1-C8):** wrong-leg jump, wrap misclassification, stacked-road confusion, stale/missing row, recovery masking, false pass; all detected on test copies before any verdict is used.
6. **Caps:** <= 450 authored test lines (baseline <= 250, oracle <= 120, controls <= 80); STOP at 405; no borrowing; no hidden generated executable; scratch files outside the repository.
7. **No browser, device or performance work in S0.** Existing tools run unchanged only if the handoff lists them.

## Deliverables
Report with disposition per gap (G01..G05 and G04): CONFIRMED / NOT_CONFIRMED / INCONCLUSIVE / OUT_OF_SCOPE; recommendation NO_CHANGE / ACCEPT_EXISTING / one S1 candidate; denominators and untested segments; raw traces and machine-readable summary with manifest hashes; command log; omissions. No S1 values are frozen by S0.

## STOP
D-207/main drift, hash mismatch, cap 405 reached, negative control fails, ambiguous oracle, protected source edit needed, role isolation doubt, or any request to edit repository files.
