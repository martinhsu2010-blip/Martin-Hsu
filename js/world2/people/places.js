// T-041 stage 2: what the pedestrians know of a city. One small adapter each; everything else in this folder is the same for
// all cities. A new city adds a function here (or passes its own object to installPeople().add):
//
//   id, box [x0, z0, x1, z1]
//   floorAt(x, z, y?)  height of what one sees there, null where there is nothing; the highest floor counts, or the highest
//                      one below y + 0.6
//   walkAt(x, z, y?)   true on pavements, squares, promenades, lanes: where people may be
//   crossings          [{ a: [x, z], b: [x, z], half, go?(seconds) }]: kerb to kerb, half the width, whether the lamp is green
//   solids             [[x, y, z, half x, half y, half z, turn], ...] as flat arrays; prisms: [ring of x, z, y0, y1]
//   things             [x, z, radius, ...]: furniture without a collider
//   lamps              [x, y, z, ...]; seats [x, y of the seat, z, ry, ...]; cafes [x, z, ...]; beaches [x, z, r, ...]
//   pools              true: walkAt keeps clear of the water by itself
//   base               light of the signs and windows between the lamps at night
//   tables             [[[x, y of the seat, z, looking to], ... a chair each], ...]: tables of cafes
//   heart(x, z)        0..1, smooth: 1 in the middle of the city (as many people as the profile allows), 0 at its edge
//   dim                how much of them late at night stays away, 0..1; cast: weights of the people (cast.js)
//                      (a place may have busy(x, z, night), 0..1, in place of these two)
//   shore(x, z)        0..1, how much of a beach a place is; there most people rest, by day it is full, at night nearly empty
//   rests              [[[x, y, z, looking to, clip, number], ...], ...]: towels, loungers of a group; gone(number): no more there
//   like(x, z)         where one would rather walk, about -1..1; fit(clips, body): clips of its own (these four: ../coast/people.js)
//   lean               true: the city alone comes near the limit of draws, the people do with fewer meshes of their own
import { lampAt } from '../cbd/signals.js';
import { SET_KINDS } from '../shops.js';

const hyp = Math.hypot;
// Relative sampling weight and hard occupancy per 10 x 10 m street grid cell.
// A narrow deck has its own (much smaller) allowance, even beside a plaza.
export const ROUTES = {
    pavement: [1, 24], square: [1.25, 30], promenade: [1, 22], park: [0.55, 12],
    lane: [0.32, 8], service: [0, 0], boardwalk: [0.15, 3], bridge: [0.3, 5]
};
// Rows of the cities, brought to [x, y, z, ry].
const rows = (a, n, f) => { const out = []; if (a) for (let i = 0; i < a.length; i += n) out.push(...f(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4])); return out; };
const tablesOf = (a, n, f) => { const out = []; if (a) for (let i = 0; i < a.length; i += n) { const t = f(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4]); if (t) out.push(t); } return out; };
const lists = (P, keys, f) => keys.flatMap(k => (P[k] || []).flatMap(f));
// Full within r0 of a middle, empty from r1 on, soft between: [x, z, r0, r1, how full (1)], ...
const ss = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const hearts = list => (x, z) => { let q = 0; for (const [a, b, r0, r1, most = 1] of list) q = Math.max(q, most * ss((r1 - hyp(x - a, z - b)) / (r1 - r0))); return q; };
// Chairs of a table that stands at (x, z), turned by ry: two at its ends (../shops.js) or four round it (bay/, resort/).
const ends = (x, y, z, ry, r) => [1, -1].map(s => [x + Math.cos(ry) * s * r, y, z - Math.sin(ry) * s * r, Math.atan2(-s * Math.cos(ry), s * Math.sin(ry))]);
const round = (x, y, z, ry, r, n, from) => Array.from({ length: n }, (_, k) => { const a = ry + from + k / n * Math.PI * 2; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r, a + Math.PI]; });
// The hedges river/banks.js draws along the walks on both banks have no collider: the same rows, as furniture.
async function hedges() {
    const { frame, RIVER2S: R } = await import('../river/plan.js'), out = [];
    for (const [side, a, b] of [['S', R.west + 2, R.east - 12], ['N', R.west + 2, -364]]) for (let x = a; x < b; x += 14) { const f = frame(side, x + 6), u = f.x - f.nx * 13.1, v = f.z - f.nz * 13.1; for (let q = -5; q <= 5; q++) out.push(u - f.nz * q, v + f.nx * q, 0.75); }
    return out;
}
const CHAIRS = { bistro: 0.62, bistroPlain: 0.62, square: 0.68, squarePlain: 0.68 };
const lifted = (items, base) => { const a = Float32Array.from(items); for (let i = 1; i < a.length; i += 7) a[i] += base; return a; };
const boxes = (spots, base = 0) => ({ solids: spots.map(s => base ? lifted(s.items, base) : s.items), prisms: spots.flatMap(s => (s.prisms || []).map(([q, y0, y1]) => [q.length && q[0].length ? q.flat() : q, y0 + base, y1 + base])) });
const green = (city, id, clock) => { const s = id && city.signals.find(q => q.id === id); return s ? () => lampAt(s, 'walk', clock()) === 2 : null; };

