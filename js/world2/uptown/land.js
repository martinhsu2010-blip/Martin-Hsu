// T-050 stage 2 (?uptown=1, with ?grow=1): the uptown quarter on the mountain foot west of the old town, the vineyards with
// the villa road above it and the brook park between it and downtown. What World 2 needs before any of it is built: the
// ground, the streets, the terrain under them, names, fast travel. Pure numbers, no THREE, no DOM.
//
// The quarter is another part of the same city: ../oldtown plans and builds it too, in a worker of its own, with the
// streets, squares and ground of this file (TOWN of ../oldtown/land.js). The points of the plan are in map.js, the
// levels of the ground in data.js (written by tools/world2/uptown_bake.mjs).
//
//   base(x, z)     the ground without its bridges            ground(x, z)   with them: the level of the pavement
//   inside(x, z)   metres inside the outline of the town     covers(x, z)   metres inside all the land laid here
import { GRID as WORLD } from '../grid.js';
import { fromText } from '../resort/codec.js';
import { STREETS as OLD, KERB, curve, weave, paver, spans, lineGap, smooth } from '../oldtown/land.js';
import { LINES, OPEN, JOINED, STUBS, MINSTER, BROOK, BRIDGES as SPANS, REGION, ESTATE, HILL, lip, inGateway } from './map.js';
import { GRID, LEVELS, PROFILES, FLOW } from './data.js';

export { KERB, MINSTER, JOINED, HILL };
export const FILES = ['map', 'data', 'land', 'town', 'open', 'build', 'minster', 'worker', 'index', 'people', 'plants', 'estate'].map(f => 'uptown/' + f + '.js').concat('resort/codec.js');
export const EDGE = { west: -806, east: -548, north: 500, south: 1304 };
const TYPE = { street: [4, 8.5], lane: [3.5, 5.4] }, hyp = Math.hypot;
const street = ([id, kind, pts, o]) => ({ id, kind, h: o.h || TYPE[kind][0], b: o.b || TYPE[kind][1], pts: pts.map(p => p.slice()), loop: !!o.loop, name: o.name || null, g: o.g || 0.085 });

