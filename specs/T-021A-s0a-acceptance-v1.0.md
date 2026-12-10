# T-021A (NCR-0) S0a Acceptance and Readiness Report v1.0

Author: Claude-review. Date: 2026-12-10. Authorization: Martin, 2026-12-10 19:35 Asia/Taipei ("授權"). Spec: `specs/NCR-0-spec-v1.1.md`. BASE: main dad6a5c2 (CACHE `vh-2026-12-10-01`).
Scope held: documentary only. No generation, no connected-tool call for image/3D/video, no account action, upload, purchase, terms acceptance, credit use, probe, download or binary. Tracked runtime/asset change: 0. The Higgsfield connector tools present in the session were NOT called.

## 1. Stage outcome

**Readiness disposition: BLOCKED** (valid outcome, spec §8.1). Report completeness: accepted. Inventory: PASS. NCR-1 stays unauthorized.
Reason: no concrete 3D route has a named, accountable operator, proven capability, and documented terms covering redistribution inside a downloadable game file and offline caching. The concept route (Higgsfield) lacks an explicit redistribution/offline-cache clause. Finite list in §6.

## 2. Inventory verification (N0-01, N0-02, N0-07)

- Codex bundle `ncr0_NOT_FOR_RUNTIME.txt` as received: 12,391 B, sha256 563b4055ace7042881b23d38683b64c6f0e3afe61416fd3a8f631e0c8ce54c32 (receiver-computed; Codex's own digest was not in the paste).
- Members, each verified against its header (sha256 and bytes): `ncr0_inventory.mjs` b11aa049…f10b 4,455 B (71 physical lines, within STOP 72); `baseline.json` 76124c6f…2dad 5,217 B; `REPORT.md` 8225a886…7cf1 2,386 B.
- Execution checkout: Codex HEAD c85930e (stale). Accepted only because all five input SHA-256 and byte sizes equal main dad6a5c2 (docs-only diff). Git status clean before and after, per Codex.
- Independent check by Claude-review: I extracted the five inputs from `git show dad6a5c2:<path>`; hashes equal the frozen values. Codex script run twice by me: outputs identical to each other and byte-identical to Codex's `baseline.json`. My own separate 48-line script agrees on all substantive fields (11 presets, 142 rows; triangles, joints, materials, textures, extensions, clip names/channels, loader mapping). Differences are representation only (float64 vs float32 display of durations, mode list vs counts, label spelling of fallback origins).

| File | bytes | tris | joints | tex | clips (s) |
|---|---|---|---|---|---|
| Xbot.glb | 2,930,032 | 49,112 | 67 | 0 | agree 1.833, headShake 2.567, idle 2.5, run 0.7, sad_pose 0.067, sneak_pose 0.067, walk 0.967 |
| Michelle.glb | 3,276,888 | 28,106 | 65 | 4 | SambaDance 18.233, TPose 0.067 |
| Soldier.glb | 2,160,468 | 11,376 | 49 + 2 | 2 | Idle 1.967, Run 0.7, TPose 0.033, Walk 1.033 |

Loader mapping (file/loader derived, playback unverified): Xbot and Soldier map named Idle/Walk/Run. Michelle (odd NPC indices) maps Idle=SambaDance (fallback 0), Walk=TPose (fallback 1, 0.067 s static), Run=TPose (alias of Walk). Preset NPC counts 8,10,8,12,14,16,16,24,8,12,14 = 142. Michelle's missing walk clip is a candidate visual defect, not seen on screen.

Not executed: the §8.1 negative-control mutations (documentary checks only; no executable mutation tests were run).

## 3. Retrieval ledger (N0-03)

Frozen list: `terms_url_list.json` sha256 e24c33c7…0bb5b (7 initial slots used). Cap 12 initial + 4 follow-up, hard 16. Failed and blocked attempts counted.

| # | Bucket | URL (host) | Result |
|---|---|---|---|
| 1a | initial | higgsfield.ai/terms-of-use-agreement | blocked before delivery (counted) |
| 1b | initial | same | OK, "Last updated: October 23, 2026"; first 100,000 of 108,619 chars |
| 2 | initial | higgsfield.ai help-center "who owns my generations" | OK |
| 3 | initial | higgsfield.ai/pricing | OK but no plan/rights content (nav only; links a pricing.md not on the frozen list) |
| 4 | initial | blender.org/about/license/ | OK |
| 5 | initial | blender.org/support/faq/ | OK |
| 6 | initial | docs.blender.org .../about/license.html | FAILED robots_disallowed |
| 7 | initial | docs.blender.org .../scene_gltf2.html | OK; states no licence or maintainer |
| 8 | follow-up | slot 1 tail, offset 100000 | OK; sections 19.4-19.14 boilerplate, no 3D/embedding/offline terms |

Used: initial 8 of 12, follow-up 1 of 4, total 9 of 16. No redirect left the frozen list. Retrieval times: only slots 2 and 3 carry a stated time (2026-12-10 UTC); the others report a stored copy with unknown time. Two discovery searches were logged earlier and are not retrievals. No excerpt over one short phrase is reproduced here.

## 4. Tool/rights matrix (documentary facts vs unproven access)

Statuses use existing VHAP vocabulary. A terms document is not legal clearance.

| Item | R1 concept: Higgsfield | R2 3D manual: Blender + glTF exporter | R3 3D service: Higgsfield 3D |
|---|---|---|---|
| Accountable operator | none named | none named | none named |
| Capability (documentary) | image/video generation per site; terms silent on 3D | export of meshes, skins, animations, GLB per manual | no 3D terms found; not retrieved |
| Actual access/proof | UNPROVEN (no account use, no probe) | UNPROVEN (no artist; Codex and Claude-review are not 3D artists) | UNPROVEN |
| Generation/creation rights | PARTIAL: no ownership claim on outputs (ToS 4.4; help page); user responsible for third-party rights | EVIDENCE_COMPLETE for the tool: creator owns what they make (Blender license page, FAQ) | UNKNOWN |
| Modification | PARTIAL: transfer/sublicense allowed; modification not stated | creator-owned; derived-input rights depend on inputs | UNKNOWN |
| Redistribution in downloadable game file | UNKNOWN: only generic commercial use stated; not inferred | EVIDENCE_COMPLETE for Blender output; exporter licence UNKNOWN (page silent); input and dependency rights UNKNOWN | UNKNOWN |
| Offline caching | UNKNOWN | NOT_APPLICABLE_PROVEN to the tool; game's own cache | UNKNOWN |
| Notice/attribution | AI disclosure where law requires; must not strip provenance marks or C2PA; watermark depends on plan (plan data not retrieved) | none required for artwork; scripts using Blender Python API must be GPL | UNKNOWN |
| Restrictions | no use of outputs to train or fine-tune models; third-party model providers may be stricter; training licence to provider except Enterprise; IP indemnity only Enterprise | GPL applies to Blender and to published scripts, not artwork | UNKNOWN |
| Pricing/credits | UNKNOWN (page empty) | free software | UNKNOWN |
| Private transfer | Martin to Claude-review chat attachment: text bundles proven this session; GLB binary attachment NOT yet proven | same | same |
| Operational status | BLOCKED | BLOCKED | BLOCKED |

## 5. Pilot brief and NCR ledger contract (N0-04, N0-05)

Pilot: NCR-P01 and NCR-P02 recommended first; the other six held until independent pilot acceptance. All eight slots (P01..P08) unique and unchanged from spec §4; no ninth role; no district, job or AI change. Targets in spec §5 stay proposals (LOD0 cap 12,000 tris, <=65 joints, 4 MiB pilot, 16 MiB total). They are lower than the measured legacy Xbot 49,112 and Michelle 28,106; that is a count comparison only, not an FPS or budget claim.
Requirements before NCR-1: a named operator or tool route with accountable operator and proven capability (existing independent evidence or a later reviewed, separately authorized probe); explicit written terms for redistribution of output in a downloadable game file and offline caching; documented input/dependency rights; private transfer where Martin uploads exact future files directly into Claude-review's chat, no public link, no public hosting.

Ledger contract (NCR namespace, GB-06/07): record per asset `ncr_id` (NCR-Pnn, immutable), `revision`, `role`, `source_route`, `operator`, `inputs[]` with rights status, `dependencies[]`, `terms_refs[]` (URL, version/date, locator), `files[]` (name, sha256, bytes), `documentary_status` in {EVIDENCE_COMPLETE, PARTIAL, UNKNOWN, CONFLICT, NOT_APPLICABLE_PROVEN}, `operational_status` in {REVIEW_REQUIRED, BLOCKED, ELIGIBLE_FOR_SEPARATE_ADMISSION_REVIEW}, `production_admitted` (false by default), `independent_checks[]`. Synthetic fixture `NCR-FIXTURE-000`: no real files, all statuses UNKNOWN/BLOCKED, `production_admitted=false`. No new legal-approval labels, no legacy ledger edits, no admission.

## 6. Missing items for READY_FOR_NCR1_REVIEW (finite)

1. Named art operator (person or tool route with accountable operator) for 3D. Owner: Martin. Next decision: who, or PARK.
2. A concrete 3D route with proven capability. Owner: Martin with ChatGPT design. Next: new documentary round or reviewed probe.
3. Explicit redistribution-in-game-file and offline-cache terms for the concept route. Owner: Martin (written clarification from the provider would need a separately authorized contact) or choose a manual concept route.
4. Plan/watermark/pricing data. Source issue: pricing page empty. Next: refreeze to add pricing.md within cap.
5. Exporter licence and manual licence page (slot 6 failed). Next: refreeze an alternative URL.
6. Proof that a binary GLB attachment can reach Claude-review privately. Next: a later authorized test with a harmless non-asset file.

## 7. Acceptance (N0-01..N0-08)

N0-01 PASS. N0-02 PASS (independent canonical match). N0-03 PASS as complete ledger with unavailable items explicit. N0-04 PASS. N0-05 PASS (no invented clearance). N0-06 PASS (amendment scope, D1 deferred, gates preserved). N0-07 PASS. N0-08 PASS as a finite blocking list. Main protection re-checked at 2026-12-10: required PR true, enforce_admins true, force push false, deletion false; rulesets 0.
No NCR-1 or later stage, art, account action, publication or release is opened. `NO_CHANGE`/`PARKED` remain Martin's dispositions.
