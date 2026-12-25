// T-040: where everything stands. There are no districts with borders: the family of a building is drawn from weights that fall
// with the distance from six centres. The drawing itself is done once by tools/world2/westcoast_plan.mjs, whose result is
// houses.js; here are the fields it draws from, the reading of that result, and how a building sits on its slope: height of its
// floor, stairs, porch, drive and garden, shared by picture (homes.js), ground (ground.js), floors and colliders (solids.js).
import { CENTRES, BRIDGE } from './data.js';
import { Hash, bounds, CURB } from './net.js';
import { groundY } from './land.js';
import { KITS, FAMILIES } from './kits.js';
import { HOUSES, PLOTS, MARKS } from './houses.js';

const hyp = Math.hypot; export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const noise = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
// Smooth noise over about 90 m: no field of the plan ends at a line.
export const drift = (x, z, k = 0) => { const u = x / 90, v = z / 90, i = Math.floor(u), j = Math.floor(v), a = ss(u - i), b = ss(v - j), n = (p, q) => noise(p, q, k + 50); return (n(i, j) * (1 - a) + n(i + 1, j) * a) * (1 - b) + (n(i, j + 1) * (1 - a) + n(i + 1, j + 1) * a) * b; };
const REACH = { downtown: 270, victorianHills: 330, wharf: 210, boulevards: 420, signHill: 330, beach: 250 };
export function weights(x, z) { const w = {}; for (const k in REACH) { const [a, b] = CENTRES[k], d = hyp(x - a, z - b) / REACH[k]; w[k] = Math.exp(-d * d); } w.beach = Math.max(w.beach, 0.9 * Math.exp(-(((x - 1950) / 130) ** 2)) * ss((z - 800) / 120) * ss((1620 - z) / 120)); w.wharf = Math.max(w.wharf, 0.85 * Math.exp(-(((z - 520) / 90) ** 2)) * ss((x - 1600) / 160)); return w; }
export const bright = (x, z) => { const w = weights(x, z); return clamp(w.downtown * 0.8 + w.boulevards * 0.55 + w.wharf * 0.35 + w.beach * 0.35 + 0.12, 0, 1); };
// Metres outside the corridor of the later bridge (negative: in it).
export const corridor = (x, z) => { let r = 99; for (let i = 1; i < BRIDGE.length; i++) { const a = BRIDGE[i - 1], b = BRIDGE[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); r = Math.min(r, hyp(x - a[0] - dx * t, z - a[1] - dz * t) - 14); } return r; };

// ---- rectangles: (x, z) = middle of the front, ry turns local +z towards the street
export const cornersOf = (r, m = 0, f = m, b = m, l = 0, q = 0) => { const c = Math.cos(r.ry), s = Math.sin(r.ry), h = r.w / 2 + m, P = (u, v) => [r.x + u * c + v * s, r.z - u * s + v * c]; return [P(-h - l, f), P(h + q, f), P(h + q, -r.d - b), P(-h - l, -r.d - b)]; };
export const plotOf = h => cornersOf(h, 0, h.yard, 0.4, h.l, h.r);
export const apart = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const d = p[0] * nx + p[1] * nz; if (d < a0) a0 = d; if (d > a1) a1 = d; } for (const p of B) { const d = p[0] * nx + p[1] * nz; if (d < b0) b0 = d; if (d > b1) b1 = d; } if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) return true; } return false; };

