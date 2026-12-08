# T-020A2 Spec v1.0 — Suspension, Traction, Braking & Vehicle Stability

- Project: VICE HORIZON VI
- Date: 2026-12-08 (Asia/Taipei)
- Design BASE: `f24acd2f1a5f67d74462fba928127523e7bc78a3`
- Parent: `specs/T-020-spec-v1.1.md`, D-171/D-172, binding G1/G2
- Predecessor: T-020A1-S0 ACCEPTED, D-175, PR #260; steering law NO_CHANGE
- Protocol: COLLAB v3.8
- Design owner: ChatGPT
- Proposed task owner / independent reviewer: Claude-review
- Implementer: Claude (Claude-impl / Claude Code), selected by Martin for this task; individual stage releases still required
- Cross-model reviewer: PENDING MARTIN SELECTION (Gemini Stage 3 recommended; Codex alternative)
- Device acceptance: Martin
- Risk: HIGH for production physics and counterfactual diagnostics; SMALL per independently authorized change boundary
- Priority: P1 (proposed)
- Status: DESIGN DRAFT / G0 PENDING / NOT REGISTERED / NOT AUTHORIZED
- Evidence: source-inspected and inherited accepted observations; no new execution or measurements by ChatGPT

## 1. Authority, objective and scope

T-020A2 assesses suspension, tyre/axle traction, braking and vehicle stability in the existing virtual-game vehicle system. It prioritizes the demonstrated high-speed post-release yaw anomaly from T-020A1. It does not presume that tuning is needed or that any particular physical parameter is the cause. Use the approved GTA × Forza Horizon hybrid direction: accessible controls, predictable recovery, vehicle character and mobile usability.

Follow Master §5.6 (gap-based work), §6 (shared-class isolation), §7 (sequential tasks), §8–10 (baseline and evidence), §11–13 (caps and authorization). Use full T-020 child identifiers throughout. Bare B2, C2 or C3 means only the corresponding WE-04 gate. D-171/D-172 do not authorize a child; D-175 is not authority to execute this task. No successor is released automatically.

T-020A2 does not require C1d, B2/B3, C2/C3, new asset admission or production migration. Preserve all inherited asset and ownership restrictions, D-121 limitations, D-140/D-150 negative closures and D-163/D-167/D-170 dispositions. C1d stays paused; migration_ready_object_ids remains empty; live ownership remains LEGACY.

The selected implementer is Claude-impl, for bounded diagnosis of interacting existing vehicle and physics contracts, using the accepted T-020A1 tools where appropriate. This is an explicit per-task alternative to the Master default Codex. Claude-review must be a fresh independent conversation; the cross-model reviewer must be selected by Martin before release. No prior Claude-impl or Gemini authorization transfers from T-020A1. One active code PR, one implementer per registered unit.

## 2. Accepted predecessor evidence and limitations

Sources at Design BASE:

- `specs/T-020A1-s0-acceptance-v1.0.md` (D-175).
- `specs/T-020A1-g0-review-v1.0.md` and `specs/T-020A1-s0-method-addendum-v1.0.md`.
- `tools/test/t020a1_steer_baseline.mjs`.
- `tools/test/t020a1_lc_check.mjs`.
- `tools/test/t020a1_s0_results/steer_baseline.json` and `lc_check.json`.
- PR #260, original review HEAD `10715a997e71b26412b548fdf22f3c6b85d3196e`.

Accepted T-020A1 result: NO_CHANGE for the steering law; lifecycle finding G05 accepted as existing behaviour; no production runtime change. The accepted review records 25 of 882 rows with zero steering command but sustained yaw rate 0.41–0.80 rad/s at 0.8 s after input release at top-speed conditions (245–295 km/h). Martin's supplied handoff additionally confirms all four wheels grounded in these observations. The 25/882 fraction describes the test matrix only, not real gameplay incidence.

Affected rows: MONSTER all 18 non-neutral top-speed rows (245 km/h); SUPER default partial joystick/reversal cases, MUSCLE partial joystick cases, Porsche 911 partial joystick cases. Representative MONSTER digital-left repeat: yaw rate 0.541 rad/s and reported yaw displacement 0.824 rad. SUPER partial joystick repeats: 0.536–0.543 rad/s. Do not interpret the reported total yaw displacement as release-only displacement without checking its time origin.

Martin's supplied Gemini follow-up: after extending release to 2.2 s, MONSTER remains near 0.57 rad/s with lateral speed approximately -10.7 km/h, without decay. Halving SUPER steering angle made sustained yaw more likely; larger steering inputs sometimes self-recovered. Other vehicle/input combinations recovered normally. These are inherited empirical observations, not new measurements made for this draft. The extension raw evidence and exact conditions must be bound to the S0 ledger; if unavailable, reproduce before relying on it for quantitative decisions.

