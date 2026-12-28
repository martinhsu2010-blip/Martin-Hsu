// T-052 stage 2: the beaches of the island outside Golden Shore at run time, only with ?shores=1 (../index.js). The beaches in the bay city
// and in the cliff town are made and dropped with their city; those along the island come by distance: made when the player or
// the car is within LOAD metres, dropped beyond DROP. One worker makes them, one after the other.
import { createOcean } from './ocean.js';
import { texture } from './sand.js';
import { createLight } from './light.js';
import { STRANDS, place } from './frame.js';
import { GOLDEN, ground, shoreOf, freeOf, FILES } from './strands.js';
import { peopled } from './crowd.js';
import { createMaterials, layerTexture, signTexture, glowTexture, lightMaterials, mirrorSky } from '../westcoast/material.js';
import { SHEETS } from '../westcoast/signs.js';
import { geometry } from '../westcoast/geo.js';

export { FILES, freeOf };
export const LOAD = { low: 330, other: 480 }, DROP = 170;      // metres; how much farther a beach is dropped again
const NEAR = { PHONE_LOW: 7, PHONE_MED: 30, TABLET_MED: 44, DESKTOP: 64 }, FINE = { low: 34, other: 105 }, BODIES = { reach: 46, more: 12, max: 10 }, hyp = Math.hypot;
export function installShores({ THREE: T, CANNON: C, scene, physicsWorld, material = null, profile = '', sunVector, sunLight, bodyCap = null, sky = null, water, player, state, landAt, meshAt, free, cityOf }) {
    const low = profile === 'PHONE_LOW', near = NEAR[profile] || (/^PHONE/.test(profile) ? NEAR.PHONE_MED : /^DESK/.test(profile) ? NEAR.DESKTOP : NEAR.TABLET_MED), sharp = /^DESK/.test(profile) ? 8 : low ? 1 : 2, reach = low ? LOAD.low : LOAD.other;
    const stats = { ready: false, chartMs: 0, slices: 0, maxSliceMs: 0, builds: 0, drops: 0, loads: [], live: 0, worker: true }, mats = createMaterials(T, true, low, null), time = water.meshes.sea.material.uniforms.uTime, lamps = mats.shared;
    lamps.uTime = time; for (const m of [mats.solid, mats.leaf]) m.uniforms.uTime = time; lamps.uGlow.value = glowTexture(T, new Uint8Array(4), 1); lamps.uSigns.value = signTexture(T, new Uint8Array(4 * SHEETS), 1, 1);
    const ocean = createOcean({ T, water, lamps, low, time }), wait = ms => new Promise(r => setTimeout(r, ms)), timed = f => { const t0 = performance.now(), v = f(), ms = performance.now() - t0; stats.slices++; stats.maxSliceMs = Math.max(stats.maxSliceMs, ms); return v; }, step = async f => { const v = timed(f); await wait(4); return v; };
    const list = STRANDS.map((strand, index) => ({ strand, index, id: strand.id, first: strand.open[0] !== 2, last: strand.open[1] !== 2, S: null, kit: null, gen: 0, busy: false, spots: [], decks: [], things: [], items: [], groups: [], centres: [], d: Infinity })), at = (x, z) => Math.max(landAt(x, z), meshAt(x, z));

    // ---- jobs: in the worker, or here in slices
    let worker = null, serial = 0, local = null; const waiting = new Map();
    async function here(w) { local ||= import('./shorejobs.js'); const it = (await local).JOBS[w.name](w.args || {}); let r; while (!(r = timed(() => it.next())).done) await wait(4); w.done(r.value.value); }
    function job(name, args) {
        if (worker === null) { try { worker = new Worker(new URL('./shoreworker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); if (data.error) { console.error('shores job', data.error); here(w); } else w.done(data.value); }; worker.onerror = e => { e.preventDefault?.(); worker.terminate(); worker = false; stats.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; } catch (_) { worker = false; stats.worker = false; } }
        return new Promise(done => { const w = { name, args, done }; if (worker) { const id = ++serial; waiting.set(id, w); worker.postMessage({ id, job: name, args }); } else here(w); });
    }

    // ---- what all beaches share. The pictures of sand and sea are Golden Shore's, too: made once, kept.
    let shared = null, softs = null, sand = null;
    const pictures = () => shared ||= (async () => { const data = await job('pictures', { size: low ? 256 : 512 }), P = {}; for (const k in data) P[k] = await step(() => texture(T, data[k], sharp)); return P; })(), t0 = performance.now();
    const opened = (async () => { const [chart, P] = await Promise.all([job('chart', timed(() => ocean.args(landAt))), pictures()]); timed(() => ocean.open(chart, P.sea)); stats.chartMs = performance.now() - t0; stats.ready = true; return P; })().catch(e => { console.error('shores', e); throw e; });
    async function kinds() { const P = await opened; sand ||= ocean.material.sandy(P); softs ||= Promise.all([job('softs'), job('layers', { size: low ? 64 : 128 })]).then(([soft, layers]) => { lamps.uLayers.value = layerTexture(T, layers, low ? 64 : 128, 1); return soft; }); return softs; }

    // ---- one beach
    // Behind the southern end of Golden Shore's sea its sand keeps no wet line across the beach: it dries out to where the next shore begins.
    function mend(at, S) { const C = S.X.length / S.R, W = S.waterline(GOLDEN[1]); for (let j = 0; j < S.R; j++) if (S.zs[j] > GOLDEN[1]) for (let i = 0; i < C; i++) at[(j * C + i) * 2] = S.X[j * C + i] - W - 0.8 * (S.zs[j] - GOLDEN[1]); }
    const EMPTY = { pos: new Float32Array(9), index: new Uint32Array(0), rows: [] };
    async function build(b) {
        const mine = ++b.gen, began = performance.now(); b.busy = true; const soft = await kinds(); if (mine !== b.gen) return;
        const it = ground(b.strand, at, free); let r; while (!(r = timed(() => it.next())).done) { await wait(4); if (mine !== b.gen) return; }
        const data = await job('strand', { index: b.index, G: r.value, low }); if (mine !== b.gen) return; const S = await step(() => shoreOf(b.strand, data.net)), group = new T.Group(); group.name = 'W2 shore ' + b.id; group.matrixAutoUpdate = false; if (mine !== b.gen) return;
        const kit = { group, sea: null, sand: null, light: null, heavy: null, leaf: null, asked: false, shown: false, form: '' }; kit.sea = await step(() => ocean.sea(data.water, S.zs)); if (data.sand) kit.sand = await step(() => ocean.sand(data.sand, S.zs, sand));
        if (data.light.length) kit.light = await step(() => createLight(T, { light: data.light, soft, shade: data.shade || EMPTY }, mats, { near, group, low, shore: S }));
        if (data.heavy) kit.heavy = await step(() => heavy(data.heavy, S)); if (data.heavy?.leaf) { const m = kit.leaf = new T.Mesh(geometry(T, data.heavy.leaf), mats.leaf); m.name = 'W2 shore nets'; m.matrixAutoUpdate = false; m.receiveShadow = true; m.raycast = () => {}; }
        if (mine !== b.gen) { free_(kit); return; } for (const m of [kit.sea, kit.sand, kit.heavy, kit.leaf]) if (m) group.add(m); group.visible = false;
        const p = [0, 0], c = []; for (const [f0, f1] of b.strand.full) for (let a = f0 + 25; a < f1; a += 45) { place(-12, a, p); c.push(p[0], p[1]); }
        Object.assign(b, { S, kit, spots: data.spots || [], decks: data.decks || [], things: data.things || [], items: data.light, groups: data.groups, centres: c, counts: data.counts, bodies: [], busy: false }); stats.builds++; stats.loads.push([b.id, Math.round(performance.now() - began)]); if (stats.loads.length > 40) stats.loads.shift();
    }
    // Heavy things: pieces along the beach, in full round the eye, simple beyond: up to three ranges of one buffer.
    function heavy({ solid, ends, PIECE }, S) {
        const g = geometry(T, solid), n = ends[0].length, m0 = new T.Mesh(g, mats.solid), wings = [0, 1].map(() => { const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere; const m = new T.Mesh(h, mats.solid); m0.add(m); return m; }), p = [0, 0], balls = Array.from({ length: n }, (_, i) => { place(-14, S.a0 + (i + 0.5) * PIECE, p); return new T.Sphere(new T.Vector3(p[0], 2, p[1]), 31); });
        for (const m of [m0, ...wings]) { m.name = 'W2 shore things'; m.matrixAutoUpdate = false; m.receiveShadow = true; m.raycast = () => {}; m.renderOrder = -5.9; } const base = ends[0][n - 1], edge = (l, i) => i > 0 ? ends[l][i - 1] : l ? base : 0, draw = (m, l, i, j) => { m.visible = j > i; if (j > i) m.geometry.setDrawRange(edge(l, i), edge(l, j) - edge(l, i)); if (j > i && edge(l, j) === edge(l, i)) m.visible = false; };
        m0.pick = (a, frustum, whole) => { let v0 = 0, v1 = n; while (v0 < v1 && !frustum.intersectsSphere(balls[v0])) v0++; while (v1 > v0 && !frustum.intersectsSphere(balls[v1 - 1])) v1--; const r = whole ? FINE[low ? 'low' : 'other'] : -1e6, i = Math.max(v0, Math.min(v1, Math.floor((a - r - S.a0) / PIECE))), j = Math.max(i, Math.min(v1, Math.ceil((a + r - S.a0) / PIECE))); m0.visible = v1 > v0; draw(wings[0], 1, v0, i); draw(wings[1], 1, j, v1); if (j > i) m0.geometry.setDrawRange(edge(0, i), edge(0, j) - edge(0, i)); else m0.geometry.setDrawRange(0, 0); }; return m0;
    }
    function free_(kit) { kit.light?.dispose(); for (const m of [kit.sea, kit.sand, kit.heavy, kit.leaf]) if (m) { m.geometry.dispose(); for (const c of m.children) c.geometry.dispose(); } }
    function drop(b) { b.gen++; b.busy = false; if (!b.kit) return; scene.remove(b.kit.group); free_(b.kit); for (const o of b.bodies) if (o?.live) { physicsWorld.removeBody(o.body); stats.live--; if (bodyCap) bodyCap.live--; } stats.drops++; Object.assign(b, { S: null, kit: null, spots: [], decks: [], things: [], items: [], groups: [], centres: [], bodies: [] }); held(); }
    const held = () => ocean.hold(list.filter(b => b.kit?.shown && !b.kit.off).sort((a, b) => a.d - b.d).map(({ strand }) => [strand.a0, strand.a1, strand.out - Math.min(60, strand.out * 0.45) * 0.12]));

    // ---- asked by everybody who stands, drives or swims there
    const over = (x, z) => { for (const b of list) if (b.S && x > b.S.box[0] && x < b.S.box[2] && z > b.S.box[1] && z < b.S.box[3]) { const y = b.S.bare ? null : b.S.at(x, z); if (y !== null) return y; } return null; };
    const deck = (x, z, top) => { let y = null; for (const b of list) if (b.S && x > b.S.box[0] && x < b.S.box[2] && z > b.S.box[1] && z < b.S.box[3]) for (const [X, Z, ry, hw, z0, z1, y0, y1] of b.decks) { const c = Math.cos(ry), s = Math.sin(ry), dx = x - X, dz = z - Z, u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > hw || v < z0 || v > z1) continue; const h = y0 + (y1 - y0) * (v - z0) / (z1 - z0); if (h <= top && (y === null || h > y)) y = h; } return y; };
    const floorAt = (x, z, yRef) => { const y = over(x, z), d = deck(x, z, yRef === undefined || yRef !== yRef ? Infinity : yRef + 0.6); return d === null ? y : y === null ? d : Math.max(y, d); };
    const heightAt = (x, z) => { const h = landAt(x, z), y = over(x, z); return y !== null && y > h ? y : h; };
    const waterOver = sea => (x, z, out) => { const r = sea(x, z, out); if (!r || r.kind !== 'sea') return r; const y = over(x, z); if (y === null) return r; if (y > 0.02) return null; r.depth = Math.min(r.depth, Math.max(0.01, -y)); return r; };

    // ---- each frame
    const UP = new C.Vec3(0, 1, 0), out = [0, 0]; let clock = 0, lx = 1e9, lz = 1e9, lu = 1e9, lv = 1e9, building = null, hemi = null;
    function solids(x, z) {
        for (const b of list) if (b.kit) for (let i = 0; i < b.spots.length; i++) { const s = b.spots[i], d = hyp(s.x - x, s.z - z) - s.r, o = b.bodies[i]; if (o?.live) { if (d > BODIES.reach + BODIES.more) { physicsWorld.removeBody(o.body); o.live = false; stats.live--; if (bodyCap) bodyCap.live--; } } else if (d < BODIES.reach && stats.live < BODIES.max && !(bodyCap && bodyCap.live >= bodyCap.max)) {
            let q = o; if (!q) { const a = s.items, body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); for (let k = 0; k < a.length; k += 7) body.addShape(new C.Box(new C.Vec3(a[k + 3], a[k + 4], a[k + 5])), new C.Vec3(a[k] - s.x, a[k + 1], a[k + 2] - s.z), a[k + 6] ? new C.Quaternion().setFromAxisAngle(UP, a[k + 6]) : undefined); body.position.set(s.x, 0, s.z); body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position); body.aabbNeedsUpdate = true; body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 }; q = b.bodies[i] = { body, live: false }; }
            physicsWorld.addBody(q.body); q.live = true; stats.live++; if (bodyCap) bodyCap.live++; return; } }
    }
    const due = b => { const c = b.strand.city; if (c) { const city = cityOf(c); return !!city && city.state === 'ready'; } return b.d < reach + (b.kit || b.busy ? DROP : 0); };
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        if ((clock -= dt) <= 0 || force || Math.abs(x - lx) + Math.abs(z - lz) + Math.abs(u - lu) + Math.abs(v - lv) > 24) { clock = 0.4; lx = x; lz = z; lu = u; lv = v; for (const b of list) { b.d = Math.min(away(b, x, z), away(b, u, v)); if ((b.kit || b.busy) && !due(b)) { if (building === b) building = null; drop(b); } } if (!building) { let next = null; for (const b of list) if (!b.kit && !b.busy && due(b) && (!next || b.d < next.d)) next = b; if (next) { building = next; build(next).catch(e => { console.error('shore', next.id, e); next.busy = false; next.gen++; }).finally(() => { if (building === next) building = null; clock = 0; }); } } solids(u, v); }
        const car = state?.mode === 'CAR' ? state.currentVehicle?.chassisBody : null, m = car || player; if (!m || !(dt > 0)) return; const p = m.position;
        for (const b of list) { const light = b.kit?.light; if (!light) continue; const B = b.S.box; if (p.x > B[0] - 12 && p.x < B[2] + 12 && p.z > B[1] - 12 && p.z < B[3] + 12) { if (car) { const q = car.quaternion, fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), l = hyp(fx, fz) || 1; light.drive(p.x, p.y, p.z, fx / l, fz / l, car.velocity.x, car.velocity.z); } else if (light.hold(p.x, p.y - 1.22, p.z, 0.32, out)) { p.x = out[0]; p.z = out[1]; } } light.fly(Math.min(dt, 0.05)); }
    }
    const lines = STRANDS.map(s => { const L = [], p = [0, 0]; for (let a = s.a0; a <= s.a1; a += 24) { place(0, a, p); L.push(p[0], p[1]); } return L; }), away = (b, x, z) => { const L = lines[b.index]; let d = 1e18; for (let i = 0; i < L.length; i += 2) { const e = (x - L[i]) ** 2 + (z - L[i + 1]) ** 2; if (e < d) d = e; } return Math.sqrt(d); };
    const frustum = new T.Frustum(), turned = new T.Matrix4(), inverse = new T.Matrix4(), hit = [0, 0];
    // The place along a beach that is nearest to the eye, to choose what is drawn in full.
    const alongOf = (b, x, z) => { if (b.S.find(x, z, hit)) return hit[1]; const L = lines[b.index]; let d = 1e18, k = 0; for (let i = 0; i < L.length; i += 2) { const e = (x - L[i]) ** 2 + (z - L[i + 1]) ** 2; if (e < d) { d = e; k = i; } } return b.strand.a0 + k * 12; };
    function attach(renderer, camera) {
        hemi ||= scene.children.find(o => o.isHemisphereLight); lightMaterials(lamps, sunVector, sunLight, hemi, scene.fog); if (sky) mirrorSky(lamps, sky);
        const { x, y, z } = camera.position; frustum.setFromProjectionMatrix(turned.multiplyMatrices(camera.projectionMatrix, inverse.copy(camera.matrixWorld).invert()));
        for (const b of list) { const k = b.kit; if (!k) continue;
            if (!k.shown) { if (!k.asked) { k.asked = true; scene.add(k.group); renderer.compile?.(k.group, camera, scene); continue; } let slow = false; k.group.traverse(o => { const p = o.material && renderer.properties?.get(o.material).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) slow = true; }); if (slow) continue; k.shown = k.group.visible = true; held(); }
            const d = hyp(away(b, x, z), Math.max(0, y - 40)); if (b.strand.city === 'resort') { const off = d > (k.off ? 470 : 500); if (off !== !!k.off) { k.off = off; k.group.visible = !off; held(); } if (off) continue; }      // a small beach far off: the endless sheet and the city's own sand do
            const a = alongOf(b, x, z), wide = d > 260, things = d < (low ? 220 : 420); k.sea.detail(wide, a, frustum); if (k.sand) k.sand.detail(wide, a, frustum); if (k.light) { if (things !== k.things) k.light.show(things); if (things) { k.light.look(frustum, z, x); if (!wide) k.light.lists(camera); } } k.things = things; if (k.heavy) { k.heavy.visible = things; if (things) k.heavy.pick(a, frustum, d < 140); } if (k.leaf) k.leaf.visible = d < 160;
        }
    }

    // ---- people
    const complete = b => !!b.kit && b.kit.shown, ISLAND = [...new Set(STRANDS.filter(s => !s.city && s.full.length).map(s => s.beach))];
    const inst = beach => ({ state: 'ready', spots: [], get settled() { return list.some(b => b.strand.beach === beach && complete(b)); }, get box() { const B = [1e9, 1e9, -1e9, -1e9]; for (const b of list) if (b.strand.beach === beach && b.S) { B[0] = Math.min(B[0], b.S.box[0]); B[1] = Math.min(B[1], b.S.box[1]); B[2] = Math.max(B[2], b.S.box[2]); B[3] = Math.max(B[3], b.S.box[3]); } return B; }, holds(x, z, m) { for (const b of list) if (b.strand.beach === beach && complete(b) && x > b.S.box[0] - m && x < b.S.box[2] + m && z > b.S.box[1] - m && z < b.S.box[3] + m && b.S.find(x, z, hit) && hit[0] < 30 && b.strand.full.some(f => hit[1] > f[0] - m && hit[1] < f[1] + m)) return true; return false; } });
    const insts = ISLAND.map(k => ['shore:' + k, inst(k)]);
    // The people's place for a city with a beach (its own adapter's, once the beach is there) and for a beach of the island.
    async function people(id, make) { const beach = id.startsWith('shore:') ? id.slice(6) : null, mine = list.filter(b => beach ? b.strand.beach === beach : b.strand.city === id); if (!mine.length) return make(); const from = make(); if (!beach) for (let i = 0; i < 240 && mine.some(b => !b.kit); i++) await wait(50); const own = await from; return peopled(own, api, mine.filter(b => b.kit), beach ? 'island' : id); }
    const api = { list, ocean, stats, mats, take: () => opened, give() {}, mend, update, attach, floorAt, heightAt, waterOver, over, get cities() { return insts; }, people, get settled() { return stats.ready && !building && !list.some(b => !b.kit && due(b)) && list.every(b => !b.kit || b.kit.shown); }, get state() { return stats.ready ? 'ready' : 'loading'; }, dispose() { building = null; for (const b of list) drop(b); clock = 0; } }; return api;
}
