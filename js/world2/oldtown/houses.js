// T-032 L3b-2: the houses of the old town at three levels, from the plan:
//   far   walls to the open and a low roof: the skyline from the other bank and from the air
//   mid   storeys, party walls above the neighbours, real roofs, rooms over passages
//   near  added in front of mid: cornices, balconies, bays, dormers, chimneys, shop fronts, signs, lanterns
import { ground } from './land.js';
import { tile, plain, light, stripes, mapped, pic, M, lin } from './mesh.js';
import { L } from './paint.js';
import { roomIndex } from './names.js';
import { SHUTTER, AWNING, sideOf, centre, inradius, ARCADE } from './plan.js';

const ROOF = { slate: L.SLATE, zinc: L.ZINC, copper: L.ZINC, tile: L.TILE, brown: L.TILE };
const cover = h => h.cover || (h.cover = Object.entries({ slate: [0x5a6470, 0x4e5862, 0x687079], zinc: [0x8b979f, 0x9aa5ab, 0x7f8b94], copper: [0x68a18a, 0x5c9582, 0x7aae95], tile: [0xb1633f, 0xa65a3c, 0xbd7449], brown: [0x7a5544, 0x86604a] }).find(([, v]) => v.includes(h.roof))?.[0] || 'slate');
const WALL = [L.ASHLAR, L.PLASTER, L.BRICK, L.PLASTER];
const side = (P, i) => { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, b, l, u, n: [u[1], -u[0]], ry: Math.atan2(u[1], -u[0]), at: (s, o = 0) => [a[0] + u[0] * s + u[1] * o, a[1] + u[1] * s - u[0] * o] }; };
const bays = (l, h) => Math.max(1, Math.round(l / (h.kind === 'grand' ? 3.6 : h.kind === 'arcade' ? 3.2 : h.style === 2 ? 2.7 : 2.95)));
const storeys = h => Math.min(7, Math.max(1, Math.round((h.h - h.hill - h.gh) / h.sh) + 1));
export const foot = h => h.y + h.hill, top = h => h.y + h.h;
const face = (h, l, shop = false, wall = WALL[h.style]) => ({ l: wall + 4 * h.style, k: 2, t: h.seed, p: h.accent + 8 * storeys(h) + (shop && h.shop ? 64 : 0), c: lin(h.wall) });
const bare = h => tile(WALL[h.style], h.wall, h.style === 2 ? 22 : 36);
const roofing = (h, s = 1) => ({ l: ROOF[cover(h)], k: 1, t: 0, p: 0, c: lin(h.roof, s) });
// Heights along a facade in storeys: the ground floor is higher than the others.
const v = (h, y) => { const f = foot(h); return y < f + h.gh ? (y - f) / h.gh : 1 + (y - f - h.gh) / h.sh; };
const scaled = (P, k) => { const [x, z] = centre(P); return P.map(p => [x + (p[0] - x) * k, z + (p[1] - z) * k, p[2]]); };