Hypothesis, NOT proven cause: chassis/tyre/axle balance and self-sustained yaw rather than the steering command. Equal front/rear frictionSlip does not prove equal effective tyre forces, loads or grip. The steering-angle counterfactual is not authority to reopen T-020A1 or a recommended production change.

G05: steerSmooth and wheel angle can persist after exit and teleportTo. Preserve this accepted existing behaviour and record it separately. Do not mix stale-input cases with the zero-command yaw anomaly. No G05 fix under this task; a separately reviewed source allowance and Martin decision would be required.

The predecessor script uses controlled component dynamics, real Cannon and the real player branch, with visuals stubbed, existing model-derived wheel/collider layouts, and initial speed imposed once for response tests. Its committed rows include three seed runs, three control dt values, six configurations, seven input cases and seven speed levels (882 rows). Its actual trace sampling and metrics differ from the proposed extended measurements. In particular, the predecessor reversal t10/t50/t90 labels were corrected in the acceptance note; do not reuse them as true 10/50/90% swing metrics. The historical data are not device FPS evidence. S0 must inspect and hash the raw files, not rely only on this summary.

## 3. Source facts and protected boundaries

Source locators at Design BASE, subject to exact verification in the method addendum:

| Location | Existing behaviour |
|---|---|
| index.html ~1996–2022 | Shared contact materials/default friction/restitution |
| ~7782–7812 | CAR_STANCE, CAR_MODELS and model parameters |
| ~7824–7915 | RealisticRaycastVehicle constructor, chassis, wheelOptions, axle geometry |
| ~8405–8468 | Ordinary AI route update |
| ~8500–8589 | Shared update, exact isPlayer predicate, forward speed and steering law |
| ~8591–8641 | Player engine/brake logic, rear frictionSlip and DRIFT scoring |
| ~8664–8716 | Existing auto-upright, autonomous police, AI and parked branches |
| ~8718–8740 | Visual body/wheel synchronization and visual pitch/roll |
| ~8744–8774 | Parked/player-accessible, AI and police creation paths |
| ~9110–9160, ~9379 | Vehicle ownership transitions and teleport (exact sites to verify) |
| ~12430, ~12659, ~12709–12714 | Fixed physics step, frame dt clamp, physics-before-vehicle-update order |

Shared constructor baseline: mass 1200 kg; linearDamping 0.05; angularDamping 0.38; wheel radius 0.36 m (MONSTER 0.54 m); suspensionRestLength 0.36 m (MONSTER 0.50 m); suspensionStiffness 40; dampingRelaxation 2.5; dampingCompression 4.5; frictionSlip 3.1; maxSuspensionForce 100000; rollInfluence 0.22; maxSuspensionTravel 0.34 m. Wheel 0/1 = front, 2/3 = rear, with constructor and custom-model geometry variation. Confirm actual runtime values after model load rather than inferring from display name. Do not label these unitless engine-specific coefficients as measured real-world tyre properties.

Player branch uses the exact predicate `STATE.mode === 'CAR' && STATE.currentVehicle === this`. Handbrake writes rear frictionSlip 0.85 and rear brake 65 (front brake 0). Normal player update explicitly restores rear frictionSlip to 3.1. Hence constructor-only rear grip changes may be overwritten. Normal player braking command is 100 above forwardSpeed 2 m/s, otherwise the reverse logic may engage; neutral brake command is 6. These are source values, not proposals to change them. The DRIFT predicate uses raw steerInput, speed and handbrake, and adds dt × 360. Preserve these semantics.

Do not confuse visual bodyPivot pitch/roll with chassis physical weight transfer. Inspect actual body orientation, wheel contact, axle loads and forces. Maintain existing timestep 1/60 s, maximum three substeps, variable control dt and physics-before-update ordering. Do not edit the WE-03 frozen blocks or the FPS instrumentation.

## 4. Non-goals and hard limits

- No vehicle model, texture, asset path, model replacement, new asset use, license clearance or CREDITS.txt changes.
- No cannon-es replacement or library edits; no new dependency, physics engine or renderer.
- No changes to T-020A1 steering formula, deadzone, smoothing rates, raw input arbitration, steering state lifecycle or DOM controls.
- No traffic or police AI design changes, mission design/scoring changes, economy or progression changes.
- No road/world geometry, migration, collision-coverage reduction, population or quality-budget changes.
- No changes to vh_save schema or keys, PWA semantics, sw.js, CACHE or deployment by implementers.
- No direct orientation/velocity resets, artificial clamping of yaw or lateral velocity, permanent braking, speed-limit reduction, stronger hidden steering assist or suppression of measurement to manufacture a PASS. Preserve existing auto-upright semantics; no new interventions.
- Do not expand asset usage or imply unresolved models are admitted assets. Existing configurations used for physics verification only.
- No concurrent tuning of multiple independent physical boundaries in one production unit. No inherited waiver, reserve, cap exception, scratch authority or measurement permission.

## 5. Gap register (Master §5.6)

