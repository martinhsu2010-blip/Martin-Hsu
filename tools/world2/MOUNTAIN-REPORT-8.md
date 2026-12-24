# Mount Cresta · T-032 L1 S2a-0h · D-314

## Gate table

|Gate|H1|H2|H3|
|---|---:|---:|---:|
|k|0.48|0.48|0.48|
|w|4|6|8|
|D1 → D2|12 → 132|16 → 166|20 → 200|
|Certificate ≤0.48|0.479894397 PASS|0.479894397 PASS|0.479894397 PASS|
|Original entry and plan|PASS|PASS|PASS|
|Nonempty band|PASS|PASS|PASS|
|Roads overall|FAIL|FAIL|FAIL|
|Terrain overall|FAIL|FAIL|FAIL|

**Stop before S2a-1.** The final protection pass restores the protected ground. It also exposes the offset between the unchanged G deck and the original approach. The west edge alone requires 48.833 m of fill where no massif modification is permitted. Widening the clamp or moving the reach limits cannot fix that point.

All lengths are metres unless indicated. Bold measurements fail and include the difference from the threshold. Percent differences are percentage points. The ordinary edge gate uses Martin's approved 5.0 m. Returns retain 5.0 m. The original G planning intervals remain at 4 m ordinary to preserve exactly the certified stations.

### Cut/fill versus w

Each row reports the maximum absolute deviation on both sides across all routes. The pre-mask column isolates the limited band before protection. Only the final surface counts toward the gate. The minimum columns compare the two measured passes at fixed w.

|w|Ordinary before mask, trial → final|Ordinary protected, trial → final|Lowest protected ordinary|Hairpin protected, trial → final|Lowest protected hairpin|
|---:|---:|---:|---:|---:|---:|
|4|4.1225 → 4.8426|48.8325 → 48.8325|48.8325|4.3524 → 5.5678|4.3524|
|6|4.5196 → 5.5401|48.8325 → 48.8325|48.8325|4.2656 → 6.1880|4.2656|
|8|4.9869 → 6.2113|48.8325 → 48.8325|48.8325|4.1451 → 6.8070|4.1451|

The initial trials used k = 0.50 and D1/D2 = 24/84. The one tuning pass per variant lowered k to 0.48 and widened the fade to reduce its derivative. All tested inner radii exceed the distance to a station at a road edge, so the fade does not act there. At a fixed k, the edge comparison isolates w. Higher w does not add a uniform w/2 to the edge error.

### Reach ring

|Pass|D1 / D2|Before mask step / slope|Final step ≤2.4 (excess)|Final slope ≤0.55 (excess)|Step / slope peak x,z|Failing step / slope nodes|
|---|---|---:|---:|---:|---|---:|
|H1 trial|24 / 84|9.1377 / 2.2668|**10.9214 (+8.5214)**|**2.8801 (+2.3301)**|[-1088, 1084] / [-1084, 1084]|4805 / 6497|
|H1 final|12 / 132|7.6633 / 1.9158|**10.3770 (+7.9770)**|**2.7015 (+2.1515)**|[-1076, 1088] / [-1080, 1092]|6299 / 8899|
|H2 trial|24 / 84|9.1448 / 2.2686|**10.9321 (+8.5321)**|**2.8829 (+2.3329)**|[-1088, 1084] / [-1084, 1084]|4862 / 6597|
|H2 final|16 / 166|7.6436 / 1.9103|**10.7299 (+8.3299)**|**2.7614 (+2.2114)**|[-1076, 1092] / [-1080, 1092]|5892 / 8410|
|H3 trial|24 / 84|9.1546 / 2.2711|**10.9468 (+8.5468)**|**2.8869 (+2.3369)**|[-1088, 1084] / [-1084, 1084]|4911 / 6685|
|H3 final|20 / 200|7.6047 / 1.8992|**10.9422 (+8.5422)**|**2.8101 (+2.2601)**|[-1072, 1092] / [-1080, 1096]|5332 / 7895|

**Closest by both final maxima was H1, 12/132.** All six configurations fail even if only changed stencils count. The before-mask values include the ledge because the ring diagnostic scans the whole route network. The final worst points are near the Vista transition. Raw counts use the strict ring thresholds even on unchanged land. The separate §9.1 terrain table applies the original-ground comparison.
### Original ground and plan

All variants use the same deck. At 608 summit entry samples the original centre / left / right maxima are 0.31840 / 3.89931 / 3.89931 against 3 / 4 / 4. The 280 north samples give 0.71824 / 3.18135 / 2.45714. West stays at x ≤ −905 until the shared climb. No hairpin crosses the entry line. The maximum summit deck departure from G is 5.73527 against 6. Propagated interval gap is zero. Leg 1 uses the E2 low-start exception.

|Design|First leg mean|Post-ramp minimum|Max rate on legs|North bench level / minimum|South bench level / minimum|Min turn °|
|---|---:|---:|---:|---:|---:|---:|
|H1|0.16046|0.24500|0.24500|110.800 / 74.636|198.800 / 184.495|151.629|
|H2|0.16046|0.24500|0.24500|110.800 / 74.636|198.800 / 184.495|151.629|
|H3|0.16046|0.24500|0.24500|110.800 / 74.636|198.800 / 184.495|151.629|

### Terrain

|Metric|Limit|H1|H2|H3|
|---|---:|---:|---:|---:|
|Peak|≥255|256.41101|256.84474|257.35775|
|E2 cap diagnostic|≤256|**256.41101 (+0.41101)**|**256.84474 (+0.84474)**|**257.35775 (+1.35775)**|
|Unchanged edge excess|≤0|**0.0494575 (+0.0494575)**|**0.0922512 (+0.0922512)**|**0.0498475 (+0.0498475)**|
|Unchanged failures|≤0|**612 (+612)**|**497 (+497)**|**457 (+457)**|
|Area >100 m, km²|≥0.27|0.327328|0.329776|0.331616|
|Area >150 m, km²|—|0.206560|0.213696|0.219216|
|Summit range|≤1.5|0.3328|0.6693|1.0473|
|North range|≤1.5|**24.455 (+22.955)**|**25.070 (+23.570)**|**25.683 (+24.183)**|
|South range|≤1.5|0.088|0.195|0.338|
|Pad curvature, 1/m|≤0.05|**1.21478 (+1.16478)**|**0.94379 (+0.89379)**|**0.93938 (+0.88938)**|
|Changed 4 m step|≤2.4|**10.3770 (+7.9770)**|**10.7299 (+8.3299)**|**10.9422 (+8.5422)**|
|Bad changed edges|≤0|**11940 (+11940)**|**10711 (+10711)**|**9424 (+9424)**|
|West cliff %|≤20|8.979|8.979|8.979|
|Slope median|—|0.4902|0.4857|0.4837|
|Slope p90|—|1.0713|1.0221|0.9883|
|Unflagged gradient >0.6, %|—|29.58|27.13|25.22|
|Vista Hills delta|≤0|0.00|0.00|0.00|
|Hill Park delta|≤0|0.00|0.00|0.00|
|Suburbs delta|≤0|0.00|0.00|0.00|
|North massif delta|≤0|0.00|0.00|0.00|
|East bleed|≤0|0.00|0.00|0.00|
|Max on x = −845|—|98.573|98.573|98.573|
|River source|—|52.0|52.0|52.0|
|Waterfall drop|=18|18.0000000|18.0000000|18.0000000|
|Waterfall run|≤12|12.0|12.0|12.0|

