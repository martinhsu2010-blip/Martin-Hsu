// T-046: mesh builder of the north coast. No three.js in here: it runs in the worker and in Node.
// Every solid thing is drawn by one material (material.js); what a face is made of is its KIND. Metres; y up.
// The index has two parts: the bulk first, then the fine parts (railings, steps, handles), which cast no shadow.
export const KIND = { PAINT: 0, CONCRETE: 1, GLASS: 2, LAMP: 3, SIGN: 4, HULL: 5, RIB: 6, RUBBER: 7, CLEAN: 8, STEEL: 9, ROOF: 10, WOOD: 11, YARD: 12, ASPHALT: 13, GROUND: 14, GRAVEL: 15, LEAF: 16 };
export const TAU = Math.PI * 2;
const hyp = Math.hypot;

// The same numbers on every device: integer arithmetic only.
export function random(seed) { let s = seed >>> 0; return () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const LIN = new Uint8Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LIN[i] = Math.round(255 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) ** (1 / 2)); }
// Colours are stored as the square root of the linear value (the shader squares them), so that dark ones keep their steps.
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hyp(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// Frames: 12 numbers, the columns x, y, z and the origin.
export const FRAME = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export const mul = (A, B) => { const o = new Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2] + (c === 3 ? A[9 + r] : 0); return o; };
export const at = (x, y, z, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); return [c, 0, -s, 0, 1, 0, s, 0, c, x, y, z]; };
export const tiltX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; };
export const tiltZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; };
export const apply = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]];

// A lump of leaves (or a stone): a ball with an uneven skin, its faces half flat; flat = 0: round, the faces share their corners.
export function lump(g, x, y, z, r, n, rows, rnd, colours, sy = 0.86, rough = 0.24, flat = 0.4) {
    const P = []; for (let j = 0; j <= rows; j++) { const a = -Math.PI / 2 + Math.PI * j / rows, L = []; for (let i = 0; i < n; i++) { const t = (i + (j % 2) * 0.5) / n * TAU, k = r * (1 + (rnd() - 0.5) * 2 * rough), c = Math.cos(a) * k; L.push([x + Math.cos(t) * c, y + Math.sin(a) * k * sy, z + Math.sin(t) * c]); } if (!j || j === rows) L.fill(L[0]); P.push(L); }
    if (!flat) {
        const col = colours[0], V = P.map((L, j) => (j && j < rows ? L : [L[0]]).map(p => g.vertex(p, unit([p[0] - x, (p[1] - y) / (sy * sy), p[2] - z]), col))), v = (j, i) => V[j][i % V[j].length];
        for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, odd = j % 2; if (j) odd ? g.tri(v(j, i), v(j + 1, e), v(j, e)) : g.tri(v(j, i), v(j + 1, i), v(j, e)); if (j < rows - 1) odd ? g.tri(v(j, i), v(j + 1, i), v(j + 1, e)) : g.tri(v(j, e), v(j + 1, i), v(j + 1, e)); } return;
    }
    const face = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), col = colours[Math.floor(rnd() * colours.length)]; g.tri(...[a, b, c].map(p => { const o = unit([p[0] - x, p[1] - y, p[2] - z]); return g.vertex(p, unit(o.map((q, i) => mix(q, f[i], flat))), col); })); };
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, [A, B] = [P[j], P[j + 1]], odd = j % 2; if (j) odd ? face(A[i], B[e], A[e]) : face(A[i], B[i], A[e]); if (j < rows - 1) odd ? face(A[i], B[i], B[e]) : face(A[e], B[i], B[e]); }
}
const mix = (a, b, t) => a + (b - a) * t;
const CIRCLE = {}, circle = n => CIRCLE[n] ||= Array.from({ length: n + 1 }, (_, i) => [Math.cos(i % n / n * TAU), Math.sin(i % n / n * TAU)]);

