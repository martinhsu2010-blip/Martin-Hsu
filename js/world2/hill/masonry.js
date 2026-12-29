// T-057: what a mason, a roofer and a smith make: walls with openings cut into them, arched windows with their mouldings and columns,
// cornices, corbel tables, battlements, balustrades, round towers, spires, roofs, gables, statues. castle.js and cable.js build with it.
//
// Vertices as in shapes.js. Kinds of ../hill/material.js used here: 7 ashlar (a = height of a course in cm, b = how uneven), 8 brick, 9 slate,
// 10 glass (a = seed), 11 gilt; 3, 6 as before. For all of 7 to 10 uv is in metres on the face. Grades (lod): 0 with all carving, 1 the
// same shapes flat on the wall, 2 what one sees from the other side of the bay.
//
// A frame F is a place to work on: o = its origin (x, z), n = the way it faces, t = to the right for someone who looks at it.
// (s, y, d) = metres along t, height, metres out of the wall.
import { Kit } from './shapes.js';

const hyp = Math.hypot, TAU = 2 * Math.PI, PI = Math.PI;
export const C = { WHITE: [0.835, 0.81, 0.755], PALE: [0.89, 0.865, 0.805], GREY: [0.78, 0.755, 0.71], ROCK: [0.70, 0.665, 0.61], BRICK: [0.70, 0.335, 0.25], SLATE: [0.335, 0.385, 0.475], GILT: [0.97, 0.76, 0.33], GLASS: [0.20, 0.24, 0.30], OAK: [0.47, 0.32, 0.21], IRON: [0.16, 0.165, 0.18], LIGHT: [1, 0.84, 0.56], GREEN: [0.35, 0.47, 0.20], BLUE: [0.16, 0.27, 0.52], RED: [0.66, 0.13, 0.12] };
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const ASHLAR = [7, 46, 90], FINE = [7, 34, 60], SMOOTH = [7, 0, 70], RUBBLE = [7, 62, 220], BRICKS = [8, 0, 90], SLATES = [9, 0, 90], GILT = [11, 0, 0], OAK = [3, 14, 190], IRON = [3, 60, 20], LAMP = [6];
export const frame = (x, z, nx, nz) => { const l = hyp(nx, nz); nx /= l; nz /= l; return { o: [x, z], n: [nx, nz], t: [nz, -nx], u: 0 }; };
// The four sides of a rectangle, each from its middle: north, east, south, west.
export const sides = (x0, z0, x1, z1) => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { N: frame(x, z0, 0, -1), E: frame(x1, z, 1, 0), S: frame(x, z1, 0, 1), W: frame(x0, z, -1, 0) }; };
export const rect = (x0, z0, x1, z1, e = 0) => [[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]];
export const circle = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * TAU), z + r * Math.sin(i / n * TAU)]);

