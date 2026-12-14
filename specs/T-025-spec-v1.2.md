# T-025 — Blender modular building kit — spec v1.2 (v1.1 + Antigravity G0 conditions A1-A9 in s9; s9 overrides earlier text)

Status: for G0 re-check (read-only, Codex or Antigravity) then Martin's approval. Risk HIGH, LARGE. Implementer Codex (or Claude Code new conversation). Date 2026-12-14. S0 is DONE (PR #377, D-286/D-287): Blender 4.3.2 preinstalled in Codex's sandbox exports GLB with `COLOR_0`; `--compress draco` decodes with the repo's `GLTFLoader + DRACOLoader`; meshopt is forbidden (no decoder in `libs/`).
Goal, non-goals, asset waiver (D-286): unchanged from v1.0 s1-s3 except where stated below.

## 1. Integration contract (finding 1, no `index.html` change, no WE-03 lock change)
- **`index.html` is NOT changed.** The kit is a module of the city module: `?kit=1` is honoured **only together with `?city=1`**. `js/city/index.js` reads the flag and, if set, dynamically imports `js/kit/index.js` and calls `attach(cityApi)`. `?kit=1` alone does nothing (state stays `refused` for kit, city unaffected). All city parcels, `hideOld`/remnants, Site A carve-out, `WORLD.cityV2` and the T-023 install stay exactly as released; the kit only changes **what a parcel shows when it is in the near band**.
- Handle `WORLD.cityV2.kit` = `{state:'loading|ready|failed|refused', counts, ...}`. Any kit failure rolls back to the current T-024-less released T-023 look with the city still `ready`.
- Because no `index.html` block is added, `T023-CITY-INSTALL` and the 10 WE-03 strip lists are untouched (verified: they list only T022/T023 blocks). Allowed files below.

## 2. Mid/near swap and layers (finding 2)
- Per parcel, the existing city LOD already decides far / mid / near (250 ms update). Kit near band: for a parcel switched to near, the kit hides that parcel's merged mid-band facade quads **by the same per-triangle/instance mechanism the city module uses for remnants** (reversible), and shows kit pieces. Never both visible (test: hit-count of opaque layer-0 geometry in front of any glass pane = 0).
- Layers: opaque kit walls/frames/roof/crown pieces on **layer 0** (so sea reflection and shadows behave like the facades they replace); glass, interior card, awnings and small props on `DETAIL_LAYER`. Sea-reflection pass cost is part of the budget (s3). If a stage S0b measurement shows reflection cost over budget, kit walls move to `DETAIL_LAYER` and reflection keeps the mid facade (decision recorded in the PR, not silently).

## 3. Budgets (finding 4; all judged on GitHub CI, D-283; baseline = released `?city=1` build at the same pose/profile)
| Item | Desktop | Lite (tablet and `PHONE_LOW`) |
|---|---|---|
| Street/near pose draw calls | <= +40 | <= +25 |
| Aerial pose draw calls | <= +10 | <= +6 |
| Triangles, street | <= +700k | <= +250k |
| Sea-reflection pass calls/triangles | <= +5 / +60k | <= +3 / +30k |
| Extra GPU buffer + texture memory | <= 12 MiB | <= 6 MiB |
| Install time incl. GLB fetch from local origin + Draco decode (median of 5) | <= 600 ms | <= 400 ms |
| Single LOD update | <= 4 ms desktop CPU-time | <= 6 ms |
- Draw calls are bounded **by construction**: pieces are merged per **category and material** (not per piece type): max **6 kit materials** (opaque vertex-colour, glass, emissive, awning/cloth, dark interior card, metal), max **1 InstancedMesh or merged mesh per (category, material) per LOD**, max **16 near buildings active** desktop / **8** lite, near radius desktop 110 m / lite 80 m. The spec's earlier "36 pieces x materials" cannot be drawn separately.
- **`PHONE_LOW` is in scope** (no T-023 exemption): it runs the lite kit with the lite numbers. If PHONE_LOW cannot meet them the PR reports it and stops at S3 (stop rule), it does not skip the profile.
- Real-device gate (Martin): `?fps=1` on phone; target >= 45 FPS in a street pose; judged by Martin after CI.
- Prefer 2 packed GLBs (`kit-near.glb` all near pieces, `kit-roof.glb` roof/crown) to cut fetches and decoder round-trips.

