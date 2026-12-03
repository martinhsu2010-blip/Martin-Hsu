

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
