// T-040: the ground of the city, square by square: streets with their markings and rails, kerbs, pavements, drives, lawns, the
// paths of the parks, the beach. Everything lies on the one surface of land.js: polygons are cut along its 4 m squares only
// where it bends. Every point is covered exactly once, so nothing flickers from afar.
import { EDGE, SAND, PARKS } from './data.js';
import { streets, along, halfAt, junctions, ROADS, WALKWAYS, roadHash, walkHash, onRoad, CURB, Hash, areaOf, bounds, toRing } from './net.js';
import { groundY, vertexY, inside, linkY, linkEnds, sandX, CELL, COAST } from './land.js';
import { tile, road, mapped, detail, L, triangulate, lin } from './geo.js';
import { poolsOf, gardensOf } from './props.js';
import { noise, yards, cornersOf, weights } from './plan.js';

const hyp = Math.hypot, EB = bounds(EDGE);
export { CELL };
export const X0 = Math.floor(EB[0] / CELL), Z0 = Math.floor(EB[1] / CELL), NX = Math.ceil(EB[2] / CELL) - X0, NZ = Math.ceil(EB[3] / CELL) - Z0, CELLS = NX * NZ;
export const cellOf = (x, z) => { const i = Math.floor(x / CELL) - X0, j = Math.floor(z / CELL) - Z0; return Math.max(0, Math.min(NX - 1, i)) + NX * Math.max(0, Math.min(NZ - 1, j)); };
export const boxOf = id => { const x = (id % NX + X0) * CELL, z = (Math.floor(id / NX) + Z0) * CELL; return [x, z, x + CELL, z + CELL]; };
let more = null; export const alsoUsed = set => { more = set; };      // T-051: squares outside of the city with a piece of link (../east/west.js)
export const used = id => { const [a, b, c, d] = boxOf(id); return inside((a + c) / 2, (b + d) / 2) || crosses(a, b, c, d) || !!more && more.has(id); };
const crosses = (x0, z0, x1, z1) => EDGE.some((a, i) => { const b = EDGE[(i + 1) % EDGE.length]; return Math.max(a[0], b[0]) > x0 && Math.min(a[0], b[0]) < x1 && Math.max(a[1], b[1]) > z0 && Math.min(a[1], b[1]) < z1; });
// ---- convex polygons: what of P lies in C, and the pieces of it outside
const cut = (P, ax, az, bx, bz, keep, least = 0.02) => { const out = [], dx = bx - ax, dz = bz - az, s = p => ((p[1] - az) * dx - (p[0] - ax) * dz) * keep; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = s(p), b = s(q); if (a >= 0) out.push(p); if (a > 0 && b < 0 || a < 0 && b > 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out.length > 2 && Math.abs(areaOf(out)) > least ? out : null; };
function split(P, C) { let inn = P; const out = [], k = areaOf(C) > 0 ? 1 : -1; for (let i = 0; i < C.length && inn; i++) { const a = C[i], b = C[(i + 1) % C.length], o = cut(inn, a[0], a[1], b[0], b[1], -k); if (o) out.push(o); inn = cut(inn, a[0], a[1], b[0], b[1], k); } return [inn, inn ? out : [P]]; }
function carve(list, C) { const inn = [], out = [], B = bounds(C); for (const P of list) { const b = bounds(P); if (b[0] >= B[2] || b[2] <= B[0] || b[1] >= B[3] || b[3] <= B[1]) { out.push(P); continue; } const [i, o] = split(P, C); if (i) { inn.push(i); out.push(...o); } else out.push(P); } return [inn, out]; }

// ---- paths of the parks: convex quads, a ring and spokes, wound round what stands there
let PATHS = null, pathHash = null;
export const parkPaths = () => {
    if (PATHS) return PATHS; PATHS = []; const add = (a, b, w) => { const l = hyp(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], e = [(b[0] - a[0]) / l * 0.35, (b[1] - a[1]) / l * 0.35]; PATHS.push([[a[0] + n[0] - e[0], a[1] + n[1] - e[1]], [b[0] + n[0] + e[0], b[1] + n[1] + e[1]], [b[0] - n[0] + e[0], b[1] - n[1] + e[1]], [a[0] - n[0] - e[0], a[1] - n[1] - e[1]]]); };
    PARKS.forEach((p, k) => { const N = 26, r = i => p.r * (0.56 + 0.07 * Math.sin(i / N * Math.PI * 6 + k)), at = (i, q = r(i)) => [p.x + Math.sin(i / N * Math.PI * 2) * q, p.z + Math.cos(i / N * Math.PI * 2) * q]; if (k === 4) return; for (let i = 0; i < N; i++) add(at(i), at(i + 1), 2.6); for (let i = 0; i < 4; i++) { const j = (i * N / 4 + k) % N, a0 = k === 0 ? 14 : 0, n = 5; for (let s = 0; s < n; s++) { const u = a0 + (p.r * 1.02 - a0) * s / n, v = a0 + (p.r * 1.02 - a0) * (s + 1) / n, bend = q => j + (k ? 1.2 : 0.5) * Math.sin(q / p.r * 3); add(at(bend(u), u), at(bend(v), v), 2.6); } } });
    pathHash = new Hash(16); PATHS.forEach((P, i) => pathHash.add(i, ...bounds(P))); return PATHS;
};
export const onPath = (x, z) => { parkPaths(); for (const i of pathHash.at(x, z)) { const P = PATHS[i]; let s = 0; for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; s += Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])); } if (Math.abs(s) === 4) return true; } return false; };