| ID | Existing behaviour | Demonstrated/candidate gap | Proposed approach (conditional) | Measurable target | Protected baseline |
|---|---|---|---|---|---|
| T-020A2-G01 | Same nominal front/rear frictionSlip; normal rear restoration each player update | DEMONSTRATED symptom: top-speed yaw continues after command zero; axle-grip cause UNVERIFIED | Inspect front/rear contact and traction response; bounded player-only axle-traction change only if isolated evidence supports it | Release yaw decay, lateral-speed recovery and no newly affected rows; §9 | T-020A1 steering law, DRIFT handbrake/scoring, AI/police and speed envelope |
| T-020A2-G02 | Shared suspension stiffness, rest length, damping and roll influence; MONSTER geometry differs | UNVERIFIED: settling, bounce, excessive roll or loss of contact | Measure isolated suspension response; tune only justified suspension boundary | Settling, contact/roll and peak oscillation metrics; §9 | Ground clearance, wheel layout, collision, normal turns and braking |
| T-020A2-G03 | Existing service brake, neutral brake and reverse transition | UNVERIFIED: inconsistent stopping or brake stability | Straight braking and controlled turning/braking measurements; isolated player braking correction if justified | Stop distance/time and yaw stability; §9 | Engine/gearing/reverse semantics, DRIFT, brake lights and missions |
| T-020A2-G04 | Shared chassis mass/inertia/damping, geometry and axle locations | UNVERIFIED: mass distribution/inertia/axle geometry contribution to G01 | Inspect physical mass properties and geometry; consider separately scoped chassis boundary only if preceding evidence is insufficient | Same yaw/recovery and protected motion metrics; §9 | Collision geometry, model alignment, AI/police, mission behaviour and speed |

G01 is a symptom finding, not established root cause. NO_CHANGE is allowed if no actionable improvement is demonstrated, but cannot erase or mislabel the inherited anomaly. A persistent confirmed anomaly without a supported fix must remain OPEN/BLOCKED or require Martin's explicit accepted-existing-behaviour disposition. Missing evidence = INCONCLUSIVE, not NO_CHANGE by default.

## 6. Shared-class and consumer isolation (Master §6)

| Category | Parameters / consumers | Scope rule |
|---|---|---|
| PLAYER_ONLY | Effective current-player axle grip, player normal/handbrake branch, player brake commands, any separately approved per-role physics profile | Only the individually selected gap's parameter family may change; no global defaults |
| PLAYER_ONLY (protected) | steerInput, steerSmooth, speedFactor, steerVal, front wheel steering writes, throttle, power multiplier, nitro, gearing, vmax, auto-upright | No tuning in T-020A2 except explicitly approved isolated brake boundary; steering law remains unchanged |
| SHARED | chassis mass, inertia, shape/offset, linear/angular damping, wheelOptions, wheel radius/axle positions, suspension stiffness/rest/travel/force, compression/relaxation damping, rollInfluence, frictionSlip constructor defaults, sliding options, contact materials | Read-only unless individually scoped, independently verified and Martin explicitly approves shared impact |
| SHARED | applyCustomModel wheel/collider layout, add/remove vehicle from world, parked/reset/teleport/entry/exit lifecycle, world step, visual synchronization | Protected; lifecycle changes require separately reviewed scope; no model/geometry changes in this draft |
| AI_SPECIFIC | updateRouteAI, traffic steering/engine/brake commands, activation/recycling/recovery, population limits | Read-only, direct command parity and isolated dynamic regression required |
| POLICE_SPECIFIC | Autonomous chase/standby branch, steering/engine/brake, wanted state, autonomous lifecycle | Read-only, direct command parity and isolated dynamic regression required |
| MISSION_DEPENDENT | DRIFT raw steerInput, speed/handbrake predicates, dt×360 increment, mission state; STUNT, delivery and other handling-sensitive mission consumers | No design or scoring changes; deterministic predicate parity and end-to-end behaviour tests |
| INPUT_SHARED | INPUT, key/touch handlers, foot controls, release handlers | Read-only; preserve T-020A1 controls and documented G05 |

A player-driven POLICE archetype uses the player profile; an autonomous police vehicle never does. A player-only tuning parameter must not leak when entering, exiting, switching, or converting a former AI vehicle to player control. S0 must inventory all writers, readers, ownership transitions and before-first-step timing. If the proposed player-only profile cannot be applied/restored without altering protected lifecycle behaviour, STOP for separate review; do not merely put values in a shared constructor or restore them too late. Direct parameter/command equality for non-player roles is distinct from indirect gameplay interactions with a better-handling player vehicle.

## 7. Stages and split policy

### T-020A2-S0 — baseline and root-cause discrimination

Read-only production scope; runtime edit allowance 0. Claude-review must first provide a method addendum (exact BASE, permitted commands/files, read-only harness/isolated diagnostic authority, exact rows, independent oracle, line counter and caps). Martin must separately approve S0 and select the cross-model reviewer. No new tooling or experiment execution under this draft alone.

