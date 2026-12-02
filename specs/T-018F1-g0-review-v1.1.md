# T-018F1 G0 re-check of spec v1.1 (Claude-review)

Spec: `specs/T-018F1-spec-v1.1.md` (design BASE `16c84fe`, CACHE `vh-2026-12-02-02`). Earlier v1.0 was returned APPROVE WITH CONDITIONS (C-F1-1..14; ChatGPT draft not committed). Checked against the source at `16c84fe`; I ran the frozen `tools/test/we03_e2_destination_readiness_check.mjs` there (full history, exit 0, ~12 s, exactly one `E2 report:` line matching the spec regexp). Nothing else was executed: F1a negative controls, F1-R02 and the offline host are pre-start work.

## Verdict: APPROVE WITH CONDITIONS

C-F1-1..14 are incorporated; the C-F1-5 waiver is consistent in sections 0, 28, 32 (item 5) and Appendix A. The conditions below (B1..B10) are binding addenda to v1.1 and take precedence over the spec text where they differ.

## Binding addenda

- **B1 (E2 subprocess format, section 14).** Real report fields: `ws15{total,ft,rs,maxMs,unready,dup}`, `ws16{total,commits,allSevenVerified}`, `stress{60,120:{state,maxOwnedBodies,softExceeded}}`. Assert ws15 total 40, ft 20, rs 20, unready 0, dup 0; ws16 total 20, commits 0, allSevenVerified true (the report has no WS16 FT/RS split); stderr empty; terminal PASS is the line `^RESULT: PASS` (multiline). `stress.120.softExceeded: true` is accepted report-only and is not a failure.
- **B2 (history).** The E2 test runs `git show 0304b69:index.html` and `12ee42e:index.html`; in a shallow checkout it exits 1. F1a CI uses `fetch-depth: 0` and the runner reports a clear prerequisite error when the history is missing.
- **B3 (canonical source, sections 6 and 16).** The canonical fixture source is `specs/we03/fixture_plan.json` (sets 40/57/60/120 with 40/57/60/120 objects). Destinations are read from `window.__VH.we03e2` / the accepted `DESTINATIONS`, not copied.
- **B4 (fixed LOD, section 7).** Accepted `we03slod` values are 0, 1, 2 or auto. Allocation approved: seed 1801 = LOD0, 1802 = LOD1, 1803 = LOD2 (fixed runs only; auto runs keep the C4 policy). The fixed value is part of the run identity.
- **B5 (reversals, section 12).** Replace the four extra reversals by a per-run minimum of 2 observed reversals (aggregate at least 192). Crossings, lifecycle cycles, stale events and hysteresis oscillations keep the section 12 minimums, derived from observed state.
- **B6 (seeds, section 9).** Use a fixed deterministic PRNG (no `Math.random`), at least 4 independently reorderable events, and assert pairwise distinct event-order fingerprints for the three seeds while invariants stay identical.
- **B7 (profiles, section 29).** `we03_f1_cases.json` must already list every F1b case (BR01..BR12, S07/S08, WS17..WS19, F1-R01, NC24..NC28) with its assertion IDs, because F1b may not edit F1a files. Only that explicit list may be NOT_RUN in the F1a profile; NOT_RUN on any F1a case is rejected. The F1a verdict token is `F1A_PASS`, never `PASS`.
- **B8 (integrity, section 24).** A-SCOPE, A-RUNTIME and A-WORLD results are computed by Claude's CI and enter the report as an `integrity` input; Gemini's runner does not compute them for itself.
- **B9 (size and mutation).** Physical line ceilings stay as in section 4; add checkpoints at 300 and 600 lines for the runner and a maximum of 200 columns per line (E2 has lines up to about 400). F1a must write its own loader (the E2 `loadStack` is not exported). "Mutated temporary runtime copy" means in-memory string mutation of the extracted sections with an exactly-once anchor assertion; any file written goes under the OS temp directory only.
- **B10 (pre-start probes before F1a registration).** Claude builds the REMOVE_PENDING scenario (F1-R02) from accepted interfaces and runs NC06, NC07, NC10, NC12 and NC16 to confirm RED on their assertion IDs; if either fails, return to specification review. For F1b: confirm the save has no time-varying field (otherwise two equal consecutive saves never occur: STOP), and confirm the offline hosting method (`pwatest.py` hard-codes `localhost:8777/vice-horizon-pwa/` and `/usr/bin/google-chrome`).

## Checks passed without conditions
F1 test-only (four files, zero runtime lines); canonical populations unchanged; 32 configurations and 96 runs feasible in Node; camera replay is never physical evidence; WS15/WS16 are executed, not reimplemented; 60/120 correctness stays hard-gated (section 8); no new D-101 exception; Playwright pin 1.55.0; provisional budgets report-only (D-068); F2 and WS23/24/27/28 untouched; gate-to-assertion table (section 26) complete.
