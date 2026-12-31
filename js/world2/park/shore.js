// T-060 A2: the water of the park and its edge. The shore is the smooth line of plan.js (SHORES), not the squares of the ground: ground.js cuts
// the ground half a metre outside of it, and a coping of stone or a bank of pebbles, boulders and reeds covers the cut.
// Water: uv = (metres from the shore, metres along it); aMat = (WATER, mode, metres across the river * 18, depth * 80). Modes: material.js.
import { SHORES, RIVER, POOL, FALLS, TAU, onRim, mix, hyp, off, clamp, ss, lineOf } from './plan.js';
import { land } from './land.js';
import { KIND, hex, tint } from './kit.js';
import { bridges } from './machines.js';
import { tracks } from './tracks.js';
import { boulder } from './rocks.js';
const dice = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 4.7) * 43758.5453; return v - Math.floor(v); };
export const TONES = { centre: 0x2f97a8, flume: 0x2f7f7c, creek: 0x37807a, river: 0x2fb4c8, splash: 0x35bccb, pool: 0x33b6cc };
const STEP = [2.2, 3.6, 8], SECTORS = { centre: 6, flume: 6, creek: 3, river: 10, splash: 2 }, shoreOf = id => SHORES.find(s => s.id === id);
// Angles along a line, so that a whole number of sectors fits every form: the corners of a coarse form are corners of the fine one.
const count = (e, lod) => { const len = Math.PI * (3 * (e.rx + e.rz) - Math.sqrt((3 * e.rx + e.rz) * (e.rx + 3 * e.rz))); return Math.max(24, Math.ceil(len / STEP[lod] / 60) * 60); };

export function water(K, id, lod) {
    const L = land.level, y = L[id + 'Water'], c = hex(TONES[id]);
    if (id === 'pool') { const X0 = POOL.x - POOL.hx, Z0 = POOL.z - POOL.hz - 1, m = lod === 2 ? 10 : 30, V = []; K.pen(c, KIND.WATER, 3, 0, 136); for (let j = 0; j <= m; j++) for (let i = 0; i <= 8; i++) { const x = X0 + i / 8 * 2 * POOL.hx, z = mix(Z0, POOL.z + POOL.hz, j / m), h = POOL.deep * ss((z - POOL.z + POOL.hz) / (2 * POOL.hz) * 1.25) - 0.28; V.push(K.v([x, y, z], [0, 1, 0], 0.15 + Math.max(0, h) / 0.42, x)); } for (let j = 0; j < m; j++) for (let i = 0; i < 8; i++) { const a = j * 9 + i; K.tri(V[a], V[a + 10], V[a + 1]); K.tri(V[a], V[a + 9], V[a + 10]); } return; }
    const s = shoreOf(id), e = s.e, n = count(e, lod), run = id === 'river', wide = RIVER.wide, inner = Math.min(e.rx, e.rz), T = run ? [0, 0.5, 1.3, 2.8, 4.6, 6.5, 8.4, 10.2, 11.7, 12.5, 13] : [0, 0.5, 1.3, 2.8, 5, 9, 15].filter(t => t < inner * 0.75), rows = []; let len = 0, was = null;
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, mid = onRim(e, a, run ? -6.5 : 0); if (was) len += hyp(mid[0] - was[0], mid[1] - was[1]); was = mid; rows.push(T.map(t => { const p = onRim(e, a, -t); K.pen(c, KIND.WATER, run ? 1 : 0, run ? t * 18 : 0, s.deep * 80); return K.v([p[0], y, p[1]], [0, 1, 0], run ? Math.min(t, wide - t) : t, len); })); }
    for (let i = 0; i < n; i++) for (let k = 1; k < T.length; k++) { const [a, b, d, f] = [rows[i][k - 1], rows[i][k], rows[i + 1][k], rows[i + 1][k - 1]]; K.tri(a, b, d); K.tri(a, d, f); }
    if (!run) { const m = K.v([e.x, y, e.z], [0, 1, 0], inner, 0); for (let i = 0; i < n; i++) K.tri(rows[i].at(-1), m, rows[i + 1].at(-1)); }
}

