// T-040: what World 2 needs of the west-coast city before the city itself is loaded: the island's roads without the pieces it
// replaces, the ground it stands on, the floors people and cars use, the sea at its beach. Pure numbers, no three.js; only with
// ?west=1.
//
// The ground is one surface for everything: a smooth field (data.js, a cubic B-spline over 16 m) that is level across every street
// and follows the field along it. It is read on a grid of 4 m, each square cut in two triangles, by the meshes (ground.js), by
// the wheels and by the feet, so that nobody floats or sinks.
import { CUTS, GONE, EDGE, GRID, GROUND, SAND, BRIDGE } from './data.js';
import { CURB, streets, byId, halfAt, along, nearest, streetAt, onRoad, inRing, toRing, bounds, Hash } from './net.js';

export { EDGE, SAND, BRIDGE };
// T-052, ?coast=1: the beach as a coast of its own (../coast/): sand with a relief, sea with waves, things on the sand; null without
// the flag, and nothing of it is loaded. ../coast/worker.js, and a check in Node, set __COAST first.
export const COAST = (globalThis.__COAST ?? new URLSearchParams(globalThis.location?.search || '').get('coast') === '1') ? await import('../coast/golden.js') : null;
export const REPLACES = ['midvale', 'farmgate', 'eastfield', 'downside'];
// Everything the city is made of (kept for the next start without a network, see ../index.js).
export const FILES = Object.entries({ 'bay': 'geo land material plan streets water', 'cbd': 'axes geometry homes material plan residences signs', '': 'fountains roads shops', 'tokyo': 'arena facade geo material paint signs', 'westcoast': 'data geo ground homes houses index jobs kits land landmarks material net paint parts pieces plan props shops signs sky solids tower worker' }).flatMap(([d, l]) => l.split(' ').map(f => (d ? d + '/' : '') + f + '.js')).concat(COAST ? COAST.FILES : []);
const hyp = Math.hypot, ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;

// ---- the line of the city: inside it the terrain is dug away and the city draws everything
export const BOX = bounds(EDGE);
const FAR = 16, FX = Math.floor(BOX[0] / FAR) - 12, FZ = Math.floor(BOX[1] / FAR) - 12, FNX = Math.ceil(BOX[2] / FAR) + 12 - FX, FNZ = Math.ceil(BOX[3] / FAR) + 12 - FZ;
let field = null;
const coarse = () => { field = new Float32Array(FNX * FNZ); for (let j = 0; j < FNZ; j++) for (let i = 0; i < FNX; i++) { const x = (i + FX) * FAR, z = (j + FZ) * FAR; field[j * FNX + i] = toRing(EDGE, x, z) * (inRing(EDGE, x, z) ? 1 : -1); } return field; };
// Metres from the line, positive inside; exact near it.
export function depthIn(x, z) {
    const F = field || coarse(), u = x / FAR - FX, v = z / FAR - FZ, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= FNX - 1 || j >= FNZ - 1) return -999;
    const a = u - i, b = v - j, k = j * FNX + i, d = (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + FNX] * (1 - a) + F[k + FNX + 1] * a) * b;
    return Math.abs(d) > 26 ? d : toRing(EDGE, x, z) * (inRing(EDGE, x, z) ? 1 : -1);
}
export const inside = (x, z) => {
    if (x <= BOX[0] || x >= BOX[2] || z <= BOX[1] || z >= BOX[3]) return false;
    const F = field || coarse(), i = Math.floor(x / FAR - FX), j = Math.floor(z / FAR - FZ), k = j * FNX + i, a = Math.min(F[k], F[k + 1], F[k + FNX], F[k + FNX + 1]), b = Math.max(F[k], F[k + 1], F[k + FNX], F[k + FNX + 1]);
    return a > 23 ? true : b < -23 ? false : inRing(EDGE, x, z);
};
export const toEdge = (x, z) => Math.abs(depthIn(x, z));

