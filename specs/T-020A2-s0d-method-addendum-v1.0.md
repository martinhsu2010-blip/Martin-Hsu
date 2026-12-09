# T-020A2-S0d Method Addendum v1.0 (Claude-review)

Status: DRAFT for Martin's authorization (nothing runs until he authorizes it). Implementer Gemini (Martin, D-185). Test-only diagnosis of the MONSTER straight service-brake pitch-over (S0b Q5; S0c: bit-identical to BASE under every rear-grip variant, so independent of rear grip). Runtime allowance 0. Does not touch the T-020A2a rear-grip scope; S0d runs first, S1 is decided afterwards.
BASE: origin/main, index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, CACHE `vh-2026-12-02-02`.
Envelope: 0 production + 300 test lines (profiles <=210, oracle <=90; 90% = 270 combined: STOP, finish the edit, report). Results gzip files each <900 KB, not counted. Read-only: index.html, sw.js, assets, docs, all merged S0/S0b/S0c files (copy helpers).

## 1. Questions
1. Does MONSTER pitch over (FLIP/PITCH_UP) under a DRIVEN approach and a full service brake (real player branch, gas to speed then brake key), or only under the S0b imposed-speed method?
2. If yes: what drives it? Test one cause at a time with diagnostic hooks (never production): (a) brake force scale x0.50 / x0.75 on all wheels, (b) front-only and rear-only brake (same total), (c) brake ramp over 0.15 / 0.30 s instead of a step, (d) none of the above (reference V_BASE). Closed list; no combinations, no extrapolation.
3. Which archetypes are affected by a driven approach (MONSTER, SUPER_ferrari_default, MUSCLE, plus the other S0b archetypes as BASE only)?
Ends with exactly one recommendation: READY_FOR_SCOPE_REVIEW (cause and surviving candidates, no S1 value frozen), NO_CHANGE (driven approach does not flip: S0b imposed-speed artifact), SCOPE_NEEDS_DESIGN, INCONCLUSIVE or BLOCKED.

## 2. Frozen definitions
Reuse S0b/S0c classes (FLIP, PITCH_UP, STABLE), min up.y, min contact, peak pitch, stop time and distance (stop at forward speed <= 0.05 m/s). Approach speeds 60/100/140 km/h and top; dt 1/60, 1/30, 0.05; 3 seeds x 3 fresh sequential processes (cannon-es wall-clock sub-step break: never parallel); STEP_MISMATCH handling as S0c. Driven approach: real player branch, gas held until the speed is reached (+0.5 s settle at that speed if reachable, else report not reached), then brake key and gas released. Imposed-speed rows kept only as the R0 parity check.

## 3. Parts
- R0 parity: V_BASE imposed-speed Q5 rows reproduce the merged S0b/S0c MONSTER rows digest-equal; mismatch = STOP.
- R1 driven approach, V_BASE, all archetypes: classes and metrics above.
- R2 MONSTER (and any archetype that flips in R1) under the closed variant list of question 2, driven approach.
- R3 reporting: per variant class table, min up.y, stop distance change vs BASE (a variant that removes the flip but lengthens stopping by more than 20% is reported as a cost, not a pass).
Gates are reporting-only candidates; S0d freezes nothing.

## 4. Oracle
`t020a2_s0d_check.mjs` recomputes classes and the table from raw traces with its own code, checks completeness against its own row list, reproduces R0 from merged JSON, and includes data-level negative controls (mislabelled variant, flipped class, missing row must fail).

## 5. STOP conditions
R0 non-reproduction; any change to index.html, sw.js, assets, docs or read-only files; BASE hash differs; cap or 90% checkpoint exceeded; a variant cannot be validated; deciding numbers supplied only by PR text. Not authorized by this addendum: S1/S2, any production change, T-020A2a freeze, release, CACHE bump.

## 6. Delivery and roles
Gemini (Stage 3) on branch `gemini/T-020A2-S0d`, one PR (two scripts + results + command log). Claude-review independently re-runs all three processes and the oracle (D-013); D-139 does not apply. Acceptance note and D-number by Claude-review after review; merge only on Martin's "合併".
