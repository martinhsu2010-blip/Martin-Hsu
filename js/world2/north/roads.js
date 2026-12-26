// T-046 stage 1: what one sees of the roads and the ground of the north coast: asphalt, verges, the rounded mouths laid over the
// older roads, lines, the bank behind the port with its walls, guard rails, lamps, signs, trees. Heights come from land.js.
import { KIND, at, random, lump } from './geo.js';
import { SIGN } from './paint.js';
import { PORT } from './plan.js';
import { land, surfaceY, bankY, bankAt, wallOn, lanesY } from './land.js';
import { along, heightOn, nearest, toRing, paved, clamp, mix, VERGE } from './net.js';

const hyp = Math.hypot, UP = [0, 1, 0], ASPHALT = 0x47494c, WHITE = 0xe8e6dc, YELLOW = 0xd9a92e, GRAVEL = 0x8d8472, CON = 0xaaa69a;
const mainRow = (q, o) => { const a = along(land.net.main, q); return [a.x + a.nx * o, a.z + a.nz * o]; };
const slope = (f, x, z) => { const a = f(x + 0.7, z) - f(x - 0.7, z), b = f(x, z + 0.7) - f(x, z - 0.7), l = hyp(a, 1.4, b); return [-a / l, 1.4 / l, -b / l]; };
// The colour of the island's own ground (../clipmap.js) for a height and a normal.
const unit = v => v < 0 ? 0 : v > 1 ? 1 : v, S = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
export function groundColour(h, ny) {
    const rock = unit((1 - ny - 0.035) * 8) * 0.55, sand = unit((2.5 - h) / 1.5) * (1 - rock), dry = unit((h - 10) / 40) * (1 - rock - sand), g = Math.max(0, 1 - rock - sand - dry);
    return S(0.17 * g + 0.39 * dry + 0.32 * rock + 0.73 * sand) << 16 | S(0.32 * g + 0.38 * dry + 0.29 * rock + 0.59 * sand) << 8 | S(0.09 * g + 0.13 * dry + 0.26 * rock + 0.34 * sand);
}

// ---- areas: an outline cut into triangles with sides below "size", each corner at its height
export function area(g, ring, size, height, colour, lift = 0) {
    const P = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return hyp(p[0] - q[0], p[1] - q[1]) > 0.02; }), n = P.length, idx = Array.from({ length: n }, (_, i) => i), turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let A = 0; for (let i = 0; i < n; i++) A += P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1]; if (A < 0) idx.reverse(); const T = [];
    while (idx.length > 3) {
        let best = -1, score = -1; for (let i = 0; i < idx.length; i++) {
            const a = P[idx[(i + idx.length - 1) % idx.length]], b = P[idx[i]], c = P[idx[(i + 1) % idx.length]], t = turn(a, b, c); if (t <= 1e-7) continue; let ok = true;
            for (const k of idx) { const p = P[k]; if (p === a || p === b || p === c) continue; if (turn(a, b, p) >= -1e-9 && turn(b, c, p) >= -1e-9 && turn(c, a, p) >= -1e-9) { ok = false; break; } }
            if (!ok) continue; const s = t / (hyp(a[0] - c[0], a[1] - c[1]) ** 2 + hyp(a[0] - b[0], a[1] - b[1]) ** 2 + hyp(b[0] - c[0], b[1] - c[1]) ** 2); if (s > score) { score = s; best = i; }
        }
        if (best < 0) break; const m = idx.length; T.push([idx[(best + m - 1) % m], idx[best], idx[(best + 1) % m]]); idx.splice(best, 1);
    }
    T.push(idx.slice()); const V = P.map(p => [p[0], p[1]]), cut = new Map(), half = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = cut.get(k); if (i === undefined) { i = V.length; V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2]); cut.set(k, i); } return i; }, long = (a, b) => hyp(V[a][0] - V[b][0], V[a][1] - V[b][1]) > size;
    let L = T; for (let pass = 0; pass < 6; pass++) { const N = []; let any = false; for (const [a, b, c] of L) { const e = [long(a, b), long(b, c), long(c, a)], k = e[0] + e[1] + e[2]; if (!k) { N.push([a, b, c]); continue; } any = true; const ab = e[0] && half(a, b), bc = e[1] && half(b, c), ca = e[2] && half(c, a); if (k === 3) N.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); else if (k === 1) e[0] ? N.push([a, ab, c], [ab, b, c]) : e[1] ? N.push([a, b, bc], [a, bc, c]) : N.push([a, b, ca], [ca, b, c]); else if (!e[0]) N.push([c, ca, bc], [ca, a, b], [ca, b, bc]); else if (!e[1]) N.push([a, ab, ca], [ab, b, c], [ab, c, ca]); else N.push([b, bc, ab], [ab, bc, c], [ab, c, a]); } L = N; if (!any) break; }
    const I = V.map(([x, z]) => g.vertex([x, height(x, z) + lift, z], slope(height, x, z), typeof colour === 'function' ? colour(x, z) : colour)); for (const [a, b, c] of L) g.tri(I[a], I[c], I[b]); return L.length;
}
// A strip between two offsets along port-main or another line. y(x, z) the height of the paving.
function strip(g, L, q0, q1, offsets, colours, height, step = 4) {
    const n = Math.max(1, Math.ceil((q1 - q0) / step)); let last = null;
    for (let i = 0; i <= n; i++) { const a = along(L, mix(q0, q1, i / n)), row = offsets.map(([o, dy], k) => { const x = a.x + a.nx * o, z = a.z + a.nz * o; return g.vertex([x, height(x, z) + dy, z], UP, colours[k]); }); if (last) for (let k = 0; k < row.length - 1; k++) { g.tri(last[k], row[k + 1], row[k]); g.tri(last[k], last[k + 1], row[k + 1]); } last = row; }
}