// ---- the field and the ground
let ctrl = null;
const read = () => ctrl = new Int16Array((typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(GROUND, 'base64')) : Uint8Array.from(atob(GROUND), c => c.charCodeAt(0))).buffer);
export function smooth(x, z) {
    const C = ctrl || read(), u = clamp((x - GRID.x0) / GRID.step, 1, GRID.nx - 3), v = clamp((z - GRID.z0) / GRID.step, 1, GRID.nz - 3), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, a1 = 1 - a, b1 = 1 - b, a2 = a * a, a3 = a2 * a, b2 = b * b, b3 = b2 * b;
    const p0 = a1 * a1 * a1, p1 = 3 * a3 - 6 * a2 + 4, p2 = -3 * a3 + 3 * a2 + 3 * a + 1, p3 = a3, q0 = b1 * b1 * b1, q1 = 3 * b3 - 6 * b2 + 4, q2 = -3 * b3 + 3 * b2 + 3 * b + 1, q3 = b3; let s = 0, k = (j - 1) * GRID.nx + i - 1;
    s += q0 * (p0 * C[k] + p1 * C[k + 1] + p2 * C[k + 2] + p3 * C[k + 3]); k += GRID.nx; s += q1 * (p0 * C[k] + p1 * C[k + 1] + p2 * C[k + 2] + p3 * C[k + 3]); k += GRID.nx;
    s += q2 * (p0 * C[k] + p1 * C[k + 1] + p2 * C[k + 2] + p3 * C[k + 3]); k += GRID.nx; s += q3 * (p0 * C[k] + p1 * C[k + 1] + p2 * C[k + 2] + p3 * C[k + 3]);
    return s / 7200;      // 36 (B-spline) x 200 (units of the file)
}
const level = new Hash(32), PIECE = []; for (const s of streets) for (let i = 0; i < s.T.length; i++) { const a = s.p[i], b = s.p[i + 1]; level.add(PIECE.length, Math.min(a[0], b[0]) - 30, Math.min(a[1], b[1]) - 30, Math.max(a[0], b[0]) + 30, Math.max(a[1], b[1]) + 30); PIECE.push([s, i]); }
const SB = new Float64Array(16), SX = new Float64Array(16), SZ = new Float64Array(16), SW = [];
// Along the middle of a street the field itself, to its sides the height of the middle; between two streets by their distance.
function shaped(x, z) {
    let n = 0; SW.length = 0;
    for (const k of level.at(x, z)) { const [s, i] = PIECE[k], a = s.p[i], t = s.T[i], l = s.S[i + 1] - s.S[i], u = clamp((x - a[0]) * t[0] + (z - a[1]) * t[1], 0, l), px = a[0] + t[0] * u, pz = a[1] + t[1] * u, d = (x - px) ** 2 + (z - pz) ** 2; let m = SW.indexOf(s); if (m < 0) { if (n > 15) continue; m = n++; SW.push(s); SB[m] = 1e9; } if (d < SB[m]) { SB[m] = d; SX[m] = px; SZ[m] = pz; } }
    const own = smooth(x, z); if (!n) return own; let w = 0.0016, y = 0.0016 * own;
    for (let m = 0; m < n; m++) { const s = SW[m], d = Math.sqrt(SB[m]); if (d < 0.02) return own; const f = 1 - d / (s.half + s.walk + 17); if (f <= 0) continue; const g = f * f / (d * d); w += g; y += g * smooth(SX[m], SZ[m]); }
    return y / w;
}
export const CELL = 64, STEP = 4, N = CELL / STEP; const tiles = new Map();
function tile(i, j) { const k = i * 4096 + j; let t = tiles.get(k); if (!t) { t = new Float32Array((N + 1) * (N + 1)); for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) t[b * (N + 1) + a] = shaped(i * CELL + a * STEP, j * CELL + b * STEP); tiles.set(k, t); } return t; }
export const forgetTiles = () => tiles.clear();
export const vertexY = (i, j) => { const a = Math.floor(i / N), b = Math.floor(j / N); return tile(a, b)[(j - b * N) * (N + 1) + i - a * N]; };      // corner (4 i, 4 j)
export function groundY(x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), t = tile(i, j), u = x / STEP - i * N, v = z / STEP - j * N, a = Math.min(N - 1, Math.floor(u)), b = Math.min(N - 1, Math.floor(v)), p = u - a, q = v - b, k = b * (N + 1) + a;
    // Diagonal from (0, 0) to (1, 1) of every square.
    return p > q ? t[k] + (t[k + 1] - t[k]) * p + (t[k + N + 2] - t[k + 1]) * q : t[k] + (t[k + N + 2] - t[k + N + 1]) * p + (t[k + N + 1] - t[k]) * q;
}

