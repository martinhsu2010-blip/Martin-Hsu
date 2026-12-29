// T-057: what stands on the mountain and where: trees, what grows under them, guard rails, lookouts, bends with chevrons, and
// what of it a car cannot pass. Runs in the worker and in the checks; no three.js.
import { hash, noise } from '../forest/random.js';
import { coastGap, land, BOX, HALF, VERGE, BANK, DECK, SPANS, offPlaza, atWalls, LOOKOUTS, JOINS, BED, roads, near, along, edgeAt, extra, cutAt, spanAt, heightOn, halfAt, GATES, CURB, groundAt, maskAt, floorAt, toStream, clamp, ss, mix } from './land.js';
import { outside, CABLE, toCable, ropeAt, TERRACE } from './summit.js';
import { TRUNK, TALL, CONIFER, LOW, LOWQ } from './trees.js';

const hyp = Math.hypot, TAU = 2 * Math.PI;
export const CELL = 64, COLS = Math.ceil((BOX[2] - BOX[0]) / CELL), ROWS = Math.ceil((BOX[3] - BOX[1]) / CELL), CELLS = COLS * ROWS;
export const cellOf = (x, z) => clamp(Math.floor((z - BOX[1]) / CELL), 0, ROWS - 1) * COLS + clamp(Math.floor((x - BOX[0]) / CELL), 0, COLS - 1);
export const boxOfCell = i => { const a = BOX[0] + i % COLS * CELL, b = BOX[1] + Math.floor(i / COLS) * CELL; return [a, b, a + CELL, b + CELL]; };
// Metres beside the paving of the nearest road.
export function offRoad(x, z) { let e = 1e9; for (const h of near(x, z)) if (h.d < 1e8) e = Math.min(e, h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); return e; }
export const foot = (x, z) => { const y = floorAt(x, z, -1e6); return y === null ? groundAt(x, z) : y; };

