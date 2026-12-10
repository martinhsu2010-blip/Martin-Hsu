# T-020C2 S1 Stage P1 (18 m candidate, R0 straight) — Claude-review result review (2026-12-10)

Verdict: **FAIL for the frozen 18 m candidate; S1 as specified cannot pass. Disposition: SCOPE_NEEDS_DESIGN** (spec §3B: not NO_CHANGE; ACCEPT_EXISTING is Martin's choice only). Evidence: Codex plain-text bundle (sha256 052064f2195ebc6f6dc508943a70aedf8b3579ef2126978a9d3fe25e481b1cf6), frozen runner e38998e9..., candidate.patch 8e643397..., CF source 9520ab71..., BASE/restored a1529845...9741 (restored byte-equal to BASE). Scratch only; repo untouched; no P2.

## Result (reproduced by Claude-review from the raw A-run rows, not only from the report)
- BASE reproduces S0 (first obstruction 10.9787 m centre, brake 60 from step 225, contact step 265, closing 6.635 m/s, min bumper gap -0.056392 m). Restored reproduces BASE exactly (same digest). Raw vs replay and A vs B digests match for BASE, CF and restored.
- CF: 18 m range engages at step 197 (17.763 m centre, 14.506 m/s) and the follower brakes at about 12 m/s^2 (speed 7.8 m/s at 11.7 m, 1.477 m/s at step 261, centre 9.338 m, i.e. about 5.1 m bumper gap left). At 1.477 m/s the **existing brake deadband releases the brake** (command [0,60] -> [0,0] at step 261, speed <= target + 1.5). From there the car has no brake and no engine and **coasts at 1.48 -> 1.21 m/s for 3.85 s, about 5.2 m**, into the stopped leader: first contact step 493, closing 1.213 m/s, min gap -0.02767 m, 6 contact frames. Range was still 18 m at the contact (no flip-flop cause). No qualifying 5 s hold; after contact the follower rebounds to negative speed and the range reverts to 11 m (352 stationary-leader frames with negative follower speed), which the Step 0 gate (forwardSpeed >= 0) makes possible but did not cause the failure. Restart works (5 m in 2.38 s after release). Zero recovery/relocation for the follower; zero range/target/command mismatches.

## Finding (important)
The defect has **two coupled causes**, not one: (1) detection too late (S0, 11 m centre) and (2) at targetSpeed 0 the controller releases the brake once speed <= 1.5 m/s (deadband, Gemini note I1), so a car that does slow below 1.5 m/s rolls on and still hits a stopped leader. A larger detection range alone cannot reach the gates. The spec itself says: if a sustained stop needs a new braking/creep rule the design FAILS and the brake law must not be changed to rescue it (spec 2.2, 2.3). No second candidate or tuning was run or is authorized.

## Process notes
- Runner allowance: 108-line runner + 31 static = 140 cumulative (hard cap 150, 135 waived); oracle 62-74 (cap 85); scratch test total 202-214 / 270; hunk 40 changed lines; runtime 0. Within the Stage P envelope.
- Not covered (and not needed for the verdict): R5, fallback, other dt, browser, moving leader, queues, perf.

## Options for Martin (nothing authorized)
- A. ACCEPT_EXISTING: stop T-020C2; the known defect stays (AI cars can rear-end a stopped car at about 6.6 m/s; benefit scope was already only ordinary-behind-ordinary).
- B. Ask ChatGPT for a revised S1 design (new spec + new G0) that changes both the detection range and the brake release at target 0 inside the same narrow gate. Larger blast radius (brake law), new verification, new authorizations.
