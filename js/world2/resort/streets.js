// T-037: the ground of the cliff town, its paving, steps, walls, arches over lanes, jetties, the viaduct of the coast
// road and the rocks in the sea. Everything is cut from the plan (plan.js, land.js), so the picture, the floors and
// the colliders are one thing.
import { intervals, guarded, first, last, section, chunks, span, lamp } from './highway.js';
import { light, tile, mapped, dyed, pane, part, lin, L } from './geo.js';
import { along } from './net.js';
import { net, streets, squares, ground, isDeck } from './land.js';
import { ZONE, TERRACE, DEEP, tread, hills } from './ground.js';
import { heightFn } from '../terrain.js';
import { random, STACKS, ARCH, LANDMARKS } from './plan.js';
import { WALLS } from './types.js';

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
export const natural = (x, z) => heightFn(Math.max(-1664, x), z) + hills(x, z);
// One mesh each: [x0, x1, z0, z1].
export const TILES = [[-670, -400, -1500], [-400, -200, -1450], [-200, -20, -1385], [-20, 172, -1385], [172, 410, -1430]].flatMap(([a, b, x]) => [[-1770, x, a, b], [x, -1200, a, b]]);
const inBox = (b, x, z) => x >= b[0] && x < b[1] && z >= b[2] && z < b[3];

