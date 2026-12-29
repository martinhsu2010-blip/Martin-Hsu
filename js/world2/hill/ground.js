// T-057: the meshes of the mountain that do not move, square by square: ground, road, shoulders, spans, rails, signs. One layout
// for all (shapes.js). aMat = (kind, a, b, c); the alpha of the colour is the light of the lamps near by, but for kind 0:
//   0 ground    colour = (golden grass, bare rock, fallen leaves, shade); a = light of the lamps, b = 0 at the rim of the mountain
//   1 asphalt   uv = metres from the middle (as if it were HALF wide), along; a = 1: with the lines; c = 1, 2: near a gate (GATES of land.js),
//               b = metres from it * 8
//   2 stone     uv = metres across, along: the light shoulder; a = 1: flags of a lookout
//   3 solid     colour; a = shine, b = grain      4 sign: colour      5 reflector: colour      6 light: colour
import { noise } from '../forest/random.js';
import { coastGap, land, G, S, HALF, VERGE, BANK, KERB, DECK, SPANS, JOINS, roads, along, halfAt, kerbAt, gateAt, extra, edgeAt, cutAt, spanAt, near, levelAt, toStream, BED, maskAt, beside, clamp, ss, mix, offPlaza } from './land.js';
import { CELLS, cellOf, boxOfCell, furniture, lampLight, walls, piers, wood, offRoad, pillars } from './plan.js';
import { Kit, TONE, rail, chevron, post, lamp, pillar, bench, scope, pier, arch } from './shapes.js';

