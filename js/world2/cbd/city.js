// T-032 L3a-2: the whole downtown of World 2 as data (streets, blocks, buildings, street furniture).
// Pure and deterministic: no THREE, no DOM, one seed. World metres, +z south, +x east.
//
// A street grid of 120 m cells aligned to the L3a-1 demo block (cell 'D', plan.js, unchanged). TYPES is
// the ring map: distance from the core plus noise, frozen as text. Cells on hills (south-west), on the
// freeway stub (north-east) and at the far corners are countryside ('.'): no street, no slab.
// Heights are metres above `base`; where the terrain rises above it (up to 1.4 m at the west and
// north edges) streets, courts and houses follow with `lift`. South of z 200 the land falls to the
// river: the city keeps its level there and ends in a quay wall.
import { TRADES, SET, SETS, SET_KINDS, SET_SOLID, crowd } from '../shops.js';
import { CBD, LAYER, PLAZA, planBlock, building, finish, layShops, entranceOf, atDoor, rect, chamfer, inset, within } from './plan.js';
import { park } from './parks.js';
import { edgeBlock, edgeWedge, lowCourts, outlying } from './outskirts.js';
import { solids } from './solids.js';
import { planSignals } from './signals.js';
import { SQUARE, decoTower, square, advertise } from './bright.js';

export const CITY = { x0: -840, z0: -880, pitch: 120, n: 10, core: [-180, -220], seed: 20261222,
    load: 900, unload: 1100,                                  // m from the edge of the grid to the player
    circus: { x: -180, z: -220, outer: 42, inner: 21 }, diagonal: 11,
    quay: { x0: -360, x1: 372, z0: 325, z1: 345, east: 200, side: 365 } };
// C core, M mid-rise, E low-rise, S blocks of flats and townhouses, p last rows on open land, P park, Q park at the edge,
// H city hall plaza, O roundabout, D demo block, '.' countryside. Rows from north (z -880) to south.
export const TYPES = ['..ppSSppp.', '.ppSPESSSp', 'ppSEEEEESS', 'pSEMMMPEPS', 'pQMMMCMMES', 'pSEPCOCHES', 'SEEMMCMMEE', 'SSEEMMDESS', '.SSEPMEPSS', '...SSSSSSS'];
export const RING = { C: 'core', O: 'core', M: 'mid', D: 'mid', H: 'mid', E: 'low', P: 'park', Q: 'park', S: 'suburb', p: 'sparse', '.': 'country', W: 'works', K: 'market', Y: 'stadium', G: 'grove' };
const URBAN = 'CMEPHODWKY', GARDEN = 'SQ';
// T-050 (?grow=1): the blocks that ../grow adds west of the grid (columns i < 0) and in its empty western cells; null: none.
// Their types: W warehouses, Y stadium (two by two cells), K market square, G park on the open land.
let GROW = null;
const type = (i, j) => GROW?.type(i, j) ?? (i < 0 || j < 0 || i >= CITY.n || j >= CITY.n ? '.' : TYPES[j][i]);
export const isDiagonal = (i, j) => i + j === 10 && 'MES'.includes(type(i, j));

const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- convex polygons (the winding of plan.js: outward normal = [-u.z, u.x])
export function clip(poly, nx, nz, d) {       // keeps nx x + nz z <= d
    const out = [];
    poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length], p = nx * a[0] + nz * a[1] - d, q = nx * b[0] + nz * b[1] - d;
        if (p <= 1e-9) out.push(a);
        if (p < -1e-9 && q > 1e-9 || p > 1e-9 && q < -1e-9) out.push([a[0] + (b[0] - a[0]) * p / (p - q), a[1] + (b[1] - a[1]) * p / (p - q)]);
    });
    return out;
}
export const area = poly => { let s = 0; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; s += a[1] * b[0] - a[0] * b[1]; }); return s / 2; };
export const edges = poly => poly.map((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return { a, b, l, n, d: n[0] * a[0] + n[1] * a[1] }; });
export function contains(poly, x, z, m = 0) {
    for (let i = 0, n = poly.length; i < n; i++) { const a = poly[i], b = poly[i + 1 === n ? 0 : i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = -(b[1] - a[1]) / l, q = (b[0] - a[0]) / l; if (!(p * x + q * z <= p * a[0] + q * a[1] + m)) return false; }
    return true;
}
// Bounds [x0, x1, z0, z1] of a polygon; do two of them miss each other?
const extent = poly => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, z] of poly) { if (x < a) a = x; if (x > b) b = x; if (z < c) c = z; if (z > d) d = z; } return [a, b, c, d]; };
const apart = (p, q) => p[0] >= q[1] || p[1] <= q[0] || p[2] >= q[3] || p[3] <= q[2];
const shrink = (poly, m) => edges(poly).reduce((p, e) => clip(p, e.n[0], e.n[1], e.d - m), poly);
// The parts of convex polygons outside a convex hole.
export function carve(polys, hole) {
    const E = edges(hole), out = [], B = extent(hole);
    for (let p of polys) {
        if (apart(extent(p), B)) { out.push(p); continue; }
        const common = E.reduce((q, e) => q.length > 2 ? clip(q, e.n[0], e.n[1], e.d) : q, p);
        if (common.length < 3 || area(common) < 0.02) { out.push(p); continue; }
        for (const e of E) {
            const o = clip(p, -e.n[0], -e.n[1], -e.d);
            if (o.length > 2 && area(o) > 0.002) out.push(o);
            p = clip(p, e.n[0], e.n[1], e.d);
        }
    }
    return out;
}
const disc = (x, z, r, n, phase = 0) => Array.from({ length: n }, (_, k) => { const a = phase + k / n * Math.PI * 2; return [x + r * Math.sin(a), z + r * Math.cos(a)]; });
// A strip of half width h along a -> b.
const strip = (ax, az, bx, bz, h) => { const l = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / l * h, (bz - az) / l * h]; return [[ax + u[1], az - u[0]], [ax - u[1], az + u[0]], [bx - u[1], bz + u[0]], [bx + u[1], bz - u[0]]]; };
const wind = p => area(p) < 0 ? p.slice().reverse() : p;
// Rounded outline `d` metres inside a convex polygon with corner radius r (same point count for all d).
export function rounded(poly, r, d) {
    const E = edges(poly), out = [];
    E.forEach((f, i) => {
        const e = E[(i + E.length - 1) % E.length], det = e.n[0] * f.n[1] - e.n[1] * f.n[0], p = e.d - r, q = f.d - r, cx = (p * f.n[1] - q * e.n[1]) / det, cz = (e.n[0] * q - f.n[0] * p) / det;
        const a0 = Math.atan2(e.n[0], e.n[1]); let da = Math.atan2(f.n[0], f.n[1]) - a0; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI;
        for (let k = 0; k <= 4; k++) out.push([cx + (r - d) * Math.sin(a0 + da * k / 4), cz + (r - d) * Math.cos(a0 + da * k / 4)]);
    });
    return out;
}

// ---- facades: [family, wall layer, wall, trim, awning]
const { BRICK, ASHLAR, STUCCO, GRANITE } = LAYER;
export const MASONRY = [['rust-brick', BRICK, 0x9c5f49, 0xe6d6ba, 0x31597a], ['sand-stone', ASHLAR, 0xd6c4a0, 0xf4ead2, 0x7a3a34], ['pearl-stucco', STUCCO, 0xd8d4ca, 0xfaf6ec, 0x2c6e49], ['plum-brick', BRICK, 0x7e5a58, 0xd9c8b4, 0xc28f4c],
    ['slate-stone', ASHLAR, 0x8f979c, 0xd8dcdc, 0x8c2f39], ['peach-stucco', STUCCO, 0xe2bd9c, 0xfbf1e0, 0x1f4d46], ['wheat-brick', BRICK, 0xc2a273, 0xf0e4c8, 0x7a3a34], ['sage-stucco', STUCCO, 0xb4c0a0, 0xf4f1e2, 0xb98a2e],
    ['ivory-stone', ASHLAR, 0xe6dfcd, 0xfaf4e4, 0x20344f], ['cocoa-brick', BRICK, 0x75594b, 0xcdb99c, 0x9c4a3c], ['sky-stucco', STUCCO, 0xa9bcc6, 0xf2f3ee, 0x7a3a34], ['rose-stone', ASHLAR, 0xc9a596, 0xf0dfd0, 0x4a4f55],
    ['ash-brick', BRICK, 0x9a958c, 0xe4dfd2, 0x1f4d46], ['lemon-stucco', STUCCO, 0xe0cf8e, 0xfcf5dc, 0x31597a], ['clay-brick', BRICK, 0xb4775a, 0xf0dcc0, 0x20344f], ['graphite-stone', ASHLAR, 0x6e7276, 0xb4b8b8, 0xb98a2e]];
// [family, glass, coating, podium layer, podium, trim, awning]
const GLASS = [['steel-glass', 0x9db4c6, 0.5, GRANITE, 0x4f575e, 0xaeb8c0, 0x27303a], ['teal-glass', 0x8fb8b2, 0.45, GRANITE, 0x3f4f50, 0xb4c4c0, 0x1f4d46], ['smoke-glass', 0x98a0ac, 0.55, GRANITE, 0x3c3f46, 0x8d949c, 0x3a2c22], ['champagne-glass', 0xd2bfa0, 0.45, ASHLAR, 0xb8a888, 0xc4ac84, 0x4a4f55],
    ['ice-glass', 0xbcd2de, 0.42, ASHLAR, 0xd0d4d4, 0xf0f2f2, 0x31597a], ['copper-glass', 0xc89a7c, 0.5, GRANITE, 0x54423a, 0x9a6c50, 0x7a3a34], ['jade-glass', 0x9ac4a8, 0.42, STUCCO, 0xd8d8cc, 0xf2f2ea, 0x2c6e49], ['navy-glass', 0x7c94b8, 0.55, GRANITE, 0x343c4a, 0x9aa8bc, 0x20344f]];
const ROOF = [0x7a4a3a, 0x55575c, 0x6d5a48, 0x8a5a42, 0x46525a];

