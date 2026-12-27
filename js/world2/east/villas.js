// T-051: the pool villas of Palm Harbour. plan.js holds the ten designs as volumes, arcades and galleries; here they get walls with
// real openings, tiled roofs, balconies, chimneys, and the plot round them its wall, gate, drive with a car, pool, terrace, palms.
// Parts are those of the low houses of Golden Shore (../westcoast/parts.js). Frame: front at z = 0, +z to the street, y from the floor.
import { tile, light, shine, pick, lin, L } from '../westcoast/geo.js';
import * as P from '../westcoast/parts.js';
import { archRow, shed, palm, umbrella, parked } from '../westcoast/homes.js';
import { poolside, cypress } from '../westcoast/landmarks.js';
import { scene } from '../westcoast/pieces.js';
import { FH, SHOP, UP, heightOf, top, walls } from './plan.js';

const { WHITE, IRON, CON, WOOD, STEEL, TAU, F, clamp, facade, onSide, glass, plinth, hip, gable, rail, railZ, stoop, chimney, under, fence, hedge, shrub } = P;
// Walls: sand, cream, ochre, blush, white; the shutters and doors that go with them; roof tiles.
const WALL = [[0xfaf0d8, 0x2f6a5c], [0xfdf7ea, 0x7a4a2c], [0xf3ddb0, 0x3a5f7c], [0xf6ded0, 0x4d6a48], [0xfcf2dc, 0x9a5a34], [0xf0d2a4, 0x2e5a56], [0xfffdf6, 0x3f7390], [0xf7e2ba, 0x6a3f2a], [0xf4eadc, 0x566a44], [0xfbe8cc, 0x8a4a36]], TILES = [0xc87850, 0xbc6c4a, 0xd48a5e, 0xb87a5c];
export const TERRA = tile(L.CERAMIC, 0xc98a64, 18, 1, 30), POT = tile(L.PLASTER, 0xb8643e, 10), METAL = tile(L.SHUTTER, 0x8aa4ba, 9, 1, 60), SLAB = tile(L.PLASTER, 0xf6f3ea, 26);
export function context(g, leaf, h, lod, ground, palette = WALL, white = false) {
    const [wall, acc] = white ? [0xf7f5ef, 0x3c4a54] : palette[h.col % palette.length], v = 0.98 + 0.06 * ((h.seed % 13) / 12), col = lin(wall).map(q => q * v), c = scene(g, leaf, lod, h.seed & 0xffff, ground, { accent: acc, low: h.low, wall: tile(L.PLASTER, col, 78, 1, 8) }), roof = lin(TILES[h.roof % 4]);
    return Object.assign(c, { h, col, clay: true, roof, ridge: tile(L.PLASTER, roof.map(q => q * 0.8), 10), gutter: tile(L.PLASTER, 0x7a4a30, 20), base: tile(L.STONE, white ? 0xd8d4c8 : 0xcdb892, 14), trim: white ? SLAB : tile(L.PLASTER, 0xf8efdc, 24), sash: white ? tile(L.PLASTER, 0x3a434a, 24) : tile(L.PLASTER, acc, 24), white, shutter: white ? 0 : acc });
}
// Openings of one storey over a wall of length l.
function holes(c, k, l, y, o = {}) {
    const out = [], row = (gap, f) => { const n = Math.max(1, Math.floor(l / gap)); for (let i = 0; i < n; i++) { const x = l * (i + 0.5) / n; if (o.free && !o.free(x, l / n)) continue; out.push(f(x, l / n)); } };
    if (k === 'w') row(2.9, (x, s) => ({ x, y: y + 0.85, w: 1.1, h: 1.45, k: 'win', v: 1, q: 2, shut: s > 2.7 && c.shutter && !o.plain ? c.shutter : 0, trim: c.trim, bare: s > 2.7 }));
    else if (k === 'a') row(2.7, x => ({ x, y: y + 0.55, w: 1.15, h: 1.95, k: 'arch', v: 1, q: 2, trim: c.trim }));
    else if (k === 'f') row(3.3, x => ({ x, y: y + 0.06, w: 1.5, h: 2.25, k: 'win', v: 1, q: 1, bare: 0, out: 1 }));
    else if (k === 'g') row(3.1, (x, s) => ({ x, y: y + 0.1, w: s - 0.4, h: 2.45, k: 'win', v: s > 2.6 ? 2 : 1, q: 0, bare: 1, wide: 1 }));
    return out;
}
function volume(c, v, i) {
    const { h, g, lod } = c, hw = h.w / 2, e = h.entry, y0 = heightOf(h, v.y || 0), y1 = heightOf(h, top(v)), hide = v.hide || '', list = (S, l, side) => { const H = []; for (let k = 0; k < v.n; k++) { let s = S[k] || 'w'; if (s === 'G' || s === 'D') s = '-'; H.push(...holes(c, s, l, y0 + k * FH, side)); } return H; };
    onSide(c, v, 0, l => {
        const at = x => x + v.x0, door = i === 0 && Math.abs(v.z1 - e.z) < 0.05 || v.f && v.f[0] === 'D', gar = e.garage && Math.abs(v.z1 - e.garage.z) < 0.05 && e.garage.x > v.x0 && e.garage.x < v.x1 && !v.y, H = list(v.f || [], l, { free: (x, s) => { const X = at(x); return !(v.fx && (X < v.fx[0] || X > v.fx[1])); } }).filter(o => !(o.y < y0 + 2.6 && (door && Math.abs(at(o.x) - e.door) < 1.1 + o.w / 2 || gar && Math.abs(at(o.x) - e.garage.x) < e.garage.w / 2 + 0.35 + o.w / 2)));
        if (door) H.push({ x: e.door - v.x0, y: 0, w: c.white ? 1.5 : 1.35, h: 2.55, k: 'door', pic: c.white ? 'DOOR' : 'PLANK', arch: !c.white, c: c.white ? 0x6a4a34 : 0x7a4f30, deep: 0.32, no: 0 }); if (gar) H.push({ x: e.garage.x - v.x0, y: 0.02, w: e.garage.w, h: 2.3, k: 'garage', c: c.white ? 0x59636a : 0x8a6244 });
        facade(c, 0, l, y0, y1, H); balconies(c, H, y0);
    });
    if (!hide.includes('b')) onSide(c, v, 2, l => { const H = list(v.b || ['w', 'w', 'w'], l, {}); facade(c, 0, l, y0, y1, H); balconies(c, H, y0); });
    for (const [k, n] of [[1, 'r'], [3, 'l']]) if (!hide.includes(n)) onSide(c, v, k, l => facade(c, 0, l, y0, y1, l > 2.2 ? list(['w', 'w', 'w'], l, { plain: 1 }) : []));
    if (!v.y) plinth(c, { ...v, z1: v.z1 - (i ? 0.02 : 0) }, c.base, 0.0); if (lod && !c.white) { for (let k = 1; k < v.n; k++) if (v.band || k === 1 && v.n > 1) { const y = y0 + k * FH; g.block(v.x0 - 0.05, v.x1 + 0.05, y - 0.1, y + 0.06, v.z0 - 0.05, v.z1 + 0.05, c.trim, 'frbltu'); } if (lod === 2) for (const [x, s] of [[v.x0, 1], [v.x1, -1]]) for (let y = y0 + 0.1, n = 0; y < y1 - 0.5 && n < 12 && v.band; y += 0.62, n++) g.block(x - (s > 0 ? 0.04 : 0.5), x + (s > 0 ? 0.5 : 0.04), y, y + 0.42, v.z1 - 0.3, v.z1 + 0.04, c.trim, 'frltu'); }
    void hw; roofOf(c, v, y1, i);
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
    const { g, lod, h } = c, w = v.x1 - v.x0, d = v.z1 - v.z0, U = { ...c, low: v.y ? y - 3 : c.low };
    if (v.roof === 'hip') hip(U, v, y, Math.min(w, d) / 2 * 0.44, { over: 0.55 });
    else if (v.roof === 'gx') { g.push(0, 0, (v.z0 + v.z1) / 2, Math.PI / 2); const q = v.deep ? v.deep / 2 : 0; g.push(-q, 0, 0); gable(U, d / 2 + q, v.x0, v.x1, y, (d / 2 + q) * 0.42, { over: 0.5, front: 0.4, back: 0.4, ends: q ? 0 : 1, vent: 'round', down: -1 }); if (q) for (const [x, s] of [[v.x0, -1], [v.x1, 1]]) { const a = d / 2 + q, r = a * 0.42; s > 0 ? g.tri([-a, y, x], [a, y, x], [0, y + r, x], c.wall) : g.tri([a, y, x], [-a, y, x], [0, y + r, x], c.wall); } g.pop(); g.pop(); }
    else if (v.roof === 'gz') { g.push((v.x0 + v.x1) / 2, 0, 0); gable(U, w / 2, v.z0, v.z1, y, w / 2 * 0.46, { over: 0.45, front: 0.45, back: 0.35, vent: 'round', down: -1 }); g.pop(); }
    else if (v.roof === 'vault') vault(c, v, y, v.low ? w * 0.2 : w * 0.24);
    else if (v.roof === 'sail') sail(c, v, y);
    else if (v.roof === 'terrace') terrace(c, v, y, i);
    if (i === 0 && !c.white && (v.roof === 'hip' || v.roof === 'gx')) chimney(U, v.x0 + w * (h.flip > 0 ? 0.22 : 0.78), v.z0 + d * 0.3, y, y + Math.min(w, d) * 0.22 + 1.1, 0.85, 0.7, c.wall);
}
// A flat roof one can sit on: tiles, low wall or rail, pots, a parasol or a pergola.
function terrace(c, v, y, i) {
    const { g, lod, h } = c, { x0, x1, z0, z1 } = v, w = x1 - x0, d = z1 - z0; g.top(x0, x1, z0, z1, y, c.white ? tile(L.PLAZA, 0xe6e0d2, 24) : TERRA); if (!lod) { g.block(x0, x1, y, y + 0.4, z1 - 0.2, z1, c.wall, 'frbt'); return; }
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
    const { g, lod, h } = c, w = q.x1 - q.x0, n = Math.max(2, Math.round(w / 2.7)); g.block(q.x0, q.x1, Math.min(c.low - 0.3, -0.2), 0, q.z0, q.z1, TERRA, 'frlt'); if (!lod) { g.block(q.x0, q.x1, 0.0, FH, q.z0, q.z1, c.wall, 'rl'); g.face(q.x0, q.x1, FH - 0.75, FH, q.z1, c.wall); q.top === 'terrace' ? g.top(q.x0, q.x1, q.z0, q.z1, FH, TERRA) : shed(c, q.x0, q.x1, q.z0, q.z1 + 0.4, FH + 0.75, FH); return; }
    archRow(c, q.x0, q.x1, n, 0, FH - 0.2, q.z1, 0.34); g.under(q.x0, q.x1, q.z0, q.z1, FH - 0.2, c.trim); if (lod === 2) for (let i = 0; i < n; i += 2) P.lamp({ ...c }, q.x0 + w * (i + 0.5) / n, 2.45, q.z0 + 0.02);
    if (q.top === 'terrace') { terrace(c, { ...q, roof: 'terrace' }, FH, 7); g.block(q.x0, q.x1, FH - 0.2, FH, q.z0, q.z1, c.wall, 'frl'); } else { g.block(q.x0, q.x1, FH - 0.2, FH, q.z0, q.z1, c.wall, 'frl'); shed(c, q.x0 - 0.3, q.x1 + 0.3, q.z0, q.z1 + 0.45, FH + 0.85, FH + 0.02); }
    void h;
}
function gallery(c, q) { const { g, lod } = c; g.block(q.x0, q.x1, Math.min(c.low - 0.3, -0.2), 0, q.z0, q.z1, TERRA, 'frlt'); g.block(q.x0, q.x1, FH - 0.18, FH, q.z0, q.z1, WOOD, lod ? 'frltu' : 'frlt'); if (!lod) return; for (let i = 0; i <= 4; i++) { const x = q.x0 + 0.12 + (q.x1 - q.x0 - 0.24) * i / 4; g.block(x - 0.09, x + 0.09, 0, FH * 2 - 0.1, q.z1 - 0.23, q.z1 - 0.05, WOOD, 'frbl'); if (lod === 2) for (const y of [FH - 0.18, FH * 2 - 0.12]) for (const s of [-1, 1]) if (i + s >= 0 && i + s <= 4) g.rod([x, y - 0.5, q.z1 - 0.14], [x + s * 0.5, y, q.z1 - 0.14], 0.04, WOOD, 4); } g.block(q.x0, q.x1, FH * 2 - 0.2, FH * 2 - 0.02, q.z1 - 0.24, q.z1 - 0.04, WOOD, 'frbltu'); const W = { ...c, trim: WOOD }; rail(W, q.x0, q.x1, FH, q.z1 - 0.12, 0.95); for (const x of [q.x0 + 0.04, q.x1 - 0.04]) railZ(W, x, q.z0, q.z1 - 0.12, FH, 0.95); }