const hyp = Math.hypot, UP = [0, 1, 0], lit = lampLight, rim = (x, z) => Math.round(255 * ss((maskAt(x, z) - 2) / 34));
// ---- the ground: the 4 m grid, coarser far away, a skirt all round. Where it is steep it is no height field any more: each square is
// cut finer, the more the higher it climbs, and the rock is pushed out and in along the fall of the slope: buttresses, ledges, joints.
const STEPS = [1, 2, 4], ROWS = [5, 7.5, 15], node = (i, j) => clamp(j, 0, G.nz - 1) * G.nx + clamp(i, 0, G.nx - 1), H = (i, j) => land.H[node(i, j)];
const slope = (i, j) => hyp(H(i + 1, j) - H(i - 1, j), H(i, j + 1) - H(i, j - 1)) / 8;
let sheer = null;      // of each node: how far its rock may be moved, 0 where a square beside it is not steep
function cliffs() {
    if (sheer) return sheer; const n = G.nx * G.nz, a = new Float32Array(n); sheer = new Float32Array(n);
    for (let j = 1; j < G.nz - 1; j++) for (let i = 1; i < G.nx - 1; i++) { const k = j * G.nx + i, w = land.mask[k] > 6 && land.H[k] > -5 ? ss((slope(i, j) - 1.25) / 0.9) : 0; a[k] = w && w * ss((offRoad(G.x0 + i * S, G.z0 + j * S) - VERGE - 6) / 8); }
    for (let j = 1; j < G.nz - 1; j++) for (let i = 1; i < G.nx - 1; i++) { const k = j * G.nx + i; if (a[k]) sheer[k] = Math.min(a[k], a[k - 1], a[k + 1], a[k - G.nx], a[k + G.nx]) * 0.75 + a[k] * 0.25 * (Math.min(a[k - 1], a[k + 1], a[k - G.nx], a[k + G.nx]) > 0 ? 1 : 0); }
    return sheer;
}
const steep = (i, j) => { const W = cliffs(); return W[node(i, j)] > 0 || W[node(i + 1, j)] > 0 || W[node(i, j + 1)] > 0 || W[node(i + 1, j + 1)] > 0; };      // of a square
const lerp4 = (A, k, f, g) => (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + G.nx] * (1 - f) + A[k + G.nx + 1] * f) * g;
// The surface over a place of the grid (in squares, not whole ones too).
function spot(u, v) {
    const i = clamp(Math.floor(u), 0, G.nx - 2), j = clamp(Math.floor(v), 0, G.nz - 2), f = u - i, g = v - j, k = j * G.nx + i, A = land.H, x = G.x0 + u * S, z = G.z0 + v * S, y = f > g ? A[k] + (A[k + 1] - A[k]) * f + (A[k + G.nx + 1] - A[k + 1]) * g : A[k] + (A[k + G.nx] - A[k]) * g + (A[k + G.nx + 1] - A[k + G.nx]) * f;
    const w = lerp4(cliffs(), k, f, g); if (w <= 0) return [x, y, z]; let gx = 0, gz = 0; for (const [p, q, m] of [[0, 0, (1 - f) * (1 - g)], [1, 0, f * (1 - g)], [0, 1, (1 - f) * g], [1, 1, f * g]]) { gx += m * (H(i + p + 1, j + q) - H(i + p - 1, j + q)); gz += m * (H(i + p, j + q + 1) - H(i + p, j + q - 1)); } const l = hyp(gx, gz) || 1; gx /= -l; gz /= -l;      // downhill
    const a = x * 0.8 + z * 0.6, b = x * 0.6 - z * 0.8, big = noise(a / 31, b / 31 + y / 150, 70), mid = noise(a / 12 + y / 110, b / 12 + y / 70, 72), small = noise(a / 7 + y / 23, b / 7 + y / 14, 73), bed = (y + 14 * noise(x / 60, z / 60, 71)) / 17 + 0.35 * mid, t = bed - Math.floor(bed), rise = noise(Math.floor(bed) * 7.3, 3, 74);
    // A bed stands out, more so towards its top, and ends in a ledge.
    const ledge = (1.2 + 4.6 * rise) * (t < 0.86 ? 0.35 + 0.65 * t : (1 - t) / 0.14 * 0.9), joint = 1 - ss(Math.abs(mid - 0.5) / 0.055), d = w * ss((beside(x, z) - 5) / 9) * ((big - 0.42) * 17 + (mid - 0.5) * 9 + (small - 0.5) * 3 + ledge - 3 * joint - 0.6);
    // How much light the hollows get.
    spot.shade = mix(1, clamp(0.60 + 1.5 * (mid - 0.42) + 0.8 * (small - 0.45) - 0.45 * joint + (t < 0.14 ? -0.28 * (1 - t / 0.14) : 0.12 * t), 0.12, 1), w);
    // Keep the rock relief outside the cut, including overhanging ledges.
    const limit = Math.max(0, coastGap(x, z) - 3), shift = clamp(d, -limit, limit);
    return [x + gx * shift, y + 1.5 * w * (small - 0.5), z + gz * shift];
}
// Its normal, from places so far away as the rows are.
function facing(u, v) { const i = clamp(Math.floor(u), 0, G.nx - 2), j = clamp(Math.floor(v), 0, G.nz - 2), d = clamp(2.4 / (0.1 + Math.abs(H(i + 1, j) - H(i, j) + H(i + 1, j + 1) - H(i, j + 1)) / 2), 0.03, 0.28), D = clamp(2.4 / (0.1 + Math.abs(H(i, j + 1) - H(i, j) + H(i + 1, j + 1) - H(i + 1, j)) / 2), 0.03, 0.28), e = spot(u + d, v), f = spot(u - d, v), g = spot(u, v + D), h = spot(u, v - D), p = [e[0] - f[0], e[1] - f[1], e[2] - f[2]], q = [g[0] - h[0], g[1] - h[1], g[2] - h[2]], n = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]], l = hyp(...n) || 1; return n.map(c => c / l); }
function tone(x, z, y, sl, w = 0, flat = 0, shade = 1) {
    if (w > 0) return [clamp(0.55 + 0.6 * (noise(x / 9, y / 9, 60) - 0.5), 0, 1), 1 - ss((flat - 0.60) / 0.16) * 0.85, 0.15, shade];
    const e = offRoad(x, z), s = toStream(x, z)[0], trees = wood(x, z), rock = Math.max(w > 0 ? 1 : 0, ss((sl - 0.92 + (noise(x / 9, z / 9, 62) - 0.5) * 0.35) / 0.35), ss((BED + 3.5 - s) / 2.5), 0.9 * ss((2.4 - y) / 2)), sun = Math.max(ss((12 - e) / 9), 1 - trees), leaves = trees * ss((e - 3) / 9) * (0.45 + 0.55 * noise(x / 15, z / 15, 63));
    return [clamp(0.30 + 0.62 * sun + 0.25 * (noise(x / 21, z / 21, 60) - 0.5), 0, 1), rock, leaves, 0.66 + 0.34 * Math.max(sun, rock)];
}
function floor(K, id, lod) {
    const [x0, z0] = boxOfCell(id), s = STEPS[lod], i0 = Math.round((x0 - G.x0) / S), j0 = Math.round((z0 - G.z0) / S), w = 16 / s, deepest = -7; let any = false;
    const P = new Map(), wet = (i, j) => H(i, j) < deepest, mask = (i, j) => land.mask[node(i, j)];
    // Coarse nodes near a road lie as low as the lowest ground of their squares: the road never drowns.
    const Y = (i, j) => { const x = G.x0 + i * S, z = G.z0 + j * S; let y = H(i, j); if (s > 1 && coastGap(x, z) > 20) { let low = 1e9; for (const h of near(x, z)) if (h.d < 1e8) low = Math.min(low, h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); if (low < VERGE + s * 5) for (let q = -s; q <= s; q++) for (let p = -s; p <= s; p++) y = Math.min(y, H(i + p, j + q)); } return mask(i, j) <= 0 ? y - 0.35 : y; };
    // A vertex at a place of the grid in sixteenths of a square. fine: with the shape of the cliffs.
    const get = (a, b) => {
        const k = b * 1024 + a; let v = P.get(k); if (v !== undefined) return v; const u = i0 + a / 16, t = j0 + b / 16, whole = a % 16 === 0 && b % 16 === 0, i = Math.floor(u + 1e-6), j = Math.floor(t + 1e-6), W = lerp4(cliffs(), clamp(j, 0, G.nz - 2) * G.nx + clamp(i, 0, G.nx - 2), u - i, t - j); let p, n, dark = 1;
        if (W > 0) { p = spot(u, t); dark = spot.shade; n = facing(u, t); } else { p = whole ? [G.x0 + u * S, Y(i, j), G.z0 + t * S] : spot(u, t); const gx = (H(i + 1, j) - H(i - 1, j)) / 8, gz = (H(i, j + 1) - H(i, j - 1)) / 8, l = 1 / hyp(gx, 1, gz); n = [-gx * l, l, -gz * l]; }
        v = K.v(p, n, p[0], p[2], tone(p[0], p[2], p[1], slope(i, j), W, n[1], dark), [0, Math.round(lit(p[0], p[2]) * 255), rim(p[0], p[2])]); P.set(k, v); return v;
    };
    // A skirt goes into the hill, against the normal: straight down on level ground, into the rock on a cliff.
    const skirt = (A, B, D) => { const low = k => { const f = K.f, o = k * 8, u = K.u, e = o * 4, n = [K.c[e + 12] / 127, K.c[e + 13] / 127, K.c[e + 14] / 127]; return K.v([f[o] - n[0] * D, f[o + 1] - Math.max(0.35, n[1]) * D, f[o + 2] - n[2] * D], n, f[o], f[o + 2], [u[e + 16] / 255, u[e + 17] / 255, u[e + 18] / 255, u[e + 19] / 255], [0, u[e + 29], u[e + 30]]); }, r = low(A), t = low(B); K.tri(A, B, t); K.tri(A, t, r); if (K.c[A * 32 + 13] < 90) { K.tri(A, t, B); K.tri(A, r, t); } };
    // One edge, from one corner to the other (in sixteenths), in as many pieces as its squares have.
    const edge = (a0, b0, a1, b1, n, D) => { for (let k = 0; k < n; k++) skirt(get(a0 + (a1 - a0) * k / n, b0 + (b1 - b0) * k / n), get(a0 + (a1 - a0) * (k + 1) / n, b0 + (b1 - b0) * (k + 1) / n), D); };
    const quad = (a, b, d, e = d) => { const p = get(a, b), q = get(a + d, b), r = get(a + d, b + e), t = get(a, b + e); K.tri(p, r, q); K.tri(p, t, r); }, rough = (i, j) => {
        // Keep 4 m triangles at every LOD across the cut. A single 16 m
        // triangle from the hillside to the foot would cover the road again.
        if (land.coast && coastGap(G.x0+(i+s/2)*S, G.z0+(j+s/2)*S) < 20) return true;
        for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) if (steep(i + p, j + q)) return true; return false; }, D = [1.5, 4, 8][lod];
    // Pieces of a steep square both ways: 1, 2, 4, 8 or 16.
    const parts = rise => { const n = rise / ROWS[lod]; return Math.max(lod ? 1 : 2, n > 8 ? 16 : n > 4 ? 8 : n > 2 ? 4 : n > 1 ? 2 : 1); }, across = (i, j) => steep(i, j) ? parts(Math.max(Math.abs(H(i + 1, j) - H(i, j)), Math.abs(H(i + 1, j + 1) - H(i, j + 1)))) : 1, down = (i, j) => steep(i, j) ? parts(Math.max(Math.abs(H(i, j + 1) - H(i, j)), Math.abs(H(i + 1, j + 1) - H(i + 1, j)))) : 1;
    for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) {
        const i = i0 + a * s, j = j0 + b * s; if (mask(i, j) <= 0 && mask(i + s, j) <= 0 && mask(i, j + s) <= 0 && mask(i + s, j + s) <= 0) continue; if (wet(i, j) && wet(i + s, j) && wet(i, j + s) && wet(i + s, j + s)) continue; any = true; const A = a * s * 16, B = b * s * 16, L = s * 16, m = rough(i, j);
        if (!m) quad(A, B, L); else for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) { const I = i + p, J = j + q, X = A + p * 16, Z = B + q * 16, m = across(I, J), n = down(I, J); for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) quad(X + x * 16 / m, Z + y * 16 / n, 16 / m, 16 / n);
            // Beside a square with other pieces, inside this one: into the rock from both sides.
            if (steep(I, J)) { const inner = (u, v) => i + p + u >= i0 && j + q + v >= j0 && i + p + u < i0 + 16 && j + q + v < j0 + 16; if (inner(1, 0) && down(I + 1, J) !== n) edge(X + 16, Z + 16, X + 16, Z, n, 2.5); if (inner(-1, 0) && down(I - 1, J) !== n) edge(X, Z, X, Z + 16, n, 2.5); if (inner(0, 1) && across(I, J + 1) !== m) edge(X, Z + 16, X + 16, Z + 16, m, 2.5); if (inner(0, -1) && across(I, J - 1) !== m) edge(X + 16, Z, X, Z, m, 2.5); } }
        // Round the finer squares, and round the whole.
        const side = (di, dj) => { const out = a + di < 0 || b + dj < 0 || a + di >= w || b + dj >= w, other = out || rough(i + di * s, j + dj * s) !== m; if (!other) return; const n = m ? s : 1, [p, q, u, v] = di > 0 ? [L, L, L, 0] : di < 0 ? [0, 0, 0, L] : dj > 0 ? [0, L, L, L] : [L, 0, 0, 0]; for (let k = 0; k < n; k++) { const at = t => [A + p + (u - p) * t / n, B + q + (v - q) * t / n], [e, f] = at(k), [g, h] = at(k + 1), ci = i + (di > 0 ? s - 1 : di < 0 ? 0 : dj > 0 ? k : n - 1 - k), cj = j + (dj > 0 ? s - 1 : dj < 0 ? 0 : di > 0 ? n - 1 - k : k); edge(e, f, g, h, m && steep(ci, cj) ? di ? down(ci, cj) : across(ci, cj) : 1, D); } };
        side(1, 0); side(-1, 0); side(0, 1); side(0, -1);
    }
    void any;
}

