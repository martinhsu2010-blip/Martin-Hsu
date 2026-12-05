# WE-04A2 Stage 2 Rev 2 — Known Gaps

1. Non-boot asset paths (garage car choices, character switches, mission variants) are `UNOBSERVED` during initial boot (never labeled unused).
2. `SCENE_REFERENCED` is `UNKNOWN` for fetched GLB/glTF/bin/embedded textures because Three.js `GLTFLoader`/`ImageBitmap` does not preserve source URLs on scene objects without prohibited runtime patching.
3. GPU residency estimates cover textures with known `(w, h, format, type, mips)` only; unknown-format textures are counted separately and program/driver overhead is `UNKNOWN`.
4. `asset_license_register.json` records provenance evidence only (not legal clearance); 11 `UNKNOWN` items (`libs/draco/`, 5 three.js examples, 3 Sketchfab car models) are C1 blockers.
5. Stage 1 F3 (`STREET_FIXTURES`) is closed in Stage 2 R05 (`WORLD.lampPositions`: 98 entries, `poleInst=98`, `bulbInst=98`, `billboards=0`, `L3/L4`).
