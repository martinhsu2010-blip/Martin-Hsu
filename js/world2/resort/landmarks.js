// T-037: the landmarks of the cliff town: the striped cathedral, the brick church over the ravine, the church with the
// blue dome and its bell wall, the windmills, the bastion fort, the lights of the harbour and two hotels. Designs of
// their own, no copies. `solid` collects their colliders [x, y0, y1, z, half x, half z, turn] from the same numbers.
import { tile, mapped, dyed, pane, part, light, shine, room, L } from './geo.js';
import { T as TRADE } from '../shops.js';
import { LANDMARKS as K } from './plan.js';
import { dome } from './house.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const MARBLE = tile(L.MARBLE, 0xffffff, 40), TRIM = tile(L.PLASTER, 0xf1e8d6, 24), DARK = tile(L.PLASTER, 0x232625, 20), INK = 0x323a38, GOLD = shine(0xd8a83c, 110), LEAD = tile(L.PLASTER, 0x6f8797, 30), WHITE = tile(L.STUCCO, 0xfdfbf5, 52), BRICK = tile(L.BRICK, 0xd0906c, 16), CAP = tile(L.MARBLE, 0xf6ead4, 30), DOOR = c => dyed(L.DOOR, c);

// A place with its own axes: u right, v to the front (local z), y up from the ground.
function site(g, solid, { x, y, z, ry = 0 }) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (u, v, h) => [x + u * c + v * s, y + h, z - u * s + v * c];
    const o = {
        g, P, ry, x, y, z,
        quad: (a, b, c_, d, m, uv) => g.panel(P(...a), P(...b), P(...c_), P(...d), m, uv), tri: (a, b, c_, m) => g.facet(P(...a), P(...b), P(...c_), m),
        box(u, v, h0, h1, hu, hv, m, faces = 'frblt') { const p = P(u, v, (h0 + h1) / 2); g.box(p[0], p[1], p[2], hu, (h1 - h0) / 2, hv, m, ry, faces); },
        // Walls in light and dark courses of 0.55 m.
        striped(u, v, h0, h1, hu, hv, faces = 'frblt', top = CAP) {
            const m = dyed(L.CLOTH, INK), w = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 4; o.quad([a[0], a[1], h0], [b[0], b[1], h0], [b[0], b[1], h1], [a[0], a[1], h1], m, [[h0 / 4.4, 0], [h0 / 4.4, l], [h1 / 4.4, l], [h1 / 4.4, 0]]); };
            if (faces.includes('f')) w([u - hu, v + hv], [u + hu, v + hv]); if (faces.includes('r')) w([u + hu, v + hv], [u + hu, v - hv]); if (faces.includes('b')) w([u + hu, v - hv], [u - hu, v - hv]); if (faces.includes('l')) w([u - hu, v - hv], [u - hu, v + hv]);
            if (faces.includes('t')) o.quad([u - hu, v + hv, h1], [u + hu, v + hv, h1], [u + hu, v - hv, h1], [u - hu, v - hv, h1], top);
        },
        // Saddle roof along v over [u - hu, u + hu], with gables in material `m`.
        saddle(u, v0, v1, h, hu, rise, roof, m, over = 0.4) {
            const k = rise / hu, e = hu + over, y0 = h - over * k + 0.05, l = (v1 - v0) / 1.76, q = Math.hypot(e, rise) / 2.16, uv = [[0, q], [l, q], [l, 0], [0, 0]];
            o.quad([u + e, v1, y0], [u + e, v0, y0], [u, v0, h + rise + 0.05], [u, v1, h + rise + 0.05], roof, uv); o.quad([u - e, v0, y0], [u - e, v1, y0], [u, v1, h + rise + 0.05], [u, v0, h + rise + 0.05], roof, uv);
            if (m) { o.tri([u - hu, v1 - 0.02, h], [u + hu, v1 - 0.02, h], [u, v1 - 0.02, h + rise], m); o.tri([u + hu, v0 + 0.02, h], [u - hu, v0 + 0.02, h], [u, v0 + 0.02, h + rise], m); }
        },
        // Lean-to roof from the eaves at u0 up to the wall at u1, between v0 and v1.
        lean(u0, u1, v0, v1, h0, h1, roof) { const l = (v1 - v0) / 1.76, q = Math.hypot(u1 - u0, h1 - h0) / 2.16, uv = [[0, q], [l, q], [l, 0], [0, 0]]; u0 > u1 ? o.quad([u0, v1, h0], [u0, v0, h0], [u1, v0, h1], [u1, v1, h1], roof, uv) : o.quad([u0, v0, h0], [u0, v1, h0], [u1, v1, h1], [u1, v0, h1], roof, uv); },
        spire(u, v, h, r, tall, n, m) { const p = P(u, v, h); g.cylinder(p[0], p[1], p[2], r, 0, tall, n, m, false, ry + Math.PI / n); },
        drum(u, v, h0, h1, r0, r1, n, m, cap = true) { const p = P(u, v, h0); g.cylinder(p[0], p[1], p[2], r0, r1, h1 - h0, n, m, cap); },
        // Round-headed or pointed opening on a wall: `side` f, b, r or l of a box at distance d; filled with m, framed.
        arch(side, along, d, h, w, tall, m, { point = 0, trim = TRIM, out = 0.06, uv = null, rim = 0.18 } = {}) {
            const E = (a, k, t) => side === 'f' ? [a, d + t, k] : side === 'b' ? [-a, -d - t, k] : side === 'r' ? [d + t, -a, k] : [-d - t, a, k], n = 8, rise = w * (point ? 0.95 : 0.5), sp = h + tall - rise, A = [];
            for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, q = point ? Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 1.55)) : Math.sqrt(Math.max(0, 1 - t * t)); A.push([along + t * w / 2, sp + rise * q]); }
            const R = [[along - w / 2, h], ...A, [along + w / 2, h]], c0 = [along, h + tall * 0.4], uvOf = p => uv ? [mix(uv[0][0], uv[1][0], (p[0] - along) / w + 0.5), mix(uv[0][1], uv[2][1], (p[1] - h) / tall)] : [0, 0];
            for (let i = 0; i < R.length; i++) { const a = R[(i + 1) % R.length], b = R[i]; g.facet(P(...E(...c0, out)), P(...E(...a, out)), P(...E(...b, out)), m, uvOf(c0), uvOf(a), uvOf(b)); }
            if (trim) for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1], up = p => { const dx = p[0] - along, dy = Math.max(0, p[1] - sp), l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * rim, p[1] + dy / l * rim]; }, e = up(a), f = up(b); g.panel(P(...E(...a, out + 0.05)), P(...E(...b, out + 0.05)), P(...E(...f, out + 0.05)), P(...E(...e, out + 0.05)), trim); g.panel(P(...E(...e, out + 0.05)), P(...E(...f, out + 0.05)), P(...E(...f, 0)), P(...E(...e, 0)), trim); }
        },
        solid(u, v, h0, h1, hu, hv, t = 0) { if (solid) { const p = P(u, v, 0); solid.push([p[0], y + h0, y + h1, p[2], hu, hv, ry + t]); } }
    };
    return o;
}