export const storeys = floors => CBD.shop + floors * CBD.floor;
export const tier = (y0, y1, poly, extra) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { y0, y1, rect: [x0, x1, z0, z1], poly, ...extra }; };
export const masonry = (f, d) => ({ wall: [f[1], f[2]], trim: f[3], awn: f[4], family: f[0], ...d });
const glazed = (f, d) => ({ type: 'glass', use: 'office', glass: f[1], coat: f[2], wall: [f[3], f[4]], trim: f[5], awn: f[6], family: f[0], ...d });
// A building from explicit tiers.
export function raise(d, tiers) {
    const xs = tiers.flatMap(t => [t.rect[0], t.rect[1]]), zs = tiers.flatMap(t => [t.rect[2], t.rect[3]]), r = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    return { ...d, r, tiers, x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2, w: r[1] - r[0], d: r[3] - r[2], h: Math.max(...tiers.map(t => t.y1)) };
}

// ---- the landmark towers of the core: eight different outlines. [x, z] = centre.
const G = k => GLASS[k], cells = n => n * CBD.storey, POD = 12.3;
const LANDMARKS = {
    // Octagon in five steps under a needle.
    spire: (x, z, front) => { const t = [tier(0, POD, rect(x - 21, x + 21, z - 21, z + 21))]; let y = POD; for (const [n, h, c] of [[16, 18.5, 7], [12, 16, 6.4], [10, 13, 5.4], [8, 9.5, 4], [6, 6, 2.5]]) { t.push(tier(y, y + cells(n), chamfer(x - h, x + h, z - h, z + h, c))); y += cells(n); } return raise(glazed(G(1), { id: 'vice-spire', landmark: 'stepped octagon with a needle', front, shop: 2, sign: 1, crown: 'needle' }), t); },
    // Two shafts on one podium, joined by a sky bridge.
    twins: (x, z, front) => { const t = [tier(0, POD, rect(x - 17, x + 17, z - 43, z + 43))]; for (const s of [-1, 1]) t.push(tier(POD, POD + cells(40), chamfer(x - 13, x + 13, z + s * 27 - 13, z + s * 27 + 13, 3))); t.push(tier(POD + cells(22), POD + cells(24), rect(x - 5, x + 5, z - 14.4, z + 14.4), { over: true, bridge: true })); return raise(glazed(G(4), { id: 'gemini-towers', landmark: 'twin towers with a sky bridge', front, shop: 3, sign: 0, crown: 'twin' }), t); },
    round: (x, z, front) => raise(glazed(G(7), { id: 'rotunda', landmark: 'cylinder with a crown ring', front, shop: 1, sign: 8, crown: 'ring' }), [tier(0, POD, rect(x - 20, x + 20, z - 20, z + 20)), tier(POD, POD + cells(40), disc(x, z, 17.5, 20, Math.PI / 20)), tier(POD + cells(40), POD + cells(43), disc(x, z, 13, 20, Math.PI / 20))]),
    // Masonry setbacks, pyramid roof.
    deco: (x, z, front) => { const t = []; let y = 0, f = 0; for (const [n, h] of [[7, 20], [13, 17], [12, 13.4], [9, 9.8], [6, 6.2]]) { const y1 = storeys(f + n); t.push(tier(y, y1, rect(x - h, x + h, z - h, z + h))); y = y1; f += n; } return raise(masonry(MASONRY[8], { id: 'empire-court', landmark: 'stone setbacks with a pyramid', type: 'tower', use: 'office', floors: 7, front, bay: 1, shop: 2, sign: 9, crown: 'pyramid' }), t); },
    twist: (x, z, front) => { const t = [tier(0, POD, rect(x - 20, x + 20, z - 20, z + 20))]; for (let k = 0; k < 9; k++) { const y = POD + cells(5 * k), h = 19.6 - 0.25 * k; t.push(tier(y, y + cells(5), disc(x, z, h, 4, Math.PI / 4 + k * 0.1745), { over: k > 0 })); } return raise(glazed(G(0), { id: 'turning-tower', landmark: 'nine storey blocks turned 10 degrees each', front, shop: 0, sign: 11, crown: 'mast' }), t); },
    // Bundled tubes: three quarters, half and a quarter of the plan go on.
    bundle: (x, z, front) => raise(glazed(G(2), { id: 'triad-centre', landmark: 'bundled tubes stepping up', front, shop: 2, sign: 6, crown: 'pair', fins: true }), [tier(0, POD, rect(x - 19, x + 19, z - 19, z + 19)), tier(POD, POD + cells(20), rect(x - 18, x + 18, z - 18, z + 18)), tier(POD + cells(20), POD + cells(33), rect(x - 18, x + 6, z - 18, z + 18)), tier(POD + cells(33), POD + cells(44), rect(x - 18, x - 6, z - 18, z + 18))])
};

// ---- blocks. Each returns building descriptors without index; cell.court, cell.drives and
// cell.trees collect what the ground and the planting need.
export function split(rnd, a, b, n, gap, vary = 0.5) { const w = Array.from({ length: n }, () => 1 + vary * (rnd() - 0.5)), s = w.reduce((p, q) => p + q), k = (b - a - gap * (n - 1)) / s; let at = a; return w.map(e => { const r = [at, at + e * k]; at += e * k + gap; return r; }); }
const pick = (rnd, list, used) => { for (let k = 0; ; k++) { const e = list[Math.floor(rnd() * list.length)]; if (!used.has(e[0]) || k > 60) { used.add(e[0]); return e; } } };

// A tower or slab of about height h on rectangle r (poly for the wedges of diagonal blocks).
// style: 'deco' or 'glass' for a tower whose kind is given.
export function block(rnd, used, r, h, front, ring, poly = null, style = '') {
    const w = Math.min(r[1] - r[0], r[3] - r[2]);
    if (style ? style === 'deco' : !poly && h > 40 && w > 17 && ring !== 'low' && rnd() < 0.62) return decoTower(rnd, pick(rnd, MASONRY, used), r, h, front);
    const glass = style === 'glass' || !poly && w > 22 && rnd() < (ring === 'core' ? 0.6 : ring === 'mid' ? (h > 40 ? 0.5 : 0.1) : 0), shop = Math.floor(rnd() * 4), sign = Math.floor(rnd() * 16);
    if (glass) {
        const f = pick(rnd, GLASS, used), pod = h > 60 ? POD : 8.4, n = Math.max(6, Math.round((h - pod) / CBD.storey)), k = rnd(), t = [[0, pod, 0, 0]], look = rnd();
        if (n > 20 && k < 0.65) { const a = Math.round(n * (0.5 + 0.2 * rnd())); t.push([pod, pod + cells(a), 2, k < 0.3 ? 3 : 0], [pod + cells(a), pod + cells(n), 5 + rnd() * 1.5, k < 0.3 ? 2 : 0]); }
        else t.push([pod, pod + cells(n), 1.5, k > 0.85 ? 4 : 0]);
        const flats = look < 0.3;
        return building(glazed(f, { id: '', r, tiers: t, front, shop, sign, fins: look > 0.75, slabs: flats, use: flats ? 'apartment' : 'office' }), 0);
    }
    const f = pick(rnd, MASONRY, used), floors = Math.max(ring === 'low' ? 3 : 4, Math.round((h - CBD.shop) / CBD.floor)), use = floors < 6 ? (rnd() < 0.7 ? 'mixed' : 'apartment') : ['office', 'office', 'apartment', 'hotel'][Math.floor(rnd() * 4)];
    const d = masonry(f, { id: '', type: use, use, floors, front, bay: Math.floor(rnd() * 6), shop, sign, tank: floors > 3 && rnd() < (ring === 'low' ? 0.4 : 0.7) });
    const full = poly || rect(...r), up = floors > 11 && !poly ? Math.round(floors * (0.55 + 0.2 * rnd())) : 0;
    const tiers = up ? [tier(0, storeys(up), full), tier(storeys(up), storeys(floors), rect(...inset(r, 3 + rnd() * 1.5)))] : [tier(0, storeys(floors), full)];
    if (up) d.floors = up;
    return raise(d, tiers);
}

