# Mount Cresta · S2a-0b

**Stop before S2a-1. Neither layout clears the route gates.** Both follow the same nine traverses on a west-rising plane. The turns connect adjacent traverses. The southern ridge joins at the exit of the first mountain return and uses exactly the same deck from there. The northern branch remains entirely on S1 ground.

## Reproduction

From the repository root at this revision, Node 24.22.3. These commands produce all measurements and figures below. Each run emits the terrain summary, route metrics in south/north/summit order, individual gates, three sections, accuracy and full [x, deck y, z, width] polylines in metres.

```sh
node tools/world2/mountain_flank.mjs A > /tmp/flank-A.jsonl
node tools/world2/mountain_flank.mjs B > /tmp/flank-B.jsonl
```

A uses the existing shoulder. Its single tuning pass leaned the legs west, narrowed the returns, smoothed the deck residuals and revised the approaches. B tests a broader shoulder and more distant bench blends. Its single tuning pass localized the shoulder lift, narrowed the east and north masks and moved the start of the road fade outward. Tables show final runs. Neither changes the city boundary. The area-only condition for testing a 100 m shift was never reached.

## Decision and smallest changes to test

B is the better road starting point. At the last mountain return the outside fill at the sampled section falls from 11.37 to 0.40 m. The limiting summit edge moves to the **I5 approach** at (−796.35, 977.61), chainage 287.31 m, east of the hard mask. Regrade inside the mountain alone cannot change the ground there. First test a local realignment of the entry arc following the existing contour before crossing x = −845. At the upper end, lengthen the summit blend toward the last leg to address the lookup and cross-slope peaks. Keep I5 and the city fixed.

For the ridge, retain the shared climb. Move the south connector away from the gorge lip along (−987, 438) to (−948, 512), and sweep the northern approach to F2 across the contour near (−825, −1109). The north leg follows the fall direction for 120.79 m too long under the angular test. These are localized hypotheses. No minimum sufficient layout change is established. The area and slope failures still need a broader, smoother shoulder inside the envelope or a separate layout decision. Do not port either candidate as approved terrain.

## Terrain gates

**Bold** indicates failure. Distances and elevations are metres. Areas are km².

|Measure|Gate|A|B|
|---|---:|---:|---:|
|Peak, also on destination|≥255|256|256|
|Area above 100|≥0.40|**0.251184**|**0.276016**|
|Area above 150|diagnostic|0.145152|0.173712|
|90 × 90 plateau range|≤1.5|0|0|
|60 × 60 ranges SW / NE|≤1.5 each|0 / 0|0 / 0|
|Pad ease width|≥20|60|28|
|Max pad transition curvature (1/m)|≤0.05|**1.0500**|**0.7410**|
|Max unflagged 4 m step|≤2.4|**17.573**|**21.406**|
|Stations exceeding step gate|0|**6193**|**5531**|
|West cliff share|≤20%|9.061%|8.966%|
|Slope p50 / p90|diagnostic|0.473 / 1.631|0.470 / 1.387|
|Unflagged gradient >0.6|diagnostic|25.55%|22.60%|
|Vista Hills / Hill Park max change|≤3 each|0 / 0|0 / 0|
|Suburbs / north / east bleed|0 each|0 / 0 / 0|0 / 0 / 0|
|Max at x = −845 / Palma source|diagnostic|98.573 / 52|98.573 / 52|
|Waterfall drop / run|18 / ≤12|18 / 12|18 / 12|

A and B miss area by 0.148816 and 0.123984 km², curvature by 1.0000 and 0.6910 m⁻¹ and maximum step by 15.173 and 19.006 m. B reduces the count of bad stations while increasing the worst step. Only x ≤ −1370 is flagged inside the survey.

## Road gates

