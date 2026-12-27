// T-046 stage 1: what World 2 needs of the north coast before the port itself is loaded: the island's roads without the three
// villages, the new roads with their heights, the land levelled and won from the sea, the floors wheels and feet use, the sea.
// Pure numbers, no three.js; only with ?north=1.
//
// Under the port, its ramps and the bank behind it the island's own terrain lies low: what one sees and stands on there comes
// from here (groundY, surfaceY). Everywhere else the terrain itself is shaped, as for the island's other roads.
import { PORT } from './plan.js';
import { improveSea } from './sea.js';
import { build, line, along, heightOn, nearest, paved, toRing, clamp, ss, mix, WIDE, VERGE, MAIN_Z } from './net.js';

export const REPLACES = ['knoll', 'northgate', 'ridgeview'];
export const FILES = ['land', 'net', 'plan', 'index', 'jobs', 'worker', 'geo', 'paint', 'material', 'quay', 'cranes', 'ship', 'roads', 'trees', 'brush', 'sea'].map(f => 'north/' + f + '.js');
export const SPAWN = [104, -2060], LADDERS = Array.from({ length: Math.ceil((PORT.x1 - PORT.x0 - 21) / 48) }, (_, i) => PORT.x0 + 21 + i * 48);
// The bank between the coast road and port-main, on a grid of its own; and the land about Knoll, for the paving there.
export const BANK = { x0: -260, z0: -2012, nx: 221, nz: 28 }, INLAND = { x0: -800, z0: -1700, nx: 79, nz: 36 };
export const HILLS = { x0: -488, z0: -2012, nx: 338, nz: 100 };      // the slopes south of the coast road and the shore north of it, every 4 m, for the plants
const hyp = Math.hypot, SLOPE = 0.62, STEEP = 0.074, WALL = { from: -146, to: 503 };      // WALL: x between which a wall holds the sea side of port-main
export const land = { net: null, bank: null, inland: null, flags: {}, over: null };

// ---- the older roads these join
const chain = (roads, name) => roads.filter(r => r.id.startsWith(name + '#') && !r.needsDeck);
export function cut(net, terrain) {
    const L = land.net; if (!L) throw new Error('north: dig first'); const k = L.knoll, end = k.len - L.by.cape.arms.find(a => a.L === k).mouth + 0.2, pts = []; for (let q = 0; q < end - 4; q += 6) { const a = along(k, q); pts.push([a.x, a.z]); } { const a = along(k, end); pts.push([a.x, a.z]); }
    const y = terrain && Float64Array.from(pts, p => laneY(p[0], p[1], nearest(k, p[0], p[1]))); if (terrain) terrain.profiles.set('knoll-west#0', y); const road = { id: 'knoll-west#0', link: 'knoll-west', cls: 'lane', pts, half: 5, speed: 60, district: 'Knoll', turn: 2, from: 'Knoll', to: null };
    return { ...net, roads: [...net.roads, road], junctions: net.junctions.map(j => j.id === 'Knoll' ? { ...j, kind: 'merge', roads: [...j.roads, road.id] } : j) };
}
function older(roads, profiles) {
    const join = (id, list, wide, turn = false) => { let P = [], Y = []; for (const r of list) { const h = profiles.get(r.id); r.pts.forEach((p, i) => { if (P.length && hyp(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) < 0.01) return; P.push([p[0], p[1]]); Y.push(h[i]); }); } if (turn) { P.reverse(); Y.reverse(); } return line(id, P, wide, 0, Y); };
    return { coast: join('coast', [...chain(roads, 'C2–C3'), ...chain(roads, 'C3–C4')], WIDE.coast), cape: join('cape', chain(roads, 'C0–C1'), WIDE.coast), windridge: join('windridge', chain(roads, 'Knoll–Windridge'), WIDE.lane), northgate: join('northgate', chain(roads, 'Northgate–Knoll'), WIDE.lane, true) };
}