function coreBlock(c, rnd, used) {
    const [x0, x1, z0, z1] = c.slab, cx = c.cx, cz = c.cz, X = [x0 + 27, x1 - 27], Z = [z0 + 27, z1 - 27], out = [], k = c.i + ',' + c.j;
    // Landmarks on the lots that face the roundabout.
    const special = { '5,4': { 2: 'spire', 3: 'bundle' }, '4,5': { 1: 'round', 3: 'deco' }, '5,6': { 0: 'twist' }, '6,5': { 0: 'twins', 2: null } }[k];
    for (let q = 0; q < 4; q++) {
        const x = X[q & 1], z = Z[q >> 1], name = special[q], front = q > 1 ? 0 : 2;
        if (name === null) continue;
        if (name === 'twins') out.push(LANDMARKS.twins(x0 + 24, cz, 3));
        else if (name) out.push(LANDMARKS[name](x, z, front));
        else { const w = 17 + rnd() * 2.5, d = 17 + rnd() * 3; out.push(block(rnd, used, [x - w, x + w, z - d, z + d], 62 + rnd() * 74, front, 'core')); }
    }
    c.court = [cx - 5, cx + 5, z0 + 12, z1 - 12];
    return out;
}
function midBlock(c, rnd, used) {
    const [x0, x1, z0, z1] = c.slab, out = [], near = 1 - Math.min(1, Math.max(0, (Math.hypot(c.cx - CITY.core[0], c.cz - CITY.core[1]) - 160) / 230));
    // One tower a block and, closer to the core, one or two more on lots that do not touch it; stone and glass in turn.
    const high = Math.floor(rnd() * 6), more = near > 0.4 ? 2 : 1, extra = { 0: [2, 4], 1: [3, 5], 2: [0, 4], 3: [1, 5], 4: [2, 0], 5: [1, 3] }[high].slice(0, more);
    let q = 0, dn = 0, ds = 0;
    for (const s of [0, 1]) {
        const n = rnd() < 0.75 ? 3 : 4, deep = 32 + rnd() * 7;
        for (const [a, b] of split(rnd, x0 + 4, x1 - 4, n, 2)) {
            const d = deep - rnd() * 5, k = extra.indexOf(q), h = k >= 0 ? 50 + 20 * rnd() * (0.4 + 0.6 * near) : q === high ? 48 + 22 * rnd() * (0.4 + 0.6 * near) : 20 + rnd() * (14 + 24 * near); q++;
            out.push(block(rnd, used, s ? [a, b, z1 - 4 - d, z1 - 4] : [a, b, z0 + 4, z0 + 4 + d], h, s ? 0 : 2, 'mid', null, k < 0 ? '' : (c.i + c.j + k) % 2 && b - a > 24 ? 'glass' : 'deco'));
            if (s) ds = Math.max(ds, d); else dn = Math.max(dn, d);
        }
    }
    const a = z0 + 4 + dn + 3, b = z1 - 4 - ds - 3;
    if (b - a > 5) c.court = [x0 + 9, x1 - 9, a, b];
    return out;
}
// Street fronts wall to wall: rows on the north and south street, two houses on each side street, a gap here and
// there. Shopfronts on the streets, windows to the court.
function lowBlock(c, rnd, used) {
    const [x0, x1, z0, z1] = c.slab, out = [], D = 15 + rnd() * 3;
    const add = (r, front, shops) => {
        if (rnd() < 0.1) { c.yards.push(r); return; }
        const b = block(rnd, used, r, 9 + rnd() * 13, front, 'low');
        b.shops = shops;
        if (rnd() < 0.4) { b.crown = 'mansard'; b.roof = ROOF[Math.floor(rnd() * ROOF.length)]; b.tank = false; }
        out.push(b);
    };
    for (const s of [0, 1]) split(rnd, x0 + 4, x1 - 4, 3 + Math.floor(rnd() * 2), 0, 0.6).forEach(([a, b], k, l) => { const d = D - rnd() * 3; add(s ? [a, b, z1 - 4 - d, z1 - 4] : [a, b, z0 + 4, z0 + 4 + d], s ? 0 : 2, [s ? 0 : 2, ...(k ? [] : [3]), ...(k === l.length - 1 ? [1] : [])]); });
    for (const s of [0, 1]) for (const [a, b] of split(rnd, z0 + 4 + D + 7, z1 - 4 - D - 7, 2, 0)) { const d = 13 + rnd() * 3; add(s ? [x1 - 4 - d, x1 - 4, a, b] : [x0 + 4, x0 + 4 + d, a, b], s ? 1 : 3, [s ? 1 : 3]); }
    c.court = [x0 + 24, x1 - 24, z0 + D + 9, z1 - D - 9];
    return out;
}
// The two triangles left by the diagonal avenue: a corner house and two wedges with cut tips each.
function wedgeBlock(c, rnd, used, ring) {
    const out = [], tall = ring === 'mid';
    for (const s of [0, 1]) {
        const P = shrink(c.outlines[s], 4), xs = P.map(p => p[0]), zs = P.map(p => p[1]), g = s ? -1 : 1, ax = s ? Math.max(...xs) : Math.min(...xs), az = s ? Math.max(...zs) : Math.min(...zs), L = Math.max(...xs) - Math.min(...xs), a = 33 + rnd() * 3;
        const cut = (axis, lo, hi) => { const n = axis === 'x' ? [g, 0] : [0, g], o = axis === 'x' ? ax * g : az * g, m = [n[1], n[0]], q = axis === 'x' ? az * g : ax * g; return clip(clip(clip(P, -n[0], -n[1], -(o + lo)), n[0], n[1], o + hi), ...m, q + a); };
        const h = () => tall ? 26 + rnd() * 26 : 9 + rnd() * 12;
        const box = s ? [ax - a, ax, az - a, az] : [ax, ax + a, az, az + a];
        out.push(block(rnd, used, box, h(), s ? 0 : 2, ring));
        for (const axis of ['x', 'z']) {
            const p = cut(axis, a + 2, L - 9), t = tier(0, 1, p), star = tall && c.i === 6 && s === 0 && axis === 'x';
            const b = block(rnd, used, t.rect, star ? 84 : h(), -1, ring, p);
            if (star) Object.assign(b, { id: 'flatiron', landmark: 'wedge on the diagonal avenue', tank: false });
            out.push(b);
        }
    }
    return out;
}
// ---- the plan
export function planCity(heightAt = null, grow = null) {
    const it = citySteps(heightAt, grow);
    let r;
    while (!(r = it.next()).done);
    return r.value;
}
export function* citySteps(heightAt = null, grow = null) {
    GROW = grow;
    const { x0: X0, z0: Z0, pitch: P, n: N } = CITY, demo = planBlock(), base = heightAt ? heightAt(...CBD.hub) : 0;
    const ground = (x, z) => heightAt ? heightAt(x, z) - base : 0, cells = [], seed = CITY.seed, I0 = grow ? -grow.columns : 0;      // the first column
    let index = demo.buildings.length;

    // Streets: the class of a grid segment is that of its more urban side. Half widths in metres.
    const seg = (vertical, i, j) => { const a = vertical ? type(i - 1, j) : type(i, j - 1), b = type(i, j), has = s => s.includes(a) || s.includes(b); return a === 'Y' && b === 'Y' ? 0 : has(URBAN) ? (vertical ? 10 : 7) : has(GARDEN) ? 5 : !vertical && b === 'p' ? 3 : 0; };
    const V = [], H = [];                                  // half widths: V[i][j] line x_i beside row j, H[j][i] line z_j beside column i
    for (let i = 0; i <= N; i++) V.push(Array.from({ length: N }, (_, j) => seg(true, i, j)));
    for (let j = 0; j <= N; j++) H.push(Array.from({ length: N }, (_, i) => seg(false, i, j)));
    for (let i = I0; i < 0; i++) { V[i] = Array.from({ length: N }, (_, j) => seg(true, i, j)); for (let j = 0; j <= N; j++) H[j][i] = seg(false, i, j); }
    const nodeX = (i, j) => Math.max(V[i][j - 1] || 0, V[i][j] || 0), nodeZ = (i, j) => Math.max(H[j][i - 1] || 0, H[j][i] || 0);
    // Where the terrain rises above the base level: which cells follow it.
    const RW = N + 2 - I0, raised = new Uint8Array((N + 2) * RW), bit = (i, j) => (j + 1) * RW + i + 1 - I0;
    if (heightAt) for (let j = 0; j < N; j++) for (let i = I0; i < N; i++) { let top = 0; for (let x = -10; x <= P + 10 && top <= 0.02; x += 20) for (let z = -10; z <= P + 10; z += 20) top = Math.max(top, ground(X0 + i * P + x, Z0 + j * P + z)); raised[bit(i, j)] = top > 0.02 ? 1 : 0; }
    const lift = (x, z) => {
        if (!heightAt) return 0;
        const i = Math.min(N - 1, Math.max(I0, Math.floor((x - X0) / P))), j = Math.min(N - 1, Math.max(0, Math.floor((z - Z0) / P)));
        return raised[bit(i, j)] ? Math.max(0, ground(x, z) - 0.012) : 0;
    };
    yield;

    // ---- cells
    const complete = (c, t, i, j) => {
        if (t !== 'D') {
            c.buildings.forEach((b, k) => { b.index = c.ownIndex ? c.ownIndex + k : index++; b.id ||= `${c.ring}-${i}${j}-${b.index}`; });
            finish(c.buildings);
            if (c.ownIndex) grow.fit(c);
            layShops(c.buildings, seed + c.id);
            if (c.ownIndex) grow.name(c);
            c.entrances = c.buildings.map(b => ({ ...(c.ownIndex ? grow.entranceOf(b) : entranceOf(b)), building: b.index }));
        }
        c.buildings.forEach((b, k) => {
            b.entrance = c.entrances[k]; b.cell = c.id;
            b.lift = 0;
            // It stands on the highest point of its plot; its walls go down (`sunk`) to the lowest.
            if (c.raised || t === 'p') { const h = [...b.tiers[0].poly, [b.x, b.z]].map(p => t === 'p' ? ground(...p) : lift(...p)); b.lift = Math.max(0, ...h); b.sunk = b.lift - Math.min(...h); }
        });
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const t = type(i, j), x = X0 + i * P, z = Z0 + j * P, c = { i, j, id: j * N + i, type: t, ring: RING[t], cx: x + P / 2, cz: z + P / 2, box: [x, x + P, z, z + P], raised: !!raised[bit(i, j)],
            slab: null, outlines: [], decks: [], buildings: [], entrances: [], extras: [], court: null, yards: [], lawns: [], passages: [], drives: [], paths: [], fixed: [], rise: null, tracks: [], diagonal: isDiagonal(i, j), radius: 3 };
        cells.push(c);
        const rnd = random(seed + c.id * 7919), used = new Set();
        if (URBAN.includes(t) || GARDEN.includes(t)) {
            c.slab = [x + V[i][j], x + P - V[i + 1][j], z + H[j][i], z + P - H[j + 1][i]];
            const full = rect(...c.slab), w = CITY.diagonal * Math.SQRT2, m = c.cx + c.cz;
            c.outlines = t === 'D' ? demo.slabs.slice(0, 2).map(s => rect(s[0], s[1], s[2], s[3])) : c.diagonal ? [clip(full, 1, 1, m - w), clip(full, -1, -1, -m - w)] : [full];
        }
        const ring = c.ring;
        if (t === 'D') { c.buildings = demo.buildings; c.entrances = demo.entrances; }
        else if (t === 'C') c.buildings = coreBlock(c, rnd, used);
        else if (c.diagonal) { c.buildings = wedgeBlock(c, rnd, used, ring); if (t === 'S') edgeWedge(c, rnd); }
        else if (i + ',' + j === SQUARE.cell) c.buildings = square(c, rnd, used);
        else if (t === 'M') c.buildings = midBlock(c, rnd, used);
        else if (t === 'E') { c.buildings = lowBlock(c, rnd, used); lowCourts(c, rnd); }
        else if (t === 'S') c.buildings = edgeBlock(c, rnd);
        else if (t === 'p') c.buildings = outlying(c, rnd, ground, (px, pz) => px > x + V[i][j] + 2 && px < x + P - V[i + 1][j] - 2 && pz > z + H[j][i] + 1.5 && pz < z + P - H[j + 1][i] - 1.5 && !wild(px, pz, 3), x + V[i][j] + 7, x + P - V[i + 1][j] - 7, z + H[j][i] + 5);
        else if (t === 'H') c.buildings = cityHall(c);
        if (grow) {
            // What stood in a rebuilt cell still counts, so that every other house keeps its number and its face.
            const was = grow.was(i, j); if (was !== null) { index += was; c.buildings = grow.block(c, random(seed + 50021 + c.id * 7919)); c.ownIndex = 1000 + c.id * 16; }
        }
        complete(c, t, i, j);
        if (grow) index += grow.fewer(i, j);
        if ('CME'.includes(t)) advertise(c, random(seed + 977 + c.id * 7919));
        if (i === N - 1) yield;
    }
    if (grow) for (const c of grow.cells({ first: N * N, X0, Z0, P, V, H, raised: (i, j) => !!raised[bit(i, j)], ground, lift, random: k => random(seed + 50021 + k * 7919) })) { cells.push(c); complete(c, c.type, c.i, c.j); yield; }
    const at = (i, j) => i >= 0 ? cells[j * N + i] : grow?.at(cells, i, j), cellAt = (i, j) => i < I0 || j < 0 || i >= N || j >= N ? null : at(i, j) || null;
    for (const c of cells) { if (c.ring === 'park') park(c, random(CITY.seed + 31 + c.id * 7919)); surface(c, demo); if (c.raised && c.slab) for (const e of c.extras) e.lift = e.level ? e.lift : lift(e.x, e.z); if (c.i === N - 1) yield; }

    // ---- street surfaces: [polygon] of asphalt, no overlap; the slabs stand on their own.
    const asphalt = [], lanes = [], streets = [];
    for (let i = I0; i <= N; i++) for (let j = 0; j < N; j++) if (V[i][j]) {
        const x = X0 + i * P, a = Z0 + j * P + nodeZ(i, j), b = Z0 + (j + 1) * P - nodeZ(i, j + 1);
        asphalt.push(rect(x - V[i][j], x + V[i][j], a, b));
        streets.push({ id: `x${i}-${j}`, a: [x, Z0 + j * P], b: [x, Z0 + (j + 1) * P], half: V[i][j], from: a, to: b });
    }
    for (let j = 0; j <= N; j++) for (let i = I0; i < N; i++) if (H[j][i]) {
        const z = Z0 + j * P, a = X0 + i * P + nodeX(i, j), b = X0 + (i + 1) * P - nodeX(i + 1, j);
        (H[j][i] === 3 ? lanes : asphalt).push(rect(a, b, z - H[j][i], z + H[j][i]));
        streets.push({ id: `z${j}-${i}`, a: [X0 + i * P, z], b: [X0 + (i + 1) * P, z], half: H[j][i], from: a, to: b });
    }
    const nodes = {};
    for (let i = I0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = X0 + i * P, z = Z0 + j * P, h = nodeX(i, j), k = nodeZ(i, j); if (h && k) { nodes[i * 100 + j] = rect(x - h, x + h, z - k, z + k); asphalt.push(nodes[i * 100 + j]); } }
    // Inside the blocks: corners that the rounding leaves open, the lane of the demo block, the diagonal, the circus.
    for (const c of cells) if (c.slab) {
        const all = [rect(...c.slab)];
        if (c.type === 'O') asphalt.push(...c.road);
        else {
            if (c.outlines.length > 1 || c.type === 'D') asphalt.push(...c.outlines.reduce((p, o) => carve(p, o), all));
            for (const o of c.outlines) { const r = rounded(o, c.radius, 0), m = rounded(o, c.radius, c.radius), n = r.length / 5; for (let k = 0; k < n; k++) asphalt.push(...[0, 1, 100, 101].reduce((p, d) => nodes[c.i * 100 + c.j + d] ? carve(p, nodes[c.i * 100 + c.j + d]) : p, [[r[k * 5], o[k], r[k * 5 + 4], m[k * 5]]])); }
        }
    }
    const diagonal = { a: [-600, 200], b: [240, -640], half: CITY.diagonal };
    // Country roads: polylines on the terrain, half width 4. The eastern one ends 32 m short of the East Gate lane.
    const roads = [{ id: 'west', pts: [[-840, -280], [-900, -268], [-960, -246], [-1030, -250], [-1100, -270]] }, { id: 'south-west', pts: [[-600, 200], [-660, 222], [-720, 226], [-790, 200], [-850, 160]] },
        { id: 'north-east', pts: [[240, -640], [290, -690], [330, -716], [385, -730]] }, { id: 'east', pts: [[360, -280], [420, -282], [470, -290], [500, -298]] }];
    if (grow) grow.roads(roads);
    for (const r of roads) r.path = smooth(r.pts);
    streets.push({ id: 'diagonal-sw', a: diagonal.a, b: [-210, -190], half: 11 }, { id: 'diagonal-ne', a: [-150, -250], b: diagonal.b, half: 11 }, { id: 'demo-lane', a: [-110, 20], b: [-10, 20], half: 4 });
    yield;

    // ---- paved level above the base at (x, z), or null on open terrain.
    const Q = CITY.quay, O = CITY.circus;
    function pavedAt(x, z) {
        if (x > Q.x0 && x < Q.x1 && z >= Q.z0 && z < Q.z1 || x >= Q.side && x < Q.x1 && z > Q.east && z < Q.z1) return CBD.walk;
        if (x < X0 + I0 * P - 10 || x > X0 + N * P + 10 || z < Z0 - 10 || z > Z0 + N * P + 10) return null;
        const i = Math.min(N - 1, Math.max(I0, Math.floor((x - X0) / P))), j = Math.min(N - 1, Math.max(0, Math.floor((z - Z0) / P))), c = I0 ? at(i, j) : cells[j * N + i], s = c ? c.slab : null;
        if (s && x >= s[0] && x <= s[1] && z >= s[2] && z <= s[3]) {
            if (c.type === 'O') { const r2 = (x - O.x) ** 2 + (z - O.z) ** 2; return r2 < O.inner ** 2 || r2 > O.outer ** 2 && Math.abs(x - O.x + z - O.z) > CITY.diagonal * Math.SQRT2 ? CBD.walk : CBD.road; }
            const q = c.solid;
            for (let k = 0; k < q.length; k++) if (inOutline(q[k], x, z)) return CBD.walk;
            return CBD.road;
        }
        const inX = x >= X0 + I0 * P && x <= X0 + N * P, inZ = z >= Z0 && z <= Z0 + N * P;
        if (s && inX && inZ) return CBD.road;
        // Beside open country only the street itself is paved.
        const li = Math.round((x - X0) / P), lj = Math.round((z - Z0) / P), dx = Math.abs(x - X0 - li * P), dz = Math.abs(z - Z0 - lj * P);
        if (inZ && V[li][j] && dx <= V[li][j] || inX && H[lj][i] && dz <= H[lj][i] || dx <= nodeX(li, lj) && dz <= nodeZ(li, lj)) return CBD.road;
        return null;
    }
    // With the arch of a park bridge ([x, z, half width, half length, top]).
    const bridges = cells.filter(c => c.rise).map(c => c.rise);
    const floorAt = (x, z) => { const f = pavedAt(x, z); if (f === null) return null; for (let k = 0; k < bridges.length; k++) { const b = bridges[k], v = (z - b[1]) / b[3]; if (Math.abs(x - b[0]) < b[2] && Math.abs(v) < 1) return f + b[4] * (1 - v * v); } return f + lift(x, z); };

    // ---- planting and furniture, packed per cell (index N * N = outside the grid).
    const slanted = (i, j) => { const c = i >= 0 && j >= 0 && i < N && j < N && cells[j * N + i]; return !!c && (c.diagonal || c.type === 'O'); };
    const { signals, crossings } = planSignals({ V, H, nodeX, nodeZ, n: N, i0: I0, x0: X0, z0: Z0, pitch: P, slanted, pavedAt });
    const { props, lines } = furniture({ I0, cellAt, signals, cells, demo, floorAt, pavedAt, ground, lift, V, H, nodeX, nodeZ, roads, streets });
    yield;
    const buildings = cells.flatMap(c => c.buildings);
    return { grow, cells, at, buildings, streets, asphalt, lanes, roads, diagonal, floorAt, pavedAt, lift, ground, base, props, lines, signals, crossings, demo, V, H, nodeX, nodeZ, spawn: demo.spawn, facing: demo.facing };
}