// ---- where port-main meets the coast road: what is laid over the older road, from its white line outwards
const LAP = { coast: 6.98, lane: 5 };
export function mouth(j) {
    const side = j.arms.find(a => a.yield), [p, q] = j.arms.filter(a => a !== side), T = p.L, S = side.L, o = Math.sign(nearest(T, ...j.at(side, 25)).o), P = [], w = LAP.coast;
    const k = j.corners.filter(c => c.R), left = k.find(c => c.b === side), right = k.find(c => c.a === side), arc = c => c.arc.map(t => [c.c[0] + c.R * Math.cos(t), c.c[1] + c.R * Math.sin(t)]);
    for (const e of arc(left)) P.push(e); const run = (s, u0, u1) => { const n = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 3)); for (let i = 1; i <= n; i++) P.push(j.at(side, mix(u0, u1, i / n), s * S.half)); };
    run(-1, left.sb, side.mouth); P.push(j.at(side, side.mouth, 0)); run(1, side.mouth, side.mouth); if (side.mouth - right.sa > 0.05) { const n = Math.max(1, Math.ceil((side.mouth - right.sa) / 3)); for (let i = 1; i <= n; i++) P.push(j.at(side, mix(side.mouth, right.sa, i / n), S.half)); }
    for (const e of arc(right).slice(1)) P.push(e); const qa = nearest(T, ...P.at(-1)).q, qb = nearest(T, ...P[0]).q, n = Math.ceil(Math.abs(qb - qa) / 3); for (let i = 0; i <= n; i++) { const a = along(T, mix(qa, qb, i / n)); P.push([a.x + a.nx * o * w, a.z + a.nz * o * w]); }
    return { ring: P, side, T, S, o, from: Math.min(qa, qb), to: Math.max(qa, qb) };
}
const lanes = lanesY;
const onCape = (x, z) => { const { old, knoll } = land.net, c = nearest(old.cape, x, z), y = heightOn(old.cape, c.q); if (c.d < 10) return y; const m = nearest(knoll, x, z), t = clamp((c.d - 10) / 12, 0, 1); return mix(y, heightOn(knoll, m.q), t * t * (3 - 2 * t)); };
const onCoast = (x, z) => { const c = nearest(land.net.old.coast, x, z); return c.d <= 10 ? heightOn(land.net.old.coast, c.q) : surfaceY(x, z); };

// The new roads, on ground of their own.
export function asphalt(g) {
    const { main, yard, by } = land.net, w = by.west.arms.find(a => a.L === main).mouth, e = main.len - by.east.arms.find(a => a.L === main).mouth;
    g.of(KIND.ASPHALT, () => {
        // Under the mouths laid over the coast road it goes on for 2.5 m: no slit with the ground in it.
        const G = ['gate-west', 'gate-east'].map(id => by[id]), cuts = G.map(j => { const a = j.arms.find(a => a.L === main); return [a.q0 - j.arms.find(b => b.L === main && b.s < 0).mouth, a.q0 + j.arms.find(b => b.L === main && b.s > 0).mouth]; }), O = [[-6.5, 0], [-3.65, 0], [0, 0.03], [3.65, 0], [6.5, 0]], C = O.map(() => ASPHALT);
        let q = w - 2.5; for (const [a, b] of [...cuts, [e + 2.5, e]]) { strip(g, main, q, a, O, C, surfaceY, 4); q = b; }
        for (const j of G) area(g, j.ring, 6, () => PORT.level, ASPHALT, 0.02); const m0 = G[0].arms.find(a => a.L === yard).mouth, m1 = yard.len - G[1].arms.find(a => a.L === yard).mouth; strip(g, yard, m0, m1, [[-6.5, 0.012], [0, 0.03], [6.5, 0.012]], C, () => PORT.level, 5);
    });
}
// Laid over older paving: drawn in front of it.
export function patches(g) {
    const { by, old } = land.net; g.of(KIND.ASPHALT, () => {
        for (const [id, h] of [['west', onCoast], ['east', onCoast], ['cape', onCape]]) { const m = mouth(by[id]); area(g, m.ring, 4, h, ASPHALT, 0.055); strip(g, m.T, m.from + 3, m.to - 3, [[-0.42, 0.055], [0.42, 0.055]], [ASPHALT, ASPHALT], (x, z) => heightOn(m.T, nearest(m.T, x, z).q), 4); }
        area(g, by.knoll.ring, 3, lanes, ASPHALT, 0.05);
    });
}

