// T-037: what stands about in the cliff town. Small things are written into the mesh of their block (`furnish`);
// trees, boats and windmill sails are drawn as instances. Local z is the front, x the right hand, y up.
import { Mesh, tile, light, shine, cross, unit, L } from './geo.js';
import { prop } from '../bay/props.js';
import { sails } from './landmarks.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const iron = tile(L.PLASTER, 0x2b3331, 20), wood = tile(L.TIMBER, 0xa9794a, 14), clay = tile(L.STUCCO, 0xb9633c, 20), white = tile(L.PLASTER, 0xf6f3ea, 20), bark = tile(L.BARK, 0x8a7058, 10), rope = tile(L.PLASTER, 0xe0d2ae, 12);
export const CLOTHS = [0xf4ead2, 0xc9483a, 0x2f6f9f, 0xe7b34a, 0x4f8f5f], PAINTS = [0xf0efe9, 0x8f2b2b, 0x2f5f8f, 0xd9a83c, 0x54645c, 0x9fc4c4, 0x24272b, 0xe8e0c8];
const tint = m => ({ ...m, t: 1 }), cloth = tint(tile(L.PLASTER, 0xffffff, 20)), paint = tint(shine(0xffffff, 60));

const make = {
    post(g, fine) {     // wrought lantern, 3.6 m
        const n = fine ? 8 : 5; g.cylinder(0, 0, 0, 0.16, 0.11, 0.5, n, iron); g.cylinder(0, 0.5, 0, 0.055, 0.045, 2.45, fine ? 6 : 4, iron, false); lantern(g, 0, 2.95, 0, fine);
        if (fine) for (const s of [-1, 1]) g.tube([[0, 2.45, 0], [s * 0.22, 2.6, 0], [s * 0.16, 2.86, 0]], 0.014, 3, iron);
    },
    wall(g, fine) {     // lantern on a bracket: origin at the wall, +z out of it
        g.box(0, 0.1, 0.02, 0.05, 0.16, 0.02, iron); g.tube(fine ? [[0, 0.2, 0], [0, 0.38, 0.2], [0, 0.36, 0.44]] : [[0, 0.2, 0], [0, 0.36, 0.44]], 0.017, 3, iron); lantern(g, 0, -0.12, 0.44, fine);
    },
    pot(g, fine, k) {
        const s = [1, 0.8, 1.15, 0.9][k & 3], n = fine ? 9 : 5; g.cylinder(0, 0, 0, 0.15 * s, 0.24 * s, 0.4 * s, n, clay); if (fine) g.cylinder(0, 0.36 * s, 0, 0.27 * s, 0.27 * s, 0.06, n, clay);
        const m = tile([L.BLOSSOM, L.FLOWERS, L.LEAF, L.BLOSSOM][k & 3], 0xffffff, 8); if ((k & 3) === 2) { const t = tile(L.SCRUB, 0x7f9a4a, 10); for (const [y, r] of [[0.55, 0.26], [0.85, 0.3], [1.15, 0.2]]) blob(g, 0, y, 0, r, r * 0.9, fine ? 6 : 4, t, y * 9); } else for (let i = 0; i < (fine ? 4 : 1); i++) { const a = i * 2.4 + k; blob(g, fine ? 0.12 * Math.sin(a) : 0, 0.55 * s + 0.07 * (i % 2), fine ? 0.12 * Math.cos(a) : 0, 0.24 * s, 0.2 * s, 5, m, a); }
    },
    bollard(g, fine) { const m = tile(L.STONE, 0xd9ccb2, 20), n = fine ? 8 : 5; g.cylinder(0, 0, 0, 0.19, 0.15, 0.78, n, m, false); g.cylinder(0, 0.78, 0, 0.18, 0.08, 0.14, n, m); },
    barrel(g, fine) { const n = fine ? 9 : 5, r = [[0, 0.27], [0.28, 0.33], [0.62, 0.33], [0.9, 0.27]]; for (let i = 1; i < 4; i++) g.cylinder(0, r[i - 1][0], 0, r[i - 1][1], r[i][1], r[i][0] - r[i - 1][0], n, wood, i === 3); if (fine) for (const y of [0.2, 0.66]) g.cylinder(0, y, 0, 0.335, 0.34, 0.05, n, iron, false); g.cylinder(0.52, 0, 0.1, 0.2, 0.22, 0.45, 6, wood); },
    crate(g, fine) { for (const [x, y, z, r] of [[-0.3, 0.2, 0, 0.1], [0.34, 0.2, 0.04, -0.15], [0, 0.6, 0, 0.05]]) { g.box(x, y, z, 0.29, 0.19, 0.22, wood, r, 'frbl'); g.box(x, y + 0.12, z, 0.26, 0.09, 0.19, tile(L.FLOWERS, y > 0.5 ? 0xffd070 : 0xff9a60, 5), r, 't'); } void fine; },
    parasol(g, fine) { g.cylinder(0, 0, 0, 0.035, 0.035, 2.5, 4, white, false); umbrella(g, 0, 2.05, 0, 1.45, 0.5, fine ? 10 : 6, cloth, fine); },
    sunbed(g) { g.box(0, 0.32, 0.12, 0.32, 0.03, 0.85, white, 0, 'frblt'); g.panel([-0.32, 0.35, -0.7], [0.32, 0.35, -0.7], [0.32, 0.8, -1.12], [-0.32, 0.8, -1.12], white); g.panel([0.32, 0.35, -0.7], [-0.32, 0.35, -0.7], [-0.32, 0.8, -1.12], [0.32, 0.8, -1.12], white); for (const z of [-0.6, 0.85]) g.box(0, 0.15, z, 0.28, 0.15, 0.03, wood, 0, 'frbl'); },
    scooter(g, fine) {
        const tyre = tile(L.PLASTER, 0x1a1c1e, 20); for (const z of [-0.6, 0.62]) { const n = fine ? 10 : 6; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, P = (q, x, r) => [x, 0.23 + r * Math.cos(q), z + r * Math.sin(q)]; g.facet(P(a, 0.05, 0.23), P(b, 0.05, 0.23), [0.05, 0.23, z], tyre); g.facet(P(b, -0.05, 0.23), P(a, -0.05, 0.23), [-0.05, 0.23, z], tyre); g.panel(P(b, 0.05, 0.23), P(a, 0.05, 0.23), P(a, -0.05, 0.23), P(b, -0.05, 0.23), tyre); } }
        g.box(0, 0.34, 0.12, 0.17, 0.04, 0.34, paint, 0, 'frbltu'); g.box(0, 0.55, -0.42, 0.2, 0.2, 0.36, paint, 0, 'frblt'); g.box(0, 0.8, -0.36, 0.14, 0.06, 0.36, tile(L.PLASTER, 0x4a3226, 20)); g.panel([-0.2, 0.32, 0.46], [0.2, 0.32, 0.46], [0.14, 0.92, 0.34], [-0.14, 0.92, 0.34], paint); g.panel([0.2, 0.32, 0.44], [-0.2, 0.32, 0.44], [-0.14, 0.92, 0.32], [0.14, 0.92, 0.32], paint); g.beam([0, 0.35, 0.6], [0, 1.02, 0.33], 0.035, iron, 4); g.beam([-0.3, 1.03, 0.3], [0.3, 1.03, 0.3], 0.02, iron, 4); g.box(0, 0.98, 0.4, 0.07, 0.07, 0.05, light(0xfff2d8, 8));
    }
};
function lantern(g, x, y, z, fine) { const n = fine ? 6 : 4; g.cylinder(x, y, z, 0.09, 0.15, 0.34, n, light(0xffdca0, 125), false); g.cylinder(x, y + 0.34, z, 0.2, 0.03, 0.16, n, iron); g.cylinder(x, y - 0.05, z, 0.05, 0.1, 0.05, n, iron, false); }
function umbrella(g, x, y, z, r, h, n, m, fine) { for (let k = 0; k < n; k++) { const P = (i, o, yy) => { const a = -i / n * TAU; return [x + Math.cos(a) * o, yy, z + Math.sin(a) * o]; }, a = P(k, r, y), b = P(k + 1, r, y), t = [x, y + h, z]; g.facet(a, b, t, m); g.facet(b, a, t, { ...m, c: m.c.map(v => v * 0.6) }); if (fine) g.panel(P(k, r, y - 0.16), P(k + 1, r, y - 0.16), b, a, m); } }
// A lumpy ball of n sides.
function blob(g, x, y, z, r, h, n, m, seed = 0) { const T = [[-0.75, 0.6], [0.05, 1], [0.7, 0.68]], R = T.map(([t, s], i) => Array.from({ length: n }, (_, k) => { const a = -(k + i * 0.5) / n * TAU + seed, q = r * s * (0.88 + 0.24 * Math.abs(Math.sin(k * 2.3 + i + seed * 5))); return [x + Math.cos(a) * q, y + t * h, z + Math.sin(a) * q]; })); g.loft(R, m); const top = [x, y + h, z], e = R[2]; for (let k = 0; k < n; k++) g.facet(e[k], e[(k + 1) % n], top, m); }

