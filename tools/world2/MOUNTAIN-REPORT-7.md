# Mount Cresta · T-032 L1 S2a-0g · D-313

## Station certificate

|Groups|Maximum k required|First x, z, y|Second x, z, y|Horizontal distance|
|---|---:|---|---|---:|
|summit|0.4798943965|-1370.32669, 519.45939, 112.77577|-1274.93853, 763.20509, 238.38611|261.745805|
|summit-west|0.4798943965|-1370.32669, 519.45939, 112.77577|-1274.93853, 763.20509, 238.38611|261.745805|
|summit-north|0.2017413149|-1244.97882, 805.43097, 256.00000|-1420.00000, -200.00000, 50.11275|1020.550761|
|summit-pad0|0.4786622023|-1138.71944, 973.64476, 212.32122|-1185.00000, 895.00000, 256.00000|91.251788|
|summit-pad1|0.4780989578|-1278.12605, 765.62119, 238.86611|-1385.00000, 520.00000, 110.80000|267.865281|
|summit-pad2|0.3152188364|-1194.32743, 845.15565, 256.00000|-1235.00000, 1022.00000, 198.80000|181.461237|
|west|0.4798943965|-1370.32669, 519.45939, 112.77577|-1274.93853, 763.20509, 238.38611|261.745805|
|west-north|0.2017413149|-1244.97882, 805.43097, 256.00000|-1420.00000, -200.00000, 50.11275|1020.550761|
|west-pad0|0.4786622023|-1138.71944, 973.64476, 212.32122|-1185.00000, 895.00000, 256.00000|91.251788|
|west-pad1|0.4780989578|-1278.12605, 765.62119, 238.86611|-1385.00000, 520.00000, 110.80000|267.865281|
|west-pad2|0.3152188364|-1194.32743, 845.15565, 256.00000|-1235.00000, 1022.00000, 198.80000|181.461237|
|north|0.1200423658|-1353.36209, -476.07135, 23.80558|-1345.78406, -504.05313, 20.32558|28.989765|
|north-pad0|0.2027634139|-1420.00000, -200.00000, 50.11275|-1275.00000, 805.00000, 256.00000|1015.406323|
|north-pad1|0.0958973208|-1312.73906, -614.20315, 7.55398|-1385.00000, 460.00000, 110.80000|1076.630880|
|north-pad2|0.1210437059|-1420.00000, -200.00000, 50.11275|-1295.00000, 1022.00000, 198.80000|1228.376571|
|pads01|0.4752997841|-1275.00000, 805.00000, 256.00000|-1385.00000, 520.00000, 110.80000|305.491407|
|pads02|0.4503937008|-1265.00000, 895.00000, 256.00000|-1265.00000, 1022.00000, 198.80000|127.000000|
|pads12|0.1725476928|-1385.00000, 520.00000, 110.80000|-1295.00000, 1022.00000, 198.80000|510.003922|
|**Combined**|**0.4798943965**|**PASS ≤0.48**|Headroom 0.0001056035|—|

All three variants share this station set. Pad 0 is the summit, pad 1 the north bench, pad 2 the south bench. A single pad has zero internal height differences. West includes the ascent from the new tie. Cross-route rows include common samples, skipping identical pairs. Only the three single-route rows floor distances at 1 m. Rechecking those rows without the floor yields the same combined maximum. The largest ratio comes from two road samples on the common climb. A second enumeration from the exported polylines checked all 18 maxima using explicit pad grids. The verification script below runs independently of the spatial index.

This is an all-space certificate for the finite station set. At every station its own cone enforces its elevation in any feasible interval. Thus no pair can have an elevation difference greater than k times its distance. Conversely the triangle inequality makes every lower cone no higher than every upper cone at every point. For a flat square the nearest lattice sample realizes both extrema. The smoothed expression can still leave the interval slightly.

|Contact|1 m stations inside|First dense s|Last dense s|Common y|
|---|---:|---:|---:|---:|
|pad0|100|2497.8979|2606.8377|256|
|pad1|15|811.8004|826.6866|110.8|
|pad2|38|1824.8883|1862.2868|198.8|

The contact bounds include any gaps. All sampled road points inside a square match its level, including the final summit station. The first two hairpin midpoints have the corresponding bench elevations. The program stops before the terrain build if the unfloored maximum exceeds 0.48 or the requested k.

## Gate table

|Gate|G1|G2|G3|
|---|---:|---:|---:|
|k / final w (m)|0.50 / 1|0.48 / 1|0.49 / 1|
|Original entry and plan|PASS|PASS|PASS|
|Nonempty band, all stations|PASS|PASS|PASS|
|Roads overall|FAIL|FAIL|FAIL|
|Terrain overall|FAIL|FAIL|FAIL|

**Stop before S2a-1.** The band is feasible but both road and terrain gates still fail after the single tuning pass. Bold values in the detailed tables fail with signed differences from the limit. Units are metres and percentage points unless marked.

### Original ground and plan

All variants use the same deck. At 608 summit entry samples the original centre / left / right maxima are 0.31840 / 3.89931 / 3.89931 against 3 / 4 / 4. The 280 north samples give 0.71824 / 3.18135 / 2.45714. West stays at x ≤ −905 until the shared climb. No hairpin crosses the entry line. The maximum summit deck departure from G is 5.73527 against 6. Propagated interval gap is zero. Leg 1 uses the E2 low-start exception.

|Design|First leg mean|Post-ramp minimum|Max rate on legs|North bench level / minimum|South bench level / minimum|Min turn °|
|---|---:|---:|---:|---:|---:|---:|
|G1|0.16046|0.24500|0.24500|110.800 / 74.636|198.800 / 184.495|151.629|
|G2|0.16046|0.24500|0.24500|110.800 / 74.636|198.800 / 184.495|151.629|
|G3|0.16046|0.24500|0.24500|110.800 / 74.636|198.800 / 184.495|151.629|

### Terrain