Reuse the accepted T-020A1 raw data, tests, model-layout evidence and `traffic_harness.mjs`; do not overwrite them. Verify file hashes, exact runtime identity, configurations and predecessor reproduction. Extend only where evidence is missing. Baseline observations use unchanged real production physics. Any one-factor counterfactual parameter experiment is a separately labelled, explicitly approved scratch/test-only diagnostic in S0, never a BASE result or production change. If read-only method cannot support it, request approval separately instead of silently modifying runtime. No coupled parameter optimization or arbitrary exhaustive sweep.

Deliver: immutable input ledger, source/consumer classification, row validity and parity report, raw traces and per-run metrics, reproducibility/noise report, root-cause hypotheses with supporting/refuting evidence, candidate thresholds, exact proposed scope or NO_CHANGE recommendation. Independent reviewer must be able to reproduce.

At S0 conclusion, recommend one of:

- NO_CHANGE: no actionable demonstrated gap; explicitly dispose of inherited G01 finding with Martin.
- READY_FOR_SCOPE_REVIEW: reproducible gap and a bounded candidate boundary; draft an implementation-ready revision/addendum.
- INCONCLUSIVE/BLOCKED: missing evidence, noise, unsupported instrumentation or unresolved coupled mechanism; no implementation.

### T-020A2-S1 — conditional production change(s)

No automatic release after S0. Both accepted Martin device baselines are hard prerequisites. Each selected physical boundary gets a frozen child spec/addendum, exact parameters, source ranges, caps, independent tests and separate G0/registration/release. Martin chooses whether to proceed and approves any shared change explicitly.

Proposed split labels (not registered IDs):

- T-020A2a: player axle-traction and post-release yaw recovery (first only if S0 supports it).
- T-020A2b: suspension response and body stability.
- T-020A2c: service braking and deceleration response.
- T-020A2d: chassis mass/inertia or axle/weight-distribution boundary, only if evidence requires separate work.

T-020A2a–T-020A2d labels and ordering are proposals; Claude-review checks naming and whether further subdivision is required. No obligation to implement all four. If G01 requires coupled changes, isolate one causal boundary first; otherwise propose a reviewed dependency and separate sequential tasks, not an omnibus physics rewrite. A chassis or axle-geometry change is not authorized by this umbrella. Only one active code PR. Each unit passes its own S2 before another unit starts.

### T-020A2-S2 — independent verification and acceptance

Claude-review independently retrieves exact BASE/HEAD and runs frozen behaviour, isolation, performance, browser and regression tests. Selected cross-model reviewer independently reviews the same immutable HEAD. Martin performs comparative driving-feel checks on both devices. Require both reviewer approvals, required CI green and Martin's merge authorization, followed by authorized release/acceptance. No automatic successor release. NO_CHANGE without S1 has no production release; do not claim S2 PASS for unrun work.

## 8. S0 and S2 test design

All tests below concern virtual-game simulation only. Final row list and metric definitions must be frozen before execution; no post-hoc removal of failed cases.

### 8.1 Configuration and control schedules

Inventory six predecessor player configurations: SUPER_ferrari_default, MUSCLE, MONSTER, POLICE_fordcop_player, SUPER_porsche911, SUPER_lexuslc500. Verify actual model-derived wheel/collider layouts from the existing browser evidence and constructor/config values, including differences after assets load. Preserve baseline usage and no asset download/import.

- Control dt: exactly 1/60, 1/30, 0.05 s. Preserve real frame ordering and fixed physics substep 1/60 s, max 3.
- Speed bands: 0/20/40/60/100/140 km/h, floor vicinity 162 km/h if feasible, plus highest verified achievable speed per configuration. Include original 245–295 km/h rows; distinguish commanded initial speed, achieved speed, speed at release, actual speed during recovery and theoretical vmax. Test actual achievable maximum with approved upgrade/nitro configurations if different from predecessor; do not claim forced speed is achievable.
- At least one true negative forward-speed (reverse) case per distinct physics family and dt (proposed -20 km/h, verify achievable), plus mirrored left/right and steering reversal. Reverse travel and steering-direction reversal are distinct tests.
- Input cases: predecessor neutral, digital left/right, full joystick release, joystick-active deadzone, partial joystick release and reversal. Include symmetric partial release for targeted cases; joystick is normally hidden in CAR mode, so label synthetic/transition coverage separately.
- Preserve the original 882 row keys for comparable regression. Replay the 25 affected rows and matched normally recovering rows with extended telemetry, all three dt schedules represented, and preserve validity/invalidity of every case. Run targeted intermediate/near-top and reverse cases in addition. S0 G0 method must estimate total workload and split if infeasible; no silent sampling substitution.
- At least three valid repetitions per behaviour row, including at least three fresh processes for targeted high-speed/normal controls to measure cross-process variability; same seed/config pairing and execution environment. Add repeats if noise prevents adjudication, within separately approved frozen method and caps.
- Verify flat virtual test surface, clear travel extent, initialization, ground contacts, no unintended interactions, no out-of-bounds and matching layout. Record collision, auto-upright, airborne and solver-substep events. Never hide such events; invalidate only under predeclared predicates and report counts.

