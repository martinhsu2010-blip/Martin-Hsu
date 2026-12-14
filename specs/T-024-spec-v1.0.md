# T-024 City v3: building detail, district identity, street layer, on by default — spec v1.0 (for G0 review)

Date 2026-12-14. Designer: Claude. Status: **draft for G0 review** (Codex or Antigravity, read-only). Not registered, not authorized until Martin approves. Risk: **HIGH** (changes what every player renders and loads). Size: **LARGE**, delivered as **one Codex task, one PR** (Martin, 2026-12-14: one large task for Codex, as little Claude review as possible this week).
Base: main `debb901` (T-023 released off by default, D-284; T-022 released off by default, D-276).
Supersedes the unregistered drafts `specs/T-022B-spec-v1.0-draft.md` and the T-023B draft (default-on); Martin decided to combine them (own words: 「合併」, and 「一起做預設開啟」).

## 0. Why (Martin's phone test of `?city=1`, 2026-12-14)
Martin's words: performance「還好還可以接受」, but the buildings are「太粗糙」, glass and building parts sometimes overlap or show gaps, buildings need more individual detail and character, and the city design must improve; roads may be redesigned if that helps (「看你的規劃就好」). Free methods and free assets only. When done, the upgraded city is on by default (`?city=0` / `?house=0` turn each part off).

What his three screenshots (PHONE profile, lite) show:
1. Facades read as flat boxes: windows are painted rectangles with no depth, no frames or sills at a distance; the lite atlas is half size, so signs and windows are blurry.
2. Shopfronts look hollow: the interior mapping of the ground floor shows bare boxes, and in one view the space between two buildings shows through the glass row.
3. All B-type infill on a block looks alike (same massing, same colour family, same awning row); no landmark anywhere.

## 1. Goal
Raise the city district (the T-023 parcels) to a clearly better, consistent quality, with every block and every district readable at a glance, and turn it on for everyone, without changing anything a player collides with, drives on or saves.

## 2. Design decision on roads (Claude, as Martin delegated)
**Roads keep their layout.** No road is added, moved, widened or re-graded: `ROAD_NET`, road meshes' drivable surfaces, heights, colliders, traffic routes, AI lanes, minimap, missions, spawn points and `vh_save` stay exactly as they are. Reasons: moving roads touches traffic AI, physics, saves, the minimap and most frozen WE-03 tests at once, which would need several separately reviewed tasks (WE-04 track) and far more Claude review than Martin has this week; and the city's main weakness in the screenshots is the buildings and the street edge, not the road layout.
What changes on the street is **visual and flat** (§5): crosswalks at every city intersection, lane and stop lines, sidewalk paving and curb edges, tree pits, manhole and drain details. **No new standing prop** (pole, bench, tree, kiosk) is added in T-024, because a prop without a collider is driven through and a prop with one changes physics. A road-layout redesign (for example the WE-02/WE-04 links to the new districts) stays a future task.

## 3. Scope and invariants
- **Parcels, districts, assignment, facing**: exactly T-023 v1.4 §2 and §4 (same 704 desktop / 840 lite parcels, same type per parcel, same counts, same facing rule). T-024 adds a **variant** and possibly a **landmark** per parcel (§4.3, §4.4); the type stays.
- **Unchanged, in every profile, city on or off**: the base world build; colliders and physics bodies; `WORLD.roofs`, `WORLD.buildings`; `WORLD.cameraBlockers` (same array, same objects, same geometry and matrices; only `visible` toggles as in T-023); roads, traffic, pedestrians, missions, minimap, streaming, `vh_save`, suburbs, WE-02 areas.
- **Envelope**: nothing of T-024 may be lower than the collider roof where a player can stand (roof height stays `r.h`; visual roof top within `r.h ± 0.05 m`, parapets and roof equipment above it as in T-023), and no visible wall face may sit more than 0.3 m inside the collider footprint (no walking into air that looks like wall, no wall you can see through). Projections outside the footprint: same limits as T-023 §13 (≤ 3.2 m canopies above 4.4 m, ≤ 1.3 m otherwise), plus new balconies and fins ≤ 1.5 m.
- **Billboards**: the 4 rooftop billboards stay, with T-023's roof cut rule on their parcels.
- **Hiding the old city**: T-023 §5.7 unchanged (per triangle / per instance, remnants, originals never edited, 1.9 m / 0.3 m margins, re-scan after `__phDone`). The street layer of §5 hides nothing.
- **Same module and hook**: T-024 extends `js/city/*.js` (`installCity`), keeps the chained `scene.onBeforeRender`, the handle `WORLD.cityV2` (`parcels`, `updateLod`, `show`, `hideOld`, `stats`), the `refused` / `failed` paths and the WebGL2 + highp requirement. Its own new code may be split into more files under `js/city/`.

