# T-020C1 S1 Preflight Report — Claude-review (2026-12-09)

Subject: Claude-impl preflight report and scratch package `T-020C1_S1_preflight_scratch.zip` (authorized D-215; BASE a75ee26a). Claude-review ran no game dynamics; it re-read the delivered raw traces with its own projection code (route dump from the unchanged harness, hooks from `hooks_frozen.json`) and byte-diffed the counterfactual.

Verdict: **PREFLIGHT ACCEPTED AS EVIDENCE; RECOMMENDATION FAIL for the S1-C1 general metre walk (agree). No S1 values frozen. Nothing authorized.**

## Verification
- Manifest 248 of 248 hashes match (summary.json itself is the 249th file). `index_cf.html` differs from BASE `index.html` only by the one hunk at 8423-8434 (2 lines removed, 12 added; 14 changed lines); the hunk implements S1-C1 correctly (nearest-arc-length sample, ties to the farther one, guard 51, tight target unchanged).
- Recomputed from raw traces (90-210 m window, frozen hook mask for the clean metric): **R5:0** BASE ct p95 2.21 m, 13 recovery requests, permanent stall (4098 rows below 0.3 m/s); CF 1.59 m, 0 recoveries, completes. **Protected rows:** R0:3 clean p95 0.17 to 1.50; R0:698 0.16 to 1.19; R0:711 0.38 to 1.19 (report 0.16 to 1.34, my baseline differs on that row; the regression is the same); R9:4 CF stall (654 rows) with 2 recovery requests; R9:236 and R9:492 unchanged. **Hook-tail rows:** R0:1504 1.16 to 1.70; R1:430 2.60 to 1.76 (improves here). **Non-ring:** R2:154, R3:105, R7:185, R8:185 BASE 2.64-2.78 m (no illegal events), CF unchanged or +0.4 m on R3/R7/R8; R10:106 BASE 1.61 m, CF 0.84 m.
- Browser (real Chromium, `placeOnRoute`, production collision world): R5:0 BASE hits the deck rail at 11.38 s and stalls 54.5 s; R6:723 BASE also fails (p95 3.84 m, deck contacts); CF completes both with no contacts. Natural-rAF population replay did not reach the pinned exposure (7.7 s sim, 1-3 active cars): INCONCLUSIVE, recorded, not a pass.
- Ledger: 381 authored lines (352 in the nine test files plus 29 in matrix.sh, dbg.mjs, diag.mjs), crossing the 378 STOP by 3 with 39 lines left to the 420 cap; accepted as a disclosed overrun. The P-A inventory script had no file slot in S1-C7: a G0 omission, not an implementer fault.

## Findings
1. The ring defect is real and general: all 8 ring corners of R5/R6 fail at BASE in the harness, R5:0 and R6:723 fail in the browser; the metre walk removes every contact, stall and recovery on the ring (all dt, fallback model, browser). Mechanism confirmed by the single-variable counterfactual and the restoration check (restored copy byte-identical to BASE and reproduces the failure).
2. The general rule is not freezable: it worsens clean metrics on city rows (R0 near the junction hooks, the car takes about 20 m beyond the mask to recover; R3/R7/R8 corners where local spacing is 1.3-2.6 m, so targets move by a sample) and stalls R9:4 (cause undiagnosed; the stall is at idx 215-218 on the approach to the hairpin, speed 7.9 to 0.3 m/s over 3 s, and the harness uses an approximate suburb terrain, so a harness artefact cannot be excluded).
3. Ring still exceeds the 1.0 m clean p95 gate after the change (1.35-1.77 m) while having no contact and a large legal margin; the 1.0 m gate was written for city lanes and is not a ring criterion.
4. G02 is CHANGED, not closed: S0 sampled one gentle city curve; 90-degree city corners (R2/R3/R7/R8) cut about 2.7 m at BASE inside a 4-5 m legal margin with no illegal events, and the suburb curve R10:106 cuts 1.6 m. These are orderly but unmeasured before; no repair is proposed here.
5. Open: stress offsets, sliding oscillation metric, controller cost (node ratio 0.9-1.07, noise about 8 %), R9:4 cause, natural population exposure.

## Disposition and options (Martin decides)
- A ring-only repair is the evidence-supported scope: gate the metre walk on the existing ring route tag (`route.surface === 'ring'`), leaving every non-ring route byte-identical, which removes the protected-set regression by construction. It needs a new design by ChatGPT (replacing the "no route-family gate" rule and the 1.0 m ring gate with a legal-margin criterion: no deck contact, no stall, no recovery, margin floor frozen from the footprint oracle), a new G0 and a short re-run limited to the ring corners, the browser R5/R6 and the protected rows (expected parity).
- Or ACCEPT_EXISTING: the ring defect is documented, not repaired.
- G02 city/suburb corner findings are carried as unrepaired existing behaviour unless Martin asks for a separate design.