## 4. Fitting pieces to arbitrary parcels (finding 3)
- Per facade, bay count `n = round(width / bayW)` with `bayW` 3.0-4.2 m by type; the bay is then stretched **only in x, within ±15 %**; if outside, use a filler bay (pier/blank wall) or change bay width variant. Never scale a window frame non-uniformly: scale the wall surround, keep the frame constant.
- Corner pieces close every corner (no gaps >0.02 m). Storeys: ground-floor height 4.2-5.0 m, upper floors by type, last floor adjusted so the cornice top is **within r.h ± 0.05 m** (r.h = collider top). The four billboard (`noRoof`) parcels: top <= r.h + 1.2 m, billboards untouched.
- Pieces must not enter: road, sidewalk (T-023 rules), neighbour parcels, Site A box; projections allowed: awning <= 3.2 m, balcony <= 1.8 m, step <= 2.0 m, cornice <= 0.9 m (T-023 s13 / T-024 s3), tested against these, not "inside the parcel" (finding 6).

## 5. Tooling, validation, repeatability (finding 5)
- `tools/blender/build_kit.py` (seeded, headless `blender -b -P`) regenerates `assets/kit/*.glb`. GitHub CI has **no Blender**: CI checks the committed GLBs only; the repeat build is Codex's local check, recorded in the PR (command, Blender version, per-file structural diff: node names, triangles, materials, attributes `POSITION/NORMAL/COLOR_0/TEXCOORD_0`, bounding boxes within 1e-4).
- Pipeline: Blender export (uncompressed GLB) -> `gltf-validator` on the **uncompressed** GLB with 0 errors / 0 warnings -> `gltf-transform optimize --compress draco` (**no meshopt**) -> committed file. CI: `gltf-validator` on the committed file (known Draco info only), `extensionsRequired` must be exactly `KHR_draco_mesh_compression` or empty, Chromium `GLTFLoader + DRACOLoader` decode with counts equal to the structural manifest `assets/kit/manifest.json` (committed text).
- Textures: only **embedded in the GLB** (WebP) or canvas-generated; no standalone PNG/WebP (D-286 waives `assets/kit/*.glb` only). Max 2 embedded images <= 1024 px. `assets/kit/LICENCE-LIST.md`: per file, generator script, Blender and gltf-transform versions, "own work, CC0", per D-286 (and D-273 terms-check if any generated asset text/tool output has terms).
- **Night**: emissive window/shopfront/crown material on one `emissive` kit material driven by the same `STATE.night` hook the city module already uses (no new per-frame JS); acceptance sheets show day and night. **mediump**: shader patches use highp-safe code only as T-023 does (mediump diff 0 test as in t024).

## 6. Invariants carried over from T-023/T-024 (finding 6)
Colliders and `r.h` unchanged; `WORLD.cameraBlockers` list unchanged and no kit mesh added to it; 2000-ray test passes; static bodies, `vh_save` untouched; 4 billboards; Site A carve-out; chained `scene.onBeforeRender`; failure paths `refused`/`failed` roll back; leftovers 0; 4+ distinct variants per type; no piece floating, no glass pane further than 0.05 m from its frame plane; no opaque geometry in front of glass.