// ---- the land between the streets
const MEAN = { [L.SCRUB]: lin(0xb3ab6c), [L.ROCK]: lin(0xb7a081), [L.SAND]: lin(0xe3d2a8) };
const noise = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.071 + 1.3 * Math.sin(z * 0.043)) + 0.25 * Math.sin(z * 0.087 + 1.7 * Math.sin(x * 0.037 + 2));
// Layer and colour of open ground; towards the rim of the zone it takes the colours of the terrain mesh (clipmap.js).
function soil(x, z, h, up) {
    const rim = ease(Math.min(-1216 - x, z + 660, 404 - z) / 46), n = noise(x, z);
    let l, c;
    if (h < 2.7 && up > 0.72) { l = L.SAND; c = [0.73, 0.59, 0.34]; }
    else if (up < 0.80) { l = L.ROCK; const w = [0.50 + 0.10 * n, 0.375 + 0.07 * n, 0.23 + 0.05 * n]; c = [0.32, 0.29, 0.26].map((v, i) => mix(v, w[i], rim)); }
    else { l = L.SCRUB; const d = ease((h - 10) / 40), t = [mix(0.17, 0.39, d), mix(0.32, 0.38, d), mix(0.09, 0.13, d)], w = [0.20 + 0.16 * n, 0.27 + 0.07 * n, 0.085 + 0.045 * n]; c = t.map((v, i) => mix(v, w[i], rim)); }
    if (h < 0.3 && h > -0.8) { const f = 0.5 * Math.max(0, 1 - ((h + 0.24) / 0.56) ** 2); c = [mix(c[0], 0.88, f), mix(c[1], 0.92, f), mix(c[2], 0.93, f)]; }
    if (h < 0) { const k = 1 - Math.exp(h / 0.3), deep = 1 - Math.exp(h / 2.5); c = [c[0] - c[0] * k, mix(c[1], mix(0.26, 0.075, deep), k), mix(c[2], mix(0.27, 0.19, deep), k)]; }
    return { l, k: 0, t: 0, p: l === L.ROCK ? 90 : l === L.SAND ? 60 : 48, c: c.map((v, i) => Math.min(1, v / MEAN[l][i])) };
}
const RISER = tile(L.RUBBLE, 0xe2d2b4, 32), YARD = [tile(L.PAVING, 0xd8ccb4, 30), tile(L.COBBLE, 0xd6cab2, 26), tile(L.PAVING, 0xf6f2e8, 30)];
// Paved to the walls: round the churches and mills, and wherever houses stand on two sides within a few metres.
const PAVED = [[LANDMARKS.cathedral, 42], [LANDMARKS.brick, 25], [LANDMARKS.blue, 21], [LANDMARKS.hotelN, 27], [LANDMARKS.hotelS, 27], ...LANDMARKS.mills.map(m => [{ x: m[0], z: m[1] }, 11])];
const court = (town, x, z) => PAVED.some(([p, r]) => Math.hypot(p.x - x, p.z - z) < r) || [[7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, 5], [5, -5], [-5, -5]].reduce((n, [a, b]) => n + (town.houseAt(x + a, z + b) ? 1 : 0), 0) > 1;
// Ground runs on under the bridges of the coast road, but only where it lies well below them.
const under = (x, z) => z > 362 && ground.at(x, z) < (net.heightAt(x, z) ?? 0) - 2 ? q => isDeck(q, x, z) : null;
// No ground inside a house, and in the narrow gap between its front and the paving none higher than the paving: the land
// behind a house on a slope would come out through its doors and shop windows. Lots by cell of the ground grid, each
// with its four sides [x, z, normal outwards]; the first is the front, moved out by GAP.
const GAP = 0.6, LOTS = new WeakMap();
function lotsOf(town) {
    let grid = LOTS.get(town); if (grid) return grid;
    LOTS.set(town, grid = new Map()); const { x0, z0, step, nx } = ZONE;
    for (const h of town.houses) {
        const cx = h.q.reduce((v, p) => v + p[0], 0) / 4, cz = h.q.reduce((v, p) => v + p[1], 0) / 4, S = h.q.map((a, i) => { const b = h.q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], k = (a[0] - cx) * n[0] + (a[1] - cz) * n[1] < 0 ? -1 : 1, o = i ? -0.05 : GAP; return [a[0] + n[0] * k * o, a[1] + n[1] * k * o, n[0] * k, n[1] * k]; });
        const lot = { h, S, front: [h.q[0][0], h.q[0][1], S[0][2], S[0][3]] }, X = h.q.map(p => p[0]), Z = h.q.map(p => p[1]);
        for (let j = Math.floor((Math.min(...Z) - GAP - z0) / step); j <= (Math.max(...Z) + GAP - z0) / step; j++) for (let i = Math.floor((Math.min(...X) - GAP - x0) / step); i <= (Math.max(...X) + GAP - x0) / step; i++) { const k = j * nx + i; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(lot); }
    }
    return grid;
}
// Cuts a polygon by the lots: [polygon, house whose front it lies before or null].
function carve(P, lots) {
    const side = (P, [x, z, nx, nz], out) => { const R = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], k = out ? 1 : -1, p = k * ((a[0] - x) * nx + (a[1] - z) * nz), r = k * ((b[0] - x) * nx + (b[1] - z) * nz); if (p >= 0) R.push(a); if (p > 0 && r < 0 || p < 0 && r > 0) R.push(a.map((v, q) => v + (b[q] - v) * p / (p - r))); } return R; };
    const real = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return P.length > 2 && Math.abs(s) > 1e-3; };
    let list = [[P, null]];
    for (const { h, S, front } of lots) {
        const next = [];
        for (const [Q, low] of list) {
            if (S.some(([x, z, nx, nz]) => Q.every(p => (p[0] - x) * nx + (p[1] - z) * nz >= 0))) { next.push([Q, low]); continue; }
            let rest = Q; for (const e of S) { const o = side(rest, e, true); if (real(o)) next.push([o, low]); rest = side(rest, e, false); if (!real(rest)) break; }
            if (real(rest)) { const o = side(rest, front, true); if (real(o)) next.push([o, low || h]); }
        }
        list = next;
    }
    return list;
}
// Every piece of ground in a box: `face(P, m)` gets corners [x, y, z], `riser(a, b, y0a, y1a, y0b, y1b)` an upright wall
// of a terrace, its low side on the right of a -> b seen from above.
// `rough`: open ground in pieces of twice the size where that moves nothing by more than 25 cm.
export function eachGround(box, town, face, riser, rough = false) {
    const { x0, z0, step, nx, nz } = ZONE, half = step / 2, depth = new Map();
    const at = (i, j) => { const k = i * 4096 + j; let v = depth.get(k); if (v === undefined) { const x = x0 + i * half, z = z0 + j * half; depth.set(k, v = net.depth(x, z, under(x, z))); } return v; };
    const V = (i, j) => { const x = x0 + i * half, z = z0 + j * half; return [x, z, ground.smooth(x, z), ground.factor(x, z), at(i, j)]; };
    const lerp = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t);
    // part of a polygon where column q is below (keep < 0) or above v
    const cut = (P, q, v, below) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], p = below ? v - a[q] : a[q] - v, r = below ? v - b[q] : b[q] - v; if (p >= 0) out.push(a); if (p > 0 && r < 0 || p < 0 && r > 0) out.push(lerp(a, b, p / (p - r))); } return out; };
    const wide = new Map(), open = (i, j) => {
        const k = i * 4096 + j; let v = wide.get(k); if (v !== undefined) return v;
        v = i + 2 < nx && j + 2 < nz; const H = ground.h, h = (a, b) => H[(j + b) * nx + i + a];
        for (let a = 0; a <= 2 && v; a++) for (let b = 0; b <= 2 && v; b++) {
            const s = a / 2, t = b / 2, flat = t <= s ? h(0, 0) + (h(2, 0) - h(0, 0)) * (s - t) + (h(2, 2) - h(0, 0)) * t : h(0, 0) + (h(0, 2) - h(0, 0)) * (t - s) + (h(2, 2) - h(0, 0)) * s;
            if (h(a, b) < DEEP + 0.01 || Math.abs(h(a, b) - flat) > 0.25 || at(2 * (i + a), 2 * (j + b)) > -1.4 || town.houseAt(x0 + (i + a) * step, z0 + (j + b) * step)) v = false;
        }
        if (v) { const x = x0 + (i + 1) * step, z = z0 + (j + 1) * step; v = [[x - 6, z], [x + 6, z], [x, z - 6], [x, z + 6]].every(p => inBox(box, ...p)); }
        wide.set(k, v); return v;
    };
    // under one house or another: nothing of it can be seen
    const hidden = ([A, B, C]) => [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33]].every(([a, b, c]) => town.houseAt(A[0] * a + B[0] * b + C[0] * c, A[1] * a + B[1] * b + C[1] * c));
    const LOT = lotsOf(town), EDGE = rough ? 0.45 : -0.1;          // the rough level runs on under the edge of the paving
    for (let j = 0; j < nz - 1; j++) {
        const cz = z0 + (j + 0.5) * step; if (cz < box[2] || cz >= box[3]) continue;
        for (let i = 0; i < nx - 1; i++) {
            const cx = x0 + (i + 0.5) * step, k = j * nx + i, H = ground.h; if (cx < box[0] || cx >= box[1]) continue;
            if (Math.max(H[k], H[k + 1], H[k + nx], H[k + nx + 1]) < DEEP + 0.01) continue;
            let most = -9, least = 9, full = true; for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) { const d = at(2 * i + a, 2 * j + b); most = Math.max(most, d); least = Math.min(least, d); if (full && !town.houseAt(cx + (a - 1) * half, cz + (b - 1) * half)) full = false; }
            if (least > 0.3 || full) continue;
            let built = 0; for (const [a, b] of [[3.2, 0], [-3.2, 0], [0, 3.2], [0, -3.2]]) if (town.houseAt(cx + a, cz + b)) built++;
            const big = rough && open(i & ~1, j & ~1); if (big && (i & 1 || j & 1)) continue;
            const fine = !rough && most > -0.1 && least < -0.1 ? 2 : 1, w = big ? 4 : 2 / fine, mid = ground.factor(cx, cz) > 0.35, yard = mid && (built > 1 || built && most > -1.45 || most > -0.6) || court(town, cx, cz) ? cz < (cx < -1480 ? -218 : -258) ? 3 : cz > 150 ? 2 : 1 : 0;
            for (let a = 0; a < fine; a++) for (let b = 0; b < fine; b++) {
                const A = V(2 * i + a * w, 2 * j + b * w), B = V(2 * i + (a + 1) * w, 2 * j + b * w), C = V(2 * i + (a + 1) * w, 2 * j + (b + 1) * w), D = V(2 * i + a * w, 2 * j + (b + 1) * w);
                for (const tri of [[A, C, B], [A, D, C]]) {
                    if (built && hidden(tri)) continue;
                    let whole = tri; if (whole.some(p => p[4] > EDGE)) whole = cut(whole, 4, EDGE, true); if (whole.length < 3) continue;
                    for (const [P, low] of LOT.has(k) ? carve(whole, LOT.get(k)) : [[whole, null]]) {
                    if (low) { face(P.map(p => [p[0], Math.min(p[2], net.heightAt(p[0] + low.nx * 0.5, p[1] + low.nz * 0.5, null, 0.5) ?? low.base) - (p[4] > -0.1 && rough ? 0.12 : 0.02), p[1]]), yard); continue; }
                    const h0 = Math.min(...P.map(p => p[2])), h1 = Math.max(...P.map(p => p[2])), step_ = Math.max(...P.map(p => p[3])) > 0.02;
                    if (h1 < DEEP) continue;
                    if (!step_) { face(P.map(p => [p[0], p[2] - (p[4] > -0.1 && rough ? 0.12 : 0), p[1]]), yard); continue; }
                    const e = tri[1], f = tri[2], o = tri[0], ux = e[0] - o[0], uz = e[1] - o[1], vx = f[0] - o[0], vz = f[1] - o[1], q = ux * vz - uz * vx, gx = ((e[2] - o[2]) * vz - (f[2] - o[2]) * uz) / q, gz = ((f[2] - o[2]) * ux - (e[2] - o[2]) * vx) / q;
                    for (let n = Math.floor(h0 / TERRACE); n <= Math.floor(h1 / TERRACE); n++) {
                        let R = n * TERRACE > h0 ? cut(P, 2, n * TERRACE, false) : P; if ((n + 1) * TERRACE < h1) R = cut(R, 2, (n + 1) * TERRACE, true); if (R.length < 3) continue;
                        face(R.map(p => [p[0], p[2] + p[3] * (tread(n) - p[2]) - (p[4] > -0.1 && rough ? 0.12 : 0), p[1]]), yard);
                        if (n * TERRACE <= h0) continue;
                        const E = R.filter(p => Math.abs(p[2] - n * TERRACE) < 1e-5); if (E.length < 2) continue;
                        let [s, t] = E, y = n * TERRACE; const lo = p => y + p[3] * (tread(n - 1) - y), hi = p => y + p[3] * (tread(n) - y);
                        if ((t[0] - s[0]) * -gz + (t[1] - s[1]) * gx < 0) [s, t] = [t, s];      // from the low side: s on the left
                        if (Math.max(s[3], t[3]) > 0.04) riser([s[0], s[1]], [t[0], t[1]], lo(s), hi(s), lo(t), hi(t), yard);
                    }
                    }
                }
            }
        }
    }
}
// lod 2: as walked on. 1: open ground coarser. 0: from afar, 8 m squares under the paving, no steps.
export function* buildGround(g, box, town, lod = 2) {
    let n = 0;
    if (lod === 0) {
        const { x0, z0, step, nx, nz } = ZONE, P = (i, j) => { const x = x0 + i * step, z = z0 + j * step, d = net.depth(x, z, under(x, z)); return [x, ground.smooth(x, z) - (d > -1.45 ? 1.1 : 0.25), z]; };
        for (let j = 0; j + 2 < nz; j += 2) for (let i = 0; i + 2 < nx; i += 2) {
            const cx = x0 + (i + 1) * step, cz = z0 + (j + 1) * step; if (!inBox(box, cx, cz)) continue;
            const Q = [P(i, j), P(i, j + 2), P(i + 2, j + 2), P(i + 2, j)]; if (Math.max(...Q.map(p => p[1])) < DEEP + 0.3) continue;
            const yard = ground.factor(cx, cz) > 0.35 && court(town, cx, cz) ? whiteAt(cx, cz) ? 3 : cz > 150 ? 2 : 1 : 0;
            for (const [a, b, c] of [[Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]]) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], y = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, y, ux * vy - uy * vx); g.facet(a, b, c, yard ? YARD[yard - 1] : soil((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3, (a[1] + b[1] + c[1]) / 3, y / l)); }
        }
        yield 0; return;
    }
    eachGround(box, town, (P, yard) => {
        for (let k = 1; k < P.length - 1; k++) {
            const a = P[0], b = P[k], c = P[k + 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], y = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, y, ux * vy - uy * vx);
            if (l < 1e-4) continue;
            g.facet(a, b, c, yard && y / l > 0.7 ? YARD[yard - 1] : soil((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3, (a[1] + b[1] + c[1]) / 3, y / l)); n++;
        }
    }, (a, b, a0, a1, b0, b1, yard) => { const m = yard === 3 ? WHITE_WALL : RISER; g.panel([a[0], a0 - 0.05, a[1]], [b[0], b0 - 0.05, b[1]], [b[0], b1, b[1]], [a[0], a1, a[1]], m); }, lod < 2);
    yield n;
}

