# Mount Cresta · T-032 L1 S2a-0d

## Feasibility before terrain

**All three frozen summit decks pass the profile check. All three fail the full terrain and road checks. Stop before S2a-1.** The input to the surface fit now stays within 6 m. Where the envelope preserves the old ground, even a perfect match to the radial reference can miss the actual road edges.

|Design|Max abs(y−G) ≤6|Max fit input ≤8|Spline control bound|Peak grade ≤12%|Mean ≤10%|Length m|Result|
|---|---:|---:|---:|---:|---:|---:|---|
|D1|4.82415|4.82415|3.93876|12.000%|9.527%|2266.09|PASS|
|D2|5.63407|5.63407|4.29532|12.000%|8.891%|2428.14|PASS|
|D3|5.73817|5.73817|4.74295|12.000%|8.787%|2457.06|PASS|

Positive inward progress is −dr/ds. Each leg must stay within 0.15–0.26. All first legs also meet that interval. Circular returns are reported separately because their tangents rotate across the fall line. The 6 m deviation and grade checks include every return. End columns give the value at chainage s. The initial values for all routes are s = 0, r = 517.228, deck = 40.105 and G = 43.497 m.

|Part|s|r|Inward min–max|Inward mean|Deck y|G|Max abs(y−G)|
|---|---:|---:|---:|---:|---:|---:|---:|
|D1 leg 1|707.05|344.00|0.2450–0.2450|0.2450|124.952|121.450|3.502|
|D1 pin 1|746.75|314.91|0.2603–0.9999|0.7327|129.716|134.539|4.824|
|D1 leg 2|1496.71|198.00|0.1530–0.2446|0.1559|191.290|187.150|4.823|
|D1 pin 2|1539.23|168.35|0.1681–0.9999|0.6973|196.347|200.491|4.164|
|D1 leg 3|2097.09|83.00|0.1530–0.1530|0.1530|243.037|238.900|4.144|
|D1 pin 3|2139.60|53.35|0.1664–1.0000|0.6973|248.094|252.241|4.164|
|D1 leg 4|2266.09|34.00|0.1530–0.1530|0.1530|256.000|256.000|4.147|
|D2 leg 1|116.00|499.71|0.1510–0.1510|0.1510|54.025|51.380|3.392|
|D2 pin 1|158.57|470.06|0.1668–1.0000|0.6966|59.134|64.725|5.634|
|D2 leg 2|927.44|337.00|0.1511–0.1740|0.1731|128.749|124.600|5.590|
|D2 pin 2|969.31|307.46|0.1896–0.9999|0.7055|133.744|137.894|4.164|
|D2 leg 3|1676.19|198.00|0.1540–0.1739|0.1548|191.290|187.150|4.150|
|D2 pin 3|1718.67|168.36|0.1690–0.9999|0.6977|196.345|200.489|4.164|
|D2 leg 4|2259.96|85.00|0.1540–0.1540|0.1540|242.138|238.000|4.144|
|D2 pin 4|2302.44|55.36|0.1674–1.0000|0.6977|247.192|251.339|4.164|
|D2 leg 5|2428.14|36.00|0.1540–0.1540|0.1540|256.000|256.000|4.147|
|D3 leg 1|114.00|500.01|0.1510–0.1510|0.1510|53.785|51.244|3.392|
|D3 pin 1|156.57|470.36|0.1668–1.0000|0.6966|58.894|64.589|5.738|
|D3 leg 2|927.05|336.00|0.1511–0.1800|0.1744|129.181|125.050|5.694|
|D3 pin 2|969.35|306.39|0.1755–1.0000|0.7001|134.221|138.376|4.174|
|D3 leg 3|1685.24|198.00|0.1510–0.1600|0.1514|191.289|187.150|4.155|
|D3 pin 3|1727.82|168.34|0.1661–0.9999|0.6966|196.352|200.495|4.164|
|D3 leg 4|2286.38|84.00|0.1510–0.1510|0.1510|242.586|238.450|4.143|
|D3 pin 4|2328.96|54.34|0.1644–1.0000|0.6966|247.649|251.795|4.164|
|D3 leg 5|2457.06|35.00|0.1510–0.1510|0.1510|256.000|256.000|4.146|

The pad test uses 256 − 0.55(r − 45 − 30) as the minimum level and 3 m as the maximum offset. Actual flatness after blending is checked below.

