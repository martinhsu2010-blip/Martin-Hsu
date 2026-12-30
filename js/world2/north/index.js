// T-046 stage 1: the container port of the north coast with its roads, a streamed instance like the cities, loaded by ../index.js
// only with ?world=2&north=1. What must be there before (roads, land, sea) is in land.js.
//
//   far    everything as merged meshes without railings and steps; containers as bare boxes, one call for all;
//   near   cranes, gantries, ship, tug, quay edge and gates one by one within some distance; containers with frame and doors.
import { plan, PORT, CRANES, GANTRIES, GATES, MASTS, PAINT_AT } from './plan.js';
import { place, boomAt } from './cranes.js';
import { SEGMENTS } from './quay.js';
import { createMaterials } from './material.js';
import { land, state as landState, SPAWN, LADDERS, floorAt, mapLayer } from './land.js';
import { solids as roadSolids } from './roads.js';
import { blades, CELL, FIELD, PLANT } from './brush.js';
import { TAU } from './geo.js';

export const REACH = { load: 900, unload: 1150, sliceMs: 3, bodies: 16, maxBodies: 48 };
// By profile: metres from the eye to a thing below which it is drawn in its near form; size of the sheet of containers. mids: at most so many trees in
// the middle form, beyond dot metres in the simplest one; brush: metres to the last tuft of grass, metres to the end of its fine form, share of the plants.
export const LEVELS = {
    PHONE_LOW: { crane: 40, gantry: 30, ship: 45, edge: 30, gate: 35, tug: 40, box: 26, sheet: 1024, rails: 40, tree: 0, mid: 60, mids: 75, dot: 150, trees: 0.14, brush: [24, 0, 1] },
    PHONE_MED: { crane: 75, gantry: 60, ship: 90, edge: 60, gate: 60, tug: 70, box: 42, sheet: 1024, rails: 60, tree: 21, mid: 120, mids: 180, dot: 230, trees: 0.6, brush: [60, 12, 0.55] },
    TABLET: { crane: 110, gantry: 80, ship: 130, edge: 80, gate: 80, tug: 90, box: 58, sheet: 1024, rails: 90, tree: 28, mid: 160, mids: 360, dot: 300, trees: 0.7, brush: [90, 22, 1] },
    DESKTOP: { crane: 220, gantry: 140, ship: 260, edge: 140, gate: 140, tug: 160, box: 90, sheet: 2048, rails: 150, tree: 60, mid: 180, mids: 900, dot: 450, trees: 1, brush: [90, 30, 1] } };
LEVELS.IGPU = { ...LEVELS.TABLET, sheet: 2048 };
const levelOf = profile => { const p = String(profile || 'DESKTOP_HIGH'); return LEVELS[p] || LEVELS[p.replace('TABLET_LOW', 'PHONE_MED').split('_')[0]] || LEVELS.PHONE_MED; };

