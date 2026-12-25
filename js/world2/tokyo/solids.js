// T-039: what stops people, cars, swimmers and the camera, from the same plan as the picture. Boxes [x, y, z, half x, half y,
// half z, turn], grouped in spots of 40 m, each one static body.
import { HULLS } from './hulls.js';
import { along, halfAt, CURB, canal, WATER, onWalk } from './net.js';
import { plane, inside, EDGE, SEA, WEIR, PIER } from './land.js';
import { gap, BRIDGES, CELLS } from './ground.js';
import { units, FOUNTAINS } from './landmarks.js';
import { solidsOf } from './props.js';

const SPOT = 40, hyp = Math.hypot;
export const RIM = 0.45;      // stone round the fountains
export function hullOf(h, data) { const a = i => (data ? data[h.id * 4 + i] : 0) * 0.05; return { x0: -h.w / 2 + a(2), x1: h.w / 2 - a(3), z0: -h.d + a(1), z1: -a(0) }; }
const read = () => HULLS ? typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(HULLS, 'base64')) : Uint8Array.from(atob(HULLS), c => c.charCodeAt(0)) : null;
export function colliders(plan) {
    const spots = new Map(), shields = [], data = read();
    const put = (kind, x, z, y0, y1, hx, hz, ry) => { const k = Math.floor(x / SPOT) * 4096 + Math.floor(z / SPOT); let c = spots.get(k); if (!c) spots.set(k, c = { items: [], kinds: [] }); c.items.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); c.kinds.push(kind); };
    // Box in the frame of o = { x, y, z, ry }; long ones are cut so that each piece belongs to its spot.
    const local = (kind, o, x0, x1, y0, y1, z0, z1, eye = false) => {
        const c = Math.cos(o.ry), s = Math.sin(o.ry), nx = Math.max(1, Math.ceil((x1 - x0) / 48)), nz = Math.max(1, Math.ceil((z1 - z0) / 48));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const hx = (x1 - x0) / 2 / nx, hz = (z1 - z0) / 2 / nz, u = x0 + hx * (2 * i + 1), v = z0 + hz * (2 * j + 1); put(kind, o.x + u * c + v * s, o.z - u * s + v * c, o.y + y0, o.y + y1, hx, hz, o.ry); }
        if (eye) shield(o, x0, x1, y0, y1, z0, z1);
    };
    const shield = (o, x0, x1, y0, y1, z0, z1) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, u = (x0 + x1) / 2, v = (z0 + z1) / 2, x = o.x + u * c + v * s, z = o.z - u * s + v * c; shields.push(x, z, hyp(hx, hz), o.y + y0, o.y + y1); for (const [a, b, r] of [[c, -s, hx], [-c, s, hx], [s, c, hz], [-s, -c, hz]]) shields.push(a, b, a * x + b * z + r); };
    const wall = (kind, a, b, y0, y1, t) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hyp(dx, dz); if (l > 0.05) put(kind, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y0, y1, l / 2, t, Math.atan2(-dz, dx)); };
    for (const h of plan.houses) { const q = hullOf(h, data); local('house', h, q.x0, q.x1, -0.6, h.h, q.z0, q.z1); shield(h, q.x0, q.x1, -0.6, h.h + 1, q.z0, 0); }
    for (const u of units(plan)) for (const [x0, x1, y0, y1, z0, z1] of u.boxes) local('landmark', u, x0, x1, y0 - 0.4, y1, z0, z1, y1 - y0 > 2.4 && Math.min(x1 - x0, z1 - z0) > 1);
    for (let id = 0; id < CELLS; id++) for (const [p, x0, x1, y0, y1, z0, z1] of solidsOf(plan, id)) local(p.k, p, x0, x1, y0 - 0.2, y1, z0, z1);
    // The canal: its walls for swimmers, its railings for everybody else.
    const at = (q, o) => { const a = along(canal, q); return [a.x + a.nx * o, a.z + a.nz * o]; };
    for (const d of [1, -1]) {
        for (let q = 0; q < canal.len; q += 4) { const e = Math.min(canal.len, q + 4), A = at(q, d * (WATER.half + 0.35)), B = at(e, d * (WATER.half + 0.35)), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (inside(...m)) wall('bank', A, B, q > WEIR ? -4 : WATER.bed - 0.5, plane(...m) + CURB - 0.08, 0.35); }
        for (let q = 0; q < WEIR; q += 2) { const A = at(q, d * (WATER.half + 0.25)), B = at(Math.min(WEIR, q + 2), d * (WATER.half + 0.25)); if (gap(...A) || gap(...B) || onWalk(...A) || onWalk(...B) || onWalk((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)) continue; const y = plane(...A) + CURB; wall('rail', A, B, y - 0.1, y + 1.15, 0.1); }
    }
    wall('bank', at(0, 11), at(0, -11), WATER.bed - 0.5, plane(...at(0, 0)) + CURB - 0.08, 0.3); wall('weir', at(WEIR, 10.6), at(WEIR, -10.6), -4, WATER.level + 0.5, 0.2);
    for (const { s, q0, q1 } of BRIDGES) { const n = Math.max(2, Math.ceil((q1 - q0) / 5)), o = halfAt(s, q0) + s.walk - 0.16; for (let k = 0; k < n; k++) for (const d of [1, -1]) { const [A, B] = [k, k + 1].map(i => { const a = along(s, q0 + (q1 - q0) * i / n); return [a.x + a.nx * o * d, a.z + a.nz * o * d]; }), y = plane(...A) + CURB; wall('parapet', A, B, y - 0.6, y + 1.2, 0.16); } }
    // The quay.
    for (let i = SEA[0]; i < SEA[1]; i++) { const a = EDGE[i], b = EDGE[i + 1], l = hyp(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = inside((a[0] + b[0]) / 2 - t[1], (a[1] + b[1]) / 2 + t[0]) ? 1 : -1, n = Math.ceil(l / 4); for (let k = 0; k < n; k++) { const P = (v, m) => [a[0] + t[0] * l * v / n - t[1] * e * m, a[1] + t[1] * l * v / n + t[0] * e * m], A = P(k, 0.4), B = P(k + 1, 0.4), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], c = along(canal, WEIR + 6); if (hyp(m[0] - c.x, m[1] - c.z) < 40) { const w = canalNear(m); if (w < WATER.half + 0.2) continue; } const y = plane(...m) + CURB; wall('quay', A, B, -4, y - 0.08, 0.4); if (!gap(...A) && !gap(...B) && !gap(...m)) wall('rail', P(k, 0.3), P(k + 1, 0.3), y - 0.1, y + 1.2, 0.08); } }
    void PIER;
    // Rims of the fountains.
    for (const f of FOUNTAINS(plan)) for (let k = 0; k < 14; k++) { const p = i => [f.x + (f.r + 0.25) * Math.cos(i / 14 * 2 * Math.PI), f.z + (f.r + 0.25) * Math.sin(i / 14 * 2 * Math.PI)]; wall('rim', p(k), p(k + 1), f.y - 0.4, f.y + 0.5, 0.25); }
    const all = [];
    for (const c of spots.values()) { const a = c.items; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 7) { const r = hyp(a[i + 3], a[i + 5]); x0 = Math.min(x0, a[i] - r); x1 = Math.max(x1, a[i] + r); z0 = Math.min(z0, a[i + 2] - r); z1 = Math.max(z1, a[i + 2] + r); } all.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: hyp(x1 - x0, z1 - z0) / 2, items: Float32Array.from(a), kinds: c.kinds }); }
    return { spots: all, shields: Float32Array.from(shields) };
    function canalNear(m) { let b = 1e9; for (let q = WEIR - 10; q <= canal.len; q += 2) { const a = along(canal, q); b = Math.min(b, Math.abs((m[0] - a.x) * a.nx + (m[1] - a.z) * a.nz) + Math.max(0, Math.abs((m[0] - a.x) * a.tx + (m[1] - a.z) * a.tz) - 2)); } return b; }
}
