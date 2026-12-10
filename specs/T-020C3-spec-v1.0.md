# T-020C3 Spec v1.0 — Traffic Signal Compliance and Intersection Behaviour

Status: DRAFT for G0; not approved, registered or authorized. Author: ChatGPT. Design BASE: `0235015545ab56adbd2920506561633fec3c5094`. Implementer: Codex, explicitly selected by Martin for this child. Owner/reviewer: Claude-review. Gemini Stage 3 remains unchanged; propose Gemini read-only evidence review, subject to G0 confirmation. Risk HIGH; SMALL per independent boundary.

## 1. Goal and scope

Introduce credible ordinary AI signal compliance only where an existing signal-to-route relationship and safe stopping behaviour can be established. This version requests S0 evidence only, not production signal compliance. Master T-020 v1.1 C3 requires signal mapping, conflict rules, recovery and queue safety; split these into independently reviewed units. Do not promise citywide compliance or repair C2 under C3.

Source of authority: COLLAB v3.8, AGENTS, TASKS, DECISIONS D-218..D-229, Master v1.1. D-224 closes C1; D-229 closes C2 ACCEPT_EXISTING, not FIXED. Preserve the accepted ring hunk and C2 existing behaviour. The S0 design does not supersede D-229. No WE-04 migration or asset admission dependency, no new asset, road, terrain, route geometry, population, save, renderer, network, PWA or CACHE change. Preserve police, mission, parked, player, pedestrian and existing collision behaviour. No new debug runtime API in S0.

## 2. Source findings and gaps (Master §5.6)

At design BASE, `updateRouteAI` starts at index.html:8405. It searches route samples, selects a target, applies steering, then computes target speed from the existing 15-sample turn window. The accepted C1 ring-only hunk is inside this function. The obstruction loop uses `trafficBlocks` with range 11 for visible vehicles and 9 for the on-foot player. It sets targetSpeed=0 when blocked. The existing controller applies engine force -1900 below target minus 0.5, brake 60 for target zero or 18 otherwise above target plus 1.5, and neither inside the deadband. Recovery uses targetSpeed >3 and speed <0.8 or up.y <0.3, with a 5 s threshold. These are source observations, not new values. Do not edit any of these in S0.

A literal source search for signal/traffic-light names returned no matches in index.html. This does NOT establish that visual signals are absent: anonymous meshes, material changes or time-based props may implement them. S0 must locate actual visual source, phase authority and route data, or report NOT_FOUND with inspected source locations. Do not invent a signal ID, phase clock or stop line. The Master describes visual-only signals; that description is a hypothesis to reconcile with current source.

| Gap | Existing behaviour | Evidence needed | Possible later change (not authorized) | Expected benefit and protected baseline |
|---|---|---|---|---|
| G01 mapping | No verified authoritative signal-to-route map | Identify visual phase owner, actual approach, stop line, direction, legal surface and conflict movements | Minimal static binding for one proven approach | Correct signal interpretation; no geometry/visual phase change |
| G02 stop | No signal decision in inspected AI controller | Scratch virtual red stop-line trial with unchanged brake law | One bounded signal decision if feasible | No red crossing, stable hold; exact parity outside gate |
| G03 restart | Existing obstruction target and recovery logic | Red-to-green transition, blocked downstream control | Same signal boundary only if independently proven | Resume without deadlock or premature entry |
| G04 conflicts | No verified conflict policy | Inventory crossing paths, phase compatibility and downstream storage | Separate future intersection child | No new conflicts, queue spillback or population change |

D-226: follower at 14.5–14.6 m/s hits held stationary leader at 6.6–7.3 m/s. D-228: 18 m detection alone still releases brake at <=1.5 m/s and coasts ~5.2 m into leader at 1.21 m/s. D-229 accepts defect. A red-light target of zero may have the same failure; neither an early trigger nor a successful single stop proves stable hold. If a brake-law change is necessary, STOP; a separate Martin decision and new spec are required, not an implicit C2 reopening.

## 3. S0 evidence method (proposal for G0)