## 4. Buildings

### 4.1 Fix the visible defects (must be fixed first, measured by §8.4)
1. **No coplanar overlap** (flicker): no two T-024 surfaces facing the same way may lie within 0.03 m of each other over an area > 0.01 m². Every detail sits ≥ 0.04 m in front of the facade plane, or is cut into it (reveal) with its own back face.
2. **Closed shells**: the four wall planes of every building meet at the corners (corner overlap or a corner piece, no gap > 0.01 m); walls cover y = 0 to the roof without a horizontal gap; the roof is closed. Setbacks (A1, A4, A3 crown) are closed the same way.
3. **No see-through glass**: no glass, shopfront or window may show sky, the next street or another building through the parcel. The interior mapping keeps its room inside the parcel box (room depth clamped to the parcel depth − 0.5 m), back walls are opaque; B3 (parking) openings show the deck interior, never the far side.
4. **No floating parts**: every detail touches the building or the ground (gap ≤ 0.02 m), including awnings, signs, fins, balconies and roof equipment.
5. **Lite atlas sharpness**: text and window detail in the lite profile must not be blurrier than a 1024 px atlas per 2 sign rows; allowed: a sign atlas at full size (2048×1024) also on lite if §6 texture budget holds, or one sign texture per district.

### 4.2 Detail per building (near and mid distance)
Two detail bands, each instanced or merged (no per-building draw call):
- **Mid band (always, every profile):** the painted facade of T-023, improved: window frames and sills painted with a fake depth (parallax or shading offset in the shader) so windows read as inset from 30–300 m; floor bands, pilasters and cornices painted per type; colour variation per floor and per bay (weathering, blinds, curtains, lights) so no two neighbouring facades repeat the same pattern.
- **Near band (≤ 60 m desktop, ≤ 40 m lite, nearest N buildings, N ≤ 16 desktop / 8 lite):** real geometry for: window reveals (inset 0.15–0.30 m) with frames and sills; mullions on curtain walls; balcony slabs with railings; cornice and parapet profiles; entrance doors with canopies; drainpipes; AC units on some windows; shop interiors (counter, shelves, lights) as a few boxes behind shopfront glass. Near-band geometry replaces the painted version of the same element (no double drawing: §4.1.1).
Per type, the minimum visible elements in the near band (checked by a test count of distinct element kinds per type, §8.5):

| Type | Near-band elements (each must exist) |
|---|---|
| A1 CBD tower | curtain-wall mullions, spandrel panels, lobby glass with revolving door, podium canopy, crown lighting, roof plant screen |
| A2 resort hotel | balconies with glass rails on every bay, porte-cochère, pool deck with loungers (roof), vertical name fin |
| A3 Art Deco tower | eyebrow ledges, vertical fins, stepped crown, corner balconies, neon band |
| A4 office over parking | parking deck openings with columns and cars inside, ribbon windows, entrance canopy, roof sign frame |
| A5 old-town shophouse | arched or framed shopfronts, upper-floor balconies with railings, cornice, pilasters, shutters |
| B1 corner shop / diner | shopfront with interior, awning, sign, roof sign or AC, side door |
| B2 small office / clinic | entrance canopy, ribbon windows, vertical fins, roof plant |
| B3 parking garage | open decks with columns and visible cars, ramp, stair tower, P sign |
| B4 pastel walk-up | eyebrow ledges, centre fin with name, porch steps, window frames |
| B5 brick walk-up / loft | fire escape (front), water tank, stone sills and lintels, loft windows |