// ---- roads: whole ones that go, others end where a street of the city takes over
export function cut(net) {
    const { roads, junctions, decks } = net, gone = new Set(GONE), out = [];
    for (const r of roads) {
        if (gone.has(r.id)) continue;
        const c = CUTS.find(k => k.id === r.id); if (!c) { out.push(r); continue; }
        const start = c.keep === 'start', o = { ...r, pts: start ? r.pts.slice(0, c.i + 1) : r.pts.slice(c.i) };
        for (const k of ['context', 'offset', start ? 'exit' : 'entry', start ? 'exitInset' : 'entryInset', 'rim']) delete o[k];
        o[start ? 'to' : 'from'] = null; out.push(o);
    }
    const have = new Set(out.map(r => r.id));
    return { roads: out, junctions: junctions.map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length), decks: decks.filter(d => !gone.has(d.id)) };
}

// ---- the links: from the height and slope of the older road to those of the ground; o metres beside the middle
const LINKS = streets.filter(s => s.k === 'link'); let link = null;
export const linkY = (s, q, o = 0) => { const l = link && link.get(s.id), side = !l || q > l.q - 24, a = side && along(s, q), g = side ? groundY(a.x + a.nx * o, a.z + a.nz * o) : 0; if (!l || q >= l.q) return g; const t = q / l.q, u = t * t, v = u * t; return (o && side ? (g - groundY(a.x, a.z)) * ss(1 - (l.q - q) / 24) : 0) + (2 * v - 3 * u + 1) * l.y0 + (v - 2 * u + t) * l.q * l.m0 + (3 * u - 2 * v) * l.y1 + (v - u) * l.q * l.m1; };
export const linkEnds = () => link, setLinks = m => { link = m; };      // T-051: the worker is told (../east/west.js)
function join(terrain) {
    link = new Map();
    for (const s of LINKS) {
        const city = q => { const a = along(s, q), h = halfAt(s, q) * 1.1; return [0, h, -h].some(o => inside(a.x + a.nx * o, a.z + a.nz * o)); }; let q = 0, far = s.len; while (q < s.len && !city(q)) q += 0.5; while (far > q && city(far)) far -= 0.5;      // the ground counts where the first wheel is in the city
        const c = CUTS.find(k => k.id === s.from), P = terrain.profiles.get(s.from), a = along(s, q), b = along(s, Math.min(s.len, q + 4)), n = P ? P.length : 0, end = c.keep === 'start', y0 = (P ? end ? P[n - 1] : P[0] : terrain.heightAt(s.p[0][0], s.p[0][1])) + 0.04, y1 = groundY(a.x, a.z);
        link.set(s.id, { q, far, y0, y1, m0: P && n > 2 ? clamp((end ? P[n - 1] - P[n - 2] : P[0] - P[1]) / 8, -0.1, 0.1) : 0, m1: (groundY(b.x, b.z) - y1) / 4 });
    }
}

// ---- piers: decks on posts over the sand and the water. { a: foot, t: along, len, half, y }; the round end of the great one
const pier = (id, a, b, half, more = {}) => { const l = hyp(b[0] - a[0], b[1] - a[1]); return { id, a, b, half, len: l, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], ...more }; };
export const PIERS = [pier('pleasure', [1972.7, 1178], [2098, 1156.7], 8, { y: 2.4 }), pier('end', [2098, 1156.7], [2142, 1149.2], 21), pier('wharf0', [1880, 474], [1886, 402], 5), pier('wharf1', [1914, 474], [1919.24, 378.14], 5), pier('wharf2', [1948, 474], [1961.4, 366.83], 5)];
export const pierY = p => p.y ??= p.id === 'end' ? pierY(PIERS[0]) : groundY(...p.a) + CURB;
export const pierAt = (x, z, m = 0) => { for (const p of PIERS) { const dx = x - p.a[0], dz = z - p.a[1], u = dx * p.t[0] + dz * p.t[1], v = dz * p.t[0] - dx * p.t[1]; if (u > -m && u < p.len + m && Math.abs(v) < p.half + m) return p; } return null; };