// ---- heights of the new roads
// From y0 at q0 to y1 at q1 with one grade between two soft ends; level outside.
const RAMP = [16, 22]; const fall = (q, q0, y0, y1, g) => { const d = Math.sign(y1 - y0), D = Math.abs(y1 - y0), [a, b] = RAMP, run = D / g - (a + b) / 2, u = q - q0; if (u <= 0) return y0; let v; if (u < a) v = g * u * u / (2 * a); else if (u < a + run) v = g * (a / 2 + u - a); else { const w = Math.max(0, a + run + b - u); v = D - g * w * w / (2 * b); } return y0 + d * v; };
function heights(net) {
    const { main, yard, knoll, by, old } = net, Q = PORT.level, w = by.west, e = by.east, edge = (j, a) => { let u = 0; while (nearest(old.coast, ...j.at(a, u)).d < 10.5) u += 0.5; return u; }, aw = w.arms.find(a => a.L === main), ae = e.arms.find(a => a.L === main);
    w.edge = edge(w, aw); e.edge = edge(e, ae); const cy = j => heightOn(old.coast, nearest(old.coast, j.x, j.z).q), yw = cy(w), ye = cy(e), q0 = w.edge + 1, q3 = main.len - e.edge - 1, flat = nearest(main, PORT.x1 - 90, MAIN_Z).q;
    const ge = (ye - Q) / (q3 - flat - (RAMP[0] + RAMP[1]) / 2); net.grades = { west: STEEP, east: ge };
    for (let i = 0; i <= main.n; i++) { const q = main.s[i]; main.y[i] = q < flat ? fall(q, q0, yw, Q, STEEP) : fall(q3 - q, 0, ye, Q, ge); }
    yard.y.fill(Q);
    for (const j of [by['gate-west'], by['gate-east']]) j.y = Q;
    // knoll-west: the ground smoothed, level where the lanes meet, at the height of the coast road where it ends.
    const base = land.base, t = Float64Array.from(knoll.s, (q, i) => base(knoll.x[i], knoll.z[i])), n = knoll.n, k0 = old.windridge.y[0], c = nearest(old.cape, by.cape.x, by.cape.z), k1 = heightOn(old.cape, c.q); by.knoll.y = k0;
    let y = t.map((_, i) => { let s = 0, m = 0; for (let k = -12; k <= 12; k++) { s += t[clamp(i + k, 0, n)]; m++; } return s / m; });
    for (let pass = 0; pass < 40; pass++) { for (let i = 0; i <= n; i++) if (knoll.s[i] < 20) y[i] = k0; else if (knoll.len - knoll.s[i] < 16) y[i] = k1; const o = y.slice(); for (let i = 1; i < n; i++) y[i] = (o[i - 1] + 2 * o[i] + o[i + 1]) / 4; } knoll.y.set(y);
}
// The walls and the bank behind port-main, row by row of the road.
function walls(net) {
    const { main, old } = net, n = main.n, raw = new Float64Array(n + 1); net.top = new Float64Array(n + 1); net.gap = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) { const a = along(main, main.s[i]), h = main.half + VERGE, c = nearest(old.coast, a.x + a.nx * h, a.z + a.nz * h), gap = c.o < 0 ? c.d - 10 : 0; net.gap[i] = gap; raw[i] = gap > 4 ? Math.max(0, heightOn(old.coast, c.q) - main.y[i] - SLOPE * (gap - 1.5)) : 0; }
    for (let i = 0; i <= n; i++) { let s = 0, m = 0; for (let k = -5; k <= 5; k++) { let v = 0; for (let l = -5; l <= 5; l++) v = Math.max(v, raw[clamp(i + k + l, 0, n)]); s += v; m++; } net.top[i] = s / m < 0.12 ? 0 : s / m; }
}
// Height of the wall on the land side at arc length q.
export const wallOn = (net, q) => { const i = clamp(q / net.main.len * net.main.n, 0, net.main.n), k = Math.min(net.main.n - 1, Math.floor(i)); return mix(net.top[k], net.top[k + 1], i - k); };

