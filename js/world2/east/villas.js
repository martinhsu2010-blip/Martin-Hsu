// T-051: the villas of Palm Harbour. plan.js holds the ten designs as volumes and arcades; here they get walls with real
// openings, roofs, balconies, chimneys, and the plot round them its wall, gate, court with a car, basins, pool, terrace, palms.
// Large parts are in estate.js, small ones those of Golden Shore (../westcoast/parts.js). Frame: front at z = 0, +z to the street.
import { tile, light, shine, pick, lin, wall as painted, L, S } from '../westcoast/geo.js';
import * as P from '../westcoast/parts.js';
import { archRow, shed, palm, umbrella, parked } from '../westcoast/homes.js';
import { poolside, cypress } from '../westcoast/landmarks.js';
import { scene } from '../westcoast/pieces.js';
import { SHOP, UP, heightOf, top, topOf, walls, styleOf } from './plan.js';
import * as E from './estate.js';

const { WHITE, IRON, CON, WOOD, STEEL, TAU, F, clamp, facade, onSide, glass, plinth, hip, gable, rail, railZ, stoop, chimney, under, fence, hedge, shrub } = P;
// Walls: ivory, cream, sand, blush, with the colour of doors and shutters; roof tiles; the white houses.
const WALL = [[0xfbf3e2, 0x5a4632], [0xfdf8ee, 0x6a4a34], [0xf6e8cc, 0x4a4a40], [0xf8e8dc, 0x5a4a3a], [0xfcf4e2, 0x7a5236], [0xf4dfba, 0x4e4438], [0xfffcf4, 0x5c5a50], [0xf9ebcf, 0x6a4632], [0xf6eee2, 0x55543e], [0xfbeedb, 0x70503a]], TILES = [0xc88862, 0xbc7a5a, 0xd09470, 0xb4826a], IVORY = [0xfaf8f2, 0xf5f0e5, 0xfcfbf7, 0xf1ece0];
export const TERRA = tile(L.CERAMIC, 0xc98a64, 18, 1, 30), POT = tile(L.PLASTER, 0xb8643e, 10), METAL = tile(L.SHUTTER, 0x8a9caa, 9, 1, 60), SLAB = E.SLAB;
export function context(g, leaf, h, lod, ground, palette = WALL) {
    const style = styleOf(h), white = style !== 'tiled', [wall, acc] = white ? [IVORY[h.col % 4], 0x7a5236] : palette[h.col % palette.length], v = 0.98 + 0.04 * ((h.seed % 13) / 12), col = lin(wall).map(q => q * v), c = scene(g, leaf, lod, h.seed & 0xffff, ground, { accent: acc, low: h.low, wall: tile(L.PLASTER, col, 3, 1, 8) }), roof = lin(TILES[h.roof % 4]), dark = lin(E.SHEETS[h.roof % 4], 0.55);
    return Object.assign(c, { h, col, style, white, clay: !white, roof, ridge: tile(L.PLASTER, roof.map(q => q * 0.8), 10), gutter: tile(L.PLASTER, 0x5a4434, 20), base: tile(L.STONE, white ? 0xe6e2d6 : 0xd8c6a2, 14), trim: white ? SLAB : tile(L.PLASTER, 0xfaf3e6, 12), sash: h.f === 'mid' ? tile(L.PLASTER, acc, 24) : E.BRONZE, shutter: white ? 0 : acc, sheet: E.sheetOf(h.roof), fascia: tile(L.PLASTER, dark, 20), roofTop: tile(L.GRAVEL, 0xd8d4ca, 30), deckM: white ? E.PALE : TERRA });
}
// Openings of one storey over a wall of length l.
function holes(c, k, l, y, o = {}) {
    const H = c.h.fh || 3.2, out = [], row = (gap, f) => { const n = Math.max(1, Math.floor(l / gap)); for (let i = 0; i < n; i++) { const x = l * (i + 0.5) / n; if (o.free && !o.free(x, l / n)) continue; out.push(f(x, l / n)); } };
    if (k === 'w') row(2.9, (x, s) => ({ x, y: y + 0.85, w: 1.1, h: 1.55, k: 'win', v: 1, q: 2, shut: s > 2.7 && c.shutter && !o.plain ? c.shutter : 0, trim: c.trim, bare: s > 2.7 }));
    else if (k === 'a') row(2.7, x => ({ x, y: y + 0.4, w: 1.25, h: 2.3, k: 'arch', v: 1, q: 2, trim: c.trim }));
    else if (k === 'f') row(3.4, x => ({ x, y: y + 0.06, w: 1.6, h: 2.45, k: 'win', v: 1, q: 1, bare: 0, out: 1 }));
    else if (k === 'g') row(3.8, (x, s) => ({ x, y: y + 0.12, w: Math.min(3.4, s - 0.5), h: H - 0.8, k: 'win', v: s > 3 ? 2 : 1, q: 0, bare: 1, wide: 1 }));
    else if (k === 'T') row(2.7, x => ({ x, y: y + 0.3, w: 1.05, h: H - 1.05, k: 'win', v: 1, q: 2, bare: 1 }));
    else if (k === 's') row(3.3, x => ({ x, y: y + 1.05, w: 0.95, h: 1.3, k: 'win', v: 1, q: 1, bare: 1 }));
    return out;
}
function volume(c, v, i) {
    const { h, g, lod } = c, e = h.entry, fh = heightOf(h, 1), y0 = heightOf(h, v.y || 0), y1 = topOf(h, v), hide = v.hide || '', wall = c.wall, list = (S, l, side) => { const H = []; for (let k = 0; k < v.n; k++) { const s = S[k % S.length] || '-'; if (s !== 'G' && s !== 'D' && s !== '-') H.push(...holes(c, s, l, heightOf(h, (v.y || 0) + k), side)); } return H; };
    if (v.stone) c.wall = E.PALE; const wide = c.style === 'tiled' ? 'a' : 'T';
    if (!hide.includes('f')) onSide(c, v, 0, l => {
        const at = x => x + v.x0, p = v.P, door = !p && !v.y && Math.abs(v.z1 - e.z) < 0.05 && e.door > v.x0 && e.door < v.x1, gar = v.y ? [] : e.garages.filter(q => Math.abs(v.z1 - q.z) < 0.05 && q.x > v.x0 && q.x < v.x1), H = list(v.f || ['-'], l, { free: x => { const X = at(x); return !(v.fx && (X < v.fx[0] + 0.5 || X > v.fx[1] - 0.5)); } }).filter(o => !(p && Math.abs(at(o.x) - p[0]) < (p[1] + o.w) / 2 + 0.3) && !(o.y < y0 + 2.6 && (door && Math.abs(at(o.x) - e.door) < 1.2 + o.w / 2 || gar.some(q => Math.abs(at(o.x) - q.x) < q.w / 2 + 0.3 + o.w / 2))));
        if (door) H.push({ x: e.door - v.x0, y: 0, w: c.white ? 1.9 : 1.6, h: 2.8, k: 'door', pic: c.white ? 'DOOR' : 'PLANK', arch: !c.white, c: c.white ? 0x7a5236 : 0x6a4630, deep: 0.36, no: 0, lamp: 0, hood: 0 });
        for (const q of gar) { H.push({ x: q.x - v.x0, y: 0.02, w: q.w, h: 2.35, k: 'garage', c: c.white ? 0x2c2f33 : 0x5e4230 }); if (c.white) H.push({ x: q.x - v.x0, y: 2.5, w: q.w, h: 0.42, k: 'win', v: 3, q: 0, bare: 1 }); }
        const deep = h.V.find(u => u.P && u !== v && Math.abs(u.z0 - v.z1) < 0.05); if (p) E.entranceWall(c, l, y0, y1, H, [p[0] - v.x0, p[1], p[2]]); else if (deep) E.entranceWall(c, l, y0, y1, H.filter(o => at(o.x) < deep.x0 - 0.5 || at(o.x) > deep.x1 + 0.5), [deep.P[0] - v.x0, deep.P[1], deep.P[2]], false); else facade(c, 0, l, y0, y1, H); balconies(c, H, y0); for (const q of gar.slice(1)) E.sconce(c, q.x - q.w / 2 - 0.2 - v.x0, 2.1); if (p) for (const s of [-1, 1]) E.sconce(c, p[0] - v.x0 + s * (p[1] / 2 + 0.55), 2.3); else if (door) for (const s of [-1, 1]) E.sconce(c, e.door - v.x0 + s * 1.35, 2);
    });
    if (!hide.includes('b')) onSide(c, v, 2, l => { const H = list(v.b || ['-'], l, {}); facade(c, 0, l, y0, y1, H); balconies(c, H, y0); });
    for (const [k, n] of [[1, 'r'], [3, 'l']]) if (!hide.includes(n)) onSide(c, v, k, l => facade(c, 0, l, y0, y1, l > 2.2 && v[n] !== '-' ? list(v[n] ? [v[n]] : [c.style === 'tiled' ? 'w' : 's'], l, { plain: 1 }) : []));
    if (!v.y) plinth(c, { ...v, z1: v.z1 - (i ? 0.02 : 0) }, c.base, 0.0); else g.under(v.x0, v.x1, v.z0, v.z1, y0, c.trim);
    if (lod && !c.white) { for (let k = 1; k < v.n; k++) if (v.band || k === 1) { const y = y0 + k * fh; g.block(v.x0 - 0.05, v.x1 + 0.05, y - 0.1, y + 0.06, v.z0 - 0.05, v.z1 + 0.05, c.trim, 'frbltu'); } g.block(v.x0 - 0.09, v.x1 + 0.09, y1 - 0.22, y1 - 0.02, v.z0 - 0.09, v.z1 + 0.09, c.trim, 'frblu'); if (lod === 2) for (const [x, s] of [[v.x0, 1], [v.x1, -1]]) for (let y = y0 + 0.1, n = 0; y < y1 - 0.5 && n < 16 && v.band; y += 0.62, n++) g.block(x - (s > 0 ? 0.04 : 0.5), x + (s > 0 ? 0.5 : 0.04), y, y + 0.42, v.z1 - 0.3, v.z1 + 0.04, c.trim, 'frltu'); }
    roofOf(c, v, y1, i); c.wall = wall;
}
function balconies(c, H, y0) { if (!c.lod) return; const { g } = c; for (const o of H) if (o.out && o.y > y0 + 1 || o.out && y0 > 1) { const a = o.x - 1.15, b = o.x + 1.15, y = o.y - 0.03; g.block(a, b, y - 0.16, y, 0, 0.95, c.trim, 'frltu'); rail(c, a, b, y, 0.9, 0.95, { iron: 1 }); for (const x of [a + 0.02, b - 0.02]) railZ(c, x, 0, 0.9, y, 0.95, { iron: 1 }); if (c.lod === 2) for (const x of [a + 0.25, b - 0.25]) g.quad([x, y - 0.55, 0.02], [x, y - 0.16, 0.02], [x, y - 0.16, 0.75], [x, y - 0.4, 0.1], c.trim), g.quad([x, y - 0.4, 0.1], [x, y - 0.16, 0.75], [x, y - 0.16, 0.02], [x, y - 0.55, 0.02], c.trim); } }
// Barrel roof over a volume, its axis along z; the blue-grey sheets of the modern villas.
export function vault(c, v, y, rise, over = 0.7) {
    const { g, lod } = c, X = (v.x1 - v.x0) / 2 + over, m = (v.x0 + v.x1) / 2, Z0 = v.z0 - over, Z1 = v.z1 + over + 0.4, n = lod === 2 ? 16 : lod ? 8 : 5, at = (i, d = 0) => { const a = Math.PI * i / n; return [m - (X - d) * Math.cos(a), y - 0.05 + (rise - d) * Math.sin(a) ** 0.85]; }, w = (v.x1 - v.x0) / 2;
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), A = at(i, 0.24), B = at(i + 1, 0.24); g.quad([a[0], a[1], Z1], [b[0], b[1], Z1], [b[0], b[1], Z0], [a[0], a[1], Z0], METAL); if (!lod) continue; g.quad([B[0], B[1], Z1], [A[0], A[1], Z1], [A[0], A[1], Z0], [B[0], B[1], Z0], SLAB); g.quad([A[0], A[1], Z1], [B[0], B[1], Z1], [b[0], b[1], Z1], [a[0], a[1], Z1], SLAB); g.quad([B[0], B[1], Z0], [A[0], A[1], Z0], [a[0], a[1], Z0], [b[0], b[1], Z0], SLAB); }
    // Glass under the arch, front and back.
    for (const [z, s] of [[v.z1, 1], [v.z0, -1]]) for (let i = 0; i < n; i++) { const a = at(i, 0.24), b = at(i + 1, 0.24), x0 = clamp(a[0], m - w, m + w), x1 = clamp(b[0], m - w, m + w); if (x1 - x0 < 0.01) continue; const q = lod ? shine(0x6f98a8, 120) : c.wall; s > 0 ? g.quad([x0, y, z], [x1, y, z], [x1, b[1], z], [x0, a[1], z], q) : g.quad([x1, y, z], [x0, y, z], [x0, a[1], z], [x1, b[1], z], q); if (lod === 2 && i % 4 === 0 && i) g.block(x0 - 0.05, x0 + 0.05, y, a[1], z - 0.05, z + 0.05, SLAB, 'frbl'); }
}
// One thin roof that swings up to the front like a sail.
function sail(c, v, y) { const { g, lod } = c, n = lod === 2 ? 14 : lod ? 7 : 4, X0 = v.x0 - 0.9, X1 = v.x1 + 0.9, Z0 = v.z0 - 0.8, Z1 = v.z1 + 1.5, f = t => y + 0.18 + 1.25 * Math.sin(t * 2.5 + 0.1) * (0.35 + 0.65 * t), P = t => [X0 + (X1 - X0) * t, f(t)]; for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n), t = 0.2; g.quad([a[0], a[1], Z1], [b[0], b[1], Z1], [b[0], b[1], Z0], [a[0], a[1], Z0], METAL); if (lod) { g.quad([b[0], b[1] - t, Z1], [a[0], a[1] - t, Z1], [a[0], a[1] - t, Z0], [b[0], b[1] - t, Z0], SLAB); g.quad([a[0], a[1] - t, Z1], [b[0], b[1] - t, Z1], [b[0], b[1], Z1], [a[0], a[1], Z1], SLAB); g.quad([b[0], b[1] - t, Z0], [a[0], a[1] - t, Z0], [a[0], a[1], Z0], [b[0], b[1], Z0], SLAB); } const x0 = clamp(a[0], v.x0, v.x1), x1 = clamp(b[0], v.x0, v.x1); if (x1 > x0 + 0.01) { const m = lod ? shine(0x6f98a8, 120) : c.wall; g.quad([x0, y, v.z1], [x1, y, v.z1], [x1, b[1] - t, v.z1], [x0, a[1] - t, v.z1], m); g.quad([x1, y, v.z0], [x0, y, v.z0], [x0, a[1] - t, v.z0], [x1, b[1] - t, v.z0], m); } }
    for (const [x, s, t] of [[X0, -1, 0], [X1, 1, 1]]) g.flank(x, Z0, Z1, f(t) - 0.2, f(t), s, SLAB); for (const [x, s] of [[v.x0, -1], [v.x1, 1]]) g.flank(x, v.z0, v.z1, y, f((x - X0) / (X1 - X0)) - 0.15, s, c.wall); }
