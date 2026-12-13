# T-023 — City buildings v2 (whole city district): spec v1.0

Date 2026-12-13. Designer: Claude. Status: stored for G0 spec review (Antigravity), not registered, not authorized. Risk: **HIGH** (every player's view, draw calls, world generation).
Pipeline (COLLAB v3.9): spec review by Codex or Antigravity → Martin approves and picks the implementer (Codex or Claude Code) → independent review → Claude releases.
Basis: Claude's art-lab prototype, copied read-only to `specs/T-023-reference/` (`city.js`, `assign.js`, `sheet_types_v3.jpg`), measured 2026-12-13 in headless Chrome after the four fixes in §9.

## 1. Goal
Replace the look of all 840 city-district buildings (64 main, 776 infill) with ten building types at the T-022 Site A quality bar, each with its own use and character. The suburbs, the hill and every non-visual system stay as they are. Future residential types (for example the WE-02 R01–R10 ideas) must be addable as new generators without changing the core.

## 2. Scope and what must not change
- In scope: visual meshes of buildings whose footprint is a city-district parcel (`WORLD.roofs` entries created at `index.html` ~6453 for main buildings and ~5117 for infill, i.e. `cityDistrict()` ∈ {OLD, HOTEL, CBD, MID}).
- Unchanged, byte-for-byte in behaviour: colliders, `WORLD.roofs` contents, roads, traffic, pedestrians, missions, saves, minimap, streaming, suburbs, Site A v2 (T-022).
- T-022 interplay: when `house=1` is active, parcels overlapped by Site A v2 are skipped by T-023 (T-022 keeps them).
- Gate: on only with `?city=1` in this task. Without it the game must be identical to the base (strip check, §6). Turning it on by default is a separate one-line task (T-023B) after Martin's phone check.

## 3. Building types
| Code | Name | Use | Required features |
|---|---|---|---|
| A1 | CBD glass office tower | office | double-height lobby, podium, two setbacks, vertical fins, crown light band, antenna, company sign |
| A2 | Beach resort hotel | hotel | balcony + glass rail per bay, entrance canopy (≤ 9 m wide, white with thin accent), roof pool, hotel sign |
| A3 | Art Deco residential tower | residential | pastel walls, eyebrows, corner balconies, stepped crown, neon crown light |
| A4 | Office over parking podium | office/parking | 3 open parking floors, office slab, sun-shade bands, roof sign |
| A5 | Old-town brick shophouse | retail + residential | shopfronts on all street sides (sign + striped awning), brick or stone, iron balconies, cornice, water tank |
| B1 | Corner shop / diner | retail | two street-facing shopfronts, awnings, signs; diners get a roof-post neon sign |
| B2 | Small office / clinic | office/medical | glass lobby + canopy, ribbon windows, metal fins; clinics get a green glowing cross |
| B3 | Parking garage | parking | open decks with parked cars visible, stair tower, blue P sign, roof light poles |
| B4 | Pastel apartment row | residential | Miami Art Deco eyebrows, central pier, stepped parapet, porch; 1/3 have a ground-floor shop |
| B5 | Brick apartment / loft | residential/studio | brick, front fire escape, water tank; every 4th one is a big-window loft with a freight door |

Per building variation (deterministic): wall tint, one of 30 shop names, awning colour, height, roof equipment, curtained windows, which windows are lit at night.

## 4. Assignment (deterministic, same result every load)
- Main buildings: CBD → A1, HOTEL → A2, OLD → A5, MID → A3/A4 alternating by `(round(x/10+z/10)) % 2`.
- Infill: `r = hash(round(x), round(z), 1)` with the prototype hash (`Math.imul` mix, §10). Height ≤ 12 m and r < 0.45 → B1. Otherwise:
  - CBD: r < .12 B3, r < .20 B1, else B2.
  - MID: r < .08 B3, r < .14 B1, r < .34 B2, else B4.
  - OLD: r < .12 B1, else B5.
- Expected counts (pane profile, base parcels): A1 10, A2 12, A3 6, A4 6, A5 30, B1 160, B2 205, B3 42, B4 201, B5 168. Tests accept each count ±3 (parcel lists differ slightly by profile) and district shares ±3 percentage points: CBD office 74 / shop 18 / parking 8; MID residential 64 / office 15 / shop 14 / parking 8; OLD residential 68 / shop 32.
- Facing: each building faces the nearest real road from `ROAD_NET` (N–S avenues, E–W cross streets, and the three ribbon roads as polylines), snapped to 90°.

## 5. Rendering method (required)
1. **Painted facades.** One quad per wall; windows, frames, brick, curtain wall, shopfronts and parking openings are drawn per cell by a `MeshStandardMaterial` extended with `onBeforeCompile`, with interior mapping and night lighting driven by `STATE.night`. Facades receive sun and shadows. Brick fades with `fwidth` (no moiré).
2. **Distance detail.** Facades always draw. Protruding detail (sills, balconies, awnings, fire escapes, roof equipment, signs) draws only near the camera: desktop 230 m (main buildings 340 m), lite profiles 130 m (200 m). Re-packed at most every 0.25 s and only after the camera moved ≥ 8 m.
3. **Instancing.** Infill grouped by (type, floor count, variant 0/1). The ground floor keeps its real height (B1 4.4, B2 4.6, B3 0, B4 4.0, B5 4.2 m); only the part above it is stretched to the exact building height, windows included (instance attribute in the shader for detail, CPU stretch for facades). No visible ground-floor height change between neighbours.
4. **Few materials.** All infill facades merged into one mesh; walls, signs and glow share one material via one atlas (2 new textures, 2048×1024 each, max).
5. **Shadows.** Desktop only: one instanced box per parcel as shadow caster (colour write off); detail meshes do not cast.
6. **Old visuals.** With the gate on, the old visual meshes and instances of city parcels are **not created** (preferred) or released after creation; colliders are still created. No hiding-by-timer in the final code. Zero leftover old visual geometry inside any T-023 parcel, including meshes the game rebuilds later (window lists, streaming).
7. **Profiles.** "lite" = every non-DESKTOP profile. Override for testing: `?citylite=1|0`.
8. **Extensibility.** Types are a registry `{code → generator(kit, w, d, h, seed)}`; adding a type must not touch the instancing, LOD or shader code.

## 6. Budgets (gate on minus gate off, same pose, same profile)
Measured prototype values in brackets.
| Check | Desktop | Lite (phone) |
|---|---|---|
| Aerial pose draw calls | ≤ +5 [−6] | ≤ +5 |
| Street poses draw calls (10 poses, one per type) | ≤ +100 each [max +77] | ≤ +60 each [max +48] |
| Street poses triangles | ≤ +500k each [max +426k] | ≤ 0 each [all −39k…−150k] |
| Aerial triangles | ≤ 0 [−57k] | ≤ 0 |
| Build time of the city system | ≤ 800 ms CI headless [453] | ≤ 300 ms [119] |
| Geometry + instance buffers | ≤ 80 MB [63.1] | ≤ 20 MB [12.2] |
| New textures | 2 × 2048×1024 max | same |
Real device (Martin's phone, PHONE_MED, same spot gate off vs on, `?fps=1`): average FPS drop ≤ 10 %, worst 1 s ≥ 45. If Martin waives the phone check, record the waiver in DECISIONS.

## 7. Allowed files
- `index.html`: gate read, parcel hand-off, skipping old visuals for T-023 parcels, tick hook. Smallest possible diff, one clearly marked `T023` block where practical.
- New `js/city/*.js` (generators, kit, materials, build, LOD). Must be precachable (no runtime fetch outside the repo).
- New `tools/test/t023_city_check.py`.
- Not allowed for the implementer: `sw.js`, docs, workflows (Claude does them at release).

## 8. Tests (`tools/test/t023_city_check.py`, Playwright, `--base` like T-022)
1. Strip check: removing the `T023` block(s) and `js/city/` gives the base `index.html`; gate off renders the same draw calls and triangles as base at 3 poses.
2. Counts and shares per §4 within tolerance; two loads give identical type and facing per parcel.
3. Colliders: hash of all colliders and of `WORLD.roofs` identical gate on vs off.
4. Leftovers: zero old visual vertices inside any T-023 parcel (above 1 m, below 400 m) at load and 10 s later.
5. Budgets per §6 at the 10 street poses + aerial, desktop (spoofed GPU) and lite.
6. Night: at `STATE.night = 1` at least 15 % of facade windows in view are lit; at 0 none glow.
7. Facing: every infill front points within 45° of its nearest road.
8. Ground floor: in each infill group, ground-floor top height differs ≤ 0.05 m between instances.
9. `house=1&city=1`: Site A v2 parcels untouched by T-023.
10. Mutations the test must reject: a type missing, ratio shifted 10 pts, an old mesh left visible, a budget exceeded, a collider changed.
Plus all existing frozen tests (WE-03 C3/C4 locally, T-022) still pass.

## 9. Fixed in the prototype before this spec (must stay fixed)
- Old tower-top plate and other leftover old geometry (cause: the game rebuilds window meshes after load).
- Hotel canopy oversized and pink → ≤ 9 m, white with accent.
- Wrong facing from block-centre guess → nearest real road.
- ±20 % ground-floor height from vertical scaling → fixed ground floor.

## 10. Reference
- Prototype source: `specs/T-023-reference/city.js` (`installCity(V, assignType)`) and `assign.js`. Reference only: it ran in a local art-lab harness that hid old buildings after creation; §5.6 replaces that with not creating them. The hash: `n=(x*73856093)^(z*19349663)^(k*83492791); n=Math.imul(n^(n>>>13),1274126177); r=((n^(n>>>16))>>>0)/2^32`.
- Screenshot: `specs/T-023-reference/sheet_types_v3.jpg` (desktop street views, all ten types).

## 11. Done
All §8 tests pass in CI and locally; independent review ACCEPT; Martin approves the release; released behind `?city=1`.

## 12. Rollback
Revert the T-023 squash commit (gate-off path equals base, so reverting is safe at any time).

## 13. Known limits (accepted)
- Awnings and balconies stick out of colliders by up to 1.5 m (visual only).
- Suburbs and the WE-02 districts are out of scope.
