# T-019B1.6 preflight C2: insertion-site inventory (Claude-review, DRAFT)
Source: index.html sha256 d1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082 (identical at main 8874ed66 and 1abbaf10). Anchors are re-bound at the execution BASE.
Result: 9 distinct sites needed (cap 12), headroom 3. No control modification needed. FEASIBLE for the producer-side lineage; async facade lineage remains the main risk.

Final state already readable in BOTH arms through window.__VH (WORLD, scene, physicsWorld, renderer): final winInstanced matrices (WORLD.winInstanced), scene meshes, cameraBlockers, roofs, buildings, bodies/shapes. New sites record only producer-side lineage that those final states cannot give.

| # | Boundary (BASE line) | Records (primitives only) | Why existing reads cannot give it |
|---|---|---|---|
| H | script top-level helper init: observer namespace window.__VHOBS (once) | observer buffers, overflow flag, serialize() | needed by all sites; counts as a site |
| S1 | city loop, immediately before `const bGroup = new THREE.Group();` (6326), after the skip guards at 6309/6322 | block ix,iz,b, district, px,pz,w,d,h; start lengths of windowData, nightWindowData, hvacTransforms, WORLD.roofs, WORLD.buildings, physicsWorld.bodies | windowData/nightWindowData/hvacTransforms are function-local; order only |
| S2 | same loop, after the `WORLD.buildings.push({...});` statement closes (about 6459) | end lengths, body ids (physicsWorld.bodies[start..end).id), bGroup child uuids/material uuids, roof index, buildings index | link source building to ranges, body, parts |
| B1 | batchStaticMeshes, first statement inside groups.forEach after `if (list.length < 2) return;` (about 10934) | group key, member mesh uuids in order, parent-chain uuids, cameraBlockers membership per member | members are removed from the scene afterwards |
| B2 | batchStaticMeshes, end of groups.forEach callback after `if (wasBlocker) ...push(mesh)` (about 10953) | merged mesh uuid, per-member position/index counts (geos), wasBlocker, cameraBlockers length | merged geometry has no span map; a failed merge shows as B1 without B2 |
| K1 | buildKitFacades, end of roofs.forEach callback (about 4260) | roof index bi (filtered list), chunk key, parts pushed to chunk.list | chunk lineage is local |
| K2 | buildKitFacades chunks.forEach, after FACADE.chunks.push (4269) | chunk key -> mesh uuid, member roof indices | merged chunk mesh |
| K3 | inside facadeBake(ch.list) merge point (to be bound at pre-start) | per-entry vertex/index spans of the chunk mesh | span mapping; may not fit if facadeBake is a single expression |
| K4 | buildKitFacades window-zeroing block, after `wi.instanceMatrix.needsUpdate = true;` (4291) | count of zeroed instances, kit-completion marker | confirms async terminal state from the producer side; final zero state also readable in control |

Notes
- Original windows occupy winInstanced indices [0, n_orig) because buildCityInfill/buildMidtownArtPilot only append later (lines 6466-6467). Midtown functions only read windowData for infill coverageWindows (4959, 5027); they do not mutate original entries. The facade-kit loop zeroes y<12.5 windows that are not coverage windows (4291).
- Original building: one addStaticBoxCollider per building (6452): own body, box half extents w/2+0.7, d/2+0.7. Padded WORLD.buildings bounds are +-1.0.
- Shared by construction (Legacy consumers to be listed in the dossier): windowData/nightWindowData/hvac InstancedMeshes (one each), cameraBlockers batches by material, chunk facade meshes, midtown/streetscape meshes sharing batch materials.
- PHONE_LOW: loadPolyHavenModels returns early, so K1-K4 never fire there (SKIPPED_BY_SOURCE).
- Risks: K3 binding; K1/K2/K4 depend on async loader timing (observer reads only); recording must not call updateMatrixWorld or any mutating method; WeakMap use is read-only.
- Falsification: strip all inserted lines and recover the original sha256; any 10th-12th site needed => report; >12 => STOP and return to G0.
