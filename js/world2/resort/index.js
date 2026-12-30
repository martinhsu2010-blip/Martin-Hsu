// T-037: the cliff town as a streamed instance, loaded by ../index.js only with ?world=2&resort=1.
//
//   far level   ground, streets, walls, all houses with painted windows, landmarks, far trees, boats, water:
//               made once within REACH.load of the town, shown one mesh per frame;
//   middle      houses of a block of 68 m with real roofs, shutters, balconies, tables, lamps;
//   near level  houses of a block of 34 m with openings cut into the walls, steps, tiles, small things.
// A block that shows a nearer level folds its farther one away through a bit list in the shader.
//
// Planning, geometry and painting run in worker.js; without a worker the same jobs run here in slices.
import { streets, squares, SPAWN, REGION, HILL, highway } from './land.js';
import { chunks, traffic } from './highway.js';
import { geometry } from './geo.js';
import { TILES } from './streets.js';
import { createMaterials, layerTexture, lightMaterials, mirrorSky } from './material.js';
import { createFountains } from '../fountains.js';
import { unpackHouses } from './codec.js';
import { HOUSES } from './data.js';

const TAU = Math.PI * 2, CENTRE = [-1430, -60];
export const REACH = { load: 900, unload: 1150, bodies: 46, hysteresis: 12, maxBodies: 40, sliceMs: 3 };
// Distances of the levels by profile: near, middle, near trees, full ground.
export const LEVELS = { PHONE_LOW: [4, 34, 18, 14], PHONE_MED: [24, 102, 60, 60], TABLET: [30, 130, 70, 120], IGPU: [30, 130, 70, 120], DESKTOP: [48, 210, 110, 320] };
const TREES = ['cypress', 'pine', 'olive', 'lemon', 'vine', 'bush', 'palm'], CAP = [90, 110, 130, 130, 230, 70, 44], TINT = [[1, 1, 1], [0.94, 0.90, 0.80], [0.16, 0.34, 0.50], [0.75, 0.20, 0.16], [0.30, 0.52, 0.42], [0.95, 0.76, 0.34]];
const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
function dropArray() { this.array = null; }
// Streets, squares and roofs for the small map.
export function mapLayer() {
    const S = []; for (const s of streets) { const n = Math.max(1, Math.round(s.p.length / 6)); let a = s.p[0]; for (let i = 1; i <= n; i++) { const b = s.p[Math.round(i / n * (s.p.length - 1))]; S.push([a[0], a[2], b[0], b[2], s.halfAt ? s.halfAt(s.length * (i - 0.5) / n, s.length) : s.half * 0.6, 0, 0]); a = b; } }
    return { streets: S, bulbR: 0, greens: [], buildings: unpackHouses(HOUSES).filter(h => !HILL || h.id !== HILL.house).map(({ q }) => { const dx = q[1][0] - q[0][0], dz = q[1][1] - q[0][1]; return [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, Math.atan2(-dz, dx), Math.hypot(dx, dz) * 0.7, Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) * 0.7]; }) };
}

