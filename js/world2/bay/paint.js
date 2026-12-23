// T-035-1: the texture of the bay city: one array of 16 layers (as many pixels as one 1024 x 1024 atlas),
// painted in slices. Facades need none of it; it holds ground, plants, signs and the noise of the water.
import { random } from './plan.js';

export const SHOPS = ['AZUR', 'PEARL & CO', 'CAFE MIRA', 'TIDE', 'SOLENNE', 'LUMEN', 'MARISOL', 'NORTE', 'KAI BAR', 'CORAL', 'VELA', 'ORO', 'GELATO', 'DUNE', 'OPAL', 'ATLAS'];
const TAU = Math.PI * 2, N = 16;

export function* paintLayers(size) {
    const data = new Uint8Array(size * size * 4 * N), c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'), k = size / 256;
    c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true }), rnd = random(4711);
    const take = i => { data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); };
    // Clear pixels take the mean colour, or the small mip levels of a cut-out go dark.
    const bleed = (i, r, v, b) => { for (let o = i * size * size * 4, e = o + size * size * 4; o < e; o += 4) if (data[o + 3] < 8) { data[o] = r; data[o + 1] = v; data[o + 2] = b; } };
    const fill = s => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, size, size); g.setTransform(k, 0, 0, k, 0, 0); if (s) { g.fillStyle = s; g.fillRect(0, 0, 256, 256); } };
    const speck = (n, lo, hi, a, s = 2) => { for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; const q = 1 + rnd() * s; g.fillRect(rnd() * 256, rnd() * 256, q, q); } };
    const wrap = (x, y, r, f) => { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) if (x + a > -r && x + a < 256 + r && y + b > -r && y + b < 256 + r) f(x + a, y + b); };
    // 0 plaster
    fill('#f2f2f0'); speck(1500, 215, 255, 0.35, 3); take(0); yield;
    // 1 asphalt
    fill('#5d6066'); speck(3600, 60, 130, 0.35, 1.6); speck(260, 140, 190, 0.4, 1); g.strokeStyle = 'rgba(35,37,40,.25)'; for (let i = 0; i < 6; i++) { let x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += rnd() * 26 - 13; y += rnd() * 26; g.lineTo(x, y); } g.stroke(); } take(1); yield;
    // 2 paving: long slabs laid in courses
    fill('#cfc6b4');
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = (i * 64 + (j % 2) * 32) % 256, v = 200 + rnd() * 30 | 0; for (const dx of [0, -256]) { g.fillStyle = `rgb(${v + 6},${v - 2},${v - 20})`; g.fillRect(x + dx + 0.8, j * 32 + 0.8, 62.4, 30.4); } }
    speck(1500, 150, 240, 0.18, 2); take(2); yield;
    // 3 plaza: fans of light and warm stone
    fill('#e2d9c6');
    for (let j = 0; j <= 8; j++) for (let i = -1; i <= 4; i++) for (let r = 5; r > 0; r--) { g.beginPath(); g.arc(i * 64 + (j % 2) * 32 + 32, j * 32 + 32, r * 7.2, Math.PI, 0); g.closePath(); g.fillStyle = r % 2 ? '#ded4bf' : '#bfa98a'; g.fill(); }
    speck(1500, 150, 250, 0.16, 2); take(3); yield;
    // 4 sand
    fill('#e6d5ac'); speck(4200, 170, 250, 0.28, 1.6); for (let i = 0; i < 60; i++) { const x = rnd() * 256, y = rnd() * 256; wrap(x, y, 30, (a, b) => { g.strokeStyle = 'rgba(190,165,115,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a - 16, b); g.quadraticCurveTo(a, b + 7, a + 16, b); g.stroke(); }); } take(4); yield;
    // 5 grass
    fill('#5f8f3c'); for (let i = 0; i < 5200; i++) { const v = rnd(), x = rnd() * 256, y = rnd() * 256; g.strokeStyle = `rgba(${60 + v * 70 | 0},${110 + v * 70 | 0},${35 + v * 40 | 0},.5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 3 - 1.5, y - 2 - rnd() * 4); g.stroke(); } take(5); yield;
    // 6 flowers over leaves
    fill('#3f6f33'); for (let i = 0; i < 1500; i++) { const x = rnd() * 256, y = rnd() * 256, v = rnd(); g.fillStyle = `rgb(${45 + v * 50 | 0},${95 + v * 60 | 0},${40 + v * 25 | 0})`; wrap(x, y, 6, (a, b) => { g.beginPath(); g.ellipse(a, b, 5, 2.4, rnd() * 3, 0, TAU); g.fill(); }); }
    for (let i = 0; i < 330; i++) { const x = rnd() * 256, y = rnd() * 256, h = ['#e4568a', '#f4a3c0', '#fff2df', '#f2b43c', '#d8486a'][Math.floor(rnd() * 5)]; wrap(x, y, 5, (a, b) => { g.fillStyle = h; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(a + 2.6 * Math.cos(q * TAU / 5), b + 2.6 * Math.sin(q * TAU / 5), 2.1, 0, TAU); g.fill(); } g.fillStyle = '#ffe9a0'; g.fillRect(a - 1, b - 1, 2, 2); }); } take(6); yield;
    // 7 palm frond: x along the rib, narrow pointed leaflets swept forward on both sides, daylight between them
    fill(null);
    for (const q of [1, -1]) for (let i = 0; i < 44; i++) {
        const t = i / 43, x = 8 + t * 226, l = 118 * Math.min(1, 0.42 + t * 1.9) * (t > 0.62 ? 1 - (t - 0.62) * 1.75 : 1) * (0.88 + 0.16 * rnd()), sweep = 0.62 + 0.75 * t + 0.10 * rnd(), v = rnd() * 44, w = 2.7;
        const ex = Math.min(253, x + l * sweep * 0.72), ey = 128 + q * l * Math.max(0.35, 1 - 0.42 * t), mx = x + (ex - x) * 0.42, my = 128 + q * Math.abs(ey - 128) * 0.56;
        g.fillStyle = `rgb(${66 + v | 0},${116 + v | 0},${46 + v * 0.55 | 0})`; g.beginPath(); g.moveTo(x - w, 128); g.quadraticCurveTo(mx - w * 1.2, my, ex, ey); g.quadraticCurveTo(mx + w * 1.2, my, x + w, 128); g.closePath(); g.fill();
    }
    g.strokeStyle = '#a3a35f'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 128); g.lineTo(236, 128); g.stroke(); take(7); bleed(7, 84, 134, 58); yield;
    // 8 leaves of the shade trees
    fill(null); for (let i = 0; i < 560; i++) { const a = rnd() * TAU, r = 116 * Math.sqrt(rnd()), x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a), v = rnd(); g.fillStyle = `rgb(${58 + v * 62 | 0},${104 + v * 60 | 0},${40 + v * 32 | 0})`; g.beginPath(); g.ellipse(x, y, 9 + 4 * rnd(), 4.4, rnd() * 3.1, 0, TAU); g.fill(); } take(8); bleed(8, 84, 130, 54); yield;
    // 9 timber deck
    fill('#a9825a'); for (let j = 0; j < 12; j++) { const v = rnd() * 34 - 17; g.fillStyle = `rgb(${172 + v | 0},${132 + v | 0},${92 + v | 0})`; g.fillRect(0, j * 21.33 + 1.2, 256, 19); for (let q = 0; q < 14; q++) { g.fillStyle = 'rgba(90,60,35,.12)'; g.fillRect(rnd() * 256, j * 21.33 + rnd() * 19, 20 + rnd() * 60, 1); } } take(9); yield;
    // 10 pool mosaic
    fill('#bfe0de'); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const v = rnd(); g.fillStyle = `rgb(${96 + v * 84 | 0},${176 + v * 48 | 0},${184 + v * 44 | 0})`; g.fillRect(i * 8 + 0.6, j * 8 + 0.6, 6.8, 6.8); } take(10); yield;
    // 11 stone blocks of the quays
    fill('#8f877a'); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = (i * 64 + (j * 23) % 64) % 256, v = 178 + rnd() * 40 | 0; for (const dx of [0, -256]) { g.fillStyle = `rgb(${v + 8},${v},${v - 16})`; g.fillRect(x + dx + 1.4, j * 32 + 1.4, 61, 29); } } speck(2200, 110, 235, 0.2, 2.4); take(11); yield;
    // 12 gravel roof
    fill('#b8b4aa'); speck(5200, 130, 225, 0.45, 2.4); take(12); yield;
    // 13 bark: rings of a palm trunk
    fill('#a08a6c'); for (let j = 0; j < 16; j++) { g.fillStyle = 'rgba(70,52,34,.55)'; g.fillRect(0, j * 16, 256, 3); g.fillStyle = 'rgba(214,190,150,.4)'; g.fillRect(0, j * 16 + 4, 256, 3); } for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(70,52,34,.2)'; g.fillRect(rnd() * 256, rnd() * 256, 2, 5 + rnd() * 9); } take(13); yield;
    // 14 shop signs, 2 x 8
    fill(null); g.textAlign = 'center'; g.textBaseline = 'middle';
    SHOPS.forEach((s, i) => { g.fillStyle = ['#fff3d8', '#ffffff', '#ffd9a0', '#d6f4ff'][i % 4]; g.font = `${i % 3 === 1 ? 'italic ' : ''}700 21px ${i % 2 ? 'Georgia, serif' : 'Arial, sans-serif'}`; g.fillText(s, 64 + (i % 2) * 128, 17 + (i >> 1) * 32, 116); }); take(14); yield;
    // 15 noise that tiles: slope x, slope z, height, foam cells. A sum of waves with whole periods.
    const px = new Uint8Array(size * size * 4), m = size - 1, sin = Float32Array.from({ length: size }, (_, i) => Math.sin(i / size * TAU)), at = i => sin[i & m], q4 = size >> 2, acc = [0, 1, 2].map(() => new Float32Array(size * size)), waves = [];
    for (let i = 0; i < 34; i++) { const a = rnd() * TAU, l = 2.4 * Math.pow(11, Math.pow(rnd(), 1.15)), x = Math.round(l * Math.cos(a)), z = Math.round(l * Math.sin(a)), r = Math.hypot(x, z); if (r > 1.5) waves.push([x, z, Math.floor(rnd() * size), Math.pow(r, -1.35)]); }
    for (let j = 0; j < size; j++) {
        for (const [x, z, p, a] of waves) for (let i = 0, o = j * size; i < size; i++, o++) { const f = x * i + z * j + p, s = at(f) * a, d = at(f + q4) * a; acc[0][o] += x * d; acc[1][o] += z * d; acc[2][o] += s; }
        if (j % 10 === 9) yield;
    }
    for (let q = 0; q < 3; q++) { let s = 0; for (const v of acc[q]) s += v * v; const f = 127 / (3 * Math.sqrt(s / (size * size))); for (let i = 0; i < size * size; i++) px[i * 4 + q] = Math.max(0, Math.min(255, 127.5 + acc[q][i] * f)); yield; }
    // Foam: distance to the nearest of a jittered grid of points.
    const n = 12, P = Array.from({ length: n * n }, (_, i) => [(i % n + rnd()) / n * size, (Math.floor(i / n) + rnd()) / n * size]);
    for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
            const ci = Math.floor(i / size * n), cj = Math.floor(j / size * n); let a = 1e9, b = 1e9;
            for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const w = P[(cj + v + n) % n * n + (ci + u + n) % n]; let dx = Math.abs(w[0] - i), dz = Math.abs(w[1] - j); if (dx > size / 2) dx = size - dx; if (dz > size / 2) dz = size - dz; const d = dx * dx + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
            px[(j * size + i) * 4 + 3] = Math.max(0, 255 - (Math.sqrt(b) - Math.sqrt(a)) / size * n * 300);
        }
        if (j % 16 === 15) yield;
    }
    data.set(px, 15 * size * size * 4);
    return data;
}
