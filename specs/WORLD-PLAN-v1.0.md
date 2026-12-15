# VICE HORIZON VI — World plan v1.0 (city layout, new districts, mountain): master plan, not a task spec

Date 2026-12-14. Designer: Claude. Status: **plan for Martin's decision**; nothing here is registered or authorized. Every task below still gets its own spec (HIGH risk: G0 review by Codex or Antigravity, then Martin's approval).
Sources: Martin's world file (2026-12-14, historical summary of Gateway/Foothill, WE-02, WE-04), `specs/we02/*`, `specs/T-023-spec-v1.4.md`, `index.html` `ROAD_NET`, Martin's phone screenshots of T-024 (#374).

## 1. What Martin asked (2026-12-14)
A clearer city layout redone from today's city; the future districts and the mountain designed in the same plan; rebuild buildings with a better method (Blender kit); big work packages for Codex so Claude's review load stays small (Martin's Claude quota resets Wednesday morning, 15 % left).

## 2. Facts that bound the design
- **Frozen / gated**: WE-03 frozen sections and tests (D-105); WE-04 B2/B3 BLOCKED, C2/C3 BLOCKED, formal world migration candidate set empty (D-140, D-150); WE-02 districts are planning only, no construction authority; Site A protection X[-561,-441] Z[-831,-753]. The proven way to change the world without touching these is the **post-install module** pattern of T-022/T-023 (added after the base build, behind a flag, originals hidden, never edited, colliders and saves unchanged). New *drivable* areas need ground and traffic support that a visual module cannot give; whether the base ground already supports roads in B1/B2/B3 must be measured first (T-026), not assumed.
- Existing skeleton: avenues x ∈ {−600, −420, −240, −120, 0, 110} (half 12), cross streets every 120 m from z −880 to 880 (half 11), roundabout (−240, 0), elevated ring (x −600…110, z −600…240, deck 10 m, half 9 = narrow), 4 ramps, hill (cx −620, cz 560, 280×240, 115 m), suburbs ≈ (−1060, −238), Site A ≈ (−500, −790). District rule today: OLD (z ≤ −420, x ≤ 55), HOTEL (x = 165), CBD (x −180…55, |z| ≤ 300), MID (rest).
- WE-02 (accepted planning, D-064): B1 Oceanfront Heights X[−10, 490] Z[830, 1330]; B2 Vista Hills X[−1000, −400] Z[720, 1170] (R05 proxy, H02 road, slope constraints); B3 Palmwood Quarter X[−740, −240] Z[−910, −510] (next to Old Town, Site A inside its protected pocket); roads X01 (→ AVE_−240), H02 (→ AVE_−240), ST_0305; 40 buildings phase 1, 57–60 phase 2. Gateway/Foothill (Nov 2026 idea): positions never recovered; treat as an **idea to re-measure**, not data.

## 3. Principles for a clearer world
1. **Read at a glance**: one identity per district (§4), one road hierarchy (§5), landmarks at district edges, one sea / one mountain / one city silhouette.
2. **Additive**: new content as modules with flags (`?city=`, later `?world=`), originals untouched until a task explicitly authorizes migration.
3. **Measured, not guessed**: layout decisions use the atlas of T-026 (roads, parcels, slopes, free land), not hand estimates.
4. **Phone first**: every module has a draw-call / triangle / texture / install budget at spec time and a measure-first stage (S0) with a stop rule.
5. **Big packages for Codex, small reviews for Claude**: each package ends with CI numbers plus a contact sheet; Martin judges looks on the phone.

## 4. District identity (proposal, to be fixed in the layout spec)
| Zone | Where | Identity |
|---|---|---|
| Downtown CBD | x −180…55, |z| ≤ 300 | glass and steel, plazas, crown lighting |
| Ocean Drive (HOTEL) | x ≈ 165 strip | Art Deco pastel, neon, palms, beach promenade |
| Old Town | z ≤ −420, x ≤ 55 | brick and stone shophouses, arcades |
| Midtown | rest of the city grid | mixed walk-ups, garages, diners |
| Palmwood Quarter (B3) | WE-02 B3 | tree-lined residential blocks, small parks, between Old Town and the suburbs |
| Oceanfront Heights (B1) | WE-02 B1 | curved luxury towers, coastal promenade |
| Vista Hills (B2) | WE-02 B2 | terraced villas on the slope, view decks |
| Suburbs | existing | unchanged until Phase C |
| Mount Chiliad | existing hill | scenic roads, lookout, forest; Foothill link to Vista Hills and suburbs |

## 5. Road hierarchy (proposal; numbers come from the atlas)
- **Backbone**: elevated Ring Expressway, redesigned (wider deck, no overlapping interchange ramps, proper merge lengths): own high-risk task with Martin's complaints as acceptance criteria (too narrow to drive; overlapping interchanges).
- **Avenues** (current grid): keep positions; visual hierarchy by width and street layer (crosswalks, lane paint, sidewalks) per district.
- **Links**: X01 and H02 as in WE-02 (re-measured), plus the Westside Gateway / Foothill idea only if the atlas finds a drivable corridor (slope, obstructions, protected zones).
- **Mountain**: one scenic loop from the suburbs to Chiliad with a lookout; keep the existing hill road unless the atlas shows it unusable.

## 6. Roadmap (what runs when; "Codex" = implementer, Claude = design/review)
| Step | Task | Who | Risk | Needs Claude later |
|---|---|---|---|---|
| A | **T-025** Blender modular building kit + loader, behind `?kit=1` | Codex | HIGH (assets, perf) | review of CI and sheets |
| B | **T-026** World atlas (read-only tooling: roads, parcels, terrain, free land, overlap list, corridor candidates) | Codex | LOW | read report |
| C | **T-027** World layout v2 spec (uses T-026) → split into packages | Claude design, G0 by Codex/Antigravity | HIGH | design only |
| D | Packages from T-027, each a large Codex PR: (1) elevated ring and interchange redesign, (2) Palmwood Quarter, (3) Oceanfront Heights + X01, (4) Vista Hills + H02, (5) mountain loop and Gateway/Foothill, (6) camera and road-surface feel | Codex | HIGH each | review + release |
| E | Default-on for city, houses and world modules (T-024B and successors) | Codex | HIGH | review |
Order logic: A and B need no layout decisions and can run in parallel in Codex now; C waits for B; D waits for C. T-024 (#374) stays open; its close-range glass defects are dropped in favour of the kit (A), Martin's decision.

## 7. Risks
- New drivable roads and buildings in B1/B2/B3 need ground, colliders, traffic and saves handled; if the base cannot support them as modules, a migration task must clear WE-03 / WE-04 gates first (own decision by Martin).
- Binary assets (GLB, atlas PNG) are forbidden for Codex by `AGENTS.md`; T-025 needs Martin's written waiver and the D-273 terms check (G2) for Codex output.
- Phone budgets: more geometry and textures on top of the 10 GB-class budget already used by T-023/T-024; each package re-measures.

## 8. Added requirements from Martin (2026-12-15)
- **Street lighting is part of the layout**: lamp positions are generated from the road atlas, not hand placed: spacing rules in ART-DIRECTION s5 item 3; each lamp has an id so lighting can be tuned per district.
- **Future NPC pedestrians and vehicles must fit the layout** (no NPC system is authorized yet). The layout spec (T-027) must therefore reserve and name: continuous **sidewalk graph** (>= 3 m clear width on avenues, 2.4 m on cross streets) with crosswalk nodes at every intersection; **vehicle lane graph** with lane centrelines, directions, intersection connection nodes, turn pockets, one parking-lane option per street; **pedestrian spawn and despawn zones** (plazas, shop doors, bus stops) and **vehicle spawn zones** at the world edges and ring ramps; no building, prop or lamp may block these corridors (clear-width test in the atlas tooling). Graphs are exported as JSON next to the road atlas so a later traffic/NPC task consumes them without re-measuring. Ring road and interchange redesign must keep a legal lane graph (merge lengths, no overlapping ramps: the 6 pairs at 2.802 m from T-026).

## 9. Player experience and places worth visiting (Martin, 2026-12-15; examples, not final)
Design rule: the map is a **place to play in**, not only a road grid. T-027 must be written from player routes first (what do I see, do, and drive to), then geometry. Process before any spec is final: (1) reference study of how open-world games and real coastal cities pace space (landmark every 300-400 m of travel, a skyline silhouette from each approach, one reason to leave the main road per district); (2) atlas facts (T-026); (3) a paper layout with named places, sight lines and three sample journeys (drive: city to beach to mountain; walk: hotel to pier; chase/escape route); (4) G0 review; (5) Martin's approval. No geometry is authorized before step 5.
Candidate places (all original designs and names; real places are only inspiration, no copied brands or layouts):
- **Seaside resort beach**: wide sand with lifeguard towers, umbrellas and towels, volleyball and beach-bar areas, boardwalk with bike/skate lane, beach-goers as NPC zones, sunset viewing spots, small rental and food kiosks. Fits Oceanfront Heights (B1) and the HOTEL strip.
- **Amusement pier** in the spirit of the famous Californian piers: a long wooden pier road/walk with a Ferris wheel, arcade, fishing spots, a carousel, end-of-pier lookout, neon at night; an unmistakable skyline icon and a mission/activity anchor.
- **Streams and valley**: a creek running from the Chiliad foothills through a valley (stone bridges, a small waterfall, picnic and fishing spots, stepping stones, forest road), crossing under or beside the Foothill link so that driving, walking and scenery meet; Vista Hills terraces look over it.
- **Mountain**: scenic loop road with switchbacks, lookouts with benches, a cable-car or radio-tower landmark at the summit, trails.
- **City life**: a plaza or park in CBD, a market street in Old Town, a rooftop-view building, a harbour or boardwalk edge.
Integration rules: every place connects to the road hierarchy and to the pedestrian graph (s8); landmarks are visible from the main routes; each district has one signature place; places supply spawn zones and activity hooks for future NPCs, missions and mini-games; water features need the terrain and collision cost measured in T-026 style atlas first; each place has a budget and a phone fallback.

## 10. World edge must not be a square (Martin, 2026-12-15)
Today the ground is one 3200 x 3200 m plane (`index.html` ~6105) with a 1600 x 2800 m water plane and a beach strip x 225..465, z -1100..1100, so the playable area reads as a rectangle with straight edges. T-027 must replace that with a **natural, irregular boundary** that also hides the real limit:
- West/south/north: coastline bays and headlands plus mountain ridges and dense forest walls that rise above the horizon; the real play limit follows these features, not a straight line; vary the boundary shape with inlets, islands, a river mouth and cliffs.
- East: open sea with a long irregular shoreline, offshore islands and a far horizon, shallow-to-deep colour fade; swimmable/boat zone limits follow depth, not a rectangle.
- Beyond the edge: low-cost horizon ring (distant ridge silhouettes, haze layers, a sea-to-sky blend) so no ground-plane edge is ever visible, at any camera pitch.
- Gameplay: invisible limit uses soft-turn-back rules (road ends in a closed checkpoint, cliff, water depth, dense trees) rather than a hard wall in open view; the shape is part of the paper layout and the atlas (T-026) must measure the present ground/water/beach extents and where a car can actually reach.
- Budget: terrain edge uses the existing terrain/water planes reshaped (displacement or masked meshes) plus a few merged horizon meshes; no new full-screen passes.

## 11. Existing mountain and suburbs are redesigned too (Martin, 2026-12-15)
Earlier lines said "Suburbs unchanged until Phase C" (s4) and "keep the existing hill road unless the atlas shows it unusable" (s5): superseded. T-027 designs the **whole map as one world**, including:
- **Suburbs** (today x -1600..-650, z -1020..270, SUBURB MAIN, MAPLE AVE, HILLCREST LOOP, VALLEY LOOP, houses): new street pattern (curved streets, cul-de-sacs, a main collector, school/park/shop cluster), varied lot sizes and house types, tree-lined streets, street lights, pedestrian graph, driveways and parking; clear transition from city grid to suburb (zone change, not a hard seam).
- **Mountain** (hill cx -620, cz 560, 280 x 240, 115 m, hillRoad, Chiliad links): a real mountain massif with ridges, a valley and creek, forest zones, a scenic switchback road with lookouts, hiking trails, summit landmark; foothill link joins suburb and Vista Hills.
- Migration is a later, separate approval per area: existing saves, colliders and WE-03/WE-04 gates (D-105, D-140, D-150) still apply; rebuilding suburbs or the hill changes base content, so each needs its own spec, atlas facts (houses 390 desktop / 210 lite, hill road, suburb roads from T-026) and a save/collision compatibility plan before any change.
