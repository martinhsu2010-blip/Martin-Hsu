// T-057: vertices and faces in the layout of ../tokyo/arena.js (32 bytes: place, normal, colour, uv, aMat), and the solid things
// beside the road: rails, posts, boards, benches, lamps, piers, the red arch. kinds: see ground.js.
import { clamp } from './land.js';

const hyp = Math.hypot, TAU = 2 * Math.PI;
export class Kit {
    constructor(n = 4000) { this.grow(n); this.count = 0; this.i = new Uint32Array(n * 2); this.m = 0; }
    grow(n) { const b = new ArrayBuffer(n * 32), o = this.b; if (o) new Uint8Array(b).set(new Uint8Array(o)); this.b = b; this.f = new Float32Array(b); this.c = new Int8Array(b); this.u = new Uint8Array(b); this.max = n; }
    v(p, n, u, v, c, m) { if (this.count >= this.max) this.grow(this.max * 2); const k = this.count * 8, q = k * 4, { f, c: s, u: w } = this; f[k] = p[0]; f[k + 1] = p[1]; f[k + 2] = p[2]; s[q + 12] = n[0] * 127; s[q + 13] = n[1] * 127; s[q + 14] = n[2] * 127; for (let e = 0; e < 4; e++) { w[q + 16 + e] = clamp(Math.round((c[e] ?? 0) * 255), 0, 255); w[q + 28 + e] = m[e] || 0; } f[k + 5] = u; f[k + 6] = v; return this.count++; }
    tri(a, b, c) { if (this.m + 3 > this.i.length) { const n = new Uint32Array(this.i.length * 2); n.set(this.i); this.i = n; } this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
    quad(a, b, c, d, n, col, m, uv = [0, 0, 1, 1]) { const A = this.v(a, n, uv[0], uv[1], col, m), B = this.v(b, n, uv[2], uv[1], col, m), C = this.v(c, n, uv[2], uv[3], col, m), D = this.v(d, n, uv[0], uv[3], col, m); this.tri(A, B, C); this.tri(A, C, D); }
    sheet(a, b, c, d, n, col, m) { this.quad(a, b, c, d, n, col, m); this.quad(b, a, d, c, [-n[0], -n[1], -n[2]], col, m); }
    // A bar from a to b, hw wide to the side and hy up; all four sides, and the ends if wanted.
    bar(a, b, hw, hy, col, m, ends = false) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...u) || 1, h = hyp(u[0], u[2]), t = u.map(v => v / l), s = h > 1e-3 ? [-u[2] / h, 0, u[0] / h] : [1, 0, 0], n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], up = n[1] < 0 || h < 1e-3 && n[2] > 0 ? n.map(v => -v) : n, P = (e, i, j) => [0, 1, 2].map(k => e[k] + s[k] * hw * i + up[k] * hy * j), F = (i0, j0, i1, j1, q) => this.face(P(a, i0, j0), P(b, i0, j0), P(b, i1, j1), P(a, i1, j1), q, col, m);
        F(-1, 1, 1, 1, up); F(-1, -1, 1, -1, up.map(v => -v)); F(1, -1, 1, 1, s); F(-1, -1, -1, 1, s.map(v => -v));
        if (ends) for (const [e, k] of [[a, -1], [b, 1]]) this.face(P(e, -1, -1), P(e, 1, -1), P(e, 1, 1), P(e, -1, 1), t.map(v => v * k), col, m);
    }
    // A quad whose front is where n points, whatever the order of its corners.
    face(a, b, c, d, n, col, m) { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], s = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2]; if (s >= 0) this.quad(a, b, c, d, n, col, m); else this.quad(d, c, b, a, n, col, m); }
    pole(x, y0, y1, z, r, col, m, n = 6) { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, p = (t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; this.quad(p(b, y0), p(a, y0), p(a, y1), p(b, y1), [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], col, m); } }
    // For arena.js: vertices, then indices.
    block() { const n = this.count, out = new ArrayBuffer(n * 32 + this.m * 4); new Uint8Array(out).set(new Uint8Array(this.b, 0, n * 32)); new Uint32Array(out, n * 32).set(this.i.subarray(0, this.m)); return { n, m: this.m, data: out }; }
}

