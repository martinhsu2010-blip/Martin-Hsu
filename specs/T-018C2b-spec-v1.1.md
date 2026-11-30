# T-018C2b Replay Driver & Observation: spec v1.1 (entry point)

Task: T-018C2b (WE-03 C+ series, second half of T-018C2). Risk HIGH, volume SMALL, priority P1. Owner: Claude. Implementer: Gemini (Stage 3), selected by Martin and confirmed at G0 (D-086). Reviewer: Claude. Design reviewer: ChatGPT. Final approver: Martin.

## Text and precedence (highest first)
1. Martin's approval of 2026-11-30 17:57 ("批准") of the G0 review's two decisions (D-086).
2. `specs/T-018C2b-g0-review-v1.0.md`, conditions C2b-C1..C2b-C14 (binding; win over the draft).
3. `specs/T-018C2b-draft-v1.0-chatgpt.md` (ChatGPT, verbatim).
4. `specs/T-018C2-g0-review-v1.0.md` C2-C11..C2-C18 as amended by D-083; D-084/D-085 notes; COLLAB v3.7.

## Martin's decisions
1. Implementer Gemini for T-018C2b only (Claude's G0 had recommended Codex or Claude for the render-path hook; accepted with the stronger negative controls of C2b-C11).
2. Device replay URL `we03replay=S1_B1_border_sweep|S6_high_speed_pass`, only with a valid `we03test`, real-time start 5 s after C2a READY (C2b-C9).

## Scope and files
`index.html` section `// === WE03C2B-REPLAY BEGIN/END ===` after the C2a END line, <= 200 added+changed lines; `tools/test/we03_c2b_replay_check.mjs`, `tools/test/we03_c2b_browser_check.py`, <= 500 lines combined. New frozen `__VH.we03c2b`. Nothing else outside the section. No C2a/C1/B/A2 change; no fix of C1 N-1/N-2 or C2a N-1..N-3.

## Pre-start gates
1. This registration merged. 2. Test-lock PR (A2/B/C1 authorize `WE03C2B-REPLAY`; C2a already does) merged. 3. N-4 fix merged (PR #173, done). 4. Two D-083 device cells recorded and reviewed (`specs/we03/c2b_device_baseline/`). 5. Claude's pre-start audit. 6. Full main SHA in the start prompt, D-013 confirmed, no open code PR. Branch `gemini/T-018C2b-replay-observation`.
