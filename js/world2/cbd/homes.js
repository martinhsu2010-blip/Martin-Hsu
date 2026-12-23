// T-032 L3a-3: buildings made of wings (outskirts.js); since L3a-4 only the church, the rest are ordinary city buildings.
// Each ground tier is a wing with its own wall, storeys and roof. The same function draws the silhouette
// (far) and the walls; details (doors, clock, windows between the buttresses) are separate.
import { LAYER, within } from './plan.js';
import { TILE, GLOW, STONE, DARK, STEEL, WHITE, SHINGLE, mat, plain, lin, hipRoof, slope, board } from './geometry.js';

// Is this wall run covered by another wing at least as high?
function covered(b, t, r) {
    return b.tiers.some(o => o !== t && o.y0 <= t.y0 && o.y1 >= t.y1 - 0.4 && [0.08, 0.5, 0.92].every(k => within(o.runs, r.a[0] + r.u[0] * r.len * k + r.n[0] * 0.2, r.a[1] + r.u[1] * r.len * k + r.n[1] * 0.2)));
}
export function homeShell(g, b, base, far = false) {
    const roofs = b.roof, foot = mat(LAYER.GRANITE, 0x8d8a84, 30);
    b.tiers.forEach(t => {
        const [layer, hex] = t.wall || b.wall, blank = mat(layer, hex, TILE[layer]), c = lin(hex), [x0, x1, z0, z1] = t.rect, y = base + t.y1, street = !t.y0, low = street ? (far ? -0.05 : 0.3) : t.y0, n = t.floors, bay = t.bay ?? b.bay;
        const wall = { l: LAYER.WIN + bay % 3, k: 2, t: 0, p: 26, c };
        for (const r of t.runs) {
            if (covered(b, t, r)) continue;
            const P = (s, h) => [r.a[0] + r.u[0] * s, base + h, r.a[1] + r.u[1] * s], v = t.y0 ? 4 : 0;
            if (t.blank || !r.bays) g.quad(P(0, low), P(r.len, low), P(r.len, t.y1), P(0, t.y1), blank);
            else g.quad(P(0, low), P(r.len, low), P(r.len, t.y1), P(0, t.y1), wall, [[r.cell, v + (far && street ? -0.1 : 0)], [r.cell + r.bays, v + (far && street ? -0.1 : 0)], [r.cell + r.bays, v + n], [r.cell, v + n]]);
            if (far) continue;
            const B = (s, h, hx, hy, hz, m, faces) => { const p = P(s, h); g.box(p[0], p[1], p[2], hx, hy, hz, m, r.ry, faces); };
            if (street) B(r.len / 2, -0.15, r.len / 2 + 0.06, 0.45, 0.06, foot, 'ft');
        }
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, rise = t.rise || 2.4, over = far ? 0.35 : 0.45;
        if (t.roof === 'hip') hipRoof(g, t.rect, y + 0.05, over, rise, roofs);
        else if (t.roof === 'spire') { const m = SHINGLE(roofs), h = Math.min(w, d) / 2; g.box(cx, y + 0.23, cz, h * 1.1, 0.25, h * 1.1, STONE, 0, 'frbltu'); g.cylinder(cx, y + 0.44, cz, h * 1.08, 0, rise, 8, m, true, Math.PI / 8); g.cylinder(cx, y + rise, cz, 0.1, 0.05, 2, 5, STEEL); if (!far) { g.box(cx, y + rise + 1.7, cz, 0.5, 0.06, 0.06, STEEL, 0, 'frbltu'); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.cylinder(cx + i * h * 0.9, y + 0.4, cz + j * h * 0.9, 0.45, 0, 2.4, 4, STONE, true, Math.PI / 4); } }
        else if (t.roof === 'gable') gable(g, t, y, rise, SHINGLE(roofs), blank, far);
    });
}
function gable(g, t, y, rise, m, wall, far) {
    const [x0, x1, z0, z1] = t.rect, o = 0.45, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = t.ridge === 'x', k = X ? (z1 - z0) / 2 : (x1 - x0) / 2, top = y + rise, low = y - rise * o / k;
    if (X) { slope(g, [x0 - o, low, z1 + o], [x1 + o, low, z1 + o], [x1 + o, top, cz], [x0 - o, top, cz], m); slope(g, [x1 + o, low, z0 - o], [x0 - o, low, z0 - o], [x0 - o, top, cz], [x1 + o, top, cz], m); g.tri([x1, y, z1], [x1, y, z0], [x1, top - 0.05, cz], wall); g.tri([x0, y, z0], [x0, y, z1], [x0, top - 0.05, cz], wall); if (!far) for (const e of [x0 - o, x1 + o]) for (const q of [-1, 1]) board(g, [e, low, cz + q * (k + o)], [e, top, cz], WHITE); }
    else { slope(g, [x1 + o, low, z1 + o], [x1 + o, low, z0 - o], [cx, top, z0 - o], [cx, top, z1 + o], m); slope(g, [x0 - o, low, z0 - o], [x0 - o, low, z1 + o], [cx, top, z1 + o], [cx, top, z0 - o], m); g.tri([x0, y, z1], [x1, y, z1], [cx, top - 0.05, z1], wall); g.tri([x1, y, z0], [x0, y, z0], [cx, top - 0.05, z0], wall); if (!far) for (const e of [z0 - o, z1 + o]) for (const q of [-1, 1]) board(g, [cx + q * (k + o), low, e], [cx, top, e], WHITE); }
}

