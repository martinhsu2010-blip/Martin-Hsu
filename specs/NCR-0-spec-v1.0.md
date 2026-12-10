# NCR-0 Spec v1.0 — NPC Asset Pipeline Readiness & Pilot Contract

Project: VICE HORIZON VI | Date: 2026-12-10 | Design owner: ChatGPT
Design BASE: `92a8c9e528862e25f970d79abbda330f716d76dc` | CACHE: `vh-2026-12-10-01`
Status: PROPOSED / G0 PENDING / NOT AUTHORIZED. Working ID only; Claude-review assigns registered task ID.
Implementer: Codex (Martin-selected for this technical stage). Independent reviewer: Claude-review. Art operator: unselected, capability must be proven separately. Risk: LOW for documentary-only scratch inventory with zero tracked/runtime change; HIGH if touching assets, rights decisions, loader or runtime (STOP and separate spec). Volume: SMALL. Routing: bounded technical GLB/rig/loader contract analysis and reproducible inventory, not art generation. No authority to execute by this spec.
Parent: NCR-master-plan-v1.0.md (local delivered SHA-256 `a5a71800a02cfe7b13a99fe4402f89c585759b4b55f2f10d896a9de1d2e46da4`). Companion: NCR-governance-amendment-v1.0.md (G-B draft; neither document supersedes policy until formally adopted).

## 1. Goal and source state

Define the smallest independently reviewable preproduction contract for eight original adult civilian visual identities, without creating assets or changing the game. Determine whether a realistic offline concept-to-rigged-GLB workflow exists and what exact rights and technical evidence will be needed. Output a readiness disposition, not a finished mesh, admission decision or guarantee of tool capability.

Martin selected C semi-realistic optimized style, C AI concepts plus separate 3D production, 8 identities, Codex, Claude-review, G-B and deferral of T-020D1. Last checked main above, latest D-233; C1 accepted D-224, C2 ACCEPT_EXISTING D-229, C3/C4 PARKED D-231/D-233. D1 not registered at inspected main; record deferral of the draft, not completion. No successor or parked task reopened. Preserve all WE-04 restrictions per companion amendment; C1d paused, no new asset approval. NCR-0 can be approved as a documentary stage only if G0 confirms its legal/protocol scope. If G-B adoption is required first, do not release NCR-0 until registration merged.

Read COLLAB.md v3.8, AGENTS.md, HANDOFF.md, TASKS.md, DECISIONS.md, specs/TEMPLATE.md, T-020 Master v1.1, WE-04C1 spec v1.1 and relevant C1a errata/C1b/C1c standards, NCR parent and companion, index.html and sw.js. Pin exact execution BASE after any docs registration. Reviewer independently confirms equivalence to design BASE or returns for revised source mapping. No historical binary rights inferred from existence. No need to rerun all VHAP stages merely to plan; G0 identifies any required missing evidence.

## 2. Source contract (verify locators at execution BASE)

| Source | Existing behavior | Protected consequence |
|---|---|---|
| index.html 7359–7434 | shared RealisticCharacter/capsule: mass 75 kg, radius .42 m, nominal height 1.8 m; NPC collision and recovery fields | no body or shared player change |
| 7451–7502 attachGLTF/fadeToAction | removes fallback, scale 1.02, offsets, shadows; clone and lerp NPC material color .48; named clip mapping with fallback; walkSpeed / 1.8 timescale | inspect arrays, tint, skin and clip mapping; no silent fallback or player change |
| 7584–7598 spawnNPCPedestrians | four lanes, fixed index/palette/direction/speed; initial DENSITY.npcs | preserve population, movement and distribution |
| 7607–7642 loadCharacterModels | Soldier player-only, Xbot even NPC index, Michelle odd, SkeletonUtils.clone; offsets pi vs 0 | separate ordinary NPC visual assignment only later |
| 9014–9047 NPC update | existing movement, knockedTimer, transforms, visibility cutoff and distant mixer skip | no animation scheduler, avoidance or AI change |
| 1580–1594 quality config | 11 presets; initial NPC counts 8–24, draw cutoffs 70/100/130/170 m | no hidden quality/population changes |
| sw.js PRECACHE | Soldier, Xbot, Michelle listed | no new path or CACHE edit in NCR-0 |