|Design / bench|Radius|Level|Offset from G|Minimum|
|---|---:|---:|---:|---:|
|D1 north|329.457|127.994|0.000|116.049|
|D1 south|183.177|196.771|2.950|196.503|
|D2 north|322.229|131.247|0.000|120.024|
|D2 south|183.179|196.769|2.950|196.502|
|D3 north|317.522|133.365|0.000|122.613|
|D3 south|183.172|196.773|2.950|196.505|

### Reproduction

Run from the repository root with Node 24.22.3. Each command generates the corresponding tables and figures. The first JSON line precedes the terrain build. It contains span endpoints [s,r,y,G], measured rates and pad checks. The second gives the largest fit input and coefficient bound. Next come the survey, west/north/summit metrics, individual gates, three sections and pairs of accuracy and [x,y,z,width] records. Inspect the results even on exit code zero. The early exit rejects infeasible plans. Use --plan --stations to inspect all stations without building terrain.

```sh
for v in D1 D2 D3; do
  node tools/world2/mountain_horseshoe_d.mjs "$v" --plan --stations > "/tmp/$v-plan.jsonl"
  node tools/world2/mountain_horseshoe_d.mjs "$v" > "/tmp/$v.jsonl"
done
```

Baseline from #426 at c145f01, run in an isolated copy using identical S1 modules. C reproduced the 12.7276 m step, 0.20872/m pad curvature and 8.735 m summit ordinary edge difference in MOUNTAIN-REPORT-3.md.

```sh
base=$(mktemp -d)
mkdir -p "$base/tools/world2"
ln -s "$PWD/js" "$PWD/libs" "$base/"
git show c145f01:tools/world2/mountain_horseshoe.mjs > "$base/tools/world2/mountain_horseshoe.mjs"
node "$base/tools/world2/mountain_horseshoe.mjs" C > /tmp/reproduced
```

One tuning pass each. D1 reduced the first radial rate and moved both bends to meet deviation and bench constraints. D2 added an I5 return, then lengthened that approach for grade headroom. D3 tested a slow start, then brought the whole first leg inside the rate interval, biased the target locally and widened the north and Vista transitions. Only final parameters are scored. Measurements below use metres unless marked. **Bold** includes the signed difference from the threshold, in percentage points for percentages.

## Ground

|Metric|Limit|D1|D2|D3|
|---|---:|---:|---:|---:|
|Peak on summit pad|≥255|256.0|256.0|256.0|
|Area >100 m, km²|≥0.27|0.320224|0.318000|0.314240|
|Area >150 m, km²|—|0.204000|0.201456|0.199408|
|Summit range|≤1.5|0.4539|1.4505|**2.2973 (+0.7973)**|
|North range|≤1.5|**2.732 (+1.232)**|0.000|0.025|
|South range|≤1.5|0.000|0.000|0.023|
|Pad curvature, 1/m|≤0.05|**0.13079 (+0.08079)**|**0.08574 (+0.03574)**|**0.07849 (+0.02849)**|
|Unflagged 4 m step|≤2.4|**10.4545 (+8.0545)**|**8.9266 (+6.5266)**|**8.8772 (+6.4772)**|
|Bad step stations|≤0|**7008 (+7008)**|**6772 (+6772)**|**6720 (+6720)**|
|West cliff %|≤20|9.002|9.005|9.026|
|Slope median|—|0.4520|0.4504|0.4518|
|Slope p90|—|1.0296|1.0198|1.0166|
|Unflagged gradient >0.6, %|—|30.75|29.35|29.45|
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

All ordinary decks are 15 m wide and all returns 18 m. The smallest measured return exceeds 151°. The west route includes its shared ascent. The north route is identical across variants. The ridge mean uses the previous 8% check conservatively. The 0.50 cross-slope check from #424 is retained separately from the wall test.

### I5 to summit

