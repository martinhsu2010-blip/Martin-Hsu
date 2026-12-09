# T-020C1 S1 Ring-only Rerun — Claude-review independent review (2026-12-09)

Verdict: **PASS. The candidate hunk is confirmed as the single frozen hunk for S1 (final G0 confirmation), subject to Martin's approval and a separate "授權".** Read-only: reviewed the delivered package `T-020C1_S1_ring_rerun_scratch.zip` (sha256 8b404f2fd0b357e09122424dc5c07090394f357ab8ee5dc5993de26cf58db5b2, 403 files) and REPORT.md. Main at 5638432: protection unchanged (required PR, enforce_admins true, no force push/deletion, rulesets 0). D-219.

## Independent verification (done by Claude-review, not taken from the report)
- Package: `MANIFEST.sha256` all OK; `index_ring.html` differs from main `index.html` (sha256 8efb83af…1660) by exactly the one hunk below (1 line changed, 9 added); `index_restored.html` is byte-identical to main.
- Hunk read in context (index.html 8405-8440): `speed = Math.abs(forwardSpeed)`; block-scoped `a`, `b`, `c`, `k`, `want` do not clash with the later function-scope `a`/`b`; tight branch, steering gain/limits, turn window and speed law unchanged; a non-finite segment or guard exhaustion leaves `tgt` at the BASE expression, so the hunk cannot throw. `route.surface` is assigned only at 3231 (`'ring'`, R5/R6) and 3270 (`'suburb'`).
- Footprint clearance recomputed with my own oracle (conservative: worst of both sides at the 3.3 m edge, heading-aware): ring-gated CF minimum clearance **+0.20 m** (R5 dt 0.05) to +0.41 m (R5 at 1/60) and +0.61..+0.74 m on R6, all 8 corners and the dt 1/30 and 0.05 cells; BASE is below zero on every ring cell (R5 -0.43..-0.58 m). The +0.10 m floor holds with margin but only about +0.10 m of headroom on R5 at dt 0.05 (0.20-0.24 m), reported honestly.
- Non-ring byte parity recomputed by me: 76 of the 82 BASE/CF non-ring-route trace files are byte-identical; the other six are R5:0 (a ring route) at three dt and two processes, as expected.
- Existing repository checks run on a scratch copy of the candidate: `route_legality` (0 of 8777), `traffic_check`, `collision_check`, `suburb_check`, `urban_check`, `explore_picks_check`, `syntax_check`, `we03_frozen_sections_check`, `t020a1_steer_baseline` all PASS. **Expected failures:** `we03_c4_lod_controller_check`, `we03_c2b_replay_check`, `we03_a2_diagnostics_check`, `we03_e2_destination_readiness_check` report their outside-section lock (e.g. C4_G35_OUTSIDE) because any index.html edit outside accepted sections is flagged. This is the planned lock mapping (S1r-C10), not a candidate defect.

## Judgements on the flags
- **F1 (R5:0 dt 0.05 gives -14.6 % vs the 20 % target): accepted.** The 20 % relative gate was defined at the canonical dt 1/60 (-23.1 %; 1/30: -21.2 %); at dt 0.05 every absolute gate (clearance, contact, recovery, stall, completion) passes and BASE fails them, so a relative improvement figure adds nothing there.
- **F2 (cost):** non-ring paths execute BASE bytes plus one property compare; ring path has three round medians 1.011-1.059 (all ≤ 1.10 but noise about ±8 %). Treated as met but not decisive. The reported ~128 B/call is engine number boxing in the ring branch only, bounded by one lookahead per AI car per frame. `physicsWorld.step`, four-preset cost, FPS and the draw-call control (method invalid in the environment) remain untested; for a steering-only change I accept them as residual risk covered by the post-release two-device check.
- **F3** (one browser tool line edited after the manifest freeze; BASE browser traces reproduced byte-for-byte) and **F4/F5**: accepted.
- Ledger: scratch tools 51 lines changed, cumulative **432** of 500 (STOP 450 not reached). The 68-line checked-in CI check (S1r-C7) is part of the 500 allocation: for that one file the 450 checkpoint is waived and 500 stays hard (432 + 68 = 500; no reserve, any overrun stops).

## Frozen hunk (index.html line 8424 at main 5638432; exact text)
```
-                const tgt = route[(best + lookAhead) % n];
+                let tgt = route[(best + lookAhead) % n];
+                if (route.surface === 'ring' && !tightTurn) {
+                    const want = 7 + speed * 0.55; let c = 0, k = 0;
+                    for (; k < 16; k++) {
+                        const a = route[(best + k) % n], b = route[(best + k + 1) % n], sg = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z));
+                        if (want < c + sg * 0.5) break;
+                        c += sg;
+                    }
+                    if (k < 16) tgt = route[(best + k) % n];
+                }
```
Guard 16: ring spacing 2.90 m and 30 m/s need at most 9 steps (observed 8). Hunk 10 added lines (cap 40). Marker for WE-03 lock mapping: the unique line `if (route.surface === 'ring' && !tightTurn) {`. Any deviation from these bytes needs a new G0.

## Conditions for the S1 implementation PR (after Martin's separate "授權")
1. Claude-impl, new session, branch `claude-impl/T-020C1-S1-ring-lookahead`: index.html hunk byte-identical to the frozen hunk, plus `tools/test/t020c1_ring_check.mjs` (≤ 68 lines: tag set exactly {R5,R6}; exhaustive same-state parity vs `--base` for all 11 routes, non-ring and tight outputs identical, ring equals the accepted CF; guard never hit). No other file; no sw.js, docs, specs, CI wiring or lock edits.
2. Claude-review prepares and merges the WE-03 forward mapping and CI wiring first (D-199 precedent): no-op on BASE, exact hunk passes, any other outside line fails; the four checks above must pass on the candidate with it.
3. Review of the identical HEAD by fresh Claude-review, Gemini read-only; all existing CI green plus local replays of the browser/WE-03 C3/C4 checks (D-101).
4. Delivery D-193 option Y: release with a prepared revert and a new CACHE (Claude-review only), then a two-device play check on an elevated-ring lap (S26 Ultra, Tab S11).
5. Devices: baselines or a C1-only waiver per Martin (my recommendation: waive; no render path touched, D-200 waiver not inherited).

## Residual risks Martin accepts
R9:4 stall under the rejected general rule undiagnosed (moot, non-ring parity); stress offsets, sliding oscillation, natural-population replay not run; city/suburb 90-degree corners (2.6-2.8 m) and R10:106 unrepaired (not C1 scope); `physicsWorld.step`, four-preset cost, FPS, draw-call control untested; ring speeds above 30 m/s covered by the fallback only; R5 dt 0.05 clearance headroom about 0.10 m.
