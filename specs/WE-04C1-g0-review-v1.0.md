# T-019C1 / WE-04C1 Spec v1.0 — G0 review (Claude-review)

**Verdict: APPROVE WITH CONDITIONS.** Date 2026-12-07. Reviewed: `WE-04C1-spec-v1.0.md` (220 lines, as handed off by ChatGPT), against main `8d2696c7ef3c55662017b7955006199983087aa6`. Reviewer: Claude-review. This review authorizes nothing: no execution, legal clearance, asset import or removal, B2/B3/C2/C3, runtime change, CACHE, release or budget promotion. Registration needs Martin's explicit approval of the spec plus conditions A-L, separate decision records, and preflight PASS (spec §2.3).

## 1. Verified against the repo (no change needed)

| # | Check | Result |
|---|---|---|
| V1 | A2 Stage 2 Rev 3 archive | `we04a2_stage2_raw_evidence.tar.xz`, 47,216 B, sha256 `13d37314…0e85`, execution BASE `2549a506…` match `specs/we04/a2/claude_verification.md` |
| V2 | License register | 102 records = 83 VERIFIED_DOCUMENTED + 8 NOT_APPLICABLE + 11 UNKNOWN; the 11 paths equal UR-A2-001..011 in `unresolved_register.json` exactly (3 draco, Michelle/Soldier/Xbot/ferrari/waternormals, 3 Sketchfab cars) |
| V3 | Edges and usage | 204 + 89 = 293; 102 x 11 = 1,122 |
| V4 | 104 vs 102 | 56,783,418 - 56,774,544 = 8,874 B = `sw.js` 7,848 + `CREDITS.txt` 1,026; the spec's "derive at actual BASE" is right |
| V5 | 54 planning slots | Master §6 text matches the family counts 8/12/10/8/10/6 and 32/19/3; row sums (5+3+0, 7+4+1, 6+4+0, 5+3+0, 6+3+1, 3+2+1) and column sums (32/19/3) check; 59.26/35.19/5.56 % correct |
| V6 | Caps | 400+650+300+500 = 1,850; +200 = 2,050 |
| V7 | Controls | 22 NC IDs, seven two-variant rows (10, 11, 16, 17, 19, 21, 22) = 29 variants; stage split NC01-06 / 07-13 / 14-16 / 17-22 = 6+7+3+6; every gate C1-01..10 has at least one NC |
| V8 | Roadmap | Master §11: C1 depends on A2 + separate policy approval; C2 on C1 + B3 + asset permission. Unchanged. B2/B3 stay BLOCKED |
| V9 | Decisions cited | D-139 (first Gemini review gets one extra Claude-review sample), D-142 (capability test only; no Gemini archive review was completed), D-137/D-144 (not inherited) are quoted correctly |
| V10 | Branch protection | main: PR required, enforce_admins true, no force push, no deletion |

Review priorities 1, 2, 4, 9 (as to facts), 11 and 12 are satisfied as written. Item 12 (no retrospective permission) is correctly stated in §1, §3.1 and C1-02; condition F closes the one loophole I found.

## 2. Conditions (must be fixed in a spec revision or frozen at pre-start before registration)

**A. Correction reserve is internally inconsistent (priority 7).** §4 says the 200-line reserve is "within each stage cap, cumulative only; no added stage allowance" yet the total is 2,050 = 1,850 + 200. If no stage may exceed its cap, the reserve can never be spent and the true ceiling is 1,850; if it can be spent, the stage caps are not caps. Fix by one rule: a stage may exceed its cap only by drawing on the reserve with Claude-review's written approval at the 90% checkpoint; stage hard maximum = cap + approved draw; all draws sum to at most 200; the hard STOP is unchanged.

**B. Source reachability must be tested per role before registration (priority 3).** Preflight item (3)/(5) is necessary but not enough. A quick test from the Claude-review sandbox today returned: raw.githubusercontent.com 200, threejs.org 200, sketchfab.com 200, polyhaven.com 200, github.com blob page 403, kenney.nl 403. Reachability differs per host and per role, and I did not test Claude-impl's or Gemini's environment. The frozen source map (one primary + one corroborating source per blocker and per historical source group) must record, for each URL, whether each of the three roles can retrieve it. A source that only one role can reach needs a stated route (reviewer retrieves, or Martin supplies the document) before C1a is released.

**C. Retrieval ceiling is tight; freeze the count (priority 3).** The register has 13 source groups (9 third-party: Poly Haven, three.js r160, Fontsource, three.js examples, Draco, Sketchfab cars, Kenney, cannon-es, meshoptimizer; 4 project-original). 11 blockers x (primary + corroborating) + 9 third-party groups = about 31 before failures, against the ceiling of 40 plus 10 follow-ups, and failed attempts count. The frozen source map must show the planned count; if it exceeds 36 the spec returns to G0 rather than raising the ceiling.

**D. 91 non-blocker records rest on CREDITS.txt only (priority 3/5).** All 91 non-UNKNOWN records have `license_locator = CREDITS.txt` (verified). Without a binary download, exact-byte binding of most Poly Haven (51) and three.js (24) files will not be possible, so most of the 102 will end PARTIAL. State the rule now: a historical VERIFIED_DOCUMENTED record that stays PARTIAL for lack of byte binding is a recorded gap, not a blocker; any record found UNKNOWN or CONFLICT becomes a new issue in a separate C1 namespace and blocks the positive downstream gate exactly like the 11.

