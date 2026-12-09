# T-020A2 combined (A + B RAMP_030) — Manifest v1.1 (frozen 2026-12-09, Claude-review)

Supersedes manifest v1.0 for combined acceptance only; v1.0 input hashes, row-key definition and `dg` digest rule are retained. Reference BASE: main c3a570f2 index.html sha256 d1a2f20a…a082, CACHE `vh-2026-12-02-02`.

## Pre-start reference gate (A2v14-C3) — PASS
Method: production-patched copy of index.html (A rear `3.1 * 1.10` in neutral and eligible forward service brake; per-vehicle owned flag; MONSTER RAMP_030 with the §2.3 semantic gate, `_rampT += dt` before `100*min(1,_rampT/0.30)`, reset on every ineligible update and on handbrake; exit restores for A and B) run through the accepted S0c and S0d scripts (copies with only the BASE-hash/R0 stop and the variant list relaxed; no new measurement logic), 3 fresh sequential processes, DESKTOP_HIGH, seeds 1-3. Patched index sha256 f790e766f627be4036895a06cdb0617fc4a5e494a1b57bff8e2b8fed38cfe931. Scratch only, not committed (patch generator 12 lines, analyzers 29 lines; copied scripts 295 + 144 lines, unchanged logic).

Results (identical in all 3 processes; cross-process digest differences 0 over 5358 S0c rows, 0 over 216 S0d rows; 2 accepted STEP_MISMATCH rows excluded as in v1.0):
- Non-MONSTER: every S0c row digest-equal to accepted V_B1_1.10 (brake cases) or V_BASE (gas/handbrake, Q2-Q4 etc.): P1 291, P2 1620, P3a 1620 (1618 clean + 2 accepted mm rows), P3b 108, Q2 150, Q3 60, Q4 270, Q5 165, Q6 90.
- MONSTER non-moving: P1 108, P2 216, P3a 216, P3b 54, Q2 30, Q3 12, Q4 54, Q6 36 digest-equal to reference (P2/P3a: 108 gas + 108 non-brake each).
- **Moving keys frozen:** P2 108, P3a 108, Q5 33, Q6 9 (MONSTER brake rows only). **P3b has 0 moving keys** (54/54 parity): the v1.4 "reconcile P3b" item resolves to parity. Moving keys vs A-only (V_B1_1.10): class worse 0, heading-bin worse 0, new pre-spun 0; better class 21 each in P2/P3a, better bins 57 each; Q5 FLIP 6 -> 0; Q6 no class change.
- S0d driven straight stops: 180 non-MONSTER rows digest-equal to accepted V_BASE; **all 36 MONSTER rows digest-equal to accepted V_RAMP_030** (combined RAMP_030 + A is bit-identical to the accepted hook on straight stops).
- Not covered by this gate (implementation tests, §4.5): exit restores, re-entry, A/B ownership paths, perf, browser lifecycle.

## Frozen for implementation acceptance
Candidate reference per key: MONSTER moving keys = the combined digest above, else V_B1_1.10 where it exists, V_BASE otherwise; S0d: V_BASE non-MONSTER, V_RAMP_030 MONSTER. All unchanged keys keep exact historical parity; moving keys must also pass the original class/bin/pre-spun/stop-cost gates. Rejected V_SCALE_075 is negative evidence only. Any later mismatch is STOP.
