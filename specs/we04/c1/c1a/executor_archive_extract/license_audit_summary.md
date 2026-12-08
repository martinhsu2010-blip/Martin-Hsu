# WE-04C1 stage C1a: license and provenance evidence census (NOT FOR RUNTIME)

BASE `7d1681e20db4fed0fd726ff860f136b19ef38814`. Executor: Claude-impl. This is a documentary census, not a legal
opinion. No record here says any asset is cleared for licensing, redistribution or production admission.
Every `production_admitted` question stays outside C1a; all states below wait for independent review and Martin.

## 1. Counts

| Item | Value |
|---|---|
| Records (A2 historical inventory) | 102 / 102 |
| Documentary status | EVIDENCE_COMPLETE 3, PARTIAL 95, UNKNOWN 4, CONFLICT 0 |
| Operational status | BLOCKED 12, REVIEW_REQUIRED 90 |
| Source groups | POLYHAVEN 51, THREE-R160 24, PROJECT 8, FONTS 5, THREE-EXAMPLES 5, DRACO 3, CARS 3, CANNON 1, MESHOPT 1, KENNEY 1 |
| Dispositions (UR-A2-001..014) | PROVEN_PENDING_MARTIN 3, OPEN_MISSING 8, CARRIED_REPORT_ONLY 3 (012/013/014 verbatim, sha256 recorded) |
| New issues | UR-C1A-001..004 (the four icons, UNKNOWN, BLOCKED) |
| Documents in the ledger | 27 source pack docs (doc01..doc27) + 9 git-history docs (GH-001..GH-009) |
| Runtime ledger at BASE | 104 files, 56,783,418 B, per-file mismatches 0 |

EVIDENCE_COMPLETE here means only: exact-byte identity plus retrieved terms plus recorded conditions. It is not a
clearance; the three records stay REVIEW_REQUIRED and their dispositions are PROVEN_PENDING_MARTIN.

## 2. The 11 historical blockers

| UR | Path | Identity binding | Documentary | Operational | Note |
|---|---|---|---|---|---|
| 001 | libs/draco/draco_decoder.js | git blob = r160 draco/gltf | EVIDENCE_COMPLETE | REVIEW_REQUIRED | Apache-2.0; attribution and notice true |
| 002 | libs/draco/draco_decoder.wasm | git blob = r160 draco/gltf | EVIDENCE_COMPLETE | REVIEW_REQUIRED | as 001; Emscripten runtime notices not evidenced either way |
| 003 | libs/draco/draco_wasm_wrapper.js | git blob = r160 draco/gltf | EVIDENCE_COMPLETE | REVIEW_REQUIRED | wrapper: same license text as decoder is not evidenced; README states Apache-2.0 at folder level |
| 004 | models/Michelle.glb | git blob = r160 example | PARTIAL | BLOCKED | no credit found in doc07 |
| 005 | models/Soldier.glb | git blob = r160 example | PARTIAL | BLOCKED | Mixamo credited; redistribution of this file not shown |
| 006 | models/Xbot.glb | git blob = r160 example | PARTIAL | BLOCKED | as 005 |
| 007 | models/cars/fordgt500cop.glb | slug candidate only | PARTIAL | BLOCKED | CC-BY-NC-SA-4.0 candidate; game-derived upstream |
| 008 | models/cars/lexuslc500.glb | slug candidate only | PARTIAL | BLOCKED | CC-BY-NC-SA-4.0 candidate; game-derived upstream |
| 009 | models/cars/porsche911.glb | slug candidate only | PARTIAL | BLOCKED | CC-BY-SA-4.0 candidate |
| 010 | models/ferrari.glb | git blob = r160 example | PARTIAL | BLOCKED | creator credited (doc08); listing doc12 empty, doc24 is a 404 |
| 011 | textures/waternormals.jpg | git blob = r160 example | PARTIAL | BLOCKED | no source or terms found in doc09 |

Draco: each file was judged on its own. All three match the r160 glTF variant by git blob SHA-1 (a binding aid,
not a cryptographic guarantee; local SHA-256 also recorded). The retrieved LICENSE (doc01) is from google/draco
master; the r160 README (doc02) says the glTF variant tracks the `gltf_2.0_draco_extension` branch. Both points
are written into each record's conditions/uncertainty for the reviewer.

Michelle, Soldier, Xbot, ferrari and waternormals: identity is exact, but terms that cover redistribution of these
exact files were not found, so they are capped at PARTIAL / BLOCKED / INVESTIGATE.

