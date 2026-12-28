// T-052: the heavy work of the coast as jobs with plain arrays as results: the net of the sand and the sheet of water on it, the
// light things, and the pictures (slopes of sand, ripples, footprints, water, the lace of foam), all made by rule: no files.
import { beach, layout, SEA } from './golden.js';
import { COLS, WATER, A, noise } from './shore.js';
import { softs, shade } from './things.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- meshes
export const RUN = 8;      // columns of the sand's net inland of the waterline that the water can reach
function sand(low) {
    const S = beach(), { R, X, Y, W, zs } = S, n = R * COLS, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), at = new Float32Array(n * 2);
    for (let j = 0; j < R; j++) for (let i = 0; i < COLS; i++) {
        const k = j * COLS + i, a = j * COLS + Math.max(0, i - 1), b = j * COLS + Math.min(COLS - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(R - 1, j + 1), z = zs[j], x = X[k]; pos[k * 3] = x; pos[k * 3 + 1] = Y[k]; pos[k * 3 + 2] = z;
        const dx = (Y[b] - Y[a]) / (X[b] - X[a]), u = Y[c * COLS + i] - dx * (X[c * COLS + i] - x), v = Y[d * COLS + i] - dx * (X[d * COLS + i] - x), dz = (v - u) / (zs[d] - zs[c]), l = Math.hypot(dx, 1, dz); nor[k * 4] = -dx / l * 127; nor[k * 4 + 1] = 127 / l; nor[k * 4 + 2] = -dz / l * 127; at[k * 2] = x - W[j]; at[k * 2 + 1] = x - X[j * COLS];
    }
    return { pos, nor, at, ...weave(R, COLS, low ? 2 : 1, 1, [4, 3]) };
}
// Two sets of triangles over a net, fine and coarse (from afar), one after the other. Cut from (row, column) to (next row, next column).
export function weave(R, C, r, c, far) {
    const list = (dr, dc) => { const I = [], step = (n, d) => { const a = []; for (let i = 0; i < n - 1; i += d) a.push(i); a.push(n - 1); return a; }, J = step(R, dr), K = step(C, dc); for (let j = 1; j < J.length; j++) for (let i = 1; i < K.length; i++) { const a = J[j - 1] * C + K[i - 1], b = J[j - 1] * C + K[i], d = J[j] * C + K[i - 1], e = J[j] * C + K[i]; I.push(a, d, e, a, e, b); } return I; }, near = list(r, c), wide = list(...far), index = new Uint32Array(near.length + wide.length); index.set(near); index.set(wide, near.length); return { index, near: near.length, far: wide.length, rows: R, step: [r, far[0]] };
}
// The water: the columns of the sand from where the waves run up, then on over the deep to a straight line where the old sheet takes over.
function water(low) {
    const S = beach(), { R, X, Y, W, zs } = S, from = WATER - RUN, own = COLS - from, out = low ? 8 : 13, C = own + out, pos = new Float32Array(R * C * 3), at = new Float32Array(R * C * 2);
    for (let j = 0; j < R; j++) { const last = X[j * COLS + COLS - 1], yl = Y[j * COLS + COLS - 1]; for (let i = 0; i < C; i++) { const k = (j * C + i), u = (i - own + 1) / out, x = i < own ? X[j * COLS + from + i] : last + (SEA.x1 - last) * (0.24 * u + 0.76 * u * u * u); pos[k * 3] = x; pos[k * 3 + 1] = i < own ? Y[j * COLS + from + i] : Math.max(-7, yl - 0.11 * (x - last)); pos[k * 3 + 2] = zs[j]; at[k * 2] = x - W[j]; at[k * 2 + 1] = i < own ? 1 : 0; } }
    return { pos, at, ...weave(R, C, low ? 2 : 1, 1, [7, 3]) };
}

