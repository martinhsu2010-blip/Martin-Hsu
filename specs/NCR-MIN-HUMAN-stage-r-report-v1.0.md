# NCR-MIN-HUMAN Stage R report v1.0 (D-262)

Date: 2026-12-11 (authorized by Martin 23:30 Asia/Taipei). Executor: Claude-review. Method: static reading only. The pinned zip (45,956,992 B, sha256 c075b3e9...2dad, verified before reading) was extracted to a temp directory and read with standard tools; no MPFB or Blender code was imported or run; no retrieval, no download, nothing stored in the repo; temp directory deleted after the review.

## Verdict
**BLOCKED for Stage H as specified.** The smallest genuine creation operation needs eight macro-detail target files whose licence is UNKNOWN from in-package evidence. Complete negative report; no blanket G1/G3 closure.

## 1. Smallest genuine human creation operation (from source)
`HumanService.create_human(...)` in services/humanservice.py (called by operator `mpfb.create_human`, ui/new_human/newhuman/operators/createhuman.py). Call chain with defaults (gender/age/muscle/weight/proportions/height/cupsize/firmness 0.5; race 0.33 each):
1. `ObjectService.load_base_mesh` -> `bpy.ops.wm.obj_import` of `data/3dobjs/base.obj`; vertex groups from `data/mesh_metadata/basemesh_vertex_groups.json` plus a constant table in code.
2. `TargetService.reapply_macro_details` -> `calculate_target_stack_from_macro_info_dict` -> loads macro target files with `load_target` as shape keys.
3. Mask modifier, property flags, feet-on-ground transform (code only).

## 2. Dependency matrix (read/contributing at creation time)
Statically derived stack for the defaults (hand-computed from services/targetservice.py and data/targets/macrodetails/macro.json; the real run log must confirm it, since boundary values at exactly 0.5 matter):
| # | Path (in zip) | Class | Size / hash | Licence evidence in package | Status |
|---|---|---|---|---|---|
| 1 | data/3dobjs/base.obj | contributes geometry | sha256 8e761e66...b4c | header: explicitly CC0 (Sept 2020), holders Data Collection AB, J. Palmius, J. Hauquier | EVIDENCED CC0 (attribution not required by CC0; record holders) |
| 2 | data/mesh_metadata/basemesh_vertex_groups.json | read, assigns vertex groups | sha256 8cb1417b...444 | none (pure JSON, no header) | UNKNOWN |
| 3-8 | data/targets/macrodetails/{asian,caucasian,african}-{female,male}-young.target.gz | contribute shape keys (19,150 lines each) | hashes: ee17da73..., 0928ed8b..., e9d62123..., ffe69537..., 1147ae55..., 05ed84d6... | none: no header, no licence word in any of the 348 macrodetails targets | UNKNOWN |
| 9-10 | data/targets/macrodetails/universal-{female,male}-young-averagemuscle-averageweight.target.gz | read, 0 data lines (empty targets) | 30046c85..., e8146511... | none | UNKNOWN (no geometric contribution) |
| 11 | data/targets/macrodetails/macro.json | read (interpolation table) | 5b6dfabc...6e | none | UNKNOWN |
| - | MPFB Python code | executed | package | manifest SPDX GPL-3.0-or-later; no LICENSE file | code licence evidenced by manifest only (D-257) |
No height, proportions or breast targets are required at the defaults by this reading. Initialization additionally reads `data/targets/target.json` (UI) and registers 216 slider icons (D-257: unlabelled); these are read-at-init, not contributing to the mesh, and remain UNKNOWN. No rig, clothing, hair, texture or animation file is used by `create_human`.

## 3. Findings
- Only base.obj has in-package licence evidence. The macro target files that shape the default human have none, so rights to use them cannot be concluded from the approved offline evidence. The retrieval allowance is exhausted (16/16); external confirmation would need a new, separately approved action.
- Do not infer CC0 for the targets: D-257 found CC0 text only for base.obj and the eight rig weight files.
- GB-03: the narrow fixture as specified (`create_human` with macro targets) cannot be satisfied on current evidence.
- Variation worth ChatGPT's judgment, not a recommendation to bypass: a base-mesh-only operation, `ObjectService.load_base_mesh(load_vertex_groups=False)`, depends on base.obj alone (CC0 evidenced) but is not a "genuine human creation operation" as the spec defines it, and it still runs MPFB code (the rights scope in E9 and any new scope would need Martin's own-words approval).
- G2/G8 (operator/tool rights) not waived. G1 open, G3 partial, production BLOCKED, production_admitted=false.

## 4. Return path
Findings go to ChatGPT for any Stage H refreeze. Stage H stays unregistered. Nothing authorized.
