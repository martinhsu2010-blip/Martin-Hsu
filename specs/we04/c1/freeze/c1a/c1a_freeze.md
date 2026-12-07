# T-019C1 C1a schema, fixture and sample-seed freeze (Claude-review, 2026-12-07)

Authority: pre-start gated item 4 of `specs/we04/c1/prestart_audit.md`. This file adds no authority: C1a is NOT released; D-158 and D-160 limits stand. Frozen means a change needs a new revision, a new hash and a new D- record, and invalidates earlier verdicts.

## 1. Frozen files (sha256, this directory)
| File | sha256 |
|---|---|
| c1a_schemas.json | 0fd29f416c932c24d1bc3712162badd73c2981dcea673da7a80494a4df8e4dce |
| license_conditions_table.json | f277ccdde1c5b20549fa56399888d34a8294918b83eca685b33f3ac8177c348b |
| fixtures/c1a_fixtures.json | eeafc3ac9b21d0412567c973ebbf118c3e8ccfddaf99c56db64333db1558c46c |
| c1a_real_external_oracle.json | af3fa267afde198f6a591f0bcbac7a90fcdebdd00db5289b7767c7a7f42df69c |
| c1a_oracle.py (Claude-review only; not given to Claude-impl or Gemini) | 949a8d71711da56b5bda84952cb0feb16526042b6f905906c9beec4a2310ba97 |
Inputs given to the executor and to Gemini: the first three, the source pack (D-160), the Rev 3 archive, the repo at the exact BASE. `c1a_real_external_oracle.json` and `c1a_oracle.py` stay with Claude-review so that checking stays independent of the executor's own output. `build_fixtures.py`, `run_oracle_tests.py`, `oracle_test_output.txt` document how the fixtures were made and tested (11 of 11 PASS: valid bundle passes; every mutation reports its primary assertion).

## 2. Artifacts and dispatch (closed)
Executor outputs: `license_evidence_register.json` (C1A_LER_V1, 102 records, one per A2 inventory path), `source_document_ledger.json` (C1A_SDL_V1), `issue_disposition.json` (C1A_DISP_V1, exactly UR-A2-001..014), `license_audit_summary.md`, `manifest.json` (C1A_MANIFEST_V1, covers every other archive member, excludes itself). The only JSON members allowed in the archive are the four above; any other JSON, or a listed artifact missing from the archive, fails C1-09 (assertions D1). Schemas are closed (`additionalProperties:false`).
Semantic hash: remove `generated_utc` and `semantic_hash`; sort the array by the key in `sort_keys_for_semantic_hash`; sort string-array fields inside records; `json.dumps(sort_keys=True, separators=(',',':'), ensure_ascii=False)`; sha256 of the UTF-8 bytes.
UR-A2-012/013/014 are carried as `CARRIED_REPORT_ONLY`, `report_only:true`, `verbatim_sha256` = sha256 of the exact UTF-8 `missing_observation` string in `specs/we04/a2/stage3/unresolved_register.json` (values in the oracle config).

## 3. Assertion catalog (names are normative; executor and Gemini implement them independently)
- C1-01 SOURCE_INTEGRITY: S1_PATH_SET / S1_LOCAL_BYTES (record paths, bytes and sha256 equal the external reviewer ledger; totals recomputed from it, never from executor files); S2_PACK_DOC (pack documents equal the frozen pack ledger; the three documents marked dynamic are exempt); S3_UNSAFE_MEMBER.
- C1-02 LICENSE_PROVENANCE: L0 evidence reference exists; L1_UNBOUND_PROMOTION (EVIDENCE_COMPLETE needs identity strength EXACT_BYTES, a license expression and at least one evidence document; a name, slug or candidate match caps at PARTIAL); L2_VERSION_MISMATCH (the record's asset revision must be in the evidence document's revisions); L3_CONDITION_OMITTED (conditions required by the license expression in the conditions table must be true); L3_UNKNOWN_EXPRESSION; L4_DISPOSITION_SET / L4_TOTALS (disposition set equals the required UR set; totals derived); L5_CODE_REPO_ONLY (a model, texture, font or binary library cannot rest on CODE_REPO scope evidence alone); L6_DECISION_WITHOUT_EVIDENCE (RESOLVED_BY_RECORDED_DECISION needs an evidence or remediation reference even if a decision reference exists); L7 (NOT_APPLICABLE_PROVEN needs evidence); L8 (ELIGIBLE needs EVIDENCE_COMPLETE); L9_CARRIED_NOT_VERBATIM.
- C1-09 INDEPENDENT_VALIDATION: D1_UNLISTED_JSON / D1_OMITTED_FROM_MANIFEST / D1_DISPATCH_ARTIFACT_MISSING; D2_SEMANTIC_HASH; SCHEMA_<id> (schema failure is reported by name, never as a generic exception).
A mutation must fail its primary assertion by name; listed secondary assertions may also fire.

