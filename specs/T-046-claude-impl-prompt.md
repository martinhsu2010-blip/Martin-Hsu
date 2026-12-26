# Claude-impl prompt — T-046: 北岸, the north coast (HIGH: terrain, sea, roads, collisions, draw calls, memory)

What this is for: the empty north coast becomes a working waterfront with a container port in the middle (Martin 2026-12-26: asked "你有辦法做出足夠精細好看的港口嗎", approved the port sample "可以", approved the four-area plan "可以，寫北岸規格，那些後面的小鎮都刪掉"; "不過你不用做什麼貨車跟車輛那是做車子的任務負責的"). Expected: two stages, each one Claude-impl session, then Claude review plus CI (about 2 to 3 hours) and a 20-minute phone test.

**What decides acceptance: (A) it looks as fine as the approved sample, seen from the car and on foot, and (B) no road is a dead end.**

Start only after T-045 stage 1 (#565) is merged (both change `js/world2/index.js`). Branches `claude-impl/T-046-1-port`, later `claude-impl/T-046-2-coast`. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`.

## Reference: `specs/T-046-ref/`
`plan.jpg` and `plan.json` (areas, roads; metres), `view1`–`view6` (approved port sample, day and night), `port_reference.js` (the three.js scene that drew them: the **minimum** quality for shapes, textures and detail; rewrite it for the game, do not import it). The plan drawing is schematic; `plan.json` gives positions. The tractors, trailers and any road vehicle in the sample are **not** part of this task: add none. Ships, the tug and boats are scenery and are part of it; so are cranes (quay and yard gantries). Company names and logos stay invented (as in the sample); no real brand.

## Flag and scope
- `north=1`, read the way `west` and `forest` are read in `js/world2/index.js` when `__VH_WORLD` has no entry. Flag off = byte-for-byte as before; no file of it fetched. Code in `js/world2/north/`, streamed on approach, released on leaving. Travel-menu entry 北岸港口 / North Port; on the minimap and map screen.
- It works with every combination of the other flags. The eastern city (`tokyo`) is unchanged; nothing of this task stands or paves inside it.
- **Small towns removed (flag on):** `plan.json.removedTowns` (streets, buildings, props, colliders, minimap, travel entries). The island roads that met there stay and stay connected: where the two Knoll lanes meet, the new `knoll-west` road joins them to the west coast road, as a proper three-way junction with fillets.
- Today's coast road C0–C4 stays; the new roads branch from it.

## Roads
Network = today's island roads plus `plan.json.roads` (control points of a centripetal Catmull-Rom curve; ends must lie exactly on the road they join; other points may move to meet limits, report moves over 15 m).
- **No dead end (Martin: 不要有任何道路是死路).** Every new road runs into a road at both ends; every road touched by removing a town still leads somewhere. No turning circle, no lot with one entrance. Breakwaters, piers and jetties are for walking only: bollards or a step stop cars, and they carry no road marking.
- Widths are paved widths; gravel or concrete edge outside. Grade <= 8 % (the current ground is steeper at the port and shipyard ends: cut, fill and ramp with natural banks or retaining walls); centreline radius >= 18 m.
- Every join: no gap, no height step over 5 cm, continuous lines; every junction with give-way or stop lines and clear sight for 40 m. Direction signs (Chinese with English, never mirrored) before every junction off the coast road: 貨櫃港, 倉庫區, 漁港, 造船廠, 東京城.

## Land and sea
Level the port to `plan.json.port.level` and reclaim out to the quay face; behind it blend into today's ground. The two hills stay green (trees, rocks; nothing built on them). The sea stays the game's water right up to the quay, breakwaters and dry dock (moving, reflecting, splashing, swimmable); no water showing inside pavement or the dry dock, no seabed gap at the quay wall. A car or player that goes off the quay behaves as at any other shore today, and can get out or be recovered (ladders on the quay).

## Stage 1: the port (area 1)
Terrain and reclamation, roads `stage: 1`, town removal, signs, minimap, travel entry, and the whole port as finely built as the sample: quay wall with fenders, bollards, ladders, rails and lane markings; four ship-to-shore gantry cranes (lattice, stays, stairs, cabins, trolleys, one boom raised); rubber-tyred yard gantries; corrugated containers with painted liveries, numbers and rust in irregular stacks with drivable lanes; the container ship (hull with waterline and name, superstructure, lashing bridges, lifeboat, mooring lines) and the tug; lamp masts; fences and gatehouse; night lighting (lamps, lit windows, pools of light on the ground, red crane lights, no black frame).

## Stage 2: areas 2, 3 and 4, same level of detail
- **倉庫・油槽區:** corrugated warehouses with loading doors (some open), canopies, roof vents, signs; oil and grain tanks with stairs and pipe runs; yards with pallets, drums, fences.
- **漁港・魚市場:** two breakwaters of real rock, timber quay and jetties, at least 10 moored fishing boats of 3 types, open fish market hall with stalls and crates, net racks, ice house, lighthouse with a turning beam at night, at least 14 village houses of at least 5 designs (no two neighbours alike), lit windows at night.
- **造船廠:** dry dock with gate, stepped walls and keel blocks, a ship under repair with scaffolding and primer patches, travelling yellow gantry, workshops, plate stacks, a slipway with a hull section, welding flashes at night.

## Limits (worst of at least 12 views in the area, day and night)
PHONE_MED <= 90 draws, <= 550,000 triangles; PHONE_LOW <= 260,000 triangles; TABLET and DESKTOP as the existing town limits. The 90 draws count the scene without the player's car (Martin 2026-12-26: "可以，只算場景", decided for T-045 and applied here); report the full frame, the car and the scene separately, and fail on the scene. The sample draws 1.1–1.3 million: use near/far models, instancing for containers and lamps, merged static geometry per block, and culling; keep silhouettes and the near view. Retained heap <= +25 MiB on PHONE_MED; leaving returns it (<= +0.25 MiB, three rounds). No startup cost when away. Build slices <= 4 ms median; playable arrival by travel menu <= 6 s on a first visit. At most 5 new textures, each at most 1024 x 1024 on phones (desktop may use 2048 for the container atlas); painted in code, no downloaded models or images. Frame time p95 on the same machine not above the west city's worst street view. Report the numbers with all cities, the forest and the north coast on together.

## Gates (new `tools/world2/north_check.{mjs,py}`)
Determinism; **network** (graph of the whole island with the flag on, with `tokyo` on and off: every exit reaches every other, no dead end; joins measured for gap, step and heading; grades and radii); **driving** every new road both ways and through every junction, no fall-through, snag, launch or invisible wall; walking the breakwaters, quay and dry-dock edge; nothing solid on a road or in a sight triangle; no container or building floating, buried or intersecting; water checks; night frames not black; flag off identical to `main`; limits above; memory rounds. Paired browser gates wait for the car model (`__VH.STATE.ferrariLOD`) before measuring. Existing checks and CI stay green with unchanged limits (Playwright 1.55.0; wait for all CI jobs; list each result). Add each stage's area to `tools/world_preview/` (island.html: label, camera button, heights) in the same PR.

Stop rules (only these): a file outside `js/world2/`, `tools/` is unavoidable; flag-off behaviour changes; an existing save could be lost. Everything else you cannot solve is a reported residual, not a question.

Report once per stage: SHA, gate results, measurements, screenshots from the same camera poses as the reference views, what differs, residuals, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?north=1&fps=1`.