function roofOf(c, v, y, i) {
    const { h } = c, w = v.x1 - v.x0, d = v.z1 - v.z0, U = { ...c, low: v.y ? y - 3 : c.low };
    if (v.roof === 'metal') { const rx = v.rx || [0, 0]; E.metalRoof(c, v, y, { ext: [rx[0], rx[1], v.back || 0] }); }
    else if (v.roof === 'hip') hip(U, v, y, Math.min(w, d) / 2 * 0.4, { over: 0.65 });
    else if (v.roof === 'slab') E.slabRoof(c, v, y);
    else if (v.roof === 'vault') vault(c, v, y, v.low ? w * 0.16 : w * 0.19);
    else if (v.roof === 'sail') sail(c, v, y);
    else if (v.roof === 'terrace') terrace(c, v, y, i);
    if (v.roof === 'metal' && v.n === 2 && !v.P && w > 6) E.chimneyOf(c, v.x0 + w * (h.flip > 0 ? 0.24 : 0.76), v.z0 + d * 0.3, y, y + Math.min(w, d) * 0.12 + 1.3);
    else if (i === 0 && v.roof === 'hip') chimney(U, v.x0 + w * (h.flip > 0 ? 0.22 : 0.78), v.z0 + d * 0.3, y, y + Math.min(w, d) * 0.22 + 1.1, 0.85, 0.7, c.wall);
}
// A flat roof one can sit on: tiles, low wall or rail, pots, a parasol or a pergola.
function terrace(c, v, y, i) {
    const { g, lod, h } = c, { x0, x1, z0, z1 } = v, w = x1 - x0, d = z1 - z0; g.top(x0, x1, z0, z1, y, c.deckM); if (!lod) { g.block(x0, x1, y, y + 0.4, z1 - 0.2, z1, c.wall, 'frbt'); return; }
    // Where a higher part of the house stands on this roof, no rail.
    const over = h.V.filter(o => o !== v && heightOf(h, top(o)) > y + 1 && (o.y ? heightOf(h, o.y) < y + 0.1 : true)), free = (x, z) => !over.some(o => x > o.x0 - 0.3 && x < o.x1 + 0.3 && z > o.z0 - 0.3 && z < o.z1 + 0.3), line = (a, b, z, f) => { const n = Math.max(1, Math.round((b - a) / 1.2)); let s = null; for (let k = 0; k <= n; k++) { const ok = k < n && free(...f(a + (b - a) * (k + 0.5) / n, z)); if (ok && s === null) s = k; if (!ok && s !== null) { const p = a + (b - a) * s / n, q = a + (b - a) * k / n; f.draw(p, q, z); s = null; } } };
    const X = (x, z) => [x, z], Z = (z, x) => [x, z], solid = !c.white && h.seed & 1; X.draw = (p, q, z) => { g.block(p, q, y, y + 0.24, z - 0.1, z + 0.1, c.wall, 'frblt'); solid ? g.block(p, q, y + 0.24, y + 0.95, z - 0.08, z + 0.08, c.wall, 'frblt') : rail(c, p, q, y + 0.24, z, 0.8, { iron: c.white ? 1 : 0 }); g.block(p - 0.02, q + 0.02, y + (solid ? 0.95 : 0.24), y + (solid ? 1.02 : 0.29), z - 0.14, z + 0.14, c.trim, 'frbltu'); }; Z.draw = (p, q, x) => { g.push(x, 0, p, -Math.PI / 2); X.draw(0, q - p, 0); g.pop(); };
    line(x0, x1, z1 - 0.1, X); line(x0, x1, z0 + 0.1, X); line(z0 + 0.2, z1 - 0.2, x0 + 0.1, Z); line(z0 + 0.2, z1 - 0.2, x1 - 0.1, Z);
    const spots = [[x0 + 0.6, z1 - 0.6], [x1 - 0.6, z1 - 0.6], [x0 + 0.6, z0 + 0.6]].filter(q => free(...q)); for (const [x, z] of spots) { g.cylinder(x, y, z, 0.18, 0.25, 0.42, lod === 2 ? 8 : 5, POT); shrub(c, x, z, 0.4, 0xffffff, y + 0.45); }
    const m = [(x0 + x1) / 2, (z0 + z1) / 2]; if (w > 3.4 && d > 3 && free(...m)) { if ((h.seed + i) % 3 === 0) pergola(c, m[0] - Math.min(1.7, w * 0.3), m[0] + Math.min(1.7, w * 0.3), m[1] - Math.min(1.4, d * 0.3), m[1] + Math.min(1.4, d * 0.3), y); else { umbrella(c, m[0], y, m[1], [0xf0e6cf, 0xe8704a, 0x2a6a8c, 0xf6f2e6][h.seed & 3], 1.35, 2.3); if (lod === 2) seats(c, m[0], y, m[1]); } }
}
export function seats(c, x, y, z) { const { g } = c, m = tile(L.TIMBER, 0xc9a070, 12); g.cylinder(x, y, z, 0.05, 0.05, 0.7, 5, IRON, false); g.cylinder(x, y + 0.7, z, 0.5, 0.5, 0.05, 12, m); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; g.push(x + Math.sin(a) * 0.85, y, z + Math.cos(a) * 0.85, a); g.block(-0.24, 0.24, 0.4, 0.46, -0.24, 0.24, m, 'frbltu'); g.block(-0.24, 0.24, 0.46, 0.92, 0.2, 0.25, m, 'frblt'); for (const u of [-0.21, 0.21]) for (const v of [-0.2, 0.21]) g.block(u - 0.02, u + 0.02, 0, 0.4, v - 0.02, v + 0.02, IRON, 'frbl'); g.pop(); } }
export function pergola(c, x0, x1, z0, z1, y, h = 2.45, green = 1) { const { g, leaf, lod } = c, m = c.white ? SLAB : WOOD; if (!lod) return; for (const x of [x0, x1]) for (const z of [z0, z1]) g.block(x - 0.07, x + 0.07, y - 0.1, y + h, z - 0.07, z + 0.07, m, 'frbl'); for (const z of [z0, z1]) g.block(x0 - 0.3, x1 + 0.3, y + h, y + h + 0.14, z - 0.05, z + 0.05, m, 'frbltu'); const n = lod === 2 ? Math.round((x1 - x0) / 0.38) : 4; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; g.block(x - 0.03, x + 0.03, y + h + 0.14, y + h + 0.24, z0 - 0.3, z1 + 0.3, m, 'frbltu'); } if (green && !c.white) for (let i = 0; i < 4; i++) F.bush(leaf, x0 + (x1 - x0) * (i + 0.4) / 4, y + h + 0.1, z1 - 0.2, 0.42, P.leafy(0xffc0e0, 14)); }
function arcade(c, q) {
    const { g, lod, h } = c, FH = h.fh, w = q.x1 - q.x0, n = Math.max(2, Math.round(w / 2.7)); g.block(q.x0, q.x1, Math.min(c.low - 0.3, -0.2), 0, q.z0, q.z1, TERRA, 'frlt'); if (!lod) { g.block(q.x0, q.x1, 0.0, FH, q.z0, q.z1, c.wall, 'rl'); g.face(q.x0, q.x1, FH - 0.75, FH, q.z1, c.wall); q.top === 'terrace' ? g.top(q.x0, q.x1, q.z0, q.z1, FH, TERRA) : shed(c, q.x0, q.x1, q.z0, q.z1 + 0.4, FH + 0.75, FH); return; }
    archRow(c, q.x0, q.x1, n, 0, FH - 0.2, q.z1, 0.34); g.under(q.x0, q.x1, q.z0, q.z1, FH - 0.2, c.trim); if (lod === 2) for (let i = 0; i < n; i += 2) P.lamp({ ...c }, q.x0 + w * (i + 0.5) / n, 2.45, q.z0 + 0.02);
    if (q.top === 'terrace') { terrace(c, { ...q, roof: 'terrace' }, FH, 7); g.block(q.x0, q.x1, FH - 0.2, FH, q.z0, q.z1, c.wall, 'frl'); } else { g.block(q.x0, q.x1, FH - 0.2, FH, q.z0, q.z1, c.wall, 'frl'); shed(c, q.x0 - 0.3, q.x1 + 0.3, q.z0, q.z1 + 0.45, FH + 0.85, FH + 0.02); }
}