// ---- the edge. What comes over the shore at its own level keeps it open: the bridges, the boats of the flume, the ends of the slides.
let gaps = null; const openings = () => {
    if (gaps && gaps.H === land.H) return gaps; const G = []; for (const b of bridges()) G.push((x, z, m) => { const u = x - b.x, v = z - b.z, c = Math.cos(b.a), q = Math.sin(b.a); return Math.abs(u * c - v * q) < b.hx + m && Math.abs(u * q + v * c) < b.hz + m; });
    { const c = tracks().flume, P = c.P.filter(p => { const d = Math.abs(shoreOf('flume').at(p[0], p[2])); return d < 5 && p[1] < land.level.flume + 1.6; }); G.push((x, z, m) => P.some(p => hyp(p[0] - x, p[2] - z) < 1.7 + m)); } gaps = G; gaps.H = land.H; return G;
};
export const openAt = (x, z, m = 0) => openings().some(f => f(x, z, m));
export const banks = () => SHORES.flatMap(s => Array.from({ length: SECTORS[s.id] }, (_, k) => { const a = k / SECTORS[s.id] * TAU, b = (k + 1) / SECTORS[s.id] * TAU, y = land.level[s.id + 'Water'], B = [1e9, y - 1, 1e9, -1e9, y + 2.2, -1e9]; for (let i = 0; i <= 8; i++) for (const [e, d0] of s.lines) { const p = onRim(e, mix(a, b, i / 8), d0); B[0] = Math.min(B[0], p[0] - 3); B[2] = Math.min(B[2], p[1] - 3); B[3] = Math.max(B[3], p[0] + 3); B[5] = Math.max(B[5], p[1] + 3); } return { id: s.id, k, box: B }; }));
// Boulders of a natural bank: [x, y, z, size, turn, seed]; also for solids.js.
export function stones(s) {
    if (s.bank) return []; const y = land.level[s.id + 'Water'] + 0.28, out = []; for (let i = 0; i < 90; i++) { const a = (i + 0.7 * dice(i, 1)) / 90 * TAU, h = dice(i, 2), size = 0.22 + 0.75 * dice(i, 3) ** 2.4, d = mix(-1.1, 0.9, h), p = onRim(s.e, a, d); if (dice(Math.floor(i / 5), 4) < 0.35 && size < 0.5 || openAt(p[0], p[1], 0.8)) continue; out.push([p[0], y - (d < 0 ? 0.42 : 0.06), p[1], size, a * 3, i]); } return out;
}
export function bank(K, { id, k }, lod) {
    const s = shoreOf(id), Y = land.level[id + 'Water'] + 0.28, m = SECTORS[id], n = count(s.e, lod), i0 = Math.round(n * k / m), i1 = Math.round(n * (k + 1) / m), stone = id === 'centre' ? hex(0xd9cfbc) : hex(0xe2cda4);
    for (const [e, d0, way] of s.lines) {
        const at = (i, d, y) => { const p = onRim(e, i / n * TAU, d0 + way * d); return [p[0], Y + y, p[1]]; }; let along = 0;
        for (let i = i0; i < i1; i++) {
            const a = onRim(e, i / n * TAU, d0), b = onRim(e, (i + 1) / n * TAU, d0), l = hyp(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, out = [(b[1] - a[1]) / l * way, -(b[0] - a[0]) / l * way], dot = (mx - e.x) * out[0] + (mz - e.z) * out[1], o = dot * way > 0 ? out : [-out[0], -out[1]], uv = (v0, v1) => [along, v0, along + l, v1]; along += l;
            const face = (d1, y1, d2, y2, nn, v) => K.face(at(i, d1, y1), at(i + 1, d1, y1), at(i + 1, d2, y2), at(i, d2, y2), nn, v); if (openAt(mx, mz)) { K.pen(tint(stone, 0.8), KIND.ROCK, 2, 0, 200); face(1.1, 0.015, 0.1, 0.015, [0, 1, 0]); face(0.1, 0.015, -0.02, -0.12, [-o[0], 1, -o[1]]); face(-0.02, -0.12, -0.4, -0.9, [-o[0], 0.3, -o[1]]); continue; }
            if (s.bank) {      // blocks of stone, some lighter than others, with a rounded lip over the water
                const c = tint(stone, 0.92 + 0.14 * dice(i, d0 ? 9 : 8)); K.pen(c, KIND.PAVING, 1); face(1.02, 0.055, 0.0, 0.055, [0, 1, 0], uv(0, 1.02)); if (lod === 2) { face(0, 0.055, 0, -0.55, [-o[0], 0.1, -o[1]], uv(0, 0.6)); continue; }
                K.pen(tint(c, 0.94), KIND.PAVING, 1); face(0, 0.055, -0.09, -0.02, [-o[0] * 0.7, 0.7, -o[1] * 0.7], uv(0, 0.12)); K.pen(tint(c, 0.72), KIND.PAVING, 1); face(-0.09, -0.02, -0.09, -0.62, [-o[0], 0, -o[1]], uv(0, 0.6)); K.pen(tint(c, 0.86), KIND.PAVING, 1); face(1.02, 0.055, 1.06, -0.3, [o[0], 0.2, o[1]], uv(0, 0.35));
            } else {      // pebbles that run into the water
                const w = j => 0.2 * (dice(j % n, 5) - 0.5); K.pen(hex(0xa89a80), KIND.ROCK, 2, 0, 230); const P = (j, d, y) => at(j, d + w(j), y), q = (d1, y1, d2, y2, nn) => K.face(P(i, d1, y1), P(i + 1, d1, y1), P(i + 1, d2, y2), P(i, d2, y2), nn); q(1.35, -0.01, 0.75, 0.05, [o[0] * 0.2, 1, o[1] * 0.2]); q(0.75, 0.05, 0.13, 0.035, [0, 1, 0]); q(0.13, 0.035, 0.0, -0.17, [-o[0] * 0.4, 1, -o[1] * 0.4]); K.face(P(i, 0, -0.17), P(i + 1, 0, -0.17), at(i + 1, -0.25, -0.6), at(i, -0.25, -0.6), [-o[0] * 0.6, 0.7, -o[1] * 0.6]);
            }
        }
    }
    if (s.bank) return; const a0 = k / m * TAU, a1 = (k + 1) / m * TAU; for (const [x, y, z, size, turn, seed] of stones(s)) { const t = (Math.atan2((z - s.e.z) / s.e.rz, (x - s.e.x) / s.e.rx) + TAU) % TAU, a = (Math.atan2(z - s.e.z, x - s.e.x) + TAU) % TAU; void t; if (a < a0 || a >= a1 || lod === 2 && size < 0.6) continue; boulder(K, { x, y, z, s: size, a: turn, seed, c: hex(0x9b9080), w: 0.85, t: 0.75 }, lod); }
    // Reeds in clumps: blades that lean apart, some with a brown head.
    if (lod === 2) return; for (let i = 0; i < 46; i++) { const a = (Math.floor(i / 4) + 0.5 + 0.13 * (i % 4)) / 11.5 * TAU % TAU; if (a < a0 || a >= a1) continue; const p = onRim(s.e, a, mix(-0.9, 0.25, dice(i, 21))); if (openAt(p[0], p[1], 2.2)) continue; const q = lod ? 5 : 11; for (let b = 0; b < q; b++) { const g = dice(i * 17 + b, 22) * TAU, r = 0.32 * dice(i * 13 + b, 23), h = 0.8 + 1.0 * dice(i * 11 + b, 24), lean = 0.16 * h, x = p[0] + Math.cos(g) * r, z = p[1] + Math.sin(g) * r, tip = [x + Math.cos(g) * lean, Y - 0.4 + h, z + Math.sin(g) * lean], u = [-Math.sin(g) * 0.035, Math.cos(g) * 0.035]; K.pen(tint(hex(0x6f8f3a), 0.75 + 0.5 * dice(b, i)), KIND.CLOTH, 0); const A = [x - u[0], Y - 0.7, z - u[1]], B = [x + u[0], Y - 0.7, z + u[1]]; K.three(A, B, tip, [Math.cos(g), 0.5, Math.sin(g)]); K.three(B, A, tip, [-Math.cos(g), 0.5, -Math.sin(g)]); if (!lod && b % 5 === 0) { K.pen(hex(0x5a3a20), KIND.WOOD, 0); K.pole(tip[0], tip[1] - 0.05, tip[1] + 0.22, tip[2], 0.03, 5, 0.025, true); } } }
}

// ---- a fall: a sheet of water that leaves the rock level, bends over and ends in the pool. f: { x, z, a, y0, y1, w, out }, front to +z of its frame.
export function fall(K, { x, y0, y1, z, a = 0, w, out = 1.6, layers = 3 }, lod) {
    const m = lod === 2 ? 4 : lod ? 7 : 12, H = y0 - y1; K.push(x, y1, z, a); for (let q = 0; q < (lod === 2 ? 1 : layers); q++) { const W = w * (1 - 0.18 * q), g = 0.22 * q; let was = null; K.pen(hex(0x8fd3e2), KIND.WATER, 5, clamp(W * 10, 0, 255), q); for (let i = 0; i <= m; i++) { const t = i / m, d = t < 0.12 ? mix(-0.9, 0, t / 0.12) : out * Math.sqrt((t - 0.12) / 0.88), h = t < 0.12 ? H + 0.1 : H * (1 - ((t - 0.12) / 0.88) ** 1.25) - 0.05, n = [0, t < 0.12 ? 1 : 0.35, 1], s = H * t + q * 3.7, row = [[-W / 2, 0], [0, 0.14 * W], [W / 2, 0]].map(([u, bulge], j) => K.v([u, h, d + g + bulge], n, j * W / 2, s)); if (was) for (let j = 0; j < 2; j++) { K.tri(was[j], row[j], row[j + 1]); K.tri(was[j], row[j + 1], was[j + 1]); } was = row; } } K.pop();
}
void FALLS; void off; void lineOf;
