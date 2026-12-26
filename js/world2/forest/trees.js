// T-045: the trees and what grows under them, built from quads: tapered trunks with a root flare, boughs in uneven whorls
// (a bent roof of needles with a curtain of hanging shoots below it), limbs with clusters of leaves. Each in a near and a
// middle form; the far form is painted from the near one. All quads of all forms lie in one texture that the vertex shader
// reads (material.js); the pictures are the fields of paint.js.
import { F, SHEET, FAR } from './paint.js';
import { mulberry } from './random.js';

const TAU = 2 * Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
export class Quads {
    constructor(max = 1600) { this.n = 0; this.max = max; this.p = new Float32Array(max * 12); this.m = new Float32Array(max * 12); this.t = new Float32Array(max * 8); this.s = new Float32Array(max * 4); this.f = new Float32Array(max * 4); this.k = new Uint8Array(max); }
    // Four corners in turn; uv: field and its part [u0, v0, u1, v1], corners (u0,v0) (u1,v0) (u1,v1) (u0,v1).
    add(a, b, c, d, n, field, uv, shade, flex) {
        if (this.n >= this.max) return; const q = this.n++, P = [a, b, c, d], i = 0.6; let [u0, v0, u1, v1] = uv; const fx = field[0], fy = field[1], w = field[2], h = field[3], U = [u0, u1, u1, u0], V = [v0, v0, v1, v1];
        for (let k = 0; k < 4; k++) { this.p.set(P[k], (q * 4 + k) * 3); this.m.set(Array.isArray(n[0]) ? n[k] : n, (q * 4 + k) * 3); this.t[(q * 4 + k) * 2] = (fx + clamp(U[k] * w, i, w - i)) / SHEET; this.t[(q * 4 + k) * 2 + 1] = (fy + clamp(V[k] * h, i, h - i)) / SHEET; this.s[q * 4 + k] = Array.isArray(shade) ? shade[k] : shade; this.f[q * 4 + k] = Array.isArray(flex) ? flex[k] : flex; }
    }
}
// The picture of the whole tree (paint.js, far) on two cards that cross in its middle: what fills the gaps between the few
// boughs of the middle form.
function crossed(Q, v, [hw, hh]) {
    for (let s = 0; s < 2; s++) {
        const n = v * 2 + s, X = n % FAR.cols * FAR.w, Y = Math.floor(n / FAR.cols) * FAR.h, q = Q.n, e = s ? [0, 0, 1] : [1, 0, 0], P = (a, y) => [e[0] * a * hw, y, e[2] * a * hw], N = a => [e[0] * a * 0.7 + (s ? 0.3 : 0), 0.6, e[2] * a * 0.7 + (s ? 0 : 0.3)];
        Q.add(P(-1, 0), P(1, 0), P(1, hh), P(-1, hh), [N(-1), N(1), N(1), N(-1)], [0, 0, 1, 1], [0, 0, 1, 1], 1, [0, 0, 0.8, 0.8]); Q.k[q] = 1;
        const x0 = (X + 0.5) / FAR.size, x1 = (X + FAR.w - 0.5) / FAR.size, y0 = (Y + 0.5) / FAR.size, y1 = (Y + FAR.h - 0.5) / FAR.size; Q.t.set([x0, y1, x1, y1, x1, y0, x0, y0], q * 8);
    }
}
const unit = (x, y, z) => { const l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; }, cross = (a, b) => unit(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// A round thing along points [x, y, z, radius]; bark is mirrored from ring to ring, so that it has no seam.
function tube(Q, pts, sides, field, { shade = 1, tile = 2.2, flex = 0, foot = 0 } = {}) {
    const rings = pts.map(([x, y, z, r], i) => { const o = pts[Math.min(pts.length - 1, i + 1)], p = pts[Math.max(0, i - 1)], t = unit(o[0] - p[0], o[1] - p[1], o[2] - p[2]), u = cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t), v = cross(t, u); return Array.from({ length: sides + 1 }, (_, k) => { const a = k / sides * TAU, n = unit(u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)), e = foot && i === 0 ? r * (1 + 0.35 * Math.sin(a * 5 + 1)) : r; return [[x + n[0] * e, y + n[1] * e, z + n[2] * e], n]; }); });
    let s = 0; for (let i = 1; i < pts.length; i++) { const l = hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]) / tile, a = Math.min(1, l), v = i % 2 ? [1, 1 - a] : [1 - a, 1]; s += l; for (let k = 0; k < sides; k++) { const p = rings[i - 1], q = rings[i], m = k % 2 ? [1, 0] : [0, 1], S = foot && i === 1 ? 0.62 : 1; Q.add(p[k][0], p[k + 1][0], q[k + 1][0], q[k][0], [p[k][1], p[k + 1][1], q[k + 1][1], q[k][1]], field, [m[0], v[0], m[1], v[1]], [shade * S, shade * S, shade, shade], flex); } }
}
const trunkAt = (T, y) => { const t = clamp(y / T.h, 0, 1), k = Math.pow(t, 1.6); return [T.bx * k + T.sx * Math.sin(t * 5.3 + T.ph) * 0.12, y, T.bz * k + T.sx * Math.cos(t * 4.1 + T.ph) * 0.12]; };
const girth = (T, y) => T.r * Math.pow(clamp(1 - y / (T.h * 1.02), 0, 1), 0.85) + 0.018;
function trunk(Q, T, sides, rings, field, shade = 1) { const f = [-0.9, 0.12, 0.75], P = f.map((y, i) => [...trunkAt(T, Math.max(0, y)).map((v, k) => k === 1 ? y : v), T.r * [1.75, 1.42, 1.08][i]]); for (let i = 1; i <= rings; i++) { const y = 0.75 + (T.h * 0.97 - 0.75) * Math.pow(i / rings, 0.9); P.push([...trunkAt(T, y), girth(T, y)]); } tube(Q, P, sides, field, { shade, foot: 1 }); }