### 8.2 Extended post-release yaw tests (Y)

Reproduce original input schedule and one-time initial velocity; preserve real vehicle update and physics order. No repeated forced speed or heading during dynamic measurement. Freeze release event time tR (input release) and tZ (first sampled point with both actual front-wheel steering commands within proposed 1e-6 rad of zero, maintained thereafter). Check actual wheelInfo steering rather than relying on the last setter call alone. Record both time origins; historical 0.8/2.2 s comparisons are relative to input release, with zero command confirmed at observation. Do not quietly shift endpoints to tZ.

Extend recovery through at least tR+2.2 s, using integer frame indices and first sample at/after target time, reporting quantization offset. Include a 0.20 s terminal hold window ending at tR+2.2 s for candidate settling; exact sample rule frozen per dt. If an endpoint has no valid zero-steer grounded window, classify separately, not PASS.

Record per frame/control step where supported: raw input, both front commands, signed forward and lateral body-local velocity, total speed, world-y yaw rate, chassis orientation, unwrapped heading displacement from release, angular velocity, wheel contact flags, suspension lengths/compression, per-wheel suspension force/load and tyre impulse/slip fields actually exposed by the pinned cannon-es version. Do not invent force units or fields. If unavailable, report unavailable and justify a measurable proxy or separately approved instrumentation. Capture actual physics substep count and simulated elapsed time independently of wall clock. Use observed yaw/velocity response, not visual rotation.

Metrics: endpoint absolute yaw rate at 0.8 and 2.2 s, terminal-window peak and RMS yaw, lateral speed magnitude, release-only accumulated absolute yaw, settling time (first sustained entry to frozen band), unwrapped signed heading change, contact fraction and roll/pitch. Record speed trajectory and matched release speed to reject false improvements due to excess deceleration. Capture normally recovering controls and steady neutral inputs to distinguish genuine release anomaly from intended turns.

### 8.3 Causal diagnosis and isolation

Verify symptom on real unchanged code first. Inspect effective front/rear parameters and per-wheel state, including rear overwrite and handbrake transition. Contrast affected and unaffected configurations at matched conditions. If expressly authorized, conduct isolated one-factor diagnostic counterfactuals within the frozen method, restore original state and use fresh objects/processes; separately label all results. Investigate traction boundary first; suspension and chassis hypotheses next only as justified. No production tuning values chosen in v1.0. A correlation or successful parameter tweak alone does not prove root cause; report alternative explanations and negative controls.

### 8.4 Straight, slalom and braking (ST/SL/BR)

Straight: neutral trajectory, low-speed turns, sustained turns, return to neutral; preserve input semantics and existing speed envelope. Slalom: fixed virtual input timeline, compare command parity, yaw response/phase delay, lateral path, roll, contact and recovery under equivalent initial conditions. Braking: fixed actual starting speeds (including a verified high-speed case), service-brake onset, stop distance/time, yaw and contact. Freeze a forward-stop criterion that accounts for reverse engagement below 2 m/s; measure first sustained stop/threshold crossing before reverse movement, and report signed velocity and commands. No indefinite brake-hold counting reverse distance. Include handbrake and ordinary brake cases separately. Use existing tests when adequate; add only missing evidence.

### 8.5 Suspension and lifecycle

Use an approved existing virtual surface/fixture with reproducible settling or bounded perturbation; record initial state, roll/pitch, suspension excursion, contact, oscillation and settle time. No production terrain edits. Identify physical vs visual effects. Verify active-player/parked/AI/autonomous police role transitions, player-driven police, former traffic vehicle and re-entry/reset/teleport. Preserve documented G05 instead of silently fixing it. Check direct parameter and command parity on isolated AI/police, all protected inputs, nitro/gears, DRIFT predicates and mission scoring, then appropriate full-game interactions. If a test cannot observe an invariant, STOP for method correction.

## 9. Candidate quantitative gates (not frozen implementation thresholds)

All values below are proposed for G0 and S0 review. Before S1 release, freeze exact metrics, applicable rows, noise rules, thresholds, expected results, release/settling windows and validity criteria on independently observed BASE. A threshold can be revised before execution via documented review and Martin approval; never after viewing HEAD to make it pass.

