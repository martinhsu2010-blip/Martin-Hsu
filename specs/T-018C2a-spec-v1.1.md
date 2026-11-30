# T-018C2a Synthetic Fixture and Test Loader: spec v1.1 (entry point)

Task: T-018C2a (WE-03 C+ series; first half of T-018C2 after the split). Risk HIGH, volume SMALL, priority P1. Owner: Claude. Implementer: Gemini (Stage 3, D-026), selected by Martin for T-018C2a only (D-082, COLLAB v3.7 options Codex/Gemini/Claude). Reviewer: Claude. Design reviewer: ChatGPT. Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-11-30 11:29 ("批准") of the G0 review's five recommended options, recorded in D-082.
2. `specs/T-018C2-g0-review-v1.0.md`, conditions C2-C1..C2-C18 (binding; win over the draft).
3. `specs/T-018C2-draft-v1.0-chatgpt.md` (ChatGPT, verbatim), for the parts in C2a scope.
4. WE-03 series spec, budget governance, D-065..D-081, COLLAB v3.7.

## Martin's decisions (the five recommended options)
1. Split: T-018C2a (this task) and T-018C2b (replay and observation; not registered, needs its own spec section, implementer choice and G0, starts after C2a is accepted).
2. C2a implementer Gemini; C2b implementer chosen at its G0 (Codex or Claude recommended).
3. Representative complexity: LOD0 50-100% of ceiling, LOD1 40-100%, LOD2 <= ceiling and >= 12 triangles, real detail only (C2-C7).
4. Series B1 test-only teleport means a test observation viewpoint, not moving the player (C2-C12; implemented in C2b).
5. Device baseline: nine cells at fpsCap 30, B4 = average >= 29.1 FPS per window; C2a does not start before the nine cells are recorded and reviewed (C2-C16).

## Amendment D-083 (Martin, 2026-11-30 11:55)
Decision 5 and pre-start gate 3 are replaced: the nine device cells are NOT required before C2a. Before T-018C2b starts: two reference cells (S26 Ultra PHONE_MED and Tab S11 TABLET_MED, CBD day, fpsCap 30, three MEASURE windows, B4 average >= 29.1 FPS). Before T-018C3 starts: all nine cells of C2-C16. C2a's normal-mode isolation is proven by Claude's headless structural, render-grid and D-029 checks.

## C2a scope
In: embedded canonical fixture (C2-C4), placement (C2-C5), four prototypes × three static LODs (C2-C6, C2-C7), textures and mask upload (C2-C8), C1/B registry use (C2-C9), URL activation and preset handling (C2-C3), batched init and cancellation (C2-C10), teardown, diagnostics, save isolation (C2-C13), WS26 and the C2-G/NC items in this scope plus NC25-NC28 where applicable (C2-C14).
Out: replay driver, observation viewpoint and render wrapper, destination switching (C2b).
Files: `index.html` section `// === WE03C2-FIXTURE BEGIN/END ===` after the C1 END line, <= 450 added+changed lines; `tools/test/we03_c2_fixture_check.mjs`, `tools/test/we03_c2_browser_check.py`, <= 800 lines combined. New frozen `__VH.we03c2`; nothing else outside the section.

## Pre-start gates
1. This registration merged. 2. Test-lock PR (A2/B/C1 authorize `WE03C2-FIXTURE`, malformed-section self-control) merged. 3. Nine device cells recorded and reviewed in `specs/we03/c2_device_baseline/`. 4. Claude's pre-start audit. 5. Full main SHA in the start prompt, D-013 confirmed, no open code PR. Branch `gemini/T-018C2a-synthetic-fixture`.