const read = (B, A, x, z, c = 4) => { const u = clamp((x - B.x0) / c, 0, B.nx - 1.001), v = clamp((z - B.z0) / c, 0, B.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * B.nx + i; return (1 - b) * ((1 - a) * A[k] + a * A[k + 1]) + b * ((1 - a) * A[k + B.nx] + a * A[k + B.nx + 1]); };
// The paving of port-main: level across, but where it meets the coast road it takes that road's slope.
export function surfaceY(x, z, m = null) { const { main, old } = land.net, n = m || nearest(main, x, z), y = heightOn(main, n.q); if (n.q > 40 && n.q < main.len - 40) return y; const c = nearest(old.coast, x, z), t = ss((c.d - 10) / 12); return t >= 1 ? y : mix(heightOn(old.coast, c.q), y, t); }
// The bank between port-main and the coast road (behind the wall, if there is one).
export function bankY(x, z, m = null) {
    const { main, old } = land.net, n = m || nearest(main, x, z), c = nearest(old.coast, x, z), y1 = surfaceY(x, z, n) + (n.d - main.half >= VERGE - 1e-6 ? wallOn(land.net, n.q) : 0), y2 = heightOn(old.coast, c.q), e1 = Math.max(0, n.d - main.half - VERGE), e2 = Math.max(0, c.d - 10 - 1.5);
    const lo = Math.max(y1 - SLOPE * e1, y2 - SLOPE * e2), hi = Math.min(y1 + SLOPE * e1, y2 + SLOPE * e2), w = clamp(read(BANK, land.bank, x, z), Math.min(lo, hi), Math.max(lo, hi)); return lo > hi ? (e1 * y2 + e2 * y1) / (e1 + e2 || 1) : w;
}
export const inPort = (x, z, m = 0) => x >= PORT.x0 - m && x <= PORT.x1 + m && z >= PORT.face - m && z <= PORT.back + m;

// ---- the land
export function dig(terrain, { net: before, flags = {} }) {
    const { heights: H, quantum, offset, GRID: I, profiles } = terrain, was = terrain.heightAt, t0 = performance.now(); land.flags = flags; land.base = was;
    const net = land.net = build(older(before.roads, profiles)), { main, knoll, old, by } = net; const copy = (B, c = 4) => { const A = new Float32Array(B.nx * B.nz); for (let j = 0; j < B.nz; j++) for (let i = 0; i < B.nx; i++) A[j * B.nx + i] = terrain.heightAt(B.x0 + i * c, B.z0 + j * c); return A; };
    land.bank = copy(BANK); heights(net); walls(net); ends(net);
    const set = new Map(), P = PORT, put = (x, z, y) => set.set(((z - I.z0) / 4) * I.nx + (x - I.x0) / 4, y);
    for (let z = -2260; z <= -1884; z += 4) for (let x = -420; x <= 720; x += 4) {
        const N = was(x, z); let y = N; const inside = inPort(x, z), beside = Math.max(P.x0 - x, x - P.x1, 0), front = P.face - z;
        // The basin before the quay: nine metres of water for the ship, rising to the old shore on both sides.
        if (front > -2 && !inside) { const s = beside, deep = -9.5 + Math.max(0, s - 6) * 0.34; y = Math.min(y, Math.max(deep, y - 12)); if (front < 1) y = Math.min(y, deep); }
        if (inside) { const d = Math.min(x - P.x0, P.x1 - x), back = P.back - z; y = Math.min(y, 2.2 - 0.55 * Math.max(0, Math.min(d - 9, back - 6)), 2.2); y = Math.max(y, -9.5); if (z < P.face + 14) y = Math.min(y, d > 9 ? -9.5 : -9.5 + (9 - d) * 0.8); }
        const m = nearest(main, x, z), c = nearest(old.coast, x, z), hw = main.half, walled = x > WALL.from && x < WALL.to;
        if (z > P.back - 34 && m.d < 60) {
            const end = m.q <= 0 || m.q >= main.len, road = surfaceY(x, z, m), sea = m.o < 0;
            if (m.d <= hw + 0.5 || !sea) {      // under the paving and the bank
                if (c.d > 10.5) { if (m.d <= hw + 0.5) y = Math.min(walled ? Math.min(N, 2.2 + 0.4 * Math.max(0, beside - 4)) : 99, road - 0.4); else if (between(x, z, m, c)) { y = Math.min(y, bankY(x, z, m) - Math.min(4.5, 0.6 * Math.min(m.d - hw + 2, c.d - 9.5))); if (m.d - hw < 12 && wallOn(net, m.q) > 0.05) y = Math.min(y, road - 0.8 + Math.max(0, m.d - hw - 8) * 0.8); } }
            } else if (!inside && !end) {      // the sea side: a wall by the port, elsewhere a bank
                if (walled) y = Math.min(y, 2.2 + 0.4 * Math.max(0, beside - 4)); else if (c.d > 12) { const e = Math.max(0, m.d - hw - 8), f = clamp(N, road - 0.12 - SLOPE * e, road - 0.12 + SLOPE * e); y = beside < 24 && z < P.back + 2 ? Math.min(f, 2.6 + 0.45 * Math.max(0, beside - 12)) : f; }
            }
        }
        // Round the two joins with the coast road, outside the bank: the ground under the rounded corners.
        for (const j of [by.west, by.east]) if (Math.abs(x - j.x) < 70 && Math.abs(z - j.z) < 70 && c.d > 11 && !(between(x, z, m, c))) { const e = paved(j, x, z) ? 0 : toRing(j.ring, x, z); if (e < 7 && !(walled && m.o < 0 && m.d > hw)) y = Math.min(mix(surfaceY(x, z, m) - 0.14, y, ss((e - 3) / 4)), e > 0 ? 99 : surfaceY(x, z, m) - 0.14); }
        if (Math.abs(y - N) > 1e-6) put(x, z, y);
    }
    // knoll-west lies on the terrain itself, like the island's lanes.
    for (let z = -1700; z <= -1560; z += 4) for (let x = -800; x <= -530; x += 4) {
        const m = nearest(knoll, x, z), c = nearest(old.cape, x, z), l = Math.min(nearest(old.windridge, x, z).d, nearest(old.northgate, x, z).d); if (m.d > 24 || c.d < 10.6 || hyp(x + 560, z + 1650) < 17 || m.q <= 0 && x > -560) continue; const N = was(x, z), y = laneY(x, z, m), w = (1 - ss((m.d - 7) / 13)) * ss((l - 5) / 6 + (m.d < 6 ? 1 : 0)); if (w > 0) put(x, z, mix(N, y, w));
    }
    // Knoll: the ground under the rounded corners, between the lanes.
    for (let z = -1712; z <= -1592; z += 4) for (let x = -620; x <= -496; x += 4) {
        const j = by.knoll, l = Math.min(...[knoll, old.windridge, old.northgate].map(L => nearest(L, x, z, true).d)); if (l < 5.6) continue; const e = paved(j, x, z) ? 0 : toRing(j.ring, x, z); if (e > 18) continue; const k = ((z - I.z0) / 4) * I.nx + (x - I.x0) / 4, N = set.get(k) ?? was(x, z); put(x, z, mix(lanesY(x, z) - 0.03, N, ss((e - 7) / 11)));
    }
    for (const [k, y] of set) H[k] = clamp(Math.round((y - offset) / quantum), -32768, 32767);
    land.inland = copy(INLAND); land.hills = copy(HILLS);
    // The rails of the coast road leave the mouths open.
    for (const r of before.roads) { const F = terrain.fills.get(r.id); if (!F || !/^C[0-4]–/.test(r.id)) continue; let own = null; for (const id of ['west', 'east', 'cape']) { const j = by[id], T = id === 'cape' ? old.cape : old.coast, [lo, hi] = [-1, 1].map(s => { const a = j.arms.find(k => k.L === T && k.s === s); return a.q0 + s * (a.mouth + 3); }); r.pts.forEach((p, i) => { const n = nearest(T, p[0], p[1], true); if (n.d < 1 && n.q > lo - 4 && n.q < hi + 4) { own ||= F.map(a => Float32Array.from(a)); own[0][i] = own[1][i] = -9; } }); } if (own) terrain.fills.set(r.id, own); }
    land.digMs = performance.now() - t0; return land;
}
// The paving where three lanes meet: the height of the lane one is on, between them a mean by distance.
export function lanesY(x, z) {
    const { knoll, old } = land.net; let s = 0, h = 0, best = 1e9; for (const L of [knoll, old.windridge, old.northgate]) { const n = nearest(L, x, z, true), d = Math.max(0, n.d - L.half), y = heightOn(L, n.q), w = 1 / (d * d + 0.02); best = Math.min(best, d); s += w; h += w * y; }
    const y = h / s, c = hyp(x + 560, z + 1650); return c < 16 ? mix(land.net.by.knoll.y, y, ss((c - 10) / 6)) : y;
}
const laneY = (x, z, m) => { const { knoll, old } = land.net, y = heightOn(knoll, m.q); if (m.q < knoll.len - 40) return y; const c = nearest(old.cape, x, z), t = ss((c.d - 10) / 12); return mix(heightOn(old.cape, c.q), y, t); };
// The ends of the bank: where the edge of port-main leaves the edge of the coast road.
function ends(net) {
    const { main, old } = net, S = []; for (let i = 0; i <= main.n; i++) { const a = along(main, main.s[i]), x = a.x + a.nx * main.half, z = a.z + a.nz * main.half, c = nearest(old.coast, x, z); if (c.o < 0 && c.d > 10) S.push([x, z, main.s[i]]); } net.edge = S;
    const E = []; for (let q = 0; q <= old.coast.len; q += 2) { const a = along(old.coast, q); if (a.x < S[0][0] - 40 || a.x > S.at(-1)[0] + 40) continue; const p = [a.x - a.nx * 10, a.z - a.nz * 10]; if (!E.length || p[0] > E.at(-1)[0] + 0.05) E.push(p); } net.rim = E;
}
const zOf = (P, x) => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
export const bankAt = x => { const { edge, rim } = land.net; if (x < edge[0][0] || x > edge.at(-1)[0]) return null; return [zOf(edge, x), zOf(rim, x)]; };      // z of its two sides
const between = (x, z, m, c) => m.o > 0 && c.o < 0 && c.d > 10 && m.d > land.net.main.half && x > land.net.edge[0][0] && x < land.net.edge.at(-1)[0];

export function onBank(x, z) { const { main, old, edge } = land.net; if (x <= edge[0][0] || x >= edge.at(-1)[0] || z < -2000 || z > -1900) return false; const m = nearest(main, x, z); return m.d > main.half + VERGE && between(x, z, m, nearest(old.coast, x, z)); }

// The worker works on a copy.
export const state = () => ({ old: Object.fromEntries(Object.entries(land.net.old).map(([k, L]) => [k, { P: Array.from(L.x, (x, i) => [x, L.z[i]]), y: L.y, wide: { half: L.half, line: L.line } }])), bank: land.bank, inland: land.inland, hills: land.hills, knoll: land.net.knoll.y, flags: land.flags });
export function restore(s) { const old = {}; for (const k in s.old) old[k] = line(k, s.old[k].P, s.old[k].wide, 0, s.old[k].y); land.flags = s.flags; land.bank = s.bank; land.inland = s.inland; land.hills = s.hills; land.base = () => 0; const net = land.net = build(old); heights(net); net.knoll.y.set(s.knoll); walls(net); ends(net); return land; }
export const inlandY = (x, z) => read(INLAND, land.inland, x, z), hillY = (x, z) => read(HILLS, land.hills, x, z);
// The ground round the roads as one sees it: the island is drawn in squares of 8 m, each of two triangles (../clipmap.js). null: not known here. fine: as wheels feel it.
export function landY(x, z, fine = false) {
    const h = x >= HILLS.x0 && x < HILLS.x0 + 1344 && z >= -2008 && z < -1616 ? hillY : x >= INLAND.x0 && x < INLAND.x0 + 312 && z >= -1696 && z < -1560 ? inlandY : null; if (!h) return null; if (fine) return h(x, z);
    const i = Math.floor(x / 8) * 8, j = Math.floor(z / 8) * 8, u = (x - i) / 8, v = (z - j) / 8, b = h(i + 8, j), c = h(i, j + 8); if (u + v <= 1) { const a = h(i, j); return a + u * (b - a) + v * (c - a); } return (1 - u) * c + (1 - v) * b + (u + v - 1) * h(i + 8, j + 8);
}

// ---- floors: null where the island's terrain is the ground. yRef: height of the body that asks.
export function floorAt(x, z, yRef = NaN) {
    const net = land.net; if (!net || x < -270 || x > 640 || z < PORT.face || z > -1895) return null;
    if (inPort(x, z)) return PORT.level; if (z < PORT.back - 30) return null;
    const { main, old, by } = net, m = nearest(main, x, z); if (m.d > 80) return null; const c = nearest(old.coast, x, z);
    const j = Math.abs(x - by.west.x) < 80 ? by.west : Math.abs(x - by.east.x) < 80 ? by.east : null;
    if (c.d <= 10) return c.d > 6 && c.o < 0 && (x > net.edge[0][0] - 6 && x < net.edge.at(-1)[0] + 6 || j && paved(j, x, z)) ? heightOn(old.coast, c.q) : null;      // the edge of the coast road: the terrain beside it lies low
    if (m.d <= main.half || j && paved(j, x, z)) return surfaceY(x, z, m);
    if (m.q <= 0 || m.q >= main.len) return null;
    if (between(x, z, m, c)) return m.d < main.half + VERGE ? surfaceY(x, z, m) - 0.05 : bankY(x, z, m);
    if (m.o < 0 && m.d < main.half + (x > WALL.from && x < WALL.to ? 0.45 : VERGE)) return surfaceY(x, z, m) - 0.03; return null;
}
export const surfaceAt = (x, z) => floorAt(x, z), walled = x => x > WALL.from && x < WALL.to;
export const withTown = heightAt => (x, z) => floorAt(x, z) ?? heightAt(x, z);

// ---- the sea
// No water under the paving; a swimmer or a car before the quay is over the dredged bed.
export function joinWater(water, look) { improveSea(water, look); const sea = water.waterAt; water.waterAt = (x, z, out) => inPort(x, z) ? null : sea(x, z, out); }
// The quay reaches a few metres farther out than the island did: bodies may be in the water round it.
export const hold = (body, offshore) => { const p = body.position; return p.x > PORT.x0 - 130 && p.x < PORT.x1 + 130 && p.z < -1990 && p.z > PORT.face - 130 && offshore(p.x, p.z) < 165; };
// Where a towed car goes: the quiet end of the quay nearest to it, on the road through the port.
export function landing(x, z) { if (!land.net || x < PORT.x0 - 60 || x > PORT.x1 + 60 || z > PORT.back || z < PORT.face - 170) return null; const { yard } = land.net, n = nearest(yard, clamp(x, 40, 330), -2058, true), a = along(yard, n.q); return { x: a.x + a.nx * 1.9, z: a.z + a.nz * 1.9, y: PORT.level, yaw: Math.atan2(a.tx, a.tz) }; }

// ---- the small map
export function mapLayer() {
    const { main, yard, knoll } = land.net, line = L => { const out = []; for (let i = 0; i < L.n; i += 4) out.push([L.x[i], L.z[i]]); out.push([L.x[L.n], L.z[L.n]]); return out; }, { x0, x1, face, back } = PORT, box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
    return { areas: [[box(x0, x1, face, back), 'rgb(150,146,138)'], [box(x0 + 9, x1 - 9, -2042, -2005), 'rgb(172,104,74)'], [[[24, -2118], [262, -2118], [274, -2104], [262, -2089], [24, -2089]], 'rgb(44,66,92)']], roads: [['lane', line(knoll)], ['coast', line(main)], ['coast', line(yard)]] };
}
export { MAIN_Z };
