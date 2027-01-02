

2026-12-02: T-018E2 approved (D-105): Gemini Stage 3, Claude-review only, spec v1.1 + V1..V8, pre-start audit done, locks re-opened in bounded mode (C3 15 / D 20 / E1 25), we03-e2.yml. Waiting for the lock-maintenance + registration PR merge, then the Gemini handoff.
2026-12-02: T-018E1 accepted ("驗收", D-104) on CACHE vh-2026-12-02-01 (release #206, main 2a2507c). Class A: device run information only. Next: T-018E2 needs a ChatGPT spec and a Claude-review G0 review first; not authorized.
2026-12-02: T-018E1 merged (#205, Claude-impl, head 23e5dde; Claude-review + Codex APPROVED the same SHA after F1 (class by requirement; start order) and F2 (D-101 rerun; readiness mandatory)) and released: CACHE vh-2026-12-02-01, we03-e1.yml, C3/D/E1 frozen (D-103). Waiting for Martin's 驗收.
2026-12-01: T-018E1 G0 approved (D-102): Claude-impl, class A, E1 drives D then C3 via injected frame callbacks, WS14 visual deadline = preset D12, E1 live steps under D-101, 450/1200 lines.
2026-12-01: D-101: CI live replay steps (C3/C4) report INCONCLUSIVE on GitHub runners after two interrupted attempts; Claude-review runs them locally on every reviewed head.
2026-12-01: T-018D accepted ("驗收", D-100). Open: CI live real-time replay steps (C3/C4) still flaky on GitHub runners, decision pending. Next: T-018E1 is registered only when its own spec is approved.
2026-12-01: T-018D merged (#199, Claude-impl, head 21562fe; Claude-review + Codex APPROVED after F1 (three rounds) and F2) and released: CACHE vh-2026-12-01-03, we03-d.yml, D frozen (D-099). Waiting for Martin's 驗收.
2026-12-01: T-018D G0 approved (D-098): Claude-impl, class A (own frame callback, no game-loop edit), 120 stress-only vs the 32-body budget, 500/1200 lines. Lock PR authorizes the D section.
2026-12-01: T-018C4 accepted ("驗收", D-097). Next: T-018D is registered only when its own spec is approved.
2026-12-01: T-018C4 merged (#194, Claude-impl, head fad06a3; Codex + Claude-review APPROVED after F1 and P1) and released: CACHE vh-2026-12-01-02, we03-c4.yml, live-step rerun on INTERRUPTED, C3/C4 frozen (D-096). Waiting for Martin's 驗收.
2026-12-01: T-018C4 G0 approved (D-095): Claude-impl, class A, 4 presets run / 7 fail closed, projected size deferred, 450/1000 lines. Lock PR authorizes C4 and freezes C3 in bounded-edit mode.
2026-12-01: T-018C3 accepted ("驗收", D-094). Next: T-018C4 is registered only when its spec is approved.
2026-12-01: T-018C3 merged (#189, Claude-impl, head 39bfd6d; Codex + Claude-review APPROVED after R1/R2 fix) and released: CACHE vh-2026-12-01-01, we03-c3.yml CI (D-093). Waiting for Martin's 驗收.
2026-11-30: T-018C3 G0 approved (D-092): Claude-impl, class A (no game-loop hook), C1 notes closed, 550/1000 lines. Lock PR adds C3 to all locks and freezes accepted sections.
2026-12-02: T-018E2 merged (#211, Gemini Stage 3, head 7d1ef91, Claude-review APPROVED in round 1) and released: CACHE vh-2026-12-02-02, frozen check re-pinned at ae16590 (C3, D, E1, E2 strict), D-106. Waiting for Martin's 驗收.
2026-12-02: T-018E2 accepted by Martin (驗收, 2026-12-02 14:17) after #211 (ae16590) and release #212 (0088ecc, CACHE vh-2026-12-02-02) (D-107). T-018F1/F2, production migration and WE-04..WE-09 not authorized.
2026-12-02: T-018F1 G0: v1.0 APPROVE WITH CONDITIONS; v1.1 re-check APPROVE WITH CONDITIONS (B1..B10, `specs/T-018F1-g0-review-v1.1.md`). Martin approved C-F1-5 waiver (D-108) and the spec with B1..B10 (D-109). Next: Claude pre-start audit and F1a registration; no implementation yet.
2026-12-02: T-018F1a pre-start audit done and registered (D-110): F1-R02 constructible, NC06/07/10/12/16 feasible, E2 subprocess needs fetch-depth 0, we03-f1a.yml added. Waiting for Martin's 登記 and the Gemini handoff.
2026-12-02: T-018F1a merged (#216, Gemini Stage 3, head b588371, 598acbc; round 1 CHANGES REQUESTED, round 2 APPROVED), D-111. No release (runtime identical). Waiting for Martin's 驗收; F1b not yet authorized.
2026-12-02: T-018F1a accepted by Martin (D-112). T-018F1b pre-start audit done and registered (D-113): probes on save stabilization, offline hosting, fixed LOD, console health; we03-f1b.yml added (we03-f1a.yml excludes the browser file). Waiting for Gemini handoff with the exact BASE.
2026-12-03: T-018F1b merged (#220, Gemini Stage 3, head e6de369, 78071c7; round 1 CHANGES REQUESTED for silent retries, round 2 APPROVED), D-114. No release (runtime identical). Waiting for Martin's 驗收; F2 not authorized.
2026-12-03: T-018F1b accepted by Martin (驗收, 08:37) after #220 (78071c7) and #221 (886d736), D-115. T-018F1 complete; F2 not authorized.
2026-12-03: T-018F2 spec v1.1 + R-A1..R-A7 approved by Martin (D-116). Pre-start audit done and registered (D-117): BASE 0f756eb is the A2 commit; SWEEP_AND_CYCLE feasible only at 113 m/s (A-1); CI identity per workflow; matrices frozen. Waiting for Martin's merge of #223 (docs only), then the Gemini F2-A handoff with the exact SHA.
2026-12-03: T-018F2 A-1 conditionally approved by Martin; supplemental verification PASS (13/13 S05 cells at 113 m/s, max tReady 24.13 s, min margin 5.87 s; A2 collection method fixed; teardown wait >= 150 s for 120). Waiting for Martin's merge of #223.
2026-12-03: Martin authorized the merge of #223 (D-118) and accepted F-6 and the A2 method. F-6 discrepancy resolved (wallTd includes the sweep; teardown 65.3 s). Next: merge after CI on the final revision, then the Gemini F2-A handoff.
2026-12-04: T-018F2 F2-A archive received by chunks and verified (sha256 + 369 files), F2-B complete (D-119): static 48/48, A-VIS 8/8, dynamic 15/15, B8 in band, mutations 9/9, G2 routes reachable. Gemini numbers recomputed from raw. Next: Martin F2-C (18 device runs) after the Claude route card; budget proposal awaits Martin.
2026-12-04: Martin skipped F2-C (D-120): 18 device runs NOT_RUN; two informal screenshots (PHONE_MED cap 0 Avg 64.0; TABLET_LOW cap 30 Avg 30.0) kept as non-conforming context. Next: Martin decides final F2 / WE-03 acceptance and any M4 benefit-reference handling; nothing else authorized.
2026-12-04: T-018F2 and WE-03 ACCEPTED by Martin (驗收, D-121). Open notes: device runs NOT_RUN, combined benefit PENDING_EVIDENCE, M4 not ruled. No release needed (runtime and sw.js unchanged). Next step needs a new Martin decision; nothing else authorized.
2026-12-04: WE-04 master and WE-04A1 G0 (APPROVE WITH CONDITIONS C1-C15) done; Martin approved both (D-122); T-019 / T-019A1 registered, pre-start PASS with gated items. Next: docs PR merge, then the English Gemini A1 Stage 1 handoff with the exact SHA.
2026-12-04: T-019A1 ACCEPTED by Martin (驗收, D-123). Stages 1-3 verified independently; Stage 2 Rev 1 defects (silent ELEV_RING skip, under-reported convex overlaps, missing B3 overlaps) fixed in Rev 2. Open notes: R04 shares are rule-table artefacts, R05 top 3 mechanical, archive hash message stale. Evidence in `specs/we04/a1/`. Next step needs a new Martin decision; A2 and later nodes not authorized.
2026-12-04: WE-04A2 G0 done (APPROVE WITH CONDITIONS A2-C1..C12); Martin approved spec, conditions, limits and waiver (D-124); T-019A2 registered, pre-start PASS with gated items. D-123 erratum: six assumed presets, not seven. Next: docs PR merge, then the English Gemini A2 Stage 1 handoff with the exact SHA.
2026-12-05: T-019A2 Stages 1-3 delivered and independently verified by Claude-review (Stage 1 Rev 2, Stage 2 Rev 3, Stage 3; evidence `specs/we04/a2/`). Stage 3 headless window revised 120 -> 30 frames by Martin (D-125). Open notes: dynamic counts non-deterministic across hosts (UR-A2-024), three white OCEAN-noon screenshots (UR-A2-025), 11 license items block C1, NC-A1-07/08/09 not re-run. T-019A2 ACCEPTED by Martin (驗收, 2026-12-05, D-125); authorizes only PROPOSING B1; B1/C1 PRs, canonical layout, asset import, CACHE, budget promotion not authorized.
2026-12-05: T-019B1 registered (D-126; G0 B1-C1..C10; spec v1.1; limits 600/500/600/1,700; Codex scratch-only no-PR delivery exception; B1-specific waiver). Pre-start PASS; Q1/Q2/Q3 OPEN; Codex not started (needs merged docs PR, BASE handoff and the verified Stage 1 archive).
2026-12-05: T-019B1 Stage Q delivered by Codex and verified by Claude-review (55 pairs/173 conflicts recomputed, matrix neutral); line-audit gap accepted as recorded gap (D-127). Q1/Q2/Q3 OPEN; D/V not authorized.
2026-12-05: T-019B1 Q1/Q2/Q3 decided by Martin (D-128: H-C, C-C, Q3 DEFER); policy only, UR-A2-015/016 unresolved. Next: spec v1.2 addendum on what 'substantive approved Q1 policy' means for freeze scope; Stage D not authorized.
2026-12-05: T-019B1 spec v1.2 addendum approved by Martin (D-129): contract-only freeze, empty migration scope, UR-A2-015/016 and Q3 unresolved. Next: merge docs PR, then Claude issues the Stage D handoff (BASE, formatter, both archive hashes).
2026-12-06: T-019B1 Stage D delivered by Codex and verified by Claude-review (D-130); Stage V released by Martin. Contract-only; UR-A2-015/016 and Q3 unresolved; migration scope empty.
2026-12-06: T-019B1 Stage V attempt 1 FAIL (V-F01 schema dispatch, V-F02 602/600); packaging of existing evidence allowed as recorded breach; Rev 2 path A chosen (D-131).
2026-12-07: T-019B1 Stage D Rev 2 and Stage V Rev 2 verified by Claude-review (D-132); V-F01/V-F02 closed; B1-09 still needs Claude private sample; final acceptance not decided.
2026-12-07: T-019B1 B1-09 independent sample passed (D-133); all gates PASS at Claude-review level; waiting for Martin acceptance decision.
2026-12-07: T-019B1 accepted by Martin as contract-only (D-134). B2 BLOCKED; B2/B3/C1 not authorized; no runtime change.
2026-12-07: T-019B1.5 G0 APPROVE WITH CONDITIONS (v1.0, then v1.1 with conditions A-C); Martin approved v1.1 (D-135), Master roadmap amended (D-136), archive-only delivery exception (D-137). Pre-start PASS WITH GATED ITEMS; universe narrowed to 12 CITY_ORIGINAL; registered, not started.
2026-12-07: T-019B1.5 P1 archive reviewed by Claude-review (APPROVE WITH CONDITIONS): 65=12+53 reproduced, M06/M04 BLOCKED, 498 lines, breaches recorded; EARLY_STOP/EMPTY accepted as audit result (D-138). Codex archive review pending.
2026-12-07: COLLAB v3.8 (D-139): Gemini added as selectable cross-model reviewer for Claude-impl tasks; Martin approved.
2026-12-07: T-019B1.5 closed with Martin's acceptance of the negative audit result (D-140); TASKS status updated.
2026-12-07: T-019B1.6 G0 APPROVE WITH CONDITIONS (v1.0, then v1.1), preflight C2-C6 done (9 sites, 11/11 presets reached, Gemini capability PASS); Martin approved the six registration decisions (D-141..D-146); registered, not started, P1-only.
2026-12-07: T-019B1.6 pre-start freeze done (D-147): 9 observer sites verified (strip recovers BASE), schema/IDs, environment and terminal predicate, calibration commands, line counter, P1 estimate 457/492 of 500; handoffs drafted. Next: merge the freeze PR, fill the BASE commit, Martin releases P1.
2026-12-07: T-019B1.6 P1 executor archive reviewed by Claude-review (specs/we04/b1_6/p1_review.md): EARLY_STOP confirmed (R01 BLOCKED, R03 INCONCLUSIVE, trace incomplete, cap 575/500); freeze/estimate defects recorded; Gemini review and Martin's decision pending.
2026-12-07: Martin chose B (D-148): one revised P1 attempt; Claude-review preparing the revision, not released.
2026-12-07: T-019B1.6 revision v2 for P1 attempt 2 prepared (revision_v2_P1_attempt2.md): same 9 sites with extended payloads (44 lines, first seed resolved on PHONE_LOW and DESKTOP_HIGH), source-defined dynamic exclusion (C/C 8/8, v2 vs control 6/6), line accounting (attempt 2 about 295 new lines, cumulative about 2,140 of 2,400). Awaiting Martin's approval and cap reading (X).
2026-12-07: Martin approved revision v2 and cap reading X (D-149); P1 attempt 2 released after the exact-BASE handoff.
2026-12-07: T-019B1.6 P1 attempt 2 reviewed (p1_attempt2_review.md): EARLY_STOP confirmed (R01/R02/R04 PASS, R03 INCONCLUSIVE due to a PHONE_LOW terminal-predicate flaw in the freeze, 7 of 9 trace edges, cumulative 987/2,400). Martin decides: A close negative (D-148 default) or C one more attempt.
2026-12-07: Martin chose A (D-150): T-019B1.6 closed as a negative result after two EARLY_STOP attempts; migration_ready_object_ids=[] stands.
2026-12-07: T-019C1 spec v1.1 approved by Martin and registered (D-151..D-158; G0 `WE-04C1-g0-review-v1.0.md` conditions A-L, confirmation `WE-04C1-g0-rereview-v1.1.md`). Only C1a eligible; pre-start (B, C, I, J, L) and archive confirmation pending, nothing released.
2026-12-07: T-019C1 pre-start audit done (D-159): Claude-review items PASS (archive Rev 3 verified, ledger = B1.6 ledger, 22/22 regression, retrieval plan 32, counter tested); 8 of 11 blockers byte-bound to three.js r160; C1a estimate 340-430 vs cap 400. Gated: archive to Claude-impl and Gemini, reachability and Gemini probes, C1a freeze, Martin release.
2026-12-07: T-019C1 source pack v1 built and Gemini-cross-checked (D-160): 27 documents, 24/27 MATCH (3 WAF/dynamic). Findings: Michelle and ferrari license UNKNOWN; cars traced to Sketchfab by slug (Porsche CC BY-SA 4.0; Lexus and Ford CC BY-NC-SA 4.0, game-derived), not byte-bound, uncredited. C1a still not released.
2026-12-07: T-019C1 C1a freeze recorded (D-161): closed schemas, dispatch, assertion catalog, 11 synthetic fixtures (11/11 pass on the independent oracle), real-data ceilings, 102-path external oracle, sample-seed commitment. C1a not released; next: exact-BASE handoffs, archive hash reports, Martin's explicit release.
2026-12-07: T-019C1 C1a RELEASED by Martin (D-162) at BASE 7d1681e. Step 0 PASS for Claude-impl and Gemini. Next: Claude-impl executes (scratch-only, archive delivery), then Gemini and fresh Claude-review verify the same archive; Martin decides on the result.
2026-12-08: T-019C1 C1a delivered, reviewed by Claude-review and Gemini, accepted by Martin with reviewer errata (D-163, `specs/we04/c1/c1a/`). Gemini found Tailwind (css/app.css) and NVIDIA (FXAAShader.js) notices the executor missed; Draco promotions overturned; line cap exceeded and disclosed (566-641 vs 510). Next: Claude-review prepares C1b freeze only after Martin's separate release; nothing cleared.
2026-12-08: T-019C1 C1b approved by Martin to proceed to freeze in restricted policy-only mode (D-164). Execution is not released; Claude-review freezes C1b first.
2026-12-08: T-019C1 C1b freeze recorded (D-165, `specs/we04/c1/freeze/c1b/`): closed schemas, derivation rules, 15 fixtures and a reference bundle pass the independent oracle. Next: exact-BASE handoffs (zh Claude-impl, en Gemini), Step 0 reports, Martin's explicit release.
2026-12-08: T-019C1 C1b released (D-166, supplements 1-3), delivered, reviewed by Claude-review and Gemini and accepted by Martin (D-167, `specs/we04/c1/c1b/`): 104 files, 17 prototypes, 293 edges, 1,122 usage rows, storage 93/102/104; policy-only, nothing cleared; 589 of 650 lines. C1c/d not authorized.
2026-12-08: T-019C1 C1c freeze recorded (D-168, `specs/we04/c1/freeze/c1c/`): closed schemas, 43-field standard registry, 54 planning slots, assertion catalog and 35 fixtures pass the independent oracle. Next: exact-BASE handoffs (zh Claude-impl, en Gemini), Step 0 reports, Martin's explicit release.
2026-12-08: T-019C1 C1c refrozen before release (D-169, `specs/we04/c1/freeze/c1c/c1c_freeze.md` section 11): 50-field registry, reuse status binding, new assertions, 92 fixtures in ten files pass the oracle. Next: supplement for Claude-impl and Gemini, re-run Step 0 confirmations, Martin release.
2026-12-08: T-019C1 C1c delivered, reviewed by Claude-review and Gemini and accepted by Martin (D-170, `specs/we04/c1/c1c/`): policy proposal with 50 fields and 54 planning slots, nothing cleared; 367 of 370 lines (70-line reserve draw, 20 left). C1d not authorized.
2026-12-08: T-020 Driving & Living World Renaissance registered as a series umbrella (D-171/D-172, `specs/T-020-spec-v1.1.md`, G0 review and confirmation with G1/G2); no child authorized; C1d paused.
2026-12-08: T-020A1 registered (D-173, `specs/T-020A1-spec-v1.0.md` with G0 conditions A1-C1..C7); nothing authorized; S0 awaits method addendum and Martin authorization.
2026-12-08: T-020A1-S0 authorized (D-174) with Claude-impl as implementer under the S0 method addendum; nothing else authorized.
2026-12-08: T-020A1-S0 accepted (D-175): NO_CHANGE for steering law, G05 accepted as existing, top-speed yaw finding noted for T-020A2; S1 not opened.
2026-12-08: T-020A2 registered (D-176, spec v1.0 with G0 conditions A2-C1..C8, Gemini cross-model reviewer); nothing authorized; S0 awaits method addendum and Martin authorization.
2026-12-08: T-020A2-S0 authorized (D-177) under the S0 method addendum; nothing else authorized.
2026-12-08: T-020A2-S0 accepted (D-178): READY_FOR_SCOPE_REVIEW for the player neutral-brake candidate only; S1 not opened; S0b not yet decided.
2026-12-08: T-020A2-S0b authorized (D-179) under the S0b method addendum (extra 500-line test-only envelope); nothing else authorized.
2026-12-09: T-020A2-S0b accepted (D-180): SCOPE_NEEDS_DESIGN; neutral brake refuted, rear grip x1.25 effective with cornering cost; MONSTER brake pitch-over separate; no S1 scope.
2026-12-09: T-020A2 Spec v1.1 registered (D-181) with G0 conditions A2v11-C1..C6; S0c method addendum next; nothing authorized.
2026-12-09: T-020A2-S0c authorized (D-182), implementer Gemini, 500-line test-only envelope; nothing else authorized.
2026-12-09: T-020A2-S0c accepted (D-183): READY_FOR_SCOPE_REVIEW, survivors V_B1_1.10-1.25; direction and S0d order not decided; no S1 scope.
2026-12-09: Direction A (V_B1_1.10) chosen (D-184); T-020A2a scope proposal drafted, not frozen; nothing authorized.
2026-12-09: S0d to be done first with Gemini (D-185); S0d method addendum drafted; awaiting Martin's authorization; nothing authorized.
2026-12-09: T-020A2-S0d authorized (D-186), implementer Gemini, 300-line test-only envelope; nothing else authorized.
2026-12-09: T-020A2-S0d accepted (D-187): READY_FOR_SCOPE_REVIEW; path not decided; nothing authorized.
2026-12-09: Path C chosen (D-188); combined T-020A2a+b scope drafted for ChatGPT G0; nothing authorized.
2026-12-09: D-189: ChatGPT writes the T-020A2a+b spec (v1.2) from Claude-review's brief; my scope file is an evidence digest; nothing authorized.
2026-12-09: T-020A2 Spec v1.2 G0 done (D-190): APPROVE WITH CONDITIONS A2v12-C1..C8; nothing authorized.
2026-12-09: D-191: Spec v1.2 envelope about 750 test lines, release-based candidate delivery, baselines before release; C2-C4 and authorization pending.
2026-12-09: Spec v1.3 G0 confirmed with conditions A2v13-C1..C4 and execution manifest (D-192); nothing authorized.
2026-12-09: Spec v1.3 registered (D-193), delivery Y; awaiting Martin's 授權; nothing authorized.
2026-12-09: T-020A2 combined task authorized (D-194), implementer Gemini; nothing else authorized.
2026-12-09: Device baseline method amended to three fixed parked spots (D-195).
2026-12-09: T-020A2 combined task authorized under Spec v1.4 (D-198), implementer Gemini; nothing else authorized.
2026-12-09: T-020A2ab PR #289 independently reviewed: code PASS (D-199); WE-03 locks maintained; not merged, not released.
2026-12-09: T-020A2a+T-020A2b released as CACHE vh-2026-12-09-01 (D-200), device FPS baseline waived for this task; awaiting Martin's hand-feel acceptance on S26 Ultra and Tab S11.
2026-12-09: T-020A2a+T-020A2b ACCEPTED by Martin (D-201); T-020A2 Done.
2026-12-09: T-020A3 Spec v1.0 G0 reviewed (D-202): approve with conditions; nothing authorized.
2026-12-09: T-020A3 closed ACCEPT_EXISTING by Martin (D-203); no S0, no runtime change.
2026-12-09: T-020B1 Spec v1.0 G0 reviewed (D-204): approve with conditions; nothing authorized.
2026-12-09: T-020B1 closed ACCEPT_EXISTING by Martin (D-205); no S0, no runtime change.
2026-12-09: T-020B2 Spec v1.0 G0 reviewed (D-206): approve with conditions; nothing authorized.
2026-12-09: T-020B2 closed ACCEPT_EXISTING (D-207); #296/#297 merged; nothing authorized.
2026-12-09: T-020C1 Spec v1.0 G0 reviewed (D-208): approve with conditions; nothing authorized.
2026-12-09: Martin approved T-020C1 S0 plan (D-209); not authorized.
2026-12-09: T-020C1 S0 authorized (D-210); handoff to Claude-impl issued.
2026-12-09: T-020C1 S0 report reviewed (D-211): conditional accept; ring-only G05 candidate; nothing authorized.
2026-12-09: T-020C1 S0 accepted (D-212) after independent trace recomputation; ring-only G05 candidate; nothing authorized.
2026-12-09: Martin chose to fix the ring AI lane problem (D-213); ChatGPT to write the S1 spec; nothing authorized.
2026-12-09: T-020C1 S1 Spec G0 reviewed (D-214): approve with conditions; preflight addendum written; nothing authorized.
2026-12-09: T-020C1 S1 preflight authorized (D-215); Claude-impl handoff issued.
2026-12-09: T-020C1 S1 preflight reviewed (D-216): FAIL for the general rule; ring benefit confirmed; options ring-only or ACCEPT_EXISTING.
2026-12-09: Martin chose the ring-only repair (D-217); ChatGPT to write the ring-only spec; nothing authorized.
2026-12-09: T-020C1 ring-only S1 spec G0 reviewed (D-218): approve with conditions; rerun addendum written; nothing authorized.
2026-12-09: ring rerun reviewed (D-219): PASS, hunk frozen; WE-03 outside-section locks need forward mapping before the code PR.
2026-12-09: D-220 device baseline waiver for T-020C1 S1 only.
2026-12-09: D-221 S1 authorized; WE-03 lock mapping for the C1 hunk prepared and verified.
2026-12-10: PR #312 merged (D-222); CI wiring for t020c1_ring_check added; release pending Martin's authorization.
2026-12-10: T-020C1 S1 released, CACHE vh-2026-12-10-01 (D-223); revert branch prepared.
2026-12-10: T-020C1 S1 device check normal; closed (D-224).
2026-12-10: T-020C2 spec G0 reviewed (D-225): approve with conditions, S0 only; nothing authorized.
2026-12-10: T-020C2 S0 (Codex scratch) independently verified and accepted (D-226).
2026-12-10: T-020C2 S1 spec G0 reviewed (D-227): approve with conditions, scratch Stage P only; Gemini evidence check VERIFIED WITH NOTES; nothing authorized.
2026-12-10: T-020C2 S1 Stage P1 (Codex scratch) FAIL (D-228): range-only repair cannot pass; brake deadband coupling found; Martin to decide ACCEPT_EXISTING or redesign.
2026-12-10: Martin chose ACCEPT_EXISTING for T-020C2 (D-229); T-020C2 closed.
2026-12-10: T-020C3 spec G0 reviewed (D-230): approve with conditions, S0a static inventory only; nothing authorized.
2026-12-10: T-020C3 S0a accepted (D-231): SCOPE_NEEDS_DESIGN; lights are visual only, no stop line/binding, brake coasting blocks a hold at red; Martin to decide.
2026-12-10: Martin chose to PARK T-020C3 (keep for later, not closed).
2026-12-10: T-020C4 spec G0-reviewed and registered PROPOSED (D-232): S0a static inventory only; implementer Codex.
2026-12-10: T-020C4 S0a accepted (D-233): no defect confirmed; PARK recommended.
2026-12-10: Martin chose PARK for T-020C4 (D-233).
2026-12-10: T-020D1 spec G0-reviewed (D-234): source-only; no defect worth a change; Martin to decide.
2026-12-10: NCR-0 + G-B amendment G0-reviewed (D-235): approve with conditions; v1.1 needed; nothing registered.
2026-12-10: NCR v1.1 G0 re-review (D-236): approve; awaiting Martin approval of both texts.
2026-12-10: Martin deferred T-020D1 (kept, not closed); approved NCR v1.1 texts (decision D-237 at adoption).
2026-12-10: NCR G-B amendment v1.1 adopted (D-237); T-021 umbrella registered; NCR-0 text approved but not registered.
2026-12-10: NCR-0 registered as T-021A (D-238), PROPOSED, not authorized.
2026-12-10: T-021A S0a executed and accepted (D-239): readiness BLOCKED (valid); inventory verified; Martin disposition pending.
2026-12-10: NCR-0 S0b v1.1 and NCR-PROBE v1.1 (Codex conditional operator, CAP-C) G0-reviewed (D-240): approve with conditions; S0b registered PROPOSED; URL list v2 frozen; retrieval awaits 授權.
2026-12-10: Martin approved S0b v1.1 registration and omitted the extra reviewer for CAP-C (D-241); retrieval awaits 授權.
2026-12-10: T-021A S0b executed (D-242): 5 retrievals, readiness BLOCKED (valid); D1 core assets CC0; gaps rig licence, Codex terms, operational proof; Martin disposition pending.
2026-12-10: NCR-CAP-C registered PROPOSED (D-243); allowlist frozen (4 hosts); Codex Cloud settings read (internet off, preset on); awaits Martin settings action + 授權.
2026-12-10: CAP-C environment amendment (D-244): isolated env impossible (one env per repo); temporary edit of Martin-Hsu with restore approved; nothing saved or changed yet.
2026-12-10: CAP-C Stage 1 executed, accepted INCONCLUSIVE (D-245): BASE equivalent, Blender 4.3.2 preinstalled, network BLOCKED; allowlist v1.1 refrozen (no hosts); Stage 2 awaits 批准 and 授權.
2026-12-10: NCR-CAP-C Stage 2 executed and accepted (D-246): PASS with caveats; fixture bytes transferred and independently reopened; Probe A still unregistered.
2026-12-10: Codex network settings restored; MPFB delivery route 1 chosen (network probe N1 registered PROPOSED, D-247).
2026-12-10: N1 done (no task network); route 3 chosen (D-248): separate Claude-impl + mandatory Gemini review for MPFB A1; nothing authorized.
2026-12-10: G1/G3 follow-up URL list v3 frozen PROPOSED (D-249); retrieval awaits 授權.
2026-12-10: G1/G3 follow-up executed (D-250): MPFB 2.0.16 GPL-3.0-or-later; assets CC0 generally; rig not named; G1 open, G3 partial, G8 new.
2026-12-10: A1 (route 3) registered PROPOSED (D-251); A1-0 read-only first, refreeze before A1-1; nothing authorized.
2026-12-10: A1-0 accepted (D-252): extensions host blocked, GitHub route proposed for read-only listing (A1-0b); first attempt invalid (ran in Codex).
2026-12-10: A1-0b accepted (D-253): GitHub route closed; extensions.blender.org allowed in Claude Code web env Default by Martin's approval; A1-0c PROPOSED.
2026-12-10: A1-0c accepted (D-254): MPFB 2.0.18 on extensions.blender.org; pin approved; A1-1 PROPOSED.
2026-12-10: A1-1 INCONCLUSIVE accepted (D-255): acquisition and hashes OK, enable step failed on wrong operator name; A1-2 (offline) PROPOSED.
2026-12-10: A1-2 INVALID, A1 CLOSED INCONCLUSIVE (D-256); licence sweep to be done by Claude-review on Martin's zip copy.
2026-12-11: MPFB 2.0.18 licence sweep recorded (D-257): base mesh and rig weights CC0 in-package; targets, skeleton definitions, textures, icons unlabelled; G1 open.
2026-12-11: NCR-MPFB-ENABLE spec G0 APPROVE WITH CONDITIONS and registered PROPOSED (D-258); D-242 arithmetic corrected.
2026-12-11: NCR-MPFB-ENABLE run plan frozen (D-259): dry-run on dummy extension passed, Gemini no blocker.
2026-12-11: NCR-MPFB-ENABLE run reported and reviewed (D-260): enable evidence positive, exit 139, verdict INCONCLUSIVE; Gemini concurs; no retry.
2026-12-11: Martin chose A after D-260; NCR-MIN-HUMAN G0 APPROVE WITH CONDITIONS, Stage R PROPOSED, Stage H conditional (D-261).
2026-12-11: NCR-MIN-HUMAN Stage R complete (D-262): create_human dependencies mostly unlabelled; Stage H BLOCKED as specified.
2026-12-12: NCR-RIGHTS-RESOLVE spec G0 APPROVE WITH CONDITIONS, stored not registered (D-263).
2026-12-12: NCR-RIGHTS-RESOLVE registered PROPOSED after Martin's approval of text and 3+1 allowance (D-264); not authorized.
2026-12-12: NCR-RIGHTS-RESOLVE freeze incomplete (D-265): no version binding for MPFB 2.0.18 in retained evidence; options A/B/C to Martin.
2026-12-12: NCR-RIGHTS-RESOLVE v1.1 G0 APPROVE WITH CONDITIONS, stored not adopted (D-266).
2026-12-12: NCR-RIGHTS-RESOLVE v1.1 adopted (D-267); next FREEZE-0, no retrieval.
2026-12-12: NCR-RIGHTS-RESOLVE FREEZE-0 list a frozen (D-268); no retrieval; awaiting Gemini review/waiver and Martin approval.
2026-12-12: Gemini reviewed list a; list a2 frozen with its two clarifications (D-269); no retrieval.
2026-12-12: NCR-RIGHTS-RESOLVE VB01 run: 403 from egress proxy; task closed BLOCKED (D-270).
2026-12-13: COLLAB v3.9 approved and registered (D-271): chat interfaces out; spec review only for high-risk tasks.
2026-12-13: MPFB 2.0.18 official licence checked (D-272): bundled data CC0; installed files match the tag; production still BLOCKED.
2026-12-13: character licence block lifted (D-273) for MPFB characters produced with Claude; production still needs a spec and authorization.
2026-12-13: T-022 registered and authorized (D-274), implementer Codex; WE-03 outside locks allow the T022-SITE-A-V2 block.
2026-12-13: T-022 spec v1.3 (D-275) after Codex stop report on PR #365; Codex may resume.
2026-12-13: T-022 released behind ?house=1 (D-276): PR #365 (Codex) merged after Claude-review ACCEPT; CACHE vh-2026-12-13-01; T-022 test wired into CI.
2026-12-13: T-023 city buildings v2 spec v1.0 stored for Antigravity G0 review (D-277); not registered.
2026-12-13: T-023 spec v1.1 after Antigravity G0 REVISE on v1.0 (D-278); prototype reworked (desktop buffers 122 -> 10 MiB); for re-review.
2026-12-13: T-023 spec v1.2 after Antigravity G0 REVISE on v1.1 (D-279); install-after design, blockers unchanged; for re-review.
2026-12-13: T-023 spec v1.3 after Antigravity G0 REVISE on v1.2 (D-280); per-triangle hiding with remnants, districts from game data; for re-review.
2026-12-13: T-023 spec v1.4 final after Antigravity G0 APPROVE WITH CONDITIONS on v1.3 (D-281); conditions folded in; awaiting Martin approval.
2026-12-13: T-023 approved and registered (D-282), implementer Codex on `codex/T-023-city-v2`; WE-03 locks allow the `T023-CITY-INSTALL` block.
2026-12-13: T-023 Codex stop (PR #369, T-022 timing on a slow runner) resolved (D-283): timing budgets judged on GitHub CI (T-022 reference median 82 ms); T-023 CI workflow added; Codex resumes on PR #369.
2026-12-14: T-023 reviewed (local t023 check, we03 c3/c4 PASS) and merged (#369, c26db00); released off by default, CACHE vh-2026-12-14-01 (D-284).
2026-12-14: Martin phone-tested `?city=1` (smooth enough; buildings too rough). T-024 City v3 spec v1.0-v1.2 (Antigravity G0 REVISE, then APPROVE WITH CONDITIONS); approved and registered (D-285), implementer Codex.
2026-12-14: cloud handoff written (`specs/CLOUD-HANDOFF-2026-12-14.md`); PR #369 review and release move to a cloud session.
2026-12-14: T-025 Blender kit S0-S4 done by Codex (PR #381), Claude-review ACCEPT, merged bd5536f, released CACHE vh-2026-12-14-02 (D-291). Also this session: world plan, T-026 atlas (#378), art direction v0.1 (D-290), T-024 closed (D-288).
2026-12-15: World layout v0.2 + 3D preview (#398), Vista Hills roads (#399), connected streets/varied blocks (#400) merged after Martin's preview reviews. Martin chose flag-first for World 2 (D-297); T-032 contract draft + S0 prompt written; T-031 spec C5/C6 added.
2026-12-15: T-031 reviewed (CI 11/11, local C3/C4 PASS, own day/night captures) and merged (#401); awaiting Martin's phone check before release.
2026-12-15: T-031 released (CACHE vh-2026-12-15-01, D-298) after Martin's phone night-drive videos; two known issues deferred to World 2.
2026-12-15: T-032 S0 reviewed and merged (#404); Claude's own collider check; spec v1.0 written.
2026-12-15: Antigravity G0 REVISE on T-032 v1.0 (main protection PASS 21:18 Taipei); spec v1.1 written folding B1-B10.
2026-12-15: Antigravity re-check on T-032 v1.1: APPROVE WITH CONDITIONS (main protection PASS 21:45 Taipei); spec v1.2 folds C1-C4.
2026-12-15: Martin approved T-032 spec v1.2 (D-301); L1 S1 prompt handed to Codex.
2026-12-15: T-032 L1 S1 reviewed with independent ray/chunk checks and merged (#409); H-W2 implementer set to Codex; H-W2 spec started.
2026-12-15: Antigravity G0 on H-W2 spec: v0.1 REVISE (B1-B6), v0.2 APPROVE WITH CONDITIONS; spec v1.0 folds C1-C2; Martin approved spec and lock mechanism (D-303); Codex prompt ready.
2026-12-15: H-W2 accepted (C4 criterion amended, two lock exceptions), merged #414, workflow t032-hw2.yml wired, CACHE vh-2026-12-16-01.
2026-12-16: H-W2 phone test OK; T-033 v1.0 approved as master plan (D-306); L1 S2 spec v0.1 (mountain reshape) written.
2026-12-16: Antigravity re-check on L1 S2 v0.2: APPROVE WITH CONDITIONS (protection PASS 09:04); v1.0 folds C1-C3; Martin approved (D-307); S2a-0 prompt ready.
2026-12-16: S2a-0 mountain prototypes all fail gates; flank-first S2a-0b authorized (D-308).
2026-12-16: implementer split plan for World 2 / T-033 recorded in TASKS (Codex about 16 h, Gemini about 30 h, Claude Code about 8.5 h).
2026-12-16: S2a-0b failed gates, stepped-block look; Martin approved 12 % mountain grade; spec v1.0 s9 amendment and S2a-0c prompt written (D-309).
2026-12-16: S2a-0c (#426) failed gates; diagnosis checked on its polyline (deck 30-60 m below cone, uneven radial progress); S2a-0d prompt written (D-310).
2026-12-16: S2a-0d (#428) reviewed; entry climbs 12 % on flat plain (verified on D3 polyline); S2a-0e prompt written (D-311).
2026-12-16: S2a-0e (#430) reviewed; method changed to road-built band surface (checked on E2 polyline); spec s9.1 + S2a-0f prompt (D-312).
2026-12-16: S2a-0f (#432) reviewed; three station inconsistencies verified; S2a-0g prompt written (D-313).
2026-12-16: S2a-0g (#434) reviewed; S2a-0h prompt written (D-314).
2026-12-16: Mount Cresta prototype finished by Claude (all gates pass); spec s9.2 and S2a-1 Codex prompt written (D-315).
2026-12-16: S2a-1 (#438) reviewed, fix verified, merged; released vh-2026-12-16-02 (D-316).
2026-12-16: Martin phone-tested Mount Cresta (vh-2026-12-16-02): FPS normal, no fall-through (D-317).
2026-12-16: S2b Codex prompt written (clipmap rings, material, sun/camera callback, minimap coast).
2026-12-16: D-318: Claude makes small review fixes directly (Codex quota).
2026-12-16: S2b (#442) reviewed (2 rounds), D-318 fix applied, merged; released vh-2026-12-16-03 (D-319).
2026-12-17: blank World 2 on phone after vh-2026-12-16-03 reproduced and fixed (D-320); vh-2026-12-17-01.
2026-12-17: Martin phone-tested S2b: display and FPS normal (D-321).
2026-12-17: S2c Codex prompt written; river and below-sea-level facts measured on the released terrain.
2026-12-17: S2c prompt re-targeted from Codex to Gemini (D-322), s9.3 added.
2026-12-17: Gemini S2c audit verified; river redesigned as draped ribbons, sea unmasked (D-323); city-mask inversion in base.js recorded, not fixed.
2026-12-17: Gemini S2c (#447) reviewed, merged and released vh-2026-12-17-02 (D-324); water tests wired into t032-hw2.yml.
2026-12-17: S2c phone-tested OK; Martin asked for a bigger map; S2e design (#449) and Claude-impl S2e-1 prompt written (D-325).
2026-12-17: S2e-1 enlarge island (#451) reviewed, fixed (D-326), merged and released vh-2026-12-17-03.
2026-12-17: S2e-1 phone-tested OK; Martin asked for a more realistic, flowing river; S2c-2 prompt written for Claude-impl.
2026-12-18: S2c-2 river look and flow (#454) reviewed, merged and released vh-2026-12-18-01 (D-327).
2026-12-18: S2c-2 phone-tested: first half good; lagoon has no flow, minimap shows only a small part of the river, Martin wants water depth/sinking. S2c-3 prompt written.
2026-12-18: S2c-3 lagoon flow/depth look (#457) reviewed with sand-look fix, merged and released vh-2026-12-18-02 (D-328).
2026-12-18: S2c-3 phone-tested OK (lagoon reads as water). S2c-4 water depth physics and colour prompt written (D-329).
2026-12-18: S2c-4 water depth physics and realistic sea colour (#460) reviewed with colour fix, merged and released vh-2026-12-18-03 (D-330).
2026-12-18: S2c-4 phone-tested OK. S2e-2 relief prototype built and checked in the real game; Claude-impl prompt written (D-331).
2026-12-18: S2e-2 relief preview page tools/world_preview/island.html (current vs new terrain, 16 m heightmaps from relief_proto.mjs).
2026-12-18: merged island layout v0.3 (D-333): world.html preview with old v0.2 layout + airport, South Bay city, Bayside, lighthouse, estates, farmland, wilds; relief prototype and S2e-2 prompt updated.
2026-12-18: island shrunk to 13.9 km2 (D-335), world.html rearranged, S2e-2 prompt updated.
2026-12-18: S2e-2 handed to Codex (D-336); prompt specs/T-032-L1S2e2-codex-prompt.md.
2026-12-18: S2e-2 relief + smaller island (#465) reviewed with cliff fix, merged and released vh-2026-12-18-04 (D-337).
2026-12-18: S2e-2 released and phone-tested (terrain and FPS fine; Martin asked why bays/river mouth show water: they are sea). S2e-3 river 2 water prompt written (D-338).
2026-12-19: S2e-3 river 2 + bay water (#468) reviewed, CI job added, merged and released vh-2026-12-19-01 (D-339).
2026-12-19: S2e-3 phone-tested; fill plan in the preview (#470); L2a spec (#471) and L2a-1 Codex prompt (#472); Codex stopped on missing TASKS entry and old-island endpoints, amendment 1 written (D-340).
2026-12-19: L2a-1 roads (#474) reviewed, CI job roads added, merged and released vh-2026-12-19-02 (D-341).
2026-12-19: vh-2026-12-19-02 phone-tested (roads, FPS fine); Martin wants wider, realistic roads; L2a-2 part A prompt written (D-342).
2026-12-21: C4 leak gate in `t032-l1s1.yml` changed to the D-305 rule (#492, D-353); 4 CI runs, 16 terrain jobs, 0 failures.
2026-12-22: T-032 TB2 black frames in towns fixed (#507, D-361), released vh-2026-12-21-08; Martin's A/B (no town clean, townfx=63 still black) pointed at geometry, not shading.
2026-12-22: T-032 L3-2 (#511, D-363) released vh-2026-12-21-10: Northgate and Knoll; 14 of 15 towns.
2026-12-22: T-032 L3a-1 CBD demo block (#514, D-364) released vh-2026-12-21-11.
2026-12-22: T-032 L3a-2 whole downtown behind `?cbd=1` (#517, D-365) released vh-2026-12-22-01; phone test pending.
2026-12-22: vh-2026-12-22-01 phone-tested (TABLET_MED 60 fps, 101 calls, 329k tris): good; fixes (floating parts, parks, outskirts and wealthy district, traffic lights, classic busy centre) in the L3a-3 prompt; L3b next: a much wider river, the south-bank city and waterfront promenades; bridges are designed after the south city is built (L3c, Martin 2026-12-22). Discuss the south city design direction with Martin before writing the L3b prompt.
2026-12-23: T-032 L3a-3 downtown city life (#520, D-366) released vh-2026-12-23-01; phone test pending.
2026-12-23: L3a-4 (north city polish) and L3b (wide river, European south bank, phase 1) Claude-impl prompts written (D-367).
2026-12-23: T-032 L3a-4 north city polish (#523, D-368) released vh-2026-12-23-02; phone test pending.
2026-12-23: vh-2026-12-23-02 phone-tested by Martin, no problems. L3b split into L3b-1 (river) and L3b-2 (south city), prompts written (D-369).
2026-12-23: T-034 sky prompt written after a prototype in real game frames (D-370, `specs/T-034-ref/`).
2026-12-23: T-035-1 bay city prompt written after approved concept pictures (D-371).
2026-12-23: T-032 L3b-1 great river (#527, D-372) released vh-2026-12-23-03; phone test pending.
2026-12-23: T-032 L3b-1 phone-tested OK. T-034 World 2 sky (#529, D-373) released vh-2026-12-23-04; phone test pending.
2026-12-23: T-034 sky phone-tested OK. T-035-1 bay city (#532, D-374) released vh-2026-12-23-05; phone test pending.
2026-12-24: T-035-1 phone-tested OK. Bay boats turned along the quay (D-375), release vh-2026-12-24-01. Prompts: T-036 shops (new), L3b-2 south city (updated, may start).
2026-12-24: L3b-2 prompt updated to sketch v3 (D-376).
2026-12-24: T-036 shops (#538, D-378) released vh-2026-12-24-02; phone test pending.
2026-12-24: T-036 vh-2026-12-24-02 phone-tested OK by Martin. 27-round shops cost gate (PHONE_MED) PASS: downtown worst 1.050, overall 1.047; bay fullest street within 1.05, median 1.046 (limit 1.05); the 1.06 of the 9-round run (D-378) was noise.
2026-12-24: T-037 resort town (#539, D-379) released vh-2026-12-24-03; phone test pending.
2026-12-24: T-037 vh-2026-12-24-03 phone-tested OK by Martin.
2026-12-24: T-032 L3b-2 south city (#536, D-382) released vh-2026-12-24-04; phone test pending.
2026-12-24: T-038 new world as default (#546, D-383) released vh-2026-12-24-05; phone test pending.
2026-12-25: T-032 L3b-2 (vh-2026-12-24-04) phone-tested OK by Martin.
2026-12-25: T-039-1 Tokyo city (#547, D-384) released vh-2026-12-25-01; phone test pending.
2026-12-25: T-039-1 phone-tested by Martin (picture quality noted); Tokyo joins the default world, released vh-2026-12-25-02 (D-385).
2026-12-25: T-041 people spec written (D-387); player avatar chosen by Martin.
2026-12-25: T-042 cars spec written (D-388); coupe and patrol car samples approved by Martin.
2026-12-25: T-043 game controller spec approved (D-390).
2026-12-25: T-041-1 reviewed (C3/C4 live PASS, all CI green), merged #553 and released vh-2026-12-25-03 (D-389).
2026-12-25: T-044 jump spec approved (D-391); implementer Antigravity.
2026-12-25: reviewed #555 and #556, fixed the box cars on the island (D-392), merged both and released vh-2026-12-25-04. Martin's phone test of the hero (vh-2026-12-25-03) passed.
2026-12-25: T-045 forest highway spec written (D-393).
2026-12-25: merged #558 (gamepad) and #562 (west city in the default world), released vh-2026-12-25-05 (D-394). #558 needed one test-harness fix (town_check waits for the player car model before its paired measurements).
2026-12-26: reviewed and merged #565 (T-045 stage 1, forest highway), released vh-2026-12-26-01 (D-396). Martin's phone test of the west-coast city passed.
2026-12-26: reviewed, merged and released #568 and #570 (vh-2026-12-26-02, D-398); fleet sheet approved.
2026-12-26: reviewed, merged and released #574 (forest signs) and #572 (pedestrians behind ?people=1), vh-2026-12-26-03 (D-399).
2026-12-26: reviewed, merged and released #575 (north coast port behind ?north=1), vh-2026-12-26-04 (D-401).
2026-12-26: reviewed, merged and released #576 (T-044 jump), vh-2026-12-26-05 (D-403). Density request (GTA level) posted on #579.
2026-12-27: reviewed, merged and released #579, #584, #585 (+#586), vh-2026-12-27-01 (D-405).
2026-12-27: T-051 spec written and approved (D-406).
2026-12-27: released vh-2026-12-27-02: people, west quarter, north coast and forest on by default; in-car crowd and headlight fixes (D-407).
2026-12-27: released vh-2026-12-27-03: more pedestrians, seen farther, peopled ahead of the car (D-408).
2026-12-27: T-052 spec written and approved (D-409).
2026-12-27: released vh-2026-12-27-04: pedestrians seen farther ahead (D-410).
2026-12-27: released vh-2026-12-27-05: Palm Harbour stage 1 behind ?east=1, offline pedestrians fixed (D-411).
2026-12-27: released vh-2026-12-27-06: uptown, vineyards and brook park behind ?uptown=1 (D-412).
2026-12-27: the owner's phone test of -05 passed; vh-2026-12-27-07: Palm Harbour on by default (D-413).
2026-12-27: released vh-2026-12-27-08: Golden Shore beach and sea behind ?coast=1 (D-414).
2026-12-27: the owner's phone test of -06 passed; vh-2026-12-27-09: uptown on by default (D-415).
2026-12-27: released vh-2026-12-27-10: upstream river water as the great river (D-416).
2026-12-27: the owner's phone tests passed; vh-2026-12-27-11: the beach on by default (D-417).
2026-12-28: released vh-2026-12-28-12: new map behind ?map2=1 and the other shores behind ?shores=1 (D-418).
2026-12-28: released vh-2026-12-28-13: pedestrian routes (T-054) and the light interface behind ?ui2=1 (T-056) (D-419).
2026-12-28: the owner's phone test passed; vh-2026-12-28-14: light interface and new map on by default (D-420).
2026-12-28: released vh-2026-12-28-15: pedestrian bodies (?bodies=1) and the mountain road (?hill=1) (D-421).
2026-12-28: released vh-2026-12-28-16: downhill speed fix (D-422).
2026-12-29: released vh-2026-12-29-01: mountain road gates and worker flags behind the service worker (#616, D-423).
2026-12-29: released vh-2026-12-29-02: castle, cable car and summit (#618, D-424).
2026-12-29: released vh-2026-12-29-03: fountain water and cabin interior (#620, D-425).
2026-12-29: released vh-2026-12-29-04: coast highway and lions (#622, D-426).
2026-12-29: released vh-2026-12-29-05: mountain and coast highway on by default (D-427).
2026-12-30: released vh-2026-12-30-01: castle interior (#626, D-428).
2026-12-30: released vh-2026-12-30-02: castle interior on by default (D-429).
2026-12-30: T-059 desert spec and concept pictures (D-430).
2026-12-30: T-060 theme park spec and concept pictures (D-431).
2026-12-30: released vh-2026-12-30-03: northwest desert stage A behind ?desert=1 (#632, D-432).
2026-12-30: released vh-2026-12-30-04: desert stage A fixes (#635, D-433).
2026-12-31: released vh-2026-12-31-01: desert on by default (D-434).
2026-12-31: released vh-2026-12-31-02: Starlight Park stage A behind ?park=1 (#634, D-435).
2026-12-31: T-060 stage A2 spec (castle, lands, water, night show), D-436.
2026-12-31: #640 merged and released as vh-2026-12-31-03 (D-437).
2026-12-31: #643 merged and released as vh-2026-12-31-04 (D-438).
2027-01-01: #642 merged and released as vh-2027-01-01-01 (D-439).
2027-01-01: Tokyo link roads fixed and released as vh-2027-01-01-02 (D-440).
2027-01-01: #648 merged and released as vh-2027-01-01-03 (D-441).
2027-01-02: #650 merged and released as vh-2027-01-02-01 (D-442).