|Metric|Limit|G1|G2|G3|
|---|---:|---:|---:|---:|
|Peak|≥255|256.02794|256.02794|256.02794|
|E2 cap diagnostic|≤256|**256.02794 (+0.02794)**|**256.02794 (+0.02794)**|**256.02794 (+0.02794)**|
|Unchanged edge excess|≤0|**0.0763286 (+0.0763286)**|**0.0454463 (+0.0454463)**|**0.0619864 (+0.0619864)**|
|Unchanged failures|≤0|**30 (+30)**|**22 (+22)**|**38 (+38)**|
|Area >100 m, km²|≥0.27|0.371920|0.374544|0.373264|
|Area >150 m, km²|—|0.233600|0.234704|0.234032|
|Summit range|≤1.5|0.0230|0.0230|0.0230|
|North range|≤1.5|0.157|0.157|0.157|
|South range|≤1.5|0.006|0.006|0.006|
|Pad curvature, 1/m|≤0.05|**1.05739 (+1.00739)**|**1.01403 (+0.96403)**|**1.03571 (+0.98571)**|
|Changed 4 m step|≤2.4|2.1928|2.1646|2.1860|
|Bad changed edges|≤0|0|0|0|
|West cliff %|≤20|8.617|8.610|8.612|
|Slope median|—|0.4999|0.4799|0.4899|
|Slope p90|—|0.5010|0.4807|0.4908|
|Unflagged gradient >0.6, %|—|0.00|0.00|0.00|
|Vista Hills delta|≤3|**92.67 (+89.67)**|**94.77 (+91.77)**|**93.72 (+90.72)**|
|Hill Park delta|≤3|0.37|0.38|0.38|
|Suburbs delta|≤0|**19.99 (+19.99)**|**20.03 (+20.03)**|**20.01 (+20.01)**|
|North massif delta|≤0|**46.66 (+46.66)**|**46.67 (+46.67)**|**46.67 (+46.67)**|
|East bleed|≤0|**45.46 (+45.46)**|**47.61 (+47.61)**|**46.53 (+46.53)**|
|Max on x = −845|—|101.956|104.517|103.234|
|River source|—|58.7|59.3|59.0|
|Waterfall drop|=18|**17.9943651 (-0.0056349)**|**17.9935516 (-0.0064484)**|**17.9939811 (-0.0060189)**|
|Waterfall run|≤12|12.0|12.0|12.0|

## Roads

All ordinary decks are 15 m wide and all returns 18 m. The smallest measured return exceeds 150°. The west route includes its shared ascent. The north route is identical across variants. The ridge mean uses the previous 8% check conservatively. The 0.50 cross-slope check from #424 is retained separately from the wall test.

### I5 to summit

|Metric|Limit|G1|G2|G3|
|---|---:|---:|---:|---:|
|Length (2,000–3,200)|—|2606.84|2606.84|2606.84|
|Sinuosity|≥2.2|5.412|5.412|5.412|
|Min heading span / 120 m, °|≥12|13.30|13.30|13.30|
|Turns ≥150°|≥3|3|3|3|
|Ordinary radius|≥30|36.41|36.41|36.41|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤10|8.328|8.328|8.328|
|Ordinary left|≤4|3.770|3.896|3.729|
|Ordinary right|≤4|3.753|3.602|3.677|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|4.422|4.614|4.329|
|Pad right|≤5|4.387|4.203|4.296|
|Peak transverse slope|≤0.50|**0.5900 (+0.0900)**|**0.5846 (+0.0846)**|**0.5883 (+0.0883)**|
|Wall %|≤15|11.399|3.030|6.172|
|Fall-line run|≤60|**373.89 (+313.89)**|**373.89 (+313.89)**|**373.89 (+313.89)**|
|Corridor samples|—|39704|39704|39704|
|heightAt|≤0.10|**0.92816 (+0.82816)**|**0.87765 (+0.77765)**|**0.89115 (+0.79115)**|
|Cannon hit|≤0.15|**1.26622 (+1.11622)**|**1.21405 (+1.06405)**|**1.26088 (+1.11088)**|
|Missed rays|≤0|0|0|0|

### I9 west ridge to summit

|Metric|Limit|G1|G2|G3|
|---|---:|---:|---:|---:|
|Length|—|2676.44|2676.44|2676.44|
|Ordinary radius|≥30|30.00|30.00|30.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|7.713|7.713|7.713|
|Ordinary left|≤4|3.770|3.896|3.729|
|Ordinary right|≤4|3.753|3.602|3.677|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|4.422|4.614|4.329|
|Pad right|≤5|4.387|4.203|4.296|
|Peak transverse slope|≤0.50|**0.5516 (+0.0516)**|**0.5342 (+0.0342)**|**0.5460 (+0.0460)**|
|Wall %|≤15|7.648|0.672|3.116|
|Fall-line run|≤60|**373.89 (+313.89)**|**373.89 (+313.89)**|**373.89 (+313.89)**|
|Corridor samples|—|40443|40443|40443|
|heightAt|≤0.10|**0.92816 (+0.82816)**|**0.87765 (+0.77765)**|**0.89115 (+0.79115)**|
|Cannon hit|≤0.15|**1.26622 (+1.11622)**|**1.21405 (+1.06405)**|**1.26088 (+1.11088)**|
|Missed rays|≤0|0|0|0|

### I9 to F2

|Metric|Limit|G1|G2|G3|
|---|---:|---:|---:|---:|
|Length|—|1524.49|1524.49|1524.49|
|Ordinary radius|≥30|40.00|40.00|40.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|5.995|5.995|5.995|
|Ordinary left|≤4|2.957|2.911|2.935|
|Ordinary right|≤4|2.743|2.709|2.727|
|Peak transverse slope|≤0.50|0.4315|0.4220|0.4262|
|Wall %|≤15|0.000|0.000|0.000|
|Fall-line run|≤60|27.94|27.94|27.94|
|Corridor samples|—|23004|23004|23004|
|heightAt|≤0.10|**0.64338 (+0.54338)**|**0.62270 (+0.52270)**|**0.63311 (+0.53311)**|
|Cannon hit|≤0.15|**0.74884 (+0.59884)**|**0.72634 (+0.57634)**|**0.73787 (+0.58787)**|
|Missed rays|≤0|0|0|0|