// ---- roofs. y: the eaves
function profile(g, h, y, S, front = null) {     // along the front, from the front eaves over to the back: [part of the depth, height]
    const [a, b, c, d] = h.P, m = roofing(h), A = t => [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t], B = t => [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t], w = Math.hypot(a[0] - b[0], a[1] - b[1]), D = Math.hypot(a[0] - d[0], a[1] - d[1]);
    let run = 0;
    for (let i = 1; i < S.length; i++) {
        const [s, p] = S[i - 1], [t, q] = S[i], a0 = A(s), b0 = B(s), a1 = A(t), b1 = B(t), l = Math.hypot((t - s) * D, q - p), n = front && (i === 1 || i === S.length - 1) ? front : null;
        if (n && i === 1) g.quad([b0[0], y + p, b0[1]], [a0[0], y + p, a0[1]], [a1[0], y + q, a1[1]], [b1[0], y + q, b1[1]], n, [[0, 0], [bays(w, h), 0], [bays(w, h), 1], [0, 1]]);
        else g.quad([b0[0], y + p, b0[1]], [a0[0], y + p, a0[1]], [a1[0], y + q, a1[1]], [b1[0], y + q, b1[1]], m, [[0, -run / 2.6], [w / 2.6, -run / 2.6], [w / 2.6, -(run + l) / 2.6], [0, -(run + l) / 2.6]]);
        run += l;
    }
    // The gable ends, down to the top of the walls.
    const w2 = bare(h), V = (f, [t, q]) => { const e = f(t); return [e[0], y + q, e[1]]; }, I = [[0, 0], ...S.filter(([t, q]) => t >= 0 && t <= 1 && q > 0.01), [1, 0]];
    for (let i = 1; i < I.length - 1; i++) { g.facet(V(A, I[0]), V(A, I[i + 1]), V(A, I[i]), w2); g.facet(V(B, I[0]), V(B, I[i]), V(B, I[i + 1]), w2); }
}
function rings(g, h, y, S, front = null, P = h.P) {     // rings about the centre: [scale, height]; the last one is closed
    const m = roofing(h), n = P.length, R = S.map(([k]) => scaled(P, k)); let run = 0;
    for (let i = 1; i < S.length; i++) {
        const l = Math.hypot(S[i][1] - S[i - 1][1], (S[i - 1][0] - S[i][0]) * 6);
        for (let k = 0; k < n; k++) {
            const j = (k + 1) % n, a = R[i - 1][k], b = R[i - 1][j], c = R[i][j], d = R[i][k], w = Math.hypot(a[0] - b[0], a[1] - b[1]), e = Math.hypot(c[0] - d[0], c[1] - d[1]);
            const f = front && i === 1 && h.F.includes(k) && w > 2.2 ? front : m, u = f === m ? w / 2.6 : bays(w, h), o = f === m ? (w - e) / 5.2 : 0, v0 = f === m ? -run / 2.6 : 0, v1 = f === m ? -(run + l) / 2.6 : 1;
            g.panel([b[0], y + S[i - 1][1], b[1]], [a[0], y + S[i - 1][1], a[1]], [d[0], y + S[i][1], d[1]], [c[0], y + S[i][1], c[1]], f, [[0, v0], [u, v0], [u - o, v1], [o, v1]]);
        }
        run += l;
    }
    if (S.at(-1)[0] > 0.02) g.plate(R.at(-1), y + S.at(-1)[1], tile(ROOF[cover(h)] === L.TILE ? L.ZINC : ROOF[cover(h)], h.roof, 30));
}
function gableFront(g, h, y) {                     // the ridge runs back from the street
    const [a, b, c, d] = h.P, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], f = mid(a, b), r = mid(d, c), m = roofing(h), w = bare(h), t = y + h.rise, D = Math.hypot(a[0] - d[0], a[1] - d[1]) / 2.6, s = Math.hypot(h.rise, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2) / 2.6;
    const V = (p, q) => [p[0], q, p[1]];
    g.quad(V(a, y), V(d, y), V(r, t), V(f, t), m, [[0, 0], [D, 0], [D, -s], [0, -s]]); g.quad(V(c, y), V(b, y), V(f, t), V(r, t), m, [[0, 0], [D, 0], [D, -s], [0, -s]]);
    // Stepped or plain gable a little in front and above the roof.
    g.facet(V(b, y), V(a, y), V(f, t + 0.1), w); g.facet(V(d, y), V(c, y), V(r, t), w);
}
const PARAPET = 0.95;
// Terraces of clay slabs or stone, zinc, now and then a lawn.
const flatRoof = h => [tile(L.SLABS, 0xc98a62, 24), tile(L.ZINC, 0x9fabb0, 26), tile(L.SLABS, 0xb98d70, 20), tile(L.GRASS, 0xd8e0b8, 40), tile(L.ZINC, 0x86949c, 26), tile(L.SLABS, 0xb5aa98, 28)][h.id % 6];
function roof(g, h, detail) {
    const y = top(h), r = h.rise, mans = { ...face(h, 0, false, L.SLATE), c: lin(h.roof) };
    if (h.form === 'flat') { if (detail) for (let i = 0; i < h.P.length; i++) { const e = side(h.P, i), fr = h.F.includes(i); g.wall(e.a, e.b, y, y + (fr ? PARAPET : 0.4), bare(h)); if (fr) g.wall(e.b, e.a, y, y + PARAPET, bare(h)); } g.plate(h.P, y + 0.02, flatRoof(h)); return; }
    if (h.form === 'spire') { rings(g, h, y, [[1, 0], [1.07, 0.12], [0.62, r * 0.24], [0.44, r * 0.42], [0, r]]); return; }
    if (h.kind === 'run' || h.kind === 'arcade' && h.P.length === 4) {
        const run = h.kind === 'arcade' ? { ...h, P: [h.P[2], h.P[3], h.P[0], h.P[1]] } : h;
        if (h.form === 'mansard') return profile(g, run, y, detail ? [[0.0, 0], [0.09, 3], [0.5, r], [0.91, 3], [1, 0]] : [[0, 0], [0.12, 3], [0.5, r], [1, 0]], mans);
        if (h.form === 'front') return gableFront(g, h, y);
        return profile(g, run, y, [[-0.045, -0.09 * r], [0.5, r], [1.03, -0.06 * r]]);
    }
    const i = inradius(h.P);
    if (h.form === 'mansard') return rings(g, h, y, [[1, 0], [Math.max(0.55, 1 - 0.95 / i), 3], [Math.max(0.12, 1 - 3.4 / i), r]], mans);
    rings(g, h, y, [[1, 0], [i > 6 ? Math.max(0.15, 1 - 5 / i) : 0, r]]);
}

