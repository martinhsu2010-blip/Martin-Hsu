# NPC Character Renaissance (NCR) — Asset Remake Master Plan v1.0

Project: VICE HORIZON VI | Date: 2026-12-10 | Author: ChatGPT (design owner)
Design BASE: `92a8c9e528862e25f970d79abbda330f716d76dc` | CACHE: `vh-2026-12-10-01`
Status: PROPOSED / DESIGN ONLY / G0 pending. NCR is a working title, not a registered T-number.
Reviewer: Claude-review. Technical implementer: pending Martin's selection. Art production operator/tool: pending capability and rights review. Risk: LOW for design-only documentation; HIGH for any asset production/admission, loader, animation or runtime integration boundary. Volume: LARGE overall, SMALL per technical child. Route bounded repetitive work to Gemini Stage 3 where appropriate, technical rig/loader correctness to Codex or separately approved Claude-impl. No authority to generate/acquire assets, run probes, execute tools, spend credits, create branches, submit PRs, import files, change runtime or release.

## 1. Decisions, baseline and scope

Martin selected style C (semi-realistic mobile-friendly visual style), method C (AI concept design + separate 3D modeling, rigging and optimization), and eight initial character identities. These are design directions only. The goal is a visibly more varied ordinary adult civilian population, not more simultaneous NPCs, nor a remake of the player, traffic or gameplay.

At inspection, main ends at D-233. T-020C1 accepted (D-224), T-020C2 ACCEPT_EXISTING (D-229), T-020C3 and T-020C4 PARKED (D-231/D-233), not repaired or closed. T-020D1 design has been proposed but not registered on inspected main. Proposed sequencing: defer D1 tuning until Martin separately decides whether NCR should precede it; do not mark D1 parked or closed by inference. Preserve all accepted and parked dispositions.

Read COLLAB v3.8, AGENTS, HANDOFF, TASKS, DECISIONS, specs/TEMPLATE.md, Master T-020 v1.1, D-151..D-158, D-163/D-167/D-170/D-171/D-172 and relevant VHAP records before any registered child. D-172 supersedes D-151 runtime priority only. T-020 Master §§2/4 explicitly exclude new assets, replacement/removal, asset-rights clearance and budget promotion. WE-04 B2/B3/C2/C3 gates remain unchanged; C1d paused; all live ownership LEGACY and migration_ready_object_ids=[]. D-121 limitations remain, no budget promotion. This plan cannot amend any of those rules by itself.

Source observations at Design BASE (no measurements):
- index.html 7378ff: shared RealisticCharacter class, 75 kg capsule with radius 0.42 m and nominal height 1.8 m; existing fallback mesh, gameplay position, orientation, collision and recovery must not change in a visual-only task.
- 7451–7502: attachGLTF removes fallback before attaching, applies 1.02 scale, sets modelForwardOffset, sets shadows, clones/tints NPC mesh materials globally, creates AnimationMixer and name-maps Idle/Walk/Run with fallback behavior. Whole-model tint can distort skin/hair and authored clothing; material arrays, asynchronous failures, scale/origin and clip aliases must be checked. Do not assume compatibility of an arbitrary generated GLB.
- 7584–7598: four existing patrol lanes, existing count, direction, walkSpeed and eight-color palette. 7607–7642: Soldier.glb is player-only, Xbot.glb for even pedestrian indices, Michelle.glb for odd, SkeletonUtils.clone and NPC offset 0. Preserve player path exactly.
- 9014–9047: body-to-group sync, visible cutoff by quality (70/100/130/170 m for LOW/MED/HIGH/ULTRA), mixer skipping when far, existing locomotion and recovery. There is no demonstrated skeletal mesh LOD implementation for these pedestrians. No animation scheduling change under asset creation.
- sw.js precaches existing Soldier/Michelle/Xbot files. New paths, rights, cache size and offline availability need explicit approval and Claude-only release work. No existing file deletion or overwrite in the pilot.
- QUALITY_CONFIG NPC counts: PHONE_LOW 8, PHONE_MED 10, TABLET_LOW 8, TABLET_MED 12, TABLET_HIGH 14, DESKTOP_MED 16, DESKTOP_HIGH 16, DESKTOP_ULTRA 24, IGPU_LOW 8, IGPU_MED 12, IGPU_HIGH 14. These are initial preset counts, not a promise of dynamic population. Preserve exact effective population under quality transitions.

## 2. Art direction and eight planning identities

