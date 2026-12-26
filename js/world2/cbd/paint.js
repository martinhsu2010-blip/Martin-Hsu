// T-032 L3a-1: the one texture of downtown, painted at build time: an array of 32 layers of 256 px (128 px on
// PHONE_LOW), i.e. two atlases of 1024 x 1024 (512 x 512) texels behind one sampler. Layers 0-15 walls, windows,
// signs; 16-31 (L3a-3) gardens, fences, billboards, vertical signs. Each layer repeats by itself, so
// brick, paving and window walls tile without seams. RGB = albedo (walls near-white: the facade
// colour multiplies them), alpha = mask (window layers: glass 1, spandrel 0.5; signs: lit letters;
// leaves: cut-out). A generator: one yield per canvas so that a build slice stays short.
import { LAYER, SIGNS } from './plan.js';
import { paintShops } from '../shops.js';

export const SIGN_NAMES = SIGNS;
// Billboards (4 : 2) and vertical signs (1 : 4). All names are invented.
export const AD_NAMES = [['FIZZLO', 'the loud lemonade', '#ffe14a', '#d6263c'], ['AERO PALMA', 'islands every hour', '#ffffff', '#1c6fb4'], ['NIMBULO', 'sleep on a cloud', '#20304c', '#a9d8ee'], ['RADIO MAREA', '94.6  all night long', '#ff5fa8', '#1b1236'],
    ['NEON HEARTS', 'the musical', '#ffd76a', '#7a1238'], ['TORTUGA WATCHES', 'take your time', '#d8f3dc', '#12372a'], ['CASA BRILLO', 'coffee, twice', '#ffe9c9', '#4a2413'], ['VIVA MARACUJA', 'ice cream', '#3a1a4a', '#ffb347']];
export const TALL_NAMES = ['AURELIA', 'ORPHION', 'HOTEL', 'JAZZ', 'DINER', 'RADIO', 'BOWLING', 'PALACE'];
const LAYERS = 34;   // 32 and 33 (T-036): the rooms of the shops

