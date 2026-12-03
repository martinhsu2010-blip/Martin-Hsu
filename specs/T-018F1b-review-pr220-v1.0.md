# T-018F1b review of PR #220 (Claude-review)

Final head `e6de3697d8a76af8651755da55553f3f71efe189`, BASE `0359853`, squash-merged as `78071c7` (Martin "合併", 2026-12-03 08:28). Two rounds.

## Round 1 (head c8ccdcf): CHANGES REQUESTED
- R2-1 BR rows retried up to 4 times on Timeout/network error/crash with nothing recorded (hidden exception, D-101 spirit).
- Notes: BR08 fixed LOD (see below); BR01/BR02/BR09-BR12 share the common destination lifecycle (spec gives labels only); WS19 also accepts cached same-origin repo files (today 103/103 PRECACHE).

## Round 2 (head e6de369): APPROVED
- R2-1 fixed: one retry at most, crash signatures only, `attempts` per BR case and in `browserReport.attempts` (all 1 locally). Thread pool removed (sequential rows), no change in checks.
- Scope: one new file (559 lines, max column 197). `index.html` and `sw.js` SHA-256 identical to BASE (D-108 holds). CI f1b, syntax, check green.
- Local run with independent integrity JSON: PASS (profile full, 122/122 cases, 30/30 gates, 30/30 NCs RED, 79 evaluated assertions, 3 validator self-controls RED); without integrity JSON: INCONCLUSIVE (never PASS). Save stabilizes at observation 2/2 (fresh, representative, online, offline) and equals the BR04 save; cache `vh-2026-12-02-02` 103 entries, 0 unauthorized, offline READY.
- `main` protection intact (PR required, enforce_admins, no force push/deletion, rulesets empty).

## BR08 supersession
`tools/test/we03_f1_cases.json` (F1a, frozen) lists BR08 as fixed LOD 0; binding addendum C2 of `specs/T-018F1b-prestart-audit-v1.0.md` sets BR08 = LOD 1 and the executed full report uses C2. C2 governs; the manifest entry is superseded and not edited (F1a files stay frozen).

F1a and F1b together provide Node and headless-browser (SwiftShader) evidence only. F2 (full performance/physical measurement) remains unauthorized.
