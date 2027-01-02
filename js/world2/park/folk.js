// T-060 stage C: what visitors and staff have to know of the park, worked out once from its plan (jobs.js, in the worker): where one may walk and where not, benches
// and tables with their seats, who sells what from where, lines with a place for everyone in them, the way from a line into the ride and out again, and the posts
// of the staff. Plain numbers; people.js and visitors.js use them, park_check.mjs looks at them without a browser.
import { BOX, TAU, PLAZA, PLAZAS, PATHS, CASTLE, PARKING, near, halfOf, off, offWater, onAsphalt, lineOf, nearestOn, along } from './plan.js';
import { groundAt, floorAt } from './land.js';
import { quays, placeOf } from './stations.js';
import { WHEEL, SHIP, HALL } from './motion.js';
import { STATION_AT, SLIDES } from './machines.js';
import { QUEUE, LANE } from './things.js';
import { ROUTE, HALF } from './parade.js';
const { sin, cos, PI } = Math, hyp = Math.hypot, SOLID = 7;
export const CELL = 4, COLS = Math.ceil((BOX[2] - BOX[0]) / CELL), ROWS = Math.ceil((BOX[3] - BOX[1]) / CELL), GAP = 0.74;      // squares of the map of ways; metres from one to the next in a line
const turned = (x, z, a) => (u, v) => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)];

