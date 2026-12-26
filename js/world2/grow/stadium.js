// T-050 stage 1: Union Park Stadium, an oval bowl of 168 x 200 m on two by two cells: brick ribs and arches outside, two
// tiers of seats, a roof over the long sides, four floodlight masts, a pitch. Four gates lead through the stands on
// street level. Its parts are extras of the cell (cbd/pieces.js), so that they are built in slices.
import { LAYER } from '../cbd/plan.js';
import { rounded, area } from '../cbd/city.js';
import { GLOW, STONE, DARK, STEEL, WHITE, SHINGLE, mat, plain, lin } from '../cbd/geometry.js';
import { L, boardUv } from './paint.js';

export const CENTRE = [-973, -280], SEG = 48, TOP = 24, PITCH = [29, 46];
const TAU = Math.PI * 2, POW = 2.6, BRICK = mat(L.BRICKS, 0xbc6248, 26), SHADE = mat(L.BRICKS, 0x84412f, 26), CONCRETE = mat(LAYER.ASHLAR, 0xcfc9bc, 60), TREAD = plain(0xa9a69c), IRON = plain(0x2a3233), CREAM = plain(0xe8dcc2);
const FARWALL = { l: L.FARARCH, k: 2, t: 0, p: 26, c: BRICK.c }, SEATS = { l: L.SEATS, k: 1, t: 0, p: 90, c: [1, 1, 1] }, TURF = v => ({ l: LAYER.GRASS, k: 1, t: 0, p: 80, c: v ? lin(0xc6e0a0) : lin(0xa2c884) }), LINE = { l: LAYER.STUCCO, k: 1, t: 0, p: 60, c: [0.95, 0.95, 0.92] }, BOARD = { l: L.BOARD, k: 1, t: 0, p: 230, c: [1, 1, 1] };
// A point of the bowl: s 0 at the pitch, 1 at the facade; edge k (of 48) between two segments. Angle 0 is south, a quarter east.
const at = (s, k) => { const f = (k - 0.5) / SEG * TAU, x = Math.sin(f), z = Math.cos(f), r = (Math.abs(x / (42 + 42 * s)) ** POW + Math.abs(z / (61 + 39 * s)) ** POW) ** (-1 / POW); return [CENTRE[0] + x * r, CENTRE[1] + z * r]; };
const gate = k => k % 12 === 0, roofed = k => Math.abs(Math.sin(k / SEG * TAU)) > 0.66;
// Profile of the stands: [s, height]; between them rows of seats.
const LOW = [0, 0.42, 1.1, 7.2], HIGH = [0.48, 0.92, 9.8, 22.2];

