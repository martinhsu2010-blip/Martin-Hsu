// T-060: Starlight Park, loaded by ../index.js only with ?park=1 and streamed like the mountain (../hill/index.js).
//
//   solid    ground, buildings, tracks, things: parts in three forms in one buffer (../tokyo/arena.js), one draw
//   leaves   trees, tile by tile in three forms, in the same buffer; one draw
//   movers   cars, cabins, horses: vertices bound to bones (motion.js), one draw
//   lights   bulbs and lamps as points, one draw; spray, fireworks, searchlights: one each while they are to be seen
//   shade    the coarse forms of all that, in the shadow map only
// Planning, painting and geometry run in two workers; without them the same jobs run here in slices.
import { TAU, SITE, CASTLE, LAKES, FALLS, WASH, REGION, inRing, toRing, landAt, LINES, PLAZAS, PLAZA, RIVER, POOL, PARKING, BOX, offWater, clamp } from './plan.js';
import { land, state as groundState, holds, SPAWN, NAMES, say, groundAt } from './land.js';
import { DECKS, addDeck, clearDecks } from './decks.js';
import { createMotion, WHEEL, SHIP, TRAINS } from './motion.js';
import { take, tracks } from './tracks.js';
import { paintSigns } from './signs.js';
import { createShow } from './show.js';
import { atNight, HALF, ROUTE, offRoute } from './parade.js';
import { createSound } from './sound.js';
import { postSteps, wayOut } from './posts.js';
import { playSteps } from './plays.js';
import { createPlay } from './play.js';
import { createWallet } from './wallet.js';
import { noiseMaker } from './around.js';
import { createMaterials, noiseTexture, sheetTexture, chartTexture, boneTexture, signTexture, rockTexture, lightMaterials, mirrorSky } from './material.js';
import { createArena, createBatch, STRIDE } from '../tokyo/arena.js';
const hyp = Math.hypot; export const SOLID = 7, REACH = { load: 700, unload: 950, bodies: 13, maxBodies: 60, sliceMs: 3, carts: 24, maxCarts: 10 }, KINDS = 5;
// By profile, for each class of parts (jobs.js: ground, rides and houses, things, trees, flat things): within which distance the full
// form, the plain form; beyond which nothing. Then the cars of rides; vertices and indices of the buffer.
export const LEVELS = {
    PHONE_LOW: { at: [[0, 90, 9e3], [0, 95, 9e3], [0, 34, 210], [0, 26, 9e3], [0, 90, 500]], cars: [0, 60, 420], room: [376e3, 990e3] }, PHONE_MED: { at: [[0, 150, 9e3], [22, 150, 9e3], [14, 60, 300], [11, 47, 9e3], [40, 150, 900]], cars: [18, 90, 600], room: [736e3, 1.64e6] },
    TABLET: { at: [[0, 240, 9e3], [60, 260, 9e3], [30, 120, 520], [26, 98, 9e3], [80, 240, 9e3]], cars: [36, 160, 1200], room: [1.34e6, 2.9e6] }, IGPU: { at: [[0, 240, 9e3], [60, 260, 9e3], [28, 115, 520], [26, 98, 9e3], [80, 240, 9e3]], cars: [36, 160, 1200], room: [1.34e6, 2.9e6] },
    DESKTOP: { at: [[0, 320, 9e3], [110, 380, 9e3], [46, 170, 800], [40, 140, 9e3], [120, 320, 9e3]], cars: [60, 240, 2e3], room: [1.98e6, 4.2e6] }
};
// Big blocks from the front of the buffer, small ones from its end: the holes that small ones leave do not split the room of the big ones.
export const tidy = (space, small) => { const front = space.take.bind(space); space.take = n => { if (n >= small) return front(n); const { at, len } = space; for (let i = at.length - 1; i >= 0; i--) if (len[i] >= n) { const a = at[i] + len[i] - n; if ((len[i] -= n) === 0) { at.splice(i, 1); len.splice(i, 1); } space.used += n; return a; } return -1; }; };
// For the small map: paths, roads, rails, lakes, houses.
export function mapLayer() {
    const X = REGION.map(p => p[0]), Z = REGION.map(p => p[1]), ring = (x, z, a, b = a, n = 24) => Array.from({ length: n }, (_, i) => [x + a * Math.cos(i / n * TAU), z + b * Math.sin(i / n * TAU)]), box = (x, z, a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]], thin = l => { const P = l.pts.filter((_, i) => i % 3 === 0).map(p => [p[0], p[1]]); P.push(l.loop ? P[0] : l.pts.at(-1)); return P; }, of = k => LINES.filter(l => l.kind === k).map(thin), s = SITE;
    return { roads: of('road').map(p => ['coast', p]), paths: of('path'), rails: of('rail'), kart: of('kart'), squares: [...PLAZAS.map(p => ring(p.x, p.z, p.r)), box((PARKING[0] + PARKING[2]) / 2, (PARKING[1] + PARKING[3]) / 2, (PARKING[2] - PARKING[0]) / 2, (PARKING[3] - PARKING[1]) / 2)], lakes: [...LAKES.map(l => ring(l.x, l.z, l.rx, l.rz)), box(POOL.x, POOL.z, POOL.hx, POOL.hz)], river: ring(RIVER.x, RIVER.z, RIVER.rx - RIVER.wide / 2, RIVER.rz - RIVER.wide / 2, 40), rocks: [ring(-362, 1867, 11, 9), ring(6, 2086, 22, 13), ring(34, 2094, 14, 12)], houses: [box(CASTLE.x, CASTLE.z, 13, 9), box(CASTLE.x - 23, CASTLE.z, 11, 6), box(CASTLE.x + 23, CASTLE.z, 11, 6), box(s.glass.x, s.glass.z, 17, 8), ring(s.tree.x, s.tree.z, 6), ring(s.start.x, s.start.z, 6), ring(s.spire.x, s.spire.z, 5), box(214, 1557, 45, 20), box(-84, 2160, 23, 15), box(-470, 1637, 26, 6), box(PLAZA.bumper.x, PLAZA.bumper.z, 21, 12), box(s.maze.x, s.maze.z, 30, 22)], region: REGION, names: NAMES, tint: { colour: [126, 176, 96], box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], inside: (x, z) => holds(x, z) && inRing(REGION, x, z) } };
}
// Boxes that keep one from walking into a car of a ride: half sizes and the height of the middle over the bone.
// When a log of the flume plunges into the lake, and how many seconds later the next one does (the clock of the rides is that of the shaders).
const plungeAt = () => { const c = tracks().flume; let i = 0; while (i < c.n && c.S[i] < c.drop[1] - 7) i++; return [c.W[i], c.time / TRAINS.flume.trains]; };
const CARTS = { steel: [0.85, 0.75, 1.4, 0.6], wood: [0.85, 0.7, 1.3, 0.6], mine: [0.6, 0.6, 0.95, 0.5], family: [0.6, 0.6, 0.95, 0.5], flume: [0.75, 0.5, 1.9, 0.3], train: [1.05, 1.3, 3.0, 1.4], kart: [0.7, 0.45, 1.0, 0.45], bumper: [0.85, 0.5, 0.95, 0.5], cups: [0.8, 0.6, 0.8, 0.6], carousel: [0.25, 0.7, 0.75, 0.2] };