// ---- mid level
export function mid(g, h) {
    const y0 = h.low, y1 = top(h), f = foot(h), wall = bare(h), grandStone = h.kind === 'grand';
    for (let i = 0; i < h.P.length; i++) {
        const e = side(h.P, i), open = h.F.includes(i) || h.open;
        if (e.l < 0.05) continue;
        if (!open) { g.wall(e.a, e.b, Math.max(y0, Math.min(f + h.gh + 1.4 * h.sh, y1 - 1.2 * h.sh)), y1, wall); continue; }
        const label = sideOf(e.a[2]), n = e.l < 2.2 ? 0 : bays(e.l, h), m = face(h, e.l, i === h.front || label === 'cut' || label === 'square' || label === 'street'), u = n || 0.3;
        if (h.kind === 'arcade' && i === h.front) { arcade(g, h, e, m, n); g.wall(e.a, e.b, f + h.gh, y1, m, u, 1, v(h, y1)); continue; }
        g.wall(e.a, e.b, y0, f + h.gh, m, u, v(h, y0), 1); g.wall(e.a, e.b, f + h.gh, y1, m, u, 1, v(h, y1));
    }
    roof(g, h, true);
    if (grandStone) crown(g, h);
}
// The covered walk under the arcades: pillars, a beam, the shop wall behind and a ceiling.
function arcade(g, h, e, m, n) {
    const f = foot(h), y = f + h.gh, d = ARCADE.deep, step = e.l / n, inner = { ...e, a: e.at(0.0, -d), b: e.at(e.l, -d) };
    g.wall(inner.a, inner.b, h.low, y, m, n, v(h, h.low), 1);
    g.plate([e.a, e.b, inner.b, inner.a], y - 0.5, M.pale, true);
    for (let k = 0; k <= n; k++) { const [x, z] = e.at(k * step, -0.36); g.box(x, (h.low + y - 0.9) / 2, z, 0.34, (y - 0.9 - h.low) / 2, 0.34, M.stone, e.ry, 'frbl'); }
    g.wall(e.a, e.b, y - 1.0, y, M.stone); g.wall(inner.b, inner.a, y - 1.0, y - 0.5, M.stone);
    { const p = e.at(0, -0.7), q = e.at(e.l, -0.7); g.wall(q, p, y - 1.0, y - 0.5, M.stone); g.plate([e.a, e.b, q, p], y - 1.0, M.stone, true); }
}
// Hotels, theatres, libraries ...: a tall middle, corner turrets or a glazed hall.
function crown(g, h) {
    const y = top(h) + (h.form === 'flat' ? 0.1 : h.rise), P = h.P, [x, z] = centre(P), r = Math.min(7.5, inradius(P) * 0.42), copper = { l: L.ZINC, k: 1, t: 0, p: 0, c: lin(0x6aa38c) };
    if (h.use === 'theatre' || h.use === 'library' || h.use === 'baths') { g.turn(x, z, [[r, y - 1.5], [r, y + 3.4]], 12, { ...face(h, 0), l: L.PLASTER + 4, p: 8 * 2 }); g.turn(x, z, [[r, y + 3.3], [r * 1.08, y + 3.3], [r * 0.95, y + 4.6 + r * 0.25], [r * 0.62, y + 4.4 + r * 0.7], [0.12, y + 4.6 + r * 0.92]], 12, copper); g.turn(x, z, [[0.7, y + 4.2 + r * 0.9], [0.7, y + 6 + r * 0.9], [0, y + 7.4 + r * 0.9]], 6, M.pale); }
    else if (h.use === 'gallery') { g.turn(x, z, [[r * 1.3, y - 1.4], [r * 1.3, y + 0.8], [0, y + 4]], 8, M.glass); }
    else for (let i = 0; i < P.length; i++) if (P[i][2] === 'cut') { const e = side(P, i), m = [(e.a[0] + e.b[0]) / 2 - e.n[0] * 2.4, (e.a[1] + e.b[1]) / 2 - e.n[1] * 2.4]; g.turn(m[0], m[1], [[2.5, top(h) - 1], [2.5, top(h) + 3.4]], 8, { ...face(h, 0), p: 8 * 2 }); g.turn(m[0], m[1], [[2.5, top(h) + 3.4], [2.8, top(h) + 3.4], [1.9, top(h) + 6], [0, top(h) + 9.5]], 8, copper); }
}

