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
//   busy(x, z, night)  0..1, how full a place is; cast: weights of the people (cast.js)
import { lampAt } from '../cbd/signals.js';

const hyp = Math.hypot;
// Rows of the cities, brought to [x, y, z, ry].
const rows = (a, n, f) => { const out = []; if (a) for (let i = 0; i < a.length; i += n) out.push(...f(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4])); return out; };
const lists = (P, keys, f) => keys.flatMap(k => (P[k] || []).flatMap(f));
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
        lawn(x, z) { const k = of(x, z); if (!k) return false; let walk = false; for (const o of k.top) if (within(o, x, z)) { if (o.m === 'water' || o.m === 'pool') return true; if (WALKS.has(o.m)) walk = true; } return !walk && k.grass.some(o => within(o, x, z)); },
        rise(x, z) { const k = of(x, z); let y = 0; if (k) for (const o of k.top) if (o.y > y && within(o, x, z)) y = o.y; return y; }
    };
}

const PLACES = {
    async cbd(city) {
        const p = city.plan, P = p.props, WALK = city.CBD.walk, base = city.base, row = k => (P[k] ? P[k].data || P[k] : []), clock = () => city.signalClock.now(), park = parks(p);
        return {
            box: [p.grow ? -1130 : -860, -900, 420, 330], floorAt: (x, z) => { const f = p.floorAt(x, z); return f === null ? null : base + f + park.rise(x, z); }, walkAt: (x, z) => p.pavedAt(x, z) === WALK && !park.lawn(x, z),
            crossings: p.crossings.map(c => ({ a: c.a, b: c.b, half: 1.4, go: green(p, c.signal, clock) })), ...boxes(city.spots, base),
            things: [...rows(row('set'), 5, (x, y, z) => [x, z, 0.9]), ...rows(row('bench'), 5, (x, y, z) => [x, z, 0.7]), ...rows(row('rail'), 5, (x, y, z) => [x, z, 0.9]), ...p.cells.flatMap(c => c.extras.flatMap(e => SMALL[e.kind] ? [e.x, e.z, Math.max(SMALL[e.kind], (e.r || 0) + 0.2)] : []))],
            lamps: rows(row('lamp'), 5, (x, y, z) => [x, base + 6, z]), seats: rows(row('bench'), 5, (x, y, z, ry) => [x, base + y + 0.47, z, ry]), cafes: rows(row('set'), 5, (x, y, z) => [x, z]), beaches: [], base: 0.17,
            busy: (x, z, night) => (hyp(x + 60, z + 60) < 260 ? 1 : 0.7) * (1 - 0.45 * night), cast: 'cbd'
        };
    },
    async old(city) {
        const L = await import('../oldtown/land.js'), P = city.plan.props, flat = f => r => f(...r);
        // The zebras as ground.js draws them: the piece of about 6 m that begins 12.5 m before a street ends at another one.
        const crossings = []; for (const s of L.STREETS) { if (s.kind === 'lane' || s.id === 'quay' || s.loop) continue;
            for (let i = 0; i < L.spans(s); i++) { const a = s.line[i], b = s.line[i + 1], l = hyp(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = Math.max(1, Math.ceil(l / 6));
                for (let k = 0; k < N; k++) { const q = (k + 0.5) / N * l, at = s.s[i] + q; if (![at, s.length - at].some((d, e) => s.join[e] && d > 12.5 && d < 12.5 + l / N)) continue; const x = a[0] + u[0] * q, z = a[1] + u[1] * q, h = s.h; crossings.push({ a: [x - u[1] * h, z + u[0] * h], b: [x + u[1] * h, z - u[0] * h], half: l / N / 2 - 0.4 }); } } }
        return {
            box: [L.EDGE.west, 570, L.EDGE.east, L.EDGE.south], floorAt: L.floorAt, crossings, ...boxes(city.spots),
            walkAt: (x, z) => (L.inside(x, z) > 0.6 && !L.onRoad(x, z) || L.onApron(x, z, -0.6)) && !city.plan.water.some(w => w.r && (w.x - x) ** 2 + (w.z - z) ** 2 < (w.r + 0.8) ** 2),
            things: [...lists(P, ['bistro', 'square', 'high', 'stall'], flat((x, z) => [x, z, 1.15])), ...lists(P, ['bench', 'flowers', 'fruit', 'books', 'planter', 'planters', 'pot', 'menu'], flat((x, z) => [x, z, 0.6]))],
            lamps: lists(P, ['lamp'], flat((x, z, ry, k, y) => [x, y + 3.6, z])), seats: lists(P, ['bench'], flat((x, z, ry, k, y) => [x, y + 0.472, z, ry])), cafes: lists(P, ['bistro', 'square'], flat((x, z) => [x, z])), beaches: [], base: 0.15,
            busy: (x, z, night) => { let q = 0.6; for (const s of L.SQUARES) if ((s.x - x) ** 2 + (s.z - z) ** 2 < ((s.r || 30) + 25) ** 2) q = 1; return q * (1 - 0.35 * night); }, cast: 'old'
        };
    },
    async bay(city) {
        const L = await import('../bay/land.js'), p = city.plan, P = p.props, flat = f => r => f(...r), clock = () => city.signalClock.now(), floorAt = (x, z, y) => L.floorAt(x, z, y);
        const beds = p.beds.map(b => { const c = b.poly.reduce((s, q) => [s[0] + q[0] / b.poly.length, s[1] + q[1] / b.poly.length], [0, 0]); return { c, r: Math.max(...b.poly.map(q => hyp(q[0] - c[0], q[1] - c[1]))), P: b.poly }; });
        const inBed = (x, z) => beds.some(b => { if ((b.c[0] - x) ** 2 + (b.c[1] - z) ** 2 > (b.r + 0.4) ** 2) return false; let c = false; for (let i = 0, j = b.P.length - 1; i < b.P.length; j = i++) { const q = b.P[i], r = b.P[j]; if ((q[1] > z) !== (r[1] > z) && x < (r[0] - q[0]) * (z - q[1]) / (r[1] - q[1]) + q[0]) c = !c; } return c; });
        // Most of the land is far from the canal and from the coast road: which squares of 16 m are not.
        const squares = new Map(), square = (x, z) => { const i = Math.floor(x / 16), j = Math.floor(z / 16), k = i * 4096 + j; let v = squares.get(k); if (v === undefined) { const a = i * 16 + 8, b = j * 16 + 8; v = (L.onCoastRoad(a, b, 12.5) ? 1 : 0) + (Math.abs(L.sd(a, b)[1]) < L.CANAL.wall + 13 + 30 ? 2 : 0) + (L.inLake(a, b, 14) ? 4 : 0); squares.set(k, v); } return v; };
        return {
            box: L.BOX.length === 4 ? [L.BOX[0], L.BOX[2], L.BOX[1], L.BOX[3]] : L.BOX, floorAt, ...boxes(city.spots),
            walkAt: (x, z, y = floorAt(x, z)) => { if (y === null || y < L.WALK - 0.03 || inBed(x, z)) return false; const near = square(x, z); if (near & 1 && L.onCoastRoad(x, z, 0.3)) return false; if (!(near & 2)) return y > L.WALK + 1.6 || !(near & 4 && L.inLake(x, z, 1.5)); const [s, d] = L.sd(x, z); if (Math.abs(d) < L.CANAL.wall + 1.1) for (const b of L.BRIDGES) if (Math.abs(s - b.s) <= b.half + 0.6) return Math.abs(s - b.s) > b.half - 1.9 && Math.abs(s - b.s) < b.half + 0.3; if (y > L.WALK + 1.6 && !L.inLake(x, z)) return Math.abs(d) < L.ARCH.reach && L.ARCHES.some(a => Math.abs(s - a.s) < a.half); return Math.abs(d) >= L.CANAL.wall + 1.1 && !L.inLake(x, z, 1.5) || y > 6; },
            crossings: p.crossings.map(c => ({ a: c.a, b: c.b, half: 1.5, go: green(p, c.signal, clock) })),
            things: [...lists(P, ['cafe', 'set'], flat((x, z) => [x, z, 1.25])), ...lists(P, ['bench', 'planter', 'sunbed'], flat((x, z) => [x, z, 0.9]))],
            lamps: lists(P, ['lamp', 'post'], flat((x, z) => [x, L.WALK + 4.5, z])), seats: lists(P, ['bench'], flat((x, z, ry, k, y) => [x, L.WALK + (y || 0) + 0.47, z, ry])), cafes: lists(P, ['cafe'], flat((x, z) => [x, z])),
            pools: true, beaches: lists(P, ['sunbed'], flat((x, z) => [x, z, 14])), base: 0.15, busy: (x, z, night) => (hyp(x - 905, z - 2040) < 190 ? 1 : 0.7) * (1 - 0.25 * night), cast: 'bay'
        };
    },
    async resort(city) {
        const [L, plan, P] = await Promise.all([import('../resort/land.js'), import('../resort/plan.js'), city.people()]), coast = new Set(L.streets.map((s, i) => L.COAST.includes(s.n) ? i : -1).filter(i => i >= 0));
        const sand = (x, z) => { for (const b of plan.BEACHES) if ((b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + 4) ** 2) { const y = L.surfaceAt(x, z); return y !== null && y > 0.35 && y < 2.6; } return false; };
        return {
            box: [L.REGION.x0, L.REGION.z0, L.REGION.x1, L.REGION.z1], floorAt: (x, z, y) => L.floorAt(x, z, y), ...boxes(city.spots), crossings: [],
            walkAt: (x, z) => L.net.depth(x, z, i => !coast.has(i)) < -0.3 && (L.net.depth(x, z, i => coast.has(i)) > 0.25 || sand(x, z)),
            things: [...rows(P.cafe, 5, (x, y, z) => [x, z, 0.95]), ...rows(P.bench, 5, (x, y, z) => [x, z, 1]), ...rows(P.sunbed, 5, (x, y, z) => [x, z, 1.1]), ...rows(P.parasol, 5, (x, y, z) => [x, z, 0.4]), ...rows(P.pot, 5, (x, y, z) => [x, z, 0.35])],
            lamps: rows(P.post, 5, (x, y, z) => [x, y + 3, z]), seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.46, z, ry]), cafes: rows(P.cafe, 5, (x, y, z) => [x, z]), beaches: plan.BEACHES.flatMap(b => [b.x, b.z, b.r + 6]), base: 0.18,
            busy: (x, z, night) => { let q = 0.55; for (const s of L.squares) if ((s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + 22) ** 2) q = 1; for (const b of plan.BEACHES) if ((b.x - x) ** 2 + (b.z - z) ** 2 < 4900) q = 0.9; return q * (1 - 0.4 * night); }, cast: 'resort'
        };
    },
    async tokyo(city) {
        const [N, L, G, plan, P] = await Promise.all([import('../tokyo/net.js'), import('../tokyo/land.js'), import('../tokyo/ground.js'), import('../tokyo/plan.js'), city.people()]), { SQUARE } = await import('../tokyo/data.js');
        const crossings = zebras(N, G); for (const j of N.junctions) if (hyp(j.x - SQUARE[0], j.z - SQUARE[1]) < 22) { const C = j.corners.map(c => c.arc[2]); if (C.length > 3) for (const [a, b] of [[0, 2], [1, 3]]) crossings.push({ a: C[a], b: C[b], half: 2.3 }); }
        const cycle = 50; for (const c of crossings) if (hyp((c.a[0] + c.b[0]) / 2 - SQUARE[0], (c.a[1] + c.b[1]) / 2 - SQUARE[1]) < 40) c.go = () => performance.now() / 1000 % cycle < 28;      // all at once, as there
        return {
            box: L.BOX ? L.BOX : [360, -2060, 2110, -520], floorAt: (x, z, y) => L.floorAt(x, z, y), crossings, ...boxes(city.spots), things: loose(P),
            walkAt: (x, z) => { if (!L.inside(x, z) || N.onRoad(x, z, 0.12)) return false; const c = N.canalAt(x, z); if (c && c.out < 0.01 && c.e < N.WATER.half + 0.7) return L.onDeck(x, z); return N.onWalk(x, z) || !!c && c.out < 0.01 && c.e < N.WATER.walk - 0.4 || !!L.stepsAt(x, z, -0.4); },
            lamps: [...rows(P.lamp, 5, (x, y, z) => [x, y + 5.4, z]), ...rows(P.lampOld, 5, (x, y, z) => [x, y + 3.4, z])], seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.47, z, ry]), cafes: rows(P.machines, 5, (x, y, z) => [x, z]), beaches: [], base: 0.12, glow: (x, z) => 0.55 * plan.bright(x, z),
            busy: (x, z, night) => Math.min(1, 0.55 + 0.6 * plan.bright(x, z)) * (1 - 0.15 * night), cast: 'tokyo'
        };
    },
    async west(city) {
        const [N, L, G, plan, P] = await Promise.all([import('../westcoast/net.js'), import('../westcoast/land.js'), import('../westcoast/ground.js'), import('../westcoast/plan.js'), city.people()]);
        return {
            box: [L.BOX[0], L.BOX[1], L.BOX[2], L.BOX[3]], floorAt: (x, z, y) => L.floorAt(x, z, y), crossings: zebras(N, G), ...boxes(city.spots), things: loose(P),
            walkAt: (x, z) => { if (L.pierAt(x, z)) return true; if (!L.inside(x, z) || N.onRoad(x, z, 0.12)) return false; const e = x - L.sandX(z); if (e > 0.2) return false; return N.onWalk(x, z) || e > -L.PROM + 0.4; },
            lamps: rows([...(P.lamp || []), ...(P.globe || [])], 5, (x, y, z) => [x, y + 4.4, z]), seats: rows(P.bench, 5, (x, y, z, ry) => [x, y + 0.47, z, ry]), cafes: [], beaches: [], base: 0.10, glow: (x, z) => 0.4 * plan.bright(x, z),
            busy: (x, z, night) => Math.min(1, 0.45 + 0.6 * plan.bright(x, z)) * (1 - 0.3 * night), cast: 'west'
        };
    }
};
// Zebras of tokyo/ and westcoast/: { s, q, w }: street, place on it, width.
function zebras(N, G) { return G.crossings().map(c => { const a = N.along(c.s, c.q), h = N.halfAt(c.s, c.q); return { a: [a.x + a.nx * h, a.z + a.nz * h], b: [a.x - a.nx * h, a.z - a.nz * h], half: c.w / 2 - 0.3 }; }); }
// What has no collider there: bicycles, rubbish, shrubs and so on.
const SOLID = new Set(['tree', 'lotTree', 'palm', 'cypress', 'lamp', 'lampOld', 'globe', 'pole', 'signal', 'car', 'post', 'hydrant', 'names', 'stopSign', 'can', 'press', 'field', 'beach', 'pool', 'net', 'fence']);
function loose(P) { const out = []; for (const k in P) if (!SOLID.has(k)) for (let i = 0; i < P[k].length; i += 5) out.push(P[k][i], P[k][i + 2], Math.min(3, Math.max(0.7, P[k][i + 4]))); return out; }

export async function placeOf(id, city) { const p = await PLACES[id](city); p.id = id; return p; }
