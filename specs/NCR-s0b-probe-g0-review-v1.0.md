# G0 Review: NCR-0 S0b Addendum v1.0 and NCR-PROBE Spec v1.0

Reviewer: Claude-review. Date: 2026-12-10. BASE main 839e9006. Texts reviewed unchanged:
- `specs/NCR-0-S0b-documentary-follow-up-addendum-v1.0.md` (sha256 09630e3c65175e4c8c75b4877aa3b0b28083580cf52e92a08a35fa1abb700e6d, 17,508 B, verified against the handoff).
- `specs/NCR-PROBE-capability-verification-spec-v1.0.md` (sha256 cacbfed14a4cba411aded2df4c4990f1c0293b471d604f30c4d710133098adf4, 23,257 B, verified).

## Verdict
- S0b addendum: **APPROVE WITH CONDITIONS** (documentary only; conditions B1-B7 below bind the freeze and the report, no text change needed).
- NCR-PROBE: **APPROVE WITH CONDITIONS as a proposal text only** (conditions P1-P6). It is filed unregistered; nothing in it is released. Registration needs S0b accepted first, then a re-review of actual tool/rights/operator evidence.
No retrieval, installation, generation, account action, binary, transfer, code or CACHE change is authorized by this review.

## Checks against the handoff's ten items
1. D2 deferral and PR #330: PASS. #330 was closed unmerged with no retrieval from its list. Decision ID D-240 was never allocated by it.
2. Retrieval allowance: PASS. 9 of 16 used; initial 4 and follow-up 3 remain; frozen list in `specs/T-021A-s0b-terms-url-list-v1.json`.
3. TEXT route and non-vacuous readiness: PASS with B3.
4. Exact MPFB component rights: PASS with B2, B4.
5. Claude-impl / Codex / fresh Claude-review separation: PASS with P3, P4.
6. Installation and transfer boundaries: PASS with P1, P2.
7. A1-T before A2: PASS.
8. Rig, skin, animation and GLB validation: PASS; P5 on caps.
9. Two-run repeatability: PASS.
10. Probe B conditional only, no NCR-1 release: PASS.

## S0b conditions
- B1 Discovery accounting. The addendum allows at most 2 metadata-only discovery queries restricted to official domains. The freeze used exactly 2 such queries. Earlier exploratory searches in this conversation (the route-3 round and one MPFB lead search) predate the addendum, are not retrievals and are not rights evidence. This is disclosed in the URL list.
- B2 Component rights. R02 targets the per-asset table for the system assets. Discovery snippets (not evidence) say core assets are CC0 but that the community asset index added a CC-BY section for some system-asset materials on 2026-07-24. The report must therefore read each planned asset's licence row and list any attribution duty; optional packs are not cleared by it. A blanket "all CC0" statement is not acceptable.
- B3 TEXT route. R04 and R06 cover the output terms of the assistants that author the written brief and the later parameters. The report must say what is and is not established and keep the caveat that copyright in AI-authored text is not settled by those terms. The brief is not embedded in the game file; that distinction must be evidenced, not asserted.
- B4 Output clause. R03 (primary licence text) must be read for the assets and output sections, including any exception conditions. Community threads on a bare-mesh restriction stay leads until the primary text is read.
- B5 Package-internal licences. Licences or manifests that exist only inside the official add-on package cannot be read without an authorized install. S0b may not close them; they are recorded as unresolved and move to probe A1 as documentary inspection after separate installation permission.
- B6 Private transfer evidence. D-239 said only text bundles were demonstrated. The project upload folder also holds earlier binary attachments from Martin (zip, mp4, tar.xz). That shows binary attachments of those types can reach Claude-review, but a GLB specifically is not demonstrated. The report must state this precisely and leave GLB receipt to A1-T.
- B7 Readiness. If B5 or the named operator/environment remain open, the disposition stays BLOCKED with a finite list. A documentary rights sufficiency for a harmless fixture must be stated separately from production readiness, as the addendum already requires.

