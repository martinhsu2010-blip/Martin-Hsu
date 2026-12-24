// T-032 L3b-2: the texture of the old town: one array of 18 layers: 16 painted here (as many pixels as one
// 1024 x 1024 atlas) and the two of the shops of T-036 (../shops.js),
// painted in slices on the worker. Walls and roofs are painted nearly white: the house gives the colour.
import { random } from './plan.js';
import { paintShops } from '../shops.js';

const TAU = Math.PI * 2, N = 18;
export const L = { PLASTER: 0, ASHLAR: 1, BRICK: 2, SLATE: 3, TILE: 4, ZINC: 5, SETTS: 6, SLABS: 7, ASPHALT: 8, GRASS: 9, LEAF: 10, PETAL: 11, WOOD: 12, GOODS: 13, FONT: 14, NOISE: 15, ROOMS: 16 };
// Letters of the signs, 8 x 5 cells; goods and small pictures, 4 x 4 cells (row 0 at the top of the picture).
export const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&.'-";
export const GOODS = { fruit: 0, flowers: 1, bread: 2, cheese: 3, crafts: 4, 'hot food': 5, greens: 6, books: 7, clock: 8, menu: 9, rose: 10, geranium: 11, cloth: 12, crates: 13, mosaic: 14, iron: 15 };

