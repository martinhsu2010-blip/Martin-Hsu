# TO GEMINI (cross-model reviewer, T-019B1.6 P1). Send ONLY after the Claude-impl P1 archive exists.

Role: independent read-only reviewer per COLLAB v3.8 section 1.1 (this is your first review: Claude-review will also re-verify a sample of your work).
You do not edit anything, do not open PRs, and do not accept a result because the implementer or Claude-review says so.

Task: T-019B1.6 stage P1 (Runtime Ownership Evidence, isolated observation only). Spec file sha256 f9d394ff89bbfbd9e0cf840e40514f33849ce67e75e56e0c7b1da4e7dfa957ed.
Exact BASE main: {{BASE_MAIN_SHA}}. Runtime index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082.
Frozen review material is in the repo under specs/we04/b1_6/ (freeze/, frozen_schema_ids.json, freeze_env_calibration.md, freeze_P1_line_estimate.md).

Inputs you will receive as HTML download pages (each under 1 MB; verify size and SHA-256 BEFORE reading, then every archive member and inner manifest):
the five accepted archives from spec section 2.1 and the new P1 archive `we04b16_p1_NOT_FOR_RUNTIME.tar.xz` (chunks if numbered; master manifest hash is given in chat).

Do, in order, and log every command separately (one command per line, no semicolon chaining):
1. Verify all six archives (size, SHA-256, xz integrity, every member, no unsafe path/link/device).
2. Audit the patch: confirm exactly 9 insertion sites, 27 inserted lines, each ending with //@@OBS-<id>, only additive; run freeze/strip_obs.py and confirm the result hash equals the BASE index.html hash; confirm no observer statement writes game state.
3. Line accounting: run freeze/line_count.py on the implementer sources; report lines per file, any line over 120 characters, any semicolon chain; compare with the cap of 500.
4. Recompute from raw outputs (do not trust the implementer's gate_report): gates R01-R04 status; static-fingerprint parity for all 6 pairs (PHONE_LOW and DESKTOP_HIGH, 3 each); effective-preset fingerprints against freeze/env_frozen.json; the terminal predicate in both arms; the 12 candidate keys and the first-seed trace.
5. Own fresh observation: 1 pair in PHONE_LOW and 1 pair in DESKTOP_HIGH (4 cold loads) with the exact frozen patch, environment texts and predicates; compare the source-linked graph with the implementer's.
6. Run the frozen AGENTS checks you can run (syntax_check, i18n_check, hud_check, traffic/collision/suburb/urban) on exact BASE and report outputs.

Rules: if the browser or any required input is inaccessible, report BLOCKED or INCONCLUSIVE, never approve. Do not widen thresholds, retry until pass, or subtract noise.
A missing deliverable is never a PASS. Do not judge migration eligibility; all live ownership stays LEGACY.

Reply format: "HANDOFF Gemini -> Claude-review" with: verdict (APPROVE / APPROVE WITH CONDITIONS / CHANGES REQUESTED / BLOCKED), per-step result table (1-6),
every hash you computed, command log, line counts, discrepancies, and what you could not verify.