**E. UR-A2-012/013/014 have no home (priority 5).** The register assigns 14 entries to T-019C1 (the 11 blockers plus 012, 013, 014). The spec calls 012-014 "historical report-only usage notes" but never says where they are carried. Map them to the C1b usage crosswalk (C1-05) and the C1d unresolved register, text unchanged.

**F. A Martin decision must not convert a missing-evidence blocker into RESOLVED (priority 12).** `RESOLVED_BY_RECORDED_DECISION` requires "independent evidence and actual decision", but no control tests it. Add supplemental control NC-C1-23 (C1-02): a disposition set to RESOLVED_BY_RECORDED_DECISION with no evidence reference and no verified remediation reference must fail. It is supplemental, so the 22 IDs / 29 variants stay as stated.

**G. Dispatch and determinism controls only run in stage d (priority 8).** C1a and C1b already emit JSON artifacts and §3.2 requires closed dispatch and repeat/shuffle hashes, but NC-C1-19/20 are assigned to stage d. Run NC-C1-19/20 on each stage's own artifacts at C1a, C1b and C1c, and count their lines in each stage estimate.

**H. Rights-status disagreement default (priority 9).** Gemini returns APPROVE/CHANGES REQUESTED with evidence; Master G0 C5 keeps labels with Claude/ChatGPT. Add: where Gemini and Claude-review differ on any rights status, the more restrictive status stands until a recorded resolution, and neither reviewer's verdict alone promotes a status.

**I. Line estimate must be a real artifact, not arithmetic (priority 7).** The B1.6 lesson is that the first estimate missed about 100 command lines. Pre-start must freeze a per-stage estimate built from the actual commands (including the nine AGENTS commands, archive packaging, retrieval commands, mutants), with the counter tested on boundary fixtures (cap, cap+1, >120 characters, `;` chaining, unlogged command). If any stage estimate exceeds its cap, return to G0.

**J. Regression scope (priority 8, 10).** The WE-03 "mandatory" list must be frozen at pre-start as the Node-only checks that exist in `tools/test/` (for example `we03_frozen_sections_check.mjs`, `we03_c3_visual_lifecycle_check.mjs`, `we03_c4_lod_controller_check.mjs`, `we03_d_collision_lifecycle_check.mjs`, `we03_e1_predictive_scheduler_check.mjs`, `we03_e2_destination_readiness_check.mjs`, `we03_f1_*`). Browser checks are excluded, so a D-101-style INCONCLUSIVE cannot trigger the spec's "BLOCKED". Decide at pre-start that no browser smoke is run: with zero runtime change, byte identity (C1-01) plus the Node suite is sufficient, and the no-performance-measurement disposition stays simple.

**K. Brand and trademark note for all four cars (priority 3).** The investigation table mentions brand uncertainty only for `ferrari.glb`. Add it to UR-A2-007/008/009 (Ford, Lexus, Porsche) as well; the documentary question is the same, even though it is not a license finding.

**L. Archive availability (priority 2).** My sandbox has no copy of the Stage 2 Rev 3 raw archive. Martin must confirm he still holds the original 47,216-byte file; if not, preflight returns SOURCE_UNAVAILABLE and the spec's own rule applies (no substitute). For phone transport the archive goes in an HTML wrapper with byte-identical embedded bytes and a verified size/hash.

## 3. Assessment of the new exceptions (priority 10)

- **Scratch-only, archive-only delivery (§2.3):** acceptable under COLLAB §5.2 as a task-specific exception on the D-126/D-137/D-144 pattern; it is not inherited. The cost is that no validator stays in the repo; reproducibility depends on the archive hashes and Martin retaining the archives. I will record each stage archive SHA in `specs/we04/c1/` as for A2.
- **C1-specific no-performance-measurement disposition:** acceptable only while every runtime byte is identical to the execution BASE and the A2 BASE; any difference revokes it automatically (STOP, reclassify HIGH). It needs Martin's explicit approval as its own decision.
- **Bounded documentary research (§2.2):** acceptable with conditions B, C and K. The prohibitions (no binaries, no login or circumvention, no accepting terms, no personal data, no connection to runtime) are adequate.

## 4. Observations for Martin (no change requested)

1. **Expected outcome is C1_POLICY_ONLY.** Resolving the eight player-provided/example models and the three Draco files needs evidence that may not exist, or a separate remediation task (replace or remove), which C1 does not authorize. C2 also needs B3, which is BLOCKED. So C1's practical value is governance and, above all, a documented view of rights risk in what is publicly distributed on GitHub Pages, not a quick path to C2.
2. **Cost.** Two Claude conversations plus Gemini, up to 2,050 authored lines. Releasing only C1a first (as the spec does) limits the first commitment to the rights census; the later stages can be declined.
3. **First completed Gemini review.** This will be Gemini's first completed cross-model review and the hardest kind (external evidence, rights judgment). The D-139 extra sample and condition H are the protection.
4. **Public distribution risk.** After C1a, Martin decides separately whether and when to remediate any asset that stays unproven. C1 itself never removes or relicenses anything.

## 5. Next steps (not authorized by this review)

1. Martin decides whether to approve the spec with conditions A-L. ChatGPT revises for A, D, E, F, G, H, K (spec text); B, C, I, J, L are pre-start/preflight items that Claude-review performs before registration.
2. After approval: registration PR (T-019C1, next free decision IDs, recorded separately: priority shift, spec and conditions, routing, scratch-only exception, bounded research, no-measurement disposition, caps and accounting, C1a-only release).
3. Preflight PASS, then the exact-BASE C1a handoff. Nothing starts before Martin's explicit C1a release.
