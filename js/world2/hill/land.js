// T-057 (?hill=1): what World 2 needs of the southwest mountain before anything of it is drawn: the ground reshaped so that the
// road lies on it, the floors wheels and feet use, the stream. Pure numbers, no three.js.
//
// One height field H on the 4 m grid of the island. Where the road stands above or below the old slope the difference is spread
// over the mountain (a membrane pinned to the road), so there are no dams or trenches: the slope itself passes under the road.
// Where the mountain draws its ground (`mask` > 0) the island's terrain lies below it.
import { WAYS } from './line.js';
import { noise } from '../forest/random.js';
import { DRIVES, CASTLE as PLACE, castleFloor, crag, outside, PLAZAS, TERRACE, CABLE, toCable, ropeAt, ringOut, plazaEdge } from './summit.js';

export const FILES = ['data', 'line', 'summit', 'masonry', 'castle', 'cable', 'ride', 'walls', 'land', 'plan', 'shapes', 'ground', 'paint', 'trees', 'material', 'jobs', 'worker', 'water', 'index'].map(f => 'hill/' + f + '.js').concat('forest/random.js', 'tokyo/arena.js', 'resort/codec.js', 'forest/trees.js', 'forest/paint.js', 'cbd/material.js', 'bay/material.js');
export const BOX = [-1620, 324, -724, 1412], S = 4, G = { x0: BOX[0], z0: BOX[1], step: S, nx: (BOX[2] - BOX[0]) / S + 1, nz: (BOX[3] - BOX[1]) / S + 1 };
export const HALF = 5, VERGE = 2.2, BANK = 3.6, KERB = 1.2;      // half the carriageway; stone shoulder and grass beside it; the slope to the ground; width of the shoulder
export const REGION = [[-1614, 404], [-1216, 404], [-1216, 336], [-1060, 336], [-930, 372], [-862, 412], [-848, 440], [-856, 492], [-842, 550], [-803, 592], [-769, 625], [-765, 698], [-798, 765], [-843, 846], [-891, 937], [-918, 1008], [-920, 1040], [-921.5, 1090], [-918, 1160], [-926, 1230], [-1040, 1334], [-1112, 1352], [-1230, 1262], [-1400, 1250], [-1540, 1210], [-1614, 1090]];
export const CASTLE = PLACE;
export const SPRING = [[-1322, 1008], [-1331, 1036], [-1326, 1064], [-1333, 1092], [-1337, 1120], [-1343, 1142], [-1346, 1160], [-1348, 1174]], BED = 2.6;      // the stream from its spring to the lip of the cliff; half its bed
const hyp = Math.hypot;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const inRing = (P, x, z) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b]; if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
export const toRing = (P, x, z) => { let d = 1e9; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b], u = q[0] - p[0], v = q[1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, (x - p[0] - t * u) ** 2 + (z - p[1] - t * v) ** 2); } return Math.sqrt(d); };

