# Mount Cresta · S2a-0

**Stop before S2a-1. None of the five shapes passes.** D is the best starting point inside the approved boundary. It has the largest area above 100 m and the lowest worst road-edge error among A–D. Its steeper upper tail, off-centre peak and transition curvature are real costs. A needs the least wall coverage, still over three times the allowance.

**Smallest layout change to test next** — keep the city, I5 and protected districts fixed. Replace the direct west-ridge ascent with a tie-in to a lower turn of Summit Road, sharing the rest of the climb. D's direct leg rises about 217 m in 1.17 km. At 8% average it needs at least 2.71 km even without descents. Realign the northern quarry bend too. This addresses the shortcut problem alone. The shape still needs a wider high shoulder, smoother pad transitions and terraces following the road. E gains only 0.019424 km² over D for an extra 100 m east and still misses 0.40 km² by 0.048512 km². Do not approve a city move on that evidence. No minimum sufficient boundary change was established. Keep all limits for the next design review.

## Reproduce

From the root at the PR revision with Node 24, run the following command for every table, polyline and PNG.

```sh
node tools/world2/mountain_proto.mjs > /tmp/cresta.jsonl
```

Each ID emits three full polylines (x, deck y, z, width in metres) and one summary with controls, tested counts, raw metrics and gate results. Images are overwritten beside the script using Node zlib. No game imports or third-party packages. The reference is the S1 function at 8bddf7a. One tuning pass confined the ledge to the channel, gave the observatory priority over shoulder blends and lifted the deck site by 2 m. This is the final run. No limit changed.

## Layout choices

|ID|Centre x,z|Scales m|k|Amplitude m|Effect on layout|
|---|---|---|---|---|---|
|A|−1130,850|330 × 430|2.2|265|Compact southern cone, little high ground for terraces|
|B|−1150,860|360 × 470|1.6|280|Tallest skyline, steepest median and most walls|
|C|−1130,850|380 × 520|1.2|260|Broader southern shoulders squeezed against the villa buffer|
|D|−1180,790|430 × 560|1.1|255|Shift the observatory northwest relative to C, retain city limits|
|E|−1180,790|430 × 560|1.1|255|D with 100 m more eastern room and a local, weighted city blend shift. Requires a layout exception|

Each case replaces the Gaussian and recentres its fivefold ridge modulation. It retains the spurs, city terrain, valley and offshore blend. The mask crossfades back to S1 at the envelope edges, preserving existing ground there. The city shift in E is weighted by this same mask, not a global translation. All routes end at the proposed summit platform centre. The grid maximum is tied across the platform for A and B. C peaks 0.007 m higher nearby. D and E peak 2.28 m higher on the west spur. Their platform destinations therefore fall short of the true high point.

## Measurements

|ID|Peak m|Peak x|Peak z|Pad m|>100 km²|>150 km²|Slope p50|p90|Steep %|Cliff %|Bad steps¹|Max step m|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|A|278.08|-1172|808|278.08|0.270608|0.138080|0.552|1.192|52.33|14.45|11309|7.96|
|B|295.66|-1192|816|295.66|0.319520|0.225120|0.650|1.316|57.05|14.42|11435|10.25|
|C|273.09|-1184|884|273.08|0.330688|0.256880|0.596|1.377|44.90|14.41|9811|10.22|
|D|269.62|-1284|864|267.34|0.332064|0.268880|0.575|1.508|42.54|14.41|9516|9.53|
|E|269.62|-1284|864|267.34|0.351488|0.282816|0.525|1.463|38.70|13.51|9988|9.53|

|ID|Top Δ|SW Δ|NE Δ|Max curvature|Vista Δ|Park Δ|Suburb Δ|North Δ²|East Δ|x = −845 max|Source|Drop|Run|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|A|0.000|0.014|0.000|0.1119|0.0|0.0|0.0|0.0|0.00|98.57|52.0|18.00|12|
|B|0.000|1.263|0.000|0.1578|0.0|0.0|0.0|0.0|0.00|98.57|52.0|18.00|12|
|C|0.000|0.005|0.000|0.1963|0.0|0.0|0.0|0.0|0.00|98.57|52.0|18.00|12|
|D|0.000|0.000|0.007|0.2289|0.0|0.0|0.0|0.0|0.00|98.57|52.0|18.00|12|
|E|0.000|0.000|0.007|0.2289|0.0|0.0|0.0|0.0|47.20|130.84|52.0|18.00|12|