function cathedral(g, solid, fine) {
    const s = site(g, solid, K.cathedral), T = mapped(L.TILES, 0xf0d8cc), nave = 6.2, aisle = 10.6, F = 17.5, B = -21, eave = 17, low = 9.5;
    // steps and plinth
    for (let i = 0; i < 4; i++) s.box(0, -1.7, -1.2, 0.72 - i * 0.18, aisle + 0.7 + i * 0.4, 20.0 + i * 0.4, tile(L.MARBLE, 0xe8dfd0, 40)); const y0 = 0.7;
    s.striped(0, (F + B) / 2, y0, low, aisle, (F - B) / 2, 'rbl'); s.striped(0, (F + B) / 2, low, eave, nave, (F - B) / 2 - 0.3, 'rbl');
    s.lean(aisle + 0.35, nave, B, F - 1, low - 0.15, low + 3.0, T); s.lean(-aisle - 0.35, -nave, B, F - 1, low - 0.15, low + 3.0, T); s.saddle(0, B, F - 0.6, eave, nave, 3.7, T, MARBLE);
    // transept, apse, dome on a colonnaded drum
    s.striped(0, -5, y0, eave, 15.4, 5.6, 'frbl'); { const r = 3.4; for (const q of [1, -1]) { const e = 6.0, k = r / 5.6, l = (15.8) / 1.76, uv = [[0, 3.1], [l, 3.1], [l, 0], [0, 0]], a = q * 15.8; s.quad(...(q > 0 ? [[0, -5 + e, eave - 0.2], [a, -5 + e, eave - 0.2], [a, -5, eave + r], [0, -5, eave + r]] : [[a, -5 + e, eave - 0.2], [0, -5 + e, eave - 0.2], [0, -5, eave + r], [a, -5, eave + r]]), T, uv); s.quad(...(q > 0 ? [[a, -5 - e, eave - 0.2], [0, -5 - e, eave - 0.2], [0, -5, eave + r], [a, -5, eave + r]] : [[0, -5 - e, eave - 0.2], [a, -5 - e, eave - 0.2], [a, -5, eave + r], [0, -5, eave + r]]), T, uv); const f = [[q * 15.38, -5 + q * 5.6, eave], [q * 15.38, -5 - q * 5.6, eave], [q * 15.38, -5, eave + r]]; s.tri(...f, MARBLE); void k; } }
    s.drum(0, B - 0.5, y0, 12, 4.6, 4.6, fine ? 14 : 8, MARBLE); s.spire(0, B - 0.5, 12, 4.9, 2.6, fine ? 14 : 8, T);
    { const n = fine ? 12 : 8, D = 5.6, h0 = eave + 2.2; s.drum(0, -5, h0 - 2, h0 + 1.2, 6.5, 6.5, n * 2, MARBLE); s.drum(0, -5, h0 + 1.2, h0 + 6, D - 0.6, D - 0.6, n * 2, tile(L.MARBLE, 0xd8cfc0, 30)); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI; s.drum(Math.sin(a) * D, -5 + Math.cos(a) * D, h0 + 1.2, h0 + 5.3, 0.24, 0.2, 5, CAP, false); if (i % 2 === 0) { const p = s.P(Math.sin(a) * (D - 0.55), -5 + Math.cos(a) * (D - 0.55), h0 + 3.2); g.box(p[0], p[1], p[2], 0.42, 1.3, 0.05, pane(i * 21, 0xb8a890), s.ry + a, 'f'); } } s.drum(0, -5, h0 + 5.3, h0 + 6.2, D + 0.5, D + 0.6, n * 2, CAP);
        const R = [], seg = fine ? 7 : 4, r = D + 0.05, H = 6.8, m = LEAD; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI / 2; R.push(Array.from({ length: n * 2 }, (_, k) => { const b = -k / n * Math.PI, q = Math.max(0.5, r * Math.cos(a)); return s.P(Math.cos(b) * q, -5 - Math.sin(b) * q * -1, h0 + 6.2 + H * Math.sin(a)); })); } g.loft(R, m);
        for (let k = 0; k < n; k++) { const b = k / n * TAU, P = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI / 2, q = Math.max(0.5, r * Math.cos(a)) + 0.04; P.push(s.P(Math.cos(b) * q, -5 + Math.sin(b) * q, h0 + 6.2 + H * Math.sin(a) + 0.03)); } g.tube(P, 0.13, 3, CAP); }
        const t = h0 + 6.2 + H; s.drum(0, -5, t - 0.2, t + 2.6, 0.9, 0.8, 8, CAP); s.spire(0, -5, t + 2.6, 1.1, 1.8, 8, LEAD); s.drum(0, -5, t + 4.3, t + 4.9, 0.28, 0.28, 8, GOLD); s.box(0, -5, t + 4.9, t + 6.1, 0.05, 0.05, GOLD); s.box(0, -5, t + 5.5, t + 5.62, 0.34, 0.05, GOLD); }
    // the front: three gables over three portals, a rose, pinnacles
    const f = F + 0.9; s.striped(0, F, y0, low + 1.5, aisle + 0.5, 0.9, 'frl'); s.striped(0, F, low + 1.5, eave + 1.8, nave + 0.6, 0.9, 'frlb');
    for (const [u, w, h, r] of [[0, nave + 0.6, eave + 1.8, 7.0], [-8.55, 2.55, low + 1.5, 5.4], [8.55, 2.55, low + 1.5, 5.4]]) { const a = [[u - w, f, h], [u + w, f, h], [u, f, h + r]], b = [[u + w, F - 0.9, h], [u - w, F - 0.9, h], [u, F - 0.9, h + r]]; s.tri(...a, tile(L.MARBLE, 0xf7e6c8, 30)); s.tri(...b, MARBLE); s.quad(a[1], b[0], b[2], a[2], CAP); s.quad(b[1], a[0], a[2], b[2], CAP); s.box(u, F, h + r - 0.2, h + r + 0.9, 0.16, 0.16, GOLD); s.tri([u - w * 0.55, f + 0.04, h + r * 0.12], [u + w * 0.55, f + 0.04, h + r * 0.12], [u, f + 0.04, h + r * 0.68], tile(L.STUCCO, 0xc9824e, 30)); s.drum(u, f - 0.1, h + r * 0.2, h + r * 0.44, w * 0.12, w * 0.12, 8, GOLD); }
    for (const [u, h] of [[-nave - 0.6, eave + 1.8], [nave + 0.6, eave + 1.8], [-aisle - 0.5, low + 1.5], [aisle + 0.5, low + 1.5]]) { s.striped(u, F, y0, h + 1.6, 0.75, 1.15, 'frblt'); s.box(u, F, h + 1.6, h + 3.2, 0.5, 0.5, CAP); s.spire(u, F, h + 3.2, 0.85, 3.6, 4, CAP); s.drum(u, F, h + 6.7, h + 7.0, 0.14, 0.14, 6, GOLD); }
    for (const [u, w, h] of [[0, 3.0, 7.6], [-7.6, 2.3, 5.8], [7.6, 2.3, 5.8]]) { s.arch('f', u, f, y0, w + 1.1, h + 1.1, DARK, { rim: 0.35, trim: CAP, out: 0.03 }); s.arch('f', u, f, y0, w, h, DOOR(0x6a3f26), { out: 0.12, rim: 0.26, trim: tile(L.STUCCO, 0xc98a5e, 20), uv: part(0, 0) }); }
    { const c = [0, eave - 1.9], R = 2.9, n = fine ? 16 : 10, Q = (r, a, o) => s.P(c[0] + Math.sin(a) * r, f + o, c[1] + Math.cos(a) * r); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; g.panel(Q(R + 0.55, b, 0.1), Q(R + 0.55, a, 0.1), Q(R, a, 0.1), Q(R, b, 0.1), CAP); g.panel(Q(R, b, 0.04), Q(R, a, 0.04), Q(0.7, a, 0.04), Q(0.7, b, 0.04), { ...pane(i * 37 & 255, [0x8fb0d8, 0xd88f8f, 0xe0c070, 0x90c0a0][i % 4]), k: 1, l: L.PLASTER, p: 150, c: tile(0, [0x2c4f86, 0x8a3040, 0xb98a34, 0x2f6b58][i % 4]).c }); g.facet(Q(0.7, b, 0.08), Q(0.7, a, 0.08), Q(0, 0, 0.08), CAP); if (fine) g.beam(Q(0.6, a, 0.1), Q(R + 0.1, a, 0.1), 0.07, CAP, 3); } }
    if (fine) for (const u of [-4.3, 4.3]) for (const h of [9.6, 12.7]) s.arch('f', u * 1.12, f, h, 0.9, 2.3, DARK, { rim: 0.12, trim: CAP });
    // side windows and buttresses
    for (const q of ['r', 'l']) for (let i = 0; i < 5; i++) { const v = [-17.5, -13, 3.6, 8, 12.4][i], a = q === 'r' ? -v : v; s.arch(q, a, aisle, 2.8, 1.3, 4.6, pane(i * 40 + 9, 0xb8a890), { point: 1, trim: CAP, uv: part(1, 1) }); s.arch(q, a, nave, low + 3.6, 1.2, 3.0, pane(i * 31, 0xb8a890), { point: 1, trim: CAP, uv: part(1, 1) }); if (fine) s.striped((q === 'r' ? 1 : -1) * (aisle + 0.35), v + 2.1, y0, low - 1.2, 0.4, 0.45); }
    // bell tower: more openings the higher one looks
    const tu = 14.6, tv = 9.6, w = 2.9, H = 40; s.striped(tu, tv, -1, H, w, w); for (let i = 0; i < 5; i++) { const h = 12 + i * 5.6, n = i + 1; s.box(tu, tv, h - 1.0, h - 0.72, w + 0.18, w + 0.18, CAP, 'frbltu'); for (const side of 'frbl') for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 4.6 / Math.max(2, n), g_ = site(g, null, { ...K.cathedral, x: s.P(tu, tv, 0)[0], z: s.P(tu, tv, 0)[2] }); if (fine || n < 4) g_.arch(side, o, w, h, Math.min(0.95, 3.4 / n), 3.0, DARK, { rim: 0.09, trim: CAP }); } }
    s.box(tu, tv, H, H + 0.7, w + 0.35, w + 0.35, CAP, 'frbltu'); s.spire(tu, tv, H + 0.7, w * 1.36, 9.5, 4, CAP); for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(tu + a * (w - 0.1), tv + b * (w - 0.1), H + 0.7, H + 2.4, 0.42, 0.42, CAP); s.spire(tu + a * (w - 0.1), tv + b * (w - 0.1), H + 2.4, 0.62, 2.6, 4, CAP); } s.drum(tu, tv, H + 10.0, H + 10.6, 0.26, 0.26, 8, GOLD);
    s.solid(0, (F + B) / 2, -1, eave, aisle + 0.6, (F - B) / 2 + 1.2); s.solid(0, -5, -1, eave, 15.4, 5.6); s.solid(tu, tv, -1, H, w, w); s.solid(0, B - 0.5, -1, 12, 4.4, 4.4);
}
function brick(g, solid, fine) {
    const s = site(g, solid, K.brick), T = mapped(L.TILES, 0xf0d0c0), hu = 6.2, F = 13, B = -12, h = 13.5, stone = tile(L.PLASTER, 0xe2cfa8, 24);
    s.box(0, 0.5, -9, 0.5, hu + 0.6, (F - B) / 2 + 0.6, tile(L.RUBBLE, 0xe2d2b4, 34)); s.box(0, (F + B) / 2, 0.5, h, hu, (F - B) / 2, BRICK, 'rbl'); s.box(0, F - 0.6, 0.5, h, hu + 0.4, 0.6, BRICK, 'frbl'); s.saddle(0, B, F - 1, h, hu, 4.6, T, BRICK);
    // stepped gable
    for (let i = 0; i < 5; i++) s.box(0, F - 0.6, h + i * 1.25, h + (i + 1) * 1.25, (hu + 0.4) * (1 - i / 5), 0.6, BRICK), s.box(0, F - 0.6, h + (i + 1) * 1.25 - 0.1, h + (i + 1) * 1.25 + 0.06, (hu + 0.4) * (1 - i / 5) + 0.08, 0.68, stone);
    s.arch('f', 0, F, 0.5, 2.6, 5.4, DOOR(0x4a2f20), { point: 1, trim: stone, rim: 0.4, uv: part(0, 0) }); { const R = 1.9, c = 10.6, n = 12, Q = (r, a, o) => s.P(Math.sin(a) * r, F + o, c + Math.cos(a) * r); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; g.panel(Q(R + 0.4, b, 0.1), Q(R + 0.4, a, 0.1), Q(R, a, 0.1), Q(R, b, 0.1), stone); g.facet(Q(R, b, 0.05), Q(R, a, 0.05), Q(0, 0, 0.05), pane(i * 19, 0xb09a80)); if (fine) g.beam(Q(0, a, 0.1), Q(R, a, 0.1), 0.06, stone, 3); } }
    for (const u of [-4.4, 4.4]) s.arch('f', u, F, 2.5, 1.2, 7.4, tile(L.BRICK, 0xa86a4c, 16), { point: 1, trim: stone, rim: 0.14, out: 0.02 }); for (const q of ['r', 'l']) for (let i = 0; i < 5; i++) { const v = -9.5 + i * 4.6; s.arch(q, q === 'r' ? -v : v, hu, 4, 1.3, 6.2, pane(i * 44 + 3, 0xb09a80), { point: 1, trim: stone, uv: part(1, 1) }); if (i) s.box((q === 'r' ? 1 : -1) * (hu + 0.4), v - 2.3, -6, 10.5, 0.45, 0.45, BRICK); }
    s.drum(0, B, -8, 10, 4.2, 4.2, fine ? 12 : 8, BRICK); s.spire(0, B, 10, 4.6, 2.6, fine ? 12 : 8, T);
    // campanile
    const u = -9.0, v = 4.2, w = 2.1, H = 29; s.box(u, v, -8, H, w, w, BRICK); for (const y of [10, 17, 24.2]) s.box(u, v, y, y + 0.26, w + 0.12, w + 0.12, stone, 'frbltu'); const c = s.P(u, v, 0), t = site(g, null, { ...K.brick, x: c[0], z: c[2] }); for (const q of 'frbl') { for (const o of [-0.85, 0.85]) t.arch(q, o, w, 24.8, 1.05, 3.4, DARK, { trim: stone, rim: 0.12 }); t.arch(q, 0, w, 18.4, 0.9, 2.6, DARK, { trim: stone, rim: 0.12 }); t.arch(q, 0, w, 11.4, 0.6, 2.0, DARK, { trim: stone, rim: 0.1 }); } s.box(u, v, H, H + 0.5, w + 0.3, w + 0.3, stone, 'frbltu'); s.spire(u, v, H + 0.5, w * 1.6, 3.6, 4, T); s.drum(u, v, H + 4, H + 4.4, 0.2, 0.2, 6, GOLD);
    s.solid(0, (F + B) / 2, -8, h, hu + 0.6, (F - B) / 2 + 0.3); s.solid(u, v, -8, H, w, w); s.solid(0, B, -8, 10, 3.8, 3.8);
}
function blue(g, solid, fine) {
    const s = site(g, solid, K.blue), B = tile(L.PLASTER, 0x1f5fae, 30), P = s.P(0, -1.5, 0), n = fine ? 22 : 12, gold = tile(L.PLASTER, 0xf0dca8, 24);
    s.box(0, -1, -4, 0.35, 6.6, 8.2, tile(L.RUBBLE, 0xf4eee2, 34)); s.box(0, -1.5, 0.35, 7.2, 4.6, 6.4, WHITE); s.box(0, -1.5, 7.2, 7.5, 4.75, 6.55, WHITE, 'frbltu'); s.box(0, -1.5, 0.35, 6.0, 6.0, 3.0, WHITE); dome(g, P[0], K.blue.y + 7.4, P[2], 3.9, 2.0, n, fine ? 8 : 4, B, WHITE, TRIM);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, q = s.P(Math.sin(a) * 3.84, -1.5 + Math.cos(a) * 3.84, 8.4); g.box(q[0], q[1], q[2], 0.26, 0.55, 0.06, pane(i * 30, 0xbfc8d0), s.ry + a, 'f'); }
    { const p = s.P(0, -1.5, 13.5); g.box(p[0], p[1] + 0.55, p[2], 0.05, 0.6, 0.05, WHITE, s.ry); g.box(p[0], p[1] + 0.75, p[2], 0.3, 0.05, 0.05, WHITE, s.ry); }
    // side chapels with barrel vaults
    for (const q of [1, -1]) { const k = fine ? 8 : 5, R = 1.6, V = (a, v) => s.P(q * 5.2 + Math.cos(a) * R, v, 3.2 + Math.sin(a) * 1.2); s.box(q * 5.2, 2.6, 0.35, 3.2, R, 2.2, WHITE, 'frbl'); for (let i = 0; i < k; i++) { const a = i / k * Math.PI, b = (i + 1) / k * Math.PI; g.panel(V(a, 4.8), V(a, 0.4), V(b, 0.4), V(b, 4.8), WHITE); g.facet(s.P(q * 5.2, 4.8, 3.2), V(a, 4.8), V(b, 4.8), WHITE); } s.arch('f', q * 5.2, 4.8, 1.3, 0.8, 1.5, pane(q + 90, 0xe8e8f0), { uv: part(1, 0), trim: gold }); }
    // the front with its bell wall: three arches, three bells
    s.arch('f', 0, 4.9, 0.35, 1.7, 3.4, DOOR(0x1f63b5), { uv: part(0, 0), trim: gold, rim: 0.26 }); s.arch('f', 0, 4.9, 4.6, 1.0, 1.7, pane(7, 0xe8e8f0), { uv: part(1, 0), trim: gold });
    const y = 7.5, v = 4.55, d = 0.35, bell = shine(0xb08a3c, 90); s.box(0, v, y, y + 0.7, 3.6, d, WHITE); for (const u of [-3.25, -1.1, 1.1, 3.25]) s.box(u, v, y + 0.7, y + 3.0, 0.36, d, WHITE); s.box(0, v, y + 3.0, y + 3.7, 3.6, d, WHITE, 'frbltu'); for (const u of [-0.74, 0.74]) s.box(u, v, y + 3.7, y + 5.0, 0.3, d, WHITE); s.box(0, v, y + 5.0, y + 5.6, 1.04, d, WHITE, 'frbltu'); s.box(0, v, y + 5.6, y + 6.8, 0.05, 0.05, WHITE); s.box(0, v, y + 6.25, y + 6.37, 0.32, 0.05, WHITE); for (const [u, h] of [[-2.17, y + 1.7], [0, y + 1.7], [2.17, y + 1.7], [0, y + 4.0]]) { s.drum(u, v, h, h + 0.62, h > y + 3 ? 0.28 : 0.42, 0.18, 8, bell); s.box(u, v, h + 0.6, h + 1.35, 0.04, 0.04, DARK); }
    s.solid(0, -1.5, -4, 7.5, 4.7, 6.5); s.solid(0, -1.5, -4, 6, 6, 3); for (const q of [1, -1]) s.solid(q * 5.2, 2.6, -4, 4.3, 1.6, 2.2);
}
function mills(g, solid, fine) {
    for (const [x, z, y, ry] of K.mills) {
        const s = site(g, solid, { x, y, z, ry: ry - 1.35 }), n = fine ? 16 : 9; s.drum(0, 0, -3, 0.5, 3.5, 3.4, n, tile(L.RUBBLE, 0xf4eee2, 34)); s.drum(0, 0, 0.5, 7.2, 3.1, 2.65, n, WHITE, false); s.drum(0, 0, 7.2, 7.4, 2.85, 2.85, n, TRIM); s.spire(0, 0, 7.35, 3.15, 2.5, n, tile(L.TIMBER, 0xb09468, 12));
        s.arch('f', 0, 3.0, 0.5, 1.0, 2.1, DOOR(0x1f63b5), { uv: part(1, 0), out: 0.1 }); for (const h of [3.6, 5.6]) s.box(0, 2.86 - h * 0.012, h, h + 0.7, 0.32, 0.06, pane(h * 20, 0xe8e8f0), 'f'); g.beam(s.P(0, 1.4, 6.4), s.P(0, 3.75, 6.55), 0.14, tile(L.TIMBER, 0x6f5236, 14), 6);
        s.solid(0, 0, -3, 8, 2.5, 2.5); s.solid(0, 0, -3, 8, 2.5, 2.5, Math.PI / 4);
    }
}
function fort(g, solid, fine) {
    const s = site(g, solid, K.fort), m = tile(L.STONE, 0xe8d8b8, 44), T = mapped(L.TILES, 0xf4d8c8), cord = TRIM, X = 15, Z = 10.5, H = 8.5, O = 4.6;
    // The trace: a rectangle with four arrow bastions. Counter-clockwise seen from above.
    const b = (sx, sz) => { const c = [sx * X, sz * Z], P = [[c[0] - sx * 5.0, c[1]], [c[0] - sx * 3.4, c[1] + sz * O * 0.8], [c[0] + sx * O * 0.86, c[1] + sz * O * 0.86], [c[0] + sx * O * 0.8, c[1] - sz * 3.4], [c[0], c[1] - sz * 4.4]]; return sx * sz > 0 ? P : P.reverse(); }, ring = [...b(1, 1), ...b(1, -1), ...b(-1, -1), ...b(-1, 1)].map(([u, v]) => [Math.max(-20, Math.min(20, u)), v]);
    const N = ring.length, out = (k, o) => { const a = ring[(k + N - 1) % N], p = ring[k], c = ring[(k + 1) % N], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, e = n(a, p), f = n(p, c), h = [e[0] + f[0], e[1] + f[1]], d = 1 + e[0] * f[0] + e[1] * f[1]; return [p[0] + h[0] / Math.max(0.5, d) * o, p[1] + h[1] / Math.max(0.5, d) * o]; };
    const area = ring.reduce((t, p, i) => { const q = ring[(i + 1) % N]; return t + p[0] * q[1] - q[0] * p[1]; }, 0), sign = area > 0 ? 1 : -1;      // turn so that walls face outward
    const E = (k, o, h) => { const p = out((k + N) % N, o * -sign); return [p[0], p[1], h]; }, wallQ = (k, o0, h0, o1, h1, mt, flip) => { const a = E(k, o0, h0), b_ = E(k + 1, o0, h0), c = E(k + 1, o1, h1), d = E(k, o1, h1); (sign > 0) !== !!flip ? s.quad(b_, a, d, c, mt) : s.quad(a, b_, c, d, mt); };
    for (let k = 0; k < N; k++) { wallQ(k, 1.3, -12, 0, H, m); wallQ(k, 0.25, H, 0.25, H + 0.35, cord); wallQ(k, 0.25, H + 0.35, 0, H + 0.36, cord); wallQ(k, 0, H + 0.35, 0, H + 1.5, m); wallQ(k, 0, H + 1.5, -1.1, H + 1.5, cord); wallQ(k, -1.1, H + 0.2, -1.1, H + 1.5, m, true);
        const a = E(k, 0, 0), c = E(k + 1, 0, 0), l = Math.hypot(c[0] - a[0], c[1] - a[1]), t = Math.atan2(-(c[1] - a[1]), c[0] - a[0]); s.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -12, H + 1.5, l / 2, 0.9, t); if (fine && l > 3) for (let i = 0; i < Math.floor(l / 2.6); i++) { const q = (i + 0.5) / Math.floor(l / 2.6), p = s.P(mix(a[0], c[0], q), mix(a[1], c[1], q), H + 1.9); g.box(p[0], p[1], p[2], 0.72, 0.42, 0.55, m, s.ry + t); } }
    g.flat(ring.map(([u, v]) => { const p = s.P(u, v, 0); return [p[0], p[2]]; }), K.fort.y + H + 0.22, tile(L.PAVING, 0xe6d6b8, 34));
    // sentry turrets on the points of the bastions, the keep, the gate towards the square
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const u = sx * Math.min(19.4, X + O * 0.8), v = sz * (Z + O * 0.8); s.drum(u, v, H - 2.4, H - 0.6, 0.3, 1.25, 9, m, false); s.drum(u, v, H - 0.6, H + 3, 1.25, 1.2, 9, m, false); s.spire(u, v, H + 3, 1.6, 1.9, 9, T); }
    s.box(-3, -1.5, H, H + 6.4, 6.0, 3.8, tile(L.BRICK, 0xd49a74, 18)); s.saddle(-3, -5.3, 2.3, H + 6.4, 6.0, 2.6, T, BRICK); for (let i = 0; i < 4; i++) for (const h of [1.2, 4.0]) { const u = -7.5 + i * 3; s.box(u, 2.32, H + h - 0.12, H + h + 1.7, 0.66, 0.05, TRIM, 'f'); s.box(u, 2.36, H + h, H + h + 1.55, 0.5, 0.05, { ...pane(i * 30 + h), k: 3 }, 'f'); } s.drum(10, -2, H, H + 11, 2.2, 2.0, fine ? 12 : 8, m, false); s.drum(10, -2, H + 11, H + 11.5, 2.4, 2.4, fine ? 12 : 8, cord); s.spire(10, -2, H + 11.5, 2.7, 2.6, fine ? 12 : 8, T);
    s.box(0, Z + 0.2, -1.5, 5.6, 2.8, 1.0, TRIM); s.arch('f', 0, Z + 1.2, 0, 2.4, 3.8, DOOR(0x5a3a24), { uv: part(1, 1), trim: m, rim: 0.4 }); s.saddle(0, Z - 0.8, Z + 1.3, 5.6, 2.8, 1.4, CAP, TRIM); s.solid(0, Z + 0.2, -2, 6, 2.8, 1); s.solid(0, 0, -12, H, X, Z); s.solid(-3, -1.5, H, H + 7, 6, 3.8);
}
function lights(g, solid, fine) {
    for (const [k, H, r, c, glow] of [['light', 17, 1.75, 0xf6f1e4, 0xffe6b0], ['horn', 7.5, 1.2, 0x2f7f5f, 0x6bf0a8]]) {
        const s = site(g, solid, K[k]), n = fine ? 16 : 9; s.drum(0, 0, -0.5, 1.1, r * 1.35, r * 1.25, n, tile(L.STONE, 0xe4d8c0, 36)); if (k === 'light') for (let i = 0; i < 5; i++) s.drum(0, 0, 1.1 + i * (H - 1.1) / 5, 1.1 + (i + 1) * (H - 1.1) / 5, mix(r, r * 0.72, i / 5), mix(r, r * 0.72, (i + 1) / 5), n, tile(L.STUCCO, i % 2 ? 0xb8473a : c, 40), false); else s.drum(0, 0, 1.1, H, r * 0.8, r * 0.62, n, tile(L.STUCCO, c, 40), false);
        s.drum(0, 0, H, H + 0.3, r * 1.12, r * 1.2, n, TRIM); s.drum(0, 0, H - 0.4, H, r * 0.7, r * 1.1, n, TRIM, false); s.drum(0, 0, H + 0.3, H + 1.9, r * 0.52, r * 0.52, 10, light(glow, 140), false); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, u = Math.sin(a) * r * 0.62, v = Math.cos(a) * r * 0.62; s.box(u, v, H + 0.3, H + 1.9, 0.03, 0.03, DARK, 'frbl'); if (fine) g.beam(s.P(u * 1.75, v * 1.75, H + 1.2), s.P(Math.sin(a + TAU / 8) * r * 1.085, Math.cos(a + TAU / 8) * r * 1.085, H + 1.2), 0.03, DARK, 3); }
        s.spire(0, 0, H + 1.9, r * 0.8, 1.3, 10, tile(L.PLASTER, k === 'light' ? 0x8f3a30 : 0x24604a, 24)); s.arch('f', 0, r * 1.02, 1.1, 0.8, 1.9, DOOR(0x2a5a7a), { uv: part(1, 0) }); s.solid(0, 0, -1, H, r * 1.1, r * 1.1); s.solid(0, 0, -1, H, r * 1.1, r * 1.1, Math.PI / 4);
    }
}
// Hotels on the headlands: rooms in steps with balconies, a pool terrace towards the sea.
export const POOLS = ['hotelN', 'hotelS'].map(k => { const h = K[k], v = 8.2; return { kind: 'pool', x: h.x + v * Math.sin(h.ry), y: h.y + 0.12, z: h.z + v * Math.cos(h.ry), ry: h.ry, hx: 5.4, hz: 2.7, near: 90, key: k }; });
function hotels(g, solid, fine) {
    for (const k of ['hotelN', 'hotelS']) {
        const s = site(g, solid, K[k]), white = k === 'hotelN', M = white ? WHITE : tile(L.STUCCO, 0xf0d2a4, 40), T = mapped(L.TILES), stone = tile(L.RUBBLE, 0xeadcc0, 34), F = 3.3, rail = tile(L.PLASTER, white ? 0xf8f5ee : 0x3a4038, 20);
        s.box(0, 0, -10, 0.06, 13, 13.4, stone, 'frbl'); { const m = tile(L.PAVING, white ? 0xfbf7ee : 0xf0dcb8, 30), z0 = 8.2, a = 5.7, b = 3.0; for (const [u0, u1, v0, v1] of [[-13, 13, -13.4, z0 - b], [-13, 13, z0 + b, 13.4], [-13, -a, z0 - b, z0 + b], [a, 13, z0 - b, z0 + b]]) s.quad([u0, v1, 0.06], [u1, v1, 0.06], [u1, v0, 0.06], [u0, v0, 0.06], m); }
        for (const [u, v, hu, hv] of [[0, 13.3, 13, 0.14], [12.9, 5, 0.14, 8.3], [-12.9, 5, 0.14, 8.3]]) { s.box(u, v, 0.06, 0.9, hu, hv, white ? WHITE : TRIM); s.solid(u, v, -1, 1.0, hu, hv + 0.05); }
        const floors = 4, step = white ? 1.7 : 0, B = -11.4; for (let i = 0; i < floors; i++) {
            const v1 = 1.2 - i * step, hu = 12 - (white ? i * 1.2 : 0), y = 0.06 + i * F; s.box(0, (v1 + B) / 2, y, y + F, hu, (v1 - B) / 2, M); if (white) { s.box(0, (v1 + B) / 2, y + F, y + F + 0.12, hu + 0.12, (v1 - B) / 2 + 0.12, TRIM, 'frbltu'); }
            const n = white ? 7 - i : 7; for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * 3.2; if (i === 0 && !white) { const [m, uv] = room(TRADE.hotel, 0, n * 3.2, u + n * 1.6 - 1.15, u + n * 1.6 + 1.15, 0, 2.75, 0x4a3a2a); s.arch('f', u, v1, y, 2.3, 2.75, m, { uv, trim: TRIM }); } else if (white) s.arch('f', u, v1, y + 0.05, 1.7, 2.45, pane(i * 40 + j * 9), { uv: part(0, 1), trim: tile(L.PLASTER, 0x2a78c4, 20), rim: 0.12 }); else { s.box(u, v1 + 0.03, y + 0.1, y + 2.5, 0.78, 0.03, TRIM, 'f'); s.box(u, v1 + 0.06, y + 0.15, y + 2.4, 0.62, 0.03, pane(i * 40 + j * 9), 'f'); for (const q of [-1, 1]) s.box(u + q * 1.0, v1 + 0.05, y + 0.12, y + 2.42, 0.3, 0.04, tile(L.PLASTER, 0x3f7f63, 20), 'f'); s.box(u, v1 + 0.5, y - 0.02, y + 0.1, 1.05, 0.5, TRIM, 'frbltu'); s.box(u, v1 + 0.95, y + 0.95, y + 1.02, 1.05, 0.03, rail, 'frbltu'); if (fine) for (let q = 0; q < 11; q++) s.box(u - 1.0 + q * 0.2, v1 + 0.95, y + 0.1, y + 0.95, 0.014, 0.014, rail, 'fb'); } if (i) for (const q of ['b']) s.arch(q, u, -B, y + 0.9, 0.9, 1.4, pane(j * 12 + i), { uv: part(1, 0) }); }
            if (white && i) s.box(0, v1 + step - 0.12, y, y + 0.85, hu + 1.1, 0.09, WHITE);
        }
        const top = 0.06 + floors * F; if (white) { const p = s.P(-3.6, -8.2, 0); dome(g, p[0], K[k].y + top, p[2], 2.2, 0.9, fine ? 18 : 10, fine ? 6 : 3, tile(L.PLASTER, 0x1f5fae, 30), WHITE, TRIM); s.box(4, -8.4, top, top + 2.4, 2.6, 1.9, WHITE); } else { s.saddle(0, B - 0.4, 1.6, top, 12, 2.9, T, M, 0.5); s.box(0, -5, top, top + 5.4, 2.1, 2.1, M); s.spire(0, -5, top + 5.4, 3.4, 2.2, 4, T); }
        s.solid(0, (1.2 + B) / 2, -10, top, 12, (1.2 - B) / 2); s.solid(0, 0, -10, -0.12, 13, 13.4);
    }
}
// The sails of a windmill in the plane z = 0, turned by the shader.
export function sails(g, fine) { const n = fine ? 10 : 8, wood = tile(L.TIMBER, 0x8a6a46, 14), cloth = tile(L.PLASTER, 0xfbf7ea, 20); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + TAU / n * 0.72, p = (r, t, z = 0) => [Math.sin(t) * r, Math.cos(t) * r, z]; g.beam(p(0, 0), p(4.6, a), 0.05, wood, 3); const A = p(0.7, a, 0.06), B = p(4.5, a, 0.02), C = p(3.0, b, 0.12); g.facet(B, A, C, cloth); g.facet(A, B, C, cloth); } g.cylinder(0, 0, 0, 0.01, 0.01, 0.01, 3, wood); }
// `part`: one mesh each, so that what lies behind the camera is not drawn.
const PARTS = [[cathedral, brick], [blue, mills], [fort, lights], [hotels]];
export function buildLandmarks(g, fine, solid = null, part = -1) { PARTS.forEach((P, i) => { if (part < 0 || part === i) for (const f of P) f(g, solid, fine); }); return g; }