// ---- a building on its slope. Heights of the result count from its floor.
const RISE = { vict: 1.25, bung: 0.52, span: 0.4, apts: 0.24, cott: 0.62, shop: 0.02, ware: 0.05, mid: 0.02, tower: 0.02 }, FLOORH = { vict: 3.15, bung: 2.85, span: 3.1, apts: 2.95, cott: 2.75, shop: 3.4, ware: 4.4, mid: 3.5 };
export const floorHeight = f => FLOORH[f];
// The part of the front that lies back: arcade of a villa, porch of an L, carport: { x0, x1, d }.
export function recess(h) {
    const p = KITS[h.kit].p, hw = h.w / 2, s = h.side; if (h.f === 'span' && p.wing) return p.wing === 2 ? { x0: -h.w * 0.27, x1: h.w * 0.27, d: 2 } : { x0: s > 0 ? -hw : -h.w * 0.12, x1: s > 0 ? h.w * 0.12 : hw, d: 2 };
    if (h.f === 'bung' && p.roof === 'ell') return { x0: s > 0 ? -h.w * 0.08 : -hw, x1: s > 0 ? hw : h.w * 0.08, d: 2.3 }; if (h.f === 'apts' && p.form === 'dingbat') return { x0: -hw, x1: hw, d: 5.2 }; return null;
}
// What of a building stops a body, in its frame: [x0, x1, y0, y1, z0, z1].
export function masses(h) {
    const hw = h.w / 2, R = recess(h), lo = h.low - 0.6, top = h.f === 'tower' || h.f === 'mid' || h.f === 'shop' || h.f === 'ware' ? h.h : Math.min(h.h, h.n * (FLOORH[h.f] || 3) + 0.6); if (!R) return [[-hw, hw, lo, top, -h.d, 0]];
    const out = [[-hw, hw, lo, top, -h.d, -R.d]]; if (h.f === 'apts') out.push([-hw, hw, FLOORH.apts, top, -R.d, 0]); else { if (R.x0 > -hw + 1) out.push([-hw, R.x0, lo, top, -R.d, 0]); if (R.x1 < hw - 1) out.push([R.x1, hw, lo, top, -R.d, 0]); if (h.f === 'span' && h.n > 1) out.push([R.x0, R.x1, FLOORH.span - 0.2, FLOORH.span + 0.9, -R.d, 0]); } return out;
}
export function settle(h) {
    const K = KITS[h.kit], p = K.p, c = Math.cos(h.ry), s = Math.sin(h.ry), G = (u, v) => groundY(h.x + u * c + v * s, h.z - u * s + v * c) + CURB, hw = h.w / 2, F = [G(-hw, 0.1), G(0, 0.1), G(hw, 0.1)], B = [G(-hw, -h.d), G(hw, -h.d), G(-hw, -h.d / 2), G(hw, -h.d / 2)];
    const home = h.f !== 'shop' && h.f !== 'ware' && h.f !== 'mid' && h.f !== 'tower', garage = h.f === 'vict' && p.garage, flip = h.seed & 1 ? 1 : -1; h.up = F[2] > F[0] + 0.05 ? 1 : F[0] > F[2] + 0.05 ? -1 : flip;
    // The stairs go up on the higher side, the garage lies on the lower one.
    const side = home ? (Math.abs(F[2] - F[0]) > 0.3 ? h.up : flip) : h.up, top = Math.max(...F, ...B), rise = garage ? 2.5 : p.stilts ? 1.7 : RISE[h.f];
    let y; if (home) { const gx = garage ? -side * h.w * 0.23 : 0, g = garage ? G(gx, 0.1) : Math.max(...F) - (h.f === 'vict' ? 0.3 : 0); y = clamp(top + 0.12, g + rise, g + rise + 0.9); } else y = Math.max(...F) + rise;
    h.y = y; h.low = Math.min(...F, ...B) - y; h.top = y + h.h; h.side = side; const g = (u, v) => G(u, v) - y, e = h.entry = { rows: [], garage: garage ? { x: -side * h.w * 0.23, w: 2.5 } : null, drive: null, path: null, porch: null };
    const run = (x, w, z0, k) => { let z = z0 + 0.6; for (let i = 0; i < 4; i++) z = Math.min(z0 + Math.max(0.3, (0 - g(x, z)) / k), Math.max(z0 + 0.3, h.yard + 0.05)); const y1 = g(x, z); return { x, hw: w, z0, z1: z, y1 }; };
    if (h.f === 'vict') { e.door = side * (h.w * 0.5 - (p.porch === 'full' ? 1.5 : 1.15)); if (p.bays === 2) e.door = 0; const land = p.porch === 'full' ? 1.7 : 1.15; e.porch = p.porch === 'full' ? [-hw, hw, land] : [e.door - 1, e.door + 1, land]; e.stair = run(e.door, 0.85, land, 0.66); }
    else if (h.f === 'bung') { const d = p.porch === 'none' ? 0.9 : p.porch === 'entry' ? 1.5 : p.porch === 'ell' ? 0 : 2.2; e.door = p.porch === 'ell' ? side * h.w * 0.16 : p.porch === 'half' || p.porch === 'gable' ? side * h.w * 0.2 : side * h.w * 0.08; const half = p.porch === 'half' || p.porch === 'gable' ? h.w * 0.3 : 0; e.porch = p.porch === 'full' || p.porch === 'shed' ? [-hw, hw, d] : half ? [Math.max(-hw, side * h.w * 0.2 - half), Math.min(hw, side * h.w * 0.2 + half), d] : p.porch === 'ell' ? [side > 0 ? -h.w * 0.08 : -hw, side > 0 ? hw : h.w * 0.08, 0] : [e.door - 1.3, e.door + 1.3, d]; e.stair = run(e.door, 0.8, e.porch[2], 0.6); }
    else if (h.f === 'span') { const R = recess(h); e.door = R ? (R.x0 + R.x1) / 2 : 0; e.porch = [e.door - 1.5, e.door + 1.5, 1.3]; e.stair = run(e.door, 1.1, 1.3, 0.5); }
    else if (h.f === 'apts') { e.door = p.form === 'motel' ? side * (hw - 2) : p.form === 'dingbat' ? side * (hw - 1.6) : 0; e.porch = [e.door - 1.3, e.door + 1.3, 1.1]; e.stair = run(e.door, 1.1, 1.1, 0.5); }
    else if (h.f === 'cott') { const d = p.deck ? 2.4 : 1.0; e.door = p.boat ? side * h.w * 0.32 : side * h.w * 0.12; e.porch = p.deck ? [-hw, hw, d] : [e.door - 0.8, e.door + 0.8, d]; e.stair = run(e.door, 0.75, d, 0.62); }
    else { e.door = h.f === 'tower' ? 0 : side * Math.max(0, hw - 1.4); if (h.f === 'tower' || h.f === 'mid') { const x = h.f === 'mid' ? 0 : 0; e.door = x; e.porch = [x - 1.6, x + 1.6, h.f === 'tower' ? 1.2 : 0.25]; e.stair = run(x, h.f === 'tower' ? 4 : 1.5, e.porch[2], 0.5); } }
    // Drive and path in the plot: strips [x0, x1] from the wall (or the foot of the stairs) to the pavement.
    if (e.garage) e.drive = [e.garage.x - 1.35, e.garage.x + 1.35, 0]; else if (h.l > 2.4) e.drive = [-hw - h.l + 0.25, -hw - 0.25, -Math.min(5.4, h.d * 0.6)]; else if (h.r > 2.4) e.drive = [hw + 0.25, hw + h.r - 0.25, -Math.min(5.4, h.d * 0.6)];
    if (e.stair) { e.path = [e.door - 0.62, e.door + 0.62, e.stair.z1 - 0.1]; e.rows.push([(e.porch[0] + e.porch[1]) / 2, (e.porch[1] - e.porch[0]) / 2, -0.35, e.porch[2], 0, 0], [e.stair.x, e.stair.hw, e.stair.z0, e.stair.z1, 0, e.stair.y1]); }
    if (h.f === 'span' && recess(h)) { const R = recess(h); e.rows.push([(R.x0 + R.x1) / 2, (R.x1 - R.x0) / 2, -R.d - 0.35, 0.02, 0, 0]); }
    if (p.porch === 'ell') e.rows[0] = [(e.porch[0] + e.porch[1]) / 2, (e.porch[1] - e.porch[0]) / 2, -2.3, 0.02, 0, 0];
    return h;
}
// Pieces of the plot with another ground than the common one, first come first served: [kind, corners].
export function yards(h) {
    const e = h.entry, c = Math.cos(h.ry), s = Math.sin(h.ry), hw = h.w / 2, R = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]), out = [], Y = h.yard;
    if (e.drive && Y - e.drive[2] > 0.4) out.push(['drive', R(e.drive[0], e.drive[1], e.drive[2], Y + 0.6)]); if (e.path && Y - e.path[2] > 0.25) out.push(['path', R(e.path[0], e.path[1], e.path[2], Y + 0.6)]);
    if (h.f === 'shop' || h.f === 'mid' || h.f === 'ware' || h.f === 'tower') out.push(['paved', R(-hw - h.l - 0.5, hw + h.r + 0.5, -h.d - (h.f === 'tower' ? 3 : 1.4), Y + 0.6)]);
    else if (h.f === 'apts') out.push([KITS[h.kit].p.form === 'garden' ? 'lawn' : 'paved', R(-hw - h.l, hw + h.r, -1, Y + 0.6)]); else if (h.f === 'vict') out.push(['bed', R(-hw - h.l, hw + h.r, -0.5, Y + 0.6)]); else if (h.f === 'cott') out.push(['sand', R(-hw - h.l, hw + h.r, -1, Y + 0.6)]); else out.push(['lawn', R(-hw - h.l, hw + h.r, -1, Y + 0.6)]);
    return out;
}

