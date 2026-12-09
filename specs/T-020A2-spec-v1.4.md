# T-020A2 Spec v1.4 — Combined player rear grip and MONSTER progressive service braking

2026-12-09 | REVISED DRAFT FOR G0 — NOT AUTHORIZED

Design owner: ChatGPT. Task owner / independent reviewer: Claude-review. Implementer: Gemini (Antigravity), Stage 3, retained from Martin's D-188/D-193/D-194 selection for the same combined task, subject to renewed approval and release. HIGH risk; one bounded task, two changes, one code PR. Full COLLAB v3.8 §4.3 applies. This is not a new implementer selection or a permission to resume.

Review reference main: `c3a570f2d72604a599fcb7450088465fb23722da`. Previous execution BASE D-194: `657a6323` (short SHA as recorded). Expected unchanged BASE index.html SHA256 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`, CACHE `vh-2026-12-02-02`. Re-pin full execution BASE, hashes and worktree/PR status before any new release. No runtime hash recomputation is claimed here.

Parent: T-020 Master v1.1. Preserve D-171/172, accepted S0/S0b/S0c/S0d evidence D-178/180/183/187, D-184 rear grip choice, D-188 Path C and exit restore, D-189 design ownership, D-191 envelope/delivery timing decisions, D-193 delivery Y and A2v13-C1..C4, except the explicitly replaced SCALE_075 design, its dependent parity expectations and any subsequently approved line allocation. D-194 is the stopped v1.3 authorization; it cannot authorize v1.4. Preserve earlier binding A2-C1..C8, A2v11-C1..C6 and A2v12-C1..C8 except explicit supersessions already recorded. Full child IDs throughout; bare B2/B3/C2/C3 refer only to WE-04 gates. No other task or governance gate opens.

## 1. Evidence, gap register and decision

### 1.1 T-020A2a — unchanged

BASE rear frictionSlip 3.1 outside handbrake; post-release neutral spin-lock reproduced. S0c all ten candidates recovered 153 affected rows (111 merged groups), nine repeats. Martin selected V_B1_1.10; V_B0 and V_B1_1.05 rejected for brake collateral. Complete neutral recovery; gas/handbrake/coast/slope parity; partial brake-release improvement only. S0c V_B1_1.10 aggregate: 57/432 within 0.5 rad and 375/432 above 1 rad; BASE 20/432 within 0.5 rad. Descriptive aggregates only; no global minimum claim or additional multiplier sweep. The rear boost and its approved ownership restore are unchanged.

### 1.2 T-020A2b — revise candidate, not gates

BASE full forward service brake 100. Accepted S0d driven MONSTER: 15/36 flips per seed, front-only 27/36, rear-only none. Other five archetypes never flip; their PITCH_UP is rear unloading, not a defect. Existing braking and steering constraints remain.

Post-D-194 stop report supplied by Claude-review (not independently reproduced by ChatGPT): Gemini stopped before editing; MONSTER 140 km/h P2/P3a brake-on-release with SCALE_075 and selected A: 22 groups / 66 rows per process RECOVERED -> LOCKED, 60 new pre-spun rows, no worse heading bin (6 better). All variants turn about 180 degrees in this condition; at tR+0.8 s A+B retains about 84 km/h vs BASE 42 and A-only 59; at tR+2.2 s yaw rate 1.28–1.83 rad/s. Real deterioration, not a classifier defect. Prior G0 straight-stop-only combined probe was insufficient. Preserve failed evidence; do not relax class, bin, pre-spun, window or speed-mask predicates.

Reviewer scratch combined probe on accepted S0c MONSTER brake-on-release P2/P3a/P3b, 216 rows in one process, plus Q5/Q6:

| B candidate | Release / interaction evidence | Accepted S0d straight-stop evidence | Decision |
|---|---|---|---|
| SCALE_075 | 22 worse groups; 60 new pre-spun rows | 0 flips, max +5.8% stop cost | reject |
| RAMP_030 | 0 worse class, 0 worse bin, 0 new pre-spun; 114 better bins; Q5 flips 6->0 (6 STABLE); Q6 flips 3->0 | 0 flips, min up.y reported 1.00 (rounded), mean +3.7%, max +8.1% | select for G0 |
| REAR_ONLY | release gates fine | max +14.4% >10% gate | reject |
| RAMP_015 | 4 worse groups | one flip remains | reject |

RAMP_030 is a candidate supported by existing accepted S0d evidence and the supplied one-process combined probe, not a verified production fix. The probe is not a substitute for the complete frozen matrix, independent repetitions, production lifecycle and performance tests. A-only with B deferred would avoid this new state but leave the confirmed MONSTER pitch-over unresolved and change the approved combined plan. Do not choose it here; it remains a Martin decision only if the revised combined task fails. No fallback, new sweep, adaptive ramp or parameter optimization authorized.

## 2. Production contract

### 2.1 Source boundary and priority

Only the current-player branch (`STATE.mode === 'CAR' && STATE.currentVehicle === this`) of RealisticRaycastVehicle.update and the real toggleEnterExitCar exit branch before ownership is relinquished. Original G0 locators at 0efd75b9: player 8514, gas/brk 8536–8537, branch 8596–8615, handbrake 8616–8626, non-handbrake 8627–8633, constructor grip 7889 protected; enter 9155–9156, exit 9166/9173, callers 9296/10770/10772/10848; traffic freeze 9957–9968 skips current player. Re-pin exact edit ranges and every ownership loss path; STOP if another path or other source boundary is needed. No constructor or shared wheelOptions edits. Per-instance state may be initially absent, not persisted. Preserve physicsWorld.step before vehicle.update and the existing frame dt clamp; no new physics callback, timers, substep or render-loop edits.

| Existing state (priority preserved) | Rear grip | Brake | B elapsed state |
|---|---|---|---|
| Handbrake overrides all | 0.85 | rear 65, front 0 | reset |
| gas, forwardSpeed < -1.5 | 3.1 | 90 | reset |
| gas otherwise (including speed cap) | 3.1 | existing | reset |
| no gas, brk, forwardSpeed >2.0, MONSTER current player | 3.1 * 1.10 | RAMP_030, all four equal | advance once per update |
| no gas, brk, forwardSpeed >2.0, other current player | 3.1 * 1.10 | 100 | no active state |
| no gas, brk, forwardSpeed <=2.0 | 3.1 | existing reverse/idle | reset |
| neither gas nor brk | 3.1 * 1.10 | 6 | reset |

### 2.2 T-020A2a unchanged

Semantic branch gating, NEVER numeric brakeForce equality, engineForce equality, speed magnitude or archetype alone. No new speed gate. Both rear wheels match. Use exact expression `3.1 * 1.10`, not literal 3.41 (A2v13-C1). Per-vehicle A ownership flag initially absent/false; set only for boost, clear on normal 3.1 or handbrake 0.85. On actual exit only if owned flag true restore both rear wheels to 3.1 and clear before ownership loss and first non-player physics substep. Preserve 0.85 handbrake residue and G05 steering residue. No global grip reset or broader cleanup. No changes to A scope or values.

### 2.3 T-020A2b exact temporal contract

Define an eligibility predicate: actual current player, archetype exactly MONSTER, gas false, service brake input true, handbrake false, signed forwardSpeed strictly greater than 2.0 m/s. All conjuncts are mandatory. Evaluate from existing input/branch state in the same control update. Do not derive eligibility from rear grip value, wheel brake value, abs(speed), speed cap, isAI or isPolice alone. In particular the old S0d hook used frictionSlip===3.1 and four brakes===100 to recognize its test case; that guard would disable combined A+B and MUST NOT be copied as the production gate.

State: one nonpersistent per-vehicle elapsed service-brake time in seconds (name to be pinned at G0). Initially absent or zero; zero/absent mean inactive, positive means last applied eligible ramp command belongs to this car. No shared/static clock. For each eligible update, first add the actual control-update dt to previous elapsed (zero if absent), exactly once; then compute 100 times min(1, elapsed / 0.30). Apply identical result to all four wheels via existing brake writer. Match the arithmetic order of accepted `V_RAMP_030` in `tools/test/t020a2_s0d_profiles.mjs` (advance before calculating, multiply after division/min). Keep double precision; no decimal rounding, artificial epsilon, alternate fixed dt, timer wall clock, substep advance, per-wheel advance, interpolation from 75 or configurable setting. Continue accumulating while eligible even after force saturates at 100, as in accepted hook; no elapsed cap or change of arithmetic unless a new design is approved. The first eligible frame is 100*min(1, dt/0.30), not zero. At nominal 1/60, 1/30, 0.05 the first values are ~5.56, 11.11, 16.67 and the theoretical full-force times are 18, 9, 6 frames; preserve actual floating-point sequence, do not force exact 100 early.

On each player MONSTER update where any eligibility condition fails, reset elapsed to zero before applying the unchanged existing branch command. This covers gas (including simultaneous gas/brk and reverse braking 90), handbrake (even if gas/brk held), neutral release, signed speed <=2 including exact equality and negative speeds. A zero-time or absent state is inactive; no positive elapsed outside the eligible last-applied player command. On a new eligible update following reset, start with that update's dt; do not resume previous progress. If sampled conditions never change between control updates, do not invent subframe transitions. Other archetypes never create or advance B state; no writes to autonomous AI/police or parked vehicles. No changes to engine, nitro, reverse, handbrake, light or mission commands; preserve raw brake intent and existing indicator semantics. A remains active during eligible ramp even at the first low-force frame and during saturation.

### 2.4 Exit, re-entry and residual command isolation — proposed B-specific scope extension

A exit restore stays exactly as approved. B elapsed must be cleared on actual ownership loss before currentVehicle is cleared and before the first non-player physics substep. Since physics steps before vehicle.update, merely clearing time can leave the last ramp brake command on a now non-player vehicle for a substep. To preserve the BASE carryover semantics, propose a narrow ownership-guarded B exit action: if this outgoing MONSTER has positive B elapsed (last applied branch was eligible), restore all four brake commands to their unmodified BASE value 100, then clear B elapsed, before relinquishing ownership. If already saturated, the command is already 100; avoid unnecessary writes where possible without changing semantics. No write to brakes when B state inactive (including handbrake, gas/reverse, neutral or ordinary exit). No global parked-brake reset, no change to A restore or steering residue. The positive B state is the ownership marker; use the last applied branch, not current raw key state that may have changed between updates. Exit and re-entry before a physics update must still start a fresh ramp. No effect on an unrelated vehicle. Preserve existing non-player branch update order and commands after exit.

This B exit command restoration is an additional protected-lifecycle allowance PROPOSED by the designer, not previously approved by Martin's A restore decision. G0 must verify necessity/feasibility against real BASE exit ordering and request explicit Martin approval of this narrow B scope. If not approved or a different ownership path is required, STOP; do not silently retain a changed non-player brake or add broader lifecycle hooks. Teleport/reset/G05 existing behavior is not widened: inspect actual ownership and predicate continuity, test unchanged paths, and STOP if another reset hook is necessary. No new persistence or general cleanup.

## 3. Protected classifications / non-goals

PLAYER_ONLY: A rear grip and A owned restore; B elapsed, MONSTER eligible brake command and proposed B owned exit restore. Player-controlled police archetype follows player identity but never B. SHARED: constructor, wheel options, front grip, mass, suspension, geometry, engine, timestep, collision, resetTrafficBody unchanged. AI and POLICE: autonomous steering, brake/engine, grip, lifecycle and physics unchanged; removal of newly owned A/B effects before exit restores BASE semantics, not new autonomous behavior. MISSION: raw steerInput, DRIFT predicates/score, existing handbrake 0.85 and brake commands, other mission rules unchanged; actual transitions and predicate parity required. No T-020A1 steering-law change, artificial yaw/velocity reset, speed caps, auto-upright masking, asset/model/CREDITS/save/cannon-es/WE-03 changes. No sw.js/CACHE edits by implementer. No T-020A3+ authorization. WE-04 gates and C1d pause unchanged.

## 4. Test plan and acceptance — all gates conjunctive, no relaxation

### 4.1 Manifest and reproducibility

Supersede manifest v1.0 with reviewed v1.1 before new authorization. Freeze exact S0c/S0d scripts, accepted row keys, seeds, dt, approach, classifier, corrected oracle, sample windows, canonical fields/digests, masks and expected results. Accepted scripts/results remain read-only. BASE and HEAD: three fresh sequential processes, three original seeds, dt 1/60, 1/30, 0.05. Full original coverage, raw data and digests; no scope reduction. Actual production functions only for HEAD acceptance; diagnostic A-only/B-only/combined hooks are test-only references, not substitutes or production toggles. Independent reviewer obtains both versions and reruns. Missing/unmatched -> INCONCLUSIVE; inconsistent repeat digests -> INVALID. Neither passes.

New pre-start gate: Claude-review must demonstrate the revised reference candidate on the COMPLETE affected combined matrix, not only straight stops. Include all 216 MONSTER P2/P3a/P3b brake release rows per process, all prior MONSTER/non-MONSTER protected families, Q5/Q6 and S0d straight stops. Use all original seeds and all three fresh sequential processes; verify no STEP_MISMATCH in valid runs and stable digests. Reproduce the 22-group SCALE_075 failure as a negative/reference control with the frozen v1.3 oracle; do not label the rejected candidate PASS. Verify RAMP_030 meets every existing gate and freeze its exact expected keys/digests, including combined straight-stop parity. The supplied single-process probe does not satisfy this gate. Scratch methods/costs must be explicitly authorized under the applicable COLLAB process before execution; this spec authorizes no probes. If reference parity fails, return to design, do not edit runtime first. Do not adjust test logic to force RAMP_030 through.

### 4.2 T-020A2a gates (unchanged)

All 153 affected neutral rows RECOVERED in every repeat (111 merged groups additionally reported), zero new LOCKED/MARGINAL or neutral speed masks. Preserve accepted RECOVERED predicate; do not revive invalid Y2 0.8 s gate. Non-MONSTER production rows match accepted V_B1_1.10 or BASE as required in §4.7. Gas and handbrake Q4, Q2 slope, Q3 coast match BASE. Neutral Q4 per-cell yaw/radius change <=5% where applicable with frozen absolute tolerances and radius-domain rules in §4.6. Preserve field precedence from prior frozen manifest; no percentage on near-zero quantities.

Brake-release: 20/20 protected groups, zero new pre-spun rows, no new Q5/Q6 flips. Accepted corrected classes/masks; bins <=0.5, (0.5,1], >1 rad. Non-MONSTER digest parity with accepted corresponding A-only/BASE keys. Every MONSTER row no worse than selected A-only V_B1_1.10 per key in both class and heading bin, independently; improvement in one never compensates deterioration in the other. Class order RECOVERED > MARGINAL > LOCKED, bin order <=0.5 > (0.5,1] > >1 (better to worse). Report per-archetype counts and full 432-row aggregates for A-only and HEAD, BASE historical reference; 57/375 descriptive only. No mask, missing row or extended window hides deterioration.

### 4.3 T-020A2b gates (thresholds unchanged; candidate reference updated)

S0d driven straight stops 60/100/140/top, approach within ±0.5 km/h, original dt/seeds/rows. MONSTER FLIP=0; min up.y >=0.95 over entire valid stop window. No auto-upright, invalid contact, artificial speed reduction or truncated traces. Preserve accepted valid contact/window rules, not an artificial requirement for all four wheels loaded. On matched BASE non-flip cells mean stop-distance increase per speed <=10% AND individual <=10%. Report all times/distances. Flipped BASE distances are tumble artifacts; compare HEAD against accepted upright V_RAMP_030 traces, not flipped BASE or V_SCALE_075. Exact digest parity for all MONSTER driven stops to accepted V_RAMP_030 after independent combined parity established at G0 (§4.7); both parity and threshold gates mandatory. Non-MONSTER B-only BASE parity, combined S0c A-only parity, S0d BASE parity.

Preserve A2v12-C2: per rear wheel while signed forward speed >2 m/s, record sliding true or skidInfo <1 at frozen sampling points; both wheel traces/flags retained. This is a slip proxy, not proof of physical wheel lock. deltaRotation=0 alone invalid (cannon-es zeroes it when |brake|>|engineForce|). Accepted heading bins/classes and pre-spun |unwrapped yaw_rel|>3 rad in accepted window. New lock/spin means class OR bin worse than matching A-only key; zero such rows; zero new pre-spun and protected-group gates. Report flags even without class/bin change. STOP if telemetry/classification unavailable. No altered threshold or sampling window.

### 4.4 Interaction (all original gates + ramp-specific assertions)

Full MONSTER S0c neutral/brake, driven approaches, brake-on-release, opposite steering, all dt/seeds. A gate remains active throughout RAMP_030 regardless of instantaneous brake magnitude; no new pre-spun, LOCKED/MARGINAL, flips or worse bins. Reverse braking 90 and reverse propulsion commands unchanged; gas+brk priority, speed-cap gas, crossings at -1.5 and 2.0, neutral-to-gas/brake and brake-to-reverse, handbrake override and return. Raw DRIFT scoring and on-foot parity. Preserve all prior assertions except replace the obsolete constant-75 expectation with exact ramp command.

New exact command trace cases at all three dt: first frame, every ramp step, saturation/hold, release before saturation, after saturation, fresh re-press, gas interruption (including gas+brk), handbrake interruption (including gas/brk combinations), threshold exactly 2.0 and either side with signed reverse, repeated service/reverse transitions. Include mixed dt sequence with independently computed cumulative time, proving no hard-coded frame count. Observe actual elapsed/4 brake values, A grip and flag, raw inputs, update count and before-next-step state; compare independent arithmetic oracle. No elapsed accumulation on skipped/invalid ownership updates. Verify two cars never share elapsed. Non-MONSTER service brake 100 immediately. No artificial speed holding in dynamics; controlled branch boundary fixtures separately labelled. Distinguish branch unit tests from actual driving traces.

### 4.5 Actual lifecycle browser tests (original plus B)

Real toggleEnterExitCar through valid entry/exit. Read-only snapshots before exit, after ownership clear and before first non-player physics substep. A boosted neutral/service -> 3.1 both rear wheels/flag clear; handbrake+steer -> 0.85 residue/flag clear, G05 unchanged; ordinary exit no new A write. Re-enter same/different car, repeated transitions, autonomous AI/police, player police. B: exit mid-ramp and saturated; verify elapsed reset and BASE carryover brake 100 before first non-player step if B exit restoration approved; inactive exit leaves existing command alone; exit after handbrake or gas/reverse/neutral; re-enter same car with brake held and different MONSTER -> first eligible dt only, no cross-instance state. Verify existing subsequent non-player commands and lifecycle unchanged. Actual browser required, no emulation substitute. Browser unavailable -> BLOCKED.

### 4.6 Numeric noise and quantization (unchanged)

Accepted repeat noise floor zero; canonical digest disagreement for same expected repeat group INVALID. Preserve evidence; no averaging to pass. Improvement >3x observed noise still applies alongside effect/absolute gates. HEAD-vs-BASE numerical comparisons only where specified: yaw rate absolute <=0.01 rad/s; lateral absolute <=0.5 km/h; radius valid only signed forward >5 km/h and |yaw rate|>0.02 rad/s, relative <=5% vs valid BASE; time tolerance <=one actual control frame (row dt), claimed improvement >=one frame. No near-zero percentage, outside-domain N/A with reason; domain crossing cannot mask protected failure. No widening or use of these tolerances to bypass exact parity, classes, flip, stop-cost or protection gates. Preserve accepted masks and field precedence.

### 4.7 Manifest v1.1 parity implications

Retain v1.0 input hashes, accepted row-key definition (file part, archetype, dt, speed, kmh, case, thr, variant, seed, cs, grade, dir, seq) and dg rounded-trace SHA1/16hex. Freeze normalized candidate mapping, never drop fields to obtain parity. S0c reference V_B1_1.10 where present, V_BASE otherwise (gas/handbrake-only cases). S0d reference V_BASE for non-MONSTER, V_RAMP_030 for MONSTER. Replace all V_SCALE_075 acceptance references, retain as rejected historical/negative evidence. Accepted mm!=0 rows excluded from digest comparison only until two clean repeats agree as v1.0; never exclude coverage, all HEAD mm=0. Other repeat instability INVALID.

Prior v1.0 row counts per process (carry original coverage; counts for moving sets must be reverified, not assumed equal under temporal state):

| Family | Non-MONSTER unchanged | MONSTER v1.4 treatment |
|---|---|---|
| q1 P1 | 291/291 parity | 108 parity expected |
| q1 P2 | 1620 parity incl 540 gas BASE | 216 parity expected; 108 brake moving vs A-only |
| q1 P3a | 1618/1620 clean parity; 2 accepted STEP_MISMATCH rows re-run | 216 parity expected; 108 brake moving |
| q1 P3b, Q2, Q3, Q4 | 108,150,60,270 parity | 54,30,12,54 parity expected; explicitly verify P3b brake rows included in supplied 216-row probe and classify any actual movement before freeze |
| Q5 | 165 parity | 33 moving candidate rows, per-key orientation/class/heading gates |
| Q6 | 90 parity | 36 parity expected; 9 service-brake-to-reverse moving |
| S0d driven stops | exact V_BASE | exact V_RAMP_030 |

Moving = B actually applied at any point in row; subsequent samples remain affected by earlier B history, even after elapsed reset. It is not permission to remove parity based on observed mismatches. Freeze exact moving keys from input schedules, independent semantic eligibility traces and reference candidate BEFORE implementation; explicitly reconcile P3b membership and Q5/Q6 rather than just inherit v1.0 counts. All unchanged keys retain exact historical parity. Each moving key must satisfy original A-only class/bin/pre-spun/orientation and stop-cost gates and exact digest to the newly frozen combined reference on comparable fields. For S0d all MONSTER straight stops require proof that combined RAMP_030 + A is bit-identical to accepted RAMP_030 alone (old proof for SCALE_075 does not carry over). If not, STOP for design review; do not silently substitute another reference or tolerances. Report 114 better bins and 0 worse as supplied scratch observations, not assumed frozen counts or acceptance substitutes. A2v12-C5 exact parity discipline retained. Any departure FAIL; any invalid repeat INVALID. No post-run exclusions, digest redefinition or reason added after failure.

### 4.8 Performance, regressions, controls (all retained)

>=5 matched BASE/HEAD physics-step pairs per PHONE_LOW, DESKTOP_HIGH, PHONE_MED, TABLET_MED; same scene/seed/workload, median ratio <=1.10 per profile. Actual renderer.info.render.calls equal in matched fixed-camera scenes; report absolute calls, geometry/texture/triangle counts. No headless device FPS claim. All current AGENTS mandatory checks, WE-03 frozen integrity, traffic/police/mission/collision/save/PWA. Claude independently reruns all; CI wiring only by Claude in its authorized work and verify actual CI execution.

Retain all negative-control purposes: wrong eligible branch (replace obsolete constant 75 control with wrong ramp gate), wrong archetype, changed reverse brake, lost handbrake override, stale A after exit, fake lifecycle, flip/mask suppression, missing row, unmatched perf. Add incorrect first frame/advance order, wrong 0.30 duration, fixed dt, per-wheel/substep overcount, gate by 100 or 3.1, missing each reset type, state shared between vehicles, stale B on exit/re-entry, changed non-player residual brake, class/bin/pre-spun suppression, rejected SCALE_075 regression. Each fails its intended assertion; preserve positive controls and exact expected failures. Test-only isolated controls, no production mutations. No weakening existing gates to fit budget.

## 5. Envelope and accounting — proposed revised hard caps (Martin approval required)

D-191/D-193 approved 150+750 for v1.3 only. RAMP_030 state/reset and lifecycle tests add real work. Keep production total 150, redistribute internal caps to reserve explicit space for B state and exit, increase test cap to 850; no reserve, no historical unused allowance transfer. All caps proposals, not feasibility claims. G0 must assess reuse and exact attribution, request Martin approval before release. If insufficient, STOP, do not narrow §4.

| Scope/file | Hard cap | 90% STOP |
|---|---:|---:|
| index.html total | 150 | 135 |
| T-020A2a including A restore | 80 | 72 |
| T-020A2b including B state/exit | 60 | 54 |
| shared interaction | 10 | 9 |
| tools/test/t020a2ab_profiles.mjs | 480 | 432 |
| tools/test/t020a2ab_check.mjs | 190 | 171 |
| tools/test/t020a2ab_lifecycle.py | 120 | 108 |
| tools/test/t020a2ab_perf.mjs | 60 | 54 |
| tests total | 850 | 765 |
| combined total | 1000 | 900 |

No double-counting within runtime subcaps. Count copied helpers, inline/generated executable source, temporary programs and failed attempts cumulatively, including any actually authored during stopped v1.3 attempt; user reports Gemini stopped before editing, verify actual ledger rather than assume zero. No separate unfunded reference probe: Claude-review must identify exact existing scripts/reuse and account any newly authored scratch/test source within approved cap or seek a separately approved capped method before running. Preserve previous 5140 planned ledger (4240 prior +900 v1.3); replacing unspent v1.3 planned envelope with 1000 would yield 5240 planned only if Claude verifies no actual v1.3 spend requiring additional accounting. Record old planned, actual stopped-attempt spend, new planned and cumulative actual separately; no silent write-off. G0 freezes ledger/counter/file paths/results and exact boundary attribution. At any 90% checkpoint STOP and obtain written review before continuing within hard cap. No hidden executable evidence, merged-test edits, docs/CI/sw.js/assets edits by Gemini. One branch gemini/T-020A2ab (or explicitly reviewed replacement), one code PR, lock free; preserve stopped evidence. No code editing on old authority.

## 6. Governance, device delivery and STOP

D-193 option Y is binding: both BASE device records (Galaxy S26 Ultra PHONE_MED and Galaxy Tab S11 TABLET_MED, ?fps=1, verified BASE runtime/CACHE) may be collected parallel to authorized Gemini implementation, not required to start; accepted before release and device acceptance. Freeze preset/cap/resScale/viewport, scenarios, warm-up, complete uninterrupted FPS windows. No candidate mislabeled BASE, no headless substitute. Independent Claude-review PASS and required CI, both accepted BASE records and explicit Martin merge/release authorization precede normal release and Claude-only CACHE bump. Martin tests exact released candidate immediately on both devices, matched scenarios, neutral release, MONSTER braking, ordinary driving/DRIFT feel, avg >=30 FPS or pre-approved BASE-relative rule. Final S2 acceptance only after Martin passes both; failed device check triggers rollback by revert plus new CACHE bump by Claude-review with required authorization, not reuse of old cache. No pre-release test requirement (void under D-193), no alternative candidate page implied. No successor release until accepted closure.

G0 re-review: reconcile binding A2v13-C1..C4 and manifest v1.0, freeze manifest v1.1 only after complete reference gate and exact state/lifecycle/source review, assess caps and D-194 stopped ledger, verify D-013 main protection (required PR, enforce_admins, no force push/delete, rulesets empty), exact BASE and shared lock, Gemini Stage 3 and COLLAB §4.3/two-review-round limits. D-139 does not apply to Gemini implementer. Present revised spec, B exit allowance, envelope, any needed scratch method and manifest to Martin; register only on explicit approval. Separate explicit 授權 required for v1.4 implementation; D-194 cannot be reused. If a pre-start reference execution is necessary before freeze, obtain its own reviewed method/permission first. No implementation, new tests, merge, release or CACHE bump authorized by this draft.

STOP on any old or new gate failure, missing/invalid evidence, repeat or parity mismatch, source/ownership ambiguity, unavailable required browser/perf/device method, checkpoint, failed protection, shared leakage, cap or scope expansion. No relaxing §4.2/4.3/4.4, no extending windows, no new mask, no substitute candidate or hidden tuning, no second code PR. Report FAIL/INCONCLUSIVE/INVALID/BLOCKED; return to design and Martin. NO_CHANGE is not a claim of defect repair. No automatic T-020A3 or WE-04 release.

## 7. Disclosures and change control

This is a full replacement design draft for v1.3, not a patch to runtime. Read exact repo rules, task/decision records, v1.3, G0 v1.3, manifest v1.0 and accepted S0d method, acceptance and ramp hook source. D-194 failure and new combined probe numbers are supplied by Claude-review in the handoff, not newly measured by ChatGPT; repository DECISIONS at review reference ends at D-194. Do not fabricate a new D-ID. No simulation, raw combined probe independent reproduction, device measurement, runtime hash computation or repository edit performed. RAMP_030 replaces rejected SCALE_075; no thresholds relaxed. Additional proposed decisions requiring Martin: B exit restore to BASE 100 while B owns last brake command (to prevent first non-player step leakage); 150+850 cap and redistributed runtime subcaps; explicit fresh authorization and any necessary reference-method permission. Manifest v1.1 and complete independent reference evidence not yet frozen or executed. The selected candidate and estimated caps can still fail G0. Keep historical v1.3 failure and original review gap visible.

---
HANDOFF ChatGPT -> Claude
Task: T-020A2 Spec v1.4 — combined T-020A2a/T-020A2b, read-only G0 redesign after D-194 STOP
Base commit: c3a570f2d72604a599fcb7450088465fb23722da (review reference; re-pin execution BASE)
Read: COLLAB.md, AGENTS.md, TASKS.md, DECISIONS.md D-013/D-021/D-026 and D-178..D-194, Master v1.1, T-020A2-spec-v1.3.md, T-020A2-g0-review-v1.3.md, T-020A2-s1-manifest-v1.0.md, accepted S0c/S0d scripts and evidence, D-194 STOP report and combined scratch probe.
Context: Preserve Path C and Gemini Stage 3, A exact 3.1 * 1.10 and A exit restore. Reject SCALE_075 because of 22 degraded groups/60 new pre-spun rows. Select MONSTER-only RAMP_030 with semantic eligibility, dt-first per-instance elapsed, reset on ineligible state/exit. Proposed additional guarded B exit brake restore to BASE 100 and 150+850 cap need Martin approval. No gates relaxed; D-193 delivery Y preserved. Prior straight-stop-only probe was insufficient.
Deliverable: Review full v1.4, verify exact arithmetic/state/reset/source boundaries and proposed B exit isolation, reconcile stopped-attempt ledger, arrange separately authorized full reference reproduction before freeze (all original keys, 3 seeds x 3 fresh sequential processes), verify exact S0d RAMP_030 parity and moving-key manifest v1.1. Retain all §4.2/4.3/4.4 gates and rejected SCALE_075 failure control. Present decisions to Martin; register only after explicit approval; obtain fresh separate authorization before Gemini resumes. No implementation or execution on this handoff. Independent full production rerun after separately authorized implementation.
SPEC: attached T-020A2-spec-v1.4.md.
