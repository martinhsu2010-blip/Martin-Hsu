# NCR-MIN-HUMAN G0 review v1.0 (D-261)

Date: 2026-12-11. Reviewer: Claude-review. Spec: ChatGPT NCR-MIN-HUMAN Spec v1.0 / Option C, design BASE 4e983c32. Verdict: **APPROVE WITH CONDITIONS** (Stage R only; Stage H stays unregistered). Conditions win over the spec text.

## Recorded
- Martin chose option A after D-260 (accept enable evidence with the exit-139 caveat; no diagnostic rerun), and the scope route "Stage R first, Stage H conditional" (Option C). D-260 INCONCLUSIVE is not rewritten.
- Operator routing (ChatGPT handoff, Martin's explicit selection): Stage R executor Claude-review; conditional Stage H operator Claude-impl; recommended cross-model reviewer Gemini and independent fresh Claude-review, both still awaiting Martin's separate reviewer confirmation (COLLAB §1.1). Routing only; Stage R findings go back to ChatGPT before Stage H is frozen; no execution authorized.
- Main protection re-checked at review: [true,true,false,false], rulesets 0.

## Stage R conditions
- R1 Source: Martin privately re-attaches the same zip; Claude-review verifies size 45,956,992 B and sha256 c075b3e9...2dad before reading. Mismatch or absence = SOURCE_UNAVAILABLE/BLOCKED. No download, no public link, no terms retrieval.
- R2 "0 executable lines" is read as: no MPFB or Blender code is imported or run, no new implementer script. Claude-review's read-only inspection of the zip text (hash, list, extract-to-temp, grep, static reading with standard tools) is reviewer tooling, as in D-257, and is not counted against any implementer ledger. Extracted files live in a temp directory, are deleted afterwards, and nothing from the zip is stored in the repo.
- R3 The "smallest genuine human creation operation" is identified from the source only (registered operator id, parameters, call chain). Nothing is guessed or taken from hasattr-style checks. If the source does not show one clear operation, that is a finding, not a gap to fill.
- R4 Dependency matrix classes per spec: present in package / read or executed at init / contributing to geometry. Each required item carries path, hash, licence evidence locator, use, attribution, VHAP status, open question. UNKNOWN or CONFLICT on any mandatory item keeps Stage H BLOCKED. A complete negative report is valid and expected as a real possibility (D-257: morph targets, rig definitions, textures, icons carry no licence text).
- R5 Output: one report file in specs/ (matrix as text), no blanket G1/G3 closure, G2/G8 not waived, GB-03 conclusion stated.
- R6 Rights scope for Stage R is reading licence text only. It grants no right to run or use any asset.

## Stage H conditions (all apply only if Stage R is accepted and the spec is refrozen)
- H1 Not registered, not authorized. Needs a new G0 after Stage R, with real operator and dependency allowlist frozen.
- H2 Martin must restate in his own words the rights scope for local, non-saved use of the exact listed assets (the earlier E9 scope covered only enabling the pinned add-on code).
- H3 A fresh resource scope has no MPFB installed, so the install-and-enable prerequisite must be part of the frozen script and counted. The 40/STOP 36/reserve 0 envelope must be re-justified against that; the ENABLE run needed 26 physical non-blank lines for enable only. Same physical non-blank line convention, frozen before authorization.
- H4 "In memory only" is defined as: no model file (.blend, GLB, autosave), core dumps disabled; MPFB's own log/config text files inside the scratch tree are allowed and listed in the scratch diff.
- H5 Evidence must include sha256 of the executed script and of both pinned inputs, and a before/after file listing of the scratch tree (the gaps Gemini named in D-260 review).
- H6 Gemini pre-release review of the script (two rounds as before), Claude-review dry-run on a dummy where feasible, authorization quoting the script sha256, implementer acknowledgement first. Operator is Claude-impl per Martin's selection; reviewer confirmation (Gemini, fresh Claude-review) is still needed from Martin before Stage H registration.
- H7 Exit 139 stays INCONCLUSIVE for process stability even if the mesh checks pass; no suppression or forced exit status.

## Martin must
1. Approve the reviewed text (with these conditions) so Stage R is registered PROPOSED.
2. Re-attach the zip.
3. Separately say 授權 before Stage R reading starts.
4. Later, before Stage H registration: confirm Gemini and fresh Claude-review as reviewers (COLLAB §1.1). Not needed for Stage R.
Nothing is authorized by this review. Production BLOCKED; production_admitted=false.