// Corners cut twice, then points about 6 m apart.
function smooth(pts) {
    for (let k = 0; k < 2; k++) pts = [pts[0], ...pts.slice(1).flatMap((b, i) => { const a = pts[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), pts.at(-1)];
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let q = 1; q <= n; q++) out.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); }
    return out;
}
function cityHall(c) {
    const [x0, x1, z0] = c.slab, x = (x0 + x1) / 2, z = z0 + 24;
    return [raise(masonry(MASONRY[8], { id: 'city-hall', landmark: 'civic hall with a dome', type: 'civic', use: 'civic', floors: 3, front: 0, bay: 1, shop: 0, sign: 9, civic: true, crown: 'dome' }),
        [tier(0, storeys(3), rect(x - 34, x + 34, z - 13, z + 13)), tier(storeys(3), storeys(4), rect(x - 15, x + 15, z - 11, z + 11))])];
}

// ---- ground of one cell: decks = non-overlapping convex polygons at pavement level.
// m: pave, lawn, court, plaza, path, drive, water, soil.
const roundHole = (x, z, r, n = 16) => disc(x, z, r, n);
function surface(c, demo) {
    const t = c.type;
    if (!c.slab) return;
    c.solid = c.outlines.map(o => outline(o, c.radius));
    if (t === 'O') return circus(c);
    if (c.lay) return c.lay(c);
    const put = (polys, m) => { for (const p of polys) if (p.length > 2 && area(p) > 0.02) c.decks.push({ poly: p, m }); };
    const holes = [];
    if (t === 'D') holes.push([rect(PLAZA[0] + 0.6, PLAZA[1] - 0.6, PLAZA[2] + 0.5, PLAZA[3] + 0.5), 'plaza']);
    if ('CMES'.includes(t)) { if (c.court) holes.push([rect(...c.court), 'ES'.includes(t) ? 'lawn' : 'court']); for (const y of c.yards) holes.push([rect(...inset(y, 0.5)), 'lawn']); for (const y of c.lawns) holes.push([rect(...y), 'lawn']); }
    for (const o of c.outlines) {
        const inner = rounded(o, c.radius, 0.32);
        if ('PQH'.includes(t)) {
            const lawn = rounded(o, c.radius, 2.4);
            c.ringed = 2.4;
            if (t === 'H') { plaza(c, put, lawn); continue; }
            put([lawn], 'lawn');
            continue;
        }
        let rest = [inner];
        for (const [h, m] of holes) { if (!c.outlines.length || !contains(o, h[0][0], h[0][1])) continue; put([h], m); rest = carve(rest, h); }
        put(rest, 'pave');
    }
    if (t === 'D') for (const p of demo.planters) c.extras.push({ kind: 'planter', x: p[0], z: p[1], hx: p[2], hz: p[3] });
    if ('CM'.includes(t) && c.court) { const [a, b, z0, z1] = c.court, n = t === 'C' ? 0 : Math.floor((b - a) / 16); if (t === 'C') for (let z = z0 + 8; z < z1 - 6; z += 14) c.extras.push({ kind: 'planter', x: c.cx, z, hx: 1.5, hz: 1.5 }); else for (let k = 0; k < n; k++) c.extras.push({ kind: 'planter', x: a + 8 + k * 16, z: (z0 + z1) / 2, hx: 1.5, hz: 1.5 }); }
}
function circus(c) {
    const { x, z, outer: R, inner: r } = CITY.circus, w = CITY.diagonal, [x0, x1, z0, z1] = c.slab, full = rect(...c.slab), ring = disc(x, z, R, 48), slash = strip(x - 90, z + 90, x + 90, z - 90, w), S = wind(slash);
    c.radius = 0;
    c.decks = carve(carve([full], ring), S).map(poly => ({ poly, m: 'plaza' }));
    c.decks.push({ poly: disc(x, z, r - 0.4, 32), m: 'lawn' });
    c.road = carve([ring], disc(x, z, r, 32)).concat(carve([edges(full).reduce((p, e) => clip(p, e.n[0], e.n[1], e.d), S)], ring));
    c.curbs = [disc(x, z, r, 32)];
    // Kerb lines of the two outer pieces, open polylines: rectangle side, avenue side, arc.
    const E = [];
    for (const g of [1, -1]) {        // g 1: north-west piece
        const pts = [], k = w * Math.SQRT2, a0 = Math.PI * (g > 0 ? 1.25 : 0.25), da = Math.acos(w / R);
        for (let q = 0; q <= 24; q++) { const a = a0 + da - 2 * da * q / 24; pts.push([x + R * Math.sin(a), z + R * Math.cos(a)]); }
        const line = g > 0 ? [[x0, 0], [0, z0]] : [[x1, 0], [0, z1]];
        const pa = [line[0][0], x + z - g * k - line[0][0]], pb = [x + z - g * k - line[1][1], line[1][1]];
        E.push([pb, [line[0][0], line[1][1]], pa, ...(Math.hypot(pts[0][0] - pa[0], pts[0][1] - pa[1]) < Math.hypot(pts.at(-1)[0] - pa[0], pts.at(-1)[1] - pa[1]) ? pts : pts.reverse())]);
    }
    c.curbs.push(...E.map(wind));
    c.extras.push({ kind: 'monument', x, z });
    for (const g of [-1, 1]) for (const a of [-0.55, 0, 0.55]) { const t = Math.PI * 1.25 + a + (g > 0 ? 0 : Math.PI); c.extras.push({ kind: 'planter', x: x + (R + 7) * Math.sin(t), z: z + (R + 7) * Math.cos(t), hx: 1.5, hz: 1.5 }); }
}
function plaza(c, put, lawn) {
    const [x0, x1, z0, z1] = c.slab, x = c.cx, beds = [];
    for (const s of [-1, 1]) for (const k of [0, 1]) beds.push(rect(x + s * 30 - 13, x + s * 30 + 13, z1 - 50 + k * 22, z1 - 34 + k * 22));
    let rest = [lawn];
    for (const b of beds) { put([b], 'lawn'); rest = carve(rest, b); }
    put(rest, 'plaza');
    c.beds = beds;
    c.extras.push({ kind: 'fountain', x, z: z1 - 34 }, ...[-1, 1].flatMap(s => [0, 1, 2].map(k => ({ kind: 'flag', x: x + s * (8 + k * 4), z: z0 + 45 }))));
}
// A rounded convex outline prepared for point tests: [nx, nz, d] per edge, [cx, cz, n0, n1] per corner.
function outline(poly, r) {
    const E = edges(poly);
    return { r, e: Float64Array.from(E.flatMap(q => [q.n[0], q.n[1], q.d])), c: Float64Array.from(E.flatMap((f, i) => { const e = E[(i + E.length - 1) % E.length], det = e.n[0] * f.n[1] - e.n[1] * f.n[0], p = e.d - r, q = f.d - r; return [(p * f.n[1] - q * e.n[1]) / det, (e.n[0] * q - f.n[0] * p) / det, ...e.n, ...f.n]; })) };
}
function inOutline(o, x, z) {
    const e = o.e, c = o.c;
    for (let k = 0; k < e.length; k += 3) if (e[k] * x + e[k + 1] * z > e[k + 2]) return false;
    for (let k = 0; k < c.length; k += 6) {   // beyond both tangent points of a corner: inside its arc?
        const dx = x - c[k], dz = z - c[k + 1];
        if (dx * dx + dz * dz <= o.r * o.r) continue;
        const s = Math.sign(c[k + 2] * c[k + 5] - c[k + 3] * c[k + 4]);
        if ((c[k + 2] * dz - c[k + 3] * dx) * s > 0 && (dx * c[k + 5] - dz * c[k + 4]) * s > 0) return false;
    }
    return true;
}

