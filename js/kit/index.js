import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// S0b: four adjacent Ocean Drive hotels. Bake each vertex once. Only the
// index prefix of each material pool changes when crossing the near radius.
function pool(material, layer) {
    const xyz = [], normals = [], colors = [], indices = [];
    const geometry = new THREE.BufferGeometry();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.layers.set(layer);
    mesh.userData.noBatch = mesh.userData.t025 = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    function append(g, b, side, u, y, depth, scaleX, scaleY, deck = false) {
        const { position: p, normal: n, color } = g.attributes;
        const c = [1,0,-1,0][side], s = [0,1,0,-1][side], base = xyz.length / 3;
        for (let i = 0; i < p.count; i++) {
            // Stretch only the two outer edges of a surround. Frames stay rigid.
            const px = p.getX(i), py = p.getY(i);
            const x = u + (deck || Math.abs(px) > 1.79 ? px * scaleX : px);
            const z = depth + p.getZ(i) * (deck ? b.d : 1);
            xyz.push(b.x + c*x + s*z, y + (py > 3.29 ? py * scaleY : py), b.z - s*x + c*z);
            normals.push(c*n.getX(i)+s*n.getZ(i), n.getY(i), -s*n.getX(i)+c*n.getZ(i));
            colors.push(color.getX(i), color.getY(i), color.getZ(i));
        }
        for (const j of g.index.array) indices.push(base + j);
    }
    function finish() {
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
        geometry.setAttribute('normal', new THREE.Int8BufferAttribute(normals.map(v=>Math.round(127*v)), 3, true));
        geometry.setAttribute('color', new THREE.Uint8BufferAttribute(colors.map(v=>Math.round(255*v)), 3, true));
        geometry.setIndex(indices);
        const source = geometry.index.array.slice();
        geometry.index.setUsage(THREE.DynamicDrawUsage);
        xyz.length = normals.length = colors.length = indices.length = 0;
        return source;
    }
    return { mesh, append, finish, indices };
}

function assemble(b, pieces, pools) {
    const [opaque, glass, light] = pools;
    const floors = Math.floor((b.h - 4.5) / 3.3);
    for (let side = 0; side < 4; side++) {
        const width = side % 2 ? b.d : b.w, depth = (side % 2 ? b.w : b.d) / 2;
        const count = Math.round(width / 3.6), step = width / count;
        for (let j = 0; j < count; j++) {
            const u = (j + .5) * step - width / 2;
            for (let k = 0; k <= floors; k++) {
                const name = k ? 'Bay' : 'Shop', y = k ? 4.5 + (k-1)*3.3 : 0;
                const sy = k === floors ? (b.h-y)/3.3 : 1;
                opaque.append(pieces[name+'Wall'], b, side, u, y, depth, step/3.6, sy);
                opaque.append(pieces[name+'Frame'], b, side, u, y, depth, 1, 1);
                glass.append(pieces[name+'Glass'], b, side, u, y, depth, 1, 1);
            }
            light.append(pieces.ShopLight, b, side, u, 0, depth, step/3.6, 1);
        }
        opaque.append(pieces.Cap, b, side, 0, b.h, depth, width, 1, true);
    }
    opaque.append(pieces.Deck, b, 0, 0, b.h, 0, b.w, 1, true);
}

export async function attach({ parcels, group, lite, ranges, kit, DETAIL_LAYER }) {
    const decoder = new DRACOLoader().setDecoderPath('./libs/draco/').setWorkerLimit(1);
    const pieces = {};
    try {
        const { scene } = await new GLTFLoader().setDRACOLoader(decoder).loadAsync('./assets/kit/kit-near.glb');
        scene.traverse(m => {
            if (!m.isMesh) return;
            pieces[m.name] = m.geometry;
            kit.counts[m.name] = [m.geometry.attributes.position.count, m.geometry.index.count / 3];
            m.material.dispose();
        });
    } finally { decoder.dispose(); }
    const light = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff7733 });
    const pools = [
        pool(new THREE.MeshStandardMaterial({ vertexColors: true }), 0),
        pool(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .35 }), DETAIL_LAYER),
        pool(light, DETAIL_LAYER)
    ];
    const rows = parcels.filter(b => b.t === 'A2' && Math.abs(b.z) <= 180).map(b => {
        const r = ranges.get(b), saved = r.position.array.slice(r.start, r.start + r.length);
        const offsets = pools.map(p => p.indices.length);
        assemble(b, pieces, pools);
        return { b, r, saved, offsets, ends: pools.map(p => p.indices.length) };
    });
    for (const p of pools) p.source = p.finish();
    for (const p of pools) group.add(p.mesh);
    function toggle({ b, r, saved }, on) {
        if (on) r.position.array.fill(0, r.start, r.start + r.length);
        else r.position.array.set(saved, r.start);
        r.position.needsUpdate = true;
        b.kitNear = on;
    }
    function update(c) {
        let changed = false, active = 0;
        for (const row of rows) {
            const b = row.b;
            const on = Math.hypot(c.x-b.x, c.z-b.z, Math.max(0,c.y-b.h)) <= (lite ? 80 : 110);
            if (on) active++;
            if (on !== b.kitNear) { toggle(row, on); changed = true; }
        }
        if (!changed) return;
        kit.active = active;
        for (let i = 0; i < pools.length; i++) {
            const { mesh, source } = pools[i], g = mesh.geometry;
            let n = 0;
            for (const row of rows) if (row.b.kitNear) {
                g.index.array.set(source.subarray(row.offsets[i], row.ends[i]), n);
                n += row.ends[i] - row.offsets[i];
            }
            mesh.visible = n > 0;
            g.setDrawRange(0, n);
            g.index.needsUpdate = true;
        }
    }
    function dispose() {
        for (const row of rows) toggle(row, false);
        for (const { mesh } of pools) {
            group.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
    }
    return { update, dispose, light };
}
