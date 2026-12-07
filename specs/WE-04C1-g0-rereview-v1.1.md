# T-019C1 / WE-04C1 Spec v1.1 — G0 confirmation review (Claude-review)

**Verdict: APPROVE.** Date 2026-12-07. Reviewed file `WE-04C1-spec-v1.1.md`, 69,227 B, SHA-256 `f0bc032915eef25c1aa84c935e6fbecb1c13b79359b871322403440c83c67f79` (size and hash recomputed from the uploaded bytes; they match ChatGPT's handoff). Against `specs/WE-04C1-g0-review-v1.0.md` (PR #243), main `9421af6b967886bbe88bdb1143eabf199cd6c8ba`. This authorizes nothing: no registration, execution, legal clearance, asset import or removal, B2/B3/C2/C3, runtime change, CACHE, release or budget promotion.

## Method
Full read of v1.1 plus a line diff against v1.0 (56 changed lines). Every changed hunk maps to a condition (A, D, E, F, G, H, K), a one-sentence B/C/I/J/L pre-start pointer, or the version/hash/base references. No other text changed: scope, stages, base caps, the 22 NC rows (29 variants), the 54-slot table, roles and the authorization boundaries are byte-for-byte as in v1.0.

## Confirmation per condition
| Cond | Result | Where |
|---|---|---|
| A | CONFIRMED. One rule: stage draw only with written Claude-review approval at the 90% checkpoint, before any overrun; effective stage max = base cap + approved draw; draws sum to at most 200 with a reserve ledger; cumulative STOP 2,050; absent approval the base cap is the hard maximum. Reporting (80%) and review (90%) are measured on the base cap | §4 table row and Counting paragraph |
| D | CONFIRMED. A historical VERIFIED_DOCUMENTED record that stays PARTIAL solely for lack of exact-byte binding is a recorded gap, not evidence-complete and not a downstream blocker; any UNKNOWN or CONFLICT, including a previously non-UNKNOWN record, is a new issue in a separate C1 namespace and blocks like the original 11; the exception never excuses an original blocker | §3.1 status paragraph; C1-02 row |
| E | CONFIRMED. UR-A2-012/013/014 carried in C1b `usage_crosswalk.json` and C1d `unresolved_register.json`. I compared the three `missing_observation` strings with `unresolved_register.json` character by character: verbatim; `severity=report_only` and `responsible_next_task=T-019C1` also match | §3.2 table; §3.4; C1-05 row |
| F | CONFIRMED. NC-C1-23 (C1-02): RESOLVED_BY_RECORDED_DECISION with no evidence reference and no verified remediation reference fails even when an actual Martin decision exists; the valid control carries evidence or verified remediation; stated as supplemental, primary count stays 22 IDs / 29 variants | §3.1; §5.2 |
| G | CONFIRMED. NC-C1-19 (both variants) and NC-C1-20 (with the shuffled positive control) run on each stage's own artifacts in C1a, C1b and C1c; their commands, tests and fixture lines count in each stage's estimate and actual lines; no new primary IDs | §4; §5.2 |
| H | CONFIRMED. On any disagreement the more restrictive rights status stands until a recorded resolution; neither reviewer's verdict alone promotes a status | §5.3 |
| K | CONFIRMED. UR-A2-007/008/009 carry the brand/trademark documentary question, labelled as not a license finding | §3.1 table |

B, C, I, J and L are correctly left as Claude-review pre-start items (§3 opening paragraph; §5.3 for J).

## Notes carried into pre-start (not spec defects)
1. The stage estimate envelopes in the §4 table (250–320, 430–520, 120–220, 320–410) were not re-based for the added NC-C1-19/20/23 work. Condition I's real per-stage estimate artifact decides; if any stage's estimate exceeds its base cap plus a plausible draw, the spec returns to G0 rather than raising a cap.
2. C1a and C1c emit JSON but the schema text in §3.2 sits under C1b. Pre-start must freeze a stage-specific closed dispatch and schema for each C1a and C1c artifact so NC-C1-19/20 are constructible at those stages.
3. The registration approval must cover v1.1 by hash `f0bc0329…7f79`; any later byte change voids it.

## Next
Martin approves or declines the complete v1.1 with its conditions. If approved: registration PR with the eight decisions recorded separately (priority shift, spec and conditions, routing, scratch-only exception, bounded research, no-measurement disposition, caps and accounting, C1a-only release), then preflight B/C/I/J/L, then the exact-BASE C1a handoff. Nothing starts before Martin's explicit C1a release.