// Downtown calls the lawns of a block pavement, too: on them only the walks count, and what grows beside them is in the way.
const WALKS = new Set(['path', 'setts', 'flag', 'slate', 'fines', 'plaza', 'court3', 'tar']), SMALL = { shrub: 0.8, bed: 1.2, border: 0.9, urn: 0.5, topiary: 0.6, hoop: 0.4, table: 0.9, kiosk: 1.4, newsstand: 1.2, postbox: 0.45, hydrant: 0.4, planter: 1.6, flag: 0.3, clock: 0.4, reeds: 0.6, rocks: 0.8, grave: 0.6 };
const boxed = P => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { P, x0, x1, z0, z1 }; };
const within = (o, x, z) => { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) return false; let c = false; const P = o.P; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const q = P[i], r = P[j]; if ((q[1] > z) !== (r[1] > z) && x < (r[0] - q[0]) * (z - q[1]) / (r[1] - q[1]) + q[0]) c = !c; } return c; };
function parks(plan) {
    const known = new Map(); let last = null;
    // The layers of the block at a place: [pools, lawns, walks, everything that lies on top with its height].
    const of = (x, z) => {
        const c = last && x >= last.slab[0] && x <= last.slab[1] && z >= last.slab[2] && z <= last.slab[3] ? last : plan.cells.find(q => q.slab && x >= q.slab[0] && x <= q.slab[1] && z >= q.slab[2] && z <= q.slab[3]); if (!c) return null; last = c;
        let k = known.get(c); if (!k) known.set(c, k = { grass: c.decks.filter(d => d.m === 'lawn').map(d => boxed(d.poly)), top: c.paths.map(q => ({ ...boxed(q[0]), m: q[1], y: q[2] })) });
        return k;
    };
    return {
        route(x, z) {
            const k = of(x, z);
            if (!k) return 'promenade';
            for (const r of last.drives) if (x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]) return 'service';
            for (const o of k.top) if (WALKS.has(o.m) && within(o, x, z)) return o.m === 'plaza' ? 'square' : 'park';
            if (last.type === 'O') return 'square';
            const [a, b, c, d] = last.slab;
            return Math.min(x - a, b - x, z - c, d - z) < 8 ? 'pavement' : 'lane';
        },
        lawn(x, z) { const k = of(x, z); if (!k) return false; let walk = false; for (const o of k.top) if (within(o, x, z)) { if (o.m === 'water' || o.m === 'pool') return true; if (WALKS.has(o.m)) walk = true; } return !walk && k.grass.some(o => within(o, x, z)); },
        rise(x, z) { const k = of(x, z); let y = 0; if (k) for (const o of k.top) if (o.y > y && within(o, x, z)) y = o.y; return y; }
    };
}

