# Claude-impl prompt — T-032 L3a-2: the whole downtown, about 1.2 x 1.2 km (HIGH: draw calls, colliders, memory, streaming)

What this is for: Martin accepted the look of the demo block (L3a-1) but a 120 m block on empty land looks odd. He chose a much larger downtown with a soft edge (reference version 2). This task builds it behind the flag `?world=2&cbd=1`. Expected: Claude-impl about 1-2 days, Claude review about 2 h, Martin one 10-minute phone test.

**Role: Claude-impl** (separate Claude Code conversation; `AGENTS.md` Claude-implementer section; do not read other conversations; never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`). One PR on `claude-impl/T-032-L3a-2-downtown` from latest `main` (say the SHA). Standing amendments from `specs/T-032-L3a-1-claude-impl-prompt.md` apply (unsolvable item = reported residual, never a question; own thresholds adjustable inside hard limits; equivalent-strict rewrites with a before/after table; new gates first and shown failing on the baseline; CI tool versions Playwright 1.55.0; report once after every GitHub CI job on the final head is green, listing each job).

## Reference (Martin approved this version, 2026-12-22)
`specs/T-032-L3a-2-ref/`: `aerial.jpg`, `plan.jpg`, `skyline.jpg` and `layout-mockup.html` (the throw-away script that drew them: rough boxes, not production code; read it for proportions only). Martin looked at a later version with curved ring roads and culs-de-sac and chose **this grid version**; do not build the curved one.

## Layout (make it deterministic data, one seed)
- Area about x -860..360, z -890..320 (flat 2.2 m, no water, no World 2 road inside; the river is south at z about 415).
- Street grid with pitch **120 m aligned to the existing demo block** (x -120..0, z -40..80 stays one block, with its lane at z 20, unchanged in content).
- Core centre about (-180,-220). Rings by distance with an irregular (noise-wobbled) outline: core (< 170 m: towers 60-230 m), mid-rise (< 330 m: 20-70 m), low-rise (< 480 m: 9-23 m), garden houses (< 640 m: 1-2 storeys), sparse houses, trees and farm plots beyond (to about 760 m) so the city **fades into the countryside with no hard edge**.
- One diagonal avenue from the south-west through the centre to the north-east; a roundabout with a monument where it crosses the core; parks spread over the rings; one civic plaza with a domed city hall; a riverside promenade with trees; three or four country roads leading out. The eastern one points at the highway network but is **not** connected to `roads.js` in this task.

## Deliver (priority order, separate commits; an unfinished lower item is a residual, not a stop)
1. Layout data and streets (all blocks, diagonal, roundabout, pavements, markings) and building footprints with no overlap with streets or each other.
2. **Streaming by block** with a far level: the whole skyline is visible from anywhere in the city (and from the river) as cheap silhouettes with window colour; full detail (the L3a-1 renderer, kit bays, shops, street furniture) only near the camera. No popping worse than L3a-1.
3. Collision (streamed `cityBlock` bodies, body cap) for walking and driving everywhere; camera does not clip into buildings.
4. Core and mid-rise blocks at L3a-1 quality with at least 6 landmark towers of different shapes; low-rise, gardens and houses may be simpler but not flat boxes (roofs, doors, windows).
5. Countryside fade, parks, promenade, plaza, country roads.
6. Minimap layer, `tools/world_preview/` (layer, label, camera button), comparison PNGs (aerial from 250 m, river skyline, core street, suburb street, night) under `tools/world2/cbd_compare/` (folder stays <= 3 MB).

## Budgets (PHONE_MED, worst of at least 12 views including an aerial one; report all)
Added draw calls <= 60; added triangles <= 350 k (PHONE_LOW <= 180 k, no near detail); at most 2 atlases <= 1024 (PHONE_LOW 512); added retained heap <= 20 MiB, after leaving <= +0.25 MiB; build slices <= 4 ms; no frame hitch > 100 ms; headless frame time of the worst view <= 1.5 x the worst view of the L3a-1 demo block measured in the same run. If a budget cannot be met: shrink the near radius, then decoration, then the sparse outer ring; report which.

## Gates (extend `cbd_check.*`; every existing gate keeps passing)
CB1-CB8 of L3a-1 applied to the whole city (finite unit normals on every mesh and level; 0 black/NaN frames through the real composer on a 120 s drive across the city plus 64 views; layout overlaps; determinism; flag off = main byte-for-byte in requests, heap and calls; walk/drive collision samples in core, mid, low-rise and suburb; disposal). New CB9: drive from the south-west to the north-east edge at 25 m/s: every building within 150 m is in full detail before arrival and nothing disappears.

Files you may touch: `js/world2/cbd/*`, `js/world2/index.js` (flag, loader, minimap only), `tools/world2/cbd_*`, `tools/world2/cbd_compare/*`, `tools/world_preview/*`. Anything else: report as residual.

## Stop rules (only these)
Changing an existing test or threshold other than equivalent-strict rewrites with a table; a file outside the list; a budget still exceeded after the cheapest options (report numbers, deliver, say which).
Report once: SHA, block/building counts by ring, CB1-CB9 numbers, budget table, comparison image paths, CI job list, phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&fps=1&cbd=1`, what was not verified (phone).