// ---- terrain: once, right after the bake
export function dig(terrain, kept = []) {
    join(terrain);
    const { heights, quantum, offset, GRID: G } = terrain, get = k => offset + quantum * heights[k], set = (k, y) => { heights[k] = clamp(Math.round((y - offset) / quantum), -32768, 32767); }, wide = 170;
    // The older roads that stay keep their beds.
    const cell = 32, near = new Map(), key = (i, j) => i * 4096 + j;
    for (const r of kept) for (let n = 1; n < r.pts.length; n++) { const [ax, az] = r.pts[n - 1], [bx, bz] = r.pts[n]; if (Math.max(ax, bx) < BOX[0] - 260 || Math.min(ax, bx) > BOX[2] + 260 || Math.max(az, bz) < BOX[1] - 260 || Math.min(az, bz) > BOX[3] + 260) continue; for (let i = Math.floor((Math.min(ax, bx) - 44) / cell); i <= (Math.max(ax, bx) + 44) / cell; i++) for (let j = Math.floor((Math.min(az, bz) - 44) / cell); j <= (Math.max(az, bz) + 44) / cell; j++) { const k = key(i + 200, j + 200); (near.get(k) || near.set(k, []).get(k)).push([ax, az, bx - ax, bz - az, r.half]); } }
    const free = (x, z) => { let b = 1; for (const [ax, az, dx, dz, h] of near.get(key(Math.floor(x / cell) + 200, Math.floor(z / cell) + 200)) || []) { const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, ss((hyp(x - ax - dx * t, z - az - dz * t) - h - 5) / 26)); } return b; };
    for (let j = Math.ceil((BOX[1] - wide - G.z0) / G.step); j <= (BOX[3] + wide - G.z0) / G.step; j++) for (let i = Math.ceil((BOX[0] - wide - G.x0) / G.step); i <= (BOX[2] + wide - G.x0) / G.step && i < G.nx; i++) {
        const x = G.x0 + i * G.step, z = G.z0 + j * G.step, d = depthIn(x, z); if (d < -wide) continue; const k = j * G.nx + i, h = get(k); let y = h;
        if (d >= 0) { let g = d < 14 ? groundY(x, z) : smooth(x, z); if (COAST && onSand(x, z)) g = Math.min(g, COAST.beach().yAt(x, z)); y = g - 0.07 - Math.min(0.42 * d, d < 14 ? 9 : 5); if (g > 0.6) y = Math.max(y, Math.min(g - 0.35, 0.3)); }      // what is land stays above the sea, or the sea would be drawn through it
        else if (h > 0.3) { const g = smooth(x, z), w = clamp(46 + 3.2 * Math.abs(h - g), 46, wide); y = mix(h, mix(g - 0.05, h, ss(-d / w)), free(x, z)); }
        if (y !== h) set(k, y);
    }
    // Beds of the links outside the city.
    const bed = new Map(), lay = (P, half, reach) => { for (const [x0, z0, y, soft, s] of P) for (let b = Math.ceil((z0 - reach - G.z0) / G.step); b <= (z0 + reach - G.z0) / G.step; b++) for (let a = Math.ceil((x0 - reach - G.x0) / G.step); a <= (x0 + reach - G.x0) / G.step; a++) { const x = G.x0 + a * G.step, z = G.z0 + b * G.step; if (depthIn(x, z) > 3 || (x - s.p[0][0]) * s.T[0][0] + (z - s.p[0][1]) * s.T[0][1] < 0.5 && hyp(x - s.p[0][0], z - s.p[0][1]) < 60) continue; const d = hyp(x - x0, z - z0) - half, k = b * G.nx + a, o = bed.get(k); if (!o || d < o[0]) bed.set(k, [d, y, x, z, reach - half, soft]); } };
    for (const s of LINKS) { const l = link.get(s.id), P = []; for (let q = 0; q <= l.far + 6; q += 2) { const a = along(s, q); P.push([a.x, a.z, linkY(s, q), q < 5, s]); } lay(P, s.half0 > 12 ? 15 : s.half0 > 8 ? 10 : 7.6, 48); }
    for (const [d, y, x, z, r, soft] of bed.values()) { const k = Math.round((z - G.z0) / G.step) * G.nx + Math.round((x - G.x0) / G.step), h = get(k), e = Math.max(0, d - 4.5), low = soft ? 0.12 : 0.45, v = clamp(h, y - low - 0.5 * e, y - low + 0.62 * e), f = Math.min(free(x, z), 1); set(k, h + (v - h) * (d < 5 ? 1 : f) * ss((r - d) / 6)); }
}

