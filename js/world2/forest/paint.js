// T-045: the pictures of the forest, painted here stroke by stroke: needles, leaves, bark, grass (one sheet with an alpha
// channel, its smaller levels keep the share of what is covered), and the trees seen from afar (rasterised from trees.js).
// Pure numbers: runs in the worker; without one, a step per frame.
import { mulberry } from './random.js';

const hyp = (a, b) => Math.sqrt(a * a + b * b), TAU = 2 * Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
export const SHEET = 1024;
// Fields of the sheet: x, y, width, height in texels.
export const F = {
    bough: [0, 0, 512, 256], pine: [512, 0, 512, 256], hang: [0, 256, 512, 256], bough2: [512, 256, 512, 256],
    aspen: [0, 512, 256, 256], birch: [256, 512, 256, 256], mass: [512, 512, 256, 256], bush: [768, 512, 256, 256],
    barkS: [0, 768, 128, 256], barkP: [128, 768, 128, 256], barkA: [256, 768, 128, 256], barkB: [384, 768, 128, 256],
    grass: [512, 768, 256, 128], fern: [512, 896, 256, 128], rock: [768, 768, 128, 128], dead: [896, 768, 128, 128], cut: [768, 896, 128, 128], sprig: [896, 896, 128, 128]
};
const hex = h => [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

class Canvas {
    constructor(size) { this.size = size; this.c = new Float32Array(size * size * 3); this.a = new Float32Array(size * size); this.clip = [0, 0, size, size]; }
    field(f) { this.clip = [f[0], f[1], f[0] + f[2], f[1] + f[3]]; return this; }
    fill(rgb, a = 1) { const [x0, y0, x1, y1] = this.clip; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.put(y * this.size + x, rgb, a); }
    put(k, rgb, a) { const A = this.a, C = this.c, o = a + A[k] * (1 - a); if (o <= 0) return; for (let i = 0; i < 3; i++) C[k * 3 + i] = (rgb[i] * a + C[k * 3 + i] * A[k] * (1 - a)) / o; A[k] = o; }
    // A stroke that gets thinner from w0 to w1; coordinates inside the field.
    line(x0, y0, x1, y1, w0, w1, rgb, a = 1) {
        const [cx0, cy0, cx1, cy1] = this.clip; x0 += cx0; x1 += cx0; y0 += cy0; y1 += cy0; const m = Math.max(w0, w1) / 2 + 1, u = x1 - x0, v = y1 - y0, l = u * u + v * v || 1e-6;
        const ax = Math.max(cx0, Math.floor(Math.min(x0, x1) - m)), bx = Math.min(cx1 - 1, Math.ceil(Math.max(x0, x1) + m)), ay = Math.max(cy0, Math.floor(Math.min(y0, y1) - m)), by = Math.min(cy1 - 1, Math.ceil(Math.max(y0, y1) + m));
        const A = this.a, D = this.c, S = this.size, R = rgb[0], G = rgb[1], B = rgb[2], il = 1 / l, dw = w1 - w0;
        for (let y = ay; y <= by; y++) { const q = y + 0.5 - y0; for (let x = ax; x <= bx; x++) {
            const p = x + 0.5 - x0; let t = (p * u + q * v) * il; t = t < 0 ? 0 : t > 1 ? 1 : t; const g = p - t * u, h = q - t * v, m = (w0 + dw * t) / 2 + 0.5, s = g * g + h * h; if (s >= m * m) continue;
            let e = m - Math.sqrt(s); e = (e > 1 ? 1 : e) * a; const k = y * S + x, b = A[k] * (1 - e), o = e + b, f = e / o, n = b / o; D[k * 3] = R * f + D[k * 3] * n; D[k * 3 + 1] = G * f + D[k * 3 + 1] * n; D[k * 3 + 2] = B * f + D[k * 3 + 2] * n; A[k] = o;
        } }
    }
    // An ellipse (leaf): half axes r and s, turned by th, darker towards one side, with a rib.
    leaf(x, y, r, s, th, rgb, rib = 0) {
        const [cx0, cy0, cx1, cy1] = this.clip, c = Math.cos(th), n = Math.sin(th), m = Math.max(r, s) + 1; x += cx0; y += cy0;
        for (let j = Math.max(cy0, Math.floor(y - m)); j <= Math.min(cy1 - 1, y + m); j++) for (let i = Math.max(cx0, Math.floor(x - m)); i <= Math.min(cx1 - 1, x + m); i++) {
            const p = i + 0.5 - x, q = j + 0.5 - y, u = (p * c + q * n) / r, v = (-p * n + q * c) / (s * (1 - 0.35 * u)), d = hyp(u, v), e = (1 - d) * Math.min(r, s) + 0.5; if (e <= 0) continue;
            const k = 1 + 0.10 * v - (rib && Math.abs(v) < 0.14 ? rib : 0); this.put(j * this.size + i, [rgb[0] * k, rgb[1] * k, rgb[2] * k], Math.min(1, e));
        }
    }
}
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k], blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// Needles on both sides of a twig, short at the tip.
function twig(C, r, x0, y0, x1, y1, len, step, tones, k, tip) {
    const a = Math.atan2(y1 - y0, x1 - x0), l = hyp(x1 - x0, y1 - y0), n = Math.max(3, Math.round(l / step));
    C.line(x0, y0, x1, y1, 1.9, 1, shade([0.25, 0.18, 0.11], k));
    for (let i = 0; i <= n; i++) {
        const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t), g = t > 0.72 ? (t - 0.72) / 0.28 : 0;
        for (const s of [-1, 1]) { const d = a + s * (0.95 - 0.55 * t + (r() - 0.5) * 0.4), m = len * (0.7 + r() * 0.5) * (1 - 0.35 * t), c = blend(tones[Math.floor(r() * tones.length)], tip, g * (0.4 + r() * 0.5)); C.line(x, y, x + Math.cos(d) * m, y + Math.sin(d) * m, 2.1, 0.9, shade(c, k * (0.86 + r() * 0.28))); }
    }
    C.line(x1, y1, x1 + Math.cos(a) * len * 0.8, y1 + Math.sin(a) * len * 0.8, 2.2, 0.8, shade(tip, k));
}
// A bough from above: the stem along x, side shoots that get shorter towards the tip, each with its own shoots; the lower
// layers are darker.
function bough(C, r, { w, h, tones, tip, len, n, wide, lean, gaps }) {
    const mid = h / 2, stem = x => mid + Math.sin(x / w * 3.1 + 0.4) * h * 0.025;
    for (const [layer, dark] of [[0, 0.42], [1, 0.70], [2, 1]]) {
        for (let i = 0; i < n; i++) {
            const t = (i + r() * 0.8) / n, x = 6 + (w - 46) * Math.pow(t, 0.92), reach = h * 0.5 * wide * Math.pow(1 - t, 0.62) * (0.42 + 0.58 * Math.min(1, t * 7 + 0.35)) * (0.50 + r() * 0.62) + h * 0.05; if (r() < gaps * (1 - layer * 0.3)) continue;
            for (const s of [-1, 1]) {
                const a = lean + (r() - 0.5) * 0.32, L = reach * (0.82 + r() * 0.3) / Math.sin(a), y0 = stem(x), x1 = Math.min(w - 9, x + Math.cos(a) * L), y1 = clamp(y0 + s * Math.sin(a) * L, 7, h - 7), q = dark * (0.88 + 0.2 * r());
                const m = Math.floor(L / 19); for (let j = 1; j <= m; j++) { const f = j / (m + 1), px = mix(x, x1, f), py = mix(y0, y1, f), S = L * 0.36 * (1 - f * 0.55) * (0.8 + 0.4 * r()); for (const e of [-1, 1]) { const b = Math.atan2(y1 - y0, x1 - x) + e * (0.62 + r() * 0.25); twig(C, r, px, py, clamp(px + Math.cos(b) * S, 5, w - 6), clamp(py + Math.sin(b) * S, 6, h - 6), len * 0.9, 3.1, tones, q * 0.93, tip); } }
                twig(C, r, x, y0, x1, y1, len, 2.7, tones, q, tip);
            }
        }
        twig(C, r, 0, stem(0), w - 14, stem(w), len * 1.05, 2.4, tones, dark, tip); C.line(0, stem(0), w * 0.55, stem(w * 0.55), 6 - layer, 2, shade([0.27, 0.20, 0.13], dark));
    }
}
// The same bough from the side: shoots hang from the stem at the upper edge.
function curtain(C, r, { w, h, tones, tip, len }) {
    for (const [dark, off] of [[0.40, 0], [0.66, 4], [0.98, 8]]) for (let i = 0; i < 58; i++) {
        const t = (i + r()) / 58, x = 4 + t * (w - 22), top = 44 + off * 0.5 + r() * 6, L = (h - 60) * (0.05 + 0.95 * Math.pow(Math.sin(Math.PI * clamp(Math.pow(t, 0.8) * 0.90 + 0.10, 0, 1)), 0.9)) * (0.38 + r() * 0.66), a = Math.PI / 2 - 0.30 + (r() - 0.5) * 0.45, x1 = clamp(x + Math.cos(a) * L, 5, w - 6), y1 = Math.min(h - 8, top + Math.sin(a) * L), m = Math.floor(L / 24);
        for (let j = 1; j <= m; j++) { const f = j / (m + 1), px = mix(x, x1, f), py = mix(top, y1, f), S = 20 * (1 - 0.4 * f) * (0.7 + 0.6 * r()); for (const e of [-1, 1]) { const b = a + e * 0.6; twig(C, r, px, py, clamp(px + Math.cos(b) * S, 5, w - 6), Math.min(h - 7, py + Math.sin(b) * S), len * 0.9, 3.2, tones, dark * (0.92 - 0.12 * f), tip); } }
        twig(C, r, x, top, x1, y1, len, 2.9, tones, dark * (1 - 0.1 * r()), tip);
    }
    for (let i = 0; i < 46; i++) { const t = (i + r()) / 46, x = 4 + t * (w - 40), b = -0.55 - r() * 0.8, S = (12 + 26 * r()) * (1 - 0.55 * t); twig(C, r, x, 46, x + Math.cos(b) * S, 46 + Math.sin(b) * S, len, 3, tones, 0.75 + 0.3 * r(), tip); }
    twig(C, r, 0, 46, w - 12, 48, len, 2.2, tones, 1, tip);
}
// Lodgepole: long needles in tufts at the ends of bare shoots.
function tufts(C, r, { w, h, tones, tip }) {
    for (const dark of [0.44, 0.72, 1]) for (let i = 0; i < 30; i++) {
        const t = 0.10 + 0.88 * (i + r()) / 30, s = i % 2 ? 1 : -1, x = 4 + (w - 60) * t * 0.92, a = 0.62 + (r() - 0.5) * 0.5, L = (h * 0.52) * Math.pow(1 - t, 0.5) * (0.45 + 0.65 * r()) + 6, x1 = Math.min(w - 34, x + Math.cos(a) * L), y1 = clamp(h / 2 + s * Math.sin(a) * L, 30, h - 30);
        C.line(x, h / 2, x1, y1, 3.4, 2, shade([0.33, 0.25, 0.17], dark));
        for (let c = 0; c < 3; c++) { const f = 0.42 + 0.29 * c, px = mix(x, x1, f), py = mix(h / 2, y1, f), n = 46; for (let k = 0; k < n; k++) { const b = Math.atan2(y1 - h / 2, x1 - x) + (r() - 0.5) * 2.7, m = (22 + 13 * r()) * (1 - 0.14 * Math.abs(b)), q = blend(tones[Math.floor(r() * tones.length)], tip, r() * r() * 0.8); C.line(px + (r() - 0.5) * 9, py + (r() - 0.5) * 7, px + Math.cos(b) * m, py + Math.sin(b) * m, 2.1, 0.9, shade(q, dark * (0.82 + 0.3 * r()))); } }
    }
    C.line(0, h / 2, w * 0.7, h / 2, 6, 2.5, [0.33, 0.25, 0.17]);
    for (let k = 0; k < 110; k++) { const b = (r() - 0.5) * 2.2, x = w - 62 + r() * 24, m = 20 + 13 * r(); C.line(x, h / 2 + (r() - 0.5) * 8, x + Math.cos(b) * m, h / 2 + Math.sin(b) * m, 2.1, 0.9, blend(tones[k % tones.length], tip, r() * 0.7)); }
}
// Leaves on thin twigs that start in the middle of the lower edge.
function leaves(C, r, { w, h, tones, size, long, n, stem }) {
    const ends = []; for (let i = 0; i < 26; i++) { const a = r() * TAU, L = w * (0.20 + 0.25 * r()), x = w / 2 + (r() - 0.5) * w * 0.20, y = h * 0.52 + (r() - 0.5) * h * 0.20, x1 = clamp(x + Math.cos(a) * L, 16, w - 16), y1 = clamp(y + Math.sin(a) * L * 0.95, 16, h - 16); if (i < 4) C.line(w / 2, h - 2, x, y, 2.4, 1.6, stem); C.line(x, y, x1, y1, 2, 1, stem); ends.push([x, y, x1, y1]); }
    for (const [dark, many] of [[0.50, 0.34], [0.76, 0.33], [1.0, 0.33]]) for (let i = 0; i < n * many; i++) {
        const e = ends[Math.floor(r() * ends.length)], t = r(), a = r() * TAU, d = Math.sqrt(r()) * w * 0.115, x = clamp(mix(e[0], e[2], t) + Math.cos(a) * d, 9, w - 9), y = clamp(mix(e[1], e[3], t) + Math.sin(a) * d, 9, h - 9), c = tones[Math.floor(r() * tones.length)];
        C.leaf(x, y, size * (0.75 + r() * 0.5), size * long * (0.7 + r() * 0.45), r() * TAU, shade(c, dark * (0.86 + 0.26 * r())), 0.10);
    }
}
function wrapNoise(r, n) { const g = Float32Array.from({ length: n * n }, r); return (x, y) => { x = ((x % n) + n) % n; y = ((y % n) + n) % n; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), I = (i + 1) % n, J = (j + 1) % n; return mix(mix(g[j * n + i], g[j * n + I], u), mix(g[J * n + i], g[J * n + I], u), v); }; }
// Bark: plates between furrows; tiles in both directions (a trunk repeats it by mirroring).
function bark(C, f, r, { base, dark, light, plates, long, eyes = 0, bands = 0 }) {
    C.field(f); const [X, Y, w, h] = f, a = wrapNoise(r, 32), b = wrapNoise(r, 16);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h, warp = (b(u * 16, v * 16) - 0.5) * 0.10, q = a(u * 32, v * 32 * 0.5), row = v * long, p = a((u + warp) * plates, row), e = Math.abs(((u + warp * 1.3 + 0.07 * Math.sin(TAU * v * 2)) * plates / 2 + 0.5 * Math.floor(row)) % 1 - 0.5) * 2, crack = bands ? 0 : clamp(Math.max(1 - e * (2.6 + 2 * q), 1 - Math.abs(row % 1 - 0.5 + (q - 0.5) * 0.7) * 9 - 0.25), 0, 1); let c = blend(base, light, clamp((p - 0.45) * 1.6, 0, 1) * 0.8); c = shade(c, 0.86 + 0.28 * q); c = blend(c, dark, crack * 0.85);
        if (bands) { const s = a(u * 7, v * 32 * 0.9 + 3); if (s > 0.70) c = blend(c, dark, clamp((s - 0.70) * 9, 0, 1) * bands); }
        C.put((Y + y) * C.size + X + x, c, 1);
    }
    for (let i = 0; i < eyes; i++) { const x = r() * w, y = 14 + r() * (h - 28), s = 4 + r() * 7; C.leaf(x, y, s, s * 0.45, (r() - 0.5) * 0.3, shade(dark, 0.8)); for (const e of [-1, 1]) C.line(x, y - 1, x + e * s * 1.9, y + s * 0.8, 3, 1, dark); }
}
const SPRUCE = [0x2b4529, 0x36532f, 0x223a25, 0x405f35].map(hex), SPRUCE_TIP = hex(0x7d9850), PINE = [0x47602f, 0x536d35, 0x3a5229, 0x607a3d].map(hex), PINE_TIP = hex(0x95a857), GOLD = [0xe2a91c, 0xf0bf2f, 0xd4921a, 0xf6d052, 0xc9b03a].map(hex), BIRCH = [0xd99a1b, 0xe8b431, 0xc27a17, 0xb8a32f, 0xefc84d].map(hex), SHRUB = [0x5b7032, 0x74803a, 0x8a7c2e, 0xa8652a, 0x4b612d].map(hex);
export function* paintSheet() {
    const C = new Canvas(SHEET), r = mulberry(4501), W = (n, o) => ({ w: F[n][2], h: F[n][3], ...o });
    bough(C.field(F.bough), r, W('bough', { tones: SPRUCE, tip: SPRUCE_TIP, len: 9, n: 17, wide: 0.80, lean: 0.86, gaps: 0.10 })); yield;
    bough(C.field(F.bough2), r, W('bough2', { tones: [...SPRUCE, hex(0x496a3a)], tip: hex(0x8aa45a), len: 8, n: 20, wide: 0.76, lean: 0.95, gaps: 0.16 })); yield;
    curtain(C.field(F.hang), r, W('hang', { tones: SPRUCE, tip: SPRUCE_TIP, len: 8 })); yield;
    tufts(C.field(F.pine), r, W('pine', { tones: PINE, tip: PINE_TIP })); yield;
    leaves(C.field(F.aspen), r, W('aspen', { tones: GOLD, size: 7.6, long: 0.86, n: 700, stem: hex(0x8b8266) })); leaves(C.field(F.birch), r, W('birch', { tones: BIRCH, size: 7.6, long: 0.62, n: 780, stem: hex(0x4c3a2a) })); yield;
    leaves(C.field(F.bush), r, W('bush', { tones: SHRUB, size: 8.2, long: 0.6, n: 620, stem: hex(0x4a3b2a) }));
    { C.field(F.mass).fill([0.075, 0.115, 0.070]); for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, a = 1.2 + (r() - 0.5) * 1.6, l = 24 + r() * 30; twig(C, r, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 8, 3.4, SPRUCE, 0.45 + 0.5 * (i / 260), SPRUCE[3]); } } yield;
    bark(C, F.barkS, r, { base: hex(0x5b483a), dark: hex(0x2a1f18), light: hex(0x7d6a59), plates: 16, long: 7 }); bark(C, F.barkP, r, { base: hex(0x7d6450), dark: hex(0x3a2c22), light: hex(0xa78d74), plates: 12, long: 9 });
    bark(C, F.barkA, r, { base: hex(0xc9c6b4), dark: hex(0x34302a), light: hex(0xdedccd), plates: 4, long: 5, eyes: 9, bands: 0.35 }); bark(C, F.barkB, r, { base: hex(0xd8d3c8), dark: hex(0x2c2622), light: hex(0xefece2), plates: 4, long: 5, eyes: 4, bands: 0.9 }); yield;
    C.field(F.grass); for (let i = 0; i < 330; i++) { const x = 20 + r() * 216, l = (50 + r() * 68) * (1 - Math.abs(x - 128) / 330), b = (r() - 0.5) * 62, c = blend([hex(0xb39a4a), hex(0xc9b165), hex(0x8f8a3e), hex(0x77803a)][i % 4], hex(0xd9c581), r() * 0.4), k = 0.5 + 0.5 * i / 330; let px = x, py = 127; for (let j = 1; j <= 4; j++) { const t = j / 4, nx = x + b * t * t, ny = 127 - l * t; C.line(px, py, nx, ny, 2.9 * (1.05 - t * 0.8), 2.9 * (1.05 - t), shade(c, k * (0.55 + 0.5 * t))); px = nx; py = ny; } }
    C.field(F.fern); for (let i = 0; i < 9; i++) { const s = (i - 4) / 4, x0 = 128, L = 118 - Math.abs(s) * 14; let px = x0, py = 126; for (let j = 1; j <= 22; j++) { const t = j / 22, nx = x0 + s * 118 * Math.pow(t, 0.85), ny = 126 - L * (t * (1.55 - Math.abs(s) * 0.55) - t * t * 0.62) * (1 - Math.abs(s) * 0.25), a = Math.atan2(ny - py, nx - px), m = 17 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 2, c = blend([hex(0x5f7a33), hex(0x7c8a3a), hex(0x96803a)][i % 3], hex(0x4a662c), r() * 0.5); C.line(px, py, nx, ny, 2, 1.4, shade(c, 0.6)); for (const e of [-1, 1]) C.line(nx, ny, nx + Math.cos(a + e * 1.15) * m, ny + Math.sin(a + e * 1.15) * m, 3.2, 1, shade(c, 0.75 + r() * 0.35)); px = nx; py = ny; } } yield;
    { C.field(F.rock); const a = wrapNoise(r, 32), b = wrapNoise(r, 8); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const n = a(x / 4, y / 4), m = b(x / 16, y / 16), q = a(x, y); let c = blend(hex(0x6f6d66), hex(0x98948a), n * 0.7 + q * 0.3); c = blend(c, hex(0x5a6a3a), clamp((m - 0.56) * 4, 0, 0.8)); c = blend(c, hex(0x3a3935), clamp(1 - Math.abs(m + n * 0.4 - 0.72) * 14, 0, 0.7)); C.put((F.rock[1] + y) * SHEET + F.rock[0] + x, c, 1); } }
    C.field(F.dead); for (let i = 0; i < 16; i++) { const x = 6 + i * 6.6, s = i % 2 ? 1 : -1, l = 50 * (1 - i / 19) * (0.6 + r() * 0.6); let px = x, py = 64; for (let j = 1; j < 4; j++) { const nx = x + l * 0.6 * j / 3, ny = 64 + s * l * j / 3 + (r() - 0.5) * 9; C.line(px, py, nx, ny, 3 - j * 0.6, 2.2 - j * 0.5, shade(hex(0x6d5c4c), 0.8 + 0.4 * r())); px = nx; py = ny; } } C.line(0, 64, 124, 64, 6, 1.5, hex(0x6a5848));
    { C.field(F.cut); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const d = hyp(x - 64, y - 64), ring = 0.5 + 0.5 * Math.sin(d * 0.9 + 2 * Math.sin(Math.atan2(y - 64, x - 64) * 3)); C.put((F.cut[1] + y) * SHEET + F.cut[0] + x, d > 56 ? hex(0x4a3828) : shade(blend(hex(0xb08a5a), hex(0x8a683f), ring * 0.6), 0.9 + 0.1 * r()), 1); } }
    twig(C.field(F.sprig), r, 64, 126, 64, 12, 13, 3, SPRUCE, 1, SPRUCE_TIP); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) twig(C, r, 64, 118 - i * 8.4, clamp(64 + s * (50 - i * 3.6), 8, 120), 98 - i * 8, 9, 3, SPRUCE, 0.8 + 0.2 * r(), SPRUCE_TIP); yield;
    const v = yield* levels(C.c, C.a, SHEET, Object.values(F)); return v;
}
const toLin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4), toS = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
// The same from tables: a byte of a linear value, a linear value of one between 0 and 1.
const BYTE = Uint8Array.from({ length: 16385 }, (_, i) => Math.round(255 * toS(i / 16384))), LIGHT = Float32Array.from({ length: 4097 }, (_, i) => toLin(i / 4096)), byteOf = c => BYTE[c <= 0 ? 0 : c >= 1 ? 16384 : c * 16384 + 0.5 | 0], light = c => { if (c <= 0) return 0; if (c >= 1) return 1; const u = c * 4096, i = u | 0; return LIGHT[i] + (LIGHT[i + 1] - LIGHT[i]) * (u - i); };
// All levels of a sheet. In each field the share of texels over half alpha stays what it is in the picture itself; clear texels
// carry the colour of their neighbours, so that no edge gets a dark or white line.
export function* levels(c, a, size, fields) {
    let L = { size, c: new Float32Array(size * size * 3), a: Float32Array.from(a) }; for (let i = 0; i < size * size; i++) for (let k = 0; k < 3; k++) L.c[i * 3 + k] = light(c[i * 3 + k]) * a[i]; const all = [L]; yield;
    while (L.size > 1) { const n = L.size >> 1, o = { size: n, c: new Float32Array(n * n * 3), a: new Float32Array(n * n) }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, q = [(2 * y) * L.size + 2 * x, (2 * y) * L.size + 2 * x + 1, (2 * y + 1) * L.size + 2 * x, (2 * y + 1) * L.size + 2 * x + 1]; for (const p of q) { o.a[k] += L.a[p] / 4; for (let e = 0; e < 3; e++) o.c[k * 3 + e] += L.c[p * 3 + e] / 4; } } all.push(L = o); }
    yield;
    for (let l = all.length - 1; l >= 0; l--) { const p = all[l], q = all[l + 1], n = p.size; p.k = new Float32Array(n * n * 3); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, w = p.a[i], j = q ? (y >> 1) * q.size + (x >> 1) : 0; for (let e = 0; e < 3; e++) p.k[i * 3 + e] = w > 0.02 ? mix(p.c[i * 3 + e] / w, q ? q.k[j * 3 + e] : 0, clamp(1 - w * 4, 0, 1)) : q ? q.k[j * 3 + e] : 0; } }
    yield;
    const share = fields.map(f => { let n = 0; for (let y = f[1]; y < f[1] + f[3]; y++) for (let x = f[0]; x < f[0] + f[2]; x++) if (a[y * size + x] > 0.5) n++; return n / (f[2] * f[3]); }), out = [], cover = [];
    for (let l = 0; l < all.length; l++) {
        const p = all[l], n = p.size, d = new Uint8Array(n * n * 4), gain = new Float32Array(n * n).fill(1); if (l) fields.forEach((f, q) => {
            const x0 = f[0] >> l, y0 = f[1] >> l, w = Math.max(1, f[2] >> l), h = Math.max(1, f[3] >> l), v = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) v.push(p.a[Math.min(n - 1, y) * n + Math.min(n - 1, x)]); if (share[q] > 0.995) return; v.sort((s, t) => t - s); const cut = v[Math.min(v.length - 1, Math.max(0, Math.round(share[q] * v.length) - 1))], g = clamp(0.505 / Math.max(cut, 0.02), 0.6, 6);
            for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) gain[Math.min(n - 1, y) * n + Math.min(n - 1, x)] = g; if (l < 6) cover.push([q, l, share[q], v.filter(s => s * g > 0.5).length / v.length]);
        });
        for (let i = 0; i < n * n; i++) { for (let e = 0; e < 3; e++) d[i * 4 + e] = byteOf(p.k[i * 3 + e]); d[i * 4 + 3] = Math.round(255 * clamp(p.a[i] * gain[i], 0, 1)); } out.push(d); if (l < 3) yield;
    }
    return { size, levels: out, cover };
}