export function installResort({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, woods = '' }) {
    if (woods) globalThis.__VH_WOODS = woods;      // T-050: see plan.js; for the case that there is no worker
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', fine = !low, size = low ? 128 : 256, [NEAR, MID, WOODS, LAND] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET, HYST = low ? 4 : 10;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', planMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, sectors: 0, cells: 0, pending: 0, overflow: 0, triangles: 0, nearTriangles: 0, midTriangles: 0, fillMs: 0, maxFillMs: 0, texture: size * 4, worker: true };
    let state = 'idle', plan = null, kit = null, kept = null, renderer = null, view = null, hemi = null, gen = 0;

    // ---- jobs: on the worker, or here a slice per frame.
    let worker = null, serial = 0, slow = [], current = null, jobs = null;
    const waiting = new Map(), here = w => { slow.push(w); };
    const stop = () => { if (worker) worker.terminate(); };
    function job(name, args) {
        if (worker === null) {
            try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', ...(woods || globalThis.__SHORES || HILL || highway || globalThis.__DESERT ? { name: woods + (globalThis.__SHORES ? ' shores' : '') + (highway ? ' highway' : '') + (globalThis.__DESERT ? ' desert' : '') + (HILL ? ' hill' : '') } : {}) }); worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); if (data.error) { console.error('resort job', data.error); here(w); } else w.done(data.value); }; worker.onerror = e => { e.preventDefault?.(); stop(); worker = false; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; }
            catch (_) { worker = false; stats.worker = false; }
        }
        return new Promise(done => { const w = { name, args, done }; if (worker) { const id = ++serial; waiting.set(id, w); worker.postMessage({ id, job: name, args }); } else here(w); });
    }
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { jobs = m.JOBS; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            const r = current.it.next();
            if (r.done) { current.w.done(r.value.value); current = null; }
            if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: static bodies near the player and the driven car.
    const UP = new C.Vec3(0, 1, 0);
    let bodies = [], live = new Uint8Array(0), lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN, owed = false;
    // Upright prism over a quadrangle, counter-clockwise from above, about its own centre.
    const FACES = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]];
    function prism(q, h, x, z) { const v = []; for (const y of [-h, h]) for (let k = 0; k < 8; k += 2) v.push(new C.Vec3(q[k] - x, y, q[k + 1] - z)); return new C.ConvexPolyhedron({ vertices: v, faces: FACES.map(f => [...f]) }); }
    function bodyFor(i) {
        if (bodies[i]) return bodies[i];
        const s = plan.spots[i], a = s.items, body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined });
        // addShape() measures the whole body again each time: once is enough.
        body.updateMassProperties = body.updateBoundingRadius = () => {};
        for (let k = 0; k < a.length; k += 7) body.addShape(new C.Box(new C.Vec3(a[k + 3], a[k + 4], a[k + 5])), new C.Vec3(a[k] - s.x, a[k + 1], a[k + 2] - s.z), a[k + 6] ? new C.Quaternion().setFromAxisAngle(UP, a[k + 6]) : undefined);
        for (const [q, y0, y1] of s.prisms) { const x = (q[0] + q[2] + q[4] + q[6]) / 4, z = (q[1] + q[3] + q[5] + q[7]) / 4; body.addShape(prism(q, (y1 - y0) / 2, x, z), new C.Vec3(x - s.x, (y0 + y1) / 2, z - s.z)); }
        delete body.updateMassProperties; delete body.updateBoundingRadius; body.updateMassProperties(); body.updateBoundingRadius();
        body.position.set(s.x, 0, s.z); body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position); body.aabbNeedsUpdate = true;
        body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 };
        body.resortIndex = i; stats.bodiesMade++;
        return bodies[i] = body;
    }
    function solids(x, z, u, v, force) {
        if (!force && !owed && (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 && (u - lastU) ** 2 + (v - lastV) ** 2 < 4) return;
        lastX = x; lastZ = z; lastU = u; lastV = v;
        let made = 0;
        do {
            owed = false;
            let best = -1, bd = Infinity;
            for (let i = 0; i < plan.spots.length; i++) {
                const s = plan.spots[i], d = Math.min(Math.hypot(s.x - x, s.z - z), Math.hypot(s.x - u, s.z - v)) - s.r;
                if (live[i]) { if (d > REACH.bodies + REACH.hysteresis) { physicsWorld.removeBody(bodies[i]); live[i] = 0; stats.live--; if (bodyCap) bodyCap.live--; } }
                else if (d <= REACH.bodies) { if (d < bd) { bd = d; best = i; } } else if (bodies[i] && d > 160) bodies[i] = null;
            }
            if (best < 0) break;
            if (stats.live >= REACH.maxBodies || bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; }
            physicsWorld.addBody(bodyFor(best)); live[best] = 1; stats.live++; if (bodyCap) bodyCap.live++;
            owed = true; made++;
        } while (force || made < 1);
        stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropSolids() {
        for (let i = 0; i < bodies.length; i++) if (live[i]) { physicsWorld.removeBody(bodies[i]); if (bodyCap) bodyCap.live--; }
        bodies = []; live = new Uint8Array(0); stats.live = 0; lastX = lastZ = lastU = lastV = NaN; owed = false;
    }

    // ---- meshes
    const EVERY = new T.Sphere(new T.Vector3(CENTRE[0], 30, CENTRE[1]), 2600), BANK = { mid: 11, woods: 12 };
    function dress(mesh, name, { cast = false, receive = false, order = 0 } = {}) { mesh.name = 'W2 resort ' + name; mesh.matrixAutoUpdate = false; mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order; return mesh; }
    const once = g => { for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInstancedBufferAttribute) a.onUpload(dropArray); return g; };
    function sphereOf(p) { const a = p.pos, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { const v = a[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } return new T.Sphere(new T.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 1); }
    // All solids run one program: a single mesh is a pool of one. `mode` picks the list of blocks that fold it away.
    function single(p, mat, name, options, mode = 0) {
        const sphere = sphereOf(p), g = once(geometry(T, p, sphere)); g.setAttribute('iCell', new T.InstancedBufferAttribute(Float32Array.of(0, 0, 0, mode), 4));
        const m = new T.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new T.Matrix4()); m.setColorAt(0, new T.Color(1, 1, 1)); m.boundingSphere = sphere; m.tris = p.index.length / 3;
        return dress(m, name, options);
    }
    function pool(g, mat, name, cap, options, tris, around = EVERY) {
        g.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage));
        const m = new T.InstancedMesh(once(g), mat, cap); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage);
        m.boundingSphere = around; m.count = 0; m.pooled = true; m.tris = tris;
        return dress(m, name, options);
    }
    function flush(m, n) { m.count = n; for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [m.geometry.attributes.iCell, 4]]) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * w); a.needsUpdate = true; } } m.visible = !!m.shown && n > 0; }
    const place = (a, p, x, y, z, ry, s) => { const c = Math.cos(ry) * s, q = Math.sin(ry) * s; a[p] = c; a[p + 1] = 0; a[p + 2] = -q; a[p + 3] = 0; a[p + 4] = 0; a[p + 5] = s; a[p + 6] = 0; a[p + 7] = 0; a[p + 8] = q; a[p + 9] = 0; a[p + 10] = c; a[p + 11] = 0; a[p + 12] = x; a[p + 13] = y; a[p + 14] = z; a[p + 15] = 1; };
    const free = o => { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); };
    const add = m => { m.visible = false; m.updateMatrixWorld(true); kit.group.add(m); kit.queue.push([m, false]); if (m.castShadow) { m.castShadow = false; kit.queue.push([m, true]); } if (m.tris && !m.pooled) stats.triangles += m.tris * (m.count ?? 1); return m; };

    // What runs between two yields of steps() is one slice of the main thread. It waits for the yielded promise, else for the next task.
    let step = '';
    async function build() {
        const mine = ++gen, it = steps();
        for (let v; ;) {
            const t0 = performance.now(), r = it.next(v), ms = performance.now() - t0;
            if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = step; }
            if (r.done) return;
            v = await (r.value || new Promise(next => setTimeout(next, 4)));
            if (mine !== gen) return;
        }
    }
    function* steps() {
        state = 'loading';
        step = 'plan'; plan = yield job('plan');
        bodies = new Array(plan.spots.length).fill(null); live = new Uint8Array(plan.spots.length); stats.planMs = plan.planMs; lastX = NaN;
        const [paint, data] = yield Promise.all([job('paint', { size }), job('water', { fine })]); step = 'materials';
        const texture = layerTexture(T, paint, size, device === 'DESKTOP' ? 8 : low ? 1 : device === 'PHONE' ? 2 : 4), mats = kept || (kept = createMaterials(T, texture, true, low)); mats.shared.uLayers.value = texture; mats.shared.uHidden.value.fill(0);
        const level = s => ({ ...s, mesh: null, asked: false, shown: false, d: Infinity });
        kit = { group: new T.Group(), texture, mats, queue: [], sectors: plan.sectors.map(level), cells: plan.cells.map(level), trees: [], tiles: [], viaduct: [], fresh: [], near: new Uint8Array(plan.woods.length), x: NaN, z: NaN, fx: 0, fz: 0, compiled: false };
        kit.group.name = 'W2 resort'; kit.group.matrixAutoUpdate = false;
        stats.triangles = 0;
        yield; step = 'fountains';
        kit.fountains = createFountains(T, { shared: mats.shared, features: plan.features, data, low, name: 'resort', order: -1, kept: mats.water ||= {} });
        mats.shared.uTime = kit.fountains.time; for (const m of [mats.solid, mats.leaf]) m.uniforms.uTime = kit.fountains.time;
        for (const m of kit.fountains.meshes) add(m);
        const S = mats.solid, ALL = [7, 6, 5, 4, 3, 2, 9, 8, 1, 0], wanted = [...ALL.map(id => ['tile', { id, lod: low ? 0 : 1 }, 'land ' + id, { receive: true, order: -2 }, 0]), ...ALL.map(id => ['tile', { id, lod: low ? 1 : 2 }, 'ground ' + id, { receive: true, order: -2 }, 0]), ...ALL.map(id => ['far', { id, fine }, 'houses ' + id, { receive: true, order: -5 }, 0]), ...[0, 1, 2, 3].map(part => ['marks', { fine, part }, 'landmarks ' + part, { receive: true, order: -5 }, 0]), ...['N', ...(highway ? Array.from({ length: chunks }, (_, i) => i) : ['S']), 'rocks'].map(part => ['coast', { part }, 'coast ' + part, { receive: true, order: -3 }, 0]), ...[2, 3, 0, 1, 4, 5].map(zone => ['woods', { zone, fine }, 'woods ' + zone, { order: -3 }, BANK.woods]), ['lights', {}, 'lights', { order: -3 }, 0]];
        if (highway) {
            const cars = yield job('cars', { fine }), count = low ? 24 : 40;
            const m = add(pool(geometry(T,cars), S, 'highway cars', count, {}, cars.index.length/3));
            for (let i = 0; i < count; i++) m.setColorAt(i, new T.Color([0xe5dfd4,0x814033,0x294665,0x536367,0xb5babf][i%5]));
            kit.traffic = traffic(highway,m,place);
        }
        for (const [name, args, label, options, mode] of wanted) { const p = yield job(name, args); step = label; if (!p.index.length) continue;
            const m = add(single(p, S, label, options, mode));
            if (p.coarse) kit.viaduct.push({ mesh: m, coarse: p.coarse, full: p.index.length });
            if (name === 'tile') { const t = kit.tiles[args.id] ||= { box: TILES[args.id], full: false, meshes: [] }; t.meshes[label[0] === 'g' ? 1 : 0] = m; m.idle = label[0] === 'g'; }
        }
        for (const id of ALL) {
            const p = yield job('shade', { id }); step = 'shade'; if (!p.index.length) continue; const m = dress(new T.Mesh(once(geometry(T, p, sphereOf(p))), mats.ghost ||= new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), 'shade ' + id, { cast: true }); m.tris = p.index.length / 3;
          // Only in the shadow map: in the picture itself its range is empty.
          m.onBeforeShadow = () => { m.geometry.drawRange.count = Infinity; }; m.onBeforeRender = () => { m.geometry.drawRange.count = -1; }; add(m);
        }
        const P = yield job('props', { fine }); step = 'props';
        TREES.forEach((id, k) => { const m = kit.trees[k] = add(pool(geometry(T, P[id]), mats.leaf, id, CAP[k], { cast: !low && k < 4 || k === 6, order: -3 }, P[id].index.length / 3)); m.customDepthMaterial = mats.leafDepth; });
        for (let k = 0; k < 4; k++) {
            const list = plan.boats.filter(b => b[3] === k); if (!list.length) continue; const mid = [0, 1].map(q => (Math.min(...list.map(b => b[q])) + Math.max(...list.map(b => b[q]))) / 2), around = new T.Sphere(new T.Vector3(mid[0], 0, mid[1]), 16 + Math.max(...list.map(b => Math.hypot(b[0] - mid[0], b[1] - mid[1])))); const m = add(pool(geometry(T, P['boat' + k]), S, 'boats ' + k, list.length, { order: -3 }, P['boat' + k].index.length / 3, around)); m.pooled = false;
            list.forEach(([x, z, ry], i) => { place(m.instanceMatrix.array, i * 16, x, 0.02, z, ry, 1); m.instanceColor.array.set(TINT[k === 2 ? Math.floor(hash(x, z, 1) * 3) : Math.floor(hash(x, z, 1) * 6)], i * 3); m.geometry.attributes.iCell.array.set([0, 0, hash(x, z, 2) * TAU, 3], i * 4); });
            m.count = list.length; stats.triangles += m.count * m.tris;
        }
        { const m = add(pool(geometry(T, P.sails), S, 'sails', plan.mills.length, { order: -3 }, P.sails.index.length / 3)); m.pooled = false; plan.mills.forEach(([x, z, y, ry], i) => { const a = ry - 1.35; place(m.instanceMatrix.array, i * 16, x + Math.sin(a) * 3.7, y + 6.55, z + Math.cos(a) * 3.7, a, 1); m.instanceColor.array.fill(1); m.geometry.attributes.iCell.array.set([0, 0, i * 1.3, 4], i * 4); }); m.count = plan.mills.length; }
        state = 'ready'; stats.builds++;
    }

    // Compiled off the frame (the driver links in the background), then one mesh or one shadow a frame.
    function ready() { if (!renderer?.properties) return true; for (const m of [kit.mats.solid, kit.mats.leaf, ...kit.fountains.materials]) { const p = renderer.properties.get(m).programs; if (p) for (const q of p.values()) if (!q.isReady()) return false; } return true; }
    // Drawn once wherever it is, so that its arrays go to the GPU and are dropped; from then on as the camera sees it.
    const seen = o => (!o.pooled || o.count > 0) && !o.idle;
    function show(o) { o.shown = true; o.visible = true; o.frustumCulled = false; kit.fresh.push([o, renderer?.info.render.frame ?? 0]); }
    function reveal(all) {
        if (kit.fresh.length) kit.fresh = kit.fresh.filter(([o, n]) => { if (renderer && renderer.info.render.frame <= n) return true; o.frustumCulled = true; o.visible = seen(o); return false; });
        if (!kit.queue.length) return;
        if (!kit.group.parent) scene.add(kit.group);
        if (!kit.compiled && !all) { if (state !== 'ready') return; kit.compiled = true; if (renderer?.compile) { for (const o of kit.group.children) o.visible = true; renderer.compile(kit.group, view, scene); for (const o of kit.group.children) o.visible = !!o.shown && seen(o); } return; }
        if (!all && !ready()) return;
        do { const [o, cast] = kit.queue.shift(); if (cast) o.castShadow = true; else show(o); } while (all && kit.queue.length);
        if (!kit.queue.length && state === 'ready') stats.ready = true;
    }

    // ---- levels of the houses. One request a frame per level, nearest first; the bit lists follow what is there.
    const away3 = (s, x, y, z) => Math.hypot(Math.max(s.box[0] - x, 0, x - s.box[1]), Math.max(s.box[2] - z, 0, z - s.box[3]), Math.max(0, y - s.y1));
    function drop(s, name) { kit.group.remove(s.mesh); free(s.mesh); stats[name + 'Triangles'] -= s.mesh.tris; stats[name === 'near' ? 'cells' : 'sectors']--; s.mesh = null; }
    function sweep(list, name, reach, x, y, z) {
        let best = null, pending = 0, changed = false, asked = 0;
        for (const s of list) {
            const d = s.d = away3(s, x, y, z);
            if (s.mesh && d > reach + HYST) { drop(s, name); changed = true; }
            else if (!s.mesh && !s.empty && d < reach) { pending++; if (s.asked) asked++; else if (!best || d < best.d) best = s; }
        }
        if (best && asked < 2) {
            const s = best, mine = gen; s.asked = true;
            job(name === 'near' ? 'cell' : 'sector', { id: s.index }).then(p => {
                s.asked = false; s.empty = !p.index.length; if (mine !== gen || s.empty || s.d > reach + HYST) return;
                const m = single(p, kit.mats.solid, name + ' ' + s.index, { receive: true, order: name === 'near' ? -7 : -6 }, name === 'near' ? 0 : BANK.mid); m.updateMatrixWorld(true); kit.group.add(m); show(m); s.mesh = m; stats[name === 'near' ? 'cells' : 'sectors']++; stats[name + 'Triangles'] += m.tris; mask();
            });
        }
        if (changed) mask();
        return pending;
    }
    function mask() {
        const a = kit.mats.shared.uHidden.value; a.fill(0, 0, 16); const set = (bank, i) => { a[bank * 8 + (i >> 5)] |= 1 << (i & 31); };
        for (const s of kit.sectors) if (s.mesh) for (const i of s.cells) set(0, i);
        for (const c of kit.cells) if (c.mesh) { set(0, c.index); set(1, c.index); }
    }
    // ---- the ground: every tile in full near the camera, else in its coarse form.
    function lands(x, z) {
        for (const chunk of kit.viaduct) {
            const { center, radius } = chunk.mesh.boundingSphere;
            const near = Math.hypot(x-center.x,z-center.z) < radius + (low ? 74 : 145);
            chunk.mesh.geometry.setDrawRange(0, near ? chunk.full : chunk.coarse);
        }
        for (const t of kit.tiles) if (t && t.meshes[1]?.shown && t.meshes[0]?.shown) {
            const d = Math.hypot(Math.max(t.box[0] - x, 0, x - t.box[1]), Math.max(t.box[2] - z, 0, z - t.box[3])), full = d < LAND + (t.full ? HYST : 0);
            if (full !== t.full) { t.full = full; t.meshes[0].idle = full; t.meshes[1].idle = !full; for (const m of t.meshes) if (m.frustumCulled) m.visible = !m.idle; }
        }
    }
    // ---- near trees: whole squares of wood within reach; a square takes the far ones away only when all of it fits.
    const used = new Uint16Array(TREES.length), order = [];
    function fill(x, z, fx, fz) {
        const t = performance.now(), half = view && view.isPerspectiveCamera ? Math.atan(Math.tan(view.fov * Math.PI / 360) * view.aspect) + 0.35 : 1.2, cut = Math.cos(Math.min(Math.PI, half)), l = Math.hypot(fx, fz), hidden = kit.mats.shared.uHidden.value;
        kit.x = x; kit.z = z; kit.fx = fx; kit.fz = fz; used.fill(0); hidden.fill(0, 16, 24); order.length = 0;
        plan.woods.forEach((w, i) => { const dx = w.x - x, dz = w.z - z, d = Math.hypot(Math.max(0, Math.abs(dx) - 23), Math.max(0, Math.abs(dz) - 23)), e = Math.hypot(dx, dz); if (d < WOODS && (l < 0.2 || e < 58 || (dx * fx + dz * fz) / l > cut * e - 33)) order.push([d, i]); }); order.sort((a, b) => a[0] - b[0]);
        for (const [, i] of order) {
            const list = plan.woods[i].trees, n = new Uint8Array(TREES.length); for (const e of list) n[e[0]]++;
            if (n.some((v, k) => used[k] + v > CAP[k])) { stats.overflow++; continue; }
            hidden[16 + (i >> 5)] |= 1 << (i & 31);
            for (const [k, ex, ey, ez, s, ry] of list) { const m = kit.trees[k], j = used[k]++, v = 0.82 + 0.3 * hash(ex, ez, 2); place(m.instanceMatrix.array, j * 16, ex, ey, ez, ry, s); m.instanceColor.array.set([v * (0.96 + 0.1 * hash(ex, ez, 5)), v, v * 0.95], j * 3); m.geometry.attributes.iCell.array.set([0, 0, ex * 0.13 + ez * 0.09, k === 4 ? 0 : 1], j * 4); }
        }
        kit.trees.forEach((m, k) => flush(m, used[k]));
        stats.fillMs = performance.now() - t; stats.maxFillMs = Math.max(stats.maxFillMs, stats.fillMs);
    }
    const ICON = '\u26F5';

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null;
        stop(); worker = null; if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetTown(); });
        if (kit) {
            scene.remove(kit.group);
            for (const o of kit.group.children) free(o);
            kit.fountains?.dispose(); kit.texture.dispose();
            if (kept) kept.shared.uLayers.value = null;
            kit = null;
        }
        dropSolids(); plan = null;
        if (state !== 'idle') stats.disposals++;
        state = 'idle'; stats.ready = false; stats.sectors = stats.cells = stats.pending = stats.triangles = stats.nearTriangles = stats.midTriangles = 0;
    }
    const away = (x, z) => Math.min(highway ? Math.hypot(Math.max(-1590-x, 0, x+560), Math.max(332-z, 0, z-1488)) : Infinity, Math.hypot(Math.max(REGION.x0 + 200 - x, 0, x - REGION.x1), Math.max(REGION.z0 + 60 - z, 0, z - REGION.z1 + 40)));
    let loading = null;
    const start = () => build().catch(e => { console.error('resort', e); });
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v));
        if (d > REACH.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs);
        if (plan) solids(x, z, u, v, force);
        if (kit?.fountains) {
            kit.traffic?.(dt,u,v);
            kit.fountains.tick(dt);
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            if (sky) mirrorSky(kit.mats.shared, sky);
            reveal(force && !renderer);
            const eye = view ? view.position : { x, y: 6, z };
            if (state === 'ready') { stats.pending = sweep(kit.sectors, 'mid', MID, eye.x, eye.y, eye.z) + sweep(kit.cells, 'near', NEAR, eye.x, eye.y, eye.z); kit.fountains.update(eye.x, eye.z, force); lands(eye.x, eye.z); }
        }
        const ms = performance.now() - t0; if (!force && ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = state; }
    }
    // Before a frame is drawn, with the final camera.
    const ahead = new T.Vector3();
    function attach(r, camera) {
        renderer = r; view = camera;
        if (!kit || state !== 'ready') return;
        camera.getWorldDirection(ahead);
        const p = camera.position, l = Math.hypot(ahead.x, ahead.z), fx = l > 0.2 ? ahead.x / l : 0, fz = l > 0.2 ? ahead.z / l : 0;
        if (!((p.x - kit.x) ** 2 + (p.z - kit.z) ** 2 < 36 && (l <= 0.2 ? kit.fx === 0 && kit.fz === 0 : fx * kit.fx + fz * kit.fz > 0.985))) fill(p.x, p.z, fx, fz);
    }
    // The follow camera stops in front of the first house between it and the player.
    function clampCamera(p, sx, sy, sz) {
        if (!plan) return false;
        const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz, S = plan.shields; let best = 1;
        if (dx * dx + dy * dy + dz * dz > 900) return false;
        for (let k = 0; k < S.length; k += 17) {
            if ((S[k] - sx) ** 2 + (S[k + 1] - sz) ** 2 > (S[k + 2] + 32) ** 2) continue;
            for (let q = 0; q < 3; q++) {
                const pad = q === 0 ? 0.45 : q === 1 ? 0.2 : 0.05; let a = 0, b = 1, outside = sy < S[k + 3] || sy > S[k + 4], hit = true;
                if (Math.abs(dy) < 1e-6) { if (outside) hit = false; } else { const u = (S[k + 3] - sy) / dy, v = (S[k + 4] - sy) / dy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
                for (let i = k + 5; i < k + 17 && hit; i += 3) { const s = S[i] * sx + S[i + 1] * sz - S[i + 2] - pad, e = S[i] * dx + S[i + 1] * dz; if (s > 0) outside = true; if (Math.abs(e) < 1e-6) { if (s > 0) hit = false; } else if (e < 0) a = Math.max(a, -s / e); else b = Math.min(b, -s / e); }
                if (!outside) continue;
                if (hit && a < b) best = Math.min(best, a);
                break;
            }
        }
        if (best >= 1) return false;
        p.x = sx + dx * best; p.y = sy + dy * best; p.z = sz + dz * best;
        const left = best * Math.sqrt(dx * dx + dy * dy + dz * dz); if (left < 1.4) p.y += (1.4 - left) * 0.5;
        return true;
    }
    return {
        stats, update, attach, dispose, clampCamera, map: mapLayer(), spawn: SPAWN, icon: ICON, REACH, levels: [NEAR, MID, WOODS, LAND],
        people: () => job('people'),
        load: () => { if (state === 'idle') loading = start(); return loading; },
        // Tests: everything built and shown round the camera.
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        show() { if (kit) reveal(true); },
        get settled() { return stats.ready && !stats.pending; }, get state() { return state; }, get plan() { return plan; }, get group() { return kit?.group; }, get kit() { return kit; }, get fountains() { return kit?.fountains; }, squares, streets,
        get spots() { return plan?.spots; }, get liveSet() { return live; }, liveBodies: () => bodies.filter((b, i) => live[i]), centre: CENTRE
    };
}