// ---- painted lines
function paint(g, L, q0, q1, o, w, c, h, { on = 0, off = 0, lift = 0.02, phase = 0 } = {}) {
    const piece = (a, b) => strip(g, L, a, b, [[o - w / 2, lift], [o + w / 2, lift]], [c, c], h, 3); if (!on) { if (q1 > q0) piece(q0, q1); return; } for (let q = q0 + phase; q + on <= q1; q += on + off) piece(q, q + on);
}
const bar = (g, j, a, u, o0, o1, w, c, h, lift, gaps = 0) => { const n = gaps ? Math.round(Math.abs(o1 - o0) / gaps) : 1; for (let i = 0; i < n; i++) { const s = mix(o0, o1, i / n), e = mix(o0, o1, (i + (gaps ? 0.55 : 1)) / n), P = [j.at(a, u, s), j.at(a, u, e), j.at(a, u + w, e), j.at(a, u + w, s)].map(([x, z]) => [x, h(x, z) + lift, z]); const A = (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]); g.quad(...(A > 0 ? [P[0], P[3], P[2], P[1]] : P), c, null, UP); } };
// An arrow on the road, ahead (0) or to one side (-1 left, 1 right); u: metres from the junction to its point.
function arrow(g, j, a, u, o, bend, h, lift) {
    const to = (f, s) => { const [x, z] = j.at(a, u + f, o + s); return [x, h(x, z) + lift, z]; }, q = (...P) => { const A = (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]); g.quad(...(A > 0 ? [P[0], P[3], P[2], P[1]] : P), WHITE, null, UP); };
    q(to(5, -0.08), to(5, 0.08), to(bend ? 1.6 : 1.5, 0.08), to(bend ? 1.6 : 1.5, -0.08)); if (!bend) { q(to(1.6, -0.36), to(1.6, 0.36), to(0, 0.02), to(0, -0.02)); return; } const b = -bend; q(to(1.6, 0.08 * -b), to(1.76, 0.08 * -b), to(1.76, b * 0.7), to(1.6, b * 0.7)); q(to(1.2, b * 0.7), to(2.16, b * 0.7), to(1.7, b * 1.5), to(1.66, b * 1.5));
}
function sideLines(g, j, a, h, lift, stop) {      // the side road before its line: lanes, line, arrows
    const line = a.L.line, clear = Math.max(...j.corners.filter(c => c.R).map(c => c.a === a ? c.sa : c.sb)), T = j.arms.find(b => b !== a && b.L !== a.L).L, at0 = (() => { let u = 0; while (nearest(T, ...j.at(a, u, -line)).d < T.half + 1.4 || nearest(T, ...j.at(a, u, 0)).d < T.half + 1.4) u += 0.2; return u; })();
    // Right-hand traffic: who comes along the arm towards the junction keeps to its left side as seen from the junction.
    if (stop) bar(g, j, a, at0, -line, -0.12, 0.45, WHITE, h, lift); else bar(g, j, a, at0, -line, -0.12, 0.5, WHITE, h, lift, 0.9);
    return { at0, clear };
}
export function lines(g) {
    const { main, yard, by } = land.net, H = surfaceY, F = () => PORT.level, GW = by['gate-west'], GE = by['gate-east'], arm = (j, L, s = 0) => j.arms.find(a => a.L === L && (!s || a.s === s)), W = arm(by.west, main), E = arm(by.east, main), l = 0.05;
    const q0 = W.mouth, q1 = main.len - E.mouth;
    const gates = [GW, GE].map(j => { const a = arm(j, main, -1), b = arm(j, main, 1); return [a.q0 - a.mouth, b.q0 + b.mouth, a.q0]; });
    // Through line of the side of the bank; the other side opens at the two gates.
    paint(g, main, q0, q1, main.line, 0.14, WHITE, H, { lift: l }); { let q = q0; for (const [a, b] of [...gates, [q1, 0]]) { paint(g, main, q, a, -main.line, 0.14, WHITE, H, { lift: l }); q = b; } }
    // The middle: two yellow lines near the junctions and on the ramps, dashes along the port, open at the gates.
    const solid = (a, b, h = H, L = main) => { for (const o of [-0.13, 0.13]) paint(g, L, a, b, o, 0.12, YELLOW, h, { lift: l }); };
    solid(q0, gates[0][0]); solid(gates[0][1], gates[0][1] + 30); paint(g, main, gates[0][1] + 34, gates[1][0] - 34, 0, 0.14, YELLOW, H, { on: 4, off: 6, lift: l }); solid(gates[1][0] - 30, gates[1][0]); solid(gates[1][1], q1);
    for (const [, , q] of gates) paint(g, main, q - 14, q + 14, 0, 0.14, YELLOW, H, { on: 1.6, off: 1.6, lift: l });
    // The road through the port.
    const a = arm(GW, yard), b = arm(GE, yard), y0 = sideLines(g, GW, a, F, l, false), y1 = sideLines(g, GE, b, F, l, false); for (const s of [-1, 1]) paint(g, yard, a.mouth, yard.len - b.mouth, s * yard.line, 0.14, WHITE, F, { lift: l });
    solid(y0.at0 + 0.6, 34, F, yard); solid(yard.len - 34, yard.len - y1.at0 - 0.6, F, yard); paint(g, yard, 38, yard.len - 38, 0, 0.14, YELLOW, F, { on: 4, off: 6, lift: l });
    for (const [j, k, s] of [[GW, a, y0.at0], [GE, b, y1.at0]]) { arrow(g, j, k, s + 4, -1.9, 1, F, l); for (const t of [-1, 1]) { const m = arm(j, main, t); arrow(g, j, m, m.mouth + 5, -1.9, 0, H, l); } }
}
// Lines on what is laid over the older roads, in front of that.
export function overLines(g) {
    const { by, knoll, old, main } = land.net, lift = 0.085;
    for (const id of ['west', 'east']) {
        const j = by[id], a = j.arms.find(k => k.L === main), e = sideLines(g, j, a, onCoast, lift, true), run = (u0, u1, o, w, c) => { const q = [u0, u1].map(u => a.q0 + a.s * u).sort((x, y) => x - y); paint(g, main, q[0], q[1], o, w, c, onCoast, { lift }); };
        for (const o of [-0.13, 0.13]) run(e.at0 + 0.6, a.mouth, o, 0.12, YELLOW); for (const c of j.corners) if (c.R) run(c.a === a ? c.sa : c.sb, a.mouth, (c.a === a ? 1 : -1) * a.s * main.line, 0.14, WHITE); if (a.mouth > e.at0 + 9) arrow(g, j, a, e.at0 + 3, -1.9, 1, onCoast, lift);
    }
    for (const [id, h] of [['west', onCoast], ['east', onCoast], ['cape', onCape]]) {
        const m = mouth(by[id]), T = m.T, y = (x, z) => heightOn(T, nearest(T, x, z).q); for (const o of [-0.2, 0.2]) { paint(g, T, m.from - 1, m.from + 4, o, 0.14, YELLOW, y, { lift }); paint(g, T, m.to - 4, m.to + 1, o, 0.14, YELLOW, y, { lift }); }
        paint(g, T, m.from + 1, m.to - 1, m.o * T.line, 0.16, WHITE, y, { on: 1, off: 1.4, lift }); if (id === 'cape') { const a = by.cape.arms.find(k => k.L === knoll), s = sideLines(g, by.cape, a, onCape, lift, true), c = knoll.len; for (const o of [-0.13, 0.13]) paint(g, knoll, c - a.mouth, c - s.at0 - 0.6, o, 0.12, YELLOW, onCape, { lift }); for (const o of [-1, 1]) paint(g, knoll, c - a.mouth, c - s.clear, o * knoll.line, 0.14, WHITE, onCape, { lift }); }
    }
    // Knoll: the way from the west goes on to Windridge, the lane from Northgate gives way.
    const j = by.knoll, n = j.arms.find(a => a.L === old.northgate), k = j.arms.find(a => a.L === knoll), w = j.arms.find(a => a.L === old.windridge), s = sideLines(g, j, n, lanes, lift, true);
    for (const o of [-0.13, 0.13]) { paint(g, knoll, 0, k.mouth, o, 0.12, YELLOW, lanes, { lift }); paint(g, old.windridge, 0, w.mouth, o, 0.12, YELLOW, lanes, { lift }); paint(g, old.northgate, s.at0 + 0.6, n.mouth, o, 0.12, YELLOW, lanes, { lift }); }
    const R = j.corners; for (const c of R) if (c.R) { const r = c.R + 1.35, P = c.arc.map(t => [c.c[0] + r * Math.cos(t), c.c[1] + r * Math.sin(t)]), Q = c.arc.map(t => [c.c[0] + (r + 0.14) * Math.cos(t), c.c[1] + (r + 0.14) * Math.sin(t)]); for (let i = 1; i < P.length; i++) { const V = [P[i - 1], P[i], Q[i], Q[i - 1]].map(([x, z]) => [x, lanes(x, z) + lift, z]), A = (V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) - (V[1][2] - V[0][2]) * (V[2][0] - V[0][0]); g.quad(...(A > 0 ? [V[0], V[3], V[2], V[1]] : V), WHITE, null, UP); }
        for (const [a, side, from] of [[c.a, 1, c.sa], [c.b, -1, c.sb]]) paint(g, a.L, from, a.mouth, side * a.L.line, 0.14, WHITE, lanes, { lift }); }
    for (const [L, a, o] of [[knoll, k, -knoll.line], [old.windridge, w, old.windridge.line]]) paint(g, L, 0, a.mouth, L === knoll ? o * openSide(j, k) : o * openSide(j, w), 0.14, WHITE, lanes, { lift });
}
// Which side of an arm has no fillet beside it (the straight side of the three-way at Knoll).
const openSide = (j, a) => { const c = j.corners.find(k => !k.R); return c.a === a ? (a.L === land.net.knoll ? -1 : 1) : (a.L === land.net.knoll ? 1 : -1); };