// ---- trees from afar: each variant from two sides, straight from the side, 128 x 256 texels; three samples each way.
export const FAR = { size: 1024, w: 128, h: 256, cols: 8, box: 0 };
export function drawQuads(Q, sheet, { yaw = 0, far = null, w, h, x0, x1, y0, y1, zbuf, rgb }) {      // Q: quads of trees.js; into zbuf (depth) and rgb (linear)
    const c = Math.cos(yaw), s = Math.sin(yaw), S = sheet.size, sx = w / (x1 - x0), sy = h / (y1 - y0), P = new Float64Array(20); let A = sheet.levels[0];
    const own = A;
    for (let q = 0; q < Q.n; q++) {
        A = Q.k[q] ? far.levels[0] : own; for (let k = 0; k < 4; k++) { const i = (q * 4 + k), x = Q.p[i * 3], y = Q.p[i * 3 + 1], z = Q.p[i * 3 + 2]; P[k * 5] = (x * c + z * s - x0) * sx; P[k * 5 + 1] = (y1 - y) * sy; P[k * 5 + 2] = -x * s + z * c; P[k * 5 + 3] = Q.t[i * 2] * S; P[k * 5 + 4] = Q.t[i * 2 + 1] * S; }
        for (const [a, b, d] of [[0, 5, 10], [0, 10, 15]]) {
            const ax = P[a], ay = P[a + 1], ux = P[b] - ax, uy = P[b + 1] - ay, vx = P[d] - ax, vy = P[d + 1] - ay, det = ux * vy - uy * vx; if (Math.abs(det) < 1e-9) continue;
            const X0 = Math.max(0, Math.floor(Math.min(ax, P[b], P[d]))), X1 = Math.min(w - 1, Math.ceil(Math.max(ax, P[b], P[d]))), Y0 = Math.max(0, Math.floor(Math.min(ay, P[b + 1], P[d + 1]))), Y1 = Math.min(h - 1, Math.ceil(Math.max(ay, P[b + 1], P[d + 1])));
            const ia = q * 4 + a / 5, ib = q * 4 + b / 5, id = q * 4 + d / 5;
            // Within a row the shares m and n grow evenly: the row begins and ends where one of the three edges is met.
            const mx = vy / det, my = -vx / det, nx = -uy / det, ny = ux / det, za = P[a + 2], zb = P[b + 2] - za, zd = P[d + 2] - za, Ua = P[a + 3], Ub = P[b + 3] - Ua, Ud = P[d + 3] - Ua, Va = P[a + 4], Vb = P[b + 4] - Va, Vd = P[d + 4] - Va, sa = Q.s[ia], sb = Q.s[ib] - sa, sd = Q.s[id] - sa, nor = rgb.nor;
            for (let y = Y0; y <= Y1; y++) {
                const py = y + 0.5 - ay, m0 = (0.5 - ax) * mx + py * my, n0 = (0.5 - ax) * nx + py * ny; let lo = X0, hi = X1;
                for (const [o, g] of [[m0, mx], [n0, nx], [1 - m0 - n0, -mx - nx]]) { if (g > 1e-12) lo = Math.max(lo, Math.ceil(-o / g - 1e-7)); else if (g < -1e-12) hi = Math.min(hi, Math.floor(-o / g + 1e-7)); else if (o < 0) hi = -1; }
                for (let x = lo; x <= hi; x++) {
                    const m = m0 + x * mx, n = n0 + x * nx, z = za + m * zb + n * zd, k = y * w + x; if (z <= zbuf[k]) continue;
                    let u = Ua + m * Ub + n * Ud | 0, v = Va + m * Vb + n * Vd | 0; u = u < 0 ? 0 : u >= S ? S - 1 : u; v = v < 0 ? 0 : v >= S ? S - 1 : v; const t = (v * S + u) * 4; if (A[t + 3] < 128) continue; zbuf[k] = z; const g = sa + m * sb + n * sd;
                    rgb[k * 3] = LIN[A[t]] * g; rgb[k * 3 + 1] = LIN[A[t + 1]] * g; rgb[k * 3 + 2] = LIN[A[t + 2]] * g; if (nor) for (let e = 0; e < 3; e++) nor[k * 3 + e] = (1 - m - n) * Q.m[ia * 3 + e] + m * Q.m[ib * 3 + e] + n * Q.m[id * 3 + e];
                }
            }
        }
    }
}
const LIN = Float32Array.from({ length: 256 }, (_, i) => toLin(i / 255));
export function* paintFar(models, sheet, boxes) {      // boxes: half width and height of each variant
    const N = FAR.size, c = new Float32Array(N * N * 3), a = new Float32Array(N * N), K = 3, w = FAR.w * K, h = FAR.h * K, z = new Float32Array(w * h), rgb = new Float32Array(w * h * 3), fields = [];
    for (let i = 0; i < models.length; i++) for (let v = 0; v < 2; v++) {
        const n = i * 2 + v, X = n % FAR.cols * FAR.w, Y = Math.floor(n / FAR.cols) * FAR.h, [hw, hh] = boxes[i]; z.fill(-1e9); fields.push([X, Y, FAR.w, FAR.h]); drawQuads(models[i], sheet, { yaw: v * Math.PI / 2, w, h, x0: -hw, x1: hw, y0: 0, y1: hh, zbuf: z, rgb });
        for (let y = 1; y < FAR.h; y++) for (let x = 1; x < FAR.w - 1; x++) { let m = 0, R = 0, G = 0, B = 0; for (let q = 0; q < K; q++) for (let p = 0; p < K; p++) { const k = (y * K + q) * w + x * K + p; if (z[k] > -1e8) { m++; R += rgb[k * 3]; G += rgb[k * 3 + 1]; B += rgb[k * 3 + 2]; } } if (!m) continue; const k = (Y + y) * N + X + x; a[k] = m / (K * K); c[k * 3] = toS(R / m); c[k * 3 + 1] = toS(G / m); c[k * 3 + 2] = toS(B / m); }
        yield;
    }
    return yield* levels(c, a, N, fields);
}