export function* paintLayers(size) {
    const data = new Uint8Array(size * size * 4 * N), c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'), k = size / 256;
    c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true }), rnd = random(90210), at = L => L[Math.floor(rnd() * L.length)];
    const take = i => { data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); };
    // Clear pixels take the mean colour, or the small mip levels of a cut-out go dark.
    const bleed = (i, r, v, b) => { for (let o = i * size * size * 4, e = o + size * size * 4; o < e; o += 4) if (data[o + 3] < 8) { data[o] = r; data[o + 1] = v; data[o + 2] = b; } };
    const fill = s => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, size, size); g.setTransform(k, 0, 0, k, 0, 0); if (s) { g.fillStyle = s; g.fillRect(0, 0, 256, 256); } };
    const speck = (n, lo, hi, a, s = 2) => { for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; const q = 1 + rnd() * s; g.fillRect(rnd() * 256, rnd() * 256, q, q); } };
    const wrap = (x, y, r, f) => { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) if (x + a > -r && x + a < 256 + r && y + b > -r && y + b < 256 + r) f(x + a, y + b); };
    const grey = (lo, hi, w = 0) => { const v = lo + rnd() * (hi - lo) | 0; return `rgb(${Math.min(255, v + w)},${v},${v - w})`; };
    // 0 plaster: soft patches
    fill('#f1f0ec'); for (let i = 0; i < 46; i++) { const x = rnd() * 256, y = rnd() * 256, r = 18 + rnd() * 40, v = rnd() < 0.5 ? 255 : 214; wrap(x, y, r, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${v},${v},${v - 4},.22)`); q.addColorStop(1, `rgba(${v},${v},${v - 4},0)`); g.fillStyle = q; g.fillRect(a - r, b - r, 2 * r, 2 * r); }); } speck(1500, 205, 255, 0.3, 2); take(0); yield;
    // 1 ashlar: large dressed blocks with fine joints
    fill('#c9c3b6'); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = i * 64 + (j % 2) * 32, s = grey(222, 250, 3); for (const d of [0, -256]) { g.fillStyle = s; g.fillRect(x + d + 1, j * 32 + 1, 62, 30); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + d + 1, j * 32 + 1, 62, 1.6); } } speck(1700, 190, 250, 0.2, 2); take(1); yield;
    // 2 brick
    fill('#cfc4b8'); for (let j = 0; j < 32; j++) for (let i = 0; i < 12; i++) { const x = (i + (j % 2) / 2) * 21.333, v = 196 + rnd() * 54 | 0, s = `rgb(${v},${v - 8},${v - 14})`; for (const d of [0, -256]) { g.fillStyle = s; g.fillRect(x + d + 0.7, j * 8 + 0.7, 20, 6.7); } } take(2); yield;
    // 3 slate: thin courses with staggered joints
    fill('#8f959b'); for (let j = 0; j < 20; j++) for (let i = 0; i < 12; i++) { const x = (i + (j % 2) / 2) * 21.333, v = 206 + rnd() * 46 | 0; for (const d of [0, -256]) { g.fillStyle = `rgb(${v - 6},${v},${v + 3})`; g.fillRect(x + d + 0.6, j * 12.8 + 1.6, 20.2, 11.2); } } take(3); yield;
    // 4 clay tiles: rows of rounded tiles
    fill('#a89a90'); for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) { const v = 200 + rnd() * 52 | 0, x = i * 16, y = j * 18.286, q = g.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, `rgb(${v - 62},${v - 66},${v - 70})`); q.addColorStop(0.45, `rgb(${v},${v - 4},${v - 8})`); q.addColorStop(1, `rgb(${v - 48},${v - 52},${v - 56})`); g.fillStyle = q; g.fillRect(x, y + 1.8, 16, 16.4); } take(4); yield;
    // 5 zinc and copper sheets with standing seams
    fill('#e6e8e9'); for (let i = 0; i < 8; i++) { const v = 222 + rnd() * 26 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 32, 0, 32, 256); g.fillStyle = 'rgba(70,78,84,.55)'; g.fillRect(i * 32, 0, 2, 256); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(i * 32 + 2, 0, 1.6, 256); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,130,134,.12)'; g.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 6, 30 + rnd() * 60); } take(5); yield;
    // 6 setts laid in fans
    fill('#948d81'); for (let j = 0; j <= 4; j++) for (let i = -1; i <= 4; i++) for (let r = 6; r > 0; r--) { const cx = i * 64 + (j % 2) * 32 + 32, cy = j * 64 + 64, n = Math.max(3, Math.round(r * 3.6)); g.save(); g.beginPath(); g.rect(cx - 32, cy - 64, 64, 64); g.clip(); for (let q = 0; q < n; q++) { const a = Math.PI * (1 + (q + 0.5) / n); g.save(); g.translate(cx + Math.cos(a) * r * 10.4, cy + Math.sin(a) * r * 10.4); g.rotate(a); g.fillStyle = grey(188, 234, 5); g.fillRect(-4.6, -4.3, 9.2, 8.6); g.restore(); } g.restore(); } speck(1300, 90, 220, 0.18, 1.6); take(6); yield;
    // 7 slabs of a pavement
    fill('#a8a195'); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = i * 64 + (j * 27) % 64, s = grey(206, 236, 5); for (const d of [0, -256]) { g.fillStyle = s; g.fillRect(x + d + 0.8, j * 32 + 0.8, 62.4, 30.4); } } speck(1700, 150, 245, 0.18, 2); take(7); yield;
    // 8 asphalt
    fill('#5f6166'); speck(3600, 62, 132, 0.35, 1.6); speck(260, 140, 190, 0.35, 1); g.strokeStyle = 'rgba(35,37,40,.22)'; for (let i = 0; i < 6; i++) { let x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += rnd() * 26 - 13; y += rnd() * 26; g.lineTo(x, y); } g.stroke(); } take(8); yield;
    // 9 grass with a few daisies
    fill('#64913f'); for (let i = 0; i < 5200; i++) { const v = rnd(), x = rnd() * 256, y = rnd() * 256; g.strokeStyle = `rgba(${62 + v * 74 | 0},${112 + v * 70 | 0},${38 + v * 40 | 0},.5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 3 - 1.5, y - 2 - rnd() * 4); g.stroke(); } take(9); yield;
    // 10 leaves of the street trees, 11 blossom: clouds of small shapes with daylight between them
    fill(null); for (let i = 0; i < 560; i++) { const a = rnd() * TAU, r = 116 * Math.sqrt(rnd()), v = rnd(); g.fillStyle = `rgb(${62 + v * 66 | 0},${108 + v * 62 | 0},${42 + v * 34 | 0})`; g.beginPath(); g.ellipse(128 + r * Math.cos(a), 128 + r * Math.sin(a), 9 + 4 * rnd(), 4.4, rnd() * 3.1, 0, TAU); g.fill(); } take(10); bleed(10, 86, 134, 56); yield;
    fill(null); for (let i = 0; i < 620; i++) { const a = rnd() * TAU, r = 114 * Math.sqrt(rnd()), v = rnd(); g.fillStyle = i % 9 ? `rgb(${236 + v * 19 | 0},${164 + v * 66 | 0},${186 + v * 56 | 0})` : '#8a9a4e'; g.beginPath(); g.ellipse(128 + r * Math.cos(a), 128 + r * Math.sin(a), 6.4 + 3 * rnd(), 5, rnd() * 3.1, 0, TAU); g.fill(); } take(11); bleed(11, 244, 192, 212); yield;
    // 12 boards
    fill('#a8835c'); for (let j = 0; j < 12; j++) { const v = rnd() * 34 - 17; g.fillStyle = `rgb(${206 + v | 0},${184 + v | 0},${156 + v | 0})`; g.fillRect(0, j * 21.33 + 1.2, 256, 19); for (let q = 0; q < 14; q++) { g.fillStyle = 'rgba(90,60,35,.14)'; g.fillRect(rnd() * 256, j * 21.33 + rnd() * 19, 20 + rnd() * 60, 1); } } take(12); yield;
    // 13 goods, 4 x 4 pictures of 64 px
    fill('#5a4632');
    const cell = (n, f) => { g.save(); g.translate((n % 4) * 64, (n >> 2) * 64); g.beginPath(); g.rect(0, 0, 64, 64); g.clip(); f(); g.restore(); }, box = (x, y, w, h, s) => { g.fillStyle = s; g.fillRect(x, y, w, h); }, ball = (x, y, r, s, t = 'rgba(255,255,255,.35)') => { g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = t; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, TAU); g.fill(); };
    const piles = (S, r) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { box(i * 21.3 + 0.6, j * 32 + 0.6, 20, 30.6, '#8a6238'); const s = S[(j * 3 + i) % S.length]; for (let q = 0; q < 16; q++) ball(i * 21.3 + 4 + (q % 4) * 4.4 + rnd() * 1.6, j * 32 + 5 + (q >> 2) * 7 + rnd() * 2, r, s); } };
    cell(0, () => piles(['#e8872a', '#c9302c', '#e9c437', '#7cae3a', '#d8533a', '#8c3a5e'], 3.6));
    cell(6, () => piles(['#4f8f3a', '#d8462f', '#8fb84a', '#e6a13a', '#5a2f62', '#eef0dc'], 3.5));
    cell(1, () => { box(0, 0, 64, 64, '#3f6a34'); for (let q = 0; q < 90; q++) { const x = rnd() * 64, y = rnd() * 64, s = at(['#e84a6f', '#f6c13c', '#ffffff', '#a35bc4', '#f28a4a', '#f4a6c4']); for (let i = 0; i < 5; i++) { g.fillStyle = s; g.beginPath(); g.arc(x + 2.2 * Math.cos(i * 1.257), y + 2.2 * Math.sin(i * 1.257), 1.8, 0, TAU); g.fill(); } box(x - 0.8, y - 0.8, 1.6, 1.6, '#ffe9a0'); } });
    cell(2, () => { box(0, 0, 64, 64, '#caa26a'); for (let q = 0; q < 22; q++) { const x = 6 + (q % 4) * 17 + rnd() * 4, y = 6 + (q >> 2) * 11, s = at(['#c67a32', '#a85f24', '#d99a4c', '#8a4a1e']); g.fillStyle = s; g.beginPath(); g.ellipse(x, y, 8.4, 4.4, 0.2 - rnd() * 0.4, 0, TAU); g.fill(); g.strokeStyle = '#f0cf94'; g.lineWidth = 1; for (const d of [-4, 0, 4]) { g.beginPath(); g.moveTo(x + d - 1, y - 2.6); g.lineTo(x + d + 1, y + 2.2); g.stroke(); } } });
    cell(3, () => { box(0, 0, 64, 64, '#6a4a2c'); for (let j = 0; j < 4; j++) { box(0, j * 16 + 14, 64, 2, '#3e2a18'); for (let i = 0; i < 4; i++) { const s = at(['#f0c84a', '#f4dc8c', '#e6a93a', '#f3ead0', '#c9482e']); g.fillStyle = s; g.beginPath(); g.ellipse(i * 16 + 8, j * 16 + 8.5, 7.2, 5.6, 0, 0, TAU); g.fill(); g.fillStyle = '#fff4c8'; g.beginPath(); g.moveTo(i * 16 + 8, j * 16 + 8.5); g.arc(i * 16 + 8, j * 16 + 8.5, 7, 0.2, 1.2); g.fill(); } } });
    cell(4, () => { box(0, 0, 64, 64, '#7b5a3e'); for (let q = 0; q < 20; q++) { const x = 6 + (q % 5) * 13, y = 8 + (q >> 2) % 5 * 13, s = at(['#2f7f8a', '#c8553d', '#e9c46a', '#f1ede2', '#6b4a8a', '#3f8f5a']); if (q % 3) ball(x, y, 5, s); else { box(x - 5, y - 5, 10, 10, s); box(x - 5, y - 1, 10, 2, '#fff8e6'); } } });
    cell(5, () => { box(0, 0, 64, 64, '#8d9396'); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { ball(i * 32 + 16, j * 32 + 16, 14.4, '#3a3c3e', 'rgba(0,0,0,0)'); ball(i * 32 + 16, j * 32 + 16, 12.4, ['#e0a030', '#c4562a', '#e8c878', '#7a3a1c'][j * 2 + i], 'rgba(0,0,0,0)'); for (let q = 0; q < 16; q++) box(i * 32 + 8 + rnd() * 16, j * 32 + 8 + rnd() * 16, 2.4, 2.4, at(['#f6e3a8', '#8fb04a', '#d8432a', '#fff4dc'])); } });
    cell(7, () => { box(0, 0, 64, 64, '#4a3020'); for (let j = 0; j < 4; j++) for (let x = 1; x < 62;) { const w = 2 + rnd() * 3; box(x, j * 16 + 2 + rnd() * 3, w, 12, at(['#8f2f2a', '#24486a', '#d9c79a', '#2f6048', '#c07a2c', '#5a3560', '#e6e0d0'])); x += w + 0.4; } });
    cell(8, () => { box(0, 0, 64, 64, '#22344a'); ball(32, 32, 29, '#d8b25a', 'rgba(0,0,0,0)'); ball(32, 32, 26.4, '#f7f2e2', 'rgba(0,0,0,0)'); g.strokeStyle = '#2a2420'; for (let q = 0; q < 12; q++) { const a = q * TAU / 12; g.lineWidth = q % 3 ? 1.6 : 3; g.beginPath(); g.moveTo(32 + 19.5 * Math.cos(a), 32 + 19.5 * Math.sin(a)); g.lineTo(32 + 24.6 * Math.cos(a), 32 + 24.6 * Math.sin(a)); g.stroke(); } g.lineWidth = 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 - 11, 32 - 8); g.stroke(); g.lineWidth = 2.2; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + 11, 32 - 17); g.stroke(); });
    cell(9, () => { box(0, 0, 64, 64, '#7a4e2c'); box(4, 4, 56, 56, '#23282a'); for (let j = 0; j < 7; j++) { g.fillStyle = j ? '#e8e2cf' : '#f0b64a'; g.fillRect(j ? 10 : 18, 10 + j * 7, j ? 20 + rnd() * 14 : 28, j ? 2 : 3); if (j) g.fillRect(47, 10 + j * 7, 7, 2); } });
    cell(10, () => { box(0, 0, 64, 64, '#8d8272'); ball(32, 32, 30, '#cfc4ae', 'rgba(0,0,0,0)'); for (let q = 0; q < 12; q++) { const a = q * TAU / 12; g.fillStyle = ['#2f5fae', '#b8323a', '#e0a83a', '#3f8a5a'][q % 4]; g.beginPath(); g.moveTo(32 + 7 * Math.cos(a), 32 + 7 * Math.sin(a)); g.arc(32, 32, 26, a - 0.21, a + 0.21); g.fill(); ball(32 + 24 * Math.cos(a + 0.26), 32 + 24 * Math.sin(a + 0.26), 2.6, '#7fb4e8', 'rgba(0,0,0,0)'); } ball(32, 32, 6, '#e8c04a', 'rgba(0,0,0,0)'); });
    cell(11, () => { box(0, 0, 64, 64, '#4a7a38'); for (let q = 0; q < 120; q++) { g.fillStyle = at(['#d8323c', '#e84a5a', '#f07a8a', '#5f9a44', '#3f6a30']); g.beginPath(); g.arc(rnd() * 64, rnd() * 64, 2.4 + rnd() * 1.6, 0, TAU); g.fill(); } });
    cell(12, () => { for (let j = 0; j < 8; j++) box(0, j * 8, 64, 8, j % 2 ? '#ffffff' : '#e9e4da'); });
    cell(13, () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { box(i * 16, j * 16, 16, 16, '#6e4c2c'); box(i * 16 + 1, j * 16 + 1, 14, 3.4, '#b98a56'); box(i * 16 + 1, j * 16 + 6, 14, 3.4, '#a87a48'); box(i * 16 + 1, j * 16 + 11, 14, 3.4, '#b98a56'); } });
    cell(14, () => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) box(i * 8 + 0.4, j * 8 + 0.4, 7.2, 7.2, at(['#3f7f9a', '#d8a83c', '#c85a3c', '#efe6d0', '#4f8f6a'])); });
    cell(15, () => { box(0, 0, 64, 64, '#3a4144'); for (let i = 0; i < 8; i++) box(i * 8 + 2, 0, 3, 64, '#566065'); });
    take(13); yield;
    // 14 letters
    fill(null); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.font = '700 42px Georgia, "Times New Roman", "Noto Serif", serif';
    for (let i = 0; i < GLYPHS.length; i++) g.fillText(GLYPHS[i], (i % 8) * 32 + 16, (i >> 3) * 51.2 + 41, 30); take(14); bleed(14, 255, 255, 255); yield;
    // 15 noise that tiles: three scales in r, g, b
    const px = new Uint8Array(size * size * 4);
    for (const [q, n] of [[0, 4], [1, 9], [2, 22]]) {
        const v = Array.from({ length: n * n }, rnd), e = t => t * t * (3 - 2 * t);
        for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const x = i / size * n, y = j / size * n, a = Math.floor(x), b = Math.floor(y), s = e(x - a), t = e(y - b), h = (u, w) => v[(w % n) * n + u % n]; px[(j * size + i) * 4 + q] = 255 * ((h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - t) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * t); px[(j * size + i) * 4 + 3] = 255; }
        yield;
    }
    data.set(px, 15 * size * size * 4); yield;
    // 16 and 17 the walls and the pieces of the shops
    yield* paintShops(data, size, L.ROOMS);
    return data;
}
