// T-051: what World 2 needs of Palm Harbour before the district itself is loaded: the island's roads without the pieces that its
// streets replace, the ground it stands on, the floors people and cars use. Pure numbers, no three.js; only with ?east=1.
//
// Like Golden Shore (westcoast/land.js) the ground is one surface for everything, read on a grid of 4 m, each square cut in two
// triangles, by the meshes, the wheels and the feet. Along Golden Shore it is that city's own surface, along the bay city the
// level of its paving, at the three roads that end here their height: no step anywhere. Plots with a building are terraces.
import { EDGE, STREETS } from './data.js';
import { GRID, GROUND, ENDS } from './field.js';
import { LOTS } from './lots.js';
import { CURB, streets, byId, along, nearest, onRoad, onIsland, inRing, toRing, bounds, Hash, areaOf } from './net.js';
import * as WEST from '../westcoast/land.js';
import { streets as WSTREETS } from '../westcoast/net.js';
import * as BAY from '../bay/land.js';

export { EDGE };
// Everything the district is made of (kept for the next start without a network, see ../index.js).
export const FILES = 'data field ground index estate jobs land letters lots midrise net plan props solids villas west worker'.split(' ').map(f => 'east/' + f + '.js');
const hyp = Math.hypot, ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;

export const BOX = bounds(EDGE);
const FAR = 16, FX = Math.floor(BOX[0] / FAR) - 6, FZ = Math.floor(BOX[1] / FAR) - 6, FNX = Math.ceil(BOX[2] / FAR) + 6 - FX, FNZ = Math.ceil(BOX[3] / FAR) + 6 - FZ;
let far = null;
const coarse = () => { far = new Float32Array(FNX * FNZ); for (let j = 0; j < FNZ; j++) for (let i = 0; i < FNX; i++) { const x = (i + FX) * FAR, z = (j + FZ) * FAR; far[j * FNX + i] = toRing(EDGE, x, z) * (inRing(EDGE, x, z) ? 1 : -1); } return far; };
// Metres from the line, positive inside; exact near it.
export function depthIn(x, z) {
    const F = far || coarse(), u = x / FAR - FX, v = z / FAR - FZ, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= FNX - 1 || j >= FNZ - 1) return -999;
    const a = u - i, b = v - j, k = j * FNX + i, d = (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + FNX] * (1 - a) + F[k + FNX + 1] * a) * b;
    return Math.abs(d) > 26 ? d : toRing(EDGE, x, z) * (inRing(EDGE, x, z) ? 1 : -1);
}
export const inside = (x, z) => {
    if (x <= BOX[0] || x >= BOX[2] || z <= BOX[1] || z >= BOX[3]) return false;
    const F = far || coarse(), i = Math.floor(x / FAR - FX), j = Math.floor(z / FAR - FZ), k = j * FNX + i, a = Math.min(F[k], F[k + 1], F[k + FNX], F[k + FNX + 1]), b = Math.max(F[k], F[k + 1], F[k + FNX], F[k + FNX + 1]);
    return a > 23 ? true : b < -23 ? false : inRing(EDGE, x, z);
};

