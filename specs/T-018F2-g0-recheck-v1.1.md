# T-018F2 Spec v1.1 — Claude G0 re-check (v1.1)

Reviewer: Claude-review (D-081). Main: `34ae74bbb11745ca7bf750ab4aa1df5c522ed3e2`, CACHE `vh-2026-12-02-02` (verified in sw.js).
Spec: `specs/T-018F2-spec-v1.1.md`. Prior review: `specs/T-018F2-g0-review-v1.0.md` (PR #223).

## Verdict: APPROVE WITH CONDITIONS

All of G0-C1..C14 are incorporated (§44 table checked line by line). M1–M3 match Martin's quoted approval text. Seven new binding addenda (R-A1..R-A7) below close the open design proposals. They are execution-contract items for the pre-start audit; none changes scope, none needs a runtime change. F2 stays unregistered and Gemini unauthorized until Martin approves v1.1 + these addenda.

## R1–R17

| R | Result |
|---|---|
| R1 | PASS. C1→§8, C2→§16–17, C3→§22–23, C4→§18, C5→§19, C6→§27, C7→§30–31, C8→§28, C9→§13, C10→§26, C11→§7/11/42, C12→§40, C13→§38, C14→§43. |
| R2 | PASS. §1 M1–M3 equal the quoted approval; M4 correctly reserved. D-116 will record M1–M3 (+M4 reservation). |
| R3 | PASS. `0f756eb4cc631077682547bdf5fdb0c5c5912400` resolves. It is the T-018A2 commit: A2 diagnostics exist at BASE, WE-03 flags and counters do not, so BASE comparisons use renderer counters, A2 fields and B8 physics (corrected in `specs/we03/f2/prestart_audit.md` F-1) — see R-A1. |
| R4 | PASS WITH CONDITION R-A2 (extension rule needs a non-cherry-picking validity definition). |
| R5 | PASS. 4 presets × 6 locations × 2 times = 48 cells. Pre-start must list the comparison conditions and total cells (R-A3). |
| R6 | PASS. Checked against `we03_f1_cases.json`: S01 pop 60, S02 60, S03 120, S04 57, S05 60 are all in the manifests' applicable populations, and PHONE_MED is in every manifest's presets. |
| R7 | PASS. The 51-run base is every applicable scenario×population×preset combination, so all 15 CL rows are members (CL02/05/07/11/14 = PM01..PM05). Covers 5 families, 4 presets, 4 populations. |
| R8 | CONDITIONAL, R-A4. S05 starts at 20 m/s; a full sweep + unload + reload inside 30 s may not fit. |
| R9 | PASS WITH CONDITION R-A5. |
| R10 | PASS WITH CONDITION R-A6. |
| R11 | PASS. A-COL is labelled analytical and forbids all-resident physics-time / FPS claims. |
| R12 | PASS. Combined benefit remains PENDING_EVIDENCE; §36 G17 and §43 preserve it. |
| R13 | CONDITIONAL, R-A7. |
| R14 | PASS. Duration-weighted run average; window percentiles never averaged; run-wide percentile only from raw samples. A2 per-window average availability is confirmed in pre-start (R-A7). |
| R15 | PASS. Byte-identical `index.html` is not sufficient alone; §13 requires the other inputs (workflows changed since: F1 workflows in #219) and local reruns on the candidate. |
| R16 | PASS. New evidence only in `specs/we03/f2/`; A1 files protected by §40. |
| R17 | PASS. §43 and §37 keep Martin's explicit F2 and WE-03 acceptance; no WE-04 or production migration. |

## Binding addenda

- **R-A1 (§8.2).** The BASE harness is a scratch driver at `0f756eb`, same measurement definitions as the candidate. Metrics that BASE cannot emit (WE-03 flags and counters) are NOT_APPLICABLE for BASE, not zero.
- **R-A2 (§17).** Group validity is decided only from the baseline self-control interval [1/1.10, 1.10], never from the candidate ratio. All groups (initial, repeat, extension: 5 pairs each, max 15 pairs) are reported. If the control is out of interval in every group, the result is INCONCLUSIVE and goes to Martin. The ratio of a valid group is reported per group; pooling only if declared before execution.
- **R-A3 (§15).** Pre-start audit lists every comparison condition and total cell count. Claude's independent static subset (proposed): 4 presets × {B1, CBD, Suburbs} × {12:00, 23:00} = 24 cells for BASE-vs-candidate normal mode, plus the matched Control A fixed-LOD cells. Fixed before execution.
- **R-A4 (§18.1).** Pre-start includes a headless feasibility probe of SWEEP_AND_CYCLE in 30 s using accepted actor speeds (ceilings in `proposed_budgets.json`). Manifest timestamps stay frozen. If unload + reload cannot complete before DEST_SUPERSEDE, STOP and return to G0.
- **R-A5 (§26.2).** Mutation spot-checks bind to manifest invariant IDs (A-VIS-01/02, A-RES-01..03, A-COL-01/02, A-DST-03/05), are injected into scratch copies of `index.html` (hash recorded), and each must fail the intended assertion, not just throw.
- **R-A6 (§22.3).** The fixed LOD is chosen once (recorded in pre-start), identical for Control A and C+; shadow-pass accounting is identical. Resource accounting separates shared atlas from unique resources (N9).
- **R-A7 (§27–29).** Before Martin tests: (a) prove each of the 40- and 60-building fixture workloads is reachable with existing mobile controls; (b) confirm A2 shows per-window average FPS and the fields listed in §30 (otherwise mark the metric UNAVAILABLE); (c) verify the §28 URLs with the accepted flag parsers; (d) split the 18 runs into sessions with cooling breaks.

## Observation (not a failure)

A1 analytical replay estimates exceed the interpolated PHONE_LOW and PHONE_MED triangle references (133 000 vs 120 000; 189 000 vs 160 000). They stay SOFT/PENDING_EVIDENCE, analytical only, and are watch items for measurement.

## Next

After Martin's approval: pre-start audit (37 items of §41), D-116 (M1–M3 + this approval), register F2, then a separate English Gemini F2-A handoff.
