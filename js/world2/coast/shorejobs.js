// T-052 stage 2: the heavy work of the beaches of strands.js as jobs with plain arrays as results (in shoreworker.js, or in slices in
// the page): one beach, the chart of the sea for ocean.js, the light things and the few pictures that all of them share.
import { COLS, WATER } from './shore.js';
import { STRANDS, COUNT, PX, PZ, NX, NZ, SURF, aOf, place, toSea, surfAt, solve } from './frame.js';
import { net, shoreOf, layout, plain, styleOf, walled } from './strands.js';
import { weave, RUN, JOBS as BASE } from './jobs.js';
import { DRAW, boxes, decks, softs, shade } from './things.js';
import { Kit } from '../westcoast/geo.js';
import { scene } from '../westcoast/pieces.js';
import { paintLayers } from '../westcoast/paint.js';

const ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, p = [0, 0], n = [0, 0], hyp = Math.hypot;
function sand(S, low) {
    const { R, X, Y, W, V, zs } = S, N = R * COLS, pos = new Float32Array(N * 3), at = new Float32Array(N * 2), dir = new Float32Array(N * 3);
    // The second number of aShore fades the sand out over the land: metres from the inner edge, or from an end where no other beach goes on.
    const { strand } = S, end = a => Math.min(strand.open[0] ? 99 : a - S.a0, strand.open[1] ? 99 : S.a1 - a) * 0.7;
    for (let j = 0; j < R; j++) { const e = end(zs[j]), wall = walled(strand, zs[j]) ? 7 : 0; toSea(zs[j], n); for (let i = 0; i < COLS; i++) { const k = j * COLS + i; place(X[k], zs[j], p); pos[k * 3] = p[0]; pos[k * 3 + 1] = Y[k]; pos[k * 3 + 2] = p[1]; at[k * 2] = X[k] - W[j]; at[k * 2 + 1] = Math.min(e, X[k] - X[j * COLS] + wall); dir[k * 3] = zs[j]; dir[k * 3 + 1] = n[0]; dir[k * 3 + 2] = n[1]; } }
    return { pos, nor: V, at, dir, ...weave(R, COLS, low ? 2 : 1, 1, [4, 3]) };
}
// The water: the columns of the net from where the waves run up, then on over the deep to where the endless sheet takes over (edge: 1 .. 0).
function water(S, G, low) {
    const { X, Y, W, strand } = S, R = strand.open[1] === 1 ? S.zs.findIndex(a => a >= strand.a1) + 1 : S.R, zs = S.zs, from = WATER - RUN, own = COLS - from, more = low ? 6 : 10, C = own + more, pos = new Float32Array(R * C * 3), at = new Float32Array(R * C * 2), dir = new Float32Array(R * C * 4), out = strand.out, fade = Math.min(60, out * 0.45), calm = styleOf(strand).calm, m = G.S.length, deep = (s, a) => { const j = Math.round((a - G.r0) / (G.r1 - G.r0) * (G.n - 1)); let i = 0; while (i < m - 2 && G.S[i + 1] < s) i++; const t = Math.min(1, Math.max(0, (s - G.S[i]) / (G.S[i + 1] - G.S[i]))); return G.H[j * m + i] * (1 - t) + G.H[j * m + i + 1] * t; };
    for (let j = 0; j < R; j++) { const a = zs[j], last = X[j * COLS + COLS - 1], end = Math.max(out, last + 4); toSea(a, n); const side = (strand.open[0] ? 1 : ss((a - S.a0) / 34)) * (strand.open[1] ? 1 : ss((S.a1 - a) / 34)); for (let i = 0; i < C; i++) { const k = j * C + i, u = (i - own + 1) / more, s = i < own ? X[j * COLS + from + i] : last + (end - last) * (0.3 * u + 0.7 * u * u); place(s, a, p); pos[k * 3] = p[0]; pos[k * 3 + 1] = i < own ? Y[j * COLS + from + i] : Math.max(-30, Math.min(-0.3, deep(s, a))); pos[k * 3 + 2] = p[1]; at[k * 2] = s - W[j]; at[k * 2 + 1] = side * ss((end - s) / fade); dir[k * 4] = a; dir[k * 4 + 1] = n[0]; dir[k * 4 + 2] = n[1]; dir[k * 4 + 3] = calm * (0.35 + 0.65 * surfAt(a)); } }
    return { pos, at, dir, ...weave(R, C, low ? 2 : 1, 1, [7, 3]) };
}
// The heavy things in one buffer, from one end of the beach to the other, first in full, then simply; `ends`: where each piece of 24 m ends in either.
function heavy(S, list, low) {
    const items = [...list].sort((a, b) => a.a - b.a), g = new Kit(60000), leaf = new Kit(6000), PIECE = 24, count = Math.max(1, Math.ceil((S.a1 - S.a0) / PIECE)), ends = [[], []]; g.sand = S;
    for (const lod of low ? [1, 0] : [2, 1]) { const c = scene(g, lod === (low ? 1 : 2) ? leaf : new Kit(6000), lod, 11, (x, z) => S.yAt(x, z)), E = ends[lod === (low ? 1 : 2) ? 0 : 1]; let i = 0; for (let k = 0; k < count; k++) { for (; i < items.length && (items[i].a < S.a0 + (k + 1) * PIECE || k === count - 1); i++) { const q = items[i]; c.seed = q.i; g.push(q.x, q.y, q.z, q.ry); leaf.of = g; c.leaf.of = g; DRAW[q.k](c, q, lod); g.pop(); } E.push(g.n); } }
    return { solid: g.pack(), leaf: leaf.count ? leaf.pack() : null, ends, PIECE };
}
// What stops a car, in spots of 32 m along the beach: { x, z, r, items: [x, y, z, half sizes, turn, ...] }.
function solids(list) {
    const spots = new Map(); for (const q of list) for (const [, x0, x1, y0, y1, z0, z1] of q.k === 'shower' ? [[q, -0.12, 0.12, -0.3, 2.2, -0.12, 0.12]] : boxes(q)) { const c = Math.cos(q.ry), s = Math.sin(q.ry), u = (x0 + x1) / 2, v = (z0 + z1) / 2, k = Math.floor(q.a / 32); let o = spots.get(k); if (!o) spots.set(k, o = { items: [] }); o.items.push(q.x + u * c + v * s, q.y + (y0 + y1) / 2, q.z - u * s + v * c, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, q.ry); }
    return [...spots.values()].map(({ items }) => { let x = 0, z = 0, r = 0; const m = items.length / 7; for (let i = 0; i < items.length; i += 7) { x += items[i] / m; z += items[i + 2] / m; } for (let i = 0; i < items.length; i += 7) r = Math.max(r, hyp(items[i] - x, items[i + 2] - z) + hyp(items[i + 3], items[i + 5])); return { x, z, r, items: Float32Array.from(items) }; });
}
const half = (() => { const f = new Float32Array(1), i = new Int32Array(f.buffer); return v => { f[0] = v; const x = i[0], s = x >> 16 & 0x8000, e = (x >> 23 & 0xff) - 112, m = x >> 13 & 0x3ff; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | e << 10 | m; }; })();
export const JOBS = {
    pictures: BASE.pictures,
    *softs() { return { value: softs() }; },
    // The painted layers of the city's materials, small: only cloth, wood and shingle are seen here.
    *layers({ size }) { const it = paintLayers(size); let r; while (!(r = it.next()).done) yield; return { value: r.value, transfer: [r.value.buffer] }; },
    *strand({ index, G, low }) {
        const s = STRANDS[index], N = net(s, G); yield; const S = shoreOf(s, N), L = plain(s) ? { heavy: [], light: [], groups: [] } : layout(S, G), value = { net: { zs: N.zs, X: N.X, Y: N.Y, W: N.W }, water: water(S, G, low), groups: L.groups.map(g => ({ k: g.k, x: g.x, z: g.z, r: g.r, seats: (g.seats || []).map(q => [q.x, q.y, q.z, q.ry, q.k, L.light.indexOf(q)]) })) }; yield;
        if (!plain(s)) value.sand = sand(S, low); yield;
        if (L.heavy.length) { value.heavy = heavy(S, L.heavy, low); yield; value.shade = shade(L.heavy, S); value.spots = solids(L.heavy); value.decks = L.heavy.flatMap(q => decks(q, S)); value.things = L.heavy.flatMap(q => q.k === 'grass' ? [q.x, q.z, 0.3] : q.k === 'shower' ? [q.x, q.z, 0.5] : q.k === 'bar' ? [-1, 1].flatMap(e => [q.x + Math.cos(q.ry) * 4 * e, q.z - Math.sin(q.ry) * 4 * e, 0.6]) : []); }
        value.light = L.light.map(({ k, x, y, z, ry, hue, a }) => ({ k, x, y, z, ry, hue, a })); value.counts = L.heavy.reduce((o, q) => { o[q.k] = (o[q.k] || 0) + 1; return o; }, { camps: L.groups.length }); return { value, transfer: [] };
    },
    // The chart: for squares of `cell` metres how far the shore is (metres, at sea positive), how much the sea breaks there, how deep it is, and the place along the shore.
    *chart({ x0, z0, nx, nz, cell, bed }) {
        const N = nx * nz, near = new Int16Array(N).fill(-1), D = new Float32Array(N).fill(1e12), F = new Uint16Array(N * 4), along = new Float32Array(N), X = i => x0 + (i + 0.5) * cell, Z = j => z0 + (j + 0.5) * cell;
        // Single rows where the height map of a city gives nothing in the middle of deep water: as beside them, or a pale line would cross the sea.
        for (const o of [1, nx]) for (let k = o; k < N - o; k++) if (bed[k] > -6 && bed[k - o] < -6 && bed[k + o] < -6 && bed[k] > Math.max(bed[k - o], bed[k + o]) + 3) bed[k] = (bed[k - o] + bed[k + o]) / 2;
        const test = (k, i, j, q) => { if (q < 0) return; const d = (X(i) - PX[q]) ** 2 + (Z(j) - PZ[q]) ** 2; if (d < D[k]) { D[k] = d; near[k] = q; } };
        for (let q = 0; q < COUNT; q++) { const i = Math.floor((PX[q] - x0) / cell), j = Math.floor((PZ[q] - z0) / cell); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (i + a >= 0 && j + b >= 0 && i + a < nx && j + b < nz) test((j + b) * nx + i + a, i + a, j + b, q); } yield;
        for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const k = j * nx + i; if (j) { test(k, i, j, near[k - nx]); if (i) test(k, i, j, near[k - nx - 1]); if (i < nx - 1) test(k, i, j, near[k - nx + 1]); } if (i) test(k, i, j, near[k - 1]); } for (let i = nx - 2; i >= 0; i--) test(j * nx + i, i, j, near[j * nx + i + 1]); } yield;
        for (let j = nz - 1; j >= 0; j--) { for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (j < nz - 1) { test(k, i, j, near[k + nx]); if (i) test(k, i, j, near[k + nx - 1]); if (i < nx - 1) test(k, i, j, near[k + nx + 1]); } if (i < nx - 1) test(k, i, j, near[k + 1]); } for (let i = 1; i < nx; i++) test(j * nx + i, i, j, near[j * nx + i - 1]); } yield;
        const r = [0, 0]; for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const k = j * nx + i, q = near[k], x = X(i), z = Z(j); let s = Math.sqrt(D[k]), a = aOf(q); if ((x - PX[q]) * NX[q] + (z - PZ[q]) * NZ[q] < 0) s = -s; if (s < 170 && s > -40 && solve(x, z, q, r) && Math.abs(r[1] - a) < 60) { const w = ss((170 - s) / 20); s = r[0] * w + s * (1 - w); a = r[1]; } F[k * 4] = half(s); F[k * 4 + 1] = half(SURF[q]); F[k * 4 + 2] = half(Math.max(0, -bed[k])); F[k * 4 + 3] = half(1); along[k] = a; } if (j % 200 === 199) yield; }
        return { value: { F, along }, transfer: [F.buffer, along.buffer] };
    }
};