### Summit Road
|ID|Length m|Sinuosity|Min swing °|Bends|R hair m|R other m|Max %|Mean %|L m|R m|Pad L m|Pad R m|Wall %|Fall m|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|A|5127.8|12.14|16.27|9|22.0|70.5|9.00|6.73|44.14|49.29|39.63|48.22|53.17|13.8|
|B|5478.7|12.32|15.46|9|22.0|92.8|9.00|7.54|39.05|39.05|38.92|39.78|68.38|11.8|
|C|3923.0|9.28|16.27|9|22.0|70.5|9.00|7.31|47.91|48.23|48.91|49.90|63.49|11.8|
|D|4979.8|10.97|15.14|9|18.0|166.0|9.00|5.58|37.84|37.36|37.77|38.61|60.42|35.8|
|E|5161.0|11.37|15.14|9|18.0|166.0|9.00|5.39|30.22|30.28|31.06|31.28|60.95|23.9|

### Ridge to summit
|ID|Length m|R min m|Max %|Mean %|L m|R m|Wall %|
|---|---:|---:|---:|---:|---:|---:|---:|
|A|1238.9|40|18.40|18.40|117.59|119.15|14.33|
|B|1225.9|40|20.03|20.03|108.26|101.15|24.62|
|C|1238.9|40|18.00|18.00|88.55|82.85|22.00|
|D|1169.1|40|18.58|18.58|91.09|86.78|22.95|
|E|1169.1|40|18.58|18.58|91.09|86.78|22.95|

### Ridge to F2
|ID|Length m|R min m|Max %|Mean %|L m|R m|Wall %|
|---|---:|---:|---:|---:|---:|---:|---:|
|A|1566.7|40|9.00|6.83|12.21|12.21|0.00|
|B|1566.7|40|9.00|6.83|12.21|12.21|0.00|
|C|1566.7|40|9.00|6.83|12.21|12.21|0.00|
|D|1566.7|40|9.00|6.83|12.21|12.21|0.00|
|E|1566.7|40|9.00|6.83|12.21|12.21|0.00|

### Gate results

|Gate|A|B|C|D|E|
|---|---|---|---|---|---|
|peakOnPad|PASS|PASS|FAIL|FAIL|FAIL|
|peak|PASS|PASS|PASS|PASS|PASS|
|area|FAIL|FAIL|FAIL|FAIL|FAIL|
|plateau|PASS|PASS|PASS|PASS|PASS|
|bench1|PASS|PASS|PASS|PASS|PASS|
|bench2|PASS|PASS|PASS|PASS|PASS|
|ease|PASS|PASS|PASS|PASS|PASS|
|curve|FAIL|FAIL|FAIL|FAIL|FAIL|
|steps|FAIL|FAIL|FAIL|FAIL|FAIL|
|cliff|PASS|PASS|PASS|PASS|PASS|
|vista|PASS|PASS|PASS|PASS|PASS|
|park|PASS|PASS|PASS|PASS|PASS|
|suburb|PASS|PASS|PASS|PASS|PASS|
|north|PASS|PASS|PASS|PASS|PASS|
|envelope|PASS|PASS|PASS|PASS|FAIL|
|waterfall|PASS|PASS|PASS|PASS|PASS|
|summit.width|PASS|PASS|PASS|PASS|PASS|
|summit.grade|PASS|PASS|PASS|PASS|PASS|
|summit.average|PASS|PASS|PASS|PASS|PASS|
|summit.radius|PASS|PASS|PASS|PASS|PASS|
|summit.left|FAIL|FAIL|FAIL|FAIL|FAIL|
|summit.right|FAIL|FAIL|FAIL|FAIL|FAIL|
|summit.wall|FAIL|FAIL|FAIL|FAIL|FAIL|
|summit.length|PASS|PASS|PASS|PASS|PASS|
|summit.sinuosity|PASS|PASS|PASS|PASS|PASS|
|summit.heading|PASS|PASS|PASS|PASS|PASS|
|summit.bends|PASS|PASS|PASS|PASS|PASS|
|summit.hairRadius|PASS|PASS|PASS|PASS|PASS|
|summit.padLeft|FAIL|FAIL|FAIL|FAIL|FAIL|
|summit.padRight|FAIL|FAIL|FAIL|FAIL|FAIL|
|summit.fall|PASS|PASS|PASS|PASS|PASS|
|south.width|PASS|PASS|PASS|PASS|PASS|
|south.grade|FAIL|FAIL|FAIL|FAIL|FAIL|
|south.average|FAIL|FAIL|FAIL|FAIL|FAIL|
|south.radius|PASS|PASS|PASS|PASS|PASS|
|south.left|FAIL|FAIL|FAIL|FAIL|FAIL|
|south.right|FAIL|FAIL|FAIL|FAIL|FAIL|
|south.wall|PASS|FAIL|FAIL|FAIL|FAIL|
|north.width|PASS|PASS|PASS|PASS|PASS|
|north.grade|PASS|PASS|PASS|PASS|PASS|
|north.average|PASS|PASS|PASS|PASS|PASS|
|north.radius|PASS|PASS|PASS|PASS|PASS|
|north.left|FAIL|FAIL|FAIL|FAIL|FAIL|
|north.right|FAIL|FAIL|FAIL|FAIL|FAIL|
|north.wall|PASS|PASS|PASS|PASS|PASS|

