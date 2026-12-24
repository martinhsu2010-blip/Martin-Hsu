// T-036: shops, shared by all cities of World 2: what a shop sells, the painted pieces of its room, the shader
// that draws the room behind a pane, and the sets that stand on the pavement before it. No three.js here, no
// binary asset, invented names only; everything follows from the tables and a seed.
//
// HOW A CITY USES IT
//   1. Texture: reserve two layers (WALLS, PIECES) in the array texture of the city, 256 or 128 px, and run
//      `yield* paintShops(data, size, layerWalls)`; it writes both layers, rows bottom-up, one yield per tile.
//   2. Shader: put `shopGlsl({ layer, low })` after the declarations of `uLayers` and `uNight`, and call
//        vec3 shopRoom( vec2 p, vec2 size, float trade, float variant, vec3 d, float px, float dist, vec3 day )
//      p      metres from the left foot of the shop on the pane      size   width of the shop, height of its ceiling
//      d      view ray, unit: x to the right along the wall, y up, z into the room (> 0)
//      px     metres of the pane under one pixel                     dist   metres to the camera
//      day    daylight on the pane (ambient + a share of the sun).   Returns the light of the room, unmirrored.
//   3. Plan: a shop is { trade, variant, sign, w }. tradeOf(name) gives the trade of a sign; pickTrades(list, seed)
//      gives every shop without one a trade that none of its neighbours has.
//   4. Street sets: SETS[trade] names what may stand outside; setGeo(g, mesh, skin) builds the three instanced
//      meshes ('seats', 'shades', 'goods') and setMask(kind) is the number for iCell.w. SET_GLSL hides the other parts.
export const TRADES = ['bar', 'cafe', 'deli', 'restaurant', 'noodles', 'books', 'records', 'fashion', 'shoes', 'jeweller', 'florist', 'icecream', 'gym', 'gallery', 'hotel', 'office'];
export const T = Object.fromEntries(TRADES.map((t, i) => [t, i]));
export const RETAIL = 14;           // trades below this number are shops, the others are the lobbies of a building
export const VARIANTS = 3;
// Every sign of both cities. A name that says nothing has a fixed trade as well.
export const NAMES = {
    MERIDIAN: 'office', 'VICE TOWER': 'office', 'NORTH & CO': 'office', 'HOTEL CORAL': 'hotel', 'LANE DELI': 'deli', 'MINT BAR': 'bar', 'PALM BOOKS': 'books', 'LOFT GYM': 'gym',
    'BAY LIVING': 'gallery', 'BRONZE EXCH.': 'office', 'CAFE SOL': 'cafe', 'NOODLE 88': 'noodles', 'PARK COURT': 'hotel', SNEAKERS: 'shoes', FLORA: 'florist', RECORDS: 'records',
    AZUR: 'fashion', 'PEARL & CO': 'jeweller', 'CAFE MIRA': 'cafe', TIDE: 'restaurant', SOLENNE: 'fashion', LUMEN: 'gallery', MARISOL: 'florist', NORTE: 'deli',
    'KAI BAR': 'bar', CORAL: 'restaurant', VELA: 'shoes', ORO: 'jeweller', GELATO: 'icecream', DUNE: 'gym', OPAL: 'records', ATLAS: 'books'
};
export const tradeOf = name => T[NAMES[name]];

const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// shops: [{ trade (-1: open), near: [indices of its neighbours] }]. `choice(shop)` may narrow the trades. Open
// shops take, in turn, a trade that no neighbour has and that the street has used least.
export function pickTrades(shops, seed, choice = null) {
    const rnd = random(seed), used = new Array(RETAIL).fill(0), all = Array.from({ length: RETAIL }, (_, i) => i);
    for (const s of shops) if (s.trade >= 0 && s.trade < RETAIL) used[s.trade]++;
    for (const s of shops) {
        if (s.trade < 0) {
            const taken = s.near.map(i => shops[i].trade), open = (choice && choice(s) || all).filter(t => !taken.includes(t)), from = open.length ? open : all.filter(t => !taken.includes(t));
            let best = from[0], score = Infinity;
            for (const t of from) { const v = used[t] + 1.6 * rnd(); if (v < score) { score = v; best = t; } }
            s.trade = best; used[best]++;
        }
        s.variant = Math.floor(rnd() * VARIANTS);
    }
    return shops;
}

// ---- the painted pieces. Layer WALLS: 4 x 4 back walls, 2.7 m wide and 3 m high; alpha 0 = wall in the colour of
// the shop, 0.5 = things in their own colour, 1 = things that shine. Layer PIECES: 4 x 8 cut-outs, 2.7 m wide; rows
// 0-3 what stands in the room (1.8 m high), rows 4-7 the window display (1.9 m high); alpha = coverage.
export const TILE = { w: 2.7, wall: 3, piece: 1.8, show: 1.9 };
class Tile {
    constructor(w, h, mw, mh) { this.w = w; this.h = h; this.sx = w / mw; this.sy = h / mh; this.c = new Float32Array(w * h * 3); this.a = new Float32Array(w * h); this.solid = 1; }
    dot(i, k, r, g, b) { if (k <= 0) return; k = Math.min(1, k); const c = this.c, o = i * 3, a = this.a[i], cut = this.solid === 1 && !this.wall, m = cut && a < 1 ? k / Math.max(1e-4, k + a * (1 - k)) : k; c[o] += (r - c[o]) * m; c[o + 1] += (g - c[o + 1]) * m; c[o + 2] += (b - c[o + 2]) * m; this.a[i] = a + (this.solid - a) * k; }
    paint(x0, y0, x1, y1, hex, f) {      // f(px, py) -> coverage, over the pixels of a box given in metres
        const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255, i0 = Math.max(0, Math.floor(x0 * this.sx)), i1 = Math.min(this.w - 1, Math.ceil(x1 * this.sx)), j0 = Math.max(0, Math.floor(y0 * this.sy)), j1 = Math.min(this.h - 1, Math.ceil(y1 * this.sy));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.dot(j * this.w + i, f(i, j), r, g, b);
    }
    rect(x0, y0, x1, y1, hex) { const a = x0 * this.sx, b = x1 * this.sx, c = y0 * this.sy, d = y1 * this.sy; this.paint(x0, y0, x1, y1, hex, (i, j) => Math.max(0, Math.min(b, i + 1) - Math.max(a, i)) * Math.max(0, Math.min(d, j + 1) - Math.max(c, j))); }
    oval(x, y, rx, ry, hex) { const s = (this.sx + this.sy) / 2, r = Math.min(rx, ry); this.paint(x - rx, y - ry, x + rx, y + ry, hex, (i, j) => { const u = ((i + 0.5) / this.sx - x) / rx, v = ((j + 0.5) / this.sy - y) / ry; return 0.5 + (1 - Math.sqrt(u * u + v * v)) * r * s; }); }
    line(x0, y0, x1, y1, w, hex) { const s = (this.sx + this.sy) / 2, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, m = w / 2; this.paint(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, hex, (i, j) => { const px = (i + 0.5) / this.sx - x0, py = (j + 0.5) / this.sy - y0, t = Math.max(0, Math.min(1, (px * dx + py * dy) / l)); return Math.min(1, w * s) * Math.min(1, 0.5 + (m - Math.hypot(px - dx * t, py - dy * t)) * s); }); }
    // A shape that is a wide at the foot and b wide at the top.
    taper(x, y0, y1, a, b, hex) { const m = Math.max(a, b) / 2; this.paint(x - m, y0, x + m, y1, hex, (i, j) => { const y = (j + 0.5) / this.sy, t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), h = (a + (b - a) * t) / 2; return Math.min(1, 0.5 + (h - Math.abs((i + 0.5) / this.sx - x)) * this.sx) * Math.min(1, Math.max(0, 0.5 + (Math.min(y - y0, y1 - y)) * this.sy)); }); }
    // Clear pixels take the colour of their neighbours, or the edge of a cut-out gets a fringe.
    bleed() {
        const { w, h, c, a } = this, done = Uint8Array.from(a, v => v > 0.02 ? 1 : 0); let mean = [0, 0, 0], n = 0;
        for (let i = 0; i < w * h; i++) if (done[i]) { n++; for (let q = 0; q < 3; q++) mean[q] += c[i * 3 + q]; }
        mean = mean.map(v => v / Math.max(1, n));
        for (let pass = 0; pass < 4; pass++) { const add = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = j * w + i; if (done[p]) continue; let k = 0, r = 0, g = 0, b = 0; for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const x = i + u, y = j + v, q = y * w + x; if (x >= 0 && y >= 0 && x < w && y < h && done[q]) { k++; r += c[q * 3]; g += c[q * 3 + 1]; b += c[q * 3 + 2]; } } if (k) add.push(p, r / k, g / k, b / k); } for (let i = 0; i < add.length; i += 4) { const p = add[i]; done[p] = 1; c[p * 3] = add[i + 1]; c[p * 3 + 1] = add[i + 2]; c[p * 3 + 2] = add[i + 3]; } }
        for (let i = 0; i < w * h; i++) if (!done[i]) c.set(mean, i * 3);
    }
}
const W = TILE.w, SKIN = [0xe2b08c, 0x9a6242, 0xc98e66, 0x6b4430];
// Somebody behind a counter: head, hair, shoulders. y: height of the counter.
const person = (t, x, y, shirt, k, tall = 1.68) => { t.taper(x, y, tall - 0.27, 0.42, 0.36, shirt); t.rect(x - 0.05, tall - 0.3, x + 0.05, tall - 0.2, SKIN[k % 4]); t.oval(x, tall - 0.12, 0.095, 0.125, SKIN[k % 4]); t.oval(x, tall - 0.05, 0.105, 0.075, [0x2a1a12, 0x6b4a2a, 0x1a1a1c, 0xb98a4a][(k * 3) % 4]); };
const stool = (t, x, h, seat, leg = 0x2a2a2c) => { t.line(x - 0.13, 0, x - 0.07, h, 0.035, leg); t.line(x + 0.13, 0, x + 0.07, h, 0.035, leg); t.line(x - 0.12, h * 0.4, x + 0.12, h * 0.4, 0.03, leg); t.rect(x - 0.18, h - 0.02, x + 0.18, h + 0.06, seat); };
const pot = (t, x, y, r, h, c, leaf, R, n) => { t.taper(x, y, y + h, r * 1.5, r * 2, c); for (let i = 0; i < n; i++) { const a = Math.PI * (0.12 + 0.76 * R()), l = r * (2.2 + 2.6 * R()); t.line(x, y + h, x + Math.cos(a) * l, y + h + Math.sin(a) * l * 1.15, 0.055, [leaf, 0x2f5a34, 0x5c8f48][i % 3]); } };
const BLOOM = [0xe8506e, 0xf6b13c, 0xf4f0e6, 0xb560c0, 0xf27f4a, 0xf39ab8], SPINE = [0x8f2f2a, 0x24486a, 0xd9c79a, 0x2f6048, 0xc07a2c, 0x5a3560, 0xe6e0d0, 0x1f2a34, 0xb54a3a, 0x4a86a0];
const at = (list, r) => list[Math.floor(r * list.length) % list.length];
const things = t => { t.solid = 0.5; }, shine = t => { t.solid = 1; }, wall = t => { t.solid = 0; };