S0a static inventory first; runtime 0. Inspect actual source, route construction and all 11 routes, phase update ordering relative to physics and vehicle update, coordinate conventions, direction, surface/elevation, vehicle role predicates, lifecycle and existing tests. Record signal/phase source spans and hashes, route IDs, approach sample intervals and arc lengths, stop-line plane, legal footprint and conflict polygons, exit storage, wrap and reverse cases. Identify all unbound/ambiguous signals explicitly. A mapping is evidence only, not a new runtime table. If no authoritative phase or unambiguous approach exists, disposition SCOPE_NEEDS_DESIGN; do not fabricate one. Select at most one verified city approach and one independent control approach. G0/Claude must freeze exact IDs, coordinates, phase timeline, model, initial states, duration and oracle before dynamic runs; no selection after seeing results. If no qualifying approach, stop.

S0b diagnostic BASE and separately authorized scratch counterfactual. Reuse accepted C1 footprint and C2 contact/gap/command methodology, with archive SHA, runner SHA, exact source and restoration hashes, command logs and independent recomputation. Existing harness read-only; copied helpers count. First record BASE actual behaviour at the selected approach with red, green, transition and unobstructed controls. Then, only if Martin separately authorizes the frozen scratch method, test a single virtual signal decision that requests existing targetSpeed=0 for the verified red approach; do not alter brake commands, steering, trafficBlocks, route geometry, timing, recovery or roles. Scratch test copy only; no branch/PR/production edit. A synthetic phase is explicitly synthetic and cannot establish visual synchronisation. Prefer actual authoritative phase in browser; if unavailable, report limited evidence. Candidate trigger distance derived from actual footprint, measured stopping distance and latency, not a production constant. G0 may choose one distance after BASE evidence and before CF; no iterative tuning or second candidate without approval. Restore exact BASE and rerun. If brake deadband causes creep or crossing, report FAIL/SCOPE_NEEDS_DESIGN and stop. No clamp, teleport, artificial friction, wheel override on follower, forced stop or hidden hold to make a pass.

### Proposed matrix and oracle

Primary city approach: dt 1/60, three independent processes, three seeds (freeze seed list); BASE/CF/restored paired by key. Red held 10 s after arrival/stop, green release, green-only, red-to-green before arrival, green-to-red before entry (only feasible stopping states), already committed vehicle, downstream blocked, matched unobstructed control, wrong direction/adjacent route/elevation. Approach speeds proposed 5, 10, 14.5 m/s where achievable; record actual speed, distinguish imposed vs naturally driven. One model fallback; secondary approach control; dt 1/30 and .05 sensitivity on primary red and restart only after primary checkpoint. Real Chromium primary BASE/CF/restored with actual phase if available; report console, source identity and actual physics schedule. Do not claim natural traffic incidence. Queue probe: one and three ordinary vehicles, fixed initial gaps from measured geometry; no forced population changes in runtime. Existing C2 defect may block this probe: report rather than repair. Do not simulate arbitrary crossing conflicts as proof of full intersection safety.

Record every step: phase and phase source, approach/routeIdx, signed front-footprint clearance to stop plane, full chassis footprint, actual contacts and body IDs, speed, engine/brake commands, target, entry/exit times, queue length, downstream occupancy, recovery/recycle flags, controller and physics timing, effective substeps. Define stop-line crossing by swept front footprint (not centre point), with interpolated crossing time and all-samples metrics; any hook exclusions frozen before run and reported separately. A phase transition during a step must use documented update ordering. Classify already committed vehicles separately; never require abrupt stopping inside conflict area. No reverse/sideways vehicle qualifies for the future gate without separate evidence. Include invalid rows and missing data in denominator; no dropping failed rows. Use C1 legal-surface oracle unchanged; actual footprint clearance and actual contacts required. Freeze exact window and tolerance before CF.

### Proposed feasibility gates (not production values)

