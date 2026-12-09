# T-020C1 S1 Preflight Addendum v1.0 (Claude-review, 2026-12-09)

Applies to `specs/T-020C1-S1-spec-v1.0.md` under `specs/T-020C1-S1-g0-review-v1.0.md` (S1-C1..C12). Wins over the spec where they differ. Preflight = scratch and test copies only; repository edits 0; no PR, branch, release, CACHE or docs by the implementer. Requires Martin's separate "授權"; this addendum authorizes nothing by itself.

## Inputs
Execution BASE = main at authorization (re-pinned; code hashes of `index.html`, `traffic_harness.mjs` recorded and checked). S0 evidence ZIP delivered by Martin; the 144-file manifest re-verified; `frozen_fixtures.json` used as is (10 fixtures: 7 PASS, R5:0, two hook-tail rows). The accepted S0 oracle and baseline runner are the starting source (provenance and diff recorded).

## Stages (stop and report after any failed stage)
- **P-A inputs/oracle/masks:** static inventory of all 11 routes (spacing per sample, min/median/max, seams, ring corners of R5/R6 with keys), hook intervals frozen by route and sample bounds, metre-lookahead target error table (BASE target vs nearest-arc-length target) for all routes at speeds 0-20 m/s, guard bound derived. Oracle validated against the S0 traces (reproduce R5:0 max cross-track 2.2218 m and the 15 controls) before any candidate run. Output a frozen manifest hash.
- **P-B browser BASE:** real Chromium on a local origin via `__VH`; ordinary AI placed on R5 and R6, production collision world, no forced speed/steering; R5 excursion/stall must reproduce (else INCONCLUSIVE, stop); R6 recorded as a control; one natural-rAF ring population replay with a pinned minimum of active ordinary cars and duration.
- **P-C counterfactual:** a test copy of BASE with only the ordinary lookahead replaced by the S1-C1 walk (diff audited byte-for-byte, no other change). Run the S1-C3 matrix BASE vs CF; restoration check (original lookahead in a copy reproduces the R5 failure); same-state parity of speed law, force/brake, tight target, `routeIdx` writes; browser R5/R6 CF; hook-zone, 7 PASS + 2 hook-tail non-regression; population control; controller cost and allocation inspection.
- **P-D report:** per-gap dispositions, all rows with raw traces, manifest hashes, command log, untested list, line ledger; recommendation: one frozen candidate (exact hunk, guard, rounding) or FAIL / INCONCLUSIVE / SCOPE_NEEDS_DESIGN / ACCEPT_EXISTING. No S1 values are frozen by the preflight.

## Caps and STOP
Cumulative authored test lines follow S1-C7 (<= 420, STOP 378; per-file caps as listed); the preflight consumes the same ledger as S1. STOP: input/hash drift, missing package, oracle or control failure, R5 not reproduced in the browser, causal failure of the counterfactual, any non-ordinary-lookahead change needed, hook zones worsening, required gate failing, cap checkpoint, request to edit the repository or release.
