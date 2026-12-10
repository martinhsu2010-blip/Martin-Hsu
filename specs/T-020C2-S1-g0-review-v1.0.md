# T-020C2 S1 Spec v1.0 (stationary ordinary-leader detection) — Claude-review G0 (2026-12-10)

Spec sha256 3ba46f35940b4fccde0dc0b87002c620b1519a6c1a31431fa36703604628df9a. Verdict: **APPROVE WITH CONDITIONS S1-C1..S1-C12 for a scratch counterfactual preflight (Stage P) only.** Production S1, CI, release, CACHE bump and any frozen value (18 m, gate bounds) are NOT approved. Read-only review; no execution.

State re-checked: main 86aec034, index.html sha256 a1529845...9741 (matches); main protection unchanged (required PR, enforce_admins true, no force push/deletion, rulesets 0). Gemini read-only verification: VERIFIED WITH NOTES (source lines, kinematics, independent R0 reproduction to 6 decimals: first contact step 279, closing 6.6309, min gap -0.056392; zips NOT attached, not verified by Gemini).

## Findings
- **Source verified:** vehicle loop 8449-8454, on-foot 8455, force/brake/lights 8457-8465, recovery 8468-8476 (spec says 8467-8475; drift, no effect), trafficBlocks 9947-9952. Locators in the spec for the C1 hunk are off by a few lines; re-measure at freeze.
- **Role predicate is simpler than the spec fears:** ordinary AI = isAI && !isPolice in WORLD.vehicles. Player-owned cars get isAI=false on entry (9179); parked/Ferrari/Apex cars are non-AI; CITY.parked are instanced meshes, not vehicles; frozen cars are removed from physics (9998). There is NO mission flag on vehicles: do not invent one. The exclusions reduce to isAI, !isPolice, !frozen, visible.
- **Benefit scope is narrow (disclosed, not hidden):** the same defect exists for AI approaching a stopped player, police or non-AI car (BASE is role-blind); this S1 repairs only ordinary-behind-ordinary. That is the safest variable but the least frequent encounter. It must be stated at approval and in any release note; natural exposure may be near zero.
- **18 m arithmetic checks out:** 4.2 + 225/20 + 1.5 + 0.5 = 17.45; measured need is about 13.0 m centre distance (8.71 stopping + 2x2.097 half-lengths + 0.1 clearance), so 18 leaves about 5 m margin. Low-speed brake release below 1.5 m/s (I1) means the final stop relies on coasting; hold gate must measure it.
- **Gate risk:** heading <=10 deg and lateral <=1.0 m guards need the leader heading; if that cannot be read from existing fields without allocation, STOP (spec §2.1). Threshold flip-flop at 0.30 m/s leader speed and follower at 11-18 m centre during a leader launch is the main collateral to measure.
- **Spec is large:** perf matrix, queue tests, 31 live regressions, two-device baselines. All listed test files exist in tools/test (checked). Splitting it into preflight vs S1 keeps the scratch step small.
- **Gemini zip verification (spec §3A) is not met:** adjudicated here per §3A: Claude-review already hashed both zips and recomputed every headline number from raw rows (D-226), and Gemini independently reproduced the primary case from source. Accepted as sufficient for a scratch preflight; this deviation is recorded and approved only by Martin's merge. A text-bundle Gemini zip check stays optional and non-blocking.
- TASKS still names Claude-impl for C2; implementer is Codex (D-226). Reconciled by this registration.

## Conditions
- **S1-C1 scope:** Stage P is scratch only (runtime 0, no branch/PR/release/CACHE). No S1 production, no lock mapping, no CI wiring before a reviewed pass and a separate Martin "授權".
- **S1-C2 stage gate:** P1 = primary R0 city straight (R0:9 -> R0:33) at dt 1/60, BASE / CF / restored, two fresh processes each, plus the uninstrumented digest check, then STOP with a written checkpoint. P2 (rest of the §4.1 matrix incl. R5:23, fallbacks, dt 1/30 and 0.05, Chromium BASE/CF/restored) only after my written go.
- **S1-C3 single candidate:** exactly the spec candidate (18 m, spec gate), no sweep, no relaxation. Any failure returns SCOPE_NEEDS_DESIGN/FAIL; ACCEPT_EXISTING is Martin's choice only.
- **S1-C4 gate freeze:** before the first CF run, Codex freezes the exact gate (route ids, sample intervals from the frozen manifest and static geometry, speed/heading/lateral/height bounds) in a hashed addendum; I review it at the checkpoint-0 before runs. The hunk must stay within 60 lines with no allocation, no state and no new fields; helper byte-identical.
- **S1-C5 role predicate:** use only isAI, !isPolice, !frozen, visible, route identity; no invented flags. Negative controls: police, player-owned, non-AI Ferrari/Apex, on-foot player, frozen/invisible leader, other route, wrong leg, opposite direction.
- **S1-C6 collateral gates mandatory in P2:** moving-leader-from-rest per C2-C3 (R0 and R5), threshold crossing both ways at 0.30 m/s, low-speed approach, three-car queue; thresholds as spec §4.2 proposals, frozen in the addendum.
- **S1-C7 parity:** same-state parity over all samples of all 11 routes for noneligible states (bit-identical outputs), plus byte diff of the whole index.html outside the hunk; restored copy must equal BASE bytes.
- **S1-C8 envelope for Stage P:** runtime 0; scratch hunk <= 60; runner <= 120 (STOP 108), oracle <= 85 (STOP 76), browser (Node .mjs, per C2-C9) <= 65 (STOP 58); Stage P total <= 270 tests + hunk, STOP at 90% of each. Perf (75) and committed CI check (75) are NOT part of Stage P; the spec's total 60+420 is an S1 ceiling to be re-approved when authorizing S1. S0 tools reused read-only after hash check; any modified copy counts.
- **S1-C9 determinism:** C2-C8 rules (noise from dt 1/60 repeats only; cannon wall-clock guard; max one replacement per invalid cell).
- **S1-C10 delivery of S0 tools:** Codex needs the S0 scratch tools; I supply a plain-text bundle with sha256 per file (ZIPs failed in Codex cloud).
- **S1-C11 deferred to S1 authorization, not Stage P:** perf and draw-call matrix (4 presets), two-device baselines or a C2-only waiver (my recommendation: capture, because stopping behavior changes), CI list reconciliation, WE-03 lock mapping, D-193 release path.
- **S1-C12 reporting:** every result states that the held leader is a wheel-command intervention, one straight per family, no natural-population claim.

Nothing authorized. Stage P needs Martin's merge of this review, then a separate "授權".
