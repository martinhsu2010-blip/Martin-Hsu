# T-019B1.6 P1 final-design line estimate (Claude-review, pre-start, an estimate not a measurement)

Counting policy (B1 D-127 carry-over): physical authored lines after `freeze/normalize.py`, comments and blanks included,
<=120 chars, no semicolon chaining (`freeze/line_count.py`, exit 1 on violation). Shared helpers count per using stage.

| P1 component | Lines (new, normalized) |
|---|---:|
| Insertion patch, 9 sites (measured: 27 inserted lines, all <=120 chars, one statement each) | 27 |
| Probe: launch/arms, spoof, effective-preset fingerprint, terminal predicate, capture, load record | 270 |
| Static fingerprint + first-seed visual/collision trace | 60 |
| Schema/dispatch validation | 60 |
| Pair runner + calibration plumbing | included in probe (35) |
| Package/manifest/command log | 20 with byte-identical reuse of accepted `package.py` (sha256 prefix c47b5bb4f289), 55 without |
| STOP/reserve | 20 |
| **Total** | **457 with reuse, 492 without** (cap 500) |

Reuse by import only: `tools/test/we03_e2_browser_check.py` (DEVICES, GPU_SPOOF, READY, serve()); never FREEZE, run(), SAVE_FIXTURE, main().
Candidate reuse (executor must verify interface and byte identity before counting it as 0): B1 Stage V rev2 `package.py` (38 lines).
Not counted in executor cap: reviewer-owned `normalize.py`, `line_count.py`, `apply_obs.py`, `strip_obs.py`, and reviewer diagnostics.

Margin is thin without reuse (8 lines). Range 430-540. At 90% (450) the executor must report; at 500 it must STOP (EARLY_STOP, a valid negative outcome).
P2 ~520/700, P3 ~330/450, P4 ~420/500 (NC/fixtures live in P4 per spec stage table); cumulative ~1,750 of 2,400 incl. 250 correction reserve.
Observation made during sanity probe: `physicsWorld.bodies.length` was 572 then 571 on two identical TABLET_MED loads of the instrumented build, so
body count can vary by 1 across cold loads; C/C calibration must treat it as noise, not as a mismatch.
