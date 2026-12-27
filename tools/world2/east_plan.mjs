#!/usr/bin/env node
// T-051: solves the ground of Palm Harbour and draws its plan, once. Writes js/world2/east/field.js (heights of the ground every
// 16 m: the island's own hills, smoothed only as far as streets of a fair grade need, tied to Golden Shore, the bay city and the
// three roads that end here) and js/world2/east/lots.js (the buildings). `--check`: are both files up to date? `--field`: only the ground.
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.__VH_EAST = true;
const dir = new URL('../../js/world2/', import.meta.url), at = f => new URL('east/' + f, dir), read = f => { try { return readFileSync(at(f), 'utf8'); } catch { return ''; } }, was = { field: read('field.js'), lots: read('lots.js') };
const check = process.argv.includes('--check');
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, b64 = a => Buffer.from(Int16Array.from(a).buffer).toString('base64');
const load = f => import(new URL(f, dir));
// ---- the island as all the cities leave it
const { ROADS2, JUNCTIONS, DECKS } = await load('roads.js'), { bakeTerrain } = await load('terrain.js'), TOKYO = await load('tokyo/land.js'), WEST = await load('westcoast/land.js'), BAY = await load('bay/land.js');
const net = WEST.cut(TOKYO.cut(ROADS2, JUNCTIONS, DECKS)), terrain = bakeTerrain({ roads: net.roads, junctions: net.junctions }); BAY.dig(terrain); WEST.dig(terrain, net.roads);
const N = await load('east/net.js'), D = await load('east/data.js'), WN = await load('westcoast/net.js'), { heightAt } = terrain;
// ---- the ground on a grid of 8 m
const X0 = 1000, Z0 = 1650, S = 8, NX = 147, NZ = 95, H = new Float64Array(NX * NZ), T = new Float64Array(NX * NZ), W = new Float64Array(NX * NZ), inn = (x, z) => N.inRing(D.EDGE, x, z);
const ends = [];
{   // roads that end here: where, the direction away from the district, height, slope
    for (const id of ['vice', 'freeway', 'southcoast']) { const s = WN.byId[id], e = 14; ends.push([s.p[0][0], s.p[0][1], s.T[0][0], s.T[0][1], WEST.linkY(s, 0), (WEST.linkY(s, e) - WEST.linkY(s, 0)) / e]); }
    const P = terrain.profiles.get('C19–C20#0'), r = ROADS2.find(q => q.id === 'C19–C20#0'), [a, b] = r.pts, l = hyp(b[0] - a[0], b[1] - a[1]); ends.push([a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, P[0] + 0.03, clamp((P[2] - P[0]) / 16, -0.05, 0.05)]);
}
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * S, z = Z0 + j * S, k = j * NX + i, w = -WEST.depthIn(x, z), b = z > 1840 && x < 1480 ? BAY.inside(BAY.GROUND[0], x, z) ? 0 : BAY.toEdge(BAY.GROUND[0], x, z) : 99; T[k] = Math.max(1.6, heightAt(x, z)); W[k] = inn(x, z) ? 0.002 : 0.03;
    if (w < 9) { T[k] = WEST.groundY(x, z); W[k] = 9; } else if (w < 24 && ends.every(e => hyp(x - e[0], z - e[1]) > 90)) { T[k] = WEST.groundY(x, z); W[k] = 1.2 * (1 - (w - 9) / 16) + 0.004; } else if (b < 12) { T[k] = BAY.BASE + BAY.lift(x, z); W[k] = 9; } else for (const [ex, ez, tx, tz, h, m] of ends) if (hyp(x - ex, z - ez) < 22) { T[k] = h + m * ((x - ex) * tx + (z - ez) * tz); W[k] = 9; }
    // The boulevard lies low over the sea.
    const n = N.nearest(N.byId.shore, x, z); if (W[k] < 9 && n.d < 34) { const f = ss((n.q - 640) / 160), g = ss((n.q - 10) / 90); T[k] = (4.8 * g + 4.7 * (1 - g)) * (1 - f) + f * T[k]; W[k] = 0.02; }
    H[k] = T[k];
}
const val = (F, x, z) => { const u = clamp((x - X0) / S, 0, NX - 1.001), v = clamp((z - Z0) / S, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * NX + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + NX] * (1 - a) + F[k + NX + 1] * a) * b; };
const add = (x, z, d) => { const i0 = Math.round((x - X0) / S), j0 = Math.round((z - Z0) / S); for (let j = Math.max(0, j0 - 3); j <= Math.min(NZ - 1, j0 + 3); j++) for (let i = Math.max(0, i0 - 3); i <= Math.min(NX - 1, i0 + 3); i++) { const k = j * NX + i, r = hyp(X0 + i * S - x, Z0 + j * S - z) / 22; if (r < 1 && W[k] < 9) H[k] += d * (1 - r * r) ** 2; } };
const LIMIT = { ave: 0.05, drive: 0.06, street: 0.075 };
for (let it = 0; it < 3000; it++) {
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, w = W[k]; if (w >= 9) { H[k] = T[k]; continue; } const m = (H[k - 1] + H[k + 1] + H[k - NX] + H[k + NX]) / 4; H[k] += 0.9 * ((m + w * T[k] * 4) / (1 + w * 4) - H[k]); }
    for (const s of N.streets) { const lim = LIMIT[s.k], L = 16; for (let q = s.skip; q + L <= s.len; q += 8) { const a = N.along(s, q), b = N.along(s, q + L), d = val(H, b.x, b.z) - val(H, a.x, a.z), o = Math.abs(d) - lim * L; if (o > 0) { const e = Math.sign(d) * o * 0.4; add(a.x, a.z, e); add(b.x, b.z, -e); } } }
}
// ---- control points of the spline through it
const G = { x0: 1000, z0: 1650, step: 16, nx: 74, nz: 48 }, C = new Float64Array(G.nx * G.nz), want = new Float64Array(G.nx * G.nz); for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) want[j * G.nx + i] = C[j * G.nx + i] = val(H, G.x0 + i * 16, G.z0 + j * 16);
for (let it = 0; it < 60; it++) for (let j = 1; j < G.nz - 1; j++) for (let i = 1; i < G.nx - 1; i++) { const k = j * G.nx + i, g = (q, w) => w * (C[q - 1] + 4 * C[q] + C[q + 1]), v = (g(k - G.nx, 1) + g(k, 4) + g(k + G.nx, 1)) / 36; C[k] += 0.9 * (want[k] - v); }
const field = `// Written by tools/world2/east_plan.mjs: heights of the ground of Palm Harbour (B-spline control points, 1/200 m) and the roads
// that end there: x, z, direction away from the district, height, slope. Do not edit.
export const GRID = ${JSON.stringify(G)};
export const ENDS = ${JSON.stringify(ends.map(e => e.map(v => +v.toFixed(4))))};
// The same three roads of Golden Shore on their way here: [road, [from which metre on they lie on that city's ground, to which,
// heights and slopes at both ends]]; its worker does not know them (west.js).
export const LINKS = ${JSON.stringify(['vice', 'freeway', 'southcoast'].map(id => [id, Object.fromEntries(Object.entries(WEST.linkEnds().get(id)).map(([k, v]) => [k, +v.toFixed(5)]))]))};
export const GROUND = '${b64([...C].map(v => Math.round(v * 200)))}';
`;
if (check) { if (field !== was.field) { console.error('field.js is not what the plan gives'); process.exitCode = 1; } } else writeFileSync(at('field.js'), field);
if (process.argv.includes('--field')) process.exit();
// ---- the buildings
const L = await load('east/land.js'), Q = await load('east/plan.js'), out = [], taken = new N.Hash(32), solid = []; L.setPads([]);
const claim = R => { taken.add(solid.length, ...N.bounds(R)); solid.push(R); }, clash = R => { for (const i of taken.in(...N.bounds(R))) if (!Q.apart(R, solid[i])) return true; return false; };
for (const p of D.PARKS) claim([0, 1, 2, 3, 4, 5, 6, 7].map(i => [p.x + Math.sin(i * 0.785) * p.r, p.z + Math.cos(i * 0.785) * p.r]));
const good = h => {
    const R = Q.plotOf(h); if (clash(Q.plotOf({ ...h, l: h.l + 0.08, r: h.r + 0.08, back: h.back + 0.08, yard: h.yard + 0.05 }))) return false; const c = Math.cos(h.ry), s = Math.sin(h.ry), x0 = -h.w / 2 - h.l, x1 = h.w / 2 + h.r, z0 = -h.d - h.back, P = (u, v) => [h.x + u * c + v * s, h.z - u * s + v * c];
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { if (i % 6 && j % 6) continue; const [x, z] = P(x0 + (x1 - x0) * i / 6, z0 + (h.yard - z0) * j / 6); if (N.onPave(x, z) || N.onProm(x, z) || N.onRoad(x, z, 0.5) || L.depthIn(x, z) < 3) return false; }
    let lo = 99, hi = -99, a = 99, b = -99; for (let i = 0; i <= 4; i++) { const f = L.base(...P(-h.w / 2 + h.w * i / 4, h.yard)); a = Math.min(a, f); b = Math.max(b, f); for (let j = 0; j <= 3; j++) { const y = L.base(...P(x0 + (x1 - x0) * i / 4, z0 * j / 3)); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
    if (hi - lo > (h.f === 'mid' ? 4.2 : 10.4) || b - a > (h.f === 'mid' ? 2 : 2.6)) return false; const m = (a + b) / 2; h.pad = h.f === 'mid' ? b * 0.6 + a * 0.4 : clamp((lo + hi) / 2, m - 0.75, m + 0.95); return Math.min(...R.map(p => L.base(...p))) > 2.4 && Math.abs(h.pad - lo) < 5 && Math.abs(h.pad - hi) < 5;
};
const near = (x, z, r) => out.filter(o => hyp(o.x - x, o.z - z) < r), R = (a, b, k) => Q.noise(a, b, k);
function side(s, e, only = '', fill = false) {
    for (let q = s.skip + 4; q < s.len - 8;) {
        const at = N.along(s, q), mid0 = R(q, s.i * 5 + e, 12) < Q.belt(at.x + at.nx * e * 20, at.z + at.nz * e * 20), kind = only || (mid0 ? 'mid' : 'villa'); let done = null;
        for (const f of only ? [kind] : kind === 'mid' ? ['mid', 'villa'] : ['villa']) {
            const list = f === 'mid' ? Q.BLOCKS : Q.VILLAS, liked = k => R(q + k * 7, s.i + e, 2) - (f === 'villa' ? { estate: 0.5, modern: 0.3, tiled: list[k].name === 'patio' ? 0.5 : 0 }[list[k].style] - 0.07 * out.filter(o => o.f === f && o.kit === k).length : 0), order = list.map((_, k) => k).sort((a, b) => liked(a) - liked(b));
            const w0 = near(at.x + at.nx * e * 26, at.z + at.nz * e * 26, 62); if (f === 'villa' && Q.belt(at.x, at.z) > (fill ? 0.985 : 0.93)) continue;
            // A block takes the first design that fits; a villa tries its favourite design on every depth of plot, the white estates first.
            const depths = f === 'mid' ? [[5, 0], [2, 0]] : [[24, 0], [19, 0], [15.5, 0], [13, 0], [12, 2.5], [10.9, 3.5]], fresh = order.filter(k => !w0.some(o => o.f === f && o.kit === k && (!fill || hyp(o.x - at.x, o.z - at.z) < 40))), tries = f === 'mid' ? depths.flatMap(d => [...fresh, ...order.filter(k => !fresh.includes(k))].map(k => [k, d])) : fresh.flatMap(k => depths.map(d => [k, d]));
            for (const [k, [back, less]] of tries) {
                for (const big of f === 'mid' ? [1, 0.5, 0] : [0.9, 0.4, 0]) for (const off of [0, 0.8, 1.8, 3.2]) {
                    if (done) break; const T = list[k], w = T.w[0] + (T.w[1] - T.w[0]) * big, d = T.d[0] + (T.d[1] - T.d[0]) * big, strip = f === 'mid' ? 1.4 : 2.6, car = f === 'villa' && T.name === 'palazzo', l = car ? 4.4 : strip, r = strip, W = w + l + r, m = N.along(s, Math.min(s.len, q + W / 2)); if (q + W > s.len - 5) continue;
                    // The middle of a front on a bend: the chord between its ends.
                    const A = N.along(s, q), B = N.along(s, q + W), tx = B.x - A.x, tz = B.z - A.z, tl = hyp(tx, tz), nx = -tz / tl * e, nz = tx / tl * e, yard = f === 'mid' ? 1.6 : T.yard - less, o = N.halfAt(s, q + W / 2) + s.walk + 0.25 + off + yard, flip = car ? 1 : R(q, k, 3) < 0.5 ? 1 : -1, sh = (r - l) / 2 * (e > 0 ? 1 : -1);
                    const h = { f, kit: k, x: m.x + nx * o - tx / tl * sh, z: m.z + nz * o - tz / tl * sh, ry: Math.atan2(-nx, -nz), w, d, yard, back, l, r, flip, n: 0 }; if (!good(h)) continue; done = h;
                }
                if (done) break;
            }
            if (done) break;
        }
        if (!done) { q += 2; continue; }
        const h = done, b = Q.belt(h.x, h.z), g = R(h.x, h.z, 4), pick = (n, k) => { const used = near(h.x, h.z, 48).filter(o => o.f === h.f).map(o => o[k]); let v = Math.floor(R(h.x, h.z, k === 'col' ? 5 : 6) * n); for (let i = 0; i < n && used.includes(v); i++) v = (v + 1) % n; return v; };
        h.col = pick(h.f === 'mid' ? 8 : 10, 'col'); h.roof = Math.floor(R(h.x, h.z, 8) * 4); if (h.f === 'mid') h.n = clamp(Math.round(3.6 + 3.4 * ss((h.z - 1950) / 150) * b + 1.6 * g), 4, 8); h.seed = Math.floor(R(h.x, h.z, 7) * 30000); h.wall = Math.floor(R(h.x, h.z, 9) * 4); h.s = Math.floor(R(h.x, h.z, 10) * 48); out.push(h); claim(Q.plotOf(h)); q += h.w + h.l + h.r + (h.f === 'mid' ? 2 + 7 * (g < 0.3) : 0.35 + (1 - b) * 0.4);
    }
}
const SIDES = [['avenue', [1, -1]], ['shore', [-1]], ['court', [1, -1]], ['drive', [1, -1]], ['hibiscus', [1, -1]], ['citron', [1, -1]], ['terrace', [1, -1]], ['marina', [1, -1]], ['almond', [1, -1]], ['olive', [1, -1]], ['ridge', [1, -1]], ['crest', [1, -1]], ['breeze', [1, -1]]];
for (const [id, sides] of SIDES) for (const e of sides) side(N.byId[id], e);
// Once more for the gaps, with villas.
for (const [id, sides] of SIDES) for (const e of sides) side(N.byId[id], e, 'villa', true);
const data = b64(out.flatMap(h => [h.x * 12, h.z * 12, h.ry * 5000, h.w * 50, h.d * 50, 0, h.kit | (h.f === 'mid' ? 256 : 0), h.col | h.roof << 8, h.n | h.s << 8, h.seed, h.yard * 50, h.back * 50, Math.round(h.l * 10) | Math.round(h.r * 10) << 8, h.pad * 100, (h.flip < 0 ? 1 : 0) | h.wall << 1].map(Math.round)));
const lots = `// Written by tools/world2/east_plan.mjs: the buildings of Palm Harbour, 15 numbers each (see rows() in land.js). Do not edit.\nexport const LOTS = '${data}';\n`;
if (check) { if (lots !== was.lots) { console.error('lots.js is not what the plan gives'); process.exitCode = 1; } else console.log('plan up to date'); } else { writeFileSync(at('lots.js'), lots); console.log('villas', out.filter(h => h.f === 'villa').length, 'blocks', out.filter(h => h.f === 'mid').length); }