const BACK = {
    bar(t, R) {
        things(t); t.rect(0, 0, W, 2.7, 0x2c1b14); for (let x = 0; x < W; x += 0.675) { t.rect(x + 0.03, 0.08, x + 0.645, 0.92, 0x4a2c1c); }
        t.rect(0, 0.94, W, 1.02, 0x7a4a2c);
        for (const y of [1.12, 1.55, 1.98]) { shine(t); t.rect(0.08, y, W - 0.08, y + 0.38, y > 1.9 ? 0xa86a30 : 0xc98438); things(t); t.rect(0, y - 0.05, W, y, 0x1c120e); for (let x = 0.14; x < W - 0.14; x += 0.105) { const h = 0.19 + 0.13 * R(), c = at([0x2f6b3a, 0x7a2f1c, 0xe0b45a, 0x1f3f5a, 0xd8e6e0, 0x8a4a1c, 0x3a1a16], R()); t.rect(x, y, x + 0.075, y + h * 0.68, c); t.rect(x + 0.022, y + h * 0.6, x + 0.053, y + h, c); } }
        t.rect(0, 2.42, W, 2.56, 0x7a4a2c);
    },
    cafe(t, R) {
        things(t); t.rect(0, 0.9, W, 1.42, 0xf2eee4); for (let j = 0; j < 4; j++) for (let x = (j % 2) * 0.1; x < W; x += 0.2) t.rect(x, 0.9 + j * 0.13, x + 0.18, 1.02 + j * 0.13, 0xdfe6e0);
        t.rect(0, 0, W, 0.9, 0x8a5f3c); t.rect(0.15, 0.95, 0.95, 1.38, 0xb9c0c4); t.rect(0.2, 1.24, 0.9, 1.34, 0x54585c); t.rect(0.32, 1.0, 0.4, 1.14, 0x2a2a2c); t.rect(0.66, 1.0, 0.74, 1.14, 0x2a2a2c);
        t.rect(0, 1.5, W, 1.55, 0x9a6b40); for (let x = 1.12; x < W - 0.1; x += 0.16) t.rect(x, 1.55, x + 0.1, 1.67, at([0xf4efe6, 0xc9674a, 0x3f7f7a], R()));
        t.rect(0.12, 1.82, W - 0.12, 2.68, 0x20262a); t.rect(0.12, 2.64, W - 0.12, 2.7, 0xb98a52); shine(t); for (let q = 0; q < 3; q++) { t.rect(0.24 + q * 0.82, 2.46, 0.66 + q * 0.82, 2.54, 0xf0d9a0); for (let j = 0; j < 4; j++) { const y = 2.34 - j * 0.12; t.rect(0.24 + q * 0.82, y, 0.24 + q * 0.82 + 0.26 + 0.14 * R(), y + 0.045, 0xb9c0bc); t.rect(0.76 + q * 0.82, y, 0.86 + q * 0.82, y + 0.045, 0xb9c0bc); } }
    },
    deli(t, R) {
        things(t); t.rect(0, 0, W, 1.1, 0xe9e4d6); for (let y = 0; y < 1.1; y += 0.16) t.rect(0, y, W, y + 0.012, 0xb9c4b8);
        for (const y of [1.18, 1.6, 2.02]) { t.rect(0, y - 0.045, W, y, 0x7c5230); for (let x = 0.05; x < W - 0.1;) { const w = 0.11 + 0.08 * R(), h = 0.16 + 0.14 * R(), c = at([0xc8412f, 0xe2b23c, 0x4f7f3a, 0xf0e6d0, 0x8a3a22, 0x2f6f7a, 0xd98a3a], R()); t.rect(x, y, x + w, y + h, c); t.rect(x, y + h * 0.3, x + w, y + h * 0.65, 0xf2ead8); t.rect(x + 0.01, y + h, x + w - 0.01, y + h + 0.025, 0x6a5a40); x += w + 0.025; } }
        t.line(0, 2.86, W, 2.86, 0.04, 0x3a3a3c); for (let x = 0.18; x < W; x += 0.29) { const l = 0.26 + 0.14 * R(); t.oval(x, 2.82 - l / 2, 0.075, l / 2, at([0x7a2a22, 0x9a4a32, 0xb8623e], R())); }
    },
    restaurant(t) {
        things(t); t.rect(0, 0, W, 1.12, 0x4a2a22); for (let x = 0; x < W; x += 0.45) t.rect(x + 0.04, 0.14, x + 0.41, 0.98, 0x63392c); t.rect(0, 1.1, W, 1.17, 0xb08a54);
        for (const [x, y, w, h, c, d] of [[0.3, 1.5, 0.72, 0.86, 0x31566a, 0xd9a85a], [1.7, 1.55, 0.66, 0.76, 0x6a3a2a, 0xe6d2a4]]) { t.rect(x, y, x + w, y + h, 0xc09a58); t.rect(x + 0.05, y + 0.05, x + w - 0.05, y + h - 0.05, c); t.oval(x + w * 0.55, y + h * 0.42, w * 0.24, h * 0.18, d); t.rect(x + 0.05, y + 0.05, x + w - 0.05, y + h * 0.28, 0x2a3a34); }
        for (const x of [0.12, 1.36, 2.58]) { shine(t); t.taper(x, 1.72, 1.94, 0.2, 0.12, 0xffd08a); things(t); t.rect(x - 0.02, 1.6, x + 0.02, 1.72, 0x8a6a3a); }
    },
    noodles(t, R) {
        things(t); t.rect(0, 0, W, 1.9, 0xd4d8d6); for (let y = 0.9; y < 1.9; y += 0.14) t.rect(0, y, W, y + 0.014, 0x9aa4a4); for (let x = 0; x < W; x += 0.18) t.rect(x, 0.9, x + 0.012, 1.9, 0xa9b2b2);
        t.rect(0, 0, W, 0.92, 0x7d878a); t.rect(0, 0.88, W, 0.95, 0xc4cccd); for (const x of [0.4, 1.15, 1.9]) { t.rect(x - 0.18, 0.95, x + 0.18, 1.2, 0x565e61); t.rect(x - 0.2, 1.18, x + 0.2, 1.22, 0xd8dedf); shine(t); t.rect(x - 0.16, 0.9, x + 0.16, 0.95, 0xff9a3a); t.oval(x + 0.04, 1.4, 0.14, 0.17, 0xc4bcae); things(t); }
        t.taper(1.35, 1.9, 2.3, 2.6, 2.1, 0x8e989b); t.rect(0.05, 1.86, W - 0.05, 1.92, 0xdfe5e6);
        for (let x = 0.08; x < W - 0.1; x += 0.24) { t.rect(x, 2.36, x + 0.19, 2.9, at([0xb8281e, 0xefe0b8, 0xb8281e], R())); for (let k = 0; k < 4; k++) t.rect(x + 0.055, 2.43 + k * 0.115, x + 0.135, 2.5 + k * 0.115, 0x2a1a14); }
    },
    books(t, R) {
        things(t); t.rect(0, 0, W, 2.86, 0x4a3020);
        for (let y = 0.1; y < 2.6; y += 0.385) { for (let x = 0.03; x < W - 0.03;) { const w = 0.035 + 0.045 * R(), h = 0.22 + 0.1 * R(); if (R() < 0.05) { x += 0.08; continue; } t.rect(x, y, x + w, y + h, at(SPINE, R())); x += w + 0.004; } t.rect(0, y - 0.045, W, y, 0x7a5232); }
        for (const x of [0, 0.9, 1.8]) t.rect(x, 0, x + 0.05, 2.86, 0x7a5232); t.rect(0, 2.76, W, 2.9, 0x8a6038);
    },
    records(t, R) {
        things(t); t.rect(0, 0, W, 0.95, 0x2a2c30); for (let x = 0.04; x < W; x += 0.38) for (const y of [0.08, 0.5]) for (let k = 0; k < 7; k++) t.rect(x + k * 0.048, y, x + k * 0.048 + 0.034, y + 0.34, at(SPINE, R()));
        for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = 0.06 + i * 0.445, y = 1.08 + j * 0.44, a = at([0xe8443a, 0xf4c430, 0x1f7f8a, 0xf0e8d8, 0x2a2440, 0xee7fa0], R()), b = at([0x1a1a1c, 0xf6f0e0, 0xd2542a, 0x2f5f9a, 0x9ad0c0], R()); t.rect(x, y, x + 0.36, y + 0.36, a); if (R() < 0.5) t.oval(x + 0.18, y + 0.18, 0.11, 0.11, b); else if (R() < 0.5) t.rect(x + 0.04, y + 0.05, x + 0.32, y + 0.15, b); else t.line(x + 0.05, y + 0.05, x + 0.3, y + 0.31, 0.08, b); }
    },
    fashion(t, R) {
        things(t); for (const x0 of [0.1, 1.45]) { t.rect(x0, 0.35, x0 + 1.15, 2.1, 0xd9cfc0); t.line(x0, 1.96, x0 + 1.15, 1.96, 0.045, 0xb08a4a); const C = at([[0x24324a, 0x3f5a7a, 0xe8e0d0], [0x8a3a34, 0xc9745a, 0xf0d8c0], [0x2f3a34, 0x7a8a6a, 0xdcd4b8]], R()); for (let x = x0 + 0.05; x < x0 + 1.08; x += 0.095) { const l = 0.72 + 0.42 * R(), c = at(C, R()); t.taper(x + 0.045, 1.9 - l, 1.9, 0.12, 0.07, c); } }
        shine(t); for (const x0 of [0.1, 1.45]) t.rect(x0, 2.1, x0 + 1.15, 2.16, 0xffe8c0); things(t);
        t.rect(0.1, 2.3, 2.6, 2.35, 0xa98a64); for (let x = 0.18; x < 2.5; x += 0.34) for (let k = 0; k < 3; k++) t.rect(x, 2.35 + k * 0.075, x + 0.25, 2.415 + k * 0.075, at([0xf0e8da, 0x4a5a70, 0xb0604a, 0x90a088], R()));
        t.rect(0, 0, W, 0.14, 0xb9a88c);
    },
    shoes(t, R) {
        for (const y of [0.35, 0.83, 1.31, 1.79, 2.27]) { shine(t); t.rect(0.06, y, W - 0.06, y + 0.36, 0xf0e6d2); things(t); t.rect(0.02, y - 0.05, W - 0.02, y, 0x9a7a54); for (let x = 0.16; x < W - 0.4; x += 0.46) { const c = at([0xd8402e, 0x1f2328, 0x2f6fae, 0xf2a32c, 0x2f8a6a, 0x8a4f2c, 0xffffff], R()); for (const d of [0, 0.17]) { t.rect(x + d, y + 0.01, x + d + 0.15, y + 0.045, 0xfaf8f2); t.taper(x + d + 0.055, y + 0.04, y + 0.15, 0.11, 0.075, c); t.oval(x + d + 0.105, y + 0.065, 0.05, 0.035, c); } } }
        things(t); t.rect(0, 0, W, 0.24, 0x6a5038);
    },
    jeweller(t, R) {
        things(t); t.rect(0, 0, W, 3, 0x1c2030); for (let x = 0; x < W; x += 0.9) t.rect(x, 0, x + 0.03, 3, 0x6e5a34); t.rect(0, 2.62, W, 2.67, 0xb8924c);
        for (let i = 0; i < 3; i++) { const x = 0.2 + i * 0.9; shine(t); t.rect(x, 1.18, x + 0.52, 2.3, 0xd8c494); things(t); t.rect(x + 0.03, 1.21, x + 0.49, 2.27, 0x2c3450); if (i === 1) { shine(t); t.oval(x + 0.26, 1.8, 0.19, 0.19, 0xf4e6c0); things(t); t.line(x + 0.26, 1.8, x + 0.26, 1.93, 0.025, 0x1a1a1c); t.line(x + 0.26, 1.8, x + 0.35, 1.76, 0.025, 0x1a1a1c); } else { shine(t); for (let k = 0; k < 5; k++) { const a = Math.PI * (1.15 + 0.7 * k / 4); t.oval(x + 0.26 + 0.14 * Math.cos(a), 1.92 + 0.2 * Math.sin(a), 0.026, 0.03, 0xffe09a); } t.oval(x + 0.26, 1.64, 0.04, 0.05, i ? 0x7fe0ff : 0xff8aa0); t.rect(x + 0.1, 1.36, x + 0.42, 1.385, 0xffe09a); } }
        for (let x = 0.1; x < W; x += 0.3) t.oval(x, 0.7 + 0.02 * R(), 0.012, 0.012, 0xb8924c);
    },
    florist(t, R) {
        things(t); for (const y of [0.3, 0.98, 1.66]) { t.rect(0, y - 0.05, W, y, 0x8a643e); for (let x = 0.16; x < W; x += 0.3) { t.taper(x, y, y + 0.17, 0.14, 0.2, at([0xc4623c, 0xe4dccb, 0x6a8a94], R())); const c = at(BLOOM, R()); for (let k = 0; k < 7; k++) { t.oval(x + 0.3 * (R() - 0.5), y + 0.2 + 0.24 * R(), 0.065, 0.05, k < 4 ? at([0x3f7a3c, 0x2f5f34, 0x66984c], R()) : c); } } }
        for (let x = 0.12; x < W; x += 0.36) { const l = 0.32 + 0.38 * R(); t.taper(x, 2.72, 2.9, 0.1, 0.18, 0xb06a44); for (let k = 0; k < 9; k++) t.oval(x + 0.22 * (R() - 0.5), 2.76 - l * R(), 0.055, 0.07, at([0x4f8a44, 0x35683a, 0x79aa58], R())); }
    },
    icecream(t) {
        things(t); for (let j = 0; j < 11; j++) for (let i = 0; i < 18; i++) t.rect(i * 0.15, j * 0.15, i * 0.15 + 0.138, j * 0.15 + 0.138, (i + j) % 2 ? 0xf6c3cf : 0xfaf2ea);
        t.rect(0, 1.65, W, 1.72, 0x7fcdb8); t.rect(0.15, 1.86, 1.75, 2.72, 0xfdf8ee); shine(t); const C = [0xf39ab0, 0x9adfc4, 0xfbe08a, 0x8a5636, 0xd6b0ec, 0xffb27a, 0xf4f0e4, 0xc8506a, 0xa8d86a, 0x8fc8ee]; C.forEach((c, i) => { const x = 0.33 + (i % 5) * 0.31, y = 2.46 - (i > 4 ? 0.4 : 0); t.oval(x, y, 0.105, 0.105, c); things(t); t.rect(x - 0.09, y - 0.19, x + 0.09, y - 0.155, 0x8a7a70); shine(t); });
        t.taper(2.22, 1.8, 2.3, 0.02, 0.32, 0xe0a050); t.oval(2.22, 2.36, 0.2, 0.17, 0xf6a4bc); t.oval(2.22, 2.58, 0.15, 0.14, 0xfdf6e4); t.oval(2.22, 2.74, 0.045, 0.045, 0xe03a3a); things(t);
    },
    gym(t, R) {
        things(t); t.rect(0, 0, W, 0.4, 0x2a2e33); for (const x of [0.04, 0.94, 1.84]) { t.rect(x, 0.42, x + 0.82, 2.3, 0x8fa6b4); t.rect(x + 0.03, 0.45, x + 0.79, 2.27, 0xa9c0cc); t.line(x + 0.1, 0.7, x + 0.5, 2.1, 0.09, 0xc4d8e0); t.line(x + 0.36, 0.7, x + 0.74, 2.0, 0.04, 0xc4d8e0); }
        t.rect(0, 0.78, W, 0.83, 0x3a3e44); t.rect(0, 0.42, W, 0.47, 0x3a3e44); for (let x = 0.12; x < W; x += 0.22) for (const y of [0.89, 0.53]) { const r = 0.045 + 0.025 * R(); t.rect(x - 0.05, y - 0.012, x + 0.05, y + 0.012, 0xc8ccd0); t.oval(x - 0.055, y, 0.03, r, 0x17191c); t.oval(x + 0.055, y, 0.03, r, 0x17191c); }
        shine(t); t.rect(0, 2.42, W, 2.5, 0x6af0d0); t.rect(0, 2.6, W, 2.63, 0x6af0d0); things(t);
    },
    gallery(t, R) {
        things(t); t.rect(0.42, 0.95, 2.28, 2.45, 0x2a2826); t.rect(0.47, 1.0, 2.23, 2.4, 0xf0e4cc); t.rect(0.47, 1.0, 2.23, 1.52, 0x24566a); t.oval(1.62, 1.8, 0.33, 0.33, 0xe2572e); t.rect(0.62, 1.3, 1.12, 2.22, 0xeab23e); t.line(0.6, 1.16, 2.1, 1.66, 0.09, 0x1c1c20); t.oval(1.0, 1.42, 0.17, 0.17, 0xf6efe2);
        shine(t); t.rect(1.05, 2.56, 1.65, 2.6, 0xfff2d8); things(t); t.rect(2.4, 1.3, 2.52, 1.4, 0xb9b4a8); wall(t); t.rect(0, 0, W, 0.1, 0xa8a49a); void R;
    },
    hotel(t, R) {
        things(t); t.rect(0, 0, W, 2.72, 0x6a4430); for (let x = 0; x < W; x += 0.54) t.rect(x + 0.02, 0.1, x + 0.52, 2.62, 0x7d5238); t.rect(0, 2.66, W, 2.74, 0xc8a05a);
        t.rect(0.5, 1.22, 2.2, 2.32, 0x3a241a); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { t.rect(0.54 + i * 0.235, 1.26 + j * 0.265, 0.745 + i * 0.235, 1.48 + j * 0.265, 0x1c1210); if (R() < 0.7) { shine(t); t.rect(0.63 + i * 0.235, 1.3 + j * 0.265, 0.66 + i * 0.235, 1.42 + j * 0.265, 0xf0c86a); things(t); } if (R() < 0.35) t.rect(0.57 + i * 0.235, 1.26 + j * 0.265, 0.61 + i * 0.235, 1.4 + j * 0.265, 0xf2ead8); }
        for (const x of [0.25, 2.45]) { shine(t); t.taper(x, 1.7, 2.0, 0.24, 0.14, 0xffdf9e); things(t); }
    },
    office(t) {
        things(t); t.rect(0, 0, W, 3, 0xb4b8b8); for (let y = 0; y < 3; y += 0.75) for (let x = -0.5 * ((y / 0.75) % 2); x < W; x += 1) t.rect(x + 0.012, y + 0.012, x + 0.988, y + 0.738, (x + y) % 0.5 ? 0xc6cac8 : 0xbdc2c2);
        for (const x of [0.12, 1.02]) { t.rect(x - 0.05, 0, x + 0.8, 2.25, 0x6e7678); t.rect(x, 0, x + 0.36, 2.18, 0x98a2a6); t.rect(x + 0.385, 0, x + 0.75, 2.18, 0x8c969a); shine(t); t.rect(x + 0.25, 2.32, x + 0.5, 2.4, 0xffb25a); things(t); }
        t.rect(2.02, 0.4, 2.62, 2.5, 0x2c4a54); shine(t); t.oval(2.32, 1.9, 0.19, 0.19, 0xd4eef4); things(t); t.oval(2.32, 1.9, 0.12, 0.12, 0x2c4a54); shine(t); for (let k = 0; k < 7; k++) t.rect(2.12, 0.62 + k * 0.13, 2.36 + 0.02 * (k * 5 % 7), 0.66 + k * 0.13, 0x9ec4cc); things(t);
    }
};
const ROOM = {
    bar(t, R) { person(t, 0.75, 1.0, 0x1c1c20, 0); person(t, 2.15, 1.0, 0x7a2a2a, 1, 1.62); for (const x of [1.36, 1.44, 1.52]) { t.rect(x - 0.015, 1.1, x + 0.015, 1.36, 0xe0c070); } t.rect(1.3, 1.34, 1.58, 1.39, 0xe0c070); t.rect(0, 0.12, W, 1.04, 0x6a3a22); for (let x = 0.03; x < W; x += 0.45) t.rect(x, 0.2, x + 0.39, 0.96, 0x84492a); t.rect(0, 1.03, W, 1.12, 0xb8763c); t.rect(0, 0, W, 0.12, 0x201410); t.line(0, 0.26, W, 0.26, 0.035, 0xd0a24a); for (const x of [0.32, 1.0, 1.7, 2.38]) stool(t, x, 0.76, 0xa8322a); for (let x = 0.55; x < W; x += 0.62) { t.taper(x, 1.12, 1.27, 0.035, 0.085, at([0xf0d070, 0xe06a5a, 0x9ae0c8], R())); } },
    cafe(t, R) { person(t, 0.6, 1.1, 0x3a5a50, 2); t.rect(0, 0, W, 0.5, 0x8a5a38); for (let x = 0; x < W; x += 0.3) t.rect(x + 0.01, 0.04, x + 0.29, 0.46, 0xa06c44); t.rect(0.95, 0.5, W, 1.22, 0xd4e4e4); for (const y of [0.52, 0.76, 1.0]) { t.rect(0.98, y, W - 0.03, y + 0.025, 0x8f9c9c); for (let x = 1.08; x < W - 0.14; x += 0.235) { const c = at([0xe7a9b4, 0x7a4426, 0xf5e6c2, 0xd48a3a, 0xc23a40, 0xf2d060], R()); if (R() < 0.6) { t.rect(x - 0.08, y + 0.025, x + 0.08, y + 0.13, c); t.rect(x - 0.08, y + 0.1, x + 0.08, y + 0.14, 0xfaf3e4); } else t.oval(x, y + 0.08, 0.09, 0.055, c); } } t.rect(0.92, 1.2, W, 1.26, 0xe8e4da); t.rect(0, 0.5, 0.94, 1.08, 0xa06c44); t.rect(0, 1.06, 0.98, 1.12, 0xe8e4da); t.rect(0.12, 1.12, 0.36, 1.32, 0x2c3034); t.rect(1.2, 1.26, 1.5, 1.29, 0xf4f4f0); t.oval(1.35, 1.37, 0.12, 0.09, 0xc98438); t.taper(2.2, 1.26, 1.5, 0.18, 0.2, 0xd6e4dc); t.rect(2.12, 1.28, 2.28, 1.42, 0xc8904a); },
    deli(t, R) { person(t, 1.9, 1.15, 0xf4f4f0, 3); t.rect(1.8, 1.0, 2.0, 1.36, 0x2f6a4a); t.rect(0, 0, W, 0.62, 0xf0eee6); t.rect(0, 0.06, W, 0.12, 0x2f6a4a); t.rect(0, 0.5, W, 0.56, 0x2f6a4a); t.rect(0, 0.62, W, 1.22, 0xe4f0f0); t.rect(0, 0.64, W, 0.72, 0xb8c6c6); for (let x = 0.06; x < W - 0.2; x += 0.27) { const c = at([0xe9c85a, 0xc85a4a, 0xf4ead0, 0x7aa04a, 0xe28a6a, 0x9a4a3a], R()); t.rect(x, 0.72, x + 0.23, 0.76, 0xfafafa); t.oval(x + 0.115, 0.81, 0.1, 0.07, c); t.rect(x, 0.98, x + 0.23, 1.01, 0xfafafa); t.rect(x + 0.02, 1.01, x + 0.2, 1.11, at([0xe9c85a, 0xf6efd8, 0xd8a43a, 0xb4543c], R())); } t.rect(0, 1.21, W, 1.26, 0xaab4b4); t.rect(0.34, 1.26, 0.7, 1.32, 0x9aa4a6); t.rect(0.4, 1.32, 0.64, 1.52, 0xd8dede); t.oval(1.15, 1.34, 0.17, 0.09, 0xd8b04a); },
    restaurant(t, R) { for (const [x, k] of [[0.42, 0], [1.02, 3], [1.98, 2]]) person(t, x, 0.6, at([0x2f4a6a, 0xb8584a, 0xe8dcc0, 0x3a3a40], R()), k, 1.32); t.rect(0, 0.1, W, 0.5, 0x7a2430); t.rect(0, 0.5, W, 0.86, 0x8e2c38); for (let x = 0; x < W; x += 0.22) t.rect(x, 0.52, x + 0.015, 0.86, 0x5e1a24); for (const x of [0.72, 2.05]) { t.taper(x, 0.12, 0.74, 1.02, 0.96, 0xf6f1e4); t.rect(x - 0.5, 0.72, x + 0.5, 0.77, 0xffffff); for (const d of [-0.33, 0.33]) { t.oval(x + d, 0.785, 0.12, 0.02, 0xd8dcd8); t.taper(x + d * 0.55, 0.77, 0.98, 0.02, 0.085, 0xc8d8dc); } t.rect(x - 0.02, 0.77, x + 0.02, 0.95, 0xf8f0d8); t.oval(x, 0.99, 0.025, 0.045, 0xffc860); } },
    noodles(t, R) { person(t, 1.35, 1.0, 0xf0f0ec, 0); t.rect(1.23, 1.6, 1.47, 1.72, 0xf6f6f2); t.rect(0, 0.1, W, 0.98, 0x8a2a1c); for (let x = 0; x < W; x += 0.18) t.rect(x, 0.1, x + 0.02, 0.98, 0x5e1a12); t.rect(0, 0.96, W, 1.05, 0xd8a868); for (let x = 0.32; x < W; x += 0.68) { t.taper(x + 0.3, 1.05, 1.15, 0.12, 0.24, at([0x2f4a7a, 0xf4ece0, 0xc83a2a], R())); t.line(x + 0.33, 1.13, x + 0.46, 1.3, 0.02, 0xc89a5a); } for (const [x, k] of [[0.4, 1], [2.2, 2]]) { t.taper(x, 0.66, 1.18, 0.4, 0.42, at([0x33506a, 0x5a6a4a], R())); t.oval(x, 1.31, 0.1, 0.13, [0x1c1816, 0x4a3020][k - 1]); } for (const x of [0.4, 1.05, 1.62, 2.2]) stool(t, x, 0.62, 0xc89a5a, 0x4a3426); },
    books(t, R) { t.rect(0.15, 0, 0.23, 0.72, 0x6a4428); t.rect(1.57, 0, 1.65, 0.72, 0x6a4428); t.rect(0.06, 0.68, 1.74, 0.78, 0x9a6a40); for (let x = 0.12; x < 1.6; x += 0.29) { const n = 2 + Math.floor(R() * 5); for (let k = 0; k < n; k++) t.rect(x + 0.015 * R(), 0.78 + k * 0.05, x + 0.23 + 0.02 * R(), 0.825 + k * 0.05, at(SPINE, R())); } t.rect(1.95, 0, 2.65, 1.3, 0x6a4428); for (const y of [0.08, 0.48, 0.88]) for (let x = 2.0; x < 2.58;) { const w = 0.04 + 0.03 * R(); t.rect(x, y, x + w, y + 0.24 + 0.08 * R(), at(SPINE, R())); x += w + 0.005; } person(t, 1.28, 1.0, 0x5a7a8a, 1, 1.66); t.rect(1.16, 1.02, 1.42, 1.2, 0xd9c79a); },
    records(t, R) { person(t, 1.75, 0.8, 0xd8a02c, 0, 1.7); t.oval(1.64, 1.56, 0.035, 0.06, 0x17171a); t.oval(1.86, 1.56, 0.035, 0.06, 0x17171a); for (const x of [0.06, 0.96, 1.86]) { t.rect(x, 0, x + 0.05, 0.6, 0x3a2a20); t.rect(x + 0.73, 0, x + 0.78, 0.6, 0x3a2a20); t.rect(x, 0.5, x + 0.78, 0.84, 0xa9743f); for (let k = 0; k < 13; k++) t.rect(x + 0.03 + k * 0.056, 0.84, x + 0.076 + k * 0.056, 0.98 + 0.04 * R(), at(SPINE, R())); t.rect(x + 0.25, 0.6, x + 0.53, 0.72, 0xf4ecd8); } },
    fashion(t, R) { t.line(0.12, 1.42, 1.22, 1.42, 0.05, 0xb08a4a); for (const x of [0.15, 1.19]) { t.line(x, 0, x, 1.42, 0.045, 0xb08a4a); t.line(x - 0.13, 0.03, x + 0.13, 0.03, 0.05, 0xb08a4a); } for (let x = 0.24; x < 1.12; x += 0.085) t.taper(x + 0.03, 1.36 - 0.62 - 0.3 * R(), 1.38, 0.13, 0.06, at([0xd8584a, 0xf0e0c8, 0x24405c, 0x6a8a7a, 0xe0b050], R())); t.rect(1.55, 0.62, 2.55, 0.7, 0xe6d8bc); t.rect(1.62, 0, 1.68, 0.62, 0xb08a4a); t.rect(2.42, 0, 2.48, 0.62, 0xb08a4a); for (let x = 1.6; x < 2.4; x += 0.3) for (let k = 0; k < 4; k++) t.rect(x, 0.7 + k * 0.055, x + 0.24, 0.75 + k * 0.055, at([0xf0e8da, 0x4a5a70, 0xb0604a, 0x90a088, 0x2a2a30], R())); },
    shoes(t, R) { t.rect(0.2, 0.18, 1.3, 0.46, 0xc85a3c); t.rect(0.2, 0.4, 1.3, 0.48, 0xe07a54); for (const x of [0.28, 1.2]) t.rect(x, 0, x + 0.05, 0.18, 0x2a2a2c); t.rect(1.6, 0, 2.5, 0.55, 0xf0e8d8); t.rect(1.75, 0.55, 2.35, 0.95, 0xe2d4bc); for (const [x, y] of [[1.62, 0.55], [2.34, 0.55], [1.82, 0.95], [2.1, 0.95]]) { const c = at([0x1f2328, 0xd8402e, 0x2f6fae, 0xffffff], R()); t.rect(x, y, x + 0.17, y + 0.035, 0xffffff); t.taper(x + 0.06, y + 0.03, y + 0.15, 0.12, 0.08, c); } person(t, 0.75, 0.46, 0x2f5a5a, 2, 1.3); },
    jeweller(t, R) { person(t, 1.35, 1.0, 0x16181e, 0); for (const x of [0.06, 0.96, 1.86]) { t.rect(x + 0.04, 0, x + 0.74, 0.62, 0x20263a); t.rect(x + 0.04, 0.3, x + 0.74, 0.32, 0xb8924c); t.rect(x, 0.62, x + 0.78, 1.0, 0xf6e8c4); t.rect(x + 0.03, 0.65, x + 0.75, 0.72, 0x33406a); for (let k = 0; k < 5; k++) { t.oval(x + 0.12 + k * 0.135, 0.78, 0.035, 0.045, at([0xffe9a8, 0xffffff, 0x9ae8ff, 0xffb0c0], R())); } t.rect(x, 0.98, x + 0.78, 1.03, 0xd8b468); } },
    florist(t, R) { for (const [x, y] of [[0.3, 0], [0.78, 0], [1.26, 0], [1.9, 0], [2.4, 0], [0.54, 0.42], [1.05, 0.42], [2.15, 0.42]]) { if (y) t.rect(x - 0.24, 0, x + 0.24, y, 0x9a7048); t.taper(x, y, y + 0.32, 0.22, 0.3, at([0x9fb0b4, 0x6f8f98, 0xb8c4c0], R())); const c = at(BLOOM, R()); for (let k = 0; k < 9; k++) t.line(x, y + 0.3, x + 0.36 * (R() - 0.5), y + 0.5 + 0.2 * R(), 0.03, 0x3f7a3c); for (let k = 0; k < 11; k++) t.oval(x + 0.4 * (R() - 0.5), y + 0.5 + 0.26 * R(), 0.06, 0.055, c); } person(t, 1.62, 0.9, 0x3f6a4a, 1); },
    icecream(t) { person(t, 1.95, 1.1, 0xfdf6f0, 2); t.rect(1.82, 1.6, 2.08, 1.7, 0xf39ab0); t.rect(0, 0, W, 0.86, 0xf9d2da); for (let x = 0; x < W; x += 0.36) t.rect(x, 0.06, x + 0.18, 0.78, 0xfdf4ee); t.rect(0, 0.78, W, 0.88, 0x7fcdb8); const C = [0xf39ab0, 0x9adfc4, 0xfbe08a, 0x8a5636, 0xd6b0ec, 0xffb27a, 0xf6f2e8, 0xc8506a]; for (let i = 0; i < 9; i++) { const x = 0.05 + i * 0.295; t.rect(x, 0.88, x + 0.26, 0.98, 0xd4dcdc); t.oval(x + 0.13, 1.0, 0.125, 0.075, C[i % 8]); } t.rect(0, 1.14, W, 1.18, 0xe6f2f0); for (const x of [0.02, 0.9, 1.78, 2.64]) t.rect(x, 0.88, x + 0.03, 1.16, 0xc4d4d2); for (let k = 0; k < 4; k++) t.taper(0.3 + k * 0.1, 1.18, 1.42, 0.03, 0.09, 0xe0a050); },
    gym(t) { t.line(0.12, 0.1, 1.15, 0.1, 0.12, 0x24282c); t.line(0.98, 0.1, 1.12, 1.25, 0.07, 0xc4ccd0); t.line(0.66, 1.05, 1.12, 1.15, 0.06, 0xc4ccd0); t.rect(1.0, 1.2, 1.24, 1.42, 0x16181c); t.rect(1.03, 1.25, 1.21, 1.38, 0x6af0d0); t.line(0.44, 0.16, 0.58, 0.56, 0.11, 0x24344a); t.line(0.76, 0.2, 0.6, 0.58, 0.11, 0x24344a); t.taper(0.6, 0.56, 1.32, 0.26, 0.38, 0xf0603a); t.line(0.72, 1.2, 0.92, 0.98, 0.075, SKIN[2]); t.oval(0.63, 1.52, 0.1, 0.13, SKIN[2]); t.oval(0.62, 1.59, 0.105, 0.07, 0x2a1a12); t.rect(1.6, 0.42, 2.5, 0.5, 0xc23a2c); t.rect(1.68, 0, 1.74, 0.42, 0x2a2e32); t.rect(2.36, 0, 2.42, 0.42, 0x2a2e32); for (const x of [1.72, 2.4]) t.line(x, 0.42, x, 1.05, 0.05, 0xc4ccd0); t.line(1.48, 1.02, 2.62, 1.02, 0.035, 0xe0e4e6); for (const x of [1.54, 2.56]) { t.oval(x, 1.02, 0.045, 0.21, 0x17191c); } },
    gallery(t) { t.rect(0.35, 0, 0.8, 0.95, 0xfaf8f2); t.oval(0.58, 1.2, 0.14, 0.25, 0xc89a3c); t.oval(0.58, 1.2, 0.055, 0.12, 0x2a2826); t.rect(1.35, 0.36, 2.45, 0.44, 0x2a2826); t.rect(1.42, 0, 1.47, 0.36, 0x2a2826); t.rect(2.33, 0, 2.38, 0.36, 0x2a2826); t.line(1.9, 0.02, 1.83, 0.86, 0.13, 0x24303c); t.line(2.03, 0.02, 2.0, 0.86, 0.13, 0x24303c); t.taper(1.92, 0.82, 1.42, 0.32, 0.4, 0xb8b0a0); t.oval(1.92, 1.58, 0.095, 0.125, 0x3a2418); },
    hotel(t, R) { person(t, 0.72, 1.05, 0x3a1a24, 0); person(t, 1.32, 1.05, 0x3a1a24, 1, 1.62); t.rect(0.15, 0, 1.75, 1.04, 0x5a3422); for (let x = 0.2; x < 1.7; x += 0.38) { t.rect(x, 0.12, x + 0.34, 0.92, 0x7a4a30); t.rect(x + 0.04, 0.16, x + 0.3, 0.88, 0x69402a); } t.rect(0.1, 1.02, 1.8, 1.1, 0xd8c8a8); t.rect(0.3, 1.1, 0.34, 1.3, 0xc8a05a); t.taper(0.32, 1.28, 1.48, 0.28, 0.16, 0xffe2a4); t.rect(2.02, 0.06, 2.62, 0.44, 0x2f5f5a); t.rect(2.02, 0.4, 2.62, 0.86, 0x3a746e); t.rect(1.96, 0.06, 2.08, 0.6, 0x28504c); t.rect(2.56, 0.06, 2.68, 0.6, 0x28504c); void R; },
    office(t, R) { person(t, 0.6, 1.0, 0x24303c, 2); t.rect(0.1, 0, 1.2, 1.0, 0xe6eae8); t.rect(0.1, 0, 1.2, 0.1, 0x3a4448); t.rect(0.06, 0.96, 1.24, 1.04, 0x3a4448); t.rect(0.16, 0.48, 1.14, 0.51, 0x7ad0e4); t.rect(0.86, 1.04, 1.1, 1.24, 0x1c2226); for (const x of [1.45, 1.85, 2.25]) { t.rect(x, 0, x + 0.12, 0.98, 0xaab4b8); t.rect(x, 0.94, x + 0.12, 1.0, 0x5fe08a); t.rect(x + 0.12, 0.35, x + 0.26, 0.86, 0x9ad0e0); } pot(t, 2.52, 0, 0.13, 0.38, 0x3a4448, 0x3f7a4a, R, 11); }
};
const SHOW = {
    bar(t, R) { t.rect(0, 0, W, 0.34, 0x2c1b14); t.rect(0, 0.32, W, 0.38, 0x9a6236); for (const x of [0.3, 0.42, 0.56, 2.2, 2.34]) { const c = at([0x2f6b3a, 0x8a4a1c, 0xd8e6e0], R()); t.rect(x, 0.38, x + 0.08, 0.6, c); t.rect(x + 0.025, 0.58, x + 0.055, 0.72, c); } t.taper(1.0, 0.38, 0.53, 0.1, 0.14, 0xffb050); pot(t, 1.72, 0.38, 0.09, 0.15, 0xb06a44, 0x4f8a44, R, 9); },
    cafe(t, R) { t.rect(0, 0, W, 0.42, 0xb98a5a); t.rect(0, 0.4, W, 0.46, 0xe8dcc4); for (const [x, h, c] of [[0.42, 0.2, 0xf2b8c0], [1.12, 0.3, 0x7a4426], [2.3, 0.22, 0xf6e4b4]]) { t.rect(x - 0.02, 0.46, x + 0.02, 0.46 + h, 0xe8ecec); t.rect(x - 0.22, 0.44 + h, x + 0.22, 0.47 + h, 0xffffff); t.rect(x - 0.17, 0.47 + h, x + 0.17, 0.62 + h, c); t.rect(x - 0.17, 0.59 + h, x + 0.17, 0.63 + h, 0xfff6e8); t.oval(x, 0.65 + h, 0.03, 0.03, 0xd8303a); } for (let k = 0; k < 6; k++) t.oval(1.52 + 0.14 * (k % 3) + 0.05 * (k > 2), 0.51 + (k > 2 ? 0.09 : 0), 0.085, 0.05, 0xd0903e); void R; },
    deli(t, R) { for (const [x, y] of [[0.05, 0], [0.72, 0], [1.98, 0], [0.38, 0.3], [2.05, 0.3]]) { t.rect(x, y, x + 0.62, y + 0.22, 0xb98a52); t.rect(x, y + 0.1, x + 0.62, y + 0.12, 0x7a5630); const c = at([0xd83a2c, 0xf2a02c, 0x8ab43c, 0xf0d040, 0x7a3a6a], R()); for (let k = 0; k < 8; k++) t.oval(x + 0.06 + k * 0.072, y + 0.25 + 0.03 * (k % 2), 0.052, 0.05, c); } t.line(0.1, 1.84, W - 0.1, 1.84, 0.03, 0x3a3a3c); for (const x of [0.3, 0.5, 2.2, 2.42]) t.oval(x, 1.62, 0.06, 0.2, at([0x7a2a22, 0x9a4a32], R())); },
    restaurant(t, R) { t.taper(1.35, 0.1, 0.72, 1.12, 1.04, 0xf6f1e4); t.rect(0.8, 0.7, 1.9, 0.75, 0xffffff); for (const x of [0.42, 2.28]) { const s = x < 1 ? 1 : -1; t.rect(x - 0.2, 0.42, x + 0.2, 0.49, 0x8e2c38); t.line(x - s * 0.2, 0, x - s * 0.22, 1.02, 0.06, 0x4a2a1c); t.line(x + s * 0.17, 0, x + s * 0.17, 0.44, 0.05, 0x4a2a1c); t.rect(x - s * 0.21 - 0.03, 0.6, x - s * 0.21 + 0.03, 1.0, 0x8e2c38); } for (const x of [1.02, 1.68]) { t.oval(x, 0.765, 0.15, 0.022, 0xe2e6e2); t.taper(x + (x < 1.3 ? 0.2 : -0.2), 0.75, 0.86, 0.02, 0.03, 0xc8d8dc); t.taper(x + (x < 1.3 ? 0.2 : -0.2), 0.86, 1.0, 0.1, 0.075, 0xa83a44); } t.taper(1.35, 0.75, 0.94, 0.09, 0.12, 0x31566a); for (let k = 0; k < 9; k++) t.oval(1.35 + 0.3 * (R() - 0.5), 0.99 + 0.18 * R(), 0.05, 0.05, k % 3 ? 0xf4f0e6 : 0x4f7a44); },
    noodles(t, R) { t.rect(0, 0, W, 0.4, 0x5e1a12); t.rect(0, 0.38, W, 0.45, 0xd8a868); t.oval(0.5, 0.62, 0.15, 0.18, 0xf6f0e4); t.oval(0.5, 0.87, 0.12, 0.115, 0xf6f0e4); t.taper(0.42, 0.95, 1.03, 0.07, 0.015, 0xd8402e); t.taper(0.58, 0.95, 1.03, 0.07, 0.015, 0xd8402e); t.oval(0.5, 0.63, 0.05, 0.06, 0xe8b83c); for (let i = 0; i < 3; i++) t.taper(1.05 + i * 0.3, 0.45, 0.57, 0.13, 0.25, [0x2f4a7a, 0xc83a2a, 0xf4ece0][i]); for (const x of [2.2, 2.32, 2.44]) { t.line(x, 0.45, x + 0.03, 1.72, 0.045, 0x6a9a4a); for (let k = 0; k < 5; k++) t.line(x, 0.85 + k * 0.18, x + (k % 2 ? 0.2 : -0.17), 0.98 + k * 0.18, 0.045, 0x4f8240); } void R; },
    books(t, R) { t.rect(0, 0, W, 0.42, 0x6a4428); t.rect(0, 0.4, W, 0.47, 0x9a6a40); for (let i = 0; i < 6; i++) { const x = 0.1 + i * 0.44, h = 0.3 + 0.07 * R(), c = at(SPINE, R()); t.rect(x, 0.47, x + 0.25, 0.47 + h, c); t.rect(x + 0.04, 0.47 + h * 0.55, x + 0.21, 0.47 + h * 0.78, 0xf4ead0); } for (let k = 0; k < 6; k++) t.rect(1.92 + 0.02 * R(), 0.84 + k * 0.055, 2.24, 0.888 + k * 0.055, at(SPINE, R())); t.rect(1.86, 0.8, 2.3, 0.84, 0x9a6a40); },
    records(t, R) { t.rect(0, 0, W, 0.44, 0x24262a); t.rect(0, 0.42, W, 0.48, 0xa9743f); for (const [x, c, d] of [[0.12, 0xe8443a, 0x1a1a1c], [0.56, 0xf4c430, 0x2f5f9a], [2.16, 0x1f7f8a, 0xf6f0e0]]) { t.rect(x, 0.48, x + 0.38, 0.86, c); t.oval(x + 0.19, 0.67, 0.12, 0.12, d); t.oval(x + 0.19, 0.67, 0.035, 0.035, c); } t.rect(1.18, 0.48, 1.86, 0.6, 0x7a4a2a); t.oval(1.46, 0.63, 0.24, 0.035, 0x101012); t.line(1.76, 0.62, 1.6, 0.68, 0.025, 0xd0d4d8); t.oval(1.52, 1.05, 0.17, 0.17, 0x101012); t.oval(1.52, 1.05, 0.055, 0.055, 0xee7fa0); void R; },
    fashion(t) { const doll = (x, top, low, hat) => { t.rect(x - 0.17, 0, x + 0.17, 0.05, 0xb08a4a); t.line(x - 0.05, 0.05, x - 0.055, 0.7, 0.085, 0xe8dccb); t.line(x + 0.06, 0.05, x + 0.055, 0.7, 0.085, 0xe8dccb); t.taper(x, 0.5, 1.02, 0.46, 0.2, low); t.taper(x, 0.98, 1.44, 0.21, 0.38, top); t.line(x - 0.18, 1.4, x - 0.24, 0.92, 0.07, top); t.line(x + 0.18, 1.4, x + 0.27, 1.02, 0.07, top); t.rect(x - 0.035, 1.42, x + 0.035, 1.54, 0xe8dccb); t.oval(x, 1.63, 0.085, 0.115, 0xe8dccb); if (hat) { t.oval(x, 1.71, 0.2, 0.03, hat); t.rect(x - 0.09, 1.71, x + 0.09, 1.82, hat); } }; doll(0.62, 0xd8463a, 0x24304a, 0); doll(1.3, 0xf4e6c8, 0x2f7a74, 0xf0d090); t.rect(2.0, 0, 2.42, 0.62, 0xf4eee2); t.taper(2.21, 0.62, 0.86, 0.32, 0.26, 0x8a4a2c); t.line(2.12, 0.86, 2.21, 0.98, 0.025, 0x8a4a2c); t.line(2.3, 0.86, 2.21, 0.98, 0.025, 0x8a4a2c); },
    shoes(t, R) { for (const [x, w, h] of [[0.08, 0.5, 0.42], [0.66, 0.5, 0.74], [1.24, 0.5, 1.02], [1.82, 0.72, 0.42]]) { t.rect(x, 0, x + w, h, 0xf2eadb); t.rect(x, h - 0.05, x + w, h, 0xd8583a); const c = at([0x1f2328, 0xd8402e, 0x2f6fae, 0x2f8a6a, 0xf2a32c], R()); for (let k = 0; k < (w > 0.6 ? 2 : 1); k++) { const u = x + 0.08 + k * 0.32; t.rect(u, h, u + 0.31, h + 0.05, 0xffffff); t.taper(u + 0.1, h + 0.04, h + 0.24, 0.2, 0.13, c); t.oval(u + 0.21, h + 0.085, 0.1, 0.06, c); t.line(u + 0.1, h + 0.12, u + 0.19, h + 0.12, 0.02, 0xffffff); } } },
    jeweller(t) { t.rect(0, 0, W, 0.62, 0x1c2238); t.rect(0, 0.6, W, 0.66, 0xc8a05a); for (const [x, h] of [[0.4, 0.42], [1.08, 0.56], [1.76, 0.42], [2.34, 0.5]]) { t.taper(x, 0.66, 0.66 + h * 0.62, 0.3, 0.13, 0x2e2a40); t.oval(x, 0.66 + h * 0.36, 0.15, h * 0.28, 0x2e2a40); t.rect(x - 0.05, 0.66 + h * 0.5, x + 0.05, 0.66 + h, 0x2e2a40); for (let k = 0; k < 7; k++) { const a = Math.PI * (1.08 + 0.84 * k / 6); t.oval(x + 0.1 * Math.cos(a), 0.66 + h * 0.62 + 0.17 * Math.sin(a), 0.02, 0.022, 0xffe6a0); } t.oval(x, 0.66 + h * 0.62 - 0.21, 0.028, 0.034, 0xbff2ff); } for (let x = 0.68; x < W; x += 0.68) { t.rect(x - 0.05, 0.66, x + 0.05, 0.72, 0xf4ead4); t.oval(x, 0.74, 0.03, 0.03, 0xffe6a0); } },
    florist(t, R) { for (const [x, y, s] of [[0.2, 0, 1], [0.6, 0, 1.1], [1.02, 0, 0.9], [2.0, 0, 1], [2.42, 0, 1.2], [0.4, 0.5, 1]]) { if (y) t.rect(x - 0.2, 0, x + 0.2, y, 0x9a7048); t.taper(x, y, y + 0.36, 0.22, 0.32, at([0x9fb0b4, 0x6f8f98, 0xc4623c], R())); const c = at(BLOOM, R()); for (let k = 0; k < 8; k++) t.line(x, y + 0.34, x + 0.34 * (R() - 0.5), y + 0.55 + 0.25 * R() * s, 0.03, 0x3f7a3c); for (let k = 0; k < 14; k++) t.oval(x + 0.4 * (R() - 0.5), y + 0.56 + 0.32 * R() * s, 0.058, 0.055, k % 5 ? c : 0xf8f0dc); } for (const x of [1.5, 2.2]) for (let k = 0; k < 10; k++) t.oval(x + 0.26 * (R() - 0.5), 1.86 - 0.4 * R(), 0.05, 0.065, at([0x4f8a44, 0x35683a, 0x79aa58], R())); },
    icecream(t) { t.taper(0.55, 0.12, 0.98, 0.06, 0.5, 0xe0a050); for (let k = 0; k < 4; k++) { t.line(0.44 + k * 0.05, 0.4, 0.35 + k * 0.13, 0.95, 0.018, 0xb87830); } t.rect(0.4, 0, 0.7, 0.13, 0xf4eee6); t.oval(0.55, 1.08, 0.31, 0.24, 0xf39ab0); t.oval(0.55, 1.4, 0.25, 0.21, 0x9adfc4); t.oval(0.55, 1.67, 0.17, 0.15, 0xfdf4e2); t.oval(0.55, 1.84, 0.05, 0.05, 0xe0303a); for (const x of [1.62, 2.28]) { t.rect(x - 0.025, 0, x + 0.025, 0.72, 0xd8dcdc); t.rect(x - 0.16, 0, x + 0.16, 0.04, 0xd8dcdc); t.rect(x - 0.19, 0.7, x + 0.19, 0.8, x < 2 ? 0xf39ab0 : 0x7fcdb8); } },
    gym(t, R) { for (const [x, c] of [[0.3, 0xe05030], [0.62, 0x2a2e34], [0.96, 0x2f8f9a]]) { t.oval(x, 0.15, 0.13, 0.145, c); t.line(x - 0.09, 0.26, x - 0.05, 0.38, 0.04, 0x2a2e34); t.line(x + 0.09, 0.26, x + 0.05, 0.38, 0.04, 0x2a2e34); t.line(x - 0.06, 0.38, x + 0.06, 0.38, 0.04, 0x2a2e34); } t.oval(2.12, 0.33, 0.33, 0.33, 0x2a2e34); t.oval(2.12, 0.33, 0.24, 0.24, 0x9aa6ac); t.oval(2.12, 0.33, 0.05, 0.05, 0x17191c); t.line(2.12, 0.33, 1.78, 0.82, 0.07, 0xe05030); t.line(1.78, 0.82, 1.6, 0.04, 0.06, 0xe05030); t.line(1.62, 0.03, 2.32, 0.03, 0.06, 0x2a2e34); t.rect(1.66, 0.86, 1.92, 0.93, 0x17191c); t.line(2.2, 0.55, 2.26, 1.08, 0.055, 0xe05030); t.line(2.12, 1.1, 2.36, 1.12, 0.05, 0x17191c); void R; },
    gallery(t) { t.rect(0.3, 0, 0.72, 0.72, 0xfaf8f4); t.taper(0.51, 0.72, 0.98, 0.14, 0.32, 0x24566a); t.taper(0.51, 0.96, 1.26, 0.32, 0.12, 0x24566a); t.rect(1.75, 0, 2.3, 0.4, 0xfaf8f4); t.line(1.86, 0.4, 2.04, 1.18, 0.08, 0xc8502c); t.line(2.2, 0.4, 1.96, 1.42, 0.08, 0xc8502c); t.oval(2.0, 1.3, 0.2, 0.2, 0xc8502c); t.oval(2.0, 1.3, 0.11, 0.11, 0xf4ece0); },
    hotel(t, R) { pot(t, 0.42, 0, 0.19, 0.44, 0xd8c8a8, 0x3f7a4a, R, 22); t.rect(1.7, 0.12, 2.4, 0.46, 0xa8643c); t.rect(1.76, 0.44, 2.34, 0.92, 0xbc7448); t.rect(1.62, 0.12, 1.76, 0.64, 0x94562f); t.rect(2.34, 0.12, 2.48, 0.64, 0x94562f); for (const x of [1.68, 2.42]) t.rect(x - 0.02, 0, x + 0.02, 0.12, 0x2a1a12); t.rect(1.27, 0, 1.31, 1.42, 0xc8a05a); t.rect(1.14, 0, 1.44, 0.04, 0xc8a05a); t.taper(1.29, 1.4, 1.72, 0.42, 0.24, 0xffe2a8); },
    office(t, R) { for (const x of [0.5, 2.15]) { t.rect(x - 0.4, 0, x + 0.4, 0.48, 0x56626a); t.rect(x - 0.4, 0.44, x + 0.4, 0.5, 0x7a868c); for (let k = 0; k < 24; k++) t.line(x - 0.34 + 0.68 * R(), 0.48, x - 0.4 + 0.8 * R(), 0.72 + 0.4 * R(), 0.05, at([0x3f7a4a, 0x2f5f3c, 0x68985a], R())); } }
};
// Paints both layers into the bytes of an array texture. A generator: one yield per tile, each well under 1 ms.
export function* paintShops(data, size, layer) {
    const q = size / 4, e = size / 8, put = (t, l, x0, y0) => { for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const p = j * t.w + i, o = (l * size * size + (y0 + j) * size + x0 + i) * 4; for (let c = 0; c < 3; c++) data[o + c] = Math.max(0, Math.min(255, Math.round(t.c[p * 3 + c]))); data[o + 3] = Math.round(Math.max(0, Math.min(1, t.a[p])) * 255); } };
    for (let i = 0; i < TRADES.length; i++) {
        const id = TRADES[i], col = i % 4, row = i >> 2, b = new Tile(q, q, W, TILE.wall);
        b.wall = true; b.c.fill(226); BACK[id](b, random(100 + i)); put(b, layer, col * q, row * q); yield;
        for (const [make, h, up] of [[ROOM, TILE.piece, 0], [SHOW, TILE.show, 4]]) { const t = new Tile(q, e, W, h); make[id](t, random(200 + 40 * up + i)); t.bleed(); put(t, layer + 1, col * q, (row + up) * e); yield; }
    }
}

