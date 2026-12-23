// T-032 L3a-4: residential buildings of the city's edge and of the wealthy district (outskirts.js, `quiet`):
// ordinary masonry of geometry.js with windows down to the street. Here: the front door (stoop, canopy or
// portico), steep roofs with dormers, chimneys on the party walls, and gardens on the flat roofs.
// Imported by geometry.js, so nothing of that module may be used while this one is loaded.
import { CBD, LAYER, roofBox } from './plan.js';
import { TILE, GLOW, STONE, DARK, STEEL, SHINGLE, mat, plain, lin, slope } from './geometry.js';
import { clockFace } from './signs.js';

const green = () => mat(LAYER.HEDGE, 0xffffff, 16), bloom = (hex = 0xffffff) => mat(LAYER.FLOWERS, hex, 20);
// A convex wall polygon with every edge moved inwards by its own distance.
function pulled(runs, far) {
    return runs.map((f, i) => {
        const e = runs[(i + runs.length - 1) % runs.length], p = e.n[0] * e.a[0] + e.n[1] * e.a[1] - far(e), q = f.n[0] * f.a[0] + f.n[1] * f.a[1] - far(f), det = e.n[0] * f.n[1] - e.n[1] * f.n[0];
        return [(p * f.n[1] - q * e.n[1]) / det, (e.n[0] * q - f.n[0] * p) / det];
    });
}
// A steep roof on tier t, `y` its height: sloped over the free walls, upright on the party walls.
export const RISE = 3.1;
export function mansard(g, b, t, y, fine) {
    const low = pulled(t.runs, r => r.hidden ? 0.02 : 0.05), top = pulled(t.runs, r => r.hidden ? 0.02 : 1.9), n = low.length, m = SHINGLE(b.roof), wall = mat(b.wall[0], b.wall[1], TILE[b.wall[0]]), metal = plain(b.roof, 1.25);
    t.runs.forEach((r, i) => {
        const j = (i + 1) % n, A = [low[i][0], y, low[i][1]], B = [low[j][0], y, low[j][1]], C = [top[j][0], y + RISE, top[j][1]], D = [top[i][0], y + RISE, top[i][1]];
        if (r.hidden) g.quad(A, B, C, D, wall); else slope(g, A, B, C, D, m);
        if (!fine || r.hidden) return;
        const l = Math.hypot(C[0] - D[0], C[2] - D[2]); if (l > 0.5) g.box((C[0] + D[0]) / 2, y + RISE + 0.04, (C[2] + D[2]) / 2, l / 2 + 0.08, 0.07, 0.1, metal, r.ry, 'ftb');
        if (r.len < 5) return;
        // Dormers over every second bay.
        for (let k = r.bays > 2 ? 1 : 0; k < r.bays; k += 2) {
            const s = r.pier + (k + 0.5) * CBD.bay, at = (u, o) => [r.a[0] + r.u[0] * (s + u) - r.n[0] * o, r.a[1] + r.u[1] * (s + u) - r.n[1] * o], [x, z] = at(0, 1.05), [p, q] = at(0, 1), F = (u, h) => { const v = at(u, 0.3); return [v[0], y + h, v[1]]; };
            g.box(x, y + 1.35, z, 0.78, 0.95, 0.73, plain(b.trim), r.ry, 'frl'); g.box(p, y + 2.33, q, 0.92, 0.07, 0.82, metal, r.ry, 'frltu');
            g.quad(F(-0.56, 0.62), F(0.56, 0.62), F(0.56, 2.12), F(-0.56, 2.12), { l: LAYER.WIN, k: 3, t: 0, p: 30, c: [1, 1, 1] }, [[r.cell + k + 0.2, 230.1], [r.cell + k + 0.8, 230.1], [r.cell + k + 0.8, 230.9], [r.cell + k + 0.2, 230.9]]);
        }
    });
    g.deck(top, y + RISE, metal);
}
// One stack in the middle of a party wall (or beside the ridge).
export function chimneys(g, b, base) {
    const t = b.tiers.at(-1), r = t.runs.find(q => q.hidden && q.len > 6) || t.runs[(b.front + 3) % t.runs.length], up = b.crown === 'mansard' ? RISE : 0, o = b.crown === 'mansard' && !r.hidden ? 2.7 : 0.75;
    const x = r.a[0] + r.u[0] * r.len / 2 - r.n[0] * o, z = r.a[1] + r.u[1] * r.len / 2 - r.n[1] * o, y = base + t.y1 + up;
    g.box(x, y + 0.6, z, 0.95, 0.75, 0.36, mat(LAYER.BRICK, 0x96695a, 24), r.ry); g.box(x, y + 1.4, z, 1.05, 0.07, 0.46, STONE, r.ry, 'frbltu');
    for (const u of [-0.55, 0, 0.55]) g.cylinder(x + r.u[0] * u, y + 1.45, z + r.u[1] * u, 0.13, 0.1, 0.42, 6, plain(0xb4674a));
}
// Hedges behind the parapet of a set-back floor.
function terrace(g, t, base) {
    for (const r of t.runs) { if (r.hidden || r.len < 5) continue; const x = (r.a[0] + r.b[0]) / 2 - r.n[0] * 0.75, z = (r.a[1] + r.b[1]) / 2 - r.n[1] * 0.75; g.box(x, base + t.y1 + 0.85, z, r.len / 2 - 1.3, 0.85, 0.34, green(), r.ry); }
}
// A deck with a pergola, flower troughs, clipped cones and loungers on the top floor.
function roofGarden(g, b, base, fine) {
    const t = b.tiers.at(-1), [x0, x1, z0, z1] = roofBox(t), y = base + t.y1 + 0.05, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, side = b.index % 2 ? -1 : 1, px = cx + side * w * 0.2, wood = mat(LAYER.LOUVRE, 0xa8743f, 5), white = plain(0xefe9da);
    for (const s of [-1, 1]) { g.box(cx, y + 0.5, cz + s * (d / 2 - 0.85), w / 2 - 1.4, 0.55, 0.4, green()); g.box(cx + s * (w / 2 - 0.85), y + 0.4, cz, 0.4, 0.45, Math.max(0.6, d / 2 - 2.2), s === side ? bloom() : green()); }
    g.box(px, y + 0.07, cz, Math.min(4.4, w * 0.2), 0.09, Math.min(3, d * 0.28), wood);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(px + i * 1.9, y + 1.3, cz + j * 1.5, 0.08, 1.25, 0.08, white, 0, 'frbl');
    for (const i of [-1, 1]) g.box(px + i * 1.9, y + 2.5, cz, 0.07, 0.08, 1.85, white, 0, 'frbltu');
    for (let k = 0; k < (fine ? 6 : 3); k++) g.box(px, y + 2.6, cz - 1.7 + k * 3.4 / (fine ? 5 : 2), 2.3, 0.07, 0.06, white, 0, 'frbltu');
    if (!fine) return;
    g.box(px, y + 2.72, cz - 0.7, 1.5, 0.12, 0.6, bloom(0xf2c4e0), 0, 'frbltu');
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = cx + i * (w / 2 - 2), z = cz + j * (d / 2 - 2); g.box(x, y + 0.25, z, 0.36, 0.28, 0.36, STONE); g.cylinder(x, y + 0.5, z, 0.42, 0.03, 1.5, 7, green(), false); }
}
// Everything on a residential building but its walls.
export function residence(g, b, base, parts) {
    const e = b.entrance, trim = plain(b.trim), at = (u, off) => [e.x + e.u[0] * u + e.n[0] * off, e.z + e.u[1] * u + e.n[1] * off], glass = { l: LAYER.SHOP, k: 3, t: 0, p: 40, c: [1, 1, 1] }, leaf = plain(b.awn, 0.9);
    const put = (u, y, off, hx, hy, hz, m, faces = 'frblt') => { const [x, z] = at(u, off); g.box(x, base + y, z, hx, hy, hz, m, e.ry, faces); }, col = (u, off, r, y0, h, m = trim) => { const [x, z] = at(u, off); g.cylinder(x, base + y0, z, r, r * 0.86, h, parts ? 10 : 7, m, false); };
    const quad = (u0, u1, y0, y1, off, m) => { const P = (u, y) => { const [x, z] = at(u, off); return [x, base + y, z]; }; g.quad(P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1), m); }, deep = b.sunk > 0.03 ? b.sunk + 0.3 : 0;
    // The bay of the door: a stone surround that fills the opening, two leaves, a lit fanlight.
    const wide = b.doors === 'stoop' ? 0.62 : 0.95;
    put(0, 2.25, -0.04, 1.62, 2.25, 0.16, trim, 'frlt'); put(0, 1.75, 0.13, wide, 1.2, 0.03, leaf, 'frlt'); put(0, 3.35, 0.13, wide, 0.34, 0.02, GLOW(0xffdfae), 'frlt');
    if (wide > 0.7) { quad(-0.8, -0.1, 0.9, 2.8, 0.17, glass); quad(0.1, 0.8, 0.9, 2.8, 0.17, glass); } else if (parts) for (const y of [1.15, 2.1]) put(0, y, 0.16, wide * 0.62, 0.34, 0.012, trim, 'frlt');
    put(wide - 0.12, 1.7, 0.18, 0.035, 0.05, 0.03, plain(0xd8b25a), 'frltu');
    for (let k = 0; k < 3; k++) put(0, 0.1 + k * 0.1, 0.45 - k * 0.15, 1.3 - k * 0.1, 0.1 + k * 0.1, 0.45 - k * 0.15, STONE, 'frlt');
    if (deep) put(0, -deep / 2 + 0.01, 0.45, 1.3, deep / 2 + 0.01, 0.45, STONE, 'frl');
    for (const s of parts ? [-1, 1] : [1]) put(s * 1.3, 2.7, 0.2, 0.09, 0.2, 0.09, GLOW(0xffd9a0), 'frltu');
    if (b.doors === 'stoop') { put(0, 4.02, 0.3, 1.25, 0.12, 0.42, trim, 'frltu'); for (const s of [-1, 1]) { put(s * 1.02, 3.72, 0.2, 0.13, 0.2, 0.14, trim, 'frlu'); if (parts) put(s * 1.36, 0.55, 0.48, 0.03, 0.55, 0.46, DARK, 'frl'); } }
    else if (b.doors === 'portico') {
        for (const u of [-2.3, -1.45, 1.45, 2.3]) { col(u, 1.35, 0.2, 0.28, 3.72); put(u, 0.2, 1.35, 0.3, 0.2, 0.3, STONE); }
        put(0, 0.13, 0.95, 2.7, 0.13, 0.75, STONE, 'frlt'); put(0, 4.2, 0.78, 2.7, 0.24, 0.84, trim, 'frltu');
        for (const u of parts ? [-2.55, -1.7, -0.85, 0, 0.85, 1.7, 2.55] : [-2.55, 0, 2.55]) put(u, 4.72, 1.5, 0.08, 0.3, 0.08, trim, 'frbl'); put(0, 5.06, 1.5, 2.65, 0.06, 0.12, trim, 'frbltu');
    } else {
        // A long canopy on two brass posts, urns beside it.
        const brass = plain(0xc79a4a), cloth = plain(b.awn); put(0, 3.98, 1.7, 1.55, 0.1, 1.66, cloth, 'frbltu'); put(0, 3.86, 1.7, 1.35, 0.02, 1.5, GLOW(0xffe6bc), 'u'); put(0, 3.78, 3.32, 1.55, 0.2, 0.03, cloth, 'frblu');
        for (const s of [-1, 1]) { col(s * 1.42, 3.2, 0.05, 0, 3.9, brass); const [x, z] = at(s * 2.25, 0.75); g.box(x, base + 0.3, z, 0.34, 0.3, 0.34, STONE); g.cylinder(x, base + 0.58, z, 0.42, 0.04, 1.6, 7, green(), false); }
    }
    if (b.clock) put(0, b.clock, -0.04, 1.35, 1.35, 0.16, trim, 'frltu');
    if (b.clock) clockFace(g, ...(([x, z]) => [x, base + b.clock, z])(at(0, 0)), e.ry, 0.14, 1.15, !!parts);
    // Flower boxes under some windows of the first two floors.
    if (parts) for (const r of b.tiers[0].runs) if (r.side === b.front) for (let f = 0; f < Math.min(2, b.floors); f++) for (let j = 0; j < r.bays; j++) if ((j * 3 + f * 2 + b.index) % 4 === 0) { const s = r.pier + (j + 0.5) * CBD.bay, y = base + CBD.shop + f * CBD.floor + 0.62; g.box(r.a[0] + r.u[0] * s + r.n[0] * 0.07, y, r.a[1] + r.u[1] * s + r.n[1] * 0.07, 0.85, 0.2, 0.28, bloom(), r.ry, 'frltu'); }
    for (const t of b.tiers.slice(0, -1)) if (!t.y0 || b.garden) terrace(g, t, base);
    if (b.crown) chimneys(g, b, base);
    else {
        const t = b.tiers.at(-1), [x0, x1, z0, z1] = roofBox(t), w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2 + (b.index % 2 ? 1 : -1) * w * 0.22, z = (z0 + z1) / 2 + d * 0.12, y = base + t.y1 + 0.05;
        g.box(x, y + 1.5, z, 1.9, 1.5, 2.3, mat(b.wall[0], b.wall[1], 24)); g.box(x, y + 3.06, z, 2.1, 0.08, 2.5, STONE, 0, 'frbltu');
        if (b.garden) roofGarden(g, b, base, !!parts); else chimneys(g, b, base);
    }
}
