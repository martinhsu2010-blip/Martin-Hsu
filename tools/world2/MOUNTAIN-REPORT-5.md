# Mount Cresta · T-032 L1 S2a-0e

## Failure map · E2

**Stop before S2a-1.** The I5 centre and both edges pass in all three variants. Failures continue along the route, including the shared climb. E2 retains the corridor accuracy limits and all three flat pads, so it is the most useful case for diagnosis.

The first and last chainages bound each group and can include gaps. The road run tables below separate every gap. Terrain s is the nearest sampled summit station, including for cells far off the road. L and R are absolute edge deviations. Wall rows show stations that require walls at gradient >0.55. The binding share is 15% of route length. Peak coordinates are the offending samples, including transverse offsets.

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|cross ≤0.5|1|215|196.5–303.5|-886.1, 499.3|0.60337|+0.10337|
|summit|entry|wall ≤0.55|1|161|218.0–298.0|-877.2, 501.1|0.58745|+0.03745|
|summit|mid-route|cross ≤0.5|5|2558|304.0–2307.9|-1097.5, 1056.9|1.44728|+0.94728|
|summit|mid-route|L ≤4|7|1789|382.5–2224.0|-1231.7, 413.5|25.90570|+21.90570|
|summit|mid-route|R ≤4|9|2350|307.0–2307.9|-1169.1, 417.3|20.41788|+16.41788|
|summit|mid-route|wall ≤0.55|7|2276|325.5–2307.9|-1099.5, 1052.4|1.38856|+0.83856|
|summit|hairpin pad|cross ≤0.5|3|73|805.8–2416.1|-1369.1, 523.3|1.09547|+0.59547|
|summit|hairpin pad|L ≤5|4|130|805.8–2444.2|-1368.3, 528.3|18.48380|+13.48380|
|summit|hairpin pad|L ≤4|1|62|1795.4–1825.9|-1205.6, 1046.0|8.39717|+4.39717|
|summit|hairpin pad|R ≤5|3|115|805.8–2444.2|-1297.9, 815.6|11.12321|+6.12321|
|summit|hairpin pad|R ≤4|1|62|1795.4–1825.9|-1206.3, 1061.0|8.39722|+4.39722|
|summit|hairpin pad|wall ≤0.55|2|111|805.8–2417.1|-1368.9, 524.3|1.13561|+0.58561|
|summit|summit area|cross ≤0.5|1|188|2308.4–2401.9|-1290.9, 748.2|0.75651|+0.25651|
|summit|summit area|L ≤4|2|235|2334.9–2494.0|-1298.2, 780.4|8.98781|+4.98781|
|summit|summit area|R ≤4|2|281|2308.4–2490.5|-1283.6, 786.2|14.71351|+10.71351|
|summit|summit area|wall ≤0.55|1|188|2308.4–2401.9|-1282.4, 748.2|0.79077|+0.24077|
|west|mid-route|cross ≤0.5|4|2052|751.8–2357.3|-1097.5, 1056.9|1.44728|+0.94728|
|west|mid-route|L ≤4|7|1552|253.4–2273.3|-1296.2, 374.5|38.73314|+34.73314|
|west|mid-route|R ≤4|8|2130|207.5–2357.3|-1291.0, 360.0|43.19995|+39.19995|
|west|mid-route|wall ≤0.55|5|1983|757.7–2357.3|-1099.5, 1052.4|1.38856|+0.83856|
|west|hairpin pad|cross ≤0.5|3|73|855.2–2465.5|-1369.1, 523.3|1.09547|+0.59547|
|west|hairpin pad|L ≤5|4|130|855.2–2493.5|-1368.3, 528.3|18.48380|+13.48380|
|west|hairpin pad|L ≤4|1|62|1844.7–1875.2|-1205.6, 1046.0|8.39717|+4.39717|
|west|hairpin pad|R ≤5|3|115|855.2–2493.5|-1297.9, 815.6|11.12321|+6.12321|
|west|hairpin pad|R ≤4|1|62|1844.7–1875.2|-1206.3, 1061.0|8.39722|+4.39722|
|west|hairpin pad|wall ≤0.55|2|111|855.2–2466.5|-1368.9, 524.3|1.13561|+0.58561|
|west|summit area|cross ≤0.5|1|188|2357.8–2451.2|-1290.9, 748.2|0.75651|+0.25651|
|west|summit area|L ≤4|2|235|2384.2–2543.4|-1298.2, 780.4|8.98781|+4.98781|
|west|summit area|R ≤4|2|281|2357.8–2539.9|-1283.6, 786.2|14.71351|+10.71351|
|west|summit area|wall ≤0.55|1|188|2357.8–2451.2|-1282.4, 748.2|0.79077|+0.24077|
|terrain|entry|step ≤2.4|45|529|0.0–1404.5|-904.0, 732.0|2.75389|+0.35389|
|terrain|mid-route|curvature ≤0.05|93|1739|1758.9–2423.0|-1227.7, 974.1|0.07298|+0.02298|
|terrain|mid-route|step ≤2.4|377|6935|341.0–2430.4|-1204.0, 1116.0|6.17927|+3.77927|
|terrain|summit area|step ≤2.4|68|331|1863.3–2432.4|-1212.0, 948.0|5.02112|+2.62112|

### Reproduce the complete map

Run at the repository root with Node 24.22.3. These commands generate every number and figure in this report. The quick preflight ends before candidate terrain construction.

```sh
for v in E1 E2 E3; do
  node tools/world2/mountain_horseshoe_e.mjs "$v" --plan > "/tmp/$v-plan.jsonl"
  node tools/world2/mountain_horseshoe_e.mjs "$v" > "/tmp/$v.jsonl"
done
```

The first three records contain feasibility and all original entry samples on Summit Road and the north branch. Each row lists s, x, z, width, deck, original centre c and original left/right l,r. The west approach never crosses the entry boundary. The remaining records give residuals, survey and gates, three sections, accuracy and exported polylines, then one failure record per contiguous range. A failed preflight exits early. Full survey failures are data, so inspect the gates and accuracy flags.

Each failure has a route (south means west ridge), zone, gate, limit, inclusive chainage bounds, start and end coordinates, peak and all points. Point fields are [s, station/cell x, station/cell z, value, signed offset, measured x, measured z]. Grid runs group adjacent x samples at fixed z, including isolated cells. Curvature uses each pad's own lattice. Lookup and collider points use the nearest station on their own route. For example, print every E2 range including **all** cell coordinates and station offsets with the following command. Change the filename for E1 or E3.

```sh
node --input-type=module <<'EOF'
import {readFileSync} from 'node:fs';
for(const line of readFileSync('/tmp/E2.jsonl','utf8').trim().split('\n')) {
  const f=JSON.parse(line).failure;
  if(f) console.log(JSON.stringify([f.route,f.area,f.gate,f.from,f.to,f.start,f.end,f.points]));
}
EOF
```

Classify x > −905 first, then a hairpin station, a cell within 9 m of a nearest hairpin station or either bench square, then the summit within radius 100 m. All other points are mid-route. A zone label never changes the edge allowance, which follows actual deck width.

## Gate tables

**Bold** values fail. Signed differences are relative to each threshold, in percentage points for percentages. All distances and elevations are metres unless marked. No gate was relaxed.

### Entry and feasibility

|Design|Entry samples|Last s|Max centre ≤3|Max L ≤4|Max R ≤4|Max abs(y−G) ≤6|Fit input ≤8|Spline bound|Preflight|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
|E1|604|301.50|0.32123|3.95690|3.95690|4.16395|4.16395|3.89854|PASS|
|E2|608|303.50|0.39269|3.89931|3.89931|4.16385|4.16385|3.81959|PASS|
|E3|604|301.50|0.29417|3.97084|3.97084|4.16394|4.16394|3.87084|PASS|

All hairpins lie at x ≤ −905. The common north branch also passes, with 280 entry samples and maximum centre / L / R differences 0.71824 / 3.18135 / 2.45714. There are no 18 m entry pads. The summit deck is frozen before the terrain build. Only the initial contour-following portion of leg 1 uses the low-start exception in S2a-0d. Each whole leg averages 0.15–0.26 inward progress. The JSON includes the low-start minimum and the post-ramp minimum separately.

|Design|First leg mean|Post-ramp minimum|Max rate on legs|North bench level / minimum|South bench level / minimum|Min turn °|
|---|---:|---:|---:|---:|---:|---:|
|E1|0.16693|0.25400|0.25400|140.457 / 131.280|196.771 / 196.503|150.565|
|E2|0.16046|0.24500|0.24500|150.868 / 144.005|195.863 / 195.394|151.629|
|E3|0.16741|0.25100|0.25100|129.889 / 118.365|196.317 / 195.949|150.920|

### Terrain

|Metric|Limit|E1|E2|E3|
|---|---:|---:|---:|---:|
|Peak on summit pad|≥255|256.0|256.0|256.0|
|Area >100 m, km²|≥0.27|0.311568|0.313312|0.311376|
|Area >150 m, km²|—|0.199888|0.206432|0.201040|
|Summit range|≤1.5|0.0000|0.0000|0.0000|
|North range|≤1.5|0.000|0.000|0.000|
|South range|≤1.5|0.000|0.000|**10.059 (+8.559)**|
|Pad curvature, 1/m|≤0.05|**0.07744 (+0.02744)**|**0.07298 (+0.02298)**|**0.07307 (+0.02307)**|
|Unflagged 4 m step|≤2.4|**6.6039 (+4.2039)**|**6.1793 (+3.7793)**|**6.2936 (+3.8936)**|
|Bad step stations|≤0|**6795 (+6795)**|**7795 (+7795)**|**7269 (+7269)**|
|West cliff %|≤20|9.021|9.003|9.021|
|Slope median|—|0.4563|0.4917|0.4738|
|Slope p90|—|1.0655|1.0592|1.0226|
|Unflagged gradient >0.6, %|—|32.63|37.34|35.77|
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

