// T-032 L3b-1: the embankments of the great river, from its plan (plan.js): walls, walks, lawns, steps, lower
// quays, landing stages, lookouts and the two bastions with their light towers.
import { LAYER } from '../cbd/plan.js';
import { mat, plain, STEEL, GLOW, WHITE } from '../cbd/geometry.js';
import { axes } from '../cbd/axes.js';
import { TOP, RIVER2S, FEATURES, BASTION, LOWER, PIER, GRAND, ROUND, frame, openings, bastionArc, bin } from './plan.js';
import { TAU, COPE, KERB, PAVE, SETTS, GRAVEL, LAWN, HEDGE, STEP, RISER, ROCK, MOSS, SLATE, LICHEN, PLANK, PILE, IRON, COPPER, CREAM, SOIL, GLASS, PANES, WARM, hash, band, flat, face, coping, ring, pie, balustrade, balusters, flight, handrail, sideFace, buoy, reeds, boulder, posy } from './stone.js';

const { west: X0, east: X1 } = RIVER2S;
// Points of a wall in the direction of u, about `step` apart, with the normal over the water and the arc length.
function wall(side, a, b, step) {
    const n = Math.max(1, Math.ceil((b - a) / step)), P = [];
    for (let k = 0; k <= n; k++) { const x = a + (b - a) * (side === 'N' ? k : n - k) / n, f = frame(side, x); P.push({ x: f.x, z: f.z, nx: f.nx, nz: f.nz, s: 0 }); }
    for (let k = 1; k <= n; k++) P[k].s = P[k - 1].s + Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z);
    return P;
}
// Stretches of a wall without openings, as x ranges.
function closed(side, a, b) {
    const cut = FEATURES.filter(f => f.side === side).flatMap(f => openings(f).map(([u, v]) => side === 'N' ? [f.x + u, f.x + v] : [f.x - v, f.x - u])).sort((p, q) => p[0] - q[0]), out = [];
    let x = a;
    for (const [p, q] of cut) { if (p > x) out.push([x, Math.min(p, b)]); x = Math.max(x, q); }
    if (x < b) out.push([x, b]);
    return out.filter(([p, q]) => q - p > 0.2);
}
// ---- what is always drawn: g ground, s stone
export function* bankSteps(g, s, ground, lamps, base, low) {
    const long = low ? 24 : 16;
    // Walls, copings.
    for (const side of ['N', 'S']) {
        const P = wall(side, X0, side === 'N' ? 372 : X1, side === 'N' ? 12 : 8);
        face(s, P, 0.1, TOP - 0.2);
        for (const [a, b] of closed(side, X0, side === 'N' ? 370.5 : 385)) coping(s, wall(side, a, b, side === 'N' ? 48 : 16), 0, TOP);
        yield;
    }
    // Walks: a granite edge, paving, gravel under the second row of trees, a hedge, the lawn.
    const land = (x, z) => ground(x, z) + 0.07;
    const S = wall('S', X0, X1, long), W = wall('N', X0, -360, long), E = 0.02;
    for (const [P, lawn] of [[S, 28], [W, 21]]) {
        flat(g, P, -0.9, 0.1, TOP, TOP, KERB); flat(g, P, -8.4, -0.9, TOP, TOP, PAVE); flat(g, P, -10.8, -8.4, TOP, TOP, GRAVEL); flat(g, P, -12, -10.8, TOP, TOP, PAVE); flat(g, P, -12.3, -12, TOP, TOP, KERB);
        flat(g, P, -16, -12.3, land, TOP - E, LAWN); flat(g, P, -22, -16, land, land, LAWN); if (lawn > 22) flat(g, P, -lawn, -22, land, land, LAWN);
        yield;
    }
    for (const [side, a, b] of [['S', X0 + 2, X1 - 12], ['N', X0 + 2, -364]]) for (let x = a, k = 0; x < b; x += 14, k++) { const f = frame(side, x + 6), y = Math.max(TOP, ground(f.x - f.nx * 13.2, f.z - f.nz * 13.2)); s.box(f.x - f.nx * 13.1, y + 0.3, f.z - f.nz * 13.1, 5.4, 0.42, 0.42, HEDGE, f.ry, 'frblt'); if (k % 3 === 1) { const [m] = [mat(LAYER.FLOWERS, [0x9fd894, 0xb8e0b0, 0xa8d8c0][Math.floor(k / 3) % 3], 12)]; g.quad(...[[-4, -14], [4, -14], [4, -15.8], [-4, -15.8]].map(([u, v]) => { const c = Math.cos(f.ry), q = Math.sin(f.ry), X = f.x + u * c + v * q, Z = f.z - u * q + v * c; return [X, Math.max(TOP, ground(X, Z)) + 0.14, Z]; }), m); } }
    yield;
    // End walls in the west.
    { const n = frame('N', X0), f = frame('S', X0); s.quad([n.x, -1.3, n.z - 12.3], [n.x, -1.3, n.z + 0.1], [n.x, TOP, n.z + 0.1], [n.x, TOP, n.z - 12.3], ROCK); s.quad([f.x + f.nx * 0.1, -1.3, f.z + f.nz * 0.1], [f.x - f.nx * 12.3, -1.3, f.z - f.nz * 12.3], [f.x - f.nx * 12.3, TOP, f.z - f.nz * 12.3], [f.x + f.nx * 0.1, TOP, f.z + f.nz * 0.1], ROCK); }
    // The walls end on the natural shore among boulders.
    for (const [x, z, r] of [[-527, 346, 1.3], [-526, 349.5, 0.9], [-529.5, 343.6, 1.0], [-527, 549.5, 1.3], [-525.4, 546.8, 0.9], [-530, 551.4, 1.1], [-522.6, 545.6, 0.7]]) boulder(s, x, -0.5, z, r * 1.2, 1.1 + r, x + z, r > 1 ? SLATE : LICHEN);
    // Bastions.
    for (const side of ['N', 'S']) {
        const b = BASTION[side], a0 = bastionArc(side, 0), a1 = bastionArc(side, 1), P = ring(b, b.r, a0, a1, 22);
        face(s, P, 0, TOP - 0.2); band(s, P, 0.1, TOP - 0.24, TOP, COPE); flat(s, P, -0.3, 0.1, TOP, TOP, COPE); balustrade(s, ring(b, b.r, a0, a1, 16), TOP);
        pie(g, b, b.r, 0, TAU, 24, TOP + 0.004, SETTS); flat(g, ring(b, b.r - 1.4, 0, TAU, 24), -1.1, 0, TOP + 0.012, TOP + 0.012, KERB); flat(g, ring(b, 5.6, 0, TAU, 20), -0.7, 0, TOP + 0.012, TOP + 0.012, KERB);
        tower(s, b.x, TOP, b.z);
        yield;
    }
    // Features.
    let n = 0;
    for (const f of FEATURES) { feature(g, s, f, low); if (++n % 3 === 0) yield; }
    yield;
    // The light of every lamp: seen from the other bank long after the lamp itself is too small.
    for (let i = 0; i < lamps.length; i += 5) {
        const x = lamps[i], z = lamps[i + 2]; if (z < 318) continue;
        const y = base + lamps[i + 1], ry = lamps[i + 3], park = lamps[i + 4] === 2;
        if (park) { s.box(x, y + 3.0, z, 0.11, 0.17, 0.11, WARM, 0, 'frbl'); if (!low) s.box(x, y + 1.45, z, 0.045, 1.4, 0.045, IRON, 0, 'fb'); }
        else { s.box(x + Math.sin(ry) * 1.75, y + 6.5, z + Math.cos(ry) * 1.75, 0.13, 0.05, 0.34, WARM, ry, 'frblu'); if (!low) s.box(x, y + 3.2, z, 0.06, 3.2, 0.06, IRON, 0, 'fb'); }
    }
}
// A small light tower on each bastion: octagonal, with a gallery, a lantern room and a copper cap.
function tower(g, x, y, z) {
    const ph = Math.PI / 8, w = plain(0xf3ecdc);
    g.cylinder(x, y, z, 2.1, 2.0, 0.5, 8, COPE, true, ph); g.cylinder(x, y + 0.5, z, 1.45, 1.1, 5.6, 8, w, false, ph); g.cylinder(x, y + 2.4, z, 1.37, 1.29, 0.7, 8, plain(0x2f6f7a), false, ph);
    g.cylinder(x, y + 6.0, z, 1.15, 1.75, 0.35, 8, COPE, true, ph); g.cylinder(x, y + 6.35, z, 0.72, 0.72, 1.5, 8, GLOW(0xffe2b0), false, ph);
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + ph; g.box(x + 0.76 * Math.sin(a), y + 7.1, z + 0.76 * Math.cos(a), 0.05, 0.75, 0.05, IRON, a, 'frbl'); g.box(x + 1.62 * Math.sin(a), y + 6.75, z + 1.62 * Math.cos(a), 0.035, 0.4, 0.035, IRON, a, 'frbl'); }
    g.cylinder(x, y + 7.8, z, 1.1, 0.95, 0.22, 8, COPPER, false, ph); g.cylinder(x, y + 8.0, z, 0.95, 0.5, 0.7, 8, COPPER, false, ph); g.cylinder(x, y + 8.7, z, 0.5, 0, 0.6, 8, COPPER, false, ph); g.cylinder(x, y + 9.2, z, 0.05, 0.03, 1.4, 4, STEEL);
    g.box(x, y + 1.5, z + 1.36, 0.5, 1, 0.08, plain(0x3b2f28), 0, 'frlt');
}
function feature(g, s, f, low) {
    const a = axes(s, f, 0), G = axes(g, f, 0), F = 6.8, W = 1.8, n = low ? 9 : 15;
    const block = (u0, u1, v0, v1, y, m) => { sideFace(s, f, [[u0, Math.max(0, v0)], [u0, v1], [u1, v1], [u1, Math.max(0, v0)]], y); G.quad([u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], m); };
    if (f.kind === 'stairs') {
        const d = f.dir; block(d > 0 ? -4 : 0, d > 0 ? 0 : 4, -0.1, W, TOP, STEP);
        flight(a, 0, d * F, TOP, -1.95, 0.08, W, n, true);
        a.box(d > 0 ? -2 : 2, TOP + 0.06, W - 0.14, 2, 0.06, 0.14, COPE, 'frblt');
    } else if (f.kind === 'grand') {
        const m = 14, r = (TOP + 1.95) / m, t = (GRAND.run - 0.6) / m, h = f.half;
        G.quad([-h, TOP, 0.6], [h, TOP, 0.6], [h, TOP, -0.1], [-h, TOP, -0.1], KERB);
        for (let k = 0; k < m; k++) { const v = 0.6 + k * t, y = TOP - (k + 0.5) * r; a.quad([-h, y, v + t], [h, y, v + t], [h, y, v], [-h, y, v], STEP); a.quad([-h, y - r, v + t], [h, y - r, v + t], [h, y, v + t], [-h, y, v + t], y < 0.4 ? MOSS : RISER); if (!k) a.quad([-h, y, v], [h, y, v], [h, TOP, v], [-h, TOP, v], RISER); }
        // Cheeks that step down with the flight, each with a planter bowl or a lantern on top.
        for (const q of [-1, 1]) for (const [v0, v1, y] of [[0, 1.9, TOP + 0.85], [1.9, 5, 1.35], [5, GRAND.run, 0.35]]) { sideFace(s, f, [[q * (h + 0.6) - 0.6, v0], [q * (h + 0.6) - 0.6, v1], [q * (h + 0.6) + 0.6, v1], [q * (h + 0.6) + 0.6, v0]], y); a.box(q * (h + 0.6), y + 0.06, (v0 + v1) / 2, 0.68, 0.06, (v1 - v0) / 2 + 0.06, COPE, 'frblt'); }
        for (const q of [-1, 1]) { a.cyl(q * (h + 0.6), 1.47, 3.4, 0.22, 0.62, 0.55, 8, CREAM); a.cyl(q * (h + 0.6), 2.0, 3.4, 0.56, 0.3, 0.42, 7, HEDGE); }
    } else if (f.kind === 'lower') {
        const h = f.half, q = LOWER;
        sideFace(s, f, [[-h, 0.1], [-h, q.deep], [h, q.deep], [h, 0.1]], q.y - 0.12, 8);
        G.quad([-h, q.y, q.deep - 0.7], [h, q.y, q.deep - 0.7], [h, q.y, 0], [-h, q.y, 0], SETTS); G.quad([-h, q.y + 0.004, q.deep + 0.08], [h, q.y + 0.004, q.deep + 0.08], [h, q.y + 0.004, q.deep - 0.7], [-h, q.y + 0.004, q.deep - 0.7], KERB);
        a.quad([-h, q.y - 0.24, q.deep + 0.08], [h, q.y - 0.24, q.deep + 0.08], [h, q.y, q.deep + 0.08], [-h, q.y, q.deep + 0.08], COPE);
        for (const d of [-1, 1]) {
            const u0 = d * (h + q.run), u1 = d * (h + q.run + 4);
            block(Math.min(u0, u1), Math.max(u0, u1), -0.1, 2.4, TOP, STEP); a.box((u0 + u1) / 2, TOP + 0.06, 2.4 - 0.14, 2, 0.06, 0.14, COPE, 'frblt');
            flight(a, u0, d * h, TOP, q.y, 0.08, 2.4, low ? 5 : 8, true);
            flight(a, d * h, d * (h + F), q.y, -1.95, q.deep - W, q.deep, low ? 7 : 11, true);
            // The back of the lower flight: the pocket between both flights is a wall of rock.
            sideFace(s, f, d > 0 ? [[h, 2.4], [h, q.deep - W]] : [[-h, q.deep - W], [-h, 2.4]], q.y);
        }
    } else if (f.kind === 'round') {
        const P = ring(f, ROUND, -Math.PI / 2, Math.PI / 2, 14);
        face(s, P, 0, TOP - 0.2); band(s, P, 0.1, TOP - 0.24, TOP, COPE); flat(s, P, -0.3, 0.1, TOP, TOP, COPE);
        balustrade(s, ring(f, ROUND, -Math.PI / 2, Math.PI / 2, 8), TOP);
        pie(g, f, ROUND, -Math.PI / 2, Math.PI / 2, 14, TOP + 0.002, SETTS); flat(g, ring(f, ROUND - 1.2, -Math.PI / 2, Math.PI / 2, 14), -0.8, 0, TOP + 0.01, TOP + 0.01, KERB);
        const c = { ...f, x: f.x + f.nx * 1.6, z: f.z + f.nz * 1.6 }, R = ring(c, 1.5, 0, TAU, 10); band(s, R, 0, TOP, TOP + 0.42, COPE); flat(s, R, -0.3, 0, TOP + 0.42, TOP + 0.42, COPE); pie(s, c, 1.22, 0, TAU, 10, TOP + 0.36, SOIL);
    } else if (f.kind === 'pier') {
        const p = PIER, t = 0.16, board = (u0, u1, v0, v1, y0, y1) => { a.quad([u0, y1, v1], [u1, y1, v1], [u1, y0, v0], [u0, y0, v0], PLANK); a.quad([u1, y1 - t, v1], [u1, y0 - t, v0], [u1, y0, v0], [u1, y1, v1], PILE); a.quad([u0, y0 - t, v0], [u0, y1 - t, v1], [u0, y1, v1], [u0, y0, v0], PILE); a.quad([u0, y1 - t, v1], [u1, y1 - t, v1], [u1, y1, v1], [u0, y1, v1], PILE); };
        board(-2, 2, 0, p.ramp, TOP, p.y); board(-2, 2, p.ramp, p.out, p.y, p.y); board(-p.half, p.half, p.out, p.out + p.head, p.y, p.y);
        a.quad([p.half, p.y - t, p.out], [-p.half, p.y - t, p.out], [-p.half, p.y, p.out], [p.half, p.y, p.out], PILE);
        for (const d of [-1, 1]) flight(a, d * p.half, d * (p.half + F), p.y, -1.85, p.out + p.head - W, p.out + p.head, low ? 5 : 9, true, true);
        for (const [u, v] of [[-1.7, 9], [1.7, 9], [-1.7, 15], [1.7, 15], [-8.5, 17.5], [0, 17.5], [8.5, 17.5], [-8.5, 21.7], [0, 21.7], [8.5, 21.7]]) a.cyl(u, -1.4, v, 0.17, 0.16, Math.abs(u) > 8 ? 3.4 : 2.2, low ? 4 : 6, PILE);
        if (f.hut !== 2) hut(a, -4.6, p.y, p.out + 1.5, f.hut);
    }
}
// Ticket hut or tea kiosk at a landing stage.
function hut(a, u, y, v, kind) {
    const wall = plain(kind ? 0x3f7a72 : 0xe9dcc0), trim = plain(kind ? 0xf1e9d8 : 0x7a3b30);
    a.box(u, y + 1.2, v, 2, 1.2, 1.1, wall, 'frbl'); a.box(u, y + 0.45, v, 2.03, 0.05, 1.13, trim, 'frblt');
    a.quad([u - 1.5, y + 1.05, v + 1.12], [u + 1.5, y + 1.05, v + 1.12], [u + 1.5, y + 2.05, v + 1.12], [u - 1.5, y + 2.05, v + 1.12], GLASS(), PANES(60 + kind));
    const e = 0.55, r = y + 2.4, h = r + 0.95, R = mat(LAYER.LOUVRE, kind ? 0x55504a : 0x9c4a3c, 9);
    a.quad([u - 2 - e, r, v + 1.1 + e], [u + 2 + e, r, v + 1.1 + e], [u + 1.1, h, v], [u - 1.1, h, v], R); a.quad([u + 2 + e, r, v - 1.1 - e], [u - 2 - e, r, v - 1.1 - e], [u - 1.1, h, v], [u + 1.1, h, v], R);
    a.quad([u + 2 + e, r, v + 1.1 + e], [u + 2 + e, r, v - 1.1 - e], [u + 1.101, h, v - 0.01], [u + 1.1, h, v + 0.01], R); a.quad([u - 2 - e, r, v - 1.1 - e], [u - 2 - e, r, v + 1.1 + e], [u - 1.1, h, v + 0.01], [u - 1.101, h, v - 0.01], R);
    a.box(u, r - 0.02, v, 2 + e, 0.03, 1.1 + e, trim, 'frblu'); a.box(u, y + 2.2, v + 1.16, 1.5, 0.05, 0.04, WARM, 'fu');
}