// ---- the road: rows of a line with their directions. n points to the right of the way (x, z) -> (-tz, tx).
function build(id, P, i) {
    const n = P.length - 1, loop = id === 'loop', r = { id, i, n, loop, x: new Float32Array(n + 1), z: new Float32Array(n + 1), y: new Float32Array(n + 1), tx: new Float32Array(n + 1), tz: new Float32Array(n + 1), s: new Float32Array(n + 1), len: 0, spans: [], bays: [], cuts: [] };
    P.forEach((p, k) => { r.x[k] = p[0]; r.z[k] = p[1]; r.y[k] = p[2]; if (k) r.s[k] = r.s[k - 1] + hyp(p[0] - P[k - 1][0], p[1] - P[k - 1][1]); }); r.len = r.s[n];
    for (let k = 0; k <= n; k++) { const a = loop && k === 0 ? n - 1 : Math.max(0, k - 1), b = loop && k === n ? 1 : Math.min(n, k + 1), u = r.x[b] - r.x[a], v = r.z[b] - r.z[a], l = hyp(u, v); r.tx[k] = u / l; r.tz[k] = v / l; }
    return r;
}
export const roads = Object.entries({ ...WAYS, ...DRIVES }).map(([id, P], i) => build(id, P, i)), ROAD = Object.fromEntries(roads.map(r => [r.id, r]));
const row = (r, q) => { let a = 0, b = r.n; q = clamp(q, 0, r.len); while (b - a > 1) { const m = a + b >> 1; if (r.s[m] <= q) a = m; else b = m; } return a; };
export const heightOn = (r, q) => { const i = row(r, q); return r.y[i] + (r.y[i + 1] - r.y[i]) * clamp((q - r.s[i]) / (r.s[i + 1] - r.s[i]), 0, 1); };
export function along(r, q) { const i = row(r, q), f = clamp((q - r.s[i]) / (r.s[i + 1] - r.s[i]), 0, 1); let tx = mix(r.tx[i], r.tx[i + 1], f), tz = mix(r.tz[i], r.tz[i + 1], f); const l = hyp(tx, tz); tx /= l; tz /= l; return { x: mix(r.x[i], r.x[i + 1], f), z: mix(r.z[i], r.z[i + 1], f), y: mix(r.y[i], r.y[i + 1], f), tx, tz, nx: -tz, nz: tx, g: (r.y[i + 1] - r.y[i]) / (r.s[i + 1] - r.s[i]) }; }
// Pieces of all roads by squares of 16 m, as far as anything of the road reaches.
const C = 16, CX = Math.ceil((BOX[2] - BOX[0]) / C), CZ = Math.ceil((BOX[3] - BOX[1]) / C), bins = Array.from({ length: CX * CZ }, () => []), REACH = 26;
for (const r of roads) for (let i = 0; i < r.n; i++) for (let a = Math.max(0, Math.floor((Math.min(r.x[i], r.x[i + 1]) - REACH - BOX[0]) / C)); a <= Math.min(CX - 1, (Math.max(r.x[i], r.x[i + 1]) + REACH - BOX[0]) / C); a++) for (let b = Math.max(0, Math.floor((Math.min(r.z[i], r.z[i + 1]) - REACH - BOX[1]) / C)); b <= Math.min(CZ - 1, (Math.max(r.z[i], r.z[i + 1]) + REACH - BOX[1]) / C); b++) bins[b * CX + a].push(r.i << 16 | i);
const NONE = [], binAt = (x, z) => { const a = Math.floor((x - BOX[0]) / C), b = Math.floor((z - BOX[1]) / C); return a < 0 || b < 0 || a >= CX || b >= CZ ? NONE : bins[b * CX + a]; };
// Into `hits`: for each road near a point the nearest place on it: d metres away, q along, o to the side (+: right). Kept between calls.
export const hits = roads.map(r => ({ r, d: 1e9, q: 0, o: 0, i: 0 }));
export function near(x, z) {
    for (const h of hits) h.d = 1e9; const L = binAt(x, z);
    for (let k = 0; k < L.length; k++) { const h = hits[L[k] >> 16], r = h.r, i = L[k] & 0xffff, u = r.x[i + 1] - r.x[i], v = r.z[i + 1] - r.z[i], a = x - r.x[i], b = z - r.z[i], t = clamp((a * u + b * v) / (u * u + v * v), 0, 1), e = a - t * u, f = b - t * v, d = e * e + f * f; if (d < h.d) { h.d = d; h.i = i; h.q = r.s[i] + t * (r.s[i + 1] - r.s[i]); h.o = u * b - v * a > 0 ? 1 : -1; } }
    for (const h of hits) if (h.d < 1e9) { h.d = Math.sqrt(h.d); h.o *= h.d; } return hits;
}
export function nearestOn(r, x, z) { let b = 1e9, q = 0; for (let i = 0; i < r.n; i++) { const u = r.x[i + 1] - r.x[i], v = r.z[i + 1] - r.z[i], t = clamp(((x - r.x[i]) * u + (z - r.z[i]) * v) / (u * u + v * v), 0, 1), d = (x - r.x[i] - t * u) ** 2 + (z - r.z[i] - t * v) ** 2; if (d < b) { b = d; q = r.s[i] + t * (r.s[i + 1] - r.s[i]); } } return [q, Math.sqrt(b)]; }