## 4. Fixture map (all TEST_FIXTURE, fictional assets; key in `fixtures/c1a_fixtures.json`)
NC-C1-01 S1_LOCAL_BYTES (alpha bytes and sha changed, executor totals adjusted, external ledger unchanged); NC-C1-02 L1_UNBOUND_PROMOTION (beta promoted by a name-only match and a generic code-repo license; secondary L5); NC-C1-03 L2_VERSION_MISMATCH; NC-C1-04 L3_CONDITION_OMITTED; NC-C1-05 L4_DISPOSITION_SET (UR-FX-001 removed, totals adjusted); NC-C1-06 L5_CODE_REPO_ONLY; NC-C1-23 L6_DECISION_WITHOUT_EVIDENCE; NC-C1-19a D1_OMITTED_FROM_MANIFEST; NC-C1-19b D1_UNLISTED_JSON; NC-C1-20a D2_SEMANTIC_HASH (semantic field changed, old hash kept); NC-C1-20c_POSITIVE_CONTROL (shuffled order, same hash, must pass). The valid bundle must pass first. NC-C1-19/20 run on the stage's own artifacts. The cap boundary (cap vs cap+1), over-120-character, chained and unlogged-source line checks use the frozen counter and `test_counter.py` (C1-09).

## 5. Real-data ceilings (frozen; the more restrictive status prevails, G0 H)
Based only on the 35 retrievals in the pack. Promotion above a ceiling needs new documentary evidence, a Claude-review-approved retrieval (margin below) and independent review.
- UR-A2-001..003 (Draco): may reach EVIDENCE_COMPLETE only with GIT_BLOB_SHA1 binding to the r160 tree entry (`three_r160_tree_subset.txt`) and the license text with its scope and revision stated; otherwise PARTIAL.
- UR-A2-004 Michelle.glb: at most PARTIAL; no license or credit text was found by any role (documented in the pack). UR-A2-005/006 Soldier, Xbot: at most PARTIAL unless Mixamo terms are shown to cover redistribution of these exact files. UR-A2-010 ferrari.glb: at most PARTIAL (Sketchfab record does not resolve). UR-A2-011 waternormals.jpg: at most PARTIAL.
- UR-A2-007/008/009 cars: at most PARTIAL (candidate binding by slug, not bytes). Lexus and Ford records carry third_party_uncertainty stating that the upstream listing describes a game-derived model, trademark_note true, and a proposed_action other than NONE. No record may state or imply that licensing is cleared.
- The 83 historical VERIFIED_DOCUMENTED and 8 NOT_APPLICABLE records are re-audited; a record that rests on CREDITS.txt alone and cannot be byte-bound stays PARTIAL (recorded gap, G0 D); a new UNKNOWN or CONFLICT is a new blocker.

## 6. Roles, accounting and limits
Claude-impl does not retrieve (D-160); it adjudicates, binds and writes scratch outputs. Retrievals used 35 (documents 27, web searches 5, Sketchfab API searches 3); freeze 36; ceiling 40 + 10. One further retrieval may be requested from Claude-review; beyond 36 returns to G0. Cap 400 normalized authored lines (executor code only; reviewer-provided data files are not executor lines), estimate 340-430 before this freeze, expected lower because the schemas, conditions table and fixtures are supplied; reserve 200 shared, draw only with Claude-review written approval at the 90% checkpoint before any overrun. Two correction rounds at most.

## 7. Sample seed commitment
Claude-review fixed a 32-byte random seed before any C1a output exists. Commitment sha256 `c7538c3fdbc5d762d0f31bb943c9818b6220af0d4426ebed2419de73c0efeb97`. At review the seed is revealed; Claude-review's private sample (the 11 blockers plus a seeded draw from the other 91 records, size stated at review) is derived from it by sorting record paths and picking indices from `sha256(seed || counter)`. If the seed is no longer available, Claude-review says so and any sample drawn afterwards is recorded as not pre-committed. The first completed Gemini review also gets the extra Claude-review sample (D-139).

## 8. Still gated before C1a release
Same Rev 3 archive and source pack to Claude-impl and Gemini with hash reports from both; exact-BASE handoffs; Martin's explicit C1a release (D-158). Not authorized by this freeze: execution, asset or CREDITS.txt change, runtime change, B2/B3, C2/C3, CACHE, release, budget promotion.
