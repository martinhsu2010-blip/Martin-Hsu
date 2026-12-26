// T-045: the meshes that do not move, square by square: forest floor, roads with verge and bank, junctions, the bridge, the dam,
// guardrails, posts and signs. One layout for all: 32 bytes a vertex (tokyo/arena.js). aMat = (kind, a, b, c):
//   0 floor        colour = (yellow grass, bare rock, moss, shade)
//   1 carriageway  uv = metres from the middle, along; a = lines (1 middle, 2 lanes, 4 edges), b, c = lane and edge line, 1/14 m; colour = a third
//                  of the tone of the paving
//   2 gravel       uv.x = 0 at the paving, 1 at the woods; a = 1: bank (gravel into forest floor)
//   3 paint        colour                       4 steel, stone, wood: colour; a = shine, b = grain
//   5 picture      uv on the sheet of signs     6 reflector: colour     7 light: colour
// The alpha of the colour of kinds 1 to 4: light of the lamps near by.
import { VERGE, BANK, LAKE, DAM } from './data.js';
import { along, halfAt, clamp, ss, mix, near, nearest } from './net.js';
import { land, G, BOX, groundAt, maskAt, heightOn, damLine, DAM_TOP, DECK, toShore, cityAt } from './land.js';
import { CELL, COLS, ROWS, CELLS, cellOf, boxOfCell, furniture, foot, lampLight } from './plan.js';
import { noise } from './random.js';
import { CELLS_OF as S } from './signs.js';

const hyp = Math.hypot, TAU = 2 * Math.PI;
export class Kit {
    constructor(n = 4000) { this.grow(n); this.count = 0; this.i = new Uint32Array(n * 2); this.m = 0; }
    grow(n) { const b = new ArrayBuffer(n * 32), o = this.b; if (o) new Uint8Array(b).set(new Uint8Array(o)); this.b = b; this.f = new Float32Array(b); this.c = new Int8Array(b); this.u = new Uint8Array(b); this.max = n; }
    v(p, n, u, v, c, m) { if (this.count >= this.max) this.grow(this.max * 2); const k = this.count * 8, q = k * 4, { f, c: s, u: w } = this; f[k] = p[0]; f[k + 1] = p[1]; f[k + 2] = p[2]; s[q + 12] = n[0] * 127; s[q + 13] = n[1] * 127; s[q + 14] = n[2] * 127; for (let e = 0; e < 4; e++) { w[q + 16 + e] = clamp(Math.round((c[e] ?? 0) * 255), 0, 255); w[q + 28 + e] = m[e] || 0; } f[k + 5] = u; f[k + 6] = v; return this.count++; }
    tri(a, b, c) { if (this.m + 3 > this.i.length) { const n = new Uint32Array(this.i.length * 2); n.set(this.i); this.i = n; } this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
    quad(a, b, c, d, n, col, m, uv = [0, 0, 1, 1]) { const A = this.v(a, n, uv[0], uv[1], col, m), B = this.v(b, n, uv[2], uv[1], col, m), C = this.v(c, n, uv[2], uv[3], col, m), D = this.v(d, n, uv[0], uv[3], col, m); this.tri(A, B, C); this.tri(A, C, D); }
    // Both sides of a flat piece.
    sheet(a, b, c, d, n, col, m, uv) { this.quad(a, b, c, d, n, col, m, uv); this.quad(b, a, d, c, [-n[0], -n[1], -n[2]], col, m, uv && [uv[2], uv[1], uv[0], uv[3]]); }
    // A box round o with the axes u (horizontal, unit), up and w; half sizes hu, hy, hw.
    box(o, u, hu, hy, hw, col, m, under = false) {
        const w = [-u[2], 0, u[0]], P = (a, b, c) => [o[0] + u[0] * hu * a + w[0] * hw * c, o[1] + (u[1] || 0) * hu * a + hy * b, o[2] + u[2] * hu * a + w[2] * hw * c], N = [-u[0], 0, -u[2]], M = [-w[0], 0, -w[2]];
        this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), w, col, m); this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), M, col, m); this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), u, col, m); this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), N, col, m); this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0], col, m); if (under) this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0], col, m);
    }
    pole(x, y0, y1, z, r, col, m, n = 5) { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, p = (t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; this.quad(p(b, y0), p(a, y0), p(a, y1), p(b, y1), [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], col, m); } }
    // For arena.js: vertices, then indices.
    block() { const n = this.count, out = new ArrayBuffer(n * 32 + this.m * 4); new Uint8Array(out).set(new Uint8Array(this.b, 0, n * 32)); new Uint32Array(out, n * 32).set(this.i.subarray(0, this.m)); return { n, m: this.m, data: out }; }
}
const UP = [0, 1, 0], STEEL = [0.56, 0.58, 0.59], CONCRETE = [0.60, 0.58, 0.54], WHITE = [0.86, 0.86, 0.83], YELLOW = [0.86, 0.60, 0.10];
// Light of the lamps at a point.
const lit = lampLight;

