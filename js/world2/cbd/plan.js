// T-032 L3a-1: the downtown (CBD) demo block of World 2 as data. Pure and deterministic: no THREE,
// no DOM, no random source (Node tests, the minimap and tools/world_preview import it).
// L3a-2: the block is one cell of the whole downtown (city.js), which reuses the helpers below.
// World metres, +z south, +x east. Block x -120..0, z -40..80 between the centre lines of two
// avenues and two cross streets, with a mid-block lane at z 20 (tools/world_preview/world.js).

import { TRADES, NAMES, RETAIL, tradeOf, pickTrades } from '../shops.js';

export const CBD = {
    hub: [-60, 20],
    near: 82, hysteresis: 10,                    // full kit geometry within this distance of the camera
    reach: 90, maxBodies: 60, sliceMs: 3,        // colliders and build slices as in towns
    road: 0.04, walk: 0.16,                      // paved levels above the terrain
    bay: 3.6, shop: 4.5, floor: 3.3,             // kit module (assets/kit): bay width, storey heights
    cell: 3, storey: 3.9                         // curtain-wall panel
};

// Texture layers (paint.js) used by the wall colours below.
export const LAYER = { BRICK: 0, ASHLAR: 1, STUCCO: 2, GRANITE: 3, WIN: 4, CURTAIN: 7, SHOP: 8, ASPHALT: 9, PAVING: 10, GRAVEL: 11, LOUVRE: 12, LEAF: 13, SIGNS: 14,
    GRASS: 16, HEDGE: 17, FLOWERS: 18, PLANK: 19, PICKET: 20, SETTS: 21, IRON: 22, WATER: 23, ADS: 24, TALL: 28, TILES: 30, MARQUEE: 31, SHOPS: 32, WALL: 255 };

// ---- streets: [id, ax, az, bx, bz, half carriageway]
export const STREETS = [
    { id: 'avenue-w', a: [-120, -66], b: [-120, 106], half: 10 },
    { id: 'avenue-e', a: [0, -66], b: [0, 106], half: 10 },
    { id: 'cross-n', a: [-146, -40], b: [26, -40], half: 7 },
    { id: 'cross-s', a: [-146, 80], b: [26, 80], half: 7 },
    { id: 'lane', a: [-110, 20], b: [-10, 20], half: 4 }
];
// Raised, kerbed slabs [x0, x1, z0, z1, corner radius]: the two halves of the block, then the far pavements.
export const SLABS = [
    [-110, -10, -33, 16, 3], [-110, -10, 24, 73, 3],
    [-134, -130, -33, 73, 1.5], [10, 14, -33, 73, 1.5],
    [-110, -10, -51, -47, 1.5], [-110, -10, 87, 91, 1.5],
    [-134, -130, -66, -47, 1.5], [10, 14, -66, -47, 1.5], [-134, -130, 87, 106, 1.5], [10, 14, 87, 106, 1.5]
];
export const PLAZA = [-61, -40, 26, 69];

export const rect = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
export const chamfer = (x0, x1, z0, z1, c) => [[x0 + c, z1], [x1 - c, z1], [x1, z1 - c], [x1, z0 + c], [x1 - c, z0], [x0 + c, z0], [x0, z0 + c], [x0, z1 - c]];