Use original fictional adult characters, no identifiable person, celebrity, trademark, branded apparel, copied game character or ripped asset. Reference GTA/Forza only as broad quality/atmosphere inspiration, never as a source to copy geometry, textures or animations. Consistent natural anatomy and materials across identities; no appearance ranking or beauty standard. Neutral pose and ordinary nonsexual clothing.

| Slot (planning only) | Concept | Distinctive clothing / silhouette |
|---|---|---|
| NCR-P01 | Downtown resident A | Light casual shirt, jeans, sneakers |
| NCR-P02 | Downtown resident B | Casual jacket, trousers, everyday shoes |
| NCR-P03 | Office worker A | Light business shirt, slacks, messenger bag if integrated |
| NCR-P04 | Office worker B | Smart-casual blouse/jacket, trousers, practical shoes |
| NCR-P05 | Coastal tourist A | Linen shirt, shorts, sun hat |
| NCR-P06 | Coastal tourist B | Lightweight summer top, trousers, small bag |
| NCR-P07 | Active commuter | Sportswear, trainers, light jacket |
| NCR-P08 | City service worker | Unbranded workwear, practical shoes |

All identities are visual archetypes, not jobs, AI roles, spawn districts or behavior changes. Final hair, body variation, colors and accessories subject to Martin's concept review. No occupation-specific animation or interaction in the pilot. Proposal: first make P01 and P02 as technical pilots, then the remaining six only after the same pilot pipeline passes. Eight unique identities remain the target; variants via material color do not count as extra models.

## 3. Proposed technical asset contract (not an approved budget)

Use GLB/glTF 2.0 supported by the existing vendored Three.js r160 loader. Local files only, no runtime network or new decoder/dependency. Verify with the actual loader and a local/offline preview before integration. Original editable modeling source and export settings must be retained outside game runtime. No silent decimation of rigged meshes without deformation test.

| Field | Candidate target |
|---|---|
| LOD0 | 8,000–12,000 triangles per complete character, hard candidate cap 12,000 |
| LOD1 | 3,000–5,000, cap 5,000 |
| LOD2 | 800–1,500, cap 1,500 |
| LOD3 | 300–500, cap 500; only if deforming silhouette is acceptable |
| Material slots | Prefer one opaque atlased material, at most two per LOD incl. accessories; disclose actual mesh/pass counts |
| Texture | 1024x1024 max near, 512x512 candidate lower-detail maps; share textures where possible, avoid duplicated per-clone texture allocations |
| Texture channels | Base color sRGB, normal + packed ORM linear where supported; opaque/cutout only if needed; no new shaders |
| Skinning | Common humanoid bone hierarchy, target <=65 deform joints, <=4 normalized weights/vertex; no invalid joints |
| Coordinates | metres, Y-up, ground-level origin, export forward convention tested against existing NPC offset 0 and 1.02 attach scale |
| Height | Nominal compatibility with existing ~1.8 m capsule; check full rest/animated bounds and foot placement, no body shape edits |
| Animation | Explicit Idle/Walk/Run, valid clips, in-place locomotion (no root-motion translation); common rig/retarget contract; separately licensed source |
| Packaging | Two-pilot target <=4 MiB total optimized runtime GLB/texture/clip bytes; eight target <=16 MiB total (shared bytes counted once, all LODs included); actual old bytes/cache peak to be measured and separate approved limit required |

The candidate LODs are asset deliverables only. No existing pedestrian LOD switching is assumed. A later independently reviewed task may adopt LOD selection with candidate thresholds LOD0 <=15 m, LOD1 15–35 m, LOD2 35–60 m, LOD3 beyond 60 m until current visibility cutoff, 3 m hysteresis; define inclusive boundaries and one active mesh before freeze. First technical pilot can use a single fixed LOD for equivalence; actual production default is not yet decided. Distances, triangle counts, bytes and materials require measured baseline and device review. Do not extend draw distance, turn off shadows, reduce resolution or population to make a candidate pass. A high-detail file is not an automatic replacement for the existing model.

Potential skinning workload at 10 visible NPCs: LOD0 upper bound 120k triangles, LOD1 50k, LOD2 15k, LOD3 5k (main geometry only, excludes shadow/multipass, animation and existing scene). Not measured performance or approved budget. Compare actual prior model count, draw calls, triangles, textures and bytes before freezing limits.

## 4. Production method and responsibility

