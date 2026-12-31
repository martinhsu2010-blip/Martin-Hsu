// T-035-1: the ground of the bay city (streets, pavements, lawns, beach) and its civil works: quays, lower
// walks, stairs, bridges, the ring walk over the lake, the corniche steps. Heights come from land.js, the
// same functions the feet and wheels stand on. Generators: index.js builds them in slices.
import { BASE, WALK, KERB, CANAL, STRIP, ENDS, SOUTH, EDGE, BRIDGES, ARCHES, ARCH, STAIR, SWIM, CASCADE, stairs, swims, LAKE, RING, ringAt, ramps, lakeEdge, at, sd, inland, curve, deckY, archY, lift, landY, GROUND, inside } from './land.js';
import { offset } from './streets.js';
import { M, light, shine, tile, unit } from './geo.js';
import { L } from './material.js';

const TAU = Math.PI * 2;
const road = (type, half) => ({ l: type, k: 7, t: 0, p: Math.round(half * 10), c: [1, 1, 1] });
const walkY = (x, z) => WALK + lift(x, z), baseY = (x, z) => BASE + lift(x, z);
export const roadY = (x, z) => { const [s, d] = sd(x, z); return Math.abs(d) < CANAL.wall && Math.abs(s) < 330 ? deckY(d) : BASE + lift(x, z); };
// A lawn behind a pavement of m metres: the ring moved inwards (R runs as ccw() leaves it) and the pavement as one four-sided piece for each edge.
function lawn(R, m) {
    const n = R.length, out = R.map((p, k) => { const a = R[(k + n - 1) % n], b = R[(k + 1) % n], u = unit([p[0] - a[0], p[1] - a[1], 0]), v = unit([b[0] - p[0], b[1] - p[1], 0]), q = unit([u[1] + v[1], -(u[0] + v[0]), 0]), c = Math.max(0.5, u[1] * q[0] - u[0] * q[1]); return [p[0] + q[0] * m / c, p[1] + q[1] * m / c]; });
    // An edge shorter than its corner turns round when it is moved: its two ends become the point where its neighbours meet.
    const L = out.map((p, k) => ({ p, own: [k] }));       // own: the corners of R that share the point
    for (let k = 0; k < L.length && L.length > 4;) {
        const N = L.length, A = L[(k + N - 1) % N].p, B = L[k], C = L[(k + 1) % N], D = L[(k + 2) % N].p, e = B.own.at(-1), r = R[e], t = R[(e + 1) % n], b = B.p, c = C.p;
        const ux = b[0] - A[0], uz = b[1] - A[1], vx = D[0] - c[0], vz = D[1] - c[1], w = ux * vz - uz * vx;
        if ((c[0] - b[0]) * (t[0] - r[0]) + (c[1] - b[1]) * (t[1] - r[1]) > 0 || Math.abs(w) < 1e-6) { k++; continue; }
        const f = ((c[0] - A[0]) * vz - (c[1] - A[1]) * vx) / w; B.p = [A[0] + ux * f, A[1] + uz * f]; B.own.push(...C.own); L.splice((k + 1) % N, 1); k = 0;
    }
    for (const { p, own } of L) for (const k of own) out[k] = p;
    return { ring: L.map(l => l.p), pavement: R.map((p, k) => [p, R[(k + 1) % n], out[(k + 1) % n], out[k]]) };
}
const GREEN = { crest: 5, upper: 4, verge: 3, east: 4 }, SKIN = { centre: M.plaza, gardens: M.plaza, corniche: tile(L.PLAZA, 0xf3f7f8, 44), quayW: M.paving, quayM: M.paving, quayE: M.paving };

