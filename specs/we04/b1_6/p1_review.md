# T-019B1.6 P1 independent review (Claude-review), 2026-12-07

Verdict (Claude-review): **P1 = EARLY_STOP, accepted as a valid negative checkpoint, not a PASS.** The executor's own outcome is confirmed; no stage release.
Gemini review: not yet run (Martin chooses; D-142 requires it before any positive or release decision). Martin's acceptance: pending.

## Input
`we04b16_p1_NOT_FOR_RUNTIME.tar.xz` 195,720 B, sha256 `528f97e7c651f4328e7bb8447663f647affd6d3317f09afd10f3819bb3e48241`; xz OK; 189 regular members, 188 listed in
`audit_manifest.json` + the manifest itself, 188/188 size+sha256 match, none unlisted/duplicate/unsafe; HTML wrapper embeds byte-identical archive (262,199 B).
BASE main `7eafca7f6d9094dbcf7acbb9b1b50da99e2437a3`. Not an authority: the executor's gate_report; every status below was recomputed or re-measured.

## Independent checks
| Check | Result |
|---|---|
| Patch | loads show instrumented index.html sha 37292c3d... and control d1a2f20a...; strip recovers BASE (also re-run by Claude-review at freeze); init-script hash identical in both arms and equal to the frozen text |
| Forbidden helpers | FREEZE, run(), SAVE_FIXTURE, main() not called (imports only DEVICES, GPU_SPOOF, READY, serve) |
| Lines (frozen counter) | final sources 406 + patch 27 = 433; + inline programs 103 + pre-logger 4 = 540 (> 500 even before 35 replaced lines; executor total 575). Cap exceeded: confirmed |
| Format | analyze.py has 8 lines > 120 chars (confirmed); pre-logger recon commands chained (recorded by executor); logged commands contain no `;`; 77 logged commands, 7 failed attempts kept; cmd/0077 (the packaging command) has no output files by construction |
| R01 | BLOCKED: Stage D rev2 was not supplied (executor ran with Martin's choice); 4/5 archives verified; confirmed as BLOCKED, not PASS |
| Pair parity (6 pairs, executor) | 2/6 equal (DESKTOP_HIGH r2, r3); 4/6 differ only in 5 time-varying InstancedMesh records. Claude-review confirms time-varying instanced meshes exist in an unmodified control (PHONE_LOW 2, DESKTOP_HIGH 5 indices change within one load; `p1_review/dyn_probe.py`) |
| Independent 6 cold pairs (own fingerprint, dynamic instances excluded by in-load change) | preset fingerprints, dynamic-index sets, zero-scale window counts, static collider hash, roofs/buildings/blockers/body counts all equal in 6/6; the general mesh hash differs in 5/6, nMesh in 1/6 (`indep_pairs_out.jsonl`) |
| Control-vs-control baseline (same fingerprint, 6 pairs) | the same kind of difference appears control vs control (mesh hash 4/6, nMesh 1/6, instStatic 1/6; `cc_pairs_out.jsonl`), so the differences are baseline noise, not observer interference; but the baseline is NOT static, so no parity PASS is possible without a reviewer-approved dynamic list |
| Terminal predicate | holds in all 12 loads (zero-scale count 0 for PHONE_LOW, 4504 for DESKTOP_HIGH, stable); 3-snapshot full structural stability fails in every load because of the dynamic meshes |
| Gates | R01 BLOCKED, R02 PASS for P1 checkpoint, R03 INCONCLUSIVE, R04 PASS for the 12-load checkpoint (agree with executor); R05-R10 NOT_RUN. First-seed trace STOP_INCOMPLETE |
| Not run | C/C physics and draw-call calibration (P1 stopped first; no instrumented-vs-control diagnostic claimed) |

## Findings
1. **Freeze defect (Claude-review).** The frozen 9-site payloads do not record references for collision body/shape, night-window range, HVAC slot, building group meshes,
   camera blockers, and K3 per-entry spans (K3 logs `list`, so spans are derivable offline). The missing references are in scope at the existing S2 site
   (bGroup, bodyMesh, last physics body, nightWindowData/hvacTransforms lengths, cameraBlockers), so extending payloads appears possible without a 10th site; not verified.
   Also the frozen observer buffer (site H) has no capacity bound or overflow flag, which spec 3.2/R03 asks for.
2. **Estimate defect (Claude-review).** The 457/492 estimate omitted inline programs and command lines (about 100 lines) and failed/replaced lines (about 35); realistic total was about 575.
3. **Static parity needs a reviewer-approved dynamic list** (pedestrian instanced meshes and other time-varying objects) and a C/C baseline before any pair can PASS.
4. Executor breaches recorded, not cured: cap exceeded (575/500), 450-line report point missed, analyze.py lines > 120, pre-logger chained commands, inline programs with `;`.
   Positive: honest EARLY_STOP, unresolved items listed, 77-command ledger with hashes, no tracked change (git status clean, HEAD unchanged, 104/104 runtime files pre and post).

## Options for Martin (Claude-review recommends B)
A. Close T-019B1.6 here as a negative result (valid; no further cost).
B. One revised P1 attempt after a G0 revision: extend S2/K3 payloads within 9 sites and add an overflow flag, add the approved dynamic list and C/C baseline, recount the cap including commands (new cap or reduced scope), Martin approves the revision. If it fails again, close negative.
No stage release, scope selection, migration decision, runtime change or CACHE is authorized by this review; all live ownership stays LEGACY and migration_ready_object_ids=[].
