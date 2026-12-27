// T-032 L3b-2: what stands in the streets, on the squares and in the market park, as data: buildings of the squares,
// fountains, trees, lamps, tables, stalls, parked cars. Nothing is put down before its whole outline, turned as it
// is drawn, has been tried against houses, doors, carriageways, the ways kept clear for walking and what stands already.
import { STREETS, SQUARES, SQ, EDGE, KERB, ground, onRoad, inside, onApron, inHead, lineGap, quad, spans, south, APRONS, QUAY, TOWN } from './land.js';
import { TOP } from '../river/plan.js';
import { setsOf } from './names.js';
import { SET, SET_KINDS } from '../shops.js';
import { random, SEED, overlap, contains, sideOf, inset } from './plan.js';

const TAU = Math.PI * 2;
export const rect = (x, z, ry, hx, hz) => { const c = Math.cos(ry), s = Math.sin(ry); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * hx * c + b * hz * s, z - a * hx * s + b * hz * c]); };
export const disc = (x, z, r, n = 12) => Array.from({ length: n }, (_, k) => [x + r * Math.cos(k / n * TAU), z + r * Math.sin(k / n * TAU)]);
// Half sizes of the outlines (turned with the piece). First the sets of T-036 (../shops.js): tables, those under a
// parasol with all of it, and what stands before the shops; then the pieces of the old town.
export const FOOT = { ...Object.fromEntries(SET_KINDS.map(k => [k, [SET[k].hx, SET[k].deep / 2]])), flowers: [0.75, 0.42], fruit: [0.95, 0.4], bistro: [1.1, 1.1], square: [0.97, 0.97], bench: [1.0, 0.36], planter: [0.62, 0.62], stall: [1.55, 1.25], car: [0.95, 2.25], tree: [0.45, 0.45], blossom: [0.4, 0.4], lamp: [0.28, 0.28], bollard: [0.17, 0.17], pot: [0.36, 0.36] };
// The goods of a stall, by its number: fruit, flowers, bread, cheese, crafts, hot food.
export const WIDTH = { kerb: { axis: 2.1, avenue: 1.3, street: 0.95, ring: 1.5, quay: 1 }, clear: 1.85 };
const CELL = 12, key = (i, j) => (i + 2048) * 4096 + j + 2048;

class Field {
    constructor() { this.bins = new Map(); this.stamp = 0; }
    each(P, f) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } for (let i = Math.floor(x0 / CELL); i <= x1 / CELL; i++) for (let j = Math.floor(z0 / CELL); j <= z1 / CELL; j++) if (f(key(i, j)) === false) return false; return true; }
    add(P, kind = 'thing') { const o = { P, kind, seen: 0 }; this.each(P, k => { let l = this.bins.get(k); if (!l) this.bins.set(k, l = []); l.push(o); }); return o; }
    // Free of everything known? skip: kinds that do not matter to this piece.
    free(P, skip = '') { const t = ++this.stamp; return this.each(P, k => { const l = this.bins.get(k); if (l) for (const o of l) { if (o.seen === t) continue; o.seen = t; if (skip.includes(o.kind)) continue; if (overlap(P, o.P, 0.001)) return false; } return true; }); }
}
// The outline in steps of half a metre.
export function outline(P, f, step = 0.5) { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) if (!f(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; } return true; }