// ---- ground
export function ground(g) {
    const { main, edge, by } = land.net, x0 = edge[0][0], x1 = edge.at(-1)[0], cols = []; for (let x = x0; x < x1 - 0.5; x += x < -140 || x > 490 ? 2 : 4) cols.push(x); cols.push(x1);
    const N = 11, rows = cols.map(x => { const [a, b] = bankAt(x), m = nearest(main, x, a), t = Math.abs(along(main, m.q).nz) || 1, v = Math.min(a + VERGE / Math.max(0.35, t), b), L = [[x, a, 0], [x, v, 0]]; const s = Math.min(v + 0.42, b); for (let i = 0; i <= N; i++) L.push([x, mix(s, b, i / N), 1]); return L; });
    const V = rows.map(L => L.map(([x, z, k]) => { let y; if (!k) y = onCoast(x, z) - (z > L[0][1] ? 0.05 : 0.004); else y = bankY(x, z) - 0.02; const n = k ? slope((a, b) => bankY(a, b), x, z) : UP; const noisy = k ? groundColour(y, n[1]) : GRAVEL; return { p: [x, y, z], n, c: noisy, k }; }));
    const put = (a, b, c, d) => { g.tri(a, b, c); g.tri(a, c, d); }; const make = (kind, i0, i1) => g.of(kind, () => { const I = V.map(L => L.slice(i0, i1 + 1).map(v => g.vertex(v.p, v.n, v.c))); for (let i = 1; i < I.length; i++) for (let k = 0; k < i1 - i0; k++) put(I[i - 1][k], I[i - 1][k + 1], I[i][k + 1], I[i][k]); });
    make(KIND.GRAVEL, 0, 1); make(KIND.GROUND, 2, N + 2);
    // The verge on the side of the sea, where there is no wall.
    g.of(KIND.GRAVEL, () => { const w = by.west.arms.find(a => a.L === main).open, e = by.east.arms.find(a => a.L === main).open, q = x => nearest(main, x, land.net.main.z[0] < -1 ? zAt(x) : 0).q; for (const [a, b] of [[Math.max(...w) - 2, q(-146)], [q(503), main.len - Math.max(...e) + 2]]) if (b > a) strip(g, main, a, b, [[-9.4, -0.75], [-8.1, -0.06], [-6.5, -0.004]], [GRAVEL, GRAVEL, GRAVEL], surfaceY, 2.5); });
    // Rounded corners: a rim of gravel round the paving.
    for (const j of [by.west, by.east, by.cape, by.knoll]) for (const c of j.corners) if (c.R) g.of(KIND.GRAVEL, () => { const h = j === by.cape ? onCape : j === by.knoll ? lanes : onCoast; let l = null; for (const t of c.arc) { const row = [c.R + 0.05, c.R - 1.1, c.R - 2.4].map((r, k) => { const x = c.c[0] + r * Math.cos(t), z = c.c[1] + r * Math.sin(t); return g.vertex([x, h(x, z) + [0.03, -0.03, -0.7][k], z], UP, GRAVEL); }); if (l) for (let k = 0; k < 2; k++) c.arc[1] > c.arc[0] ? (g.tri(l[k], l[k + 1], row[k + 1]), g.tri(l[k], row[k + 1], row[k])) : (g.tri(l[k], row[k + 1], l[k + 1]), g.tri(l[k], row[k], row[k + 1])); l = row; } });
}
const zAt = x => { const { main } = land.net; let b = 1e9, z = 0; for (let i = 0; i <= main.n; i++) { const d = Math.abs(main.x[i] - x); if (d < b) { b = d; z = main.z[i]; } } return z; };

