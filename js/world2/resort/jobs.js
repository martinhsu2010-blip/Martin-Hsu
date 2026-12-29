// T-037: the heavy work of the cliff town as named jobs with plain arrays as results, for worker.js; without a worker
// index.js runs the same jobs in slices of the frame.
import { prop } from '../bay/props.js';
import { highway } from './land.js';
import { intervals, lamp } from './highway.js';
import { town, forget, LANDMARKS } from './plan.js';
import { colliders, level, RIM } from './solids.js';
import { Mesh, buffers, tile, light, L } from './geo.js';
import { TILES, buildGround, buildStreets, buildWalls, buildSpans, buildSteps, buildCoast, buildRocks } from './streets.js';
import { buildHouse, prisms } from './house.js';
import { buildLandmarks, POOLS } from './landmarks.js';
import { TREE, tree, farTree, boat, sailMesh, furnish, glints } from './props.js';
import { paintLayers } from './paint.js';
import { prepare } from '../fountains.js';

const TAU = Math.PI * 2;
const done = g => { const value = g.pack(); if (g.coarse) value.coarse = g.coarse; return { value, transfer: buffers(value) }; };
export const ZONES = [[-1e9, -262], [-262, 60], [60, 1e9]];          // far houses and far trees: one mesh each
const tileOf = (x, z) => { const k = [-400, -200, -20, 172, 1e9].findIndex(v => z < v); return 2 * k + (x < TILES[2 * k][1] ? 0 : 1); };
const zoneOf = z => z < ZONES[0][1] ? 0 : z < ZONES[1][1] ? 1 : 2;
const features = t => [...t.features, ...POOLS];

// ---- light of the lamps, baked into the vertices of the tiled and mapped surfaces
let lamps = null;
function lampGrid(t) {
    if (lamps) return lamps;
    const all = [], add = (x, y, z, r, k) => all.push([x, y, z, r, k]);
    for (const [x, y, z] of t.props.post) add(x, y + 2.7, z, 10, 1); for (const [x, y, z, ry] of t.props.wall) add(x + Math.sin(ry) * 0.6, y - 0.1, z + Math.cos(ry) * 0.6, 8, 0.95);
    if (highway) for (const [a] of intervals(highway)) if (lamp(a.s)) {
        for (const q of [-1, 1]) add(...a.at(q*(a.h-.32), 4.6), 16, 1.3);
    }
    for (const h of t.houses) if (h.shop) add((h.q[0][0] + h.q[1][0]) / 2 + h.nx * 1.3, h.base + 1.7, (h.q[0][1] + h.q[1][1]) / 2 + h.nz * 1.3, 6.5, 0.7);
    for (const f of features(t)) add(f.x, f.y + 0.9, f.z, 7, 0.4);
    { const c = LANDMARKS.cathedral, s = Math.sin(c.ry), q = Math.cos(c.ry), P = (u, v, y, r, k) => add(c.x + u * q + v * s, c.y + y, c.z - u * s + v * q, r, k); for (const u of [-8, 0, 8]) for (const y of [2, 13]) P(u, 24, y, 17, 1.1); for (const y of [6, 20, 34, 46]) P(19.5, 14, y, 15, 0.9); P(0, 4, 26, 16, 0.8); P(0, -14, 27, 15, 0.8); }
    { const c = LANDMARKS.fort; for (const [u, v] of [[-14, 18], [0, 19], [14, 18], [22, 0]]) add(c.x + u, c.y + 2, c.z + v, 16, 0.7); const b = LANDMARKS.brick; add(b.x - 9, b.y + 8, b.z + 20, 17, 0.8); add(b.x - 12, b.y + 20, b.z + 8, 12, 0.7); const e = LANDMARKS.blue; add(e.x, e.y + 5, e.z + 11, 14, 0.8); for (const [x, z, y] of LANDMARKS.mills) add(x - 5, y + 2, z + 2, 9, 0.7); }
    lamps = new Map(); for (const l of all) for (let i = Math.floor((l[0] - l[3]) / 12); i <= Math.floor((l[0] + l[3]) / 12); i++) for (let j = Math.floor((l[2] - l[3]) / 12); j <= Math.floor((l[2] + l[3]) / 12); j++) { const k = i * 4096 + j; if (!lamps.has(k)) lamps.set(k, []); lamps.get(k).push(l); }
    return lamps;
}
function glow(g, t, from = 0) {
    const grid = lampGrid(t);
    for (let i = from; i < g.count; i++) {
        const q = i * 4, k = g.mat[q + 1]; if (k > 1 && k !== 5) continue;
        const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2], list = grid.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)); if (!list) continue;
        let s = 0; for (const [a, b, c, r, w] of list) { const dx = a - x, dy = b - y, dz = c - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= r) continue; const f = 1 - d / r, n = (dx * g.nor[q] + dy * g.nor[q + 1] + dz * g.nor[q + 2]) / 127 / (d + 0.3); s += w * f * f * (0.35 + 0.65 * Math.max(0, n)); }
        g.mat[q + 2] = Math.min(255, Math.round(s * 235));
    }
    return g;
}

