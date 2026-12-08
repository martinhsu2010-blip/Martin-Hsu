T-020A1 Spec v1.0 — Player Input Response & Speed-Sensitive Steering

Project: VICE HORIZON VI
Date: 2026-12-08
Design BASE: a46cf011546841752cd91e2dacb3101a543b0554
Parent: specs/T-020-spec-v1.1.md
Decisions: D-171, D-172
Protocol: COLLAB v3.8
Design owner: ChatGPT
Task owner: Claude-review (proposed)
Implementer: Codex
Independent reviewer: Claude-review
Device acceptance: Martin
Gemini qualification: Stage 3
Priority: P1
Risk: HIGH
Volume: SMALL
Status: DRAFT — G0 REVIEW PENDING — NOT AUTHORIZED
Verification: source-inspected; NOT headless-measured; NOT device-measured.

Routing reason: player vehicle steering and input response are judgment-heavy, high-risk vehicle physics work, so Codex is the default implementer.

1. Authority and dependencies

T-020 is registered under D-171/D-172 and PR #257.

No T-020 child task is currently authorized.

This draft authorizes neither baseline execution nor implementation.

G1 applies throughout: always use complete child identifiers, including T-020A1, T-020A2, T-020B2, T-020C2 and T-020C3.

Bare B2, C2 and C3 refer exclusively to WE-04 gates.

G2 applies: record Martin's actual decisions without inferring additional approvals.

T-020A1 does not depend on T-019C1 stage C1d, C2, B2/B3, asset admission or production migration.

Preserve D-121, D-140, D-150, D-163, D-167, D-170, D-171 and D-172 within their recorded scopes.

2. Objective

Improve player steering response only where reproducible evidence demonstrates an actual handling gap.

Follow the approved GTA × Forza Horizon hybrid direction:

- Accessible player control.
- Predictable steering response.
- Progressive speed sensitivity.
- Smooth input release.
- Mobile usability.

The existing steering system is not presumed defective.

If the baseline demonstrates no relevant gap, recommend NO_CHANGE and obtain Martin's explicit disposition.

Do not make arbitrary tuning changes merely to satisfy the roadmap.

3. Non-goals and hard constraints

No suspension, tyre friction, chassis mass, damping, braking-force, engine-force, gear-ratio, maximum-speed or nitro tuning.

No new driving assists, steering modes, input modes or control widgets.

No camera or HUD layout changes.

No DOM event-handler redesign.

No vehicle model, texture, asset path or asset usage changes.

No traffic AI, police AI or mission design changes.

No world generation, road, terrain or collision geometry changes.

No renderer, game-loop or physics-step changes.

No new vh_save keys.

No change to existing save compatibility.

No network dependency or asset admission.

No modifications to WE-03 frozen sections.

No production migration.

No inherited instrumentation, performance measurement or scratch-delivery exceptions.

Implementers may not edit sw.js, CACHE, CREDITS.txt, registered specs, CI wiring or collaboration records.

4. Source-confirmed BASE behaviour

The following facts were inspected directly in index.html at a46cf011546841752cd91e2dacb3101a543b0554.

They are source observations, not measured runtime verdicts.

4.1 Player identity

RealisticRaycastVehicle.update(dt), approximately line 8514, defines the player branch as:

STATE.mode === 'CAR' && STATE.currentVehicle === this

Preserve this identity predicate.

Do not identify the current player using only !isAI or !isPolice.

4.2 Speed source

Lines 8526–8529:

forwardSpeed is the chassis velocity projected onto the vehicle forward vector.

The unit is m/s.

The current steering speed factor uses abs(forwardSpeed), not total chassis velocity magnitude.

Preserve this distinction unless a separately reviewed specification revision explicitly authorizes a change.

4.3 Existing input arbitration and steering

Lines 8578–8589:

- Analogue joystick is selected when INPUT.joyActive and abs(INPUT.joyX) > 0.06.
- Joystick raw steering is -INPUT.joyX.
- Otherwise, INPUT.left takes precedence over INPUT.right.
- Joystick-active smoothing rate: 20/s.
- Digital nonzero-input smoothing rate: 4/s.
- Digital zero-input smoothing rate: 6/s.
- steerSmooth moves toward raw steering by a clamped rate times dt.
- speedFactor = max(0.42, 1 - abs(forwardSpeed)/78).
- steerVal = steerSmooth × 0.50 × speedFactor.
- Front wheels 0 and 1 receive the same steering value.

