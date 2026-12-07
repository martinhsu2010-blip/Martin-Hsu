() => { const H = (a, st) => { let h = 2166136261; for (let i = 0; i < a.length; i += st) h = Math.imul(h ^ (Math.round(a[i] * 1000) | 0), 16777619); return h >>> 0; };
 const V = __VH, r = {}, inst = [], meshes = [];
 const W = V.WORLD, dyn = new Set(), add = o => { if (o && o.traverse) o.traverse(c => dyn.add(c)); };
 [V.PLAYER && V.PLAYER.group, V.MISSION && V.MISSION.marker, V.PHYS_DEBUG && V.PHYS_DEBUG.group, W.ferrisWheel, W.radarDish, W.oceanMesh, W.dropGondola, W.carousel].forEach(add);
 (W.coasterCars || []).forEach(add); (W.pedestrians || []).forEach(n => add(n.group)); (W.yachts || []).forEach(add); (W.crates || []).forEach(c => add(c.mesh)); (W.fountainJets || []).forEach(add);
 ['crateInstancedMesh','barrelInstancedMesh','coneBaseInstancedMesh','coneBodyInstancedMesh','coneStripeInstancedMesh'].forEach(k => add(W[k]));
 (W.vehicles || []).forEach(c => { ['chassisGroup','bodyPivot','fallbackVisualGroup','flameGroup','modelTemplate','carModel'].forEach(k => add(c[k])); (c.wheelMeshes || []).forEach(add); (c.wheelClones || []).forEach(add); });

 V.scene.traverse(o => { if (dyn.has(o)) return; if (o.isInstancedMesh) inst.push(o); else if (o.isMesh) meshes.push(o); });
 r.nMesh = meshes.length; r.meshHash = meshes.reduce((h, o) => (h + Math.imul(H(o.matrixWorld.elements, 1) ^ (o.geometry.attributes.position.count * 7 + (o.visible ? 1 : 0) + (o.layers.mask | 0)), 2654435761)) >>> 0, 7);
 r.instStatic = inst.map(o => [o.count, o.geometry.attributes.position.count, H(o.instanceMatrix.array, 1), o.visible]);
 const st = V.physicsWorld.bodies.filter(b => b.mass === 0);
 r.nStatic = st.length; r.staticHash = st.reduce((h, b) => (Math.imul(h, 31) + H([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], 1) + b.shapes.length + H(b.shapes.flatMap(s => s.halfExtents ? [s.halfExtents.x, s.halfExtents.y, s.halfExtents.z] : [s.radius || 0]), 1)) >>> 0, 11);
 r.roofs = V.WORLD.roofs.length; r.buildings = V.WORLD.buildings.length; r.blockers = (V.WORLD.cameraBlockers || []).length; r.nBodies = V.physicsWorld.bodies.length;
 r.zero = (() => { const w = V.WORLD.winInstanced, a = w.instanceMatrix.array; let z = 0; for (let i = 0; i < w.count; i++) if (a[i * 16] === 0 && a[i * 16 + 5] === 0) z++; return z; })();
 return r; }
