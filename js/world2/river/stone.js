// T-032 L3b-1: masonry shared by the embankments (banks.js), the weir (weir.js) and the island (life.js):
// materials of the texture layers of downtown and bands, copings, balustrades and flights along a line.
import { LAYER } from '../cbd/plan.js';
import { mat, plain, lin, GLOW, WHITE } from '../cbd/geometry.js';

export const TAU = Math.PI * 2;
export const wrap = (l, hex) => ({ l, k: 1, t: 0, p: 0, c: lin(hex) });       // mapped by uv: courses that follow a curve
export const ASHLAR = wrap(LAYER.ASHLAR, 0xf0e6d2), STAIN = wrap(LAYER.ASHLAR, 0xb4a88a), WET = wrap(LAYER.ASHLAR, 0x636846), ALGAE = wrap(LAYER.ASHLAR, 0x40522c);
export const COPE = mat(LAYER.GRANITE, 0xe0d9ca, 30), KERB = mat(LAYER.GRANITE, 0xcfcac0, 30), PAVE = mat(LAYER.PAVING, 0xe6d8bc, 30), SETTS = mat(LAYER.SETTS, 0xd8cdb8, 16), GRAVEL = mat(LAYER.GRAVEL, 0xe2d0a8, 24), LAWN = mat(LAYER.GRASS, 0xc4d2ae, 28), HEDGE = mat(LAYER.HEDGE, 0xb8c8a0, 14);
export const STEP = mat(LAYER.GRANITE, 0xd9d1c0, 26), RISER = mat(LAYER.GRANITE, 0xa9a294, 26), ROCK = mat(LAYER.GRANITE, 0x8c887c, 20), MOSS = mat(LAYER.GRANITE, 0x5f6650, 20), SLATE = plain(0x8d897c), LICHEN = plain(0x6c7358), PLANK = mat(LAYER.PLANK, 0xb89b76, 14), PILE = plain(0x5a4a3a), IRON = plain(0x2f3a3a), COPPER = plain(0x5fa08c), CREAM = plain(0xf1e9d8), SOIL = mat(LAYER.GRAVEL, 0x54402e, 20);
export const GLASS = (hex = 0x9fb8c0) => ({ l: LAYER.CURTAIN, k: 3, t: 0, p: 90, c: lin(hex) });
export const PANES = n => [[n + 0.1, 40.1], [n + 0.9, 40.1], [n + 0.9, 40.9], [n + 0.1, 40.9]];
export const WARM = GLOW(0xffd9a0);
export const hash = k => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export const off = (p, v, y) => [p.x + p.nx * v, y, p.z + p.nz * v];
// A band of wall between two heights, `v` out of the line; flat: a strip between two distances from the line.
export function band(g, P, v, y0, y1, m, tile = 3.6) { for (let k = 1; k < P.length; k++) { const p = P[k - 1], q = P[k], a = p.s / tile, b = q.s / tile; g.quad(off(p, v, y0), off(q, v, y0), off(q, v, y1), off(p, v, y1), m, [[a, y0 / tile], [b, y0 / tile], [b, y1 / tile], [a, y1 / tile]]); } }
export function flat(g, P, v0, v1, y0, y1, m) { const Y = (y, p, v) => typeof y === 'function' ? y(p.x + p.nx * v, p.z + p.nz * v) : y; for (let k = 1; k < P.length; k++) { const p = P[k - 1], q = P[k]; g.quad(off(p, v1, Y(y1, p, v1)), off(q, v1, Y(y1, q, v1)), off(q, v0, Y(y0, q, v0)), off(p, v0, Y(y0, p, v0)), m); } }
// The face of a quay: masonry, the stained courses, the wet band and the weed at the waterline.
export function face(g, P, v, top) {
    for (let k = 1; k < P.length; k++) {
        const p = P[k - 1], q = P[k], h = i => 0.16 + 0.16 * hash(Math.round(i.x * 0.7 + i.z)), a = h(p), b = h(q), t = 3.6, U = (y, i) => [i.s / t, y / t];
        const strip = (y0, y1, z0, z1, m) => g.quad(off(p, v, y0), off(q, v, z0), off(q, v, z1), off(p, v, y1), m, [U(y0, p), U(z0, q), U(z1, q), U(y1, p)]);
        strip(-1.3, a - 0.10, -1.3, b - 0.10, ALGAE); strip(a - 0.10, a + 0.16, b - 0.10, b + 0.16, WET);
        if (top > 1.1) { strip(a + 0.16, a + 0.52, b + 0.16, b + 0.52, STAIN); strip(a + 0.52, top, b + 0.52, top, ASHLAR); } else strip(a + 0.16, top, b + 0.16, top, STAIN);
    }
}
export function coping(g, P, v, top, wide = 0.62) { band(g, P, v + 0.12, top - 0.24, top + 0.12, COPE); flat(g, P, v + 0.12 - wide, v + 0.12, top + 0.12, top + 0.12, COPE); for (let k = 1; k < P.length; k++) { const p = P[k], q = P[k - 1], w = v + 0.12 - wide; g.quad(off(p, w, top - 0.02), off(q, w, top - 0.02), off(q, w, top + 0.12), off(p, w, top + 0.12), COPE); } }
export const ring = (f, r, a0, a1, n) => { const P = Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n + (f.ry || 0); return { x: f.x + r * Math.sin(a), z: f.z + r * Math.cos(a), nx: Math.sin(a), nz: Math.cos(a), s: Math.abs(a1 - a0) * r * k / n }; }); return P; };
export const pie = (g, f, r, a0, a1, n, y, m) => { const P = ring(f, r, a0, a1, n); for (let k = 1; k < P.length; k++) g.tri([f.x, y, f.z], [P[k - 1].x, y, P[k - 1].z], [P[k].x, y, P[k].z], m); };
// Balustrade on a ring: plinth, rail and piers; balusters are fine detail.
export function balustrade(g, P, top) { band(g, P, 0, top, top + 0.2, COPE); inner(g, P, -0.42, top, top + 0.2); flat(g, P, -0.42, 0, top + 0.2, top + 0.2, COPE); band(g, P, 0.06, top + 0.86, top + 1.05, COPE); inner(g, P, -0.44, top + 0.86, top + 1.05); flat(g, P, -0.44, 0.06, top + 1.05, top + 1.05, COPE); for (const p of P) g.box(p.x - p.nx * 0.2, top + 0.55, p.z - p.nz * 0.2, 0.24, 0.56, 0.24, COPE, Math.atan2(p.nx, p.nz), 'frblt'); }
export function inner(g, P, v, y0, y1) { for (let k = 1; k < P.length; k++) g.quad(off(P[k], v, y0), off(P[k - 1], v, y0), off(P[k - 1], v, y1), off(P[k], v, y1), COPE); }
export function balusters(g, P, top) { for (let k = 1; k < P.length; k++) { const p = P[k - 1], q = P[k], n = Math.max(2, Math.round((q.s - p.s) / 0.42)), ry = Math.atan2(p.nx + q.nx, p.nz + q.nz); for (let i = 1; i < n; i++) { const t = i / n, x = p.x + (q.x - p.x) * t - p.nx * 0.2, z = p.z + (q.z - p.z) * t - p.nz * 0.2; g.box(x, top + 0.53, z, 0.075, 0.34, 0.075, CREAM, ry, 'frbl'); } } }

