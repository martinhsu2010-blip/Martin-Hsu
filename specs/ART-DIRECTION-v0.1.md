# VICE HORIZON VI — Art direction v0.1 (target: GTA / Forza direction, within phone limits)

Date 2026-12-14. Designer: Claude. Plan only, nothing authorized. Martin: "目標朝 GTA、Forza 級別前進，不用那麼好，不會的上網找方法。"

## 1. What the game already has (index.html, checked)
ACES tone mapping, Physical Sky + PMREM environment, PCFSoft shadows, FogExp2, SSAO + UnrealBloom composer (per device kernel), `MeshPhysicalMaterial` clearcoat car paint, device-tier quality config. So the gap is **content and surfaces, not the renderer switch**: flat-colour building walls, flat road asphalt, no wet look, no grading, prop and vegetation simplicity.

## 2. Biggest visible gains, in order (each = one Codex package, own spec)
| # | Package | What the player sees | Cost on phone |
|---|---|---|---|
| 1 | **T-025 Blender kit** (approved, running) | real window depth, frames, storefronts, crowns | within T-025 budgets |
| 2 | **Road & ground surface** (with the camera package): asphalt albedo + roughness + normal-ish detail, lane wear, patches, tyre-track shine, kerbs with height, sidewalk tile, puddle masks; water-edge and sand detail | roads stop looking like paint; the "3D feel" Martin missed | procedural textures, no extra passes |
| 3 | **Light and grade**: AgX or tuned ACES, per-time-of-day colour grade (cheap LUT in the output pass or a few uniforms), warmer key / cooler fill, stronger sun-edge bloom threshold, sunset god-ray-like fog tint, night: emissive signs and street lamps with light-pool decals instead of many real lights | the "cinematic" look in screenshots | near free |
| 4 | **Wet / night reflections**: roughness-driven wet asphalt + neon reflected from the PMREM and a cheap planar or fake reflection strip (no full SSR on phone); wet only at night/rain preset | Forza night look | low, desktop/tablet first |
| 5 | **Vehicle look**: clearcoat + flakes, proper tyres, headlights/tail light bloom, brake glow, speed-based motion streaks/FOV, camera shake | Forza feel | low |
| 6 | **Props and vegetation**: palms with leaf cards and wind, hedges, street furniture (lamps, hydrants, signs, wires), more decal clutter (cracks, stains) | density and lived-in feel | instancing |
| 7 | **Characters and traffic variety** (MPFB path, D-273) | people | later |

## 3. Method (researched)
- Keep WebGL, no WebGPU switch (phone support, `index.html` stability). Chain order: scene -> SSAO -> bloom -> grade -> OutputPass last (tone mapping once) ([post-processing guide](https://www.mysimulator.uk/content/tutorials/post-processing-threejs.html), [three.js forum](https://discourse.threejs.org/t/post-processing-recommendation-for-pbr/33855)).
- Environment light (`scene.environment`, already used) is nearly free; full-screen passes are the phone cost, so quality tiers keep SSAO/bloom off or half-res on lite ([mobile guide](https://braisedegg.com/articles/threejs-webgl-performance-optimization-guide), [official city example PR on AO/bloom cost](https://github.com/mrdoob/three.js/pull/33906)).
- Wet roads in browser racers skip true SSR: they use roughness maps along wheel tracks plus a neon/sky PMREM and, at most, a planar reflection ([Midnight Run](https://github.com/scratchhax/pewpew/pull/19), [Threejs-Punk wet-ground notes](https://andersonmancini.dev/blog/endurance-racing)).
- Car paint: `MeshPhysicalMaterial` clearcoat + the same PMREM keeps car and road reflections consistent.
- Free assets only; procedural or own Blender output (D-286), no unlicensed packs.

## 4. Sequencing with Martin's weekly limit
- Now (no Claude needed): T-025 (Codex). Next Codex-only research tasks that need no spec: a **visual benchmark pack** (fixed poses day/dusk/night, phone/tablet/desktop, same pose each build) so every art package is judged by the same sheets.
- Wed onward: Claude writes specs in this order: road/ground + camera (package 2 and the camera ask), light and grade (3), wet/night (4), vehicles (5), props (6), then world layout T-027. Each spec goes to G0, Martin approves, Codex builds as one large PR.
- Rule for every package: budgets measured on GitHub CI, phone `?fps=1` by Martin, contact sheets with close-range views.

## 5. Martin's phone review of T-025 kit (2026-12-15, PHONE_MED, 73-86 FPS, night and day)
Findings, each becomes a requirement of the next packages:
1. **Glass looks bad**: dark flat panes at night and day, no reflection, no depth cue, no interior. Next package "Glass and storefront" (before or with light/grade): reflective/fresnel glass using the existing PMREM sky, per-pane tint variation, frame + mullion depth, dark interior with simple room cards (shelves, ceiling light strips, a few lit rooms at night), storefront signs.
2. **Materials all read the same, no layering**: the kit is flat vertex colour. Next package "Surface materials": per-material roughness/metalness (stone, brick, painted plaster, concrete, metal, glass), tileable procedural detail textures (small, shared, mipmapped), edge/AO darkening in vertex colour baked by Blender, facade depth bands (plinth, base course, cornice, grime gradient near ground), distinct palettes per district. Keep textures small (<= 512 px, none on lite unless budget allows; phones run 73-86 FPS so there is headroom, to be re-measured).
3. **Night is too dark**: add **street lighting** as a design rule: lamp posts every 30-40 m on both sides of avenues, 20-25 m on cross streets, at every intersection corner and plaza; rendered as instanced emissive heads + light-pool decals on road/sidewalk (not real lights), warm sodium or cool LED by district; shop-window and sign glow; keep real dynamic lights to a handful near the player.
