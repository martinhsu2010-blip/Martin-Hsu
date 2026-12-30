# Mount Cresta horseshoes · T-032 L1 S2a-0c

**Stop before S2a-1. All three variants fail terrain and road gates.** C meets the summit winding and grade requirements and has the lowest wall share. Its peak step and curvature are the worst of the three. All three pass the north branch and both corridor accuracy checks. The full ground surface still has steep shoulders despite a 0.42 reference cone.

## Reproduce

From the repository root with Node 24.22.3, these commands generate all tables, figures and coordinates below. Each JSONL starts with pads, deck targets, tie [x,z,y,chainage], terrain, route metrics in west/north/summit order and gate results. Next come three section records and each route's accuracy and [x,y,z,width] polyline. Check the gate fields and accuracy flags even when the command exits successfully.

```sh
node tools/world2/mountain_horseshoe.mjs A > /tmp/horse-A.jsonl
node tools/world2/mountain_horseshoe.mjs B > /tmp/horse-B.jsonl
node tools/world2/mountain_horseshoe.mjs C > /tmp/horse-C.jsonl
```

Each design received one tuning pass. A widened the blends, revised the entry and moved the west tie onto the outer arc. B delayed the inward sweep, then added radial S-bends and shifted the ridge approach. C graded the local cross slope, then broadened the grading kernel, reduced the radial wave and changed the bench levels and ridge join. Tables show the final versions. Units are metres unless indicated. **Bold** marks failures with the signed margin relative to the limit in parentheses. Percent differences use percentage points.

## Ground

|Metric|Limit|A|B|C|
|---|---:|---:|---:|---:|
|Peak on summit pad|≥255|256.0|256.0|256.0|
|Area >100 m, km²|≥0.27|0.303808|0.308736|0.304304|
|Area >150 m, km²|—|0.184128|0.165296|0.168752|
|Summit range|≤1.5|0.0000|0.9984|0.0000|
|North range|≤1.5|0.000|0.000|0.000|
|South range|≤1.5|**14.065 (+12.565)**|0.000|0.000|
|Pad curvature, 1/m|≤0.05|**0.09137 (+0.04137)**|**0.10290 (+0.05290)**|**0.20872 (+0.15872)**|
|Unflagged 4 m step|≤2.4|**6.9157 (+4.5157)**|**8.7435 (+6.3435)**|**12.7276 (+10.3276)**|
|Bad step stations|≤0|**7659 (+7659)**|**7468 (+7468)**|**7465 (+7465)**|
|West cliff %|≤20|9.027|9.011|8.998|
|Slope median|—|0.5135|0.4914|0.4308|
|Slope p90|—|1.0713|1.0961|1.2024|
|Unflagged gradient >0.6, %|—|36.25|34.75|32.05|
|Vista Hills delta|≤3|0.00|0.00|0.00|
|Hill Park delta|≤3|0.00|0.00|0.00|
|Suburbs delta|≤0|0.00|0.00|0.00|
|North massif delta|≤0|0.00|0.00|0.00|
|East bleed|≤0|0.00|0.00|0.00|
|Max on x = −845|—|98.573|98.573|98.573|
|River source|—|52.0|52.0|52.0|
|Waterfall drop|≥18|18.0|18.0|18.0|
|Waterfall run|≤12|12.0|12.0|12.0|

## Roads

All ordinary decks are 15 m wide and all returns 18 m. Each full semicircle turns 180° by construction. Chord-based accumulated sweep exceeds 179° for each return. The west route includes its shared ascent. The north route is identical across variants. The ridge mean uses the previous 8% check conservatively. The 0.50 cross-slope check from #424 is retained separately from the wall test.

### I5 to summit

