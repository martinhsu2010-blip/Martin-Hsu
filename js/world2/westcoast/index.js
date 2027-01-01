// T-040: the west-coast city as a streamed instance, loaded by ../index.js only with ?world=2&west=1.
//
//   horizon every square of 64 m with its houses as plain bodies with a roof, loaded within REACH.load of the city;
//   far     the same squares with painted windows, porches and roofs, within a few hundred metres;
//   middle  houses with real windows, balconies, signs and roofs; streets with kerbs, trees, lamps, cars;
//   near    every frame, sill, railing, gutter, wire and mailbox, ready long before anybody stands in front of it.
// All of it lies in one buffer (../tokyo/arena.js) and is drawn by two calls: what is solid and what is cut out. Planning,
// geometry and painting run in worker.js; without a worker the same jobs run here in slices.
import { PARKS } from './data.js';
import { streets, halfAt, along } from './net.js';
import { inside, onSand, setBasins, setFloors, SPAWN, REGION, COAST } from './land.js';
import { loadPlan } from './plan.js';
import { boxOf } from './ground.js';
import { BIG, RIDE } from './landmarks.js';
import { geometry } from './geo.js';
import { createMaterials, layerTexture, signTexture, glowTexture, lightMaterials, mirrorSky } from './material.js';
import { createArena, createBatch } from '../tokyo/arena.js';
import { createFountains } from '../fountains.js';

const hyp = Math.hypot, SHORE = COAST ? await import('../coast/index.js') : null;      // T-052, ?coast=1
export const REACH = { load: 900, unload: 1150, bodies: 46, hysteresis: 12, maxBodies: 40, sliceMs: 3 };
// By profile: near form, middle form, near form of landmarks, far form (metres); vertices of the buffer.
export const LEVELS = { PHONE_LOW: [44, 130, 60, 320, 920e3], PHONE_MED: [84, 210, 100, 560, 1800e3], TABLET: [84, 210, 100, 560, 1800e3], IGPU: [84, 210, 100, 560, 1800e3], DESKTOP: [90, 280, 130, 760, 2350e3] };
const AHEAD = [0, 60, 30, 15], HOLD = [0, 40, 24, 14];      // metres: loaded this much earlier than shown, dropped this much later
// Streets, houses, parks and the beach for the small map.
export function mapLayer() {
    const S = [], p = loadPlan(false); for (const s of streets) { const n = Math.max(1, Math.round(s.len / 24)); let a = along(s, 0); for (let i = 1; i <= n; i++) { const b = along(s, s.len * i / n); S.push([a.x, a.z, b.x, b.z, halfAt(s, s.len * i / n) * 0.8, 0, 0]); a = b; } }
    const mid = o => [o.x - Math.sin(o.ry) * o.d / 2, o.z - Math.cos(o.ry) * o.d / 2, o.ry, o.w, o.d];
    return { streets: S, bulbR: 0, greens: PARKS.flatMap(q => [0, 0.785].map(a => [q.x, q.z, a, q.r * 1.7, q.r * 1.7])), buildings: p.houses.filter(h => h.w * h.d > 90).map(mid), water: { colour: [226, 206, 160], box: [REGION[0], REGION[2], REGION[1], REGION[3]], inside: (x, z) => onSand(x, z) && inside(x, z) } };
}

