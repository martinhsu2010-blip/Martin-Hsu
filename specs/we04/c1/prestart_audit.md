# T-019C1 pre-start audit (Claude-review, 2026-12-07)

**Result: PASS WITH GATED ITEMS.** Everything Claude-review can verify alone passed. Five items need Martin or the other two roles and are gated; C1a is not released until they are closed (section 6). Spec: `specs/WE-04C1-spec-v1.1.md` sha256 `f0bc0329…7f79` (D-152). This audit is recorded as D-159 and authorizes nothing (D-158).

BASE of this audit: main `29b06306f58461e8ed213acaaba7555b228c6bbb`. The execution BASE is fixed later in the C1a handoff, after this audit PR merges. Frozen files are in `specs/we04/c1/freeze/`.

## 1. Preflight items (spec 2.3, items 1-7 and G0 B, C, I, J, L)

| # | Item | Result |
|---|---|---|
| 1 | D-150, main, priority, roadmap | PASS. B1.6 closed (D-150), C1 priority recorded (D-151), B2/B3 BLOCKED, C2 needs positive C1 + B3 + asset permission |
| 2 / L | Original A2 archive | PASS for Claude-review's copy, GATED for the other two roles (6.1). Details in section 2 |
| 3 / B | Documentary access, retention, binding | PASS for Claude-review, GATED for Claude-impl and Gemini (6.2). Details in sections 3 and 4 |
| 4 | 102 records, runtime ledger, issue IDs | PASS. Ledger section 5; the 11 IDs match `unresolved_register.json`; UR-A2-012/013/014 verified verbatim (re-review) |
| 5 | Gemini capability | GATED (6.3). Not run; D-142 is supporting evidence only |
| 6 / I | Assertion matrix, fixtures, line estimate, counter | PARTIAL: counter and normalizer frozen and tested (PASS), line estimate frozen (section 7). C1a artifact schemas, NC fixture IDs and the sample-seed commitment are frozen in the C1a handoff (6.4) |
| 7 | Code-PR lock, branch protection, docs route | PASS. main protection: PR required, enforce_admins true, no force push, no deletion; rulesets empty; 0 open PRs; docs route = docs-only PR, CI not run for `.md` only, Martin says 合併 |
| J | Regression scope | PASS. 22 Node/Python commands frozen and run at BASE (section 8). No browser smoke (zero runtime change; byte identity C1-01 plus the Node suite is sufficient) |

## 2. Original A2 archive (items 2 and L)

Martin's first upload (`Download_WE04A2_Stage2_Archive_1.html`) was a different, earlier revision (40,600 B, sha256 `cf2b7d89…e078`, no per-asset usage rows) and was rejected. His second upload (`Download_WE04A2_Stage2_Rev3.html`) decodes to exactly `we04a2_stage2_raw_evidence.tar.xz`: 47,216 B, sha256 `13d37314b11efae12b0af3d839c8dbeba1dce6f90175c5115c5e932bf80a0e85` (matches the spec). Checked: 19 regular members, no absolute or `..` paths, no links or devices; inner manifest 18 of 18 hashes match (the manifest lists every file except itself); `asset_runtime_usage.json` has 11 presets and 1,122 per-asset records; its 11 small reports are byte-identical to the tracked `specs/we04/a2/stage2/` files; BASE `2549a506…`, `index.html` d1a2f20a…, `sw.js` d974281f…, CACHE `vh-2026-12-02-02`, scratch 728 lines, tracked files modified 0.

## 3. Identity binding finding (changes the C1a outlook)

Method (metadata only, no binary downloaded): blobless partial clone of `mrdoob/three.js` at tag `r160` (commit `d04539a7…`), then `git ls-tree -r HEAD` (no `-l`) and `git hash-object` on the local files. Result: **8 of the 11 blockers are byte-identical, by git blob SHA-1, to files in three.js r160**:

| Local path | Upstream r160 path |
|---|---|
| libs/draco/draco_decoder.js | examples/jsm/libs/draco/gltf/draco_decoder.js |
| libs/draco/draco_decoder.wasm | examples/jsm/libs/draco/gltf/draco_decoder.wasm |
| libs/draco/draco_wasm_wrapper.js | examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js |
| models/Michelle.glb, Soldier.glb, Xbot.glb, ferrari.glb | examples/models/gltf/ (same names) |
| textures/waternormals.jpg | examples/textures/waternormals.jpg |

