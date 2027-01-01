// T-060 stage B: the programme of every ride: which car the player gets, when it stands, when it goes, when it stands again. Plain numbers and
// matrices, no drawing: ride.js seats the player in it, park_check.mjs runs it in node.
//
// Every ride goes by its own clock (motion.js). A programme only sets that clock on (`axle`): rides that run by themselves keep their timetable and
// one gets the next train; rides that turn for ever come to rest, take the player on, turn so many rounds and rest again at the same place.
//   standing  the ride stands; since: for how long, left: how long it still will (seconds)
//   part      0 to 1: how much of the round is over
//   frame     matrix of the vehicle (columns), after the bones have been written
import { TAU, clamp, ss, mix } from './plan.js';
import { TRAINS, WHEEL, SWING } from './motion.js';
import { sAt, EASE } from './tracks.js';
const PI = Math.PI, mod = (a, n) => ((a % n) + n) % n, hyp = Math.hypot;
const HOLD = ['Hold on with both hands', '請雙手扶好'];
// seat: seats.js; car: which one of a train; tone: its colour (cockpit.js); long: what one reads on its plate.
export const RIDES = {
    steel: { name: ['Comet Tail', '彗星雲霄飛車'], seat: 'steel', car: 0, notice: ['Head back, hold the harness', '頭部後靠，握住護肩'], arms: true, photo: 'drop', wind: 1, rattle: 0.5, clack: 7.5 },
    wood: { name: ['Timber Creek', '木溪雲霄飛車'], seat: 'wood', car: 0, notice: ['Stay seated, hold the bar', '請坐好，握住安全桿'], arms: true, photo: 'drop', wind: 1, rattle: 1, clack: 6 },
    family: { name: ['Acorn Express', '橡果小飛車'], seat: 'family', car: 0, notice: HOLD, arms: true, photo: 'drop', wind: 0.6, rattle: 0.6, clack: 5 },
    mine: { name: ['Canyon Gold', '峽谷淘金礦車'], seat: 'mine', car: 2, notice: ['Low tunnel: stay seated', '隧道低矮，請勿站立'], arms: true, photo: 'drop', wind: 0.7, rattle: 1, clack: 5.5 },
    flume: { name: ['Timber Flume', '圓木急流船'], seat: 'flume', car: 0, notice: ['You will get wet', '您會弄濕'], arms: true, photo: 'plunge', wind: 0.6, rattle: 0.15, water: 0.5, clack: 5 },
    train: { name: ['Starlight Railway', '環園小火車'], seat: 'train', car: 2, notice: ['Keep the gate shut', '行車中請勿開門'], wind: 0.3, rattle: 0.45, steam: 1 },
    wheel: { name: ['Starlight Wheel', '星光摩天輪'], seat: 'wheel', notice: ['Do not rock the cabin', '請勿搖晃車廂'], wind: 0.12 },
    carousel: { name: ['Moonlight Carousel', '月光旋轉木馬'], seat: 'horse', notice: HOLD, turns: 4, period: TAU / 0.42, wind: 0.1 },
    drop: { name: ['Meteor Drop', '流星自由落體'], seat: 'drop', notice: ['Head back, hold the harness', '頭部後靠，握住護肩'], period: 60, stands: [{ at: 53.5, wait: 22.4 }], arms: true, photo: 'fall', wind: 1, rattle: 0.1 },
    ship: { name: ['Sky Pirate', '天空海盜船'], seat: 'ship', notice: ['Hold the bar', '請握住安全桿'], period: 72, stands: [{ at: 62.2, wait: 19.8 }], arms: true, wind: 0.8 },
    swing: { name: ['Cloud Swing', '雲端飛椅'], seat: 'swing', notice: ['Keep the chain closed', '請勿解開安全鏈'], period: 78, stands: [{ at: 66.2, wait: 23.8 }], arms: true, wind: 0.8 },
    cups: { name: ['Tea Party', '旋轉咖啡杯'], seat: 'cup', notice: ['Turn the wheel to spin', '轉動中央圓盤'], turns: 3, period: TAU / 0.32, spin: true, wind: 0.15 },
    kart: { name: ['Starlight Raceway', '星光賽車場'], seat: 'kart', notice: ['Race: 3 laps', '比賽：三圈'], drive: 'kart', wind: 0.9, rattle: 0.7, motor: 1 },
    bumper: { name: ['Bumper Stars', '碰碰車'], seat: 'bumper', notice: ['Both hands on the wheel', '雙手握住方向盤'], drive: 'bumper', wind: 0, motor: 0.5 },
    slides: { name: ['Lagoon Slides', '滑水道'], seat: 'raft', notice: HOLD, arms: true, wind: 0.5, water: 1 },
    tubes: { name: ['Lazy River', '漂漂河'], seat: 'tube', notice: HOLD, wind: 0, water: 0.35 },
    spin0: { name: ['Flying Teapots', '飛天茶壺'], seat: 'teapot', notice: HOLD, turns: 4, period: TAU / 0.55, wind: 0.2 }, spin1: { name: ['Little Aces', '小飛機'], seat: 'plane', notice: HOLD, turns: 6, period: TAU / 0.8, wind: 0.35 },
    spin2: { name: ['Swinging Boat', '搖搖船'], seat: 'boat', notice: HOLD, turns: 11, period: TAU / 1.5, soft: true, wind: 0.25 }, spin3: { name: ['Duck Pond', '鴨鴨旋轉'], seat: 'duck', notice: HOLD, turns: 4, period: TAU / 0.55, wind: 0.2 }
};
// Of the seat in the bone: [x, y, z, turn]. The rest sit where their bone is.
const benchUp = (() => { const t = -4 * 1.35 / 8; return 1.9 * t ** 4 + 0.5 * t * t - 17.3; })();
export const BASE = { drop: [3.2, 0, 0, PI / 2], ship: [0, benchUp, -5.4, 0], swing: [0, -SWING.rope, 0, PI / 2], spin0: [0, 0.75, 3.5, PI / 2], spin1: [0, 0.75, 3.5, PI / 2], spin3: [0, 0.75, 3.5, PI / 2] };
// Bone b of M with a seat at `base` in it, as the elements of a Matrix4.
export function seatFrame(M, b, base, out) {
    const k = b * 12, [x, y, z, a] = base || [0, 0, 0, 0], c = Math.cos(a), s = Math.sin(a);
    for (let r = 0; r < 3; r++) { const X = M[k + r * 4], Y = M[k + r * 4 + 1], Z = M[k + r * 4 + 2]; out[r] = X * c - Z * s; out[4 + r] = Y; out[8 + r] = X * s + Z * c; out[12 + r] = M[k + r * 4 + 3] + X * x + Y * y + Z * z; } out[3] = out[7] = out[11] = 0; out[15] = 1; return out;
}

