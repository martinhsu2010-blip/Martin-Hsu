# T-022B Site A v2 houses on by default — spec v1.0 (DRAFT)

Risk: HIGH (changes what every player renders; performance). Size: SMALL.
Design: Claude. Implementer: (Martin chooses: Codex or Claude Code, in a separate conversation). Spec review: the other of Codex / Antigravity. Review: Claude-review (separate conversation).
Base: main `0cf2797` (T-022 released, D-276).

## 1. Goal
Martin (2026-12-13, own words: 改成預設開): Site A v2 houses (T-022) show by default. `?house=0` turns them off. Martin waived the s8 device FPS check of T-022 (own words: 我覺得不用測了 / 不用 record); his one phone sample with houses on: PHONE_MED avg 81.2 FPS, worst 1 s 61 FPS, max frame 25 ms.

## 2. Behaviour
2.1 Gate in the `T022-SITE-A-V2` block becomes: load the module unless `house` is exactly `0`, and never with `showcase=0`. Any other value (missing, `1`, `yes`, empty) = on.
2.2 Nothing else in `js/site-a-v2.js` changes: same budgets (spec T-022 v1.3 s6), same failure path (load or build error leaves the original Site A visible, `v2State='failed'`).
2.3 No change outside the `T022-SITE-A-V2` block in `index.html`. No new assets.

## 3. Allowed files
- `index.html`: only inside `T022-SITE-A-V2` (the gate line).
- `tools/test/t022_site_a_v2_check.py`: flip the on/off cases (s5.1).
- Existing tests that inspect the ORIGINAL Site A (s4): only adding `house=0` to the page URL they open, nothing else. List each one in the PR.
- Forbidden: `js/site-a-v2.js`, everything else in `index.html`, `we03_frozen_sections_check.mjs`, physics, saves, traffic, `sw.js`, docs (Claude does sw.js/docs at release).

## 4. Existing tests
Default-on means tests that open `index.html` with no query now get v2 (originals hidden after the async install). These read the original Site A and may break:
T-014B1 (`t014b1_site_a_check.mjs`, VM test: likely unaffected, it does not run the block), T-014B2 (`t014b2_site_a_facade_check.py`), T-014B3, `coverage_browser.py`, WE-03 C1, C2, C2B, C3, C4, D, E1, E2 browser checks.
4.1 Implementer first runs every one of them unchanged with the new gate, and reports pass/fail per test.
4.2 A test that fails only because v2 replaced the original Site A gets `house=0` added to the URL it opens (T-014B tests test the original facades, which still exist and still ship when `house=0` or on failure). Any other failure: STOP and report.
4.3 Accepted WE-03 tests are frozen (D-105). Adding `house=0` to a WE-03 test URL counts as lock maintenance: allowed only for the URL query, listed in the PR, and Claude-review re-runs that test on main and on the PR.
4.4 `pwa-cache-check` syntax and cache checks, and every other CI job, must pass.

## 5. Tests
5.1 `t022_site_a_v2_check.py`: the "enabled" cases become `''`, `?house=1`, `?house=yes`; the inert cases become `?house=0` and `?house=1&showcase=0` (and `?showcase=0`). The gate mutation becomes "replace the gate with `true`": must be rejected by the `?house=0` case. Every T-022 v1.3 s6/s7 measurement (budgets, paired BASE parity, draw calls <= +18, build time, screenshots) now runs with no query (default) as well as `?house=1`.
5.2 Default page and `?house=0`: physics and save bytes equal to BASE (T-022 v1.3 s7.9 method).
5.3 Failure path with default query: network fault and build fault leave originals visible.

## 6. Done
Draft PR on `codex/T-022B-default-on` (or `claude/T-022B-default-on`), CI green, report: per-test result of s4.1, list of files touched for s4.2, the s5 numbers. Stop and report instead of widening scope.

## 7. Rollback
If players report lag: one-line gate revert (back to `=== '1'`) plus CACHE bump; no data migration (no save changes).
