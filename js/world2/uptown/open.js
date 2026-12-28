// T-050 stage 2: what stands on the church square and on the open land of the uptown quarter: the minster, the stone
// bridges, the brook, terraces of vines between dry-stone walls, villas, cypresses, the steps of steep alleys, signs.
// furnish() puts it into the plan of the town (city.special, city.props), KINDS draws the pieces of its own.
import { tile, plain, shine, M, lin } from '../oldtown/mesh.js';
import { L } from '../oldtown/paint.js';
import { local, win, block } from '../oldtown/squares.js';
import { sectorOf, SECT } from '../oldtown/ground.js';
import { MINSTER, BY, STREETS, ROADS, BRIDGES, BOX, brook, base, deck, inside, covers, along, walk, onRoad, inEstate } from './land.js';
import { PATHS, VILLAS, REGION, HILL } from './map.js';
import { place as estate } from './estate.js';
import { SIZE, BOXES } from './minster.js';

const DRY = tile(L.ASHLAR, 0xb8aa90, 20), COPE = tile(L.ASHLAR, 0xd2c6ac, 30), ARCH = tile(L.ASHLAR, 0xcdbd9e, 24), CYPRESS = tile(L.GRASS, 0xa0c094, 10), VINE = tile(L.GRASS, 0xf2f0c0, 9), HUES = [0xe6ecc0, 0xc8dcae, 0xfaeca0, 0xf2cf94].map(c => ({ l: L.GRASS, k: 1, t: 0, p: 0, c: lin(c) })), TOPS = [0x6f8f36, 0x587d34, 0x93963a, 0x96763a].map(c => tile(L.PLASTER, c, 40)), TILE = { l: L.TILE, k: 1, t: 0, p: 0, c: lin(0xb4683f) }, BARK = tile(L.WOOD, 0x7a6048, 14);
const hash = (x, z, k = 0) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
const hyp = Math.hypot;

