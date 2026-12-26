# Claude-impl prompt — T-048: more pedestrians, crowded centres, quiet edges

Asked by Martin 2026-12-26 after testing `?people=1`: too few people. The cities must look busy, the centres busiest, the edges thinner.
Implementer: Claude-impl, one PR on `claude-impl/T-048-crowds`. Never merge, review or release; never touch `sw.js`, docs, `specs/`, `.github/`, `index.html`. Flag stays `?people=1` (not default in this task).

## Counts (people inside 60 m, by day)
| Profile | today (maximum) | centre, this task | edge of a city |
|---|---|---|---|
| PHONE_LOW | 10 | 18 | 6 |
| PHONE_MED | 16 | 48 | 16 |
| TABLET | 24 | 52 | 18 |
| DESKTOP | 40 | 80 | 28 |
- The count falls smoothly from centre to edge (no step one can see). Night keeps today's per-city factors.
- Centres: the places today's `busy()` in `js/world2/people/places.js` calls full, widened so that the heart of each of the six cities is full over at least a few blocks (downtown square and avenues, old-town squares, bay front, resort squares and beaches, the bright streets of Tokyo and the west city). Put a small map per city in the PR showing centre and edge.
- Arriving by map travel or respawn, the street already has its people: >= 90 % of the wanted count within 5 s.
- Far people matter for the look: also keep people visible further out along the street (60–90 m) as far as the limits allow.

## How it should look
- Groups, not an even sprinkling: pairs and threes walking together, small standing talks, people at cafe tables, benches and beaches, more at crossings and shop fronts in the centre.
- No two equal looks within 25 m (today 40 m; say what you reach). No person pops in or out in view within 60 m. Nobody on the carriageway off a crossing, in anything solid or in water; all T-041 placement rules stay.

## Cost (the real constraint: today every person is about one draw)
- Draw calls of the whole scene, without the player's car, must stay <= 90 on PHONE_MED, and the people's own limits stay: PHONE_LOW <= 14, PHONE_MED <= 24. So people beyond the near ring have to share draws (instancing or merged bodies; your choice).
- Triangles of the people, shadows included: PHONE_LOW <= 70,000, PHONE_MED <= 180,000 (raised for this task); scene <= 260,000 / 550,000 as before. A lighter far form is allowed; near faces must not get worse.
- Script time per frame PHONE_MED median <= 3 ms at the centre count. Memory: <= +4 MiB over today. Martin's phone runs faster than his tablet, so PHONE_MED gets nearly the tablet's count.
- If a number cannot be met, keep draws and triangles and lower the counts; report what was reached.

## Gates (run all; CI Playwright 1.55.0; all GitHub CI jobs green before reporting, list each)
- Existing `tools/world2/people_check.{mjs,py}` (ph*, pw1–pw9) with limits updated only where this file changes them. No other gate loosened.
- New: density — at 3 centre and 3 edge places per city, day and night, count after 10 s; centre >= 90 % of the table, edge within 25 % of it. Arrival — the 5 s rule. Costs at the busiest place of every city, all cities loaded, three profiles.
- Flag off: identical to main, no file of people fetched.

## Report
SHA, every gate with numbers, frame time before/after at the same places, screenshots of the same centre street before and after in all six cities (day and night), residuals, and the phone URL
`https://martinhsu2010-blip.github.io/Martin-Hsu/?people=1&fps=1`.
