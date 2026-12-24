// T-032 L3b-2: street furniture of the old town as instanced pieces, origin on the ground, front to +z.
// One mesh may hold several sets (aMat.z = 10 * number); the vertex shader shows the one of the instance (iCell.x).
import { Mesh, tile, plain, light, stripes, mapped, shine, pic, M, lin } from './mesh.js';
import { L } from './paint.js';
import { boxOf } from './houses.js';

const TINT = m => ({ ...m, t: 1 }), IRON = plain(0x2a3230), WHITE = plain(0xf1ece0), CANE = plain(0xb98a55), set = (m, n) => ({ ...m, t: 10 * n });
const chair = (g, x, z, ry, m = CANE) => { const s = Math.sin(ry), c = Math.cos(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c]; let p = at(0, 0); g.box(p[0], 0.45, p[1], 0.21, 0.025, 0.21, m, ry, 'frblt'); p = at(0, -0.2); g.box(p[0], 0.7, p[1], 0.2, 0.23, 0.02, m, ry, 'fbt'); for (const [u, v] of [[-0.17, 0.17], [0.17, 0.17], [-0.17, -0.17], [0.17, -0.17]]) { p = at(u, v); g.box(p[0], 0.21, p[1], 0.018, 0.21, 0.018, IRON, ry, 'fr'); } };
const crown = (g, layer, list) => { for (const [x, y, z, r, turn] of list) for (let k = 0; k < 3; k++) { const a = turn + k * Math.PI / 3, c = Math.cos(a) * r, s = Math.sin(a) * r, m = { l: layer, k: 1, t: 1, p: 0, c: [1, 1, 1] }, n = [x, y, z]; quadOut(g, [x - c, y - r * 0.86, z - s], [x + c, y - r * 0.86, z + s], [x + c, y + r * 0.86, z + s], [x - c, y + r * 0.86, z - s], m, n); } };
// Leaves are lit as a ball about their middle, or crossed cards would flash as one walks round them.
function quadOut(g, a, b, c, d, m, o) { const k = g.count, uv = [[0, 1], [1, 1], [1, 0], [0, 0]]; [a, b, c, d].forEach((p, i) => { let nx = p[0] - o[0], ny = p[1] - o[1] + 0.35, nz = p[2] - o[2]; const l = Math.hypot(nx, ny, nz) || 1; g.vertex(p, nx / l, ny / l, nz / l, ...uv[i], m); }); for (const i of [0, 1, 2, 0, 2, 3]) g.index(k + i); }
const MAKE = {
    // Leaf material; the trunk uses the wood picture, which has no clear pixels.
    tree(g, fine) { const m = { l: L.WOOD, k: 1, t: 0, p: 0, c: lin(0x7a6850) }; g.turn(0, 0, [[0.24, -0.1], [0.17, 0.8], [0.14, 3.4]], fine ? 6 : 4, m); if (fine) for (const [x, z] of [[0.9, 0.5], [-0.8, 0.6], [0.1, -1]]) g.tube([[0, 3.1, 0], [x, 4.7, z]], 0.07, 3, m); crown(g, L.LEAF, fine ? [[0, 6.4, 0, 2.3, 0.2], [1.4, 5.3, 0.7, 1.75, 0.8], [-1.3, 5.4, 0.8, 1.7, 1.4], [0.1, 5.2, -1.5, 1.7, 0.4]] : [[0, 5.9, 0, 2.7, 0.2]]); },
    blossom(g, fine) { const m = { l: L.WOOD, k: 1, t: 0, p: 0, c: lin(0x5a4238) }; g.turn(0, 0, [[0.19, -0.1], [0.13, 0.7], [0.1, 2.3]], fine ? 5 : 4, m); if (fine) for (const [x, z] of [[1, 0.3], [-0.7, 0.8], [-0.2, -1]]) g.tube([[0, 2, 0], [x, 3.4, z]], 0.055, 3, m); crown(g, L.PETAL, fine ? [[0, 4.6, 0, 1.9, 0.1], [1.25, 3.8, 0.4, 1.45, 0.9], [-1, 3.9, 0.9, 1.4, 0.5], [-0.3, 3.7, -1.2, 1.4, 1.2]] : [[0, 4.2, 0, 2.2, 0.1]]); },
    treeFar(g) { MAKE.tree(g, false); }, blossomFar(g) { MAKE.blossom(g, false); },
    // A lamp with three lanterns on a fluted iron mast.
    lamp(g, fine) { const m = M.green, n = fine ? 7 : 4; g.turn(0, 0, [[0.24, -0.1], [0.24, 0.3], [0.13, 0.5], [0.075, 1], [0.06, 3.6], [0.09, 3.75], [0.03, 4.5]], n, m); for (const x of [-0.55, 0.55]) { g.box(x / 2, 3.72, 0, 0.28, 0.025, 0.025, m, 0, 'fbtu'); lantern(g, x, 3.35, m); } lantern(g, 0, 4.25, m); },
    bench(g) { const w = M.wood; for (const z of [-0.12, 0.06, 0.22]) g.box(0, 0.45, z, 0.95, 0.022, 0.075, w, 0, 'frblt'); for (const y of [0.64, 0.82]) g.box(0, y, -0.25, 0.95, 0.07, 0.02, w, 0, 'fbt'); for (const x of [-0.8, 0.8]) { g.box(x, 0.22, 0.05, 0.03, 0.22, 0.24, IRON, 0, 'frbl'); g.box(x, 0.65, -0.28, 0.03, 0.24, 0.02, IRON, 0, 'frbl'); } },
    cafe(g, fine) {
        g.turn(0, 0, [[0.2, 0], [0.03, 0.05], [0.03, 0.7], [0.4, 0.72], [0.4, 0.745], [0.01, 0.745]], fine ? 10 : 6, WHITE); g.box(0, 1.5, 0, 0.025, 0.78, 0.025, WHITE, 0, 'frbl');
        for (const [x, z, r] of [[0, -0.74, 0], [0.74, 0, -Math.PI / 2], [0, 0.74, Math.PI], [-0.74, 0, Math.PI / 2]]) chair(g, x, z, r);
        const n = fine ? 8 : 6, P = (k, r, y) => [r * Math.sin(k / n * 6.2832 + 0.39), y, r * Math.cos(k / n * 6.2832 + 0.39)]; for (let k = 0; k < n; k++) { g.facet(P(k, 1.3, 2.25), P(k + 1, 1.3, 2.25), [0, 2.75, 0], k % 2 ? TINT(plain(0xffffff)) : plain(0xf4eee0)); g.facet(P(k + 1, 1.3, 2.25), P(k, 1.3, 2.25), [0, 2.72, 0], plain(0xcfc4b0)); g.quad(P(k, 1.3, 2.07), P(k + 1, 1.3, 2.07), P(k + 1, 1.3, 2.25), P(k, 1.3, 2.25), k % 2 ? TINT(plain(0xffffff)) : plain(0xf4eee0)); }
        g.box(0, 0.83, 0, 0.05, 0.08, 0.05, light(0xffc070, 90), 0.4, 'frblt');
    },
    bistro(g, fine) { g.turn(0, 0, [[0.16, 0], [0.025, 0.04], [0.025, 0.7], [0.31, 0.72], [0.31, 0.74], [0.01, 0.74]], fine ? 8 : 5, WHITE); chair(g, -0.64, 0, Math.PI / 2, TINT(plain(0xffffff))); chair(g, 0.64, 0, -Math.PI / 2, TINT(plain(0xffffff))); g.box(0.05, 0.8, 0, 0.035, 0.06, 0.035, light(0xffc070, 90), 0, 'frblt'); },
    planter(g) { g.box(0, 0.28, 0, 0.55, 0.28, 0.55, M.stone); g.box(0, 0.57, 0, 0.58, 0.03, 0.58, M.pale, 0, 'frblt'); boxOf(g, 0, 0.74, 0, 0.48, 0.17, 0.48, 'geranium'); for (let k = 0; k < 2; k++) g.facet([-0.2 + k * 0.4, 0.9, 0.2], [0.1 + k * 0.1, 0.9, -0.2], [0, 1.35, 0], plain(0x4f8f3a)); g.turn(0, 0, [[0.34, 0.88], [0.4, 1.15], [0, 1.6]], 6, tile(L.GRASS, 0xbfe08a, 12)); },
    pot(g) { g.turn(0, 0, [[0.2, 0], [0.3, 0.42], [0.33, 0.46], [0.27, 0.46]], 7, TINT(plain(0xffffff))); g.turn(0, 0, [[0.26, 0.44], [0.36, 0.72], [0.24, 1.0], [0, 1.18]], 7, mapped(L.GOODS, 0xffffff)); fixUv(g, 'geranium'); },
    // Crates (0) or buckets of flowers (1) on a stand before a shop.
    crate(g) { for (const [n, a, b] of [[1, 'fruit', 'greens'], [2, 'flowers', 'flowers']]) { g.box(0, 0.24, -0.1, 0.9, 0.24, 0.24, set(tile(L.WOOD, 0x9a7048, 14), n), 0, 'frblt'); g.box(0, 0.12, 0.24, 0.9, 0.12, 0.12, set(tile(L.WOOD, 0x8a6440, 14), n), 0, 'frblt'); boxOf(g, -0.45, 0.58, -0.1, 0.42, 0.1, 0.22, a, 0, 10 * n); boxOf(g, 0.45, 0.58, -0.1, 0.42, 0.1, 0.22, b, 0, 10 * n); boxOf(g, 0, 0.31, 0.24, 0.85, 0.07, 0.11, a, 0, 10 * n); } },
    menu(g) { for (const q of [1, -1]) { const m = mapped(L.GOODS, 0xffffff, 20), z = q * 0.03, d = q * 0.22, P = (x, y) => [x, y, z + d * (1 - y)]; q > 0 ? g.quad(P(-0.28, 0.05), P(0.28, 0.05), P(0.28, 1), P(-0.28, 1), m, pic('menu')) : g.quad(P(0.28, 0.05), P(-0.28, 0.05), P(-0.28, 1), P(0.28, 1), m, pic('menu')); } },
    bollard(g, fine) { g.turn(0, 0, [[0.13, -0.05], [0.09, 0.12], [0.075, 0.72], [0.12, 0.78], [0.1, 0.9], [0, 0.98]], fine ? 7 : 4, M.green); },
    car(g, fine) {
        const body = TINT({ l: 0, k: 8, t: 1, p: 34, c: [1, 1, 1] }), glass = shine(0x1c2428, 120), rub = plain(0x1c1d1f), S = [[-2.2, 0.42, 0.62], [-2.12, 0.82, 0.78], [-1.5, 0.92, 0.84], [-1.0, 0.95, 0.84], [0.9, 0.92, 0.84], [1.75, 0.8, 0.82], [2.18, 0.6, 0.7]];
        for (let i = 1; i < S.length; i++) { const [z0, y0, w0] = S[i - 1], [z1, y1, w1] = S[i]; g.quad([-w0, y0, z0], [-w1, y1, z1], [w1, y1, z1], [w0, y0, z0], body); g.quad([w0, 0.24, z0], [w0, y0, z0], [w1, y1, z1], [w1, 0.24, z1], body); g.quad([-w0, y0, z0], [-w0, 0.24, z0], [-w1, 0.24, z1], [-w1, y1, z1], body); }
        g.quad([-0.7, 0.24, 2.18], [0.7, 0.24, 2.18], [0.7, 0.6, 2.18], [-0.7, 0.6, 2.18], body); g.quad([0.62, 0.24, -2.2], [-0.62, 0.24, -2.2], [-0.62, 0.42, -2.2], [0.62, 0.42, -2.2], body);
        g.box(0, 0.3, 0, 0.8, 0.13, 1.95, rub, 0, 'frbl');
        const a = [[-1.75, 0.92], [-1.15, 1.42], [0.25, 1.45], [1.0, 0.92]], w = [0.78, 0.6, 0.6, 0.78]; for (let i = 1; i < 4; i++) { const m = i === 2 ? body : glass; g.quad([-w[i], a[i][1], a[i][0]], [w[i], a[i][1], a[i][0]], [w[i - 1], a[i - 1][1], a[i - 1][0]], [-w[i - 1], a[i - 1][1], a[i - 1][0]], m); }
        for (const q of [1, -1]) { const V = i => [q * (w[i] + 0.0), a[i][1], a[i][0]]; q > 0 ? g.quad(V(3), V(0), V(1), V(2), glass) : g.quad(V(0), V(3), V(2), V(1), glass); for (const z of [-1.35, 1.32]) { const n = fine ? 9 : 6, P = (k, r) => [q * 0.86, 0.32 + r * Math.sin(k / n * 6.2832), z + r * Math.cos(k / n * 6.2832)]; for (let k = 0; k < n; k++) q > 0 ? g.facet([0.86, 0.32, z], P(k + 1, 0.32), P(k, 0.32), rub) : g.facet([-0.86, 0.32, z], P(k, 0.32), P(k + 1, 0.32), rub); } g.quad([q * 0.62 - 0.14, 0.52, 2.2], [q * 0.62 + 0.14, 0.52, 2.2], [q * 0.62 + 0.14, 0.62, 2.2], [q * 0.62 - 0.14, 0.62, 2.2], light(0xfff2d0, 8)); g.quad([q * 0.55 + 0.12, 0.5, -2.21], [q * 0.55 - 0.12, 0.5, -2.21], [q * 0.55 - 0.12, 0.6, -2.21], [q * 0.55 + 0.12, 0.6, -2.21], light(0xc02018, 8)); }
    },
    // A market stall: posts, a gabled striped canopy, a counter with a cloth, a lamp. The goods come from 'goods'.
    stall(g) {
        const post = plain(0xe9e2d2); for (const [x, z] of [[-1.42, -0.95], [1.42, -0.95], [-1.42, 0.95], [1.42, 0.95]]) g.box(x, 1.15, z, 0.035, 1.15, 0.035, post, 0, 'frbl');
        const s = stripes(0xffffff, 1), y = 2.25, r = 2.85, e = 1.5, f = 1.2; g.quad([-e, y, f], [e, y, f], [e, r, 0], [-e, r, 0], s, [[0, 0], [5, 0], [5, 1], [0, 1]]); g.quad([e, y, -f], [-e, y, -f], [-e, r, 0], [e, r, 0], s, [[0, 0], [5, 0], [5, 1], [0, 1]]); g.quad([-e, y - 0.24, f], [e, y - 0.24, f], [e, y, f], [-e, y, f], s, [[0, 0], [5, 0], [5, 1], [0, 1]]); g.quad([e, y - 0.24, -f], [-e, y - 0.24, -f], [-e, y, -f], [e, y, -f], s, [[0, 0], [5, 0], [5, 1], [0, 1]]);
        g.facet([e, y, f], [e, y, -f], [e, r, 0], TINT(plain(0xffffff))); g.facet([-e, y, -f], [-e, y, f], [-e, r, 0], TINT(plain(0xffffff))); g.quad([e, y - 0.02, f], [-e, y - 0.02, f], [-e, r - 0.03, 0], [e, r - 0.03, 0], plain(0xd8cdb8)); g.quad([-e, y - 0.02, -f], [e, y - 0.02, -f], [e, r - 0.03, 0], [-e, r - 0.03, 0], plain(0xd8cdb8));
        g.box(0, 0.42, 0.62, 1.36, 0.42, 0.34, TINT(tile(L.WOOD, 0xffffff, 16)), 0, 'frbl'); g.box(0, 0.42, -0.72, 1.36, 0.42, 0.2, tile(L.WOOD, 0x8a6844, 16), 0, 'frblt'); g.box(0, 2.3, 0.1, 0.12, 0.09, 0.12, light(0xffd890, 130), 0, 'frblu');
    },
    // Six kinds, each with its own silhouette. Slanted trays, buckets, loaves on shelves, wheels, shelves of pots, pans with steam hoods.
    goods(g) {
        const tray = (n, a, b, m = pic) => { for (const [x, name] of [[-0.68, a], [0.68, b]]) { const T = { ...mapped(L.GOODS, 0xffffff, 14), t: 10 * n }; g.quad([x - 0.66, 0.86, 0.98], [x + 0.66, 0.86, 0.98], [x + 0.66, 1.16, 0.3], [x - 0.66, 1.16, 0.3], T, m(name)); } g.box(0, 0.8, 0.99, 1.36, 0.06, 0.02, set(plain(0x7a5a38), n), 0, 'ft'); };
        tray(1, 'fruit', 'greens'); boxOf(g, 0, 1.0, -0.72, 1.2, 0.16, 0.18, 'crates', 0, 10);
        for (let i = 0; i < 5; i++) { const x = -1.12 + i * 0.56, y = i % 2 ? 1.0 : 0.86; boxOf(g, x, y + 0.24, 0.62 - (i % 2) * 0.22, 0.25, 0.24, 0.22, i % 2 ? 'geranium' : 'flowers', 0, 20); } boxOf(g, 0, 1.2, -0.72, 1.25, 0.34, 0.18, 'flowers', 0, 20);
        tray(3, 'bread', 'bread'); for (const y of [1.12, 1.52]) boxOf(g, 0, y, -0.72, 1.25, 0.15, 0.17, 'bread', 0, 30);
        tray(4, 'cheese', 'cheese'); for (const x of [-0.8, 0, 0.8]) g.turn(x, -0.68, [[0.26, 0.85], [0.26, 1.05], [0.01, 1.06]], 8, set(plain(0xe8b84a), 4));
        tray(5, 'crafts', 'crafts'); boxOf(g, 0, 1.42, -0.8, 1.25, 0.5, 0.08, 'crafts', 0, 50);
        boxOf(g, 0, 0.92, 0.62, 1.3, 0.07, 0.33, 'hot food', 0, 60); g.box(0, 1.5, -0.66, 0.7, 0.24, 0.2, set(plain(0x8a4a34), 6)); boxOf(g, 0, 1.02, -0.72, 1.2, 0.16, 0.18, 'menu', 0, 60); g.turn(0.7, 0.62, [[0.2, 1], [0.2, 1.24], [0.01, 1.3]], 7, set(plain(0x55595c), 6));
    }
};
function lantern(g, x, y, m) { g.box(x, y + 0.02, 0, 0.13, 0.19, 0.13, light(0xffd9a0, 105), 0, 'frbl'); g.turn(x, 0, [[0.2, y + 0.2], [0.03, y + 0.4]], 4, m, Math.PI / 4); g.box(x, y - 0.2, 0, 0.09, 0.03, 0.09, m, 0, 'frblu'); }
// Round shapes made by turn() with a picture: their uv go into its cell.
function fixUv(g, name) { const P = pic(name), a = P[0], c = P[2]; for (let i = 0; i < g.count; i++) if (g.mat[i * 4 + 1] === 1 && g.mat[i * 4] === L.GOODS) { const u = g.tex[i * 2] / 4 % 1, v = g.tex[i * 2 + 1] / 3 % 1; g.tex[i * 2] = a[0] + (c[0] - a[0]) * Math.abs(u); g.tex[i * 2 + 1] = a[1] + (c[1] - a[1]) * Math.abs(v); } }
export const KINDS = Object.keys(MAKE);
export function prop(kind, fine = true) { const g = new Mesh(600); MAKE[kind](g, fine); return g; }
export const PAINT = [0xe8e4da, 0x2a3a4a, 0x8a2f2a, 0x5a7a6a, 0xb8bcbe, 0x1f2224, 0xc8a45a, 0x3f6a8a], CLOTH = [0xb23a34, 0x2f6f5f, 0x2c5480, 0xd39a3a, 0x8a3a5a, 0xc8643a], POTS = [0xb0643c, 0x9a5236, 0x5a7f8a, 0xd8c8a8];