// ---- the room. Per trade: two wall colours (the variants lie between them), the light [r, g, b, strength], and
// [height of the counter or table, its distance from the pane, kind of lamp, kind of floor].
// Lamps: 0 strips in the ceiling, 1 pendants, 2 red lanterns, 3 a chandelier. Floors: 0 boards, 1 chequered, 2 stone.
const LOOK = {
    bar: [0x6a3a30, 0x2f5a58, [1.0, 0.62, 0.34, 0.74], [1.1, 2.3, 1, 0], 0x4a3022], cafe: [0xe6cfa8, 0x9cc4b0, [1.0, 0.80, 0.56, 0.82], [1.1, 2.4, 1, 1], 0xb8a184], deli: [0xe8e2c8, 0xbcd4b4, [1.0, 0.95, 0.84, 0.86], [1.22, 2.0, 0, 1], 0xc4c0b0],
    restaurant: [0x9a4a3a, 0x3f5a4c, [1.0, 0.70, 0.42, 0.78], [0.76, 1.8, 1, 0], 0x6a4630], noodles: [0xc8b490, 0xa85a40, [1.0, 0.74, 0.46, 0.88], [1.03, 2.0, 2, 2], 0x6a5c50], books: [0xc8a878, 0x7a8a78, [1.0, 0.80, 0.54, 0.82], [0.78, 2.0, 0, 0], 0x8a6240],
    records: [0xd87a3a, 0x4a4a78, [0.96, 0.78, 0.72, 0.76], [0.84, 2.0, 0, 0], 0x4a4a50], fashion: [0xefe4d4, 0xc8a8a0, [1.0, 0.90, 0.76, 0.86], [0.7, 2.2, 0, 2], 0xd0c4b0], shoes: [0xd8c8a8, 0x6a8a98, [1.0, 0.93, 0.80, 0.84], [0.5, 2.1, 0, 0], 0xa88a64],
    jeweller: [0x2c3450, 0x4a2c3c, [1.0, 0.86, 0.60, 0.66], [1.02, 2.0, 1, 2], 0x2f3040], florist: [0xb8cca0, 0xe0d0b0, [0.98, 0.95, 0.80, 0.84], [0, 2.2, 0, 2], 0x8a8a7a], icecream: [0xf8c4cc, 0xa8e0cc, [0.96, 0.96, 1.0, 0.86], [0.98, 1.9, 1, 1], 0xf0e0da],
    gym: [0x5a6a78, 0xb05a3c, [0.78, 0.92, 1.0, 0.84], [0, 2.3, 0, 2], 0x34383e], gallery: [0xf6f4ee, 0xe0e2e6, [1.0, 0.95, 0.86, 0.84], [0, 2.6, 0, 2], 0xb8b2a6], hotel: [0xc89a68, 0x8a5a4a, [1.0, 0.76, 0.46, 0.84], [1.07, 2.6, 3, 1], 0xc4a884], office: [0xd0d6d6, 0xa8b8c0, [0.84, 0.93, 1.0, 0.76], [1.02, 2.5, 0, 2], 0x9aa0a0]
};
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, F = v => (+v).toFixed(4);
export const DEPTH = 4.8, SHOWN = 0.55;      // metres from the pane to the back wall and to the window display
export const shopForm = trade => LOOK[TRADES[trade]][3][1];      // and to what stands in the room
// How high the window display of each trade reaches (shops_check.mjs S1 compares it with the picture): nothing to look up above it.
export const TOPS = { bar: 0.95, cafe: 1.01, deli: 1.9, restaurant: 1.25, noodles: 1.78, books: 1.19, records: 1.25, fashion: 1.84, shoes: 1.31, jeweller: 1.25, florist: 1.9, icecream: 1.9, gym: 1.19, gallery: 1.54, hotel: 1.72, office: 1.13 };
// A uniform: a constant array of this size would be set up again for every pixel of the city.
export const shopUniform = () => { const rgb = h => [lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255)]; return { value: new Float32Array(TRADES.flatMap(t => { const [a, b, lamp, form, floor] = LOOK[t]; return [...rgb(a), TOPS[t], ...rgb(b), 0, ...rgb(floor), 0, ...lamp, ...form]; })) }; };
// Before a material is drawn: how wide a pixel is, seen from the eye.
export const measure = uniform => (renderer, scene, camera) => { const target = renderer.getRenderTarget(); uniform.value = 2 / (camera.projectionMatrix.elements[5] * (target ? target.height : renderer.domElement.height)); };
export function shopGlsl({ layer, low = false }) {
    return `
uniform float uPixel;      // the angle of a pixel (measure)
uniform vec4 uShop[ 80 ];      // of each trade: two colours of the walls, the floor, the light, the form (shopUniform)
// A piece of the atlas: f in the tile, along the wall mirrored from tile to tile, so that a long room has no seam.
vec4 shopTile( float layer, vec2 at, float rows, vec2 f, float lod, float edge ) {
    float k = floor( f.x ), u = f.x - k;
    if ( mod( k, 2.0 ) > 0.5 ) u = 1.0 - u;
    vec2 e = vec2( 2.0, 0.5 * rows ) * edge;
    return textureLod( uLayers, vec3( ( at + clamp( vec2( u, f.y ), e, 1.0 - e ) ) * vec2( 0.25, 1.0 / rows ), layer ), lod );
}
vec3 shopRoom( vec2 p, vec2 size, float trade, float variant, vec3 d, float px, float dist, vec3 day ) {
    int id = int( clamp( trade, 0.0, 15.0 ) + 0.5 );
    trade = float( id );
    vec4 lamp = uShop[ id * 5 + 3 ], form = uShop[ id * 5 + 4 ];
    vec3 ground = uShop[ id * 5 + 2 ].rgb, wall = mix( uShop[ id * 5 ].rgb, uShop[ id * 5 + 1 ].rgb, 0.5 * variant ), glow = lamp.rgb * lamp.a * mix( 0.34, 1.0, smoothstep( 0.0, 0.25, uNight ) );
    vec3 mean = mix( wall, ground, 0.4 ) * ( glow * 0.46 + day * 0.07 );
    if ( dist > 75.0 ) return mean;
    // Walls, floor and ceiling of one room over the whole width of the shop.
    vec3 inv = 1.0 / max( abs( d ), vec3( 0.02 ) );
    float tx = ( d.x > 0.0 ? size.x - p.x : p.x ) * inv.x, ty = ( d.y > 0.0 ? size.y - p.y : p.y ) * inv.y, tz = ${F(DEPTH)} * inv.z, t = max( min( tx, min( ty, tz ) ), 0.0 );
    vec3 at = vec3( p, 0.0 ) + d * t;
    float texels = float( textureSize( uLayers, 0 ).x ), one = ${F(W)} * 4.0 / texels, reach = px / max( dist, 0.5 ), shift = 0.31 * variant;
    // A pixel as wide as w metres takes the mip level whose texel is that wide, never one that mixes two tiles. A whole
    // level, the same for everything in the room: half the texture reads, and no eye sees the difference.
    float fine = log2( max( reach * ( dist + form.y ), 1e-5 ) / one ), lod = floor( clamp( fine + 0.85, 0.0, 3.0 ) ), edge = exp2( lod ) / texels;
    vec2 tile = vec2( mod( trade, 4.0 ), floor( trade * 0.25 ) );
    // Far away the outlines of things are as soft as their mip level, or they would flicker.
    float blur = 0.30 * clamp( fine * 0.6 + 0.1, 0.0, 1.0 );
    // From the front to the back: what is seen so far, and how much still shows of what lies behind it.
    vec3 seen = vec3( 0.0 ), lit = vec3( 0.0 );
    float left = 1.0;
${low ? '' : `    // The window display.
    vec2 q = p + d.xy / d.z * ${F(SHOWN)};
    if ( ${F(SHOWN)} < d.z * t && q.y < min( uShop[ id * 5 ].w + 16.0 * edge, ${F(TILE.show)} ) ) {
        vec4 s = shopTile( ${F(layer + 1)}, tile + vec2( 0.0, 4.0 ), 8.0, vec2( q.x / ${F(W)} + shift, q.y / ${F(TILE.show)} ), lod, edge );
        float a = smoothstep( 0.32 - blur, 0.68 + blur, s.a ); seen = a * s.rgb * ( glow * ( 0.52 + 0.14 * q.y ) + day * 0.30 ); left = 1.0 - a;
    }
    // Lamps hang between the window and the counter.
    if ( form.z > 0.5 && ${F(1.5)} < d.z * t && left > 0.02 && p.y + d.y / d.z * 1.5 > 1.6 ) {
        vec2 l = p + d.xy / d.z * 1.5;
        float each = form.z > 2.5 ? 3.6 : 1.2, x = ( fract( l.x / each + 0.5 * step( 2.5, form.z ) + 0.3 * step( form.z, 2.5 ) ) - 0.5 ) * each, y = l.y - 2.34, w = max( reach * ( dist + 1.5 ), 0.004 );
        float body, bright;
        if ( form.z < 1.5 ) { body = smoothstep( w, - w, abs( x ) - 0.17 + 0.62 * clamp( y, 0.0, 0.2 ) ) * smoothstep( - w, w, y ) * smoothstep( w, - w, y - 0.2 ); bright = smoothstep( w, - w, length( vec2( x, y + 0.01 ) ) - 0.075 ) * ( 1.0 - body ); }
        else if ( form.z < 2.5 ) { body = 0.0; bright = smoothstep( w, - w, length( vec2( x, y * 0.82 ) ) - 0.19 ); }
        else { vec2 r = vec2( x, y * 2.4 ); body = smoothstep( w, - w, abs( length( r ) - 0.44 ) - 0.03 ); bright = smoothstep( w, - w, length( vec2( ( fract( x / 0.17 ) - 0.5 ) * 0.17, y + 0.02 - 0.18 * ( 1.0 - x * x * 4.0 ) ) ) - 0.05 ) * step( abs( x ), 0.44 ); }
        float cord = clamp( 0.008 / w, 0.0, 1.0 ) * smoothstep( w, 0.0, abs( x ) - 0.004 ) * step( 0.1, y );
        float hide = max( body, cord );
        seen += left * ( mix( vec3( 0.03 * hide ), form.z > 1.5 && form.z < 2.5 ? vec3( 0.95, 0.13, 0.06 ) * ( 0.75 + 0.25 * cos( x * 24.0 ) ) * glow.r * 1.05 : lamp.rgb * glow.r * 1.25, bright ) + lamp.rgb * glow.r * 0.10 * exp( - 9.0 * ( x * x + y * y ) ) );
        left *= ( 1.0 - hide ) * ( 1.0 - bright );
    }
`}    vec2 b = p + d.xy / d.z * form.y;
    if ( left > 0.02 && form.y < d.z * t && b.y < ${F(TILE.piece)} ) {
        vec4 s = shopTile( ${F(layer + 1)}, tile, 8.0, vec2( b.x / ${F(W)} + shift * 1.7 + 0.35, b.y / ${F(TILE.piece)} ), lod, edge );
        float a = smoothstep( 0.32 - blur, 0.68 + blur, s.a ); seen += left * a * s.rgb * ( glow * ( 0.72 + 0.18 * b.y ) + day * 0.16 ); left *= 1.0 - a;
    }
    // What stands before it may leave nothing to see of the room.
    if ( left > 0.02 ) {
    vec3 c;
    float deep = 1.0 - 0.10 * at.z, own = 0.0;
    if ( t == ty ) {
        if ( d.y > 0.0 ) { float wide = min( reach * ( dist + at.z ) * max( 1.0, 0.4 * abs( d.z ) * inv.y ), 0.36 ); c = mix( wall, vec3( 0.80 ), 0.55 ) * 0.62; if ( form.z < 0.5 ) own = 0.75 * smoothstep( 0.42 + wide, 0.37 - wide, abs( fract( at.z * 0.55 + 0.1 ) - 0.5 ) * 2.0 ) * smoothstep( 0.04, 0.10, abs( fract( at.x / 1.8 ) - 0.5 ) * 2.0 - 0.1 ); }
        else {
            vec2 q = form.w < 0.5 ? vec2( at.x * 5.5, 0.5 ) : at.xz / ( form.w < 1.5 ? 0.45 : 0.9 );
            float soft = 1.0 - smoothstep( 14.0, 40.0, dist );
            c = ground * ( form.w < 0.5 ? 1.0 - 0.28 * soft * step( fract( q.x ), 0.10 ) : form.w < 1.5 ? 1.0 - 0.45 * soft * mod( floor( q.x ) + floor( q.y ), 2.0 ) : 1.0 - 0.18 * soft * max( step( fract( q.x ), 0.03 ), step( fract( q.y ), 0.03 ) ) );
            // The shade under what stands there.
            c *= 1.0 - 0.45 * smoothstep( 0.7, 0.0, abs( at.z - form.y - 0.25 ) ); c *= 1.0 - 0.35 * smoothstep( 0.5, 0.0, abs( at.z - ${F(SHOWN)} ) );
        }
    } else {
        vec4 s = shopTile( ${F(layer)}, tile, 4.0, vec2( ( t == tz ? at.x : at.z + 0.9 ) / ${F(W)} + shift, min( at.y / ${F(TILE.wall)}, 1.0 ) ), lod, edge );
        if ( at.y > ${F(TILE.wall)} ) s = vec4( 0.75, 0.75, 0.75, 0.0 );
        c = s.rgb * mix( wall, vec3( 1.0 ), smoothstep( 0.1, 0.45, s.a ) );
        own = 0.55 * smoothstep( 0.62, 0.95, s.a );
        c *= 1.0 - 0.25 * smoothstep( 0.5, 0.0, at.y );
        if ( t != tz ) c *= 0.80;
    }
    lit = c * ( glow * ( deep * 0.80 + own ) + day * 0.10 );
    // The top of the counter or table, then its front with who stands behind it.
    if ( form.x > 0.0 && d.y < 0.0 ) {
        float s = ( form.x - p.y ) / d.y, z = d.z * s;
        if ( p.y > form.x && z > form.y && z < form.y + 0.7 && s < t ) lit = mix( ground, vec3( 0.62, 0.56, 0.48 ), 0.6 ) * ( glow * 0.95 + day * 0.10 );
    }
    }
    lit = seen + left * lit;
    return mix( lit, mean, 0.3 * smoothstep( 12.0, 32.0, dist ) + 0.7 * smoothstep( 32.0, 75.0, dist ) );
}`;
}

