// T-060: what one cannot walk or drive through, as boxes: x, foot, z, half x, height, half z, turn (SOLID numbers each). Kept few: a
// body for each comes only near the player and the car (index.js).
import { SHORES, CASTLE, TAU, PLAZA, along, LINES, STATIONS, POOL } from './plan.js';
import { land, groundAt } from './land.js';
import { MAKE } from './things.js';
import { GATE_SOLIDS, HOTEL_SOLIDS, MANSION_SOLIDS, STAND_SOLIDS, THEATRE_SOLIDS, MAZE } from './houses.js';
import { supports, STATION_AT, SLIDES, bridges } from './machines.js';
import { quays, placeOf, gatesOf, boothAt, BOOTH } from './stations.js';
import { WHEEL, SHIP, HALL } from './motion.js';
import { landmarkSolids } from './landmarks.js';
import { stones } from './shore.js';
import { CASTLE_SOLIDS, BEDS_SOLIDS } from './castle.js';
const { sin, cos } = Math; export const SOLID = 7;
const TRUNK = [0.4, 0.42, 0.44, 0.26, 0.28, 0.2, 0.22, 0.24, 0.3, 0.14, 0.26, 0.26];
export function solids(L) {
    const out = [], put = (x, y, z, hx, hz, h, a = 0) => out.push(x, y - 0.6, z, hx, h + 0.6, hz, a), group = (x, y, z, a, list) => { const c = cos(a), s = sin(a); for (const [u, v, hx, hz, h, t = 0] of list) put(x + u * c + v * s, y, z - u * s + v * c, hx, hz, h, a + t); };
    const HOUSES = { gate: GATE_SOLIDS, hotel: HOTEL_SOLIDS, mansion: MANSION_SOLIDS, grandstand: STAND_SOLIDS, theatre: THEATRE_SOLIDS, maze: MAZE.walls.map(w => [w[0], w[1], w[2], w[3], 2.3, 0]), heart: [[0, 0, 2.6, 2.6, 8, 0]], beds: BEDS_SOLIDS };
    for (const [type, x, y, z, a, args] of L.items) { if (type === '@maze') { for (const w of HOUSES.maze) put(x + w[0], groundAt(x + w[0], z + w[1]), z + w[1], w[2], w[3], 2.3); continue; } group(x, y, z, a, type[0] === '@' ? HOUSES[type.slice(1)] || [] : MAKE[type].solids(args)); }
    for (const t of L.trees) { const r = TRUNK[t[3]] * t[4] + 0.04; put(t[0], t[1], t[2], r, r, 5); }
    // Rides: columns, legs, towers, halls, fences, platforms.
    const F = supports(); for (const [x, z, y, r, , g] of F.steel) put(x, g, z, r + 0.05, r + 0.05, Math.min(9, y - g)); for (const [x, z, y, r, , g] of F.mine) put(x, g, z, r, r, y - g); for (const [x, z, y, r, , g] of F.family) put(x, g, z, r, r, y - g); for (const [x, z, y, , , g] of F.flume) put(x, g, z, 0.7, 0.7, Math.min(6, y - g)); for (const q of F.wood) if (!q[6]) put(q[0], q[5], q[1], 1.35, 1.35, Math.min(8, Math.max(0.6, q[2] - q[5])));
    const V = land.level; for (const [x, y, z, hx, hz, h, a] of landmarkSolids()) put(x, y, z, hx, hz, h, a); for (const [x, y, z, s, a] of SHORES.flatMap(q => stones(q))) if (s > 0.6) put(x, y - s * 0.3, z, s * 0.66, s * 0.58, s * 0.8, -a);
    for (const [u, v, hx, hz, h, t, foot] of CASTLE_SOLIDS) out.push(CASTLE.x - u, V.centre + (foot ?? -0.6), CASTLE.z - v, hx, h + (foot ? 0 : 0.6), hz, t);
    { const p = PLAZA.ferris, a = WHEEL.turn; group(p.x, V.ferris, p.z, a, [[-18, -9, 1.7, 1.7, 9], [18, -9, 1.7, 1.7, 9], [-18, 9, 1.7, 1.7, 9], [18, 9, 1.7, 1.7, 9], [-10.5, 2.4, 1.6, 1.4, 3], [10.5, 2.4, 1.6, 1.4, 3], [0, 0, 13, 4.6, 0.55]]); }
    put(PLAZA.tower.x, V.tower, PLAZA.tower.z, 1.3, 1.3, 40); { const p = PLAZA.ship; group(p.x, V.ship, p.z, SHIP.turn, [[-5.3, -8.2, 0.6, 0.6, 5], [5.3, -8.2, 0.6, 0.6, 5], [-5.3, 8.2, 0.6, 0.6, 5], [5.3, 8.2, 0.6, 0.6, 5], [-3.2, 0, 0.9, 7, 0.9], [3.2, 0, 0.9, 7, 0.9]]); }
    const round = (p, y, r, n, h, a0, a1, w = 0.1) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n, l = Math.abs(a1 - a0) / n * r / 2; put(p.x + cos(a) * r, y, p.z + sin(a) * r, l, w, h, Math.PI / 2 - a); } };
    round(PLAZA.tower, V.tower, 7.2, 14, 1.3, 0.35, TAU - 0.35); put(PLAZA.swing.x, V.swing, PLAZA.swing.z, 2, 2, 12); round(PLAZA.swing, V.swing, 15.5, 20, 1, 0.3, TAU - 0.3); put(PLAZA.carousel.x, V.carousel, PLAZA.carousel.z, 3, 3, 8); put(PLAZA.teacups.x, V.teacups, PLAZA.teacups.z, 2, 2, 5);
    { const p = PLAZA.bumper, X = HALL.hx, Z = HALL.hz; for (const s of [-1, 1]) { put(p.x, V.bumper + 0.3, p.z + s * Z, X, 0.14, 0.8); put(p.x + s * X, V.bumper + 0.3, p.z, 0.14, Z, 0.8); for (let i = 0; i < 6; i++) put(p.x + (i / 5 * 2 - 1) * (X + 1.6), V.bumper, p.z + s * (Z + 1.7), 0.25, 0.25, 5); } }
    for (const a of [-3, 3]) for (const b of [-4, 4]) put(SLIDES.x + a, V.river, SLIDES.z + b, 0.3, 0.3, 20); for (const s of [-1, 1]) put(POOL.x + s * POOL.hx, V.pool - 1.5, POOL.z + 5, 0.6, POOL.hz * 0.75, 1.8); put(POOL.x, V.pool - 1.5, POOL.z + POOL.hz + 0.5, POOL.hx, 1.1, 4.4);
    // Under the platforms, so that one takes the stairs; the rails of the bridges.
    for (const q of quays()) {
        const at = (u, v, y, hx, hz, h) => { const [x, z] = placeOf(q, u, v); put(x, y, z, hx, hz, h, q.a); }, foot = q.y - q.h; for (const s of q.sides) at(0, s * q.off, foot, q.hx, q.half, q.h - 0.45); for (const u of q.stairs) for (const s of [-1, 1]) at(u + s * q.wide / 2, -q.off - q.half - q.h * 0.85, foot, 0.05, q.h * 0.85, q.h + 0.8);
        // The rail along the track with its open gates, the rail behind and the booth.
        for (const s of q.sides) { for (const [a, b] of gatesOf(q)) at((a + b) / 2, s * (q.off - q.half + 0.24), q.y, (b - a) / 2, 0.05, 1.05); if (s > 0) at(0, q.off + q.half - 0.12, q.y, q.hx, 0.05, 1.0); } if (q.half > 1.5) at(...boothAt(q), q.y, BOOTH.hx, BOOTH.hz, 2.2); }
    for (const b of bridges()) for (let i = 0; i < 4; i++) { const u = (i / 4 + 0.125) * 2 - 1; for (const s of [-1, 1]) group(b.x, b.y + b.arch * (1 - u * u), b.z, b.a, [[u * b.hx, s * (b.hz - 0.08), b.hx / 4, 0.08, 1.05]]); }
    for (const st of STATIONS) { const q = STATION_AT[st.id]; if (q) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) group(q.x, q.y, q.z, q.a, [[(i / 5 * 2 - 1) * 17.4, s * 1.9, 0.15, 0.15, 4]]); } void along; void LINES;
    return Float32Array.from(out);
}