| Metric | Proposed target |
|---|---|
| Affected zero-command grounded rows, abs yaw rate at tR+0.8 s | ≤0.15 rad/s |
| Same at tR+2.2 s | ≤0.05 rad/s, including peak over terminal 0.20 s hold window |
| Terminal body-local lateral speed | ≤2 km/h absolute over same terminal window |
| Affected-row primary yaw metric | ≥50% reduction versus BASE AND absolute threshold AND improvement above noise |
| Normal predecessor rows | No new sustained-yaw event under frozen predicate; no invalidity masking |
| Release settling | Achieve sustained recovery band by 2.2 s in targeted cases; improvement ≥one control frame and >3× noise |
| Protected normal turns/slalom | Non-target peak/RMS yaw, lateral path and response-time degradation ≤5% using frozen metric-specific direction and absolute floor |
| Protected braking | Stopping distance/time degradation ≤5%; no new instability/reverse-transition defect |
| Suspension | No new bottom-out, loss-of-contact, rollover or auto-upright events in matched valid scenarios; if selected gap, ≥15% reduction of deficient settling/oscillation metric plus noise rule |
| Brake boundary if selected | ≥15% improvement of specifically demonstrated deficient stopping/stability metric, without other protected regression |
| Protected speed/energy | No speed limiter/engine-force change; proposed ≤5% additional loss of forward/total speed over matched recovery window, with frozen denominator/absolute floor and separate speed envelope check |
| T-020A1 steering law | Exact command parity for matched raw inputs, prior smoothing state, dt and actual forward speed; do not expect equal steering under unequal physical speeds |
| Role/mission invariants | Zero unauthorized shared or non-player parameter/command changes; identical DRIFT predicate/increment given matched state; no mission regression |
| Physics performance | Median HEAD/BASE ≤1.10 for each required configuration, ≥5 matched pairs |
| Draw calls | No increase in equivalent fixed scenes |
| Device performance | Average ≥30 FPS target, subject to pre-approved baseline-relative rule if BASE cannot meet target |

Noise protocol: for each metric/cell, calculate within-process and across-fresh-process BASE max–min spread, including the independent review host. Freeze N as the larger observed spread and applicable measurement-resolution floor in that metric's units. For a claimed improvement, require improvement strictly greater than 3N, in addition to the relative/absolute target. Use matched per-run values, a frozen aggregation rule (proposed median), and retain all raw values. If HEAD variability exceeds the frozen validity allowance, mark INCONCLUSIVE and review the method; do not expand tolerance after seeing HEAD. For timing improvements also require Δt ≥ one control frame (16.67 ms, 33.33 ms, 50 ms respectively); calculate in exact frame counts, not rounded decimal comparisons. For non-regression use a frozen 5% limit and absolute floor for near-zero metrics; a noisy borderline result is INCONCLUSIVE, not permission to exceed the limit. Hard identity, finite-state and scope checks have no noise waiver.

Cannon-es wall-clock-dependent substep termination previously caused cross-process discrepancies (D-175; pinned library around lines 12520–12529). Log physicsWorld.stepnumber deltas, simulated time, actual substeps and wall time. Freeze how mismatched substep traces are classified; do not patch the library, normalize away real dynamics, or claim wall time is simulated time. A valid matched dynamics test must establish comparable effective step schedules. If this is infeasible using existing production-order harness, STOP and obtain reviewed method; preserve separate production-path observations. Performance tests use real wall time, isolated from instrumented behaviour timing.

## 10. Mandatory device baseline and acceptance

Martin captures S26 Ultra PHONE_MED and Tab S11 TABLET_MED using `?fps=1` before ANY S1 release. Historical T-020A1 NO_CHANGE does not satisfy this requirement. Existing accepted device records may be reused only if independently verified against exact runtime/cache and identical frozen conditions, and Martin/Claude-review explicitly accept their applicability. Otherwise capture fresh records.

Game: https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1

Expected released CACHE from predecessor: `vh-2026-12-02-02`; verify actual deployment runtime/hash ledger and CACHE rather than assume. A docs/test commit need not imply a different runtime. Freeze device/browser, preset, FPS cap (proposed 30), refresh rate, orientation, resolution scale, post-FX, vehicle/upgrade, camera, virtual route, time/weather, scenario and traffic conditions. Proposed warm-up 30 s then a distinct complete ≥60 s measurement segment, three valid runs per device/scenario. Record segment ID, average FPS, lowest1sFps, longest frame/stalls if exposed, and screenshots. No quality/resScale/viewport/cap changes during segment; INTERRUPTED/INCOMPLETE/ACTIVE invalid. Claude-review verifies supported collection procedure and accepted device records. Do not change automatic quality logic for measurements. Headless FPS is never device FPS evidence.

Device subjective acceptance after any S1: compare matched existing virtual-game scenarios, normal turning, return to neutral, stability, braking and mobile controls, using approved routes. Record both device verdicts separately and anomalies. No real-world driving test. Objective PASS is mandatory and cannot be substituted by subjective preference. Device FPS evidence and handling evidence are different. If no S1, no production release or false device acceptance claim.

## 11. Independent performance, regression and controls

