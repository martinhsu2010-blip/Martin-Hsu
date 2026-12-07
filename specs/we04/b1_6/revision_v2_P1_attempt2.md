# T-019B1.6 revision v2 for P1 attempt 2 (Claude-review, for Martin's approval; D-148 option B)

Status: PROPOSED. Not a release. P1 attempt 2 starts only after Martin approves this revision and the accounting choice in section 4.
A second failure closes T-019B1.6 as a negative result (D-148). Everything here is reviewer measurement on scratch, not executor evidence.

## 1. What changed and why (each item answers a recorded P1 attempt 1 finding)
| Finding (p1_review.md) | Fix | Verified by Claude-review |
|---|---|---|
| 1 patch records no collision/night/HVAC/group/blocker refs; no overflow flag | same 9 sites, payloads extended; H gets capacity 20000 and an `overflow` flag; 44 inserted lines, <=120 chars, one statement per line (`freeze_v2/apply_obs_v2.py`, sha256 6c73956a7dc1c6a9...) | strip recovers BASE d1a2f20a...; instrumented sha 4b7ad6b76d7e57fe...; node syntax OK; PHONE_LOW and DESKTOP_HIGH loads: no page errors, no overflow. For the first seed (-60, 420; 28x56x34): collider body mass 0 with half extents 14.7/28/17.7 (= w/2+0.7, h/2, d/2+0.7), exactly 1 body added, night-window range 46 entries, HVAC slot 1, 1 blocker added then replaced by the batch merge, bodyMesh found inside one batch group (18/42 members) (`v2_seed_resolution_probe.py`) |
| 3 static parity noise | source-defined dynamic exclusion + order-insensitive comparison + in-load stability (section 2) | control vs control 8/8 equal (4 pairs PHONE_LOW, 4 DESKTOP_HIGH, `cc_baseline_8pairs.jsonl`); v2 instrumented vs control 6/6 equal, no page errors (`inst2_vs_ctrl_6pairs.jsonl`) |
| 2 estimate omitted commands | section 4 counts commands and inline programs | arithmetic below |
| K3 per-entry spans | K3 already logs `list`; spans are derived offline from the retained list (executor work, no patch change) | not executed |
| 4 breaches | handoff v2 forbids chained/inline commands (commands are files), report at 90% | process rule |

Unchanged: 9 sites (cap 12), additive only, scratch only, environment texts and terminal predicate in `freeze/env_frozen.json`, schema ids, R01-R10, all live LEGACY.

## 2. Frozen static-world rule v2 (replaces the attempt 1 fingerprint)
- In-page text `freeze_v2/static_fingerprint_v2.js` (sha256 d3687729c498fbd9...), reviewer-owned, used byte-identically by the executor (0 executor lines).
- Dynamic subtrees excluded by source identity: PLAYER.group, MISSION.marker, PHYS_DEBUG.group, WORLD.ferrisWheel, radarDish, oceanMesh, dropGondola, carousel,
  coasterCars, pedestrians[].group, yachts, crates[].mesh, fountainJets (the same set batchStaticMeshes excludes), the five physics-prop InstancedMeshes
  (crate, barrel, coneBase, coneBody, coneStripe), and for every WORLD.vehicles entry: chassisGroup, bodyPivot, fallbackVisualGroup, flameGroup, modelTemplate, carModel, wheelMeshes, wheelClones.
- Static scope = every other mesh and instanced mesh, physics bodies with mass 0, roofs, buildings, camera blockers, body count, zero-scale window count.
- Comparison is order-insensitive (async model attachment changes scene order between loads): instanced entries sorted, mesh hash commutative.
- Valid only if the 3 snapshots 1 s apart are identical in each arm and the two arms are equal; otherwise R03 INCONCLUSIVE. Not a PASS by itself: C/C calibration (physics, draw calls) still runs under the frozen rules.
- Evidence it is needed: in attempt 1 the unexcluded fingerprint differed even control vs control (wheels of vehicles, physics props, ordering).

## 3. P1 attempt 2 scope (same as spec P1)
Same PHONE_LOW + DESKTOP_HIGH x 3 pairs (12 loads), same environment, plus: all five input archives supplied (attempt 1 had no Stage D rev2, so R01 was BLOCKED),
first-seed complete trace (visual: window range, night range, HVAC slot, kit spans from K3 list, batch group membership; collision: body, shape, extents), observer overflow flag checked,
static parity with the v2 rule, and unresolved items. Reuse of attempt 1 sources (`cl.py`, `inputs.py`, `manifests.py`, `roots.py`, `harness.py`, byte-identical when unchanged) is allowed and recorded.

## 4. Line accounting and the decision Martin must make
Attempt 1: final sources 406 + patch 27, inline programs 103, pre-logger 4, replaced 35 => 575 (cap 500, breached; counted in the cumulative total).
Attempt 2 estimate (new or modified normalized lines only; reused byte-identical files count 0 and are listed): patch 44; harness changes about 40; first-seed trace resolver about 110;
analyze.py changes about 40 (including fixing its 8 long lines); commands/inline programs about 60 (no chaining, commands saved as files); packaging reuse 0 => **about 295** (range 250 to 360).
Cumulative: 575 + 295 + P2 about 520 + P3 about 330 + P4 about 420 = **about 2,140 of 2,400** (worst case at stage caps 575 + 500 + 700 + 450 + 500 = 2,725, over 2,400; the cumulative cap, not the stage caps, then binds P2 to P4).
Decision: Martin chooses how to read the P1 stage cap for attempt 2.
- X (recommended): attempt 2 has its own cap of 500 on new or modified lines (reused byte-identical lines excluded); attempt 1's 575 stays in the cumulative 2,400; report at 90% (450), STOP at 500; P2 to P4 caps unchanged and a stop at cumulative 2,200 for a G0 look.
- Y: keep one P1 cap of 500 across both attempts (not feasible, already 575): equivalent to closing T-019B1.6 negative.
Claude-review G0 conclusion on this revision: APPROVE WITH CONDITIONS (conditions = this document, X reading, five inputs supplied, fingerprint and patch hashes as above).

## 5. Not authorized (unchanged)
P2-P4, migration scope, canonical layout, B2/B3/C1, runtime change, asset import, CACHE, release, budget promotion. All live ownership LEGACY, migration_ready_object_ids=[].