## Roads

All ordinary decks are 15 m wide and all returns 18 m. The smallest measured return exceeds 150°. The west route includes its shared ascent. The north route is identical across variants. The ridge mean uses the previous 8% check conservatively. The 0.50 cross-slope check from #424 is retained separately from the wall test.

### I5 to summit

|Metric|Limit|H1|H2|H3|
|---|---:|---:|---:|---:|
|Length (2,000–3,200)|—|2606.84|2606.84|2606.84|
|Sinuosity|≥2.2|5.412|5.412|5.412|
|Min heading span / 120 m, °|≥12|13.30|13.30|13.30|
|Turns ≥150°|≥3|3|3|3|
|Ordinary radius|≥30|36.41|36.41|36.41|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤10|8.328|8.328|8.328|
|Ordinary left|≤5|**29.549 (+24.549)**|**29.548 (+24.548)**|**29.548 (+24.548)**|
|Ordinary right|≤5|**24.056 (+19.056)**|**24.056 (+19.056)**|**24.056 (+19.056)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**5.568 (+0.568)**|**6.188 (+1.188)**|**6.807 (+1.807)**|
|Pad right|≤5|4.122|4.014|3.865|
|Peak transverse slope|≤0.50|**1.1663 (+0.6663)**|**1.1359 (+0.6359)**|**1.1345 (+0.6345)**|
|Wall %|≤15|**35.714 (+20.714)**|**15.704 (+0.704)**|**15.723 (+0.723)**|
|Fall-line run|≤60|**348.90 (+288.90)**|**308.41 (+248.41)**|**210.44 (+150.44)**|
|Corridor samples|—|39704|39704|39704|
|heightAt|≤0.10|**0.86751 (+0.76751)**|**0.86537 (+0.76537)**|**0.86245 (+0.76245)**|
|Cannon hit|≤0.15|**1.20928 (+1.05928)**|**1.20317 (+1.05317)**|**1.19503 (+1.04503)**|
|Missed rays|≤0|0|0|0|

### I9 west ridge to summit

|Metric|Limit|H1|H2|H3|
|---|---:|---:|---:|---:|
|Length|—|2676.44|2676.44|2676.44|
|Ordinary radius|≥30|30.00|30.00|30.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|7.713|7.713|7.713|
|Ordinary left|≤5|**44.796 (+39.796)**|**44.796 (+39.796)**|**44.796 (+39.796)**|
|Ordinary right|≤5|**48.833 (+43.833)**|**48.833 (+43.833)**|**48.833 (+43.833)**|
|Hairpin radius|≥15|15.0|15.0|15.0|
|Pad left|≤5|**5.568 (+0.568)**|**6.188 (+1.188)**|**6.807 (+1.807)**|
|Pad right|≤5|4.122|4.014|3.865|
|Peak transverse slope|≤0.50|**1.1663 (+0.6663)**|**1.1359 (+0.6359)**|**1.1236 (+0.6236)**|
|Wall %|≤15|**27.975 (+12.975)**|8.505|8.486|
|Fall-line run|≤60|**348.90 (+288.90)**|**308.41 (+248.41)**|**210.44 (+150.44)**|
|Corridor samples|—|40443|40443|40443|
|heightAt|≤0.10|**0.86751 (+0.76751)**|**0.86537 (+0.76537)**|**0.86245 (+0.76245)**|
|Cannon hit|≤0.15|**1.20928 (+1.05928)**|**1.20317 (+1.05317)**|**1.19503 (+1.04503)**|
|Missed rays|≤0|0|0|0|

### I9 to F2

|Metric|Limit|H1|H2|H3|
|---|---:|---:|---:|---:|
|Length|—|1524.49|1524.49|1524.49|
|Ordinary radius|≥30|40.00|40.00|40.00|
|Max grade %|≤12|12.000|12.000|12.000|
|Absolute mean %|≤8|5.995|5.995|5.995|
|Ordinary left|≤5|3.244|3.244|3.244|
|Ordinary right|≤5|2.960|2.960|2.960|
|Peak transverse slope|≤0.50|0.3954|0.3954|0.3954|
|Wall %|≤15|0.000|0.000|0.000|
|Fall-line run|≤60|15.97|15.97|15.97|
|Corridor samples|—|23004|23004|23004|
|heightAt|≤0.10|0.00748|0.00748|0.00748|
|Cannon hit|≤0.15|0.00748|0.00748|0.00748|
|Missed rays|≤0|0|0|0|

## Failure map

### Forced road conflicts

These maxima use edges at z ≤400, where the north exclusion makes the final surface H independent of all band parameters. H includes the Palma bed change. For each failing edge the excess is the minimum vertical correction at that fixed location. It does not establish feasibility of a connected replacement profile.

|Route|s|x, z|Offset|Deck|H|Absolute error|Excess over 5|
|---|---:|---|---:|---:|---:|---:|---:|
|west|657.0052|-1295.38498, 346.43690|-7.5|85.40052|36.56801|48.83250|43.83250|
|north|6.9821|-1411.07111, -205.02733|7.5|50.03074|46.78657|3.24417|0.00000|
|summit|545.4278|-1139.85935, 399.98305|7.5|79.36406|53.66605|25.69802|20.69802|

### Controlled checks of the proposed causes

The global rows hold G2 geometry, k = 0.48 and T fixed. These are point and line controls, not additional tuned designs. Reach rows use only the distance fade. Protected rows include the final mask. Run is the longest fall-line interval over the entire summit route. Other columns reuse the G2 worst locations for Vista (−1064,1128), curvature (−1163,756), lookup (−1199.5,750.5) and the Cannon ray (−1038.5,985.5). Full maxima above can move.

