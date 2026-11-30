# T-018C2b device reference cells (D-083, recorded under D-087)

Recorded by Claude from Martin's screenshots, 2026-11-30 19:18-19:28 (Asia/Taipei). fpsCap 30, resScale x1, CBD day, driving.

| Cell | Window | N | Avg FPS | Low FPS | P50/95/99 ms | >50/>100 | CPU95 P/U/R ms | B/S/C | Draw/Tri/Prog | CACHE | B4 (avg >= 29.1) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S26 Ultra / PHONE_MED | MEASURE_2 #7 | 1801 | 30.0 | 30 | 33.3/41.6/41.7 | 2/0 | 20.5/2.0/5.8 | 557/4102/33 | 586/2,848,928/87 | vh-2026-11-29-02 | PASS |
| S26 Ultra / PHONE_MED | MEASURE_3 #8 | 1800 | 30.0 | 30 | 33.3/41.6/41.7 | 1/0 | 13.1/1.3/4.2 | 549/4094/12 | 487/2,919,475/87 | vh-2026-11-29-02 | PASS |
| Tab S11 / TABLET_MED | MEASURE_1 #10 | 1800 | 30.0 | 28 | 33.3/41.7/41.8 | 1/0 | 22.8/2.7/9.0 | 557/4106/18 | 515/2,870,345/87 | vh-2026-11-30-02 | PASS |
| Tab S11 / TABLET_MED | MEASURE_2 #11 | 1801 | 30.0 | 29 | 33.3/41.7/41.8 | 0/0 | 22.0/2.6/8.8 | 563/4112/20 | 645/2,879,614/87 | vh-2026-11-30-02 | PASS |
| Tab S11 / TABLET_MED | MEASURE_3 #12 | 1789 | 29.8 | 27 | 33.3/41.7/41.8 | 2/0 | 22.7/2.8/9.5 | 564/4113/29 | 724/2,848,842/87 | vh-2026-11-30-02 | PASS |

Battery: S26 32% (charging not reported); Tab S11 67% -> 66% (charging not reported). Heat not reported.

Notes: the phone shows two COMPLETE windows (a third screenshot repeats #8) and ran CACHE vh-2026-11-29-02 (before C1). Accepted under D-087: C1 and C2a are byte-isolated and inert in normal mode, so normal-mode behaviour is identical on both CACHEs. CPU95 frame work 13-23 ms of the 33.3 ms budget at cap 30 on both devices.
