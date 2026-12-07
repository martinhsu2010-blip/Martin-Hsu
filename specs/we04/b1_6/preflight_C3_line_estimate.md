# T-019B1.6 preflight C3: line-estimate matrix and reuse ledger (Claude-review, DRAFT; estimates, not measurements)
Counting: Black 24.10.0 width 120 for Python, parser-backed statement audit for JS; every authored line counts (patch generator, harness glue, schemas, fixtures, logs capture, packaging).

## Reusable byte-identical sources (hash frozen at BASE)
| Source | sha256 prefix | Use | Not used |
|---|---|---|---|
| tools/test/we03_e2_browser_check.py (217 lines) | 06c6122b71415bff8b55 | import constants DEVICES, GPU_SPOOF, READY, serve() | FREEZE, run(), SAVE_FIXTURE, main() (FREEZE replaces requestAnimationFrame and the harness writes a save; both forbidden in acquisition/control) |
| tools/test/we03_f1_browser_check.py (559 lines) | 98487b0051ad46fa2521 | reference only (make_init_script pattern) | everything else (state mutation, replay) |
| B1 accepted stage_q key()/FIELDS, canonical JSON helpers | from stage_q.py | identity/canonical hashing | none |
Importing e2 has no side effects at import time (main() is guarded); reuse is by import, so the imported lines count 0 and wrapper lines count.

## P1 estimate (cap 500): estimated 430 to 520 new normalized lines. Headroom about 0.
| Component | Est. lines |
|---|---|
| observer patch (H, S1, S2, B1, B2, K1, K2, K3, K4 additive JS) | 95 |
| patch generator: anchored insertion with surrounding-hash check, strip-and-recover verifier | 70 |
| isolated launch, per-preset environment, readiness predicate, snapshots (3x1 s) | 85 |
| whole-world static fingerprint JS + canonicalization | 85 |
| capture, serialization, closed schema dispatch for P1 records | 60 |
| command/attempt log capture, line counter, manifest | 45 |
| package/STOP reserve | 40 |
| Total | 480 (range 430 to 520) |
Risk: P1 can exceed 500. If the pre-start estimate of the final design is above 500 the spec must go back to G0 (C3 rule), not start. Reviewer-owned diagnostic harness (C/C calibration, paired physics, draw calls) is outside the executor cap and is retained and hash-listed.

## P2 (cap 700): about 520. Reuse of the P1 patch and harness; adds 9-preset matrix driver (60), visual/consumer graph builder (190), raw capture schema (80), shared-consumer closure (90), logs/package/STOP (60), headroom 180.
## P3 (cap 450): about 330. Collision membership and definition analysis (160), shared dependency edges (70), validation (60), logs/package (40).
## P4 (cap 500): about 420. Validator and 20 NC mutant fixtures (180), determinism and shuffle (60), regression integration (60), manifests/line-boundary fixtures (80), package (40).
## Corrections 250 reserve; cumulative first-pass estimate 480 + 520 + 330 + 420 = 1,750 of 2,400.
Finding: only P1 is tight; the cumulative cap is comfortable. Recommendation: keep the caps; require the executor to freeze the final P1 design and a line count before the first browser run.
