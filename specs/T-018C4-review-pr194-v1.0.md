# T-018C4 PR #194 review v1.0 (Claude-review)

PR #194 `claude-impl/T-018C4-lod-controller` (Claude-impl), BASE `ed18c4d`. Code review by Codex (read-only). Spec `specs/T-018C4-spec-v1.1.md` + G0 `specs/T-018C4-g0-review-v1.0.md` (D-095). Merged as `a4966fc` on 2026-12-01.

## Pre-start audit (main ed18c4d)
`specs/we03/c4_review/prestart_seam_probe.py`: one C1 registry holds `GEOMETRY:we03c3/R02-mesh@1#lod0/1/2` together (16,092 / 3,156 / 204 triangles); swapping `mesh.geometry` from LOD2 to LOD1 and releasing the old handle renders without error; the released geometry is disposed at the next `collect()`, not at release. `buildPrototypeGeometryData(p, 0)` about 17 ms headless (indivisible unit).

## Rounds
| Head | Codex | Claude-review | Finding |
|---|---|---|---|
| 0ab194f | (no verdict; first run stalled) | CHANGES REQUESTED | F1: C4-G25 aging untested (test-only fix: G25 aging test + NC27) |
| b66af95 | CHANGES REQUESTED | APPROVED | P1 (Codex): a stale auto replacement completion crashed a later fixed-LOD session (`s.lodSt` read unconditionally in `completeRep`). Missed by Claude-review in rounds 1-2. |
| fad06a3 | APPROVED | APPROVED | P1 fixed: other-session or no-policy completions release only their own handle and count in `life.staleRepCompletions`; auto->fixed and auto->auto restart test + NC28 |

## Final head fad06a3
- Size: production 227 (<= 450), C3 base lines changed 7 (<= 40), tests 454 + 188 = 642 (<= 1,000).
- Design as G0: C4 decides (preset table, footprint distance, hysteresis, cooldown on reversals only, look-ahead with reset at > 200 m/s / > 1,000 ms gap / source change), C3 executes; `bootAuto` boots one session; replacement swaps `mesh.geometry` inside `tick()` before releasing the old handle; identity sid + object_id + B token + replacement generation + LOD checked at completion and commit; replacement work shares starts 2, in flight 4, commits/activations 2 and the R1 budget; R2 codes kept; 4 presets run, 7 fail closed.
- Runs: syntax, frozen sections, A2/B/C1/C2a/C2b/C3/C4 Node checks PASS (C4: G01..G36 without G13, NC01..NC28 without NC25 RED); C4 browser check PASS on 0ab194f (production unchanged except the P1 branch since); CI 9/9 on fad06a3. Main protection checked before the merge (PR required, enforce_admins, no force push/deletion, rulesets empty).

## C4-C16 Control B vs Experimental C (headless, information only)
`specs/we03/c4_review/cmp.py`, results `control_b_vs_c_headless.jsonl`: PHONE_MED and TABLET_MED, 57/120, S1/S2/S6, B (`we03slod=2`) and C (`we03slod=auto`), plus M (auto with C3's 650/750 radii, a test-only controller) at 120 S1/S6; 60 s windows, 3 sessions in parallel; 28/28 cells completed (M rerun after a probe bug in the first batch).
- Independent render-boundary probe (top-level `renderer.render` wrapper): 0 meshes referencing a disposed geometry, 0 duplicate representations, 0 meshes without geometry in every cell.
- Replacement: stale commits 0 (6 commits correctly rejected for objects that left retention), failures 0, exhausted 0; cooldown suppressions 0-1, hysteresis suppressions up to 702 per session (S1 border sweep).
- Matched radii (M vs B, 120 S1): same resident medians (55); median triangles 0.95 -> 0.96 M (PHONE) and 1.01 M (TABLET), draw calls 214 -> 225/232; up to 19-22 objects at LOD0 and 42-48 at LOD1 near the route. C with its own radii keeps more objects (entry 675/765 m).
- Timing (SwiftShader, parallel): init 9-23 s, initial pop-in up to 9.9 s, replacement latency up to 11.4 s, maxUnitMs up to 255 ms. Not device evidence.

## Release (D-096)
`we03-c4.yml`; C3 and C4 live browser steps rerun once only when the C2b driver reports `INTERRUPTED` (runner frame gap > 1 s), same assertions (Martin "同意", 2026-12-01 12:31); C4 file allowlist pinned to the #194 merge; frozen-sections check re-pinned at a4966fc with C3 and C4 accepted (the bounded-edit mode and its self-control, which only edited the first C3 lines, are removed); CACHE `vh-2026-12-01-01` -> `vh-2026-12-01-02`.
