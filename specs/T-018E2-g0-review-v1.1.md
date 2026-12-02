# T-018E2 G0 re-check of spec v1.1 (Claude-review)

Spec: `specs/T-018E2-spec-v1.1.md` (PROPOSED, design BASE `5eff74a`). Re-checked against `specs/T-018E2-g0-review-v1.0.md` (C-E2-1..18) and the source at `5eff74a` (C3 `reconcile`/`observe`, D `observe`/`reconcile`/`isReady`, E1 `frame`/`teardown`/boot).

## Verdict: APPROVE WITH CONDITIONS

All 18 v1.0 conditions are incorporated correctly (traceability in Appendix A holds). Counted from the text: 40 G, 30 NC, WS15 = 20 FAST_TRAVEL + 20 RESPAWN (all four presets 5+5, fixed/auto, N/R, C/W, V/K/B, four destinations, 40/57 only), WS16 = 20 cases each asserting the seven outcomes plus no recovery reset. Eight clarifications are binding addenda to v1.1 (G0 conditions rank above the spec, v1.1 §1). With them no v1.2 is needed.

## The 18 requested checks
| # | Check | Result |
|---|---|---|
| 1 | D demand enters reconcile only | Pass (§6, §13, §15, G15, stop condition). See V5 for dist/extent semantics. |
| 2 | C3 ids join req/desired/retained, C-E9 kept | Pass (§6, §16). `s.req` exists only in predictive mode; fine because E2 requires E1. |
| 3 | E1 only epoch, D then C3 then E2 | Pass (§16). See V2 (exception isolation). |
| 4 | No forced reconcile, no timer | Pass (§6, §16, §17). |
| 5 | 140 m entry / 180 m retention | Pass (§15). |
| 6 | Preset D12 / 300 m | Pass (§14). |
| 7 | Mutation sets synchronous, complete, single-use | Pass in principle (§20-22); field list incomplete, see V4. |
| 8 | RESPAWN distinct recovery resets | Field names deferred; fixed in V4. |
| 9 | Timeout wins at `now >= start + 5,000` | Pass (§17, TO15/16). |
| 10 | WS15 20 + 20 | Pass (§27). Pre-start must verify feasibility per case. |
| 11 | WS16 20 + seven assertions | Pass (§28); preset/LOD distribution missing, see V7. |
| 12 | Finite delay, never Infinity | Pass (§28). |
| 13 | NC01..NC30 present | Pass (§30). |
| 14 | Paired measurements | Pass (§33): 3 presets x >= 5 locations, ratio <= 1.25, zero deltas, 1.35 not substituted. |
| 15 | Claude's own oracle | Pass (§26, §33, §34). |
| 16 | 350/1,000, 175/600 | Pass (§35). |
| 17 | Lock maintenance before registration | Pass (§36, §37 item 18-19). |
| 18 | Invalid E2 flag leaves E1 unchanged | Pass (§7, G02). |

## Binding addenda (found by the source audit)
- **V1 (observer identity; the real gap in §13).** C3 follows `getPlayerPosition` (boot: `vh.getActivePosition()`), not the E2 test actor; D follows every non-static body, so D sees the actor but C3 does not. After a commit C3's observer would still be at the real player, would drop the destination ids from retained and evict them. Resolution: in an E2 session E1 supplies C3 (and its own prediction observer) with `getPlayerPosition` = the E2 test actor's position, inside E1 edit category 1. Source visual demand then means the actor's position. After commit E2 keeps releasing only its own demand; handover is complete because the actor is the observer at the destination. E1's prediction sees the jump as a `SPEED` reset (already accepted behaviour). G0 re-check at the pre-start audit that this fits the 25 changed lines.
- **V2 (exception isolation).** E1's frame wraps everything in one try/catch that tears the whole E1 session down on any throw. The E2 post-execution callback must catch its own errors and move the request to FAILED (presentation restored, demand released, no commit); it must never throw into E1's frame. Add a G-test and NC for it (inside G08/G33 and the NC budget; no new IDs).
- **V3 (lazy hooks, one attach point).** E1 boots and starts C3/D before the E2 section loads, so the two env hooks passed at creation must be lazy closures over one E1-owned provider slot; E2 attaches through one E1 attach point (hooks, post-execution callback, teardown delegate). All inside the 25 changed lines; attach must fail closed if E1 is not RUNNING.
- **V4 (mutation sets).** Common arrival set, in this order and all-or-nothing: validate all fields; set `position`, `previousPosition`, `interpolatedPosition`; zero `velocity`, `angularVelocity`, `force`, `torque`; set `quaternion` (upright, destination heading); `aabbNeedsUpdate = true`; `wakeUp()`. No edits to `world.contacts` or D state. Test-adapter recovery fields (test actor object, not production): `actor.state.recoveryPending` and `actor.state.overturned`, both booleans. RESPAWN sets both to `false`; FAST_TRAVEL leaves both unchanged. G29/G30 start from `true,true` so the difference is observable. No production field is touched.
- **V5 (D semantics).** Destination points follow the same extent early-continue as bodies (`E`); `rec.dist` becomes the minimum over bodies and destination points; the WS13 miss loop and `relB/relV` are untouched by construction, and G15 asserts D's `invalidObservations`, `readinessMisses`, protection counters and `relB` length are identical with and without a pending destination.
- **V6 (browser clock).** `start()`/request accepts an injected `clock` for deadline evaluation in browser tests (as E1's `env.clock`); production deadline stays 5,000 ms. Default is E1's clock.
- **V7 (WS16 distribution).** Claude fixes in the pre-start audit the 20-case table (request type x injected condition x preset x LOD) so all four presets and both fixed/auto occur at least twice each.
- **V8 (record).** v1.1 is stored at `specs/T-018E2-spec-v1.1.md`; these addenda and the pre-start table are part of the approved task text.

## Pre-start items still open (Claude-review)
Destination and source coordinate table with near/far numbers and clearance (§8, §27); per-case fixture availability; WS16 table (V7); A1 reset-path inventory re-run (two `teleportTo` callers: line 9315 and `fastTravelTo`); hook signatures and E1 attach point (V1/V3); post-commit handover (V1); independent paired-measurement protocol; BASE regressions; lock-maintenance PR (bounded mode C3 15 / D 20 / E1 25, AUTHORIZED lists, E2 workflow); registration; D-013; no other active code PR.

## Next
Martin approves spec v1.1 together with V1..V8. Then Claude-review does the pre-start audit, lock-maintenance PR and registration PR and hands the exact BASE SHA to Gemini. Nothing is registered or authorized by this document.
