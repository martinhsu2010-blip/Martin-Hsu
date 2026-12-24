// T-035-1: the plan of the bay city: buildings, street furniture, boats, lights and water, all from
// hand-set tables and a fixed random sequence. No three.js: tools/world2/bay_check.mjs reads it in Node.
import { TRADES, T, RETAIL, SET, SETS, SET_KINDS, tradeOf, pickTrades, crowd } from '../shops.js';
import { BASE, WALK, CANAL, STRIP, ENDS, SOUTH, BRIDGES, ARCHES, CASCADE, LAKE, RING, at, inland, sd, curve, inLake, lakeEdge, lakeR, ramps, stairs, swims, paved, setKerbs, floorAt, LANE } from './land.js';
import { STREETS, JUNCTIONS, planBlocks, planJunctions, inBlock, along, project, onCoastRoad } from './streets.js';

import { lakeShow, cascade } from './water.js';

const TAU = Math.PI * 2;
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Glass and frame colours of the towers (sRGB).
export const PALETTE = {
    blue: [0x4f93c4, 0xe9eef2], deep: [0x3a78ad, 0xcfdbe4], teal: [0x46a3a3, 0xe3efec], aqua: [0x6cc0b4, 0xf4f7f2], silver: [0xa3b8c6, 0xf1f3f4],
    white: [0x86b3c9, 0xfbf9f3], sand: [0x93adb2, 0xead9ba], bronze: [0xa87d58, 0xdcc4a4], gold: [0xe6a636, 0xf2cf86], rose: [0xb98a78, 0xf3e0d4], pearl: [0xb7c6cc, 0xfaf4ea]
};
// id, form, palette, s, d, width along the bay, depth, height, height of the podium.
const TOWERS = [
    ['q1', 'wave', 'white', -272, 46, 35, 26, 128, 9], ['q2', 'twist', 'teal', -235, 46, 31, 26, 182, 12], ['q3', 'step', 'bronze', -200, 46, 29, 26, 152, 9],
    ['q4', 'sail', 'blue', 220, 46, 38, 26, 216, 12], ['q5', 'petal', 'pearl', 265, 46, 36, 26, 176, 9],
    ['q6', 'facet', 'silver', 328, 46, 33, 26, 186, 12], ['q7', 'slab', 'sand', 366, 46, 35, 26, 144, 9], ['q8', 'spiral', 'aqua', 401, 46, 26, 26, 116, 9],
    ['h1', 'taper', 'deep', -262, 115, 36, 34, 164, 12],
    ['h2', 'stack', 'rose', -266, 176, 32, 25, 112, 8], ['h3', 'leaf', 'aqua', -230, 178, 32, 25, 146, 8], ['h4', 'grid', 'silver', -195, 178, 28, 25, 172, 8],
    ['k1', 'pair', 'blue', 266, 116, 46, 34, 204, 12], ['k2', 'wave', 'pearl', 234, 106, 0, 0, 0, 0],
    ['e1', 'leaf', 'bronze', 330, 112, 34, 32, 162, 12], ['e2', 'step', 'white', 374, 103, 34, 27, 118, 9],
    ['g1', 'slab', 'teal', -140, -48, 38, 26, 138, 9], ['g4', 'stack', 'white', 118, -48, 32, 26, 88, 8], ['g5', 'taper', 'rose', 156, -48, 29, 26, 114, 8],
    ['b1', 'grid', 'aqua', 212, -48, 25, 26, 117, 8], ['b2', 'twist', 'gold', 244, -48, 28, 26, 192, 12], ['b3', 'facet', 'deep', 277, -48, 25, 26, 148, 8]
].filter(t => t[5]);
// Landmarks: id, form, palette, x, z, radius, height, podium [half width, half depth, height], heading.
const LANDMARKS = [
    ['needle', 'needle', 'blue', 884, 1908, 28, 400, [40, 27, 12], 0], ['gold', 'gold', 'gold', 784, 1950, 25, 290, [31, 25, 12], 0.32], ['lantern', 'lantern', 'teal', 966, 1932, 17, 280, [25, 24, 9], -0.35],
    ['ringed', 'ringed', 'silver', 1151, 2035, 25, 325, [28, 27, 12], -0.42], ['gate', 'gate', 'deep', 0, 0, 0, 190, [31, 21, 10], 0]
];
// Simple towers of part 2 (far level only) and the mid-rise blocks round the paved land: s, d, width, depth, height.
const OUTER = [
    [-372, 42, 30, 24, 104], [-408, 41, 28, 24, 88], [-446, 42, 31, 25, 96], [-483, 41, 28, 23, 72], [-516, 41, 26, 22, 58],
    [-376, -42, 27, 23, 92], [-414, -41, 29, 24, 76], [-456, -42, 27, 23, 84], [-500, -41, 28, 23, 60], [-542, -41, 25, 22, 46],
    [484, 41, 28, 24, 92], [518, 40, 26, 23, 74], [484, -42, 27, 23, 80], [520, -41, 28, 23, 66], [555, -41, 24, 22, 48],
    [-322, 149, 32, 28, 118], [-414, 108, 30, 28, 84], [-352, 178, 28, 26, 78], [-392, 182, 30, 26, 64], [-445, 144, 28, 26, 62], [-425, 204, 28, 24, 46], [-352, 226, 26, 26, 56]
];
const MID = [[955, 38, 34, 24, 46], [1004, 33, 34, 24, 34], [1052, 33, 34, 24, 28], [1100, 33, 34, 24, 40], [1150, 33, 36, 24, 58], [1200, 33, 34, 24, 74], [1246, 33, 34, 24, 64], [1284, 33, 26, 24, 48]];
const UPPER = [[-268, 233, 34, 24, 66], [-230, 233, 32, 24, 82], [-196, 233, 26, 22, 54]];
const FAR_FORMS = ['step', 'slab', 'taper', 'stack', 'twist', 'leaf', 'grid', 'facet'], FAR_COLORS = ['white', 'sand', 'teal', 'silver', 'rose', 'blue', 'pearl', 'aqua'];