// ---- plan: the parts of the cell, its solid boxes, the ground round the bowl.
export function plan(c) {
    const add = (kind, x, z, o = {}) => c.extras.push({ kind, x, z, ...o });
    c.walls = [];
    for (let q = 0; q < 8; q++) {
        const e = { from: q * 6, r1: 42, h1: 36, hx: 1.2, solid: [], far: farSector }, m = at(0.6, q * 6 + 3.5);
        for (let k = q * 6; k < q * 6 + 6; k++) for (const [s0, s1, y0, y1] of gate(k) ? [[0.46, 1, 7, TOP]] : [[0, 0.2, 0, 3.4], [0.2, 0.46, 0, 7.2], [0.46, 0.74, 0, 16], [0.74, 1.015, 0, TOP]]) {
            const a = at(s0, k), b = at(s0, k + 1), p = at(s1, k), q1 = at(s1, k + 1), u = [p[0] - q1[0], p[1] - q1[1]], n = [-(b[1] - a[1]), b[0] - a[0]], l = Math.hypot(...n), N = [n[0] / l, n[1] / l], i = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], o = [(p[0] + q1[0]) / 2, (p[1] + q1[1]) / 2], deep = Math.abs((o[0] - i[0]) * N[0] + (o[1] - i[1]) * N[1]) / 2, sign = (o[0] - i[0]) * N[0] + (o[1] - i[1]) * N[1] > 0 ? 1 : -1;
            const w = [(i[0] + o[0]) / 2, (i[1] + o[1]) / 2, (l + Math.hypot(...u)) / 4, deep, y0, y1, Math.atan2(N[0] * sign, N[1] * sign)]; c.walls.push(w); e.solid.push([w[0] - m[0], w[1] - m[1], ...w.slice(2)]);
        }
        add('stands', m[0], m[1], e);
    }
    add('pitch', CENTRE[0], CENTRE[1], { r1: 60, h1: 3, hx: 1, solid: [-1, 1].flatMap(s => [[-3.66, s * PITCH[1], 0.1, 0.1, 0, 2.5], [3.66, s * PITCH[1], 0.1, 0.1, 0, 2.5], [0, s * (PITCH[1] + 2), 3.7, 0.1, 0, 2.3]]), far: farPitch });
    for (const k of [6.5, 18.5, 30.5, 42.5]) { const p = at(1.09, k), ry = Math.atan2(CENTRE[0] - p[0], CENTRE[1] - p[1]); add('mast', p[0], p[1], { ry, r1: 6, h1: 53, hx: 1.6, solid: [[0, 0, 1.3, 1.3, 0, 46]], far: (g, a) => mast(g, a, false) }); }
    // Forecourt before the east gate: booths, banners, trees and seats; a row of trees round the other sides.
    const X = -868, Z = CENTRE[1];
    for (const s of [-1, 1]) { for (const d of [13, 21]) add('booth', X - 5, Z + s * d, { ry: Math.PI / 2 }); for (let k = 0; k < 5; k++) add('banner', X + 7 - (k % 2) * 12, Z + s * (30 + k * 10), { hue: k + (s > 0 ? 2 : 0) }); for (const [x, z] of [[X + 6, 13], [X + 6, 21], [X - 4, 38], [X - 4, 52], [X - 2, 66], [X - 2, 80], [X - 6, 94]]) c.fixed.push(['tree', x, Z + s * z, 0, 1]); for (const z of [17, 25]) c.fixed.push(['bench', X + 6, Z + s * z, Math.PI / 2, 1]); for (const z of [7, 34, 58, 82]) c.fixed.push(['lamp', X + 1, Z + s * z, -Math.PI / 2, 1]); }
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (const [x, z] of [[84, 92], [76, 101], [88, 78], [64, 107]]) { const p = [CENTRE[0] + sx * x, CENTRE[1] + sz * z]; if (p[0] > c.slab[0] + 3 && p[0] < -880) c.fixed.push(['tree', p[0], p[1], 0, 1 + (x % 2)]); }
}
// Pavement between the pitch and the kerb. The oval of the pitch itself belongs to the meshes below (it is lit at night).
export function lay(c) {
    const P = rounded(c.outlines[0], c.radius, 0.32), hit = f => { const d = [Math.sin(f), Math.cos(f)]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], e = [b[0] - a[0], b[1] - a[1]], w = [a[0] - CENTRE[0], a[1] - CENTRE[1]], det = e[0] * d[1] - e[1] * d[0]; if (Math.abs(det) < 1e-9) continue; const t = (e[0] * w[1] - e[1] * w[0]) / det, v = (d[0] * w[1] - d[1] * w[0]) / det; if (t > 0 && v >= -1e-9 && v <= 1 + 1e-9) return [CENTRE[0] + d[0] * t, CENTRE[1] + d[1] * t]; } return null; };
    const put = (p, m) => { const q = p.filter((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01; }); if (q.length > 2) c.decks.push({ poly: area(q) > 0 ? q : q.reverse(), m }); }, angle = p => (Math.atan2(p[0] - CENTRE[0], p[1] - CENTRE[1]) + TAU) % TAU;
    for (let k = 0; k < SEG; k++) {
        const f0 = (k - 0.5) / SEG * TAU, f1 = (k + 0.5) / SEG * TAU, a = at(0, k), b = at(0, k + 1), o = at(1, k), p = at(1, k + 1), between = P.filter(q => { const g = angle(q); return g > f0 && g < f1 || k === 0 && g - TAU > f0; }).sort((m, n) => (angle(m) - f0 + TAU) % TAU - (angle(n) - f0 + TAU) % TAU);
        put([a, b, p, o], 'cobble'); put([o, p, hit(f1), ...between.reverse(), hit(f0)], k > 7 && k < 17 ? 'plaza' : 'pave');
    }
}

