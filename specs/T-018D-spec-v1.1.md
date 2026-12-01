# T-018D Collision Streaming: spec v1.1 (entry point)

Task: T-018D (WE-03 C+ series). Risk HIGH, volume SMALL, priority P1. Owner: Claude-review. Implementer: Claude-impl (separate conversation, COLLAB v3.7 §1.1, D-081), selected by Martin. Code reviewer: Codex (read-only). Independent verification and release: Claude-review (separate conversation from Claude-impl). Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-12-01 15:26 ("批准") of the G0 review's three recommended options (D-098).
2. `specs/T-018D-g0-review-v1.0.md`, conditions C-D1..C-D18 (binding; win over the draft).
3. `specs/T-018D-draft-v1.0-chatgpt.md` (ChatGPT, verbatim).
4. Series spec and G0 (N5 amended for synthetic test sessions by decision 1), accepted B..C4 specs and reviews; D-087; COLLAB v3.7.

## Martin's decisions
1. Integration option A: D runs from a session-owned frame callback; no game-loop edit, nothing outside the D section; class A (D-087): structural normal-mode identity and task tests; active-mode comparison and device run are information only.
2. The 32-body / 128-shape budget stays a SOFT target; the 120 population (up to 52 bodies at 167.36 m/s) is a stress-only report, not a gate; 40/57/60 (18/25/27) are within it.
3. One task: `index.html` <= 500 added+changed lines (D section only), tests <= 1,200 lines combined, checkpoints 250/700; over: stop and split D1/D2.

## Files
`index.html` section `// === WE03D-COLLISION-LIFECYCLE BEGIN/END ===` directly after the C4 END line; `tools/test/we03_d_collision_lifecycle_check.mjs`; `tools/test/we03_d_browser_check.py`. A2..C4 are frozen (`tools/test/we03_frozen_sections_check.mjs`). Accepted tests are not edited by the implementer.

## Pre-start gates
Registration merged; lock PR (C-D16) merged; Claude-review pre-start audit (C-D5 boxes, physics APIs, filters); full BASE SHA in the handoff; D-013 confirmed; no open code PR. Branch `claude-impl/T-018D-collision-streaming`. Merge only after Codex and Claude-review approve the same head SHA and Martin says "合併". No T-018E1 authorization.