let EDGES = null; const store = new Map();
// The exact pieces of one square: { walk, plot, sand, lip }.
export function pieces(id, whole = false) {
    if (!whole && store.has(id)) return store.get(id);
    if (!EDGES) { const { P, T } = triangulate(EDGE); EDGES = []; for (let k = 0; k < T.length; k += 3) EDGES.push([P[T[k]], P[T[k + 1]], P[T[k + 2]]]); }
    const [x0, z0, x1, z1] = boxOf(id), Q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; let rest = [];
    if (!crosses(x0, z0, x1, z1)) { if (inside((x0 + x1) / 2, (z0 + z1) / 2)) rest = [Q]; } else for (const t of EDGES) { const [i] = split(Q, t); if (i) rest.push(i); }
    if (whole) return rest; const sand = [], lip = []; for (let i = 1; i < SAND.length && rest.length; i++) { const a = SAND[i - 1], b = SAND[i]; if (b[1] < z0 || a[1] > z1) continue; const [s, o] = carve(rest, [[a[0], a[1]], [a[0] + 400, a[1]], [b[0] + 400, b[1]], [b[0], b[1]]]); if (!s.length) continue; rest = o; const [l, w] = carve(s, [[a[0], a[1]], [a[0] + 1.2, a[1]], [b[0] + 1.2, b[1]], [b[0], b[1]]]); lip.push(...l); sand.push(...w); }
    for (const k of roadHash.in(x0, z0, x1, z1)) { if (!rest.length) break; rest = carve(rest, ROADS[k])[1]; }
    const walk = []; for (const k of walkHash.in(x0, z0, x1, z1)) { if (!rest.length) break; const [i, o] = carve(rest, WALKWAYS[k]); walk.push(...i); rest = o; }
    const r = { walk, plot: rest, sand, lip }; store.set(id, r); return r;
}
export const forget = () => { store.clear(); RIB = null; PLAIN = null; YARD = null; PATHS = null; };

