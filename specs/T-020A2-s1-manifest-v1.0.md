# T-020A2 S1 Execution Manifest v1.0 (Claude-review) — frozen at G0 of Spec v1.3, for Martin's approval

Applies to the single combined task (T-020A2a + T-020A2b, branch `gemini/T-020A2ab`). Nothing here authorizes anything. Values below are measured by Claude-review on main 5f8d5dd9 (scratch only, no repo test, no runtime change).

## 1. Identity and inputs (read-only)
BASE index.html sha256 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`; sw.js CACHE `vh-2026-12-02-02`. Re-pin the execution BASE commit and re-hash before authorization.
| Input | sha256 |
|---|---|
| tools/test/t020a2_s0c_profiles.mjs | 5f224b0da1626ce7967d00cd7fb35be7b2a80d12810ecebde1b830666ab1dbb9 |
| tools/test/t020a2_s0c_check.mjs | 09c62d31d16bc6663e98a4c882023e063ecf61d018421f3c69b785e5f6799a91 |
| tools/test/t020a2_s0d_profiles.mjs | 08a8eca30127bc1ae487a0085d2e68789849910901f65418af46f858c4609829 |
| tools/test/t020a2_s0d_check.mjs | 895cca8efc3d47c2085f5d643131ea63060ab7a6155e03ec37d3820f2049a7db |
| tools/test/traffic_harness.mjs | 61d28538208b5ddab6966193690edd30fe13914e80aee5a3de824ec897fc19f6 |
| t020a2_s0c_results listing (`find . -type f \| sort \| xargs sha256sum \| sha256sum`, 45 files) | 5c436ebb72746fd92a6106f4bdbb5d41b08ada04aef8fe51f6a0cb6a7b684a21 |
| t020a2_s0d_results listing (14 files) | 6759b69f78a27846fcd0f0e3cd052ae286f9d9884ce503575326dc3852498c9b |
Accepted rows used: `t020a2_s0c_results/proc1` (V_BASE and V_B1_1.10 rows) and `t020a2_s0d_results/proc1` (V_BASE and V_SCALE_075 rows). Digest = the scripts' `dg` (sha1, 16 hex, of the rounded trace) per row key.

## 2. Frozen parity (production HEAD vs accepted rows), measured on a scratch production patch
Row key: (file part, archetype, dt, speed, kmh, case, thr, variant, seed, cs, grade, dir, seq). Expected row = accepted V_B1_1.10 row where one exists, otherwise accepted V_BASE row (gas and handbrake rows exist only as V_BASE).
| Family | Non-MONSTER (all must match) | MONSTER |
|---|---|---|
| q1 P1 | 291 / 291 | 108 / 108 |
| q1 P2 | 1620 / 1620 (1080 vs V_B1_1.10, 540 gas vs V_BASE) | 216 / 324 (108 brake rows move with B) |
| q1 P3a | 1618 / 1620 (2 accepted rows carry STEP_MISMATCH) | 216 / 324 (108 brake rows) |
| q1 P3b, Q2 slope, Q3 coast, Q4 corner | 108, 150, 60, 270 all match | 54, 30, 12, 54 all match |
| q5 orientation (incl. straight stop, brake-on-release) | 165 / 165 | 0 / 33: B active, judged per key by Spec 4.2 / 4.3 |
| q6 transitions | 90 / 90 | 36 / 45 (the 9 service-brake-to-reverse rows move with B) |
Rules: (a) rows whose accepted counterpart has `mm` != 0 (accepted V_B1_1.10 has 1 of 4062 such rows; the 2 P3a rows above) are excluded from digest parity and re-run until two clean repeats agree; HEAD rows must all have mm = 0 (all 0 in the scratch run). (b) MONSTER rows listed as moving are not parity rows: they are judged per key by class and heading bin against the accepted A-only rows (Spec 4.2) and by Spec 4.3. (c) S0d straight driven stops: all non-MONSTER digest-equal to accepted V_BASE (A-only changes nothing: verified 216/216 in a scratch probe); MONSTER digest-equal to accepted V_SCALE_075 (A+B probe: 36/36 identical to SCALE_075 alone). (d) Any departure is a FAIL; no after-the-fact explanation.

## 3. Constant that makes bit parity possible
Rear grip in the boosted state must be written as the expression `3.1 * 1.10` (= 3.4100000000000006, what the S0c hook wrote), NOT the literal `3.41`. Scratch measurements on identical code differing only in that constant: literal 3.41 reproduces only 282 / 291 (P1) and 819 / 1620 (P2) non-MONSTER digests (classes still equal); `3.1 * 1.10` reproduces all. Spec section 2 "3.41" is therefore a descriptive value; the implementation constant is `3.1 * 1.10`.

## 4. Gates carried verbatim from Spec v1.3 (no change)
4.2 A gates, 4.3 B gates (FLIP 0, min up.y >= 0.95 over valid stop window, stop cost <= 10% per speed and per cell on matched BASE non-flip cells), C2 slip proxy (rear `sliding` or `skidInfo` < 1 above 2 m/s; heading bins and pre-spun rows), C3 tolerances (yaw 0.01 rad/s, lateral 0.5 km/h, radius domain fwd > 5 km/h and |yaw| > 0.02 rad/s then 5%, time one control frame = dt), 4.4 interaction, 4.5 real lifecycle browser check, 4.8 performance and negative controls. Heading-bin order for "no worse": <=0.5 rad better than (0.5, 1] better than > 1 rad; classes RECOVERED better than MARGINAL better than LOCKED.

## 5. Line ledger
Authored test lines in repo for T-020A1/T-020A2 today: 1852 (wc -l of the 10 scripts). Planned cumulative: 3940 after S0c (A2v11-C4) + 300 S0d = 4240; this task +900 = 5140 (Spec v1.3 says about 4840 because S0d's 300 is omitted). Caps per Spec v1.3 section 5 (150 + 750; 90% STOP 810 combined). Measured estimate for the new `t020a2ab_profiles.mjs`: about 420-450 lines (S0c 295 + S0d driven stop 144 minus about 70 shared copied helpers plus lifecycle-free interaction logic); a single production variant needs about 1 minute of runtime per process (scratch: 55-59 s), so workload is not a constraint.

## 6. Device baselines (parallel, not blocking Gemini) — method amended by D-195
Martin captures both on the deployed BASE (main, CACHE `vh-2026-12-02-02`): S26 Ultra PHONE_MED and Tab S11 TABLET_MED at `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1`; Claude-review verifies the numbers and runtime identity. Required before release and device acceptance.
Why amended: a recorded drive (2026-12-09, PHONE_MED, x1, cap 0, CACHE vh-2026-12-02-02) showed about 65-80 FPS at 200-480 draw calls and about 30 FPS at about 900 draw calls (2.76M triangles) on the same road; the readout's P95 / Low FPS use a 60 s window and lag. A free drive average is therefore not a valid baseline.
Method: three fixed spots chosen by Martin (dense downtown, open road, in between), each marked by a minimap screenshot so BASE and candidate use the same spot and heading. At each spot park, wait 60 s without moving, then record the readout (Avg 60s, P50/P95/P99, Draw/Tri/Prog, CPU95 P/U/R) with a screenshot; repeat once per spot. Same time of day. Report FPS together with draw calls and triangles; compare BASE and candidate spot by spot. Driving feel (neutral release, MONSTER brake, DRIFT) is judged separately by Martin and is the main S2 acceptance. Frozen scenario, preset, cap and viewport as in Spec 6.