A: AI-assisted art concept: use a separately approved image tool (Higgsfield or another supported tool) to make consistent front/side/back reference sheets, neutral A/T pose and material/color reference; concept images are not 3D assets. Confirm service output rights, input rights, model/plan/terms, privacy and export permissions before use. No real-person images or private project upload without explicit permission. No paid or account action authorized. Do not assume any service can produce editable rigged GLB.
B: 3D modeling: an approved modeling tool/operator (e.g. Blender workflow if actually available) constructs or retopologizes meshes, UVs and texture bakes, rigs and skin weights, exports source + LODs. A 2D concept or unrigged mesh is not a completed game model. AI-generated 3D intermediates require their own provenance and inspection. Actual tool access/export support is a pre-start blocker. Coding agents may assist with bounded validation/automation if separately authorized, not claim art-generation ability without evidence.
C: Animation: new or independently rights-cleared clips, in-place, consistent skeleton. Existing clip reuse only after exact rights and compatibility review. Do not use unresolved Xbot/Michelle/Soldier geometry, textures, skeleton or clips as derivation sources by default. Preserve existing animation semantics in visual-only pilot; any new behaviors, turning clips, animation blending changes or activity state machines require their own task.

Technical executor options (Martin must select per stage):
- Codex: recommended for pilot GLB validator, rig/loader contracts and subsequent tightly scoped integration; Claude-review independently verifies.
- Gemini Stage 3: useful for batch export validation, deterministic repetitive processing after pilot freeze; independent Claude-review and COLLAB §4.3 when applicable.
- Claude-impl: useful for architecture/provenance integration; fresh Claude-review plus Martin-selected cross-model Gemini or Codex, both approve identical HEAD for code work.
Art producer is a distinct capability, not an automatic entitlement of the selected coding agent. Each child has one responsible executor and one code PR at most, one shared code-PR lock. Claude-review handles docs/CI/release as authorized; binary asset publication cannot be assigned to a normal coding agent under the existing protocol.

## 5. Governance: proposed narrow NPC asset pathway, not a waiver

Recommend a dedicated, exact-hash, asset-by-asset NPC admission pathway reviewed by Claude and explicitly decided by Martin. It requires a new recorded policy amendment before any production asset publication/replacement. Do not silently reopen WE-04 C1d, substitute this for positive C1 admission, or satisfy the blocked WE-04 C2/B3 gates. If Claude finds no compatible independent route, STOP and present the conflict to Martin; production remains blocked until applicable governance is fulfilled or formally amended. No general asset approval, legal opinion or rights clearance is implied.

Options for Martin:
- G-A: design/provenance plan only, no assets created/acquired/imported, no governance amendment; later decide whether to proceed.
- G-B (recommended for future production): review a narrow standalone NPC-only asset production/admission amendment. Separate authority for offline generation, pilot production, exact file admission, publication and runtime integration. Leave all existing gates and C1d untouched unless explicitly changed in a new decision. G0 must identify the applicable authority for every operation and whether additional C1 evidence is indispensable.
- G-C: pursue normal existing VHAP route; C1d or other governance steps only by separate new decision, existing C2 requirements remain binding. No new assets until all applicable gates and additional permission are met. Selecting this option does not reopen any task now.

Minimum per-asset ledger: ID, version, role NPC-only, source and generated-vs-original provenance, contributor/operator, tool/service/model version, creation date, prompt or reproducibility record (redact personal secrets), input source and rights, output terms snapshot and date, license/attribution and modification/commercial use/redistribution/offline-cache evidence as applicable, all third-party components incl. rig/animations/textures, file paths/byte lengths/SHA256, dependency closure, GLB validation report, triangle/material/texture/joint counts, test report, reviewer verdict, final Martin decision and exact allowed use. Use existing VHAP vocabulary/schema where compatible; do not claim an existing schema already supports NCR without reviewing it. UNKNOWN/PARTIAL/BLOCKED evidence is not admission; reject unresolved dependencies. A service's statement of ownership is not proof of non-infringement. Review rights before any acquisition/upload, and again before publication; no credentials or private personal data in the ledger.

All offline pilot packages labeled NOT_FOR_RUNTIME with MANIFEST.sha256 over each member, input/output provenance, editable source, GLBs, previews, export settings, metrics and independent report. Not committed to public GitHub, not served by Pages or added to precache. Deliver via Martin-approved file transfer; no arbitrary upload or publication. If files cannot be transferred/reviewed, SOURCE_UNAVAILABLE and STOP. Reviewer verifies every proposed binary and dependency, no sampling-only approval for eight identities. Maintain immutable evidence; corrections create new versions/hashes. CREDITS/notice modifications only in separate authorized maintainer PR after rights review, not by implementer. Actual production asset path/name and binary publication procedure must be separately frozen. No deletion of Xbot/Michelle until separate remediation/retirement decision; preserve fallback availability without expanding old asset usage. Do not treat existing public repository bytes as rights clearance.