// ---- floors
let basins = [], pools = null, steps = null, F = null;
export const setBasins = list => { basins = list || []; pools = null; if (basins.length) { pools = new Hash(16); basins.forEach((b, i) => { const r = b.r || hyp(b.hx, b.hz); pools.add(i, b.x - r, b.z - r, b.x + r, b.z + r); }); } };
const basinAt = (x, z) => { if (pools) for (const i of pools.at(x, z)) { const b = basins[i]; if (b.r ? (x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r : (() => { const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz; })()) return b; } return null; };
// Bed of a basin: the pools have steps along one end, 2.1 m from the rim down to the floor.
export const POOL_STEPS = 2.1;
const bedOf = (b, x, z) => { if (!b.rim) return b.floor; const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z, u = dx * c - dz * s + b.hx; return u > POOL_STEPS || Math.abs(dx * s + dz * c) > 1.05 ? b.floor : b.rim + (b.floor - b.rim) * u / POOL_STEPS; };
// Stoops, porches and decks: rows of [x, z, turn, half width, z0, z1, y0, y1] in the frame of a front, level or rising towards z1.
export const setFloors = a => { F = a; steps = null; if (a) { steps = new Hash(16); for (let i = 0; i < a.length; i += 8) { const c = Math.cos(a[i + 2]), s = Math.sin(a[i + 2]), m = (a[i + 4] + a[i + 5]) / 2, r = hyp(a[i + 3], (a[i + 5] - a[i + 4]) / 2), x = a[i] + s * m, z = a[i + 1] + c * m; void c; steps.add(i, x - r, z - r, x + r, z + r); } } };
const stepAt = (x, z, top) => { let y = null; for (const i of steps.at(x, z)) { const c = Math.cos(F[i + 2]), s = Math.sin(F[i + 2]), dx = x - F[i], dz = z - F[i + 1], u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > F[i + 3] || v < F[i + 4] || v > F[i + 5]) continue; const h = F[i + 6] + (F[i + 7] - F[i + 6]) * (v - F[i + 4]) / (F[i + 5] - F[i + 4]); if (h <= top && (y === null || h > y)) y = h; } return y; };
const REACHX = [BOX[0] - 230, BOX[2] + 110, BOX[1] - 130, BOX[3] + 260];
// Arc length whose cross-section goes through the point, as the ribbon of the road is drawn (no jump inside of a bend); -1 off it.
// ASIDE is how far beside the middle it lies.
let ASIDE = 0;
const acrossAt = (s, x, z) => { const n = nearest(s, x, z), m = halfAt(s, n.q) + 0.02; if (n.d > m * 1.3) return -1; const last = s.T.length - 1; let q = -1; ASIDE = 0; { const a = s.p[n.i], t = s.T[n.i]; if (n.d <= m && n.q > 0 && n.q < s.len) { q = n.q; ASIDE = -(x - a[0]) * t[1] + (z - a[1]) * t[0]; } } for (const i of [n.i, n.i - 1, n.i + 1, n.i - 2, n.i + 2]) { if (i < 0 || i > last) continue; const a = s.p[i], t = s.T[i], u = (x - a[0]) * t[0] + (z - a[1]) * t[1], o = -(x - a[0]) * t[1] + (z - a[1]) * t[0], l = s.S[i + 1] - s.S[i], b = o * (s.N[i][0] * t[0] + s.N[i][1] * t[1]), e = l + o * (s.N[i + 1][0] * t[0] + s.N[i + 1][1] * t[1]), k = (u - b) / Math.max(0.01, e - b); if (Math.abs(o) > m || k < -0.02 || k > 1.02) continue; q = s.S[i] + clamp(k, 0, 1) * l; ASIDE = o; break; } return q; };
const linkAt = (x, z) => { for (const s of LINKS) { const l = link && link.get(s.id); if (!l) continue; const b = s.box ||= bounds(s.p); if (x < b[0] - 30 || x > b[2] + 30 || z < b[1] - 30 || z > b[3] + 30) continue; const q = acrossAt(s, x, z); if (q >= 0) return linkY(s, q, ASIDE); } return null; };
// The beach: seaward of the promenade; the sand has no kerb and runs on under the water.
export const sandX = z => { const n = SAND.length; if (z <= SAND[0][1] || z >= SAND[n - 1][1]) return 1e9; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (SAND[m][1] <= z) a = m; else b = m; } return SAND[a][0] + (SAND[b][0] - SAND[a][0]) * (z - SAND[a][1]) / (SAND[b][1] - SAND[a][1]); };
export const PROM = 4.2, onSand = (x, z) => x > sandX(z);
const lift = (x, z) => { const e = x - sandX(z); return e <= 0 ? CURB : e >= 1.2 ? -0.1 : CURB - 0.24 * e / 1.2; };
// The city's own surface at street level; null outside of it.
export function surfaceAt(x, z) {
    if (x < REACHX[0] || x > REACHX[1] || z < REACHX[2] || z > REACHX[3]) return null;
    const y = linkAt(x, z); if (y !== null) return y;
    if (COAST && x > sandX(z) + COAST.LIP && inside(x, z)) return COAST.beach().yAt(x, z);
    return inside(x, z) ? onRoad(x, z) ? groundY(x, z) : groundY(x, z) + lift(x, z) : null;
}
// yRef: height of the body that asks; the highest floor it can stand on wins (a pier over the beach, a porch over the lot).
export function floorAt(x, z, yRef = NaN) {
    if (x < REACHX[0] || x > REACHX[1] || z < REACHX[2] || z > REACHX[3]) return null;
    const top = yRef === yRef ? yRef + 0.7 : Infinity, p = pierAt(x, z); if (p && pierY(p) <= top) return pierY(p);
    const b = pools && basinAt(x, z), y = b ? bedOf(b, x, z) : surfaceAt(x, z); if (steps) { const h = stepAt(x, z, top); if (h !== null && (y === null || h > y || y > top)) return h; }
    return y;
}
export const withTown = heightAt => (x, z) => { const y = surfaceAt(x, z); return y === null ? heightAt(x, z) : y; };