// ---- geometry
const frame = (k, s, y) => { const a = at(s, k), b = at(s, k + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0]], out = n[0] * (a[0] - CENTRE[0]) + n[1] * (a[1] - CENTRE[1]) > 0 ? 1 : -1, N = [n[0] * out, n[1] * out]; return { l, u, N, ry: Math.atan2(N[0], N[1]), P: (t, h, o) => [a[0] + u[0] * t + N[0] * o, y + h, a[1] + u[1] * t + N[1] * o] }; };
// A wall between x = a and b with an arched opening cut into its foot, and the reveal of the opening.
function arch(g, P, a, b, y0, y1, w, spring, rise, front, back, m, shade, n) {
    const c = (a + b) / 2, H = v => spring + rise * Math.sqrt(Math.max(0, 1 - v * v)), face = (s0, s1, h0, h1) => g.quad(P(s0, h0, front), P(s1, h0, front), P(s1, h1, front), P(s0, h1, front), m);
    face(a, c - w, y0, y1); face(c + w, b, y0, y1);
    for (const s of [-1, 1]) { const p = [P(c + s * w, y0, back), P(c + s * w, y0, front), P(c + s * w, spring, front), P(c + s * w, spring, back)]; s < 0 ? g.quad(p[1], p[0], p[3], p[2], shade) : g.quad(p[0], p[1], p[2], p[3], shade); }
    for (let k = 0; k < n; k++) { const v0 = -Math.cos(k / n * Math.PI), v1 = -Math.cos((k + 1) / n * Math.PI), s0 = c + v0 * w, s1 = c + v1 * w, h0 = H(v0), h1 = H(v1); g.quad(P(s0, h0, front), P(s1, h1, front), P(s1, y1, front), P(s0, y1, front), m); g.quad(P(s0, h0, back), P(s1, h1, back), P(s1, h1, front), P(s0, h0, front), shade); g.quad(P(s0, h0, front + 0.06), P(s1, h1, front + 0.06), P(c + v1 * (w + 0.4), h1 + 0.4 * Math.sqrt(Math.max(0, 1 - v1 * v1)) + 0.02, front + 0.06), P(c + v0 * (w + 0.4), h0 + 0.4 * Math.sqrt(Math.max(0, 1 - v0 * v0)) + 0.02, front + 0.06), CREAM); }
}
function sector(g, e, a, fine) {
    const Y = a.P(0, 0, 0)[1], V = (p, h) => [p[0], Y + h, p[1]], n = fine ? 6 : 4;
    for (let k = e.from; k < e.from + 6; k++) {
        const open = gate(k), f = frame(k, 1, Y), { l, P } = f, inward = (s0, h0, s1, h1, m, uv) => g.quad(V(at(s0, k + 1), h0), V(at(s0, k), h0), V(at(s1, k), h1), V(at(s1, k + 1), h1), m, uv), box = (t, h, o, hx, hy, hz, m, faces = 'frltu') => { const p = P(t, h, o); g.box(p[0], p[1], p[2], hx, hy, hz, m, f.ry, faces); };
        // Rows: a tread and the row of seats on its back edge.
        const tier = ([s0, s1, y0, y1], rows) => { for (let r = 0; r < rows; r++) { const p = s0 + (s1 - s0) * r / rows, q = s0 + (s1 - s0) * (r + 1) / rows, h = y0 + (y1 - y0) * r / (rows - 1), h1 = y0 + (y1 - y0) * (r + 1) / (rows - 1), w = Math.max(4, Math.round(l * (0.55 + 0.45 * p) / 0.62)) / 4; inward(p, h, q, h, TREAD); if (r < rows - 1) inward(q, h, q, h1, SEATS, [[0, 0.02], [w, 0.02], [w, 0.48], [0, 0.48]]); } };
        if (!open) { inward(0, 0, 0, LOW[2], CREAM); tier(LOW, fine ? 12 : 6); } inward(LOW[1], LOW[3], HIGH[0], LOW[3], TREAD); inward(HIGH[0], open ? 6.6 : LOW[3], HIGH[0], HIGH[2], CREAM); tier(HIGH, fine ? 14 : 7);
        inward(HIGH[1], HIGH[3], HIGH[1], TOP, SHADE); inward(HIGH[1], TOP, 1, TOP, CONCRETE);
        if (open) {      // the way in: walls, a ceiling with lamps
            for (const [q, s] of [[k, 1], [k + 1, -1]]) for (const [s0, s1, h0, h1] of [[0, LOW[1], LOW[2], LOW[3]], [LOW[1], 1, LOW[3], LOW[3]]]) { const p = [V(at(s0, q), 0), V(at(s1, q), 0), V(at(s1, q), h1), V(at(s0, q), h0)]; s > 0 ? g.quad(p[1], p[0], p[3], p[2], SHADE) : g.quad(...p, SHADE); }
            g.quad(V(at(LOW[1], k), 6.6), V(at(LOW[1], k + 1), 6.6), V(at(1, k + 1), 6.6), V(at(1, k), 6.6), CONCRETE); inward(LOW[1], 6.6, LOW[1], LOW[3], CREAM);
            for (const s of [0.6, 0.75, 0.9]) { const p = at(s, k + 0.5); g.box(p[0], Y + 6.5, p[1], 1.6, 0.06, 0.25, GLOW(0xffe6bc), f.ry, 'frbu'); }
        }
        // Facade: an arch on the ground, two above it, an attic of louvres, bands of stone.
        arch(g, P, 0, l, 0, 8, l / 2 - 1.5, 4, open ? 2.5 : 2.9, 0, open ? -0.2 : -1.3, BRICK, SHADE, n);
        if (!open) { const w = l / 2 - 1.5; g.quad(P(l / 2 - w, 0, -1.3), P(l / 2 + w, 0, -1.3), P(l / 2 + w, 7, -1.3), P(l / 2 - w, 7, -1.3), { l: L.STEEL, k: 2, t: 0, p: 26, c: lin(0x2f4a45) }, [[k * 4, 300], [k * 4 + 3, 300], [k * 4 + 3, 302], [k * 4, 302]]); box(l / 2, 1.1, -1.2, w, 1.1, 0.15, SHADE, 'ft'); }
        for (const q of [0, 1]) { const s0 = q * l / 2, s1 = s0 + l / 2, w = l / 4 - 0.95; arch(g, P, s0, s1, 9, 17.6, w, 14.2, w * 0.9, 0, -0.6, BRICK, SHADE, n); g.quad(P((s0 + s1) / 2 - w, 9, -0.6), P((s0 + s1) / 2 + w, 9, -0.6), P((s0 + s1) / 2 + w, 17.3, -0.6), P((s0 + s1) / 2 - w, 17.3, -0.6), { l: L.STEEL, k: 2, t: 0, p: 26, c: lin(0x2f4a45) }, [[k * 4 + q * 2, 310], [k * 4 + q * 2 + 1, 310], [k * 4 + q * 2 + 1, 312], [k * 4 + q * 2, 312]]); }
        box(l / 2, 8.5, 0.05, l / 2 + 0.15, 0.5, 0.35, CREAM, 'ftu'); box(l / 2, 18, 0.05, l / 2 + 0.15, 0.4, 0.35, CREAM, 'ftu'); box(l / 2, 23.6, 0.1, l / 2 + 0.2, 0.42, 0.55, CREAM, 'ftu');
        g.quad(P(0, 18.4, 0), P(l, 18.4, 0), P(l, 23.2, 0), P(0, 23.2, 0), BRICK); if (fine) for (let q = 0; q < 4; q++) box((q + 0.5) * l / 4, 20.8, 0.02, l / 8 - 0.45, 1.5, 0.06, mat(LAYER.LOUVRE, 0x3f5a54, 8), 'frltu');
        // The rib between two segments, a fin of steel above it.
        const p = P(0, 0, 0); g.box(p[0] + f.N[0] * 0.35, Y + 11.9, p[2] + f.N[1] * 0.35, 0.95, 11.9, 1.05, BRICK, f.ry, 'frl'); g.box(p[0] + f.N[0] * 0.4, Y + 0.7, p[2] + f.N[1] * 0.4, 1.1, 0.7, 1.2, STONE, f.ry, 'frlt'); g.box(p[0] + f.N[0] * 0.4, Y + 24.4, p[2] + f.N[1] * 0.4, 1.15, 0.5, 1.2, CREAM, f.ry, 'frbltu'); if (fine) { g.box(p[0] + f.N[0] * 1.5, Y + 6.2, p[2] + f.N[1] * 1.5, 0.16, 0.42, 0.16, GLOW(0xffdca0), f.ry, 'frbltu'); }
        if (open) { const w = Math.min(5, l / 2 - 0.9), main = k === 12, v = main ? 0 : 3; box(l / 2, 9.6, 0.75, w + 0.15, w / 4 + 0.15, 0.2, DARK, 'frbltu'); g.quad(P(l / 2 - w, 9.6 - w / 4, 0.97), P(l / 2 + w, 9.6 - w / 4, 0.97), P(l / 2 + w, 9.6 + w / 4, 0.97), P(l / 2 - w, 9.6 + w / 4, 0.97), BOARD, boardUv(v)); }
        if (roofed(k)) roof(g, k, Y, true);
        // The big screens over the two ends.
        if (k === 0 || k === 24) { const w = 11, c = at(0.93, k + 0.5), s = Math.sin(f.ry), q = Math.cos(f.ry), R = (u, h, o) => [c[0] - q * u - s * o, Y + h, c[1] + s * u - q * o]; g.box(c[0], Y + 28.4, c[1], w + 0.4, 3.3, 0.5, DARK, f.ry, 'frbltu'); g.quad(R(-w, 25.6, 0.53), R(w, 25.6, 0.53), R(w, 31.1, 0.53), R(-w, 31.1, 0.53), BOARD, boardUv(0)); for (const u of [-w * 0.7, w * 0.7]) { const b = R(u, 0, 0); g.box(b[0], Y + 24.6, b[2], 0.3, 1, 0.3, IRON, f.ry, 'frbl'); } }
    }
}
function roof(g, k, Y, near) {
    const p = (s, h, q) => { const b = at(s, q); return [b[0], Y + h, b[1]]; }, A = [1.02, 26.4], B = [0.36, 30.2], tin = SHINGLE(0xdfe2dc);
    g.quad(p(A[0], A[1], k), p(A[0], A[1], k + 1), p(B[0], B[1], k + 1), p(B[0], B[1], k), tin); g.quad(p(A[0], A[1] - 0.5, k + 1), p(A[0], A[1] - 0.5, k), p(B[0], B[1] - 0.5, k), p(B[0], B[1] - 0.5, k + 1), WHITE);
    g.quad(p(B[0], B[1] - 0.55, k + 1), p(B[0], B[1] - 0.55, k), p(B[0], B[1], k), p(B[0], B[1], k + 1), near ? GLOW(0xffe9c4) : CREAM); g.quad(p(A[0], A[1] - 0.6, k), p(A[0], A[1] - 0.6, k + 1), p(A[0], A[1], k + 1), p(A[0], A[1], k), CREAM);
    for (const [q, s] of [[k, -1], [k + 1, 1]]) if (!roofed(k + s)) { const c = [p(A[0], A[1] - 0.5, q), p(B[0], B[1] - 0.5, q), p(B[0], B[1], q), p(A[0], A[1], q)]; s < 0 ? g.quad(c[1], c[0], c[3], c[2], CREAM) : g.quad(...c, CREAM); }
    if (!near) return;
    // A truss over every rib: posts on the back wall, a tie from their heads.
    const bar = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = Math.hypot(d[0], d[2]) || 1, n = [-d[2] / h * r, d[0] / h * r]; g.quad([a[0] + n[0], a[1], a[2] + n[1]], [a[0] - n[0], a[1], a[2] - n[1]], [b[0] - n[0], b[1], b[2] - n[1]], [b[0] + n[0], b[1], b[2] + n[1]], IRON); g.quad([a[0] - n[0], a[1], a[2] - n[1]], [a[0] + n[0], a[1], a[2] + n[1]], [b[0] + n[0], b[1], b[2] + n[1]], [b[0] - n[0], b[1], b[2] - n[1]], IRON); };
    const c = at(0.97, k); g.box(c[0], Y + 28.6, c[1], 0.28, 4.8, 0.28, IRON, k / SEG * TAU, 'frblt'); bar(p(0.97, 33.2, k), p(0.5, 29.7, k), 0.14); bar(p(0.97, 33.2, k), p(0.74, 28.3, k), 0.1); bar(p(0.97, 33.2, k), p(1.03, 24.6, k), 0.14);
}
function farSector(g, a, e) {
    const Y = a.P(0, 0, 0)[1], V = (p, h) => [p[0], Y + h, p[1]], RED = plain(0xa03530), k0 = e.from;
    for (let k = k0; k < k0 + 6; k++) {
        const { l, P, N, ry } = frame(k, 1, Y), inward = (s0, h0, s1, h1, m) => g.quad(V(at(s0, k + 1), h0), V(at(s0, k), h0), V(at(s1, k), h1), V(at(s1, k + 1), h1), m), face = (y0, y1, m, uv) => g.quad(P(0, y0, 0), P(l, y0, 0), P(l, y1, 0), P(0, y1, 0), m, uv), p = P(0, 0, 0);
        if (gate(k)) face(0, 8, DARK); else face(0, 8, FARWALL, [[k * 4, 300], [k * 4 + 1, 300], [k * 4 + 1, 301], [k * 4, 301]]); face(8, 18, FARWALL, [[k * 4, 310], [k * 4 + 2, 310], [k * 4 + 2, 311], [k * 4, 311]]); face(18, 23, BRICK); face(23, TOP, CREAM);
        g.box(p[0] + N[0] * 0.35, Y + 12.4, p[2] + N[1] * 0.35, 0.95, 12.4, 1.05, BRICK, ry, 'frlt');
        inward(0, 0, 0, LOW[2], CREAM); inward(0, LOW[2], LOW[1], LOW[3], RED); inward(LOW[1], LOW[3], HIGH[0], HIGH[2], CREAM); inward(HIGH[0], HIGH[2], HIGH[1], HIGH[3], RED); inward(HIGH[1], HIGH[3], 1, TOP, CONCRETE);
        if (roofed(k)) roof(g, k, Y, false);
    }
}
// ---- the pitch: mown stripes, lines, goals with nets.
function pitch(g, e, a, fine) {
    const [hx, hz] = PITCH, uv = (x0, x1, z0, z1) => [[x0 / 2.8, -z1 / 2.8], [x1 / 2.8, -z1 / 2.8], [x1 / 2.8, -z0 / 2.8], [x0 / 2.8, -z0 / 2.8]], flat = (x0, x1, z0, z1, y, m, t = null) => a.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], m, t || undefined), W = 0.07, h = 0.035;
    oval(g, a); const N = 14, Z = hz + 4; for (let k = 0; k < N; k++) { const z0 = -Z + k * 2 * Z / N, z1 = z0 + 2 * Z / N; flat(-hx - 2.5, hx + 2.5, z0, z1, 0.02, TURF(k % 2), uv(-hx - 2.5, hx + 2.5, z0, z1)); }
    const run = (x0, x1, z0, z1) => flat(x0 - W, x1 + W, z0 - W, z1 + W, h, LINE), ring = (cx, cz, r, f0, f1, n) => { for (let k = 0; k < n; k++) { const p = f0 + (f1 - f0) * k / n, q = f0 + (f1 - f0) * (k + 1) / n, R = (f, d) => [cx + Math.sin(f) * (r + d), h, cz + Math.cos(f) * (r + d)]; a.quad(R(p, W), R(q, W), R(q, -W), R(p, -W), LINE); } };
    run(-hx, hx, -hz, -hz); run(-hx, hx, hz, hz); run(-hx, -hx, -hz, hz); run(hx, hx, -hz, hz); run(-hx, hx, 0, 0); ring(0, 0, 9.15, 0, TAU, fine ? 32 : 16); flat(-0.2, 0.2, -0.2, 0.2, h + 0.01, LINE);
    for (const s of [-1, 1]) {
        const A = (d0, d1, w0, w1) => run(w0, w1, Math.min(s * (hz - d0), s * (hz - d1)), Math.max(s * (hz - d0), s * (hz - d1)));
        for (const [w, d] of [[17, 14], [8, 5]]) { A(0, d, -w, -w); A(0, d, w, w); A(d, d, -w, w); } const t = Math.acos(4 / 9.15); ring(0, s * (hz - 10), 9.15, (s > 0 ? Math.PI : 0) - t, (s > 0 ? Math.PI : 0) + t, fine ? 8 : 4); flat(-0.15, 0.15, s * (hz - 10) - 0.15, s * (hz - 10) + 0.15, h, LINE);
        for (const u of [-3.66, 3.66]) { a.box(u, 1.22, s * hz, 0.07, 1.22, 0.07, WHITE, 'frblt'); a.bar([u, 2.4, s * hz], [u, 2.2, s * (hz + 1.2)], 0.03, WHITE); a.bar([u, 2.2, s * (hz + 1.2)], [u, 0.05, s * (hz + 2)], 0.03, WHITE); } a.box(0, 2.44, s * hz, 3.73, 0.07, 0.07, WHITE, 'frbltu');
        if (fine) { for (let k = -12; k <= 12; k++) a.bar([k * 0.3, 2.2, s * (hz + 1.2)], [k * 0.3, 0.05, s * (hz + 2)], 0.008, WHITE); for (let k = 1; k < 6; k++) a.bar([-3.66, k * 0.37, s * (hz + 2 - k * 0.14)], [3.66, k * 0.37, s * (hz + 2 - k * 0.14)], 0.008, WHITE); }
        for (const u of [-1, 1]) { a.box(u * hx, 0.75, s * hz, 0.02, 0.75, 0.02, WHITE, 'frbl'); a.box(u * hx + 0.2, 1.35, s * hz, 0.2, 0.14, 0.015, plain(0xd6463c), 'fb'); a.box(u * (hx + 4.6), 0.55, s * 14, 0.1, 0.5, 11, plain([0x1f4a46, 0x8a2f24][(u + s + 2) / 2 & 1]), 'frblt'); }
        a.box(s * (hx + 6.2), 1.1, 0, 1, 0.06, 4, plain(0xd8dcd8), 'frbltu'); for (const v of [-3.8, 3.8]) a.box(s * (hx + 6.2), 0.55, v, 0.95, 0.55, 0.05, IRON, 'frbl'); a.box(s * (hx + 6.6), 0.4, 0, 0.3, 0.05, 3.6, plain(0xa03530), 'frbltu');
    }
}
function oval(g, a) { const Y = a.P(0, 0, 0)[1], m = mat(LAYER.STUCCO, 0xb0664e, 30), c = CENTRE; for (let k = 0; k < SEG; k++) { const p = at(0, k), q = at(0, k + 1); g.tri([p[0], Y, p[1]], [q[0], Y, q[1]], [c[0], Y, c[1]], m); } }
function farPitch(g, a) { oval(g, a); const [hx, hz] = PITCH; a.quad([-hx - 2.5, 0.12, hz + 4], [hx + 2.5, 0.12, hz + 4], [hx + 2.5, 0.12, -hz - 4], [-hx - 2.5, 0.12, -hz - 4], TURF(1), [[0, 0], [22, 0], [22, 35], [0, 35]]); }
// A lattice mast of 46 m, its lamps towards the pitch.
function mast(g, a, near) {
    const w = y => 1.35 - y * 0.018, m = STEEL, H = 46;
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.bar([p * w(0), 0, q * w(0)], [p * w(H), H, q * w(H)], 0.13, m);
    if (near) for (let k = 0; k < 12; k++) { const y0 = k * H / 12, y1 = (k + 1) * H / 12, s = k % 2 ? 1 : -1; for (const q of [-1, 1]) { a.bar([-s * w(y0), y0, q * w(y0)], [s * w(y1), y1, q * w(y1)], 0.06, m); a.bar([q * w(y0), y0, -s * w(y0)], [q * w(y1), y1, s * w(y1)], 0.06, m); } } else a.box(0, H / 2, 0, 0.35, H / 2, 0.35, m, 'frbl');
    a.box(0, 0.4, 0, 1.9, 0.4, 1.9, CONCRETE); a.box(0, H + 2.6, 0.1, 4.6, 3, 0.25, IRON, 'frbltu');
    for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const x = -3.6 + c * 1.8, y = H + 0.6 + r * 1.35; if (near) a.cyl(x, y - 0.02, 0.36, 0.02, 0.02, 0.04, 3, IRON); a.quad([x - 0.72, y - 0.5, 0.62], [x + 0.72, y - 0.5, 0.62], [x + 0.72, y + 0.55, 0.42], [x - 0.72, y + 0.55, 0.42], GLOW(0xfff6e4)); }
}
const booth = (g, e, a, fine) => { const m = plain(0x1f4a46); a.box(0, 1.25, 0, 1.5, 1.25, 1.2, BRICK, 'frbl'); a.box(0, 2.62, 0, 1.9, 0.12, 1.6, CREAM, 'frbltu'); a.cyl(0, 2.74, 0, 2.3, 0.15, 0.95, 4, SHINGLE(0x4f6a62), true, TAU / 8); a.box(0, 1.55, 1.21, 1, 0.5, 0.03, GLOW(0xffdca8), 'f'); a.box(0, 0.98, 1.35, 1.1, 0.05, 0.2, m, 'frbltu'); a.quad([-1.4, 2.12, 1.24], [1.4, 2.12, 1.24], [1.4, 2.5, 1.24], [-1.4, 2.5, 1.24], BOARD, boardUv(1)); if (fine) for (const u of [-0.33, 0.33]) a.box(u, 1.55, 1.25, 0.03, 0.5, 0.02, m, 'f'); };
const banner = (g, e, a) => { const c = plain([0xa03530, 0xe8c25a, 0x1f4a46, 0xe8dcc2][e.hue % 4]), d = plain([0xe8dcc2, 0xa03530, 0xe8c25a, 0x1f4a46][e.hue % 4]); a.cyl(0, 0, 0, 0.09, 0.06, 8, 6, STEEL); a.cyl(0, 0, 0, 0.4, 0.35, 0.3, 8, CONCRETE); a.box(0.72, 7.7, 0, 0.72, 0.03, 0.03, STEEL, 'frbltu'); a.card([0.1, 3.6, 0], [1.4, 3.6, 0], [1.4, 7.65, 0], [0.1, 7.65, 0], c); a.card([0.1, 5.3, 0.03], [1.4, 4.7, 0.03], [1.4, 5.5, 0.03], [0.1, 6.1, 0.03], d); };
export const PARTS = { stands: sector, pitch, mast: (g, e, a) => mast(g, a, true), booth, banner };
export const SOLIDS = { stands: e => e.solid, pitch: e => e.solid, mast: e => e.solid, booth: () => [[0, 0, 1.5, 1.2, 0, 2.7]], banner: () => [[0, 0, 0.3, 0.3, 0, 3]] };
// The bowl on the map: a ring of boxes and the green in it.
export const onMap = () => ({ boxes: Array.from({ length: 24 }, (_, q) => { const k = q * 2, a = at(0.2, k + 0.5), b = at(1, k + 0.5), p = at(1, k - 0.5), n = at(1, k + 1.5); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), Math.hypot(p[0] - n[0], p[1] - n[1]) + 0.6, Math.hypot(a[0] - b[0], a[1] - b[1])]; }), green: [CENTRE[0], CENTRE[1], 0, 2 * PITCH[1], 2 * PITCH[0]] });
