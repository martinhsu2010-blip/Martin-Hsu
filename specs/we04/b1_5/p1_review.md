# T-019B1.5 P1 review (Claude-review, 2026-12-07)

BASE d2f6a341a9bee1b5eb7cd3e21294e13e85454fde. Verdict: APPROVE WITH CONDITIONS. P1 result EARLY_STOP/EMPTY (M06 BLOCKED).

Archive reviewed: we04b15_p1_NOT_FOR_RUNTIME.tar.xz, 47,876 B, sha256 7dc0f58ba67fb343a29cfe797739067d07e796d427161d82d0189a27f13129e3 (scratch-only, not committed, D-137).

## Independent checks
1. Hashes: P1 archive and four input archives match the input ledger; MANIFEST.sha256 (156 entries) all OK; index.html/sw.js unchanged.
2. 33-load intersection (B1 key(); FIELDS height_m, semantic_type, precision, l_candidate): CITY_ORIGINAL seen 202 / in all 33: 12 / identical 12; CITY_INFILL seen 1,104 / in all 33: 226 / attrs differ 173 / identical 53. 65 = 12 + 53. No duplicate keys. 165 pair comparisons.
3. Collision bodies: counting records of any family, every one of the 53 candidates has at least 1 non-candidate co-member in every load (min 1-31) - reproduced. Correction: candidate CITY_INFILL/-28000/-268000/50ec1eab7a27992a has a single-shape body in 24 of 33 loads (IGPU, PHONE, TABLET); its only "outside" co-member there is the STATIC_COLLISION record. It shares a body with 8 other infill only in the 9 DESKTOP loads. M04 BLOCKED still holds (52 of 53 share with other buildings; this one differs by preset).
4. M06 BLOCKED confirmed structurally against BASE: shared InstancedMesh and windowData in buildCityInfill, cameraBlockers merged by batchStaticMeshes, original-building window offsets and the async facade kit not provable from the archive. Not a per-line re-verification.
5. Lines: own count 498 (wc over src and inline), within the 500 cap.
6. main protection: required PR yes, enforce_admins true, force push off, deletion off, rulesets 0.

## Recorded breaches (not retroactively cured; P2 not started)
- 10 semicolon-chaining tokens in 5 inline files (implementer disclosed 6 lines).
- Over-120-character lines in inline scripts; early commands not logged.
- No schema/dispatch/gate_report/unresolved_register/JSON audit_manifest; no reuse of accepted B1 code.

## Conditions
A. The "shares a compound body with non-intersection objects in all 33 loads" sentence in audit_summary.md is superseded by item 3 above.
B. The breaches above stay on record.

Empty set is a valid audit outcome and is not migration readiness. migration_ready_object_ids stays []. B2/B3/C1, migration scope, canonical layout, runtime change and release remain NOT authorized.