The baseline steering angle bound is 0.50 radians at zero speed and 0.21 radians at the speed-factor floor.

Do not confuse the commanded wheel angle with chassis yaw angle, actual tyre grip or measured handling quality.

4.4 Derived response times

Idealized full-amplitude smoothing times at constant rate:

- Analogue input establishment: 50 ms.
- Digital input establishment: 250 ms.
- Digital return to zero: approximately 166.7 ms.
- Digital full-left to full-right reversal: 500 ms.

These exclude event processing, frame scheduling, physics-step ordering and chassis dynamics.

They are analytical derivations only.

4.5 Existing input release

INPUT is defined approximately at lines 1717–1727.

Existing joystick reset and touch handling are approximately at lines 10526–10568.

bindHold and releaseHudControls are approximately at lines 10570–10604.

Existing release handling includes:

- Joystick touchend/touchcancel.
- Mouse pointerup.
- Hold-button release, leave and cancellation.
- Window resize, orientation change and blur.
- Document hidden state.

Keyboard input is approximately at lines 10841–10862.

Joystick reset changes joyActive to false and clears joyX/joyY. The subsequent steering smoothing therefore uses the non-joystick branch unless another input source is active.

Existing release handling must be tested, not presumed missing.

DOM input-handler changes belong outside the initial T-020A1 production scope.

4.6 Protected consumers

DRIFT scoring, approximately line 8624, reads raw steerInput and applies a threshold of abs(steerInput) > 0.15 in conjunction with mission, handbrake and speed conditions.

Ordinary traffic uses updateRouteAI(), approximately lines 8405–8468.

Police use a separate branch, approximately lines 8673–8707.

Ordinary AI dispatch is approximately lines 8708–8710.

The frame loop performs physicsWorld.step before WORLD.vehicles.forEach(v => v.update(dt)), approximately lines 12709 and 12714.

The baseline frame dt is clamped approximately between 0.001 and 0.05 seconds.

Preserve physics/update ordering.

Any baseline harness must distinguish simulated time, control-update time, physics-step time and browser wall time.

4.7 Source boundary status

These line references are evidence locators at Design BASE, not implementation permission.

Claude-review must independently verify exact symbols, line ranges and call-site inventory at the execution BASE.

Any changed relevant runtime source requires renewed source-boundary review.

5. Master section 5.6 gap register

All candidate gaps are UNVERIFIED at draft time.

No candidate gap is an implementation authorization.

T-020A1-G01 — Input response

Existing behaviour:
Different analogue and digital smoothing rates.

Candidate gap:
Excessive delay or unnecessarily abrupt response relative to the approved handling direction.

Required evidence:
Repeated step-input and reversal traces, commanded steering angle, t10/t50/t90 and actual chassis yaw response.

Proposed change:
Bounded player-only response-rate adjustment if a reproducible and relevant gap is demonstrated.

Expected measurable improvement:
Proposed minimum 15% reduction in the selected deficient response-time metric, subject to G0 and baseline freeze.

Protected invariants:
Input direction, raw input arbitration, release behaviour, mission raw-input semantics and shared vehicle parameters.

T-020A1-G02 — Neutral deadzone behaviour

Existing behaviour:
Joystick selection uses an absolute deadzone threshold of 0.06.

Candidate gap:
Discontinuity, jitter or unwanted steering near the neutral threshold.

Required evidence:
Repeatable input sweep across both sides of the threshold with raw input, selected source and commanded steering recorded.

Proposed change:
If justified, apply a bounded player steering-response mapping after existing raw-input selection.

Expected measurable improvement:
Reduce the demonstrated command discontinuity or jitter relative to BASE. Freeze the exact threshold before implementation.

Protected invariants:
Raw steerInput and DRIFT semantics remain unchanged. No input-source arbitration change or DOM-handler edit is authorized.

If the required correction changes raw-input semantics, STOP and return to G0.

T-020A1-G03 — Speed-sensitive steering

Existing behaviour:
Continuous linear speed attenuation with a floor of 0.42.