// ---- where nobody has any business but riders and staff: [x, z, half, half, turn] or a ring [x, z, r]
export function zones(items) {
    const out = [], ring = (p, r) => out.push([p.x, p.z, r, r, 0, r]), box = (x, z, hx, hz, a = 0) => out.push([x, z, hx, hz, a, 0]);
    ring(PLAZA.carousel, 15.5); ring(PLAZA.teacups, 13.5); ring(PLAZA.tower, 7.6); ring(PLAZA.swing, 15.9); box(PLAZA.ferris.x, PLAZA.ferris.z, 15, 5.6, WHEEL.turn); box(PLAZA.ship.x, PLAZA.ship.z, 6.2, 9.4, SHIP.turn); box(PLAZA.bumper.x, PLAZA.bumper.z, HALL.hx + 2.3, HALL.hz + 2.3);
    for (const q of quays()) { const a = -(q.off + q.half + 2 * q.h) - 0.2, b = q.off + q.half + 0.2, [x, z] = placeOf(q, 0, (a + b) / 2); box(x, z, q.hx + 0.3, (b - a) / 2, q.a); } for (const q of Object.values(STATION_AT)) box(q.x, q.z, 18.2, 2.6, q.a);
    for (const [type, x, , z, a] of items) { if (type === 'queue') box(x, z, QUEUE.hx + 0.35, QUEUE.hz + 0.35, a); else if (type === 'spin') ring({ x, z }, 6.1); else if (type === '@heart') ring({ x, z }, 9.7); }
    return out;
}
// Paving beside the paths that belongs to those who eat and buy: food courts, the ground before a stall. Only where it joins a path.
export function pads(items) {
    const out = [], box = (to, u, v, hx, hz, a) => { let on = false; for (let i = -4; i <= 4 && !on; i++) for (let j = -4; j <= 4 && !on; j++) { const [x, z] = to(u + i / 4 * hx, v + j / 4 * hz); on = off(x, z, 'path') < -1.2; } if (on) { const [x, z] = to(u, v); out.push([x, z, hx, hz, a, 0]); } };
    for (const [type, x, , z, a] of items) { const to = turned(x, z, a); if (type === 'court') box(to, 0, 1.5, 9.2, 10, a); else if (type === 'stall') box(to, 0, 4.2, 3.2, 2.9, a); } return out;
}
// Is a place in one of them? Filed by squares of 16 m.
export function zoneMap(list) {
    const map = new Map(), at = (i, j) => i * 4096 + j; for (const q of list) { const r = q[5] || hyp(q[2], q[3]); q.c = cos(q[4]); q.s = sin(q[4]); for (let i = Math.floor((q[0] - r) / 16); i <= Math.floor((q[0] + r) / 16); i++) for (let j = Math.floor((q[1] - r) / 16); j <= Math.floor((q[1] + r) / 16); j++) { const k = at(i, j); map.has(k) ? map.get(k).push(q) : map.set(k, [q]); } }
    return (x, z, m = 0) => { const l = map.get(at(Math.floor(x / 16), Math.floor(z / 16))); if (!l) return false; for (const q of l) { const u = x - q[0], v = z - q[1]; if (q[5] ? u * u + v * v < (q[5] + m) ** 2 : Math.abs(u * q.c - v * q.s) < q[2] + m && Math.abs(u * q.s + v * q.c) < q[3] + m) return true; } return false; };
}
// The crossings: the railway over the main street and wherever else it meets a path, the parkway before the gate. Kerb to kerb, with half the width.
export const PARKWAY = { a: [-98, 1363.4], b: [-98, 1379.3], half: 9 };
export function crossings() {
    const rail = lineOf('rail'), out = [{ ...PARKWAY, kind: 'road' }]; if (!rail) return out;
    for (const p of PATHS) { const L = lineOf(p.id) || p; for (let i = 1; i < p.pts.length; i++) { const [a, b] = [p.pts[i - 1], p.pts[i]], [s, d] = nearestOn(rail, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (d > 1.6 || out.some(c => c.kind === 'rail' && hyp(c.x - a[0], c.z - a[1]) < 20)) continue; const u = b[0] - a[0], v = b[1] - a[1], l = hyp(u, v), h = p.h ?? p.half ?? L.half ?? 7; void s; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; out.push({ kind: 'rail', x: m[0], z: m[1], a: [m[0] - u / l * 4.1, m[1] - v / l * 4.1], b: [m[0] + u / l * 4.1, m[1] + v / l * 4.1], half: Math.min(8, h - 1) }); } }
    return out;
}
// May a visitor walk here? On paths and squares, off the rails, away from kerbs; in the car park between the cars, and on its way to the gate.
export function walkable(x, z, zone, pad = null) {
    let path = 99, rail = 99, kart = 99, road = 99; for (const h of near(x, z)) { const d = h.d - halfOf(h.line, h.s), k = h.line.kind; if (k === 'path') path = Math.min(path, d); else if (k === 'rail') rail = Math.min(rail, d); else if (k === 'kart') kart = Math.min(kart, d); else if (k === 'road') road = Math.min(road, d); }
    if (path > -0.5) for (const p of PLAZAS) path = Math.min(path, hyp(x - p.x, z - p.z) - p.r);
    if (path > -0.5 && pad && path < 24 && pad(x, z) && offWater(x, z) > 0.8) path = -1;
    if (path > -0.5) { return x > -190 && x < -10 && z > PARKING[1] + 2 && z < 1363.2 && road > 1 && onAsphalt(x, z) < -0.4; }
    return rail > 0.7 && kart > 1.2 && onAsphalt(x, z) < -0.35 && !zone(x, z);
}
// What stands in the way: boxes of solids.js, filed by squares of 8 m.
export function createClear(S) {
    const map = new Map(); for (let k = 0; k < S.length; k += SOLID) { const r = hyp(S[k + 3], S[k + 5]) + 0.6; for (let i = Math.floor((S[k] - r) / 8); i <= Math.floor((S[k] + r) / 8); i++) for (let j = Math.floor((S[k + 2] - r) / 8); j <= Math.floor((S[k + 2] + r) / 8); j++) { const q = i * 4096 + j; map.has(q) ? map.get(q).push(k) : map.set(q, [k]); } }
    return (x, z, y, r = 0.34) => { const l = map.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); if (l) for (const k of l) { if (S[k + 1] > y + 1.7 || S[k + 1] + S[k + 4] < y + 0.3) continue; const u = x - S[k], v = z - S[k + 2], c = cos(S[k + 6]), s = sin(S[k + 6]), a = Math.max(0, Math.abs(u * c - v * s) - S[k + 3]), b = Math.max(0, Math.abs(u * s + v * c) - S[k + 5]); if (a * a + b * b < r * r) return false; } return true; };
}
// A way on foot from one place to another, round everything: squares of half a metre, then only its corners. null: there is none.
export function* trail(from, to, clear, { room = 16, rails = false } = {}) {
    const E = 0.5, x0 = Math.min(from[0], to[0]) - room, z0 = Math.min(from[1], to[1]) - room, n = Math.ceil((Math.abs(from[0] - to[0]) + 2 * room) / E), m = Math.ceil((Math.abs(from[1] - to[1]) + 2 * room) / E), at = (i, j) => j * n + i, X = k => x0 + (k % n + 0.5) * E, Z = k => z0 + (Math.floor(k / n) + 0.5) * E, cost = new Float32Array(n * m).fill(1e9), back = new Int32Array(n * m).fill(-1), high = new Float32Array(n * m).fill(NaN), kind = new Uint8Array(n * m);
    const look = (k, y) => { if (kind[k]) return kind[k] < 9; const x = X(k), z = Z(k), f = floorAt(x, z, y); high[k] = f ?? -99; let ok = f !== null && clear(x, z, f); if (ok) { const deck = f > groundAt(x, z) + 0.12; if (!deck && (offWater(x, z) < 0.5 || off(x, z, 'kart') < 0.6 || !rails && off(x, z, 'rail') < 0.4)) ok = false; } kind[k] = ok ? off(x, z, 'path') < -0.3 ? 1 : 2 : 9; return ok; };
    const start = at(Math.floor((from[0] - x0) / E), Math.floor((from[1] - z0) / E)), goal = at(Math.floor((to[0] - x0) / E), Math.floor((to[1] - z0) / E)), heap = [[0, start]], push = e => { let i = heap.push(e) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    cost[start] = 0; high[start] = from[2] ?? floorAt(from[0], from[1]); kind[start] = 1; let turns = 0, done = false; while (heap.length) { const [f, k] = pop(); if (k === goal) { done = true; break; } if (f > cost[k] + 1e3) continue; if (++turns % 1500 === 0) yield; const i = k % n, j = (k - i) / n; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= n || j + b >= m) continue; const q = at(i + a, j + b); if (!look(q, high[k] + 0.3) && q !== goal || Math.abs(high[q] - high[k]) > (a && b ? 0.5 : 0.36) || a && b && !(look(at(i + a, j), high[k] + 0.3) && look(at(i, j + b), high[k] + 0.3))) continue; const c = cost[k] + (a && b ? 1.414 : 1) * (kind[q] === 2 ? 1.5 : 1); if (c < cost[q] - 1e-4) { cost[q] = c; back[q] = k; push([c + hyp(X(q) - to[0], Z(q) - to[1]) / E, q]); } } }
    if (!done) return null; const P = []; for (let k = goal; k >= 0; k = back[k]) P.push([X(k), Z(k), high[k]]); P.reverse(); P[0] = [from[0], from[1], from[2] ?? P[0][2]]; P[P.length - 1] = [to[0], to[1], to[2] ?? P.at(-1)[2]];
    // Straight on as long as nothing is between and the ground is even.
    const even = (a, b) => { const l = hyp(b[0] - a[0], b[1] - a[1]), k = Math.ceil(l / 0.3); let y = a[2]; for (let i = 1; i <= k; i++) { const t = i / k, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, f = floorAt(x, z, y + 0.3); if (f === null || Math.abs(f - y) > 0.3 || !clear(x, z, f) || f < groundAt(x, z) + 0.12 && (offWater(x, z) < 0.5 || !rails && off(x, z, 'rail') < 0.4)) return false; y = f; } return true; };
    const out = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 60); while (j > i + 1 && !even(P[i], P[j])) j = i + ((j - i) >> 1); out.push(P[j]); i = j; yield; } return out;
}

