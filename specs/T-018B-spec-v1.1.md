# T-018B Chunk Registry: spec v1.1 (entry point)

Task: T-018B (WE-03 C+ series). Risk HIGH, volume SMALL, priority P1. Owner: Claude. Implementer: Gemini (Stage 3, D-026), selected by Martin under D-071 for T-018B only (D-075). Reviewer: Claude (diff review and independent verification). Design reviewer: ChatGPT (read-only). Final approver: Martin.

## Text and precedence (highest first)
1. Martin's three decisions of 2026-11-29 (below) and D-075.
2. `specs/T-018B-g0-review-v1.0.md`, conditions B-C1..B-C15 (binding, win over the draft where they differ).
3. `specs/T-018B-draft-v1.0-chatgpt.md` (ChatGPT, stored verbatim): scope, allowlist, contracts, gates WS01-05, WS25, NC01-NC12, regression commands.
4. `specs/WE-03-budget-governance-v1.0.md`, WE-03 series spec and G0 review, D-065..D-074, COLLAB v3.6 section 4.3.

## Martin's decisions (2026-11-29 19:2x)
- Implementer: Gemini, T-018B only. No other WE-03 subtask changes implementer; no gate is relaxed.
- B4 and the eight pending device cells: not required before Gemini starts. After B is released Claude re-measures the one baselined cell (S26 Ultra / PHONE_MED / CBD day, `?fps=1`, fpsCap fixed explicitly) and compares it with the A2 evidence. The eight cells are required before the first task that makes runtime code active (A2-C14).
- Physics gate: D-029 method (median PR/BASE <= 1.25 over 5 pairs, extend to 9; BASE/BASE control validity window [0.75, 1.33]) plus the deterministic gates of B-C1; test ceiling 650 lines combined. Timing that stays INCONCLUSIVE is reported as INCONCLUSIVE, never PASS.

## Scope reminder (full text in the draft, sections 3-6)
Allowlist: `index.html` (section `WE03B-CHUNK-REGISTRY BEGIN/END`, <= 350 added+changed lines), `tools/test/we03_b_chunk_registry_check.mjs`, `tools/test/we03_b_browser_check.py` (<= 650 lines combined). No `sw.js`, docs, specs, `.github/`, `tools/we01..we03`, existing tests or binaries. No instance in normal play, no per-frame call, no timer, no listener, no scene or physics object. T-018C1 and later, active streaming, numeric streaming budgets and WE-04..WE-09 are not authorized.

## Pre-start gates (all must hold before Gemini starts)
1. This spec registered (D-075) and merged.
2. Claude's pre-start audit complete: harness runs on current main, BASE/BASE physics calibration recorded (COLLAB 4.3 item 4).
3. Full `origin/main` SHA confirmed by Claude in the start prompt; D-013 protection confirmed; no open code PR (one-active-code-PR lock).
4. Branch `gemini/T-018B-chunk-registry`. Gemini never edits `sw.js`, merges or pushes to main.