Candidate gap:
Undesirable yaw response, oversensitivity or insufficient controllability in an identified speed band.

Required evidence:
Fixed-speed initial conditions, repeated step/slalom traces, commanded wheel angle, yaw rate and orientation stability.

Proposed change:
A bounded player-only adjustment to the existing speed-factor mapping, only for an evidence-supported gap.

Expected measurable improvement:
Improve the selected deficient yaw or steering-response metric without compromising low-speed controllability.

Protected invariants:
Continuous, finite, bounded steering; consistent left/right behaviour; no steering sign reversal; no increased absolute steering cap above BASE without a separately approved revision.

Preserve speed-source semantics.

T-020A1-G04 — Steering release

Existing behaviour:
Joystick reset clears joyActive, and neutral input normally selects the 6/s return rate.

Candidate gap:
Unwanted residual steering or an objectionably slow return after release.

Required evidence:
Full and partial input release traces for analogue and digital controls, including input-source transitions.

Proposed change:
Bounded player-only steering-state return behaviour if the gap is demonstrated.

Expected measurable improvement:
Proposed minimum 15% reduction in the selected deficient return-time metric without introducing command overshoot or reversal.

Protected invariants:
No stuck input, raw mission input semantics unchanged, no changes to existing DOM release handlers.

T-020A1-G05 — Steering-state lifecycle

Existing behaviour:
steerSmooth is per vehicle and updated in the current-player branch.

Candidate gap:
Stale steering state across vehicle exit/re-entry, reset, respawn, fast travel or input cancellation.

Required evidence:
Actual lifecycle tests with raw input, current vehicle identity, previous steering state and applied steering recorded before and after each transition.

Proposed change:
Only a proven player steering-state lifecycle correction within approved scope.

Expected measurable improvement:
Zero stale nonzero steering after the frozen reset/recovery deadline under neutral input.

Protected invariants:
Do not modify teleport destinations, save state, mission state, AI lifecycle or police behaviour.

If a correction needs source outside the approved player steering block, STOP and request a revised source allowance.

6. Shared vehicle-class isolation

Mandatory classification:

PLAYER_ONLY:

- Player steering response.
- Player steerSmooth.
- Player speed-factor mapping.
- Player steering command.

SHARED:

- RealisticRaycastVehicle constructor.
- Chassis mass and collision shapes.
- Wheel options.
- Suspension, friction and damping.
- Physics world and timestep.
- Shared visual and lifecycle functions.

AI:

- updateRouteAI().
- Traffic steering and braking.
- Route following.
- Traffic activation, recycling and recovery.

POLICE:

- Police chase and standby branches.
- Police steering and engine commands.
- Wanted-state consumers.

MISSION:

- DRIFT raw steerInput threshold.
- DRIFT speed and handbrake predicates.
- Score increment.
- Other mission dependencies.

INPUT_SHARED:

- INPUT object.
- bindHold.
- releaseHudControls.
- Keyboard and joystick DOM event handlers.

Only approved PLAYER_ONLY changes are permitted.

All other classifications are protected against modification.

For the same raw inputs and mission conditions, the DRIFT scoring predicate and increment must remain unchanged.

End-to-end mission behaviour must also be independently checked because changes in steering can alter vehicle trajectories indirectly.

A player-controlled vehicle with a police archetype is still a player-control case when the existing player predicate is true.

An autonomous police vehicle is not.

7. Stage structure and authorization

Stage T-020A1-S0 — Minimum baseline and scope freeze

No production runtime change.

Read-only inspection and baseline measurement using an independently reviewed method.

Prefer existing diagnostics and test infrastructure.

Do not create or execute a new harness, apply scratch instrumentation or modify source under this draft alone.

If new test tooling is necessary, Claude-review must first specify the smallest permitted method, its source allowance, line cap, file locations and review procedure for Martin's explicit authorization.

No inherited scratch-only or measurement exception.

Outputs:

- Exact BASE ledger.
- Source and consumer map.
- Complete test archetype inventory.
- Scripted raw baseline results.
- Candidate gap dispositions.
- Recommended exact change scope or NO_CHANGE.
- Proposed final numeric thresholds.
- Both accepted device baseline records before implementation release.

T-020A1-S0 execution requires separate approval.

