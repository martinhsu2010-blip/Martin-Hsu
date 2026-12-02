T-018E2 — WE-03E2 Destination Readiness Spec v1.1

0. Metadata and authority

- Status: PROPOSED v1.1 — NOT MARTIN-APPROVED
- Author: ChatGPT
- Task: T-018E2
- Series: WE-03 C+ Hybrid World Streaming
- Priority: P1
- Risk: HIGH
- Volume: SMALL
- Owner: Claude-review
- Implementer: Gemini Antigravity, Stage 3
- Reviewer: Claude-review only
- Release owner: Claude-review
- Final approver: Martin
- Classification: Class A under D-087, conditional on structural isolation
- Design BASE: 5eff74a6aaa8f3a0a2b5dad7c832068df86829e6
- CACHE: vh-2026-12-02-01
- Latest applicable decision: D-104
- Primary acceptance gates: WS15 and WS16
- Production ceiling: 350 added plus changed lines
- Test ceiling: 1,000 combined lines

Routing reason: Martin selected Gemini Stage 3 for this HIGH-risk, SMALL-volume collision-related task. As communicated in Claude-review's handoff, Martin accepts the first high-risk task test-completeness assessment and the COLLAB §4.3 consequence that two failed review rounds return Gemini to Stage 2. Claude-review is the only reviewer (Martin's decision). No Codex review is required.

The complete Stage 3 pre-start and independent measurement gates remain mandatory.

The implementer selection and governance decisions do not constitute approval of this specification or authorization to implement.

This revision incorporates C-E2-1 through C-E2-18 from the merged G0 review.

1. Required reading and precedence

Read:

- COLLAB.md v3.7
- AGENTS.md
- TASKS.md
- DECISIONS.md
- HANDOFF.md
- LOG.md
- specs/TEMPLATE.md
- specs/WE-03-series-spec-v1.0.md
- specs/WE-03-draft-v1.0-chatgpt.md
- specs/WE-03-g0-review-v1.0.md
- specs/we03/a1_findings.md
- Accepted B, C1, C2a and C2b specifications
- specs/T-018C3-spec-v1.1.md
- specs/T-018C4-spec-v1.1.md
- specs/T-018D-spec-v1.1.md
- specs/T-018E1-spec-v1.1.md
- specs/T-018E1-g0-review-v1.0.md
- specs/T-018E1-review-pr205-v1.0.md
- specs/T-018E2-draft-v1.0-chatgpt.md
- specs/T-018E2-g0-review-v1.0.md

Relevant decisions: D-013, D-026, D-029, D-065, D-068, D-071, D-087, D-098 through D-104.

Precedence:

1. Explicit recorded Martin decisions.
2. Binding E2 G0 conditions C-E2-1 through C-E2-18.
3. This complete v1.1 specification after approval.
4. Accepted series requirements and predecessor contracts.
5. Original E2 v1.0 draft where not superseded.

If a contradiction remains, STOP and request clarification.

2. Objective and dependency

Implement an isolated destination-readiness coordinator for the accepted synthetic streamed fixture.

Deliver:

1. Test-only fast-travel preparation.
2. Test-only respawn preparation.
3. Additive destination visual and collision demand.
4. Independent readiness and clearance verification.
5. A strict five-second preparation deadline.
6. Source-state and mission-state preservation on failure.
7. Generation-safe cancellation and supersession.
8. Single-use synchronous commit authorization.
9. Integration with E1's sole scheduling epoch.
10. Deterministic WS15 and WS16 verification.

C-E2-1: E1 acceptance is now recorded on main under D-104. This dependency is satisfied.

All other pre-start requirements remain applicable.

3. Non-goals

Do not implement:

- Production-world streaming migration.
- Production fast-travel or respawn integration.
- New production destinations.
- New districts, buildings or assets.
- Vehicle handling changes.
- Production mission-rule changes.
- Save-schema changes.
- New production HUD.
- HLOD runtime.
- F1 or F2.
- WE-04 through WE-09.

The accepted series N7 restriction remains: E2 is a test-only path because production FAST_TRAVEL destinations do not exist within the synthetic B1–B3 fixture.

4. Class A and normal-mode isolation

Normal mode must create zero E2-owned:

- Frame callbacks.
- Timers.
- Event listeners.
- Scene objects.
- Physics bodies or shapes.
- GPU resources.
- Storage entries.
- Pending requests.

Function definitions and an inert diagnostic export are allowed.

No production animate hook.

No modification to physicsWorld.step.

No renderer.render wrapper.

No production fastTravelTo, teleportTo, DELIVERY or position-reset modifications.

If normal-mode integration becomes necessary, STOP.

Class A does not waive the Gemini Stage 3 independent measurement gate.

5. Architecture and ownership

New section:

WE03E2-DESTINATION-READINESS BEGIN/END

Proposed diagnostic namespace:

window.__VH.we03e2

E2 owns:

- Request identity and state machine.
- Destination demand policy.
- Readiness aggregation.
- Timeout and cancellation.
- Commit authorization.
- Test actor mutation adapter.
- Injected presentation adapter.
- Test mission policy adapter.
- Immutable diagnostics.

