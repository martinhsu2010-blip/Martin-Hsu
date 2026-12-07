# T-019B1.5 P1 review (Claude-review, 2026-12-07)

BASE d2f6a341a9bee1b5eb7cd3e21294e13e85454fde. Verdict: APPROVE WITH CONDITIONS. P1 result EARLY_STOP/EMPTY (M06 BLOCKED).

Archive reviewed: we04b15_p1_NOT_FOR_RUNTIME.tar.xz, 47,876 B, sha256 7dc0f58ba67fb343a29cfe797739067d07e796d427161d82d0189a27f13129e3 (scratch-only, not committed, D-137).

## Independent checks
1. Hashes: P1 archive and four input archives match the input ledger; MANIFEST.sha256 (157 entries, none unlisted) all OK; index.html/sw.js unchanged.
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

## Codex archive review (D-137), partial: CHANGES REQUESTED, received 2026-12-07 13:41
Same archive hash. Reproduced 65 = 12 + 53 and 1,749/1,749 (53 x 33) candidate-load combinations with outside-record reference sharing (min 1-31, 26 bodies in DESKTOP_HIGH r1). Consistent with items 2-3 above; Claude-review's solo-body note (24 loads, STATIC_COLLISION record only) refines but does not contradict it, since Codex counts observed references of any record.
Disposition by Claude-review:
- Finding 1 (missing schema, dispatch, unresolved_register, gate_report, JSON audit_manifest): accepted as a recorded breach of a partial P1; no revised archive requested because P2/P3 are not started and an EARLY_STOP outcome needs no further deliverable.
- Finding 2 (semicolons, >120-char lines): recorded breach, same disposition (no retroactive cure).
- Finding 3 (M06 INCONCLUSIVE, not BLOCKED): both are non-pass evidence-level statuses and the eligibility result is identical (no candidate eligible). Record M06 as "BLOCKED (Claude-review) / INCONCLUSIVE (Codex)"; neither is readiness.
- Finding 4 (manifest review and BASE regression not done): the archive review is incomplete. Claude-review's own MANIFEST check passed (157/157; the earlier "156" was a miscount of mine, corrected after Codex). D-137 asks for a Codex review of the identical bytes, so completion or an explicit waiver by Martin is needed before the audit is treated as finally accepted.

## Codex completion review (received 2026-12-07 13:50): APPROVE WITH CONDITIONS
Same archive hash and BASE. MANIFEST 157/157 OK, no unlisted files or duplicates; four input archives match input_ledger_B15.json; BASE regression suites passed (urban_check and the first collision_check run needed a rerun after a timeout/interruption; offline/headless only, not browser or device acceptance); HEAD unchanged, tracked-file changes 0, 104/104 runtime ledger files match, index.html and sw.js hashes unchanged; no runtime file or asset in the archive.
Conditions accepted and preserved: (1) the 1,749/1,749 figure counts shared body references with outside records, not proof of a compound body with another building; the STATIC_COLLISION-only candidate correction stays on record; (2) M06 is BLOCKED (Claude-review) / INCONCLUSIVE (Codex), neither is PASS or readiness; (3) missing deliverables, source-format violations and the command-capture gap remain recorded breaches, no retrospective cure; (4) manifest count reconciled to 157 above.
D-137 cross-model review is now complete. Final audit acceptance remains Martin's decision.
