// T-039: the streets of the city as numbers: polylines with a width, the junctions between them, the pieces of ground that
// are carriageway or pavement, and quick answers to "what is at (x, z)?". Used by the page (floors) and by the worker (plan,
// geometry); no three.js.
import { STREETS, CANAL } from './data.js';

export const CURB = 0.14, WALKS = { ave: 4.6, street: 2.3, link: 2.3 };
const hyp = Math.hypot;
function line(p) {      // arc lengths, unit tangents of the segments and mitred normals of the points
    const S = [0], T = [], N = [];
    for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = hyp(dx, dz); S.push(S[i - 1] + l); T.push([dx / l, dz / l]); }
    for (let i = 0; i < p.length; i++) { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i)], x = a[0] + b[0], z = a[1] + b[1], l = hyp(x, z), c = Math.max(0.5, (x * b[0] + z * b[1]) / l); N.push([-z / l / c, x / l / c]); }
    return { p, S, T, N, len: S.at(-1) };
}
export const streets = STREETS.map((s, i) => ({ ...s, ...line(s.p), i, walk: WALKS[s.k] }));
export const byId = Object.fromEntries(streets.map(s => [s.id, s]));
export const halfAt = (s, q) => s.half0 === undefined ? s.half : s.half0 + (s.half - s.half0) * Math.min(1, q / Math.min(70, s.len));
// Point at arc length q: right normal is (-tz, tx) as seen when walking along (z points south).
export function along(s, q) {
    q = Math.max(0, Math.min(s.len, q)); let a = 0, b = s.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (s.S[m] <= q) a = m; else b = m; }
    const t = s.T[a], d = q - s.S[a]; return { x: s.p[a][0] + t[0] * d, z: s.p[a][1] + t[1] * d, tx: t[0], tz: t[1], nx: -t[1], nz: t[0], i: a };
}
export function nearest(s, x, z) {
    let best = Infinity, r = null;
    for (let i = 0; i < s.T.length; i++) { const a = s.p[i], t = s.T[i], l = s.S[i + 1] - s.S[i], u = Math.max(0, Math.min(l, (x - a[0]) * t[0] + (z - a[1]) * t[1])), dx = x - a[0] - t[0] * u, dz = z - a[1] - t[1] * u, d = dx * dx + dz * dz; if (d < best) { best = d; r = { q: s.S[i] + u, i, side: dz * t[0] - dx * t[1] < 0 ? -1 : 1 }; } }
    r.d = Math.sqrt(best); return r;
}
// ---- a hash of boxes over the plane
export class Hash {
    constructor(cell = 16) { this.cell = cell; this.map = new Map(); this.stamp = 0; }
    key(i, j) { return (i + 4096) * 8192 + j + 4096; }
    add(id, x0, z0, x1, z1) { const c = this.cell; for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const k = this.key(i, j), a = this.map.get(k); if (a) a.push(id); else this.map.set(k, [id]); } }
    at(x, z) { return this.map.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))) || NONE; }
    in(x0, z0, x1, z1) { const c = this.cell, s = new Set(); for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const a = this.map.get(this.key(i, j)); if (a) for (const v of a) s.add(v); } return s; }
}
const NONE = [];
export const bounds = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of P) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; } return [a, b, c, d]; };
export const areaOf = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
export const inConvex = (P, x, z, m = 0) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1]; if (dx * (z - a[1]) - dz * (x - a[0]) > m * hyp(dx, dz)) return false; } return true; };
export const inRing = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const toRing = (P, x, z) => { let b = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const dx = P[i][0] - P[j][0], dz = P[i][1] - P[j][1], t = Math.max(0, Math.min(1, ((x - P[j][0]) * dx + (z - P[j][1]) * dz) / (dx * dx + dz * dz || 1))), u = x - P[j][0] - dx * t, w = z - P[j][1] - dz * t; b = Math.min(b, u * u + w * w); } return Math.sqrt(b); };

const segs = new Hash(32), SEG = [];
for (const s of streets) for (let i = 0; i < s.T.length; i++) { const a = s.p[i], b = s.p[i + 1]; segs.add(SEG.length, Math.min(a[0], b[0]) - 32, Math.min(a[1], b[1]) - 32, Math.max(a[0], b[0]) + 32, Math.max(a[1], b[1]) + 32); SEG.push([s, i]); }
// The street whose edge is nearest (within 32 m of a centre line): { s, q, d, e } with e = metres from its edge (< 0: on it).
export function streetAt(x, z, skip = null) {
    let best = null;
    for (const k of segs.at(x, z)) { const [s, i] = SEG[k]; if (s === skip) continue; const a = s.p[i], t = s.T[i], l = s.S[i + 1] - s.S[i], u = Math.max(0, Math.min(l, (x - a[0]) * t[0] + (z - a[1]) * t[1])), d = hyp(x - a[0] - t[0] * u, z - a[1] - t[1] * u), e = d - halfAt(s, s.S[i] + u); if (!best || e < best.e) best = { s, q: s.S[i] + u, d, e, i }; }
    return best;
}

