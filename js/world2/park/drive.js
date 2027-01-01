// T-060 stage B: what the player drives in the park: a go-kart in a race of three laps against eight others, and a bumper car (its physics
// are those of the other bumper cars, motion.js). No drawing here; both give what ride.js asks of a programme (rides.js).
//
// A kart lives in the coordinates of its track: s metres along it, o metres to the right of its middle, h its heading against it. So it can
// neither leave the track nor lose its way; the barriers push it back.
import { clamp, KART_HALF } from './plan.js';
import { poseAt } from './tracks.js';
import { seatFrame } from './rides.js';
const mod = (a, n) => ((a % n) + n) % n, WIDE = KART_HALF - 0.95, LAPS = 3, TOP = 16.5;

export function createRace(r, motion, near) {
    const c = motion.tracks.kart, M = motion.M, n = r.count, Q = new Float64Array(13), bend = new Float32Array(c.n + 1), mine = 5;
    // How much the track bends to the right, per metre.
    for (let i = 0; i <= c.n; i++) { const a = ((i - 1 + c.n) % c.n) * 9, b = ((i + 1) % c.n) * 9, l = 2 * c.len / c.n; bend[i] = (c.F[a] * c.F[b + 2] - c.F[a + 2] * c.F[b]) / l; }
    const bendAt = s => { const f = mod(s, c.len) / c.len * c.n, i = f | 0; return bend[i] + (bend[Math.min(c.n, i + 1)] - bend[i]) * (f - i); }, paceAt = s => { const f = mod(s, c.len) / c.len * c.n, i = f | 0; return c.V[i]; };
    let line = 0; { let d = 1e9; for (let i = 0; i < c.n; i++) { const e = Math.hypot(c.P[i][0] - near[0], c.P[i][2] - near[1]); if (e < d) { d = e; line = c.S[i]; } } }
    const cars = Array.from({ length: n }, (_, i) => ({ s: 0, o: 0, v: 0, h: 0, goal: 0, skill: 0.90 + 0.13 * ((i * 0.618) % 1), lap: 0, yaw: 0, slide: 0 })), me = cars[mine];
    const P = { standing: true, since: 9, left: 1e9, part: 0, stop: 0, bone: r.from + mine, tone: mine, laps: LAPS, lap: 0, place: n, lapTime: 0, last: 0, best: 0, times: [], total: 0, count: 0, state: 'grid', hit: 0, steer: 0, speed: 0, number: mine + 1, karts: n, final: 0 };
    let q = 0;
    function grid() { cars.forEach((k, i) => { const at = i === mine ? 6 : i === 6 ? 5 : i; k.s = -4 - at * 3.4; k.o = at % 2 ? 1.9 : -1.9; k.v = k.h = k.yaw = k.slide = 0; k.goal = k.o; }); Object.assign(P, { state: 'grid', standing: true, since: 9, left: 1e9, part: 0, lap: 0, lapTime: 0, last: 0, times: [], total: 0, count: 0, hit: 0, final: 0 }); q = 0; }
    grid();
    function player(dt, steer, go) {
        const k = me, grip = 1 - k.slide * 0.45, want = go >= 0 ? go * TOP : k.v > 0.5 ? -4 : go * 3.5, push = k.v > want ? (go < -0.05 ? 13 : 2.6 + 0.012 * k.v * k.v) : 7.5 * (1 - 0.72 * Math.max(0, k.v) / TOP); k.v += clamp(want - k.v, -push * dt, push * dt);
        // Front wheels turn the kart, at speed only as far as the tyres hold; beyond that it slides on.
        const most = 15.5 * grip / Math.max(3, Math.abs(k.v)), turn = clamp(steer * k.v / 3.6, -most, most), over = Math.abs(steer * k.v / 3.6) > most * 1.15; k.slide += ((over && k.v > 8 ? 1 : 0) - k.slide) * Math.min(1, dt * 3); if (over) k.v -= 1.8 * dt;
        k.yaw = turn; k.h += turn * dt; k.h -= k.v * Math.cos(k.h) * bendAt(k.s) * dt; k.h = clamp(k.h, -1.5, 1.5); k.o += k.v * Math.sin(k.h) * dt; k.s += k.v * Math.cos(k.h) / Math.max(0.4, 1 - k.o * bendAt(k.s)) * dt;
        if (Math.abs(k.o) > WIDE) { const into = Math.abs(k.v * Math.sin(k.h)); k.o = Math.sign(k.o) * WIDE; if (k.h * k.o * k.v > 0) { if (into > 0.8) P.hit = Math.max(P.hit, into * 0.8); k.v *= 1 - Math.min(0.5, into * 0.06); k.h *= -0.25; } }
    }
    // Others keep to a line of their own, look for a way past the one before them, and wait a little for a player who falls behind.
    function other(k, i, dt) {
        const lead = k.s - me.s, pace = paceAt(k.s) * k.skill * (P.state === 'race' ? clamp(1.05 - lead * 0.0022, 0.9, 1.14) : P.state === 'over' ? 0.8 : 1); let want = pace; k.goal = 2.3 * Math.sin(k.s * 0.021 + i * 2.1); for (const e of cars) { if (e === k) continue; const d = e.s - k.s; if (d > 0 && d < 9 && Math.abs(e.o - k.o) < 1.7) { k.goal = e.o > 0 ? e.o - 2.3 : e.o + 2.3; if (d < 3.2) want = Math.min(want, Math.max(0, e.v - 0.8)); } }
        k.v += clamp(want - k.v, -9 * dt, 6 * dt); const was = k.o; k.o += clamp(clamp(k.goal, -WIDE, WIDE) - k.o, -2.4 * dt, 2.4 * dt) * Math.min(1, k.v / 4); k.s += k.v / Math.max(0.5, 1 - k.o * bendAt(k.s)) * dt; k.h += (Math.atan2((k.o - was) / dt, Math.max(2, k.v)) - k.h) * Math.min(1, dt * 6);
    }
    const LONG = 2.0, BROAD = 1.3;
    function knocks() { for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = cars[i], b = cars[j], ds = a.s - b.s, d = a.o - b.o, x = LONG - Math.abs(ds), y = BROAD - Math.abs(d); if (x <= 0 || y <= 0) continue; const own = a === me || b === me; if (x < y) { const g = Math.sign(ds) || 1, v = (a.v - b.v) * g; a.s += g * x / 2; b.s -= g * x / 2; if (v < 0) { const e = (a.v - b.v) * 0.55; if (own) P.hit = Math.max(P.hit, Math.abs(v)); a.v -= e; b.v += e; } } else { const g = Math.sign(d) || 1; a.o = clamp(a.o + g * y / 2, -WIDE, WIDE); b.o = clamp(b.o - g * y / 2, -WIDE, WIDE); if (own) P.hit = Math.max(P.hit, 0.7); } } }
    function step(dt, steer, go) {
        q += dt; if (P.state === 'grid') { P.standing = true; P.since = 9; P.left = Math.max(0, 7 - q); if (q > 7) { P.state = 'lights'; P.standing = false; q = 0; } return; }
        if (P.state === 'lights') { P.count = Math.max(0, 3 - Math.floor(q)); if (q > 3) { P.state = 'race'; q = 0; } return; }
        if (P.state === 'done') { P.standing = true; P.since = q; P.left = 1e9; }
        const race = P.state === 'race'; if (race) { P.total += dt; P.lapTime += dt; if (P.total > 260) finish(); }      // whoever does not drive is called in
        if (race) player(dt, steer, go); else { const k = me, far = P.stopAt - k.s, v = P.state === 'done' ? 0 : Math.min(9, Math.sqrt(Math.max(0, 2 * 2.2 * (far - 0.3)))); k.v += clamp(v - k.v, -8 * dt, 3 * dt); k.h -= k.h * Math.min(1, dt * 3); k.yaw = k.v * bendAt(k.s); k.o += (2.6 - k.o) * Math.min(1, dt * 0.8); k.s += k.v * dt; if (P.state === 'over' && (far < 0.5 || k.v < 0.05 && q > 2)) { k.v = 0; P.state = 'done'; q = 0; P.part = 1; } }
        cars.forEach((k, i) => i !== mine && other(k, i, dt)); knocks();
        // Laps: the line is at s = 0, a round later at the length of the track.
        if (race && me.s >= (P.lap) * c.len && P.lap === 0) P.lap = 1; if (race && P.lap && me.s >= P.lap * c.len) { P.times.push(P.lapTime); P.last = P.lapTime; P.best = P.best ? Math.min(P.best, P.lapTime) : P.lapTime; P.lapTime = 0; if (P.lap >= LAPS) finish(); else P.lap++; }
        if (race || P.state === 'over') { P.place = P.final || 1 + cars.filter(k => k !== me && k.s > me.s).length; P.part = race ? clamp(me.s / (LAPS * c.len), 0, 1) : 1; }
    }
    function finish() { P.final = 1 + cars.filter(k => k !== me && k.s > me.s).length; P.place = P.final; P.state = 'over'; q = 0; P.stopAt = me.s + Math.max(26, me.v * me.v / 4.4 + 6); }
    let rest = 0, input = { steer: 0, go: 0 };
    P.tick = (dt, hand) => { if (hand) input = hand; P.steer += (input.steer - P.steer) * Math.min(1, dt * 9); rest = Math.min(0.1, rest + dt); while (rest > 1e-6) { const d = Math.min(rest, 1 / 60); rest -= d; step(d, P.steer, input.go); } P.speed = me.v; };
    P.skip = () => { if (P.state === 'done') return; if (P.state !== 'over') finish(); me.v = 0; P.stopAt = me.s; P.state = 'done'; P.standing = true; P.since = 0; q = 0; P.part = 1; };
    P.again = grid;
    // Instead of what motion.js wrote for the karts.
    P.write = () => { for (let i = 0; i < n; i++) { const k = cars[i], b = (r.from + i) * 12; poseAt(c, line + k.s, Q); const C = Math.cos(k.h), S = Math.sin(k.h), x = Q[0] + Q[9] * k.o, y = Q[1] + Q[10] * k.o, z = Q[2] + Q[11] * k.o; for (let j = 0; j < 3; j++) { const t = Q[3 + j], u = Q[6 + j], a = Q[9 + j]; M[b + j * 4] = -(a * C - t * S); M[b + j * 4 + 1] = u; M[b + j * 4 + 2] = t * C + a * S; } M[b + 3] = x; M[b + 7] = y; M[b + 11] = z; } };
    P.frame = out => seatFrame(M, P.bone, null, out); P.cars = cars; P.line = line; return P;
}