|Metric|Limit|A|B|C|
|---|---:|---:|---:|---:|
|Length (2,000–3,200)|—|2695.92|2578.63|2581.39|
|Sinuosity|≥2.2|5.212|4.985|4.991|
|Min heading span / 120 m, °|≥12|**8.20 (-3.80)**|17.52|17.52|
|Turns ≥150°|≥3|4|4|4|
|Ordinary radius|≥30|77.40|35.80|39.71|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤10|8.974|9.281|9.208|
|Ordinary left|≤4|**15.176 (+11.176)**|**9.001 (+5.001)**|**8.735 (+4.735)**|
|Ordinary right|≤4|**16.468 (+12.468)**|**9.001 (+5.001)**|**8.735 (+4.735)**|
|Hairpin radius|≥15|16.0|16.0|16.0|
|Pad left|≤5|**13.500 (+8.500)**|**5.694 (+0.694)**|**5.631 (+0.631)**|
|Pad right|≤5|**17.025 (+12.025)**|**5.505 (+0.505)**|**5.708 (+0.708)**|
|Peak transverse slope|≤0.50|**1.5113 (+1.0113)**|**1.1898 (+0.6898)**|**0.8150 (+0.3150)**|
|Wall %|≤15|**26.925 (+11.925)**|**33.629 (+18.629)**|**15.529 (+0.529)**|
|Fall-line run|≤60|14.11|**65.10 (+5.10)**|18.36|
|Corridor samples|—|41759|40014|40003|
|heightAt|≤0.10|0.07407|0.07877|0.07932|
|Cannon hit|≤0.15|0.09619|0.09899|0.08319|
|Missed rays|≤0|0|0|0|

### I9 west ridge to summit

|Metric|Limit|A|B|C|
|---|---:|---:|---:|---:|
|Length|—|3039.33|2873.97|2660.35|
|Ordinary radius|≥30|32.00|32.00|32.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|7.652|7.665|7.769|
|Ordinary left|≤4|**22.536 (+18.536)**|**14.601 (+10.601)**|**8.735 (+4.735)**|
|Ordinary right|≤4|**29.067 (+25.067)**|**22.807 (+18.807)**|**17.562 (+13.562)**|
|Hairpin radius|≥15|28.0|28.0|22.0|
|Pad left|≤5|**11.068 (+6.068)**|**5.694 (+0.694)**|**5.631 (+0.631)**|
|Pad right|≤5|**11.153 (+6.153)**|**5.474 (+0.474)**|**5.485 (+0.485)**|
|Peak transverse slope|≤0.50|**1.5113 (+1.0113)**|**1.1898 (+0.6898)**|**0.8150 (+0.3150)**|
|Wall %|≤15|**26.243 (+11.243)**|**37.713 (+22.713)**|**17.822 (+2.822)**|
|Fall-line run|≤60|35.68|**68.07 (+8.07)**|18.36|
|Corridor samples|—|46438|43958|40702|
|heightAt|≤0.10|0.08563|0.07877|0.07675|
|Cannon hit|≤0.15|0.09619|0.09899|0.07558|
|Missed rays|≤0|0|0|0|

### I9 to F2

|Metric|Limit|A|B|C|
|---|---:|---:|---:|---:|
|Length|—|1524.49|1524.49|1524.49|
|Ordinary radius|≥30|40.00|40.00|40.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|5.995|5.995|5.995|
|Ordinary left|≤4|3.244|3.244|3.244|
|Ordinary right|≤4|2.960|2.960|2.960|
|Peak transverse slope|≤0.50|0.3954|0.3954|0.3954|
|Wall %|≤15|0.000|0.000|0.000|
|Fall-line run|≤60|15.97|15.97|15.97|
|Corridor samples|—|23004|23004|23004|
|heightAt|≤0.10|0.00748|0.00748|0.00748|
|Cannon hit|≤0.15|0.00748|0.00748|0.00748|
|Missed rays|≤0|0|0|0|

## What to change first

C has a geometric conflict. At x = −1260 its north bench includes z = 612 and its summit includes z = 808. Both are flat. The rise is 256 − 116 = 140 m over 49 unflagged cells. Even 49 × 2.4 = 117.6 m leaves a 22.4 m deficit. From the summit at z = 892 to the south bench at z = 984 the drop is 60 m over 23 cells, exceeding 55.2 m by 4.8 m. These lower bounds follow from C's printed pad coordinates and ranges. Smoothing alone cannot resolve them.