|Surface|w|Vista delta|Run start–end|Length|Curvature|Lookup|Cannon|
|---|---:|---:|---|---:|---:|---:|---:|
|global|1|94.77134|1421.50–1795.40|373.89|1.01403|0.87765|1.21405|
|global|4|94.83222|1446.50–1795.40|348.90|0.97589|0.77708|1.20928|
|global|6|94.91313|1485.99–1794.40|308.41|0.93917|0.73011|1.20317|
|global|8|95.02592|438.96–679.39|240.43|0.90272|0.70174|1.19503|
|reach|4|42.01144|1446.50–1795.40|348.90|0.97589|0.77708|1.20928|
|protected|4|0.00000|1446.50–1795.40|348.90|0.97589|0.77708|1.20928|
|reach|6|56.43044|1485.99–1794.40|308.41|0.93917|0.73011|1.20317|
|protected|6|0.00000|1485.99–1794.40|308.41|0.93917|0.73011|1.20317|
|reach|8|67.46457|438.96–679.39|240.43|0.90272|0.70174|1.19503|
|protected|8|0.00000|1583.96–1794.40|210.44|0.90272|0.70174|1.19503|

- **Protection.** The global lower bound contributes to Vista lift. Limited reach reduces it, but the target and the remaining influence still change the witness. The last mask restores the witness exactly. Near-original step failures are tested separately at both endpoints of each edge.
- **Fall line.** At a summit station the ±2 m gradient samples remain in the full-weight core. A distance fade outside that core cannot change the gradient there. A global footprint alone does not explain the long runs.
- **Curvature and accuracy.** Larger w smooths the two outer operations and modestly reduces the old errors. It leaves the extrema over station cones and the distance to the nearest station unsmoothed. At equal inputs the first smooth minimum subtracts w/2, but the outer smooth maximum then changes the result. The G2 witnesses still fail at 8 m, so narrow w alone does not explain the errors.

### Near-original comparison

The global width-1 control reproduces G2's 22 failed directed edges. The comparison set changes with the surface. A small count can mean that almost no ground stayed close enough to qualify. The reach fade and protection mask restore many more nodes, but the taper still makes some near-original steps worse. Global reach alone does not explain this failure.

|Surface|w|Eligible|Worse|Largest excess|
|---|---:|---:|---:|---:|
|global|1|52|22|0.0454463|
|global|4|10|6|0.0602491|
|global|6|8|4|0.0468356|
|global|8|4|2|0.0082004|
|reach|4|3672|1688|0.0875828|
|protected|4|20354|612|0.0494575|
|reach|6|3514|1542|0.0800737|
|protected|6|20131|497|0.0922512|
|reach|8|3130|1378|0.0885451|
|protected|8|20075|457|0.0498475|

### Smallest changes to test next

1. **West approach and summit entry.** Keep the protected ground fixed. At west s = 657.0052 the deck can be at most 41.56801 with the 5 m allowance. The current tie at 98.55830 then requires at least 474.91903 m of climb at 12%. Only 117.98150 m remain. Keeping both locations and the tie elevation would require at least **356.93753 m more road** between them. This is a necessary lower bound, not a sufficient design. Replan the approach or lower and relocate the tie before changing w. Add the immutable edge constraints to the interval solver on every route, including the summit segment around s = 545.43.
2. **North bench.** The west edge at x = −1445 is only 5 m inside the 60 m taper. The largest deficit occurs at (−1445,460). Moving the square 55 m east would clear this particular taper, but would require a new station certificate and return design. Check distances to all protected boundaries before fixing pad levels.
3. **Ring and steps.** At H1's (−1076,1088) the step exceeds the limit by 7.977 m. Start the descent to Vista farther inside the massif and limit the final masked slope, including the derivative of the mask. Place exact boundary samples in the target solve. Compare even sub-0.05 m displacements with the old step before accepting the seam.
4. **Cross slope, walls and falls.** H2 is 0.704 percentage points over the summit wall budget. Test the original approach and the eastern taper against the full ±25 m transverse sections. The steepest H1 cross section is ordinary at (−950.5,876.2). The final hairpin also fails. For H3 the longest summit fall run needs to be broken up over s = 1583.96–1794.40. Change local target gradients or road headings within the full-weight core. A wider outer ring cannot alter those centreline samples.
5. **Pad edges, curvature and accuracy.** H1 needs at least 0.568 m less left-edge error near s = 841.1–845.0. Test a locally smooth deck shoulder constrained by both edges before changing grid resolution. The minimum measured curvature maximum still exceeds 0.05 by 0.88938/m. Check a smooth constrained interpolation of the station field, then test a finer shared lookup and collision grid only if errors remain. The inherited 256 m cap is a diagnostic. All peaks are at (−1200,848) on the summit and pass ≥255 m.

These are proposals for a subsequent design. No change was applied after the tuning pass.

### Cross-slope stations

The gate column below distinguishes actual 15 m ordinary deck from 18 m hairpins even inside a bench zone. Intervals give every contiguous failing range in metres, with no gaps filled. Repeated intervals on the west climb refer to the same physical road with its own chainage.

**H1**

- west · hairpin · hairpin pad · 2505.41–2527.70
- west · ordinary · mid-route · 737.24–837.47, 921.37–921.37, 922.41–922.41, 923.46–923.46, 947.59–947.59, 948.45–948.45, 949.33–1190.70, 1475.62–1880.00, 1952.43–2167.56, 2250.03–2250.03, 2251.03–2251.03, 2252.03–2329.49, 2356.98–2356.98, 2357.98–2357.98, 2358.98–2358.98, 2359.98–2359.98, 2360.98–2404.46
- west · ordinary · summit area · 2404.96–2504.91, 2551.51–2560.51, 2561.51–2561.51, 2590.49–2613.48
- summit · hairpin · hairpin pad · 2435.80–2458.09
- summit · ordinary · entry · 196.50–303.50
- summit · ordinary · mid-route · 304.00–419.97, 585.92–767.86, 851.76–851.76, 852.80–852.80, 853.86–853.86, 877.98–877.98, 878.85–878.85, 879.72–1121.09, 1406.01–1810.39, 1882.82–2097.96, 2180.42–2180.42, 2181.42–2181.42, 2182.42–2259.88, 2287.37–2287.37, 2288.37–2288.37, 2289.37–2289.37, 2290.37–2290.37, 2291.37–2334.85
- summit · ordinary · summit area · 2335.35–2435.30, 2481.91–2490.90, 2491.90–2491.90, 2520.89–2543.87

**H2**

