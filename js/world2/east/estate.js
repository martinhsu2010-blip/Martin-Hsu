// T-051: parts of the large houses of Palm Harbour: low roofs of standing-seam sheets, flat slabs, the entrance of glass two
// storeys high with its hall (stairs, chandelier, timber door), basins with clipped trees, clipped hedges, box balls, wall lights.
// A part gets the context c of a house (villas.js); lod 2 near, 1 middle, 0 far. Frame: front at z = 0, +z out, y from the floor.
import { tile, mapped, light, shine, lin, L } from '../westcoast/geo.js';
import * as P from '../westcoast/parts.js';

const { TAU, IRON, facade, under } = P;
export const SLAB = tile(L.PLASTER, 0xfbf9f3, 3), BRONZE = tile(L.PLASTER, 0x3b322b, 20), PALE = tile(L.CERAMIC, 0xeae5d8, 60, 1, 24), GREEN = tile(L.LEAF, 0xb2d68e, 11), BOX = mapped(L.LEAF, 0xb2d68e), CROWN = mapped(L.LEAF, 0xa6cc82), GOLD = shine(0xe0b050, 70), WATER = shine(0x4f98a8, 105);
const INNER = tile(L.PLASTER, 0xf6e2c2, 10, 1, 230), FLOOR = tile(L.CERAMIC, 0xe8d8bc, 60, 1, 200), OAK = tile(L.TIMBER, 0x9c6236, 13, 1, 120), TREAD = tile(L.TIMBER, 0x5e4030, 10, 1, 120), SEAM = 8;
export const SHEETS = [0x6a7986, 0x5d6a75, 0x77848e, 0x586069];

// Low hipped roof of metal sheets, the seams 0.5 m apart up the slope; ext: how far it runs on under a neighbour [left, right, back].
export function metalRoof(c, b, y, o = {}) {
    const { g, lod } = c, ov = o.over ?? 0.6, e = o.ext || [0, 0, 0], X0 = b.x0 - (e[0] || ov), X1 = b.x1 + (e[1] || ov), Z0 = b.z0 - (e[2] || ov), Z1 = b.z1 + ov, w = X1 - X0, d = Z1 - Z0, half = Math.min(w, d) / 2, rise = half * (o.pitch || 0.34), yr = y + rise, h = Math.hypot(half, rise), m = c.sheet, t = 0.16;
    const A = [X0, y, Z1], B = [X1, y, Z1], C = [X1, y, Z0], D = [X0, y, Z0], a = [X0 + half, yr, Z1 - half], q = [X1 - half, yr, Z1 - half], f = [X1 - half, yr, Z0 + half], k = [X0 + half, yr, Z0 + half], U = l => [[0, 0], [0, l / SEAM], [h / SEAM, (l - half) / SEAM], [h / SEAM, half / SEAM]];
    const S = (p, r, s, u, l) => { const v = U(l); if (Math.hypot(s[0] - u[0], s[2] - u[2]) < 0.02) g.facet(p, r, s, m, v[0], v[1], v[2]); else g.quad(p, r, s, u, m, v); }; S(A, B, q, a, w); S(B, C, f, q, d); S(C, D, k, f, w); S(D, A, a, k, d);
    if (!lod) return rise; g.block(X0, X1, y - t, y, Z0, Z1, c.fascia, 'frbl'); g.under(X0, X1, Z0, Z1, y - t, SLAB); if (lod < 2) return rise;
    for (const [p, r] of [[A, a], [B, q], [C, f], [D, k], [a, q], [q, f], [f, k], [k, a]]) if (Math.hypot(p[0] - r[0], p[2] - r[2]) > 0.05) g.rod([p[0], p[1] + 0.02, p[2]], [r[0], r[1] + 0.02, r[2]], 0.05, c.fascia, 4);
    return rise;
}
// Thin flat roof that reaches out over the walls, timber under it.
export function slabRoof(c, b, y, ov = 0.9) { const { g, lod } = c; g.block(b.x0 - ov, b.x1 + ov, y, y + 0.3, b.z0 - ov * 0.6, b.z1 + ov, SLAB, 'frblt'); g.top(b.x0 - ov + 0.25, b.x1 + ov - 0.25, b.z0 - ov * 0.6 + 0.25, b.z1 + ov - 0.25, y + 0.31, c.roofTop); if (!lod) return; g.under(b.x0 - ov, b.x1 + ov, b.z0 - ov * 0.6, b.z1 + ov, y, OAK); g.block(b.x0 - ov - 0.02, b.x1 + ov + 0.02, y + 0.24, y + 0.33, b.z0 - ov * 0.6 - 0.02, b.z1 + ov + 0.02, c.fascia, 'frbl'); }
export function chimneyOf(c, x, z, y0, y1) { const { g } = c; g.block(x - 0.5, x + 0.5, y0, y1, z - 0.4, z + 0.4, c.wall, 'frblt'); g.block(x - 0.56, x + 0.56, y1, y1 + 0.12, z - 0.46, z + 0.46, c.fascia, 'frbltu'); if (c.lod === 2) { g.block(x - 0.34, x + 0.34, y1 + 0.12, y1 + 0.42, z - 0.26, z + 0.26, IRON, 'frblt'); g.block(x - 0.42, x + 0.42, y1 + 0.42, y1 + 0.48, z - 0.34, z + 0.34, IRON, 'frbltu'); } }

