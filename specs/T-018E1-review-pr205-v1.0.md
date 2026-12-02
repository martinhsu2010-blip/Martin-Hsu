# T-018E1 PR #205 review v1.0 (Claude-review)

PR #205 `claude-impl/T-018E1-predictive-scheduler` (Claude-impl), BASE `ab224eb`. Code review by Codex (read-only). Spec `specs/T-018E1-spec-v1.1.md` + G0 `specs/T-018E1-g0-review-v1.0.md` (D-102). Merged as `124d015` on 2026-12-02.

## Rounds
| Head | Codex | Claude-review | Finding |
|---|---|---|---|
| first head | CHANGES REQUESTED | (missed) | F1: C3 started speculative ids by origin; class must follow the requirement. Fixed in 86ebd3f. |
| 86ebd3f | CHANGES REQUESTED | confirmed in code | F1: C-E9 order (required initial > required LOD replacement > speculative initial) violated because the initial-start loop shared MAX_STARTS ahead of replacements. F2: E1 live step went INCONCLUSIVE after one interrupted attempt (D-101 needs a rerun). |
| bb95fe7 | CHANGES REQUESTED | APPROVED (missed it) | F1 resolved (G19C, NC34). F2 remainder: ready/started were skipped under INCONCLUSIVE; D-101 keeps readiness mandatory. |
| 23e5dde | APPROVED | APPROVED | `live_verdict` asserts ready/started unconditionally; `self_test` proves false readiness fails under CI-only INCONCLUSIVE. |

Lesson recorded: as for D, Codex caught gaps Claude-review approved; keep both reviews for HIGH-risk tasks.

## Final head 23e5dde
- Size: production 224 added+changed in `index.html` (<= 450; C3 1/30 and D 1/3 changed base lines), tests 451 + 193 = 644 (<= 1,200).
- Runs: syntax, frozen sections, Node checks C3/C4/D/E1 (E1: E1-G01..G42, WS14 398+381 crossings, 106+102 reversals, 0 visual / 0 collision misses by the independent oracle, 34 NCs RED) PASS; local C3, C4 and E1 browser checks PASS (live replay uninterrupted, E1 live attempt 1, D-101); CI 11/11. Main protection checked before the merge (PR required, enforce_admins, no force push or deletion, rulesets empty).
- Independent live evidence (headless, `specs/we03/e1_review/`): 0 visual misses at 60, 113.08 and 167.36 m/s (settled first), 0 D misses; e1wire.py shows the injected-raf seam. A teleport to the start is destination readiness (E2), not an E1 miss.
- Non-blocking note: if C3 fails alone, E1 shows it only through the snapshot.

## Release (D-103)
`we03-e1.yml`; E1 file allowlist and sw.js check pinned to the #205 merge; frozen-sections check re-pinned at 124d015 (C3, D, E1 strict); CACHE `vh-2026-12-01-03` -> `vh-2026-12-02-01`.
