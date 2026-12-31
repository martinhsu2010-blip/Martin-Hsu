// T-059 stage B (?places=1): where the places of the desert are. Pure numbers, the same in the game, in the worker and in Node.
//
// A yard is paved or gravelled land along one side of a road: from the edge of its paving, between q0 and q1 metres along it, to `deep` metres
// from its middle. It lies as high as the road beside it, so one drives and walks from the one onto the other on the level everywhere; that is the
// only way in which a place is joined to a road. Slabs are kerbed pavements on a yard, LIFT higher. What stands there is in ITEMS: one block of
// geometry each (jobs.js), its solid boxes, seats, lamps and floors come from the same code that draws it (kit.js).
import { MORE, ROAD, roads, BOX, S, G, near, outside, edgeAt, gapOf, dry, saltAt, rockGap } from '../plan.js';
import { along, hashed, heightOn, clamp, ss, mix } from '../line.js';

const hyp = Math.hypot;
export const LIFT = 0.1, KERB = 13, FRONT = 16.6;      // the pavement of the main street: from KERB to the fronts, metres from the middle of the road
// [road, side (-1: left of the way), q0, q1, deep, surface, name, slabs [q0, q1, o0, o1], ...]
const YARDS = [
    ['main', 1, 64, 188, 42, 'gravel', 'feed', []],
    ['main', -1, 197, 318, 38, 'asphalt', 'oldtown', [[198, 317, KERB, FRONT]]],
    ['main', 1, 198, 430, 31, 'asphalt', 'south1', [[199, 429, KERB, FRONT]]],
    ['main', -1, 366, 430, 45, 'asphalt', 'diner', [[381, 415, 21.6, 24]]],
    ['main', 1, 432, 640, 29.5, 'asphalt', 'south2', [[433, 461, KERB, FRONT], [477, 614, KERB, FRONT], [629, 639, KERB, FRONT]]],
    ['main', -1, 463, 532, 46, 'asphalt', 'fuel', [[480, 506, 30.2, 32.6]]],
    ['main', -1, 536, 642, 51, 'asphalt', 'motel', [[552, 632, 39.7, 41.6], [549.6, 551.6, 11, 40.5], [577, 607, 14, 30.4]]],
    ['main', 1, 642, 754, 33, 'asphalt', 'south3', [[643, 664, KERB, FRONT], [696, 753, KERB, FRONT]]],
    ['main', -1, 669, 744, 36, 'asphalt', 'north2', [[670, 743, KERB, FRONT]]],
    ['main', 1, 768, 890, 28, 'gravel', 'camp', []],
    ['main', -1, 794, 886, 32, 'gravel', 'stand', []],
    ['back', -1, 108, 236, 17, 'gravel', 'homes', []],
    ['gate', -1, 16, 68, 74, 'gravel', 'junk', []],
    ['flats', 1, 884, 1012, 84, 'gravel', 'cinema', []],
    ['flats', 1, 1186, 1272, 58, 'gravel', 'mine', []],
    ['flats', 1, 1470, 1566, 52, 'gravel', 'ranch', []]
];
export const yards = YARDS.map(([id, s, q0, q1, deep, top, name, slabs], i) => ({ i, r: ROAD[id], s, q0, q1, deep, top, name, slabs, hole: null, bays: [] })), YARD = Object.fromEntries(yards.map(y => [y.name, y]));
// Of the paving under the pool: open, so that one looks (and steps) into the basin. In the frame of the yard: q0, q1, o0, o1.
export const POOL = { q0: 583, q1: 601, o0: 17.8, o1: 26.8, deep: 1.3, low: 0.12, steps: 2.2 }; YARD.motel.hole = [POOL.q0, POOL.q1, POOL.o0, POOL.o1];
// Zebras over the main street, metres along it; bays to park in [q0, q1, o0, o1, aslant (1) or square to the road (0)], 3.1 m each: along the
// kerb of the main street but not at the zebras, and before the diner, the motel and the shop of the filling station.
export const ZEBRAS = [258, 398, 556, 706], BAY = 3.1;
for (const y of yards) if (y.r === ROAD.main) for (const [a, b, o] of y.slabs) if (o === KERB) { let q = a + 2; for (const z of [...ZEBRAS.filter(z => z > a && z < b), b + 3]) { if (z - 5 - q > 9) y.bays.push([q, z - 5, 7.4, 12.6, 1]); q = z + 5; } }
YARD.diner.bays.push([382.6, 413.6, 15.8, 21.2, 0]); YARD.motel.bays.push([556, 631, 33.4, 38.6, 0]); YARD.fuel.bays.push([508, 530, 21.5, 26.6, 0]);
const NAMES = { feed: ['Feed & Seed', '飼料行與水塔'], oldtown: ['Old Main Street', '老西部街'], diner: ["Rosie's Diner", '蘿西餐館'], fuel: ['Dusty Fuel', '塵土加油站'], motel: ['Mirage Motel', '海市蜃樓汽車旅館'], camp: ['Mesa View RV Park', '平頂山露營車園'], stand: ['Rocks & Gems', '奇石店'], homes: ['Back Street', '後街'], junk: ['Salvage Yard', '廢車場'], cinema: ['Starlite Drive-In', '星光汽車電影院'], mine: ['Last Chance Mine', '最後機會礦坑'], ranch: ['Crane Ranch', '克蘭牧場'] };