- west · hairpin · hairpin pad · 2505.41–2525.22
- west · ordinary · mid-route · 737.24–837.47, 918.30–918.30, 919.31–919.31, 920.34–920.34, 921.37–921.37, 965.76–968.76, 969.76–969.76, 1128.72–1128.72, 1129.72–1129.72, 1130.71–1130.71, 1131.71–1131.71, 1132.71–1138.71, 1139.71–1139.71, 1140.71–1140.71, 1475.12–1872.50, 1981.86–2142.07, 2143.07–2151.07, 2400.96–2404.46
- west · ordinary · summit area · 2404.96–2504.91
- summit · hairpin · hairpin pad · 2435.80–2455.62
- summit · ordinary · entry · 196.50–303.50
- summit · ordinary · mid-route · 304.00–419.97, 585.42–767.86, 848.69–848.69, 849.71–849.71, 850.73–850.73, 851.76–851.76, 896.16–899.15, 900.15–900.15, 1059.11–1059.11, 1060.11–1060.11, 1061.11–1061.11, 1062.11–1062.11, 1063.11–1069.11, 1070.11–1070.11, 1071.11–1071.11, 1405.51–1802.89, 1912.25–2072.47, 2073.47–2081.46, 2331.35–2334.85
- summit · ordinary · summit area · 2335.35–2435.30

**H3**

- west · hairpin · hairpin pad · 2505.41–2523.74
- west · ordinary · mid-route · 737.24–836.97, 918.30–918.30, 919.31–919.31, 920.34–920.34, 921.37–921.37, 922.41–922.41, 1474.12–1590.08, 1655.06–1867.50, 2084.60–2087.60, 2088.60–2088.60, 2089.60–2089.60, 2090.60–2090.60, 2091.60–2091.60, 2129.08–2129.08, 2130.08–2130.08, 2131.08–2141.58
- west · ordinary · summit area · 2433.94–2504.91
- summit · hairpin · hairpin pad · 2435.80–2454.13
- summit · ordinary · entry · 196.50–303.50
- summit · ordinary · mid-route · 304.00–419.97, 585.42–767.36, 848.69–848.69, 849.71–849.71, 850.73–850.73, 851.76–851.76, 852.80–852.80, 1404.51–1520.48, 1585.46–1797.90, 2014.99–2017.99, 2018.99–2018.99, 2019.99–2019.99, 2020.99–2020.99, 2021.99–2021.99, 2059.47–2059.47, 2060.47–2060.47, 2061.47–2071.97
- summit · ordinary · summit area · 2364.34–2435.30

### Failure counts, coordinates and margins

The first and last chainages can include gaps. Terrain s uses the closest summit station. L and R measure absolute edge error. Wall rows locate slopes above 0.55 contributing to the 15% length gate. Repeated pad transition samples count per lattice.

### H1

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|cross-ordinary ≤0.5|1|215|196.5–303.5|-886.1, 499.3|0.60337|+0.10337|
|summit|entry|wall ≤0.55|1|160|218.0–297.5|-877.2, 501.1|0.58745|+0.03745|
|summit|mid-route|collider ≤0.15|1469|6072|636.9–2349.3|-1038.5, 985.5|1.20928|+1.05928|
|summit|mid-route|cross-ordinary ≤0.5|18|2583|304.0–2334.8|-950.5, 876.2|1.16627|+0.66627|
|summit|mid-route|L ≤5|1|761|358.5–738.4|-1211.9, 408.9|29.54854|+24.54854|
|summit|mid-route|lookup ≤0.1|1612|7757|611.4–2344.3|-1142.5, 1046.5|0.83070|+0.73070|
|summit|mid-route|R ≤5|1|599|404.0–702.9|-1174.9, 418.0|24.05616|+19.05616|
|summit|mid-route|wall ≤0.55|4|1477|326.0–2012.5|-1271.6, 427.1|1.14987|+0.59987|
|summit|hairpin pad|collider ≤0.15|177|1242|805.3–2477.9|-1282.5, 841.5|0.96682|+0.81682|
|summit|hairpin pad|cross-hairpin ≤0.5|1|46|2435.8–2458.1|-1337.2, 846.6|0.76479|+0.26479|
|summit|hairpin pad|L ≤5|1|9|841.1–845.0|-1368.3, 528.3|5.56776|+0.56776|
|summit|hairpin pad|lookup ≤0.1|168|1349|805.3–2477.9|-1301.5, 850.5|0.83856|+0.73856|
|summit|hairpin pad|wall ≤0.55|3|52|829.2–2462.6|-1333.0, 843.0|0.66236|+0.11236|
|summit|summit area|collider ≤0.15|256|1863|2303.4–2606.8|-1266.5, 757.5|1.12283|+0.97283|
|summit|summit area|cross-ordinary ≤0.5|4|268|2335.3–2543.9|-1338.7, 834.9|0.76160|+0.26160|
|summit|summit area|lookup ≤0.1|250|1931|2303.4–2606.8|-1302.5, 801.5|0.86751|+0.76751|
|summit|summit area|wall ≤0.55|1|175|2348.3–2435.3|-1333.7, 833.1|0.65994|+0.10994|
|west|mid-route|collider ≤0.15|1461|5999|736.3–2418.9|-1038.5, 985.5|1.20928|+1.05928|
|west|mid-route|cross-ordinary ≤0.5|17|2150|737.2–2404.5|-950.5, 876.2|1.16627|+0.66627|
|west|mid-route|L ≤5|1|595|251.4–808.0|-1301.5, 361.0|44.79573|+39.79573|
|west|mid-route|lookup ≤0.1|1606|7692|715.6–2414.0|-1142.5, 1046.5|0.83070|+0.73070|
|west|mid-route|R ≤5|1|572|205.5–772.2|-1295.4, 346.4|48.83250|+43.83250|
|west|mid-route|wall ≤0.55|3|1206|707.8–2082.1|-1271.6, 426.9|1.14827|+0.59827|
|west|hairpin pad|collider ≤0.15|177|1242|875.0–2547.5|-1282.5, 841.5|0.96682|+0.81682|
|west|hairpin pad|cross-hairpin ≤0.5|1|46|2505.4–2527.7|-1337.2, 846.6|0.76479|+0.26479|
|west|hairpin pad|L ≤5|1|9|910.7–914.7|-1368.3, 528.3|5.56776|+0.56776|
|west|hairpin pad|lookup ≤0.1|168|1349|875.0–2547.5|-1301.5, 850.5|0.83856|+0.73856|
|west|hairpin pad|wall ≤0.55|3|52|898.8–2532.2|-1333.0, 843.0|0.66236|+0.11236|
|west|summit area|collider ≤0.15|256|1863|2373.0–2676.4|-1266.5, 757.5|1.12283|+0.97283|
|west|summit area|cross-ordinary ≤0.5|4|268|2405.0–2613.5|-1338.7, 834.9|0.76160|+0.26160|
|west|summit area|lookup ≤0.1|250|1931|2373.0–2676.4|-1302.5, 801.5|0.86751|+0.76751|
|west|summit area|wall ≤0.55|1|175|2418.0–2504.9|-1333.7, 833.1|0.65994|+0.10994|
|terrain|entry|ring-slope ≤0.55|130|1788|0.0–1473.5|-880.0, 352.0|1.91667|+1.36667|
|terrain|entry|ring-step ≤2.4|72|697|0.0–1404.5|-880.0, 352.0|7.66667|+5.26667|
|terrain|entry|step ≤2.4|20|20|1319.0–1377.5|-904.0, 732.0|2.67737|+0.27737|
|terrain|entry|unchanged ≤0|15|15|1406.5–1578.0|-904.0, 1012.0|0.04356|+0.04356|
|terrain|mid-route|curvature ≤0.05|1040|5048|716.4–2456.6|-1320.0, 953.0|1.21478|+1.16478|
|terrain|mid-route|ring-slope ≤0.55|398|6760|181.5–2462.1|-1080.0, 1092.0|2.70149|+2.15149|
|terrain|mid-route|ring-step ≤2.4|306|5336|181.5–2462.1|-1076.0, 1088.0|10.37704|+7.97704|
|terrain|mid-route|step ≤2.4|6713|11443|349.5–2462.1|-1076.0, 1088.0|10.37704|+7.97704|
|terrain|mid-route|unchanged ≤0|393|597|181.5–1749.4|-1132.0, 460.0|0.04946|+0.04946|
|terrain|hairpin pad|curvature ≤0.05|113|458|805.8–2477.9|-1241.0, 1018.0|0.92508|+0.87508|
|terrain|hairpin pad|pad-range ≤1.5|61|2960|798.4–826.7|-1445.0, 460.0|24.45519|+22.95519|
|terrain|summit area|curvature ≤0.05|429|1396|2053.5–2606.8|-1303.0, 807.0|0.93405|+0.88405|
|terrain|summit area|ring-slope ≤0.55|32|351|1864.3–2606.8|-1316.0, 900.0|0.99852|+0.44852|
|terrain|summit area|ring-step ≤2.4|32|266|1864.3–2606.8|-1316.0, 900.0|4.05727|+1.65727|
|terrain|summit area|step ≤2.4|243|477|1864.3–2606.8|-1316.0, 900.0|4.05727|+1.65727|