// Front wall with the tall entrance [x, w, h] in it; H: the other openings; inside: false leaves the
// place open, for a wall that stands behind such an entrance.
export function entranceWall(c, l, y0, y1, H, [x, w, h], inside = true) {
    const a = x - w / 2, b = x + w / 2, side = (p, q) => { if (q - p > 0.02) facade(c, p, q, y0, y1, H.filter(o => o.x - o.w / 2 > p + 0.05 && o.x + o.w / 2 < q - 0.05)); }; side(0, a); side(b, l); c.g.face(a, b, h, y1, 0, c.wall); if (y0 < 0) c.g.face(a, b, y0, 0, 0, c.wall); if (inside) { c.g.push(x, 0, 0); hall(c, w, h); c.g.pop(); }
}
function hall(c, w, h) {
    const { g, lod } = c, X = w / 2, D = lod === 2 ? 3.4 : 1.6, F = c.style === 'tiled' ? c.trim : BRONZE, y1 = 2.95; if (!lod) { g.face(-X, X, 0, h, 0, BRONZE); for (const [a, b, y, t] of [[-X + 0.3, X - 0.3, y1 + 0.2, h - 0.3], [-X + 0.3, X - 0.3, 0.2, y1 - 0.1]]) g.face(a, b, y, t, 0.05, INNER); g.face(-0.8, 0.8, 0, 2.7, 0.09, OAK); return; }
    // The hall behind the glass.
    g.face(-X, X, 0, h, -D, INNER); g.flank(-X, -D, 0, 0, h, 1, INNER); g.flank(X, -D, 0, 0, h, -1, INNER); g.under(-X, X, -D, 0, h, INNER); g.top(-X, X, -D, 0, 0.01, FLOOR);
    // Frame, transom, posts; the door between two panes.
    const e = 0.14, z0 = -0.16, z1 = -0.02, q = Math.min(1.15, X * 0.44); for (const s of [-1, 1]) { g.block(s > 0 ? X - e : -X, s > 0 ? X : -X + e, 0, h, z0, z1, BRONZE, 'frl'); g.block(s * q - 0.06, s * q + 0.06, 0, h, z0, z1, BRONZE, 'frl'); } g.block(-X, X, h - e, h, z0, z1, BRONZE, 'fu'); g.block(-X, X, y1, y1 + 0.26, z0 - 0.04, z1 + 0.03, BRONZE, 'ftu'); if (h > 6) g.block(-X, X, (h + y1) / 2 + 0.1, (h + y1) / 2 + 0.17, z0 + 0.03, z1 - 0.02, BRONZE, 'ftu');
    g.block(-q + 0.06, q - 0.06, 0.02, y1, -0.13, -0.07, OAK, 'fb'); if (lod === 2) { g.block(-0.012, 0.012, 0.02, y1, -0.07, -0.062, BRONZE, 'f'); for (const s of [-1, 1]) g.block(s * 0.12 - 0.02, s * 0.12 + 0.02, 0.8, 2.2, -0.05, -0.01, GOLD, 'frltu'); for (const y of [0.75, 1.5, 2.25]) g.block(-q + 0.06, q - 0.06, y, y + 0.015, -0.07, -0.063, BRONZE, 'f'); }
    // Deep surround.
    const u = c.style === 'tiled' ? 0.34 : 0.16; for (const s of [-1, 1]) g.block(s > 0 ? X : -X - u, s > 0 ? X + u : -X, 0, h + u, -0.02, 0.14, F, 'frlt'); g.block(-X, X, h, h + u, -0.02, 0.14, F, 'ftu'); if (c.style === 'tiled') { g.block(-X - u - 0.12, X + u + 0.12, h + u, h + u + 0.16, 0, 0.3, F, 'frltu'); }
    chandelier(c, 0, h, -Math.min(1.3, D * 0.55), X * 0.42);
    if (lod === 2) for (const s of [-1, 1]) { const n = 11, r0 = X * 0.5, R = X * 0.98; let p = null; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = 0.15 + t * 1.35, y = 0.3 + t * 3, cx = s * Math.cos(a), cz = -0.55 - Math.sin(a) * (D - 0.75), O = [cx * R, cz], I = [cx * r0, cz * 0.96 - 0.02]; if (p) { const [o, j, v] = p; for (const sg of [1, -1]) { const V = [[j[0], v, j[1]], [o[0], v, o[1]], [O[0], y, O[1]], [I[0], y, I[1]]]; if (sg > 0) V.reverse(); g.panel(V[0], V[1], V[2], V[3], sg > 0 ? TREAD : SLAB); } g.panel([j[0], v - 0.24, j[1]], [I[0], y - 0.24, I[1]], [I[0], y + 0.05, I[1]], [j[0], v + 0.05, j[1]], SLAB); g.panel([I[0], y - 0.24, I[1]], [j[0], v - 0.24, j[1]], [j[0], v + 0.05, j[1]], [I[0], y + 0.05, I[1]], SLAB); g.rod([j[0], v + 0.95, j[1]], [I[0], y + 0.95, I[1]], 0.035, BRONZE, 4); } g.rod([I[0], y, I[1]], [I[0], y + 0.95, I[1]], 0.018, BRONZE, 3); p = [O, I, y]; } }
}
function chandelier(c, x, h, z, r) { const { g, lod } = c, m = light(0xffd58a, 235); if (lod === 1) { g.cylinder(x, h - 2.7, z, r * 0.35, r, 1.5, 6, m); return; } g.rod([x, h, z], [x, h - 2.9, z], 0.02, GOLD, 3); for (const [k, y, n] of [[1, 1.15, 12], [0.8, 1.55, 10], [0.58, 1.95, 8], [0.34, 2.35, 6], [0.12, 2.7, 3]]) { const R = r * k; for (let i = 0; i < n; i++) { const a = i / n * TAU, X = x + R * Math.sin(a), Z = z + R * Math.cos(a), b = (i + 1) / n * TAU; g.block(X - 0.05, X + 0.05, h - y - 0.3, h - y, Z - 0.05, Z + 0.05, m, 'frbltu'); g.rod([X, h - y + 0.02, Z], [x + R * Math.sin(b), h - y + 0.02, z + R * Math.cos(b)], 0.022, GOLD, 3); } } }