// ---- writing small things into a block's mesh
const cache = new Map();
function shape(id, fine, k = 0) { const key = id + (fine ? 1 : 0) + k; let g = cache.get(key); if (!g) { if (make[id]) { g = new Mesh(200); make[id](g, fine, k); } else g = prop(id, fine); cache.set(key, g); } return g; }
function stamp(g, s, x, y, z, ry, c = null, scale = 1) {
    const base = g.count, C = Math.cos(ry), S = Math.sin(ry);
    for (let i = 0; i < s.count; i++) {
        const p = i * 3, q = i * 4, X = s.pos[p] * scale, Y = s.pos[p + 1] * scale, Z = s.pos[p + 2] * scale, nx = s.nor[q] / 127, ny = s.nor[q + 1] / 127, nz = s.nor[q + 2] / 127;
        g.vertex([x + X * C + Z * S, y + Y, z - X * S + Z * C], nx * C + nz * S, ny, -nx * S + nz * C, s.tex[i * 2], s.tex[i * 2 + 1], WHITE);
        const j = (base + i) * 4, dye = c && s.mat[q + 2] === 1 && (s.mat[q + 1] === 0 || s.mat[q + 1] === 8);
        for (let e = 0; e < 3; e++) g.col[j + e] = dye ? Math.min(255, Math.round(s.col[q + e] * c[e])) : s.col[q + e];
        g.mat[j] = s.mat[q]; g.mat[j + 1] = s.mat[q + 1]; g.mat[j + 2] = s.mat[q + 1] === 3 ? s.mat[q + 2] : 0; g.mat[j + 3] = s.mat[q + 3]; g.tex[(base + i) * 2] = s.tex[i * 2]; g.tex[(base + i) * 2 + 1] = s.tex[i * 2 + 1];
    }
    for (let i = 0; i < s.n; i++) g.index(base + s.i[i]);
}
const WHITE = tile(L.PLASTER, 0xffffff, 20);
// id: [has a level for the middle distance]
const LEVEL = { cafe: 1, car: 1, post: 1, bench: 0, wall: 1, pot: 0, bollard: 0, barrel: 0, parasol: 1, sunbed: 1, scooter: 0, crate: 0 };
export function furnish(g, town, inside, near) {
    for (const id in LEVEL) { if (!near && !LEVEL[id]) continue; for (const [x, y, z, ry, k] of town.props[id] || []) { if (!inside(x, z)) continue; const v = id === 'pot' ? k & 3 : 0, dye = id === 'cafe' || id === 'parasol' ? CLOTHS[k % 5] : id === 'car' || id === 'scooter' ? PAINTS[k % 8] : null; stamp(g, shape(id, near, v), x, y, z, ry, dye === null ? null : tile(0, dye).c); } }
}
// Lamp heads alone, for the lights of the town seen from afar at night.
export function glints(g, town) { for (const [x, y, z] of town.props.post) g.box(x, y + 3.1, z, 0.13, 0.17, 0.13, light(0xffdca0, 125), 0, 'frbl'); for (const [x, y, z, ry] of town.props.wall) g.box(x + Math.sin(ry) * 0.44, y + 0.05, z + Math.cos(ry) * 0.44, 0.11, 0.16, 0.11, light(0xffdca0, 110), ry, 'frl'); }

