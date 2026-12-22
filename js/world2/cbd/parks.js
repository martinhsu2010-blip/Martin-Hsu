// T-032 L3a-3: the parks of downtown as data. Each one is composed: a fence or hedge with four gates, a
// path that winds in from every gate to a round place with its centrepiece, a loop path, and four different
// corners between the paths (planting, playground, court, second pond ...). Pure and deterministic.
// Results go to the cell: paths = flat surfaces above the lawn [polygon, material, height above the
// pavement], extras = structures (pieces.js), fixed = [kind, x, z, ry, size] of the shared furniture.
import { FENCE } from './solids.js';

const TAU = Math.PI * 2;
// centre, enclosure, corners (clockwise from the south-east). No two parks near each other share a centre.
const PARKS = {
    '3,5': { name: 'Meridian Gardens', centre: 'lake', fence: 'iron', corners: ['carousel', 'bandstand', 'play', 'fountain'] },
    '6,3': { name: 'Fountain Park', centre: 'fountain', fence: 'iron', corners: ['roses', 'court', 'grove', 'tables'] },
    '8,3': { name: 'Founders Park', centre: 'statue', fence: 'hedge', corners: ['play', 'grove', 'pergola', 'roses'] },
    '4,1': { name: 'Bandstand Park', centre: 'bandstand', fence: 'hedge', corners: ['court', 'grove', 'tables', 'play'] },
    '1,4': { name: 'Willow Park', centre: 'lake', fence: 'wall', corners: ['pergola', 'grove', 'tables', 'grove'] },
    '4,8': { name: 'Temple Park', centre: 'temple', fence: 'hedge', corners: ['court', 'play', 'grove', 'roses'] },
    '7,8': { name: 'Harbour Green', centre: 'fountain', fence: 'wall', corners: ['grove', 'play', 'tables', 'pergola'] }
};

const turned = p => { let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[1] * b[0] - a[0] * b[1]; }); return s < 0 ? p.slice().reverse() : p; };
// Quads along a polyline of the given half width.
export function ribbon(pts, half, closed = false) {
    const n = pts.length, side = pts.map((p, i) => { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * half, (b[0] - a[0]) / l * half]; });
    const out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, p = pts[i], q = pts[j], s = side[i], t = side[j]; out.push(turned([[p[0] + s[0], p[1] + s[1]], [q[0] + t[0], q[1] + t[1]], [q[0] - t[0], q[1] - t[1]], [p[0] - s[0], p[1] - s[1]]])); }
    return out;
}
export const round = (x, z, r, n = 16, rz = r) => Array.from({ length: n }, (_, k) => [x + r * Math.sin(k / n * TAU), z + rz * Math.cos(k / n * TAU)]);
export const boxed = (x, z, hx, hz) => [[x - hx, z + hz], [x + hx, z + hz], [x + hx, z - hz], [x - hx, z - hz]];

