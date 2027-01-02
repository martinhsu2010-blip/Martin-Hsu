// T-057: the southwest mountain as a streamed instance, loaded by ../index.js only with ?hill=1; built like ../forest/index.js.
//
//   ground   squares of 64 m in three grades (../tokyo/arena.js, one draw): floor and cliffs, road, spans, rails, signs, walls
//   trees    near: full models; middle: sprays round two crossed pictures; far: a picture that faces the eye. One draw each.
//   below    bushes, golden grass, ferns, wood and stones of the squares round the eye; one draw
//   shade    pictures across the sun, in the shadow map only
//   water    stream, falls, foam and mist: one draw, and a sound
// Planning, painting and geometry run in two workers; without them the same jobs run here in slices.
import { PART as CASTLE_PARTS, BOUNDS as CASTLE_BOUNDS } from './castle.js';
import { PART as CABLE_PARTS, BOUNDS as CABLE_BOUNDS, cabin } from './cable.js';
import { createRide, CABINS, POSE } from './ride.js';
import { CASTLE as PLACE, LOW, FOUNTAIN, BASTION, GATE, COURT, WARD, BLOCKS, PLAZAS, TERRACE, CABLE } from './summit.js';
import { walls, clampCamera as clampBy } from './walls.js';
import { moving, land, state as groundState, SPAWN, BOX, REGION, NAMES, say, maskAt, holds, inRing, toRing, roads as WAYS_, ROAD } from './land.js';
import { CELLS, CELL, COLS, boxOfCell, cellOf, reader, PATCH, PW, SOLID, CLASSES, WAYS, WAY } from './plan.js';
import { createFountains, prepare, frameOf, poolOf, throwJet } from '../fountains.js';
import { build as water, loudness, installSound } from './water.js';
import { createMaterials, noiseTexture, sheetTexture, shapeTexture, lightMaterials, mirrorSky } from './material.js';
import { createArena, createBatch } from '../tokyo/arena.js';

// The statue occupies the centre. Four small plumes rise around its feet.
function courtWater() {
    const f = { kind: 'parts', x: PLACE.x + FOUNTAIN.x, z: PLACE.z + FOUNTAIN.z, y: LOW, pools: [], sheets: [], jets: [] };
    const F = frameOf(f), polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    const ring = r => Array.from({ length: 32 }, (_, i) => F.at(...polar(r, i * Math.PI / 16)));
    f.pools.push(poolOf(F, f, ring(FOUNTAIN.r - 0.22), 0.62, [1, 1.95, 0, 0.8], [1, 2.64, 4, 1], 0.42, 1));
    for (const [r, h, land, hit] of [[1.62, 2.65, 0.62, 0.94], [0.76, 3.53, 2.65, 0.55]]) {
        f.pools.push(poolOf(F, f, ring(r - 0.04), h, [1, hit, 0, 0.85], null, 0.14));
        // Leave the bronze masks clear of the lower curtain.
        const sheet = { centre: [f.x, f.z], y0: LOW + h - 0.015, y1: LOW + land - 0.02, thin: 0.35 };
        if (r < 1) f.sheets.push({ ...sheet, line: ring(r), closed: true, out: 0.42 });
        else for (let i = 0; i < 4; i++) {
            const line = Array.from({ length: 9 }, (_, j) => F.at(...polar(r, i * Math.PI / 2 + 0.20 + j * (Math.PI / 2 - 0.40) / 8)));
            f.sheets.push({ ...sheet, line, closed: false, out: 0.52 });
        }
    }
    for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2, b = a + Math.PI / 4;
        f.jets.push(throwJet(F, f, ...polar(FOUNTAIN.nozzle, a), FOUNTAIN.mouth, { to: polar(2.64, a), h: 0.065, land: 0.62, r: 0.054, i: a }));
        f.jets.push(throwJet(F, f, ...polar(0.38, b), 3.53, { to: polar(0.55, b), h: 0.84, prog: 1, r: 0.04, i: b }));
    }
    return f;
}

const hyp = Math.hypot;
export const REACH = { load: 700, unload: 950, bodies: 20, maxBodies: 56, walls: 14, maxWalls: 48, sliceMs: 3 };
// By profile: end of the near and the middle form of trees, of what grows below; ground in 4 m and in 8 m; share of the small plants.
export const LEVELS = { PHONE_LOW: [11, 34, 16, 76, 180, 0.4], PHONE_MED: [17, 56, 30, 110, 300, 0.8], TABLET: [38, 118, 44, 170, 380, 1], IGPU: [36, 112, 42, 160, 360, 1], DESKTOP: [46, 150, 56, 220, 480, 1] };
// What is built (castle, stations, ropes): full carving within the first distance as long as so many vertices of it are not reached, plain within the second.
export const BUILT = { PHONE_LOW: [0, 60, 0], PHONE_MED: [16, 120, 110e3], TABLET: [34, 190, 260e3], IGPU: [30, 180, 220e3], DESKTOP: [60, 260, 560e3] };
const NEARS = 420, MIDS = 3600, LOWS = 6000;

