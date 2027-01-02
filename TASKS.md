# Task board (rules: COLLAB.md v3.7). One Owner per task. One active code PR at a time, shared by Codex and Antigravity; each code task carries `Implementer: Codex|Gemini|Claude` (Claude: COLLAB v3.7 §1.1, D-081).

## Gemini qualification
Current stage: 3
Last approved by Martin: 2026-11-21 18:53 ("批准 Gemini 升至階段 3，依 COLLAB v3.5，證據 PR #59、#63", promotion 2 -> 3)
Evidence PRs: #53 (T-006, Stage 1, Martin-accepted); #59 (T-007, Stage 2 #1, Martin-accepted); #63 (T-008, Stage 2 #2, Martin-accepted)
Promotion candidate: none
Rollback / blockers: none. Every Stage 3 task still needs its own Martin-approved spec and the COLLAB v3.5 §4.3 pre-start conditions (per-risk regression tests, quantified acceptance values, Claude-reproducible measurements); the first high-risk task needs a separate test-completeness assessment.

## Ready for ChatGPT
(none)

## Ready for Implementer
### T-018F2 WE-03F2 Integration, Performance and Device Acceptance (verification-only: WS23, WS24, WS27, WS28; 56 Gemini dynamic runs, 15 independent Claude runs, 18 device runs; LOW risk, LARGE volume) (Registered 2026-12-03, D-117; spec approved D-116)
Owner: Claude-review
Implementer: None for production runtime (Gemini Stage 3 executes F2-A bulk tests; Claude-review F2-B; Martin F2-C)
Reviewer: Claude-review; Martin accepts F2 and WE-03 separately
Priority: P1
Base commit: full main SHA in Claude-review's Gemini handoff (after this registration PR)
Branch: none (no game-code PR; Gemini commits nothing)
Spec: `specs/T-018F2-spec-v1.1.md` + `specs/T-018F2-g0-review-v1.0.md` (G0-C1..C14) + `specs/T-018F2-g0-recheck-v1.1.md` (R-A1..R-A7) + `specs/we03/f2/prestart_audit.md` (F-1..F-6, A-1 verified, A2 collection method)
Scope: runtime allowance 0, permanent test-code allowance 0, Gemini tracked-file allowance 0; evidence goes to `specs/we03/f2/` (Claude-owned docs); A1 evidence is never overwritten.
Status: F2-A done and verified, F2-B done (D-119); ACCEPTED by Martin (D-121, 2026-12-04); F2-C NOT_RUN (D-120); combined benefit PENDING_EVIDENCE. Not authorized: production migration, WE-04..WE-09, budget promotion, combined-benefit PASS.

### T-018F1b WE-03F1b Browser Integration and Regression (test-only: BR01-BR12, S07/S08, WS17-WS19, F1-R01 save stabilization, NC24-NC28, full F1 report; LOW risk, LARGE volume) (Registered 2026-12-02, D-113; MERGED #220 -> 78071c7 2026-12-03, D-114, ACCEPTED by Martin 2026-12-03, D-115; spec approved D-109)
Owner: Claude-review
Implementer: Gemini (Antigravity, Stage 3)
Reviewer: Claude-review; Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after this registration PR)
Branch: `gemini/T-018F1b-browser-regression`
Spec: `specs/T-018F1-spec-v1.1.md` + `specs/T-018F1-g0-review-v1.1.md` (B1..B10) + `specs/T-018F1a-review-pr216-v1.0.md` + `specs/T-018F1b-prestart-audit-v1.0.md` (C1..C9)
Scope: new file only: `tools/test/we03_f1_browser_check.py` (<= 600 lines, <= 200 columns); F1a files, `index.html`, `sw.js`, E2/C3/C4 tests untouched; runtime allowance 0 (D-108 waiver holds only while `index.html` and `sw.js` are byte-identical).
Status: Accepted (D-115).

### T-018F1a WE-03F1a Deterministic Cross-System Stress (test-only: 32 configurations x 3 seeds = 96 Node smoke runs, S01-S06, frozen E2 subprocess, F1-R02, NC01-NC23 + NC29/NC30, F1a report profile; LOW risk, LARGE volume split sequentially) (Registered 2026-12-02, D-110; MERGED #216 -> 598acbc, ACCEPTED by Martin 2026-12-02, D-112; MERGED #216 -> 598acbc 2026-12-02, D-111, awaiting Martin acceptance; spec approved by Martin 2026-12-02 15:51, D-109)
Owner: Claude-review
Implementer: Gemini (Antigravity, Stage 3)
Reviewer: Claude-review; Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after this registration PR)
Branch: `gemini/T-018F1a-deterministic-stress`
Spec: `specs/T-018F1-spec-v1.1.md` + `specs/T-018F1-g0-review-v1.1.md` (B1..B10) + `specs/T-018F1a-prestart-audit-v1.0.md`
Scope: new files only: `tools/test/we03_f1_cases.json` (<= 250), `tools/test/we03_f1_stress_check.mjs` (<= 600), `tools/test/we03_f1_report_check.mjs` (<= 200); runtime allowance 0 (D-108 waiver of paired measurements holds only while `index.html` and `sw.js` stay byte-identical). Class A (D-087). Implementer may not touch `index.html`, `sw.js`, CI, docs, specs, existing tests or the frozen-sections check. T-018F1b (browser, `we03_f1_browser_check.py`, <= 600) is registered only after F1a acceptance.
Status: Registered; implementation not started.

### T-018E2 WE-03E2 Destination Readiness (test-only fast-travel/respawn preparation: additive destination demand, independent readiness and clearance, 5 s deadline, single-use synchronous commit, WS15/WS16; HIGH risk, SMALL volume) (Registered 2026-12-02, D-105; approved by Martin 2026-12-02 10:48)
Owner: Claude-review
Implementer: Gemini (Antigravity, Stage 3; first high-risk task, two failed review rounds return Gemini to Stage 2)
Reviewer: Claude-review only (no Codex review, Martin's decision); Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after this registration PR)
Branch: `gemini/T-018E2-destination-readiness`
Spec: `specs/T-018E2-spec-v1.1.md` + `specs/T-018E2-g0-review-v1.0.md` + `specs/T-018E2-g0-review-v1.1.md` (V1..V8) + `specs/T-018E2-prestart-audit-v1.0.md` (destination table, WS15 revisions, WS16 distribution) + `specs/T-018E2-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03E2-DESTINATION-READINESS` plus bounded C3 (<= 15) / D (<= 20) / E1 (<= 25) changed base lines (<= 350 added+changed), `tools/test/we03_e2_destination_readiness_check.mjs`, `tools/test/we03_e2_browser_check.py` (<= 1,000 combined). Class A (D-087). Implementer may not touch `sw.js`, CI, docs, specs, accepted tests or the frozen-sections check.
Status: Accepted by Martin 2026-12-02 (D-107). #211 ae16590, release #212 0088ecc, CACHE vh-2026-12-02-02.

### T-018E1 WE-03E1 Predictive Streaming Scheduler (test-only coordinator: one frame epoch driving D then C3, shared budget, directional visual preloading, WS14; HIGH risk, SMALL volume) (Registered 2026-12-01, D-102; approved by Martin 2026-12-01 20:34)
Owner: Claude-review
Implementer: Claude (Claude-impl, separate conversation; COLLAB v3.7 §1.1)
Reviewer: Codex (read-only code review) + Claude-review (independent verification, release); Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after the lock PR)
Spec: `specs/T-018E1-spec-v1.1.md` + `specs/T-018E1-g0-review-v1.0.md` (C-E1..C-E16) + `specs/T-018E1-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03E1-PREDICTIVE-SCHEDULER` plus C3 (<= 30) / D (<= 3) changed base lines (<= 450 added+changed), `tools/test/we03_e1_predictive_scheduler_check.mjs`, `tools/test/we03_e1_browser_check.py` (<= 1,200 combined). Class A (D-087).
Status: Done (Martin "驗收" 2026-12-02, D-104; merged #205 124d015, released #206 CACHE vh-2026-12-02-01, D-103).

### T-018D WE-03D Collision Streaming (test-only collision lifecycle for the synthetic fixture: D-owned sidecar, safe mutations between steps, protection, simulated-time readiness; HIGH risk, SMALL volume) (Registered 2026-12-01, D-098; approved by Martin 2026-12-01 15:26)
Owner: Claude-review
Implementer: Claude (Claude-impl, separate conversation; COLLAB v3.7 §1.1)
Reviewer: Codex (read-only code review) + Claude-review (independent verification, release); Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after the lock PR)
Spec: `specs/T-018D-spec-v1.1.md` + `specs/T-018D-g0-review-v1.0.md` (C-D1..C-D18) + `specs/T-018D-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03D-COLLISION-LIFECYCLE` only (<= 500 added+changed), `tools/test/we03_d_collision_lifecycle_check.mjs`, `tools/test/we03_d_browser_check.py` (<= 1,200 combined). Class A (D-087).
Status: Done. Accepted by Martin 2026-12-01 20:05 ("驗收", D-100) after release PR #200 (main c8a5f7c, CACHE `vh-2026-12-01-03`, `we03-d.yml` green). PR #199 (Claude-impl, head 21562fe; Claude-review + Codex APPROVED); review `specs/T-018D-review-pr199-v1.0.md`. Class A: no device evidence required (D-087).

### T-018C4 WE-03C4 Dynamic LOD Controller (test-only auto LOD for the streamed fixture: hysteresis, staged lower-detail-first loading, atomic geometry swap; HIGH risk, SMALL volume) (Registered 2026-12-01, D-095; approved by Martin 2026-12-01 08:53)
Owner: Claude-review
Implementer: Claude (Claude-impl, separate conversation; COLLAB v3.7 §1.1)
Reviewer: Codex (read-only code review) + Claude-review (independent verification, release); Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after the lock PR)
Spec: `specs/T-018C4-spec-v1.1.md` + `specs/T-018C4-g0-review-v1.0.md` (C4-C1..C4-C16) + `specs/T-018C4-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03C4-LOD-CONTROLLER` plus bounded C3 edits (<= 450 added+changed, <= 40 BASE C3 lines changed), `tools/test/we03_c4_lod_controller_check.mjs`, `tools/test/we03_c4_browser_check.py` (<= 1,000 combined). Class A (D-087).
Status: Done. Accepted by Martin 2026-12-01 14:56 ("驗收", D-097) after release PR #195 (main 6c20b86, CACHE `vh-2026-12-01-02`, `we03-c4.yml` green). PR #194 (Claude-impl, head fad06a3; Codex + Claude-review APPROVED); review `specs/T-018C4-review-pr194-v1.0.md`. Class A: no device evidence required (D-087).

### T-018C3 WE-03C3 Visual Chunk Lifecycle (streamed fixture session: reconciliation, generation-safe loading, sliced preparation, eviction, retry; HIGH risk, SMALL volume) (Registered 2026-11-30, D-092; approved by Martin 2026-11-30 23:16)
Owner: Claude-review
Implementer: Claude (Claude-impl, separate conversation; COLLAB v3.7 §1.1)
Reviewer: Codex (read-only code review) + Claude-review (independent verification, release); Martin accepts
Priority: P1
Base commit: full main SHA in Claude-review's handoff (after the lock PR)
Spec: `specs/T-018C3-spec-v1.1.md` + `specs/T-018C3-g0-review-v1.0.md` (C3-C1..C3-C15) + `specs/T-018C3-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03C3-VISUAL-LIFECYCLE` only (<= 550 lines), `tools/test/we03_c3_visual_lifecycle_check.mjs`, `tools/test/we03_c3_browser_check.py` (<= 1,000 combined). Class A (D-087).
Status: Done. Accepted by Martin 2026-12-01 08:37 ("驗收", D-094) after release PR #190 (main 79c61db, CACHE `vh-2026-12-01-01`, `we03-c3.yml` green). PR #189 (Claude-impl, head 39bfd6d; Codex + Claude-review APPROVED); review `specs/T-018C3-review-pr189-v1.0.md`. Class A: no device evidence required (D-087).

### T-018C2b1 Replay interruption fix (C2b hotfix; MEDIUM risk, TINY volume) (Registered 2026-11-30, D-089; approved by Martin 2026-11-30 22:08)
Owner: Claude
Implementer: Gemini
Reviewer: Claude; Martin accepts
Priority: P1
Base commit: `7998616a733a6455f12dddf08130d05dcad70bcd` (CACHE `vh-2026-11-30-03`)
Spec: `specs/T-018C2b1-spec-v1.0.md` (written by Claude; no ChatGPT draft, stated exception)
Scope: `WE03C2B-REPLAY` section only (<= 15 lines); C2b tests (<= 560 combined).
Status: Done. Accepted by Martin 2026-11-30 23:05 ("驗收", D-091) together with T-018C2b after the Tab S11 replay ran. PR #182 (Gemini, head 1f9a697) merged after Claude's review ACCEPT (#183); CACHE `vh-2026-11-30-04` (D-090). Acceptance needs a phone replay that reaches the end of the B1 route.

