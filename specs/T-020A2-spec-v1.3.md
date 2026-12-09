# T-020A2 Spec v1.3 — Combined player rear grip and MONSTER service braking

2026-12-09 | G0 CONDITION-CONSOLIDATED DRAFT — NOT AUTHORIZED

Design owner: ChatGPT. Task owner and independent reviewer: Claude-review. Implementer: Gemini (Antigravity), Stage 3, Martin-selected D-188. HIGH risk; SMALL, one task covering two bounded changes, one code PR. Mechanically testable frozen values and branch contracts justify Stage 3 routing; open-ended physics tuning is excluded. Full COLLAB v3.8 §4.3 applies.

Design BASE of v1.2: `0efd75b91abaa78d22f119b6580499ce59f02838`. G0/registration reference main: `5f8d5dd99e75855098f3ab04e7ed387e18ada9d7` (PR #280). Expected index.html SHA256 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`; BASE CACHE `vh-2026-12-02-02`. Claude-review re-verifies exact execution BASE, source boundaries and hashes before authorization; the expected runtime hash is inherited from the verified G0 record, not freshly computed here.

Parent T-020 Master v1.1; D-171/D-172; D-178/180/183/187 accepted evidence; D-184 selected V_B1_1.10; D-188 selected Path C, Gemini and protected exit restore; D-189 design ownership; D-190 G0 recorded; D-191 Martin's envelope, delivery and baseline timing decisions. Preserve v1.0/v1.1 and binding A2-C1..C8 / A2v11-C1..C6 except explicitly superseded scope/stage terms. This v1.3 consolidates v1.2 and A2v12-C1..C8; no new production behavior or test-scope reduction. Full child IDs throughout; bare B2/B3/C2/C3 refer to WE-04 gates, never T-020 children. References to G0 conditions use their full A2v12-Cn IDs. Nothing is authorized by this draft.

## 1. Gap register and decisions

T-020A2a — player rear grip: BASE rear grip 3.1 outside handbrake; post-release neutral spin-lock reproduced. S0c all ten candidates recover 153 affected rows (111 merged groups), nine repeats. V_B1_1.10 selected by Martin; V_B0 and V_B1_1.05 rejected for brake collateral. Target complete neutral recovery, protected gas/handbrake/coast/slope parity, partial brake-release improvement only. S0c selected V_B1_1.10: 57/432 within 0.5 rad, 375/432 above 1 rad; BASE 20/432 within 0.5 rad. These are descriptive aggregates, not combined HEAD aggregate gates (A2v12-C4). Multipliers 1.00–1.05 untested; no global minimum claim or further sweep.

T-020A2b — MONSTER service brake: BASE forward service brake 100; S0d driven MONSTER flips 15/36 per seed; front-only flips 27/36, rear-only none. Other five archetypes never flip; their PITCH_UP is rear unloading, not a defect. Select MONSTER-only SCALE_075 (75 on all four wheels during forward service brake). Accepted S0d non-flip stop cost mean +0.2%, max +5.8%; RAMP_030 +3.7%, max +8.1%, introduces temporal state; REAR_ONLY changes balance with untested lock/spin. Global scaling rejected (SUPER/MUSCLE +11–15%). No fallback implementation under this spec. Target zero flips and bounded pitch, stopping cost and spin collateral.

G0 verified SCALE_075: 0 FLIP in 108 MONSTER rows, min up.y 0.9978, min wheel contact 2, max pitch 0.067 rad; matched BASE non-flip rows n=63, speed-group means/max within proposed 10% limits. G0 scratch A+B probe: 36 MONSTER driven rows in one process, 0 FLIP, min up.y 0.9978, 0 STEP_MISMATCH; straight-stop rows bit-identical to SCALE_075 alone. These support feasibility, not production acceptance; production HEAD and all independent repetitions remain required.

## 2. Production contract (unchanged from v1.2)

Only current-player branch (`STATE.mode === 'CAR' && STATE.currentVehicle === this`) of RealisticRaycastVehicle.update and flag-guarded restore in the real toggleEnterExitCar exit branch before relinquishing currentVehicle. G0 source locators at 0efd75b9: player predicate 8514; gas/brk 8536–8537; branch 8596–8615; handbrake 8616–8626; non-handbrake 8627–8633; constructor grip 7889 protected; entry 9155–9156, exit 9166/9173, exit callers 9296/10770/10772/10848; traffic freeze 9957–9968 skips current player. Rear grip writers at constructor, 8618–8619 and 8628–8629. Re-pin exact permitted ranges and all ownership loss paths at execution BASE; STOP if an additional path or unrelated edit is needed. No constructor/shared wheelOptions edits. Per-vehicle ownership flag initially absent/false, never persisted.

| Existing state (priority preserved) | Rear grip | Brake |
|---|---:|---|
| Handbrake (overrides all) | 0.85 | existing rear 65/front 0 |
| gas, forwardSpeed < -1.5 | 3.1 | 90 |
| gas otherwise (including speed cap) | 3.1 | existing |
| no gas, brk, forwardSpeed > 2.0 | 3.41 | MONSTER 75; others 100 |
| no gas, brk, forwardSpeed <= 2.0 | 3.1 | existing reverse/idle branch |
| neither gas nor brk | 3.41 | 6 |

T-020A2a gate uses semantic branch state, NEVER brakeForce == 100, engineForce == 0, speed magnitude or archetype alone. No additional speed gate. Both rear wheels always match. Set ownership flag only for 3.41; clear when normal 3.1 or handbrake 0.85 is applied. On exit, only if owned flag true restore both rear wheels to 3.1 and clear flag before relinquishing player ownership and before the first non-player physics substep. Preserve existing handbrake residue 0.85 and G05 steering residue; do not globally reset grip. No new lifecycle hook or broader cleanup. Test actual ordering, not emulated exit. No stale flag on re-entry or handbrake transition.

## 3. Protected classifications and non-goals

PLAYER_ONLY: the two changes in §2, only current player (including player-controlled police archetype). SHARED: constructor, wheel options, front grip, mass, suspension, engine, timestep, collision and resetTrafficBody unchanged. AI/POLICE: autonomous commands, lifecycle and grip unchanged except removal of the newly owned player boost before exit. MISSION: raw steerInput, DRIFT threshold, score increment, handbrake 0.85 and existing handbrake brake commands unchanged; test predicate parity and actual mission transitions. No steering-law change (T-020A1 NO_CHANGE), speed cap change, artificial yaw/velocity reset, auto-upright masking, asset/CREDITS/save/sw.js/CACHE/WE-03/cannon-es change by implementer. No other physics boundary. No T-020A3+ authorization. All WE-04 gates and C1d pause unchanged.

## 4. Test plan and acceptance — all gates conjunctive

### 4.1 Frozen manifest, reproducibility and attribution

Claude-review freezes exact accepted S0c/S0d scripts, row keys, seeds, dt, approach, class definitions, corrected oracle, sample windows, canonical comparable fields/digests, domain/invalid masks and expected results before authorization. Existing accepted tests/results read-only. Use actual production functions, no diagnostic hook replacing changed code. Run BASE and HEAD in three fresh sequential processes, three original seeds, dt 1/60, 1/30, 0.05. Preserve complete coverage, raw data and digests. Reviewer independently obtains both versions. A-only/B-only attribution may use authorized test-only controls, never production toggles. Combined HEAD is decisive. Report missing/unmatched rows as INCONCLUSIVE, digest instability as INVALID; neither passes. Keep S0c full affected rows, brake rows, Q2/Q3/Q4/Q6 and S0d driven stops, interaction, lifecycle, negative controls and performance. No narrowing under A2v12-C1.

### 4.2 T-020A2a gates

All 153 affected neutral rows RECOVERED in every repeat (111 merged groups additionally reported), zero new LOCKED/MARGINAL or neutral speed masks. Preserve accepted RECOVERED predicate; do not revive invalid Y2 0.8s gate. Non-MONSTER production rows match accepted V_B1_1.10 per A2v12-C5. Gas and handbrake Q4, Q2 slope, Q3 coast match BASE. Neutral Q4 per-cell yaw/radius change <=5% where applicable, with frozen absolute tolerances and radius-domain rules in §4.6; do not divide by near-zero quantities. G0 must freeze exact comparison precedence for each field, without relaxing any protected gate.

Brake-release (A2v12-C4): 20/20 protected groups, zero new pre-spun rows, no new Q5/Q6 flips. Preserve accepted corrected classes/masks; report heading bins <=0.5, (0.5,1], >1 rad. Non-MONSTER rows digest-equal to accepted V_B1_1.10 rows. Every MONSTER row must be no worse than the accepted A-only profile for the same frozen key in both class and heading bin. Neither metric may trade off against the other. Report per-archetype counts plus full 432-row aggregate for selected A-only and combined HEAD; also retain BASE aggregate as historical reference. The former 57/375 aggregate hard bounds are superseded: report them, do not decide by aggregate alone. No missing rows or masks may conceal a deterioration.

### 4.3 T-020A2b gates

Reproduce S0d driven straight-stop at 60/100/140/top, approach within ±0.5 km/h, all original dt/seeds/rows. MONSTER FLIP=0 and min up.y >=0.95 throughout valid stop window (G0 verified candidate min 0.9978). No auto-upright, invalid contact, artificial speed reduction or truncated trace. Preserve accepted S0d valid contact/window rules; do not require all four wheels loaded at all times (candidate minimum contact count 2). On matched BASE non-flip cells only, mean stop-distance increase per speed <=10%, individual <=10%. Report time and distance for all cells. Flipped BASE distances are tumble artifacts, not comparators; compare those HEAD rows to accepted upright SCALE_075 traces with frozen rules and digest parity. Other archetypes B-only identical to BASE; combined S0c rows match A profile and driven S0d stops match §4.7.

Wheel slip/lock-spin proxy (A2v12-C2): per rear wheel, while signed forward speed >2 m/s, record `sliding` true or `skidInfo` <1. Use actual cannon-es telemetry at frozen sampling points and retain both wheel traces/flags. `deltaRotation == 0` alone is NOT a wheel-lock predicate because cannon-es zeroes it when |brake| > |engineForce| (~7370). This is a traction/sliding proxy, not direct proof of a mechanically locked wheel. Combine with accepted heading bins, corrected classes and pre-spun rows (|unwrapped yaw_rel| >3 rad, using the accepted window). A new lock/spin is a row whose accepted class OR heading bin worsens relative to the same selected A-only key; zero such rows. Preserve zero new pre-spun rows and protected-group gates. Report proxy flags even where class/bin is unchanged; do not infer zero physical wheel lock merely from PASS. Freeze exact sampling and class/bin order from accepted oracle before running. If required telemetry is unavailable or classification is ambiguous, STOP; no post-result predicate changes.

### 4.4 Interaction and branch tests

Rerun full MONSTER S0c neutral/brake rows with both changes, including driven approaches, brake-on-release and opposite steering, all dt/seeds. Require T-020A2a gate active at 75; no new pre-spun or LOCKED/MARGINAL rows, no new flips, heading-bin parity as above. Reverse braking 90 and reverse propulsion branch command parity; gas+brk priority, speed-cap gas, threshold crossings at -1.5 and 2.0, neutral-to-gas/brake and brake-to-reverse; no new discontinuity beyond existing semantics. Handbrake override with gas/brk and steering; release to correct profile. Verify raw DRIFT scoring and on-foot input parity.

### 4.5 Real lifecycle browser check

Invoke real toggleEnterExitCar through valid entry/exit conditions. Read-only snapshots immediately before exit, after ownership clear and before first non-player physics substep. Exit boosted neutral and service brake -> both rear wheels 3.1/flag clear; exit handbrake+steer -> 0.85 residue/flag clear, existing steering residue unchanged. Exit normal -> no new write. Re-enter same/different car, repeated transitions, autonomous AI/police and player-controlled police cases. Verify no boost outside current player and no protected state mutation. Emulation cannot substitute. Browser unavailable -> BLOCKED.

### 4.6 Numeric noise and quantization (A2v12-C3)

Accepted repeats bit-identical across three seeds and three fresh processes; frozen observed noise floor zero. Any disagreement in repeated canonical digest for the same expected repeat group is INVALID, not tolerated. Report separately and preserve evidence; do not average away disagreement. Improvement claims remain subject to the inherited >3× observed noise rule; zero noise does not dispense with effect-size or absolute gates.

HEAD-vs-BASE numeric tolerances where numerical comparison (not exact digest parity) is specified:
- yaw rate absolute difference <=0.01 rad/s;
- lateral speed absolute difference <=0.5 km/h;
- radius comparison only in S0b Q4 domain: forward speed >5 km/h and |yaw rate| >0.02 rad/s, relative difference <=5% against valid BASE radius;
- time comparison quantization allowance <=one control frame, exactly the dt of that row (1/60, 1/30, 0.05 s). A claimed measured time improvement must be >=one such frame as well as pass its improvement gate. Record event alignment.

No percentage on near-zero denominator. Outside the radius domain report N/A with reason; a domain crossing may not silently mask an otherwise required failure, class, or protected row. Preserve accepted validity masks and numeric gates. Freeze handling of boundary values and all remaining field-specific comparisons before execution. These tolerances do not excuse any digest mismatch in §4.7 or loosen a class, flip, protection or stop-cost gate. No retroactive widening.

### 4.7 Frozen parity (A2v12-C5)

| Test family | Exact production HEAD parity target |
|---|---|
| S0c non-MONSTER production rows | accepted S0c V_B1_1.10 |
| S0d straight driven stops, non-MONSTER | accepted S0d V_BASE |
| S0d straight driven stops, MONSTER | accepted S0d V_SCALE_075 |

Use exact canonical numerical digests for the corresponding family and matched key, not a cross-family comparison. Straight stops are a stronger gate than stop-cost bounds; both must pass. Freeze canonical field set, harness equivalence, accepted inputs/digests and any specific known comparison difference with its reason before the run. Any proposed departure from exact parity requires explicit pre-run review and disposition; no after-the-fact explanations to turn a mismatch into PASS. Unexplained mismatch FAIL, invalid repeat INVALID. Reviewer independently checks all.

### 4.8 Performance, regressions, negative controls

At least five matched BASE/HEAD physics-step pairs per PHONE_LOW, DESKTOP_HIGH, PHONE_MED, TABLET_MED; same scene/seed/workload, median ratio <=1.10 per configuration. Actual renderer.info.render.calls equal in matched fixed-camera scenes; report absolute counts, geometry/texture/triangle counts. No headless FPS claim. Run all AGENTS mandatory checks, frozen WE-03 integrity, traffic/police/mission/collision/save/PWA regressions. Claude independently reruns all and alone wires new tests into CI in its authorized integration/docs/release work; verify actual CI execution. Gemini must not edit CI.

Negative controls: wrong branch at 75, wrong archetype, reverse brake changed, handbrake override lost, stale owned grip after exit, fake lifecycle, flip/mask suppression, missing row, unmatched perf. Each must fail its intended assertion. Retain positive controls and frozen expected failures. No mutation in production release artifacts.

## 5. Envelope and delivery (A2v12-C1/C8, D-191)

Hard maximum 900 authored lines total: production <=150 and tests <=750. No reserve, no unused historical allowance transfer, no scope reduction.

| Scope / proposed file (exact paths to freeze) | Cap | 90% STOP checkpoint |
|---|---:|---:|
| index.html runtime total | 150 | 135 |
| T-020A2a including restore (within runtime) | 80 | 72 |
| T-020A2b (within runtime) | 40 | 36 |
| shared interaction (within runtime) | 30 | 27 |
| tools/test/t020a2ab_profiles.mjs | 450 | 405 |
| tools/test/t020a2ab_check.mjs (oracle) | 160 | 144 |
| tools/test/t020a2ab_lifecycle.py | 80 | 72 |
| tools/test/t020a2ab_perf.mjs | 60 | 54 |
| tests total | 750 | 675 |
| combined total | 900 | 810 |

Count copied helpers, inline/generated executable source, temporary programs and failed attempts cumulatively under existing rules. Freeze counter, line attribution (no double counting within runtime subcaps), result paths and evidence ledger. STOP at any applicable 90% checkpoint, written review required to continue within cap; never exceed a cap. G0 estimated prior cumulative planned envelope about 3940, plus 900 = about 4840; Claude-review reconciles exact historical planned vs actual ledger and new envelope before authorization. This is not a claim of actual line use. If infeasible STOP, do not narrow coverage, silently reuse reserve or omit performance/lifecycle tests. No changes to merged tests, docs, specs, CI, sw.js or binary assets by Gemini. One branch `gemini/T-020A2ab`, one code PR, shared lock free. No hidden executable artifacts.

## 6. Authorization, device gates, release and STOP

A2v12-C6/C7, D-191 supersede v1.2's stricter timing and candidate-delivery language. Both Galaxy S26 Ultra PHONE_MED and Galaxy Tab S11 TABLET_MED BASE records may be captured in parallel with authorized Gemini work; they are NOT a precondition for Gemini starting. They ARE mandatory, accepted and tied to verified BASE runtime/CACHE before device acceptance and release. Freeze scenarios, preset, cap, viewport, resScale, warm-up, complete uninterrupted ?fps=1 windows and actual available FPS metrics. No headless substitute. No baseline capture against a changed candidate mislabeled BASE.

S2: Martin evaluates both devices on verified candidate runtime identity and matched scenarios, neutral release, MONSTER brake and ordinary driving/DRIFT feel; target average >=30 FPS or separately approved BASE-relative rule frozen before implementation. Candidate delivery selected by Martin: normal release, CACHE bump by Claude-review only after independent PASS and Martin device acceptance; rollback is revert plus a new CACHE bump by Claude-review, not cache reuse or merely reverting source.

Ordering constraint: Martin must be able to test the exact candidate on both devices BEFORE the normal public release/CACHE bump. Claude-review must identify, verify and record a viable pre-release device-test method and candidate identity before authorization; this is a test-method prerequisite, not permission for a separate public candidate page, early CACHE bump or premature merge/release. D-191 does not establish that the method already exists; if it cannot be demonstrated, STOP/BLOCKED and return to Martin for an explicit delivery decision. A separate candidate page is not pre-approved; follow D-191 if Martin says others use the game. Never claim acceptance of a stale cache or require release first to obtain the acceptance that gates release.

G0 confirmation must reconcile all binding conditions, exact source ranges/hashes, manifest, numeric/lock proxy predicates, parity, envelope and real lifecycle/performance/device method. Martin explicitly approves the reviewed spec and envelope, followed by registration and separate explicit 授權 for S1. D-191 resolves design decision items only; it is not implementation or merge authorization. Before execution Claude-review verifies D-013 main protection (required PR, enforce_admins, no force push/delete, empty rulesets), exact execution BASE, one-PR lock and Stage 3 qualification. D-139 Claude-impl cross-model rule not applicable to Gemini implementer. COLLAB two-review-round limit and Stage 3 downgrade rules apply.

STOP for any gate failure, missing or INVALID evidence, source/ownership ambiguity, cap checkpoint, unexpected shared impact, failed branch protection, unavailable browser/perf/device method or scope expansion. No fallback tuning to RAMP_030 or other values, no weakening thresholds, no second code PR. Report FAIL/INCONCLUSIVE/INVALID/BLOCKED; Martin may choose accepted existing behavior or new design. NO_CHANGE does not mean defect repaired. Merge/release only after independent PASS, required CI and explicit Martin acceptance/merge; CACHE bump Claude-review only. No automatic successor release.

## 7. G0 disposition and disclosures

All A2v12-C1..C8 confirmed. C1/C6/C7 incorporate D-191. C2 clarifies proxy meaning, C3 distinguishes repeat validity from numerical tolerance, C4 replaces aggregate gate with per-key gates, C5 freezes exact parity, C8 reconciles the ledger and Claude-only CI responsibility. All are design/verification clarifications; no new production logic, parameters, test-scope reduction or implementation route. Record the approved combined one-task/one-PR scope as superseding v1.1's separate-unit plan only upon Martin approval and registration, not now. G0 reports verified feasibility; no new simulation, independent re-run, device measurement, runtime hash recomputation or repo edit by ChatGPT here. The pre-release device-test method and exact frozen manifest/ledger remain prerequisites to be demonstrated, not assumed completed. Neither this draft nor its handoff authorizes anything.

---
HANDOFF ChatGPT -> Claude
Task: T-020A2 Spec v1.3 — G0 condition consolidation, read-only confirmation
Base commit: 5f8d5dd99e75855098f3ab04e7ed387e18ada9d7 (review reference; re-pin execution BASE)
Read: COLLAB.md, AGENTS.md, TASKS.md, DECISIONS.md D-013/D-021/D-026 and D-178..D-191, Master v1.1, T-020A2 v1.0/v1.1 with binding reviews, T-020A2-spec-v1.2.md, T-020A2-g0-review-v1.2.md, accepted S0c/S0d evidence.
Context: CONFIRM all A2v12-C1..C8. Preserve Path C, Gemini Stage 3, V_B1_1.10, MONSTER SCALE_075 and protected exit restore. D-191 approves 150+750 envelope without scope reduction, normal release/rollback and parallel BASE device capture. C4 aggregate gate replaced by per-key parity/non-regression; C5 exact digest parity; C2 slip proxy, C3 zero repeat noise. No new production design.
Deliverable: Confirm consolidated spec and freeze exact manifest, cap ledger, source allowances, numeric/class/parity assertions and viable pre-release device acceptance method consistent with D-191. Present to Martin for explicit approval; register only after that approval; separate explicit 授權 required. Do not start implementation, tests, merge, release or CACHE bump on this handoff. Independent re-run after separately authorized Gemini implementation. No other child or WE-04 gate released.
SPEC: attached T-020A2-spec-v1.3.md.
