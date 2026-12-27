// T-032 L3b-2: what stops people, cars and the camera in the old town, from the same plan as the picture.
// Boxes [x, y, z, half x, half y, half z, turn] grouped into spots of about 45 m, each one static body; index.js
// keeps the bodies near the player in the world. All houses have them, the far ones of phase 2 too. y is absolute.
import { ground, TOWN } from './land.js';
import { ARCADE, centre, sideOf } from './plan.js';
import { RIM, postsOf } from './squares.js';
import { foot, top } from './houses.js';
import { SET_KINDS, SET_SOLID } from '../shops.js';

const TAU = Math.PI * 2, T = 0.5;     // half the thickness of a wall
export const CELL = 45;
export function colliders(city) {
    const cells = new Map(), all = [];
    const box = (kind, x, y0, y1, z, hx, hz, ry = 0) => {
        const k = Math.floor(x / CELL) * 1000 + Math.floor(z / CELL); let c = cells.get(k);
        if (!c) cells.set(k, c = { items: [], kinds: [] });
        c.items.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); c.kinds.push(kind);
    };
    // A wall whose outer face is the line a -> b of an outline (clockwise from above), t to each side of its middle.
    const wall = (kind, a, b, y0, y1, t, back = 0) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l > 0.03) box(kind, (a[0] + b[0]) / 2 - dz / l * back, y0, y1, (a[1] + b[1]) / 2 + dx / l * back, l / 2, t, Math.atan2(-dz, dx)); };
    // ---- houses: their outer walls, neighbours in one line joined.
    const key = p => `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`, edges = new Map(), list = [];
    for (const h of city.houses) for (let i = 0; i < h.P.length; i++) {
        let a = h.P[i], b = h.P[(i + 1) % h.P.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.05 || !(h.F.includes(i) || h.open)) continue;
        const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        if (h.kind === 'arcade') {
            const d = ARCADE.deep;
            if (i === h.front) {        // the shop wall behind the covered walk; the pillars in front
                a = [a[0] - u[1] * d, a[1] + u[0] * d]; b = [b[0] - u[1] * d, b[1] + u[0] * d];
                const n = Math.max(1, Math.round(l / 3.2)); for (let k = 0; k <= n; k++) { const s = Math.min(l - 0.02, Math.max(0.02, k * l / n)); box('pillar', h.P[i][0] + u[0] * s - u[1] * 0.36, h.low, foot(h) + h.gh, h.P[i][1] + u[1] * s + u[0] * 0.36, 0.36, 0.36, Math.atan2(-u[1], u[0])); }
            } else if (sideOf(h.P[i][2]) !== 'street' || TOWN && h.P[i][2] === 'party') { const f = h.P[h.front]; if (Math.hypot(a[0] - f[0], a[1] - f[1]) < 0.1 || i === (h.front + 1) % h.P.length) a = [a[0] + u[0] * d, a[1] + u[1] * d]; else b = [b[0] - u[0] * d, b[1] - u[1] * d]; }
        }
        const e = { a, b, u, y0: h.low, y1: top(h), next: null, used: false }; list.push(e); edges.set(key(a), e);
    }
    for (const e of list) { const n = edges.get(key(e.b)); if (n && n !== e && e.u[0] * n.u[0] + e.u[1] * n.u[1] > 0.99995) { e.next = n; n.prev = e; } }
    for (const e of list) { if (e.prev && !e.prev.used && e.prev !== e) continue; let q = e, b = e.b, y0 = e.y0, y1 = e.y1; if (e.used) continue; e.used = true; while (q.next && !q.next.used && Math.hypot(q.next.b[0] - e.a[0], q.next.b[1] - e.a[1]) < 40) { q = q.next; q.used = true; b = q.b; y0 = Math.min(y0, q.y0); y1 = Math.max(y1, q.y1); } wall('house', e.a, b, y0 - 0.6, y1, T, T); }
    for (const e of list) if (!e.used) { e.used = true; wall('house', e.a, e.b, e.y0 - 0.6, e.y1, T, T); }
    // ---- the buildings of the squares
    for (const o of city.special) {
        const c = Math.cos(o.ry), s = Math.sin(o.ry), P = (u, v) => [o.x + u * c + v * s, o.z - u * s + v * c], put = (kind, u, v, hx, hz, h, y = -1) => { const p = P(u, v); box(kind, p[0], o.y + y, o.y + h, p[1], hx, hz, o.ry); };
        if (o.boxes) { for (const [u, v, hx, hz, y0, y1, ry = 0] of o.boxes) { const p = P(u, v); box(o.kind, p[0], o.y + y0, o.y + y1, p[1], hx, hz, o.ry + ry); } }
        else if (o.kind === 'gate') { for (const [u, w] of [[-4.4, 0.8], [4.4, 0.8], [-12.55, 1.05], [12.55, 1.05]]) put('gate', u, 0, w, 4.2, 14); put('gate', -6.25, 0, 1.05, 4.2, 14); put('gate', 6.25, 0, 1.05, 4.2, 14); }
        else if (o.kind === 'hall') { for (const u of [-21, -14, -7, 0, 7, 14, 21]) for (const v of [-11.5, 11.5]) put('hall', u, v, 0.36, 0.36, 6.4); }
        else if (o.kind === 'church') { put('church', 0, 0, 16.6, 7.4, 20); put('church', 0, 0, 16.6, 8.1, 11); put('church', -18.6, 0, 3, 3.6, 10); put('church', 0, -7.8, 3.6, 0.9, 15); }
        else if (o.kind === 'column') put('column', 0, 0, 2.7, 2.7, 4); else if (o.kind === 'bandstand') { for (let k = 0; k < 4; k++) box('bandstand', o.x, o.y - 1, o.y + 0.9, o.z, 5.1, 2.1, k * Math.PI / 4); }
        else if (o.kind === 'dome') { for (let k = 0; k < 6; k++) box('dome', o.x, o.y - 2, o.y + 17, o.z, 21, 6.5, k * Math.PI / 6); for (let k = 0; k < 36; k++) { const p = i => [o.x + 28.6 * Math.cos(i / 36 * TAU), o.z + 28.6 * Math.sin(i / 36 * TAU)]; wall('dome', p(k), p(k + 1), o.y - 2, o.y + 2.2, 0.5, 0.5); } }
        else if (o.kind === 'kiosk') { box('kiosk', o.x, o.y - 1, o.y + 3, o.z, 1.75, 1.75, o.ry); box('kiosk', o.x, o.y - 1, o.y + 3, o.z, 1.75, 1.75, o.ry + Math.PI / 4); }
        else put(o.kind, 0, 0, o.kind === 'theatre' ? 5 : o.kind === 'clock' ? 4.4 : o.kind === 'glasshouse' ? 8.2 : o.hx, o.kind === 'theatre' ? 3.7 : o.kind === 'clock' ? 4.4 : o.kind === 'glasshouse' ? 4.6 : o.hz, o.kind === 'clock' ? 36 : o.kind === 'glasshouse' ? 5.6 : 6);
    }
    // ---- fountains: rim and bowls
    for (const f of city.water) { const n = f.r > 7 ? 22 : 14, h = Math.max(RIM[f.kind], 0.72); for (let k = 0; k < n; k++) { const p = i => [f.x + (f.r + 0.55) * Math.cos(i / n * TAU), f.z + (f.r + 0.55) * Math.sin(i / n * TAU)]; wall('rim', p(k), p(k + 1), f.y - 0.6, f.y + h, 0.28, 0.28); } if (f.kind === 'tiered') box('bowls', f.x, f.y, f.y + 4.6 * f.r / 5.8, f.z, 0.9 * f.r / 5.8, 0.9 * f.r / 5.8, 0.4); }
    // ---- furniture: what a person walks into; the sets of T-036 bring their own boxes.
    const P = city.props, small = (id, hx, hz, h, turn = false) => { for (const [x, z, ry, , y] of P[id]) box(id, x, y - 0.5, y + h, z, hx, hz, turn ? ry : 0); };
    small('tree', 0.22, 0.22, 3.4); small('blossom', 0.2, 0.2, 2.4); small('lamp', 0.16, 0.16, 4.4); small('bench', 0.95, 0.3, 0.55, true); small('planter', 0.57, 0.57, 0.7, true);
    small('pot', 0.3, 0.3, 0.8); small('bollard', 0.14, 0.14, TOWN ? 4.6 : 0.95); small('car', 0.88, 2.2, 1.3, true); small('stall', 1.42, 0.97, 1.25, true);
    for (const k of SET_KINDS) for (const [x, z, ry, , y] of P[k]) { const c = Math.cos(ry), s = Math.sin(ry); for (const [u, v, hu, hv, h] of SET_SOLID[k]) box(k, x + u * c + v * s, y - 0.5, y + h, z - u * s + v * c, hu, hv, ry); }
    for (const [x, z] of postsOf(city)) { const y = ground(x, z); box('post', x, y - 0.5, y + 3, z, 0.08, 0.08); }
    for (const c of cells.values()) {
        const a = c.items; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < a.length; i += 7) { const r = Math.hypot(a[i + 3], a[i + 5]); x0 = Math.min(x0, a[i] - r); x1 = Math.max(x1, a[i] + r); z0 = Math.min(z0, a[i + 2] - r); z1 = Math.max(z1, a[i + 2] + r); }
        all.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, items: a, kinds: c.kinds });
    }
    return all;
}
// Upright prisms for the camera: planes [normal x, normal z, offset], heights.
export function prisms(city) {
    const of = (P, y0, y1) => { const planes = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; planes.push(nx, nz, nx * a[0] + nz * a[1]); } const [x, z] = centre(P); return { x, z, r: Math.max(...P.map(p => Math.hypot(p[0] - x, p[1] - z))), y0, y1, planes: Float64Array.from(planes) }; };
    const out = city.houses.map(h => {
        if (h.kind !== 'arcade') return of(h.P, h.low - 1, top(h) + h.rise * 0.6);
        const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * ARCADE.deep, (b[0] - a[0]) / l * ARCADE.deep];
        return of(h.P.map((p, i) => i === h.front || i === (h.front + 1) % h.P.length ? [p[0] + n[0], p[1] + n[1]] : p), h.low - 1, top(h) + h.rise * 0.6);
    });
    for (const o of city.special) { const s = o.prism || { church: [16.8, 7.6, 18], clock: [4.4, 4.4, 40], dome: [18, 18, 34], theatre: [5, 3.7, 6], glasshouse: [8.2, 4.6, 5.6], kiosk: [1.7, 1.7, 3] }[o.kind]; if (!s) continue; const c = Math.cos(o.ry), q = Math.sin(o.ry); out.push(of([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [o.x + u * s[0] * c + v * s[1] * q, o.z - u * s[0] * q + v * s[1] * c]), o.y - 1, o.y + s[2])); }
    return out;
}