export function installPark({ THREE: T, CANNON: C, scene, physicsWorld, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, sky = null, state: game = null, audio = null, rides = null, crowd = null}) {
    const device = profile.split('_')[0], low = profile === 'PHONE_LOW', phone = device === 'PHONE', L = LEVELS[profile] || LEVELS[phone ? 'PHONE_MED' : device] || LEVELS.TABLET, RAW = groundState();
    const stats = { builds: 0, disposals: 0, maxSliceMs: 0, maxStep: '', slices: [], loadMs: 0, live: 0, peak: 0, dropped: 0, bodiesMade: 0, carts: 0, floats: 0, ready: false, pending: 0, overflow: 0, triangles: 0, solid: 0, leaves: 0, movers: 0, shade: 0, lights: 0, parts: 0, items: 0, trees: 0, vertices: 0, peakVertices: 0, listMs: 0, worker: true };
    let state = 'idle', kit = null, renderer = null, view = null, hemi = null, gen = 0, began = 0, clock = 0;

    // ---- jobs: on two workers, or here a slice per frame. Every worker begins with the ground as dig() left it: the plan levels it.
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false;
    const waiting = new Map(), here = w => { slow.push(w); }, stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('park job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; w.postMessage({ id: 0, job: 'start', args: { state: RAW } }); }
            catch (_) { sorry = true; stats.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    function slice(ms) {
        const t0 = performance.now();
        while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { jobs = m.JOBS; }); } return; }
            if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('park job', e); current = null; continue; }
            if (r.done) { current.w.done(r.value.value); current = null; }
            if (performance.now() - t0 > ms) return;
        }
    }

    // ---- colliders: a body for each box near the player and the car, and boxes that ride along with the cars of rides
    const bricks = new Map(), close = [], keep = new Set(), UP = new C.Vec3(0, 1, 0), near = [], thin = []; let lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN;
    const reach = (S, k, x, z) => { const dx = x - S[k], dz = z - S[k + 2], c = Math.cos(S[k + 6]), s = Math.sin(S[k + 6]); return hyp(Math.max(0, Math.abs(dx * c - dz * s) - S[k + 3]), Math.max(0, Math.abs(dx * s + dz * c) - S[k + 5])); };
    const settle_ = b => { b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.previousQuaternion.copy(b.quaternion); b.interpolatedQuaternion.copy(b.quaternion); b.aabbNeedsUpdate = true; };
    function solids(x, z, u, v, force) {
        if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 1.5 && (u - lastU) ** 2 + (v - lastV) ** 2 < 1.5) return; lastX = x; lastZ = z; lastU = u; lastV = v; const S = kit.solids, R = REACH.bodies; close.length = 0; keep.clear();
        for (let q = 0; q < 2; q++) { const a = q ? u : x, b = q ? v : z; if (q && (a - x) ** 2 + (b - z) ** 2 < 4) break; const i = Math.floor((a - BOX[0]) / 16), j = Math.floor((b - BOX[1]) / 16); if (i < 0 || j < 0 || i >= kit.cols || j >= kit.rows) continue; for (let k = kit.first[j * kit.cols + i]; k < kit.first[j * kit.cols + i + 1]; k++) { const n = kit.order[k], d = reach(S, n * SOLID, a, b); if (d < R) close.push([d, n]); } }
        close.sort((a, b) => a[0] - b[0]); if (close.length > REACH.maxBodies) { if (close[REACH.maxBodies][0] < 6) stats.dropped++; close.length = REACH.maxBodies; } for (const c of close) keep.add(c[1]);
        for (const [i, b] of bricks) if (b.on && !keep.has(i)) { physicsWorld.removeBody(b); b.on = false; stats.live--; if (bodyCap) bodyCap.live--; } if (bricks.size > 700) for (const [i, b] of bricks) if (!b.on) bricks.delete(i);
        for (const [, i] of close) {
            let b = bricks.get(i); if (b?.on) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; }
            if (!b) { const k = i * SOLID; b = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(S[k + 3], S[k + 4] / 2, S[k + 5]))); b.position.set(S[k], S[k + 1] + S[k + 4] / 2, S[k + 2]); b.quaternion.setFromAxisAngle(UP, S[k + 6]); settle_(b); b.updateAABB(); b.cityBlock = { x: Math.floor(S[k] / 120), z: Math.floor(S[k + 2] / 120), margin: 9 + Math.max(S[k + 3], S[k + 5]) }; b.park = i; stats.bodiesMade++; bricks.set(i, b); }
            b.on = true; physicsWorld.addBody(b); stats.live++; if (bodyCap) bodyCap.live++;
        }
        near.length = thin.length = 0; for (const b of bricks.values()) if (b.on) (Math.max(b.shapes[0].halfExtents.x, b.shapes[0].halfExtents.z) > 0.55 ? near : thin).push(b.park); physicsWorld.broadphase.dirty = true; stats.peak = Math.max(stats.peak, stats.live + stats.carts);
    }
    // Cars: kinematic boxes, taken from a small stock; they push what stands in their way. No cityBlock: those are for what never moves.
    const stock = [], found = []; let cartClock = 0; const q1 = new T.Quaternion(), m1 = new T.Matrix4();
    function carts(x, y, z, dt) {
        cartClock += dt; const M = kit.motion.M; if (cartClock > 0.25) { cartClock = 0; found.length = 0; for (const r of kit.motion.list) { const H = CARTS[r.id]; if (!H || hyp(r.x - x, r.z - z) > r.r + REACH.carts + 25) continue; for (let b = r.from; b < r.from + r.count; b++) { const k = b * 12, d = hyp(M[k + 3] - x, M[k + 11] - z); if (d < REACH.carts && Math.abs(M[k + 7] - y) < 7) found.push([d, b, H]); } } found.sort((a, b) => a[0] - b[0]); if (found.length > REACH.maxCarts) found.length = REACH.maxCarts;
            for (const s of stock) if (s.on && !found.some(f => f[1] === s.bone)) { physicsWorld.removeBody(s.body); s.on = false; stats.carts--; if (bodyCap) bodyCap.live--; physicsWorld.broadphase.dirty = true; }
            for (const [, bone, H] of found) { if (stock.some(s => s.on && s.bone === bone)) continue; if (bodyCap && bodyCap.live >= bodyCap.max) break; let s = stock.find(s => !s.on && s.H === H); if (!s) { const body = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: material || undefined }); body.addShape(new C.Box(new C.Vec3(H[0], H[1], H[2]))); body.park = -1; stock.push(s = { body, H, on: false, bone: -1 }); stats.bodiesMade++; } s.bone = bone; s.on = true; place(s, M, 0); physicsWorld.addBody(s.body); stats.carts++; if (bodyCap) bodyCap.live++; physicsWorld.broadphase.dirty = true; } }
        for (const s of stock) if (s.on) place(s, M, dt);
    }
    function place(s, M, dt) { const k = s.bone * 12, b = s.body, h = s.H[3], x = M[k + 3] + M[k + 1] * h, y = M[k + 7] + M[k + 5] * h, z = M[k + 11] + M[k + 9] * h; if (dt > 0) b.velocity.set(clamp((x - b.position.x) / dt, -40, 40), clamp((y - b.position.y) / dt, -40, 40), clamp((z - b.position.z) / dt, -40, 40)); else b.velocity.set(0, 0, 0); b.position.set(x, y, z); m1.set(M[k], M[k + 1], M[k + 2], 0, M[k + 4], M[k + 5], M[k + 6], 0, M[k + 8], M[k + 9], M[k + 10], 0, 0, 0, 0, 1); q1.setFromRotationMatrix(m1); b.quaternion.set(q1.x, q1.y, q1.z, q1.w); settle_(b); }
    // The floats of the parade. What can move near their loop is looked up four times a second, what is close to one of them each time; the parade waits for it
    // (parade.js). Each float near the player or the car is a box that moves with it.
    const floats = [], movable = [], things = [], [rx0, rx1, rz0, rz1] = ROUTE.reduce((b, p) => [Math.min(b[0], p[0] - 9), Math.max(b[1], p[0] + 9), Math.min(b[2], p[1] - 9), Math.max(b[3], p[1] + 9)], [1e9, -1e9, 1e9, -1e9]); let look = 9, met = false;
    function parade(dt, on, x, z, u, v) {
        const P = kit.motion.parade; if ((look += dt) > 0.25) { look = 0; movable.length = 0; for (const b of physicsWorld.bodies) if (b.type === C.Body.DYNAMIC && b.position.x > rx0 - 12 && b.position.x < rx1 + 12 && b.position.z > rz0 - 12 && b.position.z < rz1 + 12) movable.push(b); }
        things.length = 0; for (const b of movable) { const a = b.aabb.lowerBound, e = b.aabb.upperBound, p = b.position, w = Math.min((e.x - a.x) / 2, 9), d = Math.min((e.z - a.z) / 2, 9), h = Math.min((e.y - a.y) / 2, 5), V = b.velocity; things.push([p.x + clamp(V.x * 0.4, -4, 4), p.z + clamp(V.z * 0.4, -4, 4), w, d, p.y - h, p.y + h]); if (V.x * V.x + V.z * V.z > 1) things.push([p.x, p.z, w, d, p.y - h, p.y + h]); }
        // People who have not made room yet: it waits for them, too.
        if (on && kit.folk?.on) for (const p of kit.folk.visitors.near().people) if (p.dist < 90 && !p.going && offRoute(p.x, p.z) < HALF[0] + 0.3) things.push([p.x, p.z, 0.25, 0.25, p.y, p.y + 1.7]);
        P.step(dt, on, things, on && !met); met = true;
        P.floats.forEach((f, i) => {
            const near_ = f.show === 1 && Math.min(hyp(f.x - x, f.z - z), hyp(f.x - u, f.z - v)) < REACH.carts + 6; let s = floats[i];
            if (!near_) { if (s?.on) { physicsWorld.removeBody(s.body); s.on = false; stats.floats--; if (bodyCap) bodyCap.live--; physicsWorld.broadphase.dirty = true; } return; }
            if (!s) { const body = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: material || undefined }); body.addShape(new C.Box(new C.Vec3(...HALF))); body.park = -2; s = floats[i] = { body, on: false }; }
            const b = s.body; b.velocity.set(0, 0, 0); if (f.v > 0) b.velocity.set(Math.sin(f.a) * f.v, 0, Math.cos(f.a) * f.v); b.position.set(f.x, f.y + HALF[1], f.z); b.quaternion.setFromAxisAngle(UP, f.a); settle_(b); if (!s.on) { if (bodyCap && bodyCap.live >= bodyCap.max) return; s.on = true; physicsWorld.addBody(b); stats.floats++; if (bodyCap) bodyCap.live++; physicsWorld.broadphase.dirty = true; }
        });
    }
    function dropSolids() { for (const s of floats) if (s?.on) { physicsWorld.removeBody(s.body); if (bodyCap) bodyCap.live--; } floats.length = movable.length = 0; stats.floats = 0; met = false; for (const b of bricks.values()) if (b.on) { physicsWorld.removeBody(b); if (bodyCap) bodyCap.live--; } bricks.clear(); for (const s of stock) if (s.on) { physicsWorld.removeBody(s.body); if (bodyCap) bodyCap.live--; } stock.length = 0; found.length = near.length = thin.length = 0; stats.live = stats.carts = 0; lastX = lastZ = lastU = lastV = NaN; physicsWorld.broadphase.dirty = true; }
    // The camera stays on this side of a wall.
    function clampCamera(p, sx, sy, sz) {
        if (!kit?.solids || !near.length && !thin.length) return false; const S = kit.solids, dx = p.x - sx, dy = p.y - sy, dz = p.z - sz; let best = 1; if (dx * dx + dy * dy + dz * dz > 900) return false;
        // A post does not hold the camera back, unless it would stand in it.
        for (let q = 0; q < near.length + thin.length; q++) { const post = q >= near.length, n = post ? thin[q - near.length] : near[q], k = n * SOLID, c = Math.cos(S[k + 6]), s = Math.sin(S[k + 6]), ox = sx - S[k], oz = sz - S[k + 2], o = [ox * c - oz * s, sy - S[k + 1] - S[k + 4] / 2, ox * s + oz * c], d = [dx * c - dz * s, dy, dx * s + dz * c], h = [S[k + 3] + 0.25, S[k + 4] / 2, S[k + 5] + 0.25]; let a = 0, b = 1, out = false; for (let e = 0; e < 3; e++) { if (Math.abs(o[e]) > h[e]) out = true; if (Math.abs(d[e]) < 1e-6) { if (Math.abs(o[e]) > h[e]) b = -1; continue; } const g = (-h[e] - o[e]) / d[e], q = (h[e] - o[e]) / d[e]; a = Math.max(a, Math.min(g, q)); b = Math.min(b, Math.max(g, q)); } if (out && a < b && (!post || a < best && b >= best)) best = Math.min(best, a); }
        if (best >= 1) return false; p.x = sx + dx * best; p.y = sy + dy * best; p.z = sz + dz * best; return true;
    }

    // ---- the player on the rides (ride.js). Rides that were stopped for him gather way again once he has left.
    const clear = (x, z, y) => { const S = kit.solids; if (x < BOX[0] || z < BOX[1] || x >= BOX[2] || z >= BOX[3]) return false; const c = Math.floor((z - BOX[1]) / 16) * kit.cols + Math.floor((x - BOX[0]) / 16); for (let k = kit.first[c]; k < kit.first[c + 1]; k++) { const n = kit.order[k] * SOLID; if (S[n + 1] < y + 1.7 && S[n + 1] + S[n + 4] > y + 0.25 && reach(S, n, x, z) < 0.6) return false; } return true; };
    let burst = -99; const easing = [], NONE = [], settled = () => state === 'ready' && kit.open && kit.compiled, from = rides?.add({ posts: () => settled() && kit.posts || NONE }); let hidden = -1;
    // Stage D: what it costs, what one has collected, and all there is to do besides the rides.
    const book = () => globalThis.__VH?.SAVE || null, wallet = createWallet({ state: game, save: book, now: () => Date.now(), write() { const S = book(); if (!S || !game) return; S.cash = game.cash; try { localStorage.setItem(globalThis.__VH_W2_ACTIVE ? 'vh_save_w2' : 'vh_save', JSON.stringify(S)); } catch (_) { /* not kept */ } const el = document.getElementById('hud-cash'); if (el) el.textContent = Math.floor(game.cash).toLocaleString(); } });
    const play = rides ? rides.play = createPlay({ ...rides.kit, wallet, attach: (r, c) => attach(r, c), here: () => settled() && !!view && inRing(REGION, rides.kit.player.position.x, rides.kit.player.position.z), posts: () => kit?.plays || NONE }) : null; rides?.add({ posts: () => settled() && kit.plays || NONE });
    const admit = id => { const r = wallet.admit(id); if (r.how === 'ticket') play.host.note(say([`Ticket: $${r.price}`, `單次票 $${r.price}`])); else if (r.how === 'free') play.host.note(say(['Here is a free day pass: all rides for 24 hours', '送您免費一日券：24 小時內設施任意搭乘']), { seconds: 6 }); return r; }, cost = id => wallet.pass ? say(wallet.pass === 'gold' ? ['Golden pass', '金卡'] : ['Day pass', '一日券']) : wallet.cash >= wallet.fare(id) ? say([`Ticket $${wallet.fare(id)}`, `單次票 $${wallet.fare(id)}`]) : say(['Free day pass', '免費一日券']);
    function* posts() { const M = kit.motion, list = yield* postSteps(kit.where, M, () => clock, clear); for (const p of list) { const r = p.ride, turns = p.def.turns || p.id === 'wheel' || p.id === 'tubes'; Object.assign(p, { from, ready: settled, attach: (r, c) => attach(r, c), settle: () => { const i = easing.findIndex(e => e.r === r); if (i >= 0) easing.splice(i, 1); if (r) r.move(clock + r.shift, M.M, r.from); rides.on.P.write?.(); kit.bones.needsUpdate = true; }, line: z => z === p.zones[0] && kit?.folk?.on ? kit.folk.lineOf(p.id) : null, end: P => { if (r && turns) easing.push({ r, rate: P.rate || 0, soft: !!p.def.soft }); }, cost: () => cost(p.id), admit: () => admit(p.id), left: () => play.stamp(p.id) }); } return list; }
    const turnCup = (b, a) => { const M = kit.motion.M, c = Math.cos(a), s = Math.sin(a), k = b * 12; for (let r = 0; r < 12; r += 4) { const X = M[k + r], Z = M[k + r + 2]; M[k + r] = X * c - Z * s; M[k + r + 2] = X * s + Z * c; } };
    function gather(dt) { for (let i = easing.length - 1; i >= 0; i--) { const e = easing[i]; e.rate = Math.min(1, e.rate + dt / 5); e.r.shift += dt * (e.rate - 1); if (e.soft) e.r.soft = e.rate; if (e.rate === 1) { easing.splice(i, 1); } } }

    // ---- loading. What runs between two yields of steps() is one slice of the main thread.
    let step = ''; const spent = (ms, name) => { stats.slices.push(ms); if (stats.slices.length > 4000) stats.slices.splice(0, 2000); if (ms > stats.maxSliceMs) { stats.maxSliceMs = ms; stats.maxStep = name; } };
    async function build() { const mine = ++gen, it = steps(); for (let v; ;) { const t0 = performance.now(), r = it.next(v); spent(performance.now() - t0, step); if (r.done) return; v = await (r.value || new Promise(next => setTimeout(next, 4))); if (mine !== gen) return; } }
    // The photograph of the rock is the desert's: decoded off the main thread where the browser can.
    const drawn = url => new Promise((done, no) => { const i = new Image(); i.onload = () => done(i); i.onerror = no; i.src = url; }).then(i => i.decode ? i.decode().then(() => i, () => i) : i);
    const picture = name => { const url = new URL('../../../textures/polyhaven/rock_face/' + name, import.meta.url).href; return typeof createImageBitmap === 'function' ? fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(() => drawn(url)) : drawn(url); };
    function* steps() {
        state = 'loading'; began = performance.now(); step = 'start'; const plan = job('plan', {}, 0), leaves = job('leaves', {}, 1), grain = job('noise', {}, 1), boards = job('signs', { scale: phone ? 0.5 : 1 }, 1); yield;
        const P = yield plan; step = 'plan'; land.H = P.H; clearDecks(); for (const d of P.decks) addDeck({ ...d }); yield;
        step = 'bodies'; const S = P.solids, m = S.length / SOLID, cols = Math.ceil((BOX[2] - BOX[0]) / 16), rows = Math.ceil((BOX[3] - BOX[1]) / 16), first = new Uint32Array(cols * rows + 1), cells = (i, f) => { const k = i * SOLID, r = hyp(S[k + 3], S[k + 5]) + REACH.bodies; for (let b = Math.max(0, Math.floor((S[k + 2] - r - BOX[1]) / 16)); b <= Math.min(rows - 1, Math.floor((S[k + 2] + r - BOX[1]) / 16)); b++) for (let a = Math.max(0, Math.floor((S[k] - r - BOX[0]) / 16)); a <= Math.min(cols - 1, Math.floor((S[k] + r - BOX[0]) / 16)); a++) f(b * cols + a); };
        for (let i = 0; i < m; i++) { cells(i, c => first[c + 1]++); if (i % 2000 === 1999) yield; } yield; for (let i = 0; i < cols * rows; i++) first[i + 1] += first[i]; const at = first.slice(), order = new Uint16Array(first[cols * rows]); for (let i = 0; i < m; i++) { cells(i, c => { order[at[c]++] = i; }); if (i % 2000 === 1999) yield; } yield;
        step = 'motion'; take(P.tracks); const motion = createMotion(P.spins); yield; const n = P.boxes.length / 7;
        kit = { solids: S, first, order, cols, rows, motion, where: P.posts, posts: null, plays: null, parts: [], cars: motion.list.map((r, i) => ({ i, r, form: [null, null, null], ask: 0, late: 0, d: 1e9 })), group: new T.Group(), mats: null, textures: [], arena: null, base: [], done: [], asked: 0, first2: 0, open: false, compiled: false, dirty: true, show: null, bones: null };
        for (let i = 0; i < n; i++) { const b = P.boxes.subarray(i * 7, i * 7 + 6); kit.parts.push({ i, kind: P.boxes[i * 7 + 6], x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5], form: [null, null, null], ask: 0, late: 0, d: 1e9 }); } Object.assign(stats, { parts: n, items: P.counts.items, trees: P.counts.trees, lights: P.lights.length / 9 }); yield;
        const folk = crowd ? job('folk', {}, 0).catch(e => { console.error('park folk', e); return null; }) : null; for (const lane of [0, 1]) job('light', { B: P.chart.B }, lane); kit.far = kit.parts.filter(p => L.at[p.kind][2] > 1000); const all = kit.far.map(p => p.i), base = []; for (let i = 0; i < all.length; i += 60) base.push(job('many', { ids: all.slice(i, i + 60), lod: 2 }, (i / 60) & 1)); const cars = motion.list.map((_, i) => job('model', { i, lod: 2 }, i & 1)); yield;
        if (rides) { step = 'posts'; kit.posts = yield* posts(); yield; kit.plays = yield* playSteps(kit.where, { from: play, ready: settled, wayOut, clear, y0: land.level.house ?? groundAt(-84, 2160), level: groundAt }); for (const p of kit.plays) if (p.fare) { p.cost = () => cost(p.id); p.admit = () => admit(p.id); } yield; }
        step = 'signs'; const canvas = (yield boards) || (yield* paintSigns(phone ? 0.5 : 1)); yield;
        step = 'textures'; const sharp = device === 'DESKTOP' ? 8 : phone ? 1 : 4, M = kit.mats = createMaterials(T, low), U = M.shared, keepT = (k, t) => { kit.textures.push(t); U[k].value = t; return t; }; yield;
        keepT('uSigns', signTexture(T, canvas, sharp)); keepT('uChartA', chartTexture(T, P.chart.A, P.chart.w, P.chart.h)); keepT('uChartB', chartTexture(T, P.chart.B.slice(), P.chart.w, P.chart.h)); motion.update(0); kit.bones = keepT('uBones', boneTexture(T, motion.M)); yield;
        const A = yield leaves; keepT('uSheet', sheetTexture(T, A.sheet)).anisotropy = Math.min(4, sharp); keepT('uFar', sheetTexture(T, A.far)); yield; keepT('uNoise', noiseTexture(T, yield grain, sharp)); yield;
        step = 'rock'; const [colour, relief] = yield Promise.all([picture('rock_face_diff_1k.jpg'), picture('rock_face_nor_gl_1k.jpg')]); keepT('uRock', yield* rockTexture(T, colour, relief, low ? 256 : phone ? 512 : 1024, sharp)); yield;
        step = 'show'; kit.show = yield* createShow(T, { shared: U, lights: P.lights, low, plunge: plungeAt(), foot: [[WASH[0], land.level.flumeWater + 0.1, WASH[1], 3, 0.35], ...FALLS.map(([x, z, w], i) => [x, land.level[i < 2 ? 'riverWater' : 'creekWater'] + 0.1, z, w, 0.8])] }); yield;
        step = 'parts'; for (const b of base) for (const v of yield b) kit.base.push(v); for (let i = 0; i < cars.length; i++) kit.done.push([kit.cars[i], 2, yield cars[i]]); state = 'ready'; stats.builds++; yield;
        // Stage C: who is in the park. The crowd of ../people/ comes once their plans are there.
        if (folk) { step = 'folk'; const F = yield folk; if (!F) return; const { createFolk } = yield import('./people.js'); step = 'people'; kit.folk = createFolk({ folk: F, solids: S, motion, slides: P.posts.slides, clock: () => clock, hour: () => game ? game.timeOfDay : 12, hidden: () => hidden, wants: () => !!rides?.wants, held: () => rides?.on?.post.from === from ? rides.on.post.ride : null, burst: () => clock - burst, scream: (k, n) => sound.scream(k, n) }); crowd.add('park', kit.folk.place); }
    }
    const still = (m, name, order) => { m.name = 'W2 park ' + name; m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = order; kit.group.add(m); return m; };
    function open() {
        const gl = renderer.getContext(), M = kit.mats; if (!kit.arena) { kit.arena = createArena(T, gl, L.room[0], L.room[1]); tidy(kit.arena.V, 5000); tidy(kit.arena.I, 8000); return; } const g = kit.arena.geometry, cap = kit.parts.length; kit.group.name = 'W2 park';
        kit.solid = still(createBatch(T, g, M.solid, 'solid', cap), 'solid', -3.4); kit.solid.receiveShadow = true; kit.leaf = still(createBatch(T, g, M.leaf, 'leaves', cap), 'leaves', -2.4); kit.mover = still(createBatch(T, g, M.mover, 'movers', 900), 'movers', -3.2); kit.mover.receiveShadow = true;
        const shade = (name, material, cap) => { const m = still(createBatch(T, g, M.ghost, name, cap), name, -7); m.castShadow = true; m.customDepthMaterial = material; m.ranges = 0; m.onBeforeShadow = () => { m._multiDrawCount = m.ranges; }; m.onBeforeRender = () => { m._multiDrawCount = 0; }; return m; }; kit.shades = [shade('shade solid', M.bulk, cap), shade('shade leaves', M.leafy, cap), shade('shade movers', M.moving, 900)];
        // The pass that draws the normals of everything (desktop) knows nothing of bones or cut leaves: they sit it out.
        const soft = r => { const t = r.getRenderTarget(), on = t ? t.samples > 0 : !!gl.getContextAttributes()?.antialias; M.shared.uSoft.value = on && !low ? 1 : 0; M.leaf.alphaToCoverage = on && !low; };
        for (const m of [kit.leaf, kit.mover]) { m.onBeforeRender = (r, s, c, g, used) => { soft(r); if (used !== m.material) { m.ranges = m._multiDrawCount; m._multiDrawCount = 0; } }; m.onAfterRender = (r, s, c, g, used) => { if (used !== m.material) m._multiDrawCount = m.ranges; }; }
        for (const m of kit.show.meshes) kit.group.add(m); kit.open = true; scene.add(kit.group); if (renderer.compile) renderer.compile(kit.group, view, scene);
    }
    const linked = () => { const M = kit.mats; for (const m of [M.solid, M.leaf, M.mover, ...kit.show.materials]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- which form of each part is wanted, asked for, put into the buffer, let go
    const outside = (q, x, y, z) => hyp(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1), Math.max(0, y - q.y1 - 12) * 0.8);
    function release(q, l) { if (q.form[l]) { if (l === 2) shadeDirty = true; kit.arena.drop(q.form[l]); q.form[l] = null; kit.dirty = true; } }
    const want = (q, l, at, x) => { const d = q.d, w = at[l]; if (q.form[l]) { if (d > w * 1.15 + 14) release(q, l); return 0; } if (!w || d > w + 10) return 0; if (!(q.ask & 1 << l) && kit.asked < 16 && !(q.late > clock)) { q.ask |= 1 << l; kit.asked++; const mine = gen; job(q.r ? 'model' : 'part', { i: q.i, lod: l }, kit.asked & 1).then(v => { if (mine !== gen) return; kit.asked--; kit.done.push([q, l, v]); }); } return d < w ? 1 : 0; };
    function sweep(eye) {
        const { x, y, z } = eye; let pending = kit.base.length - kit.first2 + kit.done.length; for (const q of kit.parts) { q.d = outside(q, x, y, z); const at = L.at[q.kind]; if (q.d < at[1] * 1.15 + 14 || q.form[0] || q.form[1]) for (let l = 0; l < 2; l++) pending += want(q, l, at); if (at[2] < 1000 && (q.d < at[2] * 1.15 + 14 || q.form[2])) pending += want(q, 2, at); }
        const M = kit.motion.M; for (const c of kit.cars) { let d = 1e9; for (let b = c.r.from; b < c.r.from + c.r.count; b++) { const k = b * 12; d = Math.min(d, hyp(M[k + 3] - x, M[k + 7] - y, M[k + 11] - z)); } if (c.r.twin || c.r.id === 'wheel') d = Math.max(0, d - 12); c.d = d; for (let l = 0; l < 2; l++) pending += want(c, l, L.cars); } stats.pending = pending;
    }
    // For the cars: which run of indices belongs to which bone.
    function runs(v) { const n = v.n, ix = new Uint32Array(v.data, n * STRIDE, v.m), B = new Uint8Array(v.data, 0, n * STRIDE), out = []; let was = -1; for (let i = 0; i < v.m; i += 3) { const o = ix[i] * STRIDE, b = B[o + 30] + 256 * B[o + 31]; if (b !== was) { out.push([b, i, 0]); was = b; } out.at(-1)[2] += 3; } return out; }
    function upload(ms) {
        const t0 = performance.now(); let n = 0; const time = () => n === 0 || performance.now() - t0 < ms;
        while (kit.done.length && time()) { const [q, l, v] = kit.done.shift(); q.ask &= ~(1 << l); n++; const at = q.r ? L.cars : L.at[q.kind]; if ((l < 2 || !q.r) && q.d > at[l] * 1.15 + 14) continue; const list = q.r ? runs(v) : null, p = kit.arena.put(v); if (!p) { stats.full = [v.n, kit.arena.V.used, Math.max(...kit.arena.V.len), v.m, kit.arena.I.used, Math.max(...kit.arena.I.len)]; stats.overflow++; q.late = clock + 5; continue; } if (list) p.runs = list; q.form[l] = p; kit.dirty = true; if (l === 2) shadeDirty = true; }
        while (kit.first2 < kit.base.length && time()) { const q = kit.far[kit.first2], v = kit.base[kit.first2++], p = kit.arena.put(v); n++; if (!p) stats.overflow++; q.form[2] = p; kit.dirty = shadeDirty = true; if (kit.first2 === kit.base.length) { kit.base.length = kit.first2 = 0; kit.based = true; stats.loadMs = performance.now() - began; } }
        stats.vertices = kit.arena.V.used; stats.peakVertices = Math.max(stats.peakVertices, stats.vertices);
    }

    // ---- the lists of a frame
    const planes = new Float32Array(24), matrix = new T.Matrix4(), before = new Float32Array(32);
    function frustum(camera) { const m = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, r = i >> 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = Math.hypot(a, b, c) || 1; planes[i * 4] = a / l; planes[i * 4 + 1] = b / l; planes[i * 4 + 2] = c / l; planes[i * 4 + 3] = d / l; } }
    const seesBall = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3] < -r) return false; return true; }, seesBox = q => { for (let i = 0; i < 24; i += 4) if (planes[i] * (planes[i] > 0 ? q.x1 : q.x0) + planes[i + 1] * (planes[i + 1] > 0 ? q.y1 : q.y0) + planes[i + 2] * (planes[i + 2] > 0 ? q.z1 : q.z0) + planes[i + 3] < 0) return false; return true; };
    // On a phone who rides has his seat and himself before his eyes: that is paid for with plainer forms at a distance, little by little while he sits down.
    let plain = 1; const SEATED = low ? 1.7 : phone ? 1.35 : 1;
    function lists(eye) {
        const { x, y, z } = eye, { solid, leaf } = kit; solid.begin(); leaf.begin();
        for (const q of kit.parts) { const at = L.at[q.kind], d = (q.d = outside(q, x, y, z)) * plain; if (d > at[2] || !seesBox(q)) continue; const f = q.form, p = d < at[0] && f[0] || d < at[1] && f[1] || f[2] || f[1] || f[0]; if (p && p.m) (q.kind === 3 ? leaf : solid).add(p.i, p.m, d); }
        solid.end(); leaf.end(); solid.visible = solid._multiDrawCount > 0; leaf.visible = leaf._multiDrawCount > 0; stats.solid = solid.triangles; stats.leaves = leaf.triangles;
    }
    // Each car by itself: in the form for its distance, if one sees it.
    const wide = { wheel: 50, carousel: 16, cups: 14, ship: 22, swing: 14, drop: 8, train: 5, parade: 6 };
    function cars(eye) {
        const { x, y, z } = eye, m = kit.mover, M = kit.motion.M; m.begin(); for (const c of kit.cars) { const all = c.r.id.startsWith('spin') ? 6 : 0; for (let l = 0; l < 3; l++) { const p = c.form[l]; if (!p || !p.runs) continue; for (const [b, i, n] of p.runs) { if (b === hidden) continue; const k = b * 12, r = all || (b === c.r.from || c.r.twin ? wide[c.r.id] || 3.5 : 4), a = M[k + 3], e = M[k + 7], o = M[k + 11], d = Math.max(0, hyp(a - x, e - y, o - z) - (r > 5 ? r * 0.7 : 0)) * plain; let w = d < L.cars[0] && c.form[0] ? 0 : d < L.cars[1] && c.form[1] ? 1 : c.form[2] ? 2 : c.form[1] ? 1 : 0; if (w !== l || d > L.cars[2] || !seesBall(a, e, o, r)) continue; m.add(p.i + i, n, d); } } }
        m.end(false); m.visible = m._multiDrawCount > 0; stats.movers = m.triangles;
    }
    let shadeDirty = true; const cast = { on: false, x: 0, z: 0, u: 0, v: 0 };
    function shades() {
        const V = kit.mats.shared.uSunDir.value, on = !!(sunLight && sunLight.castShadow && sunLight.visible && V.y > 0.03 && !(phone && kit.mats.shared.uNight.value > 0.6)), [solid, leaf, mover] = kit.shades; if (!on && !cast.on && !shadeDirty) return;
        const t = on ? sunLight.target.position : V, half = on ? (sunLight.shadow.camera.right || 70) + 4 : 0, l = hyp(V.x, V.z) || 1, ux = V.x / l, uz = V.z / l, long = h => Math.min(230, h * l / Math.max(0.05, V.y)), hit = (x0, x1, z0, z1, h) => { const g = long(h); return t.x > x0 - half - Math.max(0, ux) * g && t.x < x1 + half + Math.max(0, -ux) * g && t.z > z0 - half - Math.max(0, uz) * g && t.z < z1 + half + Math.max(0, -uz) * g; };
        if (shadeDirty || on !== cast.on || Math.abs(t.x - cast.x) + Math.abs(t.z - cast.z) > 3 || Math.abs(V.x - cast.u) + Math.abs(V.z - cast.v) > 0.004) {
            shadeDirty = false; cast.on = on; cast.x = t.x; cast.z = t.z; cast.u = V.x; cast.v = V.z; solid.begin(); leaf.begin(); if (on) for (const q of kit.parts) { const p = q.form[2]; if (!p || !p.m || q.kind === 0 || q.kind === 4 || !hit(q.x0, q.x1, q.z0, q.z1, q.y1 - q.y0)) continue; (q.kind === 3 ? leaf : solid).add(p.i, p.m, q.i); }
            for (const m of [solid, leaf]) { m.end(false); m.ranges = m._multiDrawCount; m.visible = m.ranges > 0; }
        }
        mover.begin(); if (on && !low) for (const c of kit.cars) { const p = c.form[2], M = kit.motion.M; if (!p || !p.runs) continue; for (const [b, i, n] of p.runs) { if (b === hidden) continue; const k = b * 12, r = b === c.r.from || c.r.twin ? wide[c.r.id] || 5 : 4, a = M[k + 3], o = M[k + 11]; if (hit(a - r, a + r, o - r, o + r, Math.max(5, M[k + 7] - t.y + r))) mover.add(p.i + i, n, b); } } mover.end(false); mover.ranges = mover._multiDrawCount; mover.visible = mover.ranges > 0; stats.shade = solid.triangles + leaf.triangles + mover.triangles;
    }

    // The travel menu has no name for the park in the text table of index.html: the label is shown as it is and follows the language.
    const ICON = '\u{1F3A1}', name = () => say(NAMES.park), sound = createSound(audio);
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        const put = () => { const text = name(), title = document.getElementById('wm-sel-name'); for (const el of [document.querySelector('[data-map-location="PARK"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text; }, watch = new MutationObserver(put);
        for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
    }
    const noise = noiseMaker({ sound, play, crowd, kit: () => kit, view: () => view, carts: CARTS, hour: () => game ? game.timeOfDay : 12, phase: () => rides?.phase || 'foot' });
    // At the counter of a game the stall is all one sees: the cities and coasts far behind it are not drawn. They are a fourth of a phone's frame.
    const AFAR = ['W2 resort', 'W2 west', 'W2 coast', 'W2 bay']; let unseen = null;
    function wall(on) { if (on === !!unseen) return; if (on) { unseen = scene.children.filter(o => o.visible && AFAR.includes(o.name)); for (const o of unseen) o.visible = false; } else { for (const o of unseen) o.visible = true; unseen = null; } }
    function dispose() {
        if (rides?.on?.post.from === from) rides.abort(true); play?.close(); wall(false); easing.length = 0; gen++; waiting.clear(); slow = []; current = null; stop(); if (jobs) import('./jobs.js').then(m => { if (state === 'idle') m.forgetPark(false); });
        if (kit) { scene.remove(kit.group); kit.arena?.dispose(); kit.show?.dispose(); for (const t of kit.textures) t.dispose(); if (kit.mats) for (const k in kit.mats) if (kit.mats[k].isMaterial) kit.mats[k].dispose(); dropSolids(); kit = null; } sound.dispose(); shadeDirty = true;
        if (state !== 'idle') stats.disposals++; state = 'idle'; stats.ready = false; stats.pending = stats.triangles = stats.vertices = 0;
    }
    const away = (x, z) => inRing(REGION, x, z) ? 0 : toRing(REGION, x, z); let loading = null; const start = () => build().catch(e => { console.error('park', e); });
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const t0 = performance.now(), d = Math.min(away(x, z), away(u, v)); if (d > REACH.unload) { if (state !== 'idle') dispose(); return; } if (state === 'idle') { if (d <= REACH.load) loading = start(); return; }
        if (slow.length || current) slice(REACH.sliceMs); if (kit?.solids) solids(x, z, u, v, force);
        if (kit?.mats) { const S = kit.mats.shared; if ((clock += dt) >= 7200) { clock -= 7200; if (rides?.on?.post.ride) rides.on.post.ride.shift += 7200; } S.uTime.value = clock; lightMaterials(S, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog); if (sky) mirrorSky(S, sky); }
        if (kit?.show && kit.open) { const hour = game ? game.timeOfDay : 12; parade(dt, atNight(hour), x, z, u, v); gather(dt); rides?.tick(dt, from); kit.motion.update(clock); if (rides?.on?.P && rides.on.post.from === from) { const P = rides.on.P; P.write?.(); if (rides.on.def.spin) turnCup(P.bone, rides.spin(dt)); } kit.show.plunge?.(kit.motion.byId.flume.shift); kit.bones.needsUpdate = true; kit.show.tick(hour, clock); if (kit.show.bursts.length) burst = clock; if (view) { for (const b of kit.show.launches) sound.whistle(...noise.where(b)); for (const b of kit.show.bursts) sound.bang(...noise.where(b)); } if (d < 60) carts(u, groundAt(clamp(u, BOX[0], BOX[2]), clamp(v, BOX[1], BOX[3])), v, dt); if (view) noise.step(dt, d); }
        if (kit && state === 'ready' && renderer) { if (!kit.open) open(); else if (kit.compiled || linked()) { kit.compiled = true; upload(stats.ready ? 1.6 : 4); sweep(view.position); if (kit.based && !stats.pending) stats.ready = true; } }
        const ms = performance.now() - t0; if (!force) spent(ms, state);
    }
    // Before a frame is drawn, with the final camera. Nothing is listed anew while neither the camera nor what is loaded moves.
    function attach(r, camera) {
        renderer = r; view = camera; if (!kit?.open || !kit.compiled) return; camera.updateMatrixWorld(); const t0 = performance.now(), m = camera.matrixWorld.elements, p = camera.projectionMatrix.elements; let same = !kit.dirty; for (let i = 0; i < 16; i++) { if (before[i] !== Math.fround(m[i]) || before[16 + i] !== Math.fround(p[i])) same = false; before[i] = m[i]; before[16 + i] = p[i]; }
        hidden = rides?.on?.post.from === from ? rides.hides() : -1; { const to = rides?.on?.post.from === from ? SEATED : 1; if (plain !== to) { plain = Math.abs(to - plain) < 0.021 ? to : plain + Math.sign(to - plain) * 0.02; same = false; } } if (kit.group.visible === !!play?.now?.inside) kit.group.visible = !play?.now?.inside; wall(!!play?.now?.walled && play.step !== 'in'); kit.mats.shared.uHidden.value = hidden; kit.mats.shared.uPixels.value = p[5] * r.domElement.height / 2; if (!same) { frustum(camera); lists(camera.position); kit.dirty = false; } cars(camera.position); shades();
        const S = kit.show, e = camera.position, far = hyp(e.x - LAKES[0].x, e.z - LAKES[0].z); S.spray.visible = far < (low ? 180 : 700); S.mirror.visible = kit.mats.shared.uNight.value > 0.04 && (low ? LAKES : S.lakes).some(l => hyp(e.x - l.x, e.z - l.z) < l.rx + (low ? 60 : 120)); stats.triangles = stats.solid + stats.leaves + stats.movers; stats.listMs = performance.now() - t0;
    }
    return {
        holds, stats, update, attach, dispose, clampCamera, map: mapLayer(), wallet, play, noise, spawn: SPAWN, icon: ICON, get label() { return name(); }, sound, REACH, levels: L, wheel: WHEEL, ship: SHIP, decks: DECKS,
        load: () => { if (state === 'idle') loading = start(); return loading; },
        async settle() { while (state === 'loading' || slow.length || current) { slice(8); await new Promise(r => setTimeout(r, 4)); } return state; },
        get settled() { return stats.ready && !stats.pending; }, get state() { return state; }, get folk() { return kit?.folk || null; }, people: { get state() { return state; }, get settled() { return !!kit?.folk; }, get spots() { return kit?.folk ? [] : null; }, box: [0, 0, 0, 0], holds: (x, z, m) => !!kit?.folk && away(x, z) <= m }, get group() { return kit?.group; }, get kit() { return kit; }, land, liveBodies: () => [...bricks.values()].filter(b => b.on).concat(stock.filter(s => s.on).map(s => s.body), floats.filter(s => s?.on).map(s => s.body))
    };
}
