// T-032 L3a: downtown as a streamed instance. Loaded by ../index.js only with ?cbd=1. The plan
// (city.js) is made once. Within CITY.load of the grid the far level (far.js: the whole ground, a
// silhouette of every building, trees of a few cards) is built in slices of at most CBD.sliceMs,
// compiled off the frame and shown one mesh per frame. Then, by distance from the camera:
//   LOAD m   a block's full mesh replaces its silhouettes, both in the same frame (shader bit mask);
//   FULL m   entrances, signs and roof plant are drawn as well as walls and roofs;
//   PROPS    street furniture, road marks and light pools: shared instanced meshes refilled as the
//            camera moves; far trees collapse in the shader inside the circle of the near ones;
//   CBD.near facade bands of a few storeys switch to instanced kit bays in front of the painted
//            wall, which is always drawn, so nothing disappears when a band switches.
import { CBD } from './plan.js';
import { CITY, planCity, mapLayer } from './city.js';
import { paintLayers, layerTexture } from './paint.js';
import { createMaterials, lightMaterials } from './material.js';
import { Geo, loadKit, ARCH, archetype, bands as planBands, shell, detail, extra, prop, crown } from './geometry.js';
import { groundSteps, skylineSteps, farTree } from './far.js';

function dropArray() { this.array = null; }
const F = 13;   // floats per packed instance: x y z, cos sin, sx sy sz, r g b, cell u, cell v + 1000 * layer
// Distances in metres from the camera to a block's box. Each has 25 m of hysteresis.
export const RADII = { LOAD: 215, FULL: 170, BANDS: 125, HYST: 25, STEP: 5 };
// Most instances of each kit part that any camera position switches on (cbd_check.mjs recomputes it).
export const CAP = { bay0: 860, bay1: 1200, bay2: 760, bay3: 580, bay4: 580, bay5: 1500, shop0: 135, shop1: 130, shop2: 150, shop3: 105, balcony0: 450, balcony1: 340, balcony2: 410, bar: 3700 };
// Street furniture: [kind of city.props, radius, most instances].
const PROPS = { trunk: ['tree', 100, 300], leaves: ['tree', 100, 300], lamp: ['lamp', 110, 200], bench: ['bench', 60, 60], bin: ['bin', 60, 24], bollard: ['bollard', 60, 90], rail: ['rail', 80, 60], mark: ['mark', 150, 2600], pool: ['pool', 130, 420] };