Frozen evidence: `freeze/three_r160_tree_subset.txt`. This proves the bytes exist in three.js r160; it does not prove the license of those bytes (that is C1a's work: upstream credits point to Mixamo for Soldier and to a Sketchfab creator for ferrari, to be read and adjudicated). SHA-1 is a binding aid, not a cryptographic guarantee; the executor also records the local SHA-256.

The three cars (Ford, Lexus, Porsche) were re-exported with glTF-Transform v4.5.1 (WebP textures); the GLB `asset` block has no author, license or source field, so exact-byte binding is impossible without a binary and they are expected to end PARTIAL or UNKNOWN. None of the 11 files carries provenance metadata. The repo history (263 commits after unshallowing) adds only the first-add commits of 2026-11-18 (`VICE HORIZON VI PWA`; `New cars ...`), no source information.

**Hazard for the handoffs:** on a blobless clone `git ls-tree -l` and `git grep` fetch blobs on demand, which would breach "no asset binary downloads". I hit this once, stopped it within seconds (clone `.git` 1.6 MB, no model downloaded). The handoffs forbid `-l`, `git grep`, `git checkout` and `git show` of binary paths.

## 4. Retrieval plan and reachability

Planned documentary retrievals for C1a (ceiling 40 plus 10 follow-ups; the spec returns to G0 above 36):

| Group (files) | Primary sources | Corroborating | Planned |
|---|---|---|---|
| Draco (3) | google/draco LICENSE (raw); r160 draco README | google.github.io/draco; r160 tree (binding) | 4 |
| three.js examples (5) | three.js r160 LICENSE; r160 tree (shared with Draco, counted once); example pages crediting Soldier (Mixamo) and ferrari (Sketchfab) | Mixamo FAQ; Sketchfab listing of the ferrari; example pages for Michelle, Xbot, waternormals | 8 |
| Sketchfab cars (3) | one listing page per car | sketchfab.com/licenses; CC legal text; creator pages | 9 |
| Poly Haven (51 files) | polyhaven.com/license | one asset page, CC0 text | 3 |
| Fontsource fonts (5) | OFL text Orbitron and Rajdhani | upstream font repos | 2 |
| cannon-es (1) | pmndrs/cannon-es LICENSE | package.json | 2 |
| meshoptimizer (1) | zeux/meshoptimizer LICENSE.md | - | 1 |
| Kenney Car Kit (1) | kenney.nl page (blocked here) | opengameart.org car-kit page | 3 |
| Total | | | **32** (margin 8 plus 10 follow-ups) |

Reachability from the Claude-review sandbox (HTTP status, `freeze/reach_claude_review.txt`): reachable (200): raw.githubusercontent.com (three.js, draco, meshoptimizer, cannon-es, fontsource), google.github.io/draco, sketchfab.com model and licenses pages, polyhaven.com/license, mixamo.com, Adobe Mixamo FAQ, creativecommons.org, opengameart.org, registry.npmjs.org. Not reachable: kenney.nl (403), github.com web pages (403), api.github.com for other repos (403; a git clone through the session proxy works), web.archive.org (no response), api.sketchfab.com v3 (404 for the ferrari id), kenney.itch.io (404). The Kenney primary source is therefore routed via the OpenGameArt corroborating page or Martin; Claude-impl and Gemini reachability is not yet known (6.2).

## 5. Runtime ledger (C1-01 input)

`freeze/runtime_ledger_BASE_29b06306.tsv`: 104 files, 56,783,418 B, sha256 of the TSV `7d6b3cc228b27ff103073a511c576c06b1eecba7eec07c90b5065d5700ebce5f`, **byte-identical to the B1.6 ledger** (path, size and SHA-256 per file); `index.html` d1a2f20a…, `sw.js` d974281f… (7,848 B), CACHE `vh-2026-12-02-02`. Derived from `git ls-files` minus explicit non-runtime exclusions: `specs/`, `tools/`, `.github/`, root `*.md`, `.gitignore`, `.nojekyll` (0 bytes, GitHub Pages build marker, referenced by neither `index.html` nor `sw.js`), and `handoffs/2026-11-19-claude-session.md` (a note). 104 minus the 102 A2 inventory files = `sw.js` 7,848 + `CREDITS.txt` 1,026 = 8,874 B.

## 6. Gated items (must close before C1a release)

1. **Archive to the other roles.** Martin uploads the same `Download_WE04A2_Stage2_Rev3.html` to Claude-impl and Gemini; each reports the decoded size and sha256 (must equal 47,216 / `13d37314…0e85`). Do not regenerate the page or archive.
2. **Source reachability for Claude-impl and Gemini.** Each runs the probe in the handoff (URL list in `freeze/reach_claude_review.txt`, the same URLs) and reports the status per URL. A URL only one role reaches needs a stated route (the reviewer retrieves, or Martin supplies the document); a Kenney source nobody reaches stays UNKNOWN for that record.
3. **Gemini capability (item 5).** Read-only: hash and list the Rev 3 archive, verify the inner manifest, retrieve one provenance document and report its locator, run the nine AGENTS commands and report exit codes, state Python and Node versions. Pass means the same hashes and 9 of 9 exit 0.
4. **C1a freeze in the handoff.** Closed schemas and dispatch for `license_evidence_register.json`, `source_document_ledger.json`, `issue_disposition.json`; NC-C1-01..06 and NC-C1-23 fixture IDs and data; NC-C1-19/20 fixtures for the C1a artifacts; the sample seed commitment (hash committed before reveal, selected after the executor archive freezes).
5. **Martin's explicit C1a release** after items 1 to 4, plus the exact-BASE handoff after this audit PR merges.

## 7. Line estimate (condition I; normalized physical lines, executor-authored, commands included)

Counter and normalizer: `freeze/normalize.py`, `freeze/line_count.py` (carried from B1.6, owner Claude-review), tested by `freeze/test_counter.py` (cap and cap+1 for 400, 650, 300 and 500; over 120 chars; exactly 120; semicolon chain in Python and JS; CRLF, tabs, trailing blanks; comments counted): RESULT PASS (`freeze/counter_test_output.txt`). Anchor: A2 Stage 2 scratch was 728 lines (catalog 201, runtime 315, validate 212), the runtime part being a browser harness C1 does not need.

| Stage | Main components (lines) | Estimate | Cap | Verdict |
|---|---|---:|---:|---|
| C1a | archive verify and census 80; git-blob binding 30; retrieval wrapper and 32 logged retrievals 72; disposition builder 60; stage schemas and dispatch validator 45; NC engine (mutations as JSON data, not code) 45; NC-C1-19/20 30; packaging and manifest 40; regression runner 25 | 340-430 (central 385) | 400 | Tight. Within cap at the central value; the upper end needs a reserve draw of up to about 30 |
| C1b | file, dependency (293), usage (1,122) reconcile 150; storage accounting 60; schemas and dispatch 50; canonical hash and shuffle 40; delta ledger 30; NC-C1-07..13 data and runner 30; NC-C1-19/20 10; packaging 30 | 380-500 | 650 | Within cap |
| C1c | seed plan and counts 70; consistency checks 25; NC-C1-14..16 20; NC-C1-19/20 10; packaging 20 | 120-220 | 300 | Within cap |
| C1d | aggregator 80; NC-C1-17..22 and full rerun 70; source-line ledger 40; C2 input checks 30; packaging 40; regression runner 25 | 320-410 | 500 | Within cap |
| Sum of centrals | | about 1,330 | 1,850 (2,050 with reserve) | Within the cumulative ceiling |

The spec's table envelopes (250-320 for C1a) were not re-based after conditions F and G; the figures above replace them as the frozen estimate. If C1a reaches 360 lines (90%) the executor stops and Claude-review decides a reserve draw (D-157). Estimates are planning, not proof; B1.6 ran about 30% above its first estimate.

## 8. Regression at BASE 29b06306 (condition J)

Run by Claude-review (`freeze/regression_runner.sh`, results `freeze/regression_summary_BASE_29b06306.tsv`): the nine AGENTS commands (`syntax_check.py`, `i18n_check.py`, `i18n_check.mjs`, `hud_check.mjs`, `camera_check.mjs <BASE>`, `traffic_check.mjs`, `collision_check.mjs`, `suburb_check.mjs`, `urban_check.mjs`) and 13 Node-only WE-03 checks (frozen_sections, a2_diagnostics, b_chunk_registry, c1_asset_registry, c2_fixture, c2b_replay, c3_visual_lifecycle, c4_lod_controller, d_collision_lifecycle, e1_predictive_scheduler, e2_destination_readiness, f1_stress, f1_report): **22 of 22 exit 0**. The first `hud_check` run failed only because the clone was shallow (it reads a historical commit); after fetching full history it passes (`freeze/hud_check_rerun_full_history.log`). **Requirement for executor and Gemini:** a clone with full history. Browser checks are excluded; no browser smoke. The working tree stayed clean (tracked changes 0).

## 9. Not authorized

C1a release, execution, any asset import, removal or redistribution approval, CREDITS.txt edits, runtime change, B2/B3, migration scope, canonical layout, C2/C3, CACHE, release, budget promotion. All live ownership LEGACY; `migration_ready_object_ids=[]`.
