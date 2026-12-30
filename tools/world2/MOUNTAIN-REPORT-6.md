# Mount Cresta · T-032 L1 S2a-0f · D-312

|Gate|F1|F2|F3|
|---|---:|---:|---:|
|k / final w (m)|0.50 / 1|0.48 / 1|0.46 / 1|
|E2 entry and plan|PASS|PASS|PASS|
|Nonempty band, all stations|FAIL|FAIL|FAIL|
|Roads overall|FAIL|FAIL|FAIL|
|Terrain overall|FAIL|FAIL|FAIL|

**Stop before S2a-1.** Each design exhausted its single tuning pass. The constraints conflict before the target or smoothing width is applied. Values below measure the literal §9.1 expression even where the lower bound exceeds the upper. They are diagnostic. Bold values fail with signed differences from the limit. Units are metres and percentage points unless marked.

|Stations|Minimum k|Allowed interval that works|
|---|---:|---|
|summit|0.475658673|0.475658673…0.50|
|west|0.475658673|0.475658673…0.50|
|north|0.120042366|0.460000000…0.50|
|roads|2.840209194|none|
|Roads + all pads|145.210643595|none|

West includes the shared ascent. F3 already fails summit and west separately. The minimum is the maximum pairwise absolute height difference divided by horizontal distance. Evaluating at either endpoint proves necessity. The triangle inequality gives sufficiency for every point in the plane. For a flat pad only its closest lattice point matters. A nonempty band alone does not guarantee exact interpolation because smooth extrema can overshoot.

### Original ground and plan

All variants use the same deck. At 608 summit entry samples the original centre / left / right maxima are 0.39269 / 3.89931 / 3.89931 against 3 / 4 / 4. The 280 north samples give 0.71824 / 3.18135 / 2.45714. West stays at x ≤ −905 until the shared climb. No hairpin crosses the entry line. The maximum summit deck departure from G is 4.16385 against 6. Propagated interval gap is zero. Leg 1 uses the E2 low-start exception.

|Design|First leg mean|Post-ramp minimum|Max rate on legs|North bench level / minimum|South bench level / minimum|Min turn °|
|---|---:|---:|---:|---:|---:|---:|
|F1|0.16046|0.24500|0.24500|150.868 / 144.005|195.863 / 195.394|151.629|
|F2|0.16046|0.24500|0.24500|150.868 / 144.005|195.863 / 195.394|151.629|
|F3|0.16046|0.24500|0.24500|150.868 / 144.005|195.863 / 195.394|151.629|

### Terrain

|Metric|Limit|F1|F2|F3|
|---|---:|---:|---:|---:|
|Peak|≥255|256.02794|256.02794|256.02794|
|E2 cap diagnostic|≤256|**256.02794 (+0.02794)**|**256.02794 (+0.02794)**|**256.02794 (+0.02794)**|
|Unchanged edge excess|≤0|**0.0483767 (+0.0483767)**|**0.0218781 (+0.0218781)**|**0.0440176 (+0.0440176)**|
|Unchanged failures|≤0|**51 (+51)**|**44 (+44)**|**11 (+11)**|
|Area >100 m, km²|≥0.27|0.360992|0.365328|0.373200|
|Area >150 m, km²|—|0.225392|0.227344|0.232768|
|Summit range|≤1.5|0.0230|0.0230|0.0230|
|North range|≤1.5|**11.973 (+10.473)**|**14.847 (+13.347)**|**18.301 (+16.801)**|
|South range|≤1.5|**5.094 (+3.594)**|**7.294 (+5.794)**|**9.495 (+7.995)**|
|Pad curvature, 1/m|≤0.05|**0.98306 (+0.93306)**|**0.95543 (+0.90543)**|**0.87972 (+0.82972)**|
|Changed 4 m step|≤2.4|2.1958|2.1855|2.0878|
|Bad changed edges|≤0|0|0|0|
|West cliff %|≤20|8.645|8.619|8.609|
|Slope median|—|0.4999|0.4799|0.4600|
|Slope p90|—|0.5012|0.4809|0.4602|
|Unflagged gradient >0.6, %|—|0.00|0.00|0.00|
|Vista Hills delta|≤3|**81.68 (+78.68)**|**85.08 (+82.08)**|**90.33 (+87.33)**|
|Hill Park delta|≤3|0.37|0.38|**4.48 (+1.48)**|
|Suburbs delta|≤0|**18.01 (+18.01)**|**18.05 (+18.05)**|**18.09 (+18.09)**|
|North massif delta|≤0|**40.84 (+40.84)**|**40.85 (+40.85)**|**40.86 (+40.86)**|
|East bleed|≤0|**37.64 (+37.64)**|**39.80 (+39.80)**|**45.80 (+45.80)**|
|Max on x = −845|—|100.281|99.800|101.756|
|River source|—|55.5|56.1|56.7|
|Waterfall drop|=18|**17.9948686 (-0.0051314)**|**17.9942400 (-0.0057600)**|**17.9927406 (-0.0072594)**|
|Waterfall run|≤12|12.0|12.0|12.0|

## Roads

All ordinary decks are 15 m wide and all returns 18 m. The smallest measured return exceeds 150°. The west route includes its shared ascent. The north route is identical across variants. The ridge mean uses the previous 8% check conservatively. The 0.50 cross-slope check from #424 is retained separately from the wall test.

### I5 to summit

