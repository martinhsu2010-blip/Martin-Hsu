# WE-04A2 v1.0 — Claude-review G0 (v1.0)

Reviewer: Claude-review. Date: 2026-12-04. Reviewed on main `8d35807e0abfb23230cb6977cfa8cdd3bdda3cb4` (the design reference itself; CI check/syntax/build/deploy all green). Verdict: **APPROVE WITH CONDITIONS**. Martin approved the spec with these conditions, the recommended scratch limits (S1 1,100 / S2 800 / S3 800, total 2,700) and the A2-specific paired-measurement waiver (A2-C10) on 2026-12-04 11:52 ("批准", D-124); registration and the pre-start audit are recorded in D-124 and `specs/we04/a2/prestart_audit.md`.

## Verified (no action)
- `index.html` `d1a2f20a…a082` and `sw.js` `d974281f…4329` (CACHE `vh-2026-12-02-02`) are byte-identical to the A1 base, so A1 evidence stays comparable.
- Anchors exist at the stated lines: QUALITY_CONFIG 1564, WORLD 2217, ROAD_NET 2761, buildCityInfill 5100, buildTrees 5359, buildSuburbParcels 5589, buildSuburbMeshes 5670, buildSuburbs 5822, buildCityDetails 7126, GLTFLoader/DRACOLoader 7600-7604, FAST_TRAVEL 10212, districtName 10251, WE03A2-DIAG 12433, `window.__VH` 12747. The 11 preset keys are exactly PHONE LOW/MED, TABLET LOW/MED/HIGH, DESKTOP MED/HIGH/ULTRA, IGPU LOW/MED/HIGH.
- All six R07 anchors exist in FAST_TRAVEL with the stated coordinates (DOWNTOWN -60,0; MIDTOWN_W -235,-300; OLDTOWN -120,-540; SUBURBS -1060,-238; OCEAN 110,20; CHILIAD -605,555). `T-019A2` is unused. All nine mandatory test scripts exist under `tools/test/`.
- `window.__VH` already exposes scene, renderer, physicsWorld, WORLD (cityInfill, cityInfillMeshes, roofs, suburbHouses, suburbBodies, suburbMeshes, suburbStats), TREES, TREE_COLLIDERS, DAY, STATE, ROAD_NET, terrainHeight and teleportTo; extraction needs no code patch. FAST_TRAVEL is a module const (static parse, as in A1).
- Existing diagnostic `?fps=1` (WE03A2-DIAG) sets `renderer.info.autoReset=false` and reports `counterScope: FULL_FRAME_ALL_PASSES`: a full-frame method exists without new code.
- Assets: 60 files under models/ + textures/ (about 51 MB), 103 PRECACHE entries all present on disk, one license locator in git (`CREDITS.txt`). A broad license register will be mostly UNKNOWN, which the spec already treats as a C1 blocker.

## Findings
**F1 (D-123 "seven" vs six presets).** Resolved: the correct number is six. A1 Stage 1 loaded all 11 presets (15 loads: PHONE_LOW x3, DESKTOP_HIGH x3, one each of the other nine) and fingerprinted roads in each; Stage 2 re-dumped buildings/colliders for five (PHONE_LOW, DESKTOP_HIGH, TABLET_HIGH, IGPU_HIGH, DESKTOP_ULTRA). Not re-dumped, equivalence assumed: PHONE_MED, TABLET_LOW, TABLET_MED, DESKTOP_MED, IGPU_LOW, IGPU_MED = six. "Seven" in D-123 was a counting error by Claude; no seventh preset exists. A2 measures all 11 directly, so the assumption ends here.

**F2 (R07 time slots are not achievable as written).** `DAY.hourSeconds = 40`: one in-game hour is 40 real seconds, the default start is 17.6 h, and no ordinary UI or URL sets the clock. A 20 s warmup plus 120 frames on SwiftShader drifts one to two in-game hours, so the spec's "<= 0.5 hour at start and end" would make all 48 cells INCONCLUSIVE, and reaching noon or 23:00 needs writing `STATE.timeOfDay`.

**F3 (scratch limits).** Three stage caps of 900 lines against a total of 2,400 is inconsistent (3 x 900 = 2,700). Stage 1 (33 loads, identity matching, collider ownership, R03) is much heavier than A1's Stage 3, which used 798 of 800.

**F4 (transfer).** Archive up to 100 MiB compressed would become about 133 MB as the download HTML Martin has to upload; A1's largest was 6.5 MB. The real upload ceiling is unknown.

**F5 (identity and precision).** Feasible but easy to over-claim: WORLD.buildings is padded and has no height outside cityInfill, bodies are compound, pooled bodies may be absent without the definition being absent. The spec already forbids proximity merges and fabricated heights; those must be proven by Claude's independent counts.