// ---- rides with a timetable. stands: [{ at, wait }] of phase 0; count of trains, which car.
function timetable(axle, { period, stands, groups = 1, first = 0, cars = 1, car = 0, board = 0 }) {
    const P = { standing: true, since: 9, left: 9, part: 0, stop: board, group: 0, bone: 0 }; let fresh = true, t = axle.t;
    const phase = (k, t) => mod(t + k * period / groups, period), need = Math.min(8.5, stands[board].wait - 1);
    // The train that comes next, or the one that stands there with time enough to get in.
    { let best = 1e9; for (let k = 0; k < groups; k++) { const u = mod(phase(k, t) - stands[board].at, period), late = stands[board].wait - need, soon = Math.max(0, late - 2), add = u <= late ? Math.max(0, soon - u) : period - u + soon; if (add < best) { best = add; P.group = k; } } axle.t = t += best; }
    P.bone = first + P.group * cars + car;
    const read = () => { const p = phase(P.group, t); let next = 1e9, gone = 1e9; P.standing = false; for (let i = 0; i < stands.length; i++) { const u = mod(p - stands[i].at, period); if (u < stands[i].wait) { P.standing = true; P.stop = i; P.since = fresh ? 9 : u; P.left = stands[i].wait - u; P.part = fresh ? 0 : 1; return; } next = Math.min(next, period - u); gone = Math.min(gone, u - stands[i].wait); } fresh = false; P.part = gone / (gone + next); P.next = next; P.gone = gone; }; read();
    P.tick = () => { t = axle.t; read(); }; P.skip = () => { if (P.standing) return; axle.t = t += P.next + 0.05; read(); };
    return P;
}
// ---- rides that turn for ever: rest, a start, so much of their own time, a stop, rest.
export function rounds(axle, { length, rate = 1, ramp = 5, rest = 9, stay = 26 }) {
    const run = length / rate - ramp, P = { standing: true, since: 9, left: rest, part: 0, stop: 0, bone: 0, rate: 0 }; let q = 0, t0 = axle.t, first = true;
    const gone = u => u <= 0 ? 0 : u < ramp ? rate * ramp * (Math.pow(u / ramp, 3) - Math.pow(u / ramp, 4) / 2) : u < ramp + run ? rate * (u - ramp / 2) : u < 2 * ramp + run ? length - gone(2 * ramp + run - u) : length;
    const all = () => (first ? rest : stay) + 2 * ramp + run, read = () => { const r = first ? rest : stay, u = q - r; P.standing = u < 0; P.since = first ? 9 : q; P.left = Math.max(0, -u); P.part = first && u < 0 ? 0 : u < 0 ? 1 : clamp(u / (2 * ramp + run), 0, 1); P.rate = u < 0 ? 0 : rate * ss(u / ramp) * ss((2 * ramp + run - u) / ramp); };
    P.tick = dt => { q += dt; while (q >= all()) { q -= all(); t0 += length; first = false; } axle.t = t0 + gone(q - (first ? rest : stay)); read(); }; P.skip = () => { if (!P.standing) { q = 0; t0 += length; first = false; axle.t = t0; read(); } }; read(); return P;
}

