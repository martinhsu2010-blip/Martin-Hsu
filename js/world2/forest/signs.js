// T-045: the sheet of signs (512 x 512) and the three tiled pictures of the ground. The writing is drawn with the canvas of the
// browser; every word is written here once and read from left to right on every board.
import { PLACES } from './data.js';
import { mulberry } from './random.js';

export const SIZE = 512, LAYER = { ROAD: 0, FLOOR: 1, GRAVEL: 2, SIGNS: 3 }, LAYERS = 4;
const SANS = '"Overpass","Roboto Condensed","Arial Narrow",Arial,sans-serif';
const GREEN = '#006b3f', BROWN = '#6b4423', WHITE = '#fff', BLACK = '#101010', YELLOW = '#ffc400';
const places = ['tokyo', 'west', 'centre', 'i15', 'summit', 'lake'], entries = ['tokyo', 'west', 'centre', 'forest'];
const U = (x, y, w, h) => [(x + 0.75) / SIZE, (y + h - 0.75) / SIZE, (x + w - 0.75) / SIZE, (y + 0.75) / SIZE];
const tile = (i, h, y) => U((i & 1) * 256, y + (i >> 1) * h, 256, h);
// Two 56px bands between names and entries repeat the arrows and distances on both backgrounds.
const band = brown => brown ? 248 : 192;
export const CELLS_OF = {
    place: k => tile(places.indexOf(k), 64, 0),
    entry: k => tile(entries.indexOf(k), 104, 304),
    arrow: (t, brown) => U((t + 3) * 30, band(brown), 30, 30),
    digit: (c, brown) => U(c === '.' ? 410 : Number(c) * 20 + 210, band(brown), c === '.' ? 10 : 20, 38),
    unit: (km, brown) => U(km ? 36 : 0, band(brown) + 30, 36, 26),
    green: U(80, 226, 16, 16), brown: U(80, 282, 16, 16), white: U(110, 226, 16, 16),
    chevron: U(456, 192, 56, 56), curve: U(456, 248, 56, 56)
};