// ---- what is special along the way
// Where a road comes to the loop: q of the loop, the end of the road, its way out. The paving opens in a round corner.
const CORNER = 9;
export const JOINS = [['up', 1], ['down', 0], ['ascent', 0], ['descent', 1]].map(([id, end]) => { const r = ROAD[id], k = end ? r.n : 0, [q] = nearestOn(ROAD.loop, r.x[k], r.z[k]), a = along(ROAD.loop, q), side = Math.sign((r.tx[k] * a.nx + r.tz[k] * a.nz) * (end ? -1 : 1)); return { r, end, q, side }; });
for (const j of JOINS) for (const c of [0, ROAD.loop.len]) ROAD.loop.cuts.push([j.side, j.q + c - HALF - CORNER, j.q + c + HALF + CORNER], [j.side, j.q - c - HALF - CORNER, j.q - c + HALF + CORNER]);
// Places to stop and look, on the outer side of a bend: [road, near which point, name].
export const LOOKOUTS = [['up', -893, 588, ['North Lookout', '北望觀景台']], ['up', -1459, 655, ['Harbour Lookout', '海港觀景台']], ['up', -1444, 836, ['Cliff Lookout', '斷崖觀景台']]].map(([id, x, z, name]) => { const r = ROAD[id], [q] = nearestOn(r, x, z), a = along(r, q - 8), b = along(r, q + 8), side = a.tx * b.tz - a.tz * b.tx > 0 ? -1 : 1; r.bays.push({ q, side, long: 25, deep: 12.5 }); const m = along(r, q); return { r, q, side, name, x: m.x + m.nx * side * (HALF + 6), z: m.z + m.nz * side * (HALF + 6), a: Math.atan2(m.nx * side, m.nz * side) }; });
// Bays before the stations of the cable car: one stops there beside the way and drives on.
for (const [id, x, z, long, deep] of [['up', -1305.5, 418.5, 13, 5.5], ['loop', -1406, 950, 19, 5]]) { const r = ROAD[id], [q] = nearestOn(r, x, z), a = along(r, q); r.bays.push({ q, side: (x - a.x) * a.nx + (z - a.z) * a.nz > 0 ? 1 : -1, long, deep }); }
// Metres of paving beyond the carriageway on one side (-1, 1).
export function extra(r, q, side) {
    let w = 0; for (const b of r.bays) if (b.side === side) { const t = (q - b.q) / b.long; if (t > -1 && t < 1) { const c = 1 - t * t; w = Math.max(w, b.deep * c * (0.35 + 0.65 * c)); } }
    for (const j of JOINS) if (j.r === r) { const s = (j.end ? r.len - q : q) - HALF; if (s < CORNER) { const c = CORNER - Math.max(0, s); w = Math.max(w, CORNER - Math.sqrt(CORNER * CORNER - c * c)); } }
    return w;
}
// The two gates, where the road comes from the cliff town and where it leaves for the vineyards: the asphalt gives way to setts `setts` metres
// before the town's own street begins, the carriageway and its shoulder narrow to that street, and two pillars stand at its sides.
export const GATES = [{ r: ROAD.up, end: 0, half: 4.55, long: 24, setts: 10, kind: 1 }, { r: ROAD.down, end: 1, half: 4.2, long: 45, setts: 7, kind: 2, fall: 0.02 }], CURB = 0.45;      // CURB: width of the shoulder there
export const gateAt = (r, q) => { for (const g of GATES) if (g.r === r) { const d = g.end ? r.len - q : q; if (d < 48) return [g, d]; } return null; };
// Half the carriageway, the width of its stone shoulder.
export const halfAt = (r, q) => { const a = gateAt(r, q); return a ? mix(a[0].half, HALF, ss(a[1] / a[0].long)) : HALF; }, kerbAt = (r, q) => { const a = gateAt(r, q); return a ? mix(CURB, KERB, ss(a[1] / 24)) : KERB; };
export const edgeAt = (r, q, side) => halfAt(r, q) + extra(r, q, side);
const CASTLE_END = { ascent: 1, descent: 0 };
export const atWalls = (r, q) => r.id in CASTLE_END ? CASTLE_END[r.id] ? r.len - q : q : 1e9;      // metres to where a drive meets the walls of the castle
export const cutAt = (r, q, side) => { for (const c of r.cuts) if (c[0] === side && q > c[1] && q < c[2]) return true; return false; };
// Spans: between them the road is a deck and the ground below goes its own way.
const span = (id, a, b, kind) => { const r = ROAD[id], s = { r, kind, a: nearestOn(r, ...a)[0], b: nearestOn(r, ...b)[0], y: 0 }; if (s.a > s.b) [s.a, s.b] = [s.b, s.a]; r.spans.push(s); return s; };
export const DECK = 6.3, SPANS = [span('up', [-1326, 605], [-1428, 618], 'viaduct'), span('down', [-937, 1084], [-992, 1122], 'viaduct'), span('loop', [-1323, 1117], [-1351, 1121], 'arch')];
export const spanAt = (r, q) => { for (const s of r.spans) if (q > s.a && q < s.b) return s; return null; };
// The last metres of a road that meets the loop take the level of the loop there.
for (const j of JOINS) { const r = j.r; for (let k = 0; k <= r.n; k++) { const s = j.end ? r.len - r.s[k] : r.s[k]; if (s > 16) continue; r.y[k] = mix(heightOn(ROAD.loop, nearestOn(ROAD.loop, r.x[k], r.z[k])[0]), r.y[k], ss((s - 5) / 11)); } }

// The street of the vineyards lies a kerb below its land and climbs with 6 %: the road goes over into its level and its slope.
const STEP = 0.12, EASE = 4;
{ const r = ROAD.down; for (let k = 0; k <= r.n; k++) { const s = r.len - r.s[k]; if (s < EASE) r.y[k] -= STEP * (1 - s / EASE) ** 2; } }