### T-018C2b WE-03C2b Replay Driver & Observation (six canonical replays, pure pose function, test-only renderer.render wrapper, device replay URL; HIGH risk, SMALL volume) (Registered 2026-11-30, D-086; approved by Martin 2026-11-30 17:57)
Owner: Claude
Implementer: Gemini (Stage 3; Martin's choice for this task only)
Reviewer: Claude; ChatGPT (read-only); Martin accepts
Priority: P1
Base commit: full main SHA in Claude's start prompt (after test locks and device cells)
Spec: `specs/T-018C2b-spec-v1.1.md` + `specs/T-018C2b-g0-review-v1.0.md` (C2b-C1..C2b-C14) + `specs/T-018C2b-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03C2B-REPLAY` (<= 200 lines), `tools/test/we03_c2b_replay_check.mjs`, `tools/test/we03_c2b_browser_check.py` (<= 500 combined).
Status: Done. Accepted by Martin 2026-11-30 23:05 ("驗收", D-091) with the T-018C2b1 fix; Tab S11 replay ran at about 58.8 FPS uncapped with the 120 fixture in view (`specs/we03/c2b_device_postrelease/`).

### T-018C2a WE-03C2a Synthetic Fixture and Test Loader (four synthetic prototypes × 3 LODs, canonical 40/57/60/120 fixtures, URL test activation, batched init, teardown; HIGH risk, SMALL volume) (Registered 2026-11-30, D-082; approved by Martin 2026-11-30 11:29)
Owner: Claude
Implementer: Gemini (Stage 3; Martin's choice under COLLAB v3.7 for this task only)
Reviewer: Claude; ChatGPT (read-only); Martin accepts
Priority: P1
Base commit: full main SHA in Claude's start prompt (after test locks and device baseline)
Spec: `specs/T-018C2a-spec-v1.1.md` + `specs/T-018C2-g0-review-v1.0.md` (C2-C1..C2-C18) + `specs/T-018C2-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03C2-FIXTURE` (<= 450 lines), `tools/test/we03_c2_fixture_check.mjs`, `tools/test/we03_c2_browser_check.py` (<= 800 combined). No replay or camera change (that is T-018C2b).
Status: Done. Accepted by Martin 2026-11-30 16:27 ("驗收", D-085) after release PR #171 (main bd4b09f, CACHE `vh-2026-11-30-02`, CI syntax/check/c2 green). Notes N-1..N-3 (D-084) and N-4 (flaky browser-check baseline, D-085) carried to T-018C2b. Next gate: two device reference cells before T-018C2b (D-083).

### T-018C1 WE-03C1 Asset Registry (registry-owned geometry/material/texture with handles, reference counts, dependencies, cache accounting and safe disposal; no runtime path; HIGH risk, SMALL volume) (Registered 2026-11-29, D-078; approved by Martin 2026-11-29 23:56)
Owner: Claude
Implementer: Gemini (Stage 3; selected by Martin under D-071 for this task only; reason in D-078)
Reviewer: Claude (diff review and independent verification); ChatGPT (read-only review); Martin accepts
Priority: P1
Base commit: full `origin/main` SHA given by Claude in the start prompt, after the test-lock PR (registration confirmed main `62ffc7658537b2b4425481a8b96b30cc9907b43d` before this PR); CACHE `vh-2026-11-29-02` (Claude bumps it at release)
Spec: `specs/T-018C1-spec-v1.1.md` (entry point) + `specs/T-018C1-g0-review-v1.0.md` (conditions C1-C1..C1-C20) + `specs/T-018C1-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03C1-ASSET-REGISTRY` only (<= 400 added+changed lines), `tools/test/we03_c1_asset_registry_check.mjs`, `tools/test/we03_c1_browser_check.py` (<= 800 lines combined). Separate inert `__VH.we03c1`; `__VH.we03` untouched. No instance in normal play; no `sw.js`, docs, specs or CI edits.
Gates: WS08-WS10, early WS11 (100 cycles), C1-G01..G18, NC01-NC21, ownership by minting (C1-C2), real three.js r160 disposal in an isolated renderer (C1-C12), structural regression (meshes, draw calls, triangles, geometries, textures, materials, bodies, shapes, localStorage = 0 change; outside-block byte identity), physics per D-029 (C1-C17), all AGENTS checks, CI green, Claude and ChatGPT review, Martin acceptance. After release Claude re-measures the S26 Ultra / PHONE_MED / CBD day cell.
Status: Done. Accepted by Martin 2026-11-30 10:39 ("驗收", D-080) after release PR #163 (main a11d316, CACHE `vh-2026-11-30-01`, `we03-c1.yml` green). The S26 Ultra / PHONE_MED / CBD day re-measure was not done before acceptance; it is carried with the eight PENDING_EVIDENCE device cells, all required before T-018C2 starts. Notes N-1/N-2 carried to T-018C3.

### T-018B WE-03B Chunk Registry (deterministic 128 m spatial data layer, no runtime path; HIGH risk, SMALL volume) (Registered 2026-11-29, D-075; approved by Martin 2026-11-29 19:29)
Owner: Claude
Implementer: Gemini (Stage 3; selected by Martin under D-071 for this task only; reason in D-075)
Reviewer: Claude (diff review and independent verification); ChatGPT (read-only review); Martin accepts
Priority: P1
Base commit: full `origin/main` SHA given by Claude in the start prompt (registration confirmed main `ede403b9218b4a3950112f612ca60d8cfba01a6a` before this PR); CACHE `vh-2026-11-29-01` (Claude bumps it at release)
Spec: `specs/T-018B-spec-v1.1.md` (entry point) + `specs/T-018B-g0-review-v1.0.md` (conditions B-C1..B-C15) + `specs/T-018B-draft-v1.0-chatgpt.md`
Scope: `index.html` section `WE03B-CHUNK-REGISTRY` only (<= 350 added+changed lines), `tools/test/we03_b_chunk_registry_check.mjs`, `tools/test/we03_b_browser_check.py` (<= 650 lines combined). No instance in normal play; no `sw.js`, docs, specs or CI edits.
Gates: WS01-05, WS25, NC01-NC15, 57-parcel fixture (57 / 57 / 16 / 34 / max 4 / 101 coverage refs / 22 coverage chunks), structural regression (meshes, draw calls, triangles, bodies, shapes, localStorage = 0 change), physics per D-029 plus deterministic gates (B-C1), all AGENTS checks, CI green, Claude and ChatGPT review, Martin acceptance. After release Claude re-measures the one baselined device cell (S26 Ultra / PHONE_MED / CBD day).
Status: Done (D-077, accepted by Martin 2026-11-29 23:13). Post-release device re-measure: `specs/we03/b_device_remeasure/` (comparison INCONCLUSIVE, device state differs). Merged and released: PR #153 (Gemini, head c3cb0ca) merged (main bb9fa2e) after Claude's review (`specs/T-018B-review-pr153-v1.0.md`: changes requested F-1/T-1, then approved; physics PR/BASE medians 0.992 / 1.000 / 1.022, cap 1.25); release PR bumps CACHE to `vh-2026-11-29-02` and adds CI workflow `we03-b.yml`. Follow-up for C1 registration: the B Node test pins BASE `f4e5782` (same class as D-076). T-018C1 and later, active streaming, numeric budgets and WE-04..WE-09 not authorized.

### T-018A2 WE-03A2 Device Frame-Time Diagnostics (diagnostics only, no behaviour change; HIGH risk, SMALL volume) (Registered 2026-11-29, D-068/D-069; approved by Martin 2026-11-29 02:03)
Owner: Claude
Implementer: Codex
Reviewer: Claude (diff review and independent verification); ChatGPT (read-only review); Martin accepts after device evidence
Priority: P1
Base commit: full `origin/main` SHA confirmed when Codex starts (registration confirmed main `9538c297fb7cb7dc702a6e5d7d1f21e502bbb251` before this PR); Engineering BASE `e8d5250fce0ea5f07f68840481cb95d2eca803fb`; CACHE `vh-2026-11-27-02` (Claude bumps it at release)
Spec: `specs/T-018A2-spec-v1.1.md` (entry point, supersedes v1.0 per D-070; Claude conditions A2-C1..C17 win) + ChatGPT draft `specs/T-018A2-draft-v1.1-chatgpt.md` + `specs/T-018A2-g0-review-v1.0.md` + `specs/T-018A2-g0-followup-v1.1.md`; governance `specs/WE-03-budget-governance-v1.0.md`
Scope: `index.html` diagnostics block only (<= 250 added+changed lines, WE03A2-DIAG banners, active only with `?fps=1`), `tools/test/we03_a2_diagnostics_check.mjs`, `tools/test/we03_a2_browser_check.py` (<= 700 lines combined). No `sw.js`, manifest, save, pacing, quality, physics or rendering change; no streaming.
Gates: A2-G01..G18 plus negative controls NC01..NC14; CI green; Claude and ChatGPT review; device matrix 3x3 per A2-C12/C15 (B4 >= 0.97 x fpsCap is reported, not an A2 gate, D-070); Martin acceptance.
Status: Done (D-074, accepted by Martin 2026-11-29 18:52). PR #142 merged (main 0f756eb, D-073); release PR #147 (main c5b7173, CACHE `vh-2026-11-29-01`) with CI workflow `we03-a2.yml`. Device evidence: one cell (S26 Ultra / PHONE_MED / CBD day, driving), `specs/we03/a2_device_evidence/`; the other eight 3x3 cells are PENDING_EVIDENCE (deviation from D-069). No numeric budget approved; T-018B and later, streaming and WE-04..WE-09 not authorized.

### T-018 WE-03 C+ Hybrid World Streaming Architecture (series umbrella, not a code task; HIGH-risk series, decomposed into small sequential tasks) (Registered 2026-11-28, D-065; approved by Martin 2026-11-28 21:20)
Owner: Claude
Implementer: none (umbrella). Subtasks: T-018A1 (Claude), A2, B, C1, C2, C3, C4, D, E1, E2 (Codex), F1 (Gemini, LOW), F2 (Claude); T-018A1 and T-018A2 are registered.
Reviewer: Claude (series review); ChatGPT is design owner; Martin approves each subtask and accepts WE-03.
Priority: P1
Base commit: Engineering BASE `e8d5250fce0ea5f07f68840481cb95d2eca803fb` (game source equals Audit BASE `84319439243b51aa8d119e33eb62a0637feea887`; CACHE `vh-2026-11-27-02`); each subtask records its own baseline SHA.
Spec: `specs/WE-03-series-spec-v1.0.md` (entry point, Claude conditions B1, B2, B4, B5, B6 and N1-N11 win) + ChatGPT draft `specs/WE-03-draft-v1.0-chatgpt.md` + `specs/WE-03-g0-review-v1.0.md`
Scope: series constraints and subtask sequence only. No game file, `sw.js`, CACHE, `vh_save`, WE-01/WE-02 artifact or verdict is touched or authorized; WE-04..WE-09 not authorized; draft section 22 budgets stay provisional until T-018A1 is accepted and Martin confirms revised budgets.
Status: Registered; T-018A1 is Done (D-067); T-018A2 is Done (D-074; one device cell, eight PENDING_EVIDENCE). T-018B is Done (D-077). T-018C1 is Done (D-080). T-018C2 is split; T-018C2a is Done (D-085) and T-018C2b is Done (D-091). T-018C3 is Done (D-094). T-018C4 is Done (D-097). T-018D is Done (D-100). T-018E1 is registered (D-102). Every other subtask, starting with T-018D, is registered only when its own spec is approved by Martin. Budget governance (plan C) adopted by D-068; no numeric budget approved.

### T-018A1 WE-03A Performance Baseline and Architecture Calibration (read-only measurement tooling and reports; LOW risk, LARGE volume) (Registered 2026-11-28, D-065; approved by Martin 2026-11-28 21:20; pre-start gates PASS)
Owner: Claude
Implementer: Claude (`tools/we03/` and `specs/we03/`; no Codex/Gemini assignment; reason: baseline and budget evidence must be independent of the later implementers and reuses the WE-01 B8 method)
Reviewer: ChatGPT (read-only review of method and budgets before acceptance); Martin accepts
Priority: P1
Base commit: `e8d5250fce0ea5f07f68840481cb95d2eca803fb`
Spec: `specs/T-018A1-spec-v1.0.md` (entry point, Claude conditions A1-C1..C15 win) + ChatGPT draft `specs/T-018A1-draft-v1.0-chatgpt.md` + `specs/T-018A1-g0-review-v1.0.md`
Scope: `tools/we03/` (baseline <= 600, calibration <= 500, independent check <= 400 lines; stdlib plus the existing Playwright for the browser harness only) and `specs/we03/` (baseline_report.md, baseline_metrics.json, calibration_report.md, proposed_budgets.json, fixture_plan.json). 48 headless combinations (4 presets x 6 locations x 12:00/23:00, 120 frames each), 16 repeat sessions, 20 physics self-control pairs, speed and readiness calibration, chunk and fixture plan, analytic triangle and benefit analysis, device protocol.
Gates: A1-G01..G18 plus negative controls; independent check wired into CI by Claude; ChatGPT read-only review; Martin acceptance.
Status: Done (accepted by Martin 2026-11-29, D-067). Merged in PRs #132 and #133 (main eeec550). Accepted with its limits: artifact validation PASS, 33/33 negative controls red; measurement validity INCONCLUSIVE (physics control, frame-time gate, B3 density; TABLET_MED/CBD stall attribution qualified, headless only). No budget approved; T-018A2 and later subtasks, WE-04..WE-09 and device FPS/VRAM claims are not authorized. No game file, sw.js, CACHE, save format or WE-01/WE-02 artifact was touched.

### T-017 WE-02 World Expansion Masterplan (documentation and offline artifact tooling; LOW risk) (Registered 2026-11-28, D-061; approved by Martin 2026-11-28 19:20; pre-start gates PASS)
Owner: Claude
Implementer: Claude (artifact tooling `tools/we02/` and `specs/we02/`; no Codex/Gemini assignment)
Reviewer: ChatGPT (read-only consistency review of the final artifacts); Martin accepts (MP17)
Priority: P1
Base commit: main after the registration PR (confirm full SHA at start); Audit Game BASE `84319439243b51aa8d119e33eb62a0637feea887`
Spec: `specs/T-017-spec-v1.0.md` (entry point, Claude conditions G0-W1..W7 win) + ChatGPT draft `specs/T-017-draft-v1.1-chatgpt.md` (v1.0 draft and both G0 reviews stored beside it) + WE-01 final bundle `specs/we01-final/`
Scope: `tools/we02/` (generator <= 900, separate verifier <= 600, check <= 500 lines; stdlib) and `specs/we02/` (masterplan.md, district_plan.json, masterplan.svg, dependency_matrix.md, we02_validation.md). Planning direction: Option B (ENVELOPE, 720,000 m2). Phase 1 = 40 buildings (B1 10 / B2 12 / B3 18; roads X01, H02, ENVELOPE_B1_ST_0305 = 1,110.214 m); Phase 2 cumulative 60 (B1 14 and B2 18 CONDITIONAL, B3 28 UNVERIFIED, short 1 each of R01/R05/R08).
Gates: MP01..MP18 (draft section 16 + conditions); independent verifier with negative controls wired into CI by Claude; ChatGPT read-only review; Martin MP17.
Status: Done (planning acceptance only). Deliverables built (D-062), ChatGPT G0-W3 review APPROVE WITH CONDITIONS with both corrections applied (D-063, PR #129 afa0f02), Martin MP17 accepted 2026-11-28 20:52 (D-064). `tools/we02/` generator 477 / verifier 334 / check 187 lines; `specs/we02/` 5 files; verifier 454 checks, 0 fails; check wired into CI. Acceptance covers the masterplan only: all roads and streets stay CONDITIONAL_VERIFIED and unbuilt; Phase 2 B3 stays UNVERIFIED. No game file, sw.js, CACHE, save format, WE-01 verdict or WE-03..WE-09 is touched or authorized.

### T-016E WE-01E Final survey map and report builder (read-only artifact tooling; LOW risk, SMALL volume) (Registered 2026-11-28, D-058; approved by Martin 2026-11-28 14:09; gates PASS; PR #124 merged eb1176f, Done (D-059); B8, B10 PASS and B11 accepted by Martin 2026-11-28 18:08, WE-01 closed (D-060))
Owner: Gemini
Implementer: Gemini (Stage 3; per-task exception, D-058)
Reviewer: Claude
Priority: P1
Base commit: main after the registration PR (confirm full SHA at start)
Branch/PR: `gemini/T-016E-we01e-report-builder`
Spec: `specs/T-016E-spec-v1.0.md` (entry point, Claude conditions G0-E1..E14 win) + ChatGPT draft `specs/T-016E-draft-v1.0-chatgpt.md` + A/B/C/D specs and the WE-01 v1.2/v1.3/v1.4 documents
Scope: new `tools/test/we01e_report_builder.py` + `tools/test/we01e_report_builder_check.py` only. Python stdlib; line ceiling 1,300 combined (builder <= 800, check <= 500); reports at about 600 lines and before finishing. Inputs (Claude fixtures in `tools/fixtures/we01/e_formal/`, extractor `tools/we01/we01e_geometry.py`): the eight formal JSON files plus `inputs_manifest.json`; the builder never reads dumps. Outputs `world_survey.svg`, `survey_report.md` (Traditional Chinese), `report_meta.json` (timing only). No re-analysis, no verdict computation.
Gates (v1.2): B10 (Claude, report vs JSON) after merge and B8; B8 (Claude, after merge); B11 (Martin) after B8 and B10. A passing T-016E is tool acceptance only.
Status: Done (tool acceptance only). PR #124 (Gemini, head b16087d; builder 779 + check 414 = 1,193 lines) merged eb1176f on Martin's "合併" 2026-11-28 15:33; Claude independent verification PASS (D-059); check wired into CI. Gates: B8 PASS (Claude measured, `specs/we01-final/WE-01_B8_runtime_baseline_appendix.md`), B10 PASS (Claude, `specs/we01-final/WE-01_B10_check_record.md`), B11 accepted by Martin ("我接受we01", 2026-11-28 18:08); WE-01 closed (D-060). WE-02..WE-09 are not registered or authorized.

### T-016D WE-01D Internal streets, conditional capacity and feasibility verdicts (read-only audit tooling; LOW risk, LARGE volume) (Registered 2026-11-27, D-056; approved by Martin 2026-11-27 20:17; gates PASS; PR #121 merged e0afd90, Done (D-057); T-016E NOT registered)
Owner: Gemini
Implementer: Gemini (Stage 3; per-task exception, D-056)
Reviewer: Claude
Priority: P1
Base commit: main after the registration PR (confirm full SHA at start)
Branch/PR: `gemini/T-016D-we01d-final-feasibility`
Spec: `specs/T-016D-spec-v1.0.md` (entry point, Claude conditions G0-D1..D16 win) + ChatGPT draft `specs/T-016D-draft-v1.0-chatgpt.md` + T-016B/T-016C specs and the WE-01 v1.2/v1.3/v1.4 documents
Scope: new `tools/test/we01d_feasibility_analyzer.py` + `tools/test/we01d_feasibility_analyzer_check.py`, plus one bounded edit of `tools/test/we01b_capacity_analyzer.py` (optional `seed_parcels` for `place_layout`, <= 20 lines, B outputs byte-identical). Python stdlib; line ceiling 2,250 combined (analyzer <= 1,500, check <= 750, target 1,900, final); reports at about 800, about 1,500 lines and before finishing. Region-filtered candidate budget 1,280 per region and scenario; max 3 streets per region (30-150 m, 11 m corridor, 6 %); outputs `internal_streets.json`, `conditional_parcels.json`, `feasibility.json`. SVG/report -> T-016E; final B8 baseline measured by Claude after merge.
Gates (v1.2): B2, B3, B5, B6, B7, B12 re-checked; B4, B9 inherited; B8 (Claude), B10 and B11 (Martin) after T-016E. A passing T-016D is not a feasibility result.
Status: Done. PR #121 (Gemini, head a8142f1; analyzer 1,442 + check 467 = 1,909 lines, B edit +10/-5) merged e0afd90 on Martin's "合併" 2026-11-27 22:33; Claude independent verification PASS (D-057); check wired into CI. Gates B2, B3, B5, B6, B7, B12 re-checked; B8 (Claude, after merge), B10 and B11 (Martin) after T-016E. Not a final feasibility acceptance.

### T-016C WE-01C Road feasibility survey (read-only audit tooling; LOW risk, SMALL volume) (Registered 2026-11-27, D-054; approved by Martin 2026-11-27 16:00; gates PASS 16:01; PR #118 merged 9f20b19, Done (D-055); T-016D registered separately, D-056)
Owner: Gemini
Implementer: Gemini (Stage 3; per-task exception, D-054)
Reviewer: Claude
Priority: P1
Base commit: main 585de82 (re-confirm at start)
Branch/PR: `gemini/T-016C-we01c-road-analyzer`
Spec: `specs/T-016C-spec-v1.0.md` (entry point, Claude conditions G0-C1..C10 win) + ChatGPT draft `specs/T-016C-draft-v1.0-chatgpt.md` + `specs/T-016B-spec-v1.4.md` and the WE-01 v1.2/v1.3/v1.4 documents
Scope: new `tools/test/we01c_road_analyzer.py` + `tools/test/we01c_road_analyzer_check.py` only (Python stdlib; line ceiling 1,600 combined, analyzer <= 1,050, check <= 550, target 1,400, final, D-054a; reports at about 800 lines and before finishing). Six fixed candidate roads (C01, C02, H01, H02, X01, U01): fillets, step grades, corridors, obstacle classes, junctions, candidate graph and dependency chains, three-scenario regional external-access verdicts, `road_survey.json` with `candidate_corridors` in the T-016B `corridors_from_graph` format. Beach encroachment is reported, not a failure. No internal streets, no `C_conditional`, no final verdicts, no SVG. No game, CACHE, CI or docs change by Gemini; Claude wires the check into CI after acceptance.
Gates (v1.2): B4 main; re-check B1, B6, B7, B9 (B5, B10, B11 and final B8 -> T-016D). A passing T-016C is not a feasibility result.
Status: Done. PR #118 (Gemini, head e89e974; analyzer 997 + check 375 = 1,372 lines) merged 9f20b19 on Martin's "合併" 2026-11-27 19:22; Claude independent verification PASS (D-055); check wired into CI. Gates B4 main; B1, B6, B7, B9 re-checked; B5, B10, B11 and final B8 -> T-016D. Not a feasibility result.

### T-016B WE-01B Parcel capacity analyzer (read-only audit tooling; LOW risk, SMALL volume) (Registered 2026-11-27, D-052; gates PASS 13:47; approved by Martin 2026-11-27 13:46; PR #114 merged 215ba1b after Claude review PASS, check wired into CI, Done (D-053); T-016C roads and T-016D streets/verdicts NOT registered)
Owner: Gemini
Implementer: Gemini (Stage 3; per-task exception, D-052)
Reviewer: Claude
Priority: P1
Base commit: main e9ee12e (re-confirm at start)
Branch/PR: `gemini/T-016B-we01b-capacity-analyzer`
Spec: `specs/T-016B-spec-v1.4.md` (entry point, Claude conditions win) + `specs/WE-01-spec-v1.2.md`, `specs/WE-01-v1.3-amendment.md`, `specs/WE-01-v1.4-amendment.md`, `specs/WE-01-v1.4-errata-T016B.md`; REVISED-v2 polygons (`polygon_revision = 2`) frozen in D-052
Scope: new `tools/test/we01b_capacity_analyzer.py` + `tools/test/we01b_capacity_analyzer_check.py` only (Python stdlib; line ceiling 1,900 combined (analyzer <= 1,300, check <= 600), raised by Martin, D-052a/D-052b; report before finishing). Reads Claude-supplied dumps (PHONE_LOW + DESKTOP_HIGH) and the read-only fixtures in `tools/fixtures/we01/`. Two-layer design: `geom_valid` (no road access) and `evaluate_access` (replaceable corridors). `C_conditional` = `PENDING_T016D`. No game, CACHE, CI or docs change by Gemini; Claude wires the check into CI after acceptance.
Gates (v1.2): B1, B2, B3, B6, B7, B9, B12 (B4 -> T-016C; B5, B10, B11 and final B8 -> T-016D). A passing T-016B is not a feasibility result.
Status: Done. PR #114 (Gemini, head 52f2eba; analyzer 1,274 + check 592 = 1,866 lines) merged 215ba1b on Martin's "合併" 2026-11-27 15:38; Claude independent verification PASS (D-053). Gates B1, B2, B3, B6, B7, B9, B12 covered; B4 -> T-016C; B5, B10, B11 and final B8 -> T-016D.

### T-016A WE-01A Runtime dump analysis and land classification (read-only audit tooling; LOW risk, SMALL volume) (Registered 2026-11-27, D-051; gates PASS D-051a; PR #106 merged e4764a0 after round 1 (D-051b, D-051c); check wired into CI; Done: Martin accepted A10 2026-11-27 12:33, D-051d)
Owner: Gemini
Implementer: Gemini (Stage 3; per-task exception, D-051)
Reviewer: Claude
Priority: P1
Base commit: main 84319439 (vh-2026-11-27-02); re-confirm at start
Branch/PR: `gemini/T-016A-we01a-land-analyzer`
Spec: `specs/WE-01-spec-v1.2.md` (v1.2 + Claude conditions C1-C6; approved by Martin 2026-11-27 11:24, WE-01A only; D-051)
Scope: new `tools/test/we01a_land_analyzer.py` + `tools/test/we01a_land_analyzer_check.py` only (Python stdlib; <=800 lines target, 1,000 ceiling). Reads Claude-supplied JSON dumps (PHONE_LOW + DESKTOP_HIGH); no game, CACHE or docs change. Claude supplies runtime dumps (extractor `tools/we01/`), the real sample dumps + schema notes + fingerprint reference in `tools/fixtures/we01/` (read-only for Gemini) and heavy verification. WE-01B (T-016B) is separate and needs its own G0 + approval. No residential, road, terrain or art authorization.

### T-014B3 Site A facade geometry: recessed glazing, projecting frames, Near/Far LOD (world/render; HIGH risk, SMALL volume) (Released vh-2026-11-27-02, PR #102, D-049; device FPS accepted by Martin 2026-11-27 (D-050: phone day 68.4 avg, tablet night 65.6 avg / 58 low); art accepted provisionally by Martin 2026-11-27 (D-050a); not a rollout authorization)
Owner: Gemini
Implementer: Gemini (Stage 3; exception to default Codex routing because Codex usage is low; D-048)
Reviewer: Claude
Priority: P1
Base commit: main 6205bc5 (vh-2026-11-27-01)
Branch/PR: `gemini/T-014B3-facade-geometry`
Spec: `specs/T-014B3-spec-v1.2.md` (approved by Martin 2026-11-27 08:54; D-048, pre-start gates D-048a PASS)
Scope: `index.html` + new test file(s) only. Existing six meshes untouched (= Far); new Near meshes in a sibling group; layer-31 switching; golden atlas/mask hashes unchanged. Residential out of scope. No ART PASS implied; device FPS and ART judged by Martin.

### T-014B2 Site A commercial + office facades / R8 night windows (world/render/shader; HIGH risk, SMALL volume) (Released vh-2026-11-26-01, PR #97, commit a0da29d; Martin reported no device performance impact 2026-11-27 (subjective); follow-up T-014B2.1 anisotropy released vh-2026-11-27-01, PR #99, D-047; ART PASS not granted)
Owner: Gemini
Implementer: Gemini (Stage 3; exception to default Codex routing because Codex usage is nearly exhausted; D-045)
Reviewer: Claude
Priority: P1
Base commit: latest main at start (B1 released as vh-2026-11-23-01, commit 2e801b1)
Branch/PR: `gemini/T-014B2-site-a-facades`
Spec: `specs/T-014B2-spec-v1.2.md` (approved by Martin 2026-11-23 19:55; D-045)
Scope: `index.html` + new `tools/test/t014b2_site_a_facade_check.py` (Python Playwright) only. 1024² RGBA8 Canvas atlas + 512² true R8 night-window mask on the existing 6 Site A meshes; A = Commercial, B = Office; UV attributes only inside the B1 builder, texture/material patch in a separate function outside the T-014B1 markers; B1 test unchanged and must pass; required `?showcase=0`. Budgets: <=2 new textures (<=5,947,392 bytes), +0 meshes/materials/calls, init <=12 ms headless, physics delta 0.
Gates: spec §5 (Claude reproduces Playwright/GPU R8 test, pass-separated draw calls, paired physics), Claude release commit adds CACHE bump + browser CI job. ART limitation (~16-19 px/m, soft close-up on phones) disclosed; Martin judges ART. No ART PASS implied.

### T-014B1 Site A procedural massing + street pilot (world/render/travel; HIGH risk, SMALL volume) (Released 2026-11-23 as vh-2026-11-23-01, PR #93, commit 2e801b1; awaiting Martin device FPS + massing review; NO ART PASS)
Owner: Gemini
Implementer: Gemini (Stage 3; exception to default Codex routing, requested by Martin because Codex usage is nearly exhausted; D-043)
Reviewer: Claude
Priority: P1
Base commit: latest main at start (spec checked against `ff0ced15ec85f80905b4ef5c0b696afbf0f93194`)
Branch/PR: `gemini/T-014B1-site-a-showcase`
Spec: `specs/T-014B1-spec-v1.2.md` (approved by Martin 2026-11-23 09:09; D-043)
Scope: `index.html` + new `tools/test/t014b1_site_a_check.mjs` only. Two procedural buildings (A L-plan, B curved corner) + 100 m visual street at Site A (-501,-790), one `SHOWCASE_SITE_A` FAST_TRAVEL entry (only entry bypassing the DELIVERY.job guard; job preserved). No collision, no textures, castShadow=false. Caps: A<=400, B<=900, street<=120 tris, +6 main-pass calls, <=5 materials. Physics bodies/shapes delta 0.
Gates: spec §5A (Claude reproduces physics + real draw-call measurements first), §6 mutation tests, §7 device FPS (thresholds pending Martin calibration). CI wiring + CACHE bump = Claude release commit on the same branch.
Acceptance: Claude review + CI, then Martin device FPS and massing review. No ART PASS implied.

### T-013 Midtown architectural art-quality recovery pilot (C+; world/render; HIGH risk, SMALL volume) (Closed 2026-11-22 as a technical pilot; released vh-2026-11-22-09; NO ART PASS; device FPS measured)
Owner: Codex
Implementer: Codex
Reviewer: Claude
Priority: P1
Base commit: latest main at start (spec checked against `ed95ead47e8e488d3f1b4fee480da68051829485`)
Branch/PR: `codex/T-013-midtown-art-quality`
Spec: `specs/T-013-spec-v1.md` (approved by Martin 2026-11-22 13:47 with Claude's G0 clarifications; D-039)
Scope: `index.html` + new `tools/test/midtown_art_quality_check.mjs` only. Same two T-012 buildings, east facade wall treatment, pilasters/spandrels, two palettes; max 2 new InstancedMesh / 2 materials / 1 CanvasTexture <=256px. Needs Martin ART PASS separately from tests.
Status: PR #86 merged 2f0bf2d; Claude technical review PASS (14/15 mutations caught, 1 equivalent; near +2, control +0; PHONE physics median 1.171). Claude notes: Near draw-call cap +2 on all presets, control +0. Oblique camera poses: south (-236,5.5,-262)->(-263,7,-305); north (-236,5.5,-348)->(-263,7,-305).
Martin's ART verdict on T-013: neither pass nor reject ("還行，但跟我預想的差有點多"); wants more architectural detail and realism. Closed by Martin as a technical test (D-042): not ART PASS, not a rollout base.
Device FPS (`?fps=1`, Martin, 2026-11-22 ~16:25-16:31, Midtown West, 60 s window, single run, no pre-T-010 baseline): Tab S11 TABLET_MED 46.0 day / 49.6 night (lowest 1 s 32); S26 Ultra PHONE_MED 74.4 day / 70.6 night (lowest 1 s 1, same value in every shot: read as load/teleport hitch, not confirmed). An earlier phone pair (28.6/28.9) was taken with an FPS limiter on and is discarded.

### T-012 Midtown streetscape quality pilot (C+; world/render; HIGH risk, SMALL volume) (Done; accepted by Martin 2026-11-22 13:24; FPS measured on the T-013 build, see T-013)
Owner: Codex
Implementer: Codex
Reviewer: Claude
Priority: P1
Base commit: latest main at start (spec checked against `cabec9a9b7587745c41457be039b995f2fbdcc49`)
Branch/PR: `codex/T-012-midtown-streetscape-quality`
Spec: `specs/T-012-spec-v1.1.md` (approved by Martin 2026-11-22 11:46; D-036)
Scope: `index.html` + new `tools/test/midtown_streetscape_quality_check.mjs` only. First two T-010 selected buildings, east storefront (top <=2.95), posts from >=3.25, floor bands, forecourt apron x -262.8..-257.0 at y=0.18, sidewalk seams; max 3 InstancedMesh / 3 materials.
Status: PR #82 merged f31230b; Claude review PASS (17/18 mutations caught, 1 equivalent; draw calls near +3, control +0; PHONE physics median 1.228 vs same-env calibration 1.195). Claude notes: G0 done on three presets (v1 review). Known trade-off: apron has no collider, so on-foot or car wheels sink up to 0.18 m visually; Claude checks in R6 screenshots, fix would be a one-number v1.2. Claude runs all section 6 measurements (physics 1.25; near draw calls +3/+4/+5, control +0).

### T-011 Midtown West fast-travel QA entry (C; UI data; LOW risk, SMALL volume) (Done; used by Martin for T-010 acceptance)
Owner: Codex
Implementer: Codex
Reviewer: Claude
Priority: P1
Base commit: latest main at start (spec checked against `965c90e98e5e34d06345d1e97a1a984556fcb6b7`)
Branch/PR: `codex/T-011-midtown-west-travel`
Spec: `specs/T-011-spec-v1.md` (approved by Martin 2026-11-22 10:35; D-033)
Scope: `index.html` + new `tools/test/midtown_west_travel_check.mjs` only. One FAST_TRAVEL entry `MIDTOWN_W`, two i18n strings, one Missions-modal button. Codex reports verified final (x,z,h).
Status: PR #78 merged 42293df; Claude review PASS (10/10 mutations caught, browser check done). Claude notes: Spec section 8 dependency is read as the shared PR lock only (D-033), because this entry is needed for T-010 device acceptance.

### T-010 Midtown coverage facade pilot (C+; world/render; HIGH risk, SMALL volume) (Done; accepted by Martin 2026-11-22 11:15; FPS measured on the T-013 build, see T-013)
Owner: Codex
Implementer: Codex
Reviewer: Claude
Priority: P1
Base commit: latest main at start (spec checked against `f57d890d090ec43196daf962c5f63e4ec5e9faa3`; code identical to b729942)
Branch/PR: `codex/T-010-midtown-facade-pilot`
Spec: `specs/T-010-spec-v1.1.md` (approved by Martin 2026-11-22 08:57; D-031)
Scope: `index.html` + new `tools/test/midtown_facade_pilot_check.mjs` only (about 200 / 250 lines). 6 coverage buildings in the MID block (-420<x<-240, -360<z<-240), east-facing window frames, sills and roofline trim; 2 InstancedMesh registered in `FACADE.chunks`; 0 physics, 0 save fields. Claude wires the test into CI at release.
Status: PR #75 merged ae3951a; Claude review PASS (16/16 mutations caught; physics median PHONE 0.988, TABLET 1.069; draw calls near +2, control +0; DESKTOP physics unpaired, disclosed). Claude notes: G0 done (16+ coverage buildings in the block on each profile; east faces visible from the avenue). Claude runs all section 6 measurements (physics cap 1.25, near draw calls +2/+3/+4, control +0); R5 browser check is Claude-run. Device acceptance incl. `?fps=1` by Martin.

## In review
(none)

## Doing (Claude)
(none)

## Blocked
### T-002 Verify licenses of the Porsche / Lexus / Ford Sketchfab models
Owner: Martin
Priority: P2
Why: archives had no license text; needed before any public sharing.

## Inbox
(none)

## Done
### T-009 Midtown crosswalk pilot (Gemini Stage 3 first task; world/render) (Done; Martin accepted 2026-11-22; FPS not reported)
Owner: Gemini
Implementer: Gemini (Stage 3)
Reviewer: Claude
Priority: P2
Base commit: spec baseline `182a09e227049f99e3b46c4a76e3d27671cc1595` (re-record latest main at start)
Branch/PR: `gemini/T-009-crosswalks` / #71 (merged b729942, released vh-2026-11-22-05)
Spec: `specs/T-009-spec-v1.3.md` (v1.3 replaces the second intersection (-240,-360) with (-120,-360); approved by Martin 2026-11-21 23:26; D-030). Earlier: v1.2 (§6.2 physics gate, D-029) and v1.1 (D-028) stay in force otherwise.
Scope: `index.html` + new `tools/test/midtown_crosswalk_check.mjs` only (optional bench file only if Claude pre-approves). Claude wires the new test into CI at release.
Required Gemini stage: 3
Claude notes: Stage 3 trial verdict PASS (PR comment). 13 AGENTS checks re-run; 11 mutations red; physics medians (cap 1.25) PHONE_LOW 1.186/1.051, TABLET_MED 1.023/1.045, DESKTOP_HIGH 0.966/1.047, bodies/shapes +0; draw calls near +1 on all presets (limits +2/+4/+6), control +0. Martin accepted on devices 2026-11-22 08:36 ("通過"). `?fps=1` numbers for S26 Ultra / Tab S11 were NOT reported: FPS is recorded as unmeasured (spec §6.4), not as passed.

### T-008 Zone Arrival HUD (Gemini Stage 2 task 2 of 2; general HUD behavior) (Done, accepted)
Owner: Gemini
Implementer: Gemini (Stage 2; passive HUD notice using existing zone logic)
Reviewer: Claude
Priority: P2
Base commit: latest `main` at start (spec baseline `af6209d912a773d930a5520d0823d4ff2dedeee4`)
Branch/PR: `gemini/T-008` / #63 (merged 0803a21, released vh-2026-11-21-04)
Spec: `specs/T-008-spec-v1.md` (approved by Martin 2026-11-21 17:58; D-025).
Scope: `index.html` + new `tools/test/zone_arrival_check.mjs` only. Claude wires the new test into `.github/workflows/pwa-cache-check.yml` at release (A11).
Required Gemini stage: 2
Claude notes: Stage 2 task 2 verdict 通過 (PR comment). Claude re-ran all AGENTS checks + route_legality + both new tests; 6 independent mutations fail the test; headless real-teleport checks at 390x844, 844x390, 1280x800; no spawn popup; CI step wired and passed; D-013 re-checked 2026-11-21 10:49Z. Not device-measured. Martin accepted on his devices 2026-11-21 ("通過").

### T-007 Game Hub WORLD "Next Stop" card (Gemini Stage 2 first trial) (Done, accepted)
Owner: Gemini
Implementer: Gemini (Stage 2 trial; single small non-persistent UI feature)
Reviewer: Claude
Priority: P2
Base commit: latest `main` at start (spec baseline `20a793a5c37cf85d161532e1b683911c7ae4f5d6`)
Branch/PR: `gemini/T-007` / #59 (merged 670acbc, released vh-2026-11-21-03)
Spec: `specs/T-007-spec-v1.md` (approved by Martin 2026-11-21 16:36; D-024).
Scope: `index.html` + new `tools/test/explore_picks_check.mjs` only. Claude wires the new test into `.github/workflows/pwa-cache-check.yml` at release (A11).
Required Gemini stage: 2 (Stage 2 trial)
Claude notes: Stage 2 trial verdict 通過 (PR comment). Claude re-ran all AGENTS checks + new test; 5 independent mutations fail the test; headless 390/360/844x390/1280; CI step wired and passed; D-013 re-checked 2026-11-21 09:43Z. Not device-measured. Martin accepted on his devices 2026-11-21 ("通過t-007").

### T-006 zh-TW label fix: `shared_space` "Space" -> "空白鍵" (Gemini Stage 1 trial) (Done, accepted)
Owner: Gemini
Implementer: Gemini (Stage 1 trial; strings only)
Reviewer: Claude
Priority: P3
Base commit: latest `main` at start (spec baseline `6b669b8f4f796bd6e6cd6dcf07e1517f2804843d`)
Branch/PR: `gemini/T-006` / #53 (merged ffbe3f4, released vh-2026-11-21-02)
Spec: `specs/T-006-spec-v1.md` (approved by Martin 2026-11-21 15:32; D-022).
Scope: index.html only, +1/-1: zh-TW `shared_space` value. en table and HTML fallback unchanged.
Required Gemini stage: 1
Claude notes: diff exactly index.html +1/-1; Claude re-ran syntax, i18n (py+mjs), hud checks and a headless zh-TW/en probe (label 33 px, row scrollWidth == clientWidth at 390x844 forced-visible and 1280x800, 0 errors); CI green; D-013 protection re-checked 2026-11-21 08:04Z (PR required, enforce_admins true, no force push/deletion, rulesets 0). Martin accepted on his devices 2026-11-21 ("通過").

### T-005B Suburb frontage + city infill coverage (Done)
Owner: Codex
Implementer: Codex (world generation, never Gemini)
Reviewer: Claude
Priority: P1
Base commit: `0cc9aff09338ade85fd78826470053d3e5d68208`
Branch/PR: `codex/T-005B-coverage` / #47 (merged be87c2f, released vh-2026-11-21-01)
Depends on: T-005A (Done, Martin-accepted 2026-11-20)
Spec: Parts 1-3 `specs/T-005-spec-v1.md`; Part 4 `specs/T-005-spec-v2.1.md` (approved by Martin 2026-11-21 09:02; D-019).
Claude notes: round 1 (c8e395f) changes requested: physics cost of 40-unit collider cells, verge terrain fit, residual city lots; round 2 (e9a2dd4) approved. Do not weaken any hard rule if a later task revisits coverage.
Verification: code-reviewed + Claude's independent headless checks at e9a2dd4 (not device): all AGENTS checks and route legality pass; `coverage_audit --details` exit 0 (parks cover 17/101/27 phone, 27/101/43 desktop residual centers, 0 untreated); paired Cannon step median ratio 1.13 phone / 1.06 desktop (limit 1.35), city infill bodies +70/+52 (round 1: +333); full-scene draw calls vs base: suburb <= +3, city <= +5 on both profiles; verge clearance exactly +0.04 over the terrain triangles; no console errors. Martin accepted on S26 Ultra / Tab S11 on 2026-11-21 ("通過"); he did not report the `?fps=1` numbers, so no device FPS figures are recorded.

### T-005A Spawn cleanup + legal, denser traffic
Owner: Codex
Implementer: Codex (traffic/spawn/world, never Gemini)
Reviewer: Claude
Priority: P1
Depends on: T-004E (Done)
Base commit: `4c0d8db8bc603fa5786fe0a2e52ed035951a7e07`
Branch/PR: `codex/T-005A-traffic-legal` / #43 (merged d57d0db, released vh-2026-11-20-03)
Spec: `specs/T-005-spec-v1.md` Parts 1-2 (approved by Martin 2026-11-20 14:06; D-019).
Claude notes: (1) Audit script first (`tools/test/route_legality.mjs`): report route violations with coordinates before fixing; legality before density. (2) The yellow "Ferrari" is the parked Muscle 69 at (103, -14), remove only that parked car; keep the garage Muscle '69 option, saves and i18n; update `traffic_check.mjs` (vehicle list) and every fixed `WORLD.vehicles` index. (3) Traffic table in Part 2 is approved; the performance guard (+12 draw calls / +25 % physics step per preset) lets a preset keep its old count, say so in the PR. (4) Do not edit `sw.js` CACHE or docs; spec causes marked "hypothesis" must be confirmed by the audit. Martin attaches his screenshots to the Codex task.
Verification: Martin accepted on S26 Ultra / Tab S11 on 2026-11-20 ("通過", no numbers reported). Earlier: code-reviewed + headless/real-Chrome checks by Claude, round 1 R1 ramp stall fixed in e3cd24d. Known pre-existing, not fixed: R4 stall near (-4, 629), R5 (elevated ring lane) near (-572, 228). Five presets keep their old traffic count under the +12-draw guard.


### T-004E City district infill
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-004D (Done, Martin-accepted 2026-11-20)
Base commit: `5a8041d8177e38af14215a282082395fba798700`
Branch/PR: `codex/T-004E-urban-infill` / PR #34 (squash-merged dd4918d, released as `vh-2026-11-20-02`)
Spec: `specs/T-004A-spec-v1.1.md` §3.2, §3.6, §4 (T-004E row).
Claude notes: (1) Report placed building counts per district (CBD / Midtown / Old Town) for the exact same baseline build and the new build, and the increase vs the +20 / +40 / +35 % targets; record shortfalls instead of forcing overlaps (§3.2.2). (2) Every new building needs a static collider matching its visible shell down to its visible base (as in T-004C/D) and must appear in `WORLD.buildings` (map, camera blockers, facade LOD) like existing buildings; extend `collision_check.mjs` with impacts on new city buildings. (3) Clearance audit for every addition: `rectHitsElevated`, `rectHitsCurvedRoad`, grid roads and intersections with >= 3 units, depots, mission checkpoints, ramps (takeoff and landing), garage access, fast-travel arrivals, spawn and the CBD plaza. (4) Reuse the existing facade/window batching; report draw calls added on PHONE_LOW (<= 8) and DESKTOP_HIGH (<= 16) for city infill, measured with `renderer.info.render.calls` if a browser works, otherwise a structural count clearly labelled. (5) Traffic, trees, suburbs, camera, HUD, Hub, localization, economy and saves unchanged.
Verification: `code-reviewed` + headless full game (Chrome/SwiftShader, not a device). Status: Done. Martin accepted on S26 Ultra / Tab S11 on 2026-11-20 (verdict "通過", no numbers reported), including the desktop Old Town shortfall (+2.3% vs +35% target) which the release report asked him to accept or reject.
Claude review (2026-11-20): infill is a separate initialization-only parcel pass over vacant parts of the original blocks (original `blockSpecs()` results untouched): 10x10 shells, heights CBD 16 / Midtown 20 / Old Town 12, one static box each from ground to wall top, registered in `WORLD.buildings`, `WORLD.roofs` (map, facade, camera blockers); three instanced shell batches reusing existing wall materials. Placed counts, PHONE_LOW: CBD 10->12 (+20.0%), Midtown 12->17 (+41.7%), Old Town 30->41 (+36.7%); DESKTOP_HIGH: CBD 27->33 (+22.2%), Midtown 18->26 (+44.4%), **Old Town 87->89 (+2.3%, 29 short of the +35% target)**. The desktop Old Town shortfall is real: of the candidates tried, 2259 failed the 3-unit gap to an original building, 773 the 10-unit street-tree/sidewalk strip, 225 had no facade cell, 116 hit elevated/curved road; no clearance was relaxed (§3.2.2). Claude fixed one defect (1af0de3): infill facades were flush with the shell wall and z-fought on tablet/desktop quality (the facade kit is skipped on PHONE_LOW); infill facade offset is now 0.06. Real `renderer.info.render.calls`, PR minus base at the same pose: DESKTOP_HIGH +1..+2, TABLET/MED +1..+3 (budget +8 / +16). 216 full-game impacts on all 18 PHONE_LOW shells (4 axes x 20/60/120 km/h): 0 runs without contact, 0 pass-through; no prop, lamp or tree inside any footprint; smoke + offline OK. NOT verified: device FPS/heat, real-device look, PWA update on an installed app. Cosmetic: facade window frames on infill show the flat shell colour (no interior-mapped glass) and 16/20 m shells have a plain wall above the 12 m facade band.

### T-004D Suburban variety (Option B) and increased structure density
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-004C (Done, Martin-accepted 2026-11-19)
Base commit: `dab2ba607ac77e706e82a947c3ce171ef5c45311`
Branch/PR: `codex/T-004D-suburb-variety` / PR #31 (squash-merged 17c16b3, released as `vh-2026-11-20-01`)
Spec: `specs/T-004A-spec-v1.1.md` §3.3 Option B, §3.4, §3.6, §4 (T-004D row).
Claude notes: (1) Every new structure needs a collider that covers its visible foundation on slopes, like the T-004C house fix (box from base bottom to wall top, base footprint); keep `house.collider`-style mapping for each structure so alignment can be tested, and extend `collision_check.mjs` to all seven types. (2) Keep `WORLD.suburbHouses` usable by the world map (§3.4.6) and keep the T-004C spatial grouping (<=16 shapes per body); report the new body count. (3) Trees: new parcels must not overlap existing tree trunks; drop or skip a parcel rather than moving trees unless the tree sits on a road. (4) Report placed counts per type and zone against the Option B shares and the >=1.40x baseline, draw calls added on PHONE_LOW and DESKTOP (limits +20 / +30), and headless physics step cost.
Verification: `Martin-accepted` (2026-11-20, S26 Ultra / Tab S11 device test) + `code-reviewed` + headless full game (Chrome/SwiftShader).
Claude review (2026-11-20): seven Option B types at exact shares (210 phone / 390 desktop, 1.62x / 1.81x baseline, residential 87%); placement rules per §3.4; one foundation-to-wall-top box per structure; 2 opaque + 1 roof material, vertex colors, no per-building textures. Claude fixed one defect (2916bab): candidates were taken in road order, so on phones Maple Ave fell from 39 to 20 houses (aerial view almost empty), Hillcrest was bungalows only and Valley Loop empty; a golden-ratio stride now spreads each type. Zones Main/Maple/Hillcrest/Valley: phone 50/39/41/0 -> 47/35/60/68, desktop 50/39/62/64 -> 96/75/102/117, all mixed. PHONE_LOW renderer draw calls at 8 suburb views: +7 at most (limit +20). Full game: 42/42 downhill foundation impacts (2 steepest per type x 30/60/120 km/h) stopped outside, upright; smoke + offline OK. Walls are flat vertex colours with box windows/doors (old siding texture removed). NOT verified: desktop draw calls (headless fell back to mobile profile), device FPS/heat, reachability of 28-unit rear rows on foot.

### T-004C Tree and existing house collision repair
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-004B (Done, Martin-accepted 2026-11-19)
Base commit: `e9c8229b218946954e8d6d3a80dab096379fab76`
Branch/PR: `codex/T-004C-collisions` / PR #28 (squash-merged 06e0514, released as `vh-2026-11-19-19`)
Spec: `specs/T-004A-spec-v1.1.md` §3.5, §3.6, §4 (T-004C row), §5.1 items 4–7.
Claude notes: prefer upright `CANNON.Box` trunks over `CANNON.Cylinder` (box chassis vs cylinder is a costly convex test); preallocated pool, add/remove only on the 0.5 s grid refresh, update AABBs after moving static bodies, immediate refresh on teleport; house compound bodies regrouped by spatial cell must not increase total body count.
Claude note (T-004B context): ordinary traffic now freezes off screen and is woken by `updateTrafficPhysics()` (see HANDOFF "Traffic (T-004B)"). Tree trunk bodies must collide with active traffic too; a frozen traffic car is out of the world, so §3.5 "do not deactivate colliders near an AI car physically interacting with the tree" only concerns active cars. Keep the house-collider Y fix and spatial regrouping in this PR; do not change traffic rules.
Verification: `Martin-accepted` (2026-11-19, S26 Ultra / Tab S11 device test) + `code-reviewed` + headless full game (Chrome/SwiftShader).
Claude review (2026-11-19): one preallocated upright Box per tree (693 phone / 1,216 desktop), 32-unit grid, 0.5 s refresh, 140/180 hysteresis, immediate refresh on init/teleport, occupancy deferral, retention near active cars; house bodies spatially regrouped (same body count, <=16 shapes) with the Y offset fixed; two trees on the Chiliad link moved off the road with their proxies. Claude fixed one defect (1f9634b): house boxes started at the foundation top, so on slopes (up to 2.49 units of grey foundation exposed; 70 of 130 houses > 0.8) the car went under the wall box and 1.1 units into the foundation; boxes now span y - 2.8 to the wall top with the foundation footprint. Full game: 6 steepest houses x 30/60/120 km/h stop outside the foundation, upright; 36/36 trunk runs (4 palm, 4 pine, 4 broadleaf x 20/60/120 km/h) hit with no pass-through; walking blocked; PHYS_DEBUG aligned; smoke and offline reload OK. Physics step + managers (headless median ms): PHONE_LOW 4.1 -> 4.2 spawn, 3.9 -> 4.3 suburb, 3.1 -> 3.5 hill; TABLET_MED within noise. NOT verified: device FPS/heat, feel of scraping along walls.

### T-004B Traffic population + Ferrari exclusion
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-004A (approved, D-017); no other active code PR
Base commit: `5dd882ac9c1cf66ed910c600f6f619f4dfa2a5a7`
Branch/PR: `codex/T-004B-traffic` / PR #25 (squash-merged 89f1a18, released as `vh-2026-11-19-18`)
Spec: `specs/T-004A-spec-v1.1.md` §3.1, §3.6, §4 (T-004B row), §5.1 items 1–3 and 8.
Acceptance (spec §4): §3.1 pool table exactly; 0 ordinary AI Ferrari; 5 fresh / 5 recycled loads; spawn separation (>=20 units between cars, >=25 from player's car) and 30-unit insertion clearance; no recycle within 120 units; syntax + offline; measured nearby/visible counts at 10 viewpoints vs baseline.
Claude notes: (1) Every ordinary AI car is a full `RaycastVehicle` (4 wheel raycasts per physics step); doubling the pool is the main phone-CPU risk, so §3.1 item 5 (physics active only near the player, safe re-activation of frozen far cars) must be implemented, and the PR must report `physicsWorld.step` cost before/after (headless numbers labelled as headless). (2) Current code already gives ordinary traffic `model: 'kenney'`; find and fix the real path where Ferrari appears on NPC traffic (or show none exists) instead of assuming. Parked/selectable cars and the player Ferrari stay unchanged. (3) No per-frame allocations in traffic loops; saves, missions, police and controls unchanged.
Verification: `Martin-accepted` (2026-11-19, S26 Ultra / Tab S11 device test) + `code-reviewed` + headless full game (Chrome/SwiftShader).
Claude review (2026-11-19): pool table exact; ordinary AI forced to Kenney with both Ferrari paths guarded (Ferrari investigation: no current ordinary-AI Ferrari path; 0 Ferrari in every run); spawn 20/25, insertion 30, no recycle within 120 or while visible; freeze/wake reuses the preStep callback and resets body/wheel state. Claude fixed one defect (19b4a97): freezing every car beyond 200 units froze most cars the player could see (TABLET_MED downtown: 10 of 13 on screen standing still); now cars beyond 200 freeze only after 2 s off screen and wake when they come on screen (`TRAFFIC.hideGrace`). Full game, 10 viewpoints summed: nearby cars PHONE_LOW 8 -> 51, TABLET_MED 12 -> 97; on screen 8 -> 19 / 10 -> 24, none frozen. Full-city physics step + vehicle updates (headless, median ms): PHONE_LOW about equal to baseline (4.7 -> 4.6 downtown), TABLET_MED +7-28% (6.2 -> 6.6 downtown). Smoke: driving, fast travel (no frozen car within 160), race, delivery, police, garage, save reload, offline reload, no errors. Suburbs/highway still show little traffic on screen. NOT verified: device FPS/heat (spec §3.6 routes), visible wake-up pop-in, rendering cost of more cars on screen.

### T-004A Living City 2.0 Specification v1.1
Owner: ChatGPT
Reviewer: Claude
Priority: P1
Depends on: T-003 pipeline (Done)
Base commit: design base `79ba05bcdf4def80ad4d2bd96cd3abba86d9baf6`; spec archived on `main` in PR #23 (a53d0ba)
Branch/PR: PR #23 (docs, archive); registered in the docs PR that follows it
Output: `specs/T-004A-spec-v1.1.md` (verbatim) defining T-004B..E. Suburban style: **Option B — Mixed American Small Town** (Martin, 2026-11-19 17:28).
Verification: `designed / Martin approved` (2026-11-19). Nothing measured; no code written.
Review notes: code facts checked against main 30514a9 — traffic pool table in §2 matches `DENSITY` presets; suburb collider Y-offset bug and missing tree trunk bodies confirmed. Ordinary AI traffic is created with `model: 'kenney'` and does not reach `applyFerrariModel()` in current code, so T-004B must first locate where Ferrari traffic is actually seen. Spec text still says "proposed; NOT approved" and §2/§6.5 still describe T-003D/E as pending because it is stored verbatim; approval and scheduling are recorded in D-017 and here. All approved numbers (traffic table, building shares/caps, collider tolerances, activation radii, FPS targets) are binding as written.

### T-003E Bilingual interface (English / Traditional Chinese)
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-003D (Done, Martin-accepted 2026-11-19)
Base commit: `4bf6d967935c0e678ad29a2c420d17ad630c76da`
Branch/PR: `codex/T-003E-i18n` / PR #20 (squash-merged a9de637, released as `vh-2026-11-19-17`)
Spec: `specs/T-003A-spec-v1.1.md` sections 6, 8, 10. String table, language selector in SETTINGS, `vh_save.language` (new field, default-safe), complete player-visible translation, CI check for leftover CJK, live panel refresh, old saves keep working.
Claude notes: (1) Default policy needs "new player vs existing save": decide by whether `vh_save` existed before this load (no key = new = English; key without `language` = existing = zh-TW). (2) Dynamic strings (e.g. `showBanner` calls, delivery/mission text, reward messages from T-001B) must go through the table. (3) Existing `vh_settings` holds other settings; keep language in `vh_save` as specified.
Claude note (4): the language selector goes in the SETTINGS tab of the Game Hub (`#settings-modal` inside `#quick-actions`, see HANDOFF "Game Hub (T-003D)"); Hub tab labels, Hub title/close aria-labels, map chips/detail text, and the T-003C/D aria-labels are player-visible and must be translated too. `hud_layout_check.py` already sets English-length labels; keep it passing with the real strings.
Verification: `Martin-accepted` (2026-11-19, S26 Ultra / Tab S11 device test) + `code-reviewed` + headless (Chrome/SwiftShader).
Claude review (2026-11-19): approved with no code changes. 318-key en/zh-TW table; new player = English, existing save without language = zh-TW, valid choice wins, only `SAVE.language` added and unknown fields preserved; live refresh of panels, aria, map chips/selection, garage, mission/delivery/pursuit HUD and active banner; manifest href and `<html lang>` follow the language; both manifests precached. All five automated checks PASS (i18n_check .py/.mjs, syntax, hud, camera); `hud_layout_check.py` PASS with real strings, 11 viewports x 2 languages; live headless: new-player English with no CJK left in visible DOM/Hub (only full-width "＋" on map zoom, cosmetic), legacy save boots zh-TW with all fields kept, language persists across reload, delivery and map selection switch live, both manifests served offline. CACHE bumped for the PRECACHE change. NOT verified: real device, whether an already-installed PWA picks up a runtime manifest href change, FPS.

### T-003D Minimap-driven Game Hub
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-003C (Done, Martin-accepted 2026-11-19)
Base commit: `d96335833dba1207ab693a70dd0d77c91d477019`
Branch/PR: `codex/T-003D-game-hub` / PR #17 (squash-merged 872ab73, released as `vh-2026-11-19-16`)
Spec: `specs/T-003A-spec-v1.1.md` sections 5, 8, 10. All existing toolbar actions through the Hub; mission/garage/map/settings preserved; correct modal and input handling; `closeModals` flow and the delivery fast-travel block preserved.
Claude note: T-003C left an interim `#quick-actions` dialog (opened by tapping `#radar-container`) holding all old toolbar buttons with their original IDs, the crate counter and RPM/nitro bars; the Game Hub replaces this dialog, keeps those IDs/handlers working, and keeps the radar draw skip while the Hub is open (`RADAR` in index.html, see HANDOFF "HUD (T-003C)").
Claude note: spec lists an "airport stunt" mission; no such name exists in code today. Map it to the existing STUNT mission and do not add a new one.
Verification: `Martin-accepted` (2026-11-19, S26 Ultra / Tab S11 device test) + `code-reviewed` + headless (Chrome/SwiftShader).
Claude review (2026-11-19): one `<dialog id="quick-actions">` with MAP/MISSIONS/GARAGE/WORLD/SETTINGS tabs holding the original panels and IDs; `closeModals` is the single close path (Escape, M, ✕, wm-close); opening releases held input; map timer and pointers cleared off the MAP tab; radar suppressed while open; delivery fast-travel block kept (message also in the map panel). Claude fixed one defect (9eae832): banners were hidden under the modal's top layer, so "not enough cash", purchase, upgrade, quality, camera and sky feedback was invisible; `#notice-area` now moves into the Hub while it is open. `hud_layout_check.py` PASS for 11 viewports x 2 label languages, including all five panels; live headless flows: Esc/M/focus, garage insufficient cash/purchase/paint/upgrade/summon, WORLD/SETTINGS, race start/cancel, delivery blocks travel, no errors. NOT verified: real touch pan/pinch, notch safe areas, device FPS.
Notes: at 800x360 the map area is small but usable; the 3D scene still renders behind the opaque Hub (skipping it would need a design decision, spec §5).

### T-003C Responsive HUD, radar optimization and pedals
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-003B (done, accepted by Martin 2026-11-19)
Base commit: `b05cfd559ef7dcce516be7507dc17b924433ff27`
Branch/PR: `codex/T-003C-hud` / PR #14 (squash-merged db06aa2, released as `vh-2026-11-19-15`)
Spec: `specs/T-003A-spec-v1.1.md` sections 3 (HUD, tablet landscape, compact fallback, pedal design), 4 (minimap rules), 8 (layout matrix), 10 (release gates), 11 (out of scope). The spec file is the authority; this entry points to it and adds Claude's clarifications.
Output: HUD and visual-controls PR only. No camera, Game Hub, localization, economy, physics or input-logic changes.

Acceptance (from spec sections 3, 4, 8, 9, 10):
1. Default gameplay HUD shows only: minimap/Hub entry, cash, speed and gear, wanted level when active, essential mission progress when active, touch steering and driving controls, contextual enter/exit, short reward/warning notices. At least 55% of viewport width stays clear in the centre.
2. Tablet landscape (viewport >= 960 x 560 CSS px) uses the spec's component placement and sizes (minimap 112-128 px top-left, cash+speed 160-196 px top-right, steering 72-88 px bottom-left, gas 64x118 and brake 64x100 bottom-right, nitro/handbrake 48-56 px, horn/enter-exit >= 44x44). Safe-area insets plus 12-20 px padding, no overlaps, no horizontal scroll.
3. Compact fallback below 960 x 560 and the extra-short mode below 430 px height as specified; every touch target >= 44x44 CSS px; steering and gas/brake stay multitouch-capable.
4. Validate the matrix in spec section 8 (1280x800, 1024x768, 960x540, 844x390, 800x360, resized/multi-window) with no overlap, no unreachable buttons, readable text, and no stuck steering/gas after rotate or resize.
5. Pedals: graphite/metal CSS look (palette in spec 3.4), GAS taller and narrower with vertical grooves, BRAKE shorter and wider with horizontal grooves, slight press movement. Look and position only: `INPUT.forward/backward/left/right`, nitro (shift) and handbrake (space) bindings and behavior unchanged. No analog throttle.
6. Minimap reuses the existing `radar-canvas` and `drawRadar()`: ~10 Hz normally, 8 Hz allowed on LOW quality, no second minimap, no extra Three.js renderer or 3D camera, no continuous redraw while hidden, keep waypoint/police/delivery/mission icons, no growth of canvas backing resolution.
7. No feature functionality removed (see Claude clarification 1). Saves, missions, offline play unchanged.
8. `python3 tools/test/syntax_check.py` passes; `sw.js` CACHE untouched; PR reports phone/tablet performance impact honestly. Headless numbers are labelled `measured (headless)`; real-device FPS is Martin's.

Claude clarifications (reviewer notes, 2026-11-19):
1. The spec removes the permanent 8-button toolbar here but the Game Hub arrives only in T-003D. This task must keep every existing action reachable through an interim entry (for example tapping the minimap opens a simple panel with the existing actions: quality, mission, garage, cop chase, radio, camera, sky, settings). T-003D replaces that panel with the full Hub. Do not delete the underlying handlers or element IDs.
2. `radar-canvas` is 140x140 backing pixels, enough for the 112-128 CSS px target; do not enlarge it.
3. No `safe-area` handling exists in `index.html` today; add it.
4. Existing HUD element IDs used by code and tests (`hud-cash`, `hud-speed`, `hud-gear`, `hud-stars`, `hud-crates`, `mission-panel`, `pursuit-hud-panel`) should stay so game logic keeps working.
5. Verified existing behavior to keep: `touch-action`/pointer handling on `touch-controls` (steering and gas/brake simultaneously), `bindHold('btn-drive-gas','forward')`, `bindHold('btn-drive-brake','backward')`.
6. Real-device S26 Ultra / Tab S11 FPS and layout acceptance belong to Martin after release.

Verification: `Martin-accepted` (2026-11-19, S26 Ultra / Tab S11 device test) + `code-reviewed` + headless (Chrome/SwiftShader).
Claude review (2026-11-19): spec sizes match (tablet 120/80/64x118/64x100/50, compact 96/64/58x100/60x88, short 84/56/50x84/54x74, targets >= 44 px); radar reuses the 140x140 canvas, 10 Hz / 8 Hz LOW, no draw while hidden/dialog/overlay; bindings unchanged plus pointercancel and resize/orientation/blur/visibility release. Claude fixed one defect (eb8b04d, CSS only): at 800x360 the pursuit bar covered horn/enter-exit, and on narrow/portrait screens the mission line covered the pursuit bar. `hud_layout_check.py` then PASS for 11 viewports x 2 label languages (1280x800, 1024x768, 960x540, 915x412, 844x390, 800x360, 667x375, 568x320, 640x480, 540x768, 412x915); live headless run: no errors, all dialog actions work, gas+steer together and release, keyboard W/M work, seeded save survives reload. NOT verified: radar Hz under real rendering (headless ~0.6 FPS), real multitouch, notch safe areas, S26 Ultra / Tab S11 FPS and feel.
Visible changes for Martin to judge: the 8-button toolbar, nitro/RPM bars and crate counter now live in the minimap menu (tap the minimap); long enter/exit labels truncate with an ellipsis.

### T-003B Third-person camera tuning
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-003A (approved, done)
Base commit: latest `main` (Claude reports the SHA when this task is unlocked)
Branch/PR: `codex/T-003B-camera` / PR #10 (squash-merged d0e97c1, released as `vh-2026-11-19-14`)
Spec: `specs/T-003A-spec-v1.1.md` section 2 (camera), section 10 (release gates), section 11 (out of scope). The spec file is the authority; this entry only points to it.
Output: Camera-only PR. No HUD, minimap, Hub, localization, input or physics changes.

Acceptance (from spec section 2 and 10):
1. One named camera configuration block holds all defaults: on-foot 4.2 / 12° / 1.55; Chase Near 7.2 / 10° / 1.10; Chase Far 10.5 / 14° / 1.10 (distance / pitch / target height, world units).
2. Hood and bird's-eye cameras unchanged. Pinch/wheel zoom and manual yaw/pitch preserved.
3. Recenter to heading after 2 s without camera input; smooth follow lag; less high-speed shake.
4. FOV: 60° normal, progressive widening to max 68°, nitro max 72°, applied smoothly.
5. Building collision avoidance preserved; smooth distance recovery when an obstacle clears; no jitter near walls, ramps, hills, overpasses.
6. No per-frame allocations in the camera path.
7. `python3 tools/test/syntax_check.py` passes; `sw.js` CACHE untouched; saves, missions, controls and offline play unchanged.
8. PR states phone/tablet performance impact honestly; no `measured` claims. Martin does final hand acceptance on S26 Ultra and Tab S11 (city, mountain road, elevated highway, collisions, manual rotation).

Claude reviewer notes (from `index.html`, 2026-11-19):
- Mode map today: `STATE.cameraMode` 0 = near (dist 8.8, pitch 0.24 rad), 1 = far (13.5, 0.36 rad), 2 = hood, 3 = bird. Recenter delay today 1.5 s; FOV today 62 base, up to +14 with speed, +6 nitro; shake above 150 km/h.
- The hood/bird branch currently does `new THREE.Vector3(...)` every frame inside `updateCameraAndLights`; reuse a module-level vector while touching this function (in scope: spec item "avoid per-frame allocations").
- Existing camera collision uses `CAM.raycaster` against `WORLD.cameraBlockers`; keep it, add smoothing on the recovery side only.

Verification: `code-reviewed` + headless (Chrome/SwiftShader, not a device): Claude approved PR #10. CI check+syntax pass; `camera_check.mjs` PASS. Headless full-game run: no startup errors, saves reload intact, near/far distance 7.5/10.8, FOV rest 60 and 66.9 at 216 km/h, 21 spots x 4 headings x 100 frames with 0 obstructed frames (baseline main: 4), teleport first-frame distance 7.5 (baseline 545). NOT verified: real touch, S26 Ultra / Tab S11 feel and FPS, long drives (mountain, elevated road, collisions), enter/exit-car camera transition feel (>=40-unit teleports now cut instead of easing, by design). Martin accepted T-003B by hand on his devices on 2026-11-19 (verdict only; no FPS numbers reported, so nothing is `measured`).

### T-003A Immersive Gameplay UX Specification v1.1
Owner: ChatGPT
Reviewer: Claude
Priority: P1
Depends on: T-001B
Base commit: design base `5937859ff7160851e7342359b576a45c5177d423`; spec archived on `main` in PR #8 (ea43ece)
Branch/PR: PR #8 (docs, archive); registered in the docs PR that follows it
Output: `specs/T-003A-spec-v1.1.md` (verbatim) defining T-003B..E.
Verification: `designed / Martin approved` (2026-11-19). Not device-measured; no code written. Spec targets: Samsung S26 Ultra and Samsung Tab S11, 30 FPS default; tablet landscape layouts 1280x800, 1024x768, 960x540; real-device FPS must be reported by Martin before anything is marked `measured`.
Review notes: spec names verified against `index.html` (`radar-canvas`, `drawRadar`, device presets, existing 30 FPS cap for phone/tablet). Spec text still says "awaiting Martin's approval" because it is stored verbatim; the approval is recorded in D-015.

- T-000 Collaboration docs created and migrated to COLLAB v2 (2026-11-18)

### T-001B Economy implementation
Owner: Codex
Reviewer: Claude
Priority: P1
Depends on: T-001A
Base commit: Latest `main` after approved documentation is merged
Branch/PR: `codex/T-001B-economy` / PR #3 (squash-merged 0412cbd)
Output: Minimal implementation PR following the complete approved T-001A specification above.

Acceptance:

1. Apply all approved reward and time formulas.
2. Preserve existing car prices, six depots and game features.
3. Implement ramp, airtime, mission and police reward cooldowns.
4. Prevent duplicate rewards and fast-travel delivery shortcuts.
5. Preserve all existing save fields and owned cars.
6. Persist new crate and cooldown information safely.
7. Pass `python3 tools/test/syntax_check.py`.
8. Report actual automated/headless checks without claiming unperformed real-device testing.
9. Claude reviews correctness, regressions, mobile effects, and save compatibility.
10. Martin performs final gameplay acceptance.

Verification: Claude review approved. CI check+syntax pass. Headless Chrome on the PR build: delivery 974 m → reward 1520, limit 183, early pay 1820 (matches formula); DRIFT/RACE/STUNT pay 1200/1400/1600 once, replay inside cooldown pays $0; crate +$400 once, persists across reload; no page errors. Claude fixed stale mission-menu reward text. NOT auto-verified: airborne reward trigger/cap, ramp repeat cooldown feel, real-device performance → Martin to check in play. Non-blocking: clamp cooldown if system clock moves backwards.

### T-001A Economy balance spec
Owner: ChatGPT
Reviewer: Claude
Priority: P1
Depends on: —
Base commit: `265b61289f7ce9edb8c105bb8fc1939365289aa8`
Branch/PR: Not applicable to design
Verification: `designed` — source code reviewed, Martin approved 2026-11-18. No human playtest or performance measurement completed.
Output: Approved Economy Balance Specification v1.0, reproduced below.

**Approved specification**

**A. Starting economy and progression**

- Starting cash: $3,500.
- Lexus LC 500: $18,000.
- Porsche 911: $25,000.
- Default Ferrari remains free.
- Engine upgrades remain $1,000 per level.
- First Lexus purchase target: 20–35 minutes of mixed gameplay.
- Porsche purchase target: 55–90 minutes cumulative gameplay, assuming Lexus was bought first.

**B. Delivery jobs**

Keep all six depots, existing pickup and delivery conditions, and destination range of 320–1,500 metres.

- BaseReward = roundTo10(350 + Distance × 1.2)
- TimeLimit = round(75 + Distance / 9) seconds
- Early delivery (remaining time >35% of initial limit): 1.20× base
- On-time delivery: 1.00× base
- Late delivery: 0.50× base
- Round final payment to nearest $10.
- No automatic expiration for late deliveries.
- Disable fast travel during an active delivery.
- Distance refers to straight-line distance; no route-finding algorithm is required in this release.

| Distance | Base | Limit | Early | Late |
|---|---:|---:|---:|---:|
| 320 m | $730 | 111 s | $880 | $370 |
| 900 m | $1,430 | 175 s | $1,720 | $720 |
| 1,500 m | $2,150 | 242 s | $2,580 | $1,080 |

**C. Stunt jumps**

- First successful completion of each unique ramp: $900.
- Seven unique ramps; total initial-completion reward: $6,300.
- Repeat reward = min(450, 180 + 10 × round(Distance / 20)).
- Same ramp: maximum one repeat payout every 120 seconds.
- Repeat ramps and generic airtime rewards share a 90-second global payout cooldown.
- First-time ramp completion is exempt from repeat-reward cooldown restrictions.
- One jump must not pay both ramp and generic airtime rewards.

**D. Generic airtime rewards**

- Reward = min(400, round(AirTime × 150)).
- Minimum qualifying airtime: 0.65 seconds.
- Require genuine airborne and landing detection using `raycastResult.hasHit`.
- Maximum payout: $400 per landing.
- Shared 90-second global cooldown with repeat ramp rewards.
- Do not use cannon-es `isInContact`.

**E. Other income sources**

| Source | Approved payment |
|---|---:|
| Collectible crate | $400 |
| Race mission | $1,400 |
| Drift mission | $1,200 |
| Airport stunt mission | $1,600 |
| Successful police escape | $600 |
| Arrest fine | -$300 |

- Fifteen collectible crates, collectible once per save.
- Each mission type has its own 300-second payout cooldown.
- Police escape payout cooldown: 600 seconds.
- Replaying a mission during cooldown remains allowed without an additional payout.
- Cooldown information must be understandable in the UI.
- Cooldowns must remain effective after reloading the game.

**F. Save compatibility**

Preserve `localStorage` key `vh_save` and all existing fields: `cash`, `owned`, `jumps`, `deliveries`, `upgrade`.

Add compatible fields with safe defaults:

- `collectedCrates`
- `rewardCooldowns`

Do not reset current cash, owned cars, jump progress, deliveries or upgrades. Older saves lack crate history; initialize new tracking safely without claiming old collections can be reconstructed.

**G. Progression reference scenarios (design estimates)**

First purchase:

- 7 normal 900 m deliveries: $10,010
- 3 first-time ramps: $2,700
- 2 crates: $800
- 1 race: $1,400
- Total earned: $14,910
- Starting cash + earnings: $18,410
- Lexus purchase leaves $410.

Second purchase after Lexus:

- 12 normal 900 m deliveries: $17,160
- 4 first-time ramps: $3,600
- Airport stunt: $1,600
- Drift mission: $1,200
- 2 crates: $800
- Police escape: $600
- Total earned: $24,960
- With $410 balance: $25,370
- Porsche purchase leaves $370.

These are planning calculations, not measured gameplay results.

### T-019 WE-04 Road & World Renaissance (series umbrella, not a code task) (Registered 2026-12-04, D-122)
Owner: Claude-review
Spec: `specs/WE-04-Master-Spec-v1.0.md` + `specs/WE-04-g0-review-v1.0.md` (C1-C15)
Status: Registered; only T-019A1 is authorized. Every later node (A2, B1.. H) needs its own spec, G0, Martin approval and registration. Not authorized: production migration, road/terrain/building changes, asset import, CACHE, budget promotion.

### T-019A1 WE-04A1 Existing Road Inventory and Read-only Land/Dependency Audit (verification-only, LOW risk, LARGE volume) (Registered 2026-12-04, D-122)
Owner: Claude-review
Implementer: Gemini (Antigravity, Stage 3); verification-only, tracked files 0, runtime 0, no PR
Reviewer: Claude-review; Martin accepts
Priority: P1
Base commit: exact main SHA in Claude's Gemini handoff (after the docs PR merges)
Spec: `specs/WE-04A1-spec-v1.0.md` + `specs/WE-04-g0-review-v1.0.md` (C1-C15) + `specs/we04/a1/prestart_audit.md`
Scope: R01-R07, gates A1-01..10, NC-A1-01..10, staged Stage 1/2/3 with Claude checkpoints; evidence under `specs/we04/a1/` by Claude only.
Status: ACCEPTED by Martin 2026-12-04 (D-123); Stage 1, Stage 2 Rev 2 and Stage 3 independently verified by Claude with open notes (`specs/we04/a1/claude_verification.md`). Not authorized: A2, road construction, asset import, CACHE, budget promotion.

### T-019A2 WE-04A2 Cross-device World & Existing Asset Inventory (verification-only, LOW risk, LARGE volume; staged) (Registered 2026-12-04, D-124)
Owner: Claude-review
Implementer: Gemini (Antigravity Stage 3); verification-only, tracked files 0, runtime 0, no PR
Reviewer: Claude-review; Martin accepts
Priority: P1
Depends: T-019A1 accepted (D-123); WE-03 closure (D-121); master D-122 with C1-C15; A2 G0 (A2-C1..C12) and pre-start
Base commit: exact main SHA in Claude's Gemini handoff (after the docs PR merges)
Spec: `specs/WE-04A2-spec-v1.0.md` + `specs/WE-04A2-g0-review-v1.0.md` + `specs/we04/a2/prestart_audit.md`
Scope: R01-R08, gates A2-01..10, NC-A2-01..12; S1 world (33 loads, limit 1,100 lines), S2 assets (limit 800), S3 baseline and handoffs (limit 800), total <= 2,700; evidence under `specs/we04/a2/` by Claude only, raw archives external.
Status: Stages 1-3 delivered and verified by Claude-review (D-125; evidence `specs/we04/a2/`, files of record in `claude_verification.md`); Stage 3 window 30 frames by Martin's scope revision. ACCEPTED by Martin (驗收, 2026-12-05, D-125); authorizes only proposing B1. Not authorized: B1 or C1 PR, B1, C1 or later nodes, runtime change, canonical layout, road construction, building replacement, asset import, CACHE, release, budget promotion.

### T-019B1 WE-04B1 Canonical World Data Contract & Identity Resolution (offline documentation/verification only, LOW risk, LARGE volume) (Registered 2026-12-05, D-126)
Owner: Claude-review
Implementer: Codex (Martin selected A, D-071/D-081); scratch-only, tracked files 0, runtime 0, no PR (delivery exception D-126)
Reviewer: Claude-review; Martin decides Q1/Q2/Q3 and accepts
Priority: P1
Depends: T-019A2 accepted (D-125); master D-122 C1-C15; B1 G0 (B1-C1..C10); pre-start PASS
Base commit: exact main SHA in Claude's Codex handoff (after the registration docs PR merges)
Spec: `specs/WE-04B1-spec-v1.1.md` + `specs/WE-04B1-g0-review-v1.0.md` + `specs/we04/b1/prestart_audit.md`
Scope: B1-Q -> Martin decision gate -> B1-D -> B1-V; gates B1-01..10, NC-B1-01..20; scratch 600/500/600, total 1,700 physical source lines; mandatory Stage 1 archive (SHA in D-126); evidence under `specs/we04/b1/` by Claude only; B1-specific waiver (D-126).
Status: Stage Q delivered and independently verified (D-127; evidence `specs/we04/b1/`, archive sha a3ec46a6…); line-audit gap recorded and accepted by Martin; Stage Q is NOT a gate PASS. Martin decided Q1=H-C, Q2=C-C, Q3=DEFER (D-128; policy decisions only, UR-A2-015/016 stay unresolved). Spec v1.2 addendum approved (D-129, contract-only freeze, migration scope empty). Stage D delivered and verified (D-130); Stage V attempt 1 FAILED (V-F01 schema dispatch gap, V-F02 602/600 lines; D-131); Rev 2 path A (D<=500, V<=600, total 1,700) pending Claude's handoff; final acceptance is Martin's separate decision. Not authorized: canonical layout, B2/B3/C1, runtime change, asset import, CACHE, release, budget promotion.
Accepted 2026-12-07 (D-134): contract-only acceptance by Martin; B2 stays BLOCKED, migration scope empty; recorded cap breaches accepted; UR-A2-015/016, Q3, all 25 UR, DISC-01..05 and A1 notes stay OPEN. B2/B3/C1 not authorized.

### T-019B1.5 WE-04B1.5 Migration Eligibility & Minimum Viable Pilot Scope (offline audit only, LOW risk while zero-runtime, LARGE volume; staged) (Registered 2026-12-07, D-135/136/137)
Owner: Claude-review
Implementer: Claude (Claude-impl; Martin selected under D-071/D-081, D-135); scratch-only, tracked files 0, runtime 0, no PR (delivery exception D-137); independent fresh Claude-review and Codex archive review
Reviewer: Claude-review (fresh) + Codex; Martin approves shortlist, accepts the audit and separately decides any scope
Priority: P1
Depends: T-019B1 accepted (D-134); master D-122 C1-C15 as amended by D-136; B1.5 G0 (`specs/WE-04B1.5-g0-review-v1.0.md`, conditions A-C); pre-start PASS WITH GATED ITEMS (`specs/we04/b1_5/prestart_audit.md`)
Base commit: exact main SHA in Claude's executor handoff (after the registration docs PR merges)
Spec: `specs/WE-04B1.5-spec-v1.1.md`
Scope: P1 (source gate, M06 static probe first, exact 33-load intersection, shortlist) -> P2 (dossiers) -> P3 (validation, independent reviews, decision package); gates M01..M10, NC-M01..21 (28 variants) plus applicable B1-01..10 / NC-B1-01..20; caps P1 500 / P2 750 / P3 500, cumulative 2,000 normalized authored lines; universe narrowed at pre-start to the 12 CITY_ORIGINAL seeds (all 53 CITY_INFILL seeds share compound collision bodies with Legacy buildings; P1 recomputes this); decorations default 0; scope 1-4 edge-connected 128 m chunks, 1-8 core buildings; evidence under `specs/we04/b1_5/` by Claude only; no-measurement disposition (D-135) valid only while runtime is byte-identical.
Status: P1 executed and reviewed 2026-12-07 (Claude-review APPROVE WITH CONDITIONS, Codex complete review APPROVE WITH CONDITIONS, D-138): EARLY_STOP/EMPTY, 65 keys in the 33-load intersection all BLOCKED, no shortlist, P2/P3 not started; final negative-audit acceptance D-140. An empty or blocked result is a valid audit outcome and never migration readiness. Not authorized: migration scope, canonical layout, B2/B3/C1, runtime change, asset import, CACHE, release, budget promotion.

### T-019B1.6 WE-04B1.6 Runtime Ownership Evidence (isolated observation only, HIGH risk, LARGE volume; staged, P1 only released) (Registered 2026-12-07, D-141..D-146)
Owner: Claude-review. Implementer: Claude (Claude-impl), scratch-only, archive delivery (D-144). Reviewers: fresh Claude-review + Gemini (D-142, COLLAB v3.8 section 1.1, D-139; first Gemini review adds the extra Claude-review sample). Spec: specs/WE-04B1.6-spec-v1.1.md (sha256 f9d394ff89bbfbd9e0cf840e40514f33849ce67e75e56e0c7b1da4e7dfa957ed); G0: specs/WE-04B1.6-g0-review-v1.0.md; preflight: specs/we04/b1_6/.
Status: P1 executed and reviewed 2026-12-07 (EARLY_STOP, see specs/we04/b1_6/p1_review.md; Martin chose B, D-148; revision v2 and cap reading X approved, D-149; P1 attempt 2 reviewed 2026-12-07 as EARLY_STOP, see specs/we04/b1_6/p1_attempt2_review.md, Martin chose A, D-150: T-019B1.6 CLOSED as a negative result, P2-P4 not released). Earlier: registered, pre-start freeze recorded as D-147 (handoff texts drafted, BASE commit to be filled after the freeze PR merges, release of P1 awaits Martin). Gated items were: exact BASE, final patch and strip hash, schema dispatch, assertion/fixture IDs, normalizer and counter, terminal predicate text, spoof script hash, calibration commands, archive transport, Gemini workload (see G0 record). P1 only (500-line cap, estimate 457 with reuse or 492 without); P2/P3/P4 (700/450/500, cumulative 2,400 with 250 reserve) each need an independent review and a separate Martin decision. Scope: 12 CITY_ORIGINAL seeds, 33 pairs (66 executor cold loads), at most 12 insertion sites (9 needed), scratch-only. Output: acquisition evidence or negative result; all live LEGACY, migration_ready_object_ids=[]. Not authorized: migration scope, canonical layout, B2/B3/C1, runtime change, asset import, CACHE, release, budget promotion.

### T-019C1 WE-04C1 VHAP Asset Governance, Catalog and Production Standards (LOW risk only with zero tracked/runtime changes, LARGE volume; staged C1a-C1d, only C1a eligible) (Registered 2026-12-07, D-151..D-158)
Owner: Claude-review. Implementer: Claude (Claude-impl), scratch-only, archive delivery (D-154). Reviewers: Gemini (cross-model, D-139; first completed Gemini review gets the extra Claude-review sample) + fresh Claude-review. Martin accepts each stage separately.
Priority: P1
Depends: A2 accepted (D-125); Master D-122 C1-C15 section 6/11 as amended by D-136/D-141; B1.6 closed negative (D-150) and priority shift (D-151); G0 `specs/WE-04C1-g0-review-v1.0.md` (conditions A-L) and confirmation `specs/WE-04C1-g0-rereview-v1.1.md`; pre-start PASS (not yet done); original A2 Stage 2 Rev 3 archive (47,216 B, sha256 13d37314b11efae12b0af3d839c8dbeba1dce6f90175c5115c5e932bf80a0e85).
Base commit: exact main SHA in Claude's C1a handoff (after pre-start and this registration PR merge)
Spec: `specs/WE-04C1-spec-v1.1.md` (sha256 f0bc032915eef25c1aa84c935e6fbecb1c13b79359b871322403440c83c67f79)
Scope: C1a (rights evidence for 102 paths and the 11 original blockers, bounded documentary research) -> C1b (catalog, schemas, dependency/usage/storage crosswalk) -> C1c (production standards, 54 planning slots 8/12/10/8/10/6, grades 32/19/3) -> C1d (validation, governance, handoff); 293 historical edges, 1,122 historical usage rows; gates C1-01..10, NC-C1-01..22 (29 variants) plus supplemental NC-C1-23; caps 400/650/300/500, shared reserve 200, cumulative 2,050; no-performance-measurement disposition (D-156) valid only while runtime bytes are identical; Claude-review docs under `specs/we04/c1/` only.
Status: REGISTERED 2026-12-07 (D-151..D-158). Pre-start audit recorded 2026-12-07 as D-159 (`specs/we04/c1/prestart_audit.md`, PASS WITH GATED ITEMS: archive hashes to Claude-impl and Gemini, reachability and Gemini capability probes, C1a schema and fixture freeze, Martin's release); C1a released (D-162), delivered, reviewed by Claude-review and Gemini and accepted by Martin with reviewer errata 2026-12-08 (D-163, `specs/we04/c1/c1a/`; partial evidence, nothing cleared, line cap exceeded and disclosed); C1b freeze authorized in restricted policy-only mode 2026-12-08 (D-164) and recorded as D-165 (`specs/we04/c1/freeze/c1b/`); C1b released (D-166, supplements 1-3), delivered, reviewed by Claude-review and Gemini and accepted by Martin 2026-12-08 (D-167, `specs/we04/c1/c1b/`; catalog and data contract only, nothing cleared, 589 of 650 lines); C1c started by Martin's choice and its freeze recorded as D-168 (`specs/we04/c1/freeze/c1c/`), execution not released; C1d not authorized. Policy-only or negative audit is C1_POLICY_ONLY / C1_ADMISSION_BLOCKED and is not a C2 prerequisite PASS; C2 still needs positive C1 + B3 + separate asset permission.
Source pack v1 recorded 2026-12-07 as D-160 (`specs/we04/c1/source_pack/`, 27 documents, Gemini cross-check 24/27 MATCH): C1a evidence is delivered to Claude-impl as an archive; Claude-impl does not retrieve. C1a schema/fixture/sample-seed freeze recorded as D-161 (`specs/we04/c1/freeze/c1a/`). C1a RELEASED by Martin 2026-12-07 as D-162 (BASE 7d1681e; Step 0 PASS for Claude-impl and Gemini). C1b, C1c and C1d remain unreleased.
C1c accepted 2026-12-08 (D-170, `specs/we04/c1/c1c/`): policy proposal, 367 of 370 lines (shared reserve 110 + 70 drawn, 20 left); C1d not authorized.
Not authorized: execution before release, any asset import, removal or redistribution approval, CREDITS.txt edits, runtime change, B2/B3, migration scope, canonical layout, C2/C3, CACHE, release, budget promotion.

### T-020 Driving & Living World Renaissance (series umbrella, not a code task; HIGH-risk series, decomposed into small sequential tasks) (Registered 2026-12-08, D-171/D-172)
Owner: Claude-review. Design owner: ChatGPT. Implementer: none (umbrella). Children (each needs its own spec, G0, registration, pre-start checks, exact-BASE handoff and explicit authorization): T-020A (Driving Physics and Handling: T-020A1..A3, Codex), T-020B (Driving Camera and Controls: T-020B1/B2, Codex), T-020C (Traffic Intelligence 3.0: T-020C1..C4, Claude-impl with Gemini cross-model reviewer and fresh Claude-review), T-020D (Living City Behaviour, Gemini Stage 3 conditional), T-020E (CPU/physics, Codex), T-020F (GPU/rendering, Codex), T-020G (integration and device acceptance, verification-only, Gemini Stage 3).
Priority: P1
Base commit: Design BASE `9206fe19c4c1b6eec3903b55b8a81db2396fee68`; each child records its own BASE.
Spec: `specs/T-020-spec-v1.1.md` (sha256 3bc8d738a08c71152925c855b3442db348b6ceba2140517513b74090df2462fe) + ChatGPT draft `specs/T-020-draft-v1.0-chatgpt.md` + `specs/T-020-g0-review-v1.0.md` + `specs/T-020-g0-confirmation-v1.1.md` (binding G1 full child IDs only, a bare B2/C2/C3 means the WE-04 gate; G2 decision records)
Status: Registered; no child is authorized. Next: ChatGPT prepares T-020A1 Spec v1.0; Martin captures the S26 Ultra and Tab S11 `?fps=1` baselines before any A1 implementation release; Living City work waits for the Driving Renaissance acceptance gate (T-020A and T-020B accepted by objective tests and Martin's device feel acceptance).
Not authorized: any child implementation, runtime/asset/CREDITS.txt/sw.js/CACHE change, deployment, budget promotion, production migration, C1d, C2/C3, B2/B3 (WE-04 gates unchanged), new vh_save keys.

### T-020A1 Player Input Response & Speed-Sensitive Steering (HIGH risk, SMALL volume; staged S0 baseline, conditional S1 implementation, S2 verification) (Registered 2026-12-08, D-173)
Owner: Claude-review. Design owner: ChatGPT. Implementer: Claude-impl for S0 (D-174; S1 implementer re-confirmed at release). Reviewer: Gemini cross-model + fresh Claude-review. Device acceptance: Martin.
Priority: P1
Depends: T-020 umbrella (D-171/D-172); both device baselines (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, `?fps=1`, CACHE `vh-2026-12-02-02` shown, no resolution-scale change) accepted before any implementation release.
Base commit: Design BASE `a46cf011546841752cd91e2dacb3101a543b0554`; execution BASE recorded in each stage handoff.
Spec: `specs/T-020A1-spec-v1.0.md` (sha256 1238e8824f8b1f8b07a7258bc49a79af77a47e99d72697dfc4cac2fd77c17f12) + `specs/T-020A1-g0-review-v1.0.md` (binding conditions A1-C1..A1-C7: release-rate semantics by `joyActive`, dt schedules 1/60, 1/30 and the 0.05 clamp with a controlled-dt harness, speed matrix to 100/140 km/h and top speed, constructor-derived archetype inventory, minimal tooling via `traffic_harness.mjs` with a proposed 580-line allowance frozen after S0, device baseline method and segment-interruption rules, noise rule and extra negative controls)
Status: S0 ACCEPTED (D-175, PR #260, `specs/T-020A1-s0-acceptance-v1.0.md`); result NO_CHANGE for the steering law; G05 accepted as existing behaviour; top-speed post-release yaw finding recorded for T-020A2. S1/S2 not opened. T-020A2 and later NOT authorized.
Not authorized beyond the S0 addendum: S1/S2, runtime change, release, assets, CREDITS.txt, sw.js, CACHE, T-020A2 or later children.


### T-020A2 Suspension, Traction, Braking & Vehicle Stability (HIGH risk, SMALL per isolated boundary; staged S0 baseline, conditional S1 per boundary, S2 verification) (Registered 2026-12-08, D-176)
Owner: Claude-review. Design owner: ChatGPT. Implementer: Claude-impl (Martin-selected). Cross-model reviewer: Gemini (Martin-selected). Independent reviewer: fresh Claude-review. Device acceptance: Martin.
Priority: P1
Depends: T-020 umbrella (D-171/D-172); T-020A1-S0 accepted (D-175); S0 method addendum by Claude-review and Martin's separate S0 authorization; both device baselines (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, `?fps=1`) before any S1 release.
Base commit: Design BASE `f24acd2f1a5f67d74462fba928127523e7bc78a3`; execution BASE recorded in each stage handoff.
Spec: `specs/T-020A2-spec-v1.0.md` (sha256 c8acb989ec8d910f5c516b1c0f8da5fcbd0383fd5acaeabe49bc5230ac7829b3) + `specs/T-020A2-g0-review-v1.0.md` (binding conditions A2-C1..A2-C8: throttle-held and brake-on-release rows, digital vs synthetic reachability classification, driven-approach and initial-condition sensitivity for the bistable yaw outcome, counterfactual method with rear frictionSlip overwrite, hypothesis inputs only, helper-copy tooling within caps, provenance of Gemini 2.2 s evidence, governance).
Scope: high-speed post-release yaw anomaly from T-020A1 first (symptom, cause unverified); other boundaries (suspension, braking, chassis) only on evidence; no steering-law change; G05 stays accepted existing behaviour. Proposed caps (pending S0 addendum): S0 0 runtime + 500 tests; each approved S1 unit 120 + 350; S2 0; reserve 0.
Status: S0 ACCEPTED (D-178, PR #264); S0b ACCEPTED (D-180, PR #267, `specs/T-020A2-s0b-acceptance-v1.0.md`): SCOPE_NEEDS_DESIGN. Neutral brake (8612) refuted; rear grip x1.25 effective but with cornering cost, untested value range and exit-lifecycle gap; MONSTER service-brake pitch-over separate G03 item. S1 not opened, no scope. Spec v1.1 (design revision) registered D-181 with G0 conditions A2v11-C1..C6 (`specs/T-020A2-spec-v1.1.md`, `specs/T-020A2-g0-review-v1.1.md`). S0c ACCEPTED (D-183, PR #271, `specs/T-020A2-s0c-acceptance-v1.0.md`): READY_FOR_SCOPE_REVIEW, survivors V_B1_1.10-1.25, direction A (V_B1_1.10) chosen (D-184), scope proposal `specs/T-020A2a-scope-proposal-v1.0.md` drafted, not frozen; D-185: S0d ACCEPTED (D-187, PR #276, `specs/T-020A2-s0d-acceptance-v1.0.md`): READY_FOR_SCOPE_REVIEW, MONSTER pitch-over caused by front braking; path C chosen, Spec v1.3 REGISTERED (D-193) with G0 conditions A2v13-C1..C4 and manifest v1.0; delivery Y; implementer Gemini; AUTHORIZED (D-194, Gemini, branch gemini/T-020A2ab, 150 + 750 lines); no release, CACHE bump or merge authorized, Gemini implementer, exit-restore approved as read; nothing authorized, S1 unfrozen until S0d accepted; nothing authorized. RELEASED (D-200): T-020A2a + T-020A2b merged (#289), CACHE vh-2026-12-09-01; ACCEPTED by Martin (D-201), task Done; FPS baseline waived for this task.
Not authorized beyond the S0 addendum: S1/S2, runtime change, release, assets, CREDITS.txt, sw.js, CACHE, T-020A3 or later children.

### T-020A3 / T-020B1 / T-020B2 (Driving children, registered by decision only; reconciled 2026-12-09)
T-020A3 Spec v1.0 + G0 registered D-202; closed ACCEPT_EXISTING D-203. T-020B1 Spec v1.0 + G0 registered D-204; closed ACCEPT_EXISTING D-205. T-020B2 Spec v1.0 + G0 registered D-206 (`specs/T-020B2-g0-review-v1.0.md`); closed ACCEPT_EXISTING D-207. No further scope.

### T-020C1 Existing AI Lane Following & Turning (HIGH risk, SMALL per isolated boundary; Registered 2026-12-09, D-208)
Owner: Claude-review. Design: ChatGPT. Implementer: Claude-impl; Gemini read-only cross-model review; fresh Claude-review. Device: Martin.
Spec: `specs/T-020C1-spec-v1.0.md` + `specs/T-020C1-g0-review-v1.0.md` (C1-C1..C1-C10) + `specs/T-020C1-s0-addendum-v1.0.md`. S0 approved D-209, authorized D-210 (spent), reviewed D-211, ACCEPTED D-212 (`specs/T-020C1-s0-acceptance-v1.0.md`): G01/G02/G03 NOT_CONFIRMED (G03 limited), G04/G05 CONFIRMED in harness for the elevated ring only (R5:0), route hooks on R0/R1/R4 OUT_OF_SCOPE. D-213: Martin chose to repair; S1 Spec v1.0 (`specs/T-020C1-S1-spec-v1.0.md`) G0 APPROVE WITH CONDITIONS S1-C1..C12 (D-214, `specs/T-020C1-S1-g0-review-v1.0.md`), preflight method `specs/T-020C1-s1-preflight-addendum-v1.0.md` (not authorized until Martin's separate "授權").
Scope: ordinary non-tight lookahead in `updateRouteAI` only (metre-based arc-length walk); 15-sample turn window, search, speed law, routes, recovery out of scope. Caps: S1 runtime <= 40, tests <= 420 cumulative incl. preflight, total 460, STOP 90 %, no reserve.
Status: nothing authorized beyond D-210 (spent): no preflight run, branch, S1, release, CACHE bump or C2/C3/C4.
T-020C1 S1 v1.1 (ring-only): D-216 reviewed the preflight (general rule FAIL, ring cured); D-217 Martin chose ring-only; `specs/T-020C1-S1-spec-v1.1.md` + `specs/T-020C1-S1-g0-review-v1.1.md` (S1r-C1..C11, D-218) + `specs/T-020C1-s1-ring-rerun-addendum-v1.0.md`. Gate `route.surface === 'ring'`, non-ring byte-identical; ring gate = heading-aware footprint clearance. Caps: runtime <= 40, cumulative tests <= 500 incl. 381 spent, combined 540. Status: nothing authorized beyond D-210/D-215 (spent); rerun, S1, release, CACHE bump need Martin's separate "授權".
T-020C1 S1 ring rerun (D-219): PASS, hunk frozen in `specs/T-020C1-S1-ring-rerun-review-v1.0.md`; cumulative test lines 432/500. Next: Martin decides device baselines vs C1-only waiver, then separate "授權" for the S1 PR; Claude-review lock mapping first.
T-020C1 S1: merged (#312, D-222), CI-wired; release + two-device ring check pending.
T-020C1 S1: released (D-223); awaiting two-device elevated-ring check.
T-020C1: CLOSED (S1 released, device check normal, D-224). C2-C4 unspecified.
### T-020C2 Ordinary AI Following Distance and Stopping (HIGH risk, SMALL per boundary; S0 diagnostic only) (Registered 2026-12-10, D-225)
Owner: Claude-review. Design: ChatGPT. Proposed implementer Claude-impl (M-D2), Gemini read-only, fresh Claude-review. Spec: `specs/T-020C2-spec-v1.0.md` + `specs/T-020C2-g0-review-v1.0.md` (C2-C1..C2-C12). Envelope: runtime 0, scratch tests <= 320 (STOP 288). Status: PROPOSED; S0 awaits Martin's separate "授權"; S1 unspecified.
T-020C2: S0 ACCEPTED (D-226), disposition READY_FOR_SCOPE_REVIEW. S1 spec (ChatGPT) G0 reviewed (D-227): approve with conditions for scratch Stage P only; implementer Codex (replaces the proposed Claude-impl); S1 production not authorized. Stage P1 FAIL (D-228): 18 m range alone cannot stop the follower because of the brake deadband; SCOPE_NEEDS_DESIGN, Martin chose ACCEPT_EXISTING (D-229): T-020C2 CLOSED, defect accepted.

### T-020C3 Traffic Signal Compliance and Intersection Behaviour (HIGH risk; S0a static inventory only) (Registered 2026-12-10, D-230)
Owner: Claude-review. Design: ChatGPT. Implementer: Codex (Martin-selected). Spec: `specs/T-020C3-spec-v1.0.md` + `specs/T-020C3-g0-review-v1.0.md` (C3-C1..C3-C9). Envelope: runtime 0, S0a scratch <= 60 (STOP 54). Status: PROPOSED; S0a ACCEPTED (D-231): SCOPE_NEEDS_DESIGN; S0b/CF/S1 not authorized; PARKED by Martin (not closed); reopen only via a new ChatGPT spec + G0 + 授權.
### T-020C4 Ordinary AI Recovery and Traffic Lifecycle (HIGH risk, SMALL volume, P1; S0a static inventory only) (Registered 2026-12-10, D-232)
Owner: Claude-review. Design: ChatGPT. Implementer: Codex (Martin-selected; overrides Master C default for this task only). Spec: `specs/T-020C4-spec-v1.0.md` + `specs/T-020C4-g0-review-v1.0.md` (C4-C1..C4-C10). Design BASE 771874f0 (execution BASE = main after registration). Envelope: runtime 0, S0a scratch `t020c4_inventory.mjs` <= 65 lines (STOP 58); no dynamics in S0a. Status: PROPOSED. S0a ACCEPTED (D-233): READY_FOR_SCOPE_REVIEW, no defect confirmed; PARKED by Martin (not closed); reopen only via revised ChatGPT S0b spec + G0 + 授權. Not authorized: S0b/S0c/P/S1/S2, any source edit, branch, PR, release, CACHE, C3 reopen, T-020D, lane-changing, Gemini review.
### T-020D1 Pedestrian Movement & Path Following (HIGH risk, SMALL; G0 done, source-only) (D-234)
Owner: Claude-review. Design: ChatGPT. Implementer: Codex (Martin-selected). Spec: `specs/T-020D1-spec-v1.0.md` + `specs/T-020D1-g0-review-v1.0.md`. Status: G0 DONE (source-only disposition, D-234); no stage authorized; DEFERRED by Martin (kept on file, not closed); reopen only via new spec + G0 + 授權.
### T-021 NPC Character Renaissance (NCR; umbrella, not a code task; HIGH risk for any production step) (Registered 2026-12-10, D-237)
Owner: Claude-review. Design: ChatGPT. Governance: `specs/NCR-governance-amendment-v1.1.md` (adopted D-237, exact addendum to Master v1.1 §4 lines 108/110/112 for NCR-P01..P08 only) + parent plan `specs/NCR-master-plan-v1.0.md` (history). Children (each needs its own spec, G0, registration, executor selection and explicit Martin authorization): NCR-0 readiness (proposed T-021A, spec v1.1 reviewed, NOT registered), NCR-1 concepts, NCR-2 pilot, NCR-3 remaining six, NCR-4 admission, publication, NCR-5/6 integration, NCR-7 release. Status: amendment adopted; no child is registered or authorized; no asset work, terms retrieval, account action, publication, code, CACHE or release.
### T-021A NCR-0 NPC Asset Pipeline Readiness (documentary only; LOW risk, SMALL) (Registered 2026-12-10, D-238)
Owner: Claude-review. Design: ChatGPT. Implementer: Codex (repository and GLB inventory only). Independent verification and terms retrieval: Claude-review. Spec: `specs/NCR-0-spec-v1.1.md` + `specs/NCR-g0-review-v1.0.md` / `v1.1.md`. Depends on T-021 / D-237 (adopted). Envelope: runtime 0, tracked files 0, binaries 0; one scratch `ncr0_inventory.mjs` <= 80 lines (STOP 72, reserve 0); terms retrieval <= 12 + 4 frozen URLs. Status: S0a EXECUTED and accepted (D-239, `specs/T-021A-s0a-acceptance-v1.0.md`); readiness BLOCKED (valid outcome); NCR-1 not authorized. Next: Martin decides PARK or a new documentary round (refreeze).

### T-021A S0b NCR-0 Documentary Follow-up (route D1: MPFB/MakeHuman + Blender; TEXT concepts; D2 DEFERRED) (Registered 2026-12-10, D-240)
Owner and terms executor: Claude-review. Design: ChatGPT. Spec: `specs/NCR-0-S0b-documentary-follow-up-addendum-v1.1.md` (v1.0 kept as history) + G0 `specs/NCR-s0b-probe-g0-review-v1.0.md` (conditions B1-B9). Envelope: 0 runtime/tracked/binary, 0 new executable lines, no account/install/download/generation/spend (NT$0). Retrieval: 4 initial + 3 follow-up remaining of 12+4 (used 9), frozen list `specs/T-021A-s0b-terms-url-list-v2.json`. Companion `specs/NCR-PROBE-capability-verification-spec-v1.1.md` (with NCR-CAP-C; Codex as conditional operator) is reviewed text only, NOT registered, NOT authorized. Status: S0b EXECUTED and accepted (D-242, `specs/T-021A-s0b-acceptance-v1.0.md`); readiness BLOCKED (valid outcome); follow-up retrievals left 2; CAP-C/Probe A/NCR-1 not authorized. Next: Martin decides CAP-C registration path, refreeze (rig licence, Codex terms) or PARK.

### T-021A NCR-CAP-C Codex capability check (Registered 2026-12-10, D-243, PROPOSED, not authorized)
Owner: Claude-review (G0, verifier). Operator: Codex (conditional). Design: ChatGPT. Spec: `specs/NCR-PROBE-capability-verification-spec-v1.1.md` s1.1 + `specs/NCR-CAP-C-registration-v1.0.md` + `specs/NCR-CAP-C-allowlist-v1.0.json`. Envelope: 0 runtime/tracked, 80 scratch lines STOP72, 2 scratch binaries delivered privately, NT$0, <=30 min tool time. Needs: Martin isolated environment settings action, separate 授權, exact bpy install approval, separate transfer permission. Probe A, NCR-1, T-020D1/C3/C4 untouched.
NCR-CAP-C status 2026-12-10 (D-245): Stage 1 executed, BASE equivalent, tooling PASS (Blender 4.3.2), network BLOCKED; allowlist v1.1 (no hosts) proposed; Stage 2 not authorized.
NCR-CAP-C 2026-12-10 (D-246): PASS with caveats; Probe A A1 may be considered for registration, not authorized.
NCR-CAP-C N1 network probe 2026-12-10 (D-247): PROPOSED, 2 requests, read-only, not authorized.
NCR-PROBE route 3 2026-12-10 (D-248): PROPOSED; A1 by a separate Claude-impl with mandatory Gemini review; gates in specs/NCR-PROBE-route3-amendment-v1.0.md; nothing authorized.
NCR G1/G3 follow-up 2026-12-10 (D-249): URL list v3 frozen PROPOSED, 2 retrievals, awaits 授權.
NCR G1/G3 2026-12-10 (D-250): executed; G3 partial, G1 open, G8 new; Martin decision pending (A1-only registration or PARK).
NCR Probe A A1 2026-12-10 (D-251): PROPOSED (route 3, separate Claude-impl, Gemini mandatory); A1-0 read-only then refreeze then A1-1; nothing authorized.
NCR A1 2026-12-10 (D-252): A1-0 accepted; A1-0b PROPOSED (read-only GitHub listing); nothing authorized.
NCR A1 2026-12-10 (D-253): A1-0b accepted; A1-0c PROPOSED (read-only extensions.blender.org listing); nothing authorized.
NCR A1 2026-12-10 (D-254): A1-0c accepted; pin approved; A1-1 PROPOSED (install in scratch venv); nothing authorized.
NCR A1 2026-12-10 (D-255): A1-1 INCONCLUSIVE; A1-2 PROPOSED (offline retry, licence sweep); nothing authorized.
NCR A1 2026-12-10 (D-256): A1 closed INCONCLUSIVE; next: Claude-review licence sweep on Martin-supplied MPFB 2.0.18 zip; env Default domain revert pending.
NCR 2026-12-11 (D-257): MPFB licence sweep done; G1 open; env Default domain revert pending Martin.
NCR-MPFB-ENABLE 2026-12-11 (D-258): PROPOSED, spec specs/NCR-MPFB-ENABLE-spec-v1.0.md + G0 review (conditions E1..E12 win); one offline local enable attempt; not authorized.
NCR-MPFB-ENABLE 2026-12-11 (D-259): run plan FROZEN-PROPOSED (26-line script, sha256 3d2dd8e3); gates: merge, domain removed, brief ack, 授权 quoting sha; not authorized.
NCR-MPFB-ENABLE 2026-12-11 (D-260): ran once under authorization; INCONCLUSIVE (functional enable OK, exit 139); no retry; awaiting Martin: accept with caveat vs separate diagnostic probe spec.
NCR-MIN-HUMAN 2026-12-11 (D-261): Stage R PROPOSED (offline dependency-rights review, needs Martin approval of text, zip re-attach, separate 授权); Stage H conditional/unregistered; not authorized.
NCR-MIN-HUMAN 2026-12-11 (D-262): Stage R DONE, BLOCKED for Stage H; findings to ChatGPT; Stage H unregistered, not authorized.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-263): spec G0 done, conditions C1..C10; NOT registered until Martin approves text and new 3+1 allowance; no retrieval authorized.
### T-021A NCR-RIGHTS-RESOLVE Targeted MPFB 2.0.18 dependency rights resolution (Registered 2026-12-12, D-264, PROPOSED, not authorized)
Owner/executor: Claude-review. Design: ChatGPT. Spec: `specs/NCR-RIGHTS-RESOLVE-spec-v1.0.md` + G0 `specs/NCR-RIGHTS-RESOLVE-g0-review-v1.0.md` (conditions C1..C10 win). Documentary only: 11 creation dependencies (CR01..CR11) plus init resources; new separate allowance 3 initial + 1 follow-up retrieval attempts (old NCR-0 16/16 untouched); 0 executable lines, runtime/tracked edits, asset acquisition, MPFB/Blender execution, generation, spending (NT$0). Gates left: FREEZE (exact URL list, method, hash; stops if MPFB upstream URLs cannot be frozen from retained evidence), Gemini read-only review of the frozen list (Martin may waive), Martin's separate approval of method and zip re-attachment, separate 授权 quoting the list hash. Stage H stays BLOCKED/unregistered whatever the result; production BLOCKED.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-265): FREEZE INCOMPLETE/STOP (no tag/commit binding); 0/4 slots used; awaiting Martin: A amend spec / B mutable-branch freeze / C PARK.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-266): v1.1 stored, G0 conditions C11..C18; not adopted until Martin approves v1.1 and confirms 3+1 (0/4); no retrieval authorized.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-267): v1.1 ADOPTED (conditions C1..C18); 0/4 slots used; next FREEZE-0 (VB01 list a); no retrieval authorized.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-268): list a (VB01) FROZEN PROPOSED, sha256 bfa1f3a4...1dbb; not authorized; gates: Gemini review or waiver, Martin method/freeze approval, hash-bound 授权.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-269): list a2 FROZEN PROPOSED (sha256 57b87828...598d) supersedes list a; 0/4; gates: Martin method/freeze approval, Gemini a2 confirmation or waiver, hash-bound 授权 for VB01.
NCR-RIGHTS-RESOLVE 2026-12-12 (D-270): CLOSED BLOCKED (VB01 403 via egress proxy; 1/4 used, 3 expired); gaps unchanged; return to Martin: PARK or separate alternative.
NCR licence 2026-12-13 (D-272): MPFB 2.0.18 data is CC0 per the official licence; D-262 data gap closed; production still BLOCKED (G2/G8, no production spec); nothing authorized.
NCR licence 2026-12-13 (D-273): licence block lifted for MPFB 2.0.18 characters produced with Claude; no production spec yet; no code, asset import, CACHE or release authorized.

### T-022 Site A building upgrade behind off-by-default `?house=1` (HIGH risk, SMALL) (Registered 2026-12-13, D-274)
Owner: Claude-review. Design: Claude. Implementer: Codex. Spec review: Antigravity (v1.0 REVISE, v1.1 APPROVE WITH CONDITIONS, conditions folded into v1.2). Spec: `specs/T-022-spec-v1.3.md` (D-275; v1.0-v1.2 kept as history) + visual reference `specs/T-022-reference-house.js` (sha256 41cdfb7d...27aa1). Branch: `codex/T-022-site-a-v2`. Allowed: new `js/site-a-v2.js`, the `T022-SITE-A-V2` block after `WE03E2-DESTINATION-READINESS END` in `index.html`, new `tools/test/t022_site_a_v2_check.py`. Status: AUTHORIZED, not started.
T-022 2026-12-13 (D-275): Codex stop report (Draft PR #365, 0 files) accepted; spec v1.3 fixes s6/s7.9 physics wording; implementation may resume on the same branch.
T-022 2026-12-13 (D-276): implemented by Codex (PR #365), Claude-review ACCEPT, released off-by-default (CACHE vh-2026-12-13-01, CI t022-site-a-v2.yml). Status: RELEASED behind `?house=1`; open: Martin's device FPS check (s8).

### T-023 City buildings v2, ten building types for the whole city district, behind off-by-default `?city=1` (HIGH risk, LARGE) (Registered 2026-12-13, D-282)
Owner: Claude-review. Design: Claude. Implementer: Codex (Martin's choice). Spec review: Antigravity (v1.0, v1.1, v1.2 REVISE; v1.3 APPROVE WITH CONDITIONS, folded into v1.4). Spec: `specs/T-023-spec-v1.4.md` (sha256 6bf3b24e...7446; v1.0-v1.3 kept as history) + reference `specs/T-023-reference/` (`city.js` sha256 7f091d68...cd2, `assign.js`, `poses.js`, `measure.js`, `cap.js`, sheets). Branch: `codex/T-023-city-v2`. Allowed: new `js/city/*.js`, the `T023-CITY-INSTALL` block directly after `T022-SITE-A-V2 END` in `index.html`, new `tools/test/t023_city_check.py`. Not allowed: `sw.js`, docs, workflows, existing tests. Status: AUTHORIZED, not started.
T-023 2026-12-13 (D-283): Codex stop report (Draft PR #369, 0 files) resolved: timing budgets are judged on GitHub CI (`t023-city.yml`, added now); implementation resumes on PR #369.
T-023 2026-12-14 (D-284): implemented by Codex (PR #369), Claude-review APPROVE, released off-by-default (CACHE vh-2026-12-14-01, `js/city/index.js` in PRECACHE). Status: RELEASED behind `?city=1`; open: Martin's phone check. Next: T-023B (default-on, combined with T-022B), spec first.

### T-024 City v3: building defects and detail, variants, landmarks, night, crosswalks, behind `?city=1` (HIGH risk, LARGE) (Registered 2026-12-14, D-285)
Owner: Claude-review. Design: Claude. Implementer: Codex. Spec review: Antigravity (v1.0 REVISE, v1.1 APPROVE WITH CONDITIONS folded into v1.2). Spec: `specs/T-024-spec-v1.2.md` (sha256 39c3736a...0fe5; v1.0/v1.1 history), prompt `specs/T-024-claude-impl-prompt.md`. Branch: `codex/T-024-city-v3`, one PR, stages S0-S4 (S0 budget spike, stop rule). Allowed: `js/city/*.js`, new `tools/test/t024_city_check.py`, `.github/workflows/t023-city.yml` only as spec s9. Not allowed: `index.html`, `sw.js`, docs, other tests/workflows, binary files. Status: AUTHORIZED, not started.
Next after T-024: T-024B (default-on for city and Site A houses, `?city=0`/`?house=0`), then camera/road-surface immersion and elevated highway redesign (specs not written).

### T-025 Blender modular building kit (HIGH, LARGE) (Registered 2026-12-14, D-286/D-287)
Owner: Claude-review. Design: Claude. Implementer: Codex. Spec: `specs/T-025-spec-v1.0-draft.md` (G0 pending). Only S0 probe authorized (`specs/T-025-claude-impl-prompt.md`, branch `codex/T-025-s0-blender-probe`); S1-S4 wait for approval.

### T-026 World atlas, read-only tooling (LOW) (Registered 2026-12-14, D-287)
Owner: Claude-review. Implementer: Codex. Prompt `specs/T-026-claude-impl-prompt.md`, branch `codex/T-026-world-atlas`, outputs only under `tools/world_atlas/`. Feeds T-027 world layout spec.

T-025 spec v1.1 written (`specs/T-025-spec-v1.1.md`, folds Antigravity G0 REVISE); awaits G0 re-check and Martin's approval. S0 done (PR #377).
T-025 spec v1.2 (`specs/T-025-spec-v1.2.md`, Antigravity G0 APPROVE WITH CONDITIONS folded; no further G0 round); awaits Martin's approval. Codex prompt: `specs/T-025-claude-impl-prompt-s0b-s4.md`.
T-025 status: AUTHORIZED (D-289), Codex S0b-S4 not started.

Art direction v0.1 accepted (D-290). Queue: road/ground + camera spec (Claude, after weekly limit resets), visual benchmark pack (Codex, no spec needed beyond its prompt), then light/grade, wet/night, vehicles, props.

T-025 status: RELEASED off by default (`?city=1&kit=1`), D-291, CACHE vh-2026-12-14-02. Pending: Martin's phone check (`&fps=1`).

T-026B atlas re-measure + graphs, T-028 visual benchmark pack, T-029 glass/storefront/material prototype, T-030 road/light/ground prototype: registered (D-295), prompts in `specs/CODEX-BATCH-2026-12-15.md`, LOW risk tooling only, not started.

T-031 Light, grade and street lamps (`?light=1`): spec v1.0 drafted (`specs/T-031-spec-v1.0.md`), awaits G0 and Martin's approval.
T-031 spec v1.1 written (`specs/T-031-spec-v1.1.md`, Antigravity G0 REVISE folded; H0 hook PR by Claude inside T023-CITY-INSTALL); needs G0 re-check and Martin's approval.
T-031 spec v1.2 (`specs/T-031-spec-v1.2.md`, G0 APPROVE WITH CONDITIONS folded, no further G0 round); awaits Martin's approval. Then Claude H0 hook PR, then Codex.
T-031 status: AUTHORIZED (D-296); H0 hook PR by Claude first, then Codex S1-S5.

T-032 World 2 (`?world=2`, D-297): contract draft `specs/T-032-world2-spec-v0.1.md`. Step S0 feasibility spike (Codex, report-only, `specs/T-032-S0-claude-impl-prompt.md`, branch `codex/T-032-S0`, PR only `tools/world2_s0/`); then spec v1.0 -> Antigravity G0 -> Martin approval -> Claude H-W2 hooks -> lanes L1-L5. Layout `specs/WORLD-LAYOUT-v0.2.md` + preview `tools/world_preview/` (merged #398-#400).
T-031 Claude-review ACCEPT (PR #401, head 020c8be): CI 11/11, local WE-03 C3/C4 PASS, index.html untouched, read-only use of static physics shapes for lamp placement; day 14:00 looks grey-blue (warmth proxy fell) -> Martin phone check before release (CACHE bump + PRECACHE js/light).
T-031 RELEASED (D-298, CACHE vh-2026-12-15-01). Deferred to World 2: facade window shimmer; tablet physics CPU re-measure.
T-032 S0 DONE (PR #404, D-299). Spec v1.0 written (`specs/T-032-world2-spec-v1.0.md`), awaits Antigravity G0 then Martin's approval; then Claude H-W2 hooks, Codex L1 S1.
T-032 spec v1.1 written (D-300), awaits Antigravity re-check then Martin's approval; first code step L1 S1 (no index.html edits).
T-032 spec v1.2 written (G0 APPROVE WITH CONDITIONS C1-C4 folded, no further G0 round); awaits Martin's approval; L1 S1 prompt ready (`specs/T-032-L1S1-claude-impl-prompt.md`).
T-032 spec v1.2 APPROVED (D-301). Authorized: L1 S1 (Codex). Next after S1 passes: H-W2 spec.
T-032 L1 S1 DONE (PR #409, D-302). Next: H-W2 spec (Claude, in progress) -> Antigravity G0 -> Martin approval of spec and lock-maintenance mechanism -> Codex H-W2.
T-032 H-W2 spec v1.0 APPROVED (D-303). Authorized: Codex H-W2 (`specs/T-032-HW2-claude-impl-prompt.md`). Next after merge+release: L1 S2.
T-032 H-W2 DONE (PR #414, D-304), released. Next: Martin's phone review of ?world=2; then L1 S2 spec.
T-033 v1.0 master plan APPROVED (D-306). T-032 L1 S2 spec v0.1 written; G0 next.
T-032 L1 S2 spec v1.0 APPROVED (D-307). Authorized: S2a-0 prototype report (Codex). Next: G0 + Martin shape choice, then S2a-1.
T-032 L1 S2a-0 reviewed (no pass, PR #421 open); S2a-0b authorized (D-308). Next: report, G0 if needed, Martin shape choice, S2a-1.
Implementer split plan for T-032 World 2 and T-033 (Martin approved 2026-12-16, to cut Codex load; each item still needs its own approved spec, G0 and Martin's go before start; one game code PR at a time; Gemini HIGH items need COLLAB 4.3 gates and Claude's independent measurements; an implementer never reviews its own spec/PR):
- Codex (about 16 h): S2a-0b mountain report (in progress), S2a-1 terrain formula, S2b clipmap visual terrain, L2 road network, L5 traffic and pedestrians.
- Gemini (about 30 h): S2c sea/river/waterfall, S2d boundary, L3a-L3f six area data modules, L4 lights, L6 water gameplay, T-033 S1 grounding, S2 road surface, S3 street furniture.
- Claude Code implementer (about 8.5 h, may slip to later or move to Gemini if Martin's weekly quota is tight): L3-R renderer extension, T-033 S4 colour/fog, S5a camera, S5b facade materials.
T-032 L1 S2a-0b reviewed (fail); Martin chose 12 % grade (D-309); S2a-0c horseshoe report authorized (Codex).
T-032 L1 S2a-0c reviewed (fail, brief error); S2a-0d (surface-following deck, feasibility first) authorized (D-310, Codex).
T-032 L1 S2a-0d reviewed (feasibility ok, gates fail at entry and elsewhere); S2a-0e (entry rule, failure map) authorized (D-311, Codex).
T-032 L1 S2a-0e reviewed (fails along route); S2a-0f (band construction from the road, s9.1) authorized (D-312, Codex).
T-032 L1 S2a-0f reviewed (band works per route; station set inconsistent); S2a-0g (certificate first) proposed, awaiting Martin (D-313).
T-032 L1 S2a-0g reviewed (stations consistent, road gates pass; reach and smoothness fail); S2a-0h proposed (reach limit, w 4-8 m, cut/fill up to 5 m), awaiting Martin (D-314).
T-032 L1 S2a-1: Claude prototype passes all gates (spec s9.2, summit at (-1365,985)); Codex port prompt `specs/T-032-L1S2a1-claude-impl-prompt.md` ready, awaiting Martin (D-315).
T-032 L1 S2a-1 merged (#438) and released (vh-2026-12-16-02, D-316). Next: Martin phone test of Mount Cresta, then S2b clipmap.
T-032 L1 S2a-1 DONE: Martin's phone test of Mount Cresta passed (FPS normal, no fall-through; D-317). Next: S2b clipmap visual terrain (Codex prompt by Claude).
T-032 L1 S2b clipmap visual terrain: Codex prompt `specs/T-032-L1S2b-claude-impl-prompt.md` written; start awaits Martin.
T-032 L1 S2b merged (#442) and released (vh-2026-12-16-03, D-319). Next: Martin phone look (FPS, mountain size, sea cliffs), then S2c water or S2a-2 cliff revision.
World 2 blank screen after S2b update fixed (old cached index.html + new module, D-320); released vh-2026-12-17-01. Next: Martin phone look of S2b.
T-032 L1 S2b DONE: phone test passed (D-321). Next: Martin decides the sea-cliff look (S2a-2 or keep), then S2c water.
T-032 L1 S2c water: Martin kept the sea cliffs and chose S2c first; implementer Gemini Stage 3 (D-322, "好，改交給 Gemini"); prompt `specs/T-032-L1S2c-gemini-prompt.md`; start awaits Martin.
T-032 L1 S2c DONE: merged (#447, D-324) and released vh-2026-12-17-02. Next: Martin phone test (`?world=2&fps=1`), then S2d boundary (Gemini), L2 roads and L5 traffic (Codex); sea-cliff look and base.js city mask pending Martin.
T-032 L1 S2e-1 enlarge island: implementer Claude-impl (D-325), prompt written; start awaits Martin. Then S2e-2 relief, S2e-3 water (Gemini), S2d, L2.
T-032 L1 S2e-1 DONE: merged (#451, D-326), released vh-2026-12-17-03. Next: Martin phone test (`?world=2&fps=1`), S2e-2 relief (Claude prototype), S2e-3 water (Gemini), S2d, L2.
T-032 L1 S2c-2 river look/flow: implementer Claude-impl (Martin 2026-12-17), prompt specs/T-032-L1S2c2-claude-impl-prompt.md; start awaits Martin.
T-032 L1 S2c-2 DONE: merged (#454, D-327), released vh-2026-12-18-01. Next: Martin phone test, S2e-2 relief, S2e-3 water (Gemini), S2d, L2.
T-032 L1 S2c-3 (lagoon flow, depth look, full river on minimap): implementer Claude-impl, prompt specs/T-032-L1S2c3-claude-impl-prompt.md; start awaits Martin. S2c-4 (sinking physics) pending Martin's go.
T-032 L1 S2c-3 DONE: merged (#457, D-328), released vh-2026-12-18-02. Next: Martin phone test, S2c-4 sinking physics, S2e-2 relief.
T-032 L1 S2c-3 phone test OK. S2c-4 (water depth physics, splash, underwater tint, realistic sea colour): implementer Claude-impl, prompt specs/T-032-L1S2c4-claude-impl-prompt.md; start awaits Martin.
T-032 L1 S2c-4 DONE: merged (#460, D-330), released vh-2026-12-18-03. Next: Martin phone test, S2e-2 relief.
T-032 L1 S2c-4 phone test OK. S2e-2 relief: design done (D-331), implementer Claude-impl, prompt specs/T-032-L1S2e2-claude-impl-prompt.md; start awaits Martin.
T-032 L1 S2e-2: layout v0.3 merged (D-333); prompt updated; start awaits Martin's OK of `tools/world_preview/world.html`.
T-032 L1 S2e-2 relief + smaller island: implementer Codex (D-336), prompt written; awaiting Codex PR.
T-032 L1 S2e-2 DONE: merged (#465, D-337), released vh-2026-12-18-04. Next: Martin phone test, S2e-3 water (Gemini), S2d, L2.
T-032 L1 S2e-3 DONE: merged (#468, D-339), released vh-2026-12-19-01. Next: Martin phone test (`?world=2&fps=1`), S2d, L2, fill remaining land.
T-032 L2a-1 road network data, beds, surface: implementer Codex (D-340), prompt `specs/T-032-L2a1-claude-impl-prompt.md` (#472), branch `codex/T-032-L2a1-roads`; slices L2a-2 decks/junctions, L2a-3 minimap/graphs after it. DONE: merged (#474, D-341), released vh-2026-12-19-02. Next: Martin phone test (`?world=2&fps=1`), L2a-2 decks/junctions (44 needsDeck segments), L2a-3 minimap/graphs.
T-032 L2a-2 part A wider, realistic road surface: Implementer: Gemini (Stage 3, D-342), prompt `specs/T-032-L2a2a-gemini-prompt.md`, branch `gemini/T-032-L2a2a-wide-roads`. Part B (decks, bridges, overpasses, deckHeightAt) prompt follows after A merges; interchange ramps then L2a-3 (minimap, graphs).
Parked (Martin 2026-12-19): sea waves and beach/sand shader (F-SEA, F-SAND) and other video ideas are recorded in `specs/WORLD-FUTURE-video-ideas.md` for later; current work stays L2a-2 part A (Gemini).
T-032 L2a-2 part A DONE: merged (#479 `71dce1f`, D-344), released vh-2026-12-20-01. Next: Martin phone test (`?world=2&fps=1`), then part B (decks/bridges for 48 needsDeck segments, 6.83 km) prompt after measuring on merged A; fix list for B: grey disc at cross junctions, Airport Town acute-angle zebra overlap.
T-032 L2a-2 part B prompt written: `specs/T-032-L2a2b-gemini-prompt.md` (15 water decks 2,473 m, I15 platform, 11 lane overpasses; 22 access gaps 3,093 m deferred to part C; deckHeightAt, index.html untouched). Awaiting Martin to hand to Gemini.
T-032 L2a-2 part B DONE: merged (#482, D-346), released vh-2026-12-20-02. Next: Martin phone test (`?world=2&fps=1`, look only, vehicles cannot use decks yet), then part C (23 access gaps 3,303 m: interchange ramps, town access, re-route West Rise-Cargo Park and Cargo Park-I18), L2a-3 (minimap, lane/sidewalk graphs, vehicles on `deckHeightAt`, drive test); I15 platform needs lane markings in part C.
T-032 L2a-3a prompt written (Codex): `specs/T-032-L2a3a-claude-impl-prompt.md`, vehicles and player stand on decks via `deckHeightAt`; then part C (23 access gaps), L2a-3b minimap/graphs/drive test.
T-032 L2a-3a DONE: merged (#485, D-348), released vh-2026-12-20-03: player and vehicles stand on decks. Next: Martin phone test (drive C20 bridge, overpasses, I15), then part C (23 access gaps 3,303 m; I16 node deck floats ~2 m above ground, coast deck overlaps I16-I15#8; vertical curves at ramp ends; relocate Southgate/Cargo Park/Eastside Works), L2a-3b (side rails collision, minimap, graphs, drive test).
T-032 L2a-C prompt written (Codex): `specs/T-032-L2a-C-claude-impl-prompt.md`: freeways first + towns >= 110 m from freeways, interchange approach angles, I16 platform + coast via-node, ramp-end vertical curves; awaiting Martin to hand to Codex.
T-032 L2a-C DONE: merged (#488, D-350), released vh-2026-12-21-01: 23 access gaps closed, 36 nodes in one connected network, I16 platform, coast via-node, ramp-end curves, 15 towns moved (max 296 m). Next: Martin phone drive test, L2a-3b (side rails collision, minimap, lane/sidewalk graphs, full-route drive test), platform polish (I14 shape, centre decal), then L3 content (districts follow moved nodes).
T-032 L2a-3b prompt written (Claude-impl): `specs/T-032-L2a3b-claude-impl-prompt.md`: rail collision on decks, minimap roads, platform polish, lane/sidewalk graphs, full drive test; closes L2a. Awaiting Martin to hand to Codex. Implementer: Claude.
T-032 L2a-3b DONE (Claude-impl): merged (#491, D-352), released vh-2026-12-21-02: streamed deck rail collision (<=67 live bodies), minimap roads, I14/I15/I16 platform polish, lazy lane/sidewalk graphs, drive_all_check (890 samples, 3 routes). L2a closed. Residuals: step cost ~1.3x at I15, rail plan build 10-30 ms on teleport, world-2 heap near the 6 MiB cap.
T-032 L1 S1 C4 gate DONE: merged (#492, D-353): leak test uses the D-305 rule (60 cycles, growth 30-60 minus max step <= 64 KiB); the strict-increase CI flake is gone. No release.
T-032 L3-0 prompt written (Claude-impl): `specs/T-032-L3-0-claude-impl-prompt.md`: one finished demo town, Capeside (street plan, 70-90 buildings, procedural instanced kit, streamed colliders, minimap, `?town=capeside`, preview). Towns 2-15 and L3a-f follow once it passes. Implementer: Claude. Awaiting Martin to hand to Claude Code.
T-032 L3-0 DONE (Claude-impl): merged (#496, D-354), released vh-2026-12-21-03: Capeside demo town (89 buildings, 12 shops, church, market, 6 streets, 14 instanced archetypes, streamed colliders, minimap layer, `?world=2&town=capeside`). Next: memory diet (E gate 5.92/6 MiB) before towns 2-15; street marking UVs; shadows; phone FPS.
T-032 MD+TB prompt written (Claude-impl): `specs/T-032-MD-claude-impl-prompt.md`: priority 0 town black-frame glitch (townfx flags, default phone mitigations); terrain grid Float32 to Int16 (-3.3 MiB), CPU-copy release, transient peak; E gate headroom for towns 2-15. Also open: Martin's phone video shows a left-screen black-rectangle flicker while driving in Capeside at dusk (not reproduced headless; diagnostics requested). Implementer: Claude.
T-032 MD DONE (Claude-impl): merged (#499, D-356), released vh-2026-12-21-04: terrain grid Int16 (-3.96 MiB measured by Claude, max height error 2.2 mm), CPU-copy release for road/town meshes, `?townfx=` town A/B flags + phone default receiveShadow off. OPEN: town black-frame glitch on phones (angle-dependent, near walls; not reproducible headless) awaiting Martin's A/B results for townfx=2/4/0/31.
T-032 town black-frame fix: Martin's phone A/B showed `?townfx=2` (unlit town material) removes the black partial frames on PHONE_MED. Default for every PHONE_/TABLET_/IGPU_ profile is now fx 3 (no receiveShadow, unlit); DESKTOP_* keeps the lit town. Released vh-2026-12-21-05 together with the fix (D-357). TD9 no longer pins sw.js. Later: a cheaper lit town variant (vertex-lit) to bring back night windows on phones.
T-032 L3-0/MD DONE on phone (Martin: town black frames gone, FPS fine, vh-2026-12-21-05). L3-1 prompt written (Claude-impl): `specs/T-032-L3-1-claude-impl-prompt.md`: CI install gate fix, vertex-lit town material (townfx bit 32, A/B-gated), full/village templates + offline placement tool, 12 more towns (13 of 15), preview/minimap. Hillside Northgate and Knoll go to L3-2. Implementer: Claude.
T-032 L3-1 DONE (Claude-impl): merged (#503, D-359), released vh-2026-12-21-06: 11 new towns (Capeside + 11 = 12 of 15; West Rise, Northgate, Knoll open), full/village templates, 4 new archetypes, lazy town registry (2 resident max), vertex-lit town material behind `townfx` 32 (default off pending Martin's phone A/B), paired CI install gate, preview/minimap for all towns.
Town phone default: Martin's phone A/B passed for `townfx=35` (vertex-lit, no shadows): PHONE_/TABLET_/IGPU_ profiles now default to 35 (D-360), released vh-2026-12-21-07. `?townfx=3` restores the unlit town. Next: West Rise, hillside Northgate/Knoll (L3-2), then L3a-f.
T-032 TB2 DONE (Claude-impl, reviewed by Claude): merged #507 (D-361), released vh-2026-12-21-08. Town black frames: shed/hangar triangles had zero normals (NaN in the lit materials), bloom on PHONE_MED+ spread them (main: 246/1800 black frames, 62/112 views; PR: 0). `?diag=1` panel and `townfx` bits 64-1024 added. Phone check pending (Capeside and Airport Town with `diag=1`). Open: add `town_black_check` to CI (`.github/`), fix flaky `lagoon (PHONE_LOW)` and `expand (TABLET_MED)` gates.
Phone check of vh-2026-12-21-08: Capeside driving clean (diag BLACK 0, NaN 0), Airport Town on foot once showed the 3D view only in the left half (canvas stuck at the old window size after a rotation during the load; reproduced headless: 540 px canvas in a 1200 px window on main). Fix D-362 (`js/world2/index.js` fits the canvas once a second), released vh-2026-12-21-09. Martin's second run was normal, so this is intermittent; the fix is verified headless only.
T-032 L3-2 DONE (Claude-impl, reviewed by Claude): merged #511 (D-363), released vh-2026-12-21-10: hamlet template, Northgate (village) and Knoll (hamlet) placed, 14 of 15 towns; West Rise unplaced (60,516 candidates infeasible; 4,845 fail only the lane-road connection, so a short link road is a possible later task). Phone check pending (`?world=2&fps=1&town=northgate`, `town=knoll`). Next: L3a-f big areas (L3-R renderer extension for the CBD first).
T-032 L3a-1 DONE (Claude-impl, reviewed by Claude): merged #514 (D-364), released vh-2026-12-21-11: CBD demo block behind `?world=2&cbd=1` (14 buildings, new streamed renderer reusing the old kit's facade parts). Martin's phone look/FPS verdict pending; it decides whether the rest of the CBD is built. Open: `cbd_check` not in CI; CB5 build slice (4.3 ms vs 4) and CB8 heap delta are noisy on the reviewer's machine; CBD not linked to the road network.

T-032 L3a-2 DONE (Claude-impl, reviewed by Claude): merged #517 (D-365), released vh-2026-12-22-01: downtown of about 1.2 x 1.2 km (721 buildings) behind `?world=2&cbd=1`. Martin's phone test pending. Open: join the east road to the network, traffic, farm-plot look, `cbd_check` in CI.

T-032 L3a-3 DONE (Claude-impl, reviewed by Claude): merged #520 (D-366), released vh-2026-12-23-01. Martin's phone test pending. Next: L3b (wider river, south-bank city, promenades; discuss design with Martin first), L3c bridges, L5 traffic on the new lane graph.

T-032 L3a-4 DONE (Claude-impl, reviewed by Claude): merged #523 (D-368), released vh-2026-12-23-02. Phone test pending. Open: soften the outer edge with tree belts. Next: L3b (`specs/T-032-L3b-claude-impl-prompt.md`).

T-034 World 2 sky (D-370): prompt `specs/T-034-claude-impl-prompt.md`, Claude-impl; may run beside T-032 L3b-1 (`specs/T-032-L3b-1-claude-impl-prompt.md`).

T-035 bay city (D-371): prompt `specs/T-035-1-claude-impl-prompt.md`, Claude-impl; may run beside T-032 L3b-1 and T-034. Part 2 (outer districts, resort island) after the phone test.

T-032 L3b-1 DONE (Claude-impl, reviewed by Claude): merged #527 (D-372), released vh-2026-12-23-03. Phone test pending. Next: review T-034 sky (#529, needs the river merged in), then L3b-2 south city.

T-034 DONE (Claude-impl, reviewed by Claude): merged #529 (D-373), released vh-2026-12-23-04. Phone test pending. T-032 L3b-1 phone test OK. Running: T-035-1 bay city. Next: L3b-2 south city. To fix: stale comparison bases in sky_check.py and cbd_river_check.py.

T-035-1 DONE (Claude-impl, reviewed by Claude): merged #532 (D-374), released vh-2026-12-23-05. Phone test pending. T-034 sky phone test OK. Next: T-032 L3b-2 south city, then L3c bridges, bay part 2. To fix: CB8 heap margin; stale comparison bases in sky_check.py and cbd_river_check.py.

T-035-1 phone test OK; boats fixed (D-375), vh-2026-12-24-01. Ready to start side by side: T-032 L3b-2 south city (`specs/T-032-L3b-claude-impl-prompt.md`) and T-036 shops (`specs/T-036-claude-impl-prompt.md`).
T-037 western cliff resort town designed and approved (D-377); prompt `specs/T-037-claude-impl-prompt.md`, branch `claude-impl/T-037-resort`, may start beside L3b-2 and T-036.
T-036 DONE (Claude-impl, reviewed by Claude): merged #538 (D-378), released vh-2026-12-24-02. Phone test pending. Next: T-032 L3b-2 south city, T-037 resort. To fix: downtown cbd offline file list does not replay cbd/ modules or shops.js on a first visit (older than T-036).
T-036 phone test OK; 27-round frame-time gate passes.
T-037 DONE (Claude-impl, reviewed by Claude): merged #539 (D-379), released vh-2026-12-24-03. Phone test pending. Waiting: T-032 L3b-2 south city (#536). To fix: western sky wedges (older than T-037), resort backdrop hills, resort load time.
T-038 new world as default (D-380): prompt `specs/T-038-claude-impl-prompt.md`, Claude-impl, starts after #536 is released.
T-039 north-east city (D-381): prompt `specs/T-039-claude-impl-prompt.md`, Claude-impl, starts after #536 is merged.
T-032 L3b-2 DONE: merged #536 (D-382), released vh-2026-12-24-04. Phone test pending. T-037 phone test OK (Martin, 2026-12-24). T-038 and T-039 may start. To fix: combined-city budgets, `SET_CAP` residual in shops.js, western sky wedges, resort backdrop hills and load time.
T-038 DONE: merged #546 (D-383), released vh-2026-12-24-05. Phone test pending. To fix: stale `coverage_browser.py` expectations (render jobs red on main); `we03_f1_browser_check.py` needs `world=1` when F1 is rerun; police, missions, traffic, pedestrians exist only at `?world=1`.
T-039-1 DONE: merged #547 (D-384), released vh-2026-12-25-01. Phone test pending (also vh-2026-12-24-05). Next: T-039 stage 2 (elevated road, sea bridge); add Tokyo to the default after the phone test. T-032 L3b-2 phone test OK.
vh-2026-12-25-02: Tokyo is in the default address (D-385). To fix: `tokyo_check.py` tk1 side `default` still expects no Tokyo. Open: phone picture quality (default LOW; consider a phone HIGH level). Next: US west-coast city spec (Martin approved the mock-ups; low-rise houses in full detail).
T-040 west-coast city (D-386): prompt `specs/T-040-claude-impl-prompt.md`, Claude-impl, may start now.
T-041 people (D-387): player character and pedestrians from Microsoft Rocketbox (MIT), three stages; prompt `specs/T-041-claude-impl-prompt.md`, Claude-impl, may start beside T-040.
To fix: `t022_site_a_v2_check.py` compares the save as a string, so a different key order fails the run (seen twice on #550, PHONE_LOW).
T-042 cars (D-388): own player cars, traffic fleet, city traffic, reactions; prompt `specs/T-042-claude-impl-prompt.md`, Claude-impl; stages 1 and 2 may start now, stage 3 after T-041 stage 2; Martin approves the fleet sheet before stage 3 merges. At the stage 1 release Claude deletes `lexuslc500.glb` and `fordgt500cop.glb` and updates `sw.js`.
T-043 v1 game controller (D-390): approved; prompt `specs/T-043-codex-prompt.md`, Codex, after #553 is merged.
T-041 stage 1 (hero) merged (#553) and released vh-2026-12-25-03; phone test pending. Stage 2 (pedestrians) may start; it also puts the player's soles on the visible floor.
T-044 v1 jump (D-391): approved; prompt `specs/T-044-antigravity-prompt.md`, Implementer: Gemini (Antigravity, Stage 3), may start now.
T-042 stage 1 (cars) and T-040 stage 1 (west-coast city, `?west=1`) merged (#556, #555) and released vh-2026-12-25-04 (D-392); phone tests pending. T-041 stage 1 phone test OK (Martin, 2026-12-25). Before the west city goes into the default: its vertex buffer is 99.6 % full (stage 2 bridge needs room), first arrival about 6 s, combined cities exceed the one-city limit.
T-045 forest highway (D-393): spec approved; stage 1 may start. Martin approves the tree sheet before stage 1 merges.
T-046 north coast (D-395): spec approved; prompt `specs/T-046-claude-impl-prompt.md`, Claude-impl; stage 1 (port) starts after #565 is merged.
T-043 v1 (game controller, #558) and the west-coast city in the default world (#562) released as vh-2026-12-25-05 (D-394). Pending: Martin's test with a real controller and of the default address.
T-045 stage 1 (#565) released as vh-2026-12-26-01 behind `?forest=1` (D-396); phone test pending. West-coast city phone test OK (Martin, 2026-12-26). T-046 north coast: port models done on claude-impl/T-046-1-port; roads and integration may continue.
T-047 road signs (D-397): spec approved; prompt `specs/T-047-codex-prompt.md`, Implementer: Codex; may start now, beside the T-042 car PRs. T-045 stage 1 phone test OK (Martin, 2026-12-26).
T-042: stage 2 (#570) and the draw-call fix (#568) released as vh-2026-12-26-02 (D-398). Fleet sheet approved by Martin; stage 3 (traffic) may start once T-041 stage 2 is on main (spec). Phone test of the cars pending.
T-047 signs and T-041 stage 2 released as vh-2026-12-26-03 (D-399); phone tests pending. T-042 stage 3 (traffic) may start. T-044: PR #576 open, review pending. T-046 stage 1: PR #575 open, review pending.
T-048 crowds (D-400): more pedestrians, busy centres, thinner edges; prompt `specs/T-048-claude-impl-prompt.md`, Claude-impl; may start now.
T-046 stage 1 released as vh-2026-12-26-04 (D-401); phone test pending.
T-049 north coast polish (D-402): English signs, denser woods, tall grass; prompt `specs/T-049-claude-impl-prompt.md`, Claude-impl; may start now.
T-044 jump released as vh-2026-12-26-05 (D-403); phone test pending.
T-050 downtown/old-town west expansion: spec ready (D-404), Claude-impl.
T-048, T-049, T-050 stage 1 released as vh-2026-12-27-01 (D-405); Martin's device test pending. T-050 stage 2 may start.
T-051 bay city east: spec ready (D-406), Claude-impl; starts after the next release. T-050 stage 2 (`?uptown=1`) likewise.
vh-2026-12-27-02 released (D-407); Martin device test pending. To do: update `default_route.mjs` for the forest roads and the default-address expectations in `default_check.py` / flag-off gates.
vh-2026-12-27-03 (D-408) released; Martin to report frame rate on the tablet.
T-052 coast: spec ready (D-409), Claude-impl.
vh-2026-12-27-04 (D-410) released; Martin to check frame rate.

vh-2026-12-27-05 (D-411) released: T-051 stage 1 behind `?east=1`; Martin to test on the phone. Stage 2 spec follows that test.

vh-2026-12-27-06 (D-412) released: T-050 stage 2 behind `?uptown=1`; Martin to test on the phone.

vh-2026-12-27-07 (D-413): Palm Harbour on by default. Next: T-051 stage 2 spec.

vh-2026-12-27-08 (D-414): T-052 stage 1 behind `?coast=1`; Martin to test frame rate on the phone and tablet. Stage 2 after that.

vh-2026-12-27-09 (D-415): uptown on by default.

vh-2026-12-27-10 (D-416): new upstream river water; Martin to check on the phone.

vh-2026-12-27-11 (D-417): the beach on by default; the phone test of -08 and -10 passed.
T-053 (spec 2026-12-28, implementer Codex): new light map and minimap with relief and landmark teleport markers, behind ?map2=1.
T-054 (spec 2026-12-28, Codex): pedestrian routes and crowd spread.
T-055 (spec 2026-12-28, Claude-impl, after T-054): solid pedestrians, hit reactions, voices, interface for later fighting; behind ?bodies=1.
vh-2026-12-28-12 (D-418): T-053 (?map2=1) and T-052 stage 2 (?shores=1) released, both off by default; the owner's phone test is open.
T-056 (spec 2026-12-28, Codex): the whole interface in the light style and a route line along the roads; behind ?ui2=1.

T-057 (spec 2026-12-28, Claude-impl, three stages): southwest mountain road, autumn forest, cable car, waterfall, walk-through castle; behind ?hill=1.
vh-2026-12-28-13 (D-419): T-054 (#607) released; T-056 (#608) released behind ?ui2=1. T-055 may start. Owner's phone test open.
vh-2026-12-28-14 (D-420): the light interface and new map on by default (?ui2=0 / ?map2=0 keep the old ones); owner's phone test passed. T-054 phone test OK.
vh-2026-12-28-15 (D-421): T-055 (#612, ?bodies=1) and T-057 stage A (#613, ?hill=1) released, both off by default; owner's phone test open. Voice recordings for T-055 not yet made. T-057 stage B may start.

vh-2026-12-28-16 (D-422): downhill speed fix released. Open from the owner phone test of ?hill=1: road joins to redesign, broken view behind the vineyard; then T-057 stage B.

vh-2026-12-29-01 (D-423): #616 released (mountain road gates, vineyard walls, coast worker east flag). Owner phone test open. T-057 stage B prompt handed out.

vh-2026-12-29-02 (D-424): T-057 stage B released behind ?hill=1; owner phone test open. Stage C (interiors) after that test.

vh-2026-12-29-03 (D-425): castle fountain water and cable cabin interior released behind ?hill=1; owner phone test open. Then T-057 stage C.

T-058 (D-426): coast highway `?highway=1` and stone lions released in vh-2026-12-29-04; owner phone test open.

vh-2026-12-29-05 (D-427): mountain and coast highway on by default. Next: T-057 stage C (castle interiors).

vh-2026-12-30-01 (D-428): castle interior released behind ?palace=1; owner phone test open.

vh-2026-12-30-02 (D-429): castle interior on by default. T-057 is complete (stages A-C).

T-059 (D-430): northwest desert, spec written; two stages (A land/rock/roads/gateways/sand, B places); not started.

T-060 (D-431): Starlight Park on the southwest plain (all rides and the cable car in first person, other Ferris wheels rideable, visitors and queues), spec written; four stages; not started.

vh-2026-12-30-03 (D-432): T-059 stage A (#632) released behind ?desert=1; owner phone test open. Stage B (places) after it. Found on main, not from T-059: invisible walls cross the cape road near (-707, -1509).

vh-2026-12-30-04 (D-433): T-059 stage A fixes (#635) released; owner phone test open. Open on main: Tokyo's other links are drawn 1.7-9 m off their ends; about 480 unseen guard walls on the rest of the coast road.

vh-2026-12-31-01 (D-434): desert stage A on by default. Stage B (places) not started.

vh-2026-12-31-02 (D-435): T-060 stage A (#634) released behind ?park=1; owner phone test open. Stages B (riding), C (visitors), D (money, games) after it.

T-060 stage A2 (D-436): spec written (`specs/T-060-a2-claude-impl-prompt.md`), not started. Stage B (riding) after it.
T-060 A2 part 1 (castle, lands, water): merged #640, released vh-2026-12-31-03 (D-437). Part 2 (night show, 19:00-05:00) next.
T-059 stage B (desert places): merged #643, released vh-2026-12-31-04 (D-438); phone test pending. Park A2 part 1 phone test passed; log flume water and station still to fix.
T-060 A2 part 2 (night show): merged #642, released vh-2027-01-01-01 (D-439); phone test pending. Log flume water and station still to fix.
vh-2027-01-01-02 (D-440): Tokyo link roads drawn at their real height. Night show and desert places phone tests passed. To do later: redo the fireworks sound; the west, southeast and east links meet the older roads with unaligned width and edge lines.
T-060 B (rides): merged #648, released vh-2027-01-01-03 (D-441); phone test pending. Tokyo roads phone test passed. Minor: the speed panel still reads walking 0 km/h while riding. Next: park stage C (visitors, staff, queues).
T-060 C (visitors and queues): merged #650, released vh-2027-01-02-01 (D-442); phone test pending. Stage B phone test passed. Next: park stage D. Later: redo the fireworks sound.