// Too close to something else out there: the river bank, World 2 highways and lanes, the country roads.
const AVOID = [[318, -840, 700, -760], [391, -172, 461, -219], [461, -219, 560, -67], [560, -67, 700, -100], [520, -909, 594, -860], [520, -909, 600, -1012], [500, -298, 700, -230], [532, -304, 600, -370], [593, -863, 760, -730],
    [-840, -280, -960, -246], [-960, -246, -1100, -270], [-600, 200, -720, 226], [-720, 226, -850, 160], [240, -640, 330, -716], [330, -716, 385, -730], [360, -280, 500, -298]];
function wild(x, z, m) {
    if (GROW?.keep(x, z, m)) return true;
    if (z > 300 - m * 0.3) return true;
    for (const [ax, az, bx, bz] of AVOID) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if ((x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2 < (m + 9) ** 2) return true; }
    return false;
}

// ---- furniture
export const KINDS = ['tree', 'lamp', 'bench', 'bin', 'bollard', 'rail', 'car', 'van', 'signal', 'set'];
const WHITE = 0xe6e6e0, YELLOW = 0xe0a92c, IRON = 0x4b4b4d, SOIL = 0x54402e, BAND = 0x8e8478;
export const cellIndex = (x, z) => { const i = Math.floor((x - CITY.x0) / CITY.pitch), j = Math.floor((z - CITY.z0) / CITY.pitch); return GROW && GROW.cell(i, j) || (i < 0 || j < 0 || i >= CITY.n || j >= CITY.n ? CITY.n * CITY.n + (GROW ? GROW.count : 0) : j * CITY.n + i); };
function furniture({ I0, cellAt, signals, cells, demo, floorAt, pavedAt, ground, lift, V, H, nodeX, nodeZ, roads }) {
    const { x0: X0, z0: Z0, pitch: P, n: N } = CITY, E = Math.PI / 2, S = Math.PI, B = cells.length + 1;
    const lists = Object.fromEntries([...KINDS, 'mark', 'pool'].map(k => [k, Array.from({ length: B }, () => [])]));
    const cellOf = cellIndex, stops = [];   // stops: kerb that stays free of parked cars, [x, z, radius]
    const put = (kind, x, z, ry = 0, y = 0, size = 1) => { const f = floorAt(x, z); lists[kind][cellOf(x, z)].push(x, (f ?? ground(x, z)) + y, z, ry, size); };
    // A flat rectangle on the road (or `y` above it): half sizes across (x) and along (z) before turning.
    // Those longer than 8 m are part of the ground mesh, so they follow the terrain.
    const lines = [];
    const mark = (x, z, hx, hz, colour = WHITE, ry = 0, y = CBD.road + 0.014, layer = LAYER.STUCCO) => { if (Math.max(hx, hz) > 4 && layer === LAYER.STUCCO) { const c = Math.cos(ry), s = Math.sin(ry); lines.push([[[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]].map(([p, q]) => [x + p * c + q * s, z - p * s + q * c]), colour]); } else if (hx > 0.02 && hz > 0.02) lists.mark[cellOf(x, z)].push(x, y + lift(x, z), z, ry, hx, hz, colour, layer); };
    const line = (x0, x1, z0, z1, c) => { if (x1 > x0 && z1 > z0) mark((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, c); };

    // Masts of the lights: size = 4 * junction + group (0 NS, 1 EW, 2 D).
    const masts = new Map();
    signals.forEach((g, k) => { for (const p of g.poles) { put('signal', p.x, p.z, p.ry, 0, 4 * k + ['NS', 'EW', 'D'].indexOf(p.group)); const id = cellOf(p.x, p.z); if (!masts.has(id)) masts.set(id, []); masts.get(id).push([p.x, p.z]); } });
    for (const c of cells) {
        const t = c.type, rnd = random(CITY.seed + 40503 + c.id * 104729), taken = [...masts.get(c.id) || []], block = [...c.entrances];
        const inBuilding = (x, z, m) => c.buildings.some(b => x > b.r[0] - 2 * m - 1 && x < b.r[1] + 2 * m + 1 && z > b.r[2] - 2 * m - 1 && z < b.r[3] + 2 * m + 1 && b.tiers.some(q => q.y0 === 0 && within(q.runs, x, z, -m)));
        const place = (kind, x, z, ry, margin = 2.4, gap = 0.75) => {
            if (margin && block.some(e => atDoor(e, x, z, margin)) || c.drives.some(d => x > d[0] - 1 && x < d[1] + 1 && z > d[2] - 1 && z < d[3] + 1)) return false;
            if (pavedAt(x, z) === CBD.road) return false;
            if (c.type !== 'D' && Math.hypot(x - demo.spawn[0], z - demo.spawn[1]) < 4) return false;
            if (taken.some(q => Math.abs(q[0] - x) < gap && Math.hypot(q[0] - x, q[1] - z) < gap) || inBuilding(x, z, 0.5)) return false;
            taken.push([x, z]);
            put(kind, x, z, ry);
            return true;
        };
        if (t === 'D') {
            const [a, b, z0, z1] = c.slab;
            for (const p of demo.props) if (p.x > a && p.x < b && p.z > z0 && p.z < z1) { lists[p.kind][c.id].push(p.x, floorAt(p.x, p.z) + (p.y || 0), p.z, p.ry, 1); taken.push([p.x, p.z]); if (p.kind === 'tree' && !p.y) pit(p.x, p.z); }
            for (let z = PLAZA[2] + 3; z < PLAZA[3]; z += 5.5) mark((PLAZA[0] + PLAZA[1]) / 2, z + 0.25, (PLAZA[1] - PLAZA[0]) / 2 - 0.6, 0.25, BAND, 0, CBD.walk + 0.012, LAYER.GRANITE);
            for (let x = -104; x < -16; x += 6) line(x, x + 2.4, 19.94, 20.06);
            for (const x of [-108.4, -11.6]) for (let k = -3.2; k <= 3.2; k += 1.2) line(x - 1.2, x + 1.2, 20 + k - 0.3, 20 + k + 0.3);
        }
        // A structure on the pavement (pieces.js), kept clear of doors and of what stands there already.
        function piece(kind, x, z, ry, r, stop = 0) {
            if (pavedAt(x, z) === CBD.road || t === 'W' && c.drives.some(d => x > d[0] - r && x < d[1] + r && z > d[2] - r && z < d[3] + r) || block.some(e => atDoor(e, x, z, 1 + r)) || taken.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (r + 0.5) ** 2) || inBuilding(x, z, r) || c.extras.some(e => e.kind !== 'fence' && (e.x - x) ** 2 + (e.z - z) ** 2 < (r + (e.hx || 1.2)) ** 2)) return false;
            c.extras.push({ kind, x, z, ry, ...(c.raised ? { lift: lift(x, z) } : {}) }); taken.push([x, z]); if (stop) stops.push([x, z, stop]);
            return true;
        }
        function furnish(spot, s, ry) {
            const kind = ['busstop', 'newsstand', 'subway', 'newsstand', 'kiosk', 'busstop'][Math.floor(rnd() * 6)];
            if (kind === 'busstop') piece(kind, ...spot(s, 1.15), ry, 2.5, 12);
            else if (kind === 'subway') piece(kind, ...spot(s, 1.55), ry + E, 2.4);
            else piece(kind, ...spot(s, kind === 'kiosk' ? 1.75 : 1.2), ry + (kind === 'newsstand' ? S : 0), 2.2);
        }
        function pit(x, z) { mark(x, z, 0.75, 0.75, IRON, 0, CBD.walk + 0.01, LAYER.GRANITE); mark(x, z, 0.6, 0.6, SOIL, 0, CBD.walk + 0.018, LAYER.GRAVEL); }
        if (c.own) c.own({ place, piece, put, taken, mark, block });
        // Along every kerb of 14 m or more.
        if (c.slab && t !== 'D' && t !== 'O') for (const o of c.outlines) for (const e of edges(o)) {
            if (e.l < 14) continue;
            const u = [(e.b[0] - e.a[0]) / e.l, (e.b[1] - e.a[1]) / e.l], garden = t === 'Q', off = 0.9, len = e.l - 12, n = Math.max(1, Math.round(len / (garden ? 34 : 24))), step = len / n, ry = Math.atan2(e.n[0], e.n[1]);
            const spot = (s, d) => [e.a[0] + u[0] * (6 + s) - e.n[0] * d, e.a[1] + u[1] * (6 + s) - e.n[1] * d];
            for (let k = 0; k <= n; k++) {
                if (!garden || (k + c.id) % 2 === 0) place('lamp', ...spot(k * step, off), ry, 1.5);
                if (k === n) continue;
                if (garden || t === 'P') { for (const f of [0.3, 0.7]) { const p = spot((k + f + 0.1 * (rnd() - 0.5)) * step, 4.2), d = 0; if (rnd() < 0.8 && !c.paths.some(q => Math.abs(q[0][0][0] - p[0]) + Math.abs(q[0][0][1] - p[1]) < 20 && contains(q[0], ...p, 1.2)) && !c.extras.some(e => e.kind === 'urn' && Math.hypot(e.x - p[0], e.z - p[1]) < 2.6)) place('tree', ...p, 0, 3, 4); } continue; }
                for (const f of [1 / 3, 2 / 3]) { const p = spot((k + f) * step, off); if (place('tree', ...p, 0)) pit(...p); }
                if ((k + c.id) % 2 === 0) { place('bench', ...spot((k + 0.5) * step, off + 0.1), ry + S); if (k % 4 === 0) place('bin', ...spot((k + 0.5) * step + 1.9, off), ry); }
                else if ('CMEW'.includes(t)) furnish(spot, (k + 0.5) * step, ry);
                if ('CMEW'.includes(t)) { const kind = ['hydrant', 'postbox', 'hydrant', 'clock'][Math.floor(rnd() * 4)]; if (kind !== 'clock' || t === 'C') piece(kind, ...spot(k * step + 3.4, 0.75), ry, 0.5, kind === 'hydrant' ? 4.5 : 0); }
            }
            // Bollards at the ends of the kerb, round the crossings.
            if (!garden && t !== 'P') for (const s of [-2.2, e.l - 9.8]) place('bollard', ...spot(s, 0.45), 0, 0);
        }
        for (const x of c.extras) if (x.kind === 'planter' && t !== 'D') { put('tree', x.x, x.z, 0, 0.55); taken.push([x.x, x.z]); }
        for (const [kind, x, z, ry, size] of c.fixed) { let free = true; for (let k = 0; k < taken.length && free; k++) free = Math.abs(taken[k][0] - x) > 0.75 || Math.abs(taken[k][1] - z) > 0.75; if (free) { taken.push([x, z]); put(kind, x, z, ry, 0, size); } }
        if (t === 'H') {
            for (const b of c.beds) { const [x0, , z0] = [b[0][0], 0, b[2][1]]; for (let k = 0; k < 3; k++) place('tree', x0 + 5 + k * 8, (b[0][1] + z0) / 2, 0, 0); for (let k = 0; k < 2; k++) place('bench', x0 + 8 + k * 10, b[0][1] + 0.9, 0, 0); }
            for (const s of [-1, 1]) for (const d of [16, 30, 44]) place('lamp', c.cx + s * 13, c.slab[3] - d, s > 0 ? -E : E, 0);
        }
        if (t === 'O') { const { x, z, outer: R, inner: r } = CITY.circus; for (const g of [0, 1]) for (let k = -3; k <= 3; k++) { const a = Math.PI * (1.25 + g) + k * 0.33, q = [x + (R + 1.2) * Math.sin(a), z + (R + 1.2) * Math.cos(a)]; place(k % 2 ? 'lamp' : 'bollard', ...q, a + S, 0); if (k % 2 && Math.abs(k) < 3) place('bench', x + (R + 4) * Math.sin(a), z + (R + 4) * Math.cos(a), a + S, 0); }
            for (let k = 0; k < 12; k++) { const a = k * E / 3 + 0.26; place('tree', x + 14 * Math.sin(a), z + 14 * Math.cos(a), 0, 0); }
            for (let k = 0; k < 28; k++) { const a = k / 28 * 2 * S; mark(x + 31.5 * Math.sin(a), z + 31.5 * Math.cos(a), 1.3, 0.07, WHITE, a); } }
        if (t === 'p') for (let k = 0; k < 22; k++) { const x = c.box[0] + 4 + rnd() * 112, z = c.box[2] + 8 + rnd() * 104; if (!inBuilding(x, z, 4) && !wild(x, z, 2) && pavedAt(x, z) === null) place('tree', x, z, 0, 3, 5); }
        // Light in front of the shops, and under the lamps below.
        if ('CMEDSW'.includes(t)) for (const b of c.buildings) for (const r of b.tiers[0].runs) if (!r.hidden && !r.quiet && b.type !== 'home') { const s = r.len / 2, o = 0.5; lists.pool[c.id].push(r.a[0] + r.u[0] * s + r.n[0] * o, b.lift + CBD.walk + 0.035, r.a[1] + r.u[1] * s + r.n[1] * o, r.ry, r.len / 2 + 1, 3.5, 0x4d361f, 0); }
    }
    for (let q = 0; q < B; q++) { const a = lists.lamp[q]; for (let k = 0; k < a.length; k += 5) { const park = a[k + 4] === 2, o = park ? 0 : 1.7; lists.pool[q].push(a[k] + Math.sin(a[k + 3]) * o, a[k + 1] + (park ? 0.065 : 0.03), a[k + 2] + Math.cos(a[k + 3]) * o, 0, park ? 5 : 7, park ? 5 : 7, 0x6b4524, 0); } }

    streetSets(cells, { put, pavedAt, signals, lists, demo });

    // ---- parked cars along the kerbs, heading with the traffic: clear of junctions, crossings, drives, bus stops.
    const ends = new Map(signals.flatMap(g => g.approaches.map(q => [g.node + q.arm, q.stop + 3.4]))), wish = { C: 0.72, M: 0.72, D: 0.6, H: 0.5, E: 0.56, S: 0.22, W: 0.5, K: 0.55, Y: 0.35 };
    const kerb = (vertical, i, j, half) => {
        const o = half === 10 ? 8.7 : 5.95, line = vertical ? X0 + i * P : Z0 + j * P, start = vertical ? Z0 + j * P : X0 + i * P, a = Math.max(vertical ? nodeZ(i, j) + 9 : nodeX(i, j) + 9, ends.get([i, j] + (vertical ? 'S' : 'E')) || 0), b = P - Math.max(vertical ? nodeZ(i, j + 1) + 9 : nodeX(i + 1, j) + 9, ends.get((vertical ? [i, j + 1] : [i + 1, j]) + (vertical ? 'N' : 'W')) || 0);
        for (const s of [-1, 1]) {
            const u = vertical ? i + (s > 0 ? 0 : -1) : i, v = vertical ? j : j + (s > 0 ? 0 : -1), c = cellAt(u, v), want = c && wish[c.type];
            if (!want) continue;
            const across = line + s * o, close = stops.filter(k => Math.abs(k[vertical ? 0 : 1] - across) < k[2] && k[vertical ? 1 : 0] > start - 20 && k[vertical ? 1 : 0] < start + P + 20);
            const rnd = random(CITY.seed + 70001 + (vertical ? 0 : 50021) + i * 1009 + j * 9176 + s * 31), ry = vertical ? (s > 0 ? S : 0) : (s > 0 ? E : -E);
            for (let q = a + 2.6 + rnd(); q < b - 2.6; q += 6.1 + (rnd() < 0.2 ? rnd() * 5 : 0)) {
                const x = vertical ? line + s * o : start + q, z = vertical ? start + q : line + s * o, m = half + 0.4 - o, px = vertical ? x + s * m : x, pz = vertical ? z : z + s * m;
                if (rnd() > want || z > 296 || pavedAt(px, pz) !== CBD.walk || pavedAt(x, z) !== CBD.road || close.some(k => (k[0] - x) ** 2 + (k[1] - z) ** 2 < (k[2] - 1) ** 2)) continue;
                if (c.drives.some(d => x > d[0] - 3.2 && x < d[1] + 3.2 && z > d[2] - 3.2 && z < d[3] + 3.2) || c.paths.some(([p]) => p.length === 4 && contains(p, px, pz, 2.6))) continue;
                if (Math.abs(floorAt(vertical ? x : x - 2.3, vertical ? z - 2.3 : z) - floorAt(vertical ? x : x + 2.3, vertical ? z + 2.3 : z)) > 0.16) continue;
                put(rnd() < 0.13 ? 'van' : 'car', x, z, ry);
            }
        }
    };
    for (let i = I0; i <= N; i++) for (let j = 0; j < N; j++) if (V[i][j] >= 10) kerb(true, i, j, V[i][j]);
    for (let j = 0; j <= N; j++) for (let i = I0; i < N; i++) if (H[j][i] >= 7) kerb(false, i, j, H[j][i]);

    // ---- road markings. wide: how much further out the stop line of an arm is than usual.
    const arms = new Map(signals.flatMap(g => g.approaches.map(q => [g.node + q.arm, q.stop]))), wide = (i, j, arm) => Math.max(0, (arms.get([i, j] + arm) || 0) - (arm === 'N' || arm === 'S' ? 11.6 : 14.4));
    for (let i = I0; i <= N; i++) for (let j = 0; j < N; j++) { const h = V[i][j], x = X0 + i * P, a = Z0 + j * P + nodeZ(i, j), b = Z0 + (j + 1) * P - nodeZ(i, j + 1);
        if (h === 10) {
            const z0 = a + 6 + wide(i, j, 'S'), z1 = b - 6 - wide(i, j + 1, 'N'), gaps = i === 6 || i === 7 ? (j === 7 ? [[z0, 9], [31, z1]] : [[z0, z1]]) : [[z0, z1]];
            for (const [p, q] of gaps) for (const s of [-1, 1]) { line(x + s * 0.155 - 0.065, x + s * 0.155 + 0.065, p, q, YELLOW); line(x + s * 7.3 - 0.06, x + s * 7.3 + 0.06, p, q); for (let z = p; z + 2.6 <= q; z += 6) line(x + s * 3.6 - 0.07, x + s * 3.6 + 0.07, z, z + 2.6); }
        } else if (h === 5) for (let z = a + 7; z + 2.6 <= b - 4; z += 9) line(x - 0.06, x + 0.06, z, z + 2.6);
    }
    for (let j = 0; j <= N; j++) for (let i = I0; i < N; i++) { const h = H[j][i], z = Z0 + j * P, a = X0 + i * P + nodeX(i, j), b = X0 + (i + 1) * P - nodeX(i + 1, j);
        if (h === 7) for (const s of [-1, 1]) { const p = a + 6 + wide(i, j, 'E'), q = b - 6 - wide(i + 1, j, 'W'); line(p, q, z + s * 0.155 - 0.065, z + s * 0.155 + 0.065, YELLOW); line(p, q, z + s * 4.6 - 0.06, z + s * 4.6 + 0.06); }
        else if (h === 5) for (let x = a + 7; x + 2.6 <= b - 4; x += 9) line(x, x + 2.6, z - 0.06, z + 0.06);
    }
    // Zebra crossings and stop lines on every arm of a junction with lights (signals.js).
    for (const g of signals) for (const q of g.approaches) {
        const [dx, dz] = [-q.heading[0], -q.heading[1]], ry = Math.atan2(dx, dz), at = (d, o) => [g.x + dx * d + dz * o, g.z + dz * d - dx * o], n = Math.floor((q.half - 0.7) / 1.2);
        if (q.crossing) for (let k = -n; k <= n; k++) mark(...at(q.stop - 2.4, k * 1.2), 0.3, 1.5, WHITE, ry);
        mark(...at(q.stop, q.half / 2), q.half / 2 - 0.4, 0.2, WHITE, ry);
    }
    // The diagonal: two yellow lines, lane dashes, a stop line before each junction.
    for (const c of cells) if (c.diagonal || c.type === 'O') { const a = Math.PI * 0.75, u = [Math.SQRT1_2, -Math.SQRT1_2], at = (s, o) => [c.cx + u[0] * s + u[1] * -o, c.cz + u[1] * s + u[0] * o], O = c.type === 'O';
        for (const [p, q] of O ? [[-52, -44], [44, 52]] : [[-52, 52]]) for (const s of [-1, 1]) { mark(...at((p + q) / 2, s * 0.155), 0.065, (q - p) / 2, YELLOW, a); for (let k = p; k + 2.6 <= q; k += 6) mark(...at(k + 1.3, s * 3.8), 0.07, 1.3, WHITE, a); } }

    // ---- riverside promenade: trees and lamps in two rows, benches, a railing on the quay wall.
    const Q = CITY.quay;
    for (let x = Q.x0 + 6, k = 0; x < Q.x1 - 4; x += 10, k++) { put(k % 3 === 2 ? 'lamp' : 'tree', x, Q.z0 + 2.2, S); if (k % 2) put(k % 6 === 1 ? 'lamp' : 'tree', x, Q.z0 + 12, 0); else put('bench', x, Q.z1 - 3.4, 0); if (k % 8 === 0) put('bin', x + 1.9, Q.z1 - 3.4, 0); }
    for (let x = Q.x0 + 2; x < Q.x1; x += 4) put('rail', x, Q.z1 - 0.3, 0);
    // ---- countryside: trees thin out with distance.
    const rnd = random(CITY.seed + 9);
    for (let k = 0; k < 2600; k++) {
        const x = -1240 + rnd() * 1900, z = -1120 + rnd() * 1420, d = Math.hypot(x - CITY.core[0], z - CITY.core[1]), keep = rnd(), id = cellOf(x, z);
        if (d > 1060 || keep > 0.75 - Math.max(0, d - 650) / 900 || id < cells.length && (id < N * N || x > -1170) && cells[id].type !== '.' || pavedAt(x, z) !== null || x > -370 && z > 300 || wild(x, z, 2)) continue;
        if (Math.sin(x * 0.019 + z * 0.011) + Math.sin(z * 0.023 - x * 0.013) < -0.5) continue;
        const h = ground(x, z); if (h < -0.9 || h > 45) continue;
        lists.tree[id].push(x, h, z, 0, 1);
    }
    // Pack: Float32Array per kind and the first row of each cell.
    const out = {};
    for (const k in lists) {
        const w = k === 'mark' || k === 'pool' ? 8 : 5, start = new Int32Array(B + 1);
        let n = 0; lists[k].forEach((l, q) => { start[q] = n; n += l.length / w; }); start[B] = n;
        const data = new Float32Array(n * w); lists[k].forEach((l, q) => data.set(l, start[q] * w));
        out[k] = { data, start, width: w, count: n };
    }
    return { props: out, lines };
}