// ---- lines: places from the front to the back, [x, y, z, heading], and the arch where one joins
const WAY = (() => { const W = LANE, e = QUEUE.hx - 0.8; return [[QUEUE.hx - 0.35, -W], [-e, -W], [-e, 0], [e, 0], [e, W], [-QUEUE.hx + 0.35, W]]; })();
export function slotsOf([, x, y, z, a]) {
    const to = turned(x, z, a), out = []; let carry = 0; for (let i = 1; i < WAY.length; i++) { const [u, v] = WAY[i - 1], [p, q] = WAY[i], l = hyp(p - u, q - v); for (let s = carry; s <= l; s += GAP) { const t = s / l, [X, Z] = to(u + (p - u) * t, v + (q - v) * t); out.push([X, y, Z, a + Math.atan2(u - p, v - q)]); carry = s + GAP - l; } } return out;
}
// By ride: how it takes its visitors (visitors.js). halt: trains and rides with a time-table; turn: stops for them; pass: one cabin after the other; flow: all the time.
export const SERVICE = { steel: 'halt', wood: 'halt', family: 'halt', mine: 'halt', flume: 'halt', drop: 'halt', ship: 'halt', swing: 'halt', carousel: 'turn', cups: 'turn', wheel: 'pass', kart: 'flow', bumper: 'flow', slides: 'flow', train: 'halt' };
// Where one steps into a ride: on the deck above the stairs, or on its floor; and whether the seats can be walked to from there.
function apronOf(id, to) {
    const q = quays().find(q => q.id === id), side = p => { const d = [to[0] - p.x, to[1] - p.z], l = hyp(...d); return [d[0] / l, d[1] / l]; }; if (q) { const u = q.stairs.reduce((a, b) => { const A = placeOf(q, a, -q.off), B = placeOf(q, b, -q.off); return hyp(A[0] - to[0], A[1] - to[1]) < hyp(B[0] - to[0], B[1] - to[1]) ? a : b; }); return [...placeOf(q, u, -q.off - 0.2), q.y]; }
    const disc = (p, r) => { const d = side(p); return [p.x + d[0] * r, p.z + d[1] * r]; }; if (id === 'carousel') return disc(PLAZA.carousel, 14.3); if (id === 'cups') return disc(PLAZA.teacups, 12); if (id === 'drop') return [PLAZA.tower.x + 5.4, PLAZA.tower.z]; if (id === 'swing') return [PLAZA.swing.x + 13.8, PLAZA.swing.z];
    const local = (p, a, list) => list.map(([u, v]) => turned(p.x, p.z, a)(u, v)).sort((a, b) => hyp(a[0] - to[0], a[1] - to[1]) - hyp(b[0] - to[0], b[1] - to[1]))[0]; if (id === 'ship') return local(PLAZA.ship, SHIP.turn, [[5.2, 2], [-5.2, 2], [5.2, -2], [-5.2, -2]]); if (id === 'wheel') return local(PLAZA.ferris, WHEEL.turn, [[0, 3.2], [0, -3.2]]); if (id === 'bumper') return local(PLAZA.bumper, 0, [[0, HALL.hz + 0.8], [0, -HALL.hz - 0.8], [9, HALL.hz + 0.8], [9, -HALL.hz - 0.8], [-9, HALL.hz + 0.8], [-9, -HALL.hz - 0.8]]);
    if (id === 'slides') return [SLIDES.x - 4.6, SLIDES.z]; if (id === 'kart') { const l = lineOf('kart'), [s] = nearestOn(l, to[0], to[1]), p = along(l, s), e = (to[0] - p.x) * p.tz - (to[1] - p.z) * p.tx > 0 ? 1 : -1; return [p.x + p.tz * e * (l.half + 1.1), p.z - p.tx * e * (l.half + 1.1)]; } return null;
}
// ---- who sells from where: [what, x, y, z, the way he looks, x and z before the counter]
const SIGNS = { ice: 'ice', shake: 'cup', lemon: 'cup', tiki: 'cup', popcorn: 'popcorn', candy: 'popcorn', waffle: 'ice', gifts: 'plush', toys: 'plush', hats: 'bag', photo: 'bag', store: 'bag', darts: 'plush', duck: 'plush', arcade: 'plush', pit: 'bag', hotdog: 'cup', pizza: 'cup', burger: 'cup', taco: 'cup', grill: 'cup', noodle: 'cup', orbit: 'cup', cottage: 'bag', balloon: 'balloon' };
const FOOD = [['hotdog', 'pizza', 'burger', 'lemon', 'waffle'], ['ice', 'candy', 'waffle', 'cottage'], ['burger', 'hotdog', 'taco'], ['shake', 'tiki', 'ice'], ['grill', 'taco', 'burger'], ['noodle', 'orbit', 'shake']], GOODS = [['gifts', 'popcorn', 'toys', 'hats', 'candy', 'photo'], ['toys', 'candy', 'gifts', 'hats'], ['pit', 'gifts', 'photo'], ['gifts', 'ice', 'photo'], ['store', 'darts', 'duck', 'photo'], ['arcade', 'photo', 'gifts']];

