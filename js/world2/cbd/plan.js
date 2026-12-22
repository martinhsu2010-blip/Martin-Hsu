// T-032 L3a-1: the downtown (CBD) demo block of World 2 as data. Pure and deterministic: no THREE,
// no DOM, no random source (Node tests, the minimap and tools/world_preview import it).
// World metres, +z south, +x east. Block x -120..0, z -40..80 between the centre lines of two
// avenues and two cross streets, with a mid-block lane at z 20 (tools/world_preview/world.js).

export const CBD = {
    hub: [-60, 20], load: 900, unload: 1100,     // streaming radii (m); fog hides the skyline beyond
    near: 90, hysteresis: 10,                    // full kit geometry within this distance of the camera
    reach: 90, maxBodies: 60, sliceMs: 4,        // colliders and build slices as in towns
    road: 0.04, walk: 0.16,                      // paved levels above the terrain
    bay: 3.6, shop: 4.5, floor: 3.3,             // kit module (assets/kit): bay width, storey heights
    cell: 3, storey: 3.9                         // curtain-wall panel
};

// Texture layers (paint.js) used by the wall colours below.
export const LAYER = { BRICK: 0, ASHLAR: 1, STUCCO: 2, GRANITE: 3, WIN: 4, CURTAIN: 7, SHOP: 8, ASPHALT: 9, PAVING: 10, GRAVEL: 11, LOUVRE: 12, LEAF: 13, SIGNS: 14, WALL: 255 };

// ---- streets: [id, ax, az, bx, bz, half carriageway]
export const STREETS = [
    { id: 'avenue-w', a: [-120, -66], b: [-120, 106], half: 10 },
    { id: 'avenue-e', a: [0, -66], b: [0, 106], half: 10 },
    { id: 'cross-n', a: [-146, -40], b: [26, -40], half: 7 },
    { id: 'cross-s', a: [-146, 80], b: [26, 80], half: 7 },
    { id: 'lane', a: [-110, 20], b: [-10, 20], half: 4 }
];
// Raised, kerbed slabs [x0, x1, z0, z1, corner radius]: the two halves of the block, then the far pavements.
export const SLABS = [
    [-110, -10, -33, 16, 3], [-110, -10, 24, 73, 3],
    [-134, -130, -33, 73, 1.5], [10, 14, -33, 73, 1.5],
    [-110, -10, -51, -47, 1.5], [-110, -10, 87, 91, 1.5],
    [-134, -130, -66, -47, 1.5], [10, 14, -66, -47, 1.5], [-134, -130, 87, 106, 1.5], [10, 14, 87, 106, 1.5]
];
export const PLAZA = [-61, -40, 26, 69];

const rect = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const chamfer = (x0, x1, z0, z1, c) => [[x0 + c, z1], [x1 - c, z1], [x1, z1 - c], [x1, z0 + c], [x1 - c, z0], [x0 + c, z0], [x0, z0 + c], [x0, z1 - c]];