// ---- T-036: what stands outside the shops (../shops.js). Tables in the furniture strip at the kerb, crates, flowers
// and planters against the wall; between them 1.8 m stay free, and doors, crossings, bus stops and corners are clear.
export const STRIP = 1.8;
function streetSets(cells, { put, pavedAt, signals, lists, demo }) {
    const free = crowd(), want = [], wall = 0.04;
    for (const c of cells) {
        const rnd = random(CITY.seed + 3600 + c.id * 6607), solid = [];
        for (const k of ['tree', 'lamp', 'bench', 'bin', 'bollard', 'signal']) for (let i = 0, a = lists[k][c.id]; i < a.length; i += 5) solid.push([a[i], a[i + 2], k === 'bench' ? 0.95 : 0.25, k === 'tree' || k === 'lamp']);
        for (const e of c.extras) if (e.kind !== 'fence') solid.push([e.x, e.z, Math.max(e.hx || 0, e.hz || 0, ['busstop', 'subway', 'newsstand', 'kiosk'].includes(e.kind) ? 2.4 : 0.6), true, true]);
        for (const b of c.buildings) for (const r of b.tiers[0].runs) for (const s of r.shops || []) {
            const kinds = SETS[TRADES[s.trade]]; if (!kinds.length) { rnd(); continue; }
            const kind = kinds[Math.floor(rnd() * kinds.length)], S = SET[kind], far = !S.wall;
            // A lobby has its planters at both ends of the shop, so they stand beside the door.
            for (const f of rnd() < 0.5 ? [0.5, 0.25, 0.75, 0.12, 0.88] : [0.5, 0.75, 0.25, 0.88, 0.12]) {
                const t = r.pier + (s.from + s.n * f) * (r.mod || CBD.bay), P = o => [r.a[0] + r.u[0] * t + r.n[0] * o, r.a[1] + r.u[1] * t + r.n[1] * o];
                if (t < S.hx + 0.3 || t > r.len - S.hx - 0.3) continue;
                let depth = 0; for (const step of [0.8, 0.05]) while (depth < 9 && pavedAt(...P(depth + step)) === CBD.walk) depth += step;
                const o = far ? depth - 1.05 : wall + S.deep / 2, at = P(o), front = o + S.deep / 2, back = o - S.deep / 2;
                if (depth > 8.9 || (far ? back < STRIP + 0.66 : depth - front < STRIP)) continue;
                const uv = q => [(q[0] - at[0]) * r.u[0] + (q[1] - at[1]) * r.u[1], (q[0] - at[0]) * r.n[0] + (q[1] - at[1]) * r.n[1]];
                // Level pavement under the whole set, and its strip in front of (or behind) it.
                if (![-1, 1].every(k => [back, o, front].every(q => { const p = P(q); return pavedAt(p[0] + r.u[0] * k * (S.hx + 0.4), p[1] + r.u[1] * k * (S.hx + 0.4)) === CBD.walk; }))) continue;
                if (c.entrances.some(e => atDoor(e, ...at, S.hx + (e.wide ? 3.1 : 1.6))) || c.drives.some(d => at[0] > d[0] - 2 && at[0] < d[1] + 2 && at[1] > d[2] - 2 && at[1] < d[3] + 2)) continue;
                if (c.type === 'D' && Math.hypot(at[0] - demo.spawn[0], at[1] - demo.spawn[1]) < 6) continue;
                if (solid.some(q => { const [u, v] = uv(q); return Math.abs(u) < S.hx + q[2] + (q[3] && far ? 0.6 : 0.25) && (far ? Math.abs(v) < S.deep / 2 + q[2] + 0.2 : v > -1 && v < S.deep / 2 + STRIP + (q[4] ? q[2] : Math.min(q[2], 0.3))); })) continue;
                if (signals.some(g => g.approaches.some(q => { const dx = -q.heading[0], dz = -q.heading[1], a = at[0] - g.x, e = at[1] - g.z, d = a * dx + e * dz, w = Math.abs(a * dz - e * dx); return d > 0 && Math.abs(d - q.stop + 2.4) < 1.5 + S.hx + 0.6 && w < q.half + 6 || Math.hypot(a, e) < 13; }))) continue;
                if (c.sets?.some(q => Math.hypot(q[1] - at[0], q[2] - at[1]) < 2 * S.hx + 1)) continue;
                want.push([rnd(), kind, at[0], at[1], r.ry, c]);
                (c.sets ||= []).push([kind, at[0], at[1]]);
                break;
            }
        }
        c.sets = null;
    }
    // Where more could stand than a camera may see, chance decides.
    want.sort((a, b) => a[0] - b[0]);
    for (const [, kind, x, z, ry] of want) if (free(kind, x, z)) put('set', x, z, ry, 0, SET_KINDS.indexOf(kind));
}

