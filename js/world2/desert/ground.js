// T-059: the ground and the roads of the desert, square by square of 64 m. One layout and one draw for all (shapes.js, material.js). aMat:
//   0 rock      (0, sand on it, -, light that reaches it)                                   rock.js
//   1 ground    colour = (desert, salt, scrub, light); b = 0 at the rim of the region; a = gravel beside a road
//   2 asphalt   colour r = metres to the edge of the paving / 12; uv = metres from the middle to the right, along; a = lines (1 middle, 2 left edge, 4 right edge, 8, 16 bar to stop at on the right, left);
//               b = half its width * 20; c = 255 inside the tunnel; a + 128: the paving under the roads of the neighbours, grey as theirs
//   3 solid     colour; a = shine, b = grain, c = 255 inside the tunnel      4 sign: uv in the sheet of signs      5 light: colour; a = 1: by day too
//   6 plant     colour; a = how much light goes through
import { BOX, S, G, VERGE, BANK, ROAD, roads, near, halfAt, edgeAt, outside, levelAt, JOINS, older, dry, saltAt, fbm, rimAt, footAt, CAP, TUNNEL, noise, MORE } from './plan.js';
import { along, clamp, ss, mix, nearest, heightOn } from './line.js';
import { land, groundAt, maskAt, oldAt, wallAt, seamY, linesNear, lineEdge, lineY, beside, capeGap } from './land.js';

const hyp = Math.hypot;
export const CELL = 64, COLS = Math.ceil((BOX[2] - BOX[0]) / CELL), ROWS = Math.ceil((BOX[3] - BOX[1]) / CELL), CELLS = COLS * ROWS;
export const boxOfCell = id => { const x = BOX[0] + (id % COLS) * CELL, z = BOX[1] + Math.floor(id / COLS) * CELL; return [x, z, x + CELL, z + CELL]; };
export const cellAt = (x, z) => clamp(Math.floor((z - BOX[1]) / CELL), 0, ROWS - 1) * COLS + clamp(Math.floor((x - BOX[0]) / CELL), 0, COLS - 1);
const rim = (x, z) => 255 * ss((maskAt(x, z) - 2) / 40), node = (i, j) => clamp(j, 0, G.nz - 1) * G.nx + clamp(i, 0, G.nx - 1), H = (i, j) => land.H[node(i, j)];
export const tone = (x, z, light = 1) => { const d = dry(x, z), w = clamp(d + (noise(x / 13, z / 13, 60) - 0.5) * 0.55 * 4 * d * (1 - d) + (noise(x / 41, z / 41, 61) - 0.5) * 0.6 * 4 * d * (1 - d), 0, 1); return [w, saltAt(x, z), ss((fbm(x / 95, z / 95, 62) - 0.5) / 0.22), light]; };