// ---- the stream
export const flow = (() => { const P = [], Q = SPRING, at = i => Q[clamp(i, 0, Q.length - 1)]; for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); P.push([0, 1].map(e => b[e] + 0.5 * t * (c[e] - a[e] + t * (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e] + t * (3 * (b[e] - c[e]) + d[e] - a[e]))))); } P.push(Q.at(-1)); return P; })();
export const stream = { p: flow, y: null, s: flow.reduce((s, p, i) => { s.push(i ? s[i - 1] + hyp(p[0] - flow[i - 1][0], p[1] - flow[i - 1][1]) : 0); return s; }, []) };
const brook = [1e9, 0, 0, 0];      // distance from its middle, place (index), direction
export function toStream(x, z) { brook[0] = 1e9; if (x < -1400 || x > -1270 || z < 960 || z > 1230) return brook; for (let i = 1; i < flow.length; i++) { const a = flow[i - 1], u = flow[i][0] - a[0], v = flow[i][1] - a[1], l2 = u * u + v * v, t = clamp(((x - a[0]) * u + (z - a[1]) * v) / l2, 0, 1), d = hyp(x - a[0] - t * u, z - a[1] - t * v); if (d < brook[0]) { brook[0] = d; brook[1] = i - 1 + t; const l = Math.sqrt(l2); brook[2] = u / l; brook[3] = v / l; } } return brook; }
// The falls: over the lip at the end of the stream, straight on.
export const FALL = (() => { const [a, b] = [flow.at(-6), flow.at(-1)], l = hyp(b[0] - a[0], b[1] - a[1]); return { x: b[0], z: b[1], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; })();
export const beside = (x, z) => { const u = x - FALL.x, v = z - FALL.z; return u * FALL.tx + v * FALL.tz > -12 ? Math.abs(u * FALL.tz - v * FALL.tx) : 99; };      // metres to the side of them
export const streamY = u => { const Y = stream.y, i = Math.min(Y.length - 2, Math.floor(u)); return mix(Y[i], Y[i + 1], u - i); };

// ---- heights
// The crest beside the road at the rim of the uptown land: the line of ../uptown/map.js.
export const lip = (x, z) => 82.6 - 0.105 * (z - 953) - 0.3 * Math.max(0, x + 926) + 0.7 * Math.max(0, 992 - z);
export const land = { H: null, mask: null, tint: null, digMs: 0 };
const cellOf = (x, z) => { const u = (x - G.x0) / S, v = (z - G.z0) / S; return u >= 0 && v >= 0 && u < G.nx - 1 && v < G.nz - 1; };
const read = (A, x, z) => { const u = (x - G.x0) / S, v = (z - G.z0) / S, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G.nx + i, p = A[k], q = A[k + G.nx + 1]; return a > b ? p + (A[k + 1] - p) * a + (q - A[k + 1]) * b : p + (A[k + G.nx] - p) * b + (q - A[k + G.nx]) * a; };      // the triangles of the picture
export const groundAt = (x, z) => read(land.H, x, z), maskAt = (x, z) => cellOf(x, z) ? read(land.mask, x, z) : -99, holds = (x, z) => maskAt(x, z) > 0;
// A mean over the neighbours, without those beyond a cliff.
function blur(A, times) { const { nx, nz } = G, near = [-1, 1, -nx, nx, -nx - 1, -nx + 1, nx - 1, nx + 1]; let a = A.slice(), b = a.slice(); for (let n = 0; n < times; n++) { for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, y = a[k]; let s = 4 * y; for (let q = 0; q < 8; q++) { const v = a[k + near[q]]; s += (q < 4 ? 2 : 1) * (v - y < 7 && y - v < 7 ? v : y); } b[k] = s * 0.0625; } [a, b] = [b, a]; } return a; }
// What the road asks of the ground, spread over the mountain: a sheet held at the road and at the rim, on every second node.
function membrane(base, M) {
    const w = (G.nx >> 1) + 1, h = (G.nz >> 1) + 1, F = new Float32Array(w * h), W = new Float32Array(w * h), pin = new Uint8Array(w * h), up = (i, j) => (j * 2) * G.nx + i * 2;
    for (const r of roads) for (let k = 0; k <= r.n; k += 2) { if (spanAt(r, r.s[k])) continue; const x = r.x[k], z = r.z[k], a = Math.round((x - G.x0) / 8), b = Math.round((z - G.z0) / 8); for (let j = b - 2; j <= b + 2; j++) for (let i = a - 2; i <= a + 2; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const d = hyp(G.x0 + i * 8 - x, G.z0 + j * 8 - z); if (d > 11) continue; const c = 1 / (1 + d * d), q = j * w + i; F[q] += c * (r.y[k] - base[up(i, j)]); W[q] += c; } }
    for (let q = 0; q < F.length; q++) { const k = up(q % w, Math.floor(q / w)); if (W[q] > 0) { F[q] /= W[q]; pin[q] = 1; } else if (M[k] < 9 || base[k] < 1.5) pin[q] = 1; }
    for (let n = 0; n < 110; n++) for (let c = 0; c < 2; c++) for (let j = 1; j < h - 1; j++) for (let i = 1 + (j + c & 1), q = j * w + i; i < w - 1; i += 2, q += 2) if (!pin[q]) F[q] += 1.86 * ((F[q - 1] + F[q + 1] + F[q - w] + F[q + w]) / 4.035 - F[q]);
    return (i, j) => { const u = i / 2, v = j / 2, a = Math.min(w - 2, u | 0), b = Math.min(h - 2, v | 0), f = u - a, g = v - b, q = b * w + a; return (F[q] * (1 - f) + F[q + 1] * f) * (1 - g) + (F[q + w] * (1 - f) + F[q + w + 1] * f) * g; };
}
// T-058: distance to the outer rail on the same grid as the hill. Walk the
// road segments once at bake time. Workers need only this field, not town data.
export const coastGap = (x, z) => land.coast && cellOf(x, z) ? read(land.coast, x, z) : Infinity;
function cutCoast(st, H) {
    const { nx, nz, x0, z0 } = G, gap = new Float32Array(H.length).fill(64);
    const level = new Float32Array(H.length), reach = st.half + 32;
    for (let i = 1; i < st.p.length; i++) {
        const [x, y, z] = st.p[i-1], [u, v, w] = st.p[i], dx = u-x, dz = w-z;
        const l2 = dx*dx + dz*dz;
        const left = Math.max(0, Math.ceil((Math.min(x,u)-reach-x0)/S));
        const right = Math.min(nx-1, Math.floor((Math.max(x,u)+reach-x0)/S));
        const top = Math.max(0, Math.ceil((Math.min(z,w)-reach-z0)/S));
        const bottom = Math.min(nz-1, Math.floor((Math.max(z,w)+reach-z0)/S));
        for (let b = top; b <= bottom; b++) for (let a = left; a <= right; a++) {
            const rx = x0+a*S-x, rz = z0+b*S-z, t = clamp((rx*dx + rz*dz)/l2, 0, 1);
            const e = hyp(rx-dx*t, rz-dz*t)-st.half, k = b*nx+a;
            if (e >= gap[k]) continue;
            gap[k] = e;
            level[k] = mix(y,v,t) - 1.4;
        }
    }
    // Cut once against the nearest segment. A grid diagonal beyond each
    // rail protects the deck even where a cell straddles the sloping road.
    for (let k = 0; k < H.length; k++) {
        if (gap[k] >= 16 || H[k] <= level[k]) continue;
        H[k] = mix(level[k], H[k], ss((gap[k]-S*Math.SQRT2)/10));
    }
    return gap;
}