// ---- streets
export const STREETS = LINES.map(street), ROADS = OPEN.map(street), OUT = STUBS.map(street), ALL = [...STREETS, ...ROADS, ...OUT];
weave(ALL);
export const BY = Object.fromEntries(ALL.map(s => [s.id, s]));
// At x -548 the two halves of a street meet: both end along that line.
export function meet(s, e, x = EDGE.east) { const i = e ? s.line.length - 1 : 0; if (Math.abs(s.line[i][0] - x) > 0.01) return; const n = s.n[i]; s.n[i] = [0, 1 / n[1]]; }
for (const s of [BY['quay-west'], BY.westgate]) meet(s, 0); for (const s of OUT) meet(s, 1);
// Where along a street is the point nearest to (x, z)? [metres from its start, metres beside it]
export function along(s, x, z) {
    let best = [0, Infinity]; const n = s.line.length;
    for (let i = 0; i < spans(s); i++) { const a = s.line[i], b = s.line[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; if (l2 < 1e-9) continue; const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = hyp(x - a[0] - t * dx, z - a[1] - t * dz); if (d < best[1]) best = [s.s[i] + Math.sqrt(l2) * t, d]; }
    return best;
}
const pave = paver(); pave.pave(ALL);
export const onRoad = pave.onRoad;

// ---- the levels of data.js: a surface through nodes 4 m apart, its slope without steps
const N = fromText(LEVELS), { x0: X0, z0: Z0, step: S, nx: NX, nz: NZ, unit: U } = GRID;
const w0 = t => ((2 - t) * t - 1) * t / 2, w1 = t => ((3 * t - 5) * t * t + 2) / 2, w2 = t => ((4 - 3 * t) * t + 1) * t / 2, w3 = t => (t - 1) * t * t / 2;
export function plain(x, z) {
    const u = Math.min(NX - 2.001, Math.max(1, (x - X0) / S)), v = Math.min(NZ - 2.001, Math.max(1, (z - Z0) / S)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = w0(f), b = w1(f), c = w2(f), d = w3(f); let k = (j - 1) * NX + i - 1;
    const r0 = a * N[k] + b * N[k + 1] + c * N[k + 2] + d * N[k + 3], r1 = a * N[k += NX] + b * N[k + 1] + c * N[k + 2] + d * N[k + 3], r2 = a * N[k += NX] + b * N[k + 1] + c * N[k + 2] + d * N[k + 3], r3 = a * N[k += NX] + b * N[k + 1] + c * N[k + 2] + d * N[k + 3];
    return (w0(g) * r0 + w1(g) * r1 + w2(g) * r2 + w3(g) * r3) / U;
}
// ---- bridges: the street between s0 and s1 is a deck of the width `wide` on each side
const BENCH = {}; for (const s of ALL) BENCH[s.id] = ROADS.includes(s) ? s.h + 1.6 : s.b + 0.5;
export const BRIDGES = SPANS.map(b => { if (b.a) return { ...b, street: null, s0: 0, s1: hyp(b.b[0] - b.a[0], b.b[1] - b.a[1]) }; const s = BY[b.street], [m] = along(s, b.x, b.z); return { ...b, street: s, s0: m - b.half, s1: m + b.half, wide: s.h + 1.9,
    // Near its ends no land is drawn under it: it would come through the carriageway.
    shut: (t, i) => [t.line[i], t.line[i + 1]].some(p => base(p[0], p[1]) > levelAt(t.id, along(t, p[0], p[1])[0]) - 0.7) }; });
const at = (s, q) => { const S = s.s; let i = 1; while (i < S.length - 1 && S[i] < q) i++; const j = i % s.line.length, t = (q - S[i - 1]) / (S[i] - S[i - 1]), a = s.line[i - 1], b = s.line[j], p = s.n[i - 1], r = s.n[j], nx = p[0] + (r[0] - p[0]) * t, nz = p[1] + (r[1] - p[1]) * t, l = hyp(nx, nz); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, nx / l, nz / l]; };
export { at as walk };

// A street has a sample where its bridge begins and one where it ends.
for (const b of BRIDGES) if (b.street) for (const q of [b.s0, b.s1]) { const s = b.street, [x, z, nx, nz] = at(s, q); let i = 1; while (s.s[i] < q) i++; s.line.splice(i, 0, [x, z]); s.n.splice(i, 0, [nx, nz]); s.w.splice(i, 0, s.h); s.s.splice(i, 0, q); }
const onSpan = (b, q) => { if (b.street) return at(b.street, q); const t = q / b.s1, dx = (b.b[0] - b.a[0]) / b.s1, dz = (b.b[1] - b.a[1]) / b.s1; return [b.a[0] + (b.b[0] - b.a[0]) * t, b.a[1] + (b.b[1] - b.a[1]) * t, -dz, dx]; };
for (const b of BRIDGES) { b.path = Array.from({ length: Math.ceil((b.s1 - b.s0) / 3) + 1 }, (_, i) => { const q = b.s0 + (b.s1 - b.s0) * i / Math.ceil((b.s1 - b.s0) / 3); return [...onSpan(b, q), q]; }); b.box = [Math.min(...b.path.map(p => p[0])) - 9, Math.max(...b.path.map(p => p[0])) + 9, Math.min(...b.path.map(p => p[1])) - 9, Math.max(...b.path.map(p => p[1])) + 9]; }
// ---- the levels along the streets, in squares of 16 m: pieces of about 3 m [x, z, dx, dz, 1 / l2, level, rise, reach]
const CELL = 16, bins = new Map(), key = (x, z) => Math.floor((x + 2048) / CELL) * 4096 + Math.floor((z + 2048) / CELL), level = {};
for (const [id, , pts, o] of [...LINES, ...OPEN]) {
    const line = curve(pts, o.loop, 3), Y = fromText(PROFILES[id]), s = BY[id], reach = BENCH[id], n = line.length; let q = 0; level[id] = { q: [0], y: Array.from(Y, v => v / U) };
    for (let i = 1; i < n + (o.loop ? 1 : 0); i++) {
        const a = line[i - 1], b = line[i % n], dx = b[0] - a[0], dz = b[1] - a[1], l = hyp(dx, dz), own = BRIDGES.filter(b => b.street === s); q += l; level[id].q.push(q);
        const e = [a[0], a[1], dx, dz, 1 / (l * l), Y[i - 1] / U, (Y[i % n] - Y[i - 1]) / U, reach]; if (own.some(k => { const [m] = along(s, ...a), [o] = along(s, ...b); return m > k.s0 && o < k.s1; })) continue;
        const R = reach + 5; for (let x = Math.floor((Math.min(a[0], b[0]) - R + 2048) / CELL); x <= (Math.max(a[0], b[0]) + R + 2048) / CELL; x++) for (let z = Math.floor((Math.min(a[1], b[1]) - R + 2048) / CELL); z <= (Math.max(a[1], b[1]) + R + 2048) / CELL; z++) { const k = x * 4096 + z; let c = bins.get(k); if (!c) bins.set(k, c = []); c.push(e); }
    }
}
if (level.minster) level.minster.y.push(level.minster.y[0]);
// Level of the middle of a street at a place on it.
export function levelAt(id, q) { const { q: Q, y } = level[id], n = BY[id].length / Q.at(-1); q /= n; let i = 1; while (i < Q.length - 1 && Q[i] < q) i++; return y[i - 1] + (y[i] - y[i - 1]) * Math.min(1, Math.max(0, (q - Q[i - 1]) / (Q[i] - Q[i - 1]))); }

// ---- the brook: x, z, half width, level
const water = fromText(FLOW), brookLine = curve(BROOK.map(p => [p[0], p[1]]), false, 4), run = [0]; for (let i = 1; i < brookLine.length; i++) run.push(run[i - 1] + hyp(brookLine[i][0] - brookLine[i - 1][0], brookLine[i][1] - brookLine[i - 1][1]));
export const brook = brookLine.map((p, i) => { let k = 0, d = 1e9; BROOK.forEach((b, j) => { const e = hyp(b[0] - p[0], b[1] - p[1]); if (e < d) { d = e; k = j; } }); const o = BROOK[Math.min(BROOK.length - 1, Math.max(0, k + (p[0] > BROOK[k][0] ? 1 : -1)))], t = Math.min(1, d / (hyp(o[0] - BROOK[k][0], o[1] - BROOK[k][1]) || 1)); return [p[0], p[1], BROOK[k][2] + (o[2] - BROOK[k][2]) * t, water[i] / U, run[i]]; });
const FLOWS = [Math.min(...brook.map(p => p[0])) - 12, Math.max(...brook.map(p => p[0])) + 12, Math.min(...brook.map(p => p[1])) - 12, Math.max(...brook.map(p => p[1])) + 12], near = [0, 0, 0, 0, 0];
// Into `near`: metres from the middle, half width, level, direction.
function toBrook(x, z) {
    if (x < FLOWS[0] || x > FLOWS[1] || z < FLOWS[2] || z > FLOWS[3]) return null;
    let d = 1e9;
    for (let i = 1; i < brook.length; i++) { const a = brook[i - 1], b = brook[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), e = hyp(x - a[0] - t * dx, z - a[1] - t * dz); if (e < d) { d = e; near[0] = e; near[1] = a[2] + (b[2] - a[2]) * t; near[2] = a[3] + (b[3] - a[3]) * t; const l = Math.sqrt(l2); near[3] = dx / l; near[4] = dz / l; } }
    return near;
}

// ---- the ground
// The estate stands on a level platform behind walls; its drive climbs to it. Metres into it: [u, v] in the axes of the platform.
const EC = Math.cos(ESTATE.ry), ES = Math.sin(ESTATE.ry);
export const toEstate = (x, z) => [(x - ESTATE.x) * EC - (z - ESTATE.z) * ES, (x - ESTATE.x) * ES + (z - ESTATE.z) * EC];
export function inEstate(x, z, r = 0) { const dx = x - ESTATE.x, dz = z - ESTATE.z; if (dx * dx + dz * dz > 1600) return false; const u = dx * EC - dz * ES, v = dx * ES + dz * EC, { hu, hv, gate: [a, b], drive } = ESTATE; return Math.abs(u) < hu + 0.02 + r && Math.abs(v) < hv + 0.02 + r || u > a - r && u < b + r && v < 0 && v > -hv - drive - r; }
export function base(x, z) {
    const y = land(x, z); if (!inEstate(x, z)) return y;
    const v = (x - ESTATE.x) * ES + (z - ESTATE.z) * EC, t = Math.min(1, Math.max(0, (-ESTATE.hv - v) / ESTATE.drive)); return ESTATE.level + (y - ESTATE.level) * t;
}
function land(x, z) {
    let y = plain(x, z); if (HILL && x < -880 && z > 950 && z < 1090) y = Math.min(y, lip(x, z)); const list = bins.get(key(x, z));
    if (list) {
        let sum = 0, all = 0, most = 0;
        for (let i = 0; i < list.length; i++) {
            const e = list[i], u = x - e[0], v = z - e[1], t = Math.min(1, Math.max(0, (u * e[2] + v * e[3]) * e[4])), a = u - t * e[2], b = v - t * e[3], d2 = a * a + b * b, r = e[7] + 4.5; if (d2 > r * r) continue;
            const d = Math.sqrt(d2), k = d <= e[7] ? 1 : 1 - smooth(e[7], r, d), g = k * k / (0.02 + d2 * d2); if (k > most) most = k; sum += g * (e[5] + e[6] * t); all += g;
        }
        if (most > 0) y += (sum / all - y) * most;
    }
    const b = toBrook(x, z); if (b) { const [d, w, l] = b; if (d < w + 5) { const bed = l - 0.5 * Math.max(0, 1 - (d / w) ** 2) + 0.4 * smooth(w - 0.2, w + 1.2, d); y = d <= w + 1.2 ? Math.min(y, bed) : Math.min(y, bed + (d - w - 1.2) * 0.9 + 0); } }
    return y;
}
// The deck of a bridge at a place: [bridge, metres along the street, metres beside its middle] or null.
const hit = [null, 0, 0];
export function bridgeAt(x, z, m = 0) {
    for (const b of BRIDGES) {
        if (x < b.box[0] || x > b.box[1] || z < b.box[2] || z > b.box[3]) continue;
        const P = b.path, A = P[0], B = P[1], Y = P.at(-2), Z = P.at(-1); let d = 1e9;
        // The deck ends square across the street.
        if ((x - A[0]) * (B[0] - A[0]) + (z - A[1]) * (B[1] - A[1]) < 0 || (x - Z[0]) * (Z[0] - Y[0]) + (z - Z[1]) * (Z[1] - Y[1]) > 0) continue;
        for (let i = 1; i < P.length; i++) {
            const p = P[i - 1], q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz, t = ((x - p[0]) * dx + (z - p[1]) * dz) / l2;
            const c = Math.min(1, Math.max(0, t)), e = hyp(x - p[0] - c * dx, z - p[1] - c * dz);
            if (e < d) { d = e; hit[1] = p[4] + (q[4] - p[4]) * c; hit[2] = Math.sign((x - p[0]) * -dz + (z - p[1]) * dx) * e; }
        }
        if (d <= b.wide + m) { hit[0] = b; return hit; }
    }
    return null;
}
// Level of the deck, q metres along the street.
export function deck(b, q) { if (b.street) return levelAt(b.street.id, q); const e = b.ends ||= [base(...b.a), base(...b.b)], t = q / b.s1; return e[0] + (e[1] - e[0]) * t + b.rise * 4 * t * (1 - t); }
export function ground(x, z) { const b = bridgeAt(x, z); return b ? deck(b[0], b[1]) : base(x, z); }

// ---- outlines as distances (positive inside), sampled once every 2 m
function outline(P, box) {
    const [x0, x1, z0, z1] = box, nx = Math.ceil((x1 - x0) / 2) + 1, nz = Math.ceil((z1 - z0) / 2) + 1, D = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + 2 * i, z = z0 + 2 * j; let d = 1e9, c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, (x - p[0] - t * dx) ** 2 + (z - p[1] - t * dz) ** 2); if ((p[1] > z) !== (q[1] > z) && x < dx * (z - p[1]) / dz + p[0]) c = !c; } D[j * nx + i] = c ? Math.sqrt(d) : -Math.sqrt(d); }
    return (x, z) => { const u = (x - x0) / 2, v = (z - z0) / 2, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return -30; const f = u - i, g = v - j, k = j * nx + i; return (D[k] * (1 - f) + D[k + 1] * f) * (1 - g) + (D[k + nx] * (1 - f) + D[k + nx + 1] * f) * g; };
}
const beside = (s, d, from = 0, to = 1e9) => s.line.map((p, i) => s.s[i] >= from && s.s[i] <= to ? [p[0] + s.n[i][0] * d, p[1] + s.n[i][1] * d] : null).filter(Boolean);
// The town: from the quay street round the outer side of the upper ring and the parade to the old town.
export const TOWN_EDGE = [[-548, 572], ...beside(BY['quay-west'], 8.3, 14).map(p => p), [-678, 519], ...beside(BY['ring-out'], 8.2, 14, along(BY['ring-out'], -764, 1120)[0] - 6), ...beside(BY['south-parade'], 8.2, 12, BY['south-parade'].length - 30), [-600, 1300], [-548, 1300]];
let town = null, region = null;
export const inside = (x, z) => { const d = (town ||= outline(TOWN_EDGE, [-812, -532, 496, 1316]))(x, z); return Math.min(d, EDGE.east - x); };
const park = BY['park-street'], NORTH = park.line.map((p, i) => [p, park.n[i], park.s[i]]).filter(q => q[2] <= BRIDGES[0].s0 + 0.01);
{ const e = at(park, BRIDGES[0].s0); if (NORTH.at(-1)[2] < BRIDGES[0].s0 - 0.1) NORTH.push([[e[0], e[1]], [e[2], e[3]], BRIDGES[0].s0]); }
const STRIP = [...NORTH.map(([p, n]) => [p[0] + n[0] * 13, p[1] + n[1] * 13]), ...NORTH.slice().reverse().map(([p, n]) => [p[0] - n[0] * 13, p[1] - n[1] * 13])];
export const OUTLINES = [REGION, STRIP];
let strip = null;
export const covers = (x, z) => z < 372 ? (strip ||= outline(STRIP, [-740, -570, 180, 380]))(x, z) : Math.min((region ||= outline(REGION, [-934, -532, 380, 1316]))(x, z), EDGE.east - x);

