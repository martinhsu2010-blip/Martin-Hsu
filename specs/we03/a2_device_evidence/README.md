# T-018A2 device evidence (Martin, S26 Ultra), 2026-11-29

Status: MEASURED_DEVICE evidence for ONE cell of the 3x3 matrix (D-074). No budget is derived from it; nothing here is a gate.

## Conditions
- Device: Samsung S26 Ultra, Chrome tab (address bar visible), phone landscape, URL `.../Martin-Hsu/?fps=1`, CACHE `vh-2026-11-29-01` (release PR #147, main c5b7173).
- Preset PHONE_MED, resScale x1, fpsCap 0 (HUD). Hub fast travel to DOWNTOWN (CBD), daylight by the sky in the screenshots, car driven (G1/G2/G3, 16-75 km/h). The HUD does not show timeOfDay: day/night is by observation (A2-C15, D-070).
- Battery 66% (18:49) -> 65% (18:51). Temperature: not reported.
- Each screenshot was taken near the end of its 60 s window (status ACTIVE, N 3884-3960), not at the frozen COMPLETE line.

## Daytime CBD, driving (formal cell: S26 Ultra / PHONE_MED / CBD day)
| Window | Time | N | Avg | P50/95/99 ms | >50 / >100 ms | max ms | min1s FPS | CPU95 P/U/R ms | B/S/C | Draw / Tri |
|---|---|---|---|---|---|---|---|---|---|---|
| MEASURE_1 #7 | 18:49 | 3960 | 70.3 | 16.6/16.7/16.8 | 0 / 0 | 41.7 | 60.0 | 5.8/1.2/4.0 | 570/4115/18 | 626 / 2,935,702 |
| MEASURE_2 #8 | 18:50 | 3884 | 71.6 | 16.6/16.7/16.8 | 1 / 0 | 83.4 | 59.0 | 6.5/1.2/4.0 | 558/4103/20 | 630 / 2,872,666 |
| MEASURE_3 #9 | 18:51 | 3885 | 75.9 | 16.6/16.7/16.8 | 0 / 0 | 25.0 | 60.0 | 6.9/1.2/4.3 | 557/4102/16 | 446 / 2,884,093 |

Reading (Claude, not a measurement): Avg 70-76 FPS above the 16.6 ms median is consistent with an adaptive 60-120 Hz display; HUD `Hz` shows N/A, so this is unverified. One 83.4 ms frame in three minutes.

## Supplementary: night, car stationary, windows only about 7-11 s in (not a formal cell)
18:36 / 18:37 / 18:38: P99 16.8 ms, physics P95 11.7 / 9.4 / 12.8 ms, contacts 25 / 32 / 39. Partial windows, stationary car: context only.

## Not covered (PENDING_EVIDENCE)
PHONE_LOW and TABLET_MED (Tab S11); CBD night and Suburbs as measured cells; temperature.