// Fine detail of a feature.
function dress(g, f) {
    const a = axes(g, f, 0), F = 6.8, W = 1.8;
    if (f.kind === 'stairs') { const d = f.dir; handrail(a, 0, d * F, TOP, -1.9, W - 0.08, 5); handrail(a, d > 0 ? -3.9 : 0, d > 0 ? 0 : 3.9, TOP + 0.1, TOP + 0.1, W - 0.08, 3); }
    if (f.kind === 'round') balusters(g, ring(f, ROUND, -Math.PI / 2, Math.PI / 2, 8), TOP);
    if (f.kind === 'grand') for (const u of [-f.half / 3, f.half / 3]) { a.bar([u, TOP + 0.95, 0.8], [u, -0.6, GRAND.run - 1.4], 0.03, IRON); for (let k = 0; k < 5; k++) { const t = k / 4; a.box(u, TOP + (-1.45 - TOP) * t * 0.98 + 0.42, 0.8 + (GRAND.run - 2.2) * t, 0.03, 0.55, 0.03, IRON, 'frbl'); } }
    if (f.kind === 'lower') {
        const h = f.half, q = LOWER, C = [0xc8553d, 0x2f7a86, 0xe0b04a, 0xf1e9d8];
        for (const d of [-1, 1]) { handrail(a, d * (h + q.run), d * h, TOP, q.y, 2.32, 3); handrail(a, d * (h + q.run), d * (h + q.run + 4), TOP + 0.1, TOP + 0.1, 2.32, 3); handrail(a, d * h, d * (h + F), q.y, -1.9, q.deep - 0.08, 5); }
        // A row of café tables under parasols, tubs of flowers against the wall.
        for (let k = 0; k < 6; k++) { const u = -8.5 + k * 3.4 + (f.side === 'S' ? 3 : 0), m = plain(C[(k + (f.side === 'S' ? 1 : 0)) % 4]); a.cyl(u, q.y, 2.9, 0.04, 0.04, 2.3, 5, IRON, false); a.cyl(u, q.y + 0.68, 2.9, 0.42, 0.42, 0.05, 8, WHITE); a.cyl(u, q.y + 2.05, 2.9, 1.45, 0.05, 0.55, 8, m); a.cyl(u, q.y + 1.98, 2.9, 0.2, 1.45, 0.07, 8, m, false); for (const t of [0.8, 3.9]) { a.box(u + 0.85 * Math.sin(t), q.y + 0.42, 2.9 + 0.85 * Math.cos(t), 0.2, 0.03, 0.2, IRON, 'frblt', t); a.box(u + 1.04 * Math.sin(t), q.y + 0.66, 2.9 + 1.04 * Math.cos(t), 0.2, 0.22, 0.02, IRON, 'frblt', t); a.box(u + 0.85 * Math.sin(t), q.y + 0.2, 2.9 + 0.85 * Math.cos(t), 0.03, 0.2, 0.03, IRON, 'frbl'); } }
        for (let u = -h + 6; u < h - 2; u += 6.5) { a.cyl(u, q.y, 0.55, 0.3, 0.42, 0.5, 8, plain(0x9c5a3c)); a.cyl(u, q.y + 0.48, 0.55, 0.5, 0.25, 0.5, 7, posy(u)); }
    }
    if (f.kind === 'pier') {
        const p = PIER, y = p.y;
        for (const s of [-1, 1]) { a.bar([s * 1.95, TOP + 0.98, 0.3], [s * 1.95, y + 0.98, p.ramp], 0.03, IRON); a.bar([s * 1.95, TOP + 0.55, 0.3], [s * 1.95, y + 0.55, p.ramp], 0.02, IRON); for (let k = 0; k <= 4; k++) { const t = k / 4; a.box(s * 1.95, TOP + (y - TOP) * t + 0.48, 0.3 + (p.ramp - 0.3) * t, 0.035, 0.52, 0.035, IRON, 'frbl'); }
            // Rope between the posts of the jetty.
            for (let k = 0; k < 3; k++) { const v = p.ramp + 0.4 + k * 3; a.box(s * 1.9, y + 0.5, v, 0.07, 0.5, 0.07, PILE, 'frblt'); a.bar([s * 1.9, y + 0.86, v], [s * 1.9, y + 0.66, v + 1.5], 0.025, CREAM); a.bar([s * 1.9, y + 0.66, v + 1.5], [s * 1.9, y + 0.86, v + 3], 0.025, CREAM); } }
        a.box(1.9, y + 0.5, p.ramp + 9.3, 0.07, 0.5, 0.07, PILE, 'frblt'); buoy(a, 7, y + 0.8, p.out + 0.14); a.box(7, y + 0.6, p.out + 0.06, 0.05, 0.6, 0.05, PILE, 'frblt');
        if (f.hut === 1) { a.box(-7.6, y + 1.1, p.out + 1.2, 0.06, 1.1, 0.06, PILE, 'frbl'); a.box(-7.6, y + 2.2, p.out + 1.2, 0.75, 0.42, 0.04, plain(0x1f5f7a), 'fbrltu'); a.box(-7.6, y + 2.2, p.out + 1.245, 0.6, 0.08, 0.01, CREAM, 'f'); }
    }
}