All ordinary decks are 15 m wide and all returns 18 m. The smallest measured return exceeds 150°. The west route includes its shared ascent. The north route is identical across variants. The ridge mean uses the previous 8% check conservatively. The 0.50 cross-slope check from #424 is retained separately from the wall test.

### I5 to summit

|Metric|Limit|E1|E2|E3|
|---|---:|---:|---:|---:|
|Length (2,000–3,200)|—|2618.32|2565.32|2575.94|
|Sinuosity|≥2.2|5.381|5.316|5.332|
|Min heading span / 120 m, °|≥12|13.17|13.30|13.31|
|Turns ≥150°|≥3|3|3|3|
|Ordinary radius|≥30|34.41|36.47|35.43|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤10|8.255|8.441|8.388|
|Ordinary left|≤4|**26.365 (+22.365)**|**25.906 (+21.906)**|**26.145 (+22.145)**|
|Ordinary right|≤4|**21.476 (+17.476)**|**20.418 (+16.418)**|**28.106 (+24.106)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**25.643 (+20.643)**|**18.484 (+13.484)**|**17.359 (+12.359)**|
|Pad right|≤5|**9.535 (+4.535)**|**11.123 (+6.123)**|**18.534 (+13.534)**|
|Peak transverse slope|≤0.50|**1.5709 (+1.0709)**|**1.4473 (+0.9473)**|**1.4147 (+0.9147)**|
|Wall %|≤15|**52.916 (+37.916)**|**52.803 (+37.803)**|**55.307 (+40.307)**|
|Fall-line run|≤60|14.99|12.50|9.97|
|Corridor samples|—|39871|39090|39241|
|heightAt|≤0.10|**0.17620 (+0.07620)**|0.07030|**0.22948 (+0.12948)**|
|Cannon hit|≤0.15|**0.17238 (+0.02238)**|0.12351|**0.23576 (+0.08576)**|
|Missed rays|≤0|0|0|0|

### I9 west ridge to summit

|Metric|Limit|E1|E2|E3|
|---|---:|---:|---:|---:|
|Length|—|2672.41|2614.67|2685.73|
|Ordinary radius|≥30|30.00|30.00|30.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|7.704|7.874|7.666|
|Ordinary left|≤4|**41.102 (+37.102)**|**38.733 (+34.733)**|**42.081 (+38.081)**|
|Ordinary right|≤4|**45.569 (+41.569)**|**43.200 (+39.200)**|**46.311 (+42.311)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**25.643 (+20.643)**|**18.484 (+13.484)**|**17.359 (+12.359)**|
|Pad right|≤5|**9.535 (+4.535)**|**11.123 (+6.123)**|**18.534 (+13.534)**|
|Peak transverse slope|≤0.50|**1.5709 (+1.0709)**|**1.4473 (+0.9473)**|**1.4147 (+0.9147)**|
|Wall %|≤15|**42.612 (+27.612)**|**44.962 (+29.962)**|**43.862 (+28.862)**|
|Fall-line run|≤60|35.78|34.33|32.17|
|Corridor samples|—|40346|39484|40489|
|heightAt|≤0.10|**0.17620 (+0.07620)**|0.07030|**0.22948 (+0.12948)**|
|Cannon hit|≤0.15|**0.17238 (+0.02238)**|0.12351|**0.23576 (+0.08576)**|
|Missed rays|≤0|0|0|0|

### I9 to F2

|Metric|Limit|E1|E2|E3|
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

## Decision and smallest changes to test

**The entry rule is fixed. The failures are distributed.** E2 is the only variant that preserves both accuracy limits. No variant passes road or terrain. All three pass the north branch. The terrain masks preserve the existing ground east of −905, apart from the separately specified Palma bed. They also preserve the original ground north of z = 460. Crossing x = −905 alone does not guarantee the road is on the new cone.

**One step conflict is independent of the alignment.** The original ground drops from 134.78775 to 132.03678 m between (−900,732) and (−896,732). Both samples lie in the unchanged strip and outside the cliffs. This 2.75097 m step exceeds the limit by 0.35097 m. Even splitting the correction equally requires at least 0.17549 m change at one endpoint. Changing only the road cannot fix it. The following independent sample counts 463 failing eastward pairs in a subset of the fixed strip. The terrain table counts nodes with any of four offending neighbours, so the two counts differ.

```sh
node --input-type=module <<'JS'
import {baseHeightFn as h} from './js/world2/terrain.js';
let count=0,peak=0,worst;
for(let x=-900;x<=-848;x+=4) for(let z=464;z<=1280;z+=4) {
  const d=Math.abs(h(x,z)-h(x+4,z));
  if(d>2.4) count++;
  if(d>peak) { peak=d; worst=[x,z,h(x,z),h(x+4,z)]; }
}
console.log(count,peak,worst);
JS
```

The smallest scope decision to consider is permitting local smoothing of only the offending fixed-ground pairs, then rechecking all protected deltas and entry limits. No such change is applied here.

- **I5.** E2's entry cross slope exceeds 0.50 from s = 196.5 to 303.5. Wall flags occur at 218.0–298.0. Shift this short approach along the existing contour and include its 25 m transverse samples when testing new controls. Keep the original centre and edge tests.
- **Outer leg.** The worst E2 ordinary edge is 25.906 m at s = 636.90. Its sampled edge is (−1231.7,413.5), outside the north mask. At s = 608.91 the centre is 83.198 m over 60.339 m ground with G = 79.992 m. The lowest legal deck there is 73.992 m, still 13.653 m above ground. Extend the preflight interval test to every unchanged or partly masked station and move this arc south into the footprint. The mask cannot correct the existing alignment at these coordinates.
- **West approach.** The maximum edge difference is 43.200 m at west s = 667.44 near (−1295,366). Move the low dogleg onto higher ground and increase climb distance before the fixed join. The west and summit routes share all errors after that join. They are counted independently.
- **Returns and upper road.** The E2 north bench centre is (−1322,587), inland of the return near (−1386,510). The longer approach puts the north return farther out than D's approximate 330 m radius. The level test uses the bench's own radius. This offset leaves the turn off the flat bench and contributes to the 18.484 m edge mismatch. Move the north return toward the bench before fitting any correction. In the summit area the right edge still differs by 14.714 m. Move the final arc onto the plateau sooner or reshape its shoulder. Keep the E2 lookup blend as a starting point since E1 and E3 miss accuracy near the north return.
- **South transition.** The E2 worst 4 m step at (−1204,1116) exceeds the limit by 3.779 m. The largest pad curvature near (−1228,974) is 0.02298/m over. Spread the approach to the south bench over more of the flank and keep the steepest descent away from the transverse buffer near s = 1694.43. E3 also needs the south pad clear of the Vista fade. A lower wall share requires changes beyond the entry.

These are local hypotheses. No minimum sufficient change has been demonstrated. E1 and E2 used their tuning pass to widen the north and west transitions, move the north bench inside them and adjust the west approach. E2 also narrowed the angular part of the Vista blend. E3 spent its pass on the entry rate and turn placement after failing preflight. No further adjustments were made.

## Plan and terrain formula

Use the unmodified S1 baseHeightFn for entry sampling. Coordinates are (x,z), chainage is chord length, and angles are radians. O = (−1230,850). Start at I5 with polar vector (495,−150) and angle direction σ = −1. Write p for positive inward radial speed, q = sqrt(1−p²). The same G used in D is 256 for r ≤ 45 and 276.25 − 0.45r elsewhere. Use the smooth cap below for terrain.

|Design|Initial p|Hold|Ramp|Outer p|North entry r|Inner p|South entry r|Top entry r|End r|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|E1|0.012|268|34|0.254|385|0.153|198|83|34|
|E2|0.004|260|45|0.245|388|0.160|200|85|36|
|E3|0.014|272|30|0.251|381|0.156|199|84|35|