These are source-inspected observations, not measured mesh bounds, rig compatibility, file sizes, draw calls or device FPS. Existing code supports skinned clones and animations; it does not prove a new rigged file will load correctly. Current tint can distort new authored colors; future visual-only adapter may need isolated review. Current fallback removal timing and missing clip fallback may conceal defects; future candidate QA must verify explicit Idle/Walk/Run and safe attach. No edit now.

## 3. S0 scope: documentary first, no asset generation

S0a (only proposed eligible execution): read-only static inventory and preflight contract. No browser launch, rendering benchmark, download of binaries, generation, modeling, conversion, preview execution, installation, paid API, terms acceptance, login or upload. No branch/commit/PR/push by Codex. Runtime/asset/other tracked edits zero. Optional scratch extractor only if source inspection is insufficient; method frozen by Claude before execution. No access to personal/private inputs. Existing local files may be read for bytes/hashes only if G0 permits exact paths and they are already present in the reviewed checkout; do not fetch missing binaries. Document unavailable fields as UNKNOWN/NOT_RUN. Do not claim that a repository git blob SHA equals SHA-256.

S0a deliverables:
1. Baseline inventory: exact BASE, CACHE, tracked runtime identity ledger (read-only SHA-256 if available; separate Git blob IDs), character file roles/paths/known bytes, loader/rig/animation mapping, population counts and render cutoff, relevant dependencies, data gaps, source locators. No asset clearance. Inventory `models/Xbot.glb`, `models/Michelle.glb`, `models/Soldier.glb` (protected player) and actual needed local loader/decoder/clone dependencies; no scope expansion into unrelated assets. Raw model geometry may remain NOT_RUN at this stage; record why.
2. Tool capability matrix: concept tool (Higgsfield or alternative), 3D operator/tool (e.g. Blender), rig/retarget tool, GLB exporter, independent validator and private transfer path. Record actual available version, execution access, inputs/outputs, editable source export, rig/weights/animations, LOD and local preview capability, pricing/credits if known, rights evidence and operator. Mark VERIFIED_DOCUMENTARY vs UNVERIFIED vs UNAVAILABLE, distinguish published features from actual execution access. No service selected solely by name; no new credentials or tools installed. No operational claim from documentation. Capability probe execution belongs to separate future reviewed task if needed.
3. Rights requirements and route: review relevant VHAP standard and errata, prepare exact terms/input/output rights matrix for candidate tool routes. Documentary-only public authoritative terms retrieval allowed *only* after G0 freeze and separate S0a authorization; propose max 12 distinct document retrievals + 4 logged follow-ups (including failed attempts, bounded independently of lines). Freeze URLs/queries and evidence retention/privacy method. No binary downloads or account action. No blanket conclusion on legal rights. If unavailable, report SOURCE_UNAVAILABLE/BLOCKED; do not guess. Verify scope to use/modify/distribute downloadable GLBs and offline caching, attribution, required notices, third-party dependencies and plan applicability. New retrieval caps are not inherited from C1. No transfer of C1 reserve.
4. Pilot brief and technical contract: carry all 8 identities below; recommend P01/P02 first, Martin confirms before art. Specify file/rig/animation/LOD/texture/byte metrics and explicit prospective validation plan, not actual results. Freeze only readiness requirements in NCR-0; candidate production budgets remain proposals until measured and independently approved. Identify who can do actual art; Codex does not become a 3D artist by selection.
5. Draft NCR ledger/data contract: use companion GB-06/07 fields and VHAP vocabulary where compatible. Provide one synthetic non-admitted example, rights/dependency closure and future exact-hash gate controls. Do not fabricate real provenance, assign real asset IDs or decision IDs, mutate existing VHAP records, or mark any candidate admitted. Review compatibility with existing schemas; if mismatch, propose NCR namespace/version.
6. Readiness report: READY_FOR_NCR1_REVIEW only if documentary method, rights path, operator/transfer feasibility and required evidence are sufficient for a specific next concept-stage proposal; otherwise BLOCKED, SOURCE_UNAVAILABLE or INCONCLUSIVE with finite missing items and next decision. No automatic generation or pilot. A faithful negative report may be accepted as documentary work; not approval of its production outcome.

