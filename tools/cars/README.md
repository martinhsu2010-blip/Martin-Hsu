# The player's own cars (T-042 stage 1)

`vesper_gt.glb` and `ridgeback_patrol.glb` are written by code: no mesh, texture or measurement of another model goes in.

- `surf.py`: surfaces from implicit functions, tubes, ribbons; `view.py`: studio pictures in Blender.
- `coupe/`, `patrol/`: `shape.py` the body, `car.py` the parts and materials, `patrol/decals.py` the livery.
- `build.py coupe|patrol out.glb`: builds, simplifies to its budget and packs (`pack.mjs`).
- `debrand.mjs porsche|ferrari in.glb out.glb`: takes badges, lettering and plates out of the two kept cars. Input: the files of commit 94b826c.

Setup: `pip install -r requirements.txt`, `npm install` in this folder. Both cars: `python3 -B build.py coupe ../../models/cars/vesper_gt.glb`, `python3 -B build.py patrol ../../models/cars/ridgeback_patrol.glb`.
Conventions: nose +Z, left +X, road y = 0, origin between the axles, nodes `body`, `wheel_fl/fr/rl/rr`. Checks: `node tools/world2/cars_check.mjs`, `python3 tools/world2/cars_check.py`.

# The fleet (T-042 stage 2)

`models/cars/fleet.glb`: eleven fictional road cars at three distances, one material, two pictures. Everything comes from the measures in `fleet/models.py`.

- `fleet/shape.py`: one body function driven by those measures; `fleet/paint.py`: colour, paint share, roughness and lamps of any point of it, used to bake the pictures; `fleet/build.py`: meshes, simplification, atlas (`simplify.mjs`, `pack.mjs`).
- Build (about 40 s): `python3 -B fleet/build.py ../../models/cars/fleet.glb`. Checks: `node tools/world2/fleet_check.mjs`, `python3 tools/world2/fleet_check.py`.
- Pictures: `python3 tools/world2/fleet_check.py --only shots --out DIR`, then `python3 fleet/view.py ../../models/cars/fleet.glb shots/fleet.jpg --size 480x270 --cols 4 --sheet DIR`. Needs Playwright 1.55.0.
- Nodes: `<car>` / `near` (`body`, `wheel_fl/fr/rl/rr`), `mid`, `far`, on some `rack`. Colour picture: alpha is the share of body paint (.1 none, 1 all). Mask picture: red white lamps, green red lamps, blue amber lamps, red+green cabin light, red+blue roof sign, alpha roughness. `js/world2/cars/fleet.js` reads it.