// ---- draping: polygon P of a square on the ground, `up` above it, no farther from it than tol
const SQ = 16, flat = new Map(); let deep = 0;
const bent = (i, j, n) => { const key = ((i + 4096) * 8192 + j + 4096) * 32 + n; let v = flat.get(key); if (v !== undefined) return v; const a = vertexY(i, j), b = vertexY(i + n, j), c = vertexY(i + n, j + n), d = vertexY(i, j + n); v = 0; for (let q = 0; q <= n; q++) for (let p = 0; p <= n; p++) { const y = p > q ? a + (b - a) * p / n + (c - b) * q / n : a + (c - d) * p / n + (d - a) * q / n; v = Math.max(v, Math.abs(y - vertexY(i + p, j + q))); } flat.set(key, v); return v; };
export const relax = () => flat.clear();
const NOR = [0, 1, 0], slope = (x, z) => { const a = groundY(x + 3, z) - groundY(x - 3, z), b = groundY(x, z + 3) - groundY(x, z - 3); if (Math.abs(a) + Math.abs(b) < 1e-3) { NOR[0] = 0; NOR[1] = 1; NOR[2] = 0; return; } const l = hyp(a, 6, b); NOR[0] = -a / l; NOR[1] = 6 / l; NOR[2] = -b / l; };
const PT = [0, 0, 0];
function emit(g, P, up, m) { const b = g.count, a = areaOf(P), dyn = typeof up === 'function'; for (const p of P) { slope(p[0], p[1]); PT[0] = p[0]; PT[1] = groundY(p[0], p[1]) + (dyn ? up(p[0], p[1]) : up); PT[2] = p[1]; g.vertex(PT, NOR[0], NOR[1], NOR[2], 0, 0, m.at ? m.at(p[0], p[1]) : m); } for (let i = 1; i < P.length - 1; i++) { g.index(b); if (a < 0) { g.index(b + i); g.index(b + i + 1); } else { g.index(b + i + 1); g.index(b + i); } } }
function drape(g, P, up, m, tol, i, j, n) {
    if (n > 1 && bent(i, j, n) > tol) { const h = n / 2, x = (i + h) * 4, z = (j + h) * 4; for (const [k, a] of [[1, 0], [-1, 1]]) { const A = cut(P, x, z, x, z + 1, -k, 1e-4); if (!A) continue; for (const [l, b] of [[1, 0], [-1, 1]]) { const B = cut(A, x, z, x + 1, z, -l, 1e-4); if (B) drape(g, B, up, m, tol, i + a * h, j + b * h, h); } } return; }
    const a = vertexY(i, j), b = vertexY(i + n, j), c = vertexY(i + n, j + n), d = vertexY(i, j + n); if (Math.abs(a + c - b - d) <= tol) { emit(g, P, up, m); return; }
    const x = i * 4, z = j * 4; for (const k of [1, -1]) { const A = cut(P, x, z, x + 1, z + 1, k, 1e-4); if (A) emit(g, A, up, m); } void deep;
}
export const lay = (g, id, P, up, m, tol) => { const [x, z] = boxOf(id); drape(g, P, up, m, tol, x / 4, z / 4, SQ); };