// ---- paving
const WHITE_WALL = tile(L.STUCCO, 0xf7f3ea, 40), ORDER = { prom: 1, mole: 1, main: 2, lane: 3, pier: 5, step: 4 };
const rank = id => id >= streets.length ? 0 : ORDER[streets[id].k];
const above = id => { const r = rank(id); return q => q === id || rank(q) > r || rank(q) === r && q > id; };
const whiteAt = (x, z) => z < (x < -1480 ? -218 : -258), redAt = (x, z) => z > (x < -1440 ? 176 : x < -1352 ? 150 : 30);
const STONE = { w: tile(L.PAVING, 0xf4efe4, 34), h: tile(L.COBBLE, 0xe2d6be, 30), o: tile(L.PAVING, 0xd9bf9e, 30), edge: tile(L.PAVING, 0xcfc4ae, 24), main: tile(L.COBBLE, 0xc9bda8, 24), prom: tile(L.PAVING, 0xefe3cc, 40), road: tile(L.ASPHALT, 0xd8d6d2, 50), line: tile(L.PLASTER, 0xf0ece0, 30), stairs: tile(L.PAVING, 0xe6d9c2, 24) };
// Points across a street at s: offsets o, with the height of the blended net; 3 cm lower inside a street of higher rank.
function row(st, id, s, O, sink = 0) {
    const a = along(st, Math.max(0, s - 0.9)), b = along(st, Math.min(st.length, s + 0.9)), c = along(st, s), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, X = -dz / l, Z = dx / l, up = above(id);
    return O.map(o => { const x = c.x + X * o, z = c.z + Z * o, q = o * 0.995, y = net.heightAt(c.x + X * q, c.z + Z * q) ?? c.y, d = net.depth(x, z, up); return [x, y - sink - (d > 0 ? Math.min(0.03, 0.01 + d * 0.05) : 0), z, d]; });
}
export function* buildStreets(g, box, lod = 2) {
    const fine = lod === 2;
    for (let id = 0; id < streets.length; id++) {
        const st = streets[id]; if (st.halfAt) continue; const out = st.n === 'coastN' || st.n === 'coastS'; if (st.k === 'pier') { pier(g, st, box); continue; }
        const h = st.half, O = !lod && !out ? [h, -h] : !fine && !out && st.k !== 'step' && st.k !== 'prom' ? [h, 0, -h] : st.k === 'step' ? [h, 0, -h] : out ? [h, h - 1.3, h - 1.5, 0.08, -0.08, 1.5 - h, 1.3 - h, -h] : st.k === 'prom' ? [h, h - 0.5, h - 4.4, h - 4.8, 0, 4.8 - h, 4.4 - h, 0.5 - h, -h] : [h, h - 0.45, 0, 0.45 - h, -h], sink = st.k === 'step' ? 0.09 : 0, plain = !lod && !out;
        const N = Math.max(1, Math.round(st.length / (out ? 4 : fine ? 2.5 : lod ? 4 : 7))); let last = null;
        for (let i = 0; i <= N; i++) {
            const s = st.length * i / N, R = row(st, id, s, O, sink), c = R[Math.floor(O.length / 2)];
            if (last && inBox(box, c[0], c[2])) for (let k = 0; k < O.length - 1; k++) {
                const a = last[k], b = last[k + 1], d = R[k], e = R[k + 1]; if (Math.min(a[3], b[3], d[3], e[3]) > 0.35) continue;
                const zone = whiteAt(c[0], c[2]) ? 'w' : redAt(c[0], c[2]) ? 'o' : 'h', side = O.length > 3 && (k === 0 || k === O.length - 2); let m;
                if (out) m = k === 1 || k === 5 || k === 3 && i % 3 === 0 ? STONE.line : STONE.road;
                else if (plain) m = st.k === 'step' ? STONE.stairs : st.k === 'prom' || st.k === 'mole' ? STONE.prom : st.k === 'main' ? STONE.main : STONE[zone];
                else if (st.k === 'step') { const v0 = (s - st.length / N) * 0.28, v1 = s * 0.28; g.panel(a, d, e, b, { ...mapped(L.PAVING, STONE.stairs.c) }, [[k ? 0.8 : 0, v0], [k ? 0.8 : 0, v1], [k ? 1.6 : 0.8, v1], [k ? 1.6 : 0.8, v0]]); continue; }
                else if (st.k === 'prom') m = k === 3 || k === 4 ? STONE.main : k === 2 || k === 5 || side ? STONE.edge : STONE.prom;
                else m = side ? STONE.edge : st.k === 'mole' ? STONE.prom : st.k === 'main' ? STONE.main : STONE[zone];
                g.panel(a, d, e, b, m);
            }
            last = R;
        }
    }
    yield;
    const FLOOR = { cathedral: tile(L.PLAZA, 0xeec9a4, 62), market: tile(L.PLAZA, 0xf6e8cc, 70), brick: tile(L.BRICK, 0xd8a888, 20), blue: tile(L.PAVING, 0xffffff, 30), mills: tile(L.COBBLE, 0xf4efe4, 26), white: tile(L.PLAZA, 0xffffff, 56), palms: tile(L.PLAZA, 0xf0dcb4, 44), lemon: tile(L.PAVING, 0xfff2d2, 26), well: tile(L.BRICK, 0xdcb08c, 22), wash: tile(L.COBBLE, 0xe6dcc6, 22) };
    squares.forEach((q, k) => {
        if (!inBox(box, q.x, q.z)) return;
        const n = lod ? Math.max(20, Math.round(q.r * 2.4)) : 12, m = FLOOR[q.key] || STONE.prom, R = (lod ? [0, 0.4, 0.72, 0.93, 1] : [0, 1]).map(t => t * q.r), P = (r, a) => { const x = q.x + Math.sin(a) * r * 0.998, z = q.z + Math.cos(a) * r * 0.998; return [x, (net.heightAt(x, z) ?? q.y) + 0.022, z]; };
        for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; for (let j = 1; j < R.length; j++) { const w = lod && (j === 4 || j === 1 && q.r > 9) ? STONE.edge : m; if (j === 1) g.facet(P(0, 0), P(R[1], a), P(R[1], b), w); else g.panel(P(R[j - 1], a), P(R[j], a), P(R[j], b), P(R[j - 1], b), w); } }
        void k;
    });
    yield;
}
// Real steps, near the camera only: treads on the slope of the lane, risers between them.
export function buildSteps(g, inside) {
    streets.forEach((st, id) => {
        if (st.k !== 'step') return;
        const up = above(id), H = s => { const c = along(st, s); return net.heightAt(c.x, c.z) ?? c.y; };
        let s0 = 0, y0 = H(0), prev = null;
        for (let s = 0.25; s <= st.length + 0.001; s += 0.25) {
            const e = Math.min(st.length, s), y = H(e); if (Math.abs(y - y0) < 0.165 && e - s0 < 2.4 && e < st.length) continue;
            const m = along(st, (s0 + e) / 2);
            if (inside(m.x, m.z) && net.depth(m.x, m.z, up) < 0.1) {
                const flat = Math.abs(y - y0) < 0.12, t = (y0 + y) / 2, A = row(st, id, s0, [st.half, -st.half]), B = row(st, id, e, [st.half, -st.half]), w = whiteAt(m.x, m.z), M = w ? STONE.w : STONE.stairs, a = flat ? y0 : t, b = flat ? y : t;
                const P = [[A[0][0], a, A[0][2]], [B[0][0], b, B[0][2]], [B[1][0], b, B[1][2]], [A[1][0], a, A[1][2]]]; g.panel(...P, M);
                const edge = prev !== null ? prev : a - 0.1, c = w ? WHITE_WALL : STONE.edge; if (Math.abs(edge - a) > 0.02) { const p = P[0], q = P[3]; a > edge ? g.panel([q[0], edge, q[2]], [p[0], edge, p[2]], p, q, c) : g.panel(p, q, [q[0], edge, q[2]], [p[0], edge, p[2]], c); }
                prev = b;
            } else prev = null;
            s0 = e; y0 = y;
        }
    });
}
// Timber jetties on piles; slipways of stone that run down into the water.
function pier(g, st, box) {
    const mid = along(st, st.length / 2); if (!inBox(box, mid.x, mid.z)) return;
    const slip = st.n.startsWith('slip'), top = slip ? tile(L.STONE, 0xd9cdb8, 40) : mapped(L.TIMBER, 0xd8b48a), side = slip ? tile(L.STONE, 0xc4b8a2, 40) : tile(L.TIMBER, 0x9a7448, 20), N = Math.ceil(st.length / 2.6), id = streets.indexOf(st), h = st.half;
    let last = null;
    for (let i = 0; i <= N; i++) {
        const s = st.length * i / N, R = row(st, id, s, [h, -h]); if (last) {
            const [a, b] = last, [d, e] = R, u = (s - st.length / N) / 2.6, v = s / 2.6, foot = p => slip ? -4 : p[1] - 0.34;
            if (Math.min(a[3], b[3], d[3], e[3]) < 0.2) { g.panel(a, d, e, b, top, [[0, u], [0, v], [1, v], [1, u]]); g.panel([d[0], foot(d), d[2]], d, a, [a[0], foot(a), a[2]], side); g.panel([b[0], foot(b), b[2]], b, e, [e[0], foot(e), e[2]], side); }
        }
        if (!slip && i % 2 === 0 && s > 8) for (const p of R) { g.cylinder(p[0], -6, p[2], 0.16, 0.15, 6 + p[1] + 0.5, 6, tile(L.TIMBER, 0x7a5a38, 14)); }
        last = R;
    }
    const [a, b] = last; if (!slip) g.panel([b[0], b[1] - 0.34, b[2]], b, a, [a[0], a[1] - 0.34, a[2]], side);
}

