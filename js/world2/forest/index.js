// T-045: the forest as a streamed instance, loaded by ../index.js only with ?world=2&forest=1.
//
//   ground   squares of 64 m in three grades (../tokyo/arena.js, one draw): floor, roads, rails, signs, bridge and dam
//   trees    near: full models; middle: boughs round two crossed pictures; far: a picture that faces the eye. One draw each. All
//            three read shapes and places from one texture; what is drawn is listed anew when the camera moves.
//   below    bushes, grass, ferns, wood and stones of the squares round the eye; one draw
//   shade    pictures across the sun, in the shadow map only
//   lake     the reservoir
// Planning, painting and geometry run in two workers; without them the same jobs run here in slices.
import { land, state as groundState, SPAWN, BOX, maskAt } from './land.js';
import { CELLS, CELL, COLS, boxOfCell, cellOf, reader, PATCH, PW, SOLID, CLASSES } from './plan.js';
import { LAKE, DAM, PLACES, REGION } from './data.js';
import { inRing } from './net.js';
import { VARIANTS } from './trees.js';
import { createMaterials, layerTexture, sheetTexture, shapeTexture, lightMaterials, mirrorSky } from './material.js';
import { createArena, createBatch } from '../tokyo/arena.js';

const hyp = Math.hypot;
export const REACH = { load: 650, unload: 900, bodies: 20, maxBodies: 56, sliceMs: 3 };
// By profile: end of the near and the middle form of trees, of what grows below; ground in 4 m and in 8 m; share of the small plants.
export const LEVELS = { PHONE_LOW: [17, 62, 26, 70, 190, 0.45], PHONE_MED: [17, 54, 32, 100, 300, 1], TABLET: [35, 112, 46, 130, 330, 1], IGPU: [35, 112, 46, 130, 330, 1], DESKTOP: [38, 122, 54, 150, 400, 1] };
const NEARS = 420, MIDS = 3600, LOWS = 5000, WAYS = 4, WAY = Math.PI * 2 / WAYS;

// Roads, trees and the reservoir for the small map.
export function mapLayer() {
    const X = REGION.map(p => p[0]), Z = REGION.map(p => p[1]), roads = land.net.roads.map(r => { const P = []; for (let i = 0; i < r.n; i += 8) P.push([r.x[i], r.z[i]]); P.push([r.x[r.n], r.z[r.n]]); return [r.cls === 'highway' ? 'freeway' : r.id === 'touge' ? 'mountain' : 'coast', P]; });
    return { roads: roads.sort((a, b) => (a[0] === 'freeway') - (b[0] === 'freeway')), lake: [LAKE.x, LAKE.z, LAKE.rx, LAKE.rz], tint: { colour: [62, 98, 62], box: [Math.max(BOX[0], Math.min(...X)), Math.min(BOX[2], Math.max(...X)), Math.max(BOX[1], Math.min(...Z)), Math.min(BOX[3], Math.max(...Z))], inside: (x, z) => maskAt(x, z) > 2 } };
}

