# T-018F2 Spec v1.0 — Claude G0 review (v1.0)

Reviewer: Claude-review (D-081). Main reviewed: `34ae74bbb11745ca7bf750ab4aa1df5c522ed3e2`.
Spec under review: `specs/T-018F2-draft-v1.0-chatgpt.md` (ChatGPT, §§0–44).

## Verdict: APPROVE WITH CONDITIONS

The spec is sound: read-only, zero tracked-file allowance, D-068 respected, no numeric budget promoted.
Conditions G0-C1..C14 are binding on the final spec text. F2 is NOT registered and Gemini is NOT authorized until Martin approves the final spec.

## Q1–Q14 resolutions

| Q | Resolution (binding) |
|---|---|
| Q1 §7.2 | Historical normal-mode BASE = `0f756eb4cc631077682547bdf5fdb0c5c5912400` (accepted A1/B8 baseline). Pre-start audit must record CACHE, fingerprints, and intervening changes; same-build normal mode (`7.3`) is never a substitute (spec already says so). |
| Q2 §15 | Follow the accepted single-scene B8 method (900 warm / 360 rec / ≥5 pairs, `step(1/60,1/60,3)`), not six locations × 3 presets. Six-location allocation is too large; use B8 scene plus a documented repeat. A1 physics self-control was INCONCLUSIVE → spec must state the repeat / more-pairs rule and that INCONCLUSIVE ≠ pass. |
| Q3 §21–22 | Control A (C2a) is visual-only, one fixed LOD, no collision residency, no dynamic LOD. Full auto-LOD + collision apples-to-apples is NOT feasible. Approved alternative (pending Martin): matched fixed-LOD visual comparison + analytical collision comparison; combined benefit = PENDING_EVIDENCE. No runtime change. |
| Q4 §17 | Manifest ops are executable through the accepted test actor, E2 and C4. `SWEEP_AND_CYCLE` is ambiguous: pre-start audit must fix its exact op sequence. The browser driver reimplements invariants; Claude runs mutation spot-checks. No new runtime logic. |
| Q5 §18 | Keep the 51-run Gemini matrix (+ ≈5 PHONE_MED runs if Martin makes PHONE_MED mandatory). Claude's independent set = a 15-run subset of Gemini cells. |
| Q6 §28 | The 18-run device matrix matches `specs/we03/proposed_budgets.json` `device_protocol`. Map each run to day / night / chunk-switch (D-070 observed grouping). |
| Q7 §29–30 | A2 HUD windows are 60 s (COLD/WARMUP/MEASURE_1..3); percentiles cover only the last 60 s; counters cover the whole segment. A 120 s run = ≥2 consecutive MEASURE windows; B4 is evaluated at run level (duration-weighted mean). No P95 aggregation across windows. |
| Q8 §27 | Device workloads are human-driven specified paths. `we03sreplay` is camera-only and < 120 s; destination is API-only. Device URLs omit `we03destination=1`. |
| Q9 §9, §24 | No numeric budget is approved. HARD_GATE only what D-068 already lists (incl. B4); all other values stay SOFT_TARGET/PENDING_EVIDENCE. Headless never promotes (N8); only Martin promotes on MEASURED_DEVICE evidence. |
| Q10 §12 | Only the D-101 C3/C4 live-replay steps may be INCONCLUSIVE on GitHub Actions. Main HEAD has no CI run for `index.html`: WS27 cites the last CI run on an identical `index.html` (unchanged since `ae16590`) plus local reruns of `we03_c3_browser_check.py` / `we03_c4_browser_check.py`. |
| Q11 §26 | Claude independent measurements = candidate/runtime fingerprints, structural isolation, static render subset, B8 paired physics, baseline control, 15 dynamic runs, Control A alternative components, teardown, F1 full-profile, CI, existing regression, WE-01/02 integrity. Reuse `tools/we03/we03_baseline.py` (Claude-owned) in scratch; no tracked change. |
| Q12 §10 | Temporary instrumentation (URL flags, A2 `fps=1`, console/probe scripts in scratch) is sufficient. No permanent tool change; any needed edit stops F2 (STOP condition). |
| Q13 §38 | Existing A1 evidence (`specs/we03/baseline_report.md`, `a1_findings.md`, `*_device_*`) must NOT be overwritten. New F2 evidence goes in a new directory (`specs/we03/f2/`). |
| Q14 §23, §36 | A valid but unmet benefit reference is reported honestly (met / missed / unmeasurable per metric); under D-068 Martin chooses retain-and-open-correction / revise method / revise target. No unilateral relaxation; N9 shared-atlas breakdown mandatory. |

## Binding conditions

- **G0-C1** (§7.2) Name BASE `0f756eb` and require identical measurement definitions.
- **G0-C2** (§15) Replace the six-location allocation by the B8 method; state INCONCLUSIVE handling.
- **G0-C3** (§22) Adopt the Control A alternative above only after Martin approves it.
- **G0-C4** (§17) Define `SWEEP_AND_CYCLE` exactly in the pre-start audit.
- **G0-C5** (§18) Keep 51 runs; PHONE_MED mandatory only if Martin decides so.
- **G0-C6** (§28) Reconcile 18 runs with `proposed_budgets.json`.
- **G0-C7** (§29) Define B4 at run level; no percentile aggregation across windows.
- **G0-C8** (§27) Human-driven device workloads; no `we03destination=1` on devices.
- **G0-C9** (§12) State the main-HEAD CI gap and the local-rerun rule.
- **G0-C10** (§26) Fix Claude's independent set as above.
- **G0-C11** (§10) STOP on any tracked-file change.
- **G0-C12** (§38) New evidence path only; never overwrite A1 files.
- **G0-C13** (§36) Benefit-reference miss handled by Martin's decision, never by relaxation.
- **G0-C14** Final WE-03 acceptance needs Martin's explicit approval; no WE-04 or production migration.

## Decisions needed from Martin

1. Approve Option B (Gemini supports with F2-A; Claude F2-B; Martin F2-C).
2. Approve the Control A alternative (fixed-LOD visual + analytical collision; combined benefit PENDING).
3. PHONE_MED mandatory in F2: yes / no.
4. If a benefit reference is missed: you decide per G0-C13.

## Next after approval

Pre-start audit (exact commands, ops-to-interface table, baseline selection, A2/device procedure, report schema, CI plan) and a separate English Gemini handoff (candidate SHA, scope, STOP conditions).