|Metric|Limit|D1|D2|D3|
|---|---:|---:|---:|---:|
|Length (2,000–3,200)|—|2266.09|2428.14|2457.06|
|Sinuosity|≥2.2|4.672|5.000|5.047|
|Min heading span / 120 m, °|≥12|13.27|15.06|15.05|
|Turns ≥150°|≥3|3|4|4|
|Ordinary radius|≥30|34.41|36.43|35.41|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤10|9.527|8.891|8.787|
|Ordinary left|≤4|**29.038 (+25.038)**|**18.928 (+14.928)**|**17.347 (+13.347)**|
|Ordinary right|≤4|**18.215 (+14.215)**|**18.675 (+14.675)**|**18.340 (+14.340)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**9.992 (+4.992)**|**14.039 (+9.039)**|**13.683 (+8.683)**|
|Pad right|≤5|**10.552 (+5.552)**|**19.746 (+14.746)**|**19.406 (+14.406)**|
|Peak transverse slope|≤0.50|**1.1615 (+0.6615)**|**1.1847 (+0.6847)**|**1.0862 (+0.5862)**|
|Wall %|≤15|**41.726 (+26.726)**|**37.004 (+22.004)**|**37.927 (+22.927)**|
|Fall-line run|≤60|6.78|6.44|5.94|
|Corridor samples|—|34594|37173|37616|
|heightAt|≤0.10|0.09954|**0.11783 (+0.01783)**|0.09328|
|Cannon hit|≤0.15|0.10304|0.12866|0.10289|
|Missed rays|≤0|0|0|0|

### I9 west ridge to summit

|Metric|Limit|D1|D2|D3|
|---|---:|---:|---:|---:|
|Length|—|2614.79|2647.33|2642.31|
|Ordinary radius|≥30|30.00|30.00|30.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|7.874|7.777|7.792|
|Ordinary left|≤4|**39.938 (+35.938)**|**35.453 (+31.453)**|**33.756 (+29.756)**|
|Ordinary right|≤4|**44.214 (+40.214)**|**39.434 (+35.434)**|**38.591 (+34.591)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**9.992 (+4.992)**|**10.665 (+5.665)**|**10.388 (+5.388)**|
|Pad right|≤5|**10.552 (+5.552)**|**10.129 (+5.129)**|**11.268 (+6.268)**|
|Peak transverse slope|≤0.50|**1.1341 (+0.6341)**|**1.1666 (+0.6666)**|**1.1129 (+0.6129)**|
|Wall %|≤15|**28.379 (+13.379)**|**25.161 (+10.161)**|**25.988 (+10.988)**|
|Fall-line run|≤60|11.78|9.83|9.98|
|Corridor samples|—|39519|40003|39937|
|heightAt|≤0.10|0.09338|**0.11783 (+0.01783)**|0.09328|
|Cannon hit|≤0.15|0.10304|0.12866|0.10289|
|Missed rays|≤0|0|0|0|

### I9 to F2

|Metric|Limit|D1|D2|D3|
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

## Where the fit fails

The fit uses only summit design deviations and bench offsets. The cubic spline cannot exceed the largest control magnitude because its weights are nonnegative and sum to one. The pad shapes and the compulsory blend back into S1 can move the final surface considerably farther from the reference. No subsequent terrain fit consumes those errors. The west and north profile checks measure required cut against the finished terrain and do not alter it.

|Design|Largest summit centre error|At x,z|Deck|G|Final ground|Largest centre error on unchanged ground|
|---|---:|---|---:|---:|---:|---:|
|D1|24.389|-1124.09, 463.44|97.129|95.888|72.740|2.955|
|D2|16.813|-734.13, 823.06|54.976|52.779|38.163|16.813|
|D3|16.465|-733.94, 821.08|54.736|52.643|38.271|16.465|

**D3 entry conflict.** At the station above, both edges lie east of −845 on unchanged S1. The 6 m profile gate puts the deck at or above 46.643 m. The two edge ceilings with 5 m fill are 46.315 and 40.392 m. Even without a grade constraint these intervals miss by at least 6.251 m. The symmetric chord gives the exact tangent here because the station is inside an equally subdivided circle.

```sh
node --input-type=module <<'EOF'
import {readFileSync} from 'node:fs';
import {baseHeightFn as h} from './js/world2/terrain.js';
const d=readFileSync('/tmp/D3.jsonl','utf8').trim().split('\n').map(JSON.parse);
const {x,z,reference}=d[2].outside,P=d.at(-1).polyline;
const i=P.findIndex(p=>p[0]===x&&p[2]===z);
const dx=P[i+1][0]-P[i-1][0],dz=P[i+1][2]-P[i-1][2];
const r=9/Math.hypot(dx,dz);
console.log(reference-6,h(x-dz*r,z+dx*r)+5,h(x+dz*r,z-dx*r)+5);
EOF
```