// Sides: 0 south (+z), 1 east (+x), 2 north (-z), 3 west (-x). front = the side with the entrance.
// wall = [layer, colour]; bay = kit window style 0-5; shop = kit shopfront 0-3; family = facade colour family.
const B = [
    { id: 'meridian', type: 'landmark', use: 'office', r: [-106, -80, -29, -3], floors: 9, front: 2, bay: 1, shop: 2, wall: [1, 0xd9d0bf], trim: 0xf3ead8, awn: 0x1f4d46, family: 'limestone', sign: 0, corner: 6 },
    { id: 'vice-tower', type: 'glass', use: 'office', r: [-78, -52, -29, -3], front: 2, shop: 3, wall: [3, 0x5b636b], trim: 0xb9c2c9, glass: 0xa9c0d0, coat: 0.5, awn: 0x27303a, family: 'blue-glass', sign: 1, helipad: true,
        tiers: [[0, 12.3, 0, 0], [12.3, 105.9, 2.5, 3], [105.9, 148.8, 5.5, 2]] },
    { id: 'brick-office', type: 'office', use: 'office', r: [-50, -36, -29, -3], floors: 12, front: 2, bay: 0, shop: 0, wall: [0, 0x96695a], trim: 0xe2cfae, awn: 0x7a3a34, family: 'red-brick', sign: 2 },
    { id: 'hotel-coral', type: 'hotel', use: 'hotel', r: [-34, -14, -29, -3], floors: 16, front: 2, bay: 4, shop: 1, wall: [2, 0xd9b3a2], trim: 0xfaf1e4, awn: 0x9c4a3c, family: 'coral-stucco', sign: 3, blade: true },
    { id: 'lane-deli', type: 'mixed', use: 'mixed', r: [-106, -86, -1, 14], floors: 3, front: 0, bay: 2, shop: 1, wall: [0, 0xb39a78], trim: 0xe9dcc2, awn: 0x2c6e49, family: 'ochre-brick', sign: 4 },
    { id: 'lane-mint', type: 'mixed', use: 'mixed', r: [-84, -65.4, -1, 14], floors: 5, front: 0, bay: 5, shop: 3, wall: [2, 0xacc4ba], trim: 0xf6f3ea, awn: 0xc28f4c, family: 'mint-stucco', sign: 5 },
    { id: 'lane-books', type: 'mixed', use: 'mixed', r: [-63, -44, -1, 14], floors: 4, front: 0, bay: 3, shop: 0, wall: [0, 0x8f7a63], trim: 0xd8c9ae, awn: 0x20344f, family: 'umber-brick', sign: 6 },
    { id: 'loft', type: 'office', use: 'office', r: [-42, -14, -1, 14], floors: 7, front: 0, bay: 1, shop: 2, wall: [0, 0x65625f], trim: 0x9aa09f, awn: 0xb98a2e, family: 'charcoal-brick', sign: 7 },
    { id: 'terrace-w', type: 'apartment', use: 'apartment', r: [-106, -84, 26, 41], floors: 6, front: 2, bay: 0, shop: 0, wall: [1, 0xc9c6be], trim: 0xf2efe6, awn: 0x8c2f39, family: 'grey-stone', sign: 14 },
    { id: 'terrace-e', type: 'mixed', use: 'mixed', r: [-82, -63.4, 26, 41], floors: 4, front: 2, bay: 5, shop: 1, wall: [2, 0xdcc798], trim: 0xfbf3df, awn: 0x31597a, family: 'yellow-stucco', sign: 11 },
    { id: 'corner-cafe', type: 'mixed', use: 'mixed', r: [-38, -14, 26, 41], floors: 5, front: 2, bay: 4, shop: 3, wall: [0, 0xa87f69], trim: 0xf0e2c8, awn: 0x1f4d46, family: 'terracotta', sign: 10 },
    { id: 'bay-residences', type: 'glass', use: 'apartment', r: [-106, -82, 43, 69], front: 0, shop: 1, wall: [1, 0xd9d4c8], trim: 0xf4f2ec, glass: 0xb0cbc4, coat: 0.38, awn: 0x4a4f55, family: 'green-glass', sign: 8, slabs: true,
        tiers: [[0, 12.3, 0, 0], [12.3, 90.3, 1.5, 0], [90.3, 113.7, 4.5, 0]] },
    { id: 'park-apartments', type: 'apartment', use: 'apartment', r: [-80, -64, 43, 69], floors: 14, front: 0, bay: 2, shop: 2, wall: [0, 0xcfc4ae], trim: 0xf5eddc, awn: 0x7a3a34, family: 'cream-brick', sign: 12 },
    { id: 'bronze-exchange', type: 'glass', use: 'office', r: [-38, -14, 43, 69], front: 0, shop: 2, wall: [3, 0x4a3f38], trim: 0x8a6a48, glass: 0xcdb193, coat: 0.5, awn: 0x3a2c22, family: 'bronze-glass', sign: 9, fins: true,
        tiers: [[0, 8.4, 0, 0], [8.4, 82.5, 1.5, 0]] }
];