|Metric|Limit|F1|F2|F3|
|---|---:|---:|---:|---:|
|Length (2,000–3,200)|—|2565.32|2565.32|2565.32|
|Sinuosity|≥2.2|5.316|5.316|5.316|
|Min heading span / 120 m, °|≥12|13.30|13.30|13.30|
|Turns ≥150°|≥3|3|3|3|
|Ordinary radius|≥30|36.47|36.47|36.47|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤10|8.441|8.441|8.441|
|Ordinary left|≤4|**23.207 (+19.207)**|**23.871 (+19.871)**|**24.538 (+20.538)**|
|Ordinary right|≤4|**15.905 (+11.905)**|**16.879 (+12.879)**|**17.853 (+13.853)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**23.789 (+18.789)**|**24.450 (+19.450)**|**25.110 (+20.110)**|
|Pad right|≤5|**15.369 (+10.369)**|**16.394 (+11.394)**|**17.420 (+12.420)**|
|Peak transverse slope|≤0.50|**0.5918 (+0.0918)**|**0.5871 (+0.0871)**|**0.5221 (+0.0221)**|
|Wall %|≤15|7.619|5.125|0.000|
|Fall-line run|≤60|**291.41 (+231.41)**|**271.42 (+211.42)**|**168.45 (+108.45)**|
|Corridor samples|—|39090|39090|39090|
|heightAt|≤0.10|**0.89902 (+0.79902)**|**0.86609 (+0.76609)**|**0.83437 (+0.73437)**|
|Cannon hit|≤0.15|**1.18387 (+1.03387)**|**1.03937 (+0.88937)**|**0.95925 (+0.80925)**|
|Missed rays|≤0|0|0|0|

### I9 west ridge to summit

|Metric|Limit|F1|F2|F3|
|---|---:|---:|---:|---:|
|Length|—|2614.67|2614.67|2614.67|
|Ordinary radius|≥30|30.00|30.00|30.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|7.874|7.874|7.874|
|Ordinary left|≤4|**23.207 (+19.207)**|**23.871 (+19.871)**|**24.538 (+20.538)**|
|Ordinary right|≤4|**15.905 (+11.905)**|**16.879 (+12.879)**|**17.853 (+13.853)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**23.789 (+18.789)**|**24.450 (+19.450)**|**25.110 (+20.110)**|
|Pad right|≤5|**15.369 (+10.369)**|**16.394 (+11.394)**|**17.420 (+12.420)**|
|Peak transverse slope|≤0.50|**0.5678 (+0.0678)**|**0.5562 (+0.0562)**|**0.5221 (+0.0221)**|
|Wall %|≤15|5.200|3.460|0.000|
|Fall-line run|≤60|**273.92 (+213.92)**|**248.69 (+188.69)**|**249.69 (+189.69)**|
|Corridor samples|—|39484|39484|39484|
|heightAt|≤0.10|**0.89203 (+0.79203)**|**0.85635 (+0.75635)**|**0.82067 (+0.72067)**|
|Cannon hit|≤0.15|**1.18387 (+1.03387)**|**1.08693 (+0.93693)**|**0.95925 (+0.80925)**|
|Missed rays|≤0|0|0|0|

### I9 to F2

|Metric|Limit|F1|F2|F3|
|---|---:|---:|---:|---:|
|Length|—|1524.49|1524.49|1524.49|
|Ordinary radius|≥30|40.00|40.00|40.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|5.995|5.995|5.995|
|Ordinary left|≤4|2.957|2.911|2.855|
|Ordinary right|≤4|2.743|2.709|2.668|
|Peak transverse slope|≤0.50|0.4315|0.4220|0.4147|
|Wall %|≤15|0.000|0.000|0.000|
|Fall-line run|≤60|27.94|27.94|28.94|
|Corridor samples|—|23004|23004|23004|
|heightAt|≤0.10|**0.64338 (+0.54338)**|**0.62270 (+0.52270)**|**0.60140 (+0.50140)**|
|Cannon hit|≤0.15|**0.74884 (+0.59884)**|**0.72634 (+0.57634)**|**0.70175 (+0.55175)**|
|Missed rays|≤0|0|0|0|

## Failure map

### Conflicting station pairs

Coordinates give x, z, y. The last columns give the least relative vertical correction at fixed locations or extra separation at fixed heights for **that pair alone** at k = 0.50. Pad indices 0, 1, 2 denote summit, north, south.

|Set|First|Second|k required|Reduce Δy|Add distance|
|---|---|---|---:|---:|---:|
|summit|-1369.7115, 519.3811, 110.5699|-1269.4448, 763.5139, 236.1061|0.475658673|0.00000|0.00000|
|west|-1369.7115, 519.3811, 110.5699|-1269.4448, 763.5139, 236.1061|0.475658673|0.00000|0.00000|
|north|-1353.3621, -476.0713, 23.8056|-1345.7841, -504.0531, 20.3256|0.120042366|0.00000|0.00000|
|roads|-1294.3325, 442.4608, 94.2603|-1294.5120, 442.5131, 93.7293|2.840209194|0.43753|0.87507|
|road-pad0|-1219.0121, 807.0109, 253.6450|-1219.0000, 807.0000, 256.0000|145.210643595|2.34684|4.69368|
|road-pad1|-1362.7900, 518.3353, 111.3648|-1352.0000, 557.0000, 150.8679|0.984080222|19.43199|38.86399|
|pads01|-1275.0000, 805.0000, 256.0000|-1292.0000, 617.0000, 150.8679|0.556941186|10.74862|21.49724|
|road-pad2|-1211.5358, 1053.1446, 188.0037|-1211.7377, 1053.1043, 195.8630|38.173445931|7.75637|15.51273|
|pads02|-1236.0000, 895.0000, 256.0000|-1235.7377, 1005.1043, 195.8630|0.546180013|5.08463|10.16927|
|pads12|-1292.0000, 617.0000, 150.8679|-1265.7377, 1005.1043, 195.8630|0.115671271|0.00000|0.00000|

The largest ratio and largest vertical error occur at different places. The joint maximum is sensitive to the station spacing. Even removing all roads leaves both summit-to-bench pairs infeasible. The smallest next design change to test is a common elevation at the west crossing and each road/pad overlap, with the bench elevations or spacing adjusted to meet the pair bounds. Recompute the grade intervals with **all** proximity constraints before building terrain. Changing only w or T cannot open the band.