## 4. Eight concept slots and pilot target

| Slot | Brief (all fictional adults, original designs) |
|---|---|
| P01 | Downtown resident A: light casual shirt, jeans, sneakers |
| P02 | Downtown resident B: casual jacket, trousers, everyday shoes |
| P03 | Office worker A: shirt, slacks, optional integrated messenger bag |
| P04 | Office worker B: smart-casual jacket/blouse and trousers |
| P05 | Coastal tourist A: linen shirt, shorts, sun hat |
| P06 | Coastal tourist B: light summer top, trousers, small bag |
| P07 | Active commuter: sportswear, trainers, light jacket |
| P08 | City service worker: unbranded workwear, practical shoes |

No district reassignment, job or AI state changes. Clothing, silhouette, hair and accessory variation rather than mere recolor. No replica, identifiable person or copyrighted character reference reproduction. Later NCR-1 proposes eight consistent front/side/back neutral A/T-pose reference sheets, color/material guidance; images alone do not satisfy 3D delivery. P01/P02 proposed pilot first; remaining six held until independent pilot acceptance. NCR-0 does not produce those images.

## 5. Candidate technical contract for later pilot (not frozen, no current implementation)

| Metric | Proposal from parent plan |
|---|---|
| Format | self-contained glTF 2.0 GLB, local/offline, existing Three.js r160 supported extensions only |
| Geometry | LOD0 8–12k tris (cap 12000); LOD1 3–5k (5000); LOD2 800–1500; LOD3 300–500, counts include clothing/accessories |
| Material | opaque atlas preferred, <=2 material slots per LOD; actual mesh/pass counts separate |
| Texture | <=1024x1024 near; <=512x512 lower detail candidate, correct sRGB/linear and ORM semantics |
| Skeleton | common humanoid, <=65 deform joints target, <=4 normalized weights per vertex; finite matrices, valid indices, same hierarchy/pose contract across LODs |
| Transform | metre scale, Y-up, ground pivot, semantic +Z forward candidate, verify actual offset 0 and existing 1.02 attach scale |
| Animation | explicit Idle/Walk/Run, in-place; root translation drift <=.01 m per loop; original or independently rights-cleared clips; no root motion |
| Packaging | 2 pilot runtime files/deps <=4 MiB aggregate; 8 <=16 MiB aggregate; all LODs, shared bytes counted once; actual peak cache/storage separately measured |

Candidate LOD distance bands 0–15/15–35/35–60/>60 m until existing preset draw cutoff; 3 m hysteresis proposal, boundaries need future exact freeze. No actual NPC mesh LOD currently established by inspection; no LOD algorithm in NCR-0/first loader pilot. Prefer fixed single LOD in initial integration comparison, selected after measured old asset costs. No automatic lower quality, clipping, missing shadows or reduced population. Technical constraints must be validated against existing asset budgets, not treated as granted increases. Existing scale/foot alignment and physical capsule remain unchanged. Do not use unresolved legacy clips or skeletons as retarget basis unless separately rights-cleared.

Future QA must cover GLB parse/validate zero errors, supported extensions, embedded resources and dependency closure, finite geometry/weights/joints/clip tracks, clip semantics and loop seam/foot placement in actual playback; visual silhouette/deformation/clipping and textures at all delivered LODs; exact byte/triangle/material/joint counts; actual loader with independent skeleton instances, explicit clip mapping, failure-safe fallback, no tint corruption, no repeated per-NPC loads or duplicate meshes/mixers, player unchanged. Preserve existing physics, patrol, recovery, collision, save and offline. Numeric foot/pose tolerances and exact independent fixture method to be frozen in NCR-2, not invented as already tested.