// ---- far level: outer walls in one piece, a tent for a roof
export function far(g, h, low = false) {
    const y1 = top(h);
    if (h.level > 1 && low) return;
    for (const i of h.F) { const e = side(h.P, i); if (sideOf(e.a[2]) === 'cut' && low) continue; g.wall(e.a, e.b, h.low, y1, face(h, e.l, true), bays(e.l, h), v(h, h.low), v(h, y1)); }
    if (h.form === 'flat') { g.plate(h.P, y1, flatRoof(h)); return; }
    const c = centre(h.P), m = roofing(h), t = y1 + h.rise * (h.form === 'spire' ? 1 : 0.92);
    if (h.P.length === 4 && (h.kind === 'run' || h.kind === 'arcade') && h.form !== 'front') {
        const [a, b, d, e] = h.kind === 'arcade' ? [h.P[2], h.P[3], h.P[0], h.P[1]] : h.P, p = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], q = [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2], V = (s, y) => [s[0], y, s[1]];
        g.panel(V(b, y1), V(a, y1), V(p, t), V(q, t), m, [[0, 0], [4, 0], [4, -2], [0, -2]]); g.panel(V(e, y1), V(d, y1), V(q, t), V(p, t), m, [[0, 0], [4, 0], [4, -2], [0, -2]]);
        g.facet(V(a, y1), V(e, y1), V(p, t), m); g.facet(V(d, y1), V(b, y1), V(q, t), m); return;
    }
    for (let k = 0; k < h.P.length; k++) { const a = h.P[k], b = h.P[(k + 1) % h.P.length]; g.facet([b[0], y1, b[1]], [a[0], y1, a[1]], [c[0], t, c[1]], m, [0, 0], [3, 0], [1.5, -2.5]); }
}