// ---- static colliders: compounds of a 60 m grid. item = [x, y, z, half x, half y, half z, ry] (y above
// the base), prisms = [polygon, y0, y1] for walls that are not axis-parallel rectangles.
export function colliders(city) {
    const groups = new Map();
    const group = (x, z) => { const k = (Math.floor(x / 60) + 100) * 1000 + Math.floor(z / 60) + 100; let g = groups.get(k); if (!g) groups.set(k, g = { items: [], prisms: [] }); return g; };
    for (const b of city.buildings) {
        const g = group(b.x, b.z), axis = p => p.length === 4 && p.every((a, i) => { const c = p[(i + 1) % 4]; return Math.abs(a[0] - c[0]) < 1e-6 || Math.abs(a[1] - c[1]) < 1e-6; });
        for (const t of b.tiers) {
            const [x0, x1, z0, z1] = t.rect, y0 = b.lift + (t.y0 || -1), y1 = b.lift + t.y1;
            if (axis(t.poly)) g.items.push((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0); else g.prisms.push([t.poly, y0, y1]);
        }
        const e = b.entrance, steps = b.civic ? [9, 1.6] : [b.wide || e.wide ? 3 : 1.3, 0.45];
        g.items.push(e.x + e.n[0] * steps[1], b.lift + 0.3, e.z + e.n[1] * steps[1], steps[0], 0.3, steps[1], e.ry);
        // The columns of a portico, the urns beside a canopy (residences.js).
        for (const [u, v, r] of b.doors === 'portico' ? [-2.3, -1.45, 1.45, 2.3].map(u => [u, 1.35, 0.25]) : b.doors === 'canopy' ? [-2.25, 2.25].map(u => [u, 0.75, 0.34]) : []) g.items.push(e.x + e.u[0] * u + e.n[0] * v, b.lift + 1, e.z + e.u[1] * u + e.n[1] * v, r, 1, r, e.ry);
    }
    const size = { signal: [0.14, 3], lamp: [0.13, 3.4], tree: [0.2, 1.8], bollard: [0.12, 0.5], bin: [0.3, 0.55] };
    for (const k in size) { const { data } = city.props[k], [r, h] = size[k]; for (let i = 0; i < data.length; i += 5) { if (k === 'tree' && data[i + 1] > 0.6 + city.lift(data[i], data[i + 2]) && city.pavedAt(data[i], data[i + 2]) !== null) continue; group(data[i], data[i + 2]).items.push(data[i], data[i + 1] - CBD.walk + h, data[i + 2], r, h, r, 0); } }
    for (const [k, hx, h, hz] of [['bench', 0.95, 0.45, 0.3], ['rail', 2, 0.55, 0.08], ['car', 0.92, 0.68, 2.2], ['van', 1, 1.02, 2.5]]) { const { data } = city.props[k]; for (let i = 0; i < data.length; i += 5) group(data[i], data[i + 2]).items.push(data[i], data[i + 1] - CBD.walk + h + (k === 'rail' ? 0.12 : 0), data[i + 2], hx, h, hz, data[i + 3]); }
    { const { data } = city.props.set; for (let i = 0; i < data.length; i += 5) { const co = Math.cos(data[i + 3]), si = Math.sin(data[i + 3]); for (const [u, v, hu, hv, h] of SET_SOLID[SET_KINDS[data[i + 4]]]) { const x = data[i] + u * co + v * si, z = data[i + 2] - u * si + v * co; group(x, z).items.push(x, data[i + 1] + h / 2, z, hu, h / 2, hv, data[i + 3]); } } }
    for (const c of city.cells) for (const e of c.extras) {
        const y = e.lift || 0;
        // Long fences in pieces of at most 30 m, each in the group it stands in.
        for (const [x, z, hx, hz, y0, y1, ry] of solids(e)) { const n = Math.ceil(hx / 15), h = hx / n; for (let k = 0; k < n; k++) { const u = -hx + h * (2 * k + 1), px = x + u * Math.cos(ry), pz = z - u * Math.sin(ry); group(px, pz).items.push(px, y + (y0 + y1) / 2, pz, h, (y1 - y0) / 2, hz, ry); } }
    }
    // Quay wall: from below the water line to just under the pavement.
    const Q = CITY.quay;
    for (let x = Q.x0; x < Q.x1; x += 30) { const h = Math.min(15, (Q.x1 - x) / 2); group(x + h, Q.z1).items.push(x + h, -1.95, Q.z1 - 0.5, h, 2, 0.5, 0); }
    for (let z = Q.east; z < Q.z1; z += 30) { const h = Math.min(15, (Q.z1 - z) / 2); group(Q.x1, z + h).items.push(Q.x1 - 0.5, -1.95, z + h, 0.5, 2, h, 0); }
    return [...groups].sort((a, b) => a[0] - b[0]).map(([, g]) => {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; const a = new Float32Array(g.items);
        const grow = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
        for (let i = 0; i < a.length; i += 7) { const r = a[i + 6] ? Math.hypot(a[i + 3], a[i + 5]) : 0; grow(a[i] - (r || a[i + 3]), a[i + 2] - (r || a[i + 5])); grow(a[i] + (r || a[i + 3]), a[i + 2] + (r || a[i + 5])); }
        for (const [p] of g.prisms) for (const q of p) grow(...q);
        return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, items: a, prisms: g.prisms };
    });
}