// ---- walls along the paving
export const THICK = { quay: 0.55, kerb: 0.5, guard: 0.32, deck: 0.35, retain: 0.4, parapet: 0.34, garden: 0.3 };
// Neighbouring pieces of a wall that lie in one line and on one slope, joined (at most four).
function longer(walls, most = 4, slack = 0.2, turn = 0.992) {
    const out = []; let last = null, n = 0;
    for (const w of walls) {
        const a = last, l = a && Math.hypot(a.bx - a.ax, a.bz - a.az), m = Math.hypot(w.bx - w.ax, w.bz - w.az);
        if (a && n < most && a.st === w.st && a.kind === w.kind && a.white === w.white && a.high === w.high && Math.hypot(a.bx - w.ax, a.bz - w.az) < 0.05 && a.nx * w.nx + a.nz * w.nz > turn && Math.abs(a.ya + (w.yb - a.ya) * l / (l + m) - a.yb) < slack) { out[out.length - 1] = last = { ...a, bx: w.bx, bz: w.bz, yb: w.yb, foot: Math.min(a.foot, w.foot) }; const k = 1 / Math.hypot(a.nx + w.nx, a.nz + w.nz); last.nx = (a.nx + w.nx) * k; last.nz = (a.nz + w.nz) * k; n++; }
        else { out.push(last = w); n = 1; }
    }
    return out;
}
// The back of a wall at one of its ends: mitred with the next piece of the same street, so that no gap opens in a bend.
function mitres(walls) {
    const key = (x, z) => Math.round(x * 20) * 1e6 + Math.round(z * 20), ends = new Map();
    for (const w of walls) for (const k of [key(w.ax, w.az), key(w.bx, w.bz)]) { const e = ends.get(k); if (e) e.push(w); else ends.set(k, [w]); }
    return (w, x, z, t) => {
        let nx = 0, nz = 0; for (const o of ends.get(key(x, z))) if (o.st === w.st) { nx += o.nx; nz += o.nz; }
        const l = Math.hypot(nx, nz), c = l ? (nx * w.nx + nz * w.nz) / l : 0, k = c > 0.5 ? t / c / l : 0; return k ? [x + nx * k, z + nz * k] : [x + w.nx * t, z + w.nz * t];
    };
}
export function buildWalls(g, box, town, lod = 2) {
    const fine = lod === 2, walls = fine ? town.walls : lod ? longer(town.walls) : longer(town.walls, 8, 0.7, 0.95), outer = mitres(walls);
    const M = { stone: tile(L.RUBBLE, 0xecdcbc, 34), quay: tile(L.STONE, 0xe4d8c0, 40), white: WHITE_WALL, cap: tile(L.PLASTER, 0xe2d6bf, 24), warm: tile(L.STUCCO, 0xe6bf8a, 40), rose: tile(L.STUCCO, 0xd99a78, 40), brick: tile(L.BRICK, 0xd8a483, 18), concrete: tile(L.STONE, 0xd4cab8, 60) }, rnd = random(9);
    for (const w of walls) {
        const x = (w.ax + w.bx) / 2, z = (w.az + w.bz) / 2, r = rnd(); if (!inBox(box, x, z)) continue;
        const t = THICK[w.kind], [ax, az] = outer(w, w.ax, w.az, t), [bx, bz] = outer(w, w.bx, w.bz, t);
        // seen from the street the wall runs from p to q, left to right (its face looks along -n)
        const l2r = (w.bx - w.ax) * -w.nz + (w.bz - w.az) * w.nx > 0, p = l2r ? [w.ax, w.az, w.ya, ax, az] : [w.bx, w.bz, w.yb, bx, bz], q = l2r ? [w.bx, w.bz, w.yb, bx, bz] : [w.ax, w.az, w.ya, ax, az];
        const seed = Math.floor((w.st * 7 + Math.floor(Math.hypot(w.ax - streets[0].p[0][0], w.az) / 17)) % 5), m = w.white ? M.white : w.kind === 'quay' || w.kind === 'kerb' ? M.quay : w.kind === 'deck' || w.kind === 'guard' ? M.concrete : w.kind === 'garden' ? [M.stone, M.warm, M.stone, M.rose, M.brick][seed] : redAt(x, z) && seed > 2 ? M.brick : M.stone, h = w.high, cap = w.white ? M.white : M.cap;
        if (!lod && w.kind !== 'quay' && w.kind !== 'deck' && w.kind !== 'kerb' && !(w.kind === 'retain' && h > 1.3)) continue;
        const P = (c, k, y) => [k ? c[3] : c[0], y, k ? c[4] : c[1]], a1 = p[2] + h, b1 = q[2] + h;
        if (lod || w.kind === 'retain') g.panel(P(p, 0, p[2] - 0.25), P(q, 0, q[2] - 0.25), P(q, 0, b1), P(p, 0, a1), m);
        g.panel(P(p, 0, a1), P(q, 0, b1), P(q, 1, b1), P(p, 1, a1), cap);
        if (!lod && w.kind === 'retain') continue;
        const back = w.kind === 'retain' ? Math.min(a1, b1) - 0.9 : w.foot; g.panel(P(q, 1, back), P(p, 1, back), P(p, 1, a1), P(q, 1, b1), m);
        if (!fine) continue;
        // coping that stands out a little, boulders at the foot of the quay
        if ((w.kind === 'quay' || w.kind === 'parapet') && !w.white) { const o = 0.07, e = c => [c[0] - w.nx * o, c[1] - w.nz * o], pe = e(p), qe = e(q); g.panel([pe[0], a1 - 0.02, pe[1]], [qe[0], b1 - 0.02, qe[1]], [qe[0], b1 + 0.07, qe[1]], [pe[0], a1 + 0.07, pe[1]], cap); g.panel([pe[0], a1 + 0.07, pe[1]], [qe[0], b1 + 0.07, qe[1]], P(q, 1, b1 + 0.07), P(p, 1, a1 + 0.07), cap); }
        if (w.kind === 'quay' || w.kind === 'kerb') { const s = 0.7 + r * 0.9; boulder(g, x + w.nx * (t + 0.5 + r * 0.8), -0.5 + r * 0.5, z + w.nz * (t + 0.5 + r * 0.8), s, r * 97, 0.75); if (r > 0.45) boulder(g, x + w.nx * (t + 2.0 + r) + w.nz * 1.1, -0.9 + r * 0.6, z + w.nz * (t + 2.0 + r) - w.nx * 1.1, s * 0.8, r * 51, 0.7); }
    }
}
function boulder(g, x, y, z, r, seed, flat = 0.8) {
    const n = 5, m = tile(L.ROCK, 0xd8c8ac, 40, 0.8 + 0.2 * Math.abs(Math.sin(seed))), R = (k, t, s) => { const a = k / n * TAU + seed, q = r * s * (0.8 + 0.35 * Math.sin(k * 2.7 + seed * 3)); return [x + Math.sin(a) * q, y + t * r * flat, z + Math.cos(a) * q]; };
    for (let k = 0; k < n; k++) { g.facet(R(k, -0.5, 1), R(k + 1, -0.5, 1), R(k + 1, 0.45, 0.72), m); g.facet(R(k, -0.5, 1), R(k + 1, 0.45, 0.72), R(k, 0.45, 0.72), m); g.facet(R(k, 0.45, 0.72), R(k + 1, 0.45, 0.72), [x, y + 0.75 * r * flat, z], m); }
}