// ---- forest floor: the 4 m grid, coarser far away; below the roads, a little under the island's terrain at its rim, a skirt all round
const STEPS = [1, 2, 4];
function floor(K, id, lod) {
    const [x0, z0, x1, z1] = boxOfCell(id), s = STEPS[lod], i0 = Math.round((x0 - G.x0) / 4), j0 = Math.round((z0 - G.z0) / 4), nx = Math.round((x1 - x0) / 4), nz = Math.round((z1 - z0) / 4), w = Math.ceil(nx / s), h = Math.ceil(nz / s), id_ = new Int32Array((w + 1) * (h + 1)).fill(-1), Y = new Float32Array((w + 1) * (h + 1)); let any = false;
    const at = (i, j) => clamp(j0 + j, 0, G.nz - 1) * G.nx + clamp(i0 + i, 0, G.nx - 1);
    for (let b = 0; b <= h; b++) for (let a = 0; a <= w; a++) {
        const i = Math.min(nx, a * s), j = Math.min(nz, b * s), k = at(i, j), m = land.mask[k]; let y = land.H[k];
        if (s > 1) { let low = y, sum = 0, c = 0; for (let q = -s; q <= s; q++) for (let p = -s; p <= s; p++) { const e = land.H[at(i + p, j + q)]; if (e < low) low = e; sum += e; c++; } const x = x0 + i * 4, z = z0 + j * 4; if (near(land.net, x, z).some(n => n.d < halfAt(n.r, n.q) + VERGE + s * 4.6)) y = low; }
        if (m <= 0) y -= 0.3; else any = true; Y[b * (w + 1) + a] = y;
    }
    if (!any) return;
    const get = (a, b) => { const k = b * (w + 1) + a; if (id_[k] >= 0) return id_[k]; const i = Math.min(nx, a * s), j = Math.min(nz, b * s), x = x0 + i * 4, z = z0 + j * 4, q = at(i, j), gx = (land.H[at(i + 1, j)] - land.H[at(i - 1, j)]) / 8, gz = (land.H[at(i, j + 1)] - land.H[at(i, j - 1)]) / 8, l = 1 / hyp(gx, 1, gz); let e = 1e9; for (const n of near(land.net, x, z)) e = Math.min(e, n.d - halfAt(n.r, n.q) - VERGE); const c = cityAt(x, z), shore = toShore(x, z); void q;
        const grass = Math.max(ss((13 - e) / 12) * (0.55 + 0.45 * noise(x / 17, z / 17, 60)), ss((26 - c) / 20), 0.8 * ss((9 - shore) / 7)), rock = Math.max(ss((hyp(gx, gz) - 0.62) / 0.4), shore < 3.5 ? ss((3.5 - shore) / 2.5) : 0), moss = ss((noise(x / 27, z / 27, 61) - 0.42) / 0.3);
        return id_[k] = K.v([x, Y[k], z], [-gx * l, l, -gz * l], x, z, [grass, rock, moss, 0.62 + 0.38 * Math.max(ss((12 - e) / 11), ss((20 - c) / 16), ss((14 - shore) / 10))], [0, Math.round(lit(x, z) * 255)]); };
    const has = (a, b) => land.mask[at(Math.min(nx, a * s), Math.min(nz, b * s))] > 0;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if (!has(a, b) && !has(a + 1, b) && !has(a, b + 1) && !has(a + 1, b + 1)) continue; const p = get(a, b), q = get(a + 1, b), r = get(a + 1, b + 1), t = get(a, b + 1); K.tri(p, r, q); K.tri(p, t, r); }
    const skirt = (a, b, c, d) => { if (id_[b * (w + 1) + a] < 0 || id_[d * (w + 1) + c] < 0) return; const p = get(a, b), q = get(c, d), D = lod ? 3 : 1.5, low = k => { const f = K.f, o = k * 8, u = K.u, e = o * 4; return K.v([f[o], f[o + 1] - D, f[o + 2]], [K.c[e + 12] / 127, K.c[e + 13] / 127, K.c[e + 14] / 127], f[o], f[o + 2], [u[e + 16] / 255, u[e + 17] / 255, u[e + 18] / 255, u[e + 19] / 255], [0, u[e + 29]]); }, r = low(p), t = low(q); K.tri(p, q, t); K.tri(p, t, r); };
    for (let a = 0; a < w; a++) { skirt(a + 1, 0, a, 0); skirt(a, h, a + 1, h); } for (let b = 0; b < h; b++) { skirt(0, b, 0, b + 1); skirt(w, b + 1, w, b); }
}