### H2

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|cross-ordinary ≤0.5|1|215|196.5–303.5|-886.1, 499.3|0.60337|+0.10337|
|summit|entry|wall ≤0.55|1|160|218.0–297.5|-877.2, 501.1|0.58745|+0.03745|
|summit|mid-route|collider ≤0.15|1480|6023|636.9–2349.3|-1038.5, 985.5|1.20317|+1.05317|
|summit|mid-route|cross-ordinary ≤0.5|19|1773|304.0–2334.8|-950.0, 874.1|1.13590|+0.63590|
|summit|mid-route|L ≤5|3|981|358.5–1389.5|-1211.9, 408.9|29.54848|+24.54848|
|summit|mid-route|lookup ≤0.1|1612|7703|611.4–2344.3|-1142.5, 1046.5|0.82839|+0.72839|
|summit|mid-route|R ≤5|1|594|404.0–700.4|-1174.9, 418.0|24.05616|+19.05616|
|summit|mid-route|wall ≤0.55|3|654|325.5–1505.5|-1271.6, 427.1|1.15538|+0.60538|
|summit|hairpin pad|collider ≤0.15|177|1235|805.3–2477.9|-1282.5, 841.5|0.96444|+0.81444|
|summit|hairpin pad|cross-hairpin ≤0.5|1|41|2435.8–2455.6|-1336.4, 849.1|0.61260|+0.11260|
|summit|hairpin pad|L ≤5|1|13|839.1–845.0|-1368.3, 528.3|6.18802|+1.18802|
|summit|hairpin pad|lookup ≤0.1|166|1347|805.3–2477.9|-1301.5, 850.5|0.83707|+0.73707|
|summit|hairpin pad|wall ≤0.55|1|5|829.2–831.2|-1398.8, 527.0|0.55771|+0.00771|
|summit|summit area|collider ≤0.15|255|1847|2303.4–2606.8|-1266.5, 757.5|1.11018|+0.96018|
|summit|summit area|cross-ordinary ≤0.5|1|201|2335.3–2435.3|-1338.7, 834.9|0.61074|+0.11074|
|summit|summit area|lookup ≤0.1|250|1931|2303.4–2606.8|-1302.5, 801.5|0.86537|+0.76537|
|west|mid-route|collider ≤0.15|1472|5952|736.3–2418.9|-1038.5, 985.5|1.20317|+1.05317|
|west|mid-route|cross-ordinary ≤0.5|18|1339|737.2–2404.5|-950.0, 874.1|1.13590|+0.63590|
|west|mid-route|L ≤5|3|815|251.4–1459.1|-1301.5, 361.0|44.79573|+39.79573|
|west|mid-route|lookup ≤0.1|1608|7644|715.6–2414.0|-1142.5, 1046.5|0.82839|+0.72839|
|west|mid-route|R ≤5|1|570|205.5–770.3|-1295.4, 346.4|48.83250|+43.83250|
|west|mid-route|wall ≤0.55|2|383|706.8–1575.1|-1272.2, 427.7|1.15385|+0.60385|
|west|hairpin pad|collider ≤0.15|177|1235|875.0–2547.5|-1282.5, 841.5|0.96444|+0.81444|
|west|hairpin pad|cross-hairpin ≤0.5|1|41|2505.4–2525.2|-1336.4, 849.1|0.61260|+0.11260|
|west|hairpin pad|L ≤5|1|13|908.7–914.7|-1368.3, 528.3|6.18802|+1.18802|
|west|hairpin pad|lookup ≤0.1|166|1347|875.0–2547.5|-1301.5, 850.5|0.83707|+0.73707|
|west|hairpin pad|wall ≤0.55|1|5|898.8–900.8|-1398.8, 527.0|0.55771|+0.00771|
|west|summit area|collider ≤0.15|255|1847|2373.0–2676.4|-1266.5, 757.5|1.11018|+0.96018|
|west|summit area|cross-ordinary ≤0.5|1|201|2405.0–2504.9|-1338.7, 834.9|0.61074|+0.11074|
|west|summit area|lookup ≤0.1|250|1931|2373.0–2676.4|-1302.5, 801.5|0.86537|+0.76537|
|terrain|entry|ring-slope ≤0.55|130|1812|0.0–1473.5|-880.0, 352.0|1.91667|+1.36667|
|terrain|entry|ring-step ≤2.4|74|707|0.0–1404.5|-880.0, 352.0|7.66667|+5.26667|
|terrain|entry|step ≤2.4|24|24|1307.5–1377.5|-904.0, 732.0|2.66958|+0.26958|
|terrain|entry|unchanged ≤0|16|16|1403.5–1588.0|-904.0, 812.0|0.04465|+0.04465|
|terrain|mid-route|curvature ≤0.05|1004|4837|716.4–2456.6|-1281.0, 1018.0|0.94379|+0.89379|
|terrain|mid-route|ring-slope ≤0.55|393|6367|181.5–2462.1|-1080.0, 1092.0|2.76141|+2.21141|
|terrain|mid-route|ring-step ≤2.4|310|5057|349.5–2462.1|-1076.0, 1092.0|10.72992|+8.32992|
|terrain|mid-route|step ≤2.4|6054|10475|349.5–2462.1|-1076.0, 1092.0|10.72992|+8.32992|
|terrain|mid-route|unchanged ≤0|311|481|181.5–2136.9|-1016.0, 476.0|0.09225|+0.09225|
|terrain|hairpin pad|curvature ≤0.05|111|452|805.8–2477.9|-1241.0, 1018.0|0.91863|+0.86863|
|terrain|hairpin pad|pad-range ≤1.5|61|3082|795.9–826.7|-1445.0, 460.0|25.06993|+23.56993|
|terrain|summit area|curvature ≤0.05|313|1152|2053.5–2606.8|-1303.0, 807.0|0.93173|+0.88173|
|terrain|summit area|ring-slope ≤0.55|27|231|1864.3–2468.0|-1316.0, 900.0|0.79448|+0.24448|
|terrain|summit area|ring-step ≤2.4|19|128|1864.3–2466.0|-1316.0, 900.0|3.23319|+0.83319|
|terrain|summit area|step ≤2.4|103|212|1864.3–2466.0|-1316.0, 900.0|3.23319|+0.83319|