// ---- the baked-minimap layer (../index.js townPixels), only with ?cbd=1.
export function mapLayer(city) {
    const { circus: O, quay: Q } = CITY, green = [];
    // Parks, and the gardens in the courts of the outer blocks.
    for (const c of city.cells) { const r = 'PQ'.includes(c.type) ? c.slab : c.type === 'S' ? c.court : null; if (r) green.push([(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, 0, r[3] - r[2], r[1] - r[0]]); }
    const lines = city.streets.map(s => [...(s.id === 'diagonal-ne' ? CITY.core : s.a), ...s.b, s.half, 0, s.id === 'diagonal-sw' ? 1 : 0]);
    for (const r of city.roads) for (let i = 4; i < r.path.length + 3; i += 4) lines.push([...r.path[i - 4], ...r.path[Math.min(i, r.path.length - 1)], r.half || 4, 0, 0]);
    lines.push([Q.x0, (Q.z0 + Q.z1) / 2, Q.x1, (Q.z0 + Q.z1) / 2, 6, 0, 0]);
    // A wedge beside the diagonal is drawn as a smaller box about its centre, clear of the avenue.
    const buildings = city.buildings.map(b => {
        const p = b.tiers[0].poly, f = Math.sqrt(area(p) / (b.w * b.d));
        return f > 0.93 ? [b.x, b.z, 0, b.w, b.d] : [p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length, 0, b.w * f * 0.6, b.d * f * 0.6];
    });
    if (city.grow) { buildings.push(...city.grow.map.buildings); green.push(...city.grow.map.green); }
    return { spawn: city.spawn, bulbR: O.outer - 4, green: green[0], greens: green, streets: lines, buildings };
}