// ---- stone of the fountains
function basins(g, t, box) {
    for (const f of features(t)) {
        if (box && !(f.x >= box[0] && f.x < box[1] && f.z >= box[2] && f.z < box[3])) continue;
        const c = Math.cos(f.ry), s = Math.sin(f.ry), P = (u, y, v) => [f.x + u * c + v * s, f.y + y, f.z - u * s + v * c], n = 20, h = level(f) + RIM, warm = f.z > 0 && f.key !== 'market', stone = tile(warm ? L.MARBLE : L.STONE, warm ? 0xf4e6cc : 0xf2e8d4, 30), dark = tile(L.STONE, 0xb9ad98, 24), ring = (r, y) => Array.from({ length: n }, (_, k) => P(r * Math.cos(-k / n * TAU), y, r * Math.sin(-k / n * TAU))), turn = (S, m) => g.loft(S.map(([r, y]) => ring(r, y)), m, { smooth: false, bays: 1 });
        if (f.kind === 'jet') { turn([[1.75, 0.0], [1.7, 0.05], [1.45, 0.05], [1.4, 0.02]], dark); turn([[0.5, 0], [0.42, 0.14], [0.2, 0.16]], stone); continue; }
        if (f.r) {
            turn([[f.r + 0.42, 0], [f.r + 0.3, h - 0.1], [f.r + 0.42, h - 0.08], [f.r + 0.42, h], [f.r - 0.02, h], [f.r - 0.02, 0]], stone);
            if (f.kind === 'tiered') { const k = f.r / 5.8, bowl = (y, q, d, stem) => turn([[0.2 * q + 0.1, y - d - stem], [q * 0.13 + 0.08, y - d - stem * 0.4], [q * 0.18 + 0.12, y - d], [q * 0.62, y - d * 0.62], [q, y - 0.04], [q, y + 0.015], [q * 0.955, y + 0.015], [q * 0.9, y - 0.1]].map(([a, b]) => [a * k, b * k]), stone); turn([[1.5 * k, 0.2], [1.35 * k, 0.75 * k], [0.7 * k, 0.8 * k]], dark); bowl(2.1, 2.5, 0.62, 0.95); bowl(3.45, 1.55, 0.48, 0.9); bowl(4.5, 0.8, 0.36, 0.72); }
        } else { const e = f.kind === 'pool' ? 0.3 : 0.2, B = (u, v, a, d) => { const p = P(u, h / 2, v); g.box(p[0], p[1], p[2], a, h / 2, d, stone, f.ry); }; for (const q of [-1, 1]) { B(0, q * (f.hz + e), f.hx + 2 * e, e); B(q * (f.hx + e), 0, e, f.hz); } }
        if (f.kind === 'pool') for (const q of [-1, 1]) { const p = P(q * (f.hx - 0.02), h - 0.12, 0); g.box(p[0], p[1], p[2], 0.015, 0.03, f.hz, light(0xbfeaff, 90), f.ry, q > 0 ? 'l' : 'r'); }
    }
}
export const JOBS = {
    *plan() {
        const t0 = performance.now(), t = town(), { spots, shields } = colliders(t); yield;
        const slim = c => ({ index: c.index, box: c.box, y0: c.y0, y1: c.y1, houses: c.houses.length, cells: c.cells }), cells = t.cells.map(slim), sectors = t.sectors.map(slim);
        return { value: { planMs: performance.now() - t0, spots, shields, cells, sectors, features: features(t), boats: t.boats, mills: LANDMARKS.mills, woods: t.woods.map(w => ({ x: w.x, z: w.z, trees: w.trees })), counts: { houses: t.houses.length, walls: t.walls.length, trees: t.trees.length, spans: t.spans.length, squares: t.squares.length } } };
    },
    // T-041: what stands on the pavements, for the pedestrians: rows [x, y, z, ry, radius], by kind.
    *people() { const out = {}, P = town().props; for (const k in P) out[k] = Float32Array.from(P[k].flatMap(p => [p[0], p[1], p[2], p[3], 0])); return { value: out, transfer: Object.values(out).map(a => a.buffer) }; },
    *paint({ size }) { const value = yield* paintLayers(size); return { value, transfer: [value.buffer] }; },
    *water({ fine }) { const value = yield* prepare(features(town()), !fine); return { value, transfer: Object.values(value).map(a => a.buffer) }; },
    *tile({ id, lod }) { const g = new Mesh(90000), t = town(), b = TILES[id]; yield* buildGround(g, b, t, lod); yield* buildStreets(g, b, lod); buildWalls(g, b, t, lod); yield; if (lod) { buildSpans(g, b, t, lod === 2); basins(g, t, b); } return done(glow(g, t)); },
    *cars({ fine }) { return done(prop('car', fine)); },
    *coast({ part }) { const g = new Mesh(30000), t = town(); if (part === 'rocks') buildRocks(g); else yield* buildCoast(g, part, t); yield; return done(glow(g, t)); },
    *far({ id, fine = true }) { const g = new Mesh(50000), t = town(); let n = 0; for (const h of t.houses) if (tileOf(h.cx, h.cz) === id) { buildHouse(g, h, 0, t, !fine); if (++n % 60 === 0) yield; } return done(g); },
    *lights() { const g = new Mesh(4000); glints(g, town()); return done(g); },
    *woods({ zone, fine = true }) { const g = new Mesh(40000), t = town(); t.woods.forEach((w, i) => { if (zoneOf(w.z) * 2 + (w.x > -1330 ? 1 : 0) === zone) w.trees.forEach(([k, x, y, z, s, ry], j) => { if (fine || (k < 4 ? j % 3 !== 2 : j % 2)) farTree(g, TREE[k], x, y, z, s, ry, i, !fine); }); }); yield; return done(g); },
    *marks({ fine, part }) { const g = new Mesh(40000); buildLandmarks(g, fine, null, part); yield; return done(glow(g, town())); },
    // Boxes that only throw shadows, a little inside the walls.
    *shade({ id }) {
        const g = new Mesh(20000), m = { l: 0, k: 0, t: 0, p: 24, c: [1, 1, 1] }, t = town(), marks = []; buildLandmarks(new Mesh(20000), false, marks);
        for (const h of t.houses) if (tileOf(h.cx, h.cz) === id) for (const p of prisms(h).list) { const c = [0, 1].map(i => p.ring.reduce((v, q) => v + q[i], 0) / 4), R = p.ring.map(q => { const dx = q[0] - c[0], dz = q[1] - c[1], l = Math.hypot(dx, dz), k = Math.max(0.4, 1 - 0.45 / l); return [c[0] + dx * k, c[1] + dz * k]; }), top = p.y1 - 0.25; for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4]; g.panel([a[0], p.y0, a[1]], [b[0], p.y0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], m); } g.panel(...R.map(q => [q[0], top, q[1]]), m); }
        yield; for (const [x, y0, y1, z, hx, hz, ry] of marks) if (tileOf(x, z) === id) g.box(x, (y0 + y1) / 2 - 0.2, z, hx - 0.45, (y1 - y0) / 2 - 0.2, hz - 0.45, m, ry); for (const [x, y, z, ry, len, deep, kind] of t.spans) if (kind < 2 && tileOf(x, z) === id) g.box(x, y + (kind ? 0.5 : 1.6), z, len / 2, kind ? 0.4 : 1.4, deep / 2 - 0.1, m, ry, 'frbltu');
        return done(g);
    },
    *sector({ id }) {
        const g = new Mesh(50000), t = town(), s = t.sectors[id];
        for (const id of s.cells) { const c = t.cells[id], from = g.count; for (const h of c.houses) buildHouse(g, t.houses[h], 1, t); furnish(g, t, (x, z) => t.cellAt(x, z) === id, false); for (let i = from; i < g.count; i++) g.col[i * 4 + 3] = id; yield; }
        return done(glow(g, t));
    },
    *cell({ id }) { const g = new Mesh(90000), t = town(), c = t.cells[id]; for (const h of c.houses) { buildHouse(g, t.houses[h], 2, t); yield; } const here = (x, z) => t.cellAt(x, z) === id; buildSteps(g, here); furnish(g, t, here, true); return done(glow(g, t)); },
    *props({ fine }) {
        const value = {}, transfer = [], put = (k, g) => { value[k] = g.pack(); transfer.push(...buffers(value[k])); }; for (const k of TREE) { put(k, tree(k, fine)); yield; }
        for (let k = 0; k < 4; k++) put('boat' + k, boat(k, fine)); put('sails', sailMesh(fine)); return { value, transfer };
    }
};
export function forgetTown() { forget(); lamps = null; }