- Red eligible approach: zero stop-line crossings, zero contact, minimum front-footprint clearance >=0.10 m, speed <=0.10 m/s for 5 consecutive seconds while red, no creep across line; zero recovery/relocation. Red duration long enough to observe full hold; timeout is FAIL, not a pass.
- Green release: if downstream clear, advance >=5 m within 10 s, complete approach/exit within frozen BASE-relative window; no collision or recovery. Green-only and noneligible controls exact same-state command parity and deterministic trajectory digest where supported. Already committed movement must clear without new stop inside conflict zone. Downstream blocked must not be claimed safe if existing C2 behaviour fails.
- Queue/throughput: no new contacts, deadlock, spillback into conflict area, or recovery; compare green-only and matched moving-leader controls, completion time and discharge headway degradation <=5% with proposed absolute floor one control frame for timing, 0.10 m for distance; freeze denominator and windows. Red delay itself is intended and excluded from green-only throughput comparison, not hidden from total travel time report. Report queue failures as blockers for any production signal scope.
- Same-state parity all 11 routes, all noneligible samples and roles, including tight turns, C1 ring path, player/police/mission/parked and existing vehicle/pedestrian obstruction. Compare routeIdx, target, steering, wheel commands, recovery flags; exact source lock outside candidate. Role lifecycle/recycle and phase transitions must not leave stale state. No new persistent state proposed in S0.
- dt 1/60 repeat digest/noise baseline; cannon-es wall-clock substep guard can vary at larger dt. Record effective substeps, simulated time and wall time. Match schedules, classify mismatch INVALID/INCONCLUSIVE, never use it to waive hard zero-contact/crossing gates. At dt 1/60 repeat discrepancies require investigation before CF. No engine patch.

Disposition: READY_FOR_SCOPE_REVIEW only if mapping and all relevant feasibility gates pass with independently verified evidence; SCOPE_NEEDS_DESIGN if new brake law, phase authority, conflict policy or another boundary required; INCONCLUSIVE if missing/invalid evidence. NO_CHANGE only if no actionable gap; ACCEPT_EXISTING only Martin. No automatic S1.

## 4. Stages and caps

| Stage | Scope | Proposed cap | Authorization |
|---|---|---|---|
| S0a | static inventory and fixture freeze | 60 authored scratch lines | separate Martin authorization after G0 |
| S0b | diagnostic runner, oracle, browser | 140 + 90 + 70 lines | separate checkpoint approval and authorization |
| S0b CF | single scratch candidate hunk | 40 lines | separate frozen method authorization |
| S1 | possible one-approach signal decision | not authorized; indicative 60 runtime + 350 new tests, requires new spec | new G0, approval, registration, authorization |
| later | intersection conflict/recovery | unspecified | separate child decision |

S0 cumulative cap 400 (60+140+90+70+40), runtime 0, reserve 0. STOP at 90% of each and cumulative cap (360); count authored executable lines including copied helpers, inline/temp scripts, revisions and scratch candidate; no reset on deletion or borrowing. Proposed scratch filenames `t020c3_inventory.mjs`, `t020c3_signal_probe.mjs`, `t020c3_signal_oracle.mjs`, `t020c3_signal_browser.mjs`, `t020c3_signal_candidate.patch`; G0 must freeze exact invocation, arguments and ledger before authorization. No repo test files or CI edits in S0. If scope exceeds caps, stop for revised budget. One active code PR lock; Codex only for eventual authorized implementation; Claude alone docs/CI/sw.js. Two correction rounds maximum per PR.

## 5. Verification and future release prerequisites

AGENTS mandatory commands for eventual PR (also BASE regression where feasible):

```
python3 tools/test/syntax_check.py
python3 tools/test/i18n_check.py && node tools/test/i18n_check.mjs
node tools/test/hud_check.mjs
node tools/test/camera_check.mjs <exact BASE SHA>
node tools/test/traffic_check.mjs && node tools/test/collision_check.mjs
node tools/test/suburb_check.mjs && node tools/test/urban_check.mjs
```

