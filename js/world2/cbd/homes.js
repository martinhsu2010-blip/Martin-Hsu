// T-032 L3a-3: buildings made of wings (outskirts.js): villas, terraces, apartment houses, school, church.
// Each ground tier is a wing with its own wall, storeys and roof. The same function draws the silhouette
// (far) and the walls; details (doors, porticoes, balconies, chimneys, windows of the church) are separate.
import { CBD, LAYER, within } from './plan.js';
import { TILE, GLOW, STONE, DARK, STEEL, WHITE, SHINGLE, mat, plain, lin, hipRoof, slope, board, part } from './geometry.js';

// Is this wall run covered by another wing at least as high?
function covered(b, t, r) {
    return b.tiers.some(o => o !== t && o.y0 <= t.y0 && o.y1 >= t.y1 - 0.4 && [0.08, 0.5, 0.92].every(k => within(o.runs, r.a[0] + r.u[0] * r.len * k + r.n[0] * 0.2, r.a[1] + r.u[1] * r.len * k + r.n[1] * 0.2)));
}
export function homeShell(g, b, base, far = false) {
    const roofs = b.roof, foot = mat(LAYER.GRANITE, 0x8d8a84, 30);
    b.tiers.forEach((t, ti) => {
        const [layer, hex] = t.wall || b.wall, blank = mat(layer, hex, TILE[layer]), c = lin(hex), [x0, x1, z0, z1] = t.rect, y = base + t.y1, street = !t.y0, low = street ? (far ? -0.05 : 0.3) : t.y0, n = t.floors, bay = t.bay ?? b.bay;
        const wall = t.glass ? { l: LAYER.CURTAIN, k: 2, t: 0, p: 90, c: lin(0xc4d8de) } : { l: LAYER.WIN + bay % 3, k: 2, t: 0, p: 26, c };
        for (const r of t.runs) {
            if (covered(b, t, r)) continue;
            const P = (s, h) => [r.a[0] + r.u[0] * s, base + h, r.a[1] + r.u[1] * s], v = t.y0 ? 4 : 0;
            if (t.blank || !r.bays || t.disc && r.len < 1) g.quad(P(0, low), P(r.len, low), P(r.len, t.y1), P(0, t.y1), blank);
            else if (t.glass) { const m = r.len > 5 ? Math.round(r.len / 3) : 1, q = far || t.y0 ? 0 : 0; g.quad(P(0, low), P(r.len, low), P(r.len, t.y1 - 0.5), P(0, t.y1 - 0.5), wall, [[r.cell, v + q], [r.cell + m, v + q], [r.cell + m, v + n], [r.cell, v + n]]); g.quad(P(0, t.y1 - 0.5), P(r.len, t.y1 - 0.5), P(r.len, t.y1), P(0, t.y1), blank); }
            else g.quad(P(0, low), P(r.len, low), P(r.len, t.y1), P(0, t.y1), wall, [[r.cell, v + (far && street ? -0.1 : 0)], [r.cell + r.bays, v + (far && street ? -0.1 : 0)], [r.cell + r.bays, v + n], [r.cell, v + n]]);
            if (far) continue;
            const B = (s, h, hx, hy, hz, m, faces) => { const p = P(s, h); g.box(p[0], p[1], p[2], hx, hy, hz, m, r.ry, faces); };
            if (street) B(r.len / 2, -0.15, r.len / 2 + 0.06, 0.45, 0.06, foot, 'ft');
            // Modern houses: solid corners between the glass; terraces: a cornice and pilasters on the party lines.
            if (t.glass) for (const s of [0.35, r.len - 0.35]) B(s, (low + t.y1) / 2, 0.36, (t.y1 - low) / 2, 0.08, blank, 'frl');
            if (t.cornice) { B(r.len / 2, t.y1 + 0.32, r.len / 2 + 0.2, 0.32, 0.26, plain(b.trim), 'frltu'); B(r.len / 2, 3.5, r.len / 2 + 0.04, 0.09, 0.08, plain(b.trim), 'frltu'); for (const s of [0.12, r.len - 0.12]) B(s, t.y1 / 2, 0.13, t.y1 / 2, 0.07, blank, 'frl'); }
        }
        if (t.over) g.deck(t.poly.slice().reverse(), base + t.y0, STEEL);
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, rise = t.rise || 2.4, over = far ? 0.35 : 0.45;
        if (t.roof === 'hip') hipRoof(g, t.rect, y + 0.05, over, rise, roofs);
        else if (t.roof === 'slab') { g.box(cx, y + 0.12, cz, w / 2 + 0.55, 0.14, d / 2 + 0.55, plain(t.glass ? 0xfafaf6 : b.trim), 0, 'frblu'); g.deck([[x0 - 0.55, z1 + 0.55], [x1 + 0.55, z1 + 0.55], [x1 + 0.55, z0 - 0.55], [x0 - 0.55, z0 - 0.55]], y + 0.26, mat(LAYER.GRAVEL, 0xc9c5bb, 40)); }
        else if (t.roof === 'flat') { g.deck(t.poly, y + 0.03, mat(LAYER.GRAVEL, 0xb9b4aa, 40)); if (!far) for (const r of t.runs) { const p = [(r.a[0] + r.b[0]) / 2 - r.n[0] * 0.1, (r.a[1] + r.b[1]) / 2 - r.n[1] * 0.1]; g.box(p[0], y + 0.32, p[1], r.len / 2, 0.32, 0.1, blank, r.ry, 'frblt'); } }
        else if (t.roof === 'spire') { const m = SHINGLE(roofs), h = Math.min(w, d) / 2; g.box(cx, y + 0.23, cz, h * 1.1, 0.25, h * 1.1, STONE, 0, 'frbltu'); g.cylinder(cx, y + 0.44, cz, h * 1.08, 0, rise, 8, m, true, Math.PI / 8); g.cylinder(cx, y + rise, cz, 0.1, 0.05, 2, 5, STEEL); if (!far) { g.box(cx, y + rise + 1.7, cz, 0.5, 0.06, 0.06, STEEL, 0, 'frbltu'); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.cylinder(cx + i * h * 0.9, y + 0.4, cz + j * h * 0.9, 0.45, 0, 2.4, 4, STONE, true, Math.PI / 4); } }
        else if (t.roof === 'cone') { g.cylinder(cx, y - 0.05, cz, w / 2, w / 2 + 0.4, 0.15, 12, plain(b.trim), false); g.cylinder(cx, y + 0.1, cz, w / 2 + 0.4, 0, rise, 12, SHINGLE(roofs)); g.cylinder(cx, y + rise - 0.15, cz, 0.06, 0.03, 1.2, 4, STEEL); }
        else if (t.roof === 'gable') gable(g, t, y, rise, SHINGLE(roofs), blank, far);
    });
}
function gable(g, t, y, rise, m, wall, far) {
    const [x0, x1, z0, z1] = t.rect, o = 0.45, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = t.ridge === 'x', k = X ? (z1 - z0) / 2 : (x1 - x0) / 2, top = y + rise, low = y - rise * o / k;
    if (X) { slope(g, [x0 - o, low, z1 + o], [x1 + o, low, z1 + o], [x1 + o, top, cz], [x0 - o, top, cz], m); slope(g, [x1 + o, low, z0 - o], [x0 - o, low, z0 - o], [x0 - o, top, cz], [x1 + o, top, cz], m); g.tri([x1, y, z1], [x1, y, z0], [x1, top - 0.05, cz], wall); g.tri([x0, y, z0], [x0, y, z1], [x0, top - 0.05, cz], wall); if (!far) for (const e of [x0 - o, x1 + o]) for (const q of [-1, 1]) board(g, [e, low, cz + q * (k + o)], [e, top, cz], WHITE); }
    else { slope(g, [x1 + o, low, z1 + o], [x1 + o, low, z0 - o], [cx, top, z0 - o], [cx, top, z1 + o], m); slope(g, [x0 - o, low, z0 - o], [x0 - o, low, z1 + o], [cx, top, z1 + o], [cx, top, z0 - o], m); g.tri([x0, y, z1], [x1, y, z1], [cx, top - 0.05, z1], wall); g.tri([x1, y, z0], [x0, y, z0], [cx, top - 0.05, z0], wall); if (!far) for (const e of [z0 - o, z1 + o]) for (const q of [-1, 1]) board(g, [cx + q * (k + o), low, e], [cx, top, e], WHITE); }
}

