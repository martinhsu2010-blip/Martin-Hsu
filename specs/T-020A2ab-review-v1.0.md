# T-020A2a + T-020A2b — Claude-review independent review of PR #289 (2026-12-09)

PR #289, branch `gemini/T-020A2ab`, head 8e14f934, base ad9467d8 (= main at review). HEAD index.html sha256 8efb83af35b47b07e2f5d5e8c33822a57b0e969531f07db3ae89e92bcf551660 (+26/-4 = 30 lines, cap 150). Tests 600 lines (cap 850), combined 630 (cap 1000); only index.html, 4 test scripts and results touched; sw.js, docs, specs untouched; test-file hashes match the handoff. Main protection re-checked (required PR, enforce_admins true, no force push/deletion, rulesets 0).

## Verdict: CODE PASS (independent). Not released: device baselines + Martin acceptance + CACHE bump pending.

## Diff review
Matches Spec v1.4 and G0 A2v14-C1..C6: A grip `3.1 * 1.10` via `boostRearGrip` (neutral and forward service brake, handbrake keeps 0.85, owned flag `_a2RearGripOwned`, cleared on 3.1/handbrake); B gate is the semantic predicate (`!handbrake && !gas && brk && forwardSpeed > 2.0 && archetype === 'MONSTER'`, never grip/brake equality); `_rampT += dt` before `100 * Math.min(1, _rampT / 0.30)`; reset on every ineligible player update; exit restore for A and B placed before `STATE.mode`/`currentVehicle` change. `handbrake` const hoisted above its first use, no other reader moved. No constructor/shared options/front grip/AI/police/parked/engine/steer/loop edits.

## Independent reruns (my environment, not the implementer's numbers)
- My own frozen reference (A + RAMP_030 + exit restores, manifest v1.1): production index.html through the accepted S0c/S0d scripts, 3 fresh sequential processes: 16072 of 16074 S0c rows digest-equal; the 2 differences are STEP_MISMATCH rows (one in my reference, one in HEAD proc3), the other two clean processes agree; S0d 648/648 equal.
- Implementer's `t020a2ab_profiles.mjs` HEAD x3 + BASE x3 sequential, `t020a2ab_check.mjs`: PASS, NEG_CTRL 18/18, POS_CTRL 5/5. Values: S0d 180 non-MONSTER = V_BASE, 36 MONSTER = V_RAMP_030; neutral 153/153; protected brake-release 20/20; MONSTER moving P2/P3a 216 rows: better class 42, better bin 114, worse 0; Q5 flips 6 -> 0; Q6 flips 3 -> 0; S0d MONSTER flips 15 -> 0, min up.y 0.9982, max stop cost +8.08% (limit 10%); slip proxy retained. One BASE process hit a STEP_MISMATCH (wall-clock sub-step) and was re-run clean per manifest rule. Note: the flip/mask negative control needs base1 run with `--traces`.
- Real-browser lifecycle (`t020a2ab_lifecycle.py`): PASS, NEG_CTRL 4/4.
- Draw calls: the script's frame-3/4 stability assertion throws in my environment on BASE as well (440/441 call jitter, wall-clock dependent). With the assertion bypassed in a scratch copy: BASE == HEAD content hash and mesh counts for all 4 presets, identical call sets (PHONE_LOW 441/440, DESKTOP_HIGH 1110, PHONE_MED 523/522, TABLET_MED 375). Harness fragility disclosed, not a change effect.
- Perf (`t020a2ab_perf.mjs`): 3 runs; run 1 PHONE_MED medianRatio 1.27 (outlier, headless wall-clock noise; the diff adds ~10 operations in the player branch), runs 2 and 3 all presets 0.76-1.06 PASS. Disclosed; device FPS remains the real measure.
- Mandatory AGENTS checks (10) PASS; C3 and C4 live browser replays PASS locally (D-101).

## CI: WE-03 outside-section locks
`we03-a2..e2` fail on PR #289 because the player-branch hunks are outside every WE-03 section (expected). Claude-review lock maintenance (this PR, `tools/test/t020a2ab_lock.mjs` + one import/wrap in each of the 10 locks): the pre-section BASE text is mapped forward by the exact accepted hunks only when the repo index.html contains the accepted change; any other edit (verified: `0.30` -> `0.31` fails a2/d/e2) still fails the locks. All 10 lock checks and the frozen-sections check pass on PR head 8e14f934 with the helper; unchanged on main (marker absent).

## Scratch disclosure
Reference patch generator 12 lines, analyzers about 40 lines, copies of the accepted S0c/S0d scripts with BASE-hash/R0 stops disabled (scratch only, nothing committed except `t020a2ab_lock.mjs`).

## Before release
Merge this lock PR, re-run PR #289 CI (merge ref picks up main), Martin "合併" for #289; BASE device records (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, D-195 fixed spots) must be accepted; then Claude-only CACHE bump release PR and Martin tests both devices; rollback = revert + new CACHE bump.
