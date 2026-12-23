// T-032 L3b-1: life on the river: the island with its pavilion, moored boats of six designs, buoys and two
// tour boats on a slow loop.
import { LAYER } from '../cbd/plan.js';
import { mat, plain, GLOW, STEEL, DARK, WHITE } from '../cbd/geometry.js';
import { axes } from '../cbd/axes.js';
import { ISLAND, LANDINGS, BOATS, BUOYS, HULL, LOOP, islandHalf, bin } from './plan.js';
import { TAU, COPE, CREAM, COPPER, IRON, STEP, GRAVEL, KERB, LAWN, HEDGE, GLASS, PANES, WARM, face, band, flat, pie, ring, flight, handrail, sideFace, reeds, posy } from './stone.js';

export function* lifeSteps(g, s, low) {
    yield* island(g, s, low);
    yield;
    for (const [x, z, k] of BUOYS) { const m = plain(k ? 0xb53a2c : 0x2f7a4a); s.cylinder(x, -0.5, z, 0.62, 0.62, 0.85, 8, m); s.cylinder(x, 0.35, z, 0.36, 0.12, 0.9, 6, m); s.box(x, 1.36, z, 0.1, 0.12, 0.1, GLOW(k ? 0xff5040 : 0x70ff90)); }
}
export function lifeChunks(at) {
    for (const b of BOATS) at((b[2] < 460 ? 'N' : 'S') + bin(b[1]), b[1], b[2]).mid.push((g, low) => boat(g, ...b, low));
    const c = at('I', ISLAND.x, ISLAND.z);
    c.pts.push([ISLAND.x - 62, ISLAND.z], [ISLAND.x + 62, ISLAND.z]);
    c.fine.push(g => { for (const f of LANDINGS) handrail(axes(g, f, 0), 0, f.dir * 6, ISLAND.top, -1.7, 1.72); reeds(g, [[-57, 3], [-54, -5], [55, 4.6], [57.4, -2.6], [-49, 8.4], [49.6, -8]].map(([x, z]) => [ISLAND.x + x, ISLAND.z + z])); });
}