## 6. Later runtime and device gates (planning only)

NCR-4 exact-hash rights admission and separate public-publication authorization must precede any public binary upload/PR; see GB-09. Actual runtime integration requires a new task spec, G0, lock, authority and exact hunk/path/hash allowlist. Future baseline compare existing Xbot/Michelle actual renderer.info.render.calls, triangles, geometries, textures, NPC update, physics step, cold/warm load and offline bytes with matched scene/seed/camera/pose/preset, plus actual moving scene separate. At least five paired physics/NPC timing measurements per PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH; median <=1.10x BASE candidate. Draw calls non-increase for matched scenes by default, any tradeoff requires pre-approved measured absolute/relative budget, not automatic. S26 Ultra PHONE_MED and Tab S11 TABLET_MED ?fps=1 matched baseline (D-195 method), full 60s windows, average >=30 FPS target or separately approved baseline-relative rule before runtime authorization. No inherited D-200/D-220 waivers. Headless not device FPS. Real-device visual/animation/feel, offline and rollback acceptance; all current AGENTS checks and WE-03 locks, D-101 local replay, A1/A2/C1 regression; exact commands frozen later. These are not NCR-0 execution requirements or waivers. No performance claims in NCR-0.

## 7. Envelope, evidence and method freeze

Only NCR-0 S0a proposed: runtime 0; tracked files 0; asset binaries created/acquired/modified/published 0; scratch authored executable lines <=80, checkpoint STOP at 72, reserve 0. Prefer no script. If needed one new scratch `ncr0_inventory.py` (outside repo), plus explicitly logged commands/fixtures counted inside the same 80; no persistent tests or CI wiring. Count every authored/copied/modified/deleted executable line, generated source, inline shell/commands and failed attempts cumulatively; no hiding code in data or chained commands. Prose/data-only evidence not executable source. Claude freezes counting method and exact command list before execution; if cap feasibility fails, return G0, not expand. No access to repo writes; no code PR. No actual paid tool credits; retrieval cap as §3. Later caps from parent are not granted (NCR-2/3 etc.).

Evidence package `ncr0_NOT_FOR_RUNTIME.tar.xz` proposed <=2 MiB, <=60 regular members, no symlinks/path traversal/nested archives or binary art; manifest over every member except MANIFEST.sha256 itself; exact archive hash separately; phone-accessible download via Martin-approved private route. No public hosting. Suggested files `baseline.json`, `tool_matrix.json`, `rights_matrix.json`, `pilot_brief.md`, `ledger_contract.md`, `readiness.md`, `source_line_ledger.json`, `MANIFEST.sha256`; evidence excerpts/terms snapshots only if lawful and within limit, otherwise precise locators/hashes and reviewer access; no credentials or private data. Freeze schemas, exact member list, safe transfer and reviewer source reachability in G0 addendum. Reviewer independently checks source counts, role map, sample ledger and every factual rights/capability claim against original evidence, verify 100% of package members and line accounting. No new binary or test execution to make readiness appear PASS. Inaccessible source blocks corresponding gate.

## 8. Acceptance gates and failure dispositions

| ID | S0a acceptance |
|---|---|
| N0-01 | exact BASE, CACHE, protected tracked bytes unchanged, zero repo changes; independent identity check |
| N0-02 | all 3 character roles and 11 preset counts and source behavior mapped with locators; unknown actual metrics labeled |
| N0-03 | complete tool capability/rights matrix including explicit unavailable/unknown; no unsupported production claims |
| N0-04 | 8 planning slots unique, no real admission; pilot brief and candidate contract consistent with parent |
| N0-05 | rights/required dependencies/terms/notice/transfer requirements stated; no invented clearance or external action |
| N0-06 | G-B conflict map, separate stage decisions, D1 deferral, all prior gates preserved |
| N0-07 | evidence package and original sources independently verified, caps respected |
| N0-08 | readiness result justified; later stages not authorized |

