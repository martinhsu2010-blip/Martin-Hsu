# T-019A2 A2-G0 pre-start audit (Claude-review, 2026-12-04)

Result: **PRE-START PASS WITH GATED ITEMS.** Gemini does not start Stage 1 until the docs PR merges and Claude issues the English handoff with the exact execution BASE SHA.

| Item | Result |
|---|---|
| Closure / approvals | PASS: A1 accepted D-123; WE-03 closed D-121 (F2-C NOT_RUN D-120, benefit PENDING_EVIDENCE, M4 unruled, budget unpromoted); Martin approved spec + A2-C1..C12 + limits + waiver 2026-12-04 11:52 (D-124) |
| Locks / registration | PASS: 0 open PRs; `T-019A2` unused before this registration |
| Runtime identity | PASS: `index.html` `d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082`, `sw.js` `d974281f1d646dac158fd7deab205b624da9fc1dea5b5056177bcb446af24329`, CACHE `vh-2026-12-02-02`: byte-identical to the A1 base; main `8d35807` CI check/syntax/build/deploy all green |
| WE-01 fixtures | PASS: 8 of 8 hashes in `inputs_manifest.json` match |
| Tracked runtime assets | 89 tracked files under models/, textures/, libs/ and the manifest; aggregate sha256-of-hashes `7f6004c6f9236a15…` (prefix recorded; Claude recomputes the full list in Stage 2) |
| Source anchors | PASS (see G0 review) |
| Clean-load readiness | PASS: Claude loaded all 11 presets once with the A1 harness (Chromium 140, SwiftShader), no errors |
| Mandatory regression suite | GATED: Claude runs the nine AGENTS scripts once on the execution BASE before the Stage 1 checkpoint (runtime unchanged since the A1 base) |

## Preset readback (Claude, one cold load each, 800x450)
| Preset | WORLD.buildings | cityInfill | roofs | suburbHouses | physics bodies |
|---|---:|---:|---:|---:|---:|
| PHONE_LOW | 840 | 776 | 840 | 210 | 564 |
| PHONE_MED | 840 | 776 | 840 | 210 | 591 |
| TABLET_LOW | 840 | 776 | 840 | 210 | 570 |
| TABLET_MED | 840 | 776 | 840 | 210 | 595 |
| TABLET_HIGH | 840 | 776 | 840 | 210 | 627 |
| DESKTOP_MED | 704 | 554 | 704 | 390 | 688 |
| DESKTOP_HIGH | 704 | 554 | 704 | 390 | 700 |
| DESKTOP_ULTRA | 704 | 554 | 704 | 390 | 724 |
| IGPU_LOW | 840 | 776 | 840 | 210 | 568 |
| IGPU_MED | 840 | 776 | 840 | 210 | 599 |
| IGPU_HIGH | 840 | 776 | 840 | 210 | 625 |

Observations, not conclusions: the clock starts at 17.6 on every preset (A2-C2 applies); physics bodies differ per preset (dynamic props scale with the preset), so body counts are not a static-layout fingerprint; static layout differences between presets are to be measured in Stage 1, not inferred from these totals. The test harness had no `IGPU` device entry, Claude added one in scratch only.

## Gated items before Stage 1 starts
- G-1 Claude freezes the Stage 1 schemas, audit-ID scheme (family / slot / ordinal), sample set, numeric reproducibility criteria and one concrete mutation per NC row (A2-C6); Stage 2 and 3 freezes follow before those stages.
- G-2 Claude states the execution BASE SHA in the handoff (the main SHA after this PR merges; runtime hashes above must still match).
- G-3 Gemini provides its own Chromium build and renderer string and confirms 33 cold loads (3 x 11) are feasible within the limits; any shortfall is reported, not worked around.
- G-4 Full-frame counter check on one unmodified cell (A2-C5) before Stage 3.
- G-5 Upload unit <= 25 MiB (A2-C4) confirmed with Martin's first upload.
