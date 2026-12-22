// T-032 L3a-1: the CBD demo block as a streamed instance (the pipeline of ../town.js): built in
// slices of at most CBD.sliceMs, compiled off the frame, shown one mesh per frame, disposed out of
// range. Loaded by ../index.js only with ?cbd=1. Near the camera (CBD.near) facade bands of a few
// storeys switch to instanced kit bays; the painted shell behind them is always drawn, so nothing
// disappears when a band switches.
import { CBD, planBlock, colliders as planColliders, mapLayer, floorAt } from './plan.js';
import { paintLayers, layerTexture } from './paint.js';
import { createMaterials, lightMaterials } from './material.js';
import { loadKit, ARCH, archetype, bands as planBands, staticMeshes, PROPS, prop, crown } from './geometry.js';

function dropArray() { this.array = null; }
const F = 13;   // floats per packed instance: x y z, cos sin, sx sy sz, r g b, cell u, cell v + 1000 * layer

export function installCbd({ THREE: T, CANNON: C, scene, physicsWorld, heightAt, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null }) {
    const [HX, HZ] = CBD.hub, base = heightAt(HX, HZ), plan = planBlock(), device = profile.split('_')[0];
    const low = profile === 'PHONE_LOW', size = low ? 128 : 256;
    const stats = { builds: 0, disposals: 0, buildMs: 0, maxSliceMs: 0, maxStepMs: 0, maxStep: '', showMs: 0, live: 0, peak: 0, dropped: 0, ready: false,
        near: 0, nearInstances: 0, nearTriangles: 0, triangles: 0, lodMs: 0, maxLodMs: 0, texture: size * 4 };
    let state = 'idle', job = null, gen = 0, parts = null, kit = null, renderer = null, view = null, compiling = false, hemi = null, step = '';
    let kept = null;   // the materials outlive a disposal: their programs are small, and recompiling them is the only hitch of a return

    // ---- colliders: compound static bodies within CBD.reach of the player or the driven car.
    const spots = planColliders(plan), bodies = new Array(spots.length).fill(null), live = new Array(spots.length).fill(false);
    let lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN;
    function bodyFor(i) {
        if (bodies[i]) return bodies[i];
        const s = spots[i], body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }), up = new C.Vec3(0, 1, 0);
        for (const [x, y, z, hx, hy, hz, ry] of s.boxes) body.addShape(new C.Box(new C.Vec3(hx, hy, hz)), new C.Vec3(x - s.x, y, z - s.z), new C.Quaternion().setFromAxisAngle(up, ry));
        body.position.set(s.x, base, s.z);
        body.previousPosition.copy(body.position);
        body.interpolatedPosition.copy(body.position);
        body.aabbNeedsUpdate = true;
        body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 };
        body.cbdIndex = i;
        return bodies[i] = body;
    }
    function colliders(x, z, u, v, force) {
        if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 && (u - lastU) ** 2 + (v - lastV) ** 2 < 4) return;
        lastX = x; lastZ = z; lastU = u; lastV = v;
        for (let i = 0; i < spots.length; i++) {
            const s = spots[i], d = Math.min(Math.hypot(s.x - x, s.z - z), Math.hypot(s.x - u, s.z - v)) - s.r;
            if (live[i] ? d > CBD.reach + CBD.hysteresis : d <= CBD.reach) {
                if (live[i]) { physicsWorld.removeBody(bodies[i]); live[i] = false; stats.live--; if (bodyCap) bodyCap.live--; }
                else if (stats.live >= CBD.maxBodies || bodyCap && bodyCap.live >= bodyCap.max) stats.dropped++;
                else { physicsWorld.addBody(bodyFor(i)); live[i] = true; stats.live++; if (bodyCap) bodyCap.live++; }
            }
        }
        stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropColliders() {
        for (let i = 0; i < spots.length; i++) { if (live[i]) { physicsWorld.removeBody(bodies[i]); if (bodyCap) bodyCap.live--; } live[i] = false; bodies[i] = null; }
        stats.live = 0;
        lastX = lastZ = lastU = lastV = NaN;
    }

    // ---- near level: which bands are on, and the packed instances of those bands.
    function* nearLevel(mats, group) {
        const list = planBands(plan, base), count = new Array(ARCH.length).fill(0);
        yield;
        for (const b of list) for (const it of b.items) count[ARCH.indexOf(it[0])]++;
        const near = { meshes: [], bands: [], data: count.map(n => new Float32Array(n * F)), dirty: new Uint8Array(ARCH.length), x: NaN, y: NaN, z: NaN };
        const fillAt = new Array(ARCH.length).fill(0);
        let k = 0;
        for (const b of list) {
            // Items of a band are contiguous per archetype: ranges [archetype, start, end].
            const ranges = [], used = [...new Set(b.items.map(it => ARCH.indexOf(it[0])))];
            for (const a of used) {
                const start = fillAt[a], data = near.data[a];
                for (const it of b.items) if (it[0] === ARCH[a]) {
                    const o = fillAt[a]++ * F, c = it[8];
                    data[o] = it[1]; data[o + 1] = it[2]; data[o + 2] = it[3]; data[o + 3] = Math.cos(it[4]); data[o + 4] = Math.sin(it[4]);
                    data[o + 5] = it[5]; data[o + 6] = it[6]; data[o + 7] = it[7];
                    data[o + 8] = c ? c[0] : 1; data[o + 9] = c ? c[1] : 1; data[o + 10] = c ? c[2] : 1; data[o + 11] = it[9]; data[o + 12] = it[10] + 1000 * it[11];
                }
                ranges.push(a, start, fillAt[a]);
            }
            near.bands.push({ x: b.x, y: b.y, z: b.z, ux: b.u[0], uz: b.u[1], nx: b.n[0], nz: b.n[1], hw: b.hw, hy: b.hy, ranges, on: false });
            if (++k % 12 === 0) yield;
        }
        const sphere = new T.Sphere(new T.Vector3(HX, base + 75, HZ), 125);
        for (let a = 0; a < ARCH.length; a++) {
            if (!count[a]) { near.meshes.push(null); continue; }
            step = 'near ' + ARCH[a];
            const geo = archetype(parts, ARCH[a]).build(T);
            geo.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(count[a] * 4), 4).setUsage(T.DynamicDrawUsage));
            const mesh = new T.InstancedMesh(geo, mats.solid, count[a]);
            mesh.name = 'W2 cbd near ' + ARCH[a];
            mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
            mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(count[a] * 3), 3).setUsage(T.DynamicDrawUsage);
            mesh.boundingSphere = sphere;
            mesh.matrixAutoUpdate = false;
            mesh.count = 0;
            mesh.renderOrder = -4;   // front to back: near level, details, shell, ground, then the terrain below
            mesh.triangles = geo.index.count / 3;
            for (const name of ['position', 'normal', 'color', 'uv', 'aMat']) geo.attributes[name].onUpload(dropArray);
            geo.index.onUpload(dropArray);
            near.meshes.push(mesh);
            group.add(mesh);
            yield;
        }
        return near;
    }
    function writeNear(near, a) {
        const mesh = near.meshes[a], m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, cell = mesh.geometry.attributes.iCell.array, d = near.data[a];
        let n = 0;
        for (const b of near.bands) {
            if (!b.on) continue;
            const r = b.ranges;
            for (let q = 0; q < r.length; q += 3) {
                if (r[q] !== a) continue;
                for (let i = r[q + 1]; i < r[q + 2]; i++, n++) {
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
        mesh.count = n;
        for (const [at, w] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3], [mesh.geometry.attributes.iCell, 4]]) {
            at.clearUpdateRanges();
            if (n) { at.addUpdateRange(0, n * w); at.needsUpdate = true; }
        }
    }
    // Bands within CBD.near of the camera that face it. Checked every 1.5 m of camera travel.
    function lod(near, p, force) {
        if (!force && (p.x - near.x) ** 2 + (p.y - near.y) ** 2 + (p.z - near.z) ** 2 < 2.25) return;
        const t = performance.now();
        near.x = p.x; near.y = p.y; near.z = p.z;
        let on = 0;
        for (let i = 0; i < near.bands.length; i++) {
            const b = near.bands[i], dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z;
            const face = dx * b.nx + dz * b.nz, along = Math.max(0, Math.abs(dx * b.ux + dz * b.uz) - b.hw), up = Math.max(0, Math.abs(dy) - b.hy);
            const d = Math.sqrt(face * face + along * along + up * up), want = face > (b.on ? -2 : -0.5) && d < CBD.near + (b.on ? CBD.hysteresis : 0);
            if (want !== b.on) { b.on = want; for (let q = 0; q < b.ranges.length; q += 3) near.dirty[b.ranges[q]] = 1; }
            if (want) on++;
        }
        stats.near = on;
        let instances = 0, triangles = 0;
        for (let a = 0; a < ARCH.length; a++) {
            const mesh = near.meshes[a];
            if (!mesh) continue;
            if (near.dirty[a]) { near.dirty[a] = 0; writeNear(near, a); }
            mesh.visible = mesh.shown && mesh.count > 0;
            instances += mesh.count; triangles += mesh.count * mesh.triangles;
        }
        stats.nearInstances = instances; stats.nearTriangles = triangles;
        stats.lodMs = performance.now() - t;
        stats.maxLodMs = Math.max(stats.maxLodMs, stats.lodMs);
    }

    // ---- build
    function* buildSteps() {
        step = 'paint';
        const paint = paintLayers(size);
        let r;
        while (!(r = paint.next()).done) yield;
        const texture = layerTexture(T, r.value, size, device === 'DESKTOP' ? 8 : low ? 1 : 4);
        kit = { group: new T.Group(), texture, mats: kept || (kept = createMaterials(T, texture, base)), near: null, meshes: [], queue: [] };
        const { group, mats } = kit;
        mats.shared.uLayers.value = texture;
        group.name = 'W2 cbd';
        group.matrixAutoUpdate = false;
        if (renderer?.initTexture) { yield; step = 'texture'; renderer.initTexture(texture); }
        yield;
        step = 'static';
        const add = (geo, mat, name, options = {}) => {
            const g = geo.build ? geo.build(T, options.sphere) : geo, mesh = options.count ? new T.InstancedMesh(g, mat, options.count) : new T.Mesh(g, mat);
            mesh.name = 'W2 cbd ' + name;
            mesh.matrixAutoUpdate = false;
            mesh.castShadow = !!options.cast;
            mesh.receiveShadow = !!options.receive;
            mesh.renderOrder = options.order || 0;
            stats.triangles += g.index.count / 3 * (options.count || 1);
            group.add(mesh);
            return mesh;
        };
        stats.triangles = 0;
        const bounds = new T.Sphere(new T.Vector3(HX, base + 75, HZ), 150);   // the whole block, streets included
        const it = staticMeshes(plan, base, parts, !low);
        while (!(r = it.next()).done) yield;
        const { shell, detail, ground, pools } = r.value;
        // One instance each: the same program as the props and the near level, so it is compiled once.
        const single = mesh => {
            mesh.geometry.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(4), 4));
            mesh.setMatrixAt(0, new T.Matrix4());
            mesh.setColorAt(0, new T.Color(1, 1, 1));
            mesh.boundingSphere = bounds;
        };
        yield; step = 'shell mesh'; single(add(shell, mats.solid, 'shell', { count: 1, cast: true, sphere: bounds, order: -2 }));
        yield; step = 'detail mesh'; single(add(detail, mats.solid, 'detail', { count: 1, cast: true, sphere: bounds, order: -3 }));
        yield; step = 'ground mesh'; add(ground, mats.ground, 'ground', { receive: true, sphere: bounds, order: -1 });
        yield; step = 'pools'; add(pools, mats.pool, 'pools', { order: 3, sphere: bounds });
        yield; step = 'props';
        const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), sc = new T.Vector3(), white = new T.Color(), up = base + CBD.walk;
        const place = (mesh, list, scale) => {
            list.forEach((p, i) => {
                const s = scale ? 0.86 + 0.3 * ((i * 7919) % 11) / 10 : 1, road = floorAt(p.x, p.z) === CBD.road ? CBD.road - CBD.walk : 0;
                mesh.setMatrixAt(i, m4.compose(at.set(p.x, up + (p.y || 0) + road, p.z), q.setFromEuler(e.set(0, scale ? i * 2.4 : p.ry, 0)), sc.set(s, s, s)));
                const w = scale ? 0.82 + 0.3 * ((i * 104729) % 13) / 12 : 1;
                mesh.setColorAt(i, white.setRGB(w * (scale ? 0.95 : 1), w, w * (scale ? 0.9 : 1)));
            });
            mesh.computeBoundingSphere();
        };
        for (const id of PROPS) {
            const list = plan.props.filter(p => p.kind === (id === 'trunk' ? 'tree' : id));
            const g = prop(id, !low).build(T);
            g.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(list.length * 4), 4));
            place(add(g, mats.solid, id, { count: list.length, cast: id === 'trunk' || id === 'lamp' }), list, id === 'trunk');
            yield;
        }
        const trees = plan.props.filter(p => p.kind === 'tree'), leaves = crown(!low).build(T);
        leaves.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(trees.length * 4), 4));
        const canopy = add(leaves, mats.leaf, 'leaves', { count: trees.length, cast: !low });
        canopy.customDepthMaterial = mats.leafDepth;
        place(canopy, trees, true);
        yield;
        group.traverse(o => { if (o.geometry) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index, o.instanceMatrix, o.instanceColor]) if (a) a.onUpload(dropArray); });
        if (!low) kit.near = yield* nearLevel(mats, group);
        parts = null;
        step = 'reveal';
        // One new thing per frame: a mesh, then on a later frame its shadow.
        for (const o of group.children) { o.visible = false; kit.queue.push([o, false]); if (o.castShadow) { o.castShadow = false; kit.queue.push([o, true]); } }
        yield;
    }
    function dispose() {
        gen++;
        job = null;
        parts = null;
        if (kit) {
            scene.remove(kit.group);
            for (const o of kit.group.children) { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }
            kept.shared.uLayers.value = null;
            kit.texture.dispose();
            kit = null;
        }
        dropColliders();
        compiling = false;
        if (state !== 'idle') stats.disposals++;
        state = 'idle';
        stats.ready = false;
        stats.near = stats.nearInstances = stats.nearTriangles = 0;
    }
    // Every program of the block, compiled off the frame (renderer.compile links in the background).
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
            else { o.shown = true; o.visible = !o.name.startsWith('W2 cbd near') || o.count > 0; }
        } while (all);
        if (!kit.queue.length) { compiling = false; stats.ready = true; }
    }
    function run(ms) {
        const start = performance.now();
        for (;;) {
            const a = performance.now(), r = job.next(), d = performance.now() - a;
            if (d > stats.maxStepMs) { stats.maxStepMs = d; stats.maxStep = step; }
            if (r.done) { job = null; state = 'ready'; stats.builds++; break; }
            // The next step may take as long as this one did: stop early rather than overrun. Canvas
            // work varies too much to predict: one step per slice.
            if (ms < Infinity && (step === 'paint' || performance.now() - start + Math.max(d, ms / 2) > ms)) break;
        }
        const t = performance.now() - start;
        stats.buildMs += t;
        if (ms < Infinity) stats.maxSliceMs = Math.max(stats.maxSliceMs, t);
    }
    // The kit file is fetched and decoded (in a worker) before the first slice; without it (offline,
    // PHONE_LOW) the block is built from its own shell alone.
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
    const distance = (x, z, u, v) => Math.min(Math.hypot(x - HX, z - HZ), Math.hypot(u - HX, v - HZ));
    function update(x, z, u = x, v = z, force = false) {
        const d = distance(x, z, u, v);
        if (d > CBD.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= CBD.load) begin(); return; }
        if (state === 'building') run(force ? Infinity : CBD.sliceMs);
        else if (state === 'ready' && !stats.ready) { if (!compiling && !force) show(); else if (force || programsReady()) reveal(force); }
        colliders(x, z, u, v, force);
        if (force && state === 'ready' && !stats.ready) reveal(true);
        if (kit?.near && force) lod(kit.near, view ? view.position : { x, y: base + 2, z }, true);
        if (kit) lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
    }

    // Third-person camera: on the segment from the subject to the camera, stop in front of the first
    // building. Every tier is a convex prism: planes [normal x, normal z, offset] and a height range.
    // ../index.js calls this before the frame is drawn; no allocation.
    const PRISMS = plan.buildings.flatMap(b => b.tiers.map(t => ({ y0: base + t.y0 - 1, y1: base + t.y1 + 1.3,
        planes: Float64Array.from(t.runs.flatMap(r => [r.n[0], r.n[1], r.n[0] * r.a[0] + r.n[1] * r.a[1]])) })));
    const PADS = [0.55, 0.25, 0.05];   // the widest margin that leaves the subject outside
    function entry(t, pad, sx, sy, sz, dx, dy, dz) {
        let a = 0, b = 1, outside = sy < t.y0 || sy > t.y1;
        if (Math.abs(dy) < 1e-6) { if (outside) return 1; }
        else { const u = (t.y0 - sy) / dy, v = (t.y1 - sy) / dy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
        for (let i = 0; i < t.planes.length; i += 3) {
            const nx = t.planes[i], nz = t.planes[i + 1], s = nx * sx + nz * sz - t.planes[i + 2] - pad, d = nx * dx + nz * dz;
            if (s > 0) outside = true;
            if (Math.abs(d) < 1e-6) { if (s > 0) return 1; }
            else if (d < 0) a = Math.max(a, -s / d);
            else b = Math.min(b, -s / d);
        }
        return !outside ? -1 : a < b ? a : 1;
    }
    function clampCamera(p, sx, sy, sz) {
        if (sx < -160 || sx > 40 || sz < -90 || sz > 130) return false;
        const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz;
        if (dx * dx + dy * dy + dz * dz > 900) return false;   // a free camera, not the follow camera
        let best = 1;
        for (let i = 0; i < PRISMS.length; i++) for (let k = 0; k < 3; k++) {
            const hit = entry(PRISMS[i], PADS[k], sx, sy, sz, dx, dy, dz);
            if (hit >= 0) { best = Math.min(best, hit); break; }
        }
        if (best >= 1) return false;
        p.x = sx + dx * best; p.y = sy + dy * best; p.z = sz + dz * best;
        // Squeezed against a wall: look over the subject's head instead of through it.
        const left = best * Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (left < 1.4) p.y += (1.4 - left) * 0.5;
        return true;
    }
    return {
        update, dispose, stats, plan, base, CBD, map: mapLayer(plan), clampCamera,
        // Resolves when the block around (x, z) is built and in the scene.
        load: () => state === 'idle' ? begin() : Promise.resolve(),
        prime: (x, z) => update(x, z, x, z, true),
        floorAt: (x, z) => { const f = floorAt(x, z); return f === null ? null : base + f; },
        attach(r, camera) { renderer = r; view = camera; if (kit?.near && stats.ready) lod(kit.near, camera.position, false); },
        get state() { return state; }, get group() { return kit && kit.group; }, get near() { return kit && kit.near; }, get compiling() { return compiling; },
        spots, liveBodies: () => bodies.filter((b, i) => live[i])
    };
}
