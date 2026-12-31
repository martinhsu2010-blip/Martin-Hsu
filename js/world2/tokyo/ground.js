// T-039: the ground of the city, square by square: carriageways with their markings, kerbs, pavements, plots, the canal with
// its walls and bridges, the quay. Every point is covered exactly once, so nothing flickers from afar.
import { SQUARE, LOOP } from './data.js';
import { streets, along, halfAt, junctions, ROADS, WALKWAYS, roadHash, walkHash, onRoad, onWalk, canal, canalAt, WATER, CURB, areaOf, bounds, inRing } from './net.js';
import { EDGE, SEA, plane, inside, toQuay, linkY, linkEnds, WEIR, FLIGHTS, PIER, STEPS } from './land.js';
import { Kit, tile, light, shine, road, decal, mapped, detail, part, L, triangulate, lin } from './geo.js';
import { CUT } from './paint.js';
import { bright, weights, noise } from './plan.js';

const hyp = Math.hypot, EB = bounds(EDGE);
export const CELL = 64, X0 = Math.floor(EB[0] / CELL), Z0 = Math.floor(EB[1] / CELL), NX = Math.ceil(EB[2] / CELL) - X0, NZ = Math.ceil(EB[3] / CELL) - Z0, CELLS = NX * NZ;
export const cellOf = (x, z) => { const i = Math.floor(x / CELL) - X0, j = Math.floor(z / CELL) - Z0; return Math.max(0, Math.min(NX - 1, i)) + NX * Math.max(0, Math.min(NZ - 1, j)); };
export const boxOf = id => { const x = (id % NX + X0) * CELL, z = (Math.floor(id / NX) + Z0) * CELL; return [x, z, x + CELL, z + CELL]; };
// ---- convex polygons: what of P lies in C, and the pieces of it outside
const cut = (P, ax, az, bx, bz, keep) => { const out = [], dx = bx - ax, dz = bz - az, s = p => ((p[1] - az) * dx - (p[0] - ax) * dz) * keep; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = s(p), b = s(q); if (a >= 0) out.push(p); if (a > 0 && b < 0 || a < 0 && b > 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out.length > 2 && Math.abs(areaOf(out)) > 0.02 ? out : null; };
function split(P, C) { let inn = P; const out = [], k = areaOf(C) > 0 ? 1 : -1; for (let i = 0; i < C.length && inn; i++) { const a = C[i], b = C[(i + 1) % C.length], o = cut(inn, a[0], a[1], b[0], b[1], -k); if (o) out.push(o); inn = cut(inn, a[0], a[1], b[0], b[1], k); } return [inn, inn ? out : [P]]; }
function carve(list, C) { const inn = [], out = [], B = bounds(C); for (const P of list) { const b = bounds(P); if (b[0] >= B[2] || b[2] <= B[0] || b[1] >= B[3] || b[3] <= B[1]) { out.push(P); continue; } const [i, o] = split(P, C); if (i) { inn.push(i); out.push(...o); } else out.push(P); } return [inn, out]; }
const canalQuad = (i, w) => { const a = canal.p[i], b = canal.p[i + 1], u = canal.N[i], v = canal.N[i + 1]; return [[a[0] + u[0] * w, a[1] + u[1] * w], [b[0] + v[0] * w, b[1] + v[1] * w], [b[0] - v[0] * w, b[1] - v[1] * w], [a[0] - u[0] * w, a[1] - u[1] * w]]; };
let CHAN = null, EDGES = null;
const store = new Map();
// The exact pieces of one square: { road, walk, prom, plot }.
export function pieces(id) {
    if (store.has(id)) return store.get(id);
    CHAN ||= canal.T.map((_, i) => ({ chan: canalQuad(i, WATER.half), prom: canalQuad(i, WATER.walk) })); if (!EDGES) { const { P, T } = triangulate(EDGE); EDGES = []; for (let k = 0; k < T.length; k += 3) EDGES.push([P[T[k]], P[T[k + 1]], P[T[k + 2]]]); }
    const [x0, z0, x1, z1] = boxOf(id), Q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; let rest = [];
    const cross = EDGE.some((a, i) => { const b = EDGE[(i + 1) % EDGE.length]; return Math.max(a[0], b[0]) > x0 && Math.min(a[0], b[0]) < x1 && Math.max(a[1], b[1]) > z0 && Math.min(a[1], b[1]) < z1; });
    if (!cross) { if (inside((x0 + x1) / 2, (z0 + z1) / 2)) rest = [Q]; } else for (const t of EDGES) { const [i] = split(Q, t); if (i) rest.push(i); }
    const road = []; for (const k of roadHash.in(x0, z0, x1, z1)) { if (!rest.length) break; const [i, o] = carve(rest, ROADS[k]); road.push(...i); rest = o; }
    const walk = []; for (const k of walkHash.in(x0, z0, x1, z1)) { if (!rest.length) break; const [i, o] = carve(rest, WALKWAYS[k]); walk.push(...i); rest = o; }
    const prom = []; for (const { chan, prom: p } of CHAN) { const b = bounds(p); if (b[0] > x1 || b[2] < x0 || b[1] > z1 || b[3] < z0) continue; rest = carve(rest, chan)[1]; for (let k = prom.length - 1; k >= 0; k--) { const [i, o] = carve([prom[k]], chan); if (i.length) prom.splice(k, 1, ...o); } const [i, o] = carve(rest, p); prom.push(...i); rest = o; }
    const r = { walk, prom, plot: rest }; store.set(id, r); return r;
}
export const forget = () => { store.clear(); RIB = null; };

// ---- ribbons of the streets with their markings, in the square of their middle
let RIB = null;
const at = (s, q, o) => { const i = along(s, q).i, k = Math.abs(q - s.S[i]) < 1e-6 ? i : Math.abs(q - s.S[i + 1]) < 1e-6 ? i + 1 : -1; if (k >= 0) return [s.p[k][0] + s.N[k][0] * o, s.p[k][1] + s.N[k][1] * o]; const a = along(s, q); return [a.x + a.nx * o, a.z + a.nz * o]; };
export const zebras = [];      // { s, q, w }: middle of a crossing, for signals and lowered kerbs
function ribbons() {
    if (RIB) return RIB; RIB = new Map(); zebras.length = 0;
    const put = (x, z, v) => { const k = cellOf(x, z); (RIB.get(k) || RIB.set(k, []).get(k)).push(v); };
    for (const s of streets) {
        const base = s.half > 6 ? 2 : s.half >= 3.2 ? 1 : 3, zones = [];      // [from, to, marks]
        for (const { j, a, b, q } of s.at) { zones.push([a, b, 0]); const big = j.big > 6 || hyp(j.x - SQUARE[0], j.z - SQUARE[1]) < 25, w = hyp(j.x - SQUARE[0], j.z - SQUARE[1]) < 25 ? 6 : s.half > 6 ? 4 : 3; if (!big) continue; for (const d of [-1, 1]) { const e = d < 0 ? a : b; if (d < 0 ? a < w + 7 : s.len - b < w + 7) continue; const f = e + d * 0.6, g = f + d * w, h = g + d * 1.4; zones.push([Math.min(f, g), Math.max(f, g), 4]); zones.push([Math.min(h, h + d * 0.45), Math.max(h, h + d * 0.45), 5]); zones.push([Math.min(e, h), Math.max(e, h), 7]); zebras.push({ s, q: (f + g) / 2, w, j, d, stop: h + d * 0.4 }); } }
        const cuts = [0, s.len, ...s.S]; for (const z of zones) cuts.push(Math.max(0, z[0]), Math.min(s.len, z[1])); cuts.sort((a, b) => a - b);
        const Q = [0]; for (const c of cuts) { const l = Q.at(-1); if (c - l < 0.04) { if (s.S.includes(c)) Q[Q.length - 1] = c; continue; } const n = Math.ceil((c - l) / (s.k === 'link' ? 5 : 40)); for (let k = 1; k <= n; k++) Q.push(l + (c - l) * k / n); }
        const link = s.k === 'link' ? linkEnds()?.get(s.id) : null;
        for (let k = 1; k < Q.length; k++) {
            const a = Q[k - 1], b = Q[k], m = (a + b) / 2, z = zones.filter(v => m > v[0] && m < v[1]), mark = z.some(v => v[2] === 0) ? 0 : z.length ? z[0][2] : base, ha = halfAt(s, a), hb = halfAt(s, b), c = along(s, m), out = link && m < link.q;
            put(c.x, c.z, { P: [at(s, a, ha), at(s, b, hb), at(s, b, -hb), at(s, a, -ha)], uv: (h => [[h, a], [h, b], [-h, b], [-h, a]])((ha + hb) / 2), mark, half: (ha + hb) / 2, y: out ? [linkY(s, a), linkY(s, b)] : null, s, a, b, neon: out ? 0 : bright(c.x, c.z), out, bare: link?.bare });
        }
    }
    for (const j of junctions) for (const c of j.corners) { const m = c.arc[2]; put(m[0], m[1], { P: c.fan, fan: true, mark: 0, half: 4, y: null, neon: bright(...m), uv: null }); }
    return RIB;
}
export const crossings = () => { ribbons(); return zebras; };

const STONE = tile(L.STONE, 0xbdb8ad, 30), COPE = tile(L.PLASTER, 0xb9b5aa, 30), KERB = tile(L.PLASTER, 0xb4b2ac, 24), RAIL = 0x39404a;
export const cutOut = (n, c, glow = 0, sway = 0) => ({ l: L.CUT, k: 1, t: sway, p: glow, c: typeof c === 'number' ? lin(c) : c });
export const cutUv = (n, times = 1) => { const [a, b, c, d] = part(n & 1, n >> 1, 2, 4, 0.004); void times; return [a, b, c, d]; };
// Row of cut-out panels between two points, on the leaf mesh.
export function fence(leaf, a, b, y, h, n, c, y1 = y) { const l = hyp(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / (h * 2))), uv = cutUv(n), m = cutOut(n, c); for (let i = 0; i < k; i++) { const s = i / k, t = (i + 1) / k, p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u = y + (y1 - y) * s, v = y + (y1 - y) * t; leaf.quad([p[0], u, p[1]], [q[0], v, q[1]], [q[0], v + h, q[1]], [p[0], u + h, p[1]], m, uv); } }

