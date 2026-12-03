# F2-A raw archive verification (Claude, F2-B)
- b64 sha256 cfb35486…89d4 OK; tar.gz sha256 5210a73a…34e3 OK; 369/369 files match SHA256SUMS_ALL_FILES.txt (size+sha).
- Static: 192/192 cells PASS, 0 pageErrors; browser recorded as Chromium 140 (Gemini's chat said Chrome 158 for static) -> provenance discrepancy to correct. 48 overlap cells vs mine: 41 identical draw calls; 7 PHONE_LOW/PHONE_MED CBD/Suburbs differ (284 vs 317 etc.), BASE==CAND inside each run -> env/pose variance, not candidate.
- Dynamic: 56/56 PASS, violations 0, handles/dispFail/remainingD/midStep 0; S05 tReady 14.3..23.6 s, min margin +6.4 s (DESKTOP_HIGH/120); max teardown 66.198 s (DH/120); consistent with my CL01-15.
- A-VIS 16/16 PASS: draw calls and triangles IDENTICAL between CONTROL_A and C+ in all 8 pairs (no draw-call reduction); fixture meshes C+ p50 19 (max 32) vs 60; texture attached bytes identical. Frame ms not decision-grade (DESKTOP_HIGH control 2.4-2.9 s SwiftShader).
- B8: self-control medians in band all 4. Comparison medians: PHONE_LOW 1.0000, PHONE_MED 0.8997 (cand faster, below band, pair 3 has 'network error'), TABLET 1.0000, DESKTOP 1.0023. Gemini FAIL labels = network-error noise (PHONE_LOW pair2, PHONE_MED pair3) -> INCONCLUSIVE(env), no regression.
- A-COL: ANALYTICAL_ESTIMATE; S1 pop60 owned min39/p50 40/max 41 vs all-resident 60.
- WS28: 24 PASS, 5 FAIL(env): REG_24 page crash, REG_27 ERR_ABORTED, REG_28 timeout 240s, REG_29 and REG_33 'network error'. Covered by my 31/31.
