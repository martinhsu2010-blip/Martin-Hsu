// T-035-1: the towers. Each form is a function that adds a building to a mesh at one of two levels:
// far (shell, crown and edge lights: the whole skyline is one mesh) and near (what stands out of the
// shell: floor slabs, balconies, fins, canopies, roof gardens). Both use the same sections, so nothing
// moves when the near level appears. All designs are our own.
import { M, light, hall, shine, facade, tile, lin, unit } from './geo.js';
import { PALETTE, slab, rim } from './plan.js';
import { L } from './material.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const FLOOR = 3.6;
// Rounded rectangle of n points: |x/a|^e + |z/b|^e = 1, turned by q. Counter-clockwise from above.
export const round = (n, a, b, e = 2, q = 0, phase = 0) => Array.from({ length: n }, (_, k) => { const t = -(k / n) * TAU + phase, c = Math.cos(t), s = Math.sin(t), r = (Math.abs(c / a) ** e + Math.abs(s / b) ** e) ** (-1 / e), x = r * c, z = r * s, u = Math.cos(q), v = Math.sin(q); return [x * u + z * v, z * u - x * v]; });
const chamfer = (a, b, c) => [[a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c], [-a + c, b], [a - c, b]];

// ---- one building in its own frame: x along the street, z to the front, y above the pavement.
class Site {
    constructor(g, b, fine) { this.g = g; this.b = b; this.fine = fine; this.c = Math.cos(b.ry); this.s = Math.sin(b.ry); this.glass = PALETTE[b.pal][0]; this.trim = PALETTE[b.pal][1]; }
    at(x, y, z) { return [this.b.x + x * this.c + z * this.s, this.b.y + y, this.b.z - x * this.s + z * this.c]; }
    plan(P) { return P.map(([x, z]) => { const p = this.at(x, 0, z); return [p[0], p[2]]; }); }
    ring(P, y) { return P.map(p => this.at(p[0], p.length > 2 ? p[2] : typeof y === 'function' ? y(p[0], p[1]) : y, p[1])); }
    face(style, moving = false, tint = this.glass) { return facade(style, tint, this.b.pal, this.b.seed, moving); }
    // Shell between heights y0 and y1: sec(t) gives the section at t = 0..1, top(x, z) an uneven upper edge.
    shell(sec, y0, y1, m, { rings = 12, smooth = true, bays = 16, top = null, cap = true, roof = M.roof } = {}) {
        const R = []; for (let i = 0; i <= rings; i++) { const t = i / rings, y = mix(y0, y1, t); R.push(this.ring(sec(t), i === rings && top ? top : y)); }
        this.g.loft(R, m, { smooth, bays, floor: FLOOR, y0: m.k === 4 ? this.b.y + y0 + 1.3 : this.b.y });
        if (cap) { const P = R.at(-1), n = P.length, c = [0, 1, 2].map(q => P.reduce((v, p) => v + p[q], 0) / n), low = top ? -3 : -1.1; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], sink = p => [mix(p[0], c[0], 0.05), p[1] + low, mix(p[2], c[2], 0.05)]; this.g.facet(sink(a), sink(b), [c[0], c[1] + low, c[2]], roof); this.g.panel(a, b, sink(b), sink(a), m.k === 2 || m.k === 6 ? M.white : m); } }
        return R;
    }
    box(x, y, z, hx, hy, hz, m, ry = 0, faces = 'frblt') { const p = this.at(x, y, z); this.g.box(p[0], p[1], p[2], hx, hy, hz, m, this.b.ry + ry, faces); }
    line(P, r, m, n = 4, taper = r) { this.g.tube(P.map(p => this.at(...p)), r, n, m, taper); }
    hoop(P, y, r, m, n = 4) { const Q = this.ring(P, y); this.g.tube([...Q, Q[0], Q[1]].slice(0, Q.length + 1), r, n, m); }
    // Storey slabs all the way up, from the same section: the depth of the facade near the camera.
    slabs(sec, y0, y1, out, thick, m, { every = 1, rail = false, skip = null } = {}) {
        for (let y = Math.ceil((y0 + 1) / FLOOR) * FLOOR; y < y1 - 1; y += FLOOR * every) {
            if (skip && skip(y)) continue;
            const P = this.plan(sec((y - y0) / (y1 - y0))), o = typeof out === 'function' ? out(y) : out, Q = this.g.band(P, this.b.y + y, o, thick, m);
            if (rail) for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], h = this.b.y + y; this.g.panel([a[0], h, a[1]], [b[0], h, b[1]], [b[0], h + 1, b[1]], [a[0], h + 1, a[1]], RAIL); }
        }
    }
    // Upright fins on the shell at every point k of the section.
    fins(sec, y0, y1, out, m, { step = 1, rows = 8, width = 0.16 } = {}) {
        const S = []; for (let i = 0; i <= rows; i++) S.push(this.ring(sec(i / rows), mix(y0, y1, i / rows)));
        const n = S[0].length;
        for (let k = 0; k < n; k += step) for (let i = 0; i < rows; i++) {
            const N = r => { const a = S[r][(k + n - 1) % n], b = S[r][(k + 1) % n], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; };
            const p = S[i][k], q = S[i + 1][k], u = N(i), v = N(i + 1), w = width / 2, e = (c, d, o, s) => [c[0] + d[0] * o + d[1] * s, c[1], c[2] + d[1] * o - d[0] * s];
            this.g.panel(e(p, u, 0, -w), e(p, u, out, -w), e(q, v, out, -w), e(q, v, 0, -w), m); this.g.panel(e(p, u, out, -w), e(p, u, out, w), e(q, v, out, w), e(q, v, out, -w), m); this.g.panel(e(p, u, out, w), e(p, u, 0, w), e(q, v, 0, w), e(q, v, out, w), m);
        }
    }
    trim_(hex = this.trim, s = 1) { return tile(L.PLASTER, hex, 30, s); }
}
const RAIL = shine(0xcfe6ea, 110);
const edgeLight = (hex, p = 70) => light(hex, p);

