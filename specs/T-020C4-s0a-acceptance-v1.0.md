# T-020C4 S0a (static inventory) — acceptance (Claude-review, 2026-12-10)

Evidence: Codex plain-text bundle `T-020C4-S0a-bundle.txt` (318,578 bytes, sha256 3f3acede029e673e3da47ff697bf958d17aafc404fb83858a5732a51b08baac8): REPORT, `t020c4_inventory.mjs` (64 lines, sha256 e925f2bf..., cap 65, hard cap respected; first 61-line draft over STOP 58 was waived for that draft only), inventory (898 lines, 186,723 B, sha256 2606bfef...), eligible-rows (497), resources.sha256 (57). Runtime 0, static only, repository untouched. Codex used checkout c85930e4 under my BASE-equivalence ruling (docs-only diff to main; index.html/sw.js and six span hashes identical). Disposition accepted: **READY_FOR_SCOPE_REVIEW; no defect confirmed.**

## Independently verified by Claude-review
- Reproducibility: I ran Codex's extractor unchanged on main 4f907851: exit 0, 898 lines, 186,723 bytes, sha256 **identical** (2606bfef...). Bundle blocks re-split and hashed: all match their headers.
- From the raw rows with my own script: 872 overlap rows (584 ground-to-ring, 288 ring-to-ground), 848 distinct source samples, distance 0.038373-7.895839 m, ring-minus-ground y = +10 m on every row, pair counts equal the report (R0-R6 405, R6-R0 200, R3-R6 65 ...); 497 rows satisfy the stated eligibility rule; first keys R0:254, R0:255 (R0:256 third).
- Source facts: Math.random sites (7416-7422, 7653, 7711-7718, 8179, 9566-9567, 9831, 10071-10072) and stuckTime lines (8401, 8470-8472, 8475) match; only 10071/10072 are in the recycle path and the harness seeds them; trafficRecovery writers/reader/clear unchanged (8474, 9982 / 10068 / 10078). Preset counts, 11 routes / 8,777 samples, 12 spurs, box counts (ring-deck 377, rail 1050, median 377, spur-deck 420, pillar 124) are in the reproduced output. main protection re-checked: PR required, enforce_admins true, no force push/deletion; rulesets empty.

## What the evidence says
- **G01 (wrong-elevation classification):** the geometry exists (ground under every ring sample, XZ-only classifier), and there are 12 real ramps with rail openings, so a physical path between decks exists. But AI routes are closed loops without ramp branches, so a natural ordinary AI cannot change deck by following its route; reaching the wrong deck needs a crash or launch (or another unplanned departure). Natural reachability stays INCONCLUSIVE and is the decisive unknown.
- **G02 (sticky recovery flag):** source fact confirmed (flag cleared only at a successful recycle); the effect is an earlier recycle under the same invisible/120 m/legal/30 m gates, so no player-visible fault is shown. Likely benign.
- **G03:** no new evidence; existing tests (traffic_check, 100 freeze/wake cycles) cover it.
- **Fixture note for any S0b design:** the proposed R0:254/R0:255 sites are a ground-route car placed on the ring deck (XZ under R6). The more plausible wrong-deck case is the opposite one: a **ring-route car (R5/R6) that has left the deck** near an opening or over a rail and rests on the ground beside the ring; that is keyed on ring samples and rail-opening geometry (ring-masks index ranges 237-289, 309-361, 412-464, 484-536, 617-669, 689-741), not on ground-route overlaps. A new fixture rule would be needed at the S0b G0.

## Disposition and options (nothing authorized)
S0b, S0c, P, S1, perf and device work remain unauthorized; remaining planning envelope 285 scratch lines (350 minus 65), unallocated.
- **A. PARK (recommended):** accept S0a, keep T-020C4 on file as PARKED with this evidence (no natural path to the wrong deck shown; G02 likely benign); reopen only through a revised ChatGPT S0b spec (new fixture rule), new G0 and a new "授權".
- **B. Continue:** ask ChatGPT for a revised S0b spec, then new G0, "合併" and "授權"; the diagnostic will probably end NO_CHANGE or INCONCLUSIVE.

## Martin's decision (2026-12-10 14:59)
Option A: PARKED (kept for the future, not closed). Nothing authorized.