## Failure map

### Initial → final

|Design|w|Empty land nodes|Max gap|Steps >2.4 within / beyond 120 m|Summit ordinary max|Turn max|
|---|---:|---:|---:|---|---:|---:|
|G1|3|0|0.00000|385 / 0|3.96970|4.25968|
|G1|1|0|0.00000|0 / 0|3.77021|4.42205|
|G2|2|0|0.00000|258 / 0|4.35194|5.07165|
|G2|1|0|0.00000|0 / 0|3.89597|4.61410|
|G3|1.5|0|0.00000|370 / 3|3.79896|4.36215|
|G3|1|0|0.00000|0 / 0|3.72856|4.32912|

The tuning pass lowered w to 1 and limited the target's control differences. The step counts above use raw unflagged nodes before exemption. Road distance uses nearest sampled road station. The grid gap is sampled separately from the exact pair test.

### Protected regions

|Design|Region|Failed nodes|Peak x, z|Delta|Excess|
|---|---|---:|---|---:|---:|
|G1|suburb|393176|-1432, 220|19.9931452|19.9931452|
|G1|north|430661|-1300, 352|46.6649980|46.6649980|
|G1|bleed|194186|-904, 976|45.4601278|45.4601278|
|G1|vista|4685|-1064, 1128|92.6701979|89.6701979|
|G2|suburb|393176|-1432, 220|20.0328321|20.0328321|
|G2|north|430661|-1300, 352|46.6748054|46.6748054|
|G2|bleed|194186|-904, 984|47.6115234|47.6115234|
|G2|vista|4992|-1064, 1128|94.7713433|91.7713433|
|G3|suburb|393176|-1432, 220|20.0129887|20.0129887|
|G3|north|430661|-1300, 352|46.6699017|46.6699017|
|G3|bleed|194186|-904, 980|46.5289273|46.5289273|
|G3|vista|4845|-1064, 1128|93.7207693|90.7207693|


### Why the protected-area gate cannot pass with these stations

At the Vista Hills node (−1064,1128), the original ground is 44.90737. The nearest summit corner (−1185,895) is a station at 256, only 262.54523 away. Even at k = 0.50 this single lower cone forces h ≥124.72738. The final smooth maximum cannot reduce it. That exceeds the protected ceiling of 47.90737 by **at least 76.82002 m** independent of T, w, bench heights, road grades and wall allowances. Lower k makes this bound stricter. The actual worst Vista change is larger because other stations contribute higher lower bounds.

At fixed elevation, this pair alone requires 153.64003 m of extra separation at k = 0.50. The smallest specification change worth testing is to restrict the band to the construction region and define a smooth transition outside it. This would need explicit approval and another step and curvature survey. A change to cut/fill or wall limits cannot resolve this pair.

```sh
node --input-type=module <<'JS'
import {baseHeightFn} from './js/world2/terrain.js';
const d = Math.hypot(121,233), base = baseHeightFn(-1064,1128);
const lower = 256 - 0.5*d, excess = lower - base - 3;
console.log({d,base,lower,excess,extraDistance:2*excess});
JS
```

### Other failures and smallest changes to test

G2 has the lowest measured summit cross slope, wall share, curvature and corridor errors among the three. All variants already pass the ordinary and hairpin cut/fill limits. The following suggestions were not applied.

- **Cross slope and fall line.** At (−981.9,445.4) G2 exceeds 0.50 by 0.08460. The longest shared run spans summit s = 1421.50–1795.40 and exceeds the allowed distance by 313.89. Check the target gradient across the full 25 m buffer. First try matching the local target to the deck with a lateral gradient across the shared arc so the terrain gradient no longer follows the road.
- **Curvature.** G2 reaches 1.01403/m near (−1163,756), an excess of 0.96403/m. The cone extrema can switch abruptly even with a smooth target. Test a local smooth interpolant constrained between the certified bounds and recheck the 1 m Hessian. This would change the prescribed expression.
- **Accuracy.** G2 exceeds the lookup limit by 0.77765 at (−1199.5,750.5) and the collider limit by 1.06405 at (−1038.5,985.5). Check a finer shared height and collision grid only on affected chunks after resolving sharp transitions. The northern branch also fails both accuracy gates.
- **Original steps, waterfall and bleed.** The 2.4 m limit passes on changed cells. The near-original comparisons fail even though all raw steps tested are below 2.4 m. Preserve the original exactly beyond a revised boundary, including the prescribed ledge. Its G2 drop is short by 0.00645 m. The separate 256 m reference shown above is an inherited diagnostic. The maximum is inside the plateau at (−1200,848) and the ≥255 gate passes.

The first and last chainages include gaps. Terrain s uses the closest summit station. L and R measure absolute edge error. Wall rows locate slopes above 0.55 contributing to the 15% length gate. Repeated pad transition samples count per lattice.

