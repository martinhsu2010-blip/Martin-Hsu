// T-060: the running rides. Every moving part is a bone: twelve numbers (three rows of a matrix) that the shader reads from a texture.
// A ride has a clock of its own and is a function of it (only the bumper cars are simulated), so a later stage can put riders on any
// bone. Model frames: +z is ahead, +y up. Rides without riders run by themselves (stage A). `shift` sets the clock of one ride on or back:
// so a train stands ready when the player steps in, and a round begins and ends where they stand (rides.js). Rides whose seats are not bones of their
// own (the ring of the tower, the ship, most small rides) have a `twin`: a second bone that moves as the first, for the one seat the player takes.
import { TAU, clamp, ss, PLAZA, RIVER, SITE, KART_HALF } from './plan.js';
import { land } from './land.js';
import { tracks, sAt, poseAt } from './tracks.js';
import { createParade, FLOATS, BONES, LENGTH } from './parade.js';
const P = new Float64Array(13), Q = new Float64Array(13), sin = Math.sin, cos = Math.cos, hyp = Math.hypot;

// ---- sizes the models share
export const WHEEL = { r: 44, hub: 50, cabins: 28, turn: -1.15, period: 260 }, SHIP = { arm: 17, pivot: 21, turn: Math.PI / 2 }, SWING = { h: 21, r: 8.6, rope: 8.2, chairs: 28 }, TOWER = { h: 80, r: 3.2 }, CAROUSEL = { r: 13.5, rings: [[11.6, 14], [9.2, 11], [6.9, 8]] }, CUPS = { r: 12.5, tables: 3, cups: 4 }, HALL = { hx: 21, hz: 12.5, cars: 14 };
export const TRAINS = { steel: { trains: 2, cars: 7, gap: 2.9 }, wood: { trains: 2, cars: 6, gap: 2.7 }, family: { trains: 1, cars: 6, gap: 1.95 }, flume: { trains: 11, cars: 1, gap: 0 }, mine: { trains: 2, cars: 6, gap: 2.15 }, train: { trains: 2, cars: 8, gap: 6.6, bogie: 2.1 }, kart: { trains: 9, cars: 1, gap: 0 } };

// Writes the frame X, Y, Z, O of bone b into M.
function put(M, b, X0, X1, X2, Y0, Y1, Y2, Z0, Z1, Z2, x, y, z) { const k = b * 12; M[k] = X0; M[k + 1] = Y0; M[k + 2] = Z0; M[k + 3] = x; M[k + 4] = X1; M[k + 5] = Y1; M[k + 6] = Z1; M[k + 7] = y; M[k + 8] = X2; M[k + 9] = Y2; M[k + 10] = Z2; M[k + 11] = z; }
const turned = (M, b, x, y, z, a) => { const c = cos(a), s = sin(a); put(M, b, c, 0, -s, 0, 1, 0, s, 0, c, x, y, z); };
// Turned by a about y, then rolled about the own x axis by e.
const tipped = (M, b, x, y, z, a, e) => { const c = cos(a), s = sin(a), k = cos(e), n = sin(e); put(M, b, c, 0, -s, s * n, k, c * n, s * k, -n, c * k, x, y, z); };
const railed = (M, b, p, up = 0) => put(M, b, -p[9], -p[10], -p[11], p[6], p[7], p[8], p[3], p[4], p[5], p[0] + p[6] * up, p[1] + p[7] * up, p[2] + p[8] * up);

