# Claude-impl prompt — T-040: 金岸城, a US west-coast city in the south-east (HIGH: world generation, terrain, collisions, memory, draw calls)

What this is for: a sixth city in the south-east of the island (Martin 2026-12-25: 美國西岸大城市風格（舊金山、洛杉磯）、"不要是這麼明顯的區塊式區塊"、"我覺得可以，但你要注意那些平房的設計務必也要做的足夠精緻"). Expected: stage 1 Claude-impl 3-5 days, stage 2 1-2 days; each stage Claude review 1 day and a 20-minute phone test.

Two stages, one PR each, branch `claude-impl/T-040-1-westcoast`, later `claude-impl/T-040-2-bridge`. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`.

## Reference (approved by Martin): `specs/T-040-ref/`
`roads.png` (map), `street.jpg` (eight views), `night_and_birdseye.jpg`, `plan.json` (x, z in metres). Layout, mood and colour are binding; the pictures' simple box buildings are **not** the quality wanted. Adjust points to fit terrain and collisions; report what moved by more than 15 m.

## The city
- Flag `tokyo`-style: `west=1` (`?world=2&west=1`, or `?west=1` on the default address), read the same way `tokyo` is when `__VH_WORLD` has no entry; off = byte-for-byte as before (no file of it fetched). Code in `js/world2/westcoast/`, streamed on approach, released on leaving. Travel-menu entry 金岸城 with its own name and icon; on the minimap. Say in the PR what is needed to put it in the default.
- It replaces the old towns inside it (Midvale, Farmgate, Eastfield, Downside) and the old roads inside it, only when the flag is on. Island roads that remain join its avenues without gap or step. **Do not design new connections between cities** (planned last); leave clean road ends.
- **Terrain:** the existing hill stays; raise the three hills of `plan.json.extraHills` so the hill streets really climb. Streets stay drivable (grade <= 18%, no crest that launches a car at speed, no step at any junction). Coast, lake and water unchanged except the beach and piers. Water is real water.
- **No district borders.** Kit choice is weighted by distance from the centres and mixed house by house in the transition bands; colour, height, street direction and spacing change gradually; palms, lamps, paving and signage run through everything.

## Architecture — the main requirement: as fine as the budgets allow
Modular kit, not textured boxes. **The low houses are held to the same standard as the towers** — they are most of what the player sees.

Every low house (all kinds below) has at least: windows recessed with frame, sill and mullions; a door with surround, step or porch and a lamp; a roof with real eaves, fascia and ridge or parapet with coping; gutters or downpipe; a plinth that meets the slope without gap; a front lot with at least three of fence, hedge, path, driveway, planter, mailbox, parked car, bins. At least **48 distinct low-house variants**; no two neighbours share kit and colour.
- **Victorian hill houses:** bay windows, gables with trim and shingle texture, cornice brackets, stoops with railings, garages under the house, stepped foundations on slopes.
- **LA bungalows:** porches with posts, pitched roofs with rafter tails, picket fences, lawns.
- **Spanish revival villas (sign hill):** clay tile roofs with tile ends, arched windows and doors, loggias, pools with real water, garden walls.
- **Stucco apartments and courtyard motels:** external stairs, balconies with railings, air conditioners, neon motel sign.
- **Beach cottages:** boarded walls, decks, surfboards, umbrellas.
- **Boulevard shops and diners:** glazed fronts with visible interior depth, awnings, blade and roof signs, drive-in diner, food trucks, petrol station.
- **Wharf:** brick and timber warehouses, market stalls, boats at moorings, sea lions, rails.

**Downtown:** at least 12 distinct tower silhouettes (the mock-up's repetition is a fault to fix), mullions and spandrels, podiums, canopies, lit crowns, plazas; one original tapered spire tower.

**Landmarks (all original, no real names, logos or copies):** hill letters SUNCREST with supports, observatory with domes, central park with working fountain (real water), pleasure pier with turning ferris wheel and carousel, beach with lifeguard huts, red suspension bridge (stage 2).

**Street level:** kerbs, lane markings, crosswalks, traffic lights, street-name posts, fire hydrants, benches, bus stops, utility poles with wires in the older streets, cable-car tracks and a parked cable car, many parked cars.

**Night:** lit windows at varied times, street lamps that light the ground, neon on the boulevards, lit crowns, ferris wheel. No street that reads as black. Original signs only (>= 40), never mirrored.

Detail has three distances (near, mid, far skyline); no visible popping within 40 m.

## Limits (worst of at least 12 views, day and night)
PHONE_MED <= 90 draws, <= 550,000 triangles; PHONE_LOW <= 260,000 triangles with fewer small details, same buildings. Retained heap <= +30 MiB on PHONE_MED; leaving returns it (<= +0.25 MiB, three rounds). No startup cost when away. Build slices <= 4 ms median; playable arrival by travel menu <= 6 s on a first visit; report load time and hitches. If detail and a limit conflict, keep near detail and reduce far detail first; report. The city is large (about 2,500 lots): build in cells around the player.

## Stage 1 and stage 2
- **Stage 1:** everything except the suspension bridge and moving cable cars (leave the bridge corridor free).
- **Stage 2:** the bridge, drivable and passable below, ramps without snapping, correct camera; cable cars that run on their street with solid collision.

## Gates (new `tools/world2/westcoast_check.{mjs,py}`)
Determinism; layout (no building on street, pier or corridor; no overlapping buildings; variety rule); **house detail** (every low house carries the required parts; 48 variants; eye-level screenshots 6 m from 12 different low houses); **faces outward** (every closed prop and building seen from outside and above has no missing face — Tokyo shipped parked cars without roofs); drive every street both ways at speed, walk the lanes and stoops, no fall-through, no invisible walls, camera never inside a building; grades; water; night frames not black; flag off identical to `main`; limits above; memory rounds; screenshots at the reference views plus one per house kind, day and night; `cbd`, `bay`, `resort`, `tokyo` together with `west` (budgets and heap with all, report). Existing checks and CI stay green with unchanged limits (Playwright 1.55.0; wait for all CI jobs; list each result). Add the city to `tools/world_preview/` (island.html: label, camera button, heights) in the same PR.

Stop rules (only these): a file outside `js/world2/`, `tools/` is unavoidable; flag-off behaviour changes; an existing save could be lost. Everything else you cannot solve is a reported residual, not a question.

Report once: SHA, gate results, measurements, screenshots, what differs from the reference, residuals, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?west=1&fps=1`.