// ---- furniture of the road
let things = null;
export const forget = () => { things = null; };
export function furniture() {
    if (things) return things; const rails = [], chevrons = [], posts = [], lamps = [], benches = [], scopes = [];
    for (const r of roads) {
        const step = 4, n = Math.floor(r.len / step), joined = (q, side) => atWalls(r, q) < 3 || cutAt(r, q, side) || JOINS.some(j => j.r === r && (j.end ? r.len - q : q) < HALF + 12), town = q => GATES.some(g => g.r === r && (g.end ? r.len - q : q) < 10);      // there the walls of the gate stand
        for (const side of [-1, 1]) {
            // A rail where the ground falls away: how far down is it a few metres beside the road?
            const want = new Uint8Array(n + 1); for (let i = 0; i <= n; i++) { const q = i * step; if (joined(q, side) || town(q) || extra(r, q, side) > 0.3) continue; const a = along(r, q), h = HALF + VERGE, low = Math.min(...[7, 12].map(e => groundAt(a.x + a.nx * side * (h + e), a.z + a.nz * side * (h + e)))); want[i] = spanAt(r, q) ? 2 : a.y - low > 2.6 ? 1 : 0; }
            for (let i = 1, last = -9; i <= n; i++) if (want[i]) { if (i - last > 1 && i - last <= 5 && last > 0) for (let k = last + 1; k < i; k++) if (!want[k] && !joined(k * step, side) && !(extra(r, k * step, side) > 0.3)) want[k] = 1; last = i; }
            for (let i = 0; i <= n;) { if (want[i] !== 1) { i++; continue; } let j = i; while (j < n && want[j + 1] === 1) j++; const a = Math.max(0, i * step - 4), b = Math.min(r.len, j * step + 4); if (b - a > 7) rails.push({ r, side, a: SPANS.reduce((v, s) => s.r === r && v < s.b && b > s.b ? Math.max(v, s.b) : v, a), b: SPANS.reduce((v, s) => s.r === r && b > s.a && a < s.a ? Math.min(v, s.a) : v, b) }); i = j + 1; }
        }
        // Bends: boards on the outer side; reflectors on small posts elsewhere.
        for (let q = 14; q < r.len - 14; q += 9) { const a = along(r, q - 6), b = along(r, q + 6), k = (a.tx * b.tz - a.tz * b.tx) / 12, side = k > 0 ? -1 : 1; if (Math.abs(k) < 1 / 30 || joined(q, side) || extra(r, q, side) > 0.2 || spanAt(r, q) || atWalls(r, q) < 16) continue; const p = along(r, q), h = HALF + VERGE + 0.75; chevrons.push({ x: p.x + p.nx * side * h, z: p.z + p.nz * side * h, y: p.y, nx: -p.nx * side, nz: -p.nz * side, tx: p.tx, tz: p.tz, way: side }); }
        for (let q = 20; q < r.len - 20; q += 26) for (const side of [-1, 1]) { if (joined(q, side) || extra(r, q, side) > 0 || spanAt(r, q) || atWalls(r, q) < 12 || rails.some(l => l.r === r && l.side === side && q > l.a && q < l.b)) continue; const p = along(r, q), h = HALF + VERGE - 0.45; posts.push({ x: p.x + p.nx * side * h, z: p.z + p.nz * side * h, y: p.y, tx: p.tx, tz: p.tz }); }
    }
    for (const l of LOOKOUTS) for (const [s, kind] of [[-11, 'lamp'], [-5.5, 'bench'], [0, 'scope'], [5.5, 'bench'], [11, 'lamp']]) { const p = along(l.r, l.q + s), e = halfAt(l.r, l.q + s) + extra(l.r, l.q + s, l.side) - (kind === 'bench' ? 1.5 : 1.0), o = { x: p.x + p.nx * l.side * e, z: p.z + p.nz * l.side * e, y: p.y, nx: p.nx * l.side, nz: p.nz * l.side }; (kind === 'lamp' ? lamps : kind === 'bench' ? benches : scopes).push(o); }
    for (const s of SPANS) if (s.kind === 'arch') for (const q of [s.a - 1.5, s.b + 1.5]) for (const side of [-1, 1]) { const p = along(s.r, q); lamps.push({ x: p.x + p.nx * side * 6.4, z: p.z + p.nz * side * 6.4, y: p.y, nx: -p.nx * side, nz: -p.nz * side }); }
    return things = { rails, chevrons, posts, lamps, benches, scopes };
}
// Light of the lamps near a point, for the shader.
export function lampLight(x, z) { let v = 0; for (const l of furniture().lamps) { const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d < 500) v += Math.exp(-d / 95); } return Math.min(1, v); }
// The gates: a pillar with a lantern at each side of the seam between the road and the street, and a low wall that opens from it to the guard rail or runs
// out into the slope. The lanterns light nothing: the street beyond the seam does not know of them.
const inGate = (g, d, o) => { const p = along(g.r, g.end ? g.r.len - d : d); return [p.x + p.nx * o, p.y, p.z + p.nz * o, p]; };
export const pillars = () => GATES.flatMap(g => [-1, 1].map(s => { const [x, y, z, p] = inGate(g, 0.7, s * (g.half + CURB + 0.62)); return { x, y, z, tx: p.tx, tz: p.tz, nx: p.nx, nz: p.nz }; }));
function gateWalls() { const out = []; for (const g of GATES) for (const s of [-1, 1]) { const at = k => { const d = 0.9 + 8.4 * k / 3, q = g.end ? g.r.len - d : d; return inGate(g, d, s * (halfAt(g.r, q) + mix(CURB + 0.55, VERGE - 0.2, ss(k / 3)))); }; for (let k = 0; k < 3; k++) { const a = at(k), b = at(k + 1); out.push([a[0], a[2], b[0], b[2], a[1], b[1]]); } } return out; }
// Stone walls along the outer edge of the lookouts and at the gates: [x, z, x, z, y].
export function walls() { const out = gateWalls(); for (const l of LOOKOUTS) { const at = q => { const p = along(l.r, q), e = halfAt(l.r, q) + extra(l.r, q, l.side) + 0.35; return [p.x + p.nx * l.side * e, p.z + p.nz * l.side * e, p.y]; }; for (let q = -48; q < 48; q += 3) { if (Math.max(extra(l.r, l.q + q, l.side), extra(l.r, l.q + q + 3, l.side)) < 0.2) continue; const a = at(l.q + q), b = at(l.q + q + 3); out.push([a[0], a[1], b[0], b[1], a[2], b[2]]); } } return out; }

