// T-035-1: street furniture, plants, cars and boats of the bay city: one small mesh per kind, drawn as
// instances. Local z is the front, x the right hand, y up, origin on the pavement. No brands, no real models.
import { Mesh, M, tile, light, shine, unit, cross } from './geo.js';
import { L } from './material.js';
import { setGeo } from '../shops.js';

const TAU = Math.PI * 2;
export const PARASOL = [0xf4ead2, 0xc9583f, 0x2f7f86, 0xe7b34a], PAINT = [0xc9ccce, 0xf0efe9, 0x24272b, 0x8f2b2b, 0x2f5f8f, 0x54645c, 0xd9a83c, 0x3f8f86, 0x7a5a44, 0x9fb4c4];
const wood = tile(L.TIMBER, 0xb98a5a, 14), iron = tile(L.PLASTER, 0x33403f, 20), white = tile(L.PLASTER, 0xf6f4ee, 20), glass = shine(0x55707c, 150), chrome = shine(0xc9d2d6, 130), paint = { ...shine(0xffffff, 58), t: 1 }, tint = { ...tile(L.PLASTER, 0xffffff, 20), t: 1 };
const leaf = (layer, c) => ({ l: layer, k: 1, t: 1, p: 0, c });

function trunk(g, fine) {
    const n = fine ? 7 : 4, P = (fine ? [0, 0.6, 2, 4, 6, 7.6] : [0, 7.6]).map(y => [0.5 * (y / 7.6) ** 2, y, 0]);
    g.tube(P, fine ? 0.24 : 0.2, n, { ...M.bark }, 0.13);
    if (fine) { g.cylinder(0, 0, 0, 0.36, 0.25, 0.4, 7, M.bark, false); g.cylinder(0.49, 7.2, 0, 0.14, 0.26, 0.6, 7, tile(L.PLASTER, 0x8f9a55, 14)); }
}
// Fronds arch up and out, then hang; each is folded along its rib. Shaded darker towards the heart.
function fronds(g, count, seg, fold) {
    const top = [0.5, 7.7, 0], m = s => leaf(L.FROND, [s, s, s]);
    for (let k = 0; k < count; k++) {
        const ring = k % 3, a = k * 2.39996 + 0.3, long = [3.7, 4.2, 3.4][ring], lift = [1.25, 0.62, 0.05][ring], dir = [Math.cos(a), Math.sin(a)], side = [-dir[1], dir[0]], wide = 1.12, R = [], E = [[], []];
        for (let i = 0; i <= seg; i++) {
            const t = i / seg, r = long * (t - 0.16 * t * t), y = lift * 2.4 * t - (1.7 + 0.35 * ring) * 1.55 * t * t, droop = fold * (0.32 + 0.3 * t);
            const p = [top[0] + dir[0] * r, top[1] + y, dir[1] * r];
            R.push(p); for (const q of [0, 1]) { const s = q ? 1 : -1; E[q].push([p[0] + side[0] * s * wide, p[1] - droop * wide, p[2] + side[1] * s * wide]); }
        }
        for (let i = 0; i < seg; i++) for (const q of [0, 1]) {
            const s0 = 0.62 + 0.38 * i / seg, s1 = 0.62 + 0.38 * (i + 1) / seg, u0 = i / seg, u1 = (i + 1) / seg, v = q ? 1 : 0, base = g.count, P = [R[i], R[i + 1], E[q][i + 1], E[q][i]];
            const nn = unit([dir[0] * 0.25 + side[0] * (q ? 0.35 : -0.35), 0.9, dir[1] * 0.25 + side[1] * (q ? 0.35 : -0.35)]);
            [[u0, 0.5, s0], [u1, 0.5, s1], [u1, v, s1], [u0, v, s0]].forEach(([u, w, s], j) => g.vertex(P[j], nn[0], nn[1], nn[2], u, w, m(s)));
            for (const o of [0, 1, 2, 0, 2, 3]) g.index(base + o);
        }
    }
}
function crown(g, n, size) {
    for (let k = 0; k < n; k++) {
        const y = 1 - 2 * (k + 0.5) / n, a = k * 2.39996, s = Math.sqrt(1 - y * y), N = [s * Math.sin(a), y, s * Math.cos(a)], t = [Math.cos(a), 0, -Math.sin(a)], b = cross(N, t), tilt = 0.5 * Math.sin(k * 1.7), u = [0, 1, 2].map(i => t[i] * Math.cos(tilt) + N[i] * Math.sin(tilt));
        const lobe = 1.75 + 0.35 * Math.sin(2 * a + 0.6), c = [N[0] * lobe, 5.4 + N[1] * 1.35, N[2] * lobe], r = size * (0.85 + 0.3 * ((k * 7) % 5) / 5), shade = 0.6 + 0.4 * (y * 0.5 + 0.5), base = g.count, m = leaf(L.LEAF, [shade, shade, shade * 0.9]);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { const v = [0, 1, 2].map(i => c[i] + r * p * u[i] + r * q * b[i]), o = unit([v[0], (v[1] - 5) * 1.2, v[2]]); g.vertex(v, o[0], o[1], o[2], (p + 1) / 2, (q + 1) / 2, m); });
        for (const o of [0, 1, 2, 0, 2, 3]) g.index(base + o);
    }
}
function loft(g, S, m, ends = 'fb') {     // sections along z: [z, half width, bottom, top]
    for (let k = 1; k < S.length; k++) {
        const [z0, w0, b0, t0] = S[k - 1], [z1, w1, b1, t1] = S[k];
        g.panel([w0, b0, z0], [w0, t0, z0], [w1, t1, z1], [w1, b1, z1], m); g.panel([-w1, b1, z1], [-w1, t1, z1], [-w0, t0, z0], [-w0, b0, z0], m); g.panel([-w0, t0, z0], [-w1, t1, z1], [w1, t1, z1], [w0, t0, z0], m);
    }
    const [z0, w0, b0, t0] = S[0], [z1, w1, b1, t1] = S.at(-1);
    if (ends.includes('b')) g.panel([w0, b0, z0], [-w0, b0, z0], [-w0, t0, z0], [w0, t0, z0], m);
    if (ends.includes('f')) g.panel([-w1, b1, z1], [w1, b1, z1], [w1, t1, z1], [-w1, t1, z1], m);
}
function car(g, fine) {
    loft(g, [[-2.25, 0.80, 0.36, 0.78], [-2.05, 0.90, 0.28, 0.90], [-1.3, 0.92, 0.26, 0.94], [0.75, 0.92, 0.26, 0.88], [1.75, 0.89, 0.27, 0.74], [2.2, 0.76, 0.36, 0.60]], paint);
    const y = 1.36, C = [[-1.95, 0.80], [-1.1, 0.68], [0.05, 0.68], [1.05, 0.80]], [[bz, bw], [rz, rw], [fz, fw], [wz, ww]] = C, b = 0.90;
    g.panel([bw, b, bz], [-bw, b, bz], [-rw, y, rz], [rw, y, rz], glass); g.panel([-ww, b - 0.06, wz], [ww, b - 0.06, wz], [fw, y, fz], [-fw, y, fz], glass); g.panel([ww, b - 0.06, wz], [bw, b, bz], [rw, y, rz], [fw, y, fz], glass); g.panel([-bw, b, bz], [-ww, b - 0.06, wz], [-fw, y, fz], [-rw, y, rz], glass);
    g.box(0, y + 0.015, (rz + fz) / 2, rw + 0.03, 0.03, (fz - rz) / 2 + 0.06, paint, 0, 'frblt');
    for (const s of [-1, 1]) for (const z of [-1.38, 1.38]) { const n = fine ? 10 : 6, w = 0.93; for (let k = 0; k < n; k++) { const a = k / n * TAU, e = (k + 1) / n * TAU, P = (q, r, x) => [x * s, 0.33 + r * Math.cos(q), z + r * Math.sin(q)], T = tile(L.PLASTER, 0x17191b, 20); const p = P(a, 0.33, w), q = P(e, 0.33, w), c = [w * s, 0.33, z]; s > 0 ? g.facet(p, q, c, T) : g.facet(q, p, c, T); if (fine) { const p2 = P(a, 0.2, w + 0.012), q2 = P(e, 0.2, w + 0.012), c2 = [(w + 0.03) * s, 0.33, z]; s > 0 ? g.facet(p2, q2, c2, chrome) : g.facet(q2, p2, c2, chrome); } } }
    for (const s of [-1, 1]) { g.box(s * 0.56, 0.60, 2.12, 0.18, 0.06, 0.07, light(0xfff6e0, 20), -s * 0.18, 'frblt'); g.box(s * 0.62, 0.76, -2.17, 0.18, 0.05, 0.06, light(0xd8261c, 26), 0, 'rblt'); if (fine) g.box(s * 0.98, 0.98, 0.72, 0.09, 0.06, 0.05, paint); }
}
function boat(g, id, fine) {
    // Hull along x, bow at +x: sections [x, half beam at deck, at the water, height of the deck, keel].
    const hull = (S, m, deck, stripe) => {
        for (let k = 1; k < S.length; k++) for (const q of [1, -1]) {
            const [x0, d0, w0, h0] = S[k - 1], [x1, d1, w1, h1] = S[k], P = [[x0, -0.35, q * w0 * 0.8], [x1, -0.35, q * w1 * 0.8], [x1, h1, q * d1], [x0, h0, q * d0]]; q > 0 ? g.panel(...P, m) : g.panel(P[1], P[0], P[3], P[2], m);
            if (stripe) { const y = 0.62, e = i => { const [x, d, w, h] = S[i]; return z => [x, h * z, q * (w * 0.8 + (d - w * 0.8) * (h * z + 0.35) / (h + 0.35) + 0.02)]; }, A = e(k - 1), B = e(k), R = [A(y), B(y), B(y + 0.14), A(y + 0.14)]; q > 0 ? g.panel(...R, stripe) : g.panel(R[1], R[0], R[3], R[2], stripe); }
        }
        for (let k = 1; k < S.length; k++) { const [x0, d0, , h0] = S[k - 1], [x1, d1, , h1] = S[k]; g.panel([x0, h0, d0], [x1, h1, d1], [x1, h1, -d1], [x0, h0, -d0], deck); }
        const [x, d, w, h] = S[0]; g.panel([x, -0.35, -w * 0.8], [x, -0.35, w * 0.8], [x, h, d], [x, h, -d], m);
    };
    const teak = tile(L.TIMBER, 0xd0a06c, 14), hullPaint = { ...shine(0xffffff, 40), t: 1 }, navy = tile(L.PLASTER, 0x1d3a54, 20), cream = tile(L.PLASTER, 0xf5efe0, 20);
    const block = (x0, x1, w, y0, y1, m, slope = 0.5) => { g.panel([x0, y0, w], [x1, y0, w], [x1 - slope, y1, w * 0.86], [x0 + slope * 0.4, y1, w * 0.86], m); g.panel([x1, y0, -w], [x0, y0, -w], [x0 + slope * 0.4, y1, -w * 0.86], [x1 - slope, y1, -w * 0.86], m); g.panel([x1, y0, w], [x1, y0, -w], [x1 - slope, y1, -w * 0.86], [x1 - slope, y1, w * 0.86], m); g.panel([x0, y0, -w], [x0, y0, w], [x0 + slope * 0.4, y1, w * 0.86], [x0 + slope * 0.4, y1, -w * 0.86], m); };
    if (id === 0) {          // motor yacht, 15 m
        hull([[-7.4, 1.9, 1.7, 1.2], [-3, 2.1, 1.9, 1.25], [2, 2.0, 1.7, 1.45], [5.4, 1.2, 0.8, 1.75], [7.4, 0.08, 0.02, 2.0]], hullPaint, teak, navy);
        block(-4.6, 3.6, 1.55, 1.3, 2.5, white, 1.3); block(-4.0, 3.1, 1.57, 1.62, 2.24, glass, 0.9); g.box(-1.2, 2.56, 0, 3.9, 0.07, 1.75, white, 0, 'frbltu'); block(-1.6, 1.6, 1.1, 2.6, 3.4, glass, 0.8); g.box(-0.9, 3.5, 0, 1.8, 0.06, 1.3, white, 0, 'frbltu'); g.beam([-1.6, 3.5, 0], [-2.1, 4.9, 0], 0.08, white); g.box(-6.0, 1.45, 0, 0.6, 0.2, 1.3, cream);
        g.tube([[-7.3, 0.6, 1.72], [-3, 0.62, 1.9], [2, 0.7, 1.76], [5.2, 0.85, 1.03]], 0.04, 3, light(0xffd9a0, 60));
    } else if (id === 1) {   // sailing boat, 11 m, sails furled
        hull([[-5.3, 1.1, 0.8, 0.95], [-2, 1.6, 1.4, 0.95], [1.4, 1.45, 1.2, 1.05], [4, 0.75, 0.5, 1.2], [5.5, 0.05, 0.02, 1.35]], hullPaint, teak, navy);
        block(-1.6, 2.4, 0.85, 1.0, 1.5, white, 0.7); g.beam([0.9, 1.0, 0], [0.9, 13.5, 0], 0.09, chrome, 5); g.beam([0.9, 2.3, 0], [-4.2, 2.4, 0], 0.07, chrome, 4); g.tube([[0.7, 2.5, 0], [-2, 2.62, 0], [-4.1, 2.55, 0]], 0.17, 5, cream, 0.1); g.beam([5.4, 1.35, 0], [0.95, 12.8, 0], 0.05, cream, 3); g.beam([-5.2, 1, 0], [0.9, 13.3, 0], 0.018, iron, 3); for (const q of [1, -1]) { g.beam([0.7, 1, q * 1.4], [0.9, 9.6, 0], 0.016, iron, 3); } g.box(0.9, 7.2, 0, 0.03, 0.03, 0.9, chrome);
        g.box(0.9, 13.6, 0, 0.07, 0.09, 0.07, light(0xffffff, 110));
    } else if (id === 2) {   // excursion boat with a striped awning, 13 m
        hull([[-6.4, 1.9, 1.7, 0.85], [-2, 2.2, 2.0, 0.85], [2.6, 2.1, 1.8, 0.95], [5.2, 1.2, 0.9, 1.15], [6.5, 0.1, 0.04, 1.3]], { ...hullPaint, t: 0, c: [0.05, 0.17, 0.2] }, teak, tile(L.PLASTER, 0xe9c46a, 20));
        for (let k = 0; k < 5; k++) for (const q of [1, -1]) { const x = -5.6 + k * 2.3; g.beam([x, 0.85, q * 1.85], [x, 2.85, q * 1.75], 0.035, chrome, 3); }
        for (let k = 0; k < 8; k++) { const x = -5.9 + k * 1.24; for (const q of [1, -1]) { const P = [[x, 2.8, q * 1.95], [x + 1.24, 2.8, q * 1.95], [x + 1.24, 3.2, 0], [x, 3.2, 0]], m = k % 2 ? cream : tile(L.PLASTER, 0xc8553d, 20); q > 0 ? g.panel(...P, m) : g.panel(P[1], P[0], P[3], P[2], m); q > 0 ? g.panel(P[1], P[0], P[3], P[2], m) : g.panel(...P, m); } }
        if (fine) for (let k = 0; k < 4; k++) for (const q of [1, -1]) g.box(-4.9 + k * 2.3, 1.15, q * 1.05, 0.35, 0.28, 0.62, wood); block(2.9, 4.7, 0.9, 0.95, 2.1, white, 0.6);
        g.tube([[-5.9, 2.74, 1.96], [4, 2.74, 1.96]], 0.04, 3, light(0xffc98a, 110)); g.tube([[4, 2.74, -1.96], [-5.9, 2.74, -1.96]], 0.04, 3, light(0xffc98a, 110));
    } else if (id === 3) {   // runabout in varnished wood, 7.5 m
        const wet = { ...shine(0x8a4a22, 70) }; hull([[-3.6, 0.95, 0.8, 0.75], [-1, 1.2, 1.05, 0.72], [1.6, 1.05, 0.8, 0.82], [3.7, 0.06, 0.02, 1.0]], wet, tile(L.TIMBER, 0xa0683c, 10), cream);
        g.box(-1.3, 0.92, 0, 0.8, 0.16, 0.85, cream); g.box(0.2, 0.9, 0, 0.28, 0.14, 0.8, cream); const P = [[0.9, 0.8, 0.85], [0.9, 0.8, -0.85], [0.5, 1.28, -0.7], [0.5, 1.28, 0.7]]; g.panel(...P, glass); g.panel(P[1], P[0], P[3], P[2], glass);
    } else {                 // catamaran, 10 m
        for (const q of [1, -1]) { for (let k = 0; k < 3; k++) { const X = [-4.8, -1, 3, 5.0], W = [0.55, 0.62, 0.5, 0.05], [a, b, u, v] = [X[k], X[k + 1], W[k], W[k + 1]], z = q * 1.9; for (const e of [1, -1]) { const R = [[a, -0.35, z + e * u * 0.7], [b, -0.35, z + e * v * 0.7], [b, 1.0, z + e * v], [a, 1.0, z + e * u]]; e > 0 ? g.panel(...R, hullPaint) : g.panel(R[1], R[0], R[3], R[2], hullPaint); } g.panel([a, 1.0, z + u], [b, 1.0, z + v], [b, 1.0, z - v], [a, 1.0, z - u], white); } }
        g.box(-0.9, 0.95, 0, 3.6, 0.12, 2.0, white, 0, 'frbltu'); block(-2.6, 2.4, 1.7, 1.07, 2.1, white, 1.0); block(-2.2, 2.1, 1.72, 1.35, 1.85, glass, 0.6); g.box(-1.6, 2.2, 0, 2.4, 0.06, 1.8, white, 0, 'frbltu'); g.beam([0.6, 2.1, 0], [0.6, 12.6, 0], 0.09, chrome, 5); g.tube([[0.56, 3.1, 0], [-3.9, 3.2, 0]], 0.18, 5, tile(L.PLASTER, 0x2f6f86, 20), 0.12); g.box(0.6, 12.7, 0, 0.07, 0.09, 0.07, light(0xffffff, 110));
    }
}
export const KINDS = ['palm', 'tree', 'lamp', 'post', 'bench', 'cafe', 'planter', 'bollard', 'car', 'sunbed', 'signal', 'boat0', 'boat1', 'boat2', 'boat3', 'boat4', 'palmFar', 'treeFar', 'seats', 'shades', 'goods'];
export function prop(id, fine = true) {
    const g = new Mesh(400), n = fine ? 8 : 5;
    if (id === 'palm') { trunk(g, fine); fronds(g, fine ? 19 : 10, fine ? 4 : 2, fine ? 1 : 0.6); }
    else if (id === 'palmFar') { g.tube([[0, 0, 0], [0.5, 7.7, 0]], 0.2, 3, M.bark, 0.13); for (let k = 0; k < 5; k++) { const a = k * 1.2566, d = [Math.cos(a), Math.sin(a)], w = 1.5, m = leaf(L.FROND, [0.86, 0.86, 0.86]), P = [[0, 7.7], [1.9, 8.5], [3.5, 6.6]], base = g.count; for (const [r, y] of P) for (const q of [-1, 1]) g.vertex([0.5 + d[0] * r - d[1] * w * q, y - 0.15 * Math.abs(q), d[1] * r + d[0] * w * q], d[0] * 0.3, 0.95, d[1] * 0.3, r / 3.6, q > 0 ? 1 : 0, m); for (const o of [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]) g.index(base + o); } }
    else if (id === 'treeFar') { g.tube([[0, 0, 0], [0, 3.6, 0]], 0.15, 3, M.bark, 0.1); crown(g, 7, 2.3); }
    else if (id === 'tree') { g.tube([[0, 0, 0], [0.06, 1.6, 0], [0, 3.3, 0.05]], 0.17, fine ? 7 : 4, { ...M.bark, c: [0.5, 0.45, 0.4] }, 0.1); if (fine) for (const a of [0.5, 2.6, 4.6]) g.beam([0, 2.6, 0], [1.1 * Math.cos(a), 4.6, 1.1 * Math.sin(a)], 0.07, { ...M.bark, c: [0.5, 0.45, 0.4] }, 4); g.cylinder(0, 0, 0, 0.62, 0.62, 0.05, 8, tile(L.GRAVEL, 0x6b5a45, 20)); crown(g, fine ? 30 : 11, fine ? 1.35 : 2.0); }
    else if (id === 'lamp') {        // 8.5 m: a mast that bends over the street (+z is away from it)
        g.cylinder(0, 0, 0, 0.17, 0.14, 0.7, n, iron); g.tube([[0, 0.7, 0], [0, 6.8, 0], [0, 8.1, -0.45], [0, 8.5, -1.5]], 0.085, fine ? 6 : 4, white, 0.055); g.box(0, 8.46, -1.95, 0.17, 0.05, 0.55, white, 0, 'frblt'); g.box(0, 8.41, -1.95, 0.13, 0.012, 0.48, light(0xffe0b4, 150), 0, 'frblu');
        g.tube([[0, 1.2, 0.115], [0, 6.4, 0.09]], 0.02, 3, light(0x8fd8ff, 90)); if (fine) { g.box(0, 4.7, 0.42, 0.02, 0.022, 0.42, iron, 0, 'frbltu'); g.box(0, 4.05, 0.45, 0.012, 0.62, 0.3, tile(L.PLASTER, 0x2c8f95, 20), 0, 'frbl'); }
    } else if (id === 'post') {      // 3.4 m lantern of the walks
        g.cylinder(0, 0, 0, 0.13, 0.1, 0.25, n, iron); g.cylinder(0, 0.25, 0, 0.055, 0.045, 2.5, fine ? 6 : 4, iron, false); g.cylinder(0, 2.75, 0, 0.12, 0.17, 0.565, n, light(0xffe2b6, 130), false); g.cylinder(0, 3.25, 0, 0.27, 0.22, 0.07, n, iron); g.cylinder(0, 2.7, 0, 0.16, 0.16, 0.05, n, iron);
    } else if (id === 'bench') {
        const S = fine ? [[0.26, 0.42], [0.14, 0.45], [0.02, 0.455], [-0.1, 0.45], [-0.22, 0.47], [-0.3, 0.6], [-0.34, 0.74], [-0.38, 0.88]] : [[0.1, 0.45], [-0.17, 0.455], [-0.33, 0.6]];
        for (const [z, y] of S) g.box(0, y, z, 1.05, y > 0.5 ? (fine ? 0.055 : 0.16) : 0.02, y > 0.5 ? 0.018 : fine ? 0.052 : 0.15, wood, 0, 'frbltu'); for (const x of [-0.8, 0.8]) { g.box(x, 0.21, 0, 0.04, 0.21, 0.24, white); if (fine) g.box(x, 0.66, -0.33, 0.025, 0.26, 0.03, white); }
    } else if (id === 'cafe') {     // a table, four chairs and a parasol, 1.45 m round
        const cloth = tint, rib = 8; g.cylinder(0, 0, 0, 0.32, 0.28, 0.08, n, iron); g.cylinder(0, 0.08, 0, 0.032, 0.032, 2.82, 5, wood, false); g.cylinder(0, 0.72, 0, 0.44, 0.44, 0.035, fine ? 12 : 6, white);
        const P = r => Array.from({ length: rib }, (_, k) => [r * Math.cos(-k / rib * TAU), r * Math.sin(-k / rib * TAU)]), O = P(1.55); for (let k = 0; k < rib; k++) { const a = O[k], b = O[(k + 1) % rib], A = [a[0], 2.32, a[1]], B = [b[0], 2.32, b[1]], T = [0, 2.92, 0]; g.facet(A, B, T, cloth); g.facet(B, A, T, { ...cloth, c: cloth.c.map(v => v * 0.55) }); for (let q = 1; q < 4; q++) g.nor.set([10, 120, 10, 0], (g.count - q) * 4);   // the sun shines through the cloth
            if (fine) { g.panel([a[0], 2.16, a[1]], [b[0], 2.16, b[1]], B, A, cloth); } }
        for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4, s = Math.sin(a), c = Math.cos(a), x = 0.78 * s, z = 0.78 * c; g.box(x, 0.44, z, 0.21, 0.02, 0.2, wood, a, 'frblt'); g.box(x + 0.2 * s, 0.68, z + 0.2 * c, 0.2, 0.17, 0.015, wood, a, 'frblt'); if (fine) for (const q of [-1, 1]) g.box(x + q * 0.18 * c, 0.22, z - q * 0.18 * s, 0.016, 0.22, 0.17, iron, a, 'frbl'); else g.box(x, 0.21, z, 0.05, 0.22, 0.05, iron, a, 'frbl'); }
        g.box(0.05, 0.80, 0.02, 0.035, 0.045, 0.035, light(0xffd08a, 110));
    } else if (id === 'planter') { g.cylinder(0, 0, 0, 0.5, 0.62, 0.62, fine ? 12 : 7, white, false); g.cylinder(0, 0.56, 0, 0.58, 0.58, 0.02, fine ? 12 : 7, M.flowers); if (fine) for (let k = 0; k < 7; k++) { const a = k * 0.9; g.box(0.28 * Math.cos(a), 0.78 + 0.05 * (k % 2), 0.28 * Math.sin(a), 0.2, 0.18, 0.2, M.flowers, a); } }
    else if (id === 'bollard') { g.cylinder(0, 0, 0, 0.16, 0.13, 0.43, n, iron, false); g.cylinder(0, 0.32, 0, 0.22, 0.2, 0.12, n, iron); }
    else if (id === 'car') car(g, fine);
    else if (id === 'sunbed') { for (const x of [-0.75, 0.75]) { g.box(x, 0.3, 0.1, 0.34, 0.04, 0.95, cream(), 0, 'frblt'); const P = [[x - 0.34, 0.33, -0.55], [x + 0.34, 0.33, -0.55], [x + 0.34, 0.78, -1.0], [x - 0.34, 0.78, -1.0]]; g.panel(P[0], P[1], P[2], P[3], cream()); g.panel(P[1], P[0], P[3], P[2], cream()); for (const z of [-0.7, 0.9]) g.box(x, 0.14, z, 0.3, 0.14, 0.03, wood); } g.cylinder(0, -0.2, -0.3, 0.03, 0.03, 2.94, 5, wood, false); const R = 9, T = [0, 2.75, -0.3]; for (let k = 0; k < R; k++) { const a = -k / R * TAU, b = -(k + 1) / R * TAU, A = [1.4 * Math.cos(a), 2.15, 1.4 * Math.sin(a) - 0.3], B = [1.4 * Math.cos(b), 2.15, 1.4 * Math.sin(b) - 0.3], m = tile(L.TIMBER, 0xe0c388, 9); g.facet(A, B, T, m); g.facet(B, A, T, m); } }
    else if (id === 'signal') {      // mast at the kerb, arm over the street (-x), lenses towards the drivers (+z)
        const dark = tile(L.PLASTER, 0x181c1e, 20); g.cylinder(0, 0, 0, 0.19, 0.15, 0.45, n, iron); g.tube([[0, 0.45, 0], [0, 5.3, 0], [-0.5, 5.95, 0], [-5.6, 6.1, 0]], 0.085, fine ? 6 : 4, white, 0.05);
        const HUE = [0xff2a18, 0xffb01c, 0x2cf07c, 0xff3a22, 0xf2fff4], lens = (x, y, z, c, r, turn) => { const m = { l: 0, k: 5, t: 0, p: 0, c: light(HUE[c]).c }, s = Math.sin(turn), q = Math.cos(turn), P = Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) * TAU / 8, u = r * Math.cos(a), v = r * Math.sin(a); return [x + u * q, y + v, z - u * s]; }), base = g.count; for (const p of P) g.vertex(p, s, 0, q, c + 0.5, 0.5, m); for (let k = 1; k < 7; k++) { g.index(base); g.index(base + k); g.index(base + k + 1); } };
        for (const [x, y] of [[-5.3, 5.5], [0, 3.7]]) { const z = x ? 0.16 : 0.2; g.box(x, y, z, 0.19, 0.54, 0.12, dark, 0, 'frbltu'); for (let k = 0; k < 3; k++) { lens(x, y + 0.35 - k * 0.35, z + 0.125, k, 0.125, 0); if (fine) g.box(x, y + 0.49 - k * 0.35, z + 0.19, 0.14, 0.012, 0.08, dark, 0, 'frbltu'); } }
        g.box(-0.18, 2.45, 0, 0.11, 0.28, 0.16, dark, 0, 'frbltu'); for (const c of [3, 4]) lens(-0.292, 2.58 - (c - 3) * 0.26, 0, c, 0.1, -Math.PI / 2);
    } else if (id.startsWith('boat')) boat(g, +id[4], fine);
    else if (['seats', 'shades', 'goods'].includes(id)) setGeo(g, id, (hex, wood) => tile(wood ? L.TIMBER : L.PLASTER, hex, wood ? 14 : 20, wood ? 1.15 : 1), fine);
    return g;
}
const cream = () => tile(L.PLASTER, 0xfaf3e2, 20);