**F6 (preset-dependent assets).** PHONE_LOW skips `loadPolyHavenModels()`; asset usage will legitimately differ by preset, so R05 must be reported per preset and never extrapolated from DESKTOP_HIGH.

**F7 (negative controls).** All 12 are constructible. Rows 04, 06, 09, 11 and 12 contain several examples and must be frozen to one concrete mutation each before Stage 1.

## Binding conditions
**A2-C1 (preset note).** D-123's "seven" is superseded by six (F1); the registration docs record an errata line, no history is rewritten. A2-02 requires effective preset plus PROFILE readback for all 11 keys, and the six assumed equivalences are closed only by direct measurement.

**A2-C2 (time slots).** Replace the +-0.5 h tolerance in R07: time is set in the disposable session by one assignment to `STATE.timeOfDay` through the existing `window.__VH.STATE` (no code patch, logged in the manifest as a QA state write). Start hours are 10.0 for the noon slot and 21.0 for the night slot, so the 120-frame window stays on the intended side; start and end hours and the drift are recorded per cell and reported, with no pass/fail on drift. Lighting-dependent counts are compared only within the same slot. Any additional state write needs Claude's pre-approval.

**A2-C3 (limits).** Martin chooses (recommended): Stage 1 <= 1,100, Stage 2 <= 800, Stage 3 <= 800 lines, total <= 2,700 with shared helpers counted once. Gemini reports at 90 % use and STOPs at the cap; no compression, no excluded generated code. If Martin keeps 900/900/900, the total stays <= 2,400 and Gemini must stop and report before any stage is at risk.

**A2-C4 (transfer).** Each upload unit <= 25 MiB compressed (about 33 MB as HTML). Larger evidence is split into numbered parts, each with its own SHA-256 and a stage-level manifest listing every part; delivery stays one file per upload, never chat base64.

**A2-C5 (full-frame method).** Before Stage 3 Claude proves the `?fps=1` counters on one unmodified cell: draw calls and triangles equal an independent per-frame sum for a controlled frame; otherwise those metrics are UNAVAILABLE as the spec says. The diagnostic's own overlay and `autoReset=false` are recorded in every cell manifest.

**A2-C6 (frozen schemas and samples).** Before each stage Claude freezes the input/output schemas, the audit-ID scheme (family / slot / ordinal), the sample sets (>= 12 logical objects per preset, 12 of 48 baseline cells with each preset >= 3 and each scene and both slots covered), the numeric reproducibility criteria for static counts, and one concrete mutation per NC row.

**A2-C7 (assets).** R04 covers models/, textures/, libs/ (draco, fonts, icons, manifests), all 103 PRECACHE entries and procedural producers; vendored libraries are excluded from the line count but included in the file inventory. License status is VERIFIED_DOCUMENTED only with a locator and hash; `CREDITS.txt` alone covers only the sources it names.

**A2-C8 (offline).** The four offline attempts use a disposable Chromium context: first load online from the local server, service-worker control verified, then offline reload with all non-localhost traffic blocked. PHONE_LOW does not load PolyHaven models; the audit reports precache-listed versus actually used per preset rather than calling it a defect.

**A2-C9 (negative controls and A1 note 5).** Claude executes all 12 mutants with independently written mutations and the unmodified control. Claude may also execute A1's NC-A1-07/08/09 with its own mutants during A2-09 to close A1 open note 5; that adds no scope.

**A2-C10 (waiver).** The paired render/physics measurement waiver applies only while `index.html`, `sw.js` and every tracked runtime file stay byte-identical to the execution BASE; it does not waive R07, the mandatory regression suite (Claude runs all nine scripts once on the BASE) or any future device gate. It is a separate Martin decision, not part of "approve the spec".

**A2-C11 (A1 evidence).** A1 raw archives are not in the repo. A2 reconciles roads against the in-repo `specs/we04/a1/stage1/road_inventory.json` (45 roads, 34,158,515 mm, canonical fingerprint) and marks anything needing the raw archives SOURCE_UNAVAILABLE.

**A2-C12 (boundaries).** A2 inherits C1-C15 of the WE-04 G0 and all A1 open notes (D-123 and `claude_verification.md`). No B1/C1 authorization, canonical layout, road/terrain/building change, asset import, CACHE change, release or budget promotion. Execution BASE is the main SHA Claude states in the Stage 1 handoff, recorded with the design reference `8d35807` and hash equivalence of index.html and sw.js.

## Stop rules (unchanged from the spec, plus)
STOP if the clock cannot be set by the A2-C2 method, a stage cap or transfer unit is exceeded, a delivered archive differs from the handoff message (the delivered file is of record), or any step needs a code change.