// ---- walls, guard rails, lamps, signs: also what one bumps into (solids)
const N1 = -1996.5, runs = () => {      // guard rails [line of points], the side the traffic is on
    const { main, by } = land.net, out = [], push = (P, why) => { if (P.length > 1) out.push({ P, why }); }; let P = [];
    const keep = (x, z) => [by.west, by.east].every(j => !paved(j, x, z) && toRing(j.ring, x, z) > 0.6);
    // Sea side of port-main, where the ground lies more than 0.8 m lower.
    for (let q = 0; q <= main.len; q += 4) { const [x, z] = mainRow(q, -6.9), y = surfaceY(x, z), high = y - PORT.level > 0.8 && q > 20 && q < main.len - 20; if (high && keep(x, z)) P.push([x, y, z]); else { push(P, 'ramp'); P = []; } } push(P, 'ramp');
    return out;
};
const LAMPS = () => { const { main } = land.net, out = []; for (let q = 44; q < main.len - 56; q += 46) { const a = along(main, q), o = 7.35; out.push({ x: a.x + a.nx * o, z: a.z + a.nz * o, y: surfaceY(a.x + a.nx * 7.3, a.z + a.nz * 7.3) - 0.05, ry: Math.atan2(-a.nx, -a.nz) }); } return out; };
// Boards before the junctions: line, arc length, side, name(s) and which way.
const BOARDS = () => {
    const { by, old, main } = land.net, C = old.coast, W = nearest(C, by.west.x, by.west.z).q, E = nearest(C, by.east.x, by.east.z).q, K = nearest(old.cape, by.cape.x, by.cape.z).q, B = [], add = (L, q, dir, names, h) => { const a = along(L, q), o = dir * (L.half + 2.1), x = a.x + a.nx * o, z = a.z + a.nz * o; B.push({ x, z, y: h(x, z), ry: Math.atan2(-a.tx * dir, -a.tz * dir), names, L, q, dir }); };
    const flat = L => (x, z) => heightOn(L, nearest(L, x, z).q) - 0.1, M = (x, z) => surfaceY(x, z) - 0.06;
    add(C, W - 78, 1, [['tokyo', 0], ['port', -1]], flat(C)); add(C, W + 78, -1, [['port', 1]], flat(C)); add(C, E - 78, 1, [['tokyo', 0], ['port', -1]], flat(C)); add(C, E + 78, -1, [['port', 1]], flat(C));
    add(old.cape, K - 60, 1, [['port', 0], ['tokyo', 1]], flat(old.cape)); add(old.cape, K + 60, -1, [['port', 0], ['tokyo', -1]], flat(old.cape));
    add(main, 62, -1, [['tokyo', -1]], M); add(main, main.len - 70, 1, [['tokyo', -1]], M); return B;
};
const STOPS = () => { const { by, main, knoll, old } = land.net, out = []; for (const [id, L] of [['west', main], ['east', main], ['cape', knoll], ['knoll', old.northgate]]) { const j = by[id], a = j.arms.find(k => k.L === L), u = Math.max(...j.corners.filter(c => c.R).map(c => c.a === a ? c.sa : c.sb)) + 1, p = j.at(a, u, -(L.half + 1.1)), b = j.at(a, u - 1, -(L.half + 1.1)), h = id === 'cape' ? onCape : id === 'knoll' ? lanes : onCoast; out.push({ x: p[0], z: p[1], y: h(...p) - 0.15, ry: Math.atan2(p[0] - b[0], p[1] - b[1]), L, q: a.q0 + a.s * u, dir: -a.s }); } return out; };
let kept = null;
export const furniture = () => kept?.net === land.net ? kept : kept = { net: land.net, rails: runs(), lamps: LAMPS(), boards: BOARDS(), stops: STOPS() };

