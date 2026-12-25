# Codex prompt — T-043: play with a game controller (risk HIGH: vehicle input, HUD, menus)

What this is for: on a computer, phone or tablet with a controller connected, the controller drives the whole game, laid out like Forza Horizon / GTA, and the on-screen movement and driving buttons get out of the way (Martin 2026-12-25). Expected: one Codex run, one Claude review, one 15-minute test by Martin with a controller.

Branch `codex/T-043-gamepad` from the latest `main`, after PR #553 is merged. One PR. Never merge it, never touch `sw.js`, the docs, `specs/` or `.github/`. It may run beside the open Claude-impl tasks (T-040, T-041, T-042); the dormant T-032 draft PRs do not block it. If `main` moves the `index.html` lock while you work, merge `main` and redo the lock values.

## Behaviour
- **Detection:** the browser Gamepad API, `standard` mapping (Xbox, PlayStation, Switch Pro and most phone pads). Connect at any time, before or after the game starts, over USB or Bluetooth; browsers show a pad only after its first button press, that press must not also trigger an action. A pad with another mapping: use axes 0/1 and buttons 0-9 as far as they exist, never throw. Several pads: the one last used.
- **On connect:** hide the movement joystick, steer left/right, GAS, brake, handbrake, nitro, jump and sprint buttons, on foot and in the car, in portrait and landscape. Keep the top HUD, minimap, menus, horn and enter/exit buttons. Show a short message "Controller connected" (EN and zh-TW). `syncControlUI`, rotation, resize, car entry/exit and the touch-to-show-controls rule of desktop must not bring the hidden buttons back.
- **On disconnect** (or the pad object disappearing): release every pad input at once (no stuck gas or steering), show the buttons exactly as before, show a short message. Same release on blur, hidden tab and when a menu opens.
- Keyboard, mouse and touch keep working while a pad is connected. An idle pad (inside the dead zone) must not overwrite them: each source adds its own input, the pad never clears a flag that a key or finger holds.
- On a computer, the hint box shows the controller layout while a pad is connected and the keyboard layout otherwise.

## Layout (Xbox names; PlayStation: A=Cross, B=Circle, X=Square, Y=Triangle)
| Control | In the car | On foot |
|---|---|---|
| Left stick | steer (analog) | move (analog: walk by a small push) |
| Right stick | look around | look around |
| R3 | camera back behind | camera back behind |
| RT | throttle (analog) | - |
| LT | brake, then reverse (analog) | - |
| A | handbrake | sprint (hold) |
| X | nitro (hold) | jump |
| Y | get out | get in / summon a car |
| RB | change camera view | change camera view |
| L3 | horn | - |
| D-pad left / right | radio | radio |
| D-pad up | police chase on/off (as key P) | same |
| View / Share | world map | world map |
| Menu / Options | open / close the game menu | same |

## Feel
- Sticks: radial dead zone about 0.12, rescaled so that there is no jump at its edge; a mild response curve for steering. Triggers: dead zone about 0.05.
- **Throttle and brake are linear** (Martin): beyond the dead zone, engine force and brake force are (travel - dead zone) / (1 - dead zone) of today's full value, with no response curve and no added smoothing or delay; 25 %, 50 % and 75 % of the trigger give 25 %, 50 % and 75 % of the force (+-3 %). Keyboard and touch stay full-on exactly as today; with the pad at rest or absent, engine force, brake force, steering and speed are unchanged to the last digit for the same inputs. No change to any tuning, assist, gear, nitro or police logic.
- Right stick: smooth orbit of about 150 deg/s at full push times the camera sensitivity setting, invert Y respected, frame-rate independent; it counts as camera input, so the automatic follow waits as it does after a drag.
- Buttons act on press, not once per frame; holding Y or RB does not repeat.

## Menus with the pad
- While the game menu, garage, missions, settings or world map is open the game gets no movement input. LB / RB switch tabs, D-pad or left stick move a clearly visible focus through every button, select, checkbox and slider (left/right changes the value), A activates, B closes, long lists scroll with the focus.
- World map: left stick pans, LT / RT zoom, a centre cross shows the pick, A selects what is under it, X sets a waypoint, Y travels, B closes. The same rules and blocks as with a finger (delivery jobs, unavailable places).
- Everything reachable by touch in those panels is reachable with the pad, including buying a car (two presses as today).

## Code limits
- New code in `js/input/` (say in the PR that `sw.js` must pre-cache it). `index.html` only for the import and per-frame poll, the analog throttle/brake values in the car update, hiding rule, focus style, map cross and EN/zh-TW texts; keep the diff small and list every changed place. Update `tools/world2/hw2_hunks.json`, the hash in `tools/test/hw2_lock_check.mjs` and the `INDEX_HTML` pin in `tools/world2/town_check.mjs`, as #550 did. No new saved setting, no `vh_save` change, no vibration, no remapping screen, no new assets or libraries.
- Browsers without the Gamepad API: nothing changes, no error.

## Acceptance (`tools/test/gamepad_check.{mjs,py}`, pads mocked through `navigator.getGamepads` and the connect events)
1. Connect / disconnect on PHONE_MED, TABLET_MED, DESKTOP_HIGH, portrait and landscape, new and old map, on foot and in the car: exactly the listed buttons hidden, then restored; screenshots of each.
2. Every row of both tables does what it says, once per press.
3. Analog: throttle and brake force at 0.25 / 0.5 / 0.75 / 1.0 of the usable travel linear within 3 %, steering at 0.25 / 0.5 / 1.0 measured; full push equals keyboard; rest and no-pad runs identical to `main` (positions, speed, wheel forces over a scripted 20 s drive).
4. No stuck input after unplug with everything held, blur, menu open, entering and leaving the car.
5. Keyboard and touch work with an idle pad connected, including a drifting stick at 0.10.
6. Every control in every panel reached and activated by pad alone; map travel and waypoint.
7. Poll cost <= 0.1 ms per frame median with no per-frame allocation; 100 connect/disconnect rounds without heap growth over 0.25 MiB; no new draw calls; no page errors.
Existing checks stay green with unchanged limits (Playwright 1.55.0; wait for all CI jobs; list each result), the T-020 steering and dynamics checks included. Run `tools/test/we03_c3_browser_check.py` and `we03_c4_browser_check.py` locally too.

Envelope: you may choose module layout, button-glyph style, focus style, curve shape, dead-zone values near those given, menu navigation method, and how tests mock the pad. If a panel cannot be driven without restructuring it, make the smallest change and report it. Touch-only extras not named here may stay touch-only if reported.

Stop rules (only these): the work needs a change to `sw.js`, `.github/`, the save format or vehicle tuning; keyboard or touch behaviour would have to change. Everything else is your choice or a reported residual, not a question.

Report once: SHA, each gate with measured values, each CI job, screenshots, residuals, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1` (old map: `?world=1&fps=1`).