## 6. Stage gates and planning envelopes

These are planning caps, not released budgets. A stage cannot self-authorize the next one. Stage 0 may be a docs-only proposal if authorized; this plan itself authorizes no execution.

| Stage | Deliverable | Proposed runtime / tools | Gate |
|---|---|---|---|
| NCR-0 | Rights/process and existing asset technical inventory, capability checks, frozen pilot briefs | 0 / <=80 scratch lines if required | G0 + Martin approval + separate authorization; no binary retrieval except explicitly approved scope |
| NCR-1 | 8 original concept sheets, approve P01/P02 | 0 / 0 authored executable lines | Rights/input/tool route approved; visual selection by Martin; no 3D generation or repo publication |
| NCR-2 | P01/P02 offline rigged GLB pilots, clips, up to 4 LODs each, independent validation | 0 / <=200 scratch validation lines | Capability proven, full dependency provenance, deformation/loader checks; Martin pilot acceptance |
| NCR-3 | Remaining six identities using frozen rig/material/export contract | 0 / <=150 additional scratch lines | Pilot PASS, all 8 per-asset rights and QA checks; no production admission |
| NCR-4 | Exact-hash admission decision and maintainer-only binary publication plan | 0 / 0 by implementer | New policy authority, complete evidence, Claude review, explicit Martin admission and publication approval; no runtime change |
| NCR-5 | Single visual-only NPC loader/assignment pilot, 2 admitted identities | <=100 / <=250 tests | separate spec/G0, exact file allowlist, rights, device BASE, lock, authorization; no LOD algorithm yet |
| NCR-6 | Expand approved assignment to 8; separate LOD task if needed | not budgeted or authorized | separate child specs/reviews; no automatic admission or implementation |
| NCR-7 | Device and offline acceptance/release | 0 new runtime/test lines (reuse) | independent PASS, CI, Martin approval, Claude-only cache/release; rollback prepared |

Executable line caps count added + removed/modified lines under reviewer-frozen method, including generated/copied/inline/scratch and failed attempts. STOP at 90% of each cap, zero reserve; no transfer between stages; any new work needs fresh envelope. Potential first 0–5 total 100 runtime + 680 tool/test lines = 780; no authority to draw. Binary counts/bytes separate, no hidden code in assets. Actual pilot costs/time/tool credits unknown and require explicit user approval before spending. No need to run whole WE-04 inventory merely to plan; any required evidence must be cited precisely, not assumed.

## 7. Acceptance requirements (candidate gates, freeze before execution)

Offline asset QA, each identity and each delivered LOD: glTF validation zero errors; no external resource URI, missing texture, unsupported required extension, invalid skeleton/weights or nonfinite data; dependency hashes match. Zero missing explicit required clips. Root translation drift <=0.01 m over each in-place loop, initial/final pose seam and foot contact checked in actual playback; 1.02 scale, model forward and origin validated in preview. No severe clipping, detached limbs or texture bleed in idle/walk/run and representative limb poses; visual review of every variant, not merely validator output. Freeze numeric pose/foot metrics and reference screenshots before tests. All triangle/material/byte caps verified; no claim of compression saving without measured bytes. Model A/B style consistency and clothing variety reviewed by Martin.

Runtime (only future authorized NCR-5/6): preserve initial counts, body identity/mass/shape, spawn coordinates, homeX, direction, walkSpeed, physics/AI/recovery, player Soldier path, mission/save semantics and current visibility/animation cutoff. Deterministic identity assignment (e.g. index modulo approved pilot pool), no added NPCs or district logic. Preserve existing input/gameplay. No per-frame allocations, no new network dependencies, no repeated loads per NPC, independent skeleton pose, shared texture data where appropriate. Test actual attachGLTF behavior; prevent whole-model tint corrupting authored materials by separately reviewed NPC-only boundary; never mutate shared player path. Handle load failure without blank NPC, retain existing fallback until validated attachment, no duplicate mesh/body/mixer, no stale async attach; preserve old path if pilot rollback needed. Do not assume existing loader already satisfies these gates. Proposed negative controls: missing clip, invalid weights, wrong scale/orientation, dependency hash mismatch, unsupported extension, unapproved asset, wrong player/role, duplicate mesh/body, broken fallback, changed population, unapproved tint/material change, cache omission. Freeze IDs and expected failures in child spec. No real-world behavior tests.

