# T-018C4 Dynamic LOD Controller: spec v1.1 (entry point)

Task: T-018C4 (WE-03 C+ series). Risk HIGH, volume SMALL, priority P1. Owner: Claude-review. Implementer: Claude-impl (separate conversation, COLLAB v3.7 §1.1, D-081), selected by Martin. Code reviewer: Codex (read-only). Independent verification and release: Claude-review (separate conversation from Claude-impl). Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-12-01 08:53 ("批准") of the G0 review's three recommended options (D-095).
2. `specs/T-018C4-g0-review-v1.0.md`, conditions C4-C1..C4-C16 (binding; win over the draft).
3. `specs/T-018C4-draft-v1.0-chatgpt.md` (ChatGPT, verbatim).
4. Accepted B, C1, C2a, C2b, C2b1, C3 specs and reviews; D-087 test policy; COLLAB v3.7.

## Martin's decisions
1. Presets: auto sessions run on the 4 C2a-supported presets (PHONE_LOW, PHONE_MED, TABLET_MED, DESKTOP_HIGH); the other 7 fail closed (`UNSUPPORTED_PRESET`); their table rows stay PENDING_EVIDENCE.
2. Projected-size policy deferred (not implemented); C4-G13 and NC25 removed.
3. One task: `index.html` <= 450 added+changed lines (C4 section plus bounded C3 edits, at most 40 BASE C3 lines removed or changed), tests <= 1,000 lines combined, checkpoints 225/600.

## Files
`index.html` section `// === WE03C4-LOD-CONTROLLER BEGIN/END ===` directly after the C3 END line, plus the C3 edits allowed by C4-C1/C4-C2; `tools/test/we03_c4_lod_controller_check.mjs`; `tools/test/we03_c4_browser_check.py`. Accepted A2/B/C1/C2a/C2b are frozen; C3 is frozen in bounded-edit mode (`tools/test/we03_frozen_sections_check.mjs`). Accepted tests are not edited by the implementer.

## Pre-start gates
Registration merged; lock PR (C4-C13) merged; Claude-review pre-start audit of the seam; full BASE SHA in the handoff; D-013 confirmed; no open code PR. Branch `claude-impl/T-018C4-lod-controller`. Merge only after Codex and Claude-review approve the same head SHA and Martin says "合併". No T-018D authorization.