// ---- ten and more forms. s: site, near: add only what the far level lacks.
const FORMS = {
    // A rounded square that turns a third of a circle on its way up, with a slanted crown.
    twist(s, near) {
        const { b } = s, a = b.w * 0.40, d = b.q * 0.47, n = s.fine ? 32 : 20, q = 0.5 * (a + d), turn = 1.75 * (b.index % 2 ? 1 : -1), sec = t => round(n, q * (1.06 - 0.14 * t), q * (0.96 - 0.12 * t), 4.2, turn * t), top = (x, z) => b.h - 5 + (x * 0.5 + z * 0.3) * 0.55, y0 = b.podiumH;
        if (near) { s.slabs(sec, y0, b.h - 9, 0.55, 0.28, s.trim_()); return; }
        s.shell(sec, y0, b.h - 9, s.face(3), { rings: s.fine ? 30 : 14, bays: 24, cap: false }); s.shell(() => sec(1), b.h - 9, b.h, s.face(5), { rings: 1, bays: 24, top });
        for (const k of [0, 1, 2, 3]) { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, r = q * (1.21 - 0.16 * t), g = turn * t + Math.PI / 4 + k * Math.PI / 2; P.push([r * Math.cos(g) * 0.985, mix(y0, b.h - 8, t), -r * Math.sin(g) * 0.985]); } s.line(P, 0.28, edgeLight(0xbfeaff, 55), 3); }
    },
    // Set-backs with terraces, piers and a lantern on top.
    step(s, near) {
        const { b } = s, T = [[0, 1], [0.42, 0.84], [0.66, 0.66], [0.84, 0.46]], a = b.w / 2 - 1.6, d = b.q / 2 - 1.6;
        T.forEach(([t0, k], i) => {
            const y0 = i ? mix(b.podiumH, b.h, t0) : b.podiumH, y1 = i < 3 ? mix(b.podiumH, b.h, T[i + 1][0]) : b.h, P = chamfer(a * k, d * (0.5 + 0.5 * k), 2.2), sec = () => P;
            if (near) {
                const R = P.flatMap((p, j) => { const q = P[(j + 1) % 8], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 2.6)); return Array.from({ length: m }, (_, r) => [p[0] + (q[0] - p[0]) * r / m, p[1] + (q[1] - p[1]) * r / m]); });
                s.fins(() => R, y0, y1, 0.5, s.trim_(), { rows: 1, width: 0.42 });
                if (i) { for (let j = 0; j < 8; j++) { const q = P[j]; s.box(q[0] * 1.07, y0 + 0.55, q[1] * 1.09, 0.8, 0.55, 0.8, M.flowers, 0, 'frblt'); } }
                return;
            }
            s.shell(sec, i ? y0 - 1.3 : y0, y1, s.face(2), { rings: 1, smooth: false, bays: 24 });
            s.hoop(P.map(p => [p[0] * 1.01, p[1] * 1.01]), y1 - 0.5, 0.34, edgeLight(0xffd9a0, 60), 3); s.g.band(s.plan(P), b.y + y1 + 0.2, 0.55, 1.0, s.trim_());
        });
        if (near) return;
        const y = b.h, k = 0.3; s.shell(t => chamfer(a * k * (1 - 0.5 * t), d * 0.62 * (1 - 0.5 * t), 1.2), y - 1.3, y + 11, hall(0xffe2b0, 34), { rings: 1, smooth: false, cap: true }); s.line([[0, y + 9, 0], [0, y + 27, 0]], 0.42, M.steel, 5, 0.1);
    },
    // A sail: one edge is a mast, the other falls away in a curve.
    sail(s, near) {
        const { b } = s, a = b.w / 2 - 2, d = b.q / 2 - 2.5, n = s.fine ? 30 : 18, right = t => mix(a, -a * 0.72, t ** 2.5), sec = t => { const x1 = right(t), m = (x1 - a) / 2, r = (x1 + a) / 2; return round(n, Math.max(1.6, r), d * (0.42 + 0.58 * Math.sqrt(Math.max(0.02, r / a))), 2.3).map(([x, z]) => [x + m, z + 1.5 * Math.sin(Math.PI * t)]); }, y0 = b.podiumH;
        if (near) { s.slabs(sec, y0, b.h, 0.7, 0.3, s.trim_()); return; }
        s.shell(sec, y0, b.h, s.face(3), { rings: s.fine ? 24 : 12, bays: 22 });
        const E = []; for (let i = 0; i <= 24; i++) { const t = i / 24; E.push([right(t) + 0.5, mix(y0, b.h, t), 1.5 * Math.sin(Math.PI * t)]); }
        s.line(E, 0.75, s.trim_(), 5); s.line(E.map(p => [p[0] + 0.8, p[1], p[2]]), 0.22, edgeLight(0x9fe4ff, 80), 3);
        s.line([[-a - 0.4, y0, 0], [-a - 0.4, b.h + 26, 0]], 1.0, s.trim_(), 6, 0.25); s.line([[-a - 1.5, y0 + 4, 0], [-a - 1.5, b.h + 8, 0]], 0.2, edgeLight(0xffffff, 70), 3);
    },
    // Three lobes, narrowing upwards, between tall petals.
    petal(s, near) {
        const { b } = s, R = Math.min(b.w, b.q) / 2 - 1.2, n = s.fine ? 36 : 21, sec = t => Array.from({ length: n }, (_, k) => { const g = -k / n * TAU, r = R * (0.88 + 0.17 * Math.cos(3 * g)) * (1 - 0.26 * t * t), q = 0.35 * t; return [r * Math.cos(g + q) * 1.14, r * Math.sin(g + q)]; }), y0 = b.podiumH;
        if (near) { s.slabs(sec, y0, b.h, y => 0.9 + 0.5 * Math.sin(y * 0.17), 0.3, s.trim_(), { rail: true }); return; }
        s.shell(sec, y0, b.h, s.face(1), { rings: s.fine ? 18 : 9, bays: 24 });
        for (let k = 0; k < 3; k++) { const g = -(k / 3) * TAU, P = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 1.09, r = R * 1.09 * (1 - 0.26 * t * t) - (t > 1 ? (t - 1) * 46 : 0), q = 0.35 * t; P.push([r * Math.cos(g + q) * 1.14, mix(y0, b.h, t), r * Math.sin(g + q)]); } s.line(P, 0.95, s.trim_(), 5, 0.4); s.line(P.map(p => [p[0] * 1.035, p[1], p[2] * 1.035]), 0.2, edgeLight(0xffc7a0, 70), 3); }
    },
    // A crystal: six-sided floors, every other one turned, joined by triangles.
    facet(s, near) {
        const { b } = s, R = Math.min(b.w, b.q) / 2 - 0.8, levels = 7, y0 = b.podiumH, lay = i => { const t = i / levels, r = R * (1.05 - 0.30 * t * t) * (i % 2 ? 0.94 : 1), q = (i % 2) * Math.PI / 6; return round(6, r, r, 2, q); };
        const H = i => i === levels ? b.h : mix(y0, b.h, (i / levels) ** 0.94), top = lay(levels), up = p => b.h - 7 + (p[0] / R) * 9;
        if (near) { for (let i = 1; i < levels; i++) { const P = lay(i); s.hoop(P, H(i), 0.2, s.trim_(), 4); } return; }
        for (let i = 0; i < levels; i++) {
            const A = lay(i), B = i + 1 === levels ? top : lay(i + 1), f = s.face(7), uv = (k, y) => [k * 3.2, y / FLOOR];
            for (let k = 0; k < 6; k++) {
                const j = (k + 1) % 6, ya = H(i), yb = q => i + 1 === levels ? up(q) : H(i + 1), P = (q, y) => s.at(q[0], y, q[1]);
                const odd = i % 2 === 1, a0 = A[k], a1 = A[j], b0 = odd ? B[j] : B[k];
                // Even level: the triangle stands on edge k-j and points to B[k] (turned half a step); the gaps point down.
                const tip = odd ? B[k] : B[k], next = odd ? B[j] : B[j]; void b0;
                if (!odd) { s.g.facet(P(a0, ya), P(a1, ya), P(B[j], yb(B[j])), f, uv(k, ya), uv(k + 1, ya), uv(k + 0.5, yb(B[j]))); s.g.facet(P(a0, ya), P(B[j], yb(B[j])), P(tip, yb(tip)), f, uv(k, ya), uv(k + 0.5, yb(B[j])), uv(k - 0.5, yb(tip))); }
                else { s.g.facet(P(a0, ya), P(a1, ya), P(tip, yb(tip)), f, uv(k, ya), uv(k + 1, ya), uv(k + 0.5, yb(tip))); s.g.facet(P(a1, ya), P(next, yb(next)), P(tip, yb(tip)), f, uv(k + 1, ya), uv(k + 1.5, yb(next)), uv(k + 0.5, yb(tip))); }
            }
        }
        const c = s.at(0, b.h - 9, 0); for (let k = 0; k < 6; k++) { const p = top[k], q = top[(k + 1) % 6]; s.g.facet(s.at(p[0], up(p), p[1]), s.at(q[0], up(q), q[1]), c, light(0xcfeaff, 16)); s.line([[p[0], up(p), p[1]], [q[0], up(q), q[1]]], 0.32, edgeLight(0xd8f1ff, 90), 3); }
        for (let i = 0; i < levels; i += 2) { const P = lay(i + 1); if (i + 1 < levels) s.hoop(P.map(p => [p[0] * 1.01, p[1] * 1.01]), H(i + 1), 0.13, edgeLight(0x9fd8ff, 45), 3); }
    },
    // A slim slab with two gardens cut right through it.
    slab(s, near) {
        const { b } = s, a = b.w / 2 - 1.4, d = Math.min(8.2, b.q / 2 - 2), y0 = b.podiumH, H = b.h - y0, C = [[0, 0.30], [0.345, 0.64], [0.685, 1]], P = round(s.fine ? 20 : 12, a, d, 7), bow = P.map(([x, z]) => [x, z + 1.6 * (1 - (x / a) ** 2)]);
        C.forEach(([p, q], i) => {
            const y = y0 + H * p, e = y0 + H * q;
            if (near) {
                s.slabs(() => bow, y, e, 1.1, 0.26, s.trim_(), { rail: true });
                if (i) { const m = y - H * 0.045; for (const x of [-0.7, -0.35, 0.05, 0.4, 0.75]) { s.box(x * a, m - 0.6, 0.8, 1.7, 0.7, 2.2, M.flowers); s.line([[x * a, m - 0.5, 0.8], [x * a + 0.3, m + 3.2, 0.8]], 0.16, M.bark, 4); s.box(x * a + 0.3, m + 3.7, 0.8, 1.4, 1.2, 1.5, tile(L.FLOWERS, 0x9fc77a, 18), x, 'frbltu'); } }
                return;
            }
            s.shell(() => bow, y, e, s.face(1), { rings: 1, bays: 22 });
            if (i) { s.shell(() => P.map(v => [v[0] * 0.42, v[1] * 0.5]), y - H * 0.045 - 1.3, y + 0.2, s.face(0), { rings: 1, bays: 8, cap: false }); s.g.flat(s.plan(bow).reverse(), b.y + y, light(0xffdca8, 22)); for (const x of [-0.86, 0.86]) s.box(x * a, y - H * 0.0225, 1.2, 0.5, H * 0.0225 + 0.3, 0.5, s.trim_()); }
        });
        if (near) return;
        s.box(0, b.h + 0.8, 1, a * 0.6, 2.2, d * 0.5, M.white); s.hoop(bow.map(p => [p[0] * 1.01, p[1] * 1.01]), b.h + 0.1, 0.3, edgeLight(0xffe0b0, 60), 3); s.line([[-a * 0.95, b.h - 1.3, 0], [-a * 0.95, b.h + 5, 0], [a * 0.95, b.h + 9, 0], [a * 0.95, b.h - 1.3, 0]], 0.5, s.trim_(), 4);
    },
    // A round tower with a groove that climbs round it once.
    spiral(s, near) {
        const { b } = s, R = Math.min(b.w, b.q) / 2 - 1.4, n = s.fine ? 36 : 22, y0 = b.podiumH, cut = (g, t) => { let e = (g - t * TAU * 1.15) % TAU; if (e < 0) e += TAU; e = Math.min(e, TAU - e); return 1 - 0.20 * (1 - ss(0.18, 0.62, e)); }, sec = t => Array.from({ length: n }, (_, k) => { const g = -k / n * TAU, r = R * cut(g, t) * (1 - 0.06 * t); return [r * Math.cos(g), r * Math.sin(g)]; });
        if (near) { s.slabs(sec, y0, b.h, 0.9, 0.28, s.trim_(), { rail: true }); return; }
        s.shell(sec, y0, b.h, s.face(1), { rings: s.fine ? 30 : 15, bays: 20 });
        const P = []; for (let i = 0; i <= 48; i++) { const t = i / 48, g = t * TAU * 1.15; P.push([R * 0.83 * Math.cos(g), mix(y0, b.h, t), R * 0.83 * Math.sin(g)]); } s.line(P, 0.34, edgeLight(0x9ff2e0, 90), 3); s.hoop(sec(1), b.h + 0.4, 0.5, s.trim_(), 4);
    },
    // A square tower that leans in, notched corners, an open crown and a mast.
    taper(s, near) {
        const { b } = s, a = b.w / 2 - 2, d = b.q / 2 - 1.6, y0 = b.podiumH, k = t => 1 - 0.36 * t ** 1.7, sec = t => { const A = a * k(t), D = d * k(t), c = 2.4 * (1 - 0.3 * t), q = 1.5; return [[A - q, D - c], [A - q, -D + c], [A, -D + c], [A, D - c]].length && [[A, D - c], [A, -D + c], [A - q, -D + c], [A - c, -D + q], [A - c, -D], [-A + c, -D], [-A + c, -D + q], [-A + q, -D + c], [-A, -D + c], [-A, D - c], [-A + q, D - c], [-A + c, D - q], [-A + c, D], [A - c, D], [A - c, D - q], [A - q, D - c]]; };
        if (near) { const mid = t => { const P = sec(t); return P.flatMap((p, i) => { const q = P[(i + 1) % 16], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = l > 5 ? 7 : 1; return Array.from({ length: m }, (_, r) => [p[0] + (q[0] - p[0]) * r / m, p[1] + (q[1] - p[1]) * r / m]); }); }; s.fins(mid, y0, b.h, 0.42, s.trim_(), { rows: 9, width: 0.22 }); return; }
        s.shell(sec, y0, b.h - 12, s.face(0), { rings: 9, smooth: false, bays: 34 });
        const P = sec(1), Q = P.map(p => [p[0] * 0.80, p[1] * 0.80]);
        for (const i of [0, 1, 4, 5, 8, 9, 12, 13]) s.line([[P[i][0], b.h - 13, P[i][1]], [Q[i][0], b.h + 9, Q[i][1]]], 0.55, s.trim_(), 4, 0.3);
        s.shell(t => Q.map(p => [p[0] * (0.95 - 0.25 * t), p[1] * (0.95 - 0.25 * t)]), b.h - 13.3, b.h + 4, hall(0xbfe3ff, 30), { rings: 1, smooth: false }); s.hoop(Q, b.h + 8.6, 0.42, edgeLight(0xffffff, 80), 4); s.line([[0, b.h, 0], [0, b.h + 34, 0]], 0.75, M.steel, 5, 0.1);
        for (const i of [0, 4, 8, 12]) { const E = []; for (let r = 0; r <= 9; r++) { const p = sec(r / 9)[i]; E.push([p[0] * 1.006, mix(y0, b.h - 12, r / 9), p[1] * 1.006]); } s.line(E, 0.16, edgeLight(0xcfe8ff, 60), 3); }
    },
    // Boxes stacked with a shift, gardens on the ledges.
    stack(s, near) {
        const { b } = s, N = Math.max(3, Math.min(6, Math.round(b.h / 22))), a = b.w / 2 - 3.2, d = b.q / 2 - 2.8, y0 = b.podiumH, H = (b.h - y0) / N;
        for (let i = 0; i < N; i++) {
            const ox = [2.4, -2.2, 1.4, -2.6, 2.0, -1.2][i], oz = [-1.0, 1.5, -1.6, 0.9, -0.6, 1.2][i], k = 1 - 0.035 * i, P = round(s.fine ? 20 : 12, a * k, d * k, 9).map(p => [p[0] + ox, p[1] + oz]), y = y0 + i * H, e = y + H - 1.6;
            if (near) { s.slabs(() => P, y, e, i % 2 ? 1.2 : 0.4, 0.26, s.trim_(), { rail: i % 2 === 1 }); for (const x of [-0.72, 0, 0.72]) for (const z of [-1, 1]) s.box(x * a * k + ox, e - 0.2, z * (d * k - 1) + oz, 2.2, 1.0, 0.7, M.flowers); continue; }
            s.shell(() => P, y, e, s.face(i % 2 ? 1 : 4), { rings: 1, bays: 20 }); s.g.band(s.plan(P), b.y + e + 0.2, 0.7, 0.9, s.trim_());
            if (i < N - 1) { s.shell(() => P.map(p => [(p[0] - ox) * 0.86 + ox, (p[1] - oz) * 0.86 + oz]), e - 1.3, y + H, hall(0xffd9a4, 30), { rings: 1, cap: false }); s.g.flat(s.plan(P).reverse(), b.y + y + H + 0.02, s.trim_(this?.trim, 0.8)); }
        }
        if (!near) { s.box(1, b.h, 0, a * 0.4, 3, d * 0.5, M.white); s.box(1, b.h + 3.15, 0, a * 0.62, 0.2, d * 0.8, s.trim_(), 0, 'frbltu'); }
    },
    // A leaf in plan, pointed at both ends, the two skins rising past the roof.
    leaf(s, near) {
        const { b } = s, a = b.w / 2 - 0.8, d = b.q / 2 - 1.8, n = s.fine ? 32 : 18, y0 = b.podiumH, sec = t => { const k = 0.88 + 0.12 * Math.sin(Math.PI * (0.18 + 0.72 * t)) - 0.16 * t * t; return Array.from({ length: n }, (_, i) => { const g = -(i / n) * TAU, c = Math.cos(g), z = Math.sin(g); return [a * k * Math.sign(c) * Math.abs(c) ** 0.92, d * k * Math.sign(z) * Math.abs(z) ** 1.5]; }); };
        if (near) { s.slabs(sec, y0, b.h, 0.45, 0.24, s.trim_()); return; }
        s.shell(sec, y0, b.h, s.face(3), { rings: s.fine ? 16 : 8, bays: 24, top: (x, z) => b.h + 3 + 8 * (1 - (x / a) ** 2) * (z > 0 ? 1 : 0.35) });
        for (const q of [-1, 1]) { const E = []; for (let i = 0; i <= 14; i++) { const t = i / 14, p = sec(t)[q > 0 ? 0 : n / 2]; E.push([p[0] + q * 0.5, mix(y0, b.h + 12, t), p[1]]); } s.line(E, 0.6, s.trim_(), 4, 0.35); s.line(E.map(p => [p[0] + q * 0.62, p[1], p[2]]), 0.17, edgeLight(0xffe4b8, 70), 3); }
    },
    // Glass inside a white lattice.
    grid(s, near) {
        const { b } = s, a = b.w / 2 - 1.8, d = b.q / 2 - 1.8, n = s.fine ? 24 : 16, y0 = b.podiumH, sec = t => round(n, a * (1 - 0.10 * t), d * (1 - 0.10 * t), 5);
        const rows = Math.max(4, Math.round((b.h - y0) / 14)), cross_ = (r, lit) => { for (let i = 0; i < rows + 1; i++) for (let k = i % 2 * 2; k < n; k += 4) for (const q of [2, -2]) { const t0 = i / rows, t1 = (i + 1) / rows, P = sec(Math.min(1, t0))[k], Q = sec(Math.min(1, t1))[(k + q + n) % n], o = 1.045; s.line([[P[0] * o, mix(y0, b.h, t0), P[1] * o], [Q[0] * o, mix(y0, b.h, t1), Q[1] * o]], r, lit, 4); } };
        if (near) { s.slabs(sec, y0, b.h, 0.3, 0.24, s.trim_(), { every: 2 }); return; }
        s.shell(sec, y0, b.h, s.face(4), { rings: 4, bays: 24 }); cross_(0.42, s.trim_(0xffffff)); s.hoop(sec(1).map(p => [p[0] * 1.045, p[1] * 1.045]), b.h + (b.h - y0) / rows, 0.45, edgeLight(0xffffff, 60), 4);
        s.shell(() => sec(1).map(p => [p[0] * 0.7, p[1] * 0.7]), b.h - 1.3, b.h + 7, hall(0xd5f0ff, 26), { rings: 1 });
    },
    // Two blades of different height that lean together, tied by glass bridges.
    pair(s, near) {
        const { b } = s, n = s.fine ? 24 : 14, y0 = b.podiumH, d = b.q / 2 - 2.6;
        [[-1, b.h, 8.6], [1, b.h * 0.80, 8.2]].forEach(([q, h, a]) => {
            const off = t => q * (13.4 - 3.6 * Math.sin(Math.PI * (0.1 + 0.8 * t))), sec = t => round(n, a * (1 - 0.22 * t * t), d * (1 - 0.30 * t * t), 2.7).map(p => [p[0] + off(t), p[1]]);
            if (near) { s.slabs(sec, y0, h, 0.6, 0.26, s.trim_()); return; }
            s.shell(sec, y0, h, s.face(3), { rings: s.fine ? 14 : 8, bays: 16, top: (x, z) => h + 2 + 9 * (0.5 + 0.5 * z / d) });
            const E = []; for (let i = 0; i <= 14; i++) { const t = i / 14; E.push([off(t) + q * (a * (1 - 0.22 * t * t) + 0.35), mix(y0, h, t), 0]); } s.line(E, 0.5, s.trim_(), 4); s.line(E.map(p => [p[0] + q * 0.55, p[1], 0]), 0.18, edgeLight(0x9fd4ff, 80), 3);
        });
        if (near) return;
        for (const t of [0.24, 0.44, 0.64]) { const y = mix(y0, b.h, t); s.box(0, y, 0, 7.5, 2.4, 3.2, s.face(0)); s.box(0, y + 2.6, 0, 7.8, 0.3, 3.6, s.trim_()); s.box(0, y - 2.5, 0, 7.6, 0.16, 3.3, light(0xffe0b0, 60), 0, 'frblu'); }
    },
    // Balconies whose edge runs in waves up the tower.
    wave(s, near) {
        const { b } = s, a = b.w / 2 - 2.8, d = b.q / 2 - 2.8, n = s.fine ? 40 : 24, y0 = b.podiumH, sec = t => round(n, a, d, 4.5), out = (y, k) => 1.1 + 1.3 * Math.sin(k / n * TAU * 3 + y * 0.075) * Math.cos(y * 0.031 + 1);
        if (near) {
            for (let y = Math.ceil((y0 + 1) / FLOOR) * FLOOR; y < b.h - 1; y += FLOOR) {
                const P = s.plan(sec(0)), Q = P.map((p, k) => { const e = P[(k + n - 1) % n], f = P[(k + 1) % n], l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, o = Math.max(0.25, out(y, k)) + 0.2; return [p[0] - (f[1] - e[1]) / l * o, p[1] + (f[0] - e[0]) / l * o]; }), Y = b.y + y, m = s.trim_();
                for (let k = 0; k < n; k++) { const j = (k + 1) % n, p = P[k], q = P[j], u = Q[k], v = Q[j]; s.g.panel([u[0], Y - 0.3, u[1]], [v[0], Y - 0.3, v[1]], [v[0], Y, v[1]], [u[0], Y, u[1]], m); s.g.panel([u[0], Y, u[1]], [v[0], Y, v[1]], [q[0], Y, q[1]], [p[0], Y, p[1]], m); s.g.panel([p[0], Y - 0.3, p[1]], [q[0], Y - 0.3, q[1]], [v[0], Y - 0.3, v[1]], [u[0], Y - 0.3, u[1]], m); s.g.panel([u[0], Y, u[1]], [v[0], Y, v[1]], [v[0], Y + 0.95, v[1]], [u[0], Y + 0.95, u[1]], RAIL); }
            }
            return;
        }
        // Far away the slabs of two storeys are one thin fin each, so the waves show in the outline.
        s.shell(sec, y0, b.h, s.face(1), { rings: 2, bays: 24 });
        for (let y = y0 + 7.2; y < b.h; y += s.fine ? 7.2 : 14.4) { const P = s.plan(sec(0)), Q = P.map((p, k) => { const e = P[(k + n - 1) % n], f = P[(k + 1) % n], l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, o = Math.max(0.2, out(y, k)); return [p[0] - (f[1] - e[1]) / l * o, p[1] + (f[0] - e[0]) / l * o]; }), m = s.trim_(); for (let k = 0; k < n; k += 1) { const j = (k + 1) % n; s.g.panel([Q[k][0], b.y + y - 0.4, Q[k][1]], [Q[j][0], b.y + y - 0.4, Q[j][1]], [Q[j][0], b.y + y, Q[j][1]], [Q[k][0], b.y + y, Q[k][1]], m); s.g.panel([Q[k][0], b.y + y, Q[k][1]], [Q[j][0], b.y + y, Q[j][1]], [P[j][0], b.y + y, P[j][1]], [P[k][0], b.y + y, P[k][1]], m); } }
        s.g.band(s.plan(sec(1)), b.y + b.h + 0.4, 1.4, 1.4, s.trim_()); s.hoop(sec(1).map(p => [p[0] * 1.09, p[1] * 1.11]), b.h - 1.2, 0.2, edgeLight(0xffe2b4, 70), 3); s.box(0, b.h + 1.3, 0, a * 0.55, 2.7, d * 0.55, M.white);
    },

    // ---- landmarks
    // Spiral needle: a rounded triangle that turns and thins to a point, three bright ribs winding round it.
    needle(s, near) {
        const { b } = s, R = b.r * 0.86, n = s.fine ? 42 : 24, y0 = b.podiumH, k = t => (1 - 0.70 * t ** 1.25) * (1 + 0.10 * Math.exp(-t * 9)), turn = 3.4, shape = (g, t) => 0.90 + 0.13 * Math.cos(3 * g) + 0.02 * Math.cos(6 * g), sec = t => Array.from({ length: n }, (_, i) => { const g = -(i / n) * TAU, r = R * k(t) * shape(g, t), q = g + turn * t; return [r * Math.cos(q), r * Math.sin(q)]; });
        if (near) { s.slabs(t => sec(t * (150 - y0) / (b.h - y0)), y0, 150, 0.5, 0.26, s.trim_()); return; }
        s.shell(sec, y0, b.h, s.face(5, true), { rings: s.fine ? 54 : 26, bays: 36 });
        for (let j = 0; j < 3; j++) {
            const P = []; for (let i = 0; i <= (s.fine ? 60 : 30); i++) { const t = i / (s.fine ? 60 : 30), q = -(j / 3) * TAU + turn * t, r = R * k(t) * 1.055 + 0.35; P.push([r * Math.cos(q), mix(y0, b.h, t), r * Math.sin(q)]); }
            s.line(P, 1.15, M.white, 5, 0.7); s.line(P.map(p => { const l = Math.hypot(p[0], p[2]); return [p[0] * (1 + 1.25 / l), p[1], p[2] * (1 + 1.25 / l)]; }), 0.34, light(0xdff4ff, 110, 40 + j * 9), 3, 0.26);
        }
        // The crown: three blades that close round the mast, then the spire.
        for (let j = 0; j < 3; j++) { const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12, q = -(j / 3) * TAU + turn * (1 + 0.32 * t), r = mix(R * k(1) * 1.03, 0.5, t ** 0.8); P.push([r * Math.cos(q), b.h - 1 + 34 * t, r * Math.sin(q)]); } s.line(P, 0.9, M.white, 5, 0.3); s.line(P.map(p => [p[0] * 1.1, p[1], p[2] * 1.1]), 0.24, light(0xffffff, 120), 3); }
        s.line([[0, b.h - 2, 0], [0, b.h + 78, 0]], 1.5, M.steel, 6, 0.12); for (const y of [40, 50, 60]) { const p = s.at(0, b.h + y, 0); s.g.cylinder(p[0], p[1], p[2], 1.5 - y * 0.012, 1.1 - y * 0.01, 1.2, 8, light(0xff5a48, 90)); }
    },
    // Ringed tower: a swelling barrel of glass inside five white rings that float round it.
    ringed(s, near) {
        const { b } = s, R = b.r * 0.86, n = s.fine ? 36 : 22, y0 = b.podiumH, k = t => 0.80 + 0.26 * Math.sin(Math.PI * (0.08 + 0.80 * t)) - 0.28 * t * t, sec = t => round(n, R * k(t), R * k(t), 2);
        if (near) { s.slabs(t => sec(t * (170 - y0) / (b.h - 16 - y0)), y0, 170, 0.45, 0.26, s.trim_()); return; }
        s.shell(sec, y0, b.h - 16, s.face(0), { rings: s.fine ? 28 : 14, bays: 30 });
        for (let j = 0; j < 6; j++) {
            const t = 0.11 + j * 0.152, y = mix(y0, b.h - 16, t), r = R * k(t) + 3.0, tilt = 0.10 * (j % 2 ? 1 : -1), m = s.fine ? 40 : 24, P = Array.from({ length: m + 1 }, (_, i) => { const g = -(i / m) * TAU; return [r * Math.cos(g), y + Math.cos(g) * r * tilt, r * Math.sin(g)]; });
            s.line(P, 1.35, M.white, 6); s.line(P.map(p => [p[0] * 1.052, p[1] - 0.35, p[2] * 1.052]), 0.36, light(0xffffff, 120, 90 + j * 7), 3);
            for (let i = 0; i < 6; i++) { const g = i / 6 * TAU, q = R * k(t); s.line([[q * Math.cos(g), y + 3, q * Math.sin(g)], [r * Math.cos(g), y + Math.cos(g) * r * tilt, r * Math.sin(g)]], 0.35, M.white, 4); }
        }
        // An open crown of ribs with a lit hall inside.
        const y = b.h - 16, r = R * k(1); s.shell(t => round(n, r * 0.72 * (1 - 0.3 * t), r * 0.72 * (1 - 0.3 * t), 2), y - 1.3, y + 11, hall(0xc6ecff, 40, 60), { rings: 1 });
        for (let i = 0; i < 12; i++) { const g = i / 12 * TAU, P = [0, 0.35, 0.7, 1].map(t => [r * (1 + 0.10 * Math.sin(t * 2.6)) * (1 - 0.52 * t * t) * Math.cos(g), y + 24 * t, r * (1 + 0.10 * Math.sin(t * 2.6)) * (1 - 0.52 * t * t) * Math.sin(g)]); s.line(P, 0.5, M.white, 4, 0.3); }
        s.line([[0, y + 9, 0], [0, y + 46, 0]], 0.9, M.steel, 5, 0.12);
    },
    // Gold tower: eight folded gold faces, a narrow waist, a lantern under a pointed roof.
    gold(s, near) {
        const { b } = s, R = b.r * 0.96, y0 = b.podiumH, k = t => 1.0 - 0.16 * Math.sin(Math.PI * t * 0.95) - 0.20 * t * t, sec = t => Array.from({ length: 16 }, (_, i) => { const g = -(i / 16) * TAU, r = R * k(t) * (i % 2 ? 0.90 : 1); return [r * Math.cos(g), r * Math.sin(g)]; }), H = b.h - 34;
        if (near) { s.slabs(t => sec(t * (150 - y0) / (H - y0)), y0, 150, 0.35, 0.22, tile(L.PLASTER, 0xe9cf95, 30)); return; }
        s.shell(sec, y0, H, s.face(5), { rings: s.fine ? 16 : 8, smooth: false, bays: 32 });
        for (let i = 0; i < 16; i += 2) { const P = []; for (let r = 0; r <= 16; r++) { const p = sec(r / 16)[i]; P.push([p[0] * 1.012, mix(y0, H, r / 16), p[1] * 1.012]); } s.line(P, 0.42, shine(0xf0cf86, 120), 4); if (i % 4 === 0) s.line(P.map(p => [p[0] * 1.02, p[1], p[2] * 1.02]), 0.17, light(0xffc35a, 100), 3); }
        for (const t of [0.24, 0.5, 0.76, 1]) { const P = sec(t).map(p => [p[0] * 1.015, p[1] * 1.015]); s.hoop(P, mix(y0, H, t), 0.62, shine(0xf4dba0, 120), 4); s.hoop(P.map(p => [p[0] * 1.02, p[1] * 1.02]), mix(y0, H, t) - 0.5, 0.2, light(0xffb648, 110), 3); }
        const T = sec(1); s.shell(t => T.map(p => [p[0] * 0.66, p[1] * 0.66]), H - 1.3, H + 12, hall(0xffd48a, 60), { rings: 1, smooth: false }); for (let i = 0; i < 16; i += 2) s.line([[T[i][0] * 0.78, H - 1.3, T[i][1] * 0.78], [T[i][0] * 0.78, H + 15, T[i][1] * 0.78]], 0.4, shine(0xf0cf86, 120), 4);
        s.g.flat(s.plan(T.map(p => [p[0] * 0.94, p[1] * 0.94])).reverse(), b.y + H + 11.9, light(0xffd48a, 40));
        s.shell(t => T.map(p => [p[0] * 0.92 * (1 - t) ** 1.5 + p[0] * 0.02, p[1] * 0.92 * (1 - t) ** 1.5 + p[1] * 0.02]), H + 11.9, b.h + 6, shine(0xe2b254, 150), { rings: 7, smooth: false, cap: false }); s.line([[0, b.h, 0], [0, b.h + 26, 0]], 0.6, shine(0xf4dba0, 120), 5, 0.1);
    },
    // Lantern tower: a slim shaft, three glass lanterns one above the other, white ribs that run from the
    // ground past them and meet at the top.
    lantern(s, near) {
        const { b } = s, y0 = b.podiumH, C = [[0.14, 0.36, 15.5], [0.45, 0.64, 13], [0.72, 0.87, 10]], n = s.fine ? 24 : 16, R = t => 6.2 - 1.8 * t;
        const pod = ([p, q, r]) => { const y = b.h * p, e = b.h * q; return t => [round(n, Math.max(0.5, mix(5, r, Math.sin(Math.PI * Math.min(1, 0.10 + 0.86 * t)) ** 0.62)), Math.max(0.5, mix(5, r, Math.sin(Math.PI * Math.min(1, 0.10 + 0.86 * t)) ** 0.62)), 2), mix(y, e, t)]; };
        if (near) { for (const c of C) { const f = pod(c); for (let y = Math.ceil(b.h * c[0] / FLOOR + 1) * FLOOR; y < b.h * c[1]; y += FLOOR) { const [P] = f((y - b.h * c[0]) / (b.h * (c[1] - c[0]))); s.g.band(s.plan(P), b.y + y, 0.4, 0.24, s.trim_()); } } return; }
        s.shell(t => round(16, R(t), R(t), 2), y0, b.h * 0.93, s.face(0), { rings: 8, bays: 10 });
        C.forEach((c, i) => { const f = pod(c), m = s.fine ? 14 : 8, Q = []; for (let j = 0; j <= m; j++) { const [P, y] = f(j / m); Q.push(s.ring(P, y)); } s.g.loft(Q, s.face(9, true), { bays: 20, floor: FLOOR, y0: b.y }); const [P, y] = f(0.5); s.hoop(P.map(p => [p[0] * 1.03, p[1] * 1.03]), y, 0.5, light(0xffa25a, 110, 130 + i * 15), 4); });
        for (let i = 0; i < 6; i++) { const g = i / 6 * TAU + 0.26, P = []; for (let j = 0; j <= 30; j++) { const t = j / 30, r = Math.max(1.0, 18.2 * (1 - t) ** 0.36 * (1 - 0.30 * Math.sin(t * Math.PI)) + 1.5 * Math.sin(t * Math.PI * 3)), h = t * (b.h + 6); P.push([r * Math.cos(g + t * 0.7), h + 0.5, r * Math.sin(g + t * 0.7)]); } s.line(P, 0.95, M.white, 5, 0.42); s.line(P.map(p => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] * (1 + 0.95 / l), p[1], p[2] * (1 + 0.95 / l)]; }), 0.2, light(0xffe9cf, 80, 150), 3); }
        s.line([[0, b.h * 0.92, 0], [0, b.h + 36, 0]], 1.0, M.steel, 5, 0.1);
    },
    // Gate tower: two towers that lean towards each other and carry a garden bridge.
    gate(s, near) {
        const { b } = s, y0 = b.podiumH, n = s.fine ? 24 : 14, off = t => 19.5 - 4.2 * t + 2.2 * Math.sin(Math.PI * t), sec = (q, t) => round(n, 8.4 - 0.7 * t, 10.4 - 1.6 * t, 5).map(p => [p[0] + q * off(t), p[1]]), Y = b.h * 0.76, e = b.h * 0.90;
        for (const q of [-1, 1]) {
            if (near) { s.slabs(t => sec(q, t), y0, b.h, 0.4, 0.26, s.trim_()); continue; }
            s.shell(t => sec(q, t), y0, b.h, s.face(2), { rings: 14, bays: 18, top: (x, z) => b.h - 2 + (x * -q + off(1)) * 0.55 });
            for (const z of [-1, 1]) { const E = []; for (let i = 0; i <= 14; i++) { const t = i / 14; E.push([q * (off(t) - 8.5 + 0.7 * t), mix(y0, b.h + 2, t), z * (9.0 - 1.4 * t)]); } s.line(E, 0.26, light(0xa9a0ff, 110, 200), 3); }
        }
        const span = off(0.8) - 6;
        if (near) { for (let i = -3; i <= 3; i++) { s.box(i * 3.6, e - 0.4, 0.5, 1.2, 0.8, 5.5, M.flowers); s.line([[i * 3.6, e, i % 2 * 3], [i * 3.6, e + 4.4, i % 2 * 3]], 0.14, M.bark, 4); s.box(i * 3.6, e + 4.9, i % 2 * 3, 1.3, 1.1, 1.3, tile(L.FLOWERS, 0x9fc77a, 18), i, 'frbltu'); } return; }
        s.shell(t => round(n, span, 9.6 + 1.4 * Math.sin(Math.PI * t), 6), Y, e, s.face(3), { rings: 5, bays: 22 }); s.g.flat(s.plan(round(n, span, 9.6, 6)).reverse(), b.y + Y, light(0xb9b0ff, 60, 210)); s.g.band(s.plan(round(n, span, 9.6, 6)), b.y + e + 0.6, 0.9, 1.2, M.white);
        s.hoop(round(n, span, 11.6, 6), Y + 0.6, 0.3, light(0xffffff, 100, 205), 3);
    }
};