export function park(c, rnd) {
    const spec = PARKS[c.i + ',' + c.j], [x0, x1, z0, z1] = c.slab, cx = c.cx, cz = c.cz, lake = spec.centre === 'lake', R0 = lake ? 17 : 11, E = Math.PI / 2;
    const flat = (polys, m, y = 0.03) => { for (const p of polys) c.paths.push([p, m, y]); }, add = (kind, x, z, o = {}) => c.extras.push({ kind, x, z, ...o }), put = (kind, x, z, ry = 0, size = 1) => c.fixed.push([kind, x, z, ry, size]);
    const polar = (r, a) => [cx + r * Math.sin(a), cz + r * Math.cos(a)];

    // ---- paths. An arm turns by up to 0.75 rad between the gate and the round place.
    const reach = [z1 - cz, x1 - cx, cz - z0, cx - x0].map(d => d - 3.1), edge = Math.min(...reach), spin = (c.i + c.j) % 2 ? 1 : -1, bend = (r, k) => k * E + spin * 0.75 * Math.pow(Math.max(0, (edge - r) / (edge - R0)), 1.4);
    const lines = [];
    for (let k = 0; k < 4; k++) { const pts = [polar(reach[k] + 0.8, k * E)]; for (let q = 0; q <= 9; q++) { const r = edge - 1 + (R0 - 0.4 - edge + 1) * q / 9; pts.push(polar(r, bend(r, k))); } lines.push([pts, 1.7]); flat(ribbon(pts, 1.7), 'path'); }
    const rx = (Math.min(reach[1], reach[3])) - 7, rz = (Math.min(reach[0], reach[2])) - 7, loop = Array.from({ length: 40 }, (_, k) => { const a = k / 40 * TAU, s = Math.sin(a), q = Math.cos(a), f = Math.pow(Math.pow(Math.abs(s), 3) + Math.pow(Math.abs(q), 3), -1 / 3); return [cx + rx * s * f, cz + rz * q * f]; });
    flat(ribbon(loop, 1.1, true), 'path', 0.024); lines.push([loop.concat([loop[0]]), 1.1]);
    const free = (x, z, m) => lines.every(([p, half]) => { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < half + m) return false; } return true; });

    // ---- the round place and its centrepiece.
    if (lake) {
        flat(ribbon(round(cx, cz, R0 + 0.9, 28), 1.6, true), 'path', 0.036);
        const shore = round(cx, cz, R0 - 2.4, 24).map(([x, z], k) => { const f = 1 + 0.07 * Math.sin(k * 1.31) + 0.05 * Math.cos(k * 0.79 + 1); return [cx + (x - cx) * f * 0.9, cz + (z - cz) * f * 0.9]; });
        flat([shore], 'water', 0.05);
        add('shore', cx, cz, { pts: shore });
        add('bridge', cx, cz, { ry: E, half: R0 - 0.6, top: 1 }); c.rise = [cx, cz, 1.6, R0 - 0.6, 1.03];
        for (let k = 0; k < 5; k++) { const a = 0.5 + k * 1.21; add('reeds', cx + 9 * Math.sin(a) * (Math.abs(Math.cos(a)) < 0.3 ? 0.8 : 1), cz + 10.5 * Math.cos(a)); }
        add('boat', cx + 5, cz + 6.5, { ry: 0.7 });
    } else {
        flat([round(cx, cz, R0, 20)], 'plaza', 0.036);
        for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const a = (k + 0.5) * E + spin * 0.75 + s * 0.25, [x, z] = polar(R0 + 0.75, a); add('fence', x, z, { style: 'hedge', hx: 1.9, h: 0.7, ry: a }); }
        add(spec.centre, cx, cz, { big: true });
    }
    const ring = lake ? R0 + 3.1 : R0 - 1.2;
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const a = (k + 0.5) * E + spin * 0.75 + s * 0.3, [x, z] = polar(ring, a); put('bench', x, z, lake ? a : a + Math.PI); }
    for (let k = 0; k < 4; k++) {
        const a = (k + 0.5) * E + spin * 0.75, [lx, lz] = polar(ring + 0.4, a);
        put('lamp', lx, lz, a + Math.PI);
        const [bx, bz] = polar(R0 + (lake ? 6.4 : 3.6), a); if (free(bx, bz, 1.6)) add('bed', bx, bz, { r: 1.8 });
        for (const s of [-0.22, 0.22]) { const [px, pz] = polar(R0 + (lake ? 5.8 : 3.1), a + s); if (free(px, pz, 1)) add('bed', px, pz, { r: 1, roses: true }); }
    }
    // Lamps beside the arms and the loop, benches facing the loop.
    for (const [pts] of lines.slice(0, 4)) for (const q of [2, 6]) { const [x, z] = pts[q], [u, v] = pts[q + 1], l = Math.hypot(u - x, v - z), nx = -(v - z) / l, nz = (u - x) / l; if (free(x + nx * 2.3, z + nz * 2.3, 0.4)) put('lamp', x + nx * 2.3, z + nz * 2.3, Math.atan2(-nx, -nz)); }
    for (let k = 2; k < 40; k += 5) { const [x, z] = loop[k], a = Math.atan2(cx - x, cz - z), px = x + Math.sin(a) * 1.75, pz = z + Math.cos(a) * 1.75; if (free(px, pz, 0.3)) put(k % 2 ? 'lamp' : 'bench', px, pz, a + Math.PI); }

    // ---- the four corners between the arms.
    const used = [[cx, cz, R0 + 4]];
    spec.corners.forEach((what, k) => {
        const r = lake ? 34 : 30, a = (k + 0.5) * E + (bend(r, 0)), [x, z] = polar(r, a);
        used.push([x, z, what === 'grove' ? 0 : what === 'court' ? 12 : 9]);
        CORNER[what]({ x, z, a, add, flat, put, rnd, free });
    });
    c.park = { ...spec, walks: lines.map(([p]) => p), round: R0 };
    // ---- enclosure: two runs a side with a gate between pillars, on a line 3 m inside the kerb.
    const X0 = x0 + 3.1, X1 = x1 - 3.1, Z0 = z0 + 3.1, Z1 = z1 - 3.1, g = 2.6, f = FENCE[spec.fence];
    for (const [z, s] of [[Z0, 0], [Z1, 1]]) for (const [a, b] of [[X0, cx - g], [cx + g, X1]]) add('fence', (a + b) / 2, z, { style: spec.fence, hx: (b - a) / 2, h: f.h });
    for (const x of [X0, X1]) for (const [a, b] of [[Z0, cz - g], [cz + g, Z1]]) add('fence', x, (a + b) / 2, { style: spec.fence, hx: (b - a) / 2, h: f.h, ry: E });
    for (const [x, z, ry] of [[cx, Z0, Math.PI], [cx, Z1, 0], [X0, cz, -E], [X1, cz, E]]) add('gate', x, z, { ry, half: g, h: 2.3, arch: c.i === 3 && c.j === 5 });
    // ---- trees: loose groups on the lawns, the middle of each lawn stays open.
    let n = c.i === 3 && c.j === 5 ? 44 : 38;
    for (let k = 0; k < 420 && n > 0; k++) {
        const x = X0 + 2.5 + rnd() * (X1 - X0 - 5), z = Z0 + 2.5 + rnd() * (Z1 - Z0 - 5), group = Math.sin(x * 0.17 + c.id) + Math.sin(z * 0.19 - c.id);
        if (group < 0.1 || c.extras.some(e => e.kind === 'bed' && Math.hypot(e.x - x, e.z - z) < e.r + 0.6) || used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + 1.6) || !free(x, z, 1.2)) continue;
        put('tree', x, z, 0, 5); n--;
    }
    for (const [x, z] of [[X0 + 5, Z0 + 5], [X1 - 5, Z0 + 5], [X0 + 5, Z1 - 5], [X1 - 5, Z1 - 5]]) add('bed', x, z, { r: 1.9 });
}
// One corner each, about 9 m in radius round (x, z); a = direction away from the centre of the park.
const CORNER = {
    grove: ({ x, z, put, add, rnd }) => { for (let k = 0; k < 6; k++) { const a = k * 1.05 + rnd() * 0.4, r = 4.5 + rnd() * 3.5; put('tree', x + r * Math.sin(a), z + r * Math.cos(a), 0, 5); } put('bench', x, z, 0); add('bed', x + 2.4, z + 0.4, { r: 1 }); },
    roses: ({ x, z, add, flat, put }) => { flat([round(x, z, 7.6, 18)], 'path'); add('urn', x, z, {}); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.26; add('bed', x + 4.9 * Math.sin(a), z + 4.9 * Math.cos(a), { r: 1.6, roses: true }); } for (const s of [-1, 1]) put('bench', x + s * 2.1, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); },
    tables: ({ x, z, add, flat }) => { flat([round(x, z, 7, 16)], 'setts'); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.6; add('table', x + 3.7 * Math.sin(a), z + 3.7 * Math.cos(a), { ry: a }); } add('kiosk', x, z, { ry: 0.6 }); },
    pergola: ({ x, z, a, add, flat, put }) => { const s = Math.sin(a), c = Math.cos(a); flat([boxed(0, 0, 2, 7).map(([u, v]) => [x + u * c + v * s, z - u * s + v * c])].map(turned), 'setts'); add('pergola', x, z, { ry: a, half: 6.5 }); for (const q of [-3.5, 3.5]) put('bench', x + 1.1 * c + q * s, z - 1.1 * s + q * c, a - Math.PI / 2); for (const q of [-4.5, 0, 4.5]) add('bed', x - 3.4 * c + q * s, z + 3.4 * s + q * c, { r: 1.3, roses: true }); },
    play: ({ x, z, add, flat, put }) => { flat([round(x, z, 8.6, 18)], 'rubber'); flat([round(x - 4, z + 3.6, 2.6, 12)], 'sand', 0.045); add('sandpit', x - 4, z + 3.6, { r: 2.6 }); add('swing', x + 3.6, z + 3.6, { ry: 0.5 }); add('slide', x - 1, z - 3.6, { ry: 1.2 }); add('climb', x + 4.2, z - 3, {}); put('bench', x - 6.6, z - 3.4, Math.PI / 2 + 0.5); },
    court: ({ x, z, add, flat }) => { flat([boxed(x, z, 7.5, 10)], 'court3'); const w = 0.05; for (const s of [-1, 1]) { flat([boxed(x + s * 7, z, w, 9.5), boxed(x, z + s * 9.5, 7, w), boxed(x + s * 2.4, z + 6.6, w, 2.9), boxed(x + s * 2.4, z - 6.6, w, 2.9), boxed(x, z + s * 3.7, 2.4, w)], 'line', 0.045); add('hoop', x, z + s * 9.9, { ry: s > 0 ? Math.PI : 0 }); } flat([boxed(x, z, 7, w)], 'line', 0.045); },
    carousel: ({ x, z, add, flat }) => { flat([round(x, z, 8, 18)], 'setts'); add('carousel', x, z, {}); add('kiosk', x + 6.4, z + 3.5, { ry: -2 }); },
    bandstand: ({ x, z, add, flat, put }) => { flat([round(x, z, 8.4, 18)], 'setts'); add('bandstand', x, z, {}); for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; put('bench', x + 7.2 * Math.sin(a), z + 7.2 * Math.cos(a), a + Math.PI); } },
    fountain: ({ x, z, add, flat, put }) => { flat([round(x, z, 8.6, 18)], 'plaza'); add('fountain', x, z, {}); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.78; add('bed', x + 9.6 * Math.sin(a), z + 9.6 * Math.cos(a), { r: 1.3 }); put('bench', x + 7.7 * Math.sin(a + 0.5), z + 7.7 * Math.cos(a + 0.5), a + 0.5 + Math.PI); } }
};
