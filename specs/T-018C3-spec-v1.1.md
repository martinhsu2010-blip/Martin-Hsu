# T-018C3 Visual Chunk Lifecycle: spec v1.1 (entry point)

Task: T-018C3 (WE-03 C+ series). Risk HIGH, volume SMALL, priority P1. Owner: Claude-review. Implementer: Claude-impl (separate conversation, COLLAB v3.7 §1.1, D-081), selected by Martin for this task only. Code reviewer: Codex (read-only). Independent verification and release: Claude-review. Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-11-30 23:16 ("批准") of the G0 review's three recommended options (D-092).
2. `specs/T-018C3-g0-review-v1.0.md`, conditions C3-C1..C3-C15 (binding; win over the draft).
3. `specs/T-018C3-draft-v1.0-chatgpt.md` (ChatGPT, verbatim).
4. Accepted B, C1, C2a, C2b, C2b1 specs and reviews; D-087 test policy; COLLAB v3.7.

## Martin's decisions
1. No game-loop hook: C3 runs only in a streamed test session (`we03stream`) from a session-owned frame callback; nothing outside its section changes; class A under D-087 (structural isolation, task tests, Control A vs streamed comparison; no D-029 pairs or render grid). The first task that streams real world content adds the hook and is class B.
2. C1 N-1/N-2 closed as documented C1 behaviour; the accepted C1 section is not edited; C3 always uses a monotonic clock and TRANSIENT for every key, with a test that guards it.
3. One task: `index.html` <= 550 added+changed lines (C3 section only), tests <= 1,000 lines combined, checkpoints 275/600.

## Files
`index.html` section `// === WE03C3-VISUAL-LIFECYCLE BEGIN/END ===` directly after the C2b END line; `tools/test/we03_c3_visual_lifecycle_check.mjs`; `tools/test/we03_c3_browser_check.py`. Accepted sections A2/B/C1/C2a/C2b are frozen (`tools/test/we03_frozen_sections_check.mjs`).

## Pre-start gates
Registration merged; lock PR (C3 authorized in A2/B/C1/C2a/C2b locks, frozen-sections check) merged; Claude-review pre-start audit; full BASE SHA in the handoff; D-013 confirmed; no open code PR. Branch `claude-impl/T-018C3-visual-lifecycle`. Merge only after Codex and Claude-review approve the same head SHA and Martin says "合併".