**Smallest changes to test next.** Move the I5 return onto higher ground, requiring the two full-S1 edge intervals to intersect the profile interval before any terrain build. D1 avoids that return but needs to stay farther south at the north mask near (−1124,463). On the west approach, move the low crossing near (−1173,422) up the existing contour and allow more distance before the fixed tie. Apply the same edge-interval test there. These changes address cut, transverse slope and wall share together. Keep the north branch. D2's northern lookup miss merits D3's wider north transition. D1's north bench needs to clear the north mask, and D3's summit needs protection from the last bench blend. The worst D3 step near (−1080,1060) and curvature near (−1078,1031) sit in the combined south and Vista transitions. Spread that descent farther uphill outside the pads. No sufficient minimum relocation has been established. The tables above give the excesses for each gate.

## Reproduction formula for a future port

**Plan.** Use O = (−1230,850), initial vector (495,−150) from O, angles in radians and cumulative chord distance s. The radial target G is 256 on the summit core r ≤ 45 and 276.25 − 0.45r elsewhere. The baked candidate uses the smooth cap below. The first and last design heights are full S1 at I5 and 256. Parameters follow the script's configs.

|Design|I5 feeder length|North entry r|North pin rate|Inner leg rate|South entry r|Top entry r|End r|
|---|---:|---:|---:|---:|---:|---:|---:|
|D1|none|344|0.245|0.153|198|83|34|
|D2|116|337|0.174|0.154|198|85|36|
|D3|114|336|0.160|0.151|198|84|35|

1. D1 starts with angle direction σ = −1. D2/D3 start σ = +1, with an extra leg of radial loss 0.151 times the feeder length and a return at rate 0.151. Then drive to the north, south, top and end radii in order, turning at each except the last. For each leg take ceil(2 × radial loss / terminal rate) equal radius intervals. For radial decrement Δ, advance angle by σΔ sqrt(1−p²)/(p r) at midpoint radius and rate p. Heading at the station is angle + σ acos(−p).
2. Over the first 10 m of radial loss interpolate the previous pin rate linearly to the leg's cruise rate. Start at cruise for the first leg. North cruise equals the north pin rate except D3, which cruises at 0.18 and tapers linearly from r = 393 to its north pin rate. All subsequent legs cruise at the inner rate. For q = sqrt(1−p²), ordinary curvature magnitude is abs(q/r + p(dp/d radial loss)/q).
3. At each return use R = 15, α = acos(p), m = entry radius − R sin α. In the frame of the entry radial vector use coordinates (m + R cos a, σR(sin a − p)) for a from π/2 − α through π/2 + α over 2 ceil(2Rα) intervals. Exit radius is m − R sin α. Reverse σ. North and south 60 m square benches centre at local (m,0), with a further +4 m world z on D3 north. Use G at the actual centre plus 0 north or 2.95 south. The latter offset satisfies the reach bound at the selected radius.
4. E(a,b,x) is the clamped cubic 3t²−2t³ with t = (x−a)/(b−a), including reversed endpoints. Target T = G except D3, where T = G − 1.55 [1−E(180,300,s)+E(470,620,s)E(940,770,s)]. Take the midpoint of the upper envelope of T(j)−0.12 abs(s−sⱼ) and lower envelope of T(j)+0.12 abs(s−sⱼ) over all stations j. Project that midpoint into the intersection of both fixed endpoint grade intervals. Freeze the result y before loading the candidate surface. The hard bounds here apply only to the deck calculation.

**Terrain.** Use all S1 spurs, city mask, valley, offshore and ridges. Before the valley return mix the Palma bed toward 44 − 18 E(−886,−874,x) by E(−946,−886,x) E(−814,−874,x) E(72,12,d) using S1 valley distance d. This is the prescribed 12 m ledge with 60 m surroundings. Call the complete result H.

