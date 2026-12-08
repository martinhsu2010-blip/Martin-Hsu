# T-020A2-S0b Method Addendum v1.0 (Claude-review)

Status: S0b AUTHORIZED by Martin (D-179, 2026-12-08), including the 500-line envelope outside the spec ceiling. Authority is limited to S0b under this addendum. Follows D-178 condition C2/C3 (scope-review prerequisites). Production runtime allowance 0.
BASE: origin/main (docs and test files only since 9206fe19); index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082; sw.js CACHE `vh-2026-12-02-02`.
Envelope note: T-020A2 Spec section 12 has no S0b. This adds ONE test-only unit of 500 lines outside the spec's planning ceiling (2380); it needs Martin's explicit approval of that envelope with the authorization, and does not pre-approve any S1 unit.

## 1. Questions S0b must answer (all test-only; nothing is tuned in production)
1. Does lowering the player neutral brake (index.html 8612, `brakeForce = 6`) remove the neutral lift-off LOCKED rows across the whole S0 matrix, and does it create any new LOCKED/MARGINAL row? (D-178 C2a)
2. What does it cost? Stationary hold on slopes and coast-down (C2b).
3. How does the alternative PLAYER_ONLY rear grip (8628-8629) compare, including cornering collateral (C2c)?
4. Is the MONSTER service-brake pitch-over real (orientation, C2d / C3)?
Ends with exactly one recommendation: SCOPE_READY (one boundary and value range supported), SCOPE_NEEDS_DESIGN (neither value supports a bounded change; list what is missing), or NO_CHANGE/BLOCKED.

## 2. Files, caps, counting
| File | Purpose | Cap (lines) |
|---|---|---|
| `tools/test/t020a2_s0b_collateral.mjs` (new, Node) | matrix variants, slope, coast-down, cornering, orientation | 380 |
| `tools/test/t020a2_s0b_check.mjs` (new, Node) | independent oracle (own metric code) | 120 |
| `tools/test/t020a2_s0b_results/*` (new) | raw JSON per part, each under 900 KB, command log | not counted |
Total 500, runtime 0, no reserve. All merged S0 files (`t020a2_dynamics_baseline.mjs`, `t020a2_baseline_check.mjs`, `t020a2_s0_results/*`), the A1 files, `traffic_harness.mjs`, index.html, sw.js, assets, CREDITS.txt and docs are read-only. The A2 and A1 scripts have no exports; needed helpers are copied and counted. Counting: `wc -l` at the reviewed head. 90% (342 / 108 / 450) means STOP, finish the current edit, report to Martin and wait; going over any cap = STOP. No browser file. Layouts from the committed A1 `lc_check.json`.

## 3. Frozen definitions
Reuse the S0 definitions unchanged: tR/tZ, endpoints tR+0.8 and tR+2.2, terminal window [tR+2.0, tR+2.2], classes RECOVERED / MARGINAL / LOCKED, validity predicate, speed-masked rule, STEP_MISMATCH handling, noise rule. Variant labels are DIAGNOSTIC and never BASE. Factors act per instance in the harness, applied after the vehicle update each frame (the player branch rewrites brakes and rear grip every update):
- V_BASE: unchanged. V_F3a: neutral brake 6 to 0. V_F3b: neutral brake 6 to 3. V_F1a: rear frictionSlip x1.25 when not handbraking.
No other factor, value, combination or sweep.

## 4. Parts (all dt 1/60, 1/30, 0.05; six archetypes as in S0)
- **Q0 Gate.** Re-run the S0 P1 anchor rows on BASE; the 25 affected rows must reproduce (compare with the merged S0 JSON within its observed spread). Otherwise STOP.
- **Q1 Full-matrix variants.** The complete S0 P1, P2, P3a and P3b row lists with V_BASE, plus V_F3a and V_F3b on every neutral-throttle row and V_F1a on every row (all throttle states). Report the class transition table BASE to variant (R to R, L to R, R to L, any to MARGINAL), the 46+7 driven and 31 imposed neutral LOCKED rows individually, and any new LOCKED or MARGINAL row. Control: V_F3a and V_F3b rows with gas or brake throttle must be digest-identical to V_BASE (F3 acts only in the neutral branch); a difference is a harness defect.
- **Q2 Slope hold (C2b).** Test-only fixture: a static box body rotated about the world x axis (grades 2, 5, 8, 12, 16 degrees), same contact material as the ground, edges clear, whitelisted in the validity predicate. Car placed facing uphill and downhill, settled, entered, neutral input (no gas, no brake, no handbrake) for 10 s, variants V_BASE, V_F3a, V_F3b. Classes: HOLD (displacement <= 0.5 m and speed <= 0.1 m/s at 10 s), CREEP, ROLL (speed > 1 m/s at 10 s). Report the steepest grade each variant holds. Also report, if obtainable by calling the real terrain height function read-only, the maximum grade on drivable road; otherwise UNKNOWN (no guess).
- **Q3 Coast-down (C2b).** Straight, neutral input, from 60 / 100 / 140 km/h and verified top, 40 s: time and distance to 50% speed, speed at 40 s, time to 5 km/h if reached; V_BASE, V_F3a, V_F3b, V_F1a.
- **Q4 Cornering collateral (C2c).** Digital steering held 3 s at 60 / 100 / 140 km/h with gas held (speed roughly maintained) and with neutral throttle: steady yaw rate, lateral acceleration, path radius, speed loss; V_BASE vs V_F1a vs V_F3a. Handbrake rows (rear grip overridden to 0.85) must be unchanged by V_F1a (control).
- **Q5 Orientation (C2d).** P6 service-brake stops from 100 / 140 / top and brake-on-release at 90% and top with orientation recorded (up.y minimum, pitch, roll, wheel contact, heading change) for all six archetypes on V_BASE only; classify FLIP (up.y below 0 or contact 0 with heading jump over 3 rad), PITCH_UP, STABLE.

## 5. Oracle and controls
Independent recomputation of classes, hold classes, coast metrics and orientation classes from raw traces with its own code; completeness against its own row list; data-level negative controls (truncated trace, wrong time origin, dropped adverse row, sign or unit error, speed-masked recovery, mismatched substeps marked OK, slope sign swapped, uphill/downhill labels swapped, factor label swapped); positive controls (BASE neutral MONSTER top dig_L LOCKED, V_F3a RECOVERED; steepest-grade hold ordering monotonic). Claude-review writes its own reviewer-only oracle (scratch) and compares.

## 6. Delivery, roles, review
Implementer Claude-impl (D-176/D-177 selection carries by Martin's authorization of this unit), branch `claude-impl/T-020A2-S0b`, one PR, no merge, no docs, no sw.js, no index.html. PR body: input ledger (sha256), validity and parity report, transition tables, slope/coast/cornering/orientation tables, noise (three fresh processes, three seeds for Q1), wc -l counts, command log, one recommendation. Cross-model reviewer Gemini plus fresh Claude-review re-run everything; Martin accepts. Q1-Q5 run sequentially, never in parallel (cannon-es wall-clock sub-step break).

## 7. STOP conditions
Q0 non-reproduction; any change to index.html, sw.js, assets, CREDITS.txt, docs or read-only files; BASE hash differs; cap, 90% checkpoint or file allowlist exceeded; a field or fixture cannot be observed or validated; factors beyond the closed list needed; deciding numbers supplied only by the PR text. Not authorized by this addendum: S1/S2, any production change, scope freeze, T-020A3 or later, C1d, WE-04 gates, release, CACHE bump.