## Reading the measurements

- S2 v1.0 §8 takes precedence over §7 B1. Height ≥255 m, area above 100 m ≥0.40 km². Count 16 m² for each 4 m land sample in x −1450…−845 (E to −745), z 460…1282. Slopes use centred differences on terrain above 20 m. Steep % divides gradient magnitudes above 0.6 by all unflagged samples above 20 m. Cliff % divides flagged samples by all samples above 20 m, limit 20%. Fixed flags cover the west strip x ≤−1370 and gorge edge z ≤520 east of x −1200. The waterfall itself lies north of this survey.
- ¹ Count unflagged land stations with any cardinal 4 m step over 2.4 m, including low ground. A diagonal gradient can exceed 0.6 without a failed cardinal step. Maximum step uses the same stations.
- The top is 90 × 90 m. SW campground (−1280,1000) and NE lookout (−1030,640) are 60 × 60 m. Ranges in metres must be ≤1.5. Sample at 1 m including boundaries. Measure the largest absolute Hessian eigenvalue by 1 m differences in the 80 m transition bands (minimum width 20 m, limit 0.05 m⁻¹). PeakOnPad is an additional destination diagnostic.
- Compare against S1 on the full ±1664 m lattice. Vista uses the preview's original centre (−1120,720), radii 410…640 m and angles 0.66…1.44 rad including villa margins. Hill Park uses radius 170 m about (−620,560). Both allow 3 m. The suburb check covers all z ≤220. East Δ covers x >−845 south of z 460. The x = −845 transect uses exact x and 4 m z spacing. Source is (−1080,380).
- ² North Δ isolates mountain bleed at z ≤400 by comparing with S1 plus the same waterfall. Only the required bed correction is exempt. Suburb Δ uses untouched S1. The drop is measured across x −886…−874 at z 362 within the Palma bed. Heights go from 44 to 26 m.
- Summit search starts at I5 (−735,700). Nine concentric sweeps alternate direction through tangent 180° returns. Search both directions, three north and three south angles (0.85, 1.10, 1.35 rad magnitudes) and radial spacings 36, 40, 44 m. Keep 3.5–5.5 km alignments. A–E retain 31, 19, 31, 13, 13 respectively. Bends require ≥120°. Minimum radii are 15 m on returns and 30 m elsewhere. Sinuosity ≥2.2. Minimum swing uses the range of unwrapped headings in each 120 m window starting at a station (≥12°). Fall is the longest continuous run within 12° of either gradient direction, limit 60 m. This angular tolerance is an analysis assumption.
- Both ridge branches search three lateral offsets and two fillet radii. Selected control points for every case use 40 m fillets. South runs from F3/I9 (−1420,−200) through (−1460,100), (−1460,400), (−1420,720) to the platform. North runs from I9 through the west ridge (−1400,−700), proposed quarry (−1170,−1150), overlook (−900,−1260) to F2 (−640,−1180). Control corners are rounded. The summit winding and length requirements apply only to Summit Road.
- At ≤2 m stations, sample both edges of a level cross-section, 15 m wide or 18 m on returns. Propagate lower and upper deck bounds forward and backward with 9% grade, pinning endpoints to terrain. Rank by the excess over the 4 m edge limit (5 m on returns) required to reconcile these bounds. The midpoint profile illustrates the conflict. L/R are maximum absolute errors on each side. Mean grade sums absolute vertical travel divided by length (≤8%). The south endpoints alone violate grade, so its displayed deck is the straight vertical interpolation. Wall fraction (≤15%) flags stations with gradient >0.55 at any 4 m transverse sample out to ±20 m.
- These are failed search examples, not buildable roads or a proof against every spline. The model does not certify junctions, bridge clearance, parcel conflicts, continuous extrema, physics or collider accuracy. The S1 fixture still targets the shipped terrain.

## Contours

North up. Each left panel shows the ridge network and the right panel enlarges Cresta. Gold marks the summit attempt and cyan marks both ridge legs. White boxes show pads, dashed white marks x = −845, bars are 300 m and contours are spaced 20 m.

### A

![Mount Cresta A terrain and attempted roads](mountain-A.png)

### B

![Mount Cresta B terrain and attempted roads](mountain-B.png)

### C

![Mount Cresta C terrain and attempted roads](mountain-C.png)

### D

![Mount Cresta D terrain and attempted roads](mountain-D.png)

### E

![Mount Cresta E terrain and attempted roads](mountain-E.png)
