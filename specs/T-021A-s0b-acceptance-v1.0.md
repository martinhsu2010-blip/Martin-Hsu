# T-021A S0b Documentary Follow-up: Evidence, Matrix and Readiness v1.0

Author: Claude-review. Date: 2026-12-10. Authorization: Martin "授權", 2026-12-10 21:18 Asia/Taipei. Spec: `specs/NCR-0-S0b-documentary-follow-up-addendum-v1.1.md`; G0 conditions B1-B9 (`specs/NCR-s0b-probe-g0-review-v1.0.md`). Frozen list: `specs/T-021A-s0b-terms-url-list-v2.json` (sha256 44944a05aa87c54a2bdab1674e2b8dc182c1628515c324914f25be8ab7ae3b0f). BASE main 1be39f33.
Held: public documentary reads only. No login, download, install, account action, generation, Codex setting change, spend or binary. D2 not touched.

## 1. Stage outcome

**Readiness: BLOCKED** (valid outcome). Documentary rights for the D1 core are largely favourable; the blockers are operational proof and three finite rights gaps (section 5). Report completeness accepted. No CAP-C, probe, NCR-1 or later stage is opened.

## 2. Retrieval ledger (B1, B8)

| Slot | Bucket | URL | Result | Time shown by tool |
|---|---|---|---|---|
| R01 | initial | static.makehumancommunity.org/about/license.html | OK | 2026-12-09 16:06 UTC (stored copy) |
| R02 | initial | static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | OK | 2026-12-10 11:57 UTC (stored copy) |
| R03 | initial | github.com/makehumancommunity/makehuman/blob/master/LICENSE.md | OK | 2026-11-10 04:29 UTC (stored copy) |
| R04 | initial | openai.com/policies/terms-of-use/ | OK | 2026-12-09 08:20 UTC (stored copy) |
| R05 | follow-up | github.com/KhronosGroup/glTF-Blender-IO/blob/main/LICENSE.txt | OK | 2026-09-17 13:15 UTC (stored copy) |
| R06 | follow-up | reserved, unfrozen | NOT USED | - |
| R07 | follow-up | extensions.blender.org/add-ons/mpfb/ | NOT USED (would not close the rig or Codex gaps) | - |

No failed attempt, no redirect, no off-list fetch. Cumulative: initial 12 of 12 (exhausted), follow-up 2 of 4, total 11 of 16. Remaining: follow-up 2, initial 0. Discovery 2 of 2 earlier, none new.
Evidence limits (B8): the tool returns a processed answer to my question, not the raw page, and shows stored-copy times that predate today for four pages. A hash of the page cannot be produced. The facts below are what was read; every mandatory right must be re-read in the primary text before any later stage relies on it. This is recorded as a limitation, not a pass of "version-bound evidence".

## 3. Component and rights matrix (D1: MPFB/MakeHuman + Blender)

Statuses use existing VHAP vocabulary. Not legal clearance. "Four categories": creation, modification, redistribution inside a downloadable GLB, offline cache.