// ---- trees: one in each square of a grid, moved about in it, where a tree can stand
export const GAP = 5.5, TREE = 8;      // numbers of a tree: x, y, z, scale, yaw, lean, tint, variant
const apart = (list, x, z) => { let d = 1e9; for (const P of list) for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], u = P.pts[i][0] - a[0], v = P.pts[i][1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, hyp(x - a[0] - t * u, z - a[1] - t * v) - P.half); } return d; };
// 0 in a clearing, 1 in the wood. Also colours the ground (fallen leaves).
export function wood(x, z) { return ss((0.76 - noise(x / 52, z / 52, 9)) / 0.10) * ss((outside(x, z) - 7) / 9) * ss((offPlaza(x, z) - 3) / 8); }
const slopeAt = (x, z) => hyp(groundAt(x + 3, z) - groundAt(x - 3, z), groundAt(x, z + 3) - groundAt(x, z - 3)) / 6;
// From a lookout one sees out: no tree in the fan before it.
const viewed = (x, z, y) => LOOKOUTS.some(l => { const u = x - l.x, v = z - l.z, d = hyp(u, v), c = u * Math.sin(l.a) + v * Math.cos(l.a); return d < 60 && c > 0.62 * d && y + 11 > heightOn(l.r, l.q) - 0.10 * d; });
// The red bridge stands free, and one sees the stream from it.
const glade = (x, z) => SPANS.some(s => { if (s.kind !== 'arch') return false; const p = along(s.r, (s.a + s.b) / 2); return hyp(x - p.x, z - p.z) < 27; }) || toStream(x, z)[0] < BED + 7 || lane(x, z);
// Under the rope no tree reaches a cabin; and from the summit's lookout one sees the harbour.
const lane = (x, z) => { const [a, b] = toCable(x, z); if (a > -8 && a < CABLE.len + 8 && Math.abs(b) < 7.5 && groundAt(x, z) + 18 > ropeAt(a) - CABLE.hang - 1) return true; const u = x - TERRACE.x, v = TERRACE.z - z, d = hyp(u, v); return d < 75 && v > 0.45 * d && groundAt(x, z) + 14 > CABLE.high - 0.05 * d; };
export function* trees({ others = [] } = {}) {
    const nx = Math.floor((BOX[2] - BOX[0]) / GAP), nz = Math.floor((BOX[3] - BOX[1]) / GAP), out = [];
    for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) {
        const x = BOX[0] + (i + 0.06 + 0.88 * hash(i, j, 1)) * GAP, z = BOX[1] + (j + 0.06 + 0.88 * hash(i, j, 2)) * GAP; if (maskAt(x, z) < 5 || coastGap(x, z) < 10) continue; const y = groundAt(x, z); if (y < 1.7) continue;
        const e = offRoad(x, z), rag = noise(x / 13, z / 13, 5); if (e < VERGE + 1.5 + 4.5 * rag * rag) continue; const slope = slopeAt(x, z); if (slope > 1.12) continue; if (glade(x, z)) continue;
        const w = wood(x, z), edge = ss((30 - e) / 18) * ss((outside(x, z) - 6) / 6) * ss((offPlaza(x, z) - 3) / 5); if (hash(i, j, 3) > Math.max(0.94 * w, 0.75 * edge) * mix(1, 0.45, ss((slope - 0.75) / 0.35)) + 0.012) continue; if (viewed(x, z, y) || others.length && apart(others, x, z) < 11) continue;
        // Groves of one colour, dark conifers among them, more of them high up and in the hollows.
        const grove = noise(x / 62, z / 62, 21), dark = noise(x / 40, z / 40, 33), p = hash(i, j, 4), k = hash(i, j, 5), fir = p < 0.10 + 0.42 * ss((dark - 0.52) / 0.2) - (e < 12 ? 0.08 : 0), small = e < 9 ? 0.5 : 0.12;
        const v = fir ? k < 0.5 ? 6 + Math.floor(hash(i, j, 6) * 2) : Math.floor(hash(i, j, 6) * 3) : k < small ? k < small * 0.5 ? 9 : 5 : [3, 4, 8, 3, 8][Math.floor(hash(i, j, 6) * 5)], q = hash(i, j, 7);
        const scale = fir ? v < 3 ? 0.46 + 0.36 * q : 0.70 + 0.55 * q : 0.74 + 0.46 * Math.sqrt(q), tint = clamp(grove + (hash(i, j, 11) - 0.5) * 0.62, 0, 1);
        out.push(x, y - 0.10 - 0.3 * slope, z, scale, hash(i, j, 8) * TAU, 0.05 * hash(i, j, 10), tint, v);
    } if (j % 4 === 3) yield; }
    // In the order of the squares, so that each draws its own.
    const n = out.length / TREE, id = new Uint16Array(n), first = new Uint32Array(CELLS + 1); for (let i = 0; i < n; i++) { id[i] = cellOf(out[i * TREE], out[i * TREE + 2]); first[id[i] + 1]++; } for (let i = 0; i < CELLS; i++) first[i + 1] += first[i]; yield;
    const at = first.slice(), list = new Float32Array(n * TREE); for (let i = 0; i < n; i++) { const k = at[id[i]]++; for (let e = 0; e < TREE; e++) list[k * TREE + e] = out[i * TREE + e]; } return { list, first };
}