// Where a post may stand instead, along and beside the line, the nearest first.
const SHIFT = [-0.5, -0.25, 0, 0.25, 0.5].flatMap(d => [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6].map(r => [d, r])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
// ---- where cars must stop: every opening through which the ground between the houses is reached from a street, a
// square or the open land, as lines [[x, z], ...] from wall to wall. Found on a grid of half a metre.
export function thresholds(city) {
    const S = 0.5, x0 = EDGE.west, z0 = EDGE.north ?? 580, nx = Math.ceil((EDGE.east - x0) / S), nz = Math.ceil((EDGE.south - z0) / S), G = new Uint8Array(nx * nz);   // 0 between the houses, 1 cars, 2 house
    const fill = (P, v) => {
        let a = 1e9, b = -1e9; for (const p of P) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
        for (let j = Math.max(0, Math.ceil((a - z0) / S - 0.5)); j <= Math.min(nz - 1, (b - z0) / S - 0.5); j++) {
            const z = z0 + (j + 0.5) * S; let l = 1e9, r = -1e9;
            for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[1] > z) === (q[1] > z)) continue; const x = p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]); l = Math.min(l, x); r = Math.max(r, x); }
            for (let i = Math.max(0, Math.ceil((l - x0) / S - 0.5)); i <= Math.min(nx - 1, (r - x0) / S - 0.5); i++) G[j * nx + i] = v;
        }
    };
    for (let i = 0; i < nx; i++) { const quay = (south(x0 + (i + 0.5) * S) + QUAY.line - z0) / S - 0.5, side = i < 14 || i > nx - 15; for (let j = 0; j < nz; j++) if (side || j > nz - 15 || (TOWN ? inside(x0 + (i + 0.5) * S, z0 + (j + 0.5) * S) < 2 : j < quay)) G[j * nx + i] = 1; }
    for (const s of STREETS) for (let i = 0; i < spans(s); i++) fill(quad(s, i, 0, s.b), 1);
    for (const q of SQUARES) fill(disc(q.x, q.z, q.id === 'river' ? 102 : q.id === 'dome' ? 118 : q.r, 48), 1);
    for (const y of city.yards) if (y.kind !== 'court') fill(y.poly, 3);
    for (const h of city.houses) if (!h.level) fill(h.P, 2);
    // Pavement is what a circle of 6.6 m rolls over from there: it fills the bays before the fronts and stops in the
    // mouth of a passage. Terraces are not part of it.
    const chamfer = zero => { const F = new Uint8Array(nx * nz).fill(60); for (let c = 0; c < F.length; c++) if (zero(c)) F[c] = 0; for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = j * nx + i; let m = F[c]; if (m) { m = Math.min(m, F[c - 1] + 3, F[c - nx] + 3, F[c - nx - 1] + 4, F[c - nx + 1] + 4); F[c] = m; } } for (let j = nz - 2; j > 0; j--) for (let i = nx - 2; i > 0; i--) { const c = j * nx + i; let m = F[c]; if (m) { m = Math.min(m, F[c + 1] + 3, F[c + nx] + 3, F[c + nx + 1] + 4, F[c + nx - 1] + 4); F[c] = m; } } return F; };
    const wide = 26, wall = chamfer(c => G[c] > 1), roll = []; for (let c = 0; c < G.length; c++) if (G[c] === 1 && wall[c] > wide) roll.push(c);
    const seen1 = new Uint8Array(nx * nz); for (const c of roll) seen1[c] = 1;
    for (let k = 0; k < roll.length; k++) for (const d of [1, -1, nx, -nx]) { const q = roll[k] + d; if (!seen1[q] && G[q] === 0 && wall[q] > wide) { seen1[q] = 1; roll.push(q); } }
    const over = chamfer(c => seen1[c] === 1); for (let c = 0; c < G.length; c++) if (G[c] === 3) G[c] = 0; else if (G[c] === 0 && over[c] <= wide) G[c] = 1;
    const near8 = [1, nx + 1, nx, nx - 1, -1, -nx - 1, -nx, -nx + 1], near4 = [1, nx, -1, -nx], seen = new Uint8Array(nx * nz), stack = [], out = [], at = c => [x0 + (c % nx + 0.5) * S, z0 + (Math.floor(c / nx) + 0.5) * S];
    for (let c = 0; c < G.length; c++) {
        if (G[c] || seen[c]) continue;
        const rim = []; let size = 0; seen[c] = 1; stack.push(c);
        while (stack.length) { const e = stack.pop(); size++; let open = false; for (const d of near4) { const q = e + d; if (G[q] === 1) open = true; else if (G[q] === 0 && !seen[q]) { seen[q] = 1; stack.push(q); } } if (open) rim.push(e); }
        if (size * S * S < 16) continue;                       // a cut corner with the house right behind it
        // Each piece of the rim, from one end to the other.
        const left = new Set(rim), walk = (from, own) => { const D = new Map([[from, -1]]), Q = [from]; for (const e of Q) for (const d of near8) { const q = e + d; if (own.has(q) && !D.has(q)) { D.set(q, e); Q.push(q); } } return [Q.at(-1), D, Q]; };
        for (const c0 of rim) {
            if (!left.has(c0)) continue;
            const [e, , all] = walk(c0, left), own = new Set(all); for (const q of all) left.delete(q);
            const [f, D] = walk(e, own), line = []; for (let q = f; q !== -1; q = D.get(q)) line.push(at(q));
            // Every second metre is enough; the steps of the grid go.
            const P = line.filter((p, i) => i === 0 || i === line.length - 1 || i % 5 === 2), end = (e, o) => { let d = 1e9, v = null; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (G[e + j * nx + i] === 2) { const p = at(e + j * nx + i), t = Math.hypot(i, j) * S - 0.12 * Math.hypot(p[0] - o[0], p[1] - o[1]); if (t < d) { d = t; v = p; } } return v; };
            const a = end(f, line.at(-1)), b = end(e, line[0]); if (a) P.unshift(a); if (b) P.push(b); if (P.length > 1) out.push(P);
        }
    }
    return out;
}

