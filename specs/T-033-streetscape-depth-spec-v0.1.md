# T-033 Streetscape depth ("立體感") — spec v0.1 (Claude draft; HIGH for any `index.html`/render change, LOW for pure-data assets; needs Antigravity G0 + Martin approval; runs after T-032 H-W2 and is built **into World 2 lanes L2/L3**, not into the legacy city)

## 1. Why
Martin compared the game with Forza Horizon 6 and a GTA-style clip (2026-12-15): buildings feel like they are "not really in front/behind/left/right of the player". Scale is not the main cause (Ferrari about 1.2 m, storey about 2x car height is plausible). Measured differences, from the four comparison screenshots:
1. Buildings are not **grounded**: walls meet asphalt with no kerb, sidewalk, plinth or contact shadow.
2. Roads are **featureless**: one grey-violet plane, sparse dashes, no edge lines, shoulders, wear or guardrails; no converging leading lines.
3. No **repeated scale references**: lamps, poles, trees, signs, parked and distant cars shrinking along the street.
4. Weak **depth layering and contrast**: near/mid/far not separated; fog and tint are uniform; sun shadows weak.
5. Camera and facade: camera very close to buildings with a wide FOV (`CAMERA_CONFIG` near 7.2 m / far 10.5 m behind, pitch 10-14 deg), facade windows large, regular, without frames or reveals (toy look).

## 2. Scope (ordered by expected effect; each item is its own measurable step)
**S1 Grounding.** Kerb + sidewalk strip + building plinth band (0.3-0.6 m, darker, slightly proud) on every parcel edge facing a road; baked/blob **contact shadow** (soft dark decal 0.5-1.5 m wide at wall bases and under cars). Budget: no new draw calls beyond +2 per parcel batch (instanced/merged); no per-frame cost.
**S2 Road surface.** Lane markings (centre, edge, dashed, crosswalk, stop line), shoulder/kerb line, wear/patch/oil variation via one tiling detail texture + vertex tint; guardrails and barriers on bridges, spirals and freeways. Markings are generated from `ROADS2` lane data (L2) so they stay aligned; texture <= 512 px, shared across all roads.
**S3 Street furniture rhythm.** Lamps (T-031 catalog), trees, signs, hydrants, bins, bollards placed along road edges at **regular spacing** (a deliberate vanishing rhythm), 3 LODs, instanced; density per profile (PHONE_LOW 40 %).
**S4 Depth layering.** Per-time-of-day `FogExp2` density and colour re-tuned so far = bluer/lighter, near = full contrast; sun/shadow contrast raised (shadow strength, ambient lowered); optional **SSAO or analytic AO** on DESKTOP_HIGH/TABLET only; far-silhouette layer (distant hills/skyline cards, from World 2 terrain) so the horizon is never empty.
**S5 Camera and facade.** A/B the camera: FOV, distance, pitch and a speed-dependent FOV kick (+4..8 deg at speed), with Martin choosing from 3 screenshots per pose; facade windows get frame + reveal + sill geometry or normal-mapped trim (`js/kit` already has parts), mullion variety, balconies; replaces the T-0xx "glass/storefront/surface materials" queue item.

## 3. Rules
- Applies to **World 2 first** (`?world=2`, lanes L2/L3-R/L3a-f supply parcels, roads, lamps); legacy city gets S4 and S5 camera only if Martin asks.
- No change to physics, no new colliders (kerbs are visual; sidewalks are flush for drivability unless the L2 spec says otherwise).
- Free assets only (D-290); every texture has a licence line in `ASSETS.md`.
- Per-step acceptance: (a) the same 4 poses x 4 presets as the base, screenshots next to Martin's reference frames; (b) draw calls, triangles, heap <= budget in the lane spec; (c) 30 fps floor on Martin's phone (his review); (d) Martin's yes/no on "does it feel grounded" per step. Steps ship separately so any one can be reverted.
- Order: S1 -> S2 -> S3 -> S4 -> S5. Each is a separate small PR (Codex or Gemini; Gemini suits S3/S5 content data), HIGH if it touches `index.html`, otherwise LOW with the usual CI.

## 4. Decisions (Martin delegated these to Claude, 2026-12-15)
1. Colour: keep the warm sunset key light, but make **distance cooler and lighter** (aerial perspective) and raise near contrast: a hybrid, not a full Forza grade.
2. Camera: keep the current distances; S5 A/B tests 3 variants (current, 10 % lower pitch, +6 deg FOV kick at speed) and Martin picks by screenshot.
3. Phone floor stays 30 fps; S1-S4 are static or instanced, and any step that costs more than 1 ms CPU or +10 % draw calls on PHONE_LOW is cut or made desktop/tablet-only.
