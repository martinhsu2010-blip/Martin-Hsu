# T-018F1a review of PR #216 (Claude-review)

Final head `b588371835d4a0c146451f51d1e7a7746b1789cf`, BASE `55dc02d`, squash-merged as `598acbc` (Martin "合併", 2026-12-02 20:24). Two rounds.

## Round 1 (head 18fb515): CHANGES REQUESTED
- R1-1 S03 high-speed traversal missing but reported PASS (blocking).
- R1-2 scenario/gate/WS20 statuses hard-coded (blocking).
- R1-3 stale events without reason/counter checks; EV_STALE_C3 duplicated E2 call.
- R1-4 D12 constants copied without equality assertion.
- R1-5 runner at 591/600 lines.

## Round 2 (head b588371): APPROVED
- Scope: three new files only (169 / 599 / 196 lines, total 964 <= 1,050). `index.html` and `sw.js` SHA-256 identical to BASE (waiver D-108 holds).
- CI f1a, syntax, check green. Local run with independent integrity JSON: F1A_PASS (96 smoke runs, S01..S06, S03 real physics traversal at 82 and 167.36 m/s, 5 F2 manifests, F1-R02, frozen E2, 25/25 NCs RED, 52 evaluated assertion IDs). Two runs identical (E2 timing aside). Report validator F1A_PASS with NC29/NC30 and unevaluated scenario/gate self-controls RED.
- `main` protection intact (PR required, enforce_admins, no force push/deletion, rulesets empty).
- Note: per-smoke-run `status: 'PASS'` is set after a run completes without throwing (assertion failure aborts the run).

F1a gives no physical evidence beyond Node; browser evidence is T-018F1b. F1b stays unauthorized until Martin accepts F1a.