// ---- over the lanes: rooms on arches, thin arches between the houses, washing
export function buildSpans(g, box, town, near = true) {
    const CLOTH = [0xf7f3ea, 0xd9584a, 0x3f7fae, 0xf0c05a, 0x86b06a, 0xf3e4d0], rnd = random(5);
    for (const [x, y, z, ry, len, deep, kind, wall, zi] of town.spans) {
        const r = rnd(); if (!inBox(box, x, z)) continue;
        const c = Math.cos(ry), s = Math.sin(ry), zone = 'hwo'[zi], h = len / 2 + 0.32, P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c], hue = zone === 'w' ? 0xf7f3ea : WALLS[zone][wall % WALLS[zone].length], m = tile(zone === 'o' ? L.BRICK : L.STUCCO, hue, zone === 'o' ? 18 : 40), trim = tile(L.PLASTER, 0xe8dcc4, 24);
        if (kind === 2) {
            if (!near) continue;
            g.tube([P(-h, 0.1, 0), P(0, -0.12, 0), P(h, 0.1, 0)], 0.012, 3, tile(L.PLASTER, 0xe8e4da, 20));
            for (let u = -h + 0.7, i = 0; u < h - 0.7; i++) { const w = 0.35 + ((i * 7 + r * 10) % 5) * 0.09, t = 0.5 + ((i * 5 + r * 9) % 4) * 0.16, k = tile(L.STUCCO, CLOTH[Math.floor(i * 2.3 + r * 6) % 6], 30), sag = -0.1; g.panel(P(u, sag - t, 0.02), P(u + w, sag - t, 0.05), P(u + w, sag, 0), P(u, sag, 0), k); g.panel(P(u + w, sag - t, 0.05), P(u, sag - t, 0.02), P(u, sag, 0), P(u + w, sag, 0), k); u += w + 0.16; }
            continue;
        }
        const d = deep / 2, top = kind ? 1.0 : 3.15, rise = Math.min(1.1, len * 0.22), n = near ? 8 : 4, A = i => { const t = i / n * 2 - 1; return [t * h, -rise + rise * Math.sqrt(Math.max(0, 1 - t * t * 0.96))]; };
        for (let i = 0; i < n; i++) { const [u0, v0] = A(i), [u1, v1] = A(i + 1); g.panel(P(u0, v0, d), P(u1, v1, d), P(u1, top, d), P(u0, top, d), m); g.panel(P(u1, v1, -d), P(u0, v0, -d), P(u0, top, -d), P(u1, top, -d), m); g.panel(P(u0, v0, -d), P(u1, v1, -d), P(u1, v1, d), P(u0, v0, d), trim); }
        if (kind) { g.panel(P(-h, top, d), P(h, top, d), P(h, top, -d), P(-h, top, -d), trim); continue; }
        // the room: a tiled roof and a window on both sides
        const R = [mapped(L.TILES)], e = d + 0.35, uv = [[0, 1.0], [h * 0.8, 1.0], [h * 0.8, 0], [0, 0]]; g.panel(P(-h, top - 0.1, e), P(h, top - 0.1, e), P(h, top + 0.8, 0), P(-h, top + 0.8, 0), R[0], uv); g.panel(P(h, top - 0.1, -e), P(-h, top - 0.1, -e), P(-h, top + 0.8, 0), P(h, top + 0.8, 0), R[0], uv);
        for (const q of [1, -1]) for (const u of len > 5 ? [-1.1, 1.1] : [0]) { const o = q * (d + 0.03), F = (a, b, k = 0) => P(q * a + u, b, o + q * k); g.panel(F(-0.62, 0.62), F(0.62, 0.62), F(0.62, 2.28), F(-0.62, 2.28), trim); g.panel(F(-0.48, 0.76, 0.02), F(0.48, 0.76, 0.02), F(0.48, 2.14, 0.02), F(-0.48, 2.14, 0.02), pane(Math.floor(r * 250) + q), part(0, 0)); }
    }
}