### Initial → final

|Design|w|Empty land nodes|Max gap|Steps >2.4 within / beyond 120 m|Summit ordinary max|Turn max|
|---|---:|---:|---:|---|---:|---:|
|F1|3|4247|19.54092|595 / 6|23.30620|23.88983|
|F1|1|4247|19.54092|0 / 0|23.20674|23.78944|
|F2|2|6603|20.36202|435 / 1|23.90763|24.48618|
|F2|1|6603|20.36202|0 / 0|23.87130|24.44955|
|F3|1.5|13124|21.18312|114 / 0|24.55225|25.12444|
|F3|1|13124|21.18312|0 / 0|24.53761|25.10969|

The tuning pass lowered w to 1 and limited the target's control differences. The step counts above use raw unflagged nodes before exemption. Road distance uses nearest sampled road station. The grid gap is sampled separately from the exact pair test.

### Protected regions

|Design|Region|Failed nodes|Peak x, z|Delta|Excess|
|---|---|---:|---|---:|---:|
|F1|suburb|393176|-1432, 220|18.0131826|18.0131826|
|F1|north|430661|-1292, 368|40.8443991|40.8443991|
|F1|bleed|194186|-904, 968|37.6353609|37.6353609|
|F1|vista|4112|-1064, 1128|81.6805256|78.6805256|
|F2|suburb|393176|-1432, 220|18.0528638|18.0528638|
|F2|north|430661|-1292, 368|40.8531951|40.8531951|
|F2|bleed|194186|-904, 996|39.7955848|39.7955848|
|F2|vista|4646|-1064, 1128|85.0757452|82.0757452|
|F3|suburb|393176|-1432, 220|18.0925451|18.0925451|
|F3|north|430661|-1292, 368|40.8619911|40.8619911|
|F3|bleed|194186|-904, 1004|45.8042071|45.8042071|
|F3|park|100|-772, 636|4.4772128|1.4772128|
|F3|vista|5123|-1064, 1128|90.3262059|87.3262059|

A masked target cannot preserve original elevations when the lower envelope forces them higher. Even far away, the smooth extrema have nonzero tails. Include the protected surface in the feasibility check and agree where the band ends before porting. The prototype applies no post-clamp override. For accuracy failures, measure a finer local bake at envelope switches after resolving conflicts. For curvature, match heights across each pad boundary before easing the shoulder. Check the transverse buffer again at the ranges below. No sufficient global fix has been demonstrated.

The first and last chainages include gaps. Terrain s uses the closest summit station. L and R measure absolute edge error. Wall rows locate slopes above 0.55 contributing to the 15% length gate. Repeated pad transition samples count per lattice.