// ---- the field: a cubic B-spline over 16 m, written by tools/world2/east_plan.mjs
const bin = s => new Int16Array((typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(s, 'base64')) : Uint8Array.from(atob(s), c => c.charCodeAt(0))).buffer);
let ctrl = null;
export function smooth(x, z) {
    const C = ctrl || (ctrl = bin(GROUND)), u = clamp((x - GRID.x0) / GRID.step, 1, GRID.nx - 3), v = clamp((z - GRID.z0) / GRID.step, 1, GRID.nz - 3), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, a1 = 1 - a, b1 = 1 - b, a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b;
    const p0 = a1 * a1 * a1, p1 = 3 * a3 - 6 * a2 + 4, p2 = -3 * a3 + 3 * a2 + 3 * a + 1, p3 = a3, q = [b1 * b1 * b1, 3 * b3 - 6 * b2 + 4, -3 * b3 + 3 * b2 + 3 * b + 1, b3]; let s = 0, k = (j - 1) * GRID.nx + i - 1;
    for (let n = 0; n < 4; n++, k += GRID.nx) s += q[n] * (p0 * C[k] + p1 * C[k + 1] + p2 * C[k + 2] + p3 * C[k + 3]);
    return s / 7200;
}
// ---- the plots: rows of 16-bit numbers, one a building: middle of the front x, z, turn, width, depth, height, design, colour
// and roof, storeys and sign, seed, front garden, back garden, left and right strip, height of the terrace, kind of wall
export const ROW = 15;
export const rows = () => { const a = bin(LOTS), out = []; for (let i = 0; i + ROW <= a.length; i += ROW) { const [x, z, ry, w, d, h, k, cr, n, s, yd, bk, lr, y, f] = a.subarray(i, i + ROW); out.push({ id: out.length, x: x / 12, z: z / 12, ry: ry / 5000, w: w / 50, d: d / 50, h: h / 50, kit: k & 255, f: k >> 8 ? 'mid' : 'villa', col: cr & 255, roof: cr >> 8, n: n & 255, s: n >> 8, seed: s, yard: yd / 50, back: bk / 50, l: (lr & 255) / 10, r: (lr >> 8) / 10, pad: y / 100, flip: f & 1 ? -1 : 1, wall: f >> 1 }); } return out; };
let pads = null, PADS = null;
export function setPads(list) { PADS = list; pads = new Hash(32); list.forEach((h, i) => { const r = hyp(h.w / 2 + Math.max(h.l, h.r), h.d + h.back + h.yard); pads.add(i, h.x - r, h.z - r, h.x + r, h.z + r); }); tiles.clear(); }
// ---- the shape between the streets: along the middle of a street the field, to its sides the height of the middle
const level = new Hash(32), PIECE = []; for (const s of streets) for (let i = 0; i < s.T.length; i++) { const a = s.p[i], b = s.p[i + 1]; level.add(PIECE.length, Math.min(a[0], b[0]) - 36, Math.min(a[1], b[1]) - 36, Math.max(a[0], b[0]) + 36, Math.max(a[1], b[1]) + 36); PIECE.push([s, i]); }
const SB = new Float64Array(16), SX = new Float64Array(16), SZ = new Float64Array(16), SW = [];
function own(x, z) {
    let n = 0; SW.length = 0;
    for (const k of level.at(x, z)) { const [s, i] = PIECE[k], a = s.p[i], t = s.T[i], l = s.S[i + 1] - s.S[i], u = clamp((x - a[0]) * t[0] + (z - a[1]) * t[1], 0, l), px = a[0] + t[0] * u, pz = a[1] + t[1] * u, d = (x - px) ** 2 + (z - pz) ** 2; let m = SW.indexOf(s); if (m < 0) { if (n > 15) continue; m = n++; SW.push(s); SB[m] = 1e9; } if (d < SB[m]) { SB[m] = d; SX[m] = px; SZ[m] = pz; } }
    const f0 = smooth(x, z); if (!n) return f0; let w = 0.0016, y = 0.0016 * f0;
    for (let m = 0; m < n; m++) { const s = SW[m], d = Math.sqrt(SB[m]); if (d < 0.02) return f0; const f = 1 - d / (s.half + s.walk + 17); if (f <= 0) continue; const g = f * f / (d * d); w += g; y += g * smooth(SX[m], SZ[m]); }
    return y / w;
}
const paving = BAY.GROUND[0];
// Ground without the terraces: the shape above, brought to the neighbours' surfaces.
export function base(x, z) {
    let y = own(x, z); const w = -WEST.depthIn(x, z); if (w < 22) y = mix(WEST.vertexY(Math.round(x / 4), Math.round(z / 4)), y, ss((w - 6) / 16));
    if (z > 1860 && x < 1480) { const b = BAY.inside(paving, x, z) ? 0 : BAY.toEdge(paving, x, z); if (b < 34) y = mix(BAY.BASE + BAY.lift(x, z), y, ss((b - 6) / 28)); }
    for (const [ex, ez, tx, tz, h, m] of ENDS) { const u = (x - ex) * tx + (z - ez) * tz, d = Math.abs((x - ex) * tz - (z - ez) * tx), k = ss(1 - (Math.abs(u) - 5) / 40) * ss(1 - (d - 22) / 14); if (k > 0) y = mix(y, h + m * u, k); }
    return y;
}
function shaped(x, z) {
    let y = base(x, z); if (pads === null) setPads(rows());
    for (const i of pads.at(x, z)) { const h = PADS[i], c = Math.cos(h.ry), s = Math.sin(h.ry), dx = x - h.x, dz = z - h.z, u = dx * c - dz * s, v = dx * s + dz * c, e = Math.min(u + h.w / 2 + h.l, h.w / 2 + h.r - u, (h.f === 'mid' ? Math.min(3, h.yard) : h.yard - 3.6) - v, v + h.d + h.back); if (e > 0) y = mix(y, h.pad, ss((e + 0.6) / 3.6)); }
    return y;
}
export const CELL = 64, STEP = 4, N = CELL / STEP; const tiles = new Map();
function tile(i, j) { const k = i * 4096 + j; let t = tiles.get(k); if (!t) { t = new Float32Array((N + 1) * (N + 1)); for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) t[b * (N + 1) + a] = shaped(i * CELL + a * STEP, j * CELL + b * STEP); tiles.set(k, t); } return t; }
export const vertexY = (i, j) => { const a = Math.floor(i / N), b = Math.floor(j / N); return tile(a, b)[(j - b * N) * (N + 1) + i - a * N]; };      // corner (4 i, 4 j)
export function groundY(x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), t = tile(i, j), u = x / STEP - i * N, v = z / STEP - j * N, a = Math.min(N - 1, Math.floor(u)), b = Math.min(N - 1, Math.floor(v)), p = u - a, q = v - b, k = b * (N + 1) + a;
    // Diagonal from (0, 0) to (1, 1) of every square, as in Golden Shore.
    return p > q ? t[k] + (t[k + 1] - t[k]) * p + (t[k + N + 2] - t[k + 1]) * q : t[k] + (t[k + N + 2] - t[k + N + 1]) * p + (t[k + N + 1] - t[k]) * q;
}

