# T-024 City v3: building detail, district identity, crosswalks — spec v1.2 (final for registration)

Date 2026-12-14. Designer: Claude. Status: **final for registration**. Antigravity G0 on v1.1: APPROVE WITH CONDITIONS, no further G0 round; its 4 conditions are folded in here (§16). Not registered, not authorized until Martin approves. Risk: **HIGH**. Size: LARGE, **one Codex task, one PR** (Martin: one large task, little Claude review this week).
Base: main `debb901` (T-023 and T-022 released off by default, D-284 / D-276). v1.0 and v1.1 are kept as history; §15 answers the G0 review of v1.0 (REVISE, 7 blocking + 5 medium findings) item by item.

**Main changes from v1.0**
- **Default-on is split out** into T-024B, a small follow-up after Martin's phone check (§13). T-024 ships behind `?city=1`, like T-023.
- **One rendering architecture** (§5): facades stay solid, merged, on layer 0; every near detail stands *outward* of the facade on `DETAIL_LAYER`; depth inside windows and shops is a shader effect. No cut-outs, no hidden facade parts.
- **Procedural only** (§7): no image files, as `AGENTS.md` requires. Texture budgets are now arithmetic (§6.2).
- **Street layer reduced to crosswalks, stop lines and manhole covers on the road surface**, on the game's own intersection set (§8). No sidewalk paving, no lane lines (the base road texture already has them), no tree pits.
- **Budgets re-derived** from T-023's measured numbers plus a per-element triangle allowance, with a measure-first stop rule (§6, §12).
- **Tests scoped** to templates and variants instead of 840 copies; CI split by preset; synthetic Site A parcel for the carve-out mutation (§10).

## 0. Why (Martin's phone test of `?city=1`, 2026-12-14)
Martin: performance「還好還可以接受」, but the buildings are「太粗糙」, glass and building parts sometimes overlap or show gaps, buildings need more individual detail and character, and the city design must improve; roads may change if it helps (「看你的規劃就好」). Free methods only. His three PHONE screenshots show flat painted windows with no depth, hollow-looking shopfronts that show bare boxes, blurry lite signs, and blocks where every infill looks alike.

## 1. Goal
Raise the T-023 city to a clearly better, consistent quality, every block and district readable at a glance, without changing anything a player collides with, drives on or saves. Released behind `?city=1`; default-on is T-024B (§13).

## 2. Roads (Claude's decision, as Martin delegated)
Road layout stays: no road added, moved, widened or re-graded; `ROAD_NET`, road meshes, heights, colliders, traffic routes, AI lanes, minimap, missions, spawns and `vh_save` unchanged. Moving roads touches traffic, physics, saves, the minimap and most frozen WE-03 tests at once (several reviewed tasks, the WE-04 track). The street change in T-024 is flat paint on the road surface (§8). No standing prop (poles, benches, trees, kiosks, cars). A road-layout redesign stays a future task.

## 3. Scope and invariants
- Parcels, districts, type assignment, counts and facing: exactly T-023 v1.4 §2 and §4. T-024 adds a **variant** per parcel (§4.3) and marks **landmarks** (§4.4); the type stays.
- **Unchanged, city on or off, every profile**: base world build; colliders and bodies; `WORLD.roofs`, `WORLD.buildings`; `WORLD.cameraBlockers` (same array, objects, geometry, matrices; only `visible` toggles as in T-023); roads, traffic, pedestrians, missions, minimap, streaming, `vh_save`, suburbs, Site A, WE-02 areas.
- **Envelope**: the visual roof deck (top of the roof slab) is at `r.h` ± 0.05 m; parapets, crowns and roof equipment rise above it as in T-023 (on the 4 billboard parcels nothing rises more than 1.2 m above it). No facade plane lies more than 0.3 m inside the collider footprint. Projections outside the footprint: T-023 v1.4 §13 limits stay as they are (canopies ≤ 3.2 m above 4.4 m, A3 balconies ≤ 1.8 m, B4/B5 front steps ≤ 2.0 m below 1 m, everything else ≤ 1.3 m); new balconies and fins ≤ 1.5 m.
- Hiding the old city: T-023 §5.7 unchanged. Billboards: unchanged.
- Same module, hook, handle and failure paths as T-023 (`installCity`, chained `scene.onBeforeRender`, `WORLD.cityV2` with `parcels`, `updateLod`, `show`, `hideOld`, `stats`; `refused`/`failed`; WebGL2 + highp). **Everything T-024 adds is a child of the T-023 `group`**, so `show(false)` hides it and `rollback()` disposes it.
- `index.html` is **not changed** in T-024 (the `T023-CITY-INSTALL` block stays character for character).