|Measure|Gate|A summit|B summit|A south|B south|North both|
|---|---:|---:|---:|---:|---:|---:|
|Length m|3500–5500 summit|3866.42|3866.42|4241.01|4241.01|1430.77|
|Sinuosity|≥2.2 summit|6.140|6.140|—|—|—|
|Min heading range / 120 m|≥12° summit|15.99°|15.99°|—|—|—|
|Returns ≥120°|≥8 summit|9|9|7|7|0|
|Width ordinary / turn|≥15 / 18|15 / 18|15 / 18|15 / 18|15 / 18|15 / —|
|Radius ordinary / turn|≥30 / 15|42 / 16|42 / 16|42 / 16|42 / 16|40 / —|
|Max grade %|≤9|9|9|9|9|9|
|Mean absolute grade %|≤8|5.932|6.083|5.471|5.456|6.386|
|Ordinary L / R|≤4 each|**13.54 / 11.10**|**7.41 / 7.47**|**16.42 / 16.42**|**15.55 / 15.55**|**6.53 / 4.16**|
|Turn L / R|≤5 each|**14.54 / 12.10**|**8.91 / 9.03**|**14.54 / 12.10**|**8.24 / 8.32**|—|
|Peak transverse slope within 25 m|≤0.50|**2.537**|**0.781**|**2.537**|**0.888**|0.397|
|Wall %|≤15|**17.908**|11.398|**19.015**|**15.062**|0|
|Longest fall-line run|≤60|14.94|8.97|6.90|6.90|**180.79**|
|Route|all applicable|**FAIL**|**FAIL**|**FAIL**|**FAIL**|**FAIL**|

Worst ordinary / return excesses are 9.54 / 9.54 m (A summit), 3.47 / 4.03 m (B summit), 12.42 / 9.54 m (A south), 11.55 / 3.32 m (B south) and 2.53 m ordinary (north). Wall excesses are 2.908, 4.015 and 0.062 percentage points for A summit, A south and B south. Transverse slope excesses are 2.037 on both A climbs, 0.281 on B summit and 0.388 on B south.

### Candidate bake and collider

|Route|1 m cell centres|A heightAt ≤0.10|A hit ≤0.15|B heightAt ≤0.10|B hit ≤0.15|
|---|---:|---:|---:|---:|---:|
|Summit|60037|**0.31962**|**0.31894**|**0.13942**|0.13479|
|South|64539|**0.31962**|**0.31894**|**0.13942**|0.13479|
|North|21590|0.00748|0.00748|0.00748|0.00748|

Zero missed rays. A exceeds the limits by 0.21962 and 0.16894 m around (−1289, 962). B exceeds lookup by 0.03942 m at (−1305.5, 669.5). The script refills the Float32 grid returned by the real bakeTerrain with candidate values, preserving the actual heightAt closure. Compare both it and vertical Cannon rays through S1 Trimesh chunks against the analytic height at half-integer points in the union of station discs of half road width. Shared samples count independently per route. This tests the road footprint, excluding the waterfall. The untouched S1 fixture measures a different surface.

## Porting notes

All heights include S1 spurs, angular ridges, city mask, valley and offshore. The script loads terrain.js in memory with a single local bed correction. Write E(a,b,t) for the S1 clamped cubic ease, mix(a,b,w) for a + w(b−a). With S1 valley distance d, mix the old bed toward 44 − 18 E(−886,−874,x) by E(−920,−886,x) E(−840,−874,x) E(65,12,d) before the valley side blend. Call the resulting full function H. Outside the mountain rectangle return H.

1. Generate the design line as in alignment(). From I5 (−735,700), travel south 250 m in z with 54 m west drift. A 55.5 m radius semicircle leads to nine legs starting at x = −900 − 48i, alternating north from z = 950 and south from 620. For integer j from 0 to L use x = start + 2.05(1 − cos(2πnj/L)) − drift(1 − cos(πj/L))/2. Use n = 3 on entry, 4 on the legs, drift = 16 on the legs, L = 330 except 285 on the last. Join by 16 m semicircles. Finish with a 42 m quarter circle and 18 m west straight. Sample circular and straight segments at ceil(length) equal intervals. Use accumulated plan distance s. The design elevation D = 50 + 206 max(0,s − 425)/(length − 425) controls the mountain only. The tested deck is fitted independently after terrain construction.
2. Define P(x) = 60 + 0.45(−900 − x). At each 4 m lattice node collect design stations within 116 m. R is the weighted mean of D − P(station x) with weights exp(−distance²/(2 × 29²)). F = E(116,a,nearest distance), with a = 30 for A and 45 for B. Empty cells contribute zero. Interpolate F and FR separately as w and r using a tensor cubic B-spline. For fractional cell coordinate t, weights from floor−1 through floor+2 are [(1−t)³, 4−6t²+3t³, 1+3t+3t²−3t³, t³]/6.
3. Shoulder S = H in A. In B add E(−960,−1050,x) E(460,570,z) max(0,119−H,P−24−0.46 max(0,600−z,z−970)−H). Take T = max(mix(S,P−24,w), mix(S,P,w)+r). A caps at min(256,T). B uses T − 4 ln(1 + exp((T−256)/4)).
4. In order, mix toward each pad y by E(b+e,b,|x−cx|) E(b+e,b,|z−cz|), half-size b and ease e from the table. Centres and target heights are (−1360,623,256), (−1260,1050,131), (−1080,536,123) in A. B changes the bench z values to 1084 and 520. Finally mix H toward this padded result by the product below. The city mask itself never moves.

