// T-059: what grows and lies in the desert, by squares of 64 m, the same every time: boulders and fallen rock, cactus, sage, dry grass,
// bare trees; green grass and palms only where the old land begins (south). Shapes are a few dozen faces each, without pictures.
import { ROAD, near, halfAt, dry, saltAt, footAt, rimAt, CAP, BUTTES, rockGap, WIND, noise, mulberry, MORE } from './plan.js';
import { along, ss, mix } from './line.js';
import { groundAt, maskAt, oldAt, wallAt } from './land.js';
import { CELLS, boxOfCell, cellAt } from './ground.js';
import { boulder } from './rock.js';

const TAU = 2 * Math.PI, C = ROAD.canyon, hyp = Math.hypot;
let cells = null, solid = null; export const forgetPlants = () => { cells = solid = null; };
// Kinds: 0 boulder, 1 saguaro, 2 sage, 3 tuft, 4 prickly pear, 5 barrel cactus, 6 bare tree, 7 palm.
function* plan() {
    if (cells) return cells; const all = Array.from({ length: CELLS }, () => []), R = mulberry(9059), put = p => { all[cellAt(p.x, p.z)].push(p); };
    const gapOf = L => { let g = 1e9; for (const h of L) if (h.d < 1e8) g = Math.min(g, h.d - halfAt(h.r, h.q)); return g; };
    // Where nothing may stand: on roads, in rock, on the rim's rock, on older paving, on the salt.
    const free = (x, z, m) => { if (maskAt(x, z) < 5 || oldAt(x, z) < 4 + m) return -1; const L = near(x, z), g = gapOf(L); if (g < 3.4 + m || rockGap(x, z) < m || MORE.gap && MORE.gap(x, z) < 1 + m) return -1; const c = L[C.i]; if (c.d < 46) { const s = c.o < 0 ? -1 : 1; if (c.d > footAt(c.q, s) - m - 1.2 && c.d < rimAt(c.q, s) + CAP + 2 && wallAt(c.q, s) > 0) return -1; } return g; };
    const stone = (x, z, s, sink = 0.25) => { put({ k: 0, x, z, y: groundAt(x, z) + s * (0.32 - sink), s, a: R() * TAU, w: 0.6 + 0.4 * R(), t: 0.5 + 0.35 * R(), seed: R() * 90 }); };
    for (let id = 0; id < CELLS; id++) {
        const [x0, z0] = boxOfCell(id); if (id % 24 === 23) yield; if (maskAt(x0 + 32, z0 + 32) < -46) continue;
        for (let k = 0; k < 46; k++) {
            const x = x0 + R() * 64, z = z0 + R() * 64, t = R(), a = R() * TAU, q = R(); if (free(x, z, 0.8) < 0) continue; const y = groundAt(x, z); if (y < 1.6) continue; const steep = hyp(groundAt(x + 2, z) - groundAt(x - 2, z), groundAt(x, z + 2) - groundAt(x, z - 2)) / 4, d = dry(x, z), salt = saltAt(x, z), group = noise(x / 47, z / 47, 63); if (salt > 0.35 && t > 0.06) continue;
            if (d < 0.34 + 0.2 * (q - 0.5)) { if (z > -990 && t < 0.10 && steep < 0.2) put({ k: 7, x, z, y, s: 0.85 + 0.4 * q, a }); else if (t < 0.85) put({ k: 3, x, z, y, s: 0.8 + 0.7 * q, a, green: 1 - d * 1.8 }); continue; }
            if (t < 0.13) { const s = q < 0.05 ? 2.2 + 2.4 * R() : 0.4 + 1.3 * q * q; if (free(x, z, s * 1.2) >= 0) stone(x, z, s); }
            else if (steep > 0.5) { if (t < 0.4) stone(x, z, 0.5 + 1.2 * q); }
            else if (t < 0.17 + 0.09 * group) { if (free(x, z, 1.6) >= 0) put({ k: 1, x, z, y, s: 0.65 + 0.6 * q, a, arms: Math.floor(R() * 4), seed: R() * 90 }); }
            else if (t < 0.30) put({ k: 4, x, z, y, s: 0.7 + 0.5 * q, a, seed: R() * 90 }); else if (t < 0.34) put({ k: 5, x, z, y, s: 0.7 + 0.6 * q, a }); else if (t < 0.352) put({ k: 6, x, z, y, s: 0.8 + 0.5 * q, a, seed: R() * 90 });
            else if (t < 0.34 + 0.42 * ss((group - 0.25) / 0.5)) put({ k: 2, x, z, y, s: 0.6 + 0.7 * q, a, green: 0.35 + 0.4 * R() }); else if (t < 0.97) put({ k: 3, x, z, y, s: 0.7 + 0.6 * q, a, green: 0 });
        }
    }
    yield;
    // Fallen rock at the foot of the walls and round the buttes.
    for (const s of [-1, 1]) for (let q = 30; q < C.len - 20; q += 2.2 + 7 * R()) { if (wallAt(q, s) < 0.7) continue; const p = along(C, q), F = footAt(q, s), z = 0.35 + 1.5 * R() ** 2.4, o = Math.max(13.2 + z, F - 0.6 - z * 0.5 - 4.6 * R() * R()); if (o > F + 0.6) continue; stone(p.x + p.nx * s * o, p.z + p.nz * s * o, z, 0.2); }
    for (const b of BUTTES) { const n = b.kind === 1 ? 4 : 16; for (let k = 0; k < n; k++) { const a = R() * TAU, s = (0.35 + 1.4 * R() * R()) * (b.kind === 1 ? 0.6 : 1.15), d = b.r * (1.2 + 0.5 * R()) + s, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d; const g = gapOf(near(x, z)); if (g > 3.5 + s && maskAt(x, z) > 5 && !(MORE.gap && MORE.gap(x, z) < 1 + s)) stone(x, z, s); } }
    cells = all; return all;
}
export { plan as planPlants };