// ---- conifers
export const CONIFERS = {
    spruce: { h: 23, base: 1.0, rad: 4.5, pow: 0.86, r: 0.40, low: -0.42, high: 0.55, sag: 0.30, gap: [0.74, 0.40], per: [5, 6], wide: 0.60, drop: 0.36, field: ['bough', 'bough2'], bark: 'barkS' },
    tall: { h: 29, base: 3.6, rad: 3.0, pow: 0.66, r: 0.42, low: -0.62, high: 0.35, sag: 0.26, gap: [0.78, 0.46], per: [5, 5], wide: 0.68, drop: 0.46, field: ['bough', 'bough2'], bark: 'barkS' },
    fir: { h: 12, base: 0.35, rad: 2.7, pow: 0.92, r: 0.19, low: -0.06, high: 0.72, sag: 0.12, gap: [0.50, 0.32], per: [5, 6], wide: 0.66, drop: 0.24, field: ['bough2', 'bough2'], bark: 'barkS' },
    pine: { h: 27, base: 11.2, rad: 2.7, pow: 0.55, r: 0.33, low: -0.18, high: 0.75, sag: 0.05, gap: [0.80, 0.52], per: [4, 5], wide: 0.86, drop: 0.42, field: ['pine', 'pine'], bark: 'barkP' }
};
// kind, variant, form (0 near, 1 middle)
function conifer(kind, variant, form, index, box) {
    const D = CONIFERS[kind], r = mulberry(1000 + variant * 77 + kind.length * 13 + kind.charCodeAt(0)), Q = new Quads(1500), near = form === 0, v = variant - 1;
    const h = D.h * (1 + v * 0.07), rad = D.rad * (1 - v * 0.12 + (r() - 0.5) * 0.06), base = D.base * (1 + (r() - 0.5) * 0.5), T = { h, r: D.r * (1 + v * 0.1), bx: (r() - 0.5) * 0.7, bz: (r() - 0.5) * 0.7, sx: kind === 'pine' ? 1.5 : 0.6, ph: r() * 6 };
    if (!near) crossed(Q, index, box); const from = Q.n; trunk(Q, T, near ? 8 : 4, near ? 6 : 2, F[D.bark]);
    // The middle form has fewer boughs: inside the crown its trunk is dark, or it would show through them as a line.
    if (!near && kind !== 'pine') for (let i = from * 4; i < Q.n * 4; i++) { const y = Q.p[i * 3 + 1]; if (y > 0.5) Q.s[i] *= y > 2 ? 0.22 : kind === 'tall' ? 0.55 : 0.3; }
    // What the eye must not look through: a dark body of old needles round the trunk, uneven, well inside the boughs. (In the middle
    // form the crossed pictures do that.)
    if (near) { const n = 7, m = 6, y0 = base + (kind === 'pine' ? 1.6 : 0.5), y1 = h - (kind === 'pine' ? 3.5 : 1.4), R = Array.from({ length: m + 1 }, (_, i) => { const t = i / m, y = mix(y0, y1, t), c = trunkAt(T, y), q = rad * (kind === 'pine' ? 0.17 * Math.sin(Math.PI * clamp(t * 0.86 + 0.10, 0, 1)) : 0.27 * Math.pow(1 - t, D.pow)) + 0.05; return Array.from({ length: n + 1 }, (_, k) => { const a = k % n / n * TAU + i * 0.4, e = q * (0.8 + 0.4 * ((k % n * 7 + i * 5) % 5) / 5); return [c[0] + Math.cos(a) * e, y + ((k % n) % 2 - 0.5) * 0.5, c[2] + Math.sin(a) * e]; }); });
        for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU + i * 0.4; Q.add(R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k], unit(Math.cos(a), 0.2, Math.sin(a)), F.mass, [k % 2 ? 1 : 0, 1, k % 2 ? 0 : 1, 0], 0.62, 0.2); } }
    let y = base, i = 0, turn = r() * TAU; const all = [];
    while (y < h - 0.9) {
        const t = (y - base) / (h - base), n = Math.round(mix(D.per[0], D.per[1], r())) - (t > 0.86 ? 1 : 0); turn += 2.4 + (r() - 0.5) * 0.8;
        // A tier may be thin or stick out: the outline is never a cone.
        const tier = 1 + (r() - 0.5) * 0.34 - (r() < 0.10 ? 0.28 : 0), round = kind === 'pine' ? Math.pow(Math.sin(Math.PI * clamp(0.24 + t * 0.74, 0, 1)), 0.75) : Math.pow(1 - t, D.pow) * (t < 0.10 ? 0.80 + 2 * t : 1);
        for (let j = 0; j < n; j++) { if (r() < 0.05) continue; const L = Math.max(0.5, rad * round * tier * (0.74 + r() * 0.42) + 0.32); all.push({ y: y + (r() - 0.5) * 0.62 * mix(D.gap[0], D.gap[1], t) * 1.5, a: turn + j / n * TAU + (r() - 0.5) * 0.7, L, t, up: mix(D.low, D.high, Math.pow(t, 0.75)) + (r() - 0.5) * 0.28, roll: (r() - 0.5) * 0.7, k: r(), f: r() < 0.5 ? 0 : 1 }); }
        y += mix(D.gap[0], D.gap[1], t) * (0.72 + r() * 0.56); i++;
    }
    // Under the crown of the pine: dead boughs and stubs.
    if (kind === 'pine') { const n = near ? 13 : 5; for (let k = 0; k < n; k++) { const q = 2.6 + (base - 2) * (k + r()) / n, a = k * 2.4 + r(), L = 0.5 + r() * (0.5 + 1.1 * q / base), c = trunkAt(T, q), g = girth(T, q), d = [Math.cos(a), -0.25 + r() * 0.3, Math.sin(a)], s = [0, 0.32 * L, 0], p0 = add(c, d, g * 0.8), p1 = add(c, d, g + L); Q.add(add(p0, s, -1), add(p1, s, -1), add(p1, s), add(p0, s), unit(d[0], 0.5, d[2]), F.dead, [0, 1, 1, 0], 0.8, 0.1); } }
    const step = near ? 1 : Math.max(1, all.length / 62); let use = 0;
    all.forEach((b, n) => {
        if (!near) { use += 1; if (use < step) return; use -= step; }
        const field = F[D.field[b.f]], L = b.L * (near ? 1 : 1.05), W = Math.min(L * D.wide * (near ? 1 : 1.35), near ? 2.7 : 3.4) * (0.85 + b.k * 0.3), ca = Math.cos(b.a), sa = Math.sin(b.a), c = trunkAt(T, b.y), g = girth(T, b.y) * 0.5, sg = D.sag * (1 - b.t) * L, up = Math.tan(clamp(b.up, -1, 1.0));
        const at = q => { const d = g + L * q * (1 - 0.12 * Math.abs(up)); return [c[0] + ca * d, b.y + up * L * q * 0.62 - sg * (2.1 * q * q - 1.55 * q * q * q) + 0.10 * L * q * q * q, c[2] + sa * d]; }, side = unit(-sa, b.roll, ca);
        // Light as on a round crown: from the axis outwards and up; darker inside, under the tiers and low down.
        const nor = (q, s) => unit(ca * (0.35 + 0.65 * q) - sa * s * 0.45, 0.42 + 0.25 * b.t, sa * (0.35 + 0.65 * q) + ca * s * 0.45), sh = q => (0.30 + 0.78 * Math.pow(q, 0.9)) * (0.80 + 0.24 * b.t) * (0.88 + 0.22 * b.k), fl = q => (0.12 + 0.88 * q) * Math.min(1, L / 3.2) * (0.5 + 0.5 * b.t);
        const cuts = near && L > 2.0 ? [0, 0.52, 1] : [0, 1], V = near ? -0.24 : -0.16;
        for (let k = 1; k < cuts.length; k++) {
            const q0 = cuts[k - 1], q1 = cuts[k], A = at(q0), B = at(q1), dy = [0, V * W / 2, 0], e = s => [add(add(A, side, s * W / 2), dy), add(add(B, side, s * W / 2), dy)];
            if (!near && !(n % 2)) continue;
            if (near) for (const s of [-1, 1]) { const [E, G] = e(s); Q.add(E, G, B, A, [nor(q0, s), nor(q1, s), nor(q1, 0), nor(q0, 0)], field, [q0, s < 0 ? 0 : 1, q1, 0.5], [sh(q0) * 0.90, sh(q1) * 0.98, sh(q1) * 1.08, sh(q0) * 0.96], [fl(q0), fl(q1), fl(q1), fl(q0)]); }
            else { const [E, G] = e(-1), [H, I] = e(1); Q.add(E, G, I, H, [nor(q0, -1), nor(q1, -1), nor(q1, 1), nor(q0, 1)], field, [q0, 0, q1, 1], [sh(q0), sh(q1), sh(q1), sh(q0)], [fl(q0), fl(q1), fl(q1), fl(q0)]); }
        }
        // The curtain under it, along the bough and across it, so that a bough is as thick from its end as from its side; the
        // pine has tufts there.
        const pine = kind === 'pine', d = L * D.drop * (near ? 1.12 : 1.3) * (0.8 + b.k * 0.45), f = pine ? F.pine : F.hang, u = [0, pine ? d * 0.8 : d * 0.26, 0], A = at(0.02), M = at(0.6), B = at(1), dark = [sh(0) * 0.96, sh(1), sh(1) * 0.80, sh(0) * 0.62];
        if (near ? L > 0.75 : n % 2) { const o = add([0, pine ? -d * 0.8 : -d, 0], side, (b.k - 0.5) * d * 0.5); Q.add(add(A, u), add(B, u), add(B, o), add(A, o), [nor(0, 0), nor(1, 0), nor(1, 0), nor(0, 0)], f, [0, 0, 1, 1], dark, [fl(0), fl(1), fl(1), fl(0)]); }
        if (near ? L > 1.49 : !(n % 2)) for (const e of [-1, 1]) { const w = W * (near ? 0.78 : 0.70), o = [ca * d * 0.2, pine ? -d * 0.8 : -d, sa * d * 0.2], G = add(add(M, side, e * w), [ca * -0.10 * L, -0.30 * w, sa * -0.10 * L]), n1 = unit(ca * 0.8 - sa * e * 0.5, 0.45, sa * 0.8 + ca * e * 0.5); Q.add(add(M, u), add(G, u), add(G, o), add(M, o), [nor(0.8, 0), nor(0.8, e), n1, n1], f, [pine ? 0.2 : 0.04, 0, 1, 1], [sh(0.8), sh(0.85), sh(0.8) * 0.78, sh(0.7) * 0.70], fl(0.7)); }
    });
    // The leader.
    { const c = trunkAt(T, h - 2.0), top = [c[0], h + 0.55, c[2]], w = kind === 'pine' ? 0.75 : 0.52; for (let k = 0; k < (near ? 3 : 2); k++) { const a = k / (near ? 3 : 2) * Math.PI, s = [Math.cos(a) * w, 0, Math.sin(a) * w], n = unit(-s[2], 0.8, s[0]); Q.add(add(c, s, -1), add(top, s, -1), add(top, s), add(c, s), n, F[D.field[1]], [0.12, 0, 1, 1], [0.95, 1.12, 1.12, 0.95], [0.5, 1, 1, 0.5]); } }
    return Q;
}