// ---- roads
const BLOCK = 8, SKIP = [1, 2, 8];
// Where the lines stand at q: [flags, lane line, edge line]. At its east end the highway takes the lines of the 34 m bridge.
export function lines(r, q) {
    if (r.id === 'tokyo-in') return [7, 3.55, 7.1]; if (r.from?.half === 7.6) { const t = 1 - ss(q / r.from.over); return [q < 68 ? 7 : 5, 3.55, mix(4, 7.1, t)]; }      // four lanes from that city become two
    if (r.cls !== 'highway') { let e = r.edge; if (r.to) e = mix(Math.min(r.edge, r.to.half - 0.4), e, ss((r.len - q) / r.to.over)); if (r.from) e = mix(Math.min(r.edge, r.from.half - 0.4), e, ss(q / r.from.over)); return [5, 3.5, e]; }
    const a = r.from.half > 9 ? 1 - ss(q / r.from.over) : 0, b = 1 - ss((r.len - q) / r.to.over), t = Math.max(a, b), c = r.from.half < 9 ? 1 - ss(q / 60) : 0;      // t: width of the freeway bridge; c: the city's street
    return [7, mix(mix(3.5, 6.5, t), 3.25, c), mix(mix(7, 14, t), 6.7, c)];
}
// Colour of the paving beside its own, a third of it: that of an older road where the two meet.
export const toneAt = (r, q) => { const o = [1, 1, 1]; for (const [e, u] of [[r.from, q], [r.to, r.len - q]]) if (e?.tone) { const f = 1 - ss((u - 1) / Math.min(55, r.len * 0.44)); for (let i = 0; i < 3; i++) o[i] *= mix(1, e.tone[i], f); } return o.map(v => v / 3); };
const cuts = r => { if (r.cuts) return r.cuts; const C = []; for (const j of land.net.junctions) for (const a of j.arms) if (a.r === r) C.push(a.s > 0 ? [a.q0, a.q0 + a.mouth] : [a.q0 - a.mouth, a.q0]); if (r.id === 'highway' && land.flags.cbd) C.push([0, 9.96]); return r.cuts = C; };
let blocks = null;      // cell -> [road, first row]
function blocksOf(id) { if (!blocks) { blocks = Array.from({ length: CELLS }, () => []); for (const r of land.net.roads) for (let i = 0; i < r.n; i += BLOCK) { const m = Math.min(r.n, i + BLOCK / 2); blocks[cellOf(r.x[m], r.z[m])].push([r, i]); } } return blocks[id]; }
export const forgetGround = () => { blocks = null; };
function ribbon(K, r, i0, lod) {
    const i1 = Math.min(r.n, i0 + BLOCK), rows = new Set([i0 * r.d, i1 * r.d]); for (let i = i0; i < i1; i += SKIP[lod]) rows.add(i * r.d); const C = cuts(r), S_ = r.span ? [r.span.a, r.span.b] : []; for (const q of [...C.flat(), ...S_]) if (q > i0 * r.d && q < i1 * r.d) rows.add(q); const Q = [...rows].sort((a, b) => a - b);
    const row = q => {
        const p = along(r, q), h = halfAt(r, q), y = heightOn(r, q), u = Math.min(r.n - 1, Math.floor(q / r.d)), f = q / r.d - u, side = k => mix(land.sides[r.i][k][u], land.sides[r.i][k][u + 1], f), g = (r.y[u + 1] - r.y[u]) / r.d, l = 1 / hyp(1, g), n = [-p.tx * g * l, l, -p.tz * g * l], at = (o, yy) => [p.x + p.nx * o, yy, p.z + p.nz * o], [fl, ln, ed] = lines(r, q);
        return { q, h, y, n, at, lo: side(0), hi: side(1), m: [1, fl, Math.round(ln * 14), Math.round(ed * 14)], p, tone: toneAt(r, q) };
    };
    for (let k = 1; k < Q.length; k++) {
        const a = Q[k - 1], b = Q[k], mid = (a + b) / 2; if (b - a < 0.01) continue; const A = row(a), B = row(b), off = C.some(c => mid > c[0] && mid < c[1]), deck = r.span && mid > r.span.a && mid < r.span.b;
        if (!off) { const at = (R, o) => { const P = R.at(o, R.y); return K.v(P, R.n, o, R.q, [...R.tone, lit(P[0], P[2])], R.m); }, x = at(A, -A.h), c = at(A, 0), y = at(A, A.h), z = at(B, -B.h), d = at(B, 0), w = at(B, B.h); K.tri(x, c, d); K.tri(x, d, z); K.tri(c, y, w); K.tri(c, w, d); }
        if (deck || off) continue;
        for (const s of [-1, 1]) {
            const pt = (R, e, yy, u, kind, n) => { const P = R.at(s * (R.h + e), yy); return K.v(P, n, u, R.q, [1, 1, 1, lit(P[0], P[2])], [2, kind]); }, out = R => s < 0 ? R.lo : R.hi, slope = R => { const g = (out(R) - R.y) / BANK, l = 1 / hyp(1, g); return [-R.p.nx * s * g * l, l, -R.p.nz * s * g * l]; };
            const a0 = pt(A, 0, A.y, 0, 0, A.n), a1 = pt(A, VERGE, A.y, 1, 0, A.n), b0 = pt(B, 0, B.y, 0, 0, B.n), b1 = pt(B, VERGE, B.y, 1, 0, B.n), nA = slope(A), nB = slope(B), a2 = pt(A, VERGE, A.y, 0, 1, nA), a3 = pt(A, VERGE + BANK, out(A), 1, 1, nA), b2 = pt(B, VERGE, B.y, 0, 1, nB), b3 = pt(B, VERGE + BANK, out(B), 1, 1, nB), a4 = pt(A, VERGE + BANK + 0.3, out(A) - 1.6, 1, 1, nA), b4 = pt(B, VERGE + BANK + 0.3, out(B) - 1.6, 1, 1, nB);
            for (const [p, q, u, v] of [[a0, a1, b0, b1], [a2, a3, b2, b3], [a3, a4, b3, b4]]) if (s > 0) { K.tri(p, q, v); K.tri(p, v, u); } else { K.tri(q, p, u); K.tri(q, u, v); }
        }
    }
}
// Ears of a simple outline [x, z].
export function ears(P) {
    let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - a[1] * b[0]; } const I = P.map((_, i) => i), out = [], s = A > 0 ? 1 : -1; if (A < 0) I.reverse();
    const X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); void s; let guard = 9999;
    while (I.length > 3 && guard--) { let best = -1, bs = -1; for (let i = 0; i < I.length; i++) { const a = P[I[(i + I.length - 1) % I.length]], b = P[I[i]], c = P[I[(i + 1) % I.length]], t = X(a, b, c); if (t <= 1e-9) continue; const q = t / (hyp(a[0] - c[0], a[1] - c[1]) ** 2 + 1e-6); if (q <= bs) continue; let ok = true; for (const k of I) { const p = P[k]; if (p === a || p === b || p === c) continue; if (X(a, b, p) >= -1e-9 && X(b, c, p) >= -1e-9 && X(c, a, p) >= -1e-9) { ok = false; break; } } if (ok) { best = i; bs = q; } } if (best < 0) { best = 0; } const n = I.length; out.push(I[(best + n - 1) % n], I[best], I[(best + 1) % n]); I.splice(best, 1); }
    out.push(...I); return out;
}
function paint(K, a, b, w, y, col, lift = 0) { const u = b[0] - a[0], v = b[1] - a[1], l = hyp(u, v) || 1, n = [-v / l * w / 2, u / l * w / 2], c = [...col, lit(a[0], a[1])]; K.quad([a[0] - n[0], (y.a ?? y) + lift, a[1] - n[1]], [a[0] + n[0], (y.a ?? y) + lift, a[1] + n[1]], [b[0] + n[0], (y.b ?? y) + lift, b[1] + n[1]], [b[0] - n[0], (y.b ?? y) + lift, b[1] - n[1]], UP, c, [3]); }
const toneNear = (J, p) => { let b = null, d = 1e9; for (const a of J.arms) { const n = nearest(a.r, p[0], p[1]); if (n.d < d) { d = n.d; b = n; } } return toneAt(b.r, b.q); };
function junction(K, J, lod) {
    const I = ears(J.ring), V = J.ring.map(p => K.v([p[0], J.y, p[1]], UP, 0, 0, [...toneNear(J, p), lit(p[0], p[1])], [1, 0, 0, 0])); for (let i = 0; i < I.length; i += 3) K.tri(V[I[i]], V[I[i + 2]], V[I[i + 1]]);
    // Verge and bank round each corner.
    for (const c of J.corners) {
        const rim = [], arm = (a, side, u0, u1) => { const n = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 3)); for (let i = 0; i <= n; i++) { const u = mix(u0, u1, i / n), h = halfAt(a.r, a.q0 + a.s * u); rim.push([J.at(a, u, side * h), J.at(a, u, side * (h + VERGE)), J.at(a, u, side * (h + VERGE + BANK))]); } };
        arm(c.a, 1, c.a.mouth, c.sa); if (c.R) for (const t of c.arc.slice(1, -1)) { const p = r => [c.c[0] + Math.cos(t) * r, c.c[1] + Math.sin(t) * r]; rim.push([p(c.R), p(Math.max(0.01, c.R - VERGE)), p(Math.max(0.005, c.R - VERGE - BANK))]); } arm(c.b, -1, c.sb, c.b.mouth);
        const R = rim.map(([a, b, d]) => { const g = Math.min(J.y, groundAt(d[0], d[1])), L = [1, 1, 1, lit(a[0], a[1])]; return [K.v([a[0], J.y, a[1]], UP, 0, 0, L, [2, 0]), K.v([b[0], J.y, b[1]], UP, 1, 0, L, [2, 0]), K.v([b[0], J.y, b[1]], UP, 0, 0, L, [2, 1]), K.v([d[0], g, d[1]], UP, 1, 0, L, [2, 1])]; });
        for (let i = 1; i < R.length; i++) for (const [a, b] of [[0, 1], [2, 3]]) { K.tri(R[i - 1][a], R[i][b], R[i - 1][b]); K.tri(R[i - 1][a], R[i][a], R[i][b]); }
    }
    if (lod > 1) return;
    // Lines: the main road runs through; the others stop or give way.
    const main = J.arms.filter(a => a.through && a.r.cls === 'highway').length ? J.arms.filter(a => a.r.cls === 'highway') : J.arms.filter(a => a.through || a.pair).slice(0, 2);
    for (const a of J.arms) {
        const H = u => halfAt(a.r, a.q0 + a.s * u), [fl, ln, ed] = lines(a.r, a.q0 + a.s * a.mouth), run = (off, u0, u1, w, col, dash = 0) => { for (let u = u0; u < u1 - 0.05; u += dash ? dash * 2 : 2) { const e = Math.min(u1, u + (dash || 2)); paint(K, J.at(a, u, off), J.at(a, e, off), w, J.y, col); } };
        if (main.includes(a)) { for (const o of [-0.17, 0.17]) run(o, 0, a.mouth, 0.13, YELLOW, 0); if (fl & 2) for (const s of [-1, 1]) run(s * ln, 0, a.mouth, 0.13, WHITE, 1.5); for (const [k, s] of [[0, -1], [1, 1]]) { const c = J.corners[(J.arms.indexOf(a) + (k ? 0 : J.arms.length - 1)) % J.arms.length]; run(s * ed, 0, a.mouth, 0.13, WHITE, c.R ? 0.6 : 0); } continue; }
        // Stop line across the lane that comes in (-side), just outside the edge of the main road.
        const m = a.mouth - 0.8, stop = a.r.cls !== 'highway'; if (stop) { const at = o => J.at(a, m, o), w = main.length ? 0.5 : 0.35; paint(K, at(-0.35), at(-Math.min(H(m) - 0.6, ed)), w, J.y, WHITE); }
    }
}
// Paint on the approaches: turn arrows, the end of a lane, hatched shoulders. All of it lies on the road's own slope.
function onRoad(K, r, q, o, shape, col, k = 1) { const at = (u, v) => { const a = along(r, q + v), y = heightOn(r, q + v); return [a.x + a.nx * (o + u), y, a.z + a.nz * (o + u)]; }; for (const T of shape) { const P = T.map(([u, v]) => at(u * k, v * Math.abs(k))), V = P.map(p => K.v(p, UP, 0, 0, [...col, lit(p[0], p[2])], [3])); const X = (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]); if (X < 0) for (let i = 2; i < V.length; i++) K.tri(V[0], V[i - 1], V[i]); else for (let i = 2; i < V.length; i++) K.tri(V[0], V[i], V[i - 1]); } }
const bar = (u0, v0, u1, v1, w) => { const l = hyp(u1 - u0, v1 - v0), a = -(v1 - v0) / l * w / 2, b = (u1 - u0) / l * w / 2; return [[u0 + a, v0 + b], [u1 + a, v1 + b], [u1 - a, v1 - b], [u0 - a, v0 - b]]; };
const TURN = [bar(0, 0, 0, 2.5, 0.16), bar(0, 2.42, 0.75, 2.75, 0.18), [[0.62, 2.15], [1.45, 3.05], [0.62, 3.45]]], AHEAD = [bar(0, 0, 0, 4.2, 0.16), [[-0.42, 4.1], [0, 5.8], [0.42, 4.1]]], ASIDE = [bar(0, 0.85, 0.75, 1.45, 0.18), [[0.62, 0.85], [1.45, 1.75], [0.62, 2.15]]], MERGE = [bar(0, 0, 0.55, 2.4, 0.18), [[0.05, 2.45], [1.0, 4.1], [1.05, 2.05]]];
const mirror = T => T.map(p => p.map(([u, v]) => [-u, v])), back = T => T.map(p => p.map(([u, v]) => [-u, -v]));
function marks(K, id) {
    for (const J of land.net.junctions) for (const a of J.arms) {
        const q = u => a.q0 + a.s * u, here = u => { const p = along(a.r, q(u)); return cellOf(p.x, p.z) === id; }, turn = T => a.s > 0 ? back(T) : T;      // driving in: against s
        const forest = a.r.cls !== 'highway', lanes = forest ? [[2.0, 'both']] : [[1.75, 'left'], [5.25, 'right']];
        for (const u of [a.mouth + 9, a.mouth + 26]) { if (u + 6 > a.len || !here(u)) continue; if (a.r.span && q(u) > a.r.span.a - 5 && q(u) < a.r.span.b + 5) continue; for (const [o, k] of lanes) { const off = -a.s * o, S_ = []; const T = forest ? TURN : ASIDE; if (!forest) S_.push(...AHEAD); if (k !== 'left') S_.push(...T); if (k !== 'right') S_.push(...mirror(T)); onRoad(K, a.r, q(u), off, turn(S_), WHITE, 1); } }
    }
    const h_ = land.net.byId.highway, g_ = land.net.byId['tokyo-gate']; for (const [r, end, first] of [[h_, 1, 0], ...(h_.from.half > 9 ? [[h_, 0, 0]] : []), ...(g_.from.half === 7.6 ? [[g_, 0, 18]] : [])]) { const L = r.len;      // from three lanes to two, and back: arrows, hatching outside the edge line
        const Q = u => end ? L - u - first : u + first; for (const u of first ? [8, 26] : [8, 34, 60]) { const p = along(r, Q(u)); if (cellOf(p.x, p.z) !== id) continue; const [, , ed] = lines(r, Q(u)), T = MERGE.map(p => p.map(([a, b]) => [-a, b])); onRoad(K, r, Q(u), (end ? -1 : 1) * (ed - 1.9), end ? back(T) : T, WHITE, 1); }
        for (let u = 4; u < 100; u += 5) { const p = along(r, Q(u)); if (cellOf(p.x, p.z) !== id) continue; const h = halfAt(r, Q(u)), [, , ed] = lines(r, Q(u)); if (h - ed < 1.1) continue; for (const s of [-1, 1]) onRoad(K, r, Q(u), s * (h + ed) / 2, [bar(-(h - ed) / 2 + 0.25, -0.9, (h - ed) / 2 - 0.25, 0.9, 0.3)], WHITE, 1); }
        // The third lane fades out in long dashes.
        if (!first) for (let u = 0; u < 66; u += 9) { const a = Q(u), b = Q(u + 3), p = along(r, a); if (cellOf(p.x, p.z) !== id) continue; const e = q => { const [, l, d] = lines(r, q); return l + (d - l) * 0.5; }; for (const s of [-1, 1]) { const A = along(r, a), B = along(r, b); paint(K, [A.x + A.nx * s * e(a), A.z + A.nz * s * e(a)], [B.x + B.nx * s * e(b), B.z + B.nz * s * e(b)], 0.13, { a: heightOn(r, a), b: heightOn(r, b) }, WHITE); } }
    }
}

