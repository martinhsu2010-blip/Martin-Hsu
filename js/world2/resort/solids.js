// T-037: what stops people, cars, swimmers and the camera in the cliff town, from the same plan as the picture.
// Boxes [x, y, z, half x, half y, half z, turn] and upright prisms, grouped in spots of 28 m, each one static body.
import { intervals, guarded } from './highway.js';
import { net, ground, highway, streets, DESERT } from './land.js';
import { eachGround, THICK, TILES } from './streets.js';
import { STACKS, ARCH } from './plan.js';
import { buildLandmarks } from './landmarks.js';
import { HULLS } from './props.js';
import { Mesh } from './geo.js';

const TAU = Math.PI * 2, SPOT = 28;
const DEEP = { quay: 0.9, kerb: 0.7, guard: 0.9, deck: 0.9, retain: 1.0, parapet: 0.8, garden: 0.5 };
export const RIM = 0.12;      // rim of a fountain above its water
export function level(f) { return f.kind === 'tiered' ? 0.44 * f.r / 5.8 + (f.basin || 0) : f.basin ?? { ring: 0.36, channel: 0.28, arches: 0.3, pool: 0.12, jet: 0.1 }[f.kind]; }
export function colliders(town) {
    const spots = new Map(), all = [];
    const spot = (x, z) => { const k = Math.floor(x / SPOT) * 4096 + Math.floor(z / SPOT); let c = spots.get(k); if (!c) spots.set(k, c = { items: [], kinds: [], prisms: [] }); return c; };
    const box = (kind, x, y0, y1, z, hx, hz, ry = 0) => { if (y1 - y0 < 0.05) return; const c = spot(x, z); c.items.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); c.kinds.push(kind); };
    const wall = (kind, a, b, y0, y1, t) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l > 0.05) box(kind, (a[0] + b[0]) / 2, y0, y1, (a[1] + b[1]) / 2, l / 2, t, Math.atan2(-dz, dx)); };
    // Shared cross sections. Overlap the ends to close the outside of bends.
    if (highway) for (const [a,b] of intervals(highway)) if (guarded(highway,a.s)) {
        for (const q of [-1,1]) {
            const A = a.at(q*(a.h-.10)), B = b.at(q*(b.h-.10));
            const dx = B[0]-A[0], dz = B[2]-A[2];
            box('guard', (A[0]+B[0])/2, Math.min(A[1],B[1])-.65, Math.max(A[1],B[1])+1.32,
                (A[2]+B[2])/2, Math.hypot(dx,dz)/2+.09, .56, Math.atan2(-dz,dx));
        }
    }
    for (const h of town.houses) { const c = spot(h.cx, h.cz); c.prisms.push([h.turn > 0 ? [h.q[1], h.q[0], h.q[3], h.q[2]].flat() : h.q.flat(), h.foot - 0.6, h.top + 0.32]); }
    // T-059: beyond z = -670 nobody draws the guard walls of the coast road. None may stand across the cape road, in whose middle it begins; where
    // the desert is, with rails of its own that one can see, none at all.
    const north = streets.findIndex(s => s.n === 'coastN'), capeAt = (x, z) => { const t = Math.max(0, (704 + x) * -0.4472 + (1504 + z) * -0.8944); return Math.hypot(704 + x + 0.4472 * t, 1504 + z + 0.8944 * t); };
    const unseen = w => { if (w.st !== north) return false; const x = (w.ax + w.bx) / 2, z = (w.az + w.bz) / 2; return DESERT ? z < DESERT.z : Math.min(capeAt(x, z), capeAt(w.ax, w.az), capeAt(w.bx, w.bz)) < 11; };
    for (const w of town.walls) {
        if (unseen(w)) continue;
        let t = DEEP[w.kind]; const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, o = net.owner(mx + w.nx * (t + 0.4), mz + w.nz * (t + 0.4)); if (o && o.id !== w.st) t = THICK[w.kind];
        const y = (w.ya + w.yb) / 2, long = Math.hypot(w.bx - w.ax, w.bz - w.az), slope = Math.abs(w.yb - w.ya); void long;
        wall(w.kind, [w.ax + w.nx * t / 2, w.az + w.nz * t / 2], [w.bx + w.nx * t / 2, w.bz + w.nz * t / 2], Math.min(w.foot, y - 0.8 - slope / 2), y + w.high, t / 2);
    }
    // Risers of the terraces: a little lower than the tread above, so nobody is lifted by them.
    for (const b of TILES) eachGround(b, town, () => {}, (a, e, a0, a1, b0, b1) => { const y0 = Math.min(a0, b0), y1 = Math.min(a1, b1) - 0.06; if (y1 - y0 < 0.5) return; const dx = e[0] - a[0], dz = e[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.25) return; const nx = -dz / l * 0.3, nz = dx / l * 0.3; wall('riser', [a[0] - nx, a[1] - nz], [e[0] - nx, e[1] - nz], y0 - 0.5, y1, 0.3); });
    for (const [x, y, z, ry, len, deep, kind] of town.spans) if (kind < 2) box('span', x, y, y + (kind ? 1.0 : 3.6), z, len / 2 + 0.3, deep / 2, ry);
    // furniture
    const P = town.props, small = (id, hx, hz, h, turn = false) => { for (const [x, y, z, ry] of P[id]) box(id, x, y - 0.2, y + h, z, hx, hz, turn ? ry : 0); };
    small('cafe', 0.42, 0.42, 0.76); small('bench', 1.05, 0.3, 0.5, true); small('post', 0.13, 0.13, 3.3); small('pot', 0.2, 0.2, 0.42); small('bollard', 0.18, 0.18, 1.3); small('barrel', 0.32, 0.32, 0.9); small('crate', 0.6, 0.24, 0.75, true); small('scooter', 0.2, 0.8, 0.9, true); small('parasol', 0.06, 0.06, 2.2);
    for (const [x, y, z, ry] of P.car) box('car', x, y - 0.1, y + 1.15, z, 0.93, 2.22, ry);
    for (const [k, x, y, z, s] of town.trees) if (k !== 4 && k !== 5) box('tree', x, y - 0.3, y + 3 * s, z, 0.18, 0.18);
    for (const f of town.features) {
        if (f.kind === 'jet') continue;
        const c = Math.cos(f.ry), s = Math.sin(f.ry), V = (u, v) => [f.x + u * c + v * s, f.z - u * s + v * c], y1 = f.y + level(f) + RIM;
        if (f.r) { for (let k = 0; k < 12; k++) { const p = i => V((f.r + 0.2) * Math.cos(i / 12 * TAU), (f.r + 0.2) * Math.sin(i / 12 * TAU)); wall('rim', p(k), p(k + 1), f.y - 0.3, y1, 0.22); } if (f.kind === 'tiered') box('bowls', f.x, f.y, f.y + 4.6 * f.r / 5.8, f.z, 0.9 * f.r / 5.8, 0.9 * f.r / 5.8, 0.4); }
        else for (const q of [-1, 1]) { wall('rim', V(-f.hx - 0.4, q * (f.hz + 0.2)), V(f.hx + 0.4, q * (f.hz + 0.2)), f.y - 0.3, y1, 0.2); wall('rim', V(q * (f.hx + 0.2), -f.hz), V(q * (f.hx + 0.2), f.hz), f.y - 0.3, y1, 0.2); }
    }
    const marks = []; buildLandmarks(new Mesh(20000), false, marks); for (const [x, y0, y1, z, hx, hz, ry] of marks) box('landmark', x, y0, y1, z, hx, hz, ry);
    for (const [x, z, ry, k] of town.boats) box('boat', x, -0.6, [0.55, 0.9, 1.05, 0.75][k], z, HULLS[k][1] * 0.45, HULLS[k][0] * 0.45, ry);
    for (const [x, z, r, h] of STACKS) { box('rock', x, -12, h * 0.8, z, r * 0.72, r * 0.72, 0.3); }
    { const { x, z, ry, span, h } = ARCH, c = Math.cos(ry), s = Math.sin(ry); for (const q of [-1, 1]) box('rock', x + q * c * span * 0.55, -12, h * 0.6, z - q * s * span * 0.55, 3.6, 4.4, ry); }
    for (const c of spots.values()) {
        const a = c.items; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        const reach = (x, z, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
        for (let i = 0; i < a.length; i += 7) reach(a[i], a[i + 2], Math.hypot(a[i + 3], a[i + 5])); for (const [q] of c.prisms) for (let i = 0; i < 8; i += 2) reach(q[i], q[i + 1], 0);
        all.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, items: Float32Array.from(a), kinds: c.kinds, prisms: c.prisms });
    }
    return { spots: all, shields: shields(town, marks) };
}
// Upright prisms that stop the camera, 17 numbers each: x, z, radius, y0, y1, four planes (normal x, normal z, offset).
function shields(town, marks) {
    const out = [], add = (q, y0, y1) => { let s = 0, x = 0, z = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; s += a[0] * b[1] - b[0] * a[1]; x += a[0] / 4; z += a[1] / 4; } const R = s > 0 ? q : [...q].reverse(), planes = []; for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; planes.push(nx, nz, nx * a[0] + nz * a[1]); } out.push(x, z, Math.max(...q.map(p => Math.hypot(p[0] - x, p[1] - z))), y0, y1, ...planes); };
    for (const h of town.houses) add(h.q, h.foot, h.top + 1.4);
    for (const [x, y0, y1, z, hx, hz, ry] of marks) { const c = Math.cos(ry), s = Math.sin(ry); add([[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]), y0, y1); }
    for (const [x, y, z, ry, len, deep, kind] of town.spans) if (!kind) { const c = Math.cos(ry), s = Math.sin(ry), hx = len / 2, hz = deep / 2; add([[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]), y - 0.5, y + 4); }
    return Float32Array.from(out);
}
void ground;