// ---- aspen and birch: a pale trunk, limbs, clusters of leaves on them
export const BROAD = { aspen: { h: 17, r: 0.20, base: 5.0, rad: 2.6, field: 'aspen', bark: 'barkA', stems: 1 }, birch: { h: 15, r: 0.15, base: 3.2, rad: 3.0, field: 'birch', bark: 'barkB', stems: 2 } };
function broadleaf(kind, variant, form, index, box) {
    const D = BROAD[kind], r = mulberry(7000 + variant * 91 + kind.charCodeAt(0)), Q = new Quads(1400), near = form === 0, h = D.h * (0.94 + variant * 0.12), clumps = []; if (!near) crossed(Q, index, box);
    for (let s = 0; s < (kind === 'birch' ? 2 + variant : 1); s++) {
        const H = h * (1 - s * 0.14), ang = s * 2.3 + r(), T = { h: H, r: D.r * (1 - s * 0.2), bx: Math.cos(ang) * (s ? 2.6 : 0.8), bz: Math.sin(ang) * (s ? 2.6 : 0.8), sx: 2.2, ph: r() * 6 }; trunk(Q, T, near ? 7 : 3, near ? 6 : 3, F[D.bark]);
        const limbs = near ? (s ? 8 : 15) : 0; const n = s ? 8 : 15; for (let k = 0; k < n; k++) {
            const t = (k + r() * 0.8) / n, y = mix(D.base, H * 0.93, t), a = k * 2.4 + r() * 0.9, L = D.rad * (0.45 + 0.62 * Math.sin(Math.PI * clamp(0.16 + t * 0.80, 0, 1))) * (0.7 + r() * 0.5) * (s ? 0.75 : 1), c = trunkAt(T, y), up = 0.55 + 0.6 * t + r() * 0.3, e = [c[0] + Math.cos(a) * L, y + L * up, c[2] + Math.sin(a) * L], m = [mix(c[0], e[0], 0.5), mix(y, e[1], 0.5) - 0.10 * L, mix(c[2], e[2], 0.5)];
            if (k < limbs) tube(Q, [[...c, girth(T, y) * 0.55], [...m, girth(T, y) * 0.32], [...e, 0.012]], 3, F[D.bark], { shade: 0.8, flex: 0.25 });
            for (const [q, w] of [[0.55, 0.9], [0.98, 1.0]]) clumps.push([mix(c[0], e[0], q), mix(y, e[1], q), mix(c[2], e[2], q), w * (0.85 + 0.4 * r()) * (1.15 - 0.35 * t)]);
        }
        clumps.push([...trunkAt(T, H * 0.97), 0.8], [...trunkAt(T, H * 0.86), 1]);
    }
    const mid = h * 0.60, per = near ? 9 : kind === 'birch' ? 1.5 : 2.6; let owe = 0;
    clumps.forEach(([x, y, z, w], i) => { owe += per; while (owe >= 1) { owe--;
        const a = r() * TAU, d = near ? w * 0.95 * Math.sqrt(r()) : 0.3 * w, p = [x + Math.cos(a) * d, y + (r() - 0.5) * w * 1.3, z + Math.sin(a) * d], S = (near ? 0.72 + r() * 0.34 : 1.15 + r() * 0.4) * (0.75 + 0.3 * w), n = unit(p[0] * 0.9, (p[1] - mid) * 0.35 + 1.0, p[2] * 0.9), th = r() * TAU, tilt = (r() - 0.35) * 1.1, u = [Math.cos(th), 0, Math.sin(th)], v = unit(-Math.sin(th) * Math.sin(tilt), Math.cos(tilt), Math.cos(th) * Math.sin(tilt));
        const out = clamp(hyp(p[0], p[2]) / D.rad, 0, 1), sh = (0.62 + 0.40 * out) * (0.80 + 0.26 * clamp((p[1] - D.base) / (h - D.base), 0, 1)), P = (s, t) => add(add(p, u, s * S), v, t * S), m = r() < 0.5 ? [0, 1] : [1, 0]; Q.add(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n, F[D.field], [m[0], 1, m[1], 0], [sh * 0.86, sh * 0.86, sh * 1.08, sh * 1.08], 0.55 + 0.45 * out);
    } });
    return Q;
}