function runner(id, T) {
    const c = T[id], { trains, cars, gap, bogie } = TRAINS[id];
    return (t, M, b0) => { for (let k = 0; k < trains; k++) { const s = sAt(c, t + k * c.time / trains + (id === 'kart' ? 0.9 * sin(t * 0.09 + k * 2.1) : 0)); for (let i = 0; i < cars; i++) { const b = b0 + k * cars + i;
        if (bogie) { poseAt(c, s - i * gap + bogie, P); poseAt(c, s - i * gap - bogie, Q); const u = P[0] - Q[0], v = P[1] - Q[1], w = P[2] - Q[2], l = hyp(u, v, w), h = hyp(u, w), a = u / l, e = v / l, f = w / l, X = w / h, Z = -u / h; put(M, b, X, 0, Z, -e * -Z, h / l, e * -X, a, e, f, (P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2); continue; }
        poseAt(c, s - i * gap, P);
        if (id === 'kart') { const o = (k % 3 - 1) * (KART_HALF - 2.6) * 0.55; P[0] += P[9] * o; P[2] += P[11] * o; } if (id === 'flume' && P[1] < land.level.flumeWater + 0.4) P[1] += 0.04 * sin(t * 1.7 + k); railed(M, b, P); } } };
}
// Bumper cars: round bodies that push off each other and the walls, driven by a will of their own.
function bumpers(y) {
    const n = HALL.cars, pilot = { car: -1, steer: 0, go: 0, hit: 0, x: 0, z: 0 }, S = new Float64Array(n * 6), hx = HALL.hx - 1.3, hz = HALL.hz - 1.3; for (let i = 0; i < n; i++) { S[i * 6] = (i % 7 - 3) * 5.4; S[i * 6 + 1] = i < 7 ? -4 : 4; S[i * 6 + 4] = i * 1.7; } let last = NaN;
    const step = dt => { for (let i = 0; i < n; i++) { const k = i * 6; if (i === pilot.car) { drive(k, dt); continue; } const goal = S[k + 4] + 0.9 * sin(last * 0.31 + i * 2.3) * dt + (i % 2 ? 0.35 : -0.35) * dt; S[k + 4] = goal; const u = sin(goal), v = cos(goal); S[k + 2] += (u * 2.7 - S[k + 2]) * 1.5 * dt; S[k + 3] += (v * 2.7 - S[k + 3]) * 1.5 * dt; S[k] += S[k + 2] * dt; S[k + 1] += S[k + 3] * dt;
            walls(k); pairs(i, k); } };
    // The car the player drives: it goes where it points, as fast as the pedal says; what it is pushed by is told (drive.js shakes the seat).
    function drive(k, dt) { S[k + 4] += pilot.steer * 2.5 * dt * (0.45 + 0.55 * Math.min(1, hyp(S[k + 2], S[k + 3]) / 2)) * (pilot.go < -0.05 ? -1 : 1); const u = sin(S[k + 4]), v = cos(S[k + 4]), want = pilot.go * (pilot.go > 0 ? 4.4 : 2.4); S[k + 2] += (u * want - S[k + 2]) * 2.4 * dt; S[k + 3] += (v * want - S[k + 3]) * 2.4 * dt; S[k] += S[k + 2] * dt; S[k + 1] += S[k + 3] * dt; const a = S[k + 2], b = S[k + 3]; walls(k); pairs(pilot.car, k); told(a, b, k); }
    function told(a, b, k) { const x = S[k + 2] - a, z = S[k + 3] - b, l = hyp(x, z); if (l > 0.35) { pilot.hit = Math.max(pilot.hit, l); pilot.x = x; pilot.z = z; } }
    function walls(k) { const mine = k === pilot.car * 6;
            if (Math.abs(S[k]) > hx) { S[k] = Math.sign(S[k]) * hx; S[k + 2] *= -0.8; if (!mine) S[k + 4] = -S[k + 4]; } if (Math.abs(S[k + 1]) > hz) { S[k + 1] = Math.sign(S[k + 1]) * hz; S[k + 3] *= -0.8; if (!mine) S[k + 4] = Math.PI - S[k + 4]; } }
    function pairs(i, k) { const own = pilot.car;
            for (let j = 0; j < i; j++) { const q = j * 6, a = S[k] - S[q], b = S[k + 1] - S[q + 1], d = hyp(a, b) || 1; if (d < 2.15) { const o = (2.15 - d) / 2 / d; S[k] += a * o; S[k + 1] += b * o; S[q] -= a * o; S[q + 1] -= b * o; const a0 = S[own * 6 + 2], b0 = S[own * 6 + 3], w = ((S[k + 2] - S[q + 2]) * a + (S[k + 3] - S[q + 3]) * b) / d; if (w < 0) { S[k + 2] -= w * a / d * 1.2; S[k + 3] -= w * b / d * 1.2; S[q + 2] += w * a / d * 1.2; S[q + 3] += w * b / d * 1.2; if (j === own) told(a0, b0, own * 6); } } } }
    const move = (t, M, b0) => { if (last !== last || t < last || t - last > 3) last = t - 0.02; for (let m = 0; m < 6 && t - last > 0; m++) { const dt = Math.min(0.04, t - last); last += dt; step(dt); } for (let i = 0; i < n; i++) turned(M, b0 + i, PLAZA.bumper.x + S[i * 6], y, PLAZA.bumper.z + S[i * 6 + 1], S[i * 6 + 4]); }; return Object.assign(move, { pilot, cars: S });
}
// How a drop tower moves in 60 s: loads, climbs, waits, falls, is caught, sinks. -> metres over the ground of the seats
export function towerAt(t) { t = ((t % 60) + 60) % 60; const top = TOWER.h - 9, lo = 1.2; if (t < 16) return lo; if (t < 38) return lo + (top - lo) * ss((t - 16) / 22); if (t < 42.5) return top; t -= 42.5; const free = 3.05, h = 0.5 * 9.0 * free * free; if (t < free) return top - 0.5 * 9.0 * t * t; t -= free; const v = 9.0 * free, y = top - h, stop = 1.9; if (t < stop) return y - v * t + v * t * t / (2 * stop) ; t -= stop; const z = y - v * stop / 2; return z + (lo - z) * ss(t / 6); }
const wave = (t, on, run, off) => { const q = ((t % off) + off) % off; return q < on ? 0 : ss((q - on) / 9) * ss((run - q) / 10); };      // how far a ride is up to speed within its round
export const speedOf = wave;

// spin: small rides of the gaps [x, y, z, kind, phase] (layout.js).
export function createMotion(spin = []) {
    const T = tracks(), L = land.level, list = [], both = f => (t, M, b) => { f(t, M, b); M.copyWithin(b * 12 + 12, b * 12, b * 12 + 12); }, add = (id, x, z, r, count, move, y = 0) => { const ride = { id, x, z, r, from: list.length ? list.at(-1).from + list.at(-1).count : 0, count, move, y, shift: 0, soft: 1, twin: false }; list.push(ride); return ride; };
    add('steel', -110, 1870, 190, 14, runner('steel', T)); add('wood', 152, 2104, 130, 12, runner('wood', T)); add('family', -262, 1512, 40, 6, runner('family', T)); add('flume', 186, 1850, 100, 11, runner('flume', T)); add('mine', 4, 2104, 44, 12, runner('mine', T)); add('train', -120, 1840, 640, 16, runner('train', T)); add('kart', -498, 1736, 120, 9, runner('kart', T));
    { const p = PLAZA.ferris, y = L.ferris + WHEEL.hub, ax = sin(WHEEL.turn), az = cos(WHEEL.turn); add('wheel', p.x, p.z, 55, 1 + WHEEL.cabins, (t, M, b) => { const a = t / WHEEL.period * TAU; tippedAxis(M, b, p.x, y, p.z, a); for (let i = 0; i < WHEEL.cabins; i++) { const e = a + i / WHEEL.cabins * TAU, u = cos(e) * WHEEL.r, v = sin(e) * WHEEL.r; turned(M, b + 1 + i, p.x + az * u, y + v, p.z - ax * u, WHEEL.turn); } }, y); }
    { const p = PLAZA.carousel, y = L.carousel, N = CAROUSEL.rings; add('carousel', p.x, p.z, 16, 1 + N.reduce((s, r) => s + r[1], 0), (t, M, b) => { const a = -t * 0.42; turned(M, b, p.x, y, p.z, a); let k = b + 1; N.forEach(([r, n], j) => { for (let i = 0; i < n; i++) { const e = i / n * TAU + j * 0.31, c = -e - a, x = p.x + cos(c) * r, z = p.z + sin(c) * r; turned(M, k++, x, y + 1.35 + 0.34 * sin(t * 2.1 + i * 2.4 + j), z, a + e + Math.PI); } }); }, y); }
    { const p = PLAZA.teacups, y = L.teacups; add('cups', p.x, p.z, 16, 1 + CUPS.tables * (1 + CUPS.cups), (t, M, b) => { const a = t * 0.32; turned(M, b, p.x, y, p.z, a); let k = b + 1; for (let j = 0; j < CUPS.tables; j++) { const e = a + j / CUPS.tables * TAU, x = p.x + sin(e) * 6.7, z = p.z + cos(e) * 6.7, g = -t * 0.75 - j; turned(M, k++, x, y + 0.34, z, g); for (let i = 0; i < CUPS.cups; i++) { const f = g + i / CUPS.cups * TAU, r = 2.75; turned(M, k++, x + sin(f) * r, y + 0.42, z + cos(f) * r, (1.1 * t - 3.85 * cos(t * 0.13 + i + j * 3)) * (i % 2 ? 1 : -1)); } } }, y); }
    { const p = PLAZA.tower, y = L.tower; add('drop', p.x, p.z, 10, 2, both((t, M, b) => turned(M, b, p.x, y + towerAt(t), p.z, 0)), y).twin = true; }
    { const p = PLAZA.ship, y = L.ship + SHIP.pivot; add('ship', p.x, p.z, 20, 2, both((t, M, b) => tipped(M, b, p.x, y, p.z, SHIP.turn, 1.12 * wave(t, 10, 62, 72) * sin(t * TAU / 7.4))), y).twin = true; }
    { const p = PLAZA.swing, y = L.swing; let a = 0, was = NaN; add('swing', p.x, p.z, 22, 1 + SWING.chairs, (t, M, b) => { const w = wave(t, 12, 66, 78); if (was === was) a += clamp(t - was, 0, 0.1) * w * 1.15; was = t; const top = y + SWING.h - 6 * (1 - w), lean = 0.10 * w; tipped(M, b, p.x, top, p.z, a, lean); const out = Math.atan(w * w * 1.32 * 1.05 * (SWING.r + 5) / 9.81 * 1.0); for (let i = 0; i < SWING.chairs; i++) { const row = i % 2, r = SWING.r - row * 1.9, e = i / SWING.chairs * TAU, x = sin(e) * r, z = cos(e) * r, k = b * 12, X = M[k] * x + M[k + 1] * 0 + M[k + 2] * z + p.x, Y = M[k + 4] * x + M[k + 6] * z + top, Z = M[k + 8] * x + M[k + 10] * z + p.z, g = a + e; tipped(M, b + 1 + i, X, Y - 0.15, Z, g, -out * (1 + 0.05 * sin(t * 1.3 + i))); } }, y); }
    add('bumper', PLAZA.bumper.x, PLAZA.bumper.z, 26, HALL.cars, bumpers(L.bumper + 0.34), L.bumper);
    { const y = L.riverWater, n = 18; add('tubes', RIVER.x, RIVER.z, 70, n, (t, M, b) => { for (let i = 0; i < n; i++) { const e = i / n * TAU + t * 0.0105 + 0.05 * sin(i * 5.1), o = RIVER.wide / 2 + 2.6 * sin(i * 3.7 + t * 0.05); tipped(M, b + i, RIVER.x + cos(e) * (RIVER.rx - o), y + 0.03 * sin(t * 1.3 + i), RIVER.z + sin(e) * (RIVER.rz - o), t * 0.12 * (i % 2 ? 1 : -1) + i, 0.03 * sin(t * 1.1 + i * 2)); } }, y); }
    for (const [x, y, z, kind, phase] of spin) { const ride = add('spin' + kind, x, z, 6, 2, both((t, M, b) => kind === 2 ? tipped(M, b, x, y, z, phase, 0.75 * ride.soft * sin(t * 1.5 + phase)) : turned(M, b, x, y + (kind === 1 ? 0.5 + 0.5 * sin(t * 0.7 + phase) : 0), z, t * (kind === 1 ? 0.8 : 0.55) + phase)), y); ride.twin = true; ride.phase = phase; }
    const parade = createParade(); add('parade', -110, 1540, LENGTH / 4, FLOATS * BONES, (t, M, b) => parade.write(t, M, b));      // moved by index.js: it waits for people
    const bones = list.at(-1).from + list.at(-1).count, M = new Float32Array(Math.ceil(bones * 3 / 128) * 128 * 4);
    return { list, bones, M, parade, tracks: T, byId: Object.fromEntries(list.map(r => [r.id, r])), update(t, near = null) { for (const r of list) if (!near || near(r)) r.move(t + r.shift, M, r.from); return M; } };
}
// The rotor of the wheel: turned by the way it faces, then about its own axle (z of the model).
function tippedAxis(M, b, x, y, z, a) { const c = cos(WHEEL.turn), s = sin(WHEEL.turn), k = cos(a), n = sin(a); put(M, b, c * k, n, -s * k, -c * n, k, s * n, s, 0, c, x, y, z); }
void SITE;