// ---- junctions: every place where two streets meet or cross, with the arms that leave it
const TAU = Math.PI * 2;
export const junctions = [];
{
    const pts = [];
    for (let a = 0; a < streets.length; a++) for (let b = a + 1; b < streets.length; b++) {
        const A = streets[a], B = streets[b], hits = [];
        for (let i = 0; i < A.T.length; i++) for (let j = 0; j < B.T.length; j++) {
            const p = A.p[i], q = B.p[j], t = A.T[i], u = B.T[j]; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 90) continue;
            const c = t[0] * u[1] - t[1] * u[0]; if (Math.abs(c) < 0.05) continue;
            const ex = q[0] - p[0], ez = q[1] - p[1], s = (ex * u[1] - ez * u[0]) / c, v = (ex * t[1] - ez * t[0]) / c;
            if (s >= -1 && s <= A.S[i + 1] - A.S[i] + 1 && v >= -1 && v <= B.S[j + 1] - B.S[j] + 1) hits.push([A.S[i] + s, B.S[j] + v]);
        }
        for (const [q, r] of [[0, 1], [A.len, 1], [0, 0], [B.len, 0]]) { const [E, O] = r ? [A, B] : [B, A], e = along(E, q), n = nearest(O, e.x, e.z); if (n.d < 2.5) hits.push(r ? [q, n.q] : [n.q, q]); }
        const kept = []; for (const h of hits) if (!kept.some(k => Math.abs(k[0] - h[0]) < 12)) kept.push(h);
        for (const [q, r] of kept) { const p = along(A, q); pts.push({ x: p.x, z: p.z, on: [[A, q], [B, r]] }); }
    }
    // Crossings closer together than their own size are one junction.
    for (const p of pts) {
        const big = Math.max(...p.on.map(([s]) => s.half)), j = junctions.find(o => hyp(o.x - p.x, o.z - p.z) < 5 + Math.min(big, o.big));
        if (!j) { junctions.push({ x: p.x, z: p.z, big, on: p.on.slice() }); continue; }
        for (const [s, q] of p.on) if (!j.on.some(([o]) => o === s)) j.on.push([s, q]); j.big = Math.max(j.big, big);
    }
    for (const j of junctions) {
        j.arms = []; j.r = 0;
        for (const [s, q] of j.on) for (const d of [1, -1]) { if (d > 0 ? s.len - q < 8 : q < 8) continue; const a = along(s, q), b = along(s, q + d * 16), l = hyp(b.x - a.x, b.z - a.z), u = [(b.x - a.x) / l, (b.z - a.z) / l]; j.arms.push({ s, q, d, u, half: halfAt(s, q), ang: Math.atan2(u[1], u[0]), x: a.x, z: a.z }); }
        j.arms.sort((a, b) => a.ang - b.ang);
        // How far along each arm the junction reaches, and the rounded corners between neighbours.
        for (const a of j.arms) a.reach = 2;
        j.corners = [];
        for (let k = 0; k < j.arms.length; k++) {
            const a = j.arms[k], b = j.arms[(k + 1) % j.arms.length]; if (a === b) continue; let th = b.ang - a.ang; if (th <= 0) th += TAU; if (th < 0.35 || th > 2.8) continue;
            // a's edge towards b, b's edge towards a.
            const na = [-a.u[1], a.u[0]], nb = [b.u[1], -b.u[0]], P = [a.x + na[0] * a.half, a.z + na[1] * a.half], Q = [b.x + nb[0] * b.half, b.z + nb[1] * b.half], c = a.u[0] * b.u[1] - a.u[1] * b.u[0], ex = Q[0] - P[0], ez = Q[1] - P[1], ta = (ex * b.u[1] - ez * b.u[0]) / c, tb = (ex * a.u[1] - ez * a.u[0]) / c;
            if (Math.abs(ta) > 40 || Math.abs(tb) > 40) continue;
            const C = [P[0] + a.u[0] * ta, P[1] + a.u[1] * ta], half = th / 2, r = Math.min(a.half + b.half > 12 ? 6.5 : 4.2, 9 * Math.tan(half)), cut = r / Math.tan(half), mid = [a.u[0] + b.u[0], a.u[1] + b.u[1]], ml = hyp(...mid) || 1, O = [C[0] + mid[0] / ml * r / Math.sin(half), C[1] + mid[1] / ml * r / Math.sin(half)];
            const g0 = Math.atan2(C[1] + a.u[1] * cut - O[1], C[0] + a.u[0] * cut - O[0]); let g1 = Math.atan2(C[1] + b.u[1] * cut - O[1], C[0] + b.u[0] * cut - O[0]) - g0; while (g1 > Math.PI) g1 -= TAU; while (g1 < -Math.PI) g1 += TAU;
            const n = 5, arc = Array.from({ length: n + 1 }, (_, i) => [O[0] + r * Math.cos(g0 + g1 * i / n), O[1] + r * Math.sin(g0 + g1 * i / n)]);
            // The piece of carriageway in the corner reaches a little under both streets: no sliver of pavement stays between them.
            const I = [C[0] - mid[0] / ml * 1.5, C[1] - mid[1] / ml * 1.5], fan = [I, [arc[0][0] - na[0] * 0.7, arc[0][1] - na[1] * 0.7], ...arc, [arc[n][0] - nb[0] * 0.7, arc[n][1] - nb[1] * 0.7]];
            j.corners.push({ fan, arc, o: O, r }); a.reach = Math.max(a.reach, ta + cut); b.reach = Math.max(b.reach, tb + cut);
        }
    }
    for (const s of streets) s.at = [];
    for (const j of junctions) for (const [s, q] of j.on) { const f = j.arms.find(a => a.s === s && a.d > 0), b = j.arms.find(a => a.s === s && a.d < 0); s.at.push({ j, q, a: q - (b ? b.reach : 0), b: q + (f ? f.reach : 0) }); }
    for (const s of streets) s.at.sort((a, b) => a.q - b.q);
}

