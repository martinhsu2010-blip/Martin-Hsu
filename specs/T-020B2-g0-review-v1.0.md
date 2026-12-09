# T-020B2 Spec v1.0 — Claude-review G0 (2026-12-09)

Verdict: **APPROVE WITH CONDITIONS B2-C1..B2-C8.** Source inspection only; no test, probe, scratch run, branch or measurement was executed. Nothing is authorized by this review.

Reference: main ce021ba8 (D-204), CACHE `vh-2026-12-09-01`, only docs PR #296 open (B1 closure D-205), main protection unchanged (required PR, enforce_admins true, no force push/deletion, rulesets 0).

## Source findings (index.html at ce021ba8)
- `bindHold` (10592-10602) registers, per button, touchstart/touchend/touchcancel and pointerdown/pointerup/pointerleave/pointercancel; each handler sets/clears one shared `INPUT[key]` boolean and the `active-press` class. Eight bindings: foot jump/sprint, drive gas/brake/drift/nitro, steer left/right. `space` and `shift` are shared with foot buttons (hidden while driving); `window` keydown/keyup (10863-10883) write the same booleans.
- Single-contact behaviour is sound: on touch, pointerdown then touchstart both set true (idempotent), pointerup/touchend both clear; touch pointers are implicitly captured, so pointerleave does not fire mid-drag (mouse leave still releases).
- **Source-confirmed logic weakness (B1-style hypothesis G01):** a second contact on the same button is not counted; the first lift clears the boolean while another finger is still down. Same for keyboard keyup clearing a held touch. User visibility is unproven.
- `releaseHudControls` (10614-10620) clears all six booleans, joystick and camera pointers on resize, orientationchange, blur and document hidden. Mobile browsers can fire `resize` on address-bar/inset changes; whether that happens in this installed/landscape game is unproven and is exactly what a real-browser S0 would check. Joystick (foot) uses `changedTouches[0]` and releases on any `touchcancel`.
- Existing coverage: `hud_check.mjs` (153 lines) uses a mocked DOM with single-contact `emit` and reset cases; `hud_layout_check.py` (151 lines, Playwright, 11 viewports) checks overlap/outside-viewport and has two synthetic pointerdown lines. Neither tests multi-contact, trusted touch, stale events or keyboard/touch mixing. Button geometry lives in index.html CSS (910-948) with a separate `css/app.css`.

## Conditions
- **B2-C1 closure:** D-205 (T-020B1 closure) must be on main before any B2 execution; Claude verifies.
- **B2-C2 trusted input:** S0 uses Chromium CDP `Input.dispatchTouchEvent` (multi-point, trusted, generates both pointer and touch events) via Playwright's CDP session, real handlers in the real page; synthetic DOM dispatch only as labelled supplement. If trusted multi-touch is unavailable in the harness, STOP/INCONCLUSIVE.
- **B2-C3 matrix coverage map:** frozen at S0 approval; must include same-button two contacts (both release orders), gas+steer+nitro three contacts, keyboard+touch same/different actions, cancel, resize/orientation/blur/hidden, enter/exit, hub open/close, stale up after reset; the Cartesian set may be reduced with an explicit map, lifecycle cases may not be dropped.
- **B2-C4 ergonomics:** the 48 CSS px / 8 CSS px thresholds are measured from real bounding rects at the measured device viewports (S26 Ultra, Tab S11, desktop); existing layout check remains the overlap baseline. Martin's own report (missed taps, stuck buttons, thumb reach) is the deciding evidence; geometry alone is not.
- **B2-C5 scope:** first S1 candidate is the ownership boundary in the driving hold handlers only (G01/G02, indicatively <= 40 runtime lines); keyboard writer, shared reset, foot controls, joystick and CSS are separate reviewed units; no new conflict policy; slide-out policy unchanged unless Martin asks.
- **B2-C6 envelopes (replace the proposal):** S0 <= 320 authored test lines in Python/Playwright, matching the existing browser harness (`t020b2_input.py` <= 220, `t020b2_check.py` <= 100; STOP at 288), runtime 0; S1 set at its own G0 (indicative <= 40 runtime + 150 tests, not approved); S2 reuse only. The proposed .mjs names are replaced because the existing browser stack is Python.
- **B2-C7 device/performance:** before S1: accepted S26 Ultra and Tab S11 baselines on `vh-2026-12-09-01` (D-195 fixed spots, D-200 waiver not inherited); paired physics-step and draw-call equality as in A2; all AGENTS HUD/i18n/camera checks plus A1/A2 and WE-03 locks; delivery method decided at S1 G0; Claude-only CACHE.
- **B2-C8 governance:** Codex implementer (Martin-selected), branch `codex/T-020B2-S0`, test-only, no sw.js/docs/CSS/CI edits; separate Martin "授權" for S0; NO_CHANGE / ACCEPT_EXISTING / INCONCLUSIVE are distinct valid outcomes.

## Recommendation
The control code is small and works for normal single-finger play; the only confirmed weakness is a logic edge (two contacts on one button, keyboard clearing touch). Unless Martin has actually met missed taps, stuck buttons or lost inputs on his devices, close as ACCEPT_EXISTING without S0.