// After all other districts. terrain: ../terrain.js.
export function dig(terrain, highway = null) {
    const t0 = performance.now(), { heights, quantum, offset, GRID: I } = terrain, { nx, nz } = G, K = nx * nz, node = (i, j) => (j + (G.z0 - I.z0) / S) * I.nx + i + (G.x0 - I.x0) / S, H = new Float32Array(K), M = new Float32Array(K), Own = new Float32Array(K), Raw = new Float32Array(K);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = G.x0 + i * S, z = G.z0 + j * S; Own[k] = offset + quantum * heights[node(i, j)]; if (x > -950 && x < -880 && z > 950 && z < 1090) Own[k] = Math.min(Own[k], lip(x, z)); M[k] = (inRing(REGION, x, z) ? 1 : -1) * toRing(REGION, x, z); }
    // The old cliffs run straight and turn at right angles: the place a height is read from wanders, so they get bays and noses.
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const f = ss((M[k] - 8) / 40); if (f <= 0) { Raw[k] = Own[k]; continue; } const x = G.x0 + i * S, z = G.z0 + j * S; Raw[k] = read(Own, clamp(x + f * ((noise(x / 74, z / 74, 80) - 0.5) * 58 + (noise(x / 23, z / 23, 82) - 0.5) * 15), G.x0, G.x0 + (nx - 1.01) * S), clamp(z + f * ((noise(x / 74, z / 74, 81) - 0.5) * 58 + (noise(x / 23, z / 23, 83) - 0.5) * 15), G.z0, G.z0 + (nz - 1.01) * S)); }
    // The bake has little steps a road would show: smooth, but not across the cliffs; the rim keeps its level.
    const soft = blur(Raw, 14); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, c = Math.max(1 - ss((M[k] - 2) / 26), 1 - ss((Raw[k] - 2) / 5)); soft[k] = mix(soft[k], Raw[k], c); }
    const rise = membrane(soft, M);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) H[k] = M[k] > 0 ? soft[k] + rise(i, j) * ss(M[k] / 12) : Raw[k];
    // Knolls and hollows, away from the road.
    const E = new Float32Array(K).fill(60); for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { if (M[k] <= 0) continue; const x = G.x0 + i * S, z = G.z0 + j * S; for (const h of near(x, z)) if (h.d < 1e8) E[k] = Math.min(E[k], h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); const f = ss((M[k] - 6) / 30) * ss((E[k] - 6) / 14) * ss((H[k] - 4) / 10) * ss((outside(x, z) - 8) / 26) * ss((offPlaza(x, z) - 3) / 14); if (f > 0) H[k] += f * ((noise(x / 31, z / 31, 90) - 0.5) * 5.5 + (noise(x / 12, z / 12, 91) - 0.5) * 2.4); }
    // The crag of the castle.
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = G.x0 + i * S, z = G.z0 + j * S; if (outside(x, z) > 46) continue; H[k] = crag(x, z, H[k], heightOn(ROAD.loop, nearestOn(ROAD.loop, x, z)[0]), noise(x / 11, z / 11, 95)); }
    // Beds: the level of the road under it, a slope beside it as long as it is high. Between two legs both count, by their nearness.
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
        if (M[k] <= -1) continue; const x = G.x0 + i * S, z = G.z0 + j * S; let W = 0, Y = 0, keep = 1, close = 1e9;
        for (const h of near(x, z)) { if (h.d > 1e8 || spanAt(h.r, h.q)) continue; const e = h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1) - VERGE, y = heightOn(h.r, h.q), far = clamp(6 + 1.5 * Math.abs(H[k] - y), 6, 15), f = e <= 0 ? 1 : 1 - ss(e / far); if (f <= 0) continue; const w = f / Math.max(0.35, e + 0.35) ** 2; W += w; Y += w * y; keep *= 1 - f; close = Math.min(close, e); }
        if (W > 0) { H[k] = mix(Y / W, H[k], keep); if (close < 7) H[k] -= 0.62 * (1 - ss((close - 0.4) / 6)) * ss((M[k] + 1) / 4); }
    }
    // The squares of the cable car lie on their ground, which rises or falls from their rims; no slope stands in the way of a cabin.
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = G.x0 + i * S, z = G.z0 + j * S; if (M[k] <= 0) continue; const e = offPlaza(x, z), p = plazaNear; if (e < 26) { let d = 1e9; for (const h of near(x, z)) if (h.d < 1e8) d = Math.min(d, h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); if (d > KERB) { const Y = d < 9 ? plazaLevel(p, x, z) - 0.9 : p.level - 0.9, f = Math.max(0, e - 0.5); H[k] = clamp(H[k], Y - (e < 1 ? 0 : 0.6 + f * 0.62), Y + f * 0.95); } }
        const [a, b] = toCable(x, z), w = Math.abs(b); if (a > 0 && a < CABLE.len && w < 16) H[k] = Math.min(H[k], Math.max(ropeAt(a) - CABLE.hang - 3.4 + Math.max(0, w - 6) * 0.9, a < CABLE.front + 3 ? CABLE.low - 0.9 : a > CABLE.len - CABLE.front - 1 ? CABLE.high - 0.9 : -99)); }
    // Room under the decks.
    for (const s of SPANS) if (s.kind === 'viaduct') for (let q = s.a; q <= s.b; q += 2) { const p = along(s.r, q), free = Math.min(q - s.a, s.b - q), low = p.y - mix(0.9, 5.5, ss(free / 22)), a = Math.round((p.x - G.x0) / S), b = Math.round((p.z - G.z0) / S); for (let j = b - 4; j <= b + 4; j++) for (let i = a - 4; i <= a + 4; i++) { const k = j * nx + i, d = hyp(G.x0 + i * S - p.x, G.z0 + j * S - p.z), top = low + Math.max(0, d - 8) * 0.8; if (d < 16 && H[k] > top) H[k] = top; } }
    // The stream: ever downhill, a gully where the ground stands higher.
    { const Y = stream.y = new Float32Array(flow.length); let y = 1e9; flow.forEach(([x, z], i) => { const f = i / (flow.length - 1); y = Math.min(y - 0.035, read(H, x, z) - mix(0.7, 2.6, ss(f * 2))); const s = SPANS[2], [q, d] = nearestOn(s.r, x, z); if (d < 9) y = Math.min(y, heightOn(s.r, q) - 6.6); Y[i] = y; }); for (let i = flow.length - 2; i >= 0; i--) Y[i] = Math.min(Y[i], Y[i + 1] + 0.32 * (stream.s[i + 1] - stream.s[i])); for (let n = 0; n < 6; n++) for (let i = 1; i < Y.length - 1; i++) Y[i] = (Y[i - 1] + 2 * Y[i] + Y[i + 1]) / 4;
        for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = G.x0 + i * S, z = G.z0 + j * S, b = toStream(x, z); if (b[0] > 30 || z > 1174 + 14) continue; const y = streamY(b[1]) - 0.35, d = Math.max(0, b[0] - BED - 0.8), end = b[1] <= 0 ? ss((b[0] - 3) / 5) : 0; H[k] = Math.min(H[k], mix(y + d * 0.62 + d * d * 0.012, H[k], end)); } }
    land.coast = highway ? cutCoast(highway, H) : null;
    Object.assign(land, { H, mask: M });
    for (const r of roads) r.sides = [-1, 1].map(s => { const o = new Float32Array(r.n + 1); for (let i = 0; i <= r.n; i++) { const h = edgeAt(r, r.s[i], s) + VERGE + BANK, x = r.x[i] - r.tz[i] * h * s, z = r.z[i] + r.tx[i] * h * s; o[i] = cellOf(x, z) ? groundAt(x, z) : r.y[i] - 0.3; } return o; });
    // The island's own terrain lies below: the lowest ground within reach of a coarse ring of the clipmap, less near the rim.
    const least = (A, n) => { const a = new Float32Array(K), b = new Float32Array(K); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = 1e9; for (let q = Math.max(0, i - n); q <= Math.min(nx - 1, i + n); q++) v = Math.min(v, A[j * nx + q]); a[j * nx + i] = v; } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let v = 1e9; for (let q = Math.max(0, j - n); q <= Math.min(nz - 1, j + n); q++) v = Math.min(v, a[q * nx + i]); b[j * nx + i] = v; } return b; };
    const L = [H, least(H, 1), least(H, 2), least(H, 4), least(H, 8), least(H, 16)];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const m = M[k], x = G.x0 + i * S, z = G.z0 + j * S; if (m <= 0) { if (m > -14 && x > -950 && x < -880 && z > 950 && z < 1090 && Own[k] > lip(x, z) - 0.5) heights[node(i, j)] = Math.floor((lip(x, z) - 0.5 - offset) / quantum); continue; } if (H[k] < 0.4) { if (Own[k] > H[k]) heights[node(i, j)] = clamp(Math.floor((H[k] - 0.3 - offset) / quantum), -32768, 32767); continue; } const n = m < 7 ? 1 : m < 13 ? 2 : m < 24 ? 3 : m < 48 ? 4 : 5, y = Math.max(0.35, Math.min(Own[k], L[n][k]) - Math.min(3, 0.3 * m)); heights[node(i, j)] = clamp(Math.round((y - offset) / quantum), -32768, 32767); }
    land.digMs = performance.now() - t0; return land;
}
// For the worker: what dig() found.
export const state = () => ({ H: land.H, mask: land.mask, coast: land.coast, flow: stream.y, sides: roads.map(r => r.sides) });
export function restore(s) { land.H = s.H; land.mask = s.mask; land.coast = /(?:^| )highway(?: |$)/.test(globalThis.name || '') ? s.coast : null; stream.y = s.flow; roads.forEach((r, i) => { r.sides = s.sides[i]; }); return land; }