1. Hold the starting speed, then increase p linearly over the ramp distance to the outer value. Integrate at half-metre increments with midpoint p. Decrease r by 0.5p and θ by 0.5q/(r_old−0.25p). Continue the outer leg to the north entry radius. Drive successive legs to the south, top and end radii, turning at each except the last. Each radial segment uses ceil(2 × radial loss / terminal rate) equal radius intervals. For positive decrement Δ, advance θ by σΔq/r using midpoint radius and speed. On the leg after the north turn interpolate p from outer to inner linearly over the first 10 m of radial loss. Use θ + σ acos(−p) for heading and abs(q/r + (dp/ds)/q) for curvature.
2. All turns use R = 15, α = acos(p), m = entry radius − R sin α. In the frame of the entry radial vector use (m + R cos a, σR(sin a − p)) for a from π/2 − α through π/2 + α over 2 ceil(2Rα) intervals. Exit at radius m − R sin α and reverse σ. The 60 m square south bench is centred at local (m,0) of the south turn at G(m)+2.95. The north bench centre is (−1418+f,491+f) at G of its own radius. Both levels must reach 256 − 0.55(r_bench−75) or higher. The 90 m square summit at O has level 256.
3. Initialize each station's deck interval to G ±6. For x > −905 intersect with c ±3 and both original edge intervals at offsets ±width/2 along (−sin heading,cos heading). Allow ±4 ordinary or ±5 on turns. Pin endpoints to I5 ground and 256. Propagate lower bounds minus 0.12 times chord distance and upper bounds plus the same distance in both directions. Reject empty intersections. Freeze the midpoint of each propagated interval. Check width, grade, absolute mean, deviation and original ground differences independently. No fit to the finished terrain changes the summit profile.
4. E(a,b,x) is S1 clamped cubic ease, including reversed endpoints. Use the complete S1 function with its spurs, city mask, valley and offshore. Before the valley return, mix the Palma bed toward 44 − 18 E(−886,−874,x) with weight E(−946,−886,x) E(−814,−874,x) E(72,12,d) using valley distance d. Call the resulting terrain H.
5. On the 10 m lattice collect design stations at planar distance d < 90, with weight w = incoming chord × exp(−0.5(d/18)²) × E(90,30,d). Store sum(w(y−G))/(1+sum(w)), zero at empty nodes. Tensor interpolate the correction F using weights [(1−t)³,4−6t²+3t³,1+3t+3t²−3t³,t³]/6 from floor−1 through floor+2 for each fractional coordinate. Nonnegative weights summing to one bound F by the largest absolute control. Fit input is the largest absolute design residual, bench offset or control. No post-mask errors feed a second fit.
6. For d = a−b define S(a,b) as a for d ≥ 20, b for d ≤ −20 and (a+b)/2 + 5 + d²/80 inside. Start Y = −S(−256,−(276.25−0.45r+F)). In **north, south, summit** order mix Y toward the pad level by E(b+w,b,abs(dx)) E(b+w,b,abs(dz)), with half-sizes b = 30,30,45. Applying the summit last protects the plateau.
7. In polar coordinates ρ,θ about (−1120,720), V = E(v,410,ρ) E(700,640,ρ) E(0.4,0.66,θ) E(u,1.44,θ). Final height is H + (Y−H) E(−1450,−1450+f,x) E(−905,east,x) E(460,460+f,z) E(1282,1066,z) (1−V). Outside the mask return H.

|Design|w|east|v|u|f|
|---|---:|---:|---:|---:|---:|
|E1|70|−995|300|1.90|78|
|E2|80|−1015|285|1.72|96|
|E3|90|−1025|270|1.90|60|

## Ridge and measurement details

- Record five gives westControls and tie [x,z,y,s]. From F3/I9 use 30 m fillets, joining at the end of the outer leg. Assert identical x,z,y along the shared climb. The 40 m fillet north branch follows I9 (−1420,−200), (−1350,−490), (−1290,−690), (−1380,−930), quarry (−1160,−1000), overlook approach (−920,−1090), F2 (−640,−1180). Intermediate controls are design choices.
- For the ridge approaches only, propagate edge intervals in both directions at 12% per chord metre. Use the midpoint after the smallest common interval expansion consistent with fixed ends. Score original limits, including independent north entry constraints. Report failed flatness cells as the difference below the highest pad sample.
- As in #424, use land nodes in x −1450…−845, z 460…1282 on the 4 m S1 grid. Count 16 m² per node. Test all four cardinal steps including low ground. Slopes and cliff share count heights above 20 m with x ≤ −1370 flagged. At 1 m spacing measure pad ranges including boundaries and maximum absolute Hessian eigenvalue in each surrounding transition square outside its pad. Protection uses the full ±1664 grid, Vista sector 410…640 and 0.66…1.44 rad, Hill Park radius 170 at (−620,560), suburbs through z = 220, north through 400 excluding the ledge edit and east of −905 from z = 460. Sample the −845 line every 4 m, source (−1080,380) and ledge at z = 362.
- Mean grade sums absolute changes. Numerical grade tolerance is 1e−8 percentage points. Check unwrapped heading range in station-started 120 m windows and fall runs within 12° of either gradient direction. Use 4 m centred gradients every metre to ±25 m, flag walls where slope exceeds 0.55 within ±20 m. Refill S1's Float32 grid and compare its real heightAt and vertical Cannon Trimesh hits to the analytic surface at half-integer cell centres in the union of station half-width discs. Shared samples count per route. These are sampled gates. Junction overlap before the exact tie, continuous extrema, runtime cost and device behaviour remain unverified.

## Figures

North up. Gold traces I5 to the summit, cyan the ridge, white squares the pads, dashed white x = −905. Contours are 20 m apart and scale bars span 300 m. Sections from left to right show the north turn, a middle arc station and the south turn. Each panel spans ±25 m on both axes with 5 m grid lines. Gold is the horizontal deck, white the ground, blue fill and red cut. Positive offset follows (−sin heading, cos heading).

### E1

![E1 contours and routes](horseshoe-E1.png)