### F1

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|collider ≤0.15|157|204|0.0–302.5|-810.5, 548.5|0.27671|+0.12671|
|summit|entry|cross ≤0.5|1|213|197.5–303.5|-861.4, 508.7|0.51498|+0.01498|
|summit|entry|lookup ≤0.1|357|777|0.0–303.5|-810.5, 548.5|0.28527|+0.18527|
|summit|mid-route|collider ≤0.15|1196|5167|309.0–2340.9|-1021.5, 962.5|1.18387|+1.03387|
|summit|mid-route|cross ≤0.5|13|832|304.0–2092.5|-1028.9, 437.8|0.59175|+0.09175|
|summit|mid-route|L ≤4|3|337|772.9–1794.9|-1364.3, 526.1|23.20674|+19.20674|
|summit|mid-route|lookup ≤0.1|1275|6969|303.5–2340.9|-1033.5, 414.5|0.89902|+0.79902|
|summit|mid-route|R ≤4|5|854|719.4–2254.4|-1370.2, 511.9|15.90550|+11.90550|
|summit|mid-route|wall ≤0.55|5|391|384.5–1455.5|-1027.1, 436.1|0.59730|+0.04730|
|summit|hairpin pad|collider ≤0.15|73|242|1795.4–2444.2|-1216.5, 1014.5|0.94533|+0.79533|
|summit|hairpin pad|L ≤5|3|104|805.8–2444.2|-1368.3, 528.3|23.78944|+18.78944|
|summit|hairpin pad|L ≤4|1|62|1795.4–1825.9|-1205.6, 1046.0|8.31398|+4.31398|
|summit|hairpin pad|lookup ≤0.1|71|310|1795.4–2444.2|-1216.5, 1014.5|0.87911|+0.77911|
|summit|hairpin pad|R ≤5|2|84|805.8–1827.9|-1373.2, 510.4|15.36936|+10.36936|
|summit|hairpin pad|R ≤4|1|62|1795.4–1825.9|-1206.8, 1060.9|8.26569|+4.26569|
|summit|summit area|collider ≤0.15|129|1597|2279.9–2565.3|-1261.5, 758.5|1.04892|+0.89892|
|summit|summit area|cross ≤0.5|1|3|2394.9–2395.9|-1319.3, 800.9|0.50707|+0.00707|
|summit|summit area|L ≤4|1|96|2444.7–2492.0|-1272.9, 829.0|8.63702|+4.63702|
|summit|summit area|lookup ≤0.1|127|1626|2279.9–2565.3|-1238.5, 754.5|0.88002|+0.78002|
|summit|summit area|R ≤4|2|140|2348.9–2472.6|-1287.6, 791.3|7.34006|+3.34006|
|west|mid-route|collider ≤0.15|1701|5930|0.0–2390.2|-1021.5, 962.5|1.18387|+1.03387|
|west|mid-route|cross ≤0.5|15|681|467.2–2141.9|-994.7, 841.2|0.56782|+0.06782|
|west|mid-route|L ≤4|3|303|824.3–1844.2|-1364.3, 526.1|23.20674|+19.20674|
|west|mid-route|lookup ≤0.1|1779|7752|0.0–2390.2|-1410.5, 326.5|0.89203|+0.79203|
|west|mid-route|R ≤4|5|778|760.6–2303.8|-1370.2, 511.9|15.90550|+11.90550|
|west|mid-route|wall ≤0.55|4|272|1068.0–1504.8|-947.3, 805.2|0.59192|+0.04192|
|west|hairpin pad|collider ≤0.15|73|242|1844.7–2493.5|-1216.5, 1014.5|0.94533|+0.79533|
|west|hairpin pad|L ≤5|3|104|855.2–2493.5|-1368.3, 528.3|23.78944|+18.78944|
|west|hairpin pad|L ≤4|1|62|1844.7–1875.2|-1205.6, 1046.0|8.31398|+4.31398|
|west|hairpin pad|lookup ≤0.1|71|310|1844.7–2493.5|-1216.5, 1014.5|0.87911|+0.77911|
|west|hairpin pad|R ≤5|2|84|855.2–1877.2|-1373.2, 510.4|15.36936|+10.36936|
|west|hairpin pad|R ≤4|1|62|1844.7–1875.2|-1206.8, 1060.9|8.26569|+4.26569|
|west|summit area|collider ≤0.15|129|1597|2329.3–2614.7|-1261.5, 758.5|1.04892|+0.89892|
|west|summit area|cross ≤0.5|1|3|2444.2–2445.2|-1319.3, 800.9|0.50707|+0.00707|
|west|summit area|L ≤4|1|96|2494.0–2541.4|-1272.9, 829.0|8.63702|+4.63702|
|west|summit area|lookup ≤0.1|127|1626|2329.3–2614.7|-1238.5, 754.5|0.88002|+0.78002|
|west|summit area|R ≤4|2|140|2398.2–2521.9|-1287.6, 791.3|7.34006|+3.34006|
|terrain|entry|unchanged ≤0|31|51|162.5–185.5|-876.0, 584.0|0.04838|+0.04838|
|terrain|mid-route|band ≤0|2842|2842|713.9–2430.4|-1364.0, 528.0|19.54092|+19.54092|
|terrain|mid-route|curvature ≤0.05|867|3488|830.2–2415.1|-1172.7, 1045.1|0.98306|+0.93306|
|terrain|hairpin pad|band ≤0|366|366|806.3–2442.7|-1372.0, 520.0|19.23629|+19.23629|
|terrain|hairpin pad|curvature ≤0.05|30|115|2402.3–2424.5|-1304.0, 819.0|0.97616|+0.92616|
|terrain|hairpin pad|pad-range ≤1.5|119|7233|848.0–1900.2|-1352.0, 557.0|11.97293|+10.47293|
|terrain|summit area|band ≤0|1039|1039|1863.3–2565.3|-1260.0, 756.0|11.89485|+11.89485|
|terrain|summit area|curvature ≤0.05|89|605|2282.4–2565.3|-1226.0, 752.0|0.95067|+0.90067|
|north|entry|collider ≤0.15|125|512|1246.3–1524.5|-656.5, -1174.5|0.48275|+0.33275|
|north|entry|lookup ≤0.1|147|666|1246.3–1524.5|-656.5, -1174.5|0.46571|+0.36571|
|north|mid-route|collider ≤0.15|696|1449|0.0–1245.3|-1322.5, -582.5|0.74884|+0.59884|
|north|mid-route|lookup ≤0.1|927|2061|0.0–1245.3|-1321.5, -584.5|0.64338|+0.54338|

