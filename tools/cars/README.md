# The player's own cars (T-042 stage 1)

`vesper_gt.glb` and `ridgeback_patrol.glb` are written by code: no mesh, texture or measurement of another model goes in.

- `surf.py`: surfaces from implicit functions, tubes, ribbons; `view.py`: studio pictures in Blender.
- `coupe/`, `patrol/`: `shape.py` the body, `car.py` the parts and materials, `patrol/decals.py` the livery.
- `build.py coupe|patrol out.glb`: builds, simplifies to its budget and packs (`pack.mjs`).
- `debrand.mjs porsche|ferrari in.glb out.glb`: takes badges, lettering and plates out of the two kept cars. Input: the files of commit 94b826c.

Setup: `pip install -r requirements.txt`, `npm install` in this folder. Both cars: `python3 -B build.py coupe ../../models/cars/vesper_gt.glb`, `python3 -B build.py patrol ../../models/cars/ridgeback_patrol.glb`.
Conventions: nose +Z, left +X, road y = 0, origin between the axles, nodes `body`, `wheel_fl/fr/rl/rr`. Checks: `node tools/world2/cars_check.mjs`, `python3 tools/world2/cars_check.py`.