Review negative controls at design/method freeze (future synthetic-only if separately authorized inside 80 lines, else reviewer document check): wrong BASE/cache, changed tracked file, omitted protected player, wrong preset count, hypothetical tool treated as operational proof, missing terms/plan, unknown clip rights, missing dependency, fixture admitted, ninth identity, changed hash, public transfer before authorization, omitted notice, line cap exceeded. Freeze expected assertion per case; no claim executed tests in this proposal. If insufficient cap for meaningful executable checks, keep S0a documentary and explicitly defer automated tests; no vacuous PASS.

APPROVE at G0 only when exact policy conflicts and adoption sequence are resolved, method/caps feasible, scope read-only and no asset work, source reachability/evidence verification defined. APPROVE WITH CONDITIONS means conditions must be resolved before relevant stage approval. CHANGES REQUESTED for a gate leak, unclear authority, missing method or unworkable scope. S0a PASS means deliverable completeness within authorized scope, can coexist with BLOCKED for later art. STOP immediately on missing mandatory source, unapproved terms/account actions, generation/download/import/branch, scope drift, any runtime/tracked change, 72-line checkpoint, retrieval/byte/member cap, or missing private reviewer route. Report exact shortfall, no fallback implementation or broadened audit. No auto advancement. NO_CHANGE/PARKED remain valid planning decisions.

## 9. TASKS-ready entry (proposed, no IDs allocated)

NCR-0 | NPC Asset Pipeline Readiness | P1 proposed | Design ChatGPT | Implementer Codex | Reviewer Claude-review | LOW documentary-only / SMALL; HIGH changes excluded | Design BASE 92a8c9e5; execution BASE frozen after registration | NCR-0-spec-v1.0 + NCR-governance-amendment-v1.0 + binding G0 conditions | S0a documentary inventory, zero runtime/tracked/binary work; scratch <=80 (STOP72), reserve0; documentary retrieval <=12+4 | Status PROPOSED, G0 pending. Depends on reviewed/adopted applicable G-B policy and Martin separate authorization. D1 design deferred, no implementation. No NCR-1+, asset acquisition, admission, public publication, code, release or CACHE authorized.

HANDOFF ChatGPT -> Claude
Task: NCR-0 Spec v1.0 + G-B NPC-only Governance Amendment v1.0 / G0. Base commit: 92a8c9e528862e25f970d79abbda330f716d76dc. Read: COLLAB.md, AGENTS.md, HANDOFF.md, TASKS.md, DECISIONS.md D-151..D-158/D-163/D-167/D-170/D-171/D-172/D-224/D-229/D-231/D-233, specs/TEMPLATE.md, T-020 Master v1.1, WE-04C1 spec v1.1 and relevant errata/catalog/standards, current character source and sw.js, full NCR parent and both attached drafts.
Context: Martin chose style C, method C, eight NPC identities, Codex, Claude-review, G-B and D1 deferral. Existing governance forbids asset import; G-B is a proposed narrow amendment, not a waiver. S0a is documentary-only; art operator and actual capabilities are not verified.
Deliverable: read-only G0 on both drafts. Review exact redlines and authority sequence; verify source mapping, rights/terms/dependencies, tool/transfer feasibility, scope/caps, nonvacuous readiness and independent evidence. Return APPROVE / APPROVE WITH CONDITIONS / CHANGES REQUESTED. Present reviewed complete documents for Martin explicit approval, register only after approval; separately authorize S0a only after docs merge and pre-start freeze. No execution, generation, paid actions, binary acquisition/publication, repo modification, branch, PR, CACHE or release under this handoff. Preserve existing WE-04 gates, D1 deferral and C3/C4 PARKED; no future stage automatically opened.
SPEC: attached NCR-0-spec-v1.0.md and NCR-governance-amendment-v1.0.md.
