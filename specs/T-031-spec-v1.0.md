# T-031 — Light, grade and street lamps (`?light=1`) — spec v1.0 (for G0, then Martin's approval)

Date 2026-12-15. Design: Claude. Implementer: Codex. Risk HIGH (touches the look of the whole game). Basis: ART-DIRECTION s2-s5, WORLD-PLAN s8, measured facts below (T-028c, T-030, T-026B).

## 1. Facts (measured, headless, `tools/visual_bench/report.json`, 432 frames)
- Over-exposed frames (brightPct > 15 %): 73, almost all at **14:00** (far skyline 12, beach 12, suburb street 12; also 18:30 suburb 9, far skyline 8; close tower base 5, mid street 5, close storefront 4). Beach 14:00 mean luminance 233.8/255.
- Too-dark frames (darkPct > 40 %): 55, all at **23:00** (mid street 12, hill road 12, suburb street 12, aerial 11, intersection 5). Night hill-road mean luminance 15.
- The kit adds only +0.74 pt brightPct: the cause is sky/exposure/grade, not buildings.
- Game today: `SKY_PRESETS` (5 presets: sunset 0.95, noon 1.05, dusk 0.88, ... exposure), keyframe time-of-day blend (`index.html` ~2300-2330), ACES tone mapping, Sky + PMREM, SSAO + bloom (device tiers), per-preset `nightWindows`.
- T-030 prototype: dry road +3 calls/+3.1 MiB; instanced lamps +3 calls/+0.08 MiB; wet night +0.66 MiB; fits +30 calls/+6 MiB lite.
- T-026B graphs: `tools/world_atlas/out/vehicle.json`, `pedestrian.json` give road/sidewalk centrelines for lamp placement.

## 2. Goals and measurable acceptance (judged with the committed `tools/visual_bench`, SwiftShader, on GitHub CI where possible)
1. Day: at most **5 %** of the 432-matrix poses (all flags) with brightPct > 15 %; none with nearWhitePct > 12 %; mean luminance of day frames 70-200.
2. Night: at most **5 %** of night poses with darkPct > 40 %; the hill road and suburb street (no city lights) must show road, lamp pools and silhouettes: mean luminance >= 35 and darkPct <= 40 %.
3. Look: warmer key / cooler fill by time of day, a restrained colour grade per time (7:00, 14:00, 18:30, 23:00 keyframes), no clipping of sky or sand, bloom threshold so only emissives glow.
4. Street lamps (rules from ART-DIRECTION s5 item 3): lamp every 30-40 m on both sides of avenues, 20-25 m on cross streets, at every intersection corner and plaza; instanced emissive heads + additive light-pool decals on road/sidewalk; district colour (CBD cool, Ocean Drive warm, Old Town sodium); real point lights <= 2 near the player. Positions generated from the T-026B graphs, never in a clear-width corridor (>= 3.0 m avenues, 2.4 m cross) or on a parcel/collider; each lamp has an id.
5. Budgets (lite): <= +6 draw calls, <= +1 MiB texture, 0 new full-screen passes; desktop <= +10 calls, <= +3 MiB; install and per-frame cost within T-025 style limits (install increment <= 150 ms lite on CI; frame CPU increment <= 1 ms p95). Colour grade is uniforms in the existing output stage or one cheap LUT/shader tweak, not an extra pass.

## 3. Mechanism (no `index.html` change if possible)
- Flag `?light=1`, off by default; new module `js/light/index.js` loaded from `js/city/index.js` only when the flag is set (pattern of the kit hook) **or** from a new tiny hook that S0 must find without editing `index.html`. S0 (stop rule): identify how a module can override `SKY_PRESETS` values, per-keyframe exposure, fog colours and bloom threshold at runtime and how lamps can be added after the base build. If this needs an `index.html` change, **stop and report**: that requires a separate approval (WE-03 locks list only T022/T023 blocks, D-282 pattern).
- Everything reversible: handle `WORLD.light = {state, counts}`, states `loading/ready/failed/refused`, rollback restores the original preset values.
- Lamps: `InstancedMesh` per lamp style (post + head) with merged geometry, one emissive material, one additive decal mesh per chunk or instanced quad batch, LOD by distance (decals fade beyond 120 m desktop / 80 m lite), count cap by profile.

## 4. Stages (one PR; stop rule at S0 and S2)
S0 hook discovery + baseline numbers (`visual_bench`); S1 day exposure and grade (target 1); S2 night exposure, ambient, fog tint, window glow ratio (target 2; stop if lite budget impossible); S3 lamps + decals + district colours (target 4); S4 tests `tools/test/t031_light_check.py` (mediump parity with `?light=0`, leftovers 0, rollback, budgets, lamp corridor clear-width check, lamp count by profile), re-run `visual_bench` full matrix and attach the exposure table; S5 contact sheets (far, mid, street, beach, hill road at 07:00/14:00/18:30/23:00).
Allowed: new `js/light/*.js`, minimal flag hook in `js/city/index.js`, new `tools/test/t031_light_check.py`, new workflow `.github/workflows/t031-light.yml`. Forbidden: `index.html`, `sw.js`, docs, `specs/`, binaries, other tests. Claude adds PRECACHE/CACHE at release.

## 5. Invariants
Physics, colliders, saves, traffic untouched; `?city=1`, `?city=1&kit=1` and base behave as released when `light` is absent; WE-03 C3/C4 local runs recorded; PHONE_LOW in scope.

## 6. Martin's checks
Phone with `?light=1&fps=1` (add `&city=1&kit=1`), day and night at the same corner as before; >= 45 FPS; judge brightness and lamps.