// The mouth of a road at the loop is as wide as sixteen metres of it, and the loop slopes: there the paving goes over into its level.
const MOUTH = HALF + 17, melt = (v, y, d) => mix(y, v, ss((d - HALF) / 12));
export function levelAt(r, q, x, z) { const v = heightOn(r, q); for (const j of JOINS) if (j.r === r && (j.end ? r.len - q : q) < MOUTH) { const [s, d] = nearestOn(ROAD.loop, x, z); return melt(v, heightOn(ROAD.loop, s), d); } return v; }
// The squares before the stations: beside the paving of the road they take its level.
let plazaNear = null;
export function offPlaza(x, z) { let d = 1e9; for (const p of PLAZAS) { let e = ringOut(p.ring, x, z); if (p.id === 'summit') e = Math.min(e, hyp(x - TERRACE.x, z - TERRACE.z) - TERRACE.r); if (e < d) { d = e; plazaNear = p; } } return d; }
export function plazaLevel(p, x, z) { let y = p.level; for (const h of near(x, z)) if (h.d < 1e8 && h.r.id === p.road) y = mix(heightOn(h.r, h.q), y, ss((h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1) - KERB) / 5)); return y; }
// The walls on the rim of a square, [a, b, level]: where it bends down or up to the road they step with it.
export function rim(p) {
    const o = []; for (const [a, b] of plazaEdge(p)) { const l = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.5)), at = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], ys = Array.from({ length: n + 1 }, (_, i) => plazaLevel(p, ...at(i))); let i = 0; while (i < n) { let j = i + 1; while (j < n && Math.abs(ys[j] - ys[i]) < 0.12 && Math.abs(ys[j + 1] - ys[i]) < 0.12) j++; o.push([at(i), at(j), (ys[i] + ys[j]) / 2]); i = j; } } return o;
}
// Stone posts between a square and its bay, so that no car gets among the people.
const kerbPosts = new Map();
export function bollards(p) { if (kerbPosts.has(p)) return kerbPosts.get(p); const r = ROAD[p.road], b = r.bays.find(b => { const a = along(r, b.q); return hyp(a.x - p.ring[0][0], a.z - p.ring[0][1]) < 90 && !LOOKOUTS.some(l => l.r === r && l.q === b.q); }), o = []; for (let q = b.q - 40; q < b.q + 40; q += 1.65) { const a = along(r, q), e = edgeAt(r, q, b.side) + KERB + 0.55, x = a.x + a.nx * b.side * e, z = a.z + a.nz * b.side * e; if (offPlaza(x, z) < -0.35 && plazaNear === p) o.push([x, z]); } kerbPosts.set(p, o); return o; }
function plazaFloor(x, z, list) { if (z > 960 || z < 408 || z > 445 && z < 908 || offPlaza(x, z) > 0) return null; const p = plazaNear; for (const h of list) if (h.d < 1e8 && h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1) < KERB) return null; return plazaLevel(p, x, z); }
// ---- floors. yRef: height of the body that asks; a deck above its head is not its floor.
const APRON = 2.7, END_AT = roads.map(r => JOINS.find(j => j.r === r)?.end);      // which end of a road is at the loop
export const moving = { floorAt: null, halls: null, placeAt: null };      // ride.js: the floor of a cabin on the rope; palace/: the floors of the halls and where one is in them
export function floorAt(x, z, yRef = NaN) {
    if (moving.floorAt) { const y = moving.floorAt(x, z, yRef); if (y !== null) return y; }
    if (!land.H || !cellOf(x, z)) return null;
    if (moving.halls) { const y = moving.halls(x, z, yRef); if (y !== null) return y; }
    const inside = castleFloor(x, z); if (inside !== null) return inside;
    const list = near(x, z), square = plazaFloor(x, z, list); if (square !== null) return square; const top = yRef === yRef ? yRef + 0.7 : Infinity; let y = null, strip = null;
    for (let k = 0; k < list.length; k++) {
        const h = list[k]; if (h.d > REACH) continue; const r = h.r, side = h.o < 0 ? 0 : 1, half = edgeAt(r, h.q, side ? 1 : -1), e = h.d - half;
        if (!r.loop && (h.q <= 0 || h.q >= r.len)) { const i = h.q <= 0 ? 0 : r.n, s = ((x - r.x[i]) * r.tx[i] + (z - r.z[i]) * r.tz[i]) * (i ? 1 : -1); if (s > 0.02) {      // Towns end at a line of their own, aslant to the road: under the last metres of the street its floor goes on.
                const a = i ? r.n - 1 : 1, g = gateAt(r, h.q); if (s < APRON && g && Math.abs(h.d * h.d - s * s) < (half + VERGE) ** 2) { const v = r.y[i] + (r.y[i] - r.y[a]) / Math.abs(r.s[i] - r.s[a]) * s - (g[0].fall || 0) * s; if (v <= top && (y === null || v > y)) y = v; } continue;
            } }
        let v = r.y[h.i] + (r.y[h.i + 1] - r.y[h.i]) * (h.q - r.s[h.i]) / (r.s[h.i + 1] - r.s[h.i]);
        if (!r.loop && (END_AT[r.i] ? r.len - h.q : h.q) < MOUTH) { const o = list[ROAD.loop.i]; if (o.d < 1e8) v = melt(v, heightOn(o.r, o.q), o.d); }
        if (spanAt(r, h.q)) { if (h.d < DECK && v <= top && (y === null || v > y)) y = v; continue; }
        if (e <= VERGE) { if (y === null || v > y) y = v; } else if (e <= VERGE + BANK) { const a = r.sides[side], g = mix(v, mix(a[h.i], a[h.i + 1], (h.q - r.s[h.i]) / (r.s[h.i + 1] - r.s[h.i])), (e - VERGE) / BANK); if (strip === null || g > strip) strip = g; }
    }
    if (y !== null) return y; if (strip === null || !holds(x, z)) return null; return Math.max(strip, groundAt(x, z));
}
const LOWEST = -1e6;
// Heights of the world with the mountain in it: under a deck the ground below.
export const withTown = heightAt => (x, z) => { if (!holds(x, z)) return heightAt(x, z); const y = floorAt(x, z, LOWEST); return y === null ? groundAt(x, z) : y; };