export const heading = s => { const n = inland(s); return Math.atan2(-n[0], -n[1]); };
// Rectangle with rounded corners, counter-clockwise seen from above: half width along x', half depth along z'.
export function slab(x, z, ry, hx, hz, r = 0, n = 3) {
    const c = Math.cos(ry), s = Math.sin(ry), P = [], q = Math.min(r, hx - 0.01, hz - 0.01), out = (u, v) => P.push([x + u * c + v * s, z - u * s + v * c]);
    for (const [sx, sz, a0] of [[1, 1, 0], [1, -1, 1], [-1, -1, 2], [-1, 1, 3]]) {
        if (!q) { out(sx * hx, sz * hz); continue; }
        for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * (1 - a0 - k / n); out(sx * (hx - q) + q * Math.cos(a), sz * (hz - q) + q * Math.sin(a)); }
    }
    return P;
}
export const overlap = (P, Q, m = 0) => {      // convex polygons closer than m?
    for (const [A, B] of [[P, Q], [Q, P]]) for (let i = 0; i < A.length; i++) {
        const a = A[i], b = A[(i + 1) % A.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
        const side = A.reduce((v, p) => v + (p[0] - a[0]) * nx + (p[1] - a[1]) * nz, 0) > 0 ? -1 : 1, d = Math.min(...B.map(p => ((p[0] - a[0]) * nx + (p[1] - a[1]) * nz) * side));
        if (d > m) return false;
    }
    return true;
};
const contains = (P, x, z, m = 0) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / l * SIGN > m) return false; } return true; };
const SIGN = -1;    // of slab(): the outside lies to the left of an edge