export function installForest({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, roads = [] }) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', [NEAR, MID, UNDER, FINE, ROUGH, THIN] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', slices: [], loadMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, pending: 0, overflow: 0, triangles: 0, near: 0, mid: 0, low: 0, far: 0, ground: 0, trees: 0, vertices: 0, peakVertices: 0, listMs: 0, worker: true };
    let state = 'idle', kit = null, renderer = null, view = null, hemi = null, gen = 0, began = 0, clock = 0;

    // ---- jobs: on two workers, or here a slice per frame.
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false;
    const waiting = new Map(), here = w => { slow.push(w); }, stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('forest job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; w.postMessage({ id: 0, job: 'start', args: { state: groundState(), ...around() } }); }
            catch (_) { sorry = true; stats.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    // Other roads near the forest and the streets of the cities outside their lines: no tree stands on them.
    let circle = null; const around = () => circle ||= { others: roads.map(r => ({ half: r.half, pts: r.pts.filter(p => p[0] > BOX[0] - 60 && p[0] < BOX[2] + 60 && p[1] > BOX[1] - 60 && p[1] < BOX[3] + 60) })).filter(r => r.pts.length > 1), links: land.links.map(([a, b, u, v, far = 90]) => ({ half: 6.5, pts: [[a, b], [a + u * far, b + v * far]] })) };
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { [...m.JOBS.start(around())]; jobs = m.JOBS; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('forest job', e); current = null; continue; }
            if (r.done) { current.w.done(r.value.value); current = null; }
            if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: a few bodies of each size that move to the trunks, rails and posts round the player and the car.
    const pools = CLASSES.map(() => []), used = new Map(), wanted = []; let lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN;
    function body(c) {
        const free = pools[c].find(b => !b.on); if (free) return free; const h = CLASSES[c], b = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(...h))); b.forest = c; b.on = false; stats.bodiesMade++; pools[c].push(b); return b;
    }
    const turn = new C.Quaternion(), tip = new C.Quaternion(), UP = new C.Vec3(0, 1, 0), SIDE = new C.Vec3(0, 0, 1);
    function solids(x, z, u, v, force) {
        if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 2.2 && (u - lastU) ** 2 + (v - lastV) ** 2 < 2.2) return; lastX = x; lastZ = z; lastU = u; lastV = v;
        const S = kit.solids, R = REACH.bodies; wanted.length = 0;
        for (let q = 0; q < 2; q++) { const a = q ? u : x, b = q ? v : z; if (q && (a - x) ** 2 + (b - z) ** 2 < 9) break; for (let j = Math.floor((b - R - BOX[1]) / 32); j <= (b + R - BOX[1]) / 32; j++) for (let i = Math.floor((a - R - BOX[0]) / 32); i <= (a + R - BOX[0]) / 32; i++) { if (i < 0 || j < 0 || i >= PW || j >= kit.rows) continue; for (let k = kit.first[j * PW + i]; k < kit.first[j * PW + i + 1]; k++) { const n = kit.order[k], d = hyp(S[n * SOLID + 1] - a, S[n * SOLID + 3] - b) - (S[n * SOLID] === 5 ? 6 : S[n * SOLID] === 8 ? 7 : 0); if (d < R) wanted.push([d, n]); } } }
        wanted.sort((a, b) => a[0] - b[0]); if (wanted.length > REACH.maxBodies) { if (wanted[REACH.maxBodies][0] < 12) stats.dropped++; wanted.length = REACH.maxBodies; } const keep = new Set(wanted.map(w => w[1]));
        for (const [n, b] of used) if (!keep.has(n)) { physicsWorld.removeBody(b); b.on = false; used.delete(n); stats.live--; if (bodyCap) bodyCap.live--; }
        for (const [, n] of wanted) { if (used.has(n)) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; } const k = n * SOLID, b = body(S[k]); b.position.set(S[k + 1], S[k + 2], S[k + 3]); turn.setFromAxisAngle(UP, S[k + 4]); tip.setFromAxisAngle(SIDE, S[k + 5]); turn.mult(tip, b.quaternion); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.interpolatedQuaternion.copy(b.quaternion); b.previousQuaternion.copy(b.quaternion); b.aabbNeedsUpdate = true; b.updateAABB(); b.cityBlock = { x: Math.floor(b.position.x / 120), z: Math.floor(b.position.z / 120), margin: 9 }; b.on = true; used.set(n, b); physicsWorld.addBody(b); stats.live++; if (bodyCap) bodyCap.live++; }
        physicsWorld.broadphase.dirty = true; stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropSolids() { for (const b of used.values()) { physicsWorld.removeBody(b); b.on = false; if (bodyCap) bodyCap.live--; } used.clear(); pools.forEach(p => { p.length = 0; }); stats.live = 0; lastX = lastZ = lastU = lastV = NaN; }

    // ---- loading. What runs between two yields of steps() is one slice of the main thread.
    let step = '';
    const spent = (ms, name) => { stats.slices.push(ms); if (stats.slices.length > 4000) stats.slices.splice(0, 2000); if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = name; } };
    async function build() { const mine = ++gen, it = steps(); for (let v; ;) { const t0 = performance.now(), r = it.next(v); spent(performance.now() - t0, step); if (r.done) return; v = await (r.value || new Promise(next => setTimeout(next, 4))); if (mine !== gen) return; } }
    function* steps() {
        state = 'loading'; began = performance.now(); step = 'start'; const all = Array.from({ length: CELLS }, (_, i) => i), shapes = job('shapes', {}, 0), plan = job('plan', {}, 1), layers = job('layers', {}, 1), lake = job('lake', {}, 1), far = []; for (let i = 0; i < CELLS; i += 64) far.push(job('cells', { lod: 2, ids: all.slice(i, i + 64) }, 1)); yield;
        const P = yield plan; step = 'places'; const n = P.places.length / 4, S = P.solids, m = S.length / SOLID, rows = Math.ceil((BOX[3] - BOX[1]) / 32), first = new Uint32Array(PW * rows + 1), at = new Uint32Array(PW * rows), order = new Uint16Array(m), spot = i => Math.max(0, Math.min(rows - 1, Math.floor((S[i * SOLID + 3] - BOX[1]) / 32))) * PW + Math.max(0, Math.min(PW - 1, Math.floor((S[i * SOLID + 1] - BOX[0]) / 32)));
        for (let i = 0; i < m; i++) first[spot(i) + 1]++; for (let i = 0; i < PW * rows; i++) { first[i + 1] += first[i]; at[i] = first[i]; } for (let i = 0; i < m; i++) order[at[spot(i)]++] = i; yield;
        kit = { places: P.places, start: P.first, count: n, solids: S, first, order, rows, X: null, Z: null, group: new T.Group(), mats: null, textures: [], cells: [], done: [], asked: 0, arena: null, under: new Map(), open: false, compiled: false, dirty: true, far: [] };
        const get = reader(P.places); kit.X = new Float32Array(n); kit.Z = new Float32Array(n); for (let i = 0; i < n; i++) { kit.X[i] = get.x(i); kit.Z[i] = get.z(i); } stats.trees = n; yield;
        step = 'order'; const cards = kit.sortedCards = new Uint32Array(n * 6 * WAYS);
        for (let w = 0, k = 0; w < WAYS; w++) { const u = Math.cos(w * WAY), v = Math.sin(w * WAY); for (let c = 0; c < CELLS; c++) { const a = P.first[c], o = new Uint32Array(P.first[c + 1] - a); for (let i = 0; i < o.length; i++) o[i] = a + i; o.sort((i, j) => (kit.X[i] - kit.X[j]) * u + (kit.Z[i] - kit.Z[j]) * v); for (const i of o) { const q = i * 4; cards[k++] = q; cards[k++] = q + 1; cards[k++] = q + 2; cards[k++] = q; cards[k++] = q + 2; cards[k++] = q + 3; } if (c % 32 === 31) yield; } }
        step = 'cells'; for (let i = 0; i < CELLS; i++) { const [x0, z0, x1, z1] = boxOfCell(i); let lo = 99, hi = -9; for (let k = P.first[i]; k < P.first[i + 1]; k++) { const y = (P.places[k * 4 + 1] & 0xffff) * 0.002 - 10; lo = Math.min(lo, y); hi = Math.max(hi, y); } kit.cells.push({ id: i, x: (x0 + x1) / 2, z: (z0 + z1) / 2, x0, z0, x1, z1, lo: lo - 1, hi: hi + 34, trees: hi > -9, part: [null, null, null], ask: 0, d: 0, low: -5, top: 70 }); } yield;
        const A = yield shapes; step = 'textures'; const sharp = device === 'DESKTOP' ? 8 : device === 'PHONE' ? 1 : 4;
        // The places of all trees go behind the shapes in the same texture.
        const texels = Math.ceil((A.base[3] + n) / 1024) * 1024, data = new Uint32Array(texels * 4); data.set(A.data); data.set(P.places, A.base[3] * 4); kit.counts = A.counts; kit.quads = A.quads; yield;
        const M = kit.mats = createMaterials(T, { low, sizes: A.boxes.map(b => new T.Vector2(b[0], b[1])), base: new T.Vector4(...A.base), quads: A.quads }), U = M.shared; U.uReach.value.set(NEAR, MID, UNDER, device === 'PHONE' ? 1 : 0);
        const shapesT = shapeTexture(T, data), sheet = sheetTexture(T, A.sheet), farT = sheetTexture(T, A.far); sheet.anisotropy = Math.min(4, sharp); kit.textures.push(shapesT, sheet, farT); U.uShapes.value = shapesT; U.uSheet.value = sheet; U.uFar.value = farT; yield;
        const L = yield layers; const lay = layerTexture(T, L.data, sharp); kit.textures.push(lay); U.uLayers.value = lay; if (!L.signs) console.warn('forest: no canvas for the signs', L.error); yield;
        const W = yield lake; { step = 'lake'; const g = new T.BufferGeometry(), f = new Float32Array(W.data, 0, W.n * 8), p = new Float32Array(W.n * 3), uv = new Float32Array(W.n * 2); for (let i = 0; i < W.n; i++) { p.set(f.subarray(i * 8, i * 8 + 3), i * 3); uv.set(f.subarray(i * 8 + 5, i * 8 + 7), i * 2); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(W.data.slice(W.n * 32)), 1)); kit.lake = new T.Mesh(g, M.lake); kit.lake.name = 'W2 forest reservoir'; kit.lake.renderOrder = 2; } yield;
        for (const q of far) kit.far.push(...yield q); state = 'ready'; stats.builds++;
    }
    const still = (m, name, order) => { m.name = 'W2 forest ' + name; m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = order; kit.group.add(m); return m; };
    // The buffers need the renderer: made at the first frame that has one.
    function open() {
        const gl = renderer.getContext(), M = kit.mats; kit.group.name = 'W2 forest'; kit.arena = createArena(T, gl, low ? 170e3 : 260e3, low ? 300e3 : 460e3); const g = kit.arena.geometry; kit.ground = createBatch(T, g, M.ground, 'ground', 700); still(kit.ground, 'ground', -3.5); kit.ground.receiveShadow = true;
        // Two triangles for each four numbers of a vertex.
        const quads = n => { const I = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6); for (let i = 0; i < n; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); const a = new T.BufferAttribute(I, 1); a.onUpload(function () { this.array = new I.constructor(0); }); return a; }, ball = () => new T.Sphere(new T.Vector3(), 1e5);
        const many = (name, n, cap, mat, order) => { const g = new T.InstancedBufferGeometry(); g.setIndex(quads(n)); const a = new T.InstancedBufferAttribute(new Uint32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); a.gpuType = T.IntType; g.setAttribute('iPlace', a); g.boundingSphere = ball(); g.instanceCount = 0; const m = still(new T.Mesh(g, mat), name, order); m.list = a; m.cap = cap; m.n = 0; return m; };
        kit.near = many('trees near', kit.quads[0], NEARS, M.near, -6); kit.mid = many('trees', kit.quads[1], MIDS, M.mid, -5); kit.low = many('undergrowth', kit.quads[2], LOWS, M.low, -4);      // the nearest first: what they hide costs nothing
        const G = new T.BufferGeometry(); const order = new T.BufferAttribute(kit.sortedCards, 1); order.onUpload(function () { this.array = new Uint32Array(0); }); kit.sortedCards = null; G.setIndex(order); G.boundingSphere = ball(); kit.index = G; kit.distant = createBatch(T, G, M.far, 'far', CELLS); still(kit.distant, 'trees far', -2);
        kit.shade = createBatch(T, G, M.ghost, 'shade', CELLS); still(kit.shade, 'shade', -7); kit.shade.castShadow = true; kit.shade.customDepthMaterial = M.shade; kit.shade.ranges = 0; kit.shade.onBeforeShadow = () => { kit.shade._multiDrawCount = kit.shade.ranges; }; kit.shade.onBeforeRender = () => { kit.shade._multiDrawCount = 0; };
        // Several samples a pixel: alpha becomes coverage, and edges of needles are smooth.
        const soft = r => { const t = r.getRenderTarget(), on = t ? t.samples > 0 : !!gl.getContextAttributes()?.antialias; M.shared.uSoft.value = on ? 1 : 0; for (const m of [M.near, M.mid, M.low, M.far]) m.alphaToCoverage = on; }; kit.ground.onBeforeRender = soft;
        // The pass that draws the normals of everything for the shade in corners (desktop) has a material of its own, which knows
        // nothing of shapes in a texture: the trees sit it out.
        for (const m of [kit.near, kit.mid, kit.low]) { m.onBeforeRender = (r, s, c, g, used) => { soft(r); if (used !== m.material) g.instanceCount = 0; }; m.onAfterRender = (r, s, c, g) => { g.instanceCount = m.n; }; }
        kit.distant.onBeforeRender = (r, s, c, g, used) => { soft(r); if (used !== M.far) { kit.distant.ranges = kit.distant._multiDrawCount; kit.distant._multiDrawCount = 0; } }; kit.distant.onAfterRender = (r, s, c, g, used) => { if (used !== M.far) kit.distant._multiDrawCount = kit.distant.ranges; };
        still(kit.lake, 'reservoir', 2); kit.open = true; scene.add(kit.group); if (renderer.compile) renderer.compile(kit.group, view, scene);
    }
    const linked = () => { const M = kit.mats; for (const m of [M.ground, M.near, M.mid, M.low, M.far, M.lake]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- the ground: which grade of each square is wanted, asked for, put into the buffer, let go
    const outside = (q, x, z) => hyp(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)), WANT = [FINE, ROUGH];
    function release(q, l) { if (q.part[l]) { kit.arena.drop(q.part[l]); q.part[l] = null; kit.dirty = true; } }
    function sweep(x, z) {
        let pending = kit.far.length + kit.done.length + kit.asked; for (const q of kit.cells) { const d = q.d = outside(q, x, z); for (let l = 0; l < 2; l++) { if (q.part[l]) { if (d > WANT[l] + 60) release(q, l); } else if (d < WANT[l] + 40 && !(q.ask & 1 << l) && kit.asked < 24) { q.ask |= 1 << l; kit.asked++; const mine = gen; job('cells', { lod: l, ids: [q.id] }, kit.asked & 1).then(([v]) => { if (mine !== gen) return; kit.asked--; kit.done.push([q, l, v]); }); if (d < WANT[l]) pending++; } } }
        // Small plants round the eye.
        const R = UNDER + 10; for (let j = Math.floor((z - R - BOX[1]) / PATCH); j <= (z + R - BOX[1]) / PATCH; j++) for (let i = Math.floor((x - R - BOX[0]) / PATCH); i <= (x + R - BOX[0]) / PATCH; i++) { if (i < 0 || j < 0 || i >= PW || j >= kit.rows) continue; const id = j * PW + i; if (kit.under.has(id)) { if (!kit.under.get(id)) pending++; continue; } kit.under.set(id, null); pending++; const mine = gen; job('under', { id, thin: THIN }, 1).then(P => { if (mine !== gen || !kit.under.has(id)) return; const n = P.length / 4, get = reader(P), X = new Float32Array(n), Z = new Float32Array(n); for (let k = 0; k < n; k++) { X[k] = get.x(k); Z[k] = get.z(k); } kit.under.set(id, { P, X, Z, n }); kit.dirty = true; }); }
        for (const id of kit.under.keys()) if (hyp(BOX[0] + (id % PW + 0.5) * PATCH - x, BOX[1] + (Math.floor(id / PW) + 0.5) * PATCH - z) > R + 60) kit.under.delete(id);
        stats.pending = pending;
    }
    function upload(ms) {
        const t0 = performance.now(); let n = 0; while (kit.far.length && (n === 0 || performance.now() - t0 < ms)) { const id = CELLS - kit.far.length, v = kit.far.shift(), p = kit.arena.put(v); if (!p) stats.overflow++; kit.cells[id].part[2] = p; n++; kit.dirty = true; if (!kit.far.length) stats.loadMs = performance.now() - began; }
        while (kit.done.length && (n === 0 || performance.now() - t0 < ms)) { const [q, l, v] = kit.done.shift(); q.ask &= ~(1 << l); n++; if (q.d > WANT[l] + 60) continue; const p = kit.arena.put(v); if (!p) { stats.overflow++; continue; } q.part[l] = p; kit.dirty = true; } stats.vertices = kit.arena.V.used; stats.peakVertices = Math.max(stats.peakVertices, stats.vertices);
    }

    // ---- the lists of a frame
    // The cards of whole trees are in the index once for each of WAYS directions of looking, the nearest first: where in it a
    // direction begins.
    const wayOf = (u, v) => ((Math.round(Math.atan2(v, u) / WAY) + WAYS) % WAYS) * kit.count * 6;
    const planes = new Float32Array(24), matrix = new T.Matrix4(), before = new Float32Array(32), sortKey = new Float32Array(NEARS), sortId = new Uint32Array(NEARS), sorted = new Uint16Array(NEARS), midId = new Uint32Array(MIDS), midAt = new Uint8Array(MIDS), ring = new Uint32Array(257);
    function frustum(camera) { const m = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, r = i >> 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = Math.hypot(a, b, c) || 1; planes[i * 4] = a / l; planes[i * 4 + 1] = b / l; planes[i * 4 + 2] = c / l; planes[i * 4 + 3] = d / l; } }
    const seesBall = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < -r) return false; return true; }, seesBox = (x0, x1, y0, y1, z0, z1) => { for (let i = 0; i < 24; i += 4) if (planes[i] * (planes[i] > 0 ? x1 : x0) + planes[i + 1] * (planes[i + 1] > 0 ? y1 : y0) + planes[i + 2] * (planes[i + 2] > 0 ? z1 : z0) + planes[i + 3] < 0) return false; return true; };
    const send = (m, n) => { m.n = n; m.geometry.instanceCount = n; m.visible = n > 0; if (n) { m.list.clearUpdateRanges(); m.list.addUpdateRange(0, n * 4); m.list.needsUpdate = true; } };
    const copy = (to, k, from, i) => { to[k * 4] = from[i * 4]; to[k * 4 + 1] = from[i * 4 + 1]; to[k * 4 + 2] = from[i * 4 + 2]; to[k * 4 + 3] = from[i * 4 + 3]; };
    function lists(eye) {
        const { x, y, z } = eye, K = kit, A = K.near.list.array, B = K.mid.list.array, D = K.low.list.array, P = K.places; let near = 0, mid = 0, small = 0, tris = 0; K.ground.begin(); K.distant.begin();
        const O = K.byDistance ||= K.cells.slice(); for (const q of O) q.d = outside(q, x, z);
        for (let i = 1; i < O.length; i++) { const v = O[i]; let j = i - 1; for (; j >= 0 && O[j].d > v.d; j--) O[j + 1] = O[j]; O[j + 1] = v; }
        for (const q of O) {
            const d = q.d; if (!q.part[2]) continue; if (seesBox(q.x0, q.x1, q.low, q.top, q.z0, q.z1)) { const p = d < FINE && q.part[0] || d < ROUGH && q.part[1] || q.part[0] || q.part[2]; K.ground.add(p.i, p.m, d); }
            if (!q.trees || !seesBox(q.x0 - 5, q.x1 + 5, q.lo, q.hi, q.z0 - 5, q.z1 + 5)) continue; const a = K.start[q.id], b = K.start[q.id + 1]; if (hyp(Math.max(Math.abs(x - q.x0), Math.abs(x - q.x1)), Math.max(Math.abs(z - q.z0), Math.abs(z - q.z1))) > MID - 14) K.distant.add(wayOf(q.x - x, q.z - z) + a * 6, (b - a) * 6, d);
            if (d > MID) continue; for (let i = a; i < b; i++) { const u = K.X[i] - x, v = K.Z[i] - z, e = u * u + v * v; if (e > MID * MID) continue; const h = (P[i * 4 + 1] & 0xffff) * 0.002 - 10; if (!seesBall(K.X[i], h + 13, K.Z[i], 16)) continue; if (e < NEAR * NEAR && near < NEARS) { sortKey[near] = e; sorted[near] = near; sortId[near++] = i; } if (e > (NEAR - 6) * (NEAR - 6) && mid < MIDS) { midId[mid] = i; midAt[mid] = Math.min(255, Math.sqrt(e) * 2); ring[midAt[mid++] + 1]++; } }
        }
        for (let i = 1; i < near; i++) { const v = sorted[i], key = sortKey[v]; let j = i - 1; for (; j >= 0 && sortKey[sorted[j]] > key; j--) sorted[j + 1] = sorted[j]; sorted[j + 1] = v; } for (let i = 0; i < near; i++) copy(A, i, P, sortId[sorted[i]]);
        // The middle ones from the nearest on as well (to half a metre): what stands behind another is then not painted first.
        for (let i = 0; i < 256; i++) ring[i + 1] += ring[i]; for (let i = 0; i < mid; i++) copy(B, ring[midAt[i]]++, P, midId[i]); ring.fill(0);
        for (const u of K.under.values()) if (u && u.n) { for (let i = 0; i < u.n && small < LOWS; i++) { const a = u.X[i] - x, b = u.Z[i] - z; if (a * a + b * b > UNDER * UNDER) continue; if (!seesBall(u.X[i], (u.P[i * 4 + 1] & 0xffff) * 0.002 - 9.4, u.Z[i], 2.6)) continue; copy(D, small++, u.P, i); } }
        send(K.near, near); send(K.mid, mid); send(K.low, small); K.ground.end(); K.distant.end(); K.ground.visible = K.ground._multiDrawCount > 0; K.distant.visible = K.distant._multiDrawCount > 0;
        tris = near * K.quads[0] * 2 + mid * K.quads[1] * 2 + small * K.quads[2] * 2 + K.ground.triangles + K.distant.triangles; Object.assign(stats, { near, mid, low: small, far: K.distant.triangles / 2, ground: K.ground.triangles, triangles: tris });
        K.lake.visible = seesBox(LAKE.x - LAKE.rx - 6, LAKE.x + LAKE.rx + 6, LAKE.level - 1, LAKE.level + 1, LAKE.z - LAKE.rz - 6, LAKE.z + LAKE.rz + 6);
    }
    let shadeDirty = true; const cast = { on: false, x: 0, z: 0, u: 0, v: 0 };
    function shades() {
        const g = kit.shade, V = kit.mats.shared.uSunDir.value, on = !!(sunLight && sunLight.castShadow && sunLight.visible && V.y > 0.03 && !(device === 'PHONE' && kit.mats.shared.uNight.value > 0.6)), at = on ? sunLight.target.position : V;
        if (!shadeDirty && on === cast.on && Math.abs(at.x - cast.x) + Math.abs(at.z - cast.z) < 3 && Math.abs(V.x - cast.u) + Math.abs(V.z - cast.v) < 0.004) return;
        shadeDirty = false; cast.on = on; cast.x = at.x; cast.z = at.z; cast.u = V.x; cast.v = V.z; g.begin();
        if (on) { const s = sunLight.shadow.camera, half = s.right || 70, tx = sunLight.target.position.x, tz = sunLight.target.position.z, l = hyp(V.x, V.z) || 1, long = Math.min(170, 28 * l / V.y), ux = V.x / l, uz = V.z / l, way = wayOf(-ux, -uz); for (const q of kit.cells) { if (!q.trees || !q.part[2]) continue; const dx = q.x - tx, dz = q.z - tz, a = dx * ux + dz * uz, b = Math.abs(dx * uz - dz * ux); if (b < half + 52 && a > -half - 52 && a < half + 52 + long) g.add(way + kit.start[q.id] * 6, (kit.start[q.id + 1] - kit.start[q.id]) * 6, -a); } }      // from the sun's side: what stands in a shadow already costs nothing
        g.end(true); g.ranges = g._multiDrawCount; g.visible = g.ranges > 0; stats.shade = g.triangles;
    }

    // The names of places are in the text table of index.html, which has none for the forest yet. A label that is no key is shown
    // as it is; the button and the title of the travel menu also follow a change of language.
    const ICON = '\u{1F332}', NAME = PLACES.forest, forestName = () => globalThis.document?.documentElement.lang === 'en' ? NAME[1] : NAME[0];
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const name = () => { const text = forestName(), title = document.getElementById('wm-sel-name'); for (const el of [document.querySelector('[data-map-location="FOREST"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text; }, watch = new MutationObserver(name);
        for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
    }

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null; stop(); if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetForest(); });
        if (kit) { scene.remove(kit.group); for (const m of [kit.near, kit.mid, kit.low]) m?.geometry.dispose(); kit.index?.dispose(); kit.lake?.geometry.dispose(); kit.arena?.dispose(); for (const t of kit.textures) t.dispose(); if (kit.mats) for (const k in kit.mats) if (kit.mats[k].isMaterial) kit.mats[k].dispose(); dropSolids(); kit = null; }
        if (state !== 'idle') stats.disposals++; state = 'idle'; stats.ready = false; stats.pending = stats.triangles = stats.vertices = 0;
    }
    const away = (x, z) => { let d = inRing(REGION, x, z) ? 0 : hyp(Math.max(440 - x, 0, x - 1900), Math.max(-640 - z, 0, z - 395)); return d; };
    let loading = null; const start = () => build().catch(e => { console.error('forest', e); });
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v)); if (d > REACH.unload) { if (state !== 'idle') dispose(); return; } if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs); if (kit?.solids) solids(x, z, u, v, force);
        if (kit?.mats) { const S = kit.mats.shared; clock = (clock + dt) % 3600; S.uTime.value = clock; lightMaterials(S, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog); if (sky) mirrorSky(S, sky); }
        if (kit && state === 'ready' && renderer) { if (!kit.open) open(); else if (kit.compiled || linked()) { kit.compiled = true; upload(stats.ready ? 1.6 : 4); sweep(view.position.x, view.position.z); if (!kit.far.length && !stats.pending) stats.ready = true; } }
        const ms = performance.now() - t0; if (!force) spent(ms, state);
    }
    // Before a frame is drawn, with the final camera. Nothing is listed anew while neither the camera nor what is loaded moves.
    function attach(r, camera) {
        renderer = r; view = camera; if (!kit?.open || !kit.compiled) return; camera.updateMatrixWorld(); const t0 = performance.now(), m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements; let same = !kit.dirty; for (let i = 0; i < 16; i++) { if (before[i] !== Math.fround(m[i]) || before[16 + i] !== Math.fround(p[i])) same = false; before[i] = m[i]; before[16 + i] = p[i]; }
        if (!same) { frustum(camera); lists(camera.position); shadeDirty ||= kit.dirty; kit.dirty = false; } shades(); stats.listMs = performance.now() - t0;
    }
    return {
        stats, update, attach, dispose, map: mapLayer(), spawn: SPAWN, icon: ICON, get label() { return forestName(); }, REACH, levels: [NEAR, MID, UNDER, FINE, ROUGH], variants: VARIANTS,
        load: () => { if (state === 'idle') loading = start(); return loading; },
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        get settled() { return stats.ready && !stats.pending; }, get state() { return state; }, get group() { return kit?.group; }, get kit() { return kit; }, get net() { return land.net; }, land, cellOf, CELL, COLS, DAM, liveBodies: () => [...used.values()]
    };
}