const STEEL = [0.70, 0.72, 0.74], STONE = [0.74, 0.69, 0.60], CONCRETE = [0.72, 0.69, 0.64], RED = [0.76, 0.235, 0.14], WOOD = [0.52, 0.36, 0.22], DARK = [0.13, 0.13, 0.14], WHITE = [0.92, 0.92, 0.90];
export const TONE = { STEEL, STONE, CONCRETE, RED, WOOD, DARK, WHITE };
const M = (shine, grain) => [3, shine, grain];
// A piece of guard rail between two points at the foot of its posts; n: to the road.
export function rail(K, a, b, n, lod) {
    const up = (p, y, o = 0) => [p[0] + n[0] * o, p[1] + y, p[2] + n[2] * o], m = M(150, 40);
    if (lod) { K.sheet(up(a, 0.46), up(b, 0.46), up(b, 0.78), up(a, 0.78), n, STEEL, m); return; }
    // The beam in section: two waves towards the road.
    const S = [[0.46, 0.02], [0.51, 0.09], [0.58, 0.09], [0.62, 0.03], [0.66, 0.09], [0.73, 0.09], [0.78, 0.02]]; for (let i = 1; i < S.length; i++) { const [y0, o0] = S[i - 1], [y1, o1] = S[i], l = hyp(y1 - y0, o1 - o0), q = [n[0] * (y1 - y0) / l, -(o1 - o0) / l, n[2] * (y1 - y0) / l]; K.face(up(a, y0, o0), up(b, y0, o0), up(b, y1, o1), up(a, y1, o1), q, STEEL, m); }
    K.face(up(a, 0.46), up(b, 0.46), up(b, 0.78), up(a, 0.78), [-n[0], 0, -n[2]], STEEL.map(v => v * 0.8), m); K.bar(up(a, -0.4, -0.05), up(a, 0.74, -0.05), 0.05, 0.06, STEEL.map(v => v * 0.82), M(60, 60));
}
export function chevron(K, c) {
    const { nx, nz, tx, tz } = c, P = (s, y, o) => [c.x + tx * s + nx * o, c.y + y, c.z + tz * s + nz * o], N = [nx, 0, nz];
    K.pole(c.x, c.y - 0.6, c.y + 0.75, c.z, 0.045, STEEL, M(60, 30), 5); K.face(P(-0.42, 0.72, 0.06), P(0.42, 0.72, 0.06), P(0.42, 1.56, 0.06), P(-0.42, 1.56, 0.06), N, [0.72, 0.10, 0.07], [4]); K.face(P(-0.42, 0.72, 0.04), P(0.42, 0.72, 0.04), P(0.42, 1.56, 0.04), P(-0.42, 1.56, 0.04), [-nx, 0, -nz], STEEL, M(40, 40));
    for (const o of [-0.17, 0.17]) for (const e of [-1, 1]) K.face(P(o - 0.17, 1.14, 0.07), P(o + 0.03, 1.14, 0.07), P(o + 0.20, 1.14 + e * 0.36, 0.07), P(o, 1.14 + e * 0.36, 0.07), N, WHITE, [4]);
}
export function post(K, p) { K.bar([p.x, p.y - 0.3, p.z], [p.x, p.y + 0.86, p.z], 0.055, 0.045, WHITE, M(20, 20), true); for (const s of [-1, 1]) { const o = 0.052 * s, a = [p.x + p.tx * o, 0, p.z + p.tz * o], w = [-p.tz * 0.035, 0, p.tx * 0.035], q = (k, y) => [a[0] + w[0] * k, p.y + y, a[2] + w[2] * k]; K.face(q(-1, 0.62), q(1, 0.62), q(1, 0.76), q(-1, 0.76), [p.tx * s, 0, p.tz * s], [0.9, 0.35, 0.05], [5]); } }
export function lamp(K, l) { K.pole(l.x, l.y - 0.5, l.y + 3.9, l.z, 0.06, DARK, M(70, 20)); K.pole(l.x, l.y, l.y + 0.5, l.z, 0.11, DARK, M(70, 20)); K.pole(l.x, l.y + 3.9, l.y + 4.32, l.z, 0.17, [1, 0.86, 0.60], [6], 6); K.bar([l.x, l.y + 4.32, l.z], [l.x, l.y + 4.44, l.z], 0.24, 0.24, DARK, M(70, 20), true); }
// A pillar of the gate: plinth, shaft, coping, a lantern on it.
export function pillar(K, p) {
    const box = (y0, y1, h, col, m) => K.bar([p.x - p.tx * h, p.y + (y0 + y1) / 2, p.z - p.tz * h], [p.x + p.tx * h, p.y + (y0 + y1) / 2, p.z + p.tz * h], h, (y1 - y0) / 2, col, m, true), S = M(8, 220), pale = STONE.map(v => v * 1.12);
    box(-3, 0.5, 0.6, STONE.map(v => v * 0.92), S); box(0.5, 2.55, 0.48, STONE, S); box(2.55, 2.68, 0.56, pale, M(12, 120)); box(2.68, 2.84, 0.64, pale, M(12, 120)); box(2.84, 2.98, 0.3, pale, M(12, 120));
    box(2.98, 3.04, 0.2, DARK, M(70, 20)); box(3.04, 3.44, 0.14, [1, 0.86, 0.60], [6]); box(3.44, 3.54, 0.22, DARK, M(70, 20)); box(3.54, 3.62, 0.1, DARK, M(70, 20));
}
export function bench(K, b) { const t = [-b.nz, 0, b.nx], P = (s, y, o) => [b.x + t[0] * s + b.nx * o, b.y + y, b.z + t[2] * s + b.nz * o]; for (const o of [-0.16, 0, 0.16]) K.bar(P(-0.95, 0.46, o), P(0.95, 0.46, o), 0.065, 0.025, WOOD, M(20, 160), true); for (const y of [0.66, 0.84]) K.bar(P(-0.95, y, -0.27), P(0.95, y, -0.27), 0.02, 0.06, WOOD, M(20, 160), true); for (const s of [-0.7, 0.7]) { K.bar(P(s, -0.05, 0.14), P(s, 0.44, 0.14), 0.03, 0.03, DARK, M(60, 20)); K.bar(P(s, -0.05, -0.18), P(s, 0.92, -0.29), 0.03, 0.03, DARK, M(60, 20)); } }
export function scope(K, s) { K.pole(s.x, s.y, s.y + 1.12, s.z, 0.05, STEEL, M(120, 20)); K.pole(s.x, s.y, s.y + 0.06, s.z, 0.18, DARK, M(60, 20)); const P = (a, y) => [s.x + s.nx * a, s.y + y, s.z + s.nz * a]; K.bar(P(-0.24, 1.22), P(0.30, 1.30), 0.13, 0.10, [0.20, 0.34, 0.40], M(130, 20), true); K.bar(P(0.30, 1.30), P(0.36, 1.31), 0.10, 0.07, DARK, M(200, 0), true); }
export function pier(K, p) { const beam = p.top; for (const s of [-1, 1]) { const x = p.x + p.nx * 3.3 * s, z = p.z + p.nz * 3.3 * s; K.pole(x, p.foot - 4, beam - 0.9, z, 0.62, CONCRETE, M(10, 200), 10); } const a = [p.x - p.nx * 5.4, beam - 0.45, p.z - p.nz * 5.4], b = [p.x + p.nx * 5.4, beam - 0.45, p.z + p.nz * 5.4]; K.bar(a, b, 0.75, 0.5, CONCRETE, M(10, 200), true); }
// The red bridge: an arch on each side that carries the deck. at(q, o): place on the deck; from a to b.
export function arch(K, at, a, b, half, lod) {
    const n = lod === 0 ? 22 : 10, H = 8.2, P = (t, s, y = 0) => { const p = at(a - 0.8 + (b - a + 1.6) * t, s * (half + 0.12)); return [p[0], p[1] - 2.6 + (H + 2.6) * Math.pow(Math.sin(Math.PI * t), 0.86) + y, p[2]]; }, m = M(90, 30);
    for (const s of [-1, 1]) { for (let i = 0; i < n; i++) K.bar(P(i / n, s), P((i + 1) / n, s), 0.30, 0.38, RED, m); if (lod < 2) for (let i = 2; i < 11; i++) { const t = i / 12, top = P(t, s), foot = at(a - 0.8 + (b - a + 1.6) * t, s * (half + 0.12)); if (top[1] > foot[1] + 0.8) K.bar([foot[0], foot[1] - 0.6, foot[2]], top, 0.05, 0.05, RED.map(v => v * 0.9), m); } }
    for (const t of [0.36, 0.5, 0.64]) K.bar(P(t, -1), P(t, 1), 0.16, 0.20, RED, m);
}
