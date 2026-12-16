# Codex prompt — T-032 L1 S2a-0d: horseshoe road that follows the mountain surface (HIGH; Martin has approved the start)

Context: S2a-0c (#426, draft, leave open) failed. Reproduce its numbers from `tools/world2/mountain_horseshoe.mjs` and `MOUNTAIN-REPORT-3.md` (variant C is the base; the route looks right, the terrain fit does not). Claude's diagnosis, checked numerically on C's own polyline (centre O = (-1230,850), cone G(r) = 274 - 0.42 r):

- The design heights ignore the surface. At the north hairpin (r about 266) C puts the deck at 116 m while G = 162 m; at r about 340 the deck is 101 m vs G 131 m. Reason: C climbs only 7 % in the first 1.1 km while its radius shrinks from 517 to 243 m (needed 10 %), then climbs 10 % at nearly constant radius (r 243 -> 195). The surface must then be dragged 50 m down to the road: that is the 12.7 m step, curvature 0.21 and cut/fill 8.7 m.
- Pad levels were chosen by hand (north 116, south 196) instead of from the surface. North bench to the summit pad was 140 m in about 200 m (slope 0.7 > 0.6), impossible.
- Check with a rate-limited tracker (11 % max rate) on C's geometry: deck-to-G deviation still reaches 32 m, all of it in stations s = 740-1170 m where the radius falls 0.35 m per metre of road (needs <= 0.26).

Design rules for this task (they replace the corresponding S2a-0c settings; every other s9 gate is unchanged and **no gate is relaxed**):

1. **Feasibility first, before any terrain code.** In `tools/world2/mountain_horseshoe.mjs` (new variants D1-D3; do not edit C) build the plan-view centreline, then the surface profile and the deck height *together*: deck height y(s) must satisfy |y(s) - G(r(s))| <= 6 m at every station with grade <= 12 % (mean <= 10 %), where G is the radial profile you finally use. Print this deviation and the radial progress dr/ds before building the terrain. Radial progress must be roughly uniform: dr/ds between 0.15 and 0.26 on every leg (leg 1 may start below it). If the check fails, change the plan geometry (hairpin radii, leg angles), not the gates.
2. **Hairpin pads take their level from the surface**: pad level = G(r_pad) (at most 3 m different), the radius of each hairpin chosen by rule 1 (the north hairpin about r 330, not 266). Bench centres sit where G gives a bench level that the summit pad can reach at slope <= 0.55 (summit pad 256 m, edge r 45: bench level >= 256 - 0.55 (r_bench - 45 - 30)). Benches stay 60 x 60 and flat within 1.5 m.
3. **Radial profile G may be non-uniform**: slope 0.30-0.45, concave (gentler outside, steeper near the top) is allowed if the road needs it; never above 0.55 outside flagged cliffs. Report the final G.
4. **No fitting step may rely on a residual larger than 8 m anywhere** (print the maximum residual); a large residual means the plan geometry is wrong.
5. All other gates, accuracy checks and the smooth-blend construction rule (no hard max/min, smooth-max >= 20 m, `ease` masks >= 60 m) stay. One tuning pass per variant, at most 3 variants, each number with its command.

Task (one draft PR `codex/T-032-S2a0d`; no change to `terrain.js`, `index.html`, `sw.js`, docs):
- `tools/world2/mountain_horseshoe.mjs` gets variants D1-D3 (or a new file `mountain_horseshoe_d.mjs` reusing the gate code);
- `tools/world2/MOUNTAIN-REPORT-4.md`: the feasibility table first (r(s), dr/ds, y(s), G, deviation), then the gate table, top-down contour image with the route, three cross-sections, the exact formula for the port to `terrain.js`;
- if a gate still fails, give the gate, the margin and the smallest change; do not merge.
Report back: PR link, feasibility result (max deck-to-surface deviation, max residual), gate table, whether road and terrain gates pass.