// ---- below the trees, a square of 32 m at a time: golden tufts at the road and on the meadows, bushes, stones, wood
export const PATCH = 32, PW = Math.ceil((BOX[2] - BOX[0]) / PATCH), PH = Math.ceil((BOX[3] - BOX[1]) / PATCH), KIND = Object.fromEntries(LOW.map((k, i) => [k, i]));
export function under(id, thin = 1, others = []) {
    const X = BOX[0] + id % PW * PATCH, Z = BOX[1] + Math.floor(id / PW) * PATCH, out = [], g = 1.12, n = Math.floor(PATCH / g); if (maskAt(X + 16, Z + 16) < -30) return new Float32Array(0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const I = id * 64 + i, J = j + 1000, x = X + (i + hash(I, J, 1)) * g, z = Z + (j + hash(I, J, 2)) * g; if (x > BOX[2] - 4 || z > BOX[3] - 4 || maskAt(x, z) < 1 || coastGap(x, z) < 5) continue; const e = offRoad(x, z); if (e < 1.45 || outside(x, z) < 0.8 || offPlaza(x, z) < 0.5) continue; const y = foot(x, z); if (y < 1.2) continue; const s = toStream(x, z)[0]; if (s < BED + 0.6) continue;
        const slope = slopeAt(x, z); if (slope > 1.5) continue; const open = 1 - wood(x, z), sun = Math.max(ss((11 - e) / 8), open), patch = noise(x / 8, z / 8, 40), p = hash(I, J, 3), k = hash(I, J, 4); let kind = null, size = 0.75 + 0.55 * hash(I, J, 5);
        if (p < (0.62 * sun * (0.30 + patch) + 0.07) * thin * (slope > 0.9 ? 0.3 : 1)) kind = k < 0.62 ? 'grass' : k < 0.9 ? 'grass2' : 'reed'; else if (e > VERGE + 0.6) { const q = hash(I, J, 6); if (q < 0.020 * thin) kind = k < 0.5 ? 'bush' : 'bush2'; else if (q < 0.030 * thin && open < 0.5) kind = 'fern'; else if (e > 4 && q < 0.0325) kind = 'log'; else if (q < (s < 9 ? 0.25 : slope > 0.8 ? 0.075 : 0.040)) kind = e > 4 && k < 0.45 ? 'rock' : 'rock2'; }
        if (!kind || others.length && apart(others, x, z) < 7) continue; out.push(x, y - 0.03 - (kind === 'rock' ? 0.3 * slope : 0), z, size * (kind === 'rock' ? 0.7 + 0.9 * k : 1), hash(I, J, 7) * TAU, 0, hash(I, J, 8), KIND[kind]);
    }
    return Float32Array.from(out);
}