### H3

|Route / grid|Zone|Gate|Runs|Points|First–last s (m)|Peak at x, z|Peak|Excess|
|---|---|---|---:|---:|---:|---|---:|---:|
|summit|entry|cross-ordinary ≤0.5|1|215|196.5–303.5|-886.1, 499.3|0.60337|+0.10337|
|summit|entry|wall ≤0.55|1|160|218.0–297.5|-877.2, 501.1|0.58745|+0.03745|
|summit|mid-route|collider ≤0.15|1478|5984|636.9–2349.3|-1038.5, 985.5|1.19503|+1.04503|
|summit|mid-route|cross-ordinary ≤0.5|17|1297|304.0–2072.0|-1271.6, 427.1|1.13455|+0.63455|
|summit|mid-route|L ≤5|3|1147|358.5–1403.5|-1211.9, 408.9|29.54840|+24.54840|
|summit|mid-route|lookup ≤0.1|1605|7650|611.4–2344.3|-1142.5, 1046.5|0.82523|+0.72523|
|summit|mid-route|R ≤5|1|588|404.0–697.4|-1174.9, 418.0|24.05616|+19.05616|
|summit|mid-route|wall ≤0.55|3|655|324.5–1504.0|-1271.6, 427.1|1.16270|+0.61270|
|summit|hairpin pad|collider ≤0.15|176|1232|805.3–2477.9|-1282.5, 841.5|0.96119|+0.81119|
|summit|hairpin pad|cross-hairpin ≤0.5|1|38|2435.8–2454.1|-1335.5, 851.6|0.53284|+0.03284|
|summit|hairpin pad|L ≤5|1|16|837.6–845.0|-1368.3, 528.3|6.80703|+1.80703|
|summit|hairpin pad|lookup ≤0.1|167|1341|805.3–2477.9|-1301.5, 850.5|0.83501|+0.73501|
|summit|hairpin pad|wall ≤0.55|1|5|829.2–831.2|-1399.5, 526.1|0.56142|+0.01142|
|summit|summit area|collider ≤0.15|254|1839|2303.4–2606.8|-1266.5, 757.5|1.09468|+0.94468|
|summit|summit area|cross-ordinary ≤0.5|1|143|2364.3–2435.3|-1338.7, 834.9|0.53149|+0.03149|
|summit|summit area|lookup ≤0.1|251|1927|2303.4–2606.8|-1302.5, 801.5|0.86245|+0.76245|
|west|mid-route|collider ≤0.15|1471|5914|736.3–2418.9|-1038.5, 985.5|1.19503|+1.04503|
|west|mid-route|cross-ordinary ≤0.5|16|863|737.2–2141.6|-949.8, 873.0|1.12365|+0.62365|
|west|mid-route|L ≤5|3|981|251.4–1473.1|-1301.5, 361.0|44.79573|+39.79573|
|west|mid-route|lookup ≤0.1|1600|7592|715.6–2414.0|-1142.5, 1046.5|0.82523|+0.72523|
|west|mid-route|R ≤5|1|567|205.5–767.4|-1295.4, 346.4|48.83250|+43.83250|
|west|mid-route|wall ≤0.55|2|382|706.8–1573.6|-1272.2, 427.7|1.16128|+0.61128|
|west|hairpin pad|collider ≤0.15|176|1232|875.0–2547.5|-1282.5, 841.5|0.96119|+0.81119|
|west|hairpin pad|cross-hairpin ≤0.5|1|38|2505.4–2523.7|-1335.5, 851.6|0.53284|+0.03284|
|west|hairpin pad|L ≤5|1|16|907.2–914.7|-1368.3, 528.3|6.80703|+1.80703|
|west|hairpin pad|lookup ≤0.1|167|1341|875.0–2547.5|-1301.5, 850.5|0.83501|+0.73501|
|west|hairpin pad|wall ≤0.55|1|5|898.8–900.8|-1399.5, 526.1|0.56142|+0.01142|
|west|summit area|collider ≤0.15|254|1839|2373.0–2676.4|-1266.5, 757.5|1.09468|+0.94468|
|west|summit area|cross-ordinary ≤0.5|1|143|2433.9–2504.9|-1338.7, 834.9|0.53149|+0.03149|
|west|summit area|lookup ≤0.1|251|1927|2373.0–2676.4|-1302.5, 801.5|0.86245|+0.76245|
|terrain|entry|ring-slope ≤0.55|131|1800|0.0–1476.5|-880.0, 352.0|1.91667|+1.36667|
|terrain|entry|ring-step ≤2.4|73|706|0.0–1404.5|-880.0, 352.0|7.66667|+5.26667|
|terrain|entry|step ≤2.4|26|26|1302.0–1377.5|-904.0, 732.0|2.66753|+0.26753|
|terrain|entry|unchanged ≤0|13|13|1400.0–1588.0|-904.0, 808.0|0.04258|+0.04258|
|terrain|mid-route|curvature ≤0.05|972|4671|716.4–2456.6|-1281.0, 1018.0|0.93938|+0.88938|
|terrain|mid-route|ring-slope ≤0.55|353|5964|181.5–2462.1|-1080.0, 1096.0|2.81015|+2.26015|
|terrain|mid-route|ring-step ≤2.4|310|4592|349.5–2462.1|-1072.0, 1092.0|10.94219|+8.54219|
|terrain|mid-route|step ≤2.4|5402|9348|349.5–2462.1|-1072.0, 1092.0|10.94219|+8.54219|
|terrain|mid-route|unchanged ≤0|279|444|181.5–1749.4|-1056.0, 1124.0|0.04985|+0.04985|
|terrain|hairpin pad|curvature ≤0.05|110|445|805.8–2477.9|-1241.0, 1018.0|0.91030|+0.86030|
|terrain|hairpin pad|pad-range ≤1.5|61|3357|789.9–826.7|-1445.0, 460.0|25.68332|+24.18332|
|terrain|summit area|curvature ≤0.05|246|1054|2053.5–2606.8|-1303.0, 807.0|0.92857|+0.87857|
|terrain|summit area|ring-slope ≤0.55|24|131|1864.3–2465.5|-1316.0, 900.0|0.67497|+0.12497|
|terrain|summit area|ring-step ≤2.4|11|34|1864.3–2463.5|-1316.0, 900.0|2.74368|+0.34368|
|terrain|summit area|step ≤2.4|27|50|1864.3–2463.5|-1316.0, 900.0|2.74368|+0.34368|

