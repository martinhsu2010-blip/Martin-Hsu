# T-018C2b1 Replay interruption fix: spec v1.0 (Claude)

Task: T-018C2b1 (hotfix of T-018C2b). Risk MEDIUM (test-mode-only code), volume TINY. Owner, author and reviewer: Claude. Implementer: Gemini. Approved by Martin 2026-11-30 22:08 ("照建議修改", D-089). Stated exception: Claude wrote this spec without a ChatGPT draft because the defect comes from Claude's own G0 condition C2b-C7.

## Defect
C2b-C7 set the interruption rule to "two consecutive wrapper calls more than 250 ms of clock apart". On Martin's S26 Ultra the first posed frame over B1 uploads the fixture textures and compiles shaders (a 275 ms frame was observed), so every device replay is marked INTERRUPTED within its first frames and the camera returns to the player. Reproduced headless: `we03replay` auto-starts 5 s after READY as designed; the run then stops on a frame gap.

## Change (inside `WE03C2B-REPLAY` only)
1. Measure the pause between frames, not the frame: record `lastClock` in the wrapper's `finally` after the original render returns (end of the posed render), and compare the next posed call's clock with that value.
2. Threshold `INTERRUPT_MS` = 1000 (a hidden tab stops rAF entirely, so a tab switch still produces a multi-second pause).
3. Everything else in C2b is unchanged (pose, restore, teardown, URL, API).

## Files and ceilings
`index.html`: <= 15 added+changed lines, only inside the `WE03C2B-REPLAY` section (the C2b and all earlier outside-block locks already allow this). Tests: `tools/test/we03_c2b_replay_check.mjs` and `tools/test/we03_c2b_browser_check.py` may be edited for this fix only; combined <= 560 lines; no existing assertion removed except the ones that encode 250 ms, which change to the new rule.

## Required tests
- T1: a posed render that itself takes 300 ms (and one of 900 ms) does not interrupt.
- T2: a pause of 1,500 ms between the end of one posed render and the next posed call interrupts with `INTERRUPTED`.
- T3: a pause of 900 ms does not interrupt.
- NC24: measuring from the start of the render instead of its end (T1 must fail); NC25: threshold 250 ms (T1 or T3 must fail); NC26: no interruption check at all (T2 must fail).
- All existing C2b Node and browser checks pass; C2a/C1/B/A2 Node checks pass.

## Release and acceptance
Class A (D-087): structural checks and task tests by Claude; release bumps CACHE. Then Martin opens `?we03test=120&we03lod=2&we03replay=S1_B1_border_sweep&fps=1` on the phone: the view must move to B1 and finish the 84 s route. T-018C2 (C2b) acceptance waits for this.