// Lines with yards, reached from as far as a yard is deep and its slopes go.
const lines = roads.filter(r => yards.some(y => y.r === r)), of = lines.map(r => yards.filter(y => y.r === r)), REACH = 116, wide = hashed(lines, BOX, REACH);
// The yard nearest to a place: { y, q, u: metres from the middle of its road, e: metres outside of it (< 0: on it) }.
const hit = { y: null, q: 0, u: 0, e: 1e9 };
export function yardAt(x, z) {
    hit.y = null; hit.e = 1e9; const L = wide(x, z);
    for (let k = 0; k < L.length; k++) { const h = L[k]; if (h.d > 1e8) continue; for (const y of of[k]) { const u = h.o * y.s; if (u < -8 || h.q < y.q0 - 40 || h.q > y.q1 + 40) continue; const a = Math.max(y.q0 - h.q, h.q - y.q1), b = Math.max(edgeAt(h.r, h.q, y.s) - u, u - y.deep), e = a > 0 && b > 0 ? hyp(a, b) : Math.max(a, b); if (e < hit.e) { hit.e = e; hit.y = y; hit.q = h.q; hit.u = u; } } }
    return hit;
}
export const levelOf = (y, q) => heightOn(y.r, clamp(q, y.q0, y.q1));
const inHole = (y, q, u) => { const h = y.hole; return !!h && q > h[0] && q < h[1] && u > h[2] && u < h[3]; };
export const slabAt = (y, q, u, m = 0) => y.slabs.some(s => q > s[0] + m && q < s[1] - m && u > s[2] + m && u < s[3] - m);
// Porches, decks and steps of the houses, once those are there: rows of eight as in ../../westcoast/land.js; filled in by index.js.
let steps = null; const F8 = 8; export function setFloors(a) { steps = null; if (!a) return; steps = { a, bins: new Map() }; for (let i = 0; i < a.length; i += F8) { const r = hyp(a[i + 3], Math.max(Math.abs(a[i + 4]), Math.abs(a[i + 5]))); for (let u = Math.floor((a[i] - r) / 16); u <= (a[i] + r) / 16; u++) for (let v = Math.floor((a[i + 1] - r) / 16); v <= (a[i + 1] + r) / 16; v++) { const k = u * 4096 + v; steps.bins.has(k) ? steps.bins.get(k).push(i) : steps.bins.set(k, [i]); } } }
const stepAt = (x, z) => { const L = steps && steps.bins.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)); if (!L) return null; let y = null; const F = steps.a; for (const i of L) { const c = Math.cos(F[i + 2]), s = Math.sin(F[i + 2]), dx = x - F[i], dz = z - F[i + 1], u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > F[i + 3] || v < F[i + 4] || v > F[i + 5]) continue; const h = F[i + 6] + (F[i + 7] - F[i + 6]) * (v - F[i + 4]) / (F[i + 5] - F[i + 4]); if (y === null || h > y) y = h; } return y; };
const poolBed = (y, q, u) => { const P = POOL, t = clamp((q - P.q0) / P.steps, 0, 1); return levelOf(y, q) + LIFT - P.deep * (t < 1 ? Math.ceil(t * 4) / 4 : 1); };
MORE.gap = (x, z) => yardAt(x, z).e;
MORE.floor = (x, z, L) => {
    const h = yardAt(x, z); if (h.e > 0) return null; for (const n of L) if (n.d < 40 && outside(n, x, z) <= 0) return null;
    const { y, q, u } = h; if (inHole(y, q, u)) return poolBed(y, q, u); const f = levelOf(y, q) + (slabAt(y, q, u) ? LIFT : 0), p = stepAt(x, z); return p !== null && p > f ? p : f;
};
MORE.water = water => { const before = water.waterAt; water.waterAt = function (x, z, out) { const h = yardAt(x, z); if (h.e > 0 || !inHole(h.y, h.q, h.u)) return before(x, z, out); const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = levelOf(h.y, h.q) + LIFT - POOL.low; o.depth = o.level - poolBed(h.y, h.q, h.u); if (o.depth <= 0) return null; o.kind = 'pool'; o.flow[0] = o.flow[1] = 0; return o; }; };
MORE.opens = (r, q, s) => yards.some(y => y.r === r && y.s === s && q > y.q0 && q < y.q1);
MORE.paves = (r, q, s) => yards.some(y => y.top === 'asphalt' && y.r === r && y.s === s && q > y.q0 && q < y.q1);
MORE.cuts = r => yards.filter(y => y.r === r).flatMap(y => [y.q0, y.q1]);
MORE.name = (x, z) => { const h = yardAt(x, z); if (h.e < 3 && NAMES[h.y.name]) return NAMES[h.y.name]; for (const n of near(x, z)) if (n.d < 34 && (n.r === ROAD.back || n.r === ROAD.main && n.q > 60 && n.q < 892)) return ['Dust Creek', '塵溪鎮']; return null; };
// The land under them: level, 8 cm below the paving; beside it a slope as long as it is high. Under the pool a pit.
export const UNDER = 0.08;
// For coarse squares: how high the land beside a yard may lie, so that no corner of the paving drowns.
MORE.under = (x, z) => { const h = yardAt(x, z); return levelOf(h.y, h.q) - UNDER - 0.17; };
MORE.bed = (H, M) => {
    for (const y of yards) {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let q = y.q0; q < y.q1 + 8; q += 8) { const p = along(y.r, Math.min(q, y.q1)); for (const u of [0, y.deep]) { const x = p.x + p.nx * y.s * u, z = p.z + p.nz * y.s * u; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
        for (let j = Math.max(0, Math.ceil((z0 - 30 - G.z0) / S)); j <= Math.min(G.nz - 1, (z1 + 30 - G.z0) / S); j++) for (let i = Math.max(0, Math.ceil((x0 - 30 - G.x0) / S)); i <= Math.min(G.nx - 1, (x1 + 30 - G.x0) / S); i++) {
            const k = j * G.nx + i; if (M[k] <= 0) continue; const x = G.x0 + i * S, z = G.z0 + j * S, h = yardAt(x, z); if (h.y !== y || h.e > 26) continue; let l = levelOf(y, h.q) - UNDER;
            const e = h.e, w = (e <= 2 ? 1 : 1 - ss((e - 2) / clamp(5 + 1.6 * Math.abs(H[k] - l), 7, 24))) * (e <= 0 ? 1 : ss((gapOf(near(x, z)) + 0.4) / 2.6)) * ss((M[k] - 1) / 5); if (y.hole && e < 0) { const [a, b, c, d] = y.hole, o = Math.max(a - h.q, h.q - b, c - h.u, h.u - d); if (o < 5.8) l -= POOL.deep + 0.5; }
            H[k] = mix(H[k], l, w);
        }
    }
};

// ---- places on the ground
// A frame: q metres along the road of a yard, u metres from its middle; +z of the frame looks at the road, +x to the right of who looks at it from there.
export function frameOf(r, s, q, u, turn = 0, lift = 0) { const p = along(r, q); return { x: p.x + p.nx * s * u, y: heightOn(r, q) + lift, z: p.z + p.nz * s * u, ry: Math.atan2(-p.nx * s, -p.nz * s) + turn }; }
// Along the frame +x is the way of q on the right side (s = 1) turned round: +x runs against q there, with q on the left side.
export const ITEMS = [];
const put = (kind, y, q, u, o = {}) => { const f = frameOf(y.r, y.s, q, u, o.turn || 0, slabAt(y, q, u - 0.01) ? 0 : 0); ITEMS.push({ id: ITEMS.length, kind, yard: y.name, q, u, side: y.s, seed: 97 + ITEMS.length * 31, ...f, o }); };
// Fronts side by side along a yard: [kind, width, options]; kind null: an open place.
const row = (y, q, list, u = FRONT) => { for (const [kind, w, o = {}] of list) { if (kind) put(kind, y, q + w / 2, u + (o.back || 0), { w: w - (o.air ?? 0.25), ...o }); q += w; } return q; };
{
    const Y = YARD, N = Y.oldtown;
    row(N, 200, [['store', 15.5, { i: 1, look: 'false', d: 15, f: 2, col: 0x9a5a3a, trim: 0xe8d8b0, two: 0x2f6f6a, trade: 'bar', blade: 0, porch: 2, neon: 1 }], ['store', 12, { i: 2, look: 'stone', d: 13, f: 2, col: 0xb8a486, trim: 0xe6dcc6, two: 0x3a3026, trade: 'office' }], ['store', 11, { i: 3, look: 'false', d: 12, f: 1, col: 0x8a7a5c, trim: 0xf0e6cc, two: 0x6a2f22, trade: 'office', porch: 1 }], [null, 3.4], ['store', 13, { i: 4, look: 'false', d: 14, f: 1, col: 0x4f7a78, trim: 0xf2e8cf, two: 0x8a2f22, trade: 'records', porch: 1, goods: 1 }],
        ['store', 20, { i: 5, look: 'false', d: 16, f: 3, col: 0xd9c08c, trim: 0x7a2f26, two: 0x2f5a52, trade: 'hotel', porch: 2, blade: 1 }], [null, 3.4], ['store', 11, { i: 28, look: 'brick', d: 13, f: 2, col: 0xa4553e, trim: 0xe2d3b4, two: 0x2c3a44, trade: 'books', awning: 1 }], ['store', 11, { i: 29, look: 'false', d: 12, f: 1, col: 0xc98a4a, trim: 0xf4ead2, two: 0x3f5a3a, trade: 'jeweller', porch: 1 }], ['store', 15, { i: 38, look: 'clap', d: 13, f: 2, col: 0xc9d0bc, trim: 0xf6f2e4, two: 0x7a3a52, trade: 'fashion', awning: 1, porch: 1 }]]);
    row(Y.south1, 201, [['store', 16, { i: 10, look: 'false', d: 13, f: 1, col: 0xb4482e, trim: 0xf4e6c4, two: 0x2f5a52, trade: 'deli', porch: 1, goods: 1 }], ['store', 10, { i: 13, look: 'clap', d: 12, f: 1, col: 0xe4dcc4, trim: 0x2f5a7a, two: 0xa8322a, trade: 'gym', pole: 1 }], ['store', 15, { i: 12, look: 'adobe', d: 13, f: 1, col: 0xd9a066, trim: 0x2f7f8a, two: 0xb8402a, trade: 'restaurant', neon: 1, patio: 1, blade: 10 }], [null, 4], ['store', 17, { i: 9, look: 'adobe', d: 13.5, f: 1, col: 0xc97f4e, trim: 0x6a3f22, two: 0x2f8f8a, trade: 'gallery', goods: 1, ladder: 1 }],
        ['store', 11.5, { i: 18, look: 'false', d: 12, f: 1, col: 0x6a4630, trim: 0xe8d2a0, two: 0xa8602a, trade: 'shoes', porch: 1, blade: 11 }], ['store', 10.5, { i: 14, look: 'brick', d: 12, f: 2, col: 0xb06a4a, trim: 0xe6dcc6, two: 0x8a6a1a, trade: 'jeweller', neon: 1, blade: 14 }], ['store', 14, { i: 11, look: 'stone', d: 12.5, f: 1, col: 0xc4b498, trim: 0xf2ecdc, two: 0x24405f, trade: 'office', flag: 1 }], [null, 3], ['chapel', 21, { back: 0.6, d: 13 }], ['cinema', 21, { d: 13.5, i: 15, col: 0xd8b48a }], ['store', 13, { i: 39, look: 'deco', d: 12, f: 1, col: 0xe8c9b0, trim: 0xf8f2e6, two: 0x2f7f8a, trade: 'cafe', awning: 1, patio: 1, blade: 12 }],
        ['wagon', 15, { i: 34 }], ['store', 14.5, { i: 24, look: 'brick', d: 12.5, f: 2, col: 0x9c5a42, trim: 0xece2cc, two: 0x2a6a5c, trade: 'deli', awning: 1, blade: 7 }], ['store', 10.5, { i: 25, look: 'clap', d: 12, f: 1, col: 0x7a8f8a, trim: 0xf6f0e0, two: 0x6a3a26, trade: 'books', porch: 1 }], ['store', 15, { i: 45, look: 'stone', d: 13, f: 1, col: 0xcbb08a, trim: 0xf0e4cc, two: 0x4a3a2c, trade: 'gallery' }]]);
    row(Y.south2, 434, [['store', 15, { i: 27, look: 'false', d: 11.6, f: 1, col: 0x4a3a34, trim: 0xd8a24a, two: 0x7a1f2a, trade: 'bar', neon: 1, porch: 1, blade: 5 }], ['store', 11.5, { i: 22, look: 'deco', d: 11.4, f: 1, col: 0xd8d2c0, trim: 0xb8322a, two: 0x2a4a7a, trade: 'deli', neon: 1, blade: 8 }], ['parking', 17, { lamps: 1 }], ['store', 10.5, { i: 23, look: 'brick', d: 11.4, f: 1, col: 0x8a4a3a, trim: 0xe2d6bc, two: 0x4a2f6a, trade: 'records', neon: 1, awning: 1 }], ['store', 14, { i: 17, look: 'deco', d: 11.6, f: 1, col: 0xb8d0cc, trim: 0xf4f4ec, two: 0x2f6f8a, trade: 'gym' }], ['store', 10.5, { i: 43, look: 'clap', d: 11.4, f: 1, col: 0xd8a85c, trim: 0xf6eed8, two: 0x5a2f22, trade: 'records', porch: 1 }], [null, 3.4],
        ['barbecue', 20, { i: 40, d: 11 }], ['firehouse', 19, { i: 21, d: 12 }], ['garden', 19, {}], ['store', 11, { i: 47, look: 'clap', d: 11.4, f: 2, col: 0xc8b8d0, trim: 0xf6f2ea, two: 0x4a5f3a, trade: 'fashion', awning: 1 }], ['store', 11.5, { i: 37, look: 'brick', d: 11.4, f: 1, col: 0x74463a, trim: 0xd8ccb4, two: 0x1f2a34, trade: 'gallery', neon: 1 }], ['store', 17, { i: 42, look: 'brick', d: 11.8, f: 3, col: 0xb0664a, trim: 0xeadfca, two: 0x3a4a40, trade: 'hotel', escape: 1 }], ['parking', 15, { lamps: 1 }]]);
    row(Y.north2, 670.5, [['store', 15, { i: 46, look: 'deco', d: 13, f: 1, col: 0xe2c49a, trim: 0xf8f2e2, two: 0xb8402a, trade: 'office', neon: 1, mast: 1 }], ['store', 12, { i: 36, look: 'clap', d: 12, f: 1, col: 0xf0d8b8, trim: 0xf8f4ea, two: 0xd8603a, trade: 'icecream', awning: 1, patio: 1 }], ['store', 17, { i: 41, look: 'brick', d: 14, f: 2, col: 0xa85c44, trim: 0xe8dcc4, two: 0x2f4a5a, trade: 'office', awning: 1 }], [null, 3.4], ['store', 11, { i: 7, look: 'adobe', d: 12, f: 1, col: 0xd8a878, trim: 0x2f6f78, two: 0xa8402a, trade: 'gallery', goods: 1 }], ['store', 13.6, { i: 16, look: 'false', d: 13, f: 1, col: 0x7a8a5c, trim: 0xf2e8cc, two: 0x6a2f3a, trade: 'jeweller', porch: 1 }]]);
    // The working west end: feed store, silos, the tower.
    put('barn', Y.feed, 84, 22, { w: 22, d: 15, i: 20 }); put('silos', Y.feed, 104, 27); put('tower', Y.feed, 122, 28); put('hut', Y.feed, 147, 21, { w: 17, d: 14, i: 19, hoist: 1 }); put('truck', Y.feed, 172, 17, { turn: Math.PI / 2 - 0.08, col: 0x2f5f7a, load: 1 }); put('truck', Y.feed, 172, 24, { turn: Math.PI / 2 + 0.05, col: 0x9a2f24, load: 0 }); put('pen', Y.feed, 107, 37); put('bales', Y.feed, 73, 15); put('bales', Y.feed, 118, 15, { few: 1 }); put('sheds', Y.feed, 172, 35, { n: 3 });
    put('diner', Y.diner, 398, 24, { w: 29, d: 8.2 }); put('board', Y.diner, 373, 41, { n: 6, turn: 0.35 }); put('island', Y.diner, 387, 9.4, { w: 9, lamp: Math.PI }); put('island', Y.diner, 408, 9.4, { w: 12, lamp: 0 }); put('sheds', Y.diner, 420, 40, { n: 2 }); put('wash', Y.diner, 404, 38, { n: 2 }); put('yardlamps', Y.diner, 398, 10, { at: [[-31, 0], [31, 0], [-28, -26], [28, -26]] });
    put('canopy', Y.fuel, 492, 20.5, { w: 27, d: 13 }); put('fuelshop', Y.fuel, 493, 32.6, { w: 24, d: 10.5, i: 6 }); put('pylon', Y.fuel, 467, 10.5, { kind: 'gas' }); put('carwash', Y.fuel, 519, 33, { w: 10, d: 10 }); put('island', Y.fuel, 483, 9.8, { w: 12, lamp: Math.PI }); put('island', Y.fuel, 509, 9.8, { w: 11, lamp: 0 }); put('stall', Y.fuel, 511, 27, { i: 35, fruit: 1 }); put('fueltanks', Y.fuel, 470, 38); put('board', Y.fuel, 527.5, 19, { n: 4, turn: -0.5, low: 1 });
    put('motel', Y.motel, 592, 41.6, { rooms: 11, w: 7, d: 8.4, first: 5 }); put('motel', Y.motel, 549.6, 25.6, { rooms: 4, w: 7, d: 8.2, first: 1, turn: Math.PI / 2 }); put('office', Y.motel, 632, 15, { w: 12, d: 10, i: 8 }); put('island', Y.motel, 583, 8.8, { w: 14, lamp: Math.PI }); put('island', Y.motel, 601, 8.8, { w: 11 }); put('backlot', Y.motel, 592, 50.3, { turn: Math.PI }); put('pool', Y.motel, 592, 22.3); put('pylon', Y.motel, 565, 11, { kind: 'motel' }); put('wash', Y.motel, 636, 34, { n: 2, sheets: 1 }); put('yardlamps', Y.motel, 592, 31.6, { at: [[-24, 0], [24, 0], [-26.8, 17], [28, 20]] });
    put('hanks', Y.south3, 654, FRONT, { w: 20, d: 13, i: 19 }); put('wrecks', Y.south3, 679, 22, { n: 5, rows: 1 }); put('square', Y.south3, 713, 24.5); put('stall', Y.south3, 742, 20, { i: 35 }); put('sheds', Y.south3, 748, 29, { n: 1 });
    put('camp', Y.camp, 786, 14, { a: 0 }); put('camp', Y.camp, 806, 15, { a: 1 }); put('camp', Y.camp, 826, 14, { a: 2 }); put('camp', Y.camp, 846, 15, { a: 3 }); put('camp', Y.camp, 866, 14, { a: 4 }); put('campsign', Y.camp, 881, 12.4, { i: 33 }); put('washhouse', Y.camp, 816, 26.4, { w: 9, d: 5 });
    put('store', Y.stand, 812, 17, { i: 16, look: 'metal', d: 11, f: 1, w: 16, col: 0xb8b0a0, trim: 0xf0e8d4, two: 0x8a3a2a, trade: 'jeweller', goods: 1 }); put('dino', Y.stand, 838, 17); put('stall', Y.stand, 856, 16, { i: 35, fruit: 1 }); put('board', Y.stand, 878, 24, { n: 6, turn: 0.5 });
    for (let k = 0; k < 6; k++) put('trailer', Y.homes, 119 + k * 21, 10.6, { k });
    put('junkgate', Y.junk, 42, 9, { i: 32 }); for (const [k, q] of [22, 35, 48, 61].entries()) put('stacks', Y.junk, q, 46, { k, n: 17, from: k ? 0 : 4 }); put('crane', Y.junk, 41.5, 66); put('trailer', Y.junk, 24, 14, { k: 9 });
    put('screen', Y.cinema, 948, 77, { w: 42 }); for (const [k, u] of [33, 45, 57].entries()) put('ramps', Y.cinema, 948, u, { k }); put('playground', Y.cinema, 948, 67.5); put('snackbar', Y.cinema, 950, 16.5, { w: 18, d: 7, i: 31 }); put('marquee', Y.cinema, 893, 11, {}); put('booth', Y.cinema, 905, 11.5, {});
    put('headframe', Y.mine, 1238, 36); put('adit', Y.mine, 1218, 57, {}); put('minehouse', Y.mine, 1256, 27, { w: 13, d: 9 }); put('minegear', Y.mine, 1226, 14.5); put('orebin', Y.mine, 1202, 26); put('minesign', Y.mine, 1192, 10, { i: 30 }); put('wrecks', Y.mine, 1262, 45, { n: 2, rows: 1, old: 1 });
    put('barn', Y.ranch, 1494, 32, { w: 20, d: 15, red: 1 }); put('house', Y.ranch, 1526, 24, { w: 13, d: 10 }); put('windpump', Y.ranch, 1512, 44); put('corral', Y.ranch, 1550, 36); put('minesign', Y.ranch, 1476, 9, { i: 44 }); put('bales', Y.ranch, 1482, 17); put('wash', Y.ranch, 1540, 19, { n: 2 }); put('tractor', Y.ranch, 1506, 17);
}
// A place of the ground in the frame of an item.
const local = (f, x, z) => { const c = Math.cos(f.ry), k = Math.sin(f.ry), dx = x - f.x, dz = z - f.z; return [dx * c - dz * k, dx * k + dz * c]; }, spotOf = (r, s, q, u) => { const p = along(r, q); return [p.x + p.nx * s * u, p.z + p.nz * s * u, p]; };
const dice = n => ((Math.imul(n + 77, 2654435761) >>> 0) % 1009) / 1009, KINDS = ['sedan', 'pickup', 'fins', 'wagon', 'sedan', 'pickup', 'van', 'fins'], TONES = [0xe8dcc0, 0xa8322a, 0x3f7f8c, 0x2f4f7a, 0xd8b45a, 0x6a8a6c, 0xc86a34, 0x9aa4a8, 0x7a2f3a, 0x23262a, 0xb8c8c0, 0xd8d4c8];
// Along the kerb of the main street: lamps every 26 m, between them what a pavement has; the names of the streets at the zebras.
const KERBSIDE = ['hydrant', 'can', 'bench', 'news', 'trough', 'post', 'can', 'bench', 'meter', 'can'];
for (const y of yards) if (y.r === ROAD.main) for (const [a, b, o] of y.slabs) if (o === KERB) for (let q0 = a; q0 < b - 1; q0 += 52) {
    const q1 = Math.min(b, q0 + 52), f = frameOf(y.r, y.s, (q0 + q1) / 2, FRONT), list = [], add = (k, q, v = 0, u = KERB + 0.42) => { if (ZEBRAS.some(z => Math.abs(z - q) < 3)) return; const [x, z] = spotOf(y.r, y.s, q, u); list.push([k, ...local(f, x, z), v]); };
    for (let q = Math.ceil((q0 - 5) / 13) * 13 + 5; q < q1 - 0.6; q += 13) { if (q < q0 + 0.6) continue; const k = Math.round((q - 5) / 13); add(k & 1 ? KERBSIDE[(k * 3 + y.i) % 10] : 'lamp', q); }
    ZEBRAS.forEach((z, i) => { if (z + 3.4 > q0 && z + 3.4 < q1) add('name', z + 3.4, i * 2 % 8 + (y.s > 0 ? 1 : 0)); }); put('street', y, (q0 + q1) / 2, FRONT, { list });
}
// Cars in the bays (material.js paints them): nose to the kerb.
for (const y of yards) for (const [a, b, o0, o1, slant] of y.bays) {
    const k = slant ? 0.45 * y.s : 0, u = (o0 + o1) / 2, all = []; for (let n = Math.ceil((a - k * u) / BAY); (n + 1) * BAY + k * u < b - 0.4; n++) { const q = (n + 0.5) * BAY + k * u, d = dice(n * 7 + y.i * 131); if (q < a + 1.6 || d > (slant ? 0.52 : 0.62)) continue; const [x, z] = spotOf(y.r, y.s, q, u); if (ITEMS.some(i => i.kind === 'board' && Math.hypot(i.x - x, i.z - z) < 6)) continue; all.push([q, n]); }
    for (let i = 0; i < all.length;) { const q0 = all[i][0], part = []; while (i < all.length && all[i][0] < q0 + 40) part.push(all[i++]); const qm = (q0 + part.at(-1)[0]) / 2, f = frameOf(y.r, y.s, qm, u), list = part.map(([q, n]) => { const [x, z, p] = spotOf(y.r, y.s, q, u), l = hyp(k, 1), dx = (p.nx * y.s + p.tx * k) / l, dz = (p.nz * y.s + p.tz * k) / l, back = dice(n + 5) > 0.86 ? Math.PI : 0; return [...local(f, x, z), Math.atan2(dx, dz) - f.ry + back, KINDS[Math.floor(dice(n * 3 + y.i) * 8)], TONES[Math.floor(dice(n * 11 + 3) * 12)]]; }); put('cars', y, qm, u, { list }); }
}
// What stands apart from the yards, on the ground of the desert; its height is asked there (jobs.js): mills [x, z], boards [road, side, q,
// metres from its middle, picture], strings of poles [road, metres from its middle (< 0: left), from, to], small things [kind, road, side, q, u, options].
export const MILLS = [[-372, -1406], [-296, -1412], [-214, -1408], [-136, -1414], [-60, -1404], [-250, -1178], [-140, -1186], [-392, -1142]];
const BOARDS = [['main', 1, 28, 14.5, 4], ['main', -1, 150, 14, 7], ['canyon', -1, 1586, 20, 5], ['flats', -1, 80, 13, 6], ['flats', -1, 470, 15, 0], ['flats', 1, 716, 16, 8], ['flats', -1, 1120, 15, 2], ['flats', 1, 1380, 15, 10], ['north', 1, 60, 15, 1], ['north', -1, 300, 15, 11]];
const 
// Joshua trees, in groups beside the roads: [road, from, to, every so many metres].
GROVES = [['main', 24, 180, 46], ['main', 776, 1130, 52], ['canyon', 60, 420, 60], ['canyon', 1380, 1640, 48], ['flats', 40, 1840, 44], ['rim', 40, 900, 70], ['south', 10, 160, 50], ['north', 40, 330, 60]], LINES = [['main', 37, 196, 756], ['flats', -9.6, 60, 1740], ['main', -11.5, 20, 176]], GAP = 42;
let loose = null; export function outdoors(ground, free = () => true) {
    if (loose) return loose; loose = []; const add = (kind, x, z, ry, o = {}) => loose.push({ id: ITEMS.length + loose.length, kind, yard: '', q: 0, u: 0, side: 1, seed: 4001 + loose.length * 37, x, y: ground(x, z), z, ry, o });
    MILLS.forEach(([x, z], i) => add('mill', x, z, 2.2 + 0.25 * Math.sin(i * 2.3)));
    // A board turns towards who comes along the road on its side.
    for (const [r, s, q, u, n] of BOARDS) { const [x, z, p] = spotOf(ROAD[r], s, q, u), k = 0.9 * s; add('board', x, z, Math.atan2(-p.nx * s - p.tx * k, -p.nz * s - p.tz * k), { n }); }
    GROVES.forEach(([id, a, b, every], g) => { const r = ROAD[id]; for (let q = a, n = 0; q < Math.min(b, r.len - 8); q += every, n++) for (const side of [-1, 1]) {
        const h = dice(g * 977 + n * 31 + (side > 0 ? 7 : 0)), k = g * 613 + n * 53 + side; if (h < 0.2) continue; const [X, Z] = spotOf(r, side, q + 18 * dice(k + 1), 22 + 34 * dice(k + 2)), list = []; for (let i = 0; i < 9; i++) {
            const t = 2.4 * i + 6 * dice(k + i * 5), d = i ? 3 + 13 * dice(k + i * 7 + 3) : 0, x = X + Math.cos(t) * d, z = Z + Math.sin(t) * d, tree = i % 3 === 0; if (dry(x, z) < 0.55 || saltAt(x, z) > 0.1 || rockGap(x, z) < 3 || gapOf(near(x, z)) < (tree ? 7 : 5) || yardAt(x, z).e < 5 || !free(x, z)) continue;
            const y = ground(x, z), steep = hyp(ground(x + 2, z) - ground(x - 2, z), ground(x, z + 2) - ground(x, z - 2)) / 4; if (steep > 0.4 || y < 1.5) continue; if (tree && list.some(o => !o[2] && hyp(o[0] + X - x, o[1] + Z - z) < 5)) continue; list.push([x - X, z - Z, tree ? 0 : 1 + (i + n) % 3, 0.8 + 0.55 * dice(k + i * 11), t]); }
        if (list.some(o => !o[2])) add('grove', X, Z, 0, { list }); } });
    for (const [id, u, q0, q1] of LINES) { const r = ROAD[id], P = []; for (let q = q0; q <= q1; q += GAP) { const p = along(r, q), x = p.x + p.nx * u, z = p.z + p.nz * u; if (near(x, z).some(h => h.d < 40 && outside(h, x, z) < 1.2) || Math.abs(u) < 20 && yardAt(x, z).e < 1.5) { P.push(null); continue; } P.push([x, ground(x, z), z, p.tx, p.tz, 0]); } for (let i = 0; i < P.length; i += 4) { const L = P.slice(Math.max(0, i - 1), i + 4).map((p, k) => p && [...p.slice(0, 5), i && !k ? 1 : 0]).filter(Boolean); if (L.some(p => !p[5])) add('poles', L[0][0], L[0][2], 0, { line: L }); } }
    return loose;
}
