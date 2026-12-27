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

// ---- the ten villas. V: volumes { x0, x1, z0, z1, y (storey it starts on), n, up (metres more), roof, f, b, r, l: front, back and
// sides of each storey, P: tall glass entrance [middle, width, height], doors: garage doors, rx: the roof runs on under the next
// volume by so much [left, right] }, A: arcades { x0, x1, z0, z1, top }. Codes: w windows, a arched, f french windows with a balcony,
// g glass, T tall and slim, s small, G garage, D door. Estates: white walls, low roofs of dark sheet metal, wings that step down on
// both sides of an axis with water, clipped trees and wide steps; modern: slabs and curved roofs; the others tiled, with arcades.
export const VILLAS = [
    { name: 'maison', style: 'estate', w: [23, 28], d: [15.5, 18], yard: 12, fh: 3.5, hw: 2.1, pw: 1.7, of: (a, d) => { const c = 3.7, m = -d * 0.4, q = Math.max(4.7, a * 0.38), o = a * 0.78; return { V: [{ x0: -c, x1: c, z0: -d, z1: m, n: 2, up: 1.3, roof: 'metal', b: ['g', 'g'], P: [0, 5.4, 6.7] }, { x0: -o, x1: -c, z0: -d + 0.8, z1: m + 1.6, n: 2, roof: 'metal', rx: [0, 2.4], f: ['-', 's'], b: ['g', 'f'], r: '-' }, { x0: c, x1: o, z0: -d + 0.8, z1: m + 1.6, n: 2, roof: 'metal', rx: [2.4, 0], f: ['-', 's'], b: ['g', 'f'], l: '-' }, { x0: -a, x1: -q, z0: m + 1.6, z1: 0, n: 1, roof: 'metal', f: ['T'], hide: 'b' }, { x0: q, x1: a, z0: m + 1.6, z1: 0, n: 1, roof: 'metal', f: ['G'], doors: 2, hide: 'b' }, { x0: -a, x1: -o, z0: -d + 2.4, z1: m + 1.6, n: 1, roof: 'metal', rx: [0, 1.6], b: ['T'], hide: 'rf' }, { x0: o, x1: a, z0: -d + 2.4, z1: m + 1.6, n: 1, roof: 'metal', rx: [1.6, 0], b: ['T'], hide: 'lf' }], door: [0, m] }; } },
    { name: 'corte', style: 'estate', w: [21.5, 26], d: [14.5, 17], yard: 12, fh: 3.5, hw: 1.9, pw: 1.5, of: (a, d) => { const m = -d * 0.44, x = -a * 0.32; return { V: [{ x0: -a, x1: a * 0.32, z0: -d, z1: m, n: 2, roof: 'metal', f: ['T', 's'], b: ['g', 'f'] }, { x0: x - 2.9, x1: x + 2.9, z0: m, z1: m + 1.3, n: 2, up: 1, roof: 'metal', back: 4, P: [x, 4.4, 6.5], hide: 'b' }, { x0: a * 0.32, x1: a, z0: -d + 1.5, z1: 0, n: 1, up: 0.5, roof: 'metal', f: ['G'], doors: 3, b: ['g'], l: '-' }, { x0: -a, x1: x - 4.6, z0: m, z1: -1.4, n: 1, roof: 'metal', back: 2, f: ['T'], hide: 'b' }], door: [x, m + 1.3] }; } },
    { name: 'lago', style: 'estate', w: [22, 27], d: [14, 16.5], yard: 11, fh: 3.4, hw: 2.1, pw: 1.7, of: (a, d) => { const q = Math.max(4.7, a * 0.4), m = -5.2; return { V: [{ x0: -q, x1: q, z0: -d, z1: m, n: 2, up: 0.7, roof: 'metal', b: ['g', 'g'], P: [0, 5, 6.2] }, { x0: -a, x1: -q, z0: -d, z1: 0, n: 2, roof: 'metal', f: ['T', 'T'], b: ['g', 'f'], r: 'T' }, { x0: q, x1: a, z0: -d, z1: 0, n: 2, roof: 'metal', f: ['G', 'T'], doors: 2, b: ['g', 'f'], l: 'T' }], door: [0, m] }; } },
    { name: 'mirador', style: 'modern', w: [19, 24], d: [14, 16], yard: 10.5, fh: 3.4, hw: 1.7, pw: 1.4, of: (a, d) => { const q = -a * 0.12; return { V: [{ x0: -a, x1: a, z0: -d, z1: -2, n: 1, roof: 'terrace', f: ['g'], b: ['g'], fx: [-a, q - 4.6], gar: [a - 3.6, 2] }, { x0: q, x1: a, z0: -d, z1: 0, y: 1, n: 1, roof: 'slab', f: ['g'], b: ['g'], l: '-' }, { x0: q - 4.4, x1: q, z0: -d + 3, z1: -0.9, n: 2, up: 0.9, roof: 'slab', stone: 1, P: [q - 2.2, 3.1, 6.3] }], door: [q - 2.2, -0.9] }; } },
    { name: 'onda', style: 'modern', w: [19, 24], d: [14, 16], yard: 10.5, fh: 3.4, hw: 1.7, pw: 1.4, of: (a, d) => ({ V: [{ x0: -a, x1: a * 0.14, z0: -d, z1: -1.3, n: 2, roof: 'vault', f: ['g', 'g'], b: ['g', 'g'], P: [-a * 0.43, 3.6, 6.2] }, { x0: a * 0.14, x1: a, z0: -d * 0.88, z1: -3.2, n: 2, roof: 'vault', low: 1, f: ['G', 'g'], doors: 2, b: ['g', 'f'], hide: 'l' }], door: [-a * 0.43, -1.3] }) },
    { name: 'vela', style: 'modern', w: [19, 24], d: [13.5, 15.5], yard: 10.5, fh: 3.4, hw: 1.7, pw: 1.4, of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -2.4, n: 1, roof: 'terrace', f: ['g'], b: ['g'], gar: [a - 3.6, 2] }, { x0: -a * 0.5, x1: a, z0: -d + 1.4, z1: -0.5, y: 1, n: 1, roof: 'sail', f: ['g'], b: ['g'] }], door: [-a * 0.2, -2.4] }) },
    { name: 'patio', style: 'tiled', w: [21, 26], d: [14.5, 17], yard: 10, fh: 3.4, hw: 1.7, pw: 1.4, of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -d * 0.5, n: 2, roof: 'hip', f: ['a', 'f'], b: ['g', 'w'], fx: [-a * 0.42, a * 0.42] }, { x0: -a, x1: -a * 0.44, z0: -d * 0.5, z1: 0, n: 1, roof: 'hip', f: ['a'], hide: 'b' }, { x0: a * 0.44, x1: a, z0: -d * 0.5, z1: 0, n: 1, roof: 'hip', f: ['G'], doors: 2, hide: 'b' }], A: [{ x0: -a * 0.44, x1: a * 0.44, z0: -d * 0.5, z1: -d * 0.5 + 2.6, top: 'terrace' }], door: [0, -d * 0.5] }) },
    { name: 'torre', style: 'tiled', w: [19, 23], d: [13.5, 15.5], yard: 9.5, fh: 3.4, hw: 1.5, pw: 1.2, of: (a, d) => ({ V: [{ x0: -a, x1: a * 0.4, z0: -d, z1: -2.6, n: 2, roof: 'hip', f: ['a', 'f'], b: ['g', 'f'] }, { x0: a * 0.4, x1: a, z0: -6.6, z1: -0.6, n: 3, roof: 'hip', f: ['G', 'T', 'a'], hide: 'b' }, { x0: a * 0.4, x1: a, z0: -d, z1: -6.6, n: 1, roof: 'terrace', b: ['f'], hide: 'l' }], A: [{ x0: -a, x1: a * 0.4, z0: -2.6, z1: 0.2, top: 'terrace' }], door: [-a * 0.3, -2.6] }) },
    { name: 'palazzo', style: 'tiled', w: [18, 22], d: [14, 16], yard: 10, fh: 3.4, hw: 1.9, pw: 1.5, of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -2.2, n: 3, roof: 'hip', f: ['a', 'f', 'T'], b: ['g', 'f', 'f'], band: 1 }, { x0: -2.9, x1: 2.9, z0: -2.2, z1: 0, n: 2, roof: 'terrace', P: [0, 3.8, 5.9], hide: 'b' }], door: [0, 0] }) },
    { name: 'casa', style: 'tiled', w: [18, 22], d: [13, 15], yard: 9.5, fh: 3.4, hw: 1.5, pw: 1.2, of: (a, d) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: -3, n: 2, roof: 'hip', f: ['a', 'f'], b: ['g', 'f'], fx: [-a, a * 0.34] }, { x0: a * 0.34, x1: a, z0: -3, z1: 0, n: 1, roof: 'terrace', f: ['G'], doors: 2, hide: 'b' }], A: [{ x0: -a, x1: a * 0.34, z0: -3, z1: 0, top: 'terrace' }], door: [-a * 0.33, -3] }) }];