const STEPS = [1, 2, 4], C = ROAD.canyon;
// Under the cape road and the roads of the neighbours lower still: there the paving has a verge of its own (strip).
const low = (x, z) => { let e = nearest(older.cape, x, z).d - older.cape.half; if (land.lines.length) for (const h of linesNear(x, z)) if (h.d < 30) e = Math.min(e, beside(h, x, z)); for (const r of [ROAD.knoll, ROAD.gate]) e = Math.min(e, hyp(x - r.x[0], z - r.z[0]) - 9); return 1 - ss((e + 1) / 4); };
// How the walls stand over a place: 0 nothing, 1 squares there stay fine, 2 it cannot be seen (under the rock of the rim).
function cover(x, z) { const h = near(x, z)[C.i]; if (h.d > 46) return 0; const s = h.o < 0 ? -1 : 1, R = rimAt(h.q, s); if (h.d > R + 3.5 && h.d < R + CAP - 6 && wallAt(h.q, s) > 0.99) return 2; return h.d > footAt(h.q, s) - 9 && h.d < R + CAP + 9 ? 1 : 0; }
function floor(K, id, lod) {
    const [x0, z0] = boxOfCell(id), s = STEPS[lod], i0 = Math.round((x0 - G.x0) / S), j0 = Math.round((z0 - G.z0) / S), w = 16 / s, P = new Map(), M = (i, j) => i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -9 : land.mask[j * G.nx + i], wet = (i, j) => H(i, j) < -7;
    // Beside older roads and, on coarse squares, beside ours the picture of the ground lies a little lower: no road drowns.
    const Y = (i, j, fine) => { const x = G.x0 + i * S, z = G.z0 + j * S, k = node(i, j), e = land.old[k]; let y = land.H[k]; if (!fine && s > 1) { let g = e; for (const h of near(x, z)) if (h.d < 1e8) g = Math.min(g, h.d - halfAt(h.r, h.q)); if (MORE.gap) { const a = MORE.gap(x, z); g = Math.min(g, a); if (a < s * 5.5) y -= 0.25; if (a < s * S) y = Math.min(y, MORE.under(x, z)); } if (g < VERGE + s * 5.5) for (let q = -s; q <= s; q++) for (let p = -s; p <= s; p++) y = Math.min(y, H(i + p, j + q)); } if (e < 3) y -= 0.16 * (1 - ss(e / 3)); y -= 0.3 * low(x, z); return M(i, j) <= 0 ? y - 0.35 : y; };
    const get = (i, j, fine) => { const k = (j * 4096 + i) * 2 + (fine ? 1 : 0); let v = P.get(k); if (v !== undefined) return v; const x = G.x0 + i * S, z = G.z0 + j * S, gx = (H(i + 1, j) - H(i - 1, j)) / 8, gz = (H(i, j + 1) - H(i, j - 1)) / 8, l = 1 / hyp(gx, 1, gz), dip = (H(i + 2, j) + H(i - 2, j) + H(i, j + 2) + H(i, j - 2)) / 4 - H(i, j); v = K.v([x, Y(i, j, fine), z], [-gx * l, l, -gz * l], x, z, tone(x, z, clamp(0.97 - 0.10 * dip, 0.55, 1)), [1, 0, rim(x, z), 0]); P.set(k, v); return v; };
    const skirt = (a, b, D) => { const low = k => { const f = K.f, o = k * 8, c = K.u, e = o * 4; return K.v([f[o], f[o + 1] - D, f[o + 2]], [K.c[e + 12] / 127, K.c[e + 13] / 127, K.c[e + 14] / 127], f[o], f[o + 2], [c[e + 16] / 255, c[e + 17] / 255, c[e + 18] / 255, c[e + 19] / 255], [1, 0, c[e + 30], 0]); }, r = low(a), t = low(b); K.tri(a, b, t); K.tri(a, t, r); };
    // On a steep slope the coarse squares of a neighbour may lie far lower than ours.
    const drop = (i, j) => { let a = 1e9, b = -1e9; for (let q = -4; q <= 4; q += 2) for (let p = -4; p <= 4; p += 2) { const y = H(i + p, j + q); a = Math.min(a, y); b = Math.max(b, y); } return b - a > 5 ? 0.8 * (b - a) : 0; };
    const kind = new Int8Array((w + 2) * (w + 2)).fill(-1), seen = (i, j) => { let any = false; for (let q = 0; q <= s; q += s) for (let p = 0; p <= s; p += s) if (M(i + p, j + q) > 0) any = true; return any && !(wet(i, j) && wet(i + s, j) && wet(i, j + s) && wet(i + s, j + s)); };
    // 0: one square; 1: cut into squares of 4 m; -1: nothing here.
    for (let b = -1; b <= w; b++) for (let a = -1; a <= w; a++) { const i = i0 + a * s, j = j0 + b * s; if (!seen(i, j)) continue; let fine = 0; if (s > 1) for (let q = 0; q <= s && !fine; q++) for (let p = 0; p <= s; p++) if (cover(G.x0 + (i + p) * S, G.z0 + (j + q) * S)) { fine = 1; break; } kind[(b + 1) * (w + 2) + a + 1] = fine; }
    const D = [1.4, 3, 6][lod]; for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) {
        const i = i0 + a * s, j = j0 + b * s, k = kind[(b + 1) * (w + 2) + a + 1]; if (k < 0) continue; const n = k ? s : 1, d = k ? 1 : s;
        for (let q = 0; q < n; q++) for (let p = 0; p < n; p++) { const I = i + p, J = j + q; if ((k || s === 1) && cover(G.x0 + I * S, G.z0 + J * S) === 2 && cover(G.x0 + (I + 1) * S, G.z0 + J * S) === 2 && cover(G.x0 + I * S, G.z0 + (J + 1) * S) === 2 && cover(G.x0 + (I + 1) * S, G.z0 + (J + 1) * S) === 2) continue; const v = get(I, J, k), u = get(I + d, J, k), t = get(I, J + d, k), r = get(I + d, J + d, k); K.tri(v, r, u); K.tri(v, t, r); }
        // Down all round, where the next square is of another kind or in another cell.
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = kind[(b + dj + 1) * (w + 2) + a + di + 1], edge = a + di < 0 || b + dj < 0 || a + di >= w || b + dj >= w; if (!edge && o === k || o < 0) continue; for (let e = 0; e < n; e++) { const c = di > 0 ? [i + s, j + s - e * d, i + s, j + s - (e + 1) * d] : di < 0 ? [i, j + e * d, i, j + (e + 1) * d] : dj > 0 ? [i + e * d, j + s, i + (e + 1) * d, j + s] : [i + s - e * d, j, i + s - (e + 1) * d, j]; skirt(get(c[0], c[1], k), get(c[2], c[3], k), Math.max(D, drop(c[0], c[1]), drop(c[2], c[3]))); } }
    }
}