Cars: none of the three is byte-bound (re-exported with glTF-Transform v4.5.1; no author, license or source in the
GLB). Ford (doc27) and Lexus (doc26) listings say "Based on a Need For Speed Rivals 3d model" and "Based on a CSR2
3d model": the records state that a Sketchfab CC label alone does not show the game publisher's or the car
maker's rights. All three carry a trademark note (documentary, not a finding). Ford and Lexus are NonCommercial.

## 3. The eight historical NOT_APPLICABLE files (project files)

Evidence is git history only (GH-001..GH-009, logged `git log` / `git show --stat` outputs at BASE).

- `index.html`, `css/app.css`, `manifest.webmanifest`, `manifest.zh-TW.webmanifest`: PARTIAL / REVIEW_REQUIRED. History shows
  first add in bulk commit 563967b and later project edits; no copyright, license or SPDX marker in the content.
- Four icons: UNKNOWN / BLOCKED / INVESTIGATE, new issues UR-C1A-001..004. Added once in 563967b and never
  changed; that commit also imported third-party assets (GH-009); the PNGs carry no text metadata. There is no
  authorship basis beyond inclusion in that commit.

Per record (`git log` at BASE, full history; GH-009 is `git show --stat` of 563967b):

| Path | Evidence | Commits touching it | Documentary | Issue |
|---|---|---|---|---|
| css/app.css | GH-001, GH-009 | 5 (first 563967b, then project edits) | PARTIAL | - |
| index.html | GH-006, GH-009 | 41 (first 563967b, then project task PRs) | PARTIAL | - |
| manifest.webmanifest | GH-007, GH-009 | 2 (563967b, T-003E PR #20) | PARTIAL | - |
| manifest.zh-TW.webmanifest | GH-008, GH-009 | 2 (563967b, T-003E PR #20) | PARTIAL | - |
| icons/apple-touch-icon.png | GH-002, GH-009 | 1 (563967b only) | UNKNOWN | UR-C1A-001 |
| icons/icon-192.png | GH-003, GH-009 | 1 (563967b only) | UNKNOWN | UR-C1A-002 |
| icons/icon-512.png | GH-004, GH-009 | 1 (563967b only) | UNKNOWN | UR-C1A-003 |
| icons/icon-maskable-512.png | GH-005, GH-009 | 1 (563967b only) | UNKNOWN | UR-C1A-004 |

Why the icons differ from the other four: the text files show later project work on them in the same repository
and contain no third-party marker, which supports PARTIAL (not proof of authorship). The icons have only one event,
inclusion in a 95-file bulk commit that also brought in third-party models, textures and libraries (GH-009), and
the PNGs have no text chunk naming an author or tool. Nothing separates them from the third-party files in that
commit, so they are UNKNOWN and new blockers.

Limit: git authorship shows who committed a file, not who owns its copyright.

## 4. The other 83 records

Historical VERIFIED_DOCUMENTED records (Poly Haven CC0, three.js r160 MIT, fonts OFL-1.1, cannon-es MIT,
meshoptimizer MIT, Kenney CC0) stay PARTIAL because they have no per-file byte binding. Per spec 3.1 this is a
recorded gap, not a blocker. The Kenney record is name-mapped only; kenney.nl was unreachable.

## 5. Gaps and interpretations

- doc12 (ferrari listing) is 0 bytes and doc24 is a 23-byte 404 page: they support nothing.
- No LICENSE or NOTICE file for any bundled library is tracked at BASE (only a spec JSON matches the name).
- No web retrieval was done in C1a (D-160); all documents come from the source pack (27) or local git (9).
- Interpretations applied (Claude-review checkpoint decision): strict L2 (every evidence doc must list a non-null
  revision), L5 only for EVIDENCE_COMPLETE, string arrays sorted inside the semantic hash.
- Regression: 22 frozen commands; `09_urban` failed once on the physics ratio and passed on the single allowed
  rerun (both runs are listed verbatim in `evidence/regression.txt`).

## 6. Line cap (C1a ends over its hard maximum)

Effective C1a hard maximum 510 (400 + reserve draws 80 and 30, Claude-review decisions). Counted: source files 432
(frozen counter), replaced lines 49 (difflib) or 65 (upper bound with context), plus inline programs that wrote
deliverables or produced reported numbers (see `evidence/line_ledger.txt`). The total is over 510, so per the
second decision this archive is delivered as partial evidence with explicit gaps; no further code was written.

## 7. Next

Independent Claude-review and Gemini review of this archive; Martin decides on the three PROVEN_PENDING_MARTIN
dispositions and the 12 BLOCKED records. C1a authorizes no asset, CREDITS.txt, runtime, CACHE or release change.
