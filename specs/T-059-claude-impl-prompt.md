# Claude-impl prompt — T-059: the northwest desert: red canyon, blowing sand, a highway town and four gateways

Martin 2026-12-30 chose "desert canyon highway town", approved the pictures with three requirements: **the sand must visibly fly**, **the rock walls' material needs special care**, and **the highway must connect to the outside, with each boundary specially designed**. You are **Claude-impl** (AGENTS.md, Claude implementer). Two stages, **one PR each**, in order, on `claude-impl/T-059-<stage>`, behind `?desert=1` (off by default; `?desert=0` wins once it is on).

The pictures in `specs/T-059-desert/` are the target for layout, colour and mood; `reference-desert.html` is the scene that made them (not runnable in the game; take coordinates and proportions from it). They are concept pictures with crude buildings and cars: the game must be finer. Use no third-party reference photos.

## Where
World metres, x east, z south. Roughly x -1350..420, z -1900..-870, on today's terrain (a flat-topped mesa about 52 m high lies at z -1400..-1200). Neighbours that must stay as they are: the west coast road (resort/west), the north port and its roads (`js/world2/north`, port road z = -1990, open end west (-200, -1920); it already owns the knoll area's planting), Tokyo (region from x = 408) and downtown's north edge (about z = -860: measure it, do not assume). Outside the region the world with and without the flag is identical.

## Stage A — land, rock, roads, gateways, sand
- **Canyon** (`03`): a winding canyon cut through the mesa, floor road 13 m, walls 30-50 m, a natural stone arch over the road, buttes and hoodoos around.
- **Rock** (`04`, the most important surface): no flat-shaded single colours and no per-triangle stripes. Beds of red, orange, rust and cream with wavy, uneven thickness and soft joints, computed per pixel from world height; photo rock detail and normal map from `textures/polyhaven/rock_face` projected from three sides (no stretching on any face); vertical erosion streaks and cracks; ledges and overhangs in the geometry; scree at the foot blending into the sand. It must hold up with the camera 3 m from the wall and read as layers from 800 m. Same material on walls, buttes, boulders, arch and portals.
- **Sand** (`08`, `09`): ground-hugging streaks and grains that drift with one wind direction across the ground and over the road; larger rolling dust clouds in the open; a few dust devils; a tall plume behind the player's car and traffic that grows with speed, and small puffs under running feet; wind sound that rises in the open (synthesised, no files). Visible from the normal driving camera at any time of day on every profile: PHONE_LOW has fewer, larger particles, never none. Sand ripples on the ground. No effect indoors or outside the region.
- **Roads** (`01`): canyon road, the town main street, a mesa-top loop and a flats loop, plus four links out. **No dead end**, every end joined to a real road of the game, grade limit as on the mountain road, markings and English signs. Walls, buttes and large rocks are solid: no driving or walking through, no falling through.
- **Four gateways**, each its own design, the ground, plants and props changing over at least 80 m so no straight edge is seen:
  - South, downtown (`06`): green to dry grass to sand, palms thinning into cactus, the "WELCOME TO DUST CREEK" arch.
  - East, Tokyo (`07`): a rock ridge with a lit tunnel; city on one side, desert on the other.
  - North, port: a white salt flat with fuel tanks, parked trailers and a freight-route sign.
  - West, coast: the "Red Gate", two rock towers over the canyon mouth, red rock meeting the sea.
  Measure the exact end points of the existing roads and report them.

## Stage B — the places
Western main street with diner and saloon fronts, gas station, motel with pool and neon sign (`05`: the neon, windows and pool glow at night), water tower, junkyard (cover for later fights: rows you can walk between, solid), wind turbines that turn, abandoned mine, drive-in cinema, billboards and power lines, saguaro, Joshua trees, scrub, tumbleweeds that roll with the wind. Parked and driving vehicles and a few pedestrians following the existing traffic and NPC patterns (town busier than the open desert). Cars and buildings at the detail level of the rest of the game. A map landmark (`?map2=1`) with travel to the main street.

## Budgets and rules
- PHONE_LOW / PHONE_MED in the canyon and in town: frame time no worse than 1.25 × downtown on the same profile; report draw calls, triangles and frame times per profile, sand on and off. Chunked, built in workers, no frame hitch over 50 ms on a desktop GPU. Pass flags to workers by the worker `name`, never a query string (`sw.js` ignores the query).
- Code in `js/world2/desert/`; follow the world2 patterns (`deckHeightAt`, colliders, chunking, workers). `index.html` is H-W2 locked: only the `T032-WORLD2-INSTALL` block, smallest change; `node tools/test/hw2_lock_check.mjs` must pass. Never edit `sw.js` or docs; list the new files for PRECACHE in the PR.
- Add the desert, its roads and gateways to `tools/world_preview/island.html` with labels and a camera button, regenerating the heightmap. `tools/world2/relief_proto.mjs` does not run today (the comment on the south-bay line swallows its closing brace): fix that one line.

## Done when
`tools/world2/desert_check.{mjs,py}` per stage: flag off identical; every road continuous and driven both ways by script, all four links arrive, no dead end; no walk- or drive-through rock on sampled headings; sand present and moving in the drive view on every profile; budgets reported. Playwright 1.55.0 as CI; wait for all GitHub CI jobs to be green and list each job's result. Each PR includes screenshots matching `02`-`08` from similar camera poses and a short driving video showing the sand. Do not merge, review or release.