// ---- what one stands on
export const BOX = [-934, EDGE.east, 200, 1306];
export function floorAt(x, z, y) {
    if (x > EDGE.east || x < BOX[0] || z < BOX[2] || z > EDGE.south) return null;
    const b = bridgeAt(x, z);
    if (b) { const top = deck(b[0], b[1]); if (!(y < top - 1.9)) return b[0].street && Math.abs(b[2]) < b[0].street.h ? top - KERB : top; return covers(x, z) > 0 ? base(x, z) : null; }
    if (covers(x, z) < 0) return null;
    if (HILL && inGateway(x, z)) return null;
    const h = base(x, z); return onRoad(x, z) ? h - KERB : h;
}
const POOL = { level: 0, depth: 0, flow: [0, 0], kind: 'river' };
let basins = [];
export const setBasins = list => { basins = list || []; };
export function waterAt(x, z, out) {
    if (x > EDGE.east || x < BOX[0] || z < 380 || z > EDGE.south) return null;
    const o = out || POOL; if (!o.flow) o.flow = [0, 0];
    const b = toBrook(x, z); if (b && b[0] < b[1] && covers(x, z) > -2) { const bed = base(x, z); if (bed < b[2] - 0.02) { o.level = b[2]; o.depth = b[2] - bed; o.kind = 'river'; o.flow[0] = b[3]; o.flow[1] = b[4]; return o; } }
    for (const f of basins) if ((x - f.x) ** 2 + (z - f.z) ** 2 < f.r * f.r) { o.level = f.level; o.depth = f.depth; o.kind = 'pool'; o.flow[0] = o.flow[1] = 0; return o; }
    return null;
}

