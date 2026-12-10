# NCR-0 Spec v1.0 and G-B NPC-only Governance Amendment v1.0 — G0 review (Claude-review, 2026-12-10)

Documents: `specs/NCR-0-spec-v1.0.md` (sha256 68bcd5ed4332f79203a06ae6583ebce58b5a259c20fa9f1b0bd3bd5f6dd9e714) and `specs/NCR-governance-amendment-v1.0.md` (sha256 2cbae484221b7b6546ccfb816e706bcb50724b3cc8bf0f881e443c1ccc9e2e0c). Design BASE 92a8c9e5, CACHE `vh-2026-12-10-01`. Parent plan `NCR-master-plan-v1.0.md` was NOT supplied to me; every number I rely on from it is marked below. Nothing is registered, adopted or authorized by this review.

## Verdict
**APPROVE WITH CONDITIONS** for both drafts, as a design. Neither takes effect until the conditions below are written into revised documents (v1.1), Martin explicitly approves the complete documents, and a docs-only registration PR merges. NCR-0 execution then needs a separate Martin "授權". G-B is reconcilable with existing governance, so no BLOCKED policy decision is required, but Martin does have to make one genuine policy decision (condition G-C1).

## Conflict map (what G-B actually changes)
| Governing text | Exact clause | Conflict with G-B | Required redline |
|---|---|---|---|
| T-020 Master v1.1 §4 (spec lines 108, 110, 112) | "No new external assets, asset binaries, textures, vehicle models, asset replacement or removal"; "No expanded use of unresolved assets..."; "No license clearance, CREDITS.txt edits..." | NCR creates and later admits new character binaries and may retire old ones | Add an addendum: these three lines do not apply to children of the separately governed NCR workstream for roles NCR-P01..P08 only; they still bind T-020A..G in full. Master is not rewritten; the addendum carries the precedence rule. |
| Master §2 (lines 64-70) | T-020 "does not depend on ... New asset admission" | Compatible: NCR is not a T-020 child | State expressly that NCR is not a T-020 child and T-020 stays asset-free. |
| Master line 75-79 | "No other D-151 dependency, asset or authorization restriction is superseded"; "All unresolved asset rights remain unresolved" | None, if NCR never claims to clear legacy rights | Keep GB-11/GB-12 sentence that NCR does not clear Xbot/Michelle/Soldier or any VHAP asset. |
| D-151 (and D-152..D-158) | WE-04 C2 requires positive C1 gate, accepted B3 and separate asset permission; C1d paused | G-B says NCR is not C2 and does not satisfy its prerequisites | Keep as is (GB-12). Add: NCR may not be cited as evidence toward C2/C3, and C2 may not cite NCR admissions. |
| WE-04C1 v1.1 / VHAP (C1a-C1c, D-163/167/170) | Policy and evidence accepted only; no real admission; `production_admitted=false` for all seeds | NCR needs a real admission step | Admission under NCR uses a separate NCR ledger and its own decision records; it does not edit VHAP records or statuses (GB-07 already says so). |
| AGENTS.md line 16 | Implementers must not add or change binary assets | A future publication needs binaries in the repo | Unchanged for every implementer. Only the maintainer path in GB-09 (Claude-review-prepared, Martin-authorized, exact paths and hashes) may add them. Add: the binary may reach Claude-review only through a Martin-approved private transfer. |
| COLLAB v3.8 | No asset-specific clause found; parallel design/rights research is allowed | None | None |
| CREDITS.txt | Soldier, Xbot, Michelle, ferrari and waternormals are "from three.js examples, rights per original author" | Not changed by G-B | Keep; NCR does not edit CREDITS.txt before G-PUB. |

Precedence rule to write: for an NCR child, the adopted amendment governs asset creation, rights and admission; for everything else (code PR rules, CI, locks, CACHE, device gates) AGENTS.md, COLLAB and the Master govern unchanged. Where unclear, the more restrictive text applies.

## Source verification (main 92a8c9e5)
- NCR-0 §2 locators match: `attachGLTF` scale 1.02, tint `lerp(…, 0.48)` on cloned materials, clip-name mapping (idle/agree, walk, run), fallback to `animations[0]` and `[1]`; Xbot even NPC index, Michelle odd, Soldier player only; `sw.js` precaches the three. 11 preset NPC counts (142 rows) and the 70/100/130/170 m draw cutoffs match D1 review facts.
- **Static baseline (read from the three GLB files, not yet an S0a deliverable):** Xbot 2,930,032 B, 49,112 triangles, 67 joints, clips agree/headShake/idle/run/sad_pose/sneak_pose/walk. Michelle 3,276,888 B, 28,106 triangles, 65 joints, 4 textures, clips **only SambaDance and TPose**. Soldier 2,160,468 B, 11,376 triangles, 49 joints (player). So the proposed NCR LOD0 cap of 12,000 triangles is far below today's NPC meshes (49k and 28k): the new characters would be much lighter, not heavier.
- **Possible existing visual defect (not seen on screen, only derived from the files and the loader):** Michelle has no clip named idle or walk, so the loader falls back to Idle = SambaDance and Walk = TPose (a 0.07 s static pose). Odd-index NPCs may therefore slide in a T-pose while "walking" and dance when knocked down. Please look at the game once; this also bears on D1.
- Repo is public (Pages host), so any binary in a PR, branch or Pages is public at once; GB-05/GB-09 are correct to treat that as a publication event.