// ---- ribbons of the streets with their markings, in the square of their middle
let RIB = null, YARD = null, PLAIN = null;
const at = (s, q, o) => { const i = along(s, q).i, k = Math.abs(q - s.S[i]) < 1e-6 ? i : Math.abs(q - s.S[i + 1]) < 1e-6 ? i + 1 : -1; if (k >= 0) return [s.p[k][0] + s.N[k][0] * o, s.p[k][1] + s.N[k][1] * o]; const a = along(s, q); return [a.x + a.nx * o, a.z + a.nz * o]; };
export const zebras = [];      // { s, q, w }: middle of a crossing, for signals and lowered kerbs
function ribbons() {
    if (RIB) return RIB; RIB = new Map(); zebras.length = 0; const put = (x, z, v) => { const k = cellOf(x, z); (RIB.get(k) || RIB.set(k, []).get(k)).push(v); };
    for (const s of streets) {
        const rail = s.tracks ? 10 : 0, base = s.half > 6 ? 2 : s.half >= 3.2 ? 1 : 3, zones = [];      // [from, to, marks]
        for (const { j, a, b, q } of s.at) { zones.push([a, b, 0]); const w = s.half > 6 ? 4 : 3; if (j.big < 6 || j.arms.length < 3) continue; for (const d of [-1, 1]) { const e = d < 0 ? a : b; if (d < 0 ? a < w + 7 : s.len - b < w + 7) continue; const f = e + d * 0.6, g = f + d * w, h = g + d * 1.4; if (s.at.some(o => o.j !== j && Math.max(f, h) > o.a - 1 && Math.min(f, h) < o.b + 1)) continue; zones.push([Math.min(f, g), Math.max(f, g), 4]); zones.push([Math.min(h, h + d * 0.45), Math.max(h, h + d * 0.45), 5]); zones.push([Math.min(e, h), Math.max(e, h), 7]); zebras.push({ s, q: (f + g) / 2, w, j, d, stop: h + d * 0.4 }); } void q; }
        const cuts = [0, s.len, ...s.S]; for (const z of zones) cuts.push(Math.max(0, z[0]), Math.min(s.len, z[1])); cuts.sort((a, b) => a - b);
        const Q = [0]; for (const c of cuts) { const l = Q.at(-1); if (c - l < 0.04) { if (s.S.includes(c)) Q[Q.length - 1] = c; continue; } const n = Math.ceil((c - l) / (s.k === 'link' ? 5 : 32)); for (let k = 1; k <= n; k++) Q.push(l + (c - l) * k / n); }
        const link = s.k === 'link' ? linkEnds()?.get(s.id) : null;
        for (let k = 1; k < Q.length; k++) {
            const a = Q[k - 1], b = Q[k], m = (a + b) / 2, z = zones.filter(v => m > v[0] && m < v[1]), mark = z.some(v => v[2] === 0) ? 0 : z.length ? z[0][2] : base, ha = halfAt(s, a), hb = halfAt(s, b), c = along(s, m), out = !!link && m < link.q;
            put(c.x, c.z, { s, a, b, ha, hb, mark, rail, half: (ha + hb) / 2, out, up: rail && mark === 0 ? 0.03 : mark === 0 && s.half > 6 ? 0.006 : 0 });
        }
    }
    for (const j of junctions) for (const c of j.corners) { const m = c.arc[2]; put(m[0], m[1], { P: c.fan, fan: true, mark: 0, half: 4 }); }
    return RIB;
}
// The streets as seen from the horizon: long pieces without markings at the crossings.
function plain() {
    if (PLAIN) return PLAIN; PLAIN = new Map(); for (const s of streets) { const base = s.half > 6 ? 2 : s.half >= 3.2 ? 1 : 3, link = s.k === 'link' ? linkEnds()?.get(s.id) : null, Q = [0]; for (const c of s.S.slice(1)) { const l = Q.at(-1), n = Math.ceil((c - l) / (link ? 16 : 64)); for (let k = 1; k <= n; k++) Q.push(l + (c - l) * k / n); }
        for (let k = 1; k < Q.length; k++) { const a = Q[k - 1], b = Q[k], c = along(s, (a + b) / 2), i = cellOf(c.x, c.z); (PLAIN.get(i) || PLAIN.set(i, []).get(i)).push({ s, a, b, ha: halfAt(s, a), hb: halfAt(s, b), mark: base, half: halfAt(s, (a + b) / 2), out: !!link && (a + b) / 2 < link.q, up: 0 }); } }
    return PLAIN;
}
export const crossings = () => { ribbons(); return zebras; };
// A piece of a street from q0 to q1 and from o0 to o1 across, split where the ground leaves it.
const V = [0, 1, 2, 3].map(() => [0, 0, 0]);
function patch(g, r, q0, q1, o0, o1, m, tol, depth) {
    const { s } = r, h = q => halfAt(s, q), P = (q, o) => at(s, q, o * h(q)), y = p => groundY(p[0], p[1]), A = P(q0, o0), B = P(q1, o0), C = P(q1, o1), D = P(q0, o1), ya = y(A), yb = y(B), yc = y(C), yd = y(D), w = (o1 - o0) * r.half, l = q1 - q0;
    if (depth < 7 && (w > 2 || l > 2)) { const qm = (q0 + q1) / 2, om = (o0 + o1) / 2, e0 = Math.max(Math.abs(y(P(qm, o0)) - (ya + yb) / 2), Math.abs(y(P(qm, o1)) - (yc + yd) / 2)), e1 = Math.max(Math.abs(y(P(q0, om)) - (ya + yd) / 2), Math.abs(y(P(q1, om)) - (yb + yc) / 2)), e2 = Math.abs(y(P(qm, om)) - (ya + yb + yc + yd) / 4); if (Math.max(e0, e1, e2) > tol) { if (l > 2 && (e0 >= e1 || w <= 2)) { patch(g, r, q0, qm, o0, o1, m, tol, depth + 1); patch(g, r, qm, q1, o0, o1, m, tol, depth + 1); } else { patch(g, r, q0, q1, o0, om, m, tol, depth + 1); patch(g, r, q0, q1, om, o1, m, tol, depth + 1); } return; } }
    const b = g.count, H = r.half; [[D, yd, q0, o1], [C, yc, q1, o1], [B, yb, q1, o0], [A, ya, q0, o0]].forEach(([p, Y, q, o], i) => { const v = V[i]; v[0] = p[0]; v[1] = Y + r.up; v[2] = p[1]; slope(p[0], p[1]); g.vertex(v, NOR[0], NOR[1], NOR[2], o * H, q, m); }); for (const k of [0, 1, 2, 0, 2, 3]) g.index(b + k);
    // The ends reach a little down: the next piece may be split elsewhere, and between the two nobody looks through the street.
    if (tol < 0.1) for (const [q, e, i, j] of [[q0, r.a, 3, 0], [q1, r.b, 1, 2], [o0, tol < 0.02 && o0 > -1 ? o0 : 9, 0, 0]]) if (q === e && i !== j) { const n = g.count; for (const [k, d] of [[i, 0], [j, 0], [j, 0.09], [i, 0.09]]) { const v = V[k]; SK[0] = v[0]; SK[1] = v[1] - d; SK[2] = v[2]; g.vertex(SK, 0, 1, 0, (k === 0 || k === 1 ? o1 : o0) * H, q, m); } for (const k of [0, 2, 1, 0, 3, 2]) g.index(n + k); for (const k of [0, 1, 2, 0, 2, 3]) g.index(n + k); }
}
const SK = [0, 0, 0];