// ---- podium: shops round the foot, a stone or louvred storey over them, a roof garden.
// A shop front (T-036): the wall from s0 to s1 along a rim, one flat or curved piece per shop. The two numbers of a
// point say how far along the shop it is and what the shop is (material.js, kind 3).
function front(s, R, h, H, from, s0, s1, bends) {
    const S = [s0, ...bends.filter(q => q > s0 + 1e-6 && q < s1 - 1e-6), s1], { g } = s, wide = h.whole ? 255 : Math.min(254, Math.round((s1 - s0) * 10));
    const m = { l: wide, k: 3, t: (h.sign < 0 ? 79 : h.sign) + 16 * h.variant * (h.sign < 0 ? 0 : 1), p: Math.round(H * 10), c: [1, 1, 1] }, base = g.count;
    for (const q of S) { const p = R.at(q), nx = p[2] * s.c + p[3] * s.s, nz = p[3] * s.c - p[2] * s.s, u = 64 * h.trade + from + (h.whole ? q - s0 : (q - s0) / (s1 - s0) * wide / 10); for (const v of [0, 1]) g.vertex(s.at(p[0], v * H, p[1]), nx, 0, nz, u, v, m); }
    for (let k = 0; k < S.length - 1; k++) { const a = base + 2 * k; for (const i of [a, a + 2, a + 3, a, a + 3, a + 1]) g.index(i); }
}
function podium(s, near) {
    const { b, g } = s, H = b.podiumH, shopH = Math.min(5.2, H), r = b.part === 1 ? 4 : 2, P = slab(0, 0, 0, b.hx, b.hz, r, s.fine ? 3 : 1), n = P.length, y = b.y, per = P.reduce((v, p, k) => v + Math.hypot(P[(k + 1) % n][0] - p[0], P[(k + 1) % n][1] - p[1]), 0), units = Math.max(4, Math.round(per / 5.4));   // bays of the storey above
    if (near) {
        // Canopies over the shops, a door with a deep hood on both fronts, planting and a pool on the roof.
        // One awning of one cloth over the whole width of a shop.
        const R = rim(b.hx, b.hz, r);
        b.shops.forEach((h, i) => {
            if (!h.shade) return;
            const c = tile(L.PLASTER, [0xf2ead8, 0x2f6f73, 0xc9674a, 0xf2ead8, 0x3d5f80][(b.index + i) % 5], 30), P = (q, y, o) => { const p = R.at(q); return s.at(p[0] + p[2] * o, y, p[1] + p[3] * o); }, a = P(h.s0 + 0.3, 3.9, 0), e = P(h.s1 - 0.3, 3.9, 0), u = P(h.s0 + 0.3, 3.25, 1.5), v = P(h.s1 - 0.3, 3.25, 1.5);
            g.panel(u, v, e, a, c); g.panel(v, u, a, e, c);
        });
        for (const z of [b.hz, -b.hz]) {
            const q = Math.sign(z);
            s.box(0, 4.7, z + q * 2.2, 3.1, 0.22, 2.3, M.white, 0, 'frbltu'); s.box(0, 4.44, z + q * 2.2, 2.7, 0.05, 1.9, light(0xffe2b4, 60), 0, 'u'); for (const x of [-2.6, 2.6]) s.box(x, 2.3, z + q * 4.0, 0.16, 2.3, 0.16, M.steel, 0, 'frbl');
            for (const x of [-1.75, 0, 1.75]) s.box(x, 1.65, z + q * 0.06, 0.07, 1.65, 0.07, M.dark, 0, 'frbl');
        }
        const top = H + 0.05, w = b.w / 2, d = b.q / 2;
        for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, x = Math.cos(a) * (b.hx - 1.5), z = Math.sin(a) * (b.hz - 1.5); if (Math.abs(x) > b.hx - 2 || Math.abs(z) > b.hz - 2 || b.landmark) s.box(Math.max(-b.hx + 1.6, Math.min(b.hx - 1.6, x * 1.2)), top + 0.45, Math.max(-b.hz + 1.4, Math.min(b.hz - 1.4, z * 1.2)), 1.5, 0.5, 0.8, k % 3 ? tile(L.FLOWERS, 0xa8cc88, 20) : M.flowers); }
        void w; void d;
        return;
    }
    const lay = (h0, h1, m, bays, o = 0) => g.loft([s.ring(o ? slab(0, 0, 0, b.hx + o, b.hz + o, r + o, s.fine ? 3 : 1) : P, h0), s.ring(o ? slab(0, 0, 0, b.hx + o, b.hz + o, r + o, s.fine ? 3 : 1) : P, h1)], m, { smooth: true, bays, floor: h1 - h0, y0: y + h0 });
    if (b.part !== 1) lay(-1.8, 0, M.stone, 8);      // foundation: outside the pavement the ground is up to 0.6 m lower
    { const R = rim(b.hx, b.hz, r), bends = R.bends(s.fine ? 3 : 1); for (const h of b.shops) { const q = h.s1 > 2 * R.M - R.A ? [...bends, ...bends.map(v => v + 2 * R.M)] : bends; front(s, R, h, shopH, 0, h.s0, h.s1, q); } }
    if (H > shopH + 0.05) { lay(shopH, H, H < shopH + 1.5 ? s.trim_() : facade(b.index % 3 === 1 ? 3 : 8, lin(PALETTE[b.pal][0]), b.pal, b.seed), units * 2); }
    g.band(s.plan(P), y + shopH + 0.12, 0.45, 0.5, s.trim_()); g.band(s.plan(P), y + H + 0.7, 0.3, 1.0, s.trim_()); g.skirt(s.plan(P), y + H + 0.7, y + H, s.trim_(), true); g.flat(s.plan(P), y + H, b.part === 1 ? M.timber : M.roof);
    { const Q = s.ring(P.map(p => [p[0], p[1]]), shopH - 0.42); g.tube([...Q, Q[0]], 0.09, 3, light(b.index % 2 ? 0xffc98a : 0x9fe0ff, 60)); }
}
export function tower(g, b, near, fine = true) {
    const s = new Site(g, b, fine);
    podium(s, near);
    FORMS[b.form](s, near);
}
export const FORM_NAMES = Object.keys(FORMS);