## Conditions on the amendment (G-B)
- **G-C1 (Martin policy decision):** G-B creates a standing exception to the Master's "no new assets" for eight NPC roles. This needs Martin's explicit approval of the final complete text, recorded as a decision that names Master §4 lines 108/110/112 as modified by addendum. Without it the amendment stays unadopted.
- **G-C2 Redlines:** attach the exact addendum text above (scope, precedence, "NCR is not a T-020 child", no use as C2 evidence).
- **G-C3 Registration mechanics:** G-POL is a docs-only PR (the amendment, the addendum, DECISIONS, TASKS) with Martin merge; no stage opens by adoption. Adoption must precede any NCR-0 authorization.
- **G-C4 Real art operator:** GB-02/GB-03 name no operator. Before NCR-1 the operator must be a named person or tool route with proven capability; Codex and Claude-review are not 3D artists. This session's connector list shows 3D and image tools (Higgsfield) exist, but their terms and output quality are unverified; a capability probe is a later reviewed stage, not NCR-0.
- **G-C5 Publication/integration ordering:** GB-09 must state that for this repo "publish" and "deploy" coincide on Pages unless a release plan proves otherwise. Admission never implies publication. Add the private transfer route for binaries to Claude-review (Martin uploads to the chat; no public link).
- **G-C6 Retiring the old characters:** replacing Xbot/Michelle is a separate removal decision with rollback; NCR does not delete them (GB-09 already forbids silent overwrite; add the explicit sentence).
- **G-C7 GB-07 labels:** use only existing VHAP vocabulary plus NCR namespace; no new legal-approval labels (already in text; keep).
- **G-C8 D1:** record D1 as deferred under D-234 (the D1 G0 PR is separate and still undecided); never as completed.

## Conditions on NCR-0 (S0a)
- **N0-C1 Sequence:** NCR-0 registration and authorization only after G-POL merges. NCR-0 scope stays documentary.
- **N0-C2 Who does what:** terms retrieval (up to 12 + 4 documents) is done by **Claude-review** with WebSearch/WebFetch inside a frozen URL list; Codex's checkout and cloud have shown no reliable web access. Codex's part is the repository and GLB inventory only. If Martin prefers Codex for everything, Codex must first prove web reachability for the listed hosts, otherwise report SOURCE_UNAVAILABLE.
- **N0-C3 Executable budget (feasible):** one scratch script `ncr0_inventory.mjs`, cap 80 lines, STOP 72, reserve 0. It reads the repository files only and prints: SHA-256 and byte size of the three GLBs and `sw.js`/`index.html`; per GLB the glTF JSON counts (meshes, triangles, materials, textures, joints per skin, extensions, animation names with duration and channel count). I have already seen these numbers, so Claude-review will recompute independently; Codex must reproduce them byte for byte.
- **N0-C4 Baseline requirement added:** the baseline inventory must include per-GLB triangle count, joint count, textures, clip names (item above), the loader's actual clip mapping result for each file, and the fallback outcome. This turns the T-pose question into a documented fact.
- **N0-C5 Evidence form:** replace the `.tar.xz` (Codex cloud cannot return archives) with a plain-text bundle ("=== FILE name sha256 bytes ===") plus a readable REPORT; hash of the whole file given in the report. Member and size caps unchanged as upper bounds.
- **N0-C6 Readiness is non-vacuous:** READY_FOR_NCR1_REVIEW requires, for at least one concept route and one 3D route, documented terms covering generation, modification, redistribution of the output as a downloadable game file and offline caching, a named operator and a private transfer route. Otherwise BLOCKED with the finite missing items. A negative result is a valid, accepted outcome.
- **N0-C7 No account actions:** no login, upload, purchase, terms acceptance or credit use by anyone in NCR-0 (already in text; keep). Connected tools in this session are not to be called for generation in NCR-0.
- **N0-C8 Contract numbers stay proposals** (§5 table). Parent-plan values could not be checked by me.

## Not verified by me
Parent plan `NCR-master-plan-v1.0.md` (sha a5a71800...) was not supplied; GB/NCR gate numbers that depend on it are taken from the two drafts only. No terms of any service were retrieved in this review.

## Next steps (nothing authorized)
1. ChatGPT revises both documents to v1.1 incorporating G-C1..G-C8 and N0-C1..N0-C8 (including the addendum text).
2. Claude-review re-reviews v1.1.
3. Martin explicitly approves the complete documents; docs-only registration PR (T-021A for NCR-0, NCR-1+ as later children) and Martin "合併".
4. Only then, a separate "授權" for NCR-0 S0a.
