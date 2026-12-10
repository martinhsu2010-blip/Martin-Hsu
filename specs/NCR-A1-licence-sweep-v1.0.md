# NCR A1 licence sweep of the MPFB 2.0.18 package (v1.0)

Status: recorded (D-257). Docs-only. Performed by Claude-review offline on the official zip that Martin downloaded from extensions.blender.org and attached (2026-12-11 00:00). Nothing from the package was executed or extracted to disk; nothing is stored in the repository. This is a technical reading of the package, not legal clearance.

## 1. Integrity (independent)
- sha256 of the attached zip = c075b3e9b94b8e5556a5f03f4653602d02ea306de08126e8f55ed6dee28a2dad (equals the approved pin); size 45,956,992 B; 2,422 entries; 76,173,015 B uncompressed; no absolute or `..` paths.
- Reconciles the A1-1 report: by extension 1273 gz, 540 py, 373 json, 217 png, 10 jpg, 3 txt, 2 md, 1 obj, plus 1 toml, 1 `.mirror` (data/mesh_metadata/hm08.mirror, 245,992 B) and 1 `.thumb` (data/textures/notfound.thumb, 3,805 B) = 2,422. The "2 unexplained files" are the .mirror and .thumb files.

## 2. What the package states about licences
- Code/package: manifest `license = SPDX:GPL-3.0-or-later`. No LICENSE, COPYING or NOTICE file in the package; no CC0 licence text in the package.
- Base mesh `data/3dobjs/base.obj`: header says the asset was explicitly released as CC0 in September 2020; copyright holders at release named as Data Collection AB, Joel Palmius, Jonas Hauquier; the CC0 text is said to be in the root of the upstream repository (not in this package).
- Rig weights: all 8 `weights.*.json` files (7 standard, 1 rigify) carry `license: CC0` (their copyright field holds a placeholder joke text).
- Three `license.json` files and `mhclo.py`: UI schema/code for the user's own exported assets (choices CC0, CC-BY, AGPL, "no practical effect apart from being written to the output file"); they say nothing about the shipped data.
- Expressions: `data/expressions/README.md` says the system-shipped expressions directory is intentionally empty.

## 3. What the package does NOT label
- 1,258 morph target files (`data/targets/**/*.target.gz`, plain vertex deltas, no header), 15 rig definition files (`rig.*.json`) and the pose files: no licence field. Their licence rests on upstream statements outside the package (the earlier read of the MakeHuman LICENSE.ASSETS.md showed CC0 text but was silent on the default skeleton/rig and on non-CC0 assets).
- 10 skin textures (jpg), `sss.png`, 216 slider icon PNGs: no licence field. `data/targets/_images/README.md` says the icons were rendered by a third-party tool (ashledombos/makehuman-vignettes-tools); the author and licence of the icons are not stated.
- No `.py` file was audited line by line; the GPL-3.0-or-later manifest statement is taken as the code licence.

## 4. Effect on the gates (Claude-review position, not legal advice)
- G3 (asset bundling/terms): improved. The base mesh and the rig weight files are labelled CC0 inside the package; morph targets, skeleton definitions, textures and icons are unlabelled in-package and depend on upstream statements.
- G1 (rig licence): weights labelled CC0; skeleton definitions unlabelled; stays OPEN until an upstream statement covers them.
- G8 (terms for Claude-implementer output) and G2 (Codex terms): unchanged, open.
- Production readiness stays BLOCKED; production_admitted=false. A1 stays CLOSED INCONCLUSIVE (D-256).
- Environment: `extensions.blender.org` is still allowed in the Claude Code web environment "Default"; revert on Martin's approval.
