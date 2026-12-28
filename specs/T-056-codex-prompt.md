# Codex prompt — T-056: the whole interface in the light style, route line on the map

Martin 2026-12-28, after testing T-053 on his phone: remove the bar under the minimap; a navigation route must show; the other screens must look like the new map. He approved the four pictures in `specs/T-056-ui/` ("可以"). Implementer: **Codex**, one PR on `codex/T-056-ui`. Never merge, review or release; never touch `sw.js`, docs or `specs/`; no binary assets.

## Flag
`?ui2=1`, default off; it turns on the new map as well (as `?map2=1` does). Without either flag the game is as main. With `?map2=1` alone: the map changes of part A only.

## A. Map (also under `?map2=1`)
1. **Delete the landmark bar under the minimap** (icon, name, distance, 傳送), with its code. Travel stays on the big map.
2. **Route line.** With a waypoint set (導航, or a tap on the map), draw the way **along the roads** from the player to it on the big map and the minimap: 5 px navy with a white edge, above roads, under markers; on the relief it follows the surface. Build the road graph from the same vector data the map draws (island roads, decks, every city's streets), joined at junctions and across city borders. Shortest way; it never crosses water, buildings or blocks. From the player and to the target, a dashed straight piece to the nearest road. Recompute when the player is more than 30 m off the line (at most once a second), shorten it as they drive, remove it on arrival or 清除導航. Show the road distance on the card and beside the waypoint. No road way: straight dashed line, said so in the card. One route under 50 ms on PHONE_MED headless, graph built in slices once.
3. A district name must not be half hidden under a marker (e.g. "Downto…"): move the label.

## B. Screens (only `?ui2=1`)
Same style as the map: panel rgba(246,247,248,.95), text/active #1f2a44, secondary #6b758c, lines #e3e6ec, radius 14, soft shadow, line icons of `js/map2/places.js`. No emoji, no glow, no neon borders.
- **Driving and walking HUD** (`hud.jpg`): money and speed card, all buttons, joystick, steering, brake and throttle (throttle dark). Also everything not in the picture: wanted stars, pursuit and mission panels, place name, banners, next-stop picks, RPM and nitro bars, gear, travel fade. Positions and sizes of touch targets as now or larger.
- **One menu** with the icon rail (map, car, world, settings) and ✕, the same on all four.
- **Settings** (`settings.jpg`): 畫面 (quality, frame-rate cap, camera view, Show FPS), 操作 (sensitivity, invert, minimap turns with heading, the control help text), 聲音 (sound, radio), 語言, 進階 (physics wireframe, GPU info, the world switch). Every control of today's settings screen must be there.
- **Garage** (`garage.jpg`): the car stays visible; car list with price / 使用中, colours, upgrade, summon button. Every function of today's garage.
- **World** (`world.jpg`): time of day (today's sky button, as named choices), crowd 少 / 中 / 多 (`people.limit` 0.35 / 0.65 / 1, **default 多**), crate progress. Police and missions stay hidden where they are hidden now.
- New settings (Show FPS, minimap turns, crowd) are kept in a new `localStorage` key `vh_ui`; `vh_save` and `vh_settings` keep their format. `?fps=1` still works.

## Code rules
- New code in `js/ui2/` (and `js/map2/`); list new files for PRECACHE. `index.html` is H-W2 locked: only the `T032-WORLD2-INSTALL` block, at most 15 added lines; `node tools/test/hw2_lock_check.mjs` must pass. Build new elements from the module and drive the existing controls and functions; hide the old markup, do not rewrite it. `town_check.mjs` pins the full `index.html`: update only that digest, as #602 did.
- Both languages (en, zh-TW), keyboard and game controller as now, `aria-label`s.
- Portrait, 667x375, 844x390, tablet, desktop: nothing overlaps or leaves the screen.
- Menus closed: draw calls and frame time as main; HUD updates without per-frame DOM writes when nothing changed.

## Done when
`tools/world2/ui2_check.{mjs,py}`: flag off identical; bar gone; routes between at least 20 landmark pairs stay on roads (sample every 2 m) and reach the target; reroute and removal; every old control has its new counterpart and changes the same state; touch targets ≥ 44 px; five viewports; both languages; offline with the new files. Existing checks and **all GitHub CI jobs green** (Playwright 1.55.0); list each job's result. Report SHA, screenshots beside the four pictures, numbers, and `https://martinhsu2010-blip.github.io/Martin-Hsu/?ui2=1&fps=1`. Do not stop to ask questions: decide, and write the decision in the PR.