// ---- buildings: where each one stands. Light: the minimap needs it before the city is planned.
export function lots() {
    const rnd = random(77), buildings = [];
    const add = (b, hx, hz, h) => { b.hx = hx; b.hz = hz; b.podiumH = h; b.podium = slab(b.x, b.z, b.ry, hx, hz, b.part === 1 ? 4 : 2); b.y = WALK; b.index = buildings.length; b.seed = Math.floor(rnd() * 200) + 20; buildings.push(b); return b; };
    for (const [id, form, pal, x, z, r, h, [hx, hz, ph], ry] of LANDMARKS) {
        if (id === 'gate') { const [gx, gz] = at(-212, 115); add({ id, form, pal, x: gx, z: gz, ry: heading(-212), r: 26, w: 50, q: 24, h, part: 1, landmark: true }, hx, hz, ph); } else add({ id, form, pal, x, z, ry, r, w: 2 * r, q: 2 * r, h, part: 1, landmark: true }, hx, hz, ph);
    }
    for (const [id, form, pal, s, d, w, q, h, ph] of TOWERS) { const [x, z] = at(s, d); add({ id, form, pal, x, z, s, d, ry: heading(s) + (d < 0 ? Math.PI : 0), w, q, r: Math.min(w, q) / 2, h, part: 1 }, w / 2, q / 2, ph); }
    OUTER.forEach(([s, d, w, q, h], k) => { const [x, z] = at(s, d); add({ id: 'o' + k, form: FAR_FORMS[(k * 3 + (k >> 3)) % 8], pal: FAR_COLORS[(k * 5 + 2 + (k >> 3)) % 8], x, z, s, d, ry: heading(s) + (d < 0 ? Math.PI : 0), w, q, r: Math.min(w, q) / 2, h, part: 2 }, w / 2, q / 2, 7); });
    const L = STREETS.lane;
    MID.forEach(([x, off, w, q, h], k) => { const [u] = project(L.pts, L.S, x, 1830 + (x - 880) * 0.61), [px, pz, tx, tz] = along(L.pts, L.S, u); add({ id: 'm' + k, form: ['slab', 'step', 'stack'][k % 3], pal: ['sand', 'white', 'silver', 'rose'][k % 4], x: px + tz * off, z: pz - tx * off, ry: Math.atan2(-tz, tx), w, q, r: q / 2, h, part: 2 }, w / 2, q / 2, 5); });
    UPPER.forEach(([s, d, w, q, h], k) => { const [x, z] = at(s, d); add({ id: 'u' + k, form: ['grid', 'step', 'slab'][k], pal: ['pearl', 'teal', 'sand'][k], x, z, s, d, ry: heading(s), w, q, r: q / 2, h, part: 2 }, w / 2, q / 2, 6); });
    // Low buildings: beach clubs in the gardens, kiosks on the promenade, the opera house.
    const low = [];
    for (const [id, s, d, w, q, h] of [['clubW', -56, -50, 34, 15, 5.2], ['clubE', 56, -50, 34, 15, 5.2]]) { const [x, z] = at(s, d); low.push({ id, kind: 'club', x, z, ry: heading(s) + Math.PI, hx: w / 2, hz: q / 2, h }); }
    for (const [id, s] of [['kioskW', -188.5], ['kioskE', 314]]) { const [x, z] = at(s, -62); low.push({ id, kind: 'kiosk', x, z, ry: heading(s) + Math.PI, hx: 4, hz: 3, h: 3.6 }); }
    const opera = { id: 'opera', kind: 'opera', x: 757, z: 2050, ry: 1.33, hx: 27, hz: 19, h: 38 };   // its glass front looks over the lake
    low.push(opera);
    for (const b of low) b.podium = slab(b.x, b.z, b.ry, b.hx, b.hz, 1);
    return { buildings, low, foot: [...buildings, ...low] };
}
// Which block is a point in (40 m cells), and is it pavement or street?
export function groundIndex(blocks) {
    const cells = new Map(), key = (a, b) => a * 1000 + b;
    blocks.forEach((b, k) => { for (let i = Math.floor(b.box[0] / 40); i <= b.box[1] / 40; i++) for (let j = Math.floor(b.box[2] / 40); j <= b.box[3] / 40; j++) { const q = key(i, j); if (!cells.has(q)) cells.set(q, []); cells.get(q).push(k); } });
    const blockAt = (x, z) => { const c = cells.get(key(Math.floor(x / 40), Math.floor(z / 40))); if (c) for (const k of c) if (inBlock(blocks[k], x, z)) return blocks[k]; return null; };
    const kerbed = (x, z) => { if (blockAt(x, z)) return true; const [s, d] = sd(x, z), e = Math.abs(d); return e >= CANAL.wall && e <= STRIP && (d > 0 ? s < -300 || s > 426 : s < SOUTH[0] || s > SOUTH[1]); };
    return { blockAt, kerbed };
}
// The names on the signs, in the order of their texture; shops.js knows the trade of each.
export const SHOPS = ['AZUR', 'PEARL & CO', 'CAFE MIRA', 'TIDE', 'SOLENNE', 'LUMEN', 'MARISOL', 'NORTE', 'KAI BAR', 'CORAL', 'VELA', 'ORO', 'GELATO', 'DUNE', 'OPAL', 'ATLAS'];
let made = null;
// ---- the shops of the ground floors (T-036). A front is one line round the building, s = metres from the middle of
// the front, to the right as seen from the street: [x, z, normal x, normal z] in the frame of the building.
export function rim(hx, hz, r) {
    const A = hx - r, B = hz - r, q = Math.PI * r / 2, M = 2 * (A + B + q), arc = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x + r * c, z + r * s, c, s]; };
    const half = s => s <= A ? [s, hz, 0, 1] : s < A + q ? arc(A, B, Math.PI / 2 - (s - A) / r) : s <= A + q + 2 * B ? [hx, B - (s - A - q), 1, 0] : s < A + 2 * q + 2 * B ? arc(A, -B, -(s - A - q - 2 * B) / r) : [M - s, -hz, 0, -1];
    const at = s => { s = ((s + A) % (2 * M) + 2 * M) % (2 * M) - A; if (s <= M) return half(s); const p = half(s - M); return [-p[0], -p[1], -p[2], -p[3]]; };
    // Where a front of flat pieces needs a point: both ends of every rounded corner and n - 1 points on it.
    const bends = n => [0, M].flatMap(o => [A, A + q + 2 * B].flatMap(a => Array.from({ length: n + 1 }, (_, k) => o + a + q * k / n)));
    return { at, bends, A, B, q, M };
}
// A shop: from s0 to s1; one that goes round a corner is one room with a sign on both streets. A pavilion is one shop
// all round (whole: its room has no side walls). Towers have a lobby behind each of their two doors.
function layShops(foot) {
    const list = [], named = SHOPS.map(tradeOf), names = Array.from({ length: RETAIL }, (_, t) => named.flatMap((n, i) => n === t ? [i] : [])), rnd = random(36);
    for (const b of foot) {
        b.shops = [];
        const w = (x, z) => [b.x + x * Math.cos(b.ry) + z * Math.sin(b.ry), b.z - x * Math.sin(b.ry) + z * Math.cos(b.ry)];
        if (b.kind) { const sign = { clubW: 'TIDE', clubE: 'KAI BAR', kioskW: 'GELATO', kioskE: 'CAFE MIRA' }[b.id]; b.shops.push({ whole: true, trade: sign ? tradeOf(sign) : T.hotel, sign: sign ? SHOPS.indexOf(sign) : -1, variant: 1 }); continue; }
        const r = b.part === 1 ? 4 : 2, R = rim(b.hx, b.hz, r), c1 = R.A + R.q / 2, c2 = R.M - c1;
        let h = R.q / 2 + 4.2; const l = Math.max(3.4, Math.min(4.8, c1 - h)); h = Math.min(h, c1 - l);
        const add = (s0, s1, rest = {}) => { const e = [s0, s1].map(s => { const p = R.at(s); return w(p[0], p[1]); }), s = { s0, s1, trade: -1, sign: -1, near: [], ends: e, ...rest }; list.push(s); b.shops.push(s); };
        for (const o of [0, R.M]) {
            add(o - l, o + l, { trade: b.landmark || b.index % 2 ? T.hotel : T.office, lobby: true });
            // Between two corners, or a lobby and a corner: shops of about 7 m; a gap that is too small goes to the corner.
            const a = [c1 - h, c1 + h], d = [c2 - h, c2 + h], gap = [a[0] - l, d[0] - a[1]], n = gap.map(g => Math.round(g / 7)), row = (p, q, k) => { for (let i = 0; i < k; i++) add(o + p + (q - p) * i / k, o + p + (q - p) * (i + 1) / k); };
            if (!n[0]) { a[0] = l; d[1] = R.M - l; }
            if (n[1] <= 0) a[1] = d[0] = R.M / 2;
            row(l, a[0], n[0]); add(o + a[0], o + a[1], { corner: true }); row(a[1], d[0], n[1]); add(o + d[0], o + d[1], { corner: true }); row(d[1], R.M - l, n[0]);
        }
    }
    list.forEach((s, i) => { for (let j = 0; j < i; j++) { const o = list[j]; if (Math.abs(s.ends[0][0] - o.ends[0][0]) < 40 && s.ends.some(p => o.ends.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 6))) { s.near.push(j); o.near.push(i); } } });
    pickTrades(list, 3601, () => names.flatMap((n, t) => n.length ? [t] : []));
    for (const s of list) { const n = s.trade < RETAIL ? names[s.trade] : []; if (n.length) s.sign = n[Math.floor(rnd() * n.length)]; s.shade = !s.lobby && !s.corner && rnd() < 0.55; }
    // Kept without what was only needed to choose (new objects: deleting fields would make each of them a hash table).
    for (const b of foot) b.shops = b.shops.map(({ near, ends, ...s }) => s);
}
export function planCity() { return made || (made = build()); }
export function forgetCity() { made = null; setKerbs(null); }

