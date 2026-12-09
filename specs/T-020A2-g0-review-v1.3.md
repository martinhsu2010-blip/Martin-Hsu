# T-020A2 Spec v1.3 — G0 Confirmation (Claude-review, read-only)

Spec: `specs/T-020A2-spec-v1.3.md` (ChatGPT, sha256 346bb7c244b52adb64439647304bbe77c526ae232c93d3efbe82c51778532ee0). Manifest: `specs/T-020A2-s1-manifest-v1.0.md`. Base main 5f8d5dd9. Nothing is authorized by this review.

## Verdict: APPROVE WITH CONDITIONS (A2v13-C1..C4). A2v12-C1..C8 are confirmed as consolidated; the spec text stands except as amended below.

## Confirmed
C1 envelope 150 + 750 (nine caps, 90% STOP) as written; C2 slip proxy; C3 zero repeat noise with the frozen tolerances; C4 per-key gates; C5 parity table; C8 CI wiring stays Claude-only. Binding earlier conditions are preserved; D-013 re-verified today (required PR, enforce_admins true, no force push/deletion, rulesets 0).
Reviewer evidence (scratch production patch of the spec's branch table, S0c matrix with one variant, about 1 minute): 4374 of 4376 non-MONSTER parity rows are digest-identical to the accepted V_B1_1.10 / V_BASE rows (the other 2 are accepted rows carrying STEP_MISMATCH), all HEAD rows mm = 0, all MONSTER non-brake rows identical, MONSTER brake rows change as designed. Details in the manifest.

## Conditions
**A2v13-C1 (constant).** Boosted rear grip is written as `3.1 * 1.10`, not the literal 3.41 (the literal breaks bit parity: only 282/291 P1 and 819/1620 P2 digests match). Spec 3.41 is descriptive.
**A2v13-C2 (parity rules).** Manifest section 2 is the frozen parity matrix: accepted rows with STEP_MISMATCH are excluded and re-run; MONSTER brake rows are judged per key (class and heading bin) and by Spec 4.3, not by digest.
**A2v13-C3 (pre-release device test; spec section 6 ordering sentence).** No pre-release method is demonstrated, so the sentence "Martin must be able to test the exact candidate on both devices BEFORE the normal public release" cannot be met as written. I tested the obvious candidate: commit-pinned rawcdn.githack.com (HTTP 200, correct MIME, identical index.html bytes) but it injects a third-party ad script (carbonads) into the page, which stalls the game in my headless run (local load 10.7 s vs not ready at 90 s) and would contaminate FPS; .bin and manifest files 301-redirect to raw.githubusercontent.com. It is rejected for acceptance. GitHub Pages source cannot be read from here (API blocked). Remaining options: (X) a second public repo with its own Pages site and origin (own service worker and cache, exact commit identity, no ads), which Martin would create and give Claude-review push access to; (Y) D-191 as decided: normal release after independent PASS with CACHE bump by Claude-review, Martin tests on both devices immediately after, rollback is revert plus a new CACHE bump. Recommendation: Y, consistent with D-191, and the spec sentence is void; X only if others use the game. Martin must confirm; otherwise STOP/BLOCKED per spec.
**A2v13-C4 (ledger).** Spec section 5 ledger "about 4840" omits S0d's 300; planned cumulative is 5140 (manifest section 5). Martin's approval of the envelope is read against this figure.

## Needed from Martin
Approve the reviewed spec with C1..C4 and the manifest, confirm option Y (or X), then registration (D-192) and a separate "授權". The Gemini brief is written only after that.