export function* folk(L, S) {
    const clear = createClear(S), list = zones(L.items), zone = zoneMap(list), paved = pads(L.items), pad = zoneMap(paved), ok = (x, z, r = 0.45) => walkable(x, z, zone, pad) && clear(x, z, groundAt(x, z), r), seats = [], tables = [], sellers = [], bins = [], lamps = [], lines = [], cafes = []; yield; let n = 0;
    const sell = (kind, sign, to, a, u, v, cu, cv) => { const [x, z] = to(u, v), [p, q] = to(cu, cv); if (!ok(p, q, 0.4)) return; sellers.push([kind, sign, x, groundAt(x, z), z, a + Math.atan2(cu - u, cv - v), p, q]); cafes.push(p, q); };
    for (const [type, x, y, z, a, g] of L.items) {
        if (++n % 200 === 0) yield; const to = turned(x, z, a), table = (u0, v0) => { const spots = []; for (let i = 0; i < 4; i++) { const t = i * PI / 2 + 0.4, [p, q] = to(u0 + cos(t) * 0.98, v0 + sin(t) * 0.98), y = groundAt(p, q) + 0.46; spots.push([p, y, q, a + Math.atan2(-cos(t), -sin(t))]); } const open = spots.filter(s => walkable(s[0], s[2], zone, pad)); if (open.length > 1) tables.push(open); };
        if (type === 'bench') { const [p, q] = to(0, 0.62); if (ok(p, q, 0.25)) seats.push(x, groundAt(x, z) + 0.47, z, a); } else if (type === 'umbrella') table(0, 0); else if (type === 'court') { for (let i = 0; i < 8; i++) table((i % 4 - 1.5) * 4.1, i < 4 ? 0.6 : 4.6); for (const e of [-1, 1]) sell('stall', SIGNS[FOOD[g.land][(g.s + (e > 0 ? 1 : 0)) % FOOD[g.land].length]], to, a, e * 4.3, -5.3, e * 4.3, -2.6); }
        else if (type === 'stall') { const s = g.sign || GOODS[g.land][g.s % GOODS[g.land].length], side = s === 'duck' || s === 'darts' ? -2.55 : 0; sell('stall', SIGNS[s] || 'bag', to, a, side, side ? 0.72 : 0.1, side, 2.8); } else if (type === 'cart' || type === 'balloons') { for (const e of [1, -1]) { const k = sellers.length; sell(type, type === 'balloons' ? 'balloon' : SIGNS[g.sign] || 'popcorn', to, a, 0, -e * 1.0, 0, e * 1.35); if (sellers.length > k) break; } } else if (type === 'shop') sell('shop', SIGNS[g.sign] || 'bag', to, a, 0, 4.6, 1.2, 5.9);
        else if (type === 'bin') bins.push(x, z); else if (type === 'lamp') lamps.push(x, y + 4.4, z); else if (type === 'garland' || type === 'arch') for (const e of [-1, 1]) lamps.push(...(([p, q]) => [p, y + 4, q])(to(e * 3, 0)));
    }
    // Ways: a map of squares for all who have somewhere to go.
    const mask = new Uint8Array(COLS * ROWS), cross = crossings(); for (let j = 0, k = 0; j < ROWS; j++) { for (let i = 0; i < COLS; i++, k++) { const x = BOX[0] + (i + 0.5) * CELL, z = BOX[1] + (j + 0.5) * CELL; let s = 0; for (const [u, v] of [[0, 0], [-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) if (ok(x + u, z + v, 0.3)) s++; if (s < 2) for (const c of cross) { const dx = c.b[0] - c.a[0], dz = c.b[1] - c.a[1], l = hyp(dx, dz), u = x - c.a[0], v = z - c.a[1], q = (u * dx + v * dz) / l; if (q > -2.5 && q < l + 2.5 && Math.abs(v * dx - u * dz) / l < c.half) s = 9; } mask[k] = s >= 2 ? 1 : 0; } if (j % 6 === 5) yield; }
    const open = (x, z, far = 14) => { for (let r = 0; r <= far; r += 0.5) for (let k = 0, m = r ? Math.ceil(r * 4) : 1; k < m; k++) { const a = k / m * TAU, X = x + sin(a) * r, Z = z + cos(a) * r; if (ok(X, Z, 0.5)) return [X, Z]; } return null; };
    // Lines, each with the way in and the way out.
    for (const [type, x, y, z, a, g] of L.items) {
        if (type !== 'queue' || !SERVICE[g.ride]) continue; yield; const q = [g.ride, x, y, z, a], to = turned(x, z, a), slots = slotsOf(q), front = open(...to(-QUEUE.hx - 1.5, LANE + 0.3)), leave = open(...to(3, QUEUE.hz + 2.6)), exit = to(QUEUE.hx + 0.5, -LANE), apron = apronOf(g.ride, exit); let go = apron && (yield* trail([...exit, y], apron, clear)), out = go && leave && (yield* trail([apron[0], apron[1], go.at(-1)[2]], leave, clear)); if (apron && !go) go = null;
        const tail = slots.at(-1), inn = front && (yield* trail([...front], [tail[0], tail[2], tail[1]], (X, Z, Y) => clear(X, Z, Y, 0.26), { room: 8 }));
        lines.push({ ride: g.ride, service: SERVICE[g.ride], x, y, z, a, slots, arch: front, inn: inn || (front ? [[...front, y], [tail[0], tail[2], y]] : null), leave, go: go || [[...exit, y]], out: out || null, guard: [...(([p, q]) => [p, y, q])(to(QUEUE.hx + 0.45, -LANE - 1.15)), a + PI / 2 * 0 + Math.atan2(-1, 1)] });
    }
    // The railway: along the edge of the platform.
    for (const [id, s] of Object.entries(STATION_AT)) { yield; const to = turned(s.x, s.z, s.a), v0 = (() => { const r = lineOf('rail'), [q] = nearestOn(r, s.x, s.z), p = along(r, q), c = cos(s.a), n = sin(s.a); return Math.sign((p.x - s.x) * n + (p.z - s.z) * c) || 1; })(), slots = Array.from({ length: 24 }, (_, i) => { const u = (i % 12 - 5.5) * 2.1 + (i > 11 ? 0.8 : 0), [p, q] = to(u, v0 * (i > 11 ? 0.15 : 1.15)); return [p, s.y, q, s.a + (v0 > 0 ? 0 : PI)]; }), ends = [-1, 1].map(e => to(e * 19.6, 0)), foot = ends.map(e => open(e[0], e[1], 20)).filter(Boolean); if (!foot.length) continue; const arch = foot[0], go = yield* trail([...arch], [...to(0, 0), s.y], clear, { room: 14, rails: true }); lines.push({ ride: 'train', station: id, service: 'halt', x: s.x, y: s.y, z: s.z, a: s.a, side: v0, slots, arch, leave: arch, go: go || [[...arch, groundAt(...arch)], [...to(0, 0), s.y]], out: go ? go.slice().reverse() : null, guard: [...(([p, q]) => [p, s.y, q])(to(8.7, v0 * -0.9)), s.a + (v0 > 0 ? 0 : PI)] }); }
    yield; const look = (x, z, p) => Math.atan2(p.x - x, p.z - z), spot = (x, z, a) => { const q = open(x, z, 8); return q && [q[0], groundAt(...q), q[1], a ?? look(q[0], q[1], CASTLE)]; }, spots = { gate: [], photo: [], mascot: [], show: [], sweep: [] };
    for (let i = 0; i < 5; i++) { const x = PLAZA.gate.x - (i - 2) * 3.3 - 0.9, z = 1405.0; if (clear(x, z, groundAt(x, z), 0.3)) spots.gate.push([x, groundAt(x, z), z, PI]); } for (const s of [-1, 1]) spots.gate.push(...[spot(PLAZA.gate.x + s * 17.5, 1400.5, PI)].filter(Boolean));
    for (const p of [[-100, 1444], [-118, 1556], [-95, 1556], [-112, 1578], [-140, 1634], [-88, 1634], [206, 1690], [256, 1700], [-240, 1604], [-310, 1728], [92, 1500], [-64, 1136 + 960], [330, 1950], [328, 1905]]) { const q = spot(p[0], p[1]); if (q) spots.photo.push(q); } for (const p of [[-88, 1428], [-140, 1596], [-236, 1560], [206, 1640], [-306, 1770], [-450, 1552], [316, 1985]]) { const q = spot(p[0], p[1], PI + 0.3); if (q && ok(q[0] + 2, q[2], 0.4)) spots.mascot.push(q); }
    for (const p of [[-88, 1578], [-112, 1448], [260, 1640], [48, 1546], [-76, 2094], [350, 1900]]) { const q = spot(p[0], p[1], PI); if (q) spots.show.push(q); } for (let i = 0; i < bins.length; i += 14) { const q = spot(bins[i] + 1.4, bins[i + 1] + 1.2, i); if (q) spots.sweep.push(q); }
    // Kerbs of the parade: both sides of its lane, every 1.3 m.
    const kerb = []; for (let i = 0; i < ROUTE.length; i += 1) { const [x, z] = ROUTE[i], [p, q] = ROUTE[(i + 2) % ROUTE.length], a = Math.atan2(p - x, q - z); for (const s of [-1, 1]) { const o = HALF[0] + 1.15, X = x + cos(a) * s * o, Z = z - sin(a) * s * o; if (i % 2 === (s > 0 ? 0 : 1) && ok(X, Z, 0.35)) kerb.push(X, Z, Math.atan2(x - X, z - Z), i); } }
    return { seats, tables, sellers, cafes, bins, lamps, lines, spots, kerb, mask, zones: list.map(q => q.slice()), pads: paved.map(q => q.slice()), cross };
}