### Fall-line runs

|Design|Route|Start s|End s|End x, z|Length|Over 60|
|---|---|---:|---:|---|---:|---:|
|H1|west|1516.10|1865.00|-1205.94, 1053.46|348.90|288.90|
|H1|west|1938.73|2006.14|-1170.98, 998.52|67.40|7.40|
|H1|summit|1446.50|1795.40|-1205.94, 1053.46|348.90|288.90|
|H1|summit|1869.13|1936.53|-1170.98, 998.52|67.40|7.40|
|H2|west|1555.59|1864.00|-1204.94, 1053.50|308.41|248.41|
|H2|west|1938.26|2006.14|-1170.98, 998.52|67.87|7.87|
|H2|summit|1485.99|1794.40|-1204.94, 1053.50|308.41|248.41|
|H2|summit|1868.66|1936.53|-1170.98, 998.52|67.87|7.87|
|H3|west|1653.56|1864.00|-1204.94, 1053.50|210.44|150.44|
|H3|west|1938.26|2005.14|-1171.85, 999.02|66.87|6.87|
|H3|summit|1583.96|1794.40|-1204.94, 1053.50|210.44|150.44|
|H3|summit|1868.66|1935.53|-1171.85, 999.02|66.87|6.87|

### Reproduce all numbers and figures

Run from the repository root with Node 24.22.3.

```sh
node tools/world2/mountain_horseshoe_h.mjs H1 --pairs > /tmp/certificate.jsonl
for v in H1 H2 H3; do
  node tools/world2/mountain_horseshoe_h.mjs "$v" --verify > "/tmp/$v-verify"
  node tools/world2/mountain_horseshoe_h.mjs "$v" --probe > "/tmp/$v-probe"
  node tools/world2/mountain_horseshoe_h.mjs "$v" --trial > "/tmp/$v-trial"
  node tools/world2/mountain_horseshoe_h.mjs "$v" > "/tmp/$v.jsonl"
done
```

Use --probe for the fixed-location controls, near-original counts, forced conflicts and west tie bound. The --verify check matches the bounds at all 20,632 stations and compares the index with direct enumeration at 151 off-grid points, including nearest distance. Maximum error was below 1.2 × 10⁻¹³ m in all three checks.

Use --plan for the plan and two original entry records, --pairs to include the pair certificate. Full runs then print edge percentiles and ring measurements, survey and gates, three sections, accuracy and [x,y,z,width] polylines per route, failure ranges and protectedMap. The latter encodes [z, first x, last x, peak delta, peak x] at 4 m spacing. Failed preflight stops construction. Inspect full-run gate and accuracy flags even on a clean process exit.

Each failure has a route (south means west ridge), zone, gate, limit, inclusive chainage bounds, start and end coordinates, peak and all points. Point fields are [s, station/cell x, station/cell z, value, signed offset, measured x, measured z]. Grid runs group adjacent x samples at fixed z in scan order. Curvature uses each pad's own lattice. Lookup and collider points use the nearest station on their own route. For example, print every H1 range including **all** cell coordinates and station offsets with the following command. Change the filename for H2 or H3.

```sh
node --input-type=module <<'EOF'
import {readFileSync} from 'node:fs';
for(const line of readFileSync('/tmp/H1.jsonl','utf8').trim().split('\n')) {
  const f=JSON.parse(line).failure;
  if(f) console.log(JSON.stringify([f.route,f.area,f.gate,f.from,f.to,f.start,f.end,f.points]));
}
EOF
```

Classify x > −905 first, then a hairpin station, a cell within 9 m of a nearest hairpin station or either bench square, then the summit within radius 100 m. All other points are mid-route. A zone label never changes the edge allowance, which follows actual deck width.

## Figures

North up. Gold traces I5 to the summit, cyan the ridge, white squares the pads, dashed white x = −905. Contours are 20 m apart and scale bars span 300 m. Sections from left to right show the north turn, a middle arc station and the south turn. Each panel spans ±25 m on both axes with 5 m grid lines. Gold is the horizontal deck, white the ground, blue fill and red cut. Positive offset follows (−sin heading, cos heading).

### H1

![H1 contours and routes](horseshoe-H1.png)

