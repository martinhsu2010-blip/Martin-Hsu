# T-023 — prompt for Codex (implementer)

You are the implementer of **T-023 City buildings v2** (registered D-282, HIGH risk). Read `AGENTS.md` (implementer rules) and `COLLAB.md` first.

**Spec (binding):** `specs/T-023-spec-v1.4.md`. Versions v1.0–v1.3 are history only. Do not reopen design choices; if the spec cannot be met, stop and report (Draft PR, no code), as in T-022 (D-275).

**Reference:** `specs/T-023-reference/` — `city.js` is a working art-lab prototype of `installCity` (shaders, ten types, hiding with remnants, LOD, render hook), with `assign.js`, `poses.js`, `measure.js` and `cap.js` for type assignment, test poses and measurement. Port it into `js/city/*.js` and adapt it to the spec. Where the prototype and the spec differ, the spec wins. Art-lab globals (`window.__cityDistrict`, `__t023HideMs`, `V.*`) must not appear in the shipped module; everything arrives through the `installCity({...})` argument listed in spec §7.1.

**Branch:** `codex/T-023-city-v2` from current `main`. One PR.

**Allowed files:**
- `index.html`: only the `T023-CITY-INSTALL` block of spec §7.1, inserted directly after `// === T022-SITE-A-V2 END ===`, character for character as written there.
- New `js/city/*.js` (entry `js/city/index.js` exporting async `installCity`).
- New `tools/test/t023_city_check.py` (Playwright, `--base`, all of spec §8, with the serving and seed rules of §6.2).

**Not allowed:** `sw.js`, docs (`TASKS`, `LOG`, `DECISIONS`, `HANDOFF`, specs), workflows, existing tests, any other line of `index.html`.

**Before opening the PR, run and paste the results:**
- `node --check js/city/*.js`
- `python tools/test/t023_city_check.py --base <main sha>` with DESKTOP_HIGH (spoofed GPU), TABLET_MED and PHONE_LOW: every §8 item, the §6.3 budget table with measured numbers, and the mutation list of §8.12 (each one rejected).
- The 10 WE-03 locks, `we03_frozen_sections_check.mjs`, the `AGENTS.md` required checks and `tools/test/t022_site_a_v2_check.py` (spec §8, last line).
- Screenshots of the ten types in both profiles at the §6.1 poses.

**Most likely pitfalls (from the review rounds):**
1. Districts: main parcels take `cityDistrict` of the nearest block centre, infill parcels take `.district` from `WORLD.cityInfill` (spec §2). `cityDistrict(r.x, r.z)` alone is wrong for ~20% of parcels.
2. Hiding is per triangle / per instance with remnants (spec §5.7), with a 1.9 m margin only for non-instanced triangles around main buildings. A per-mesh bounding-box rule misses the old buildings, because `batchStaticMeshes` merged them city-wide.
3. Camera blockers and colliders must stay byte-identical (spec §6.4): blockers are made invisible, never moved to another layer or edited.
4. `WORLD.cityV2` must hold the handle, never a Promise; re-scan as soon as `window.__phDone` turns true.
5. Always call the previous `scene.onBeforeRender` first. No own `requestAnimationFrame`.

Antigravity's 3 non-blocking implementer notes from the v1.3 review are attached to this prompt by Martin.
