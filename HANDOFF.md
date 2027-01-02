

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
2026-12-02: T-018F1 spec v1.1 + B1..B10 approved (D-108 waiver, D-109). Split F1a (Node, 1,050 lines) then F1b (browser, 600 lines), Gemini Stage 3. Next: Claude pre-start audit (B10 probes, interface audit) and F1a registration PR; F1b only after F1a acceptance.
2026-12-02: T-018F1a registered (D-110), Gemini Stage 3, files we03_f1_cases.json / stress_check.mjs / report_check.mjs (<= 1,050 lines), CI we03-f1a.yml (integrity JSON via F1_INTEGRITY_JSON). F1b waits for F1a acceptance.
2026-12-02: T-018F1a merged (#216 -> 598acbc, D-111): tools/test/we03_f1_cases.json, we03_f1_stress_check.mjs, we03_f1_report_check.mjs, CI we03-f1a.yml; run locally with F1_INTEGRITY_JSON. Next: Martin 驗收 F1a, then Claude pre-start audit and registration of F1b (browser, we03_f1_browser_check.py <= 600).
2026-12-02: T-018F1a ACCEPTED (D-112). T-018F1b registered (D-113): Gemini Stage 3, only `tools/test/we03_f1_browser_check.py` (<= 600), branch `gemini/T-018F1b-browser-regression`, addenda C1..C9 in `specs/T-018F1b-prestart-audit-v1.0.md`, CI `we03-f1b.yml`. Review: run the script locally with F1_INTEGRITY_JSON (plus F1a runner) on every reviewed head.
2026-12-03: T-018F1b merged (#220 -> 78071c7, D-114): tools/test/we03_f1_browser_check.py (full F1 report, run locally with F1_INTEGRITY_JSON; ~3-4 min sequential), CI we03-f1b.yml. Next: Martin 驗收 F1b; F2 and WE-04..WE-09 not authorized.
2026-12-03: T-018F1b ACCEPTED (D-115); T-018F1 (F1a+F1b) complete. Next step needs a new Martin decision (F2 spec / WE-04); nothing authorized.
2026-12-03: T-018F2 registered (D-117) after spec approval (D-116). Next: Martin merges the docs PR #223; Claude then issues the English Gemini F2-A handoff with the exact SHA. F2-B follows Gemini; F2-C only after the driven-route proof. Nothing else authorized.
2026-12-04: T-018F2 F2-A verified and F2-B done (D-119; `specs/we03/f2/`). Open: F2-C device runs (18, A2 method), budget decision, M4 benefit reference, final F2/WE-03 acceptance (Martin only).
2026-12-04: T-018F2 F2-C skipped by Martin (D-120); device FPS/B4 NOT_RUN, combined benefit PENDING_EVIDENCE, budget proposal unpromoted. Waiting for Martin's explicit F2/WE-03 decision.
2026-12-04: T-018F2 and WE-03 ACCEPTED (D-121). Open: combined benefit PENDING_EVIDENCE, M4 unruled, device runs NOT_RUN. WE-04..WE-09, production migration, budget promotion not authorized.
2026-12-04: T-019 (WE-04 umbrella) and T-019A1 registered (D-122); Gemini not started (needs merged docs PR + handoff SHA). Building production A/B/C unselected. A2 and later nodes not authorized.
2026-12-04: T-019A1 ACCEPTED (D-123); evidence `specs/we04/a1/`. R04 shares are not 70/30 evidence (rule table needs design review); R05 top 3 mechanical. A2 and later nodes, building A/B/C choice, production migration, budget promotion not authorized.
2026-12-04: T-019A2 registered (D-124, G0 A2-C1..C12; limits 1,100/800/800; waiver only while runtime byte-identical); Gemini not started (needs merged docs PR + handoff SHA). B1/C1 and later nodes not authorized.
2026-12-05: T-019A2 Stages 1-3 delivered and independently verified by Claude-review (Stage 1 Rev 2, Stage 2 Rev 3, Stage 3; evidence `specs/we04/a2/`). Stage 3 headless window revised 120 -> 30 frames by Martin (D-125). Open notes: dynamic counts non-deterministic across hosts (UR-A2-024), three white OCEAN-noon screenshots (UR-A2-025), 11 license items block C1, NC-A1-07/08/09 not re-run. T-019A2 ACCEPTED by Martin (驗收, 2026-12-05, D-125); authorizes only PROPOSING B1; B1/C1 PRs, canonical layout, asset import, CACHE, budget promotion not authorized.
2026-12-05: T-019B1 registered (D-126), not started; B2/B3/C1 not authorized. Next: merge registration PR, Claude issues exact BASE handoff, Martin supplies Stage 1 archive to Codex.
2026-12-05: T-019B1 Stage Q verified (D-127); next is Martin's Q1/Q2 decision (Claude prepares a plain-language brief); Stage D/V not authorized.
2026-12-05: T-019B1 D-128 recorded (Q1=H-C, Q2=C-C, Q3=DEFER). Pending: ChatGPT v1.2 addendum on freeze scope, then Claude confirmation and Martin approval before Stage D.
2026-12-05: T-019B1 v1.2 addendum approved (D-129). Stage D not started; waits for docs PR merge and Claude's Codex handoff.
2026-12-06: T-019B1 Stage D confirmed (D-130); Stage V released to Codex; B2/B3/C1 not authorized.
2026-12-06: T-019B1 Stage V attempt 1 FAIL (D-131); waiting for Codex partial archive, then Claude issues Stage D Rev 2 and Stage V Rev 2 handoffs.
2026-12-07: T-019B1 D/V Rev 2 verified (D-132). B1-09 sample passed (D-133). Remaining: Martin decides contract-only acceptance and disposes of recorded cap breaches; B2/B3/C1 not authorized.
2026-12-07: T-019B1 ACCEPTED contract-only (D-134). Next candidates need a new Martin decision: B2 gate prerequisites (UR-A2-015/016, Q3) before any B2 spec; nothing authorized now.
2026-12-07: T-019B1.5 registered (D-135/136/137), not started; Claude-impl scratch-only, Codex archive review. Next: merge registration PR, Claude issues exact-BASE handoffs (Chinese for Claude-impl, English for Codex), Martin supplies the four archives to both. B2/B3/C1 not authorized.
2026-12-07: T-019B1.5 P1 reviewed (D-138, specs/we04/b1_5/p1_review.md): EARLY_STOP/EMPTY, nothing migration-ready. Next: Codex archive review of the same bytes; Martin decides whether to open any follow-up evidence task. B2/B3/C1 not authorized.
2026-12-07: COLLAB v3.8 (D-139): for Implementer: Claude, Martin picks Codex or Gemini as cross-model reviewer per task; T-019B1.5 reviewer stays Codex (D-137).
2026-12-07: T-019B1.5 closed (D-140): EARLY_STOP/EMPTY accepted. T-019B1.6 v1.1 G0 APPROVE WITH CONDITIONS (4 errata: noise floor 2x<0.10, reviewer-owned diagnostic harness outside executor cap, spoof reachability for 11 presets, D-140); Gemini capability test (C6) PASS: 5/5 archives, headless Chrome + __VH, hud_check, hashes unchanged. Not registered; preflight C2-C5 next.
2026-12-07: T-019B1.6 registered (D-141..D-146), not started. Next: after the registration PR is merged Claude-review freezes the gated items and issues the exact-BASE P1 handoff to Claude-impl; Gemini reviews. P2-P4 not released. T-019B1.5 closed (D-140).
2026-12-07: T-019B1.6 freeze complete (D-147) under specs/we04/b1_6/; P1 handoff (Chinese, Claude-impl) and Gemini review message (English) drafted with a BASE placeholder. After merge, fill the BASE and issue only on Martin's word.
2026-12-07: T-019B1.6 P1 reviewed (p1_review.md): negative checkpoint. Open: Martin chooses A (close negative) or B (G0 revision, one more P1); Gemini review not yet run. P2-P4 not released.
2026-12-07: P1 attempt 2 revision proposed (specs/we04/b1_6/revision_v2_P1_attempt2.md, handoff_P1_attempt2_claude_impl.md with BASE placeholder). Not released: needs Martin's approval of the revision and of cap reading X. Gemini review of attempt 1 not run.
2026-12-07: P1 attempt 2 reviewed: negative checkpoint. Open: Martin chooses A (close T-019B1.6 negative) or C (override D-148, one more narrow attempt plus cap decision). Gemini review not run. P2-P4 not released.
2026-12-07: T-019B1.6 CLOSED negative (D-150). No P2-P4. Next direction needs a new Martin decision (and a new G0 if a spec).
2026-12-07: T-019C1 registered (D-151..D-158), spec `specs/WE-04C1-spec-v1.1.md`. Next: Claude-review pre-start (source reachability per role, retrieval-count plan, real line estimate, Node-only regression list, archive availability and transport); Martin must confirm he holds the original A2 Stage 2 Rev 3 archive (47,216 B). Then exact-BASE C1a handoff and Martin's explicit release. B2/B3/C2/C3, asset import/removal, runtime change, CACHE, release not authorized.
2026-12-07: T-019C1 pre-start audit recorded (D-159). Next: Martin pastes the probes (`specs/we04/c1/freeze/probe_gemini_capability_en.md`, `probe_claude_impl_reach.md`) with the Rev 3 page to Gemini and Claude-impl and returns results; Claude-review then freezes C1a schemas and fixtures, writes the exact-BASE handoffs, Martin releases C1a.
2026-12-07: T-019C1 source pack v1 recorded (D-160), archive sha256 56e60b8c...27ab kept outside the repo. Next: Claude-review freezes C1a schemas and fixtures and writes the exact-BASE handoffs (pack + Rev 3 archive go to Claude-impl and Gemini); Martin releases C1a explicitly. Vehicle remediation (ChatGPT advisory) is not registered.
2026-12-07: T-019C1 C1a freeze recorded (D-161, `specs/we04/c1/freeze/c1a/`). Next: Claude-review writes the exact-BASE handoffs (Chinese for Claude-impl, English for Gemini); Martin uploads the Rev 3 page and `c1_source_pack_v1.tar.xz` (sha256 56e60b8c...27ab) to both, they return hash reports, then Martin decides C1a release explicitly.
2026-12-07: T-019C1 C1a released (D-162), BASE 7d1681e. Claude-impl executes after Martin pastes `C1a RELEASED（Martin）`; Claude-review then writes the Gemini review handoff for the executor archive. C1b/c/d, asset/CREDITS/runtime change, B2/B3, C2/C3 stay unauthorized.
2026-12-08: T-019C1 C1a accepted with errata (D-163, `specs/we04/c1/c1a/`): effective 0 EVIDENCE_COMPLETE, 5 UNKNOWN (new UR-C1A-005 css/app.css Tailwind), Draco back to PARTIAL/OPEN_MISSING, FXAAShader NVIDIA notice, line cap exceeded (566-641 vs 510; reserve 110/200 used, 90 left). Next: Martin decides whether to release C1b; Claude-review then freezes C1b. Code map unchanged; no runtime change.
2026-12-08: T-019C1 C1b freeze authorized (D-164, policy-only), execution not released. Next: Claude-review C1b freeze (schemas, fixtures, oracle, handoffs), then Martin pastes `C1b RELEASED（Martin）` to Claude-impl.
2026-12-08: T-019C1 C1b freeze recorded (D-165). Next: Claude-review writes exact-BASE handoffs after this PR merges; Step 0 reports; Martin pastes `C1b RELEASED（Martin）` to Claude-impl.
2026-12-08: T-019C1 C1b accepted (D-167). Next (not authorized yet): C1c needs a fresh cap review, a freeze, and Martin's explicit release; Claude-review must carry c1a_errata.json and C1b deferrals into the C1c inputs.
2026-12-08: T-019C1 C1c freeze recorded (D-168). Refrozen 2026-12-08 (D-169): new registry/schemas/oracle/ten fixture parts supersede the first freeze; both reviewers re-confirm Step 0 before Martin pastes `C1c RELEASED（Martin）` to Claude-impl.
2026-12-08: T-019C1 C1c accepted (D-170, `specs/we04/c1/c1c/`); read c1c_report.md section 3 with its errata. C1d not authorized: needs prior evidence, cap review, freeze and Martin release; shared reserve 20 left.
2026-12-08: T-020 umbrella registered (D-171/D-172). Next: ChatGPT drafts T-020A1 Spec v1.0 (full child IDs only, G1); Martin captures S26 Ultra and Tab S11 ?fps=1 baselines before any A1 implementation release; Living City waits for the Driving acceptance gate. C1d paused.
2026-12-08: T-020A1 registered (D-173). Next: Claude-review writes the S0 method addendum (smallest harness, files, caps, procedure); Martin captures both device baselines (PHONE_MED, TABLET_MED, ?fps=1, CACHE vh-2026-12-02-02 visible, no resScale change); S0 starts only on Martin authorization.
2026-12-08: T-020A1-S0 authorized (D-174), implementer Claude-impl, Gemini + fresh Claude-review. Next: Martin hands the S0 brief to Claude-impl; Martin captures device baselines (PHONE_MED, TABLET_MED, ?fps=1) before any S1 release.
2026-12-08: T-020A1 closed at S0 (D-175, NO_CHANGE; no runtime change, CACHE vh-2026-12-02-02). Next: T-020A2 spec request to ChatGPT only on Martin's instruction (carry the top-speed post-release yaw finding); nothing else authorized.
2026-12-08: T-020A2 registered (D-176). Next: Claude-review writes the S0 method addendum (throttle-held rows, reachability, bistability, counterfactual method, caps 0+500); Martin authorizes S0 separately; device baselines before any S1.
2026-12-08: T-020A2-S0 authorized (D-177), implementer Claude-impl, Gemini + fresh Claude-review. Next: Martin hands the S0 brief to Claude-impl; device baselines (PHONE_MED, TABLET_MED, ?fps=1) only before any S1 release.
2026-12-08: T-020A2-S0 accepted (D-178). Next: Martin chooses S0b (test-only measurement extension, Claude-review writes the method addendum) or another path; nothing authorized; device baselines before any S1.
2026-12-08: T-020A2-S0b authorized (D-179), implementer Claude-impl, Gemini + fresh Claude-review. Next: Martin hands the S0b brief to Claude-impl; device baselines only before any S1 release.
2026-12-09: T-020A2-S0b accepted (D-180). Next: Martin decides whether to ask ChatGPT for a T-020A2 design revision (Spec v1.1) from S0/S0b evidence; nothing authorized; device baselines before any S1.
2026-12-09: T-020A2 Spec v1.1 registered (D-181; G0 conditions A2v11-C1..C6). Next: Claude-review writes the S0c method addendum (test-only, 0+500 lines, O-B0/O-B1 x five multipliers, exit-restore feasibility inventory); Martin authorizes separately; device baselines (PHONE_MED, TABLET_MED, ?fps=1) before any S1, can be captured now; nothing authorized.
2026-12-09: T-020A2-S0c authorized (D-182), implementer Gemini (branch gemini/T-020A2-S0c), Claude-review independent re-run. Next: Martin hands the S0c brief to Gemini after the docs PR merges; device baselines only before any S1 release.
2026-12-09: T-020A2-S0c accepted (D-183). Next: Martin chooses direction (A V_B1_1.10 / B 1.20-1.25 / C accept existing) and whether S0d goes first; device baselines before any S1; nothing authorized.
2026-12-09: T-020A2 direction A chosen (D-184). Next: Martin and ChatGPT review `specs/T-020A2a-scope-proposal-v1.0.md`; Martin decides S0d order, S1 implementer, exit-restore approval; device baselines before any S1 release; nothing authorized.
2026-12-09: D-185 S0d first, Gemini. Next: Martin authorizes the S0d addendum, hands the brief to Gemini; S1 unfrozen until S0d accepted; nothing authorized.
2026-12-09: T-020A2-S0d authorized (D-186). Next: Martin hands the S0d brief to Gemini; Claude-review re-runs; S1 unfrozen until S0d accepted; device baselines before any S1 release.
2026-12-09: S0d accepted (D-187). Next: Martin chooses path (a MONSTER brake boundary / b S1 first / c both, ChatGPT G0), S1 implementer, exit-restore approval; device baselines before any release; nothing authorized.
2026-12-09: D-188 path C, Gemini, exit-restore approved. Next: ChatGPT design confirmation of the combined scope, Claude-review G0, Martin authorization; device baselines before release; nothing authorized.
2026-12-09: D-189. Next: Martin gives ChatGPT the direction brief; ChatGPT writes Spec v1.2; Claude-review G0; Martin authorization; device baselines before release; nothing authorized.
2026-12-09: Spec v1.2 G0 (D-190). Next: Martin decides envelope (C1), delivery (C6), baseline timing (C7); ChatGPT confirms C2-C4; then registration and Martin authorization; nothing authorized.
2026-12-09: D-191. Next: ChatGPT confirms C2-C4; Martin approves reviewed spec and says 授權; Martin captures device baselines (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, ?fps=1); nothing authorized.
2026-12-09: Spec v1.3 G0 (D-192). Next: Martin approves spec + manifest, confirms delivery option Y/X, says 授權; device baselines captured by Martin; nothing authorized.
2026-12-09: Spec v1.3 registered (D-193). Next: Martin says 授權, Claude-review writes the Gemini brief; Martin captures device baselines; nothing authorized yet.
2026-12-09: T-020A2ab authorized (D-194). Next: Martin hands the brief to Gemini; Claude-review independent re-run; Martin captures device baselines; release only after PASS and acceptance.
2026-12-09: D-195 baseline method: three fixed parked spots, 60 s wait, readout with draw calls; Martin captures BASE on both devices before release.
2026-12-09: T-020A2ab re-authorized under Spec v1.4 (D-198). Next: Martin hands the brief to Gemini; Claude-review independent re-run; Martin captures device baselines; release only after PASS and acceptance.
2026-12-09: T-020A2ab PR #289 code PASS (D-199). Next: Martin merges the lock PR, CI re-run on #289, Martin merges #289; device baselines (S26 Ultra, Tab S11, D-195) accepted; Claude CACHE bump release; Martin tests both devices.
2026-12-09: T-020A2ab released (CACHE vh-2026-12-09-01, D-200). Next: Martin hand-feel test on both devices; rollback = revert + new CACHE bump. Nothing else authorized.
2026-12-09: T-020A2 combined task Done and accepted (D-201). Nothing in progress; next task needs Martin's choice and a fresh authorization.
2026-12-09: T-020A3 G0 done (D-202). Next: Martin approves/changes conditions and decides whether to run reduced S0; separate authorization for Codex S0.
2026-12-09: T-020A3 closed ACCEPT_EXISTING (D-203). Nothing in progress or authorized.
2026-12-09: T-020B1 G0 done (D-204). Next: Martin merges #294 (A3 closure) and decides whether to run S0; separate authorization for Codex S0.
2026-12-09: T-020B1 closed ACCEPT_EXISTING (D-205). Nothing in progress or authorized.
2026-12-09: T-020B2 G0 done (D-206). Next: Martin merges #296 and says whether he has met real input problems; separate authorization for Codex S0.
2026-12-09: T-020B2 closed ACCEPT_EXISTING (D-207). No open authorizations. Next task awaits ChatGPT/Martin.
2026-12-09: T-020C1 G0 done (D-208). Next: Martin merges #298 and this PR, approves S0 and separately authorizes Claude-impl S0.
2026-12-09: T-020C1 S0 approved (D-209), awaiting Martin's separate authorization; then Claude-review issues the Claude-impl S0 handoff with the C1-C1..C10 addendum.
2026-12-09: T-020C1 S0 authorized (D-210) for Claude-impl under the addendum; awaiting the S0 report for Claude-review.
2026-12-09: T-020C1 S0 reviewed (D-211). Next: Claude-impl package to Claude-review (S0-V1); Martin decides S1 vs ACCEPT_EXISTING.
2026-12-09: T-020C1 S0 accepted (D-212). Next: Martin decides S1 vs ACCEPT_EXISTING; if S1, ChatGPT writes the S1 spec (G05 ring), then G0.
2026-12-09: T-020C1 S1 spec requested from ChatGPT (D-213). Next: G0 of the S1 spec.
2026-12-09: T-020C1 S1 G0 done (D-214). Next: Martin approves and separately authorizes the preflight; then Claude-impl preflight with the S0 ZIP.
2026-12-09: T-020C1 S1 preflight authorized (D-215) for a new Claude-impl session; awaiting its report for Claude-review.
2026-12-09: T-020C1 S1 preflight reviewed (D-216). Next: Martin chooses ring-only redesign (ChatGPT) or ACCEPT_EXISTING.
2026-12-09: T-020C1 ring-only spec requested from ChatGPT (D-217). Next: G0 of that spec.
2026-12-09: T-020C1 ring-only G0 done (D-218). Next: Martin approves and separately authorizes the scratch rerun (new Claude-impl session, both ZIPs).
2026-12-09: ring rerun PASS (D-219). Frozen hunk in the review file. Next: Martin waiver decision + "授權"; lock mapping PR by Claude-review before Claude-impl's S1 PR.
2026-12-09: D-220 waiver recorded. Next: Martin "授權" for S1; Claude-review lock-mapping PR first, then Claude-impl PR.
2026-12-09: D-221. Lock mapping merged -> send Claude-impl the S1 implementation block; Claude-review wires the new check into CI after the file exists, reviews identical HEAD, releases with revert + CACHE.
2026-12-10: T-020C1 S1 code on main (11d2c601), not released. Next: Martin authorizes release; Claude-review bumps CACHE (revert prepared), Martin tests two devices on the elevated ring.
2026-12-10: released T-020C1 S1 (CACHE vh-2026-12-10-01). Revert ready on branch revert/t020c1-s1 (CACHE -02). Next: Martin's two-device ring lap.
2026-12-10: T-020C1 closed (D-224). Next: ChatGPT decides whether to spec C2+ or other T-020 work; nothing authorized.
2026-12-10: T-020C2 registered PROPOSED (D-225). Next: Martin "授權" for S0; then Claude-impl session; S0 stops at the C2-C1 checkpoint.
2026-12-10: T-020C2 S0 accepted (D-226). Next: Gemini verifies evidence; ChatGPT designs S1 scope (narrowest gate); Martin decides.
2026-12-10: T-020C2 S1 spec G0 (D-227). Next: Martin merges, then separate "授權" for Stage P (Codex scratch, stops at the P1 checkpoint).
2026-12-10: T-020C2 S1 Stage P1 FAIL (D-228). Next: Martin chooses ACCEPT_EXISTING or a ChatGPT redesign (range + brake release); nothing authorized.
2026-12-10: T-020C2 CLOSED, ACCEPT_EXISTING (D-229). Known defect: AI follower can rear-end a stopped ordinary car (brake deadband at target 0 + 11 m detection). T-020C3/C4 unspecified.
2026-12-10: T-020C3 registered PROPOSED (D-230). Next: Martin "授權" for S0a (Codex static inventory, <=60 lines); S0b held pending feasibility note.
2026-12-10: T-020C3 S0a accepted (D-231). Next: Martin chooses ACCEPT_EXISTING or new design; nothing authorized.
2026-12-10: T-020C3 PARKED by Martin; no active task.
2026-12-10: T-020C4 registered (D-232). Next: Martin "授權" for S0a (Codex, static inventory, <=65 lines).
2026-12-10: T-020C4 S0a accepted (D-233). Next: Martin chooses PARK or revised S0b spec; nothing authorized.
2026-12-10: T-020C4 PARKED by Martin; no active task.
2026-12-10: T-020D1 G0 done (D-234). Next: Martin chooses park / S0a / larger design; nothing authorized.
2026-12-10: NCR G0 done (D-235). Next: ChatGPT v1.1 per conditions, then Martin approval, registration PR, separate 授權.
2026-12-10: NCR v1.1 approved at G0 (D-236). Next: Martin approval, merge 325/326, G-POL adoption PR, NCR-0 registration PR, freeze, 授權.
2026-12-10: NCR amendment adopted (D-237). Next: separate NCR-0 registration docs PR (T-021A), then pre-start freeze, then Martin 授權.
2026-12-10: T-021A registered (D-238). Next: Claude-review pre-start freeze, then Martin 授權.
2026-12-10: T-021A S0a accepted (D-239), readiness BLOCKED. Next: Martin chooses PARK or a new documentary round (needs refreeze); NCR-1 not authorized.
2026-12-10: T-021A S0b registered (D-240), URL list frozen (7 slots left). Next: Martin 授權 for S0b retrieval; NCR-PROBE stays unregistered until S0b accepted.
2026-12-10: S0b registered (D-240/D-241); extra reviewer omitted for CAP-C only. Next: Martin 授權 for the 6 frozen S0b retrievals.
2026-12-10: S0b accepted (D-242), readiness BLOCKED; 2 follow-up retrievals left. Next: Martin chooses CAP-C registration path (needs Codex environment facts), refreeze for rig/Codex terms, or PARK.
2026-12-10: CAP-C registered PROPOSED (D-243). Next: Martin 批准合併, then isolated Codex environment (preset OFF + 4 frozen domains) and separate 授權.
2026-12-10: D-244 env amendment PROPOSED. Next: Martin 合併, then OK to apply the temporary settings, then separate 授權 for CAP-C. Two auto-created Codex conversations may be deleted.
2026-12-10: D-245 CAP-C Stage 1 accepted INCONCLUSIVE-for-network; Stage 2 (offline Blender 4.3.2, no network) proposed. Next: Martin 批准 refreeze, then 授權 Stage 2; remember to restore Codex network settings afterwards.
2026-12-10: CAP-C PASS with caveats (D-246). Next: Martin restores Codex network settings, then decides Probe A registration (MPFB delivery route + reviewer) or PARK. Nothing authorized.
2026-12-10: D-247 N1 network probe PROPOSED. Next: Martin 合併 then 授權; then decide route 2/3 from the result.
2026-12-10: D-248 route-3 amendment PROPOSED. Next: Martin 合併; then G0 refreeze + 授權 for the 2 rights retrievals (G1/G3); implementer is a separate Claude conversation.
2026-12-10: D-249 list v3 (2 retrievals: MPFB extensions page, LICENSE.ASSETS.md). Next: Martin 合併 then 授權 for the 2 retrievals.
2026-12-10: D-250 G1/G3 results; no retrievals left. Next: Martin decides: accept rig/pack gaps for an A1-only technical check (register A1 + implementer brief + Gemini access), or PARK.
2026-12-10: D-251 A1 registered PROPOSED. Next: Martin 合併, 授權 A1-0, open the implementer conversation with the brief; Gemini scope before A1-1.
2026-12-10: D-252 A1-0 accepted, A1-0b PROPOSED. Next: Martin 合併 + 授權 A1-0b, give the brief to the same Claude implementer chat; then Claude-review pins and refreezes for A1-1.
2026-12-10: D-253 A1-0b accepted, A1-0c PROPOSED. Next: Martin 合併 + 授權 A1-0c in the same Claude implementer chat (or a fresh one if the network change is not picked up); then Claude-review pins and refreezes for A1-1.
2026-12-10: D-254 A1-0c accepted, A1-1 PROPOSED. Next: Martin 合併, Gemini scope decision, separate 授權, then brief to the same Claude implementer chat.
2026-12-10: D-255 A1-1 INCONCLUSIVE, A1-2 PROPOSED (offline). Next: Martin 合併 + 授權 A1-2, brief and authorization line to the same Claude implementer chat; then Claude-review closes A1 and decides G1/G3.
2026-12-10: D-256 A1 CLOSED INCONCLUSIVE. Next: Martin attaches the official MPFB 2.0.18 zip; Claude-review verifies sha256 and sweeps licences offline (no execution); then revert env Default domain on Martin's approval.
2026-12-11: D-257 MPFB licence sweep recorded. Next: Martin decides NCR direction (G1 upstream statement, next probe or stop); revert env Default domain on his approval.
2026-12-11: D-258 NCR-MPFB-ENABLE registered PROPOSED. Next: Martin approvals (E1, E6, E8, E9), Claude-review writes the frozen script and dry-runs on a dummy extension, Gemini reviews the script, implementer acknowledges, Martin 授權 quoting script sha256.
2026-12-11: D-259 NCR-MPFB-ENABLE frozen. Next: Martin 合併, says domain removed, pastes brief to the earlier Claude implementer chat; ack check; Martin 授权 with script sha256; report to Gemini + fresh Claude-review.
2026-12-11: D-260 NCR-MPFB-ENABLE INCONCLUSIVE (exit 139 after successful enable). Next: Martin chooses option A (accept with caveat, scope review) or B (ChatGPT diagnostic probe spec, new dir name, new G0 and authorization). No rerun in enable_v1_resources.
2026-12-11: D-261 NCR-MIN-HUMAN G0 done. Next: Martin approves text, re-attaches zip, says 授权; Claude-review runs Stage R static review, returns findings to ChatGPT for Stage H refreeze.
2026-12-11: D-262 NCR-MIN-HUMAN Stage R done: BLOCKED (macro targets/vertex-group JSON no licence evidence; only base.obj CC0). Next: Martin relays report to ChatGPT; ChatGPT decides Stage H refreeze or stop.
2026-12-12: D-263 NCR-RIGHTS-RESOLVE G0 done. Next: Martin approves text + 3+1 allowance; then REG PR, FREEZE (URL list/method, Gemini read-only review), separate 授权 with list hash, zip re-attachment.
2026-12-12: D-264 NCR-RIGHTS-RESOLVE registered PROPOSED. Next: Claude-review FREEZE (URL list from retained evidence or stop), Gemini read-only review, Martin approves method + zip re-attachment, separate 授权 with list hash.
2026-12-12: D-265 NCR-RIGHTS-RESOLVE freeze stopped at C2. Next: Martin picks A (ChatGPT amends spec, new G0), B or C (PARK).
2026-12-12: D-266 NCR-RIGHTS-RESOLVE v1.1 G0 done. Next: Martin approves v1.1 + confirms 3+1; adoption PR; FREEZE-0 list a (VB01), Gemini review or waiver, method approval, hash-bound authorization.
2026-12-12: D-267 NCR-RIGHTS-RESOLVE v1.1 adopted. Next: FREEZE-0 list a (VB01), Gemini review or written waiver, Martin method/freeze approval, then hash-bound 授权 for VB01 only.
2026-12-12: D-268 FREEZE-0 list a frozen. Next: Gemini read-only review (or Martin's written waiver), Martin approves method+freeze, then 授权 quoting list a sha256 for VB01 only.
2026-12-12: D-269 list a2 frozen after Gemini review. Next: Martin approves method/freeze + waives or sends Gemini a2 check, then 授权 quoting a2 sha256 for VB01 only.
2026-12-12: D-270 NCR-RIGHTS-RESOLVE closed BLOCKED (VB01 got 403 from the session proxy). Next: Martin decides PARK or asks ChatGPT for a separate alternative (e.g. base-mesh-only fixture, independent Blender workflow) with its own G0.
2026-12-13: D-271 COLLAB v3.9. Earlier "Next: ChatGPT ..." notes now go to a Claude Code design conversation; high-risk specs are reviewed by Codex or Antigravity. This changes no open authorization.
2026-12-13: D-272 MPFB data licence evidenced (CC0). Next: Martin decides G2/G8 (retrieve AI-tool output terms or waive), then a Claude design conversation writes the character production spec (high risk: performance), reviewed by Codex or Antigravity; nothing authorized.
2026-12-13: D-273 lifts the licence block (see conditions). Next: a Claude design conversation writes the character production spec (high risk), reviewed by Codex or Antigravity, then Martin approval, registration and 授權.
2026-12-13: T-022 (D-274) authorized for Codex on `codex/T-022-site-a-v2`; then Claude-review measures spec v1.2 s6 and runs s7; Claude does sw.js CACHE/PRECACHE and CI wiring at release.
2026-12-13: T-023 (D-282) authorized for Codex on `codex/T-023-city-v2` (spec v1.4, prompt `specs/T-023-codex-prompt.md`); then Claude-review measures spec v1.4 §6 and runs §8 locally; Claude adds `js/city/*.js` to sw.js PRECACHE, bumps CACHE and wires CI at release.
2026-12-13: T-022 contract is now spec v1.3 (D-275); Codex resumes on codex/T-022-site-a-v2 / Draft PR #365.
2026-12-13: T-022 released (D-276), off by default. Next: Martin opens `?house=1&fps=1` on phone and tablet (s8: FPS drop <=10%). Draw calls are at the +18 cap: future Site A v2 work must save draw calls first. Four review nits wait for a follow-up task.
2026-12-14: moving to cloud Claude Code. Start from `specs/CLOUD-HANDOFF-2026-12-14.md` (T-023 review state, the two-step plan, future directions).
2026-12-14: T-023 released off by default (D-284, PR #369 merged, CACHE vh-2026-12-14-01). Next: Martin tests `?city=1` on phone 5 min (`&fps=1` optional); then T-023B (default-on, combined with T-022B, spec draft `specs/T-023B-spec-v1.0-draft.md` on branch claude/T-023B-spec, not pushed). Note: city install reads `house` to carve out Site A footprints, so default-on must change that line (draft s2.2).
2026-12-14: T-024 City v3 registered (D-285, spec v1.2) for Codex on `codex/T-024-city-v3` (prompt `specs/T-024-codex-prompt.md`). Review per spec s14 (CI + one local t024 run on PHONE_LOW and DESKTOP_HIGH; art code judged by Martin from contact sheets). Queued: T-024B default-on; camera/road-surface immersion; elevated highway/interchange redesign (Martin: ring too narrow, interchange roads overlap).

## 2026-12-14 update
Released: T-025 kit (`?city=1&kit=1`, off by default, CACHE vh-2026-12-14-02). Specs on main: WORLD-PLAN-v1.0, ART-DIRECTION-v0.1, T-025 v1.2. Next: Martin phone check of kit; Claude specs in order: road/ground + camera, then T-027 world layout, light/grade, wet/night, vehicles, props; visual benchmark pack (Codex); T-024B default-on later. Known: T-026 atlas flagged 3 unreliable numbers (Foothill start anchors, X01/H02 grade 0, B2 free area 246,000) to re-measure.

## 2026-12-15 update
World layout v0.2 (`specs/WORLD-LAYOUT-v0.2.md`, preview `tools/world_preview/`, GitHub Pages). World 2 = `?world=2` module, flag first then promote (D-297); contract `specs/T-032-world2-spec-v0.1.md`; next Codex T-032 S0 spike (`specs/T-032-S0-codex-prompt.md`). T-031 with Codex (spec s7 now C1-C6).

## 2026-12-16 update
Mount Cresta S2a-1 released (vh-2026-12-16-02, D-315/D-316): summit (-1365,985) 256 m, baked deltas `js/world2/cresta-data.js` (Catmull-Rom in `terrain.js`), `base.js` holds the S1 formula plus Palma amendment, gates in `tools/world2/mountain_check.mjs` (CI), prototype `tools/world2/cresta_proto.mjs` + `tools/world2/cresta/`. Next: phone test, S2b clipmap, WORLD-LAYOUT s8 update (west-ridge road dropped).
S2b released (vh-2026-12-16-03, D-319): `js/world2/clipmap.js` 4 rings from the baked grid, API `surfaceAt/normalAt/setTint` on the world object; budget check `tools/world2/clipmap_check.py`. Open: sea-cliff look (S2a-2?), S2c water next.

T-032 S2c merged (#447) and released vh-2026-12-17-02: js/world2/water.js (sea, draped river ribbon, waterfall, mist), tests tools/world2/water_check.*, CI job `water`. Next: S2d boundary (Gemini), L2/L5 (Codex).

T-032 S2e-1 merged (#451): `js/world2/grid.js` exports GRID (x0 -1664, z0 -2820, 4 m, 1122x1561); LAND polygon enlarged (20.18 km2); Palma valley fades out at x 420-470; minimap mask 8 m/px. Tests `tools/world2/expand_check.*` in CI job `water`.

T-032 L1 S1 C4 gate (#492, D-353): `tools/world2/check.js` `leak()` takes 60 samples (two gc() each) and returns `growth`/`largest`; `report.py` fails C4 when growth > 64 KiB, delta > 2 MiB or counts differ. Probe for injected leaks: `tools/world2/c4_evidence/leak_probe.py RUNS BYTES PROFILES...` + `evaluate.py DIR`.

2026-12-24: vh-2026-12-24-02 adds T-036 shops: `js/world2/shops.js` (16 trades: painted atlas layers, interior shader, street sets), used by `cbd/` and `bay/`; gate `tools/world2/shops_check.{mjs,py}` (D-378).

2026-12-24: vh-2026-12-24-03 adds T-037, the western cliff resort town behind `?resort=1`: `js/world2/resort/` (data from `tools/world2/resort_plan.mjs`), gates `tools/world2/resort_check.{mjs,py}` (D-379).

2026-12-24: vh-2026-12-24-04 adds T-032 L3b-2, the old town on the south bank of the great river with `?cbd=1`: `js/world2/oldtown/`, gates `tools/world2/cbd_oldtown_check.{mjs,py}` (D-382).

2026-12-24: since vh-2026-12-24-05 the default address is World 2 with all cities; `globalThis.__VH_WORLD` (index.html) is the one place that reads the world flags; `?world=1` is the legacy map; gate `tools/world2/default_check.py` (D-383).

2026-12-25: vh-2026-12-25-01 adds T-039-1, the Tokyo-style city behind `?tokyo=1`: `js/world2/tokyo/`, gates `tools/world2/tokyo_check.{mjs,py}` (D-384). Not yet in `WORLD_CHOICE` or PRECACHE.

2026-12-25: vh-2026-12-25-03 makes the player a Rocketbox person: `models/people/hero.glb` (rebuild: `tools/people/`), `loadCharacterModels()` falls back to `Soldier.glb`; gates `tools/world2/people_check.{mjs,py}` (D-389).

2026-12-25: vh-2026-12-25-04: cars built in code (`tools/cars/`, `models/cars/vesper_gt.glb`, `ridgeback_patrol.glb`); `spawnVehicles()` on the island only loads `ferrari.glb`; west-coast city `js/world2/westcoast/` behind `?west=1`, not in PRECACHE (D-392).

2026-12-25: vh-2026-12-25-05: controller input is `js/input/gamepad.js` (created in index.html, in the precache). The default world now includes 金岸城 (`west: city('west')`); `?west=0` leaves it out. `default_check.py` expects Tokyo and west in the default. T-045 (forest highway) spec is on main; stage 1 not started.

2026-12-26: vh-2026-12-26-01: forest highway `js/world2/forest/` (13 files, in the precache) behind `?forest=1`; gates `tools/world2/forest_check.{mjs,py}`. Car costs about 100 of the draws on PHONE_MED (open for the car task).

2026-12-26: vh-2026-12-26-02: `js/world2/cars/pack.js` joins each car into a few meshes (car draws about 14 on PHONE_MED). `js/world2/cars/fleet.js` + `models/cars/fleet.glb` exist but nothing loads them; `fleet.js` is precached (the offline gate wants every js/world2 file), stage 3 adds `fleet.glb`.
2026-12-26: vh-2026-12-26-03: pedestrians live in `js/world2/people/` (`?people=1`, flag off loads nothing; models `models/people/cast/`, `clips.bin`); default-on needs `people: true` in `__VH_WORLD` in index.html.
2026-12-26: vh-2026-12-26-04: north coast port in `js/world2/north/` (`?north=1`, flag off loads nothing).
2026-12-26: vh-2026-12-26-05: player jump with 8 CMU clips in `models/people/hero.glb`, state machine in `RealisticCharacter` (`_jmp`).
2026-12-27: vh-2026-12-27-01: far people instanced (`people/far.js`), north planting (`north/brush.js`), west quarter of downtown behind `?grow=1` (`js/world2/grow/`).
2026-12-27: vh-2026-12-27-02: `onByDefault()` in `js/world2/index.js` turns people, grow, north and forest on; people `update(x, z, u, v)` uses (u, v) at the wheel; `spotCap` caps the headlight on people.
2026-12-27: vh-2026-12-27-03: `REACH.far` 150 in `people/crowd.js`; levels in `people/index.js`.
2026-12-27: vh-2026-12-27-04: path tiles ring radius 15 in `people/nav.js` (was 7 = 112 m).
2026-12-28: vh-2026-12-28-12: the new map lives in `js/map2/` (installed from the T032-WORLD2-INSTALL block, `?map2=1`); the shores in `js/world2/coast/shores.js` and neighbours (`?shores=1`).
2026-12-28: vh-2026-12-28-13: the light interface is `js/ui2/` with road routing in `js/map2/route.js` (`?ui2=1`, `vh_ui` in localStorage); route classes and their limits are `ROUTES` in `people/places.js`; gates `tools/world2/{ui2_check,routes_check}`.
2026-12-28: vh-2026-12-28-14: `MAP2_ON`/`UI2_ON` in `js/world2/index.js` turn the new map and interface on (default); `__UI2` is read by `js/map2/index.js`.
2026-12-28: vh-2026-12-28-15: the autumn mountain is `js/world2/hill/` (`?hill=1`, gates `tools/world2/hill_check.{mjs,py}`); pedestrian bodies, reactions and voices are `js/world2/people/{actor,bodies,contact,fall,react,voice}.js` (`?bodies=1`, `audio/people/manifest.json` still empty, gates `tools/world2/bodies_check.{mjs,py}`).

2026-12-28 (D-422): `js/world2/index.js` `slopeSuspension` damps deck wheels against the slope (patches `CANNON.RaycastVehicle.prototype.updateSuspension`).

2026-12-29 (D-423): never pass flags to a worker by query string; a precached worker script loses it behind the service worker. Use the worker `name`.

2026-12-29 (D-424): castle and cable car in `js/world2/hill/` (plan numbers in `summit.js`, colliders `walls.js`, ride `ride.js`).

2026-12-29 (D-425): fountains on the mountain use `js/world2/fountains.js`.

2026-12-29 (D-426): `js/world2/resort/highway.js` builds coastS as a highway; `hill/land.js` cutCoast keeps the mountain off it.

2026-12-29 (D-427): `?hill` and `?highway` are now opt-outs.

2026-12-30 (D-428): the halls are in `js/world2/hill/palace/` (plan.js numbers, view.js camera).

2026-12-30 (D-429): `?palace` is now an opt-out.

2026-12-30 (D-430): next map area is the northwest desert, `specs/T-059-claude-impl-prompt.md`.
2026-12-30 (D-431): theme park on the southwest plain, `specs/T-060-claude-impl-prompt.md` (four stages).

2026-12-30 (D-432): desert stage A lives in `js/world2/desert/`, checks `tools/world2/desert_check.{mjs,py}`.

2026-12-30 (D-433): desert road meetings are checked by `desert_check.py --only paved` and `--only clear`.

2026-12-31 (D-434): the desert is on by default; `?desert=0` for comparisons with a build without it.

2026-12-31 (D-435): the park lives in `js/world2/park/`, checks `tools/world2/park_check.{mjs,py}`.

2026-12-31 (D-436): park polish is specified in `specs/T-060-a2-claude-impl-prompt.md`; pictures `specs/T-060-park/06`-`09`.
2026-12-31 (D-437): live vh-2026-12-31-03. Park A2 part 1 is out; part 2 of `specs/T-060-a2-claude-impl-prompt.md` is next.
2026-12-31 (D-438): live vh-2026-12-31-04. Desert places behind `?places=1`. Park night show is #642, not reviewed.
2027-01-01 (D-439): live vh-2027-01-01-01. Park A2 complete, behind `?park=1`.
2027-01-01 (D-440): live vh-2027-01-01-02. The Tokyo ground worker must get every link's end heights (js/world2/index.js).
2027-01-01 (D-441): live vh-2027-01-01-03. Park rides behind `?park=1`: js/world2/park/ride.js is the one ride system.
2027-01-02 (D-442): live vh-2027-01-02-01. Park people: js/world2/park/visitors.js through js/world2/people/ (place `park`).
