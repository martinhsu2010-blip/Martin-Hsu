// Claude independent adversarial probe for PR #161 (real three r160 classes, no WebGL).
import fs from 'node:fs';
import * as THREE from '/home/claude/martin-hsu/libs/three/build/three.module.js';
const html = fs.readFileSync('/home/claude/martin-hsu/index.html', 'utf8');
const B = '        // === WE03C1-ASSET-REGISTRY BEGIN ===', E = '        // === WE03C1-ASSET-REGISTRY END ===';
const src = html.slice(html.indexOf(B), html.indexOf(E) + E.length);
const api = new Function('window', `'use strict';\n${src}\nreturn WE03C1_API;`)({ __VH: {} });
let now = 0; const clock = () => now;
const out = []; const ok = (name, cond, extra = '') => out.push(`${cond ? 'OK  ' : 'BAD '} ${name} ${extra}`);
const code = (fn) => { try { fn(); return 'NO_THROW'; } catch (e) { return e.code || e.message; } };
const td = (w, h, extra = {}) => ({ width: w, height: h, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, colorSpace: THREE.NoColorSpace, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, flipY: false, ...extra });
const mkTex = (d) => (m) => { const t = m.texture('DataTexture', new Uint8Array(d.width * d.height * 4), d.width, d.height, d.format, d.type); Object.assign(t, { colorSpace: d.colorSpace, wrapS: d.wrapS, wrapT: d.wrapT, magFilter: d.magFilter, minFilter: d.minFilter, generateMipmaps: d.generateMipmaps, flipY: d.flipY }); return t; };
const mkGeo = (n = 9) => (m) => { const g = m.geometry(); g.setAttribute('position', m.attribute(new Float32Array(n), 3)); return g; };
const reg = (lim) => api.createAssetRegistry({ three: THREE, clock, cacheLimits: lim });
const disposed = (o) => { let n = 0; o.addEventListener('dispose', () => n++); return () => n; };

