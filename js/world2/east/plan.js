// T-051: what stands in Palm Harbour. lots.js (written by tools/world2/east_plan.mjs) says where; here is how each design is put
// together: its volumes, arcades, doors, drive, pool and garden, in the frame of the building (x along its front, front at z = 0,
// +z to the street, y from its floor). Picture (villas.js, midrise.js), ground, floors and colliders all read the same shape.
import { rows, setPads, groundY } from './land.js';
import { CURB, Hash, bounds } from './net.js';
import { PARKS } from './data.js';
import { cornersOf, apart, clearOf, noise, drift, clamp } from '../westcoast/plan.js';
export { cornersOf, apart, clearOf, noise, drift, clamp };

const hyp = Math.hypot; export const FH = 3.2, SHOP = 4.6, UP = 3.15, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// How much of a place is mid-rise belt, 0 at the villa shore to 1 in the south, drawn out over more than 120 m, its line blurred.
export const belt = (x, z) => ss((z + 26 * (drift(x, z, 3) - 0.5) + 0.07 * (x - 1500) - 1905) / 165);
export const bright = (x, z) => 0.16 + 0.5 * belt(x, z) + 0.34 * Math.exp(-(((x - 1650) / 260) ** 2) - ((z - 2060) / 90) ** 2);

// ---- the ten villas. V: volumes { x0, x1, z0, z1, y (storey it starts on), n, roof, f, b, s: front, back and sides of each storey },
// A: arcades { x0, x1, z0, z1, top }, G: timber galleries. w windows, a arched, f french windows with a balcony, g glass, G garage.
export const VILLAS = [
    { name: 'casa', w: [13.5, 16], d: [11.5, 13], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -2.8, n: 2, roof: 'hip', f: ['a', 'f'], b: ['g', 'f'], fx: [-a, a * 0.36] }, { x0: a * 0.36, x1: a, z0: -2.8, z1: 0, n: 1, roof: 'terrace', f: ['G'], hide: 'b' }], A: [{ x0: -a, x1: a * 0.36, z0: -2.8, z1: 0, top: 'terrace' }], door: [-a * 0.32, -2.8] }) },
    { name: 'ell', w: [15, 18], d: [13, 15], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -d * 0.46, n: 2, roof: 'gx', f: ['a', 'w'], b: ['f', 'f'], fx: [-a, a * 0.2] }, { x0: a * 0.2, x1: a, z0: -d * 0.46, z1: 0, n: 1, roof: 'terrace', f: ['G'], hide: 'b' }], A: [{ x0: -a, x1: a * 0.2, z0: -d * 0.46, z1: -d * 0.46 + 2.6, top: 'tiles' }], door: [-a * 0.4, -d * 0.46] }) },
    { name: 'torre', w: [14, 17], d: [12, 14], of: (a, d) => ({ V: [{ x0: -a, x1: a * 0.38, z0: -d, z1: -2.2, n: 2, roof: 'hip', f: ['a', 'a'], b: ['g', 'f'] }, { x0: a * 0.38, x1: a, z0: -5.4, z1: -0.6, n: 3, roof: 'hip', f: ['a', 'w', 'a'], hide: 'b' }, { x0: a * 0.38, x1: a, z0: -d, z1: -5.4, n: 1, roof: 'terrace', b: ['f'], hide: 'l' }], A: [{ x0: -a, x1: a * 0.38, z0: -2.2, z1: 0.2, top: 'tiles' }], door: [-a * 0.3, -2.2] }) },
    { name: 'patio', w: [17, 20], d: [14, 16], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -d * 0.5, n: 2, roof: 'hip', f: ['a', 'f'], b: ['g', 'w'], fx: [-a * 0.4, a * 0.4] }, { x0: -a, x1: -a * 0.42, z0: -d * 0.5, z1: 0, n: 1, roof: 'hip', f: ['a'], hide: 'b' }, { x0: a * 0.42, x1: a, z0: -d * 0.5, z1: 0, n: 1, roof: 'hip', f: ['G'], hide: 'b' }], A: [{ x0: -a * 0.42, x1: a * 0.42, z0: -d * 0.5, z1: -d * 0.5 + 2.4, top: 'terrace' }], door: [0, -d * 0.5] }) },
    { name: 'onda', white: 1, w: [15, 18], d: [12, 14], of: (a, d) => ({ V: [{ x0: -a, x1: a * 0.12, z0: -d, z1: -1.3, n: 2, roof: 'vault', f: ['g', 'g'], b: ['g', 'g'] }, { x0: a * 0.12, x1: a, z0: -d * 0.88, z1: -3.2, n: 2, roof: 'vault', low: 1, f: ['G', 'g'], b: ['g', 'f'], hide: 'l' }], A: [], S: [{ x0: -a, x1: a * 0.12, z0: -1.3, z1: 0.3, y: FH }], door: [-a * 0.2, -1.3] }) },
    { name: 'galeria', w: [14, 17], d: [11, 13], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -2.3, n: 2, roof: 'gx', deep: 2.3, f: ['a', 'f'], b: ['f', 'w'], flat: 1 }], A: [], G: [{ x0: -a, x1: a, z0: -2.3, z1: -0.1 }], door: [a * 0.2, -2.3] }) },
    { name: 'palazzo', w: [14, 17], d: [12, 14], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -2, n: 3, roof: 'hip', f: ['a', 'f', 'w'], b: ['g', 'f', 'f'], band: 1 }, { x0: -2.6, x1: 2.6, z0: -2, z1: 0, n: 1, roof: 'terrace', f: ['D'], hide: 'b' }], A: [], door: [0, 0] }) },
    { name: 'terrazas', w: [14.5, 18], d: [13, 15], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: 0, n: 1, roof: 'terrace', f: ['a'], b: ['g'], gar: 1 }, { x0: -a * 0.35, x1: a, z0: -d, z1: -d * 0.32, y: 1, n: 1, roof: 'terrace', f: ['f'], b: ['f'] }, { x0: a * 0.25, x1: a, z0: -d, z1: -d * 0.58, y: 2, n: 1, roof: 'hip', f: ['a'], b: ['w'] }], A: [], door: [-a * 0.25, 0] }) },
    { name: 'gemela', w: [15, 18], d: [12, 14], of: (a, d) => ({ V: [{ x0: -a, x1: -a * 0.22, z0: -d, z1: -0.6, n: 2, roof: 'gz', f: ['a', 'f'], b: ['f', 'w'] }, { x0: a * 0.22, x1: a, z0: -d, z1: -0.6, n: 2, roof: 'gz', f: ['G', 'f'], b: ['f', 'w'] }, { x0: -a * 0.22, x1: a * 0.22, z0: -d + 1, z1: -4, n: 2, roof: 'terrace', f: ['a', 'a'], b: ['g', 'g'], hide: 'rl' }], A: [{ x0: -a * 0.22, x1: a * 0.22, z0: -4, z1: -1.4, top: 'terrace' }], door: [0, -4] }) },
    { name: 'vela', white: 1, w: [15, 19], d: [12, 14], of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -2.4, n: 1, roof: 'terrace', f: ['g'], b: ['g'], gar: 1 }, { x0: -a * 0.55, x1: a, z0: -d + 1.4, z1: -0.5, y: 1, n: 1, roof: 'sail', f: ['g'], b: ['g'] }], A: [], door: [-a * 0.3, -2.4] }) }];