// What the motion of the park gives each ride; `near`: [x, z] where the player gets on.
export function programme(id, r, motion, clock, near, more = {}) {
    const def = RIDES[id], T = motion.tracks, M = motion.M, axle = { get t() { return clock() + r.shift; }, set t(v) { r.shift = v - clock(); } }, nearest = list => list.reduce((b, i) => { const k = i * 12, e = hyp(M[k + 3] - near[0], M[k + 11] - near[1]); return e < b[0] ? [e, i] : b; }, [1e9, list[0]])[1], bones = (n, f = i => i) => Array.from({ length: n }, (_, i) => r.from + f(i));
    let P; const base = BASE[id];
    if (TRAINS[id] && T[id].halts.length) { const c = T[id], q = TRAINS[id], stands = c.halts.map(h => ({ at: c.W[h.i] + EASE / 2, wait: h.wait - EASE })); P = timetable(axle, { period: c.time, stands, groups: q.trains, cars: q.cars, car: def.car, first: r.from, board: more.stop ?? stands.length - 1 }); P.track = c; P.s = () => sAt(c, axle.t + P.group * c.time / q.trains) - def.car * q.gap; }
    else if (def.stands) { P = timetable(axle, { period: def.period, stands: def.stands, first: r.from, car: r.twin ? 1 : 0 }); if (id === 'swing') { P.bone = nearest(bones(14, i => 1 + 2 * i)); } P.phase = () => mod(axle.t, def.period); }
    else if (id === 'wheel') { let best = 0, d = 1e9; const t = axle.t; for (let i = 0; i < WHEEL.cabins; i++) { const e = mod(-0.25 - i / WHEEL.cabins - t / WHEEL.period + 0.5, 1) - 0.5; if (Math.abs(e) < Math.abs(d)) { d = e; best = i; } } axle.t = t + d * WHEEL.period; P = rounds(axle, { length: WHEEL.period, rate: 2.1, ramp: 7, rest: 10 }); P.bone = r.from + 1 + best; P.number = best + 1; }
    else if (id === 'tubes') { const at = Math.atan2((near[1] - r.z) / 50, (near[0] - r.x) / 66), w = 0.0105, t = axle.t; let best = 0, d = 1e9; for (let i = 0; i < r.count; i++) { const e = mod(at - (i / r.count * TAU + t * w + 0.05 * Math.sin(i * 5.1)) + PI, TAU) - PI; if (Math.abs(e) < Math.abs(d)) { d = e; best = i; } } axle.t = t + d / w; P = rounds(axle, { length: TAU / w, rate: 4, ramp: 4, rest: 8 }); P.bone = r.from + best; }
    else { if (def.soft) axle.t = Math.round(axle.t / def.period) * def.period - (more.phase || 0) / 1.5; else if (id.startsWith('spin')) { const k = (r.from + 1) * 12, c = r.x, z = r.z, want = Math.atan2(near[0] - c, near[1] - z), is = Math.atan2(M[k + 2], M[k + 10]); axle.t += mod(want - is, TAU) * def.period / TAU; }
        P = rounds(axle, { length: def.turns * def.period, rest: 8, ramp: def.soft ? 8 : 5 }); P.bone = id === 'carousel' ? nearest(bones(14, i => 1 + i)) : id === 'cups' ? nearest(bones(12, i => 2 + i + Math.floor(i / 4))) : r.from + 1;
        if (def.soft) { const tick = P.tick, full = def.turns * def.period; P.tick = dt => { tick(dt); r.soft = P.standing ? 0 : ss(P.part * full / 9) * ss((1 - P.part) * full / 9); }; r.soft = 0; } }
    P.frame = out => seatFrame(M, P.bone, base, out); P.axle = axle; return P;
}
// Where a coaster goes fastest down its first drop: metres along the track, for the picture.
export function photoAt(c) { let from = 0; const start = c.lift ? c.lift[1] : 0; let best = 0, v = 0; for (let i = 0; i < c.n; i++) { const s = c.S[i]; if (s < start || s > start + 220) continue; if (!from) from = s; if (c.V[i] > v + 0.05) { v = c.V[i]; best = s; } } return mix(from, best, 0.72); }
