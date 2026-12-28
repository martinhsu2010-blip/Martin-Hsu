// T-052: what stands on a beach, all of it with volume. Heavy things (DRAW: towers, bar, racks, nets, showers, bins, dune grass,
// shells) go into the city's own blocks (../westcoast/props.js) and stop a car (boxes, decks); light ones (SOFT: umbrellas,
// loungers, chairs, towels, coolers, bags) are made once each and drawn as instances by light.js. Frame of each: x to the
// right, y up, z towards the sea.
import { tile, light, shine, random, L, Kit } from '../westcoast/geo.js';
import { CUT } from '../westcoast/paint.js';
import { festoon, scene } from '../westcoast/pieces.js';
import * as P from '../westcoast/parts.js';
import { beach, layout } from './golden.js';

const { cut, cutUv, TAU, hyp } = P, plaster = (c, dm = 20) => tile(L.PLASTER, c, dm, 1, 14), timber = (c, dm = 22) => tile(L.TIMBER, c, dm, 1, 20);
const WHITE = plaster(0xf4f2ea), STEEL = shine(0xb4bcc0, 110), DARK = plaster(0x2a2d30), WOOD = timber(0xa8875e, 14), PALE = timber(0xd2b88e, 18), DECK = timber(0xb49a78, 26), RED = plaster(0xc8342a), ROPE = plaster(0xd8c8a0, 8);
const SEAS = [0xe8452f, 0x2f8fa8, 0xf0b02f, 0x58b0a0];
// Height of the sand at (x, z) of the frame, measured from the frame's own foot.
const sandAt = (g, x, z) => { const o = g.world(0, 0, 0), w = g.world(x, 0, z); return (g.sand || beach()).yAt(w[0], w[2]) - o[1]; };      // g.sand: the beach the kit builds on, else Golden Shore's
const both = (g, a, b, c, d, m, back = m) => { g.quad(a, b, c, d, m); g.quad(d, c, b, a, back); };
// A strip of cloth t thick through points [y, z] (its upper side), from x0 to x1.
function cloth(g, S, x0, x1, t, m, under = m, sag = 0) {
    const n = sag ? 4 : 1, X = i => x0 + (x1 - x0) * i / n, dip = i => sag * (1 - (2 * i / n - 1) ** 2);
    const N = S.map((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });      // [y, z] of the side that faces up
    const s = Math.sign(N[Math.floor(N.length / 2)][0]) || 1, U = (i, k) => [X(k), S[i][0] - dip(k) * s * N[i][0], S[i][1] - dip(k) * s * N[i][1]], D = (i, k) => { const u = U(i, k); return [u[0], u[1] - t * s * N[i][0], u[2] - t * s * N[i][1]]; };
    for (let i = 1; i < S.length; i++) {
        for (let k = 0; k < n; k++) { const a = U(i - 1, k), b = U(i - 1, k + 1), c = U(i, k + 1), d = U(i, k), e = D(i - 1, k), f = D(i - 1, k + 1), h = D(i, k + 1), j = D(i, k); if (s > 0) { g.quad(a, d, c, b, m); g.quad(e, f, h, j, under); } else { g.quad(a, b, c, d, m); g.quad(e, j, h, f, under); } }
        for (const [k, q] of [[0, -1], [n, 1]]) { const a = U(i - 1, k), b = U(i, k), c = D(i, k), d = D(i - 1, k); q * s > 0 ? g.quad(a, b, c, d, m) : g.quad(d, c, b, a, m); }
    }
    for (const [i, q] of [[0, -1], [S.length - 1, 1]]) for (let k = 0; k < n; k++) { const a = U(i, k), b = U(i, k + 1), c = D(i, k + 1), d = D(i, k); q * s > 0 ? g.quad(d, c, b, a, m) : g.quad(a, b, c, d, m); }
}
// Surfboard, standing on its tail: outline, thickness, rocker, a stripe, fins.
export function surfboard(g, x, y, z, ry, l, col, near, stripe = WHITE) {
    const n = near ? 9 : 4, m = plaster(col, 24); g.push(x, y, z, ry); const at = k => { const u = k / n, w = 0.265 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + u * 0.93)), 0.62), t = 0.036 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.9 * u)), 0.5), r = 0.16 * u * u * u; return [w, l * u, t, r]; };
    for (let k = 0; k < n; k++) {
        const [w0, y0, t0, r0] = at(k), [w1, y1, t1, r1] = at(k + 1), c = 0.055, q = (x0, x1, X0, X1, mm) => { g.quad([x0, y0, r0 + t0], [x1, y0, r0 + t0], [X1, y1, r1 + t1], [X0, y1, r1 + t1], mm); g.quad([x1, y0, r0 - t0], [x0, y0, r0 - t0], [X0, y1, r1 - t1], [X1, y1, r1 - t1], mm); };
        if (near) { q(-w0 * 0.8, -c, -w1 * 0.8, -c, m); q(-c, c, -c, c, stripe); q(c, w0 * 0.8, c, w1 * 0.8, m); for (const s of [-1, 1]) { const A = [s * w0 * 0.8, y0, r0 + t0], B = [s * w0, y0, r0], C = [s * w1, y1, r1], D = [s * w1 * 0.8, y1, r1 + t1], E = [s * w0 * 0.8, y0, r0 - t0], F = [s * w1 * 0.8, y1, r1 - t1]; if (s > 0) { g.quad(A, B, C, D, m); g.quad(B, E, F, C, m); } else { g.quad(B, A, D, C, m); g.quad(E, B, C, F, m); } } } else q(-w0, w0, -w1, w1, m);
    }
    if (near) for (const s of [-0.1, 0.1]) { const a = [s, 0.12, -0.03], b = [s, 0.3, -0.03], c = [s * 1.15, 0.1, -0.17]; g.tri(a, b, c, DARK); g.tri(b, a, c, DARK); } g.pop();
}
const post = (g, x, z, y0, y1, r, m, n) => { if (n === 2) g.cylinder(x, y0, z, r, r, y1 - y0, 8, m); else g.block(x - r, x + r, y0, y1, z - r, z + r, m, 'frblt'); };
// Rail of posts and two bars from a to b, y0 at a and y1 at b.
function rail(g, a, b, h, m, near, every = 1.1) {
    const l = hyp(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / every)), at = (t, y) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i <= n; i++) g.rod(at(i / n, -0.12), at(i / n, h), 0.036, m, near ? 6 : 3); g.rod(at(0, h), at(1, h), 0.045, m, near ? 6 : 3); if (near) for (const q of [0.33, 0.66]) g.rod(at(0, h * q), at(1, h * q), 0.022, m, 4);
}
const LIFT = 2.0, STAIR = { x0: 0.95, x1: 2.05, z0: -5.35, z1: -1.7 };      // floor of the tower's deck; its stairs