export class Mesh {
    // detail: 2 near, 1 from a distance (no railings, no steps, fewer sides).
    constructor(detail = 2) { this.detail = detail; this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; this.bulk = []; this.thin = []; this.fine = false; this.kind = 0; this.lit = 0; this.f = FRAME; this.stack = []; this.glow = []; }
    push(f) { this.stack.push(this.f); this.f = mul(this.f, f); return this; }
    pop() { this.f = this.stack.pop(); return this; }
    of(kind, fn, lit = 0) { const k = this.kind, l = this.lit; this.kind = kind; this.lit = lit; fn(this); this.kind = k; this.lit = l; return this; }
    small(fn) { const f = this.fine; this.fine = true; fn(this); this.fine = f; return this; }
    get near() { return this.detail > 1; }
    vertex(p, n, c, u = 0, v = 0) {
        const f = this.f; this.p.push(f[0] * p[0] + f[3] * p[1] + f[6] * p[2] + f[9], f[1] * p[0] + f[4] * p[1] + f[7] * p[2] + f[10], f[2] * p[0] + f[5] * p[1] + f[8] * p[2] + f[11]);
        this.n.push(Math.round(127 * (f[0] * n[0] + f[3] * n[1] + f[6] * n[2])), Math.round(127 * (f[1] * n[0] + f[4] * n[1] + f[7] * n[2])), Math.round(127 * (f[2] * n[0] + f[5] * n[1] + f[8] * n[2])), 0);
        this.c.push(LIN[c >> 16 & 255], LIN[c >> 8 & 255], LIN[c & 255], 255); this.u.push(u, v); this.m.push(this.kind, this.lit, 0, 0);
        return this.p.length / 3 - 1;
    }
    tri(a, b, c) { (this.fine ? this.thin : this.bulk).push(a, b, c); }
    // Corners anticlockwise as seen from outside.
    quad(a, b, c, d, col, uv = null, n = null) {
        n ||= unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]));
        const i = this.vertex(a, n, col, uv ? uv[0] : 0, uv ? uv[3] : 0); this.vertex(b, n, col, uv ? uv[2] : 0, uv ? uv[3] : 0); this.vertex(c, n, col, uv ? uv[2] : 0, uv ? uv[1] : 0); this.vertex(d, n, col, uv ? uv[0] : 0, uv ? uv[1] : 0);
        this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
    }
    // faces: which of x X y Y z Z are drawn (small letter = the negative side).
    box(x, y, z, w, h, d, c, faces = 'xXyYzZ') {
        const a = x - w / 2, A = x + w / 2, b = y - h / 2, B = y + h / 2, e = z - d / 2, E = z + d / 2;
        for (const f of faces) switch (f) {
            case 'X': this.quad([A, b, E], [A, b, e], [A, B, e], [A, B, E], c, null, [1, 0, 0]); break;
            case 'x': this.quad([a, b, e], [a, b, E], [a, B, E], [a, B, e], c, null, [-1, 0, 0]); break;
            case 'Y': this.quad([a, B, E], [A, B, E], [A, B, e], [a, B, e], c, null, [0, 1, 0]); break;
            case 'y': this.quad([a, b, e], [A, b, e], [A, b, E], [a, b, E], c, null, [0, -1, 0]); break;
            case 'Z': this.quad([a, b, E], [A, b, E], [A, B, E], [a, B, E], c, null, [0, 0, 1]); break;
            case 'z': this.quad([A, b, e], [a, b, e], [a, B, e], [A, B, e], c, null, [0, 0, -1]); break;
        }
    }
    // A bar from a to b: w wide, h high; round = number of sides (0: rectangular). caps close the ends.
    beam(a, b, w, h, c, round = 0, caps = false) {
        const z = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), x = unit(cross(Math.abs(z[1]) > 0.999 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x), on = (p, s, t) => [p[0] + x[0] * s + y[0] * t, p[1] + x[1] * s + y[1] * t, p[2] + x[2] * s + y[2] * t];
        if (round) {
            if (!this.near && round > 6) round = 6;
            const C = circle(round), r = w / 2, i0 = this.p.length / 3;
            for (const [s, t] of C) { const n = [x[0] * s + y[0] * t, x[1] * s + y[1] * t, x[2] * s + y[2] * t]; this.vertex(on(a, s * r, t * r), n, c); this.vertex(on(b, s * r, t * r), n, c); }
            for (let i = 0; i < round; i++) { const k = i0 + i * 2; this.tri(k, k + 2, k + 3); this.tri(k, k + 3, k + 1); }
            return;
        }
        const s = w / 2, t = h / 2, A = [on(a, -s, -t), on(a, s, -t), on(a, s, t), on(a, -s, t)], B = [on(b, -s, -t), on(b, s, -t), on(b, s, t), on(b, -s, t)];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], A[j], B[j], B[i], c); }
        if (caps) { this.quad(A[3], A[2], A[1], A[0], c); this.quad(B[0], B[1], B[2], B[3], c); }
    }
    // axis: 'y' stands, 'x' and 'z' lie. top: radius at the far end.
    cyl(x, y, z, r, h, c, n = 12, axis = 'y', top = r, caps = 3) {
        if (!this.near) n = Math.min(n, 8);
        const C = circle(n), map = axis === 'y' ? (s, t, u) => [t, u, s] : axis === 'x' ? (s, t, u) => [u, s, t] : (s, t, u) => [s, t, u], o = (p) => [x + p[0], y + p[1], z + p[2]], k = (r - top) / h, l = hyp(1, k), i0 = this.p.length / 3;
        for (const [s, t] of C) { const m = map(s / l, t / l, k / l); this.vertex(o(map(s * r, t * r, -h / 2)), m, c); this.vertex(o(map(s * top, t * top, h / 2)), m, c); }
        for (let i = 0; i < n; i++) { const q = i0 + i * 2; this.tri(q, q + 2, q + 3); this.tri(q, q + 3, q + 1); }
        for (const e of [1, 2]) if (caps & e && (e === 1 ? r : top) > 0) { const R = e === 1 ? r : top, sgn = e === 1 ? -1 : 1, m = map(0, 0, sgn), j = this.vertex(o(map(0, 0, sgn * h / 2)), m, c); for (let i = 0; i < n; i++) this.vertex(o(map(C[i][0] * R, C[i][1] * R, sgn * h / 2)), m, c); for (let i = 0; i < n; i++) { const a = j + 1 + i, b = j + 1 + (i + 1) % n; e === 1 ? this.tri(j, b, a) : this.tri(j, a, b); } }
    }
    ball(x, y, z, r, c, n = 12, sy = 1, from = -1) {      // from: -1 a whole ball, 0 a dome
        if (!this.near) n = Math.min(n, 8);
        const C = circle(n), rows = Math.max(3, n >> 1), i0 = this.p.length / 3, a0 = from < 0 ? -Math.PI / 2 : 0;
        for (let j = 0; j <= rows; j++) { const a = a0 + (Math.PI / 2 - a0) * j / rows, k = Math.cos(a), h = Math.sin(a); for (const [s, t] of C) this.vertex([x + t * k * r, y + h * r * sy, z + s * k * r], unit([t * k, h / sy, s * k]), c); }
        for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = i0 + j * (n + 1) + i, b = a + n + 1; this.tri(a, a + 1, b + 1); this.tri(a, b + 1, b); }
    }
    ring(R, r, c, n = 12, k = 6) {      // a tyre in the plane x y
        if (!this.near) { n = 8; k = 4; } const A = circle(n), B = circle(k), i0 = this.p.length / 3;
        for (const [s, t] of A) for (const [u, v] of B) this.vertex([(R + r * u) * s, (R + r * u) * t, r * v], [u * s, u * t, v], c);
        for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i0 + i * (k + 1) + j, b = a + k + 1; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); }
    }
    // An outline in x y pulled along z from -d/2 to d/2; convex outlines only, anticlockwise.
    slab(shape, d, c, sides = true) {
        const n = shape.length; for (const s of [1, -1]) { const i = shape.map(p => this.vertex([p[0], p[1], s * d / 2], [0, 0, s], c)); for (let k = 1; k < n - 1; k++) s > 0 ? this.tri(i[0], i[k], i[k + 1]) : this.tri(i[0], i[k + 1], i[k]); }
        if (sides) for (let i = 0; i < n; i++) { const a = shape[i], b = shape[(i + 1) % n]; this.quad([a[0], a[1], d / 2], [a[0], a[1], -d / 2], [b[0], b[1], -d / 2], [b[0], b[1], d / 2], c); }
    }
    // Railing: posts and two bars. From a distance it is left out.
    rail(a, b, c = 0xd9b13a, h = 1.1, step = 1.9) {
        if (!this.near) return; this.small(() => {
            const l = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / step));
            for (let i = 0; i <= n; i++) { const t = i / n, p = a.map((v, k) => v + (b[k] - v) * t); this.beam(p, [p[0], p[1] + h, p[2]], 0.055, 0.055, c, 3); }
            for (const k of [h, h * 0.52]) this.beam([a[0], a[1] + k, a[2]], [b[0], b[1] + k, b[2]], 0.055, 0.055, c, 3);
        });
    }
    // A lamp: bright at night, and a halo at its place.
    lamp(x, y, z, w, h, d, c = 0xffe2b0, halo = 1) {
        const k = this.kind; this.kind = KIND.LAMP; const f = this.fine; this.fine = true; this.box(x, y, z, w, h, d, c); this.fine = f; this.kind = k;
        if (halo) { const p = apply(this.f, [x, y, z]); this.glow.push(p[0], p[1], p[2], (c >> 16 & 255) / 255, (c >> 8 & 255) / 255 * 0.85, (c & 255) / 255 * 0.7, halo); }
    }
    pane(x, y, z, w, h, d, faces, lit = 0) { this.of(KIND.GLASS, () => this.box(x, y, z, w, h, d, 0x17242c, faces), lit); }
    // A plate with writing: uv = its place in the sheet of signs, ry its turn.
    sign(uv, x, y, z, w, h, ry = 0) { if (!uv) throw new Error('sign'); this.push(at(x, y, z, ry)).of(KIND.SIGN, () => this.small(() => this.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], 0xffffff, uv, [0, 0, 1]))).pop(); }
    // Flights of steps between landings, for the side of a leg.
    stairs(x, z, y0, y1, steel, yellow) {
        const rise = 3.1, run = 3.4; let y = y0, k = 0;
        while (y < y1 - 0.1) {
            const h = Math.min(rise, y1 - y), a = k % 2 ? run / 2 : -run / 2, zz = z + (k % 2 ? 0.45 : -0.45);
            if (this.near) {
                for (const s of [-0.4, 0.4]) { this.beam([x + a, y, zz + s], [x - a, y + h, zz + s], 0.05, 0.22, steel); this.small(() => { this.beam([x + a, y + 1, zz + s], [x - a, y + h + 1, zz + s], 0.05, 0.05, yellow, 3); for (const t of [0.05, 0.35, 0.65, 0.95]) { const px = x + a - 2 * a * t, py = y + h * t; this.beam([px, py, zz + s], [px, py + 1, zz + s], 0.045, 0.045, yellow, 3); } }); }
                this.small(() => { for (let i = 1; i < 13; i++) this.box(x + a - 2 * a * i / 13, y + h * i / 13, zz, 0.26, 0.03, 0.76, steel, 'xXyY'); });
            } else this.beam([x + a, y, zz], [x - a, y + h, zz], 0.8, 0.12, steel);
            y += h; this.box(x - a - Math.sign(a) * 0.55, y - 0.03, z, 1.1, 0.06, 1.9, steel); const ex = x - a - Math.sign(a) * 1.1; this.rail([ex, y, z - 0.95], [ex, y, z + 0.95], yellow, 1.05, 1); k++;
        }
    }
    // Typed arrays; the centre and radius of what is in them.
    done() {
        const n = this.p.length / 3, I = n > 65535 ? new Uint32Array(this.bulk.length + this.thin.length) : new Uint16Array(this.bulk.length + this.thin.length); I.set(this.bulk); I.set(this.thin, this.bulk.length);
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < this.p.length; i++) { const k = i % 3, v = this.p[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
        const c = lo.map((v, k) => (v + hi[k]) / 2), r = n ? hyp(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 : 0, u = new Uint16Array(this.u.length); for (let i = 0; i < u.length; i++) u[i] = Math.round(Math.min(1, Math.max(0, this.u[i])) * 65535);
        return { position: new Float32Array(this.p), normal: new Int8Array(this.n), color: new Uint8Array(this.c), uv: u, kind: new Uint8Array(this.m), index: I, bulk: this.bulk.length, sphere: [...c, r], lo, hi, glow: new Float32Array(this.glow) };
    }
}
export const buffersOf = g => ['position', 'normal', 'color', 'uv', 'kind', 'index', 'glow', 'points', 'form1', 'form2', 'form3', 'at', 'mark', 'cells'].map(k => g[k]).filter(Boolean).map(a => a.buffer);
