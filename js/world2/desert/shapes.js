// T-059: vertices and faces in the layout of ../tokyo/arena.js (32 bytes: place, normal, colour, uv, aMat). After ../hill/shapes.js.
import { clamp } from './line.js';
const hyp = Math.hypot, TAU = 2 * Math.PI;
export class Kit {
    constructor(n = 4000) { this.grow(n); this.count = 0; this.i = new Uint32Array(n * 3); this.m = 0; }
    grow(n) { const b = new ArrayBuffer(n * 32), o = this.b; if (o) new Uint8Array(b).set(new Uint8Array(o)); this.b = b; this.f = new Float32Array(b); this.c = new Int8Array(b); this.u = new Uint8Array(b); this.max = n; }
    v(p, n, u, v, c, m) { if (this.count >= this.max) this.grow(this.max * 2); const k = this.count * 8, q = k * 4, { f, c: s, u: w } = this; f[k] = p[0]; f[k + 1] = p[1]; f[k + 2] = p[2]; s[q + 12] = n[0] * 127; s[q + 13] = n[1] * 127; s[q + 14] = n[2] * 127; for (let e = 0; e < 4; e++) { w[q + 16 + e] = clamp(Math.round((c[e] ?? 0) * 255), 0, 255); w[q + 28 + e] = clamp(Math.round(m[e] || 0), 0, 255); } f[k + 5] = u; f[k + 6] = v; return this.count++; }
    tri(a, b, c) { if (this.m + 3 > this.i.length) { const n = new Uint32Array(this.i.length * 2); n.set(this.i); this.i = n; } this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
    quad(a, b, c, d, n, col, m, uv = [0, 0, 1, 1]) { const A = this.v(a, n, uv[0], uv[1], col, m), B = this.v(b, n, uv[2], uv[1], col, m), C = this.v(c, n, uv[2], uv[3], col, m), D = this.v(d, n, uv[0], uv[3], col, m); this.tri(A, B, C); this.tri(A, C, D); }
    // A quad whose front is where n points, whatever the order of its corners.
    face(a, b, c, d, n, col, m, uv) { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], s = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2]; if (s >= 0) this.quad(a, b, c, d, n, col, m, uv); else this.quad(d, c, b, a, n, col, m, uv && [uv[0], uv[3], uv[2], uv[1]]); }
    sheet(a, b, c, d, n, col, m) { this.face(a, b, c, d, n, col, m); this.face(a, b, c, d, [-n[0], -n[1], -n[2]], col, m); }
    // A bar from a to b, hw wide to the side and hy up.
    bar(a, b, hw, hy, col, m, ends = true) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...u) || 1, h = hyp(u[0], u[2]), t = u.map(v => v / l), s = h > 1e-3 ? [-u[2] / h, 0, u[0] / h] : [1, 0, 0], n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], up = n[1] < 0 || h < 1e-3 && n[2] > 0 ? n.map(v => -v) : n, P = (e, i, j) => [0, 1, 2].map(k => e[k] + s[k] * hw * i + up[k] * hy * j), F = (i0, j0, i1, j1, q) => this.face(P(a, i0, j0), P(b, i0, j0), P(b, i1, j1), P(a, i1, j1), q, col, m);
        F(-1, 1, 1, 1, up); F(-1, -1, 1, -1, up.map(v => -v)); F(1, -1, 1, 1, s); F(-1, -1, -1, 1, s.map(v => -v));
        if (ends) for (const [e, k] of [[a, -1], [b, 1]]) this.face(P(e, -1, -1), P(e, 1, -1), P(e, 1, 1), P(e, -1, 1), t.map(v => v * k), col, m);
    }
    // An upright box: middle, half sizes along t and across it, from y0 to y1.
    box(x, z, y0, y1, hx, hz, tx, tz, col, m) { this.bar([x - tx * hx, (y0 + y1) / 2, z - tz * hx], [x + tx * hx, (y0 + y1) / 2, z + tz * hx], hz, (y1 - y0) / 2, col, m); }
    // A round tube through points [x, y, z, r]; `ribs`: how deep the grooves of a cactus are.
    tube(P, sides, col, m, { cap = true, ribs = 0, dark = 1 } = {}) {
        let last = null; P.forEach((p, k) => {
            const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...u) || 1, t = u.map(v => v / l), e = Math.abs(t[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], sl = hyp(...s), S = s.map(v => v / sl), N = [t[1] * S[2] - t[2] * S[1], t[2] * S[0] - t[0] * S[2], t[0] * S[1] - t[1] * S[0]], ring = [];
            for (let i = 0; i < sides; i++) { const g = i / sides * TAU, groove = ribs && i % 2 ? 1 - ribs : 1, n = [0, 1, 2].map(k => S[k] * Math.cos(g) + N[k] * Math.sin(g)), c = ribs && i % 2 ? col.map(v => v * dark) : col; ring.push(this.v([0, 1, 2].map(k => p[k] + n[k] * p[3] * groove), n, i / sides, k, c, m)); }
            if (last) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.tri(last[i], last[j], ring[j]); this.tri(last[i], ring[j], ring[i]); }
            last = ring;
            if (cap && k === P.length - 1) { const c = this.v([p[0] + t[0] * p[3] * 0.6, p[1] + t[1] * p[3] * 0.6, p[2] + t[2] * p[3] * 0.6], t, 0, k, col, m); for (let i = 0; i < sides; i++) this.tri(ring[i], ring[(i + 1) % sides], c); }
        });
    }
    // For arena.js: vertices, then indices.
    block() { const n = this.count, out = new ArrayBuffer(n * 32 + this.m * 4); new Uint8Array(out).set(new Uint8Array(this.b, 0, n * 32)); new Uint32Array(out, n * 32).set(this.i.subarray(0, this.m)); return { n, m: this.m, data: out }; }
}
