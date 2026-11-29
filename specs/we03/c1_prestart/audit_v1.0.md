# T-018C1 pre-start audit v1.0 (Claude, COLLAB 4.3 item 4, C1-C20)

Date 2026-11-30. Checkout: main `04482eaaf2108e656078327e313f4dc00697b8ae` (after PR #158 registration and PR #159 test locks), both sides of the control.

## 1. Regression harness on current main
All AGENTS.md checks PASS: `syntax_check.py`, `i18n_check.py` + `.mjs`, `hud_check.mjs`, `camera_check.mjs 04482ea`, `traffic_check.mjs`, `collision_check.mjs`, `suburb_check.mjs`, `urban_check.mjs`; plus `we03_a2_diagnostics_check.mjs` and `we03_b_chunk_registry_check.mjs` (with the C1-C13 authorized-section locks). PR #159 CI (we03-a2, we03-b, PWA check) green.

## 2. Isolated WebGLRenderer in the game page (C1-C12 feasibility)
Script `isolated_renderer_probe.py` (scratch, Claude). In the loaded game page, a test-created `WebGLRenderer` on a detached 64x64 canvas renders 4 meshes (one BoxGeometry, one 16x16 RGBA8 DataTexture, MeshBasic + MeshStandard sharing it), then everything is disposed and an empty scene rendered; then 100 create/render/dispose cycles; then `dispose()` + `forceContextLoss()`.

| Preset | three.js | isolated memory before / after render / after dispose / after 100 cycles (geometries, textures) | programs | dispose events | game renderer `info.memory` before = after | Site A atlas identity, version, source | page errors |
|---|---|---|---|---|---|---|---|
| PHONE_LOW | r160 | 0,0 / 1,1 / 0,0 / 0,0 | 2 | 4 | yes | unchanged | 0 |
| TABLET_MED | r160 | 0,0 / 1,1 / 0,0 / 0,0 | 2 | 4 | yes | unchanged | 0 |
| DESKTOP_HIGH (spoofed) | r160 | 0,0 / 1,1 / 0,0 / 0,0 | 2 | 4 | yes | unchanged | 0 |

Result: the WS10 / early WS11 browser method of C1-C12 works headless on all three presets. Note for the implementer: the harness holds the game's `animate` loop, so the game renderer's own counters are low until frames are stepped; the C1 browser test must compare the game counters after the same frame sequence on BASE and PR (settled snapshot, B review F-1).

## 3. BASE/BASE physics control (D-029, C1-C17)
Tool `tools/we03/we03_b_measure.py --mode control --pairs 5`, CBD (-60,0), 900 warm-up + 360 steps, alternating order, fresh Chrome per session.

| Preset | Pair ratios (B/A) | Median | Control verdict (window 0.75-1.33) | Bodies and shapes equal (bodies / shapes) |
|---|---|---|---|---|
| PHONE_LOW | 0.943-0.993 | 0.978 | VALID | yes (551 / 4086) |
| TABLET_MED | 0.859-0.989 | 0.933 | VALID | yes (582 / 4131) |
| DESKTOP_HIGH | 0.985-1.049 | 0.998 | VALID | yes (691 / 4219) |

Result: control VALID on all three presets. Raw data `physics_control_main_04482ea.json`. Headless numbers are not device FPS.

## 4. Gates
D-013 protection re-confirmed before the merges of #157, #158 and #159 (PR required, `enforce_admins` true, no force push, no deletion, rulesets empty). No open code PR. CACHE `vh-2026-11-29-02`. Pre-start audit complete; Claude gives the start prompt with BASE `04482eaaf2108e656078327e313f4dc00697b8ae`.