## 4. Buildings
### 4.1 Defects to fix (S1, checked by §10.4)
1. **No coplanar overlap**: no two T-024 surfaces facing the same way lie within 0.03 m of each other over > 0.01 m². Every detail sits ≥ 0.04 m in front of the facade plane.
2. **Closed shells**: walls meet at corners (no gap > 0.01 m), cover y = 0 to the roof deck without a horizontal gap; roof deck and setbacks closed.
3. **No see-through**: interior mapping rooms are clamped inside the parcel (room depth ≤ parcel depth − 0.5 m for the facing wall; back walls opaque); B3 and A4 parking decks get an opaque core wall along the deck's long axis so no ray crosses the parcel; shopfront rooms end in an opaque back wall.
4. **No floating parts**: every detail touches the building or ground (gap ≤ 0.02 m).
5. **Lite signs sharper**: lite sign atlas becomes 2048×1024 (same as desktop), and lite drops the separate emissive atlas (`etex`): lite uses one atlas for colour, with emission from a per-vertex/attribute mask (§6.2 arithmetic).

### 4.2 Detail per building
- **Mid band (always, all profiles; layer 0, the two merged facade meshes)**: improved painted facade: window inset by shader parallax (a fake reveal of 0.15–0.30 m drawn from the view angle: frame shadow, sill, side reveal), painted floor bands, pilasters and cornice lines per type, per-floor and per-bay colour variation (weathering, blinds, curtains, light states) with a per-parcel seed so neighbours differ; better interior mapping for shops (counter, shelves, lit back wall drawn in the shader). Still one quad per wall.
- **Near band (≤ 60 m desktop / ≤ 40 m lite, nearest ≤ 16 / ≤ 8 buildings; `DETAIL_LAYER`; projecting only)**: outward geometry over the mid band: window frames and sills (protruding 0.04–0.12 m), curtain-wall mullions, balcony slabs and railings, cornice and parapet profiles, entrance canopies and doors (door slab ≥ 0.04 m proud), drainpipes, AC units, signs. Nothing is cut into the facade; nothing is drawn behind it. Instanced or merged as in T-023 (no per-building draw call beyond T-023's on-demand non-box details).
- Per-type near elements (each must exist; generators tag element kinds; §10.5 counts them):

| Type | Near elements |
|---|---|
| A1 CBD tower | mullions, spandrel panels, lobby canopy, entrance door, crown lighting, roof plant screen |
| A2 resort hotel | balcony slabs with rails on every bay, porte-cochère, roof pool deck with loungers, vertical name fin |
| A3 Art Deco tower | eyebrow ledges, vertical fins, stepped crown, corner balconies, neon band |
| A4 office over parking | deck edge beams and columns, opaque core, ribbon window frames, entrance canopy, roof sign frame |
| A5 old-town shophouse | shopfront frames, upper balconies with railings, cornice, pilasters, shutters |
| B1 corner shop / diner | shopfront frame, awning, sign, roof sign or AC, side door |
| B2 small office / clinic | entrance canopy, ribbon window frames, vertical fins, roof plant |
| B3 parking garage | deck edge beams and columns, opaque core, ramp, stair tower, P sign |
| B4 pastel walk-up | eyebrow ledges, centre fin with name, porch steps, window frames |
| B5 brick walk-up / loft | fire escape (front), water tank, stone sills and lintels, loft window frames |

- Lite near band uses at most half the segments of desktop (cylinders ≤ 8 sides, railings as one bar plus a painted strip, no per-baluster geometry).

### 4.3 Variants (individual character)
- **Desktop**: each type ≥ 4 variants used. **Lite**: each type ≥ min(4, number of its non-landmark parcels) variants used (A3 and A4 have 6 parcels on lite). A variant changes ≥ 4 of: palette, roof profile, ground-floor use, window grid, ornament set, material (stucco, brick, stone, glass, metal panel), balcony style, sign set.
- **Neighbour rule**: two parcels facing the same street within 40 m must not share (type, variant, palette); identical neighbour pairs ≤ 3 % of all such pairs.
- Infill stays instanced per (type, floor count, variant).
- Shop names: the T-023 list plus, for landmarks only: THE PALMA THEATRE, CORAL MARKET HALL, BAYFRONT ARCADE, OCEAN DRIVE HOTEL. Fictional only, no other text.

### 4.4 Districts and landmarks
- District identity through variants and palettes: **CBD** glass and steel, cool palette, crown lighting; **HOTEL** Miami Art Deco, pastel stucco, neon name fins, porches; **OLD** brick and stone shophouses, arcades, heritage signs; **MID** pastel walk-ups, small offices, garages, diners.
- **Landmarks**: 8 one-off generators (2 per district), on main parcels chosen by this rule: per district, among main parcels that are **not** one of the 4 billboard parcels (`noRoof`), the tallest one and the one nearest the district's parcel centroid (if equal, the next tallest). The rule and the chosen parcels are printed by the test; both profiles must find 8. Landmark geometry is merged into the existing meshes: landmark walls into the layer-0 facade meshes (as quads with their own kind values), landmark details into the near band; a landmark's far silhouette (crown, spire, sign frame) is part of the layer-0 merged facade mesh, so it adds no draw call. Each landmark is recognisable from 300 m (silhouette and night lighting).
- **Skyline**: along each street front, among any 5 consecutive parcels, the tops of parapet/crown/roof equipment above `r.h` must not all be within 1 m of each other (billboard parcels count with their 1.2 m limit). Checked from generator metadata (§10.3).

### 4.5 Night
As T-023, plus landmark crowns and neon fins lit; no fully dark street front in HOTEL or CBD at night (§10.7).

## 5. Rendering architecture (binding)
1. **Layer 0** (main camera, shadows, sea reflection): exactly the two merged facade meshes of T-023 (main incl. landmarks, infill). T-023 §8.6 (`faces === 2`) still holds. They stay solid and opaque except the existing glass shading; no `discard`.
2. **`DETAIL_LAYER`** (main camera only): every near-band mesh, the shared box `InstancedMesh` pair, on-demand non-box details, and the street layer (§8). Not in the sea reflection.
3. **Shadow proxy** (desktop): unchanged.
4. Window depth and shop interiors: shader only (parallax reveal, interior mapping). The see-through rule (§4.1.3) applies to the shader result.

## 6. Budgets
### 6.1 Rendering and time (city on minus off, same pose and preset; T-023 §6.1 poses plus 8 landmark poses and 3 crosswalk poses by documented rules; T-023 §6.2 capture)

| Check | DESKTOP_HIGH | lite (TABLET_MED, PHONE_LOW) |
|---|---|---|
| Street poses, draw calls | ≤ +60 each | ≤ +30 each |
| Street poses, triangles | ≤ +600k each | ≤ +150k each |
| Aerial, draw calls / triangles | ≤ +6 / ≤ 0 | ≤ +4 / ≤ 0 |
| Sea reflection pass (aerial + 2 shore poses) | calls ≤ 0, triangles ≤ +40k | calls ≤ 0, triangles ≤ +30k |
| Install time incl. hiding (median of 3, GitHub CI, D-283) | ≤ 600 ms | ≤ 400 ms |
| T-024 buffers (max over the T-023 walk route) | ≤ 40 MiB | ≤ 16 MiB |
| Single LOD update | max ≤ 25 ms, p95 ≤ 4 ms | same |
| New JS download (`js/city/*`, uncompressed) | ≤ 400 KiB total | same |

Derivation: T-023 saved 58k–349k triangles per lite street pose; the lite near band (≤ 8 buildings × ≤ 12k triangles) plus mid-band shader work stays near today's totals. Aerial gets a small allowance for landmark crowns in the merged mesh and the crosswalk mesh. Install time: twice today's measured CI median per profile, still far below a perceptible stall. Timings judged on GitHub CI only (D-283).

### 6.2 Textures (RGBA8, full mipmaps, `4·w·h·4/3` bytes, as `t023_city_check.py` counts)
- Desktop: sign atlas 2048×1024 (10.67 MiB) + emissive atlas 2048×1024 (10.67 MiB) + noise 64×64 + at most 2 new pattern textures ≤ 1024×1024 (≤ 5.33 MiB each) → **≤ 33 MiB**.
- Lite: sign atlas 2048×1024 (10.67 MiB), no separate emissive atlas, noise, at most 1 new pattern texture ≤ 256×256 (0.33 MiB) → **≤ 11.5 MiB** (budget 12 MiB).
- All textures canvas- or code-generated at install.

### 6.3 Real device (Martin, blocking for T-024B, not for the T-024 release)
Same spot, city off vs on, `?fps=1`: average FPS drop ≤ 10 %, worst 1 s ≥ 45 FPS (same floor as T-023 v1.4 §6.3); and a 5-minute drive Martin finds acceptable. Martin may waive it in his own words (recorded in DECISIONS).

## 7. Assets
Procedural only (canvas textures, shader patterns, generated geometry). No image, model, font or other binary file (`AGENTS.md`). No new network request besides `js/city/*.js`.

## 8. Street layer (flat paint on the road)
- **Intersections**: the game's own traffic-light set from `buildCityDetails`: avenues x ∈ {−240, −120, 0, 110} × every `ROAD_NET.crossZ`, minus x = −120 with |z| < 150 (overpass), minus any within 40 m of a roundabout; further minus the two T-009 pilot intersections (−120, −360) and (0, −360) entirely. The test computes this set from `ROAD_NET` and prints its size.
- At each: zebra crosswalks on the approaches that cross a road (same stripe size and pitch as T-009), a stop line before each crosswalk on the approaching lanes, one manhole cover per intersection. Nothing on sidewalks, nothing off the road surface.
- **Height**: per approach, downward rays from y = 1.0 m (hits with y ≥ 1.0 m ignored, so elevated ring and spur decks never count) at the approach's crosswalk centre and stop-line centre, plus one at the intersection centre (≤ 9 rays per intersection, install only); paint at the hit height + 0.01 m, `polygonOffset` like T-009.
- **Approaches off the road**: an approach whose crosswalk or stop line would extend past the paved road (any of its ray probes, or its far stripe ends, hit no road mesh below 1.0 m; e.g. the outer approaches at z = ±880, where avenues end at `avenueZ` 892) is omitted.
- Test: every street-layer vertex is within 0.03 m above the road surface below it; the test prints and asserts both the intersection count and the approach count from the same rule.
- One merged mesh (or one `InstancedMesh`) per material, ≤ 2 meshes total, child of `group`, on `DETAIL_LAYER`, no collider, not a camera blocker, `castShadow = false`.

## 9. Integration
- No change to `index.html`. `js/city/*.js` only. Site A carve-out unchanged (still `house === '1'`; T-024B changes it).
- CI: `.github/workflows/t023-city.yml` may change only to (a) run `tools/test/t024_city_check.py` instead of `t023_city_check.py`, and point the `paths:` filter and the gate's file check at it; (b) run it as a matrix over the three presets (one job each, `timeout-minutes` ≤ 60 per job); (c) upload the artifacts directory with a per-preset name (`t024-${{ matrix.preset }}`); (d) run the §10.9 mutations only in the `DESKTOP_HIGH` leg (`--mutations`), as T-023 did. BASE build unchanged (strip the `T023-CITY-INSTALL` block).
- `sw.js` and docs: Claude at release (precache any new `js/city/*.js`, CACHE bump).

## 10. Tests (`tools/test/t024_city_check.py`; may import helpers from `t023_city_check.py`, which itself stays unchanged and leaves CI; `--preset` option for the CI matrix)
1. **T-023 §8 carried over** with T-024 numbers: strip and gate off, counts and districts, invariants (colliders, bodies, roofs, buildings, blockers, 2000 rays layer 0 and all layers with ≥ 50 hits, static bodies, `vh_save`), leftovers (0 on at install / after `__phDone` / after 10 s; > 10 000 off; billboards visible; originals unedited), layers (`faces === 2`, details on `DETAIL_LAYER`, proxy), night B5, ground floor, Site A coexistence, precision (a–c; every new hash or cell-key expression added to the facade shader for parallax, weathering or landmark `kind` values must be fp16-exact and is added to the (a) replay, alongside the (b) mediump image diff), failure fallback, syntax and state. Texture count check updated to the §6.2 list.
2. **Budgets**: §6.1 and §6.2, every preset, numbers printed for every pose.
3. **Counts**: type counts unchanged; variants per §4.3; 8 landmarks per §4.4 (none on a `noRoof` parcel); neighbour rule ≤ 3 %; skyline rule from generator metadata.
4. **Defects (§4.1)**, checked **per template**: for every (type, variant) combination used and every landmark, the generator output is built once at a representative size (both profiles), near band on, and checked for coplanar overlaps, corner and vertical gaps, floating parts and the envelope. Plus a **see-through probe**: per street pose, 500 seeded rays aimed at random points inside parcel boxes in view (0.5 m < y < h − 0.5 m), tested **directly against the modeled room boxes** (the shader's clamped room depth per window, from the generator data) and the B3/A4 core geometry, bypassing the layer-0 facade quad: no ray may exit the far side of its parcel box (so the unclamped-room and no-core mutations fail). Plus a **pixel probe** on 3 shopfront poses, rendered at night (`STATE.night = 1`, bloom and grain off) at a near-normal view: the shopfront region must contain no sky colour (daytime Fresnel sky reflection is valid and not tested here).
5. **Near elements**: every element kind of the §4.2 table exists for each type (generator tags).
6. **Layers and reflection**: §5.1–5.2 checked mesh by mesh; reflection pass in the §6.1 budget.
7. **Night**: T-023 §8.7 for B5, plus at night every HOTEL and CBD street pose has ≥ 25 % of facade window cells lit, and each landmark's crown or sign is above the lit threshold.
8. **Street layer**: intersection count and approach count equal the §8 rule; ≤ 2 meshes, children of `group`, on `DETAIL_LAYER`, no collider, not a blocker; height rule of §8; `polygonOffset` set; `show(false)` hides it.
9. **Mutations rejected** (in memory only): all of T-023 §8.12, plus: a coplanar detail; a corner gap; a floating awning; an unclamped room; a parking deck without core; a roof deck below `r.h`; a type below the variant minimum; neighbour duplicates above 3 %; a landmark on a `noRoof` parcel; a missing landmark; a near-band mesh on layer 0; a facade quad using `discard`; a standing street prop; a street-layer collider; a crosswalk off the road surface; a budget exceeded; Site A carve-out removed **with a synthetic parcel injected over the Site A footprint** (no real parcel overlaps it).
10. **Contact sheets for Martin** (artifact, not a gate): reuse the §10.2 and §10.7 captures; one sheet per preset: every type (2 variants), every landmark, 3 crosswalk views, aerial; city off / on; day and night.

## 11. Allowed files (implementer)
`js/city/*.js` (existing and new), new `tools/test/t024_city_check.py`, `.github/workflows/t023-city.yml` only as §9. **Forbidden**: `index.html`, `t023_city_check.py`, other tests and workflows, `sw.js`, docs, `specs/`, binary files, physics, saves, traffic, roads, colliders.

## 12. Delivery (one PR, staged commits, measure first)
Branch `codex/T-024-city-v3`, one PR, one commit per stage:
- **S0** (first commit, before any art): budget spike: one near-band building of each type and one landmark at lite and desktop, measured against §6.1 and §6.2 at the T-023 poses; numbers in the PR. If a budget cannot be met, stop here (Draft PR + report).
- **S1** defects (§4.1) + §10.4 / §10.9 checks for them.
- **S2** mid and near detail (§4.2), variants (§4.3).
- **S3** districts, landmarks, night (§4.4, §4.5).
- **S4** crosswalks (§8).
Stop rule: if a stage fails a rule or budget, stop after the previous stage, Draft PR with report; never loosen a rule.
**PR report**: §6 tables with every pose and preset; §10.3–§10.9 results; contact sheets (§10.10).

## 13. T-024B (default-on, separate small task, not in this PR)
After T-024 is released and Martin's §6.3 phone check passes (or he waives it): gates of `T022-SITE-A-V2` (`house !== '0'`, and not `showcase=0`) and `T023-CITY-INSTALL` (`city !== '0'`); the city's Site A carve-out follows the house gate; migrate `t022_site_a_v2_check.py` (T-022B draft §5.1 logic plus `city=0`), `t022-site-a-v2.yml` / `t023-city.yml` BASE builds (both blocks gated off), `t014b2_site_a_facade_check.py` and the 6 BASE/PR WE-03 parity tests (`we03_a2`, `b`, `c1`, `c2`, `c2b`, `c3`: `?city=0&house=0`, lock maintenance listed in the PR) and any other test that fails only because of the new default. Own spec (short), own G0, own approval. Martin's request to turn the city on by default is kept; it moves one step later so he can phone-test T-024 first.

## 14. Review plan (keep Claude review small)
Claude-review: diff of the integration parts of `js/city/index.js`, invariants and leftovers (CI plus one local `t024_city_check.py` run on PHONE_LOW and DESKTOP_HIGH), `we03_c3` / `we03_c4` locally only if `index.html` changes (it does not in T-024), workflow diff. Generator art code is accepted on CI plus Martin's look check from the contact sheets and his phone, not reviewed line by line.

## 15. Answers to the G0 review of v1.0 (REVISE)
| # | Finding | v1.1 |
|---|---|---|
| 1 | Near band replacing layer-0 facades conflicts with layers / reflection / raycast | One architecture (§5): facades solid on layer 0, near band projects outward on `DETAIL_LAYER`, depth by shader; no cut-outs, no `discard`; mutations added. |
| 2 | Lite texture budget arithmetic; 8 external textures | §6.2 arithmetic: lite one 2048×1024 atlas, no `etex` (11.5 MiB ≤ 12); desktop ≤ 33 MiB; external textures dropped (§7). |
| 3 | Budgets unprototyped and tight | Budgets re-derived (§6.1: lite +150k, aerial small allowance, install 600/400 ms); landmarks merged into existing meshes, street layer ≤ 2 meshes; S0 budget spike with stop rule (§12). |
| 4 | Default-on breaks T-022 test, workflows, WE-03 parity tests | Default-on moved to T-024B (§13) with the migrations listed; T-024 does not touch `index.html`. |
| 5 | Street layer undefined / conflicts with base markings, missing inputs, heights | §8: the game's own intersection set, T-009 intersections excluded entirely; lane lines, sidewalk paving and tree pits dropped; height by raycast onto the road + 0.01 m with a test. |
| 6 | Test feasibility: vacuous Site A mutation, CI time, open decks vs probe, brute force | Per-template defect checks; 500 rays per pose; opaque core for B3/A4; synthetic Site A parcel; CI matrix per preset; contact sheets reuse captures (§10). |
| 7 | S5 bundling | Split to T-024B (§13). |
| 8 | Landmarks on billboard parcels | Excluded by rule (§4.4), mutation added. |
| 9 | Skyline vs envelope | Rule measured above `r.h` from metadata, billboard limit respected, check added (§4.4, §10.3). |
| 10 | Lite variant count with 6 A3/A4 parcels | Lite minimum = min(4, non-landmark parcels) (§4.3); landmark rule must find 8 in both profiles (§10.3). |
| 11 | Binary assets vs `AGENTS.md` | Procedural only (§7). |
| 12 | Street layer under `group`; projection limits; FPS floor; `t023_city_check.py` scope | All in `group` (§3); T-023 §13 limits kept verbatim (§3); FPS floor kept at 45 (§6.3); `t023_city_check.py` unchanged and replaced in CI by `t024_city_check.py` (§10, §11). |

## 16. Conditions of the Antigravity G0 review of v1.1 (APPROVE WITH CONDITIONS)
| Condition | v1.2 |
|---|---|
| 1. Street-layer ray height under elevated decks; per-approach heights; z = ±880 outer approaches off the road | §8: rays from y = 1.0 m ignoring higher hits, per approach (≤ 9 per intersection); approaches past the paved road omitted; test asserts intersection and approach counts (§10.8). |
| 2. CI matrix: paths/gate file, per-preset artifact name (409), which leg runs mutations | §9 (a)–(d). |
| 3. Probes: see-through against modeled rooms and cores; shopfront pixel probe vs valid Fresnel; fp16 coverage of new shader keys | §10.4 and §10.1. |
| 4. Prompt typo §8 → §10 | Fixed in `specs/T-024-codex-prompt.md`. |