// ---- the island
function rim(n) {
    const P = [], J = ISLAND, add = (dx, s) => { const h = islandHalf(dx), z = J.z + s * h, l = Math.hypot(dx, h + 95), nx = dx / l, nz = s * (h + 95) / l; P.push({ x: J.x + dx, z, nx, nz, s: 0 }); };
    for (let k = 0; k <= n; k++) add(-J.a + 2 * J.a * k / n, 1);
    for (let k = 1; k <= n; k++) add(J.a - 2 * J.a * k / n, -1);
    for (let k = 1; k < P.length; k++) P[k].s = P[k - 1].s + Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z);
    return P;
}
function* island(g, s, low) {
    const J = ISLAND, y = J.top, n = low ? 14 : 22, P = rim(n);
    const inset = d => P.map(p => { const f = Math.max(0, 1 - d / 17.5); return { x: J.x + (p.x - J.x) * (f + (1 - f) * 0.35), z: J.z + (p.z - J.z) * f }; });
    face(s, P, 0, y - 0.2); band(s, P, 0.1, y - 0.24, y + 0.1, COPE);
    const loop = (A, B, m, h) => { for (let k = 1; k < A.length; k++) if (Math.hypot(A[k].x - A[k - 1].x, A[k].z - A[k - 1].z) > 0.05 && Math.hypot(B[k].x - B[k - 1].x, B[k].z - B[k - 1].z) > 0.05) g.quad([A[k - 1].x, h, A[k - 1].z], [A[k].x, h, A[k].z], [B[k].x, h, B[k].z], [B[k - 1].x, h, B[k - 1].z], m); };
    const edge = P.map(p => ({ x: p.x + p.nx * 0.1, z: p.z + p.nz * 0.1 })), A = inset(0.6), C = inset(3.2), D = inset(3.5);
    loop(edge, A, COPE, y + 0.1); loop(inset(0.3), D, GRAVEL, y + 0.02); loop(C, D, KERB, y + 0.06);   // each surface runs on under its raised neighbour: no gap to see through
    const mid = C.slice(0, n + 1), back = C.slice(n).reverse();   // the lawn: strips between the two shores
    for (let k = 1; k <= n; k++) { const a = mid[k - 1], b = mid[k], c = back[k] || back[back.length - 1], d = back[k - 1]; if (Math.abs(a.z - d.z) + Math.abs(b.z - c.z) < 0.1) continue; if (Math.abs(a.z - d.z) < 0.05) g.tri([a.x, y + 0.03, a.z], [b.x, y + 0.03, b.z], [c.x, y + 0.03, c.z], LAWN); else if (Math.abs(b.z - c.z) < 0.05) g.tri([a.x, y + 0.03, a.z], [b.x, y + 0.03, b.z], [d.x, y + 0.03, d.z], LAWN); else g.quad([a.x, y + 0.03, a.z], [b.x, y + 0.03, b.z], [c.x, y + 0.03, c.z], [d.x, y + 0.03, d.z], LAWN); }
    // Cross walks to the pavilion and a round of gravel about it.
    const w = 1.1; g.quad([J.x - w, y + 0.05, J.z + 15.4], [J.x + w, y + 0.05, J.z + 15.4], [J.x + w, y + 0.05, J.z - 15.4], [J.x - w, y + 0.05, J.z - 15.4], GRAVEL); g.quad([J.x - 40, y + 0.045, J.z + w], [J.x + 40, y + 0.045, J.z + w], [J.x + 40, y + 0.045, J.z - w], [J.x - 40, y + 0.045, J.z - w], GRAVEL);
    pie(g, J, 8, 0, TAU, 20, y + 0.055, GRAVEL);
    for (const q of [-1, 1]) for (const r of [-1, 1]) { const m = mat(LAYER.FLOWERS, q * r > 0 ? 0xf0c8ff : 0xffb4d4, 12), e = { x: J.x, z: J.z, ry: 0 }; const R = ring(e, 7.4, Math.PI * (q > 0 ? 0 : 1) + r * 0.24 + (r < 0 ? -0.95 : 0), Math.PI * (q > 0 ? 0 : 1) + r * 0.24 + (r < 0 ? 0 : 0.95), 5); flat(g, R, -1.3, 0, y + 0.16, y + 0.16, m); band(s, R, 0, y, y + 0.16, KERB); }
    yield;
    pavilion(s, J.x, y, J.z, low);
    yield;
    for (const f of LANDINGS) { const a = axes(s, f, 0), d = f.dir; sideFace(s, f, d > 0 ? [[-3, 0], [-3, 1.8], [0, 1.8]] : [[0, 1.8], [3, 1.8], [3, 0]], y); axes(g, f, 0).quad([Math.min(0, -3 * d), y, 1.8], [Math.max(0, -3 * d), y, 1.8], [Math.max(0, -3 * d), y, -0.6], [Math.min(0, -3 * d), y, -0.6], STEP); flight(a, 0, d * 6.2, y, -1.95, -0.3, 1.8, low ? 7 : 12, true); }
}
function pavilion(g, x, y, z, low) {
    const n = 8, side = low ? 8 : 16, ph = Math.PI / 8;
    g.cylinder(x, y, z, 5.4, 5.4, 0.16, 16, STEP); g.cylinder(x, y + 0.16, z, 4.9, 4.9, 0.16, 16, STEP);
    for (let k = 0; k < n; k++) { const a = (k + 0.5) * TAU / n, px = x + 4.1 * Math.sin(a), pz = z + 4.1 * Math.cos(a); g.box(px, y + 0.42, pz, 0.3, 0.12, 0.3, CREAM, a, 'frblt'); g.cylinder(px, y + 0.5, pz, 0.2, 0.17, 3.1, low ? 5 : 8, CREAM, false); g.box(px, y + 3.7, pz, 0.28, 0.12, 0.28, CREAM, a, 'frblu'); }
    g.cylinder(x, y + 3.8, z, 4.55, 4.55, 0.55, 16, CREAM, false, ph); g.cylinder(x, y + 3.8, z, 3.7, 4.55, 0.01, 16, CREAM, false, ph); g.cylinder(x, y + 4.35, z, 4.85, 4.95, 0.14, 16, COPE, true, ph);
    g.cylinder(x, y + 3.8, z, 0.05, 3.72, 0.02, 16, plain(0xdfe6e0), false, ph);   // the ceiling
    const D = [[4.8, 0], [4.15, 1.0], [3.3, 1.9], [2.1, 2.6], [0.75, 3.0]];
    for (let k = 1; k < D.length; k++) g.cylinder(x, y + 4.49 + D[k - 1][1], z, D[k - 1][0], D[k][0], D[k][1] - D[k - 1][1], side, COPPER, k === D.length - 1);
    g.cylinder(x, y + 7.45, z, 0.5, 0.45, 0.7, 8, CREAM, false); g.cylinder(x, y + 8.15, z, 0.62, 0, 0.7, 8, COPPER); g.cylinder(x, y + 8.8, z, 0.05, 0.02, 1, 4, STEEL);
    g.box(x, y + 3.5, z, 0.22, 0.26, 0.22, GLOW(0xffdba4)); g.box(x, y + 4.0, z, 0.02, 0.3, 0.02, IRON, 0, 'frbl');
}


