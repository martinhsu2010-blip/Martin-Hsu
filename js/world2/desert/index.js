// T-059 stage A: the northwest desert as a streamed instance, loaded by ../index.js only with ?desert=1; built like ../hill/index.js.
//
//   ground   squares of 64 m with their roads, plants and things, pieces of the canyon's walls, buttes, the arch: three grades each in the
//            buffer of ../tokyo/arena.js, one draw; a second list of them for the shadow map
//   sand     all that flies (sand.js), one draw
import { land, state as groundState, SPAWN, roads, ROAD, districtAt, holds, groundAt, floorAt } from './land.js';
import { REGION, WIND, PLACES } from './plan.js';
import { inRing, toRing, clamp, ss } from './line.js';
import { PIECES } from './jobs.js';
import { CELLS } from './ground.js';
import { createMaterials, lightMaterials, mirrorSky, tileTexture, bedTexture, packRock, paintSigns, signSize, signTexture } from './material.js';
import { createSand, placeTexture, sandAt } from './sand.js';
import { installWind } from './sound.js';
import { createArena, createBatch } from '../tokyo/arena.js';

const hyp = Math.hypot;
export const REACH = { load: 700, unload: 950, walls: 13, near: 44, maxWalls: 44, sliceMs: 3 };
// By profile: how far the full and the middle form of a piece reach, share of the small plants, vertices and indices of the buffer, texels of the rock.
export const LEVELS = { PHONE_LOW: [16, 110, 0.35, 215e3, 530e3, 512], PHONE_MED: [34, 180, 0.6, 270e3, 760e3, 512], TABLET: [64, 300, 0.9, 400e3, 1000e3, 1024], IGPU: [58, 280, 0.9, 400e3, 1000e3, 1024], DESKTOP: [120, 480, 1, 640e3, 1400e3, 1024] };

// The roads and the land for the small map.
export function mapLayer() {
    return { areas: [[REGION, 'rgb(196,146,88)']], roads: roads.map(r => { const P = []; for (let i = 0; i < r.n; i += 3) P.push([r.x[i], r.z[i]]); P.push([r.x[r.n], r.z[r.n]]); return ['mountain', P]; }) };
}
const PADS = [0.45, 0.2, 0.02];
// The camera stops in front of the first box between it and the player (hill/walls.js).
function clampBy(list, n, p, sx, sy, sz) {
    const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz; let best = 1; if (dx * dx + dy * dy + dz * dz > 900) return false;
    for (let i = 0; i < n; i++) {
        const w = list[i], ox = w[0] - sx, oz = w[1] - sz, c = Math.cos(w[4]), s = Math.sin(w[4]), u = -ox * c + oz * s, v = -ox * s - oz * c, du = dx * c - dz * s, dv = dx * s + dz * c;
        // One who stands right against the rock is within the wider margins: then the next smaller one counts.
        for (const pad of PADS) {
        let a = 0, b = 1, out = false;
        for (let e = 0; e < 3; e++) { const o = e === 0 ? u : e === 1 ? v : sy - (w[5] + w[6]) / 2, d = e === 0 ? du : e === 1 ? dv : dy, h = e === 0 ? w[2] + pad : e === 1 ? w[3] + pad : (w[6] - w[5]) / 2; if (Math.abs(o) > h) out = true; if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) b = -1; continue; } const g = (-h - o) / d, k = (h - o) / d; a = Math.max(a, Math.min(g, k)); b = Math.min(b, Math.max(g, k)); }
        if (!out) continue; if (a < b) best = Math.min(best, a); break;
        }
    }
    if (best >= 1) return false; p.x = sx + dx * best; p.y = sy + dy * best; p.z = sz + dz * best; const left = best * hyp(dx, dy, dz); if (left < 1.4) p.y += (1.4 - left) * 0.5; return true;
}