// ---- carriageways and pavements as convex pieces, counter-clockwise in (x, z) with z down = clockwise numerically: all of
// them are brought to one orientation (areaOf < 0), so that inConvex works.
const orient = P => areaOf(P) > 0 ? P.slice().reverse() : P;
export const ROADS = [], WALKWAYS = [];
for (const s of streets) for (let i = 0; i < s.T.length; i++) {
    const a = s.p[i], b = s.p[i + 1], u = s.N[i], v = s.N[i + 1], h = halfAt(s, s.S[i]), k = halfAt(s, s.S[i + 1]), w = s.walk, t = s.T[i], e0 = i === 0 ? w : 0, e1 = i === s.T.length - 1 ? w : 0;
    const quad = (m, e, f) => orient([[a[0] + u[0] * (h + m) - t[0] * e, a[1] + u[1] * (h + m) - t[1] * e], [b[0] + v[0] * (k + m) + t[0] * f, b[1] + v[1] * (k + m) + t[1] * f], [b[0] - v[0] * (k + m) + t[0] * f, b[1] - v[1] * (k + m) + t[1] * f], [a[0] - u[0] * (h + m) - t[0] * e, a[1] - u[1] * (h + m) - t[1] * e]]);
    ROADS.push(quad(0, 0, 0)); WALKWAYS.push(quad(w, e0, e1));
}
for (const j of junctions) for (const c of j.corners) for (let i = 2; i < c.fan.length; i++) { const P = [c.fan[0], c.fan[i - 1], c.fan[i]]; if (Math.abs(areaOf(P)) > 1e-3) ROADS.push(orient(P)); }
export const roadHash = new Hash(16), walkHash = new Hash(16);
ROADS.forEach((P, i) => roadHash.add(i, ...bounds(P))); WALKWAYS.forEach((P, i) => walkHash.add(i, ...bounds(P)));
export const onRoad = (x, z, m = 0) => { for (const i of roadHash.at(x, z)) if (inConvex(ROADS[i], x, z, m)) return true; return false; };
export const onWalk = (x, z) => { for (const i of walkHash.at(x, z)) if (inConvex(WALKWAYS[i], x, z)) return true; return false; };

// ---- the canal
export const canal = line(CANAL), WATER = { half: 10.5, walk: 19.5, level: 3.55, bed: 1.95 };
const wet = new Hash(32); for (let i = 0; i < canal.T.length; i++) { const a = canal.p[i], b = canal.p[i + 1]; wet.add(i, Math.min(a[0], b[0]) - 34, Math.min(a[1], b[1]) - 34, Math.max(a[0], b[0]) + 34, Math.max(a[1], b[1]) + 34); }
// Metres from the middle of the canal, signed (right side positive), and along it; null farther than about 34 m.
export function canalAt(x, z) {
    let best = null;
    for (const i of wet.at(x, z)) { const a = canal.p[i], t = canal.T[i], l = canal.S[i + 1] - canal.S[i], w = (x - a[0]) * t[0] + (z - a[1]) * t[1], u = Math.max(0, Math.min(l, w)), dx = x - a[0] - t[0] * u, dz = z - a[1] - t[1] * u, d = hyp(dx, dz); if (!best || d < best.e) best = { e: d, d: dz * t[0] - dx * t[1] < 0 ? -d : d, q: canal.S[i] + u, i, out: i === 0 && w < 0 ? -w : 0 }; }
    return best;
}