// ---- water
export const WET = 0.5;      // depth of the stream
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        if (!holds(x, z)) return sea(x, z, out); const g = groundAt(x, z); if (g < 0.2) return sea(x, z, out);
        const b = toStream(x, z); if (b[0] > BED + 0.4) return null; const level = streamY(b[1]) + 0.15; if (g >= level) return null;
        const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = level; o.depth = level - g; o.kind = 'river'; o.flow[0] = b[2] * 0.8; o.flow[1] = b[3] * 0.8; return o;
    };
}
// Where a towed car goes: the nearest place on the road.
// The mountain reaches farther west than the coast index.js holds everyone within 40 m of: here that rule does not count. A swimmer may go
// 30 m from the rim; out(x, z): metres off the old coast.
export function hold(body, out) {
    const p = body.position, v = body.velocity, { x, z } = p; if (x < BOX[0] - 60 || x > -1100 || z < BOX[1] || z > BOX[3] + 60) return false; if (inRing(REGION, x, z)) return true; if (out(x, z) <= 38) return false;
    let d = 1e9, u = 0, w = 0; for (let a = 0, b = REGION.length - 1; a < REGION.length; b = a++) { const P = REGION[a], Q = REGION[b], e = Q[0] - P[0], f = Q[1] - P[1], t = clamp(((x - P[0]) * e + (z - P[1]) * f) / (e * e + f * f), 0, 1), g = x - P[0] - t * e, h = z - P[1] - t * f, l = hyp(g, h); if (l < d) { d = l; u = g / l; w = h / l; } }
    if (d > 60) return false; if (d > 30) { p.x -= u * (d - 30); p.z -= w * (d - 30); const o = Math.max(0, v.x * u + v.z * w); v.x -= u * o; v.z -= w * o; body.aabbNeedsUpdate = true; } return true;
}
export function landing(x, z) { if (!holds(x, z) || groundAt(x, z) < 1) return null; let b = 1e9, r = null, q = 0; for (const o of roads) { const [s, d] = nearestOn(o, x, z); if (d < b) { b = d; r = o; q = clamp(s, 12, o.len - 12); } } const a = along(r, q); return { x: a.x + a.nx * 2.5, y: a.y, z: a.z + a.nz * 2.5, yaw: Math.atan2(a.tx, a.tz) }; }