export const DRAW = {
    // Lifeguard tower: deck on braced posts, cabin with a real counter window under a flap, roof with a brow, stairs with treads.
    tower(c, p, n) {
        const g = c.g, near = n === 2, col = SEAS[p.i % 4], m = tile(L.CLAP, col, 14, 1, 14), y = LIFT, b = y + 0.02; P.note('lifeguard tower');
        for (const x of [-1.95, 1.95]) for (const z of [-1.55, 0.5, 2.55]) post(g, x, z, sandAt(g, x, z) - 0.9, y - 0.2, 0.1, WOOD, n);
        if (n) { for (const z of [-1.55, 0.5, 2.55]) for (const s of [-1, 1]) g.rod([-1.95 * s, 0.35, z], [1.95 * s, y - 0.3, z], 0.045, WOOD, near ? 5 : 3); for (const x of [-1.95, 1.95]) for (const [a, d] of [[-1.55, 0.5], [2.55, 0.5]]) g.rod([x, 0.3, a], [x, y - 0.3, d], 0.045, WOOD, near ? 5 : 3); }
        for (const z of [-1.6, 0.5, 2.6]) g.block(-2.1, 2.1, y - 0.2, y - 0.06, z - 0.07, z + 0.07, WOOD, 'frblu'); g.block(-2.15, 2.15, y - 0.08, y, -1.7, 2.75, DECK, 'frbltu');
        // Cabin: walls round a counter that is open to the sea.
        const X = 1.45, Z0 = -1.35, Z1 = 1.05, top = b + 2.2, sill = b + 0.95, head = b + 1.85, t = 0.08; g.block(-X, X, b, sill, Z1 - t, Z1, m, 'frblt'); g.block(-X, X, head, top, Z1 - t, Z1, m, 'frblu'); for (const s of [-1, 1]) g.block(s * (X - 0.13) - 0.13, s * (X - 0.13) + 0.13, sill, head, Z1 - t, Z1, m, 'frbl');
        for (const s of [-1, 1]) { g.block(s * (X - t / 2) - t / 2, s * (X - t / 2) + t / 2, b, sill, Z0, Z1 - t, m, 'rlt'); g.block(s * (X - t / 2) - t / 2, s * (X - t / 2) + t / 2, head, top, Z0, Z1 - t, m, 'rlu'); for (const z of [Z0 + 0.14, Z1 - 0.24]) g.block(s * (X - t / 2) - t / 2, s * (X - t / 2) + t / 2, sill, head, z - 0.14, z + 0.14, m, 'frbl'); if (n) g.block(s * (X - 0.04) - 0.012, s * (X - 0.04) + 0.012, sill, head, Z0 + 0.28, Z1 - 0.38, shine(0x5a7278, 150), 'rl'); }
        g.block(-X, 0.5, b, top, Z0, Z0 + t, m, 'frblt'); g.block(1.3, X, b, top, Z0, Z0 + t, m, 'frblt'); g.block(0.5, 1.3, b + 2.0, top, Z0, Z0 + t, m, 'fbu');
        if (n) { g.block(-X + t, X - t, sill - 0.05, sill, Z1 - 0.5, Z1 + 0.16, PALE, 'frbltu'); g.block(-X + 0.1, X - 0.1, head - 0.02, head + 0.05, Z1, Z1 + 0.05, WHITE, 'frltu'); // the flap held up over the counter
            both(g, [-1.15, head + 0.02, Z1 + 0.02], [1.15, head + 0.02, Z1 + 0.02], [1.15, head + 0.38, Z1 + 0.9], [-1.15, head + 0.38, Z1 + 0.9], WHITE, m); for (const s of [-1.05, 1.05]) g.rod([s, sill + 0.35, Z1], [s, head + 0.36, Z1 + 0.86], 0.02, STEEL, 4); }
        // Roof: two planes with thickness and a brow towards the sea.
        const A = top + 0.62, F = top + 0.06; for (const s of [-1, 1]) { const E = s * 1.95, zf = 2.45, zb = -1.75, O = tile(L.SHUTTER, col, 10); const q = s > 0 ? [[E, F, zf], [E, F, zb], [0, A, zb], [0, A, zf]] : [[E, F, zb], [E, F, zf], [0, A, zf], [0, A, zb]]; g.quad(...q, O); const d = q.map(v => [v[0], v[1] - 0.09, v[2]]); g.quad(d[3], d[2], d[1], d[0], WHITE); for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) g.quad(d[i], d[j], q[j], q[i], WHITE); if (s > 0) { g.tri([-1.45, top, Z1], [1.45, top, Z1], [0, A - 0.12, Z1], m); g.tri([1.45, top, Z0], [-1.45, top, Z0], [0, A - 0.12, Z0], m); } } for (const s of [-1, 1]) g.rod([s * 1.8, b, 2.35], [s * 1.8, F - 0.02, 2.35], 0.05, WHITE, near ? 6 : 4);
        // Rails round the deck, open at the stairs.
        if (n) { const H = 1.0; rail(g, [-2.08, y, -1.62], [-2.08, y, 2.68], H, WHITE, near); rail(g, [2.08, y, 2.68], [2.08, y, -1.62], H, WHITE, near); rail(g, [-2.08, y, 2.68], [2.08, y, 2.68], H, WHITE, near); rail(g, [-2.08, y, -1.62], [STAIR.x0, y, -1.62], H, WHITE, near); }
        // Stairs: strings, treads, hand rails.
        { const { x0, x1, z0, z1 } = STAIR, foot = sandAt(g, (x0 + x1) / 2, z0), k = near ? 9 : 5, dz = z1 - z0; for (const x of [x0, x1 - 0.06]) { const a = [x, foot - 0.16, z0], d = [x, y - 0.04, z1]; g.quad([x + 0.06, a[1] - 0.12, a[2]], [x + 0.06, d[1] - 0.26, d[2]], [x + 0.06, d[1], d[2]], [x + 0.06, a[1] + 0.16, a[2]], WOOD); g.quad([x, d[1] - 0.26, d[2]], [x, a[1] - 0.12, a[2]], [x, a[1] + 0.16, a[2]], [x, d[1], d[2]], WOOD); g.quad([x, a[1] + 0.16, a[2]], [x + 0.06, a[1] + 0.16, a[2]], [x + 0.06, d[1], d[2]], [x, d[1], d[2]], WOOD); }
            for (let i = 0; i < k; i++) { const u = (i + 0.7) / k, Y = foot + (y - foot) * u, Z = z0 + dz * u; g.block(x0 + 0.06, x1 - 0.06, Y - 0.06, Y, Z - 0.15, Z + 0.15, DECK, 'frbltu'); } if (n) for (const x of [x0 + 0.03, x1 - 0.03]) rail(g, [x, foot, z0 + 0.1], [x, y, z1], 0.95, WHITE, near, 1.8); }
        // Flag, number, life ring, rescue board.
        g.cylinder(-1.75, F - 0.1, -1.55, 0.035, 0.022, 2.7, near ? 7 : 4, WHITE); { const f = plaster([0x3aa05a, 0xe8c030, 0xc8322a][p.i % 3], 16), k = near ? 5 : 1, Y = F + 1.75; for (let i = 0; i < k; i++) { const a = i / k, d = (i + 1) / k, w = u => 0.09 * Math.sin(u * 7) * u; both(g, [-1.72 + 1.0 * a, Y - 0.1 * a, -1.55 + w(a)], [-1.72 + 1.0 * d, Y - 0.1 * d, -1.55 + w(d)], [-1.72 + 1.0 * d, Y + 0.66 - 0.14 * d, -1.55 + w(d)], [-1.72 + 1.0 * a, Y + 0.66 - 0.14 * a, -1.55 + w(a)], f); } }
        if (near) { const R = [], k = 14; for (let i = 0; i <= k; i++) { const a = i / k * TAU; R.push([-0.95 + 0.27 * Math.cos(a), b + 0.5 + 0.27 * Math.sin(a), Z1 + 0.07]); } for (let i = 0; i < k; i++) g.tube([R[i], R[i + 1]], 0.055, 6, i % 4 < 2 ? RED : WHITE); g.block(0.75, 1.15, b + 0.3, b + 0.75, Z1, Z1 + 0.02, WHITE, 'frltu'); digit(g, 0.95, b + 0.36, Z1 + 0.024, 0.32, p.i % 9 + 1, DARK); surfboard(g, -1.72, b, 1.55, 0.5, 2.05, 0xe8452f, true); g.block(0.2, 0.7, sill, sill + 0.12, Z1 - 0.36, Z1 - 0.12, plaster(0xe8a020), 'frblt'); }
        if (n) g.block(-0.12, 0.12, top - 0.12, top - 0.04, -0.1, 0.14, light(0xffe0b0, 150), 'frblu');
    },
    // Volleyball: padded posts, net with tapes, guys to pegs, the lines of the court, a ball.
    net(c, p, n) {
        const { g, leaf } = c, near = n === 2, yellow = plaster(0xf0c030), H = 2.43; for (const s of [-1, 1]) { const x = s * 4.6, f = sandAt(g, x, 0); post(g, x, 0, f - 0.6, H + 0.1, 0.055, WOOD, n); if (n) { g.cylinder(x, f, 0, 0.13, 0.13, 1.8, near ? 9 : 5, plaster(0x2f6fa8)); for (const z of [-1, 1]) { const u = s * 6.1, v = z * 1.3, k = sandAt(g, u, v); g.rod([x, H, 0], [u, k, v], 0.012, ROPE, 3); g.block(u - 0.03, u + 0.03, k - 0.1, k + 0.1, v - 0.03, v + 0.03, WOOD, 'frblt'); } } }
        if (!n) return; const k = 8, sag = u => 0.05 * (1 - (u / 4.5) ** 2); for (let i = 0; i < k; i++) { const a = -4.5 + 9 * i / k, b = -4.5 + 9 * (i + 1) / k; leaf.quad([a, H - 1 - sag(a), 0], [b, H - 1 - sag(b), 0], [b, H - sag(b), 0], [a, H - sag(a), 0], cut(CUT.MESH, 0xf4f2ea), cutUv(CUT.MESH)); for (const [q, r] of [[0, 0.035], [-1, 0.025]]) { const A = [a, H + q - sag(a), 0], B = [b, H + q - sag(b), 0]; g.rod(A, B, r, WHITE, near ? 5 : 3); } }
        if (near) { for (const z of [-8, 8]) line(g, [-4, z], [4, z]); for (const x of [-4, 4]) line(g, [x, -8], [x, 8]); const x = 1.7, z = 2.2, y = sandAt(g, x, z); ball(g, x, y + 0.1, z, 0.11, yellow, WHITE); } function line(q, a, b) { const l = 8; for (let i = 0; i < l; i++) { const A = [a[0] + (b[0] - a[0]) * i / l, a[1] + (b[1] - a[1]) * i / l], B = [a[0] + (b[0] - a[0]) * (i + 1) / l, a[1] + (b[1] - a[1]) * (i + 1) / l]; q.rod([A[0], sandAt(q, ...A) + 0.012, A[1]], [B[0], sandAt(q, ...B) + 0.012, B[1]], 0.028, plaster(0x2f6fb8), 4); } }
    },
    // Boards for hire: a timber rack, five upright.
    rack(c, p, n) {
        const g = c.g, near = n === 2, R = random(p.i + 5), C = [0xf4f0e2, 0xe8602f, 0x2f9ab0, 0xf0c040, 0xd84a6a, 0x3a5a9a, 0x7ac0a0]; for (const x of [-1.75, 1.75]) { const f = sandAt(g, x, 0); g.block(x - 0.06, x + 0.06, f - 0.5, 1.55, -0.3, -0.18, WOOD, 'frblt'); g.block(x - 0.06, x + 0.06, sandAt(g, x, 0.4) - 0.5, 0.42, 0.3, 0.42, WOOD, 'frblt'); if (n) g.rod([x, 0.36, 0.36], [x, 1.2, -0.24], 0.04, WOOD, near ? 5 : 3); } g.block(-1.95, 1.95, 1.4, 1.5, -0.2, -0.08, WOOD, 'frbltu'); g.block(-1.85, 1.85, 0.12, 0.2, -0.3, 0.42, WOOD, 'frbltu');
        if (n) for (let i = 0; i < 6; i++) g.rod([-1.8 + i * 0.72, 1.45, -0.14], [-1.8 + i * 0.72, 1.45, 0.22], 0.025, WOOD, near ? 5 : 3); for (let i = 0; i < 5; i++) { const o = g.count, l = 1.95 + 0.55 * R(); surfboard(g, -1.44 + i * 0.72, 0.2, 0.24, 0, l, C[(p.i + i * 3) % 7], near, plaster(C[(p.i + i * 5 + 2) % 7])); lean(g, o, 0.2, 0.24, 0.24); } if (near) { g.block(-0.55, 0.55, 1.72, 2.06, -0.24, -0.19, plaster(0x2f7f84), 'frbltu'); for (const x of [-0.45, 0.45]) g.block(x - 0.03, x + 0.03, 1.5, 1.75, -0.24, -0.18, WOOD, 'frbl'); }
    },
    // Beach bar: timber floor, posts, thatched hip roof, counter on three sides with stools, shelves with bottles, bulbs.
    bar(c, p, n) {
        const g = c.g, near = n === 2, X = 3.6, Z = 2.5, y = 0.32, th = tile(L.SHAKE, 0xd8bc84, 9), col = p.i ? 0x2f8f96 : 0xd85a3a; P.note('beach bar'); g.block(-X - 0.9, X + 0.9, -0.9, y, -Z - 0.5, Z + 1.6, DECK, 'frblt');
        for (const x of [-X, 0, X]) for (const z of [-Z, Z]) if (x || z > 0) post(g, x, z, y, 2.75, 0.09, WOOD, n);
        // Roof: four planes, thick at the eaves, a cap on the ridge.
        const E0 = [X + 1.1, Z + 1.3], hY = 2.6, rY = 4.3, r = 1.5, eave = [[-E0[0], hY, E0[1]], [E0[0], hY, E0[1]], [E0[0], hY, -E0[1]], [-E0[0], hY, -E0[1]]], ridge = [[-r, rY, 0], [r, rY, 0]], down = v => [v[0] * 0.985, v[1] - 0.2, v[2] * 0.985]; for (const [a, b, d, e] of [[0, 1, 1, 0], [2, 3, 0, 1]]) { g.quad(eave[a], eave[b], ridge[d], ridge[e], th); g.quad(down(ridge[e]), down(ridge[d]), down(eave[b]), down(eave[a]), WOOD); } for (const [a, b, d] of [[1, 2, 1], [3, 0, 0]]) { g.tri(eave[a], eave[b], ridge[d], th); g.tri(down(eave[b]), down(eave[a]), down(ridge[d]), WOOD); } for (let i = 0; i < 4; i++) { const a = eave[i], b = eave[(i + 1) % 4]; g.quad(down(a), down(b), b, a, th); } g.rod([-r - 0.15, rY + 0.04, 0], [r + 0.15, rY + 0.04, 0], 0.13, WOOD, near ? 7 : 4);
        if (near) { const R = random(p.i + 9); for (let s = 0; s < 2; s++) for (let i = 0; i < 34; i++) { const x = -E0[0] + 2 * E0[0] * (i + R()) / 34, z = (s ? -1 : 1) * E0[1], w = 0.1; both(g, [x - w, hY - 0.42 - 0.12 * R(), z * 1.012], [x + w, hY - 0.42 - 0.12 * R(), z * 1.012], [x + w, hY - 0.02, z], [x - w, hY - 0.02, z], th); } }
        // Counter: a panelled front, a thick top that stands out.
        const cy = y + 1.05, front = tile(L.CLAP, col, 14, 1, 20); g.block(-X + 0.3, X - 0.3, y, cy, Z - 0.75, Z - 0.6, front, 'frbl'); for (const s of [-1, 1]) g.block(s * (X - 0.37) - 0.07, s * (X - 0.37) + 0.07, y, cy, -Z + 0.9, Z - 0.75, front, 'frbl'); g.block(-X + 0.05, X - 0.05, cy, cy + 0.08, Z - 0.95, Z - 0.28, PALE, 'frbltu'); for (const s of [-1, 1]) g.block(s * (X - 0.36) - 0.31, s * (X - 0.36) + 0.31, cy, cy + 0.08, -Z + 0.8, Z - 0.95, PALE, 'frbltu');
        // Back wall with shelves.
        g.block(-X + 0.9, X - 0.9, y, 2.55, -Z - 0.05, -Z + 0.05, tile(L.CLAP, 0xe8dcc0, 14, 1, 40), 'frblt'); if (n) { for (const h of [1.15, 1.6, 2.05]) g.block(-X + 1.1, X - 1.1, y + h - 0.04, y + h, -Z + 0.05, -Z + 0.32, PALE, 'frbltu'); g.block(-X + 1.1, X - 1.1, y, y + 0.9, -Z + 0.05, -Z + 0.6, plaster(0xe8e4d8), 'frblt'); g.block(1.2, 1.9, y + 0.05, y + 1.05, -Z + 0.06, -Z + 0.62, shine(0xc8d0d4, 90), 'frblt'); }
        if (near) { const R = random(77 + p.i), B = [0x3a7a4a, 0x8a4a22, 0xc8a040, 0x2a5a7a, 0xd8d0c0, 0xb03a2a]; for (const h of [1.15, 1.6, 2.05]) for (let i = 0; i < 15; i++) { if (R() < 0.12) continue; const x = -X + 1.25 + i * (2 * X - 2.5) / 14, a = y + h, m = shine(B[Math.floor(R() * 6)], 60), q = 0.2 + 0.08 * R(); g.cylinder(x, a, -Z + 0.18, 0.04, 0.04, q * 0.62, 6, m, false); g.cylinder(x, a + q * 0.62, -Z + 0.18, 0.04, 0.014, q * 0.38, 6, m); } for (const [x, k] of [[-1.9, 0], [-0.6, 1], [0.9, 0], [2.2, 1]]) { g.cylinder(x, cy + 0.08, Z - 0.62, 0.03, 0.045, 0.15, 7, shine(k ? 0xf0a030 : 0xe85a70, 60)); g.rod([x, cy + 0.12, Z - 0.62], [x + 0.05, cy + 0.32, Z - 0.6], 0.006, WHITE, 3); } g.block(-2.95, -2.25, cy + 0.08, cy + 0.4, Z - 0.85, Z - 0.45, plaster(0xe0b050), 'frblt'); }
        // Stools before the counter.
        if (n) { const S = []; for (let i = 0; i < 5; i++) S.push([-2.6 + i * 1.3, Z + 0.25]); for (const s of [-1, 1]) for (const z of [-0.7, 0.6]) S.push([s * (X + 0.45), z]); for (const [x, z] of S) { g.cylinder(x, y, z, 0.2, 0.2, 0.03, near ? 10 : 5, STEEL); g.cylinder(x, y, z, 0.03, 0.03, 0.7, near ? 6 : 3, STEEL, false); g.cylinder(x, y + 0.7, z, 0.19, 0.19, 0.08, near ? 10 : 5, plaster(p.i ? 0xe8b040 : 0xd8452f)); if (near) { const k = 10, h = y + 0.28; for (let i = 0; i < k; i++) { const a = i / k * TAU, b = (i + 1) / k * TAU; g.rod([x + 0.15 * Math.sin(a), h, z + 0.15 * Math.cos(a)], [x + 0.15 * Math.sin(b), h, z + 0.15 * Math.cos(b)], 0.01, STEEL, 3); } } } }
        // Sign, menu, bulbs along the eaves.
        g.block(-1.7, 1.7, hY + 0.05, hY + 0.75, E0[1] - 0.2, E0[1] - 0.12, plaster(col), 'frbltu'); word(g, p.i ? 'TIKI' : 'BAR', 0, hY + 0.16, E0[1] - 0.1, 0.48, light(0xfff2d8, 120)); if (n) { g.block(-X - 0.75, -X - 0.69, y, y + 1.2, Z + 0.55, Z + 1.25, DARK, 'frbltu'); for (let i = 0; i < 4; i++) festoon(g, down(eave[i]), down(eave[(i + 1) % 4]), 0.1, n, 0.8); g.block(-0.5, 0.5, 2.5, 2.56, -0.1, 0.1, light(0xffd9a0, 200), 'frbltu'); }
        for (let i = 0; i < (n ? 4 : 0); i++) g.block(-2.1, 2.1, -0.9, y - 0.16 * (i + 1), Z + 1.6 + 0.4 * i, Z + 2.0 + 0.4 * i, DECK, 'frlt');
    },
    shower(c, p, n) {
        if (!n) return; const g = c.g, near = n === 2, m = plaster(0x2f8f9a), f = 0; g.block(-0.75, 0.75, -0.35, f + 0.07, -0.75, 0.75, P.CON, 'frblt'); g.block(-0.6, 0.6, f + 0.07, f + 0.085, -0.6, 0.6, tile(L.CERAMIC, 0xb8c4c4, 6), 't'); g.cylinder(0, f + 0.07, 0, 0.085, 0.075, 2.35, near ? 10 : 5, m); g.cylinder(0, f + 2.42, 0, 0.1, 0.03, 0.08, near ? 10 : 5, m);
        for (const s of [-1, 1]) { g.tube([[0, f + 2.2, 0], [0, f + 2.34, s * 0.22], [0, f + 2.3, s * 0.42]], 0.022, near ? 6 : 3, STEEL); g.cylinder(0, f + 2.2, s * 0.44, 0.1, 0.03, 0.09, near ? 9 : 5, STEEL); if (near) { g.cylinder(0, f + 1.1, s * 0.1, 0.035, 0.035, 0.05, 7, STEEL); g.tube([[0, f + 0.55, s * 0.06], [0, f + 0.56, s * 0.2], [0, f + 0.48, s * 0.26]], 0.018, 5, STEEL); } } if (near) { g.block(-0.3, 0.3, f + 1.5, f + 1.8, -0.02, 0.0, WHITE, 'fb'); g.rod([0.08, f + 1.65, 0], [0.32, f + 1.65, 0], 0.016, STEEL, 5); }
    },
    // Two barrels in a frame, for waste and for bottles.
    bin(c, p, n) {
        if (!n) return; const g = c.g, near = n === 2, k = near ? 12 : 6; for (const s of [-1, 1]) { const x = s * 0.36, m = plaster(s > 0 ? 0x2f7fa8 : 0x3f8a55, 14), f = sandAt(g, x, 0); g.cylinder(x, f - 0.15, 0, 0.27, 0.29, 0.98, k, m, false); if (near) for (const h of [0.25, 0.55]) g.cylinder(x, f + h, 0, 0.292, 0.292, 0.03, k, m, false); g.cylinder(x, f + 0.83, 0, 0.31, 0.31, 0.05, k, DARK, false); const o = f + 0.88; for (let i = 0; i < k; i++) { const a = i / k * TAU, b = (i + 1) / k * TAU, q = (r, y, t) => [x + r * Math.sin(t), y, r * Math.cos(t)]; g.quad(q(0.31, o, a), q(0.31, o, b), q(0.13, o + 0.16, b), q(0.13, o + 0.16, a), DARK); if (near) g.tri(q(0.13, o + 0.16, a), q(0.13, o + 0.16, b), [x, o + 0.05, 0], plaster(0x101214)); } }
        for (const s of [-1, 1]) { const x = s * 0.72, f = sandAt(g, x, 0); g.block(x - 0.035, x + 0.035, f - 0.4, 1.12, -0.04, 0.04, WOOD, 'frblt'); } g.block(-0.76, 0.76, 1.02, 1.1, -0.045, 0.045, WOOD, 'frbltu');
    },
    // A tuft of marram: blades that stand up and bend over, seen from both sides.
    grass(c, p, n) {
        if (!n) return; const g = c.g, R = random(p.i * 7 + 3), k = n === 2 ? 10 : 6, wide = n === 2 ? 1.15 : 1.9, y0 = sandAt(g, 0, 0); for (let i = 0; i < k; i++) { const a = i * 2.4 + R(), r = 0.05 + 0.2 * R(), h = p.s * (0.42 + 0.4 * R()), out = h * (0.25 + 0.5 * R()), w = 0.017 * wide, S = Math.sin(a), C = Math.cos(a), x = S * r, z = C * r, m = plaster([0x9aa45a, 0xb0ac66, 0x86985a, 0xc2b06a][Math.floor(R() * 4)], 30), q = [x + S * out * 0.35, y0 + h * 0.62, z + C * out * 0.35], t = [x + S * out, y0 + h, z + C * out], A = [x - C * w, y0 - 0.05, z + S * w], B = [x + C * w, y0 - 0.05, z - S * w], D = [q[0] + C * w * 0.8, q[1], q[2] - S * w * 0.8], E = [q[0] - C * w * 0.8, q[1], q[2] + S * w * 0.8]; if (n === 2 && i & 1) { both(g, A, B, D, E, m); g.tri(E, D, t, m); g.tri(D, E, t, m); } else { g.tri(A, B, t, m); g.tri(B, A, t, m); } }
    },
    // Shells, pebbles and weed that the last tide left.
    shells(c, p, n) {
        if (n < 2) return; const g = c.g, R = random(p.i * 13 + 1); for (let i = 0; i < 7; i++) { const x = (R() - 0.5) * 1.7, z = (R() - 0.5) * 2.6, y = sandAt(g, x, z), v = R(); if (v < 0.5) { const r = 0.02 + 0.035 * R(), m = plaster([0x8a8a86, 0xb0a898, 0x6a6e70, 0xd0c8b8][i & 3], 9); g.cylinder(x, y - r * 0.3, z, r * 1.05, r * 0.6, r * 0.95, 5, m, true, R()); }
            else if (v < 0.86) { const r = 0.035 + 0.035 * R(), a0 = R() * 6, m = plaster([0xf4e4d4, 0xe8b8a0, 0xf0d8b8, 0xd8a088][i & 3], 9), P0 = [x, y + 0.004, z]; for (let k = 0; k < 4; k++) { const q = (j, h) => { const a = a0 + (j / 4 - 0.5) * 2.5; return [x + Math.sin(a) * r * 2 * h, y + (h > 0.6 ? 0.004 : 0.45 * r), z + Math.cos(a) * r * 2 * h]; }; g.quad(q(k, 1), q(k + 1, 1), q(k + 1, 0.5), q(k, 0.5), m); g.tri(q(k, 0.5), q(k + 1, 0.5), P0, m); } }
            else { const m = plaster([0x5e5a34, 0x6b5a38, 0x4e5a36][i % 3], 9); let a = R() * 6, q = [x, y + 0.012, z]; for (let k = 0; k < 4; k++) { a += (R() - 0.5) * 1.6; const X = q[0] + Math.sin(a) * 0.12, Z = q[2] + Math.cos(a) * 0.12, t = [X, sandAt(g, X, Z) + 0.012, Z]; g.rod(q, t, 0.006 + 0.003 * (k & 1), m, 3); q = t; } } }
    }
};
// Tips everything drawn since vertex o back about x at (y, z), slope k: boards that lean on their rack.
function lean(g, o, y, z, k) { const [c, s] = g.f; for (let i = o; i < g.count; i++) { const d = -(g.pos[i * 3 + 1] - g.world(0, y, 0)[1]) * k; g.pos[i * 3] += d * s; g.pos[i * 3 + 2] += d * c; } void z; }
function ball(g, x, y, z, r, a, b) { const n = 9, k = 5; for (let j = 0; j < k; j++) { const u = Math.PI * j / k, v = Math.PI * (j + 1) / k; for (let i = 0; i < n; i++) { const s = i / n * TAU, t = (i + 1) / n * TAU, q = (e, f) => [x + r * Math.sin(e) * Math.sin(f), y + r * Math.cos(e), z + r * Math.sin(e) * Math.cos(f)]; g.quad(q(v, s), q(v, t), q(u, t), q(u, s), (i / 3 | 0) % 2 ? a : b); } } }
// Block letters on a sign.
function word(g, s, x, y, z, h, m) { const w = h * 0.62, X0 = x - s.length * (w + h * 0.16) / 2; [...s].forEach((ch, i) => { const T = { B: ['1110', '1001', '1110', '1001', '1110'], A: ['0110', '1001', '1111', '1001', '1001'], R: ['1110', '1001', '1110', '1010', '1001'], T: ['1111', '0110', '0110', '0110', '0110'], I: ['0110', '0110', '0110', '0110', '0110'], K: ['1001', '1010', '1100', '1010', '1001'] }[ch], u = w / 4, v = h / 5; T.forEach((r, j) => { let a = -1; for (let k = 0; k <= 4; k++) { if (r[k] === '1') { if (a < 0) a = k; } else if (a >= 0) { const l = X0 + i * (w + h * 0.16); g.block(l + a * u, l + k * u, y + h - (j + 1) * v, y + h - j * v, z, z + 0.03, m, 'frbltu'); a = -1; } } }); }); }
function digit(g, x, y, z, h, d, m) { const S = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f][d], w = h * 0.5, t = h * 0.13, B = (a, b, c, e) => g.face(x + a, x + b, y + c, y + e, z, m); if (S & 1) B(-w / 2, w / 2, h - t, h); if (S & 8) B(-w / 2, w / 2, h / 2 - t / 2, h / 2 + t / 2); if (S & 64) B(-w / 2, w / 2, 0, t); if (S & 2) B(-w / 2, -w / 2 + t, h / 2, h); if (S & 4) B(w / 2 - t, w / 2, h / 2, h); if (S & 16) B(-w / 2, -w / 2 + t, 0, h / 2); if (S & 32) B(w / 2 - t, w / 2, 0, h / 2); }