![E1 transverse sections](horseshoe-sections-E1.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|811.828|18.000|109.529|118.843|115.219|
|1333.652|15.000|151.672|157.612|156.222|
|1870.196|18.000|193.817|196.771|196.771|

### E2

![E2 contours and routes](horseshoe-E2.png)

![E2 transverse sections](horseshoe-sections-E2.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|108.194|104.396|104.957|
|1330.031|15.000|150.548|159.992|158.882|
|1847.039|18.000|192.910|195.863|195.863|

### E3

![E3 contours and routes](horseshoe-E3.png)

![E3 transverse sections](horseshoe-sections-E3.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|833.489|18.000|111.334|126.233|129.688|
|1330.462|15.000|152.354|162.270|160.865|
|1840.931|18.000|193.364|196.317|196.317|


## Failure map · E1

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|cross ≤0.5|1|211|196.5–301.5|-888.5, 499.9|0.60981|+0.10981|
|summit|entry|wall ≤0.55|1|171|216.5–301.5|-883.6, 497.6|0.59407|+0.04407|
|summit|mid-route|cross ≤0.5|6|2533|302.0–2337.8|-1119.4, 1069.5|1.57085|+1.07085|
|summit|mid-route|L ≤4|6|1416|369.9–1959.9|-1214.4, 413.6|26.36452|+22.36452|
|summit|mid-route|R ≤4|10|1990|304.5–2337.8|-1156.8, 419.8|21.47630|+17.47630|
|summit|mid-route|wall ≤0.55|7|2295|302.0–2337.8|-1113.9, 1062.2|1.50164|+0.95164|
|summit|hairpin pad|collider ≤0.15|2|4|820.7–821.7|-1374.5, 522.5|0.17238|+0.02238|
|summit|hairpin pad|cross ≤0.5|4|104|792.6–2464.1|-1362.2, 506.9|1.18369|+0.68369|
|summit|hairpin pad|L ≤5|4|125|792.6–2491.8|-1365.0, 527.8|25.64280|+20.64280|
|summit|hairpin pad|L ≤4|1|70|1814.5–1848.9|-1240.2, 1045.6|8.73127|+4.73127|
|summit|hairpin pad|lookup ≤0.1|22|52|814.8–825.6|-1373.5, 522.5|0.17620|+0.07620|
|summit|hairpin pad|R ≤5|3|139|809.9–2491.8|-1298.6, 821.9|9.53540|+4.53540|
|summit|hairpin pad|R ≤4|1|70|1814.5–1848.9|-1243.4, 1060.3|8.71185|+4.71185|
|summit|hairpin pad|wall ≤0.55|2|115|792.6–2466.6|-1373.8, 507.6|1.19473|+0.64473|
|summit|summit area|cross ≤0.5|1|223|2338.3–2449.3|-1323.2, 790.0|0.78882|+0.28882|
|summit|summit area|L ≤4|2|189|2386.3–2532.8|-1273.0, 834.0|7.85832|+3.85832|
|summit|summit area|R ≤4|2|302|2338.3–2531.3|-1283.9, 788.5|14.11517|+10.11517|
|summit|summit area|wall ≤0.55|1|223|2338.3–2449.3|-1288.8, 754.8|0.80456|+0.25456|
|west|mid-route|cross ≤0.5|5|2005|752.2–2391.9|-1119.4, 1069.5|1.57085|+1.07085|
|west|mid-route|L ≤4|6|1182|242.4–2014.0|-1296.2, 374.5|41.10221|+37.10221|
|west|mid-route|R ≤4|9|1813|196.5–2391.9|-1291.0, 360.0|45.56902|+41.56902|
|west|mid-route|wall ≤0.55|5|1882|755.1–2391.9|-1113.9, 1062.2|1.50164|+0.95164|
|west|hairpin pad|collider ≤0.15|2|4|874.8–875.8|-1374.5, 522.5|0.17238|+0.02238|
|west|hairpin pad|cross ≤0.5|4|104|846.7–2518.2|-1362.2, 506.9|1.18369|+0.68369|
|west|hairpin pad|L ≤5|4|125|846.7–2545.9|-1365.0, 527.8|25.64280|+20.64280|
|west|hairpin pad|L ≤4|1|70|1868.5–1903.0|-1240.2, 1045.6|8.73127|+4.73127|
|west|hairpin pad|lookup ≤0.1|22|52|868.9–879.7|-1373.5, 522.5|0.17620|+0.07620|
|west|hairpin pad|R ≤5|3|139|863.9–2545.9|-1298.6, 821.9|9.53540|+4.53540|
|west|hairpin pad|R ≤4|1|70|1868.5–1903.0|-1243.4, 1060.3|8.71185|+4.71185|
|west|hairpin pad|wall ≤0.55|2|115|846.7–2520.7|-1373.8, 507.6|1.19473|+0.64473|
|west|summit area|cross ≤0.5|1|223|2392.4–2503.4|-1323.2, 790.0|0.78882|+0.28882|
|west|summit area|L ≤4|2|189|2440.4–2586.9|-1273.0, 834.0|7.85832|+3.85832|
|west|summit area|R ≤4|2|302|2392.4–2585.4|-1283.9, 788.5|14.11517|+10.11517|
|west|summit area|wall ≤0.55|1|223|2392.4–2503.4|-1288.8, 754.8|0.80456|+0.25456|
|terrain|entry|step ≤2.4|45|529|0.0–1382.6|-904.0, 732.0|2.75389|+0.35389|
|terrain|mid-route|curvature ≤0.05|43|1789|819.2–2379.3|-1242.0, 964.0|0.07744|+0.02744|
|terrain|mid-route|step ≤2.4|294|5794|351.5–2475.0|-1092.0, 1076.0|6.60386|+4.20386|
|terrain|hairpin pad|curvature ≤0.05|8|28|820.2–831.0|-1373.0, 525.0|0.05713|+0.00713|
|terrain|hairpin pad|step ≤2.4|9|14|797.0–2455.7|-1368.0, 508.0|4.74559|+2.34559|
|terrain|summit area|curvature ≤0.05|9|138|1911.9–1946.9|-1239.4, 934.4|0.05100|+0.00100|
|terrain|summit area|step ≤2.4|80|458|1887.0–2477.0|-1240.0, 948.0|5.42257|+3.02257|

## Failure map · E3

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|cross ≤0.5|1|211|196.5–301.5|-888.9, 500.2|0.61139|+0.11139|
|summit|entry|wall ≤0.55|1|172|216.0–301.5|-884.0, 497.9|0.59581|+0.04581|
|summit|mid-route|cross ≤0.5|5|2457|302.0–2306.4|-1118.9, 1062.7|1.41472|+0.91472|
|summit|mid-route|L ≤4|7|1699|373.0–2240.0|-1218.5, 413.6|26.14462|+22.14462|
|summit|mid-route|lookup ≤0.1|14|73|811.2–913.7|-1390.5, 501.5|0.13114|+0.03114|
|summit|mid-route|R ≤4|9|2468|305.0–2306.4|-1121.8, 1045.1|28.10564|+24.10564|
|summit|mid-route|wall ≤0.55|6|2252|302.0–2306.4|-1127.3, 1060.2|1.40731|+0.85731|
|summit|hairpin pad|collider ≤0.15|23|78|816.2–831.5|-1393.5, 518.5|0.23576|+0.08576|
|summit|hairpin pad|cross ≤0.5|4|250|814.2–2420.7|-1331.6, 497.5|1.05277|+0.55277|
|summit|hairpin pad|L ≤5|3|152|814.2–2451.8|-1391.0, 536.1|17.35910|+12.35910|
|summit|hairpin pad|L ≤4|2|181|853.6–1819.7|-1375.0, 537.3|16.14855|+12.14855|
|summit|hairpin pad|lookup ≤0.1|56|248|814.2–838.4|-1393.5, 518.5|0.22948|+0.12948|
|summit|hairpin pad|R ≤5|3|174|814.2–2451.8|-1385.2, 515.5|18.53396|+13.53396|
|summit|hairpin pad|R ≤4|2|156|853.6–1819.7|-1377.6, 522.6|16.14855|+12.14855|
|summit|hairpin pad|wall ≤0.55|4|250|814.2–2421.2|-1396.9, 494.9|1.13154|+0.58154|
|summit|summit area|cross ≤0.5|1|206|2306.9–2409.4|-1283.4, 741.1|0.75045|+0.25045|
|summit|summit area|L ≤4|2|289|2311.4–2497.7|-1298.6, 778.7|10.64878|+6.64878|
|summit|summit area|R ≤4|2|296|2306.9–2496.7|-1283.3, 783.6|15.95385|+11.95385|
|summit|summit area|wall ≤0.55|1|206|2306.9–2409.4|-1275.5, 742.2|0.77531|+0.22531|
|west|mid-route|cross ≤0.5|4|1945|776.6–2416.2|-1118.9, 1062.7|1.41472|+0.91472|
|west|mid-route|L ≤4|7|1486|275.3–2349.7|-1268.1, 360.9|42.08090|+38.08090|
|west|mid-route|lookup ≤0.1|14|73|921.5–1023.5|-1390.5, 501.5|0.13114|+0.03114|
|west|mid-route|R ≤4|8|2300|228.4–2416.2|-1264.5, 345.8|46.31057|+42.31057|
|west|mid-route|wall ≤0.55|4|1822|814.3–2416.2|-1127.3, 1060.2|1.40731|+0.85731|
|west|hairpin pad|collider ≤0.15|23|78|926.0–941.3|-1393.5, 518.5|0.23576|+0.08576|
|west|hairpin pad|cross ≤0.5|4|250|924.0–2530.5|-1331.6, 497.5|1.05277|+0.55277|
|west|hairpin pad|L ≤5|3|152|924.0–2561.6|-1391.0, 536.1|17.35910|+12.35910|
|west|hairpin pad|L ≤4|2|181|963.3–1929.5|-1375.0, 537.3|16.14855|+12.14855|
|west|hairpin pad|lookup ≤0.1|56|248|924.0–948.2|-1393.5, 518.5|0.22948|+0.12948|
|west|hairpin pad|R ≤5|3|174|924.0–2561.6|-1385.2, 515.5|18.53396|+13.53396|
|west|hairpin pad|R ≤4|2|156|963.3–1929.5|-1377.6, 522.6|16.14855|+12.14855|
|west|hairpin pad|wall ≤0.55|4|250|924.0–2531.0|-1396.9, 494.9|1.13154|+0.58154|
|west|summit area|cross ≤0.5|1|206|2416.7–2519.2|-1283.4, 741.1|0.75045|+0.25045|
|west|summit area|L ≤4|2|289|2421.2–2607.5|-1298.6, 778.7|10.64878|+6.64878|
|west|summit area|R ≤4|2|296|2416.7–2606.5|-1283.3, 783.6|15.95385|+11.95385|
|west|summit area|wall ≤0.55|1|206|2416.7–2519.2|-1275.5, 742.2|0.77531|+0.22531|
|terrain|entry|step ≤2.4|45|529|0.0–1410.4|-904.0, 732.0|2.75389|+0.35389|
|terrain|mid-route|curvature ≤0.05|89|2404|798.7–1930.1|-1391.0, 671.0|0.07307|+0.02307|
|terrain|mid-route|step ≤2.4|296|6519|352.5–2436.5|-1240.0, 1124.0|6.29359|+3.89359|
|terrain|hairpin pad|curvature ≤0.05|36|334|814.2–842.9|-1391.0, 519.0|0.06591|+0.01591|
|terrain|hairpin pad|pad-range ≤1.5|42|608|1789.7–1889.6|-1199.7, 1064.2|10.05856|+8.55856|
|terrain|summit area|step ≤2.4|53|221|1857.7–2440.0|-1212.0, 948.0|4.66667|+2.26667|

## Contiguous road ranges

Each interval is inclusive. Coordinates are centreline endpoints. The peak excess is local to the interval. Use the JSONL failure records for unrounded positions, individual lateral sample coordinates and the complete grid and accuracy row runs.

<details>
<summary>E1 · all road intervals</summary>

|Route|Zone|Gate|s (m)|From x,z|To x,z|Excess|
|---|---|---|---|---|---|---:|
|west|mid-route|right ≤4|196.51–840.29|-1420.0, -3.5|-1366.5, 488.3|+41.56902|
|west|mid-route|left ≤4|242.40–846.21|-1420.0, 42.4|-1371.2, 491.8|+37.10221|
|west|mid-route|cross ≤0.5|752.18–846.21|-1291.8, 442.1|-1371.2, 491.8|+0.48198|
|west|mid-route|wall ≤0.55|755.13–846.21|-1294.2, 443.8|-1371.2, 491.8|+0.63169|
|west|hairpin pad|cross ≤0.5|846.70–855.57|-1371.6, 492.1|-1376.6, 499.3|+0.45977|
|west|hairpin pad|left ≤5|846.70–856.56|-1371.6, 492.1|-1376.9, 500.2|+8.84759|
|west|hairpin pad|wall ≤0.55|846.70–885.63|-1371.6, 492.1|-1360.6, 518.8|+0.64473|
|west|hairpin pad|left ≤5|863.46–885.63|-1377.0, 507.1|-1360.6, 518.8|+20.64280|
|west|hairpin pad|right ≤5|863.95–885.63|-1376.9, 507.6|-1360.6, 518.8|+3.47084|
|west|hairpin pad|cross ≤0.5|867.89–885.63|-1375.5, 511.2|-1360.6, 518.8|+0.68369|
|west|mid-route|cross ≤0.5|885.93–1105.36|-1360.3, 518.8|-1145.2, 541.4|+0.67975|
|west|mid-route|left ≤4|885.93–993.41|-1360.3, 518.8|-1253.2, 513.6|+20.26847|
|west|mid-route|right ≤4|885.93–916.87|-1360.3, 518.8|-1329.5, 515.3|+5.75694|
|west|mid-route|wall ≤0.55|885.93–1087.37|-1360.3, 518.8|-1161.9, 534.5|+0.63326|
|west|mid-route|right ≤4|979.91–1023.39|-1266.6, 512.7|-1223.4, 517.5|+1.09784|
|west|mid-route|left ≤4|1353.26–1443.22|-980.8, 717.7|-965.3, 805.9|+2.14705|
|west|mid-route|right ≤4|1374.75–1403.74|-974.5, 738.3|-968.6, 766.6|+0.55879|
|west|mid-route|cross ≤0.5|1446.72–1607.65|-965.3, 809.4|-1013.3, 960.3|+0.56210|
|west|mid-route|wall ≤0.55|1449.22–1599.16|-965.3, 811.9|-1008.4, 953.4|+0.49392|
|west|mid-route|right ≤4|1453.22–1573.17|-965.4, 815.9|-995.1, 931.0|+6.46440|
|west|mid-route|cross ≤0.5|1642.14–1868.04|-1035.3, 986.8|-1241.3, 1053.0|+1.07085|
|west|mid-route|wall ≤0.55|1655.13–1858.55|-1044.6, 995.9|-1232.0, 1054.8|+0.95164|
|west|mid-route|right ≤4|1685.12–1827.56|-1067.8, 1014.9|-1201.1, 1057.6|+16.65254|
|west|mid-route|left ≤4|1774.58–1792.58|-1148.6, 1051.9|-1166.3, 1055.2|+0.22520|
|west|mid-route|left ≤4|1829.56–1868.04|-1203.1, 1057.5|-1241.3, 1053.0|+5.21861|
|west|mid-route|right ≤4|1842.56–1868.04|-1216.1, 1056.8|-1241.3, 1053.0|+5.11755|
|west|hairpin pad|cross ≤0.5|1868.54–1877.04|-1241.8, 1052.9|-1250.1, 1051.0|+0.09237|
|west|hairpin pad|left ≤4|1868.54–1903.03|-1241.8, 1052.9|-1274.7, 1042.9|+4.73127|
|west|hairpin pad|right ≤4|1868.54–1903.03|-1241.8, 1052.9|-1274.7, 1042.9|+4.71185|
|west|hairpin pad|left ≤5|1903.52–1906.99|-1275.2, 1042.7|-1278.2, 1040.9|+0.43217|
|west|hairpin pad|right ≤5|1903.52–1906.99|-1275.2, 1042.7|-1278.2, 1040.9|+0.43217|
|west|mid-route|left ≤4|2000.53–2014.03|-1213.5, 1009.1|-1200.6, 1005.1|+0.09631|
|west|mid-route|cross ≤0.5|2061.52–2391.94|-1158.9, 982.8|-1229.1, 749.9|+0.33180|
|west|mid-route|wall ≤0.55|2070.01–2391.94|-1152.3, 977.5|-1229.1, 749.9|+0.28488|
|west|mid-route|right ≤4|2096.01–2128.50|-1134.0, 959.1|-1116.1, 932.0|+0.50408|
|west|mid-route|right ≤4|2252.47–2391.94|-1114.5, 812.6|-1229.1, 749.9|+9.85384|
|west|summit area|cross ≤0.5|2392.44–2503.41|-1229.6, 750.0|-1307.3, 819.8|+0.28882|
|west|summit area|right ≤4|2392.44–2503.41|-1229.6, 750.0|-1307.3, 819.8|+10.11517|
|west|summit area|wall ≤0.55|2392.44–2503.41|-1229.6, 750.0|-1307.3, 819.8|+0.25456|
|west|summit area|left ≤4|2440.42–2493.41|-1273.5, 768.2|-1304.6, 810.2|+3.60771|
|west|hairpin pad|cross ≤0.5|2503.90–2518.24|-1307.4, 820.3|-1303.4, 833.5|+0.22857|
|west|hairpin pad|right ≤5|2503.90–2545.92|-1307.4, 820.3|-1279.7, 830.6|+4.53540|
|west|hairpin pad|wall ≤0.55|2503.90–2520.71|-1307.4, 820.3|-1301.6, 835.1|+0.17471|
|west|hairpin pad|left ≤5|2521.70–2545.92|-1300.8, 835.7|-1279.7, 830.6|+3.73602|
|west|summit area|left ≤4|2546.42–2586.92|-1279.4, 830.2|-1247.9, 806.5|+3.85832|
|west|summit area|right ≤4|2546.42–2585.42|-1279.4, 830.2|-1249.4, 806.8|+3.22995|
|summit|entry|cross ≤0.5|196.50–301.50|-828.0, 528.3|-904.7, 457.7|+0.10981|
|summit|entry|wall ≤0.55|216.50–301.50|-841.0, 513.1|-904.7, 457.7|+0.04407|
|summit|mid-route|cross ≤0.5|302.00–426.90|-905.2, 457.5|-1023.7, 419.1|+0.13285|
|summit|mid-route|wall ≤0.55|302.00–303.00|-905.2, 457.5|-906.1, 457.0|+0.00202|
|summit|mid-route|right ≤4|304.50–341.97|-907.5, 456.4|-942.1, 442.0|+1.29765|
|summit|mid-route|wall ≤0.55|315.49–393.93|-917.5, 451.9|-991.6, 426.3|+0.03867|
|summit|mid-route|left ≤4|369.95–792.12|-968.5, 433.0|-1371.2, 491.8|+22.36452|
|summit|mid-route|right ≤4|410.42–786.12|-1007.6, 422.4|-1366.4, 488.3|+17.47630|
|summit|mid-route|cross ≤0.5|605.76–792.12|-1201.5, 418.6|-1371.2, 491.8|+0.49339|
|summit|mid-route|wall ≤0.55|619.75–792.12|-1215.2, 421.5|-1371.2, 491.8|+0.63169|
|summit|hairpin pad|cross ≤0.5|792.61–801.48|-1371.6, 492.1|-1376.6, 499.3|+0.45977|
|summit|hairpin pad|left ≤5|792.61–802.47|-1371.6, 492.1|-1376.9, 500.2|+8.84759|
|summit|hairpin pad|wall ≤0.55|792.61–831.54|-1371.6, 492.1|-1360.6, 518.8|+0.64473|
|summit|hairpin pad|left ≤5|809.36–831.54|-1377.0, 507.1|-1360.6, 518.8|+20.64280|
|summit|hairpin pad|right ≤5|809.86–831.54|-1376.9, 507.6|-1360.6, 518.8|+3.47084|
|summit|hairpin pad|cross ≤0.5|813.80–831.54|-1375.5, 511.2|-1360.6, 518.8|+0.68369|
|summit|mid-route|cross ≤0.5|831.84–1051.27|-1360.3, 518.8|-1145.2, 541.4|+0.67975|
|summit|mid-route|left ≤4|831.84–939.31|-1360.3, 518.8|-1253.2, 513.6|+20.26847|
|summit|mid-route|right ≤4|831.84–862.78|-1360.3, 518.8|-1329.5, 515.3|+5.75694|
|summit|mid-route|wall ≤0.55|831.84–1033.28|-1360.3, 518.8|-1161.9, 534.5|+0.63326|
|summit|mid-route|right ≤4|925.82–969.30|-1266.6, 512.7|-1223.4, 517.5|+1.09784|
|summit|mid-route|left ≤4|1299.17–1389.13|-980.8, 717.7|-965.3, 805.9|+2.14705|
|summit|mid-route|right ≤4|1320.66–1349.64|-974.5, 738.3|-968.6, 766.6|+0.55879|
|summit|mid-route|cross ≤0.5|1392.63–1553.56|-965.3, 809.4|-1013.3, 960.3|+0.56210|
|summit|mid-route|wall ≤0.55|1395.13–1545.06|-965.3, 811.9|-1008.4, 953.4|+0.49392|
|summit|mid-route|right ≤4|1399.12–1519.08|-965.4, 815.9|-995.1, 931.0|+6.46440|
|summit|mid-route|cross ≤0.5|1588.05–1813.95|-1035.3, 986.8|-1241.3, 1053.0|+1.07085|
|summit|mid-route|wall ≤0.55|1601.04–1804.46|-1044.6, 995.9|-1232.0, 1054.8|+0.95164|
|summit|mid-route|right ≤4|1631.03–1773.47|-1067.8, 1014.9|-1201.1, 1057.6|+16.65254|
|summit|mid-route|left ≤4|1720.49–1738.48|-1148.6, 1051.9|-1166.3, 1055.2|+0.22520|
|summit|mid-route|left ≤4|1775.47–1813.95|-1203.1, 1057.5|-1241.3, 1053.0|+5.21861|
|summit|mid-route|right ≤4|1788.46–1813.95|-1216.1, 1056.8|-1241.3, 1053.0|+5.11755|
|summit|hairpin pad|cross ≤0.5|1814.45–1822.95|-1241.8, 1052.9|-1250.1, 1051.0|+0.09237|
|summit|hairpin pad|left ≤4|1814.45–1848.94|-1241.8, 1052.9|-1274.7, 1042.9|+4.73127|
|summit|hairpin pad|right ≤4|1814.45–1848.94|-1241.8, 1052.9|-1274.7, 1042.9|+4.71185|
|summit|hairpin pad|left ≤5|1849.43–1852.89|-1275.2, 1042.7|-1278.2, 1040.9|+0.43217|
|summit|hairpin pad|right ≤5|1849.43–1852.89|-1275.2, 1042.7|-1278.2, 1040.9|+0.43217|
|summit|mid-route|left ≤4|1946.44–1959.94|-1213.5, 1009.1|-1200.6, 1005.1|+0.09631|
|summit|mid-route|cross ≤0.5|2007.42–2337.84|-1158.9, 982.8|-1229.1, 749.9|+0.33180|
|summit|mid-route|wall ≤0.55|2015.92–2337.84|-1152.3, 977.5|-1229.1, 749.9|+0.28488|
|summit|mid-route|right ≤4|2041.92–2074.41|-1134.0, 959.1|-1116.1, 932.0|+0.50408|
|summit|mid-route|right ≤4|2198.38–2337.84|-1114.5, 812.6|-1229.1, 749.9|+9.85384|
|summit|summit area|cross ≤0.5|2338.34–2449.32|-1229.6, 750.0|-1307.3, 819.8|+0.28882|
|summit|summit area|right ≤4|2338.34–2449.32|-1229.6, 750.0|-1307.3, 819.8|+10.11517|
|summit|summit area|wall ≤0.55|2338.34–2449.32|-1229.6, 750.0|-1307.3, 819.8|+0.25456|
|summit|summit area|left ≤4|2386.33–2439.32|-1273.5, 768.2|-1304.6, 810.2|+3.60771|
|summit|hairpin pad|cross ≤0.5|2449.81–2464.15|-1307.4, 820.3|-1303.4, 833.5|+0.22857|
|summit|hairpin pad|right ≤5|2449.81–2491.83|-1307.4, 820.3|-1279.7, 830.6|+4.53540|
|summit|hairpin pad|wall ≤0.55|2449.81–2466.62|-1307.4, 820.3|-1301.6, 835.1|+0.17471|
|summit|hairpin pad|left ≤5|2467.61–2491.83|-1300.8, 835.7|-1279.7, 830.6|+3.73602|
|summit|summit area|left ≤4|2492.33–2532.83|-1279.4, 830.2|-1247.9, 806.5|+3.85832|
|summit|summit area|right ≤4|2492.33–2531.33|-1279.4, 830.2|-1249.4, 806.8|+3.22995|

</details>

<details>
<summary>E2 · all road intervals</summary>

|Route|Zone|Gate|s (m)|From x,z|To x,z|Excess|
|---|---|---|---|---|---|---:|
|west|mid-route|right ≤4|207.49–854.70|-1420.0, 7.5|-1381.0, 492.6|+39.19995|
|west|mid-route|left ≤4|253.37–854.70|-1420.0, 53.4|-1381.0, 492.6|+34.73314|
|west|mid-route|cross ≤0.5|751.77–854.70|-1292.6, 441.3|-1381.0, 492.6|+0.48772|
|west|mid-route|wall ≤0.55|757.69–854.70|-1297.8, 444.2|-1381.0, 492.6|+0.42427|
|west|hairpin pad|cross ≤0.5|855.19–863.13|-1381.4, 492.9|-1386.0, 499.2|+0.47060|
|west|hairpin pad|left ≤5|855.19–873.06|-1381.4, 492.9|-1386.3, 509.0|+9.59297|
|west|hairpin pad|right ≤5|855.19–865.12|-1381.4, 492.9|-1386.5, 501.1|+0.83573|
|west|hairpin pad|wall ≤0.55|855.19–894.39|-1381.4, 492.9|-1369.7, 519.4|+0.58561|
|west|hairpin pad|cross ≤0.5|881.49–894.39|-1381.7, 515.9|-1369.7, 519.4|+0.59547|
|west|hairpin pad|left ≤5|882.49–894.39|-1380.9, 516.6|-1369.7, 519.4|+13.48380|
|west|mid-route|cross ≤0.5|894.72–1135.95|-1369.3, 519.3|-1134.1, 546.5|+0.67009|
|west|mid-route|left ≤4|894.72–1045.48|-1369.3, 519.3|-1219.5, 517.4|+13.83743|
|west|mid-route|wall ≤0.55|894.72–1122.45|-1369.3, 519.3|-1146.3, 540.7|+0.62010|
|west|mid-route|right ≤4|936.77–1048.97|-1327.7, 513.7|-1216.0, 518.1|+1.52436|
|west|mid-route|left ≤4|1057.97–1109.96|-1207.3, 520.0|-1157.8, 535.8|+0.24406|
|west|mid-route|left ≤4|1326.39–1464.35|-999.8, 677.2|-967.3, 809.9|+6.51927|
|west|mid-route|right ≤4|1348.39–1438.86|-990.3, 697.1|-968.3, 784.4|+5.18949|
|west|mid-route|wall ≤0.55|1462.36–1642.80|-967.3, 807.9|-1027.7, 973.9|+0.44700|
|west|mid-route|cross ≤0.5|1463.35–1824.25|-967.3, 808.9|-1185.5, 1053.3|+0.94728|
|west|mid-route|right ≤4|1469.85–1619.81|-967.4, 815.4|-1013.6, 955.8|+10.61501|
|west|mid-route|wall ≤0.55|1648.30–1813.75|-1031.4, 978.0|-1175.0, 1052.5|+0.83856|
|west|mid-route|right ≤4|1675.79–1790.26|-1050.9, 997.3|-1151.8, 1048.8|+13.86561|
|west|mid-route|left ≤4|1789.26–1844.25|-1150.8, 1048.6|-1205.4, 1053.5|+5.19383|
|west|mid-route|right ≤4|1805.76–1844.25|-1167.1, 1051.5|-1205.4, 1053.5|+4.82978|
|west|hairpin pad|left ≤4|1844.75–1875.24|-1205.9, 1053.5|-1236.2, 1049.9|+4.39717|
|west|hairpin pad|right ≤4|1844.75–1875.24|-1205.9, 1053.5|-1236.2, 1049.9|+4.39722|
|west|hairpin pad|left ≤5|1875.73–1879.17|-1236.7, 1049.8|-1239.9, 1048.7|+0.42118|
|west|hairpin pad|right ≤5|1875.73–1879.17|-1236.7, 1049.8|-1239.9, 1048.7|+0.42118|
|west|mid-route|left ≤4|1967.01–2010.48|-1187.8, 1006.9|-1151.1, 984.0|+0.66872|
|west|mid-route|cross ≤0.5|2000.49–2357.26|-1158.9, 990.1|-1241.3, 750.6|+0.32297|
|west|mid-route|wall ≤0.55|2003.98–2357.26|-1156.1, 988.0|-1241.3, 750.6|+0.27097|
|west|mid-route|right ≤4|2033.96–2089.43|-1134.2, 967.7|-1105.7, 920.5|+1.77248|
|west|mid-route|right ≤4|2185.37–2357.26|-1104.7, 826.5|-1241.3, 750.6|+11.79842|
|west|mid-route|left ≤4|2256.82–2273.31|-1146.2, 769.6|-1160.1, 760.6|+0.29106|
|west|summit area|cross ≤0.5|2357.76–2451.20|-1241.8, 750.7|-1306.4, 812.8|+0.25651|
|west|summit area|right ≤4|2357.76–2451.20|-1241.8, 750.7|-1306.4, 812.8|+10.71351|
|west|summit area|wall ≤0.55|2357.76–2451.20|-1241.8, 750.7|-1306.4, 812.8|+0.24077|
|west|summit area|left ≤4|2384.24–2451.20|-1266.0, 761.3|-1306.4, 812.8|+4.98781|
|west|hairpin pad|cross ≤0.5|2451.69–2465.47|-1306.6, 813.3|-1303.9, 826.3|+0.24588|
|west|hairpin pad|right ≤5|2451.69–2493.50|-1306.6, 813.3|-1279.8, 825.8|+6.12321|
|west|hairpin pad|wall ≤0.55|2451.69–2466.45|-1306.6, 813.3|-1303.3, 827.1|+0.15091|
|west|hairpin pad|left ≤5|2464.48–2493.50|-1304.5, 825.5|-1279.8, 825.8|+4.62005|
|west|summit area|left ≤4|2494.00–2543.37|-1279.5, 825.4|-1237.5, 803.2|+4.77470|
|west|summit area|right ≤4|2494.00–2539.88|-1279.5, 825.4|-1241.0, 803.3|+4.27968|
|summit|entry|cross ≤0.5|196.50–303.50|-826.6, 527.5|-904.9, 455.8|+0.10337|
|summit|entry|wall ≤0.55|218.00–298.00|-840.5, 511.1|-900.0, 458.3|+0.03745|
|summit|mid-route|cross ≤0.5|304.00–419.97|-905.4, 455.6|-1014.9, 418.2|+0.11444|
|summit|mid-route|right ≤4|307.00–354.98|-908.1, 454.3|-952.4, 436.1|+1.74709|
|summit|mid-route|wall ≤0.55|325.49–380.98|-925.0, 446.8|-977.1, 428.0|+0.01950|
|summit|mid-route|left ≤4|382.48–805.35|-978.6, 427.6|-1381.0, 492.6|+21.90570|
|summit|mid-route|right ≤4|416.47–805.35|-1011.5, 419.0|-1381.0, 492.6|+16.41788|
|summit|mid-route|cross ≤0.5|616.41–805.35|-1209.9, 416.2|-1381.0, 492.6|+0.48772|
|summit|mid-route|wall ≤0.55|633.40–676.39|-1226.5, 419.9|-1267.7, 432.1|+0.01581|
|summit|mid-route|wall ≤0.55|708.88–805.35|-1297.9, 444.0|-1381.0, 492.6|+0.42427|
|summit|hairpin pad|cross ≤0.5|805.85–813.79|-1381.4, 492.9|-1386.0, 499.2|+0.47060|
|summit|hairpin pad|left ≤5|805.85–823.71|-1381.4, 492.9|-1386.3, 509.0|+9.59297|
|summit|hairpin pad|right ≤5|805.85–815.77|-1381.4, 492.9|-1386.5, 501.1|+0.83573|
|summit|hairpin pad|wall ≤0.55|805.85–845.05|-1381.4, 492.9|-1369.7, 519.4|+0.58561|
|summit|hairpin pad|cross ≤0.5|832.14–845.05|-1381.7, 515.9|-1369.7, 519.4|+0.59547|
|summit|hairpin pad|left ≤5|833.14–845.05|-1380.9, 516.6|-1369.7, 519.4|+13.48380|
|summit|mid-route|cross ≤0.5|845.37–1086.60|-1369.3, 519.3|-1134.1, 546.5|+0.67009|
|summit|mid-route|left ≤4|845.37–996.13|-1369.3, 519.3|-1219.5, 517.4|+13.83743|
|summit|mid-route|wall ≤0.55|845.37–1073.10|-1369.3, 519.3|-1146.3, 540.7|+0.62010|
|summit|mid-route|right ≤4|887.42–999.63|-1327.7, 513.7|-1216.0, 518.1|+1.52436|
|summit|mid-route|left ≤4|1008.62–1060.61|-1207.3, 520.0|-1157.8, 535.8|+0.24406|
|summit|mid-route|left ≤4|1277.05–1415.01|-999.8, 677.2|-967.3, 809.9|+6.51927|
|summit|mid-route|right ≤4|1299.04–1389.51|-990.3, 697.1|-968.3, 784.4|+5.18949|
|summit|mid-route|wall ≤0.55|1413.01–1593.45|-967.3, 807.9|-1027.7, 973.9|+0.44700|
|summit|mid-route|cross ≤0.5|1414.01–1774.90|-967.3, 808.9|-1185.5, 1053.3|+0.94728|
|summit|mid-route|right ≤4|1420.50–1570.46|-967.4, 815.4|-1013.6, 955.8|+10.61501|
|summit|mid-route|wall ≤0.55|1598.95–1764.41|-1031.4, 978.0|-1175.0, 1052.5|+0.83856|
|summit|mid-route|right ≤4|1626.45–1740.91|-1050.9, 997.3|-1151.8, 1048.8|+13.86561|
|summit|mid-route|left ≤4|1739.91–1794.90|-1150.8, 1048.6|-1205.4, 1053.5|+5.19383|
|summit|mid-route|right ≤4|1756.41–1794.90|-1167.1, 1051.5|-1205.4, 1053.5|+4.82978|
|summit|hairpin pad|left ≤4|1795.40–1825.89|-1205.9, 1053.5|-1236.2, 1049.9|+4.39717|
|summit|hairpin pad|right ≤4|1795.40–1825.89|-1205.9, 1053.5|-1236.2, 1049.9|+4.39722|
|summit|hairpin pad|left ≤5|1826.38–1829.82|-1236.7, 1049.8|-1239.9, 1048.7|+0.42118|
|summit|hairpin pad|right ≤5|1826.38–1829.82|-1236.7, 1049.8|-1239.9, 1048.7|+0.42118|
|summit|mid-route|left ≤4|1917.66–1961.13|-1187.8, 1006.9|-1151.1, 984.0|+0.66872|
|summit|mid-route|cross ≤0.5|1951.14–2307.91|-1158.9, 990.1|-1241.3, 750.6|+0.32297|
|summit|mid-route|wall ≤0.55|1954.64–2307.91|-1156.1, 988.0|-1241.3, 750.6|+0.27097|
|summit|mid-route|right ≤4|1984.62–2040.08|-1134.2, 967.7|-1105.7, 920.5|+1.77248|
|summit|mid-route|right ≤4|2136.02–2307.91|-1104.7, 826.5|-1241.3, 750.6|+11.79842|
|summit|mid-route|left ≤4|2207.48–2223.97|-1146.2, 769.6|-1160.1, 760.6|+0.29106|
|summit|summit area|cross ≤0.5|2308.41–2401.85|-1241.8, 750.7|-1306.4, 812.8|+0.25651|
|summit|summit area|right ≤4|2308.41–2401.85|-1241.8, 750.7|-1306.4, 812.8|+10.71351|
|summit|summit area|wall ≤0.55|2308.41–2401.85|-1241.8, 750.7|-1306.4, 812.8|+0.24077|
|summit|summit area|left ≤4|2334.90–2401.85|-1266.0, 761.3|-1306.4, 812.8|+4.98781|
|summit|hairpin pad|cross ≤0.5|2402.35–2416.12|-1306.6, 813.3|-1303.9, 826.3|+0.24588|
|summit|hairpin pad|right ≤5|2402.35–2444.16|-1306.6, 813.3|-1279.8, 825.8|+6.12321|
|summit|hairpin pad|wall ≤0.55|2402.35–2417.10|-1306.6, 813.3|-1303.3, 827.1|+0.15091|
|summit|hairpin pad|left ≤5|2415.14–2444.16|-1304.5, 825.5|-1279.8, 825.8|+4.62005|
|summit|summit area|left ≤4|2444.65–2494.02|-1279.5, 825.4|-1237.5, 803.2|+4.77470|
|summit|summit area|right ≤4|2444.65–2490.53|-1279.5, 825.4|-1241.0, 803.3|+4.27968|

</details>

<details>
<summary>E3 · all road intervals</summary>

|Route|Zone|Gate|s (m)|From x,z|To x,z|Excess|
|---|---|---|---|---|---|---:|
|west|mid-route|right ≤4|228.43–883.04|-1420.0, 28.4|-1357.3, 478.1|+42.31057|
|west|mid-route|left ≤4|275.32–905.75|-1420.0, 75.3|-1374.9, 492.4|+38.08090|
|west|mid-route|cross ≤0.5|776.59–923.52|-1265.4, 424.6|-1388.7, 503.6|+0.59137|
|west|mid-route|wall ≤0.55|814.31–923.52|-1298.4, 442.9|-1388.7, 503.6|+0.67240|
|west|mid-route|right ≤4|896.87–923.52|-1368.0, 486.8|-1388.7, 503.6|+13.29358|
|west|mid-route|left ≤4|919.57–923.52|-1385.6, 501.1|-1388.7, 503.6|+2.25576|
|west|hairpin pad|cross ≤0.5|924.02–947.23|-1389.1, 503.9|-1390.7, 524.8|+0.51922|
|west|hairpin pad|left ≤5|924.02–963.03|-1389.1, 503.9|-1376.6, 530.0|+12.35910|
|west|hairpin pad|right ≤5|924.02–963.03|-1389.1, 503.9|-1376.6, 530.0|+13.53396|
|west|hairpin pad|wall ≤0.55|924.02–949.21|-1389.1, 503.9|-1389.4, 526.3|+0.58154|
|west|hairpin pad|cross ≤0.5|949.21–1011.97|-1389.4, 526.3|-1328.3, 522.3|+0.55277|
|west|hairpin pad|wall ≤0.55|951.68–1011.97|-1387.4, 527.8|-1328.3, 522.3|+0.34088|
|west|hairpin pad|left ≤4|963.35–1011.97|-1376.3, 530.0|-1328.3, 522.3|+12.14855|
|west|hairpin pad|right ≤4|963.35–1011.97|-1376.3, 530.0|-1328.3, 522.3|+12.14855|
|west|mid-route|cross ≤0.5|1012.47–1157.89|-1327.8, 522.2|-1184.0, 534.0|+0.56076|
|west|mid-route|left ≤4|1012.47–1069.94|-1327.8, 522.2|-1270.4, 519.4|+6.98709|
|west|mid-route|right ≤4|1012.47–1042.45|-1327.8, 522.2|-1297.9, 519.5|+6.22813|
|west|mid-route|wall ≤0.55|1012.47–1120.41|-1327.8, 522.2|-1220.3, 524.9|+0.35857|
|west|mid-route|left ≤4|1384.78–1531.21|-1009.6, 670.9|-971.9, 810.6|+7.32737|
|west|mid-route|right ≤4|1409.77–1506.22|-998.0, 693.0|-972.9, 785.6|+5.80026|
|west|mid-route|wall ≤0.55|1529.71–1899.03|-971.9, 809.1|-1199.3, 1051.4|+0.85731|
|west|mid-route|cross ≤0.5|1531.21–1899.03|-971.9, 810.6|-1199.3, 1051.4|+0.91472|
|west|mid-route|right ≤4|1536.20–1694.13|-971.9, 815.6|-1022.8, 962.4|+11.26317|
|west|mid-route|right ≤4|1716.62–1889.03|-1037.3, 979.5|-1189.3, 1051.2|+24.10564|
|west|mid-route|left ≤4|1784.58–1866.04|-1090.1, 1021.9|-1166.4, 1049.0|+6.06477|
|west|hairpin pad|cross ≤0.5|1899.52–1911.02|-1199.8, 1051.4|-1211.3, 1051.0|+0.15926|
|west|hairpin pad|wall ≤0.55|1899.52–1911.02|-1199.8, 1051.4|-1211.3, 1051.0|+0.18686|
|west|hairpin pad|left ≤4|1902.52–1929.51|-1202.8, 1051.4|-1229.7, 1049.0|+1.72529|
|west|hairpin pad|right ≤4|1915.02–1929.51|-1215.3, 1050.7|-1229.7, 1049.0|+1.35999|
|west|hairpin pad|left ≤5|1930.00–1933.46|-1230.2, 1048.9|-1233.4, 1047.9|+0.42277|
|west|hairpin pad|right ≤5|1930.00–1933.46|-1230.2, 1048.9|-1233.4, 1047.9|+0.32429|
|west|mid-route|left ≤4|2003.92–2073.38|-1198.8, 1011.4|-1140.4, 974.7|+2.12338|
|west|mid-route|right ≤4|2019.41–2026.41|-1184.5, 1005.4|-1178.2, 1002.3|+0.04250|
|west|mid-route|cross ≤0.5|2033.90–2416.21|-1171.7, 998.7|-1249.1, 751.8|+0.31198|
|west|mid-route|wall ≤0.55|2040.40–2416.21|-1166.1, 995.3|-1249.1, 751.8|+0.29212|
|west|mid-route|right ≤4|2078.38–2416.21|-1136.9, 971.1|-1249.1, 751.8|+13.88609|
|west|mid-route|left ≤4|2285.78–2349.74|-1130.0, 782.9|-1183.8, 749.7|+3.02810|
|west|summit area|cross ≤0.5|2416.71–2519.16|-1249.6, 752.0|-1310.9, 827.6|+0.25045|
|west|summit area|right ≤4|2416.71–2519.16|-1249.6, 752.0|-1310.9, 827.6|+11.95385|
|west|summit area|wall ≤0.55|2416.71–2519.16|-1249.6, 752.0|-1310.9, 827.6|+0.22531|
|west|summit area|left ≤4|2421.21–2519.16|-1253.8, 753.6|-1310.9, 827.6|+6.64878|
|west|hairpin pad|cross ≤0.5|2519.65–2530.50|-1311.0, 828.0|-1308.1, 838.2|+0.20804|
|west|hairpin pad|right ≤5|2519.65–2561.58|-1311.0, 828.0|-1282.4, 835.5|+5.51168|
|west|hairpin pad|wall ≤0.55|2519.65–2531.00|-1311.0, 828.0|-1307.7, 838.6|+0.10385|
|west|hairpin pad|left ≤5|2530.50–2561.58|-1308.1, 838.2|-1282.4, 835.5|+4.27840|
|west|summit area|left ≤4|2562.08–2607.45|-1282.2, 835.0|-1248.7, 806.6|+4.31500|
|west|summit area|right ≤4|2562.08–2606.45|-1282.2, 835.0|-1249.6, 806.9|+3.66835|
|summit|entry|cross ≤0.5|196.50–301.50|-828.4, 528.5|-904.9, 457.6|+0.11139|
|summit|entry|wall ≤0.55|216.00–301.50|-841.1, 513.6|-904.9, 457.6|+0.04581|
|summit|mid-route|cross ≤0.5|302.00–425.44|-905.4, 457.4|-1022.4, 418.9|+0.13124|
|summit|mid-route|wall ≤0.55|302.00–303.00|-905.4, 457.4|-906.3, 456.9|+0.00171|
|summit|mid-route|right ≤4|305.00–345.98|-908.1, 456.1|-946.0, 440.5|+1.44823|
|summit|mid-route|wall ≤0.55|315.49–391.95|-917.7, 451.8|-989.8, 426.5|+0.03712|
|summit|mid-route|left ≤4|372.96–795.74|-971.5, 431.8|-1374.5, 492.6|+22.14462|
|summit|mid-route|right ≤4|411.44–768.76|-1008.7, 421.8|-1352.3, 477.2|+17.20320|
|summit|mid-route|cross ≤0.5|607.34–813.73|-1203.1, 418.0|-1388.7, 503.6|+0.57829|
|summit|mid-route|wall ≤0.55|621.83–813.73|-1217.3, 421.0|-1388.7, 503.6|+0.67240|
|summit|mid-route|right ≤4|784.75–813.73|-1365.5, 486.2|-1388.7, 503.6|+13.29358|
|summit|mid-route|left ≤4|809.74–813.73|-1385.6, 501.1|-1388.7, 503.6|+2.25576|
|summit|hairpin pad|cross ≤0.5|814.23–837.44|-1389.1, 503.9|-1390.7, 524.8|+0.51922|
|summit|hairpin pad|left ≤5|814.23–853.24|-1389.1, 503.9|-1376.6, 530.0|+12.35910|
|summit|hairpin pad|right ≤5|814.23–853.24|-1389.1, 503.9|-1376.6, 530.0|+13.53396|
|summit|hairpin pad|wall ≤0.55|814.23–839.42|-1389.1, 503.9|-1389.4, 526.3|+0.58154|
|summit|hairpin pad|cross ≤0.5|839.42–902.18|-1389.4, 526.3|-1328.3, 522.3|+0.55277|
|summit|hairpin pad|wall ≤0.55|841.89–902.18|-1387.4, 527.8|-1328.3, 522.3|+0.34088|
|summit|hairpin pad|left ≤4|853.56–902.18|-1376.3, 530.0|-1328.3, 522.3|+12.14855|
|summit|hairpin pad|right ≤4|853.56–902.18|-1376.3, 530.0|-1328.3, 522.3|+12.14855|
|summit|mid-route|cross ≤0.5|902.68–1048.10|-1327.8, 522.2|-1184.0, 534.0|+0.56076|
|summit|mid-route|left ≤4|902.68–960.14|-1327.8, 522.2|-1270.4, 519.4|+6.98709|
|summit|mid-route|right ≤4|902.68–932.66|-1327.8, 522.2|-1297.9, 519.5|+6.22813|
|summit|mid-route|wall ≤0.55|902.68–1010.62|-1327.8, 522.2|-1220.3, 524.9|+0.35857|
|summit|mid-route|left ≤4|1274.99–1421.42|-1009.6, 670.9|-971.9, 810.6|+7.32737|
|summit|mid-route|right ≤4|1299.98–1396.43|-998.0, 693.0|-972.9, 785.6|+5.80026|
|summit|mid-route|wall ≤0.55|1419.92–1789.24|-971.9, 809.1|-1199.3, 1051.4|+0.85731|
|summit|mid-route|cross ≤0.5|1421.42–1789.24|-971.9, 810.6|-1199.3, 1051.4|+0.91472|
|summit|mid-route|right ≤4|1426.41–1584.34|-971.9, 815.6|-1022.8, 962.4|+11.26317|
|summit|mid-route|right ≤4|1606.83–1779.24|-1037.3, 979.5|-1189.3, 1051.2|+24.10564|
|summit|mid-route|left ≤4|1674.79–1756.25|-1090.1, 1021.9|-1166.4, 1049.0|+6.06477|
|summit|hairpin pad|cross ≤0.5|1789.73–1801.23|-1199.8, 1051.4|-1211.3, 1051.0|+0.15926|
|summit|hairpin pad|wall ≤0.55|1789.73–1801.23|-1199.8, 1051.4|-1211.3, 1051.0|+0.18686|
|summit|hairpin pad|left ≤4|1792.73–1819.72|-1202.8, 1051.4|-1229.7, 1049.0|+1.72529|
|summit|hairpin pad|right ≤4|1805.23–1819.72|-1215.3, 1050.7|-1229.7, 1049.0|+1.35999|
|summit|hairpin pad|left ≤5|1820.21–1823.67|-1230.2, 1048.9|-1233.4, 1047.9|+0.42277|
|summit|hairpin pad|right ≤5|1820.21–1823.67|-1230.2, 1048.9|-1233.4, 1047.9|+0.32429|
|summit|mid-route|left ≤4|1894.13–1963.59|-1198.8, 1011.4|-1140.4, 974.7|+2.12338|
|summit|mid-route|right ≤4|1909.62–1916.62|-1184.5, 1005.4|-1178.2, 1002.3|+0.04250|
|summit|mid-route|cross ≤0.5|1924.11–2306.42|-1171.7, 998.7|-1249.1, 751.8|+0.31198|
|summit|mid-route|wall ≤0.55|1930.61–2306.42|-1166.1, 995.3|-1249.1, 751.8|+0.29212|
|summit|mid-route|right ≤4|1968.59–2306.42|-1136.9, 971.1|-1249.1, 751.8|+13.88609|
|summit|mid-route|left ≤4|2175.99–2239.95|-1130.0, 782.9|-1183.8, 749.7|+3.02810|
|summit|summit area|cross ≤0.5|2306.92–2409.37|-1249.6, 752.0|-1310.9, 827.6|+0.25045|
|summit|summit area|right ≤4|2306.92–2409.37|-1249.6, 752.0|-1310.9, 827.6|+11.95385|
|summit|summit area|wall ≤0.55|2306.92–2409.37|-1249.6, 752.0|-1310.9, 827.6|+0.22531|
|summit|summit area|left ≤4|2311.42–2409.37|-1253.8, 753.6|-1310.9, 827.6|+6.64878|
|summit|hairpin pad|cross ≤0.5|2409.86–2420.71|-1311.0, 828.0|-1308.1, 838.2|+0.20804|
|summit|hairpin pad|right ≤5|2409.86–2451.79|-1311.0, 828.0|-1282.4, 835.5|+5.51168|
|summit|hairpin pad|wall ≤0.55|2409.86–2421.21|-1311.0, 828.0|-1307.7, 838.6|+0.10385|
|summit|hairpin pad|left ≤5|2420.71–2451.79|-1308.1, 838.2|-1282.4, 835.5|+4.27840|
|summit|summit area|left ≤4|2452.29–2497.66|-1282.2, 835.0|-1248.7, 806.6|+4.31500|
|summit|summit area|right ≤4|2452.29–2496.66|-1282.2, 835.0|-1249.6, 806.9|+3.66835|

</details>