// ---- trees: near ones are instances with cut-out leaves, far ones a few facets in one mesh
export const TREE = ['cypress', 'pine', 'olive', 'lemon', 'vine', 'bush', 'palm'];
const card = (layer, s) => ({ l: layer, k: 1, t: 1, p: 0, c: s });
function leafy(g, C, n, size, layer, tone, up = 0.35) {       // cards over an ellipsoid C = [x, y, z, rx, ry, rz]
    for (let k = 0; k < n; k++) {
        const y = 1 - 2 * (k + 0.5) / n, a = k * 2.39996, s = Math.sqrt(1 - y * y), N = [s * Math.sin(a), y, s * Math.cos(a)], t = Math.abs(y) > 0.98 ? [1, 0, 0] : unit(cross([0, 1, 0], N)), b = cross(N, t), tilt = 0.7 * Math.sin(k * 1.7), u = t.map((v, i) => v * Math.cos(tilt) + N[i] * Math.sin(tilt)), c = [C[0] + N[0] * C[3], C[1] + N[1] * C[4], C[2] + N[2] * C[5]], r = size * (0.85 + 0.3 * ((k * 7) % 5) / 5), e = 0.58 + 0.42 * (y * 0.5 + 0.5), m = card(layer, tone.map(v => v * e)), base = g.count;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { const v = [0, 1, 2].map(i => c[i] + r * p * u[i] + r * q * b[i]), o = unit([(v[0] - C[0]) / C[3], (v[1] - C[1]) / C[4] + up, (v[2] - C[2]) / C[5]]); g.vertex(v, o[0], o[1], o[2], (p + 1) / 2, (q + 1) / 2, m); }); for (const o of [0, 1, 2, 0, 2, 3]) g.index(base + o);
    }
}
export function tree(id, fine) {
    if (id === 'palm') return prop('palm', fine);
    const g = new Mesh(600), n = fine ? 1 : 0.5;
    if (id === 'cypress') { g.tube([[0, 0, 0], [0, 1.4, 0]], 0.14, 5, bark, 0.12); for (let i = 0; i < (fine ? 6 : 4); i++) { const t = i / (fine ? 5 : 3); leafy(g, [0, mix(1.4, 7.6, t), 0, mix(0.62, 0.16, t * t), 0.9, mix(0.62, 0.16, t * t)], fine ? 8 : 5, mix(fine ? 0.72 : 0.95, 0.42, t), L.NEEDLE, [0.62, 0.72, 0.6]); } }
    else if (id === 'pine') { const P = [[0, 0, 0], [0.12, 2.2, 0.05], [0.05, 4.6, 0], [0.1, 6.1, 0]]; g.tube(P, 0.24, fine ? 7 : 4, { ...bark, c: [0.62, 0.42, 0.3] }, 0.14); for (const a of [0.4, 2.0, 3.6, 5.2]) g.beam([0.06, 5.0, 0], [Math.cos(a) * 2.1, 6.9, Math.sin(a) * 2.1], 0.08, { ...bark, c: [0.6, 0.42, 0.3] }, 3); leafy(g, [0.1, 7.2, 0, 2.7, 0.75, 2.7], Math.round(40 * n), fine ? 1.05 : 1.5, L.NEEDLE, [0.92, 1.1, 0.72], 0.8); leafy(g, [0.1, 7.7, 0, 1.6, 0.5, 1.6], Math.round(12 * n), fine ? 1.0 : 1.4, L.NEEDLE, [1, 1.2, 0.78], 1); }
    else if (id === 'olive') { g.tube([[0, 0, 0], [0.16, 0.7, 0.1], [-0.08, 1.5, 0]], 0.25, fine ? 6 : 4, { ...bark, c: [0.62, 0.56, 0.48] }, 0.13); for (const a of [0.8, 2.9, 5.0]) g.beam([-0.05, 1.3, 0], [Math.cos(a) * 1.0, 2.5, Math.sin(a) * 1.0], 0.07, { ...bark, c: [0.6, 0.55, 0.47] }, 3); leafy(g, [0, 2.75, 0, 1.5, 0.95, 1.4], Math.round(30 * n), fine ? 0.75 : 1.1, L.LEAF, [1.0, 1.02, 0.86], 0.5); }
    else if (id === 'lemon') { g.tube([[0, 0, 0], [0.04, 1.4, 0]], 0.1, 5, bark, 0.08); leafy(g, [0, 2.1, 0, 1.05, 0.95, 1.05], Math.round(24 * n), fine ? 0.62 : 0.95, L.LEAF, [0.72, 0.95, 0.42], 0.4); if (fine) for (let k = 0; k < 16; k++) { const a = k * 2.4, y = Math.sin(k * 1.9) * 0.7, r = 1.25 * Math.sqrt(1 - y * y * 0.8); g.box(Math.cos(a) * r, 2.1 + y, Math.sin(a) * r, 0.07, 0.09, 0.07, tile(L.PLASTER, 0xf2d23a, 20), a); } }
    else if (id === 'vine') { for (const x of [-1.9, 1.9]) g.box(x, 0.75, 0, 0.04, 0.75, 0.04, wood, 0, 'frbl'); leafy(g, [0, 1.05, 0, 1.9, 0.42, 0.3], Math.round(14 * n), fine ? 0.55 : 0.75, L.LEAF, [0.82, 1.0, 0.5], 0.5); if (fine) for (const x of [-0.95, 0, 0.95]) g.box(x, 0.4, 0, 0.035, 0.4, 0.035, bark, 0.4, 'frbl'); }
    else if (id === 'bush') { leafy(g, [0, 0.55, 0, 0.75, 0.5, 0.75], Math.round(12 * n), fine ? 0.55 : 0.8, L.LEAF, [0.86, 0.96, 0.6], 0.6); }
    return g;
}
const FAR = { cypress: [0x3c5a38, 0.85, 8.6, 0.2], pine: [0x5c7f42, 3.0, 8.4, 6.2], olive: [0x8c9a72, 1.8, 3.8, 1.5], lemon: [0x5f8a3c, 1.35, 3.2, 0.9], vine: [0x6f8f45, 2.2, 1.55, 0.35], bush: [0x7c9056, 1.0, 1.15, 0], palm: [0x7f9a55, 2.9, 8.4, 6.6] };
export function farTree(g, id, x, y, z, s, ry, cell, bare = false) {
    const [c, r, top, foot] = FAR[id], first = g.count, m = tile(L.SCRUB, c, 30, 1.25), v = 0.86 + 0.28 * Math.abs(Math.sin(x * 3.1 + z * 1.7)); m.c = m.c.map(q => q * v); const P = (a, q, h, k = 1) => [x + Math.cos(a) * q * s * Math.cos(ry) + Math.sin(a) * q * k * s * Math.sin(ry), y + h * s, z - Math.cos(a) * q * s * Math.sin(ry) + Math.sin(a) * q * k * s * Math.cos(ry)];
    const n = bare ? 3 : 4, k = id === 'vine' ? 0.24 : 1, mid = id === 'cypress' ? 0.28 : id === 'pine' || id === 'palm' ? 0.42 : 0.45, w = id === 'pine' || id === 'palm' ? 0.35 : 0.72;
    if (foot > 1 && !(bare && y > 4 && x > -1290)) { for (let i = 0; i < 3; i++) g.panel(P(-i / 3 * TAU, 0.17, 0), P(-(i + 1) / 3 * TAU, 0.17, 0), P(-(i + 1) / 3 * TAU, 0.13, foot + 0.6), P(-i / 3 * TAU, 0.13, foot + 0.6), bark); }
    for (let i = 0; i < n; i++) { const a = -i / n * TAU + 0.4 + (id === 'vine' ? 0.385 : 0), b = a - TAU / n, h = mix(foot, top, mid); g.panel(P(a, r * w, foot, k), P(b, r * w, foot, k), P(b, r, h, k), P(a, r, h, k), m); g.facet(P(a, r, h, k), P(b, r, h, k), P(0, 0, top, k), m); }
    for (let i = first; i < g.count; i++) g.col[i * 4 + 3] = cell;
}

