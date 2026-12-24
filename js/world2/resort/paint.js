// T-037: the texture of the cliff town: one array of 32 layers (as many pixels as two 1024 x 1024 atlases), painted
// in slices. Layers 0-15 are those of the bay city (its plants, boats and furniture are used here as well), with the
// signs of this town in place of its shop signs. Alpha of a layer: glass (WINDOW, SHOP, DOOR), where the colour of
// the house goes (SHUTTER, CLOTH, DOOR), or the cut-out of leaves.
import { paintLayers as bayLayers } from '../bay/paint.js';
import { random } from './plan.js';
import { TRADES } from './types.js';

export const L = { PLASTER: 0, ASPHALT: 1, PAVING: 2, PLAZA: 3, SAND: 4, GRASS: 5, FLOWERS: 6, FROND: 7, LEAF: 8, TIMBER: 9, MOSAIC: 10, STONE: 11, GRAVEL: 12, BARK: 13, SIGN: 14, NOISE: 15,
    TILES: 16, STUCCO: 17, RUBBLE: 18, BRICK: 19, ROCK: 20, COBBLE: 21, WINDOW: 22, SHUTTER: 23, DOOR: 24, SHOP: 25, SIGN2: 26, CLOTH: 27, MARBLE: 28, BLOSSOM: 29, NEEDLE: 30, SCRUB: 31 };
export const LAYERS = 32;
const TAU = Math.PI * 2;

