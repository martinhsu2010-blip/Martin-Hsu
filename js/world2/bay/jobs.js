// T-035-1: the heavy work of the bay city as named jobs with plain arrays as results, so that worker.js can
// do it on another thread. Where there is no worker index.js runs the same jobs in the frame.
import { planCity, forgetCity, mapLayer } from './plan.js';
import { colliders, prisms } from './solids.js';
import { Mesh, buffers } from './geo.js';
import { buildGround, buildWorks, buildBasins } from './ground.js';
import { tower, opera, pavilion } from './shapes.js';
import { KINDS, prop } from './props.js';
import { cityMap } from './water.js';
import { prepare } from '../fountains.js';
import { paintLayers } from './paint.js';
import { FRAME, L } from './material.js';
import { WALK, BASE } from './land.js';
import { SET_KINDS, SET_SOLID } from '../shops.js';

// Buildings whose near level is one mesh: loaded and dropped together.
const SECTORS = [['q1', 'q2', 'q3'], ['h1', 'gate'], ['h2', 'h3', 'h4'], ['gold'], ['needle'], ['lantern'], ['ringed'], ['k1', 'q4', 'q5'], ['q6', 'q7', 'q8'], ['e1', 'e2'], ['g1', 'clubW', 'kioskW'], ['clubE', 'g4', 'g5'], ['b1', 'b2', 'b3', 'kioskE'], ['opera']];
const one = (g, b, near, fine) => { b.kind === 'opera' ? opera(g, { ...b, y: WALK }, near, fine) : b.kind ? pavilion(g, { ...b, y: WALK }, near, fine) : tower(g, b, near, fine); };
export const JOBS = {
    *plan() {
        const t = performance.now(), city = planCity(), all = [...city.buildings, ...city.low], planMs = performance.now() - t, spots = solids(city), solid = prisms(city);
        const sectors = SECTORS.map((ids, id) => { const B = all.filter(b => ids.includes(b.id)), r = b => Math.hypot(b.hx, b.hz); return { id, ids, box: [Math.min(...B.map(b => b.x - r(b))), Math.max(...B.map(b => b.x + r(b))), Math.min(...B.map(b => b.z - r(b))), Math.max(...B.map(b => b.z + r(b)))], h: Math.max(...B.map(b => b.h)) }; });
        yield;
        return { value: { planMs, spots, prisms: solid, sectors, blocks: city.blocks, buildings: city.buildings, low: city.low, doors: city.doors, water: city.water, props: city.props, signals: city.signals, crossings: city.crossings, beds: city.beds, boats: city.boats, pools: lightPools(city), spawn: city.spawn } };
    },
    *paint({ size }) { const value = yield* paintLayers(size); return { value, transfer: [value.buffer] }; },
    *water({ fine }) { const value = yield* prepare(planCity().water, !fine); return { value, transfer: Object.values(value).map(a => a.buffer) }; },
    *cityMap() { const value = yield* cityMap(planCity(), FRAME); return { value, transfer: [value.buffer] }; },
    *ground({ shores = false, inward = [] }) { const g = new Mesh(34000); yield* buildGround(g, planCity(), shores, inward); return done(g); },
    *works({ fine }) { const g = new Mesh(64000), city = planCity(); yield* buildWorks(g, city, fine); buildBasins(g, city.water, fine); return done(g); },
    *skyline({ fine }) { const g = new Mesh(180000), city = planCity(); for (const b of [...city.buildings, ...city.low]) { one(g, b, false, fine && b.part !== 2); yield; } return done(g); },
    // Boxes that only throw shadows.
    *shade() { const g = new Mesh(2400), m = { l: 0, k: 0, t: 0, p: 24, c: [1, 1, 1] }, city = planCity(); for (const b of city.buildings) { g.box(b.x, WALK + b.podiumH / 2, b.z, b.hx, b.podiumH / 2, b.hz, m, b.ry); g.cylinder(b.x, WALK, b.z, b.r * 0.92, b.r * 0.62, b.h, 10, m, true); } for (const b of city.low) g.box(b.x, WALK + b.h / 2, b.z, b.hx * 0.9, b.h / 2, b.hz * 0.9, m, b.ry); yield; return done(g); },
    *sector({ id }) { const g = new Mesh(40000), city = planCity(); for (const b of [...city.buildings, ...city.low]) if (SECTORS[id].includes(b.id)) { one(g, b, true, true); yield; } return done(g); },
    *props({ fine }) { const value = {}, transfer = []; for (const k of KINDS) { value[k] = prop(k, fine).pack(); transfer.push(...buffers(value[k])); yield; } return { value, transfer }; }
};
const done = g => { const value = g.pack(); return { value, transfer: buffers(value) }; };
// The boxes of solids.js and those of the sets before the shops, each in the spot of its 45 m cell.
export function solids(city) {
    const spots = colliders(city), key = (x, z) => Math.floor(x / 45) * 1000 + Math.floor(z / 45), cells = new Map(spots.map(s => [key(s.items[0], s.items[2]), s]));
    for (const [px, pz, ry, k] of city.props.set) for (const [u, v, hu, hv, h] of SET_SOLID[SET_KINDS[k]]) {
        const c = Math.cos(ry), s = Math.sin(ry), x = px + u * c + v * s, z = pz - u * s + v * c, r = Math.hypot(hu, hv), id = key(x, z); let g = cells.get(id);
        if (!g) { g = { x, z, r, items: [], kinds: [] }; cells.set(id, g); spots.push(g); }
        g.items.push(x, WALK + h / 2 - 0.1, z, hu, h / 2 + 0.1, hv, ry); g.kinds.push('set'); g.r = Math.max(g.r, Math.hypot(x - g.x, z - g.z) + r);
    }
    return spots;
}
// Light on the ground: under lamps and lanterns, in front of shops. [x, y, z, ry, half x, half z, colour].
function lightPools(city) {
    const out = [], T = city.props;
    for (const [x, z, ry] of T.lamp) out.push([x - Math.sin(ry) * 2.6, BASE + 0.05, z - Math.cos(ry) * 2.6, ry, 8.5, 9.5, 0x8a5c30]);
    for (const [x, z] of T.post) out.push([x, WALK + 0.04, z, 0, 5.5, 5.5, 0x75502c]);
    for (const [x, z] of T.cafe) out.push([x, WALK + 0.045, z, 0, 2.6, 2.6, 0x5e3c1c]);
    for (const b of [...city.buildings, ...city.low]) for (const [q, h, w] of [[1, b.hz, b.hx], [-1, b.hz, b.hx]]) { const s = Math.sin(b.ry) * q, c = Math.cos(b.ry) * q; out.push([b.x + s * (h + 1.6), WALK + 0.05, b.z + c * (h + 1.6), b.ry, w + 2, 6, 0x7a4f26]); }
    for (const b of city.buildings) for (const q of [1, -1]) { const s = Math.cos(b.ry) * q, c = -Math.sin(b.ry) * q; out.push([b.x + s * (b.hx + 1.6), WALK + 0.05, b.z + c * (b.hx + 1.6), b.ry, 6, b.hz + 2, 0x7a4f26]); }
    return out;
}
export { forgetCity, mapLayer, L };