// ---- boats. Local v along the keel, bow at +v; the hull is a loft through sections [v, half beam, sheer].
function hull(a, S, m, trim, deck, keel = -0.55) {
    for (let k = 1; k < S.length; k++) {
        const [v0, b0, y0] = S[k - 1], [v1, b1, y1] = S[k], n = 0.86;
        for (const [lo0, lo1, hi0, hi1, w0, w1, mm] of [[keel, keel, y0 - 0.2, y1 - 0.2, n, 0.985, m], [y0 - 0.2, y1 - 0.2, y0, y1, 0.985, 1.02, trim]]) {
            a.quad([b1 * w0, lo1, v1], [b0 * w0, lo0, v0], [b0 * w1, hi0, v0], [b1 * w1, hi1, v1], mm); a.quad([-b0 * w0, lo0, v0], [-b1 * w0, lo1, v1], [-b1 * w1, hi1, v1], [-b0 * w1, hi0, v0], mm);
        }
        a.quad([-b1, y1 - 0.06, v1], [b1, y1 - 0.06, v1], [b0, y0 - 0.06, v0], [-b0, y0 - 0.06, v0], deck);
    }
    const [v, b, y] = S[0]; a.quad([b * 0.86, keel, v], [-b * 0.86, keel, v], [-b, y, v], [b, y, v], m);
    const [u, c, z] = S[S.length - 1]; a.quad([-c, keel, u], [c, keel, u], [c * 1.02, z, u], [-c * 1.02, z, u], trim);   // the stem
}
const PAINT = { peniche: [0x24384a, 0x5a2a28, 0x2c4a3a], launch: [0x8a4f2c, 0xe9e4d8, 0x2f5f6f], sloop: [0xf1ede2, 0x2f5f8f, 0xb5483a], skiff: [0x3f7a72, 0xc8553d, 0xd9b04a], tjalk: [0x3a2f28, 0x2c4a5a], cafe: [0xefe6d2] };
const window = (a, u0, y0, y1, v, n, side) => { if (side === 'r') a.quad([u0, y0, v + n], [u0, y0, v], [u0, y1, v], [u0, y1, v + n], GLASS(), PANES(Math.round(v * 3) + 70)); else a.quad([-u0, y0, v], [-u0, y0, v + n], [-u0, y1, v + n], [-u0, y1, v], GLASS(), PANES(Math.round(v * 3) + 90)); };
export function boat(g, kind, x, z, ry, tone = 0, low = false) {
    const a = axes(g, { x, z, ry }, 0), [l, w, h] = HULL[kind], P = PAINT[kind] || [0xf4f1ea], m = plain(P[tone % P.length]), wood = mat(LAYER.PLANK, 0xb08a5c, 8), c = plain([0xf1e9d8, 0xe6d3b0, 0xdfe6e2][tone % 3]);
    if (kind === 'peniche' || kind === 'tjalk' || kind === 'cafe') {
        const S = [[-l, w * 0.62, h + 0.25], [-l + 1.4, w * 0.95, h + 0.05], [-l * 0.5, w, h], [l * 0.45, w, h], [l - 3, w * 0.93, h + 0.12], [l - 1.1, w * 0.6, h + 0.45], [l, 0.12, h + 0.75]];
        hull(a, S, m, plain(kind === 'cafe' ? 0x2f6f7a : 0xe6dcc6), wood);
        a.box(0, 0.12, -l - 0.05, w * 0.5, 0.12, 0.1, DARK, 'bt');
    }
    if (kind === 'peniche') {
        const y = h - 0.06, H = 1.5, v0 = -11, v1 = 7.6, b = 1.75;
        a.box(0, y + H / 2, (v0 + v1) / 2, b, H / 2, (v1 - v0) / 2, c); a.box(0, y + H + 0.05, (v0 + v1) / 2, b + 0.18, 0.06, (v1 - v0) / 2 + 0.2, plain(0x55606a), 'frbltu');
        for (let v = v0 + 1; v < v1 - 1.4; v += 2.6) for (const s of ['r', 'l']) window(a, b + 0.02, y + 0.55, y + 1.2, v, 1.5, s);
        a.box(0, y + 1.25, v0 - 1.7, 1.25, 1.25, 1.1, plain(P[tone % 3]), 'frblt'); a.box(0, y + 1.85, v0 - 1.7, 1.28, 0.36, 1.13, GLASS(0x88a0a8), 'frbl'); a.box(0, y + 2.56, v0 - 1.7, 1.45, 0.06, 1.35, c, 'frbltu');
        if (!low) { for (let k = 0; k < 7; k++) { const v = v0 + 1.4 + k * 2.5, s = k % 2 ? 0.8 : -0.8; a.box(s, y + H + 0.28, v, 0.32, 0.18, 0.6, mat(LAYER.PLANK, 0x8a6a48, 8)); a.box(s, y + H + 0.6, v, 0.28, 0.16, 0.54, k % 3 ? HEDGE : posy(k)); } a.cyl(0, h, l - 4.4, 0.07, 0.04, 5.2, 5, wood); a.bar([0, h + 5, l - 4.4], [0, h + 0.8, l - 0.6], 0.02, IRON); a.box(0, y + 0.4, l - 6.4, 0.5, 0.4, 0.5, CREAM); for (const v of [-9, -3, 3]) for (const s of [-1, 1]) a.cyl(s * (w + 0.12), 0.35, v, 0.16, 0.16, 0.6, 6, DARK); a.box(1.0, y + 2.75, v0 - 1.7, 0.09, 0.12, 0.09, WARM); }
    }
    if (kind === 'cafe') {
        const y = h - 0.06, S = [0xc8553d, 0xf4ede0];
        a.box(0, y + 1.1, -8.4, 1.9, 1.1, 1.6, plain(0x2f6f7a), 'frbl'); a.box(0, y + 2.26, -8.4, 2.1, 0.07, 1.8, CREAM, 'frbltu'); a.quad([-1.4, y + 1, -6.78], [1.4, y + 1, -6.78], [1.4, y + 1.9, -6.78], [-1.4, y + 1.9, -6.78], GLASS(), PANES(33));
        for (let k = 0; k < 10; k++) { const v = -6.2 + k * 1.3, t = plain(S[k % 2]); a.quad([0, y + 2.95, v + 1.3], [2.5, y + 2.45, v + 1.3], [2.5, y + 2.45, v], [0, y + 2.95, v], t); a.quad([-2.5, y + 2.45, v + 1.3], [0, y + 2.95, v + 1.3], [0, y + 2.95, v], [-2.5, y + 2.45, v], t); a.quad([2.5, y + 2.2, v + 1.3], [2.5, y + 2.2, v], [2.5, y + 2.45, v], [2.5, y + 2.45, v + 1.3], t); a.quad([-2.5, y + 2.2, v], [-2.5, y + 2.2, v + 1.3], [-2.5, y + 2.45, v + 1.3], [-2.5, y + 2.45, v], t); a.quad([0, y + 2.93, v], [2.5, y + 2.43, v], [2.5, y + 2.43, v + 1.3], [0, y + 2.93, v + 1.3], CREAM); a.quad([-2.5, y + 2.43, v], [0, y + 2.93, v], [0, y + 2.93, v + 1.3], [-2.5, y + 2.43, v + 1.3], CREAM); }
        for (const v of [-6, -1.8, 2.6, 6.7]) for (const s of [-1, 1]) a.box(s * 2.4, y + 1.22, v, 0.05, 1.22, 0.05, CREAM, 'frbl');
        for (let k = 0; k < 8; k++) for (const s of [-1, 1]) a.box(s * 2.46, y + 2.12, -5.4 + k * 1.6, 0.07, 0.09, 0.07, WARM, 'frblu');
        if (!low) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const v = -4.6 + k * 2.4; a.cyl(s * 1.2, y, v, 0.05, 0.05, 0.7, 5, IRON, false); a.cyl(s * 1.2, y + 0.7, v, 0.45, 0.45, 0.05, 8, WHITE); for (const q of [-0.75, 0.75]) a.box(s * 1.2, y + 0.22, v + q, 0.2, 0.22, 0.18, wood); }
    }
    if (kind === 'tjalk') {
        const y = h - 0.06; a.box(0, y + 0.55, -3.4, 1.5, 0.55, 3.4, c); a.box(0, y + 1.14, -3.4, 1.62, 0.05, 3.5, wood, 'frbltu'); for (const v of [-5.6, -3.6, -1.8]) for (const s of ['r', 'l']) window(a, 1.52, y + 0.35, y + 0.8, v, 0.9, s);
        a.box(0, y + 0.3, 3.4, 1.3, 0.3, 2.2, mat(LAYER.PLANK, 0x8a6a48, 10)); a.cyl(0, h, 1.0, 0.13, 0.07, 10.5, 6, wood); a.bar([0, y + 1.7, 0.8], [0, y + 2.1, -6.8], 0.08, wood); a.bar([0, y + 1.98, 0.6], [0, y + 2.38, -6.6], 0.2, plain(tone ? 0xe6dcc6 : 0x9c4a34));
        a.bar([0, h + 10.2, 1], [0, h + 0.8, l - 0.4], 0.018, IRON); for (const s of [-1, 1]) { a.bar([0, h + 10, 1], [s * 2.1, h, -0.4], 0.018, IRON); a.box(s * (w + 0.08), 0.75, -0.8, 0.06, 0.55, 1.2, wood, 'frblt'); }
        a.box(0, h + 0.5, -l + 0.4, 0.05, 0.7, 0.5, plain(0x2c4a5a)); a.box(0, h + 10.75, 0.75, 0.01, 0.16, 0.34, plain(0xc8553d), 'frbltu');
    }
    if (kind === 'launch') {
        hull(a, [[-l, w * 0.86, h - 0.08], [-l * 0.3, w, h - 0.05], [l * 0.25, w * 0.96, h + 0.05], [l * 0.7, w * 0.6, h + 0.2], [l, 0.06, h + 0.34]], m, tone ? CREAM : wood, wood, -0.4);
        a.box(0, h + 0.05, -1.2, w * 0.72, 0.14, 1.9, CREAM); for (const v of [-2.4, -0.9]) { a.box(0, h + 0.32, v, w * 0.62, 0.12, 0.28, plain(0xb5483a)); a.box(0, h + 0.58, v - 0.3, w * 0.62, 0.22, 0.06, plain(0xb5483a)); }
        a.quad([-w * 0.8, h + 0.05, 1.3], [w * 0.8, h + 0.05, 1.3], [w * 0.6, h + 0.62, 0.8], [-w * 0.6, h + 0.62, 0.8], GLASS(0xa8c4cc), PANES(12)); a.quad([w * 0.8, h + 0.05, 1.28], [-w * 0.8, h + 0.05, 1.28], [-w * 0.6, h + 0.62, 0.78], [w * 0.6, h + 0.62, 0.78], GLASS(0xa8c4cc), PANES(13));
    }
    if (kind === 'sloop') {
        hull(a, [[-l, w * 0.72, h], [-l * 0.3, w, h - 0.05], [l * 0.3, w * 0.86, h + 0.05], [l * 0.75, w * 0.42, h + 0.16], [l, 0.05, h + 0.26]], m, tone === 0 ? plain(0x2f5f8f) : CREAM, wood, -0.4);
        a.box(0, h + 0.18, 0.7, w * 0.56, 0.24, 1.0, CREAM); a.cyl(0, h, 0.5, 0.06, 0.035, 7.2, 5, STEEL); a.bar([0, h + 0.95, 0.4], [0, h + 0.95, -3.1], 0.05, STEEL); a.bar([0, h + 1.12, 0.3], [0, h + 1.12, -2.9], 0.14, plain([0x2f5f8f, 0xf4f1ea, 0xc8553d][tone % 3]));
        if (!low) { a.bar([0, h + 7, 0.5], [0, h + 0.3, l - 0.1], 0.012, STEEL); a.bar([0, h + 7, 0.5], [0, h + 0.1, -l + 0.1], 0.012, STEEL); for (const s of [-1, 1]) a.bar([0, h + 6, 0.5], [s * w * 0.9, h, 0.2], 0.012, STEEL); }
    }
    if (kind === 'skiff') {
        hull(a, [[-l, w * 0.7, h + 0.05], [-l * 0.2, w, h], [l * 0.5, w * 0.72, h + 0.06], [l, 0.05, h + 0.2]], m, CREAM, plain(0x6b5238), -0.25);
        for (const v of [-1.1, 0.1, 1.0]) a.box(0, h + 0.06, v, w * (v > 0.5 ? 0.55 : 0.85), 0.025, 0.14, wood, 'frblt'); for (const s of [-1, 1]) a.bar([s * 0.3, h + 0.12, -1.5], [s * 0.42, h + 0.12, 1.1], 0.03, wood);
    }
    if (kind === 'tour') {
        const S = [[-l, w * 0.8, h + 0.1], [-l + 1.2, w * 0.97, h], [-l * 0.4, w, h], [l * 0.5, w, h], [l - 3.4, w * 0.85, h + 0.08], [l - 1.2, w * 0.45, h + 0.28], [l, 0.08, h + 0.5]], y = h - 0.06, B1 = 2.25, roof = y + 1.95;
        hull(a, S, plain(0xf4f1ea), plain(0x1f5f7a), wood);
        // A long glass saloon with a rounded roof, an open deck at the stern.
        const v0 = -8.4, v1 = 9.2, n = 11, d = (v1 - v0) / n;
        for (let k = 0; k < n; k++) { const v = v0 + k * d; for (const s of [1, -1]) { const A = [s * B1, y + 0.45, v], C = [s * B1, y + 0.45, v + d], D = [s * (B1 - 0.35), roof, v + d], E = [s * (B1 - 0.35), roof, v]; if (s > 0) a.quad(C, A, E, D, GLASS(0x4f7480), PANES(k + 200)); else a.quad(A, C, D, E, GLASS(0x4f7480), PANES(k + 240)); const F = [s * (B1 + 0.03), y + 0.42, v - 0.09], H = [s * (B1 + 0.03), y + 0.42, v + 0.09], I = [s * (B1 - 0.32), roof, v + 0.09], J = [s * (B1 - 0.32), roof, v - 0.09]; if (s > 0) a.quad(H, F, J, I, WHITE); else a.quad(F, H, I, J, WHITE); }
            a.quad([0, roof + 0.32, v + d], [B1 - 0.35, roof, v + d], [B1 - 0.35, roof, v], [0, roof + 0.32, v], k % 2 ? plain(0xdfe6e2) : GLASS(0xa8c4cc)); a.quad([-B1 + 0.35, roof, v + d], [0, roof + 0.32, v + d], [0, roof + 0.32, v], [-B1 + 0.35, roof, v], k % 2 ? plain(0xdfe6e2) : GLASS(0xa8c4cc)); }
        for (const s of [1, -1]) { a.box(s * B1, y + 0.22, (v0 + v1) / 2, 0.04, 0.24, (v1 - v0) / 2, WHITE, 'frblt'); }
        a.quad([-B1, y, v1], [B1, y, v1], [B1 - 0.35, roof, v1 - 0.3], [-B1 + 0.35, roof, v1 - 0.3], GLASS(0x4f7480), PANES(222)); a.quad([B1, y, v0], [-B1, y, v0], [-B1 + 0.35, roof, v0], [B1 - 0.35, roof, v0], GLASS(0x4f7480), PANES(223));
        g.tri(a.P(-B1 + 0.35, roof, v1 - 0.3), a.P(B1 - 0.35, roof, v1 - 0.3), a.P(0, roof + 0.32, v1 - 0.3), WHITE); a.box(0, roof + 0.5, 6.6, 0.8, 0.3, 0.9, WHITE);
        for (let k = 0; k < 10; k++) for (const s of [-1, 1]) a.box(s * (B1 - 0.32), roof + 0.06, v0 + 0.8 + k * 1.78, 0.08, 0.05, 0.08, WARM, 'frblt');
        for (const v of [-13.4, -11.8, -10.2]) for (const s of [-1, 1]) { a.box(s * 1.2, y + 0.42, v, 0.7, 0.05, 0.22, wood); a.box(s * 1.2, y + 0.7, v - 0.22, 0.7, 0.2, 0.04, wood); }
        a.cyl(0, y + 0.2, -l + 0.6, 0.04, 0.03, 2.2, 4, STEEL); a.box(0, y + 2.1, -l + 0.15, 0.01, 0.26, 0.42, plain(0x2f6f8f), 'frbltu');
    }
}

