// T-060: vertices and faces in the layout of ../tokyo/arena.js (32 bytes: place, normal, colour, uv, aMat) with the shapes the park
// is built from. A kit has a pen: colour, material, transform, bone. aMat = (kind, a, b, c); the alpha of the colour is the light of
// the lamps near by. For parts that move (bone >= 0) b + 256 c is the bone (motion.js).
import { TAU, clamp } from './plan.js';
const hyp = Math.hypot;
export const KIND = { GROUND: 0, PAINT: 1, METAL: 2, WOOD: 3, WALL: 4, ROOF: 5, GLASS: 6, LIGHT: 7, SIGN: 8, CLOTH: 9, WATER: 10, ROCK: 11, HEDGE: 12, FLOWER: 13, PAVING: 14, ASPHALT: 15, FLOOR: 16, NET: 17 };
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], tint = (c, k) => [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)];
export const unit = v => { const l = hyp(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export class Kit {
    constructor(n = 4000) { this.max = 0; this.grow(n); this.count = 0; this.i = new Uint32Array(n * 2); this.m = 0; this.T = null; this.stack = []; this.c = [1, 1, 1]; this.k = [1, 0, 0, 0]; this.lit = null; this.light = 0; this.bone = -1; this.lod = 0; }
    grow(n) { const b = new ArrayBuffer(n * 32), o = this.b; if (o) new Uint8Array(b).set(new Uint8Array(o)); this.b = b; this.f = new Float32Array(b); this.s = new Int8Array(b); this.u = new Uint8Array(b); this.max = n; }
    // ---- the pen
    pen(c, kind = 1, a = 0, b = 0, d = 0) { if (c) this.c = typeof c === 'number' ? hex(c) : c; const k = this.k; k[0] = kind; k[1] = a; k[2] = b; k[3] = d; return this; }
    // Everything until pop() stands at (x, y, z), turned by a about y and scaled.
    push(x, y, z, a = 0, s = 1) { const c = Math.cos(a) * s, n = Math.sin(a) * s; return this.frame([c, 0, -n], [0, s, 0], [n, 0, c], [x, y, z]); }
    // Axes of the inner frame in the outer one, and its origin.
    frame(X, Y, Z, O) { this.stack.push(this.T); const t = this.T, M = t ? [...this.dir(X), ...this.dir(Y), ...this.dir(Z), ...this.at(O)] : [...X, ...Y, ...Z, ...O]; this.T = M; return this; }
    pop() { this.T = this.stack.pop(); return this; }
    at(p) { const T = this.T; return T ? [T[0] * p[0] + T[3] * p[1] + T[6] * p[2] + T[9], T[1] * p[0] + T[4] * p[1] + T[7] * p[2] + T[10], T[2] * p[0] + T[5] * p[1] + T[8] * p[2] + T[11]] : p; }
    dir(n) { const T = this.T; return T ? [T[0] * n[0] + T[3] * n[1] + T[6] * n[2], T[1] * n[0] + T[4] * n[1] + T[7] * n[2], T[2] * n[0] + T[5] * n[1] + T[8] * n[2]] : n; }
    // A lamp or bulb at p, for show.js: only while `lights` listens.
    bulb(x, y, z, size, colour, mode = 0) { if (this.lights) { const p = this.at([x, y, z]); this.lights.push([p[0], p[1], p[2], size, colour, mode, this.bone]); } }
    v(p, n, u = 0, v = 0) {
        if (this.count >= this.max) this.grow(this.max * 2); const T = this.T; let x = p[0], y = p[1], z = p[2], a = n[0], b = n[1], c = n[2];
        if (T) { const X = T[0] * x + T[3] * y + T[6] * z + T[9], Y = T[1] * x + T[4] * y + T[7] * z + T[10]; z = T[2] * x + T[5] * y + T[8] * z + T[11]; x = X; y = Y; const A = T[0] * a + T[3] * b + T[6] * c, B = T[1] * a + T[4] * b + T[7] * c; c = T[2] * a + T[5] * b + T[8] * c; a = A; b = B; }
        const l = hyp(a, b, c) || 1, k = this.count * 8, q = k * 4, { f, s, u: w, c: C, k: M } = this; f[k] = x; f[k + 1] = y; f[k + 2] = z; s[q + 12] = a / l * 127; s[q + 13] = b / l * 127; s[q + 14] = c / l * 127; w[q + 16] = C[0] * 255 + 0.5; w[q + 17] = C[1] * 255 + 0.5; w[q + 18] = C[2] * 255 + 0.5; w[q + 19] = clamp((this.lit ? this.lit(x, z) : this.light) * 255, 0, 255); f[k + 5] = u; f[k + 6] = v;
        w[q + 28] = M[0]; w[q + 29] = M[1]; if (this.bone >= 0) { w[q + 30] = this.bone & 255; w[q + 31] = this.bone >> 8; } else { w[q + 30] = M[2]; w[q + 31] = M[3]; } return this.count++;
    }
    tri(a, b, c) { if (this.m + 3 > this.i.length) { const n = new Uint32Array(this.i.length * 2); n.set(this.i); this.i = n; } this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
    // Four corners against the clock seen from the front; uv: metres along the edges unless given.
    quad(a, b, c, d, n = null, uv = null) {
        const e = sub(b, a), g = sub(d, a); n ||= unit(cross(e, sub(c, a))); const w = uv ? 0 : hyp(...e), h = uv ? 0 : hyp(...g), U = uv || [0, 0, w, h];
        const A = this.v(a, n, U[0], U[1]), B = this.v(b, n, U[2], U[1]), C = this.v(c, n, U[2], U[3]), D = this.v(d, n, U[0], U[3]); this.tri(A, B, C); this.tri(A, C, D);
    }
    sheet(a, b, c, d, uv = null) { this.quad(a, b, c, d, null, uv); this.quad(b, a, d, c, null, uv ? [uv[2], uv[1], uv[0], uv[3]] : null); }
    // A quad whose front is where n points, whatever the order of its corners.
    face(a, b, c, d, n, uv = null) { const x = cross(sub(b, a), sub(c, a)); if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] >= 0) this.quad(a, b, c, d, n, uv); else this.quad(b, a, d, c, n, uv && [uv[2], uv[1], uv[0], uv[3]]); }
    three(a, b, c, n = null) { n ||= unit(cross(sub(b, a), sub(c, a))); const w = hyp(...sub(b, a)); this.tri(this.v(a, n, 0, 0), this.v(b, n, w, 0), this.v(c, n, w / 2, hyp(...sub(c, a)))); }
    // ---- shapes. box: from corner to corner; skip: letters of faces left out (x X y Y z Z; capital: the higher side).
    box(x0, y0, z0, x1, y1, z1, skip = 'y') {
        const q = (a, b, c, d, n) => this.quad(a, b, c, d, n); const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
        if (!skip.includes('Z')) q(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), [0, 0, 1]); if (!skip.includes('z')) q(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), [0, 0, -1]);
        if (!skip.includes('X')) q(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), [1, 0, 0]); if (!skip.includes('x')) q(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), [-1, 0, 0]);
        if (!skip.includes('Y')) q(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0), [0, 1, 0]); if (!skip.includes('y')) q(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1), [0, -1, 0]);
    }
    cube(x, y, z, hx, hy, hz, skip = '') { this.box(x - hx, y - hy, z - hz, x + hx, y + hy, z + hz, skip); }
    // A box with rounded edges along its length (x), for seats, cars, cushions.
    soft(x, y, z, hx, hy, hz, r = Math.min(hy, hz) * 0.5, n = 2) {
        const P = []; for (const [sy, sz, a0] of [[1, 1, 0], [-1, 1, -TAU / 4], [-1, -1, -TAU / 2], [1, -1, -TAU * 0.75]]) for (let i = 0; i <= n; i++) { const a = TAU / 4 + a0 - i / n * TAU / 4; P.push([y + sy * (hy - r) + r * Math.sin(a), z + sz * (hz - r) + r * Math.cos(a), Math.sin(a), Math.cos(a)]); }
        const m = P.length, R = [-1, 1].map(s => P.map(p => this.v([x + s * hx, p[0], p[1]], [0, p[2], p[3]], s * hx, p[0]))); for (let i = 0; i < m; i++) { const j = (i + 1) % m; this.tri(R[0][i], R[0][j], R[1][j]); this.tri(R[0][i], R[1][j], R[1][i]); }
        for (const s of [-1, 1]) { const c = this.v([x + s * hx, y, z], [s, 0, 0]), E = P.map(p => this.v([x + s * hx, p[0], p[1]], [s, 0, 0], p[1], p[0])); for (let i = 0; i < m; i++) { const j = (i + 1) % m; s > 0 ? this.tri(c, E[i], E[j]) : this.tri(c, E[j], E[i]); } }
    }
    // Turned about y: P = [[radius, height], ...] from below upwards, smooth unless `flat`; from a0 to a1.
    lathe(x, z, P, n = 12, { a0 = 0, a1 = TAU, flat = false, vary = null, round = null } = {}) {
        const m = P.length, whole = a1 - a0 > 6.28, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = hyp(u, v) || 1; return [v / l, -u / l]; }); void whole;
        if (!flat) { let len = 0; const V = P.map((p, i) => { if (i) len += hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); return Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n, c = Math.cos(a), s = Math.sin(a), r = p[0] * (vary ? vary(a, i) : 1); return this.v([x + c * r, p[1], z + s * r], [c * N[i][0], N[i][1], s * N[i][0]], (a - a0) * (round || Math.max(p[0], 0.2)), len); }); }); for (let i = 1; i < m; i++) for (let k = 0; k < n; k++) { const a = V[i - 1][k], b = V[i - 1][k + 1], c = V[i][k + 1], d = V[i][k]; if (P[i - 1][0] > 1e-4) this.tri(a, c, b); if (P[i][0] > 1e-4) this.tri(a, d, c); } return; }
        for (let i = 1; i < m; i++) for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n, p = P[i - 1], q = P[i], u = q[0] - p[0], v = q[1] - p[1], l = hyp(u, v) || 1, h = (a + b) / 2, A = [x + Math.cos(a) * p[0], p[1], z + Math.sin(a) * p[0]], B = [x + Math.cos(b) * p[0], p[1], z + Math.sin(b) * p[0]], C = [x + Math.cos(b) * q[0], q[1], z + Math.sin(b) * q[0]], D = [x + Math.cos(a) * q[0], q[1], z + Math.sin(a) * q[0]]; this.quad(B, A, D, C, [Math.cos(h) * v / l, -u / l, Math.sin(h) * v / l]); }
    }
    pole(x, y0, y1, z, r, n = 6, r1 = r, cap = false) { this.lathe(x, z, cap ? [[r, y0], [r1, y1], [r1, y1], [0, y1]] : [[r, y0], [r1, y1]], n); if (cap) this.disc(x, y1, z, r1, n); }
    disc(x, y, z, r, n = 12, up = 1, r0 = 0) { if (!r0) { const c = this.v([x, y, z], [0, up, 0], 0, 0), R = Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return this.v([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [0, up, 0], Math.cos(a) * r, Math.sin(a) * r); }); for (let k = 0; k < n; k++) up > 0 ? this.tri(c, R[(k + 1) % n], R[k]) : this.tri(c, R[k], R[(k + 1) % n]); return; }
        const R = [r0, r].map(q => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return this.v([x + Math.cos(a) * q, y, z + Math.sin(a) * q], [0, up, 0], Math.cos(a) * q, Math.sin(a) * q); })); for (let k = 0; k < n; k++) { const j = (k + 1) % n, [p, q] = R; if (up > 0) { this.tri(p[k], q[j], q[k]); this.tri(p[k], p[j], q[j]); } else { this.tri(p[k], q[k], q[j]); this.tri(p[k], q[j], p[j]); } } }
    ball(x, y, z, r, n = 8, m = 5, sy = 1) { const P = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; P.push([Math.cos(a) * r + (i === 0 || i === m ? 0 : 0), y + Math.sin(a) * r * sy]); } P[0][0] = 0; P[m][0] = 0; this.lathe(x, z, P, n); }
    // A round bar along points; ends open. up: keeps rings from turning.
    tube(P, r, n = 6, loop = false) {
        const m = P.length; if (m < 2) return; let side = null, len = 0; const R = []; for (let i = 0; i < m; i++) { const a = P[loop ? (i - 1 + m) % m : Math.max(0, i - 1)], b = P[loop ? (i + 1) % m : Math.min(m - 1, i + 1)], t = unit(sub(b, a)); if (!side) side = unit(cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t)); else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = unit(add(side, t, -d)); } const w = cross(t, side), q = typeof r === 'function' ? r(i / (m - 1)) : r; if (i) len += hyp(...sub(P[i], P[i - 1])); R.push(Array.from({ length: n + 1 }, (_, k) => { const c = Math.cos(k / n * TAU), s = Math.sin(k / n * TAU), o = [side[0] * c + w[0] * s, side[1] * c + w[1] * s, side[2] * c + w[2] * s]; return this.v(add(P[i], o, q), o, k / n * TAU * q, len); })); }
        for (let i = 1; i < m + (loop ? 1 : 0); i++) for (let k = 0; k < n; k++) { const p = R[i - 1], q = R[i % m]; this.tri(p[k], p[k + 1], q[k + 1]); this.tri(p[k], q[k + 1], q[k]); }
    }
    // A bar from a to b, hw to the side and hy up; round the four sides, ends if wanted.
    bar(a, b, hw, hy = hw, ends = false) {
        const u = sub(b, a), l = hyp(...u) || 1, h = hyp(u[0], u[2]), t = [u[0] / l, u[1] / l, u[2] / l], s = h > 1e-3 ? [-u[2] / h, 0, u[0] / h] : [1, 0, 0], n = cross(s, t), up = n[1] < 0 ? n.map(v => -v) : n, P = (e, i, j) => [e[0] + s[0] * hw * i + up[0] * hy * j, e[1] + s[1] * hw * i + up[1] * hy * j, e[2] + s[2] * hw * i + up[2] * hy * j], F = (i0, j0, i1, j1, q) => this.face(P(a, i0, j0), P(b, i0, j0), P(b, i1, j1), P(a, i1, j1), q);
        F(-1, 1, 1, 1, up); F(-1, -1, 1, -1, up.map(v => -v)); F(1, -1, 1, 1, s); F(-1, -1, -1, 1, s.map(v => -v)); if (ends) for (const [e, k] of [[a, -1], [b, 1]]) this.face(P(e, -1, -1), P(e, 1, -1), P(e, 1, 1), P(e, -1, 1), t.map(v => v * k));
    }
    // A flat bar seen from two sides only: the far forms of rails and struts.
    strip(a, b, w) { const u = unit(sub(b, a)), s = hyp(u[0], u[2]) > 0.05 ? unit([-u[2], 0, u[0]]) : [1, 0, 0], n = cross(s, u); this.sheet(add(a, n, -w), add(b, n, -w), add(b, n, w), add(a, n, w)); this.sheet(add(a, s, -w), add(b, s, -w), add(b, s, w), add(a, s, w)); }
    // A ring of points [x, z] pulled up from y0 to y1, with a lid; against the clock seen from above or not.
    prism(R, y0, y1, { lid = true, wall = true } = {}) { let area = 0; const n = R.length; for (let i = 0; i < n; i++) { const p = R[i], q = R[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; } const Q = area > 0 ? R : R.slice().reverse(); if (wall) { let s = 0; for (let i = 0; i < n; i++) { const p = Q[i], q = Q[(i + 1) % n], l = hyp(q[0] - p[0], q[1] - p[1]); this.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], null, [s + l, y0, s, y1]); s += l; } }
        if (lid) { let cx = 0, cz = 0; for (const p of Q) { cx += p[0] / n; cz += p[1] / n; } const c = this.v([cx, y1, cz], [0, 1, 0], cx, cz), V = Q.map(p => this.v([p[0], y1, p[1]], [0, 1, 0], p[0], p[1])); for (let i = 0; i < n; i++) this.tri(c, V[(i + 1) % n], V[i]); } }
    // Roofs over the rectangle hx, hz round the origin of the frame: gable along x, hip, tent.
    gable(hx, hz, y, h, over = 0.4, wall = null) { const e = h / hz, o = over, y0 = y - o * e, X = hx + o, Z = hz + o, t = 0.12; this.quad([-X, y0, Z], [X, y0, Z], [X, y + h, 0], [-X, y + h, 0]); this.quad([X, y0, -Z], [-X, y0, -Z], [-X, y + h, 0], [X, y + h, 0]); this.quad([X, y0 - t, Z], [-X, y0 - t, Z], [-X, y + h - t, 0], [X, y + h - t, 0]); this.quad([-X, y0 - t, -Z], [X, y0 - t, -Z], [X, y + h - t, 0], [-X, y + h - t, 0]);
        for (const s of [1, -1]) for (const q of [1, -1]) this.face([s * X, y0 - t, q * Z], [s * X, y0, q * Z], [s * X, y + h, 0], [s * X, y + h - t, 0], [s, 0, 0]); for (const q of [1, -1]) this.face([-X, y0 - t, q * Z], [X, y0 - t, q * Z], [X, y0, q * Z], [-X, y0, q * Z], [0, 0, q]);
        if (wall) { const c = this.c, k = this.k.slice(); wall(); for (const s of [1, -1]) { const a = [s * hx, y, s * hz], b = [s * hx, y, -s * hz], d = [s * hx, y + h, 0]; this.three(a, b, d, [s, 0, 0]); } this.c = c; this.k = k; } }
    hip(hx, hz, y, h, over = 0.4, r = Math.max(0, hx - hz)) { const X = hx + over, Z = hz + over; this.quad([-X, y, Z], [X, y, Z], [r, y + h, 0], [-r, y + h, 0]); this.quad([X, y, -Z], [-X, y, -Z], [-r, y + h, 0], [r, y + h, 0]); this.three([X, y, Z], [X, y, -Z], [r, y + h, 0]); this.three([-X, y, -Z], [-X, y, Z], [-r, y + h, 0]); this.quad([-X, y, -Z], [X, y, -Z], [X, y, Z], [-X, y, Z], [0, -1, 0]); }
    // A picture of the sign sheet (signs.js) on an upright board; the front looks to +z. two: on the back as well.
    board(uv, x, y, z, hw, hh, two = false) { const c = this.c, k = this.k.slice(); this.pen([1, 1, 1], KIND.SIGN, k[1]); this.quad([x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z], [0, 0, 1], uv); if (two) this.quad([x + hw, y - hh, z - 0.04], [x - hw, y - hh, z - 0.04], [x - hw, y + hh, z - 0.04], [x + hw, y + hh, z - 0.04], [0, 0, -1], uv); this.c = c; this.k = k; }
    // For arena.js: vertices, then indices.
    block() { const n = this.count, out = new ArrayBuffer(n * 32 + this.m * 4); new Uint8Array(out).set(new Uint8Array(this.b, 0, n * 32)); new Uint32Array(out, n * 32).set(this.i.subarray(0, this.m)); return { n, m: this.m, data: out }; }
}
// The same shapes for the farthest form: few corners, and nothing at all for what is smaller than a pixel there (least: metres).
export class Coarse extends Kit {
    constructor(n) { super(n); this.least = 0.14; }
    quad(a, b, c, d, n = null, uv = null) { const h = Math.max(Math.abs(a[1] - c[1]), Math.abs(b[1] - d[1])), w = hyp(a[0] - c[0], a[2] - c[2]); if (hyp(h, w) < this.least * 2.4) return; super.quad(a, b, c, d, n, uv); }
    box(x0, y0, z0, x1, y1, z1, skip = 'y') { const a = Math.abs(x1 - x0), b = Math.abs(y1 - y0), c = Math.abs(z1 - z0), e = this.least; if (Math.max(Math.min(a, b), Math.min(b, c), Math.min(a, c)) < e) return; if (a < 0.5) skip += 'zZ'; if (c < 0.5) skip += 'xX'; if (b < 0.3) skip += a < 0.5 || c < 0.5 ? '' : 'xXzZ'; super.box(x0, y0, z0, x1, y1, z1, skip + (skip.includes('y') ? '' : 'y')); }
    soft(x, y, z, hx, hy, hz) { this.box(x - hx, y - hy, z - hz, x + hx, y + hy, z + hz, 'y'); }
    lathe(x, z, P, n = 12, o = {}) {
        let r = 0, y0 = 1e9, y1 = -1e9; for (const p of P) { r = Math.max(r, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (Math.min(r * 2, Math.max(y1 - y0, r)) < this.least) return;
        const Q = P.length > 3 ? P.filter((p, i) => i === 0 || i === P.length - 1 || p[0] === r || hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > r * 0.6) : P; super.lathe(x, z, Q, Math.min(n, r < 0.3 ? 3 : r < 1.2 ? 4 : r < 3 ? 6 : 10), { ...o, flat: false });
    }
    ball(x, y, z, r, n, m, sy = 1) { if (r * 2 < this.least * 1.6) return; const h = r * sy, k = 1.15; super.lathe(x, z, [[0, y - h], [r * k, y - h * 0.1], [0, y + h]], r < 1.2 ? 4 : 6); }
    disc(x, y, z, r, n = 12, up = 1, r0 = 0) { if (r * 2 < this.least * 2) return; super.disc(x, y, z, r, Math.min(n, r < 1.2 ? 4 : 8), up, r0); }
    tube(P, r, n = 6, loop = false) { const q = typeof r === 'function' ? r(0.3) : r; if (q * 2 < this.least) return; const k = Math.max(1, Math.ceil(P.length / 5)), Q = P.filter((_, i) => i % k === 0 || !loop && i === P.length - 1); super.tube(Q.length > 2 || !loop ? Q : P, r, 3, loop); }
    bar(a, b, hw, hy = hw, ends = false) { if (Math.max(hw, hy) * 2 < this.least) return; if (hw < 0.25 && hy < 0.25) super.strip(a, b, Math.max(hw, hy)); else super.bar(a, b, hw, hy, ends); }
    strip(a, b, w) { if (w * 2 >= this.least) super.strip(a, b, w); }
}