// ---- shapes
const M = through => [6, through], G = v => v * v;
const mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), GREEN = [G(0.37), G(0.45), G(0.29)], SAGE = [G(0.55), G(0.57), G(0.42)], STRAW = [G(0.80), G(0.66), G(0.36)], LAWN = [G(0.38), G(0.55), G(0.22)], BARK = [G(0.52), G(0.43), G(0.36)];
function saguaro(K, p, lod) {
    const h = 5.4 * p.s, r = 0.27 * p.s, n = lod ? 5 : 12, col = GREEN, o = { ribs: lod ? 0 : 0.26, dark: 0.62 }; const y = p.y - 0.3;
    K.tube(lod ? [[p.x, y, p.z, r * 0.9], [p.x, y + h, p.z, r * 0.8]] : [[p.x, y, p.z, r * 0.8], [p.x, y + h * 0.35, p.z, r], [p.x, y + h * 0.8, p.z, r * 0.95], [p.x, y + h * 0.97, p.z, r * 0.62]], n, col, M(20), o);
    for (let k = 0; k < p.arms; k++) { const a = p.a + k * 2.3 + noise(p.seed, k, 64), c = Math.cos(a), s = Math.sin(a), y0 = y + h * (0.34 + 0.20 * noise(p.seed, k * 3, 65)), w = r * 3.1, up = h * (0.24 + 0.24 * noise(p.seed, k * 5, 66)), e = r * 0.68, at = (d, v, q) => [p.x + c * d, y0 + v, p.z + s * d, q]; K.tube(lod ? [at(r * 0.5, 0, e), at(w, e, e), at(w, up, e * 0.8)] : [at(r * 0.4, 0, e * 0.8), at(w * 0.7, 0.04, e), at(w, e * 1.6, e), at(w, up * 0.8, e), at(w, up, e * 0.6)], lod ? 4 : 9, col, M(20), o); }
}
// A blade: a thin leaf from a to b that bends down, seen from both sides.
function blade(K, x, y, z, a, long, high, wide, col, tip, lod) { const c = Math.cos(a), s = Math.sin(a), u = -s * wide, v = c * wide, n = [c * 0.35, 0.94, s * 0.35], A = K.v([x - u, y, z - v], n, 0, 0, col, M(90)), B = K.v([x + u, y, z + v], n, 1, 0, col, M(90)); if (lod) { const T = K.v([x + c * long, y + high, z + s * long], n, 0, 1, tip, M(90)); K.tri(A, B, T); K.tri(B, A, T); return; } const m = [x + c * long * 0.55, y + high * 0.8, z + s * long * 0.55], D = K.v([m[0] - u * 0.8, m[1], m[2] - v * 0.8], n, 0, 0.5, mixed(col, tip, 0.5), M(90)), E = K.v([m[0] + u * 0.8, m[1], m[2] + v * 0.8], n, 1, 0.5, mixed(col, tip, 0.5), M(90)), T = K.v([x + c * long, y + high, z + s * long], n, 0, 1, tip, M(90)); for (const [p, q, r] of [[A, B, E], [A, E, D], [D, E, T]]) { K.tri(p, q, r); K.tri(q, p, r); } }
function tuft(K, p, lod) { const n = lod ? 5 : 11, c = mixed(STRAW.map(v => v * 0.72), LAWN, p.green), t = mixed(STRAW, LAWN.map(v => v * 1.35), p.green); for (let k = 0; k < n; k++) { const a = p.a + k * 2.4, f = 0.6 + 0.4 * ((k * 0.618) % 1); blade(K, p.x + Math.cos(a) * 0.06, p.y - 0.04, p.z + Math.sin(a) * 0.06, a, 0.34 * p.s * f + 0.10 * WIND[0], 0.62 * p.s * f, 0.022 * p.s * (lod ? 2 : 1), c, t, 1); } }
function sage(K, p, lod) { const n = lod ? 8 : 22, c = mixed(STRAW.map(v => v * 0.5), SAGE, p.green + 0.25), d = c.map(v => v * 0.42); for (let k = 0; k < n; k++) { const a = p.a + k * 2.4, f = (k * 0.618) % 1, tilt = 0.25 + 0.75 * f; blade(K, p.x + Math.cos(a) * 0.12 * f, p.y - 0.05, p.z + Math.sin(a) * 0.12 * f, a, 0.72 * p.s * tilt, 0.80 * p.s * (1.05 - 0.62 * tilt) + 0.1, 0.085 * p.s * (lod ? 1.7 : 1), d, c.map(v => v * (0.85 + 0.35 * f)), lod); } }
function pear(K, p, lod) { const n = lod ? 3 : 7; for (let k = 0; k < n; k++) { const a = p.a + k * 1.9, up = k < 3 ? 0 : 0.36, d = k < 3 ? 0.20 : 0.26, r = 0.24 * p.s, x = p.x + Math.cos(a) * d * p.s, z = p.z + Math.sin(a) * d * p.s, y = p.y + (up + 0.22) * p.s, u = -Math.sin(a), v = Math.cos(a), N = [Math.cos(a) * 0.9, 0.35, Math.sin(a) * 0.9], ring = [], back = []; const m = lod ? 5 : 8; for (let i = 0; i < m; i++) { const g = i / m * TAU, q = [x + u * Math.cos(g) * r * 0.8 + Math.cos(a) * Math.sin(g) * 0.08, y + Math.sin(g) * r, z + v * Math.cos(g) * r * 0.8 + Math.sin(a) * Math.sin(g) * 0.08], c = GREEN.map(w => w * (1 + 0.35 * Math.sin(g))); ring.push(K.v(q, N, 0, 0, c, M(40))); back.push(K.v(q, [-N[0], 0.35, -N[2]], 0, 0, c, M(40))); } for (let i = 2; i < m; i++) { K.tri(ring[0], ring[i], ring[i - 1]); K.tri(ring[0], ring[i - 1], ring[i]); void back; } } }
function barrel(K, p, lod) { const r = 0.30 * p.s, y = p.y - 0.1; K.tube([[p.x, y, p.z, r * 0.7], [p.x, y + r * 0.9, p.z, r], [p.x, y + r * 1.7, p.z, r * 0.85], [p.x, y + r * 2.1, p.z, r * 0.4]], lod ? 6 : 14, mixed(GREEN, STRAW, 0.25), M(10), { ribs: lod ? 0 : 0.2, dark: 0.6 }); }
function bare(K, p, lod) { const arm = (x, y, z, a, tilt, l, r, deep) => { const e = [x + Math.cos(a) * Math.sin(tilt) * l, y + Math.cos(tilt) * l, z + Math.sin(a) * Math.sin(tilt) * l]; K.tube([[x, y, z, r], [...e, r * 0.62]], lod ? 3 : 5, BARK, M(0), { cap: false }); if (deep > 0) for (let k = 0; k < (deep > 1 ? 3 : 2); k++) arm(...e, a + (k - 0.8) * 1.7 + noise(p.seed + k, deep, 67), Math.min(1.35, tilt + 0.25 + 0.4 * noise(p.seed, deep + k, 68)), l * 0.72, r * 0.6, deep - 1); }; arm(p.x, p.y - 0.2, p.z, p.a, 0.18, 1.7 * p.s, 0.13 * p.s, lod ? 1 : 2); }
function palm(K, p, lod) {
    const h = 8.2 * p.s, lean = 0.6 * p.s, c = Math.cos(p.a), s = Math.sin(p.a), at = t => [p.x + c * lean * t * t, p.y - 0.3 + h * t, p.z + s * lean * t * t]; K.tube((lod ? [0, 1] : [0, 0.12, 0.4, 0.7, 1]).map((t, i) => [...at(t), (i ? 0.17 : 0.27) * p.s]), lod ? 4 : 7, BARK.map(v => v * 1.15), M(0), { cap: false }); const T = at(1), n = lod ? 9 : 17, seg = lod ? 2 : 5;
    for (let k = 0; k < n; k++) { const a = p.a + k * 2.4, f = (k * 0.618) % 1, up = 1.05 - 1.35 * f, L = (2.6 + 0.8 * f) * p.s, X = Math.cos(a), Z = Math.sin(a), col = mixed(LAWN, STRAW, 0.15 + (f > 0.86 ? 0.6 : 0.1 * f)); let last = null; for (let i = 0; i <= seg; i++) { const t = i / seg, d = L * t * (1 - 0.18 * t * t), y = T[1] + up * L * t * 0.75 - 1.35 * L * 0.5 * t * t, w = 0.42 * p.s * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * t) ** 0.8) + 0.02, P = (o, dy) => [T[0] + X * d - Z * o, y + dy, T[2] + Z * d + X * o], q = [K.v(P(-w, -w * 0.55), [-Z * -0.4, 0.9, X * -0.4], 0, t, col, M(120)), K.v(P(0, 0), [0, 1, 0], 0.5, t, col.map(v => v * 0.8), M(120)), K.v(P(w, -w * 0.55), [-Z * 0.4, 0.9, X * 0.4], 1, t, col, M(120))]; if (last) for (const [A, B, D, E] of [[last[0], last[1], q[1], q[0]], [last[1], last[2], q[2], q[1]]]) { K.tri(A, B, D); K.tri(A, D, E); K.tri(B, A, D); K.tri(D, A, E); } last = q; } }
}
const SHAPE = [null, saguaro, sage, tuft, pear, barrel, bare, palm];
// Of one square: all of it near by, what is large farther off, great rocks to the horizon. thin: the share of small things kept.
export function plants(K, id, lod, thin = 1) { let n = 0; for (const p of cells[id]) { const small = p.k > 1 && p.k < 6; if (small && ((p.x * 7.31 + p.z * 3.17) % 1 + 1) % 1 > thin) continue; if (lod === 1 && (p.k === 3 || p.k === 4 || p.k === 5 || p.k === 0 && p.s < 0.7)) continue; if (lod === 2 && !(p.k === 0 && p.s > 1.9 || p.k === 1 && p.s > 0.9 || p.k === 7)) continue; if (p.k) SHAPE[p.k](K, p, lod); else boulder(K, p, lod); n++; } return n; }
// Boxes for physics [x, z, hx, hz, yaw, y0, y1]: rocks one would not step over, trunks.
export function plantSolids() { if (solid) return solid; solid = []; for (const L of cells) for (const p of L) { if (p.k === 0 && p.s >= 0.75) { const r = p.s * 0.72; solid.push([p.x, p.z, r, r * (0.5 + 0.5 * p.w), -p.a, p.y - p.s, p.y + p.s * p.t * 0.72]); } else if (p.k === 1) { const r = 0.24 * p.s; solid.push([p.x, p.z, r, r, 0, p.y - 1, p.y + 5 * p.s]); } else if (p.k === 7 || p.k === 6) { const r = 0.18 * p.s; solid.push([p.x, p.z, r, r, 0, p.y - 1, p.y + (p.k === 7 ? 8 : 1.8) * p.s]); } } return solid; }
