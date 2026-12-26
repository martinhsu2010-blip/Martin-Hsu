// T-046: the pictures of the port, painted in code (worker or main thread): five textures in all. Rows run downwards
// (flipY is off). All company names are invented.
import { random, TAU } from './geo.js';
import { PAINT_AT, POOLS } from './plan.js';
import { furniture } from './roads.js';

const canvas = (w, h) => { const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: false })]; };
const FONT = 'Arial, "Liberation Sans", Roboto, sans-serif', HAN = '"PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", "WenQuanYi Zen Hei", sans-serif';
export const LIVERIES = [['#a8392a', '#f4eee2', 'HALYARD', 'HLY'], ['#1f4f86', '#f2f4f5', 'NORDHAV', 'NDH'], ['#2f6e4f', '#efe9d6', 'VESTAGREEN', 'VGR'], ['#d8d5cb', '#b5342a', 'KOMOREBI LINE', 'KMR'], ['#d9822b', '#1d2733', 'SOLMARA', 'SLM'], ['#6b2c3b', '#f0d9a6', 'CASSOWARY', 'CSW'], ['#4d5a63', '#dfe4e6', 'GREYLAG', 'GRL'], ['#2a8a98', '#f7f7f2', 'PELICANE', 'PLC']];
// The parts of a container in the sheet, in 1/2048 of its width: long side, doors, front end, roof.
export const SKIN = { side: [0, 1080], door: [1088, 1344], end: [1352, 1608], roof: [1616, 2040] };

