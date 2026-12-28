# Claude-impl prompt — T-057: the southwest mountain: road, autumn forest, cable car, waterfall and a castle you can walk through

Martin 2026-12-28 chose the features and approved the pictures in `specs/T-057-mountain/` ("可以"). You are **Claude-impl** (AGENTS.md, Claude implementer). Three stages, **one PR each**, in order, each on `claude-impl/T-057-<stage>`, each playable and behind `?hill=1` (default off). Never merge, review or release; never touch `sw.js` or docs, except the world preview page (below). Without the flag the game is as main.

The pictures are the target for shapes, layout, colour and mood; the `reference-*.html` files are the scenes that made them (not runnable here; take coordinates and proportions from them). The game must look at least this fine outside; where a phone cannot afford it, keep the shapes and cut effects, and say what you cut with the numbers. All geometry and textures are made in code; no third-party models, images or binary assets. The castle is our own design in the fairy-tale Bavarian manner; do not name it after a real one.

## Stage A — road, forest, ground, waterfall
- **Road** (`02`, `06`): wide two-lane mountain road from the cliff harbour up to a summit loop and down to the winery / uptown side, both ends joined to existing roads: **no dead end**. Start from the control points `up`, `sum`, `down` in the reference; fix grades (at most 10%), hairpin radius and joints as the real terrain needs. Guard rails on drops, piers where it stands free, three lookouts at hairpins. Graded terrain: no road floating or buried.
- **Forest** (`06`; Martin: the colours of his Forza Horizon autumn picture, and denser): orange, rust, gold and olive broadleaf crowns built of leaf cards (not faceted balls), some dark conifers, golden grass tufts, warm low-sun tint on this mountain only, blending into the neighbours without a hard edge. Near trees detailed, far ones simple; instanced.
- **Cliff and waterfall** (`01`): rocky south face; a stream from the summit over the edge into the sea, spray at the foot, a red arch bridge for the road; the water moves and is heard near it (synthesised, no files).

## Stage B — castle outside, cable car, summit
- **Castle** (`03`–`05`) at about (-1397, 1030): crag and retaining walls, round bastion with drive, red brick gatehouse with stepped gable and two round towers, great square tower, white palace with steep slate roofs, corbelled turrets and slender spires, with more stone carving than the pictures. Cars drive through the approach to the gate court. Solid everywhere (cars, people, camera).
- **Cable car** from the cliff harbour to the summit station and lookout: cabins run; the player can board at either station, ride and get off.

## Stage C — inside, all one connected place (no teleport, no loading screen)
Rooms and links as `11`: gate court → grand hall → (double doors) banquet hall and throne room; grand hall → the two curved stairs → upper gallery → window gallery and library; library → spiral stair in the tower → roof terrace → wall walk → side stair back to the window gallery.
- **Style** (`07`–`09`): cream and gilt palace, the two sweeping stairs with blue carpet and gilded rail, gallery, crystal chandeliers, ornamented ceiling, panelled walls and pilasters, polished marble with inlay. Banquet and throne rooms keep the **layout** of `12`, `13` in this same cream-and-gilt style.
- **Windows** (`10`): real glass openings that show the real world outside (and the rooms' windows are where the outside shows them).
- **Walking**: stairs and floors walkable on several levels, walls and large furniture solid, no falling through, no getting stuck; a jump never leaves the building through a wall.
- **Camera indoors**: moves close, never clips a wall, ceiling or stair, turns smoothly through doors. **Prove walking and camera with plain boxes first**, then decorate; put a video in the PR.
- Two chests (terrace, library). Cars and horns do not come inside. No NPCs inside yet.

## Budgets and rules
- Draw only the room the player is in and its neighbours; nothing inside is built until near the castle; built in slices (no frame hitch over 50 ms on a desktop GPU).
- PHONE_LOW / PHONE_MED on the mountain and in the grand hall: frame time no worse than 1.25 × downtown on the same profile; report draw calls, triangles and frame times per profile. PHONE_LOW: fewer trees, no floor reflection, simpler carving, fewer lights — same shapes and layout.
- Code in `js/world2/hill/`; follow the world2 patterns for ground height (`deckHeightAt`), colliders, chunking and workers. `index.html` is H-W2 locked: only the `T032-WORLD2-INSTALL` block, smallest change; `node tools/test/hw2_lock_check.mjs` must pass. List new files for PRECACHE.
- The map (`?map2=1`) shows the road and a castle landmark with travel to the gate court. Add the road, castle, cable car and waterfall to `tools/world_preview/island.html` with labels and a camera button, regenerating the heightmap if heights change.

## Done when
A check per stage (`tools/world2/hill_check.{mjs,py}`): flag off identical; road continuous both ways, driven end to end by script, no dead end, grade limit; every room reached on foot by script and left again; no walk-through walls on sampled headings; camera never outside the room; cable ride both ways; offline with the new files. Existing checks and **all GitHub CI jobs green** (Playwright 1.55.0), each job listed. PR: screenshots beside the pictures, numbers, and `https://martinhsu2010-blip.github.io/Martin-Hsu/?hill=1&fps=1`. Do not stop to ask questions: decide and write the decision in the PR.
