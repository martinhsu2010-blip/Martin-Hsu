# T-032 H-W2 verification

Base `496583bd55cfe38129514f5b771630eb0aba894d` (D-303). Local Chromium headless on a shared two-CPU host. The four device names denote emulated presets. No physical phone FPS, tablet review or independent reviewer sign-off.

## Scope and locks

14 gates (G1–G14, including G10 verification), 24 feature IDs (A1 A2 B1 B2 B3b B4 C1 C2 C3 C4 C5 C6 C8 C9 C10 D1 D2 D3 D4 D5 D6 E1 E2 F1). B2 is in the module, C10 follows G9, D5 uses the D1–D3 branches. C7 was dropped by §9. The constructor, summon, garage and exit are C3. G11 is confined to the two existing installation blocks. A1/A2, spawn, camera, place and diagnostics setup use the authorized T032 block or their mapped anchors.

`index.html` +137 / −31, net +106. 44 manifest pairs. Reproduce with `python3 tools/world2/hw2_manifest.py HEAD > /tmp/rebuilt.json && cmp /tmp/rebuilt.json tools/world2/hw2_hunks.json`. The generator prints original line numbers and IDs on stderr. Run `node tools/test/hw2_lock_check.mjs` for the pin, frozen block and stray-edit checks, negative controls and ten historical locks.

The default spawn is (96, 24), the car is at (101, 28) and START is the only map destination. Unknown travel buttons and the legacy exploration panel are hidden. The placeholder is a 104 × 104 cell flat-shaded mesh. No changes to sw.js or CI. Release needs a CACHE bump and test wiring by the maintainer.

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
- FAIL `node tools/test/t020c1_ring_check.mjs`
- PASS `node tools/test/midtown_west_travel_check.mjs`
- FAIL `node tools/test/midtown_art_quality_check.mjs`
- PASS `node tools/test/t020c1_ring_check.mjs --base 6db872734d97c6122cff97c11fdb3650e32d32fd`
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

The T022 and T023 checks use a temporary git commit with just the respective install block stripped from the current HTML, as in their workflows. Run `python3 tools/test/t022_site_a_v2_check.py --base "$T022_BASE" --artifacts /tmp/hw/t022` and the equivalent `t023_city_check.py` with T023_BASE. Browser checks use `python3 tools/test/we03_c3_browser_check.py` and `python3 tools/test/we03_c4_browser_check.py`. Run `python3 tools/test/t025_kit_check.py --preset "$preset" --base 496583b --artifacts "/tmp/hw/t025-$preset"` for PL/TM/DH and `python3 tools/test/t031_light_check.py --preset "$preset" --base 496583b` for all four presets.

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
```
### TABLET_MED
Pending.
### DESKTOP_HIGH
Pending.
### offline
Pending.

## S1 comparison

`node tools/world2/accuracy.mjs > /tmp/accuracy.json`, `python3 tools/world2/run.py "$profile"`, `python3 tools/world2/report.py "$profile"`. On the original HTML both injector versions produce identical bytes for 8/8 cases (four presets × two modes). Both accuracy JSON files match exactly over 678,135 samples. Maximum lookup error 0.05369147 m and collider error 0.05061150 m. S0 over/coast/inland counts 739/362/377 and 2300/745/1555.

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