// ---- everything flat, in one mesh with the ground material
export function* buildGround(g, city, shores = false) {      // shores: the beach is that of ../coast/ (T-052 stage 2)
    const { blocks, runs, streets, beds } = city, stone = tile(L.PLASTER, 0xd9d2c4, 30);
    for (const G of GROUND) { const P = G.P; g.flat(P, (x, z) => roadY(x, z) - 0.07, road(0, 7), inside(G, LAKE.x, LAKE.z) ? [Array.from({ length: 48 }, (_, k) => lakeEdge(-k / 48 * TAU, 1.6))] : []); g.skirt(P.slice().reverse(), (x, z) => roadY(x, z) - 0.07, () => 3, tile(L.STONE, 0xd8d0c0, 40), true); yield; }
    // Streets: the two edges are the lines the blocks were cut with, so nothing opens at a bend.
    for (const id in streets) {
        const s = streets[id], A = offset(s.pts, s.half), B = offset(s.pts, -s.half), S = s.S;
        // A boulevard narrows to nothing where it joins the coast road.
        if (s.type === 3) s.pts.forEach((p, i) => { const k = Math.min(1, (id === 'boulW' ? S[i] : S.at(-1) - S[i]) / 27); A[i] = [p[0] + (A[i][0] - p[0]) * k, p[1] + (A[i][1] - p[1]) * k]; });
        const cut = u => { let i = 1; while (i < S.length - 1 && S[i] < u) i++; const t = Math.min(1, Math.max(0, (u - S[i - 1]) / (S[i] - S[i - 1] || 1))), m = (P) => [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; return [m(A), m(B)]; };
        const strip = (a, b, type, x0 = -s.half, x1 = s.half) => {      // x: metres to the left (inland) of the middle
            const U = [a]; for (const u of S) if (u > a + 0.3 && u < b - 0.3) U.push(u); U.push(b);
            const fine = []; for (let i = 1; i < U.length; i++) { const p = cut((U[i - 1] + U[i]) / 2)[0], n = Math.abs(sd(...p)[1]) < 30 ? Math.max(1, Math.ceil((U[i] - U[i - 1]) / 2.6)) : 1; for (let k = 0; k < n; k++) fine.push(U[i - 1] + (U[i] - U[i - 1]) * k / n); } fine.push(b);
            const m = road(type, s.half), base = g.count;
            for (const u of fine) { const [p, q] = cut(u); for (const x of [x0, x1]) { const t = (x + s.half) / (2 * s.half), px = q[0] + (p[0] - q[0]) * t, pz = q[1] + (p[1] - q[1]) * t; g.vertex([px, roadY(px, pz), pz], 0, 1, 0, x, u, m); } }
            for (let k = 0; k + 1 < fine.length; k++) { const c = base + 2 * k; g.index(c); g.index(c + 2); g.index(c + 1); g.index(c + 1); g.index(c + 2); g.index(c + 3); }
        };
        for (const [a, b, kind] of runs[id]) {
            if (kind === 'lanes') strip(a, b, s.type); else if (kind === 'zebra') strip(a, b, 4); else if (kind === 'plain') strip(a, b, 0);
            else {      // the stop line lies across the half on which cars arrive
                const l = kind === 'stop-' ? [b - 0.6, b - 0.15] : [a + 0.15, a + 0.6], q = kind === 'stop-' ? 1 : -1;
                strip(a, l[0], 0); strip(l[1], b, 0); if (q > 0) { strip(l[0], l[1], 0, -s.half, 0.3); strip(l[0], l[1], 5, 0.3, s.half); } else { strip(l[0], l[1], 5, -s.half, -0.3); strip(l[0], l[1], 0, -0.3, s.half); }
            }
        }
        // Planted median of the boulevards: kerb, then flowers.
        if (s.type === 3) for (const [a, b, kind] of runs[id]) if (kind === 'lanes' && b - a > 12) {
            const N = Math.ceil((b - a - 4) / 8), L1 = offset(s.pts, 1.25), L2 = offset(s.pts, -1.25), E = P => Array.from({ length: N + 1 }, (_, k) => { const u = a + 2 + (b - a - 4) * k / N; let i = 1; while (i < S.length - 1 && S[i] < u) i++; const t = (u - S[i - 1]) / (S[i] - S[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }), R = [...E(L2), ...E(L1).reverse()];
            g.flat(R, (x, z) => baseY(x, z) + 0.2, M.flowers); g.skirt(ccw(R), (x, z) => baseY(x, z) + 0.2, (x, z) => baseY(x, z) - 0.05, stone);
        }
        yield;
    }
    // Blocks: a slab with a kerb. The outer ones are lawn behind a pavement.
    for (const b of blocks) {
        const R = ccw(b.ring), skin = SKIN[b.id] || M.paving, green = GREEN[b.id], H = b.holes || [];
        if (green) {
            const { ring, pavement } = lawn(R, green); for (const q of pavement) g.panel(...q.map(([x, z]) => [x, walkY(x, z), z]), skin);
            yield; g.flat(ring, walkY, M.grass);
        } else g.flat(R, walkY, skin, H);
        g.skirt(R, walkY, (x, z) => roadY(x, z) - 0.1, stone);
        for (const f of b.fans) for (let k = 0; k + 1 < f.bend.length; k++) { const p = [f.c, f.bend[k], f.bend[k + 1]], m = road(0, 7), up = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) < 0 ? p : [p[0], p[2], p[1]]; g.facet(...up.map(([x, z]) => [x, roadY(x, z) - 0.002, z]), m); }
        yield;
    }
    // The quay strips of part 2: promenade, then lawn.
    for (const [q, s0, s1] of [[1, ENDS[0], -300], [1, 426, ENDS[1]], [-1, ENDS[0], SOUTH[0]], [-1, SOUTH[1], ENDS[1]]]) {
        const band = (d0, d1, y, m) => { const A = curve(q * d0, s0, s1, 8), B = curve(q * d1, s0, s1, 8), R = [...A, ...B.slice().reverse()]; const h = typeof y === 'function' ? y : () => y; for (let k = 0; k + 1 < A.length; k++) { const P = [A[k], A[k + 1], B[k + 1], B[k]].map(([x, z]) => [x, h(x, z), z]); q > 0 ? g.panel(P[0], P[1], P[2], P[3], m) : g.panel(P[3], P[2], P[1], P[0], m); } return R; };
        const low = (x, z) => WALK - coast(x, z);
        band(24, 34, low, M.paving); band(34, STRIP, low, M.grass);
        const far = curve(q * STRIP, s0, s1, 8), E = q > 0 ? far.slice().reverse() : far; g.skirt(E, low, () => 1.5, tile(L.STONE, 0xd8d0c0, 40), false, false);
        for (const s of [s0, s1]) if (Math.abs(s) > 500) { const e = [at(s, q * 24), at(s, q * STRIP)]; g.skirt((s > 0) === (q > 0) ? e : e.reverse(), WALK, 1, tile(L.STONE, 0xd8d0c0, 40), false, false); }
        yield;
    }
    // Lawns and beds, a hand's breadth above the paving.
    for (const b of beds) { const R = ccw(b.poly), y = (x, z) => walkY(x, z) + 0.16; g.flat(R, y, b.kind === 'grass' ? M.grass : M.flowers); g.skirt(R, y, walkY, stone); }
    yield;
    // The beach: sand from the foot of the steps to below the water line.
    if (!shores) {
    const D = [EDGE.steps, -104, -109, -113.5, -118, -126], A = SOUTH[0] - 26, Z = SOUTH[1] + 26, n = Math.ceil((Z - A) / 9), base = g.count;
    for (let i = 0; i <= n; i++) for (const d of D) { const p = at(A + (Z - A) * i / n, d); g.vertex([p[0], landY(p[0], p[1], 0) + 0.12, p[1]], 0, 1, 0, 0, 0, M.sand); }
    for (let i = 0; i < n; i++) for (let k = 0; k + 1 < D.length; k++) { const a = base + i * D.length + k, b = a + D.length; g.index(a); g.index(a + 1); g.index(b + 1); g.index(a); g.index(b + 1); g.index(b); }
    }
    // Lower walks of the canal.
    for (const q of [1, -1]) for (const [s0, s1] of q > 0 ? [[ENDS[0], -CASCADE.half], [CASCADE.half, ENDS[1]]] : [[ENDS[0], ENDS[1]]]) { const A2 = curve(q * CANAL.half, s0, s1, 8), B2 = curve(q * CANAL.wall, s0, s1, 8); for (let k = 0; k + 1 < A2.length; k++) { const P = [A2[k], A2[k + 1], B2[k + 1], B2[k]].map(([x, z]) => [x, CANAL.low, z]); q > 0 ? g.panel(P[0], P[1], P[2], P[3], M.paving) : g.panel(P[3], P[2], P[1], P[0], M.paving); } }
}
const ccw = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; } return s > 0 ? P.slice().reverse() : P; };
// The strips of part 2 pass below the landings of the coast road.
export const coast = (x, z) => { const [s] = sd(x, z), k = Math.min(Math.abs(s + 320), Math.abs(s - 443)); return k < 34 ? 0.5 * Math.min(1, (34 - k) / 10) : 0; };