| Component | Evidence read | Documentary status |
|---|---|---|
| MakeHuman core assets (base mesh and proxies, targets, textures, clothes, poses/expressions) | R01 and R03 section C: released under CC0 1.0; R01: no payment, notices or attribution. R03: base mesh falls under the CC0 statement; no restriction on the bare base mesh or on reverse engineering found | EVIDENCE_PARTIAL: the four categories are covered by CC0's unrestricted terms; the referenced `LICENSE.ASSETS.md` was not read; version not shown |
| System assets pack (this page) | R02: 94 table rows, all CC0, none CC-BY; includes base proxies, eyes, hair, eyebrows, eyelashes, clothes (casual, work, sport suits, shoes, fedoras), about 40 skin materials, teeth/tongue; 267 MB; no version or date; every row's author is "makehuman_system" | EVIDENCE_COMPLETE for the rows listed; optional packs and the 2026-07 CC-BY section seen in discovery are NOT covered |
| Rig / skeleton | R02: no rigs listed | UNKNOWN (gap G1) |
| Output of MakeHuman / MPFB export and scripted use | R03 section D: project claims no rights over exports including MPFB direct integration and script-generated data; exception: third-party assets keep their own licences | EVIDENCE_PARTIAL: project statement on its own terms; no attribution duty; the base repository's MPFB-specific statement was not read |
| MakeHuman code | R03 section B: AGPL 3 or later; R01: AGPL; MPFB code: GPL (R01; exact version not read) | NOT_APPLICABLE_PROVEN to output (R03 section D); script publication needs separate review (B/GPL note) |
| Blender glTF exporter | R05: Apache-2.0; page names no copyright holder, is silent on obligations for files the exporter produces; conditions concern redistribution of the exporter itself | EVIDENCE_PARTIAL (page silent on output) |
| Blender itself | Round 1 (D-239): GPL software; what you create is your property; published Blender-API scripts must be GPL | EVIDENCE_PARTIAL |
| Locomotion clips (Idle/Walk/Run) | no source; operator would script them | UNKNOWN (gap G4) until a method and author are recorded |
| TEXT concept brief (ChatGPT) | R04, OpenAI Terms of Use (ROW, effective 2026-01-01): user owns Output and OpenAI assigns its rights, similar outputs for others possible; no express commercial-use grant; may not present Output as human-generated, extract Output programmatically, or build competing models; Codex is not named, Business Terms cover other plans | EVIDENCE_PARTIAL; applicability to Codex-authored parameters/scripts UNKNOWN (gap G2); AI-authored copyright not settled |

Attribution: none required by CC0 assets; the OpenAI restriction on presenting Output as human-generated is a disclosure point to carry into any credits text. Accepted attribution in principle stays unused until needed.

## 4. TEXT route and operator record

TEXT route: the brief is original written content not embedded in the game file; the model derives from CC0 assets, so the brief's own terms do not govern the GLB. This is an analysis from the evidence above, not a legal conclusion; Codex-specific terms are open (G2). Operator: Codex (conditional, selected by Martin), environment, product surface, network policy and delivery path unmeasured; CAP-C not registered. Fresh Claude-review verifies bytes. Extra reviewer omitted for CAP-C (D-241). Private transfer: earlier binary attachments (zip, mp4, tar.xz) reached Claude-review; GLB and Codex-outbound files are not demonstrated.

## 5. Missing items for READY_FOR_NCR1_REVIEW (finite)

G1 Rig/skeleton source and licence. Owner: Claude-review plus Martin. Next: a follow-up refreeze adding the exact licence page for MPFB rigs and `LICENSE.ASSETS.md` (2 follow-ups left), or inspect package-internal licences in a later authorized install (B5).
G2 Codex-specific output terms. Owner: Martin (plan) then Claude-review. Next: refreeze R06 with an exact Codex terms URL.
G3 Package-internal licences, versions and hashes of MPFB and Blender; installation not performed. Owner: later probe.
G4 Authorship and method for locomotion clips. Owner: ChatGPT design.
G5 Operational proof: Codex capability, Codex environment/network settings, native binary delivery, GLB receipt, .blend reopen. Owner: CAP-C (needs its own registration and authorization).
G6 Version pinning of MakeHuman/MPFB/Blender and the stored-copy limitation (section 2).
G7 Concept-gate wording: documentary rights for the TEXT route stay PARTIAL until G2.

## 6. Acceptance (SB01-SB06)

SB01 PASS (zero runtime/tracked/binary, no code). SB02 PASS (list v2 only, 4 initial and 1 follow-up used, no D2, no #330 list). SB03 PASS as a report: dependencies and categories evidenced or explicitly blocked, no blanket clearance. SB04 PASS (TEXT route, eight roles unchanged, D2 deferred, NT$0). SB05 PASS: operator and transfer route stated, capability proof separated. SB06: evidence verified within the limit in section 2; correct readiness BLOCKED.
Main protection re-checked at 2026-12-10: required PR true, enforce_admins true, force push false, deletion false; rulesets 0.
Not opened: CAP-C, Probe A, NCR-1, any install, setting change, spend or publication. PARK/ACCEPT_EXISTING remain Martin's.