Stage T-020A1-S1 — Conditional implementation

This stage is not automatically released by baseline completion.

If no gap is demonstrated, recommend NO_CHANGE and stop implementation planning.

If a relevant gap is demonstrated, prepare a reviewed T-020A1 Spec revision or binding addendum that freezes:

- Approved gap IDs.
- Exact change boundaries.
- Exact tuning values.
- Numeric acceptance thresholds.
- Tests and expected results.
- File and line caps.

Martin must explicitly approve the implementation-ready revision and release.

Both device baselines must be accepted before implementation release.

No implementation on an unfrozen tuning target.

Stage T-020A1-S2 — Independent verification and acceptance

Claude-review independently obtains the exact BASE and target HEAD.

Run the approved regression, behaviour and performance checks.

Martin performs subjective driving-feel acceptance on both devices.

A failed objective gate cannot be waived by subjective preference.

A successful objective gate does not substitute for Martin's device feel acceptance.

8. Minimum scripted baseline

All cases are simulated virtual-game scenarios.

Do not require physical-road testing.

8.1 Test archetype inventory

Inventory every distinct player-accessible physics and handling configuration present at exact BASE.

At least inspect SUPER, MONSTER and POLICE archetypes identified in source.

Include distinct existing player configurations that affect handling.

Record stable configuration identity, upgrade level, relevant parameter values and source locator.

Do not download, import, replace or expand the usage of any asset.

Use existing runtime configurations or an independently approved physics-only representation.

A physics-only representation must execute or demonstrably match the real steering path and vehicle parameters.

It must not be represented as full-game, real-device or asset-admission evidence.

8.2 Common test conditions

Proposed initial matrix:

- Digital and analogue input.
- Left and right directions.
- Existing player vehicle archetypes.
- Neutral, partial and full normalized input.
- Nominal initial virtual-game speeds of 0, 20, 40 and 60 km/h.
- Additional speed bands only where justified and frozen by Claude-review.
- Three repeated deterministic runs per behaviour case, increased if repeatability requires it.

Freeze:

- Initial position and orientation.
- Verified flat virtual test surface.
- Exact speed at input event.
- Initial angular velocity and steering state.
- Upgrade and nitro states.
- Simulation dt schedule.
- Input event timeline.
- Physics and control-update ordering.
- External interactions and environment.
- Seed or determinism controls.
- Validity and termination predicates.

Do not repeatedly force chassis speed during a vehicle-response measurement unless a separately identified control-law-only test specifically requires it.

Record actual speed throughout dynamic tests.

A failed setup or unavailable valid test scene is INCONCLUSIVE.

8.3 ST — Straight-line and response tests

ST-01: Neutral input stability.

ST-02: Left and right digital step input.

ST-03: Analogue partial and full input.

ST-04: Full-amplitude reversal.

ST-05: Input release and neutral recovery.

ST-06: Deadzone-boundary sweep.

Measure:

- Raw input and selected input source.
- steerSmooth.
- speedFactor.
- Applied steering angle at both front wheels.
- Response t10, t50 and t90.
- Return-to-neutral time.
- Command overshoot.
- Chassis yaw rate and yaw displacement.
- Actual forward and total speed.

Freeze metric definitions and tolerances before comparing results.

8.4 SL — Slalom response tests

Use a deterministic alternating steering-input sequence in a verified virtual test area.

Freeze input amplitude, period, cycle count and speed bands.

Record:

- Steering command trace.
- Peak and RMS yaw rate.
- Response phase delay.
- Left/right response symmetry.
- Lateral trajectory.
- Roll/orientation.
- Loss of control, collision or automatic upright recovery events.

Compare BASE and implementation under equivalent initial conditions.

Do not claim improved driving feel from a single lower yaw-rate number.

8.5 BR — Braking regression tests

Begin from approved initial speeds with steering neutral.

Apply the unchanged existing braking input.

Record:

- Actual initial speed.
- Time to the frozen stop criterion.
- Distance from brake event to stop criterion.
- Yaw deviation.
- Engine and brake commands.

The BASE brake/reverse transition must be considered when defining the stop criterion.

Do not hold the braking input indefinitely and mistake subsequent reverse movement for stopping distance.

Do not modify braking parameters under T-020A1.