export function installCbd({ THREE: T, CANNON: C, scene, physicsWorld, heightAt, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null }) {
    const planned = performance.now(), city = planCity(heightAt), planMs = performance.now() - planned, base = city.base, device = profile.split('_')[0], N = CITY.n * CITY.n;
    const low = profile === 'PHONE_LOW', size = low ? 128 : 256;
    const stats = { builds: 0, disposals: 0, buildMs: 0, maxSliceMs: 0, maxStepMs: 0, maxStep: '', showMs: 0, live: 0, peak: 0, dropped: 0, ready: false, planMs,
        near: 0, nearInstances: 0, nearTriangles: 0, triangles: 0, lodMs: 0, maxLodMs: 0, texture: size * 4,
        blocks: 0, pending: 0, blockBuilds: 0, blockDrops: 0, maxBlockMs: 0, overflow: 0, bodiesMade: 0 };
    let state = 'idle', job = null, gen = 0, parts = null, kit = null, renderer = null, view = null, compiling = false, hemi = null, step = '';
    let kept = null;   // the materials outlive a disposal: their programs are small, and recompiling them is the only hitch of a return

    function colliders() {}
    function dropColliders() {}
    const spots = [], live = [], bodies = [];

    // ---- instanced meshes of fixed capacity, refilled in place.
    const EVERY = new T.Sphere(new T.Vector3(CITY.core[0], base, CITY.core[1]), 3000);
    function pool(geo, mat, name, cap, options = {}) {
        geo.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage));
        const mesh = new T.InstancedMesh(geo, mat, cap);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage);
        mesh.boundingSphere = EVERY;
        mesh.count = 0;
        mesh.triangles = geo.index.count / 3;
        mesh.pooled = true;
        dress(mesh, name, options);
        for (const n of ['position', 'normal', 'color', 'uv', 'aMat']) geo.attributes[n].onUpload(dropArray);
        geo.index.onUpload(dropArray);
        return mesh;
    }
    function dress(mesh, name, { cast = false, receive = false, order = 0 } = {}) {
        mesh.name = 'W2 cbd ' + name;
        mesh.matrixAutoUpdate = false;
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        mesh.renderOrder = order;
        return mesh;
    }
    // One instance: the same program as the pools, so it is compiled once. mode: iCell.w of material.js.
    function single(geo, mat, name, sphere, mode, options) {
        geo.setAttribute('iCell', new T.InstancedBufferAttribute(Float32Array.of(0, 0, 0, mode), 4));
        const mesh = new T.InstancedMesh(geo, mat, 1);
        mesh.setMatrixAt(0, new T.Matrix4());
        mesh.setColorAt(0, new T.Color(1, 1, 1));
        mesh.boundingSphere = sphere;
        for (const a of [...Object.values(geo.attributes), geo.index, mesh.instanceMatrix, mesh.instanceColor]) a.onUpload(dropArray);
        return dress(mesh, name, options);
    }
    function flush(mesh, n) {
        mesh.count = n;
        for (const [at, w] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3], [mesh.geometry.attributes.iCell, 4]]) {
            at.clearUpdateRanges();
            if (n) { at.addUpdateRange(0, n * w); at.needsUpdate = true; }
        }
        mesh.visible = !!mesh.shown && n > 0;
    }
    const drop = o => { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); };

    // ---- blocks: one mesh per cell with buildings or small structures.
    const blocks = city.cells.filter(c => c.buildings.length || c.extras.length).map(c => {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, h = 0;
        for (const b of c.buildings) { x0 = Math.min(x0, b.r[0]); x1 = Math.max(x1, b.r[1]); z0 = Math.min(z0, b.r[2]); z1 = Math.max(z1, b.r[3]); h = Math.max(h, b.h + (b.lift || 0)); }
        for (const e of c.extras) { const r = e.hz || 7; x0 = Math.min(x0, e.x - r); x1 = Math.max(x1, e.x + r); z0 = Math.min(z0, e.z - r); z1 = Math.max(z1, e.z + r); h = Math.max(h, e.kind === 'monument' ? 41 : 6); }
        // Camera collision: every tier a convex prism, planes [normal x, normal z, offset] and heights.
        const prisms = c.buildings.flatMap(b => b.tiers.map(t => ({ y0: base + (b.lift || 0) + t.y0 - 1, y1: base + (b.lift || 0) + t.y1 + 1.3, planes: Float64Array.from(t.runs.flatMap(r => [r.n[0], r.n[1], r.n[0] * r.a[0] + r.n[1] * r.a[1]])) })));
        return { c, x0, x1, z0, z1, h, d: Infinity, mesh: null, near: null, shellCount: 0, count: 0, prisms, sphere: new T.Sphere(new T.Vector3((x0 + x1) / 2, base + h / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, h) / 2 + 24) };
    });
    // The shadow pass draws the walls without entrances, signs and roof plant.
    function onBeforeShadow() { this.geometry.setDrawRange(0, this.block.shellCount); }
    function onAfterShadow() { this.geometry.setDrawRange(0, this.block.full ? Infinity : this.block.shellCount); }
    let scratch = null;
    function* blockSteps(b) {
        const g = scratch || (scratch = new Geo(24000));
        g.count = g.n = 0;
        step = 'walls ' + b.c.id;
        for (const _ of shell(g, b.c.buildings, base, !low)) yield;
        b.shellCount = g.n;
        step = 'detail ' + b.c.id;
        for (const _ of detail(g, b.c.buildings, base, parts)) yield;
        for (const e of b.c.extras) extra(g, e, base);
        yield;
        step = 'block mesh ' + b.c.id;
        b.mesh = single(g.build(T, b.sphere), kit.mats.solid, 'block ' + b.c.id, b.sphere, 0, { cast: true, order: -3 });
        b.count = b.mesh.geometry.index.count;
        b.mesh.block = b;
        b.mesh.onBeforeShadow = onBeforeShadow;
        b.mesh.onAfterShadow = onAfterShadow;
        b.full = null;
    }
    function hide(b, on) { const u = kept.shared.uHidden.value, bit = 1 << (b.c.id & 31); if (on) u[b.c.id >> 5] |= bit; else u[b.c.id >> 5] &= ~bit; }
    function showBlock(b) {
        setFull(b);
        b.mesh.updateMatrixWorld(true);
        kit.group.add(b.mesh);
        b.mesh.shown = true;
        hide(b, true);
        stats.blocks++; stats.blockBuilds++; stats.triangles += b.count / 3;
    }
    function dropBlock(b) {
        if (b.near) { b.near = null; kit.near.dirty.fill(1); }
        if (!b.mesh) return;
        kit.group.remove(b.mesh);
        drop(b.mesh);
        b.mesh = null;
        hide(b, false);
        stats.blocks--; stats.blockDrops++; stats.triangles -= b.count / 3;
    }
    function setFull(b) {
        const want = b.d < RADII.FULL + (b.full ? RADII.HYST : 0);
        if (want === b.full) return;
        b.full = want;
        b.mesh.geometry.setDrawRange(0, want ? Infinity : b.shellCount);
    }

    // ---- near level: which bands are on, and the packed instances of those bands.
    function* bandSteps(b) {
        step = 'bands ' + b.c.id;
        const near = { bands: [], data: null }, packed = ARCH.map(() => []);
        for (const q of b.c.buildings) {
            for (const l of planBands([q], base)) {
                const ranges = [];
                // Items of a band are contiguous per archetype: ranges [archetype, start, end].
                for (const id of new Set(l.items.map(it => it[0]))) {
                    const a = ARCH.indexOf(id), data = packed[a], start = data.length / F;
                    for (const it of l.items) if (it[0] === id) { const c = it[8]; data.push(it[1], it[2], it[3], Math.cos(it[4]), Math.sin(it[4]), it[5], it[6], it[7], c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1, it[9], it[10] + 1000 * it[11]); }
                    ranges.push(a, start, data.length / F);
                }
                near.bands.push({ x: l.x, y: l.y, z: l.z, ux: l.u[0], uz: l.u[1], nx: l.n[0], nz: l.n[1], hw: l.hw, hy: l.hy, r: Math.hypot(l.hw, l.hy), ranges, on: false });
            }
            yield;
        }
        near.data = packed.map(a => Float32Array.from(a));
        b.near = near;
        kit.near.x = NaN;
    }
    function writeNear(near, a) {
        const mesh = near.meshes[a], m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, cell = mesh.geometry.attributes.iCell.array, cap = CAP[ARCH[a]];
        let n = 0, over = 0;
        for (const block of blocks) {
            if (!block.near) continue;
            const d = block.near.data[a];
            for (const b of block.near.bands) {
                if (!b.on) continue;
                const r = b.ranges;
                for (let q = 0; q < r.length; q += 3) {
                    if (r[q] !== a) continue;
                    for (let i = r[q + 1]; i < r[q + 2]; i++, n++) {
                        if (n >= cap) { over++; n--; continue; }
                        const o = i * F, p = n * 16, co = d[o + 3], si = d[o + 4], sx = d[o + 5], sz = d[o + 7];
                        m[p] = co * sx; m[p + 1] = 0; m[p + 2] = -si * sx; m[p + 3] = 0;
                        m[p + 4] = 0; m[p + 5] = d[o + 6]; m[p + 6] = 0; m[p + 7] = 0;
                        m[p + 8] = si * sz; m[p + 9] = 0; m[p + 10] = co * sz; m[p + 11] = 0;
                        m[p + 12] = d[o]; m[p + 13] = d[o + 1]; m[p + 14] = d[o + 2]; m[p + 15] = 1;
                        c[n * 3] = d[o + 8]; c[n * 3 + 1] = d[o + 9]; c[n * 3 + 2] = d[o + 10];
                        const layer = Math.floor(d[o + 12] / 1000);
                        cell[n * 4] = d[o + 11]; cell[n * 4 + 1] = d[o + 12] - layer * 1000; cell[n * 4 + 2] = layer;
                    }
                }
            }
        }
        stats.overflow = Math.max(stats.overflow, over);
        flush(mesh, n);
    }
    // Bands within CBD.near of the camera that face it and are not outside the view (12 m of margin).
    // Checked every 1.5 m of camera travel and 6 degrees of turn, before the frame is drawn.
    const frustum = new T.Frustum(), clipSpace = new T.Matrix4(), planes = frustum.planes;
    function lod(near, camera, force) {
        const p = camera.position, w = camera.matrixWorld.elements, e = camera.projectionMatrix.elements;
        if (!force && (p.x - near.x) ** 2 + (p.y - near.y) ** 2 + (p.z - near.z) ** 2 < 2.25 && w[8] * near.fx + w[9] * near.fy + w[10] * near.fz > 0.9945 && e[0] === near.zoom) return;
        const t = performance.now();
        near.x = p.x; near.y = p.y; near.z = p.z; near.fx = w[8]; near.fy = w[9]; near.fz = w[10]; near.zoom = e[0];
        frustum.setFromProjectionMatrix(clipSpace.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
        let on = 0;
        for (const block of blocks) if (block.near) for (let i = 0; i < block.near.bands.length; i++) {
            const b = block.near.bands[i], dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z;
            const face = dx * b.nx + dz * b.nz, along = Math.max(0, Math.abs(dx * b.ux + dz * b.uz) - b.hw), up = Math.max(0, Math.abs(dy) - b.hy);
            const d = Math.sqrt(face * face + along * along + up * up);
            let want = face > (b.on ? -2 : -0.5) && d < CBD.near + (b.on ? CBD.hysteresis : 0);
            for (let k = 0; k < 4 && want; k++) { const n = planes[k].normal; want = n.x * b.x + n.y * b.y + n.z * b.z + planes[k].constant > -b.r - 12; }
            if (want !== b.on) { b.on = want; for (let q = 0; q < b.ranges.length; q += 3) near.dirty[b.ranges[q]] = 1; }
            if (want) on++;
        }
        stats.near = on;
        let instances = 0, triangles = 0;
        for (let a = 0; a < ARCH.length; a++) {
            const mesh = near.meshes[a];
            if (near.dirty[a]) { near.dirty[a] = 0; writeNear(near, a); }
            instances += mesh.count; triangles += mesh.count * mesh.triangles;
        }
        stats.nearInstances = instances; stats.nearTriangles = triangles;
        stats.lodMs = performance.now() - t;
        stats.maxLodMs = Math.max(stats.maxLodMs, stats.lodMs);
    }

    // ---- street furniture round the camera.
    const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
    function fillProps(x, z) {
        const P = kit.props;
        P.x = x; P.z = z;
        for (const id in P.meshes) {
            const mesh = P.meshes[id], [kind, radius, cap] = PROPS[id], { data, start, width } = city.props[kind], m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, cell = mesh.geometry.attributes.iCell.array, r2 = radius * radius, tree = kind === 'tree', quad = width === 8;
            let n = 0;
            for (let q = 0; q <= N; q++) {
                if (q < N) { const b = city.cells[q].box; if (Math.max(b[0] - x, 0, x - b[1]) > radius || Math.max(b[2] - z, 0, z - b[3]) > radius) continue; }
                for (let i = start[q] * width; i < start[q + 1] * width; i += width) {
                    const px = data[i], pz = data[i + 2];
                    if ((px - x) ** 2 + (pz - z) ** 2 >= r2) continue;
                    if (n === cap) { stats.overflow = Math.max(stats.overflow, 1); break; }
                    const p = n * 16, a = tree ? hash(px, pz, 0) * 6.283 : data[i + 3], s = tree ? 0.86 + 0.34 * hash(px, pz, 1) : 1, sx = quad ? data[i + 4] : s, sz = quad ? data[i + 5] : s, co = Math.cos(a), si = Math.sin(a);
                    m[p] = co * sx; m[p + 1] = 0; m[p + 2] = -si * sx; m[p + 3] = 0; m[p + 4] = 0; m[p + 5] = s; m[p + 6] = 0; m[p + 7] = 0;
                    m[p + 8] = si * sz; m[p + 9] = 0; m[p + 10] = co * sz; m[p + 11] = 0; m[p + 12] = px; m[p + 13] = base + data[i + 1]; m[p + 14] = pz; m[p + 15] = 1;
                    if (quad) { const hex = data[i + 6], v = k => { const e = (hex >> k & 255) / 255; return kind === 'pool' ? e : e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4; }; c[n * 3] = v(16); c[n * 3 + 1] = v(8); c[n * 3 + 2] = v(0); cell[n * 4 + 2] = data[i + 7]; }
                    else { const w = tree ? 0.82 + 0.3 * hash(px, pz, 2) : 1; c[n * 3] = tree ? w * 0.95 : 1; c[n * 3 + 1] = w; c[n * 3 + 2] = tree ? w * 0.9 : 1; }
                    n++;
                }
            }
            flush(mesh, n);
        }
        kept.shared.uTrees.value.set(x, z, PROPS.trunk[1] ** 2);
    }

    // ---- build of the far level and the shared meshes
    function* buildSteps() {
        step = 'paint';
        const paint = paintLayers(size);
        let r;
        while (!(r = paint.next()).done) yield;
        const texture = layerTexture(T, r.value, size, device === 'DESKTOP' ? 8 : low ? 1 : 4);
        kit = { group: new T.Group(), texture, mats: kept || (kept = createMaterials(T, texture, base)), near: null, props: { meshes: {}, x: NaN, z: NaN }, queue: [], x: NaN, y: 0, z: NaN };
        const { group, mats } = kit, add = m => { group.add(m); return m; };
        mats.shared.uLayers.value = texture;
        mats.shared.uHidden.value.fill(0);
        mats.shared.uTrees.value.set(0, 0, 0);
        group.name = 'W2 cbd';
        group.matrixAutoUpdate = false;
        if (renderer?.initTexture) { yield; step = 'texture'; renderer.initTexture(texture); }
        yield;
        stats.triangles = 0;
        step = 'ground';
        let it = groundSteps(city);
        while (!(r = it.next()).done) yield;
        yield; step = 'ground mesh';
        const land = add(dress(new T.Mesh(r.value.build(T, EVERY), mats.ground), 'ground', { receive: true, order: -1 }));
        for (const a of [...Object.values(land.geometry.attributes), land.geometry.index]) a.onUpload(dropArray);
        yield; step = 'skyline';
        it = skylineSteps(city);
        while (!(r = it.next()).done) yield;
        yield; step = 'skyline mesh';
        const sky = add(single(r.value.build(T, EVERY), mats.solid, 'skyline', EVERY, 1, { order: -2 }));
        yield; step = 'far trees';
        const trees = city.props.tree, woods = add(single(farTree(!low).build(T, EVERY), mats.leaf, 'far trees', EVERY, 2, { order: -2 })), n = trees.count;
        woods.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(n * 16), 16); woods.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); woods.count = n;
        woods.geometry.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
        for (let i = 0; i < n; i++) {
            const x = trees.data[i * 5], z = trees.data[i * 5 + 2], a = hash(x, z, 0) * 6.283, s = 0.86 + 0.34 * hash(x, z, 1), w = 0.82 + 0.3 * hash(x, z, 2), m = woods.instanceMatrix.array, p = i * 16;
            m[p] = m[p + 10] = Math.cos(a) * s; m[p + 2] = -Math.sin(a) * s; m[p + 8] = Math.sin(a) * s; m[p + 5] = s; m[p + 12] = x; m[p + 13] = base + trees.data[i * 5 + 1]; m[p + 14] = z; m[p + 15] = 1;
            woods.instanceColor.array.set([w * 0.95, w, w * 0.9], i * 3); woods.geometry.attributes.iCell.array[i * 4 + 3] = 2;
            if (i % 400 === 399) yield;
        }
        for (const a of [woods.instanceMatrix, woods.instanceColor, woods.geometry.attributes.iCell]) a.onUpload(dropArray);
        stats.triangles = land.geometry.index.count / 3 + sky.geometry.index.count / 3 + woods.geometry.index.count / 3 * n;
        yield; step = 'props';
        const quad = (m, uv) => { const g = new Geo(8); g.quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], m, uv); return g.build(T); };
        for (const id in PROPS) {
            const geo = id === 'leaves' ? crown(!low).build(T) : id === 'mark' ? quad({ l: 255, k: 0, t: 1, p: 30, c: [1, 1, 1] }) : id === 'pool' ? quad({ l: 0, k: 0, c: [1, 1, 1] }, [[-1, -1], [1, -1], [1, 1], [-1, 1]]) : prop(id, !low).build(T);
            const mesh = kit.props.meshes[id] = add(pool(geo, id === 'leaves' ? mats.leaf : id === 'mark' ? mats.ground : id === 'pool' ? mats.pool : mats.solid, id, PROPS[id][2], { cast: id === 'trunk' || id === 'lamp' || id === 'leaves' && !low, receive: id === 'mark', order: id === 'pool' ? 3 : id === 'mark' ? 0 : -3 }));
            if (id === 'leaves') mesh.customDepthMaterial = mats.leafDepth;
            yield;
        }
        if (!low) {
            kit.near = { meshes: [], dirty: new Uint8Array(ARCH.length), x: NaN, y: 0, z: 0, fx: 0, fy: 0, fz: 0, zoom: 0 };
            for (const id of ARCH) { step = 'near ' + id; kit.near.meshes.push(add(pool(archetype(parts, id).build(T), mats.solid, 'near ' + id, CAP[id], { order: -4 }))); yield; }
        }
        step = 'reveal';
        // One new thing per frame: a mesh, then on a later frame its shadow.
        for (const o of group.children) { o.visible = false; kit.queue.push([o, false]); if (o.castShadow) { o.castShadow = false; kit.queue.push([o, true]); } }
        yield;
    }
    function dispose() {
        gen++;
        job = null;
        if (kit) {
            for (const b of blocks) { dropBlock(b); b.near = null; b.d = Infinity; }
            scene.remove(kit.group);
            for (const o of kit.group.children) drop(o);
            kept.shared.uLayers.value = null;
            kit.texture.dispose();
            kit = null;
        }
        parts = null;
        scratch = null;
        dropColliders();
        compiling = false;
        if (state !== 'idle') stats.disposals++;
        state = 'idle';
        stats.ready = false;
        stats.near = stats.nearInstances = stats.nearTriangles = stats.blocks = stats.pending = 0;
    }
    // Every program, compiled off the frame (renderer.compile links in the background).
    function show() {
        const t = performance.now();
        compiling = true;
        if (renderer?.compile) { for (const o of kit.group.children) o.visible = true; renderer.compile(kit.group, view, scene); for (const o of kit.group.children) o.visible = false; }
        stats.showMs = Math.max(stats.showMs, performance.now() - t);
    }
    function programsReady() {
        if (!renderer?.properties) return true;
        for (const m of [kit.mats.solid, kit.mats.leaf, kit.mats.ground, kit.mats.pool]) {
            const programs = renderer.properties.get(m).programs;
            if (programs) for (const p of programs.values()) if (!p.isReady()) return false;
        }
        return true;
    }
    function reveal(all) {
        if (!kit.group.parent) scene.add(kit.group);
        do {
            const next = kit.queue.shift();
            if (!next) break;
            const [o, cast] = next;
            if (cast) o.castShadow = true;
            else { o.shown = true; o.visible = !o.pooled || o.count > 0; }
        } while (all);
        if (!kit.queue.length) { compiling = false; stats.ready = true; }
    }
    function run(ms) {
        const start = performance.now();
        let done = false;
        for (;;) {
            const a = performance.now(), r = job.next(), d = performance.now() - a;
            if (d > stats.maxStepMs) { stats.maxStepMs = d; stats.maxStep = step; }
            if (r.done) { job = null; done = true; break; }
            // The next step may take twice as long as this one did: stop early rather than overrun.
            // Canvas work and uploads vary too much to predict: one step per slice.
            if (ms < Infinity && (step === 'paint' || step.includes('mesh') || performance.now() - start + Math.max(2 * d, ms / 2) > ms)) break;
        }
        const t = performance.now() - start;
        stats.buildMs += t;
        if (ms < Infinity) stats.maxSliceMs = Math.max(stats.maxSliceMs, t);
        return done;
    }
    // The kit file is fetched and decoded (in a worker) before the first slice; without it (offline,
    // PHONE_LOW) the city is built from its own shells alone.
    function begin() {
        const mine = ++gen;
        state = 'loading';
        return (low ? Promise.resolve(null) : loadKit().catch(() => null)).then(p => {
            if (gen !== mine || state !== 'loading') return;
            parts = p || null;
            job = buildSteps();
            state = 'building';
        });
    }

    // ---- streaming of the blocks: distances every 2 m of camera travel, then one job at a time,
    // nearest block first (its bands when it comes within RADII.BANDS).
    // PHONE_LOW has no near level and a smaller triangle budget: its blocks load 20 m later.
    let current = null;
    const load = low ? RADII.LOAD - 20 : RADII.LOAD, gap = (b, x, y, z) => { const dx = Math.max(b.x0 - x, 0, x - b.x1), dy = Math.max(0, y - base - b.h), dz = Math.max(b.z0 - z, 0, z - b.z1); return Math.sqrt(dx * dx + dy * dy + dz * dz); };
    function measure(x, y, z) {
        kit.x = x; kit.y = y; kit.z = z;
        for (const b of blocks) {
            b.d = gap(b, x, y, z);
            if (b.mesh && b.d > load + RADII.HYST) { if (current?.b === b) { job = null; current = null; } dropBlock(b); }
            else if (b.mesh && b !== current?.b) setFull(b);
            if (b.near && b.d > RADII.BANDS + RADII.HYST) { b.near = null; kit.near.dirty.fill(1); }
        }
    }
    function nextJob(reach) {
        let best = null, bd = reach, bands = false, pending = 0;
        for (const b of blocks) {
            const want = !b.mesh ? load : kit.near && !b.near && b.c.buildings.length ? RADII.BANDS : 0;
            if (b.d >= want) continue;
            if (!b.mesh) pending++;
            // Bands of a block 60 m away and its neighbour's walls 120 m away are equally urgent.
            const key = b.mesh ? b.d + 60 : b.d;
            if (b.d < reach && key < bd + (b.mesh ? 60 : 0)) { bd = key; best = b; bands = !!b.mesh; }
        }
        stats.pending = pending;
        if (!best) return false;
        current = { b: best, bands, ms: 0 };
        job = bands ? bandSteps(best) : blockSteps(best);
        return true;
    }
    function stream(x, y, z, force) {
        if (force || (x - kit.x) ** 2 + (y - kit.y) ** 2 + (z - kit.z) ** 2 > 4 || kit.x !== kit.x) measure(x, y, z);
        do {
            if (!job && !nextJob(force ? 60 : load)) return;
            const t = performance.now(), done = run(force ? Infinity : CBD.sliceMs);
            if (!done) return;
            stats.maxBlockMs = Math.max(stats.maxBlockMs, performance.now() - t);
            const c = current;
            current = null;
            if (!c.bands) showBlock(c.b);
        } while (force);
    }

    const distance = (x, z) => Math.hypot(Math.max(CITY.x0 - x, 0, x - CITY.x0 - CITY.n * CITY.pitch), Math.max(CITY.z0 - z, 0, z - CITY.z0 - CITY.n * CITY.pitch));
    function update(x, z, u = x, v = z, force = false) {
        const d = Math.min(distance(x, z), distance(u, v));
        if (d > CITY.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= CITY.load) begin(); return; }
        if (state === 'building') { if (run(force ? Infinity : CBD.sliceMs)) { state = 'ready'; stats.builds++; } }
        if (state === 'ready') {
            const eye = view && !force ? view.position : null, ex = eye ? eye.x : x, ey = eye ? eye.y : base + 2, ez = eye ? eye.z : z;
            if (!stats.ready) { if (!compiling && !force) show(); else if (force || programsReady()) reveal(force); }
            else stream(ex, ey, ez, force);
            if (force) stream(ex, ey, ez, true);
            if (stats.ready) { const P = kit.props; if (force || !((ex - P.x) ** 2 + (ez - P.z) ** 2 < RADII.STEP ** 2)) fillProps(ex, ez); }
        }
        colliders(x, z, u, v, force);
        if (kit) {
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            const pools = kit.props.meshes.pool;   // light pools add nothing by day
            if (pools) pools.visible = !!pools.shown && pools.count > 0 && kit.mats.shared.uNight.value > 0;
        }
    }

    function clampCamera() { return false; }
    return {
        update, dispose, stats, plan: city, base, CBD, CITY, map: mapLayer(city), clampCamera, blocks, RADII,
        // Resolves when the far level can be built (../index.js then primes the spawn point).
        load: () => state === 'idle' ? begin() : Promise.resolve(),
        prime: (x, z) => update(x, z, x, z, true),
        floorAt: (x, z) => { const f = city.floorAt(x, z); return f === null ? null : base + f; },
        attach(r, camera) { renderer = r; view = camera; if (kit?.near && stats.ready) lod(kit.near, camera, false); },
        // Nothing left to build round the camera.
        get settled() { return stats.ready && !job && !stats.pending; },
        get state() { return state; }, get group() { return kit && kit.group; }, get near() { return kit && kit.near; }, get compiling() { return compiling; },
        spots, liveSet: live, liveBodies: () => bodies.filter((b, i) => live[i])
    };
}