```
E(-1450,-1405,x) E(-845,east,x) E(460,north,z) E(1282,south,z)
× E(0,70,V) E(170,220,hypot(x+620,z-560))
(east,north,south) = (-895,505,1080) for A or (-878,490,1115) for B
V = max(410-rho,rho-640,450(0.66-theta),450(theta-1.44))
rho,theta = polar coordinates of (x+1120,z-720)
```

## Measurement conventions

- Follow S2 §8 then §7. On the ±1664 m S1 lattice, compare V ≤ 0, Hill Park radius 170 about (−620,560), suburbs z ≤ 220, mountain change at z ≤ 400 excluding the required ledge, and east of −845 from z = 460. Sample the exact −845 transect every 4 m, source (−1080,380), ledge x −886 to −874 at z = 362.
- Count 16 m² per land node inside x −1450…−845 and z 460…1282. Test four cardinal steps including low ground. Centred slopes and cliff share use terrain above 20 m. At 1 m spacing include pad edges in ranges and measure maximum absolute Hessian eigenvalue with 1 m differences in the surrounding ease bands.
- South ridge controls from F3/I9 are (−1420,−200), (−1420,100), (−1410,355), (−1320,420), (−975,435), (−948,510), (−948,620), with 45 m fillets. North from I9 goes through (−1365,−450), (−1330,−600), (−1290,−910), proposed quarry (−1170,−1000), overlook approach (−900,−1080), F2 (−640,−1180), with 40 m fillets. Intermediate controls are design choices for §8. The ridge shares grade, curvature, edge and wall tests. Only Summit Road has length and winding minima.
- At each station form the allowed horizontal deck interval from the two ground edges ±4 m (±5 on returns). After generating terrain, recompute chainage along the exported chords so grade holds even on the shorter straight segments. Propagate lower and upper bounds in both directions at 9%. Find the smallest common excess needed for intersection with the fixed endpoint cones. Plot the midpoint of the expanded intersection, retaining the original thresholds for scoring. Pin the south connector to the fitted summit deck at the join. Left/right use positive/negative offsets along (−sin heading, cos heading). Mean grade accumulates absolute elevation changes. Numerical comparison allows 1e−8 percentage points for rounding.
- Flag a wall if gradient magnitude exceeds 0.55 anywhere sampled at 1 m offsets through ±20 m. Measure transverse components out to ±25 m using 4 m centred differences. As in #421, count fall runs within 12° of either gradient direction, and use the unwrapped heading range in each station-started 120 m window. These are sampled tests. They do not certify continuous extrema, multi-road clearances, junctions or game performance.

## Contours and sections

North up. Left is the network and right is the mountain. Gold shows Summit Road including the shared climb, cyan the ridge, white squares the pads and the dashed line x = −845. Bars span 300 m and contour intervals are 20 m.

The sections under each map show mountain returns 1, 4 and 8 at chainages 790.87, 1939.05 and 3469.96 m. Each panel spans ±25 m horizontally and vertically around the deck, 5 m grid, positive offset to the right. White is terrain, gold the 18 m deck, blue fill and red cut. These are mid-bend samples. The table uses worst edges over the entire alignment.

### A

![A network and Cresta](mountain-flank-A.png)

![A three bend sections](mountain-sections-A.png)

### B

![B network and Cresta](mountain-flank-B.png)

![B three bend sections](mountain-sections-B.png)