// ---- near level
export function near(g, h, fine) {
    if (h.level) { if (fine) chimneys(g, h); if (h.form === 'flat') terrace(g, h); return; }
    const f = foot(h), y1 = top(h), trim = plain(h.trim), n = storeys(h);
    for (const i of h.F) {
        const e = side(h.P, i), kind = sideOf(e.a[2]), N = bays(e.l, h), step = e.l / N;
        if (e.l < 2.2 || kind === 'edge' || h.kind === 'arcade' && i !== h.front && kind !== 'street') continue;
        const strip = (y, o, t, m = trim) => { const [x, z] = e.at(e.l / 2, o / 2); g.box(x, y, z, e.l / 2, t / 2, o / 2, m, e.ry, 'futb'); };
        // Cornice, the course over the ground floor.
        strip(y1 - 0.2, h.style === 0 || h.kind !== 'run' ? 0.5 : 0.32, 0.4); strip(f + h.gh, 0.16, 0.26);
        if (h.style === 0 && fine) strip(y1 - 0.62, 0.2, 0.18);
        const rail = (s, w, y, o) => { const [x, z] = e.at(s, o / 2), a = e.at(s - w / 2, o), b = e.at(s + w / 2, o), c = e.at(s - w / 2, 0), d = e.at(s + w / 2, 0), m = { l: 0, k: 9, t: 0, p: 0, c: lin(h.wall, 0.8) }; g.box(x, y - 0.09, z, w / 2, 0.09, o / 2, trim, e.ry, 'frltu'); g.wall(a, b, y, y + 0.95, m, w * 7.5); g.wall(c, a, y, y + 0.95, m, o * 7.5); g.wall(b, d, y, y + 0.95, m, o * 7.5); };
        const at = k => f + h.gh + k * h.sh;
        if (kind !== 'cut' || h.style !== 2) {
            if (h.style === 0) { if (e.l > 5) for (const k of n > 5 ? [0, n - 3] : [0]) rail(e.l / 2, e.l - 1.1, at(k), 0.75); }
            else if (h.style === 1) { for (let b = 0; b < N; b++) for (let k = 0; k < Math.min(n - 2, fine ? 4 : 2); k++) if ((b + k * (h.seed % 2)) % 2 === 0) rail((b + 0.5) * step, Math.min(1.7, step * 0.62), at(k), 0.8); }
            else if (h.style === 2) { const b = h.seed % N, w = Math.min(2.3, step * 0.86), s = (b + 0.5) * step, k1 = Math.min(3, n - 2), y = at(0) - 0.1, t = at(k1), a = e.at(s - w / 2 + 0.3, 0.85), c = e.at(s + w / 2 - 0.3, 0.85), q = e.at(s - w / 2, 0), r = e.at(s + w / 2, 0), m = { ...face(h, 0), l: L.PLASTER + 8, c: lin(h.trim) }; for (const [u, z] of [[a, c], [q, a], [c, r]]) g.wall(u, z, y, t, m, 1, 1, 1 + k1); g.plate([a, c, r, q], t, tile(L.ZINC, h.roof, 20)); g.plate([a, c, r, q], y, trim, true); }
            else for (let b = 0; b < N; b++) for (let k = 0; k < Math.min(n - 2, fine ? 3 : 1); k += 2) { const [x, z] = e.at((b + 0.5) * step, 0.2); g.box(x, at(k) + 0.26 * h.sh - 0.1, z, Math.min(0.62, step * 0.2), 0.16, 0.18, mapped(L.GOODS, 0xffffff), e.ry, ''); boxOf(g, x, at(k) + 0.26 * h.sh - 0.06, z, Math.min(0.62, step * 0.2), 0.17, 0.18, 'geranium', e.ry); }
        }
        if (h.form === 'mansard' && (h.kind === 'run' || h.kind === 'arcade')) dormers(g, h, e, N, step, y1);
        if (h.kind === 'arcade') { if (i === h.front) front(g, h, side([e.at(0, -ARCADE.deep), e.at(e.l, -ARCADE.deep)], 0), i, N, true); }
        else if (i === h.front) front(g, h, e, i, N, false);
        // A corner shop whose front is hardly wider than its door has its windows round the corner.
        else if (h.shop && h.kind === 'corner' && kind !== 'cut' && e.l > 3 && side(h.P, h.front).l < 5) display(g, h, e, 0.65, e.l - 0.65, e.l - 0.65, Math.max(e.l - 1.3, 3));
    }
    if (h.kind === 'run' && h.form === 'front' && h.F.length) { const e = side(h.P, 0), [x, z] = e.at(e.l / 2, 0.06); g.box(x, y1 + h.rise * 0.34, z, 0.5, 0.62, 0.05, trim, e.ry, 'frlt'); g.box(x, y1 + h.rise * 0.34, z + 0, 0.36, 0.48, 0.08, M.glass, e.ry, 'f'); }
    if (fine) chimneys(g, h);
    if (h.form === 'flat') terrace(g, h);
}
// A box that shows one of the painted goods on front and top.
export function boxOf(g, x, y, z, hx, hy, hz, name, ry = 0, tint = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (u, v, w) => [x + u * hx * c + w * hz * s, y + v * hy, z - u * hx * s + w * hz * c], m = { ...mapped(L.GOODS, 0xffffff), t: tint }, k = Math.min(1, hy / hx * 1.3);
    g.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), m, pic(name, 0, 0, 1, k)); g.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), m, pic(name, 0, 0, 1, Math.min(1, hz / hx)));
    g.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), m, pic(name, 0, 0, 0.5, k)); g.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), m, pic(name, 0, 0, 0.5, k));
}
function dormers(g, h, e, N, step, y) {
    const m = { ...face(h, 0), l: L.PLASTER + 4 * (h.style === 1 ? 0 : h.style), c: lin(h.trim) }, w = Math.min(0.78, step * 0.27), D = Math.hypot(h.P[0][0] - h.P[3][0], h.P[0][1] - h.P[3][1]);
    for (let b = 0; b < N; b++) { const s = (b + 0.5) * step, a = e.at(s - w, -0.12), c = e.at(s + w, -0.12), q = e.at(s - w, -0.09 * D - 0.3), r = e.at(s + w, -0.09 * D - 0.3), lo = y + 0.42, hi = y + 2.3, k = e.at(s, -0.1), j = e.at(s, -0.09 * D - 0.5); g.wall(a, c, lo, hi, m, 1, 2, 3); g.wall(q, a, lo, hi, plain(h.trim)); g.wall(c, r, lo, hi, plain(h.trim)); const V = (p, t) => [p[0], t, p[1]], z = tile(L.ZINC, h.roof, 20); g.panel(V(a, hi), V(q, hi), V(j, hi + 0.5), V(k, hi + 0.5), z); g.panel(V(r, hi), V(c, hi), V(k, hi + 0.5), V(j, hi + 0.5), z); g.facet(V(c, hi), V(a, hi), V(k, hi + 0.5), plain(h.trim)); }
}
function chimneys(g, h) {
    if (h.form === 'spire' || h.kind === 'grand' || h.id % 3 === 2) return;
    const [x, z] = centre(h.P), p = h.P[(h.id + 1) % h.P.length], k = 0.55, y = top(h), cx = x + (p[0] - x) * k, cz = z + (p[1] - z) * k, ry = (h.id % 7) * 0.4, t = h.form === 'flat' ? 1.5 : h.rise + 0.9;
    g.box(cx, y + t / 2, cz, 0.42, t / 2, 0.26, tile(L.BRICK, 0xa98a74, 22), ry); for (const q of [-0.2, 0.2]) g.box(cx + q * Math.cos(ry), y + t + 0.16, cz - q * Math.sin(ry), 0.09, 0.16, 0.09, plain(0xb0704c), ry, 'frbl');
}
// Life on the flat roofs: a pergola, pots, a parasol.
function terrace(g, h) {
    const [x, z] = centre(h.P), y = top(h) + 0.02, r = Math.min(2.6, inradius(h.P) * 0.5), ry = h.id * 0.7; if (r < 1.3 || h.id % 4 === 3) return;
    const c = Math.cos(ry), s = Math.sin(ry), P = (u, w) => [x + u * c + w * s, z - u * s + w * c];
    if (h.id % 2) { for (const [u, w] of [[-r, -r * 0.7], [r, -r * 0.7], [r, r * 0.7], [-r, r * 0.7]]) { const q = P(u, w); g.box(q[0], y + 1.2, q[1], 0.06, 1.2, 0.06, M.wood, ry, 'frbl'); } for (let k = -2; k <= 2; k++) { const q = P(k * r / 2, 0); g.box(q[0], y + 2.45, q[1], 0.05, 0.06, r * 0.8, M.wood, ry, 'frblu'); } for (const w of [-0.7, 0.7]) { const q = P(0, w * r); g.box(q[0], y + 2.36, q[1], r, 0.05, 0.05, M.wood, ry, 'frblt'); } }
    else { g.turn(x, z, [[1.45, y + 2.1], [0, y + 2.7]], 8, stripes(AWNING[h.id % AWNING.length])); g.box(x, y + 1.34, z, 0.04, 1.34, 0.04, M.pale, ry, 'frbl'); }
    for (const [u, w] of [[-r, 0], [r * 0.7, -r * 0.8]]) { const q = P(u, w); boxOf(g, q[0], y + 0.4, q[1], 0.55, 0.4, 0.3, h.id % 3 ? 'geranium' : 'flowers', ry); }
}
// Glass before a room of T-036 (../shops.js): from s0 to s1 along the side, `left` is where the room begins (seen from
// outside its left end), `wide` its width.
function pane(g, h, e, s0, s1, v0, v1, d, left, wide) {
    const f = foot(h), a = e.at(s0, d), b = e.at(s1, d), t0 = 64 * roomIndex(h.shop.trade) + left, p = t0 - s1, q = t0 - s0;
    g.quad([b[0], v0, b[1]], [a[0], v0, a[1]], [a[0], v1, a[1]], [b[0], v1, b[1]], { l: Math.min(255, Math.round(wide * 10)), k: 3, t: h.shop.variant, p: Math.round(Math.min(3.35, h.gh - 0.9) * 10), c: [1, 1, 1] }, [[p, v0 - f], [q, v0 - f], [q, v1 - f], [p, v1 - f]]);
}
// A shop window with its frame.
function display(g, h, e, x0, x1, left, wide) {
    const f = foot(h), y0 = f + 0.55, y1 = f + Math.min(3.35, h.gh - 0.9), w = x1 - x0, u = Math.max(1, Math.round(w / 2.2)), fr = plain(SHUTTER[h.accent], 0), mid_ = (x0 + x1) / 2;
    const slab = (s, y, hx, hy, d, faces) => { const [x, z] = e.at(s, d); g.box(x, y, z, hx, hy, d, fr, e.ry, faces); };
    pane(g, h, e, x0, x1, y0, y1, 0.13, left, wide);
    slab(mid_, (f - 0.3 + y0) / 2, w / 2 + 0.12, (y0 - f + 0.3) / 2, 0.1, 'frlt'); slab(mid_, y1 + 0.06, w / 2 + 0.12, 0.08, 0.11, 'frltu'); for (let k = 0; k <= u; k++) slab(x0 + w * k / u, (y0 + y1) / 2, 0.055, (y1 - y0) / 2, 0.09, 'frl');
}
// The front at street level: door, shop window, board with the name, awning, hanging sign.
function front(g, h, e, i, N, inner) {
    const f = foot(h), t = h.door ? Math.min(e.l - 0.9, Math.max(0.9, h.door[0] * e.l)) : e.l / 2, accent = SHUTTER[h.accent], gy = Math.min(f, ground(...e.at(t, 0.5))), dh = 2.55;
    const slab = (s, y, hx, hy, d, m, faces = 'frlt') => { const [x, z] = e.at(s, d); g.box(x, y, z, hx, hy, d, m, e.ry, faces); };
    if (h.hill > 0.12) { const k = Math.ceil(h.hill / 0.17); for (let q = 0; q < k; q++) { const o = (k - q) * 0.15, [x, z] = e.at(t, o); g.box(x, gy - 0.4 + (h.hill * (q + 1) / k + 0.4) / 2, z, 0.95, (h.hill * (q + 1) / k + 0.4) / 2, o, M.stone, e.ry, 'frlt'); } }
    slab(t, f + dh / 2 + 0.12, 0.74, dh / 2 + 0.12, 0.07, plain(h.trim)); 
    if (!h.shop) { slab(t, f + dh / 2, 0.54, dh / 2, 0.09, tile(L.WOOD, accent, 16), 'f'); slab(t, f + dh * 0.86, 0.5, 0.2, 0.1, M.glass, 'f'); return; }
    // The window takes the front beside the door. One room of T-036 lies behind both panes, from the door to the far end of the window.
    const x0 = Math.max(0.55, t - 24.8), x1 = t - 0.95, y1 = f + Math.min(3.35, h.gh - 0.9), left = t + 0.54, wide = Math.max(left - x0, 3);
    pane(g, h, e, t - 0.54, left, f, f + dh, 0.18, left, wide);
    if (x1 - x0 > 1.4) display(g, h, e, x0, x1, left, wide);
    // Board and letters: a name of its own for every shop.
    const by = f + h.gh - 0.55, L0 = Math.min(e.l - 0.7, 0.36 * h.shop.name.length + 1.2), sm = e.l / 2, m = plain(accent); slab(sm, by, e.l / 2 - 0.3, 0.3, 0.09, m, 'frltu');
    { const [x, z] = e.at(sm, 0.19); g.text(h.shop.name, x, by, z, [-e.u[0], -e.u[1]], 0.46, accent, h.seed % 3 === 0 ? 1 : 0, L0); }
    if (h.shop.awning && !inner && x1 > x0 + 1.4) { const y = Math.min(f + h.gh - 0.95, y1 + 0.42), o = 1.25, a = e.at(x0 - 0.1, 0.02), b = e.at(x1 + 0.1, 0.02), c = e.at(x1 + 0.1, o), d = e.at(x0 - 0.1, o), V = (q, t2) => [q[0], t2, q[1]], w = (x1 - x0) * 1.6, s = stripes(h.shop.awning); g.quad(V(c, y - 0.62), V(d, y - 0.62), V(a, y), V(b, y), s, [[0, 0], [w, 0], [w, 1], [0, 1]]); g.wall(d, c, y - 0.86, y - 0.62, s, w); g.quad(V(d, y - 0.64), V(c, y - 0.64), V(b, y - 0.03), V(a, y - 0.03), plain(h.shop.awning)); }
    // A board on a bracket, across the walk: initials of the shop.
    if (!inner && h.seed % 5 < 3) { const s = Math.min(e.l - 0.35, t + 0.95), y = f + h.gh + 0.55, [x, z] = e.at(s, 0.55), [bx, bz] = e.at(s, 0.5); g.box(bx, y + 0.35, bz, 0.02, 0.02, 0.5, M.iron, e.ry, 'frltu'); g.box(x, y, z, 0.035, 0.34, 0.34, plain(h.shop.cloth), e.ry, 'frbltu'); for (const q of [1, -1]) { const o = [x - e.u[0] * 0.045 * q, z - e.u[1] * 0.045 * q]; g.text(h.shop.name[0], o[0], y, o[1], [e.n[0] * -q, e.n[1] * -q], 0.62, h.shop.cloth, 0); } }
}

