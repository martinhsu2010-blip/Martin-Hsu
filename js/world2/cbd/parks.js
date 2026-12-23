// T-032 L3a-4: the parks of downtown as data. They have no wall, fence or gate: lawn and paths begin at the
// pavement. Each one is composed: four stone walks from the pavement to a round place with its
// centrepiece, a gravel loop, flower borders and shrubs in layers, and four different gardens between the
// walks. Pure and deterministic. Results go to the cell: paths = flat surfaces above the lawn [polygon,
// material, height above the pavement], extras = structures (pieces.js), fixed = [kind, x, z, ry, size] of
// the shared furniture; size = the variant (trees: 1 round, 2 columnar, 3 blossom, 4 willow; 2 = the
// lantern and the seat of the parks).
const TAU = Math.PI * 2, E = Math.PI / 2;
// Heights of the layers: stone edge, gravel, walks, places, patterns, overlays.
const EDGE = 0.014, GRAVEL = 0.022, WALK = 0.03, PLACE = 0.038, PATTERN = 0.046, TOP = 0.054;
// centre; from: walks from the middles of the sides (0) or from the corners (0.5); spin: how far they turn
// on the way in; loop: outline of the loop (2 ellipse, 3 and more: towards a rectangle); corners: the gardens,
// clockwise from the south-east; trees: the species of the four lawns. No two parks near each other share a centre.
const PARKS = {
    '3,5': { name: 'Meridian Gardens', centre: 'lake', from: 0, spin: 0.75, loop: 3, corners: ['carousel', 'canal', 'play', 'roses'], trees: [1, 3, 2, 1] },
    '6,3': { name: 'Fountain Park', centre: 'fountain', from: 0, spin: 0, loop: 4, corners: ['roses', 'court', 'parterre', 'tables'], trees: [1, 1, 3, 1] },
    '8,3': { name: 'Founders Park', centre: 'statue', from: 0.5, spin: 0, loop: 2.2, corners: ['play', 'parterre', 'pergola', 'sculpture'], trees: [1, 3, 1, 2] },
    '4,1': { name: 'Bandstand Park', centre: 'bandstand', from: 0, spin: -0.75, loop: 3, corners: ['court', 'grove', 'tables', 'play'], trees: [2, 3, 1, 1] },
    '1,4': { name: 'Willow Park', centre: 'lake', from: 0, spin: -0.6, loop: 2.6, corners: ['pergola', 'grove', 'sculpture', 'tables'], trees: [1, 3, 1, 2] },
    '4,8': { name: 'Temple Park', centre: 'temple', from: 0.5, spin: 0.5, loop: 2.4, corners: ['court', 'play', 'parterre', 'grove'], trees: [2, 1, 1, 3] },
    '7,8': { name: 'Harbour Green', centre: 'sphere', from: 0, spin: 0, loop: 3, corners: ['canal', 'play', 'tables', 'pergola'], trees: [3, 1, 2, 1] }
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
// Every second stone of a ring, and a star of kites: the paving patterns of the round places.
const checks = (x, z, r, half, n) => ribbon(round(x, z, r, n), half, true).filter((_, k) => k % 2);
const star = (x, z, r0, r1, n, w) => Array.from({ length: n }, (_, k) => { const a = k * TAU / n, p = (r, t) => [x + r * Math.sin(t), z + r * Math.cos(t)]; return turned([p(r0, a), p((r0 + r1) / 2, a - w), p(r1, a), p((r0 + r1) / 2, a + w)]); });

export function park(c, rnd) {
    const spec = PARKS[c.i + ',' + c.j], [x0, x1, z0, z1] = c.slab, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lake = spec.centre === 'lake', R0 = lake ? 17 : 11, { spin } = spec;
    const flat = (polys, m, y) => { for (const p of polys) c.paths.push([p, m, y]); }, add = (kind, x, z, o = {}) => c.extras.push({ kind, x, z, ...o }), put = (kind, x, z, ry = 0, size = 1) => c.fixed.push([kind, x, z, ry, size]);
    const polar = (r, a) => [cx + r * Math.sin(a), cz + r * Math.cos(a)];
    // A paved disc with its stone edge.
    const disc = (x, z, r, m, n = 18, y = WALK) => { flat([round(x, z, r + 0.28, n)], 'edge', EDGE); flat([round(x, z, r, n)], m, y); };

    // ---- walks: from the pavement (2.4 m wide) to the round place, slabs between stone edges, a dark band every 4 m.
    const hx = (x1 - x0) / 2 - 2.4, hz = (z1 - z0) / 2 - 2.4, reach = a => { const s = Math.abs(Math.sin(a)), q = Math.abs(Math.cos(a)); return s > 0.2 && q > 0.2 ? Math.min((hx + hz - 3.4) / (s + q), hx / s, hz / q) : Math.min(hx / Math.max(s, 1e-6), hz / Math.max(q, 1e-6)); };
    const angle = k => (k + spec.from) * E, bend = (r, from) => spin * Math.pow(Math.max(0, (from - r) / (from - R0)), 1.4), lines = [];
    for (let k = 0; k < 4; k++) {
        const a = angle(k), from = reach(a) + 0.1, pts = Array.from({ length: 11 }, (_, q) => { const r = from + (R0 - 0.4 - from) * q / 10; return polar(r, a + bend(r, from)); });
        lines.push([pts, 1.7]); flat(ribbon(pts, 1.98), 'edge', EDGE); flat(ribbon(pts, 1.7), 'flag', WALK);
        // Where the walk leaves the pavement: a half round of setts between two urns.
        const [fx, fz] = polar(from - 2.2, a + bend(from - 2.2, from)), fan = spec.from ? 2.8 : 3.5; flat([round(fx, fz, fan + 0.28, 18)], 'edge', EDGE); flat([round(fx, fz, fan, 18)], 'setts', PLACE); flat(checks(fx, fz, fan - 0.55, 0.22, 24), 'slate', PATTERN);
        for (const s of [-1, 1]) add('urn', fx + s * Math.cos(a) * (fan - 0.1) - Math.sin(a) * 0.9, fz - s * Math.sin(a) * (fan - 0.1) - Math.cos(a) * 0.9);
        for (let q = 2; q < 10; q++) { const [x, z] = pts[q], [u, v] = pts[q + 1], l = Math.hypot(u - x, v - z), dx = (u - x) / l, dz = (v - z) / l; flat([turned([[1.7, 0.13], [-1.7, 0.13], [-1.7, -0.13], [1.7, -0.13]].map(([p, t]) => [x - dz * p + dx * t, z + dx * p + dz * t]))], 'slate', PLACE); }
    }
    const rx = hx - 7, rz = hz - 7, loop = Array.from({ length: 48 }, (_, k) => { const a = k / 48 * TAU, s = Math.sin(a), q = Math.cos(a), f = Math.pow(Math.pow(Math.abs(s), spec.loop) + Math.pow(Math.abs(q), spec.loop), -1 / spec.loop); return [cx + rx * s * f, cz + rz * q * f]; });
    flat(ribbon(loop, 1.38, true), 'edge', EDGE); flat(ribbon(loop, 1.1, true), 'fines', GRAVEL); lines.push([loop.concat([loop[0]]), 1.1]);
    const free = (x, z, m) => lines.every(([p, half]) => { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < half + m) return false; } return true; });

    // ---- the round place and its centrepiece. gap(k): the direction between two walks at the place.
    const gap = k => angle(k) + E / 2 + spin;
    if (lake) {
        flat(ribbon(round(cx, cz, R0 + 0.9, 36), 1.88, true), 'edge', EDGE); flat(ribbon(round(cx, cz, R0 + 0.9, 36), 1.6, true), 'flag', PLACE); flat(checks(cx, cz, R0 + 0.9, 0.3, 72), 'slate', PATTERN);
        const shore = round(cx, cz, R0 - 2.4, 28).map(([x, z], k) => { const f = 0.9 + 0.05 * Math.sin(k * 6 * TAU / 28 / 2) ** 2 + 0.04 * Math.cos(k * 3 * TAU / 28 + 1); return [cx + (x - cx) * f, cz + (z - cz) * f]; });
        flat([shore], 'water', PATTERN);
        add('shore', cx, cz, { pts: shore });
        add('bridge', cx, cz, { ry: E, half: R0 - 0.6, top: 1 }); c.rise = [cx, cz, 1.6, R0 - 0.6, 1.03];
        for (const s of [-1, 1]) { add('jet', cx + s * 6.6, cz, { h: 3.4 }); for (const a of [0.55, 1.15, 1.95, 2.55]) { const [x, z] = polar(11.2, s * a); add('reeds', x, z); } }
        for (const a of [0.5, 1.3, 2.3, 3.75, 5.1]) { put('tree', ...polar(R0 - 1.45, a), 0, 4); add('rocks', ...polar(R0 - 1.5, a + 0.22), { ry: a * 3 }); }
        add('boat', cx + 5, cz + 6.5, { ry: 0.7 });
    } else {
        flat([round(cx, cz, R0 + 0.28, 32)], 'edge', EDGE); flat([round(cx, cz, R0, 32)], 'plaza', PLACE);
        flat(checks(cx, cz, R0 - 0.7, 0.35, 48), 'slate', PATTERN); flat(ribbon(round(cx, cz, 7.7, 32), 0.12, true), 'slate', PATTERN); flat(star(cx, cz, 3, 7.4, 12, 0.13), 'slate', PATTERN);
        add(spec.centre, cx, cz, { big: true });
    }
    // Planting in layers round it: a low flower border, shrubs behind it, a cone at either end, blossom trees.
    const ring = lake ? R0 + 3.1 : R0 - 1.9, back = lake ? R0 + 4.6 : R0 + 1.3, open = 2.6 / back + 0.08;
    for (let k = 0; k < 4; k++) {
        const a = gap(k), half = E / 2 - open;
        add('arc', cx, cz, { r: back, from: a - half, to: a + half });
        for (const s of [-1, 1]) { const [x, z] = polar(back + 1.3, a + s * (half - 0.05)); if (free(x, z, 0.6)) add('topiary', x, z); const [tx, tz] = polar(back + 5, a + s * 0.3); if (free(tx, tz, 0.9)) put('tree', tx, tz, 0, 3); }
        for (let q = -3; q <= 3; q++) { const [x, z] = polar(back + 1.5 + 0.5 * (q & 1), a + q * half / 4.4); if (free(x, z, 0.8)) add('shrub', x, z, { r: 0.55 + 0.17 * (q + 9) % 3 * 0.12 + 0.1 * (q & 1) }); }
        for (const s of [-1, 1]) { const b = a + s * (lake ? 0.17 : 0.3), [x, z] = polar(ring, b); put('bench', x, z, lake ? b + Math.PI : b + Math.PI, 2); }
        put('lamp', ...polar(ring + (lake ? 0.1 : 0.2), a), a + Math.PI, 2);
    }
    // Along the walks: a lantern on alternate sides, flower borders on both; seats and lanterns on the loop.
    for (const [pts] of lines.slice(0, 4)) for (let q = 1; q < 9; q++) {
        const [x, z] = pts[q], [u, v] = pts[q + 1], l = Math.hypot(u - x, v - z), nx = -(v - z) / l, nz = (u - x) / l;
        if (q % 3 === 2) { const s = q % 2 ? 1 : -1; if (free(x + s * nx * 2.4, z + s * nz * 2.4, 0.4)) put('lamp', x + s * nx * 2.4, z + s * nz * 2.4, Math.atan2(-s * nx, -s * nz), 2); }
        else for (const s of [-1, 1]) { const px = (x + u) / 2 + s * nx * 2.7, pz = (z + v) / 2 + s * nz * 2.7; if (q > 1 && free(px, pz, 0.75) && Math.hypot(px - cx, pz - cz) > back + 2) add('border', px, pz, { hx: 1.35, hz: 0.45, ry: Math.atan2(-s * nx, -s * nz) }); }
        // An avenue on the straight walks.
        if (!spin && q > 1 && q < 8) for (const s of [-1, 1]) { const px = x + s * nx * 4.6, pz = z + s * nz * 4.6; if (free(px, pz, 1)) put('tree', px, pz, 0, 2); }
    }
    for (let k = 2; k < 48; k += 4) { const [x, z] = loop[k], a = Math.atan2(cx - x, cz - z), px = x + Math.sin(a) * 1.85, pz = z + Math.cos(a) * 1.85; if (free(px, pz, 0.35)) put(k % 8 === 2 ? 'lamp' : 'bench', px, pz, a + Math.PI, 2); }

    // ---- the four gardens between the walks.
    const used = [[cx, cz, back + 1]], r = lake ? 33.5 : 30;
    spec.corners.forEach((what, k) => { const a = angle(k) + E / 2 + bend(r, Math.max(hx, hz)), [x, z] = polar(r, a); used.push([x, z, what === 'grove' ? 0 : what === 'court' ? 12 : 9.4]); GARDEN[what]({ x, z, a, add, flat, put, disc, rnd }); });
    c.park = { ...spec, walks: lines.map(([p]) => p), round: R0 };

    // ---- the edge: low flower borders along the pavement with wide gaps; beds at the corners.
    const X0 = x0 + 2.4, X1 = x1 - 2.4, Z0 = z0 + 2.4, Z1 = z1 - 2.4;
    for (const t of [-0.66, -0.36, 0.36, 0.66]) { for (const s of [-1, 1]) { const u = cx + t * hx, v = cz + t * hz; if (free(u, cz + s * (hz - 0.9), 2.6)) add('border', u, cz + s * (hz - 0.9), { hx: 2.8, hz: 0.45, ry: s > 0 ? 0 : Math.PI }); if (free(cx + s * (hx - 0.9), v, 2.6)) add('border', cx + s * (hx - 0.9), v, { hx: 2.8, hz: 0.45, ry: s * E }); } }
    for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = cx + s * (hx - 6), z = cz + q * (hz - 6); if (!spec.from && free(x, z, 2.2)) { add('bed', x, z, { r: 2, tall: 1 + (s + 1) / 2 + (q > 0 ? 1 : 0) }); for (const [u, v] of [[2.9, -0.6], [-0.6, 2.9]]) if (free(x - s * u, z - q * v, 1)) add('shrub', x - s * u, z - q * v, { r: 0.8 }); } }
    // ---- trees: loose groups on the lawns, each lawn with its own species; the middle of a lawn stays open.
    let n = spec.name === 'Meridian Gardens' ? 40 : spin ? 36 : 30;
    for (let k = 0; k < 420 && n > 0; k++) {
        const x = X0 + 6 + rnd() * (X1 - X0 - 12), z = Z0 + 6 + rnd() * (Z1 - Z0 - 12), group = Math.sin(x * 0.17 + c.id) + Math.sin(z * 0.19 - c.id), lawn = Math.floor(((Math.atan2(x - cx, z - cz) - angle(0) - spin * 0.4) / E + 8) % 4);
        if (group < 0.1 || c.extras.some(e => (e.kind === 'bed' || e.kind === 'border') && Math.hypot(e.x - x, e.z - z) < (e.r || e.hx) + 0.6) || c.fixed.some(f => f[0] === 'tree' && Math.hypot(f[1] - x, f[2] - z) < 2.6) || used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + 1.6) || !free(x, z, 1.2)) continue;
        put('tree', x, z, 0, spec.trees[lawn]); n--;
    }
}
// The gardens, about 9 m in radius round (x, z); a = direction away from the centre of the park.
const GARDEN = {
    // Blossom trees in a ring round a seat.
    grove: ({ x, z, a, put, add, disc, flat }) => { disc(x, z, 3, 'setts', 14); flat(checks(x, z, 2.4, 0.25, 20), 'slate', PATTERN); for (let k = 0; k < 7; k++) { const t = a + k * TAU / 7, r = 5.4 + (k % 3) * 0.9; put('tree', x + r * Math.sin(t), z + r * Math.cos(t), 0, k % 3 === 2 ? 1 : 3); } for (const s of [-1, 1]) put('bench', x + s * 1.9 * Math.cos(a), z - s * 1.9 * Math.sin(a), a - s * E, 2); add('bed', x, z, { r: 0.95, roses: true }); for (const s of [-0.7, 0.7]) add('arc', x, z, { r: 4, from: a + s - 0.45, to: a + s + 0.45 }); },
    // Rose beds inside a curved pergola.
    roses: ({ x, z, a, add, disc, flat, put }) => { disc(x, z, 7.8, 'fines', 24, GRAVEL); disc(x, z, 2.6, 'setts', 16, PLACE); flat(checks(x, z, 7.3, 0.25, 36), 'slate', PLACE); add('urn', x, z); add('arbor', x, z, { r: 6.4, from: a - 1.05, to: a + 1.05 }); for (let k = 0; k < 5; k++) { const t = a + Math.PI - 1.7 + k * 0.85; add('bed', x + 4.9 * Math.sin(t), z + 4.9 * Math.cos(t), { r: 1.45, roses: true, tall: k % 2 ? 0 : 2 }); } for (const s of [-0.5, 0.5]) put('bench', x + 5.6 * Math.sin(a + s), z + 5.6 * Math.cos(a + s), a + s + Math.PI, 2); },
    // A kiosk among tables.
    tables: ({ x, z, add, disc, flat }) => { disc(x, z, 7, 'setts', 20); flat(checks(x, z, 6.4, 0.28, 32), 'slate', PATTERN); flat(ribbon(round(x, z, 2.7, 20), 0.12, true), 'slate', PATTERN); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + 0.6; add('table', x + 4.3 * Math.sin(a), z + 4.3 * Math.cos(a), { ry: a }); } add('kiosk', x, z, { ry: 0.6 }); for (const q of [0.3, 1.9, 3.4, 5]) add('arc', x, z, { r: 8.2, from: q, to: q + 0.75 }); },
    // A straight pergola over a paved walk between beds.
    pergola: ({ x, z, a, add, flat, put }) => { const s = Math.sin(a), c = Math.cos(a), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], slab = (hx, hz, m, y) => flat([turned(boxed(0, 0, hx, hz).map(p => at(...p)))], m, y); slab(2.5, 7.6, 'edge', EDGE); slab(2.2, 7.3, 'flag', WALK); for (let k = -3; k <= 3; k++) flat([turned(boxed(0, k * 2.1, 2.2, 0.13).map(p => at(...p)))], 'slate', PLACE); add('pergola', x, z, { ry: a, half: 6.5 }); for (const q of [-3.5, 3.5]) put('bench', ...at(1.05, q), a - E, 2); for (const q of [-4.6, -1.5, 1.6, 4.7]) for (const o of [-1, 1]) add('bed', ...at(o * 3.9, q), { r: 1.25, roses: o > 0, tall: q > 0 === o > 0 ? 2 : 0 }); },
    play: ({ x, z, a, add, disc, flat, put }) => { disc(x, z, 8.4, 'rubber', 24); flat([round(x - 4, z + 3.6, 2.6, 12)], 'sand', PATTERN); flat(checks(x, z, 7.9, 0.2, 40), 'line', PATTERN); add('sandpit', x - 4, z + 3.6, { r: 2.6 }); add('swing', x + 3.6, z + 3.6, { ry: 0.5 }); add('slide', x - 1, z - 3.6, { ry: 1.2 }); add('climb', x + 4.2, z - 3, {}); for (const s of [-0.35, 0.35]) put('bench', x + 7.3 * Math.sin(a + s), z + 7.3 * Math.cos(a + s), a + s + Math.PI, 2); add('arc', x, z, { r: 9.3, from: a - 1, to: a + 1 }); },
    court: ({ x, z, add, flat }) => { flat([boxed(x, z, 7.8, 10.3)], 'edge', EDGE); flat([boxed(x, z, 7.5, 10)], 'court3', WALK); const w = 0.05; for (const s of [-1, 1]) { flat([boxed(x + s * 7, z, w, 9.5), boxed(x, z + s * 9.5, 7, w), boxed(x + s * 2.4, z + 6.6, w, 2.9), boxed(x + s * 2.4, z - 6.6, w, 2.9), boxed(x, z + s * 3.7, 2.4, w)], 'line', PATTERN); add('hoop', x, z + s * 9.9, { ry: s > 0 ? Math.PI : 0 }); } flat([boxed(x, z, 7, w)], 'line', PATTERN); flat(ribbon(round(x, z, 1.8, 16), w, true), 'line', PATTERN); },
    carousel: ({ x, z, add, disc, flat }) => { disc(x, z, 8.2, 'setts', 24); flat(checks(x, z, 7.6, 0.28, 40), 'slate', PATTERN); flat(star(x, z, 4.6, 6.9, 16, 0.09), 'slate', PATTERN); add('carousel', x, z, {}); add('kiosk', x + 6.4, z + 3.5, { ry: -2 }); },
    // Still water in a stone rim between seats and cones.
    canal: ({ x, z, add, flat, put }) => { flat([boxed(x, z, 8.6, 4.9)], 'edge', EDGE); flat([boxed(x, z, 8.3, 4.6)], 'flag', WALK); for (const s of [-1, 1]) flat([boxed(x, z + s * 4, 7.7, 0.16), boxed(x + s * 7.7, z, 0.16, 4.16)], 'slate', PLACE); flat([boxed(x, z, 5.6, 1.5)], 'pool', PATTERN); add('basin', x, z, { hx: 5.6, hz: 1.5 }); for (const s of [-1, 1]) { for (const u of [-1, 1]) add('topiary', x + u * 7, z + s * 3.2); for (const u of [-2.6, 2.6]) put('bench', x + u, z + s * 3.3, s > 0 ? Math.PI : 0, 2); for (const u of [-5.2, 0, 5.2]) add('border', x + u, z + s * 5.6, { hx: 2.2, hz: 0.45, ry: s > 0 ? Math.PI : 0 }); } },
    // Four beds in low box frames round an urn.
    parterre: ({ x, z, add, disc, flat, put }) => { flat([boxed(x, z, 7.6, 7.6)], 'edge', EDGE); flat([boxed(x, z, 7.3, 7.3)], 'fines', GRAVEL); flat([round(x, z, 2, 16)], 'setts', PLACE); add('urn', x, z); for (const s of [-1, 1]) for (const q of [-1, 1]) add('parterre', x + s * 3.9, z + q * 3.9, { roses: s === q }); for (const s of [-1, 1]) put('bench', x + s * 6.7, z, -s * E, 2); },
    // A twisted column or a pair of rings on a stone plinth.
    sculpture: ({ x, z, a, add, disc, flat, put }) => { disc(x, z, 5.4, 'plaza', 20); flat(star(x, z, 1.7, 4.4, 8, 0.2), 'slate', PATTERN); flat(checks(x, z, 4.9, 0.22, 32), 'slate', PATTERN); add('sculpture', x, z, { form: Math.abs(Math.round(x)) % 2, ry: a }); for (let k = 0; k < 3; k++) add('arc', x, z, { r: 6.6, from: a + k * TAU / 3 - 0.7, to: a + k * TAU / 3 + 0.7 }); for (const s of [-0.5, 0.5]) put('bench', x + 4.4 * Math.sin(a + s), z + 4.4 * Math.cos(a + s), a + s + Math.PI, 2); }
};
