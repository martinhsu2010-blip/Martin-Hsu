# T-019B1 pre-start audit (Claude-review, 2026-12-05)

Result: PASS with gated items. Registration only; no execution started.

| Check | Result |
|---|---|
| Design/evidence reference | main 31e559ed4d4b2d4ec659a81d3e223ad303559a90 (PR #230 merged, D-125 present) |
| Runtime tree vs A2 BASE | index.html sha d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, sw.js sha d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329, CACHE vh-2026-12-02-02: byte-identical |
| Stage 1 archive | we04a2_stage1_raw_evidence.tar.xz, 1,012,304 B, sha256 74c9e970ae33cb16198fb14004fc6c8293401b808b909ba5965d9ee1c2c18ded: verified locally; 33 LOAD_<PRESET>_r1..r3.json present; records carry audit_id, match_key, footprint, height_m, collision_definition_refs, runtime_body_refs, districts, precision |
| Pair data | 55 unordered pairs are computable from the 33 per-record loads (11 presets); 8 pair summaries in git are summaries only |
| Mandatory suite on main | see `mandatory_suite.txt` |
| NC constructibility | NC-01/02/05..10/15..20 constructible on real or derived data; NC-03 and NC-14 require TEST_FIXTURE; NC-04 adds a record derived from a roof visual_ref; NC-11/12/13 mutate B1-derived membership/ownership output (fixtures fixed at Stage Q, confirmed by Claude) |
| Tree pool | DESKTOP_HIGH TREES 1,216 records with POOLED_INACTIVE refs (NC-10 constructible) |

Gated: Martin supplies the archive to Codex and Claude; Codex verifies size/SHA first (else SOURCE_UNAVAILABLE and STOP); exact execution BASE and Codex handoff issued by Claude after the registration PR merges.
