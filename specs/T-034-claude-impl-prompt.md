# Claude-impl prompt — T-034: a better sky for World 2, all day (HIGH: every frame, every view, lighting)

What this is for: Martin (2026-12-23): by day the sky is grey, at sunset the sun is too glaring; improve the sky over the whole day. Expected: Claude-impl about 1 day, Claude review 2-3 h, Martin one 10-minute phone test.

**Role: Claude-impl** (`AGENTS.md` Claude-implementer section; separate conversation; never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`, which is H-W2 locked). One PR on `claude-impl/T-034-sky` from latest `main` (say the SHA). Standing amendments of `specs/T-032-L3a-1-claude-impl-prompt.md` apply (unsolvable item = reported residual, never a question; own thresholds adjustable inside hard limits; equivalent-strict rewrites with a before/after table; new gates first and shown failing on the baseline; Playwright 1.55.0; report once after every GitHub CI job on the final head is green, listing each job).

**May run at the same time as T-032 L3b-1 (river).** Do not edit `js/world2/{water,base,terrain,swim}.js` or `js/world2/cbd/*`; keep the change in `js/world2/index.js` to a few lines (install, update, dispose, file list). If the river merges first, merge `main` and take the pictures again.

## Cause (found by the reviewer)
World 2 still uses the original values of `index.html` (`SKY_PRESETS`, `DAY_KEYS`, Three's `Sky`): far too bright for the tone mapping, so 8-18 h burns out to cream white and the bloom (threshold 0.85) spreads it over the city. Fog colours are saturated orange and red, so distant towers and hills turn brick red at dawn and dusk. The night sky is grey-brown without stars. The older fix `js/light/` (T-031) runs only on the legacy map with `city=1`.

## Reference
`specs/T-034-ref/before-after.jpg` (Martin has seen it: NOW above, NEW below, real game frames, PHONE_MED) and `sky-prototype.js` (throw-away code that made NEW: read its colour table and method, do not ship it). It shows the wanted direction; do better: the clouds are too blurry and pink at 5.8 h and 19 h, the sun disc is weak, and 18-19 h is somewhat too violet.

## Deliver (`js/world2/sky/*`; on by default in World 2; `sky=0` gives exactly today's look, for comparison)
1. **Sky dome** in place of the old `Sky` mesh (hidden, restored on dispose): zenith, middle and horizon colours, a warm glow only around the sun, a clear small sun disc with a soft halo, a moon and stars at night. Values stay within what the tone mapping can show, so nothing burns out. Dithered, no banding.
2. **Colours over 24 h**, smooth at every moment (no jump at midnight or when sun and moon swap):
   - night: deep blue, stars, moon, city still readable; dawn: blue above, peach and rose at the horizon; morning: fresh light blue;
   - noon: clearly blue with white clouds; afternoon: blue, slightly warmer;
   - sunset: gold and orange at the horizon, blue to soft violet above, the sun can be looked at and the road stays visible when driving straight towards it; blue hour: deep blue with a last warm line.
3. **Clouds**: soft but shaped, lit from the sun side, slowly drifting, different amounts through the day. Use a small baked texture (<= 512, made at load or shipped), not many noise calls per pixel.
4. **Everything else follows the sky**: sun and moon direction, colour and strength, hemisphere light, exposure, fog colour equal to the horizon in the viewing direction (no visible edge between land and sky, no red towers), fog a little thinner, reflections from the new sky, water colours through the values it already reads. Shadows keep working and point away from the visible sun. Window, lamp and headlight switching times stay as they are.
5. **The five fixed weathers** (sunset, noon, dusk, night, storm) get matching looks; the storm is dramatic grey-blue with heavy clouds, not flat grey.
6. `applySkyParams` in `index.html` rewrites its own values up to every 0.25 s: apply yours afterwards, before each render, for the main camera and without a flash frame. Reach the objects through the scene and the hooks World 2 already receives.

## Budgets (PHONE_MED; median of 3 interleaved runs against main; also PHONE_LOW)
Draw calls <= main + 1; frame time of a sky-filled view <= 1.1 x main; at most 1 new texture <= 512; heap <= +2 MiB; install <= 50 ms; reflection map renewed no more often than today and no hitch > 20 ms from it; nothing allocated per frame.

## Gates (`tools/world2/sky_check.*`)
Views: city, open land, coast, a street, each looking towards and away from the sun, every hour and every 0.25 h from 5 to 8 and 17 to 21.
- K1 burnt-out pixels (all channels >= 250 of 255) <= 1.5 % of any frame outside the sun disc and halo, and <= 4 % looking into the sun.
- K2 at 10-15 h the upper sky is blue: hue 195-225 degrees, saturation >= 0.25; at night blue, saturation >= 0.3. Show main failing.
- K3 land against sky at the horizon: distant hill and tower colour within a small distance of the sky behind them; no hue between 345 and 15 degrees with saturation > 0.4 on distant towers at any hour.
- K4 readable: a street, a car and a pedestrian keep a minimum mean luminance and contrast at every hour; not darker at night than main.
- K5 smooth: no jump between frames 1 game minute apart above a small limit, midnight and sun/moon swap included.
- K6 0 black, NaN or flickering frames; time jumps, all five weathers, quality change and teleport included.
- K7 `sky=0` and every map other than World 2 render as on main; dispose restores every value.
- Existing World 2, light and CB checks and CI jobs keep passing. A check that pins today's World 2 colours may be rewritten equivalent-strict, with a table.

Pictures in `tools/world2/sky_compare/` (<= 3 MB): before and after for 5.8, 7, 9.5, 13, 16.5, 18.2, 19, 20 and 21.5 h, driving into the sunset, each weather. Look at them yourself and keep improving until each hour looks good on its own.

Files: `js/world2/sky/*`, `js/world2/index.js` (few lines), `tools/world2/sky*`, equivalent-strict rewrites in `tools/world2/*`. Anything else: residual.
Stop rules (only these): `index.html` or a file outside the list is unavoidable; a budget still exceeded after the cheapest options (deliver, say which).
Report once: SHA, colour table, gate numbers, budget table, image paths, CI job list, phone URLs `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1` and the same with `&sky=0`, what was not verified.