// ---- the terrain keeps below all of this. It is drawn from every second node (../clipmap.js), farther away from fewer: where
// the ground is steep it goes deeper.
export function dig(terrain) {
    const { heights: H, quantum, offset } = terrain, { x0, z0, step, nx } = WORLD, node = (x, z) => (z - z0) / step * nx + (x - x0) / step, set = new Map();
    const low = (x, z) => { let y = 1e9; for (const [u, v] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [4, 4], [-4, 4], [4, -4], [-4, -4]]) if (covers(x + u, z + v) > -1) y = Math.min(y, base(x + u, z + v)); return y; };
    for (let z = 192; z <= 1312; z += step) for (let x = -936; x <= EDGE.east + 4; x += step) {
        const d = x > EDGE.east ? (z > 566 ? 1 : -1) : covers(x, z); if (d < 0) continue;
        const k = node(x, z), h = offset + quantum * H[k], y = low(Math.min(x, EDGE.east - 0.5), z) - 0.6;
        // At its edge the land outside goes on: only what would stick through is taken away there. The bed of the river stays as it is.
        set.set(k, Math.max(-32768, Math.floor(((d < 3 && x < EDGE.east - 6 || z < 426 && x > -760) && y > h - 0.4 ? h : y) - offset) / quantum | 0));
    }
    for (const [k, v] of set) H[k] = v;
}