8.6 LC — Lifecycle and isolation tests

LC-01: Joystick release and cancellation.

LC-02: Digital key/button release.

LC-03: Analogue-to-digital transition.

LC-04: Blur, hidden state and orientation change.

LC-05: Enter/exit and vehicle switching.

LC-06: Reset, respawn and fast travel.

LC-07: AI traffic branch isolation.

LC-08: Autonomous police branch isolation.

LC-09: DRIFT scoring predicate and end-to-end mission regression.

LC-10: Nitro, gear, throttle and brake consumer regression.

LC-11: On-foot shared input regression.

LC-12: Mixed-input priority parity.

No change to existing input arbitration is presumed necessary.

9. Behaviour acceptance proposal

The following are G0 proposals, not frozen implementation thresholds.

For a demonstrated response-time gap:

- Improve the selected deficient metric by at least 15% against valid BASE results.
- No greater than 5% degradation in protected non-target response metrics, subject to measurement uncertainty.

For braking:

- Proposed stopping-distance non-regression tolerance: 5%.
- The exact noise floor and stop definition must be frozen.
- No material change to brake/engine command logic.

For steering:

- Finite, bounded commands.
- No unapproved command sign reversal.
- No increase above the approved steering-angle envelope.
- Left and right mirrored behaviour within frozen numerical tolerance.
- No increased uncommanded oscillation, rollover or unexpected auto-upright events.
- No permanent residual steering under neutral input.

For stability:
Freeze scenario-specific yaw, lateral trajectory and roll tolerances from BASE evidence before implementation.

For deadzone or lifecycle gaps:
Freeze an exact reproducible metric and numeric pass threshold before release.

Do not apply a generic 15% improvement requirement to every metric.

All selected gap-specific targets and protected non-regression limits require G0 confirmation.

If BASE variability is larger than a proposed improvement, the measurement is INCONCLUSIVE until the method is corrected and re-frozen.

10. Mandatory Martin device baseline

Required devices:

- Galaxy S26 Ultra.
- Galaxy Tab S11.

Use the currently released game and ?fps=1.

Game URL:
https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1

Claude-review must verify the deployed runtime and CACHE identity against the approved BASE runtime ledger.

Do not assume the current GitHub Pages build corresponds to the documentation-only BASE commit.

If runtime identity cannot be established, the device baseline is not accepted.

Proposed presets:

- S26 Ultra: PHONE_MED.
- Tab S11: TABLET_MED.

Claude-review must verify these are supported and effective presets before freezing them.

Proposed device procedure:

- Landscape orientation.
- Fixed refresh rate and FPS cap.
- Proposed 30 FPS cap, subject to G0.
- No automatic preset changes.
- Existing player vehicle, upgrade state and camera mode fixed.
- No nitro during standard baseline collection.
- Frozen urban driving route.
- Frozen straight/slalom/braking scenario or equivalent valid game route.
- Fixed time of day and comparable traffic conditions.
- Proposed 30-second warm-up.
- Proposed 60-second measured window.
- Three valid runs per device per required scenario.

Record:

- Device.
- Runtime revision and CACHE.
- Browser/PWA version.
- Effective preset.
- Refresh rate and FPS cap.
- Vehicle and configuration.
- Scenario.
- Warm-up and measured duration.
- Available average FPS.
- Available low-frame metric, with its precise HUD definition.
- Screenshots and any supported raw diagnostics.
- Subjective steering observations.

Do not invent unavailable percentile metrics.

Claude-review must first verify that the existing diagnostics can report the requested windows and summaries.

If a requested measurement is unsupported, revise the collection method before execution.

Both device baseline records require Claude-review acceptance.

Spec drafting and G0 may proceed while these records are pending.

No T-020A1 implementation release before both device baselines are accepted.

11. Independent performance gates

Apply COLLAB section 4.3 measurement discipline.

At least five matched BASE/HEAD physics-step measurements per required configuration.

Minimum:

- PHONE_LOW.
- DESKTOP_HIGH.

Also include PHONE_MED and TABLET_MED where relevant to device and steering scenarios.

Freeze sample count, warm-up, seed, scene, workload and measurement interval.

Report absolute step times, individual ratios and median ratio.

Proposed physics-step median ratio limit:
HEAD / BASE <= 1.10.