// Sides: 0 south (+z), 1 east (+x), 2 north (-z), 3 west (-x). front = the side with the entrance.
// wall = [layer, colour]; bay = kit window style 0-5; shop = kit shopfront 0-3; family = facade colour family.
const B = [
    { id: 'meridian', type: 'landmark', use: 'office', r: [-106, -80, -29, -3], floors: 9, front: 2, bay: 1, shop: 2, wall: [1, 0xd9d0bf], trim: 0xf3ead8, awn: 0x1f4d46, family: 'limestone', sign: 0, corner: 6 },
    { id: 'vice-tower', type: 'glass', use: 'office', r: [-78, -52, -29, -3], front: 2, shop: 3, wall: [3, 0x5b636b], trim: 0xb9c2c9, glass: 0xa9c0d0, coat: 0.5, awn: 0x27303a, family: 'blue-glass', sign: 1, helipad: true,
        tiers: [[0, 12.3, 0, 0], [12.3, 105.9, 2.5, 3], [105.9, 148.8, 5.5, 2]] },
    { id: 'brick-office', type: 'office', use: 'office', r: [-50, -36, -29, -3], floors: 12, front: 2, bay: 0, shop: 0, wall: [0, 0x96695a], trim: 0xe2cfae, awn: 0x7a3a34, family: 'red-brick', sign: 2 },
    { id: 'hotel-coral', type: 'hotel', use: 'hotel', r: [-34, -14, -29, -3], floors: 16, front: 2, bay: 4, shop: 1, wall: [2, 0xd9b3a2], trim: 0xfaf1e4, awn: 0x9c4a3c, family: 'coral-stucco', sign: 3, blade: true },
    { id: 'lane-deli', type: 'mixed', use: 'mixed', r: [-106, -86, -1, 14], floors: 3, front: 0, bay: 2, shop: 1, wall: [0, 0xb39a78], trim: 0xe9dcc2, awn: 0x2c6e49, family: 'ochre-brick', sign: 4 },
    { id: 'lane-mint', type: 'mixed', use: 'mixed', r: [-84, -65.4, -1, 14], floors: 5, front: 0, bay: 5, shop: 3, wall: [2, 0xacc4ba], trim: 0xf6f3ea, awn: 0xc28f4c, family: 'mint-stucco', sign: 5 },
    { id: 'lane-books', type: 'mixed', use: 'mixed', r: [-63, -44, -1, 14], floors: 4, front: 0, bay: 3, shop: 0, wall: [0, 0x8f7a63], trim: 0xd8c9ae, awn: 0x20344f, family: 'umber-brick', sign: 6 },
    { id: 'loft', type: 'office', use: 'office', r: [-42, -14, -1, 14], floors: 7, front: 0, bay: 1, shop: 2, wall: [0, 0x65625f], trim: 0x9aa09f, awn: 0xb98a2e, family: 'charcoal-brick', sign: 7 },
    { id: 'terrace-w', type: 'apartment', use: 'apartment', r: [-106, -84, 26, 41], floors: 6, front: 2, bay: 0, shop: 0, wall: [1, 0xc9c6be], trim: 0xf2efe6, awn: 0x8c2f39, family: 'grey-stone', sign: 14 },
    { id: 'terrace-e', type: 'mixed', use: 'mixed', r: [-82, -63.4, 26, 41], floors: 4, front: 2, bay: 5, shop: 1, wall: [2, 0xdcc798], trim: 0xfbf3df, awn: 0x31597a, family: 'yellow-stucco', sign: 11 },
    { id: 'corner-cafe', type: 'mixed', use: 'mixed', r: [-38, -14, 26, 41], floors: 5, front: 2, bay: 4, shop: 3, wall: [0, 0xa87f69], trim: 0xf0e2c8, awn: 0x1f4d46, family: 'terracotta', sign: 10 },
    { id: 'bay-residences', type: 'glass', use: 'apartment', r: [-106, -82, 43, 69], front: 0, shop: 1, wall: [1, 0xd9d4c8], trim: 0xf4f2ec, glass: 0xb0cbc4, coat: 0.38, awn: 0x4a4f55, family: 'green-glass', sign: 8, slabs: true,
        tiers: [[0, 12.3, 0, 0], [12.3, 90.3, 1.5, 0], [90.3, 113.7, 4.5, 0]] },
    { id: 'park-apartments', type: 'apartment', use: 'apartment', r: [-80, -64, 43, 69], floors: 14, front: 0, bay: 2, shop: 2, wall: [0, 0xcfc4ae], trim: 0xf5eddc, awn: 0x7a3a34, family: 'cream-brick', sign: 12 },
    { id: 'bronze-exchange', type: 'glass', use: 'office', r: [-38, -14, 43, 69], front: 0, shop: 2, wall: [3, 0x4a3f38], trim: 0x8a6a48, glass: 0xcdb193, coat: 0.5, awn: 0x3a2c22, family: 'bronze-glass', sign: 9, fins: true,
        tiers: [[0, 8.4, 0, 0], [8.4, 82.5, 1.5, 0]] }
];

