# T-019B1.6 P1 attempt 2 independent review (Claude-review), 2026-12-07

Verdict (Claude-review): **P1 attempt 2 = EARLY_STOP (STOP_INCOMPLETE), confirmed; not a PASS, no stage release.** Under D-148/D-149 a second failure closes T-019B1.6 as a negative result unless Martin decides otherwise.
Gemini review: not run. Martin's acceptance: pending.

## Input
`we04b16_p1_attempt2_NOT_FOR_RUNTIME.tar.xz` 103,180 B, sha256 `e99b3a076773db096a8df6f03fdd7a81cebfbd505f0c637ea96a2c46b18fb700`; xz OK; 138 members (137 listed with size+sha256 in the dispatch-format manifest, all match; none unlisted/unsafe);
HTML wrapper 138,305 B embeds byte-identical archive. BASE main `ee11cd3fdd4149abc498d203154518649529bad5`.

## Independent checks
| Check | Result |
|---|---|
| Reuse | cl.py, inputs.py, manifests.py, roots.py byte-identical to attempt 1 (sha prefixes 03895ed4, 8ce3a473, a4a6979d, dc181f99) |
| Lines | frozen counter on final sources: 546 raw; new or modified under reading X: harness 15 changed (diff-verified), analyze 85 changed (executor counted the whole file 126, conservative), plus package 44, peek 12, snapdiff 13, trace_show 7, trace.js 71, patch 44, run_commands 11, commands 55, replaced 14 => 371 (executor 412). Whole-file counting would give 505. Either way the reading-X cap (500) is respected only under X; cumulative 575 + 412 = 987 of 2,400 |
| Format | peek.py has 1 line > 120 chars (confirmed); no chained or inline commands in the 51 logged commands; 6 failed attempts kept (seq 21, 22, 23, 37, 41, 46); every cmd/ file hash matches; 3 pre-logger/unlogged commands admitted by the executor |
| R01 | PASS: 5/5 archives size+sha and every inner manifest (A2 59, Q 18, D 114, V 179, B1.5 157) |
| R02 | PASS: patch v2 9 sites 44 lines, instrumented 4b7ad6b7..., strip = d1a2f20a..., ledger 104/104 pre and post, repo clean |
| R04 | PASS for the 12-load checkpoint: terminal predicate met, overflow false on 6/6 instrumented loads, no page errors |
| R03 | INCONCLUSIVE confirmed, and the cause is **a Claude-review freeze flaw** (below) |
| First-seed trace | 7 of 9 edges PROVEN; spot checks agree with Claude-review's own measurements (collider half extents 14.7/28/17.7, night range [1492,1538) on DESKTOP_HIGH, HVAC slots 36 and 97, bodyMesh in a batch group of 18 and 42 members) |

## Why R03 failed (independently reproduced)
In PHONE_LOW, 7 instanced meshes (24-vertex boxes, indices 19-25, counts 44/17/22/6/12/29/61) are visible for about the first 1.5 s after READY and then hidden for good
(`p1_attempt2_review/flip_probe.py`, two cold control loads, same timeline). The frozen PHONE_LOW terminal predicate (READY + 3 equal zero-scale snapshots, written by Claude-review) does not wait for this one-time change,
so the executor's snapshot 1 differs from snapshots 2-3. My own earlier pair runs started 1 s later and missed it. The executor applied the frozen rule correctly and did not relax it.
The 7 instanced meshes are not in the dynamic-exclusion list (they are static after the flip), so the cause of the hide itself is not explained here.

## Why the trace has 2 UNKNOWN edges (U02)
The seed's batch group (18 members) has two scene meshes with the same material, both camera blockers: 24 vertices and 432 vertices (`merge_probe.py`).
432 = 18 x 24, so the merged mesh is the 432-vertex one and the 24-vertex mesh is an unmerged single. This is derivable offline from the recorded group members and vertex counts
(a stronger proof is to match merged positions to the transformed member positions); it did not need a 10th site. The executor did not derive it, within its line budget.

## Other items
U03 (total body count 659 vs 660 in one DESKTOP_HIGH pair): known +/-1 cold-load noise (attempt 1 sanity probe 572/571), static fingerprints equal. U04 (draw-call and physics comparisons) not run by P1 design;
Claude-review calibration not run because P1 stopped first. U05-U07 recorded, not interpreted.

## Budget
Cumulative 987 of 2,400 after two attempts. Projected if P1 attempt 3 (about 100 lines) and P2-P4 at the earlier estimates (520 + 330 + 420) follow: about 2,360, margin about 40 lines.

## Options for Martin
A. Close T-019B1.6 as a negative result now (D-148 default): approach proven feasible for the first seed (7 of 9 edges, collider, night, HVAC, kit, batch), no migration decision available. Recommended: two attempts surfaced two freeze gaps, and the cumulative margin would be about 40 lines.
C. One final P1 attempt 3 with two narrow fixes: a PHONE_LOW terminal predicate that waits out the 1.5 s hide (frozen text and pre-validated by Claude-review with the real predicate), and offline resolution of U02. Needs Martin's explicit override of the D-148 closing rule and a decision on the cumulative cap (raise or accept a likely cut-off in P3/P4).
Nothing is authorized by this review: no stage release, scope selection, migration, runtime change, CACHE. All live ownership LEGACY, migration_ready_object_ids=[].