// ---- over the passages: rooms across at mid level; arches, lanterns, cloth and wall lamps near by
export function overhead(g, q, detail) {
    const l = q.length, u = [(q.b[0] - q.a[0]) / l, (q.b[1] - q.a[1]) / l], n = [-u[1], u[0]], at = (s, d) => [q.a[0] + u[0] * s + n[0] * d, q.a[1] + u[1] * s + n[1] * d], W = q.w / 2 + 0.75;   // into the walls, which stand back a little here and there
    for (const o of q.over) {
        const m = at(o.s, 0), y = ground(...m), k = q.id * 7 + Math.floor(o.s);
        if (o.kind === 'room' && !detail) {
            const y0 = y + 3.9, y1 = y0 + 3.1 * o.floors, w = [0xe9c79e, 0xeee3ca, 0xb98262, 0xcfd9c2, 0xe3b878][k % 5], f = { l: L.PLASTER + 4 * (k % 4), k: 2, t: k % 251, p: (k % 8) + 8 * 7, c: lin(w) }, A = at(o.s - o.long, -W), B = at(o.s - o.long, W), C = at(o.s + o.long, W), D = at(o.s + o.long, -W), t = y1 + 1.5, V = (p, h) => [p[0], h, p[1]], r = { l: L.TILE, k: 1, t: 0, p: 0, c: lin([0xb1633f, 0x5a6470, 0x7a5544][k % 3]) };
            const P = polygon([A, B, C, D]); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], long = Math.abs((b[0] - a[0]) * n[0] + (b[1] - a[1]) * n[1]) > 1; if (long) g.wall(a, b, y0, y1, f, 2, 1, 1 + o.floors); }
            g.plate(P, y0, tile(L.WOOD, 0x8a6a4a, 20), true);
            const e = at(o.s, -W), h = at(o.s, W); g.panel(V(A, y1), V(B, y1), V(h, t), V(e, t), r, [[0, 0], [2, 0], [2, 1], [0, 1]]); g.panel(V(C, y1), V(D, y1), V(e, t), V(h, t), r, [[0, 0], [2, 0], [2, 1], [0, 1]]);
            for (const s of [-1, 1]) { const N = 6, R = q.w / 2 + 0.05, z = o.s + s * o.long; for (let i = 0; i < N; i++) { const p = i / N * 2 - 1, r1 = (i + 1) / N * 2 - 1, h0 = y0 - 1.0 + 0.95 * Math.sqrt(Math.max(0, 1 - p * p)), h1 = y0 - 1.0 + 0.95 * Math.sqrt(Math.max(0, 1 - r1 * r1)), a = at(z, p * R), b = at(z, r1 * R); g.panel(V(a, h0), V(b, h1), V(b, y0), V(a, y0), M.stone); g.panel(V(b, h1), V(a, h0), V(a, y0), V(b, y0), M.stone); } }
        }
        if (!detail) continue;
        if (o.kind === 'arch') { const N = 7, R = W, V = (p, h) => [p[0], h, p[1]], base = y + 3.7, H = p => base + 1.15 * Math.sqrt(Math.max(0, 1 - p * p)); for (let i = 0; i < N; i++) { const p = i / N * 2 - 1, r = (i + 1) / N * 2 - 1, a = at(o.s - 0.3, p * R), b = at(o.s - 0.3, r * R), c = at(o.s + 0.3, r * R), d = at(o.s + 0.3, p * R), t = base + 1.75; g.panel(V(b, H(r)), V(a, H(p)), V(a, t), V(b, t), M.stone); g.panel(V(d, H(p)), V(c, H(r)), V(c, t), V(d, t), M.stone); g.panel(V(a, H(p)), V(b, H(r)), V(c, H(r)), V(d, H(p)), M.stone); g.panel(V(d, H(p)), V(c, H(r)), V(b, H(r)), V(a, H(p)), M.stone); g.panel(V(a, t), V(d, t), V(c, t), V(b, t), M.stone); g.panel(V(b, t), V(c, t), V(d, t), V(a, t), M.stone); } }
        else if (o.kind === 'string') { for (const s of [-1.6, 0.2, 1.9]) if (o.s + s > 1 && o.s + s < l - 1) lights(g, [...up(at(o.s + s, -W), y + 4.3)], [...up(at(o.s + s + 0.9, W), y + 4.5)], 0.45, [0xffd08a, 0xffb46a, 0xffe2b0][o.tone], 5); }
        else if (o.kind === 'cloth') { const c = AWNING[o.tone], V = (p, h) => [p[0], h, p[1]], a = at(o.s - 1.3, -W), b = at(o.s - 1.3, W), d = at(o.s + 1.3, -W), e = at(o.s + 1.3, W), i = at(o.s - 1.3, 0), j = at(o.s + 1.3, 0), t = y + 4.6, m2 = stripes(c); for (const [A, B, C, D, h0, h1] of [[a, i, j, d, t, t - 0.5], [i, b, e, j, t - 0.5, t]]) { g.panel(V(A, h0), V(B, h1), V(C, h1), V(D, h0), m2, [[0, 0], [2, 0], [2, 3], [0, 3]]); g.panel(V(D, h0), V(C, h1), V(B, h1), V(A, h0), m2, [[0, 3], [2, 3], [2, 0], [0, 0]]); } }
    }
    if (detail) for (const s of q.lights) bracket(g, ...s);
}
const up = (p, y) => [p[0], y, p[1]];
const polygon = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? P : P.slice().reverse(); };
// A lantern on an iron bracket at a wall: foot of the bracket on the wall, ry = away from it.
export function bracket(g, x, z, ry) {
    const y = ground(x, z) + 3.1, s = Math.sin(ry), c = Math.cos(ry);
    g.box(x + s * 0.3, y + 0.36, z + c * 0.3, 0.02, 0.02, 0.3, M.iron, ry, 'frltu'); g.box(x + s * 0.52, y, z + c * 0.52, 0.13, 0.2, 0.13, light(0xffc880, 95), ry, 'frbl'); g.turn(x + s * 0.52, z + c * 0.52, [[0.2, y + 0.2], [0, y + 0.4]], 4, M.iron, ry + Math.PI / 4);
}
// A cord with small lamps between two points.
export function lights(g, a, b, sag, hex, n = 6) {
    const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], m = light(hex, 80), r = 0.085;
    for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n), w = 0.014; g.panel([p[0], p[1] - w, p[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [p[0], p[1] + w, p[2]], M.iron); g.panel([q[0], q[1] - w, q[2]], [p[0], p[1] - w, p[2]], [p[0], p[1] + w, p[2]], [q[0], q[1] + w, q[2]], M.iron); }
    for (let i = 1; i < n; i++) { const [x, y, z] = P(i / n); g.turn(x, z, [[0, y - 0.2], [r, y - 0.1], [0, y]], 3, m); }
}