// ---- near chunks
export function bankChunks(at) {
    for (const f of FEATURES) { const c = at(f.side + bin(f.x), f.x, f.z); c.pts.push([f.x + f.nx * f.reach, f.z + f.nz * f.reach]); c.fine.push(g => dress(g, f)); }
    // Mooring rings and piers of the wall, here and there a life ring.
    for (const side of ['N', 'S']) for (let x = X0 + 6, k = 0; x < X1 - 30; x += 24, k++) { const f = frame(side, x); at(side + bin(x), x, f.z).fine.push(g => { const a = axes(g, f, 0); a.box(0, 0.85, 0.16, 0.13, 0.03, 0.03, IRON, 'frltu'); a.box(0, 0.62, 0.2, 0.1, 0.02, 0.02, IRON, 'frltu'); a.box(-6, 1.05, 0.12, 0.42, 1.05, 0.07, COPE, 'frl'); if (k % 3 === 0) buoy(a, 6, TOP + 0.62, -0.18); }); }
    // The natural shore in the east: boulders and reeds.
    const c = at('E', 428, 460), bay = z => 443 - Math.max(0, 372 - z) * 1.1 - Math.max(0, z - 570) * 0.9;
    c.pts.push([400, 346], [420, 600], [444, 470]);
    c.mid.push(g => { for (let k = 0; k < 16; k++) { const z = 352 + k * 16, r = 0.5 + 0.9 * hash(k * 3); boulder(g, bay(z) + 3 * hash(k), -0.45, z, r, 0.6 + r * 0.7, k, k % 3 ? SLATE : LICHEN); } });
    c.fine.push(g => reeds(g, Array.from({ length: 12 }, (_, k) => [bay(356 + k * 19) - 2, 356 + k * 19])));
}
