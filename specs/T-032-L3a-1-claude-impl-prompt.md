# Claude-impl prompt — T-032 L3a-1: downtown (CBD) demo block, finer than the old city (HIGH: draw calls, colliders, memory)

What this is for: L3a is the downtown of World 2. World 2 has no city there yet (flat empty land). Before building the whole CBD, build **one demo block** that looks clearly **better than the old city**, and prove it runs on Martin's PHONE_MED. Martin decides on phone screenshots whether the look is good enough; only then is the rest of the CBD built. Expected: Claude-impl about one day, Claude review about 1-2 h, Martin one 10-minute phone test.

**Role: Claude-impl** (separate Claude Code conversation; `AGENTS.md` Claude-implementer section; do not read other conversations; never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`). One PR on `claude-impl/T-032-L3a-1-cbd-block` from latest `main` (say the SHA). Standing amendments from `specs/T-032-L3-1-claude-impl-prompt.md` apply (blanket envelope: an unsolvable item is a reported residual, never a question; own thresholds adjustable inside hard limits; equivalent-strict rewrites with a before/after table; new gates first and shown failing on the baseline; CI tool versions Playwright 1.55.0; report once after every GitHub CI job on the final head is green, listing each job).

## Decision (Martin 2026-12-22, replaces R9 / L3-R for the CBD)
No extension of the legacy `js/city` renderer. A new streamed renderer (same pipeline idea as `js/world2/town.js`: instanced archetypes, lazy import, streamed `cityBlock` colliders, disposal) that **reuses the facade parts of the old kit** (`assets/kit/kit-near.glb`, `manifest.json`: 6 window-bay styles with wall/frame/glass/sill, 4 shopfronts with shade and cap, 3 balconies, 7 crowns, roofs; read `js/kit/index.js` for how they are assembled; Draco decoder is in `libs/`). Do not modify `js/kit`, `js/city` or the asset files.

## Facts (Claude measured, main vh-2026-12-21-10)
- Design layout: `tools/world_preview/world.js` (CBD district: x -180..55, z -420..300; avenues x -600,-420,-240,-120,0,110; cross streets every 120 m from z -880; CBD heights offices 60-210 m, residential 40-130 m, hotels 40-100 m, mixed 12-28 m; City Hall roundabout at (-60,-100)).
- **Demo block: x -120..0, z -40..80** (between avenues -120 and 0, with the mid-block lane at z 20). Terrain is flat (2.20 m everywhere, slope 0), dry. About 156 m west of the World 2 spawn (96,24).
- No World 2 road is within 336 m of the CBD: the block builds its own streets. Linking the CBD to the road network is a later task (report nothing about it except as a note).

## Deliver
1. **Flag only.** The block loads **only** with `?world=2&cbd=1` (player spawns on the block's pavement facing it). Without the flag nothing is imported or fetched and every existing gate and heap/pose number is unchanged.
2. **12-16 buildings** of mixed type in the block: at least 3 glass curtain-wall towers (60-160 m, setbacks / podium), masonry offices and apartments (kit bays, balconies, crowns), ground-floor shopfronts with awnings and signs, one landmark corner building.
3. **Finer than the old city** — every item is required, each shown in screenshots: (a) recessed windows with frames and sills as real geometry near the camera; (b) entrances with canopies and steps, cornices/string courses, parapets; (c) roofs with plant, tanks, antennae, helipad on one tower; (d) curtain walls with mullion grid and floor spandrels and a sky-tinted glass that changes with view angle (cheap: vertex/gradient or small env map, no real reflections); (e) night windows lit with per-window variation, lit shopfronts and signs (World 2 defaults to dusk 17.6 h); (f) street level: kerbed sidewalks, lane markings, crosswalks, street trees, lamp posts, benches, bins, bollards; (g) at least 5 distinct facade colour families, no two neighbours identical.
4. **Distance LOD:** full kit geometry only within a near radius (start 90 m, hysteresis), simplified shells with the same silhouette and window atlas beyond; no visible popping worse than the old city's.
5. **Collision:** streamed static box colliders (body cap like towns), walk and drive without passing through or snagging; camera does not clip inside towers.
6. **Comparison page for Martin:** side-by-side PNGs (old city with `?city=1&kit=1&light=1`, the new block) at street level, rooftop/skyline and night, PHONE_MED-like, committed under `tools/world2/cbd_compare/` (<= 1.5 MB total) and linked in the report.
7. Block added to `tools/world_preview/` (layer, label, camera button) and the baked minimap when the flag is on.

## Budgets (PHONE_MED, block fully resident, worst of 8 views from the block; report every number)
Added draw calls <= 40; added triangles <= 220 k (PHONE_LOW: <= 90 k, near LOD off); textures: at most 2 new atlases <= 1024 x 1024 (PHONE_LOW 512); added retained heap <= 8 MiB and away (after disposal) <= +0.25 MiB; build slices <= 4 ms, no frame hitch > 100 ms at first show; headless frame time of the worst view <= 1.3 x the same view of the worst existing town. If a budget cannot be met, reduce the near radius first, then decoration; report which.

## Gates (new `cbd_check.mjs/.py`; every existing gate keeps passing unchanged)
CB1 finite attributes and unit normals on every vertex of every archetype and LOD (a zero normal caused the town black frames, D-361); CB2 black/NaN frames through the game's **real** EffectComposer (bloom), as in `town_black_check`: 0 over a 60 s walk/drive loop and 64 views; CB3 layout: no footprint overlap, nothing on streets or sidewalks' carriageway, each building >= 1.5 m from its neighbours, required counts by type; CB4 determinism; CB5 budgets above; CB6 flag off: no new request, no new module, heap and calls identical to main; CB7 walk-in and drive-in collision; CB8 disposal and return (3 cycles, no leak).

Files you may touch: new `js/world2/cbd/*.js`, `js/world2/index.js` (flag + loader + minimap only), `tools/world2/cbd_*`, `tools/world2/cbd_compare/*`, `tools/world_preview/*`. Anything else: report as residual.

## Stop rules (only these)
Changing an existing test or threshold other than equivalent-strict rewrites with a table; a file outside the list; a budget still exceeded after the cheapest options (report numbers, deliver, say which).
Report once: SHA, building table, CB1-CB8 numbers, budget table, comparison image paths, CI job list, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1`, what was not verified (phone).
