# T-020A2-S0 Method Addendum v1.0 (Claude-review)

Status: S0 AUTHORIZED by Martin (D-177, 2026-12-08). Authority is limited to S0 under this addendum.
BASE: origin/main f24acd2f+ (docs only since); index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, unchanged since 9206fe19; sw.js CACHE `vh-2026-12-02-02`. Implements T-020A2 Spec v1.0 section 7 (S0) under G0 conditions A2-C1..A2-C8 (D-176). Production runtime allowance 0.

## 1. Questions S0 must answer
1. Is the A1 top-speed post-release yaw anomaly reproduced on unchanged BASE (0.8 s endpoint matches the A1 record; 2.2 s extension verified or marked UNVERIFIED)?
2. Does it survive realistic throttle states (gas held, neutral as in A1, brake on release) and a driven approach (A2-C1, A2-C3)?
3. Which rows are digital-reachable in play and which are synthetic (A2-C2)?
4. How sensitive is the outcome to tiny initial-condition changes (bistability, A2-C3)?
5. Which single physical factor, if any, flips the outcome in isolated diagnostics (A2-C4, C5)?
6. Baselines for G02 settling and G03 braking (so later units have comparison data), without changing anything.
Output ends with exactly one recommendation: NO_CHANGE, READY_FOR_SCOPE_REVIEW (one bounded boundary), or INCONCLUSIVE/BLOCKED.

## 2. Files, caps, counting
| File | Purpose | Cap (lines) |
|---|---|---|
| `tools/test/t020a2_dynamics_baseline.mjs` (new, Node) | all measurement parts below; writes raw JSON per part | 350 |
| `tools/test/t020a2_baseline_check.mjs` (new, Node) | independent oracle: recomputes classes/metrics from raw traces, validates matrix completeness, runs data-level negative controls | 150 |
| `tools/test/t020a2_s0_results/*` (new) | raw JSON per part (each file under 900 KB so it can be reviewed), command log | not counted |
Total authored 500, runtime 0, no reserve. Existing files (index.html, sw.js, assets, CREDITS.txt, docs, `traffic_harness.mjs`, all T-020A1 scripts and results) are read-only. Layout inputs come from the committed `tools/test/t020a1_s0_results/lc_check.json`; no browser file is created. The A1 baseline script has no exports, so its helpers (world, car, enter, frame, run) are copied into the new file and count against the cap. Counting: `wc -l` on each file at the reviewed head, blanks and comments included; 90% (450 total, 315/135 per file) = checkpoint to Claude-review; over cap = STOP. Any need for a browser, a third file or more lines requires a revised addendum before work, not during.

## 3. Frozen definitions
- Time origins: tR = first control step with input released (or throttle/brake change defined per case); front-wheel steering from `wheelInfos[0/1].steering`; tZ = first step from which both stay within 1e-6 rad of 0. Both recorded.
- Endpoints: first sample at or after tR+0.8 s and tR+2.2 s (record the offset); terminal window = samples in [tR+2.0, tR+2.2]. Metrics per run: yaw rate w (chassis angularVelocity.y), body-local lateral velocity (chassis quaternion inverse), forward speed, speed at tR, unwrapped yaw since tR, wheel contact flags, suspension length, per-wheel suspensionForce, sideImpulse, forwardImpulse, skidInfo as exposed by the pinned cannon-es (unavailable fields reported, not invented), actual substeps per frame and simulated time.
- Outcome class: RECOVERED if max |w| in the terminal window <= 0.05 rad/s and max |lateral| <= 2 km/h; LOCKED if mean |w| in the terminal window > 0.15 rad/s; otherwise MARGINAL. (Spec candidate values; S0 may propose final numbers, frozen before S1.)
- Validity predicate (declared now, counts reported, nothing silently dropped): invalid if airborne (no wheel hit) longer than 0.05 s, upVec.y < 0.25, contact with any body other than the ground, or lane exit. Flat lane x=1500, z -2350..2350 as in A1.
- Matched-speed check: a run whose speed at tR+0.8 s is more than 10% below the BASE matched row is flagged "speed-masked" and cannot count as recovery.
- Substep classification (cannon-es wall-clock break, lines 12520-12529): ideal substeps per frame computed from the Cannon accumulator rule (capped at 3); frames with fewer actual substeps mark the run STEP_MISMATCH; mismatched runs are reported separately and excluded from noise statistics but never hidden.
- Noise: three seeds in process, three fresh processes (each writes its own results directory); N per metric = max(observed max-min, measurement-resolution floor). Outcome class flips between repeats are reported as bistability, not averaged.

