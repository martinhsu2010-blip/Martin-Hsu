# T-018B pre-start audit v1.0 (Claude, COLLAB 4.3 item 4)

Date 2026-11-29. Checkout: main `ede403b9218b4a3950112f612ca60d8cfba01a6a` on both sides (BASE/BASE control). Tool: `tools/we03/we03_b_measure.py` (new, Claude-owned, imports the A1 harness; the A1 tool refuses any `index.html` that differs from the A1 engineering base, so it cannot measure post-A2 code). Method: D-029 / B-C1, 5 pairs per preset, each side a fresh Chrome session, 900 warm-up + 360 recorded `physicsWorld.step(1/60,1/60,3)` at (-60,0), order alternating, headless SwiftShader (not device FPS).

| Preset | Pair ratios (B/A) | Median | Control verdict (window 0.75-1.33) | Bodies and shapes equal |
|---|---|---|---|---|
| PHONE_LOW | 0.925-1.052 | 0.983 | VALID | yes |
| TABLET_MED | 0.964-1.054 | 0.994 | VALID | yes |
| DESKTOP_HIGH | 0.941-1.039 | 0.972 | VALID | yes |

Result: the harness runs on current main, the control is VALID on all three required presets, and the draft's tighter band (0.909-1.10) would also have held this time. A1 saw ratios up to 1.167 on the same method, so the D-029 window stays the rule (B-C1). Pending: the T-018B browser structural harness (stability poll, as A2) is Gemini's `we03_b_browser_check.py`; Claude's PR measurement runs `we03_b_measure.py --mode pr` with A = main at start and B = the PR commit, extended to 9 pairs if the median is near the cap.