export function walls(g) {
    const { main } = land.net; g.of(KIND.CONCRETE, () => {
        // Sea side: under the edge of the road down to the level of the port, or to the ground beyond it.
        const X = []; for (let x = -146; x <= 503; x += 4) X.push(Math.min(503, x)); if (X.at(-1) < 503) X.push(503); const top = x => surfaceY(x, N1 + 0.3), foot = x => x < PORT.x0 || x > PORT.x1 ? 1.4 : PORT.level - 0.2;
        for (let i = 1; i < X.length; i++) { const [a, b] = [X[i - 1], X[i]], za = seaEdge(a), zb = seaEdge(b), ya = top(a), yb = top(b); if (Math.max(ya, yb) < PORT.level + 0.06) continue; const f = Math.min(foot(a), foot(b)); g.quad([b, f, zb - 0.45], [a, f, za - 0.45], [a, ya + 0.12, za - 0.45], [b, yb + 0.12, zb - 0.45], 0x9a958a); g.quad([a, ya + 0.12, za], [b, yb + 0.12, zb], [b, yb + 0.12, zb - 0.45], [a, ya + 0.12, za - 0.45], CON); g.quad([a, ya - 0.1, za], [b, yb - 0.1, zb], [b, yb + 0.12, zb], [a, ya + 0.12, za], CON); }
        for (const [x, s] of [[-146, -1], [503, 1]]) { const z = seaEdge(x), y = top(x); g.box(x, (y - 1) / 2 + 0.06, z + 1.2, 0.5, y + 1.12, 3.4, 0x9a958a, s < 0 ? 'xYzZ' : 'XYzZ'); }
        // Land side: holds the bank.
        const step = 4, o0 = main.half + VERGE, o1 = o0 + 0.42; let l = null; for (let q = 40; q < main.len - 40; q += step) { const h = wallOn(land.net, q); if (h < 0.12) { l = null; continue; } const [x0, z0] = mainRow(q, o0), [x1, z1] = mainRow(q, o1), y = surfaceY(x0, z0, nearest(main, x0, z0)), r = [[x0, y - 0.2, z0], [x0, y + h + 0.16, z0], [x1, y + h + 0.16, z1], [x1, y + h - 0.3, z1]]; if (l) { g.quad(r[0], l[0], l[1], r[1], 0x9a958a); g.quad(r[1], l[1], l[2], r[2], CON); g.quad(r[2], l[2], l[3], r[3], CON); } l = r; }
    });
}
const seaEdge = x => { const { main } = land.net, m = nearest(main, x, zAt(x)), a = along(main, m.q); return a.z - a.nz * main.half - (x - a.x) * a.nx / (a.nz || 1); };
export function rails(g) {
    const C = 0xb9bfc2; for (const { P } of furniture().rails) for (let i = 0; i < P.length; i++) {
        const [x, y, z] = P[i]; g.box(x, y + 0.32, z, 0.14, 0.86, 0.14, 0x8f979b, 'xXYzZ'); if (!i) continue; const [u, v, w] = P[i - 1]; if (g.near) for (const k of [0.5, 0.68]) g.beam([u, v + k, w], [x, y + k, z], 0.1, 0.14, C); else g.beam([u, v + 0.6, w], [x, y + 0.6, z], 0.1, 0.32, C);
    }
}
export function lampPosts(g) { for (const p of furniture().lamps) { g.push(at(p.x, p.y, p.z, p.ry)); g.cyl(0, 0.3, 0, 0.2, 0.6, 0x8c9296, 8); g.cyl(0, 4.4, 0, 0.09, 8.8, 0x9aa1a5, g.near ? 8 : 5, 'y', 0.06, 0); g.beam([0, 8.7, 0], [0, 9.1, 2.1], 0.09, 0.09, 0x9aa1a5, 5); g.box(0, 9.12, 2.5, 0.26, 0.12, 0.9, 0x5c646b); g.lamp(0, 9.03, 2.5, 0.2, 0.05, 0.7, 0xffdca8, 0.9); g.pop(); } }
export function boards(g) {
    const GREEN = 0x006b3f, WHITE = 0xffffff; for (const b of furniture().boards) {
        const H = 0.98, h = b.names.length * H, y0 = 2.5; g.push(at(b.x, b.y, b.z, b.ry)); for (const s of [-1.15, 1.15]) g.beam([s, -1.6, -0.08], [s, y0 + h, -0.08], 0.1, 0.1, 0x9aa1a5, 6); g.of(KIND.CLEAN, () => g.box(0, y0 + h / 2, -0.03, 3.6, h + 0.08, 0.05, 0x9aa1a5));
        b.names.forEach(([id, way], i) => { const y = y0 + h - (i + 0.5) * H; g.of(KIND.CLEAN, () => g.quad([-1.76, y - H / 2, 0.005], [1.76, y - H / 2, 0.005], [1.76, y + H / 2, 0.005], [-1.76, y + H / 2, 0.005], GREEN)); g.sign(SIGN['to-' + id], way < 0 ? 0.35 : -0.35, y, 0.02, 2.74, 0.9); const ax = way < 0 ? -1.38 : 1.38, t = -way * Math.PI / 2, c = Math.cos(t), s = Math.sin(t), p = (u, v) => [ax + u * c - v * s, y + u * s + v * c, 0.022]; g.of(KIND.CLEAN, () => { g.quad(p(-0.055, -0.27), p(0.055, -0.27), p(0.055, 0.06), p(-0.055, 0.06), 0xf2f4ee); g.quad(p(-0.21, 0.04), p(0.21, 0.04), p(0.01, 0.3), p(-0.01, 0.3), 0xf2f4ee); }); });
        // The white line round a board, with round corners.
        if (g.near) g.of(KIND.CLEAN, () => { const w = 1.70, u = h / 2 - 0.06, r = 0.13, y = y0 + h / 2, P = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 4; i++) { const a = (k + i / 4) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), cx = (k === 0 || k === 3 ? 1 : -1) * (w - r), cy = y + (k < 2 ? 1 : -1) * (u - r); P.push([[cx + c * r, cy + s * r, 0.012], [cx + c * (r - 0.035), cy + s * (r - 0.035), 0.012]]); } P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % P.length]; g.quad(b, a, c, d, WHITE, null, [0, 0, 1]); }); }); g.pop();
    }
    for (const p of furniture().stops) { g.push(at(p.x, p.y, p.z, p.ry)); g.beam([0, -0.4, -0.05], [0, 2.75, -0.05], 0.08, 0.08, 0x9aa1a5, 6); const O = Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4), Math.sin((i + 0.5) * Math.PI / 4)]), ring = (r, z, c) => { const k = O.map(([a, b]) => g.vertex([a * r, 2.4 + b * r, z], [0, 0, 1], c)); for (let i = 1; i < 7; i++) g.tri(k[0], k[i], k[i + 1]); }; g.of(KIND.CLEAN, () => { ring(0.44, 0.02, 0xf0ede2); ring(0.405, 0.028, 0xb3202a); g.push(at(0, 2.4, 0)).slab(O.map(([a, b]) => [a * 0.43, b * 0.43]), 0.03, 0x9aa1a5); g.pop(); }); g.sign(SIGN.halt, 0, 2.4, 0.036, 0.66, 0.30); g.pop(); }
}