### G1

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|collider ≤0.15|158|206|0.0–302.5|-810.5, 548.5|0.27671|+0.12671|
|summit|entry|cross ≤0.5|1|213|197.5–303.5|-867.7, 496.5|0.51552|+0.01552|
|summit|entry|lookup ≤0.1|358|777|0.0–303.5|-810.5, 548.5|0.28527|+0.18527|
|summit|mid-route|collider ≤0.15|1652|8059|310.0–2349.3|-1038.5, 985.5|1.26622|+1.11622|
|summit|mid-route|cross ≤0.5|54|1053|304.0–2310.9|-981.9, 445.4|0.59003|+0.09003|
|summit|mid-route|lookup ≤0.1|1801|10039|303.0–2344.3|-1033.5, 414.5|0.90054|+0.80054|
|summit|mid-route|wall ≤0.55|5|578|330.0–1428.0|-979.1, 446.2|0.59115|+0.04115|
|summit|hairpin pad|collider ≤0.15|185|1272|805.3–2477.9|-1285.5, 842.5|0.99098|+0.84098|
|summit|hairpin pad|cross ≤0.5|1|9|841.1–845.0|-1370.4, 514.4|0.51145|+0.01145|
|summit|hairpin pad|lookup ≤0.1|180|1392|805.3–2477.9|-1236.5, 1014.5|0.87916|+0.77916|
|summit|hairpin pad|wall ≤0.55|1|19|831.6–840.6|-1388.0, 535.7|0.58355|+0.03355|
|summit|summit area|collider ≤0.15|273|1950|2303.4–2606.8|-1266.5, 757.5|1.18251|+1.03251|
|summit|summit area|cross ≤0.5|1|3|2412.8–2413.8|-1287.3, 819.8|0.50156|+0.00156|
|summit|summit area|lookup ≤0.1|260|1996|2303.4–2606.8|-1302.5, 805.5|0.92816|+0.82816|
|west|mid-route|collider ≤0.15|2119|8909|0.0–2418.9|-1038.5, 985.5|1.26622|+1.11622|
|west|mid-route|cross ≤0.5|59|851|462.0–2380.5|-1320.2, 520.9|0.55163|+0.05163|
|west|mid-route|lookup ≤0.1|2269|10959|0.0–2414.0|-969.5, 738.5|0.88967|+0.78967|
|west|mid-route|wall ≤0.55|4|393|948.9–1497.6|-947.5, 795.6|0.57491|+0.02491|
|west|hairpin pad|collider ≤0.15|185|1272|875.0–2547.5|-1285.5, 842.5|0.99098|+0.84098|
|west|hairpin pad|cross ≤0.5|1|9|910.7–914.7|-1370.4, 514.4|0.51145|+0.01145|
|west|hairpin pad|lookup ≤0.1|180|1392|875.0–2547.5|-1236.5, 1014.5|0.87916|+0.77916|
|west|hairpin pad|wall ≤0.55|1|19|901.3–910.2|-1388.0, 535.7|0.58355|+0.03355|
|west|summit area|collider ≤0.15|273|1950|2373.0–2676.4|-1266.5, 757.5|1.18251|+1.03251|
|west|summit area|cross ≤0.5|1|3|2482.4–2483.4|-1287.3, 819.8|0.50156|+0.00156|
|west|summit area|lookup ≤0.1|260|1996|2373.0–2676.4|-1302.5, 805.5|0.92816|+0.82816|
|terrain|entry|unchanged ≤0|15|28|173.5–186.5|-868.0, 572.0|0.05263|+0.05263|
|terrain|mid-route|curvature ≤0.05|1098|5389|696.9–2451.7|-1163.0, 756.0|1.05739|+1.00739|
|terrain|mid-route|unchanged ≤0|1|2|320.0–323.5|-932.0, 468.0|0.07633|+0.07633|
|terrain|hairpin pad|curvature ≤0.05|127|531|805.8–2477.9|-1384.0, 516.0|0.93977|+0.88977|
|terrain|summit area|curvature ≤0.05|233|1114|2280.9–2606.8|-1304.0, 833.0|0.97796|+0.92796|
|north|entry|collider ≤0.15|125|512|1246.3–1524.5|-656.5, -1174.5|0.48275|+0.33275|
|north|entry|lookup ≤0.1|147|666|1246.3–1524.5|-656.5, -1174.5|0.46571|+0.36571|
|north|mid-route|collider ≤0.15|696|1449|0.0–1245.3|-1322.5, -582.5|0.74884|+0.59884|
|north|mid-route|lookup ≤0.1|927|2061|0.0–1245.3|-1321.5, -584.5|0.64338|+0.54338|

### G2

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|collider ≤0.15|175|231|0.0–302.5|-737.5, 695.5|0.30801|+0.15801|
|summit|entry|lookup ≤0.1|371|812|0.0–303.5|-737.5, 695.5|0.31862|+0.21862|
|summit|mid-route|collider ≤0.15|1530|7587|310.0–2349.3|-1038.5, 985.5|1.21405|+1.06405|
|summit|mid-route|cross ≤0.5|4|328|324.0–1417.5|-981.9, 445.4|0.58460|+0.08460|
|summit|mid-route|lookup ≤0.1|1669|9352|303.0–2344.3|-1199.5, 750.5|0.87765|+0.77765|
|summit|mid-route|wall ≤0.55|2|158|342.0–1117.1|-980.0, 445.9|0.58584|+0.03584|
|summit|hairpin pad|collider ≤0.15|175|1255|805.3–2477.9|-1282.5, 841.5|0.96866|+0.81866|
|summit|hairpin pad|lookup ≤0.1|170|1354|805.3–2477.9|-1301.5, 850.5|0.83969|+0.73969|
|summit|summit area|collider ≤0.15|256|1865|2303.4–2606.8|-1266.5, 757.5|1.13337|+0.98337|
|summit|summit area|lookup ≤0.1|249|1935|2303.4–2606.8|-1302.5, 801.5|0.86915|+0.76915|
|west|mid-route|collider ≤0.15|1969|8066|0.0–2418.9|-1038.5, 985.5|1.21405|+1.06405|
|west|mid-route|cross ≤0.5|3|151|1130.7–1487.1|-1138.4, 572.4|0.53415|+0.03415|
|west|mid-route|lookup ≤0.1|2115|9878|0.0–2414.0|-1199.5, 750.5|0.87765|+0.77765|
|west|mid-route|wall ≤0.55|1|36|1169.2–1186.7|-1123.4, 575.2|0.55302|+0.00302|
|west|hairpin pad|collider ≤0.15|175|1255|875.0–2547.5|-1282.5, 841.5|0.96866|+0.81866|
|west|hairpin pad|lookup ≤0.1|170|1354|875.0–2547.5|-1301.5, 850.5|0.83969|+0.73969|
|west|summit area|collider ≤0.15|256|1865|2373.0–2676.4|-1266.5, 757.5|1.13337|+0.98337|
|west|summit area|lookup ≤0.1|249|1935|2373.0–2676.4|-1302.5, 801.5|0.86915|+0.76915|
|terrain|entry|unchanged ≤0|16|22|156.5–180.5|-848.0, 564.0|0.04545|+0.04545|
|terrain|mid-route|curvature ≤0.05|986|4368|696.9–2451.7|-1163.0, 756.0|1.01403|+0.96403|
|terrain|hairpin pad|curvature ≤0.05|118|471|805.8–2477.9|-1241.0, 1018.0|0.93022|+0.88022|
|terrain|summit area|curvature ≤0.05|228|1040|2281.9–2606.8|-1303.0, 807.0|0.93583|+0.88583|
|north|entry|collider ≤0.15|123|510|1246.3–1524.5|-656.5, -1174.5|0.46852|+0.31852|
|north|entry|lookup ≤0.1|146|670|1246.3–1524.5|-656.5, -1174.5|0.45174|+0.35174|
|north|mid-route|collider ≤0.15|692|1437|0.0–1245.3|-1322.5, -582.5|0.72634|+0.57634|
|north|mid-route|lookup ≤0.1|922|2037|0.0–1245.3|-1321.5, -584.5|0.62270|+0.52270|