// ---- roads of the island that the streets take over; the lane from the bay city's gate goes, its first part (under that
// city's own avenue) stays
export const GONE = ['C17–C18#0', 'C18–C19#0', 'I15–I17#24', 'Southgate–I17#0', 'Southgate–Vice Land#0', 'Downside–Vice Land#90', 'C16–C17#0'], CUTS = [{ id: 'I14–I17#0', i: 41 }];
export function cut(net) {
    const gone = new Set(GONE), roads = [];
    for (const r of net.roads) { if (gone.has(r.id)) continue; const c = CUTS.find(k => k.id === r.id); if (!c) { roads.push(r); continue; } const o = { ...r, pts: r.pts.slice(0, c.i + 1), to: null }; for (const k of ['context', 'offset', 'exit', 'exitInset', 'rim']) delete o[k]; roads.push(o); }
    const have = new Set(roads.map(r => r.id));
    return { ...net, roads, junctions: net.junctions.map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length) };
}
// ---- terrain: once, after all the cities have dug
export function dig(terrain, kept = []) {
    const { heights, quantum, offset, GRID: G } = terrain, wide = 64, links = WSTREETS.filter(s => s.k === 'link');
    const beds = []; for (const r of kept) for (let n = 1; n < r.pts.length; n++) { const [ax, az] = r.pts[n - 1], [bx, bz] = r.pts[n]; if (Math.max(ax, bx) > BOX[0] - 90 && Math.min(ax, bx) < BOX[2] + 90 && Math.max(az, bz) > BOX[1] - 90 && Math.min(az, bz) < BOX[3] + 90) beds.push([ax, az, bx - ax, bz - az, r.half]); }
    for (const s of links) for (let i = 0; i < s.T.length; i++) { const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1]; if (Math.max(ax, bx) > BOX[0] - 90 && az > BOX[1] - 90) beds.push([ax, az, bx - ax, bz - az, Math.max(s.half0 || 0, s.half)]); }
    const free = (x, z, m = 5, w = 16) => { let b = 1; for (const [ax, az, dx, dz, h] of beds) { const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, ss((hyp(x - ax - dx * t, z - az - dz * t) - h - m) / w)); if (!b) return 0; } return b; };
    for (let j = Math.ceil((BOX[1] - wide - G.z0) / G.step); j <= (BOX[3] + wide - G.z0) / G.step; j++) for (let i = Math.ceil((BOX[0] - wide - G.x0) / G.step); i <= (BOX[2] + wide - G.x0) / G.step && i < G.nx; i++) {
        const x = G.x0 + i * G.step, z = G.z0 + j * G.step, d = depthIn(x, z); if (d < -wide || WEST.inside(x, z)) continue; const k = j * G.nx + i, h = offset + quantum * heights[k]; let y = h;
        if (d >= 0) { let g = d < 14 ? groundY(x, z) : Math.min(groundY(x, z), smooth(x, z)); if (d < 8) for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (inside(x + a, z + b)) g = Math.min(g, groundY(x + a, z + b) + 0.3); y = g - 0.07 - Math.min((ENDS.some(e => hyp(x - e[0], z - e[1]) < 26) ? 0.05 : 0.42) * d, d < 14 ? 9 : 5); if (g > 0.6) y = Math.max(y, Math.min(g - 0.35, 0.3)); }      // what is land stays above the sea
        else if (!(z > 1840 && x < 1450 && (BAY.toEdge(paving, x, z) < 30 || BAY.inside(paving, x, z)))) { const e = Math.min(wide, 14 + 3 * Math.abs(h - own(x, z))), g = own(x, z); y = mix(mix(Math.max(h, Math.min(g - 0.1, h + 14)), Math.min(h, g - 0.1), 0.5), h, ss(-d / e)); y = mix(h, d > -5 ? Math.min(y, g - 0.1, base(x, z) - 0.1) : y, d > -6 && h - g > -1.5 ? free(x, z, 1.2, 3) : free(x, z)); if (d > -12 && Math.abs(hyp(x - 1488, z - 2288) - 10) < 3) y = Math.min(y, h - 0.06); }      // the coast road's last metres: the grass stays under it
        else if (d > -14 && !BAY.inside(paving, x, z)) y = Math.min(h, base(x, z) - 0.1);        // the strip between the bay city's paving and the district
        if (y !== h) heights[k] = clamp(Math.round((y - offset) / quantum), -32768, 32767);
    }
    // Phones draw the terrain with 8 m squares: in the middle of such an edge or diagonal it stays below the ground too. The end deeper inside gives way.
    const low = (x, z) => offset + quantum * heights[Math.round((z - G.z0) / G.step) * G.nx + Math.round((x - G.x0) / G.step)];
    for (let z = Math.ceil(BOX[1] / 4) * 4; z < BOX[3]; z += 4) for (let x = Math.ceil(BOX[0] / 4) * 4; x < BOX[2]; x += 4) {
        const a = x % 8 ? 4 : 0, b = z % 8 ? 4 : 0, d = depthIn(x, z); if (!a && !b || d < -3 || d > 14 || WEST.inside(x, z) || ENDS.some(e => hyp(x - e[0], z - e[1]) < 20)) continue;
        for (const e of a && b ? [1, -1] : [1]) { const over = (low(x - a, z - b * e) + low(x + a, z + b * e)) / 2 - groundY(x, z) + 0.12; if (over <= 0) continue; const t = depthIn(x - a, z - b * e) > depthIn(x + a, z + b * e) ? -1 : 1, X = x + a * t, Z = z + b * e * t; heights[Math.round((Z - G.z0) / G.step) * G.nx + Math.round((X - G.x0) / G.step)] -= Math.ceil(2 * over / quantum); }
    }
}

