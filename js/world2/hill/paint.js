// T-057: the picture sheet of the mountain: that of the forest (needles, bark, grass, stones) with sprays of maple leaves in
// the place of its aspen, birch and pine. The leaves are painted almost white: the shader gives each tree its autumn colour.
import { paintSheet, levels, SHEET, F } from '../forest/paint.js';
import { mulberry } from '../forest/random.js';

export { SHEET };
export const LEAF = [[512, 0, 256, 256], [768, 0, 256, 256], F.aspen, F.birch], BARK = F.barkP, MASS = F.barkB;
const TAU = 2 * Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, toS = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

export function* paintHill() {
    const own = yield* paintSheet(); yield;
    const N = SHEET, B = own.levels[0], C = new Float32Array(N * N * 3), A = new Float32Array(N * N), r = mulberry(5701);
    for (let i = 0; i < N * N; i++) { A[i] = B[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) C[i * 3 + k] = B[i * 4 + k] / 255; } yield;
    const clear = ([X, Y, w, h]) => { for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) { const k = y * N + x; A[k] = 0; C[k * 3] = C[k * 3 + 1] = C[k * 3 + 2] = 0; } };
    const put = (k, c, a) => { if (a <= 0) return; const o = a + A[k] * (1 - a); for (let i = 0; i < 3; i++) C[k * 3 + i] = (c[i] * a + C[k * 3 + i] * A[k] * (1 - a)) / o; A[k] = o; };
    // A leaf of five pointed lobes on its stalk, ribs a little lighter, one half darker than the other.
    const leaf = ([X, Y, w, h], x, y, s, th, c) => {
        for (let j = Math.max(1, Math.floor(y - s)); j <= Math.min(h - 2, y + s); j++) for (let i = Math.max(1, Math.floor(x - s)); i <= Math.min(w - 2, x + s); i++) {
            const u = i + 0.5 - x, v = j + 0.5 - y, d = Math.hypot(u, v); let a = Math.atan2(v, u) - th; a -= TAU * Math.round(a / TAU); if (Math.abs(a) > 2.75 && d > s * 0.16) continue;
            const lobe = Math.abs(((a / 1.02 + 10.5) % 1) - 0.5) * 2, tip = 1 - 0.17 * Math.abs(a) , e = s * tip * (0.44 + 0.56 * Math.pow(1 - lobe, 1.25)), q = clamp(e - d + 0.5, 0, 1); if (q <= 0) continue;
            const rib = lobe < 0.10 && d > 1 ? 1.10 : 1, half = a > 0 ? 1.05 : 0.90, k = rib * half * (0.86 + 0.20 * d / s); put((Y + j) * N + X + i, [c[0] * k, c[1] * k, c[2] * k], q);
        }
    };
    const stroke = ([X, Y, w, h], x0, y0, x1, y1, t, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const p = Math.round(x) + a, q = Math.round(y) + b; if (p > 0 && q > 0 && p < w - 1 && q < h - 1) put((Y + q) * N + X + p, c, clamp(t - Math.hypot(a, b), 0, 1)); } } };
    for (let f = 0; f < LEAF.length; f++) {
        const R = LEAF[f]; clear(R); const twigs = [], [, , w, h] = R;
        for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36 + (r() - 0.5) * 0.3, l = 78 + r() * 44, x = w / 2 + Math.cos(a) * l * 1.02, y = h * 0.60 + Math.sin(a) * l * 0.98; twigs.push([w / 2, h * 0.92, x, y]); stroke(R, w / 2, h * 0.92, x, y, 1.6, [0.34, 0.26, 0.20]); }
        // The lower layers are darker: a spray has depth.
        for (const [layer, dark] of [[0, 0.44], [1, 0.72], [2, 1]]) for (let i = 0; i < 62; i++) {
            const t = twigs[Math.floor(r() * twigs.length)], q = 0.25 + 0.80 * Math.sqrt(r()), x = t[0] + (t[2] - t[0]) * q + (r() - 0.5) * 58, y = t[1] + (t[3] - t[1]) * q + (r() - 0.5) * 58, s = (10.5 + r() * 7) * (f % 2 ? 0.86 : 1); if (Math.hypot(x - w / 2, (y - h / 2) * 1.02) > 114 - s * 0.4) continue;
            const v = dark * (0.80 + 0.24 * r()), m = r(); leaf(R, x, y, s, r() * TAU, m < 0.62 ? [toS(v), toS(v * 0.96), toS(v * 0.92)] : m < 0.86 ? [toS(v), toS(v * 1.0), toS(v)] : [toS(v * 0.92), toS(v * 0.62), toS(v * 0.6)]);
        } yield;
    }
    // Bark in furrows, and leaves in the dark for the inside of a crown.
    { const [X, Y, w, h] = BARK; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = x / w * TAU, g = Math.sin(a * 7 + 1.6 * Math.sin(y * 0.049 * 1.0) + 0.7 * Math.sin(y * TAU / h * 5)) * 0.5 + 0.5, m = Math.sin(a * 17 + y * 0.35) * 0.5 + 0.5, v = 0.20 + 0.16 * g + 0.06 * m + 0.05 * r(), k = (Y + y) * N + X + x; A[k] = 1; C[k * 3] = v * 1.02; C[k * 3 + 1] = v * 0.90; C[k * 3 + 2] = v * 0.80; } }
    { const [X, Y, w, h] = MASS; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (Y + y) * N + X + x; A[k] = 1; C[k * 3] = 0.33; C[k * 3 + 1] = 0.30; C[k * 3 + 2] = 0.30; } const dim = [X, Y, w, h]; for (let i = 0; i < 260; i++) { const v = 0.12 + 0.20 * r(); leaf(dim, 4 + r() * (w - 8), 4 + r() * (h - 8), 9 + r() * 6, r() * TAU, [toS(v), toS(v * 0.95), toS(v * 0.9)]); } } yield;
    const fields = [...Object.entries(F).filter(([k]) => !['pine', 'aspen', 'birch'].includes(k)).map(e => e[1]), LEAF[0], LEAF[1], LEAF[2], LEAF[3]];
    return yield* levels(C, A, N, fields);
}
// A tile of 256 texels for the ground, the paving and the rock: [grain, clouds, cracks, fallen leaves], the same at its edges.
export function* paintNoise() {
    const N = 256, D = new Uint8Array(N * N * 4), r = mulberry(811), grid = n => { const g = Float32Array.from({ length: n * n }, () => r()), s = t => t * t * (3 - 2 * t); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = s(x - i), h = s(y - j), at = (a, b) => g[((b % n + n) % n) * n + (a % n + n) % n]; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h; }; };
    const a = grid(64), b = grid(32), c = grid(16), d = grid(8), e = grid(4), dots = Array.from({ length: 420 }, () => [r() * N, r() * N, 2.2 + r() * 3.6, r() * TAU, 0.4 + 0.6 * r()]), L = new Float32Array(N * N);
    for (const [x, y, s, t, v] of dots) for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const p = i * Math.cos(t) + j * Math.sin(t), q = -i * Math.sin(t) + j * Math.cos(t), m = Math.hypot(p, q * 1.7); if (m > s) continue; L[(Math.floor(y + j + N) % N) * N + Math.floor(x + i + N) % N] = v * (0.8 + 0.2 * p / s); } yield;
    const cells = Array.from({ length: 40 }, () => [r() * N, r() * N]);
    for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) {
        const k = (y * N + x) * 4, g = 0.5 * a(x / 4, y / 4) + 0.5 * r(), m = 0.40 * b(x / 8, y / 8) + 0.30 * c(x / 16, y / 16) + 0.20 * d(x / 32, y / 32) + 0.10 * e(x / 64, y / 64), wx = x + 14 * (c(x / 16 + 3, y / 16) - 0.5), wy = y + 14 * (c(x / 16, y / 16 + 5) - 0.5); let n1 = 1e9, n2 = 1e9;
        for (const [u, v] of cells) { let p = Math.abs(u - wx), q = Math.abs(v - wy); p = Math.min(p, Math.abs(N - p)); q = Math.min(q, Math.abs(N - q)); const s = p * p + q * q; if (s < n1) { n2 = n1; n1 = s; } else if (s < n2) n2 = s; }
        D[k] = 255 * g; D[k + 1] = 255 * clamp((m - 0.5) * 1.9 + 0.5, 0, 1); D[k + 2] = 255 * clamp((Math.sqrt(n2) - Math.sqrt(n1)) / 13, 0, 1); D[k + 3] = 255 * L[y * N + x];
    } if (y % 48 === 47) yield; }
    return D;
}