// ---- names
export const NAMES = { hill: ['Autumn Mountain', '秋色山'], road: ['Mountain Road', '盤山公路'], summit: ['Summit Loop', '山頂環線'], falls: ['Sea Falls', '瀑布落海'], bridge: ['Red Arch Bridge', '紅拱橋'], castle: ['Autumn Crest Castle', '秋嶺城堡'], harbour: ['Cable Car, Harbour Station', '纜車海港站'], top: ['Cable Car, Summit Station', '纜車山頂站'], terrace: ['Summit Lookout', '山頂觀景台'], cable: ['Summit Cable Car', '山頂纜車'] };
export const say = n => n[globalThis.document?.documentElement.lang === 'en' ? 0 : 1];
export function districtAt(x, z) {
    if (!holds(x, z)) return null; if (moving.placeAt) { const n = moving.placeAt(x, z); if (n) return n; } if (outside(x, z) < 4) return say(NAMES.castle); if (z < 445 && offPlaza(x, z) < 3) return say(NAMES.harbour); if (z > 900 && z < 960 && offPlaza(x, z) < 3) return say(hyp(x - TERRACE.x, z - TERRACE.z) < TERRACE.r + 1 ? NAMES.terrace : NAMES.top); for (const l of LOOKOUTS) if (hyp(x - l.x, z - l.z) < 17) return say(l.name);
    for (const h of near(x, z)) if (h.d < 9) { const s = spanAt(h.r, h.q); return say(NAMES[s?.kind === 'arch' ? 'bridge' : h.r.loop ? 'summit' : 'road']); }
    return say(NAMES.hill);
}
export const SPAWN = (() => { const a = along(ROAD.loop, JOINS[0].q + 60); return [a.x + a.nx * 2.5, a.z + a.nz * 2.5, Math.atan2(a.tx, a.tz)]; })();