### G3

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|collider ≤0.15|157|205|0.0–302.5|-810.5, 548.5|0.27382|+0.12382|
|summit|entry|cross ≤0.5|1|138|201.5–270.0|-866.9, 494.4|0.50665|+0.00665|
|summit|entry|lookup ≤0.1|364|783|0.0–303.5|-810.5, 548.5|0.28242|+0.18242|
|summit|mid-route|collider ≤0.15|1634|8080|310.0–2349.3|-1041.5, 978.5|1.26088|+1.11088|
|summit|mid-route|cross ≤0.5|4|867|312.5–1429.5|-981.9, 445.4|0.58833|+0.08833|
|summit|mid-route|lookup ≤0.1|1773|10031|303.0–2344.3|-1033.5, 414.5|0.88077|+0.78077|
|summit|mid-route|wall ≤0.55|3|304|336.0–1405.0|-980.0, 445.9|0.58938|+0.03938|
|summit|hairpin pad|collider ≤0.15|184|1282|805.3–2477.9|-1282.5, 841.5|0.97123|+0.82123|
|summit|hairpin pad|cross ≤0.5|2|6|842.1–845.0|-1371.5, 524.5|0.50379|+0.00379|
|summit|hairpin pad|lookup ≤0.1|180|1406|805.3–2477.9|-1301.5, 850.5|0.85867|+0.75867|
|summit|hairpin pad|wall ≤0.55|1|18|831.6–840.1|-1388.0, 535.7|0.57855|+0.02855|
|summit|summit area|collider ≤0.15|266|1915|2303.4–2606.8|-1266.5, 757.5|1.15816|+1.00816|
|summit|summit area|lookup ≤0.1|257|1988|2303.4–2606.8|-1302.5, 803.5|0.89115|+0.79115|
|west|mid-route|collider ≤0.15|2090|8844|0.0–2418.9|-1041.5, 978.5|1.26088|+1.11088|
|west|mid-route|cross ≤0.5|3|648|915.0–1499.1|-1156.6, 563.5|0.54603|+0.04603|
|west|mid-route|lookup ≤0.1|2232|10829|0.0–2414.0|-1102.5, 900.5|0.87789|+0.77789|
|west|mid-route|wall ≤0.55|2|149|1124.2–1474.6|-947.5, 796.1|0.56769|+0.01769|
|west|hairpin pad|collider ≤0.15|184|1282|875.0–2547.5|-1282.5, 841.5|0.97123|+0.82123|
|west|hairpin pad|cross ≤0.5|2|6|911.7–914.7|-1371.5, 524.5|0.50379|+0.00379|
|west|hairpin pad|lookup ≤0.1|180|1406|875.0–2547.5|-1301.5, 850.5|0.85867|+0.75867|
|west|hairpin pad|wall ≤0.55|1|18|901.3–909.7|-1388.0, 535.7|0.57855|+0.02855|
|west|summit area|collider ≤0.15|266|1915|2373.0–2676.4|-1266.5, 757.5|1.15816|+1.00816|
|west|summit area|lookup ≤0.1|257|1988|2373.0–2676.4|-1302.5, 803.5|0.89115|+0.79115|
|terrain|entry|unchanged ≤0|18|32|168.5–183.0|-852.0, 564.0|0.03738|+0.03738|
|terrain|mid-route|curvature ≤0.05|1076|5067|696.9–2451.7|-1163.0, 756.0|1.03571|+0.98571|
|terrain|mid-route|unchanged ≤0|3|6|327.5–363.5|-972.0, 468.0|0.06199|+0.06199|
|terrain|hairpin pad|curvature ≤0.05|124|526|805.8–2477.9|-1384.0, 516.0|0.91269|+0.86269|
|terrain|summit area|curvature ≤0.05|230|1070|2281.9–2606.8|-1303.0, 813.0|0.97734|+0.92734|
|north|entry|collider ≤0.15|124|513|1246.3–1524.5|-656.5, -1174.5|0.47572|+0.32572|
|north|entry|lookup ≤0.1|146|666|1246.3–1524.5|-656.5, -1174.5|0.45880|+0.35880|
|north|mid-route|collider ≤0.15|694|1442|0.0–1245.3|-1322.5, -582.5|0.73787|+0.58787|
|north|mid-route|lookup ≤0.1|923|2053|0.0–1245.3|-1321.5, -584.5|0.63311|+0.53311|

### Fall-line runs

