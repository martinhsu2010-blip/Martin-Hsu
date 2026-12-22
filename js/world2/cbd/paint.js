// T-032 L3a-1: the one texture of the CBD block: a 16-layer array (256 px layers = 1024 x 1024
// texels; 128 px on PHONE_LOW = 512 x 512) painted at build time. Each layer repeats by itself, so
// brick, paving and window walls tile without seams. RGB = albedo (walls near-white: the facade
// colour multiplies them), alpha = mask (window layers: glass 1, spandrel 0.5; signs: lit letters;
// leaves: cut-out). A generator: one yield per canvas so that a build slice stays short.
import { LAYER } from './plan.js';

export const SIGN_NAMES = ['MERIDIAN', 'VICE TOWER', 'NORTH & CO', 'HOTEL CORAL', 'LANE DELI', 'MINT BAR', 'PALM BOOKS', 'LOFT GYM',
    'BAY LIVING', 'BRONZE EXCH.', 'CAFE SOL', 'NOODLE 88', 'PARK COURT', 'SNEAKERS', 'FLORA', 'RECORDS'];
const LAYERS = 16;

export function* paintLayers(size) {
    const S = 256, k = size / S;
    const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, 0, 0); return g; };
    const rgb = make(), mask = make(), data = new Uint8Array(size * size * 4 * LAYERS);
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
    rgb.canvas.width = mask.canvas.width = 0;
    return data;
}

export function layerTexture(T, data, size, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, LAYERS);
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