// ---- the plan
export function furnish({ city, put, table, special, water, polar, face, field, rect }) {
    const c = MINSTER, P = Object.assign(city.props, { vine: [], cypress: [], shrub: [] }), S = { kinds: {} };
    // One piece per sector and kind, so that each is built and dropped with its sector.
    const lot = (kind, x, z, item, y, tall = 6) => { const id = sectorOf(x, z), k = kind + id; let o = S.kinds[k]; if (!o) { o = S.kinds[k] = { id: k, kind, x: SECT.x0 + (id % SECT.nx + 0.5) * SECT.w, z: SECT.z0 + (Math.floor(id / SECT.nx) + 0.5) * SECT.d, ry: 0, y: 0, tall: 0, items: [], boxes: [] }; city.special.push(o); } o.items.push(item); o.tall = Math.max(o.tall, y + tall); return o; };
    const solid = (o, x, z, hx, hz, y0, y1, ry = 0) => o.boxes.push([x - o.x, z - o.z, hx, hz, y0, y1, ry]);
    // ---- church square
    special({ id: 'minster', kind: 'minster', x: c.church, z: c.z, ry: 0, hx: 17.6, hz: SIZE.aisle + 0.6, tall: 62, boxes: BOXES, prism: [17, SIZE.aisle, 11] });
    field.add(rect(c.church + SIZE.tower[0], c.z + SIZE.tower[1], 0, 5.2, 5.2), 'building'); field.add(rect(c.church + 21, c.z, 0, 4.5, 5), 'door');
    water({ id: 'minster', kind: 'tiered', x: c.x, z: c.z, r: 5.6 });
    for (let k = 0; k < 8; k++) { const [x, z] = polar(c, 9.4, k * 45 + 22.5); put('bench', x, z, face(c, x, z)); const [u, v] = polar(c, 14.6, k * 45); put(k % 2 ? 'tree' : 'planter', u, v, 0, k % 2 ? 0.8 : k % 4); const [s, t] = polar(c, 16.6, k * 45 + 22.5); put('lamp', s, t, face(c, s, t), 1); }
    for (const [a0, a1] of [[-70, -20], [20, 70], [214, 250]]) for (let a = a0, k = 0; a <= a1; a += 4.9, k++) { if (k % 5 === 4) continue; const [x, z] = polar(c, 30.4, a); table(x, z, face(c, x, z), Math.floor(k / 5) + (a0 > 0 ? 3 : 0)); }
    for (const a of [-76, -14, 14, 76, 104, 126, 146, 212, 256]) { const [x, z] = polar(c, 28.4, a); put('lamp', x, z, face(c, x, z), 1); }
    for (const [u, v] of [[8, 13.5], [2, 13.8], [-4, 14], [-10, 13.8], [2, -13], [-14, -13.5]]) put('tree', c.church + u, c.z + v, 0, 0.8);
    // ---- steps where a foot passage climbs
    for (const p of city.passages) {
        const l = hyp(p.b[0] - p.a[0], p.b[1] - p.a[1]), n = Math.ceil(l / 2), u = [(p.b[0] - p.a[0]) / l, (p.b[1] - p.a[1]) / l]; let run = null;
        const Y = k => base(p.a[0] + u[0] * l * k / n, p.a[1] + u[1] * l * k / n), close = k => { if (run !== null && k - run > 1) { const s0 = run * l / n, s1 = k * l / n, m = (s0 + s1) / 2, x = p.a[0] + u[0] * m, z = p.a[1] + u[1] * m; lot('steps', x, z, { x: p.a[0], z: p.a[1], u, s0, s1, w: p.w / 2 + 0.7 }, base(x, z)); } run = null; };
        for (let k = 0; k < n; k++) { const g = Math.abs(Y(k + 1) - Y(k)) / (l / n); if (g > 0.13) { if (run === null) run = k; } else close(k); } close(n);
    }
    // ---- bridges
    for (const b of BRIDGES) {
        const m = b.path[Math.floor(b.path.length / 2)], o = { id: b.id, kind: 'bridge', x: m[0], z: m[1], ry: 0, y: 0, tall: deck(b, b.s1 / 2 + b.s0 / 2) + 2, bridge: b, boxes: [] }; city.special.push(o);
        for (let i = 1; i < b.path.length; i++) { const p = b.path[i - 1], q = b.path[i], l = hyp(q[0] - p[0], q[1] - p[1]), w = b.wide - 0.18, y = Math.min(deck(b, p[4]), deck(b, q[4])), ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); for (const d of [1, -1]) solid(o, (p[0] + q[0]) / 2 + p[2] * w * d, (p[1] + q[1]) / 2 + p[3] * w * d, l / 2 + 0.05, 0.2, y - 0.6, y + 1.25, ry); }
        if (b.street) for (let k = 0; k <= b.arches; k++) { const q = b.s0 + (b.s1 - b.s0) * k / b.arches, s = b.street, [x, z, nx, nz] = walk(s, q), y = deck(b, q); solid(o, x, z, b.arches > 1 && k % b.arches ? 1.3 : 1.2, b.wide, y - 6, y - 1, Math.atan2(-nx, -nz) + Math.PI); }
    }
    for (let i = 1; i < brook.length; i++) { const a = brook[i - 1], b = brook[i]; lot('brook', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [a, b], a[3], 1); }
    // ---- open land: what is planned there keeps off roads, walks, water and one another
    const taken = [], clear = (x, z, r) => covers(x, z) > r && !inEstate(x, z, r + 0.8) && inside(x, z) < -r - 0.5 && !onRoad(x, z) && taken.every(t => hyp(t[0] - x, t[1] - z) > t[2] + r) && ROADS.every(s => along(s, x, z)[1] > s.h + r + 0.4) && PATHS.every(l => l.every((p, i) => !i || gap(x, z, l[i - 1], p) > 1.4 + r)) && brook.every(p => hyp(p[0] - x, p[1] - z) > p[2] + 1 + r) && BRIDGES.every(b => b.path.every(p => hyp(p[0] - x, p[1] - z) > b.wide + 1 + r));
    const gap = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return hyp(x - a[0] - t * dx, z - a[1] - t * dz); };
    const plant = (kind, x, z, s = 1, r = 0.8) => { if (!clear(x, z, r)) return false; taken.push([x, z, r]); P[kind].push([x, z, hash(x, z, 9) * 6, s, base(x, z) - 0.08]); return true; };
    // Small plants: lavender 1, roses 2, clipped box 3, flowers 4, tall grass 6.
    const shrub = (set, x, z, s = 1, hue = 0) => P.shrub.push([x, z, hash(x, z, 7) * 6, s, base(x, z) - 0.03, hue, set]);
    // Villas, their long side to the road.
    const road = BY['villa-road'];
    VILLAS.forEach(([q, side, kind], i) => {
        const [x0, z0, nx, nz] = walk(road, q), d = side * 16.5, x = x0 + nx * d, z = z0 + nz * d, ry = Math.atan2(-nx * side, -nz * side), fx = x0 + nx * side * 9.6, fz = z0 + nz * side * 9.6, y = Math.max(base(fx, fz), base(x, z) - 2.6) + 0.25;
        taken.push([x, z, 11.5]); city.special.push({ id: 'villa' + i, kind: 'villa', x, z, ry, y, tall: 13, shape: kind, seed: 7 + i * 13, fall: y - Math.min(...rect(x, z, ry, 9, 7).map(p => base(...p))) + 0.8, boxes: [[0, 0, 7, 4.6, -6, 9.2], ...(kind === 0 ? [[-8.6, 1.2, 2.5, 2.5, -6, 11.4]] : kind === 1 ? [[7.6, -1.6, 3.4, 3.6, -6, 4.6]] : [[-8.4, -1, 2.6, 4, -6, 4.8], [8.4, -1, 2.6, 4, -6, 4.8]])], prism: [7, 4.6, 7.4] });
        for (const u of [-1, 1]) for (const e of [0, 1]) { const a = x + Math.cos(ry) * u * (9.8 + e * 1.4) + Math.sin(ry) * (7 - e * 5), b = z - Math.sin(ry) * u * (9.8 + e * 1.4) + Math.cos(ry) * (7 - e * 5); if (covers(a, b) > 1 && !onRoad(a, b) && along(road, a, b)[1] > 4.4) cypress(a, b, 7.4 + 2.4 * hash(a, b)); }
        // Its garden: lavender along the front, roses under the windows, clipped balls by the steps.
        const G = (set, u, v, s) => { const a = x + u * Math.cos(ry) + v * Math.sin(ry), b = z - u * Math.sin(ry) + v * Math.cos(ry); if (covers(a, b) > 1 && !onRoad(a, b)) shrub(set, a, b, s); };
        for (let u = -8; u <= 8; u += 0.95) { if (Math.abs(u) > 1.6) G(1, u, 8.2, 1.05); if (Math.abs(u) > 2 && Math.abs(u) < 6.8) G(2, u, 5.35, 0.95); } for (const u of [-1.9, 1.9]) for (const v of [6.2, 8.2]) G(3, u, v, 1.1);
    });
    estate({ city, P, solid, table, water, cypress });
    function cypress(x, z, h) { const y = base(x, z); P.cypress.push([x, z, hash(x, z) * 6, h / 9, y, 0, 1]); solid(lot('cypress', x, z, [x, y, z, h], y, h), x, z, 0.3, 0.3, y - 0.5, y + 3); taken.push([x, z, 1.1]); }
    for (let q = 9, k = 0; q < road.length - 8; q += 11.5, k++) { const [x, z, nx, nz] = walk(road, q), d = (k % 2 ? 1 : -1) * 5.6, a = x + nx * d, b = z + nz * d; if (clear(a, b, 1)) cypress(a, b, 7 + 2.6 * hash(a, b)); }
    // Willows along the brook and the quay, trees on the meadows and the outer side of the streets.
    for (let i = 14, k = 0; i < brook.length - 2; i += 3, k++) { const p = brook[i], q = brook[i + 1], l = hyp(q[0] - p[0], q[1] - p[1]), d = (k % 2 ? 1 : -1) * (p[2] + 3.4); plant('blossom', p[0] - (q[1] - p[1]) / l * d, p[1] + (q[0] - p[0]) / l * d, 0.85 + 0.3 * hash(i, k), 1.6); }
    { const s = BY['quay-west']; for (let q = 12; q < s.length - 8; q += 12) { const [x, z, nx, nz] = walk(s, q); for (const d of [12, -12]) if (covers(x + nx * d, z + nz * d) > 1 && inside(x + nx * d, z + nz * d) < -1) plant('blossom', x + nx * d, z + nz * d, 1, 1.4); } }
    for (let i = 0; i < 360; i++) { const x = BOX[0] + (BOX[1] - BOX[0]) * hash(i, 1), z = 215 + (640 - 215) * hash(i, 2); if (clear(x, z, 3.6) && base(x, z) < 34) plant('tree', x, z, 0.8 + 0.4 * hash(i, 3), 3.6); }
    for (let i = 0; i < 420; i++) { const x = BOX[0] + 200 * hash(i, 4), z = 640 + 660 * hash(i, 5); if (!vineyard(x, z) && clear(x, z, 4.2)) plant('tree', x, z, 0.85 + 0.45 * hash(i, 6), 4.2); }
    // Lamps and benches of the park and of the roads.
    const post = (x, z, ry) => { if (covers(x, z) > 0.6 && !onRoad(x, z) && !P.lamp.some(p => hyp(p[0] - x, p[1] - z) < 7)) { P.lamp.push([x, z, ry, 0, base(x, z)]); taken.push([x, z, 0.5]); } };
    for (const s of ROADS) for (let q = 10, k = 0; q < s.length - 6; q += s.id === 'villa-road' ? 30 : 19, k++) { const [x, z, nx, nz] = walk(s, q), d = (k % 2 ? 1 : -1) * (s.h + 0.7); if (BRIDGES.some(b => b.street === s && q > b.s0 - 2 && q < b.s1 + 2)) continue; post(x + nx * d, z + nz * d, Math.atan2(-nx * d, -nz * d)); }
    for (const l of PATHS) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = hyp(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / n, nz = (b[0] - a[0]) / n, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (n < 9) continue; post(x + nx * 1.7, z + nz * 1.7, Math.atan2(-nx, -nz)); const u = x - nx * 1.9 + (b[0] - a[0]) / n * 2, v = z - nz * 1.9 + (b[1] - a[1]) / n * 2; if (covers(u, v) > 1 && !onRoad(u, v)) { P.bench.push([u, v, Math.atan2(nx, nz), 0, base(u, v)]); taken.push([u, v, 1.1]); } }
    // ---- vines along the contours, a dry-stone wall in place of every sixth row
    const RISE = 1.12, G = 4;
    // Parcels: steps of grass run down the slope every 40 m, a wall every sixth row; each parcel has its own kind of vine.
    const lane = (x, z) => { const v = z - 0.38 * x + 4000; return [Math.floor(v / 40), v % 40]; };
    for (let x = BOX[0]; x < -735; x += G) for (let z = 692; z < 1192; z += G) {
        const m = [x + G / 2, z + G / 2]; if (!vineyard(...m) || !clear(m[0], m[1], 2.1) || HILL && hyp(m[0] + 910, m[1] - 1119) < 13.5) continue;
        const Q = [[x, z], [x + G, z], [x + G, z + G], [x, z + G]], Y = Q.map(p => base(...p)), lo = Math.min(...Y), hi = Math.max(...Y);
        for (let k = Math.ceil(lo / RISE); k * RISE < hi; k++) {
            const y = k * RISE, on = []; for (let i = 0; i < 4; i++) { const a = Y[i] - y, b = Y[(i + 1) % 4] - y; if (a > 0 !== b > 0) { const t = a / (a - b), p = Q[i], q = Q[(i + 1) % 4]; on.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
            if (on.length !== 2) continue;
            const w = k % 6 === 0, wide = w ? 2.6 : 3.4, [n, v0] = lane(...on[0]), v1 = v0 + lane(...on[1])[1] - lane(...on[0])[1] + 40 * (lane(...on[1])[0] - n);
            // Cut at the steps, so that every row ends in one line.
            let t0 = 0, t1 = 1; for (const e of [0, 40]) { const A = e - wide / 2, B = e + wide / 2, d = v1 - v0; if (Math.max(v0, v1) <= A || Math.min(v0, v1) >= B) continue; const p = Math.abs(d) < 1e-6 ? 0 : (A - v0) / d, q = Math.abs(d) < 1e-6 ? 1 : (B - v0) / d, a = Math.min(p, q), b = Math.max(p, q); if (a <= 0 && b >= 1) t1 = -1; else if (a <= 0) t0 = Math.max(t0, b); else t1 = Math.min(t1, a); }
            if (t1 <= t0) continue; const at = t => [on[0][0] + (on[1][0] - on[0][0]) * t, on[0][1] + (on[1][1] - on[0][1]) * t], a = at(t0), b = at(t1), l = hyp(b[0] - a[0], b[1] - a[1]); if (l < 0.3) continue;
            const hue = [0, 1, 0, 2, 1, 0, 3, 1][(n * 3 + Math.floor(k / 6)) % 8], ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
            if (w) { solid(lot('terrace', m[0], m[1], [a, b, y, k], y, 2), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + 0.05, 0.28, y - 1, y + 0.85, ry); continue; }
            lot('vines', m[0], m[1], [a, b, y, k, hue], y, 2);
            const c = Math.max(1, Math.round(l / 1.45)); if (l > 0.7) for (let i = 0; i < c; i++) { const t = (i + 0.5) / c, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; P.vine.push([x, z, ry + (hash(x, z) < 0.5 ? Math.PI : 0), 0.94 + 0.16 * hash(z, x), base(x, z), hue]); }
            // A rose bush at the end of every row, as growers plant them.
            for (const [t, p, q] of [[t0, a, b], [1 - t1, b, a]]) if (t > 0) { const x = p[0] - (q[0] - p[0]) / l * 0.8, z = p[1] - (q[1] - p[1]) / l * 0.8; shrub(2, x, z, 0.9); }
        }
    }
    // Lavender on both sides of the villa road, olive trees above and below it, flowers and tall grass on the open slopes.
    for (let q = 7; q < road.length - 7; q += 1) { const [x, z, nx, nz] = walk(road, q); for (const d of [4.35, -4.35]) { const a = x + nx * d, b = z + nz * d; if (Math.floor(q / 13) % 5 !== 4 && covers(a, b) > 1 && !onRoad(a, b) && !inEstate(a, b, 1) && !P.lamp.some(p => hyp(p[0] - a, p[1] - b) < 1)) shrub(1, a, b, 1 + 0.2 * hash(a, b)); } }
    if (HILL) { const s = BY['hill-gate']; for (let q = 3; q < s.length - 7; q += 1) { const [x, z, nx, nz] = walk(s, q); for (const d of [5.5, -5.5]) { const a = x + nx * d, b = z + nz * d; if (covers(a, b) > 1 && !onRoad(a, b) && !P.lamp.some(p => hyp(p[0] - a, p[1] - b) < 1)) shrub(1, a, b, 1 + 0.2 * hash(a, b)); } } }
    for (let i = 0; i < 700; i++) { const x = BOX[0] + 190 * hash(i, 14), z = 690 + 500 * hash(i, 15); if (vineyard(x, z) || !clear(x, z, 2.2) || base(x, z) > 60) continue; taken.push([x, z, 2.6]); const y = base(x, z); P.cypress.push([x, z, hash(i, 16) * 6, 1.05 + 0.4 * hash(i, 17), y, 0, 2]); }
    for (let i = 0; i < 5200; i++) { const x = BOX[0] + (BOX[1] - BOX[0]) * hash(i, 21), z = 215 + 1080 * hash(i, 22), f = hash(Math.floor(x / 9), Math.floor(z / 9), 3); if (f < 0.45 || inside(x, z) > -1 || covers(x, z) < 0.6 || onRoad(x, z) || inEstate(x, z, 0.5) || brook.some(p => hyp(p[0] - x, p[1] - z) < p[2] + 0.2) || PATHS.some(l => l.some((p, k) => k && gap(x, z, l[k - 1], p) < 1.8)) || ROADS.some(s => along(s, x, z)[1] < s.h + 2.6)) continue; if (vineyard(x, z) && lane(x, z)[1] > 2 && lane(x, z)[1] < 38) continue; shrub(f > 0.75 ? 4 : 6, x, z, 0.8 + 0.5 * hash(i, 23)); }
    for (const p of brook) for (const s of [1, -1]) { const q = brook[Math.min(brook.length - 1, brook.indexOf(p) + 1)], o = brook[Math.max(0, brook.indexOf(p) - 1)], l = hyp(q[0] - o[0], q[1] - o[1]) || 1, x = p[0] - (q[1] - o[1]) / l * (p[2] + 0.7) * s, z = p[1] + (q[0] - o[0]) / l * (p[2] + 0.7) * s; if (hash(x, z) < 0.75 && !onRoad(x, z) && !BRIDGES.some(b => b.path.some(e => hyp(e[0] - x, e[1] - z) < b.wide + 1.5))) shrub(6, x, z, 1.1 + 0.5 * hash(z, x)); }
    // ---- a wall round the open land, with gaps to walk through
    REGION.forEach((a, i) => { const b = REGION[(i + 1) % REGION.length], l = hyp(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 4), at = s => [a[0] + (b[0] - a[0]) * s + 0, a[1] + (b[1] - a[1]) * s]; if (a[0] > -600 || b[0] > -600) return; for (let k = 0; k < n; k++) { const p = at(k / n), q = at((k + 1) / n), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2; if ((k + i * 3) % 11 > 8 || onRoad(x, z) || onRoad(...p) || onRoad(...q) || HILL && hyp(x + 920, z - 1121) < 6.2 || along(BY['park-street'], x, z)[1] < 9 || brook.some(e => hyp(e[0] - x, e[1] - z) < e[2] + 3)) continue; const y = Math.min(base(...p), base(...q)); solid(lot('fence', x, z, [p, q], y, 2), x, z, l / n / 2, 0.28, y - 1, y + 0.95, Math.atan2(-(q[1] - p[1]), q[0] - p[0])); } });
    // ---- stop signs with the name of the street that ends there
    for (const s of [...STREETS, ...ROADS]) if (!s.loop) for (const e of [0, 1]) {
        if (!s.join[e]) continue; const o = [...STREETS, ...ROADS].filter(t => t !== s).map(t => [along(t, ...(e ? s.line.at(-1) : s.line[0]))[1], t]).sort((p, q) => p[0] - q[0])[0][1], q = (e ? s.length : 0) + (e ? -1 : 1) * (o.b + 1.6), [x, z, nx, nz] = walk(s, q), d = (e ? -1 : 1) * (s.h + 0.42), u = x + nx * d, v = z + nz * d; if (onRoad(u, v) || Math.abs(q - s.length / 2) < 1) continue;
        // Its face to those who come along the street.
        const y = base(u, v), t = [nz * (e ? -1 : 1), -nx * (e ? -1 : 1)]; solid(lot('sign', u, v, { x: u, y, z: v, ry: Math.atan2(t[0], t[1]), name: s.name ? s.name[0].toUpperCase() : '' }, y, 4), u, v, 0.09, 0.09, y - 0.5, y + 2.8);
    }
    city.strings = [];
}
// The slopes on both sides of the villa road.
export const vineyard = (x, z) => x < -738 && z > 694 && z < 1186 && (x < -775 || z < 1000) && base(x, z) > 17;

// ---- how the pieces look
const wallRun = (g, a, b, y0, y1, t, m, cap, h0 = y1, h1 = y1) => {
    const l = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * t, nz = (b[0] - a[0]) / l * t, V = (p, s, y) => [p[0] + nx * s, y, p[1] + nz * s];
    g.panel(V(a, 1, y0), V(b, 1, y0), V(b, 1, h1), V(a, 1, h0), m); g.panel(V(b, -1, y0), V(a, -1, y0), V(a, -1, h0), V(b, -1, h1), m); g.panel(V(a, 1, h0), V(b, 1, h1), V(b, -1, h1), V(a, -1, h0), cap);
};
const ends = (g, p, d, y0, y1, t, m) => { const nx = -d[1] * t, nz = d[0] * t; g.panel([p[0] + nx, y0, p[1] + nz], [p[0] + nx, y1, p[1] + nz], [p[0] - nx, y1, p[1] - nz], [p[0] - nx, y0, p[1] - nz], m); g.panel([p[0] - nx, y0, p[1] - nz], [p[0] - nx, y1, p[1] - nz], [p[0] + nx, y1, p[1] + nz], [p[0] + nx, y0, p[1] + nz], m); };
function bridge(g, o, fine) {
    const b = o.bridge, L0 = b.s1 - b.s0, n = Math.ceil(L0 / (fine ? 1.1 : 3)), W = b.wide, foot = !b.street, pier = foot ? 0.5 : 1.3, span = L0 / b.arches, at = q => { if (!foot) return walk(b.street, q); const t = q / b.s1, dx = (b.b[0] - b.a[0]) / b.s1, dz = (b.b[1] - b.a[1]) / b.s1; return [b.a[0] + (b.b[0] - b.a[0]) * t, b.a[1] + (b.b[1] - b.a[1]) * t, -dz, dx]; };
    // The underside: round arches between piers that go down into the bed.
    const under = q => { const u = (q - b.s0) % span - span / 2, a = span / 2 - pier, i = Math.floor(Math.min(L0 - 0.01, q - b.s0) / span), top = deck(b, b.s0 + (i + 0.5) * span) - (foot ? 0.38 : 0.85), rise = Math.min(a, foot ? 1.5 : b.arches > 1 ? 3.1 : 3.2); return Math.abs(u) >= a - 1e-6 ? null : top - rise + rise * Math.sqrt(1 - (u / a) ** 2); };
    const Q = []; for (let i = 0; i <= n; i++) Q.push(b.s0 + L0 * i / n); for (let k = 0; k < b.arches; k++) for (const s of [pier, span - pier]) for (const e of [-0.001, 0.001]) Q.push(b.s0 + k * span + s + e); Q.sort((p, q) => p - q);
    const V = (q, d, y) => { const p = at(q); return [p[0] + p[2] * d, y, p[1] + p[3] * d]; }, bed = q => { const p = at(q); return Math.min(base(p[0], p[1]), base(p[0] + p[2] * W, p[1] + p[3] * W), base(p[0] - p[2] * W, p[1] - p[3] * W)) - 1.2; };
    for (let i = 1; i < Q.length; i++) {
        const p = Q[i - 1], q = Q[i]; if (q - p < 1e-9) continue; const m = (p + q) / 2, open = under(m) !== null, y0 = open ? under(p) ?? under(m) : bed(p), y1 = open ? under(q) ?? under(m) : bed(q), d0 = deck(b, p), d1 = deck(b, q), top = foot ? 0.95 : 1.05, t = foot ? 0.22 : 0.36;
        for (const s of [1, -1]) {
            const F = (a, c, e, f, m2) => s > 0 ? g.panel(a, c, e, f, m2) : g.panel(c, a, f, e, m2);
            F(V(p, W * s, y0), V(q, W * s, y1), V(q, W * s, d1 + top), V(p, W * s, d0 + top), ARCH); F(V(q, (W - t) * s, d1), V(p, (W - t) * s, d0), V(p, (W - t) * s, d0 + top), V(q, (W - t) * s, d1 + top), ARCH);
            F(V(p, (W + 0.08) * s, d0 + top), V(q, (W + 0.08) * s, d1 + top), V(q, (W - t - 0.08) * s, d1 + top), V(p, (W - t - 0.08) * s, d0 + top), COPE); if (fine) { F(V(p, (W + 0.08) * s, d0 + top - 0.16), V(q, (W + 0.08) * s, d1 + top - 0.16), V(q, (W + 0.08) * s, d1 + top), V(p, (W + 0.08) * s, d0 + top), COPE); F(V(p, (W + 0.12) * s, d0 - 0.3), V(q, (W + 0.12) * s, d1 - 0.3), V(q, (W + 0.12) * s, d1 - 0.05), V(p, (W + 0.12) * s, d0 - 0.05), COPE); F(V(p, (W + 0.12) * s, d0 - 0.05), V(q, (W + 0.12) * s, d1 - 0.05), V(q, W * s, d1), V(p, W * s, d0), COPE); }
            // The walks beside the carriageway.
            if (!foot) F(V(p, W * s, d0), V(q, W * s, d1), V(q, b.street.h * s, d1), V(p, b.street.h * s, d0), tile(L.SLABS, 0xd6cebf, 32));
        }
        if (foot) g.panel(V(p, W, d0), V(q, W, d1), V(q, -W, d1), V(p, -W, d0), tile(L.SETTS, 0xd8cdb8, 28));
        if (open) g.panel(V(p, -W, y0), V(q, -W, y1), V(q, W, y1), V(p, W, y0), DRY);
    }
    // The faces of the piers under the arches, with cutwaters on both sides.
    for (let k = 0; k < b.arches; k++) for (const [s, d] of [[pier, 1], [span - pier, -1]]) { const q = b.s0 + k * span + s, y = under(q + d * 0.002) ?? deck(b, q) - 3, lo = bed(q); const F = [V(q, W, lo), V(q, -W, lo), V(q, -W, y), V(q, W, y)]; d > 0 ? g.panel(...F, DRY) : g.panel(F[1], F[0], F[3], F[2], DRY); g.panel(F[1], F[0], F[3], F[2], DRY); }
    if (!foot) for (let k = 1; k < b.arches; k++) { const q = b.s0 + k * span, y = deck(b, q); for (const s of [1, -1]) { const p = V(q, W * s, 0); g.turn(p[0], p[2], [[1.5, bed(q)], [1.5, y - 2], [0.2, y - 0.5]], fine ? 8 : 5, COPE); } }
    if (!foot && fine) for (const q of [b.s0 + 0.3, b.s1 - 0.3]) for (const s of [1, -1]) { const p = V(q, (W - 0.18) * s, 0), y = deck(b, q); g.turn(p[0], p[2], [[0.42, y - 0.3], [0.42, y + 1.3], [0.52, y + 1.36], [0.52, y + 1.5], [0, y + 1.8]], 4, COPE, Math.PI / 4); }
}
// A row of leaves takes light from the sky on both of its sides.
const row = (g, a, b, y0, t, m, top, h0, h1, ridge = false) => {
    const l = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, V = (p, s, y) => [p[0] + nx * t * s, y, p[1] + nz * t * s], q = hash(a[0], a[1]) * 3;
    for (const s of [1, -1]) { const [p, r, hp, hr] = s > 0 ? [a, b, h0, h1] : [b, a, h1, h0], k = g.count, w = l / 1.4; [[V(p, s, y0), q, 0.7], [V(r, s, y0), q + w, 0.7], [V(r, ridge ? 0 : s, hr), q + w, 0], [V(p, ridge ? 0 : s, hp), q, 0]].forEach(([v, u, e]) => g.vertex(v, nx * s * 0.83, 0.55, nz * s * 0.83, u, e, m)); for (const i of [0, 1, 2, 0, 2, 3]) g.index(k + i); }
    if (!ridge) g.panel(V(a, 1, h0), V(b, 1, h1), V(b, -1, h1), V(a, -1, h0), top);
};
export const KINDS = {
    bridge,
    brook(g, o, fine) {
        const m = shine(0x1c464c, 96);      // the colour of the river it runs into
        for (const [a, b] of o.items) {
            const l = hyp(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, fall = a[3] - b[3] > 0.34;
            // Neighbours share their edges, so that the water has no gaps in a bend.
            const at = (p, d) => { const i = brook.indexOf(p), u = brook[Math.max(0, i - 1)], v = brook[Math.min(brook.length - 1, i + 1)], k = hyp(v[0] - u[0], v[1] - u[1]); return [p[0] - (v[1] - u[1]) / k * p[2] * d, p[3] + 0.05, p[1] + (v[0] - u[0]) / k * p[2] * d]; };
            const first = g.count; g.panel(at(a, 1.12), at(b, 1.12), at(b, -1.12), at(a, -1.12), m); for (let i = first; i < g.count; i++) { g.nor[i * 4] = g.nor[i * 4 + 2] = 0; g.nor[i * 4 + 1] = 127; }
            // Where it runs down steeply it runs between stones.
            if (fall && fine) for (let k = 0; k < 3; k++) { const t = 0.2 + 0.3 * k, s = (hash(a[0], a[1], k) - 0.5) * 1.5, x = a[0] + (b[0] - a[0]) * t + nx * a[2] * s, z = a[1] + (b[1] - a[1]) * t + nz * a[2] * s, y = a[3] + (b[3] - a[3]) * t, r = 0.3 + 0.35 * hash(z, x, k); g.turn(x, z, [[r * 0.9, y - 0.4], [r, y - 0.02], [r * 0.86, y + r * 0.26], [r * 0.5, y + r * 0.44], [0, y + r * 0.5]], 8, k % 2 ? tile(L.PLASTER, 0x9c9a90, 9) : tile(L.PLASTER, 0xb4ab9a, 11), k); }
        }
    },
    steps(g, o, fine) {
        const stone = tile(L.SLABS, 0xdcd0ba, 30), face = tile(L.ASHLAR, 0xb9ad98, 30); if (!fine) return;
        for (const e of o.items) {
            const P = (s, d) => [e.x + e.u[0] * s - e.u[1] * d, e.z + e.u[1] * s + e.u[0] * d], y = s => { const p = P(s, 0); return base(p[0], p[1]); }, l = e.s1 - e.s0, rise = Math.abs(y(e.s1) - y(e.s0)), n = Math.max(2, Math.round(Math.max(rise / 0.17, l / 1.1))), w = e.w - 0.95, up = y(e.s1) > y(e.s0) ? 1 : -1;
            for (let k = 0; k < n; k++) { const s0 = e.s0 + l * k / n, s1 = e.s0 + l * (k + 1) / n, h = Math.max(y(s0), y(s1)) + 0.02, a = P(s0, w), b = P(s1, w), c = P(s1, -w), d = P(s0, -w), V = (p, q = h) => [p[0], q, p[1]]; g.panel(V(a), V(b), V(c), V(d), stone); const lo = Math.min(y(s0), y(s1)) - 0.25; if (up > 0) g.panel(V(a, lo), V(a), V(d), V(d, lo), face); else g.panel(V(c, lo), V(c), V(b), V(b, lo), face); g.panel(V(a, lo), V(b, lo), V(b), V(a), face); g.panel(V(c, lo), V(d, lo), V(d), V(c), face); }
        }
    },
    // The body of a row; near the player the vines of plants.js grow round it.
    vines(g, o, fine) {
        for (const [a, b, y, k, hue] of o.items) { if (!fine && k % 2) continue; const h0 = 1.4 + 0.22 * hash(a[0], a[1]), h1 = 1.4 + 0.22 * hash(b[0], b[1]); row(g, a, b, y + (fine ? 0.78 : -0.1), fine ? 0.16 : 0.8, HUES[hue], TOPS[hue], y + h0, y + h1, !fine); }
    },
    // From afar a wall is its face and its coping: the hill hides its back.
    terrace(g, o, fine) { for (const [a, b, y] of o.items) if (!fine) { const l = hyp(b[0] - a[0], b[1] - a[1]) || 1, s = base(a[0] - (b[1] - a[1]) / l, a[1] + (b[0] - a[0]) / l) < y ? 0.3 : -0.3, u = -(b[1] - a[1]) / l * s, v = (b[0] - a[0]) / l * s, [p, q] = s > 0 ? [a, b] : [b, a], V = (e, h) => [e[0] + u, h, e[1] + v]; g.panel(V(p, y - 1.1), V(q, y - 1.1), V(q, y + 0.72), V(p, y + 0.72), DRY); } else wallRun(g, a, b, y - 1.1, y + 0.72, 0.26, DRY, COPE); },
    fence(g, o, fine) { for (const [a, b] of o.items) { const h0 = base(...a) + 0.9, h1 = base(...b) + 0.9, l = hyp(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; wallRun(g, a, b, Math.min(h0, h1) - 2.2, 0, 0.26, DRY, COPE, h0, h1); if (fine) ends(g, a, d, h0 - 2, h0, 0.26, DRY); if (fine) ends(g, b, d, h1 - 2, h1, 0.26, DRY); } },
    cypress(g, o, fine) { for (const [x, y, z, h] of o.items) { g.turn(x, z, (fine ? [[0.15, 0.08], [0.55, 0.17], [0.68, 0.36], [0.56, 0.6], [0.3, 0.82], [0, 0.96]] : [[0.5, 0.05], [1.12, 0.3], [0.7, 0.75], [0, 1]]).map(([r, t]) => [r * h / 9, y + h * t]), fine ? 7 : 4, CYPRESS, hash(x, z) * 3); } },
    sign(g, o, fine) {
        if (!fine) return;
        const red = plain(0xb3262a), blue = plain(0x274a7a), post = M.iron;
        for (const e of o.items) {
            const c = Math.cos(e.ry), s = Math.sin(e.ry), P = (u, y, w) => [e.x + u * c + w * s, e.y + y, e.z - u * s + w * c]; g.box(e.x, e.y + 1.4, e.z, 0.035, 1.5, 0.035, post, e.ry, 'frbl');
            const O = (r, w) => Array.from({ length: 8 }, (_, k) => P(r * Math.cos((k + 0.5) * Math.PI / 4), 2.25 + r * Math.sin((k + 0.5) * Math.PI / 4), w)), A = O(0.42, 0.06), B = O(0.38, 0.065); for (let k = 1; k < 7; k++) { g.facet(A[0], A[k], A[k + 1], plain(0xf2efe8)); g.facet(B[0], B[k], B[k + 1], red); g.facet(A[0], A[k + 1], A[k], post); }
            if (!fine) continue; g.text('STOP', ...P(0, 2.25, 0.075), [c, -s], 0.24, 0xb3262a, 1);
            if (e.name) { const w = Math.max(0.6, e.name.length * 0.065 + 0.1); const p = P(0, 2.95, 0); g.box(p[0], p[1], p[2], w, 0.14, 0.02, blue, e.ry); g.text(e.name, ...P(0, 2.95, 0.035), [c, -s], 0.2, 0x274a7a, 1, w * 2 - 0.1); g.text(e.name, ...P(0, 2.95, -0.035), [-c, s], 0.2, 0x274a7a, 1, w * 2 - 0.1); }
        }
    },
    villa(g, o, fine) {
        const { P, box } = local(o), wall = [0xf0dcb4, 0xe9c79e, 0xf0e6d4, 0xe6b98c][o.seed % 4], face = (seed, top) => ({ ...win(wall, 0, o.seed + seed, top), l: L.PLASTER + 4 * 3, p: o.seed % 8 + 8 * top }), base0 = -o.fall;
        const hip = (u, v, hx, hz, y, rise) => { const e = 0.6, a = P(u - hx - e, y, v + hz + e), b = P(u + hx + e, y, v + hz + e), c = P(u + hx + e, y, v - hz - e), d = P(u - hx - e, y, v - hz - e), k = Math.max(0, hx - hz), p = P(u - k, y + rise, v), q = P(u + k, y + rise, v), n = hx / 1.3, r = hz / 1.3; g.panel(a, b, q, p, TILE, [[0, 0], [n, 0], [n * 0.8, -r], [n * 0.2, -r]]); g.panel(c, d, p, q, TILE, [[0, 0], [n, 0], [n * 0.8, -r], [n * 0.2, -r]]); g.facet(b, c, q, TILE, [0, 0], [r, 0], [r / 2, -r]); g.facet(d, a, p, TILE, [0, 0], [r, 0], [r / 2, -r]); const w = plain(0xe9dcc2); g.panel(b, a, d, c, w); };
        const house = (u, v, hx, hz, h, bx, bz, seed) => { block(g, o, u, v, hx, hz, 0, h, face(seed, h > 5 ? 2 : 1), bx, bz, 0.02, h > 5 ? 1.98 : 0.98); box(g, u, base0 / 2, v, hx + 0.12, -base0 / 2, hz + 0.12, DRY, 'frblt'); if (fine) box(g, u, h - 0.12, v, hx + 0.22, 0.14, hz + 0.22, M.pale, 'frblu'); };
        house(0, 0, 7, 4.6, 7.2, 5, 3, 1); hip(0, 0, 7, 4.6, 7.2, 2.6);
        // The door towards the road, a balcony over it, shutters beside the windows.
        box(g, 0, 1.25, 4.62, 0.62, 1.25, 0.06, tile(L.WOOD, 0x6a4028, 14)); if (fine) { box(g, 0, 2.7, 4.75, 0.95, 0.12, 0.2, M.pale, 'frbltu'); box(g, 0, 3.75, 5.1, 1.7, 0.09, 0.55, M.pale, 'frbltu'); box(g, 0, 4.7, 5.6, 1.7, 0.05, 0.05, M.iron); for (let k = 0; k <= 8; k++) box(g, -1.7 + k * 0.425, 4.25, 5.6, 0.02, 0.45, 0.02, M.iron, 'frbl'); const [x, y, z] = P(1.1, 2.4, 4.8); g.box(x, y, z, 0.11, 0.17, 0.11, M.lamp); }
        if (o.shape === 0) { house(-8.6, 1.2, 2.5, 2.5, 11, 1, 1, 4); hip(-8.6, 1.2, 2.5, 2.5, 11, 1.7); box(g, 4.4, 1.2, 6.4, 2.6, 0.06, 1.8, M.pale, 'frbltu'); }
        else if (o.shape === 1) { house(8.4, -1.4, 2.6, 3.4, 4.2, 2, 2, 5); hip(8.4, -1.4, 2.6, 3.4, 4.2, 1.4); }
        else for (const q of [1, -1]) { house(q * 8.4, -1, 2.6, 4, 4.4, 2, 2, 6 + q); hip(q * 8.4, -1, 2.6, 4, 4.4, 1.5); }
        // Chimneys, a pergola with vines on posts beside the house, pots by the door.
        for (const u of [-3.6, 3.4]) box(g, u, 9.6, -1.2, 0.35, 1.1, 0.35, tile(L.BRICK, 0xb87a5a, 20), 'frblt');
        if (fine) { const p = o.shape === 1 ? -9 : o.shape === 0 ? 9 : 0, v = o.shape === 2 ? 7.2 : 1.2; if (o.shape !== 2) { for (const a of [-1.6, 1.6]) for (const b of [-2.4, 2.4]) box(g, p + a, (2.6 + base0) / 2, v + b, 0.13, (2.6 - base0) / 2, 0.13, COPE, 'frbl'); for (let k = 0; k < 6; k++) box(g, p, 2.7, v - 2.6 + k * 1.04, 2, 0.06, 0.06, BARK, 'frbltu'); box(g, p, 2.86, v, 1.9, 0.16, 2.6, VINE); box(g, p, base0 / 2 - 0.02, v, 2.1, -base0 / 2, 2.9, DRY, 'frblt'); } for (const u of [-1.25, 1.25]) { const q = P(u, 0, 5); g.turn(q[0], q[2], [[0.2, o.y], [0.3, o.y + 0.45], [0.26, o.y + 0.46]], 6, plain(0xb0643c)); g.turn(q[0], q[2], [[0.24, o.y + 0.45], [0.42, o.y + 0.85], [0, o.y + 1.3]], 6, VINE); } }
    }
};
