# F-6 teardown timing clarification (DESKTOP_HIGH, 120 buildings)

Original records are unchanged. Two files hold the evidence: `prestart_probe_sweep_cycle_a1.json` (batch row) and `prestart_probe_f6_teardown_rerun.json` (isolated rerun with explicit teardown timing, same script plus a start/end timer).

**1. 65 s versus 84,471 ms.** In the batch probe `wallTd` is `performance.now() - wall0`, where `wall0` is set when the sweep loop starts. It therefore contains the sweep (`wallMs` = 19174 ms) plus the teardown wait: 84471 - 19174 = 65297 ms. The audit's "about 65 s" is that difference. They are the same attempt, two different intervals. No measurement was rewritten.

**2. Definitions.** Teardown start = the call to `e2.teardown('F2PRE')` (after the actor body was removed). Teardown end = the first observation where `e1.snapshot().state === 'OFF'` and `e2.snapshot().state === 'OFF'`, polled once per rendered frame with the game paused and `w.step(1/60)` each frame, cap 150 s. The batch JSON did not store the start time separately (hence the subtraction); the rerun stores `dbg.tdMs`.

**3. Different attempts?** Batch and rerun are separate attempts of the same configuration with the same code. The very first attempt (60 s cap, discarded from the final JSON by the rerun with the 150 s cap) ended with `off = false` and no verified completion; that is why the cap became binding F-6.

**4. TEARDOWN_PENDING.** `teardown.state` is the value returned synchronously by `e2.teardown(...)` at call time (the request was accepted and still pending). It is not the final state. It is the same field in every row; the rerun renames it `dbg.tdReturnState` to avoid confusion.

**5. Final observation that establishes teardown.** After the wait: E1 `OFF`, E2 `OFF`, D `OFF` (0 owned bodies, 0 in world, 0 pending removals), C3 `OFF` (0 active handles, no error), `lastCleanup` outstanding handles 0, disposal failures 0, collision-group bodies in the world 0, no mid-step mutation.

**6. Invariants.** A-RES-02, A-RES-03, A-COL-02 and A-COL-03 hold in both the batch row and the rerun (zero violations).

**Rerun result:** sweep wall 19145 ms; teardown 65381 ms (batch: 65297 ms, difference 84 ms); final states OFF/OFF; handles 0; disposal failures 0; collision bodies 0.

**Binding F-6 (approved by Martin):** drivers wait at least 150 s wall for teardown at population 120; record the actual duration; a timeout without verified completion is INCONCLUSIVE; a correctness violation is FAIL; no runtime change.

**Approved A2 method:** see `prestart_audit.md` A-1e. Derived window duration = 1000 × N / Avg; run FPS = (N2 + N3) / (N2/Avg2 + N3/Avg3); at cap 30 the B4 reference is 29.1 FPS and the inclusive INCONCLUSIVE band is 29.0127 to 29.1873 FPS (±0.3%); percentiles are never averaged.
