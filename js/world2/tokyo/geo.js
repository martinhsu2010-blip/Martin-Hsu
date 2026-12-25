// T-039: mesh builder of the city: that of the bay city in a movable local frame, with the materials of material.js.
// In the frame of a building x runs along its street front (to the right for someone who looks at it), y up, z out to the
// street; the frame of a wall is the same with its own origin at the left foot of the wall.
import { Mesh, geometry, buffers, unit, cross, triangulate } from '../bay/geo.js';
import { lin } from '../cbd/geometry.js';
import { L, S, DETAIL } from './paint.js';
export { geometry, buffers, unit, cross, triangulate, lin, L, S, DETAIL };
const rgb = (c, s = 1) => typeof c === 'number' ? lin(c, s) : s === 1 ? c : c.map(v => v * s);

export const tile = (l, c = 0xffffff, dm = 24, s = 1, lamp = 0) => ({ l, k: 0, t: lamp, p: dm, c: rgb(c, s) });
export const mapped = (l, c = 0xffffff, glow = 0) => ({ l, k: 1, t: 0, p: glow, c: rgb(c) });
export const dyed = (l, c = 0xffffff, glow = 0) => ({ l, k: 12, t: 0, p: glow, c: rgb(c) });      // the colour goes where the layer's alpha is set
export const light = (c, power = 40, group = 0) => ({ l: 0, k: 4, t: group, p: Math.min(255, power), c: rgb(c) });
export const shine = (c, p = 90) => ({ l: 0, k: 8, t: 0, p, c: rgb(c) });
// Painted wall: uv = [bays, storeys]; bay and storey in metres, rounded to what fits a byte.
export const BAY = v => 1.2 + Math.max(0, Math.min(15, Math.round((v - 1.2) / 0.25))) * 0.25, STOREY = v => 2.4 + Math.max(0, Math.min(15, Math.round((v - 2.4) / 0.15))) * 0.15;
export const size = (bay, fh) => Math.max(0, Math.min(15, Math.round((bay - 1.2) / 0.25))) * 16 + Math.max(0, Math.min(15, Math.round((fh - 2.4) / 0.15)));
export const wall = (style, c, seed, bay, fh) => ({ l: style, k: 2, t: seed & 255, p: size(bay, fh), c: rgb(c) });
export const pane = (style, c, seed, bay, fh) => ({ ...wall(style, c, seed, bay, fh), k: 3 });
export const curtain = (style, glass, seed, frame) => ({ l: style, k: 5, t: seed & 255, p: frame, c: rgb(glass) });
export const sign = (layer, glow = 160, group = 0) => ({ l: layer, k: 9, t: group, p: glow, c: [1, 1, 1] });
export const screen = (layer, seed, power = 150) => ({ l: layer, k: 10, t: seed & 63, p: power, c: [1, 1, 1] });
export const ticker = (layer, speed, power = 150) => ({ l: layer, k: 11, t: speed, p: power, c: [1, 1, 1] });
export const road = (marks, half, c = 0xffffff) => ({ l: marks, k: 7, t: 0, p: Math.round(half * 10), c: rgb(c) });
export const decal = (l, c = 0xf0eee6) => ({ l, k: 13, t: 0, p: 0, c: rgb(c) });
// The room of a shop (shops.js) behind the pane x0..x1, y0..y1, metres from the left end and the floor of the shop.
export const room = (trade, variant, wide, x0, x1, y0, y1, c) => { const n = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.3)), u = 64 * trade; return [{ l: Math.min(255, Math.round(wide * 10)), k: 6, t: variant * 80 + Math.round(x0 % n * 40), p: Math.min(255, Math.round(n * 100)), c: rgb(c) }, [[u + x0, y0], [u + x1, y0], [u + x1, y1], [u + x0, y1]]]; };
export const QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]];
// Part (i, j) of an n x m sheet, picture rows from the top.
export const part = (i, j, n, m, e = 0.003) => { const u0 = i / n + e, u1 = (i + 1) / n - e, v0 = 1 - (j + 1) / m + e, v1 = 1 - j / m - e; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
export const detail = id => part(DETAIL[id] % 4, DETAIL[id] >> 2, 4, 4, 0.006);
export const rot = uv => [uv[1], uv[2], uv[3], uv[0]];

export class Kit extends Mesh {
    constructor(n) { super(n); this.f = [1, 0, 0, 0, 0]; this.stack = []; this.of = this; }      // of: the kit whose frame counts (cut-outs follow the solid parts)
    // Moves the frame by (x, y, z) in its own axes and turns it by ry; pop() goes back.
    push(x, y, z, ry = 0) { this.stack.push(this.f); const [c, s, ox, oy, oz] = this.f, a = Math.cos(ry), b = Math.sin(ry); this.f = [c * a - s * b, s * a + c * b, ox + x * c + z * s, oy + y, oz - x * s + z * c]; return this; }
    pop() { this.f = this.stack.pop(); return this; }
    world(x, y, z) { const [c, s, ox, oy, oz] = this.f; return [ox + x * c + z * s, oy + y, oz - x * s + z * c]; }
    vertex(p, nx, ny, nz, u, v, m) { const [c, s, ox, oy, oz] = this.of.f, q = TMP; q[0] = ox + p[0] * c + p[2] * s; q[1] = oy + p[1]; q[2] = oz - p[0] * s + p[2] * c; super.vertex(q, nx * c + nz * s, ny, nz * c - nx * s, u, v, m); }
    // Box from corner to corner.
    block(x0, x1, y0, y1, z0, z1, m, faces = 'frblt') { this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, m, 0, faces); }
    // Upright rectangle that faces +z, at depth z.
    face(x0, x1, y0, y1, z, m, uv = QUAD) { if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return; this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], m, uv); }
    back(x0, x1, y0, y1, z, m, uv = QUAD) { this.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], m, uv); }
    // Upright rectangle at x that faces +x (s = 1) or -x, from depth z0 to z1; its picture reads from left to right.
    flank(x, z0, z1, y0, y1, s, m, uv = QUAD) { if (z1 - z0 < 1e-4 || y1 - y0 < 1e-4) return; if (s > 0) this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], m, uv); else this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], m, uv); }
    // Flat rectangle facing up.
    top(x0, x1, z0, z1, y, m, uv = QUAD) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], m, uv); }
    under(x0, x1, z0, z1, y, m, uv = QUAD) { this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], m, uv); }
    // Rod between two points with n sides.
    rod(a, b, r, m, n = 4) { this.tube([a, b], r, n, m); }
    // Hanging wire: a parabola of k pieces, as a crossed pair of ribbons.
    wire(a, b, sag, r, m, k = 5) { let p = a; for (let i = 1; i <= k; i++) { const t = i / k, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; this.quad([p[0], p[1] - r, p[2]], [q[0], q[1] - r, q[2]], [q[0], q[1] + r, q[2]], [p[0], p[1] + r, p[2]], m); this.quad([q[0], q[1] - r, q[2]], [p[0], p[1] - r, p[2]], [p[0], p[1] + r, p[2]], [q[0], q[1] + r, q[2]], m); p = q; } }
    // Convex polygon [x, z] flat at y, facing up whichever way it runs; uv from (x, z).
    poly(P, y, m, uv = null) { const n = P.length; let a = 0; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; a += p[0] * q[1] - p[1] * q[0]; } const b = this.count, h = typeof y === 'function' ? y : null; for (const p of P) { const t = uv ? uv(p) : ZERO; this.vertex([p[0], h ? h(p[0], p[1]) : y, p[1]], 0, 1, 0, t[0], t[1], m); } for (let i = 1; i < n - 1; i++) { this.index(b); if (a < 0) { this.index(b + i); this.index(b + i + 1); } else { this.index(b + i + 1); this.index(b + i); } } }
    // Upright quad over a-b that faces dir [x, z].
    side(a, b, y0, y1, dir, m, uv = QUAD) { const n = (b[1] - a[1]) * -dir[0] + (b[0] - a[0]) * dir[1], t = typeof y0 === 'function', A = t ? y0(a) : y0, B = t ? y0(b) : y0, C = typeof y1 === 'function' ? y1(b) : y1, D = typeof y1 === 'function' ? y1(a) : y1; if (n > 0) this.quad([a[0], A, a[1]], [b[0], B, b[1]], [b[0], C, b[1]], [a[0], D, a[1]], m, uv); else this.quad([b[0], B, b[1]], [a[0], A, a[1]], [a[0], D, a[1]], [b[0], C, b[1]], m, uv); }
    // Regular ring of n points in the frame, counter-clockwise from above.
    static ring(x, z, r, n, phase = 0) { return Array.from({ length: n }, (_, k) => { const a = phase + k / n * Math.PI * 2; return [x + r * Math.sin(a), z + r * Math.cos(a)]; }); }
}
const TMP = [0, 0, 0], ZERO = [0, 0];
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