### 4.3 Individual character (variants)
- Each type has **≥ 4 variants**, each changing at least four of: palette, roof profile, ground-floor use, window grid, ornament set, material (stucco, brick, stone, glass, metal panel), balcony style, sign set.
- **Neighbour rule**: two parcels that face the same street within 40 m of each other must not share (type, variant, palette). Measured over all parcels: identical neighbour pairs ≤ 3 %.
- Infill stays instanced by (type, floor count, variant); more variants means more instance groups: the draw-call budget (§6) decides how many; facades stay merged.
- Shop names: the T-023 list plus, for landmarks only: THE PALMA THEATRE, CORAL MARKET HALL, BAYFRONT ARCADE, OCEAN DRIVE HOTEL. Fictional only; no real brand, no other text.

### 4.4 Districts and landmarks (city design)
Each district gets a clear identity, applied through variants, palettes and the street layer, without changing parcels:
- **CBD** (glass and steel): cool palette, curtain walls, podium plazas painted on the sidewalk in front (paving pattern, §5), crown lighting at night.
- **HOTEL** (beachfront strip, x ≈ 165): Miami Art Deco: pastel stucco, neon name fins, porches, palm-shaded paving; strongest night look.
- **OLD** (south, z ≤ −420): brick and stone shophouses, arcades, warm street lights' paving tint, heritage signs.
- **MID** (mixed): pastel walk-ups, small offices, parking garages, corner diners.
**Landmarks**: ≥ 8 unique buildings (one-off generators, not instanced), placed on main parcels by a fixed, documented rule (for example the tallest parcel per district, the parcel nearest each district's centre, the roundabout corner at (−240, 0)): at least 2 CBD, 2 HOTEL, 2 OLD, 2 MID. Each landmark is recognisable from 300 m (silhouette, crown or sign) and lit at night. Landmarks keep the parcel's footprint and roof height rule (§3).
**Skyline**: roof profiles (setbacks, crowns, parapet shapes, roof equipment) differ along every street; no street front of 5 parcels may have 5 flat roofs at the same height ± 1 m.

### 4.5 Night
Lit windows, shop interiors, signs and neon as in T-023, plus: landmark crowns and neon fins, shopfront spill on the sidewalk (painted, §5), and no fully dark street front in HOTEL or CBD at night (test: §8.7).

## 5. Street layer (flat, visual only)
Built once at install, merged or instanced per material, on `DETAIL_LAYER` unless noted, no collider, no raycast target, y offset with `polygonOffset` (like the T-009 crosswalks) so it never flickers with the road:
1. Crosswalks (zebra) on every approach of every city intersection of `ROAD_NET` avenues × cross streets inside the city district, except where a crosswalk already exists (T-009 pilot) or a roundabout is within 32 m; stop lines in front of each.
2. Lane markings on avenues and cross streets inside the city district where the base has none (dashed centre and lane lines), stopping before intersections.
3. Sidewalk: paving pattern per district (CBD large slabs, OLD brick, HOTEL pastel terrazzo, MID concrete), curb edge line, tree pits under existing trees (only where a tree already stands), drains and manholes. Plaza paving in front of CBD landmarks.
4. Painted shop-light spill on the sidewalk at night in front of lit shopfronts.
Not allowed in T-024: new poles, benches, trees, kiosks, parked cars, bus stops or any standing object (§2).

## 6. Budgets (city on minus city off, same pose, same preset; capture rules of T-023 §6.2; poses by the T-023 §6.1 rule plus one pose per landmark and 3 street-layer poses chosen by a documented rule)

| Check | DESKTOP_HIGH | lite (TABLET_MED, PHONE_LOW) |
|---|---|---|
| Street poses, draw calls | ≤ +80 each | ≤ +30 each |
| Street poses, triangles | ≤ +600k each | ≤ +60k each |
| Aerial, draw calls / triangles | ≤ +10 / ≤ 0 | ≤ 0 / ≤ 0 |
| Sea reflection pass (aerial + 2 shore poses) | calls ≤ 0, triangles ≤ +20k | same |
| Install time incl. hiding and street layer (median of 3, GitHub CI, D-283) | ≤ 450 ms | ≤ 300 ms |
| Own buffers (max over the T-023 walk route) | ≤ 40 MiB | ≤ 16 MiB |
| New textures incl. mipmaps | ≤ 40 MiB | ≤ 12 MiB |
| Download size of new files (`js/city/*`, `assets/city/*`) | ≤ 3 MiB total | same files |
| Single LOD update | max ≤ 25 ms, p95 ≤ 4 ms | same |
- Install time and LOD timings are judged on GitHub CI (D-283); every other number binds locally and in CI.
- **Real device (blocking, Martin):** PHONE profile on his phone, same spot city off vs on: average FPS drop ≤ 10 %, worst 1 s ≥ 30 FPS; and a 5-minute drive with no hitch he would call unacceptable. Martin may waive it in his own words, recorded in DECISIONS.

## 7. Assets
- **Preferred: procedural** (canvas textures, shader patterns, generated geometry), as in T-023.
- **Allowed: CC0 textures** from Poly Haven or ambientCG only (free, no attribution required), at most 8 files, each ≤ 1024 px (2048 px desktop only), WebP or JPG, stored under `assets/city/`, each listed in `assets/city/LICENSES.md` with source URL, author, licence (CC0) and download date. No models, no fonts beyond the ones already in the game, no other source, no AI-generated images, no copied GTA/Forza assets.
- No network request at runtime except these files and `js/city/*`; all of them are precached at release (Claude, `sw.js`).

## 8. Tests (`tools/test/t024_city_check.py`, extends `t023_city_check.py`; Playwright, in-memory serving, seeded random, presets DESKTOP_HIGH (spoofed GPU), TABLET_MED, PHONE_LOW)
All of T-023 §8 keeps passing (adapted to the new gate, §9), plus:
1. **Invariants** (T-023 §8.3): colliders, bodies, `WORLD.roofs`, `WORLD.buildings`, camera blockers, 2000 rays (layer 0 and all layers, ≥ 50 hits), static bodies, `vh_save`: city on = city off = BASE.
2. **Leftovers** (T-023 §8.4): 0 old triangles or instances drawn with the city on, at install, after `__phDone`, after 10 s; > 10 000 with it off; billboards visible.
3. **Counts**: T-023 §4 type counts unchanged; variants ≥ 4 per type used; landmarks ≥ 8 with the district split of §4.4; neighbour rule ≤ 3 % (§4.3).
4. **Defects (§4.1)**, measured on the built geometry for every parcel in both profiles (near band forced on for the check): coplanar overlaps = 0; corner gaps and vertical gaps = 0 (> 0.01 m); floating parts = 0 (> 0.02 m); envelope (§3): roof top within ±0.05 m of `r.h`, no visible wall plane > 0.3 m inside the footprint; and a **see-through probe**: from every street pose, 500 seeded rays aimed at points inside each parcel box in view (0.5 m < y < h − 0.5 m) must first hit T-024 geometry of that parcel (or a nearer object), never pass the box. Each check has a mutation in §8.10.
5. **Near-band elements**: per type, every element kind of the §4.2 table exists in the near band (the generator tags element kinds; the test counts them).
6. **Budgets**: §6 table, every preset; the report prints every pose's numbers.
7. **Night**: T-023 §8.7 for B5, plus: at night every HOTEL and CBD street pose has ≥ 25 % of facade window cells lit and every landmark's crown or sign is above the lit threshold.
8. **Street layer**: crosswalk count equals the rule's count (printed); no street-layer mesh has a collider, a camera-blocker entry or a raycast-visible layer-0 face; street layer is flat (max height ≤ 0.12 m above the road or sidewalk surface below it); `polygonOffset` set.
9. **Default-on and off switches** (§9): no query = city and houses on; `?city=0` = city off and equal to BASE for the city part; `?house=0` = Site A original; `?city=0&house=0` = BASE exactly (frames, invariants, rays, initial visibility, no request under `js/city/` or `js/site-a-v2.js`); `?showcase=0` keeps today's meaning; city and Site A together: Site A parcels excluded from the city, T-022's test passes.
10. **Mutations the test must reject** (in memory only): all of T-023 §8.12 (with the new gate), plus: a coplanar detail; a corner gap; a floating awning; a see-through shopfront (room depth not clamped); a roof below `r.h`; a type with 3 variants; neighbour duplicates above 3 %; a landmark missing; a standing street prop; a street-layer collider; a budget exceeded; the `?city=0` switch removed; the house carve-out ignored when houses are on by default.
11. **Screenshots for Martin** (artifact, not a pass/fail gate): one contact sheet per profile with every type (2 variants each), every landmark, 3 street-layer views and the aerial, city off and on side by side, day and night, written to `--artifacts` and uploaded by CI. Martin judges the look from these and from his phone; Claude does not re-take them.
12. **Existing tests**: every CI job passes. With the city and houses on by default, tests that read the original buildings or Site A get `city=0` and/or `house=0` added to the URL they open, and nothing else (T-022B draft §4 method). Accepted WE-03 tests: that query change is lock maintenance, listed in the PR; the WE-03 strip lists already remove the `T023-CITY-INSTALL` and `T022-SITE-A-V2` blocks. Any other failure: STOP and report.

## 9. Integration
1. `index.html`, only inside the two existing blocks:
   - `T022-SITE-A-V2`: gate becomes "load unless `house` is exactly `0`, and never with `showcase=0`".
   - `T023-CITY-INSTALL`: gate becomes "install unless `city` is exactly `0`"; everything else in the block unchanged.
2. `js/city/index.js`: the Site A carve-out follows the Site A gate exactly (`house !== '0'` and `showcase !== '0'`, and Site A v2 actually `ready`); while Site A v2 is `loading`, wait as today (max 10 s); if it failed, carve nothing out.
3. CI: `.github/workflows/t023-city.yml` runs `t024_city_check.py` instead of `t023_city_check.py` (implementer may edit that one workflow line and its path filter; nothing else in workflows). BASE for the test = main with both blocks' gates set to off (city and house), built in memory.
4. `sw.js`, docs: Claude at release (new `js/city/*` and `assets/city/*` into PRECACHE, CACHE bump).

## 10. Allowed files (implementer)
`js/city/*.js` (existing and new), `assets/city/*` (§7), the two gate lines in `index.html` (§9.1), new `tools/test/t024_city_check.py` (may import from `t023_city_check.py`; `t023_city_check.py` itself may be changed only to follow the new gate), the one workflow line of §9.3, and the URL query of existing tests per §8.12. **Forbidden**: any other line of `index.html`, `sw.js`, docs, other workflows, `we03_frozen_sections_check.mjs`, physics, saves, traffic, roads, colliders.

## 11. Delivery (one PR, commits in this order; stop rule)
Branch `codex/T-024-city-v3`, one PR, one commit per stage so a stage can be reverted alone:
- **S1** defects (§4.1) + test checks §8.4 with mutations;
- **S2** near and mid detail (§4.2), variants (§4.3);
- **S3** districts, landmarks, night (§4.4, §4.5);
- **S4** street layer (§5);
- **S5** default-on (§9), test migration (§8.9, §8.12).
If a stage cannot meet its budget or a rule, stop at the end of the previous stage, open the PR as Draft with a report (what was measured, what failed); do not loosen a rule. Claude may then decide with Martin to ship S1–S4 behind `?city=1` and drop S5.

**Report in the PR** (so Claude-review can rely on it and on CI instead of re-measuring everything): the §6 table with every pose's numbers in all three presets; §8.3–§8.10 results; the list of tests that got `city=0`/`house=0` and why; the asset list with licences; contact sheets (§8.11).

## 12. Review plan (to keep Claude review small, Martin's request)
- Claude-review reads the diff of `index.html` and `js/city/index.js` integration points, checks invariants and leftovers itself (CI plus one local run of `t024_city_check.py` on PHONE_LOW and DESKTOP_HIGH), runs `we03_c3` / `we03_c4` locally (D-101), and reads the asset licences. Generator art code (shapes and colours) is accepted on CI plus Martin's look check, not reviewed line by line.
- Martin judges the look from the contact sheets and his phone (§6 device check).

## 13. Done / rollback
Done: CI green, Claude-review ACCEPT, Martin's device check passed or waived, released by Claude (CACHE bump). Rollback: `?city=0` / `?house=0` work for players at once; a one-line revert of either gate plus a CACHE bump restores the old default; no save or data migration.

## 14. Known limits (accepted)
Visual only: no new colliders, so balconies and canopies above head height can be driven under but not stood on. No interiors except shop windows. Road layout, suburbs, WE-02 districts, pedestrians and traffic are out of scope. The old city geometry stays allocated while hidden (as in T-023).
