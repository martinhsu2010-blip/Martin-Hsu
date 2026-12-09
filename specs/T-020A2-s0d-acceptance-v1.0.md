# T-020A2-S0d Acceptance Note v1.0 (Claude-review)

Task: T-020A2-S0d (PR #276, head 751d65d0d0b48604b2a6b0cc1f0ae4a658066bfc, implementer Gemini, D-186). Review: PR #276 comment of 2026-12-09 (independent re-run of three fresh sequential processes, row digests bit-identical to Gemini's; oracle PASS; main protection re-checked). Test-only, runtime 0; BASE index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082, CACHE `vh-2026-12-02-02`.

## Recommendation: READY_FOR_SCOPE_REVIEW (no S1/S2 value frozen; no option chosen)
- Driven approach confirms the MONSTER braking pitch-over: FLIP 15/36 per seed (140 km/h at dt 1/60 and 1/30, top at all dt); even at 60 and 100 km/h peak pitch is 0.78 and 1.31 rad (min up.y 0.71 and 0.25). The other five archetypes never flip.
- Cause: front-axle braking (FRONT_ONLY flips MONSTER 27/36; REAR_ONLY removes all MONSTER flips).
- MONSTER candidates (diagnostic hooks only): SCALE_075 and RAMP_030 remove flips with stop cost on non-flip cells +0.2% (max +5.8%) and +3.7% (max +8.1%); REAR_ONLY +7.5% (max +14.4%) but changes brake balance; SCALE_050 rejected (+53% / +61% on SUPER / MUSCLE); RAMP_015 still flips at top.
- Raw MONSTER top-speed stop distance (about 94 m flipped vs about 170 m upright) is a tumble artifact, not a cost.
- For non-MONSTER cars the PITCH_UP class is rear-wheel unloading (peak pitch <= 0.06 rad), not a defect.

## Limits carried to any scope
Forward service brake (brake 100) only; reverse brake, brake-on-release, handbrake interplay and wheel-lock/spin under reduced or rear-biased brakes untested; straight line, flat ground, component simulation, no devices; approach speed +-0.5 km/h; candidates are hooks, not code.

## Martin decisions still open (NOT decided by this acceptance)
Path: (a) separate MONSTER braking boundary, (b) T-020A2a rear-grip S1 first, (c) freeze both together for ChatGPT G0 (Claude-review recommends c: both touch the brake path); S1 implementer; exit-restore approval at freeze; device baselines before any release.