// ---- names on the HUD and in the travel menu, English and Chinese.
export const NAMES = { quarter: ['Uptown', '上城區'], square: ['Minster Square', '大教堂廣場'], vineyards: ['Hillside Vineyards', '山坡葡萄園'], estate: ['Domaine Montclair', '蒙克萊酒莊'], park: ['Brook Park', '河谷公園'] };
const say = n => n[globalThis.document?.documentElement.lang === 'en' ? 0 : 1];
export const nameOf = id => say(NAMES[id]);
let last = null;
export function districtAt(x, z) {
    if (x > EDGE.east || x < BOX[0] || z < 212 || z > EDGE.south || covers(x, z) < 0 && !bridgeAt(x, z)) return last = null;
    if (hyp(x - MINSTER.x, z - MINSTER.z) < MINSTER.back) return last = nameOf('square');
    if (inEstate(x, z)) return last = nameOf('estate');
    // On a street its name; through a junction the one a player came along.
    const on = ALL.filter(s => s.name && lineGap(s, x, z) < s.h + 1.5).map(s => say(s.name));
    if (on.length) return last = on.includes(last) ? last : on[0];
    return last = nameOf(inside(x, z) > 0 ? 'quarter' : z < 620 ? 'park' : 'vineyards');
}
const ICON = '\u26EA';
export const SPAWN = [MINSTER.x + 12, MINSTER.z + 14];
export function travel(list) {
    list.push({ id: 'MINSTER', get label() { return nameOf('square'); }, x: SPAWN[0], z: SPAWN[1], h: Math.PI / 2, icon: ICON });
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    const name = () => { const text = nameOf('square'), title = document.getElementById('wm-sel-name'); for (const el of [document.querySelector('[data-map-location="MINSTER"]'), document.getElementById('wm-sel-icon')?.textContent === ICON ? title : null]) if (el && el.textContent !== text) el.textContent = text; }, watch = new MutationObserver(name);
    for (const id of ['wm-chips', 'wm-panel']) { const el = document.getElementById(id); if (el) watch.observe(el, { childList: true, subtree: true, characterData: true }); }
}

// The lanes that go on into the old town, as pieces for join() of ../oldtown/land.js; both halves of a street meet at x -548.
export function joints() { const own = JOINED.map(street), list = weave(own, [...OLD, ...own]); for (const s of list) { meet(s, 0); s.w[0] = s.h; } return list; }
// Loose trees and benches of downtown's outskirts give way.
export const keepClear = before => Object.assign((kind, x, z) => before(kind, x, z) || covers(x, z) > -3 || !!bridgeAt(x, z, 2), { everywhere: true });