export const YARD = 9.5, styleOf = h => h.f === 'mid' ? 'tiled' : VILLAS[h.kit].style;
// The five kinds of blocks of flats: shops along the street, a court or terraces behind.
export const BLOCKS = [
    { name: 'court', w: [32, 40], d: [27, 31], of: (a, d, n) => ({ V: [{ x0: -a, x1: a, z0: -12.5, z1: 0, n, roof: 'flat' }, { x0: -a, x1: -a + 10.5, z0: -d, z1: -12.5, n: n - 1, roof: 'garden', hide: 'f' }, { x0: a - 10.5, x1: a, z0: -d, z1: -12.5, n: n - 2, roof: 'garden', hide: 'f' }], court: [-a + 10.5, a - 10.5, -d, -12.5] }) },
    { name: 'steps', w: [24, 32], d: [15, 17], of: (a, d, n) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: 0, n: n - 2, roof: 'garden' }, { x0: -a + 3, x1: a, z0: -d, z1: -2.6, y: n - 2, n: 1, roof: 'garden' }, { x0: -a + 7, x1: a - 2.5, z0: -d, z1: -5, y: n - 1, n: 1, roof: 'flat' }] }) },
    { name: 'twins', w: [30, 38], d: [15, 17], of: (a, d, n) => ({ V: [{ x0: -a, x1: -3, z0: -d, z1: 0, n, roof: 'flat' }, { x0: 3, x1: a, z0: -d, z1: 0, n: n - 1, roof: 'garden' }, { x0: -3, x1: 3, z0: -d + 2, z1: -2.2, n: 1, roof: 'garden', hide: 'rl' }] }) },
    { name: 'corner', w: [26, 34], d: [22, 27], of: (a, d, n) => ({ V: [{ x0: -a, x1: a - 9, z0: -12.5, z1: 0, n: n - 1, roof: 'tiles' }, { x0: a - 9, x1: a, z0: -12.5, z1: 0.6, n, roof: 'crown' }, { x0: a - 10.5, x1: a, z0: -d, z1: -12.5, n: n - 2, roof: 'garden', hide: 'f' }], court: [-a, a - 10.5, -d, -12.5] }) },
    { name: 'palms', w: [22, 30], d: [14, 16], of: (a, d, n) => ({ V: [{ x0: -a, x1: a, z0: -d, z1: 0, n, roof: 'tiles' }] }) }];
