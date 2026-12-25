// T-039: where everything stands. There are no districts with borders: the kind of a building is drawn from weights that fall
// with the distance from five centres, heights follow the same weights, and towards the land the rows thin out into houses
// with gardens and fields. The drawing itself is done once by tools/world2/tokyo_plan.mjs, whose result is houses.js; here
// are the fields it draws from and the reading of that result.
import { LOOP, BRIDGE, DISTRICTS } from './data.js';
import { Hash, bounds, CURB } from './net.js';
import { EDGE, SEA, plane } from './land.js';
import { KITS, FAMILIES } from './kits.js';
import { HOUSES, PLOTS, MARKS } from './houses.js';

const hyp = Math.hypot; export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const noise = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const REACH = { neon: 330, finance: 370, hutong: 270, electric: 250, harbour: 300 };
// Land side of the city's edge: there the city thins out.
const LAND = EDGE.slice(SEA[1]).concat([EDGE[0]]);
const toLine = (P, x, z) => { let b = Infinity; for (let i = 1; i < P.length; i++) { const p = P[i - 1], dx = P[i][0] - p[0], dz = P[i][1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, hyp(x - p[0] - dx * t, z - p[1] - dz * t)); } return b; };
export const toLand = (x, z) => toLine(LAND, x, z);
export function weights(x, z) {
    const w = {}; for (const k in REACH) { const [a, b] = DISTRICTS[k], d = hyp(x - a, z - b) / REACH[k]; w[k] = Math.exp(-d * d); }
    // The towers run along the water up to the observation tower.
    w.finance = Math.max(w.finance, Math.exp(-((hyp(x - 1560, z + 1560) / 270) ** 2)) * 0.95);
    w.edge = 0.10 + 1.7 * ss((190 - toLand(x, z)) / 150); w.mid = 0.30; return w;
}
export const bright = (x, z) => { const w = weights(x, z); return clamp(w.neon * 1.1 + w.electric + w.finance * 0.45 + w.harbour * 0.4 + 0.08 - w.edge * 0.15, 0, 1); };
// ---- corridors of the later stage: no building within them, nothing higher than LOW
export const CLEAR = { loop: 12.5, bridge: 14 }, LOW = 4.4;
const lineHash = new Hash(32), LINES = []; for (const [P, m] of [[LOOP, CLEAR.loop], [BRIDGE, CLEAR.bridge]]) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; lineHash.add(LINES.length, Math.min(a[0], b[0]) - 34, Math.min(a[1], b[1]) - 34, Math.max(a[0], b[0]) + 34, Math.max(a[1], b[1]) + 34); LINES.push([a, b, m]); }
// Metres outside the nearest corridor (negative: in it).
export const corridor = (x, z) => { let r = 99; for (const i of lineHash.at(x, z)) { const [a, b, m] = LINES[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); r = Math.min(r, hyp(x - a[0] - dx * t, z - a[1] - dz * t) - m); } return r; };

// ---- rectangles: (x, z) = middle of the front, ry turns local +z towards the street
export const cornersOf = (r, m = 0, f = m, b = m) => { const c = Math.cos(r.ry), s = Math.sin(r.ry), h = r.w / 2 + m, P = (u, v) => [r.x + u * c + v * s, r.z - u * s + v * c]; return [P(-h, f), P(h, f), P(h, -r.d - b), P(-h, -r.d - b)]; };
export const apart = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const d = p[0] * nx + p[1] * nz; if (d < a0) a0 = d; if (d > a1) a1 = d; } for (const p of B) { const d = p[0] * nx + p[1] * nz; if (d < b0) b0 = d; if (d > b1) b1 = d; } if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) return true; } return false; };
export const overlaps = (A, B) => !apart(A, B);

// ---- what tools/world2/tokyo_plan.mjs has written: rows of 16-bit numbers in base 64
export const ROW = 11;
const read = s => { const b = typeof atob === 'function' ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : null; return new Int16Array(b.buffer); };
export function loadPlan() {
    const houses = [], fields = [], lots = [], a = read(HOUSES), b = read(PLOTS), taken = new Hash(24), solid = [], marks = {};
    const claim = (r, m = 0) => { const Q = cornersOf(r, m); taken.add(solid.length, ...bounds(Q)); solid.push(Q); };
    for (let i = 0; i < a.length; i += ROW) { const [x, z, ry, w, d, h, k, cr, n, s, g] = a.subarray(i, i + ROW), K = KITS[k & 255], o = { id: houses.length, x: x / 12, z: z / 12, ry: ry / 5000, w: w / 50, d: d / 50, h: h / 50, kit: K.id, f: FAMILIES[k >> 8], col: cr & 255, roof: cr >> 8, n: n & 255, row: n >> 8 & 15, stage: !!(n & 4096), s, seed: (s * 97 + houses.length * 31) & 0x7fffffff, glow: g / 1000 }; o.y = plane(o.x, o.z) + CURB; houses.push(o); claim(o); }
    for (let i = 0; i < b.length; i += 6) { const [x, z, ry, w, d, k] = b.subarray(i, i + 6), o = { x: x / 12, z: z / 12, ry: ry / 5000, w: w / 50, d: d / 50, kind: k % 10 }; o.y = plane(o.x, o.z) + CURB; (k < 10 ? fields : lots).push(o); claim(o); }
    for (const k in MARKS) { const o = marks[k] = { ...MARKS[k] }; o.y = plane(o.x, o.z) + CURB; claim(o, 0.5); }
    return { houses, fields, lots, marks, taken, solid };
}
// What a point is free of: buildings, plots.
export function clearOf(plan, x, z, r) { const Q = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]; for (const i of plan.taken.in(x - r, z - r, x + r, z + r)) if (!apart(Q, plan.solid[i])) return false; return true; }