### F2

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|collider ≤0.15|155|202|0.0–302.5|-810.5, 548.5|0.27081|+0.12081|
|summit|entry|lookup ≤0.1|362|776|0.0–303.5|-810.5, 548.5|0.27947|+0.17947|
|summit|mid-route|collider ≤0.15|1060|4579|309.0–2321.9|-986.5, 905.5|1.02098|+0.87098|
|summit|mid-route|cross ≤0.5|5|540|377.0–1451.5|-1016.3, 438.4|0.58705|+0.08705|
|summit|mid-route|L ≤4|5|1009|759.4–1794.9|-1364.6, 526.2|23.87130|+19.87130|
|summit|mid-route|lookup ≤0.1|1140|6430|303.5–2337.4|-1109.5, 414.5|0.86609|+0.76609|
|summit|mid-route|R ≤4|5|1015|694.4–2259.4|-1370.5, 511.9|16.87887|+12.87887|
|summit|mid-route|wall ≤0.55|4|263|389.5–1443.5|-1017.7, 438.1|0.59076|+0.04076|
|summit|hairpin pad|collider ≤0.15|51|223|1795.4–2444.2|-1305.5, 823.5|0.63922|+0.48922|
|summit|hairpin pad|L ≤5|3|104|805.8–2444.2|-1368.3, 528.3|24.44955|+19.44955|
|summit|hairpin pad|L ≤4|1|62|1795.4–1825.9|-1205.6, 1046.0|8.31759|+4.31759|
|summit|hairpin pad|lookup ≤0.1|52|300|1795.4–2444.2|-1305.5, 823.5|0.71985|+0.61985|
|summit|hairpin pad|R ≤5|2|84|805.8–1827.9|-1373.4, 510.4|16.39363|+11.39363|
|summit|hairpin pad|R ≤4|2|67|1795.4–1898.2|-1206.8, 1060.9|8.26926|+4.26926|
|summit|summit area|collider ≤0.15|125|1518|2279.9–2565.3|-1238.5, 753.5|1.03937|+0.88937|
|summit|summit area|L ≤4|1|97|2444.7–2492.5|-1272.9, 829.0|8.63894|+4.63894|
|summit|summit area|lookup ≤0.1|119|1549|2279.9–2565.3|-1238.5, 753.5|0.84488|+0.74488|
|summit|summit area|R ≤4|2|153|2345.4–2472.6|-1287.3, 790.9|7.71265|+3.71265|
|west|mid-route|collider ≤0.15|1539|5039|0.0–2371.3|-1281.5, 426.5|1.08693|+0.93693|
|west|mid-route|cross ≤0.5|4|419|1010.5–1500.8|-979.2, 829.4|0.55624|+0.05624|
|west|mid-route|L ≤4|5|960|812.5–1844.2|-1364.6, 526.2|23.87130|+19.87130|
|west|mid-route|lookup ≤0.1|1628|6891|0.0–2386.7|-1410.5, 326.5|0.85635|+0.75635|
|west|mid-route|R ≤4|5|900|749.8–2308.8|-1370.5, 511.9|16.87887|+12.87887|
|west|mid-route|wall ≤0.55|3|181|1077.5–1492.8|-947.3, 805.2|0.58708|+0.03708|
|west|hairpin pad|collider ≤0.15|51|223|1844.7–2493.5|-1305.5, 823.5|0.63922|+0.48922|
|west|hairpin pad|L ≤5|3|104|855.2–2493.5|-1368.3, 528.3|24.44955|+19.44955|
|west|hairpin pad|L ≤4|1|62|1844.7–1875.2|-1205.6, 1046.0|8.31759|+4.31759|
|west|hairpin pad|lookup ≤0.1|52|300|1844.7–2493.5|-1305.5, 823.5|0.71985|+0.61985|
|west|hairpin pad|R ≤5|2|84|855.2–1877.2|-1373.4, 510.4|16.39363|+11.39363|
|west|hairpin pad|R ≤4|2|67|1844.7–1947.5|-1206.8, 1060.9|8.26926|+4.26926|
|west|summit area|collider ≤0.15|125|1518|2329.3–2614.7|-1238.5, 753.5|1.03937|+0.88937|
|west|summit area|L ≤4|1|97|2494.0–2541.9|-1272.9, 829.0|8.63894|+4.63894|
|west|summit area|lookup ≤0.1|119|1549|2329.3–2614.7|-1238.5, 753.5|0.84488|+0.74488|
|west|summit area|R ≤4|2|153|2394.7–2521.9|-1287.3, 790.9|7.71265|+3.71265|
|terrain|entry|unchanged ≤0|32|44|132.5–177.0|-848.0, 568.0|0.02188|+0.02188|
|terrain|mid-route|band ≤0|4950|4950|698.4–2430.4|-1364.0, 528.0|20.36202|+20.36202|
|terrain|mid-route|curvature ≤0.05|763|2977|829.2–2414.6|-1171.7, 1048.1|0.95543|+0.90543|
|terrain|hairpin pad|band ≤0|439|439|806.3–2442.7|-1372.0, 520.0|20.08834|+20.08834|
|terrain|hairpin pad|curvature ≤0.05|24|97|2402.3–2423.0|-1304.0, 821.0|0.90310|+0.85310|
|terrain|hairpin pad|pad-range ≤1.5|118|7160|848.0–1900.2|-1352.0, 557.0|14.84659|+13.34659|
|terrain|summit area|band ≤0|1214|1214|1863.3–2565.3|-1260.0, 756.0|14.78635|+14.78635|
|terrain|summit area|curvature ≤0.05|79|529|2286.4–2565.3|-1226.0, 751.0|0.91061|+0.86061|
|north|entry|collider ≤0.15|123|510|1246.3–1524.5|-656.5, -1174.5|0.46852|+0.31852|
|north|entry|lookup ≤0.1|146|670|1246.3–1524.5|-656.5, -1174.5|0.45174|+0.35174|
|north|mid-route|collider ≤0.15|692|1437|0.0–1245.3|-1322.5, -582.5|0.72634|+0.57634|
|north|mid-route|lookup ≤0.1|922|2037|0.0–1245.3|-1321.5, -584.5|0.62270|+0.52270|