// ---- pictures: rgba, red and green the slope along u and v, blue and alpha as said
function picture(n, height, scale, blue, alpha) {
    const H = new Float32Array(n * n), out = new Uint8Array(n * n * 4); height(H, n); const b8 = v => clamp(Math.round(v * 255), 0, 255);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, u = H[j * n + (i + 1) % n] - H[j * n + (i + n - 1) % n], v = H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]; out[k * 4] = b8(0.5 + u * scale); out[k * 4 + 1] = b8(0.5 + v * scale); out[k * 4 + 2] = b8(blue(i / n, j / n, H[k])); out[k * 4 + 3] = b8(alpha(i / n, j / n, H[k])); }
    return out;
}
// Noise that repeats: n cells a side.
const tiled = (u, v, n, seed) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = ss(x - i), b = ss(y - j), g = (p, q) => noise(((p % n) + n) % n, ((q % n) + n) % n, seed); const l = g(i, j) * (1 - a) + g(i + 1, j) * a, m = g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a; return l * (1 - b) + m * b; };
// Distance to the borders of cells round scattered points: the lace that foam makes.
function lace(n, seed) { const R = random(seed), P = Array.from({ length: n * n }, () => [R(), R()]); return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = P[((j + q + n) % n) * n + (i + p + n) % n], d = Math.hypot(i + p + o[0] - x, j + q + o[1] - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }; }
export const JOBS = {
    *coast({ low = false }) { const s = sand(low); yield; const w = water(low); yield; const { light, groups } = layout(), value = { sand: s, water: w, soft: softs(), shade: shade(), light: light.map(({ k, x, y, z, ry, hue }) => ({ k, x, y, z, ry, hue })), camps: groups.length }; return { value, transfer: [s.pos.buffer, s.nor.buffer, s.at.buffer, s.index.buffer, w.pos.buffer, w.at.buffer, w.index.buffer] }; },
    // 'grain' 1.1 m wide: grains; 'ripple' 5 m: what the wind makes, blue = tone; 'print' 7 m: feet, blue = depth; 'sea' waves, blue = lace, alpha = height.
    *pictures({ size = 512 }) {
        const n = size, R = random(5), k = n / 512;
        const grain = picture(n / 2, (H, m) => { for (let i = 0; i < H.length; i++) H[i] = R(); const G = H.slice(); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = (i + 1) % m, b = (j + 1) % m; H[j * m + i] = (G[j * m + i] * 2 + G[j * m + a] + G[b * m + i] + G[b * m + a]) / 5; } for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) H[j * m + i] += 0.8 * tiled(i / m, j / m, 24, 3) + 0.9 * tiled(i / m, j / m, 9, 4); }, 0.55, (u, v, h) => 0.5 + (h - 1.4) * 0.35, () => R()); yield;
        const ripple = picture(n, (H, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const u = i / m, v = j / m, w = 1.5 * tiled(u, v, 5, 7) + 0.55 * tiled(u, v, 13, 8), p = (u * 34 + v * 6 + w * 3.1) % 1, q = p < 0.68 ? p / 0.68 : (1 - p) / 0.32; H[j * m + i] = q * q * (3 - 2 * q) * (0.35 + 0.65 * ss((tiled(u, v, 4, 9) - 0.25) / 0.4)) + 0.25 * tiled(u, v, 30, 10); } }, 2.2 * k, (u, v) => 0.6 * tiled(u, v, 6, 11) + 0.4 * tiled(u, v, 23, 12), (u, v, h) => h); yield;
        const print = picture(n, (H, m) => {
            const s = m / 7, press = (x, z, a, side) => { const c = Math.cos(a), q = Math.sin(a), r = Math.ceil(0.2 * s); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const u0 = i / s, v0 = j / s, u = (u0 * c - v0 * q) * side, v = u0 * q + v0 * c; let d = Math.min(Math.hypot(u / 0.034, (v + 0.085) / 0.042), Math.hypot((u + 0.004) / 0.028, v / 0.075) + 0.12, Math.hypot((u - 0.004) / 0.047, (v - 0.055) / 0.045)); for (let t = 0; t < 5; t++) d = Math.min(d, Math.hypot(u - 0.034 + t * 0.018, v - 0.125 + t * 0.008 * (t > 1 ? 1.5 : 0.6)) / (t ? 0.0105 : 0.015)); const h = d < 1 ? -1 + 0.25 * d * d : 0.38 * Math.exp(-(((d - 1.25) / 0.28) ** 2)), X = ((Math.round(x * s) + i) % m + m) % m, Z = ((Math.round(z * s) + j) % m + m) % m, o = Z * m + X; H[o] = h < 0 ? Math.min(H[o], h) : H[o] < 0 ? H[o] : Math.max(H[o], h); } };
            for (const [x0, z0, a0, bend] of [[0.8, 0, 0, 0.05], [2.3, 0, 0.25, -0.05], [3.6, 7, 3.0, 0.04], [5.1, 0, -0.12, 0.09], [6.2, 7, 3.3, -0.06], [0, 2.1, 1.5, 0.06], [0, 5.0, 1.75, -0.07]]) { let x = x0, z = z0, a = a0; for (let i = 0; i < 10; i++) { const side = i & 1 ? 1 : -1; press(x + Math.cos(a) * 0.085 * side, z - Math.sin(a) * 0.085 * side, a + side * 0.09, side); a += bend * Math.sin(i * 0.9); x += Math.sin(a) * 0.7; z += Math.cos(a) * 0.7; } }
            for (let i = 0; i < 46; i++) press(R() * 7, R() * 7, R() * TAU, R() < 0.5 ? 1 : -1);
        }, 0.36, (u, v, h) => 0.5 - h * 0.45, () => 1); yield;
        const L1 = lace(11, 21), L2 = lace(25, 22), waves = Array.from({ length: 46 }, () => { const a = R() * TAU, f = 1.5 + 15 * R() ** 1.6, x = Math.round(Math.cos(a) * f), y = Math.round(Math.sin(a) * f); return [x || 1, y, 1 / Math.hypot(x || 1, y) ** 1.15, R() * TAU]; });
        const sea = picture(n / 2, (H, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let h = 0; for (const [x, y, a, p] of waves) h += a * Math.sin(TAU * (x * i + y * j) / m + p); H[j * m + i] = h * 0.42; } }, 1.5 * k, (u, v) => { const w = 0.03 * Math.sin(TAU * (v * 3 + u)), a = 1 - ss(L1(((u + w) % 1 + 1) % 1, v) / 0.24), b = 1 - ss(L2(u, ((v + w) % 1 + 1) % 1) / 0.3); return clamp(0.68 * a + 0.5 * b, 0, 1); }, (u, v, h) => 0.5 + h * 0.3);
        const value = { grain, ripple, print, sea }; return { value, transfer: Object.values(value).map(a => a.buffer) };
    }
};
void A;