// world objects
const worldGeo = new THREE.BoxGeometry(), worldTex = new THREE.DataTexture(new Uint8Array(4), 1, 1); const wgd = disposed(worldGeo), wtd = disposed(worldTex);
let r = reg();
ok('borrowed geometry rejected', code(() => r.acquire({ key: 'GEOMETRY:w/a@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: () => worldGeo })) === 'OWNERSHIP_REJECTED');
ok('minted geo with world attribute rejected', code(() => r.acquire({ key: 'GEOMETRY:w/b@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { const g = m.geometry(); g.setAttribute('position', worldGeo.attributes.position); return g; } })) === 'OWNERSHIP_REJECTED');
ok('minted geo with world index rejected', code(() => r.acquire({ key: 'GEOMETRY:w/c@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { const g = mkGeo()(m); g.setIndex(worldGeo.index); return g; } })) === 'OWNERSHIP_REJECTED');
ok('material with world texture rejected', code(() => r.acquire({ key: 'MATERIAL:w/d@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: {} }, factory: (m) => m.material('MeshBasicMaterial', { map: worldTex }) })) === 'OWNERSHIP_REJECTED');
ok('world objects never disposed', wgd() === 0 && wtd() === 0 && typeof worldGeo.dispose === 'function' && !Object.getOwnPropertyDescriptor(worldGeo, 'dispose'));
let s = r.snapshot(); ok('no record after rejections', s.geometryRecordCount + s.materialRecordCount === 0 && s.activeExternalHandleCount === 0, JSON.stringify({ own: s.ownershipRejectionCount }));

// two minted primaries -> both disposed
let leaked = [];
ok('two primaries rejected', code(() => r.acquire({ key: 'GEOMETRY:w/e@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { const t = mkTex(td(2, 2))(m); leaked.push(disposed(t)); const g = mkGeo()(m); leaked.push(disposed(g)); return g; } })) === 'OWNERSHIP_REJECTED');
// note: listeners attached after mint; disposal happens in rollback after return
ok('both minted disposed on rejection', leaked.every((f) => f() === 1), leaked.map((f) => f()).join(','));
// mint after factory
let saved; r.acquire({ key: 'GEOMETRY:w/f@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { saved = m; return mkGeo()(m); } });
ok('mint closed after factory', code(() => saved.geometry()) === 'MINT_CLOSED');
// reentrant acquire inside factory
const before = r.snapshot();
ok('reentrant acquire in factory -> failure, no partial', code(() => r.acquire({ key: 'GEOMETRY:w/g@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { r.acquire({ key: 'GEOMETRY:w/g@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo() }); return mkGeo()(m); } })) === 'CREATION_FAILED' && r.snapshot().geometryRecordCount === before.geometryRecordCount);

// texture descriptor mismatch
ok('texture size mismatch rejected', code(() => r.acquire({ key: 'TEXTURE:w/t@1', type: 'TEXTURE', descriptor: td(4, 4), factory: mkTex(td(2, 2)) })) === 'OWNERSHIP_REJECTED');
// undeclared registry texture on material
const t1 = r.acquire({ key: 'TEXTURE:w/t1@1', type: 'TEXTURE', descriptor: td(4, 4), factory: mkTex(td(4, 4)) });
ok('undeclared registry texture rejected', code(() => r.acquire({ key: 'MATERIAL:w/m0@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: {} }, factory: (m) => m.material('MeshBasicMaterial', { map: t1.resource }) })) === 'OWNERSHIP_REJECTED');
// deps rollback: factory throws -> texture ref back to 1
code(() => r.acquire({ key: 'MATERIAL:w/m1@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:w/t1@1', aoMap: 'TEXTURE:w/t1@1' } }, deps: { map: t1.handle, aoMap: t1.handle }, factory: () => { throw new Error('boom'); } }));
ok('dep rollback after factory throw', r.getRecordInfo('TEXTURE:w/t1@1').ref_count === 1);
// shared material x3 consumers -> one dep handle
const md = { kind: 'MeshStandardMaterial', textures: { map: 'TEXTURE:w/t1@1', aoMap: 'TEXTURE:w/t1@1' } };
const mf = (m, d) => m.material('MeshStandardMaterial', { map: d.map, aoMap: d.aoMap });
const ms = [0, 1, 2].map(() => r.acquire({ key: 'MATERIAL:w/m2@1', type: 'MATERIAL', descriptor: md, deps: { map: t1.handle, aoMap: t1.handle }, factory: mf }));
ok('3 consumers, same instance, tex ref 2 (1 ext + 1 dep)', ms.every((x) => x.resource === ms[0].resource) && r.getRecordInfo('TEXTURE:w/t1@1').ref_count === 2);
ok('consumer dispose blocked', code(() => ms[0].resource.dispose()) === 'EXTERNAL_DISPOSE_REJECTED');
r.release(t1.handle); ms.forEach((x) => r.release(x.handle)); now = 100;
const tdis = disposed(t1.resource), mdis = disposed(ms[0].resource);
let order = []; t1.resource.addEventListener('dispose', () => order.push('tex')); ms[0].resource.addEventListener('dispose', () => order.push('mat'));
r.collect(); s = r.snapshot();
ok('material disposed before texture, both once', order.join(',') === 'mat,tex' && tdis() === 1 && mdis() === 1, order.join(','));
// reentrant collect from a dispose listener
const g2 = r.acquire({ key: 'GEOMETRY:w/r@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo() });
let inner; g2.resource.addEventListener('dispose', () => { inner = code(() => r.collect()); });
r.release(g2.handle); r.collect();
ok('collect from dispose listener -> REENTRANT', inner === 'REENTRANT');
// clock backwards
const g3 = r.acquire({ key: 'GEOMETRY:w/cb@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo() }); now = 50;
const relBack = code(() => r.release(g3.handle));
ok('release at last ref with clock backwards', true, `-> ${relBack} (handle still active: ${r.snapshot().activeExternalHandleCount})`);
now = 200; r.release(g3.handle);
now = 150; ok('collect clock backwards rejected, no change', code(() => r.collect()) === 'CLOCK_BACKWARDS' && r.getRecordInfo('GEOMETRY:w/cb@1') !== null);
now = 300; r.collect();
// cache policy mismatch on hit
const c1 = r.acquire({ key: 'GEOMETRY:w/p@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo(), cachePolicy: 'CACHEABLE' });
const c2 = code(() => r.acquire({ key: 'GEOMETRY:w/p@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo(), cachePolicy: 'TRANSIENT' }));
ok('cache policy mismatch on hit', true, `-> ${c2} (record policy ${r.getRecordInfo('GEOMETRY:w/p@1').cache_policy})`);

// cache with material retaining texture
now = 1000; r = reg({ maxRecords: 1, maxBytes: 1 << 20 });
const tt = r.acquire({ key: 'TEXTURE:c/t@1', type: 'TEXTURE', descriptor: td(16, 16), factory: mkTex(td(16, 16)) });
const mm = r.acquire({ key: 'MATERIAL:c/m@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:c/t@1' } }, deps: { map: tt.handle }, factory: (m, d) => m.material('MeshBasicMaterial', { map: d.map }), cachePolicy: 'CACHEABLE' });
r.release(tt.handle); r.release(mm.handle); now = 2000; r.collect(); s = r.snapshot();
ok('cached material keeps texture; bytes = 16x16 RGBA8 mips 1364', s.cachedRecordCount === 1 && s.cacheRetainedDependencyCount === 1 && s.estimatedCacheBytes === 1364 && s.textureRecordCount === 1, JSON.stringify({ c: s.cachedRecordCount, dep: s.cacheRetainedDependencyCount, b: s.estimatedCacheBytes }));
ok('shutdown with only cache -> accepted, all zero', (() => { const rep = r.shutdown(); const z = r.snapshot(); return rep.accepted && z.textureRecordCount + z.materialRecordCount === 0 && z.estimatedTextureBytes === 0; })());
// bytes budget too small -> evicted, then texture transient disposed in same collect
now = 3000; r = reg({ maxRecords: 5, maxBytes: 1000 });
const t2 = r.acquire({ key: 'TEXTURE:c/t@1', type: 'TEXTURE', descriptor: td(16, 16), factory: mkTex(td(16, 16)) });
const m2 = r.acquire({ key: 'MATERIAL:c/m@1', type: 'MATERIAL', descriptor: { kind: 'MeshBasicMaterial', textures: { map: 'TEXTURE:c/t@1' } }, deps: { map: t2.handle }, factory: (m, d) => m.material('MeshBasicMaterial', { map: d.map }), cachePolicy: 'CACHEABLE' });
r.release(t2.handle); r.release(m2.handle); r.collect(); s = r.snapshot();
ok('over byte budget -> material and texture gone in one collect', s.materialRecordCount === 0 && s.textureRecordCount === 0, JSON.stringify({ m: s.materialRecordCount, t: s.textureRecordCount }));
// dispose failure
r = reg(); const fg = r.acquire({ key: 'GEOMETRY:f/g@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo() });
fg.resource.addEventListener('dispose', () => { throw new Error('gpu lost'); });
r.release(fg.handle); r.collect(); s = r.snapshot();
ok('dispose failure visible, bytes still counted, key blocked, shutdown rejected', s.disposalFailureCount === 1 && s.keysByState.DISPOSE_FAILED.length === 1 && s.estimatedGeometryBytes === 36 && code(() => r.acquire({ key: 'GEOMETRY:f/g@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo() })) === 'DISPOSE_FAILED_KEY' && r.shutdown().reason === 'DISPOSE_FAILED_RECORDS');
// estimates
const est = (w, h, f, mips) => api.estimateTextureBytes({ width: w, height: h, format: f, type: THREE.UnsignedByteType, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, generateMipmaps: mips }, THREE);
ok('estimate oracles', est(1024, 1024, THREE.RGBAFormat, true) === 5592404 && est(1024, 1024, THREE.RGBAFormat, false) === 4194304 && est(512, 512, THREE.RedFormat, true) === 349525 && est(512, 512, THREE.RedFormat, false) === 262144 && est(1024, 512, THREE.RGBAFormat, true) === 2796204 && est(5, 3, THREE.RGBAFormat, true) === 72);
ok('RGB / float -> UNKNOWN', est(4, 4, THREE.RGBFormat, true) === null && api.estimateTextureBytes({ width: 4, height: 4, format: THREE.RGBAFormat, type: THREE.FloatType, minFilter: 1006, generateMipmaps: false }, THREE) === null);
// shared ArrayBuffer dedup across two geometries
r = reg(); const ab = new Float32Array(30);
const ga = r.acquire({ key: 'GEOMETRY:d/a@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { const g = m.geometry(); g.setAttribute('position', m.attribute(ab.subarray(0, 9), 3)); return g; } });
const gb = r.acquire({ key: 'GEOMETRY:d/b@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: (m) => { const g = m.geometry(); g.setAttribute('position', m.attribute(ab.subarray(9, 18), 3)); return g; } });
ok('shared ArrayBuffer counted once (120)', r.snapshot().estimatedGeometryBytes === 120, String(r.snapshot().estimatedGeometryBytes));
// snapshot immutability
s = r.snapshot(); ok('snapshot frozen', Object.isFrozen(s) && Object.isFrozen(s.keysByState) && Object.isFrozen(s.keysByState.LIVE));
// foreign / forged / stale
const r2 = reg(); const fh = r2.acquire({ key: 'GEOMETRY:x/a@1', type: 'GEOMETRY', descriptor: { variant: 'a' }, factory: mkGeo() }).handle;
r.release(ga.handle);
ok('foreign/forged/stale reasons', r.release(fh).reason === 'FOREIGN' && r.release(Object.freeze(Object.create(null))).reason === 'UNKNOWN' && r.release(ga.handle).reason === 'ALREADY_RELEASED' && r.release(null).reason === 'UNKNOWN');
ok('instance count = created registries', api.getInstanceCount() > 0);
console.log(out.join('\n'));