// ---- what stops a car: [prop, x0, x1, y0, y1, z0, z1]
export function boxes(p) {
    const b = (...v) => [p, ...v]; switch (p.k) {
        case 'tower': return [b(-1.45, 1.45, LIFT, LIFT + 2.2, -1.35, 1.05), ...[-1.95, 1.95].flatMap(x => [-1.55, 0.5, 2.55].map(z => b(x - 0.12, x + 0.12, -0.8, LIFT - 0.1, z - 0.12, z + 0.12))), b(-2.13, -2.03, LIFT, LIFT + 1, -1.65, 2.72), b(2.03, 2.13, LIFT, LIFT + 1, -1.65, 2.72), b(-2.1, 2.1, LIFT, LIFT + 1, 2.63, 2.73), b(-2.1, STAIR.x0, LIFT, LIFT + 1, -1.67, -1.57), b(STAIR.x0, STAIR.x1, 0.2, LIFT - 0.5, -3.0, -1.7)];
        case 'bar': return [b(-3.35, 3.35, 0.3, 1.45, 1.55, 2.2), b(-3.55, -2.95, 0.3, 1.45, -1.7, 1.55), b(2.95, 3.55, 0.3, 1.45, -1.7, 1.55), b(-2.7, 2.7, 0.3, 2.6, -2.55, -1.9), ...[-3.6, 0, 3.6].flatMap(x => [-2.5, 2.5].filter(z => x || z > 0).map(z => b(x - 0.1, x + 0.1, 0.3, 2.75, z - 0.1, z + 0.1))), ...[-1, 1].map(s => b(s * 3.95 - 0.55, s * 3.95 + 0.55, -0.6, 0.12, -3.0, 4.1)), b(-4.5, 4.5, -0.6, 0.12, -3.0, -1.0)];
        case 'net': return [-4.6, 4.6].map(s => b(s - 0.13, s + 0.13, -0.4, 2.5, -0.13, 0.13));
        case 'rack': return [b(-1.85, 1.85, -0.3, 1.6, -0.32, 0.42)];
        case 'bin': return [b(-0.76, 0.76, -0.3, 1.1, -0.29, 0.29)];
        default: return [];
    }
}
// Floors above the sand: rows [x, z, turn, half width, z0, z1, y0, y1].
export function decks(p, sand = null) {
    const at = (cx, ...r) => [p.x + Math.cos(p.ry) * cx, p.z - Math.sin(p.ry) * cx, p.ry, ...r];
    if (p.k === 'tower') { const s = sand || beach(), m = (STAIR.x0 + STAIR.x1) / 2, foot = (dz => { const x = p.x + Math.cos(p.ry) * m + Math.sin(p.ry) * dz, z = p.z - Math.sin(p.ry) * m + Math.cos(p.ry) * dz; return s.yAt(x, z); })(STAIR.z0); return [at(0, 2.15, -1.7, 2.75, p.y + LIFT, p.y + LIFT), at(m, 0.55, STAIR.z0, STAIR.z1, foot, p.y + LIFT)]; }
    if (p.k === 'bar') return [at(0, 4.5, -3.0, 4.1, p.y + 0.32, p.y + 0.32), ...[0, 1, 2, 3].map(i => at(0, 2.1, 4.1 + 0.4 * i, 4.5 + 0.4 * i, p.y + 0.16 - 0.16 * i, p.y + 0.16 - 0.16 * i))];
    return [];
}