// Bumper cars: a session of 80 seconds; before and after it all cars stand.
export function createBumpers(r, motion, clock, near) {
    const GO = 80, REST = 8, STAY = 30, pilot = r.move.pilot, M = motion.M, P = { standing: true, since: 9, left: REST, part: 0, stop: 0, bone: r.from, tone: 0, hit: 0, steer: 0, speed: 0, state: 'grid', time: GO }; let q = 0, first = true, t0 = clock() + r.shift;
    { let d = 1e9; for (let i = 0; i < r.count; i++) { const k = (r.from + i) * 12, e = Math.hypot(M[k + 3] - near[0], M[k + 11] - near[1]); if (e < d) { d = e; P.bone = r.from + i; P.tone = i; } } } P.number = P.tone + 1; pilot.car = P.tone; pilot.steer = pilot.go = pilot.hit = 0;
    P.tick = (dt, hand) => {
        q += dt; const rest = first ? REST : STAY; if (q > rest + GO) { q -= rest + GO; first = false; } const u = q - (first ? REST : STAY); P.standing = u < 0; P.since = first ? 9 : q; P.left = Math.max(0, -u); P.part = u < 0 ? first ? 0 : 1 : u / GO; P.time = clamp(GO - u, 0, GO); P.state = u < 0 ? first ? 'grid' : 'done' : 'go';
        if (hand) { P.steer += (hand.steer - P.steer) * Math.min(1, dt * 10); pilot.steer = u < 0 ? 0 : P.steer; pilot.go = u < 0 ? 0 : hand.go; } const rate = u < 0 ? 0 : Math.min(1, u / 1.5, (GO - u) / 1.5); t0 += dt * rate; r.shift = t0 - clock(); P.speed = Math.hypot(r.move.cars[P.tone * 6 + 2], r.move.cars[P.tone * 6 + 3]) * rate;
        if (pilot.hit) { P.hit = Math.max(P.hit, pilot.hit); pilot.hit = 0; }
    };
    P.skip = () => { if (!P.standing) { q = 0; first = false; P.standing = true; P.since = 0; P.left = STAY; P.part = 1; } }; P.leave = () => { pilot.car = -1; }; P.frame = out => seatFrame(M, P.bone, null, out); return P;
}

