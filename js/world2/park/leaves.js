// T-060: the trees of the park. The shapes and the picture sheet are those of the mountain (../hill/trees.js, ../hill/paint.js) with two
// palms added; here they are laid out as vertices, tile by tile, each tree with its own size, turn and colour. aMat = (LEAF or FAR, how
// much it sways, 0, 0); colour: tint times shade, halved and as a root (material.js squares it).
import { Quads, boxOf } from '../forest/trees.js';
import { F } from '../forest/paint.js';
import { model, COUNT } from '../hill/trees.js';
import { BARK, SHEET } from '../hill/paint.js';
import { TAU, mix, clamp } from './plan.js';
const { sin, cos, sqrt } = Math, hyp = Math.hypot, unit = (x, y, z) => { const l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; };
export const FORMS = COUNT + 2, LEAF = 20, FARLEAF = 21;
const TINT = [[0.17, 0.36, 0.07], [0.13, 0.25, 0.055], [0.98, 0.46, 0.58], [0.46, 0.47, 0.08], [0.55, 0.68, 0.58]];
function palm(k, near) {
    const Q = new Quads(400), H = k ? 8.4 : 10.6, lean = k ? 1.5 : 0.8, at = t => [lean * t * t, H * t, 0.3 * sin(t * 3)], n = near ? 7 : 3, sides = near ? 7 : 4;
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), r0 = mix(0.27, 0.15, i / n) * (i ? 1 : 1.35), r1 = mix(0.27, 0.15, (i + 1) / n); for (let j = 0; j < sides; j++) { const u = j / sides * TAU, v = (j + 1) / sides * TAU, p = (c, r, t) => [c[0] + cos(t) * r, c[1] - (i ? 0 : c === a ? 0.6 : 0), c[2] + sin(t) * r]; Q.add(p(a, r0, u), p(a, r0, v), p(b, r1, v), p(b, r1, u), [[cos(u), 0.1, sin(u)], [cos(v), 0.1, sin(v)], [cos(v), 0.1, sin(v)], [cos(u), 0.1, sin(u)]], BARK, [j / sides, i % 2, (j + 1) / sides, 1 - i % 2], 1.0, 0); } }
    const top = at(1), m = near ? 17 : 11; for (let i = 0; i < m; i++) { const a = i * 2.39996, up = 1.0 - 1.35 * i / m, L = 3.5 + 0.6 * sin(i * 3.1), W = near ? 0.72 : 0.95, seg = near ? 4 : 2, c = cos(a), s = sin(a), P = t => { const d = L * t * (1 - 0.18 * t), y = L * (up * t * 0.62 - 0.62 * t * t); return [top[0] + c * d, top[1] + y + 0.1, top[2] + s * d]; }, side = [-s, 0, c]; for (let q = 0; q < seg; q++) { const t0 = q / seg, t1 = (q + 1) / seg, A = P(t0), B = P(t1), w = (p, e, dy) => [p[0] + side[0] * e, p[1] + dy, p[2] + side[2] * e]; for (const e of [-1, 1]) { const N = unit(c * 0.4 + side[0] * e * 0.4, 0.8, s * 0.4 + side[2] * e * 0.4); Q.add(w(A, e * W, -0.3), w(B, e * W, -0.3), B, A, N, F.bough2, [0.05 + 0.95 * t0, e < 0 ? 0 : 1, 0.05 + 0.95 * t1, 0.5], [0.7 + 0.4 * t0, 0.75 + 0.45 * t1, 0.95, 0.8], [0.6 * t0, 0.6 * t1, 0.6 * t1, 0.6 * t0]); } } }
    return Q;
}
export const shape = (v, form, box = null) => v < COUNT ? model(v, form, box) : palm(v - COUNT, form === 0); export { boxOf };
let NEAR = null, MID = null, BOXES = null;
export function shapes() { if (!NEAR) { NEAR = Array.from({ length: FORMS }, (_, i) => shape(i, 0)); BOXES = NEAR.map(boxOf); MID = Array.from({ length: FORMS }, (_, i) => i < COUNT ? shape(i, 1, BOXES[i]) : shape(i, 1)); } return { near: NEAR, mid: MID, boxes: BOXES }; }
export const FAR_ = { size: 1024, w: 128, h: 256, cols: 8 };
// Quads of a tree -> vertices of the kit K. t: [x, y, z, form, size, turn, tint, chance].
function plant(K, Q, t, light, only = 0) {
    const [x, y, z, form, size, turn, kind, h] = t, c = cos(turn) * size, s = sin(turn) * size, own = form < 3 || form === 6 || form === 7 ? [1.05, 1.15, 0.9] : form >= COUNT ? [1.5, 1.75, 0.9] : TINT[kind], b = 0.88 + 0.26 * h, bark0 = BARK[0] / SHEET, bark1 = (BARK[0] + BARK[2]) / SHEET, by0 = BARK[1] / SHEET;
    for (let q = 0; q < Q.n; q++) {
        const far = Q.k[q]; if (only && !far) continue; const u = Q.t[q * 8], v = Q.t[q * 8 + 1], wood = !far && v > by0 && u >= bark0 && u <= bark1 || !far && v > 0.75 && u < 0.5, C = wood ? [0.85, 0.72, 0.6] : own, V = []; if (!only && !far) { let lo = 9e9; for (let k = 0; k < 4; k++) lo = Math.min(lo, Q.p[(q * 4 + k) * 3 + 1]); void lo; }
        for (let k = 0; k < 4; k++) { const i = q * 4 + k, X = Q.p[i * 3], Y = Q.p[i * 3 + 1], Z = Q.p[i * 3 + 2], a = Q.m[i * 3], e = Q.m[i * 3 + 1], d = Q.m[i * 3 + 2], m = Q.s[i] * b * 0.5; K.pen([sqrt(clamp(C[0] * m, 0, 1)), sqrt(clamp(C[1] * m, 0, 1)), sqrt(clamp(C[2] * m, 0, 1))], far ? FARLEAF : LEAF, clamp(Q.f[i], 0, 1) * 255); K.light = light; V.push(K.v([x + X * c + Z * s, y + Y * size, z - X * s + Z * c], [a * c + d * s, e * size, -a * s + d * c], Q.t[i * 2], Q.t[i * 2 + 1])); }
        K.tri(V[0], V[1], V[2]); K.tri(V[0], V[2], V[3]);
    }
}
// Two crossed cards with the picture of the tree.
const CARDS = []; function cards(form) { if (CARDS[form]) return CARDS[form]; const Q = new Quads(2), [hw, hh] = shapes().boxes[form], S = FAR_; for (let s = 0; s < 2; s++) { const n = form * 2 + s, X = n % S.cols * S.w, Y = Math.floor(n / S.cols) * S.h, e = s ? [0, 0, 1] : [1, 0, 0], P = (a, y) => [e[0] * a * hw, y, e[2] * a * hw], N = a => [e[0] * a * 0.7 + (s ? 0.3 : 0), 0.6, e[2] * a * 0.7 + (s ? 0 : 0.3)], q = Q.n; Q.add(P(-1, 0), P(1, 0), P(1, hh), P(-1, hh), [N(-1), N(1), N(1), N(-1)], [0, 0, 1, 1], [0, 0, 1, 1], 1, [0, 0, 0.5, 0.5]); Q.k[q] = 1; const x0 = (X + 0.5) / S.size, x1 = (X + S.w - 0.5) / S.size, y0 = (Y + 0.5) / S.size, y1 = (Y + S.h - 0.5) / S.size; Q.t.set([x0, y1, x1, y1, x1, y0, x0, y0], q * 8); } return CARDS[form] = Q; }
export function trees(K, list, lod, lit) { const S = shapes(); for (const t of list) { const l = lit ? lit(t[0], t[2]) : 0; if (lod === 2) plant(K, cards(t[3]), t, l); else plant(K, lod ? S.mid[t[3]] : S.near[t[3]], t, l); } }