E1 owns the only frame epoch.

C3 owns visual lifecycle and mesh resources.

C4 owns LOD policy.

D owns collision lifecycle, world membership and protection.

B owns canonical spatial registration.

C1 owns resource ownership.

E2 must not directly create or dispose streamed visual resources or insert/remove destination collision bodies.

The isolated test harness may create and manage the approved test actor through its existing test-world facilities.

6. Exact bounded-edit whitelist

C-E2-3, C-E2-4 and C-E2-5 apply.

D: maximum 20 changed BASE lines

One optional env hook returns destination demand points containing finite x and z.

D reconcile treats these points as additional demand observers with speed zero for required and retained sets only.

Destination demand points must never:

- Enter relB or relV.
- Become relevant physical bodies.
- Feed contact, constraint or swept protection.
- Feed WS13 miss accounting.
- Modify simulated-time calibration.

D readiness uses its existing isReady contract: RESIDENT and inWorld.

C3: maximum 15 changed BASE lines

One optional env hook returns destination-required canonical object IDs.

Add these IDs to:

- s.req.
- desired.
- retained.

Classify them as required initial starts.

Do not reuse env.speculative.

Preserve C-E9 start ordering:

Required initial starts > required LOD replacement starts > speculative initial starts.

Existing accepted lifecycle and generation rules remain unchanged.

E1: maximum 25 changed BASE lines

Allowed categories only:

1. Pass destination-demand hooks into C3 and D envs.
2. Invoke one post-execution readiness/commit callback after D and C3 in the same E1 frame.
3. Delegate E2 teardown.

No additional frame loop.

No timer.

No forced C3 reconciliation.

The accepted 250 ms C3 reconciliation cadence counts toward the preparation deadline.

Frozen sections

A2, B, C1, C2a, C2b and C4 remain strictly frozen.

C3, D and E1 may change only within the categories and limits above.

Combined changed BASE line maximum: 60.

All added and changed production lines count toward the overall 350-line ceiling.

Without E2 activation, accepted C3/D/E1 behaviour and snapshot contracts remain unchanged.

7. Activation and boot

C-E2-18 applies.

Activation flag:

we03destination=1

Example:

?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03destination=1&fps=1

Require valid E1 activation.

Supported fixture populations:

40, 57, 60 and 120.

Supported presets:

- PHONE_LOW
- PHONE_MED
- TABLET_MED
- DESKTOP_HIGH

The remaining seven presets stay PENDING_EVIDENCE.

Invalid or duplicate we03destination parameters must leave E2 OFF with a diagnostic reason.

An invalid E2 parameter must not invalidate or alter an otherwise valid E1 session.

Missing or invalid E1 dependencies must prevent E2 allocation.

E2 attaches to the single accepted E1 session.

Do not create another E1, C3 or D session.

Preserve accepted C3/D/E1 boot ordering.

8. Destination definitions and pre-start table

Every destination contains:

- Reserved E2_ destination ID.
- Finite x and z.
- Valid terrain-relative body-center height.
- Heading.
- Fixture membership.
- Validated spawn clearance.

Exact coordinates must be selected by Claude-review during the pre-start audit using canonical B1–B3 fixture data.

The following symbolic IDs are proposed test-table aliases, not verified coordinates.

Destination ID| Coordinate coverage| x| z| Body-center y| Heading| Valid fixture
E2_P1| Positive-coordinate candidate| TBD| TBD| TBD| TBD| TBD
E2_P2| Positive-coordinate candidate| TBD| TBD| TBD| TBD| TBD
E2_N1| Negative-coordinate candidate| TBD| TBD| TBD| TBD| TBD
E2_N2| Negative-coordinate candidate| TBD| TBD| TBD| TBD| TBD

Claude-review must additionally record:

- Source position for each near/far case.
- Source-to-destination distance in metres.
- Numerical definition of near and far for the approved test matrix.
- Exact canonical expected visual and collision IDs.
- Clearance result.
- Fixture availability for each destination.

Near/far is a property of the source-destination pair, not merely the destination ID.

The table must be completed and re-checked before implementation authorization.

Do not invent coordinates or silently relocate a destination.

9. Test actor and clearance

C-E2-9 applies.

Use the approved car body from D's physical probe:

- Half-extents: 1 x 0.75 x 2.25 m.
- Real non-static body in physicsWorld.
- Existing approved probe mass, collision filters and physical settings.

Use an independently implemented oriented-box overlap test against canonical collision boxes.

Validate terrain-relative height.

The destination must be clear for the complete intended actor pose.

Do not rely solely on a readiness state label.

A destination with every necessary resource loaded may still fail clearance.

A failed clearance check must prevent commit.

No destination relocation to make tests pass.

10. Request identity

Each request contains:

- E2 session_id.
- Monotonic request_id.
- Request generation.
- Request type.
- Destination identity.
- Start timestamp.
- Deadline.
- Terminal result.

Only one request may be active.

A new valid request may supersede an older pending request.

Invalidate the old identity before publishing the replacement demand.

An invalid replacement request must not cancel a valid pending request.

An obsolete request must never commit or release another request's resources.