For a follow-up, first separate the north and south benches from the plateau by at least 10 and 2 additional grid intervals respectively at those transects, or raise the benches by at least the corresponding deficits. Allow extra distance for eased ends. Recheck grade before adopting either change. The worst C step is at (−1276,684), on the north transition. Replace the rapidly changing residual between traverses with a slope-constrained interpolation. At the summit's limiting ordinary section near (−1110,892), ease the cross slope further and distribute the climb over more of the middle arc. Shift the west approach near (−1150,470) along the valley contour before joining the climb. These are local changes to test. No sufficient minimum layout change has been established.

## Formula for a future port

Use the script's constants and station order. E(a,b,x) is S1 cubic ease, with reversed endpoints allowed. Angles below are degrees except in trigonometric formulas.

1. Load full S1 terrain including angular ridges, spurs, city, valley and offshore. Before the valley return, mix its bed toward 44 − 18 E(−886,−874,x) with weight E(−946,−886,x) E(−814,−874,x) E(72,12,d). The 12 m physical ledge is the prescribed drop. All surrounding blend masks span at least 60 m. Call this complete height H. Outside the §7 rectangle return H.
2. Let O = (−1230,850), P(r,a) = O + r(cos a,sin a). Use the following parameter sets in A/B/C order.

|Parameter|A|B|C|
|---|---:|---:|---:|
|Entry angle e / start radius R|18 / 502|4.5 / 510|4.5 / 510|
|Entry waves / amplitude|3 / 2.9|2 / 2.5|2 / 2.5|
|Outer end radius U / south angle b|300 / 90|300 / 96|288 / 101|
|Outer ripple amplitude|0|2.65|2.05|
|Design y at four turn midpoints|26,141,207,256|35,121,201,256|31,116,196,256|
|Spline sigma / prior / transverse factor|36 / 3 / 0|50 / 3 / 0|39 / 2 / 0.48|
|Pad ease width|90|99|84|
|East / north / south full-weight boundaries|−991 / 548 / 1000|−960 / 545 / 1048|−960 / 538 / 1050|
|Vista radial start / angular starts (rad)|275 / 0.66−125/275 / 1.44+125/275|275 / 0.36 / 1.78|330 / 0.46 / 1.68|

3. For (X,Z) = P(R,e), L = Z−700, t in [0,1], z = 700+Lt. Entry x = −735 + (X+735)t²(3−2t) − tan(e)Lt²(t−1) + amplitude × (1−cos(2π waves t)). Use ceil(2L) intervals. Each turn starting at polar radius r, angle a with turn radius q has centre P(r−q,a), start angle a and signed sweep ±π. In driving order use +16 at entry, −(U−244)/2 at −97°, +28 at b and −40 at −180°. Sample ceil(πq) intervals.
4. Between turns interpolate (R−32,e) → (U,−97°), (244,−97°) → (195,b), (139,b) → (80,−180°). Angle is linear, radial fraction t²(3−2t). Only on B/C outer arcs use t³(4−3t) and add amplitude × (1−cos(16πt)) to radius. Use ceil(start radius × absolute angle span in radians + absolute radial change) intervals. Interpolate design y linearly in cumulative chord distance through I5 ground, the four midpoint targets and the 256 m endpoint.
5. G = 274 − 0.42 distance to O. At each 12 m node N accumulate stations p with x ≤ −725 within 120 m. Weight w = incoming chord length × exp(−distance²/(2 sigma²)) × E(120,60,distance). Store sum(w × [design y − G(p) − transverse factor × (G(N)−G(p))]) / (prior + sum(w)). Empty nodes are zero. Tensor interpolate the residual with cubic B-spline weights [(1−t)³,4−6t²+3t³,1+3t+3t²−3t³,t³]/6 on floor−1 through floor+2 for each fractional lattice coordinate.
6. Set T = −S(−256,−G−residual). For d = a−b, S(a,b) equals a above d = 20, b below −20 and (a+b)/2 + 5 + d²/80 between. In summit, north, south order mix T toward the pad level by E(r+width,r,|dx|) E(r+width,r,|dz|). Centres are O, P((U+244)/2,−97°), P(167,b). Half-sizes are 45,30,30 and levels are the summit, north and south targets respectively.
7. With polar coordinates (ρ,θ) about (−1120,720) and the three Vista parameters (v,l,u), V = E(v,410,ρ) E(700,640,ρ) E(l,0.66,θ) E(u,1.44,θ). Return H + (T−H) E(−1450,−1370,x) E(−845,east,x) E(460,north,z) E(1282,south,z) (1−V). This final mask explains A's south pad variation.

