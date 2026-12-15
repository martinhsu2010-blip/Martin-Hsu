# T-032 H-W2 verification

Base `496583bd55cfe38129514f5b771630eb0aba894d` (D-303). Local Chromium headless on a shared two-CPU host. The four device names denote emulated presets. No physical phone FPS, tablet review or independent reviewer sign-off.

## D-304 C4 verification

**PASS** for both full invocations, including offline reload. The two local headless Chromium invocations ran sequentially with no concurrent test suite. The single-preset command ran first.

```sh
python3 -u tools/world2/hw2_check.py offline PHONE_LOW
python3 -u tools/world2/hw2_check.py
```

Each measured cycle crosses 20 boundaries. The test records usedJSHeapSize after GC for 60 cycles (1,200 crossings). Body, geometry and texture counts must return exactly to baseline. The overall post-GC increase must be ≤2,097,152 bytes and sample 60 minus sample 30 must be ≤65,536 bytes. The original before/after snapshots are separate from the 60 cycle samples. D-304 removes the monotonicity test. All other checks, budgets and game hooks are unchanged.

|Run|Preset|Bodies/geo/textures before and after|Before B|After B|Overall Δ B|Cycle 30 B|Cycle 60 B|30→60 Δ B|C4|
|---|---|---|---:|---:|---:|---:|---:|---:|---|
|First|PHONE_LOW|31/30/4|17,392,463|17,440,395|+47,932|20,232,435|20,241,523|+9,088|PASS|
|Matrix|PHONE_LOW|31/30/4|17,395,803|17,444,639|+48,836|20,236,247|20,245,767|+9,520|PASS|
|Matrix|PHONE_MED|31/31/17|17,647,794|17,698,738|+50,944|20,490,430|20,499,866|+9,436|PASS|
|Matrix|TABLET_MED|31/31/17|17,651,607|17,700,283|+48,676|20,491,975|20,501,411|+9,436|PASS|
|Matrix|DESKTOP_HIGH|37/31/22|17,875,482|17,927,990|+52,508|21,218,602|21,228,162|+9,560|PASS|

|Run|Preset|Bake ms|Stream p95 / max ms|Peak chunks / triangles|Falls|Wheel hits|Median city / hill ratio|Full profile|
|---|---|---:|---|---|---:|---|---|---|
|First|PHONE_LOW|199.2|0.40 / 1.50|30 / 15360|0|2400/2400|0.75732 / 0.00978|PASS|
|Matrix|PHONE_LOW|181.6|0.40 / 5.40|30 / 15360|0|2400/2400|0.82337 / 0.00946|PASS|
|Matrix|PHONE_MED|193.3|0.40 / 1.50|30 / 15360|0|2400/2400|0.74289 / 0.00914|PASS|
|Matrix|TABLET_MED|181.0|0.40 / 6.70|30 / 15360|0|2400/2400|0.69450 / 0.00933|PASS|
|Matrix|DESKTOP_HIGH|194.0|0.40 / 1.10|41 / 20992|0|2400/2400|0.62054 / 0.00869|PASS|