11. State machine

States:

IDLE, PREPARING, READY, COMMITTING, SUCCEEDED, TIMED_OUT, CANCELLED, FAILED.

Allowed transitions:

- IDLE -> PREPARING.
- PREPARING -> READY, TIMED_OUT, CANCELLED or FAILED.
- READY -> PREPARING if readiness is lost before the deadline.
- READY -> COMMITTING, TIMED_OUT, CANCELLED or FAILED.
- COMMITTING -> SUCCEEDED or FAILED.

Terminal request identities cannot be reused.

A new request requires a fresh request_id.

Commit authorization is single-use.

READY is not permission to commit without final revalidation.

12. Source-state preservation

Preparation must not itself:

- Move the test actor.
- Reset velocity or angular velocity.
- Change orientation.
- Change mission state.
- Clear navigation.
- Reset production stunt state.
- Change production player mode.
- Write save data.

Use controlled stationary source actors for exact deterministic timeout assertions.

For moving actors, distinguish ordinary physical movement from E2-attributable mutation.

Do not blindly restore an old source snapshot over legitimate state changes.

Source-required visual and collision resources must remain required while destination preparation is pending.

13. Additive destination demand

Destination demand is additive to existing source demand.

Do not replace the source observer.

Do not move a physical body to the destination merely to trigger loading.

Do not use camera replay as physical readiness evidence.

C3 destination IDs join its required, desired and retained sets.

D destination points join only required and retained demand calculations.

On cancellation or supersession, release only the relevant E2-owned demand.

Resources still required by source demand, another accepted policy or D protection must remain available.

After successful commit, destination resources must remain protected by the accepted demand/retention handover until the ordinary source observer has caught up.

G0 re-check must confirm that this handover requires no additional unauthorized seam.

14. Visual readiness

C-E2-6 applies.

Required visual set:

Every canonical fixture object whose footprint distance from the destination is within:

- Accepted C4 D12 for the session preset in auto mode.
- 300 m in fixed mode.

Do not use C3's larger ENTER radius as the E2 readiness threshold.

Ready means:

- C3 state ACTIVE.
- A valid committed mesh is attached.
- Correct object and session identity.
- Valid resource ownership.

Any valid committed LOD is acceptable.

Queued, loading, detached or stale resources are not ready.

Preserve C4 atomic replacement behaviour.

Use existing read-only inspection paths, including C3 inspect().group and chunkReg.

15. Collision readiness

C-E2-6 applies.

Post-commit linear velocity is zero.

Therefore:

R_enter(v_post) = max(140, 0 x 1 + 64) = 140 m.

R_leave = 180 m.

Required collision set:

Every canonical collision box whose footprint distance from the destination is at most 140 m.

Each required object must satisfy D's existing isReady contract:

RESIDENT and actual world membership.

Retained destination demand uses 180 m.

Do not substitute the smaller WS13 immediate-miss envelope for destination readiness.

Use existing D inspection paths, including world, byId and owned.

Do not add destination demand points to relB or relV.

Do not alter D protection, WS13 accounting or simulated-time calibration.

16. Scheduling and limits

E1 retains one frame epoch:

1. Execute D's accepted callback.
2. Execute C3's accepted callback.
3. Evaluate E2 readiness and possible commit synchronously.

No second rAF.

No independent E2 timer.

Preserve C3's 250 ms reconciliation cadence.

Preserve C3 limits:

- Initial/replacement starts: accepted shared start limit 2.
- In-flight limit: 4.
- Activations/replacement commits: accepted shared limit 2.
- Evictions: 4.

Preserve D limits:

- Prepare: 4.
- Add: 4.
- Remove: 4.
- SOFT reference: 32 bodies / 128 shapes.

Source plus destination demand may exceed the SOFT reference.

Do not remove protected bodies to satisfy that reference.

Preserve C-E9 required-initial > required-replacement > speculative start ordering.

Destination-required visual IDs are required initial work, not speculative work.

Do not introduce a new source-versus-destination priority class.

Preserve accepted E1 shared report-only CPU targets:

- Mobile/tablet: 2 ms.
- Desktop: 4 ms.

Preserve the C3 minimum-progress exception and its accounting.

17. Timeout

C-E2-8 applies.

Use the injected monotonic wall clock.

Deadline = request start + 5,000 ms.

The deadline never resets.

Commit is allowed only when now is strictly less than deadline.

When now is greater than or equal to deadline, terminate as TIMED_OUT.

Timeout wins at the exact boundary.

Do not use D's simulated-time clock for request deadlines.

Do not extend the deadline because of reconciliation delay, retry, partial progress or temporary readiness.

Browser integration success cases must use a controlled injected clock or an approved sufficient timing margin without changing the production deadline.

Deterministic Node tests are the authoritative WS15/WS16 timing gates.

18. Mission policy

C-E2-10 applies.

Use an isolated injected test mission-policy adapter.

Evaluate applicable restrictions:

1. At request acceptance.
2. Immediately before commit.

All synthetic destination IDs use E2_.

E2 never uses SHOWCASE_SITE_A.

Only the literal production SHOWCASE_SITE_A ID retains its existing production exception.