// ---- the tour boats
// Solid parts of a tour boat: hull and saloon as [half width, bottom, top, from, to] along the boat.
const TOUR = { speed: 2.4, stop: 18, hull: [2.7, -0.6, 1, -14.4, 13.4], saloon: [2.25, 1, 2.95, -8.4, 9.2] };
// Position on the closed loop at a distance s, with rounded corners.
function track(points) {
    const P = [], n = points.length;
    for (let i = 0; i < n; i++) {
        const [a, b, c, d] = [-1, 0, 1, 2].map(k => points[(i + k + n) % n]);
        for (let k = 0; k < 12; k++) { const t = k / 12, u = t * t, v = u * t; P.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); }
    }
    const S = new Float32Array(P.length + 1);
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; S[i + 1] = S[i] + Math.hypot(q[0] - p[0], q[1] - p[1]); });
    const length = S[P.length];
    return { length, at(s, out) {
        s = (s % length + length) % length;
        let lo = 0, hi = P.length;
        while (hi - lo > 1) { const m = lo + hi >> 1; if (S[m] <= s) lo = m; else hi = m; }
        const a = P[lo], b = P[(lo + 1) % P.length], t = (s - S[lo]) / (S[lo + 1] - S[lo]);
        out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t;
        return out;
    } };
}