// ---- outside. What may stand before a shop of each trade; every set is about 1.9 m wide.
// deep: metres from front to back; wall: it stands against the shopfront, otherwise out in the open.
export const SET = {
    bistro: { mesh: 'seats', mask: 0b0010011, deep: 0.9, hx: 0.95 }, bistroPlain: { mesh: 'seats', mask: 0b0000011, deep: 0.8, hx: 0.95 }, square: { mesh: 'seats', mask: 0b0101100, deep: 0.9, hx: 0.95 }, squarePlain: { mesh: 'seats', mask: 0b0001100, deep: 0.8, hx: 0.95 }, high: { mesh: 'seats', mask: 0b1000000, deep: 0.7, hx: 0.85 },
    menu: { mesh: 'goods', mask: 0b00001, deep: 0.55, hx: 1.0, wall: true }, flowers: { mesh: 'goods', mask: 0b00010, deep: 0.62, hx: 0.75, wall: true }, fruit: { mesh: 'goods', mask: 0b00100, deep: 0.62, hx: 0.95, wall: true }, books: { mesh: 'goods', mask: 0b01000, deep: 0.55, hx: 0.75, wall: true }, planters: { mesh: 'goods', mask: 0b10000, deep: 0.5, hx: 0.95, wall: true }
};
export const SET_KINDS = Object.keys(SET);
export const SETS = { bar: ['high'], cafe: ['bistro', 'bistroPlain', 'menu'], deli: ['fruit'], restaurant: ['square', 'squarePlain', 'menu'], noodles: ['high', 'menu'], books: ['books'], records: [], fashion: [], shoes: [], jeweller: ['planters'], florist: ['flowers'], icecream: ['bistroPlain', 'bistro', 'menu'], gym: [], gallery: ['menu'], hotel: ['planters'], office: ['planters'] };
export const setMask = kind => 8 + SET[kind].mask;
// Pools of the city meshes: radius in metres and most instances. A plan keeps a set only where no camera sees more.
export const SET_FAR = 50, SET_CAP = { seats: 9, shades: 9, goods: 8 };
export const poolsOf = kind => SET[kind].mesh === 'goods' ? ['goods'] : SET[kind].mask & 0b110000 ? ['seats', 'shades'] : ['seats'];
export function crowd() {
    const near = {}, R = SET_FAR + 7.1;
    // Counts per mesh on a 10 m grid of camera points that repeats after 1280 m; false if the set at (x, z) would overfill one of them.
    return (kind, x, z) => {
        const mesh = SET[kind].mesh, n = near[mesh] ||= new Uint8Array(128 * 128), cap = SET_CAP[mesh];
        for (const add of [0, 1]) for (let i = Math.ceil((x - R) / 10); i * 10 <= x + R; i++) for (let j = Math.ceil((z - R) / 10); j * 10 <= z + R; j++) if ((i * 10 - x) ** 2 + (j * 10 - z) ** 2 <= R * R) { const k = (i & 127) * 128 + (j & 127); if (add) n[k]++; else if (n[k] >= cap) return false; }
        return true;
    };
}
export const CLOTH = [0xf2e8d2, 0xc4533a, 0x2f7a78, 0xe2ab42, 0x33527a];
// Boxes that stop a person or a car: [u, v, half u, half v, height] in the axes of the set (v towards the street).
export const SET_SOLID = { bistro: [[0, 0, 0.72, 0.3, 0.8]], bistroPlain: [[0, 0, 0.72, 0.3, 0.8]], square: [[0, 0, 0.75, 0.34, 0.8]], squarePlain: [[0, 0, 0.75, 0.34, 0.8]], high: [[0, 0, 0.62, 0.28, 1.05]], menu: [[-0.32, 0, 0.64, 0.24, 0.8], [0.72, 0, 0.26, 0.24, 1.0]], flowers: [[0, 0, 0.72, 0.29, 0.85]], fruit: [[0, 0, 0.92, 0.29, 0.85]], books: [[0, 0, 0.7, 0.26, 1.0]], planters: [[-0.62, 0, 0.27, 0.23, 1.0], [0.62, 0, 0.27, 0.23, 1.0]] };
// In the vertex shader: aMat.z = 10 * part + tint; an instance with iCell.w = 8 + mask shows only its own parts.
export const SET_GLSL = `if ( iCell.w > 7.5 && ( ( uint( iCell.w + 0.5 ) - 8u ) >> uint( aMat.z * 0.1 + 0.01 ) & 1u ) == 0u ) worldPosition = vec4( instanceMatrix[ 3 ].xyz, 1.0 );`;
// Adds one of the three meshes to a builder with box(), quad() and cylinder(). skin(hex, wood) -> material of the city.
export function setGeo(g, mesh, skin, fine = true) {
    let part = 0;
    const m = (hex, wood = false, tint = 0) => ({ ...skin(hex, wood), t: part * 10 + tint }), iron = 0x2c3436, n = fine ? 7 : 5, few = fine ? 5 : 4, post = fine ? 'frbl' : 'fr';
    const legs = (x, z, w, d, h, r, hex) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(x + a * w, h / 2, z + b * d, r, h / 2, r, m(hex), 0, post); };
    if (mesh === 'seats') {      // round table 0 and its chairs 1, square table 2 and its chairs 3, high table with stools 6
        g.cylinder(0, 0, 0, 0.2, 0.05, 0.05, fine ? 6 : 4, m(iron), false); g.cylinder(0, 0.04, 0, 0.03, 0.03, 0.69, 4, m(iron), false); g.cylinder(0, 0.72, 0, 0.33, 0.33, 0.03, n, m(0xe6e0d2));
        part = 1; for (const s of [-1, 1]) { const x = s * 0.62; g.cylinder(x, 0.44, 0, 0.19, 0.19, 0.035, n, m(0x9c6a3c, true)); legs(x, 0, 0.13, 0.13, 0.44, 0.013, iron); g.box(x + s * 0.18, 0.72, 0, 0.014, 0.1, 0.17, m(0x9c6a3c, true), 0, 'rlt'); for (const z of [-0.15, 0.15]) g.box(x + s * 0.18, 0.54, z, 0.012, 0.1, 0.012, m(iron), 0, post); }
        part = 2; g.box(0, 0.73, 0, 0.36, 0.022, 0.36, m(0xb07a48, true), 0, 'frblt'); legs(0, 0, 0.31, 0.31, 0.71, 0.022, 0x7a5232);
        part = 3; for (const s of [-1, 1]) { const x = s * 0.68; g.box(x, 0.45, 0, 0.2, 0.025, 0.2, m(0xb07a48, true), 0, 'frblt'); legs(x, 0, 0.18, 0.18, 0.43, 0.018, 0x7a5232); for (const y of [0.62, 0.78]) g.box(x + s * 0.2, y, 0, 0.014, 0.05, 0.2, m(0xb07a48, true), 0, 'rlt'); for (const z of [-0.18, 0.18]) g.box(x + s * 0.2, 0.64, z, 0.013, 0.2, 0.013, m(0x7a5232), 0, post); }
        part = 6; g.cylinder(0, 0, 0, 0.22, 0.05, 0.05, fine ? 6 : 4, m(iron), false); g.cylinder(0, 0.04, 0, 0.035, 0.035, 0.97, 4, m(iron), false); g.cylinder(0, 1.01, 0, 0.3, 0.3, 0.035, n, m(0x6a4028, true)); for (const s of [-1, 1]) { const x = s * 0.55; g.cylinder(x, 0.72, 0, 0.16, 0.17, 0.05, n, m(0xa8382c)); legs(x, 0, 0.11, 0.11, 0.72, 0.014, iron); }
        return g;
    }
    if (mesh === 'shades') {
        const shade = (sides, r, phase) => { const P = (k, q, y) => { const a = phase + k / sides * Math.PI * 2; return [q * Math.sin(a), y, q * Math.cos(a)]; }; g.box(0, 1.585, 0, 0.022, 0.955, 0.022, m(0xd8d2c4), 0, 'frbl'); for (let k = 0; k < sides; k++) { g.tri(P(k, r, 2.12), P(k + 1, r, 2.12), [0, 2.55, 0], m(k % 2 && sides > 4 ? 0xe4ded2 : 0xffffff, false, 1)); g.tri(P(k + 1, r, 2.12), P(k, r, 2.12), [0, 2.52, 0], m(0xb8b2a6, false, 1)); g.quad(P(k, r, 1.98), P(k + 1, r, 1.98), P(k + 1, r, 2.12), P(k, r, 2.12), m(0xf4eee2, false, 1)); } };
        part = 4; shade(8, 1.08, 0); part = 5; shade(4, 1.34, Math.PI / 4);
        return g;
    }
    // Bench with a menu board beside it.
    g.box(-0.32, 0.44, 0, 0.62, 0.025, 0.2, m(0xa8743f, true), 0, 'frblt'); for (const x of [-0.82, 0.18]) g.box(x, 0.21, 0, 0.03, 0.21, 0.17, m(iron), 0, 'frbl');
    { const A = (x, y, z) => [0.72 + x, y, z], face = m(0x1f2a2c), wood = m(0x9a6a3c, true), chalk = m(0xe8e0c8); for (const s of [1, -1]) { const q = (x0, x1, y0, y1, o, c) => { const z = y => s * (0.21 - 0.17 * y + o), a = A(x0, y0, z(y0)), b = A(x1, y0, z(y0)), e = A(x1, y1, z(y1)), f = A(x0, y1, z(y1)); if (s > 0) g.quad(a, b, e, f, c); else g.quad(b, a, f, e, c); }; q(-0.25, 0.25, 0, 1.0, 0, wood); q(-0.21, 0.21, 0.12, 0.96, 0.006, face); if (s > 0) for (let k = 0; k < 4; k++) q(-0.15, 0.15 - 0.04 * (k % 3), 0.32 + k * 0.14, 0.36 + k * 0.14, 0.012, chalk); } }
    part = 1; const crate = [[0.13, 0.24], [0.38, -0.02], [0.62, -0.24]];
    // Flowers: three steps of buckets.
    [[0.09, 0.2], [0.26, 0], [0.43, -0.2]].forEach(([h, z], r) => { g.box(0, h / 2, z, 0.72, h / 2, 0.1, m(0x8a643e, true), 0, 'frblt'); for (let i = 0; i < 3; i++) { const x = -0.48 + i * 0.48, c = BLOOM[(r * 5 + i * 2) % 6]; g.cylinder(x, h, z, 0.085, 0.115, 0.17, few, m([0x9fb0b4, 0x6f8f98, 0xc0cac6][(i + r) % 3]), false); if (fine) g.cylinder(x, h + 0.16, z, 0.11, 0.2, 0.13, 5, m(0x3f7a3c), false); g.cylinder(x, h + (fine ? 0.28 : 0.16), z, 0.21, 0.09, fine ? 0.11 : 0.23, few, m(c)); } });
    // Fruit: tilted crates on a stand.
    part = 2; crate.forEach(([h, z], r) => { for (let i = 0; i < 3; i++) { const x = -0.62 + i * 0.62; g.box(x, h, z, 0.29, 0.1, 0.13, m(0xc09a62, true), 0, r ? 'frlt' : 'frblt'); const c = [0xd83a2c, 0xf2a02c, 0x8ab43c, 0xf0d040, 0x6a3a72, 0xe8703a, 0x4f8a3c, 0xc82f45, 0xf0b848][r * 3 + i]; if (fine) for (let k = 0; k < 4; k++) g.cylinder(x - 0.2 + k * 0.133, h + 0.09, z + (k % 2 ? 0.05 : -0.04), 0.085, 0, 0.1, 5, m(c)); else g.box(x, h + 0.11, z, 0.24, 0.04, 0.09, m(c), 0, 'frt'); } }); g.box(0, 0.24, -0.16, 0.9, 0.24, 0.12, m(0x7a5632, true), 0, 'rbl');
    // A cart of books on two wheels.
    part = 3; g.box(0, 0.42, 0, 0.66, 0.05, 0.24, m(0x2f5f5a), 0, 'frblu'); g.box(0, 0.78, -0.06, 0.66, 0.02, 0.16, m(0x2f5f5a), 0, 'frblt'); for (const x of [-0.65, 0.65]) g.box(x, 0.66, 0, 0.02, 0.24, 0.24, m(0x24504c), 0, 'frblt'); const books = fine ? 9 : 5, wide = 1.26 / books; for (let r = 0; r < 2; r++) for (let i = 0; i < books; i++) { const h = 0.1 + 0.03 * ((i * 7 + r * 3) % 4) / 3; g.box(-0.63 + wide * (i + 0.5), (r ? 0.8 : 0.47) + h, r ? -0.06 : 0.04, wide / 2 - 0.01, h, 0.11, m(SPINE[(i * 3 + r * 4) % 10]), 0, fine ? 'fbt' : 'ft'); } for (const x of [-0.45, 0.45]) for (const z of [-0.2, 0.2]) g.box(x, 0.18, z, 0.15, 0.18, 0.02, m(0x3a2a20, true), 0, 'fbrl');
    // Two planters with clipped shrubs.
    part = 4; for (const x of [-0.62, 0.62]) { g.box(x, 0.21, 0, 0.23, 0.21, 0.2, m(0x5a6468), 0, 'frblt'); g.cylinder(x, 0.42, 0, 0.13, 0.25, 0.22, few + 1, m(0x3a6a38), false); g.cylinder(x, 0.64, 0, 0.25, 0.09, 0.32, few + 1, m(0x4a7f42)); }
    return g;
}
