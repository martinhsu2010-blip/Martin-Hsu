# T-032 L2a — road network of the new land (spec v0.1, draft for Martin's approval and G0)

Parent: `T-032-world2-spec-v1.2.md` s3.3 and R8; layout source: `WORLD-LAYOUT-v0.3-merged.md` revision 2 and the preview `tools/world_preview/world.js` (freeway loop, coast highway, rural lanes). Why L2 first: the 15 towns and 10 fill districts (`WORLD-FILL-plan-S2e4.md`) cannot be placed until roads exist; L3 content hangs on road frontage.

## Slices (one Codex PR each, in this order)
- **L2a-1 data + bed + surface (HIGH).** `js/world2/roads.js` exports `ROADS2` and `JUNCTIONS` (v1.2 s3.3 schema) for the **new-land network only**: East Expressway, F5, F6, F7, F8, Airport Road, Sol spur, South-East Link (total 11.7 km, measured from the preview polylines), the coast highway (the 150 m-inland ring, gaps at the old island and the South Bay frontage) and the rural lanes (each town/district node joined to its two nearest neighbours, curved, cut where they would touch water). `bakeTerrain({roads, junctions})` cuts/fills road beds into the baked grid (replaces the S1 "empty road input only" throw), so `heightAt`, the clipmap and the collider chunks agree. A draped road surface mesh (one merged mesh per class, no per-road draw calls) and `surfaceAt` = `'road'`.
- **L2a-2 decks and junctions (HIGH).** Viaducts where F5 crosses river 2, bridges/causeways where roads meet the bays, ramps and the I10/I12–I18 interchange boxes (flat, <= 2 %), vertical clearance, `deckHeightAt`.
- **L2a-3 minimap, graphs, drive test (MEDIUM).** Road ribbons on the minimap (`landMask`), lane/sidewalk graph per v1.2 s3.4 for L5, and the full drive test of every class, deck and ramp.
Town streets, district roads and the old-island network are **not** L2a (L2b with L3 content, after Martin sees L2a).

## Rules (from v1.2, measured on the preview data before the prompt is written)
- Classes and widths: freeway 26 m (half 13), ramp 12, avenue 16, street 9-12, lane 7, coast highway 16. Grades: freeway <= 5 %, avenue <= 6 %, street <= 10 %, lane <= 12 % (new rule, country lanes may be steeper), mountain <= 9 %.
- Bed rule: the cut/fill blends to natural ground over 20 m each side for freeways (10 m for lanes); the old island (inside the pre-S2e polygon) and every height outside a 40 m corridor change by 0 (identical, gate like S2e-2 "old island bit-identical").
- Roads never enter water: a road sample with `waterAt != null` is allowed only on a deck.
- Existing gates (relief R1-R12, expand, water, river2, swim, lagoon) keep passing; any change to them is a stop-and-ask.

## Acceptance sketch (final numbers measured by Claude before the prompt is released)
A1 data schema/ids unique; A2 grades per class; A3 beds: |heightAt - road surface| <= 0.05 m on every centre sample, cross slope <= 2 %; A4 old-island heights identical, far-field heights unchanged beyond 40 m; A5 draw calls +<= 3 (one per class group), triangles <= budget; A6 drive test: no fall-through/snag > 0.3 m across chunk seams and deck abutments; A7 `heightAt` cost <= 1.1x baseline; A8 preview reads the same `roads.js` data (D-332).

## Decisions needed from Martin
1. Approve slicing L2a-1/2/3 and "new land only first".
2. G0 (Antigravity review) before Codex starts, as COLLAB requires for a new lane, or skip it because the lane spec is already in v1.2? (Recommended: skip, v1.2 passed G0; this file only slices it.)
