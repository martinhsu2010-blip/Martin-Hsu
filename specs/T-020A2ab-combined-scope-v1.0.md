# T-020A2a + T-020A2b Evidence and Candidate Digest v1.0 (Claude-review) — INPUT TO CHATGPT'S SPEC, NOT A SPEC, NOT AUTHORIZED

D-189: design belongs to ChatGPT. This file is Claude-review's evidence digest and candidate list; every value below (1.10, 75, gates, envelope, interaction rule) is a proposal ChatGPT may adopt, change or reject in its own spec (Spec v1.2). Claude-review does not G0 its own draft.

Supersedes `specs/T-020A2a-scope-proposal-v1.0.md` (which stays as history). Decisions: D-184 (direction A, V_B1_1.10), D-187 (S0d accepted), D-188 (path C, implementer Gemini, exit-restore approval as read from "批准").
BASE: index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, CACHE `vh-2026-12-02-02`. Evidence: S0c and S0d acceptance notes. HIGH risk; implementation needs ChatGPT design confirmation, a G0 check by Claude-review and Martin's separate "授權".

## 1. Two boundaries, one task, one PR
**A. Rear grip (T-020A2a).** In the player non-handbrake path set both rear `frictionSlip` to 3.1 x 1.10 (3.41) when the branch is neutral (brake 6) or forward service brake; otherwise 3.1. Ownership flag (e.g. `_rgBoost`) set when boosted, cleared in the handbrake branch (BASE 0.85 preserved). Exit restore: in the `toggleEnterExitCar` exit branch before `STATE.currentVehicle=null`, if the flag is set restore both rear `frictionSlip` to 3.1 and clear it.
**B. MONSTER service brake (T-020A2b).** For `this.archetype === 'MONSTER'` only, forward service brake force 100 -> 75 (S0d V_SCALE_075: removes all MONSTER flips, stop cost on non-flip cells mean +0.2%, max +5.8%). Other archetypes unchanged (their PITCH_UP is rear-wheel unloading, not a defect; global scaling costs SUPER/MUSCLE +11% to +15%). Reverse brake 90, neutral brake 6, handbrake brakes untouched. Fallback if B fails its gates: RAMP_030 (0.3 s ramp) is the next candidate, not part of this freeze; REAR_ONLY excluded (brake-balance change needs lock/spin tests).

**Interaction rule (must be in the code):** the rear-grip gate in A is decided by the player-branch state (neutral / forward service brake), NOT by comparing brakeForce to 100, so B's 75 does not silently disable A for MONSTER.

Untouched: front grip, engine force, handbrake and DRIFT, constructor / shared `wheelOptions`, AI / police / traffic, `resetTrafficBody`, sw.js, assets.

## 2. Envelope
Production: <=150 lines in `index.html` only (expected ~25). Tests: <=450 lines (profiles <=330, oracle <=120), test-only helpers copied, no edits to merged tests. No docs, specs, sw.js, CACHE by the implementer. STOP at 90% of any cap.

## 3. Gates (all evaluated on the real production code, not hooks)
A: production code digest-identical to S0c V_B1_1.10 rows (non-MONSTER archetypes; all dt 1/60, 1/30, 0.05; 3 seeds x 3 fresh sequential processes); 153 affected neutral rows RECOVERED in all repeats; gas, handbrake, Q4, Q3, Q2 equal to BASE; brake: 20/20 protected groups, 0 new pre-spun rows, heading-change bins reported; no new Q5/Q6 flips.
B: MONSTER driven straight-stop (60/100/140/top, all dt, 3 seeds) FLIP 0 and min up.y >= 0.95; non-flip stop cost <= +10% mean per speed; other archetypes bit-identical to BASE for B; MONSTER with B stays free of new LOCKED/MARGINAL neutral and brake rows when A and B are active together (re-run the S0c neutral and brake rows for MONSTER on production code); no change to reverse/handbrake rows.
Lifecycle (real `toggleEnterExitCar`): exited car rear grip 3.1; exit while handbrake keeps 0.85; AI/police never boosted; re-enter works; handbrake + steer exit transition; driven-approach straight-brake check.
Performance: step-time median <= 1.10 x BASE, equal draw calls.

## 4. Release gate
Both device baselines first (S26 Ultra PHONE_MED, Tab S11 TABLET_MED, `https://martinhsu2010-blip.github.io/Martin-Hsu/?fps=1`, CACHE `vh-2026-12-02-02`) captured by Martin, verified by Claude-review; S2 device verification by Martin; independent Claude-review re-run (D-013; D-139 not applicable, implementer Gemini); CACHE bump only by Claude-review after Martin's acceptance.

## 5. Honest limits
Component simulation; multipliers 1.00-1.05 for A untested; the 75% brake value comes from a single hook family (S0d), not tuned against real devices; MONSTER reverse braking, brake-on-release for MONSTER with B and wheel-lock behaviour at 75% are exactly what section 3 re-tests; if any gate fails, STOP and report rather than tune.

## 6. Open items
ChatGPT design confirmation of sections 1-3 (especially the interaction rule and the MONSTER-only restriction); Martin's explicit "授權" after G0.