// ---- garden
// Smooth ball, sy: how much taller than wide.
export function ball(c, x, y, z, r, m = BOX, sy = 1) { const { g, lod } = c, n = lod < 2 ? 5 : r > 0.6 ? 10 : 7, k = lod < 2 ? 3 : r > 0.6 ? 5 : 4, b = g.count; for (let j = 0; j <= k; j++) { const v = -0.42 * Math.PI + j / k * 0.92 * Math.PI, p = Math.cos(v), q = Math.sin(v); for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = Math.sin(a), o = Math.cos(a); g.vertex([x + r * p * s, y + r * sy * q, z + r * p * o], p * s, q, p * o, i / n * 3 * Math.max(0.5, r), j / k * 1.5 * Math.max(0.5, r), m); } } for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, d = a + n + 1; for (const t of [a, a + 1, d + 1, a, d + 1, d]) g.index(t); } }
// Clipped hedge from a to b.
export function clipped(c, a, b, h, w = 0.75) { const { g, leaf, lod } = c, l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / (lod === 2 ? 3 : 7))), r = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), at = i => [a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k], W = w / 2, e = lod === 2 ? 0.1 : 0;
    g.push(a[0], 0, a[1], r); for (let i = 0; i < k; i++) { const u = under(c, l * i / k, 0), v = under(c, l * (i + 1) / k, 0), x0 = l * i / k, x1 = l * (i + 1) / k; for (const s of [1, -1]) { const F = (y, q) => [[x0, u + y, s * q], [x1, v + y, s * q]], O = [F(-0.25, W), F(h - e, W), F(h, W - e)]; for (let j = 0; j < (e ? 2 : 1); j++) { const [p, q] = O[j], [t, f] = O[j + 1]; s > 0 ? g.quad(p, q, f, t, GREEN) : g.quad(q, p, t, f, GREEN); } } g.quad([x0, u + h, W - e], [x1, v + h, W - e], [x1, v + h, -W + e], [x0, u + h, -W + e], GREEN); }
    const u = under(c, 0, 0), v = under(c, l, 0); g.flank(0, -W, W, u - 0.25, u + h - e * 0.5, -1, GREEN); g.flank(l, -W, W, v - 0.25, v + h - e * 0.5, 1, GREEN); g.pop(); }