|Design|Route|Start s|End s|End x, z|Length|Over 60|
|---|---|---:|---:|---|---:|---:|
|G1|west|208.48|463.99|-1438.94, 262.90|255.51|195.51|
|G1|west|630.07|706.80|-1269.32, 391.66|76.73|16.73|
|G1|west|762.70|876.45|-1382.13, 493.54|113.74|53.74|
|G1|west|976.76|1187.20|-1107.15, 561.76|210.44|150.44|
|G1|west|1351.15|1467.62|-967.69, 792.88|116.47|56.47|
|G1|west|1491.11|1865.00|-1205.94, 1053.46|373.89|313.89|
|G1|west|1938.73|2104.09|-1106.80, 926.70|165.36|105.36|
|G1|west|2143.07|2301.00|-1162.12, 756.45|157.93|97.93|
|G1|west|2369.47|2433.44|-1285.25, 771.83|63.97|3.97|
|G1|summit|373.48|678.89|-1270.02, 432.93|305.41|245.41|
|G1|summit|692.38|806.84|-1382.13, 493.54|114.45|54.45|
|G1|summit|907.15|1117.59|-1107.15, 561.76|210.44|150.44|
|G1|summit|1281.54|1398.01|-967.69, 792.88|116.47|56.47|
|G1|summit|1421.50|1795.40|-1205.94, 1053.46|373.89|313.89|
|G1|summit|1869.13|2034.49|-1106.80, 926.70|165.36|105.36|
|G1|summit|2073.47|2231.40|-1162.12, 756.45|157.93|97.93|
|G1|summit|2299.87|2363.84|-1285.25, 771.83|63.97|3.97|
|G2|west|208.48|463.99|-1438.94, 262.90|255.51|195.51|
|G2|west|630.07|706.80|-1269.32, 391.66|76.73|16.73|
|G2|west|761.76|876.45|-1382.13, 493.54|114.69|54.69|
|G2|west|1079.73|1187.20|-1107.15, 561.76|107.47|47.47|
|G2|west|1491.11|1865.00|-1205.94, 1053.46|373.89|313.89|
|G2|west|1938.73|2006.64|-1170.55, 998.27|67.90|7.90|
|G2|west|2143.07|2270.52|-1137.12, 773.76|127.44|67.44|
|G2|summit|371.98|678.89|-1270.02, 432.93|306.91|246.91|
|G2|summit|692.38|806.84|-1382.13, 493.54|114.45|54.45|
|G2|summit|1010.12|1117.59|-1107.15, 561.76|107.47|47.47|
|G2|summit|1421.50|1795.40|-1205.94, 1053.46|373.89|313.89|
|G2|summit|1869.13|1937.03|-1170.55, 998.27|67.90|7.90|
|G2|summit|2073.47|2200.91|-1137.12, 773.76|127.44|67.44|
|G3|west|208.48|463.99|-1438.94, 262.90|255.51|195.51|
|G3|west|630.07|706.80|-1269.32, 391.66|76.73|16.73|
|G3|west|762.70|876.45|-1382.13, 493.54|113.74|53.74|
|G3|west|976.76|1187.20|-1107.15, 561.76|210.44|150.44|
|G3|west|1351.15|1467.62|-967.69, 792.88|116.47|56.47|
|G3|west|1491.11|1865.00|-1205.94, 1053.46|373.89|313.89|
|G3|west|1938.73|2029.13|-1152.03, 985.54|90.39|30.39|
|G3|west|2143.07|2301.00|-1162.12, 756.45|157.93|97.93|
|G3|west|2369.47|2429.94|-1282.69, 769.46|60.47|0.47|
|G3|summit|372.48|678.89|-1270.02, 432.93|306.41|246.41|
|G3|summit|692.38|806.84|-1382.13, 493.54|114.45|54.45|
|G3|summit|907.15|1117.59|-1107.15, 561.76|210.44|150.44|
|G3|summit|1281.54|1398.01|-967.69, 792.88|116.47|56.47|
|G3|summit|1421.50|1795.40|-1205.94, 1053.46|373.89|313.89|
|G3|summit|1869.13|1959.52|-1152.03, 985.54|90.39|30.39|
|G3|summit|2073.47|2231.40|-1162.12, 756.45|157.93|97.93|
|G3|summit|2299.87|2360.34|-1282.69, 769.46|60.47|0.47|

Test a local heading change away from the gradient in these ranges. The ledge deficit is measured from (−886,362) to (−874,362). Preserve this reach and unchanged edges when defining the boundary of the band.

### Reproduce all numbers and figures

Run from the repository root with Node 24.22.3.

```sh
node tools/world2/mountain_horseshoe_g.mjs G1 --pairs > /tmp/certificate.jsonl
for v in G1 G2 G3; do
  node tools/world2/mountain_horseshoe_g.mjs "$v" --verify > "/tmp/$v-verify"
  node tools/world2/mountain_horseshoe_g.mjs "$v" --trial > "/tmp/$v-trial"
  node tools/world2/mountain_horseshoe_g.mjs "$v" > "/tmp/$v.jsonl"
done
```

The --verify check evaluates both envelopes at all 20,632 stations, then compares the index against direct enumeration at 151 off-grid points. Maximum absolute error was below 1.2 × 10⁻¹³ m in all variants.

Use --plan for the plan and two original entry records, --pairs to include the pair certificate. Full runs then print edge percentiles and grid counts, survey and gates, three sections, accuracy and [x,y,z,width] polylines per route, failure ranges and protectedMap. The latter encodes [z, first x, last x, peak delta, peak x] at 4 m spacing. Failed preflight stops construction. Inspect full-run gate and accuracy flags even on a clean process exit.


Each failure has a route (south means west ridge), zone, gate, limit, inclusive chainage bounds, start and end coordinates, peak and all points. Point fields are [s, station/cell x, station/cell z, value, signed offset, measured x, measured z]. Grid runs group adjacent x samples at fixed z in scan order. Curvature uses each pad's own lattice. Lookup and collider points use the nearest station on their own route. For example, print every G1 range including **all** cell coordinates and station offsets with the following command. Change the filename for G2 or G3.