// Down one of the three slides on a ring: metres along its line, as fast as its slope lets one go, then on across the basin.
export function createSlide(line, clear) {
    const n = line.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(...[0, 1, 2].map(k => line[i][k] - line[i - 1][k]))); const len = S[n - 1], P = { standing: true, since: 9, left: 7, part: 0, stop: 0, bone: -1, hit: 0, speed: 0, splash: 0, roll: 0 }; let q = 0, s = 0.4, v = 0, state = 'top', x = 0, z = 0, y = 0, a = 0, swing = 0, f = [0, 0, 1];
    const at = s => { let i = 1; while (i < n - 1 && S[i] < s) i++; const t = clamp((s - S[i - 1]) / (S[i] - S[i - 1]), 0, 1), p = line[i - 1], w = line[i], d = [0, 1, 2].map(k => (w[k] - p[k]) / (S[i] - S[i - 1])), o = i < n - 1 ? [0, 1, 2].map(k => (line[i + 1][k] - w[k]) / (S[i + 1] - S[i])) : d, g = i > 1 ? [0, 1, 2].map(k => (p[k] - line[i - 2][k]) / (S[i - 1] - S[i - 2])) : d, e = t < 0.5 ? g : o, m = Math.abs(t - 0.5), c = [0, 1, 2].map(k => d[k] + (e[k] - d[k]) * m); return [[0, 1, 2].map(k => p[k] + (w[k] - p[k]) * t), c]; };
    const go = () => { const [p, d] = at(s), l = Math.hypot(...d); [x, y, z] = p; y += 0.06; f = d.map(k => k / l); a = Math.atan2(f[0], f[2]); }; go();
    P.tick = dt => { q += dt; if (state === 'top') { P.left = Math.max(0, 7 - q); P.standing = true; if (q > 7) { state = 'down'; q = 0; P.standing = false; } return; }
        if (state === 'down') { const was = a; v += (9.81 * -f[1] * 0.9 - 0.035 * v * v - 0.3) * dt; v = clamp(v, 1.6, 13); s += v * dt; P.part = clamp(s / len, 0, 1) * 0.94; go(); let w = a - was; w = Math.atan2(Math.sin(w), Math.cos(w)) / Math.max(dt, 1e-3) * v / 9.81; swing += (clamp(w, -0.9, 0.9) - swing) * Math.min(1, dt * 4); if (s >= len - 0.3) { state = 'water'; q = 0; P.splash = 1; P.hit = Math.max(P.hit, 2.2); } }
        else if (state === 'water') { v *= Math.exp(-dt * 1.5); x += f[0] * v * dt; z += f[2] * v * dt; swing *= Math.exp(-dt * 3); y += (clear.level - y) * Math.min(1, dt * 4); f[1] *= Math.exp(-dt * 5); a += 0.25 * dt; P.part = 0.94 + Math.min(0.06, q * 0.02); if (q > 3.2) { state = 'end'; q = 0; P.standing = true; P.part = 1; P.left = 1e9; } }
        else { P.standing = true; P.since = q; P.left = 1e9; y = clear.level + 0.02 * Math.sin(q * 1.9); a += 0.03 * dt; } P.speed = v; P.roll = swing; };
    P.skip = () => { if (state === 'end' || state === 'top') return; s = len - 0.3; go(); x += f[0] * 4; z += f[2] * 4; y = clear.level; v = 0; f[1] = 0; swing = 0; state = 'end'; q = 0; P.standing = true; P.since = 0; P.left = 1e9; P.part = 1; };
    P.leave = () => {}; P.frame = out => { const c = Math.cos(a), g = Math.sin(a), h = Math.hypot(f[0], f[2]) || 1, e = f[1] / Math.hypot(h, f[1]), k = Math.sqrt(1 - e * e), R = Math.cos(swing), W = Math.sin(swing), X = [c, 0, -g], Z = [g * k, e, c * k], Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]]; for (let j = 0; j < 3; j++) { const u = X[j] * R + Y[j] * W, w = Y[j] * R - X[j] * W; out[j] = u; out[4 + j] = w; out[8 + j] = Z[j]; } out[12] = x + Y[0] * (1 - R) * 0.3; out[13] = y + 0.5 * (1 - R); out[14] = z; out[3] = out[7] = out[11] = 0; out[15] = 1; return out; }; return P;
}