// Wall runs of a tier polygon: a -> b is left to right seen from outside.
export function runs(poly) {
    return poly.map((a, i) => {
        const b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        return { a, b, len, u, n: [-u[1], u[0]], ry: Math.atan2(-u[1], u[0]) };
    });
}
const inset = ([x0, x1, z0, z1], d) => [x0 + d, x1 - d, z0 + d, z1 - d];

function building(d, index) {
    const [x0, x1, z0, z1] = d.r, b = { ...d, index, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
    if (d.type === 'glass') b.tiers = d.tiers.map(([y0, y1, off, cut]) => { const r = inset(d.r, off); return { y0, y1, rect: r, poly: cut ? chamfer(...r, cut) : rect(...r) }; });
    else {
        const c = d.corner, poly = c ? [[x0, z1], [x1, z1], [x1, z0], [x0 + c, z0], [x0, z0 + c]] : rect(...d.r);
        b.tiers = [{ y0: 0, y1: CBD.shop + d.floors * CBD.floor, rect: d.r, poly }];
    }
    b.h = b.tiers.at(-1).y1;
    return b;
}
// Height up to which a wall run is hidden by neighbours less than 5 m away over most of its length.
function hidden(b, run, all) {
    const tops = [];
    for (let k = 0; k < 10; k++) {
        const t = (k + 0.5) / 10 * run.len;
        let top = 0;
        for (let s = 1; s <= 5; s++) {
            const x = run.a[0] + run.u[0] * t + run.n[0] * s, z = run.a[1] + run.u[1] * t + run.n[1] * s;
            for (const o of all) if (o !== b && x > o.r[0] && x < o.r[1] && z > o.r[2] && z < o.r[3]) top = Math.max(top, o.tiers[0].y1);
        }
        tops.push(top);
    }
    return tops.sort((p, q) => p - q)[4];
}

export function planBlock() {
    const buildings = B.map(building);
    for (const b of buildings) for (const t of b.tiers) {
        t.runs = runs(t.poly);
        t.runs.forEach((r, k) => {
            r.side = Math.abs(r.n[0]) > 0.99 ? (r.n[0] > 0 ? 1 : 3) : Math.abs(r.n[1]) > 0.99 ? (r.n[1] > 0 ? 0 : 2) : -1;
            r.hidden = hidden(b, r, buildings);
            // Window cell numbering: the same integers in both levels of detail (lit windows match).
            r.cell = (b.index * 37 + k * 11) % 251;
            const m = b.type === 'glass' && t !== b.tiers[0] ? CBD.cell : CBD.bay;
            r.bays = m === CBD.cell ? Math.max(1, Math.round(r.len / m)) : Math.floor((r.len - 0.35) / m);
            r.pier = m === CBD.cell ? 0 : (r.len - r.bays * m) / 2;
        });
    }
    // ---- street furniture. ry turns local +z towards the carriageway.
    const props = [], free = [];
    const S = Math.PI, E = Math.PI / 2;
    // Doors keep 3 m of pavement clear of posts and trees.
    const entrances = buildings.map(b => {
        const r = b.tiers[0].runs.find(q => b.corner ? q.side === -1 : q.side === b.front), mid = Math.floor(r.bays / 2), t = r.pier + (mid + 0.5) * CBD.bay;
        return { building: b.index, x: r.a[0] + r.u[0] * t, z: r.a[1] + r.u[1] * t, n: r.n, u: r.u, ry: r.ry, bay: mid, wide: b.type === 'glass' };
    });
    const put = (kind, x, z, ry, margin = 2.4) => {
        if (margin && entrances.some(e => { const dx = x - e.x, dz = z - e.z, n = dx * e.n[0] + dz * e.n[1]; return n > -1 && n < 5 && Math.abs(dx * e.u[0] + dz * e.u[1]) < margin; })) { free.push([kind, x, z]); return; }
        props.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ry });
    };
    // Along a kerb: lamps every 22 m, two trees between them, a bench and a bin on every other gap.
    function kerb(x0, z0, ux, uz, len, ry, trees = true) {
        const n = Math.round(len / 22), step = len / n, ix = -Math.sin(ry), iz = -Math.cos(ry);
        for (let k = 0; k <= n; k++) {
            const at = t => [x0 + ux * t, z0 + uz * t];
            put('lamp', ...at(k * step), ry, 1.5);
            if (k === n || !trees) continue;
            put('tree', ...at((k + 1 / 3) * step), ry); put('tree', ...at((k + 2 / 3) * step), ry);
            const [bx, bz] = at((k + 0.5) * step);
            if (k % 2 === 0) { put('bench', bx + ix * 0.1, bz + iz * 0.1, ry + S); const [cx, cz] = at((k + 0.5) * step + 1.9); put('bin', cx, cz, ry); }
        }
    }
    kerb(-104, -32.1, 1, 0, 88, S); kerb(-104, 72.1, 1, 0, 88, 0);
    kerb(-109.1, -28, 0, 1, 39, -E); kerb(-109.1, 29, 0, 1, 39, -E);
    kerb(-10.9, -28, 0, 1, 39, E); kerb(-10.9, 29, 0, 1, 39, E);
    kerb(-104, -47.9, 1, 0, 88, 0, false); kerb(-104, 87.9, 1, 0, 88, S, false);
    kerb(-130.9, -28, 0, 1, 96, E, false); kerb(10.9, -28, 0, 1, 96, -E, false);
    // Lane: bollards on both kerbs; block corners: bollards round the crossings.
    for (let x = -104; x <= -16; x += 4) for (const z of [15.5, 24.5]) put('bollard', x, z, 0, 1.4);
    for (const [x, z] of [[-108, -31], [-12, -31], [-108, 71], [-12, 71]]) for (const [a, c] of [[0, 1.6], [1.6, 0]])
        put('bollard', x + Math.sign(x + 60) * (a - 0.4), z + Math.sign(z - 20) * (c - 0.4), 0, 0);
    // Plaza: trees in planters, benches facing the middle, lamps.
    const planters = [];
    const [px0, px1, pz0, pz1] = PLAZA, pcx = (px0 + px1) / 2;
    for (const z of [34, 45, 56]) for (const x of [px0 + 4.5, px1 - 4.5]) { planters.push([x, z, 1.5, 1.5]); props.push({ kind: 'tree', x, z, ry: 0, y: 0.55 }); put('bench', x + (x < pcx ? 2.4 : -2.4), z, x < pcx ? E : -E, 0); }
    planters.push([pcx, 45, 2.2, 5]);
    for (const z of [39.5, 50.5, 62]) for (const x of [px0 + 4.5, px1 - 4.5]) put('lamp', x, z, x < pcx ? E : -E, 0);
    for (const x of [px0 + 6.6, px1 - 6.6]) put('bin', x, 62, 0, 0);
    return { buildings, entrances, props, planters, streets: STREETS, slabs: SLABS, plaza: PLAZA, spawn: [-56, -48.4], facing: 0, dropped: free.length };
}