Do not broaden that exception.

Do not cancel, replace or reset an active delivery job to make a test succeed.

Frozen-source checks must prove fastTravelTo, teleportTo and DELIVERY code remain unchanged.

Claude-review must re-run the A1 position-reset inventory during pre-start, including the two known teleportTo callers and direct position-reset paths.

Production navigation clearing, tree refresh and Site A LOD reset remain unchanged.

19. Presentation adapter

C-E2-11 applies.

Use an injected test-only presentation adapter.

E2 production-section code must not directly touch #travel-fade.

The browser test script may bind the injected adapter to that element.

Restore visible presentation on:

- SUCCEEDED.
- TIMED_OUT.
- CANCELLED.
- FAILED.
- Teardown.

Clear pending fade state and report the terminal reason.

No indefinite black screen.

No production HUD redesign.

Presentation failure must not permit an unready or duplicate commit.

20. Commit authorization and atomicity

C-E2-7 applies.

Commit executes synchronously inside E1's frame callback after D and C3, between physics steps.

Immediately before mutation, revalidate:

- Session identity.
- Request identity and generation.
- Single-use authorization.
- Deadline.
- Destination validity.
- Visual readiness.
- Collision readiness and actual membership.
- Independent spawn clearance.
- Applicable mission policy.
- Actor validity.

No asynchronous gap between final validation and commit.

Apply one complete approved mutation set or none.

Consume authorization once.

No production teleportTo call.

No production player, mission, navigation or save mutation.

Do not report SUCCEEDED for a partially applied mutation.

The test adapter must validate every target field before mutation and provide failure-safe handling for the complete transaction.

21. FAST_TRAVEL mutation set

On successful FAST_TRAVEL commit, mutate only the approved isolated test actor:

1. Position = approved destination body-center position.
2. Linear velocity = zero vector.
3. Angular velocity = zero vector.
4. Orientation = destination heading using the approved upright arrival pose.
5. Wake the body.
6. Apply required accepted physics transform bookkeeping for the test actor.

Preserve test mission state.

Preserve unrelated actor state.

Do not invoke production travel or player-reset functions.

The v1.0 car/on-foot policy semantics remain covered through isolated adapter tests; physical readiness and arrival evidence use the approved real car body only.

Do not claim production on-foot integration.

22. RESPAWN mutation set

RESPAWN uses the same readiness coordinator and common successful arrival mutations.

Additionally:

1. Explicitly reset the test actor's recovery orientation to upright with destination heading.
2. Clear the test actor's isolated recovery-pending state.
3. Clear the test actor's isolated overturned/recovery state.

The recovery-state fields are test-adapter-owned fields, not production save or vehicle fields.

Claude-review must confirm their exact names and reset values before implementation.

RESPAWN must differ observably from FAST_TRAVEL through its additional test-actor recovery-state reset.

No production vehicle damage, player state, mission or save changes.

On failure, neither mutation set may execute.

23. Cancellation and stale events

Cancellation triggers:

- Explicit cancellation.
- Valid supersession.
- Session teardown.
- Invalidated destination.
- Mission restriction change.
- Timeout.

Invalidate request identity before releasing demand.

Existing C3/D generation and ownership checks remain authoritative for subsystem completions.

An old completion may contribute to current readiness only through valid current resource ownership.

It cannot authorize an old request.

Test at least 100 stale, delayed or out-of-order request events.

24. Teardown

On teardown:

1. Reject new requests.
2. Invalidate pending request identity.
3. Restore presentation.
4. Release E2-owned demand.
5. Delegate cleanup through E1.
6. Preserve C3/D ownership and D protection.
7. Wait for accepted delegated teardown completion.

Never stop E1's only execution path while D remains TEARDOWN_PENDING.

No forced removal of protected bodies.

No persistent request, demand or fade state after complete teardown.

25. Diagnostics

Expose immutable E2 snapshots.

Include:

- Session/request identity and generation.
- Request type and state.
- Destination identity.
- Elapsed preparation time and deadline.
- Required/ready visual counts.
- Required/ready collision counts.
- Missing canonical IDs.
- Clearance result.
- Mission-policy result.
- Commit count.
- Timeout count.
- Cancellation count.
- Stale-event count.
- Terminal reason.
- Presentation state.
- E2-attributable source-state mutation count.
- Teardown status.

Do not expose mutable subsystem resource maps.

No persistent diagnostics.

26. Independent readiness oracle

The implementer's oracle must derive expected sets independently from canonical fixture data and approved geometry.

Do not use E2's required-resource lists as the sole expected answer.

Verify:

- Actual attached committed visual mesh.
- Exact collision-body membership in the correct physics world.
- Canonical destination clearance.
- Request identity.
- Deadline.
- Actor state mutation.
- Mission-state preservation.
- Commit count.

Claude-review must additionally write and execute its own independent oracle probe.

The implementer's oracle alone is insufficient.

Negative controls must demonstrate detection of false readiness and stale membership.

27. WS15 — explicit 40-case successful matrix

Exactly 20 FAST_TRAVEL and 20 RESPAWN successful cases are required at minimum.

