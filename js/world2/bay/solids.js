// T-035-1: what stops people, cars and the camera in the bay city, from the same plan as the picture.
// Boxes [x, y, z, half x, half y, half z, turn] grouped into spots of about 45 m, each one static body;
// index.js keeps the bodies near the player in the world. y is absolute.
import { WALK, CANAL, ENDS, BRIDGES, ARCHES, STAIR, stairs, LAKE, RING, ringAt, ramps, lakeEdge, at, inland, deckY, archY, KERB, CASCADE, SOUTH } from './land.js';
import { RIM } from './ground.js';
import { SET_KINDS, SET_SOLID } from '../shops.js';

const TAU = Math.PI * 2;
export function colliders(city) {
    const cells = new Map(), all = [];
    const box = (kind, x, y0, y1, z, hx, hz, ry = 0) => {
        const k = Math.floor(x / 45) * 1000 + Math.floor(z / 45); let c = cells.get(k);
        if (!c) cells.set(k, c = { items: [], kinds: [] });
        c.items.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); c.kinds.push(kind);
    };
    const wall = (kind, a, b, y0, y1, t) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l > 0.05) box(kind, (a[0] + b[0]) / 2, y0, y1, (a[1] + b[1]) / 2, l / 2, t, Math.atan2(-dz, dx)); };
    // Buildings: podium, then a box inside the shaft. A body stands 0.32 m into a box, so the roof is that much higher.
    for (const b of [...city.buildings, ...city.low]) {
        box('podium', b.x, WALK - 2, WALK + 0.32 + (b.podiumH || b.h * (b.kind === 'opera' ? 0.6 : 1)), b.z, b.hx, b.hz, b.ry);
        if (b.podiumH) box('tower', b.x, WALK + b.podiumH, WALK + b.h, b.z, b.w * 0.42, b.q * 0.42, b.ry);
    }
    // Quay walls: the upper one keeps a swimmer or walker below from being lifted through it, the lower one from the walk.
    for (const q of [1, -1]) for (let s = ENDS[0]; s < ENDS[1] - 0.1; s += 6.5) {
        const e = Math.min(ENDS[1], s + 6.5), mid = (s + e) / 2;
        wall('quay', at(s, q * (CANAL.wall + 0.5)), at(e, q * (CANAL.wall + 0.5)), -4, WALK - 0.14, 0.5);
        const gap = q > 0 && Math.abs(mid - CASCADE.s) < CASCADE.half;
        wall('lower', at(s, q * (gap ? 22 : 21.6)), at(e, q * (gap ? 22 : 21.6)), -4, gap ? 1.6 : CANAL.low - 0.08, gap ? 2 : 1.6);
    }
    void STAIR; void stairs; void inland;
    // Parapets of the bridges, footbridges, ring walk and ramps.
    for (const b of BRIDGES) for (const q of [1, -1]) for (let d = -24; d < 24; d += 6) wall('parapet', at(b.s + q * (b.half + 0.66), d), at(b.s + q * (b.half + 0.66), d + 6), deckY(d + 3) - 0.6, deckY(d + 3) + KERB + 1.05, 0.1);
    for (const b of ARCHES) for (const q of [1, -1]) for (let d = -30; d < 30; d += 5) wall('parapet', at(b.s + q * (b.half + 0.1), d), at(b.s + q * (b.half + 0.1), d + 5), archY(d + 2.5) - 0.55, archY(d + 2.5) + 1.05, 0.1);
    const m = 88; for (const q of [1, -1]) for (let k = 0; k < m; k++) { const a = ringAt(-k / m * TAU, q * (RING.half + 0.12)), b = ringAt(-(k + 1) / m * TAU, q * (RING.half + 0.12)), c = ringAt(-(k + 0.5) / m * TAU, q * RING.half); if (q < 0 || !ramps.some(r => Math.hypot(c[0] - r.x, c[1] - r.z) < r.half + 1.2)) wall('parapet', a, b, RING.y - 0.5, RING.y + 1.05, 0.08); }
    for (const r of ramps) for (const q of [1, -1]) { const N = 5; for (let i = 0; i < N; i++) { const p = u => [r.x + r.n[0] * u + r.n[1] * q * (r.half + 0.1), r.z + r.n[1] * u - r.n[0] * q * (r.half + 0.1)], y = r.y0 + (r.y1 - r.y0) * (i + 0.5) / N; wall('parapet', p(r.long * i / N), p(r.long * (i + 1) / N), y - 0.9, y + 1.0, 0.08); } }
    // Rim of the lake, open where the ramps come down: a little higher than its stone, or a fast car slides over it.
    for (let k = 0; k < 240; k++) { const a = lakeEdge(k / 240 * TAU, 0.5), b = lakeEdge((k + 1) / 240 * TAU, 0.5), ramp = ramps.some(r => [a, b].some(c => { const dx = c[0] - r.x, dz = c[1] - r.z, u = dx * r.n[0] + dz * r.n[1]; return u > 0 && Math.abs(dx * r.n[1] - dz * r.n[0]) < r.half + 0.3; })); wall('rim', a, b, LAKE.bed - 0.3, ramp ? WALK - 0.1 : WALK + 0.8, 0.36); }
    // Rims and middles of the fountains.
    for (const f of city.water) {
        if (f.kind === 'parts') continue;
        const c = Math.cos(f.ry), s = Math.sin(f.ry), P = (u, v) => [f.x + u * c + v * s, f.z - u * s + v * c], h = Math.max(RIM[f.kind], 0.72);
        if (f.r) { const n = f.r > 5.5 ? 18 : 12; for (let k = 0; k < n; k++) { const p = i => P((f.r + 0.27) * Math.cos(i / n * TAU), (f.r + 0.27) * Math.sin(i / n * TAU)); wall('rim', p(k), p(k + 1), WALK - 0.2, WALK + h, 0.28); } if (f.kind === 'tiered') box('bowls', f.x, WALK, WALK + 4.6 * f.r / 5.8, f.z, 0.9 * f.r / 5.8, 0.9 * f.r / 5.8, 0.4); }
        else if (f.kind !== 'pool') { const e = 0.3; for (const q of [-1, 1]) { wall('rim', P(-f.hx - 2 * e, q * (f.hz + e)), P(f.hx + 2 * e, q * (f.hz + e)), WALK - 0.2, WALK + h, e); wall('rim', P(q * (f.hx + e), -f.hz), P(q * (f.hx + e), f.hz), WALK - 0.2, WALK + h, e); } if (f.kind === 'steps') { const p = P(0, -f.hz + 2.9); box('steps', p[0], WALK - 0.2, WALK + 2.4, p[1], f.hx, 2.9, f.ry); } }
    }
    // Furniture that stops a person: masts, trunks, tables, planters, parked cars.
    const T = city.props, small = (list, hx, hz, h, kind, turn = false) => { for (const [x, z, ry, , y] of list) box(kind, x, WALK + (y || 0) - 0.2, WALK + (y || 0) + h, z, hx, hz, turn ? ry : 0); };
    small(T.palm, 0.26, 0.26, 6, 'palm'); small(T.tree, 0.2, 0.2, 3.6, 'tree'); small(T.lamp, 0.16, 0.16, 7.5, 'lamp'); small(T.post, 0.13, 0.13, 3, 'post'); small(T.signal, 0.18, 0.18, 5.4, 'signal');
    small(T.cafe, 0.42, 0.42, 0.76, 'cafe'); small(T.bench, 1.05, 0.3, 0.5, 'bench', true); small(T.planter, 0.55, 0.55, 0.62, 'planter'); small(T.bollard, 0.16, 0.16, 0.44, 'bollard');
    for (const [x, z, ry, k] of T.set) for (const [u, v, hu, hv, h] of SET_SOLID[SET_KINDS[k]]) box('set', x + u * Math.cos(ry) + v * Math.sin(ry), WALK - 0.2, WALK + h, z - u * Math.sin(ry) + v * Math.cos(ry), hu, hv, ry);
    for (const [x, z, ry] of T.car) box('car', x, WALK - 0.14, WALK + 1.15, z, 0.93, 2.22, ry);
    void SOUTH;
    for (const c of cells.values()) {
        const a = c.items; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < a.length; i += 7) { const r = Math.hypot(a[i + 3], a[i + 5]); x0 = Math.min(x0, a[i] - r); x1 = Math.max(x1, a[i] + r); z0 = Math.min(z0, a[i + 2] - r); z1 = Math.max(z1, a[i + 2] + r); }
        all.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, items: a, kinds: c.kinds });
    }
    return all;
}
// Upright prisms for the camera: planes [normal x, normal z, offset], heights.
export function prisms(city) {
    const of = (P, y0, y1) => { const planes = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; planes.push(nx, nz, nx * a[0] + nz * a[1]); } const x = P.reduce((v, p) => v + p[0], 0) / P.length, z = P.reduce((v, p) => v + p[1], 0) / P.length; return { x, z, r: Math.max(...P.map(p => Math.hypot(p[0] - x, p[1] - z))), y0, y1, planes: Float64Array.from(planes) }; };
    return [...city.buildings, ...city.low].flatMap(b => { const c = Math.cos(b.ry), s = Math.sin(b.ry), R = (u, v) => [[u, v], [u, -v], [-u, -v], [-u, v]].map(([p, q]) => [b.x + p * c + q * s, b.z - p * s + q * c]); return b.podiumH ? [of(b.podium, WALK - 1, WALK + b.podiumH + 1.6), of(R(b.w * 0.46, b.q * 0.46), WALK, WALK + b.h)] : [of(b.podium, WALK - 1, WALK + b.h)]; });
}
