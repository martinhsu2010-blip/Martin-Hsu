// T-032 L3b-2: the old town on the south bank as a streamed instance, loaded by ../index.js only with ?world=2&cbd=1.
//
//   far    per sector of about 240 m: outer walls, a tent for each roof, the streets as a sheet: the whole town, made
//          once within LOAD m; from the north bank and from the air this is the city;
//   mid    per sector within REACH.mid: storeys, real roofs, rooms over the passages, kerbs, setts, squares;
//   near   per cell of 80 m: cornices, balconies, dormers, shop fronts with names, awnings, arches, lanterns;
//   furniture   shared instanced meshes, refilled with what stands in front of the camera.
//
// Planning, geometry and painting run in worker.js; without a worker the same jobs run here in slices.
import { EDGE, SQ, STREETS, HEADS, JOINS, dig, floorAt, waterAt, setBasins } from './land.js';
import { geometry, lin } from './mesh.js';
import { createMaterials, layerTexture, lightMaterials, mirrorSky } from './material.js';
import { createFountains, design } from '../fountains.js';
import { PAINT, CLOTH, POTS } from './props.js';

export { dig, floorAt, waterAt };
export const REACH = { load: 900, turn: 250, unload: 1150, bodies: 75, hysteresis: 14, maxBodies: 34, sliceMs: 3, mid: 330, midLow: 150, near: 95, nearLow: 42, hyst: 24 };
// Furniture: radius, capacity, casts a shadow, share of the radius on small phones.
export const PROPS = { tree: [105, 90, 1], blossom: [105, 90, 1], lamp: [120, 70, 1], bench: [70, 50, 0], bistro: [120, 150, 1], square: [120, 150, 1], high: [60, 40, 0], menu: [50, 40, 0], flowers: [50, 30, 0], fruit: [50, 40, 0], books: [50, 30, 0], planters: [50, 30, 0], planter: [70, 40, 0], pot: [48, 60, 0], bollard: [60, 90, 0], car: [130, 70, 1], stall: [210, 233, 1], goods: [62, 84, 0], pool: [130, 240, 0] };
const PAINTS = PAINT.map(h => lin(h)), CLOTHS = CLOTH.map(h => lin(h)), POT = POTS.map(h => lin(h)), WHITE = [1, 1, 1];
const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
// Where one can wade: the lowest surface of each fountain over the pavement.
const basinsOf = list => list.map(f => { const o = design(f).pools.reduce((a, b) => b.y < a.y ? b : a); return { x: f.x, z: f.z, r: f.r, level: o.y, depth: o.y - f.y }; });
function dropArray() { this.array = null; }
export const SPAWN = [SQ.river.x + 17, SQ.river.z - 17], ICON = '\u{26F2}';