export function homeDetail(g, b, base) {
    const trim = plain(b.trim), WIDE = 0.95, TALL = 1.6, at = (e, u, off) => [e[0] + Math.cos(e[2]) * u + Math.sin(e[2]) * off, e[1] - Math.sin(e[2]) * u + Math.cos(e[2]) * off], e = [b.entrance.x, b.entrance.z, b.entrance.ry];
    const put = (u, y, off, hx, hy, hz, m, faces = 'frblt') => { const [x, z] = at(e, u, off); g.box(x, base + y, z, hx, hy, hz, m, e[2], faces); };
    put(0, 0.3 + TALL, 0.03, WIDE + 0.25, TALL + 0.12, 0.05, trim, 'frlt'); put(0, 0.3 + TALL, 0.09, WIDE, TALL, 0.02, plain(b.door), 'frlt'); put(WIDE - 0.14, 1.3, 0.13, 0.03, 0.06, 0.03, STEEL);
    put(0, 0.15, 0.7, WIDE + 0.7, 0.15, 0.7, STONE, 'frlt'); put(0, 0.075, 1.55, WIDE + 0.4, 0.075, 0.17, STONE, 'frlt');
    put(WIDE + 0.45, 2.1, 0.12, 0.09, 0.16, 0.09, GLOW(0xffd9a0), 'frltu');
    if (b.clock) { const [x, z, ry, h] = b.clock, e = [x, z, ry]; const p = at(e, 0, 0); const q = 12, face = plain(0xf6f3ea); for (let k = 0; k < q; k++) { const A = i => { const a = i / q * Math.PI * 2, [u, w] = at(e, 1.05 * Math.sin(a), 0.1); return [u, base + h + 1.05 * Math.cos(a), w]; }; const [cx, cz] = at(e, 0, 0.1); g.tri([cx, base + h, cz], A(k + 1), A(k), GLOW(0xfff2cf)); } const bar = (u, y, hx, hy) => { const [a, c] = at(e, u, 0.12); g.box(a, base + h + y, c, hx, hy, 0.03, DARK, ry, 'frltu'); }; bar(0, 0.35, 0.05, 0.38); bar(0.24, 0.04, 0.27, 0.05); g.box(p[0], base + h, p[1], 1.2, 1.2, 0.06, face, ry, 'frltu'); }
    b.tiers.forEach(t => {
        const P = (r, s, off) => [r.a[0] + r.u[0] * s + r.n[0] * off, r.a[1] + r.u[1] * s + r.n[1] * off];
        // Tall coloured windows between buttresses.
        if (t.lancets) for (const r of t.runs) { if (covered(b, t, r)) continue; const n = Math.max(1, Math.floor(r.len / 3.4)); for (let k = 0; k < n; k++) { const s = r.len * (k + 0.5) / n, [x, z] = P(r, s, 0.03); if (b.tiers.some(o => o !== t && !o.y0 && within(o.runs, ...P(r, s, 0.6), -0.7))) continue; g.box(x, base + 4, z, 0.62, 2.2, 0.05, STONE, r.ry, 'frlt'); for (let q = 0; q < 3; q++) { const [u, w] = P(r, s, 0.06); g.box(u, base + 2.6 + q * 1.3, w, 0.42, 0.6, 0.04, GLOW([0x4f7fd0, 0xe0a040, 0xc04a58][(q + k) % 3]), r.ry, 'f'); } if (k) { const [u, w] = P(r, r.len * k / n, 0.3); g.box(u, base + 2.9, w, 0.3, 2.9, 0.34, mat(LAYER.ASHLAR, 0xbdb39e, 36), r.ry, 'frlt'); } } }
    });
}
