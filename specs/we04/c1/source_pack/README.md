# T-019C1 documentary source pack v1 (Claude-review, 2026-12-07)

Archive (NOT in the repo; delivered to Claude-impl and Gemini by Martin): `c1_source_pack_v1.tar.xz`, 121,844 B, sha256 `56e60b8c73ac5bfba5c741e790e394320f8d6b97f79ffaff74c8f5eca94327ab`. Contains `docs/` (27 public documentary files, no asset binaries) and `source_document_ledger.json` (id, group, url, UTC, HTTP status, bytes, sha256, Gemini cross-check). This repo holds only the ledger.

Retrieval accounting (D-155, G0 condition B/C): 27 documents + 5 web searches + 3 Sketchfab API searches = 35 retrievals counted against the D-155 ceiling (40 + 10 follow-ups) and the G0 condition C freeze (36). Any further retrieval for C1a must fit the remaining margin (1 under the freeze, 5 under the ceiling); beyond 36 the plan returns to G0.

## Cross-check (Gemini independent re-retrieval, 2026-12-07T15:03Z)
24 of 27 MATCH exactly (all 13 raw GitHub text files). DIFFER: doc12 (Sketchfab page, AWS WAF challenge), doc13 (sketchfab.com/licenses, WAF 202 for Gemini; Claude-review copy is single-role evidence), doc23 (Drupal per-request tokens; same 200 and 29,653 B). doc25-27 (Sketchfab API) MATCH.

## Findings for C1a (documentary, not byte-bound unless stated)
- Draco: google/draco LICENSE is Apache-2.0 (13,898 B, sha d3709b0f...d1a4); the three r160 files are byte-identical to three.js r160 (prestart audit).
- Soldier.glb, Xbot.glb: r160 example pages credit mixamo.com; Mixamo FAQ states royalty-free use in personal, commercial and non-profit projects. Michelle.glb: no credit or license text in r160 (example pages, tree, repo) -> UNKNOWN. ferrari.glb: example credits author vicent091036 (Sketchfab 57bf6cc5...); Sketchfab page/API do not resolve (API 404) -> license UNKNOWN. waternormals: no license text in the ocean example.
- Cars (candidates by Sketchfab slug of the original archive folder name found in the 2026-11-18 conversion session; NOT byte-bound because the GLBs were re-exported with glTF-Transform v4.5.1 without metadata): porsche911 -> lionsharp "(FREE) Porsche 911 Carrera 4S", CC BY-SA 4.0, published 2013-08; lexuslc500 -> ddiaz-design "2021 Lexus LC 500 Convertible", CC BY-NC-SA 4.0, description "Based on a CSR2 3d model"; fordgt500cop -> ddiaz-design "2013 Ford Shelby GT500 - Patrol", CC BY-NC-SA 4.0, description "Based on a Need For Speed Rivals 3d model". The two game-derived models carry doubtful license standing (a Sketchfab CC label does not by itself show the game publisher's or manufacturer's rights). Current CREDITS.txt credits none of the three authors.
- Kenney: kenney.nl unreachable for Claude-review and Gemini (403); OpenGameArt car-kit page shows CC0 (corroboration only).
- Remediation of these findings is out of scope for C1a (census only) and belongs to a separate Vehicle Asset Remediation task (ChatGPT advisory 2026-12-07, not registered).
