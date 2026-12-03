# T-018F2 pre-start audit (v1.0)

Auditor: Claude-review. Main: `34ae74bbb11745ca7bf750ab4aa1df5c522ed3e2`. Spec: `specs/T-018F2-spec-v1.1.md` + R-A1..R-A7 (`specs/T-018F2-g0-recheck-v1.1.md`). Martin approved both on 2026-12-03 (D-116).

## Verdict: PRE-START PASS (three gated items) — supplemental A-1 verification PASS (13/13)

All 37 §41 items are confirmed or fixed below. Three items are deliberately gated to a later phase, not to registration: G1 (mutation runs, F2-B), G2 (driven-route proof, before F2-C), G3 (execution HEAD SHA, set after the docs PR merges). Nothing required changing the frozen manifests or the spec.

## Findings that change the execution contract

**F-1 BASE is the A2 commit.** `0f756eb` = "T-018A2: add opt-in device frame-time diagnostics (#142)". BASE already contains the A2 HUD (`createFpsReadout`); it does not contain any WE-03 flag (`we03stream` count 0). My G0 re-check R3 said BASE predates A2; that was wrong. Corrected rule for R-A1: at BASE, WE-03 counters and flags are NOT_APPLICABLE; A2 fields and renderer counters are available and must be compared. Intervening runtime changes (10 commits touching `index.html`, all test-only and inert in normal mode): B (#153), C1 (5fc9a30), C2a (#169), C2b (#178, f546f10), C3 (#189), C4 (#194), D (#199), E1 (#205), E2 (#211). No asset change (`git diff --stat BASE HEAD -- assets` empty).

| | BASE `0f756eb` | Candidate (main `34ae74b`) |
|---|---|---|
| index.html SHA-256 | `8bebb565fecc808b810cca91645b36f5bbd73ede29337c5cd3efb4501a186a0f` | `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082` |
| sw.js SHA-256 | `d8cf792dd060773bf8e592b2420aa14ee29b94c4de0e724b511766993dd295a9` | `d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329` |
| CACHE | `vh-2026-11-27-02` | `vh-2026-12-02-02` |

**F-2 SWEEP_AND_CYCLE is feasible only at high actor speed (R-A4).** Probe: `specs/we03/f2/prestart_probe_sweep_cycle.json` (+ script `.py.txt`). Cluster = region B1 objects; start (108,1013); sim clock; headless SwiftShader. Geometry: one-way path to leave retention is about 890 m, so the round trip is about 1,780 m. At the manifest's initial 20 m/s that is about 89 s: infeasible. Results at 82 m/s (accepted base no-nitro ceiling, 81.94): PHONE_LOW 19.2–20.3 s, PHONE_MED 20.0–21.3 s, TABLET_MED 22.4–23.6 s (all populations 40/57/60/120, all within 30 s); DESKTOP_HIGH 32.1–32.6 s (fails; its retention is longer and eviction is rate-limited). At 113 m/s (base nitro ceiling, 113.08) DESKTOP_HIGH pop 120 completes in 24.2 s; at 167 m/s in 16.0 s. **Binding addendum A-1 (conditionally approved by Martin; verified 13/13 below):** the S05 SWEEP_AND_CYCLE operation sets the test actor's kinematic speed to 113.0 m/s at t = 0 for every preset (the manifest's `speedMps: 20` stays as the actor's t = 0 state and event timestamps stay frozen). Ready = B1 visuals ACTIVE ≥ 90% of peak, E1 `missingRequiredCount == 0`, actor within 150 m of the nearest B1 object, all before DEST_SUPERSEDE (30 s). If any cell finishes after 30 s, STOP and return to G0. Limitation: the probe drives simulated time; wall time was 0.6–0.8 of sim time.

**F-3 CI identity (WS27, §13).** For each workflow I fetched the PR head SHA of the last successful run and compared `index.html` byte-for-byte with the candidate. Identical-input runs exist for we03-a2, b, c1, c2 (head 7d1ef91, run ids 46815999849, …770, …4121, …922), c2b, c3, c4, d, e1, e2 (head 87639a4; ids 46820237363, …395, …322, …383, …400, …297), we03-f1a (60604c2, 46886935952), we03-f1b (e6de369, 46997063124), pwa-cache-check (e6de369, 46997063154) and t014b2-facade (46816000064). `coverage-render.yml`: no identical run in the last six (not an AGENTS mandatory check; record as not applicable unless Martin says otherwise). Other inputs changed since those runs: `we03_frozen_sections_check.mjs` (F1a), F1 files, we03-f1a/f1b workflows (#219 gating). Therefore CI transfer is supporting evidence only; every regression is also run locally on the candidate (WS28). PR runs test the merge ref, so each run's tested tree is the head-plus-base merge; this limitation is recorded.

**F-4 A2 device evidence (R-A7b).** HUD fields present: phase and segment id, status (ACTIVE/COMPLETE), sample count N, Avg FPS (segment average = count/duration), 60 s live average, lowest FPS, preset, resScale, cap, P50/P95/P99, >50 ms/>100 ms counts, longest frame, min 1 s FPS, CPU P95, bodies/shapes/contacts, draw/triangles/programs, CACHE release. **Not on the HUD:** refresh rate (shown "Hz N/A"), time of day, player position, `frozenSegments`. Consequences: refresh rate, time of day and position are recorded by Martin by hand (screenshot of the game view); each MEASURE window's final values come from a HUD screenshot taken at 55–60 s of that window; a window with no screenshot is invalid and repeated. `averageFps` per window is available, so B4 can be computed as in §31. Frozen windows are not user-exportable on a phone.

**F-5 Device route (R-A7a).** Geometric evidence only: cluster centroids B1 (86,998), B2 (-554,1012), B3 (-465,-802); median distance of fixtures to the nearest avenue/cross centreline 15 / 36 / 20 m; terrain height 0 m at all sampled fixtures. A real driven-route check on the accepted game is gated (G2) and must pass before Martin starts F2-C.

## §41 checklist (37 items)

| # | Item | Result |
|---|---|---|
| 1 | D-115 and F1 complete | PASS (D-115 on main) |
| 2 | main and CACHE | PASS `34ae74b`, `vh-2026-12-02-02` |
| 3 | D-013 | PASS: PR required, enforce_admins true, no force push, no deletion, rulesets empty |
| 4 | No conflicting active PR | PASS: only #223 (docs) is open |
| 5 | M1–M3 recorded | PASS: D-116 |
| 6 | M4 reserved | PASS: D-116 |
| 7 | G0 re-check | PASS (recheck v1.1, corrected by F-1) |
| 8 | Martin's final approval | PASS: 2026-12-03 ("正式批准 … v1.1 與 R-A1～R-A7") |
| 9 | BASE `0f756eb` | PASS |
| 10 | BASE CACHE and fingerprints | PASS (table above) |
| 11 | Intervening runtime changes | PASS (F-1) |
| 12 | Identical definitions | PASS: B8 and static counters use the same scratch driver on both builds; WE-03 fields NOT_APPLICABLE at BASE |
| 13 | B8 single scene | PASS: `tools/we03/we03_baseline.py` physics method (PHYS_WARM 900, PHYS_REC 360, `step(1/60,1/60,3)`) in one initialized scene per instance; scratch copy, no tracked edit |
| 14 | Repeat rule | PASS: groups of 5 pairs, initial/repeat/extension, max 15; validity only by control interval [1/1.10, 1.10]; all groups reported; pooling not allowed unless declared in the Gemini report schema before execution (declared: no pooling) |
| 15 | 56-run Gemini matrix | PASS: 51 = every applicable scenario × population × preset (S01 12, S02 12, S03 9, S04 6, S05 12) + PM01–PM05; S05 cells use A-1 |
| 16 | 15-run Claude subset | PASS: CL01–CL15 per spec §26.1, all members of the 56 |
| 17 | Static matrix | FROZEN (below) |
| 18 | Regression commands | FROZEN (below) |
| 19 | Manifest ops audit | PASS (below) |
| 20 | SWEEP_AND_CYCLE | FIXED (A-1) |
| 21 | Mutation spot-checks | BOUND (below); execution = G1 |
| 22 | Fixed-LOD visual comparison | FIXED: LOD 1 |
| 23 | Analytical collision method | PASS: canonical 60-set bodies/shapes from `getCanonicalObjects(60)` and D's accepted body/shape contract; compared with observed C+ residency along the S1 camera/actor path; labelled ANALYTICAL_ESTIMATE |
| 24 | Combined benefit | PENDING_EVIDENCE preserved |
| 25 | Main-HEAD CI gap | PASS (F-3) |
| 26 | Local C3/C4 reruns | PASS: `python3 tools/test/we03_c3_browser_check.py` and `we03_c4_browser_check.py` on the candidate |
| 27 | No new D-101 exception | PASS |
| 28 | A2 fields | PASS (F-4) |
| 29 | Two MEASURE windows | PASS: a run needs ≥ 2 consecutive MEASURE windows (≥ 120 s measured) |
| 30 | Device route | PARTIAL (F-5); G2 |
| 31 | 18 runs and B4 | PASS: 3 device/presets × pops 40, 60 × 3 runs; B4 as spec §31 |
| 32 | No `we03destination=1` | PASS: device URLs below parse with E1 RUNNING and E2 OFF (probe) |
| 33 | `specs/we03/f2/` | PASS (new directory; no A1 file touched) |
| 34 | Gemini zero tracked changes | PASS: enforced by `git status --porcelain` before and after and by the integrity JSON |
| 35 | Report schema, transfer | FROZEN (below) |
| 36 | Registration | In this docs PR (D-117); effective when Martin merges |
| 37 | English Gemini handoff | Drafted below; issued with the exact SHA after the merge (G3) |

## Supplemental verification (Martin, 2026-12-03: "選擇方案 A，有條件批准 A-1，準備 Claude 補充驗證與 PR #223 合併交接。")

Martin approved A-1 conditionally (A-1a..A-1f in the ChatGPT handoff). A-1 scope: the 113.0 m/s speed applies only to the synthetic S05 SWEEP_AND_CYCLE test actor at t = 0; the manifest keeps `speedMps: 20` as the initial state and its frozen timestamps; no production speed, physics, control or gameplay changes.

### A-1b/c/d — 13 S05 configurations at 113.0 m/s (all PASS)

Evidence: `specs/we03/f2/prestart_probe_sweep_cycle_a1.json` (script `prestart_probe_sweep_cycle_a1.py.txt`; original probe `prestart_probe_sweep_cycle.json` preserved unchanged). Candidate `34ae74b`, index.html/sw.js/manifest fingerprints recorded in the JSON (`meta`). Times are simulated seconds; wall time is recorded separately and was shorter than sim time in every cell. The old DESKTOP_HIGH/120 row was re-run under the same final contract (not reused).

| Preset | Pop | tOut | tZero | tBack | tReady | Margin to 30 s | Wall (s) | Result |
|---|---|---|---|---|---|---|---|---|
| PHONE_LOW | 40 | 8.1 | 8.2 | 10.0 | 14.0 | 16.0 | 7.9 | PASS |
| PHONE_LOW | 57 | 8.1 | 8.2 | 10.0 | 14.0 | 16.0 | 7.8 | PASS |
| PHONE_LOW | 60 | 8.1 | 8.2 | 10.0 | 14.0 | 16.0 | 7.9 | PASS |
| PHONE_LOW | 120 | 8.7 | 8.7 | 10.5 | 15.0 | 15.0 | 8.4 | PASS |
| PHONE_MED | 60 | 8.1 | 8.7 | 11.1 | 15.1 | 14.9 | 8.7 | PASS |
| TABLET_MED | 40 | 8.1 | 9.7 | 13.1 | 17.1 | 12.9 | 10.1 | PASS |
| TABLET_MED | 57 | 8.1 | 9.6 | 12.9 | 16.9 | 13.1 | 10.2 | PASS |
| TABLET_MED | 60 | 8.1 | 9.5 | 12.6 | 16.6 | 13.4 | 9.8 | PASS |
| TABLET_MED | 120 | 8.7 | 10.1 | 13.3 | 17.3 | 12.7 | 10.2 | PASS |
| DESKTOP_HIGH | 40 | 8.1 | 12.9 | 19.5 | 23.5 | 6.5 | 18.9 | PASS |
| DESKTOP_HIGH | 57 | 8.1 | 12.8 | 19.3 | 23.3 | 6.7 | 18.9 | PASS |
| DESKTOP_HIGH | 60 | 8.1 | 12.7 | 19.1 | 23.1 | 6.9 | 18.5 | PASS |
| DESKTOP_HIGH | 120 | 8.7 | 13.5 | 20.1 | 24.1 | 5.9 | 19.2 | PASS |

Coverage 13/13; maximum tReady 24.13 s (DESKTOP_HIGH 120); minimum margin 5.87 s. In every cell: one owner-chunk boundary crossing, B1 streamed resources activated (peak and handle count above baseline), B1 visuals fully unloaded with no B1 meshes at tZero, reload to at least 90% of the observed peak with E1 `missingRequiredCount == 0` and the actor within 150 m of the nearest B1 object, all before 30 s. Per-frame invariants checked: A-VIS-01 (unique mesh names), A-VIS-02 (every ACTIVE record has its mesh), A-RES-01 (no negative handle or reference counts), A-RES-02 (no C3 error, no disposal failure), A-RES-03 (no outstanding handles after teardown), A-COL-01 (no duplicate bodies), A-COL-02 (owned bodies in world; none left after teardown), A-COL-03 (no mid-step mutation): zero violations in all 13. A-DST-03 and A-DST-05 are destination assertions and are not exercised by the sweep; they stay mandatory in the full S05 run. The 90% criterion does not waive any invariant.

**F-6 teardown time (clarified in `f6_teardown_clarification.md`).** After the sweep, DESKTOP_HIGH with 120 buildings needed about 65 s of wall time (start = `e2.teardown()` call, end = E1 and E2 both OFF; JSON `wallTd` also includes the sweep) to reach E1/E2 OFF (the first attempt used a 60 s cap and reported a pending teardown; with a 150 s cap it completed cleanly with 0 handles and 0 bodies). Binding for F2-A and F2-B: the driver's teardown wait is at least 150 s wall for 120 buildings; a teardown that exceeds the cap is INCONCLUSIVE, not PASS.

### A-1e — A2 collection method for 120 measured seconds

How A2 works (read from `createFpsReadout`): segments last 60 s (closed at the first frame at or after 60 s); the first is COLD, then WARM_UP, then MEASURE_1, MEASURE_2, MEASURE_3, … (ids 1, 2, 3, …); any interruption (app hidden, preset or resolution change, pause, teleport) closes the segment as INCOMPLETE and restarts the sequence at WARM_UP. For the first 5 s of each new segment the HUD shows the previous completed segment's final summary (label, id, `COMPLETE`, N, Avg, percentiles, counters). Avg = 1000 × N / duration.

Collection method (binding for F2-C):
1. Open the device URL (spec §28). Warm-up is the first 3 minutes (COLD, WARM_UP, MEASURE_1; drive to the workload start, do not rely on these numbers). The two measured windows are **MEASURE_2 (segment #4) and MEASURE_3 (segment #5)**, from 3:00 to 5:00 after page load; the workload runs the whole time.
2. Screenshot the HUD at 4:00–4:05 (final summary of MEASURE_2, `COMPLETE`) and at 5:00–5:05 (final summary of MEASURE_3, `COMPLETE`). Each screenshot must show the label, id, status, N, Avg, P50/P95/P99, >50/>100, max, min1s, preset, resScale and cap. Ids #4 and #5 with labels MEASURE_2 and MEASURE_3 prove there was no interruption since page load.
3. Valid run: both screenshots present, both `COMPLETE`, consecutive ids, cap 30, preset and CACHE correct. Otherwise the run is invalid and repeated; an interrupted run keeps its evidence with the reason.
4. Window duration is not printed; it is derived as 1000 × N / Avg (labelled DERIVED; Avg is rounded to 0.1, so the error is at most 0.2%). Run average FPS = (N2 + N3) / (N2/Avg2 + N3/Avg3) (frames per second), equivalent to total frames over total derived duration (§31). If the result lies within 0.3% of 29.1 FPS (inclusive 29.0127 to 29.1873) the run is INCONCLUSIVE and repeated.
5. Percentiles are reported per window only (never averaged). The >100 ms share uses that window's own count and N. Min 1 s FPS is per window.
6. Not on the HUD: refresh rate ("Hz N/A"), time of day, player position. Refresh rate: the device's display setting if readable, else UNAVAILABLE. Time of day: observed day or night from the game view (D-070 grouping, not an exact hour). Position: a landmark or world-map screenshot taken after the 5:05 capture only (the map must not be opened during the measured windows). Anything not obtainable is UNAVAILABLE, never estimated as exact.
7. The 18-run plan, cooling breaks and thermal stop rule are unchanged. Each run takes about 6 minutes including setup.

### A-1f — integrity

`index.html` SHA-256 `d1a2f20a…4082`, `sw.js` SHA-256 `d974281f…4329`, CACHE `vh-2026-12-02-02`, `tools/test/we03_f1_cases.json` and all A1 evidence: byte-identical to main `34ae74b`; the PR changes only `TASKS.md`, `LOG.md`, `DECISIONS.md`, `HANDOFF.md` and files under `specs/`; no CI or test-tool change.

## Frozen contracts

**Regression commands (WS28, run on the candidate):** `python3 tools/test/syntax_check.py`; `python3 tools/test/i18n_check.py && node tools/test/i18n_check.mjs`; `node tools/test/hud_check.mjs`; `node tools/test/camera_check.mjs <base main SHA>` (full history; `<base main SHA>` = the candidate main SHA, as AGENTS.md prescribes, recorded in the report); `node tools/test/traffic_check.mjs && node tools/test/collision_check.mjs`; `node tools/test/suburb_check.mjs && node tools/test/urban_check.mjs`; WE-03: `node tools/test/we03_a2_diagnostics_check.mjs`, `we03_b_chunk_registry_check.mjs`, `we03_c1_asset_registry_check.mjs`, `we03_c2_fixture_check.mjs`, `we03_frozen_sections_check.mjs`, `we03_c2b_replay_check.mjs`, `we03_c3_visual_lifecycle_check.mjs`, `we03_c4_lod_controller_check.mjs`, `we03_d_collision_lifecycle_check.mjs`, `we03_e1_predictive_scheduler_check.mjs`, `we03_e2_destination_readiness_check.mjs`, `we03_f1_stress_check.mjs`, `we03_f1_report_check.mjs`; browser: `python3 tools/test/we03_{a2,b,c1,c2,c2b,c3,c4,d,e1,e2}_browser_check.py` and `we03_f1_browser_check.py` (full profile, with `F1_INTEGRITY_JSON` computed from BASE/HEAD SHA-256 of `index.html` and `sw.js`). Playwright 1.55.0. Any failure or NOT_RUN is reported, never counted as PASS.

**Static matrix (R-A3):** locations B1 (240,1080), B2 (-700,945), B3 (-490,-710), Site A (-501,-790), CBD (-60,0), Suburbs (-1060,-238); times 12:00 and 23:00; presets PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH; viewport 800×450; 20 warm-up and 120 recorded frames. Conditions (Gemini): N-BASE (scratch harness at `0f756eb`, normal mode) 48; N-CAND (candidate, no WE-03 flags) 48; A-ACT-60 (`we03stream=60&we03slod=auto&we03collision=1&we03predict=1`) 48; A-ACT-120 (stress, report-only) 48; total 192 cells. Matched Control A (LOD 1, pop 60, S1 replay, both configurations): 4 presets × 2 times = 8 pairs = 16 runs. Claude independent: N-BASE and N-CAND × presets × {B1, CBD, Suburbs} × {12:00, 23:00} = 24 cells each (48 page loads) + A-VIS 4 pairs (12:00, 4 presets) = 8 runs. Control A URL `?we03test=60&we03lod=1&we03replay=S1_B1_border_sweep`; C+ URL `?we03stream=60&we03slod=1&we03sreplay=S1_B1_border_sweep` (both URLs verified to parse in headless: Control A c2b RUNNING; C+ c3 READY at LOD 1, 60 fixtures). Both use the accepted shadow-pass counters (`FULL_FRAME_ALL_PASSES`) and separate the shared atlas from unique resources (N9).

**Manifest operations table (item 19):** S01 SWEEP_POS_X / CROSS_B1_EAST / SWEEP_NEG_X → test actor kinematic path via the accepted E1 frame callback; S02 APPROACH_B2 / REVERSE_180 / HYSTERESIS_BAND → same actor + `__VH.we03c4.getPolicy().select` for the hysteresis band; S03 ACCEL_82 / PASS_B1_167 / DECEL_STOP → actor speeds 81.94 and 167.36 m/s ceilings; S04 FT_E2_P1 / RS_E2_N1 / FT_E2_P2 / RS_E2_N2 → `__VH.we03e2.request({type, destination, clock, presentation})`; S05 SWEEP_AND_CYCLE (A-1), DEST_SUPERSEDE → two E2 requests (second supersedes), DEST_TIMEOUT_RECOVER → E2 request with an injected clock passing the deadline, TEARDOWN → `e2.teardown`. All are executable with the accepted interfaces (same ones the accepted F1b driver uses); the driver reimplements the manifest invariants.

**Mutation binding (R-A5, G1):** A-VIS-01 ↔ duplicate committed visual (NC04), A-VIS-02 ↔ blank replacement (NC06), A-RES-01 ↔ negative refcount (NC08), A-RES-02 ↔ disposal while referenced (NC09), A-RES-03 ↔ retained leak (NC10), A-COL-01 ↔ duplicate collision body (NC11), A-COL-02 ↔ false world membership (NC12), A-DST-03 ↔ commit at deadline (NC19), A-DST-05 ↔ source mutation on timeout (NC21). Method: serve a scratch copy of `index.html` with one anchored mutation, record its SHA-256, run the F2 driver, require the named assertion ID to fail (not a generic exception); tracked files untouched.

**Device plan:** URL 40: `?we03stream=40&we03slod=auto&we03collision=1&we03predict=1&fps=1`; URL 60 the same with 60 (verified to boot: E1 RUNNING, E2 OFF, HUD present). Six sessions of 3 runs (day, night, chunk-switch B1 to B2 along the avenue): S26 Ultra PHONE_LOW 40, PHONE_LOW 60, PHONE_MED 40, PHONE_MED 60; Tab S11 TABLET_MED 40, 60. At least 10 minutes' rest between sessions; stop on any thermal warning.

**Report schema:** raw JSON per run with the §9 fields; reports in `specs/we03/f2/` (files in spec §40); every row carries evidence class, result (PASS/FAIL/INCONCLUSIVE/PENDING/NOT_RUN/NOT_APPLICABLE) and raw-evidence location. Gemini sends raw logs and the complete scratch drivers to Claude through the conversation; Gemini commits nothing.

## Gemini F2-A handoff (draft, English; issued after the merge with the exact SHA)

Role: Gemini Antigravity Stage 3, F2-A bulk-test executor. Zero tracked-file changes. Candidate = main after the docs PR, runtime identical to `34ae74b` (`index.html` SHA-256 d1a2f20a…, `sw.js` SHA-256 d974281f…, CACHE `vh-2026-12-02-02`). Execute: the regression list; the 192 static cells; B8 paired physics for 4 presets (5-pair groups, control interval rule, max 15 pairs, no pooling); the 56 dynamic runs with S05 per A-1; the 16 Control A/C+ runs; 120-building stress; stop on any STOP condition of spec §42. Deliver the scratch drivers, invocation commands, raw logs and a machine-readable result per run to Claude. Do not interpret acceptance or budgets.

## Gated items

- **G1** mutation runs (F2-B, before Claude's independent subset).
- **G2** driven-route check of the 40 and 60 workloads on the accepted game before Martin starts F2-C.
- **G3** exact execution HEAD after #223 merges.
