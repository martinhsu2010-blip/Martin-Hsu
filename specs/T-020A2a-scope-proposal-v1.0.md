# T-020A2a S1 Scope Proposal v1.0 (Claude-review) — PROPOSAL ONLY, NOT FROZEN

Task: T-020A2a (first isolated S1 boundary of T-020A2). Direction chosen by Martin: **A = V_B1_1.10** (lock only). Evidence: `specs/T-020A2-s0c-acceptance-v1.0.md` (D-183), PR #271. BASE: index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, CACHE `vh-2026-12-02-02`.
Nothing here is authorized. Freeze, registration of the S1 child, implementer choice and implementation each need a separate Martin decision (and ChatGPT design/G0 review where the spec requires it).

## 1. Goal
Remove the post-release spin-lock of the player car in neutral and forward service braking, without changing gas, handbrake, steering, engine, front grip or any non-player vehicle.

## 2. Production change (target ~15 lines, cap 120, `index.html` only)
1. Player non-handbrake path (~8627-8633): set both rear `frictionSlip` to 3.1 x 1.10 (= 3.41) only when `brakeForce` is 6 (neutral) or 100 (forward service brake); otherwise 3.1. Set an ownership flag (e.g. `this._rgBoost = true`) when boosted.
2. Handbrake branch (~8616-8626): clear the flag, leave BASE 0.85 behaviour untouched.
3. Exit restore (protected lifecycle, see section 5): in `toggleEnterExitCar` exit branch (~9165-9173), before `STATE.currentVehicle=null`, if the flag is set restore both rear `frictionSlip` to 3.1 and clear it. Exit happens between frames, so the restore precedes the next physics step.
4. Untouched: front grip, all brake values, engine force, DRIFT, constructor / shared `wheelOptions` (7889), AI/police/traffic code, `resetTrafficBody`, sw.js, assets. No speed band, no multiplier other than 1.10.

## 3. Evidence basis and honest limits
- V_B1_1.10 recovers all 153 affected neutral rows in all 9 repeats; gas, handbrake cornering, coast-down, slope equal to BASE; 20/20 protected brake groups; 0 new pre-spun rows. Brake-on-release is a partial improvement only (heading-change bins reported, not "cured").
- Not fixed by this change: MONSTER straight-stop FLIP/PITCH_UP (independent of rear grip; separate item S0d).
- Not tested: multipliers between 1.00 and 1.05 (BASE sits near the grip limit; 1.10 gives margin over the rejected 1.05); handbrake-plus-steer exit transition; driven (not imposed-speed) approach; real devices.
- Y2 0.8 s gate is dropped; RECOVERED class (S0c definition) remains the primary gate.

## 4. Tests (cap 350 lines: ~250 Node + <=100 browser)
- Strong parity: production code digest-identical to the S0c V_B1_1.10 rows (all dt 1/60, 1/30, 0.05; 3 seeds x 3 fresh processes).
- 153 affected neutral rows RECOVERED in all repeats; gas / handbrake / Q4 / Q3 / Q2 equal to BASE.
- Brake: 20/20 protected, 0 new pre-spun (report heading-change bins); no new Q5/Q6 flips; MONSTER straight-stop unchanged.
- Real lifecycle through `toggleEnterExitCar`: exited car rear grip 3.1; exit while handbrake keeps 0.85; AI/police cars never boosted; re-enter works.
- Added: handbrake+steer exit transition and a driven-approach straight-brake check (also seeds S0d).
- Performance: step-time median <= 1.10 x BASE, equal draw calls.

## 5. Needs Martin's explicit approval at freeze
(a) Exit restore touches the protected enter/exit lifecycle (2 lines, flag-guarded). (b) Multiplier fixed at 1.10 (direction A). (c) Implementer/reviewer for S1 (Gemini Stage 3, or Claude-impl with the D-139 cross-model reviewer rule). (d) S0d before or after S1.

## 6. Release gate
Both device baselines first (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1`, CACHE `vh-2026-12-02-02`), captured by Martin and verified by Claude-review; S2 device verification and Martin acceptance before any CACHE bump.

## 7. Update D-185: combined pass, implementer Gemini
- One task T-020A2a: (a) test-only S0d diagnosis of MONSTER braking with a driven approach (test budget proposed <=150 extra lines, total test cap 500) and (b) the S1 rear-grip change of section 2. S0d runs first inside the task; its findings never widen the production change. A MONSTER fix, if any, is a separate later boundary.
- Implementer Gemini (Stage 3), branch `gemini/T-020A2a`; Claude-review independently re-runs (D-013); D-139 does not apply.
- Still needed at freeze: Martin's explicit approval of the exit-restore (section 5a); ChatGPT G0 check of the combined scope; device baselines before release.