// ---- the roads
const BLOCK = 24, PACE = [4, 8, 12];
let blocks = null; const blocksOf = id => { if (!blocks) { blocks = Array.from({ length: CELLS }, () => []); for (const r of roads) for (let a = 0; a < r.len; a += BLOCK) { const p = along(r, Math.min(r.len, a + BLOCK / 2)); blocks[cellAt(p.x, p.z)].push([r, a]); } } return blocks[id]; };
// Where the paving of a road ends: a little inside that of the road it comes to.
const ends = roads.map(r => { let a = 0, b = r.len; for (const j of JOINS) if (j.r === r && j.end !== null) { let q = j.q; const step = j.end ? -0.5 : 0.5; for (let k = 0; k < 90; k++, q += step) { const p = along(r, q), n = nearest(j.o, p.x, p.z); if (n.d - (j.old ? j.o.half : halfAt(j.o, n.q)) > -1.2) break; } if (j.end) b = q; else a = q; } return [a, b]; });
const others = (r, x, z) => { let e = oldAt(x, z); for (const h of near(x, z)) if (h.r !== r && h.d < 40) e = Math.min(e, outside(h, x, z)); return e; };
const inside = q => Math.min(ss((q - TUNNEL.q0 + 2) / 5), ss((TUNNEL.q1 + 2 - q) / 5));      // of the tunnel
function ribbon(K, r, from, lod) {
    const [lo, hi] = ends[r.i], q0 = Math.max(lo, from), q1 = Math.min(hi, from + BLOCK); if (q1 - q0 < 0.05) return; const Q = [q0], meet = q => { for (const j of JOINS) if ((j.r === r || j.o === r) && Math.abs((j.r === r ? j.q : jOn(j)) - q) < 40) return true; return false; };
    // The bar to stop at, 0.55 m deep, has rows of its own.
    const bars = lod < 2 ? JOINS.filter(j => j.r === r && j.end !== null).map(j => j.end ? [hi - 5.3, hi - 4.75, 8] : [lo + 4.75, lo + 5.3, 16]) : [], cuts = bars.flatMap(b => b.slice(0, 2)).concat(MORE.gap ? MORE.cuts(r) : []);
    for (let q = q0; q < q1 - 0.05;) { const was = q; q = Math.min(q1, q + (meet(q) ? lod === 2 ? 4 : 1.5 : PACE[lod])); if (lod < 2 && [-1, 1].some(v => Math.abs(edgeAt(r, q, v) - edgeAt(r, was, v)) > 0.7)) q = Math.min(q, was + 0.5); if (q1 - q < 0.6) q = q1; for (const c of cuts) if (c > was + 0.02 && c < q) q = c; Q.push(q); }
    const row = q => { const p = along(r, q); if (q < 0) { p.x += p.tx * q; p.z += p.tz * q; } const l = 1 / hyp(1, p.g), n = [-p.tx * p.g * l, l, -p.tz * p.g * l], m = meet(q), sink = r !== ROAD.main && m && (q - lo < 9 || hi - q < 9) ? q < 0 ? 0.03 : 0.012 : 0; return { q, p, n, m, h: halfAt(r, q), e: [edgeAt(r, q, -1), edgeAt(r, q, 1)], dark: r === ROAD.main ? 255 * inside(q) : 0, at: (o, y) => { const x = p.x + p.nx * o, z = p.z + p.nz * o; return [x, y ?? seamY(r, q, x, z, m ? levelAt(r, q, x, z) : p.y) - sink, z]; } }; };
    const open = (X, o) => { if (!X.m) return 0; const P = X.at(o + Math.sign(o) * 0.4); return others(r, P[0], P[2]) < 0 ? 0.25 : 0; };      // more paving there
    // Where it goes on from the end of an older lane it begins a little under that.
    if (q0 === 0 && (r === ROAD.knoll || r === ROAD.gate)) Q.unshift(-1.2);
    let A = row(Q[0]); for (let k = 1; k < Q.length; k++) {
        const B = row(Q[k]), m = (A.q + B.q) / 2, c = along(r, m), free = s => { if (MORE.gap && MORE.opens(r, m, s)) return false; if (!A.m && !B.m) return true; const o = s * (halfAt(r, m) + 0.3); return edgeAt(r, m, s) - halfAt(r, m) < 0.25 && others(r, c.x + c.nx * o, c.z + c.nz * o) > 0.1; }, L = free(-1), R = free(1), mid = !A.m && !B.m || others(r, c.x, c.z) > 1.4, stop = bars.reduce((v, b) => m > b[0] && m < b[1] ? b[2] : v, 0), lines = MORE.gap && MORE.zebra(r, m) ? 32 : (mid ? 1 : 0) + (L ? 2 : 0) + (R ? 4 : 0) + stop;
        const put = (X, o) => K.v(X.at(o), X.n, o, X.q, [o ? MORE.gap && MORE.paves(r, m, Math.sign(o)) ? 0.25 : open(X, o) : Math.min(1, (X.e[0] + X.e[1]) / 24), 1, 1, 1], [2, lines, X.h * 20, X.dark]), a = put(A, -A.e[0]), b = put(A, 0), d = put(A, A.e[1]), e = put(B, -B.e[0]), f = put(B, 0), g = put(B, B.e[1]); K.tri(a, b, f); K.tri(a, f, e); K.tri(b, d, g); K.tri(b, g, f);
        // Gravel beside it and the bank down (or up) to the ground.
        if (A.dark < 120 && B.dark < 120) for (const s of [-1, 1]) {
            const i = s < 0 ? 0 : 1, bad = X => { const P = X.at(s * (X.e[i] + 0.5)), Z = X.at(s * (X.e[i] + VERGE)); return (X.m || r.id === 'north' || r.id === 'south') && (others(r, P[0], P[2]) < 0.4 || others(r, Z[0], Z[2]) < 0); }; if (MORE.gap && MORE.opens(r, m, s)) continue; const a = bad(A), b = bad(B); if (a && b || (a || b) && (A.m || B.m)) continue; const side = land.sides[r.i][i];
            const strip = X => { const E = X.e[i], u = clamp(X.q, 0, side.length - 1.001), n0 = Math.floor(u), low = mix(side[n0], side[n0 + 1], u - n0), y = X.at(s * (E + VERGE))[1], t = (low - y) / BANK, l = 1 / hyp(1, t), N = [-X.p.nx * s * t * l, l, -X.p.nz * s * t * l], v = (o, h, n, gravel) => { const P = X.at(s * (E + o), h); return K.v(P, n, P[0], P[2], tone(P[0], P[2]), [1, gravel, rim(P[0], P[2]), 0]); }; let to = VERGE + BANK; if (MORE.gap) for (let o = 0; o < to; o += 0.1) { const P = X.at(s * (E + o)); if (MORE.gap(P[0], P[2]) < 0.05) to = o; }
                // A yard lies there: the bank ends at its edge.
                if (to < VERGE + BANK) { const P = X.at(s * (E + to)), foot = Math.min(y, MORE.under(P[0], P[2]) + 0.2); return [v(0, undefined, X.n, 255), v(Math.min(VERGE, to * 0.6), foot + (y - foot) * 0.6, X.n, 150), v(to, foot, X.n, 100), v(to + 0.05, foot - 1.2, X.n, 0)]; }
                return [v(0, undefined, X.n, 255), v(VERGE, y - 0.05, [(X.n[0] + N[0]) / 2, (X.n[1] + N[1]) / 2, (X.n[2] + N[2]) / 2], 150), v(VERGE + BANK, low, N, 0), v(VERGE + BANK + 0.8, low - 1.6, N, 0)]; }, U = strip(A), V = strip(B);
            for (let j = 1; j < 4; j++) if (s > 0) { K.tri(U[j - 1], U[j], V[j]); K.tri(U[j - 1], V[j], V[j - 1]); } else { K.tri(U[j], U[j - 1], V[j - 1]); K.tri(U[j], V[j - 1], V[j]); }
        }
        A = B;
    }
}
// What the rows of two roads leave open between them at a rounded corner: small squares of asphalt, once for each meeting.
const GAP = 0.4, gores = new Map();
function gore(j) {
    if (gores.has(j)) return gores.get(j); const p = along(j.r, j.q), n = 75, W = 2 * n + 1, O = new Float32Array(W * W).fill(9), hit = new Array(W * W), out = [];
    for (let b = 0, k = 0; b < W; b++) for (let a = 0; a < W; a++, k++) { const x = p.x + (a - n) * GAP, z = p.z + (b - n) * GAP; let open = 9; for (const h of near(x, z)) { if (h.d > 34) continue; const e = outside(h, x, z); if (e < O[k]) { O[k] = e; hit[k] = [h.r, h.q]; } if (h.q > 1e-3 && h.q < h.r.len - 1e-3) open = Math.min(open, h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); } if (O[k] < 0 && Math.min(open, oldAt(x, z)) > -1.4) out.push(k); }
    const cells = new Set(); for (const k of out) for (const c of [k, k - 1, k - W, k - W - 1]) if (c >= 0 && c % W < W - 1 && c < W * (W - 1) && [c, c + 1, c + W, c + W + 1].every(i => O[i] < 0.6 && hit[i])) cells.add(c);
    const G = { cells: [...cells], at: k => [p.x + (k % W - n) * GAP, p.z + (Math.floor(k / W) - n) * GAP], O, hit, W }; gores.set(j, G); return G;
}
function patch(K, j) {
    const g = gore(j), seen = new Map(), v = k => { if (!seen.has(k)) { let [x, z] = g.at(k); const [r, q] = g.hit[k], e = g.O[k]; if (e > 0) { const O = i => g.O[i] ?? e, u = O(k + 1) - O(k - 1), w = O(k + g.W) - O(k - g.W), l = hyp(u, w) || 1; x -= u / l * e; z -= w / l * e; } /* onto the edge of the paving */ seen.set(k, K.v([x, seamY(r, q, x, z, levelAt(r, q, x, z)) - 0.015, z], [0, 1, 0], x, z, [clamp(-g.O[k] / 12, 0, 1), 1, 1, 1], [2, 0, 0, 0])); } return seen.get(k); };
    for (const c of g.cells) { const a = v(c), b = v(c + 1), d = v(c + g.W), e = v(c + g.W + 1); K.tri(a, d, e); K.tri(a, e, b); }
}
const spots = new Map(), jOn = j => { if (!spots.has(j)) { const a = along(j.r, j.q); spots.set(j, j.old ? 1e9 : nearest(j.o, a.x, a.z).q); } return spots.get(j); };
// The paving under the roads of the neighbours (land.js lay): what one sees while they load, and for good in the bend at the cape road and at the
// place to stop. 5 cm lower than theirs; a verge on both sides, with which the cape road is edged as well.
let strips = null; const stripsOf = id => { if (!strips || strips.of !== land.lines) { strips = Array.from({ length: CELLS }, () => []); strips.of = land.lines; for (const r of [...land.lines, older.cape]) for (let a = 0; a < r.len; a += BLOCK) { const p = along(r, Math.min(r.len, a + BLOCK / 2)); if (r !== older.cape || maskAt(p.x, p.z) > 0) strips[cellAt(p.x, p.z)].push([r, a]); } } return strips[id]; };
function strip(K, r, from, lod) {
    const cape = r === older.cape, coast = r.id === 'coast', to = Math.min(r.len, from + BLOCK), Q = [from], edge = (q, s) => cape ? r.half : lineEdge(r, q, s); for (let q = from; q < to - 0.05;) { const fine = coast && (q < 66 || Math.abs(q - r.bay) < 44); q = Math.min(to, q + (fine ? [1.5, 2, 4][lod] : PACE[lod])); if (to - q < 0.6) q = to; Q.push(q); }
    const row = q => {
        const p = along(r, q), l = 1 / hyp(1, p.g), n = [-p.tx * p.g * l, l, -p.tz * p.g * l], w = [edge(q, -1), edge(q, 1)], y = (x, z) => cape ? heightOn(r, q) : lineY(r, q, x, z), at = o => [p.x + p.nx * o, p.z + p.nz * o];
        const put = (o, d) => { const [x, z] = at(o); if (coast && q < 70 && capeGap(x, z) < 0.3) d = 0.07; return K.v([x, y(x, z) - d, z], n, o, q, [Math.max(0, Math.min(w[1] - o, o + w[0])) / 12, 1, 1, 1], [2, 128 + (r.id === 'wind' ? 7 : coast && q > 66 ? 6 : 0), r.half * 20, 0]); }, thin = coast && q < 40 ? 0.012 : 0.05;
        const mid = cape ? [] : [[-w[0], 0.012], [-w[0] / 2, thin], [0, thin], [Math.min(4.9, w[1] / 2), thin], [Math.min(5.3, w[1] * 0.8), 0.012], [w[1], 0.012]].map(([o, d]) => put(o, Math.abs(o) < 5 ? d === 0.012 && q > 66 && w[1] < 5.5 ? thin : d : 0.012));
        // The verge: gravel, down into the ground.
        const side = s => { const [x, z] = at(s * w[s < 0 ? 0 : 1]), h = y(x, z), u = coast && q < 10 ? [(p.tx * (q - 10) + p.nx * s * w[0]) / 10, (p.tz * (q - 10) + p.nz * s * w[0]) / 10] : [p.nx * s, p.nz * s]; return [[0, 0.02, 255], [1.7, 0.16, 190], [4.2, 1.5, 0]].map(([o, d, g]) => { const X = x + u[0] * o, Z = z + u[1] * o; return K.v([X, h - d, Z], [u[0] * 0.2, 0.96, u[1] * 0.2], X, Z, tone(X, Z), [1, g, rim(X, Z), 0]); }); };
        return { mid, side: [side(-1), side(1)] };
    };
    let A = row(from); for (let k = 1; k < Q.length; k++) { const B = row(Q[k]); for (let i = 1; i < A.mid.length; i++) { K.tri(A.mid[i - 1], A.mid[i], B.mid[i]); K.tri(A.mid[i - 1], B.mid[i], B.mid[i - 1]); } for (let i = 1; i < 3; i++) { const [a, b] = [A.side[0], B.side[0]], [c, d] = [A.side[1], B.side[1]]; K.tri(a[i], a[i - 1], b[i - 1]); K.tri(a[i], b[i - 1], b[i]); K.tri(c[i - 1], c[i], d[i]); K.tri(c[i - 1], d[i], d[i - 1]); } A = B; }
}
export function ground(K, id, lod) { floor(K, id, lod); if (MORE.gap) MORE.draw(K, id, lod); for (const [r, a] of stripsOf(id)) strip(K, r, a, lod); for (const [r, a] of blocksOf(id)) { ribbon(K, r, a, lod); if (lod < 2) for (const j of JOINS) if (j.r === r && Math.min(j.q, r.len - 0.01) >= a && Math.min(j.q, r.len - 0.01) < a + BLOCK) patch(K, j); } }
export { groundAt };
