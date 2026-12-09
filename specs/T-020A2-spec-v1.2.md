# T-020A2 Spec v1.2 — Combined player rear grip and MONSTER service braking

2026-12-09 | DRAFT FOR G0 — NOT AUTHORIZED

Design owner: ChatGPT. Task owner/reviewer: Claude-review. Implementer: Gemini Stage 3 (Martin-selected, D-188). Risk HIGH; volume SMALL; one task, two bounded changes, one PR. Routing rationale: exact values and branch contracts are now mechanically testable using accepted Gemini S0c/S0d evidence; Codex remains the default for open-ended physics judgment, which is excluded here. Full COLLAB §4.3 applies.

Design BASE main `0efd75b91abaa78d22f119b6580499ce59f02838`; index.html SHA256 `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`; CACHE `vh-2026-12-02-02`. Reverify exact execution BASE and hashes before release. Parent Master v1.1; retain v1.0/v1.1 and binding A2-C1..C8 / A2v11-C1..C6 except explicit scope changes here (G0 must reconcile). D-178/180/183/187 accepted evidence; D-184 selects V_B1_1.10; D-188 selects combined path, Gemini and exit restore; D-189 design ownership. No inferred execution authority. Full child IDs throughout; bare B2/B3/C2/C3 mean WE-04 gates.

## 1. Gap register and decisions

T-020A2a: BASE rear grip 3.1 outside handbrake; post-release neutral spin-lock reproduced. S0c all ten candidates recover 153 affected rows (111 merged groups), nine repeats. V_B1_1.10 is Martin's choice; V_B0 and V_B1_1.05 rejected for brake collateral. Target complete neutral recovery, protected gas/handbrake/coast/slope parity, partial brake-release improvement only. S0c 57/432 within 0.5 rad, 375/432 above 1 rad for selected profile; BASE 20/432 within 0.5 rad. Do not claim full brake cure. Multipliers 1.00–1.05 untested; no claim of global minimum, no extra sweep authorized.

T-020A2b: BASE full forward service brake 100; S0d driven MONSTER flips 15/36 per seed; front-only flips 27/36, rear-only none. Other five archetypes never flip; their PITCH_UP is rear unloading, not a defect. Choose MONSTER-only SCALE_075 (75 on all four wheels during forward service brake). S0d non-flip stop cost mean +0.2%, max +5.8%; RAMP_030 +3.7%, max +8.1%, introduces temporal state; REAR_ONLY changes balance and has untested lock/spin. Global scaling rejected (SUPER/MUSCLE +11–15%). No fallback implementation under this spec. Target zero flips and bounded pitch, stopping cost and spin collateral. Diagnostic hooks do not establish production success.

## 2. Production contract

Only current-player branch (`STATE.mode === 'CAR' && STATE.currentVehicle === this`) of RealisticRaycastVehicle.update and flag-guarded restore in real toggleEnterExitCar exit branch before currentVehicle=null. G0 pins exact ranges and verifies every ownership-loss path; if another path exists, STOP. No constructor or shared wheelOptions changes. Ownership flag is per vehicle, initially absent/false, never persisted.

Preserve existing branch priority and predicates:

| Existing state | Rear grip | Brake |
|---|---:|---|
| Handbrake (overrides all) | 0.85 | existing rear 65/front 0 |
| gas, forwardSpeed < -1.5 | 3.1 | 90 |
| gas otherwise (including speed cap) | 3.1 | existing |
| no gas, brk, forwardSpeed > 2.0 | 3.41 | MONSTER 75; others 100 |
| no gas, brk, forwardSpeed <= 2.0 | 3.1 | existing reverse/idle branch |
| neither gas nor brk | 3.41 | 6 |

A gate is semantic branch state, NEVER brakeForce == 100, engineForce == 0, speed magnitude, or archetype alone. No additional speed gate. Both rear wheels always match. Set ownership flag only for 3.41; clear when normal 3.1 or handbrake 0.85 is applied. On exit, only if owned flag true restore both rear wheels to 3.1 and clear flag before relinquishing player ownership, before first non-player physics substep. Preserve existing handbrake residue 0.85 and G05 steering residue; do not globally reset grip. No new lifecycle hook or broader cleanup. Test actual ordering, not emulated exit. No stale flag on re-entry or handbrake transition.

## 3. Protected classifications and non-goals

PLAYER_ONLY: A and B above, only current player (including player-controlled police archetype). SHARED: constructor, wheel options, front grip, mass, suspension, engine, timestep, collision and resetTrafficBody unchanged. AI/POLICE: autonomous commands, lifecycle and grip unchanged except removing newly owned boost before exit. MISSION: raw steerInput, DRIFT threshold, score increment, handbrake 0.85 and existing brake commands unchanged; test predicate parity and actual mission transitions. No steering law changes (T-020A1 NO_CHANGE), speed caps, artificial yaw/velocity reset, auto-upright masking, asset/CREDITS/save/sw.js/CACHE/WE-03/cannon-es changes. No other physics boundary. No T-020A3+ authorization.