### F3

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|lookup ≤0.1|2|4|298.5–301.5|-901.5, 457.5|0.11778|+0.01778|
|summit|entry|R ≤4|1|577|0.0–288.0|-778.2, 614.9|7.13382|+3.13382|
|summit|mid-route|collider ≤0.15|286|1851|306.5–2321.9|-1226.5, 425.5|0.95741|+0.80741|
|summit|mid-route|cross ≤0.5|2|47|1411.0–1437.5|-946.3, 809.0|0.52206|+0.02206|
|summit|mid-route|L ≤4|7|1811|742.4–2223.5|-1364.9, 526.2|24.53761|+20.53761|
|summit|mid-route|lookup ≤0.1|327|2252|305.0–2331.9|-1120.5, 410.5|0.83437|+0.73437|
|summit|mid-route|R ≤4|6|1344|308.5–2265.4|-1370.5, 511.9|17.85277|+13.85277|
|summit|hairpin pad|collider ≤0.15|48|159|1795.4–2444.2|-1305.5, 823.5|0.61195|+0.46195|
|summit|hairpin pad|L ≤5|3|107|805.8–2444.2|-1368.3, 528.3|25.10969|+20.10969|
|summit|hairpin pad|L ≤4|1|62|1795.4–1825.9|-1205.6, 1046.0|8.32119|+4.32119|
|summit|hairpin pad|lookup ≤0.1|48|219|1795.4–2444.2|-1305.5, 823.5|0.64723|+0.54723|
|summit|hairpin pad|R ≤5|3|106|805.8–1868.2|-1373.6, 510.3|17.42025|+12.42025|
|summit|hairpin pad|R ≤4|2|122|1795.4–1898.2|-1206.8, 1060.9|8.27283|+4.27283|
|summit|summit area|collider ≤0.15|114|1448|2286.9–2565.3|-1242.5, 753.5|0.95925|+0.80925|
|summit|summit area|L ≤4|1|97|2444.7–2492.5|-1272.9, 829.0|8.64086|+4.64086|
|summit|summit area|lookup ≤0.1|108|1474|2286.9–2565.3|-1243.5, 753.5|0.76878|+0.66878|
|summit|summit area|R ≤4|2|167|2341.4–2473.1|-1287.3, 790.9|8.08691|+4.08691|
|west|mid-route|collider ≤0.15|848|2650|0.0–2371.3|-1241.5, 750.5|0.95547|+0.80547|
|west|mid-route|cross ≤0.5|2|47|1460.4–1486.8|-946.3, 809.0|0.52206|+0.02206|
|west|mid-route|L ≤4|7|1740|800.8–2272.8|-1364.9, 526.2|24.53761|+20.53761|
|west|mid-route|lookup ≤0.1|877|3306|0.0–2381.2|-1410.5, 326.5|0.82067|+0.72067|
|west|mid-route|R ≤4|5|981|742.9–2314.8|-1370.5, 511.9|17.85277|+13.85277|
|west|hairpin pad|collider ≤0.15|48|159|1844.7–2493.5|-1305.5, 823.5|0.61195|+0.46195|
|west|hairpin pad|L ≤5|3|107|855.2–2493.5|-1368.3, 528.3|25.10969|+20.10969|
|west|hairpin pad|L ≤4|1|62|1844.7–1875.2|-1205.6, 1046.0|8.32119|+4.32119|
|west|hairpin pad|lookup ≤0.1|48|219|1844.7–2493.5|-1305.5, 823.5|0.64723|+0.54723|
|west|hairpin pad|R ≤5|3|106|855.2–1917.5|-1373.6, 510.3|17.42025|+12.42025|
|west|hairpin pad|R ≤4|2|122|1844.7–1947.5|-1206.8, 1060.9|8.27283|+4.27283|
|west|summit area|collider ≤0.15|114|1448|2336.3–2614.7|-1242.5, 753.5|0.95925|+0.80925|
|west|summit area|L ≤4|1|97|2494.0–2541.9|-1272.9, 829.0|8.64086|+4.64086|
|west|summit area|lookup ≤0.1|108|1474|2336.3–2614.7|-1243.5, 753.5|0.76878|+0.66878|
|west|summit area|R ≤4|2|167|2390.7–2522.4|-1287.3, 790.9|8.08691|+4.08691|
|terrain|entry|band ≤0|1114|1114|0.0–1390.5|-884.0, 664.0|3.63300|+3.63300|
|terrain|entry|unchanged ≤0|1|1|301.0–301.0|-904.0, 460.0|0.00694|+0.00694|
|terrain|mid-route|band ≤0|10158|10158|181.5–2430.4|-1364.0, 528.0|21.18312|+21.18312|
|terrain|mid-route|curvature ≤0.05|571|1595|826.7–2413.7|-1227.0, 750.0|0.87972|+0.82972|
|terrain|mid-route|unchanged ≤0|6|10|302.5–362.0|-908.0, 460.0|0.04402|+0.04402|
|terrain|hairpin pad|band ≤0|463|463|806.3–2442.7|-1372.0, 520.0|20.94039|+20.94039|
|terrain|hairpin pad|curvature ≤0.05|21|84|2402.3–2421.5|-1307.0, 816.0|0.81947|+0.76947|
|terrain|hairpin pad|pad-range ≤1.5|118|7144|848.0–1900.2|-1352.0, 557.0|18.30117|+16.80117|
|terrain|summit area|band ≤0|1389|1389|1863.3–2565.3|-1276.0, 792.0|18.29872|+18.29872|
|terrain|summit area|curvature ≤0.05|67|437|2294.9–2565.3|-1237.0, 752.0|0.87525|+0.82525|
|north|entry|collider ≤0.15|124|511|1246.3–1524.5|-656.5, -1174.5|0.45346|+0.30346|
|north|entry|lookup ≤0.1|145|672|1246.3–1524.5|-656.5, -1174.5|0.43701|+0.33701|
|north|mid-route|collider ≤0.15|688|1430|0.0–1245.3|-1322.5, -582.5|0.70175|+0.55175|
|north|mid-route|lookup ≤0.1|917|2024|0.0–1245.3|-1321.5, -584.5|0.60140|+0.50140|

### Fall-line runs

|Design|Route|Start s|End s|End x, z|Length|Over 60|
|---|---|---:|---:|---|---:|---:|
|F1|west|218.46|467.15|-1439.31, 266.04|248.69|188.69|
|F1|west|620.51|741.90|-1285.67, 434.38|121.39|61.39|
|F1|west|1184.94|1458.86|-967.31, 804.37|273.92|213.92|
|F1|west|1491.85|1642.30|-1027.42, 973.52|150.46|90.46|
|F1|west|1751.27|1845.74|-1206.94, 1053.42|94.47|34.47|
|F1|west|2316.29|2383.25|-1265.13, 760.79|66.96|6.96|
|F1|summit|401.47|692.88|-1283.13, 437.86|291.41|231.41|
|F1|summit|1135.59|1409.51|-967.31, 804.37|273.92|213.92|
|F1|summit|1442.50|1592.96|-1027.42, 973.52|150.46|90.46|
|F1|summit|1701.92|1796.40|-1206.94, 1053.42|94.47|34.47|
|F1|summit|2266.94|2333.90|-1265.13, 760.79|66.96|6.96|
|F2|west|218.46|467.15|-1439.31, 266.04|248.69|188.69|
|F2|west|620.51|738.94|-1284.06, 431.89|118.43|58.43|
|F2|west|1490.85|1582.32|-994.37, 923.64|91.47|31.47|
|F2|summit|400.97|672.39|-1263.89, 430.79|271.42|211.42|
|F2|summit|1441.50|1532.97|-994.37, 923.64|91.47|31.47|
|F3|west|217.46|467.15|-1439.31, 266.04|249.69|189.69|
|F3|west|620.51|733.02|-1281.61, 426.51|112.51|52.51|
|F3|summit|485.95|654.40|-1246.74, 425.35|168.45|108.45|

