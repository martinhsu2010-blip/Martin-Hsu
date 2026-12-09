# T-020B1 Spec v1.0 — Claude-review G0 (2026-12-09)

Verdict: **APPROVE WITH CONDITIONS B1-C1..B1-C9.** Source inspection only; no test, probe, scratch run, branch or measurement was executed. Nothing is authorized by this review.

Reference: main 86d5e083 (D-202), CACHE `vh-2026-12-09-01`, no open code PR (only docs PR #294), main protection re-checked (required PR, enforce_admins true, no force push/deletion, rulesets 0).

## Source findings (index.html at 86d5e083)
- Spec numbers verified: CAMERA_CONFIG 2051-2086 (foot 4.2/12deg/1.55, near 7.2/10deg/1.10, far 10.5/14deg/1.10, hood -0.8/1.35, bird 4/38; recenter 2 s; follow 14, recovery 4, teleport 40 m, padding 0.6, minDistance 0.05, minHeight 0.6; near plane 0.5, far 2600 at 2088). `updateCameraAndLights` is at 9486-9610.
- Chase FOV (9583-9590): target = `fov + blend*(speedFov-fov) + (nitroOn ? nitroFov - speedFov : 0)` with blend over 60-240 km/h; the nitro term is a flat +4 at every speed (so nitro at standstill is 64 deg). Lerp `1 - exp(-dt*3)` with 0.05 deg deadband. Fixed (hood/bird) uses its own fields and a different lerp. Foot never leaves 60 (speedBlend 0, no nitro).
- `speedFov`/`nitroFov` are read only in this expression (the only other FOV write is resize at 10888, projection only). A full-speed FOV candidate is therefore a **config-only change of two constants** (speedFov, and nitroFov kept = speedFov + 4); no foot/fixed/gesture/collision code is touched.
- camera.position readers outside the function: 8505 (vehicle hide beyond 420 m), 9035 (NPC draw distance), 10042, 12275 (streaming centre), 9421 (explicit teleport write). An FOV-only change does not move camera.position, so none of these change; frustum culling is the only consumer of FOV.
- Existing `tools/test/camera_check.mjs` (160 lines) already extracts the real `updateCameraAndLights` into a vm with vendored three.js and runs it in Node (no browser), including real-raycast blocker, tilted blocker and fixed-path parity checks. Shake uses `Math.random` (9556-9559): a deterministic sequence must be injected.
- Gesture handlers (10799-10834) are DOM pointer code and need a browser; an optics-only candidate does not touch them.

## Conditions
- **B1-C1 A3 closure:** D-203 (T-020A3 closed ACCEPT_EXISTING) is in docs PR #294, not yet on main; Claude verifies it is merged before any B1 execution. No B1 stage runs before that.
- **B1-C2 S0 harness (changes the spec):** build S0 on the existing Node vm method of `camera_check.mjs` (`tools/test/t020b1_s0_profiles.mjs` + `t020b1_s0_check.mjs`), not Python, because only that route runs the real update function deterministically. Browser use is limited to what Node cannot do: one fixed-pose draw-call/triangle comparison (B1-C3) and gesture/mode smoke if G02-G04 are opened.
- **B1-C3 cost gate is the real risk:** a wider FOV widens the frustum and can raise draw calls/triangles; earlier device video showed FPS follows draw calls. S0 must measure, at the three D-195 fixed spots and fixed poses, calls/triangles for FOV 60/68/70/72/76 in the real browser (no quality change). The spec's "no increase in matched route median or p95" will likely fail for any wider FOV; the allowed increase (proposal: report per spot, candidate acceptable only if median increase <= 3% and no spot > 5%, to be frozen with S0 results) is a Martin decision, not an implicit budget.
- **B1-C4 determinism:** inject seeded `Math.random`, fixed viewport aspects taken from the real devices (S26 Ultra landscape, Tab S11, desktop 16:9), actual dt 1/60, 1/30, 0.05, same random consumption in paired runs.
- **B1-C5 oracle:** use the exact formula above (nitro flat +4, exponential step, 0.05 deg deadband, tolerance 1e-5 deg), covering breakpoints 60/240 km/h, 240+ and reverse; subject-bounds measured on the existing car geometry; shake excluded from jitter by seeded comparison.
- **B1-C6 scope:** first S1 boundary stays G01 only (two constants, optics-only). G02-G04 (follow, collision incl. minDistance 0.05 vs near plane 0.5, lifecycle) are not part of S0 beyond reporting; each needs its own review if Martin wants it.
- **B1-C7 envelopes (replace the proposal):** S0 <= 250 test lines (profiles 170, oracle 80; STOP at 225), 0 runtime; S1 indicative <= 12 runtime + 150 tests, set at its own G0, not approved; S2 reuse only.
- **B1-C8 delivery/device:** before S1: accepted S26 Ultra and Tab S11 baselines on `vh-2026-12-09-01` (D-195 fixed spots), D-200 waiver not inherited; delivery method decided at S1 G0; Claude-only CACHE bump.
- **B1-C9 governance:** Codex implementer (Martin-selected), branch `codex/T-020B1-S0`, test-only, no sw.js/docs/CI edits; separate Martin "授權" for S0; Claude alone maintains locks; NO_CHANGE / ACCEPT_EXISTING valid.