All cases use 40 or 57 fixtures.

Legend:

- PL = PHONE_LOW.
- PM = PHONE_MED.
- TM = TABLET_MED.
- DH = DESKTOP_HIGH.
- F = fixed LOD.
- A = auto LOD.
- C = cold destination resources.
- W = warm destination resources.
- N = near source-destination pair.
- R = far source-destination pair.
- V = visual readiness first.
- K = collision readiness first.
- B = both already ready or same-frame readiness.
- P1/P2/N1/N2 = approved E2_ destination aliases from Section 8.

All cases retain concurrent source demand.

Cold means the destination-required resource set is not fully resident at request start.

Warm means previously prepared resources are available; ordering cases may use controlled withholding of selected resources.

FAST_TRAVEL

Case| Preset| Count| LOD| Initial| Range| Destination| Order
FT01| PL| 40| F| C| N| P1| V
FT02| PL| 57| A| C| R| N1| K
FT03| PL| 40| A| W| N| P1| B
FT04| PL| 57| F| C| R| N2| V
FT05| PL| 57| A| W| R| N2| B
FT06| PM| 40| A| C| N| N1| K
FT07| PM| 57| F| C| R| P2| V
FT08| PM| 40| F| W| N| N1| B
FT09| PM| 57| A| C| R| P1| K
FT10| PM| 57| F| W| R| P1| B
FT11| TM| 40| F| C| N| P2| V
FT12| TM| 57| A| C| R| N2| K
FT13| TM| 40| A| W| N| P2| B
FT14| TM| 57| F| C| R| N1| V
FT15| TM| 57| A| W| R| N1| B
FT16| DH| 40| A| C| N| N2| K
FT17| DH| 57| F| C| R| P1| V
FT18| DH| 40| F| W| N| N2| B
FT19| DH| 57| A| C| R| P2| K
FT20| DH| 57| F| W| R| P2| B

RESPAWN

Case| Preset| Count| LOD| Initial| Range| Destination| Order
RS01| PL| 40| A| C| N| N1| K
RS02| PL| 57| F| C| R| P1| V
RS03| PL| 40| F| W| N| N1| B
RS04| PL| 57| A| C| R| P2| K
RS05| PL| 57| F| W| R| P2| B
RS06| PM| 40| F| C| N| P1| V
RS07| PM| 57| A| C| R| N2| K
RS08| PM| 40| A| W| N| P1| B
RS09| PM| 57| F| C| R| N1| V
RS10| PM| 57| A| W| R| N1| B
RS11| TM| 40| A| C| N| N2| K
RS12| TM| 57| F| C| R| P2| V
RS13| TM| 40| F| W| N| N2| B
RS14| TM| 57| A| C| R| P1| K
RS15| TM| 57| F| W| R| P1| B
RS16| DH| 40| F| C| N| P2| V
RS17| DH| 57| A| C| R| N1| K
RS18| DH| 40| A| W| N| P2| B
RS19| DH| 57| F| C| R| N2| V
RS20| DH| 57| A| W| R| N2| B

Each case must:

1. Establish and assert its actual initial conditions.
2. Preserve concurrent source-required resources.
3. Verify the intended readiness ordering.
4. Execute the independent oracle immediately before commit.
5. Commit exactly once before 5,000 ms.
6. Verify the correct mutation set.
7. Preserve unrelated mission state.
8. Restore presentation.

Repeated destinations must include actual repeated requests, not merely repeated labels in independent sessions.

Warm cases must prove their warm-resource precondition.

Do not count a case whose declared initial conditions were not achieved.

The exact source coordinates and destination availability must be finalized in the pre-start audit.

If canonical geometry makes a symbolic assignment infeasible, Claude-review must revise that assignment before implementation while preserving every coverage dimension and the 40-case total.

Acceptance:

- FAST_TRAVEL successful commits >= 20.
- RESPAWN successful commits >= 20.
- Total successful commits >= 40.
- Unready commits = 0.
- Duplicate commits = 0.

60/120 fixtures are stress reports only and do not contribute to this minimum.

28. WS16 — explicit timeout matrix

At least 20 deterministic injected timeout cases.

Use the same approved actor and canonical destination definitions.

Case| Request| Injected condition
TO01| FAST_TRAVEL| Visual completion withheld
TO02| RESPAWN| Visual completion withheld
TO03| FAST_TRAVEL| Collision completion withheld
TO04| RESPAWN| Collision completion withheld
TO05| FAST_TRAVEL| Both resource classes withheld
TO06| RESPAWN| Both resource classes withheld
TO07| FAST_TRAVEL| Visual completion after deadline
TO08| RESPAWN| Visual completion after deadline
TO09| FAST_TRAVEL| Collision completion after deadline
TO10| RESPAWN| Collision completion after deadline
TO11| FAST_TRAVEL| Visual readiness lost before commit
TO12| RESPAWN| Visual readiness lost before commit
TO13| FAST_TRAVEL| Collision membership lost before commit
TO14| RESPAWN| Collision membership lost before commit
TO15| FAST_TRAVEL| Final readiness at exactly 5,000 ms
TO16| RESPAWN| Final readiness at exactly 5,000 ms
TO17| FAST_TRAVEL| Scheduling progress delayed past deadline
TO18| RESPAWN| Scheduling progress delayed past deadline
TO19| FAST_TRAVEL| Partial progress and retry without deadline reset
TO20| RESPAWN| Partial progress and retry without deadline reset