export function homeDetail(g, b, base) {
    const trim = plain(b.trim), at = (e, u, off) => [e[0] + Math.cos(e[2]) * u + Math.sin(e[2]) * off, e[1] - Math.sin(e[2]) * u + Math.cos(e[2]) * off], en = b.entrance;
    const doors = b.doors || [b.door2 || [en.x, en.z, en.ry]];
    for (const e of doors) {
        const put = (u, y, off, hx, hy, hz, m, faces = 'frblt') => { const [x, z] = at(e, u, off); g.box(x, base + y, z, hx, hy, hz, m, e[2], faces); }, col = (u, off, r, y0, y1) => { const [x, z] = at(e, u, off); g.cylinder(x, base + y0, z, r, r * 0.85, y1 - y0, 8, trim, false); };
        const wide = b.style === 'lobby' || b.style === 'portico' || b.style === 'church' ? 0.95 : 0.55, tall = b.style === 'church' ? 1.6 : 1.1;
        put(0, 0.3 + tall, 0.03, wide + 0.25, tall + 0.12, 0.05, trim, 'frlt'); put(0, 0.3 + tall, 0.09, wide, tall, 0.02, plain(e[3] || b.door), 'frlt'); put(wide - 0.14, 1.3, 0.13, 0.03, 0.06, 0.03, STEEL);
        if (b.style === 'stoop') { for (let k = 0; k < 3; k++) put(0, 0.05 + k * 0.05, 1.1 - k * 0.3, 0.9, 0.05 + k * 0.05, 0.3 + 0.05 * k, STONE, 'frlt'); put(0, 0.15, 0.3, 0.9, 0.15, 0.3, STONE, 'frlt'); put(0, 2.75, 0.35, 0.95, 0.1, 0.35, trim, 'frltu'); for (const s of [-1, 1]) put(s * 0.98, 0.45, 0.75, 0.05, 0.45, 0.65, DARK, 'frblt'); put(0.72, 2.2, 0.12, 0.08, 0.13, 0.08, GLOW(0xffd9a0), 'frltu'); continue; }
        put(0, 0.15, 0.7, wide + 0.7, 0.15, 0.7, STONE, 'frlt'); put(0, 0.075, 1.55, wide + 0.4, 0.075, 0.17, STONE, 'frlt');
        if (b.style === 'portico') { for (const u of [-2.9, -1.4, 1.4, 2.9]) { col(u, 1.7, 0.26, 0.28, 6.1); put(u, 0.32, 1.7, 0.34, 0.06, 0.34, trim); } put(0, 0.15, 1.3, 3.4, 0.15, 1.1, STONE, 'frlt'); put(0, 6.25, 1, 3.3, 0.2, 1.05, trim, 'frltu'); const y = base + 6.45, L = at(e, -3.4, 2.1), R = at(e, 3.4, 2.1), T = at(e, 0, 2.1), l = at(e, -3.4, -0.1), r = at(e, 3.4, -0.1), q = at(e, 0, -0.1), v = (p, h) => [p[0], y + h, p[1]]; g.tri(v(L, 0), v(R, 0), v(T, 1.6), trim); g.quad(v(l, 0), v(L, 0), v(T, 1.6), v(q, 1.6), trim); g.quad(v(R, 0), v(r, 0), v(q, 1.6), v(T, 1.6), trim); }
        else if (b.style === 'arch') { for (const u of [-1.5, 1.5]) col(u, 1.2, 0.2, 0.28, 3); put(0, 3.1, 0.75, 1.9, 0.14, 0.75, trim, 'frbltu'); for (const u of [-1.8, 1.8]) put(u, 3.55, 1.4, 0.08, 0.32, 0.08, trim); put(0, 3.8, 1.4, 1.9, 0.05, 0.06, trim, 'frbltu'); for (const u of [-1.2, -0.6, 0, 0.6, 1.2]) put(u, 3.5, 1.4, 0.05, 0.27, 0.05, trim, 'frbl'); }
        else if (b.style === 'timber' || b.style === 'lobby') { for (const u of [-1.4, 1.4]) put(u, 1.55, 1.25, 0.09, 1.3, 0.09, b.style === 'lobby' ? STEEL : plain(0x4a3424), 'frbl'); put(0, 2.92, 0.75, 1.75, 0.09, 0.8, b.style === 'lobby' ? STEEL : plain(b.roof), 'frbltu'); }
        else if (b.style === 'plain') put(0, 2.9, 0.8, 1.6, 0.07, 0.8, trim, 'frbltu');
        put(wide + 0.45, 2.1, 0.12, 0.09, 0.16, 0.09, GLOW(0xffd9a0), 'frltu');
    }
    if (b.clock) { const [x, z, ry, h] = b.clock, e = [x, z, ry]; const p = at(e, 0, 0); const q = 12, face = plain(0xf6f3ea); for (let k = 0; k < q; k++) { const A = i => { const a = i / q * Math.PI * 2, [u, w] = at(e, 1.05 * Math.sin(a), 0.1); return [u, base + h + 1.05 * Math.cos(a), w]; }; const [cx, cz] = at(e, 0, 0.1); g.tri([cx, base + h, cz], A(k + 1), A(k), GLOW(0xfff2cf)); } const bar = (u, y, hx, hy) => { const [a, c] = at(e, u, 0.12); g.box(a, base + h + y, c, hx, hy, 0.03, DARK, ry, 'frltu'); }; bar(0, 0.35, 0.05, 0.38); bar(0.24, 0.04, 0.27, 0.05); g.box(p[0], base + h, p[1], 1.2, 1.2, 0.06, face, ry, 'frltu'); }
    b.tiers.forEach(t => {
        const run = side => t.runs.filter(r => side === undefined || r.side === side), P = (r, s, off) => [r.a[0] + r.u[0] * s + r.n[0] * off, r.a[1] + r.u[1] * s + r.n[1] * off];
        if (t.garage) { const r = run(b.front)[0], n = r.len > 6 ? 2 : 1; for (let k = 0; k < n; k++) { const [x, z] = P(r, r.len * (k + 0.5) / n, 0.04); g.box(x, base + 1.4, z, 1.35, 1.12, 0.05, trim, r.ry, 'frlt'); const [p, q] = P(r, r.len * (k + 0.5) / n, 0.08); g.box(p, base + 1.36, q, 1.22, 1.05, 0.04, mat(LAYER.LOUVRE, 0xe6e4dc, 20), r.ry, 'frlt'); } }
        // Tall coloured windows between buttresses.
        if (t.lancets) for (const r of t.runs) { if (covered(b, t, r)) continue; const n = Math.max(1, Math.floor(r.len / 3.4)); for (let k = 0; k < n; k++) { const s = r.len * (k + 0.5) / n, [x, z] = P(r, s, 0.03); if (b.tiers.some(o => o !== t && !o.y0 && within(o.runs, ...P(r, s, 0.6), -0.7))) continue; g.box(x, base + 4, z, 0.62, 2.2, 0.05, STONE, r.ry, 'frlt'); for (let q = 0; q < 3; q++) { const [u, w] = P(r, s, 0.06); g.box(u, base + 2.6 + q * 1.3, w, 0.42, 0.6, 0.04, GLOW([0x4f7fd0, 0xe0a040, 0xc04a58][(q + k) % 3]), r.ry, 'f'); } if (k) { const [u, w] = P(r, r.len * k / n, 0.3); g.box(u, base + 2.9, w, 0.3, 2.9, 0.34, mat(LAYER.ASHLAR, 0xbdb39e, 36), r.ry, 'frlt'); } } }
    });
    // Balconies of the apartment houses, on both long sides.
    if (b.balconies) { const t = b.tiers[0]; for (const r of t.runs) if (r.len > 20) for (let f = 1; f < t.floors; f++) for (const k of [0.13, 0.33, 0.67, 0.87]) { const s = r.len * k, X = off => [r.a[0] + r.u[0] * s + r.n[0] * off, r.a[1] + r.u[1] * s + r.n[1] * off], y = base + 0.3 + f * 3.3, [x, z] = X(0.6), [u, w] = X(1.16); g.box(x, y, z, 1.6, 0.08, 0.62, trim, r.ry, 'frltu'); g.box(u, y + 0.55, w, 1.6, 0.48, 0.03, plain([0x5f7f86, 0x8a5a4a][b.index % 2]), r.ry, 'frbltu'); } }
    for (const [x, z, h] of b.chimneys || []) { g.box(x, base + h / 2 + 1.4, z, 0.5, h / 2 - 1.4, 0.42, mat(LAYER.BRICK, 0x96695a, 24)); g.box(x, base + h, z, 0.6, 0.07, 0.52, STONE, 0, 'frbltu'); }
    // Timber framing on the street gable.
    if (b.style === 'timber') { const r = b.tiers[1].runs.find(q => q.side === b.front), wood = plain(0x4a3424), t = b.tiers[1]; for (const s of [0.1, r.len / 2, r.len - 0.1]) { const p = [r.a[0] + r.u[0] * s + r.n[0] * 0.03, r.a[1] + r.u[1] * s + r.n[1] * 0.03]; g.box(p[0], base + (3.6 + t.y1) / 2, p[1], 0.1, (t.y1 - 3.6) / 2, 0.05, wood, r.ry, 'frl'); } for (const y of [3.6, t.y1]) g.box((r.a[0] + r.b[0]) / 2 + r.n[0] * 0.03, base + y, (r.a[1] + r.b[1]) / 2 + r.n[1] * 0.03, r.len / 2, 0.1, 0.06, wood, r.ry, 'frltu'); }
}
