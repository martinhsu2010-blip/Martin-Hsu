# T-018B post-release device re-measure (Martin, S26 Ultra), 2026-11-29

Status: comparison INCONCLUSIVE (device state differs), not a regression finding. Accepted by Martin with this result (D-077).

## Conditions
S26 Ultra, Chrome, landscape, `?fps=1`, CACHE `vh-2026-11-29-02` (release PR #155, main 1f0819d). PHONE_MED, x1, fpsCap 0, CBD day, driving G2 33-48 km/h. Battery 87% -> 86%. Temperature and charging: not reported.

| Window | Time | N | Avg | P50/95/99 ms | >50/>100 | max ms | min1s | CPU95 P/U/R ms | B/S/C | Draw / Tri |
|---|---|---|---|---|---|---|---|---|---|---|
| MEASURE_1 #9 COMPLETE | 23:10 | 3793 | 63.2 | 16.7/16.7/16.8 | 0/0 | 33.4 | 48.0 | 8.7/1.7/5.7 | 558/4103/20 | 535 / 2,880,899 |
| MEASURE_2 #10 COMPLETE | 23:11 | 3790 | 63.2 | 16.7/25.0/25.1 | 0/0 | 41.7 | 39.0 | 10.1/1.8/6.1 | 560/4105/17 | 609 / 2,863,928 |
| MEASURE_4 #12 ACTIVE (N 378, not usable) | 23:12 | 378 | 62.5 | 16.7/24.9/25.1 | 0/0 | 33.4 | 27.0 | 10.4/1.9/5.7 | 552/4097/16 | 470 / 2,756,585 |

MEASURE_3 not captured: two valid windows (cell asked for three).

## Comparison with A2 evidence (18:49-18:51, same cell)
Avg 70-76 -> 63.2; P99 16.8 -> 16.8/25.1; CPU95 physics 5.8-6.9 -> 8.7-10.1, update 1.2 -> 1.7-1.8, render 4.0-4.3 -> 5.7-6.1 ms.

Reading (Claude): all three CPU phases rose by about 40% together, including render, which T-018B cannot affect. T-018B creates no instance in normal play, and the PR `index.html` minus its block is byte-identical to BASE; headless physics PR/BASE medians are 0.99-1.02. The shift is attributed to device state (time of day, thermal/power state, refresh rate; identical Avg 63.2 in both windows), unverified. No budget is derived from either run.