export function ground(g, leaf, id, near, plan) {
    const [x0, z0, x1, z1] = boxOf(id), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = weights(cx, cz), glow = Math.round(255 * 0.5 * bright(cx, cz)), p = pieces(id), Y = (x, z) => plane(x, z) + CURB, R = ribbons().get(id) || [];
    const plot = W.edge > 1.05 ? tile(L.GRASS, 0xdcc0a0, 46) : W.hutong > 0.45 ? tile(L.BRICK, 0xb4b0a8, 22, 1, glow) : noise(cx, cz, 1) < 0.5 ? tile(L.CONCRETE, 0xa8a69f, 60, 1, glow) : tile(L.PAVING, 0xa9a59b, 40, 1, glow);
    const walk = W.finance > 0.5 ? tile(L.PLAZA, 0xd2cfc8, 48, 1, glow) : W.hutong > 0.5 ? tile(L.PAVING, 0xb7b2a6, 34, 1, glow) : tile(L.PAVING, 0xc4c0b6, 30, 1, glow);
    let rest = p.plot;
    // Where the ground is grass a shop still stands on its own paving, up to the pavement.
    if (W.edge > 1.05) for (const h of plan.houses) { if (h.f === 'low' || Math.abs(h.x - cx) > 62 || Math.abs(h.z - cz) > 62) continue; const s = Math.sin(h.ry), c = Math.cos(h.ry), w = h.w / 2 + 0.7, P = [[-w, -1], [w, -1], [w, 4.2], [-w, 4.2]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]), [i, o] = carve(rest, areaOf(P) < 0 ? P : P.reverse()); for (const q of i) g.poly(q, Y, tile(L.PAVING, 0xb8b2a4, 38, 1, glow)); rest = o; }
    for (const P of rest) g.poly(P, Y, plot); for (const P of p.walk) g.poly(P, Y, walk); for (const P of p.prom) g.poly(P, Y, tile(L.PAVING, 0xd8c9b4, 36, 1, 70));
    for (const r of R) { const m = road(r.mark, r.half); m.t = Math.round(255 * r.neon); if (r.fan) { const n = r.P.length; for (let i = 1; i < n - 1; i++) g.poly([r.P[0], r.P[i], r.P[i + 1]], plane, m); continue; } const [ya, yb] = r.y || [], P = r.P, h = r.y ? [ya, yb, yb, ya] : P.map(q => plane(...q)), v = P.map((q, i) => [q[0], h[i], q[1]]); g.quad(v[0], v[1], v[2], v[3], m, r.uv);
        if (r.out && !r.bare) for (const k of [0, 1]) { const a = v[k ? 3 : 0], b = v[k ? 2 : 1], c = along(r.s, (r.a + r.b) / 2), d = k ? -1 : 1, o = [c.nx * d, c.nz * d], e = (q, w, f) => [q[0] + o[0] * w, q[1] - f, q[2] + o[1] * w], A = e(a, 1.1, 0.06), B = e(b, 1.1, 0.06), m2 = tile(L.GRAVEL, 0xb0a896, 30); if (k) { g.quad(b, a, A, B, m2); g.quad(B, A, e(a, 2.4, 1.3), e(b, 2.4, 1.3), tile(L.GRASS, 0xdcc0a0, 46)); } else { g.quad(a, b, B, A, m2); g.quad(A, B, e(b, 2.4, 1.3), e(a, 2.4, 1.3), tile(L.GRASS, 0xdcc0a0, 46)); } } }
    for (const j of junctions) if (hyp(j.x - SQUARE[0], j.z - SQUARE[1]) < 22 && cellOf(j.x, j.z) === id) scramble(g, j);
    rim(g, leaf, id, near); water(g, leaf, id, near);
    if (near) { kerbs(g, R, W); }
}
// The crossing where everybody walks at once: two broad diagonals.
function scramble(g, j) {
    const C = j.corners.map(c => c.arc[2]); if (C.length < 4) return; let up = 0.02;
    for (const [a, b] of [[0, 2], [1, 3]]) { const A = C[a], B = C[b], l = hyp(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-t[1] * 2.6, t[0] * 2.6], y = (x, z) => plane(x, z) + up; const P = [[A[0] + n[0] + t[0], A[1] + n[1] + t[1]], [B[0] + n[0] - t[0], B[1] + n[1] - t[1]], [B[0] - n[0] - t[0], B[1] - n[1] - t[1]], [A[0] - n[0] + t[0], A[1] - n[1] + t[1]]]; for (let k = 0, m = Math.floor((l - 2) / 0.95); k < m; k += 2) { const q = [1 + k * 0.95, 1.47 + k * 0.95]; g.poly([[q[0], 1], [q[1], 1], [q[1], -1], [q[0], -1]].map(([u, v]) => [A[0] + t[0] * u + n[0] * v, A[1] + t[1] * u + n[1] * v]), y, decal()); } void P; up += 0.008; }
}
// Kerb stones wherever a carriageway ends at a pavement; lowered at the crossings, with the yellow guiding strip.
function kerbs(g, R, W) {
    const stone = (a, b, o) => { const m = [(a[0] + b[0]) / 2 + o[0] * 0.2, (a[1] + b[1]) / 2 + o[1] * 0.2]; if (onRoad(m[0], m[1])) return; const A = [a[0] + o[0] * 0.24, a[1] + o[1] * 0.24], B = [b[0] + o[0] * 0.24, b[1] + o[1] * 0.24]; g.side(a, b, plane(...a) - 0.03, plane(...a) + CURB + 0.012, [-o[0], -o[1]], KERB); g.poly([a, b, B, A], (x, z) => plane(x, z) + CURB + 0.012, KERB); };
    for (const r of R) {
        if (r.out) continue;
        if (r.fan) { const o = r.P; for (let i = 1; i < o.length - 1; i++) { const a = o[i], b = o[i + 1], n = [b[1] - a[1], a[0] - b[0]], l = hyp(...n), s = (o[0][0] - a[0]) * n[0] + (o[0][1] - a[1]) * n[1] > 0 ? -1 : 1; stone(a, b, [n[0] / l * s, n[1] / l * s]); } continue; }
        const n = Math.max(1, Math.ceil((r.b - r.a) / (r.mark === 0 ? 1.2 : 20))); for (let i = 0; i < n; i++) { const a = r.a + (r.b - r.a) * i / n, b = r.a + (r.b - r.a) * (i + 1) / n, c = along(r.s, (a + b) / 2); for (const d of [1, -1]) stone(at(r.s, a, d * halfAt(r.s, a)), at(r.s, b, d * halfAt(r.s, b)), [c.nx * d, c.nz * d]); }
        if (r.mark === 4) for (const d of [1, -1]) { const h = halfAt(r.s, r.a) + 0.55; g.poly([at(r.s, r.a, d * h), at(r.s, r.b, d * h), at(r.s, r.b, d * (h + 0.6)), at(r.s, r.a, d * (h + 0.6))], (x, z) => plane(x, z) + CURB + 0.014, tile(L.PAVING, 0xe0b23a, 10)); }
        // Manholes and gullies.
        if (r.mark > 0 && r.mark < 4 && r.b - r.a > 14) { const q = r.a + (r.b - r.a) * (0.3 + 0.4 * noise(r.a, r.s.i, 2)), c = along(r.s, q), o = halfAt(r.s, q) * (noise(r.a, r.s.i, 3) < 0.5 ? 0.45 : -0.4), x = c.x + c.nx * o, z = c.z + c.nz * o, e = 0.42; g.push(x, plane(x, z) + 0.012, z, Math.atan2(c.tx, c.tz)); g.top(-e, e, -e, e, 0, { ...mapped(L.DETAIL, 0x8d8f92), k: 1 }, detail('HATCH')); g.pop(); }
    }
    void W;
}
// The border of the city: a bank towards the country, a quay towards the sea.
function rim(g, leaf, id, near) {
    for (let i = 0; i < EDGE.length; i++) {
        const a = EDGE[i], b = EDGE[(i + 1) % EDGE.length], l = hyp(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], sea = i >= SEA[0] && i < SEA[1], n = Math.ceil(l / 12); let o = [-t[1], t[0]]; if (inside((a[0] + b[0]) / 2 + o[0], (a[1] + b[1]) / 2 + o[1])) o = [-o[0], -o[1]];
        for (let k = 0; k < n; k++) {
            const p = [a[0] + t[0] * l * k / n, a[1] + t[1] * l * k / n], q = [a[0] + t[0] * l * (k + 1) / n, a[1] + t[1] * l * (k + 1) / n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (cellOf(mx, mz) !== id) continue;
            const c = canalAt(mx, mz), wet = c && c.e < WATER.half + 1; if (!sea) { if (!wet) g.side(p, q, v => plane(...v) - 1.4, v => plane(...v) + CURB, o, tile(L.STONE, 0xa8a498, 30)); continue; }
            if (wet) continue;
            g.side(p, q, -4, v => plane(...v) + CURB, o, STONE); const e = 0.55, P = [p, q, [q[0] - o[0] * e, q[1] - o[1] * e], [p[0] - o[0] * e, p[1] - o[1] * e]], y = (x, z) => plane(x, z) + CURB + 0.16; g.poly(P, y, COPE); g.side(P[3], P[2], v => plane(...v) + CURB, v => y(...v), [-o[0], -o[1]], COPE); g.side(p, q, v => plane(...v) + CURB, v => y(...v), o, COPE);
            if (near && !gap(mx, mz)) { const f = 0.3, A = [p[0] - o[0] * f, p[1] - o[1] * f], B = [q[0] - o[0] * f, q[1] - o[1] * f]; fence(leaf, A, B, plane(...A) + CURB + 0.16, 0.95, CUT.BARS, RAIL); g.rod([A[0], plane(...A) + CURB + 1.13, A[1]], [B[0], plane(...B) + CURB + 1.13, B[1]], 0.035, shine(0xb8c0c4, 60)); if (k % 2 === 0) { g.block(A[0] - 0.22, A[0] + 0.22, plane(...A) + CURB + 0.1, plane(...A) + CURB + 0.6, A[1] - 0.22, A[1] + 0.22, tile(L.PLASTER, 0x32363a, 30)); } }
        }
    }
    for (const f of FLIGHTS) if (cellOf(f.x, f.z) === id) {      // steps out of the water
        const n = near ? 14 : 5, m = tile(L.STONE, 0xc6c0b4, 24); for (let i = 0; i < n; i++) { const y = f.y1 + (f.y0 - f.y1) * (i + 1) / n, a = 0.6 + (f.len - 0.6) * i / n, b = 0.6 + (f.len - 0.6) * (i + 1) / n, P = (u, v) => [f.x + f.t[0] * u + f.n[0] * v, f.z + f.t[1] * u + f.n[1] * v]; g.poly([P(a, 0), P(b, 0), P(b, f.w), P(a, f.w)], y, m); g.side(P(a, 0), P(a, f.w), y - 0.02, y - (f.y0 - f.y1) / n, f.t, m); g.side(P(a, f.w), P(b, f.w), -4, y, f.n, m); }
        { const P = (u, v) => [f.x + f.t[0] * u + f.n[0] * v, f.z + f.t[1] * u + f.n[1] * v]; g.poly([P(0, 0), P(0.6, 0), P(0.6, f.w), P(0, f.w)], f.y1, m); g.side(P(0, f.w), P(0.6, f.w), -4, f.y1, f.n, m); g.side(P(0, 0), P(0, f.w), -4, f.y1, [-f.t[0], -f.t[1]], m); }
    }
}
// Where a railing leaves room: at the steps into the water, at the pier.
export const gap = (x, z) => FLIGHTS.some(f => { const u = (x - f.x) * f.t[0] + (z - f.z) * f.t[1], v = (x - f.x) * f.n[0] + (z - f.z) * f.n[1]; return u > -1.5 && u < 3.5 && Math.abs(v) < 2.5; }) || hyp(x - PIER.a[0], z - PIER.a[1]) < 9;
// Bridges: where a street crosses the canal. { s, q0, q1 } from bank to bank.
export const BRIDGES = [];
for (const s of streets) { let from = -1; for (let q = 0; q <= s.len; q += 0.5) { const a = along(s, q), c = canalAt(a.x, a.z), on = c && c.e < WATER.half + 1.2 && inside(a.x, a.z) && c.q < WEIR + 20; if (on && from < 0) from = q; if (!on && from >= 0) { BRIDGES.push({ s, q0: from, q1: q }); from = -1; } } }
const Qs = []; for (let q = 0; q < WEIR;) { const e = canal.S.find(v => v > q + 0.01) ?? canal.len, n = Math.min(WEIR, e - q > 13 ? q + 12 : e); Qs.push([q, n]); q = n; }
export const canalAtQ = (q, o) => at(canal, q, o);
export const SECTIONS = Qs;
function water(g, leaf, id, near) {
    for (const [a, b] of Qs) {
        const c = along(canal, (a + b) / 2); if (cellOf(c.x, c.z) !== id || !inside(c.x, c.z)) continue;
        for (const d of [1, -1]) {
            const A = at(canal, a, d * WATER.half), B = at(canal, b, d * WATER.half), o = [-c.nx * d, -c.nz * d]; { const n = Math.max(1, Math.round((b - a) / 1.5)); let from = 0, low = null; const under = t => { const p = [A[0] + (B[0] - A[0]) * t - o[0] * 0.2, A[1] + (B[1] - A[1]) * t - o[1] * 0.2]; return onRoad(...p) || onWalk(...p); }, at2 = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], close = t => { if (t > from) g.side(at2(from), at2(t), WATER.bed - 0.4, v => plane(...v) + (low ? -0.12 : CURB), o, STONE); from = t; }; for (let k = 0; k < n; k++) { const u = under(k / n) || under((k + 0.5) / n) || under((k + 1) / n); if (low !== null && u !== low) close(k / n); low = u; } close(1); }
            const m = [(A[0] + B[0]) / 2 - o[0] * 0.3, (A[1] + B[1]) / 2 - o[1] * 0.3]; if (onWalk(...m)) continue;
            const e = 0.5, y = (x, z) => plane(x, z) + CURB + 0.14, C = [A[0] - o[0] * e, A[1] - o[1] * e], D = [B[0] - o[0] * e, B[1] - o[1] * e]; g.poly([A, B, D, C], y, COPE); g.side(C, D, v => plane(...v) + CURB, v => y(...v), [-o[0], -o[1]], COPE); g.side(A, B, v => plane(...v) + CURB, v => y(...v), o, COPE);
            if (near) { const n = Math.max(1, Math.round((b - a) / 2)); for (let k = 0; k < n; k++) { const P = [0, 1].map(i => { const t = (k + i) / n; return [A[0] + (B[0] - A[0]) * t - o[0] * 0.25, A[1] + (B[1] - A[1]) * t - o[1] * 0.25]; }); if (gap(...P[0]) || onWalk(...P[0]) || onWalk(...P[1])) continue; fence(leaf, P[0], P[1], plane(...P[0]) + CURB + 0.14, 0.9, CUT.FRET, 0x6e3a30); g.block(P[0][0] - 0.07, P[0][0] + 0.07, plane(...P[0]) + CURB, plane(...P[0]) + CURB + 1.18, P[0][1] - 0.07, P[0][1] + 0.07, tile(L.PLASTER, 0x5e3028, 30), 'frblt'); } }
        }
    }
    { const w = along(canal, WEIR); if (cellOf(w.x, w.z) === id) { const A = at(canal, WEIR, WATER.half), B = at(canal, WEIR, -WATER.half); g.side(A, B, -3.6, WATER.level - 0.05, [w.tx, w.tz], STONE); for (const d of [1, -1]) { let p = at(canal, WEIR, d * WATER.half); for (let q = WEIR + 6; q <= canal.len + 1; q += 6) { const n = at(canal, Math.min(q, canal.len), d * WATER.half); if (inside((p[0] + n[0]) / 2 + w.nx * d, (p[1] + n[1]) / 2 + w.nz * d)) g.side(p, n, -4, v => plane(...v) + CURB, [-w.nx * d, -w.nz * d], STONE); p = n; } } } }
    { const w = along(canal, 0); if (cellOf(w.x, w.z) === id) { g.side(at(canal, 0, WATER.half), at(canal, 0, -WATER.half), WATER.bed - 0.4, v => plane(...v) + CURB, [w.tx, w.tz], STONE); } }
    for (const { s, q0, q1 } of BRIDGES) {
        const c = along(s, (q0 + q1) / 2); if (cellOf(c.x, c.z) !== id) continue; const o = halfAt(s, q0) + s.walk, n = Math.max(2, Math.ceil((q1 - q0) / 5)), old = weights(c.x, c.z).hutong > 0.3, m = old ? tile(L.STONE, 0xcfcabf, 26) : tile(L.CONCRETE, 0xc9c6be, 40);
        for (let k = 0; k < n; k++) { const a = q0 + (q1 - q0) * k / n, b = q0 + (q1 - q0) * (k + 1) / n, P = [at(s, a, o), at(s, b, o), at(s, b, -o), at(s, a, -o)], low = t => 0.45 + 0.75 * (2 * t - 1) ** 4, y0 = p => plane(...p) - low(k / n), y1 = p => plane(...p) - low((k + 1) / n);
            { const [A, B, D, E] = P, u = (p, y) => [p[0], y(p), p[1]]; g.quad(u(E, y0), u(D, y1), u(B, y1), u(A, y0), m); g.quad(u(A, y0), u(B, y1), u(D, y1), u(E, y0), m); }
            for (const d of [1, -1]) { const A = d > 0 ? P[0] : P[3], B = d > 0 ? P[1] : P[2], r = [c.nx * d, c.nz * d]; g.side(A, B, v => plane(...v) - (v === A ? low(k / n) : low((k + 1) / n)), v => plane(...v) + CURB, r, m);
                // Parapet: posts and a hand rail, or stone slabs in the old streets.
                const I = [-r[0] * 0.32, -r[1] * 0.32], A2 = [A[0] + I[0], A[1] + I[1]], B2 = [B[0] + I[0], B[1] + I[1]], h = old ? 0.9 : 0.5, y = p => plane(...p) + CURB; g.side(A, B, y, v => y(v) + h, r, m); g.side(A2, B2, y, v => y(v) + h, [-r[0], -r[1]], m); g.poly([A, B, B2, A2], (x, z) => plane(x, z) + CURB + h, m);
                if (near) { const e = [A[0] + I[0] / 2, A[1] + I[1] / 2], f = [B[0] + I[0] / 2, B[1] + I[1] / 2]; g.block(e[0] - 0.2, e[0] + 0.2, y(e), y(e) + 1.25, e[1] - 0.2, e[1] + 0.2, m); if (!old) { g.rod([e[0], y(e) + 1.02, e[1]], [f[0], y(f) + 1.02, f[1]], 0.05, shine(0xc4ccd0, 90)); g.rod([e[0], y(e) + 0.76, e[1]], [f[0], y(f) + 0.76, f[1]], 0.03, shine(0xc4ccd0, 90)); } else g.block(e[0] - 0.14, e[0] + 0.14, y(e) + 1.25, y(e) + 1.5, e[1] - 0.14, e[1] + 0.14, tile(L.PLASTER, 0xd8d2c4, 20)); if (k % 2 === 1) g.block(e[0] - 0.13, e[0] + 0.13, y(e) + 1.25, y(e) + 1.56, e[1] - 0.13, e[1] + 0.13, light(0xffc98a, 45)); } }
        }
    }
}
void toQuay; void LOOP; void inRing; void STEPS;
