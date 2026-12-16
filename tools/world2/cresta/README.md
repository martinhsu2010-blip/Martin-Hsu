# Mount Cresta prototype (T-032 L1 S2a-1, D-315)

Claude's verified prototype for the summit area. Codex ports it in S2a-1 (`specs/T-032-L1S2a1-codex-prompt.md`). These are tools only; nothing here is loaded by the game.

| File | What it is |
|---|---|
| `../cresta_proto.mjs` | Full prototype: station solver, band, zone surface, gate survey, accuracy check, maps. Based on Codex's `mountain_horseshoe_h.mjs` (S2a-0h) |
| `run.sh` | Reproduces the verified run: `tools/world2/cresta/run.sh [outdir]` (about 20 s). Writes `full.out` and two PNG maps to `outdir` (default `/tmp/cresta-proto`) |
| `summary.cjs` | Prints failing gates, survey, metrics, certificate and accuracy from `full.out` |
| `turtle.json` | The route (turtle commands `['arc',len,R]` and `['pin',deg,R]`) from I5 to the summit pad |
| `layout.mjs` | Generator for `turtle.json` (see the options line below) |
| `mfield.mjs`, `mfield-ze900.json` | Reach field used by `layout.mjs` (`ZE=900 node mfield.mjs` rebuilds the json) |

Rebuild the route: `node tools/world2/cresta/layout.mjs '{"padZ":985,"padX":-1365,"entryS":{"R0":-639.4,"phase":1,"first":0.4,"eamp":16,"ec":125},"xW":-1400,"margin":20,"g":0.115,"tilt":15}' > turtle.json` (byte-identical to the committed file).

Expected result (2026-12-16): `FAILS: none` (cross slope on modified ground 0.474; exempt original ground up to 0.646, spec s9.2 item 6), feasible, length 2426.6 m, mean 9.85 %, max 12.0 %, certificate 0.47991, peak 256, area 0.318 km2, steps 0, cliff 19.89 %, protected deltas 0, accuracy 0.094 / 0.115 m.