function build() {
    const rnd = random(20261223), blocks = planBlocks(), runs = planJunctions();
    const { blockAt, kerbed } = groundIndex(blocks);
    setKerbs(kerbed);
    const { buildings, low, foot } = lots();
    layShops(foot);

    // Doors: 5 m clear in front of the middle of each long side.
    const doors = [];
    for (const b of foot) for (const k of b.kind === 'kiosk' ? [1] : [1, -1]) { const s = Math.sin(b.ry) * k, c = Math.cos(b.ry) * k; doors.push({ of: b.id, x: b.x + s * b.hz, z: b.z + c * b.hz, n: [s, c], half: 2.6 }); }

    // ---- water (fountains.js turns each of these into surfaces, jets and falling sheets)
    const w = (id, kind, x, z, rest = {}) => ({ id, kind, x, z, y: WALK, ry: 0, ...rest }), water = [lakeShow(), cascade()];
    water.push(w('needle-steps', 'steps', 884, 1951, { hx: 13, hz: 7, ry: 0 }), w('gold-bowls', 'tiered', 803, 1909, { r: 6.4, bed: 1 }), w('lantern-ring', 'ring', 1022, 1962, { r: 8 }));
    water.push(w('plaza-ring', 'ring', 1062, 2092, { r: 7.5 }), w('plaza-rill', 'channel', 1040, 2030, { hx: 2.2, hz: 24, ry: 0.06, bed: 2, high: 1.7 }));
    water.push(w('opera-mirror', 'channel', 726.5, 2051, { hx: 2.4, hz: 17, ry: -0.15, bed: 2, high: 1.5 }));
    for (const [id, s] of [['garden-west', -20], ['garden-east', 20]]) { const [x, z] = at(s, -47); water.push(w(id, 'arches', x, z, { hx: 3, hz: 17, ry: heading(s) })); }
    { const [x, z] = at(-105, -48); water.push(w('pool-west', 'pool', x, z, { hx: 6, hz: 9, ry: heading(-105) })); }
    { const [x, z] = at(242, 94); water.push(w('court-quay', 'ring', x, z, { r: 4.6, bed: 1 })); }
    { const [x, z] = [1201, 2047]; water.push(w('court-boulevard', 'tiered', x, z, { r: 5, bed: 1 })); }
    { const [x, z] = at(-262, 137.6); water.push(w('court-shell', 'channel', x, z, { hx: 11, hz: 1.4, ry: heading(-262), bed: 1, high: 1.3 })); }
    // The ground each takes, with its rim.
    for (const f of water) { f.r0 = f.r || Math.hypot(f.hx || 0, f.hz || 0); f.foot = f.kind === 'parts' ? null : f.r ? slab(f.x, f.z, 0, f.r + 0.6, f.r + 0.6, f.r) : slab(f.x, f.z, f.ry, f.hx + 0.6, f.hz + 0.6); }

    // ---- free ground for furniture
    const key = (a, b) => a * 1000 + b, taken = new Map(), claim = (x, z, r) => { const q = key(Math.floor(x / 10), Math.floor(z / 10)); if (!taken.has(q)) taken.set(q, []); taken.get(q).push([x, z, r]); };
    const clear = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, c] of taken.get(key(Math.floor(x / 10) + i, Math.floor(z / 10) + j)) || []) if ((a - x) ** 2 + (b - z) ** 2 < (r + c) ** 2) return false; return true; };
    const near = foot.map(b => ({ P: b.podium, x: b.x, z: b.z, r: Math.hypot(b.hx, b.hz) }));
    const bridges = [...BRIDGES, ...ARCHES];
    function free(x, z, r = 0.5, edge = 0.5, far = 0) {      // far: known to be far from the canal (1), from the coast road (2)
        if (!(far & 2) && onCoastRoad(x, z, r + 0.4)) return false;
        for (let k = 0; k < 4; k++) if (!kerbed(x + (edge + 0.1) * [1, -1, 0, 0][k], z + (edge + 0.1) * [0, 0, 1, -1][k])) return false;
        if (inLake(x, z, 1.6 + r) || !clear(x, z, r)) return false;
        for (const b of near) if ((x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + r) ** 2 && contains(b.P, x, z, r + 0.25)) return false;
        for (const f of water) if (f.foot && (x - f.x) ** 2 + (z - f.z) ** 2 < (f.r0 + r + 2) ** 2 && contains(f.foot, x, z, r + 0.2)) return false;
        for (const d of doors) { const dx = x - d.x, dz = z - d.z, u = dx * d.n[0] + dz * d.n[1]; if (u > -1 && u < 5 + r && Math.abs(dx * d.n[1] - dz * d.n[0]) < d.half + r) return false; }
        for (const q of ramps) { const dx = x - q.x - q.n[0] * q.long, dz = z - q.z - q.n[1] * q.long, u = dx * q.n[0] + dz * q.n[1]; if (u > -2 && u < 6 && Math.abs(dx * q.n[1] - dz * q.n[0]) < 3 + r) return false; }
        if (far & 1) return true;
        const [s, d] = sd(x, z), e = Math.abs(d);
        if (e < 40) {
            for (const t of stairs) if (t.side === Math.sign(d) && Math.abs(s - t.s) < 6.5 + r && e < 27.4 + r) return false;
            for (const b of bridges) if (Math.abs(s - b.s) < b.half + 1 + r && e < 36 + r) return false;
            if (Math.abs(s) < CASCADE.half + 1.5 + r && d > 0 && d < 40) return false;
        }
        return true;
    }
    const props = { palm: [], tree: [], lamp: [], post: [], bench: [], cafe: [], planter: [], bollard: [], car: [], sunbed: [], signal: [], bin: [], set: [] };
    const put = (kind, x, z, r, ry = 0, extra = 1, y = 0, edge = 0.5) => { if (!free(x, z, r, edge)) return false; claim(x, z, r); props[kind].push([x, z, ry, extra, y]); return true; };
    const walk = (P, step, start, f) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); for (let u = start, k = 0; u < S.at(-1); u += step, k++) f(...along(P, S, u), k); };
    const face = (nx, nz) => Math.atan2(nx, nz);     // heading whose local z points along n

    // ---- traffic lights: the data of cbd/signals.js (lampAt, signalState), groups A, B and walk.
    const signals = [], crossings = [];
    for (const j of JUNCTIONS) {
        for (const l of j.legs) if (l.zebra) {
            const s = STREETS[l.id], [x, z, tx, tz] = along(s.pts, s.S, l.zebra);
            crossings.push({ id: `${j.id}-${l.id}${l.dir > 0 ? '+' : '-'}`, signal: j.lit ? j.id : null, group: 'walk', a: [x + tz * l.half, z - tx * l.half], b: [x - tz * l.half, z + tx * l.half], centre: [x, z], dir: [tx * l.dir, tz * l.dir] });
        }
        if (!j.lit) continue;
        const phases = [], q = { id: j.id, x: j.x, z: j.z, groups: ['A', 'B', 'walk'], phases, approaches: [], stopLines: [], crossings: crossings.filter(c => c.signal === j.id).map(c => c.id), poles: [] };
        let t = 0;
        for (const [group, green] of [['A', 20], ['B', 15], ['walk', 11]]) { phases.push({ group, start: t, green, yellow: 3 }); t += green + 4; }
        q.cycle = t; q.offset = Math.floor(rnd() * t);
        for (const l of j.legs) {
            const s = STREETS[l.id], [x, z, tx, tz] = along(s.pts, s.S, l.stop), hx = -tx * l.dir, hz = -tz * l.dir, right = [-hz, hx];    // the driver looks along h
            const P = (o, b) => [x + right[0] * o + hx * b, z + right[1] * o + hz * b], line = [...P(0.4, 0), ...P(l.half - 0.4, 0)];
            q.stopLines.push(line);
            let pole = null;
            for (const [o, b] of [[l.half + 1.1, 0], [l.half + 1.1, -1.5], [l.half + 1.7, 1], [l.half + 1.7, -3], [l.half + 2.6, -4.5]]) { const p = P(o, b); if (free(...p, 0.3, 0.2)) { pole = p; break; } }
            if (pole) { claim(...pole, 0.5); q.poles.push({ x: pole[0], z: pole[1], ry: Math.atan2(-hx, -hz), group: l.group }); props.signal.push([...pole, Math.atan2(-hx, -hz), signals.length * 4 + (l.group === 'A' ? 0 : 1), 0]); }
            q.approaches.push({ arm: l.id + (l.dir > 0 ? '+' : '-'), group: l.group, heading: [hx, hz], half: l.half, stopLine: line, stop: Math.abs(l.stop - l.u), pole });
        }
        signals.push(q);
    }

    // ---- street furniture, street by street. Each side: lamps at the kerb, trees between them, parked cars.
    const spare = { boulW: 'palm', boulE: 'palm', drive: 'palm', x1: 'palm', x2: 'palm', x3: 'tree', x0: 'tree', cres: 'tree', palm: 'palm', lane: 'tree' };
    const openAt = (id, u, m) => runs[id].every(([a, b, k]) => k === 'lanes' || u < a - m || u > b + m);
    for (const id in STREETS) {
        const s = STREETS[id];
        for (const q of [1, -1]) {
            walk(s.pts, 26, 9, (x, z, tx, tz, k) => { const o = q * (s.half + 0.9), px = x + tz * o, pz = z - tx * o; put('lamp', px, pz, 0.35, face(-tz * q, tx * q), 1, 0, 0.3); });
            walk(s.pts, 13, 15.5, (x, z, tx, tz, k) => { const o = q * (s.half + 1.7), px = x + tz * o, pz = z - tx * o; put(spare[id], px, pz, 1.1, rnd() * TAU, 0.85 + 0.3 * rnd(), 0, 0.7); });
            if (s.type >= 2) walk(s.pts, 6.6, 12, (x, z, tx, tz, k) => {
                if (rnd() < 0.42) return;
                const u = 12 + 6.6 * k, o = q * (s.half - 1.15), px = x + tz * o, pz = z - tx * o;
                if (!openAt(id, u, 5) || kerbed(px, pz) || !paved(px, pz) || Math.abs(sd(px, pz)[1]) < 44 || onCoastRoad(px, pz, 2.6)) return;
                props.car.push([px, pz, Math.atan2(tx * q, tz * q) + (q > 0 ? Math.PI : Math.PI), rnd(), 0]);
            });
        }
        if (s.type === 3) walk(s.pts, 11, 16, (x, z, tx, tz, k) => { if (openAt(id, 16 + 11 * k, 4) && !onCoastRoad(x, z, 6.5)) { props.palm.push([x, z, rnd() * TAU, 0.95 + 0.25 * rnd(), 0.2]); if (openAt(id, 21.5 + 11 * k, 3.5) && 27 + 11 * k < s.long) { const p = along(s.pts, s.S, 21.5 + 11 * k); props.planter.push([p[0], p[1], Math.atan2(p[2], p[3]), 2, 0.1]); } } });
    }
    // ---- the canal: palms, benches, lamps and cafés on the upper walks, bollards below. Then the corniche and the lake shore.
    for (const q of [1, -1]) {
        const P = curve(q * 30.4, ENDS[0] + 8, ENDS[1] - 8, 8), n = (tx, tz) => [tz * q, -tx * q];    // n: away from the water
        walk(P, 12, 4, (x, z) => put('palm', x, z, 0.9, rnd() * TAU, 0.8 + 0.25 * rnd(), 0, 0.7));
        walk(curve(q * 25.6, ENDS[0] + 8, ENDS[1] - 8, 8), 17, 6, (x, z, tx, tz) => put('post', x, z, 0.3, 0, 1, 0, 0.3));
        walk(curve(q * 27, ENDS[0] + 8, ENDS[1] - 8, 8), 17, 13, (x, z, tx, tz) => put('bench', x, z, 1.1, face(-n(tx, tz)[0], -n(tx, tz)[1]), 1, 0, 0.5));
        walk(curve(q * 32.6, SOUTH[0] - 90, SOUTH[1] + 90, 8), 5.2, 3, (x, z, tx, tz, k) => { if (Math.floor(k / 5) % 3 !== 2) put('cafe', x, z, 1.5, rnd() * TAU, Math.floor(k / 5) % 4, 0, 0.5); });
        walk(curve(q * 20.7, ENDS[0] + 5, ENDS[1] - 5, 8), 15, 7, (x, z) => { const [s] = sd(x, z); if (Math.abs(s) > 16 && swims.every(t => t.side !== q || Math.abs(s - t.s) > 4) && !onCoastRoad(x, z, 0.8)) props.bollard.push([x, z, 0, 1, CANAL.low - WALK]); });
    }
    walk(curve(-87.6, SOUTH[0] + 3, SOUTH[1] - 3, 8), 10.5, 3, (x, z) => put('palm', x, z, 0.9, rnd() * TAU, 1 + 0.25 * rnd(), 0, 0.7));
    walk(curve(-90.6, SOUTH[0] + 3, SOUTH[1] - 3, 8), 21, 8, (x, z) => put('post', x, z, 0.3, 0, 1, 0, 0.3));
    walk(curve(-90.9, SOUTH[0] + 3, SOUTH[1] - 3, 8), 21, 14, (x, z, tx, tz) => put('bench', x, z, 1.1, face(-tz, tx), 1, 0, 0.5));
    walk(curve(-106, SOUTH[0] + 14, SOUTH[1] - 14, 8), 6.4, 2, (x, z, tx, tz, k) => { if (k % 7 < 5 && !onCoastRoad(x, z, 2)) props.sunbed.push([x, z, face(-tz, tx) + (rnd() - 0.5) * 0.2, k % 7 < 3 ? 0 : 1, 0.92 - WALK + 0.35]); });
    for (let k = 0; k < 64; k++) { const q = k / 64 * TAU, [x, z] = lakeEdge(q, 6.2); put(k % 4 === 1 ? 'post' : 'palm', ...(k % 4 === 1 ? lakeEdge(q, 2.4) : [x, z]), k % 4 === 1 ? 0.3 : 0.9, rnd() * TAU, 0.9 + 0.25 * rnd()); }
    for (let k = 0; k < 40; k++) { const q = (k + 0.5) / 40 * TAU, [x, z] = lakeEdge(q, 3.6); put('bench', x, z, 1.1, face(LAKE.x - x, LAKE.z - z), 1); }
    // The dining plaza east of the lake: parasols in groups, planters between them.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 22; j++) {
        const x = 1019 + i * 5.4 + (j % 2) * 2.2, z = 1986 + j * 5.2;
        if (Math.floor(i / 3) === 1 && j % 7 < 3 || j % 7 === 6) continue;
        if (Math.hypot(x - 1052, z - 2046) < 9) continue;                      // the arrival point of the travel menu
        put('cafe', x, z, 1.55, rnd() * TAU, (Math.floor(i / 3) + Math.floor(j / 7)) % 4);
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) put(j % 2 ? 'tree' : 'palm', 1016 + i * 16.2, 1983 + j * 16, 1, rnd() * TAU, 0.9 + 0.2 * rnd());

    // ---- lawns and flower beds: rings raised by a kerb. Trees and palms stand in the lawns.
    const beds = [];
    const bed = (poly, kind) => {
        const cx = poly.reduce((v, p) => v + p[0], 0) / poly.length, cz = poly.reduce((v, p) => v + p[1], 0) / poly.length;
        for (const [x, z] of [...poly, ...poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }), [cx, cz]]) { if (!kerbed(x, z) || inLake(x, z, 4) || near.some(b => contains(b.P, x, z, 1.4)) || water.some(f => f.foot && contains(f.foot, x, z, 0.8)) || doors.some(d => { const u = (x - d.x) * d.n[0] + (z - d.z) * d.n[1]; return u > 0 && u < 6 && Math.abs((x - d.x) * d.n[1] - (z - d.z) * d.n[0]) < 3; })) return false; }
        if (foot.some(b => overlap(b.podium, poly, 0.6)) || beds.some(b => overlap(b.poly, poly, 1.2)) || water.some(f => f.foot && overlap(f.foot, poly, 0.6))) return false;
        beds.push({ poly, kind, x: cx, z: cz });
        return true;
    };
    const lawn = (x, z, ry, hx, hz, kind = 'grass', r = 3) => bed(slab(x, z, ry, hx, hz, Math.min(r, hx * 0.9, hz * 0.9)), kind);
    // Gardens between the lake and the avenues.
    for (let i = 0; i < 26; i++) for (let j = 0; j < 20; j++) {
        const x = 722 + i * 14.6 + (j % 2) * 5, z = 1846 + j * 14.4, b = blockAt(x, z);
        if (!b || b.id !== 'centre' || x > 1012 && z > 1972) continue;
        for (const [hx, hz] of [[6.2, 5.6], [4.4, 4.6]]) if (lawn(x, z, 0.35 * Math.sin(x * 0.01 + z * 0.02), hx, hz, (i * 7 + j * 3) % 5 ? 'grass' : 'flower', 2.6)) break;
    }
    for (const q of [-1, 1]) for (let k = 0; k < 4; k++) for (const d of [-41, -57]) { const s = q * (30 + k * 15.5), [x, z] = at(s, d); lawn(x, z, heading(s), 6.6, 4.6, k % 2 ? 'grass' : 'flower', 2); }
    for (let s = SOUTH[0] + 14; s < SOUTH[1] - 8; s += 21) { const [x, z] = at(s, -87.6); void x; void z; }
    // The outer sides of the paved land: lawns with trees.
    for (const [id, n, m] of [['crest', 60, 10], ['upper', 40, 10], ['verge', 20, 9], ['east', 24, 10], ['lantern', 40, 11]]) {
        const b = blocks.find(q => q.id === id);
        for (let k = 0; k < n * 4; k++) { const x = b.box[0] + rnd() * (b.box[1] - b.box[0]), z = b.box[2] + rnd() * (b.box[3] - b.box[2]); if (blockAt(x, z) === b && (blockAt(x + 8, z) === b && blockAt(x - 8, z) === b && blockAt(x, z + 8) === b && blockAt(x, z - 8) === b)) lawn(x, z, id === 'crest' || id === 'east' ? -0.55 : 0.3, m * (0.45 + 0.25 * rnd()), m * (0.35 + 0.2 * rnd()), rnd() < 0.75 ? 'grass' : 'flower', 2); }
    }
    for (const b of beds) {
        const P = b.poly, n = P.length;
        const tries = b.kind === 'grass' ? 3 : 1;
        for (let k = 0; k < tries; k++) { const t = 0.25 + 0.4 * rnd(), p = P[Math.floor(rnd() * n)], x = b.x + (p[0] - b.x) * t, z = b.z + (p[1] - b.z) * t; put(rnd() < 0.42 ? 'palm' : 'tree', x, z, 1.6, rnd() * TAU, 0.8 + 0.35 * rnd()); }
    }
    // Shade trees and palms round the towers of part 2, on natural ground.
    for (const b of buildings) if (b.part === 2) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd(), r = Math.hypot(b.hx, b.hz) + 3 + 3 * rnd(), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (kerbed(x, z)) put(k % 2 ? 'palm' : 'tree', x, z, 1.2, rnd() * TAU, 0.8 + 0.3 * rnd()); }

    // ---- sets before the shops (T-036): [x, z, heading, kind]. Pavement under all of it and 1.8 m beside it, from the
    // wall to the set or from the set outwards, clear of everything that already stands there.
    {
        // The inside of some blocks, and the outer part of the canal strip, are lawns (ground.js).
        const lawns = { crest: 5, upper: 4, verge: 3, east: 4 }, stone = (x, z) => { const b = blockAt(x, z); if (!b) return Math.abs(sd(x, z)[1]) < 33.6; const w = lawns[b.id]; return !w || b.ring.some((p, i) => { const q = b.ring[(i + 1) % b.ring.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz) < w - 0.4; }); };
        const seats = crowd(), rand = random(3602), want = [], flat = (x, z, far) => free(x, z, 0.15, 0.3, far) && stone(x, z) && !beds.some(b => (x - b.x) ** 2 + (z - b.z) ** 2 < 400 && contains(b.poly, x, z, 0.35)) && !crossings.some(c => [c.a, c.b].some(e => (e[0] - x) ** 2 + (e[1] - z) ** 2 < 9));
        for (const b of buildings) {
            const R = rim(b.hx, b.hz, b.part === 1 ? 4 : 2), c = Math.cos(b.ry), s = Math.sin(b.ry);
            for (const h of b.shops) {
                const kinds = SETS[TRADES[h.trade]], pick = Math.floor(rand() * 8), order = rand();
                if (!kinds.length) continue;
                const kind = kinds[pick % kinds.length], S = SET[kind], mid = (h.s0 + h.s1) / 2, e = (h.s1 - h.s0) / 2 - S.hx - 0.25;
                for (const q of h.lobby ? [-1, 1] : h.corner ? [-0.95, 0.95, -0.8, 0.8] : [0, -0.6, 0.6, -1, 1]) {
                    const at = mid + q * e, p = R.at(at);
                    if (Math.abs(p[2] * p[3]) > 1e-6) continue;
                    const P = (u, v) => { const x = p[0] + p[3] * u + p[2] * v, z = p[1] - p[2] * u + p[3] * v; return [b.x + x * c + z * s, b.z - x * s + z * c]; }, v0 = S.wall ? 0.04 + S.deep / 2 : 2.05 + S.deep / 2, v1 = v0 + S.deep / 2 + (S.wall ? 1.8 : 0.5);
                    // The wall behind it is straight over the whole width.
                    if ([-1, 1].some(k => { const o = R.at(at + k * (S.hx + 0.1)); return Math.abs(o[2] - p[2]) + Math.abs(o[3] - p[3]) > 1e-6; })) continue;
                    let good = [-1, 1].every(k => [v0, v1].every(v => { const o = P(k * S.hx, v); return kerbed(...o) && clear(...o, 0.15); })) && [-1, 1].every(k => floorAt(...P(k * S.hx, v0)) === WALK);
                    const far = !good ? 0 : (Math.abs(sd(...P(0, v0))[1]) > 46 ? 1 : 0) | (onCoastRoad(...P(0, v0), 8) ? 0 : 2);
                    for (let v = 0.45; good && v < v1 + 0.3; v += 0.4) for (const u of [-1, -0.5, 0, 0.5, 1]) if (!flat(...P(u * (S.hx + 0.2), Math.min(v, v1)), far)) { good = false; break; }
                    if (!good) continue;
                    want.push([order, kind, ...P(0, v0), b.ry + Math.atan2(p[2], p[3])]); break;
                }
            }
        }
        want.sort((a, b) => a[0] - b[0]);
        for (const [, kind, x, z, ry] of want) if (clear(x, z, 0.9) && seats(kind, x, z)) { claim(x, z, 0.9); props.set.push([x, z, ry, SET_KINDS.indexOf(kind), 0]); }
    }

    // ---- moored boats: s, side, kind; alongside the lower walks, clear of crossings, steps and the cascade.
    const boats = [], BOAT = [[15, 4.2], [11, 3.4], [13, 4.6], [7.5, 2.5], [10, 5.2]];
    for (const q of [1, -1]) {
        let k = q > 0 ? 0 : 2;
        for (let s = -520; s < 525; k++) {
            const kind = (k * 2 + (k >> 2) + (q > 0 ? 0 : 1)) % 5, [l, b] = BOAT[kind], c = s + l / 2, d = q * (CANAL.half - b / 2 - 0.55), bad = [...BRIDGES, ...ARCHES].some(t => Math.abs(c - t.s) < t.half + l / 2 + 3) || Math.abs(c + 320) < l / 2 + 24 || Math.abs(c - 443) < l / 2 + 24 || swims.some(t => t.side === q && Math.abs(c - t.s) < 3 + l / 2 + 1.5) || q > 0 && Math.abs(c) < 15 + l / 2;
            if (bad) { s += 3; continue; }
            const [x, z] = at(c, d), n = inland(c), flip = rnd() < 0.5 ? Math.PI : 0;
            boats.push([x, z, Math.atan2(-n[0], -n[1]) + flip, kind, c, d]);
            s += l + 5 + (boats.length % 2 ? 14 * rnd() : 34 + 20 * rnd());
        }
    }
    return { blocks, runs, blockAt, kerbed, buildings, low, doors, water, props, signals, crossings, beds, boats, streets: STREETS, free, spawn: [1052, 2046], centre: [905, 2060] };
}
export { contains };