## Probe conditions
- P1 Installation. A1 must freeze the allowlist against the actual reachability of the operator's environment. Typical agent environments reach package registries and GitHub, not every vendor site. A Blender distribution through a package registry may be the only reachable official route; this is a hypothesis to test, not a claim.
- P2 A1-T. The primitive GLB must be sent by Martin as a direct attachment. If the file type is refused, STOP; no text or base64 workaround.
- P3 Codex scope. Codex cloud cannot take ZIPs or binary evidence (plain-text bundles only, as seen in C4 and NCR-0). The spec's SOURCE_UNAVAILABLE rule for Codex would trigger on any GLB. Pre-decide at registration that Codex reviews text evidence only (scripts, metric JSON, hex/field dumps); byte-level verification of binaries is by fresh Claude-review.
- P4 Reviewer independence. "Fresh Claude-review" means a Claude-review conversation that has never shared a conversation with Claude-impl. This role qualifies; it must stay so.
- P5 Caps. A2 at 220 lines (STOP 198) is tight for MPFB workflow, rig, three clips and validation; report overruns as STOP, do not silently split. Caps stay proposals.
- P6 Registration. NCR-PROBE stays unregistered until S0b is accepted, rights/operator/environment are re-reviewed, and Martin approves separately.

## Disposition of the ten route conditions
All ten are incorporated by ChatGPT's drafts; this review adjudicates them independently as above.

---
# Addendum: G0 re-review of v1.1 (operator change to Codex)

Date: 2026-12-10. Martin chose to try Codex first as conditional operator. Texts reviewed unchanged:
- `specs/NCR-0-S0b-documentary-follow-up-addendum-v1.1.md` (sha256 9237dc944bf37031a3a107caaa5fe8a55ee4233b39db1f977714810705b46216, 19,125 B, verified).
- `specs/NCR-PROBE-capability-verification-spec-v1.1.md` (sha256 c36bfce64c893cf141511d114199a22d7b3d8aa6096a5a67167e351e102a6a37, 34,444 B, verified).
The v1.0 texts and the verdicts above stay on file as history. v1.1 supersedes them for registration.

## Verdict
- S0b addendum v1.1: **APPROVE WITH CONDITIONS** (B1-B7 retained, B8-B9 added).
- NCR-PROBE v1.1 including NCR-CAP-C: **APPROVE WITH CONDITIONS as unregistered proposal text** (P1-P6 retained as amended, C1-C5 added). CAP-C is not registered and not authorized.

## Added conditions
- B8 Mutable URLs. WebFetch returns processed text, not raw page bytes. "Bind to retrieved version/hash" therefore means: record exact URL, retrieval time (if shown, any commit shown) and a SHA-256 of the text as received by Claude-review. This is evidence of what was read, not of the page's own bytes. The ledger must say so.
- B9 R06. The Anthropic slot is removed. R06 stays reserved and unfrozen; any use needs a reviewed refreeze with an exact Codex-specific URL, and no discovery allowance remains (2 of 2 spent). The frozen list is `specs/T-021A-s0b-terms-url-list-v2.json` (replaces the never-merged v1 list). 4 initial + 3 follow-up remain; 9 of 16 used.
- C1 Network presets. If the Codex environment settings offer only broad or preset internet access rather than exact hosts, the "exact hosts only, no unrestricted internet" rule cannot be met: STOP and return to Martin. Do not accept a broader preset as equivalent.
- C2 Reviewer-side tools. C3 requires fresh Claude-review to reopen the editable .blend. That needs Blender or the official Python module in the reviewer environment, which is a package download and a possible script-execution surface (untrusted .blend). It must have its own permission, auto-execution of embedded scripts disabled, and fit the reviewer allowance (40 lines in CAP-C). If it cannot be done, the .blend "independent reopen" check is INCONCLUSIVE and goes to Martin; the GLB check (header, JSON, accessors, counts) is feasible with built-in tools, as shown in S0a.
- C3 Additional reviewer. Recommendation for Martin: omit the extra cross-model reviewer for CAP-C only (harmless primitive, scratch, no rights or game impact), because fresh Claude-review already verifies bytes and metrics; decide Gemini or omission for Probe A at its own registration. This is Martin's decision, not inferred.
- C4 Stale checkout. CAP-C needs no repository content beyond identity; the identity and governance-access check must not become a reason to modify the checkout. Keep STOP-on-unverifiable as written.
- C5 Order. S0b registration, then S0b acceptance, then CAP-C registration with its own G0 on the actual environment settings Martin reports (C0), then CAP-C authorization, then A-stage review. No step releases the next.

## Cross-checks
D-239 preserved. PR #330 closed unmerged. D2 deferred. TEXT route. NT$0. No public candidate files. Original quality targets unchanged. No authorization from this review.