function board() {
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(SIZE, SIZE) : Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.textAlign = 'center';
    const text = (s, x, y, px, width) => {
        g.font = `700 ${px}px ${SANS}`;
        const m = g.measureText(s);
        g.fillText(s, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, width);
    };
    const fill = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const path = (shape, color) => { g.fillStyle = color; g.fill(new Path2D(shape)); };
    const frame = (w, h, color, radius, line) => {
        g.strokeStyle = color; g.lineWidth = line; g.beginPath();
        g.roundRect(5, 5, w - 10, h - 10, radius); g.stroke();
    };
    fill(GREEN, 0, 0, SIZE, SIZE);
    fill(BROWN, 0, 128, SIZE, 64);
    fill(BROWN, 0, 248, SIZE, 56);
    places.forEach((k, i) => {
        g.save(); g.translate((i & 1) * 256, (i >> 1) * 64);
        let start = 4;
        if (k === 'i15') {
            const shield = 'M5 10 L14 4 Q23 9 34 4 Q45 9 54 4 L63 10 Q68 47 34 60 Q0 47 5 10Z';
            path(shield, '#164390');
            g.save(); g.clip(new Path2D(shield)); fill('#c92232', 2, 2, 64, 18); fill(WHITE, 2, 20, 64, 2); g.restore();
            g.lineWidth = 2.5; g.strokeStyle = WHITE; g.stroke(new Path2D(shield));
            g.fillStyle = WHITE; text('INTERSTATE', 34, 14, 10, 52); text('15', 34, 37, 32, 38);
            start = 72;
        } else if (k === 'summit') {
            path('M4 52 L25 11 L38 31 L47 20 L66 52Z', WHITE);
            start = 72;
        } else if (k === 'lake') {
            g.lineWidth = 5; g.strokeStyle = WHITE;
            for (const y of [19, 32, 45]) g.stroke(new Path2D(`M5 ${y} q7 -7 14 0 t14 0 t14 0 t14 0`));
            start = 72;
        }
        g.fillStyle = WHITE; text(PLACES[k][1], (start + 251) / 2, 32, 48, 251 - start);
        g.restore();
    });
    for (const y of [192, 248]) {
        g.fillStyle = g.strokeStyle = WHITE;
        for (let t = -3; t <= 3; t++) {
            g.save(); g.translate((t + 3) * 30 + 15, y + 16);
            const a = t * Math.PI / 4;
            g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 12);
            g.lineTo(0, 0); g.lineTo(Math.sin(a) * 7, -Math.cos(a) * 7); g.stroke();
            g.rotate(a); path('M0 -14 L-6 -5 H6Z', WHITE); g.restore();
        }
        for (let i = 0; i < 10; i++) text(String(i), 220 + i * 20, y + 19, 36, 18);
        g.fillRect(412, y + 27, 6, 6);
        text('m', 18, y + 43, 26, 30); text('km', 54, y + 43, 25, 33);
    }
    fill(WHITE, 106, 222, 24, 24);
    for (const curve of [false, true]) {
        g.save(); g.translate(456, band(curve)); fill(YELLOW, 0, 0, 56, 56);
        frame(56, 56, BLACK, 3, 2);
        if (curve) {
            // The square is mounted on its corner. Counter-rotate the right bend before mirroring for left bends.
            g.translate(28, 28); g.rotate(Math.PI / 4); g.scale(0.82, 0.82);
            path('M-12 21 V9 Q-12 -14 9 -14 V-21 L24 -10 L9 1 V-6 Q-4 -6 -4 9 V21Z', BLACK);
        } else path('M12 9 H28 L44 28 L28 47 H12 L28 28Z', BLACK);
        g.restore();
    }
    entries.forEach((k, i) => {
        g.save(); g.translate((i & 1) * 256, 304 + (i >> 1) * 104);
        if (k === 'forest') {
            fill('#54331e', 0, 0, 256, 104);
            g.strokeStyle = '#402614'; g.lineWidth = 1.5;
            for (let y = 3; y < 104; y += 10) g.stroke(new Path2D(`M0 ${y} c80 -5 170 5 256 0`));
            frame(256, 104, '#ffe8b8', 22, 3);
            g.fillStyle = '#ffe8b8';
            text('WELCOME TO', 128, 22, 17, 190);
            text(PLACES[k][1].toUpperCase(), 128, 51, 33, 230);
            text('Vice Horizon National Forest', 128, 81, 18, 218);
        } else {
            frame(256, 104, WHITE, 10, 3);
            g.fillStyle = WHITE; text(PLACES[k][1], 128, 39, 48, 226); text('CITY LIMIT', 128, 78, 22, 180);
        }
        g.restore();
    });
    return g.getImageData(0, 0, SIZE, SIZE).data;
}
const wrap = (r, n) => { const g = Float32Array.from({ length: n * n }, r); return (x, y) => { x = ((x % n) + n) % n; y = ((y % n) + n) % n; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), I = (i + 1) % n, J = (j + 1) % n; const p = g[j * n + i], q = g[j * n + I], s = g[J * n + i], t = g[J * n + I]; return p + (q - p) * u + (s - p) * v + (p - q - s + t) * u * v; }; };
// Tiled grounds. ROAD: grey grain, alpha = cracks and patches. FLOOR: needles, cones, leaves over earth, alpha = moss. GRAVEL.
export function* paintLayers() {
    const N = SIZE, out = new Uint8Array(N * N * 4 * LAYERS), r = mulberry(771), put = (l, i, R, G, B, A) => { const k = (l * N * N + i) * 4; out[k] = R; out[k + 1] = G; out[k + 2] = B; out[k + 3] = A; };
    const a = wrap(r, 128), b = wrap(r, 32), c = wrap(r, 8), d = wrap(r, 16); for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) { const u = x / N, v = y / N, f = a(u * 128 * 2, v * 128 * 2), g = b(u * 32, v * 32), h = c(u * 8, v * 8), s = r(), stone = s > 0.93 ? 34 * r() : s < 0.06 ? -26 : 0, t = 92 + 26 * (f - 0.5) + 14 * (g - 0.5) + 10 * (h - 0.5) + stone + (r() - 0.5) * 16, e = Math.abs(d(u * 16 + 2 * h, v * 16) - 0.5); put(0, y * N + x, t, t * 0.995, t * 0.98, 255 * Math.max(0, 1 - e * 34) * (c(u * 8 + 3, v * 8) > 0.55 ? 1 : 0)); } if (y % 64 === 63) yield; }
    { const F = new Float32Array(N * N * 3), M = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, g = b(u * 32, v * 32), h = c(u * 8, v * 8), k = 0.55 + 0.35 * g + 0.25 * (a(u * 128, v * 128) - 0.5), i = y * N + x; F[i * 3] = 70 * k; F[i * 3 + 1] = 50 * k; F[i * 3 + 2] = 33 * k; M[i] = Math.min(1, Math.max(0, (d(u * 16, v * 16) * 0.6 + h * 0.5 - 0.42) * 4)); } yield;
        const line = (x, y, th, l, w, R, G, B) => { const n = Math.ceil(l); for (let q = 0; q <= n; q++) for (let e = 0; e < w; e++) { const X = Math.floor(x + Math.cos(th) * q - Math.sin(th) * e) & N - 1, Y = Math.floor(y + Math.sin(th) * q + Math.cos(th) * e) & N - 1, i = (Y * N + X) * 3; F[i] = F[i] * 0.25 + R * 0.75; F[i + 1] = F[i + 1] * 0.25 + G * 0.75; F[i + 2] = F[i + 2] * 0.25 + B * 0.75; } };
        for (let q = 0; q < 15000; q++) { const k = 0.55 + 0.75 * (q / 15000) * (0.7 + 0.5 * r()), t = r(); line(r() * N, r() * N, r() * 6.3, 5 + r() * 9, 1, (t < 0.6 ? 128 : t < 0.85 ? 98 : 150) * k, (t < 0.6 ? 84 : t < 0.85 ? 74 : 112) * k, (t < 0.6 ? 46 : t < 0.85 ? 48 : 62) * k); if (q % 4000 === 3999) yield; }
        for (let q = 0; q < 420; q++) line(r() * N, r() * N, r() * 6.3, 10 + r() * 26, 1 + (r() < 0.3 ? 1 : 0), 74, 58, 44); for (let q = 0; q < 520; q++) { const x = r() * N, y = r() * N, th = r() * 6.3, gold = r(); for (let e = -2; e <= 2; e++) line(x - Math.sin(th) * e, y + Math.cos(th) * e, th, 6 - Math.abs(e), 1, 176 * (0.7 + gold * 0.35), 126 * (0.7 + gold * 0.3), 44); }
        for (let i = 0; i < N * N; i++) put(1, i, Math.min(255, F[i * 3]), Math.min(255, F[i * 3 + 1]), Math.min(255, F[i * 3 + 2]), 255 * M[i]); } yield;
    { const F = new Float32Array(N * N).fill(0.40), T = new Float32Array(N * N); for (let q = 0; q < 9000; q++) { const x = r() * N, y = r() * N, s = 1.6 + r() * r() * 6, k = 0.55 + 0.5 * r(), t = r(), th = r() * 3.14, C = Math.cos(th), S = Math.sin(th); for (let j = -Math.ceil(s); j <= s; j++) for (let i = -Math.ceil(s); i <= s; i++) { const u = (i * C + j * S) / s, v = (-i * S + j * C) / (s * 0.75), e = u * u + v * v; if (e > 1) continue; const p = ((Math.floor(y + j) & N - 1) * N) + (Math.floor(x + i) & N - 1); F[p] = k * (1 - 0.45 * e + 0.18 * (-i - j) / s * 0.7); T[p] = t; } if (q % 3000 === 2999) yield; } for (let i = 0; i < N * N; i++) { const k = F[i] * 178, t = T[i]; put(2, i, k * (1 + 0.05 * t), k * (0.965 + 0.01 * t), k * (0.90 - 0.06 * t), 255); } } yield;
    try { const g = board(); for (let y = 0; y < N; y++) out.set(g.subarray(y * N * 4, (y + 1) * N * 4), (3 * N * N + y * N) * 4); } catch (e) { return { data: out, signs: false, error: String(e) }; }
    return { data: out, signs: true };
}
