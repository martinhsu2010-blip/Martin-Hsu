# T-019B1.6 preflight C4 (readiness and environment) and C5 (calibration plan) (Claude-review, DRAFT)
## C4 measured reachability probe (review-side, unmodified BASE, loopback, Chromium 1243 llvmpipe, no FREEZE, no save)
Method: vh_settings {quality, qualityDevice, fpsCap:30} via init script; DEVICES profile of the harness (PHONE/TABLET emulation, DESKTOP); the harness GPU_SPOOF (only getParameter 37446) for DESKTOP_* only; IGPU_* use the natural software renderer, which the source classifies as IGPU.
| Preset | quality | pedestrians (expected) | bodies | windows | renderer string | __phDone at first read / after 8 s |
|---|---|---|---|---|---|---|
| PHONE_LOW | LOW | 8 (8) | 546 | 12138 | llvmpipe | false / false (skipped by source) |
| PHONE_MED | MED | 10 (10) | 568 | 12138 | llvmpipe | false / true |
| TABLET_LOW | LOW | 8 (8) | 548 | 12138 | llvmpipe | false / true |
| TABLET_MED | MED | 12 (12) | 570 | 12138 | llvmpipe | false / true |
| TABLET_HIGH | HIGH | 14 (14) | 591 | 12138 | llvmpipe | false / true |
| DESKTOP_MED | MED | 16 (16) | 658 | 14704 | spoof | false / true |
| DESKTOP_HIGH | HIGH | 16 (16) | 659 | 14704 | spoof | false / true |
| DESKTOP_ULTRA | ULTRA | 24 (24) | 669 | 14704 | spoof | false / true |
| IGPU_LOW | LOW | 8 (8) | 552 | 12138 | llvmpipe | false / true |
| IGPU_MED | MED | 12 (12) | 573 | 12138 | llvmpipe | false / true |
| IGPU_HIGH | HIGH | 14 (14) | 591 | 12138 | llvmpipe | false / true |
All 11 reached: quality and pedestrian count match the source preset table, no page errors, 16 to 26 s per load. This repeats the method A2 used (its recorded profile/quality per preset matches). Findings for pre-start:
1. The spoof is required only for DESKTOP_* (DEVICE=DESKTOP plus a GPU name that is not integrated); without it DESKTOP maps to IGPU. It must be byte-identical in both arms.
2. PROFILE is not exposed by __VH. The effective preset must be frozen as a derived fingerprint (quality, fpsCap, pedestrians, window count, body count, renderer string) compared with A2's recorded per-preset facts. No new hook.
3. __phDone becomes true within about 8 s here but proves only that the loader finished; the terminal predicate for the 10 normal-loader presets is: __phDone true and the count of zero-scale winInstanced matrices (the kit's source-defined zeroing of low non-coverage windows) stable over 3 snapshots 1 s apart, equal in control and instrumented. PHONE_LOW: SKIPPED_BY_SOURCE (early return), other async tasks still checked.
4. Window count differs by profile (14704 for DESKTOP vs 12138 otherwise): different presets are different worlds; parity is only within a preset.
Probe is reviewer scratch, not evidence; it is not part of the executor 66 loads.

## C5 calibration plan (to be frozen at registration; not executed)
- Diagnostics are reviewer-owned and outside the executor cap.
- C/C pairs: two unmodified control arms, same per-preset environment (including spoof where needed), same order scheme, backend, warmup, readiness and sample windows.
- Physics: at least 5 C/C pairs per PHONE_LOW and DESKTOP_HIGH, each a fixed number of physicsWorld.step(1/60) calls after boot-ready (N frozen at registration), ratio = control_B / control_A, both orders. Floor = max |ratio - 1| over all valid pairs. Frozen rule (my tightening of v1.1): 2 x floor < 0.10 strictly, else INCONCLUSIVE.
- Draw calls: 3 C/C windows per PHONE_LOW, DESKTOP_HIGH, TABLET_MED, each 30 consecutive completed frames after a 20 s warmup at one frozen pose; floor = max absolute difference of matched-frame renderer.info.render.calls; must be < 0.5 (so 0). Unmatched or dynamic-state frames are INCONCLUSIVE.
- Only after a valid floor for that preset may instrumented-vs-control comparison run; median instrumented/control <= 1.10 for physics; draw-call difference 0.
- No retry-to-pass, no threshold change, no subtraction of noise.