export function furnish(city) {
    const R = random(SEED + 99), F = new Field(), props = city.props = Object.fromEntries(['tree', 'blossom', 'lamp', 'bench', ...SET_KINDS, 'planter', 'pot', 'bollard', 'car', 'stall'].map(k => [k, []]));
    city.special = []; city.water = []; city.doors = []; city.strings = [];
    const paved = (x, z) => inside(x, z) > 0.3 ? !onRoad(x, z) : onApron(x, z, -0.2);
    const steep = (x, z, r) => Math.hypot(ground(x + r, z) - ground(x - r, z), ground(x, z + r) - ground(x, z - r)) / (2 * r) > 0.075;
    // One piece. y: level under it (its lowest corner), so that nothing floats.
    function put(kind, x, z, ry = 0, param = 0, { skip = '', grow = 0.06, y = null } = {}) {
        if (TOWN && kind === 'blossom') kind = 'tree';                             // its blossoms are willows
        const [hx, hz] = FOOT[kind], P = rect(x, z, ry, hx + grow, hz + grow);
        if (TOWN && hx > 0.5 && steep(x, z, hx)) return false;                     // tables and benches stand level
        if (inHead(x, z, hx) || !outline(P, paved) || !F.free(P, skip)) return false;
        F.add(rect(x, z, ry, hx, hz)); props[kind].push([x, z, ry, param, y ?? (inside(x, z) < 0 ? TOP : ground(x, z))]); return true;
    }
    // A table of a terrace: round or square ones with their parasols, all of one colour; colour: 0-5.
    const table = (x, z, ry, colour) => put(colour % 2 ? 'square' : 'bistro', x, z, ry, colour % 6);
    for (const h of city.houses) {
        F.add(h.P, 'house');
        if (!h.F.length || h.level) continue;
        // The door: near one end of the front; its way out stays free.
        const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = l < 5 ? l / 2 : l - 1.25, x = a[0] + u[0] * s, z = a[1] + u[1] * s, n = [u[1], -u[0]];
        h.door = [s / l, x, z]; if (sideOf(a[2]) === 'edge') continue;
        city.doors.push([x, z, Math.atan2(n[0], n[1])]); F.add(rect(x + n[0] * 0.75, z + n[1] * 0.75, Math.atan2(n[0], n[1]), 0.7, 0.75), 'door');
    }
    for (const g of city.gardens) { const m = [g.poly.reduce((v, p) => v + p[0], 0) / g.poly.length, g.poly.reduce((v, p) => v + p[1], 0) / g.poly.length]; put(g.block % 2 ? 'tree' : 'blossom', ...m, 0, 0.9); F.add(g.poly, 'garden'); }
    // Ways that stay clear: the middle of every passage and a strip on every pavement.
    for (const p of city.passages) { const l = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]); F.add(rect((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]), 1.32, l / 2), 'way'); }
    for (const s of STREETS) for (let i = 0; i < spans(s); i++) {
        if (s.kind === 'lane') { F.add(quad(s, i, 0, s.b - 0.05), 'lane'); continue; }
        const n = s.line.length, j = (i + 1) % n, a = s.line[i], b = s.line[j], p = s.n[i], q = s.n[j], k = s.id === 'park-ring' ? 1.6 : WIDTH.kerb[s.kind];
        for (const d of [1, -1]) { const u = (s.w[i] + k) * d, v = (s.w[j] + k) * d, u1 = u + WIDTH.clear * d, v1 = v + WIDTH.clear * d; F.add([[a[0] + p[0] * u, a[1] + p[1] * u], [b[0] + q[0] * v, b[1] + q[1] * v], [b[0] + q[0] * v1, b[1] + q[1] * v1], [a[0] + p[0] * u1, a[1] + p[1] * u1]], 'way'); }
    }
    // Posts 1.3-1.8 m apart along a line from wall to wall, an even number where it fits so that the middle is open: people pass, cars do not. One that is in the way of a door moves a little.
    function row(line) {
        const S = [0]; for (let i = 1; i < line.length; i++) S.push(S[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
        const l = S.at(-1), on = v => { let i = 1; while (i < S.length - 1 && S[i] < v) i++; const t = (v - S[i - 1]) / (S[i] - S[i - 1] || 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; };
        const even = 2 * Math.max(1, Math.round(l / 3.1)), step = l / (l / even >= 1.3 && l / even <= 1.8 ? even : Math.max(1, Math.round(l / 1.55))), aside = (v, r) => { const p = on(v), a = on(Math.max(0, v - 0.4)), b = on(Math.min(l, v + 0.4)), k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / k * r, p[1] + (b[0] - a[0]) / k * r]; };
        for (let at = -step / 2, last = null; l - at > 1.15;) {
            let p = null, next = at + step; const far = (q, d) => !last || Math.hypot(q[0] - last[0], q[1] - last[1]) >= d;
            while (next < l && !far(on(next), step * 0.98)) next += 0.05;      // round a corner of the line
            for (const [d, r] of SHIFT) { if (next + d > l - 0.2) continue; const q = aside(next + d, r), P = rect(...q, 0, 0.2, 0.2); if (far(q, 1.2) && outline(P, paved) && F.free(P, 'way lane')) { p = last = q; at = next + d; break; } }
            if (!p) { at = next; continue; }
            props.bollard.push([p[0], p[1], 0, 0, inside(...p) < 0 ? TOP : ground(...p)]); F.add(rect(...p, 0, 0.17, 0.17), 'posts');
        }
    }
    for (const line of thresholds(city)) row(line);
    const special = (o, P = rect(o.x, o.z, o.ry || 0, o.hx, o.hz), kind = 'building') => { o.y = o.y ?? ground(o.x, o.z); o.ry ||= 0; city.special.push(o); if (P) F.add(P, kind); return o; };
    const water = f => { f.y = f.y ?? ground(f.x, f.z); f.ry ||= 0; city.water.push(f); F.add(f.r ? disc(f.x, f.z, f.r + 0.65, 16) : rect(f.x, f.z, f.ry, f.hx + 0.65, f.hz + 0.65), 'fountain'); };
    const polar = (c, r, deg) => [c.x + r * Math.cos(deg * Math.PI / 180), c.z + r * Math.sin(deg * Math.PI / 180)];
    // Facing the centre of a circle (inward) or away from it.
    const face = (c, x, z, out = false) => Math.atan2((c.x - x) * (out ? -1 : 1), (c.z - z) * (out ? -1 : 1));
    if (TOWN) TOWN.squares({ city, put, table, special, water, polar, face, row, rect, disc, field: F }); else {
    // ---- river square: half-round, open to the river; column, two fountains, arcades (plan.js), gate, cafes
    const rs = SQ.river;
    special({ id: 'column', kind: 'column', x: rs.x, z: 637, hx: 3.4, hz: 3.4, h: 25 });
    for (const q of [1, -1]) water({ id: 'river' + q, kind: 'tiered', x: rs.x + q * 35, z: 645, r: 6.4 });
    { const g = polar(rs, 79, 90); special({ id: 'gate', kind: 'gate', x: g[0], z: g[1], hx: 15.4, hz: 6.4, h: 22 }); }
    for (const q of [1, -1]) row([polar(rs, 85, 90 + 11.2 * q), polar(rs, 85, 90 + 20 * q)]);
    { const a = polar(rs, 72, -10), b = polar(rs, 72, 190), z = south(rs.x) + QUAY.line + 1.2; void a; void b; const e = 96; for (let x = -e; x < e - 5; x += 16) { const p = rs.x + x + (x < -80 ? 6 : 0), q = Math.min(rs.x + e - 6, rs.x + x + 16); row([[p, south(p) + QUAY.line + 0.9], [q, south(q) + QUAY.line + 0.9]]); } void z; }
    for (const [a0, a1] of [[2, 62], [118, 178]]) for (let ring = 0; ring < 4; ring++) for (let a = a0; a <= a1; a += 2.55 / (66.6 - ring * 2.6) * 180 / Math.PI) { if (Math.floor((a - a0) / 15) % 4 === 3) continue; const [x, z] = polar(rs, 66.6 - ring * 2.6, a); table(x, z, face(rs, x, z), Math.floor((a - a0) / 15) + (a0 > 90 ? 2 : 0)); }
    for (const a of [-4, 14, 32, 50, 68, 112, 130, 148, 166, 184]) { const [x, z] = polar(rs, 54.5, a); put('lamp', x, z, face(rs, x, z), 1); }
    for (const a of [74, 106]) { const [x, z] = polar(rs, 63, a); put('lamp', x, z, face(rs, x, z), 1); }
    for (const q of [1, -1]) for (let k = 0; k < 6; k++) { const [x, z] = polar({ x: rs.x + q * 35, z: 645 }, 10.4, k * 60 + 30); put('bench', x, z, face({ x: rs.x + q * 35, z: 645 }, x, z)); }
    for (let k = 0; k < 8; k++) { const [x, z] = polar({ x: rs.x, z: 637 }, 9, k * 45 + 22.5); put('planter', x, z, 0, k % 4); }
    for (const q of [1, -1]) for (let k = 0; k < 3; k++) put('blossom', rs.x + q * (57 + k * 9), 621 + k * 0.5, 0, 0.8 + 0.1 * k);

    // ---- the circus: a garden with a tiered fountain inside the ring street
    const c = SQ.circus; water({ id: 'circus', kind: 'tiered', x: c.x, z: c.z, r: 7.6 });
    for (let k = 0; k < 8; k++) { const [x, z] = polar(c, 18.6, k * 45 + 22.5); put(k % 2 ? 'blossom' : 'tree', x, z, 0, 0.72); const [u, v] = polar(c, 13.4, k * 45); put('bench', u, v, face(c, u, v)); const [s, t] = polar(c, 21, k * 45); put('lamp', s, t, face(c, s, t), 1); }
    for (let a = 0; a < 360; a += 3.6) { const [x, z] = polar(c, 42.2, a); table(x, z, face(c, x, z), Math.floor(a / 40) % 6); }

    // ---- church square: the church with its clock tower, cafes round it, a small basin
    const k0 = SQ.church; special({ id: 'church', kind: 'church', x: k0.x - 9, z: k0.z + 17, ry: 0, hx: 17, hz: 8.6, h: 15 }); special({ id: 'tower', kind: 'clock', x: k0.x + 13.2, z: k0.z + 17, hx: 4.6, hz: 4.6, h: 39 });
    water({ id: 'church', kind: 'ring', x: k0.x + 14, z: k0.z - 8, r: 4.2 });
    for (let a = 150; a < 350; a += 4) for (const r of [38.6, 36]) { if (Math.floor(a / 26) % 3 === 2) continue; const [x, z] = polar(k0, r, a); table(x, z, face(k0, x, z), Math.floor(a / 26) % 6); }
    for (const [u, v] of [[-14, -10], [-2, -12], [-24, -4], [27, 6], [29, -18]]) put('tree', k0.x + u, k0.z + v, 0, 0.8);
    for (const [u, v] of [[-8, -7], [6, -22], [25, 12], [-26, 6], [22, -4]]) put('lamp', k0.x + u, k0.z + v, 0, 1);
    for (const [u, v, r] of [[14, -1.5, Math.PI], [14, -14.6, 0], [20.6, -8, -Math.PI / 2], [-14, -7, 0], [-2, -9, 0]]) put('bench', k0.x + u, k0.z + v, r);

    // ---- market square: an open hall of iron and glass, stalls under it and in front
    const m = SQ.market; special({ id: 'hall', kind: 'hall', x: m.x, z: m.z, ry: 0.12, hx: 21, hz: 11.5, h: 13 }, null);
    const H = (u, v) => [m.x + u * Math.cos(0.12) + v * Math.sin(0.12), m.z - u * Math.sin(0.12) + v * Math.cos(0.12)];
    for (const u of [-21, -14, -7, 0, 7, 14, 21]) for (const v of [-11.5, 11.5]) F.add(rect(...H(u, v), 0.12, 0.35, 0.35), 'pillar');
    for (const [v, t] of [[-6.2, 0], [0.1, 0], [6.2, Math.PI]]) for (let u = -17.5; u <= 17.6; u += 3.5) put('stall', ...H(u, v), 0.12 + t, Math.floor((u + 18) / 3.5 + v * 2 + 40) % 6);
    for (let a = 95; a < 330; a += 4) for (const r of [38.4, 35.8]) { if (Math.floor(a / 25) % 3 === 0) continue; const [x, z] = polar(m, r, a); table(x, z, face(m, x, z), Math.floor(a / 25) % 6); }
    for (let a = 20; a < 380; a += 36) { const [x, z] = polar(m, 28.5, a); put(a % 72 === 20 ? 'tree' : 'lamp', x, z, face(m, x, z), a % 72 === 20 ? 0.8 : 1); }
    for (let a = 38; a < 380; a += 72) { const [x, z] = polar(m, 27.5, a); put('bench', x, z, face(m, x, z)); }

    // ---- the small places: a fig tree with a round bench, a mast with lanterns over a basin
    const w = SQ.west, e = SQ.east; put('tree', w.x, w.z, 0, 1.25); for (let k = 0; k < 6; k++) { const [x, z] = polar(w, 2.6, k * 60); put('bench', x, z, face(w, x, z, true)); }
    for (const r of [7.6, 11.4, 17.6]) for (let a = 0; a < 360; a += 2.6 / r * 57.3) { if (Math.abs(((a + 45) % 90) - 45) < 14) continue; const [x, z] = polar(w, r, a); table(x, z, face(w, x, z), Math.floor(a / 90) + 1); }
    for (let k = 0; k < 4; k++) { put('lamp', ...polar(w, 14.6, k * 90 + 20), 0, 1); put('lamp', ...polar(e, 11, k * 90 + 20), 0, 1); }
    water({ id: 'east', kind: 'ring', x: e.x, z: e.z, r: 3.3 });
    for (const r of [7.8, 14.4]) for (let a = 0; a < 360; a += 2.6 / r * 57.3) { if (Math.abs(((a + 45) % 90) - 45) < 14) continue; const [x, z] = polar(e, r, a); table(x, z, face(e, x, z), Math.floor(a / 90) + 3); }
    for (let k = 0; k < 4; k++) put('blossom', ...polar(e, 18.4, k * 90 + 45), 0, 0.8);

    // ---- the crescent and the hill of the dome (phase 2: gardens and the dome itself, nothing in them yet)
    const cr = SQ.crescent; for (let k = 0; k < 9; k++) { put('tree', ...polar(cr, 24, k * 40), 0, 0.95); put('bench', ...polar(cr, 13, k * 40 + 20), k); }
    for (let a = 0; a < 360; a += 3.6) { const [x, z] = polar(cr, 44, a); put('bistroPlain', x, z, face(cr, x, z), 1); }
    const d = SQ.dome; special({ id: 'dome', kind: 'dome', x: d.x, z: d.z, hx: 30, hz: 30, h: 58 }, disc(d.x, d.z, 34, 20));
    for (let k = 0; k < 24; k++) { const a = k * 15 + 7.5; if (Math.abs(((a + 90 + 180) % 360) - 180) > 20) put('tree', ...polar(d, 84, a), 0, 1); if (k % 2) put('blossom', ...polar(d, 62, a), 0, 0.95); }
    for (let k = 0; k < 6; k++) table(...polar(d, 46, -90 + (k - 2.5) * 6 + (k > 2 ? 14 : -14)), 0, k);

    marketPark();
    }
    passages();
    streets();
    embankment();
    nooks();
    yards();
    parking();
    city.walks = WALKS;

    // ---- the market park: lawns, a cross of walks and a ring walk lined with stalls
    function marketPark() {
        const p = SQ.park, V = PARK;
        water({ id: 'park', kind: 'ring', x: p.x, z: p.z, r: 8.6 });
        const turn = (r, a) => polar(p, r, a), onWalk = a => { const q = ((a % 90) + 90) % 90; return Math.min(q, 90 - q); };
        // Pavilions: a bandstand, a glass cafe and a puppet theatre on three of the lawns.
        for (const [id, a, r, hx, hz, h] of [['bandstand', 45, 36, 5.6, 5.6, 6.5], ['glasshouse', 135, 37, 8.5, 5, 6], ['theatre', 225, 37, 5.5, 4.2, 6.5], ['kiosk', 315, 36, 3.2, 3.2, 5]]) { const [x, z] = turn(r, a); special({ id: 'park-' + id, kind: id, x, z, ry: face(p, x, z), hx, hz, h }); }
        let n = 0;
        // Stalls on both sides of the ring walk, their counters to the walk; six trades in turn, in groups with gaps.
        for (const [r, out, at] of [[V.ring + V.half + 1.62, true, 0], [V.ring - V.half - 1.62, false, 3]]) { const step = 3.72 / r * 57.3; let k = at; for (let a = 5; a < 365; a += step) { if (onWalk(a) * r / 57.3 < V.cross + 2.6) continue; if (k++ % 9 === 8) continue; const [x, z] = turn(r, a); if (put('stall', x, z, face(p, x, z, !out), (k * 5 + (out ? 0 : 2)) % 6, { grow: 0.02 })) n++; } }
        for (let q = 0; q < 4; q++) for (const side of [1, -1]) for (const r of [24.5, 28.4, 32.3, 70.5, 74.4, 78.3]) { const a = q * Math.PI / 2, x = p.x + r * Math.cos(a) - side * (V.cross + 1.62) * Math.sin(a), z = p.z + r * Math.sin(a) + side * (V.cross + 1.62) * Math.cos(a); if (put('stall', x, z, Math.atan2(side * Math.sin(a), -side * Math.cos(a)), (Math.round(r) + q + (side > 0 ? 3 : 0)) % 6, { grow: 0.02 })) n++; }
        city.stalls = n;
        // Tables in clusters beside the pavilions, on gravel.
        for (const [a, r, cl] of [[45, 47, 0], [135, 49, 1], [225, 48.5, 2], [315, 45, 3], [66, 26, 4], [156, 26, 5], [246, 26, 0], [336, 26, 1], [22, 84, 2], [112, 84, 3], [202, 84, 4], [292, 84, 5]]) { const [x, z] = turn(r, a), t = a / 57.3; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const u = i * 2.6 - 3.9, v = j * 2.6 - 1.3; table(x - Math.sin(t) * u + Math.cos(t) * v, z + Math.cos(t) * u + Math.sin(t) * v, t, cl); } }
        for (let k = 0; k < 40; k++) { const a = k * 9 + 4.5, far = k % 2 ? 93.2 : 88; if (onWalk(a) * far / 57.3 > V.cross + 1.5) { put(k % 3 ? 'tree' : 'blossom', ...turn(far, a), 0, 0.95 + 0.1 * (k % 3)); } if (k % 2 && onWalk(a) * 44 / 57.3 > V.cross + 2) put('blossom', ...turn(k % 4 === 1 ? 45 : 31, a), 0, 0.9); }
        for (let k = 0; k < 24; k++) { const a = k * 15; for (const r of [15.4]) if (k % 3 === 1) put('bench', ...turn(r, a), Math.atan2(-Math.cos(a / 57.3), -Math.sin(a / 57.3))); if (k % 3 === 2) put('planter', ...turn(17, a + 7), 0, k % 4); }
        for (let q = 0; q < 4; q++) for (const side of [1, -1]) for (const r of [20.5, 40, 86]) { const a = q * Math.PI / 2; put('lamp', p.x + r * Math.cos(a) - side * (V.cross + 0.4) * Math.sin(a), p.z + r * Math.sin(a) + side * (V.cross + 0.4) * Math.cos(a), Math.atan2(side * Math.sin(a), -side * Math.cos(a)), 1); }
        for (let k = 0; k < 40; k++) { const a = k * 9, [x, z] = turn(110.5, a); put(k % 2 ? 'tree' : 'lamp', x, z, face(p, x, z), k % 2 ? 0.9 : 0); }
        // Strings of lights: along the ring walk and over the cross.
        const post = (r, a) => { const [x, z] = turn(r, a); return [x, ground(x, z) + 4.3, z]; };
        // Beside the walks and never in a crossing; one that would touch a stall or a lamp moves along the walk.
        const beside = (r, a) => { for (const d of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5]) { const [x, z] = turn(r, a + d); if (onWalk(a + d) * r / 57.3 > V.cross + 0.25 && F.free(rect(x, z, 0, 0.14, 0.14), 'way')) return post(r, a + d); } return post(r, a); };
        const zig = Array.from({ length: 48 }, (_, k) => beside(V.ring + (k % 2 ? -1 : 1) * (V.half + 0.3), 3.75 + k * 7.5)); zig.forEach((p, k) => city.strings.push([p, zig[(k + 1) % 48]]));
        for (let q = 0; q < 4; q++) for (let r = 22.4; r < 50; r += 9.5) city.strings.push([post(Math.hypot(r, V.cross + 0.3), q * 90 + Math.atan2(V.cross + 0.3, r) * 57.3), post(Math.hypot(r + 9.5, V.cross + 0.3), q * 90 - Math.atan2(V.cross + 0.3, r + 9.5) * 57.3)]);
    }
    // ---- foot passages: posts at the mouths, pots and small tables at the walls, things overhead
    function passages() {
        for (const p of city.passages) {
            const l = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), u = [(p.b[0] - p.a[0]) / l, (p.b[1] - p.a[1]) / l], n = [-u[1], u[0]], at = (s, d) => [p.a[0] + u[0] * s + n[0] * d, p.a[1] + u[1] * s + n[1] * d];
            p.length = l; p.over = [];
            const T = random(SEED + 5 * p.id + 3), ry = Math.atan2(n[0], n[1]);
            for (let s = 3.4; s < l - 3; s += 2.6 + 3 * T()) { const d = T() < 0.5 ? 1 : -1, v = T(); if (v < 0.42) put('pot', ...at(s, d * (p.w / 2 - 0.45)), 0, Math.floor(T() * 4), { skip: 'door' && '' }); else if (v < 0.66 && p.w > 4.9) put(p.id % 2 ? 'squarePlain' : 'bistroPlain', ...at(s, d * (p.w / 2 - 0.5)), ry, Math.floor(T() * 6)); }
            // Overhead: a room across, arches, strings of lanterns, awnings of cloth. All above 3.4 m.
            const Hs = near(p, l), both = s => [1, -1].every(d => hit(Hs, at(s, d * (p.w / 2 + 0.7)))), roomFor = (s, h) => both(s - h) && both(s + h) && both(s);
            for (let s = 5 + 4 * T(); s < l - 5; s += 6 + 5 * T()) { if (![-1.7, -0.4, 0, 0.4, 2.9].every(o => both(s + o))) continue; const v = T(), long = 2.2 + 1.4 * T(); if ((p.covered || v < 0.16) && l > 16 && roomFor(s, long + 0.2) && !p.over.some(o => o.kind === 'room' && Math.abs(o.s - s) < 14)) p.over.push({ s, kind: 'room', long, floors: T() < 0.3 ? 2 : 1 }); else if (v < 0.4) p.over.push({ s, kind: 'arch' }); else if (v < 0.92) p.over.push({ s, kind: 'string', tone: Math.floor(T() * 3) }); else p.over.push({ s, kind: 'cloth', tone: Math.floor(T() * 6) }); }
            // Lamps on brackets, alternately left and right.
            p.lights = []; for (let s = 4, d = 1; s < l - 2; s += 11, d = -d) for (let r = p.w / 2 - 0.3; r < p.w / 2 + 0.9; r += 0.04) if (hit(Hs, at(s, d * r))) { p.lights.push([...at(s, d * (r - 0.03)), Math.atan2(-n[0] * d, -n[1] * d)]); break; }
        }
    }
    function near(p, l) { const x = (p.a[0] + p.b[0]) / 2, z = (p.a[1] + p.b[1]) / 2; return city.houses.filter(h => !h.level && Math.abs(h.x - x) < l / 2 + 24 && Math.abs(h.z - z) < l / 2 + 24); }
    function hit(Hs, [x, z]) { return Hs.some(h => contains(h.P, x, z)); }
    // ---- streets: trees and lamps at the kerb, tables and boxes in front of shops, lamps on the walls of lanes
    function streets() {
        const walk = (s, at) => { let i = 1; while (i < s.s.length - 1 && s.s[i] < at) i++; const j = i % s.line.length, t = (at - s.s[i - 1]) / (s.s[i] - s.s[i - 1]), a = s.line[i - 1], b = s.line[j], p = s.n[i - 1], q = s.n[j], nx = p[0] + (q[0] - p[0]) * t, nz = p[1] + (q[1] - p[1]) * t, l = Math.hypot(nx, nz); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, nx / l, nz / l]; };
        city.walk = walk;
        for (const s of STREETS) {
            if (s.kind === 'lane') { // lamps on the house walls, on posts beside the walk where there is no wall
                s.lights = []; for (let at = 9, d = 1; at < s.length - 6; at += 15, d = -d) { const [x, z, nx, nz] = walk(s, at), was = s.lights.length; for (let r = s.b - 0.4; r < s.b + 2.4; r += 0.04) if (city.houses.some(h => !h.level && Math.abs(h.x - x) < 26 && Math.abs(h.z - z) < 26 && contains(h.P, x + nx * r * d, z + nz * r * d))) { s.lights.push([x + nx * (r - 0.03) * d, z + nz * (r - 0.03) * d, Math.atan2(-nx * d, -nz * d)]); break; }
                    if (s.lights.length === was) for (const o of [0, 1.2, -1.2, 2.4, -2.4]) { const [u, v, p, q] = walk(s, at + o); if (put('lamp', u + p * (s.b + 0.4) * d, v + q * (s.b + 0.4) * d, Math.atan2(-p * d, -q * d), 0)) break; } }
                continue;
            }
            if (['circus', 'park-ring'].includes(s.id) || s.bare) continue;
            const grand = s.kind === 'axis' || s.kind === 'avenue', gap = s.kind === 'axis' ? 9 : 11, off = s.h + (grand ? s.kind === 'axis' ? 1.35 : 0.72 : 0.5);
            for (let at = 7, k = 0; at < s.length - 6; at += gap, k++) {
                const [x, z, nx, nz] = walk(s, at);
                for (const d of s.id === 'quay' ? [1, -1] : [1, -1]) {
                    const px = x + nx * off * d, pz = z + nz * off * d, ry = Math.atan2(-nx * d, -nz * d);
                    if (grand && (k + (d > 0 ? 0 : 1)) % 3 !== 1) put('tree', px, pz, ry, s.kind === 'axis' ? 1.05 : 0.85); else if ((k + (d > 0 ? 0 : 1)) % (grand ? 3 : 2) === (grand ? 1 : 0)) put('lamp', px, pz, ry, 0);
                    if (s.kind === 'axis' && k % 2) { put('bench', x + nx * 9.2 * d + 0, pz + 3, ry); }
                }
            }
            if (s.kind === 'axis') for (let at = 12; at < s.length - 8; at += 2.6) { const [x, z, nx, nz] = walk(s, at); for (const d of [1, -1]) if (Math.floor(at / 16) % 2 === (d > 0 ? 0 : 1)) table(x + nx * 12.6 * d, z + nz * 12.6 * d, 0, Math.floor(at / 16) % 6); }
        }
        // In front of the shops: the sets of their trade (T-036). What belongs at the wall first, then the tables.
        for (const h of city.houses) {
            if (!h.shop || h.kind === 'arcade') continue;
            const kinds = setsOf(h.shop.trade), a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]], ry = Math.atan2(n[0], n[1]), side = sideOf(a[2]), Q = (s, o) => [a[0] + u[0] * s + n[0] * o, a[1] + u[1] * s + n[1] * o];
            if (side === 'edge' || side === 'rear') continue;
            const line = (k, s0, s1, most) => { const [hx, hz] = FOOT[k]; let c = 0; for (let s = s0; s < s1 && c < most; s += 0.4) if (put(k, ...Q(s, hz + (SET[k].wall ? 0.2 : 0.14)), ry, h.id % 6)) { c++; s += 2 * hx - 0.2; } return c; };
            // The door is at l - 1.25; the bench with the menu stands next to it.
            for (const k of kinds) if (k === 'menu') line(k, Math.max(1.2, l - 3.6), l - 1, 1); else if (SET[k].wall) line(k, 1.2, l - 1, k === 'fruit' || k === 'flowers' ? 3 : 2);
            const seats = kinds.filter(k => !SET[k].wall); if (!seats.length) continue;
            const big = seats.find(k => k === 'bistro' || k === 'square'), small = seats.find(k => k !== big);
            if (side === 'passage' || !big || !line(big, 1.35, l - 1.2, 9)) line(small, 1.15, l - 1, 9);
        }
    }
    // ---- where squares and streets meet the embankment: tables, kiosks, planting on the paved places behind the walk
    function embankment() {
        let k = 0;
        for (const [x0, x1, what] of APRONS) {
            if (what === 'head') continue;
            const at = (x, back) => [x, south(x) + back], ry = x => Math.atan2(0, 1) * 0 + Math.PI + Math.atan((south(x + 1) - south(x - 1)) / 2) * -1;
            if (what === 'cafe') { const m0 = (x0 + x1) / 2, [x, z] = at(m0, 23.6); special({ id: 'kiosk' + k, kind: 'kiosk', x, z, ry: ry(m0), hx: 2.6, hz: 2.2, h: 4.8, y: TOP }); for (let u = x0 + 2; u < x1 - 1.6; u += 2.6) for (const b of [15.2, 17.8]) table(...at(u, b), ry(u), k % 6); for (const u of [x0 + 1.2, x1 - 1.2]) for (const b of [21.5, 25.4]) put('planter', ...at(u, b), 0, k % 4); for (const u of [x0 + 5, x1 - 5]) put('blossom', ...at(u, 23.5), 0, 0.85); k++; }
            else { for (const q of [1, -1]) { const m0 = SQ.river.x + q * 62, [x, z] = at(m0, 23.4); special({ id: 'kiosk' + (q > 0 ? 'E' : 'W'), kind: 'kiosk', x, z, ry: ry(m0), hx: 2.6, hz: 2.2, h: 4.8, y: TOP }); for (let u = -3; u <= 3; u++) for (const b of [15.2, 17.8]) table(...at(m0 + u * 2.6, b), ry(m0), q > 0 ? 4 : 2); for (const u of [18, 28, 38, 48]) put(u % 20 ? 'blossom' : 'planter', ...at(SQ.river.x + q * u, 22), 0, u % 20 ? 0.85 : 1); } }
        }
    }
    // ---- small places left between the blocks: a tree with seats round it, a lamp, a few tables where there is room
    function nooks() {
        city.nooks.forEach((o, i) => {
            const r = o.r, k = r > 5 ? 0.95 : 0.7;
            put(i % 3 === 1 ? 'blossom' : 'tree', o.x, o.z, 0, k);
            for (let a = 0; a < (r > 5 ? 5 : 3); a++) { const [x, z] = polar(o, r > 5 ? 2.5 : 1.9, a * (r > 5 ? 72 : 120) + i * 31); put('bench', x, z, face(o, x, z, true)); }
            put('lamp', ...polar(o, Math.min(r - 0.8, 5), i * 47), 0, 1); if (r > 6) put('lamp', ...polar(o, r - 1.2, i * 47 + 180), 0, 1);
            if (r > 4.2) for (let a = i * 20, n = 0; a < i * 20 + 360 && n < 9; a += 2.6 / (r - 0.9) * 57.3) { const [x, z] = polar(o, r - 0.9, a); n += table(x, z, face(o, x, z), i % 6) ? 1 : 0; }
        });
    }
    // ---- terraces in open blocks, a tree in the closed ones
    function yards() {
        for (const y of city.yards) {
            const P = inset(y.poly.map(q => [q[0], q[1], 'x']), 1.4) || y.poly, x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0])), z0 = Math.min(...P.map(q => q[1])), z1 = Math.max(...P.map(q => q[1])), tone = y.block % 6; let n = 0;
            for (let x = x0 + 1; x < x1; x += 3.4) for (let z = z0 + 1; z < z1; z += 3.6) { if (!contains(P, x, z)) continue; const v = R(); if (v < 0.13) put('blossom', x, z, 0, 0.8); else if (v < 0.2) put('planter', x, z, 0, tone % 4); else if (n < 14 && v < 0.75 && y.kind !== 'court') n += table(x, z, 0.3, tone) ? 1 : 0; else if (v > 0.93) put('bench', x, z, v * 90); }
        }
    }
    // ---- parked cars: at the kerb of streets, on one side of lanes; 4.5 m stay free, joins and crossings too
    function parking() {
        for (const s of STREETS) {
            if (['circus', 'crescent', 'hill-ring', 'arc'].includes(s.id) || s.kind === 'quay' || s.bare) continue;
            const T = random(SEED + s.id.length * 77 + Math.floor(s.length)), others = STREETS.filter(o => o !== s), sides = s.kind === 'lane' ? null : s.h >= 5 ? [1, -1] : [1];
            for (let at = 16; at < s.length - 16; at += 6.3) {
                if (s.kind === 'lane' && Math.abs(at % 38 - 19) > 12.7) continue;       // room to swing over where the parked cars change sides
                const [x, z, nx, nz] = city.walk(s, at), list = sides || [Math.floor(at / 38) % 2 ? 1 : -1];
                for (const d of list) {
                    const o = s.h - 1.17, px = x + nx * o * d, pz = z + nz * o * d; if (T() > (s.kind === 'lane' ? 0.42 : 0.62) || others.some(q => lineGap(q, px, pz) < q.h + 7)) continue;
                    const [x1, z1] = city.walk(s, at - 1.5), [x2, z2] = city.walk(s, at + 1.5), ry = Math.atan2(x2 - x1, z2 - z1) + (d > 0 ? Math.PI : 0), P = rect(px, pz, ry, FOOT.car[0] + 0.05, FOOT.car[1]);
                    // All of it on the carriageway, and what is left beside it is wide enough.
                    if (!outline(P, onRoad) || !P.every(p => lineGap(s, p[0], p[1]) > 4.55 - s.h) || !F.free(P, 'lane') || TOWN && Math.abs(ground(x2, z2) - ground(x1, z1)) > 0.12) continue;
                    F.add(P, 'car'); props.car.push([px, pz, ry, T(), ground(px, pz) - KERB]);
                }
            }
        }
    }
    return city;
}
// The market park: middle of the ring walk, half its width, half the width of the cross, edge of the lawns.
export const PARK = { ring: 58, half: 2.6, cross: 3.2, plaza: 19, lawn: 97 };
const WALKS = { park: PARK };
