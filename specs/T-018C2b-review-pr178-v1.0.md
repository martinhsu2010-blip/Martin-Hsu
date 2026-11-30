# T-018C2b PR #178 review v1.0 (Claude, independent verification; class A under D-087)

PR #178 `gemini/T-018C2b-replay-observation`, head `05d1a540069280e6be596b2dc4aaa6553b7b52a3` (after one test-only revision from `f7382f9`), BASE `0510ef1f68b31ab2af8897010771adbf122a9174` (merge base confirmed). Implementer Gemini (D-086). Date 2026-11-30.

## Verdict: ACCEPT (recommend merge) after one revision round.

## 1. Scope, size, governance
- `index.html` +196/-0 (one `WE03C2B-REPLAY` section after C2a END; <= 200); tests 280 + 218 = 498 (<= 500). No other file. Outside-section byte identity holds (C2b, C2a, C1, B, A2 locks PASS).
- D-013 protection re-checked (PR required, `enforce_admins` true, no force push, no deletion, rulesets empty). Open PRs: #178 and Claude's docs PR #177.
- CI on head 05d1a54: syntax, check, a2, b, c1, c2, facade success. `we03-c2b.yml` is wired in the release PR.
- Class A (D-087): inert in normal mode, so no D-029 pairs, render grid or device run; structural isolation is covered by the C2b browser check (BASE/BASE/PR normal parity +0, `renderer.render` identity).

## 2. Code review against C2b-C1..C2b-C14 (section read in full)
PASS on all conditions: frozen functions-only `__VH.we03c2b`; six scenarios embedded verbatim; normal mode defines only data/functions (no wrapper, rAF, listener); start requires C2a READY and captures the group, per-frame O(1) `group.parent === scene` check (C2a `snapshot()` is not called per frame); pose pure in (scenario, t), terrain + 8 m, pitch -12 degrees, segment heading, S5 heading to the region centroid; wrapper installed by assignment and restored by assigning the saved original with descriptor check (C2b-C6 as corrected); pose only for `__VH.camera` at depth 0, full camera matrix state saved and restored in `finally` with preallocated scratch objects; real-time t from an injected clock, > 250 ms gap marks INTERRUPTED; `we03replay` only with `we03test`, S1/S6 only, 5 s after READY; structured rejections and session ids.

## 3. Independent verification (Claude)
- Tests on head: C2b Node PASS (NC01-NC23 RED), C2b browser PASS, A2/B/C1/C2a Node PASS.
- Pose oracle (`pose.mjs`, written from `fixture_plan.json`, not from the PR): 28,953 samples (1/60 s plus every segment boundary ±1 µs and S5 switch times), maximum X/Z error 0; S3 at 80 s ends 0.3124 m short of (-240,-510); all other routes end on their last point; scenario list equals the JSON. Camera quaternion verified by hand as yaw-then-pitch (YXZ).
- DESKTOP_HIGH probe (`desk.py`, real game frames, SSAO on): 2 posed main renders per frame (RenderPass + SSAO) with the camera restored after the frame; C2a teardown during replay -> FAILED/FIXTURE_GONE with the original `renderer.render` back; a 400 ms gap in real-time mode -> INTERRUPTED; own-property descriptor unchanged at the end; no page errors.

## 4. Revision round (finding F-1, fixed)
F-1 (test defect): the browser check compared the `vh_save` string before and after; the game re-persists the save with `JSON.stringify`, so a fixture written with spaces compared unequal although the content was identical (Claude's run failed with `saveSame=false`; before/after content shown equal). Fixed in 05d1a54: normalized parsed comparison plus a negative control (cash + 1 is detected, then restored). `index.html` unchanged by the fix.

## 5. Notes carried
C2a N-1..N-3 and C1 N-1/N-2 unchanged. New limitation recorded: lights and the shadow camera follow the player, so shadows near a far viewpoint are missing; world systems stay player-centred (C2-C12). The auto-start poll calls C2a `snapshot()` each frame for about 5 s before a `we03replay` run starts (test mode, outside the measured run).

## 6. Release plan
After Martin's "合併": merge #178, this review PR and #177; release PR: `.github/workflows/we03-c2b.yml`, CACHE bump, docs (D-088). Post-release (D-087): two device runs, phone and tablet, `?we03test=120&we03lod=2&we03replay=S1_B1_border_sweep&fps=1`, fpsCap 30, information only.
