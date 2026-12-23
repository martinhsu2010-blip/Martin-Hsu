// T-032 L3a-3: geometry of the advertising of bright.js (b.ads) and the tops of the art-deco towers. The same in the
// full mesh and the silhouette (far: without small parts), so nothing changes when a block comes in.
import { LAYER, CBD } from './plan.js';
import { mat, plain, lin, GLOW, STONE, DARK, STEEL, WHITE, TILE, dome, hipRoof, SHINGLE } from './geometry.js';
import { axes } from './axes.js';

const LIT = (l, p) => ({ l, k: 1, t: 0, p, c: [1, 1, 1] });
export const adUv = n => { const v = n % 2 ? 0 : 0.5; return [[0, v], [1, v], [1, v + 0.5], [0, v + 0.5]]; }, adMat = (n, glow = 170) => LIT(LAYER.ADS + (n >> 1), glow);
export function ads(g, b, base, fine) {
    for (const s of b.ads || []) {
        const a = axes(g, s, base), { y, w, h, n } = s;
        if (s.k === 'board') {
            for (const u of [-w * 0.36, w * 0.36]) { a.box(u, y - s.down / 2 + 0.1, -0.1, 0.12, s.down / 2 + 0.15, 0.12, STEEL, 'frbl'); if (fine) a.bar([u, y + h * 0.6, -0.15], [u, y - s.down, -1.7], 0.06, STEEL); }
            a.box(0, y + h / 2, 0, w / 2 + 0.15, h / 2 + 0.15, 0.12, DARK, 'frbltu');
            a.quad([-w / 2, y, 0.14], [w / 2, y, 0.14], [w / 2, y + h, 0.14], [-w / 2, y + h, 0.14], adMat(n), adUv(n));
            if (fine) for (let k = 0; k < 4; k++) { const u = (k - 1.5) * w / 4; a.bar([u, y - 0.1, 0.1], [u, y - 0.2, 1], 0.03, STEEL); a.box(u, y - 0.18, 1, 0.22, 0.06, 0.12, GLOW(0xfff0d0), 'frbltu'); }
        } else if (s.k === 'screen') {
            a.box(0, y + h / 2, 0.265, w / 2 + 0.25, h / 2 + 0.25, 0.475, DARK, 'frltu');
            a.quad([-w / 2, y, 0.76], [w / 2, y, 0.76], [w / 2, y + h, 0.76], [-w / 2, y + h, 0.76], adMat(n, 185), adUv(n));
        } else if (s.k === 'blade') {
            const u = (n % 4) / 4, uv = [[u, 0], [u + 0.25, 0], [u + 0.25, 1], [u, 1]], m = LIT(LAYER.TALL + (n >> 2), 240), v0 = 0.28, v1 = v0 + w;
            a.box(0, y + h / 2, (v0 + v1) / 2, 0.16, h / 2 + 0.12, w / 2 + 0.1, DARK, 'frbltu');
            a.quad([0.175, y, v1], [0.175, y, v0], [0.175, y + h, v0], [0.175, y + h, v1], m, uv); a.quad([-0.175, y, v0], [-0.175, y, v1], [-0.175, y + h, v1], [-0.175, y + h, v0], m, uv);
            for (const q of [0.12, 0.88]) a.box(0, y + h * q, 0.06, 0.05, 0.05, 0.28, STEEL, 'rltu');
        } else {   // marquee: letter board in front and on the sides, bulbs under it and along its lower edge
            const d = 3.1, m = LIT(LAYER.MARQUEE, 105), top = [[0, 0.5], [1, 0.5], [1, 1], [0, 1]], strip = l => [[0, 0], [l / 3, 0], [l / 3, 0.125], [0, 0.125]], H = w / 2;
            a.box(0, y + h / 2, d / 2, H, h / 2, d / 2, plain(0x7a1526), 'frlt');
            for (const [p, q, l] of [[[-H, d + 0.02], [H, d + 0.02], w], [[H + 0.02, d], [H + 0.02, 0.05], d], [[-H - 0.02, 0.05], [-H - 0.02, d], d]]) {
                a.quad([p[0], y + 0.42, p[1]], [q[0], y + 0.42, q[1]], [q[0], y + h - 0.05, q[1]], [p[0], y + h - 0.05, p[1]], m, l > 4 ? top : [[0.25, 0.5], [0.75, 0.5], [0.75, 1], [0.25, 1]]);
                a.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 0.38, q[1]], [p[0], y + 0.38, p[1]], m, strip(l));
            }
            a.quad([-H, y, 0.05], [H, y, 0.05], [H, y, d], [-H, y, d], m, [[0, 0], [w / 3, 0], [w / 3, 0.5], [0, 0.5]]);
        }
    }
}
export function decoCrown(g, b, base, fine) {
    const t = b.tiers.at(-1), [x0, x1, z0, z1] = t.rect, x = (x0 + x1) / 2, z = (z0 + z1) / 2, y = base + t.y1 + 0.05, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, r = Math.min(hx, hz), copper = plain(0x5fa08c), stone = mat(b.wall[0], b.wall[1], TILE[b.wall[0]]), trim = plain(b.trim);
    const block = (y0, y1, k, m = stone) => { g.box(x, (y0 + y1) / 2, z, hx * k, (y1 - y0) / 2, hz * k, m, 0, 'frblt'); if (fine) g.box(x, y1, z, hx * k + 0.2, 0.14, hz * k + 0.2, trim, 0, 'frbltu'); };
    const needle = (y0, h) => { g.cylinder(x, y0, z, 0.32, 0.12, h, 5, STEEL); g.box(x, y0 + h, z, 0.14, 0.16, 0.14, GLOW(0xff3020)); };
    if (b.crown === 'spire') { block(y, y + 3.4, 0.76); block(y + 3.4, y + 6.4, 0.5); g.cylinder(x, y + 6.4, z, r * 0.5 * Math.SQRT2, 0.3, 8.5, 4, copper, true, Math.PI / 4); needle(y + 14, 10); }
    else if (b.crown === 'cap') { block(y, y + 2.6, 0.86); hipRoof(g, [x - hx * 0.86, x + hx * 0.86, z - hz * 0.86, z + hz * 0.86], y + 2.8, 0.35, r * 1.15, 0x5f9484); }
    else if (b.crown === 'lantern') { block(y, y + 2.2, 0.8); g.cylinder(x, y + 2.1, z, r * 0.6, r * 0.6, 4.2, 8, stone, false, Math.PI / 8); if (fine) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = r * 0.6 * Math.cos(Math.PI / 8) + 0.02; g.box(x + q * Math.sin(a), y + 4.3, z + q * Math.cos(a), r * 0.13, 1.3, 0.05, GLOW(0xffdf9c), a, 'frlt'); } g.cylinder(x, y + 6.2, z, r * 0.6, r * 0.7, 0.4, 8, trim, true, Math.PI / 8); dome(g, x, y + 6.57, z, r * 0.6, copper, fine ? 12 : 8); needle(y + 6.4 + r * 0.6, 6); }
    else {   // clock tower
        block(y, y + 6.6, 0.66); g.cylinder(x, y + 6.55, z, r * (fine ? 0.7 : 0.65) * Math.SQRT2, 0.4, 5, 4, copper, true, Math.PI / 4); needle(y + 11, 6);
        for (let k = 0; k < 4; k++) clockFace(g, x, y + 3.5, z, k * Math.PI / 2, (k % 2 ? hx : hz) * 0.66 + 0.03, Math.min(2.2, r * 0.5), fine);
    }
}
// A lit dial facing ry at distance d from (x, z), ten to two.
export function clockFace(g, x, y, z, ry, d, r, fine) {
    const s = Math.sin(ry), c = Math.cos(ry), n = fine ? 12 : 6, P = (u, v, o) => [x + s * (d + o) + c * u, y + v, z + c * (d + o) - s * u], at = (k, q, o) => P(q * Math.sin(k / n * 2 * Math.PI), q * Math.cos(k / n * 2 * Math.PI), o), face = GLOW(0xfff3cf), rim = plain(0x2a2a28);
    for (let k = 0; k < n; k++) { g.tri(P(0, 0, 0.04), at(k + 1, r, 0.04), at(k, r, 0.04), face); g.quad(at(k, r, 0.06), at(k + 1, r, 0.06), at(k + 1, r * 1.14, 0.06), at(k, r * 1.14, 0.06), rim); g.quad(at(k, r * 1.14, 0.06), at(k + 1, r * 1.14, 0.06), at(k + 1, r * 1.14, -0.1), at(k, r * 1.14, -0.1), rim); }
    for (const [a, l, w] of [[-1.05, 0.55, 0.09], [1.05, 0.82, 0.06]]) { const u = Math.sin(a), v = Math.cos(a), q = r * w; g.quad(P(-v * q, u * q, 0.07), P(v * q, -u * q, 0.07), P(u * l * r + v * q, v * l * r - u * q, 0.07), P(u * l * r - v * q, v * l * r + u * q, 0.07), rim); }
}
// Piers that run up the walls of a deco tower between the bays, and a band under each setback.
export function piers(g, b, base) {
    const m = plain(b.trim), step = 2;
    for (const t of b.tiers) for (const r of t.runs) {
        if (r.hidden > t.y1 - 4 || r.bays < 1) continue;
        const y0 = Math.max(t.y0 || CBD.shop, r.hidden || 0) + 0.1, y1 = t.y1 - 0.55; if (y1 - y0 < 3) continue;
        for (let j = 0; j <= r.bays; j += step) { const s = r.pier + j * CBD.bay; g.box(r.a[0] + r.u[0] * s, base + (y0 + y1) / 2, r.a[1] + r.u[1] * s, 0.2, (y1 - y0) / 2, 0.26, m, r.ry, 'frl'); }
    }
}