export const top = v => ((v.y || 0) + v.n);
export const heightOf = (h, k) => h.f === 'mid' ? k ? SHOP + (k - 1) * UP : 0 : k * (h.fh || FH);      // of the k-th floor
export const topOf = (h, v) => heightOf(h, top(v)) + (v.up || 0);
const swap = o => ({ ...o, x0: -o.x1, x1: -o.x0, r: o.l, l: o.r, ...(o.fx ? { fx: [-o.fx[1], -o.fx[0]] } : {}), ...(o.rx ? { rx: [o.rx[1], o.rx[0]] } : {}), ...(o.P ? { P: [-o.P[0], o.P[1], o.P[2]] } : {}), ...(o.gar ? { gar: [-o.gar[0], o.gar[1]] } : {}), ...(o.hide ? { hide: o.hide.replace(/[rl]/g, c => c === 'r' ? 'l' : 'r') } : {}) }), turned = (o, k) => k > 0 ? o : swap(o);
// A building on its terrace: floor, entrance, drive, pool. Heights count from its floor.
export function settle(h) {
    const K = (h.f === 'mid' ? BLOCKS : VILLAS)[h.kit], S = K.of(h.w / 2, h.d, h.n), k = h.flip, c = Math.cos(h.ry), s = Math.sin(h.ry), G = (u, v) => groundY(h.x + u * c + v * s, h.z - u * s + v * c) + CURB, a = h.w / 2; h.fh = K.fh || 0;
    h.V = S.V.map(v => turned(v, k)); h.A = (S.A || []).map(v => turned(v, k)); h.court = S.court ? k > 0 ? S.court : [-S.court[1], -S.court[0], S.court[2], S.court[3]] : null;
    const E = [G(-a, 0), G(0, 0), G(a, 0), G(-a, -h.d), G(a, -h.d), G(-a, -h.d / 2), G(a, -h.d / 2)]; h.y = h.f === 'mid' ? Math.max(E[0], E[1], E[2], h.pad + CURB) + 0.03 : Math.max(...E) + 0.4; h.low = Math.min(...E) - h.y; h.top = h.y + Math.max(...h.V.map(v => topOf(h, v))) + (h.f === 'mid' ? 3 : 3.2); h.entry = { rows: [] }; const e = h.entry, g = (u, v) => G(u, v) - h.y;
    if (h.f === 'mid') { e.door = 0; for (const [u, v] of [[-a + 0.6, 0.3], [0, 0.3], [a - 0.6, 0.3]]) h.low = Math.min(h.low, g(u, v)); const y = Math.min(0, g(0, 1)); e.rows.push([0, a, -0.9, 0.05, 0, 0]); if (y < -0.03) e.rows.push([0, a, 0.05, 1.4, 0, g(0, 1.4)]); return h; }
    const hw = K.hw, pw = K.pw; e.door = S.door[0] * k; e.z = S.door[1]; const ar = h.A[0], P = h.V.find(v => v.P), z0 = ar && Math.abs(ar.z0 - e.z) < 0.1 ? ar.z1 : e.z + 1.5, run = Math.max(0.35, -g(e.door, z0 + 0.6) / 0.42), half = P ? P.P[1] / 2 + 0.4 : hw + 0.4; e.porch = ar ? [ar.x0, ar.x1, e.z, ar.z1] : [e.door - half, e.door + half, e.z, z0]; e.stair = { x: e.door, hw, z0, z1: z0 + run, y1: g(e.door, z0 + run) };
    e.rows.push([(e.porch[0] + e.porch[1]) / 2, (e.porch[1] - e.porch[0]) / 2, e.porch[2] - 0.3, e.porch[3], 0, 0], [e.door, hw, z0, z0 + run, 0, e.stair.y1]); e.path = [e.door - pw, e.door + pw, z0 + run - 0.05];
    // The garage doors with a paved court before them, or a paved place beside the house.
    const Y = h.yard, vg = h.V.find(v => v.f && v.f[0] === 'G'), v0 = h.V[0]; e.garages = []; if (vg) { const n = vg.doors || 1, W = vg.x1 - vg.x0 - 0.7, w = Math.min(2.8, W / n - 0.35); for (let i = 0; i < n; i++) e.garages.push({ x: (vg.x0 + vg.x1) / 2 + (i - (n - 1) / 2) * (w + 0.4), w, z: vg.z1 }); } else if (v0.gar) for (const i of [-0.5, 0.5]) e.garages.push({ x: v0.gar[0] + i * 3.1, w: 2.7, z: v0.z1 });
    if (e.garages.length) { const x0 = Math.min(...e.garages.map(q => q.x - q.w / 2)) - 0.4, x1 = Math.max(...e.garages.map(q => q.x + q.w / 2)) + 0.4, z = e.garages[0].z, m = (x0 + x1) / 2, w = Math.min((x1 - x0) / 2, 2.1); e.drive = [m - w, m + w, z]; if (x1 - x0 > 4.4) e.court = [x0, x1, z, Math.min(z + 6.6, Y - 2.4)]; } else { const left = h.l > h.r, m = left ? -a - h.l / 2 : a + h.r / 2; e.drive = [m - 1.45, m + 1.45, -Math.min(6, h.d * 0.5)]; }
    const D = e.court || e.drive; if (e.path[1] > e.drive[0] - 0.9 && e.path[0] < e.drive[1] + 0.9) e.path = null;
    // Two long basins beside the path, with clipped trees in them.
    h.basins = []; if (e.path) for (const s of [-1, 1]) { const x0 = e.door + s * (pw + 0.5), x1 = x0 + s * 1.9, z1 = Y - 2.7, z0 = Math.max(e.stair.z1 + 0.5, z1 - 10), q = [Math.min(x0, x1), Math.max(x0, x1), z0, z1]; if (z1 - z0 < 2.6 || q[1] > D[0] - 0.4 && q[0] < D[1] + 0.4 || h.V.some(v => !v.y && q[0] < v.x1 + 0.3 && q[1] > v.x0 - 0.3 && z0 < v.z1 + 0.3) || q[0] < -a - h.l + 1.4 || q[1] > a + h.r - 1.4) continue; const t = [0, 0.33, 0.66, 1].flatMap(i => [g(q[0], z0 + (z1 - z0) * i), g(q[1], z0 + (z1 - z0) * i)]); if (Math.max(...t) - Math.min(...t) < 1.3) h.basins.push({ q, y: Math.max(...t) + 0.3, low: Math.min(...t) - 0.3 }); }
    // Terrace behind the house, then the pool.
    e.deck = [-a * 0.72, a * 0.72, -h.d - 2.6, -h.d]; e.rows.push([0, a * 0.72, -h.d - 2.6, -h.d + 0.2, 0, 0], [0, a * 0.72, -h.d - 3.3, -h.d - 2.6, g(0, -h.d - 3.4), 0]);
    const room = h.back - 3.4, Q = { hx: Math.min(6.2, a * 0.5), hz: Math.min(2.4, (room - 4.4) / 2) }; h.pool = null;
    if (Q.hz > 1.35) { const u = (h.seed % 5 - 2) * 0.5, v = -h.d - 3.5 - Q.hz - 1.75, X = Q.hx + 1.75, Z = Q.hz + 1.65; let lo = 9, hi = -9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const y = g(u + i * X, v + j * Z); lo = Math.min(lo, y); hi = Math.max(hi, y); } h.pool = { ...Q, u, v, y: h.y + hi + 0.04, low: lo - hi - 0.04, x: h.x + u * c + v * s, z: h.z - u * s + v * c, ry: h.ry, i: h.id }; }
    return h;
}
export const plotOf = h => cornersOf(h, 0, h.yard, h.back, h.l, h.r);
// What of a building stops a body: [x0, x1, y0, y1, z0, z1].
export function masses(h) {
    const out = h.V.map(v => [v.x0, v.x1, v.y ? heightOf(h, v.y) : h.low - 0.6, topOf(h, v) + (v.roof === 'hip' || v.roof === 'metal' ? 0.5 : 0.9), v.z0, v.z1]);
    if (h.f !== 'mid') for (const b of h.basins) out.push([b.q[0], b.q[1], b.low, b.y, b.q[2], b.q[3]]); return out;
}
export const columns = h => h.A.flatMap(q => { const n = Math.max(2, Math.round((q.x1 - q.x0) / 2.7)); return Array.from({ length: n + 1 }, (_, i) => { const x = clamp(q.x0 + (q.x1 - q.x0) * i / n, q.x0 + 0.17, q.x1 - 0.17); return [x - 0.17, x + 0.17, 0, h.fh - 0.2, q.z1 - 0.34, q.z1]; }); });
// Walls and hedges round a plot: [x0, z0, x1, z1, kind, height]; the gates stay open. Before the white villas a low wall with a
// tall clipped hedge behind it.
export function walls(h) {
    if (h.f === 'mid') return []; const e = h.entry, white = styleOf(h) !== 'tiled', X0 = -h.w / 2 - h.l + 0.16, X1 = h.w / 2 + h.r - 0.16, Z = h.yard - 0.22, B = -h.d - h.back + 0.16, front = !white && h.wall & 1 ? 'hedge' : 'wall', side = white || h.wall & 2 ? 'hedge' : 'wall', fh = white ? 0.72 : front === 'wall' ? 1.25 : 1.4, out = [], gaps = [[e.drive[0] - 0.15, e.drive[1] + 0.15]]; if (e.path) gaps.push([e.path[0] - 0.25, e.path[1] + 0.25]); gaps.sort((a, b) => a[0] - b[0]);
    let x = X0; for (const [a, b] of [...gaps, [X1, X1]]) { if (a - x > 0.5) out.push([x, Z, a, Z, front, fh]); if (white && a - x > 2.4) out.push([x + 0.5, Z - 0.85, a - 0.7, Z - 0.85, 'hedge', 1.55]); x = Math.max(x, b); } out.push([X0, B, X0, Z, side, white ? 2.3 : 1.75], [X1, B, X1, Z, side === 'wall' || white ? 'hedge' : 'wall', white ? 2.3 : 1.7], [X0, B, X1, B, 'wall', 2]); return out;
}
// Pieces of a plot with another ground than grass, first come first served.
export function yards(h) {
    const e = h.entry, c = Math.cos(h.ry), s = Math.sin(h.ry), a = h.w / 2, R = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]), Y = h.yard;
    if (h.f === 'mid') { const out = [['paved', R(-a - h.l, a + h.r, -2, Y + 0.6)]]; if (h.court) { const [x0, x1, z0, z1] = h.court, m = (x0 + x1) / 2; out.push(['path', R(m - 1.3, m + 1.3, z0 - h.back, z1)], ['path', R(x0, x1, (z0 + z1) / 2 - 1.2, (z0 + z1) / 2 + 1.2)], ['lawn', R(x0, x1, z0, z1)]); } out.push(['tar', R(-a - h.l, a + h.r, -h.d - h.back, -h.d)], ['paved', R(-a - h.l, a + h.r, -h.d, -2)]); return out; }
    const white = styleOf(h) !== 'tiled', out = [[white ? 'cobble' : 'drive', R(e.drive[0], e.drive[1], e.drive[2], Y + 0.6)]]; if (e.court) out.push([white ? 'cobble' : 'drive', R(...e.court)]); if (e.path) out.push([white ? 'pale' : 'path', R(e.path[0], e.path[1], e.path[2], Y + 0.6)]); out.push(['lawn', R(-a - h.l, a + h.r, -h.d - h.back, Y)]); return out;
}
export function loadPlan(full = true) {
    const houses = rows(), taken = new Hash(24), solid = [], claim = Q => { taken.add(solid.length, ...bounds(Q)); solid.push(Q); }; if (!full) return { houses, taken, solid }; setPads(houses);
    for (const h of houses) { settle(h); claim(plotOf(h)); } return { houses, taken, solid, parks: PARKS };
}
void hyp;
