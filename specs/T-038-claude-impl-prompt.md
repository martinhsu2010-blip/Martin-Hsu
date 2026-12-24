# Claude-impl prompt — T-038: the new world is the default; the old map stays at `?world=1` (HIGH: index.html, lock, loading, memory, offline)

What this is for: Martin wants the game to open straight into the new world with all its cities (2026-12-24: "先改預設、舊地圖暫時保留"). This amends D-297: the promotion comes first; the legacy world is removed later, by a separate decision, after traffic, pedestrians, police and missions work in the new world. Expected: Claude-impl 1-2 days, Claude review half a day, Martin one 20-minute phone test.

**Start only after T-032 L3b-2 (#536) is merged and released.** Branch `claude-impl/T-038-default-world` from the latest `origin/main`; one PR. Never merge, review or release; never touch `sw.js`, docs or `specs/`.

## Behaviour
| URL | World |
|---|---|
| no `world` parameter | new world, downtown + old town + bay city + resort all on; `cbd=0`, `bay=0`, `resort=0` switch one off |
| `?world=2` | exactly as today: the cities only with their flags (so the World 2 tests stay as they are) |
| `?world=1` | the old map, identical to `main` |
| `we03*`, `fixture`, `scriptedPose*` | the old map, as today |

- One place decides which world and which cities are on; `index.html` and `js/world2/` read that decision and do not each parse the URL again.
- The other parameters (`fps`, `diag`, `sky`, `town`, `townfx`) keep working with and without `world`.
- Saves: unchanged rules. The new world uses `vh_save_w2`, seeded read-only from `vh_save` on first run; `vh_save` is never written by the new world. Report what a player sees who already has both.
- Start point: the downtown start. The travel menu lists every city with its own name (not "World 2" for all of them), and each entry arrives on solid ground with the city built.
- Loading screen and texts no longer call it "World 2" (zh-TW and en).
- Police chase and missions stay unavailable in the new world; their buttons must not look broken (hide them or keep the banner; say which).
- Old map: one line in the settings or pause panel switches between the two (reloads with the parameter).

## Must be measured (PHONE_MED and PHONE_LOW, default URL against `main` with `?world=2&cbd=1&bay=1&resort=1`)
All cities have never been loaded together.
1. Time until the player can move, main-thread planning, longest slices, hitch while each city appears.
2. Retained heap at the start and after visiting all four cities in turn, three rounds; after leaving each city its memory comes back (<= +0.25 MiB).
3. Draw calls and triangles: worst of at least 8 views per city, within each city's own limits.
4. A tour by the travel menu and one by car across the island: no fall through the ground, no black or NaN frame.
Report the numbers. If the time until the player can move is over 10 s or the retained heap over 90 MiB on PHONE_MED, make the far cities load only when approached and report before/after; do not remove content.

## Tests and locks
- Every existing check and CI job that loads the game without `world` and expects the old map gets `world=1` (tools and, only for that, `.github/workflows/`). Change no limit, baseline or assertion; list every file touched this way.
- The H-W2 lock (`tools/test/hw2_lock*.mjs`) is re-pinned for the listed `index.html` change only; report the diff of `index.html` in full.
- New gate `tools/world2/default_check.py`: the table above, for every row (files fetched, world active, cities present); `?world=1` identical to `main` (the same scene, draw calls and save handling).
- Offline: with the service worker, after one online start of the default URL, a second start without network reaches the game. `sw.js` is not yours: report the files that must be precached.

## Files
`index.html` (only the world decision, the texts, the buttons and the switch line), `js/world2/*`, `tools/**` as above, `.github/workflows/` (the parameter only). Anything else: residual.
Stop rules (only these): `?world=1` changes; an existing `vh_save` could be written or lost; a file outside the list is unavoidable. Everything else you cannot solve is a reported residual, not a question.

Report once: SHA, the behaviour table with results, the measurements, files changed for `world=1`, screenshots of the start and of the travel menu, CI job list with each result (Playwright 1.55.0; wait until all jobs are green), the phone URLs `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1` and `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=1&fps=1`, and what was not verified.
