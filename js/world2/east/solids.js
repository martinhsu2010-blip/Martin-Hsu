// T-051: what stops people, cars, swimmers and the camera, from the same plan as the picture. Boxes [x, y, z, half x, half y,
// half z, turn], grouped in spots of 40 m, each one static body; floors above the ground. After ../westcoast/solids.js.
import { CELLS } from './ground.js';
import { solidsOf, DECKS } from './props.js';
import { masses, columns, walls } from './plan.js';
import { groundY } from './land.js';
import { CURB } from './net.js';

const SPOT = 40, hyp = Math.hypot;
export function colliders(plan) {
    const spots = new Map(), shields = [];
    const put = (kind, x, z, y0, y1, hx, hz, ry) => { const k = Math.floor(x / SPOT) * 4096 + Math.floor(z / SPOT); let c = spots.get(k); if (!c) spots.set(k, c = { items: [], kinds: [] }); c.items.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); c.kinds.push(kind); };
    const local = (kind, o, x0, x1, y0, y1, z0, z1) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), nx = Math.max(1, Math.ceil((x1 - x0) / 48)), nz = Math.max(1, Math.ceil((z1 - z0) / 48)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const hx = (x1 - x0) / 2 / nx, hz = (z1 - z0) / 2 / nz, u = x0 + hx * (2 * i + 1), v = z0 + hz * (2 * j + 1); put(kind, o.x + u * c + v * s, o.z - u * s + v * c, o.y + y0, o.y + y1, hx, hz, o.ry); } };
    const shield = (o, x0, x1, y0, y1, z0, z1) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, u = (x0 + x1) / 2, v = (z0 + z1) / 2, x = o.x + u * c + v * s, z = o.z - u * s + v * c; shields.push(x, z, hyp(hx, hz), o.y + y0, o.y + y1); for (const [a, b, r] of [[c, -s, hx], [-c, s, hx], [s, c, hz], [-s, -c, hz]]) shields.push(a, b, a * x + b * z + r); };
    for (const h of plan.houses) {
        for (const b of masses(h)) { local('house', h, ...b); shield(h, ...b); } if (h.f === 'mid') { if (h.court) { const [a, b, c, d] = h.court, m = (a + b) / 2, z = (c + d) / 2, r = Math.min(1.5, (b - a) * 0.18); local('basin', h, m - r, m + r, h.low - 0.3, h.low + 0.9, z - r, z + r); } continue; } for (const b of columns(h)) local('column', h, ...b);
        // Garden walls step with the ground: a box every 6 m.
        const c = Math.cos(h.ry), s = Math.sin(h.ry), G = (u, v) => groundY(h.x + u * c + v * s, h.z - u * s + v * c) + CURB - h.y;
        for (const [x0, z0, x1, z1, k, q] of walls(h)) { const l = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 6)), t = k === 'hedge' ? 0.32 : 0.12; for (let i = 0; i < n; i++) { const a = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], b = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], ya = G(...a), yb = G(...b); local('wall', h, Math.min(a[0], b[0]) - (z0 === z1 ? 0 : t), Math.max(a[0], b[0]) + (z0 === z1 ? 0 : t), Math.min(ya, yb) - 0.4, Math.max(ya, yb) + q, Math.min(a[1], b[1]) - (z0 === z1 ? t : 0), Math.max(a[1], b[1]) + (z0 === z1 ? t : 0)); } }
    }
    for (let id = 0; id < CELLS; id++) for (const [p, x0, x1, y0, y1, z0, z1] of solidsOf(plan, id)) if (y1 > y0 + 0.2) local(p.k, p, x0, x1, y0, y1, z0, z1);
    const all = []; for (const c of spots.values()) { const a = c.items; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 7) { const r = hyp(a[i + 3], a[i + 5]); x0 = Math.min(x0, a[i] - r); x1 = Math.max(x1, a[i] + r); z0 = Math.min(z0, a[i + 2] - r); z1 = Math.max(z1, a[i + 2] + r); } all.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: hyp(x1 - x0, z1 - z0) / 2, items: Float32Array.from(a), kinds: c.kinds }); }
    return { spots: all, shields: Float32Array.from(shields) };
}
export function floors(plan) { const R = []; for (const h of plan.houses) for (const [cx, half, z0, z1, y0, y1] of h.entry.rows) R.push(h.x + Math.cos(h.ry) * cx, h.z - Math.sin(h.ry) * cx, h.ry, half, z0, z1, h.y + y0, h.y + y1); for (const r of DECKS(plan)) R.push(...r); return Float32Array.from(R); }
