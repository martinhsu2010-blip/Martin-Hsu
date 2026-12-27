// T-051: Palm Harbour as a streamed instance, loaded by ../index.js only with ?east=1. After ../westcoast/index.js: horizon, far,
// middle and near forms in one buffer (../tokyo/arena.js), two draw calls for what is solid and what is cut out, planning and
// geometry in worker.js or in slices here. The pictures of walls and signs are Golden Shore's own, which is always loaded when
// this district is (its reach is larger): no texture of them twice.
import { PARKS, NAMES } from './data.js';
import { streets, halfAt, along, nearest } from './net.js';
import { BOX, inside, depthIn, setBasins, setFloors, SPAWN, REGION } from './land.js';
import { loadPlan } from './plan.js';
import { boxOf } from './ground.js';
import { createMaterials, glowTexture, lightMaterials, mirrorSky } from '../westcoast/material.js';
import { createArena, createBatch } from '../tokyo/arena.js';
import { createFountains } from '../fountains.js';

const hyp = Math.hypot, named = M => { for (const m of Object.values(M)) if (m?.isMaterial) m.name = m.name.replace('W2 west', 'W2 east'); return M; };
export const REACH = { load: 640, unload: 760, bodies: 46, hysteresis: 12, maxBodies: 40, sliceMs: 3 };
// By profile: near form, middle form, far form (metres); vertices of the buffer.
export const LEVELS = { PHONE_LOW: [8, 24, 90, 520e3], PHONE_MED: [62, 150, 520, 1250e3], TABLET: [66, 165, 520, 1350e3], IGPU: [66, 165, 520, 1350e3], DESKTOP: [90, 260, 700, 1900e3] };
// From outside of the district its forms get simpler within these metres of the line: a neighbour sees it, but pays little.
const RIM = [10, 70];
const AHEAD = [0, 60, 30, 15], HOLD = [0, 40, 24, 14];      // metres: loaded this much earlier than shown, dropped this much later
// Streets, houses, parks and the beach for the small map.
export function mapLayer() {
    const S = [], p = loadPlan(false); for (const s of streets) { const n = Math.max(1, Math.round((s.len - s.skip) / 24)); let a = along(s, s.skip); for (let i = 1; i <= n; i++) { const q = s.skip + (s.len - s.skip) * i / n, b = along(s, q); S.push([a.x, a.z, b.x, b.z, halfAt(s, q) * 0.8, 0, 0]); a = b; } }
    return { streets: S, bulbR: 0, greens: PARKS.flatMap(q => [0, 0.785].map(a => [q.x, q.z, a, q.r * 1.7, q.r * 1.7])), buildings: p.houses.map(o => [o.x - Math.sin(o.ry) * o.d / 2, o.z - Math.cos(o.ry) * o.d / 2, o.ry, o.w, o.d]) };
}
const english = () => globalThis.document?.documentElement.lang === 'en';
// Name of the street one is in, for the display: a text of its own, no key of the table in index.html.
export function streetAt(x, z) { if (!inside(x, z)) return null; let best = null, d = 1e9; for (const s of streets) { const n = nearest(s, x, z), e = n.d - s.half; if (e < d) { d = e; best = s; } } const k = english() ? 0 : 1, town = ['Palm Harbour', '棕櫚港'][k]; return d < 9 ? town + (k ? '・' : ' · ') + NAMES[best.id][k] : town; }

