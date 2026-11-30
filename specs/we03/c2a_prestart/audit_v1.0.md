# T-018C2a pre-start audit v1.0 (Claude, COLLAB 4.3 item 4)

Date 2026-11-30. Checkout: main `9f601e0b6306a7b2960a7499de66a2447d64f896` (after #166 registration and #167 test locks). Device cells not required before C2a (D-083).

## 1. Regression harness
AGENTS checks PASS on 9f601e0: syntax, i18n (py + mjs), hud, camera, traffic, collision, suburb, urban; A2, B and C1 Node checks PASS with the `WE03C2-FIXTURE` authorized lists. PR #167 CI green (syntax, check, a2, b, c1).

## 2. R8 / atlas upload through C1 in the game renderer (C2-C8 feasibility), `r8_probe.py`
In the loaded game page, one C1 registry (injected `__VH.THREE`, `performance.now` clock) mints a 1024² RGBA8 atlas and a 512² R8 mask (`RedFormat`, mipmapped), a MeshLambert material using them as `map` and `aoMap`, and a box geometry; one mesh is rendered by the game renderer, then removed, released, collected, shut down.

| Preset | WebGL2 | R8 uploaded | RGBA8 uploaded | game `info.memory` after render -> after cleanup | registry shutdown | page errors |
|---|---|---|---|---|---|---|
| PHONE_LOW | yes | yes | yes | 166/45 -> 165/43 | accepted, 0 failures | 0 |
| TABLET_MED | yes | yes | yes | 261/86 -> 260/84 | accepted, 0 failures | 0 |
| DESKTOP_HIGH | yes | yes | yes | 293/90 -> 292/88 | accepted, 0 failures | 0 |

Cleanup frees exactly the fixture's 1 geometry and 2 textures. Note for the implementer: the harness holds the game loop, so the first render also uploads the world; compare game counters after the same render sequence on BASE and PR.

## 3. BASE/BASE physics control (D-029), `we03_b_measure.py --mode control --pairs 5`
| Preset | Pair ratios | Median | Verdict (0.75-1.33) | Bodies / shapes |
|---|---|---|---|---|
| PHONE_LOW | 0.974-1.017 | 0.979 | VALID | 551 / 4086 equal |
| TABLET_MED | 0.900-1.079 | 1.016 | VALID | 582 / 4131 equal |
| DESKTOP_HIGH | 0.956-1.035 | 0.997 | VALID | 691 / 4219 equal |

## 4. Gates
D-013 protection confirmed before the #166/#167 merges; no open code PR; implementation BASE for the start prompt: `9f601e0b6306a7b2960a7499de66a2447d64f896`.