// ---- the plot
function garden(c, h) {
    const { g, lod, rnd } = c, e = h.entry, a = h.w / 2, X0 = -a - h.l, X1 = a + h.r, B = -h.d - h.back, near = lod === 2, W = c.white;
    if (h.pool) { const p = h.pool; g.push(p.u, p.y - h.y, p.v); const w = tile(L.PLASTER, W ? 0xf2eee4 : 0xe8dcc4, 24); if (lod) poolside({ ...c, wall: w }, p); else { const X = p.hx + 1.7, Z = p.hz + 1.6; g.block(-X, X, p.low - 0.4, 0, -Z, Z, tile(L.CERAMIC, 0xe6d2b4, 22), 'frblt'); g.top(-p.hx, p.hx, -p.hz, p.hz, 0.03, shine(0x3fb4cc, 60)); } g.pop(); }
    for (const b of h.basins) E.basin(c, b);
    if (!lod) { for (const [x, z] of palms(h)) palm(c, x, under(c, x, z), z, 7 + (h.seed + x * 3 & 3), 1); const m = c.wall; for (const [x0, z0, x1, z1, k, q] of walls(h)) { if (q < 1) continue; const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 9); for (let i = 0; i < n; i++) { const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], r = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], y = under(c, ...p), Y = under(c, ...r), M = k === 'hedge' ? HEDGE : m; g.quad([p[0], y - 0.4, p[1]], [r[0], Y - 0.4, r[1]], [r[0], Y + q, r[1]], [p[0], y + q, p[1]], M); g.quad([r[0], Y - 0.4, r[1]], [p[0], y - 0.4, p[1]], [p[0], y + q, p[1]], [r[0], Y + q, r[1]], M); } } return; }
    // Terrace behind the house.
    { const [x0, x1, z0, z1] = e.deck, D = c.deckM; g.block(x0, x1, c.low - 0.3, 0, z0, z1, D, 'rblt'); if (near) { const y = Math.min(-0.02, under(c, 0, z0 - 0.7)); g.block(x0, x1, Math.min(c.low, y) - 0.2, y / 2, z0 - 0.35, z0, D, 'rblt'); } if (h.seed % 3) pergola(c, x0 + 0.3, x0 + Math.min(5.2, (x1 - x0) * 0.55), z0 + 0.3, z1 - 0.12, 0); const x = x1 - 1.6; umbrella(c, x, 0, z0 + 1.35, W ? 0xf6f2e6 : [0xf0e6cf, 0xe8704a, 0x2a6a8c, 0xf6f2e6, 0xd8a03a][h.seed % 5], 1.3, 2.3); if (near) seats(c, x, 0, z0 + 1.35); }
    const Z = h.yard - 0.22; for (const [x0, z0, x1, z1, k, q] of walls(h)) { if (k === 'hedge') E.clipped(c, [x0, z0], [x1, z1], q); else { fence(c, [x0, z0], [x1, z1], 'wall', q); if (near && z0 === Z && z1 === Z) for (let x = x0 + 1.4; x < x1 - 0.6; x += 3.2) { const y = under(c, x, Z + 0.12) + q * 0.45; g.block(x - 0.11, x + 0.11, y - 0.04, y + 0.04, Z + 0.1, Z + 0.13, light(0xffd9a0, 210), 'frltu'); } } }
    // Gate posts with their lamps; an iron gate that stands open.
    const m = c.wall, ph = W ? 2 : 1.8; for (const [p, w] of [[e.drive, 1], [e.path, W ? 2 : 0]]) if (p) for (const x of [p[0] - 0.42, p[1] + 0.42]) { const y = under(c, x, Z); if (w === 2) { g.block(x - 0.3, x + 0.3, y - 0.3, y + 0.95, Z - 0.3, Z + 0.3, SLAB, 'frblt'); if (near) E.ball(c, x, y + 1.3, Z, 0.4); continue; } g.block(x - 0.27, x + 0.27, y - 0.3, y + ph, Z - 0.27, Z + 0.27, m, 'frbl'); g.block(x - 0.33, x + 0.33, y + ph, y + ph + 0.11, Z - 0.33, Z + 0.33, W ? c.fascia : c.trim, 'frbltu'); g.block(x - 0.12, x + 0.12, y + ph + 0.11, y + ph + 0.44, Z - 0.12, Z + 0.12, light(0xffdca8, 170), 'frbl'); g.block(x - 0.16, x + 0.16, y + ph + 0.44, y + ph + 0.5, Z - 0.16, Z + 0.16, IRON, 'frbltu'); if (near && w) { const s = x < (p[0] + p[1]) / 2 ? 1 : -1; railZ(c, x + s * 0.3, Z - 1.9, Z - 0.1, y + 0.08, 1.5, { iron: 1 }); } }
    // Cars: in the court beside the lane, or in the drive.
    const lane = (e.drive[0] + e.drive[1]) / 2; if (h.seed % 5) e.court ? parked(c, e.garages[h.seed & 1 ? 0 : e.garages.length - 1].x, e.court[2] + 3.3, h.seed & 8 ? 0 : Math.PI) : parked(c, lane, h.yard - 3.55, h.seed & 8 ? 0 : Math.PI);
    for (const [x, z] of palms(h)) { palm(c, x, under(c, x, z), z, 7 + (h.seed + x * 3 & 3) + rnd(), 1.05); if (near) { const y = under(c, x, z); g.cylinder(x, y - 0.1, z, 0.75, 0.75, 0.16, 10, tile(L.BARK, 0x8a7a6a, 5)); for (let i = 0; i < 4; i++) shrub(c, x + Math.sin(i * 1.6) * 0.6, z + Math.cos(i * 1.6) * 0.6, 0.3, W ? 0xf4ffe8 : [0xffffff, 0xffc8d8, 0xfff0b0][(h.seed + i) % 3]); } }
    // Box balls along the basins and before the wings, hedges and shrubs along the walls, a tree on the lawn.
    const inHouse = (x, z, q = 0.4) => h.V.some(v => !v.y && x > v.x0 - q && x < v.x1 + q && z > v.z0 - q && z < v.z1 + q) || h.A.some(v => x > v.x0 - q && x < v.x1 + q && z > v.z0 - q && z < v.z1 + q), hard = (x, z, q = 0.6) => [e.drive, e.court].some(d => d && x > d[0] - q && x < d[1] + q && z > d[2] - q && z < (d[3] ?? 99) + q) || e.path && z > e.z && x > e.path[0] - q && x < e.path[1] + q || z > e.porch[2] && z < e.stair.z1 + 0.4 && x > e.porch[0] - q && x < e.porch[1] + q || h.basins.some(({ q: b }) => x > b[0] - q && x < b[1] + q && z > b[2] - q && z < b[3] + q), free = (x, z) => !inHouse(x, z) && !hard(x, z) && !(z > -h.d - 3 && z < -h.d) && !(h.pool && Math.abs(x - h.pool.u) < h.pool.hx + 2 && Math.abs(z - h.pool.v) < h.pool.hz + 2);
    for (const { q } of h.basins) { const s = q[0] > e.door ? 1 : -1, x = s > 0 ? q[1] + 0.55 : q[0] - 0.55; if (!hard(x, (q[2] + q[3]) / 2, 0.3)) E.balls(c, [x, q[2]], [x, q[3]]); }
    if (W || h.wall & 1) for (const v of h.V) { if (v.y || v.P || v.f && v.f[0] === 'G') continue; const z = v.z1 + 0.62, x0 = v.x0 + 0.2, x1 = v.x1 - 0.2; let s = null; for (let x = x0; x <= x1 + 0.01; x += 0.5) { const ok = x < x1 - 0.4 && !hard(x, z, 0.5) && !inHouse(x, z, 0.35); if (ok && s === null) s = x; if (!ok && s !== null) { if (x - s > 1.4) E.balls(c, [s, z], [x - 0.5, z], 0.4, 0.88); s = null; } } }
    const C = W ? [0xffffff, 0xf0ffd0, 0xffffff, 0xfff4e8] : [0xffffff, 0xf0ffd0, 0xffb8d0, 0xffe0a0, 0xe0c8ff], n = near ? 1.7 : 3.4; for (let x = X0 + 1.3; x < X1 - 1.1; x += n) for (const z of [B + 0.95, ...(W ? [] : [h.yard - 1.1])]) if (free(x, z) && rnd() < 0.7) shrub(c, x, z, 0.42 + 0.3 * rnd(), pick(C, rnd()));
    for (const [x, z] of [[X0 + 3.2, h.yard - 4.6], [X1 - 3.2, h.yard - 4.6]]) if (free(x, z) && h.yard > 9 && !palms(h).some(q => Math.hypot(q[0] - x, q[1] - z) < 2.2)) { if (W) E.standard(c, x, under(c, x, z) - 0.2, z, 3.6, 1.25); }
    for (const [x, z] of [[X0 + 1.5, B + 1.4], [X1 - 1.5, B + 1.4], ...(W ? [] : [[-a - 0.9, 0.6], [a + 0.9, 0.6]])]) if (free(x, z)) { g.push(x, under(c, x, z), z); cypress(c, 0, 0, 0, 5 + 2 * rnd()); g.pop(); }
    if (near) { P.mailbox(c, e.drive[1] + 1.1 < X1 - 0.4 ? e.drive[1] + 1.1 : e.drive[0] - 1.1, h.yard + 0.22); if (h.back > 17) { const z = B + 3.2; for (const s of [-1, 1]) { g.push(s * 1.1, under(c, s * 1.1, z), z, s * 0.2); g.block(-0.3, 0.3, 0.3, 0.38, -0.9, 0.7, W ? SLAB : WOOD, 'frbltu'); for (const u of [-0.24, 0.24]) for (const v of [-0.8, 0.6]) g.block(u - 0.03, u + 0.03, -0.1, 0.3, v - 0.03, v + 0.03, WOOD, 'frbl'); g.pop(); } } }
}
const HEDGE = tile(L.LEAF, 0x9cc67c, 11);
export function palms(h) { const a = h.w / 2, e = h.entry, B = -h.d - h.back, D = e.court || e.drive, out = [], put = (x, z) => { if (!(x > D[0] - 1.1 && x < D[1] + 1.1 && z > e.drive[2]) && !(x > e.drive[0] - 1 && x < e.drive[1] + 1 && z > e.drive[2]) && !(z > 0 && Math.abs(x - e.door) < 3) && !h.basins.some(({ q }) => x > q[0] - 1.3 && x < q[1] + 1.3 && z > q[2] - 1 && z < q[3] + 1) && !(h.pool && Math.abs(x - h.pool.u) < h.pool.hx + 2.1 && Math.abs(z - h.pool.v) < h.pool.hz + 2)) out.push([x, z]); }; put(-a - h.l + 2, h.yard - 2.4); put(a + h.r - 2, h.yard - 2.4); put(-a - h.l + 1.9, B + 3.4 + h.seed % 3); put(a + h.r - 1.9, B + 4.4 + h.seed % 2); if (h.back > 17) put((h.seed % 7) - 3, B + 1.9); return out; }