// The slope below the hill letters stays open, or the houses would stand in front of them.
export const openSlope = (x, z, m = MARKS.letters) => { if (!m) return false; const s = Math.sin(m.ry), c = Math.cos(m.ry), dx = x - m.x, dz = z - m.z, u = dx * s + dz * c; return u > -5 && u < 66 && Math.abs(dx * c - dz * s) < 43; };
// ---- what tools/world2/westcoast_plan.mjs has written: rows of 16-bit numbers in base 64
export const ROW = 12; const read = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export function loadPlan(full = true) {
    const houses = [], lots = [], a = read(HOUSES), b = read(PLOTS), taken = new Hash(24), solid = [], marks = {}, claim = Q => { taken.add(solid.length, ...bounds(Q)); solid.push(Q); };
    for (let i = 0; i < a.length; i += ROW) { const [x, z, ry, w, d, h, k, cr, n, s, yd, lr] = a.subarray(i, i + ROW), o = { id: houses.length, x: x / 12, z: z / 12, ry: ry / 5000, w: w / 50, d: d / 50, h: h / 50, kit: k & 255, f: FAMILIES[k >> 8], col: cr & 255, roof: cr >> 8, n: n & 255, s: n >> 8, seed: (s * 97 + houses.length * 31) & 0x7fffffff, yard: yd / 50, l: (lr & 255) / 20, r: (lr >> 8) / 20 }; houses.push(o); if (full) { settle(o); claim(plotOf(o)); } }
    for (let i = 0; i < b.length; i += 6) { const [x, z, ry, w, d, k] = b.subarray(i, i + 6), o = { x: x / 12, z: z / 12, ry: ry / 5000, w: w / 50, d: d / 50, kind: k }; lots.push(o); if (full) claim(cornersOf(o)); }
    for (const k in MARKS) { const o = marks[k] = { ...MARKS[k] }; if (full) { o.y = groundY(o.x - Math.sin(o.ry) * o.d / 2, o.z - Math.cos(o.ry) * o.d / 2) + CURB; claim(cornersOf(o, 0.5)); } }
    return { houses, lots, marks, taken, solid };
}
export function clearOf(plan, x, z, r) { const Q = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]; for (const i of plan.taken.in(x - r, z - r, x + r, z + r)) if (!apart(Q, plan.solid[i])) return false; return true; }