export function installDesert({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, player = null, playing = null, vehicles = null, audio = null, crowd = null }) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', [FINE, ROUGH, THIN, VERTICES, INDICES, TEXELS] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET;
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', slices: [], loadMs: 0, live: 0, walls: 0, peak: 0, dropped: 0, bodiesMade: 0, ready: false, pending: 0, overflow: 0, triangles: 0, ground: 0, vertices: 0, peakVertices: 0, peakIndices: 0, ranges: 0, shade: 0, listMs: 0, worker: true, gust: 0 };
    let state = 'idle', kit = null, renderer = null, view = null, hemi = null, gen = 0, began = 0, clock = 0, places = null; const wind = installWind(audio);

    // ---- jobs: on two workers, or here a slice per frame
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false; const waiting = new Map(), here = w => { slow.push(w); }, stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(PLACES ? new URL('./places/ground.js', import.meta.url) : new URL('./worker.js', import.meta.url), { type: 'module', name: 'desert' }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('desert job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; w.postMessage({ id: 0, job: 'start', args: { state: groundState() } }); }
            catch (_) { sorry = true; stats.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    function slice(ms) {
        const t0 = performance.now(); while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; (PLACES ? import('./places/yards.js') : Promise.resolve()).then(() => import('./jobs.js')).then(m => { [...m.JOBS.start({})]; jobs = m.JOBS; }); } return; } if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('desert job', e); current = null; continue; } if (r.done) { current.w.done(r.value.value); current = null; } if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: of the boxes of props.js those near the player and the car have a body
    const bodies = new Map(), close = [], UP = new C.Vec3(0, 1, 0); let wallX = NaN, wallZ = NaN, wallU = NaN, wallV = NaN;
    const reach = (w, x, z) => { const dx = x - w[0], dz = z - w[1], c = Math.cos(w[4]), s = Math.sin(w[4]); return hyp(Math.max(0, Math.abs(dx * c - dz * s) - w[2]), Math.max(0, Math.abs(dx * s + dz * c) - w[3])); };
    function make(w) { const b = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(w[2], (w[6] - w[5]) / 2, w[3]))); b.position.set(w[0], (w[5] + w[6]) / 2, w[1]); b.quaternion.setFromAxisAngle(UP, w[4]); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.previousQuaternion.copy(b.quaternion); b.interpolatedQuaternion.copy(b.quaternion); b.aabbNeedsUpdate = true; b.updateAABB(); b.cityBlock = { x: Math.floor(w[0] / 120), z: Math.floor(w[1] / 120), margin: 9 + Math.max(w[2], w[3]) }; b.desert = true; stats.bodiesMade++; return b; }
    function stones(x, z, u, v, force) {
        if (!force && (x - wallX) ** 2 + (z - wallZ) ** 2 < 2 && (u - wallU) ** 2 + (v - wallV) ** 2 < 2) return; wallX = x; wallZ = z; wallU = u; wallV = v; const W = kit.walls, N = kit.close; close.length = 0; N.length = 0;
        for (let i = 0; i < W.length; i++) { const w = W[i]; if (w.of && !w.of.solid) continue; const far = w[2] + w[3] + REACH.near, a = Math.abs(w[0] - x) < far && Math.abs(w[1] - z) < far, b = Math.abs(w[0] - u) < far && Math.abs(w[1] - v) < far; if (!a && !b) continue; const d = Math.min(reach(w, x, z), reach(w, u, v)); if (d < REACH.near) N.push(w); if (d < REACH.walls) close.push([d, i]); }
        close.sort((a, b) => a[0] - b[0]); if (close.length > REACH.maxWalls) { if (close[REACH.maxWalls][0] < 7) stats.dropped++; close.length = REACH.maxWalls; } const keep = new Set(close.map(c => c[1]));
        for (const [i, b] of bodies) if (!keep.has(i)) { physicsWorld.removeBody(b); bodies.delete(i); stats.live--; if (bodyCap) bodyCap.live--; }
        for (const [, i] of close) { if (bodies.has(i)) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; } const b = make(W[i]); bodies.set(i, b); physicsWorld.addBody(b); stats.live++; if (bodyCap) bodyCap.live++; }
        physicsWorld.broadphase.dirty = true; stats.walls = stats.live; stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropStones() { for (const b of bodies.values()) { physicsWorld.removeBody(b); if (bodyCap) bodyCap.live--; } bodies.clear(); stats.live = stats.walls = 0; wallX = wallZ = wallU = wallV = NaN; }

    // ---- loading. What runs between two yields of steps() is one slice of the main thread.
    let step = ''; const spent = (ms, name) => { stats.slices.push(ms); if (stats.slices.length > 4000) stats.slices.splice(0, 2000); if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = name; } };
    async function build() { const mine = ++gen, it = steps(); for (let v; ;) { const t0 = performance.now(), r = it.next(v); spent(performance.now() - t0, step); if (r.done) return; v = await (r.value || new Promise(next => setTimeout(next, 4))); if (mine !== gen) return; } }
    // The photos are decoded off the main thread where the browser can.
    const drawn = url => new Promise((done, no) => { const i = new Image(); i.onload = () => done(i); i.onerror = no; i.src = url; }).then(i => i.decode ? i.decode().then(() => i, () => i) : i);
    const picture = name => { const url = new URL('../../../textures/polyhaven/rock_face/' + name, import.meta.url).href; return typeof createImageBitmap === 'function' ? fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(() => drawn(url)) : drawn(url); };
    function* steps() {
        state = 'loading'; began = performance.now(); step = 'start'; const all = Array.from({ length: PIECES }, (_, i) => i), tables = job('tables', {}, 0), solid = job('solids', {}, 1), boards = job('signs', { size: signSize(low) }, 1), far = []; for (let i = 0; i < PIECES; i += 48) far.push(job('pieces', { lod: 2, ids: all.slice(i, i + 48), thin: THIN }, (i / 48) & 1)); yield;
        kit = { group: new T.Group(), pieces: all.map(id => ({ id, part: [null, null, null], ask: 0, late: 0, d: 0, b: null, cell: id < CELLS })), far: [], done: [], asked: 0, walls: null, close: [], arena: null, mats: null, textures: [], sand: null, open: false, compiled: false, dirty: true };
        const [colour, relief] = yield Promise.all([picture('rock_face_diff_1k.jpg'), picture('rock_face_nor_gl_1k.jpg')]); step = 'rock'; const M = kit.mats = createMaterials(T, low), U = M.shared; const tex = t => { kit.textures.push(t); return t; }; U.uRock.value = tex(yield* packRock(T, colour, relief, TEXELS, device === 'DESKTOP' ? 8 : device === 'PHONE' ? 1 : 4)); yield;
        const { tile, size, beds } = yield tables; step = 'tables'; U.uTile.value = tex(tileTexture(T, tile, size)); U.uBeds.value = tex(bedTexture(T, beds)); yield; step = 'signs'; let sheet = yield boards; if (!sheet) { sheet = document.createElement('canvas'); sheet.width = sheet.height = signSize(low); yield* paintSigns(sheet); } U.uSigns.value = tex(signTexture(T, sheet)); yield;
        step = 'sand'; const place = yield* placeTexture(T); yield; kit.sand = createSand(T, U, profile, place); yield;
        const W = yield solid; step = 'walls'; kit.walls = Array.from({ length: W.length / 7 }, (_, i) => Array.from(W.subarray(i * 7, i * 7 + 7))); yield;
        if (PLACES) { step = 'places'; const m = yield import('./places/index.js'); places = m.installPlaces({ T, C, scene, physicsWorld, material, profile, device, low, sunVector, sunLight, bodyCap, sky, player, playing, vehicles, state: groundState, stats: Object.assign(stats, { spent }), addWalls: L => { if (kit) kit.walls.push(...L); }, walls: () => kit ? kit.walls : [], wake: () => { wallX = NaN; }, ground: (t, at) => { if (kit) { kit.mats.shared.uGlow.value?.dispose(); kit.mats.shared.uGlow.value = t; kit.mats.shared.uGlowAt.value.set(...at); } }, near: () => kit ? kit.close : [], crowd }); places.start(); }
        for (const q of far) for (const v of yield q) kit.far.push(v); state = 'ready'; stats.builds++;
    }
    const still = (m, name, order) => { m.name = 'W2 desert ' + name; m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = order; kit.group.add(m); return m; };
    // The buffers need the renderer: made at the first frame that has one.
    function open() {
        const gl = renderer.getContext(), M = kit.mats; if (!kit.arena) { kit.arena = createArena(T, gl, VERTICES, INDICES * 1.6); return; } const g = kit.arena.geometry; kit.group.name = 'W2 desert';
        kit.ground = still(createBatch(T, g, M.ground, 'ground', PIECES), 'ground', -3.4); kit.ground.receiveShadow = true;
        kit.bulk = still(createBatch(T, g, M.ghost, 'shade', PIECES), 'shade', -7); kit.bulk.castShadow = true; kit.bulk.customDepthMaterial = M.solid; kit.bulk.ranges = 0; kit.bulk.onBeforeShadow = () => { kit.bulk._multiDrawCount = kit.bulk.ranges; }; kit.bulk.onBeforeRender = () => { kit.bulk._multiDrawCount = 0; };
        kit.group.add(kit.sand.mesh); kit.open = true; scene.add(kit.group); if (renderer.compile) renderer.compile(kit.group, view, scene);
    }
    const linked = () => { for (const m of [kit.mats.ground, kit.sand.material]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- which grade of each piece is wanted, asked for, put into the buffer, let go
    const outside = (b, x, z) => hyp(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5])), WANT = [FINE, ROUGH], AHEAD = WANT.map(w => Math.min(36, 8 + w * 0.25));      // asked for that much earlier, let go 14 m later than that
    function release(q, l) { if (q.part[l]) { kit.arena.drop(q.part[l]); q.part[l] = null; kit.dirty = true; } }
    let turn = 0; function sweep(x, z) {
        let pending = kit.far.length + kit.done.length + kit.asked; for (const q of kit.pieces) { if (!q.b) continue; const d = q.d = outside(q.b, x, z); for (let l = 0; l < 2; l++) { if (q.part[l]) { if (d > WANT[l] + AHEAD[l] + 14) release(q, l); } else if (d < WANT[l] + AHEAD[l] && !(q.ask & 1 << l) && kit.asked < 20 && !(q.late > clock)) { q.ask |= 1 << l; kit.asked++; const mine = gen; job('pieces', { lod: l, ids: [q.id], thin: THIN }, turn++ & 1).then(([v]) => { if (mine !== gen) return; kit.asked--; kit.done.push([q, l, v]); }); if (d < WANT[l]) pending++; } } } stats.pending = pending;
    }
    function upload(ms) {
        const t0 = performance.now(); let n = 0; while (kit.far.length && (n === 0 || performance.now() - t0 < ms)) { const v = kit.far.shift(), q = kit.pieces[PIECES - kit.far.length - 1]; q.part[2] = kit.arena.put(v); if (!q.part[2]) stats.overflow++; q.b = v.box[0] < 1e8 ? v.box.map((e, i) => e + (i < 3 ? -2 : 2)) : null; n++; kit.dirty = true; if (!kit.far.length) stats.loadMs = performance.now() - began; }
        while (kit.done.length && (n === 0 || performance.now() - t0 < ms)) { const [q, l, v] = kit.done.shift(); q.ask &= ~(1 << l); n++; if (q.d > WANT[l] + AHEAD[l] + 14) continue; const p = kit.arena.put(v); if (!p) { stats.overflow++; q.late = clock + 5; continue; } q.part[l] = p; kit.dirty = true; } stats.vertices = kit.arena.V.used; stats.peakVertices = Math.max(stats.peakVertices, stats.vertices); stats.peakIndices = Math.max(stats.peakIndices, kit.arena.I.used);
    }

    // ---- the lists of a frame
    const planes = new Float32Array(24), matrix = new T.Matrix4(), before = new Float32Array(32);
    function frustum(camera) { const m = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, r = i >> 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = hyp(a, b, c) || 1; planes[i * 4] = a / l; planes[i * 4 + 1] = b / l; planes[i * 4 + 2] = c / l; planes[i * 4 + 3] = d / l; } }
    const sees = b => { for (let i = 0; i < 24; i += 4) if (planes[i] * (planes[i] > 0 ? b[3] : b[0]) + planes[i + 1] * (planes[i + 1] > 0 ? b[4] : b[1]) + planes[i + 2] * (planes[i + 2] > 0 ? b[5] : b[2]) + planes[i + 3] < 0) return false; return true; };
    const partFor = (q, d) => d < FINE && q.part[0] || d < ROUGH && q.part[1] || q.part[1] || q.part[0] || q.part[2];
    function lists(eye) { const K = kit.ground; K.begin(); for (const q of kit.pieces) { if (!q.b || !sees(q.b)) continue; const d = outside(q.b, eye.x, eye.z), p = partFor(q, d); if (p) K.add(p.i, p.m, d); } K.end(); K.visible = K._multiDrawCount > 0; stats.ground = stats.triangles = K.triangles; stats.ranges = K._multiDrawCount; }
    let shadeDirty = true; const cast = { on: false, x: 0, z: 0, u: 0, v: 0 };
    function shades() {
        const V = kit.mats.shared.uSunDir.value, on = !!(sunLight && sunLight.castShadow && sunLight.visible && V.y > 0.03 && !(device === 'PHONE' && kit.mats.shared.uNight.value > 0.6)), at = on ? sunLight.target.position : V; if (!shadeDirty && on === cast.on && Math.abs(at.x - cast.x) + Math.abs(at.z - cast.z) < 3 && Math.abs(V.x - cast.u) + Math.abs(V.z - cast.v) < 0.004) return;
        shadeDirty = false; cast.on = on; cast.x = at.x; cast.z = at.z; cast.u = V.x; cast.v = V.z; const s = kit.bulk; s.begin(); if (on) { const half = (sunLight.shadow.camera.right || 70) + 5, tx = at.x, tz = at.z, l = hyp(V.x, V.z) || 1, ux = V.x / l, uz = V.z / l; for (const q of kit.pieces) { const b = q.b, p = q.part[1] || q.part[2]; if (!b || !p) continue; const long = Math.min(q.cell ? 60 : 260, (b[4] - b[1]) * l / V.y), x0 = b[0] - half, x1 = b[3] + half, z0 = b[2] - half, z1 = b[5] + half; if (tx > x0 - Math.max(0, ux) * long && tx < x1 + Math.max(0, -ux) * long && tz > z0 - Math.max(0, uz) * long && tz < z1 + Math.max(0, -uz) * long) s.add(p.i, p.m, q.id); } } s.end(false); s.ranges = s._multiDrawCount; s.visible = s.ranges > 0; stats.shade = s.triangles;
    }

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null; stop(); if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetDesert(); }); wind.set(0); if (places) { places.dispose(); places = null; }
        if (kit) { scene.remove(kit.group); dropStones(); kit.arena?.dispose(); kit.sand?.dispose(); for (const t of kit.textures) t.dispose(); if (kit.mats) for (const k in kit.mats) if (kit.mats[k].isMaterial) kit.mats[k].dispose(); kit = null; }
        if (state !== 'idle') stats.disposals++; state = 'idle'; stats.ready = false; stats.pending = stats.triangles = stats.vertices = 0;
    }
    const away = (x, z) => inRing(REGION, x, z) ? 0 : toRing(REGION, x, z); let loading = null; const start = () => build().catch(e => { console.error('desert', e); });
    const eyeAt = [0, 0, 0], flying = { t: 0, dt: 0, eye: eyeAt, vehicles, player: null, walking: false, gust: 0 }; let blow = 0;
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v)); if (d > REACH.unload) { if (state !== 'idle') dispose(); return; } if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs); if (kit?.walls) stones(x, z, u, v, force);
        if (kit?.mats && !force) {
            const S = kit.mats.shared; clock += dt; if (clock > 3600) { clock -= 3600; kit.sand?.rewind(); } S.uTime.value = clock; const g = stats.gust = clamp(0.55 + 0.27 * Math.sin(clock * 0.21) + 0.18 * Math.sin(clock * 0.57 + 1.3) + 0.10 * Math.sin(clock * 1.31), 0.15, 1); S.uGust.value = g; lightMaterials(S, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog); if (sky) mirrorSky(S, sky);
            const e = view ? view.position : player?.position; if (e) { eyeAt[0] = e.x; eyeAt[1] = e.y; eyeAt[2] = e.z; } flying.t = clock; flying.dt = dt; flying.gust = g; flying.player = player?.position; flying.walking = playing?.mode !== 'CAR'; if (kit.open) kit.sand.update(flying);
            const want = e ? sandAt(e.x, e.z) * (1 - ss((e.y - groundAt2(e.x, e.z) - 20) / 60)) : 0; blow += (want - blow) * Math.min(1, dt * 1.5); wind.set(blow < 0.02 ? 0 : blow, g);
        }
        if (kit && state === 'ready' && renderer) { if (!kit.open) open(); else if (kit.compiled || linked()) { kit.compiled = true; upload(stats.ready ? 1.6 : 4); sweep(view.position.x, view.position.z); if (!kit.far.length && !stats.pending) stats.ready = true; } }
        if (places) places.update(dt, x, z, u, v, force); const ms = performance.now() - t0; if (!force) spent(ms, state);
    }
    const groundAt2 = (x, z) => holds(x, z) ? groundAt(x, z) : 0;
    // Before a frame is drawn, with the final camera. Nothing is listed anew while neither the camera nor what is loaded moves.
    function attach(r, camera) {
        renderer = r; view = camera; if (!kit?.open || !kit.compiled) return; camera.updateMatrixWorld(); const t0 = performance.now(), m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements; let same = !kit.dirty; for (let i = 0; i < 16; i++) { if (before[i] !== Math.fround(m[i]) || before[16 + i] !== Math.fround(p[i])) same = false; before[i] = m[i]; before[16 + i] = p[i]; }
        if (!same) { frustum(camera); lists(camera.position); shadeDirty ||= kit.dirty; kit.dirty = false; } kit.sand.mesh.visible = !kit.quiet && away(camera.position.x, camera.position.z) < 420; shades(); if (places) { if (same) frustum(camera); places.attach(r, camera, sees, !same); } stats.listMs = performance.now() - t0;
    }
    return {
        holds, stats, update, attach, dispose, clampCamera: (p, x, y, z) => kit?.walls ? clampBy(kit.close, kit.close.length, p, x, y, z) : false, map: mapLayer(), spawn: SPAWN, wind, REACH, levels: [FINE, ROUGH], sandAt, WIND, districtAt, floorAt,
        // For measurements: the desert without anything that flies.
        quiet(on = true) { if (kit) kit.quiet = on; places?.quiet(on); }, load: () => { if (state === 'idle') loading = start(); return loading; },
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        get places() { return places; }, people: { get state() { return state; }, get settled() { return !!places?.settled; }, get spots() { return places?.settled ? [] : null; }, box: [0, 0, 0, 0], holds: (x, z, m) => !!places?.kit && places.holds(x, z, m) }, get settled() { return stats.ready && !stats.pending && (!PLACES || !!places?.settled); }, get state() { return state; }, get group() { return kit?.group; }, get kit() { return kit; }, roads: ROAD, land, liveBodies: () => [...bodies.values()]
    };
}