export function villa(g, leaf, h, lod, ground) {
    const c = context(g, leaf, h, lod, ground), e = h.entry; h.V.forEach((v, i) => volume(c, v, i)); h.A.forEach(q => arcade(c, q));
    if (!h.A.length) { g.block(e.porch[0], e.porch[1], c.low - 0.3, -0.012, e.porch[2], e.porch[3], c.deckM, 'frlt'); if (lod && !h.V.some(v => v.P)) { g.block(e.porch[0] - 0.4, e.porch[1] + 0.4, 3.0, 3.16, e.z, e.porch[3] + 0.3, SLAB, 'frltu'); } }
    if (lod) E.steps(c, e.stair, c.white ? E.PALE : TERRA); garden(c, h);
}
// On the horizon: bodies with their windows in the picture of the wall, and roofs.
export function bare(g, leaf, h, ground, palette) {
    const c = context(g, leaf, h, 0, ground, palette), mid = h.f === 'mid';
    for (const v of h.V) { const y0 = v.y ? heightOf(h, v.y) : c.low - 0.4, y1 = topOf(h, v), q = Math.min(v.x1 - v.x0, v.z1 - v.z0); if (v.roof !== 'hip' && v.roof !== 'metal') g.top(v.x0, v.x1, v.z0, v.z1, y1, c.wall);
        const floor = v.y ? y0 : mid ? SHOP : 0, storey = mid ? UP : h.fh; for (let k = 0; k < 4; k++) onSide(c, v, k, l => { const n = Math.max(1, Math.round(l / 3.5)); g.face(0, l, y0, y1, 0, painted(k || !mid ? S.SASH : S.PAIR, c.col, h.seed + k * 31, l / n, storey), [[0, (y0 - floor) / storey], [n, (y0 - floor) / storey], [n, (y1 - floor) / storey], [0, (y1 - floor) / storey]]); });
        if (v.roof === 'hip' || v.roof === 'tiles' || v.roof === 'crown') hip(c, v, y1, q * 0.21, { over: 0.4 }); else if (v.roof === 'metal') E.metalRoof(c, v, y1); else if (v.roof === 'vault') vault(c, v, y1, 2.2); }
    if (h.pool) { const p = h.pool; g.top(p.u - p.hx, p.u + p.hx, p.v - p.hz, p.v + p.hz, p.y - h.y + 0.05, shine(0x3fb4cc, 60)); }
}
