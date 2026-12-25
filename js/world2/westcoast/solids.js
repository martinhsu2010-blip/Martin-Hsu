// T-040: what stops people, cars, swimmers and the camera, from the same plan as the picture. Boxes [x, y, z, half x, half y,
// half z, turn], grouped in spots of 40 m, each one static body.
import { CELLS } from './ground.js';
import { units } from './landmarks.js';
import { solidsOf, DECKS } from './props.js';
import { masses } from './plan.js';

const SPOT = 40, hyp = Math.hypot;
export function colliders(plan) {
    const spots = new Map(), shields = [];
    const put = (kind, x, z, y0, y1, hx, hz, ry) => { const k = Math.floor(x / SPOT) * 4096 + Math.floor(z / SPOT); let c = spots.get(k); if (!c) spots.set(k, c = { items: [], kinds: [] }); c.items.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); c.kinds.push(kind); };
    // Box in the frame of o = { x, y, z, ry }; long ones are cut so that each piece belongs to its spot.
    const local = (kind, o, x0, x1, y0, y1, z0, z1, eye = false) => {
        const c = Math.cos(o.ry), s = Math.sin(o.ry), nx = Math.max(1, Math.ceil((x1 - x0) / 48)), nz = Math.max(1, Math.ceil((z1 - z0) / 48));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const hx = (x1 - x0) / 2 / nx, hz = (z1 - z0) / 2 / nz, u = x0 + hx * (2 * i + 1), v = z0 + hz * (2 * j + 1); put(kind, o.x + u * c + v * s, o.z - u * s + v * c, o.y + y0, o.y + y1, hx, hz, o.ry); }
        if (eye) shield(o, x0, x1, y0, y1, z0, z1);
    };
    const shield = (o, x0, x1, y0, y1, z0, z1) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, u = (x0 + x1) / 2, v = (z0 + z1) / 2, x = o.x + u * c + v * s, z = o.z - u * s + v * c; shields.push(x, z, hyp(hx, hz), o.y + y0, o.y + y1); for (const [a, b, r] of [[c, -s, hx], [-c, s, hx], [s, c, hz], [-s, -c, hz]]) shields.push(a, b, a * x + b * z + r); };
    for (const h of plan.houses) { const M = masses(h); M.forEach((b, i) => { local('house', h, ...b); shield(h, b[0], b[1], b[2], i || M.length > 1 ? b[3] : Math.max(b[3], h.h + 0.4), b[4], b[5]); }); }
    for (const u of units(plan)) for (const [x0, x1, y0, y1, z0, z1] of u.boxes) local('landmark', u, x0, x1, y0 - 0.4, y1, z0, z1, y1 - y0 > 2.4 && Math.min(x1 - x0, z1 - z0) > 1);
    for (let id = 0; id < CELLS; id++) for (const [p, x0, x1, y0, y1, z0, z1] of solidsOf(plan, id)) local(p.k, p, x0, x1, y0, y1, z0, z1);
    const all = [];
    for (const c of spots.values()) { const a = c.items; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 7) { const r = hyp(a[i + 3], a[i + 5]); x0 = Math.min(x0, a[i] - r); x1 = Math.max(x1, a[i] + r); z0 = Math.min(z0, a[i + 2] - r); z1 = Math.max(z1, a[i + 2] + r); } all.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: hyp(x1 - x0, z1 - z0) / 2, items: Float32Array.from(a), kinds: c.kinds }); }
    return { spots: all, shields: Float32Array.from(shields) };
}
// Floors above the ground (see setFloors in land.js): stoops, porches, arcades, terraces, ramps.
export function floors(plan) {
    const R = [], add = (o, [cx, half, z0, z1, y0, y1, turn = 0]) => R.push(o.x + Math.cos(o.ry + turn) * cx, o.z - Math.sin(o.ry + turn) * cx, o.ry + turn, half, z0, z1, o.y + y0, o.y + y1);
    for (const h of plan.houses) for (const r of h.entry.rows) add(h, r); for (const u of units(plan)) for (const r of u.floors) add(u, r); for (const r of DECKS(plan)) R.push(...r); return Float32Array.from(R);
}