export function* paintLayers(size, more = null) {
    const S = 256, k = size / S;
    const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, 0, 0); return g; };
    const rgb = make(), mask = make(), data = new Uint8Array(size * size * 4 * (LAYERS + (more ? more.layers : 0)));
    let seed = 7;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const fill = (g, c, x = 0, y = 0, w = S, h = S) => { g.fillStyle = typeof c === 'number' ? `rgb(${c},${c},${c})` : c; g.fillRect(x, y, w, h); };
    const speck = (n, base, amp, s = 2) => { for (let i = 0; i < n; i++) { const v = Math.round(base + (rand() - 0.5) * amp); fill(rgb, `rgba(${v},${v},${v},0.5)`, rand() * S, rand() * S, 1 + rand() * s, 1 + rand() * s); } };
    // Rows bottom-up: texture v grows upwards, canvas y downwards.
    // A generator of its own: the readback, then the rows in two halves (short build steps).
    function* store(layer) {
        yield;
        const a = rgb.getImageData(0, 0, size, size).data;
        yield;
        const m = mask.getImageData(0, 0, size, size).data, at = layer * size * size * 4;
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const p = at + ((size - 1 - y) * size + x) * 4, q = (y * size + x) * 4;
                data[p] = a[q]; data[p + 1] = a[q + 1]; data[p + 2] = a[q + 2]; data[p + 3] = m[q];
            }
            if (y === size >> 1) yield;
        }
        yield;
    }

    // Brick, running bond: 2.4 m per tile.
    fill(mask, 255); fill(rgb, 196);
    for (let r = 0; r < 30; r++) for (let c = -1; c < 10; c++) { const v = 218 + Math.floor(rand() * 34); fill(rgb, `rgb(${v},${v - 3},${v - 6})`, c * 25.6 + (r % 2) * 12.8 + 0.8, r * S / 30 + 0.8, 24, S / 30 - 1.6); }
    yield* store(LAYER.BRICK);
    // Ashlar: 1.2 x 0.6 m blocks, 3.6 m per tile.
    fill(rgb, 232);
    for (let r = 0; r < 6; r++) for (let c = -1; c < 3; c++) {
        const v = 226 + Math.floor(rand() * 16), x = c * S / 3 + (r % 2) * S / 6, y = r * S / 6;
        fill(rgb, v, x, y, S / 3, S / 6); fill(rgb, 250, x + 1, y + 2, S / 3 - 3, 1.5); fill(rgb, 168, x, y, S / 3, 2); fill(rgb, 176, x, y, 2, S / 6);
    }
    yield; speck(700, 226, 40); yield* store(LAYER.ASHLAR);
    fill(rgb, 236); for (let i = 0; i < 4; i++) { speck(550, 232, 34, 5); yield; } yield* store(LAYER.STUCCO);
    // Polished granite panels, 3 m per tile.
    fill(rgb, 222); for (let i = 0; i < 4; i++) { speck(650, 214, 90, 2); yield; }
    for (let r = 0; r < 3; r++) fill(rgb, 120, 0, r * S / 3, S, 2); for (let c = 0; c < 2; c++) fill(rgb, 120, c * S / 2, 0, 2, S);
    yield* store(LAYER.GRANITE);
    // Window walls, one kit bay (3.6 x 3.3 m) per tile, the openings of kit bays 0-2 (3-5 repeat them).
    const X = m => (m / 3.6 + 0.5) * S, Y = (m, h = 3.3) => S - m / h * S;
    const open = (x0, y0, x1, y1, h, frame, t, bars) => {
        const px = X(x0), py = Y(y1, h), w = X(x1) - px, d = Y(y0, h) - py, f = t / 3.6 * S;
        fill(rgb, 120, px - 3, py - 3, w + 6, d + 6); fill(rgb, frame, px, py, w, d);
        const gx = px + f, gy = py + f, gw = w - 2 * f, gd = d - 2 * f;
        fill(rgb, 'rgb(40,52,62)', gx, gy, gw, gd); fill(mask, 255, gx, gy, gw, gd);
        for (const [bx, by, bw, bh] of bars) { fill(rgb, frame, gx + bx * gw - (bh ? f / 3 : 0), gy + by * gd - (bw ? f / 3 : 0), bw ? gw : f / 1.5, bh ? gd : f / 1.5); fill(mask, 0, gx + bx * gw - (bh ? f / 3 : 0), gy + by * gd - (bw ? f / 3 : 0), bw ? gw : f / 1.5, bh ? gd : f / 1.5); }
    };
    const WINS = [[1, 0.8, 2.65, 'rgb(50,54,58)', [[0.5, 0, 0, 1]]], [1.2, 0.52, 2.8, 'rgb(232,230,222)', [[0.5, 0, 0, 1], [0, 0.3, 1, 0]]], [0.8, 0.94, 2.5, 'rgb(58,78,70)', [[0, 0.5, 1, 0]]]];
    for (let i = 0; i < 3; i++) {
        const [w, y0, y1, frame, bars] = WINS[i];
        fill(rgb, 230); speck(500, 226, 26, 3); fill(mask, 0);
        open(-w, y0, w, y1, 3.3, frame, 0.08, bars);
        fill(rgb, 246, X(-w - 0.09), Y(y0), X(w + 0.09) - X(-w - 0.09), 7); fill(rgb, 150, X(-w - 0.09), Y(y0) + 7, X(w + 0.09) - X(-w - 0.09), 3);
        yield* store(LAYER.WIN + i);
    }
    // Curtain wall panel 3 x 3.9 m: spandrel below, two panes, mullions.
    fill(rgb, 'rgb(150,156,160)'); fill(mask, 128);
    const sp = S * 0.95 / 3.9;
    fill(rgb, 'rgb(205,214,220)', 0, 0, S, S - sp); fill(mask, 255, 0, 0, S, S - sp);
    for (const x of [-3, S / 2 - 3, S - 3]) { fill(rgb, 92, x, 0, 6, S); fill(mask, 0, x, 0, 6, S); }
    for (const y of [-3, S - sp - 3, S - 3]) { fill(rgb, 92, 0, y, S, 6); fill(mask, 0, 0, y, S, 6); }
    yield* store(LAYER.CURTAIN);
    // Shopfront bay 3.6 x 4.5 m.
    fill(rgb, 226); fill(mask, 0); open(-1.3, 0.1, 1.3, 3.5, 4.5, 'rgb(44,48,52)', 0.09, [[0.5, 0, 0, 1], [0, 0.22, 1, 0]]);
    fill(rgb, 150, 0, Y(4.1, 4.5), S, 3); yield* store(LAYER.SHOP);
    // Asphalt (6 m), paving (2.4 m, 0.6 m slabs), roof gravel (4 m).
    fill(mask, 255); fill(rgb, 74); for (let i = 0; i < 4; i++) { speck(600, 78, 46, 2); yield; } for (let i = 0; i < 5; i++) fill(rgb, 'rgba(48,48,50,0.35)', rand() * 180, rand() * 200, 40 + rand() * 40, 14 + rand() * 40);
    yield* store(LAYER.ASPHALT);
    fill(rgb, 150); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) fill(rgb, 178 + Math.floor(rand() * 26), c * 64 + 1.5, r * 64 + 1.5, 61, 61);
    speck(900, 180, 50); yield* store(LAYER.PAVING);
    fill(rgb, 128); for (let i = 0; i < 5; i++) { speck(600, 130, 80, 3); yield; } yield* store(LAYER.GRAVEL);
    for (let i = 0; i < 8; i++) { fill(rgb, 214, 0, i * 32, S, 20); fill(rgb, 116, 0, i * 32 + 20, S, 12); }
    yield* store(LAYER.LOUVRE);
    // Leaf clump with a cut-out edge.
    fill(rgb, 'rgb(84,112,52)'); fill(mask, 0);
    for (let i = 0; i < 230; i++) {
        const a = rand() * 6.283, r = Math.sqrt(rand()) * 104, x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a), t = rand(), l = 9 + rand() * 9, q = rand() * 3.14;
        for (const g of [rgb, mask]) { g.fillStyle = g === mask ? '#fff' : `rgb(${70 + t * 70},${104 + t * 78},${44 + t * 34})`; g.beginPath(); g.ellipse(x, y, l, l * 0.5, q, 0, 6.283); g.fill(); }
        if (i % 40 === 39) yield;
    }
    yield* store(LAYER.LEAF);
    // Signs: eight boards per layer, drawn half as wide as they hang (4 : 1); letters = lit mask.
    const BOARD = ['rgb(28,42,42)', 'rgb(26,32,42)', 'rgb(58,34,32)', 'rgb(82,44,46)', 'rgb(30,58,44)', 'rgb(44,74,68)', 'rgb(34,44,64)', 'rgb(42,40,40)'];
    const INK = ['#ffe2b6', '#cfe6ff', '#ffdcae', '#ffb4a4', '#fff0c8', '#bdf5dc', '#ffd99a', '#ffc676'];
    for (let l = 0; l < 2; l++) {
        for (let i = 0; i < 8; i++) {
            const n = l * 8 + i, x = (i % 2) * 128, y = (i >> 1) * 64, ink = INK[(n * 5) % 8];
            fill(rgb, BOARD[(n * 3) % 8], x, y, 128, 64); fill(mask, 0, x, y, 128, 64); fill(rgb, ink, x + 4, y + 6, 120, 1.5); fill(rgb, ink, x + 4, y + 56, 120, 1.5);
            for (const g of [rgb, mask]) {
                g.save(); g.translate(x + 64, y + 33); g.scale(0.5, 1); g.fillStyle = g === mask ? '#fff' : ink;
                g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SIGN_NAMES[n], 0, 0, 232); g.restore();
            }
        }
        yield* store(LAYER.SIGNS + l);
    }
    // ---- L3a-3. Lawn (4 m), hedge (1.6 m), flower bed (2 m).
    const blades = function* (n, light, dark, l) { for (let i = 0; i < n; i++) { const t = rand(), a = rand() * 3.14; rgb.strokeStyle = t > 0.5 ? light(t) : dark(t); rgb.lineWidth = 1.6; rgb.beginPath(); const x = rand() * S, y = rand() * S; rgb.moveTo(x, y); rgb.lineTo(x + Math.cos(a) * l, y - Math.sin(a) * l); rgb.stroke(); if (i % 400 === 399) yield; } };
    fill(mask, 255);
    fill(rgb, 'rgb(104,132,64)'); for (let i = 0; i < 60; i++) fill(rgb, `rgba(${90 + rand() * 50},${118 + rand() * 40},${50 + rand() * 24},0.25)`, rand() * S, rand() * S, 20 + rand() * 40, 16 + rand() * 30);
    yield* blades(1600, t => `rgb(${116 + t * 24},${148 + t * 20},76)`, t => `rgb(${70 + t * 30},${98 + t * 30},44)`, 7); yield* store(LAYER.GRASS);
    fill(rgb, 'rgb(44,66,34)');
    for (let i = 0; i < 900; i++) { const t = rand(), x = rand() * S, y = rand() * S, r = 4 + rand() * 6; rgb.fillStyle = `rgb(${52 + t * 62},${82 + t * 70},${38 + t * 30})`; for (const [a, b] of [[0, 0], [x > S - 12 ? -S : S, 0], [0, y > S - 12 ? -S : S]]) { if (a || b) { if (a > 0 && x > 12 || b > 0 && y > 12) continue; } rgb.beginPath(); rgb.ellipse(x + a, y + b, r, r * 0.6, t * 9, 0, 6.283); rgb.fill(); } if (i % 200 === 199) yield; }
    yield* store(LAYER.HEDGE);
    fill(rgb, 'rgb(62,86,42)'); yield* blades(500, () => 'rgb(96,132,60)', () => 'rgb(48,70,34)', 9);
    for (let i = 0; i < 420; i++) { const c = [[232, 92, 104], [246, 208, 92], [244, 240, 232], [196, 112, 190], [240, 142, 70]][Math.floor(rand() * 5)]; rgb.fillStyle = `rgb(${c})`; rgb.beginPath(); rgb.arc(rand() * S, rand() * S, 3.5 + rand() * 3.5, 0, 6.283); rgb.fill(); if (i % 140 === 139) yield; }
    yield* store(LAYER.FLOWERS);
    // Board fence (1.2 m: eight boards), picket fence (0.96 m: eight pickets on dark), setts (1.6 m).
    fill(rgb, 60); for (let i = 0; i < 8; i++) { const v = 176 + rand() * 50; fill(rgb, `rgb(${v},${v - 8},${v - 18})`, i * 32 + 1.5, 0, 29, S); for (let k = 0; k < 5; k++) fill(rgb, 'rgba(90,74,58,0.35)', i * 32 + 4 + rand() * 22, 0, 1.2, S); } yield* store(LAYER.PLANK);
    fill(rgb, 'rgb(58,74,42)'); for (let i = 0; i < 8; i++) fill(rgb, 246, i * 32 + 6, 0, 20, S); yield* store(LAYER.PICKET);
    fill(rgb, 120); for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { const v = 176 + rand() * 60; fill(rgb, `rgb(${v},${v - 6},${v - 14})`, c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } yield* store(LAYER.SETTS);
    // Iron railing in front of planting (1.2 m), water (6 m).
    fill(rgb, 'rgb(74,98,54)'); yield* blades(500, () => 'rgb(92,120,66)', () => 'rgb(52,72,40)', 8); for (let i = 0; i < 8; i++) fill(rgb, 'rgb(26,30,30)', i * 32 + 12, 0, 9, S); fill(rgb, 'rgb(26,30,30)', 0, 26, S, 12); fill(rgb, 'rgb(26,30,30)', 0, 218, S, 12); yield* store(LAYER.IRON);
    fill(rgb, 196); for (let i = 0; i < 200; i++) { const v = 176 + rand() * 72; rgb.strokeStyle = `rgba(${v},${v},${v},0.7)`; rgb.lineWidth = 1 + rand() * 2.5; const x = rand() * S, y = rand() * S, w = 14 + rand() * 40; rgb.beginPath(); rgb.moveTo(x, y); rgb.quadraticCurveTo(x + w / 2, y - 5, x + w, y); rgb.stroke(); } yield* store(LAYER.WATER);
    // Billboards, two per layer: picture, name, line; the mask is the brightness of the lit picture.
    const both = (f, a = '#fff') => { f(rgb); mask.fillStyle = mask.strokeStyle = a; f(mask, true); };
    for (let l = 0; l < 4; l++) {
        for (let i = 0; i < 2; i++) {
            const n = l * 2 + i, [name, line, ink, ground] = AD_NAMES[n], y = i * 128;
            fill(rgb, ground, 0, y, S, 128); fill(mask, 110, 0, y, S, 128);
            for (const g of [rgb, mask]) { g.save(); g.beginPath(); g.rect(0, y, S, 128); g.clip(); }
            both((g, m) => { for (let k = 0; k < 6; k++) { if (!m) g.fillStyle = `rgba(255,255,255,${0.05 + 0.035 * k})`; else g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); if (n % 4 === 0) g.arc(214, y + 104, 92 - k * 14, 0, 6.283); else if (n % 4 === 1) g.ellipse(200, y + 30 + k * 18, 84 - k * 8, 7, -0.3, 0, 6.283); else if (n % 4 === 2) g.rect(120 + k * 24, y + 100 - k * 16, 20, 60); else g.arc(28 + k * 42, y + 112, 26, 0, 6.283); g.fill(); } });
            both((g, m) => { if (!m) g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = 'bold 46px sans-serif'; g.fillText(name, 12, y + 62, 232); g.font = '20px sans-serif'; g.fillText(line, 14, y + 94, 200); });
            for (const g of [rgb, mask]) g.restore();
            yield;
        }
        yield* store(LAYER.ADS + l);
    }
    // Vertical signs, four per layer: letters below each other between two rows of bulbs.
    for (let l = 0; l < 2; l++) {
        for (let i = 0; i < 4; i++) {
            const n = l * 4 + i, x = i * 64, ink = ['#ffd06a', '#8ff0ff', '#ff8a7a', '#ffe9a8'][(n + l) % 4], word = TALL_NAMES[n], step = 224 / word.length;
            fill(rgb, ['#3a1020', '#10243a', '#2a1410', '#1a1a2c'][i], x, 0, 64, S); fill(mask, 40, x, 0, 64, S);
            both((g, m) => { if (!m) g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${Math.min(40, step)}px sans-serif`; for (let k = 0; k < word.length; k++) g.fillText(word[k], x + 32, 18 + (k + 0.5) * step); for (let k = 0; k < 20; k++) for (const q of [5, 59]) g.fillRect(x + q - 2, 4 + k * 12.8, 4, 5); });
        }
        yield* store(LAYER.TALL + l);
    }
    // Clay roof tiles (1.6 m), theatre marquee (upper half the letter board, lower half bulbs).
    fill(mask, 255); fill(rgb, 120); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = 196 + rand() * 50; fill(rgb, `rgb(${v},${v},${v})`, c * 32 + 1, r * 32, 30, 28); fill(rgb, 'rgba(255,255,255,0.35)', c * 32 + 8, r * 32, 8, 28); } yield* store(LAYER.TILES);
    fill(rgb, 'rgb(250,244,226)'); fill(mask, 150); fill(rgb, 'rgb(120,20,34)', 0, 128, S, 128); fill(mask, 20, 0, 128, S, 128);
    both((g, m) => { if (!m) g.fillStyle = 'rgb(30,24,24)'; else g.fillStyle = 'rgb(10,10,10)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 44px sans-serif'; g.fillText('THE PAPER KING', 128, 42, 236); g.font = 'bold 30px sans-serif'; g.fillText('TONIGHT 8 PM', 128, 94, 200); });
    both((g, m) => { if (!m) g.fillStyle = 'rgb(255,226,150)'; for (let r = 0; r < 4; r++) for (let c = 0; c < 16; c++) { g.beginPath(); g.arc(8 + c * 16, 144 + r * 32, 5, 0, 6.283); g.fill(); } });
    yield* store(LAYER.MARQUEE);
    if (more) yield* more.paint({ rgb, mask, S, rand, fill, speck, both, store, first: LAYERS });      // T-050
    rgb.canvas.width = mask.canvas.width = 0;
    yield* paintShops(data, size, LAYER.SHOPS);
    return data;
}

export function layerTexture(T, data, size, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, data.length / (size * size * 4));
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = anisotropy;
    t.needsUpdate = true;
    // The painted bytes live on the GPU only; a context restore disposes and rebuilds the block.
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
    return t;
}
