# T-018C3 PR #189 review v1.0 (Claude-review)

PR #189 `claude-impl/T-018C3-visual-lifecycle` (Claude-impl), BASE `eaa9be4`. Code review by Codex (read-only). Spec `specs/T-018C3-spec-v1.1.md` + G0 `specs/T-018C3-g0-review-v1.0.md` (D-092). Date 2026-12-01.

## Pre-start audit (before the handoff, main eaa9be4)
- C2b integration path: `__VH.we03c2b.createReplayDriver` with an injected adapter (`snapshot -> {state:'READY', fixtureCount}`, `getCanonicalObjects`, `parseTestQuery`) and a scene group named `we03_c2_fixture` runs on a normal page; S5 at t=25 posed at (-490, 8, -710); removing the group gives FAILED/FIXTURE_GONE with `renderer.render` restored; global C2a/C2b stay OFF.
- AGENTS checks pass on eaa9be4; lock PR #188 (C3 authorized, accepted sections frozen at 7961aa8) merged first.

## Round 1, head 3f2720d: CHANGES REQUESTED (Codex and Claude-review agree)
- R1: the completion-queue drain in `tick()` ran outside `unit()`/`more()`: unbounded per frame, time and overruns not recorded.
- R2: `complete()` retried every load error, including invalid descriptors, ownership violations and disposal failures (spec §23, G0 C3-C5).
- No other findings. Tests on 3f2720d: Node PASS (NC01-NC27), browser PASS.

## Round 2, head 39bfd6d: APPROVED (Codex APPROVED the same SHA)
- Diff 3f2720d..39bfd6d: `index.html` +8/-5 in `WE03C3-VISUAL-LIFECYCLE` only. Drain is `while (... && more()) unit(() => complete(c, t0))`, the rest stays queued in (due, seq) order. `NON_RETRYABLE` (INVALID_DESCRIPTOR, DESCRIPTOR_CONFLICT, INVALID_KEY, INVALID_DEPS, TYPE_MISMATCH, OWNERSHIP_REJECTED, FOREIGN, EXTERNAL_DISPOSE_REJECTED, DISPOSE_FAILED, DISPOSE_FAILED_KEY, DISPOSE_FAILED_RECORDS) matched on the C1 error code only -> exhausted, counted `nonRetryable`. Tests +42: R1 and R2 regressions, NC28/NC29 RED.
- Size: production +363 (<= 550), tests 437 + 244 = 681 (<= 1,000).
- Runs on 39bfd6d: syntax, frozen sections, C3 Node (C3-G01..G28, NC01-NC29), A2, B, C1, C2a, C2b Node all PASS; C3 browser check PASS (normal BASE/PR parity +0, 100 renderer cycles no growth, 57/120 S1/S2/S5/S6 matrix stale reactivation 0, LOD0/1, pixels == Control A, PostFX, NC26 fail-closed, live stream + real-time replay). GitHub check-runs: 8/8 success. Main protection: PR required, enforce_admins true, no force push/deletion, rulesets empty.
- Class A (D-087): inert unless `we03stream` is set; no game-loop hook; no physics pairs or render grid needed.

## C3-C14 Control A vs streamed (headless, information only)
`specs/we03/c3_review/cmp.py`, results `control_a_vs_stream_headless.jsonl`: PHONE_MED and TABLET_MED, 57/120, LOD2, S1/S2/S6, 45 s window per session, 4 sessions in parallel (21 of 24 sessions completed; 3 Control A cells timed out under contention, the other Control A cells cover them).
- Control A keeps all 57/120 fixture meshes attached; streamed residency follows the route (max 1-73 attached in the window).
- Median draw calls at 120: Control A ~655 (TABLET S1 336), streamed 333-485. Peaks depend on the city around the route (S6 up to ~1,140 in both arms).
- Streamed: stale reactivation 0 (one stale completion correctly ignored), failures 0, nonRetryable 0, errors none. Init 9-25 s and pop-in 1-7.7 s; maxUnitMs up to 180 ms under four parallel SwiftShader sessions (5.6-12 ms when run alone). These headless timings are not device evidence; the post-release device check is information only.

## Release
Merge #189 (Martin "合併", 2026-12-01 08:10), release PR: `we03-c3.yml` CI, CACHE `vh-2026-11-30-04` -> `vh-2026-12-01-01`, docs (D-093). Acceptance on Martin's "驗收" after an optional device run of `?we03stream=120&we03slod=2&we03sreplay=S1_B1_border_sweep&fps=1`.