export function installEast({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, pictures = () => null }) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', [NEAR, MID, FAR, ROOM] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', slices: [], planMs: 0, loadMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, pending: 0, overflow: 0, triangles: 0, uploads: 0, uploadedMB: 0, vertices: 0, peakVertices: 0, indices: 0, worker: true };
    let pics = null, state = 'idle', plan = null, kit = null, kept = null, renderer = null, view = null, hemi = null, gen = 0, began = 0;

    // ---- jobs: on two workers (one of them paints), or here a slice per frame.
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false;
    const waiting = new Map(), here = w => { slow.push(w); };
    const stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('east job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; }
            catch (_) { sorry = true; stats.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { jobs = m.JOBS; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('east job', e); current = null; continue; }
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
        body.eastIndex = i; stats.bodiesMade++;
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
        const lights = job('glow', { size: low ? 256 : 512 }, 1);
        step = 'plan'; plan = yield job('plan');
        bodies = new Array(plan.spots.length).fill(null); live = new Uint8Array(plan.spots.length); stats.planMs = plan.planMs; lastX = NaN;
        setBasins(plan.basins); setFloors(plan.floors);
        const data = yield job('water', { low }); step = 'materials';
        const mats = kept || (kept = named(createMaterials(T, true, low, null))), S = mats.shared;
        const group = new T.Group(); group.name = 'W2 east'; group.matrixAutoUpdate = false;
        kit = { group, mats, texture: null, signs: null, glow: null, arena: null, solid: null, leaf: null, ghost: null, shade: null, fountains: null, squares: [], houses: [], far: [], farAsked: 0, farLeft: 0, done: [], x: NaN, z: NaN, open: false, compiled: false, wants: [] };
        step = 'squares'; yield;
        const H = plan.houses;
        for (let i = 0; i < H.length / 7; i++) { const k = i * 7; kit.houses.push(thing('house', i, { x: H[k], z: H[k + 1], hx: H[k + 2], hz: H[k + 3], c: Math.cos(H[k + 4]), s: Math.sin(H[k + 4]), y: H[k + 5], top: H[k + 5] + H[k + 6], r: hyp(H[k + 2], H[k + 3], H[k + 6] / 2) + 2, runs: null })); }
        yield;
        const at = new Map(); for (const i of plan.cells) { const box = boxOf(i), q = thing('cell', i, { box, x: (box[0] + box[2]) / 2, z: (box[1] + box[3]) / 2, low: plan.low[i] - 4, hill: plan.hill[i] + 13, top: plan.top[i], houses: [], cut: null, empty: false }); at.set(i, q); kit.squares.push(q); }
        kit.houses.forEach((h, i) => at.get(plan.home[i])?.houses.push(h));
        step = 'fountains'; yield;
        kit.fountains = createFountains(T, { shared: S, features: plan.features, data, low, name: 'east', order: -1, kept: mats.water ||= {} });
        S.uTime = kit.fountains.time; for (const m of [mats.solid, mats.leaf]) m.uniforms.uTime = kit.fountains.time;
        for (const m of kit.fountains.meshes) { m.visible = false; m.updateMatrixWorld(true); group.add(m); }
        yield; const glow = yield lights; step = 'textures'; kit.glow = glowTexture(T, glow.data, Math.sqrt(glow.data.length / 4)); S.uGlow.value = kit.glow; S.uGlowAt.value.set(...glow.at); yield;
        // The far form of everything: nearest first (see sweep()).
        const from = view ? view.position : { x: lastX === lastX ? lastX : SPAWN[0], z: lastZ === lastZ ? lastZ : SPAWN[1] };
        kit.far = kit.squares.map(q => [hyp(q.x - from.x, q.z - from.z), q]).sort((a, b) => a[0] - b[0]).map(p => p[1]); kit.farLeft = kit.far.length;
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
    const linked = () => { for (const m of [kit.mats.solid, kit.mats.leaf, ...kit.fountains.materials]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- forms: which are wanted, asked for, put into the buffer, let go
    const outside = (q, x, y, z) => {      // metres from the eye to the thing
        const up = Math.max(0, y - q.top); let dx, dz;
        if (q.kind === 'house') { const a = x - q.x, b = z - q.z; dx = Math.max(0, Math.abs(a * q.c - b * q.s) - q.hx); dz = Math.max(0, Math.abs(a * q.s + b * q.c) - q.hz); }
        else { dx = Math.max(q.box[0] - x, 0, x - q.box[2]); dz = Math.max(q.box[1] - z, 0, z - q.box[3]); }
        return Math.sqrt(dx * dx + dz * dz + up * up);
    };
    // On a small phone Golden Shore's houses change to their simple forms sooner while the eye is in this district.
    let near = NEAR, mid = MID, wide = FAR; const view0 = (x, z) => { const k = Math.max(0, Math.min(1, 1 - (-depthIn(x, z) - RIM[0]) / (RIM[1] - RIM[0]))), e = k * k * (3 - 2 * k); near = NEAR * e; if (low) { const w = pictures(); if (w) w.ease = 1 + 3 * e; } mid = Math.min(MID, 45) + (MID - Math.min(MID, 45)) * e; wide = Math.min(FAR, 210) + (FAR - Math.min(FAR, 210)) * e; };
    const reachOf = (q, f) => f === 3 ? low && q.kind === 'house' ? near / 3 : near : f === 2 ? mid : q.kind === 'cell' ? wide : -1e3;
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
    function tidy() { let n = 0; slack = 0; tightAt = [seen[0], seen[1]]; stats.tight = (stats.tight || 0) + 1; const go = q => { for (const f of [3, 2, 1]) if (q.part[f] && q.d > reachOf(q, f) + 3) { release(q, f); n++; } }; for (const q of kit.squares) { go(q); q.houses.forEach(go); } return n; }
    const seen = [0, 0]; let busy = 0, turn = 0;      // the pictures are painted by now: both workers build
    function ask(q, f) { const mine = gen; busy++; if (f) q.asked |= 1 << f; turn ^= 1; job(f < 2 && q.kind === 'cell' ? 'far' : q.kind, { id: q.id, lod: f - 1 }, turn).then(v => { if (mine !== gen) return; busy--; kit.done.push([q, f, v]); }); }
    function sweep(x, y, z, fx, fz) {
        view0(x, z);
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
            if (!seesBox(q.box[0] - 12, q.box[2] + 12, q.low, q.top, q.box[1] - 12, q.box[3] + 12)) { if (d > mid + 50) continue; q.form = d < near ? q.form : 0; continue; }
            shown++; if (!far || d > wide + (q.wide ? 6 : 0)) { q.wide = false; put(sky, d); continue; } q.wide = true;
            if (d > mid + 6) { q.form = 0; put(far, d); continue; }
            if (seesBox(q.box[0] - 6, q.box[2] + 6, q.low, q.hill, q.box[1] - 6, q.box[3] + 6)) { const f = formOf(q, d); if (f) put(q.part[f], d); else { solid.add(far[0].i, q.cut[0], d); leaf.add(far[1].i, q.cut[1], d); } }
            for (const h of q.houses) { if (!seesBall(h.x, (h.y + h.top) / 2, h.z, h.r)) continue; const e = outside(h, x, y, z), f = formOf(h, e); if (f) put(h.part[f], e); else { solid.add(h.runs[0], h.runs[1], e); leaf.add(h.runs[2], h.runs[3], e); } }
        }
        solid.end(); leaf.end(); solid.visible = solid._multiDrawCount > 0; leaf.visible = leaf._multiDrawCount > 0;
        // Casters round the light's target, in the far form.
        ghost.begin(); if (shade) shade.begin();
        const on = sunLight && sunLight.castShadow && sunLight.visible && sunVector && sunVector.y > 0.02;
        if (on) {
            const s = sunLight.shadow.camera, half = s.right || 70, tx = sunLight.target.position.x, tz = sunLight.target.position.z, l = hyp(sunVector.x, sunVector.z) || 1, cot = Math.min(8, l / Math.max(0.05, sunVector.y)), ux = sunVector.x / l, uz = sunVector.z / l;
            const casts = (cx, cz, r, high) => { const dx = cx - tx, dz = cz - tz, a = dx * ux + dz * uz, b = Math.abs(dx * uz - dz * ux); return b < half * 1.1 + r && a > -half * 1.45 - r && a < half * 1.45 + r + Math.min(high * cot, 320); };
            for (const q of kit.squares) { const base = q.part[1]; if (!base || q.empty || !casts(q.x, q.z, 46, q.top)) continue; for (const h of q.houses) if (casts(h.x, h.z, hyp(h.hx, h.hz), h.top)) ghost.add(h.runs[0], h.runs[1], 0); const p = q.part[3] || q.part[2]; if (shade && casts(q.x, q.z, 46, 10)) { if (p) shade.add(p[1].i, p[1].m, 0); } }
        }
        ghost.end(false); ghost.ranges = ghost._multiDrawCount; ghost.visible = ghost.ranges > 0; if (shade) { shade.end(false); shade.ranges = shade._multiDrawCount; shade.visible = shade.ranges > 0; }
        stats.triangles = solid.triangles + leaf.triangles; stats.shown = shown; stats.ranges = solid._multiDrawCount + leaf._multiDrawCount;
    }

    // The names of places are in the text table of index.html, which has none for this city yet. A label that is no key
    // is shown as it is; the button and the title of the travel menu also follow a change of language.
    const ICON = '\u{1F334}', cityName = () => english() ? 'Palm Harbour' : '棕櫚港';
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const name = () => {
            const text = cityName(), title = document.getElementById('wm-sel-name');
            for (const el of [document.querySelector('[data-map-location="EAST"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text;
        }, watch = new MutationObserver(name);
        for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
    }

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null; busy = 0;
        stop(); if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetCity(); });
        if (kit) {
            scene.remove(kit.group);
            kit.arena?.dispose(); kit.fountains?.dispose(); kit.glow?.dispose();
            if (kept) kept.shared.uLayers.value = kept.shared.uSigns.value = kept.shared.uGlow.value = null;
            kit = null;
        }
        dropSolids(); plan = null; setBasins([]); setFloors(null);
        if (state !== 'idle') stats.disposals++;
        state = 'idle'; stats.ready = false; pics = null; stats.pending = stats.triangles = stats.vertices = stats.indices = 0;
    }
    const away = (x, z) => hyp(Math.max(REGION[0] - x, 0, x - REGION[2]), Math.max(REGION[1] - z, 0, z - REGION[3]));
    let loading = null;
    const start = () => build().catch(e => { console.error('east', e); });
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v));
        if (d > REACH.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs);
        if (plan) solids(x, z, u, v, force);
        if (kit?.fountains) {
            kit.fountains.tick(dt);
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            if (sky) mirrorSky(kit.mats.shared, sky);
        }
        // Golden Shore's pictures come and go with that city: always the ones it shows now.
        if (kit) { const p = pictures(), S = kit.mats.shared; pics = p?.texture && p.signs ? p : null; S.uLayers.value = pics?.texture || null; S.uSigns.value = pics?.signs || null; kit.group.visible = !!pics; }
        if (kit && pics && state === 'ready' && renderer) {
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
        renderer = r; view = camera;
        if (!kit?.open || !kit.compiled || !pics) return;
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
        stats, update, attach, dispose, clampCamera, map: mapLayer(), spawn: SPAWN, icon: ICON, get label() { return cityName(); }, REACH, levels: [NEAR, MID, FAR, ROOM],
        people: () => job('people'), box: BOX, holds: (x, z, m) => x > BOX[0] - m && x < BOX[2] + m && z > BOX[1] - m && z < BOX[3] + m && depthIn(x, z) > -m,
        load: () => { if (state === 'idle') loading = start(); return loading; },
        // Tests: the plan and all materials are there.
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        get settled() { return stats.ready && !stats.pending; }, get state() { return state; }, get plan() { return plan; }, get group() { return kit?.group; }, get kit() { return kit; }, get fountains() { return kit?.fountains; },
        get spots() { return plan?.spots; }, get liveSet() { return live; }, liveBodies: () => bodies.filter((b, i) => live[i])
    };
}