// ---- steps of a flight in the frame of a feature: from (u0, y0) down to (u1, y1), v0..v1; dir +1: along +u.
export function flight(a, u0, u1, y0, y1, v0, v1, n, front, open = false) {
    const d = Math.sign(u1 - u0), w = Math.abs(u1 - u0) / n, r = (y0 - y1) / n, m = (v0 + v1) / 2, h = (v1 - v0) / 2;
    for (let k = 0; k < n; k++) {
        const y = y0 - (k + 0.5) * r, u = u0 + d * (k + 0.5) * w;
        a.quad([u - w / 2, y, v1], [u + w / 2, y, v1], [u + w / 2, y, v0], [u - w / 2, y, v0], STEP);
        const e = u + d * w / 2, lo = y - r;
        if (d > 0) a.quad([e, lo, v1], [e, lo, v0], [e, y, v0], [e, y, v1], RISER); else a.quad([e, lo, v0], [e, lo, v1], [e, y, v1], [e, y, v0], RISER);
        if (front) { const b = open ? y - 0.34 : -1.3, c = Math.max(b, Math.min(y, 0.2)); if (y > -1.2) { if (c > b) a.quad([u - w / 2, b, v1], [u + w / 2, b, v1], [u + w / 2, c, v1], [u - w / 2, c, v1], open ? PILE : MOSS); if (y > c) a.quad([u - w / 2, c, v1], [u + w / 2, c, v1], [u + w / 2, y, v1], [u - w / 2, y, v1], open ? PILE : ROCK); } }
    }
    if (h < 0) throw Error('flight');
    return m;
}
export const handrail = (a, u0, u1, y0, y1, v, posts = 4) => { for (const h of [0.55, 0.98]) a.bar([u0, y0 + h, v], [u1, y1 + h, v], 0.025, IRON); for (let k = 0; k <= posts; k++) { const t = k / posts, u = u0 + (u1 - u0) * t, y = y0 + (y1 - y0) * t; a.box(u, y + 0.45, v, 0.03, 0.53, 0.03, IRON, 'frbl'); } };
// Vertical faces below the deck of a block, along an open chain of local points (outward to the left of travel reversed).
export function sideFace(s, f, chain, y, step = 4) {
    const c = Math.cos(f.ry), q = Math.sin(f.ry), W = ([u, v]) => [f.x + u * c + v * q, f.z - u * q + v * c];
    for (let k = 1; k < chain.length; k++) {
        const a = W(chain[k - 1]), b = W(chain[k]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue;
        const n = Math.max(1, Math.round(l / step)), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, P = Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + (b[0] - a[0]) * i / n, z: a[1] + (b[1] - a[1]) * i / n, nx, nz, s: l * i / n }));
        face(s, P, 0, y);
    }
}
export const buoy = (a, u, y, v) => { const R = 0.34, m = [plain(0xe8542c), WHITE]; for (let k = 0; k < 8; k++) { const p = k * TAU / 8, q = (k + 1) * TAU / 8, P = (t, r, o) => [u + r * Math.sin(t), y + r * Math.cos(t), v + o]; a.quad(P(q, R - 0.1, 0.05), P(p, R - 0.1, 0.05), P(p, R, 0.05), P(q, R, 0.05), m[k % 2]); } };
// A clump: blades that lean out of the middle, dark at the foot, with a few brown heads.
export function reeds(g, P) {
    const m = [plain(0x7d9a4c), plain(0x95a656), plain(0x5f7f36)], head = plain(0x6b4a2c);
    P.forEach(([x, z], i) => { for (let k = 0; k < 16; k++) {
        const t = k * 2.4 + i, r = 0.12 + 0.075 * k, u = x + r * Math.sin(t), w = z + r * Math.cos(t), h = 1.15 + 0.95 * hash(i * 9 + k), c = Math.cos(t * 1.7) * 0.055, q = Math.sin(t * 1.7) * 0.055, L = 0.12 + 0.30 * hash(k + i * 5), a = L * Math.sin(t), b = L * Math.cos(t);
        g.quad([u - c, -0.4, w - q], [u + c, -0.4, w + q], [u + c * 0.25 + a, h, w + q * 0.25 + b], [u - c * 0.25 + a, h, w - q * 0.25 + b], m[k % 3]);
        g.quad([u + c, -0.4, w + q], [u - c, -0.4, w - q], [u - c * 0.25 + a, h, w - q * 0.25 + b], [u + c * 0.25 + a, h, w + q * 0.25 + b], m[k % 3]);
        if (k % 5 === 2) g.box(u + a, h + 0.02, w + b, 0.035, 0.14, 0.035, head, t, 'frblt');
    } });
}
// A boulder: three uneven rings and a crown. r: radius, h: height above y.
export function boulder(g, x, y, z, r, h, seed, m) {
    const n = 7, at = (k, l) => { const a = (k % n) / n * TAU + seed + 0.25 * l, q = r * [1, 0.92, 0.55][l] * (0.8 + 0.4 * hash(seed * 7 + (k % n) * 3 + l * 11)); return [x + q * Math.sin(a), y + h * [0, 0.55, 0.9][l] + (l ? 0.16 * h * (hash(seed + (k % n) + l * 5) - 0.5) : 0), z + q * Math.cos(a)]; };
    for (let k = 0; k < n; k++) { for (let l = 0; l < 2; l++) { g.tri(at(k, l), at(k + 1, l), at(k + 1, l + 1), m); g.tri(at(k, l), at(k + 1, l + 1), at(k, l + 1), m); } g.tri(at(k, 2), at(k + 1, 2), [x + 0.12 * r, y + h, z - 0.08 * r], m); }
}
// Point t (0-1) of an open line, with its normal.
export const along = (P, t) => { const i = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), f = t * (P.length - 1) - i, a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
export const posy = u => mat(LAYER.FLOWERS, [0xffffff, 0xffd9c0, 0xffd0e0][Math.abs(Math.round(u)) % 3], 10);
