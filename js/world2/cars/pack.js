// Draws a car in few calls without changing how it looks (T-042, PR #565 finding): 118 -> 14 for the Rosso GT.
// The parts of a car are joined into a few meshes. Each vertex keeps the number of its own material (aPk); the values
// of those materials are read into a table (uPk) every frame, so paint, damage, brake and police lamps work as before.
export function createCarPack(THREE, canvas, island) {
    const PACK_MAX = 24, packGeometries = new Map(), PACK_DATA = ['vPkA', 'vPkB', 'vPkC', 'vPkD'];
    // The joined arrays are freed once they are on the GPU and are filled again from the car's own model if the context is lost.
    const refill = [];
    function drop() { this.array = null; }
    canvas.addEventListener('webglcontextrestored', () => refill.forEach(f => f()));
    const packTextures = m => [m.map, m.normalMap, m.roughnessMap, m.metalnessMap].map(t => t ? t.uuid : '').join();
    function packMaterial(list) {
        const tex = list.find(m => /\w/.test(packTextures(m))) || list[0], first = list[0];
        const m = list.some(q => q.isMeshPhysicalMaterial) ? new THREE.MeshPhysicalMaterial({ clearcoat: 1 }) : new THREE.MeshStandardMaterial();
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) m[k] = tex[k];
        m.emissiveMap = (list.find(q => q.emissiveMap) || first).emissiveMap;
        m.normalScale = tex.normalScale;
        for (const k of ['side', 'transparent', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits']) m[k] = first[k];
        m.name = list.map(q => q.name).join('|');
        m.packed = list;
        const table = new Float32Array(PACK_MAX * 16);
        m.packSync = () => list.forEach((q, i) => {
            const e = q.emissive, g = q.emissiveIntensity;
            table.set([q.color.r, q.color.g, q.color.b, q.opacity, q.roughness, q.metalness, q.clearcoat || 0, q.clearcoatRoughness || 0,
                e.r * g, e.g * g, e.b * g, 0, /\w/.test(packTextures(q)) ? 1 : 0, q.envMapIntensity], i * 16);
        });
        m.customProgramCacheKey = () => 'vh-pack';
        m.onBeforeCompile = sh => {
            const C = THREE.ShaderChunk, decl = PACK_DATA.map(n => 'flat varying vec4 ' + n + ';').join('\n') + '\n';
            sh.uniforms.uPk = { value: table };
            sh.vertexShader = sh.vertexShader
                .replace('#include <common>', `#include <common>\nattribute vec4 aPk;\nuniform vec4 uPk[ ${PACK_MAX * 4} ];\n${decl}`)
                .replace('#include <uv_vertex>', '#include <uv_vertex>\nint pk = int( aPk.x + 0.5 ) * 4;\n' + PACK_DATA.map((n, i) => `${n} = uPk[ pk + ${i} ];`).join('\n'));
            const swap = (name, code) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${name}>`, () => code); };
            swap('common', '#include <common>\n' + decl);
            swap('envmap_common_pars_fragment', C.envmap_common_pars_fragment.replace('uniform float envMapIntensity;', '#define envMapIntensity vPkD.y'));
            swap('map_fragment', '#include <map_fragment>\nif ( vPkD.x < 0.5 ) diffuseColor = vec4( 1.0 );\ndiffuseColor *= vPkA;');
            swap('roughnessmap_fragment', '#include <roughnessmap_fragment>\nif ( vPkD.x < 0.5 ) roughnessFactor = 1.0;\nroughnessFactor *= vPkB.x;');
            swap('metalnessmap_fragment', '#include <metalnessmap_fragment>\nif ( vPkD.x < 0.5 ) metalnessFactor = 1.0;\nmetalnessFactor *= vPkB.y;');
            swap('normal_fragment_maps', 'vec3 pkNormal = normal;\n#include <normal_fragment_maps>\nif ( vPkD.x < 0.5 ) normal = pkNormal;');
            swap('emissivemap_fragment', '#include <emissivemap_fragment>\nif ( vPkD.x < 0.5 ) totalEmissiveRadiance = vec3( 1.0 );\ntotalEmissiveRadiance *= vPkC.rgb;');
            swap('lights_physical_fragment', C.lights_physical_fragment.replace('= clearcoat;', '= vPkB.z;').replace('= clearcoatRoughness;', '= vPkB.w;'));
        };
        m.color.setHex(0xffffff); m.emissive.setHex(0xffffff); m.roughness = m.metalness = 1;
        return m;
    }
    // root 底下看得見的網格 → 依「能不能一起畫」分組；整台共用一份頂點，影子一次畫完
    // mixed：清漆與一般材質也併在一起 (只用在小零件)；keep：頂點留給同款的下一台車用
    function packCar(root, mats, mixed = false, keep = true) {
        const groups = new Map(), items = [];
        (function walk(o, at) {
            if (!o.visible && o !== root) return;
            if (o !== root) { o.updateMatrix(); at = at.clone().multiply(o.matrix); }
            const m = o.material;
            if (o.isMesh && o !== root && m.isMeshStandardMaterial && !m.vertexColors) items.push({ o, m, at });
            o.children.forEach(c => walk(c, at));
        })(root, new THREE.Matrix4());
        if (items.length < 2) return;
        for (const it of items) {
            const m = it.m, t = packTextures(m), key = [m.side, m.transparent, m.depthWrite, m.polygonOffset, it.o.receiveShadow, mixed || !!m.isMeshPhysicalMaterial].join();
            const all = [...groups.values()];
            let g = all.find(q => q.key === key && (q.t === t || !/\w/.test(q.t) || !/\w/.test(t)) && (q.mats.includes(m) || q.mats.length < PACK_MAX));
            if (!g) groups.set(it, g = { key, t, side: m.side, mats: [], items: [] });
            if (/\w/.test(t)) g.t = t;
            if (!g.mats.includes(m)) g.mats.push(m);
            g.items.push(it);
        }
        const list = [...groups.values()];
        for (const g of list) {
            g.items.sort((a, b) => b.o.castShadow - a.o.castShadow); // 會投影的在前，影子才能一段畫完
            g.cast = g.items.filter(it => it.o.castShadow).length;
        }
        const order = [...list].sort((a, b) => a.side - b.side || (b.cast === b.items.length) - (a.cast === a.items.length) || b.cast - a.cast);
        const sig = keep && order.map(g => g.items.map(it => [it.o.geometry.uuid, g.mats.indexOf(it.m), +it.o.castShadow, ...it.at.elements.map(Math.fround)].join()).join(';')).join('/');
        const geometries = packGeometries.get(sig) || packGeometry(order, keep);
        if (keep) packGeometries.set(sig, geometries);
        for (const g of list) {
            // three.js draws a two-sided transparent mesh twice; on these thin lamp covers one pass looks the same.
            if (g.mats.length === 1 && g.mats[0].transparent) g.mats[0].forceSinglePass = true;
            const source = g.items[0].o, geometry = geometries[order.indexOf(g)], id = g.mats.map(m => m.uuid).join();
            if (g.mats.length > 1 && !mats.has(id)) mats.set(id, packMaterial(g.mats));
            const mesh = new THREE.Mesh(geometry, g.mats.length > 1 ? mats.get(id) : g.mats[0]), { own, shadow } = geometry.pack;
            mesh.name = source.name;
            mesh.receiveShadow = source.receiveShadow;
            mesh.castShadow = !!shadow;
            mesh.onBeforeRender = mesh.material.packSync || source.onBeforeRender;
            if (shadow) {
                mesh.onBeforeShadow = () => geometry.setDrawRange(...shadow);
                mesh.onAfterShadow = () => geometry.setDrawRange(...own);
            }
            root.add(mesh);
        }
        items.forEach(it => it.o.removeFromParent());
    }
    function packGeometry(order, keep) {
        const all = order.flatMap(g => g.items.map(it => ({ it, id: g.mats.indexOf(it.m), g })));
        let corners = 0;
        for (const a of all) {
            const src = a.it.o.geometry;
            a.src = src; a.at = a.it.at; a.cast = a.it.o.castShadow; a.start = corners;
            corners += a.size = src.index ? src.index.count : src.attributes.position.count;
        }
        const arrays = fillArrays(all, corners);
        const attributes = {}, sizes = { position: 3, normal: 3, uv: 2, aPk: 4 };
        for (const k in sizes) attributes[k] = new THREE.BufferAttribute(arrays[k], sizes[k]);
        const index = new THREE.BufferAttribute(arrays.index, 1), size = l => l.reduce((n, a) => n + a.size, 0);
        let whole = null;
        const out = order.map(g => {
            const geometry = new THREE.BufferGeometry(), mine = all.filter(a => a.g === g), cast = all.filter(a => a.g.side === g.side && a.cast);
            Object.assign(geometry.attributes, attributes);
            geometry.setIndex(index);
            if (!whole) { geometry.computeBoundingBox(); geometry.computeBoundingSphere(); whole = geometry; }
            geometry.boundingBox = whole.boundingBox;
            geometry.boundingSphere = whole.boundingSphere;
            // 同一面向 (side) 的投影零件相連，由該面向的第一組一次畫進陰影圖
            geometry.pack = { own: [mine[0].start, size(mine)], shadow: cast.length && cast[0].g === g ? [cast[0].start, size(cast)] : null };
            geometry.setDrawRange(...geometry.pack.own);
            return geometry;
        });
        for (const a of all) a.it = a.g = null;
        if (keep) {
            // The old map scans the triangles of everything in view (its checks do), so there place and index stay readable.
            for (const a of [attributes.normal, attributes.uv, attributes.aPk, ...(island ? [attributes.position, index] : [])]) a.onUpload(drop);
            refill.push(() => { const again = fillArrays(all, corners); for (const k in attributes) attributes[k].array = again[k]; index.array = again.index; });
        }
        return out;
    }
    function fillArrays(all, corners) {
        let count = 0;
        for (const a of all) {
            const n = a.src.attributes.position.count, idx = a.idx = a.src.index ? a.src.index.array : Uint32Array.from({ length: n }, (_, i) => i);
            const map = a.map = new Int32Array(n).fill(-1);
            for (let i = 0; i < idx.length; i++) if (map[idx[i]] < 0) map[idx[i]] = count++;
        }
        const P = new Float32Array(count * 3), N = new Float32Array(count * 3), U = new Float32Array(count * 2), K = new Uint8Array(count * 4), I = new Uint32Array(corners);
        const v = new THREE.Vector3(), nm = new THREE.Matrix3();
        for (const { src, at, id, idx, map, start } of all) {
            const { position, normal, uv } = src.attributes, flip = at.determinant() < 0;
            nm.getNormalMatrix(at);
            for (let i = 0; i < map.length; i++) {
                const k = map[i];
                if (k < 0) continue;
                v.fromBufferAttribute(position, i).applyMatrix4(at).toArray(P, k * 3);
                v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize().toArray(N, k * 3);
                if (uv) { U[k * 2] = uv.getX(i); U[k * 2 + 1] = uv.getY(i); }
                K[k * 4] = id;
            }
            for (let i = 0; i < idx.length; i++) I[start + i] = map[idx[flip ? i - i % 3 + 2 - i % 3 : i]];
        }
        for (const a of all) a.idx = a.map = null;
        return { position: P, normal: N, uv: U, aPk: K, index: I };
    }
    return packCar;
}
