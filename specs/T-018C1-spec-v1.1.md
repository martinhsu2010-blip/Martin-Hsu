# T-018C1 Asset Registry: spec v1.1 (entry point)

Task: T-018C1 (WE-03 C+ series). Risk HIGH, volume SMALL, priority P1. Owner: Claude. Implementer: Gemini (Stage 3, D-026), selected by Martin under D-071 for T-018C1 only (D-078). Reviewer: Claude (diff review and independent verification). Design reviewer: ChatGPT (read-only). Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-11-29 23:56 ("批准") of the reviewed spec, with the four recommended options of the G0 review section 4 (below), and D-078.
2. `specs/T-018C1-g0-review-v1.0.md`, conditions C1-C1..C1-C20 (binding, win over the draft where they differ).
3. `specs/T-018C1-draft-v1.0-chatgpt.md` (ChatGPT, stored verbatim): scope, non-goals, contracts, gates WS08-WS10, early WS11, C1-G01..G18, NC01-NC18, regression list.
4. `specs/WE-03-budget-governance-v1.0.md`, WE-03 series spec and G0 review, D-065..D-077, COLLAB v3.6 section 4.3.

## Martin's decisions (2026-11-29 23:56, the G0 review's recommended options)
1. Implementer: Gemini, T-018C1 only. No other WE-03 subtask changes implementer; no gate is relaxed.
2. Ceilings: `index.html` <= 400 added+changed lines; tests <= 800 lines combined. Physics gate: D-029 method unchanged (C1-C17).
3. Device cells: not required before Gemini starts C1 (C1 is inert). After C1 is released Claude re-measures the S26 Ultra / PHONE_MED / CBD day cell (`?fps=1`, fpsCap fixed explicitly). The eight PENDING_EVIDENCE cells are required before T-018C2 starts (C2 is the first runtime-active task under C1-C18).
4. B test lock: keep the pinned pre-B BASE `f4e5782` and add an authorized-section list with four self-controls (C1-C13), instead of changing the pin.

## Scope reminder (full text in the draft and C1-C1..C1-C20)
Allowlist: `index.html` (section `WE03C1-ASSET-REGISTRY BEGIN/END` after the B block, <= 400 lines), `tools/test/we03_c1_asset_registry_check.mjs`, `tools/test/we03_c1_browser_check.py` (<= 800 lines combined). New inert property `__VH.we03c1` only; `__VH.we03` and `__VH.diag` untouched. No instance in normal play, no timer, listener, per-frame call, scene or physics object. No `sw.js`, docs, specs, `.github/`, `tools/we01..we03`, existing tests or binaries. T-018C2 and later, active streaming, numeric streaming budgets and WE-04..WE-09 are not authorized.

## Pre-start gates (all must hold before Gemini starts)
1. This spec registered (D-078) and merged.
2. Claude's test-lock PR (C1-C13: A2 `AUTHORIZED` += `WE03C1-ASSET-REGISTRY`; B lock gets the same authorized-section mechanism, pin `f4e5782` kept) merged on Martin's word.
3. Claude's pre-start audit complete: harness runs on current main, an isolated `WebGLRenderer` works in the game page under headless SwiftShader, BASE/BASE physics calibration recorded (COLLAB 4.3 item 4).
4. Full `origin/main` SHA given by Claude in the start prompt (this is the implementation BASE the C1 Node test pins); D-013 protection confirmed; no open code PR.
5. Branch `gemini/T-018C1-asset-registry`. Gemini never edits `sw.js`, merges or pushes to main.
