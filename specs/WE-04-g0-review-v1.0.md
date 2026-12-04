# WE-04 Master v1.0 + WE-04A1 v1.0 — Claude-review G0 (v1.0)

Reviewer: Claude-review. Date: 2026-12-04. Reviewed on main `99fa5ad` (the specs cite design reference `e5af456`; D-121 landed after it). Verdict: **APPROVE WITH CONDITIONS** (both documents). Nothing is approved, registered or authorized by this review; Martin's explicit approval, the A1-G0 pre-start audit and registration come next.

## Verified (no action)
- All ten source anchors in A1 §2 exist at the stated lines in `index.html` (WORLD 2217, ROAD_NET 2761, sampleCurve 2773, buildTerrainRoad 3069, terrainHeight 3121, buildRoadNetwork 3494, buildElevatedRoads 5937, FAST_TRAVEL 10212, snapToRoad 10230, MIDTOWN_W 10223). index.html and sw.js hashes still equal the F2 candidate (d1a2f20a…, d974281f…); CACHE unchanged.
- The 11 preset names are exactly the 11 in the game. `T-019` is unused; the next decision number is D-122. Every cited decision D-013…D-121 exists. `specs/TEMPLATE.md`, WE-02 masterplan, district_plan, dependency_matrix, `f2b_report.md` and the eight WE-01 formal fixtures exist.
- Plan facts reproduce: X01 362.908 + H02 597.306 = 960.214; +ST_0305 150 = 1,110.214; +C02 130 +ST_0085 150 = 1,390.214; Site A X[-561,-441] Z[-831,-753] = 9,360 m²; B1 R01 zero margin; Phase 1 40 buildings/52 units, Phase 2 57 verified of 60.
- Arithmetic of the tables checks: six ROAD profile totals, all regional share rows (road 4 classes, C+ 40/45/15, B+ 20/40/30/10, asset S/P/H), 54-prototype seed = 8+12+10+8+10+6 and 32/19/3, art rubric weights = 100, 21 work-map nodes.

## Binding conditions
**C1 (closure).** WE-03 closure is recorded: D-121 (T-018F2 and WE-03 accepted; F2-C NOT_RUN D-120; combined benefit PENDING_EVIDENCE; M4 not ruled; budget unpromoted; no WS23 ruling). Both specs must cite D-121 and the real base SHA (`99fa5ad` or later), and drop "closure pending". Closure with exceptions is not PASS for the omitted evidence.

**C2 (scope amendment).** WE-02 (masterplan §, dependency_matrix) defines WE-04 as *external roads*. The master expands it to Scope B. This is a scope expansion that needs Martin's explicit decision recorded as a decision entry; WE-02 artifacts stay immutable.

**C3 (profile vs existing widths).** Existing ROAD_NET has avenueHalf 12 and crossHalf 11 (paved widths about 24 m and 22 m). ROAD-02 avenue carway 6.5 m / total 15.5 m and ROAD-01 total 27 m cannot be applied to existing roads without changes far beyond the ±15% triage band. State that ROAD-01..06 are concept profiles for new roads only (X01/H02) and for later engineering specs, never an A1 measurement, denominator or target. A1 only measures existing widths.

**C4 (A1 staging).** A1 is large (R01–R07, 15 loads, 10 controls). Execute in stages with a Claude checkpoint between them: Stage 1 R01+R02+R07 (coverage ledger, inventory, denominator, protection); Stage 2 R03 (dependency map); Stage 3 R04–R06. Claude verifies the Stage 1 denominator before Stage 2 starts.

**C5 (no judgment by Gemini).** R04 labels and R05 ranking must follow a rule table with thresholds fixed in the pre-start audit. Where a label needs judgment, Gemini reports measurements only; Claude/ChatGPT assign labels. Gemini does not recommend alignments or ratios. "Investigation label" wording stays.

**C6 (archive delivery).** F2-A's raw archive reached me only as a 13-part base64 paste. Before start, fix the delivery path: one archive file uploaded by Martin, a per-file SHA manifest first, size limit stated, screenshots as files. Chat base64 is not accepted for A1.

**C7 (extraction feasibility).** The game script is `<script type="module">`, so ROAD_NET, WORLD and the generators are module-scoped. `window.__VH` exposes ROAD_NET and WORLD but not elevated-road data, terrainRoads, FAST_TRAVEL or route builders. The pre-start plan must show how each road family is read. Ephemeral-copy instrumentation is permitted only as read-only getters appended to a scratch copy, with original hash, stored diff, and a fingerprint-equality check against the unmodified load. No seed, layout or world change. `Math.random` appears 16 times in index.html; the plan must show which affect road geometry and that fingerprints are repeatable (the 3× clean-load rule is kept).

**C8 (independent derivation).** Claude derives families, counts and lengths from `index.html` source and the fixtures with its own script, then compares to Gemini's runtime dump; running Gemini's assertions is not enough. Keep the ≥12-parent-road spot check, both X01/H02 endpoints, every Midtown candidate and two primary presets.

**C9 (presets).** Historical `road_survey.json` covers only DESKTOP_HIGH and PHONE_LOW (main count 12). A1 reconciles with it and reports each preset's denominator; it must not assume roads are identical because only suburb house caps (210/390, index.html 5633) are profile-dependent in the code I checked.

**C10 (path/limits).** Fixtures are under `tools/fixtures/we01/`, extractors under `tools/we01/` (spec says `fixtures/we01/`). Scratch lines ≤1,200 accepted; overrun means STOP. Gemini tracked files 0, no permanent tooling, no code PR; Claude publishes verified docs under `specs/we04/a1/` separately.

**C11 (gates and waiver).** The mandatory suite is AGENTS' list (syntax, i18n py/mjs, hud, camera, traffic, collision, suburb, urban) plus WE-03 frozen/regression, run once on the exact base. I support the scoped waiver of paired render/physics measurement only if index.html and sw.js bytes stay identical to the base; Martin must approve it explicitly. D-108 is not transferable.

**C12 (negative controls).** Each NC-A1-01..10 maps to one named assertion ID and must fail that assertion, not a generic exception (F2 mutation lesson); control passes; Claude reproduces all ten.

**C13 (performance text).** Master §10 numbers (30 FPS, B4 0.97×cap) stay proposals. Martin has voiced that performance limits could be relaxed; that is not a recorded decision. Each later spec sets its own thresholds; no waiver inherited from D-120.

**C14 (art scoring).** Rubric scores are proposed by Claude-review with evidence; Martin's ART PASS decides. Gemini never scores. A score never offsets an engineering or performance gate.

**C15 (frozen locks).** Any production bridge (M1 B2/B3) needs separate frozen-lock maintenance approval for C3/D/E1/E2; WE-03 synthetic paths are not production authority.

## Martin decisions needed
1. Approve the master as umbrella and the C2 scope expansion.
2. Approve A1 (verification-only, Gemini Stage 3, LOW/LARGE with C4–C6) and the scratch/zero-PR model.
3. Confirm the 19 discussion choices (MD01–MD19) and the B+ interpretation (B leaning C).
4. Building production choice A/B/C is unselected: not needed for A1, required before any building asset spec.
5. Approve or reject the paired-measurement waiver (C11).

## Not authorized
Production migration, road construction, building replacement, asset import, CACHE change, WE-05..WE-09, A2 or any later node.