// The old town and what is built like it: L, the land and its streets.
async function townOf(L, city) {
    const P = city.plan.props, basins = city.plan.water, flat = f => r => f(...r);
    // The zebras as ground.js draws them: the piece of about 6 m that begins 12.5 m before a street ends at another one.
    const crossings = []; for (const s of L.STREETS) { if (s.kind === 'lane' || s.id === 'quay' || s.loop) continue;
        for (let i = 0; i < L.spans(s); i++) { const a = s.line[i], b = s.line[i + 1], l = hyp(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = Math.max(1, Math.ceil(l / 6));
            for (let k = 0; k < N; k++) { const q = (k + 0.5) / N * l, at = s.s[i] + q; if (![at, s.length - at].some((d, e) => s.join[e] && d > 12.5 && d < 12.5 + l / N)) continue; const x = a[0] + u[0] * q, z = a[1] + u[1] * q, h = s.h; crossings.push({ a: [x - u[1] * h, z + u[0] * h], b: [x + u[1] * h, z - u[0] * h], half: l / N / 2 - 0.4 }); } } }
    return {
        route(x, z) {
            if (L.bridgeAt?.(x, z)) return 'bridge';
            if (L.onApron(x, z)) return 'promenade';
            if (L.inside(x, z) <= 0) return 'park';
            for (const q of L.SQUARES) if ((q.x - x) ** 2 + (q.z - z) ** 2 < q.r ** 2) return q.id === 'park' ? 'park' : 'square';
            return 'pavement';
        },
        box: city.box || [L.EDGE.west, 570, L.EDGE.east, L.EDGE.south], floorAt: L.floorAt, crossings, ...boxes(city.spots),
        walkAt: (x, z) => (L.inside(x, z) > 0.6 || L.onApron(x, z, -0.6) || L.onWalk?.(x, z)) && !L.onRoad(x, z) && !basins.some(w => w.r && (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + 0.8) ** 2),
        things: [...await hedges(), ...lists(P, ['bistro', 'square', 'high', 'stall'], flat((x, z) => [x, z, 1.15])), ...lists(P, ['bench', 'flowers', 'fruit', 'books', 'planter', 'planters', 'pot', 'menu'], flat((x, z) => [x, z, 0.6]))],
        lamps: lists(P, ['lamp'], flat((x, z, ry, k, y) => [x, y + 3.6, z])), seats: lists(P, ['bench'], flat((x, z, ry, k, y) => [x, y + 0.472, z, ry])), cafes: lists(P, ['bistro', 'square'], flat((x, z) => [x, z])), beaches: [], base: 0.15,
        tables: ['bistro', 'square'].flatMap(k => (P[k] || []).map(([x, z, ry, , y]) => ends(x, y + 0.475, z, ry, CHAIRS[k]))),
        // The squares of the old town; the hill and the park in the south are quiet.
        heart: hearts(L.SQUARES.map(s => ['dome', 'park'].includes(s.id) ? [s.x, s.z, s.r * 0.5, s.r + 70, 0.5] : [s.x, s.z, s.r + 45, s.r + 165])), dim: 0.35, lean: true, cast: 'old'
    };
}
const PLACES = {
    async forest(city) {
        const [L, N, { CLASSES }] = await Promise.all([import('../forest/land.js'), import('../forest/net.js'), import('../forest/plan.js')]);
        const items = [], S = city.kit.solids;
        for (let i = 0; i < S.length; i += 6) {
            const [a, b, c] = CLASSES[S[i]], tilt = Math.abs(Math.sin(S[i + 5]));
            items.push(S[i + 1], S[i + 2], S[i + 3], a + b * tilt, b + a * tilt, c, S[i + 4]);
        }
        return {
            box: L.BOX, solids: [items], prisms: [], things: [], crossings: [], seats: [], lamps: [], cafes: [], beaches: [],
            floorAt: (x, z) => L.floorAt(x, z) ?? L.groundAt(x, z),
            walkAt(x, z) {
                if (L.maskAt(x, z) <= 0 || L.cityAt(x, z) < 8) return false;
                let verge = false;
                for (const n of N.near(city.net, x, z)) {
                    const d = n.d - N.halfAt(n.r, n.q);
                    if (d < 0.65) return false;
                    if (d < 6 && (!n.r.span || n.q < n.r.span.a || n.q > n.r.span.b)) verge = true;
                }
                if (!verge && L.damAt(x, z, -0.6) === null) return false;
                for (const j of city.net.junctions) if (N.paved(j, x, z)) return false;
                return true;
            },
            route: (x, z) => L.damAt(x, z) === null ? 'park' : 'bridge',
            busy: (x, z, night) => 0.09 - 0.065 * night, base: 0.04, cast: 'west', lean: true
        };
    },
    async cbd(city) {
        const p = city.plan, P = p.props, WALK = city.CBD.walk, base = city.base, row = k => (P[k] ? P[k].data || P[k] : []), clock = () => city.signalClock.now(), park = parks(p);
        return {
            route: park.route, doors: p.cells.flatMap(c => c.entrances.flatMap(e => [e.x, e.z])),
            box: [p.grow ? -1130 : -860, -900, 420, 330], floorAt: (x, z) => { const f = p.floorAt(x, z); return f === null ? null : base + f + park.rise(x, z); }, walkAt: (x, z) => p.pavedAt(x, z) === WALK && !park.lawn(x, z) && park.route(x, z) !== 'service',
            crossings: p.crossings.map(c => ({ a: c.a, b: c.b, half: 1.4, go: green(p, c.signal, clock) })), ...boxes(city.spots, base),
            things: [...await hedges(), ...rows(row('set'), 5, (x, y, z) => [x, z, 0.9]), ...rows(row('bench'), 5, (x, y, z) => [x, z, 0.7]), ...rows(row('rail'), 5, (x, y, z) => [x, z, 0.9]), ...p.cells.flatMap(c => c.extras.flatMap(e => SMALL[e.kind] ? [e.x, e.z, Math.max(SMALL[e.kind], (e.r || 0) + 0.2)] : []))],
            lamps: rows(row('lamp'), 5, (x, y, z) => [x, base + 6, z]), seats: rows(row('bench'), 5, (x, y, z, ry) => [x, base + y + 0.47, z, ry]), cafes: rows(row('set'), 5, (x, y, z) => [x, z]), beaches: [], base: 0.17,
            tables: tablesOf(row('set'), 5, (x, y, z, ry, k) => CHAIRS[SET_KINDS[k]] ? ends(x, base + y + 0.475, z, ry, CHAIRS[SET_KINDS[k]]) : null),
            heart: hearts([[-60, -60, 250, 470]]), dim: 0.45, lean: true, cast: 'cbd'
        };
    },
    old: async city => townOf(await import('../oldtown/land.js'), city),
    // T-050 stage 2: the uptown quarter is planned like the old town.
    uptown: async city => townOf(await import('../uptown/people.js'), city),
    async bay(city) {
        const L = await import('../bay/land.js'), p = city.plan, P = p.props, flat = f => r => f(...r), clock = () => city.signalClock.now(), floorAt = (x, z, y) => L.floorAt(x, z, y);
        const beds = p.beds.map(b => { const c = b.poly.reduce((s, q) => [s[0] + q[0] / b.poly.length, s[1] + q[1] / b.poly.length], [0, 0]); return { c, r: Math.max(...b.poly.map(q => hyp(q[0] - c[0], q[1] - c[1]))), P: b.poly }; });
        const inBed = (x, z) => beds.some(b => { if ((b.c[0] - x) ** 2 + (b.c[1] - z) ** 2 > (b.r + 0.4) ** 2) return false; let c = false; for (let i = 0, j = b.P.length - 1; i < b.P.length; j = i++) { const q = b.P[i], r = b.P[j]; if ((q[1] > z) !== (r[1] > z) && x < (r[0] - q[0]) * (z - q[1]) / (r[1] - q[1]) + q[0]) c = !c; } return c; });
        // Most of the land is far from the canal and from the coast road: which squares of 16 m are not.
        const squares = new Map(), square = (x, z) => { const i = Math.floor(x / 16), j = Math.floor(z / 16), k = i * 4096 + j; let v = squares.get(k); if (v === undefined) { const a = i * 16 + 8, b = j * 16 + 8; v = (L.onCoastRoad(a, b, 12.5) ? 1 : 0) + (Math.abs(L.sd(a, b)[1]) < L.CANAL.wall + 13 + 30 ? 2 : 0) + (L.inLake(a, b, 14) ? 4 : 0); squares.set(k, v); } return v; };
        return {
            route(x, z, y) {
                if (L.inLake(x, z, 2)) return 'boardwalk';
                if (y > L.WALK + 0.3) return 'bridge';
                if (L.inLake(x, z, 24)) return 'square';
                return square(x, z) & 2 ? 'promenade' : 'pavement';
            },
            // In the middle of the fountain very little ground is within 60 m.
            // Restore the full near share by the shore. The rest still spawn farther out.
            nearShare(x, z) {
                const dx = (x - L.LAKE.x) / L.LAKE.a, dz = (z - L.LAKE.z) / L.LAKE.b;
                return 0.18 + 0.82 * ss(hyp(dx, dz));
            },
            box: L.BOX.length === 4 ? [L.BOX[0], L.BOX[2], L.BOX[1], L.BOX[3]] : L.BOX, floorAt, ...boxes(city.spots),
            walkAt: (x, z, y = floorAt(x, z)) => { if (y === null || y < L.WALK - 0.03 || inBed(x, z)) return false; const near = square(x, z); if (near & 1 && L.onCoastRoad(x, z, 0.3)) return false; if (!(near & 2)) return y > L.WALK + 1.6 || !(near & 4 && L.inLake(x, z, 1.5)); const [s, d] = L.sd(x, z); if (Math.abs(d) < L.CANAL.wall + 1.1) for (const b of L.BRIDGES) if (Math.abs(s - b.s) <= b.half + 0.6) return Math.abs(s - b.s) > b.half - 1.9 && Math.abs(s - b.s) < b.half + 0.3; if (y > L.WALK + 1.6 && !L.inLake(x, z)) return Math.abs(d) < L.ARCH.reach && L.ARCHES.some(a => Math.abs(s - a.s) < a.half); return Math.abs(d) >= L.CANAL.wall + 1.1 && !L.inLake(x, z, 1.5) || y > 6; },
            crossings: p.crossings.map(c => ({ a: c.a, b: c.b, half: 1.5, go: green(p, c.signal, clock) })),
            things: [...lists(P, ['cafe', 'set'], flat((x, z) => [x, z, 1.25])), ...lists(P, ['bench', 'planter', 'sunbed'], flat((x, z) => [x, z, 0.9]))],
            lamps: lists(P, ['lamp', 'post'], flat((x, z) => [x, L.WALK + 4.5, z])), seats: lists(P, ['bench'], flat((x, z, ry, k, y) => [x, L.WALK + (y || 0) + 0.47, z, ry])), cafes: lists(P, ['cafe'], flat((x, z) => [x, z])),
            pools: true, beaches: lists(P, ['sunbed'], flat((x, z) => [x, z, 14])), base: 0.15, tables: (P.cafe || []).map(([x, z, ry, , y]) => round(x, L.WALK + (y || 0) + 0.465, z, ry, 0.8, 4, 0.4)),
            heart: hearts([[905, 2040, 230, 420]]), dim: 0.25, cast: 'bay'
        };
    },
    async resort(city) {
        const [L, plan, P] = await Promise.all([import('../resort/land.js'), import('../resort/plan.js'), city.people()]), coast = new Set(L.streets.map((s, i) => L.COAST.includes(s.n) ? i : -1).filter(i => i >= 0));
        const sand = (x, z) => { for (const b of plan.BEACHES) if ((b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + 4) ** 2) { const y = L.surfaceAt(x, z); return y !== null && y > 0.35 && y < 2.6; } return false; };
        return {
            route: (x, z) => sand(x, z) ? 'promenade' : L.squares.some(s => (s.x-x)**2 + (s.z-z)**2 < s.r**2) ? 'square' : 'pavement',
            box: [L.REGION.x0, L.REGION.z0, L.REGION.x1, L.REGION.z1], floorAt: (x, z, y) => L.floorAt(x, z, y), ...boxes(city.spots), crossings: [],
            walkAt: (x, z) => L.net.depth(x, z, i => !coast.has(i)) < -0.3 && (L.net.depth(x, z, i => coast.has(i)) > 0.25 || sand(x, z)),
            things: [...rows(P.cafe, 5, (x, y, z) => [x, z, 0.95]), ...rows(P.bench, 5, (x, y, z) => [x, z, 1]), ...rows(P.sunbed, 5, (x, y, z) => [x, z, 1.1]), ...rows(P.parasol, 5, (x, y, z) => [x, z, 0.4]), ...rows(P.pot, 5, (x, y, z) => [x, z, 0.35])],
            lamps: rows(P.post, 5, (x, y, z) => [x, y + 3, z]), seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.46, z, ry]), cafes: rows(P.cafe, 5, (x, y, z) => [x, z]), beaches: plan.BEACHES.flatMap(b => [b.x, b.z, b.r + 6]), base: 0.18,
            tables: tablesOf(P.cafe, 5, (x, y, z, ry) => round(x, y + 0.465, z, ry, 0.8, 4, 0.4)),
            heart: hearts([...L.squares.map(s => [s.x, s.z, s.r + 28, s.r + 105]), ...plan.BEACHES.map(b => [b.x, b.z, b.r + 15, b.r + 95])]), dim: 0.4, lean: true, cast: 'resort'
        };
    },
    async tokyo(city) {
        const [N, L, G, plan, P] = await Promise.all([import('../tokyo/net.js'), import('../tokyo/land.js'), import('../tokyo/ground.js'), import('../tokyo/plan.js'), city.people()]), { SQUARE } = await import('../tokyo/data.js');
        const crossings = zebras(N, G); for (const j of N.junctions) if (hyp(j.x - SQUARE[0], j.z - SQUARE[1]) < 22) { const C = j.corners.map(c => c.arc[2]); if (C.length > 3) for (const [a, b] of [[0, 2], [1, 3]]) crossings.push({ a: C[a], b: C[b], half: 2.3 }); }
        const cycle = 50; for (const c of crossings) if (hyp((c.a[0] + c.b[0]) / 2 - SQUARE[0], (c.a[1] + c.b[1]) / 2 - SQUARE[1]) < 40) c.go = () => performance.now() / 1000 % cycle < 28;      // all at once, as there
        return {
            route(x, z) {
                if (hyp(x - SQUARE[0], z - SQUARE[1]) < 36) return 'square';
                const c = N.canalAt(x, z);
                if (c && c.out < 0.01 && c.e < N.WATER.walk) return c.e < N.WATER.half ? 'bridge' : 'promenade';
                return plan.bright(x, z) < 0.3 ? 'lane' : 'pavement';
            },
            box: L.BOX ? L.BOX : [360, -2060, 2110, -520], floorAt: (x, z, y) => L.floorAt(x, z, y), crossings, ...boxes(city.spots), things: loose(P),
            walkAt: (x, z) => { if (!L.inside(x, z) || N.onRoad(x, z, 0.12)) return false; const c = N.canalAt(x, z); if (c && c.out < 0.01 && c.e < N.WATER.half + 0.7) return L.onDeck(x, z); return N.onWalk(x, z) || !!c && c.out < 0.01 && c.e < N.WATER.walk - 0.4 || !!L.stepsAt(x, z, -0.4); },
            lamps: [...rows(P.lamp, 5, (x, y, z) => [x, y + 5.4, z]), ...rows(P.lampOld, 5, (x, y, z) => [x, y + 3.4, z])], seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.47, z, ry]), cafes: rows(P.machines, 5, (x, y, z) => [x, z]), beaches: [], base: 0.12, glow: (x, z) => 0.55 * plan.bright(x, z),
            heart: (x, z) => ss((plan.bright(x, z) - 0.3) / 0.35), dim: 0.15, cast: 'tokyo'
        };
    },
    async west(city) {
        const [N, L, G, plan, P] = await Promise.all([import('../westcoast/net.js'), import('../westcoast/land.js'), import('../westcoast/ground.js'), import('../westcoast/plan.js'), city.people()]);
        const place = {
            route: (x, z) => L.pierAt(x, z) ? 'boardwalk' : x > L.sandX(z) - L.PROM ? 'promenade' : G.onPath(x, z) ? 'park' : 'pavement',
            box: [L.BOX[0], L.BOX[1], L.BOX[2], L.BOX[3]], floorAt: (x, z, y) => L.floorAt(x, z, y), crossings: zebras(N, G), ...boxes(city.spots), things: loose(P),
            walkAt: (x, z) => { if (L.pierAt(x, z)) return true; if (!L.inside(x, z) || N.onRoad(x, z, 0.12)) return false; const e = x - L.sandX(z); if (e > 0.2) return false; return N.onWalk(x, z) || e > -L.PROM + 0.4; },
            lamps: rows([...(P.lamp || []), ...(P.globe || [])], 5, (x, y, z) => [x, y + 4.4, z]), seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.47, z, ry]), cafes: [], beaches: [], base: 0.10, glow: (x, z) => 0.4 * plan.bright(x, z),
            heart: (x, z) => ss((plan.bright(x, z) - 0.25) / 0.33), dim: 0.3, cast: 'west'
        };
        return L.COAST ? (await import('../coast/people.js')).peopled(place, L, city) : place;      // T-052, ?coast=1: the sand as well
    },
    // T-051: Palm Harbour.
    async east(city) {
        const [N, L, G, plan, P] = await Promise.all([import('../east/net.js'), import('../east/land.js'), import('../east/ground.js'), import('../east/plan.js'), city.people()]);
        return {
            route: (x, z) => N.onProm(x, z) ? 'promenade' : plan.bright(x, z) < 0.3 ? 'lane' : 'pavement',
            box: [...L.BOX], floorAt: (x, z, y) => L.floorAt(x, z, y), crossings: zebras(N, G), ...boxes(city.spots), things: loose(P),
            walkAt: (x, z) => L.inside(x, z) && !N.onRoad(x, z, 0.12) && (N.onWalk(x, z) || N.onProm(x, z)),
            lamps: rows([...(P.lamp || []), ...(P.globe || [])], 5, (x, y, z) => [x, y + 4.4, z]), seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.47, z, ry]), cafes: [], beaches: [], base: 0.10, glow: (x, z) => 0.4 * plan.bright(x, z),
            heart: (x, z) => ss((plan.bright(x, z) - 0.25) / 0.33), dim: 0.3, cast: 'west', spare: [1, 1]      // near and middle bodies on a small phone, where two cities stand round this one
        };
    }
};
// Zebras of tokyo/ and westcoast/: { s, q, w }: street, place on it, width.
function zebras(N, G) { return G.crossings().map(c => { const a = N.along(c.s, c.q), h = N.halfAt(c.s, c.q); return { a: [a.x + a.nx * h, a.z + a.nz * h], b: [a.x - a.nx * h, a.z - a.nz * h], half: c.w / 2 - 0.3 }; }); }
// What has no collider there: bicycles, rubbish, shrubs and so on.
const SOLID = new Set(['tree', 'lotTree', 'palm', 'cypress', 'lamp', 'lampOld', 'globe', 'pole', 'signal', 'car', 'post', 'hydrant', 'names', 'stopSign', 'can', 'press', 'field', 'beach', 'pool', 'net', 'fence']);
function loose(P) { const out = []; for (const k in P) if (!SOLID.has(k)) for (let i = 0; i < P[k].length; i += 5) out.push(P[k][i], P[k][i + 2], Math.min(3, Math.max(0.7, P[k][i + 4]))); return out; }

export async function placeOf(id, city) { const p = await PLACES[id](city); p.id = id; return p; }
