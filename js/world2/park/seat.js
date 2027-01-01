// T-060 stage B: the vehicle around the player and the player in it. The inside is built when he comes near a ride (a few milliseconds a frame), stands in
// the scene while he rides and is freed when he is gone; the same vehicle of the park is not drawn meanwhile. Meshes get their matrices here, late in the
// frame, from that of the vehicle.
import { SEATS, restHand, raised } from './seats.js';
import { cockpit } from './cockpit.js';
import { createCabinMaterial, createGlassMaterial, createPlate, geometryOf } from './cabin.js';
import { createRider, FIRST } from './rider.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);

export function createSeat({ THREE: T, scene, hero, low = false, phone = false }) {
    const rider = createRider(T, hero), group = new T.Group(), m = new T.Matrix4(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), v = new T.Vector3(), axis = new T.Vector3(); group.name = 'W2 ride'; group.matrixAutoUpdate = group.matrixWorldAutoUpdate = false;
    let mats = null, job = null, made = null, now = null; const stats = { built: 0, freed: 0, triangles: 0, maxMs: 0, meshes: 0 };
    const key = (name, tone) => name + '/' + tone, free = blocks => { for (const k in blocks) blocks[k].dispose(); stats.freed++; };
    // ---- building, in slices. ask() as often as one likes; step() from the frame.
    function ask(name, tone = 0) { const k = key(name, tone); if (made?.key === k || job?.key === k || now?.key === k) return; if (made) { free(made.parts); made = null; } job = { key: k, name, tone, it: cockpit(name, { tone, low }), blocks: null, left: null, parts: {} }; }
    function step(ms) {
        const t0 = performance.now(); while (job) { const t1 = performance.now(); if (!job.blocks) { const r = job.it.next(); if (r.done) { job.blocks = r.value; job.left = Object.keys(r.value); } } else if (job.left.length) { const k = job.left.pop(); job.parts[k] = geometryOf(T, job.blocks[k]); } else { made = { key: job.key, name: job.name, tone: job.tone, parts: job.parts }; job = null; stats.built++; } const t = performance.now(); stats.maxMs = Math.max(stats.maxMs, t - t1); if (t - t0 > ms) break; }
    }
    const has = (name, tone = 0) => made?.key === key(name, tone);
    function forget() { job = null; if (made && made !== now) free(made.parts); made = null; }
    // ---- in the scene
    const hands = { L: { p: [0, 0, 0], thumb: [0, 0, 0], palm: [0, 0, 0], r: 0.02, curl: 1 }, R: { p: [0, 0, 0], thumb: [0, 0, 0], palm: [0, 0, 0], r: 0.02, curl: 1 } }, pose = { hip: null, lean: 0, hands, sway: 0, side: 0, nod: 0 }, last = new Float64Array(9);
    function open(name, tone, plate) {
        close(); if (!has(name, tone)) { ask(name, tone); while (job) step(1e9); } now = made; made = null; if (!mats) mats = { cabin: createCabinMaterial(T, low), glass: createGlassMaterial(T) }; now.plate = createPlate(T, plate); mats.cabin.cabin.uPlate.value = now.plate; now.seat = SEATS[name]; now.meshes = []; stats.triangles = 0;
        for (const k in now.parts) { const glass = k === 'glass', q = now.seat.parts[k], mesh = new T.Mesh(now.parts[k], glass ? mats.glass : mats.cabin); mesh.name = 'W2 ride ' + k; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.receiveShadow = !glass; mesh.castShadow = !glass && !phone; mesh.renderOrder = glass ? 40 : FIRST; group.add(mesh); now.meshes.push({ mesh, part: q, as: q?.as || k, m: new T.Matrix4() }); stats.triangles += now.parts[k].index.count / 3; }
        stats.meshes = now.meshes.length; Object.assign(pose, { curl: 0, toe: undefined, knees: undefined, fold: undefined, elbows: undefined, shrug: 0 }, now.seat); pose.hands = hands; last.fill(NaN); scene.add(group); rider.find();
    }
    const grip = (s, out, held, up, t) => {
        const g = now.seat.grips[s], rest = restHand(now.seat, s); let to = rest, by = null; if (g) { to = g; if (now.seat.grips.part && !now.seat.grips.still) by = now.meshes.find(q => q.as === now.seat.grips.part && !q.part.as)?.m; }
        const k = g ? ease(held) : 0, a = up > 0 ? raised(now.seat, s, t) : rest, u = ease(up); put(out.p, rest.p, to.p, k, by, 1); put(out.thumb, rest.thumb, to.thumb, k, by, 0); put(out.palm, rest.palm, to.palm, k, by, 0); const c0 = rest.curl ?? 1, r0 = rest.r; out.r = r0 + (to.r - r0) * k; out.curl = c0 + ((to.curl ?? 1) - c0) * k;
        if (u > 0) { for (let i = 0; i < 3; i++) { out.p[i] += (a.p[i] - out.p[i]) * u; out.thumb[i] += (a.thumb[i] - out.thumb[i]) * u; out.palm[i] += (a.palm[i] - out.palm[i]) * u; } out.p[2] += 0.16 * Math.sin(u * Math.PI); out.curl += (a.curl - out.curl) * u; out.r += (a.r - out.r) * u; }
    };
    function put(out, a, b, k, by, point) { v.set(b[0], b[1], b[2]); if (by) point ? v.applyMatrix4(by) : v.transformDirection(by); out[0] = a[0] + (v.x - a[0]) * k; out[1] = a[1] + (v.y - a[1]) * k; out[2] = a[2] + (v.z - a[2]) * k; }
    // frame: matrix of the vehicle; gate: 1 the restraint stands open, 0 closed; arms 0 to 1; steer -1 to 1 (radians of a cup); sway, side: of the body, radians.
    function update(frame, { gate = 0, arms = 0, steer = 0, sway = 0, side = 0, nod = 0, night = 0, time = 0, face = false }) {
        const s = now.seat; mats.cabin.cabin.uNight.value = night; let moved = false; const set = (i, x, e) => { if (!(Math.abs(last[i] - x) <= e)) { last[i] = x; moved = true; } };
        for (const q of now.meshes) { const p = q.part; if (p) { const a = p.turn ? steer * p.turn : gate * (p.open || 0); axis.set(p.axis[0], p.axis[1], p.axis[2]).normalize(); q.m.makeTranslation(p.o[0], p.o[1], p.o[2]).multiply(m1.makeRotationAxis(axis, a)).multiply(m2.makeTranslation(-p.o[0], -p.o[1], -p.o[2])); if (p.slide) q.m.premultiply(m1.makeTranslation(p.slide[0] * gate, p.slide[1] * gate, p.slide[2] * gate)); } q.mesh.matrix.multiplyMatrices(frame, q.m); q.mesh.matrixWorld.copy(q.mesh.matrix); }
        // One takes hold as it closes, and lets go as it opens.
        const held = clamp(1.25 - gate * 1.9, 0, 1); set(0, gate, 1e-4); set(1, arms, 1e-4); set(2, steer, 1e-3); set(3, sway, 2e-3); set(4, side, 2e-3); set(5, nod, 2e-3); if (arms > 0.01) set(6, time, 0.03); if (moved) { grip('L', hands.L, held, arms, time); grip('R', hands.R, held, arms, time); pose.sway = sway; pose.side = side; pose.nod = nod; }
        rider.sit(pose, frame, !moved); rider.head(face);
    }
    // Only the vehicle; who stands in it is the matter of another (cable.js).
    function place(frame, night) { mats.cabin.cabin.uNight.value = night; for (const q of now.meshes) { q.mesh.matrix.copy(frame); q.mesh.matrixWorld.copy(frame); } }
    function close() { if (!now) return; for (const q of now.meshes) group.remove(q.mesh); scene.remove(group); free(now.parts); now.plate.dispose(); mats.cabin.cabin.uPlate.value = null; now = null; stats.triangles = stats.meshes = 0; rider.rise(); }
    return { ask, step, has, open, update, place, close, forget, rider, group, stats, get seat() { return now?.seat; }, get on() { return !!now; }, get busy() { return !!job; }, get meshes() { return now?.meshes; }, materials: () => mats, dispose() { close(); forget(); if (mats) { mats.cabin.dispose(); mats.glass.dispose(); mats = null; } } };
}