Performance: measure current Xbot/Michelle baseline on exact BASE and same camera/scene/seed/presets. Compare controlled fixed poses and actual walking route separately, record real renderer.info.render.calls, triangles, textures, geometries, animation update and physics-step cost. At least five matched pairs per PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH; median physics and NPC update time <=1.10x BASE as initial proposal. Matched draw calls non-increase by default, any visual-quality tradeoff needs Martin-approved measured absolute/relative budgets before runtime execution. No arbitrary triangle budget promotion, hidden reduction in rendering/physics/quality. Cold/warm load and actual offline precache byte delta/peak storage, load errors, resource trend over repeated scene loads. No headless FPS as device FPS. Both S26 Ultra PHONE_MED and Tab S11 TABLET_MED `?fps=1` D-195 fixed-spot device BASE and representative walking/driving route: >=30 average FPS target, otherwise reviewed baseline-relative rule before implementation; 60 s complete windows and low metric definitions; Martin visual/animation acceptance on both. D-200/D-220 waivers not inherited. If actual wider character art costs conflict with unchanged budget, STOP for explicit tradeoff decision, never lower quality automatically.

All applicable AGENTS checks, WE-03 locks, accepted A1/A2/C1 regressions, NPC/player interaction and offline tests run independently before code merge. Respect D-101 local replay requirements, exact accepted lock mappings by Claude only. No C2 known defect repair, no C3/C4 reopen. No runtime/cache changes in offline stages. Candidate delivery choice before integration, no automatic option Y inheritance. Release only by Claude-review with Martin authorization, rollback exact code/asset changes plus new cache version (no silent binary deletion). Verify offline reload and old saves. No asset publication or distribution prior to rights/admission decisions.

## 8. Proposed TASKS entry and next decision

NCR (working title; T-number unassigned) | NPC Character Renaissance | Design ChatGPT | Reviewer Claude-review | executor pending Martin | HIGH for production/admission, SMALL per child; art production batch separate | priority P1 proposed | design BASE above | depends on separate policy authority and stage approvals, not a WE-04 migration authorization | status PROPOSED DESIGN ONLY | 8 identities, 2-pilot-first proposed | output offline original concepts and verified game-ready asset packages after approvals; production integration separate. No code, generated assets, account actions, model import, data downloads, approvals, branch, PR, CACHE or release authorized by this plan.

Decisions to obtain: technical implementer (Codex/Gemini/Claude-impl + cross-review if applicable), governance route G-A/G-B/G-C, whether D1 remains independent or is explicitly paused, pilot pair and later tool/operator. Recommend Codex technical pilot, G-B policy proposal, P01/P02 first, D1 deferral only by explicit decision. G0 review before registration; exact rights and capability evidence precede stage release. Martin may reject or amend all proposed values. No new source hash computed, no binary examined, no image/model generated, no license independently cleared, no measurements or repo edits. Numeric budgets, LOD thresholds, characters and caps are unmeasured proposals.

HANDOFF ChatGPT -> Claude
Task: NPC Character Renaissance (NCR) Master Plan v1.0 / G0; working title only.
Base commit: 92a8c9e528862e25f970d79abbda330f716d76dc
Read: COLLAB.md v3.8, AGENTS.md, HANDOFF.md, TASKS.md, DECISIONS.md D-151..D-158/D-163/D-167/D-170/D-171/D-172/D-224/D-229/D-231/D-233, specs/TEMPLATE.md, Master T-020 v1.1, relevant VHAP schema/evidence, index.html, sw.js and the attached plan.
Context: Martin chose style C (semi-realistic optimized), method C (AI concept + 3D pipeline), eight initial identities. Technical executor and governance route are not yet approved. Existing two NPC models and player asset remain untouched. Proposed two-pilot-first, NPC-only independent governance pathway, no WE-04 gate relaxation. D1 deferral is a proposal, not a registered disposition.
Deliverable: read-only G0 review of the complete proposal; identify exact policy authority/amendments needed for offline generation, admission, binary publication and integration. Review asset rights, provenance, capability, rig/LOD/loader compatibility, test/line/byte limits, independent QA, device/rollback plan and scope isolation. Return APPROVE / APPROVE WITH CONDITIONS / CHANGES REQUESTED for planning only. Register only after Martin explicitly approves; separate authorization for every later stage. No assets, account actions, code, probes, PR, release or CACHE change now.
SPEC: attached NCR-master-plan-v1.0.md.
