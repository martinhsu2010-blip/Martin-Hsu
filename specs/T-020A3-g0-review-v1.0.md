# T-020A3 Spec v1.0 — Claude-review G0 (2026-12-09)

Verdict: **APPROVE WITH CONDITIONS A3-C1..A3-C9.** Source inspection plus read-only use of already committed accepted evidence; no test, probe, scratch run, branch or measurement was executed. Nothing is authorized by this review.

Reference: main b5b6f35a, CACHE `vh-2026-12-09-01`, no open PR (shared lock free), main protection re-checked (required PR, enforce_admins true, no force push/deletion, rulesets 0). Next free decision ID before this PR: D-202.

## Source findings (index.html at b5b6f35a)
- Reachable player configurations are exactly six (garage buttons 1221-1242, constructor 7852-7909): SUPER default Ferrari (no model key), MUSCLE, MONSTER, POLICE `fordcop`, SUPER `porsche911`, SUPER `lexuslc500`. Same six as the accepted S0c/S0d ARCH lists. **SPORT and SUV are not player-reachable**: SUV exists only as an AI Kenney traffic type (AI non-police forced to `kenney`, 7832).
- `power` and `vmax` come from the model key only (7838-7841); SUPER default, MUSCLE and MONSTER all get 1 / 245. `this.power` and `this.vmax` are read only in the current-player branch (8593 force, 8605 speed cap), so any change at those lines is player-only by construction; AI/police/parked branches never read them. `upgMultiplier = 1 + (upgradeLevel-1)*0.12` (8533, levels 1-5, global to all player cars) and nitro multiply both.
- Async geometry: model cars (porsche/lexus/fordcop) get wheel positions and radius rewritten in `applyCustomModel` (8337-8338) after GLB load; default Ferrari/MUSCLE/MONSTER use constructor stance. Mass 1200 and damping are shared.

## Prior evidence (accepted S0d, `tools/test/t020a2_s0d_results/proc1/r1_base`, BASE driven full-throttle approach times, upgrade 1, 9 rows per cell: 3 dt x 3 seeds; read-only, not a new measurement)
Median seconds: 60 km/h / 100 km/h / 140 km/h / top
- SUPER default, MUSCLE, MONSTER: 2.467 / 5.100 / 8.700 / 27.83 (identical to the digit)
- POLICE fordcop: 2.300 / 4.700 / 7.900 / 28.40
- SUPER lexuslc500: 2.367 / 4.900 / 8.267 / 33.33
- SUPER porsche911: 2.167 / 4.433 / 7.400 / 33.47
Versus default at 100 km/h: Lexus 3.9% faster, police 7.8%, Porsche 13.1%. Per-cell spread 1-2% (e.g. 5.05-5.15). So the G01 gap is **evidenced for SUPER/MUSCLE/MONSTER (0% separation)** and borderline for Lexus vs default (3.9% < 5%). This is evidence of identical acceleration, not a judgment that it is wrong; roles are Martin's call.

## Conditions
- **A3-C1 inventory:** freeze the six configurations above as the only eligible set; drop SPORT/SUV labels; AI Kenney and AI police are out.
- **A3-C2 S0 scope (reduced):** the accepted S0d R1 already supplies lvl-1 flat acceleration for all six. S0 remains required but only for what is new: P1 standing start (40/60/100/140 + top horizon) at upgrade 1 and 5 and nitro off/on for all six; P4 = rerun the accepted A2 `t020a2ab` check and manifest v1.1 reference on current main as the regression baseline (read-only reuse, no new code); P5 limited to a real-browser identity check (selected archetype/model -> constructor `power`/`vmax`/stance/wheel geometry after model load, enter/exit/re-enter parity). P2/P3 and G02/G03 diagnosis are not opened (no evidence of a gap; MONSTER braking stability was handled in T-020A2); they need a new review if Martin asks.
- **A3-C3 source boundary:** first S1 boundary stays one player-only propulsion expression at 8593 (and nothing at 8605: vmax unchanged), composed multiplicatively with upgrade and nitro; no constructor, `CAR_MODELS`, `CAR_STANCE` or lifecycle edit. Per-archetype/model keyed by actual configuration identity, never label strings alone.
- **A3-C4 geometry:** S0 runs use the recorded accepted `LAYOUTS`; one real-browser row per model must prove post-load wheel positions/radius equal those layouts, else STOP.
- **A3-C5 noise and quantum:** metric spread from accepted data is 1-2%; one update quantum is up to 0.05 s (1% of a 5 s metric); keep the 10% target and 2x noise rule; time-to-100 is the primary metric, top-speed only as censored/informational.
- **A3-C6 pair rule:** "pair within 5%" currently selects SUPER/MUSCLE/MONSTER (0%) and Lexus vs default (3.9%); no quota tuning; the intended direction and size are chosen by Martin after S0.
- **A3-C7 A2 regression:** any propulsion change moves driven-approach rows of the changed configuration, so S1 needs a new reference gate (manifest v1.2) with command parity plus all A2 safety gates, as in D-197; no relaxation of the 153/153, 20/20 and MONSTER stop gates.
- **A3-C8 envelopes (proposal):** S0 <=300 authored test lines (profiles 200, oracle 100; STOP at 270) instead of 500; S1 envelope set at its own G0 (indicatively 60 runtime + 250 tests, not approved); S2 reuse only. Counting rule as T-020A2.
- **A3-C9 governance:** Codex implementer (Martin-selected), branch `codex/T-020A3-S0`, test-only, no sw.js/docs/CI edits, separate Martin "授權" required for S0; S1 additionally needs device baselines on `vh-2026-12-09-01` (D-195 method; D-200 waiver not inherited), exact delivery method and fresh authorization. NO_CHANGE / ACCEPT_EXISTING remain valid closures.