1. At every 10 m lattice node collect design stations with incoming chord ds and planar distance d < 90. Use w = ds exp(−0.5(d/18)²) E(90,30,d). Store sum(w(y−G))/(1+sum(w)), zero on empty nodes. Tensor interpolate the correction F with cubic B-spline weights [(1−t)³,4−6t²+3t³,1+3t+3t²−3t³,t³]/6 from floor−1 through floor+2 for each fractional lattice coordinate.
2. For d = a−b define S(a,b) as a for d ≥ 20, b for d ≤ −20 and (a+b)/2 + 5 + d²/80 inside. Start with Y = −S(−256,−(276.25−0.45r+F)). In summit, north, south order mix Y toward the pad level with weight E(b+w,b,abs(dx)) E(b+w,b,abs(dz)), using half-size b = 45,30,30 and width w below. The 90 m square summit is centred on O at 256 m.
3. For polar coordinates ρ,θ about (−1120,720) use Vista weight V = E(v,410,ρ) E(700,640,ρ) E(l,0.66,θ) E(u,1.44,θ). Final height is H + (Y−H) E(−1450,−1390,x) E(−845,east,x) E(460,north,z) E(1282,south,z) (1−V). Outside the envelope return H.

|Design|w|v|l|u|east|north|south|
|---|---:|---:|---:|---:|---:|---:|---:|
|D1|88|330|0.46|1.68|−940|520|1045|
|D2|75|305|0.42|1.68|−905|520|1030|
|D3|80|302|0.40|1.90|−905|530|1030|

## Ridge and measurement details

- The third JSON record gives westControls and tie [x,z,y,s]. From F3/I9 use 30 m fillets, joining the first outer station at x ≤ −1300 in D1 or −1325 in D2. D3 joins at the outer leg's end. Assert identical x,z,y along the shared climb. The 40 m fillet north branch follows I9 (−1420,−200), (−1350,−490), (−1290,−690), (−1380,−930), quarry (−1160,−1000), overlook approach (−920,−1090), F2 (−640,−1180). Intermediate controls are design choices.
- For the two ridge approaches only, propagate edge intervals [higher edge − allowance, lower edge + allowance] in both directions at 12% per chord metre. Use the midpoint after the smallest common interval expansion consistent with fixed ends, scoring against the original allowances. Keep the summit deck unchanged.
- As in #424, use land nodes in x −1450…−845, z 460…1282 on the 4 m S1 grid. Count 16 m² per node. Test all four cardinal steps including low ground. Slopes and cliff share count heights above 20 m with x ≤ −1370 flagged. At 1 m spacing measure pad ranges including boundaries and maximum absolute Hessian eigenvalue in each surrounding transition square outside its pad. Protection uses the full ±1664 grid, Vista sector 410…640 and 0.66…1.44 rad, Hill Park radius 170 at (−620,560), suburbs through z = 220, north through 400 excluding the ledge edit and east from z = 460. Sample the −845 line every 4 m, source (−1080,380) and ledge at z = 362.
- Mean grade sums absolute changes. Numerical grade tolerance is 1e−8 percentage points. Check unwrapped heading range in station-started 120 m windows and fall runs within 12° of either gradient direction. Use 4 m centred gradients every metre to ±25 m, flag walls where slope exceeds 0.55 within ±20 m. Refill S1's Float32 grid and compare its real heightAt and vertical Cannon Trimesh hits to the analytic surface at half-integer cell centres in the union of station half-width discs. Shared samples count per route. These are sampled gates. Junction overlap before the exact tie, continuous extrema, runtime cost and device behaviour remain unverified.

## Figures

North up. Gold traces I5 to the summit, cyan the ridge, white squares the pads, dashed white the east boundary. Contours are 20 m apart and scale bars span 300 m. Sections from left to right show the north turn, a middle arc station and the south turn. Each panel spans ±25 m on both axes with 5 m grid lines. Gold is the horizontal deck, white the ground, blue fill and red cut. Positive offset follows (−sin heading, cos heading).

### D1

![D1 contours and routes](horseshoe-D1.png)

![D1 transverse sections](horseshoe-sections-D1.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|726.902|18.000|127.334|127.994|127.994|
|1115.389|15.000|160.896|164.230|157.560|
|1517.970|18.000|193.817|196.771|196.771|

### D2

![D2 contours and routes](horseshoe-D2.png)

![D2 transverse sections](horseshoe-sections-D2.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|948.373|18.000|131.246|131.247|131.247|
|1321.309|15.000|162.557|165.890|159.221|
|1697.432|18.000|193.816|196.769|196.769|

### D3

![D3 contours and routes](horseshoe-D3.png)

![D3 transverse sections](horseshoe-sections-D3.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|948.197|18.000|131.701|133.365|133.365|
|1326.345|15.000|162.763|166.098|159.426|
|1706.528|18.000|193.819|196.773|196.773|