// 1. Eight liveries, one row each.
export function* containers(size) {
    const [c, g] = canvas(size, size), k = size / 2048, rnd = random(11), R = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)]; g.scale(k, k);
    for (let r = 0; r < 8; r++) {
        const [bg, fg, name, code] = LIVERIES[r], y = r * 256, number = 300000 + r * 71317;
        g.save(); g.beginPath(); g.rect(0, y, 2048, 256); g.clip(); g.fillStyle = bg; g.fillRect(0, y, 2048, 256);
        for (const [x0, w, n] of [[0, 1080, 44], [1352, 256, 9], [1616, 424, 26]]) for (let i = 0; i < n; i++) { const x = x0 + i * w / n, p = w / n; g.fillStyle = 'rgba(0,0,0,.17)'; g.fillRect(x, y, p * 0.22, 256); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + p * 0.36, y, p * 0.36, 256); }
        // Sun-bleached and patched panels.
        for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${R(0.02, 0.07)})`; g.fillRect(R(0, 1500), y, R(40, 260), 256); }
        g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `${r % 3 === 1 ? 'italic ' : ''}bold ${name.length > 9 ? 92 : 116}px ${FONT}`; g.fillText(name, 90, y + 138, 820);
        if (r % 2) { g.beginPath(); g.arc(980, y + 160, 38, 0, TAU); g.lineWidth = 12; g.strokeStyle = fg; g.stroke(); } else { g.fillRect(948, y + 128, 70, 13); g.fillRect(948, y + 152, 70, 13); g.fillRect(948, y + 176, 44, 13); }
        g.font = `bold 26px ${FONT}`; g.textAlign = 'right'; g.fillText(`${code}U ${number} ${r}`, 1050, y + 34); g.textAlign = 'center'; g.fillText(`${code}U ${number}`, 1480, y + 40, 220);
        // Doors: two leaves, their panels, the plate of data and a yellow label.
        g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(1214, y + 4, 4, 248); for (const x of [1092, 1338]) g.fillRect(x, y + 4, 3, 248);
        for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(1096, y + i * 64, 242, 6); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(1096, y + i * 64 + 6, 242, 4); }
        g.fillStyle = fg; g.textAlign = 'left'; g.font = `bold 19px ${FONT}`; g.fillText(`${code}U ${number}`, 1226, y + 36, 108); g.font = `12px ${FONT}`; ['MAX GROSS 30480 KG', 'TARE 3780 KG', 'NET 26700 KG', 'CU CAP 76.4 CUM'].forEach((t, i) => g.fillText(t, 1226, y + 66 + i * 17, 108));
        g.fillStyle = '#d9b02a'; g.fillRect(1100, y + 150, 24, 26); g.fillStyle = '#1c1c1c'; g.fillRect(1109, y + 156, 6, 14); g.fillStyle = 'rgba(235,232,220,.85)'; g.fillRect(1138, y + 200, 32, 24);
        // Rust from the top edge, scuffs along the bottom, dents.
        for (let i = 0; i < 95; i++) { const x = R(0, 1610), l = R(10, 90), top = rnd() < 0.6, q = g.createLinearGradient(0, top ? y : y + 256, 0, top ? y + l : y + 256 - l * 0.6); q.addColorStop(0, `rgba(82,38,16,${R(0.25, 0.75)})`); q.addColorStop(1, 'rgba(82,38,16,0)'); g.fillStyle = q; g.fillRect(x, top ? y : y + 256 - l, R(2, 9), l); }
        for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${pick(['70,34,16', '40,40,40', '225,220,210'])},${R(0.15, 0.5)})`; g.fillRect(R(0, 1600), y + R(20, 246), R(4, 40), R(1, 5)); }
        for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(80,38,18,${R(0.15, 0.5)})`; g.beginPath(); g.ellipse(R(1616, 2040), y + R(0, 256), R(5, 40), R(3, 18), 0, 0, TAU); g.fill(); }
        g.restore(); yield;
    }
    return c;
}

// 2. The relief of the same skin: corrugated steel, door panels. One row serves all liveries.
export function* relief(size) {
    const w = size, h = 128, [c, g] = canvas(w, h), k = w / 2048, H = new Float32Array(w * h).fill(0.5);
    const wave = t => t < 0.22 ? 0 : t < 0.36 ? (t - 0.22) / 0.14 : t < 0.72 ? 1 : t < 0.86 ? 1 - (t - 0.72) / 0.14 : 0;
    for (const [x0, len, n] of [[0, 1080, 44], [1352, 256, 9], [1616, 424, 26]]) for (let x = Math.ceil(x0 * k); x < (x0 + len) * k; x++) { const v = wave((x / k - x0) / len * n % 1); for (let y = 0; y < h; y++) H[y * w + x] = v; }
    for (let x = Math.ceil(1088 * k); x < 1344 * k; x++) for (let y = 0; y < h; y++) { const u = x / k, t = y / h * 4 % 1; H[y * w + x] = Math.abs(u - 1216) < 4 || u < 1096 || u > 1336 ? 0 : t < 0.1 || t > 0.94 ? 0.35 : 0.75; }
    yield; const im = g.createImageData(w, h), D = im.data, s = 2.6 * k;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H[y * w + (x + w - 1) % w] - H[y * w + (x + 1) % w]) * s, dy = (H[(y + h - 1) % h * w + x] - H[(y + 1) % h * w + x]) * 0.9, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; D[i] = (dx / l * 0.5 + 0.5) * 255; D[i + 1] = (dy / l * 0.5 + 0.5) * 255; D[i + 2] = (1 / l * 0.5 + 0.5) * 255; D[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
}

// 3. Signs and letters, on a sheet of 1024. The table is fixed, so that geometry and picture agree without waiting.
const SHEET = 1024, cells = []; export const SIGN = {}; {
    let y = 0; const put = (id, w, h, bg, fg, text, px, sub) => { cells.push([id, 0, y, w, h, bg, fg, text, px, sub]); SIGN[id] = [0.5 / SHEET, (y + 0.5) / SHEET, (w - 0.5) / SHEET, (y + h - 0.5) / SHEET]; y += h + 4; };
    const row = (list, h) => { let x = 0; for (const [id, w, bg, fg, text, px, sub] of list) { cells.push([id, x, y, w, h, bg, fg, text, px, sub]); SIGN[id] = [(x + 0.5) / SHEET, (y + 0.5) / SHEET, (x + w - 0.5) / SHEET, (y + h - 0.5) / SHEET]; x += w + 4; } y += h + 4; };
    put('port', 1024, 88, '#c23a22', '#ffffff', 'NORTH  COAST  TERMINAL', 64);
    put('gate', 1024, 150, '#17384c', '#ffffff', '北岸貨櫃港', 84, 'NORTH COAST CONTAINER TERMINAL');
    put('hull', 1024, 150, null, '#eeeae0', 'N O R D H A V', 138);
    put('ship', 1024, 100, null, '#eeeae0', 'SKUA EXPRESS', 92);
    row([1, 2, 3, 4].map(i => ['q' + i, 250, '#f3f1ea', '#1d2a36', 'NC 0' + i, 62]), 80);
    row([['swl', 330, '#e0b02c', '#15181c', '40 t  SWL', 58], ['yard', 330, '#e0b02c', '#15181c', '35 t  SWL', 58], ['tug', 340, null, '#f2efe6', 'PETREL', 72]], 76);
    row([['home', 330, null, '#eeeae0', 'NORTH COAST', 44], ['slow', 160, '#f4f3ee', '#1a1c1e', '20', 78], ['stop', 330, '#f4f3ee', '#b3261e', '登記 CHECK-IN', 38], ['out', 180, '#1c6b43', '#ffffff', '出口 EXIT', 34]], 86);
    row(['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'].map(t => [t, 59, '#1f2a33', '#f2c230', t, 40]), 60);
    put('draught', 40, 180, null, '#eeeae0', '', 0); y -= 184;
    // Names on the direction boards; stage 2 uses the last three.
    const B = (id, x, dy, han, en) => { cells.push(['to-' + id, x, y + dy, 270, 89, '#0d5b3a', '#f2f4ee', han, 46, en]); SIGN['to-' + id] = [(x + 0.5) / SHEET, (y + dy + 0.5) / SHEET, (x + 269.5) / SHEET, (y + dy + 88.5) / SHEET]; };
    B('port', 48, 0, '貨櫃港', 'Container Port'); B('tokyo', 324, 0, '東京城', 'Tokyo City'); B('store', 600, 0, '倉庫區', 'Warehouses'); B('fish', 48, 93, '漁港', 'Fishing Harbour'); B('yard', 324, 93, '造船廠', 'Shipyard');
    cells.push(['halt', 600, y + 93, 88, 88, '#b3202a', '#ffffff', '停', 62]); SIGN.halt = [600.5 / SHEET, (y + 93.5) / SHEET, 687.5 / SHEET, (y + 180.5) / SHEET];
}
export function* signs() {
    const [c, g] = canvas(SHEET, SHEET); g.textAlign = 'center'; g.textBaseline = 'middle';
    // Without a plate the cell holds letters only, white on black: the shader lays them on the paint behind.
    for (const [id, x, y, w, h, bg, ink, text, px, sub] of cells) {
        const fg = bg ? ink : '#fff'; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = bg || '#000'; g.fillRect(x, y, w, h);
        g.fillStyle = fg; const han = /[\u4e00-\u9fff]/.test(text); g.font = `bold ${px}px ${han ? HAN : FONT}`;
        if (id === 'draught') { g.font = `bold 20px ${FONT}`; for (let m = 0; m < 8; m++) g.fillText(String(m + 6), x + w / 2, y + h - 12 - m * 22); }
        else if (id === 'slow') { g.beginPath(); g.arc(x + w / 2, y + h / 2, 38, 0, TAU); g.lineWidth = 9; g.strokeStyle = '#c22a1e'; g.stroke(); g.font = `bold 44px ${FONT}`; g.fillText(text, x + w / 2, y + h / 2 + 2); }
        else g.fillText(text, x + w / 2, y + h * (sub ? 0.36 : 0.53), w - 12);
        if (sub) { g.font = `bold ${id === 'gate' ? 42 : 27}px ${FONT}`; g.fillText(sub, x + w / 2, y + h * 0.79, w - 24); }
        g.restore();
    }
    yield; return c;
}

// 4. Noise, 512, tiling: red cloudy, green the grain and cracks of asphalt, blue fine clouds.
export function* noise() {
    const n = 512, [c, g] = canvas(n, n), im = g.createImageData(n, n), D = im.data, F = new Float32Array(n * n), rnd = random(5);
    const cloud = function* (cells, seed, ch) {
        F.fill(0); let w = 0.5, f = cells;
        for (let o = 0; o < 5; o++) {
            const L = new Float32Array(f * f), q = random(seed * 97 + o); for (let i = 0; i < L.length; i++) L[i] = q();
            for (let y = 0; y < n; y++) { const v = y / n * f, j = Math.floor(v), b = v - j, sq = b * b * (3 - 2 * b), r0 = j % f * f, r1 = (j + 1) % f * f; for (let x = 0; x < n; x++) { const u = x / n * f, i = Math.floor(u), a = u - i, sp = a * a * (3 - 2 * a), i1 = (i + 1) % f; F[y * n + x] += w * ((L[r0 + i] * (1 - sp) + L[r0 + i1] * sp) * (1 - sq) + (L[r1 + i] * (1 - sp) + L[r1 + i1] * sp) * sq); } if (y % 64 === 63) yield; }
            w /= 2; f *= 2;
        }
        for (let i = 0; i < F.length; i++) D[i * 4 + ch] = F[i] * 255;
    };
    yield* cloud(6, 1, 0); yield* cloud(16, 7, 2);
    for (let i = 0; i < n * n; i++) D[i * 4 + 3] = 255;
    // Grain and cracks are painted, then moved into the green channel.
    const [, a] = canvas(n, n); a.fillStyle = '#808080'; a.fillRect(0, 0, n, n);
    for (let i = 0; i < 26000; i++) { const v = Math.floor(80 + 110 * rnd()); a.fillStyle = `rgba(${v},${v},${v},.45)`; a.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.3, 1 + rnd() * 1.3); if (i % 6000 === 0) yield; }
    a.strokeStyle = 'rgba(25,25,25,.55)'; for (let i = 0; i < 6; i++) { a.lineWidth = 0.5 + rnd() * 0.7; let x = rnd() * n, y = rnd() * n; a.beginPath(); a.moveTo(x, y); for (let k = 0; k < 14; k++) a.lineTo(x += (rnd() - 0.5) * 56, y += (rnd() - 0.5) * 56); a.stroke(); }
    const G = a.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) D[i * 4 + 1] = G[i * 4];
    yield; g.putImageData(im, 0, 0); return c;
}

// 5. The light of all lamps on the ground, a map of the area.
export function* light(size) {
    const w = size, h = size / 4, [c, g] = canvas(w, h), [x0, z0, W, D] = PAINT_AT; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    for (const [x, z, r, col, a] of [...POOLS(), ...furniture().lamps.map(p => [p.x + Math.sin(p.ry) * 2.5, p.z + Math.cos(p.ry) * 2.5, 21, '255,206,140', 0.6])]) {
        const X = (x - x0) / W * w, Y = (z - z0) / D * h, q = r / W * w; g.save(); g.translate(X, Y); g.scale(1, h / D / (w / W)); const p = g.createRadialGradient(0, 0, 0, 0, 0, q);
        p.addColorStop(0, `rgba(${col},${a})`); p.addColorStop(0.35, `rgba(${col},${a * 0.55})`); p.addColorStop(1, `rgba(${col},0)`); g.fillStyle = p; g.fillRect(-q, -q, 2 * q, 2 * q); g.restore();
    }
    yield; return c;
}