// The foyer of the opera: the same room all round. Its numbers start again after 54 m, where every pattern repeats.
function foyer(s, P, H) {
    const n = P.length, h = s.b.shops[0], S = [0]; for (let k = 0; k < n; k++) S.push(S[k] + Math.hypot(P[(k + 1) % n][0] - P[k][0], P[(k + 1) % n][1] - P[k][1]));
    const N = k => { const a = P[(k + n - 1) % n], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l, z = (b[0] - a[0]) / l; return [x * s.c + z * s.s, z * s.c - x * s.s]; }, m = { l: 255, k: 3, t: 79, p: Math.round(H * 10), c: [1, 1, 1] };
    for (let k = 0; k < n; k++) { const base = s.g.count, o = Math.floor(S[k] / 54) * 54; for (const j of [k, k + 1]) { const p = P[j % n], q = N(j % n); for (const v of [0, 1]) s.g.vertex(s.at(p[0], v * H, p[1]), q[0], 0, q[1], 64 * h.trade + S[j] - o, v, m); } for (const i of [0, 2, 3, 0, 3, 1]) s.g.index(base + i); }
}
// ---- the opera house: five shells one behind the other, open towards the lake with a glass front.
export function opera(g, b, near, fine = true) {
    const s = new Site(g, { ...b, y: b.y, pal: 'pearl', seed: 60, index: 0 }, fine), n = fine ? 18 : 10, m = fine ? 9 : 5, white = tile(L.PLASTER, 0xfbf8f0, 26), inner = tile(L.PLASTER, 0xf0dcb8, 26);
    if (near) {
        for (let k = 0; k < 9; k++) { const x = -20 + k * 5; s.box(x, 0.09, 21.4, 2.4, 0.09, 1.0, M.white, 0, 'frblt'); }
        for (let i = 0; i < 3; i++) s.box(0, 0.12 + 0.12 * i, 19.8 - i * 0.5, 24 - i, 0.12, 0.5, M.white, 0, 'frblt');
        return;
    }
    // Base with a lit foyer round it.
    const P = round(28, 26.6, 18.6, 3.2); foyer(s, P, 5.4); s.g.band(s.plan(P), b.y + 6.0, 1.6, 0.7, white); s.g.flat(s.plan(round(28, 27.6, 19.6, 3.2)), b.y + 5.95, M.timber);
    // Shell k: a pointed arch that grows and leans forward; ribs run along it.
    const SH = [[-15, 15, 10, 22, 0.30], [-8, 19, 14, 31, 0.42], [0.5, 21, 16, 38, 0.52], [9, 17.5, 14, 29, 0.62], [16, 13, 11, 19, 0.70]];
    SH.forEach(([x0, w, dep, h, lean], k) => {
        const rows = []; for (let i = 0; i <= m; i++) {
            const t = i / m, back = t * dep * 1.9, y = Math.max(0.05, Math.cos(t * Math.PI / 2) ** 0.72), row = [];
            for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, arch = (1 - Math.abs(u) ** 2.3) ** 0.62; row.push([x0 + u * w * (0.45 + 0.55 * y), 5.6 + h * arch * y, 16.5 - back + lean * h * arch * y * 0.55 * (1 - t) - Math.abs(u) ** 2 * 5]); }
            rows.push(row);
        }
        const R = rows.map(r => r.map(p => s.at(...p))), S = rows.map(r => r.map(p => s.at(p[0], p[1] - 0.9, p[2] - 0.35)));
        s.g.loft(R, white, { open: true, bays: 1 }); s.g.loft(S.map(r => r.slice().reverse()), inner, { open: true, bays: 1 });
        for (let j = 0; j < n; j++) s.g.panel(S[0][j], S[0][j + 1], R[0][j + 1], R[0][j], white);
        s.g.tube(rows[0].map(p => s.at(p[0], p[1] + 0.12, p[2] + 0.12)), 0.2, 3, light(0xfff2d8, 90));
        // Glass front, set back in the mouth of the shell.
        const f = rows[0].map(p => [mix(x0, p[0], 0.965), 5.6 + (p[1] - 5.6) * 0.95, p[2] * 0.9 + rows[1][n >> 1][2] * 0.1 - 1.6]);
        for (let j = 0; j < n; j++) { const a = f[j], c = f[j + 1], u = v => v / n * 9; s.g.panel(s.at(a[0], 5.6, a[2]), s.at(c[0], 5.6, c[2]), s.at(...c), s.at(...a), facade(9, 0xcfe0e2, 'gold', 80 + k), [[u(j), 0], [u(j + 1), 0], [u(j + 1), (c[1] - 5.6) / 3], [u(j), (a[1] - 5.6) / 3]]); }
        void unit;
    });
}
// Beach clubs and kiosks: a light roof on slim posts over a glass room.
export function pavilion(g, b, near) {
    const s = new Site(g, { ...b, pal: 'pearl', seed: 90 + Math.round(Math.abs(b.x)) % 60, index: 0 }, true), { hx, hz, h } = b;
    if (near) { for (let k = 0; k < Math.floor(hx / 3); k++) s.box(-hx + 3 + k * 6, h + 0.33, 0, 1.6, 0.35, hz * 0.4, M.flowers); return; }
    // One shop with a name on every side: the middle of each side is where a sign stands.
    const E = rim(hx, hz, 1), bends = E.bends(3), all = [...bends, ...bends.map(v => v + 2 * E.M)], c1 = E.A + E.q / 2; for (const [q, w] of [[0, c1], [E.M / 2, E.M / 2 - c1], [E.M, c1], [E.M * 1.5, E.M / 2 - c1]]) front(s, E, b.shops[0], h - 0.7, 21.6 - w, q - w, q + w, all);
    const R = slab(0, 0, 0, hx + 0.9, hz + 0.9, 2.4); g.loft([s.ring(R, h - 0.75), s.ring(R, h)], M.white, { bays: 1 }); g.flat(s.plan(R), b.y + h, M.timber); { const Q = s.ring(R, h - 0.75); for (let k = 1; k < Q.length - 1; k++) g.facet(Q[0], Q[k + 1], Q[k], light(0xffdfb0, 26)); }
    { const Q = s.ring(R, h - 0.4); g.tube([...Q, Q[0]], 0.08, 3, light(0xffc98a, 80)); }
}