// Stones against the ends of the quay, where the old beach meets the dredged basin.
export function stones(g) {
    const rnd = random(515); g.of(KIND.CONCRETE, () => { for (const [x, s] of [[PORT.x0, -1], [PORT.x1, 1]]) for (let i = 0; i < 62; i++) { const z = PORT.face + 4 + 44 * rnd() ** 1.3, u = 1 + rnd() * (4 + 9 * (1 - Math.min(1, (z - PORT.face) / 44))), r = 0.7 + rnd() * 1.0, y = Math.min(1.5, 0.2 + (z - PORT.face) * 0.03) - u * 0.16; lump(g, x + s * u, y, z, r, 6, 4, rnd, [0x77736a, 0x86817a, 0x696660], 0.75, 0.2, 0.9); } });
}
export function solids() {
    const out = [], add = (k, x, y, z, hx, hy, hz, ry = 0) => out.push([x, y, z, hx, hy, hz, ry, k]), F = furniture(), { main } = land.net;
    for (const { P } of F.rails) for (let i = 2; i < P.length; i += 2) { const a = P[i - 2], b = P[i], l = hyp(b[0] - a[0], b[2] - a[2]); add('rail', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.35, (a[2] + b[2]) / 2, l / 2 + 0.05, 0.55, 0.1, -Math.atan2(b[2] - a[2], b[0] - a[0])); }
    for (const p of F.lamps) add('lamp', p.x, p.y + 4.4, p.z, 0.12, 4.4, 0.12); for (const b of F.boards) for (const s of [-1.15, 1.15]) add('board', b.x + s * Math.cos(b.ry), b.y + 1, b.z - s * Math.sin(b.ry), 0.08, 2.2, 0.08, b.ry); for (const p of F.stops) add('stop', p.x, p.y + 1.3, p.z, 0.08, 1.3, 0.08);
    // Walls: the land side stands on the verge; the sea side is the edge of the road above the port.
    for (let q = 44; q < main.len - 44; q += 8) { const h = Math.max(wallOn(land.net, q - 4), wallOn(land.net, q + 4)); if (h < 0.3) continue; const a = along(main, q), o = main.half + VERGE + 0.24; add('wall', a.x + a.nx * o, surfaceY(a.x, a.z) + h / 2 - 0.1, a.z + a.nz * o, 4.05, h / 2 + 0.2, 0.2, -Math.atan2(a.tz, a.tx)); }
    for (let x = -140, w = 2; x < 503; w = x < -122 ? 2 : 4, x += x < -122 ? 4 : 8) { const y = Math.max(surfaceY(x - w, N1 + 0.3), surfaceY(x + w, N1 + 0.3)), lo = Math.min(surfaceY(x - w, N1 + 0.3), surfaceY(x + w, N1 + 0.3)); if (y < PORT.level + 0.3) continue; const a = seaEdge(x - w), b = seaEdge(x + w); add('wall', x, (lo - 0.25) / 2, (a + b) / 2 - (x < -122 ? 0.5 : 0.35), hyp(2 * w, b - a) / 2 + 0.05, (lo - 0.25) / 2, 0.15, -Math.atan2(b - a, 2 * w)); }
    return out;
}
export { slope as slopeOf };
