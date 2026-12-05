# WE-04B1 G0 review (Claude-review) — spec v1.0 and v1.1 confirmation

Date: 2026-12-05. Reviewer: Claude-review. Spec of record: `specs/WE-04B1-spec-v1.1.md`.

## Verdicts
- v1.0: APPROVE WITH CONDITIONS (methodology only). Conditions B1-C1..C10: (1) merged main reference after PR #230; (2) mandatory Stage 1 raw archive, SOURCE_UNAVAILABLE and STOP; (3) Codex scratch-only no-PR archive delivery exception recorded in DECISIONS; (4) neutral option metrics for all 173 pairs, no recommendation field, OTHER/DEFER; (5) Q -> Martin decision gate -> D -> V with decision IDs, Q3 OPEN excludes district/protection; (6) frozen gate-to-NC table and degenerate-footprint rule; (7) line-count caps with unit, private committed sample, Claude-held input-hash ledger; (8) all 25 UR, DISC-01..05, A1 notes stay OPEN, A2-C10 only while runtime byte-identical; (9) B1-specific waiver, auto-revoked on runtime hash change, no performance measurement; (10) registration, contract freeze and final acceptance are separate gates.
- v1.1: APPROVE WITH CONDITIONS (confirmation). All ten conditions incorporated. No stale `a445e3e`/"unmerged" reference. Stage 1 archive name/size/SHA exact (1,012,304 B, 74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded; Stage 2/3 hashes match). Gate/NC table covers 20 NCs (1+2+3+3+4+1+3+1+1+1). Degenerate-footprint examples recomputed correctly; negative parent floor(k/2) correct.

G0 approval does not select any answer; UR-A2-015/016 remain unresolved; Q1/Q2/Q3 OPEN.

## Remaining conditions (handled in pre-start, `specs/we04/b1/prestart_audit.md`)
A. NC-B1-03 needs an isolated TEST_FIXTURE (production loads contain no WE03_TEST records; `syntheticGroupPresent` false).
B. NC-B1-04: CITY_ORIGINAL records carry roofs only as visual_refs (150 per DESKTOP load), no separate roof rows; the mutant adds a derived logical record from a roof reference.
C. NC-B1-11/12/13: membership/ownership exist only in B1's derived output; the exact valid fixture and mutable fields are recorded by Codex at Stage Q and confirmed by Claude before Stage D.
D. Caps 600/500/600/1,700 physical source lines leave no slack; shared helpers count against each stage.
E. Martin supplies the verified Stage 1 archive to Codex and to Claude.

## v1.2 addendum confirmation (2026-12-05)
APPROVE WITH CONDITIONS. Contract-only freeze is distinct from production authority; migration scope is the empty set and cannot bypass validation (B1-05 uses nonempty TEST_FIXTURE cases); B1-04/05/06 stay nonvacuous and close no UR; NC-B1-01..20 bindings unchanged with the NC-B1-09 (D-128 alone cannot resolve) and NC-B1-18 (B2 ready in empty-scope fixture) variants; D/V follow D-127; the Stage Q line gap stays recorded. Conditions: C1 Claude fixes the normalization formatter and parameters (line width 120) in the D/V handoff and Codex self-measures with it; C2 PR #232 merges first and D/V uses the merged main as BASE; C3 Codex verifies both the Stage 1 archive (74c9e970...) and the Stage Q archive (a3ec46a6...) by size and SHA; C4 Claude checks Stage D before Stage V is released. Final B1 acceptance wording must state contract-only acceptance, B2 still BLOCKED, UR-A2-015/016 and Q3 unresolved.
