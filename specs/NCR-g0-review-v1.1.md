# NCR-0 Spec v1.1 and G-B Governance Amendment v1.1 — G0 re-review (Claude-review, 2026-12-10)

Documents: `specs/NCR-0-spec-v1.1.md` (sha256 30eed8e5eff9aaba96da562902cfe4a68118e2ecb675a7e90cdbc3e1d788f01a, 38,125 B), `specs/NCR-governance-amendment-v1.1.md` (sha256 a9d1a3dbd2aef04a1ac3f6dd221f33cf7937e0436f00e588f2b34f68e406204d, 25,738 B), parent `specs/NCR-master-plan-v1.0.md` (sha256 a5a71800a02cfe7b13a99fe4402f89c585759b4b55f2f10d896a9de1d2e46da4, 24,464 B: hash and size verified). Design BASE 92a8c9e5 = current main. All three hashes equal ChatGPT's handoff. Nothing is adopted, registered or authorized by this review.

## Verdict
**APPROVE** both v1.1 texts for Martin's decision. No further text changes are required. The adoption and registration order below is mandatory.

## The 16 G0 conditions
| ID | Result | Where |
|---|---|---|
| G-C1 Martin approves final complete text, records addendum | Met (procedure) | Amendment §1.1, §3 G-POL, §5. Becomes effective only on his explicit approval and merge. |
| G-C2 exact addendum | Met | §1.1 text covers lines 108/110/112 (I re-read Master lines 108, 110, 112: text identical), NCR-P01..P08 only, not a T-020 child, no use as C2/C3 evidence, precedence and "more restrictive applies". |
| G-C3 docs-only adoption before NCR-0 | Met | §3, §5 and NCR-0 §1 (N0-C1 hard gate). |
| G-C4 real art operator | Met | GB-02/03, G-1/G-2: operator and proven route named before NCR-1; capability probe separate. |
| G-C5 publication, private transfer | Met | GB-05/09: publish equals deploy on this public repo; transfer by Martin's chat attachments. Attachment support for multi-MB GLBs is to be confirmed when needed (not tested in NCR-0). |
| G-C6 old models | Met | GB-09/11: removal is a separate decision with rollback. |
| G-C7 vocabulary | Met | GB-06/07, §4: VHAP vocabulary only, NCR namespace, no new status enums. |
| G-C8 D1 | Met with a record-keeping note (below) | GB-12, §1, §5. |
| N0-C1 sequence | Met | NCR-0 §1: G-POL merged first, separate registration PR, then separate "授權". |
| N0-C2 who does what | Met | §3.1 Codex inventory only, §3.2 Claude-review retrieval, 12+4 frozen URLs, Codex web only after a proven reachability probe. |
| N0-C3 script and cap | Met, feasibility proven | One `ncr0_inventory.mjs`, five input files, <=80 lines, STOP 72. I wrote my own version as an independent recompute and feasibility check: 48 lines covering hashes, preset counts, GLB counts, triangle modes, joints, clip duration and channels, loader mapping, canonical JSON; two runs byte-identical. The cap has ample margin. |
| N0-C4 clip mapping | Met, verified | §2.2 matches `attachGLTF` (idle/agree, walk, run; later match overwrites; fallbacks animations[0]/[1]; Walk from Run; Run from Walk). My run: Xbot Idle=idle, Walk=walk, Run=run; Soldier named Idle/Walk/Run; **Michelle Idle=SambaDance (fallback 0), Walk=TPose (fallback 1), Run=TPose (alias of Walk)**; TPose 0.067 s, SambaDance 18.233 s, 195 channels each. Stated as file/loader fact, not on-screen behaviour (agreed). |
| N0-C5 evidence form | Met | §7.1 plain-text bundle with byte-length framing, whole-file hash separate, caps 2 MiB / 60 members. |
| N0-C6 non-vacuous readiness | Met | §8.1: READY only with one concrete concept route and one 3D route, each with generation, modification, redistribution and offline-cache terms, named operator, transfer route; otherwise BLOCKED, accepted as an honest result. |
| N0-C7 no account actions | Met | §3, §3.2, §8. |
| N0-C8 numbers | Met | §5: parent numbers kept as proposals; percentages checked: 12,000 vs 49,112 = 75.6% lower, vs 28,106 = 57.3% lower (correct). Parent table matches the spec's §5 table. |

## Independent checks I ran
- Cap feasibility and expected output: see N0-C3. Baseline values reproduced exactly: Xbot 49,112 tris / 67 joints / 0 textures; Michelle 28,106 / 65 / 4 textures with KHR_materials_specular and ior (not required); Soldier 11,376 / skins [49, 2] / 2 textures; 11 preset NPC counts sum 142; sha256 and sizes of the five inputs are computed by my copy and will be compared with Codex's canonical bytes.
- Loader source lines 7472-7486 read directly (mapping above).
- PR state: #325 (D1 G0, D-234) and #326 (NCR G0 v1.0, D-235) are both open; main is still 92a8c9e5.

## Residual notes (not conditions)
1. **Record order:** D-234 is in PR #325, D-235 in PR #326, this review adds D-236. Merge #325 first, then #326, so IDs stay sequential. Martin has not yet ruled on D1; his direction to ChatGPT says "defer D1". At #325 merge I record D1 as deferred (kept on file, never completed), unless he says otherwise.
2. **Pre-start artifacts still owed (after registration, before "授權"):** exact execution BASE, canonical output field order, counting rule, `terms_url_list.json` (<=12+4 frozen URLs, mine to compile), evidence member list. None can be done earlier.
3. **IDs:** register an umbrella T-021 (NCR, not a code task) and child T-021A (NCR-0); no T-021 exists today.
4. **Adoption PR contents (G-POL):** amendment v1.1 with the exact addendum, parent plan (history, hash-pinned), DECISIONS (Martin's approval, Master §4 lines 108/110/112 modified by addendum only), TASKS umbrella entry; no runtime/asset/CREDITS/sw.js change. Then the separate NCR-0 registration PR.
5. **What Martin approves, in plain words:** a narrow exception allowing eight new, original NPC characters to be made offline and, only after more separate approvals, later added to the game; it does not clear the rights of the existing models, start any work, or permit any upload, spending or publication.

## Next steps (nothing authorized)
1. Martin explicitly approves both v1.1 texts (and D1 = deferred).
2. Merge #325, #326; open G-POL adoption PR; Martin merges.
3. Open NCR-0 registration PR; Martin merges.
4. Freeze method and URL list; Martin gives a separate "授權".