// The heavy things once more in one simple body, for the shadow map alone.
export function shade(heavy = layout().heavy, sand = null) { const g = new Kit(20000), c = scene(g, new Kit(500), 1, 11, () => 0), rows = []; g.sand = sand; for (const p of heavy.filter(p => p.k !== 'grass' && p.k !== 'shells').sort((a, b) => sand ? a.a - b.a : a.z - b.z)) { g.push(p.x, p.y, p.z, p.ry); DRAW[p.k](c, p, 1); g.pop(); rows.push([p.x, p.y, p.z, g.n]); } const { pos, index } = g.pack(); return { pos, index, rows }; }      // rows: from south to north, where each ends in the index

// ---- the light things, each made once: near (every rib, seam and fold) and far (the same body with few faces). Cloth takes the
// colours of the instance: `dye` 1 and 2.
const dye = (m, k) => ({ ...m, dye: k }), ONE = dye(plaster(0xffffff, 18), 1), TWO = dye(plaster(0xffffff, 18), 2);
class Soft extends Kit { vertex(p, nx, ny, nz, u, v, m) { super.vertex(p, nx, ny, nz, u, v, m); this.col[(this.count - 1) * 4 + 3] = m.dye === 1 ? 0 : m.dye === 2 ? 128 : 255; } }
const SOFT = {
    umbrella(g, near) {
        const n = 8, R = 1.28, H = 2.32, T = 0.1, prof = near ? [[0.03, 0], [0.45, 0.075], [0.88, 0.235], [1, 0.32]] : [[0.03, 0], [1, 0.32]], A = (i, k, d = 0) => { const a = i / n * TAU, [r, h] = prof[k]; return [T + r * R * Math.sin(a), H - h * R * 0.92 - d, r * R * Math.cos(a)]; };
        g.rod([-T, -0.35, 0], [T, H + 0.02, 0], 0.024, WHITE, near ? 8 : 3); if (near) { g.cylinder(T, H, 0, 0.03, 0.006, 0.09, 6, WHITE); g.cylinder(-T * 0.35, 0.85, 0, 0.036, 0.036, 0.1, 7, STEEL); }
        for (let i = 0; i < n; i++) {
            const m = i & 1 ? TWO : ONE; for (let k = 1; k < prof.length; k++) { const a = A(i, k), b = A(i + 1, k), c = A(i + 1, k - 1), d = A(i, k - 1); if (near) { // the cloth sinks between the ribs
                    const mid = (p, q, s) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - s, (p[2] + q[2]) / 2], e = mid(a, b, 0.045 * prof[k][0]), f = mid(d, c, 0.045 * prof[k - 1][0]); g.quad(a, e, f, d, m); g.quad(e, b, c, f, m); const lo = v => [v[0], v[1] - 0.012, v[2]]; g.quad(lo(d), lo(f), lo(e), lo(a), m); g.quad(lo(f), lo(c), lo(b), lo(e), m); } else { g.quad(a, b, c, d, m); g.quad(d, c, b, a, m); } }
            // The scalloped border hangs from the edge.
            const k = prof.length - 1, a = A(i, k), b = A(i + 1, k), s = near ? 4 : 1; for (let j = 0; j < s; j++) { const t0 = j / s, t1 = (j + 1) / s, q = (t, d) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (near ? 0.045 * 4 * t * (1 - t) : 0) - d, a[2] + (b[2] - a[2]) * t], h = t => near ? 0.07 + 0.07 * Math.sin(Math.PI * t) : 0.1; both(g, q(t0, h(t0)), q(t1, h(t1)), q(t1, 0), q(t0, 0), i & 1 ? ONE : TWO); }
            if (near) { const v = A(i, prof.length - 1, 0.02), w = A(i, 1, 0.03), o = [T, H - 0.02, 0]; g.rod(o, w, 0.008, STEEL, 3); g.rod(w, v, 0.008, STEEL, 3); g.rod([T * 0.72, H - 0.55, 0], A(i, 1, 0.035), 0.007, STEEL, 3); }
        }
    },
    // Sun lounger: tube frame on legs, a stuffed mat over the slats, the back up, a pillow. The seat is 0.36 m high, the back starts at z = -0.3.
    lounger(g, near) {
        const k = near ? 7 : 3, y = 0.30, up = [0.62, -0.98], back = near ? [up, [0.52, -0.82], [0.41, -0.62], [0.33, -0.44], [0.305, -0.3], [0.295, -0.1], [0.29, 0.25], [0.295, 0.6], [0.30, 0.98]] : [up, [0.305, -0.3], [0.30, 0.98]]; for (const s of [-1, 1]) { const x = s * 0.3; g.tube(near ? [[x, 0.60, -0.99], [x, y - 0.02, -0.32], [x, y - 0.02, 0.98], [x, y - 0.08, 1.02]] : [[x, 0.60, -0.99], [x, y - 0.02, -0.32], [x, y - 0.02, 1.0]], 0.02, k, WHITE); for (const z of near ? [-0.55, 0.8] : [0.8]) g.tube([[x, y - 0.02, z], [x * 1.06, 0.1, z + 0.05], [x * 1.06, -0.03, z + 0.05]], 0.018, k, WHITE); if (near) { g.rod([x, y - 0.02, -0.55], [x, 0.44, -0.66], 0.014, WHITE, 5); g.tube([[x * 1.02, y, -0.12], [x * 1.12, 0.5, -0.15], [x * 1.12, 0.5, 0.28], [x * 1.02, y, 0.3]], 0.015, 6, WHITE); } }
        if (near) for (const z of [-0.55, 0.85]) g.rod([-0.32, 0.03, z], [0.32, 0.03, z], 0.014, WHITE, 5); cloth(g, back.map(([a, b]) => [a + 0.05, b]).reverse(), -0.29, 0.29, 0.055, ONE, WHITE); if (near) { for (const z of [-0.12, 0.25, 0.6]) g.block(-0.292, 0.292, 0.343, 0.35, z - 0.012, z + 0.012, TWO, 'frblt'); g.push(0, 0, 0); cloth(g, [[0.735, -1.0], [0.705, -0.9], [0.63, -0.78]].reverse(), -0.2, 0.2, 0.07, TWO); g.pop(); }
    },
    // Folding deck chair: two crossed wooden frames, a sling that sags between them.
    chair(g, near) {
        const k = near ? 5 : 3; for (const s of [-1, 1]) { const x = s * 0.3; g.rod([x, 0, 0.52], [x, 0.98, -0.6], 0.021, PALE, k); g.rod([x * 0.88, 0, -0.52], [x * 0.88, 0.42, 0.46], 0.021, PALE, k); if (near) { g.rod([x, 0.36, 0.1], [x * 1.05, 0.56, 0.18], 0.014, PALE, 4); g.block(x * 1.05 - 0.028, x * 1.05 + 0.028, 0.55, 0.58, -0.3, 0.22, PALE, 'frbltu'); g.cylinder(x * 0.94, 0.215, 0.0, 0.03, 0.03, 0.02, 6, STEEL); } } for (const [y, z, w] of [[0.98, -0.6, 0.3], [0.42, 0.46, 0.27], ...(near ? [[0.03, 0.49, 0.3], [0.03, -0.49, 0.27]] : [])]) g.rod([-w, y, z], [w, y, z], 0.019, PALE, k);
        const N = near ? 9 : 3, S = []; for (let i = 0; i <= N; i++) { const t = i / N, a = [0.43, 0.46], b = [0.99, -0.6], d = 0.62 * t * (1 - t) * (1.25 - 0.5 * t); S.push([a[0] + (b[0] - a[0]) * t - d, a[1] + (b[1] - a[1]) * t - d * 0.35]); } cloth(g, S, -0.255, 0.255, 0.012, ONE, ONE, near ? 0.018 : 0); if (near) for (const x of [-0.13, 0.13]) cloth(g, S.map(([y, z]) => [y + 0.003, z + 0.002]), x - 0.03, x + 0.03, 0.012, TWO);
    },
    // A thick bath towel with soft folds, one corner turned over, and stripes woven in.
    towel(g, near) {
        const nx = near ? 6 : 1, nz = near ? 16 : 1, W = 0.45, Ln = 0.95, h = (x, z) => near ? 0.034 + 0.011 * Math.sin(z * 9 + x * 3) + 0.009 * Math.sin(x * 11 - z * 4 + 1) + 0.022 * Math.exp(-(((z - 0.35 - 0.3 * x) / 0.05) ** 2)) : 0.05, V = (i, j) => { const x = -W + 2 * W * i / nx, z = -Ln + 2 * Ln * j / nz; return [x + (near ? 0.012 * Math.sin(z * 6) : 0), h(x, z), z + (near ? 0.015 * Math.sin(x * 7 + 1) : 0)]; };
        for (let j = 0; j < nz; j++) { const m = near && [1, 2, 13, 14].includes(j) ? TWO : ONE; for (let i = 0; i < nx; i++) g.quad(V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j), m); for (const [i, s] of [[0, -1], [nx, 1]]) { const a = V(i, j), b = V(i, j + 1), lo = v => [v[0] + s * 0.01, -0.02, v[2]]; s > 0 ? g.quad(lo(b), lo(a), a, b, m) : g.quad(lo(a), lo(b), b, a, m); } } for (let i = 0; i < nx; i++) for (const [j, s] of [[0, -1], [nz, 1]]) { const a = V(i, j), b = V(i + 1, j), lo = v => [v[0], -0.02, v[2] + s * 0.01]; s > 0 ? g.quad(lo(a), lo(b), b, a, ONE) : g.quad(lo(b), lo(a), a, b, ONE); }
        if (near) { const a = V(nx, nz), y = a[1] + 0.03; g.quad([W - 0.3, y - 0.02, Ln + 0.01], [W - 0.26, y + 0.035, Ln - 0.03], [W - 0.03, y + 0.035, Ln - 0.26], [W + 0.005, y - 0.02, Ln - 0.3], TWO); g.tri([W - 0.26, y + 0.035, Ln - 0.03], [W - 0.32, y - 0.005, Ln - 0.32], [W - 0.03, y + 0.035, Ln - 0.26], TWO); const c = []; for (let i = 0; i <= 5; i++) { const t = i / 5; c.push([0.06 + 0.075 * Math.sin(Math.PI * t), -Ln + 0.05 + 0.26 * t]); } cloth(g, c.reverse(), -0.21, 0.21, 0.05, TWO); }
    },
    cooler(g, near) {
        const w = 0.29, d = 0.18, h = 0.34; g.block(-w, w, -0.03, h, -d, d, WHITE, 'frbl'); if (near) { g.block(-w - 0.008, w + 0.008, h - 0.075, h - 0.045, -d - 0.008, d + 0.008, STEEL, 'frbltu'); g.block(-w + 0.03, w - 0.03, 0.05, h - 0.12, d, d + 0.006, ONE, 'frltu'); } g.block(-w - 0.015, w + 0.015, h, h + 0.055, -d - 0.015, d + 0.015, ONE, 'frblu'); { const y = h + 0.055, e = 0.045, X = w + 0.015, Z = d + 0.015, y2 = y + 0.03, q = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], r = q.map(([x, z]) => [x - Math.sign(x) * e, z - Math.sign(z) * e]); for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; g.quad([q[i][0], y, q[i][1]], [q[k][0], y, q[k][1]], [r[k][0], y2, r[k][1]], [r[i][0], y2, r[i][1]], ONE); } g.quad([r[0][0], y2, r[0][1]], [r[1][0], y2, r[1][1]], [r[2][0], y2, r[2][1]], [r[3][0], y2, r[3][1]], ONE); }
        if (near) { for (const s of [-1, 1]) g.cylinder(s * (w + 0.02), h - 0.07, 0, 0.022, 0.022, 0.03, 7, DARK); g.tube([[-w - 0.03, h - 0.055, 0], [-w - 0.035, h + 0.13, 0.03], [-w + 0.06, h + 0.2, 0.04], [w - 0.06, h + 0.2, 0.04], [w + 0.035, h + 0.13, 0.03], [w + 0.03, h - 0.055, 0]], 0.012, 6, WHITE); g.block(-0.035, 0.035, h - 0.05, h + 0.02, d + 0.015, d + 0.03, DARK, 'frltu'); g.cylinder(w - 0.05, 0.02, d + 0.008, 0.016, 0.016, 0.03, 6, DARK); }
    },
    // A straw bag with a towel in it, sandals and a ball beside it.
    bag(g, near) {
        const k = near ? 10 : 5, straw = tile(L.SHAKE, 0xe0c080, 4); g.cylinder(0, -0.02, 0, 0.15, 0.2, 0.3, k, straw, false); g.cylinder(0, 0.265, 0, 0.198, 0.17, 0.016, k, TWO); if (!near) { g.block(0.3, 0.48, 0, 0.18, 0.05, 0.23, ONE, 'frblt'); return; } g.cylinder(0, 0.255, 0, 0.202, 0.205, 0.03, k, ONE, false); for (const s of [-1, 1]) g.tube([[-0.09, 0.26, s * 0.17], [-0.07, 0.43, s * 0.12], [0.07, 0.43, s * 0.12], [0.09, 0.26, s * 0.17]], 0.011, 5, PALE); g.tube([[-0.1, 0.28, 0.02], [0.02, 0.35, 0.0], [0.12, 0.29, -0.04]], 0.055, 7, ONE); ball(g, 0.42, 0.115, 0.12, 0.125, ONE, TWO); for (const [x, z, a] of [[-0.42, 0.2, 0.3], [-0.3, 0.3, 0.05]]) { g.push(x, 0, z, a); g.block(-0.045, 0.045, -0.005, 0.022, -0.12, 0.12, TWO, 'frblt'); g.tube([[-0.04, 0.02, 0.0], [0, 0.05, 0.045], [0.0, 0.022, 0.08]], 0.006, 4, DARK); g.tube([[0.04, 0.02, 0.0], [0, 0.05, 0.045]], 0.006, 4, DARK); g.pop(); }
    }
};
// Meshes of all light things: { kind: [near, far] }, packed for ../westcoast/geo.js geometry().
export function softs() { const out = {}; for (const k in SOFT) out[k] = [true, false].map(near => { const g = new Soft(3000); SOFT[k](g, near); return g.pack(); }); return out; }