export class Mason extends Kit {
    constructor(lod, ox = 0, oz = 0, light = null) { super(lod ? 6000 : 30000); this.lod = lod; this.ox = ox; this.oz = oz; this.light = light; this.seed = 1; this.turn = null; }
    v(p, n, u, v, c, m) { const t = this.turn, q = t ? [p[0] * t[0] - p[2] * t[1] + this.ox, p[1], p[0] * t[1] + p[2] * t[0] + this.oz] : [p[0] + this.ox, p[1], p[2] + this.oz]; if (t) n = [n[0] * t[0] - n[2] * t[1], n[1], n[0] * t[1] + n[2] * t[0]]; return super.v(q, n, u, v, c[3] === undefined && this.light ? [c[0], c[1], c[2], this.light(p[0], p[1], p[2])] : c, m); }
    pick(a, b, c) { return this.lod === 0 ? a : this.lod === 1 ? b : c; }
    at(F, s, y, d = 0) { return [F.o[0] + F.t[0] * s + F.n[0] * d, y, F.o[1] + F.t[1] * s + F.n[1] * d]; }
    dir(F, s, y, d) { return [F.t[0] * s + F.n[0] * d, y, F.t[1] * s + F.n[1] * d]; }
    // A convex face with its front to n. uv: a list, or read off the place itself.
    poly(P, n, c, m, uv) {
        const a = P[0], N = n[0].length ? n[0] : n; let k = 1; let x = 0, y = 0, z = 0; for (; k + 1 < P.length; k++) { const b = P[k], e = P[k + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; x += u[1] * w[2] - u[2] * w[1]; y += u[2] * w[0] - u[0] * w[2]; z += u[0] * w[1] - u[1] * w[0]; }
        const turn = x * N[0] + y * N[1] + z * N[2] < 0, flat = Math.abs(N[1]) > 0.75, l = hyp(N[0], N[2]) || 1, I = P.map((p, i) => { const e = uv ? uv[i] : flat ? [p[0], p[2]] : [(p[0] * N[2] - p[2] * N[0]) / l, p[1]]; return this.v(p, n[0].length ? n[i] : n, e[0], e[1], c, m); });
        for (let i = 1; i + 1 < I.length; i++) if (turn) this.tri(I[0], I[i + 1], I[i]); else this.tri(I[0], I[i], I[i + 1]);
    }
    // A box on a frame. open: letters of sides left out (b bottom, t top, w the side at the wall, l, r, f).
    box(F, s0, s1, y0, y1, d0, d1, c, m, open = 'bw') {
        const P = (s, y, d) => this.at(F, s, y, d); if (!open.includes('f')) this.poly([P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)], this.dir(F, 0, 0, 1), c, m); if (!open.includes('w')) this.poly([P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)], this.dir(F, 0, 0, -1), c, m);
        if (!open.includes('l')) this.poly([P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], this.dir(F, -1, 0, 0), c, m); if (!open.includes('r')) this.poly([P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], this.dir(F, 1, 0, 0), c, m);
        if (!open.includes('t')) this.poly([P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], [0, 1, 0], c, m); if (!open.includes('b')) this.poly([P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], [0, -1, 0], c, m);
    }
    // ---- walls. A hole: { s: its middle, y: its foot, w, h: to the crown, flat } with a round arch above unless flat.
    outline(h, n) { const r = h.w / 2, P = [[h.s - r, h.y]]; if (h.flat) P.push([h.s - r, h.y + h.h], [h.s + r, h.y + h.h]); else { const k = h.rise ?? r, y = h.y + h.h - k; for (let i = 0; i <= n; i++) { const a = PI * (1 - i / n); P.push([h.s + r * Math.cos(a), y + k * Math.sin(a)]); } } P.push([h.s + r, h.y]); return P; }
    wall(F, s0, s1, y0, y1, holes, c, m, d = 0) {
        const n = this.pick(8, 4, 2), N = this.dir(F, 0, 0, 1), quad = (a, b, e, f, y = null) => { if (b - a < 1e-3 || y === null && f - e < 1e-3) return; const P = y || [[a, e], [b, e], [b, f], [a, f]]; this.poly(P.map(([s, y]) => this.at(F, s, y, d)), F.round ? P.map(([s]) => F.round(s)) : N, c, m, P.map(([s, y]) => [F.u + s, y])); };
        const H = holes.filter(h => h.y < y1 && h.y + h.h > y0).sort((a, b) => a.y - b.y); let y = y0;
        for (let i = 0; i < H.length;) {
            let j = i + 1, top = H[i].y + H[i].h; while (j < H.length && H[j].y < top - 1e-3) { top = Math.max(top, H[j].y + H[j].h); j++; } const row = H.slice(i, j).sort((a, b) => a.s - b.s), low = Math.min(...row.map(h => h.y)); quad(s0, s1, y, low); let s = s0;
            for (const h of row) { const a = h.s - h.w / 2, b = h.s + h.w / 2; quad(s, a, low, top); quad(a, b, low, h.y); const O = this.outline(h, n); for (let k = 1; k + 2 < O.length; k++) { const p = O[k], q = O[k + 1]; if (q[0] - p[0] > 1e-3) quad(p[0], q[0], 0, 0, [p, q, [q[0], top], [p[0], top]]); } s = b; } quad(s, s1, low, top); y = top; i = j;
        }
        quad(s0, s1, y, y1);
    }
    // The inner sides of a hole, `deep` metres into the wall from d.
    reveal(F, h, deep, c, m, d = 0) { const O = this.outline(h, this.pick(8, 4, 2)); for (let k = 0; k < O.length; k++) { const p = O[k], q = O[(k + 1) % O.length], u = q[0] - p[0], v = q[1] - p[1], l = hyp(u, v); if (l < 1e-3) continue; if (h.open && k === O.length - 1) continue; this.poly([this.at(F, p[0], p[1], d), this.at(F, q[0], q[1], d), this.at(F, q[0], q[1], d - deep), this.at(F, p[0], p[1], d - deep)], this.dir(F, v / l, -u / l, 0), c, m, [[0, 0], [l, 0], [l, deep], [0, deep]]); } }
    fill(F, h, d, c, m) { const O = this.outline(h, this.pick(8, 4, 2)); this.poly(O.map(([s, y]) => this.at(F, s, y, d)), this.dir(F, 0, 0, 1), c, m, O.map(([s, y]) => [s - h.s, y - h.y])); }
    // A moulding round the arch and the sides of a hole: `wide` metres broad, `out` proud of the wall. legs: metres it comes down below the spring.
    mould(F, h, wide, out, c, m, d = 0, legs = 1e9) {
        const n = this.pick(10, 5, 3), r = h.w / 2, k = h.rise ?? r, ys = h.flat ? h.y + h.h : h.y + h.h - k, foot = Math.max(h.y, ys - legs), I = [[h.s - r, foot]], O = [[h.s - r - wide, foot]]; if (h.flat) { I.push([h.s - r, ys], [h.s + r, ys]); O.push([h.s - r - wide, ys + wide], [h.s + r + wide, ys + wide]); } else for (let i = 0; i <= n; i++) { const a = PI * (1 - i / n), u = Math.cos(a), v = Math.sin(a); I.push([h.s + r * u, ys + k * v]); O.push([h.s + (r + wide) * u, ys + (k + wide) * v]); } I.push([h.s + r, foot]); O.push([h.s + r + wide, foot]);
        const P = ([s, y], e) => this.at(F, s, y, d + e), N = this.dir(F, 0, 0, 1); for (let i = 1; i < I.length; i++) { const a = I[i - 1], b = I[i], e = O[i - 1], f = O[i], u = f[0] - e[0], v = f[1] - e[1], l = hyp(u, v); if (hyp(b[0] - a[0], b[1] - a[1]) + l < 1e-3) continue; this.poly([P(a, out), P(b, out), P(f, out), P(e, out)], N, c, m); if (this.lod < 2 && l > 1e-3) this.poly([P(e, 0), P(f, 0), P(f, out), P(e, out)], this.dir(F, -v / l, u / l, 0), c, m); if (this.lod === 0) { const x = b[0] - a[0], y = b[1] - a[1], q = hyp(x, y); if (q > 1e-3) this.poly([P(a, 0), P(b, 0), P(b, out), P(a, out)], this.dir(F, y / q, -x / q, 0), c, m); } }
    }
    // ---- windows. Each gives back the hole its wall has to leave open (none in the flat grades).
    // kind: one light; two lights under one arch with a column between them and a round eye above; three stepped lights; a rose; a slit.
    window(F, s, y, w, h, kind = 'one', o = {}) {
        const c = o.c || C.PALE, m = SMOOTH, hole = { s, y, w, h }, d = o.d || 0, seed = [10, this.seed++ * 47 % 251, o.dim ? 255 : 0], L = this.lod;
        if (kind === 'slit') { if (L === 0) { this.reveal(F, { ...hole }, 0.3, c, m, d); this.fill(F, hole, d - 0.3, C.IRON, [3, 0, 0]); return hole; } if (L === 1) this.fill(F, hole, d + 0.03, C.IRON, [3, 0, 0]); return null; }
        if (L === 2) { const e = 0.92; this.poly([[s - w / 2 * e, y], [s + w / 2 * e, y], [s + w / 2 * e, y + h * 0.9], [s, y + h], [s - w / 2 * e, y + h * 0.9]].map(([a, b]) => this.at(F, a, b, d + 0.12)), this.dir(F, 0, 0, 1), C.GLASS, seed, [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.9], [0, h], [-w / 2, h * 0.9]]); return null; }
        const deep = L ? -0.03 : 0.22, back = d - deep;      // of the plane with the lights
        this.mould(F, hole, 0.17, L ? 0.05 : 0.09, c, m, d); if (o.hood && !L) this.mould(F, { s, y, w: w + 0.44, h: h + 0.22 }, 0.10, 0.17, c, m, d, 0.25);
        if (o.sill !== false) { const a = w / 2 + 0.3; this.box(F, s - a, s + a, y - 0.17, y, d, d + 0.24, c, m, L ? 'bw' : 'w'); if (!L && !o.plain) for (const e of [-1, 1]) this.box(F, s + e * (a - 0.2) - 0.09, s + e * (a - 0.2) + 0.09, y - 0.42, y - 0.17, d, d + 0.17, c, m, 'tw'); }
        if (o.key && !L) this.box(F, s - 0.13, s + 0.13, y + h - 0.1, y + h + 0.32, d, d + 0.17, c, m, 'w');
        if (!L) this.reveal(F, hole, deep, shade(c, 0.94), m, d);
        const lights = [], n = kind === 'two' ? 2 : kind === 'three' ? 3 : 1; if (n === 1) lights.push({ s, y, w: w - (L ? 0 : 0.16), h: h - (L ? 0 : 0.1) }); else { const g = (w - 0.10) / n, b = g - 0.16; for (let i = 0; i < n; i++) lights.push({ s: s + (i - (n - 1) / 2) * g, y, w: b, h: n === 3 ? h - (i === 1 ? 0.16 : 0.34) - w * 0.16 : h - w * 0.40 }); }
        if (L) { this.fill(F, hole, d + 0.03, C.GLASS, seed); if (n > 1) for (let i = 1; i < n; i++) { const e = s + (i - n / 2) * (w / n); this.poly([this.at(F, e - 0.07, y, d + 0.05), this.at(F, e + 0.07, y, d + 0.05), this.at(F, e + 0.07, y + h * 0.8, d + 0.05), this.at(F, e - 0.07, y + h * 0.8, d + 0.05)], this.dir(F, 0, 0, 1), c, m); } return null; }
        // The plane inside the arch: a wall cut to its shape would show nothing more than one a little larger behind the reveal.
        const eye = n === 2 && w > 1.1 ? { s, y: y + h - w * 0.40, w: w * 0.24, h: w * 0.24, round: true } : null; this.tympanum(F, hole, lights, eye, back, c, m); for (const l of lights) { this.reveal(F, l, 0.14, shade(c, 0.9), m, back); this.fill(F, l, back - 0.14, C.GLASS, seed); } if (eye) this.disc(F, eye.s, eye.y + eye.w / 2, eye.w / 2, back + 0.012, C.GLASS, seed, 8);
        for (let i = 1; i < n; i++) { const e = s + (i - n / 2) * ((w - 0.10) / n), top = Math.min(lights[i].h, lights[i - 1].h) - lights[0].w / 2; this.column(this.at(F, e, 0, back + 0.05), y, y + top, 0.055, c, 6); }
        return hole;
    }
    // What fills an arch round its lights.
    tympanum(F, h, lights, eye, d, c, m) { const n = 8, r = h.w / 2, spring = h.y + h.h - r, roof = s => spring + Math.sqrt(Math.max(0, r * r - (s - h.s) ** 2)), N = this.dir(F, 0, 0, 1), cut = [h.s - r, h.s + r]; for (const l of lights) for (let i = 0; i <= n; i++) cut.push(l.s - l.w / 2 * Math.cos(PI * i / n)); cut.sort((a, b) => a - b); const under = s => { for (const l of lights) if (Math.abs(s - l.s) <= l.w / 2 + 1e-6) return l.y + l.h - l.w / 2 + Math.sqrt(Math.max(0, l.w * l.w / 4 - (s - l.s) ** 2)); return h.y; }; for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], b = cut[i]; if (b - a < 1e-3) continue; const e = (a + b) / 2, inside = lights.some(l => Math.abs(e - l.s) < l.w / 2), lo = inside ? [under(a), under(b)] : [h.y, h.y]; this.poly([[a, lo[0]], [b, lo[1]], [b, roof(b)], [a, roof(a)]].map(([s, y]) => this.at(F, s, y, d)), N, c, m); } }
    disc(F, s, y, r, d, c, m, n = 12) { const P = Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)]); this.poly(P.map(([a, b]) => this.at(F, s + a, y + b, d)), this.dir(F, 0, 0, 1), c, m, P.map(([a, b]) => [a, b + r])); }
    ring(F, s, y, r0, r1, d, out, c, m, n = 16) { const P = (r, i, e) => this.at(F, s + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU), d + e), N = this.dir(F, 0, 0, 1); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, D = k => this.dir(F, k * Math.cos(a), k * Math.sin(a), 0); this.poly([P(r0, i, out), P(r0, i + 1, out), P(r1, i + 1, out), P(r1, i, out)], N, c, m); if (this.lod < 2) this.poly([P(r1, i, 0), P(r1, i + 1, 0), P(r1, i + 1, out), P(r1, i, out)], D(1), c, m); if (!this.lod) this.poly([P(r0, i, 0), P(r0, i + 1, 0), P(r0, i + 1, out), P(r0, i, out)], D(-1), c, m); } }
    // A rose: glass, a moulding, eight spokes with a small ring in the middle and foils at the rim.
    rose(F, s, y, r, d = 0, c = C.PALE) { this.disc(F, s, y, r, d + (this.lod === 2 ? 0.12 : 0.03), C.GLASS, [10, this.seed++ * 47 % 251, 0], this.pick(20, 12, 6)); if (this.lod === 2) return; this.ring(F, s, y, r, r + 0.24, d, 0.13, c, SMOOTH, this.pick(20, 12, 6)); if (this.lod) return; this.ring(F, s, y, r + 0.24, r + 0.4, d, 0.07, c, SMOOTH, 20); this.ring(F, s, y, r * 0.2, r * 0.3, d + 0.03, 0.07, c, SMOOTH, 10); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = k => this.at(F, s + k * Math.cos(a), y + k * Math.sin(a), d + 0.07); this.bar(p(r * 0.3), p(r), 0.05, 0.05, c, SMOOTH); const b = a + TAU / 16; this.ring(F, s + r * 0.74 * Math.cos(b), y + r * 0.74 * Math.sin(b), r * 0.15, r * 0.22, d + 0.03, 0.06, c, SMOOTH, 7); } }
    // A blind arcade: arches on small columns along a wall.
    arcade(F, s0, s1, y, h, step, c = C.PALE, d = 0) { const n = Math.max(1, Math.round((s1 - s0) / step)), g = (s1 - s0) / n; if (this.lod === 2) return; for (let i = 0; i < n; i++) { const s = s0 + (i + 0.5) * g; this.mould(F, { s, y, w: g - 0.24, h }, 0.11, 0.13, c, SMOOTH, d, 0); if (!this.lod) this.fill(F, { s, y, w: g - 0.24, h }, d + 0.015, shade(c, 0.86), SMOOTH); } if (!this.lod) for (let i = 0; i <= n; i++) this.column(this.at(F, s0 + i * g, 0, d + 0.09), y, y + h - (g - 0.24) / 2, 0.075, c, 6); }

    // ---- turned things: a surface round an upright axis through rows [radius, height]
    lathe(x, z, P, n, c, m, a0 = 0, r0 = null) {
        const rows = P.map(([r, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], u = b[1] - a[1], v = a[0] - b[0], l = hyp(u, v) || 1; return [r, y, u / l, v / l]; }), I = []; let len = 0; rows.forEach(([r, y, h, up], i) => { if (i) len += hyp(r - rows[i - 1][0], y - rows[i - 1][1]); for (let k = 0; k <= n; k++) { const a = a0 + k / n * TAU, u = Math.cos(a), w = Math.sin(a); I.push(this.v([x + r * u, y, z + r * w], [u * h, up, w * h], a * (r0 ?? r), m[0] === 9 ? len : y, c, m)); } });
        for (let i = 1; i < rows.length; i++) for (let k = 0; k < n; k++) { const a = (i - 1) * (n + 1) + k, b = a + n + 1; if (rows[i - 1][0] > 1e-4) this.tri(I[a], I[b + 1], I[a + 1]); if (rows[i][0] > 1e-4) this.tri(I[a], I[b], I[b + 1]); }
    }
    ball(x, y, z, r, c, m, n = 8) { const R = this.pick(5, 3, 2), P = []; for (let i = 0; i <= R; i++) { const a = PI * i / R; P.push([r * Math.sin(a), y - r * Math.cos(a)]); } this.lathe(x, z, P, this.pick(n, 6, 4), c, m); }
    blob(x, y, z, rx, ry, rz, yaw, c, m, n = 8) { const R = 6, I = [], u = Math.cos(yaw), w = Math.sin(yaw); for (let i = 0; i <= R; i++) for (let k = 0; k <= n; k++) { const a = PI * i / R, b = k / n * TAU, X = Math.sin(a) * Math.cos(b), Y = -Math.cos(a), Z = Math.sin(a) * Math.sin(b), nx = X / rx, ny = Y / ry, nz = Z / rz, l = hyp(nx, ny, nz); I.push(this.v([x + X * rx * u - Z * rz * w, y + Y * ry, z + X * rx * w + Z * rz * u], [(nx * u - nz * w) / l, ny / l, (nx * w + nz * u) / l], b, Y, c, m)); } for (let i = 0; i < R; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; this.tri(I[a], I[b + 1], I[a + 1]); this.tri(I[a], I[b], I[b + 1]); } }
    // p: [x, , z]. Base, shaft, capital that opens like a cup, plate.
    column(p, y0, y1, r, c, n = 8) { if (this.lod) { this.pole(p[0], y0, y1, p[2], r * 1.1, c, SMOOTH, 4); return; } const h = y1 - y0, b = Math.min(h * 0.14, r * 2.6), k = Math.min(h * 0.2, r * 3.4); this.lathe(p[0], p[2], [[r * 1.7, y0], [r * 1.7, y0 + b * 0.35], [r * 1.25, y0 + b * 0.55], [r * 1.4, y0 + b * 0.75], [r, y0 + b], [r * 0.94, y1 - k], [r * 1.25, y1 - k * 0.92], [r * 0.98, y1 - k * 0.8], [r * 1.7, y1 - k * 0.22], [r * 1.9, y1 - k * 0.2], [r * 1.9, y1]], n, c, SMOOTH); }
    gilt(x, z, y, h, vane = 0) { const n = this.pick(8, 5, 3), r = h * 0.055; if (this.lod === 2) { this.lathe(x, z, [[r * 1.6, y], [0, y + h]], 3, C.GILT, GILT); return; } this.lathe(x, z, [[r * 1.1, y - 0.1], [r * 0.7, y + h * 0.10], [r * 2.4, y + h * 0.20], [r * 2.6, y + h * 0.25], [r * 0.7, y + h * 0.34], [r * 0.5, y + h * 0.5], [r * 1.5, y + h * 0.56], [r * 0.5, y + h * 0.62], [0.001, y + h]], n, C.GILT, GILT); if (vane && !this.lod) { const F = frame(x, z, Math.sin(vane), Math.cos(vane)); for (const e of [1, -1]) { const f = e > 0 ? F : { ...F, n: [-F.n[0], -F.n[1]] }; this.poly([[0, 0.66], [0.32, 0.64], [0.40, 0.70], [0.32, 0.76], [0, 0.78]].map(([s, v]) => this.at(f, s * h * (e > 0 ? 1 : 1), y + v * h, 0.01)), this.dir(f, 0, 0, 1), C.GILT, GILT); } } }
    // The pointed roof of a round tower: it runs out a little at its foot. lucarnes: small dormers round it.
    spire(x, z, r, y, h, o = {}) {
        const n = this.pick(o.n || 24, 14, 8), rows = this.pick([0, 0.025, 0.06, 0.11, 0.2, 0.35, 0.55, 0.78, 1], [0, 0.06, 0.2, 1], [0, 0.1, 1]), R = t => r * (0.93 * (1 - t) + 0.13 * Math.pow(1 - t, 14)); this.lathe(x, z, rows.map(t => [Math.max(0.03, R(t)), y + h * t]), n, C.SLATE, SLATES, 0, r);
        if (this.lod < 2) this.lathe(x, z, [[r * 0.8, y - 0.02], [R(0), y]], n, C.GREY, SMOOTH); this.gilt(x, z, y + h - 0.1, o.gilt ?? h * 0.16, o.vane);
        if (o.lucarnes && this.lod < 2) for (let i = 0; i < o.lucarnes; i++) this.lucarne(x, z, R(0.16), y + h * 0.10, h * 0.115, (i + 0.5) / o.lucarnes * TAU, r * 0.20);
    }
    // A small dormer on a round or a flat roof: at radius r, facing a.
    lucarne(x, z, r, y, h, a, w) { const F = frame(x + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a), Math.sin(a)), P = (s, v, d) => this.at(F, s, y + v, d), out = 0.12 + w * 0.3, c = C.PALE; this.poly([P(-w, 0, out), P(w, 0, out), P(w, h * 0.6, out), P(0, h * 0.6 + w, out), P(-w, h * 0.6, out)], this.dir(F, 0, 0, 1), c, SMOOTH); this.poly([P(-w * 0.45, h * 0.08, out + 0.02), P(w * 0.45, h * 0.08, out + 0.02), P(w * 0.45, h * 0.5, out + 0.02), P(0, h * 0.72, out + 0.02), P(-w * 0.45, h * 0.5, out + 0.02)], this.dir(F, 0, 0, 1), C.GLASS, [10, this.seed++ * 47 % 251, 0], [[-w, 0], [w, 0], [w, h], [0, h], [-w, h]]);
        for (const e of [-1, 1]) { this.poly([P(e * w, 0, out), P(e * w, h * 0.6, out), P(e * w, h * 0.6, -w * 2), P(e * w, 0, -w * 2)], this.dir(F, e, 0, 0), c, SMOOTH); this.poly([P(e * w * 1.25, h * 0.6 - w * 0.25, out + 0.1), P(0, h * 0.6 + w * 1.15, out + 0.1), P(0, h * 0.6 + w * 1.15, -w * 3.2), P(e * w * 1.25, h * 0.6 - w * 0.25, -w * 3.2)], this.dir(F, e * 0.72, 0.69, 0), C.SLATE, SLATES); } if (!this.lod) { const p = P(0, h * 0.6 + w * 1.1, out); this.gilt(p[0], p[2], p[1], w * 2.2); } }

    // ---- along a line: mouldings, corbels, battlements, balustrades. P: [x, z] ...; closed; the outside lies to the left for someone who walks it with
    // out = 1 (a ring as rect() and circle() give it), to the right with -1.
    rail_(P, closed, out) { const n = P.length, k = closed ? n : n - 1, N = [], M = []; for (let i = 0; i < k; i++) { const a = P[i], b = P[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; N.push([(b[1] - a[1]) / l * out, -(b[0] - a[0]) / l * out, l]); } for (let i = 0; i < n; i++) { const a = N[closed ? (i + k - 1) % k : Math.max(0, i - 1)], b = N[closed ? i % k : Math.min(k - 1, i)], f = 1 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); M.push([(a[0] + b[0]) * f, (a[1] + b[1]) * f]); } return { N, M, k, n }; }
    // profile: [out, height] from below upwards.
    sweep(P, closed, profile, c, m, { out = 1, round = false, caps = false } = {}) {
        const { N, M, k, n } = this.rail_(P, closed, out); let u = 0; const at = (i, [d, y]) => [P[i][0] + M[i][0] * d, y, P[i][1] + M[i][1] * d];
        for (let i = 0; i < k; i++) { const j = (i + 1) % n, q = N[i]; let v = profile[0][1]; for (let e = 1; e < profile.length; e++) { const a = profile[e - 1], b = profile[e], dd = b[0] - a[0], dy = b[1] - a[1], l = hyp(dd, dy); if (l < 1e-4) continue; const h = dy / l, up = -dd / l, nn = round ? [M[i], M[j], M[j], M[i]].map(w => { const s = hyp(w[0], w[1]); return [w[0] / s * h, up, w[1] / s * h]; }) : [q[0] * h, up, q[1] * h], w = Math.abs(h) > 0.7 ? [a[1], b[1]] : [v, v + l]; this.poly([at(i, a), at(j, a), at(j, b), at(i, b)], nn, c, m, [[u, w[0]], [u + q[2], w[0]], [u + q[2], w[1]], [u, w[1]]]); v += l; } u += q[2]; }
        if (caps && !closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const q = N[i ? k - 1 : 0]; this.poly(profile.map(p => at(i, p)), [-q[1] * s * out, 0, q[0] * s * out], c, m); }
    }
    // A moulded string course or cornice: `out` proud at its top, `h` high, its top at y.
    cornice(P, closed, y, h, out, c = C.PALE, o = {}) { this.sweep(P, closed, this.pick([[0, y - h], [out * 0.25, y - h * 0.92], [out * 0.25, y - h * 0.7], [out * 0.55, y - h * 0.5], [out * 0.85, y - h * 0.36], [out, y - h * 0.34], [out, y - h * 0.06], [0, y]], [[0, y - h], [out, y - h * 0.4], [out, y - h * 0.05], [0, y]], [[0, y - h], [out, y], [0, y]]), c, SMOOTH, o); }
    // Places at equal distance along the line: (frame, metres) for each.
    pace(P, closed, step, out, f, inset = 0) { const n = P.length, k = closed ? n : n - 1; for (let i = 0; i < k; i++) { const a = P[i], b = P[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round((l - 2 * inset) / step)), g = (l - 2 * inset) / m, nx = (b[1] - a[1]) / l * out, nz = -(b[0] - a[0]) / l * out; for (let e = 0; e < m; e++) { const t = (inset + (e + 0.5) * g) / l; f(frame(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, nx, nz), g, e, m); } } }
    // The same along a line of short pieces (a circle, a bent wall) as one: every `step` metres of its whole length.
    stride(P, closed, step, out, f) { const n = P.length, k = closed ? n : n - 1, S = [0]; for (let i = 0; i < k; i++) S.push(S[i] + hyp(P[(i + 1) % n][0] - P[i][0], P[(i + 1) % n][1] - P[i][1])); const len = S[k], m = Math.max(1, Math.round(len / step)), g = len / m; let i = 0; for (let e = 0; e < m; e++) { const q = (e + 0.5) * g; while (i < k - 1 && S[i + 1] < q) i++; const a = P[i], b = P[(i + 1) % n], l = S[i + 1] - S[i], t = (q - S[i]) / l; f(frame(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[1] - a[1]) / l * out, -(b[0] - a[0]) / l * out), g, e, m); } }
    // Small arches on brackets that carry a parapet `over` metres proud: from y up to y + h.
    corbels(P, closed, y, h, over, step, c = C.PALE, { out = 1, round = false } = {}) {
        if (this.lod === 2) { this.sweep(P, closed, [[0, y], [over, y + h * 0.7], [over, y + h]], c, SMOOTH, { out, round }); return; }
        this.sweep(P, closed, [[0.01, y], [0.01, y + h]], shade(c, 0.86), SMOOTH, { out, round }); const go = round ? this.stride : this.pace; if (this.lod === 1) this.sweep(P, closed, [[0, y + h * 0.35], [over, y + h * 0.62], [over, y + h]], shade(c, 0.93), SMOOTH, { out, round });
        go.call(this, P, closed, step, out, (F, g) => {
            const b = Math.min(0.17, g * 0.17), mid = y + h * 0.52; if (this.lod) { this.box(F, -g / 2 - b, -g / 2 + b, y + h * 0.1, y + h * 0.75, 0, over * 0.9, c, SMOOTH, 'twb'); return; }
            // The bracket, in three steps, half of it from each neighbour.
            const Q = [[0, y], [over * 0.36, y + h * 0.10], [over * 0.42, y + h * 0.24], [over * 0.70, y + h * 0.32], [over * 0.76, y + h * 0.45], [over * 0.98, mid], [over * 0.98, mid + 0.12], [0, mid + 0.12]], s = -g / 2; for (const e of [-1, 1]) this.poly(Q.map(([d, v]) => this.at(F, s + e * b, v, d)), this.dir(F, e, 0, 0), c, SMOOTH); for (let i = 1; i < Q.length - 1; i++) { const [a, p] = Q[i - 1], [r, q] = Q[i], l = hyp(r - a, q - p) || 1; this.poly([this.at(F, s - b, p, a), this.at(F, s + b, p, a), this.at(F, s + b, q, r), this.at(F, s - b, q, r)], this.dir(F, 0, -(r - a) / l, (q - p) / l), c, SMOOTH); }
            const arch = { s: 0, y: mid, w: g - 2 * b - 0.02, h: Math.min(h * 0.40, (g - 2 * b) * 0.62) }; arch.rise = Math.min(arch.w / 2, arch.h * 0.96); this.wall(F, -g / 2, g / 2, mid, y + h, [arch], c, SMOOTH, over); this.reveal(F, { ...arch, open: true }, over, shade(c, 0.8), SMOOTH, over);
        });
    }
    // Battlements on a parapet of thickness th whose foot is at y: outer face at `d` from the line.
    battlement(P, closed, y, o = {}) {
        const { out = 1, round = false, d = 0, th = 0.45, low = 0.85, high = 0.95, w = 1.25, c = C.WHITE, m = FINE, gap = 0.42, slit = true, skip = null } = o, L = this.lod;
        this.sweep(P, closed, [[d, y], [d, y + low]], c, m, { out, round }); if (L < 2) { this.sweep(P, closed, [[d + 0.06, y + low - 0.02], [d + 0.06, y + low + 0.05], [d - th - 0.06, y + low + 0.05], [d - th - 0.06, y + low - 0.02]], C.PALE, SMOOTH, { out }); this.sweep(P, closed, [[d - th, y + low], [d - th, y]], shade(c, 0.95), m, { out, round }); } else this.sweep(P, closed, [[d, y + low], [d - th, y + low], [d - th, y]], c, m, { out });
        (round ? this.stride : this.pace).call(this, P, closed, w, out, (F, g) => {
            if (skip && skip(F)) return; const a = g * (1 - gap) / 2, y0 = y + low, y1 = y0 + high; this.box(F, -a, a, y0, y1, d - th, d, c, m, L === 2 ? 'b' : 'bt'); if (L === 2) return; const e = 0.07, t = 0.10; if (L === 1) { this.box(F, -a - e, a + e, y1, y1 + t, d - th - e, d + e, C.PALE, SMOOTH, 'b'); return; }
            // The coping sheds the rain to four sides.
            this.box(F, -a - e, a + e, y1, y1 + t, d - th - e, d + e, C.PALE, SMOOTH, 't'); const R = [[-a - e, d - th - e], [a + e, d - th - e], [a + e, d + e], [-a - e, d + e]], q = Math.min(a, th / 2) * 0.9, T = [[-a + q, d - th / 2], [a - q, d - th / 2]], pt = ([s, v], h) => this.at(F, s, y1 + t + h, v), H = 0.2; this.poly([pt(R[3], 0), pt(R[2], 0), pt(T[1], H), pt(T[0], H)], this.dir(F, 0, 0.8, 0.6), C.PALE, SMOOTH); this.poly([pt(R[0], 0), pt(R[1], 0), pt(T[1], H), pt(T[0], H)], this.dir(F, 0, 0.8, -0.6), C.PALE, SMOOTH); this.poly([pt(R[0], 0), pt(R[3], 0), pt(T[0], H)], this.dir(F, -0.6, 0.8, 0), C.PALE, SMOOTH); this.poly([pt(R[1], 0), pt(R[2], 0), pt(T[1], H)], this.dir(F, 0.6, 0.8, 0), C.PALE, SMOOTH);
            if (slit) this.poly([[-0.05, 0.22], [0.05, 0.22], [0.05, 0.72], [-0.05, 0.72]].map(([s, v]) => this.at(F, s, y0 + v * high, d + 0.012)), this.dir(F, 0, 0, 1), C.IRON, [3, 0, 0]);
        });
    }
    balustrade(P, closed, y, o = {}) {
        const { out = 1, h = 1.0, c = C.PALE, pier = 4.2, step = 0.36, balls = true } = o; this.sweep(P, closed, [[0.13, y - 0.05], [0.13, y + 0.16], [-0.13, y + 0.16], [-0.13, y - 0.05]], c, SMOOTH, { out, caps: true }); this.sweep(P, closed, [[-0.12, y + h - 0.18], [0.12, y + h - 0.18], [0.17, y + h - 0.10], [0.17, y + h - 0.02], [0, y + h + 0.03], [-0.17, y + h - 0.02], [-0.17, y + h - 0.10], [-0.12, y + h - 0.18]], c, SMOOTH, { out, caps: true });
        if (this.lod === 2) { this.sweep(P, closed, [[0, y + 0.1], [0, y + h - 0.1]], shade(c, 0.8), SMOOTH, { out }); return; } this.stride(P, closed, this.lod ? 0.6 : step, out, F => { const p = this.at(F, 0, 0, 0), r = 0.075; if (this.lod) { this.pole(p[0], y + 0.16, y + h - 0.18, p[2], 0.09, c, SMOOTH, 3); return; } const b = h - 0.34, Y = t => y + 0.16 + b * t; this.lathe(p[0], p[2], [[r * 0.9, Y(0)], [r * 0.6, Y(0.1)], [r * 1.25, Y(0.32)], [r * 0.55, Y(0.72)], [r * 0.6, Y(0.86)], [r * 0.95, Y(1)]], 6, c, SMOOTH); });
        this.stride(P, closed, pier, out, F => { this.box(F, -0.21, 0.21, y - 0.05, y + h + 0.1, -0.21, 0.21, c, SMOOTH, 'bt'); this.box(F, -0.27, 0.27, y + h + 0.1, y + h + 0.2, -0.27, 0.27, c, SMOOTH, 'b'); if (balls) { const p = this.at(F, 0, 0, 0); this.ball(p[0], y + h + 0.38, p[2], 0.2, c, SMOOTH); } });
    }
    // Corner stones, long and short in turn, on the two faces that meet there: at a corner of a rectangle, sx and sz point outwards.
    quoins(x, z, sx, sz, y0, y1, c = C.PALE) { if (this.lod) return; const h = 0.52, n = Math.floor((y1 - y0) / h), A = frame(x, z, sx, 0), B = frame(x, z, 0, sz), e = 0.045; for (let i = 0; i < n; i++) { const a = i % 2 ? 0.95 : 0.55, b = i % 2 ? 0.55 : 0.95, y = y0 + i * h, t = y + h - 0.05; for (const [F, w] of [[A, a], [B, b]]) { const sg = F === A ? -sz * F.t[1] : -sx * F.t[0], s0 = Math.min(0, sg * w), s1 = Math.max(0, sg * w), out = -sg * e; this.box(F, Math.min(s0, out), Math.max(s1, out), y, t, 0, e, c, SMOOTH, 'w'); } } }
    // ---- roofs. Along x (axis 'x') or z over a rectangle, eaves at y0, ridge at y1.
    roof(x0, z0, x1, z1, axis, y0, y1, { over = 0.45, c = C.SLATE, crest = true, ends = 0.1 } = {}) {
        const along = axis === 'x', a0 = along ? x0 : z0, a1 = along ? x1 : z1, b0 = along ? z0 : x0, b1 = along ? z1 : x1, mid = (b0 + b1) / 2, half = (b1 - b0) / 2, slope = (y1 - y0) / half, P = (a, b, y) => along ? [a, y, b] : [b, y, a], L = hyp(y1 - y0, half), len = L * (1 + over / half);
        for (const s of [-1, 1]) { const N = along ? [0, half / L, s * (y1 - y0) / L] : [s * (y1 - y0) / L, half / L, 0], e = mid + s * (half + over), ye = y0 - over * slope, k = 0.62; // the lowest rows run out flatter
            const f = mid + s * half * k, yf = y1 - (y1 - y0) * k + (this.lod < 2 ? -0.0 : 0); this.poly([P(a0 - ends, e, ye), P(a1 + ends, e, ye), P(a1 + ends, f, yf), P(a0 - ends, f, yf)], N, c, SLATES, [[a0, 0], [a1, 0], [a1, len * (1 - k)], [a0, len * (1 - k)]]); this.poly([P(a0 - ends, f, yf), P(a1 + ends, f, yf), P(a1 + ends, mid, y1), P(a0 - ends, mid, y1)], N, c, SLATES, [[a0, len * (1 - k)], [a1, len * (1 - k)], [a1, len], [a0, len]]);
            if (this.lod < 2) { const Q = [P(a0 - ends, e, ye), P(a1 + ends, e, ye), P(a1 + ends, e, ye - 0.16), P(a0 - ends, e, ye - 0.16)]; this.poly(Q, along ? [0, 0, s] : [s, 0, 0], shade(c, 0.7), [3, 20, 40]); } }
        const R = [P(a0, mid, y1 + 0.06), P(a1, mid, y1 + 0.06)]; this.bar(R[0], R[1], 0.13, 0.1, shade(c, 0.75), [3, 40, 30]); if (crest && !this.lod) for (let a = a0 + 0.4; a < a1 - 0.2; a += 0.62) { const p = P(a, mid, y1 + 0.12); this.bar(p, [p[0], p[1] + 0.42, p[2]], 0.025, 0.05, C.IRON, IRON); this.lathe(p[0], p[2], [[0.001, p[1] + 0.32], [0.08, p[1] + 0.42], [0.001, p[1] + 0.56]], 4, C.GILT, GILT); }
    }
    // A pointed wall under a roof: rows of [height of its top, holes], the last goes to the tip. Holes stand inside the width their row has at its top.
    gable(F, half, y0, y1, rows, c, m) { const w = y => half * Math.max(0, (y1 - y) / (y1 - y0)), N = this.dir(F, 0, 0, 1); let y = y0; for (const [t, holes] of [...rows, [y1, []]]) { const a = w(y), b = w(t); if (b > 0.05) this.wall(F, -b, b, y, t, holes.filter(Boolean), c, m); for (const s of [-1, 1]) if (a > 0.01) { const P = b > 0.05 ? [[s * b, y], [s * a, y], [s * b, t]] : s > 0 ? [[-a, y], [a, y], [0, t]] : null; if (P) this.poly(P.map(([u, v]) => this.at(F, u, v, 0)), N, c, m, P.map(([u, v]) => [F.u + u, v])); } y = t; } }
    // The stones on its edges, with leaves that curl up along them, and something on the tip: `top` 'gilt', 'cross', 'pinnacle'.
    rake(F, half, y0, y1, top = 'pinnacle', c = C.PALE, th = 0.55) {
        const L = hyp(half, y1 - y0); for (const s of [-1, 1]) { const u = [-s * half / L, (y1 - y0) / L], n = [s * (y1 - y0) / L, half / L], P = (k, h, d) => this.at(F, s * half + u[0] * k + n[0] * h, y0 + u[1] * k + n[1] * h, d), D = (a, b) => this.dir(F, a, b, 0); const a = -0.5, b = L + 0.1, h = 0.34, d0 = 0.16, d1 = -th;
            this.poly([P(a, h, d0), P(b, h, d0), P(b, h, d1), P(a, h, d1)], D(n[0], n[1]), c, SMOOTH); this.poly([P(a, 0, d0), P(b, 0, d0), P(b, h, d0), P(a, h, d0)], this.dir(F, 0, 0, 1), c, SMOOTH); if (this.lod < 2) { this.poly([P(a, 0, d1), P(b, 0, d1), P(b, h, d1), P(a, h, d1)], this.dir(F, 0, 0, -1), c, SMOOTH); this.poly([P(a, 0, d0), P(a, h, d0), P(a, h, d1), P(a, 0, d1)], D(-u[0], -u[1]), c, SMOOTH); this.poly([P(a, 0, 0), P(b, 0, 0), P(b, 0, d0), P(a, 0, d0)], D(-n[0], -n[1]), c, SMOOTH); }
            if (!this.lod) { const g = 1.25, m = Math.floor((L - 1.2) / g); for (let i = 0; i < m; i++) { const k = 0.9 + i * g, Q = (e, v, d) => P(k + e, h + v, d - 0.2); for (const e of [-1, 1]) this.poly([Q(-0.16, 0, e * 0.1), Q(0.16, 0, e * 0.1), Q(0.30, 0.22, e * 0.05), Q(0.12, 0.34, e * 0.05), Q(0.02, 0.18, e * 0.08)], this.dir(F, 0, 0, e), c, SMOOTH); this.poly([Q(-0.16, 0, -0.1), Q(-0.16, 0, 0.1), Q(0.12, 0.34, 0.05), Q(0.12, 0.34, -0.05)], D(n[0] * 0.8 - u[0] * 0.6, n[1] * 0.8 - u[1] * 0.6), c, SMOOTH); this.poly([Q(0.16, 0, -0.1), Q(0.16, 0, 0.1), Q(0.30, 0.22, 0.05), Q(0.30, 0.22, -0.05)], D(u[0], u[1]), c, SMOOTH); } } }
        const p = this.at(F, 0, 0, (0.16 - th) / 2); if (top === 'gilt') this.gilt(p[0], p[2], y1 + 0.4, 2.2); else if (top === 'pinnacle') this.pinnacle(p[0], p[2], y1 - 0.1, 0.34, 2.6);
    }
    // A square shaft with four small gables and a spirelet with leaves.
    pinnacle(x, z, y, r, h, c = C.PALE) {
        const F = sides(x - r, z - r, x + r, z + r), shaft = h * 0.4; for (const k in F) { this.poly([[-r, 0], [r, 0], [r, shaft], [-r, shaft]].map(([s, v]) => this.at(F[k], s, y + v, 0)), this.dir(F[k], 0, 0, 1), c, SMOOTH); if (!this.lod) this.poly([[-r * 1.15, shaft - r * 0.3], [r * 1.15, shaft - r * 0.3], [0, shaft + r * 1.3]].map(([s, v]) => this.at(F[k], s, y + v, 0.05)), this.dir(F[k], 0, 0, 1), c, SMOOTH); }
        this.lathe(x, z, [[r * 1.45, y + shaft], [r * 0.9, y + shaft + 0.08], [0.03, y + h]], 4, c, SMOOTH, PI / 4); if (this.lod === 2) return; if (!this.lod) for (let i = 1; i < 4; i++) { const t = i / 4, q = r * 1.0 * (1 - t); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; this.blob(x + Math.cos(a) * q, y + shaft + (h - shaft) * t, z + Math.sin(a) * q, r * 0.22, r * 0.2, r * 0.22, 0, c, SMOOTH, 4); } } this.ball(x, y + h, z, r * 0.42, c, SMOOTH, 6);
    }
    // ---- carved figures: someone in a long coat, with a staff or a sword; a seated lion; a shield with a crown.
    statue(x, z, y, h, a, c = C.PALE, staff = true) { const n = this.pick(9, 6, 4), k = h / 1.8, F = frame(x, z, Math.sin(a), Math.cos(a)); this.lathe(x, z, [[0.30, 0], [0.27, 0.10], [0.22, 0.6], [0.19, 0.95], [0.25, 1.2], [0.25, 1.38], [0.10, 1.5], [0.075, 1.55]].map(([r, v]) => [r * k, y + v * k]), n, c, SMOOTH); const H = this.at(F, 0, y + 1.66 * k, 0.02 * k); if (this.lod === 2) { this.pole(H[0], y + 1.5 * k, y + 1.8 * k, H[2], 0.1 * k, c, SMOOTH, 4); return; } this.blob(H[0], H[1], H[2], 0.105 * k, 0.14 * k, 0.11 * k, 0, c, SMOOTH, 7); this.lathe(H[0], H[2], [[0.12 * k, H[1] + 0.05 * k], [0.13 * k, H[1] + 0.13 * k], [0.10 * k, H[1] + 0.13 * k]], 7, C.GILT, GILT); for (const s of [-1, 1]) { this.bar(this.at(F, s * 0.24 * k, y + 1.34 * k, 0), this.at(F, s * 0.30 * k, y + 1.02 * k, 0.10 * k), 0.065 * k, 0.065 * k, c, SMOOTH); this.bar(this.at(F, s * 0.30 * k, y + 1.02 * k, 0.10 * k), this.at(F, s * 0.17 * k, y + 1.06 * k, 0.26 * k), 0.055 * k, 0.055 * k, c, SMOOTH, true); } if (staff) this.bar(this.at(F, 0.2 * k, y, 0.27 * k), this.at(F, 0.17 * k, y + 1.95 * k, 0.26 * k), 0.022 * k, 0.022 * k, C.GILT, GILT, true); }
    // Sections [height, lateral centre, depth, half width, half depth].
    // Use the same carving at the stair and on the bowl. Local origin is the open throat.
    carving(F, y, d, scale, c) {
        const point = (x, h, z) => this.at(F, x * scale, y + h * scale, d + z * scale);
        return (rows, tint = 1, n = this.pick(10, 7, 5), turn = 0) => {
            let prev;
            for (const [h, x, z, w, r] of rows) {
                const ring = Array.from({ length: n }, (_, i) => {
                    const a = TAU * i / n;
                    const u = x + w*Math.sin(a), v = h-.1;
                    return point(u*Math.cos(turn) + v*Math.sin(turn), .1 + v*Math.cos(turn) - u*Math.sin(turn), z + r*Math.cos(a));
                });
                if (prev) for (let i = 0; i < n; i++) {
                    const j = (i + 1) % n;
                    const A = prev[i], B = prev[j], D = ring[i];
                    const u = B.map((v, k) => v - A[k]), v = D.map((v, k) => v - A[k]);
                    const N = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
                    const l = hyp(...N) || 1;
                    this.poly([A, B, ring[j], D], N.map(t => t/l), shade(c, tint), SMOOTH);
                }
                prev = ring;
            }
        };
    }
    lionHead(F, y, d, scale, c = C.PALE) {
        const cut = this.carving(F, y, d, scale, c);
        cut([[-.17,0,-.28,.01,.01],[-.08,0,-.27,.21,.18],[.17,0,-.26,.29,.23],[.34,0,-.28,.24,.19],[.43,0,-.3,.01,.01]], .88);
        if (this.lod === 2) return;
        // Swept, overlapping locks with a second row falling over the cheeks.
        for (let layer = this.lod ? 1 : 0; layer < 2; layer++) {
            const count = layer ? 17 : 13;
            for (let i = 0; i < count; i++) {
                const a = TAU * (i + .35 * layer) / count, u = Math.sin(a), v = Math.cos(a);
                const depth = -.32 + layer*.14;
                const length = .46 + .025*Math.sin(5*a) - .025*layer;
                // Each lock has its own radial axis. The tips curl toward the chest.
                cut([[.24,0,-.26,.07,.06],[.36,.01,depth,.112,.14],
                    [.45,.052*u,depth+.008,.089,.096],
                    [.1+length-.065*v,.102*u,depth-.065,.003,.003]],
                    .73 + layer*.13 + .045*Math.cos(i*4), 7, a);
            }
        }
        cut([[-.11,0,-.06,.08,.01],[0,0,-.065,.147,.075],[.11,0,-.07,.12,.04]], .24);
        cut([[-.19,0,-.12,.015,.01],[-.13,0,-.065,.13,.13],[-.074,0,-.065,.155,.14],[-.062,0,-.07,.01,.01]], .91);
        for (const k of [-1,1]) {
            const side = (rows, tone) => cut(rows.map(([h,x,...rest]) => [h,k*x,...rest]), tone, 8);
            side([[.2,.22,-.26,.065,.055],[.36,.29,-.25,.072,.055],[.405,.31,-.27,.006,.005]], .87);
            side([[.065,.13,-.12,.03,.03],[.16,.16,-.12,.10,.10],[.24,.17,-.12,.09,.065]], .91);
            side([[.172,.125,-.05,.01,.01],[.204,.135,-.045,.067,.032],[.245,.135,-.055,.04,.02]], .4);
            side([[.19,.125,-.016,.01,.006],[.205,.13,-.016,.026,.016],[.223,.13,-.02,.009,.01]], .78);
            side([[.21,.084,-.045,.045,.043],[.265,.145,-.07,.13,.096],[.334,.15,-.135,.093,.067],[.38,.11,-.2,.025,.012]], 1);
            side([[.04,.08,0,.015,.02],[.074,.083,.01,.095,.095],[.126,.085,.007,.092,.106],[.173,.07,-.01,.04,.04]], .98);
            if (!this.lod) side([[-.018,.118,.045,.003,.003],[.078,.12,.04,.023,.023]], 1.08);
        }
        cut([[.095,0,.017,.08,.04],[.17,0,.009,.094,.073],[.28,0,-.076,.06,.085],[.36,0,-.17,.045,.05]]);
        cut([[.098,0,.082,.018,.02],[.146,0,.085,.09,.056],[.172,0,.068,.081,.045],[.18,0,.07,.01,.01]], .48, 8);
    }
    lion(x, z, y, h, a, c = C.PALE) {
        const F = frame(x, z, Math.sin(a), Math.cos(a)), cut = this.carving(F, y, 0, h, c);
        cut([[0,0,-.1,.16,.19],[.21,0,-.11,.215,.27],[.43,0,-.03,.16,.235],[.6,0,.05,.214,.21],[.78,0,.08,.14,.12]]);
        if (!this.lod) cut([[.45,0,.09,.08,.065],[.61,0,.06,.22,.22],[.78,0,.078,.234,.21],[.94,0,.096,.15,.13],[1,0,.1,.01,.01]], .82);
        for (const s of [-1,1]) {
            const leg = (rows, tint) => cut(rows.map(([v,u,...p]) => [v,s*u,...p]), tint, this.lod ? 5 : 9);
            leg([[0,.175,-.085,.1,.21],[.15,.17,-.125,.117,.18],[.31,.173,-.08,.109,.145],[.42,.14,-.08,.01,.01]], .89);
            leg([[0,.128,.267,.09,.12],[.075,.128,.27,.09,.124],[.125,.125,.221,.062,.08],[.34,.122,.18,.052,.077],[.53,.128,.133,.09,.105],[.65,.127,.103,.03,.05]], .98);
            if (!this.lod) for (let i = -1; i <= 1; i++) {
                const u = .128 + i*.053;
                leg([[0,u,.356,.031,.062],[.047,u,.36,.03,.057],[.086,u,.328,.018,.024]]);
            }
        }
        this.lionHead(F, y + .765*h, .305*h, .57*h, c);
    }

    shield(F, s, y, w, h, d, c = C.BLUE, crown = true) { const P = e => [[-1, 1], [1, 1], [1, 0.42], [0.72, 0.16], [0, -0.12], [-0.72, 0.16], [-1, 0.42]].map(([a, b]) => [s + a * w / 2 * e, y + h * (0.5 + (b - 0.45) * 0.9 * e)]), N = this.dir(F, 0, 0, 1); this.poly(P(1.16).map(([a, b]) => this.at(F, a, b, d + 0.06)), N, C.GILT, GILT); this.poly(P(1).map(([a, b]) => this.at(F, a, b, d + 0.10)), N, c, [3, 40, 20]); if (this.lod) return; const O = P(1.16); for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], u = b[0] - a[0], v = b[1] - a[1], l = hyp(u, v); this.poly([this.at(F, a[0], a[1], d), this.at(F, b[0], b[1], d), this.at(F, b[0], b[1], d + 0.06), this.at(F, a[0], a[1], d + 0.06)], this.dir(F, -v / l, u / l, 0), C.GILT, GILT); }
        // On the field a gilt mountain with a star over it.
        this.poly([[-0.36, 0.28], [0.36, 0.28], [0.12, 0.60], [0.02, 0.46], [-0.12, 0.70]].map(([a, b]) => this.at(F, s + a * w, y + b * h, d + 0.12)), N, C.GILT, GILT); for (let i = 0; i < 3; i++) { const a = i / 3 * PI; this.poly([[-1, -0.25], [1, -0.25], [1, 0.25], [-1, 0.25]].map(([p, q]) => this.at(F, s + (p * Math.cos(a) - q * Math.sin(a)) * w * 0.09 + w * 0.17, y + h * 0.78 + (p * Math.sin(a) + q * Math.cos(a)) * w * 0.09, d + 0.12)), N, C.GILT, GILT); }
        if (crown) { const b = y + h * 1.06, r = w * 0.42; this.box(F, s - r, s + r, b, b + h * 0.09, d, d + 0.16, C.GILT, GILT, 'w'); for (let i = 0; i < 5; i++) { const q = s + (i - 2) * r * 0.46; this.poly([[-0.09, 0], [0.09, 0], [0, 0.24]].map(([a, v]) => this.at(F, q + a * w, b + h * 0.09 + v * h, d + 0.10)), N, C.GILT, GILT); const p = this.at(F, q, 0, d + 0.10); this.ball(p[0], b + h * 0.35, p[2], w * 0.045, C.GILT, GILT, 5); } } }
    // A lantern on an arm of iron, and one on a post.
    lantern(F, s, y, d = 0, k = 1) { const p = this.at(F, s, 0, d + 0.62 * k), q = this.at(F, s, 0, d); if (this.lod < 2) { this.bar([q[0], y + 0.5 * k, q[2]], [p[0], y + 0.5 * k, p[2]], 0.03, 0.03, C.IRON, IRON); if (!this.lod) this.bar([q[0], y + 0.02 * k, q[2]], [q[0] + (p[0] - q[0]) * 0.8, y + 0.46 * k, q[2] + (p[2] - q[2]) * 0.8], 0.022, 0.022, C.IRON, IRON); } this.lathe(p[0], p[2], [[0.07 * k, y - 0.32 * k], [0.13 * k, y - 0.27 * k], [0.17 * k, y + 0.12 * k]], this.pick(6, 4, 3), C.LIGHT, LAMP); if (this.lod < 2) this.lathe(p[0], p[2], [[0.24 * k, y + 0.12 * k], [0.2 * k, y + 0.18 * k], [0.05 * k, y + 0.38 * k], [0.02 * k, y + 0.5 * k]], 6, C.IRON, IRON); }
    post(x, z, y, h = 3.6) { const n = this.pick(8, 5, 3); this.lathe(x, z, [[0.24, y], [0.24, y + 0.18], [0.13, y + 0.32], [0.10, y + 0.9], [0.13, y + 0.98], [0.06, y + 1.1], [0.05, y + h - 0.3], [0.12, y + h - 0.2], [0.05, y + h - 0.05]], n, C.IRON, IRON); this.lathe(x, z, [[0.10, y + h - 0.02], [0.19, y + h + 0.1], [0.23, y + h + 0.52]], this.pick(6, 5, 3), C.LIGHT, LAMP); this.lathe(x, z, [[0.32, y + h + 0.52], [0.25, y + h + 0.62], [0.07, y + h + 0.86], [0.02, y + h + 1.12]], this.pick(6, 5, 3), C.IRON, IRON); }
}
