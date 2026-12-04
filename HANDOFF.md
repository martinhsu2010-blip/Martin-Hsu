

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