// Wall runs of a tier polygon: a -> b is left to right seen from outside.
export function runs(poly) {
    return poly.map((a, i) => {
        const b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        return { a, b, len, u, n: [-u[1], u[0]], ry: Math.atan2(-u[1], u[0]) };
    });
}
export const inset = ([x0, x1, z0, z1], d) => [x0 + d, x1 - d, z0 + d, z1 - d];

export function building(d, index) {
    const [x0, x1, z0, z1] = d.r, b = { ...d, index, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
    if (d.type === 'glass') b.tiers = d.tiers.map(([y0, y1, off, cut]) => { const r = inset(d.r, off); return { y0, y1, rect: r, poly: cut ? chamfer(...r, cut) : rect(...r) }; });
    else {
        const c = d.corner, poly = c ? [[x0, z1], [x1, z1], [x1, z0], [x0 + c, z0], [x0, z0 + c]] : rect(...d.r);
        b.tiers = [{ y0: 0, y1: CBD.shop + d.floors * CBD.floor, rect: d.r, poly }];
    }
    b.h = b.tiers.at(-1).y1;
    return b;
}
// The rectangle [x0, x1, z0, z1] on top of a tier that carries the roof plant: the bounding box, or for the
// wedges of the diagonal avenue the largest box inside the polygon (their bounding box is half air).
export function roofBox(t) {
    let twice = 0; t.poly.forEach(([x, z], i) => { const q = t.poly[(i + 1) % t.poly.length]; twice += z * q[0] - x * q[1]; });
    const [x0, x1] = t.rect, w = x1 - x0;
    if (twice / 2 > 0.8 * w * (t.rect[3] - t.rect[2])) return t.rect;
    const span = x => { let lo = -Infinity, hi = Infinity; for (const { a, n } of runs(t.poly)) { const d = n[0] * (a[0] - x) + n[1] * a[1]; if (n[1] > 1e-9) hi = Math.min(hi, d / n[1]); else if (n[1] < -1e-9) lo = Math.max(lo, d / n[1]); else if (d < -1e-6) return [0, 0]; } return [lo, hi]; };
    const S = Array.from({ length: 17 }, (_, k) => [x0 + w * k / 16, ...span(x0 + w * k / 16)]);
    let best = null, most = 0;
    for (let i = 0; i < 17; i++) for (let j = i + 1; j < 17; j++) { const z0 = Math.max(S[i][1], S[j][1]), z1 = Math.min(S[i][2], S[j][2]), a = (z1 - z0) * (S[j][0] - S[i][0]); if (z1 > z0 && a > most) { most = a; best = [S[i][0], S[j][0], z0, z1]; } }
    return best;
}
// Is (x, z) inside a wall polygon, more than `m` behind every wall?
export const within = (runs, x, z, m = 0) => { for (const r of runs) if ((x - r.a[0]) * r.n[0] + (z - r.a[1]) * r.n[1] > -m) return false; return true; };
// Height up to which a wall run is hidden by neighbours less than 5 m away over most of its length.
// `all`: the buildings within 5 m of its own.
// Height of the neighbour that stands at (x, z), 0 = none.
const standing = (all, x, z) => { let top = 0; for (const o of all) if (o.tiers[0].y1 > top && x > o.r[0] && x < o.r[1] && z > o.r[2] && z < o.r[3] && within(o.tiers[0].runs, x, z)) top = o.tiers[0].y1; return top; };
function hidden(run, all) {
    if (!all.length) return 0;
    const tops = [], [ax, az] = run.a, bx = ax + run.u[0] * run.len, bz = az + run.u[1] * run.len, nx = run.n[0] * 5, nz = run.n[1] * 5;
    const x0 = Math.min(ax, bx, ax + nx, bx + nx), x1 = Math.max(ax, bx, ax + nx, bx + nx), z0 = Math.min(az, bz, az + nz, bz + nz), z1 = Math.max(az, bz, az + nz, bz + nz);
    if (!all.some(o => x1 > o.r[0] && x0 < o.r[1] && z1 > o.r[2] && z0 < o.r[3])) return 0;
    for (let k = 0; k < 10; k++) {
        const t = (k + 0.5) / 10 * run.len;
        let top = 0;
        for (let s = 1; s <= 5; s++) {
            const x = run.a[0] + run.u[0] * t + run.n[0] * s, z = run.a[1] + run.u[1] * t + run.n[1] * s;
            for (const o of all) if (o.tiers[0].y1 > top && x > o.r[0] && x < o.r[1] && z > o.r[2] && z < o.r[3] && within(o.tiers[0].runs, x, z)) top = o.tiers[0].y1;
        }
        tops.push(top);
    }
    return tops.sort((p, q) => p - q)[4];
}

// Wall runs of the buildings of one block: side, hidden height, window bays and cell numbers.
export function finish(buildings) {
    for (const b of buildings) for (const t of b.tiers) t.runs = runs(t.poly);
    for (const b of buildings) { const close = b.alone ? [] : buildings.filter(o => o !== b && o.r[0] < b.r[1] + 5 && o.r[1] > b.r[0] - 5 && o.r[2] < b.r[3] + 5 && o.r[3] > b.r[2] - 5); for (const t of b.tiers) t.runs.forEach((r, k) => {
        r.side = Math.abs(r.n[0]) > 0.99 ? (r.n[0] > 0 ? 1 : 3) : Math.abs(r.n[1]) > 0.99 ? (r.n[1] > 0 ? 0 : 2) : -1;
        r.hidden = hidden(r, close);
        // Party walls: how high the neighbour stands that touches this wall, and those that continue it at either end.
        if (close.length) { const [ax, az] = r.a, [ux, uz] = r.u, [nx, nz] = r.n, at = (s, o) => standing(close, ax + ux * s + nx * o, az + uz * s + nz * o), ends = [at(-0.06, -0.06), at(r.len + 0.06, -0.06)]; if (ends[0] || ends[1]) r.ends = ends; if (r.hidden && at(r.len / 2, 0.06)) r.party = r.hidden; }
        // Windows instead of shopfronts on the ground floor: civic and residential buildings, and the walls to a court.
        r.quiet = t.y0 === 0 && !!(b.civic || b.quiet || b.shops && !b.shops.includes(r.side));
        // Window cell numbering: the same integers in both levels of detail (lit windows match).
        r.cell = (b.index * 37 + k * 11) % 251;
        const m = isCurtain(b, t) ? CBD.cell : CBD.bay;
        r.bays = m === CBD.cell ? Math.max(1, Math.round(r.len / m)) : Math.max(0, Math.floor((r.len - 0.35) / m));
        r.pier = m === CBD.cell ? 0 : (r.len - r.bays * m) / 2;
    }); }
}
// ---- T-036: the shops of a street wall. run.shops = [{ from, n (bays), trade, variant, sign (-1: none), code }].
// The sign over the door names the shop behind it, over all its bays; a lobby takes one or three. The other
// shops get a trade that no neighbour has, round the corner and next door as well, and about half a name of it.
export const SIGNS = ['MERIDIAN', 'VICE TOWER', 'NORTH & CO', 'HOTEL CORAL', 'LANE DELI', 'MINT BAR', 'PALM BOOKS', 'LOFT GYM',
    'BAY LIVING', 'BRONZE EXCH.', 'CAFE SOL', 'NOODLE 88', 'PARK COURT', 'SNEAKERS', 'FLORA', 'RECORDS'];
const CELL = 16;   // uv of a shopfront: u = 16 * trade + bay in the shop, floor(v) = bays + 8 * variant (material.js)
export const shopU = (s, j) => s.trade * CELL + j - s.from;
export function layShops(buildings, seed) {
    const list = [], hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + seed * 0.0137) * 43758.5453; return s - Math.floor(s); };
    for (const b of buildings) {
        if (b.type === 'home' || b.civic || b.quiet) continue;
        const e = entranceOf(b), glassy = b.type === 'glass';
        b.tiers[0].runs.forEach((r, k) => {
            if (b.tiers[0].y0 || r.quiet || r.hidden || !r.bays) return;
            const add = (from, n, trade, sign) => { const P = s => [r.a[0] + r.u[0] * s, r.a[1] + r.u[1] * s], s = { from, n, trade, sign, variant: 0, near: [], b, ends: [P(r.pier + from * CBD.bay), P(r.pier + (from + n) * CBD.bay)] }; list.push(s); r.shops.push(s); };
            const fill = (from, n) => { for (let q = 0; n > 0; q++) { let w = n < 5 ? n : n === 5 ? 2 + (hash(b.index, k * 7 + q) < 0.5 ? 1 : 0) : 2 + Math.floor(3 * hash(b.index, k * 7 + q)); if (n - w === 1) w++; add(from, w, -1, -1); from += w; n -= w; } };
            r.shops = [];
            if (r.n !== e.n) { fill(0, r.bays); return; }
            const trade = tradeOf(SIGNS[b.sign]), lobby = trade >= RETAIL;
            let n = Math.min(r.bays, lobby ? glassy || r.bays > 4 ? 3 : 1 : r.bays < 6 ? r.bays : 5), from = Math.max(0, Math.min(r.bays - n, e.bay - (n >> 1)));
            if (from === 1) { from = 0; n++; }
            if (r.bays - from - n === 1) n++;
            fill(0, from); add(from, n, trade, b.sign); fill(from + n, r.bays - from - n);
        });
    }
    list.forEach((s, i) => { for (let j = 0; j < i; j++) { const o = list[j]; if (Math.abs(s.ends[0][0] - o.ends[0][0]) < 60 && s.ends.some(p => o.ends.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 6))) { s.near.push(j); o.near.push(i); } } });
    // Two doors side by side do not name the same trade: the later building takes another name of its kind.
    list.forEach((s, i) => { if (s.sign < 0) return; for (let k = 0; k < 16 && s.near.some(j => j < i && list[j].trade === s.trade); k++) { const n = (s.sign + 1 + k) % 16, t = tradeOf(SIGNS[n]); if (t >= RETAIL === s.trade >= RETAIL && !s.near.some(j => list[j].trade === t)) { s.b.sign = s.sign = n; s.trade = t; } } });
    pickTrades(list, seed);
    for (const s of list) {
        const name = SIGNS.findIndex(n => NAMES[n] === TRADES[s.trade]);
        if (s.sign < 0 && name >= 0 && hash(s.from + s.ends[0][0], s.ends[0][1]) < 0.75) s.sign = name;
    }
    // Kept without what was only needed to choose (new objects: deleting fields would make each of them a hash table).
    for (const b of buildings) for (const r of b.tiers[0].runs) if (r.shops) r.shops = r.shops.map(({ from, n, trade, variant, sign }) => ({ from, n, trade, variant, sign, code: n + 8 * variant }));
}
// Curtain wall above the podium of a glass building, unless the tier says otherwise.
export const isCurtain = (b, t) => t.curtain ?? (b.type === 'glass' && t !== b.tiers[0]);
// The door: the middle bay of the front wall (the cut corner of the landmark, the diagonal of a wedge).
export function entranceOf(b) {
    const all = b.tiers[0].runs, r = all.find(q => b.corner ? q.side === -1 : q.side === b.front) || all.reduce((p, q) => q.len > p.len ? q : p), mid = Math.floor(r.bays / 2), t = r.pier + (mid + 0.5) * CBD.bay;
    return { building: b.index, x: r.a[0] + r.u[0] * t, z: r.a[1] + r.u[1] * t, n: r.n, u: r.u, ry: r.ry, bay: mid, wide: b.type === 'glass' };
}

