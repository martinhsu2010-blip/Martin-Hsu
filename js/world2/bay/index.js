// T-035-1: the bay city as a streamed instance, loaded by ../index.js only with ?world=2&bay=1.
//
//   far level   ground, quays and bridges, the whole skyline with crowns and lights, far trees, boats,
//               water: made once within LOAD m of the city, shown one mesh per frame;
//   near level  per group of buildings: storey slabs, fins, balconies, canopies, roof gardens;
//   furniture   shared instanced meshes, refilled with what stands in front of the camera.
//
// Planning, geometry and painting run in worker.js; without a worker the same jobs run here in slices.
import { WALK, BASE, setKerbs, setBasins, LAKE } from './land.js';
import { groundIndex, forgetCity, mapLayer } from './plan.js';
import { geometry } from './geo.js';
import { createMaterials, layerTexture, lightMaterials, mirrorSky } from './material.js';
import { createFountains, design } from '../fountains.js';
import { canalMesh, mirrorOf, BANDED, MAP } from './water.js';
import { PAINT, PARASOL } from './props.js';
import { PALETTE } from './plan.js';
import { lin } from '../cbd/geometry.js';
import { lampAt, signalState } from '../cbd/signals.js';
import { SET_FAR, SET_CAP, SET_KINDS, poolsOf, setMask, CLOTH as CLOTH_SETS } from '../shops.js';

const TAU = Math.PI * 2, CENTRE = [905, 2090];
export const REACH = { load: 1500, unload: 1750, bodies: 75, hysteresis: 14, maxBodies: 34, sliceMs: 3, near: 185, nearLow: 70, hyst: 28 };
// Furniture: [list of the plan, radius, capacity, casts a shadow].
export const PROPS = { palm: ['palm', 118, 150, 1], tree: ['tree', 118, 120, 1], lamp: ['lamp', 190, 70, 1], post: ['post', 130, 60, 0], bench: ['bench', 85, 50, 0], cafe: ['cafe', 105, 130, 1], planter: ['planter', 95, 30, 0], bollard: ['bollard', 80, 30, 0], car: ['car', 165, 110, 1], sunbed: ['sunbed', 130, 40, 0], signal: ['signal', 150, 18, 0], pool: ['pools', 240, 260, 0],
    seats: ['set', SET_FAR, SET_CAP.seats, 0], shades: ['set', SET_FAR, SET_CAP.shades, 0], goods: ['set', SET_FAR, SET_CAP.goods, 0] };      // T-036: before the shops
const SETS_OF = Object.fromEntries(['seats', 'shades', 'goods'].map(m => [m, SET_KINDS.map(k => poolsOf(k).includes(m))])), CLOTHS = CLOTH_SETS.map(h => lin(h));
const PAINTS = PAINT.map(h => lin(h)), CLOTH = PARASOL.map(h => lin(h)), GROUPS = ['A', 'B'], WHITE = [1, 1, 1];
const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
// Where one can wade: the lowest surface of each fountain; its bed is the pavement, a pool lies a step lower.
const basinsOf = list => list.filter(f => f.kind !== 'parts').map(f => { const o = design(f).pools.reduce((a, b) => b.y < a.y ? b : a), low = f.kind === 'steps' ? 5.75 : 0; return { x: f.x + Math.sin(f.ry) * low / 2, z: f.z + Math.cos(f.ry) * low / 2, r: f.r || 0, c: Math.cos(f.ry), s: Math.sin(f.ry), hx: f.hx, hz: (f.hz || 0) - low / 2, level: o.y, floor: f.kind === 'pool' ? WALK - 0.35 : WALK }; });
function dropArray() { this.array = null; }

