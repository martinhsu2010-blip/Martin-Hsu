# T-020A2-S0c Acceptance Note v1.0 (Claude-review)

Task: T-020A2-S0c (PR #271, head 71f6ab841fe5a8fc91c1716ada2d9143d96f6995, implementer Gemini, D-182). Review: PR #271 comment of 2026-12-09 (independent re-run of three fresh sequential processes, reviewer-only oracle, main protection recorded). Accepted by Martin (D-183).

## Recommendation: READY_FOR_SCOPE_REVIEW (no S1 value frozen; no option chosen)
- All 10 candidates recover all 153 affected neutral rows (111 under the S0b key merge) in all 9 repeats; gas, handbrake cornering, coast-down and slope hold equal to BASE; neutral cornering change at most 0.41% yaw, 0.85% radius.
- Rejected on evidence: V_B0_* (19/20 protected brake rows, 32-35 new MONSTER pre-spun rows) and V_B1_1.05 (3 new pre-spun rows). Survivors: V_B1_1.10, 1.15, 1.20, 1.25.
- MONSTER straight-stop FLIP/PITCH_UP is bit-identical to BASE under every variant: independent of rear grip, stays a separate item (S0d).

## Dispositions recorded
1. Brake-on-release "cured" counts overstate the cure: rows within 0.5 rad of heading change after release: BASE 20, V_B1 57 / 72 / 90 / 126 (1.10 / 1.15 / 1.20 / 1.25) of 432; rows still turning more than 1 rad: 375 / 281 / 164 / 90. V_B1 is a partial improvement for G03-R; future gates use heading-change bins, not the terminal class alone.
2. Brake-row speed masks are rotated rows, not recovery by slowing; no neutral row is masked.
3. Q5 brake-on-release STABLE to PITCH_UP is wheel unloading (contact min 3 up to 1.15, 2 at 1.20/1.25), not a flip; it grows with the multiplier.
4. The Y2 0.8 s gate is unusable (68 of 466 BASE-normal rows exceed 0.15 rad/s); the accepted RECOVERED class stays the primary gate.
5. Limits carried to any scope freeze: component simulation only; imposed-speed Q4/Q5 (S0d must add a driven approach); no handbrake-plus-steer (drift exit) transition tested; multipliers between 1.00 and 1.05 untested; exit emulation confirms the profile value stays on the exited car, so any S1 needs an owned-flag restore in the exit branch of `toggleEnterExitCar` (protected lifecycle, A2v11-C1), approved explicitly at S1 freeze.
6. PR text typo: the check script sha256 ends `...799a91`.

## Martin decisions still open (NOT decided by this acceptance)
Direction: A (V_B1_1.10, lock only, small brake effect), B (V_B1_1.20 or 1.25, larger brake effect, more wheel unloading), C (accept existing behaviour); whether S0d (MONSTER braking diagnosis) runs first or after; device baselines (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, ?fps=1) before any S1.

No production change; S0c2, S0d, S1/S2, scope freeze, T-020A3+, C1d, release, CACHE bump NOT authorized.