// ---- the coast road outside the town, and what stands in the sea
export function* buildCoast(g, which, town) {
    if (typeof which === 'number') {
        yield* buildHighway(g, streets.find(s => s.n === 'coastS'), which);
        return;
    }
    const box = [-1800, -500, which === 'N' ? -1540 : 410, which === 'N' ? -670 : 1520], id = streets.findIndex(s => s.n === 'coast' + which), st = streets[id];
    // The parts inside the zone are in the tiles; here everything else.
    const all = { 0: -1e9, 1: 1e9, 2: -1e9, 3: 1e9 }, inTile = (x, z) => TILES.some(b => inBox(b, x, z)); void box; void all;
    const h = st.half, O = [h, h - 1.3, h - 1.5, 0.08, -0.08, 1.5 - h, 1.3 - h, -h], N = Math.round(st.length / 4); let last = null;
    for (let i = 0; i <= N; i++) {
        const s = st.length * i / N, R = row(st, id, s, O), c = R[4];
        if (last && !inTile(c[0], c[2])) for (let k = 0; k < O.length - 1; k++) g.panel(last[k], R[k], R[k + 1], last[k + 1], k === 1 || k === 5 || k === 3 && i % 3 === 0 ? STONE.line : STONE.road);
        last = R;
    }
    yield;
    if (which === 'S') {
        // The viaduct: piers with arches between them, down to the rock or into the sea.
        const m = tile(L.STONE, 0xe0d4be, 60), dark = tile(L.STONE, 0xc9bda8, 60), span = 24;
        for (let s = 0; s < st.length; s += span) {
            const c = along(st, s), l = Math.hypot(c.dx, c.dz) || 1, dx = c.dx / l, dz = c.dz / l; if (!isDeck(id, c.x, c.z)) continue;
            const g0 = Math.min(...[-h, 0, h].map(o => natural(c.x + dz * o, c.z - dx * o))), foot = Math.max(-34, g0 - 1), y = c.y - 1.5; if (y - g0 > 1) g.box(c.x, (foot + y) / 2, c.z, h - 0.5, (y - foot) / 2, 1.3, m, Math.atan2(-dz * -1, dx) + Math.PI / 2 + 0, 'frbl');
            const n = 6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, f = t => { const e = along(st, Math.min(st.length, s + t * span)), k = Math.hypot(e.dx, e.dz) || 1; return { x: e.x, z: e.z, nx: e.dz / k, nz: -e.dx / k, y: e.y - 1.5 - 7 * (2 * t - 1) ** 4 }; }, a = f(t0), b = f(t1), q = h - 0.5, V = (p, o, yy) => [p.x + p.nx * o, yy, p.z + p.nz * o]; const e1 = along(st, Math.min(st.length, s + t1 * span)).y - 1.4, e0 = along(st, Math.min(st.length, s + t0 * span)).y - 1.4;
                g.panel(V(a, q, a.y), V(a, q, e0), V(b, q, e1), V(b, q, b.y), m); g.panel(V(b, -q, b.y), V(b, -q, e1), V(a, -q, e0), V(a, -q, a.y), m); g.panel(V(b, q, b.y), V(b, -q, b.y), V(a, -q, a.y), V(a, q, a.y), dark); }
            yield;
        }
    }
    void town;
}
export function buildRocks(g) {
    const M = s => tile(L.ROCK, 0xf0dcb8, 90, s);
    for (const [x, z, r, h, seed] of STACKS) {
        const foot = Math.min(-3, natural(x, z) - 1), n = h > 6 ? 9 : 6, T = h > 6 ? [0, 0.16, 0.34, 0.55, 0.78, 0.93, 1] : [0, 0.6, 1], W = h > 6 ? [1.25, 1.12, 0.94, 0.86, 0.66, 0.5, 0.2] : [1.2, 0.9, 0.35], rnd = random(seed * 31), lean = [rnd() * 0.3 - 0.15, rnd() * 0.3 - 0.15];
        const R = T.map((t, i) => Array.from({ length: n }, (_, k) => { const a = -k / n * TAU, q = r * W[i] * (0.78 + 0.44 * rnd()), y = i ? h * t * (0.94 + 0.1 * rnd()) : foot; return [x + Math.cos(a) * q + lean[0] * h * t, y, z + Math.sin(a) * q + lean[1] * h * t]; }));
        for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; g.panel(R[i - 1][k], R[i - 1][j], R[i][j], R[i][k], M(0.72 + 0.28 * ((i * 5 + k * 3) % 4) / 3)); }
        const e = R.at(-1), c = [x + lean[0] * h, h * 1.03, z + lean[1] * h]; for (let k = 0; k < n; k++) g.facet(e[k], e[(k + 1) % n], c, h > 9 ? tile(L.SCRUB, 0xb8c08a, 40) : M(1));
    }
    // The natural arch: a bow of rock with rough sections, both feet in the sea.
    const { x, z, ry, span, h } = ARCH, c = Math.cos(ry), s = Math.sin(ry), n = 7, S = 12, rnd = random(77), R = [];
    for (let i = 0; i <= S; i++) { const t = i / S, a = Math.PI * (1.12 - 1.24 * t), u = Math.cos(a) * span / 2 * 1.12, v = Math.sin(a) * (h - 4) + 1, w = mix(5.4, 3.0, Math.sin(Math.PI * t)) * (0.9 + 0.2 * rnd()), ca = Math.cos(a), sa = Math.sin(a); R.push(Array.from({ length: n }, (_, k) => { const b = k / n * TAU, o = w * Math.cos(b) * (0.8 + 0.4 * rnd()), d = w * 0.9 * Math.sin(b) * (0.8 + 0.4 * rnd()), U = u + o * ca, V = v + o * sa; return [x + U * c + d * s, i === 0 || i === S ? Math.min(V, -5) : V, z - U * s + d * c]; })); }
    for (let i = 1; i <= S; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; g.panel(R[i - 1][k], R[i][k], R[i][j], R[i - 1][j], M(0.74 + 0.26 * ((i * 3 + k) % 4) / 3)); }
}
export { dyed };