// ---- the road
const BLOCK = 24, PACE = [3, 6, 12];
let blocks = null; export const forgetGround = () => { blocks = null; sheer = null; };
function blocksOf(id) { if (!blocks) { blocks = Array.from({ length: CELLS }, () => []); for (const r of roads) for (let a = 0; a < r.len; a += BLOCK) { const p = along(r, Math.min(r.len, a + BLOCK / 2)); blocks[cellOf(p.x, p.z)].push([r, a]); } } return blocks[id]; }
// Where the paving of a road ends: at the near edge of the loop, a little under it.
const ends = r => { let a = 0, b = r.len; for (const j of JOINS) if (j.r === r) { if (j.end) b = r.len - HALF + 0.5; else a = HALF - 0.5; } return [a, b]; };
function ribbon(K, r, from, lod) {
    const [lo, hi] = ends(r), q0 = Math.max(lo, from), q1 = Math.min(hi, from + BLOCK); if (q1 - q0 < 0.01) return; const rows = new Set([q0, q1]), put = q => { if (q > q0 && q < q1) rows.add(q); };
    for (let q = from; q < q1; q += PACE[lod]) put(q); for (const s of r.spans) { put(s.a); put(s.b); } for (const c of r.cuts) { put(c[1]); put(c[2]); } if (lod < 2) for (const b of r.bays) for (let t = -b.long; t <= b.long; t += 2.5) put(b.q + t); for (let d = 0; d <= 16; d++) for (const e of [0, 1]) if (gateAt(r, e ? r.len - d : d)?.[0].end === e) put(e ? r.len - d : d); for (const j of JOINS) if (j.r === r) for (let s = HALF; s < HALF + 9.5; s += 0.75) put(j.end ? r.len - s : s);
    const Q = [...rows].sort((a, b) => a - b), mouth = q => JOINS.some(j => j.r === r && (j.end ? r.len - q : q) < HALF + 9.2);
    const wide = q => JOINS.some(j => j.r === r && (j.end ? r.len - q : q) < HALF + 17);
    const row = q => { const p = along(r, q), l = 1 / hyp(1, p.g), n = [-p.tx * p.g * l, l, -p.tz * p.g * l], y = p.y - (mouth(q) && (q === lo || q === hi) ? 0.02 : 0); return { q, p, y, n, h: halfAt(r, q), at: (o, yy) => { const x = p.x + p.nx * o, z = p.z + p.nz * o; return [x, yy ?? (wide(q) ? levelAt(r, q, x, z) + y - p.y : y), z]; } }; };
    const flat = (A, B, a0, a1, b0, b1, kind, mat) => { const v = (R, o) => { const P = R.at(o); const G = kind === 1 && gateAt(r, R.q); return K.v(P, R.n, kind === 1 ? o * HALF / R.h : o, R.q, [1, 1, 1, lit(P[0], P[2])], G && G[1] < 31.8 ? [kind, mat, Math.round(G[1] * 8), G[0].kind] : [kind, mat]); }, a = v(A, a0), b = v(A, a1), c = v(B, b1), d = v(B, b0); K.tri(a, b, c); K.tri(a, c, d); };
    for (let k = 1; k < Q.length; k++) {
        const a = Q[k - 1], b = Q[k], m = (a + b) / 2; if (b - a < 0.01) continue; const A = row(a), B = row(b), deck = spanAt(r, m), yellow = mouth(m) ? 0 : 1;
        flat(A, B, -A.h, 0, -B.h, 0, 1, yellow); flat(A, B, 0, A.h, 0, B.h, 1, yellow);
        for (const s of [-1, 1]) {
            const strip = (oa, ia, ob, ib, kind, mat) => s > 0 ? flat(A, B, ia, oa, ib, ob, kind, mat) : flat(A, B, -oa, -ia, -ob, -ib, kind, mat); if (cutAt(r, m, s)) continue;
            if (deck) { side(K, r, A, B, s, deck, lod); continue; }
            const wa = extra(r, a, s), wb = extra(r, b, s), ea = A.h + wa, eb = B.h + wb; if (wa + wb > 0.01) strip(ea, A.h, eb, B.h, mouth(m) ? 1 : 2, mouth(m) ? 0 : 1); strip(ea + kerbAt(r, a), ea, eb + kerbAt(r, b), eb, 2, 0);
            { const P = A.at(s * (ea + VERGE + 0.8)), Q = B.at(s * (eb + VERGE + 0.8)); if (offPlaza(P[0], P[2]) < 0 && offPlaza(Q[0], Q[2]) < 0) continue; }      // the paving of a square begins at the kerb
            // The verge and the bank down (or up) to the ground.
            const g = R => { const k = s < 0 ? 0 : 1, E = R === A ? ea : eb; let i = 0, j = r.n; while (j - i > 1) { const m = i + j >> 1; if (r.s[m] <= R.q) i = m; else j = m; } const t = clamp((R.q - r.s[i]) / (r.s[i + 1] - r.s[i]), 0, 1); return [E, mix(r.sides[k][i], r.sides[k][i + 1], t)]; }, pt = (R, E, e, y, n, rock) => { const P = R.at(s * (E + e), y); return K.v(P, n, P[0], P[2], [0.88, rock, 0.12, 1], [0, Math.round(255 * lit(P[0], P[2])), rim(P[0], P[2])]); };
            const X = [A, B].map(R => { const [E, low] = g(R), t = (low - R.y) / BANK, l = 1 / hyp(1, t), n = [-R.p.nx * s * t * l, l, -R.p.nz * s * t * l], rock = ss((Math.abs(t) - 0.75) / 0.5); return [pt(R, E, kerbAt(r, R.q), undefined, R.n, 0), pt(R, E, VERGE, undefined, [(R.n[0] + n[0]) / 2, (R.n[1] + n[1]) / 2, (R.n[2] + n[2]) / 2], rock * 0.4), pt(R, E, VERGE + BANK, low, n, rock), pt(R, E, VERGE + BANK + 0.5, low - 2.2, n, rock)]; });
            for (let i = 1; i < 4; i++) { const [p, q, u, v] = [X[0][i - 1], X[0][i], X[1][i - 1], X[1][i]]; if (s > 0) { K.tri(p, q, v); K.tri(p, v, u); } else { K.tri(q, p, u); K.tri(q, u, v); } }
        }
    }
}
// One edge of a deck: kerb, parapet rail, face, and half of its underside.
function side(K, r, A, B, s, span, lod) {
    const red = span.kind === 'arch', C = TONE.CONCRETE, col = red ? TONE.RED : TONE.STEEL, m = [3, 10, 180], P = (R, o, y) => R.at(s * o, R.y + y), N = R => [R.p.nx * s, 0, R.p.nz * s], n = N(A), back = [-n[0], 0, -n[2]], face = red ? TONE.RED : C, fm = red ? [3, 80, 30] : m;
    K.face(P(A, A.h, 0), P(B, B.h, 0), P(B, B.h, 0.16), P(A, A.h, 0.16), back, C, m); K.face(P(A, A.h, 0.16), P(B, B.h, 0.16), P(B, DECK, 0.16), P(A, DECK, 0.16), UP, C, m); K.face(P(A, DECK, 0.16), P(B, DECK, 0.16), P(B, DECK, -1.25), P(A, DECK, -1.25), n, face, fm); K.face(P(A, DECK, -1.25), P(B, DECK, -1.25), P(B, 0, -1.5), P(A, 0, -1.5), [0, -1, 0], C.map(v => v * 0.7), m);
    if (lod === 2) { K.sheet(P(A, DECK - 0.35, 0.7), P(B, DECK - 0.35, 0.7), P(B, DECK - 0.35, 1.05), P(A, DECK - 0.35, 1.05), n, col, [3, 90, 30]); return; }
    for (const y of [0.55, 0.82, 1.10]) K.bar(P(A, DECK - 0.35, y), P(B, DECK - 0.35, y), 0.035, y > 1 ? 0.055 : 0.03, col, [3, 90, 30]); K.bar(P(A, DECK - 0.35, 0.1), P(A, DECK - 0.35, 1.08), 0.05, 0.05, col, [3, 90, 30]);
}
// All of one square: { n, m, data }.
export function cell(id, lod) {
    const K = new Kit(lod ? 700 : 2400), [x0, z0, x1, z1] = boxOfCell(id), here = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1; floor(K, id, lod); for (const [r, a] of blocksOf(id)) ribbon(K, r, a, lod);
    const O = furniture(), at = (r, q, o, y = 0) => { const p = along(r, q); return [p.x + p.nx * o, p.y + y, p.z + p.nz * o]; };
    for (const s of SPANS) { const m = at(s.r, (s.a + s.b) / 2, 0); if (s.kind === 'arch') { if (here(m[0], m[2])) arch(K, (q, o) => at(s.r, q, o), s.a, s.b, DECK, lod); } else for (const p of piers(s)) if (here(p.x, p.z)) pier(K, p);
        // Abutments: a wall under each end of the deck.
        for (const [q, e] of [[s.a, 1], [s.b, -1]]) { const p = along(s.r, q); if (!here(p.x, p.z)) continue; const a = at(s.r, q, -DECK + 0.1), b = at(s.r, q, DECK - 0.1), n = [p.tx * e, 0, p.tz * e], low = v => [v[0], v[1] - 7, v[2]]; K.face(a, b, low(b), low(a), n, TONE.STONE.map(v => v * 0.9), [3, 5, 230]); for (const [w, k] of [[a, -1], [b, 1]]) { const c = [w[0] - p.tx * e * 5, w[1], w[2] - p.tz * e * 5]; K.face(w, c, low(c), low(w), [p.nx * k, 0, p.nz * k], TONE.STONE.map(v => v * 0.9), [3, 5, 230]); } } }
    if (lod === 2) return K.block();
    for (const l of O.rails) { const n = Math.max(1, Math.round((l.b - l.a) / 4)); for (let k = 0; k < n; k++) { const q = mix(l.a, l.b, k / n), t = mix(l.a, l.b, (k + 1) / n), h = v => l.side * (halfAt(l.r, v) + VERGE - 0.25), a = at(l.r, q, h(q)); if (!here(a[0], a[2])) continue; const p = along(l.r, (q + t) / 2); rail(K, a, at(l.r, t, h(t)), [-p.nx * l.side, 0, -p.nz * l.side], lod); } }
    for (let [a0, b0, a1, b1, y0, y1] of walls()) if (here(a0, b0)) { const u = (a1 - a0) * 0.02, v = (b1 - b0) * 0.02; a0 -= u; b0 -= v; a1 += u; b1 += v; K.bar([a0, y0 + 0.25, b0], [a1, y1 + 0.25, b1], 0.22, 0.55, TONE.STONE, [3, 8, 220]); K.bar([a0, y0 + 0.84, b0], [a1, y1 + 0.84, b1], 0.29, 0.06, TONE.STONE.map(v => v * 1.12), [3, 12, 120]); }
    for (const p of pillars()) if (here(p.x, p.z)) pillar(K, p);
    for (const c of O.chevrons) if (here(c.x, c.z)) chevron(K, c); if (lod === 0) for (const p of O.posts) if (here(p.x, p.z)) post(K, p); for (const l of O.lamps) if (here(l.x, l.z)) lamp(K, l); for (const b of O.benches) if (here(b.x, b.z)) bench(K, b); for (const s of O.scopes) if (here(s.x, s.z)) scope(K, s);
    return K.block();
}
