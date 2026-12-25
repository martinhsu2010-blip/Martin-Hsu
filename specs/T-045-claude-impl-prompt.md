# Claude-impl prompt — T-045: 森林公路, the forest highway in the mid-east hills (HIGH: terrain, roads, collisions, draw calls, memory)

What this is for: the empty land between 東京城 and 金岸城 becomes a driving area (Martin 2026-12-25: 山路兜風區、"我希望能做出這種感覺" with two photos of North American forest highways, "重點是我希望要做出足夠好的針葉樹模型，以及道路要夠寬", "定案，寫規格，道路連結感以及樹木的真實感是重點"). Expected: each stage one Claude-impl session, then Claude review plus CI (about 2 to 3 hours) and a 20-minute phone test.

**The two things that decide acceptance are (A) the roads feel connected and (B) the trees look real.** Where they conflict with anything else below, keep these two.

Two stages, one PR each, branch `claude-impl/T-045-1-forest`, later `claude-impl/T-045-2-places`. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`.

## Reference (approved by Martin): `specs/T-045-ref/`
`plan.jpg` and `plan.json` (network, junctions, reservoir, ridges, landmarks; x east, z south, metres), `view_pine_straight.jpg`, `view_autumn.jpg`, `view_curve.jpg`, `tree_sheet_mock.jpg`, `conifer_reference.js`. Layout, road widths, mood and colour are binding. The pictures are mock-ups: the road grades in them are too steep (see limits), the yellow broadleaf trees are placeholders that are **not** accepted as they are, and the conifers are the **minimum** quality, not the target. The two photos Martin sent are not in the repo (third-party images); their content: (1) a two-lane asphalt road with S-bends between dark spruce and golden aspen under a deep blue sky; (2) a long straight road rising and falling over crests between tall, dense lodgepole pine with bare trunks, under heavy cloud. No snow mountains (Martin: 不用).

## Flag and scope
- `forest=1`, read the way `tokyo` and `west` are read in `js/world2/index.js` when `__VH_WORLD` has no entry. Flag off = byte-for-byte as before; no file of it fetched. Code in `js/world2/forest/`, streamed on approach, released on leaving. Travel-menu entry 森林公路 / Forest Highway; on the minimap.
- Region: `plan.json.region`. Terrain and roads inside city polygons are unchanged and the city wins where the two meet (test it); no new paving inside a city polygon except the joins at `plan.json.cityEnds`.
- It works with every combination of the city flags. A road that today leads into a city keeps the city-side point (`plan.json.cityEnds`) and joins it exactly; with that city off it continues from there to the old town junction as today.

## A. Roads: one connected network
Network = `plan.json.roads`. Every connection that exists today is kept; points are control points of a centripetal Catmull-Rom curve and may move to meet grade, radius or terrain limits (report moves over 15 m). Junction anchors and the ends on city or bridge roads must be exact.

- **Widths:** highway 18 m paved (two lanes each way of 3.5 m, 2 m shoulders, double yellow centre, dashed white lane lines); forest roads 13 m (one lane each way of 4 m, 2.5 m shoulders); gravel verge 3 m outside the paving on both.
- **The highway replaces** today's whole freeway from downtown through I12 to the bridge `I12–I15#159`. It starts as the east arm of the downtown crossroads (360, -160): today `East–I12` stops in grass short of downtown and has a V-shaped kink. From the city street width it widens to 18 m over at least 100 m; at the east end it meets the 34 m bridge with a taper of at least 100 m, lane-drop arrows and hatched shoulders. No step, no kink. (With downtown off, keep today's start.)
- **Downtown east road:** today it stops short of the East Gate junction; join it (`downtown-east`).
- **No dead end anywhere in the area (Martin: 不要有任何道路是死路).** Every road, at both ends, runs into another road. The mountain road `I12–Sol` continues over the summit to the Riverside junction. Every side drive (lookout pull-off, rest stop, boathouse, tower, ranger station) is a through loop with two connections: no turning circle, no parking lot with one entrance. The Riverside town (`plan.json.removedTowns`, all cul-de-sacs) is removed in stage 1; the rest stop takes its place in stage 2. Dead ends elsewhere on the island are not part of this task.
- **Checked plan:** `plan.json` as written has every bend at 19 m radius or more and no paved edge inside a city polygon or the reservoir; the three eye-level pictures were rendered from an earlier, slightly different alignment, so `plan.json` wins on geometry (`plan.jpg` also predates the two downtown joins).
- **The reservoir covers today's `Solar Fields` junction:** it moves to `plan.json.junctions.solarFields` and every road that met there meets the new one. `Riverside–Solar Fields` keeps its overpass over the highway as a real bridge with abutments, parapets and embankments.
- **Every join** (with city streets, with island roads, with itself): no gap, no height step over 5 cm, heading change under 5 degrees across a continuation, continuous lane lines, the same surface and shoulder on both sides. No grass, tree or terrain poking through a road.
- **Every junction:** turning fillets, stop or give-way lines, turn arrows where lanes split, guardrail openings, clear sight for 40 m (no tree or bush in the sight triangle).
- **Transitions into the cities** over at least 60 m: kerbs and street lamps thin out as trees thicken on the forest side; a city entry sign; no line where one world stops.
- **Wayfinding:** direction signs (original design, Chinese with English, never mirrored) 150 m before and at every junction: 東京城, 金岸城, 市中心, I15, 山頂, 水庫; kilometre posts; chevrons on tight bends; delineator posts with reflectors along the edges (they read at night).
- **Limits:** grade highway <= 8 %, forest roads <= 12 %; centreline radius >= 18 m on hairpins, >= 120 m on the highway; a car at 120 km/h on the highway and 80 km/h elsewhere keeps its wheels on the ground; guardrail where the ground falls away more than 3 m within 20 m.
- **Highway character:** the straight part rises and falls gently (vertical amplitude up to 3 m, wavelength 250 m or more, inside the grade limit) so the road is seen running away over crests, as in `view_pine_straight.jpg`.
- Minimap and map screen show the whole network continuous.

