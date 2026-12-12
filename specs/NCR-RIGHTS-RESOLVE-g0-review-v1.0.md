# NCR-RIGHTS-RESOLVE G0 review v1.0 (D-263)

Date: 2026-12-12. Reviewer: Claude-review. Spec: ChatGPT NCR-RIGHTS-RESOLVE v1.0 (29,194 B, sha256 57baf4be9676f7996b3a0e8d46cbd7b053f80b8a0dea58f6db3fbf1a312bfc23, verified on receipt), design BASE bec68afe. Verdict: **APPROVE WITH CONDITIONS**. Stored but NOT registered: registration needs Martin's approval of the text and of the new allowance. Nothing is authorized. Main protection checked at the last review (D-261, #351..#352 era): required PR, enforce_admins, no force push/deletion, rulesets 0; rechecked before the registration PR.

## Answers to the ten G0 points
1. New separate 3+1 allocation, old 16/16 untouched: confirmed. Needs Martin's own-words approval of the new allowance (the old one was spent on a different decision).
2. Hidden discovery: none in the text. But the spec itself says exact URLs are not yet established, and the retained evidence only holds makehumancommunity/makehuman and static.makehumancommunity.org URLs (licence pages, LICENSE.md, LICENSE.ASSETS.md, system assets page). No MPFB repository or release URL is in retained evidence; the only MPFB pointer is the manifest website (static.makehumancommunity.org/mpfb.html). See C2.
3. Dependency matrix and init scope: matches D-262 (11 files). The D-257 count is 217 png in the package, 216 reported slider icons; the freeze must list members, not counts.
4. Sufficiency criteria for directory/release-level rights: acceptable, as long as C4 holds.
5. Source availability and hashing: needs the zip privately re-attached by Martin again (D-262 temp copy deleted), hash verified first.
6. G1/G2/G3/G4/G5/G6/G7/G8 preserved: yes.
7. Zero execution/acquisition/generation/cost: yes, subject to C3.
8. RR01-RR09: adequate. RR03/RR04 depend on C3 and C5.
9. Fail-closed, no automatic continuation: yes. D-262 and the BLOCKED Stage H stay unchanged.
10. Separate approvals: confirmed; sequence REG, FREEZE, authorization quoting the list hash.

## Conditions (conditions win over the spec text)
- C1 Registration only after Martin approves the full text and the new 3+1 allowance in his own words. IDs assigned then.
- C2 Source feasibility: before FREEZE, Claude-review lists which exact URLs can be taken from retained evidence or from the pinned zip's manifest. If an exact MPFB upstream URL cannot be frozen that way, FREEZE stops and returns to Martin; no discovery search is allowed first and none is counted as free.
- C3 Method must be frozen per slot and it must be known what bytes come back. A WebFetch-style tool returns a model-processed answer, not raw text, which is the G6/B8 limit: such a result alone cannot close a question that needs an exact clause. Primary-text methods (for example a raw file read through a method that returns bytes) are preferred only if their counting is established in G0/FREEZE and Martin approves the method; otherwise the slot is recorded as processed-only evidence. Each fetch, redirect, failure and offset read counts one attempt.
- C4 Directory/release-level rights count only if the document names the scope, the release or commit, and the exact path or directory of the dependency, and a provenance step ties the pinned member bytes to that upstream revision. Identity by upstream byte or hash comparison must be limited to what an approved attempt actually returns; a hash is identity, not permission.
- C5 One attempt may return a manifest-level source (for example a directory listing with per-file identifiers) if the frozen method allows it. That would be one counted attempt and must be planned in FREEZE, not improvised.
- C6 Zip re-attachment: Martin's separate private approval, whole-file hash 45,956,992 B and c075b3e9...2dad before any reading; temp extraction deleted afterwards. Reviewer's read-only standard tools only (hash, list, read), no new scripts; if a member manifest cannot be made without a script, return for method revision.
- C7 Independence: this is same-reviewer documentary work. Before authorization, the frozen URL list and method are given to Gemini as a read-only review in English (Martin relays). Findings are recorded; Martin can waive in writing.
- C8 L04 stays a reserved follow-up slot; use needs one reviewed refreeze approved by Martin. Unused slots expire at closure.
- C9 Report states plainly that "documentary complete" is not "rights sufficient", the operational status stays BLOCKED or REVIEW_REQUIRED, and Stage H stays unregistered regardless of the result.
- C10 No environment setting is changed by this task (sandbox network and Default environment untouched).

## Martin must
1. Approve the reviewed text with these conditions (own words).
2. Approve the new 3+1 retrieval allowance (own words).
3. Later, separately: approve the method and zip re-attachment, and authorize the frozen URL list by its hash.
Production BLOCKED; production_admitted=false.