```sh
node --input-type=module <<'EOF'
import {readFileSync} from 'node:fs';
for(const line of readFileSync('/tmp/G1.jsonl','utf8').trim().split('\n')) {
  const f=JSON.parse(line).failure;
  if(f) console.log(JSON.stringify([f.route,f.area,f.gate,f.from,f.to,f.start,f.end,f.points]));
}
EOF
```

Classify x > −905 first, then a hairpin station, a cell within 9 m of a nearest hairpin station or either bench square, then the summit within radius 100 m. All other points are mid-route. A zone label never changes the edge allowance, which follows actual deck width.

### Independent certificate check

With Python 3 and NumPy, run after generating the JSONL files above. This checks the identical shared suffix and every table row against the full Cartesian products in batches.

```sh
python3 - <<'PY'
import numpy as np,json,itertools
d=list(map(json.loads,itertools.islice(open('/tmp/G1.jsonl'),15)))
t=d[5]['tie']
west,north,summit=[np.array(d[i]['polyline'])[:,:3] for i in (10,12,14)]
def idx(line):return np.linalg.norm(line[:,[0,2]]-t[:2],axis=1).argmin()
a,b=idx(summit),idx(west)
assert np.allclose(west[b:],summit[a:],atol=1e-9,rtol=0)
def lattice(line):
 s=np.r_[0,np.hypot(*np.diff(line[:,[0,2]],axis=0).T).cumsum()]
 u=np.r_[np.arange(0,s[-1],1),s[-1]]
 return np.array([np.interp(u,s,c) for c in line.T]).T
shared=lattice(summit[a:])
g={'summit':np.vstack([lattice(summit[:a+1])[:-1],shared]),'west':np.vstack([lattice(west[:b+1])[:-1],shared]),'north':lattice(north)}
for i,(x,z,r,y) in enumerate(d[0]['pads']):
 xs,zs=np.mgrid[x-r:x+r+1,z-r:z+r+1]
 g['pad'+str(i)]=np.stack((xs.ravel(),np.full(xs.size,y),zs.ravel()),axis=1)
for name,p in d[3]['cert']['pairs'].items():
 if name.startswith('pads'): l,r=['pad'+i for i in name[-2:]]
 elif '-' in name:l,r=name.split('-')
 else:l=r=name
 q=g[r];best=0
 for group in np.array_split(g[l],max(1,len(g[l])//50)):
  x,y,z=(group[:,None,:]-q[None,:,:]).T
  dist=x*x+z*z
  if l==r:dist=np.maximum(1,dist)
  assert not np.any((dist==0)&(y!=0))
  dist[dist==0]=1
  best=max(best,np.sqrt((y*y/dist).max()))
 print(name,best,abs(p['ratio']-best))
 assert abs(p['ratio']-best)<1e-8
PY
```

## Figures

North up. Gold traces I5 to the summit, cyan the ridge, white squares the pads, dashed white x = −905. Contours are 20 m apart and scale bars span 300 m. Sections from left to right show the north turn, a middle arc station and the south turn. Each panel spans ±25 m on both axes with 5 m grid lines. Gold is the horizontal deck, white the ground, blue fill and red cut. Positive offset follows (−sin heading, cos heading).

### G1

![G1 contours and routes](horseshoe-G1.png)