// What this file streams: the old town, or another quarter that is planned and built the same way (../uptown/index.js).
const OLD = {
    name: 'old town', centre: [(EDGE.west + EDGE.east) / 2, 930], spawn: SPAWN, heads: HEADS, setBasins, open: () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), jobs: () => import('./jobs.js'),
    plan: () => JOINS.length ? { joins: JOINS } : undefined,
    map: plan => ({ blocks: plan.blocks, streets: STREETS.concat(JOINS).map(s => [s.line, s.h, s.loop]), greens: [[SQ.park.x, SQ.park.z, 97], [SQ.dome.x, SQ.dome.z, 100], [SQ.crescent.x, SQ.crescent.z, 28]] }),
    away: (x, z) => Math.hypot(Math.max(EDGE.west - x, 0, x - EDGE.east), Math.max(590 - z, 0, z - EDGE.south))
};
// The painted layers are the same for both; they are kept once while either is there.
const ATLAS = { texture: null, users: 0 };
export function installOld({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, onPlan = null, town = OLD }) {
    const { name: NAME, centre: CENTRE, away, setBasins } = town, POOLS = town.pools ? { ...PROPS, ...town.pools } : PROPS, leafy = id => id === 'tree' || id === 'blossom' || !!town.pools && id in town.pools;
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', fine = !low, size = low ? 128 : 256, reachR = low ? REACH.midLow : REACH.mid, nearR = low ? REACH.nearLow : REACH.near;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', planMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, sectors: 0, cells: 0, pending: 0, overflow: 0, triangles: 0, fillMs: 0, maxFillMs: 0, texture: size * 4, layers: 0, worker: true };
    let state = 'idle', city = null, kit = null, kept = null, renderer = null, view = null, hemi = null, gen = 0;

    // ---- jobs: on the worker, or here a slice per frame.
    let worker = null, serial = 0, slow = [], current = null, jobs = null;
    const waiting = new Map(), here = w => { slow.push(w); };
    function stop() { if (worker) worker.terminate(); }
    function job(name, args) {
        if (worker === null) {
            try { worker = town.open(); worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); if (data.error) { stats.error = data.error; here(w); } else w.done(data.value); }; worker.onerror = e => { e.preventDefault?.(); stop(); worker = false; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; }
            catch (_) { worker = false; stats.worker = false; }
        }
        return new Promise(done => { const w = { name, args, done }; if (worker) { const id = ++serial; waiting.set(id, w); worker.postMessage({ id, job: name, args }); } else here(w); });
    }
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; town.jobs().then(m => { jobs = m; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs.JOBS[w.name](w.args || {}) }; }
            const r = current.it.next();
            if (r.done) { current.w.done(r.value.value); current = null; }
            if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: static bodies near the player and the driven car, as downtown.
    const UP = new C.Vec3(0, 1, 0);
    let bodies = [], live = new Uint8Array(0), lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN, owed = false;
    // A cell can hold ninety boxes: they are made in parts, 1.2 ms a frame; the body stands when all are there.
    function bodyFor(i, all) {
        const s = city.spots[i], a = s.items; let body = bodies[i];
        if (!body) {
            body = bodies[i] = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); body.next = 0;
            body.position.set(s.x, 0, s.z); body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position);
            body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 }; body.oldIndex = i;
        }
        if (body.next === a.length) return body;
        // addShape() measures the whole body again each time: once is enough.
        const t0 = performance.now(); body.updateMassProperties = body.updateBoundingRadius = () => {};
        for (let k = body.next; k < a.length; k = body.next) {
            body.addShape(new C.Box(new C.Vec3(a[k + 3], a[k + 4], a[k + 5])), new C.Vec3(a[k] - s.x, a[k + 1], a[k + 2] - s.z), a[k + 6] ? new C.Quaternion().setFromAxisAngle(UP, a[k + 6]) : undefined); body.next = k + 7;
            if (!all && performance.now() - t0 > 1.2) break;
        }
        delete body.updateMassProperties; delete body.updateBoundingRadius;
        if (body.next < a.length) return null;
        body.updateMassProperties(); body.updateBoundingRadius(); body.aabbNeedsUpdate = true; stats.bodiesMade++;
        return body;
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
            const body = bodyFor(best, force); owed = true; made++;
            if (body) { physicsWorld.addBody(body); live[best] = 1; stats.live++; if (bodyCap) bodyCap.live++; }
        } while (force || made < 1);
        stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropSolids() {
        for (let i = 0; i < bodies.length; i++) if (live[i]) { physicsWorld.removeBody(bodies[i]); if (bodyCap) bodyCap.live--; }
        bodies = []; live = new Uint8Array(0); stats.live = 0; lastX = lastZ = lastU = lastV = NaN; owed = false;
    }

    // ---- meshes
    const EVERY = new T.Sphere(new T.Vector3(CENTRE[0], 20, CENTRE[1]), 640);
    const round = (b, y0, y1) => new T.Sphere(new T.Vector3((b[0] + b[1]) / 2, (y0 + y1) / 2, (b[2] + b[3]) / 2), Math.hypot(b[1] - b[0], b[3] - b[2], y1 - y0) / 2 + 2);
    function dress(mesh, name, { cast = false, receive = false, order = 0 } = {}) { mesh.name = `W2 ${NAME} ` + name; mesh.matrixAutoUpdate = false; mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = order; return mesh; }
    const once = g => { for (const a of [...Object.values(g.attributes), g.index]) if (a && !a.isInstancedBufferAttribute) a.onUpload(dropArray); return g; };
    // All solids run one program: a single mesh is a pool of one.
    function single(p, mat, name, sphere, options) {
        const g = once(geometry(T, p, sphere)); g.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(4), 4));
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
    // Shown one a frame, its shadow in a frame of its own.
    const timed = (name, f) => v => { const t0 = performance.now(); f(v); const ms = performance.now() - t0; if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = name; } };
    const add = m => { m.visible = false; m.updateMatrixWorld(true); kit.group.add(m); kit.queue.push([m, false]); if (m.castShadow) { m.castShadow = false; kit.queue.push([m, true]); } return m; };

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
        step = 'plan'; const plan = yield job('plan', town.plan());
        setBasins(basinsOf(plan.water));
        city = plan; bodies = new Array(plan.spots.length).fill(null); live = new Uint8Array(plan.spots.length); stats.planMs = plan.planMs; lastX = NaN;
        if (town.pools) { yield; step = 'map'; }
        if (onPlan) { onPlan(town.map(plan)); onPlan = null; }
        const [paint, data] = yield Promise.all([ATLAS.texture ? null : job('paint', { size }), job('water', { fine })]); step = 'materials';
        if (!ATLAS.texture) ATLAS.texture = layerTexture(T, paint || (yield job('paint', { size })), size, device === 'DESKTOP' ? 8 : low ? 1 : 4); ATLAS.users++;
        const texture = ATLAS.texture, mats = kept || (kept = createMaterials(T, texture, low)); stats.layers = texture.image.depth; mats.shared.uLayers.value = texture;
        kit = { group: new T.Group(), texture, mats, queue: [], sectors: plan.sectors.map(s => ({ ...s, far: null, mid: null, ground: null, asked: false, d: Infinity })), cells: plan.cells.map(c => ({ ...c, mesh: null, asked: false, d: Infinity })), props: {}, x: NaN, z: NaN, fx: 0, fz: 0, compiled: false };
        if (town.leaves) { const n = low ? 256 : 384; step = 'leaves'; kit.leaves = layerTexture(T, yield job('leaves', { size: n }), n, device === 'DESKTOP' ? 8 : low ? 1 : 4); if (town.whole && !kept.sets) { kept.sets = true; const f = 'iCell.w > 3.5 && iCell.w < 4.5'; if (!mats.leaf.vertexShader.includes(f)) throw Error('leaf shader'); mats.leaf.vertexShader = mats.leaf.vertexShader.replace(f, '( iCell.w > 3.5 && iCell.w < 4.5 || iCell.w > 1.5 && iCell.w < 2.5 )'); } mats.leaf.uniforms.uLayers = mats.leafDepth.uniforms.uLayers = { value: kit.leaves }; if (renderer?.initTexture) renderer.initTexture(kit.leaves); }
        kit.group.name = 'W2 ' + NAME; kit.group.matrixAutoUpdate = false; stats.triangles = 0;
        if (renderer?.initTexture) { yield; step = 'texture'; renderer.initTexture(texture); }
        yield; step = 'fountains';
        kit.fountains = createFountains(T, { shared: mats.shared, features: plan.water, data, low, name: NAME, order: -1, kept: mats.water ||= {} });
        mats.shared.uTime = kit.fountains.time;
        for (const m of [mats.solid, mats.leaf, mats.ground]) m.uniforms.uTime = kit.fountains.time;
        for (const m of kit.fountains.meshes) add(m);
        // The nearest sectors first.
        if (town.whole) { const p = yield job('whole', { ids: kit.sectors.map(s => s.id), fine }); step = 'far'; together(p); }
        else for (const s of kit.sectors.slice().sort((a, b) => a.d - b.d || b.id - a.id)) { const p = yield job('far', { id: s.id, fine }); step = 'far'; s.far = add(single(p, mats.solid, 'far ' + s.id, round(s.box, ...s.y), { order: -4 })); stats.triangles += s.far.tris; }
        const P = yield job('props', { fine }); step = 'props';
        for (const id in POOLS) {
            const [, cap, cast] = POOLS[id], leaf = leafy(id), g = id === 'pool' ? quad() : geometry(T, P[id]);
            const m = kit.props[id] = add(pool(g, leaf ? mats.leaf : id === 'pool' ? mats.pool : mats.solid, id, cap, { cast: !!cast && (!low || leaf), order: id === 'pool' ? 2 : -3 }, P[id] ? P[id].index.length / 3 : 2));
            if (leaf) m.customDepthMaterial = mats.leafDepth;
            if (id === 'bistro' || id === 'fruit' || town.pools) yield;
        }
        for (const id of town.whole ? ['tree'] : ['tree', 'blossom']) {     // the far trees: always there, folded away inside the circle of the near ones
            const sets = town.whole ? city.props.tree.length : 0, list = sets ? [...city.props.tree, ...city.props.blossom] : city.props[id], m = add(pool(geometry(T, P[id + 'Far']), mats.leaf, id + 's far', list.length, { order: -3 }, P[id + 'Far'].index.length / 3)); m.pooled = false;
            list.forEach(([x, z, ry, s, y], i) => { place(m.instanceMatrix.array, i * 16, x, y, z, ry, s); tint(sets && i >= sets ? 'blossom' : id, x, z, m.instanceColor.array, i * 3); m.geometry.attributes.iCell.array.set([sets ? i < sets ? 1 : 2 : 0, 0, x * 0.13 + z * 0.09, 2], i * 4); });
            m.count = list.length; stats.triangles += m.count * m.tris; yield;
        }
        state = 'ready'; stats.builds++;
    }
    const tint = (id, x, z, a, o) => { const v = 0.84 + 0.28 * hash(x, z, 2), w = hash(x, z, 5); a[o] = v * (id === 'tree' ? 1 + 0.3 * w : 1); a[o + 1] = v * (id === 'tree' ? 1 : 0.94 + 0.12 * w); a[o + 2] = v * (id === 'tree' ? 0.92 - 0.2 * w : 1); };
    function quad() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(12).fill(1), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }

    // A mesh is drawn once wherever the camera looks: it goes to the graphics card one by one while the town appears, not all
    // together when the player turns round, and its arrays are let go.
    const warm = [], send = o => { if (o.frustumCulled) { o.frustumCulled = false; warm.push(o); } }, sent = () => { for (const o of warm) o.frustumCulled = true; warm.length = 0; };
    // Compiled off the frame (the driver links in the background), then one mesh or one shadow a frame.
    function linked() { if (!renderer?.properties) return true; for (const m of [kit.mats.solid, kit.mats.leaf, kit.mats.ground, kit.mats.pool, ...kit.fountains.materials]) { const p = renderer.properties.get(m).programs; if (p) for (const q of p.values()) if (!q.isReady()) return false; } return true; }
    function reveal(all) {
        if (!kit.queue.length) return;
        if (!kit.group.parent) scene.add(kit.group);
        if (!kit.compiled && !all) {
            if (state !== 'ready') return; kit.compiled = true;
            // The ground has no mesh yet: a stand-in brings its program along.
            if (renderer?.compile) { const a = new T.Mesh(quad(), kit.mats.ground); a.geometry.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); a.geometry.setAttribute('aMat', new T.BufferAttribute(new Float32Array(16), 4)); a.receiveShadow = true; kit.group.add(a); for (const o of kit.group.children) o.visible = true; renderer.compile(kit.group, view, scene); kit.group.remove(a); a.geometry.dispose(); for (const o of kit.group.children) o.visible = !!o.shown && !(o.pooled && !o.count); }
            return;
        }
        if (!all && !linked()) return;
        do { const [o, cast] = kit.queue.shift(); if (!o.parent) continue; if (cast) o.castShadow = true; else { o.shown = true; if (!o.wait) { o.visible = !o.pooled || o.count > 0; send(o); } } } while (all && kit.queue.length);
        if (!kit.queue.length && state === 'ready') stats.ready = true;
    }

    // The far sectors of a town in one mesh: those that are shown come first in its index, the rest is not drawn.
    function together(p) {
        const g = geometry(T, p, EVERY); for (const a of Object.values(g.attributes)) a.onUpload(dropArray); g.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(4), 4)); g.index.setUsage(T.DynamicDrawUsage);
        const m = new T.InstancedMesh(g, kit.mats.solid, 1); m.setMatrixAt(0, new T.Matrix4()); m.setColorAt(0, new T.Color(1, 1, 1)); m.boundingSphere = EVERY; m.tris = p.index.length / 3; kit.whole = add(dress(m, 'far', { order: -4 })); kit.ranges = p.ranges.map(([at, n], i) => ({ at, n, i }));
        kit.sectors.forEach((s, i) => { let on = true; s.far = { tris: p.ranges[i][1] / 3, wait: false, shown: true, get visible() { return on; }, set visible(v) { if (v !== on) { on = v; kit.dirty = true; } } }; }); stats.triangles += m.tris;
    }
    // Moves the hidden ones behind the others, and the nearest to the front, so that they cover what they hide before it is painted.
    function sift(x, z) {
        kit.dirty = false; kit.sx = x; kit.sz = z; const a = kit.whole.geometry.index, was = a.array.slice(), on = r => kit.sectors[r.i].far.visible; let at = 0, n = 0;
        kit.ranges.sort((p, q) => on(q) - on(p) || kit.sectors[p.i].d - kit.sectors[q.i].d || p.i - q.i); for (const r of kit.ranges) { a.array.set(was.subarray(r.at, r.at + r.n), at); r.at = at; at += r.n; if (on(r)) n = at; } a.needsUpdate = true; kit.whole.geometry.setDrawRange(0, n);
    }
    // ---- levels of the sectors and cells round the camera
    const gap = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]));
    function drop(m) { kit.group.remove(m); free(m); stats.triangles -= m.tris; }
    function levels(x, y, z) {
        let pending = 0; const out = town.detail ? away(x, z) : 0, near = town.detail ? Math.min(nearR, Math.max(0, town.detail(-1, out, reachR))) : nearR;
        for (const s of kit.sectors) {
            const midR = s.reach = town.detail ? town.detail(s.id, out, reachR) : reachR;
            const d = s.d = Math.hypot(gap(s.box, x, z), Math.max(0, y - s.y[1]) * 0.7);
            if (s.mid && d > midR + REACH.hyst) { s.far.wait = false; s.far.visible = !!s.far.shown; drop(s.mid); drop(s.ground); s.mid = s.ground = null; stats.sectors--; }
            else if (!s.mid && d < midR) {
                pending++;
                if (!s.asked) {
                    s.asked = true; const mine = gen;
                    Promise.all([job('mid', { id: s.id, fine }), job('ground', { id: s.id })]).then(timed('mid', ([p, q]) => {
                        s.asked = false; if (mine !== gen || s.d > s.reach + REACH.hyst) return;
                        const ball = round(s.box, ...s.y); s.mid = single(p, kit.mats.solid, 'mid ' + s.id, ball, { cast: true, order: -4 }); s.ground = dress(new T.Mesh(once(geometry(T, q, round(s.box, s.y[0] - 2, s.y[0] + 14))), kit.mats.ground), 'ground ' + s.id, { receive: true, order: -5 }); s.ground.tris = q.index.length / 3;
                        for (const m of [s.ground, s.mid]) { m.wait = true; add(m); stats.triangles += m.tris; } stats.sectors++;
                    }));
                }
            }
            // Both parts are there: one exchange, so that the town is never doubled or missing.
            if (s.mid && s.mid.wait && s.mid.shown && s.ground.shown) { s.mid.wait = s.ground.wait = false; s.mid.visible = s.ground.visible = true; send(s.mid); send(s.ground); s.far.wait = true; s.far.visible = false; } else if (s.mid && s.mid.wait) pending++;
        }
        let asked = 0; for (const c of kit.cells) if (c.asked) asked++;
        for (const c of kit.cells) {
            const d = c.d = Math.hypot(gap(c.box, x, z), Math.max(0, y - c.h));
            if (c.mesh && d > near + REACH.hyst) { drop(c.mesh); c.mesh = null; stats.cells--; }
            else if (!c.mesh && d < near) {
                pending++;
                if (!c.asked && asked < 6) { c.asked = true; asked++; const mine = gen; job('near', { id: c.id, fine }).then(timed('near', p => { c.asked = false; if (mine !== gen || c.d > near + REACH.hyst) return; c.mesh = add(single(p, kit.mats.solid, 'near ' + c.id, round(c.box, c.y0, c.h), { order: -5 })); stats.cells++; stats.triangles += c.mesh.tris; })); }
            }
        }
        if (kit.dirty || kit.whole && !(Math.abs(x - kit.sx) + Math.abs(z - kit.sz) < 90)) sift(x, z);
        stats.pending = pending;
    }
    const one = [0, 0, 0, 0, 0, 0, 0];      // a plant out of a packed list
    // ---- furniture: what stands within its radius and in front of the camera (all of it within 34 m, for its shadows).
    function fill(x, z, fx, fz) {
        const t = performance.now();
        kit.x = x; kit.z = z; kit.fx = fx; kit.fz = fz;
        const half = view && view.isPerspectiveCamera ? Math.atan(Math.tan(view.fov * Math.PI / 360) * view.aspect) + 0.32 : 1.2, cut = Math.cos(Math.min(Math.PI, half)), l = Math.hypot(fx, fz);
        for (const id in POOLS) {
            const [far, cap] = POOLS[id], m = kit.props[id], R = far * (low ? leafy(id) ? 0.5 : 0.6 : 1), R2 = R * R, a = m.instanceMatrix.array, c = m.instanceColor.array, cell = m.geometry.attributes.iCell.array, L = id === 'pool' ? city.pools : city.props[id === 'goods' ? 'stall' : id], lamps = id === 'pool', F = L.data, N = F ? F.length / 7 : L.length; let n = 0;
            // The near half of the circle first: where there is more than fits, the rest is far away.
            for (let j = 0, half2 = R2 * 0.25; j < 2 * N; j++) {
                const i = j % N, e = F ? one : L[i]; if (F) { if ((F[i * 7] - x) ** 2 + (F[i * 7 + 1] - z) ** 2 > R2) continue; for (let k = 0; k < 7; k++) one[k] = F[i * 7 + k]; }
                const ex = e[0], ez = lamps ? e[2] : e[1], dx = ex - x, dz = ez - z, d2 = dx * dx + dz * dz;
                if (d2 > R2 || d2 < half2 === j >= N || e[6] < 1 && d2 > R2 * e[6] || l > 0.2 && d2 > 1156 && (dx * fx + dz * fz) / l < cut * Math.sqrt(d2)) continue;
                if (n >= cap) { stats.overflow++; stats.full = id; break; }
                const p = n * 16, o = n * 3, q = n * 4;
                if (lamps) { place(a, p, ex, e[1], ez, e[3], 1, e[4], e[5]); const h = e[6]; c[o] = (h >> 16) / 255; c[o + 1] = (h >> 8 & 255) / 255; c[o + 2] = (h & 255) / 255; }
                else {
                    const leaf = leafy(id), k = e[3];
                    place(a, p, ex, e[4], ez, e[2], leaf ? k : id === 'lamp' && k ? 0.82 : 1);
                    if (town.pools && id in town.pools) { town.tint(id, e, c, o); cell[q] = e[6] || 0; cell[q + 2] = 0; cell[q + 3] = e[6] ? 4 : 1; }
                    else if (leaf) { tint(id, ex, ez, c, o); cell[q + 2] = ex * 0.13 + ez * 0.09; cell[q + 3] = 1; }
                    else {
                        const h = id === 'car' ? PAINTS[Math.floor(hash(ex, ez, 1) * PAINTS.length)] : id === 'bistro' || id === 'square' ? CLOTHS[k % CLOTHS.length] : id === 'stall' ? CLOTHS[Math.floor(hash(ex, ez, 3) * CLOTHS.length)] : id === 'pot' ? POT[Math.floor(hash(ex, ez, 4) * POT.length)] : WHITE;
                        c[o] = h[0]; c[o + 1] = h[1]; c[o + 2] = h[2];
                        if (id === 'goods') { cell[q] = k + 1; cell[q + 3] = 4; } else if (e[5]) cell[q + 3] = e[5];
                    }
                }
                n++;
            }
            flush(m, n);
        }
        kit.mats.shared.uNearTrees.value.set(x, z, (PROPS.tree[0] * (low ? 0.5 : 1)) ** 2, 0);
        stats.fillMs = performance.now() - t; stats.maxFillMs = Math.max(stats.maxFillMs, stats.fillMs);
    }

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null; sent();
        stop(); worker = null; if (jobs) jobs.forget();
        if (kit) {
            scene.remove(kit.group);
            for (const o of kit.group.children) free(o);
            kit.fountains?.dispose(); kit.leaves?.dispose(); if (kit.leaves) kit.mats.leaf.uniforms.uLayers.value = null; if (!--ATLAS.users) { ATLAS.texture.dispose(); ATLAS.texture = null; }
            if (kept) kept.shared.uLayers.value = null;
            kit = null;
        }
        dropSolids(); setBasins(null); city = null;
        if (state !== 'idle') stats.disposals++;
        state = 'idle'; stats.ready = false; stats.sectors = stats.cells = stats.pending = stats.triangles = 0;
    }
    let loading = null;
    function update(x, z, u = x, v = z, force = false, dt = 0, busy = false) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v));
        if (d > REACH.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= (busy ? REACH.turn : REACH.load)) loading = build().catch(e => { console.error(NAME, e); }); return; }
        if (slow.length || current) slice(REACH.sliceMs);
        if (city) solids(x, z, u, v, force);
        if (kit?.fountains) {
            kit.fountains.tick(dt);
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            if (sky) mirrorSky(kit.mats.shared, sky);
            const eye = view ? view.position : { x, y: 6, z }; sent();
            if (state === 'ready') { levels(eye.x, eye.y, eye.z); kit.fountains.update(eye.x, eye.z, force); if (kit.props.pool) kit.props.pool.visible = !!kit.props.pool.shown && kit.props.pool.count > 0 && kit.mats.shared.uNight.value > 0; }
            reveal(force && !renderer);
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
        if (away(p.x, p.z) > (town.still || 140)) { if (kit.x === kit.x) { for (const id in POOLS) flush(kit.props[id], 0); kit.mats.shared.uNearTrees.value.set(0, 0, 0, 0); kit.x = kit.z = NaN; } return; }
        if (!((p.x - kit.x) ** 2 + (p.z - kit.z) ** 2 < 25 && (l <= 0.2 ? kit.fx === 0 && kit.fz === 0 : fx * kit.fx + fz * kit.fz > 0.985))) fill(p.x, p.z, fx, fz);
    }
    // The follow camera stops in front of the first house between it and the player.
    function clampCamera(p, sx, sy, sz) {
        if (!city) return false;
        const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz; let best = 1;
        if (dx * dx + dy * dy + dz * dz > 900) return false;
        for (const t of city.prisms) {
            const ox = t.x - sx, oz = t.z - sz, far = t.r + 32; if (ox * ox + oz * oz > far * far) continue;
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
        stats, update, attach, dispose, clampCamera, spawn: town.spawn, REACH, PROPS, HEADS: town.heads,
        load: () => { if (state === 'idle') loading = build().catch(e => { console.error(NAME, e); }); return loading; },
        // Tests: everything built and shown round the camera.
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        show() { if (kit) reveal(true); },
        get settled() { return stats.ready && !stats.pending && !kit.queue.length; }, get state() { return state; }, get plan() { return city; }, get group() { return kit?.group; }, get kit() { return kit; }, get fountains() { return kit?.fountains; },
        get spots() { return city?.spots; }, get liveSet() { return live; }, liveBodies: () => bodies.filter((b, i) => live[i]), centre: CENTRE
    };
}