Claude-review independently executes at least five matched real Cannon step-time pairs per required preset, at minimum PHONE_LOW and DESKTOP_HIGH, plus PHONE_MED and TABLET_MED for this task (subject to G0 verification). Same scene, seed, workload, warm-up and measurement interval; log per-pair values, median, actual renderer.info.render.calls and applicable resource counts using matched camera/render state. No headless/device equivalence claim, no changed workload or hidden quality reduction. Freeze exact procedures before release.

Run current AGENTS mandatory tests and relevant accepted frozen tests; exact command inventory and arguments in method addendum:

- `python3 tools/test/syntax_check.py`
- `python3 tools/test/i18n_check.py` and `node tools/test/i18n_check.mjs`
- `node tools/test/hud_check.mjs`
- `node tools/test/camera_check.mjs <exact execution BASE SHA>`
- `node tools/test/traffic_check.mjs`, `node tools/test/collision_check.mjs`
- `node tools/test/suburb_check.mjs`, `node tools/test/urban_check.mjs`
- `node tools/test/we03_frozen_sections_check.mjs`
- Existing T-020A1 baseline and lifecycle scripts with reviewed actual arguments and layout inputs; preserve historical JSONs. Compare matched values and corrected timing semantics, not blanket equality of dynamic trajectories.
- Appropriate full-game browser, mission/DRIFT, save, offline PWA and current required CI checks. D-175 noted runtest.py NOT_RUN; no waiver inherited; verify applicability and report inability honestly.

Proposed negative controls (test-only isolated fixtures, no production faults): wrong player predicate leaks profile to parked/AI/police; stale or incorrect rear restoration; dt ignored; wrong yaw time origin/wrapped angle; sign/speed-unit error; zero steering falsely classified during nonzero command; truncated 0.8 s trace passed as 2.2 s; dropped adverse row; mismatched substeps or noise incorrectly marked PASS; artificial yaw/velocity reset; speed reduction masquerading as recovery; altered DRIFT predicate or shared constructor default; unapproved source/asset change. Include positive controls for valid normal recovery and known anomaly. Reviewer owns independent expected verdicts and must freeze before execution.

## 12. Explicit line caps and permitted files (proposed; no reserve)

No cap is active under this draft. G0 reviews feasibility and may require narrower/split tasks before authorization. Caps are cumulative across attempts of the same authorized unit; no hidden reserve, no automatic borrowing, no transfer between categories. Proposed complete task envelope:

| Unit | Runtime cap | Authored test/diagnostic cap | Combined cap |
|---|---:|---:|---:|
| T-020A2-S0 | 0 | 500 | 500 |
| Each selected isolated T-020A2-S1 unit | 120 | 350 | 470 |
| Each corresponding T-020A2-S2 | 0 | 0 new authored lines | 0 |
| Reserve | 0 | 0 | 0 |

Up to four candidate S1 units would imply an absolute planning ceiling of 2380 lines across S0 and all four units (480 runtime + 1900 test/diagnostic), not pre-approval to implement any of them. A further split requires revised caps and explicit decision. No S2 code changes; discovered defects go through authorized correction or separate task under appropriate caps.

S0 proposed file allocation: new `tools/test/t020a2_dynamics_baseline.mjs` ≤350 lines; new `tools/test/t020a2_baseline_check.mjs` ≤150 lines. Existing accepted scripts/harness read-only. If method requires browser or other tools not covered, revise file allowlist and caps before release, not during execution. Diagnostic experiment code counts in the same 500 lines. Raw results under a new `tools/test/t020a2_s0_results/` or reviewer-approved evidence location, never overwrite predecessor evidence.

S1 proposed file allocation per selected unit: `index.html` only for production, ≤120 added/modified lines with exact approved ranges; new scoped Node tests ≤250 lines and browser/other test ≤100 lines (total 350), exact filenames frozen individually. Reuse existing tests read-only. No other production files. Any added tests or fixtures counted as authored source as applicable. Review docs/CI wiring are Claude-review-owned separate authorized work, not implementer allowance.

Count all authored executable/test/diagnostic lines including inline programs, generated scripts, temporary helpers and revisions under the reviewed line-count method. Freeze counting for added/changed/deleted lines, test data and generated evidence; no scope hidden in shell/inline code. At 90% stop for reviewer checkpoint (S0 450 total; each S1 runtime 108, tests 315, combined 423; also applicable per-file limits). No reserve. If cap cannot contain required work, STOP and request separate task/revised approved spec before further changes.

## 13. Risks and STOP rules

| Risk | Required response |
|---|---|
| Axle parameter hypothesis wrong or coupled | Reproduce and discriminate; no arbitrary tuning; STOP if root cause cannot be bounded |
| Rear friction overwritten or role profile leaks | Audit all writers and transition timing; fail direct non-player parity; separate lifecycle scope if needed |
| Supposed recovery due to slower motion, collision, airborne or auto-upright | Compare actual speed/contact/events; no invalid masking |
| Cross-process substep noise or invalid fixtures | INCONCLUSIVE; freeze corrected method before rerun |
| Normal turning, handbrake, braking, DRIFT or AI/police regression | FAIL; do not trade away protected behaviour for target metric |
| Multiple independent physical boundaries | STOP and split; no omnibus S1 |
| Missing dual-device baseline, reviewer selection or Martin authorization | BLOCKED; no implementation release |
| Source, cap, shared scope, frozen section or asset boundary exceeded | STOP immediately; preserve evidence; no out-of-scope PR |
| No demonstrable actionable gap | Recommend NO_CHANGE with truthful unresolved finding disposition |