## 7. Stages (one PR; stop rule at each; finding 7)
- **S0 done.** **S0b budget spike (stop rule)**: build ONE building category end to end (wall bay, window, storefront, roof set; 1 type) + loader + the swap on a handful of parcels; measure s3 on CI incl. sea reflection and PHONE_LOW. If any hard budget is missed by > 25 %, stop and report; do not author the rest.
- S1 author remaining pieces (v1.0 s5 list: >= 6 wall bays, 3 window styles, 3 balcony types, 4 cornices, 4 storefronts, 6 roof sets, 8 landmark crowns with distinct silhouettes, door/porch) within the merged categories. S2 assembly for all 10 types x districts palette (WORLD-PLAN s4). S3 `tools/test/t025_kit_check.py` + CI. S4 contact sheets: far, mid, **close-range storefront and tower base** (the views missed in T-024), day and night, per preset, plus `?fps=1` pack.
- **Allowed**: new `js/kit/*.js`; `js/city/index.js` (only the flag hook and swap API); `tools/blender/*`; `assets/kit/*.glb`, `manifest.json`, `LICENCE-LIST.md`; new `tools/test/t025_kit_check.py`; new `.github/workflows/t025-kit.yml` (and `t023-city.yml` only if a shared step needs it). **Forbidden**: `index.html`, `sw.js`, docs, `specs/`, any other binary, other tests/workflows, `libs/`. Claude adds the files to PRECACHE and bumps CACHE at release.
- **PR order**: T-025 S0b-S4 code PR needs no relation to PR #374 except the single-code-PR lock: Martin's decision needed (D-288 proposal): **close #374 unmerged** (superseded by the kit; its S0 budget findings remain in LOG) or park it as Draft. T-024's non-glass work (crosswalk layer, variants) is NOT carried; if Martin wants it, merge #374 first.

## 8. Acceptance
CI green with s3 budgets (GitHub CI); close-range sheets clear of floating/see-through-hollow glass; Martin's phone check. Claude review: CI numbers, structural manifest, 3 sheets per profile.

## 9. G0 re-review conditions (Antigravity, APPROVE WITH CONDITIONS; these override anything above)
- **A1 GPU memory arithmetic.** Embedded textures are **<= 512x512** each (1.33 MiB GPU with mipmaps), max 2 on desktop, **0 on lite (vertex colours only, as in S0)**. Budget in s3 counts GPU size (RGBA8 + mips), not file size, and vertex/index buffers are counted with it; if desktop cannot fit +700k triangles in 12 MiB the PR reports the measured need and proposes a number, it does not silently exceed.
- **A2 Swap API.** On kit-near a parcel hides (reversibly) both its merged layer-0 facade quads and its existing T-023 near-band 3D details (`boxMeshes`, `B.parts`, `L.near`). Kit meshes are `castShadow = false` and rely on the existing shadow proxy (`PROXY_LAYER`). If the s2 reflection fallback (kit walls to `DETAIL_LAYER`, reflection keeps the mid facade) is triggered, the mid facade must be hidden from the main camera (reflection-only layer or per-camera `onBeforeRender` toggle) so the main camera never draws both.
- **A3 Batching and timing.** Pieces are merged into **pooled merged `BufferGeometry` per material** (pattern of the city module's pools) or `BatchedMesh` if the S0b spike proves it (vendored three r160 has it); a plain `InstancedMesh` only for identical geometry. Install-time budgets in s3 are the **kit increment** over the released `?city=1` install (not city + kit). Single LOD update: **p95 <= 4 ms desktop / 6 ms lite, max <= 25 ms**.
- **A4 Flag behaviour.** `?kit=1` alone never loads `js/city/index.js`: `WORLD.cityV2` is `undefined`; nothing to refuse. `?city=1` without `?kit=1` must keep `t023_city_check.py` green (zero regression, tested in CI).
- **A5 Heights.** The roof deck top lies at `r.h ± 0.05 m`; parapet/cornice sit above it (on the 4 `noRoof` billboard parcels total top <= `r.h + 1.2 m`). The B3 parking garage is exempt from the 4.2-5.0 m ground-floor height.
- **A6 mediump** reference test is `t023_city_check.py` (DIFF <= 2 % of pixels at 8/255), since `t024_city_check.py` was never merged (D-288).
- **A7 Paths and CI.** `assets/kit/manifest.json` and `assets/kit/LICENCE-LIST.md`; workflow `t025-kit.yml` uses per-preset artifact names `t025-${{ matrix.preset }}`.
- **A8 PR #374** is closed (D-288); the single-code-PR lock is free once the S0b-S4 PR is opened.
- **A9** The Codex prompt for S0b-S4 is `specs/T-025-codex-prompt-s0b-s4.md`; the older `T-025-codex-prompt.md` is the finished S0.