// The road, the woods and the falls for the small map.
export function mapLayer() {
    const X = REGION.map(p => p[0]), Z = REGION.map(p => p[1]), roads = WAYS_.map(r => { const P = []; for (let i = 0; i < r.n; i += 3) P.push([r.x[i], r.z[i]]); P.push([r.x[r.n], r.z[r.n]]); return ['mountain', P]; });
    const at = P => P.map(([x, z]) => [PLACE.x + x, PLACE.z + z]), ring = (x, z, r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos(i / 24 * 2 * Math.PI), z + r * Math.sin(i / 24 * 2 * Math.PI)]);
    const castle = [at(ring(BASTION.x, BASTION.z, BASTION.r)), at([[-COURT.x, GATE.z0], [COURT.x, GATE.z0], [COURT.x, COURT.z1], [-COURT.x, COURT.z1]]), at(WARD)], houses = BLOCKS.map(([, a, b, c, d]) => at([[a, b], [c, b], [c, d], [a, d]])).concat([at([[-GATE.x, GATE.z0], [GATE.x, GATE.z0], [GATE.x, GATE.z1], [-GATE.x, GATE.z1]])]), squares = [...PLAZAS.map(p => p.ring), ring(TERRACE.x, TERRACE.z, TERRACE.r)];
    return { roads, castle, houses, squares, cable: [CABLE.A, CABLE.B], region: REGION, names: NAMES, tint: { colour: [142, 98, 50], box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], inside: (x, z) => maskAt(x, z) > 2 && land.H !== null } };
}