Additionally run existing route legality/surface/lifecycle, A1/A2, C1 ring and WE-03 locks, real browser startup, save/offline/PWA checks. Claude G0 must resolve exact current filenames/arguments from repo and CI (including C1 historical --base argument and A2 forward mapping); no guessed commands or weakening of locks. Claude alone extends exact lock mapping after a frozen approved hunk, with mutation negatives; existing tests read-only for Codex. Report NOT_RUN honestly. Negative controls: wrong phase, wrong route/elevation/direction, centre-only oracle, dropped crossing/contact frame, stale phase, hidden brake override, noneligible command change, missing restoration, invalid schedule, premature queue completion. Require independent recomputation from raw traces and exact artifact ledger; propose Gemini read-only verification before S1 G0.

Future S1 cost gate: paired BASE/HEAD >=5 runs each PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH; same seed, route, traffic population, active bodies, camera, quality and simulated duration. Separate physicsWorld.step and ordinary controller costs; median ratio <=1.10 each, report spread and tail; no per-frame allocations/new scans without budget. At least one actual renderer.info.render.calls control per profile, same view and state, no increase; headless not device FPS. Device baseline before S1 release/acceptance and preferably before implementation: S26 Ultra PHONE_MED and Tab S11 TABLET_MED, ?fps=1, fixed 30 FPS cap, 30 s warmup + >=60 s COMPLETE segment, 3 runs per scene; record avg, lowest1s, stalls, cache and preset; no dynamic quality changes. Candidate >=30 FPS or separately approved baseline-relative gate. No inherited D-200/D-220 waiver. Martin may explicitly approve C3-only waiver after risk review. Real-device red/green/queue play check required. Default delivery D-193 option Y only if separately approved: Claude release after independent PASS and CI green, prepared revert, device check; failure revert exact hunk plus fresh CACHE bump by Claude. No release from S0.

## 6. Risks and G0 questions

Highest risk: known brake deadband and C2 rear-end defect make signal queues unsafe even if first vehicle stops. Do not solve by secretly changing brake law. Second risk: no verified phase authority or stop-line mapping; static audit may conclude new signal infrastructure is necessary, requiring a different scope. Third risk: red-phase queues can change traffic density and recycling; no population adjustment permitted. G0 must validate fixture feasibility, source phase authority, exact commands, line caps, oracle and committed-vehicle policy. No raw C1/C2 archive was independently rerun by ChatGPT; source and recorded review findings only. All numeric gates, file names and budgets are proposals. No execution, branch, PR, registration, runtime edit or CACHE bump performed or authorized.

## TASKS.md candidate (Claude registration only after approval)

T-020C3 Traffic Signal Compliance and Intersection Behaviour — HIGH risk, S0 diagnostic only. Owner Claude-review; Implementer Codex (Martin selected); proposed Gemini read-only evidence verification. BASE as above; spec v1.0 + binding G0 conditions. Runtime 0, scratch cumulative 400 proposed, reserve 0. S0a then separately authorized S0b/CF. S1 unspecified. Preserve D-224/D-229 and all role/route locks. Status DRAFT, no authorization.

## HANDOFF ChatGPT -> Claude-review

Task: T-020C3 Spec v1.0 / G0
Base commit: 0235015545ab56adbd2920506561633fec3c5094
Read: COLLAB.md, AGENTS.md, TASKS.md, DECISIONS.md D-218..D-229, Master v1.1, C1 accepted oracle and C2 S0/Stage P1 evidence, attached spec.
Context: Martin selected Codex. C2 CLOSED ACCEPT_EXISTING; late detection and brake deadband remain. C3 is new behaviour; first establish real signal authority and one unambiguous approach, then test unchanged brake-law feasibility only under separate authorization. No implicit C2 repair. Proposed S0 runtime 0, cumulative scratch 400, zero reserve.
Deliverable: G0 verdict; verify phase/route mapping feasibility, frozen fixture and oracle, exact commands, caps, role parity, queue risk and stage authorization. Present conditions to Martin; register only after explicit approval. No S1 until new scope review and authorization.
SPEC: T-020C3-spec-v1.0.md (attached).
No execution, branch, PR, runtime change, release or CACHE bump authorized.
