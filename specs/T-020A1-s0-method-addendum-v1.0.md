# T-020A1-S0 Method Addendum v1.0 (Claude-review)

Status: S0 AUTHORIZED by Martin (D-174, 2026-12-08) with Claude-impl as implementer. Authority is limited to S0 under this addendum. Implements spec v1.0 section 7 (S0) under G0 conditions A1-C1..A1-C7 (D-173).
BASE: index.html unchanged since 9206fe19; sw.js CACHE `vh-2026-12-02-02`. Nothing in this addendum touches runtime, assets, CREDITS.txt, sw.js or docs of other tasks.

## 1. What S0 must answer
Per A1-C5: first prove that the real vehicle class can be driven in player mode headlessly; only then measure. S0 produces the spec's output list (BASE ledger, source/consumer map, archetype inventory, scripted raw baseline, gap dispositions, scope recommendation or NO_CHANGE, thresholds, device baselines).

## 2. Permitted tooling (smallest method)
Reuse `tools/test/traffic_harness.mjs` unchanged (it is imported, never edited). It already builds the real `RealisticRaycastVehicle`, Cannon world and road net with a vm context, stubbed visuals only.

| File | Purpose | Cap (lines) |
|---|---|---|
| `tools/test/t020a1_steer_baseline.mjs` (new, Node) | player-mode feasibility proof + raw steering/yaw baseline + negative controls | 250 |
| `tools/test/t020a1_lc_check.py` or `.mjs` (new, browser) | LC-01..LC-04 DOM-dependent checks, only if S0 shows they need the DOM | 250 |
| runtime source | none in S0 | 0 |

Total S0 tooling cap 500; the 80-line runtime allowance is not touched in S0 and stays frozen for S1 (recommended total 580 = 80 runtime + 500 tests). No reserve. Any need beyond the cap = STOP and ask Martin. No scratch instrumentation of `index.html`, no inherited scratch-only exception, no copy of index.html with edits.

Line counting: `wc -l` on each file at the reviewed head, comments and blanks included; the count is recorded in the delivery report and re-run by Claude-review. Counts are frozen at S0 acceptance.

## 3. Step 0 (feasibility gate, before any measurement)
Show, with the real code and no edits to it, that the harness can:
1. create a non-AI vehicle (SUPER default, MONSTER, POLICE player) via the real constructor;
2. set `STATE.mode='CAR'`, `STATE.currentVehicle=v`, drive `INPUT.left/right/joyActive/joyX/forward`, and call `v.update(dt)` on the player branch (the non-`isAI` path around lines 8536-8590);
3. read `v.steerSmooth`, the value passed to `setSteeringValue` (wrap `v.vehicle.setSteeringValue` as an observer that forwards to the original), `chassisBody.angularVelocity.y`, and `forwardSpeed`.
If any item is impossible headless, report it and stop; S0 does not invent a workaround.

## 4. Measurement matrix (A1-C1..C4, C7)
- **dt schedules**: 1/60, 1/30 (phone/tablet FPS cap), 0.05 (clamp top). Physics call per tick is the real one: `step(1/60, dt, 3)` then `v.update(dt)`, in that order, as in the game loop.
- **Speeds**: 0, 20, 40, 60, 100, 140 km/h and each archetype's highest achievable speed. Achievability is proven by driving to it with `INPUT.forward`, not assumed; record the speed actually reached and time taken. Note the 0.42 floor sits at 45 m/s (162 km/h); report whether any archetype reaches it.
- **Archetypes**: inventory derived from the constructor/CAR_STANCE/garage picker/spawn list in source (SUPER default, `porsche911`, `lexuslc500`, MONSTER, POLICE player), listed with file/line evidence; each is either measured or has a written reason. No archetype from memory.
- **Input cases**: digital press left and right, digital release to neutral (rate 6), joystick active at full and at partial deflection, joystick active inside the 0.06 deadzone (rate 20), joystick release (`joyActive` false, then digital rate). These three release-rate cases are separate rows (A1-C1).
- **Metrics per row**: time to reach 90% of target `steerSmooth`, time to return to under 5% after release, peak steer value, peak yaw rate, and the final steering value after `speedFactor`.
- **Repeatability**: every row run at least 3 times with the harness's seeded Math.random; report the run-to-run spread (needed for the A1-C7 noise rule: improvement must exceed 3x observed spread, else INCONCLUSIVE).
- **Stale state (G05)**: a row for `steerSmooth` while the player is out of the vehicle (mode FOOT); classify as in-scope-of-steering-block or not, per A1-C7.

## 5. Negative controls (A1-C7)
- Player predicate: a `!isAI` style substitute must fail the LC-05/LC-08 intent (an AI/police-autonomous vehicle must not be treated as player). Demonstrate the checker detects it.
- dt dependence: a control that returns identical output for dt 1/60 and 1/30 must make the checker report failure while BASE differs between them.
- Controls are run on BASE only; they test the checker, not a change.

## 6. LC-01..LC-04 and non-regression
Decide in S0 whether the LC checks need the DOM. If yes, the one browser file (cap 250) uses the existing headless Chrome setup; spoof `WEBGL_debug_renderer_info` (37446/7937) only where profile matters, and use TABLET/MED rather than PHONE_LOW if facades matter. If not, that file is not created and the cap is released (not re-allocated). Existing checks (traffic_check, collision_check, camera_check, hud_check, we03_frozen_sections_check, runtest.py) are run unchanged on BASE as the regression reference.

## 7. Device baseline (not executed by the implementer)
Martin captures S26 Ultra PHONE_MED and Tab S11 TABLET_MED at `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1`, CACHE `vh-2026-12-02-02` visible, no resolution-scale change, segments COMPLETE, three runs each. Required before any S1 implementation release. Claude-review verifies the records.

## 8. Roles and review (as authorized by Martin, D-174)
- Implementer for S0: **Claude-impl** (Claude Code), not Codex, by Martin's direction. Follows the AGENTS.md Claude-implementer section: one PR on `claude-impl/T-020A1-S0`, never merges/reviews/releases it, never touches `sw.js` or any docs.
- Delivery: PR with the files in section 2, raw JSON results, `wc -l` counts, command log, Step 0 report.
- Review: because implementer and Claude-review are the same model family, Gemini is the cross-model reviewer (D-139) and a fresh Claude-review conversation (using only repo, spec, PR and Gemini's review) reviews and integrates. Claude-review independently re-runs the scripts on the reviewed head, checks the matrix is complete, controls fail as required, counts within caps. Martin accepts.
- Output of S0 feeds a Spec v1.1 / S1 addendum; S1 still needs evidence-supported scope, an implementer decision and Martin's release, else NO_CHANGE.

## 9. STOP conditions
Harness cannot run player mode; cap would be exceeded; any change to index.html, sw.js, assets or CREDITS.txt appears in the diff; BASE hash differs from 9206fe19 for index.html; a number that decides acceptance is supplied only by the PR text. Not authorized by this addendum: S1, T-020A2+, C1d, WE-04 gates B2/B3/C2/C3, release or CACHE bump.