export function installBay({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null }) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', fine = !low, size = low ? 128 : 256, nearR = low ? REACH.nearLow : REACH.near;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', planMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, sectors: 0, pending: 0, overflow: 0, triangles: 0, nearTriangles: 0, fillMs: 0, maxFillMs: 0, texture: size * 4, worker: true };
    let state = 'idle', city = null, kit = null, kept = null, renderer = null, view = null, hemi = null, clock = 0, gen = 0;

    // ---- jobs: on the worker, or here a slice per frame.
    let worker = null, serial = 0, slow = [];
    const waiting = new Map();
    function job(name, args) {
        if (worker === null) {
            try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); if (data.error) here(w); else w.done(data.value); }; worker.onerror = e => { e.preventDefault?.(); stop(); worker = false; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; }
            catch (_) { worker = false; stats.worker = false; }
        }
        return new Promise(done => { const w = { name, args, done }; if (worker) { const id = ++serial; waiting.set(id, w); worker.postMessage({ id, job: name, args }); } else here(w); });
    }
    const here = w => { slow.push(w); };
    function stop() { if (worker) worker.terminate(); }
    let current = null, jobs = null;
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

    // ---- colliders: static bodies near the player and the driven car, as downtown.
    const UP = new C.Vec3(0, 1, 0);
    let bodies = [], live = new Uint8Array(0), lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN, owed = false;
    function bodyFor(i) {
        if (bodies[i]) return bodies[i];
        const s = city.spots[i], a = s.items, body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined });
        // addShape() measures the whole body again each time: once is enough.
        body.updateMassProperties = body.updateBoundingRadius = () => {};
        for (let k = 0; k < a.length; k += 7) body.addShape(new C.Box(new C.Vec3(a[k + 3], a[k + 4], a[k + 5])), new C.Vec3(a[k] - s.x, a[k + 1], a[k + 2] - s.z), a[k + 6] ? new C.Quaternion().setFromAxisAngle(UP, a[k + 6]) : undefined);
        delete body.updateMassProperties; delete body.updateBoundingRadius; body.updateMassProperties(); body.updateBoundingRadius();
        body.position.set(s.x, 0, s.z); body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position); body.aabbNeedsUpdate = true;
        body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 };
        body.bayIndex = i; stats.bodiesMade++;
        return bodies[i] = body;
    }
    function solids(x, z, u, v, force) {
        if (!force && !owed && (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 && (u - lastU) ** 2 + (v - lastV) ** 2 < 4) return;
        lastX = x; lastZ = z; lastU = u; lastV = v;
        let made = 0;
        do {
            owed = false;
            let best = -1, bd = Infinity;
            for (let i = 0; i < city.spots.length; i++) {
                const s = city.spots[i], d = Math.min(Math.hypot(s.x - x, s.z - z), Math.hypot(s.x - u, s.z - v)) - s.r;
                if (live[i]) { if (d > REACH.bodies + REACH.hysteresis) { physicsWorld.removeBody(bodies[i]); live[i] = 0; stats.live--; if (bodyCap) bodyCap.live--; } }
                else if (d <= REACH.bodies) { if (d < bd) { bd = d; best = i; } } else if (bodies[i] && d > 220) bodies[i] = null;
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
    const EVERY = new T.Sphere(new T.Vector3(CENTRE[0], 100, CENTRE[1]), 2400);
    function dress(mesh, name, { cast = false, receive = false, order = 0 } = {}) { mesh.name = 'W2 bay ' + name; mesh.matrixAutoUpdate = false; mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order; return mesh; }
    const once = g => { for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInstancedBufferAttribute) a.onUpload(dropArray); return g; };
    // All solids run one program: a single mesh is a pool of one.
    function single(p, mat, name, sphere, options, mode = 0) {
        const g = once(geometry(T, p, sphere)); g.setAttribute('iCell', new T.InstancedBufferAttribute(Float32Array.of(0, 0, 0, mode), 4));
        const m = new T.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new T.Matrix4()); m.setColorAt(0, new T.Color(1, 1, 1)); m.boundingSphere = sphere; m.tris = p.index.length / 3;
        return dress(m, name, options);
    }
    function pool(g, mat, name, cap, options, tris) {
        g.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage));
        const m = new T.InstancedMesh(once(g), mat, cap); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage);
        m.boundingSphere = EVERY; m.count = 0; m.pooled = true; m.tris = tris;
        return dress(m, name, options);
    }
    function flush(m, n) { m.count = n; for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [m.geometry.attributes.iCell, 4]]) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * w); a.needsUpdate = true; } } m.visible = !!m.shown && n > 0; }
    const place = (a, p, x, y, z, ry, s, sx = s, sz = s) => { const c = Math.cos(ry), q = Math.sin(ry); a[p] = c * sx; a[p + 1] = 0; a[p + 2] = -q * sx; a[p + 3] = 0; a[p + 4] = 0; a[p + 5] = s; a[p + 6] = 0; a[p + 7] = 0; a[p + 8] = q * sz; a[p + 9] = 0; a[p + 10] = c * sz; a[p + 11] = 0; a[p + 12] = x; a[p + 13] = y; a[p + 14] = z; a[p + 15] = 1; };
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
        step = 'plan'; const plan = yield job('plan');
        const ground = groundIndex(plan.blocks); setKerbs(ground.kerbed); setBasins(basinsOf(plan.water));
        city = Object.assign(plan, ground); bodies = new Array(plan.spots.length).fill(null); live = new Uint8Array(plan.spots.length); stats.planMs = plan.planMs; lastX = NaN;
        const [paint, map, data] = yield Promise.all([job('paint', { size }), job('cityMap'), job('water', { fine })]); step = 'materials';
        const texture = layerTexture(T, paint, size, device === 'DESKTOP' ? 8 : low ? 1 : 4), cityMap = new T.DataTexture(map, MAP.nx, MAP.nz, T.RGBAFormat);
        cityMap.magFilter = cityMap.minFilter = T.LinearFilter; cityMap.needsUpdate = true;
        const mats = kept || (kept = createMaterials(T, texture, low)); mats.shared.uLayers.value = texture;
        kit = { group: new T.Group(), texture, cityMap, mats, queue: [], sectors: plan.sectors.map(s => ({ ...s, mesh: null, asked: false, d: Infinity })), props: {}, lights: new Uint16Array(PROPS.signal[2]), x: NaN, z: NaN, fx: 0, fz: 0, compiled: false };
        kit.group.name = 'W2 bay'; kit.group.matrixAutoUpdate = false;
        stats.triangles = 0;
        yield; step = 'fountains';
        // Water first: it is what fills most of the first pictures.
        const steps = device === 'DESKTOP' ? 14 : low ? 4 : 5, mirror = { uniforms: { uCity: { value: cityMap } }, glsl: mirrorOf(steps, Object.values(PALETTE).map(p => lin(p[0])), plan.buildings.filter(b => b.landmark && b.id !== 'gate').map(b => ({ x: b.x, z: b.z, r: b.r * 0.9, h: b.h, tint: Object.keys(PALETTE).indexOf(b.pal), seed: BANDED.includes(b.id) ? b.seed : 0 }))) };
        kit.fountains = createFountains(T, { shared: mats.shared, features: plan.water, data, low, name: 'bay', mirror, order: -1, kept: mats.water ||= {} });
        mats.shared.uTime = kit.fountains.time;
        for (const m of [mats.solid, mats.leaf, mats.ground]) m.uniforms.uTime = kit.fountains.time;
        yield; step = 'canal';
        kit.canal = canalMesh(T, { shared: Object.fromEntries(['uSunDir', 'uSunCol', 'uSky', 'uGround', 'uHorizon', 'uZenith', 'uNight'].map(k => [k, mats.shared[k]])), noise: kit.fountains.noise, time: kit.fountains.time, map: cityMap, mirror: mirror.glsl, kept: mats.water });
        for (const m of [...kit.canal.meshes, ...kit.fountains.meshes]) add(m);
        for (const [name, args, mat, options] of [['ground', {}, mats.ground, { receive: true, order: -2 }], ['works', { fine }, mats.solid, { order: -4 }], ['skyline', { fine }, mats.solid, { order: -5 }], ['shade', {}, null, { cast: true }]]) {
            const p = yield job(name, args); step = name;
            if (name === 'ground') { const m = dress(new T.Mesh(once(geometry(T, p, EVERY)), mat), name, options); m.tris = p.index.length / 3; add(m); }
            else if (name === 'shade') { const g = once(geometry(T, p, EVERY)); const m = dress(new T.Mesh(g, mats.ghost ||= new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), name, options); m.tris = p.index.length / 3; add(m); }
            else add(single(p, mat, name, EVERY, options));
        }
        const P = yield job('props', { fine }); step = 'props';
        for (const id in PROPS) {
            const [, , cap, cast] = PROPS[id], leafy = id === 'palm' || id === 'tree', g = id === 'pool' ? quad() : geometry(T, P[id]);
            const m = kit.props[id] = add(pool(g, leafy ? mats.leaf : id === 'pool' ? mats.pool : mats.solid, id, cap, { cast: !!cast && (!low || id === 'palm' || id === 'lamp'), order: id === 'pool' ? 2 : -3 }, P[id] ? P[id].index.length / 3 : 2));
            if (leafy) m.customDepthMaterial = mats.leafDepth;
        }
        kit.props.palm.radius = PROPS.palm[1] * (low ? 0.6 : 1);
        for (const id of ['palm', 'tree']) {     // the far trees: always there, folded away inside the circle of the near ones
            const list = city.props[id], m = add(pool(geometry(T, P[id + 'Far']), mats.leaf, id + 's far', list.length, { order: -3 }, P[id + 'Far'].index.length / 3)); m.pooled = false;
            list.forEach(([x, z, ry, s, y], i) => { place(m.instanceMatrix.array, i * 16, x, WALK + y, z, ry, s); tint(id, x, z, m.instanceColor.array, i * 3); m.geometry.attributes.iCell.array.set([0, 0, x * 0.13 + z * 0.09, 2], i * 4); });
            m.count = list.length; stats.triangles += m.count * m.tris;
        }
        for (let k = 0; k < 5; k++) {
            const list = city.boats.filter(b => b[3] === k), m = add(pool(geometry(T, P['boat' + k]), mats.solid, 'boat ' + k, list.length, { order: -3 }, P['boat' + k].index.length / 3)); m.pooled = false;
            list.forEach(([x, z, ry], i) => { place(m.instanceMatrix.array, i * 16, x, 0.02, z, ry, 1); m.instanceColor.array.set(k === 3 ? [1, 1, 1] : [[1, 1, 1], [0.93, 0.96, 0.98], [0.10, 0.24, 0.36], [0.98, 0.94, 0.86]][Math.floor(hash(x, z, 1) * 4)], i * 3); m.geometry.attributes.iCell.array.set([0, 0, hash(x, z, 2) * TAU, 3], i * 4); });
            m.count = list.length; stats.triangles += m.count * m.tris;
        }
        state = 'ready'; stats.builds++;
    }
    const tint = (id, x, z, a, o) => { const v = 0.82 + 0.3 * hash(x, z, 2), w = id === 'tree' ? hash(x, z, 5) : 0; a[o] = v * (1 + 0.35 * w); a[o + 1] = v; a[o + 2] = v * (0.92 - 0.2 * w); };
    function quad() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(12).fill(1), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }

    // Compiled off the frame (the driver links in the background), then one mesh or one shadow a frame.
    function ready() { if (!renderer?.properties) return true; for (const m of [kit.mats.solid, kit.mats.leaf, kit.mats.ground, kit.mats.pool, kit.canal.material, ...kit.fountains.materials]) { const p = renderer.properties.get(m).programs; if (p) for (const q of p.values()) if (!q.isReady()) return false; } return true; }
    function reveal(all) {
        if (!kit.queue.length) return;
        if (!kit.group.parent) scene.add(kit.group);
        if (!kit.compiled && !all) { if (state !== 'ready') return; kit.compiled = true; if (renderer?.compile) { for (const o of kit.group.children) o.visible = true; renderer.compile(kit.group, view, scene); for (const o of kit.group.children) o.visible = !!o.shown && !(o.pooled && !o.count); } return; }
        if (!all && !ready()) return;
        do { const [o, cast] = kit.queue.shift(); if (cast) o.castShadow = true; else { o.shown = true; o.visible = !o.pooled || o.count > 0; } } while (all && kit.queue.length);
        if (!kit.queue.length && state === 'ready') stats.ready = true;
    }

    // ---- near level of the buildings
    function sectors(x, y, z) {
        let pending = 0;
        for (const s of kit.sectors) {
            const d = s.d = Math.hypot(Math.max(s.box[0] - x, 0, x - s.box[1]), Math.max(s.box[2] - z, 0, z - s.box[3]), Math.max(0, y - s.h));
            if (s.mesh && d > nearR + REACH.hyst) { kit.group.remove(s.mesh); free(s.mesh); stats.nearTriangles -= s.mesh.tris; stats.sectors--; s.mesh = null; }
            else if (!s.mesh && d < nearR) {
                pending++;
                if (!s.asked) { s.asked = true; const mine = gen; job('sector', { id: s.id }).then(p => { s.asked = false; if (mine !== gen || s.d > nearR + REACH.hyst) return; const b = s.box, m = single(p, kit.mats.solid, 'near ' + s.ids[0], new T.Sphere(new T.Vector3((b[0] + b[1]) / 2, s.h / 2, (b[2] + b[3]) / 2), Math.hypot(b[1] - b[0], b[3] - b[2], s.h) / 2 + 8), { order: -5 }); m.updateMatrixWorld(true); m.shown = true; kit.group.add(m); s.mesh = m; stats.sectors++; stats.nearTriangles += m.tris; }); }
            }
        }
        stats.pending = pending;
    }
    // ---- furniture: what stands within its radius and in front of the camera (all of it within 34 m, for its shadows).
    function fill(x, z, fx, fz) {
        const t = performance.now();
        kit.x = x; kit.z = z; kit.fx = fx; kit.fz = fz;
        const half = view && view.isPerspectiveCamera ? Math.atan(Math.tan(view.fov * Math.PI / 360) * view.aspect) + 0.32 : 1.2, cut = Math.cos(Math.min(Math.PI, half)), l = Math.hypot(fx, fz);
        for (const id in PROPS) {
            const [list, far, cap] = PROPS[id], m = kit.props[id], R = far * (low && id !== 'lamp' ? 0.6 : 1), R2 = R * R, a = m.instanceMatrix.array, c = m.instanceColor.array, cell = m.geometry.attributes.iCell.array, L = city[list] || city.props[list]; let n = 0;
            for (let i = 0; i < L.length; i++) {
                const e = L[i], ex = e[0], ez = id === 'pool' ? e[2] : e[1], dx = ex - x, dz = ez - z, d2 = dx * dx + dz * dz;
                if (d2 > R2 || l > 0.2 && d2 > 1156 && (dx * fx + dz * fz) / l < cut * Math.sqrt(d2)) continue;
                if (list === 'set' && !SETS_OF[id][e[3]]) continue;
                if (n >= cap) { stats.overflow++; break; }
                const p = n * 16, o = n * 3;
                if (id === 'pool') { place(a, p, ex, e[1], ez, e[3], 1, e[4], e[5]); const h = e[6]; c[o] = (h >> 16) / 255; c[o + 1] = (h >> 8 & 255) / 255; c[o + 2] = (h & 255) / 255; }
                else {
                    const tree = id === 'palm' || id === 'tree'; place(a, p, ex, (id === 'car' ? BASE : WALK) + e[4], ez, e[2], tree ? e[3] : 1);
                    if (tree) { tint(id, ex, ez, c, o); cell[n * 4 + 2] = ex * 0.13 + ez * 0.09; cell[n * 4 + 3] = 1; }
                    else if (list === 'set') { const h = id === 'shades' ? CLOTHS[Math.floor(hash(ex, ez, 5) * CLOTHS.length)] : WHITE; c[o] = h[0]; c[o + 1] = h[1]; c[o + 2] = h[2]; cell[n * 4 + 3] = setMask(SET_KINDS[e[3]]); }
                    else { const h = id === 'car' ? PAINTS[Math.floor(e[3] * PAINTS.length)] : id === 'cafe' ? CLOTH[e[3]] : null; c[o] = h ? h[0] : 1; c[o + 1] = h ? h[1] : 1; c[o + 2] = h ? h[2] : 1; }
                    if (id === 'signal') kit.lights[n] = e[3];
                }
                n++;
            }
            flush(m, n);
        }
        kit.mats.shared.uNearTrees.value.set(x, z, kit.props.palm.radius ** 2, 0);
        lights(true);
        stats.fillMs = performance.now() - t; stats.maxFillMs = Math.max(stats.maxFillMs, stats.fillMs);
    }
    // The travel menu calls every place of World 2 "World 2" (index.html); here its button and title get the name of the city.
    const ICON = '\u{1F307}';
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const chips = document.getElementById('wm-chips'), panel = document.getElementById('wm-panel');
        const name = () => {
            const text = document.documentElement.lang === 'en' ? 'Bay City' : '海灣城', title = document.getElementById('wm-sel-name');
            for (const el of [document.querySelector('[data-map-location="BAY"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text;
        }, watch = new MutationObserver(name);
        for (const el of [chips, panel]) if (el) watch.observe(el, { childList: true, subtree: true, characterData: true });
    }
    const signalClock = { offset: 0, now: () => performance.now() / 1000 + signalClock.offset };
    function lights(all) {
        const m = kit.props.signal, cell = m.geometry.attributes.iCell, a = cell.array, t = signalClock.now(), dark = t % 1 > 0.5; let changed = all;
        for (let n = 0; n < m.count; n++) { const v = kit.lights[n], g = city.signals[v >> 2], car = lampAt(g, GROUPS[v & 3], t), walk = lampAt(g, 'walk', t), p = walk === 2 ? 4 : walk === 1 ? dark ? 9 : 4 : 3; if (a[n * 4] !== car || a[n * 4 + 1] !== p) { a[n * 4] = car; a[n * 4 + 1] = p; changed = true; } }
        if (changed && m.count) { cell.clearUpdateRanges(); cell.addUpdateRange(0, m.count * 4); cell.needsUpdate = true; }
    }

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null;
        stop(); worker = null; jobs = jobs || null; forgetCity();
        if (kit) {
            scene.remove(kit.group);
            for (const o of kit.group.children) free(o);
            kit.fountains?.dispose(); if (kit.canal) for (const n of ['uNoise', 'uCity']) kit.canal.material.uniforms[n].value = null; kit.texture.dispose(); kit.cityMap.dispose();
            if (kept) kept.shared.uLayers.value = null;
            kit = null;
        }
        dropSolids(); setKerbs(null); setBasins(null); city = null;
        if (state !== 'idle') stats.disposals++;
        state = 'idle'; stats.ready = false; stats.sectors = stats.pending = stats.triangles = stats.nearTriangles = 0;
    }
    const away = (x, z) => Math.hypot(Math.max(380 - x, 0, x - 1420), Math.max(1815 - z, 0, z - 2420));
    let loading = null;
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v));
        if (d > REACH.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= REACH.load) loading = build().catch(e => { console.error('bay', e); }); return; }
        if (slow.length || current) slice(REACH.sliceMs);
        if (city) solids(x, z, u, v, force);
        if (kit?.canal) {
            clock += dt; kit.fountains.tick(dt);
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            if (sky) mirrorSky(kit.mats.shared, sky);
            reveal(force && !renderer);
            const eye = view ? view.position : { x, y: 6, z };
            if (state === 'ready') { sectors(eye.x, eye.y, eye.z); kit.fountains.update(eye.x, eye.z, force); if (kit.props.pool) kit.props.pool.visible = !!kit.props.pool.shown && kit.props.pool.count > 0 && kit.mats.shared.uNight.value > 0; }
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
        if (!((p.x - kit.x) ** 2 + (p.z - kit.z) ** 2 < 25 && (l <= 0.2 ? kit.fx === 0 && kit.fz === 0 : fx * kit.fx + fz * kit.fz > 0.985))) fill(p.x, p.z, fx, fz); else lights(false);
    }
    // The follow camera stops in front of the first building between it and the player.
    function clampCamera(p, sx, sy, sz) {
        if (!city) return false;
        const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz; let best = 1;
        if (dx * dx + dy * dy + dz * dz > 900) return false;
        for (const t of city.prisms) {
            if (Math.hypot(t.x - sx, t.z - sz) > t.r + 32) continue;
            for (let q = 0; q < 3; q++) {
                const pad = q === 0 ? 0.55 : q === 1 ? 0.25 : 0.05; let a = 0, b = 1, outside = sy < t.y0 || sy > t.y1, hit = true;
                if (Math.abs(dy) < 1e-6) { if (outside) hit = false; } else { const u = (t.y0 - sy) / dy, v = (t.y1 - sy) / dy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
                for (let i = 0; i < t.planes.length && hit; i += 3) { const s = t.planes[i] * sx + t.planes[i + 1] * sz - t.planes[i + 2] - pad, e = t.planes[i] * dx + t.planes[i + 1] * dz; if (s > 0) outside = true; if (Math.abs(e) < 1e-6) { if (s > 0) hit = false; } else if (e < 0) a = Math.max(a, -s / e); else b = Math.min(b, -s / e); }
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
        stats, update, attach, dispose, clampCamera, map: mapLayer(), spawn: [1052, 2046], REACH, PROPS, signalClock,
        load: () => { if (state === 'idle') loading = build().catch(e => { console.error('bay', e); }); return loading; },
        // Tests: everything built and shown round the camera.
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        show() { if (kit) reveal(true); },
        signalState: (id, seconds = signalClock.now()) => signalState(city.signals, id, seconds), get signals() { return city?.signals; },
        get settled() { return stats.ready && !stats.pending; }, get state() { return state; }, get plan() { return city; }, get group() { return kit?.group; }, get kit() { return kit; }, get fountains() { return kit?.fountains; },
        get spots() { return city?.spots; }, get liveSet() { return live; }, liveBodies: () => bodies.filter((b, i) => live[i]), centre: [LAKE.x, LAKE.z]
    };
}