// The layer of the minimap in the form of ../index.js townPixels: streets, lawns, roofs, and the lake.
export function mapLayer() {
    const { foot } = lots(), streets = [], greens = [];
    for (const id in STREETS) { const { pts, half } = STREETS[id]; for (let i = 1; i < pts.length; i++) streets.push([...pts[i - 1], ...pts[i], half, false, false]); }
    for (const [x, z, ry, a, b] of [[760, 1905, -0.25, 60, 50], [862, 1868, 0, 90, 26], [1000, 1930, 0.6, 50, 40], [772, 2015, 0, 50, 40]]) greens.push([x, z, ry, a, b]);
    return { streets, greens, buildings: foot.map(b => [b.x, b.z, b.ry, 2 * b.hx, 2 * b.hz]), bulbR: 0,
        water: { box: [LAKE.x - 122, LAKE.x + 122, LAKE.z - 80, LAKE.z + 80], inside: (x, z) => inLake(x, z), colour: [44, 104, 150] } };
}
export function debug() {
    const c = planCity();
    return { buildings: c.buildings.map(b => ({ id: b.id, x: b.x, z: b.z, h: b.h, part: b.part, podium: b.podium, tower: slab(b.x, b.z, b.ry, b.w / 2.3, b.q / 2.3, 4) })).concat(c.low.map(b => ({ id: b.id, x: b.x, z: b.z, h: b.h, part: 1, podium: b.podium }))), beds: c.beds.map(b => b.poly).concat(c.water.filter(f => f.foot).map(f => f.foot)), props: c.props, boats: c.boats };
}