export function installHill({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, roads = [], player = null, playing = null, showBanner = null, palace = null, leave = null }) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', [NEAR, MID, UNDER, FINE, ROUGH, THIN] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET, [FULL, PLAIN, MOST] = BUILT[profile] || BUILT[device === 'PHONE' ? 'PHONE_MED' : device] || BUILT.TABLET;
    const ride = createRide({ player, state: playing, onBoard: up => { if (showBanner) showBanner(say(NAMES.cable), say(up ? ['To the summit', '往山頂'] : ['To the harbour', '往海港'])); } });
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', slices: [], loadMs: 0, live: 0, walls: 0, peak: 0, built: 0, dropped: 0, bodiesMade: 0, ready: false, pending: 0, overflow: 0, triangles: 0, near: 0, mid: 0, low: 0, far: 0, ground: 0, trees: 0, vertices: 0, peakVertices: 0, listMs: 0, worker: true };
    // T-057 stage C (?palace=1): the halls inside. Its worker builds the castle, with the doors open.
    const halls = palace && palace.createPalace({ T, C, physicsWorld, material, bodyCap, player, state: playing, device, low, scene, say, showBanner, audio: palace.audio, bare: palace.bare }); if (halls) { moving.halls = halls.floorAt; moving.placeAt = halls.placeAt; } const partOf = (g, l) => halls && g.of !== 1 ? halls.part(g, l) : job('part', { of: g.of, i: g.i, lod: l }, 0);
    let state = 'idle', kit = null, renderer = null, view = null, hemi = null, gen = 0, began = 0, clock = 0;

    // ---- jobs: on two workers, or here a slice per frame.
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false;
    const waiting = new Map(), here = w => { slow.push(w); }, stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', ...(land.coast ? { name: 'highway hill' } : {}) }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('hill job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; w.postMessage({ id: 0, job: 'start', args: { state: groundState(), ...around() } }); }
            catch (_) { sorry = true; stats.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    // Other roads and streets near the mountain: no tree stands on them.
    let circle = null; const around = () => circle ||= { others: roads.map(r => ({ half: r.half, pts: r.pts.filter(p => p[0] > BOX[0] - 60 && p[0] < BOX[2] + 60 && p[1] > BOX[1] - 60 && p[1] < BOX[3] + 60) })).filter(r => r.pts.length > 1) };
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { [...m.JOBS.start(around())]; jobs = m.JOBS; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('hill job', e); current = null; continue; }
            if (r.done) { current.w.done(r.value.value); current = null; }
            if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: a few bodies of each size that move to the trunks, rails and posts round the player and the car.
    const pools = CLASSES.map(() => []), used = new Map(), wanted = []; let lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN;
    function body(c) {
        const free = pools[c].find(b => !b.on); if (free) return free; const h = CLASSES[c], b = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(...h))); b.hill = c; b.on = false; stats.bodiesMade++; pools[c].push(b); return b;
    }
    const turn = new C.Quaternion(), tip = new C.Quaternion(), UP = new C.Vec3(0, 1, 0), SIDE = new C.Vec3(0, 0, 1);
    function solids(x, z, u, v, force) {
        if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 2.2 && (u - lastU) ** 2 + (v - lastV) ** 2 < 2.2) return; lastX = x; lastZ = z; lastU = u; lastV = v;
        const S = kit.solids, R = REACH.bodies; wanted.length = 0;
        for (let q = 0; q < 2; q++) { const a = q ? u : x, b = q ? v : z; if (q && (a - x) ** 2 + (b - z) ** 2 < 9) break; for (let j = Math.floor((b - R - BOX[1]) / 32); j <= (b + R - BOX[1]) / 32; j++) for (let i = Math.floor((a - R - BOX[0]) / 32); i <= (a + R - BOX[0]) / 32; i++) { if (i < 0 || j < 0 || i >= PW || j >= kit.rows) continue; for (let k = kit.first[j * PW + i]; k < kit.first[j * PW + i + 1]; k++) { const n = kit.order[k], d = hyp(S[n * SOLID + 1] - a, S[n * SOLID + 3] - b); if (d < R) wanted.push([d, n]); } } }
        wanted.sort((a, b) => a[0] - b[0]); if (wanted.length > REACH.maxBodies) { if (wanted[REACH.maxBodies][0] < 12) stats.dropped++; wanted.length = REACH.maxBodies; } const keep = new Set(wanted.map(w => w[1]));
        for (const [n, b] of used) if (!keep.has(n)) { physicsWorld.removeBody(b); b.on = false; used.delete(n); stats.live--; if (bodyCap) bodyCap.live--; }
        for (const [, n] of wanted) { if (used.has(n)) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; } const k = n * SOLID, b = body(S[k]); b.position.set(S[k + 1], S[k + 2], S[k + 3]); turn.setFromAxisAngle(UP, S[k + 4]); tip.setFromAxisAngle(SIDE, S[k + 5]); turn.mult(tip, b.quaternion); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.interpolatedQuaternion.copy(b.quaternion); b.previousQuaternion.copy(b.quaternion); b.aabbNeedsUpdate = true; b.updateAABB(); b.cityBlock = { x: Math.floor(b.position.x / 120), z: Math.floor(b.position.z / 120), margin: 9 }; b.on = true; used.set(n, b); physicsWorld.addBody(b); stats.live++; if (bodyCap) bodyCap.live++; }
        physicsWorld.broadphase.dirty = true; stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropSolids() { for (const b of used.values()) { physicsWorld.removeBody(b); b.on = false; if (bodyCap) bodyCap.live--; } used.clear(); pools.forEach(p => { p.length = 0; }); dropStones(); stats.live = 0; lastX = lastZ = lastU = lastV = NaN; }

    // Walls of the castle and of the stations: a body each, made when one first comes near.
    const bricks = new Map(), close = []; let wallX = NaN, wallZ = NaN, wallU = NaN, wallV = NaN;
    const reach = (w, x, z) => { const dx = x - w[0], dz = z - w[1], c = Math.cos(w[4]), s = Math.sin(w[4]); return hyp(Math.max(0, Math.abs(dx * c - dz * s) - w[2]), Math.max(0, Math.abs(dx * s + dz * c) - w[3])); };
    function stones(x, z, u, v, force) {
        if (!force && (x - wallX) ** 2 + (z - wallZ) ** 2 < 2 && (u - wallU) ** 2 + (v - wallV) ** 2 < 2) return; wallX = x; wallZ = z; wallU = u; wallV = v; const W = kit.walls; close.length = 0;
        for (let i = 0; i < W.length; i++) { const d = Math.min(reach(W[i], x, z), reach(W[i], u, v)); if (d < REACH.walls) close.push([d, i]); } close.sort((a, b) => a[0] - b[0]); if (close.length > REACH.maxWalls) { if (close[REACH.maxWalls][0] < 8) stats.dropped++; close.length = REACH.maxWalls; } const keep = new Set(close.map(c => c[1]));
        for (const [i, b] of bricks) if (b.on && !keep.has(i)) { physicsWorld.removeBody(b); b.on = false; stats.walls--; stats.live--; if (bodyCap) bodyCap.live--; }
        for (const [, i] of close) { let b = bricks.get(i); if (b?.on) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; } if (!b) { const w = W[i]; b = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(w[2], (w[6] - w[5]) / 2, w[3]))); b.position.set(w[0], (w[5] + w[6]) / 2, w[1]); b.quaternion.setFromAxisAngle(UP, w[4]); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.previousQuaternion.copy(b.quaternion); b.interpolatedQuaternion.copy(b.quaternion); b.aabbNeedsUpdate = true; b.updateAABB(); b.cityBlock = { x: Math.floor(w[0] / 120), z: Math.floor(w[1] / 120), margin: 9 + Math.max(w[2], w[3]) }; b.hill = -1; stats.bodiesMade++; bricks.set(i, b); } b.on = true; physicsWorld.addBody(b); stats.walls++; stats.live++; if (bodyCap) bodyCap.live++; }
        physicsWorld.broadphase.dirty = true; stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropStones() { for (const b of bricks.values()) if (b.on) { physicsWorld.removeBody(b); if (bodyCap) bodyCap.live--; } bricks.clear(); stats.walls = 0; wallX = wallZ = wallU = wallV = NaN; }

    // ---- loading. What runs between two yields of steps() is one slice of the main thread.
    let step = '';
    const spent = (ms, name) => { stats.slices.push(ms); if (stats.slices.length > 4000) stats.slices.splice(0, 2000); if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = name; } };
    async function build() { const mine = ++gen, it = steps(); for (let v; ;) { const t0 = performance.now(), r = it.next(v); spent(performance.now() - t0, step); if (r.done) return; v = await (r.value || new Promise(next => setTimeout(next, 4))); if (mine !== gen) return; } }
    function* steps() {
        state = 'loading'; began = performance.now(); step = 'start'; const all = Array.from({ length: CELLS }, (_, i) => i), shapes = job('shapes', {}, 0), plan = job('plan', {}, 1), grain = job('noise', {}, 1), far = []; for (let i = 0; i < CELLS; i += 64) far.push(job('cells', { lod: 2, ids: all.slice(i, i + 64) }, 1)); yield;
        const P = yield plan; step = 'places'; const n = P.places.length / 4, S = P.solids, m = S.length / SOLID, rows = Math.ceil((BOX[3] - BOX[1]) / 32), first = new Uint32Array(PW * rows + 1), at = new Uint32Array(PW * rows), order = new Uint16Array(m), spot = i => Math.max(0, Math.min(rows - 1, Math.floor((S[i * SOLID + 3] - BOX[1]) / 32))) * PW + Math.max(0, Math.min(PW - 1, Math.floor((S[i * SOLID + 1] - BOX[0]) / 32)));
        for (let i = 0; i < m; i++) first[spot(i) + 1]++; yield; for (let i = 0; i < PW * rows; i++) { first[i + 1] += first[i]; at[i] = first[i]; } for (let i = 0; i < m; i++) order[at[spot(i)]++] = i; yield;
        kit = { places: P.places, start: P.first, count: n, solids: S, first, order, rows, X: null, Z: null, group: new T.Group(), mats: null, textures: [], cells: [], done: [], asked: 0, arena: null, model: null, under: new Map(), walls: null, blocks: [], grand: [], full: 0, open: false, compiled: false, dirty: true, far: [] };
        const get = reader(P.places); kit.X = new Float32Array(n); kit.Z = new Float32Array(n); yield; for (let i = 0; i < n; i++) { kit.X[i] = get.x(i); kit.Z[i] = get.z(i); if (i % 4000 === 3999) yield; } stats.trees = n; yield;
        kit.sortedCards = P.cards; step = 'walls'; kit.walls = walls(!!halls); halls?.addWalls(kit.walls); yield;
        for (const [of, names, B] of [[0, CASTLE_PARTS, CASTLE_BOUNDS], [1, CABLE_PARTS, CABLE_BOUNDS], ...halls ? [halls.outside] : []]) names.forEach((name, i) => kit.grand.push({ of, i, name, b: B[i], part: [null, null, null], size: 0, ask: 0, late: 0, d: 1e9 })); const base = kit.grand.map(g => partOf(g, 2)); yield;
        step = 'cells'; for (let i = 0; i < CELLS; i++) { const [x0, z0, x1, z1] = boxOfCell(i); let lo = 999, hi = -99; for (let k = P.first[i]; k < P.first[i + 1]; k++) { const y = (P.places[k * 4 + 1] & 0xffff) * 0.005 - 10; lo = Math.min(lo, y); hi = Math.max(hi, y); } kit.cells.push({ id: i, x: (x0 + x1) / 2, z: (z0 + z1) / 2, x0, z0, x1, z1, lo: lo - 1, hi: hi + 24, trees: hi > -99, part: [null, null, null], ask: 0, d: 0, low: -20, top: 300 }); } yield;
        const A = yield shapes; step = 'textures'; const sharp = device === 'DESKTOP' ? 8 : device === 'PHONE' ? 1 : 4;
        // The places of all trees go behind the shapes in the same texture.
        const texels = Math.ceil((A.base[3] + n) / 1024) * 1024, data = new Uint32Array(texels * 4); data.set(A.data); data.set(P.places, A.base[3] * 4); kit.quads = A.quads; yield;
        const M = kit.mats = createMaterials(T, { sizes: A.boxes.map(b => new T.Vector2(b[0], b[1])), base: new T.Vector4(...A.base), quads: A.quads, plain: low }), U = M.shared; U.uReach.value.set(NEAR, MID, UNDER, device === 'PHONE' ? 1 : 0);
        const shapesT = shapeTexture(T, data), sheet = sheetTexture(T, A.sheet), farT = sheetTexture(T, A.far); sheet.anisotropy = Math.min(4, sharp); kit.textures.push(shapesT, sheet, farT); U.uShapes.value = shapesT; U.uSheet.value = sheet; U.uFar.value = farT; yield;
        const D = yield grain, noise = noiseTexture(T, D, sharp); kit.textures.push(noise); U.uNoise.value = noise; yield;
        { step = 'water'; const W = kit.flow = water(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(W.position, 3)); g.setAttribute('uv', new T.BufferAttribute(W.uv, 2)); g.setAttribute('aFlow', new T.BufferAttribute(W.flow, 4)); g.setIndex(new T.BufferAttribute(W.index, 1)); kit.water = new T.Mesh(g, M.water); kit.water.renderOrder = 3; } yield;
        const features = [courtWater()], dataWater = yield* prepare(features, low);
        kit.fountain = createFountains(T, { shared: U, features, data: dataWater, low, name: 'court', order: 3 });
        const [pool, jets] = kit.fountain.meshes;
        kit.court = new T.Group();
        kit.court.add(pool, jets);
        for (const mesh of kit.fountain.meshes) mesh.raycast = () => {};
        kit.group.add(kit.court);
        yield;
        step = 'built'; for (let i = 0; i < base.length; i++) kit.blocks.push([kit.grand[i], 2, yield base[i]]);
        for (const q of far) kit.far.push(...yield q); state = 'ready'; stats.builds++;
    }
    const still = (m, name, order) => { m.name = 'W2 hill ' + name; m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = order; kit.group.add(m); return m; };
    // The buffers need the renderer: made at the first frame that has one, then the outer and inner cabin models on successive frames.
    function open() {
        const gl = renderer.getContext(), M = kit.mats; if (!kit.arena) { kit.arena = createArena(T, gl, (low ? 200e3 : 440e3) + 350e3 + MOST * 1.15, (low ? 800e3 : 1900e3) + 650e3 + MOST * 2.4); return; }
        if (!kit.model) { kit.model = cabin(device === 'PHONE' ? 1 : 0); return; }
        if (!kit.interiorModel) { kit.interiorModel = cabin(0, 'inside'); kit.glassModel = cabin(0, 'glass'); return; }
        kit.group.name = 'W2 hill'; const g = kit.arena.geometry; kit.ground = createBatch(T, g, M.ground, 'ground', 700); still(kit.ground, 'ground', -3.5); kit.ground.receiveShadow = true;
        // The cabins on their ropes: one model, ten places. The shadows of all that is built: coarse forms, in the shadow map only.
        const model = (b, material, name, count) => {
            const g = new T.InstancedBufferGeometry(), F = new T.InterleavedBuffer(new Float32Array(b.data, 0, b.n * 8), 8), I8 = new T.InterleavedBuffer(new Int8Array(b.data, 0, b.n * 32), 32), U8 = new T.InterleavedBuffer(new Uint8Array(b.data, 0, b.n * 32), 32), A = T.InterleavedBufferAttribute;
            g.setAttribute('position', new A(F, 3, 0));
            g.setAttribute('uv', new A(F, 2, 5));
            g.setAttribute('normal', new A(I8, 4, 12, true));
            g.setAttribute('color', new A(U8, 4, 16, true));
            g.setAttribute('aMat', new A(U8, 4, 28));
            g.setIndex(new T.BufferAttribute(new Uint32Array(b.data.slice(b.n * 32)), 1));
            const at = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), way = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2);
            at.setUsage(T.DynamicDrawUsage);
            way.setUsage(T.DynamicDrawUsage);
            g.setAttribute('iAt', at);
            g.setAttribute('iWay', way);
            g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
            g.instanceCount = 0;
            const mesh = still(new T.Mesh(g, material), name, material.transparent ? 30 : -3);
            mesh.receiveShadow = true;
            return mesh;
        };
        kit.cabins = model(kit.model, M.cabin, 'cabins', CABINS);
        kit.cabinTriangles = kit.model.m / 3;
        kit.interior = model(kit.interiorModel, M.interior, 'interior', 1);
        kit.glass = model(kit.glassModel, M.glass, 'glass', 1);
        kit.bulk = createBatch(T, g, M.ghost, 'bulk', 20); still(kit.bulk, 'bulk', -7); kit.bulk.castShadow = true; kit.bulk.customDepthMaterial = M.solid; kit.bulk.ranges = 0; kit.bulk.onBeforeShadow = () => { kit.bulk._multiDrawCount = kit.bulk.ranges; }; kit.bulk.onBeforeRender = () => { kit.bulk._multiDrawCount = 0; };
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
        still(kit.water, 'water', 3); kit.open = true; scene.add(kit.group); if (renderer.compile) renderer.compile(kit.group, view, scene);
    }
    const linked = () => { const M = kit.mats; for (const m of [M.ground, M.cabin, M.interior, M.glass, ...kit.fountain.materials, M.near, M.mid, M.low, M.far, M.water]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- the ground: which grade of each square is wanted, asked for, put into the buffer, let go
    const outside = (q, x, z) => hyp(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)), WANT = [FINE, ROUGH];
    function release(q, l) { if (q.part[l]) { kit.arena.drop(q.part[l]); q.part[l] = null; kit.dirty = true; } }
    function sweep(x, z) {
        let pending = kit.far.length + kit.done.length + kit.asked; for (const q of kit.cells) { const d = q.d = outside(q, x, z); for (let l = 0; l < 2; l++) { if (q.part[l]) { if (d > WANT[l] + 60) release(q, l); } else if (d < WANT[l] + 40 && !(q.ask & 1 << l) && kit.asked < 24 && !(q.late > clock)) { q.ask |= 1 << l; kit.asked++; const mine = gen; job('cells', { lod: l, ids: [q.id] }, kit.asked & 1).then(([v]) => { if (mine !== gen) return; kit.asked--; kit.done.push([q, l, v]); }); if (d < WANT[l]) pending++; } } }
        // The castle and the stations: the nearest in full as far as the room for them goes.
        const G = kit.nearest ||= kit.grand.slice(); for (const g of G) { const b = g.b; g.d = hyp(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5])); } for (let i = 1; i < G.length; i++) { const v = G[i]; let j = i - 1; for (; j >= 0 && G[j].d > v.d; j--) G[j + 1] = G[j]; G[j + 1] = v; }
        pending += kit.blocks.length; let room = MOST; for (const g of G) { room -= g.size || 45e3; g.full = g.d < FULL && room >= 0; for (let l = 0; l < 2; l++) { const want = l ? g.d < PLAIN : g.full; if (g.part[l]) { if (l ? g.d > PLAIN + 60 : g.d > FULL + 25 || room < 0) release(g, l); } else if (want && !(g.ask & 1 << l) && !(g.late > clock)) { g.ask |= 1 << l; const mine = gen; partOf(g, l).then(v => { if (mine === gen) kit.blocks.push([g, l, v]); }); } if (want && !g.part[l]) pending++; } }
        // Small plants round the eye.
        const R = UNDER + 10; for (let j = Math.floor((z - R - BOX[1]) / PATCH); j <= (z + R - BOX[1]) / PATCH; j++) for (let i = Math.floor((x - R - BOX[0]) / PATCH); i <= (x + R - BOX[0]) / PATCH; i++) { if (i < 0 || j < 0 || i >= PW || j >= kit.rows) continue; const id = j * PW + i; if (kit.under.has(id)) { if (!kit.under.get(id)) pending++; continue; } kit.under.set(id, null); pending++; const mine = gen; job('under', { id, thin: THIN }, 1).then(P => { if (mine !== gen || !kit.under.has(id)) return; const n = P.length / 4, get = reader(P), X = new Float32Array(n), Z = new Float32Array(n); for (let k = 0; k < n; k++) { X[k] = get.x(k); Z[k] = get.z(k); } kit.under.set(id, { P, X, Z, n }); kit.dirty = true; }); }
        for (const id of kit.under.keys()) if (hyp(BOX[0] + (id % PW + 0.5) * PATCH - x, BOX[1] + (Math.floor(id / PW) + 0.5) * PATCH - z) > R + 60) kit.under.delete(id);
        stats.pending = pending;
    }
    function upload(ms) {
        const t0 = performance.now(); let n = 0; while (kit.far.length && (n === 0 || performance.now() - t0 < ms)) { const id = CELLS - kit.far.length, v = kit.far.shift(), p = kit.arena.put(v), q = kit.cells[id]; if (!p) stats.overflow++; q.part[2] = p; if (v.n) { const f = new Float32Array(v.data, 0, v.n * 8); let lo = 1e9, hi = -1e9; for (let i = 1; i < f.length; i += 8) { if (f[i] < lo) lo = f[i]; if (f[i] > hi) hi = f[i]; } q.low = lo - 6; q.top = hi + 10; } n++; kit.dirty = true; if (!kit.far.length) stats.loadMs = performance.now() - began; }
        while (kit.blocks.length && (n === 0 || performance.now() - t0 < ms)) { const [g, l, v] = kit.blocks.shift(); g.ask &= ~(1 << l); n++; if (l === 0) { g.size = v.n; if (!g.full) continue; } const p = kit.arena.put(v); if (!p) { stats.overflow++; g.late = clock + 5; continue; } g.part[l] = p; kit.dirty = shadeDirty = true; }
        while (kit.done.length && (n === 0 || performance.now() - t0 < ms)) { const [q, l, v] = kit.done.shift(); q.ask &= ~(1 << l); n++; if (q.d > WANT[l] + 60) continue; const p = kit.arena.put(v); if (!p) { stats.overflow++; q.late = clock + 5; continue; } q.part[l] = p; kit.dirty = true; } stats.vertices = kit.arena.V.used; stats.peakVertices = Math.max(stats.peakVertices, stats.vertices);
    }

    // ---- the lists of a frame
    // The cards of whole trees are in the index once for each of WAYS directions of looking, the nearest first: where in it a
    // direction begins.
    const wayOf = (u, v) => ((Math.round(Math.atan2(v, u) / WAY) + WAYS) % WAYS) * kit.count * 6;
    const planes = new Float32Array(24), matrix = new T.Matrix4(), before = new Float32Array(32), sortKey = new Float32Array(NEARS), sortId = new Uint32Array(NEARS), sorted = new Uint16Array(NEARS), midId = new Uint32Array(MIDS), midAt = new Uint8Array(MIDS), ring = new Uint32Array(257);
    function frustum(camera) { const m = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, r = i >> 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = Math.hypot(a, b, c) || 1; planes[i * 4] = a / l; planes[i * 4 + 1] = b / l; planes[i * 4 + 2] = c / l; planes[i * 4 + 3] = d / l; } }
    const seesBall = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < -r) return false; return true; }, seesBox = (x0, x1, y0, y1, z0, z1) => { for (let i = 0; i < 24; i += 4) if (planes[i] * (planes[i] > 0 ? x1 : x0) + planes[i + 1] * (planes[i + 1] > 0 ? y1 : y0) + planes[i + 2] * (planes[i + 2] > 0 ? z1 : z0) + planes[i + 3] < 0) return false; return !halls || halls.sees(x0, x1, y0, y1, z0, z1); };
    const send = (m, n) => { m.n = n; m.geometry.instanceCount = n; m.visible = n > 0; if (n) { m.list.clearUpdateRanges(); m.list.addUpdateRange(0, n * 4); m.list.needsUpdate = true; } };
    const copy = (to, k, from, i) => { to[k * 4] = from[i * 4]; to[k * 4 + 1] = from[i * 4 + 1]; to[k * 4 + 2] = from[i * 4 + 2]; to[k * 4 + 3] = from[i * 4 + 3]; };
    function lists(eye) {
        const { x, y, z } = eye, K = kit, A = K.near.list.array, B = K.mid.list.array, D = K.low.list.array, P = K.places; let near = 0, mid = 0, small = 0, tris = 0; K.ground.begin(); K.distant.begin();
        stats.built = 0; for (const g of K.grand) { const b = g.b; if (!seesBox(b[0], b[3], b[1], b[4], b[2], b[5])) continue; const d = hyp(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5])), p = d < FULL + 12 && g.part[0] || d < PLAIN + 30 && g.part[1] || g.part[1] || g.part[2]; if (p) { K.ground.add(p.i, p.m, d); stats.built += p.m / 3; } }
        const O = K.byDistance ||= K.cells.slice(); for (const q of O) q.d = outside(q, x, z);
        for (let i = 1; i < O.length; i++) { const v = O[i]; let j = i - 1; for (; j >= 0 && O[j].d > v.d; j--) O[j + 1] = O[j]; O[j + 1] = v; }
        for (const q of O) {
            const d = q.d; if (!q.part[2]) continue; if (seesBox(q.x0, q.x1, q.low, q.top, q.z0, q.z1)) { const p = d < FINE && q.part[0] || d < ROUGH && q.part[1] || q.part[0] || q.part[2]; K.ground.add(p.i, p.m, d); }
            if (!q.trees || !seesBox(q.x0 - 5, q.x1 + 5, q.lo, q.hi, q.z0 - 5, q.z1 + 5)) continue; const a = K.start[q.id], b = K.start[q.id + 1]; if (hyp(Math.max(Math.abs(x - q.x0), Math.abs(x - q.x1)), Math.max(Math.abs(z - q.z0), Math.abs(z - q.z1))) > MID - 14) K.distant.add(wayOf(q.x - x, q.z - z) + a * 6, (b - a) * 6, d);
            if (d > MID) continue; for (let i = a; i < b; i++) { const u = K.X[i] - x, v = K.Z[i] - z, e = u * u + v * v; if (e > MID * MID) continue; const h = (P[i * 4 + 1] & 0xffff) * 0.005 - 10; if (!seesBall(K.X[i], h + 9, K.Z[i], 15)) continue; if (e < NEAR * NEAR && near < NEARS) { sortKey[near] = e; sorted[near] = near; sortId[near++] = i; } if (e > (NEAR - 6) * (NEAR - 6) && mid < MIDS) { midId[mid] = i; midAt[mid] = Math.min(255, Math.sqrt(e) * 2); ring[midAt[mid++] + 1]++; } }
        }
        for (let i = 1; i < near; i++) { const v = sorted[i], key = sortKey[v]; let j = i - 1; for (; j >= 0 && sortKey[sorted[j]] > key; j--) sorted[j + 1] = sorted[j]; sorted[j + 1] = v; } for (let i = 0; i < near; i++) copy(A, i, P, sortId[sorted[i]]);
        // The middle ones from the nearest on as well (to half a metre): what stands behind another is then not painted first.
        for (let i = 0; i < 256; i++) ring[i + 1] += ring[i]; for (let i = 0; i < mid; i++) copy(B, ring[midAt[i]]++, P, midId[i]); ring.fill(0);
        for (const u of K.under.values()) if (u && u.n) { for (let i = 0; i < u.n && small < LOWS; i++) { const a = u.X[i] - x, b = u.Z[i] - z; if (a * a + b * b > UNDER * UNDER) continue; if (!seesBall(u.X[i], (u.P[i * 4 + 1] & 0xffff) * 0.005 - 9.4, u.Z[i], 2.6)) continue; copy(D, small++, u.P, i); } }
        send(K.near, near); send(K.mid, mid); send(K.low, small); K.ground.end(); K.distant.end(); K.ground.visible = K.ground._multiDrawCount > 0; K.distant.visible = K.distant._multiDrawCount > 0;
        tris = near * K.quads[0] * 2 + mid * K.quads[1] * 2 + small * K.quads[2] * 2 + K.ground.triangles + K.distant.triangles; Object.assign(stats, { near, mid, low: small, far: K.distant.triangles / 2, ground: K.ground.triangles, triangles: tris });
    }
    // Cabins one sees, where they were when the figures of this frame were put in their places.
    function putCabin(mesh, n, k) {
        const P = ride.poses, A = mesh.geometry.attributes, a = A.iAt.array, w = A.iWay.array;
        a[n * 4] = P[k]; a[n * 4 + 1] = P[k + 1]; a[n * 4 + 2] = P[k + 2]; a[n * 4 + 3] = P[k + 5]; w[n * 2] = P[k + 3]; w[n * 2 + 1] = P[k + 4];
    }
    function showCabins(mesh, n) {
        mesh.visible = n > 0;
        mesh.geometry.instanceCount = n;
        const A = mesh.geometry.attributes;
        if (n) A.iAt.needsUpdate = A.iWay.needsUpdate = true;
    }
    function cabins(eye) {
        const P = ride.poses, inside = ride.inside;
        let n = 0;
        for (let i = 0; i < CABINS; i++) {
            const k = i * POSE;
            if (i === inside) {
                putCabin(kit.interior, 0, k);
                putCabin(kit.glass, 0, k);
            } else if (hyp(P[k] - eye.x, P[k + 2] - eye.z) <= (device === 'PHONE' ? 420 : 900) && seesBall(P[k], P[k + 1] + 2, P[k + 2], 4)) putCabin(kit.cabins, n++, k);
        }
        showCabins(kit.cabins, n);
        showCabins(kit.interior, inside >= 0 ? 1 : 0);
        showCabins(kit.glass, inside >= 0 ? 1 : 0);
        stats.cabins = n + (inside >= 0 ? 1 : 0);
    }
    let shadeDirty = true; const cast = { on: false, x: 0, z: 0, u: 0, v: 0 };
    function shades() {
        const g = kit.shade, V = kit.mats.shared.uSunDir.value, on = !!(sunLight && sunLight.castShadow && sunLight.visible && V.y > 0.03 && !(device === 'PHONE' && kit.mats.shared.uNight.value > 0.6)), at = on ? sunLight.target.position : V;
        if (!shadeDirty && on === cast.on && Math.abs(at.x - cast.x) + Math.abs(at.z - cast.z) < 3 && Math.abs(V.x - cast.u) + Math.abs(V.z - cast.v) < 0.004) return;
        shadeDirty = false; cast.on = on; cast.x = at.x; cast.z = at.z; cast.u = V.x; cast.v = V.z; g.begin();
        if (on) { const s = sunLight.shadow.camera, half = s.right || 70, tx = sunLight.target.position.x, tz = sunLight.target.position.z, l = hyp(V.x, V.z) || 1, long = Math.min(170, 22 * l / V.y), ux = V.x / l, uz = V.z / l, way = wayOf(-ux, -uz); for (const q of kit.cells) { if (!q.trees || !q.part[2]) continue; const dx = q.x - tx, dz = q.z - tz, a = dx * ux + dz * uz, b = Math.abs(dx * uz - dz * ux); if (b < half + 52 && a > -half - 52 && a < half + 52 + long) g.add(way + kit.start[q.id] * 6, (kit.start[q.id + 1] - kit.start[q.id]) * 6, -a); } }      // from the sun's side: what stands in a shadow already costs nothing
        g.end(true); g.ranges = g._multiDrawCount; g.visible = g.ranges > 0; stats.shade = g.triangles;
        const s = kit.bulk; s.begin(); if (on) { const half = (sunLight.shadow.camera.right || 70) + 5, tx = sunLight.target.position.x, tz = sunLight.target.position.z, l = hyp(V.x, V.z) || 1, ux = V.x / l, uz = V.z / l; for (const q of kit.grand) { const p = q.part[2], b = q.b; if (!p) continue; const long = Math.min(260, (b[4] - b[1]) * l / V.y), x0 = b[0] - half, x1 = b[3] + half, z0 = b[2] - half, z1 = b[5] + half; if (tx > x0 - Math.max(0, ux) * long && tx < x1 + Math.max(0, -ux) * long && tz > z0 - Math.max(0, uz) * long && tz < z1 + Math.max(0, -uz) * long) s.add(p.i, p.m, q.i); } } s.end(false); s.ranges = s._multiDrawCount; s.visible = s.ranges > 0;
    }

    // The text table of index.html has no name for the mountain yet. A label that is no key is shown as it is; the button and the title
    // of the travel menu also follow a change of language.
    const ICON = '\u{1F341}', name = () => say(NAMES.hill), sound = installSound();
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const put = () => { const text = name(), title = document.getElementById('wm-sel-name'); for (const el of [document.querySelector('[data-map-location="HILL"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text; }, watch = new MutationObserver(put);
        for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
    }

    function dispose() {
        gen++; waiting.clear(); slow = []; current = null; stop(); if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetHill(); });
        if (kit) { scene.remove(kit.group); for (const m of [kit.near, kit.mid, kit.low]) m?.geometry.dispose(); kit.index?.dispose(); kit.water?.geometry.dispose(); if (kit.fountain) { kit.fountain.dispose(); for (const m of kit.fountain.materials) m.dispose(); } kit.arena?.dispose(); kit.cabins?.geometry.dispose(); kit.interior?.geometry.dispose(); kit.glass?.geometry.dispose(); for (const t of kit.textures) t.dispose(); if (kit.mats) for (const k in kit.mats) if (kit.mats[k].isMaterial) kit.mats[k].dispose(); dropSolids(); kit = null; } moving.floorAt = null; ride.leave();
        halls?.dispose(); sound.set(0); if (state !== 'idle') stats.disposals++; state = 'idle'; stats.ready = false; stats.pending = stats.triangles = stats.vertices = 0;
    }
    const away = (x, z) => inRing(REGION, x, z) ? 0 : toRing(REGION, x, z);
    let loading = null; const start = () => build().catch(e => { console.error('hill', e); });
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v)); if (d > (leave ? leave(x, z) : REACH.unload)) { if (state !== 'idle') dispose(); return; } if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs); if (kit?.solids) solids(x, z, u, v, force); if (kit?.walls) stones(x, z, u, v, force); if (halls) halls.update(x, z, u, v, dt, force);
        if (kit?.open && !force) { moving.floorAt = ride.floorAt; ride.update(dt); }
        if (kit?.mats) { const S = kit.mats.shared; clock = (clock + dt) % 3600; S.uTime.value = clock; lightMaterials(S, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog); if (sky) mirrorSky(S, sky); }
        kit?.fountain?.tick(dt);
        if (kit?.flow && view) { const e = view.position; sound.set(loudness(e.x, e.y, e.z, kit.flow.foot, kit.flow.lip)); }
        if (kit && state === 'ready' && renderer) { if (!kit.open) open(); else if (kit.compiled || linked()) { kit.compiled = true; upload(stats.ready ? 1.6 : 4); sweep(view.position.x, view.position.z); if (!kit.far.length && !stats.pending) stats.ready = true; } }
        const ms = performance.now() - t0; if (!force) spent(ms, state);
    }
    // Before a frame is drawn, with the final camera. Nothing is listed anew while neither the camera nor what is loaded moves.
    function attach(r, camera) {
        renderer = r; view = camera; if (halls) halls.attach(r, camera, kit?.mats?.shared); if (!kit?.open || !kit.compiled) return; camera.updateMatrixWorld(); const t0 = performance.now(), m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements; let same = !kit.dirty; for (let i = 0; i < 16; i++) { if (before[i] !== Math.fround(m[i]) || before[16 + i] !== Math.fround(p[i])) same = false; before[i] = m[i]; before[16 + i] = p[i]; }
        const fountain = kit.fountain, centre = fountain.list[0], eye = camera.position;
        if (!same) { frustum(camera); lists(camera.position); shadeDirty ||= kit.dirty; kit.dirty = false; } else frustum(camera);
        kit.court.visible = hyp(eye.x - centre.x, eye.z - centre.z) < 180 && seesBall(centre.x, centre.y + 2, centre.z, 5);
        if (kit.court.visible) fountain.update(eye.x, eye.z);
        cabins(eye); shades(); stats.listMs = performance.now() - t0;
    }
    return {
        holds, stats, update, attach, dispose, ride, halls, clampCamera: (p, x, y, z) => ride.eye(p) || halls && halls.clampCamera(p, x, y, z, view?.position === p ? view : null) || (kit?.walls ? clampBy(kit.walls, p, x, y, z) : false), map: mapLayer(), spawn: SPAWN, icon: ICON, get label() { return name(); }, sound, REACH, levels: [NEAR, MID, UNDER, FINE, ROUGH],
        load: () => { if (state === 'idle') loading = start(); return loading; },
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        get settled() { return stats.ready && !stats.pending; }, get state() { return state; }, get group() { return kit?.group; }, get kit() { return kit; }, roads: ROAD, land, cellOf, CELL, COLS, liveBodies: () => [...used.values(), ...[...bricks.values()].filter(b => b.on), ...halls ? halls.liveBodies() : []]
    };
}