Test a local heading change away from the gradient in these ranges after the deck conflicts are removed. The ledge deficit is measured from (−886,362) to (−874,362). Preserve this reach and unchanged edges when defining the boundary of the band.

### Reproduce all numbers and figures

Run from the repository root with Node 24.22.3.

```sh
node tools/world2/mountain_horseshoe_f.mjs F1 --scratch > /tmp/scratch.jsonl
for v in F1 F2 F3; do
  node tools/world2/mountain_horseshoe_f.mjs "$v" --trial > "/tmp/$v-trial"
  node tools/world2/mountain_horseshoe_f.mjs "$v" > "/tmp/$v.jsonl"
done
```

Use --plan for the plan and two original entry records, --pairs to include the pair certificate. Full runs then print edge percentiles and grid counts, survey and gates, three sections, accuracy and [x,y,z,width] polylines per route, failure ranges and protectedMap. The latter encodes [z, first x, last x, peak delta, peak x] at 4 m spacing. Failed preflight stops construction. Inspect full-run gate and accuracy flags even on a clean process exit.


Each failure has a route (south means west ridge), zone, gate, limit, inclusive chainage bounds, start and end coordinates, peak and all points. Point fields are [s, station/cell x, station/cell z, value, signed offset, measured x, measured z]. Grid runs group adjacent x samples at fixed z in scan order. Band gaps are scanned by column and emitted individually. Curvature uses each pad's own lattice. Lookup and collider points use the nearest station on their own route. For example, print every F1 range including **all** cell coordinates and station offsets with the following command. Change the filename for F2 or F3.

```sh
node --input-type=module <<'EOF'
import {readFileSync} from 'node:fs';
for(const line of readFileSync('/tmp/F1.jsonl','utf8').trim().split('\n')) {
  const f=JSON.parse(line).failure;
  if(f) console.log(JSON.stringify([f.route,f.area,f.gate,f.from,f.to,f.start,f.end,f.points]));
}
EOF
```

Classify x > −905 first, then a hairpin station, a cell within 9 m of a nearest hairpin station or either bench square, then the summit within radius 100 m. All other points are mid-route. A zone label never changes the edge allowance, which follows actual deck width.

### Summit-only replication

For the scratch comparison only, constrain the summit at 2 m without flat stations, using the initial masked target, w = 3 and a smooth 20 m cap. Edge errors use the dense plan and nearest-rank percentiles. The supplied prototype did not specify its full blend or sampling conventions. I reproduce the feasibility change between 0.45 and 0.48, but not the exact counts or absence of near-road steps. The given coordinate pair is about 265 m apart.

|k|Empty|Max gap|Worst edge|p99|Peak|Area km²|Near / far steps|
|---|---:|---:|---:|---:|---:|---:|---|
|0.45|6607|6.7744|11.0148|9.7855|256.1008|0.365072|135 / 56|
|0.48|0|0|5.0028|4.1162|256.0921|0.357648|527 / 56|
|0.50|0|0|4.3823|3.8783|256.0861|0.354816|739 / 71|

The lowest full summit ordinary and hairpin maxima are F1's 23.20674 and 23.78944. Lowering k increases the active lower bound near the north return. Scratch values cannot certify the joint design.

## Figures

North up. Gold traces I5 to the summit, cyan the ridge, white squares the pads, dashed white x = −905. Contours are 20 m apart and scale bars span 300 m. Sections from left to right show the north turn, a middle arc station and the south turn. Each panel spans ±25 m on both axes with 5 m grid lines. Gold is the horizontal deck, white the ground, blue fill and red cut. Positive offset follows (−sin heading, cos heading).

### F1

![F1 contours and routes](horseshoe-F1.png)