export function installWest({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, water = null, player = null, game = null, shores = null }) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', size = low ? 128 : 256, [NEAR, MID, MARKS, FAR, ROOM] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', slices: [], planMs: 0, loadMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, pending: 0, overflow: 0, triangles: 0, uploads: 0, uploadedMB: 0, vertices: 0, peakVertices: 0, indices: 0, texture: size * 4, worker: true };
    let state = 'idle', plan = null, kit = null, kept = null, renderer = null, view = null, hemi = null, gen = 0, began = 0;

    const coast = SHORE ? SHORE.installCoast({ THREE: T, scene, profile, water, player, state: game, shores }) : null;

    // ---- jobs: on two workers (one of them paints), or here a slice per frame.
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false;
    const waiting = new Map(), here = w => { slow.push(w); };
    const stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(new URL(COAST ? '../coast/worker.js' : globalThis.__VH_EAST ? '../east/west.js' : './worker.js', import.meta.url), { type: 'module', ...(COAST && globalThis.__VH_EAST ? { name: 'east' } : {}) }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('west job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; }
            catch (_) { sorry = true; stats.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(async m => { jobs = SHORE ? { ...m.JOBS, ...(await import('../coast/jobs.js')).JOBS } : m.JOBS; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('west job', e); current = null; continue; }
            if (r.done) { current.w.done(r.value.value); current = null; }
            if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: static bodies near the player and the driven car.
    const UP = new C.Vec3(0, 1, 0);
    let bodies = [], live = new Uint8Array(0), lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN, owed = false;
    function bodyFor(i) {
        if (bodies[i]) return bodies[i];
        const s = plan.spots[i], a = s.items, body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined });
        // addShape() measures the whole body again each time: once is enough.
        body.updateMassProperties = body.updateBoundingRadius = () => {};
        for (let k = 0; k < a.length; k += 7) body.addShape(new C.Box(new C.Vec3(a[k + 3], a[k + 4], a[k + 5])), new C.Vec3(a[k] - s.x, a[k + 1], a[k + 2] - s.z), a[k + 6] ? new C.Quaternion().setFromAxisAngle(UP, a[k + 6]) : undefined);
        delete body.updateMassProperties; delete body.updateBoundingRadius; body.updateMassProperties(); body.updateBoundingRadius();
        body.position.set(s.x, 0, s.z); body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position); body.aabbNeedsUpdate = true;
        body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 };
        body.westIndex = i; stats.bodiesMade++;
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
                const s = plan.spots[i], d = Math.min(hyp(s.x - x, s.z - z), hyp(s.x - u, s.z - v)) - s.r;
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

    // ---- loading
    // What runs between two yields of steps() is one slice of the main thread.
    let step = '';
    const spent = (ms, name) => { stats.slices.push(ms); if (stats.slices.length > 4000) stats.slices.splice(0, 2000); if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = name; } };
    async function build() {
        const mine = ++gen, it = steps();
        for (let v; ;) {
            const t0 = performance.now(), r = it.next(v); spent(performance.now() - t0, step);
            if (r.done) return;
            v = await (r.value || new Promise(next => setTimeout(next, 4)));
            if (mine !== gen) return;
        }
    }
    const thing = (kind, id, o) => ({ kind, id, part: [null, null, null, null], asked: 0, form: 0, d: 1e9, ...o });      // part: horizon, far, middle, near
    function* steps() {
        state = 'loading'; began = performance.now();
        const pictures = Promise.all([job('layers', { size }, 1), job('signs', { size: size * 2 }, 1), job('glow', { size: low ? 384 : 512 }, 1)]);
        step = 'plan'; plan = yield job('plan');
        bodies = new Array(plan.spots.length).fill(null); live = new Uint8Array(plan.spots.length); stats.planMs = plan.planMs; lastX = NaN;
        setBasins(plan.basins); setFloors(plan.floors);
        const data = yield job('water', { low }); step = 'materials';
        const mats = kept || (kept = createMaterials(T, true, low, BIG)), S = mats.shared;
        const group = new T.Group(); group.name = 'W2 west'; group.matrixAutoUpdate = false;
        kit = { group, mats, texture: null, signs: null, glow: null, arena: null, solid: null, leaf: null, ghost: null, shade: null, wheel: null, fountains: null, squares: [], houses: [], marks: [], far: [], farAsked: 0, farLeft: 0, done: [], x: NaN, z: NaN, open: false, compiled: false, wants: [] };
        step = 'squares'; yield;
        const H = plan.houses;
        for (let i = 0; i < H.length / 7; i++) { const k = i * 7; kit.houses.push(thing('house', i, { x: H[k], z: H[k + 1], hx: H[k + 2], hz: H[k + 3], c: Math.cos(H[k + 4]), s: Math.sin(H[k + 4]), y: H[k + 5], top: H[k + 5] + H[k + 6], r: hyp(H[k + 2], H[k + 3], H[k + 6] / 2) + 2, runs: null })); }
        yield;
        const at = new Map(); for (const i of plan.cells) { const box = boxOf(i), q = thing('cell', i, { box, x: (box[0] + box[2]) / 2, z: (box[1] + box[3]) / 2, low: plan.low[i] - 4, hill: plan.hill[i] + 13, top: plan.top[i], houses: [], cut: null, empty: false }); at.set(i, q); kit.squares.push(q); }
        kit.houses.forEach((h, i) => at.get(plan.home[i])?.houses.push(h));
        plan.units.forEach((u, i) => kit.marks.push(thing('unit', i, { x: u.x, z: u.z, y: u.y, r: u.r, top: u.y + u.h, far: u.far, name: u.id })));
        step = 'fountains'; yield;
        kit.fountains = createFountains(T, { shared: S, features: plan.features, data, low, name: 'west', order: -1, kept: mats.water ||= {} });
        S.uTime = kit.fountains.time; for (const m of [mats.solid, mats.leaf, mats.wheel]) m.uniforms.uTime = kit.fountains.time;
        for (const m of kit.fountains.meshes) { m.visible = false; m.updateMatrixWorld(true); group.add(m); }
        yield; const [layers, signs, glow] = yield pictures; step = 'textures'; const sharp = device === 'DESKTOP' ? 8 : low ? 1 : device === 'PHONE' ? 2 : 4;
        kit.texture = layerTexture(T, layers, size, sharp); S.uLayers.value = kit.texture; kit.signs = signTexture(T, signs, size * 2, sharp); S.uSigns.value = kit.signs; kit.glow = glowTexture(T, glow.data, Math.sqrt(glow.data.length / 4)); S.uGlow.value = kit.glow; S.uGlowAt.value.set(...glow.at); coast?.load(job, mats);
        yield; step = 'wheel'; kit.wheel = [];
        const spin = mats.ride ||= mats.wheel.clone(); spin.uniforms = mats.wheel.uniforms; spin.name = 'W2 west carousel'; spin.vertexShader = mats.wheel.vertexShader.replace('uTime * 0.035 + uTurn', 'uTime * 0.42').replace('if ( k == uHide ) at = vec3( 0.0 );', '');
        for (const [near, ride] of [[true, 0], [false, 0], [true, 1]]) { const p = yield job('wheel', { near: near && !low, ride }), m = new T.Mesh(geometry(T, p, new T.Sphere(new T.Vector3(), 32)), ride ? spin : mats.wheel); m.name = ride ? 'W2 west carousel' : 'W2 west wheel'; m.matrixAutoUpdate = false; const u = kit.marks.find(q => q.name === 'pier end'), y = plan.units.find(q => q.id === 'pier end').deck; void u; if (ride) { m.position.set(RIDE.x, y, RIDE.z); m.rotation.x = -Math.PI / 2; } else { m.position.set(BIG.x, y + BIG.hub, BIG.z); m.rotation.y = BIG.ry; } m.updateMatrix(); m.updateMatrixWorld(true); m.visible = false; m.raycast = () => {}; m.renderOrder = -4; for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) a.onUpload(function () { this.array = null; }); kit.wheel.push(m); group.add(m); }
        // The far form of everything: nearest first (see sweep()).
        const from = view ? view.position : { x: lastX === lastX ? lastX : SPAWN[0], z: lastZ === lastZ ? lastZ : SPAWN[1] };
        kit.far = [...kit.marks, ...kit.squares].map(q => [hyp(q.x - from.x, q.z - from.z), q]).sort((a, b) => a[0] - b[0]).map(p => p[1]); kit.farLeft = kit.far.length;
        state = 'ready'; stats.builds++;
    }
    // The buffer needs the renderer: made at the first frame that has one.
    function open() {
        const gl = renderer.getContext(), M = kit.mats; kit.arena = createArena(T, gl, ROOM, Math.round(ROOM * 1.56)); const g = kit.arena.geometry;
        kit.solid = createBatch(T, g, M.solid, 'solid', 4096); kit.leaf = createBatch(T, g, M.leaf, 'leaf', 2048);
        kit.solid.receiveShadow = kit.leaf.receiveShadow = true; kit.solid.renderOrder = -6; kit.leaf.renderOrder = -5;
        // Casters: in the shadow map only; in the picture itself their lists are empty.
        const ghost = M.ghost ||= new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
        const caster = (name, depth) => { const m = createBatch(T, g, ghost, name, 1024); m.castShadow = true; m.customDepthMaterial = depth; m.renderOrder = -7; m.onBeforeShadow = () => { m._multiDrawCount = m.ranges; }; m.onBeforeRender = () => { m._multiDrawCount = 0; }; m.ranges = 0; return m; };
        kit.ghost = caster('shade', M.depth); if (!low) kit.shade = caster('leaf shade', M.leafDepth);
        for (const m of [kit.solid, kit.leaf, kit.ghost, kit.shade]) if (m) kit.group.add(m);
        kit.open = true; scene.add(kit.group);
        if (renderer.compile) renderer.compile(kit.group, view, scene);
    }
    const linked = () => { for (const m of [kit.mats.solid, kit.mats.leaf, kit.mats.wheel, kit.mats.ride, ...kit.fountains.materials]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- forms: which are wanted, asked for, put into the buffer, let go
    const outside = (q, x, y, z) => {      // metres from the eye to the thing
        const up = Math.max(0, y - q.top); let dx, dz;
        if (q.kind === 'house') { const a = x - q.x, b = z - q.z; dx = Math.max(0, Math.abs(a * q.c - b * q.s) - q.hx); dz = Math.max(0, Math.abs(a * q.s + b * q.c) - q.hz); }
        else if (q.kind === 'cell') { dx = Math.max(q.box[0] - x, 0, x - q.box[2]); dz = Math.max(q.box[1] - z, 0, z - q.box[3]); }
        else return hyp(Math.max(0, hyp(x - q.x, z - q.z) - q.r), up);
        return Math.sqrt(dx * dx + dz * dz + up * up) * (kit.ease || 1);
    };
    const reachOf = (q, f) => f === 3 ? q.kind === 'unit' ? MARKS : NEAR : f === 2 ? q.kind === 'unit' ? MID * 1.5 : MID : q.kind === 'cell' ? FAR : -1e3;
    function release(q, f) { const p = q.part[f]; if (!p) return; kit.arena.drop(p[0]); kit.arena.drop(p[1]); q.part[f] = null; if (q.form === f) q.form = 0; }
    function arrive(q, f, v) {
        const a = kit.arena.put(v.a), b = a && kit.arena.put(v.b);
        if (!a || !b) { if (a) kit.arena.drop(a); return false; }
        q.part[f] = [a, b]; stats.uploads++; stats.uploadedMB += (v.a.data.byteLength + v.b.data.byteLength) / 1048576;
        if (f === 0 && q.kind === 'cell') q.empty = !v.a.m && !v.b.m;
        if (f === 1) { // runs of the houses in the merged far form
            const R = v.runs; q.cut = [R.length ? R[1] : v.a.m, R.length ? R[2] : v.b.m]; for (let i = 0; i < R.length; i += 3) { const h = kit.houses[R[i]]; h.runs = [a.i + R[i + 1], (i + 3 < R.length ? R[i + 4] : v.a.m) - R[i + 1], b.i + R[i + 2], (i + 3 < R.length ? R[i + 5] : v.b.m) - R[i + 2]]; }
        }
        return true;
    }
    // No room: what is only kept in case somebody turns back goes at once, and until the player has moved on nothing is
    // fetched ahead (or the same blocks would come and go for ever).
    let slack = 1, tightAt = [0, 0]; const ahead = f => AHEAD[f] * slack, last = f => AHEAD[f] * slack + (slack ? HOLD[f] : 3);
    function tidy() { let n = 0; slack = 0; tightAt = [seen[0], seen[1]]; stats.tight = (stats.tight || 0) + 1; const go = q => { for (const f of [3, 2, 1]) if (q.part[f] && q.d > reachOf(q, f) + 3) { release(q, f); n++; } }; for (const q of kit.squares) { go(q); q.houses.forEach(go); } kit.marks.forEach(go); return n; }
    const seen = [0, 0]; let busy = 0, turn = 0;      // the pictures are painted by now: both workers build
    function ask(q, f) { const mine = gen; busy++; if (f) q.asked |= 1 << f; turn ^= 1; job(f < 2 && q.kind === 'cell' ? 'far' : q.kind, { id: q.id, lod: q.kind === 'unit' && f === 0 ? 0 : f - 1 }, turn).then(v => { if (mine !== gen) return; busy--; kit.done.push([q, f, v]); }); }
    function sweep(x, y, z, fx, fz) {
        // Far forms first, but what is close to the eye goes between them.
        seen[0] = x; seen[1] = z; if (!slack && Math.hypot(x - tightAt[0], z - tightAt[1]) > 40) slack = 1;
        const W = kit.wants; W.length = 0; let pending = kit.farLeft + kit.done.length;
        const consider = q => {
            const d = q.d = outside(q, x, y, z);
            for (let f = q.kind === 'cell' ? 1 : 2; f < 4; f++) {
                const r = reachOf(q, f);
                if (q.part[f]) { if (d > r + last(f)) release(q, f); }
                else if (d < r + ahead(f) && !(q.asked & 1 << f) && !(q.asked & 8)) { const side = (q.x - x) * fx + (q.z - z) * fz < -8 ? 1.5 : 1; W.push([f === 3 ? (d + 6) * side : f === 2 ? (d + 14) * 0.42 * side : (d + 20) * 0.2 * side, q, f]); if (d < r) pending++; }
            }
        };
        const far = MID + AHEAD[2] + HOLD[2] + 50, rim = FAR + AHEAD[1] + HOLD[1] + 50; for (const q of kit.squares) { if (!q.part[0] || q.empty) continue; const ax = Math.abs(q.x - x), az = Math.abs(q.z - z); if (ax > rim + 32 || az > rim + 32) { if (q.part[1]) release(q, 1); if (!q.warm) continue; } if (ax > far + 32 || az > far + 32) { if (q.warm) { q.warm = false; for (const f of [2, 3]) { release(q, f); for (const h of q.houses) release(h, f); } } if (ax <= rim + 32 && az <= rim + 32) consider(q); continue; } q.warm = true; consider(q); for (const h of q.houses) consider(h); }
        for (const u of kit.marks) if (u.part[0]) consider(u);
        const room = (stats.ready ? 10 : 72) - busy - kit.done.length; if (room > 0) {
            const close = W.length ? W.sort((a, b) => a[0] - b[0]) : W; let i = 0, n = room;
            while (n > 0 && i < close.length && (close[i][0] < 60 || !kit.far.length)) { ask(close[i][1], close[i][2]); i++; n--; }
            while (n > 0 && kit.far.length) { ask(kit.far.shift(), 0); n--; }
        }
        stats.pending = pending + busy;
    }
    // Finished blocks go to the GPU, a few a frame.
    function upload(ms) {
        const t0 = performance.now(); let sent = 0;
        while (kit.done.length && (sent === 0 || performance.now() - t0 < ms && sent < (stats.ready ? 1.2e6 : 3e6))) {
            const [q, f, v] = kit.done.shift(); q.asked &= ~(1 << f); if (f && q.d > reachOf(q, f) + last(f)) continue;
            if (!arrive(q, f, v) && !(tidy() && arrive(q, f, v))) { stats.overflow++; q.asked |= 8; setTimeout(() => { q.asked &= ~8; }, 3000); if (f === 0) kit.done.push([q, f, v]); if (f === 0) break; continue; }
            if (f === 0 && --kit.farLeft === 0) { stats.loadMs = performance.now() - began; }
            sent += v.a.data.byteLength + v.b.data.byteLength;
        }
        stats.vertices = kit.arena.V.used; stats.indices = kit.arena.I.used; stats.peakVertices = Math.max(stats.peakVertices, stats.vertices);
    }

    // ---- the lists of a frame
    const planes = new Float32Array(24), matrix = new T.Matrix4();
    function frustum(camera) { const m = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, r = i >> 1; let a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r]; const l = Math.hypot(a, b, c) || 1; planes[i * 4] = a / l; planes[i * 4 + 1] = b / l; planes[i * 4 + 2] = c / l; planes[i * 4 + 3] = d / l; } }
    const seesBall = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < -r) return false; return true; };
    const seesBox = (x0, x1, y0, y1, z0, z1) => { for (let i = 0; i < 24; i += 4) if (planes[i] * (planes[i] > 0 ? x1 : x0) + planes[i + 1] * (planes[i + 1] > 0 ? y1 : y0) + planes[i + 2] * (planes[i + 2] > 0 ? z1 : z0) + planes[i + 3] < 0) return false; return true; };
    // The form shown: the finest that is there and wanted; a step back only a little farther out than the step forward.
    function formOf(q, d) { for (let f = 3; f > 1; f--) if (q.part[f] && d < reachOf(q, f) + (q.form === f ? 4 : 0)) return q.form = f; return q.form = 0; }
    const put = (p, d) => { kit.solid.add(p[0].i, p[0].m, d); kit.leaf.add(p[1].i, p[1].m, d); };
    function lists(eye) {
        const { solid, leaf, ghost, shade } = kit, { x, y, z } = eye; solid.begin(); leaf.begin(); let shown = 0;
        for (const q of kit.squares) {
            const sky = q.part[0], far = q.part[1]; if (!sky || q.empty) continue; const d = outside(q, x, y, z);
            // Trees and signs stand out a little beyond the square; towers rise from it.
            if (!seesBox(q.box[0] - 12, q.box[2] + 12, q.low, q.top, q.box[1] - 12, q.box[3] + 12)) { if (d > MID + 50) continue; q.form = d < NEAR ? q.form : 0; continue; }
            shown++; if (!far || d > FAR + (q.wide ? 6 : 0)) { q.wide = false; put(sky, d); continue; } q.wide = true;
            if (d > MID + 6) { q.form = 0; put(far, d); continue; }
            if (seesBox(q.box[0] - 6, q.box[2] + 6, q.low, q.hill, q.box[1] - 6, q.box[3] + 6)) { const f = formOf(q, d); if (f) put(q.part[f], d); else { solid.add(far[0].i, q.cut[0], d); leaf.add(far[1].i, q.cut[1], d); } }
            for (const h of q.houses) { if (!seesBall(h.x, (h.y + h.top) / 2, h.z, h.r)) continue; const e = outside(h, x, y, z), f = formOf(h, e); if (f) put(h.part[f], e); else { solid.add(h.runs[0], h.runs[1], e); leaf.add(h.runs[2], h.runs[3], e); } }
        }
        for (const u of kit.marks) { if (!u.part[0] || !seesBall(u.x, (u.y + u.top) / 2, u.z, hyp(u.r, (u.top - u.y) / 2) + 3)) continue; const d = outside(u, x, y, z); put(u.part[formOf(u, d)], d); }
        solid.end(); leaf.end(); solid.visible = solid._multiDrawCount > 0; leaf.visible = leaf._multiDrawCount > 0;
        // Casters round the light's target, in the far form.
        ghost.begin(); if (shade) shade.begin();
        const on = sunLight && sunLight.castShadow && sunLight.visible && sunVector && sunVector.y > 0.02;
        if (on) {
            const s = sunLight.shadow.camera, half = s.right || 70, tx = sunLight.target.position.x, tz = sunLight.target.position.z, l = hyp(sunVector.x, sunVector.z) || 1, cot = Math.min(8, l / Math.max(0.05, sunVector.y)), ux = sunVector.x / l, uz = sunVector.z / l;
            const casts = (cx, cz, r, high) => { const dx = cx - tx, dz = cz - tz, a = dx * ux + dz * uz, b = Math.abs(dx * uz - dz * ux); return b < half * 1.1 + r && a > -half * 1.45 - r && a < half * 1.45 + r + Math.min(high * cot, 320); };
            for (const q of kit.squares) { const base = q.part[1]; if (!base || q.empty || !casts(q.x, q.z, 46, q.top)) continue; for (const h of q.houses) if (casts(h.x, h.z, hyp(h.hx, h.hz), h.top)) ghost.add(h.runs[0], h.runs[1], 0); const p = q.part[3] || q.part[2]; if (shade && casts(q.x, q.z, 46, 10)) { if (p) shade.add(p[1].i, p[1].m, 0); } }
            for (const u of kit.marks) if (u.part[0] && casts(u.x, u.z, u.r, u.top)) { const p = u.part[2] || u.part[0]; ghost.add(p[0].i, p[0].m, 0); if (shade) shade.add(p[1].i, p[1].m, 0); }
        }
        ghost.end(false); ghost.ranges = ghost._multiDrawCount; ghost.visible = ghost.ranges > 0; if (shade) { shade.end(false); shade.ranges = shade._multiDrawCount; shade.visible = shade.ranges > 0; }
        const w = hyp(BIG.x - x, BIG.z - z), turning = kit.marks.find(u => u.name === 'pier end')?.part[0]; kit.wheel[2].visible = !!turning && w < 130; kit.wheel[0].visible = !!turning && w < 160; kit.wheel[1].visible = !!turning && w >= 160;
        stats.triangles = solid.triangles + leaf.triangles; stats.shown = shown; stats.ranges = solid._multiDrawCount + leaf._multiDrawCount;
    }

    // The names of places are in the text table of index.html, which has none for this city yet. A label that is no key
    // is shown as it is; the button and the title of the travel menu also follow a change of language.
    const ICON = '\u{1F3A1}', cityName = () => globalThis.document?.documentElement.lang === 'en' ? 'Golden Shore' : '金岸城';
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const name = () => {
            const text = cityName(), title = document.getElementById('wm-sel-name');
            for (const el of [document.querySelector('[data-map-location="WEST"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text;
        }, watch = new MutationObserver(name);
        for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
    }

    function dispose() {
        coast?.drop(); gen++; waiting.clear(); slow = []; current = null; busy = 0;
        stop(); if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetCity(); });
        if (kit) {
            scene.remove(kit.group); for (const m of kit.wheel || []) m.geometry.dispose();
            kit.arena?.dispose(); kit.fountains?.dispose(); kit.texture?.dispose(); kit.signs?.dispose(); kit.glow?.dispose();
            if (kept) kept.shared.uLayers.value = kept.shared.uSigns.value = kept.shared.uGlow.value = null;
            kit = null;
        }
        dropSolids(); plan = null; setBasins([]); setFloors(null);
        if (state !== 'idle') stats.disposals++;
        state = 'idle'; stats.ready = false; stats.pending = stats.triangles = stats.vertices = stats.indices = 0;
    }
    const away = (x, z) => hyp(Math.max(REGION[0] - x, 0, x - REGION[2]), Math.max(REGION[1] - z, 0, z - REGION[3]));
    let loading = null;
    const start = () => build().catch(e => { console.error('west', e); });
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v));
        if (d > REACH.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs);
        if (plan) solids(x, z, u, v, force);
        coast?.update(dt);
        if (kit?.fountains) {
            kit.fountains.tick(dt);
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            if (sky) mirrorSky(kit.mats.shared, sky);
        }
        if (kit && state === 'ready' && renderer) {
            if (!kit.open) open();
            else if (kit.compiled || linked()) {
                kit.compiled = true; const eye = view.position, e = view.matrixWorld.elements;
                upload(stats.ready ? 1.6 : 4); sweep(eye.x, eye.y, eye.z, -e[8], -e[10]);
                if (!kit.farLeft) { for (const m of kit.fountains.meshes) m.visible = true; kit.fountains.update(eye.x, eye.z, force); if (!stats.pending) stats.ready = true; }
            }
        }
        const ms = performance.now() - t0; if (!force) spent(ms, state);
    }
    // Before a frame is drawn, with the final camera.
    function attach(r, camera) {
        renderer = r; view = camera; coast?.attach(r, camera, kit?.compiled);
        if (!kit?.open || !kit.compiled) return;
        camera.updateMatrixWorld(); frustum(camera); const t0 = performance.now(); lists(camera.position); stats.listMs = performance.now() - t0;
    }
    // The follow camera stops in front of the first house between it and the player.
    function clampCamera(p, sx, sy, sz) {
        if (!plan) return false;
        const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz, S = plan.shields; let best = 1;
        if (dx * dx + dy * dy + dz * dz > 900) return false;
        for (let k = 0; k < S.length; k += 17) {
            if ((S[k] - sx) ** 2 + (S[k + 1] - sz) ** 2 > (S[k + 2] + 32) ** 2) continue;
            for (let q = 0; q < 3; q++) {
                const pad = q === 0 ? 0.45 : q === 1 ? 0.2 : 0.05; let a = 0, b = 1, out = sy < S[k + 3] || sy > S[k + 4], hit = true;
                if (Math.abs(dy) < 1e-6) { if (out) hit = false; } else { const u = (S[k + 3] - sy) / dy, v = (S[k + 4] - sy) / dy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
                for (let i = k + 5; i < k + 17 && hit; i += 3) { const s = S[i] * sx + S[i + 1] * sz - S[i + 2] - pad, e = S[i] * dx + S[i + 1] * dz; if (s > 0) out = true; if (Math.abs(e) < 1e-6) { if (s > 0) hit = false; } else if (e < 0) a = Math.max(a, -s / e); else b = Math.min(b, -s / e); }
                if (!out) continue;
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
        ...(coast ? { coast } : {}), stats, update, attach, dispose, clampCamera, map: mapLayer(), spawn: SPAWN, icon: ICON, get label() { return cityName(); }, REACH, levels: [NEAR, MID, MARKS, FAR, ROOM],
        people: () => job('people'),
        load: () => { if (state === 'idle') loading = start(); return loading; },
        // Tests: the plan and all materials are there.
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        get settled() { return stats.ready && !stats.pending && (!coast || coast.stats.ready); }, get state() { return state; }, get plan() { return plan; }, get group() { return kit?.group; }, get kit() { return kit; }, get fountains() { return kit?.fountains; },
        get spots() { return plan?.spots; }, get liveSet() { return live; }, liveBodies: () => bodies.filter((b, i) => live[i])
    };
}