// ---- floors
let basins = [], pools = null, steps = null, F = null;
export const setBasins = list => { basins = list || []; pools = null; if (basins.length) { pools = new Hash(16); basins.forEach((b, i) => { const r = b.r || hyp(b.hx, b.hz); pools.add(i, b.x - r, b.z - r, b.x + r, b.z + r); }); } };
const basinAt = (x, z) => { for (const i of pools.at(x, z)) { const b = basins[i], dx = x - b.x, dz = z - b.z; if (b.r) { if (dx * dx + dz * dz < b.r * b.r) return b; continue; } const c = Math.cos(b.ry), s = Math.sin(b.ry); if (Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz) return b; } return null; };
export const POOL_STEPS = WEST.POOL_STEPS;
const bedOf = (b, x, z) => { if (!b.rim) return b.floor; const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z, u = dx * c - dz * s + b.hx; return u > POOL_STEPS || Math.abs(dx * s + dz * c) > 1.05 ? b.floor : b.rim + (b.floor - b.rim) * u / POOL_STEPS; };
// Steps, porches and decks: rows of [x, z, turn, half width, z0, z1, y0, y1] in the frame of a front, level or rising to z1.
export const setFloors = a => { F = a; steps = null; if (a) { steps = new Hash(16); for (let i = 0; i < a.length; i += 8) { const c = Math.cos(a[i + 2]), s = Math.sin(a[i + 2]), m = (a[i + 4] + a[i + 5]) / 2, r = hyp(a[i + 3], (a[i + 5] - a[i + 4]) / 2), x = a[i] + s * m, z = a[i + 1] + c * m; steps.add(i, x - r, z - r, x + r, z + r); } } };
const stepAt = (x, z, top) => { let y = null; for (const i of steps.at(x, z)) { const c = Math.cos(F[i + 2]), s = Math.sin(F[i + 2]), dx = x - F[i], dz = z - F[i + 1], u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > F[i + 3] || v < F[i + 4] || v > F[i + 5]) continue; const h = F[i + 6] + (F[i + 7] - F[i + 6]) * (v - F[i + 4]) / (F[i + 5] - F[i + 4]); if (h <= top && (y === null || h > y)) y = h; } return y; };
// The district's own surface at street level; null outside of it.
export const surfaceAt = (x, z) => x < BOX[0] || x > BOX[2] || z < BOX[1] || z > BOX[3] || !inside(x, z) ? null : onRoad(x, z) && !onIsland(x, z) ? groundY(x, z) : groundY(x, z) + CURB;
export function floorAt(x, z, yRef = NaN) {
    if (x < BOX[0] || x > BOX[2] || z < BOX[1] || z > BOX[3]) return null;
    const top = yRef === yRef ? yRef + 0.7 : Infinity, b = pools && basinAt(x, z), y = b ? bedOf(b, x, z) : surfaceAt(x, z); if (steps) { const h = stepAt(x, z, top); if (h !== null && (y === null || h > y || y > top)) return h; }
    return y;
}
export const withTown = heightAt => (x, z) => { const y = surfaceAt(x, z); return y === null ? heightAt(x, z) : y; };
// ---- water: only the pools; the sea ends at the rocks
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        if (x < BOX[0] || x > BOX[2] || z < BOX[1] || z > BOX[3] || !inside(x, z)) return sea(x, z, out);
        const b = pools ? basinAt(x, z) : null; if (!b) return null; const floor = bedOf(b, x, z); if (floor >= b.level) return null;
        const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = b.level; o.depth = b.level - floor; o.kind = 'pool'; o.flow[0] = o.flow[1] = 0; return o;
    };
}
// Where a towed car goes from here or from the water before it: the boulevard.
export function landing(x, z) {
    if (x < 1440 || x > BOX[2] + 140 || z < BOX[1] || z > BOX[3] + 140 || WEST.inside(x, z)) return null; const s = byId.shore, n = nearest(s, x, z); if (n.d > 170) return null;
    const a = along(s, clamp(n.q, 30, s.len - 30)); return { x: a.x + a.nx * 5.5, z: a.z + a.nz * 5.5, y: groundY(a.x + a.nx * 5.5, a.z + a.nz * 5.5), yaw: Math.atan2(a.tx, a.tz) };
}
const START = along(byId.shore, 470); export const SPAWN = [START.x + START.nx * 14, START.z + START.nz * 14], REGION = BOX;
export const DISTRICT = 'Palm Harbour';
void STREETS; void areaOf;
