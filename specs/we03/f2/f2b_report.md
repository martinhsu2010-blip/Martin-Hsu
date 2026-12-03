# T-018F2 F2-B independent verification (Claude-review)

Candidate 08920af (index.html d1a2f20a…, sw.js d974281f…, manifest 43f3a870…, CACHE vh-2026-12-02-02), BASE 0f756eb. Evidence class: HEADLESS_SWIFTSHADER, supporting only (N8). Nothing here is a device result, a budget promotion or an acceptance.

| Item | Claude result |
|---|---|
| Regression / F1 | 31/31, 122/122 |
| Static 48 cells | 48/48, 0 errors; BASE==CAND except one night nondeterministic cell |
| A-VIS 8 runs | 8/8; fixture meshes C+ max 32 vs A 60; draw calls UNAVAILABLE in my driver |
| Dynamic CL01-CL15 | 15/15, 0 violations, max teardown ~66 s |
| B8 (4 presets x 5 pairs) | medians in [0.909, 1.10] |
| Mutations (G1) | 9/9 fail their bound F1 assertion; control passes, control hash == candidate |
| G2 driven routes | all six workloads reachable in headless; B3/60 contact only (return stuck). A real driver may differ: F2-C card required |
| Collision (analytical) | owned peak 25/34/34/64 vs all-resident 40/57/60/120 |

## Gemini F2-A raw archive
Verified by SHA-256 (archive and 369 files), then recomputed: see `f2a_raw_verification.md`. Static 192/192, dynamic 56/56 (0 violations; S05 min margin +6.4 s; teardown max 66.2 s), A-VIS 16/16, A-COL analytical (S1 pop 60 owned 39-41 vs 60). B8 FAIL labels are `network error` noise (INCONCLUSIVE env); PHONE_MED comparison 0.8997 means the candidate is faster. WS28: 24 PASS, 5 FAIL(env) (page crash, ERR_ABORTED, timeout, two network errors); covered by my 31/31.

## Findings
1. A-VIS: C+ and Control A have identical draw calls and triangles in all 8 pairs; no draw-call reduction was measured. Reduction is in resident fixture meshes and collision bodies only.
2. Gemini reported Chrome 158 for the static matrix; raw files record Chromium 140. Provenance corrected here.
3. Collision residency depends on ambient traffic (C-D7); SOFT_BODIES=32 is a monitor, not a cap.
4. Different browser builds are not comparable across suites.

## Not claimed
Device FPS, B4 pass, combined benefit PASS, WS23 ruling, budget promotion, F2 or WE-03 acceptance. Those remain Martin's after F2-C.