const KERB = tile(L.CONCRETE, 0xc4c0b6, 24), DIRT = tile(L.GRASS, 0xc8b088, 46), SHOULDER = tile(L.GRAVEL, 0xb8ac94, 30);
// The colour of the open grass drifts over the city: watered green in the flats, golden on the hills.
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), GREEN = lin(0xf0d8b4), GOLD = lin(0xffd096), LUSH = lin(0xdcd4ac);
const turf = (() => { const o = tile(L.GRASS, 0xffffff, 40), t = { ...o }; t.at = (x, z) => { const n = noise(x / 90, z / 90, 5), h = Math.max(0, Math.min(1, (groundY(x, z) - 14) / 20)); o.c = mixc(mixc(LUSH, GREEN, n), GOLD, h * (0.35 + 0.55 * n)); return o; }; return t; })();
const M = { drive: [tile(L.CONCRETE, 0xd2cdc2, 36, 1, 8), tile(L.CONCRETE, 0xbfb8aa, 36, 1, 8), tile(L.PAVING, 0xd8c8b0, 22, 1, 8), tile(L.BRICK, 0xb8907a, 18, 1, 8)], path: [tile(L.PAVING, 0xd9d2c4, 16, 1, 8), tile(L.BRICK, 0xb07a62, 14, 1, 8), tile(L.STONE, 0xc9bda6, 14, 1, 8)], paved: [tile(L.PAVING, 0xd0cabd, 34, 1, 14), tile(L.PLAZA, 0xd6cfc2, 34, 1, 14), tile(L.CONCRETE, 0xc2bdb2, 44, 1, 14)], lawn: [tile(L.GRASS, 0xd8f0b8, 34), tile(L.GRASS, 0xe4f4c4, 30), tile(L.GRASS, 0xc8e8b0, 38)], bed: [tile(L.GRASS, 0xc0e0a4, 26), tile(L.GRAVEL, 0xcabb9f, 22), tile(L.GRASS, 0xd8ecc0, 24)], sand: [tile(L.SAND, 0xffffff, 34)] };
const WHARF = tile(L.TIMBER, 0xc4b49c, 26, 1, 30), LOT = [tile(L.ASPHALT, 0xffffff, 40, 1, 30), tile(L.CONCRETE, 0xc8c2b4, 40, 1, 60), tile(L.ASPHALT, 0xf4eee6, 40, 1, 60), tile(L.GRAVEL, 0xd8c8a8, 26, 1, 70), tile(L.PLASTER, 0x4f8f7a, 40, 1, 60)], WALK = tile(L.PAVING, 0xd8d3c7, 32, 1, 10), PATH = tile(L.GRAVEL, 0xe2d2b0, 24, 1, 14), BEACH = tile(L.SAND, 0xffffff, 40), PROMENADE = tile(L.PLAZA, 0xe8d8c0, 34, 1, 20);
function yardsOf(plan) {
    if (YARD) return YARD; YARD = { list: [], hash: new Hash(32) }; const put = (P, m) => { YARD.hash.add(YARD.list.length, ...bounds(P)); YARD.list.push([P, m]); };
    for (const l of plan.lots) put(cornersOf(l), LOT[l.kind]); for (const k of ['fountain', 'market']) put(cornersOf(plan.marks[k], 0.5), k === 'market' ? M.paved[0] : M.paved[1]);
    for (const [kind, P, seed] of plan.houses.flatMap(h => yards(h).map(([k, P]) => [k, P, h.seed]))) { const a = M[kind]; put(P, a[seed % a.length]); }
    gardensOf(plan).forEach(q => put(q.Q, M.lawn[q.id * 7 % 3])); put([[1864, 512], [1974, 512], [1974, 430], [1864, 430]], WHARF);
    return YARD;
}
export function ground(g, leaf, id, lod, plan) {
    if (lod < 0) { horizon(g, id); return; }
    const near = lod === 2, tol = near ? 0.012 : lod ? 0.06 : 0.4, p = pieces(id), [x0, z0, x1, z1] = boxOf(id), on = (list, up, m) => { for (const P of list) lay(g, id, P, up, m, tol); }; let rest = p.plot;
    for (const q of poolsOf(plan)) if (q.x > x0 - 6 && q.x < x1 + 6 && q.z > z0 - 6 && q.z < z1 + 6) rest = carve(rest, cornersOf({ x: q.x + Math.sin(q.ry) * (q.hz + 1.6), z: q.z + Math.cos(q.ry) * (q.hz + 1.6), ry: q.ry, w: q.hx * 2 + 3.4, d: q.hz * 2 + 3.2 }))[1];
    if (lod > 0 && rest.length) { const Y = yardsOf(plan), ids = [...Y.hash.in(x0, z0, x1, z1)].sort((a, b) => a - b); for (const k of ids) { if (!rest.length) break; const [P, m] = Y.list[k], [i, o] = carve(rest, P); on(i, CURB, m); rest = o; } parkPaths(); for (const k of pathHash.in(x0, z0, x1, z1)) { const [i, o] = carve(rest, PATHS[k]); on(i, CURB, PATH); rest = o; } }
    on(rest, CURB, turf); on(p.walk, CURB, WALK); if (!COAST) on(p.sand, -0.1, BEACH); on(p.lip, (x, z) => CURB - 0.24 * Math.max(0, Math.min(1, (x - sandX(z)) / 1.2)), near ? PROMENADE : BEACH);
    for (const r of ribbons().get(id) || []) {
        const m = road(r.mark + (r.rail || 0), r.half); m.t = 0; if (r.fan) { const P = r.P; for (let i = 1; i < P.length - 1; i++) { const T = [P[0], P[i], P[i + 1]], b = bounds(T); void b; clipped(g, T, m, tol); } continue; }
        if (!r.out) { patch(g, r, r.a, r.b, -1, 1, m, near ? 0.012 : lod ? 0.05 : 0.3, 0); continue; }
        // A link outside of the city: level across, with shoulders.
        const { s, a, b } = r, H = (q, o) => { const p2 = at(s, q, o); return [p2[0], linkY(s, q, o), p2[1]]; }, v = [H(a, r.ha), H(b, r.hb), H(b, -r.hb), H(a, -r.ha)]; g.quad(v[0], v[1], v[2], v[3], m, [[r.half, a], [r.half, b], [-r.half, b], [-r.half, a]]);
        for (const k of [0, 1]) { const A0 = v[k ? 3 : 0], B0 = v[k ? 2 : 1], c = along(s, (a + b) / 2), d = k ? -1 : 1, e = (q, w, f) => [q[0] + c.nx * d * w, q[1] - f, q[2] + c.nz * d * w], A = e(A0, 1.1, 0.06), B = e(B0, 1.1, 0.06); if (k) { g.quad(B0, A0, A, B, SHOULDER); g.quad(B, A, e(A0, 2.4, 1.3), e(B0, 2.4, 1.3), DIRT); } else { g.quad(A0, B0, B, A, SHOULDER); g.quad(A, B, e(B0, 2.4, 1.3), e(A0, 2.4, 1.3), DIRT); } }
    }
    rim(g, id, lod); if (near) kerbs(g, ribbons().get(id) || []); void leaf; void mapped;
}
// From the horizon: the bare ground a little lower, pavements and streets as long strips above each other.
function horizon(g, id) {
    for (const P of pieces(id, true)) { const m = bounds(P), beach = (m[0] + m[2]) / 2 > sandX((m[1] + m[3]) / 2); lay(g, id, P, -1.4, beach ? BEACH : turf, 1); }
    for (const r of plain().get(id) || []) { const m = road(r.mark, r.half); m.t = 0; if (r.out) { const H = (q, o) => { const p = at(r.s, q, o); return [p[0], linkY(r.s, q, o), p[1]]; }; g.quad(H(r.a, r.ha), H(r.b, r.hb), H(r.b, -r.hb), H(r.a, -r.ha), m); continue; } patch(g, r, r.a, r.b, -1, 1, m, 0.8, 0); r.up = -0.5; const w = 1 + r.s.walk / r.half; for (const [a, b] of [[-w, -1], [1, w]]) patch(g, r, r.a, r.b, a, b, WALK, 0.8, 0); r.up = 0; }
    rim(g, id, 0);
}
// A polygon that may cross the border of its square: cut at the 64 m lines, then draped.
function clipped(g, P, m, tol) { const b = bounds(P); for (let i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (let j = Math.floor(b[1] / CELL); j <= Math.floor(b[3] / CELL); j++) { const x = i * CELL, z = j * CELL; let Q = P; for (const [ax, az, bx, bz] of [[x, z, x + CELL, z], [x + CELL, z, x + CELL, z + CELL], [x + CELL, z + CELL, x, z + CELL], [x, z + CELL, x, z]]) { if (Q) Q = cut(Q, ax, az, bx, bz, 1, 1e-4); } if (Q) drape(g, Q, 0, m, tol, x / 4, z / 4, SQ); } }
// Upright strip from a to b that follows the ground: offsets y0, y1, facing o.
function follow(g, a, b, y0, y1, o, m, k = 0) { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ya = groundY(...a), yb = groundY(...b); if (k < 6 && hyp(b[0] - a[0], b[1] - a[1]) > 1.5 && Math.abs(groundY(x, z) - (ya + yb) / 2) > 0.012) { follow(g, a, [x, z], y0, y1, o, m, k + 1); follow(g, [x, z], b, y0, y1, o, m, k + 1); return; } g.side(a, b, p => (p === a ? ya : yb) + y0, p => (p === a ? ya : yb) + y1, o, m); }
// Kerb stones wherever a carriageway ends at a pavement; lowered at the crossings, with a strip of studs.
const inner = (x, z) => toRing(EDGE, x, z) > 0.3 && inside(x, z);
function kerbs(g, R) {
    const stone = (a, b, o, drop = 0, k = 0) => {
        const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ya = groundY(...a), yb = groundY(...b), l = hyp(b[0] - a[0], b[1] - a[1]); if (k < 6 && l > 1.5 && Math.abs(groundY(x, z) - (ya + yb) / 2) > 0.01) { stone(a, [x, z], o, drop, k + 1); stone([x, z], b, o, drop, k + 1); return; }
        const mx = x + o[0] * 0.2, mz = z + o[1] * 0.2; if (onRoad(mx, mz) || !inner(mx, mz)) return; const w = 0.2, A = [a[0] + o[0] * w, a[1] + o[1] * w], B = [b[0] + o[0] * w, b[1] + o[1] * w], t = CURB + 0.012, Y = p => p === a ? ya : yb; g.side(a, b, p => Y(p) - 0.04, p => Y(p) + t, [-o[0], -o[1]], KERB); const u = groundY(...A), v = groundY(...B), up = o[0] * (b[1] - a[1]) - o[1] * (b[0] - a[0]); if (up < 0) g.quad([a[0], ya + t, a[1]], [A[0], u + t, A[1]], [B[0], v + t, B[1]], [b[0], yb + t, b[1]], KERB); else g.quad([b[0], yb + t, b[1]], [B[0], v + t, B[1]], [A[0], u + t, A[1]], [a[0], ya + t, a[1]], KERB);
    };
    for (const r of R) {
        if (r.out) continue; if (r.fan) { const o = r.P; for (let i = 1; i < o.length - 1; i++) { const a = o[i], b = o[i + 1], n = [b[1] - a[1], a[0] - b[0]], l = hyp(...n) || 1, s = (o[0][0] - a[0]) * n[0] + (o[0][1] - a[1]) * n[1] > 0 ? -1 : 1; stone(a, b, [n[0] / l * s, n[1] / l * s]); } continue; }
        const n = Math.max(1, Math.ceil((r.b - r.a) / (r.mark === 0 ? 1.2 : 16))); for (let i = 0; i < n; i++) { const a = r.a + (r.b - r.a) * i / n, b = r.a + (r.b - r.a) * (i + 1) / n, c = along(r.s, (a + b) / 2); for (const d of [1, -1]) stone(at(r.s, a, d * halfAt(r.s, a)), at(r.s, b, d * halfAt(r.s, b)), [c.nx * d, c.nz * d]); }
        if (r.mark === 4) for (const d of [1, -1]) { const h = halfAt(r.s, r.a) + 0.4, P = [at(r.s, r.a, d * h), at(r.s, r.b, d * h), at(r.s, r.b, d * (h + 0.7)), at(r.s, r.a, d * (h + 0.7))]; emit(g, P, CURB + 0.02, tile(L.CERAMIC, 0xd8a838, 5)); }
        // Manholes and gullies.
        if (r.mark > 0 && r.mark < 4 && r.b - r.a > 10) { const q = r.a + (r.b - r.a) * (0.3 + 0.4 * noise(r.a, r.s.i, 2)), c = along(r.s, q), o = halfAt(r.s, q) * (noise(r.a, r.s.i, 3) < 0.5 ? 0.52 : -0.46), x = c.x + c.nx * o, z = c.z + c.nz * o, e = 0.36, P = Array.from({ length: 8 }, (_, i) => { const t = (i + 0.5) / 8 * Math.PI * 2; return [Math.sin(t), Math.cos(t)]; }), [u0, , u2] = detail('HATCH'), V = P.map(([u, v]) => { const px = x + (c.nx * u + c.tx * v) * e, pz = z + (c.nz * u + c.tz * v) * e; return [[px, groundY(px, pz) + 0.014, pz], [(u0[0] + u2[0]) / 2 + (u2[0] - u0[0]) * u * 0.36, (u0[1] + u2[1]) / 2 + (u2[1] - u0[1]) * v * 0.36]]; }), m2 = { ...mapped(L.DETAIL, 0x9a9c9e), k: 1 }; for (let i = 0; i < 6; i += 2) { const q = [V[0], V[i + 1], V[i + 2], V[Math.min(7, i + 3)]]; g.quad(q[0][0], q[1][0], q[2][0], q[3][0], m2, q.map(w => w[1])); } }
    }
}
// The border of the city: a bank down to the country and the water.
const BANK = tile(L.GRASS, 0xdcc89a, 40), ROCK = tile(L.STONE, 0xa8a08e, 22);
function rim(g, id, lod) {
    const [x0, z0, x1, z1] = boxOf(id); if (!crosses(x0 - 1, z0 - 1, x1 + 1, z1 + 1)) return;
    for (let i = 0; i < EDGE.length; i++) {
        const a = EDGE[i], b = EDGE[(i + 1) % EDGE.length], l = hyp(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.ceil(l / (lod === 2 ? 4 : 12)); let o = [-t[1], t[0]]; if (inside((a[0] + b[0]) / 2 + o[0], (a[1] + b[1]) / 2 + o[1])) o = [-o[0], -o[1]];
        for (let k = 0; k < n; k++) { const p = [a[0] + t[0] * l * k / n, a[1] + t[1] * l * k / n], q = [a[0] + t[0] * l * (k + 1) / n, a[1] + t[1] * l * (k + 1) / n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (cellOf(mx, mz) !== id) continue; const e = mx > sandX(mz) ? -0.1 : onRoad(mx, mz, 0.3) ? 0 : CURB; g.side(p, q, v => groundY(...v) - 2.4, v => groundY(...v) + e, o, groundY(mx, mz) < 1.8 ? ROCK : BANK); }
    }
}
void lin; void weights; void follow;