// ---- things beside the roads
const at3 = (r, q, o, y = 0) => { const p = along(r, q); return [p.x + p.nx * o, heightOn(r, q) + y, p.z + p.nz * o]; };
function rail(K, l, id, lod) {
    const n = Math.max(1, Math.round((l.b - l.a) / 4)), Q = Array.from({ length: n + 1 }, (_, i) => mix(l.a, l.b, i / n)), O = q => l.s * (halfAt(l.r, q) + VERGE + 0.35), W = [[0, 0.78], [0.055, 0.70], [0, 0.615], [0.055, 0.53], [0, 0.45]], c = [...STEEL, 0], m = [4, 170, 30];
    for (let i = 0; i <= n; i++) {
        const P = at3(l.r, Q[i], O(Q[i])); if (cellOf(P[0], P[2]) !== id) continue; const p = along(l.r, Q[i]);
        if (!lod) K.box([P[0] + p.nx * l.s * 0.09, P[1] + 0.05, P[2] + p.nz * l.s * 0.09], [p.tx, 0, p.tz], 0.05, 0.72, 0.07, [0.42, 0.42, 0.40, 0], [4, 60, 60]);
        if (!lod && i % 2 === 0) { const f = [-p.nx * l.s, 0, -p.nz * l.s], e = [p.tx * 0.05, 0, p.tz * 0.05], z = [P[0] + f[0] * 0.075, P[1] + 0.61, P[2] + f[2] * 0.075]; for (const d of [1]) { void d; K.sheet([z[0] - e[0], z[1] - 0.045, z[2] - e[2]], [z[0] + e[0], z[1] - 0.045, z[2] + e[2]], [z[0] + e[0], z[1] + 0.045, z[2] + e[2]], [z[0] - e[0], z[1] + 0.045, z[2] - e[2]], f, [1, 0.72, 0.2, 0], [6]); } }
        if (i === n) continue;
        // Its ends bend down into the ground.
        const y = k => (k === 0 || k === n) ? -0.62 : 0, A = Q[i], B = Q[i + 1], f = [-p.nx * l.s, 0, -p.nz * l.s], row = (q, k, w) => { const g = at3(l.r, q, O(q) - l.s * w[0] + (y(k) ? l.s * 0.5 : 0), w[1] + y(k)); return g; }, V = lod ? [W[0], W[4]] : W;
        for (let k = 1; k < V.length; k++) { const t = lod ? 0 : k % 2 ? 0.55 : -0.55, nn = [f[0] * 0.83, t, f[2] * 0.83]; K.sheet(row(A, i, V[k]), row(B, i + 1, V[k]), row(B, i + 1, V[k - 1]), row(A, i, V[k - 1]), nn, c, m); }
    }
}
// A board on two posts that faces against (tx, tz): the driver comes along it and has it on the right.
// Single-post signs have two painted faces. A metal back on either face would cover the opposite picture.
function board(K, b, w, h, y, draw, lod, posts = 1) { const u = [b.tz * -1, 0, b.tx], n = [-b.tx, 0, -b.tz], g = foot(b.x, b.z), P = (a, c, d = 0) => [b.x + u[0] * a + n[0] * d, g + y + c, b.z + u[2] * a + n[2] * d]; if (posts) for (const s of posts === 1 ? [-1, 1] : [0]) K.pole(b.x + u[0] * s * w * 0.32 - n[0] * 0.07, g - 0.5, g + y + (posts === 1 ? h - 0.08 : 0), b.z + u[2] * s * w * 0.32 - n[2] * 0.07, posts === 1 ? 0.075 : 0.04, [0.45, 0.46, 0.46, 0], [4, 90, 20], 5); if (posts === 1) K.quad(P(w / 2, 0, -0.03), P(-w / 2, 0, -0.03), P(-w / 2, h, -0.03), P(w / 2, h, -0.03), [-n[0], 0, -n[2]], [0.36, 0.37, 0.37, 0], [4, 40, 20]); draw((x0, x1, y0, y1, cell, d = 0.012) => K.quad(P(x0, y0, d), P(x1, y0, d), P(x1, y1, d), P(x0, y1, d), n, [1, 1, 1, 0], [5], [cell[0], cell[1], cell[2], cell[3]])); }
const digits = (put, text, x, y, h, brown = false) => { for (const ch of text) { const c = S.digit(ch, brown), w = h * (ch === '.' ? 0.3 : 0.6); put(x, x + w, y, y + h, c, 0.02); x += w; } return x; };
export function direction(K, b, lod) {
    const R = 0.62, h = b.rows.length * R + 0.24, w = 4.3; board(K, b, w, h, 2.15, put => { put(-w / 2, w / 2, 0, h, S.green, 0.004); if (lod > 1) return; for (const [x0, x1, y0, y1] of [[-w / 2 + 0.05, w / 2 - 0.05, 0.05, 0.085], [-w / 2 + 0.05, w / 2 - 0.05, h - 0.085, h - 0.05], [-w / 2 + 0.05, -w / 2 + 0.085, 0.05, h - 0.05], [w / 2 - 0.085, w / 2 - 0.05, 0.05, h - 0.05]]) put(x0, x1, y0, y1, S.white, 0.008);
        b.rows.forEach((r, i) => {
            const y = h - 0.12 - (i + 1) * R, brown = r.p === 'summit' || r.p === 'lake', km = r.d >= 950;
            if (brown) put(-2.065, 2.065, y, y + R, S.brown, 0.008);
            put(-2.03, -1.49, y + 0.04, y + 0.58, S.arrow(r.t, brown));
            put(-1.37, 1.11, y, y + R, S.place(r.p));
            const t = km ? (r.d / 1000).toFixed(1) : String(Math.max(50, Math.round(r.d / 50) * 50));
            digits(put, t, 1.16, y + 0.15, 0.30, brown);
            put(1.74, 2.04, y + 0.15, y + 0.37, S.unit(km, brown));
        });
    }, lod);
}
function warning(K, b) {
    const g = foot(b.x, b.z), n = [-b.tx, 0, -b.tz], radius = 0.7;
    K.pole(b.x + b.tx * 0.07, g - 0.5, g + 2.15, b.z + b.tz * 0.07, 0.04, [0.45, 0.46, 0.46, 0], [4, 90, 20], 5);
    const point = (u, v) => [b.x - b.tz * u, g + 1.9 + v, b.z + b.tx * u];
    const bottom = point(0, -radius), right = point(radius, 0), top = point(0, radius), left = point(-radius, 0);
    K.quad(bottom, left, top, right, [b.tx, 0, b.tz], [0.36, 0.37, 0.37, 0], [4, 40, 20]);
    const [u, v, U, V] = S.curve;
    // Mirror across the vertical diagonal, keeping the face winding.
    const vertex = (p, x, y) => K.v(p, n, x, y, [1, 1, 1, 0], [5]);
    const A = vertex(bottom, u, v), B = b.right ? vertex(right, U, v) : vertex(right, u, V);
    const C = vertex(top, U, V), D = b.right ? vertex(left, u, V) : vertex(left, U, v);
    K.tri(A, B, C); K.tri(A, C, D);
}
function things(K, id, lod) {
    const O = furniture(), mine = p => cellOf(p.x, p.z) === id;
    for (const l of O.rails) if (lod < 2) rail(K, l, id, lod);
    for (const b of O.boards) if (mine(b)) { if (b.rows) direction(K, b, lod); else { const w = 3.9, h = 1.7; board(K, b, w, h, 2.0, put => put(-w / 2, w / 2, 0, h, S.entry(b.entry), 0.01), lod); } }
    if (lod < 2) for (const b of O.curves) if (mine(b)) warning(K, b);
    for (const b of O.chevrons) if (mine(b) && lod < 2) for (const d of [1, -1]) { const o = { x: b.x, z: b.z, tx: b.tx * d, tz: b.tz * d }, right = b.s * d < 0; board(K, o, 0.62, 0.62, 0.95, put => put(-0.31, 0.31, 0, 0.62, right ? S.chevron : [S.chevron[2], S.chevron[1], S.chevron[0], S.chevron[3]], 0.012), lod, d > 0 ? 2 : 0); }
    if (lod < 2) for (const b of O.km) if (mine(b)) for (const d of [1, -1]) {
        const o = { x: b.x, z: b.z, tx: b.tx * d, tz: b.tz * d };
        board(K, o, 0.48, 0.78, 0.85, put => {
            put(-0.24, 0.24, 0, 0.78, S.green, 0.004);
            put(-0.22, 0.22, 0.02, 0.76, S.white, 0.008);
            put(-0.20, 0.20, 0.04, 0.74, S.green);
            put(-0.14, 0.14, 0.43, 0.65, S.unit(true), 0.02);
            digits(put, b.n.toFixed(2).replace(/0$/, ''), -0.189, 0.13, 0.20);
        }, lod, d > 0 ? 2 : 0);
    }
    if (lod < 2) for (const p of O.posts) if (mine(p)) { const a = along(p.r, p.q), y = foot(p.x, p.z); if (!p.on) { K.box([p.x, y + 0.42, p.z], [a.nx, 0, a.nz], 0.055, 0.55, 0.03, [0.88, 0.88, 0.85, 0], [4, 20, 10]); K.box([p.x, y + 0.80, p.z], [a.nx, 0, a.nz], 0.057, 0.075, 0.032, [0.06, 0.06, 0.06, 0], [4, 20, 10]); } const g = p.on ? 0.92 : 0.80; if (p.on) K.box([p.x, y + 0.86, p.z], [a.nx, 0, a.nz], 0.03, 0.12, 0.03, [0.85, 0.85, 0.82, 0], [4, 20, 10]); for (const d of [1, -1]) { const n = [a.tx * d, 0, a.tz * d], u = [a.nx * 0.032, a.nz * 0.032], e = 0.037, c = p.s * d > 0 ? [1, 0.62, 0.16, 0] : [0.95, 0.95, 0.9, 0], q = [p.x + n[0] * e, p.z + n[2] * e], k = d; K.quad([q[0] - u[0] * k, y + g - 0.06, q[1] - u[1] * k], [q[0] + u[0] * k, y + g - 0.06, q[1] + u[1] * k], [q[0] + u[0] * k, y + g + 0.06, q[1] + u[1] * k], [q[0] - u[0] * k, y + g + 0.06, q[1] - u[1] * k], n, c, [6]); } }
    for (const p of O.lamps) if (mine(p) && lod < 2) { const y = foot(p.x, p.z), h = 7.6; K.pole(p.x, y - 0.3, y + h, p.z, 0.075, [0.30, 0.31, 0.32, 0], [4, 90, 10], 6); K.pole(p.x, y - 0.1, y + 0.5, p.z, 0.15, [0.30, 0.31, 0.32, 0], [4, 60, 10], 6); K.box([p.x + p.dx * 1.0, y + h - 0.03, p.z + p.dz * 1.0], [p.dx, 0, p.dz], 1.05, 0.04, 0.04, [0.30, 0.31, 0.32, 0], [4, 90, 10], true); K.box([p.x + p.dx * 2.2, y + h - 0.02, p.z + p.dz * 2.2], [p.dx, 0, p.dz], 0.36, 0.055, 0.14, [0.34, 0.35, 0.36, 0], [4, 90, 10]); const c = [p.x + p.dx * 2.2, p.z + p.dz * 2.2], u = [p.dx * 0.3, p.dz * 0.3], w = [-p.dz * 0.11, p.dx * 0.11], Y = y + h - 0.085; K.quad([c[0] - u[0] - w[0], Y, c[1] - u[1] - w[1]], [c[0] + u[0] - w[0], Y, c[1] + u[1] - w[1]], [c[0] + u[0] + w[0], Y, c[1] + u[1] + w[1]], [c[0] - u[0] + w[0], Y, c[1] - u[1] + w[1]], [0, -1, 0], [1, 0.86, 0.62, 0], [7]); }
    // Kerbs of the last metres of a city street: they sink into the verge.
    if (lod < 2) for (const k of O.kerbs) for (let u = k.a; u < k.b; u += 4) { const q = k.Q(u), p = along(k.r, q); if (cellOf(p.x, p.z) !== id) continue; const e = Math.min(k.b, u + 4), up = v => 0.15 * (1 - ss((v - k.b * 0.45) / (k.b * 0.55))) - 0.012; for (const s of [-1, 1]) { const T = (v, o, y) => at3(k.r, k.Q(v), s * (halfAt(k.r, k.Q(v)) + o), y), A = [T(u, 0.02, -0.02), T(u, 0.05, up(u)), T(u, 0.32, up(u)), T(u, 0.34, -0.02)], B = [T(e, 0.02, -0.02), T(e, 0.05, up(e)), T(e, 0.32, up(e)), T(e, 0.34, -0.02)], g = [...CONCRETE, lit(A[0][0], A[0][2])], w = s * (k.end ? -1 : 1) > 0; for (let i = 0; i < 3; i++) { const n = i === 1 ? UP : [p.nx * s * (i ? 1 : -1), 0.2, p.nz * s * (i ? 1 : -1)]; if (w) K.quad(A[i], A[i + 1], B[i + 1], B[i], n, g, [4, 10, 120]); else K.quad(A[i + 1], A[i], B[i], B[i + 1], n, g, [4, 10, 120]); } } }
    for (const p of O.spans) { const m = along(p.r, p.q); if (cellOf(m.x, m.z) === id) bridge(K, p, lod); }
    const D = damLine(28); if (cellOf(D[14][0], D[14][1]) === id) dam(K, D, lod);
}
function bridge(K, p, lod) {
    const r = p.r, n = lod ? 4 : 12, Q = Array.from({ length: n + 1 }, (_, i) => mix(p.a, p.b, i / n)), g = [...CONCRETE, 0], dark = CONCRETE.map(v => v * 0.62), H = DECK.half + 0.35, m = [4, 10, 140];
    for (let i = 1; i <= n; i++) { const a = Q[i - 1], b = Q[i], P = (q, o, y) => at3(r, q, o, y), N = along(r, a);
        for (const s of [-1, 1]) { const o = [N.nx * s, 0, N.nz * s], f = [-o[0], 0, -o[2]], w = (A, B, C, D, nn, c, k = m) => { if (s > 0) K.quad(A, B, C, D, nn, c, k); else K.quad(B, A, D, C, nn, c, k); };
            w(P(a, s * H, -1.25), P(b, s * H, -1.25), P(b, s * H, 0.86), P(a, s * H, 0.86), o, g); w(P(b, s * 7.05, 0), P(a, s * 7.05, 0), P(a, s * 7.08, 0.86), P(b, s * 7.08, 0.86), f, g); w(P(a, s * H, 0.86), P(b, s * H, 0.86), P(b, s * 7.08, 0.86), P(a, s * 7.08, 0.86), UP, g);
            w(P(a, s * 7.06, 0.004), P(b, s * 7.06, 0.004), P(b, s * r.half, 0.004), P(a, s * r.half, 0.004), UP, g);
            if (!lod) { const pq = (a + b) / 2, t = [N.tx, (heightOn(r, b) - heightOn(r, a)) / (b - a), N.tz]; K.box(P(pq, s * 7.25, 1.20), t, (b - a) / 2, 0.035, 0.05, [...STEEL, 0], [4, 170, 20], true); K.box(P(a, s * 7.25, 1.0), [N.tx, 0, N.tz], 0.05, 0.2, 0.05, [...STEEL, 0], [4, 120, 20]); } }
        K.quad(P(a, -H, -1.25), P(a, H, -1.25), P(b, H, -1.25), P(b, -H, -1.25), [0, -1, 0], [...dark, 0], m);
        if (!lod) for (const o of [-5, -1.7, 1.7, 5]) for (const s of [-1, 1]) { const A = P(a, o + s * 0.3, -1.95), B = P(b, o + s * 0.3, -1.95), C = P(b, o + s * 0.3, -1.25), D = P(a, o + s * 0.3, -1.25), nn = [N.nx * s, 0, N.nz * s]; if (s > 0) K.quad(A, B, C, D, nn, [...dark, 0], m); else K.quad(B, A, D, C, nn, [...dark, 0], m); if (s > 0) K.quad(P(a, o - 0.3, -1.95), A, B, P(b, o - 0.3, -1.95), [0, -1, 0], [...dark, 0], m); } }
    // Abutments with wing walls along the banks.
    for (const [q, e] of [[p.a, 1], [p.b, -1]]) { const a = along(r, q), y = heightOn(r, q), W = halfAt(r, q) + VERGE + 0.4, t = [a.tx * e, 0, a.tz * e], P = (o, v, d) => [a.x + a.nx * o + t[0] * d, v, a.z + a.nz * o + t[2] * d], low = y - 12; const w = (A, B, C, D, nn, c = g) => { if (e > 0) K.quad(A, B, C, D, nn, c, m); else K.quad(B, A, D, C, nn, c, m); };
        w(P(W, low, 0.02), P(-W, low, 0.02), P(-W, y - 1.25, 0.02), P(W, y - 1.25, 0.02), t); for (const s of [-1, 1]) { w(P(s > 0 ? W : -H, y - 1.3, 0.02), P(s > 0 ? H : -W, y - 1.3, 0.02), P(s > 0 ? H : -W, y + 0.3, 0.02), P(s > 0 ? W : -H, y + 0.3, 0.02), t);
            // the wall goes on across the end of the bank
            { const u = Math.min(r.n - 1, Math.floor(q / r.d)), foot = mix(land.sides[r.i][s < 0 ? 0 : 1][u], land.sides[r.i][s < 0 ? 0 : 1][u + 1], q / r.d - u), O = halfAt(r, q) + VERGE + BANK + 0.3, I = [s * W, y + 0.3], X = [s * O, Math.min(y, foot) + 0.3], F = (p, v, d) => P(p[0], v ?? p[1], d); const c0 = s > 0 ? X : I, c1 = s > 0 ? I : X;
                w(F(c0, low, 0.02), F(c1, low, 0.02), F(c1, null, 0.02), F(c0, null, 0.02), t); w(F(c0, null, 0.02), F(c1, null, 0.02), F(c1, null, -0.4), F(c0, null, -0.4), UP); w(F(c1, low, -0.4), F(c0, low, -0.4), F(c0, null, -0.4), F(c1, null, -0.4), [-t[0], 0, -t[2]]); }
            const L = 11, nn = [a.nx * s, 0, a.nz * s], A = P(s * W, low, 0.02), B = P(s * W, low, -L), C = P(s * W, y - 4.5, -L), D = P(s * W, y + 0.3, 0.02), I = P(s * (W - 0.4), y + 0.3, 0.02), J = P(s * (W - 0.4), y - 4.5, -L), f = [-nn[0], 0, -nn[2]]; if (s * e > 0) { K.quad(B, A, D, C, nn, g, m); K.quad(C, D, I, J, UP, g, m); K.quad(P(s * (W - 0.4), low, 0.02), P(s * (W - 0.4), low, -L), J, I, f, g, m); } else { K.quad(A, B, C, D, nn, g, m); K.quad(D, C, J, I, UP, g, m); K.quad(P(s * (W - 0.4), low, -L), P(s * (W - 0.4), low, 0.02), I, J, f, g, m); } } }
}
function dam(K, D, lod) {
    const n = D.length - 1, m = [4, 10, 150], N = D.map((p, i) => { const a = D[Math.max(0, i - 1)], b = D[Math.min(n, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), T = DAM_TOP, g = [...CONCRETE, 0], P = (i, o, y) => [D[i][0] + N[i][0] * o, y, D[i][1] + N[i][1] * o]; if ((D[14][0] - LAKE.x) * N[14][0] + (D[14][1] - LAKE.z) * N[14][1] < 0) N.forEach(v => { v[0] *= -1; v[1] *= -1; });      // N: down the valley
    // out, up: which way the face looks, down the valley and upwards
    const face = (i, oa, ya, ob, yb, c, out, up) => { const A = P(i, oa, ya), B = P(i + 1, oa, ya), C = P(i + 1, ob, yb), E = P(i, ob, yb), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = (x[0] * N[i][0] + x[2] * N[i][1]) * out + x[1] * up < 0 ? -1 : 1, l = hyp(...x) || 1, nn = x.map(q => q / l * s); if (s > 0) K.quad(A, B, C, E, nn, c, m); else K.quad(B, A, E, C, nn, c, m); }, h = DAM.half, low = -6;
    for (let i = 0; i < n; i++) { const w = i % 2 ? 1 : 0.96, c = [...CONCRETE.map(v => v * w), 0];      // crest, parapets, the wet side, the stepped valley side
        face(i, h, T, -h, T, c, 0, 1); for (const s of [-1, 1]) { face(i, s * h, T, s * h, T + 0.95, c, s, 0); face(i, s * (h - 0.3), T, s * (h - 0.3), T + 0.95, c, -s, 0); face(i, s * h, T + 0.95, s * (h - 0.3), T + 0.95, c, 0, 1); } face(i, -h, T, -h - 0.8, low, c, -1, 0); if (lod) face(i, h, T, h + 9, low, c, 1, 0); else for (let k = 0; k < 5; k++) { const y0 = T - 0.8 - k * 3.4, o = h + k * 1.7; face(i, o, k ? y0 + 3.4 : T, o, y0, c, 1, 0); face(i, o, y0, o + 1.7, y0, c, 0, 1); } }
    // Spillway in the middle, with piers and a walk over it.
    if (!lod) for (let i = n / 2 - 3; i <= n / 2 + 3; i++) { const q = P(i, h + 4.2, T - 3.2); K.box(q, [N[i][0], 0, N[i][1]], 4.2, 3.6, 0.35, [...CONCRETE.map(v => v * 0.94), 0], m); }
}
export function cell(id, lod) { const K = new Kit(lod ? 3000 : 9000); for (const [r, i] of blocksOf(id)) ribbon(K, r, i, lod); for (const J of land.net.junctions) if (cellOf(J.x, J.z) === id) junction(K, J, lod); floor(K, id, lod);      // the paving first: it hides the ground under it
    if (lod < 2) marks(K, id); things(K, id, lod); return K.block(); }
export { ROWS, COLS };

// ---- the reservoir: a fan of rings, finer at the shore; uv = (metres to the shore, depth)
export function lake() { const K = new Kit(3000), n = 96, R = [0, 0.35, 0.62, 0.82, 0.92, 0.97, 1.0, 1.035], id = []; for (const [i, f] of R.entries()) { id.push([]); for (let k = 0; k <= n; k++) { const a = k / n * TAU, x = LAKE.x + LAKE.rx * f * Math.cos(a), z = LAKE.z + LAKE.rz * f * Math.sin(a); id[i].push(K.v([x, LAKE.level, z], UP, Math.max(0, -toShore(x, z)), Math.max(0, LAKE.level - groundAt(x, z)), [1, 1, 1, 1], [0])); } } for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) { K.tri(id[i - 1][k], id[i][k + 1], id[i][k]); if (i > 1) K.tri(id[i - 1][k], id[i - 1][k + 1], id[i][k + 1]); } return K.block(); }