![H1 transverse sections](horseshoe-sections-H1.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|110.800|111.090|108.180|
|1330.031|15.000|154.559|159.012|153.606|
|1847.039|18.000|198.800|198.749|198.640|

### H2

![H2 contours and routes](horseshoe-H2.png)

![H2 transverse sections](horseshoe-sections-H2.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|110.800|111.594|108.915|
|1330.031|15.000|154.559|159.618|154.322|
|1847.039|18.000|198.800|198.886|198.766|

### H3

![H3 contours and routes](horseshoe-H3.png)

![H3 transverse sections](horseshoe-sections-H3.png)

|Chainage|Width|Deck y|Positive edge ground|Negative edge ground|
|---:|---:|---:|---:|---:|
|825.198|18.000|110.800|112.155|109.643|
|1330.031|15.000|154.559|160.226|155.013|
|1847.039|18.000|198.800|199.074|198.939|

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

All three variants share this station set. Pad 0 is the summit, pad 1 the north bench, pad 2 the south bench. A single pad has zero internal height differences. West includes the ascent from the new tie. Cross-route rows include common samples, skipping identical pairs. Only the three single-route rows floor distances at 1 m. Rechecking those rows without the floor yields the same combined maximum. The largest ratio comes from two road samples on the common climb. The original G enumeration from the exported polylines checked all 18 maxima using explicit pad grids. The independent verifier is in report 7 on #434. The H verification also checks nearest distance against explicit grids.

This is an all-space certificate for the finite station set. At every station its own cone enforces its elevation in any feasible interval. Thus no pair can have an elevation difference greater than k times its distance. Conversely the triangle inequality makes every lower cone no higher than every upper cone at every point. For a flat square the nearest lattice sample realizes both extrema. The smoothed expression can still leave the interval slightly.

|Contact|1 m stations inside|First dense s|Last dense s|Common y|
|---|---:|---:|---:|---:|
|pad0|100|2497.8979|2606.8377|256|
|pad1|15|811.8004|826.6866|110.8|
|pad2|38|1824.8883|1862.2868|198.8|

The contact bounds include any gaps. All sampled road points inside a square match its level, including the final summit station. The first two hairpin midpoints have the corresponding bench elevations. The program stops before the terrain build if the unfloored maximum exceeds 0.48 or the requested k.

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
6. Define S±(a,b,w) = (a+b ± hypot(a−b,w))/2. The raw target is H + M (S−(256,274−0.42r,20) − H). In polar coordinates ρ,θ about (−1120,720), V = E(285,410,ρ) E(700,640,ρ) E(0.4,0.66,θ) E(1.72,1.44,θ). M = E(−1450,−1354,x) E(−905,−1015,x) E(460,556,z) E(1282,1066,z) (1−V).
7. Both passes use the final G target. Use a 55 × 69 lattice from (−1584,320) in 16 m increments initialized with the raw target. In increasing z then x order, balance each control with its left then previous-row neighbour. If the absolute difference exceeds 8.8, transfer half the excess from higher to lower. Repeat until the largest visited excess is below 1e−8. This only prepares controls. Evaluate B with tensor cubic B-spline weights [(1−t)³,4−6t²+3t³,1+3t+3t²−3t³,t³]/6 from floor−1 through floor+2 for each fractional coordinate. Each partial derivative inside the survey is bounded by 0.55 up to numerical tolerance. T = H + (B−H) E(−1536,−1456,x) E(−760,−840,x) E(372,452,z) E(1368,1288,z). Skip B where this product vanishes.
8. Use U = minᵢ(yᵢ + k dᵢ), Lw = maxᵢ(yᵢ − k dᵢ), d = minᵢ dᵢ, where dᵢ is Euclidean XZ distance to a 1 m station. B = S+(S−(T,U,w),Lw,w). The limited surface is R = T + E(D2,D1,d)(B−T). The spatial index prunes only when no bound or nearest distance can improve.
9. Define N = 400 + 60 E(−1240,−1120,x). With the same polar coordinates as above use Vp = E(350,410,ρ) E(700,640,ρ) E(0.46,0.66,θ) E(1.64,1.44,θ). The last mask is A = E(−1450,−1390,x) E(−905,−965,x) E(N,N+60,z) E(1282,1222,z) (1−Vp). Return H + A(R−H). The northern boundary respects the 460 m transect at x = −1120 and the protected region through z = 400. The eastern exclusion follows the stricter original-entry boundary from G. It includes Hill Park. The western taper intersects the north bench. These taper choices are experimental.
10. Ring centres are 4 m land nodes with D1 < d < D2 on all routes, excluding the tagged western cliff inside the massif. Use maximum absolute cardinal step and centred 8 m span gradient magnitude. The changed subset includes any centre or cardinal neighbour displaced more than 0.05 from H. Report both raw and changed extrema. The full failure map records final ring violations. Terrain s in this map is a projection onto the nearest summit station even outside the summit route.
11. For every unflagged cardinal comparison, if either endpoint moves more than 0.05 use the 2.4 limit. Otherwise compare to the original absolute difference with 1e−9 roundoff tolerance. Count directed comparisons. The same edge may occur twice. Peak coordinates appear in surveyData. The 256 cap is also shown for continuity with E2.

## Ridge and measurement details

- Record six gives westControls and tie [x,z,y,s]. From I9 use (−1420,100), (−1445,315), (−1300,350), a point 52 m behind the tie along its tangent, and the tie itself. Use 30 m tangent fillets, joining on the outer leg. Assert identical x,z,y along the shared climb. The 40 m fillet north branch follows I9 (−1420,−200), (−1350,−490), (−1290,−690), (−1380,−930), quarry (−1160,−1000), overlook approach (−920,−1090), F2 (−640,−1180). Intermediate controls are design choices.
- For the ridge approaches only, propagate edge intervals in both directions at 12% per chord metre. Use the midpoint after the smallest common interval expansion consistent with fixed ends. For west use the resulting deck ±2, fixing the last 60 m by interpolation at matching chainage backward from the tie on the summit profile. Intersect with pad and endpoint intervals and propagate adjacent bounds as in step 3. Score original limits, including independent north entry constraints. Report failed flatness cells as the difference below the highest pad sample.
- As in #424, use land nodes in x −1450…−845, z 460…1282 on the 4 m S1 grid. Count 16 m² per node. Test all four cardinal steps including low ground. Slopes and cliff share count heights above 20 m with x ≤ −1370 flagged. At 1 m spacing measure pad ranges including boundaries and maximum absolute Hessian eigenvalue in each surrounding 80 m transition square outside its pad. Protection uses the full ±1664 grid, Vista sector 410…640 and 0.66…1.44 rad, Hill Park radius 170 at (−620,560), suburbs through z = 220, north through 400 excluding the ledge edit and east of −905 from z = 460. Sample the −845 line every 4 m, source (−1080,380) and ledge at z = 362.
- Mean grade sums absolute changes. Numerical grade tolerance is 1e−8 percentage points. Check unwrapped heading range in station-started 120 m windows and fall runs within 12° of either gradient direction. Use 4 m centred gradients every metre to ±25 m, flag walls where slope exceeds 0.55 within ±20 m. Refill S1's Float32 grid and compare its real heightAt and vertical Cannon Trimesh hits to the analytic surface at half-integer cell centres in the union of station half-width discs. Shared samples count per route. These are sampled gates. Junction overlap before the exact tie, continuous extrema, runtime cost and device behaviour remain unverified.