// ---- what stops a car: upright boxes, in classes of one size each
export const SOLID = 6;      // class, x, y, z, yaw, pitch
export const CLASSES = [[0.18, 3, 0.18], [0.27, 3, 0.27], [0.36, 3, 0.36], [2.05, 0.45, 0.09], [1.6, 0.5, 0.2], [0.12, 1.6, 0.12], [0.7, 0.8, 0.7], [1, 3, 1]];
const boxLine = (add, c, half, a, b) => add(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + half, (a[2] + b[2]) / 2, -Math.atan2(b[2] - a[2], b[0] - a[0]), Math.atan2(b[1] - a[1], hyp(b[0] - a[0], b[2] - a[2])));
export function* solids(T) {
    const out = [], O = furniture(), add = (c, x, y, z, yaw = 0, pitch = 0) => out.push(c, x, y, z, yaw, pitch), at = (r, q, o) => { const p = along(r, q); return [p.x + p.nx * o, p.y, p.z + p.nz * o]; };
    for (let i = 0; i < T.length; i += TREE) { const r = TRUNK[T[i + 7]] * T[i + 3]; add(r < 0.19 ? 0 : r < 0.29 ? 1 : 2, T[i], T[i + 1] + 2.9, T[i + 2]); } yield;
    for (const l of O.rails) { const n = Math.max(1, Math.round((l.b - l.a) / 4)), h = q => l.side * (halfAt(l.r, q) + VERGE - 0.25); for (let k = 0; k < n; k++) { const q0 = mix(l.a, l.b, k / n), q1 = mix(l.a, l.b, (k + 1) / n); boxLine(add, 3, 0.42, at(l.r, q0, h(q0)), at(l.r, q1, h(q1))); } } yield;
    for (const s of SPANS) { const n = Math.ceil((s.b - s.a) / 4); for (const side of [-1, 1]) for (let k = 0; k < n; k++) boxLine(add, 3, 0.45, at(s.r, mix(s.a, s.b, k / n), side * (DECK - 0.35)), at(s.r, mix(s.a, s.b, (k + 1) / n), side * (DECK - 0.35))); }
    for (const [x0, z0, x1, z1, y0, y1] of walls()) boxLine(add, 4, 0.42, [x0, y0, z0], [x1, y1, z1]);
    for (const l of O.lamps) add(5, l.x, l.y + 1.6, l.z); for (const c of O.chevrons) add(5, c.x, c.y + 1.2, c.z); for (const s of O.scopes) add(5, s.x, s.y + 0.2, s.z);
    for (const p of pillars()) add(6, p.x, p.y + 0.8, p.z, -Math.atan2(p.tz, p.tx));
    for (const s of SPANS) if (s.kind === 'viaduct') for (const p of piers(s)) for (let y = p.top - 3; y > p.foot - 2; y -= 6) add(7, p.x, y, p.z, Math.atan2(p.tx, p.tz)); 
    return Float32Array.from(out);
}
// The piers of a viaduct: a pair of columns under a cross beam, a third of the way apart.
export function piers(s) { const n = Math.max(2, Math.round((s.b - s.a) / 21)), out = []; for (let k = 1; k < n; k++) { const q = mix(s.a, s.b, k / n), p = along(s.r, q), foot = groundAt(p.x, p.z); if (p.y - foot > 3.2) out.push({ ...p, q, top: p.y - 1.5, foot }); } return out; }

// Four numbers a tree or bush; `out` at place k. y in 1/200 m from -10; deep: 0 at the road, 1 inside the wood; lamp: light near by.
export function packPlace(out, k, x, y, z, scale, yaw, lean, tint, v, deep, lamp = 0) {
    const c = (q, m) => Math.max(0, Math.min(m, Math.round(q))); out[k] = (c((x - BOX[0]) / (BOX[2] - BOX[0]) * 65535, 65535) | c((z - BOX[1]) / (BOX[3] - BOX[1]) * 65535, 65535) << 16) >>> 0;
    out[k + 1] = (c((y + 10) * 200, 65535) | c((scale - 0.25) / 1.5 * 255, 255) << 16 | (c(yaw / TAU * 256, 256) & 255) << 24) >>> 0; out[k + 2] = (c(tint * 255, 255) | c(lean / 0.0525 * 255, 255) << 8 | c(deep * 255, 255) << 16 | v << 24) >>> 0; out[k + 3] = c(lamp * 255, 255);
}
export const reader = P => ({ x: k => BOX[0] + (BOX[2] - BOX[0]) * (P[k * 4] & 0xffff) / 65535, z: k => BOX[1] + (BOX[3] - BOX[1]) * (P[k * 4] >>> 16) / 65535, y: k => (P[k * 4 + 1] & 0xffff) * 0.005 - 10 });
// The cards of the far trees, cell by cell, once for each of some directions of view, the nearest first: what is hidden is not painted.
export const WAYS = 4, WAY = Math.PI * 2 / WAYS;
export function* cardsInOrder(places, first) {
    const { x, z } = reader(places), n = places.length / 4, X = Float32Array.from({ length: n }, (_, i) => x(i)), Z = Float32Array.from({ length: n }, (_, i) => z(i)), out = new Uint32Array(n * 6 * WAYS);
    for (let w = 0, k = 0; w < WAYS; w++) { const u = Math.cos(w * WAY), v = Math.sin(w * WAY); for (let c = 0; c < CELLS; c++) { const o = Uint32Array.from({ length: first[c + 1] - first[c] }, (_, i) => first[c] + i).sort((i, j) => (X[i] - X[j]) * u + (Z[i] - Z[j]) * v); for (const i of o) for (const e of [0, 1, 2, 0, 2, 3]) out[k++] = i * 4 + e; if (c % 32 === 31) yield; } }
    return out;
}
export { TALL, CONIFER, LOWQ, BANK };