## 4. Test plan and acceptance (all gates conjunctive)

Freeze manifest at G0: exact accepted S0c/S0d scripts, row keys, seeds, dt, approach, class definitions, corrected oracle, sample windows, noise rule and expected results. Use actual production functions, no diagnostic hook replacing changed code. Existing accepted tests/results read-only. Run BASE and HEAD in three fresh sequential processes, three original seeds, dt 1/60, 1/30, 0.05; preserve complete row coverage and digests, report invalid/missing as INCONCLUSIVE. Reviewer independently obtains both versions. Separate A-only/B-only diagnostic attribution may use test-only controls, never production toggles. Combined HEAD is decisive.

A: all 153 affected neutral rows RECOVERED in every repeat (111 merged groups additionally reported), zero new LOCKED/MARGINAL or neutral speed masks. Preserve accepted RECOVERED predicate; do not revive invalid Y2 0.8s gate. Non-MONSTER rows match accepted V_B1_1.10 numerical digests under identical harness; if instrumentation differs, freeze canonical comparable fields before running. Gas and handbrake Q4, Q2 slope, Q3 coast match BASE; neutral Q4 per-cell yaw/radius change <=5% with accepted noise rule. Brake-release: 20/20 protected groups, zero new pre-spun rows, no new Q5/Q6 flips. Report heading bins <=0.5, (0.5,1], >1 rad, corrected classes and masks; non-MONSTER matches selected profile; combined 432-row counts must be at least 57 <=0.5 and at most 375 >1, plus MONSTER per-key no new LOCKED/MARGINAL relative to selected A-only profile. Do not hide rotated rows with speed masks. Any incompatible accepted classifier must be resolved at G0, not after seeing HEAD.

B: reproduce S0d driven straight-stop at 60/100/140/top, approach within ±0.5 km/h, all original dt/seeds/rows. MONSTER FLIP=0, min up.y >=0.95 throughout valid stop window (new conservative design gate, not established by acceptance note; G0 verify feasibility against SCALE_075 raw traces before freeze). No auto-upright, invalid contact, artificial speed reduction or truncated trace. On matched BASE non-flip cells only, mean stop-distance increase per speed <=10%, individual <=10% (candidate max 5.8%); report time and distance for all cells. Flipped BASE distances are tumble artifacts, not comparators; compare those HEAD rows to accepted upright SCALE_075 traces using frozen noise/time rules. Other archetypes B-only identical to BASE; combined match A profile. No new lock/spin, record wheel contact, wheel speed/slip where supported, yaw and orientation. G0 must freeze measurable wheel-lock predicate using actual available telemetry; if unavailable STOP rather than claim absence.

Interaction: rerun full MONSTER S0c neutral/brake rows with both changes, including driven approaches, brake-on-release and opposite steering, all dt/seeds. Require A gate remains active at 75, no new pre-spun or LOCKED/MARGINAL rows, no new flips, heading bins above. Reverse braking 90 and reverse propulsion branch command parity, gas+brk priority, speed-cap gas, threshold crossings at -1.5 and 2.0, neutral-to-gas/brake and brake-to-reverse; no new discontinuity beyond existing branch semantics. Handbrake override with gas/brk and steering, release back to correct profile. Verify raw DRIFT scoring and on-foot input parity.

Lifecycle browser test: invoke real toggleEnterExitCar through actual valid entry/exit conditions; instrument read-only snapshots immediately before exit, after ownership clear and before first non-player physics substep. Exit boosted neutral and service brake -> 3.1 both wheels/flag clear; exit handbrake+steer -> 0.85 residue/flag clear, existing steering residue unchanged. Exit normal -> no new write. Re-enter same and different car, repeated transitions, autonomous AI/police and player-controlled police cases. Verify no boost outside current player; no mutation of protected state. Component emulation cannot substitute. If browser cannot execute, BLOCKED.

Noise: reuse accepted v1.0/v1.1 rules and corrected oracle; G0 must quote exact numeric noise floor, denominator/near-zero rule and one-frame quantization before release. No percentage on near-zero denominator; use frozen absolute tolerance. Time comparisons allow at most one actual control frame for quantization, not one arbitrary extra physics window; record dt and event alignment. No retroactive tolerance widening. Invalid or unmatched rows cannot pass.