## Ridge and measurement details

- From F3/I9 (−1420,−200) the west approach follows (−1420,100), (−1445,360), (−1340,417), then the variant's approachControls in the script, a tangent run-in of 85/60/60 m and the first outer station at x ≤ −1140/−1190/−1240. Fillets use radius 32. The north branch runs from I9 through (−1350,−490), (−1290,−690), (−1380,−930), quarry (−1160,−1000), overlook approach (−920,−1090) to F2 (−640,−1180) with radius 40. Intermediate controls are design choices.
- Refit the driveable deck on the complete surface. Each station permits [higher edge − allowance, lower edge + allowance], with 4 m ordinary and 5 m pad allowances. Propagate both bounds from both ends at 0.12 per chord metre. Compute the minimum common excess required to intersect the fixed endpoint grade bounds and take the midpoint of that expanded intersection. Score actual edges against the original limits. The design profile shapes the flank once. The final fitted profile is measured independently. Pin the ridge approach to the fitted tie and assert identical coordinates and heights thereafter.
- As in #424, use land nodes in x −1450…−845, z 460…1282 on the 4 m S1 grid. Count 16 m² per node. Test all four cardinal steps including low ground. Slopes and cliff share count heights above 20 m with x ≤ −1370 flagged. At 1 m spacing measure pad ranges including boundaries and maximum absolute Hessian eigenvalue in each surrounding transition square outside its pad. Protection uses the full ±1664 grid, Vista sector 410…640 and 0.66…1.44 rad, Hill Park radius 170 at (−620,560), suburbs through z = 220, north through 400 excluding the ledge edit and east from z = 460. Sample the −845 line every 4 m, source (−1080,380) and ledge at z = 362.
- Mean grade sums absolute changes. Numerical grade tolerance is 1e−8 percentage points. Check unwrapped heading range in station-started 120 m windows and fall runs within 12° of either gradient direction. Use 4 m centred gradients every metre to ±25 m, flag walls where slope exceeds 0.55 within ±20 m. Refill S1's Float32 grid and compare its real heightAt and vertical Cannon Trimesh hits to the analytic surface at half-integer cell centres in the union of station half-width discs. Shared samples count per route. These are sampled gates. Junction overlap before the exact tie, continuous extrema, runtime cost and device behaviour remain unverified.

## Figures

North up. Gold traces I5 to the summit, cyan the ridge, white squares the pads, dashed white the east boundary. Contours are 20 m apart and scale bars span 300 m. Sections from left to right show the north turn, a middle arc station and the south turn. Each panel spans ±25 m on both axes with 5 m grid lines. Gold is the horizontal deck, white the ground, blue fill and red cut. Positive offset follows (−sin heading, cos heading).

### A

![A contours and routes](horseshoe-A.png)

![A transverse sections](horseshoe-sections-A.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|1199.801|18.000|131.986|140.987|141.000|
|1627.926|15.000|176.330|179.540|173.120|
|2006.171|18.000|202.036|205.794|205.759|

### B

![B contours and routes](horseshoe-B.png)

![B transverse sections](horseshoe-sections-B.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|1048.214|18.000|121.407|121.004|121.000|
|1489.030|15.000|164.603|168.139|161.066|
|1877.507|18.000|201.417|201.000|200.981|

### C

![C contours and routes](horseshoe-C.png)

![C transverse sections](horseshoe-sections-C.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|1031.805|18.000|116.000|116.000|116.000|
|1476.829|15.000|159.558|161.660|157.457|
|1870.779|18.000|199.433|196.000|195.991|