// ---- walls, stairs, bridges, rails, the ring walk: one mesh with the solid material. near: rails and posts.
const WARM = light(0xffcf9a, 62), COOL = light(0x9fdcff, 70);
function ribbon(g, P, Q, m) { for (let k = 0; k + 1 < P.length; k++) g.panel(P[k], P[k + 1], Q[k + 1], Q[k], m); }
const rise = (P, y) => P.map(([x, z]) => [x, typeof y === 'function' ? y(x, z) : y, z]);
// An open railing along a line on the floor: flat bars seen from both sides, and posts. One can look through it at the water.
function railing(g, P, fine, top = 1.02) {
    const up = (y) => P.map(p => [p[0], p[1] + y, p[2]]);
    for (const y of fine ? [0.16, 0.40, 0.64, 0.86] : [0.30, 0.68]) { const t = fine ? 0.035 : 0.06, A = up(y), B = up(y + t); ribbon(g, A, B, M.steel); ribbon(g, B, A, M.steel); }
    P.forEach((p, i) => { if (fine || i % 2 === 0) g.beam([p[0], p[1] - 0.04, p[2]], [p[0], p[1] + top + 0.04, p[2]], 0.03, M.steel, fine ? 4 : 3); });
}
export function* buildWorks(g, city, fine = true) {
    const step = fine ? 8 : 14;
    // Quay walls (seen from the water), coping stones with a light line under them, the wall of the lower walk.
    for (const q of [1, -1]) {
        const open = [[ENDS[0], ENDS[1]]], lower = q > 0 ? [[ENDS[0], -CASCADE.half], [CASCADE.half, ENDS[1]]] : open, face = (P, Q, m) => q > 0 ? ribbon(g, P, Q, m) : ribbon(g, Q, P, m), up = (P, Q, m) => q > 0 ? ribbon(g, P, Q, m) : ribbon(g, Q, P, m);
        for (const [a, b] of lower) {
            const C = (d) => curve(q * d, a, b, step), top = (x, z) => WALK - coast(x, z);
            face(rise(C(CANAL.wall), 1), rise(C(CANAL.wall), (x, z) => top(x, z) - 0.3), M.quay);
            face(rise(C(CANAL.wall - 0.3), (x, z) => top(x, z) - 0.32), rise(C(CANAL.wall - 0.3), (x, z) => top(x, z) + 0.12), M.stone); up(rise(C(CANAL.wall - 0.3), (x, z) => top(x, z) + 0.12), rise(C(CANAL.wall + 0.35), (x, z) => top(x, z) + 0.12), M.stone);
            up(rise(C(CANAL.wall + 0.35), (x, z) => top(x, z) + 0.12), rise(C(CANAL.wall + 0.36), (x, z) => top(x, z) - 0.02), M.stone);
            face(rise(C(CANAL.wall - 0.06), (x, z) => top(x, z) - 0.62), rise(C(CANAL.wall - 0.06), (x, z) => top(x, z) - 0.44), WARM);
            face(rise(C(CANAL.half), -2.2), rise(C(CANAL.half), CANAL.low - 0.16), M.quay); face(rise(C(CANAL.half - 0.12), CANAL.low - 0.18), rise(C(CANAL.half - 0.12), CANAL.low + 0.02), M.stone); up(rise(C(CANAL.half - 0.12), CANAL.low + 0.02), rise(C(CANAL.half + 0.4), CANAL.low + 0.02), M.stone);
            face(rise(C(CANAL.half - 0.02), CANAL.low - 0.42), rise(C(CANAL.half - 0.02), CANAL.low - 0.3), COOL);
            yield;
        }
        // Ends of the quays.
        for (const s of ENDS) { const n = inland(s), e = Math.sign(s), t = [-n[1] * e, n[0] * e], P = d => at(s, q * d), A = P(CANAL.half), B = P(CANAL.wall), D = P(STRIP); void t; for (const [a, b, y] of [[A, B, CANAL.low], [B, D, WALK]]) { const w = [[a[0], -4, a[1]], [b[0], -4, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]]; (e > 0) === (q > 0) ? g.panel(...w, M.quay) : g.panel(w[1], w[0], w[3], w[2], M.quay); } }
    }
    // The back wall of the cascade: three shelves the water steps down over.
    for (const [d, y0, y1] of [[24, 3.0, 4.0], [22, 1.6, 3.0], [20, -2.2, 1.6]]) { const h = CASCADE.half, A = curve(d, -h, h, 6.5), B = curve(d + 2, -h, h, 6.5); ribbon(g, rise(A, y0), rise(A, y1), tile(L.STONE, 0xbdb6a8, 34)); if (d < 24) ribbon(g, rise(A, y0 + (y1 - y0)), rise(B, y1), tile(L.STONE, 0xbdb6a8, 34)); }
    { const h = CASCADE.half; ribbon(g, rise(curve(23.6, -h, h, 6.5), WALK - 0.4), rise(curve(23.6, -h, h, 6.5), WALK + 0.12), M.stone); ribbon(g, rise(curve(23.6, -h, h, 6.5), WALK + 0.12), rise(curve(24.4, -h, h, 6.5), WALK + 0.12), M.stone); ribbon(g, rise(curve(23.55, -h, h, 6.5), WALK - 0.4), rise(curve(23.55, -h, h, 6.5), WALK - 0.26), light(0xd8f4ff, 90)); for (const q of [-1, 1]) { const a = at(q * h, 20), b = at(q * h, 24), w = [[a[0], -2, a[1]], [b[0], -2, b[1]], [b[0], WALK, b[1]], [a[0], CANAL.low, a[1]]]; q > 0 ? g.panel(w[1], w[0], w[3], w[2], M.quay) : g.panel(...w, M.quay); g.panel(w[1], w[0], w[3], w[2], M.quay); } }
    yield;
    // Stairs: ten steps up along the wall. Steps into the water beside the lower walk.
    for (const [list, D0, D1, y0, y1, long, m] of [[stairs, CANAL.wall - STAIR.wide, CANAL.wall, CANAL.low, WALK, STAIR.long, 12], [swims, CANAL.half - SWIM.wide, CANAL.half, CANAL.swim, CANAL.low, SWIM.long, 8]]) for (const t of list) {
        const n = inland(t.s), k = fine ? m : 1;
        for (let i = 0; i < k; i++) {
            const u = -long / 2 + (i + 0.5) * long / k, h = fine ? y0 + (y1 - y0) * (i + 1) / k : (y0 + y1) / 2, p = at(t.s + t.dir * u, t.side * (D0 + D1) / 2);
            g.box(p[0], (h + y0 - 0.6) / 2, p[1], long / k / 2 + 0.01, (h - y0 + 0.6) / 2, (D1 - D0) / 2, M.stone, Math.atan2(n[0], n[1]), 'frblt');
        }
        if (fine) { const a = at(t.s - t.dir * long / 2, t.side * (D0 + 0.05)), b = at(t.s + t.dir * long / 2, t.side * (D0 + 0.05)); g.beam([a[0], y0 + 1, a[1]], [b[0], y1 + 1, b[1]], 0.035, M.steel); for (let i = 0; i <= 4; i++) { const q = i / 4; g.beam([a[0] + (b[0] - a[0]) * q, y0 + (y1 - y0) * q - 0.2, a[1] + (b[1] - a[1]) * q], [a[0] + (b[0] - a[0]) * q, y0 + (y1 - y0) * q + 1, a[1] + (b[1] - a[1]) * q], 0.028, M.steel); } }
    }
    yield;
    // Bridges of the streets: pavements, slender deck, parapet of glass with a light under the handrail.
    for (const b of BRIDGES) {
        const D = Array.from({ length: fine ? 13 : 9 }, (_, i, ) => -24 + 48 * i / (fine ? 12 : 8)), under = d => deckY(d) - 0.55 - 0.55 * (d / 24) ** 2, line = (o, y) => D.map(d => { const p = at(b.s + o, d); return [p[0], y(d), p[1]]; }), w = b.half + 0.6;
        for (const q of [1, -1]) {
            const wall = (o, y0, y1, m, out) => { const A = line(q * o, y0), B = line(q * o, y1); (q > 0) === out ? ribbon(g, A, B, m) : ribbon(g, B, A, m); }, walk = [line(q * (b.half - 2), d => deckY(d) + KERB), line(q * w, d => deckY(d) + KERB)];
            q > 0 ? ribbon(g, walk[1], walk[0], M.paving) : ribbon(g, walk[0], walk[1], M.paving);
            wall(b.half - 2, d => deckY(d) - 0.05, d => deckY(d) + KERB, M.stone, false); wall(w, under, d => deckY(d) + KERB + 0.1, M.white, true); wall(w + 0.03, d => deckY(d) - 0.36, d => deckY(d) - 0.2, COOL, true);
            railing(g, line(q * (w - 0.04), d => deckY(d) + KERB), fine, 0.96); g.tube(line(q * w, d => deckY(d) + 1.14), 0.06, 4, M.steel); g.tube(line(q * (w - 0.06), d => deckY(d) + 1.05), 0.025, 3, WARM);
        }
        ribbon(g, line(-w, under), line(w, under), M.white);
        for (const d of [-21.9, 21.9]) for (const o of [-0.6, 0, 0.6]) { const p = at(b.s + o * b.half, d); g.cylinder(p[0], CANAL.low, p[1], 0.38, 0.5, 3.4, 8, M.white); }
        yield;
    }
    // Footbridges: a white bow over the canal with a rib on each side.
    for (const b of ARCHES) {
        const N = fine ? 20 : 12, R = ARCH.reach, D = Array.from({ length: N + 1 }, (_, i) => -R + 2 * R * i / N), line = (o, y) => D.map(d => { const p = at(b.s + o, d); return [p[0], y(d), p[1]]; }), under = d => Math.max(archY(d) - 0.35, Math.abs(d) > 24 ? WALK - 0.1 : 0);
        { const A = line(b.half, archY), B = line(-b.half, archY); ribbon(g, A, B, M.timber); ribbon(g, line(-b.half, under), line(b.half, under), M.white); }
        for (const q of [1, -1]) {
            const wall = (o, y0, y1, m, out) => { const A = line(q * o, y0), B = line(q * o, y1); (q > 0) === out ? ribbon(g, A, B, m) : ribbon(g, B, A, m); }, w = b.half + 0.05;
            wall(w, under, d => archY(d) + 0.12, M.white, true); railing(g, line(q * (b.half - 0.08), archY), fine, 1.04); g.tube(line(q * (b.half - 0.08), d => archY(d) + 1.08), 0.05, 4, M.steel);
            // The rib rises above the deck in the middle and carries it on thin rods.
            const rib = d => archY(d) + 5.4 * Math.max(0, 1 - (d / 23) ** 2) - 0.2, E = D.filter(d => Math.abs(d) <= 23.3), P = E.map(d => { const p = at(b.s + q * (b.half + 0.5 + 0.10 * Math.max(0, rib(d) - archY(d))), d); return [p[0], rib(d), p[1]]; });
            g.tube(P, 0.24, 6, M.white); g.tube(P.map(p => [p[0], p[1] + 0.27, p[2]]), 0.05, 3, COOL);
            if (fine) E.forEach((d, i) => { if (i % 1 === 0 && rib(d) - archY(d) > 0.8) { const p = at(b.s + q * (b.half + 0.02), d); g.beam(P[i], [p[0], archY(d), p[1]], 0.03, M.steel, 3); } });
        }
        yield;
    }
    // Corniche: a promenade edge, seat steps down to the sand.
    { const N = 5, a = SOUTH[0], b = SOUTH[1], S = d => curve(d, a, b, step); for (let i = 0; i < N; i++) { const d0 = EDGE.corniche - i * 1.1, d1 = d0 - 1.1, y1 = WALK - (i + 1) * (WALK - 2.35) / N, y0 = WALK - i * (WALK - 2.35) / N; const lip = rise(S(d0), y1), up = rise(S(d0), y0); ribbon(g, lip, up, M.stone); ribbon(g, rise(S(d1), y1), rise(S(d0), y1), M.stone); if (i % 2 === 0) ribbon(g, rise(S(d0 - 0.02), y1 + 0.02), rise(S(d0 - 0.02), y1 + 0.12), WARM); }
        ribbon(g, rise(S(EDGE.steps), 1.6), rise(S(EDGE.steps), 2.35), M.stone);
        for (const [s, q] of [[a, -1], [b, 1]]) { const P = [at(s, EDGE.corniche), at(s, EDGE.steps)], w = [[P[0][0], 1, P[0][1]], [P[1][0], 1, P[1][1]], [P[1][0], 2.4, P[1][1]], [P[0][0], WALK, P[0][1]]]; q > 0 ? g.panel(w[1], w[0], w[3], w[2], M.stone) : g.panel(...w, M.stone); } }
    yield;
    yield* lakeWorks(g, fine);
    if (city) void inside;
}
// Rim of the lake, the ring walk over the water on its columns, and the four ramps.
function* lakeWorks(g, fine) {
    const n = fine ? 96 : 48, E = (off, y) => Array.from({ length: n + 1 }, (_, k) => { const p = lakeEdge(-k / n * TAU, off); return [p[0], y, p[1]]; }), top = WALK + LAKE.rim;
    const gap = k => { const q = -(k + 0.5) / n * TAU, p = lakeEdge(q, 0.5); return ramps.some(r => { const dx = p[0] - r.x, dz = p[1] - r.z, u = dx * r.n[0] + dz * r.n[1]; return u > 0 && Math.abs(dx * r.n[1] - dz * r.n[0]) < r.half + 0.6; }); };
    const strip = (P, Q, m) => { for (let k = 0; k < n; k++) if (!gap(k)) g.panel(P[k], P[k + 1], Q[k + 1], Q[k], m); };
    strip(E(0.9, WALK - 0.05), E(0.9, top), M.stone); strip(E(0.9, top), E(0.15, top), M.stone); strip(E(0.15, top), E(0.15, LAKE.bed), tile(L.MOSAIC, 0xd4e6e4, 20)); strip(E(0.1, top - 0.06), E(0.1, top - 0.16), light(0xaee6ff, 90));
    yield;
    const m = fine ? 88 : 44, R = (off, y) => Array.from({ length: m + 1 }, (_, k) => { const p = ringAt(-k / m * TAU, off); return [p[0], y, p[1]]; }), y = RING.y, h = RING.half, near = (k, off) => { const p = ringAt(-(k + 0.5) / m * TAU, off); return ramps.some(r => Math.hypot(p[0] - r.x, p[1] - r.z) < r.half + 1.2); };
    ribbon(g, R(h, y), R(-h, y), M.timber); ribbon(g, R(-h - 0.1, y - 0.55), R(h + 0.1, y - 0.55), M.white); ribbon(g, R(h + 0.1, y - 0.55), R(h + 0.1, y + 0.08), M.white); ribbon(g, R(-h - 0.1, y + 0.08), R(-h - 0.1, y - 0.55), M.white);
    ribbon(g, R(h + 0.13, y - 0.4), R(h + 0.13, y - 0.24), light(0xffffff, 100, 31)); ribbon(g, R(-h - 0.13, y - 0.24), R(-h - 0.13, y - 0.4), light(0xffffff, 100, 31));
    ribbon(g, R(-0.5, y - 0.57), R(0.5, y - 0.57), light(0xbfeaff, 60));
    yield;
    for (const q of [1, -1]) { const A = R(q * h, y); let run = []; const flush = () => { if (run.length > 1) { railing(g, run, fine, 1.06); g.tube(run.map(p => [p[0], p[1] + 1.09, p[2]]), 0.045, 4, M.steel); } run = []; }; for (let k = 0; k < m; k++) { if (q > 0 && near(k, h)) { flush(); continue; } if (!run.length) run.push(A[k]); run.push(A[k + 1]); } flush(); }
    for (let k = 0; k < 22; k++) { const q = (k + 0.5) / 22 * TAU, [x, z] = ringAt(q); if (ramps.some(r => Math.hypot(r.x - x, r.z - z) < 5)) continue; g.cylinder(x, LAKE.bed, z, 0.34, 0.24, y - 0.5 - LAKE.bed, fine ? 10 : 6, M.white, false); g.cylinder(x, y - 1.6, z, 0.24, 1.5, 1.05, fine ? 10 : 6, M.white, false); }
    yield;
    for (const r of ramps) {
        const at2 = (u, v, dy) => [r.x + r.n[0] * u + r.n[1] * v, r.y0 + (r.y1 - r.y0) * u / r.long + dy, r.z + r.n[1] * u - r.n[0] * v], w = r.half, N = 6, P = (v, dy) => Array.from({ length: N + 1 }, (_, i) => at2(r.long * i / N, v, dy)), low = P(0, 0).map(p => p);
        void low;
        ribbon(g, P(-w, 0), P(w, 0), M.timber); ribbon(g, P(w, -0.45), P(-w, -0.45), M.white);
        for (const q of [1, -1]) {
            const wall = (v, a, b, m2, out) => { const A = P(q * v, a), B = P(q * v, b); (q > 0) === out ? ribbon(g, B, A, m2) : ribbon(g, A, B, m2); };
            wall(w + 0.05, -0.45, 0.1, M.white, true); railing(g, P(q * w, 0), fine, 1.06); g.tube(P(q * w, 1.1), 0.045, 4, M.steel); wall(w + 0.08, -0.34, -0.2, light(0xffffff, 90, 31), true);
        }
        for (const u of [0.36, 0.72]) { const p = at2(r.long * u, 0, -0.4); g.cylinder(p[0], LAKE.bed, p[2], 0.3, 0.3, p[1] - LAKE.bed, 8, M.white, false); }
    }
}