export function* paintLayers(size) {
    const base = yield* bayLayers(size), data = new Uint8Array(size * size * 4 * LAYERS); data.set(base); yield;
    const c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'), k = size / 256; c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true }), rnd = random(3701), at = i => i * size * size * 4;
    const px = () => g.getImageData(0, 0, size, size).data, take = i => data.set(px(), at(i));
    const fill = s => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, size, size); g.setTransform(k, 0, 0, k, 0, 0); if (s) { g.fillStyle = s; g.fillRect(0, 0, 256, 256); } };
    const wrap = (x, y, r, f) => { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) if (x + a > -r && x + a < 256 + r && y + b > -r && y + b < 256 + r) f(x + a, y + b); };
    const speck = (n, lo, hi, a, s = 2) => { for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; const q = 1 + rnd() * s; g.fillRect(rnd() * 256, rnd() * 256, q, q); } };
    const blot = (n, r0, r1, col, a) => { for (let i = 0; i < n; i++) { const r = r0 + rnd() * (r1 - r0); wrap(rnd() * 256, rnd() * 256, r, (x, y) => { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(${col},${a})`); G.addColorStop(1, `rgba(${col},0)`); g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); }); } };
    const bleed = (i, r, v, b) => { for (let o = at(i), e = o + size * size * 4; o < e; o += 4) if (data[o + 3] < 8) { data[o] = r; data[o + 1] = v; data[o + 2] = b; } };
    // Alpha as a mask of its own: colours from one picture, alpha from a second one (white = 255).
    const masked = (i, draw, mask) => { fill('#000'); draw(); const A = px().slice(); fill('#000'); mask(); const B = px(); for (let o = 0; o < A.length; o += 4) A[o + 3] = B[o]; data.set(A, at(i)); };
    const rect = (s, x, y, w, h) => { g.fillStyle = s; g.fillRect(x, y, w, h); };

    // 14, 26: the names of the shops, one column of twelve on each
    for (const [layer, from] of [[L.SIGN, 0], [L.SIGN2, 12]]) {
        fill('#000');
        for (let i = 0; i < 12; i++) {
            const y = i * 256 / 12, h = 256 / 12, [bg, fg] = [['#20483f', '#f4e6bf'], ['#f3ead6', '#5a2a20'], ['#2c4468', '#f6efdc'], ['#7a2c24', '#f8e4b8'], ['#efe2bd', '#24503f'], ['#3b2a20', '#e9c87c']][(i + from / 12) % 6];
            rect(bg, 0, y, 256, h); g.strokeStyle = fg; g.globalAlpha = 0.65; g.lineWidth = 0.9; g.strokeRect(3, y + 2.2, 250, h - 4.4); g.globalAlpha = 1;
            g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${i % 3 === 1 ? 'italic ' : ''}700 ${i % 2 ? 15 : 14}px ${i % 3 === 2 ? 'Arial, sans-serif' : 'Georgia, serif'}`; g.fillText(TRADES[from + i][1], 128, y + h / 2 + 0.8, 236);
        }
        take(layer); yield;
    }
    // 16 barrel tiles: 8 across, 6 courses; light from above left, each course overlaps the next
    fill('#a5512f');
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
        const x = i * 32, y = j * 256 / 6, h = 256 / 6, v = rnd(), w = rnd(), r = 172 + v * 44 | 0, e = 86 + v * 34 + w * 12 | 0, b = 52 + v * 26 + w * 14 | 0, G = g.createLinearGradient(x, 0, x + 32, 0);
        G.addColorStop(0, '#5c2716'); G.addColorStop(0.14, `rgb(${r * 0.72 | 0},${e * 0.68 | 0},${b * 0.66 | 0})`); G.addColorStop(0.42, `rgb(${Math.min(255, r + 26)},${e + 26},${b + 20})`); G.addColorStop(0.72, `rgb(${r},${e},${b})`); G.addColorStop(0.92, `rgb(${r * 0.6 | 0},${e * 0.56 | 0},${b * 0.55 | 0})`); G.addColorStop(1, '#5c2716');
        g.fillStyle = G; g.fillRect(x, y, 32, h);
        const S = g.createLinearGradient(0, y, 0, y + h); S.addColorStop(0, 'rgba(40,14,6,.62)'); S.addColorStop(0.16, 'rgba(40,14,6,.10)'); S.addColorStop(0.86, 'rgba(255,220,180,.06)'); S.addColorStop(1, 'rgba(255,224,190,.26)'); g.fillStyle = S; g.fillRect(x, y, 32, h);
        if (rnd() < 0.16) { g.fillStyle = `rgba(196,190,150,${0.12 + rnd() * 0.2})`; g.beginPath(); g.ellipse(x + 8 + rnd() * 16, y + rnd() * h, 7, 5, 0, 0, TAU); g.fill(); }
    }
    take(L.TILES); yield;
    // 17 old stucco: near white, so that it takes the colour of the house; blotches, runs, hairline cracks
    fill('#efece6'); blot(46, 14, 52, '255,255,252', 0.4); blot(38, 12, 46, '196,184,168', 0.16); blot(14, 8, 22, '172,154,134', 0.12);
    for (let i = 0; i < 46; i++) { const x = rnd() * 256, y = rnd() * 256, h = 18 + rnd() * 60; for (const b of [0, -256]) { const G = g.createLinearGradient(0, y + b, 0, y + b + h); G.addColorStop(0, 'rgba(140,126,110,.10)'); G.addColorStop(1, 'rgba(120,108,94,0)'); g.fillStyle = G; g.fillRect(x, y + b, 2 + rnd() * 6, h); } }
    speck(2600, 190, 255, 0.24, 2); g.strokeStyle = 'rgba(120,106,92,.18)'; g.lineWidth = 0.7; for (let i = 0; i < 7; i++) { let x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 5; q++) { x += rnd() * 18 - 9; y += rnd() * 20; g.lineTo(x, y); } g.stroke(); } take(L.STUCCO); yield;
    // 18 rubble masonry: warm irregular stones in rough courses
    fill('#6f6354');
    for (let j = 0; j < 11; j++) { let x = -rnd() * 14; const y = j * 256 / 11, h = 256 / 11, x0 = x; const row = []; while (x < 256 + x0) { const w = 16 + rnd() * 26; row.push([x, Math.min(w, 256 + x0 - x)]); x += w; } for (const [a, w] of row) { const v = rnd(), t = `rgb(${168 + v * 52 | 0},${148 + v * 50 | 0},${116 + v * 50 | 0})`; for (const d of [0, 256, -256]) { g.fillStyle = t; g.beginPath(); g.roundRect(a + d + 1, y + 1 + v * 1.4, Math.max(2, w - 2), h - 2.4 - v * 1.6, 4); g.fill(); g.fillStyle = 'rgba(255,244,220,.20)'; g.fillRect(a + d + 3, y + 2.4, Math.max(1, w - 8), 1.8); g.fillStyle = 'rgba(60,46,32,.25)'; g.fillRect(a + d + 3, y + h - 3.4, Math.max(1, w - 6), 1.6); } } }
    speck(2600, 90, 235, 0.16, 2); take(L.RUBBLE); yield;
    // 19 narrow bricks: 16 courses, running bond
    fill('#b9a58c');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) { const x = (i + (j % 2) * 0.5) * 256 / 6, y = j * 16, v = rnd(), w = rnd(); for (const d of [0, -256]) { g.fillStyle = `rgb(${214 + v * 40 | 0},${198 + v * 40 - w * 22 | 0},${184 + v * 40 - w * 24 | 0})`; g.fillRect(x + d + 0.9, y + 1, 256 / 6 - 1.8, 14); } }
    speck(2200, 120, 255, 0.14, 2); take(L.BRICK); yield;
    // 20 cliff rock: layers and upright cracks
    fill('#b9a283'); blot(60, 16, 60, '214,192,158', 0.42); blot(46, 12, 46, '120,98,74', 0.30);
    for (let i = 0; i < 90; i++) { const x = rnd() * 256, y = rnd() * 256, l = 20 + rnd() * 80, a = rnd() * 8 - 4; g.strokeStyle = `rgba(${rnd() < 0.5 ? '84,64,46' : '232,214,184'},${0.10 + rnd() * 0.16})`; g.lineWidth = 0.8 + rnd() * 2.6; wrap(x, y, 90, (p, q) => { g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + l / 2, q + a * 2, p + l, q + a); g.stroke(); }); }
    for (let i = 0; i < 34; i++) { let x = rnd() * 256, y = rnd() * 256; const P = [[x, y]]; for (let q = 0; q < 5; q++) { x += rnd() * 16 - 8; y += 8 + rnd() * 18; P.push([x, y]); } g.strokeStyle = 'rgba(66,48,34,.42)'; g.lineWidth = 0.8 + rnd() * 1.4; for (const d of [0, -256]) { g.beginPath(); P.forEach((p, q) => q ? g.lineTo(p[0], p[1] + d) : g.moveTo(p[0], p[1] + d)); g.stroke(); } } speck(3000, 90, 230, 0.12, 2.4); take(L.ROCK); yield;
    // 21 cobbles: small squared stones in slightly bent rows
    fill('#8b8172');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = rnd(), y = j * 16 + 1.8 * Math.sin(i / 16 * TAU + j * 0.7), x = i * 16 + (j % 2) * 8, s = 13.4 - v; for (const d of [0, -256]) for (const e of [0, 256, -256]) { if (y + e < -16 || y + e > 256) continue; g.fillStyle = `rgb(${176 + v * 46 | 0},${166 + v * 44 | 0},${146 + v * 42 | 0})`; g.beginPath(); g.roundRect(x + d + 1.2, y + e + 1.2, s, s, 3.4); g.fill(); g.fillStyle = 'rgba(255,248,230,.20)'; g.fillRect(x + d + 3, y + e + 2.6, 8, 2); } }
    speck(1800, 110, 240, 0.14, 2); take(L.COBBLE); yield;
    // 22 windows, 2 x 2: tall casement, small two-light, French door, leaded round-head. Alpha: glass.
    const cell = (i, f) => { g.save(); g.translate((i & 1) * 128, (i >> 1) * 128); f(); g.restore(); }, PANES = [[2, 3], [2, 2], [2, 4], [4, 7]], KICK = [0, 0, 26, 0];
    const panes = (i, f) => { const [n, m] = PANES[i], b = i === 3 ? 7 : 9, mid = i === 3 ? 2 : 7, W = (128 - 2 * b - mid) / 2, bar = i === 3 ? 1.6 : 4, h = 128 - 2 * b - KICK[i], p = n / 2; for (let s = 0; s < 2; s++) { const x0 = b + s * (W + mid) + (i === 3 ? 0 : 3), w = W - (i === 3 ? 0 : 6); for (let a = 0; a < p; a++) for (let j = 0; j < m; j++) f(x0 + a * w / p + (a ? bar / 2 : 0), b + 3 + j * (h - 6) / m + (j ? bar / 2 : 0), w / p - bar / 2, (h - 6) / m - bar / 2); } };
    masked(L.WINDOW, () => { for (let i = 0; i < 4; i++) cell(i, () => {
        rect(i === 3 ? '#4a3a2c' : '#ece6d8', 0, 0, 128, 128); rect('rgba(70,56,42,.35)', 0, 0, 128, 3); rect('rgba(70,56,42,.25)', 0, 0, 3, 128); if (i !== 3) { rect('rgba(90,76,60,.55)', 63.2, 6, 1.6, 116); }
        panes(i, (x, y, w, h) => { const G = g.createLinearGradient(x, y, x + w, y + h); G.addColorStop(0, '#56686f'); G.addColorStop(0.5, '#33434b'); G.addColorStop(1, '#222e35'); g.fillStyle = G; g.fillRect(x, y, w, h); rect('rgba(20,24,28,.6)', x, y, w, 1.6); rect('rgba(20,24,28,.4)', x, y, 1.6, h); });
        if (i < 3) for (const s of [0, 1]) { g.fillStyle = 'rgba(238,230,212,.62)'; g.beginPath(); const x = s ? 117 : 11; g.moveTo(x, 12); g.lineTo(x + (s ? -25 : 25), 12); g.quadraticCurveTo(x + (s ? -20 : 20), 60, x + (s ? -5 : 5), 98 - KICK[i]); g.lineTo(x, 98 - KICK[i]); g.fill(); }
    }); }, () => { for (let i = 0; i < 4; i++) cell(i, () => panes(i, (x, y, w, h) => rect('#fff', x, y, w, h))); }); yield;
    // 23 shutters, 2 x 1: a closed pair, one open leaf seen from the front (the same slats). Alpha: takes the colour of the house.
    fill('#cfcfcf'); for (let q = 0; q < 2; q++) { const x = q * 128; rect('#dedede', x, 0, 128, 256); for (const [y0, y1] of [[14, 122], [134, 242]]) { rect('#777', x + 13, y0, 102, y1 - y0); for (let y = y0; y < y1 - 3; y += 9) { rect('#f4f4f4', x + 14, y, 100, 4.4); rect('#a8a8a8', x + 14, y + 4.4, 100, 2.4); rect('#4d4d4d', x + 14, y + 6.8, 100, 2.2); } } rect('rgba(0,0,0,.35)', x, 0, 2.4, 256); rect('rgba(255,255,255,.35)', x + 125.6, 0, 2.4, 256); rect('#333', x + 5, 40, 6, 3); rect('#333', x + 5, 212, 6, 3); } take(L.SHUTTER); yield;
    // 24 doors, 2 x 2: panelled pair, planks, glazed, carriage gate. Alpha: takes the colour of the door.
    fill('#d8d8d8');
    cell(0, () => { rect('#e2e2e2', 0, 0, 128, 128); for (const x of [6, 67]) for (const [y, h] of [[6, 34], [45, 34], [84, 38]]) { rect('#8c8c8c', x, y, 55, h); rect('#c9c9c9', x + 5, y + 4, 45, h - 8); rect('#f6f6f6', x + 5, y + 4, 45, 2); } rect('#444', 63, 0, 2.4, 128); rect('#e9c46a', 57, 66, 4.4, 5); rect('#e9c46a', 67, 66, 4.4, 5); });
    cell(1, () => { for (let i = 0; i < 6; i++) { const v = 188 + rnd() * 44 | 0; rect(`rgb(${v},${v},${v})`, i * 21.33 + 0.8, 0, 19.8, 128); rect('rgba(0,0,0,.45)', i * 21.33, 0, 1.2, 128); } for (const y of [22, 96]) { rect('#6b6b6b', 0, y, 128, 8); for (let i = 0; i < 6; i++) rect('#2c2c2c', i * 21.33 + 9, y + 2.5, 3, 3); } rect('#2c2c2c', 108, 62, 8, 8); });
    cell(2, () => { rect('#e0e0e0', 0, 0, 128, 128); for (const x of [7, 68]) { rect('#36444b', x, 7, 53, 72); rect('#e0e0e0', x + 25, 7, 3, 72); rect('#e0e0e0', x, 42, 53, 3); rect('#8c8c8c', x, 88, 53, 33); rect('#cccccc', x + 5, 92, 43, 25); } rect('#444', 63, 0, 2.4, 128); rect('#e9c46a', 57, 78, 4.4, 8); });
    cell(3, () => { rect('#d4d4d4', 0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { rect('#8a8a8a', i * 32 + 3, j * 32 + 3, 26, 26); rect('#c2c2c2', i * 32 + 6, j * 32 + 6, 20, 20); rect('#444', i * 32 + 14, j * 32 + 14, 4, 4); } rect('#333', 63, 0, 2.6, 128); }); take(L.DOOR); yield;
    // 25 shop fronts, 2 x 2: goods behind glass, under a lit ceiling. Alpha: how much of it glows.
    const HUES = [['#e9b45c', '#d98a4a', '#f3dcb0', '#b8663a'], ['#c9546a', '#e8a0b0', '#7fae6a', '#f2d16b'], ['#4f8fa8', '#f2f0e6', '#d8a04a', '#2f5f7f'], ['#8a3b3b', '#d8c08a', '#4f6b3f', '#e8e0cc']];
    masked(L.SHOP, () => { for (let i = 0; i < 4; i++) cell(i, () => {
        const G = g.createLinearGradient(0, 0, 0, 128); G.addColorStop(0, '#ffe9c2'); G.addColorStop(0.5, '#caa777'); G.addColorStop(1, '#5a4230'); g.fillStyle = G; g.fillRect(0, 0, 128, 128);
        for (const [y, h] of [[24, 18], [48, 18], [72, 20], [99, 22]]) { rect('#6a4a32', 6, y + h, 116, 3); let x = 9; while (x < 114) { const w = 5 + rnd() * 10, q = h * (0.45 + rnd() * 0.5), H = HUES[i][Math.floor(rnd() * 4)]; g.fillStyle = H; if (rnd() < 0.4) { g.beginPath(); g.ellipse(x + w / 2, y + h - q / 2, w / 2, q / 2, 0, 0, TAU); g.fill(); } else g.fillRect(x, y + h - q, w, q); rect('rgba(255,255,255,.22)', x + 1, y + h - q + 1, 1.6, q * 0.7); x += w + 1.5; } }
        for (const x of [30, 64, 98]) { rect('#4a3a2a', x - 0.6, 0, 1.2, 12); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(x, 14, 4.4, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(210,232,240,.16)'; g.beginPath(); g.moveTo(0, 90); g.lineTo(70, 0); g.lineTo(104, 0); g.lineTo(0, 128); g.fill();
        rect('#efe6d2', 0, 0, 128, 4); rect('#efe6d2', 0, 0, 4, 128); rect('#efe6d2', 124, 0, 4, 128); rect('#efe6d2', 0, 122, 128, 6); rect('#efe6d2', 62.4, 0, 3.2, 128);
    }); }, () => { rect('#b4b4b4', 0, 0, 256, 256); for (let i = 0; i < 4; i++) cell(i, () => { rect('#111', 0, 0, 128, 4); rect('#111', 0, 0, 4, 128); rect('#111', 124, 0, 4, 128); rect('#111', 0, 122, 128, 6); rect('#111', 62.4, 0, 3.2, 128); }); }); yield;
    // 27 awning cloth: eight stripes. Alpha: the coloured ones.
    masked(L.CLOTH, () => { rect('#f6f1e6', 0, 0, 256, 256); speck(1400, 200, 250, 0.2, 2); }, () => { for (let i = 0; i < 8; i += 2) rect('#fff', i * 32, 0, 32, 256); }); yield;
    // 28 marble in courses of blocks
    fill('#ece8df'); blot(30, 14, 50, '255,255,255', 0.5); blot(22, 12, 40, '176,170,160', 0.24); g.strokeStyle = 'rgba(120,118,116,.26)'; for (let i = 0; i < 22; i++) { let x = rnd() * 256, y = rnd() * 256; g.lineWidth = 0.6 + rnd(); g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 5; q++) { x += 8 + rnd() * 16; y += rnd() * 18 - 7; g.lineTo(x, y); } g.stroke(); } for (let j = 0; j < 4; j++) { rect('rgba(96,90,84,.42)', 0, j * 64, 256, 1.6); for (let i = 0; i < 2; i++) rect('rgba(96,90,84,.42)', i * 128 + (j % 2) * 64, j * 64, 1.6, 64); } take(L.MARBLE); yield;
    // 29 bougainvillea
    fill('#3d6b32'); for (let i = 0; i < 900; i++) { const v = rnd(); g.fillStyle = `rgb(${48 + v * 50 | 0},${92 + v * 60 | 0},${38 + v * 26 | 0})`; const a = rnd() * 3; wrap(rnd() * 256, rnd() * 256, 6, (x, y) => { g.beginPath(); g.ellipse(x, y, 5.4, 2.6, a, 0, TAU); g.fill(); }); } for (let i = 0; i < 1050; i++) { const v = rnd(); g.fillStyle = `rgb(${196 + v * 56 | 0},${34 + v * 62 | 0},${112 + v * 62 | 0})`; const a = rnd() * 3; wrap(rnd() * 256, rnd() * 256, 7, (x, y) => { g.beginPath(); g.ellipse(x, y, 5.6, 4, a, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,226,240,.5)'; g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6); g.fillStyle = `rgb(${196 + v * 56 | 0},${34 + v * 62 | 0},${112 + v * 62 | 0})`; }); } take(L.BLOSSOM); yield;
    // 30 needles: a dense spray of cypress and pine, cut out
    fill(null); for (let i = 0; i < 1500; i++) { const a = rnd() * TAU, r = 120 * Math.sqrt(rnd()), x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a), v = rnd(), t = Math.atan2(y - 150, x - 128) + rnd() * 1.4 - 0.7, l = 9 + rnd() * 9; g.strokeStyle = `rgb(${30 + v * 44 | 0},${66 + v * 54 | 0},${30 + v * 28 | 0})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } take(L.NEEDLE); bleed(L.NEEDLE, 46, 86, 40); yield;
    // 31 dry grass, herbs and stones between the terraces
    fill('#b3ae70'); blot(40, 14, 46, '132,152,84', 0.50); blot(26, 12, 40, '206,188,136', 0.45); for (let i = 0; i < 3600; i++) { const v = rnd(), x = rnd() * 256, y = rnd() * 256; g.strokeStyle = rnd() < 0.55 ? `rgba(${126 + v * 60 | 0},${146 + v * 50 | 0},${78 + v * 34 | 0},.5)` : `rgba(${176 + v * 50 | 0},${158 + v * 44 | 0},${98 + v * 40 | 0},.45)`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 4 - 2, y - 2 - rnd() * 5); g.stroke(); } for (let i = 0; i < 60; i++) { const v = rnd(); g.fillStyle = `rgba(${190 + v * 30 | 0},${176 + v * 30 | 0},${146 + v * 30 | 0},.8)`; wrap(rnd() * 256, rnd() * 256, 6, (x, y) => { g.beginPath(); g.ellipse(x, y, 1.5 + v * 3, 1.2 + v * 2, v * 3, 0, TAU); g.fill(); }); } take(L.SCRUB); yield;
    return data;
}