// T-058. All ribbons use the same section at their shared end, including chunk boundaries.
// With positive offsets on the left, a strip running from left to right faces up.
const ashlar = tile(L.STONE, 0xdac9ad, 42), coping = tile(L.STONE, 0xffefd3, 27);
const shadow = tile(L.STONE, 0x958471, 35), iron = tile(L.PLASTER, 0x243335, 20);
function lantern(g, [x,y,z], trim = false) {
    const turn = (h,r,t,l,m = iron) => g.cylinder(x,y+h,z,r,t,l,6,m,false);
    if (!trim) {
        turn(1,.19,.13,.55);
        turn(1.55,.081,.052,2.54);

        turn(4.28,.19,.29,.59,light(0xffdfa5,165));
        turn(4.87,.36,.065,.29);
        return;
    }
    turn(4.09,.08,.27,.19);
    turn(5.16,.07,.012,.17);
    for (let i = 0; i < 4; i++) {
        const a = i*Math.PI/2, p = (r,h) => [x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
        g.beam(p(.19,4.28),p(.295,4.87),.022,iron);
    }
}

function pierStone(g, st, s) {
    const a = section(st,s), [x,y,z] = a.at(0), c = Math.cos(a.yaw), t = -Math.sin(a.yaw);
    const ring = k => [[-1.65,-10.22],[0,-13],[1.65,-10.22],[1.65,10.22],[0,13],[-1.65,10.22]]
        .map(([u,v]) => [x+k*(c*u-t*v),z+k*(t*u+c*v)]);
    // Extend through the deepest baked sea bed, including when the mountain is active.
    const R = ring(1), cap = ring(1.065);
    g.skirt(R,y-.68,-48,ashlar,true);
    g.flat(R,y-.68,ashlar);
    g.skirt(cap,y-1.55,y-2.05,coping,true);
    g.flat(cap,y-1.55,coping);
}
function arch(g, st, s) {
    const rise = 3 + 5.6 * ease((1550-s)/300), n = 17;
    const wedge = i => {
        const a = i*Math.PI/n, u = Math.cos(a), v = Math.sin(a);
        const point = (r, side, top = false) => section(st,s+span/2-(10.55+r)*u)
            .at(side*10.12, top ? -.75 : -2.25-rise+(rise+r)*v);
        return point;
    };
    let A = wedge(0);
    for (let i = 1; i <= n; i++) {
        const B = wedge(i), trim = tile(L.STONE, i === 9 ? 0xfff1ce : i%2 ? 0xeedfc6 : 0xcdbda4, 32);
        g.panel(A(0,-1),B(0,-1),B(0,1),A(0,1),shadow);
        for (const q of [-1,1]) {
            const [U,V] = q > 0 ? [A,B] : [B,A];
            g.panel(U(0,q),V(0,q),V(.86,q),U(.86,q),trim);
            g.panel(U(.86,q),V(.86,q),V(.86,q,true),U(.86,q,true),ashlar);
        }
        A = B;
    }
    pierStone(g,st,s);
    if (s+span === last) pierStone(g,st,last);
}

function balcony(g, a) {
    const [x,y,z] = a.at(a.h-.18), R = [], n = 12;
    for (let i = 0; i <= n; i++) {
        const angle = Math.PI*i/n - a.yaw;
        R.push([x+3.6*Math.cos(angle),z+3.6*Math.sin(angle)]);
    }
    g.flat(R,y+.09,coping);
    g.skirt(R,y+.09,y-1.22,ashlar,true);
    g.band(R,y+1,.15,.18,coping);
    for (let i = 0; i < n; i++) {
        const [u,v] = R[i];
        g.cylinder(u,y,v,.14,.115,1.06,5,ashlar);
    }
}

export function* buildHighway(g, st, chunk) {
    for (const [a,b] of intervals(st,chunk,chunks)) {
        const s = a.s, bridge = s >= first && s < last;
        const strip = (p,r,m) => g.panel(p(a),p(b),r(b),r(a),m);
        const road = f => e => {
            const p = e.at(f(e));
            if (e.s < 30) p[1] = net.heightAt(p[0],p[2]) ?? p[1];
            return p;
        };
        const median = e => .08+.67*ease((e.s-32)/88)*ease((st.length-e.s)/82);
        const lane = e => (e.h-1.6+median(e))/2;
        const edge = e => e.h-1.6;
        strip(road(median),road(e => -median(e)),s < 32 ? STONE.line : STONE.edge);
        for (const q of [-1,1]) {
            const band = (l,r,m) => q > 0 ? strip(l,r,m) : strip(r,l,m);
            const at = (o,y) => e => e.at(q*(e.h+o),y);
            const line = (f,k = 0) => road(e => q*(f(e)+k));
            band(at(0,0),line(edge,.16),STONE.road);
            band(line(edge,.16),line(edge),STONE.line);
            band(line(edge),line(lane,.075),STONE.road);
            band(line(lane,.075),line(lane,-.075),s > 96 && s%12 === 0 ? STONE.line : STONE.road);
            band(line(lane,-.075),line(median,.12),STONE.road);
            band(line(median,.12),line(median),STONE.line);
            // Fascia, projecting drip moulding and the underside of the cornice.
            band(at(.14,-.24),at(0,0),coping);
            band(at(.14,-.76),at(.14,-.24),ashlar);
            band(at(-.88,-.91),at(.14,-.76),shadow);
            if (!bridge) {
                const bottom = s < 168 ? -48 : -16;
                band(at(-.88,bottom),at(-.88,-.91),ashlar);
                band(at(2.6,bottom),at(-.88,-.95),tile(L.ROCK,0xbfae91,54));
            }
            if (!guarded(st,s)) continue;
            band(at(-.06,.3),at(-.74,.3),coping);
            band(at(-.74,.3),at(-.74,0),ashlar);
            band(at(-.06,-.15),at(-.06,.3),ashlar);
            const rail = at;
            band(rail(-.08,1.18),rail(-.61,1.18),coping);
            band(rail(-.61,1.18),rail(-.61,.96),ashlar);
            band(rail(-.08,.96),rail(-.08,1.18),ashlar);
            band(rail(-.61,.96),rail(-.08,.96),shadow);
            const [x,y,z] = a.at(q*(a.h-.34));
            if (lamp(s)) lantern(g,[x,y,z]);
        }
        if (bridge && s%span === 0) {
            arch(g,st,s);
            if (s%144 === 0) balcony(g,a);
        }
        if (s%span === 0) yield;
    }
    // Append the fine carving to the same index buffer. A distant chunk
    // stops before this range, so the extra detail never costs another draw.
    g.coarse = g.n;
    for (const [a,b] of intervals(st,chunk,chunks)) {
        if (!guarded(st,a.s)) continue;
        for (const q of [-1,1]) {
            const [x,y,z] = a.at(q*(a.h-.34));
            g.box(x,y+.75,z,.26,.52,.33,ashlar,a.yaw);
            g.box(x,y+1.29,z,.32,.065,.37,coping,a.yaw);
            for (let i = 1; i < 4; i++) {
                const p = a.at(q*(a.h-.34)), r = b.at(q*(b.h-.34));
                const [u,v,w] = p.map((t,j) => mix(t,r[j],i/4));
                g.cylinder(u,v+.28,w,.14,.088,.72,5,coping,false);
            }
            if (lamp(a.s)) lantern(g,[x,y,z],true);
        }
        if (a.s%span === 0) yield;
    }
}