![G1 transverse sections](horseshoe-sections-G1.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|110.800|110.777|107.129|
|1330.031|15.000|154.559|158.288|157.074|
|1847.039|18.000|198.800|198.639|198.534|

### G2

![G2 contours and routes](horseshoe-G2.png)

![G2 transverse sections](horseshoe-sections-G2.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|110.800|110.780|107.275|
|1330.031|15.000|154.559|158.220|152.604|
|1847.039|18.000|198.800|198.646|198.545|

### G3

![G3 contours and routes](horseshoe-G3.png)

![G3 transverse sections](horseshoe-sections-G3.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|110.800|110.779|107.202|
|1330.031|15.000|154.559|158.236|154.809|
|1847.039|18.000|198.800|198.642|198.540|


## Plan and terrain formula


The plan uses polar coordinates about O = (−1230,850), angles in radians, chord chainage and the original S1 baseHeightFn for entry. Start with vector (495,−150) at I5, direction σ = −1, positive inward rate p and q = sqrt(1−p²). G is only a deck planning reference. Use 256 through radius 59, then interpolate linearly through (165,202.5), (205,196.5), (360,116), (405,107.9) and continue at −0.59. It flattens near each return to accommodate level contacts. The terrain target below uses its own 0.42 cone.

|Design|Initial p|Hold|Ramp|Outer p|North entry r|Inner p|South entry r|Top entry r|End r|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|All|0.004|260|45|0.245|388|0.160|200|85|36|

1. Hold the starting speed, then increase p linearly over the ramp distance to the outer value. Integrate at half-metre increments with midpoint p. Decrease r by 0.5p and θ by 0.5q/(r_old−0.25p). Continue the outer leg to the north entry radius. Drive successive legs to the south, top and end radii, turning at each except the last. Each radial segment uses ceil(2 × radial loss / terminal rate) equal radius intervals. For positive decrement Δ, advance θ by σΔq/r using midpoint radius and speed. On the leg after the north turn interpolate p from outer to inner linearly over the first 10 m of radial loss. After the south return interpolate 0.16 to 0.15 over the first 10 m of radial loss and use 0.15 through the end. Use θ + σ acos(−p) for heading and abs(q/r + (dp/ds)/q) for curvature.
2. All turns use R = 15, α = acos(p), m = entry radius − R sin α. In the frame of the entry radial vector use (m + R cos a, σR(sin a − p)) for a from π/2 − α through π/2 + α over 2 ceil(2Rα) intervals. Exit at radius m − R sin α and reverse σ. Use axis-aligned squares centred at (−1230,850), (−1415,490), (−1265,1052), half-sides 45,30,30 and levels 256,110.8,198.8. The north bench moves outward toward the west cliff and touches the northern survey boundary at z = 460. The south bench moves west and south. Both obey the 3 m G allowance and the older 256 − 0.55(r−75) minimum.
3. On the summit route start with G ±6. At x > −905 intersect with original centre ±3 and both edge heights ±4 (±5 on returns). Intersect with level ±0.4799d for each pad, using distance to the continuous square and fixing stations within 0.51 m to the level. Fix I5 to original ground and the endpoint to 256. Propagate adjacent bounds at 12% of chord length in both directions. Then iterate all summit station pairs with cap 0.4799 times planar distance and both grade sweeps until maximum update is below 1e−8. For each pair tighten both lower bounds by the other lower bound minus the cap and both uppers by the other upper plus the cap. Reject empty intervals. Their midpoints supply y.
4. E(a,b,x) is S1 clamped cubic ease, including reversed endpoints. Use the complete S1 function with its spurs, city mask, valley and offshore. Before the valley return, mix the Palma bed toward 44 − 18 E(−886,−874,x) with weight E(−946,−886,x) E(−814,−874,x) E(72,12,d) using valley distance d. Call the resulting terrain H.
5. At the first summit station with s ≥705, make a single tie at (−1294.68163,442.61018), y = 98.55830, s = 705.37974. Interpolate linearly at integer metres on the prefix, common ascent, west approach and north branch separately, keeping exact endpoints. The prefix and west approach exclude their last point in the union. Both reference the same ascent, and I9 appears only once. For every pad use both integer offsets from −half-side through +half-side inclusive. Rounding both local offsets to the closest in-bounds integer gives the closest station.
6. Define S±(a,b,w) = (a+b ± hypot(a−b,w))/2. The raw target is H + M (S−(256,274−0.42r,20) − H). In polar coordinates ρ,θ about (−1120,720), V = E(285,410,ρ) E(700,640,ρ) E(0.4,0.66,θ) E(1.72,1.44,θ). M = E(−1450,−1354,x) E(−905,−1015,x) E(460,556,z) E(1282,1066,z) (1−V). Initial trials use this raw target.
7. Final T uses a 55 × 69 lattice from (−1584,320) in 16 m increments initialized with the raw target. In increasing z then x order, balance each control with its left then previous-row neighbour. If the absolute difference exceeds 8.8, transfer half the excess from higher to lower. Repeat until the largest visited excess is below 1e−8. This only prepares controls. Evaluate B with tensor cubic B-spline weights [(1−t)³,4−6t²+3t³,1+3t+3t²−3t³,t³]/6 from floor−1 through floor+2 for each fractional coordinate. Each partial derivative inside the survey is bounded by 0.55 up to numerical tolerance. T = H + (B−H) E(−1536,−1456,x) E(−760,−840,x) E(372,452,z) E(1368,1288,z). Skip B where this product vanishes.
8. At horizontal distance dᵢ from each station, U = minᵢ(yᵢ + k dᵢ), Lw = maxᵢ(yᵢ − k dᵢ). Use the exact extrema via bounding boxes and height ranges. Return S+(S−(T,U,w),Lw,w) everywhere. No residual or final mask. The cone target has slope 0.42, but the final slope distribution reflects the active envelope.
9. For every unflagged cardinal comparison, if either endpoint moves more than 0.05 use the 2.4 limit. Otherwise compare to the original absolute difference with 1e−9 roundoff tolerance. Count directed comparisons. The same edge may occur twice. All three peak nodes are on the summit square. The 256 cap is also shown for continuity with E2.

## Ridge and measurement details

- Record six gives westControls and tie [x,z,y,s]. From I9 use (−1420,100), (−1445,315), (−1300,350), a point 52 m behind the tie along its tangent, and the tie itself. Use 30 m tangent fillets, joining on the outer leg. Assert identical x,z,y along the shared climb. The 40 m fillet north branch follows I9 (−1420,−200), (−1350,−490), (−1290,−690), (−1380,−930), quarry (−1160,−1000), overlook approach (−920,−1090), F2 (−640,−1180). Intermediate controls are design choices.
- For the ridge approaches only, propagate edge intervals in both directions at 12% per chord metre. Use the midpoint after the smallest common interval expansion consistent with fixed ends. For west use the resulting deck ±2, fixing the last 60 m by interpolation at matching chainage backward from the tie on the summit profile. Intersect with pad and endpoint intervals and propagate adjacent bounds as in step 3. Score original limits, including independent north entry constraints. Report failed flatness cells as the difference below the highest pad sample.
- As in #424, use land nodes in x −1450…−845, z 460…1282 on the 4 m S1 grid. Count 16 m² per node. Test all four cardinal steps including low ground. Slopes and cliff share count heights above 20 m with x ≤ −1370 flagged. At 1 m spacing measure pad ranges including boundaries and maximum absolute Hessian eigenvalue in each surrounding 80 m transition square outside its pad. Protection uses the full ±1664 grid, Vista sector 410…640 and 0.66…1.44 rad, Hill Park radius 170 at (−620,560), suburbs through z = 220, north through 400 excluding the ledge edit and east of −905 from z = 460. Sample the −845 line every 4 m, source (−1080,380) and ledge at z = 362.
- Mean grade sums absolute changes. Numerical grade tolerance is 1e−8 percentage points. Check unwrapped heading range in station-started 120 m windows and fall runs within 12° of either gradient direction. Use 4 m centred gradients every metre to ±25 m, flag walls where slope exceeds 0.55 within ±20 m. Refill S1's Float32 grid and compare its real heightAt and vertical Cannon Trimesh hits to the analytic surface at half-integer cell centres in the union of station half-width discs. Shared samples count per route. These are sampled gates. Junction overlap before the exact tie, continuous extrema, runtime cost and device behaviour remain unverified.
