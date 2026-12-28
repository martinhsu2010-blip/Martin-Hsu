# Codex prompt — T-054: where pedestrians are (routes and crowd spread)

Martin 2026-12-28: pedestrians often turn up in odd places; audit it and design proper routes. First of three steps (next: T-055 bodies and voices; later: fighting). Implementer: **Codex**, one PR on `codex/T-054-routes`. Never merge, review or release; never touch `sw.js`, docs, `specs/` or `index.html`; no binary assets.

## Found by Claude (one point per area, at night; verify and widen)
1. **Uptown strip empty.** Coming from the old town to about (-700, 700): 58 people, none within 80 m; arriving there directly: 136 within 80 m. `people/index.js` `choose()` keeps city `old` while inside its box + 170 m, and uptown has no `holds`.
2. **Bay:** hundreds of people in two lines on the ring boardwalk round the fountain water (about 905, 2040).
3. **Downtown and by the stadium:** people walk in the narrow gaps between buildings.
4. **Forest Park (1210, 40):** no people at all (no place adapter).

## Do
**A. Audit first, all areas, day and night.** `tools/world2/routes_check.{mjs,py}`: for each city list every walkable way-net point and every live person, and count those on a carriageway away from a crossing, in water, on a roof or a height nobody can walk to, inside a solid, in a dead-end pocket (connected net under 30 m), in a gap under 2 m wide, or under the ground. Draw a top-down map per city (walkable area and people over the streets). Put the before numbers and maps in the PR.

**B. Route classes.** Each adapter in `people/places.js` states what a piece of walkable ground is, from its own plan data: main pavement, square, promenade, park path, side lane, service gap, boardwalk or bridge deck. Each class has a share of the crowd and a largest density per 100 m2 (or per 10 m of a narrow way). Main streets and squares are busy, lanes quiet, service gaps empty, decks limited. People head for somewhere (shop fronts, squares, crossings, benches, the beach, the pier) and do not turn back and forth; no lines of people following one line: spread over the width.

**C. Fix** the four findings and whatever A finds: uptown takes over at its own line, walking and driving, in both directions, without a visible pop; Forest Park gets an adapter for its paths and lawns near them (sparse, fewer at night).

## Keep
Total numbers per profile as now (Martin wants crowds); frame time and draw calls not worse than main (measure PHONE_MED); nobody appears or vanishes in view. Existing people checks pass.

## Done when
routes_check reports zero people in the forbidden places of A in every city (day and night, after 60 s of simulation), class densities within their limits, and arriving or driving across the old town / uptown line leaves at least half the direct-arrival number within 80 m. All GitHub CI jobs green (Playwright 1.55.0); list each job's result. Report SHA, before/after numbers and maps, and the phone URL `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1`. Do not stop to ask questions: decide, and write the decision in the PR.
