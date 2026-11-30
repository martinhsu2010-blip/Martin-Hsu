# T-018C2b pre-start audit v1.0 (Claude, COLLAB 4.3 item 4; class A under D-087)

Date 2026-11-30. Checkout: main `0510ef1f68b31ab2af8897010771adbf122a9174` (after #175 registration and #176 test locks).

## 1. Regression harness
AGENTS checks PASS (syntax, i18n py+mjs, hud, camera, traffic, collision, suburb, urban) and A2, B, C1, C2a Node checks PASS with `WE03C2B-REPLAY` authorized. #176 CI green.

## 2. renderer.render wrapper feasibility (`wrap_probe.py`, real game frames via the held `animate`)
| Preset | PostFX | Main renders with game camera per frame | Nested calls (Water mirror, PerspectiveCamera) | Other top-level calls (full-screen post passes) | Identity + descriptor restored |
|---|---|---|---|---|---|
| PHONE_LOW | no | 1 | 1 | 0 | yes |
| PHONE_MED | bloom | 1 | 1 | 16 | yes |
| DESKTOP_HIGH | yes (incl. SSAO) | 2 (RenderPass + SSAO normal pass) | 2 | 19 | yes |

## 3. Correction to C2b-C6 (binding)
In three.js r160 `renderer.render` is an own property assigned in the `WebGLRenderer` constructor (`this.render = function ( scene, camera )`), not a prototype method. Therefore: capture the original function and its property descriptor at `start()`, install the wrapper by assignment, restore by assigning the saved original (never `delete`, which would remove the real render function), and assert `renderer.render === original` with an unchanged descriptor after stop and teardown. Normal mode: the C2b section captures nothing and installs nothing; the browser test asserts `renderer.render` is the same function before and after page load activity. Each main render with the game camera gets the pose (on DESKTOP_HIGH twice per frame, both consistent); nested Water calls pass through and see the posed main camera, so the reflection matches the observation view. `__VH.composer` does not exist in production; C2b must not need it.

## 4. Gates
Device reference cells recorded (`specs/we03/c2b_device_baseline/`, D-087). D-013 confirmed before the #175/#176 merges; no open code PR. Implementation BASE: `0510ef1f68b31ab2af8897010771adbf122a9174`.