Performance: at least five matched BASE/HEAD physics-step pairs per PHONE_LOW, DESKTOP_HIGH, PHONE_MED, TABLET_MED; same scene/seed/workload, median ratio <=1.10 per configuration. Actual renderer.info.render.calls equal in matched fixed-camera scenes; report absolute counts, geometry/texture/triangle counts. No headless FPS claim. Run all AGENTS mandatory checks, frozen WE-03 integrity, traffic/police/mission/collision/save/PWA regressions. Claude independently reruns all and wires new tests into CI in own authorized docs/release PR; verify actual CI execution. Negative controls: wrong branch at 75, wrong archetype, reverse brake changed, handbrake override lost, stale owned grip after exit, fake lifecycle, flip/mask suppression, missing row, unmatched perf. Each must fail its intended assertion.

## 5. Envelope and delivery

Proposed new combined cap: index.html <=150 added/modified runtime lines (A including restore <=80, B <=40, shared interaction <=30); tests <=450 authored lines total: `tools/test/t020a2ab_profiles.mjs` <=270, `tools/test/t020a2ab_check.mjs` <=100, `tools/test/t020a2ab_lifecycle.py` <=80. These are design caps, not feasibility claims; G0 must verify actual browser and matrix reuse fits, otherwise request revised cap before authorization. Count copied/inline/generated executable source and attempts cumulatively under existing rules; no reserve. STOP at 90% of any cap (135 runtime, 405 tests, per-file 243/90/72; per-boundary 72/36/27). Written review required to continue within cap. No reuse of historical unused allowance; Martin separately approves new 600-line combined envelope and updated cumulative ledger. No edits to merged tests, docs, specs, CI, sw.js or binary assets. One branch `gemini/T-020A2ab`, one code PR, shared lock free. Exact allowed result paths and generated evidence ledger frozen by G0. No hidden executable artifacts.

## 6. Approval and STOP

G0 APPROVE only when exact source ranges, hashes, binding conditions, test manifest, numeric noise/lock predicates, SCALE_075 up.y feasibility, line budget and real lifecycle/performance harness are verified. Otherwise CONDITIONS or CHANGES REQUESTED; resolve before release. Martin explicitly approves reviewed spec and new envelope; separate explicit 授權 required. Both device BASE records accepted BEFORE S1 execution: S26 Ultra PHONE_MED, Tab S11 TABLET_MED, ?fps=1, CACHE above, verified deployed runtime, frozen scenario/preset/cap/window and actual available FPS metrics. No headless substitute. S2 Martin tests both devices with candidate runtime identity verified, matched scenarios, neutral release, MONSTER brake and ordinary driving/DRIFT feel; target average >=30 FPS or separately approved BASE-relative rule frozen before S1. Candidate testing must not require public release first. Claude-review verifies device test delivery method before authorization.

STOP for any gate failure, missing evidence, source/ownership ambiguity, cap checkpoint, unexpected shared impact, failed branch protection, unavailable browser/perf/device method, or scope expansion. No tuning to RAMP_030 or other value, no changing thresholds, no second PR. Report FAIL/INCONCLUSIVE/BLOCKED; Martin may accept existing behaviour or request new design. NO_CHANGE does not mean defect repaired. COLLAB two-review-round limit and Stage 3 downgrade rules apply. Claude rechecks D-013 protection (required PR, enforce_admins, no force push/delete, empty rulesets) and records actual evidence. D-139 Claude-impl cross-model rule not applicable. Merge/release only after independent PASS, required CI and Martin explicit acceptance/merge; CACHE bump only Claude-review. No automatic successor release.

## 7. Disclosures

Design uses supplied acceptance notes and digest, current repo records and inspected player brake branch. No new simulation, device measurement, hash recomputation or repo edit performed. Raw S0d up.y and wheel-lock feasibility not independently established here; G0 blockers. New gates/caps are ChatGPT proposals, not Martin-approved values. Historical v1.1 separate-unit plan superseded only for this proposed combined task after approval.

---
HANDOFF ChatGPT -> Claude
Task: T-020A2 Spec v1.2 — combined T-020A2a/T-020A2b, read-only G0
Base commit: 0efd75b91abaa78d22f119b6580499ce59f02838
Read: COLLAB.md, AGENTS.md, TASKS.md, DECISIONS.md D-178..D-189, Master v1.1, T-020A2 v1.0/v1.1 and binding reviews, S0c/S0d acceptance and raw evidence, combined digest, index.html.
Context: Martin chose Path C, Gemini, V_B1_1.10 and protected exit restore. ChatGPT selects MONSTER-only SCALE_075 and semantic branch gate. One task/PR.
Deliverable: G0 verdict; resolve all §6 blockers, verify exact source/hash and cap ledger, freeze manifest and device method, present reviewed spec to Martin. Independent re-run after separately authorized implementation. No execution or implementation authorized by this handoff.
SPEC: attached complete specs/T-020A2-spec-v1.2.md.
