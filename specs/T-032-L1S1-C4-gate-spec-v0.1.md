# T-032 L1 S1 C4 leak gate spec v0.1 — replace the flaky "strictly increasing" rule

Status: proposed (needs Martin's approval: it changes an existing test gate). Author: Claude (reviewer). Base commit: `17b3e3b` (main).
Implementer: Claude (D-318 size: about 10 lines in two test files, no game code). Risk: low (test harness only; no `index.html`, `js/`, `sw.js`). Volume: small. Routing: a gate change is the reviewer's to propose and Martin's to approve (COLLAB §1, "do not weaken existing tests"; precedent D-304/D-305); the edit itself is test-harness work under D-318.

## 1. Problem (measured)
`.github/workflows/t032-l1s1.yml` jobs `terrain (<profile>)` fail on `tools/world2/report.py:25`
`<PROFILE> C4 exact / heap Δ bytes / increasing | [True, -11136, True] | FAIL`.
`leak()` in `tools/world2/check.js:67-83` takes 10 heap samples and fails when all 9 differences are positive. Per-cycle differences on main are a few KB of noise with occasional dips (`[5028, 6384, -21612, 6360, 0, 36, 68, ...]`), so 9 positives in a row happen by chance on CI runners. It failed on L2a-2b (`c4a9110`, PHONE_MED), L2a-C (`bc683f7`, PHONE_MED, DESKTOP_HIGH) and L2a-3b (`fd71626`/`755a7db`, PHONE_LOW, PHONE_MED), each passing on re-run; those PRs did not change `check.js`, `terrain.js` or `chunks.js`. The repo already retired this rule for the H-W2, clipmap and expand checks (D-304, D-305); L1 S1 still uses it.

Second defect found while measuring: each sample is taken after **one** `gc()`, while `before` and `after` are taken after two. On Trimesh one `gc()` leaves about 2.4 MB of floating garbage that the next `gc()` frees, so the samples are offset from `before`/`after` and their differences are noisier than the real heap.

## 2. Proposed gate (same rule as D-305, already used by `clipmap_check.py` and `expand_check.py`)
Unchanged: `exact` (bodies, geometries, textures equal before/after) and total `delta <= 2 MiB`.
Changed:
1. 60 measured cycles (was 10), after the existing warm-up cycle; each sample = `gc(); gc(); usedJSHeapSize`.
2. `growth = samples[59] - samples[29] - max single step in cycles 30-59`; fail if `growth > 64 KiB`.
3. `delta = samples[59] - before` (the old `after` sample is the same measurement).
4. The `increasing` field and test are removed.

Detection floor: a steady leak of about 2.3 KB per cycle (64 KiB / 29 steps) or more fails rule 2; anything over 35 KB per cycle also fails the 2 MiB total. The "minus largest step" term ignores one one-off allocation (D-305: a 0.9 MB one-off step on DESKTOP_HIGH), not a steady leak.

Rejected alternatives: least-squares slope over the existing 10 samples (main reached 145 KB per 10 cycles on PHONE_LOW Heightfield, while an 8 KB/cycle leak gave 95 KB: no threshold separates them); strict increase over more cycles plus a minimum total (still a sign test on noise, and blind to leaks with any one dip).

## 3. Exact change (for the implementing commit)
`tools/world2/check.js`, in `leak()`:
```js
const before=counts(w),samples=[];
for(let i=0;i<60;i++) {cycle();gc();samples.push(heap())}
const after=counts(w);
let largest=0;
for(let i=30;i<60;i++) largest=Math.max(largest,samples[i]-samples[i-1]);
return {before,after,samples,delta:samples[59]-before.heap,largest,
  growth:samples[59]-samples[29]-largest,
  exact:['bodies','geometries','textures'].every(k=>before[k]===after[k])};
```
`tools/world2/report.py:25`:
```python
check(profile+' C4 exact / heap Δ bytes / growth 30-60 − max step',[l['exact'],l['delta'],l['growth']],
      l['exact'] and l['delta']<=2097152 and l['growth']<=65536)
```
Cost: one cycle is 20 `prime` calls; 60 cycles take a few seconds per variant (local whole-page run with route x3, drive and leak for both variants: about 6 s per profile).

## 4. Evidence (local, main `17b3e3b`, Playwright 1.55.0, Chrome headless SwiftShader, same page injection as `run.py`, `route` x3 and `drive` before `leak` as in CI)
Probe: `tools/world2/c4_evidence/leak_probe.py RUNS LEAK_BYTES PROFILES...` (serves a patched `check.js`; the injected leak pushes `new Array(LEAK_BYTES/8).fill(i+.5)` into a global array once per cycle), `evaluate.py DIR` prints the table.

| Case | Runs (profiles x runs x variants) | Old gate (10 samples, strict increase) | New gate | New-gate `growth` range |
|---|---|---|---|---|
| main, no leak | 4 x 5 x 2 = 40 | 40 PASS (CI flakes not reproduced locally) | **40 PASS** | -113,296 to 11,348 B (limit 65,536) |
| injected 50 KB/cycle | 4 x 2 x 2 = 16 | 16 FAIL | **16 FAIL** | 1,474,656 to 1,496,948 B |
| injected 8 KB/cycle | 4 x 2 x 2 = 16 | **7 PASS (missed)**, 9 FAIL | **16 FAIL** | 216,720 to 248,124 B |

So the new gate is both less flaky (margin about 6x on main: worst 11 KB on DESKTOP_HIGH Trimesh against 64 KiB) and more sensitive (catches the 8 KB/cycle leak the old rule missed in 7 of 16 runs, because a single negative step breaks a strict-increase test). Full per-run table: section 7.

## 5. Acceptance
1. `t032-l1s1.yml` all 4 `terrain` jobs green on the implementing PR, and on 3 re-runs of the same head (12 job runs, 0 C4 failures).
2. Locally, the probe with `LEAK_BYTES=51200` and `8192` fails the new gate on all 4 profiles, both variants.
3. No other line of `report.py` or `check.js` changes; `exact` and the 2 MiB limit unchanged.
4. DECISIONS entry records Martin's approval and supersedes the L1 S1 use of the strict rule.

## 6. Open for Martin
Approve the change (Claude then opens one PR on its branch with the two edits, re-runs CI 3 times, and records D-xxx in the next docs PR), or keep the current rule and re-run on failure.

## 7. Per-run data
| leak B/cycle | profile | run | variant | total Δ | old: inc10 | old gate | D-305 growth 30-60 −max step | LS slope×30 (30-60) | LS slope×10 (first 10) | new gate |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | PHONE_LOW | 0 | Trimesh | 65408 | False | PASS | 232 | 1830 | 14811 | PASS |
| 0 | PHONE_LOW | 0 | Heightfield | -65272 | False | PASS | 0 | 233 | 17208 | PASS |
| 0 | PHONE_LOW | 1 | Trimesh | 39880 | False | PASS | 1796 | 3450 | 17683 | PASS |
| 0 | PHONE_LOW | 1 | Heightfield | -50176 | False | PASS | 0 | 1543 | 10395 | PASS |
| 0 | PHONE_LOW | 2 | Trimesh | 37368 | False | PASS | 280 | 4463 | 3800 | PASS |
| 0 | PHONE_LOW | 2 | Heightfield | 55056 | False | PASS | -10940 | 1122 | 144696 | PASS |
| 0 | PHONE_LOW | 3 | Trimesh | 36700 | False | PASS | 936 | 1543 | 8192 | PASS |
| 0 | PHONE_LOW | 3 | Heightfield | 44520 | False | PASS | 0 | 233 | 20107 | PASS |
| 0 | PHONE_LOW | 4 | Trimesh | 33824 | False | PASS | 2336 | 3176 | 8752 | PASS |
| 0 | PHONE_LOW | 4 | Heightfield | 55560 | False | PASS | -136 | 2393 | 17429 | PASS |
| 0 | PHONE_MED | 0 | Trimesh | 44356 | False | PASS | 392 | 1628 | 17021 | PASS |
| 0 | PHONE_MED | 0 | Heightfield | -65220 | False | PASS | -21188 | -1396 | 22466 | PASS |
| 0 | PHONE_MED | 1 | Trimesh | 61616 | False | PASS | 1844 | 2734 | 14903 | PASS |
| 0 | PHONE_MED | 1 | Heightfield | -74312 | False | PASS | 0 | 233 | 14518 | PASS |
| 0 | PHONE_MED | 2 | Trimesh | 62464 | False | PASS | 1396 | 3215 | 16420 | PASS |
| 0 | PHONE_MED | 2 | Heightfield | -63256 | False | PASS | 80 | -563 | 18462 | PASS |
| 0 | PHONE_MED | 3 | Trimesh | 34784 | False | PASS | -44 | 1338 | 12139 | PASS |
| 0 | PHONE_MED | 3 | Heightfield | -53052 | False | PASS | -10940 | 1224 | 16301 | PASS |
| 0 | PHONE_MED | 4 | Trimesh | 51204 | False | PASS | 40 | 1460 | 6047 | PASS |
| 0 | PHONE_MED | 4 | Heightfield | -66096 | False | PASS | 0 | 233 | 21752 | PASS |
| 0 | TABLET_MED | 0 | Trimesh | 40100 | False | PASS | 1796 | 3444 | 16804 | PASS |
| 0 | TABLET_MED | 0 | Heightfield | 43292 | False | PASS | -113296 | 233 | 9357 | PASS |
| 0 | TABLET_MED | 1 | Trimesh | 39736 | False | PASS | 1796 | 3419 | 15294 | PASS |
| 0 | TABLET_MED | 1 | Heightfield | 44676 | False | PASS | 0 | 233 | 11917 | PASS |
| 0 | TABLET_MED | 2 | Trimesh | 33808 | False | PASS | 3540 | 4228 | 15972 | PASS |
| 0 | TABLET_MED | 2 | Heightfield | -57448 | False | PASS | -24240 | 23 | 19006 | PASS |
| 0 | TABLET_MED | 3 | Trimesh | 68276 | False | PASS | 3212 | 6378 | 15964 | PASS |
| 0 | TABLET_MED | 3 | Heightfield | -65556 | False | PASS | 0 | 233 | 13301 | PASS |
| 0 | TABLET_MED | 4 | Trimesh | 39060 | False | PASS | 1800 | 3380 | 16144 | PASS |
| 0 | TABLET_MED | 4 | Heightfield | 55556 | False | PASS | -10896 | -3167 | 18514 | PASS |
| 0 | DESKTOP_HIGH | 0 | Trimesh | 76144 | False | PASS | 11348 | 15784 | 33946 | PASS |
| 0 | DESKTOP_HIGH | 0 | Heightfield | 27760 | False | PASS | 0 | 233 | 46033 | PASS |
| 0 | DESKTOP_HIGH | 1 | Trimesh | 55900 | False | PASS | 9404 | 14062 | 40568 | PASS |
| 0 | DESKTOP_HIGH | 1 | Heightfield | 30860 | False | PASS | -10840 | 2054 | 13019 | PASS |
| 0 | DESKTOP_HIGH | 2 | Trimesh | 46696 | False | PASS | 9920 | 14131 | 34313 | PASS |
| 0 | DESKTOP_HIGH | 2 | Heightfield | 42636 | False | PASS | 648 | -2123 | 40258 | PASS |
| 0 | DESKTOP_HIGH | 3 | Trimesh | 54576 | False | PASS | 10376 | 16175 | 34218 | PASS |
| 0 | DESKTOP_HIGH | 3 | Heightfield | 28436 | False | PASS | -10996 | -1375 | 51555 | PASS |
| 0 | DESKTOP_HIGH | 4 | Trimesh | 66560 | False | PASS | 10136 | 15580 | 34483 | PASS |
| 0 | DESKTOP_HIGH | 4 | Heightfield | 52560 | False | PASS | -136 | 3046 | 40768 | PASS |
| 51200 | PHONE_LOW | 0 | Trimesh | 3106920 | True | FAIL | 1487340 | 1540250 | 520264 | FAIL |
| 51200 | PHONE_LOW | 0 | Heightfield | 3117436 | True | FAIL | 1485652 | 1537183 | 535060 | FAIL |
| 51200 | PHONE_LOW | 1 | Trimesh | 3117056 | True | FAIL | 1486700 | 1538377 | 529807 | FAIL |
| 51200 | PHONE_LOW | 1 | Heightfield | 2994804 | True | FAIL | 1485652 | 1537183 | 526437 | FAIL |
| 51200 | PHONE_MED | 0 | Trimesh | 3113636 | True | FAIL | 1487448 | 1540331 | 527633 | FAIL |
| 51200 | PHONE_MED | 0 | Heightfield | 3117172 | True | FAIL | 1485652 | 1537183 | 520564 | FAIL |
| 51200 | PHONE_MED | 1 | Trimesh | 3113308 | True | FAIL | 1487256 | 1540210 | 529675 | FAIL |
| 51200 | PHONE_MED | 1 | Heightfield | 3023768 | True | FAIL | 1474812 | 1535966 | 533876 | FAIL |
| 51200 | TABLET_MED | 0 | Trimesh | 3147584 | True | FAIL | 1487280 | 1539893 | 543163 | FAIL |
| 51200 | TABLET_MED | 0 | Heightfield | 2994896 | True | FAIL | 1485652 | 1537183 | 530680 | FAIL |
| 51200 | TABLET_MED | 1 | Trimesh | 3117004 | True | FAIL | 1486072 | 1538732 | 529445 | FAIL |
| 51200 | TABLET_MED | 1 | Heightfield | 3130004 | True | FAIL | 1474868 | 1537475 | 544192 | FAIL |
| 51200 | DESKTOP_HIGH | 0 | Trimesh | 3128264 | True | FAIL | 1495572 | 1553397 | 547190 | FAIL |
| 51200 | DESKTOP_HIGH | 0 | Heightfield | 3112972 | True | FAIL | 1474656 | 1536472 | 548078 | FAIL |
| 51200 | DESKTOP_HIGH | 1 | Trimesh | 3128232 | True | FAIL | 1496948 | 1553126 | 546438 | FAIL |
| 51200 | DESKTOP_HIGH | 1 | Heightfield | 3102060 | True | FAIL | 1474656 | 1536082 | 563774 | FAIL |
| 8192 | PHONE_LOW | 0 | Trimesh | 532448 | True | FAIL | 240216 | 250154 | 98872 | FAIL |
| 8192 | PHONE_LOW | 0 | Heightfield | 536668 | False | PASS | 238420 | 246943 | 94982 | FAIL |
| 8192 | PHONE_LOW | 1 | Trimesh | 536604 | True | FAIL | 241080 | 250235 | 102158 | FAIL |
| 8192 | PHONE_LOW | 1 | Heightfield | 537256 | False | PASS | 238420 | 246943 | 102324 | FAIL |
| 8192 | PHONE_MED | 0 | Trimesh | 599456 | True | FAIL | 242120 | 254886 | 125312 | FAIL |
| 8192 | PHONE_MED | 0 | Heightfield | 438868 | False | PASS | 227580 | 245655 | 129413 | FAIL |
| 8192 | PHONE_MED | 1 | Trimesh | 555000 | True | FAIL | 239616 | 249612 | 97498 | FAIL |
| 8192 | PHONE_MED | 1 | Heightfield | 419028 | False | PASS | 238420 | 246943 | 102560 | FAIL |
| 8192 | TABLET_MED | 0 | Trimesh | 532468 | True | FAIL | 240220 | 250127 | 98528 | FAIL |
| 8192 | TABLET_MED | 0 | Heightfield | 432184 | False | PASS | 238420 | 246943 | 98328 | FAIL |
| 8192 | TABLET_MED | 1 | Trimesh | 536584 | True | FAIL | 240636 | 249522 | 99408 | FAIL |
| 8192 | TABLET_MED | 1 | Heightfield | 427228 | True | FAIL | 216720 | 243455 | 98028 | FAIL |
| 8192 | DESKTOP_HIGH | 0 | Trimesh | 547780 | True | FAIL | 247640 | 263017 | 116115 | FAIL |
| 8192 | DESKTOP_HIGH | 0 | Heightfield | 521148 | False | PASS | 238420 | 246943 | 114880 | FAIL |
| 8192 | DESKTOP_HIGH | 1 | Trimesh | 547508 | True | FAIL | 248124 | 262473 | 116453 | FAIL |
| 8192 | DESKTOP_HIGH | 1 | Heightfield | 532584 | False | PASS | 227424 | 249421 | 121955 | FAIL |