![F1 transverse sections](horseshoe-sections-F1.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|108.194|120.772|122.773|
|1330.031|15.000|150.548|154.288|154.262|
|1847.039|18.000|192.910|195.662|195.606|

### F2

![F2 contours and routes](horseshoe-F2.png)

![F2 transverse sections](horseshoe-sections-F2.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|108.194|121.975|123.897|
|1330.031|15.000|150.548|154.540|152.494|
|1847.039|18.000|192.910|195.671|195.617|

### F3

![F3 contours and routes](horseshoe-F3.png)

![F3 transverse sections](horseshoe-sections-F3.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|108.194|123.179|125.021|
|1330.031|15.000|150.548|158.302|151.430|
|1847.039|18.000|192.910|195.679|195.627|


## Plan and terrain formula

Use the unmodified S1 baseHeightFn for entry sampling. Coordinates are (x,z), chainage is chord length, and angles are radians. O = (−1230,850). Start at I5 with polar vector (495,−150) and angle direction σ = −1. Write p for positive inward radial speed, q = sqrt(1−p²). The same G used in D is 256 for r ≤ 45 and 276.25 − 0.45r elsewhere. Use the smooth cap below for terrain.

|Design|Initial p|Hold|Ramp|Outer p|North entry r|Inner p|South entry r|Top entry r|End r|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|E2|0.004|260|45|0.245|388|0.160|200|85|36|

1. Hold the starting speed, then increase p linearly over the ramp distance to the outer value. Integrate at half-metre increments with midpoint p. Decrease r by 0.5p and θ by 0.5q/(r_old−0.25p). Continue the outer leg to the north entry radius. Drive successive legs to the south, top and end radii, turning at each except the last. Each radial segment uses ceil(2 × radial loss / terminal rate) equal radius intervals. For positive decrement Δ, advance θ by σΔq/r using midpoint radius and speed. On the leg after the north turn interpolate p from outer to inner linearly over the first 10 m of radial loss. Use θ + σ acos(−p) for heading and abs(q/r + (dp/ds)/q) for curvature.
2. All turns use R = 15, α = acos(p), m = entry radius − R sin α. In the frame of the entry radial vector use (m + R cos a, σR(sin a − p)) for a from π/2 − α through π/2 + α over 2 ceil(2Rα) intervals. Exit at radius m − R sin α and reverse σ. The 60 m square south bench is centred at local (m,0) of the south turn at G(m)+2.95. The north bench centre is (−1322,587) at G of its own radius. Both levels must reach 256 − 0.55(r_bench−75) or higher. The 90 m square summit at O has level 256.
3. Initialize each station's deck interval to G ±6. For x > −905 intersect with c ±3 and both original edge intervals at offsets ±width/2 along (−sin heading,cos heading). Allow ±4 ordinary or ±5 on turns. Pin endpoints to I5 ground and 256. Propagate lower bounds minus 0.12 times chord distance and upper bounds plus the same distance in both directions. Reject empty intersections. Freeze the midpoint of each propagated interval. Check width, grade, absolute mean, deviation and original ground differences independently. No fit to the finished terrain changes the summit profile.
4. E(a,b,x) is S1 clamped cubic ease, including reversed endpoints. Use the complete S1 function with its spurs, city mask, valley and offshore. Before the valley return, mix the Palma bed toward 44 − 18 E(−886,−874,x) with weight E(−946,−886,x) E(−814,−874,x) E(72,12,d) using valley distance d. Call the resulting terrain H.
5. Build the ridge connectors against the original ground before constructing h. Interpolate x, z, y linearly at integer metres of chord chainage plus exact endpoints on Summit Road, the west approach through the tie, and the north branch. West uses the same summit samples beyond the tie. Use each square's centre plus all integer offsets in [−b,b]² for b = 45, 30, 30. Each node contributes a circular distance cone. Rounding local offsets to the nearest in-bounds integer gives its pad's exact extremum.
6. Define S±(a,b,w) = (a+b ± hypot(a−b,w))/2. The raw target is H + M (S−(256,274−0.42r,20) − H). In polar coordinates ρ,θ about (−1120,720), V = E(285,410,ρ) E(700,640,ρ) E(0.4,0.66,θ) E(1.72,1.44,θ). M = E(−1450,−1354,x) E(−905,−1015,x) E(460,556,z) E(1282,1066,z) (1−V). Scratch and initial trials use this raw target.
7. Final T uses a 55 × 69 lattice from (−1584,320) in 16 m increments initialized with the raw target. In increasing z then x order, balance each control with its left then previous-row neighbour. If the absolute difference exceeds 8.8, transfer half the excess from higher to lower. Repeat until the largest visited excess is below 1e−8. This only prepares controls. Evaluate B with tensor cubic B-spline weights [(1−t)³,4−6t²+3t³,1+3t+3t²−3t³,t³]/6 from floor−1 through floor+2 for each fractional coordinate. Each partial derivative inside the survey is bounded by 0.55 up to numerical tolerance. T = H + (B−H) E(−1536,−1456,x) E(−760,−840,x) E(372,452,z) E(1368,1288,z). Skip B where this product vanishes.
8. At horizontal distance dᵢ from each station, U = minᵢ(yᵢ + k dᵢ), Lw = maxᵢ(yᵢ − k dᵢ). Use the exact extrema via bounding boxes and height ranges. Return S+(S−(T,U,w),Lw,w) everywhere, including over empty intervals. No residual or final mask. The cone target has slope 0.42, but the final slope distribution reflects the active envelope.
9. For every unflagged cardinal comparison, if either endpoint moves more than 0.05 use the 2.4 limit. Otherwise compare to the original absolute difference with 1e−9 roundoff tolerance. Count directed comparisons. The same edge may occur twice. All three peak nodes are on the summit square. The 256 cap is also shown for continuity with E2.
## Ridge and measurement details

- Record six gives westControls and tie [x,z,y,s]. From F3/I9 use 30 m fillets, joining at the end of the outer leg. Assert identical x,z,y along the shared climb. The 40 m fillet north branch follows I9 (−1420,−200), (−1350,−490), (−1290,−690), (−1380,−930), quarry (−1160,−1000), overlook approach (−920,−1090), F2 (−640,−1180). Intermediate controls are design choices.
- For the ridge approaches only, propagate edge intervals in both directions at 12% per chord metre. Use the midpoint after the smallest common interval expansion consistent with fixed ends. Score original limits, including independent north entry constraints. Report failed flatness cells as the difference below the highest pad sample.
- As in #424, use land nodes in x −1450…−845, z 460…1282 on the 4 m S1 grid. Count 16 m² per node. Test all four cardinal steps including low ground. Slopes and cliff share count heights above 20 m with x ≤ −1370 flagged. At 1 m spacing measure pad ranges including boundaries and maximum absolute Hessian eigenvalue in each surrounding transition square outside its pad. Protection uses the full ±1664 grid, Vista sector 410…640 and 0.66…1.44 rad, Hill Park radius 170 at (−620,560), suburbs through z = 220, north through 400 excluding the ledge edit and east of −905 from z = 460. Sample the −845 line every 4 m, source (−1080,380) and ledge at z = 362.
- Mean grade sums absolute changes. Numerical grade tolerance is 1e−8 percentage points. Check unwrapped heading range in station-started 120 m windows and fall runs within 12° of either gradient direction. Use 4 m centred gradients every metre to ±25 m, flag walls where slope exceeds 0.55 within ±20 m. Refill S1's Float32 grid and compare its real heightAt and vertical Cannon Trimesh hits to the analytic surface at half-integer cell centres in the union of station half-width discs. Shared samples count per route. These are sampled gates. Junction overlap before the exact tie, continuous extrema, runtime cost and device behaviour remain unverified.