// ---- water: the sea over the sand, the basins of fountains and pools
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        if (x < BOX[0] || x > BOX[2] || z < BOX[1] || z > BOX[3] || !inside(x, z)) return sea(x, z, out);
        const b = pools ? basinAt(x, z) : null, y = b ? 0 : surfaceAt(x, z), level = b ? b.level : 0, floor = b ? bedOf(b, x, z) : y; if (floor >= level) return null;
        const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = level; o.depth = level - floor; o.kind = b ? 'pool' : 'sea'; o.flow[0] = o.flow[1] = 0; return o;
    };
}
// At the end of the great pier the sea lies farther off the coast than the island lets one go: there one may.
export function hold(body, offshore) { const { x, z } = body.position; return x > 1990 && x < 2190 && z > 1090 && z < 1220 && offshore(x, z) < 165; }
// Where a towed car (or a swimmer who gives up) goes: the coast road.
export function landing(x, z) {
    if (x < BOX[0] || x > BOX[2] + 140 || z < BOX[1] - 40 || z > BOX[3]) return null; const s = byId.coast, n = nearest(s, x, z); if (n.d > 240) { const m = nearest(byId.palm, x, z); if (m.d > 200) return null; const a = along(byId.palm, clamp(m.q, 12, byId.palm.len - 12)); return { x: a.x + a.nx * 5, z: a.z + a.nz * 5, y: groundY(a.x, a.z), yaw: Math.atan2(a.tx, a.tz) }; }
    const a = along(s, clamp(n.q, 12, s.len - 12)); return { x: a.x + a.nx * 5, z: a.z + a.nz * 5, y: groundY(a.x + a.nx * 5, a.z + a.nz * 5), yaw: Math.atan2(a.tx, a.tz) };
}
export const SPAWN = [1172, 948], REGION = BOX;
if (COAST) COAST.bind({ SAND, sandX, inside, groundY, pierAt, onRoad });
void streetAt;