## 4. Parts (all dt in {1/60, 1/30, 0.05}; all six archetypes: SUPER_ferrari_default, MUSCLE, MONSTER, POLICE_fordcop_player, SUPER_porsche911, SUPER_lexuslc500)
- **P0 Replication gate.** Re-run the 25 affected A1 rows and matched normally recovering rows with the A1 input schedule (neutral throttle, speed set once). 0.8 s endpoints must match the committed A1 JSON within the A1 observed spread; otherwise STOP and report non-reproduction (do not continue to later parts as if reproduced).
- **P1 Extended release.** P0 rows extended to tR+2.2 s with full telemetry, 3 seeds, 3 fresh processes. Verifies the 2.2 s result (MONSTER 245 km/h dig_L remains about 0.5 rad/s; SUPER partial-joystick lock; halving steering angle) or marks it UNVERIFIED.
- **P2 Throttle states (A2-C1).** Speeds 140 km/h, 90% of verified vmax, verified top; inputs dig_L, dig_R, reversal, partial joystick (labelled synthetic); throttle states: A1 neutral, gas held through the whole run, brake pressed at release. Approx. 648 runs.
- **P3 Driven approach and sensitivity (A2-C3).** (a) Accelerate from rest with gas to the target speed, then apply the same inputs, for 140 / 90% / top; (b) initial-condition sensitivity on the anomaly cases only (MONSTER 245 dig_L, SUPER joy_part 245, MUSCLE joy_part): initial speed offsets of -1, -0.5, +0.5, +1 km/h and a one-frame input-time offset. Report class flips per perturbation.
- **P4 Isolated one-factor diagnostics (A2-C4, C5).** Test-harness-only, labelled DIAGNOSTIC, never BASE. Closed list, one factor at a time, original state restored and fresh object/process per run, on MONSTER 245 dig_L and SUPER 245 joy_part only: (F1) rear frictionSlip +25%, applied after the vehicle update each frame because the player branch rewrites it (index.html 8628-8629); (F2) front frictionSlip +25%; (F3) neutral brake 6 -> 0; (F4) angularDamping 0.38 -> 0.6; (F5) dampingCompression and dampingRelaxation x1.5. No combinations, no sweeps beyond the single +25%/x1.5 step; any further factor needs a revised addendum. Static load split from the real geometry (axle z, centre of mass) is computed and reported as an inventory fact.
- **P5 Reverse and mirrored.** Reverse travel -20 km/h (reverse logic runs to -22 m/s) with dig_L/dig_R, plus steering reversal at speed; reverse and steering reversal are separate tests.
- **P6 Baselines for G02/G03 (no tuning).** Straight service-brake stop from 60/100/140/top (distance, time to first stop before reverse engagement, yaw, contact) and handbrake stop, plus a drop-settle test (start 0.5 m above ground; settle time, peak roll/pitch, suspension excursion).
- **P7 Reachability classification (A2-C2).** Every P0-P3 row is labelled DIGITAL (key/steer-button reachable in CAR mode), JOYSTICK_CARRYOVER, or SYNTHETIC; the report lists gameplay-reachable affected rows next to the 25/882 matrix fraction.

## 5. Oracle and controls (`t020a2_baseline_check.mjs`)
Recomputes outcome class, endpoints and validity from the raw traces with its own code (not the baseline's functions) and fails on any disagreement; checks matrix completeness against the frozen row list; runs data-level negative controls on copies of the data: truncated 0.8 s trace presented as 2.2 s, wrong time origin, dropped adverse row, sign or unit error, wrapped heading angle, zero-steering classification while the command is nonzero, speed-masked recovery, mismatched substeps marked PASS. Positive controls: SUPER dig_L at 245 classified RECOVERED, MONSTER dig_L at 245 classified LOCKED (if not reproduced, S0 reports non-reproduction per P0). The A1 dt-ignored control is repeated in the baseline script. Claude-review writes its own reviewer-only oracle (scratch, not counted) and compares.

## 6. Delivery, roles, review
- Implementer: Claude-impl (Martin-selected). Branch `claude-impl/T-020A2-S0`, one PR, no merge, no docs, no sw.js, no index.html.
- Delivery in the PR body: input ledger (sha256 of index.html, harness, A1 scripts and JSON, cannon-es), source/consumer classification (PLAYER_ONLY / SHARED / AI / POLICE / MISSION / INPUT per Master section 6), row validity and parity report, raw files, reproducibility and noise report, supported/refuted hypotheses, candidate thresholds, wc -l counts, command log, and the single recommendation.
- Review: Gemini cross-model reviewer (D-176) plus a fresh Claude-review that re-runs everything on the reviewed head. Martin accepts.
- Output feeds Spec v1.1 or an S1 addendum; S1 needs Martin's release, both device baselines (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, ?fps=1) and one isolated boundary at a time.

## 7. STOP conditions
P0 non-reproduction; any change to index.html, sw.js, assets, CREDITS.txt, docs or read-only files in the diff; BASE hash differs; cap or file allowlist exceeded; a needed field or step cannot be observed; a number that decides acceptance supplied only by the PR text; cross-process drift that prevents adjudication (then INCONCLUSIVE and request method review). Not authorized by this addendum: S1/S2, any production change, T-020A3 or later, C1d, WE-04 gates, release or CACHE bump.