All hard invariants, objective thresholds, independent evidence and subjective device acceptance must pass for an implementation unit. Preserve FAIL/INCONCLUSIVE/NOT_RUN statuses and exact HEAD. Respect two correction rounds and branch/merge protections. No automatic release of T-020A3, T-020B1 or other successor. T-020A2 completion requires Martin's explicit acceptance or reviewed NO_CHANGE disposition for each selected/deferred boundary; do not imply unresolved findings are fixed.

## 14. TASKS.md candidate (not registration)

Task: T-020A2 Suspension, Traction, Braking & Vehicle Stability (staged S0/conditional S1/S2; high-risk physics, small per isolated boundary).

Owner: Claude-review (proposed). Design: ChatGPT. Implementer: Claude (Claude-impl / Claude Code), Martin-selected. Cross-model reviewer: PENDING Martin selection (recommend Gemini; Codex alternative). Independent reviewer: fresh Claude-review. Device acceptance: Martin.

Priority: P1 (proposed). Depends: D-171/D-172 and T-020A1-S0 accepted D-175; independent G0 and registration, S0 method addendum and separate release; accepted dual-device baseline and frozen implementation scope before S1.

Spec: proposed `specs/T-020A2-spec-v1.0.md`. Status: DRAFT / NOT REGISTERED / NOT AUTHORIZED. Branch candidate for S0 only after release: `claude-impl/T-020A2-S0`. S1 branch separately frozen per unit. Scope: high-speed post-release yaw first, other physical boundaries only on evidence, no steering-law change. Caps: S0 0+500; each approved S1 120+350; each S2 0; reserve 0. All caps pending G0.

## 15. G0 request and HANDOFF

HANDOFF ChatGPT -> Claude-review
Task: T-020A2 Spec v1.0 — Suspension, Traction, Braking & Vehicle Stability (G0)
Base commit: f24acd2f1a5f67d74462fba928127523e7bc78a3
Read: COLLAB.md, AGENTS.md, TASKS.md, DECISIONS.md (D-171–D-175), HANDOFF.md, registered T-020 Master Spec v1.1 and confirmation G1/G2, T-020A1-S0 acceptance and method addendum, PR #260 and accepted raw data/scripts, index.html at exact BASE, this complete spec.
Context: Martin requests T-020A2 after T-020A1 steering-law NO_CHANGE and selects Claude Code / Claude-impl as implementer. Cross-model reviewer is not yet selected for this task. Gemini recommended, Codex alternative; Martin decides. No authority to execute or register is inferred.
Deliverable: read-only G0 verdict APPROVE / APPROVE WITH CONDITIONS / CHANGES REQUESTED, numbered findings, required amendments and Martin decisions. Review exact source and consumer map, inherited 25-row evidence and Gemini extension provenance, gap classifications, role isolation/restore timing, diagnostic-versus-baseline boundary, speed/dt/reverse coverage, substep and 3× noise rules, candidate thresholds, minimal tooling, caps and proposed task split. Verify 882-row comparability, exact data paths/hashes, test validity, and feasible dual-device method. Return a bounded S0 method proposal only; do not execute it. Confirm the actual BASE and any runtime identity differences before registration. Decide whether the proposed caps/row matrix need splitting; no reserve. Confirm full child IDs and all asset restrictions. Present cross-model reviewer choice to Martin. Freeze only after proper approval; no automatic transfer of T-020A1 permissions.
SPEC: complete text above.
NOT AUTHORIZED: S0 execution, S1/S2, harness creation, scratch counterfactuals, runtime or asset changes, registration, merge, sw.js/CACHE/CREDITS.txt, deployment, budget promotion, production migration, T-020A3 or later children, C1d, B2/B3, C2/C3. No implementation authority is granted.

## 16. Draft disclosures

ChatGPT inspected the designated main source and acceptance note, and located both accepted scripts and result paths via PR #260. No fresh tests, independent raw JSON recomputation, device measurements or repository changes were made. The 2.2-second follow-up and steering-angle counterfactual are supplied by Martin's handoff; their raw evidence must be verified by Claude-review in the approved S0 method. Proposed split IDs, thresholds, matrix additions, noise operationalization, device run counts, filenames and caps are design suggestions pending G0, not measured feasibility or Martin-approved numerical limits. Martin's implementer selection is recorded; cross-model reviewer remains pending. This file is a standalone draft for review, not an execution handoff.