// ---- stone of the fountains and pools: rims, bowls, steps. Heights as in design() of ../fountains.js.
export const RIM = { tiered: 0.72, ring: 0.52, channel: 0.42, arches: 0.46, pool: 0.16, steps: 0.52 };
export function buildBasins(g, water, fine = true) {
    const pale = tile(L.PLASTER, 0xe6dfd0, 24), dark = tile(L.PLASTER, 0x9d9689, 24), n = fine ? 36 : 18;
    for (const f of water) {
        if (f.kind === 'parts') continue;
        const c = Math.cos(f.ry || 0), s = Math.sin(f.ry || 0), P = (u, y, v) => [f.x + u * c + v * s, f.y + y, f.z - u * s + v * c], ring = (r, y) => Array.from({ length: n }, (_, k) => P(r * Math.cos(-k / n * TAU), y, r * Math.sin(-k / n * TAU))), h = RIM[f.kind];
        const turn = (S, m) => g.loft(S.map(([r, y]) => ring(r, y)), m, { smooth: false, bays: 1 });
        if (f.r) {
            const r = f.r; turn([[r + 0.55, 0], [r + 0.42, h - 0.12], [r + 0.55, h - 0.1], [r + 0.55, h], [r - 0.02, h], [r - 0.02, h - 0.1], [r, 0]], pale); g.tube([...ring(r - 0.05, h - 0.13), ring(r - 0.05, h - 0.13)[0]], 0.03, 3, light(0xbfeaff, 110));
            if (f.kind === 'tiered') {
                const k = r / 5.8, bowl = (y, q, d, stem) => turn([[0.2 * q + 0.1, y - d - stem], [q * 0.13 + 0.08, y - d - stem * 0.4], [q * 0.18 + 0.12, y - d], [q * 0.62, y - d * 0.62], [q * 0.93, y - d * 0.2], [q, y - 0.02], [q, y + 0.015], [q * 0.955, y + 0.015], [q * 0.9, y - 0.1]].map(([a, b]) => [a * k, b * k]), pale);
                turn([[1.5 * k, 0.3], [1.35 * k, 0.75 * k], [0.7 * k, 0.8 * k]], dark); bowl(2.1, 2.5, 0.62, 0.95); bowl(3.45, 1.55, 0.48, 0.9); bowl(4.5, 0.8, 0.36, 0.72);
            }
        } else if (f.kind === 'steps') {
            const N = 5, rise = 0.42, base = 0.36, deep = 1.15, B = (u, y, v, a, b, d, m) => { const p = P(u, y, v); g.box(p[0], p[1], p[2], a, b, d, m, f.ry || 0); };
            for (let i = 0; i < N; i++) { const top = base + (N - i) * rise - 0.03; B(0, top / 2, -f.hz + (i + 0.5) * deep, f.hx - 0.3, top / 2, deep / 2, tile(L.STONE, 0xa9a69c, 24)); }
            for (const q of [-1, 1]) { for (let i = 0; i < N; i++) { const top = base + (N - i) * rise + 0.3; B(q * (f.hx + 0.02), top / 2, -f.hz + (i + 0.5) * deep, 0.32, top / 2, deep / 2, pale); } B(q * (f.hx + 0.3), h / 2, (N * deep) / 2, 0.3, h / 2, f.hz - N * deep / 2 + 0.3, pale); }
            B(0, (base + N * rise + 0.5) / 2, -f.hz - 0.25, f.hx + 0.34, (base + N * rise + 0.5) / 2, 0.25, pale); B(0, h / 2, f.hz + 0.3, f.hx + 0.6, h / 2, 0.3, pale);
            { const p = P(0, base + N * rise + 0.1, -f.hz + 0.02); g.box(p[0], p[1], p[2], f.hx - 0.4, 0.05, 0.03, light(0xffe0b0, 110), f.ry || 0, 'f'); }
        } else {
            const B = (u, v, a, d, m = pale) => { const p = P(u, h / 2, v); g.box(p[0], p[1], p[2], a, h / 2, d, m, f.ry || 0); }, e = 0.3;
            for (const q of [-1, 1]) { B(0, q * (f.hz + e), f.hx + 2 * e, e); B(q * (f.hx + e), 0, e, f.hz); }
            for (const q of [-1, 1]) { const p = P(q * (f.hx - 0.01), h - 0.1, 0); g.box(p[0], p[1], p[2], 0.015, 0.03, f.hz, light(0xbfeaff, 100), f.ry || 0, q > 0 ? 'l' : 'r'); }
            if (f.kind === 'pool') { const R = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const p = P(a * (f.hx + 2.6), 0, b * (f.hz + 2.6)); return [p[0], p[2]]; }); g.flat(R, f.y + 0.03, M.timber, []); }
        }
    }
}