export function installNorth({ THREE: T, CANNON: C = null, scene, physicsWorld = null, player = null, profile, material = null, sunVector = null, bodyCap = null, worker: wanted = true }) {
    const L = levelOf(profile), low = /LOW/.test(String(profile)), phone = low || /PHONE/.test(profile), stats = { state: 'idle', builds: 0, disposals: 0, slices: [], maxSliceMs: 0, loadMs: 0, triangles: 0, shown: 0, near: 0, live: 0, peak: 0, dropped: 0, trees: 0 };
    let state = 'idle', gen = 0, kit = null, view = null, loading = null;

    // ---- jobs: in the worker, or here in slices
    let worker = null, waiting = new Map(), serial = 0, queue = [], current = null, jobs = null;
    function job(name, args) {
        if (wanted && !worker && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') try {
            worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
            worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); if (data.error) { console.error('north', data.error); w.fail(new Error(data.error)); } else w.done(data.value); };
            worker.onerror = () => { wanted = false; worker?.terminate(); worker = null; for (const w of waiting.values()) queue.push(w); waiting.clear(); };
            worker.postMessage({ state: landState() });
        } catch (e) { wanted = false; worker = null; }
        return new Promise((done, fail) => { const w = { name, args, done, fail }; if (worker) { const id = ++serial; waiting.set(id, w); worker.postMessage({ id, name, args }); } else queue.push(w); });
    }
    function slice(ms) {
        const t0 = performance.now();
        while (queue.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { jobs = m; }); } return; }
            if (!current) { const w = queue.shift(); current = { w, it: jobs.run(w.name, w.args) }; }
            let r; try { r = current.it.next(); } catch (e) { current.w.fail(e); current = null; continue; }
            if (r.done) { const w = current.w; current = null; jobs.finish(r.value).then(f => w.done(f.value), w.fail); }
            if (performance.now() - t0 > ms) return;
        }
    }
    const spent = ms => { stats.slices.push(ms); if (stats.slices.length > 4000) stats.slices.splice(0, 2000); if (ms > stats.maxSliceMs) stats.maxSliceMs = ms; };

    // ---- meshes
    const forget = function () { this.array = null; };
    function geometry(v) {
        const g = new T.BufferGeometry(), put = (name, a, n, norm) => { const b = new T.BufferAttribute(a, n, norm); b.onUpload(forget); g.setAttribute(name, b); };
        put('position', v.position, 3); if (v.normal) put('normal', v.normal, 4, true); if (v.color) put('tint', v.color, 4, true); if (v.uv) put('sheet', v.uv, 2, true); if (v.kind) put('kind', v.kind, 4); for (const k of ['form1', 'form2', 'form3']) if (v[k]) put(k, v[k], 3); if (v.skin) put('uv', v.skin, 2);
        const i = new T.BufferAttribute(v.index, 1); i.onUpload(forget); g.setIndex(i); g.userData = { all: v.index.length, bulk: v.bulk ?? v.index.length };
        g.boundingSphere = v.sphere ? new T.Sphere(new T.Vector3(v.sphere[0], v.sphere[1], v.sphere[2]), v.sphere[3]) : new T.Sphere(new T.Vector3((PORT.x0 + PORT.x1) / 2, 0, PORT.face), 1000); return g;
    }
    // Order of drawing: containers, cranes and trees, then the ground they hide, then the land and the sea of the island.
    // Railings, steps and rods cast no shadow: they are the last part of the index.
    const casts = (m, on = true) => { m.castShadow = on; m.receiveShadow = true; m.onBeforeShadow = () => { m.geometry.setDrawRange(0, m.geometry.userData.bulk); }; m.onBeforeRender = () => { m.geometry.setDrawRange(0, m.geometry.userData.all); }; return m; };
    function solid(g, matrix = null, name = '') { const m = casts(new T.Mesh(g, kit.mats.solid)); m.name = 'W2 north ' + name; m.matrixAutoUpdate = false; if (matrix) m.matrix.set(matrix[0], matrix[3], matrix[6], matrix[9], matrix[1], matrix[4], matrix[7], matrix[10], matrix[2], matrix[5], matrix[8], matrix[11], 0, 0, 0, 1); m.updateMatrixWorld(true); m.visible = false; m.renderOrder = -8; kit.group.add(m); return m; }
    // A thing in two forms: names of the near meshes and of the far one, the distance, and where it is.
    const thing = (reach, near, far) => ({ reach, near, far, box: null, on: false });

    async function build() {
        const mine = ++gen, t0 = performance.now(); state = stats.state = 'loading'; const P = plan();
        const mats = createMaterials(T, { low: phone, normals: !low, sharp: /DESKTOP|IGPU/.test(profile) ? 8 : low ? 1 : 4 }), group = new T.Group(); group.name = 'W2 north'; group.matrixAutoUpdate = false;
        kit = { mats, group, geo: {}, things: [], always: [], boxes: null, masts: null, halos: null, glow: [], x: NaN, y: NaN, z: NaN, wait: [] };
        const mineOnly = v => { if (mine !== gen) throw null; return v; };
        const shape = (name, args) => job(name, args).then(mineOnly).then(v => new Promise(next => kit.wait.push(() => { const t = performance.now(); if (v.glow?.length && !/crane|Far/.test(name)) kit.glow.push([name, v.glow]); kit.geo[name] = geometry(v); if (globalThis.__DESERT) { if (v.points) globalThis.__DESERT.settle(v.points, 5, 4.5); if (v.at) globalThis.__DESERT.settle(v.at, 4, 2.4); } if (v.points) kit.woods = v.points; if (v.at) kit.plants = { at: v.at, mark: v.mark, cells: v.cells }; if (v.lo) kit.geo[name].userData.bounds = [v.lo, v.hi]; v = null; spent(performance.now() - t); next(name); })));
        const image = (name, size) => job(name, { size }).then(mineOnly).then(v => new Promise(next => kit.wait.push(() => { mats.take(name, v); next(); })));
        // First what one sees from far away.
        const first = [image('noise'), image('signs'), image('light', low ? 512 : 1024), image('containers', L.sheet), low ? null : image('relief', L.sheet), shape('container0'), shape('base'), shape('wire'), shape('mast'), shape('asphalt'), shape('ground'), shape('over'), shape('lines'), shape('overLines'), shape('woods'), shape('treeMid'), shape('treeFar'), shape('treeDot')];
        const units = [];
        for (const c of CRANES) units.push([L.crane, [['body', place(c)], ['boom', boomAt(c)], ['own' + c.id, place(c)]], 'crane' + c.id]);
        GANTRIES.forEach((c, i) => units.push([L.gantry, [['gantry' + i]], 'gantryFar' + i])); units.push([L.ship, [['shipA'], ['shipB']], 'shipFar'], [L.tug, [['tug']], 'tugFar']);
        for (const c of GATES) units.push([L.gate, [['gate' + c.id]], 'gateFar' + c.id]); for (let i = 0; i < SEGMENTS; i++) units.push([L.edge, [['edge' + i]], 'edgeFar' + i]); units.push([L.rails, [['rails']], 'railsFar']);
        const far = units.map(u => shape(u[2])), seen = new Set(), near = [shape('container1'), shape('brush'), L.tree ? shape('tree') : null]; for (const u of units) for (const [n] of u[1]) if (!seen.has(n)) { seen.add(n); near.push(shape(n)); }
        for (const p of [...first, ...far, ...near]) if (p) p.catch(() => {});      // given up half way: nobody waits for them any more
        await Promise.all([...first, ...far]); mineOnly();
        const G = kit.geo; for (const n of ['base', 'ground', 'asphalt', 'over']) { const m = solid(G[n], null, n); m.visible = true; m.renderOrder = n === 'base' ? -7 : -6; if (n === 'over') m.material = mats.over; if (n !== 'base') m.castShadow = false; kit.always.push(m); }
        { const m = new T.Mesh(G.lines, mats.marks), o = new T.Mesh(G.overLines, mats.lines); m.name = 'W2 north marks'; o.name = 'W2 north lines'; m.receiveShadow = o.receiveShadow = true; m.renderOrder = o.renderOrder = 2; const w = new T.Mesh(G.wire, mats.wire); w.name = 'W2 north wire'; w.renderOrder = 3; for (const q of [m, o, w]) { q.matrixAutoUpdate = false; group.add(q); kit.always.push(q); } }
        { const n = MASTS.length, m = casts(new T.InstancedMesh(G.mast, mats.solid, n)), M = new T.Matrix4(); MASTS.forEach(([x, z], i) => m.setMatrixAt(i, M.makeTranslation(x, PORT.level, z))); m.name = 'W2 north masts'; m.frustumCulled = false; m.matrixAutoUpdate = false; group.add(m); kit.always.push(m); kit.masts = m; }
        containersOf(P.boxes); treesOf();
        for (const [reach, list, f] of units) { const t = thing(reach, list, solid(G[f], null, f)); t.box = G[f].userData.bounds; t.far.visible = true; kit.things.push(t); }
        // The first picture of a material costs a program and its textures: one material a frame, not all in one frame.
        kit.veil = []; for (const m of group.children) { const key = m.material.name + (m.isInstancedMesh ? ' many' : ''); let v = kit.veil.find(v => v.key === key); if (!v) kit.veil.push(v = { key, list: [] }); v.list.push(m); m.layers.mask = 0; }
        scene.add(group); state = stats.state = 'ready'; stats.farMs = performance.now() - t0;
        await Promise.all(near); mineOnly();
        for (const t of kit.things) t.near = t.near.map(([n, m]) => solid(G[n], m, n));
        const near1 = kit.boxes.near; near1.geometry.dispose(); near1.geometry = clad(G.container1, near1.userData.livery); near1.userData.ready = true; if (kit.trees.near) { const m = kit.trees.near; m.geometry.dispose(); m.geometry = G.tree; G.tree.setAttribute('form', m.userData.form); m.userData.ready = true; } brushOf();
        halos(); worker?.terminate(); worker = null; kit.done = true; kit.x = NaN; stats.builds++; stats.loadMs = performance.now() - t0; state = stats.state = 'whole';
    }
    // From near to far, so that what is hidden is not painted first: a counting sort by distance, 4 m a step.
    const steps = new Uint32Array(402); let order = new Uint16Array(0), step4 = new Uint16Array(0);
    function nearest(n, X, stride, off, x, z) {
        if (order.length < n) { order = new Uint16Array(n); step4 = new Uint16Array(n); } steps.fill(0); for (let i = 0; i < n; i++) steps[(step4[i] = Math.min(400, Math.hypot(X[i * stride + off] - x, X[i * stride + off + 2] - z) / 4) | 0) + 1]++;
        for (let i = 1; i < 402; i++) steps[i] += steps[i - 1]; for (let i = 0; i < n; i++) order[steps[step4[i]]++] = i; return order;
    }
    // ---- containers: two instanced meshes; which box is in which changes as the eye moves
    const clad = (g, livery) => { g.setAttribute('livery', livery); return g; };
    function containersOf(list) {
        const n = list.length, M = new Float32Array(n * 16), C = new Float32Array(n * 3), R = new Uint8Array(n);
        list.forEach(([x, y, z, turned, livery], i) => { const s = turned ? -1 : 1, o = i * 16; M[o] = s; M[o + 5] = 1; M[o + 10] = s; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; R[i] = livery; const v = 0.80 + 0.30 * (((Math.imul(i + 7, 2654435761) >>> 0) % 1000) / 1000); C[i * 3] = v; C[i * 3 + 1] = v * (0.97 + 0.03 * v); C[i * 3 + 2] = v * (0.94 + 0.06 * v); });
        const cap = Math.min(n, low ? 160 : L.sheet > 1024 ? 900 : 420), mesh = (g, size, name) => { const livery = new T.InstancedBufferAttribute(new Uint8Array(size), 1); livery.setUsage(T.DynamicDrawUsage); const m = casts(new T.InstancedMesh(clad(g, livery), kit.mats.box, size)); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(size * 3), 3); m.userData.livery = livery; m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -9; m.name = 'W2 north containers ' + name; kit.group.add(m); return m; };
        const spare = new T.BufferGeometry(); kit.boxes = { n, M, C, R, cap, far: mesh(kit.geo.container0, n, 'far'), near: mesh(spare, cap, 'near'), pick: new Uint8Array(n) }; kit.boxes.near.visible = false;
    }
    function sortBoxes(x, y, z, force) {
        const B = kit.boxes; if (!force && (x - kit.x) ** 2 + (y - kit.y) ** 2 + (z - kit.z) ** 2 < 6) return; kit.x = x; kit.y = y; kit.z = z;
        const ready = B.near.userData.ready; let r = L.box, near = 0, changed = force || !B.sorted || (x - B.x) ** 2 + (z - B.z) ** 2 > 200;
        // Too many: the circle shrinks.
        if (ready) for (;;) { near = 0; const r2 = r * r; for (let i = 0; i < B.n; i++) { const o = i * 16, dx = Math.max(0, Math.abs(B.M[o + 12] - x) - 6.1), dy = B.M[o + 13] + 1.4 - y, dz = B.M[o + 14] - z, q = dx * dx + dy * dy + dz * dz < r2 ? 1 : 0; if (q !== B.pick[i]) { B.pick[i] = q; changed = true; } near += q; } if (near <= B.cap) break; r *= 0.85; }
        if (!changed) return; B.sorted = true; B.x = x; B.z = z; let a = 0, b = 0; const S = nearest(B.n, B.M, 16, 12, x, z);
        for (let q = 0; q < B.n; q++) { const i = S[q], m = B.pick[i] ? B.near : B.far, k = B.pick[i] ? a++ : b++, o = i * 16, D = m.instanceMatrix.array, E = m.instanceColor.array; for (let j = 0; j < 16; j++) D[k * 16 + j] = B.M[o + j]; for (let j = 0; j < 3; j++) E[k * 3 + j] = B.C[i * 3 + j]; m.userData.livery.array[k] = B.R[i]; }
        B.near.count = a; B.far.count = b; B.near.visible = a > 0; B.far.visible = b > 0; stats.near = a; for (const m of [B.near, B.far]) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.userData.livery.needsUpdate = true; }
    }
    // ---- trees: one shape as instances, the near ones in a fuller form
    function treesOf() {
        const W = kit.woods, all = W.length / 5, n = Math.floor(all * L.trees), X = new Float32Array(n * 3), M = new Float32Array(n * 16), Q = new Float32Array(n * 3), F = new Uint8Array(n), HUE = [[1, 1, 1], [0.86, 1.0, 0.92], [0.70, 0.86, 0.80], [1.16, 1.14, 1.22]];
        for (let i = 0; i < n; i++) { const k = i * 5, [x, y, z, s, a] = [W[k], W[k + 1], W[k + 2], W[k + 3], W[k + 4]], bush = s < 0.5, c = Math.cos(a) * s, d = Math.sin(a) * s, o = i * 16, h = s * (bush ? 0.85 : 0.92 + 0.22 * ((i * 37) % 11) / 11), v = 0.86 + 0.3 * ((i * 53) % 17) / 17; X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; M[o] = c; M[o + 2] = -d; M[o + 5] = h; M[o + 8] = d; M[o + 10] = c; M[o + 12] = x; M[o + 13] = y - (bush ? 2.6 * h : 0); M[o + 14] = z; M[o + 15] = 1; const form = Math.floor(a / TAU), warm = ((i * 29) % 13) / 13, brown = (warm > 0.74 ? 1 : warm * 0.5) * (form ? 0.25 : 1), H = HUE[form]; F[i] = form; Q[i * 3] = v * H[0] * (1 + 0.42 * brown); Q[i * 3 + 1] = v * H[1] * (1 - 0.08 * brown); Q[i * 3 + 2] = v * H[2] * (0.94 - 0.14 * brown); }
        const cap = Math.min(n, 220), mesh = (g, size, name, order) => { const m = casts(new T.InstancedMesh(g, kit.mats.leaf, size)), form = m.userData.form = new T.InstancedBufferAttribute(new Uint8Array(size), 1); form.setUsage(T.DynamicDrawUsage); g.setAttribute('form', form); m.customDepthMaterial = kit.mats.shade; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(size * 3), 3); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -8; m.name = 'W2 north trees ' + name; m.receiveShadow = !phone && order < 3 && order > 0; m.onBeforeRender = (r, s, camera) => { if (camera === view) m.count = kit.trees.seen[order]; }; m.onAfterRender = m.onBeforeShadow = () => { m.count = kit.trees.all[order]; }; kit.group.add(m); return m; };
        kit.woods = null; stats.trees = n; kit.trees = { n, X, M, Q, F, cap, far: Object.assign(mesh(kit.geo.treeFar, n, 'far', 0), { castShadow: false }), mid: mesh(kit.geo.treeMid, n, 'middle', 1), near: L.tree ? mesh(new T.BufferGeometry(), cap, 'near', 2) : null, dot: Object.assign(mesh(kit.geo.treeDot, n, 'dots', 3), { castShadow: false }), pick: new Uint8Array(n), away: new Uint8Array(n), seen: [0, 0, 0, 0], all: [0, 0, 0, 0] }; if (kit.trees.near) kit.trees.near.visible = false;
    }
    // Those in view stand first in each mesh: the picture takes only them, the shadows all.
    const LOOK = 0.19, heading = e => { const l = Math.hypot(e[8], e[10]) || 1, up = Math.abs(e[9]) > 0.5, E = view.projectionMatrix.elements; return [-e[8] / l, -e[10] / l, up ? 9 : Math.atan(1 / E[0]) + LOOK]; };
    function sortTrees(x, z, force, [ux, uz, half]) {
        const K = kit.trees; if (!K) return; const ready = K.near?.userData.ready; let changed = force || !K.sorted || (x - K.x) ** 2 + (z - K.z) ** 2 > 900 || ux * K.ux + uz * K.uz < 0.9925 || Math.abs(half - K.half) > 0.02, count = 0; K.sorted = true;
        // So many in the middle form and no more: the circle ends where the last of them stands.
        const S = nearest(K.n, K.X, 3, 0, x, z); let reach = L.mid; { let c = 0; for (let q = 0; q < K.n; q++) if (++c > L.mids) { reach = Math.min(reach, step4[S[q]] * 4 - 6); break; } } const step = (reach + 6) ** 2;
        for (let i = 0; i < K.n; i++) { const d = (K.X[i * 3] - x) ** 2 + (K.X[i * 3 + 2] - z) ** 2, was = K.pick[i], q = ready && d < (was === 2 ? L.tree + 3 : L.tree) ** 2 && count < K.cap ? 2 : d < (was === 1 || was === 2 ? step : reach ** 2) ? 1 : d > (was === 3 ? L.dot - 8 : L.dot) ** 2 ? 3 : 0; if (q === 2) count++; if (q !== was) { K.pick[i] = q; changed = true; } } if (!changed) return; Object.assign(K, { x, z, ux, uz, half }); const at = [0, 0, 0, 0], seen = K.seen = [0, 0, 0, 0], away = K.away, form = [K.far, K.mid, K.near, K.dot];
        for (let i = 0; i < K.n; i++) { const dx = K.X[i * 3] - x, dz = K.X[i * 3 + 2] - z, d = Math.hypot(dx, dz), a = half + 5 / Math.max(d, 5); away[i] = d < 14 || a >= Math.PI || dx * ux + dz * uz > Math.cos(a) * d ? 0 : 1; }
        for (let turn = 0; turn < 2; turn++) for (let q = 0; q < K.n; q++) { const i = S[q]; if (away[i] !== turn) continue; if (!turn) seen[K.pick[i]]++; const m = form[K.pick[i]], k = at[K.pick[i]]++; m.instanceMatrix.array.set(K.M.subarray(i * 16, i * 16 + 16), k * 16); m.instanceColor.array.set(K.Q.subarray(i * 3, i * 3 + 3), k * 3); m.userData.form.array[k] = K.F[i]; }
        form.forEach((m, i) => { if (!m) return; const n = K.all[i] = m.count = at[i]; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.userData.form.needsUpdate = true; });
    }
    // ---- grass, flowers, ferns, shrubs: those in front of the eye, each until its own distance (its rank), the nearest with bent blades
    const CAPS = [900, 9000, 900];
    function brushOf() {
        if (!kit.plants) return; const base = [blades(9, true), blades(4, false), null], list = [];
        base.forEach((b, i) => {
            const g = new T.InstancedBufferGeometry(); if (b) { g.setAttribute('blade', new T.BufferAttribute(b.blade, 4)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.blade.length / 4 * 3), 3)); g.setIndex(new T.BufferAttribute(b.index, 1)); } else { const s = kit.geo.brush; for (const k of ['position', 'normal', 'tint']) g.setAttribute(k, s.getAttribute(k)); g.setIndex(s.index); }
            const n = CAPS[i] * (L.brush[0] > 60 ? 2 : 1), at = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), mark = new T.InstancedBufferAttribute(new Uint8Array(n * 4), 4); for (const a of [at, mark]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('mark', mark); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(30, 0, -1780), 1000);
            const m = new T.Mesh(g, b ? kit.mats.grass : kit.mats.shrub); m.name = 'W2 north ' + ['grass near', 'grass', 'shrubs'][i]; m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = !low; m.renderOrder = -9; m.userData = { at, mark, n, count: 0 }; m.visible = false; m.layers.mask = 0; kit.group.add(m); list.push(m);
        });
        kit.brush = { list, x: NaN }; kit.veil.push({ key: 'grass', list: list.slice(0, 2) }, { key: 'shrubs', list: list.slice(2) });
    }
    function sortBrush(renderer, x, y, z, e) {
        const K = kit.brush, P = kit.plants, U = kit.mats.shared.uBrush.value, [reach, fine, share] = L.brush, fx = -e[8], fy = -e[9], fz = -e[10], l = Math.hypot(fx, fz) || 1; if (!K) return; const pixels = renderer.domElement?.height || 720, E = view.projectionMatrix.elements; U.set(reach, fine, 4, 1 / (E[5] * pixels));
        const half = Math.min(Math.PI, (Math.abs(fy) > 0.5 ? 9 : Math.atan(1 / E[0]) + 0.19)), ux = fx / l, uz = fz / l; if ((x - K.x) ** 2 + (y - K.y) ** 2 + (z - K.z) ** 2 < 4 && ux * K.ux + uz * K.uz > 0.9925 && Math.abs(half - K.half) < 0.02) return; Object.assign(K, { x, y, z, ux, uz, half });
        const cos = Math.cos(half), R = reach + 2, count = [0, 0, 0], F = FIELD, i0 = Math.max(0, Math.floor((x - R - F.x0) / CELL)), i1 = Math.min(F.nx - 1, Math.floor((x + R - F.x0) / CELL)), j0 = Math.max(0, Math.floor((z - R - F.z0) / CELL)), j1 = Math.min(F.nz - 1, Math.floor((z + R - F.z0) / CELL)), keep = share * 256; let over = 0;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
            const cx = F.x0 + (i + 0.5) * CELL - x, cz = F.z0 + (j + 0.5) * CELL - z, cd = Math.hypot(cx, cz); if (cd > R + 11.4 || cd > 26 && cx * ux + cz * uz < Math.cos(Math.min(Math.PI, half + Math.asin(11.4 / cd))) * cd) continue; const c = j * F.nx + i;
            for (let k = P.cells[c]; k < P.cells[c + 1]; k++) { const o = k * 4; if (P.mark[o + 2] >= keep) continue; const dx = P.at[o] - x, dy = P.at[o + 1] - y, dz = P.at[o + 2] - z, lim = reach * (0.3 + 0.7 * P.mark[o + 3] / 255) + 2, d2 = dx * dx + dy * dy + dz * dz; if (d2 > lim * lim) continue; const d = Math.hypot(dx, dz); if (d > 7 && dx * ux + dz * uz < cos * d) continue;
                const f = P.mark[o] === PLANT.SHRUB ? 2 : d2 < fine * fine ? 0 : 1, m = K.list[f].userData, q = count[f]; if (q >= m.n) { over++; continue; } count[f]++; for (let a = 0; a < 4; a++) { m.at.array[q * 4 + a] = P.at[o + a]; m.mark.array[q * 4 + a] = P.mark[o + a]; } }
        }
        stats.brush = count; stats.brushOver = over; K.list.forEach((m, i) => { const { at, mark } = m.userData; m.geometry.instanceCount = count[i]; m.visible = count[i] > 0; for (const a of [at, mark]) { a.clearUpdateRanges(); a.addUpdateRange(0, count[i] * 4); a.needsUpdate = true; } });
    }

    // ---- colliders: the nearest few of the plan's boxes are bodies, round the player and round the car
    // Who falls between quay and hull must not hang on the steel: no friction there.
    const slick = C && physicsWorld && player?.material ? new C.Material('north hull') : null; if (slick) physicsWorld.addContactMaterial(new C.ContactMaterial(slick, player.material, { friction: 0, restitution: 0 }));
    const Q = PORT.level, used = new Map(); let boxes = null, lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN;
    const SOLIDS = () => boxes ||= [...plan().solids, ...roadSolids(), ...quayWalls()].map(s => ({ s, r: Math.hypot(s[3], s[5]), c: Math.cos(s[6]), d: Math.sin(s[6]), body: null }));
    const quayWalls = () => { const out = [], n = 12, w = (PORT.x1 - PORT.x0) / n; for (let i = 0; i < n; i++) out.push([PORT.x0 + (i + 0.5) * w, Q / 2 - 5.6, PORT.face + 0.75, w / 2, Q / 2 + 5.4, 0.75, 0, 'quay']); for (const x of [PORT.x0 + 0.25, PORT.x1 - 0.25]) for (let i = 0; i < 5; i++) out.push([x, Q / 2 - 2.3, PORT.face + 9 + i * 17.7, 0.25, Q / 2 + 2.9, 8.85, 0, 'quay']); return out; };
    const gap = (b, x, z) => { const u = x - b.s[0], v = z - b.s[2], a = u * b.c - v * b.d, e = u * b.d + v * b.c; return Math.hypot(Math.max(0, Math.abs(a) - b.s[3]), Math.max(0, Math.abs(e) - b.s[5])); };
    function colliders(x, z, u, v, force) {
        if (!C || !physicsWorld) return; if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 2.2 && (u - lastU) ** 2 + (v - lastV) ** 2 < 2.2) return; lastX = x; lastZ = z; lastU = u; lastV = v;
        const near = []; for (const b of SOLIDS()) { const d = Math.min(gap(b, x, z), gap(b, u, v)); if (d < REACH.bodies) near.push([d, b]); } near.sort((a, b) => a[0] - b[0]); if (near.length > REACH.maxBodies) near.length = REACH.maxBodies; const keep = new Set(near.map(n => n[1]));
        for (const b of used.keys()) if (!keep.has(b)) drop(b);
        for (const b of keep) { if (used.has(b)) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; } if (!b.body) { const [px, py, pz, hx, hy, hz, turn] = b.s, q = b.body = new C.Body({ mass: 0, type: C.Body.STATIC, material: /^(ship|tug|quay)$/.test(b.s[7]) && slick || material || undefined }); q.addShape(new C.Box(new C.Vec3(hx, hy, hz))); q.position.set(px, py, pz); q.quaternion.setFromEuler(0, turn, 0); q.north = b.s[7]; q.previousPosition.copy(q.position); q.interpolatedPosition.copy(q.position); q.previousQuaternion.copy(q.quaternion); q.interpolatedQuaternion.copy(q.quaternion); q.aabbNeedsUpdate = true; q.updateAABB(); q.cityBlock = { x: Math.floor(px / 120), z: Math.floor(pz / 120), margin: b.r + 1 }; } used.set(b, 1); physicsWorld.addBody(b.body); stats.live++; if (bodyCap) bodyCap.live++; }
        physicsWorld.broadphase.dirty = true; stats.peak = Math.max(stats.peak, stats.live);
    }
    function drop(b) { physicsWorld.removeBody(b.body); used.delete(b); stats.live--; if (bodyCap) bodyCap.live--; }
    // Up a ladder: who swims against one of them is carried to the edge.
    function climb() {
        const p = player?.position; if (!p || p.z > PORT.face + 1.7 || p.z < PORT.face - 1.9 || p.y > Q + 1.5 || p.y < -3) return; if (!LADDERS.some(x => Math.abs(p.x - x) < 1.3)) return; const v = player.velocity, top = p.y > Q + 0.95; if (v.z < 0.25 && !top) return; v.y = top ? Math.max(0.4, v.y) : 2.4; if (top) v.z = Math.max(v.z, 2.2); else v.z = Math.min(v.z, 1); stats.climbs = (stats.climbs || 0) + 1;
    }

    function halos() {
        const p = [], c = []; const add = (a, M) => { for (let i = 0; i < a.length; i += 7) { const [x, y, z] = [a[i], a[i + 1], a[i + 2]]; M ? p.push(M[0] * x + M[3] * y + M[6] * z + M[9], M[1] * x + M[4] * y + M[7] * z + M[10], M[2] * x + M[5] * y + M[8] * z + M[11]) : p.push(x, y, z); c.push(a[i + 3], a[i + 4], a[i + 5], a[i + 6]); } };
        for (const [name, a] of kit.glow) if (name === 'body') CRANES.forEach(k => add(a, place(k))); else if (name === 'boom') CRANES.forEach(k => add(a, boomAt(k))); else if (/^own/.test(name)) add(a, place(CRANES[+name.slice(3) - 1])); else add(a, null);
        for (const [x, z] of MASTS) { p.push(x, PORT.level + 32.5, z); c.push(1, 0.75, 0.48, 3.2); for (let k = 0; k < 8; k += 2) { const a = k / 8 * Math.PI * 2; p.push(x + Math.cos(a) * 1.85, PORT.level + 32.45, z + Math.sin(a) * 1.85); c.push(1, 0.75, 0.48, 0.9); } }
        kit.glow = []; const g = new T.BufferGeometry(); for (const [n, a, k] of [['position', p, 3], ['lamp', c, 4]]) { const b = new T.BufferAttribute(new Float32Array(a), k); b.onUpload(forget); g.setAttribute(n, b); } g.boundingSphere = new T.Sphere(new T.Vector3(170, 20, -2050), 420);
        const m = kit.halos = new T.Points(g, kit.mats.halo); m.name = 'W2 north halos'; m.renderOrder = 6; m.matrixAutoUpdate = false; m.visible = false; const size = new T.Vector2(); m.onBeforeRender = (r, s, cam) => { r.getDrawingBufferSize(size); kit.mats.halo.uniforms.uScale.value = size.y * cam.projectionMatrix.elements[5] / 2; }; kit.group.add(m);
    }

    // ---- frames
    const outside = (b, x, y, z) => Math.hypot(Math.max(b[0][0] - x, 0, x - b[1][0]), Math.max(b[0][1] - y, 0, y - b[1][1]), Math.max(b[0][2] - z, 0, z - b[1][2]));
    const away = (x, z) => Math.hypot(Math.max(PORT.x0 - 70 - x, 0, x - PORT.x1 - 70), Math.max(PORT.face - 40 - z, 0, z + 1920));
    // The wind blows with the time of the frames that go by; gates that compare pictures hold it.
    let last = 0, clock = 0;
    function update(x, z, u = x, v = z, force = false) {
        { const t = performance.now(); clock = (clock + Math.min(50, t - last) / 1000) % 3600; last = t; if (kit) kit.mats.shared.uTime.value = kit.calm ? 0 : clock; }
        const d = Math.min(away(x, z), away(u, v)); if (d > REACH.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= REACH.load) load(); return; }
        step(); colliders(x, z, u, v, force); climb();
    }
    function step() {
        const t0 = performance.now(); if (queue.length || current) slice(REACH.sliceMs); let busy = queue.length || current;
        while (kit && kit.wait.length && performance.now() - t0 < REACH.sliceMs) { kit.wait.shift()(); busy = true; } if (busy) spent(performance.now() - t0);
    }
    // Before a frame is drawn: the forms for this eye.
    function attach(renderer, camera = renderer) {
        view = camera; if (!kit || !kit.boxes) return; if (kit.veil?.length) for (const m of kit.veil.shift().list) m.layers.mask = 1; const e = view.matrixWorld.elements, x = e[12], y = e[13], z = e[14], up = sunVector ? sunVector.y / (Math.hypot(sunVector.x, sunVector.y, sunVector.z) || 1) : 1;
        const night = kit.mats.shared.uNight.value = kit.night ?? Math.min(1, Math.max(0, (0.24 - up) / 0.30)); const anew = kit.x !== kit.x, far = kit.trees && (anew || (x - kit.tx) ** 2 + (z - kit.tz) ** 2 > 6 || kit.tx === undefined); sortBoxes(x, y, z, anew); const look = heading(e); if (far || kit.trees && (look[0] * kit.trees.ux + look[1] * kit.trees.uz < 0.9925 || Math.abs(look[2] - kit.trees.half) > 0.02)) { kit.tx = x; kit.tz = z; sortTrees(x, z, anew, look); }
        sortBrush(renderer, x, y, z, e);
        if (kit.done) for (const t of kit.things) { const d = outside(t.box, x, y, z), on = d < t.reach + (t.on ? 5 : 0); if (on !== t.on) { t.on = on; t.far.visible = !on; for (const m of t.near) m.visible = on; } }
        if (kit.halos) kit.halos.visible = night > 0.03;
    }
    const load = () => loading ||= build().catch(e => { if (e) { console.error('north', e); dispose(); } });
    function dispose() {
        gen++; loading = null; worker?.terminate(); worker = null; waiting.clear(); queue = []; current = null;
        if (kit) { scene.remove(kit.group); for (const g of Object.values(kit.geo)) g.dispose(); kit.halos?.geometry.dispose(); if (kit.boxes) { kit.boxes.far.dispose(); kit.boxes.near.geometry.dispose(); kit.boxes.near.dispose(); } kit.masts?.dispose(); kit.trees?.far.dispose(); kit.trees?.mid.dispose(); kit.trees?.dot.dispose(); if (kit.trees?.near) { kit.trees.near.geometry.dispose(); kit.trees.near.dispose(); } for (const m of kit.brush?.list || []) m.geometry.dispose(); kit.mats.dispose(); kit = null; }
        for (const b of [...used.keys()]) drop(b); boxes = null; lastX = NaN;
        if (state !== 'idle') stats.disposals++; state = stats.state = 'idle'; stats.near = 0;
    }
    // The camera stays outside of stacks, legs of cranes and walls: the line from what it looks at is cut short before them.
    function clampCamera(p, x, y, z) {
        if (away(x, z) > 160 || !kit) return; const dx = p.x - x, dy = p.y - y, dz = p.z - z, l = Math.hypot(dx, dy, dz); if (l < 0.6) return; let t = 1; const pad = 0.3;
        for (const b of SOLIDS()) { const s = b.s; if (s[7] === 'quay' || s[7] === 'rail' || s[7] === 'bollard' || Math.hypot(x - s[0], z - s[2]) > l + b.r + 1) continue; const o = [(x - s[0]) * b.c - (z - s[2]) * b.d, y - s[1], (x - s[0]) * b.d + (z - s[2]) * b.c], d = [dx * b.c - dz * b.d, dy, dx * b.d + dz * b.c], h = [s[3] + pad, s[4] + pad, s[5] + pad]; let a = 0, e = 1; for (let i = 0; i < 3 && a <= e; i++) { if (Math.abs(d[i]) < 1e-6) { if (Math.abs(o[i]) > h[i]) e = -1; continue; } const u = (-h[i] - o[i]) / d[i], v = (h[i] - o[i]) / d[i]; a = Math.max(a, Math.min(u, v)); e = Math.min(e, Math.max(u, v)); } if (a <= e && a > 0.02 && a < t) t = a; }
        if (t < 1) { t = Math.max(t, 0.5 / l); p.set(x + dx * t, y + dy * t, z + dz * t); }
    }
    // The names of places are in the text table of index.html, which has none for the port yet: the label is kept in step here.
    const ICON = '\u{1F6A2}', portName = () => globalThis.document?.documentElement.lang === 'en' ? 'North Port' : '北岸港口';
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const name = () => { const text = portName(), title = document.getElementById('wm-sel-name'); for (const el of [document.querySelector('[data-map-location="NORTH"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text; }, watch = new MutationObserver(name);
        for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
    }
    // Built without frames going by: at the start of the game and in the checks.
    async function pump(done) { load(); while (state !== 'idle' && !done()) { step(); await new Promise(r => setTimeout(r, 4)); } return state; }
    return { stats, update, attach, dispose, load: () => pump(() => state === 'whole' || state === 'ready'), clampCamera, spawn: SPAWN, map: mapLayer(), land, floorAt, get solids() { return SOLIDS(); }, liveBodies: () => [...used.keys()].map(b => b.body), get settled() { return state === 'whole' && !kit.veil.length; }, get group() { return kit?.group ?? null; }, get mats() { return kit?.mats ?? null; }, icon: ICON, get label() { return portName(); }, get state() { return state; }, get kit() { return kit; }, get plan() { return plan(); }, levels: L, set night(v) { if (kit) kit.night = v; }, set calm(v) { if (kit) kit.calm = v; },
        settle: () => pump(() => state === 'whole') };
}
export { PAINT_AT };