export const atDoor = (e, x, z, margin) => { const dx = x - e.x, dz = z - e.z, n = dx * e.n[0] + dz * e.n[1]; return n > -1 && n < 5 && Math.abs(dx * e.u[0] + dz * e.u[1]) < margin; };

export function planBlock() {
    const buildings = B.map(building);
    finish(buildings);
    layShops(buildings, 36);
    // ---- street furniture. ry turns local +z towards the carriageway.
    const props = [], free = [];
    const S = Math.PI, E = Math.PI / 2;
    // Doors keep 3 m of pavement clear of posts and trees.
    const entrances = buildings.map(entranceOf);
    const put = (kind, x, z, ry, margin = 2.4) => {
        if (margin && entrances.some(e => atDoor(e, x, z, margin))) { free.push([kind, x, z]); return; }
        props.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ry });
    };
    // Along a kerb: lamps every 22 m, two trees between them, a bench and a bin on every other gap.
    function kerb(x0, z0, ux, uz, len, ry, trees = true) {
        const n = Math.round(len / 22), step = len / n, ix = -Math.sin(ry), iz = -Math.cos(ry);
        for (let k = 0; k <= n; k++) {
            const at = t => [x0 + ux * t, z0 + uz * t];
            put('lamp', ...at(k * step), ry, 1.5);
            if (k === n || !trees) continue;
            put('tree', ...at((k + 1 / 3) * step), ry); put('tree', ...at((k + 2 / 3) * step), ry);
            const [bx, bz] = at((k + 0.5) * step);
            if (k % 2 === 0) { put('bench', bx + ix * 0.1, bz + iz * 0.1, ry + S); const [cx, cz] = at((k + 0.5) * step + 1.9); put('bin', cx, cz, ry); }
        }
    }
    kerb(-104, -32.1, 1, 0, 88, S); kerb(-104, 72.1, 1, 0, 88, 0);
    kerb(-109.1, -28, 0, 1, 39, -E); kerb(-109.1, 29, 0, 1, 39, -E);
    kerb(-10.9, -28, 0, 1, 39, E); kerb(-10.9, 29, 0, 1, 39, E);
    kerb(-104, -47.9, 1, 0, 88, 0, false); kerb(-104, 87.9, 1, 0, 88, S, false);
    kerb(-130.9, -28, 0, 1, 96, E, false); kerb(10.9, -28, 0, 1, 96, -E, false);
    // Lane: bollards on both kerbs; block corners: bollards round the crossings.
    for (let x = -104; x <= -16; x += 4) for (const z of [15.5, 24.5]) put('bollard', x, z, 0, 1.4);
    for (const [x, z] of [[-108, -31], [-12, -31], [-108, 71], [-12, 71]]) for (const [a, c] of [[0, 1.6], [1.6, 0]])
        put('bollard', x + Math.sign(x + 60) * (a - 0.4), z + Math.sign(z - 20) * (c - 0.4), 0, 0);
    // Plaza: trees in planters, benches facing the middle, lamps.
    const planters = [];
    const [px0, px1, pz0, pz1] = PLAZA, pcx = (px0 + px1) / 2;
    for (const z of [34, 45, 56]) for (const x of [px0 + 4.5, px1 - 4.5]) { planters.push([x, z, 1.5, 1.5]); props.push({ kind: 'tree', x, z, ry: 0, y: 0.55 }); put('bench', x + (x < pcx ? 2.4 : -2.4), z, x < pcx ? E : -E, 0); }
    planters.push([pcx, 45, 2.2, 5]);
    for (const z of [39.5, 50.5, 62]) for (const x of [px0 + 4.5, px1 - 4.5]) put('lamp', x, z, x < pcx ? E : -E, 0);
    for (const x of [px0 + 6.6, px1 - 6.6]) put('bin', x, 62, 0, 0);
    return { buildings, entrances, props, planters, streets: STREETS, slabs: SLABS, plaza: PLAZA, spawn: [-56, -48.4], facing: 0, dropped: free.length };
}