// Paved level above the terrain at (x, z), or null off the pavement: kerbed slabs, then carriageways.
export function floorAt(x, z) {
    if (x < -146 || x > 26 || z < -66 || z > 106) return null;
    for (let i = 0; i < SLABS.length; i++) {
        const s = SLABS[i];
        if (x < s[0] || x > s[1] || z < s[2] || z > s[3]) continue;
        const r = s[4], dx = Math.max(s[0] + r - x, x - s[1] + r, 0), dz = Math.max(s[2] + r - z, z - s[3] + r, 0);
        return dx * dx + dz * dz <= r * r ? CBD.walk : CBD.road;   // asphalt outside the rounded corner
    }
    for (let i = 0; i < STREETS.length; i++) {
        const s = STREETS[i], h = s.half;
        if (s.a[1] === s.b[1] ? x >= s.a[0] && x <= s.b[0] && Math.abs(z - s.a[1]) <= h : z >= s.a[1] && z <= s.b[1] && Math.abs(x - s.a[0]) <= h) return CBD.road;
    }
    return null;
}

// Static colliders: one compound per building (tiers, entrance steps), then street furniture in
// groups of neighbours. Box = [x, y, z, half x, half y, half z, ry], y above the terrain.
export function colliders(plan) {
    const out = [];
    for (const b of plan.buildings) {
        const boxes = [];
        b.tiers.forEach((t, i) => {
            const [x0, x1, z0, z1] = t.rect, y0 = i ? t.y0 : -1, cy = (y0 + t.y1) / 2, hy = (t.y1 - y0) / 2, c = b.corner;
            if (!c) return boxes.push([(x0 + x1) / 2, cy, (z0 + z1) / 2, (x1 - x0) / 2, hy, (z1 - z0) / 2, 0]);
            // Chamfered corner (north-west): two boxes and one turned by 45 degrees behind the cut.
            const g = c / Math.SQRT2;
            boxes.push([(x0 + c + x1) / 2, cy, (z0 + z1) / 2, (x1 - x0 - c) / 2, hy, (z1 - z0) / 2, 0], [(x0 + x1) / 2, cy, (z0 + c + z1) / 2, (x1 - x0) / 2, hy, (z1 - z0 - c) / 2, 0],
                [x0 + c / 2 + g / 2 * Math.SQRT1_2, cy, z0 + c / 2 + g / 2 * Math.SQRT1_2, g, hy, g / 2, Math.PI / 4]);
        });
        const e = plan.entrances[b.index], w = e.wide ? 3 : 1.3;
        boxes.push([e.x + e.n[0] * 0.45, 0.3, e.z + e.n[1] * 0.45, w, 0.3, 0.45, e.ry]);
        out.push({ kind: 'building', index: b.index, x: b.x, z: b.z, boxes });
    }
    const cells = new Map();
    const add = (x, z, box) => { const k = Math.floor((x + 150) / 40) * 100 + Math.floor((z + 70) / 40); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(box); };
    const size = { lamp: [0.13, 3.4], tree: [0.2, 1.8], bollard: [0.12, 0.5], bin: [0.3, 0.55] };
    for (const p of plan.props) {
        if (p.kind === 'bench') { add(p.x, p.z, [p.x, 0.45, p.z, 0.95, 0.45, 0.3, p.ry]); continue; }
        if (p.y) continue;                                  // trees in planters
        const [r, h] = size[p.kind];
        add(p.x, p.z, [p.x, h, p.z, r, h, r, 0]);
    }
    for (const [x, z, hx, hz] of plan.planters) add(x, z, [x, 0.35, z, hx, 0.35, hz, 0]);
    for (const [, boxes] of [...cells].sort((a, b) => a[0] - b[0])) {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const b of boxes) { x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[0]); z0 = Math.min(z0, b[2]); z1 = Math.max(z1, b[2]); }
        out.push({ kind: 'furniture', index: -1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, boxes });
    }
    for (const o of out) o.r = Math.max(...o.boxes.map(b => Math.hypot(b[0] - o.x, b[2] - o.z) + Math.hypot(b[3], b[5])));
    return out;
}

// The baked-minimap layer (js/world2/index.js townPixels), only with ?cbd=1.
export function mapLayer(plan) {
    const [x0, x1, z0, z1] = plan.plaza;
    return { spawn: plan.spawn, bulbR: 0, green: [(x0 + x1) / 2, (z0 + z1) / 2, 0, z1 - z0, x1 - x0],
        streets: plan.streets.map(s => [...s.a, ...s.b, s.half, 0, 0]), buildings: plan.buildings.map(b => [b.x, b.z, 0, b.w, b.d]) };
}