// The five kinds of blocks of flats: shops along the street, a court or terraces behind.
export const BLOCKS = [
    { name: 'court', w: [32, 40], d: [27, 31], of: (a, d, n) => ({ V: [{ x0: -a, x1: a, z0: -12.5, z1: 0, n, roof: 'flat' }, { x0: -a, x1: -a + 10.5, z0: -d, z1: -12.5, n: n - 1, roof: 'garden', hide: 'f' }, { x0: a - 10.5, x1: a, z0: -d, z1: -12.5, n: n - 2, roof: 'garden', hide: 'f' }], court: [-a + 10.5, a - 10.5, -d, -12.5] }) },
    { name: 'steps', w: [24, 32], d: [15, 17], of: (a, d, n) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: 0, n: n - 2, roof: 'garden' }, { x0: -a + 3, x1: a, z0: -d, z1: -2.6, y: n - 2, n: 1, roof: 'garden' }, { x0: -a + 7, x1: a - 2.5, z0: -d, z1: -5, y: n - 1, n: 1, roof: 'flat' }] }) },
    { name: 'twins', w: [30, 38], d: [15, 17], of: (a, d, n) => ({ V: [{ x0: -a, x1: -3, z0: -d, z1: 0, n, roof: 'flat' }, { x0: 3, x1: a, z0: -d, z1: 0, n: n - 1, roof: 'garden' }, { x0: -3, x1: 3, z0: -d + 2, z1: -2.2, n: 1, roof: 'garden', hide: 'rl' }] }) },
    { name: 'corner', w: [26, 34], d: [22, 27], of: (a, d, n) => ({ V: [{ x0: -a, x1: a - 9, z0: -12.5, z1: 0, n: n - 1, roof: 'tiles' }, { x0: a - 9, x1: a, z0: -12.5, z1: 0.6, n, roof: 'crown' }, { x0: a - 10.5, x1: a, z0: -d, z1: -12.5, n: n - 2, roof: 'garden', hide: 'f' }], court: [-a, a - 10.5, -d, -12.5] }) },
    { name: 'palms', w: [22, 30], d: [14, 16], of: (a, d, n) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: 0, n, roof: 'tiles' }] }) }];