Compare actual renderer.info.render.calls in matched fixed-camera, fixed-scene, equivalent-render-state cases.

Proposed draw-call allowance:
Zero increase.

Record relevant triangle, texture and geometry counts.

The measurement must not rely on unmatched dynamic camera or traffic states.

Device FPS target:
Average >=30 in the approved scenarios.

If BASE does not meet this target, obtain a separately reviewed baseline-relative rule before implementation.

Headless FPS is never device FPS evidence.

No benchmark improvement obtained through reduced quality, population or collision coverage.

12. Proposed source and line allowance

No source allowance is active under v1.0.

Proposed conditional T-020A1-S1 production allowance:

- index.html, player steering block corresponding to BASE lines 8578–8589.
- Exact verified symbol and edit ranges to be frozen.
- Maximum 80 added/modified runtime lines.
- No other production file changes.

Proposed new regression files, if needed and approved:

- tools/test/t020a1_steering_check.mjs: maximum 300 authored lines.
- tools/test/t020a1_browser_check.py: maximum 300 authored lines.

Combined proposed test allowance: 600 authored lines.

Proposed total allowance: 680 lines, including at most 80 runtime lines.

These file names and limits are design estimates only.

G0 must verify feasibility, existing reusable infrastructure and whether further separation is required.

No automatic reserve.

Freeze the line counter and permitted-file ledger before execution.

Count test programs, inline programs and temporary authored harness source.

Do not hide work in shell commands or generated scripts.

Stop at 90% of an applicable cap for review before additional work risks overrun.

Do not exceed a cap without prior written approval.

If a demonstrated correction needs DOM handlers, shared constructor code, lifecycle code outside the approved block, a frozen section or a broader source change:
STOP.
Do not implement it.
Return for a revised specification or separately scoped task.

13. Regression commands

Run all current AGENTS.md mandatory checks.

At minimum, independently verify the existing commands:

- python3 tools/test/syntax_check.py
- python3 tools/test/i18n_check.py
- node tools/test/i18n_check.mjs
- node tools/test/hud_check.mjs
- node tools/test/camera_check.mjs with exact BASE SHA
- node tools/test/traffic_check.mjs
- node tools/test/collision_check.mjs
- node tools/test/suburb_check.mjs
- node tools/test/urban_check.mjs
- node tools/test/we03_frozen_sections_check.mjs

Claude-review freezes the exact applicable command inventory and any required arguments.

Include additional relevant WE-03, browser, mission, save and PWA regressions.

Do not silently omit existing mandatory checks.

Do not modify existing tests to hide a regression.

New test files must be independently reviewed, and applicable CI wiring is Claude-review's responsibility.

Report PASS, FAIL, INCONCLUSIVE or NOT_RUN truthfully.

14. Proposed negative controls

Use isolated test fixtures or other explicitly approved test-only methods.

Do not insert faults into production release files.

Proposed controls:

- NC-01: Incorrect steering sign.
- NC-02: Steering exceeds the approved bound.
- NC-03: Neutral release leaves stale steering.
- NC-04: Speed-sensitive mapping produces an invalid or discontinuous command.
- NC-05: Player tuning unintentionally changes AI steering.
- NC-06: Player tuning unintentionally changes autonomous police behaviour.
- NC-07: Modified raw DRIFT threshold or increment.
- NC-08: Unapproved shared constructor parameter change.
- NC-09: Invalid or unmatched benchmark incorrectly classified PASS.
- NC-10: Runtime or asset change outside approved file scope.

Freeze applicable negative-control assertions, independent expected results and positive controls before implementation.

A successful negative control proves validator sensitivity only, not handling quality.

15. Final acceptance and stop conditions

Acceptance requires:

- Approved and reproducible gap evidence.
- Implementation limited to explicitly authorized gap IDs.
- All applicable behaviour metrics passed.
- Shared vehicle-class isolation passed.
- AI, police and mission regressions passed.
- Existing input, save and PWA compatibility preserved.
- Frozen-section integrity passed.
- Independent performance gates passed.
- Both device baseline records accepted.
- Martin's subjective device driving-feel acceptance.
- Required CI passed.
- Martin's explicit merge and final acceptance decisions.

