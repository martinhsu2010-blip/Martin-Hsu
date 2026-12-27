// T-051: the streets of Palm Harbour as numbers: polylines with a width, the junctions and roundabouts between them, the pieces
// of ground that are carriageway, planted strip, promenade or pavement. After westcoast/net.js, whose plain helpers it uses.
import { STREETS, ROUNDS } from './data.js';
import { along, nearest, Hash, bounds, areaOf, inConvex, inRing, toRing } from '../westcoast/net.js';
export { along, nearest, Hash, bounds, areaOf, inConvex, inRing, toRing };

export const CURB = 0.14, WALKS = { ave: 4.4, drive: 3, street: 2.4 };
const hyp = Math.hypot;
function line(p) {      // arc lengths, unit tangents of the segments and mitred normals of the points
    const S = [0], T = [], N = [];
    for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = hyp(dx, dz); S.push(S[i - 1] + l); T.push([dx / l, dz / l]); }
    for (let i = 0; i < p.length; i++) { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i)], x = a[0] + b[0], z = a[1] + b[1], l = hyp(x, z), c = Math.max(0.5, (x * b[0] + z * b[1]) / l); N.push([-z / l / c, x / l / c]); }
    return { p, S, T, N, len: S.at(-1) };
}
export const streets = STREETS.map((s, i) => ({ ...s, ...line(s.p), i, walk: WALKS[s.k] }));
export const byId = Object.fromEntries(streets.map(s => [s.id, s]));
// The roads that end here are wider or narrower than the streets that go on: half0 at the start, over 45 m, half1 at the end, over 60 m.
export const halfAt = (s, q) => { const h = s.half0 === undefined ? s.half : s.half0 + (s.half - s.half0) * Math.max(0, Math.min(1, q / 45)); return s.half1 === undefined ? h : s.half1 + (h - s.half1) * Math.min(1, (s.len - q) / 60); };
// The narrow streets have parked cars on one side only (1 right, -1 left of the direction of the line; 0 both): 5 m stay free.
export const parkSide = s => s.half > 6 ? 0 : s.i & 1 ? 1 : -1;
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
    const pts = [], room = streets.map(s => bounds(s.p));
    for (let a = 0; a < streets.length; a++) for (let b = a + 1; b < streets.length; b++) {
        const A = streets[a], B = streets[b], hits = [], m = room[a], n = room[b]; if (m[0] > n[2] + 90 || n[0] > m[2] + 90 || m[1] > n[3] + 90 || n[1] > m[3] + 90) continue;
        for (let i = 0; i < A.T.length; i++) if (A.p[i][0] > n[0] - 90 && A.p[i][0] < n[2] + 90 && A.p[i][1] > n[1] - 90 && A.p[i][1] < n[3] + 90) for (let j = 0; j < B.T.length; j++) {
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
    for (const [a, b, r, ri] of ROUNDS) { const j = junctions.find(o => o.on.some(([s]) => s.id === a) && o.on.some(([s]) => s.id === b)); if (!j) throw new Error('no roundabout ' + a); const c = j.on.find(([s]) => s.id === b), m = along(...c); j.x = m.x; j.z = m.z; j.round = { r, ri }; }
    for (const j of junctions) {
        j.arms = []; j.r = 0;
        for (const [s, q] of j.on) for (const d of [1, -1]) { if (d > 0 ? s.len - q < 8 : q < 8) continue; const a = along(s, q), b = along(s, q + d * 16), l = hyp(b.x - a.x, b.z - a.z), u = [(b.x - a.x) / l, (b.z - a.z) / l]; j.arms.push({ s, q, d, u, half: halfAt(s, q), ang: Math.atan2(u[1], u[0]), x: a.x, z: a.z }); }
        j.arms.sort((a, b) => a.ang - b.ang);
        // How far along each arm the junction reaches, and the rounded corners between neighbours.
        for (const a of j.arms) a.reach = j.round ? j.round.r + 1 : 2;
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

// ---- carriageways and pavements as convex pieces, all with areaOf < 0, so that inConvex works.
const orient = P => areaOf(P) > 0 ? P.slice().reverse() : P, disc = (x, z, r, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [x + r * Math.sin(a), z + r * Math.cos(a)]; });
export const ROADS = [], WALKWAYS = [], PROMS = [], ISLANDS = [];
const span = (s, i, o0, o1, p0, p1, e, f) => { const a = s.p[i], b = s.p[i + 1], u = s.N[i], v = s.N[i + 1], t = s.T[i]; return orient([[a[0] + u[0] * o1 - t[0] * e, a[1] + u[1] * o1 - t[1] * e], [b[0] + v[0] * p1 + t[0] * f, b[1] + v[1] * p1 + t[1] * f], [b[0] + v[0] * p0 + t[0] * f, b[1] + v[1] * p0 + t[1] * f], [a[0] + u[0] * o0 - t[0] * e, a[1] + u[1] * o0 - t[1] * e]]); };
for (const s of streets) for (let i = 0; i < s.T.length; i++) {
    const h = halfAt(s, s.S[i]), k = halfAt(s, s.S[i + 1]), w = s.walk, e0 = i === 0 ? w : 0, e1 = i === s.T.length - 1 ? w : 0;
    ROADS.push(span(s, i, -h, h, -k, k, 0, 0)); WALKWAYS.push(span(s, i, -h - w, h + w, -k - w, k + w, e0, e1)); if (s.sea) PROMS.push(span(s, i, h, h + s.sea, k, k + s.sea, 0, 0));
}
for (const j of junctions) { for (const c of j.corners) for (let i = 2; i < c.fan.length; i++) { const P = [c.fan[0], c.fan[i - 1], c.fan[i]]; if (Math.abs(areaOf(P)) > 1e-3) ROADS.push(orient(P)); } if (j.round) { j.disc = disc(j.x, j.z, j.round.r); ROADS.push(orient(j.disc)); WALKWAYS.push(orient(disc(j.x, j.z, j.round.r + 4.4))); } }
// Planted strips in the middle of the boulevard, between the junctions, with a rounded end; the islands of the roundabouts.
// { P: outline, s, a, b } or { P, j }
for (const s of streets) { if (!s.median) continue; const m = s.median, Z = s.at.map(z => [z.a - 11, z.b + 11]); let q = s.len > 60 ? 24 : 0; for (const [a, b] of [...Z, [s.len - 26, 0]]) { if (a - q > 10) { const n = Math.ceil((a - q) / 12); for (let i = 0; i < n; i++) { const u = q + (a - q) * i / n, v = q + (a - q) * (i + 1) / n, A = along(s, u), B = along(s, v), e = (p, o, d = 0) => [p.x + p.nx * o + p.tx * d, p.z + p.nz * o + p.tz * d], nose0 = i === 0 ? [e(A, -m * 0.5, -0.9), e(A, m * 0.5, -0.9)] : [], nose1 = i === n - 1 ? [e(B, m * 0.5, 0.9), e(B, -m * 0.5, 0.9)] : []; ISLANDS.push({ P: orient([e(A, -m), ...nose0, e(A, m), e(B, m), ...nose1, e(B, -m)]), s, a: u, b: v, first: i === 0, last: i === n - 1 }); } } q = b; } }
for (const j of junctions) if (j.round) ISLANDS.push({ P: orient(disc(j.x, j.z, j.round.ri, 24)), j, first: true, last: true });
export const roadHash = new Hash(16), walkHash = new Hash(16), promHash = new Hash(16), islandHash = new Hash(16);
ROADS.forEach((P, i) => roadHash.add(i, ...bounds(P))); WALKWAYS.forEach((P, i) => walkHash.add(i, ...bounds(P))); PROMS.forEach((P, i) => promHash.add(i, ...bounds(P))); ISLANDS.forEach((o, i) => islandHash.add(i, ...bounds(o.P)));
const any = (hash, list) => (x, z, m = 0) => { for (const i of hash.at(x, z)) if (inConvex(list[i], x, z, m)) return true; return false; };
export const onRoad = any(roadHash, ROADS), onProm = any(promHash, PROMS), onIsland = any(islandHash, ISLANDS.map(o => o.P)), onPave = any(walkHash, WALKWAYS), onWalk = (x, z) => onPave(x, z) || onProm(x, z);
