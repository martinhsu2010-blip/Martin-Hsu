# T-019C1 C1b result (VHAP catalog and data contract, policy-only) - 2026-12-08

Executor archive `we04c1_b_NOT_FOR_RUNTIME.tar.xz` (67,464 B, sha256 f85f6b8f79ac74ae555153a0db363ed5976876e613f1832f57054ba769ed5cb1; HTML page 90,510 B sha256 957731c7912291712c45f8c10157c72f48916b68779ed6cdb67358edda56f403). BASE 368fdbbf6a2ec4a625f1a73f2fb251833e861882. Rules: c1b_freeze.md plus supplements 1-3 (`specs/we04/c1/freeze/c1b/`).

## Verdict
C1b accepted by Martin (D-167). Policy-only: nothing is cleared, `production_admitted` is false everywhere, `migration_ready_object_ids` is empty. It is a catalog and data contract, not an admission. C1c/C1d are not authorized.

| Check | Claude-review | Gemini |
|---|---|---|
| Archive hash, HTML decode bit-identical, 201 regular members, 8 JSON, manifest 200/200 | PASS | PASS |
| Independent recompute (104 files vs git, 17 prototypes, 293 edges, 1,122 rows, storage 93/102/104, carried UR-A2-012..014) | PASS (oracle with real external data: 0 failures; CAT_EDGE_FIELDS and EXT_REQUIRED on real data) | PASS (own verifier, no reuse of executor code) |
| Semantic hashes (7), catalog_schema 6a8a97f1...5380 | PASS | PASS |
| Fixtures: original 16/16, supp2 33/33 (fixed part 3) | executor checker outcomes consistent | PASS, executor check.py parity 16/16 and 33/33 |
| Positive controls and gap propagation | PASS | PASS |
| catalog_report.md (7 deferred gaps, E-02/E-05/E-06/E-07, C1c/C1d must read c1a_errata.json) | PASS | PASS, 0 overclaims |
| Line accounting | frozen counter 556, 0 violations; total 589 of 650, reserve 90 untouched | PASS |
| Baseline regression (22 commands) | executor logs 22/22 before and after | 22/22 (own run) |

## Findings (no CRITICAL, HIGH or MEDIUM)
Gemini LOW 1-6: check.py reports but does not fail on a non-JSON member missing from the manifest (archive has none missing; verified by Claude-review); files_read.txt omits the fixed supp2 file and DECISION3; archived check.py stdout predates the final manifest; two catalog_report wording nits (UR-A2-013 presets, n up to 3 wording); substring '..' path test. None changes a delivered artifact. Executor commands seq 47-52 (manifest, final real check, pack, hash) are only in the delivery report; the packed outputs verify 200/200 independently.

## Reviewer-side defects fixed during preparation
Claude-impl's Step 0 found the freeze lacked an assertion catalog (supplement 1). Gemini's Step 0 found: semantic hash rule underspecified for nested arrays, no dedup rule, no file_catalog-to-edge assertion, fixture blind spots (supplement 2: new assertions CAT_EDGE_FIELDS and EXT_REQUIRED, 32 isolated-variant fixtures). Both reviewers then found S2-21 had no state difference because fixture external rows shared the state dict with the artifact; fixed (part 3 only) and the supp2 file re-hashed (supplement 3). The original frozen fixtures are unchanged.

## D-139 sample
Reviewers recomputed all 104 files, 293 edges and 1,122 rows in full instead of sampling. The seed commitment sha256 6c2476e9910dc791de0e03a48d84e18f0072ac986d9d6e1083018f749069218f is revealed here: seed bytes (hex) c4e41b48ac42d82a57c9341b0df1a482480128ee7d09b208bdb79699f3d5a813. Gemini used its own seed 20261208 for 10 files, 10 edges and 10 rows (all OK).

## Not done
No runtime, browser, asset, CREDITS.txt, sw.js or CACHE change; no C1c/C1d, B2/B3, migration, C2/C3. Seed hex is not a secret any longer. Claude-review's checks of the packed final archive are by hash and content only; seq 47-52 of the executor log were not inspectable.