// ---- the plot
function garden(c, h) {
    const { g, lod, rnd, leaf } = c, e = h.entry, a = h.w / 2, X0 = -a - h.l, X1 = a + h.r, B = -h.d - h.back, near = lod === 2;
    if (h.pool) { const p = h.pool; g.push(p.u, p.y - h.y, p.v); const w = c.wall; c.wall = tile(L.PLASTER, 0xe8dcc4, 24); if (lod) poolside({ ...c, wall: c.wall }, p); else { const X = p.hx + 1.7, Z = p.hz + 1.6; g.block(-X, X, p.low - 0.4, 0, -Z, Z, tile(L.CERAMIC, 0xe6d2b4, 22), 'frblt'); g.top(-p.hx, p.hx, -p.hz, p.hz, 0.03, shine(0x3fb4cc, 60)); } c.wall = w; g.pop(); }
    if (!lod) { for (const [x, z] of palms(h)) palm(c, x, under(c, x, z), z, 7 + (h.seed + x * 3 & 3), 1); const m = c.white ? SLAB : c.wall; for (const [x0, z0, x1, z1, k, q] of walls(h)) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 9); for (let i = 0; i < n; i++) { const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], r = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], y = under(c, ...p), Y = under(c, ...r), M = k === 'hedge' ? HEDGE : m; g.quad([p[0], y - 0.4, p[1]], [r[0], Y - 0.4, r[1]], [r[0], Y + q, r[1]], [p[0], y + q, p[1]], M); g.quad([r[0], Y - 0.4, r[1]], [p[0], y - 0.4, p[1]], [p[0], y + q, p[1]], [r[0], Y + q, r[1]], M); } } return; }
    // Terrace behind the house.
    { const [x0, x1, z0, z1] = e.deck; g.block(x0, x1, c.low - 0.3, 0, z0, z1, TERRA, 'rblt'); if (near) { const y = Math.min(-0.02, under(c, 0, z0 - 0.7)); g.block(x0, x1, Math.min(c.low, y) - 0.2, y / 2, z0 - 0.35, z0, TERRA, 'rblt'); } if (h.seed % 3) pergola(c, x0 + 0.3, x0 + Math.min(4.6, (x1 - x0) * 0.55), z0 + 0.3, z1 - 0.12, 0); const x = x1 - 1.6; umbrella(c, x, 0, z0 + 1.35, [0xf0e6cf, 0xe8704a, 0x2a6a8c, 0xf6f2e6, 0xd8a03a][h.seed % 5], 1.3, 2.3); if (near) seats(c, x, 0, z0 + 1.35); }
    for (const [x0, z0, x1, z1, k, q] of walls(h)) { if (k === 'hedge') hedge(c, [x0, z0], [x1, z1], q, 0.7); else fence(c, [x0, z0], [x1, z1], 'wall', q); }
    // Gate posts with their lamps; an iron gate that stands open.
    const Z = h.yard - 0.22, m = c.white ? SLAB : c.wall; for (const [p, w] of [[e.drive, 1], [e.path, 0]]) if (p) for (const x of [p[0] - 0.4, p[1] + 0.4]) { const y = under(c, x, Z); g.block(x - 0.24, x + 0.24, y - 0.3, y + 1.75, Z - 0.24, Z + 0.24, m, 'frbl'); g.block(x - 0.3, x + 0.3, y + 1.75, y + 1.86, Z - 0.3, Z + 0.3, c.trim, 'frbltu'); g.block(x - 0.12, x + 0.12, y + 1.86, y + 2.14, Z - 0.12, Z + 0.12, light(0xffdca8, 170), 'frblt'); if (near && w) { const s = x < (p[0] + p[1]) / 2 ? 1 : -1; railZ(c, x + s * 0.26, Z - 1.6, Z - 0.1, y + 0.08, 1.3, { iron: 1 }); } }
    // A car in the drive.
    if (h.seed % 5) parked(c, (e.drive[0] + e.drive[1]) / 2, h.yard - 3.55, h.seed & 8 ? 0 : Math.PI);
    for (const [x, z] of palms(h)) { palm(c, x, under(c, x, z), z, 6.5 + (h.seed + x * 3 & 3) + rnd(), 1); if (near) { const y = under(c, x, z); g.cylinder(x, y - 0.1, z, 0.75, 0.75, 0.16, 10, tile(L.BARK, 0x8a7a6a, 5)); for (let i = 0; i < 4; i++) shrub(c, x + Math.sin(i * 1.6) * 0.6, z + Math.cos(i * 1.6) * 0.6, 0.3, [0xffffff, 0xffc8d8, 0xfff0b0][(h.seed + i) % 3]); } }
    // Beds along the walls: shrubs, flowering bushes, a cypress in the corner.
    const free = (x, z) => !(z > -h.d - 0.4 && z < 0.4 && Math.abs(x) < a + 0.4) && !(x > e.drive[0] - 0.7 && x < e.drive[1] + 0.7 && z > e.drive[2] - 0.5) && !(e.path && z > 0 && Math.abs(x - e.door) < 1.3) && !(h.pool && Math.abs(x - h.pool.u) < h.pool.hx + 2 && Math.abs(z - h.pool.v) < h.pool.hz + 2), C = [0xffffff, 0xf0ffd0, 0xffb8d0, 0xffe0a0, 0xe0c8ff], n = near ? 1.5 : 3; void leaf;
    for (let x = X0 + 1; x < X1 - 0.8; x += n) { for (const z of [B + 0.85, h.yard - 1.0]) if (free(x, z) && rnd() < 0.72) shrub(c, x, z, 0.4 + 0.28 * rnd(), pick(C, rnd())); } for (let z = B + 2; z < h.yard - 2; z += n * 1.3) for (const x of [X0 + 0.85, X1 - 0.85]) if (free(x, z) && rnd() < 0.55) shrub(c, x, z, 0.4 + 0.25 * rnd(), pick(C, rnd()));
    for (const [x, z] of [[X0 + 1, B + 1.2], [X1 - 1, B + 1.2]]) if (free(x, z) && !c.white) { g.push(x, under(c, x, z), z); cypress(c, 0, 0, 0, 5 + 2 * rnd()); g.pop(); }
    if (near) { P.mailbox(c, e.drive[1] + 1.05 < X1 - 0.4 ? e.drive[1] + 1.05 : e.drive[0] - 1.05, h.yard + 0.22); P.bins(c, h.flip > 0 ? -a - 1.9 : a + 0.7, -h.d * 0.7, 2); if (h.back > 17) { const z = B + 3.2; for (const s of [-1, 1]) { g.push(s * 1.1, under(c, s * 1.1, z), z, s * 0.2); g.block(-0.3, 0.3, 0.3, 0.38, -0.9, 0.7, c.white ? SLAB : WOOD, 'frbltu'); for (const u of [-0.24, 0.24]) for (const v of [-0.8, 0.6]) g.block(u - 0.03, u + 0.03, -0.1, 0.3, v - 0.03, v + 0.03, WOOD, 'frbl'); g.pop(); } } }
}
const HEDGE = tile(L.GRASS, 0xa8bc90, 9);
export function palms(h) { const a = h.w / 2, e = h.entry, B = -h.d - h.back, out = [], put = (x, z) => { if (!(x > e.drive[0] - 1.1 && x < e.drive[1] + 1.1 && z > e.drive[2]) && !(e.path && z > 0 && Math.abs(x - e.door) < 1.7) && !(h.pool && Math.abs(x - h.pool.u) < h.pool.hx + 2.1 && Math.abs(z - h.pool.v) < h.pool.hz + 2)) out.push([x, z]); }; put(-a - h.l + 1.9, h.yard - 2.2); put(a + h.r - 1.9, h.yard - 2.2); put(-a - h.l + 1.8, B + 3.4 + h.seed % 3); put(a + h.r - 1.8, B + 4.4 + h.seed % 2); if (h.back > 17) put((h.seed % 7) - 3, B + 1.9); return out; }

