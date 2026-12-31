// T-060 A2: rock as shapes: masses with ledges, pillars and clefts, and boulders. Layers follow the height, so that a ledge runs round a mass and
// from one to the next; colour, grain and relief come from the shader (material.js, ROCK: aMat = (kind, style, moss or sand, light in the clefts)).
// Styles: 0 grey stone of the castle, 1 red and cream beds of the frontier, 2 warm stone of the lagoon.
import { TAU, clamp, mix, ss } from './plan.js';
import { KIND, unit, cross, sub } from './kit.js';
const { floor, max, min, abs } = Math, hyp = Math.hypot;
const dice = (i, j, k) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Smooth noise in space, 0 to 1.
export function cloud(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), u = ss(x - i), v = ss(y - j), w = ss(z - k), at = (a, b, c) => dice(i + a, j + b, (k + c) * 57 + 13), e = c => mix(mix(at(0, 0, c), at(1, 0, c), u), mix(at(0, 1, c), at(1, 1, c), u), v); return mix(e(0), e(1), w); }
// The radius of a mass m = { x, z, y (foot), r, rz, h, seed, top (share of r at the head), lean, soft } at the angle a and the height e over its foot; `light`: how much of the sky gets there.
let light = 1;
export function radius(m, a, e) {
    const c = Math.cos(a), s = Math.sin(a), t = clamp(e / m.h, 0, 1), r2 = m.rz || m.r, flat = 1 / hyp(c / m.r, s / r2), q = m.seed * 3.7, k = m.k ?? clamp(min(m.r, r2) / 13, 0.12, 1), big = m.lump ?? 1, Y = m.y + e, foot = 1.10 - 0.16 * ss(t / 0.22), body = foot * mix(1, m.top ?? 0.42, t ** (m.soft ?? 0.85));
    const lump = big * 0.30 * (cloud(c * 1.5 + q, Y / 26, s * 1.5 + q) - 0.5) + big * 0.20 * (cloud(c * 3.6 + q, Y / 17, s * 3.6 - q) - 0.5);
    // Ledges: storeys of three metres and a bit; each piece of each storey is set back by a step of its own.
    const n = max(5, Math.round(TAU * min(m.r, r2) / 6)), sway = 0.9 * cloud(c * 2 + 9, q, s * 2), w = Y / 3.3 + sway, i = floor(w), f = w - i, p = (a / TAU + 1 + 0.03 * cloud(c * 5, Y / 4, s * 5)) % 1 * n, set = b => 0.55 * dice(b, 7, 1) + 0.45 * mix(dice(b, floor(p) % n, m.seed + 3), dice(b, (floor(p) + 1) % n, m.seed + 3), ss((p % 1 - 0.8) / 0.2)), d = mix(set(i), set(i + 1), ss((f - 0.80) / 0.20));
    const cleft = max(0, 1 - abs(cloud(c * 6.5 + q, Y / 14, s * 6.5 + q) - 0.5) * 13) ** 1.5, grit = cloud(c * flat / 1.3, Y / 1.1, s * flat / 1.3) - 0.5, under = ss((f - 0.62) / 0.2) * (f > 0.98 ? 0 : 1) * max(0, set(i) - set(i + 1) + 0.25);
    light = clamp(1.05 - 0.60 * cleft - 0.55 * under - 0.30 * d, 0.3, 1); return max(0.25, flat * body * (1 + lump) - k * (2.6 * d + 1.5 * cleft + 0.9 * grit - 1.0) * (0.35 + 0.65 * ss(e / 3)));
}
export const inMass = (m, x, y, z, room = 0) => { const e = y - m.y; if (e > m.h - 0.4) return false; const u = x - m.x, v = z - m.z; return hyp(u, v) < radius(m, Math.atan2(v, u), max(0, e)) - room; };
const NET = [1.15, 2.5, 5.6];
export function mass(K, m, lod) {
    const size = m.rz ? (m.r + m.rz) / 2 : m.r, step = NET[lod] * (m.fine ?? 1), ni = clamp(Math.round(TAU * size / step), lod === 2 ? 7 : 10, 200), nr = max(lod === 2 ? 3 : 5, Math.round(m.h / step)), caps = lod === 2 ? [0.55, 0.02] : [0.88, 0.6, 0.3, 0.02], nj = nr + caps.length, W = ni + 1, P = [], A = [];
    for (let j = -1; j <= nj; j++) for (let i = 0; i <= ni; i++) { const a = (i % ni) / ni * TAU, t = clamp(j, 0, nr) / nr, e = t * m.h; let r = radius(m, a, e), l = light * (0.66 + 0.34 * ss(e / 5)), y = m.y + e; if (j < 0) y = m.y - 4; if (j > nr) { const f = caps[j - nr - 1]; r *= f; y += (1 - f) * min(1.8, size * 0.22) * (0.5 + cloud(Math.cos(a) * f * 3 + m.seed, 3, Math.sin(a) * f * 3)); l = 1; } const lean = (m.lean || 0) * t; P.push([m.x + Math.cos(a) * r + lean, y, m.z + Math.sin(a) * r]); A.push(l); }
    const at = (i, j) => P[(clamp(j, -1, nj) + 1) * W + (i + ni) % ni], c = m.c, id = new Int32Array(P.length), skip = m.skip;
    for (let j = -1; j <= nj; j++) for (let i = 0; i <= ni; i++) { const k = (j + 1) * W + i, n = j === nj ? [0, 1, 0] : unit(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))); K.pen(c, KIND.ROCK, m.style, m.moss ?? 0, A[k] * 255); id[k] = K.v(P[k], n, 0, 0); }
    for (let j = 0; j <= nj; j++) for (let i = 0; i < ni; i++) { const a = id[j * W + i], b = id[j * W + i + 1], d = id[(j + 1) * W + i], e = id[(j + 1) * W + i + 1]; if (skip && skip(P[j * W + i], P[(j + 1) * W + i + 1])) continue; K.tri(a, d, e); K.tri(a, e, b); }
}
// ---- boulders
const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], finer = ({ V, F }) => { const W = V.slice(), M = new Map(), mid = (a, b) => { const k = min(a, b) * 4096 + max(a, b); if (!M.has(k)) M.set(k, W.push(unit([0, 1, 2].map(e => W[a][e] + W[b][e]))) - 1); return M.get(k); }, G = []; for (const [a, b, c] of F) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); G.push([a, p, r], [b, q, p], [c, r, q], [p, q, r]); } return { V: W, F: G }; }, L0 = { V, F }, L1 = finer(L0); return [finer(L1), L1, L0]; })();
// b: { x, y, z, s (size), a (turn), seed, c, w, t: pressed in width and height, style, moss }
export function boulder(K, b, lod) {
    const M = ICO[b.s > 0.7 ? lod : min(2, lod + 1)], c = Math.cos(b.a), s = Math.sin(b.a), P = M.V.map(([x, y, z]) => { const k = 0.72 + 0.60 * cloud(x * 1.3 + b.seed * 1.7, y * 1.3 + 5, z * 1.3 + b.seed) + 0.16 * (cloud(x * 4 + b.seed, y * 4, z * 4) - 0.5), f = min(1, 0.86 / max(abs(x), abs(y), abs(z))) * k * b.s, u = x * f, v = z * f * (b.w ?? 0.85); return [b.x + u * c - v * s, b.y + y * f * (b.t ?? 0.75), b.z + u * s + v * c]; }), N = P.map(() => [0, 0, 0]);
    for (const [i, j, k] of M.F) { const n = cross(sub(P[j], P[i]), sub(P[k], P[i])); for (const v of [i, j, k]) for (let e = 0; e < 3; e++) N[v][e] += n[e]; }
    const id = P.map((p, i) => { K.pen(b.c, KIND.ROCK, b.style ?? 2, b.moss ?? 0, 255 * (0.55 + 0.45 * ss(((p[1] - b.y) / b.s + 0.4) / 0.7))); return K.v(p, N[i], 0, 0); }); for (const [i, j, k] of M.F) K.tri(id[i], id[j], id[k]);
}