## B. Trees: they must look real
Original work only (no downloaded models or textures; procedural or painted in code).

- **Species:** broad spruce (about 23 m), tall narrow spruce (about 29 m), young fir (about 12 m), lodgepole pine (about 27 m, bare trunk for the lower 40 %, dead stubs), and two golden broadleaf (aspen, birch). At least 3 geometry variants per conifer species and 2 per broadleaf; random yaw, scale (0.75 to 1.25), lean (up to 3 degrees) and tint; no two identical trees side by side.
- **Structure:** tapered trunk with bark texture and root flare; branches in irregular whorls, lower ones drooping, upper ones rising; needle sprays as alpha-cut cards with a painted texture; soft volume shading (normals from the crown, not the flat card); ragged outline against the sky. Broadleaf crowns are leaf-card clusters on visible limbs, never balls or polyhedra.
- **Faults that fail review:** flat disc tiers, visible card rectangles, cards seen edge-on as lines, dark slits or see-through where the trunk core should be hidden, foliage thinning to nothing with distance (preserve alpha coverage in the mip levels; use alpha-to-coverage where available), trunks floating or buried on slopes, ruler-straight tree rows, popping within 60 m.
- **Forest, not a row of props:** dense along the road (the sky opening above the road is what the eye reads), irregular edge, depth of at least 40 m of real trees; understory of saplings, bushes, grass tufts, ferns, fallen logs, stumps and boulders; forest floor in at least three blended tones with needle litter; yellow grass on the verges; golden groves along the western highway, conifers elsewhere, mixed in transition.
- **Light and motion:** trees cast shadows on the road near the camera; gentle wind sway near the camera (vertex shader); at night the road edge and the first trunks read in headlights and no frame is black.
- **Three distances:** near (under about 35 m) full model, at most 2,500 triangles; middle (to about 120 m) at most 300; far an impostor or crossed cards, at most 8; dithered change-over. PHONE_LOW may shorten the distances and thin the understory; same species and silhouettes. These numbers may move if the budgets and the screenshots are met.
- **Collision:** the car and the player cannot pass through trunks near the road; a small pooled set of bodies around the player (at most 64).
- **Tree sheet:** before anything else is judged, the PR carries `tree_sheet.png` (every species and variant at 8 m, 30 m and 150 m, with a car for scale) and three driver-eye views matching the reference views. **Martin approves the sheet before stage 1 merges.**

## Terrain and water
Raise the ridges of `plan.json.ridges` over today's heights, blending to nothing at the region edge; the summit stays. Cut and fill roads with natural banks. The reservoir (`plan.json.reservoir`) is real water (the same treatment as the city water: it moves, reflects the sky, splashes, can be swum) with a gravel shore and a dam on its east side that the roads clear.

## Stage 1 and stage 2
- **Stage 1:** everything in A and B, terrain, reservoir water and shore, signs, minimap, travel entry. The Riverside town is removed.
- **Stage 2:** the places, each as finely built as the west city's houses: summit fire-lookout tower with stairs one can climb; a log rest-stop lodge with parking, fuel pumps and a shop front, where the Riverside town stood (`plan.json.landmarks.restStopLodge`); boathouse with jetty and boats; dam details; 3 lookout pull-offs with rails and benches; a ranger station and a few cabins with lit windows at night.

## Limits (worst of at least 12 views inside the region, day and night)
PHONE_MED <= 90 draws, <= 550,000 triangles; PHONE_LOW <= 260,000 triangles; TABLET and DESKTOP as the existing town limits. Retained heap <= +25 MiB on PHONE_MED; leaving returns it (<= +0.25 MiB, three rounds). No startup cost when away. Build slices <= 4 ms median; playable arrival by travel menu <= 6 s on a first visit. At most 4 new textures, each at most 1024 x 1024. Frame time p95 on the same machine not above the west city's worst street view. Report the numbers with all cities and the forest on together.

## Gates (new `tools/world2/forest_check.{mjs,py}`)
Determinism; **network** (graph of the whole island: every exit reaches every other, no dead end, today's connections all present; every join measured for gap, step and heading; grades and radii); **driving** every route both ways at speed, through every junction and both bridges, no fall-through, snag, launch or invisible wall; no tree, rock or post inside paving, verge or sight triangles; **trees** (species, variants, triangles per level, no identical neighbours, alpha coverage at 30 m and 150 m, screenshots); water; night frames not black; flag off identical to `main`; city terrain and roads unchanged; limits above; memory rounds. Paired browser gates wait for the car model (`__VH.STATE.ferrariLOD`) before measuring. Existing checks and CI stay green with unchanged limits (Playwright 1.55.0; wait for all CI jobs; list each result). Add the area to `tools/world_preview/` (island.html: label, camera button, heights) in the same PR.

Stop rules (only these): a file outside `js/world2/`, `tools/` is unavoidable; flag-off behaviour changes; an existing save could be lost. Everything else you cannot solve is a reported residual, not a question.

Report once: SHA, gate results, measurements, the tree sheet and screenshots, what differs from the reference, residuals, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?forest=1&fps=1`.
