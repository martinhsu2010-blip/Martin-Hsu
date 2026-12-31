// T-059 stage B: shapes of what moves: the rotor of a wind turbine, the wheel of a windpump, a tumbleweed, cars on the roads. Each is one mesh
// of its own, drawn many times (index.js).
import { L, tile, paint, shine, IRON, STEEL, TIN, TAU, P, pick } from './kit.js';

const context = (g, lod) => ({ g, leaf: { quad() {}, tri() {} }, lod, rnd: () => 0.5, seed: 1, ground: () => 0, low: 0 });
export const MOVING = {
    // The hub at the middle, blades of 19 m in the plane z = 0; turns about z.
    rotor(g, near) {
        const m = paint(0xf0ece2), red = paint(0xc0402e), n = near ? 10 : 5; g.cylinder(0, -0.0, 0, 0.01, 0.01, 0.01, 3, m); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, A = (t, r, z) => [Math.cos(t) * r, Math.sin(t) * r, z]; g.quad(A(a, 1.05, -0.9), A(b, 1.05, -0.9), A(b, 0.95, 0.4), A(a, 0.95, 0.4), m); g.tri(A(a, 0.95, 0.4), A(b, 0.95, 0.4), [0, 0, 1.3], m); }
        for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3, c = Math.cos(a), s = Math.sin(a), W = (r, u, z) => [c * r - s * u, s * r + c * u, z], S = [[0.7, -0.35, 0.35, 0.28], [2.6, -0.45, 1.15, 0.2], [8, -0.3, 0.8, 0.12], [16.4, -0.16, 0.42, 0.05], [19, -0.06, 0.12, 0.02]]; for (let i = 1; i < S.length; i++) { const [r0, a0, b0, t0] = S[i - 1], [r1, a1, b1, t1] = S[i], q = i === 4 ? red : m; g.quad(W(r0, a0, t0), W(r1, a1, t1), W(r1, b1, 0), W(r0, b0, 0), q); g.quad(W(r1, a1, -t1), W(r0, a0, -t0), W(r0, b0, 0), W(r1, b1, 0), q); g.quad(W(r0, a0, -t0), W(r1, a1, -t1), W(r1, a1, t1), W(r0, a0, t0), q); } }
    },
    wheel(g, near) { const n = near ? 16 : 10; for (let k = 0; k < n; k++) { const a = k / n * TAU, w = TAU / n * 0.36, A = (t, r, z) => [Math.cos(t) * r, Math.sin(t) * r, z]; for (const s of [0, 1]) { const Q = [A(a - w, 0.45, 0.06), A(a - w * 1.1, 1.75, 0.16), A(a + w * 1.1, 1.75, -0.12), A(a + w, 0.45, -0.04)]; s ? g.quad(Q[3], Q[2], Q[1], Q[0], TIN) : g.quad(...Q, TIN); } if (near) { g.rod(A(a, 1.3, 0.1), A(a + TAU / n, 1.3, 0.1), 0.02, STEEL, 3); g.rod(A(a, 0.55, 0.05), A(a + TAU / n, 0.55, 0.05), 0.02, STEEL, 3); } } g.block(-0.16, 0.16, -0.16, 0.16, -0.35, 0.2, IRON, 'frbltu'); },
    // A ball of dry twigs, 1 m across.
    weed(g, near) { const m = [tile(L.BARK, 0xb08a54, 3), tile(L.BARK, 0x8a6638, 3)], n = near ? 34 : 16; let s = 11; const r = () => (s = Math.imul(s, 48271) % 2147483647, (s & 0xffff) / 65536); for (let k = 0; k < n; k++) { const u = r() * TAU, v = Math.acos(2 * r() - 1), P0 = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], w = u + 0.9 + r(), t = Math.acos(2 * r() - 1), Q = [Math.sin(t) * Math.cos(w), Math.cos(t), Math.sin(t) * Math.sin(w)], M = P0.map((e, i) => (e + Q[i]) * 0.36), R = 0.42 + 0.1 * r(), A = P0.map(e => e * R), B = Q.map(e => e * R); g.tube([A, M, B], near ? 0.012 : 0.022, 3, m[k & 1]); } },
    ...Object.fromEntries(['sedan', 'pickup', 'fins', 'wagon', 'van'].map(kind => [kind, (g, near) => P.car(context(g, near ? 2 : 1), 0, 0, 0, 0xffffff, kind, 0)]))
};
void shine; void pick;
