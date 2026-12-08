# T-020 Master Spec v1.0 — G0 review (Claude-review), 2026-12-08
Reviewed: ChatGPT "T-020 Master Spec v1.0 - Driving & Living World Renaissance" against main 9206fe19c4c1b6eec3903b55b8a81db2396fee68 (verified = current origin/main). Read-only source inspection of index.html, COLLAB.md, DECISIONS.md, TASKS.md; nothing was run, no measurements.
## Verdict: APPROVE WITH CONDITIONS (M1-M8 below). No implementation authority; Martin's explicit approval of the revised Master is required before registration.

## Findings
1. IDs: T-020 and T-020A..G are unused in TASKS.md, DECISIONS.md, HANDOFF.md and specs/ (latest series is T-019; next decision ID is D-171). Available. Registration assigns D numbers.
2. Independence: nothing in the spec needs C1d, C2, B2/B3, migration or asset admission. One record conflict: D-151 ("roadmap priority shifted to C1; B2/B3/C2 gates unchanged") must be explicitly superseded by Martin for runtime work, otherwise the roadmap has two top priorities. (M1)
3. Already implemented (do not assume missing), index.html at BASE:
   - Player steering is already speed-sensitive and smoothed: `steerSmooth` rates 4/6/20 and `speedFactor = max(0.42, 1 - |v|/78)` (about 8579-8589). A1's "progressively reduce steering at high speed" is partly present; A1 must be scoped as measured gaps, not as a new feature. (M2)
   - Traffic route AI already has look-ahead steering, curvature-based speed, stopping for a vehicle or on-foot player ahead via `trafficBlocks`, and stuck recovery after 5 s (about 8403-8470). C1/C2 are partly present.
   - Traffic lights are VISUAL ONLY: `updateTrafficLights` changes lamp colour (7273-7293) and `updateRouteAI` never reads `CITY.lightPhase`. Signal compliance (C3) is genuinely new behaviour and is the riskiest traffic item (queues, deadlocks, population invariants).
   - Camera has four modes (near, far, hood, bird; `CAMERA_CONFIG` ~2055, `updateCameraAndLights` 9464) with T-003B/C tuning; NPC animation is already skipped beyond `QUALITY_CONFIG.npcDrawDist` (9022-9024), so "distance-based NPC update scheduling" overlaps existing behaviour.
4. Source boundaries and WE-03: the frozen WE-03 sections are the BEGIN/END blocks at about 12433-15630 (A2 diag through E2); vehicle, traffic, pedestrian and camera code is at about 7273-10470, so there is no source overlap for A-D. E/F can touch the render loop (12646-12660, `recordFps`) and resource lifecycle; each child spec must list exact ranges, and the pinned frozen-section integrity checks stay mandatory.
5. Shared vehicle class: `RealisticRaycastVehicle` (7824) is used by the player, traffic (`isAI`) and police, and the DRIFT mission reads `steerInput` (~8624). Tuning suspension/grip/brake parameters can change traffic and police behaviour and mission scoring. A2/A3 must separate player-only parameters from shared ones, and require traffic, police and mission regression. A1/A2/A3 is a practical split only with this rule. (M3)
6. Routing (COLLAB 155): physics feel and traffic/police AI tuning default to Codex. T-020C to Claude-impl is allowed only with Martin's explicit choice and a recorded routing reason; the cross-model reviewer for it must also be chosen. T-020D to Gemini Stage 3 is acceptable under the section 4.3 gate (Gemini has run Stage 3 tasks, e.g. T-018E2/F1/F2). (M4)
7. Thresholds and feasibility:
   - >=30 FPS on S26 Ultra / Tab S11: no on-device average was ever reported (D-030) and the device runs were skipped (D-120). Headless SwiftShader is not usable for FPS (D-125: 3-7 s per frame on the Gemini VM). A device baseline captured by Martin with `?fps=1` is a prerequisite for any FPS acceptance. (M5)
   - Median physics step ratio <=1.10, >=5 matched pairs, draw-call non-increase: consistent with COLLAB lines 130-131 and feasible headless. Note a step-time ratio does not measure handling quality; A/B/C/D need separate scripted behaviour metrics and Martin's device feel acceptance. (M6)
   - 30-minute session (G): cannot be a headless run; it is a device session by Martin with frozen resource tolerances. (M7)
8. Minimum baseline for a complete T-020A1 spec (no new audit series): exact BASE; the player-car handling code path and its consumers (grep-level call graph for steering, throttle, brake, reset, nitro, mission DRIFT); a scripted straight/slalom/brake test at fixed speeds recorded as steering angle, yaw rate and stopping distance for each car archetype in headless physics; player-only versus shared parameter list; device `?fps=1` baseline from Martin on both devices; the existing AGENTS.md checks plus traffic/collision regression. No further audit is needed.
9. Asset isolation, save compatibility, PWA and regression: confirmed. Add that `sw.js` and CACHE are never touched by implementers and that every release bumps CACHE only by Claude-review, and that tuning must not add new `vh_save` keys.

## Required Master changes
M1. Add: Martin records that T-020 runtime work supersedes the D-151 priority; C1d/C2 stay paused.
M2. Replace "do not assume missing" with an explicit gap list per child (items in finding 3 listed as already present or visual-only); A1 scope = measured gaps only.
M3. Add the shared-class rule (player-only vs shared parameters; traffic, police and mission regression for A2/A3).
M4. Record the routing reason for T-020C (Claude-impl) and have Martin choose its cross-model reviewer, or route it to Codex by default.
M5. Add the device baseline prerequisite (Martin, `?fps=1`, presets and scenarios frozen) before any FPS acceptance; state that headless FPS is never evidence.
M6. Add per-child scripted behaviour metrics plus Martin's device feel acceptance for A and B (driving feel is subjective).
M7. State that the 30-minute session is a Martin device session; tolerances frozen in the child spec.
M8. Keep the 300-600 line allowance as G0-subject only; C3 and E/F likely need splitting; each child states its own cap and no reserve without prior written decision.

## Decisions needed from Martin
(a) Supersede D-151 priority for T-020. (b) Implementer for T-020C (Claude-impl as written, or Codex default) and its reviewer. (c) Whether registration of the umbrella proceeds now with A1 first. (d) Who captures the device baseline and when. (e) Acceptance method for driving feel (subjective, on device). (f) Confirm Living City (B) comes only after A is accepted.