The preceding PR head [6ecbef9](https://github.com/martinhsu2010-blip/Martin-Hsu/commit/6ecbef9) had 15 successful workflows after the [houses rerun](https://github.com/martinhsu2010-blip/Martin-Hsu/actions/runs/49613542256/job/152985862629) (58 ms median). H-W2 checks are local and separate from the existing workflows.

### Post-GC heap samples

Bytes in cycle order. The first column gives the inclusive cycle range.

### First · PHONE_LOW

```text
01–10  19843467 19843731 20194203 20224727 20224763 20224787 20224931 20224999 20225055 20226491
11–20  20226323 20226323 20226755 20226755 20227403 20227403 20227835 20227835 20227939 20227939
21–30  20227939 20227939 20227939 20227939 20227939 20232239 20232671 20232671 20232671 20232435
31–40  20232435 20232435 20232435 20232435 20232435 20232435 20241471 20241471 20241471 20241471
41–50  20241471 20241471 20241471 20241471 20242275 20242275 20242275 20242275 20242275 20241523
51–60  20241523 20241523 20241523 20241523 20241523 20241523 20241523 20241523 20241523 20241523
```

### Matrix · PHONE_LOW

```text
01–10  20197123 20197379 20197571 20228035 20228107 20228131 20228887 20228955 20229011 20230447
11–20  20230279 20230279 20230567 20230567 20230999 20230999 20230999 20230999 20231103 20231535
21–30  20232183 20232183 20232183 20232183 20232183 20234999 20236483 20236483 20236483 20236247
31–40  20236247 20236247 20236247 20236247 20236247 20236247 20245283 20245283 20245283 20245283
41–50  20245283 20245283 20245283 20245283 20245439 20245439 20245871 20245871 20245871 20245767
51–60  20245767 20245767 20245767 20245767 20245767 20245767 20245767 20990367 20245767 20245767
```

### Matrix · PHONE_MED

```text
01–10  20449162 20449378 20449534 20482254 20482290 20482314 20483106 20483174 20483230 20484666
11–20  20484498 20484498 20484786 20485218 20485218 20485218 20485218 20485218 20485322 20485322
21–30  20485754 20486402 20486402 20486402 20486402 20490666 20490666 20490666 20490666 20490430
31–40  20490430 20490430 20490430 20490430 20490430 20490430 20490430 20499382 20499382 20499382
41–50  20499382 20499382 20499382 20499382 20499538 20499538 20499970 20499970 20499970 20499866
51–60  20499866 20499866 20499866 20499866 20499866 20499866 20499866 20499866 20499866 20499866
```

### Matrix · TABLET_MED

```text
01–10  20452987 20453167 20453359 20483799 20483835 20483859 20484003 20484719 20486207 20486211
11–20  20486043 20486331 20486331 20486763 20486763 20486763 20486763 20487411 20487515 20487515
21–30  20487515 20487947 20487947 20487947 20487947 20492211 20492211 20492211 20492211 20491975
31–40  20491975 20491975 20491975 20491975 20491975 20491975 20500927 20500927 20500927 20500927
41–50  20500927 20500927 21245527 20500927 20501083 20501515 20501515 20501515 20501515 20500763
51–60  20500763 20500763 20501411 20501411 20501411 20501411 20501411 20501411 20501411 20501411
```

### Matrix · DESKTOP_HIGH

```text
01–10  20281642 20307290 20307410 20309034 20287458 20287290 20287470 20309438 20309458 20309462
11–20  20309894 20309894 20310542 20311758 20311758 20311758 20311758 20312190 20312058 20313638
21–30  20291738 20313638 20313638 20313638 20313638 20315086 20293186 21218602 21218602 21218602
31–40  21218602 21218602 21218602 21218602 21218602 21218602 21217850 21218282 21218282 21218282
41–50  21218282 21218282 21218282 21218282 21228186 21228186 21228186 21228186 21228186 21228186
51–60  21228186 21228186 21228186 21228186 21228186 21228162 21228162 21228162 21228162 21228162
```

## Historical results before D-304

The following sections preserve the earlier thresholds and measurements. The D-304 results above supersede the original C4 verdict.

### Original C4 failure on 0624805

On 0624805, `python3 tools/world2/hw2_check.py` passed the offline reload and reached the PHONE_LOW 200-crossing check. The counters returned exactly to 31 bodies, 30 geometries and 4 textures. The post-GC delta was +35,192 bytes (limit 2 MiB). All ten intermediate heap samples increased strictly, which fails the separate C4 trend requirement. This is a failed leak gate. The measurements alone do not establish the cause. No further tuning or retries after this result. The remaining three profiles were not reached on this revision.

The previous standalone run at 5bd5c6c passed all stream and paired physics budgets. PHONE_MED failed the heap comparison at all three views (city 96,545,171 B vs 88,962,647 B legacy). To separate page lifetimes, 0624805 closes each page before opening the next in the same browser context and seeds storage only once. No game or threshold change. The shared-host and standalone four-profile tables below precede this harness-only revision.

```text
Offline PASS
PHONE_LOW legacy {"views": [{"calls": 289, "triangles": 683488, "geometries": 129, "textures": 39, "heap": 79143031}, {"calls": 134, "triangles": 513046, "geometries": 129, "textures": 39, "heap": 79264195}, {"calls": 75, "triangles": 411858, "geometries": 129, "textures": 39, "heap": 79231979}], "profile": "PHONE", "quality": "LOW", "npcs": 8, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 544, "errors": 1}
PHONE_LOW world {"views": [{"calls": 36, "triangles": 28752, "geometries": 30, "textures": 4, "heap": 25635742}, {"calls": 15, "triangles": 24692, "geometries": 30, "textures": 4, "heap": 26402466}, {"calls": 15, "triangles": 24692, "geometries": 30, "textures": 4, "heap": 26421142}], "profile": "PHONE", "quality": "LOW", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 230.90000000037253, "chunks": 22, "bodies": 24, "errors": 0}
PHONE_LOW route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
PHONE_LOW stream {"p95": 0.5, "max": 2.8999999994412065, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 30, "textures": 4, "heap": 17383767}, "after": {"bodies": 31, "geometries": 30, "textures": 4, "heap": 17418959}, "samples": [20185135, 20185351, 20185591, 20218323, 20218359, 20218383, 20218527, 20218595, 20218651, 20220087], "delta": 35192, "increasing": true, "exact": true}
FAIL exact && delta <= 2097152 && !increasing
```

## Scope and locks

14 gates (G1–G14, including G10 verification), 24 feature IDs (A1 A2 B1 B2 B3b B4 C1 C2 C3 C4 C5 C6 C8 C9 C10 D1 D2 D3 D4 D5 D6 E1 E2 F1). B2 is in the module, C10 follows G9, D5 uses the D1–D3 branches. C7 was dropped by §9. The constructor, summon, garage and exit are C3. G11 is confined to the two existing installation blocks. A1/A2, spawn, camera, place and diagnostics setup use the authorized T032 block or their mapped anchors.

`index.html` +137 / −31, net +106. 44 manifest pairs. Reproduce with `python3 tools/world2/hw2_manifest.py HEAD > /tmp/rebuilt.json && cmp /tmp/rebuilt.json tools/world2/hw2_hunks.json`. The generator prints original line numbers and IDs on stderr. Run `node tools/test/hw2_lock_check.mjs` for the pin, frozen block and stray-edit checks, negative controls and ten historical locks.

The default spawn is (96, 24), the car is at (101, 28) and START is the only map destination. Unknown travel buttons and the legacy exploration panel are hidden. The placeholder is a 104 × 104 cell flat-shaded mesh. No changes to sw.js or CI. Release needs a CACHE bump and test wiring by the maintainer.

## Test revisions

Initial local run on the tree committed as 9ab03cf, save-helper fix at 5bd5c6c. The long local matrix spanned those revisions. The tests of the affected writer, the full lock, the single-suite World 2 run and GitHub Actions use 5bd5c6c. The original fresh-page change was 0624805. Commit 6ecbef9 updated the report only.

GitHub Actions passed 15/15 workflows on 5bd5c6c. [T022](https://github.com/martinhsu2010-blip/Martin-Hsu/actions/runs/49591187725) installed in 83.6 ms median. [T023](https://github.com/martinhsu2010-blip/Martin-Hsu/actions/runs/49591187908) medians were 209.6, 118.7 and 110.3 ms. CI excludes the new H-W2 checks pending maintainer wiring.

Local overload and failures are recorded below. T022 installation samples were 208.2, 604.1, 356.5, 422.1 and 603.9 ms (median 422.1 > 150). The local T023 process reached TABLET_MED when the 45-minute local runner limit expired. Both local WE-03 browser replays were interrupted twice. C3 maxActive was 0. C4 maxActive was 2 with 0 commits. D-101 permits a CI-only inconclusive live result. Local live assertions remain mandatory. No assertions or budgets were relaxed.

## Commands and outcomes

Run from the root. The camera baseline is 496583b. The ring workflow uses 6db872734d97c6122cff97c11fdb3650e32d32fd. The default ring comparison against origin/main has no historical steering delta.

- PASS `python3 tools/test/syntax_check.py`
- PASS `python3 tools/test/i18n_check.py`
- PASS `node tools/test/i18n_check.mjs`
- PASS `node tools/test/hud_check.mjs`
- PASS `node tools/test/camera_check.mjs 496583b`
- PASS `node tools/test/traffic_check.mjs`
- PASS `node tools/test/collision_check.mjs`
- PASS `node tools/test/suburb_check.mjs`
- PASS `node tools/test/urban_check.mjs`
- FAIL `node tools/test/t020c1_ring_check.mjs` without arguments (0 steering deltas)
- PASS `node tools/test/midtown_west_travel_check.mjs`
- PASS `node tools/test/midtown_art_quality_check.mjs` after moving saveKey into the SAVE slice. Initial attempt failed the protected state check because the isolated writer could not see the helper.
- PASS `node tools/test/midtown_facade_pilot_check.mjs`
- PASS `node tools/test/zone_arrival_check.mjs`
- PASS `node tools/test/explore_picks_check.mjs`
- PASS `node tools/test/we03_frozen_sections_check.mjs`
- PASS `node tools/test/t020c1_ring_check.mjs --base 6db872734d97c6122cff97c11fdb3650e32d32fd` (87,770 states, 15,080 ring checks, 2,646 differences)
- PASS `node tools/test/we03_a2_diagnostics_check.mjs`
- PASS `node tools/test/we03_b_chunk_registry_check.mjs`
- PASS `node tools/test/we03_c1_asset_registry_check.mjs`
- PASS `node tools/test/we03_c2_fixture_check.mjs`
- PASS `node tools/test/we03_c2b_replay_check.mjs`
- PASS `node tools/test/we03_c3_visual_lifecycle_check.mjs`
- PASS `node tools/test/we03_c4_lod_controller_check.mjs`
- PASS `node tools/test/we03_d_collision_lifecycle_check.mjs`
- PASS `node tools/test/we03_e1_predictive_scheduler_check.mjs`
- PASS `node tools/test/we03_e2_destination_readiness_check.mjs`
- PASS `node tools/test/hw2_lock_check.mjs`
- FAIL t022
- TIMEOUT t023
- FAIL c3
- FAIL c4
- PASS t025-PHONE_LOW
- FAIL t031-PHONE_LOW both runs (325 ms and 208.6 ms > 150 ms)
- PASS t031-PHONE_MED
- PASS t025-TABLET_MED
- PASS t031-TABLET_MED
- PASS t025-DESKTOP_HIGH
- PASS t031-DESKTOP_HIGH

The T022 and T023 checks use a temporary git commit with just the respective install block stripped from the current HTML, as in their workflows. Run `python3 tools/test/t022_site_a_v2_check.py --base "$T022_BASE" --artifacts /tmp/hw/t022` and the equivalent `t023_city_check.py` with T023_BASE. Browser checks use `python3 tools/test/we03_c3_browser_check.py` and `python3 tools/test/we03_c4_browser_check.py`. Run `python3 tools/test/t025_kit_check.py --preset "$preset" --base 496583b --artifacts "/tmp/hw/t025-$preset"` for PL/TM/DH and `python3 tools/test/t031_light_check.py --preset "$preset" --base 496583b` for all four presets.

## Headless measurements

The first matrix shared two CPU cores with other regression suites. A second invocation ran alone under the same thresholds. The S1 fixture and H-W2 startup measure different paths. Each of the four local S1 report commands failed the stream maximum only. The original local S1 tree also exceeded 8 ms on all four profiles. The required GitHub S1 runs passed independently.

|Run|Profile|Bake ms|p95 / max ms|Chunks / triangles|Heap delta B|Median city / hill|City calls / triangles (legacy → W2)|Outcome|
|---|---|---:|---|---|---:|---|---|---|
|Shared|PHONE_LOW|744.2|0.60 / 38.50|30 / 15360|32756|0.55671 / 0.00551|289 / 683488 → 36 / 28752|FAIL|
|Shared|PHONE_MED|1251.3|0.50 / 36.90|30 / 15360|32888|0.67681 / 0.00817|326 / 745548 → 36 / 28752|FAIL|
|Shared|TABLET_MED|1303.7|0.40 / 39.70|30 / 15360|32428|0.60645 / 0.00857|328 / 794660 → 36 / 28752|FAIL|
|Shared|DESKTOP_HIGH|637.9|1.20 / 88.80|41 / 20992|31772|0.60171 / 0.01250|425 / 1598108 → 36 / 28752|FAIL|
|Alone|PHONE_LOW|210.6|0.40 / 1.80|30 / 15360|33336|0.73574 / 0.01044|289 / 683488 → 36 / 28752|PASS|
|Alone|PHONE_MED|195.4|0.30 / 1.00|30 / 15360|31724|0.73057 / 0.00903|326 / 745548 → 36 / 28752|FAIL|
|Alone|TABLET_MED|224.0|0.40 / 2.80|30 / 15360|33864|0.63966 / 0.00929|328 / 794660 → 36 / 28752|PASS|
|Alone|DESKTOP_HIGH|266.5|0.50 / 3.40|41 / 20992|27676|0.58711 / 0.00930|425 / 1598108 → 36 / 28752|PASS|

All four shared profiles returned exact body, geometry and texture counts after 200 crossings. Each had 10 foot and 7 car seam crossings, 0 falls, 2,400/2,400 wheel hits, max snag 0.00005622 m, 0.4700 m minimum summoned wheel clearance, 1.22 m foot clearance at all 10 destinations, and no legacy save writes in World 2. Cold offline reload passed.

### Browser regression timing details

```text
solo-light.log
RESULTS PHONE_LOW {"left": 0, "legacy": 3, "lights": 0, "passes": 0, "buffers": 25920, "triangles": 20, "detail": true, "sharedTexture": true, "active": 120, "frame": 0, "p95": 0.20000000018626451, "max": 0.8999999994412065, "install": 208.6000000005588, "calls": -1, "tris": -6296, "reflection": 0}
AssertionError
t025-DESKTOP_HIGH.log
Breakdown {"download": 65.3, "module": 66.7, "draco": 434.7, "parse": 6.2, "wall": 0.6, "glass": 0.1, "light": 0.1, "prop": 0.1, "card": 0, "total": 522.1999999992549}
t025-PHONE_LOW.log
Breakdown {"download": 99.7, "module": 101.4, "draco": 506, "parse": 11.1, "wall": 2.7, "glass": 0.2, "light": 0.1, "prop": 0, "card": 0.1, "total": 615.8999999994412}
t025-TABLET_MED.log
Breakdown {"download": 65.5, "module": 67.5, "draco": 437.6, "parse": 5.8, "wall": 0.3, "glass": 0.1, "light": 0.1, "prop": 0.1, "card": 0, "total": 504.09999999962747}
t031-DESKTOP_HIGH.log
RESULTS DESKTOP_HIGH {"left": 0, "legacy": 11, "lights": 2, "passes": 0, "buffers": 51840, "triangles": 28, "detail": true, "sharedTexture": true, "active": 240, "frame": 0.10000000055879354, "p95": 0.8999999994412065, "max": 2.7999999998137355, "install": 167.5, "calls": -7, "tris": -1497188, "reflection": 0}
t031-PHONE_LOW.log
RESULTS PHONE_LOW {"left": 0, "legacy": 3, "lights": 0, "passes": 0, "buffers": 25920, "triangles": 20, "detail": true, "sharedTexture": true, "active": 120, "frame": 0, "p95": 0.20000000018626451, "max": 4, "install": 325, "calls": -1, "tris": -6296, "reflection": 0}
AssertionError
t031-PHONE_MED.log
RESULTS PHONE_MED {"left": 0, "legacy": 6, "lights": 2, "passes": 0, "buffers": 25920, "triangles": 20, "detail": true, "sharedTexture": true, "active": 120, "frame": 0.09999999962747097, "p95": 0.20000000018626451, "max": 0.39999999944120646, "install": 99.70000000018626, "calls": -5, "tris": -773048, "reflection": 0}
t031-TABLET_MED.log
RESULTS TABLET_MED {"left": 0, "legacy": 6, "lights": 2, "passes": 0, "buffers": 25920, "triangles": 20, "detail": true, "sharedTexture": true, "active": 120, "frame": 0.09999999962747097, "p95": 0.2999999998137355, "max": 3.3999999994412065, "install": 107, "calls": -5, "tris": -773048, "reflection": 0}
```

### Standalone verification

```text
t031-PHONE_LOW 1
H-W2 1
H-W2 fresh pages 1 (see original C4 failure above)
Offline PASS
PHONE_LOW legacy {"views": [{"calls": 289, "triangles": 683488, "geometries": 129, "textures": 39, "heap": 79122399}, {"calls": 134, "triangles": 513046, "geometries": 129, "textures": 39, "heap": 79199003}, {"calls": 75, "triangles": 411858, "geometries": 129, "textures": 39, "heap": 79212391}], "profile": "PHONE", "quality": "LOW", "npcs": 8, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 544, "errors": 1}
PHONE_LOW world {"views": [{"calls": 36, "triangles": 28752, "geometries": 30, "textures": 4, "heap": 22003374}, {"calls": 15, "triangles": 24692, "geometries": 30, "textures": 4, "heap": 23101226}, {"calls": 15, "triangles": 24692, "geometries": 30, "textures": 4, "heap": 23124410}], "profile": "PHONE", "quality": "LOW", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 210.59999999962747, "chunks": 22, "bodies": 24, "errors": 0}
PHONE_LOW route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
PHONE_LOW stream {"p95": 0.39999999944120646, "max": 1.7999999998137355, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 30, "textures": 4, "heap": 20467397}, "after": {"bodies": 31, "geometries": 30, "textures": 4, "heap": 20500733}, "samples": [22936941, 22798957, 22909789, 23216313, 22967721, 22829505, 22940205, 23216753, 22968625, 22831845], "delta": 33336, "increasing": false, "exact": true}
PHONE_LOW physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 109.70000000018626, "bodies": 31, "contacts": 4}, "test": {"ms": 65.20000000018626, "bodies": 31, "contacts": 4}, "ratio": 0.5943482224254837}, {"base": {"ms": 70.80000000074506, "bodies": 31, "contacts": 4}, "test": {"ms": 66.09999999962747, "bodies": 31, "contacts": 4}, "ratio": 0.933615819193953}, {"base": {"ms": 69.20000000018626, "bodies": 31, "contacts": 4}, "test": {"ms": 50.40000000037253, "bodies": 31, "contacts": 4}, "ratio": 0.7283236994253882}, {"base": {"ms": 62.09999999962747, "bodies": 31, "contacts": 4}, "test": {"ms": 54.59999999962747, "bodies": 31, "contacts": 4}, "ratio": 0.8792270531393721}, {"base": {"ms": 66.6000000005588, "bodies": 31, "contacts": 4}, "test": {"ms": 49, "bodies": 31, "contacts": 4}, "ratio": 0.7357357357295627}], "npcs": 8, "cars": 1, "median": 0.7357357357295627}
PHONE_LOW physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 10617.900000000373, "bodies": 31, "contacts": 4}, "test": {"ms": 92.6000000005588, "bodies": 31, "contacts": 4}, "ratio": 0.008721121879143291}, {"base": {"ms": 10303.299999999814, "bodies": 31, "contacts": 4}, "test": {"ms": 107.6000000005588, "bodies": 31, "contacts": 4}, "ratio": 0.010443256044234444}, {"base": {"ms": 10409.700000000186, "bodies": 31, "contacts": 4}, "test": {"ms": 143.70000000018626, "bodies": 31, "contacts": 4}, "ratio": 0.013804432404409704}, {"base": {"ms": 10199.800000000745, "bodies": 31, "contacts": 4}, "test": {"ms": 152.79999999981374, "bodies": 31, "contacts": 4}, "ratio": 0.014980685895782523}, {"base": {"ms": 11612.200000000186, "bodies": 31, "contacts": 4}, "test": {"ms": 96.40000000037253, "bodies": 31, "contacts": 4}, "ratio": 0.008301613819979934}], "npcs": 8, "cars": 1, "median": 0.010443256044234444}
PHONE_LOW {'physics': True, 'stream': True, 'chunks': True, 'bake': True, 'views': True}
PHONE_MED legacy {"views": [{"calls": 326, "triangles": 745548, "geometries": 146, "textures": 60, "heap": 88962647}, {"calls": 143, "triangles": 564986, "geometries": 146, "textures": 60, "heap": 88990379}, {"calls": 84, "triangles": 463798, "geometries": 146, "textures": 60, "heap": 89009967}], "profile": "PHONE", "quality": "MED", "npcs": 10, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 565, "errors": 1}
PHONE_MED world {"views": [{"calls": 36, "triangles": 28752, "geometries": 31, "textures": 17, "heap": 96545171}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 97631227}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 97647259}], "profile": "PHONE", "quality": "MED", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 195.40000000037253, "chunks": 22, "bodies": 24, "errors": 0}
PHONE_MED route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
PHONE_MED stream {"p95": 0.30000000074505806, "max": 1, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20756917}, "after": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20788641}, "samples": [23226425, 23088441, 23199141, 23506061, 23257301, 23119253, 23229953, 23506501, 23257725, 23119753], "delta": 31724, "increasing": false, "exact": true}
PHONE_MED physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 111.29999999981374, "bodies": 33, "contacts": 4}, "test": {"ms": 63.5, "bodies": 33, "contacts": 4}, "ratio": 0.5705300988329405}, {"base": {"ms": 86.5, "bodies": 33, "contacts": 4}, "test": {"ms": 72.70000000018626, "bodies": 33, "contacts": 4}, "ratio": 0.8404624277478181}, {"base": {"ms": 98.59999999962747, "bodies": 33, "contacts": 4}, "test": {"ms": 57.5, "bodies": 33, "contacts": 4}, "ratio": 0.5831643002050431}, {"base": {"ms": 75.80000000074506, "bodies": 33, "contacts": 4}, "test": {"ms": 59.30000000074506, "bodies": 33, "contacts": 4}, "ratio": 0.7823218997382874}, {"base": {"ms": 77.20000000018626, "bodies": 33, "contacts": 4}, "test": {"ms": 56.40000000037253, "bodies": 33, "contacts": 4}, "ratio": 0.7305699481895913}], "npcs": 10, "cars": 1, "median": 0.7305699481895913}
PHONE_MED physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 11061.200000000186, "bodies": 33, "contacts": 4}, "test": {"ms": 99.8999999994412, "bodies": 33, "contacts": 4}, "ratio": 0.009031569811543008}, {"base": {"ms": 11810.299999999814, "bodies": 33, "contacts": 4}, "test": {"ms": 100.5, "bodies": 33, "contacts": 4}, "ratio": 0.008509521350008178}, {"base": {"ms": 11625.600000000559, "bodies": 33, "contacts": 4}, "test": {"ms": 108.5, "bodies": 33, "contacts": 4}, "ratio": 0.009332851637764483}, {"base": {"ms": 11582.099999999627, "bodies": 33, "contacts": 4}, "test": {"ms": 115.29999999981374, "bodies": 33, "contacts": 4}, "ratio": 0.009955016793139192}, {"base": {"ms": 11638.099999999627, "bodies": 33, "contacts": 4}, "test": {"ms": 101.5, "bodies": 33, "contacts": 4}, "ratio": 0.008721354860329714}], "npcs": 10, "cars": 1, "median": 0.009031569811543008}
PHONE_MED {'physics': True, 'stream': True, 'chunks': True, 'bake': True, 'views': False}
TABLET_MED legacy {"views": [{"calls": 328, "triangles": 794660, "geometries": 148, "textures": 62, "heap": 88681730}, {"calls": 145, "triangles": 614098, "geometries": 148, "textures": 62, "heap": 88698206}, {"calls": 86, "triangles": 512910, "geometries": 148, "textures": 62, "heap": 88720406}], "profile": "TABLET", "quality": "MED", "npcs": 12, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 567, "errors": 1}
TABLET_MED world {"views": [{"calls": 36, "triangles": 28752, "geometries": 31, "textures": 17, "heap": 29136787}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 30222851}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 30238495}], "profile": "TABLET", "quality": "MED", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 224, "chunks": 22, "bodies": 24, "errors": 0}
TABLET_MED route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
TABLET_MED stream {"p95": 0.39999999944120646, "max": 2.7999999998137355, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20758314}, "after": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20792178}, "samples": [23227858, 23090522, 23201270, 23507878, 23259286, 23121070, 23232490, 23509038, 23260262, 23123290], "delta": 33864, "increasing": false, "exact": true}
TABLET_MED physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 139.29999999981374, "bodies": 35, "contacts": 4}, "test": {"ms": 76, "bodies": 35, "contacts": 4}, "ratio": 0.5455850681988631}, {"base": {"ms": 107.70000000018626, "bodies": 35, "contacts": 4}, "test": {"ms": 92.8999999994412, "bodies": 35, "contacts": 4}, "ratio": 0.8625812441901628}, {"base": {"ms": 128.5, "bodies": 35, "contacts": 4}, "test": {"ms": 66.29999999981374, "bodies": 35, "contacts": 4}, "ratio": 0.5159533073915465}, {"base": {"ms": 104.90000000037253, "bodies": 35, "contacts": 4}, "test": {"ms": 67.09999999962747, "bodies": 35, "contacts": 4}, "ratio": 0.6396568160094297}, {"base": {"ms": 101, "bodies": 35, "contacts": 4}, "test": {"ms": 71.1000000005588, "bodies": 35, "contacts": 4}, "ratio": 0.7039603960451366}], "npcs": 12, "cars": 1, "median": 0.6396568160094297}
TABLET_MED physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 13614.799999999814, "bodies": 35, "contacts": 4}, "test": {"ms": 137.90000000037253, "bodies": 35, "contacts": 4}, "ratio": 0.01012868349152205}, {"base": {"ms": 13787.599999999627, "bodies": 35, "contacts": 4}, "test": {"ms": 123.90000000037253, "bodies": 35, "contacts": 4}, "ratio": 0.008986335547910868}, {"base": {"ms": 13721, "bodies": 35, "contacts": 4}, "test": {"ms": 127.3999999994412, "bodies": 35, "contacts": 4}, "ratio": 0.00928503753366673}, {"base": {"ms": 13597.5, "bodies": 35, "contacts": 4}, "test": {"ms": 122.5, "bodies": 35, "contacts": 4}, "ratio": 0.009009009009009009}, {"base": {"ms": 13869.700000000186, "bodies": 35, "contacts": 4}, "test": {"ms": 131.5, "bodies": 35, "contacts": 4}, "ratio": 0.009481099086497777}], "npcs": 12, "cars": 1, "median": 0.00928503753366673}
TABLET_MED {'physics': True, 'stream': True, 'chunks': True, 'bake': True, 'views': True}
DESKTOP_HIGH legacy {"views": [{"calls": 425, "triangles": 1598108, "geometries": 171, "textures": 75, "heap": 102409696}, {"calls": 199, "triangles": 1302162, "geometries": 171, "textures": 75, "heap": 102468264}, {"calls": 137, "triangles": 1198330, "geometries": 171, "textures": 75, "heap": 102485852}], "profile": "DESKTOP", "quality": "HIGH", "npcs": 16, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 656, "errors": 1}
DESKTOP_HIGH world {"views": [{"calls": 36, "triangles": 28752, "geometries": 31, "textures": 22, "heap": 29574622}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 22, "heap": 31044754}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 22, "heap": 31173762}], "profile": "DESKTOP", "quality": "HIGH", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 266.5, "chunks": 33, "bodies": 35, "errors": 0}
DESKTOP_HIGH route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
DESKTOP_HIGH stream {"p95": 0.5, "max": 3.3999999994412065, "peak": 41, "triangles": 20992, "before": {"bodies": 37, "geometries": 31, "textures": 22, "heap": 21098249}, "after": {"bodies": 37, "geometries": 31, "textures": 22, "heap": 21125925}, "samples": [24399129, 24424081, 24425513, 24425789, 24425825, 24425825, 24426005, 24426073, 24426093, 24426097], "delta": 27676, "increasing": false, "exact": true}
DESKTOP_HIGH physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 186.5, "bodies": 47, "contacts": 4}, "test": {"ms": 86.20000000018626, "bodies": 47, "contacts": 4}, "ratio": 0.46219839142191027}, {"base": {"ms": 147.70000000018626, "bodies": 47, "contacts": 4}, "test": {"ms": 85.59999999962747, "bodies": 47, "contacts": 4}, "ratio": 0.5795531482702744}, {"base": {"ms": 152.1000000005588, "bodies": 47, "contacts": 4}, "test": {"ms": 89.29999999981374, "bodies": 47, "contacts": 4}, "ratio": 0.5871137409565133}, {"base": {"ms": 137.69999999925494, "bodies": 47, "contacts": 4}, "test": {"ms": 118, "bodies": 47, "contacts": 4}, "ratio": 0.856935366743925}, {"base": {"ms": 152.40000000037253, "bodies": 47, "contacts": 4}, "test": {"ms": 102.79999999981374, "bodies": 47, "contacts": 4}, "ratio": 0.6745406824118271}], "npcs": 16, "cars": 1, "median": 0.5871137409565133}
DESKTOP_HIGH physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 19006.299999999814, "bodies": 48, "contacts": 4}, "test": {"ms": 178.3999999994412, "bodies": 48, "contacts": 4}, "ratio": 0.009386361364360394}, {"base": {"ms": 18371.10000000056, "bodies": 48, "contacts": 4}, "test": {"ms": 174.40000000037253, "bodies": 48, "contacts": 4}, "ratio": 0.00949317133978734}, {"base": {"ms": 18124.099999999627, "bodies": 48, "contacts": 4}, "test": {"ms": 158.5, "bodies": 48, "contacts": 4}, "ratio": 0.008745261833691231}, {"base": {"ms": 18741.200000000186, "bodies": 48, "contacts": 4}, "test": {"ms": 174.20000000018626, "bodies": 48, "contacts": 4}, "ratio": 0.00929502913368325}, {"base": {"ms": 18450.900000000373, "bodies": 48, "contacts": 4}, "test": {"ms": 154.5, "bodies": 48, "contacts": 4}, "ratio": 0.008373575272750754}], "npcs": 16, "cars": 1, "median": 0.00929502913368325}
DESKTOP_HIGH {'physics': True, 'stream': True, 'chunks': True, 'bake': True, 'views': True}
RESULT: FAIL
```

## World 2

`python3 tools/world2/hw2_check.py` or pass individual profile names or `offline`. Fixed x,z in metres are (404,470), (360,−320), (110,26), (0,0), (−310,−175), (−470,−780), (−620,560), (−440,520), (−980,690), (−1240,860). Coverage includes coast, city, hill, valley and Cresta slopes. 600 measured foot steps (ten 60-step runs) and 600 car steps at 1/60 s. The streaming sample uses 1,200 updates after two warm-up passes. Peak timing includes host scheduling. Limits are 4 ms p95, 8 ms max and 1,000 ms bake. Physics uses five matched 1,200-step pairs per baseline after 120 warm-up steps with a median ratio ceiling of 1.25.

First local probes found legacy save normalization via addCash(0), an already refreshed AABB after clamping, and a cold offline reload timeout. The fixture now starts with canonical save bytes, checks the AABB or its dirty flag, and checks the worker cache before reloading. The one correction adds vertical support to the soft limit and requests the three modules under the first service worker controller. No private cache or worker edit.

Raw results below use city, bridge, spiral order. Timings are ms except ratios. Memory is bytes. The views use renderer.render at fixed poses. The errors field counts writes to vh_save, including normal legacy startup. World 2 asserts zero such writes and monitors page and console errors separately.

### PHONE_LOW

```text
PHONE_LOW legacy {"views": [{"calls": 289, "triangles": 683488, "geometries": 129, "textures": 39, "heap": 79132864}, {"calls": 134, "triangles": 513046, "geometries": 129, "textures": 39, "heap": 79230196}, {"calls": 75, "triangles": 411858, "geometries": 129, "textures": 39, "heap": 79224180}], "profile": "PHONE", "quality": "LOW", "npcs": 8, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 544, "errors": 1}
PHONE_LOW world {"views": [{"calls": 36, "triangles": 28752, "geometries": 30, "textures": 4, "heap": 22030195}, {"calls": 15, "triangles": 24692, "geometries": 30, "textures": 4, "heap": 23115263}, {"calls": 15, "triangles": 24692, "geometries": 30, "textures": 4, "heap": 23153683}], "profile": "PHONE", "quality": "LOW", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 744.2000000000698, "chunks": 22, "bodies": 24, "errors": 0}
PHONE_LOW route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
PHONE_LOW stream {"p95": 0.5999999999767169, "max": 38.5, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 30, "textures": 4, "heap": 20500150}, "after": {"bodies": 31, "geometries": 30, "textures": 4, "heap": 20532906}, "samples": [22969718, 22831694, 22942358, 23224926, 23000698, 22862458, 22973218, 23249766, 23000954, 22864018], "delta": 32756, "increasing": false, "exact": true}
PHONE_LOW physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 404.19999999995343, "bodies": 31, "contacts": 4}, "test": {"ms": 108.80000000004657, "bodies": 31, "contacts": 4}, "ratio": 0.2691736763979691}, {"base": {"ms": 556.9000000000233, "bodies": 31, "contacts": 4}, "test": {"ms": 358.20000000006985, "bodies": 31, "contacts": 4}, "ratio": 0.6432034476567694}, {"base": {"ms": 175.80000000004657, "bodies": 31, "contacts": 4}, "test": {"ms": 165.79999999993015, "bodies": 31, "contacts": 4}, "ratio": 0.943117178611412}, {"base": {"ms": 261.69999999995343, "bodies": 31, "contacts": 4}, "test": {"ms": 104.29999999993015, "bodies": 31, "contacts": 4}, "ratio": 0.3985479556742404}, {"base": {"ms": 212.5, "bodies": 31, "contacts": 4}, "test": {"ms": 118.30000000004657, "bodies": 31, "contacts": 4}, "ratio": 0.5567058823531603}], "npcs": 8, "cars": 1, "median": 0.5567058823531603}
PHONE_LOW physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 27107.199999999953, "bodies": 31, "contacts": 4}, "test": {"ms": 312.80000000004657, "bodies": 31, "contacts": 4}, "ratio": 0.011539369613978835}, {"base": {"ms": 37321.80000000005, "bodies": 31, "contacts": 4}, "test": {"ms": 293.5, "bodies": 31, "contacts": 4}, "ratio": 0.007864036568439883}, {"base": {"ms": 61039.40000000014, "bodies": 31, "contacts": 4}, "test": {"ms": 162.19999999995343, "bodies": 31, "contacts": 4}, "ratio": 0.00265730003899044}, {"base": {"ms": 55683.60000000009, "bodies": 31, "contacts": 4}, "test": {"ms": 306.60000000009313, "bodies": 31, "contacts": 4}, "ratio": 0.005506109518782777}, {"base": {"ms": 41704.5, "bodies": 31, "contacts": 4}, "test": {"ms": 156.0999999998603, "bodies": 31, "contacts": 4}, "ratio": 0.0037430013547665193}], "npcs": 8, "cars": 1, "median": 0.005506109518782777}
PHONE_LOW {'physics': True, 'stream': False, 'chunks': True, 'bake': True, 'views': True}
RESULT: FAIL
```
### PHONE_MED

```text
PHONE_MED legacy {"views": [{"calls": 326, "triangles": 745548, "geometries": 146, "textures": 60, "heap": 87536330}, {"calls": 143, "triangles": 564986, "geometries": 146, "textures": 60, "heap": 87573062}, {"calls": 84, "triangles": 463798, "geometries": 146, "textures": 60, "heap": 87583742}], "profile": "PHONE", "quality": "MED", "npcs": 10, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 565, "errors": 1}
PHONE_MED world {"views": [{"calls": 36, "triangles": 28752, "geometries": 31, "textures": 17, "heap": 22323519}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 23409503}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 23425563}], "profile": "PHONE", "quality": "MED", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 1251.3000000000466, "chunks": 22, "bodies": 24, "errors": 0}
PHONE_MED route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
PHONE_MED stream {"p95": 0.5, "max": 36.89999999990687, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20762834}, "after": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20795722}, "samples": [23232426, 23094486, 23205114, 23511878, 23263082, 23124866, 23235602, 23512582, 23263806, 23126834], "delta": 32888, "increasing": false, "exact": true}
PHONE_MED physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 285, "bodies": 33, "contacts": 4}, "test": {"ms": 127.79999999981374, "bodies": 33, "contacts": 4}, "ratio": 0.4484210526309254}, {"base": {"ms": 234.5, "bodies": 33, "contacts": 4}, "test": {"ms": 260.89999999990687, "bodies": 33, "contacts": 4}, "ratio": 1.1125799573556796}, {"base": {"ms": 308.69999999995343, "bodies": 33, "contacts": 4}, "test": {"ms": 252.30000000004657, "bodies": 33, "contacts": 4}, "ratio": 0.817298347910867}, {"base": {"ms": 157.80000000004657, "bodies": 33, "contacts": 4}, "test": {"ms": 106.80000000004657, "bodies": 33, "contacts": 4}, "ratio": 0.6768060836502855}, {"base": {"ms": 168.20000000018626, "bodies": 33, "contacts": 4}, "test": {"ms": 96.5, "bodies": 33, "contacts": 4}, "ratio": 0.573721759809115}], "npcs": 10, "cars": 1, "median": 0.6768060836502855}
PHONE_MED physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 38797.40000000014, "bodies": 33, "contacts": 4}, "test": {"ms": 233.5999999998603, "bodies": 33, "contacts": 4}, "ratio": 0.006021022027245626}, {"base": {"ms": 35015.5, "bodies": 33, "contacts": 4}, "test": {"ms": 286.20000000018626, "bodies": 33, "contacts": 4}, "ratio": 0.008173523154037106}, {"base": {"ms": 49610.90000000014, "bodies": 33, "contacts": 4}, "test": {"ms": 223.9000000001397, "bodies": 33, "contacts": 4}, "ratio": 0.004513121108468886}, {"base": {"ms": 27700.899999999907, "bodies": 33, "contacts": 4}, "test": {"ms": 237.5999999998603, "bodies": 33, "contacts": 4}, "ratio": 0.008577338642421765}, {"base": {"ms": 33192, "bodies": 33, "contacts": 4}, "test": {"ms": 296.0999999998603, "bodies": 33, "contacts": 4}, "ratio": 0.008920824295006638}], "npcs": 10, "cars": 1, "median": 0.008173523154037106}
PHONE_MED {'physics': True, 'stream': False, 'chunks': True, 'bake': False, 'views': True}
RESULT: FAIL
```
### TABLET_MED

```text
TABLET_MED legacy {"views": [{"calls": 328, "triangles": 794660, "geometries": 148, "textures": 62, "heap": 88661986}, {"calls": 145, "triangles": 614098, "geometries": 148, "textures": 62, "heap": 88691034}, {"calls": 86, "triangles": 512910, "geometries": 148, "textures": 62, "heap": 88701534}], "profile": "TABLET", "quality": "MED", "npcs": 12, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 567, "errors": 1}
TABLET_MED world {"views": [{"calls": 36, "triangles": 28752, "geometries": 31, "textures": 17, "heap": 22327179}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 23413295}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 17, "heap": 23428939}], "profile": "TABLET", "quality": "MED", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 1303.7000000001863, "chunks": 22, "bodies": 24, "errors": 0}
TABLET_MED route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
TABLET_MED stream {"p95": 0.4000000001396984, "max": 39.699999999953434, "peak": 30, "triangles": 15360, "before": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20779970}, "after": {"bodies": 31, "geometries": 31, "textures": 17, "heap": 20812398}, "samples": [23250150, 23112126, 23222958, 23529986, 23281190, 23142974, 23254142, 23530690, 23281914, 23143510], "delta": 32428, "increasing": false, "exact": true}
TABLET_MED physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 430.19999999995343, "bodies": 35, "contacts": 4}, "test": {"ms": 221.5, "bodies": 35, "contacts": 4}, "ratio": 0.5148768014877358}, {"base": {"ms": 336.80000000004657, "bodies": 35, "contacts": 4}, "test": {"ms": 234.69999999995343, "bodies": 35, "contacts": 4}, "ratio": 0.6968527315912143}, {"base": {"ms": 313.30000000004657, "bodies": 35, "contacts": 4}, "test": {"ms": 190, "bodies": 35, "contacts": 4}, "ratio": 0.6064474944142093}, {"base": {"ms": 266.30000000004657, "bodies": 35, "contacts": 4}, "test": {"ms": 189.30000000004657, "bodies": 35, "contacts": 4}, "ratio": 0.7108524220804111}, {"base": {"ms": 491.19999999995343, "bodies": 35, "contacts": 4}, "test": {"ms": 257.80000000004657, "bodies": 35, "contacts": 4}, "ratio": 0.5248371335506331}], "npcs": 12, "cars": 1, "median": 0.6064474944142093}
TABLET_MED physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 36895.90000000014, "bodies": 35, "contacts": 4}, "test": {"ms": 316.19999999995343, "bodies": 35, "contacts": 4}, "ratio": 0.008570057919713362}, {"base": {"ms": 35988.69999999995, "bodies": 35, "contacts": 4}, "test": {"ms": 205.10000000009313, "bodies": 35, "contacts": 4}, "ratio": 0.005699011078480006}, {"base": {"ms": 32385.300000000047, "bodies": 35, "contacts": 4}, "test": {"ms": 204.0999999998603, "bodies": 35, "contacts": 4}, "ratio": 0.006302242066612321}, {"base": {"ms": 34349.19999999995, "bodies": 35, "contacts": 4}, "test": {"ms": 297.5, "bodies": 35, "contacts": 4}, "ratio": 0.008661045963224773}, {"base": {"ms": 33741.30000000005, "bodies": 35, "contacts": 4}, "test": {"ms": 407.0999999998603, "bodies": 35, "contacts": 4}, "ratio": 0.012065332396791462}], "npcs": 12, "cars": 1, "median": 0.008570057919713362}
TABLET_MED {'physics': True, 'stream': False, 'chunks': True, 'bake': False, 'views': True}
RESULT: FAIL
```
### DESKTOP_HIGH

```text
DESKTOP_HIGH legacy {"views": [{"calls": 425, "triangles": 1598108, "geometries": 171, "textures": 75, "heap": 102400484}, {"calls": 199, "triangles": 1302162, "geometries": 171, "textures": 75, "heap": 102453436}, {"calls": 137, "triangles": 1198330, "geometries": 171, "textures": 75, "heap": 102471472}], "profile": "DESKTOP", "quality": "HIGH", "npcs": 16, "firstFrame": {"primed": false, "ordered": null, "done": true}, "bake": null, "chunks": null, "bodies": 656, "errors": 1}
DESKTOP_HIGH world {"views": [{"calls": 36, "triangles": 28752, "geometries": 31, "textures": 22, "heap": 29563552}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 22, "heap": 31030196}, {"calls": 15, "triangles": 24692, "geometries": 31, "textures": 22, "heap": 31159416}], "profile": "DESKTOP", "quality": "HIGH", "npcs": 0, "firstFrame": {"primed": true, "ready": true, "ordered": true, "done": true}, "bake": 637.8999999999069, "chunks": 33, "bodies": 35, "errors": 0}
DESKTOP_HIGH route {"teleports": [1.22, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2199999999999998, 1.2200000000000006, 1.2199999999999998, 1.2199999999999989, 1.2199999999999989], "foot": 10, "drive": 7, "origin": true, "falls": 0, "snag": 5.62198849078932e-05, "hits": 2400, "rays": 2400, "wheelMin": 0.46999679207801837, "coast": -2.4226397275924683}
DESKTOP_HIGH stream {"p95": 1.1999999999534339, "max": 88.80000000004657, "peak": 41, "triangles": 20992, "before": {"bodies": 37, "geometries": 31, "textures": 22, "heap": 21069943}, "after": {"bodies": 37, "geometries": 31, "textures": 22, "heap": 21101715}, "samples": [24370295, 24399271, 24399391, 24399715, 24401183, 24401183, 24401363, 24401431, 24401883, 24401887], "delta": 31772, "increasing": false, "exact": true}
DESKTOP_HIGH physics {"hill": false, "matched": true, "pairs": [{"base": {"ms": 830.1000000000931, "bodies": 47, "contacts": 4}, "test": {"ms": 385, "bodies": 47, "contacts": 4}, "ratio": 0.4637995422237764}, {"base": {"ms": 914.5, "bodies": 47, "contacts": 4}, "test": {"ms": 340.3000000002794, "bodies": 47, "contacts": 4}, "ratio": 0.3721159103338211}, {"base": {"ms": 708.6999999997206, "bodies": 47, "contacts": 4}, "test": {"ms": 440.70000000018626, "bodies": 47, "contacts": 4}, "ratio": 0.6218428107808099}, {"base": {"ms": 430.09999999962747, "bodies": 47, "contacts": 4}, "test": {"ms": 341, "bodies": 47, "contacts": 4}, "ratio": 0.7928388746809936}, {"base": {"ms": 513.2000000001863, "bodies": 47, "contacts": 4}, "test": {"ms": 308.79999999981374, "bodies": 47, "contacts": 4}, "ratio": 0.6017147310984055}], "npcs": 16, "cars": 1, "median": 0.6017147310984055}
DESKTOP_HIGH physics {"hill": true, "matched": true, "pairs": [{"base": {"ms": 56449.10000000009, "bodies": 48, "contacts": 4}, "test": {"ms": 565.5, "bodies": 48, "contacts": 4}, "ratio": 0.010017874509956741}, {"base": {"ms": 37010.60000000009, "bodies": 48, "contacts": 4}, "test": {"ms": 462.70000000018626, "bodies": 48, "contacts": 4}, "ratio": 0.012501823801834747}, {"base": {"ms": 37352.799999999814, "bodies": 48, "contacts": 4}, "test": {"ms": 759.5, "bodies": 48, "contacts": 4}, "ratio": 0.02033314771583399}, {"base": {"ms": 36874.39999999991, "bodies": 48, "contacts": 4}, "test": {"ms": 504.70000000018626, "bodies": 48, "contacts": 4}, "ratio": 0.013687002364789326}, {"base": {"ms": 38851.799999999814, "bodies": 48, "contacts": 4}, "test": {"ms": 403.59999999962747, "bodies": 48, "contacts": 4}, "ratio": 0.010388193082421648}], "npcs": 16, "cars": 1, "median": 0.012501823801834747}
DESKTOP_HIGH {'physics': True, 'stream': False, 'chunks': True, 'bake': True, 'views': True}
RESULT: FAIL
```
### offline

```text
Offline PASS
RESULT: PASS
```

## S1 comparison on GitHub Actions

Compare [#409](https://github.com/martinhsu2010-blip/Martin-Hsu/actions/runs/49562886112) to [#414 at 5bd5c6c](https://github.com/martinhsu2010-blip/Martin-Hsu/actions/runs/49591187663). All eight jobs passed. Timing and heap are independent observations.

|Metric|#409|#414|
|---|---|---|
|Corridor lookup / collider m, limits 0.10 / 0.15|0.05369147 / 0.05061150|0.05369147 / 0.05061150|
|PHONE_LOW bake ms ≤1000 / median µs ≤0.5|264.600 / 0.016000|590.000 / 0.019600|
|PHONE_LOW stream p95 / max ms ≤4 / 8|0.5000 / 2.4000|0.6000 / 1.9000|
|PHONE_LOW chunks / triangles ≤34 / 17500|30 / 15360|30 / 15360|
|PHONE_LOW seams / missed rays / falls / jump m|[4, 0, 0, 2.814779520576849e-10]|[4, 0, 0, 2.814779520576849e-10]|
|PHONE_LOW C4 exact / heap Δ bytes / increasing|[True, 8428, False]|[True, -10464, False]|
|PHONE_LOW city S1/legacy calls tris geo tex heap|1/371 12/716756 14/161 3/35 17925917/52902460|1/371 12/716756 14/161 3/35 16270742/52923555|
|PHONE_LOW bridge S1/legacy calls tris geo tex heap|1/250 12/554058 14/161 3/35 18643065/52950600|1/250 12/554058 14/161 3/35 16881842/52972443|
|PHONE_LOW spiral S1/legacy calls tris geo tex heap|1/103 12/423654 14/161 3/35 18616497/52979204|1/103 12/423654 14/161 3/35 16869802/53001047|
|PHONE_LOW city matched median step ratio ≤1.25|0.734989648033082|0.8367346938774869|
|PHONE_LOW hill matched median step ratio ≤1.25|0.009674871075685905|0.009026031707794027|
|PHONE_LOW city original median step ratio ≤1.25|0.9486404833837827|0.9954751131223467|
|PHONE_LOW hill original median step ratio ≤1.25|0.009473860796933412|0.008966507900504779|
|Corridor lookup / collider m, limits 0.10 / 0.15|0.05369147 / 0.05061150|0.05369147 / 0.05061150|
|PHONE_MED bake ms ≤1000 / median µs ≤0.5|272.900 / 0.016500|414.000 / 0.011200|
|PHONE_MED stream p95 / max ms ≤4 / 8|0.5000 / 2.1000|0.4000 / 1.7000|
|PHONE_MED chunks / triangles ≤34 / 17500|30 / 15360|30 / 15360|
|PHONE_MED seams / missed rays / falls / jump m|[4, 0, 0, 2.814779520576849e-10]|[4, 0, 0, 2.814779520576849e-10]|
|PHONE_MED C4 exact / heap Δ bytes / increasing|[True, 2164, False]|[True, -9624, False]|
|PHONE_MED city S1/legacy calls tris geo tex heap|19/461 11404/742772 17/183 19/48 18329708/56111314|19/461 11404/742772 17/183 19/48 16575461/56128833|
|PHONE_MED bridge S1/legacy calls tris geo tex heap|19/270 11404/556458 17/183 19/48 18951772/56193542|19/270 11404/556458 17/183 19/48 17197509/56211313|
|PHONE_MED spiral S1/legacy calls tris geo tex heap|19/123 11404/426054 17/183 19/48 18946376/56226610|19/123 11404/426054 17/183 19/48 17178641/56244341|
|PHONE_MED city matched median step ratio ≤1.25|0.7455230914231298|0.8054145516074482|
|PHONE_MED hill matched median step ratio ≤1.25|0.00989028085434248|0.009865719448095221|
|PHONE_MED city original median step ratio ≤1.25|0.9947506561676742|0.9547038327525073|
|PHONE_MED hill original median step ratio ≤1.25|0.009731885796544206|0.009933399899121937|
|Corridor lookup / collider m, limits 0.10 / 0.15|0.05369147 / 0.05061150|0.05369147 / 0.05061150|
|TABLET_MED bake ms ≤1000 / median µs ≤0.5|276.300 / 0.014300|397.700 / 0.013500|
|TABLET_MED stream p95 / max ms ≤4 / 8|0.5000 / 2.3000|0.3000 / 1.0000|
|TABLET_MED chunks / triangles ≤34 / 17500|30 / 15360|30 / 15360|
|TABLET_MED seams / missed rays / falls / jump m|[4, 0, 0, 2.814779520576849e-10]|[4, 0, 0, 2.814779520576849e-10]|
|TABLET_MED C4 exact / heap Δ bytes / increasing|[True, 17168, False]|[True, -10464, False]|
|TABLET_MED city S1/legacy calls tris geo tex heap|19/465 11404/744476 17/187 19/48 18336341/57012027|19/465 11404/744476 17/187 19/48 16492014/57016930|
|TABLET_MED bridge S1/legacy calls tris geo tex heap|19/274 11404/558162 17/187 19/48 18958445/57096819|19/274 11404/558162 17/187 19/48 17201662/57101226|
|TABLET_MED spiral S1/legacy calls tris geo tex heap|19/127 11404/427758 17/187 19/48 18952861/57137351|19/127 11404/427758 17/187 19/48 17196274/57137518|
|TABLET_MED city matched median step ratio ≤1.25|0.6711568938192494|0.6722548197820213|
|TABLET_MED hill matched median step ratio ≤1.25|0.009624500630954784|0.009724953796585806|
|TABLET_MED city original median step ratio ≤1.25|0.9692482915719488|0.9228187919466693|
|TABLET_MED hill original median step ratio ≤1.25|0.00965517241379006|0.009937563018692318|
|Corridor lookup / collider m, limits 0.10 / 0.15|0.05369147 / 0.05061150|0.05369147 / 0.05061150|
|DESKTOP_HIGH bake ms ≤1000 / median µs ≤0.5|268.200 / 0.014200|275.300 / 0.012400|
|DESKTOP_HIGH stream p95 / max ms ≤4 / 8|0.5000 / 2.0000|0.3000 / 1.0000|
|DESKTOP_HIGH chunks / triangles ≤45 / 23000|41 / 20992|41 / 20992|
|DESKTOP_HIGH seams / missed rays / falls / jump m|[4, 0, 0, 2.814779520576849e-10]|[4, 0, 0, 2.814779520576849e-10]|
|DESKTOP_HIGH C4 exact / heap Δ bytes / increasing|[True, 14576, False]|[True, 43700, False]|
|DESKTOP_HIGH city S1/legacy calls tris geo tex heap|25/1281 22795/2769683 17/231 24/55 18275640/70717236|25/1281 22795/2769683 17/231 24/55 16525557/70683883|
|DESKTOP_HIGH bridge S1/legacy calls tris geo tex heap|25/741 22795/2236927 17/231 24/55 19156380/69002008|25/741 22795/2236927 17/231 24/55 18068789/69020803|
|DESKTOP_HIGH spiral S1/legacy calls tris geo tex heap|25/311 22795/1927135 17/231 24/55 19256276/69035048|25/311 22795/1927135 17/231 24/55 17506565/69052455|
|DESKTOP_HIGH city matched median step ratio ≤1.25|0.6113074204945682|0.5913705583757732|
|DESKTOP_HIGH hill matched median step ratio ≤1.25|0.009109161391724348|0.008992321163949886|
|DESKTOP_HIGH city original median step ratio ≤1.25|0.9590382902940588|1.0158102766800026|
|DESKTOP_HIGH hill original median step ratio ≤1.25|0.009230504620030545|0.008887428145981835|


All deterministic metrics match including the first four view counters for each of the twelve preset/pose combinations. The two runs have different timings and heap readings.

## S1 local comparison

|Preset|Original bake ms|Original stream p95 / max ms|Updated bake ms|Updated stream p95 / max ms|Same drive, peak, triangles and view counts|
|---|---:|---|---:|---|---|
|PHONE_LOW|196.0|0.5 / 9.6|302.0|0.7 / 28.7|True|
|PHONE_MED|898.5|1.2 / 50.7|475.3|0.4 / 32.7|True|
|TABLET_MED|709.9|0.8 / 35.2|365.5|0.4 / 33.2|True|
|DESKTOP_HIGH|474.5|0.6 / 36.2|556.6|0.5 / 34.4|True|

`node tools/world2/accuracy.mjs > /tmp/accuracy.json`, `python3 tools/world2/run.py "$profile"`, `python3 tools/world2/report.py "$profile"`. On the original HTML both injector versions produce identical bytes for 8/8 cases (four presets × two modes). Both accuracy JSON files match exactly over 678,135 samples. Maximum lookup error 0.05369147 m and collider error 0.05061150 m. S0 over/coast/inland counts 739/362/377 and 2300/745/1555.

### PHONE_LOW


| Rule | Measured | Result |
|---|---|---|
| S0 legacy gates (11 + 2), cap 15 | 13 | PASS |
| Corridor lookup / collider m, limits 0.10 / 0.15 | 0.05369147 / 0.05061150 | PASS |
| PHONE_LOW bake ms ≤1000 / median µs ≤0.5 | 302.000 / 0.077700 | PASS |
| PHONE_LOW stream p95 / max ms ≤4 / 8 | 0.7000 / 28.7000 | FAIL |
| PHONE_LOW chunks / triangles ≤34 / 17500 | 30 / 15360 | PASS |
| PHONE_LOW seams / missed rays / falls / jump m | [4, 0, 0, 2.814779520576849e-10] | PASS |
| PHONE_LOW C4 exact / heap Δ bytes / increasing | [True, 39684, False] | PASS |
| PHONE_LOW city S1/legacy calls tris geo tex heap | 1/370 12/792270 14/160 3/38 15857338/80494696 | PASS |
| PHONE_LOW bridge S1/legacy calls tris geo tex heap | 1/249 12/629572 14/160 3/38 16964934/67834781 | PASS |
| PHONE_LOW spiral S1/legacy calls tris geo tex heap | 1/102 12/499168 14/160 3/38 16924082/67858573 | PASS |
| PHONE_LOW city matched median step ratio ≤1.25 | 0.6222222222213224 | PASS |
| PHONE_LOW hill matched median step ratio ≤1.25 | 0.007401678332509863 | PASS |
| PHONE_LOW city original median step ratio ≤1.25 | 0.898000000002794 | PASS |
| PHONE_LOW hill original median step ratio ≤1.25 | 0.00638304872832056 | PASS |

### PHONE_MED


| Rule | Measured | Result |
|---|---|---|
| S0 legacy gates (11 + 2), cap 15 | 13 | PASS |
| Corridor lookup / collider m, limits 0.10 / 0.15 | 0.05369147 / 0.05061150 | PASS |
| PHONE_MED bake ms ≤1000 / median µs ≤0.5 | 475.300 / 0.015400 | PASS |
| PHONE_MED stream p95 / max ms ≤4 / 8 | 0.4000 / 32.7000 | FAIL |
| PHONE_MED chunks / triangles ≤34 / 17500 | 30 / 15360 | PASS |
| PHONE_MED seams / missed rays / falls / jump m | [4, 0, 0, 2.814779520576849e-10] | PASS |
| PHONE_MED C4 exact / heap Δ bytes / increasing | [True, 13392, False] | PASS |
| PHONE_MED city S1/legacy calls tris geo tex heap | 19/461 11404/742772 17/183 19/48 16627821/57330445 | PASS |
| PHONE_MED bridge S1/legacy calls tris geo tex heap | 19/270 11404/556458 17/183 19/48 17249893/56255517 | PASS |
| PHONE_MED spiral S1/legacy calls tris geo tex heap | 19/123 11404/426054 17/183 19/48 17205649/56294261 | PASS |
| PHONE_MED city matched median step ratio ≤1.25 | 0.871083718543074 | PASS |
| PHONE_MED hill matched median step ratio ≤1.25 | 0.009620165774240083 | PASS |
| PHONE_MED city original median step ratio ≤1.25 | 0.9288499025359931 | PASS |
| PHONE_MED hill original median step ratio ≤1.25 | 0.010675809334577438 | PASS |

### TABLET_MED


| Rule | Measured | Result |
|---|---|---|
| S0 legacy gates (11 + 2), cap 15 | 13 | PASS |
| Corridor lookup / collider m, limits 0.10 / 0.15 | 0.05369147 / 0.05061150 | PASS |
| TABLET_MED bake ms ≤1000 / median µs ≤0.5 | 365.500 / 0.022400 | PASS |
| TABLET_MED stream p95 / max ms ≤4 / 8 | 0.4000 / 33.2000 | FAIL |
| TABLET_MED chunks / triangles ≤34 / 17500 | 30 / 15360 | PASS |
| TABLET_MED seams / missed rays / falls / jump m | [4, 0, 0, 2.814779520576849e-10] | PASS |
| TABLET_MED C4 exact / heap Δ bytes / increasing | [True, 32784, False] | PASS |
| TABLET_MED city S1/legacy calls tris geo tex heap | 19/465 11404/744476 17/187 19/48 16662798/57069122 | PASS |
| TABLET_MED bridge S1/legacy calls tris geo tex heap | 19/274 11404/558162 17/187 19/48 17284838/57153166 | PASS |
| TABLET_MED spiral S1/legacy calls tris geo tex heap | 19/127 11404/427758 17/187 19/48 17279454/57194274 | PASS |
| TABLET_MED city matched median step ratio ≤1.25 | 0.569593147751606 | PASS |
| TABLET_MED hill matched median step ratio ≤1.25 | 0.009257476575528334 | PASS |
| TABLET_MED city original median step ratio ≤1.25 | 0.7459646425806631 | PASS |
| TABLET_MED hill original median step ratio ≤1.25 | 0.010467635340776254 | PASS |

### DESKTOP_HIGH


| Rule | Measured | Result |
|---|---|---|
| S0 legacy gates (11 + 2), cap 15 | 13 | PASS |
| Corridor lookup / collider m, limits 0.10 / 0.15 | 0.05369147 / 0.05061150 | PASS |
| DESKTOP_HIGH bake ms ≤1000 / median µs ≤0.5 | 556.600 / 0.017000 | PASS |
| DESKTOP_HIGH stream p95 / max ms ≤4 / 8 | 0.5000 / 34.4000 | FAIL |
| DESKTOP_HIGH chunks / triangles ≤45 / 23000 | 41 / 20992 | PASS |
| DESKTOP_HIGH seams / missed rays / falls / jump m | [4, 0, 0, 2.814779520576849e-10] | PASS |
| DESKTOP_HIGH C4 exact / heap Δ bytes / increasing | [True, 43736, False] | PASS |
| DESKTOP_HIGH city S1/legacy calls tris geo tex heap | 25/1281 22795/2769683 17/231 24/55 16586825/70734651 | PASS |
| DESKTOP_HIGH bridge S1/legacy calls tris geo tex heap | 25/741 22795/2236927 17/231 24/55 18132573/69068655 | PASS |
| DESKTOP_HIGH spiral S1/legacy calls tris geo tex heap | 25/311 22795/1927135 17/231 24/55 17580621/69102371 | PASS |
| DESKTOP_HIGH city matched median step ratio ≤1.25 | 0.6962025316455697 | PASS |
| DESKTOP_HIGH hill matched median step ratio ≤1.25 | 0.009598233817289881 | PASS |
| DESKTOP_HIGH city original median step ratio ≤1.25 | 1.0154320987654026 | PASS |
| DESKTOP_HIGH hill original median step ratio ≤1.25 | 0.007571747555668309 | PASS |

## Separate E2 diff

The C6 insertion changes offset 184 in the 1,800-character teleportTo audit slice. Martin authorized forwarding AUDIT_HTML through the shared helper. No assertion changed. The other change registers T032. The frozen sections test has no strip list and remains unchanged.

```diff
diff --git a/tools/test/we03_e2_destination_readiness_check.mjs b/tools/test/we03_e2_destination_readiness_check.mjs
index 4f10a47..4ecd7b2 100644
--- a/tools/test/we03_e2_destination_readiness_check.mjs
+++ b/tools/test/we03_e2_destination_readiness_check.mjs
@@ -15 +15 @@ const BASE_HTML = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], {
-const AUDIT_HTML = execFileSync('git', ['show', AUDIT_SHA + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
+const AUDIT_HTML = fwdA2ab(execFileSync('git', ['show', AUDIT_SHA + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
@@ -135 +135 @@ function checkStaticAndFrozen(h = html, e2src = E2) {
-    const S = (t) => strip(strip(strip(strip(strip(strip(t, 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2') /* T-022 (D-274) */, 'WE03E2-DESTINATION-READINESS'), 'WE03E1-PREDICTIVE-SCHEDULER'), 'WE03D-COLLISION-LIFECYCLE'), 'WE03C3-VISUAL-LIFECYCLE');
+    const S = (t) => strip(strip(strip(strip(strip(strip(strip(t, 'T032-WORLD2-INSTALL'), 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2') /* T-022 (D-274) */, 'WE03E2-DESTINATION-READINESS'), 'WE03E1-PREDICTIVE-SCHEDULER'), 'WE03D-COLLISION-LIFECYCLE'), 'WE03C3-VISUAL-LIFECYCLE');
```

## Shared forward mapping

```diff
diff --git a/tools/test/t020a2ab_lock.mjs b/tools/test/t020a2ab_lock.mjs
index b219507..b61d3a8 100644
--- a/tools/test/t020a2ab_lock.mjs
+++ b/tools/test/t020a2ab_lock.mjs
@@ -0,0 +1 @@
+import { fwdHw2 } from './hw2_lock.mjs';
@@ -32 +33 @@ export function fwdA2ab(s) {
-    return s;
+    return fwdHw2(s);
```

## Separate S1 injector diff

Martin authorized unique text locations only. No measurements, assertions or thresholds changed.

```diff
diff --git a/tools/world2/run.py b/tools/world2/run.py
index 1da230d..a1a049d 100644
--- a/tools/world2/run.py
+++ b/tools/world2/run.py
@@ -10,0 +11,3 @@ def inject(profile,s1):
+    def line(suffix):
+        index, = (i for i, text in enumerate(source) if text.endswith(suffix))
+        return index
@@ -12,2 +15,2 @@ def inject(profile,s1):
-    source[1636]=f"const PROFILE='{device}';"
-    source[1638]=f"let initialQuality='{level}';"
+    source[line("const PROFILE = (DEVICE === 'DESKTOP' && isIntegratedGPU) ? 'IGPU' : DEVICE;")]=f"const PROFILE='{device}';"
+    source[line('let initialQuality = QUALITY_CONFIG.devices[PROFILE].defaultLevel;')]=f"let initialQuality='{level}';"
@@ -15,4 +18,5 @@ def inject(profile,s1):
-        source[2030]=''
-        source[7597]=''
-        source[12430:12444]=['']*14
-    source[12444]="""
+        source[line('physicsWorld.addBody(groundBody);')]=''
+        source[line('spawnNPCPedestrians();')]=''
+        first,last=line('buildRealisticWorld();'),line('spawnVehicles();')
+        source[first:last+1]=['']*(last-first+1)
+    source[line('initTreeColliders();')]="""
```
