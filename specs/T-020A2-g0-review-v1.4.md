# T-020A2 Spec v1.4 — Claude-review G0 (2026-12-09)

Verdict: **APPROVE WITH CONDITIONS A2v14-C1..C6.** Design accepted (RAMP_030 replaces rejected SCALE_075; no gate relaxed). Manifest v1.1 is NOT frozen: it needs the pre-start reference gate (C3). Nothing is authorized by this review; D-194 is not reusable.

Reference: main c3a570f2, BASE index.html sha256 d1a2f20a…a082, CACHE `vh-2026-12-02-02`. D-013 re-check: branch protection required PR, enforce_admins=true, no force push/deletion; rulesets empty. No gemini/T-020A2ab branch and no open code PR (Gemini stopped before editing).

## Source verification (read-only)
- dt: `Math.min(Math.max((now-lastTime)/1000,0.001),0.05)` (12659); frame order unchanged: physicsWorld.step then `vehicle.update(dt)`. "Advance once per update by dt, first frame 100*dt/0.30" matches accepted S0d hook arithmetic.
- Branch order gas > brk (100 if forwardSpeed>2.0) > neutral 6; handbrake overrides (rear 0.85, brake rear 65 / front 0). Spec §2.1 table matches source.
- Exit (9166-9173): STATE.mode='FOOT' ... `STATE.currentVehicle=null`; no speed gate, so exit while service-braking at speed is possible. After exit the car falls to the final parked `else` (8714, `setBrake(35,i)`), reached on its next update, i.e. after one physics step.

## Conditions
- **A2v14-C1 (B exit restore): necessary for exact BASE parity, narrow, recommended for approval.** Without it an exited MONSTER carries a ramp value (<=100) for one physics step where BASE carries 100. Leak is bounded to one step and only softer than BASE, so risk is low, but the allowance is ~3 lines inside the exit branch, guarded by positive B elapsed, writes four brakes to 100 then clears elapsed, before `currentVehicle=null`. If Martin declines: B elapsed must still be cleared, and the one-step residue is disclosed as a known deviation (no other lifecycle hook).
- **A2v14-C2 (gate):** eligibility is the semantic predicate in §2.3, never `frictionSlip===3.1` / `brakes===100`. State field name pinned at implementation (`_rampT`, per instance, absent=0).
- **A2v14-C3 (pre-start reference gate):** before manifest v1.1 freezes, reproduce the complete combined reference with production-patched copies of index.html (A expression `3.1 * 1.10`, RAMP_030 with the C2 gate, exit restores) using only the accepted S0c/S0d scripts unchanged: S0c matrix incl. P3b (54 non-MONSTER..., MONSTER brake rows), Q5 (33 moving), Q6 (9 moving), S0d straight stops; 3 seeds x 3 fresh sequential processes; prove combined RAMP_030+A digest equals accepted V_RAMP_030 on MONSTER straight stops and V_BASE/V_B1_1.10 elsewhere; classify every moving key. Tooling: my existing scratch patch generator (9 lines) and comparator (16 lines) are reused; no new repo test source; scratch lines disclosed, not counted against the repo caps. Requires Martin's separate explicit authorization (spec forbids unauthorized probes; I ran small scratch probes during this G0 and disclose that).
- **A2v14-C4 (caps):** accept 150 production (A 80 / B 60 / shared 10) and 850 tests, combined 1000; 90% STOP lines as in §5. Ledger: Gemini's report shows 0 lines authored, no branch, no PR (verified: no gemini/T-020A2ab ref). Planned cumulative 4240 + 900 (old v1.3) was 5140; replacing the unspent v1.3 envelope with 1000 gives 5240. Attribution counted cumulatively, including copied helpers and failed attempts.
- **A2v14-C5 (delivery):** D-193 Y unchanged; D-195 device baseline method (PR #285) applies; release only after independent PASS, CI, both baselines, Martin acceptance; CACHE bump by Claude-review only.
- **A2v14-C6 (process):** Claude-review does not edit the design; any gate failure STOPs back to ChatGPT/Martin. Gemini starts only on a fresh separate "授權" after C3 passes and manifest v1.1 is frozen (D-196 registers the spec; D-194 not reused).

## Addendum — pre-start reference gate result (2026-12-09)
A2v14-C3 executed after Martin's approval; PASS, see `specs/T-020A2-s1-manifest-v1.1.md` (manifest v1.1 frozen). C1 (B exit restore) and C4 (caps 150 + 850, combined 1000) approved by Martin as read from a bare "批准".
