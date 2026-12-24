# Claude-impl prompt — T-039: the north-east city (Tokyo with Beijing and Shanghai) (HIGH: world generation, collisions, memory, draw calls)

What this is for: a fifth, modern city in the empty north-east of the island (Martin 2026-12-24: 東京風、帶北京上海風格、電子看板、參考 Forza Horizon 6 的城市結構、不要割裂感；"建築要更精緻，能做的越細緻越好"). Expected: stage 1 Claude-impl 3-5 days, stage 2 2-3 days; each stage Claude review 1 day and a 20-minute phone test.

Start after T-032 L3b-2 (#536) is merged. Two stages, one PR each, branch `claude-impl/T-039-1-tokyo`, later `claude-impl/T-039-2-tokyo-elevated`. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`.

## Reference (approved by Martin): `specs/T-039-ref/`
`roads.png` (map), `street.jpg` (five views), `plan.json` (x, z in metres: streets, avenues, canal, elevated loop, square, tower, shrine, ferris wheel, district centres). The layout and mood are binding; the pictures' box buildings are **not** the quality wanted. Adjust points to fit terrain and collisions; report what moved by more than 15 m.

## The city
- Flag `?world=2&tokyo=1`; off = byte-for-byte as before (no file of it fetched). Code in `js/world2/tokyo/`, streamed on approach like the other towns, released on leaving. A travel-menu entry 東京城 with its own name and icon, and it appears on the minimap. After T-038 is merged, say in the PR what is needed to include it in the default URL.
- It replaces the old towns inside it (Capeside, Sol Village, Plainview, Foothill, Ridgeview, Northgate) and the old roads inside it, only when the flag is on. The island's roads that remain join its avenues without a gap or step.
- The land is levelled to a gentle plain; the shrine hill and the coast stay. Water (sea, canal) as real water, as in the bay city.
- **No district borders.** Building type is drawn by distance from the district centres (mixed in the transition bands), street direction and spacing change gradually, heights fall from the waterfront towers to the hutong, and the edge thins into low houses, trees and paddies/gardens. Canal with cherry trees, lamps, paving and signage run through all of it.

## Architecture — the main requirement: as fine as the budgets allow
Built from a modular kit, not textured boxes. Every building has real depth: recessed windows and doors, frames, sills, cornices or slab edges, a ground floor different from the floors above, a finished roof with equipment. No two neighbours alike (kit, colour, height or roof differ); at least 60 distinct building variants overall.
- **Neon / electric streets:** narrow mixed-use blocks, setbacks, balconies with railings, external stairs, air-conditioner units, pipes, glazed shopfronts with visible interior depth, awnings, noren curtains, vertical blade signs, roof billboards, vending machines, bicycles, an elevated railway section with a parked train.
- **Finance waterfront:** at least 10 distinct tower silhouettes (tapered, twisted, stepped, twin with sky bridge, open crown...), curtain walls with mullions and spandrels, podiums, canopies, lit crowns, media façades, plazas with fountains (real water).
- **Hutong:** grey brick, curved tile roofs with ridge ends, eaves and brackets, red doors with door gods and drum stones, latticed windows, paifang gates, a temple and pagoda, lanterns, tea stalls. Few enclosed courtyards (<= 1 block in 20).
- **Harbour:** ferris wheel with cabins (turning), night-market stalls, containers and cranes, pier with rails.
- **Shrine hill:** torii path, stone steps, shrine hall with layered roof, stone lanterns, cherry trees.
- **Landmarks:** the scramble crossing with diagonal markings ringed by large screens; a red-and-white observation tower of original shape (not a copy of a real one) with a viewing deck.
- **Street level:** kerbs, lane markings, crosswalks, traffic lights, manholes, guard rails, utility poles with wires in the old streets, benches, planters, parked cars.
- **Screens and signs:** at least 40 original designs in zh, ja and en, no real brand, never mirrored; large screens animate (frames/scroll from an atlas, no video files). Night brightens them; day still reads. Works with the sky system.
Detail has three distances (near, mid, far skyline); no visible popping within 40 m.

## Limits (worst of at least 12 views, day and night)
PHONE_MED <= 90 draws, <= 550,000 triangles; PHONE_LOW <= 260,000 triangles with fewer small details, same buildings. Retained heap <= +30 MiB on PHONE_MED; leaving returns it (<= +0.25 MiB, three rounds). No startup cost when away. Build slices <= 4 ms median, playable arrival by travel menu <= 6 s; report load time and hitches. If detail and a limit conflict, keep near detail and reduce far detail first; report.

## Stage 1 and stage 2
- **Stage 1:** everything above except the elevated expressway and the sea bridge (leave their corridors free: nothing may intersect them).
- **Stage 2:** the two-lane-each-way elevated loop with ramps up and down, drivable above and passable below (no snapping between levels, camera stays correct under and over), and the sea bridge. Physics on every ramp and joint at full speed both ways.

## Gates (new `tools/world2/tokyo_check.{mjs,py}`)
Determinism; layout (no building on street, canal or corridor; no overlapping buildings; variety rule; courtyard rule); collision: drive every street and avenue, walk the alleys, no fall-through, no invisible walls, camera never inside a building; canal bridges; water; flag off identical to `main`; limits above; memory rounds; screenshots at the five reference views plus one per district, day and night; `cbd`, `bay`, `resort` together with `tokyo` (budgets and heap with all five, report). Existing checks and CI stay green with unchanged limits (Playwright 1.55.0; wait for all CI jobs; list each result). Add the city to `tools/world_preview/` (island.html: label, camera button, heights) in the same PR.

Stop rules (only these): a file outside `js/world2/`, `tools/` is unavoidable; flag-off behaviour changes; an existing save could be lost. Everything else you cannot solve is a reported residual, not a question.

Report once: SHA, gate results, measurements, screenshots, what differs from the reference, residuals, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?world=2&tokyo=1&fps=1`.