// ---- under the trees
function rock(Q, r, w, h, d, sink) {      // a rounded block, cut by random planes
    const cut = Array.from({ length: 7 }, () => { const n = unit(r() - 0.5, r() * 0.9 - 0.2, r() - 0.5); return [...n, 0.62 + r() * 0.3]; }), N = 3, put = v => { let k = 1; for (const c of cut) { const e = v[0] * c[0] + v[1] * c[1] + v[2] * c[2]; if (e * k > c[3]) k = c[3] / e; } return [v[0] * k * w, v[1] * k * h - sink * h, v[2] * k * d]; };
    for (let f = 0; f < 5; f++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const g = (a, b) => { const s = Math.tan((a / N * 2 - 1) * 0.785), t = Math.tan((b / N * 2 - 1) * 0.785); return put(unit(...(f === 0 ? [s, 1, -t] : f === 1 ? [s, t, 1] : f === 2 ? [-s, t, -1] : f === 3 ? [1, t, -s] : [-1, t, s]))); }, a = g(i, j), b = g(i + 1, j), c = g(i + 1, j + 1), e = g(i, j + 1), n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [e[0] - a[0], e[1] - a[1], e[2] - a[2]]); const m = unit(n[0] + a[0] / w * 0.6, n[1] + a[1] / h * 0.5, n[2] + a[2] / d * 0.6); Q.add(a, b, c, e, m, F.rock, [i / N, 1 - j / N, (i + 1) / N, 1 - (j + 1) / N], f && !j ? [0.5, 0.5, 0.95, 0.95] : 1, 0); }
}
const cards = (Q, field, n, w, h, spread, r, { shade = 1, foot = 0.62, flex = 1, lean = 0.25 } = {}) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI + r() * 0.5, u = [Math.cos(a), 0, Math.sin(a)], o = [(r() - 0.5) * spread, 0, (r() - 0.5) * spread], S = 0.75 + r() * 0.5, v = [(r() - 0.5) * lean * 2, 1, (r() - 0.5) * lean * 2], p = (s, t) => add(add(o, u, s * w * S), v, t * h * S - 0.05 * h), m = r() < 0.5 ? [0, 1] : [1, 0]; Q.add(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1), unit(u[2] * 0.25, 1, -u[0] * 0.25), field, [m[0], 1, m[1], 0], [shade * foot, shade * foot, shade, shade], [0, 0, flex, flex]); } };
export const LOW = ['sapling', 'sapling2', 'bush', 'bush2', 'grass', 'grass2', 'fern', 'log', 'stump', 'rock', 'rock2', 'reed'];
export const LOWQ = 48;
function low(kind) {
    const r = mulberry(300 + LOW.indexOf(kind) * 17), Q = new Quads(LOWQ);
    if (kind.startsWith('sapling')) { const h = kind === 'sapling' ? 2.6 : 1.5; tube(Q, [[0, -0.2, 0, 0.05], [0, h * 0.9, 0, 0.012]], 3, F.barkS); for (let k = 0; k < 14; k++) { const t = k / 14, a = k * 2.4, L = h * 0.36 * Math.pow(1 - t, 0.8) + 0.16, y = h * (0.06 + 0.84 * t), c = Math.cos(a), s = Math.sin(a), A = [0, y, 0], B = [c * L, y + L * (0.1 + 0.5 * t), s * L], o = [-s * L * 0.42, -0.08 * L, c * L * 0.42], n = unit(c * 0.6, 0.8, s * 0.6), sh = 0.72 + 0.35 * t; Q.add(add(A, o, -1), add(B, o, -1), B, A, n, F.bough2, [0, 0, 1, 0.5], [sh * 0.7, sh, sh, sh * 0.7], [0.1, 0.5, 0.5, 0.1]); Q.add(add(A, o), add(B, o), B, A, n, F.bough2, [0, 1, 1, 0.5], [sh * 0.7, sh, sh, sh * 0.7], [0.1, 0.5, 0.5, 0.1]); } for (let k = 0; k < 3; k++) { const a = k * 1.05, u = [Math.cos(a) * h * 0.30, 0, Math.sin(a) * h * 0.30]; Q.add(add([0, 0, 0], u, -1), u, add([0, h * 1.05, 0], u), add([0, h * 1.05, 0], u, -1), unit(u[2], 0.8, -u[0]), F.sprig, [0, 1, 1, 0], [0.7, 0.7, 1, 1], [0, 0, 0.6, 0.6]); } }
    else if (kind.startsWith('bush')) { const big = kind === 'bush'; for (let k = 0; k < 16; k++) { const a = r() * TAU, d = Math.sqrt(r()) * (big ? 0.85 : 0.55), y = (big ? 0.62 : 0.42) * (0.55 + r()) * (1.15 - 0.5 * d), S = (big ? 0.62 : 0.46) * (0.8 + r() * 0.4), th = r() * TAU, u = [Math.cos(th), 0, Math.sin(th)], v = unit((r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9), p = [Math.cos(a) * d, y, Math.sin(a) * d], P = (s, t) => add(add(p, u, s * S), v, t * S), sh = 0.55 + 0.45 * Math.min(1, y); Q.add(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), unit(p[0], 0.9, p[2]), F.bush, [0, 1, 1, 0], [sh * 0.62, sh * 0.62, sh * 1.1, sh * 1.1], 0.4); } }
    else if (kind.startsWith('grass') || kind === 'reed') cards(Q, F.grass, kind === 'grass' ? 9 : 7, kind === 'reed' ? 0.5 : 0.62, kind === 'grass' ? 0.62 : kind === 'reed' ? 1.25 : 0.42, kind === 'grass' ? 1.5 : 1.1, r, { flex: 0.5 });
    else if (kind === 'fern') cards(Q, F.fern, 5, 0.75, 0.62, 0.5, r, { flex: 0.35, lean: 0.4 });
    else if (kind === 'log') { tube(Q, [[-2.6, 0.20, 0.1, 0.27], [-0.8, 0.24, 0, 0.25], [1.0, 0.20, 0.05, 0.22], [2.9, 0.14, -0.1, 0.16]], 8, F.barkS, { shade: 0.95 }); for (const [x, y, z, q, s] of [[-2.6, 0.20, 0.1, 0.27, -1], [2.9, 0.14, -0.1, 0.16, 1]]) Q.add([x + s * 0.01, y - q, z - q], [x + s * 0.01, y - q, z + q], [x + s * 0.01, y + q, z + q], [x + s * 0.01, y + q, z - q], [s, 0.2, 0], F.cut, [0.13, 0.13, 0.87, 0.87], 0.9, 0); for (const [x, a] of [[-1.2, 0.6], [0.4, 2.2], [1.6, 1.1]]) { const e = [Math.cos(a) * 0.5, Math.abs(Math.sin(a)) * 0.9, Math.sin(a) * 0.4]; Q.add([x - 0.25, 0.3, 0], [x - 0.25 + e[0], 0.3 + e[1], e[2]], [x + 0.25 + e[0], 0.3 + e[1], e[2]], [x + 0.25, 0.3, 0], [0, 0.6, 0.8], F.dead, [0, 0, 1, 1], 0.8, 0.1); } }
    else if (kind === 'stump') { tube(Q, [[0, -0.4, 0, 0.62], [0, 0.12, 0, 0.46], [0.02, 0.62, 0, 0.34]], 9, F.barkS, { foot: 1 }); Q.add([-0.31, 0.625, -0.31], [0.35, 0.625, -0.31], [0.35, 0.625, 0.31], [-0.31, 0.625, 0.31], [0, 1, 0], F.cut, [0.06, 0.06, 0.94, 0.94], 1, 0); }
    else if (kind === 'rock') rock(Q, r, 1.05, 0.85, 0.85, 0.25); else rock(Q, r, 0.52, 0.42, 0.6, 0.2);
    return Q;
}