// Tree with a clipped crown on a clean stem.
export function standard(c, x, y, z, h = 2.6, r = 0.8) { const { g, lod } = c; g.cylinder(x, y, z, 0.07, 0.055, h - r * 0.7, lod === 2 ? 6 : 4, tile(L.BARK, 0xa89880, 8), false); ball(c, x, y + h, z, r, CROWN, 1.12); }
// Long basin with a white rim, trees in square pots in it.
export function basin(c, b) { const { g, lod } = c, [x0, x1, z0, z1] = b.q, y = b.y, t = 0.2; if (!lod) { g.block(x0, x1, b.low, y, z0, z1, SLAB, 'frblt'); g.top(x0 + t, x1 - t, z0 + t, z1 - t, y + 0.03, WATER); return; } for (const [a, e, f, h] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) g.block(a, e, b.low, y, f, h, SLAB, 'frblt'); g.top(x0 + t, x1 - t, z0 + t, z1 - t, y - 0.09, WATER);
    const n = z1 - z0 > 6.4 ? 3 : 2, x = (x0 + x1) / 2; for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + 0.5) / n; g.block(x - 0.42, x + 0.42, y - 0.2, y + 0.32, z - 0.42, z + 0.42, SLAB, 'frblt'); standard(c, x, y + 0.2, z, 2.5, 0.78); if (lod === 2) for (const s of [-1, 1]) g.block(x - 0.12, x + 0.12, y - 0.07, y - 0.03, z + s * 0.7 - 0.05, z + s * 0.7 + 0.05, light(0xffd9a0, 200), 'frblt'); } }
// Row of box balls from a to b.
export function balls(c, a, b, r = 0.42, gap = 0.95) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / gap * (c.lod === 2 ? 1 : 0.5)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, s = r * (0.86 + 0.28 * c.rnd()); ball(c, x, under(c, x, z) + s * 0.72, z, s); } }
// Slim lamp that lights the wall up and down.
export function sconce(c, x, y, z = 0) { if (c.lod < 2) return; const { g } = c; g.block(x - 0.07, x + 0.07, y - 0.26, y + 0.26, z, z + 0.13, BRONZE, 'frltu'); for (const s of [-1, 1]) g.block(x - 0.055, x + 0.055, y + s * 0.285 - 0.025, y + s * 0.285 + 0.025, z + 0.02, z + 0.12, light(0xffd9a0, 230), 'frltu'); }
// Wide steps from the floor down to the path, a strip of light under each nose.
export function steps(c, s, m = PALE) { const { g, lod } = c, { x, hw, z0, z1, y1 } = s, n = lod === 2 ? Math.max(1, Math.round(-y1 / 0.16)) : 1; if (y1 > -0.03) return; if (n === 1 && lod < 2) { g.quad([x - hw, y1, z1], [x + hw, y1, z1], [x + hw, 0, z0], [x - hw, 0, z0], m); } else for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, y = y1 * (i + 1) / n * 1, t = i ? y1 * i / n : -0.0; g.block(x - hw, x + hw, y - (i === n - 1 ? 0.5 : 0), t - (i ? 0 : 0.012), a, b + 0.03, m, 'frlt'); if (i % 2 === 0) g.block(x - hw * 0.8, x + hw * 0.8, t - 0.05, t - 0.025, b + 0.03, b + 0.04, light(0xffd9a0, 190), 'fu'); } for (const q of [-1, 1]) { const a = x + q * hw, w = 0.26; g.block(q > 0 ? a : a - w, q > 0 ? a + w : a, y1 - 0.5, 0.22, z0, z1 + 0.1, SLAB, 'frblt'); } }
export const sheetOf = i => mapped(L.SHUTTER, lin(SHEETS[i % SHEETS.length]));