// ---- boats: bow at +z, waterline at y = 0. 0 rowing boat, 1 fishing boat, 2 sailing boat, 3 launch with an awning
export const HULLS = [[5.6, 1.9], [8.6, 2.7], [10.5, 3.2], [7.0, 2.3]];
export function boat(id, fine) {
    const g = new Mesh(500), [len, wide] = HULLS[id], a = len / 2, b = wide / 2, N = fine ? 8 : 5, deck = [0.55, 0.85, 1.0, 0.7][id], keel = -0.4, hull = tint(shine(0xffffff, 46)), band = tile(L.PLASTER, [0x2f6f9f, 0xb8433a, 0x1d3a54, 0x3f7f63][id], 20), plank = tile(L.TIMBER, 0xc89a66, 14);
    const at = t => { const z = mix(-a, a, t), w = b * (t < 0.12 ? 0.78 + t * 1.2 : t < 0.5 ? 0.92 + 0.08 * Math.sin((t - 0.12) / 0.38 * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2.4))), h = deck + 0.42 * Math.max(0, t - 0.45) ** 1.4 * 2 + (t < 0.15 ? 0.08 : 0); return [z, Math.max(0.03, w), h]; };
    const S = Array.from({ length: N + 1 }, (_, i) => at(i / N)), V = (s, q, k) => { const low = 0.62 + 0.38 * k; return [q * s[1] * low, mix(keel, s[2], k), s[0] - (s[0] > a * 0.7 ? (1 - k) * 0.5 : 0)]; };
    const strip = (k0, k1, m, out = 0) => { for (let i = 0; i < N; i++) for (const q of [1, -1]) { const e = (s, k) => { const p = V(s, q, k); p[0] += q * out; return p; }, P = [e(S[i], k0), e(S[i + 1], k0), e(S[i + 1], k1), e(S[i], k1)]; q > 0 ? g.panel(P[1], P[0], P[3], P[2], m) : g.panel(...P, m); } g.panel(V(S[0], -1, k0).map((v, i) => i === 0 ? v : v), V(S[0], 1, k0), V(S[0], 1, k1), V(S[0], -1, k1), m); };
    void rope; strip(0, 0.82, hull); strip(0.82, 1, band, 0.02);
    const open = id === 0 || id === 3, floor = open ? 0.12 : null;
    for (let i = 0; i < N; i++) { const s = S[i], e = S[i + 1], y = o => open ? floor : o[2] - 0.04, w = open ? 0.86 : 1; g.panel([-s[1] * w, y(s), s[0]], [s[1] * w, y(s), s[0]], [e[1] * w, y(e), e[0]], [-e[1] * w, y(e), e[0]], plank); if (open) for (const q of [1, -1]) { const P = [[q * s[1] * 0.95, s[2], s[0]], [q * e[1] * 0.95, e[2], e[0]], [q * e[1] * w, floor, e[0]], [q * s[1] * w, floor, s[0]]]; q > 0 ? g.panel(P[3], P[2], P[1], P[0], plank) : g.panel(P[2], P[3], P[0], P[1], plank); const R = [[q * s[1], s[2], s[0]], [q * e[1], e[2], e[0]], [q * e[1] * 0.93, e[2], e[0]], [q * s[1] * 0.93, s[2], s[0]]]; q > 0 ? g.panel(R[0], R[1], R[2], R[3], wood) : g.panel(R[1], R[0], R[3], R[2], wood); } }
    if (id === 0) { for (const z of [-1.4, 0.1, 1.4]) g.box(0, 0.42, z, b * (z > 1 ? 0.72 : 0.88), 0.03, 0.14, wood, 0, 'frbltu'); if (fine) for (const q of [1, -1]) g.beam([q * 0.35, 0.5, -1.8], [q * 0.55, 0.55, 1.5], 0.03, white, 4); }
    if (id === 1) { g.box(0, 1.55, -0.6, 0.8, 0.75, 0.95, white, 0, 'frblt'); g.box(0, 1.85, 0.36, 0.68, 0.26, 0.02, shine(0x3c5866, 140), 0, 'f'); for (const q of [1, -1]) g.box(q * 0.81, 1.85, -0.6, 0.02, 0.24, 0.6, shine(0x3c5866, 140), 0, 'lr'); g.box(0, 2.34, -0.55, 0.95, 0.05, 1.2, band, 0, 'frbltu'); g.beam([0, 0.8, 1.6], [0, 4.4, 1.6], 0.06, wood, 5); g.beam([0, 1.7, 1.6], [0, 3.4, -1.2], 0.04, wood, 4); if (fine) { g.box(0.5, 1.0, -2.6, 0.45, 0.2, 0.5, tile(L.SCRUB, 0x4f8f8a, 8)); g.box(-0.5, 1.0, -2.9, 0.3, 0.22, 0.3, tile(L.PLASTER, 0xd9833c, 20)); } }
    if (id === 2) { const cabin = [[-1.7, 0.92, 1.0], [0.2, 0.95, 1.52], [1.7, 0.6, 1.55], [2.3, 0.4, 1.1]]; for (let i = 1; i < 4; i++) { const [z0, w0, h0] = cabin[i - 1], [z1, w1, h1] = cabin[i]; g.panel([-w0, h0, z0], [w0, h0, z0], [w1, h1, z1], [-w1, h1, z1], white); for (const q of [1, -1]) { const P = [[q * w0, 0.95, z0], [q * w1, 0.95, z1], [q * w1, h1, z1], [q * w0, h0, z0]]; q > 0 ? g.panel(P[1], P[0], P[3], P[2], white) : g.panel(...P, white); } } const mast = tile(L.PLASTER, 0xd8d2c2, 20); g.beam([0, 1, 1.0], [0, 12.6, 0.9], 0.08, mast, 5); g.beam([0, 2.2, 0.9], [0, 2.3, -4.0], 0.06, mast, 4); g.tube([[0, 2.42, 0.6], [0, 2.52, -1.8], [0, 2.46, -3.9]], 0.16, 5, tile(L.PLASTER, 0xf5efe0, 20), 0.08); g.tube([[0, 1.35, 5.0], [0, 11.6, 1.05]], 0.05, 3, tile(L.PLASTER, 0xf5efe0, 20)); if (fine) { for (const q of [1, -1]) g.beam([q * 1.45, 1.0, 0.7], [0, 9.6, 0.92], 0.012, iron, 3); g.beam([0, 1.05, -5.1], [0, 12.4, 0.9], 0.012, iron, 3); g.box(0, 8.0, 0.92, 0.75, 0.025, 0.04, mast, 0, 'frbltu'); } }
    if (id === 3) { for (const x of [-0.85, 0.85]) for (const z of [-2.2, 0.6]) g.box(x, 1.25, z, 0.025, 0.75, 0.025, white, 0, 'frbl'); const m = tint(tile(L.PLASTER, 0xffffff, 20)); g.panel([-1.05, 2.0, 0.9], [1.05, 2.0, 0.9], [1.05, 2.08, -2.5], [-1.05, 2.08, -2.5], m); g.panel([-1.05, 2.0, 0.9], [-1.05, 2.08, -2.5], [1.05, 2.08, -2.5], [1.05, 2.0, 0.9], { ...m, c: m.c.map(v => v * 0.6) }); for (const x of [-0.72, 0.72]) g.box(x, 0.32, -0.9, 0.2, 0.18, 1.4, tile(L.PLASTER, 0xf3e4c4, 20), 0, 'frblt'); g.box(0, 0.62, 1.2, 0.5, 0.4, 0.25, wood); }
    return g;
}
export const BOATS_TINT = [[1, 1, 1], [0.94, 0.90, 0.80], [0.16, 0.34, 0.50], [0.75, 0.20, 0.16], [0.30, 0.52, 0.42], [0.95, 0.76, 0.34]];
export function sailMesh(fine) { const g = new Mesh(300); sails(g, fine); return g; }