// ---- everything in order. Species of a variant: SPECIES[SORT[v]].
export const SPECIES = ['spruce', 'tall', 'fir', 'pine', 'aspen', 'birch'];
export const VARIANTS = [['spruce', 0], ['spruce', 1], ['spruce', 2], ['tall', 0], ['tall', 1], ['tall', 2], ['fir', 0], ['fir', 1], ['fir', 2], ['pine', 0], ['pine', 1], ['pine', 2], ['aspen', 0], ['aspen', 1], ['birch', 0], ['birch', 1]];
// box: that of the near form (boxOf), for the middle one.
export const model = (v, form, box = null) => { const [k, n] = VARIANTS[v]; return (CONIFERS[k] ? conifer : broadleaf)(k, n, form, v, box); };
export const understory = i => low(LOW[i]);
// Half width and height of the box round a model.
export function boxOf(Q) { let w = 0, h = 0; for (let i = 0; i < Q.n * 4; i++) { w = Math.max(w, Math.abs(Q.p[i * 3]), Math.abs(Q.p[i * 3 + 2])); h = Math.max(h, Q.p[i * 3 + 1]); } return [w + 0.05, h + 0.1]; }
const HF = new Float32Array(1), HU = new Uint32Array(HF.buffer);
export function half(v) { HF[0] = v; const x = HU[0], s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112, m = x & 0x7fffff; if (e <= 0) { if (e < -10) return s; return s | (m | 0x800000) >>> 14 - e; } if (e > 30) return s | 0x7bff; const o = s | e << 10 | m >>> 13; return m & 0x1000 ? o + 1 : o; }
// Quads -> texels of four 32-bit numbers a vertex: x y | z, flex | normal, shade | uv. Fewer quads than `size` leave empty ones.
export function pack(Q, out, at, size) {
    // The outer boughs first, the trunk last: from anywhere the front of the tree is drawn before what it hides.
    const R = Q => { const o = new Float32Array(Q.n); for (let q = 0; q < Q.n; q++) { let x = 0, z = 0; for (let c = 0; c < 4; c++) { x += Q.p[(q * 4 + c) * 3]; z += Q.p[(q * 4 + c) * 3 + 2]; } o[q] = hyp(x, z); } return o; }, far = R(Q), order = Array.from(far.keys()).sort((a, b) => far[b] - far[a] || a - b);
    for (let j = 0; j < Math.min(Q.n, size) * 4; j++) { const i = order[j >> 2] * 4 + (j & 3), k = (at + j) * 4, b = v => Math.round(clamp(v, -1, 1) * 127) + 128, l = hyp(Q.m[i * 3], Q.m[i * 3 + 1], Q.m[i * 3 + 2]) || 1; out[k] = (half(Q.p[i * 3]) | half(Q.p[i * 3 + 1]) << 16) >>> 0; out[k + 1] = (half(Q.p[i * 3 + 2]) | Math.round(clamp(Q.f[i], 0, 1) * 255) << 16 | Q.k[i >> 2] << 24) >>> 0; out[k + 2] = (b(Q.m[i * 3] / l) | b(Q.m[i * 3 + 1] / l) << 8 | b(Q.m[i * 3 + 2] / l) << 16 | Math.round(clamp(Q.s[i] / 1.3, 0, 1) * 255) << 24) >>> 0; out[k + 3] = (Math.round(Q.t[i * 2] * 65535) | Math.round(Q.t[i * 2 + 1] * 65535) << 16) >>> 0; }
}