Distribute cases across all four supported presets and both fixed/auto modes.

Use an injected monotonic clock.

Withholding through C3 completionDelay or D delayOf must use a large FINITE delay greater than 5,000 ms, or an appropriate fault.

Never use Infinity as D's withholding delay: D treats non-finite delays as zero.

For every timeout case assert all seven outcomes:

1. Commit count = 0.
2. E2-attributable source-position mutation = 0.
3. Mission-state mutation = 0.
4. Presentation restored.
5. Request terminated as TIMED_OUT.
6. E2-owned destination demand released.
7. No stale commit after delayed completion.

Also verify no unauthorized actor recovery-state reset.

Ordinary browser interruption is not a valid injected timeout case.

29. Deterministic regression tests

Preserve all 40 v1.0 regression requirements.

E2-G01: normal-mode structural isolation.

E2-G02: valid activation and invalid flag rejection without changing valid E1 behaviour.

E2-G03: supported presets and fail-closed unsupported presets.

E2-G04: one E1 epoch and no duplicate sessions.

E2-G05: unchanged behaviour without E2.

E2-G06: valid destination identity and geometry.

E2-G07: invalid destination rejection.

E2-G08: legal request state transitions.

E2-G09: unique request generation.

E2-G10: one active request.

E2-G11: valid supersession.

E2-G12: invalid supersession preserves active request.

E2-G13: source-required visual retention.

E2-G14: source-required collision retention.

E2-G15: additive destination demand, including D demand-only isolation from relB/relV, protection and WS13.

E2-G16: independent visual readiness.

E2-G17: actual collision membership readiness across the full 140 m requirement.

E2-G18: valid lower-LOD readiness.

E2-G19: independent OBB spawn-clearance rejection.

E2-G20: destination required-initial priority and shared epoch.

E2-G21: accepted subsystem limits and reconciliation cadence preserved.

E2-G22: 5,000 ms monotonic timeout.

E2-G23: exact deadline boundary.

E2-G24: request-time mission restriction.

E2-G25: commit-time mission restriction.

E2-G26: Site A exception not broadened.

E2-G27: single-use commit authorization.

E2-G28: readiness recheck before commit.

E2-G29: successful FAST_TRAVEL mutation set.

E2-G30: successful RESPAWN mutation set, including distinct recovery-state changes.

E2-G31: timeout preserves source position.

E2-G32: timeout preserves mission state.

E2-G33: presentation restoration on all terminal paths.

E2-G34: at least 100 stale request events.

E2-G35: WS15 successful preparation matrix.

E2-G36: WS16 injected timeout matrix.

E2-G37: independent oracle negative controls.

E2-G38: protected teardown.

E2-G39: repeated requests without sustained resource growth.

E2-G40: frozen sections, production reset functions, save and offline compatibility.

30. Negative controls

Preserve NC01 through NC30.

NC01: allocate E2 resources without valid activation.

NC02: accept an unsupported preset.

NC03: start a second scheduling epoch.

NC04: accept an invalid destination.

NC05: reuse a terminal request identity.

NC06: allow two active requests.

NC07: cancel valid request on invalid replacement.

NC08: remove source-required demand.

NC09: treat queued visual resource as ready.

NC10: treat detached mesh as ready.

NC11: report collision readiness without world membership.

NC12: use replay camera as physical evidence.

NC13: commit into an obstructed destination.

NC14: exceed accepted subsystem limits.

NC15: reset deadline after partial progress.

NC16: commit at or after timeout.

NC17: bypass initial mission restriction.

NC18: bypass final mission restriction.

NC19: broaden Site A exception.

NC20: commit twice.

NC21: commit after readiness is lost.

NC22: mutate source position during preparation.

NC23: mutate mission state on timeout.

NC24: leave fade opaque after failure.

NC25: accept stale request completion.

NC26: release another request's required resources.

NC27: remove protected collision body.

NC28: stop teardown while D remains pending.

NC29: report a timeout as a successful WS15 case.

NC30: modify an unauthorized frozen section.

Each negative control must fail its intended assertion.

NC27 and NC28 may mutate accepted logic only through an authorized bounded section or an isolated mutated test copy.

Never introduce an unauthorized production edit to implement a negative control.

31. Browser integration verification

Use real Three.js and cannon-es where applicable.

Required integration coverage:

- Four supported presets: activation and teardown.
- 40/57 fixture destination preparation.
- 60/120 stress reporting.
- Successful FAST_TRAVEL.
- Successful RESPAWN.
- Injected visual timeout.
- Injected collision timeout.
- Mission restriction change during preparation.
- Supersession.
- Actual attached visual meshes.
- Actual physics-world membership.
- Real approved test car body.
- Presentation restoration.
- Repeated-request cleanup.
- Normal-mode isolation.
- Invalid E2 flag preserving valid E1 behaviour.

