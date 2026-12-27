// T-032 L3b-2: the heavy work of the old town as named jobs with plain arrays as results, so that worker.js can do
// it on another thread. Where there is no worker index.js runs the same jobs in the frame.
import { EDGE, STREETS, ground, join } from './land.js';
import { planCity, forgetCity, centre, sideOf } from './plan.js';
import { colliders, prisms } from './solids.js';
import { Mesh, buffers } from './mesh.js';
import { buildGround, farGround, forgetGround, sectorOf, sectorBox, SECT } from './ground.js';
import { far, mid, near, overhead, bracket, top } from './houses.js';
import { special, basin, festoons } from './squares.js';
import { KINDS, POOL, PLAIN_FAR, maskOf, prop } from './props.js';
import { SET } from '../shops.js';
import { prepare } from '../fountains.js';
import { paintLayers } from './paint.js';

// Near detail comes in cells of this size.
export const CELL = 80, NX = Math.ceil((EDGE.east - EDGE.west) / CELL);
const cellOf = (x, z) => Math.max(0, Math.min(NX - 1, Math.floor((x - EDGE.west) / CELL))) + NX * Math.max(0, Math.floor((z - (EDGE.north ?? 560)) / CELL));
const middle = q => [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2];
const done = g => { const value = g.pack(); return { value, transfer: buffers(value) }; };
// What belongs to each sector and cell; made once per plan.
let index = null, of = null;
function sorted() {
    const city = planCity(); if (of === city) return index;
    of = city; index = { sector: Array.from({ length: SECT.nx * SECT.nz }, () => ({ houses: [], passages: [], special: [], water: [] })), cell: new Map() };
    const cell = (x, z) => { const k = cellOf(x, z); let c = index.cell.get(k); if (!c) index.cell.set(k, c = { id: k, houses: [], passages: [], lights: [], strings: [] }); return c; };
    for (const h of city.houses) { const [x, z] = centre(h.P); index.sector[sectorOf(x, z)].houses.push(h); cell(x, z).houses.push(h); }
    for (const q of city.passages) { const m = middle(q); index.sector[sectorOf(...m)].passages.push(q); cell(...m).passages.push(q); }
    for (const o of city.special) index.sector[sectorOf(o.x, o.z)].special.push(o);
    for (const f of city.water) index.sector[sectorOf(f.x, f.z)].water.push(f);
    for (const s of city.strings) cell(s[0][0], s[0][2]).strings.push(s);
    for (const s of STREETS) for (const l of s.lights || []) cell(l[0], l[1]).lights.push(l);
    return index;
}
export const JOBS = {
    *plan({ joins } = {}) {
        if (joins) join(joins);
        const t = performance.now(), city = planCity(), planMs = performance.now() - t; yield;
        const spots = colliders(city); yield;
        const solid = prisms(city), I = sorted();
        const sectors = I.sector.map((s, id) => { const B = sectorBox(id), H = s.houses; return { id, box: [Math.min(B[0], ...H.map(h => Math.min(...h.P.map(p => p[0])))), Math.max(B[1], ...H.map(h => Math.max(...h.P.map(p => p[0])))), Math.min(B[2], ...H.map(h => Math.min(...h.P.map(p => p[1])))), Math.max(B[3], ...H.map(h => Math.max(...h.P.map(p => p[1]))))], y: [Math.min(1, ...H.map(h => h.low)), Math.max(12, ...H.map(h => top(h) + h.rise), ...s.special.map(o => o.y + (o.tall ?? (o.kind === 'dome' ? 58 : o.kind === 'clock' ? 56 : o.kind === 'column' ? 26 : 24))))] }; });
        const cells = [...I.cell.values()].filter(c => c.houses.length || c.strings.length || c.passages.length).map(c => { const x = c.houses.flatMap(h => h.P.map(p => p[0])).concat(c.strings.map(s => s[0][0]), c.passages.map(q => middle(q)[0])), z = c.houses.flatMap(h => h.P.map(p => p[1])).concat(c.strings.map(s => s[0][2]), c.passages.map(q => middle(q)[1])), y = c.houses.map(top); return { id: c.id, box: [Math.min(...x) - 2, Math.max(...x) + 2, Math.min(...z) - 2, Math.max(...z) + 2], h: Math.max(8, ...y) + 6, y0: Math.min(...c.houses.map(h => h.low), 1.5) }; });
        return { value: { planMs, spots, prisms: solid, sectors, cells, props: pooled(city.props), water: city.water, pools: lightPools(city), blocks: city.blocks.map(b => b.poly.map(p => [p[0], p[1]])), counts: { blocks: city.blocks.length, houses: city.houses.length, passages: city.passages.length, shops: city.houses.filter(h => h.shop).length } } };
    },
    *paint({ size }) { const value = yield* paintLayers(size); return { value, transfer: [value.buffer] }; },
    *water({ fine }) { const value = yield* prepare(planCity().water, !fine); return { value, transfer: Object.values(value).map(a => a.buffer) }; },
    *ground({ id }) { const g = new Mesh(12000); yield* buildGround(g, id); return done(g); },
    // Sectors far from the camera: outer walls, a tent for each roof, a sheet for the streets.
    *far({ id, fine }) { const g = new Mesh(9000), s = sorted().sector[id]; farGround(g, id); let n = 0; for (const h of s.houses) { far(g, h, !fine); if (++n % 60 === 0) yield; } for (const o of s.special) if (o.kind !== 'kiosk') special(g, o, false); return done(g); },
    *mid({ id, fine }) { const g = new Mesh(24000), s = sorted().sector[id]; let n = 0; for (const h of s.houses) { mid(g, h); if (++n % 40 === 0) yield; } for (const q of s.passages) overhead(g, q, false); yield; for (const o of s.special) special(g, o, fine); for (const f of s.water) basin(g, f, fine); return done(g); },
    *near({ id, fine }) { const g = new Mesh(24000), c = sorted().cell.get(id); let n = 0; for (const h of c.houses) { near(g, h, fine); if (++n % 8 === 0) yield; } for (const q of c.passages) overhead(g, q, true); for (const l of c.lights) bracket(g, ...l); if (c.strings.length) festoons(g, { strings: c.strings }); return done(g); },
    *props({ fine }) { const value = {}, transfer = []; for (const k of KINDS) { value[k] = prop(k, fine).pack(); transfer.push(...buffers(value[k])); yield; } return { value, transfer }; }
};
// The pieces by the pool that draws them. A set of T-036 also says which of its parts are shown, and one without a
// parasol how much of the radius of its pool it is worth.
export function pooled(props) { const out = {}; for (const k in props) { const l = out[POOL[k] || k] ||= []; for (const e of props[k]) l.push(SET[k] ? [...e, maskOf(k), POOL[k] ? PLAIN_FAR : 1] : e); } return out; }
export function forget() { forgetCity(); forgetGround(); index = of = null; }
// Light on the ground: under lamps, stalls and lanterns, before the shops. [x, y, z, ry, half x, half z, colour].
function lightPools(city) {
    const out = [], P = city.props, y = (x, z) => ground(x, z) + 0.045;
    for (const [x, z, , s] of P.lamp) out.push([x, y(x, z), z, 0, s ? 5.5 : 8.5, s ? 5.5 : 8.5, 0xe0a060]);
    for (const [x, z, ry] of P.stall) out.push([x + Math.sin(ry) * 1.2, y(x, z), z + Math.cos(ry) * 1.2, ry, 2.8, 2.8, 0x9c6c3c]);
    for (const h of city.houses) if (h.shop) { const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], narrow = sideOf(a[2]) === 'passage', x = (a[0] + b[0]) / 2 + n[0] * 1.2, z = (a[1] + b[1]) / 2 + n[1] * 1.2; out.push([x, y(x, z), z, Math.atan2(n[0], n[1]), l / 2 + 0.6, narrow ? 2.4 : 4, narrow ? 0x8a6038 : 0xb87e48]); }
    for (const q of [...city.passages, ...STREETS]) for (const [x, z, ry] of q.lights || []) { const u = x + Math.sin(ry) * 1.2, v = z + Math.cos(ry) * 1.2; out.push([u, y(u, v), v, ry, 3.4, 3.4, 0xa86c34]); }
    return out;
}