export function villa(g, leaf, h, lod, ground) {
    const c = context(g, leaf, h, lod, ground, WALL, !!(h.kit === 4 || h.kit === 9)), e = h.entry; h.V.forEach((v, i) => volume(c, v, i)); h.A.forEach(q => arcade(c, q)); h.G.forEach(q => gallery(c, q));
    for (const q of h.S) { g.block(q.x0, q.x1, q.y - 0.22, q.y, q.z0, q.z1, SLAB, 'frltu'); if (lod) { rail(c, q.x0, q.x1, q.y, q.z1 - 0.08, 0.95, { iron: 1 }); for (const x of [q.x0 + 0.04, q.x1 - 0.04]) railZ(c, x, q.z0, q.z1 - 0.08, q.y, 0.95, { iron: 1 }); for (const x of [q.x0 + 0.25, q.x1 - 0.25]) g.cylinder(x, 0 - 0.4, q.z1 - 0.3, 0.13, 0.13, q.y + 0.2, lod === 2 ? 10 : 6, SLAB, false); } }
    if (!h.A.length && !h.G.length) { g.block(e.porch[0], e.porch[1], c.low - 0.3, 0, e.porch[2], e.porch[3], TERRA, 'frlt'); if (lod && !c.white && !h.S.length) shed(c, e.porch[0], e.porch[1], e.z, e.porch[3], 3.0, 2.72); else if (lod && !h.S.length) g.block(e.porch[0] - 0.4, e.porch[1] + 0.4, 2.8, 2.96, e.z, e.porch[3] + 0.3, SLAB, 'frltu'); }
    if (lod) stoop(c, e.door, 1.15, 0, e.stair.z0, e.stair.z1, e.stair.y1, { side: 'open', m: TERRA }); garden(c, h);
}
// On the horizon: bodies and roofs.
export function bare(g, leaf, h, ground) {
    const c = h.f === 'mid' ? context(g, leaf, h, 0, ground, undefined, false) : context(g, leaf, h, 0, ground, WALL, h.kit === 4 || h.kit === 9);
    for (const v of h.V) { const y0 = v.y ? heightOf(h, v.y) : c.low - 0.4, y1 = heightOf(h, top(v)), m = c.wall; g.block(v.x0, v.x1, y0, y1, v.z0, v.z1, m, v.roof === 'hip' ? 'frbl' : 'frblt'); if (v.roof === 'hip' || v.roof === 'tiles' || v.roof === 'crown') hip(c, v, y1, Math.min(v.x1 - v.x0, v.z1 - v.z0) * 0.21, { over: 0.4 }); else if (v.roof === 'gx' || v.roof === 'gz') hip(c, v, y1, 2, { over: 0.4 }); else if (v.roof === 'vault') vault(c, v, y1, 2.4); }
    if (h.pool) { const p = h.pool; g.top(p.u - p.hx, p.u + p.hx, p.v - p.hz, p.v + p.hz, p.y - h.y + 0.05, shine(0x3fb4cc, 60)); }
}
void WHITE; void CON; void STEEL; void TAU; void glass; void SHOP; void UP;
