# Antigravity G0 prompt — T-032 H-W2 spec v0.1 (read-only)

Review `specs/T-032-HW2-spec-v0.1.md` (branch `claude/T-032-hw2-spec`, or main once merged) against `specs/T-032-world2-spec-v1.2.md` (s4, R1, R2, R3, R4 #1, R7, R10, C1) and `tools/world2_s0/inventory.md`. Do not edit files. Check, with evidence from `index.html` and `tools/test/*lock*`/`we03_*_check.mjs`:
1. Gate sites G1-G13: each anchor exists once, the stated technique (early return / guarded call / null guard) cannot create a ReferenceError, TDZ error or changed flag-off behaviour; any legacy builder reachable outside G9 that the table misses.
2. Feature hooks A-F: anything missing from the inventory (HUD, radar, map, missions, depots, pursuit, i18n, diagnostics, saves); hook count vs the caps (gates <= 15, hooks <= 30, 600 lines).
3. Lock mechanism (s6): will `fwdHw2` keep all 10 WE-03 outside-block tests exact, and the T-022/T-023/T-025/T-031 checks (list which hash outside text)? Any way the manifest could hide an unintended change?
4. Boot (A1), wake rule (B2), prime (C6), save isolation (E1-E2), fail-closed flag (s2).
5. Acceptance s7 and stop rules: are they measurable on CI, and sufficient for a HIGH-risk PR?
Give APPROVE / APPROVE WITH CONDITIONS / REVISE with numbered findings (blocking vs non-blocking). Re-check `main` protection (`branches/main/protection`, `rulesets`) and record it.