export const top = v => ((v.y || 0) + v.n);
export const heightOf = (h, k) => h.f === 'mid' ? k ? SHOP + (k - 1) * UP : 0 : k * FH;      // of the k-th floor
const turned = (o, k) => k > 0 ? o : { ...o, x0: -o.x1, x1: -o.x0, ...(o.fx ? { fx: [-o.fx[1], -o.fx[0]] } : {}), ...(o.hide ? { hide: o.hide.replace(/[rl]/g, c => c === 'r' ? 'l' : 'r') } : {}) };
// A building on its terrace: floor, entrance, drive, pool. Heights count from its floor.
export function settle(h) {
    const K = (h.f === 'mid' ? BLOCKS : VILLAS)[h.kit], S = K.of(h.w / 2, h.d, h.n), k = h.flip, c = Math.cos(h.ry), s = Math.sin(h.ry), G = (u, v) => groundY(h.x + u * c + v * s, h.z - u * s + v * c) + CURB, a = h.w / 2;
    h.V = S.V.map(v => turned(v, k)); h.A = (S.A || []).map(v => turned(v, k)); h.G = (S.G || []).map(v => turned(v, k)); h.S = (S.S || []).map(v => turned(v, k)); h.court = S.court ? k > 0 ? S.court : [-S.court[1], -S.court[0], S.court[2], S.court[3]] : null;
    const E = [G(-a, 0), G(0, 0), G(a, 0), G(-a, -h.d), G(a, -h.d), G(-a, -h.d / 2), G(a, -h.d / 2)]; h.y = h.f === 'mid' ? Math.max(E[0], E[1], E[2], h.pad + CURB) + 0.03 : Math.max(...E) + 0.32; h.low = Math.min(...E) - h.y; h.top = h.y + Math.max(...h.V.map(v => heightOf(h, top(v)))) + (h.f === 'mid' ? 3 : 3.2); h.entry = { rows: [] }; const e = h.entry, g = (u, v) => G(u, v) - h.y;
    if (h.f === 'mid') { e.door = 0; for (const [u, v] of [[-a + 0.6, 0.3], [0, 0.3], [a - 0.6, 0.3]]) h.low = Math.min(h.low, g(u, v)); const y = Math.min(0, g(0, 1)); e.rows.push([0, a, -0.9, 0.05, 0, 0]); if (y < -0.03) e.rows.push([0, a, 0.05, 1.4, 0, g(0, 1.4)]); return h; }
    e.door = S.door[0] * k; e.z = S.door[1]; const ar = h.A[0] || h.G[0], z0 = ar && Math.abs(ar.z0 - e.z) < 0.1 ? ar.z1 : e.z + 1.3, run = Math.max(0.35, -g(e.door, z0 + 0.5) / 0.5); e.porch = ar ? [ar.x0, ar.x1, e.z, ar.z1] : [e.door - 1.7, e.door + 1.7, e.z, z0]; e.stair = { x: e.door, hw: 1.15, z0, z1: z0 + run, y1: g(e.door, z0 + run) };
    e.rows.push([(e.porch[0] + e.porch[1]) / 2, (e.porch[1] - e.porch[0]) / 2, e.porch[2] - 0.3, e.porch[3], 0, 0], [e.door, 1.15, z0, z0 + run, 0, e.stair.y1]); e.path = [e.door - 0.8, e.door + 0.8, z0 + run - 0.05];
    // The garage door, or a paved place beside the house.
    const vg = h.V.find(v => v.f && v.f[0] === 'G'), v0 = h.V[0]; if (vg) { const m = (vg.x0 + vg.x1) / 2, w = Math.min(2.9, vg.x1 - vg.x0 - 0.7); e.garage = { x: m, w, z: vg.z1 }; } else if (v0.gar) e.garage = { x: k * (a - 2.3), w: 2.9, z: v0.z1 };
    if (e.garage) e.drive = [e.garage.x - e.garage.w / 2 - 0.35, e.garage.x + e.garage.w / 2 + 0.35, e.garage.z]; else { const left = h.l > h.r, m = left ? -a - h.l / 2 : a + h.r / 2; e.drive = [m - 1.45, m + 1.45, -Math.min(6, h.d * 0.5)]; }
    if (Math.abs(e.door - (e.drive[0] + e.drive[1]) / 2) < 2.4) e.path = null;
    // Terrace behind the house, then the pool.
    e.deck = [-a * 0.72, a * 0.72, -h.d - 2.6, -h.d]; e.rows.push([0, a * 0.72, -h.d - 2.6, -h.d + 0.2, 0, 0], [0, a * 0.72, -h.d - 3.3, -h.d - 2.6, g(0, -h.d - 3.4), 0]);
    const room = h.back - 3.4, P = { hx: Math.min(4.6, a * 0.56), hz: Math.min(2.2, (room - 4.4) / 2) }; h.pool = null;
    if (P.hz > 1.35) { const u = (h.seed % 5 - 2) * 0.5, v = -h.d - 3.5 - P.hz - 1.75, X = P.hx + 1.75, Z = P.hz + 1.65; let lo = 9, hi = -9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const y = g(u + i * X, v + j * Z); lo = Math.min(lo, y); hi = Math.max(hi, y); } h.pool = { ...P, u, v, y: h.y + hi + 0.04, low: lo - hi - 0.04, x: h.x + u * c + v * s, z: h.z - u * s + v * c, ry: h.ry, i: h.id }; }
    return h;
}
export const plotOf = h => cornersOf(h, 0, h.yard, h.back, h.l, h.r);
// What of a building stops a body: [x0, x1, y0, y1, z0, z1].
export function masses(h) {
    const out = h.V.map(v => [v.x0, v.x1, v.y ? heightOf(h, v.y) : h.low - 0.6, heightOf(h, top(v)) + (v.roof === 'hip' || v.roof[0] === 'g' && v.roof !== 'garden' ? 0.5 : 0.9), v.z0, v.z1]);
    if (h.f === 'mid') return out; for (const q of h.S) out.push([q.x0, q.x1, q.y - 0.25, q.y + 0.9, q.z0, q.z1]); return out;
}
export const columns = h => h.A.flatMap(q => { const n = Math.max(2, Math.round((q.x1 - q.x0) / 2.7)); return Array.from({ length: n + 1 }, (_, i) => { const x = clamp(q.x0 + (q.x1 - q.x0) * i / n, q.x0 + 0.17, q.x1 - 0.17); return [x - 0.17, x + 0.17, 0, FH - 0.2, q.z1 - 0.34, q.z1]; }); }).concat(h.G.flatMap(q => [0, 1, 2, 3, 4].map(i => { const x = q.x0 + 0.12 + (q.x1 - q.x0 - 0.24) * i / 4; return [x - 0.1, x + 0.1, 0, FH * 2, q.z1 - 0.24, q.z1 - 0.04]; })));
// Walls and hedges round a plot: [x0, z0, x1, z1, kind, height]; the gates stay open.
export function walls(h) {
    if (h.f === 'mid') return []; const e = h.entry, X0 = -h.w / 2 - h.l + 0.16, X1 = h.w / 2 + h.r - 0.16, Z = h.yard - 0.22, B = -h.d - h.back + 0.16, front = h.wall & 1 ? 'hedge' : 'wall', side = h.wall & 2 ? 'hedge' : 'wall', fh = front === 'wall' ? 1.25 : 1.35, out = [], gaps = [[e.drive[0] - 0.15, e.drive[1] + 0.15]]; if (e.path) gaps.push([e.path[0] - 0.25, e.path[1] + 0.25]); gaps.sort((a, b) => a[0] - b[0]);
    let x = X0; for (const [a, b] of [...gaps, [X1, X1]]) { if (a - x > 0.5) out.push([x, Z, a, Z, front, fh]); x = Math.max(x, b); } out.push([X0, B, X0, Z, side, 1.75], [X1, B, X1, Z, side === 'wall' ? 'hedge' : 'wall', 1.7], [X0, B, X1, B, 'wall', 1.9]); return out;
}
// Pieces of a plot with another ground than grass, first come first served.
export function yards(h) {
    const e = h.entry, c = Math.cos(h.ry), s = Math.sin(h.ry), a = h.w / 2, R = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]), Y = h.yard;
    if (h.f === 'mid') { const out = [['paved', R(-a - h.l, a + h.r, -2, Y + 0.6)]]; if (h.court) { const [x0, x1, z0, z1] = h.court, m = (x0 + x1) / 2; out.push(['path', R(m - 1.3, m + 1.3, z0 - h.back, z1)], ['path', R(x0, x1, (z0 + z1) / 2 - 1.2, (z0 + z1) / 2 + 1.2)], ['lawn', R(x0, x1, z0, z1)]); } out.push(['tar', R(-a - h.l, a + h.r, -h.d - h.back, -h.d)], ['paved', R(-a - h.l, a + h.r, -h.d, -2)]); return out; }
    const out = [['drive', R(e.drive[0], e.drive[1], e.drive[2], Y + 0.6)]]; if (e.path) out.push(['path', R(e.path[0], e.path[1], e.path[2], Y + 0.6)]); out.push(['lawn', R(-a - h.l, a + h.r, -h.d - h.back, Y)]); return out;
}
export function loadPlan(full = true) {
    const houses = rows(), taken = new Hash(24), solid = [], claim = Q => { taken.add(solid.length, ...bounds(Q)); solid.push(Q); }; if (!full) return { houses, taken, solid }; setPads(houses);
    for (const h of houses) { settle(h); claim(plotOf(h)); } return { houses, taken, solid, parks: PARKS };
}
void hyp;