Browser success cases use controlled injected timing or an approved margin.

Do not weaken the 5,000 ms coordinator deadline.

WS15/WS16 numerical acceptance counts come from the deterministic Node harness.

Browser runs provide integration evidence, not replacement counts.

32. D-101 interruption governance

C-E2-14 applies.

E2 browser success evidence must not depend on C2b live replay.

Camera replay is not physical evidence.

If any real-time live step is included:

- Rerun once after interruption.
- CI-only INCONCLUSIVE is permitted only under the applicable D-101 conditions after two interrupted attempts.
- Ready and started assertions remain mandatory.
- Cleanup, teardown and save assertions remain mandatory.
- Include a self-test of the verdict decision function.

No automatic new CI exception.

Local runs must retain their mandatory assertions.

Claude-review runs the applicable C3/C4/D/E1 browser regressions on the reviewed head according to accepted decisions.

Interrupted runs do not count toward WS15 or WS16.

33. Gemini Stage 3 independent measurements

C-E2-15 applies.

Claude-review independently reproduces paired BASE versus exact reviewed head measurements.

Normal-mode presets:

- PHONE_LOW.
- TABLET_MED.
- DESKTOP_HIGH.

At least five matched benchmark locations per preset.

Use matched fresh-page loading, identical preset, identical loading state and the accepted benchmark protocol.

Record:

- Raw physics step-time measurements.
- Physics step-time medians.
- PR/BASE median ratios.
- Body counts.
- Shape counts.
- renderer.info.render.calls.
- Applicable deterministic resource counts.
- Control validity.
- Exact BASE and head SHAs.

Acceptance:

- Physics step median ratio <= 1.25.
- Bodies delta = 0.
- Shapes delta = 0.
- renderer.info.render.calls delta = 0.

T-005B's 1.35 ratio is a historical reference only.

Do not substitute it for 1.25.

Active E2 session measurements must be reported separately.

Invalid controls require remeasurement under the accepted protocol.

An unresolved mandatory Stage 3 measurement is not a PASS.

Claude-review must also independently implement and execute its own destination oracle probe using canonical data.

34. Acceptance classifications

HARD_GATE:

- WS15: at least 40 successful commits, 20 per request type.
- WS15: zero unready commits.
- WS16: at least 20 injected timeout cases.
- All seven timeout assertions pass in every case.
- At least 100 stale events with zero stale commits.
- Zero duplicate commits.
- Zero false collision-readiness reports.
- Zero unauthorized source-demand shrinkage.
- Zero destination virtual-observer contamination of D protection or WS13.
- Zero protected-body removals.
- Zero indefinite fade states.
- Accepted subsystem limits preserved.
- Normal-mode structural identity.
- Frozen-section compliance.
- G01 through G40 pass.
- NC01 through NC30 fail their intended assertions.
- Required browser integration passes.
- Stage 3 independent measurement gate passes.
- Claude-review independent oracle probe passes.
- Required CI passes.

REPORT_ONLY:

- Preparation latency distribution.
- Stress success rate.
- 60/120 fixture residency and capacity.
- Peak resident visual resources.
- Peak body and shape counts.
- Shared CPU target overruns.
- Active-session frame times.
- Device FPS.

No provisional production budget becomes binding without explicit Martin approval.

35. File whitelist and size

Production:

- index.html.
- New WE03E2-DESTINATION-READINESS section.
- Authorized C3/D/E1 bounded edits only.

Production ceiling:

350 added plus changed lines, including all bounded edits.

Changed BASE line limits:

- C3 <= 15.
- D <= 20.
- E1 <= 25.

New implementation tests:

- tools/test/we03_e2_destination_readiness_check.mjs
- tools/test/we03_e2_browser_check.py

Combined test ceiling: 1,000 lines.

Checkpoints:

- Production: 175 lines.
- Tests: 600 lines.

Use data-driven matrices to avoid duplicated test logic.

If checkpoint review identifies an overrun, STOP and request the approved sequential split.

No new runtime files.

No implementer edits to:

- sw.js.
- CACHE.
- Binary assets.
- CI workflows.
- Collaboration documents.
- Specifications.
- Accepted tests.
- Frozen-section enforcement tools.

Claude-review's independent verification probe is a separate review deliverable, not Gemini implementation scope.

36. Lock maintenance

C-E2-17 applies.

Claude-review performs the lock-maintenance PR before registration.

Restore bounded-edit enforcement:

- C3: 15 changed BASE lines.
- D: 20 changed BASE lines.
- E1: 25 changed BASE lines.

Pin the accepted base text.

Keep negative self-controls effective on lines not authorized for modification.

Update applicable AUTHORIZED lists in accepted C3/C4/D/E1 tests and allowlists to recognize WE03E2-DESTINATION-READINESS.

Claude-review owns the E2 workflow and CI wiring.

Gemini must not edit these enforcement files.

All other sections remain strictly frozen.

37. Pre-start audit

Before implementation:

1. Confirm D-104 on main. Satisfied at design BASE.
2. Claude-review re-checks this v1.1 against all 18 G0 conditions.
3. Record Martin's explicit specification approval.
4. Record the Gemini Stage 3 governance decisions.
5. Complete the first high-risk task test-completeness assessment.
6. Complete the COLLAB §4.3 per-task gate.
7. Confirm the actual optional hook signatures.
8. Confirm E1 boot and attachment ordering.
9. Confirm demand-retention handover after commit.
10. Complete the exact destination and source-coordinate table.
11. Verify all WS15/WS16 fixture assignments.
12. Confirm actor settings and independent OBB clearance.
13. Confirm the complete per-type mutation sets and exact recovery-state fields.
14. Re-run the A1 reset-path inventory.
15. Confirm production frozen-source checks.
16. Establish the independent paired-measurement protocol.
17. Execute required BASE regressions.
18. Complete Claude-review lock-maintenance PR.
19. Complete task registration.
20. Confirm D-013 protection.
21. Confirm no other active code PR.
22. Supply full latest implementation BASE SHA.

Branch:

gemini/T-018E2-destination-readiness

The design BASE is not the implementation BASE.

No implementation until every required gate is satisfied.

38. Review governance and release

Gemini owns the entire implementation.

Do not delegate part of the implementation to Codex.

One task, one implementer, one code PR.

Claude-review is the only reviewer (Martin's decision).

No additional Codex approval is required.

Claude-review must:

- Review the exact PR head SHA.
- Execute required regressions.
- Execute independent Stage 3 measurements.
- Execute its independent destination oracle.
- Record all findings and review-round outcomes.
- Apply the COLLAB §4.3 two-failed-rounds consequence.

After two failed review rounds, Gemini returns to Stage 2.

Do not bypass this consequence through an informal scope change or reviewer reassignment.

Martin explicitly authorizes merge.

Claude-review owns release, CACHE update, CI verification, frozen-section re-pinning and documentation.

39. Device verification

Class A under D-087.

Device runs are information only.

Suggested devices:

- Galaxy S26 Ultra.
- Galaxy Tab S11.

Record CACHE, preset, resolution scale, FPS cap and observation source.

Do not claim production fast-travel or respawn readiness from isolated E2 tests.

Future F2 device acceptance remains mandatory under its own approved specification.

40. Sequential split fallback

C-E2-16 applies.

No split is authorized initially.

If the 175/600 checkpoints or 350/1,000 ceilings cannot be respected, STOP.

Proposed sequential split:

E2a:

- Request identity.
- State machine.
- Visual and collision demand/readiness.
- Timeout.
- Cancellation.
- Teardown.

E2b:

- FAST_TRAVEL and RESPAWN adapters.
- Complete commit transaction.
- Presentation adapter.
- Mission policy.
- Final integrated WS15/WS16 acceptance.

Each split requires a separate approved specification and sequential PR.

Do not declare E2 complete after E2a.

Do not weaken WS15/WS16 to avoid splitting.

41. Stop conditions

STOP if:

- Required approval or registration is missing.
- Stage 3 pre-start gate is unresolved.
- A second frame epoch is required.
- A destination point enters relB or relV.
- Destination demand affects protection or WS13 accounting.
- Source-required resources can be lost during preparation.
- Actual collision membership cannot be verified.
- Camera replay is required to claim physical readiness.
- D protection must be weakened.
- Production mission or teleport logic must change.
- Commit is possible at or after deadline.
- A stale request can commit.
- A partial commit can be reported as success.
- Failure can leave indefinite fade.
- A frozen section needs unauthorized changes.
- Independent measurements cannot be reproduced.
- Required tests fail.
- Size limits cannot be respected.

Report the blocker instead of expanding scope.

42. Completion definition

T-018E2 is Done only after:

- D-104 predecessor acceptance remains recorded.
- Martin approves the final specification.
- Gemini Stage 3 pre-start gate passes.
- Exact destination and actor tables are finalized.
- Implementation completes within approved scope.
- WS15 and WS16 pass.
- G01–G40 and NC01–NC30 pass their respective verification requirements.
- Claude-review's independent oracle and paired measurements pass.
- Required CI passes.
- Martin authorizes merge.
- Claude-review publishes the release.
- Martin explicitly accepts E2.

Completion does not authorize F1, F2, production-world migration or WE-04 through WE-09.

Appendix A — G0 condition traceability

Condition| Incorporated in
C-E2-1| Sections 0, 2, 37
C-E2-2| Sections 0, 33, 37, 38
C-E2-3| Sections 6, 13, 15, 29
C-E2-4| Sections 6, 13, 14, 16
C-E2-5| Sections 6, 16, 20
C-E2-6| Sections 14, 15
C-E2-7| Sections 20–22
C-E2-8| Sections 17, 27, 28, 31
C-E2-9| Sections 8, 9, 26
C-E2-10| Section 18
C-E2-11| Section 19
C-E2-12| Sections 27–30
C-E2-13| Sections 16, 27, 34
C-E2-14| Sections 31, 32
C-E2-15| Sections 26, 33, 34
C-E2-16| Sections 35, 40
C-E2-17| Sections 36, 37
C-E2-18| Sections 4, 7, 29

END OF SPEC — T-018E2 v1.1 PROPOSED.