If no gap is demonstrated:
Recommend NO_CHANGE.

NO_CHANGE requires explicit Martin disposition and does not claim measured improvement.

If evidence is missing:
Return INCONCLUSIVE or BLOCKED.

If an invariant is violated:
Return FAIL.

If scope, cap, asset, frozen-section or authorization boundaries are exceeded:
STOP.

No automatic release of T-020A2 or any later child.

16. TASKS.md registration candidate

Task: T-020A1 — Player Input Response & Speed-Sensitive Steering.

Owner: Claude-review.
Design owner: ChatGPT.
Implementer: Codex.
Reviewer: Claude-review.
Risk: HIGH.
Volume: SMALL.
Priority: P1.
Depends: T-020 registered under D-171/D-172; approved T-020A1 specification; minimum baseline and accepted dual-device records before implementation release.
Spec: specs/T-020A1-spec-v1.0.md, proposed path.
Status: DESIGN DRAFT / G0 PENDING / NOT AUTHORIZED.
Scope: gap-based player steering response only; conditional implementation scope remains unfrozen.
Branch: codex/T-020A1-steering, proposed only after approval and exact execution BASE handoff.
Next: G0 review, separately authorized baseline, scope and threshold freeze, Martin's explicit implementation decision.

Do not register this entry solely because it appears in this draft.

---

HANDOFF ChatGPT -> Claude-review

Task: T-020A1 Spec v1.0 — Player Input Response & Speed-Sensitive Steering (G0)
Base commit: a46cf011546841752cd91e2dacb3101a543b0554
Date: 2026-12-08

Read:

- COLLAB.md v3.8
- AGENTS.md
- TASKS.md
- DECISIONS.md D-171/D-172
- specs/T-020-spec-v1.1.md
- specs/T-020-g0-review-v1.0.md
- specs/T-020-g0-confirmation-v1.1.md
- index.html at the exact Design BASE
- Complete T-020A1 Spec v1.0 above

Context:
T-020 Master is registered by PR #257.
No child task is authorized.
T-020A1 is the first child and is restricted to measured player steering gaps.

The BASE already contains speed-sensitive steering, distinct analogue/digital smoothing and input-release handling.

The draft deliberately does not prescribe replacement steering values before baseline evidence exists.

Deliverable:
Read-only G0 review of the complete T-020A1 Spec v1.0.

G0 review requests:

1. Confirm source locators and actual handling semantics, including the steering rate, speed factor, input arbitration and physics/update ordering.

2. Confirm G1/G2 compliance and all complete child IDs.

3. Verify every candidate gap follows Master section 5.6 and remains UNVERIFIED until measured.

4. Confirm shared-class isolation, including current-player identity, AI, autonomous police and DRIFT raw-input consumers.

5. Confirm the minimum scripted straight/slalom/braking matrix is sufficient and identify any necessary corrections without opening a broad audit series.

6. Identify all distinct existing player handling archetypes/configurations.

7. Determine whether existing diagnostics/test tools suffice for the baseline. If not, propose the smallest separately authorized measurement harness and exact scope.

8. Freeze an achievable dual-device baseline procedure using existing ?fps=1 diagnostics. Verify preset names, measurement-window semantics, deployed runtime identity and CACHE.

9. Review proposed numeric thresholds, source limits, test allowances and negative controls.

10. Confirm that baseline findings must lead either to an evidence-supported implementation-ready revision/addendum or NO_CHANGE.

11. Confirm both Martin device baselines are mandatory before implementation release.

12. Return APPROVE, APPROVE WITH CONDITIONS or CHANGES REQUESTED, with exact required changes and Martin decision items.

SPEC: Complete T-020A1 Spec v1.0 above.

No execution or implementation authority is granted.

Do not create a runtime branch, implement a harness, execute a new measurement campaign, register a task or issue a release solely on this handoff.

Any baseline execution requires the appropriate reviewed scope and explicit Martin approval.

Do not infer approval of new tuning parameters.

Preserve all WE-04 gate restrictions.

T-019C1 stage C1d remains paused.
B2/B3 and C2/C3 remain blocked.
migration_ready_object_ids=[].
All live ownership remains LEGACY.

No asset, CREDITS.txt, sw.js, CACHE, deployment, runtime or budget change.