// Their hulls are static bodies that are moved by hand (no velocity, so they
// cannot push) and they wait while the player or a car is near the bow or alongside.
export function installFleet({ CANNON: C, physicsWorld, material }) {
    const way = track(LOOP), q = new C.Vec3(0, 1, 0), p = { x: 0, z: 0 }, f = { x: 0, z: 0 };
    const boats = [0, 0.5].map(k => ({ s: way.length * k, x: 0, z: 0, ry: 0, bob: 0, way: 1, body: null }));
    let t = 0, last = NaN;
    const place = b => {
        way.at(b.s, p); way.at(b.s + 7, f);
        b.x = (p.x + f.x) / 2; b.z = (p.z + f.z) / 2; b.ry = Math.atan2(f.x - p.x, f.z - p.z);
        b.bob = 0.035 * Math.sin(t * 0.9 + b.s * 0.01);
        if (b.body) { b.body.position.set(b.x, 0, b.z); b.body.quaternion.setFromAxisAngle(q, b.ry); b.body.interpolatedPosition.copy(b.body.position); b.body.previousPosition.copy(b.body.position); b.body.aabbNeedsUpdate = true; }
    };
    boats.forEach(place);
    // Metres from a point to the hull's outline.
    const gap = (b, x, z) => { const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - TOUR.hull[0]), Math.max(0, Math.abs(dx * s + dz * c) + TOUR.hull[3])); };
    return {
        boats, length: way.length, gap,
        update(x, z, u, v) {
            const now = performance.now(), dt = last === last ? Math.min((now - last) / 1000, 0.1) : 0;
            last = now; t += dt;
            for (let i = 0; i < 2; i++) {
                const b = boats[i], wait = Math.min(gap(b, x, z), gap(b, u, v)) < TOUR.stop;
                b.way += ((wait ? 0 : 1) - b.way) * Math.min(1, dt * (wait ? 2.2 : 0.4));
                if (b.way < 0.01 && wait) b.way = 0;
                b.s += TOUR.speed * b.way * dt;
                const d = Math.min(Math.hypot(b.x - x, b.z - z), Math.hypot(b.x - u, b.z - v));
                if (d < 90 && !b.body) {
                    b.body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined });
                    for (const [w, y0, y1, v0, v1] of [TOUR.hull, TOUR.saloon]) b.body.addShape(new C.Box(new C.Vec3(w, (y1 - y0) / 2, (v1 - v0) / 2)), new C.Vec3(0, (y0 + y1) / 2, (v0 + v1) / 2));
                    physicsWorld.addBody(b.body);
                } else if (d > 120 && b.body) { physicsWorld.removeBody(b.body); b.body = null; }
                place(b);
            }
        },
        // Deck of a boat below (x, z), or null: nobody falls through a hull.
        floorAt(x, z, yRef) {
            if (!(yRef > 0.7) || z < 380 || z > 540) return null;
            for (let i = 0; i < 2; i++) {
                const b = boats[i]; if (!b.body) continue;
                const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z, u = Math.abs(dx * c - dz * s), v = dx * s + dz * c, { hull: H, saloon: S } = TOUR;
                if (u < S[0] && v > S[3] && v < S[4] && yRef > S[2] - 0.3) return S[2];
                if (u < H[0] && v > H[3] && v < H[4]) return H[2];
            }
            return null;
        },
        dispose() { for (const b of boats) if (b.body) { physicsWorld.removeBody(b.body); b.body = null; } }
    };
}
