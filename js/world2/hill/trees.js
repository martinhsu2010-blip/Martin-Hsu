// T-057: the trees of the mountain from quads, for the vertex shader that reads them out of a texture (material.js): spruces and
// firs of ../forest, and maples: a short trunk, limbs, a round crown of leaf sprays in clusters. A near, a middle and (painted) a far form.
import { Quads, model as firs, boxOf, pack, understory, LOW, LOWQ } from '../forest/trees.js';
import { FAR, SHEET } from '../forest/paint.js';
import { mulberry } from '../forest/random.js';
import { LEAF, BARK, MASS } from './paint.js';

export { boxOf, pack, understory, LOW, LOWQ };
const TAU = 2 * Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const unit = (x, y, z) => { const l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; }, cross = (a, b) => unit(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// The place of a variant in this list is that of its far picture; conifers keep the places they have in ../forest/trees.js.
// h: height, base: lowest leaves, rad: half width, r: trunk; field: spray.
const MAPLES = { 3: { h: 11.5, base: 2.1, rad: 4.6, r: 0.24, f: [0, 1], seed: 1 }, 4: { h: 14, base: 2.6, rad: 4.1, r: 0.26, f: [2, 0], seed: 2 }, 5: { h: 8.5, base: 1.2, rad: 3.9, r: 0.17, f: [1, 3], seed: 3 }, 8: { h: 12.5, base: 1.9, rad: 5.2, r: 0.29, f: [0, 2], seed: 4 }, 9: { h: 6.2, base: 0.55, rad: 2.7, r: 0.11, f: [3, 1], seed: 5 } };
export const COUNT = 10, CONIFER = [0, 1, 2, 6, 7], BROAD = [3, 4, 5, 8, 9], TRUNK = Array.from({ length: COUNT }, (_, v) => MAPLES[v] ? MAPLES[v].r : v < 3 ? 0.40 : 0.20), TALL = [23, 24.6, 26.2, 11.5, 14, 8.5, 12, 12.8, 12.5, 6.2];

function tube(Q, pts, sides, shade, flex = 0) {
    const rings = pts.map(([x, y, z, r], i) => { const o = pts[Math.min(pts.length - 1, i + 1)], p = pts[Math.max(0, i - 1)], t = unit(o[0] - p[0], o[1] - p[1], o[2] - p[2]), u = cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t), v = cross(t, u); return Array.from({ length: sides + 1 }, (_, k) => { const a = k / sides * TAU, n = unit(u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)); return [[x + n[0] * r, y + n[1] * r, z + n[2] * r], n]; }); });
    for (let i = 1; i < pts.length; i++) for (let k = 0; k < sides; k++) { const p = rings[i - 1], q = rings[i]; Q.add(p[k][0], p[k + 1][0], q[k + 1][0], q[k][0], [p[k][1], p[k + 1][1], q[k + 1][1], q[k][1]], BARK, [k / sides, i % 2, (k + 1) / sides, 1 - i % 2], shade, flex); }
}
function crossed(Q, v, [hw, hh]) {      // the far picture on two cards: fills the gaps of the middle form
    for (let s = 0; s < 2; s++) {
        const n = v * 2 + s, X = n % FAR.cols * FAR.w, Y = Math.floor(n / FAR.cols) * FAR.h, q = Q.n, e = s ? [0, 0, 1] : [1, 0, 0], P = (a, y) => [e[0] * a * hw, y, e[2] * a * hw], N = a => [e[0] * a * 0.7 + (s ? 0.3 : 0), 0.6, e[2] * a * 0.7 + (s ? 0 : 0.3)];
        Q.add(P(-1, 0), P(1, 0), P(1, hh), P(-1, hh), [N(-1), N(1), N(1), N(-1)], [0, 0, 1, 1], [0, 0, 1, 1], 1, [0, 0, 0.8, 0.8]); Q.k[q] = 1;
        const x0 = (X + 0.5) / FAR.size, x1 = (X + FAR.w - 0.5) / FAR.size, y0 = (Y + 0.5) / FAR.size, y1 = (Y + FAR.h - 0.5) / FAR.size; Q.t.set([x0, y1, x1, y1, x1, y0, x0, y0], q * 8);
    }
}
function maple(v, near, box) {
    const D = MAPLES[v], r = mulberry(5200 + D.seed * 131), Q = new Quads(1200), H = D.h, mid = mix(D.base, H, 0.46), high = (H - D.base) / 2; if (!near) crossed(Q, v, box);
    const lean = [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9], at = t => [lean[0] * t * t, H * 0.62 * t, lean[1] * t * t], R = t => D.r * (1 - 0.62 * t);
    tube(Q, [[0, -1.1, 0, D.r * 1.7], [0, 0.10, 0, D.r * 1.42], [...at(0.10), D.r * 1.02], ...(near ? [[...at(0.42), R(0.42)]] : []), [...at(1), R(1) * 0.7]], near ? 7 : 4, near ? 0.92 : 0.8);
    // Clusters: on a round crown with bulges, each at the end of a limb.
    const lumps = [], n = D.rad > 4.4 ? 15 : D.rad > 3 ? 12 : 9;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + D.seed, q = Math.sqrt(1 - y * y), k = 0.60 + 0.16 * r(), w = y < -0.3 ? 0.86 : 1; lumps.push({ p: [Math.cos(a) * q * D.rad * k * w + lean[0] * 0.7, mid + y * high * (0.62 + 0.12 * r()) + 0.35, Math.sin(a) * q * D.rad * k * w + lean[1] * 0.7], s: D.rad * (0.34 + 0.11 * r()) }); }
    lumps.push({ p: [lean[0], mid + high * 0.70, lean[1]], s: D.rad * 0.36 });
    for (const [i, l] of lumps.entries()) if (near && l.p[1] > D.base) { const t = clamp(0.36 + 0.5 * (l.p[1] - D.base) / (H - D.base), 0.3, 0.98), b = at(t), m = [mix(b[0], l.p[0], 0.55), mix(b[1], l.p[1], 0.42), mix(b[2], l.p[2], 0.55)]; tube(Q, [[...b, R(t) * 0.55], [...m, R(t) * 0.33], [...l.p, 0.02]], i % 2 ? 3 : 4, 0.72, 0.15); }
    // What the eye must not look through.
    { const m = near ? 5 : 3, k = near ? 8 : 5, P = Array.from({ length: m + 1 }, (_, i) => { const t = i / m, a = Math.PI * (0.06 + 0.88 * t); return Array.from({ length: k + 1 }, (_, j) => { const b = (j % k) / k * TAU + i * 0.3, e = 0.60 + 0.12 * Math.sin((j % k) * 2.4 + i * 1.7); return [Math.cos(b) * Math.sin(a) * D.rad * e + lean[0] * 0.7, mid + 0.2 - Math.cos(a) * high * 0.70, Math.sin(b) * Math.sin(a) * D.rad * e + lean[1] * 0.7]; }); }); for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const b = (j + 0.5) / k * TAU + i * 0.3, y = -Math.cos(Math.PI * (i + 0.5) / m); Q.add(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], unit(Math.cos(b), y + 0.25, Math.sin(b)), MASS, [0, j % 2, 1, 1 - j % 2], 0.34 + 0.16 * (y + 1), 0.1); } }
    const per = near ? 17 : 2.8; let owe = 0;
    for (const l of lumps) { owe += per; while (owe >= 1) { owe--;
        // A spray lies on the ball of its cluster, roughly facing outwards; the ones on top are the brightest.
        const y = 1 - 1.75 * r(), a = r() * TAU, q = Math.sqrt(Math.max(0, 1 - y * y)), o = [Math.cos(a) * q, y, Math.sin(a) * q], p = add(l.p, o, l.s * (near ? 0.72 + 0.34 * r() : 0.55)), S = (near ? 0.92 + 0.40 * r() : 1.75 + 0.5 * r()) * (0.62 + 0.085 * D.rad), out = unit(p[0] - lean[0] * 0.7, (p[1] - mid) * D.rad / high * 0.9 + 0.2, p[2] - lean[1] * 0.7);
        const any = [r() - 0.5, r() - 0.5, r() - 0.5], f = unit((o[0] + out[0]) * 0.55 + any[0] * 2.3, (o[1] * 0.8 + out[1] + 0.25) * 0.55 + any[1] * 1.5, (o[2] + out[2]) * 0.55 + any[2] * 2.3), u = cross(Math.abs(f[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0], f), w = cross(f, u), th = (r() - 0.5) * 1.6, c = Math.cos(th), s = Math.sin(th), U = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s], V = [w[0] * c - u[0] * s, w[1] * c - u[1] * s, w[2] * c - u[2] * s];
        const e = clamp(hyp(p[0], (p[1] - mid) * D.rad / high, p[2]) / D.rad, 0, 1), sh = (0.50 + 0.52 * e) * (0.74 + 0.30 * clamp((p[1] - D.base) / (H - D.base), 0, 1)) * (0.90 + 0.2 * r()), at = (i, j) => add(add(p, U, i * S), V, j * S), m = r() < 0.5 ? [0, 1] : [1, 0], nor = unit(out[0] + o[0] * 0.55, out[1] + o[1] * 0.55 + 0.30, out[2] + o[2] * 0.55);
        Q.add(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), nor, LEAF[D.f[r() < 0.6 ? 0 : 1]], [m[0], 1, m[1], 0], [sh * 0.84, sh * 0.84, sh * 1.10, sh * 1.10], 0.35 + 0.5 * e);
    } }
    return Q;
}
export const model = (v, form, box = null) => MAPLES[v] ? maple(v, form === 0, box) : firs(v, form, box);
void SHEET;
