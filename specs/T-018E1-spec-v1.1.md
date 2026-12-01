# T-018E1 Predictive Streaming Scheduler: spec v1.1 (entry point)

Task: T-018E1 (WE-03 C+ series). Risk HIGH, volume SMALL, priority P1. Owner: Claude-review. Implementer: Claude-impl (separate conversation, COLLAB v3.7 §1.1, D-081), selected by Martin. Code reviewer: Codex (read-only). Independent verification and release: Claude-review (separate conversation from Claude-impl). Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-12-01 20:34 ("批准") of the G0 review's four recommended options (D-102).
2. `specs/T-018E1-g0-review-v1.0.md`, conditions C-E1..C-E16 (binding; win over the draft).
3. `specs/T-018E1-draft-v1.0-chatgpt.md` (ChatGPT, verbatim).
4. Series spec and G0, accepted B..D specs and reviews; D-087; D-101; COLLAB v3.7.

## Martin's decisions
1. Architecture: E1 owns the only frame epoch and drives D then C3 through their injected `env.raf` callbacks (no autonomous subsystem loop in predictive mode); D: boot line only (<= 3 changed base lines); C3: <= 30 changed base lines (boot, shared budget, speculative demand, class-separated start order). Class A.
2. WS14 visual deadline: an object must be ACTIVE in C3 (any committed LOD) when the visual observer's footprint distance <= the session preset's C4 D12 (fixed mode: 300 m). Collision: D's WS13 rule, physical scenarios only.
3. The E1 browser check's live real-time progress assertions follow the D-101 CI-only rule; WS14 events are counted only in the deterministic Node harness.
4. One task: `index.html` <= 450 added+changed lines (E1 section plus the C3/D edits), tests <= 1,200 combined, checkpoints 225/700; over: stop and split E1a/E1b.

## Files
`index.html` section `// === WE03E1-PREDICTIVE-SCHEDULER BEGIN/END ===` directly after the D END line, plus the C3/D edits allowed by C-E3; `tools/test/we03_e1_predictive_scheduler_check.mjs`; `tools/test/we03_e1_browser_check.py`. A2..C4 frozen; C3 and D frozen in bounded-edit mode (`tools/test/we03_frozen_sections_check.mjs`). Accepted tests are not edited by the implementer.

## Pre-start gates
Registration merged; lock PR merged; Claude-review pre-start audit (boot order, injected-raf wiring probe); full BASE SHA in the handoff; D-013 confirmed; no open code PR. Branch `claude-impl/T-018E1-predictive-scheduler`. Merge only after Codex and Claude-review approve the same head SHA and Martin says "合併". No T-018E2 authorization.
