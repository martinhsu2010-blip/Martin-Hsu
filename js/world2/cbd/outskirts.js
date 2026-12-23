// T-032 L3a-4: the edge of downtown as data, built as a city: closed street fronts of brick and stone with
// gardens in their courts, townhouse rows wall to wall, corner buildings with shops, a wealthy district of
// mansion blocks; between them a school, a church, a sports ground and two shopping streets. No detached
// houses (cbd_check.mjs CB12). Everything lands in the cell: extras, paths, fixed (see parks.js).
import { LAYER, rect, inset } from './plan.js';
import { TYPES, tier, raise, masonry, edges, clip, split, storeys, MASONRY } from './city.js';
import { ribbon, round, boxed } from './parks.js';

const E = Math.PI / 2, RY = [0, E, 2 * E, -E], SOUTH = 300;   // no new thing south of z 300 (the riverfront is L3b)
export const SPECIAL = { '3,1': 'rows', '1,3': 'rows', '8,7': 'rows', '6,1': 'flats', '9,7': 'flats', '7,1': 'parade', '8,8': 'parade', '2,2': 'school', '1,5': 'church', '8,1': 'sports', '9,2': 'mansions', '9,3': 'mansions', '9,4': 'mansions', '9,5': 'mansions' };
const { BRICK, ASHLAR, STUCCO } = LAYER;

// Local axes of a building: u along the street, v towards it (front 0 south, 1 east, 2 north, 3 west).
export function frame(x, z, front) {
    const side = front % 2 === 1, out = front < 2 ? 1 : -1, at = (u, v) => side ? [x + v * out, z + u] : [x + u, z + v * out];
    return { at, ry: RY[front], side, box: (u0, u1, v0, v1) => { const a = at(u0, v0), b = at(u1, v1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; }, axis: k => (k === 'u') === side ? 'z' : 'x' };
}
const hits = (list, x, z, r) => { for (let i = 0; i < list.length; i++) { const q = list[i]; if (x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r) return true; } return false; };
// Placing things in a cell only where they fit.
export function tools(c, rnd) {
    const solid = () => c.buildings.flatMap(b => b.tiers.filter(t => !t.y0).map(t => t.rect));
    let built = null;
    const sides = c.outlines.map(edges), inside = (x, z, m) => { for (const o of sides) { let ok = true; for (let k = 0; k < o.length && ok; k++) ok = o[k].n[0] * x + o[k].n[1] * z <= o[k].d - m; if (ok) return true; } return false; };
    const T = {
        rnd, open: [], sync() { built = solid(); },
        fits(x, z, r = 0.5, drives = true) {
            built ||= solid();
            return z + r < SOUTH && inside(x, z, 2.5 + r) && !hits(built, x, z, r) && !(drives && (hits(c.drives, x, z, r) || hits(T.open, x, z, r)));
        },
        add: (kind, x, z, o = {}) => { c.extras.push({ kind, x, z, ...o }); },
        put: (kind, x, z, ry = 0, size = 1) => { c.fixed.push([kind, x, z, ry, size]); },
        tree: (x, z, size = 1) => { if (T.fits(x, z, 1)) c.fixed.push(['tree', x, z, 0, size]); },
        flat: (p, m, y = 0.03) => { if (p.every(q => q[1] < SOUTH)) c.paths.push([p, m, y]); },
        car: (x, z, ry) => { c.fixed.push([rnd() < 0.22 ? 'van' : 'car', x, z, ry + (rnd() < 0.5 ? Math.PI : 0), 1]); },
        // A fence along x (axis 'x', at z) or z, from a to b, open at drives, paths and buildings.
        run(axis, at, a, b, style, h, o = {}) {
            built ||= solid();
            const X = axis === 'x', m = o.margin ?? 0.35; if (X && at > SOUTH) return;
            if (!X) b = Math.min(b, SOUTH);
            const spans = [];
            for (const p of sides) { let lo = a, hi = b; for (const e of p) { const k = X ? e.n[0] : e.n[1], d = e.d - 2.6 - (X ? e.n[1] : e.n[0]) * at; if (k > 1e-6) hi = Math.min(hi, d / k); else if (k < -1e-6) lo = Math.max(lo, d / k); else if (d < 0) hi = -Infinity; } if (hi - lo > 0.7) spans.push([lo, hi]); }
            if (!spans.length) return;
            // Each opening shortens a span or splits it.
            const cut = (list, g) => { for (let i = 0; i < list.length; i++) { const q = list[i]; if (X ? at <= q[2] - g || at >= q[3] + g : at <= q[0] - g || at >= q[1] + g) continue; const p = (X ? q[0] : q[2]) - g, r = (X ? q[1] : q[3]) + g; for (let k = spans.length - 1; k >= 0; k--) { const [s, t] = spans[k]; if (r <= s || p >= t) continue; if (p > s) { spans[k] = [s, p]; if (r < t) spans.push([r, t]); } else if (r < t) spans[k] = [r, t]; else spans.splice(k, 1); } } };
            cut(built, 0); cut(c.drives, m); cut(T.open, m);
            for (const [s, t] of spans) if (t - s > 0.7) { const e = { kind: 'fence', x: X ? (s + t) / 2 : at, z: X ? at : (s + t) / 2, style, hx: (t - s) / 2, h }; if (!X) e.ry = E; if (o.hex) e.hex = o.hex; if (o.layer !== undefined) e.layer = o.layer; c.extras.push(e); }
        },
        ring([x0, x1, z0, z1], style, h, o) { T.run('x', z0, x0, x1, style, h, o); T.run('x', z1, x0, x1, style, h, o); T.run('z', x0, z0, z1, style, h, o); T.run('z', x1, z0, z1, style, h, o); }
    };
    return T;
}

// ---- street fronts. Facades by their index in MASONRY; no neighbour looks like the last two.
const STREET = [0, 1, 3, 6, 8, 9, 11, 12, 14, 2, 4, 5], NOBLE = [8, 1, 2, 11, 14, 4], SLATE = [0x55575c, 0x46525a, 0x4c5560, 0x6b4a40];
function skins(rnd, list) { const last = []; return (avoid = []) => { let k = Math.floor(rnd() * list.length); for (let n = 0; n < list.length && (last.includes(list[k]) || avoid.includes(MASONRY[list[k]][0])); n++) k = (k + 1) % list.length; last.push(list[k]); if (last.length > 2) last.shift(); return MASONRY[list[k]]; }; }
// One building of a row. shops: the sides with shopfronts, or null for windows and a front door (residences.js).
function address(rnd, skin, r, floors, front, { poly = null, shops = null, doors = 'stoop', roof = '', use = '' } = {}) {
    const f = n => Math.floor(rnd() * n), w = Math.min(r[1] - r[0], r[3] - r[2]), p = poly || rect(...r), top = roof || (rnd() < 0.55 ? 'mansard' : 'flat');
    const d = masonry(skin, { id: '', type: shops ? 'mixed' : 'apartment', use: use || (shops ? 'mixed' : rnd() < 0.45 ? 'apartment' : 'residence'), floors, front, bay: f(6), shop: f(4), sign: f(16) });
    if (shops) d.shops = shops; else { d.quiet = true; d.doors = doors; }
    if (top === 'mansard') { d.crown = 'mansard'; d.roof = SLATE[f(4)]; }
    // A top floor set back behind a terrace, a garden on its roof.
    if (top === 'garden' && w > 13) { d.garden = true; d.floors = floors - 1; return raise(d, [tier(0, storeys(floors - 1), p), tier(storeys(floors - 1), storeys(floors), rect(...inset(r, 2.3)))]); }
    if (top === 'flat' && shops) d.tank = rnd() < 0.4;
    return raise(d, [tier(0, storeys(floors), p)]);
}
const strip = (front, at, d, a, b) => [[a, b, at - d, at], [at - d, at, a, b], [a, b, at, at + d], [at, at + d, a, b]][front];
// Houses wall to wall from a to b on the building line `at`; `gap` leaves a passage to the court between two of them
// (two houses stay together where an end of the row is `free`).
function row(c, rnd, skin, front, at, a, b, o, avoid) {
    const { lot = 20, depth = 14, high: [lo, hi], gap = 0, shops = 0, vary = 0.4, free = [false, false] } = o, n = Math.max(gap ? 2 + free[0] + free[1] : 1, Math.round((b - a - gap) / lot)), from = free[0] ? 2 : 1, cut = gap ? from + Math.floor(rnd() * Math.max(1, n - from - (free[1] ? 1 : 0))) : n, lots = split(rnd, a, b - gap, n, 0, vary).map(([p, q], k) => k < cut ? [p, q] : [p + gap, q + gap]), out = [];
    if (gap) { const m = lots[cut][0] - gap / 2; c.passages.push({ front, at, d: depth, u: m, half: gap / 2 }); }
    let last = -1;
    // In the order of a walk round the block.
    if (front === 0 || front === 3) lots.reverse();
    for (const [p, q] of lots) { let f = lo + Math.floor(rnd() * (hi - lo + 1)); if (f === last && hi > lo) f = f === hi ? lo : f + 1; last = f; out.push(address(rnd, skin(avoid), strip(front, at, depth, p, q), f, front, { ...o, shops: rnd() < shops ? [front] : null })); }
    return out;
}
// A corner building: the street corner is cut off and holds the door.
function corner(rnd, skin, [x0, x1, z0, z1], sx, sz, floors, o = {}) {
    const n = Math.SQRT1_2, cut = 4.5, poly = clip(rect(x0, x1, z0, z1), sx * n, sz * n, ((sx > 0 ? x1 : x0) * sx + (sz > 0 ? z1 : z0) * sz - cut) * n);
    return address(rnd, skin, [x0, x1, z0, z1], floors, -1, { roof: 'mansard', ...o, poly, shops: o.shops ? [-1, sx > 0 ? 1 : 3, sz > 0 ? 0 : 2] : null });
}
// Buildings round the block on the lines [x0, x1, z0, z1]. o.sides: [south, east, north, west], each
// null (open) or what differs from the common options there; corners: where two built sides meet, or 'all'.
function perimeter(c, rnd, [X0, X1, Z0, Z1], o) {
    const skin = skins(rnd, o.noble ? NOBLE : STREET), D = o.depth || 14, S = o.sides.map(s => s && { ...o, ...s }), out = [], at = [Z1, X1, Z0, X0], has = q => S[q] || o.corners === 'all', both = (p, q) => o.corners !== 'none' && has(p) && has(q);
    const C = { nw: both(2, 3), ne: both(2, 1), se: both(0, 1), sw: both(0, 3) }, top = o.high[1] + (o.high[1] < 5 ? 1 : 0);
    const put = (r, sx, sz) => out.push(corner(rnd, skin(), r, sx, sz, top, { shops: o.shops > 0, doors: o.doors, use: o.noble ? 'residence' : '' }));
    if (C.nw) put([X0, X0 + D, Z0, Z0 + D], -1, -1);
    if (S[2]) out.push(...row(c, rnd, skin, 2, at[2], C.nw ? X0 + D : X0, C.ne ? X1 - D : X1, { ...S[2], free: [!C.nw, !C.ne] }));
    if (C.ne) put([X1 - D, X1, Z0, Z0 + D], 1, -1);
    if (S[1]) out.push(...row(c, rnd, skin, 1, at[1], has(2) ? Z0 + D : Z0, has(0) ? Z1 - D : Z1, { ...S[1], free: [!has(2), !has(0)] }));
    if (C.se) put([X1 - D, X1, Z1 - D, Z1], 1, 1);
    if (S[0]) out.push(...row(c, rnd, skin, 0, at[0], C.sw ? X0 + D : X0, C.se ? X1 - D : X1, { ...S[0], free: [!C.sw, !C.se] }));
    if (C.sw) put([X0, X0 + D, Z1 - D, Z1], -1, 1);
    if (S[3]) out.push(...row(c, rnd, skin, 3, at[3], has(2) ? Z0 + D : Z0, has(0) ? Z1 - D : Z1, { ...S[3], free: [!has(2), !has(0)] }, out.slice(0, 2).map(b => b.family)));
    // The garden in the court; on an open side it reaches the pavement.
    const [x0, x1, z0, z1] = c.slab; c.paved = true;
    c.court = [S[3] ? X0 + D + 1.6 : x0 + 4, S[1] ? X1 - D - 1.6 : x1 - 4, S[2] ? Z0 + D + 1.6 : z0 + 4, S[0] ? Z1 - D - 1.6 : z1 - 4];
    return out;
}

// ---- gardens in the courts: a walk round the lawn, paths to a place in the middle, planting in the quarters.
const CENTRE = {
    urn(T, x, z) { T.flat(round(x, z, 5, 18), 'setts', 0.036); T.add('urn', x, z); for (let k = 0; k < 4; k++) { const a = (k + 0.5) * E; T.add('bed', x + 6.6 * Math.sin(a), z + 6.6 * Math.cos(a), { r: 1.3, roses: k % 2 > 0 }); T.put('bench', x + 3.9 * Math.sin(a), z + 3.9 * Math.cos(a), a + Math.PI); } },
    pool(T, x, z) { T.flat(boxed(x, z, 8, 4.6), 'plaza', 0.036); T.flat(boxed(x, z, 5.2, 1.9), 'pool', 0.05); T.add('basin', x, z, { hx: 5.2, hz: 1.9 }); for (const s of [-1, 1]) for (const u of [-6.9, 6.9]) T.add('topiary', x + u, z + s * 3.6); for (const s of [-1, 1]) T.put('bench', x, z + s * 3.7, s > 0 ? Math.PI : 0); },
    pergola(T, x, z) { T.flat(boxed(x, z, 7, 3), 'setts', 0.036); T.add('pergola', x, z, { ry: E, half: 6 }); for (const s of [-1, 1]) { T.put('bench', x + s * 3.2, z - 0.9, 0); for (const u of [-4.6, 0, 4.6]) T.add('bed', x + u, z + s * 4.4, { r: 1.2, roses: s > 0 }); } },
    pavilion(T, x, z) { T.flat(round(x, z, 6, 18), 'setts', 0.036); T.add('pavilion', x, z); for (let k = 0; k < 4; k++) { const a = (k + 0.5) * E; T.add('bed', x + 7.4 * Math.sin(a), z + 7.4 * Math.cos(a), { r: 1.2 }); } },
    play(T, x, z) { T.flat(round(x, z, 7.4, 18), 'rubber', 0.036); T.add('swing', x - 2.6, z + 2, { ry: 0.4 }); T.add('slide', x + 2.4, z - 1.6, { ry: -0.8 }); T.add('climb', x - 2.6, z - 2.8); T.put('bench', x + 4.6, z + 3, Math.PI + 0.9); T.open.push([x - 1.4, x + 1.4, z - 9, z + 9], [x - 9, x + 9, z - 1.4, z + 1.4]); T.ring([x - 8.2, x + 8.2, z - 8.2, z + 8.2], 'picket', 0.8); },
    tables(T, x, z) { T.flat(boxed(x, z, 7, 5), 'setts', 0.036); for (const [u, v] of [[-4, -2.4], [0, -2.6], [4, -2.4], [-2, 2.4], [2.2, 2.6]]) T.add('table', x + u, z + v); }
};
const PLACE = { urn: 5, pool: 8, pergola: 7, pavilion: 6, play: 8.4, tables: 7 };
function garden(T, [x0, x1, z0, z1], centre) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, R = PLACE[centre], { rnd } = T, path = (x, z, a, b) => { if (a > 0.3 && b > 0.3) T.flat(boxed(x, z, a, b), 'path', 0.024); };
    if (hx < R + 3 || hz < R + 1) { fillStrip(T, x0, x1, z0, z1); return; }
    for (const s of [-1, 1]) { path(cx, cz + s * (hz - 0.8), hx, 0.8); path(cx + s * (hx - 0.8), cz, 0.8, hz - 1.6); path(cx + s * (hx - 1.6 + R - 0.3) / 2, cz, (hx - 1.6 - R + 0.3) / 2, 0.8); path(cx, cz + s * (hz - 1.6 + R - 0.8) / 2, 0.8, (hz - 1.6 - R + 0.8) / 2); }
    CENTRE[centre](T, cx, cz);
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
        const w = hx - 2.4, d = hz - 2.4, P = (u, v) => [cx + s * u, cz + q * v];
        for (const [u, v] of [[w - 2.2, d - 2], [w - 8, d - 2.6], [w * 0.55, d - 2.2], [w - 2.4, d * 0.45], [w * 0.4, d - 3]]) if (Math.hypot(u, v) > R + 2) T.tree(...P(u, v), 1 + Math.floor(rnd() * 3));
        for (const [u, v, r] of [[w - 5.2, d - 5.6, 1.5], [w * 0.62, d * 0.55, 1.1]]) if (Math.hypot(u, v) > R + 3 && T.fits(...P(u, v), r)) T.add('bed', ...P(u, v), { r, roses: rnd() < 0.5 });
        for (let k = 0; k < 3; k++) { const p = P(w - 0.9, 3 + k * 1.7); if (d > 9 && T.fits(...p, 0.6)) T.add('shrub', ...p, { r: 0.7 + 0.2 * (k % 2) }); }
        const p = P(w * 0.5, 1.6); if (w * 0.5 > R + 1) T.put(s === q ? 'lamp' : 'bench', ...p, q > 0 ? Math.PI : 0);
    }
}
function fillStrip(T, x0, x1, z0, z1) { const long = x1 - x0 > z1 - z0, n = Math.floor((long ? x1 - x0 : z1 - z0) / 6); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = long ? x0 + (x1 - x0) * t : (x0 + x1) / 2, z = long ? (z0 + z1) / 2 : z0 + (z1 - z0) * t; if (k % 2) { if (T.fits(x, z, 1.2)) T.add('bed', x, z, { r: 1.2 }); } else T.tree(x, z, 1 + k % 3); } }
// Two staggered rows of trees with shrubs between them along an open side.
function belt(T, c, front) {
    const [x0, x1, z0, z1] = c.slab, side = front % 2 === 1, at = [z1, x1, z0, x0][front], s = front < 2 ? -1 : 1;
    for (let u = (side ? z0 : x0) + 10, k = 0; u < (side ? z1 : x1) - 8; u += 4.6, k++) { const v = at + s * (k % 2 ? 6.2 : 10.6), p = side ? [v, u] : [u, v]; T.tree(...p, 1 + k * 7 % 3); if (k % 3 === 0) { const w = at + s * 8.4, q = side ? [w, u + 2.2] : [u + 2.2, w]; if (T.fits(...q, 0.8)) T.add('shrub', ...q, { r: 0.9 }); } }
}
// Low planting under the windows, clear of the doors.
function borders(T, c) { for (const b of c.buildings) if (b.quiet && b.front >= 0) { const f = b.front, side = f % 2 === 1, [x0, x1, z0, z1] = b.r, u0 = side ? z0 : x0, u1 = side ? z1 : x1, m = (u0 + u1) / 2, at = [z1, x1, z0, x0][f] + (f < 2 ? 0.55 : -0.55); for (const [p, q] of [[u0 + 0.6, m - 3.6], [m + 3.6, u1 - 0.6]]) if (q - p > 1.6) T.add('border', side ? at : (p + q) / 2, side ? (p + q) / 2 : at, { hx: (q - p) / 2, hz: 0.45, ...(side ? { ry: E } : {}) }); } }

// ---- the blocks. Building lines 4 m behind the kerb; row 9 keeps 10 m to the riverside street.
const lines = c => { const [x0, x1, z0, z1] = c.slab; return [x0 + 4, x1 - 4, z0 + 4, z1 - (c.j === 9 ? 10 : 4)]; };
const beyond = (c, q) => TYPES[c.j + [1, 0, -1, 0][q]]?.[c.i + [0, 1, 0, -1][q]] ?? (q === 0 ? '~' : '.');
const KINDS = ['urn', 'play', 'pergola', 'tables', 'pavilion', 'urn'];
function plain(c, rnd, T) {
    // Towards open land one side stays open behind a belt of trees, and the houses are lower.
    const outer = [3, 1, 2].filter(q => '.p'.includes(beyond(c, q))), open = c.j < 9 ? outer[0] ?? -1 : -1, way = open < 0 ? (c.i + c.j) % 2 ? 1 : 3 : [2, 3, 0, 1][open];
    const sides = [0, 1, 2, 3].map(q => q === open ? null : { shops: 'CMEH'.includes(beyond(c, q)) ? 0.7 : 0.2, gap: q === way ? 5.6 : 0 }), high = outer.length ? [3, 4] : [3, 5];
    T.later = () => { garden(T, c.court, KINDS[(c.i * 2 + c.j) % 6]); if (open >= 0) belt(T, c, open); if (c.j === 9) for (let x = c.slab[0] + 9, k = 0; x < c.slab[1] - 6; x += 7.5, k++) T.add('shrub', x, 297 + k % 2, { r: 0.8 }); };
    return perimeter(c, rnd, lines(c), { high, sides, lot: 20 });
}
// Townhouses on the north and south street, 4-storey corner buildings, a shared garden open to the sides.
function rows(c, rnd, T) {
    const side = { lot: 8.1, vary: 0.05, depth: 12, high: [2, 3], shops: 0, roof: 'mansard' };
    T.later = () => { garden(T, c.court, c.i % 2 ? 'pergola' : 'urn'); belt(T, c, 1); belt(T, c, 3); for (const s of [-1, 1]) { const x = c.cx + s * 21, z = c.cz + s * 15; if (T.fits(x, z, 1.4)) T.add('shed', x, z, { ry: s > 0 ? Math.PI : 0 }); } };
    return perimeter(c, rnd, lines(c), { high: [3, 3], sides: [side, null, side, null], corners: 'all', depth: 13, shops: 1 });
}
// Apartment houses with balconies in a planted green, front gardens to both streets.
function flats(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, side = { lot: 29, vary: 0.15, high: [3, 5], use: 'apartment', doors: 'canopy', roof: '' };
    T.later = () => { garden(T, [c.court[0], c.court[1], c.court[2], c.court[3]], c.i % 2 ? 'pavilion' : 'play'); belt(T, c, 1); belt(T, c, 3); borders(T, c); };
    c.lawns.push([x0 + 4, x1 - 4, z0 + 3.6, z0 + 6.6], [x0 + 4, x1 - 4, z1 - 6.6, z1 - 3.6]);
    const list = perimeter(c, rnd, [x0 + 8, x1 - 8, z0 + 8, z1 - 8], { sides: [side, null, side, null], corners: 'none', high: [3, 5] });
    for (const b of list) b.flats = true;
    // The paths to the doors cross the front gardens.
    for (const b of list) T.flat(boxed(b.x, b.front ? z0 + 5.1 : z1 - 5.1, 1.5, 1.6), 'setts', 0.024);
    return list;
}
// Parking bays along x: cars side by side, white lines between them.
function parking(T, x0, x1, z, dir, fill = 0.75) { const n = Math.floor((x1 - x0) / 2.8); for (let k = 0; k <= n; k++) T.flat(boxed(x0 + k * 2.8, z, 0.05, 2.4), 'line', 0.045); for (let k = 0; k < n; k++) if (T.rnd() < fill) T.car(x0 + (k + 0.5) * 2.8, z + dir * 0.15, 0); }
// A shopping street round the block, two or three floors of flats above; a car park and a few trees in the court.
function parade(c, rnd, T) {
    const list = perimeter(c, rnd, lines(c), { lot: 13, high: [3, 4], shops: 1, sides: [{}, {}, {}, { gap: 6.4 }] }), [x0, x1, z0, z1] = c.court, p = c.passages[0], cx = (x0 + x1) / 2;
    const Z = Math.max(z0 + 9, Math.min(z1 - 9, p.u)); T.flat(rect(x0 + 0.3, x1 - 6, Z - 8, Z + 8), 'tar'); T.flat(rect(c.slab[0] + 0.4, x0 + 0.3, p.u - 2.6, p.u + 2.6), 'tar'); c.drives.push([c.slab[0], x0 + 6, p.u - 2.8, p.u + 2.8]);
    T.later = () => {
        parking(T, x0 + 6, x1 - 8, Z - 5.4, -1, 0.7); parking(T, x0 + 6, x1 - 8, Z + 5.4, 1, 0.7);
        // The yard of the shops: bins behind a board fence.
        T.run('z', x1 - 4.4, z0 + 1, z0 + 8, 'plank', 1.7, { hex: 0xb08a62 }); T.run('x', z0 + 8, x1 - 4.4, x1 - 0.4, 'plank', 1.7, { hex: 0xb08a62 }); if (T.fits(x1 - 2.2, z0 + 3, 1.2)) T.add('shed', x1 - 2.2, z0 + 3, { ry: -E });
        for (const z of [z0 + 2.4, z1 - 2.4]) for (let x = x0 + 4; x < x1 - 7; x += 8) if (Math.abs(z - Z) > 9.4) { T.tree(x, z, 1 + Math.abs(Math.round(x)) % 2); if (T.fits(x + 4, z, 1)) T.add('bed', x + 4, z, { r: 1.1 }); }
        T.tree(x1 - 3, Z, 2); T.tree(cx, z1 - 2.6, 3);
    };
    return list;
}
// Landmarks of their own: wings [u0, u1, v0, v1, floors, options] in the frame of the building (homes.js).
function wings(f, list, d) {
    const t = list.map(([u0, u1, v0, v1, floors, o = {}]) => { const y0 = o.y0 || 0, r = f.box(u0, u1, v0, v1), high = o.h || floors * 3.3; return tier(y0, y0 + high + (y0 ? 0 : 0.3), rect(...r), { floors, ...o, ...(o.ridge ? { ridge: f.axis(o.ridge) } : {}) }); });
    return raise({ id: '', type: 'home', alone: true, trim: 0xf6f3ea, awn: 0x31597a, door: 0x33424a, bay: 0, floors: list[0][4], wall: [STUCCO, 0xe8dcc2], roof: 0x55575c, family: 'home', ...d }, t);
}
// A four-storey school on the north street with two wings and a hall, its yard behind an iron fence.
function school(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, X = c.cx - 6, Z = z0 + 8, brick = MASONRY[14], stone = MASONRY[8], o = { use: 'school', roof: 'flat', doors: 'portico' };
    const main = address(rnd, brick, [X - 36, X + 36, Z, Z + 15], 3, 2, o); Object.assign(main, { landmark: 'school', bay: 1, clock: 10.4 });
    const list = [main, address(rnd, stone, [X - 36, X - 21, Z + 15, Z + 38], 2, 3, { ...o, doors: 'stoop', roof: 'mansard' }), address(rnd, stone, [X + 18, X + 36, Z + 15, Z + 38], 1, 1, { ...o, doors: 'stoop', roof: 'mansard' })];
    c.paved = true; c.court = [x0 + 4, x1 - 4, z0 + 50, z1 - 4]; c.lawns.push([x0 + 4, X - 5, z0 + 3.6, z0 + 7], [X + 5, x1 - 4, z0 + 3.6, z0 + 7]);
    // Yard: tarmac with painted games, two courts, climbing things; staff cars on the east side.
    T.flat(rect(x0 + 14, x0 + 50, z0 + 50, z0 + 76), 'tar'); T.flat(round(x0 + 24, z0 + 60, 4, 16), 'rubber', 0.045); for (let k = 0; k < 6; k++) T.flat(boxed(x0 + 34 + k * 1.3, z0 + 56, 0.5, 0.5), 'line', 0.045);
    T.flat(boxed(x0 + 34, z1 - 18, 13, 8), 'court3'); for (const s of [-1, 1]) { T.flat(boxed(x0 + 34 + s * 12.6, z1 - 18, 0.05, 7.6), 'line', 0.045); T.flat(boxed(x0 + 34, z1 - 18 + s * 7.6, 12.6, 0.05), 'line', 0.045); T.add('hoop', x0 + 34 + s * 12.9, z1 - 18, { ry: -s * E }); }
    T.flat(boxed(x0 + 34, z1 - 18, 0.05, 7.6), 'line', 0.045); T.add('swing', x0 + 21, z0 + 71); T.add('slide', x0 + 43, z0 + 70, { ry: 1 }); T.add('climb', x0 + 36, z0 + 71); for (const s of [0, 1, 2]) T.put('bench', x0 + 28 + s * 7, z0 + 51.5, 0);
    T.flat(rect(x1 - 19, x1 - 4, z0 + 56, z1 - 4), 'tar'); T.flat(rect(x1 - 4.1, x1 - 0.4, z0 + 70, z0 + 76), 'tar'); c.drives.push([x1 - 6, x1, z0 + 70, z0 + 76]);
    for (let k = 0; k < 12; k++) { const z = z0 + 59 + k * 2.8; T.flat(boxed(x1 - 16.4, z - 1.4, 2.4, 0.05), 'line', 0.045); if (rnd() < 0.8) T.car(x1 - 16.4, z, E); }
    T.flat(boxed(x0 + 65, z1 - 20, 14, 10), 'turf'); for (const s of [-1, 1]) { T.add('goal', x0 + 65 + s * 12.6, z1 - 20, { ry: -s * E }); T.flat(boxed(x0 + 65 + s * 13, z1 - 20, 0.05, 9.4), 'line', 0.045); T.flat(boxed(x0 + 65, z1 - 20 + s * 9.4, 13, 0.05), 'line', 0.045); } T.flat(boxed(x0 + 65, z1 - 20, 0.05, 9.4), 'line', 0.045);
    for (const u of [-9, 9]) T.add('flag', X + u, z0 + 5.4);
    T.later = () => {
        for (const [x, z] of [[8, 57], [8, 67], [8, 77], [8, 89], [56, -36], [66, -38], [76, -36], [c.cx - x0, 46], [c.cx - x0 - 12, 44], [c.cx - x0 - 4, 38]]) T.tree(x0 + x, z < 0 ? z1 + z : z0 + z, 1 + Math.round(x) % 3);
        T.ring([x0 + 4.3, x1 - 4.3, z0 + 48.4, z1 - 4.3], 'iron', 1.5); T.run('z', x1 - 21, z0 + 54, z1 - 5, 'hedge', 1.1);
    };
    return list;
}
// A stone church on a tree-lined square; apartment houses along the east and south street close the churchyard.
function church(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, [X0, X1, , Z1] = lines(c), x = x0 + 40, f = frame(x, z0 + 34, 2), stone = [ASHLAR, 0xd0c6b0], o = { wall: stone, blank: true, rise: 6 };
    const list = perimeter(c, rnd, lines(c), { sides: [{}, { gap: 5.6 }, null, null], high: [3, 4], shops: 0.4, lot: 18 });
    const b = wings(f, [[-3.2, 3.2, 14, 20.4, 1, { wall: stone, blank: true, h: 22, roof: 'spire', rise: 15 }], [-6.8, 6.8, -14, 14, 1, { ...o, h: 11, roof: 'gable', ridge: 'v', lancets: true }], [-13.4, -6.8, -8, 1, 1, { ...o, h: 11, roof: 'gable', ridge: 'u', rise: 4.4, lancets: true }], [6.8, 13.4, -8, 1, 1, { ...o, h: 11, roof: 'gable', ridge: 'u', rise: 4.4, lancets: true }], [-4.6, 4.6, -18.6, -14, 1, { ...o, h: 8, roof: 'hip', rise: 3.4 }]], { front: 2, family: 'church', roof: 0x4c5560, use: 'church', style: 'church', landmark: 'church with a spire', clock: f.at(0, 20.4).concat(f.ry, 17) });
    const [dx, dz] = f.at(0, 20.4), east = X1 - 14 - 1.6, south = Z1 - 14 - 1.6; c.court = [x0 + 4, east, z0 + 13, south];
    // The square before the tower is paved, the churchyard behind it a garden with old stones.
    T.flat(round(dx, z0 + 9, 5.4, 18), 'setts', 0.036); T.flat(rect(dx - 1.8, dx + 1.8, z0 + 13, dz), 'setts'); T.open.push([dx - 1.8, dx + 1.8, z0, dz]); T.flat(boxed((x0 + 4 + east) / 2, z0 + 56, (east - x0 - 4) / 2, 1), 'path'); T.flat(boxed(x - 18, z0 + 34, 1, 21), 'path'); T.flat(boxed(x + 18, z0 + 34, 1, 21), 'path');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if ((i * 5 + j * 3) % 7) T.add('grave', x0 + 9 + i * 4.6, z0 + 62 + j * 5.2, { size: (i + j) % 3 });
    T.later = () => {
        for (const [px, pz] of [[9, 17], [9, 26], [9, 36], [9, 46], [26, 17], [54, 17], [62, 24], [62, 34], [62, 44], [50, 61], [60, 66], [50, 74], [36, 64], [38, 76]]) T.tree(x0 + px, z0 + pz, 1 + px % 3);
        for (const s of [-1, 1]) { T.add('bed', dx + s * 8.4, z0 + 9, { r: 1.5 }); T.put('bench', dx + s * 4.2, z0 + 9, -s * E); T.put('bench', x + s * 16.4, z0 + 36, s * E); }
        T.run('x', z0 + 58.4, x0 + 5, x0 + 34, 'wall', 0.95); T.run('z', x0 + 34, z0 + 58.4, south - 1, 'wall', 0.95);
        if (T.fits(x0 + 56, z0 + 70, 5)) T.add('pergola', x0 + 56, z0 + 70, { ry: 0, half: 4 });
    };
    return [b, ...list];
}
// The sports ground: clubhouse and flats close it to the north street, pitch and track lie open behind.
function sports(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, X = c.cx - 8, Z = c.cz + 8, hx = 26, hz = 15.6;
    const list = perimeter(c, rnd, lines(c), { sides: [null, null, { lot: 22, vary: 0.2 }, null], high: [3, 4], shops: 0.6 }), club = list.at(-1);
    Object.assign(club, { use: 'club', quiet: true, doors: 'portico', type: 'apartment', family: 'club', wall: [STUCCO, 0xf0ebdf] }); delete club.shops; delete club.tank; c.court = [x0 + 4, x1 - 4, z0 + 20, z1 - 4];
    // Running track round a pitch: straights along x and two half circles.
    const oval = (r, n = 12) => { const p = []; for (const s of [1, -1]) for (let k = 0; k <= n; k++) { const a = Math.PI * (k / n + (s > 0 ? 0 : 1)); p.push([X + s * (hx - 8) + r * Math.sin(a), Z + r * Math.cos(a)]); } return p; };
    for (const p of ribbon(oval(hz + 5.2), 3.2, true)) T.flat(p, 'rubber'); for (const d of [2.6, 4.3, 5.9, 7.6]) for (const p of ribbon(oval(hz + d), 0.05, true)) T.flat(p, 'line', 0.045);
    const L = (x, z, a, b) => T.flat(boxed(x, z, a, b), 'line', 0.045); T.flat(boxed(X, Z, hx, hz), 'turf');
    for (const s of [-1, 1]) { L(X, Z + s * (hz - 1.5), hx - 1.5, 0.06); L(X + s * (hx - 1.5), Z, 0.06, hz - 1.5); L(X + s * (hx - 8), Z, 0.06, 8); for (const q of [-1, 1]) L(X + s * (hx - 4.75), Z + q * 8, 3.25, 0.06); T.add('goal', X + s * (hx - 1.4), Z, { ry: -s * E }); } L(X, Z, 0.06, hz - 1.5); for (const p of ribbon(round(X, Z, 5, 16), 0.06, true)) T.flat(p, 'line', 0.045);
    for (const [x, z, ry] of [[X - 30, Z - 24, 0.8], [X + 30, Z - 24, -0.8], [X - 30, Z + 24, 2.3], [X + 30, Z + 24, -2.3]]) T.add('floodlight', x, z, { ry });
    T.add('stand', X, Z + hz + 12.4, { ry: Math.PI, half: 20 }); T.add('score', X - 2, Z - hz - 10.6);
    for (const z of [z1 - 16, z1 - 41]) { T.flat(boxed(x1 - 13, z, 7.5, 10.5), 'court3'); for (const s of [-1, 1]) { L(x1 - 13, z + s * 10, 5.5, 0.05); L(x1 - 13 + s * 5.5, z, 0.05, 10); L(x1 - 13, z + s * 5.5, 5.5, 0.05); } T.add('net', x1 - 13, z); }
    T.later = () => {
        for (let k = 0; k < 7; k++) T.tree(x0 + 7, z0 + 26 + k * 11, 1 + k % 3); for (const [u, v] of [[-10, 26], [-18, 24], [-8, 32], [-16, 31]]) T.tree(x1 + u, z0 + v, 2);
        // Iron round the ground, a high screen behind the courts.
        T.run('x', z1 - 4.3, x0 + 4.3, x1 - 4.3, 'iron', 1.6); T.run('z', x0 + 4.3, z0 + 19, z1 - 4.3, 'iron', 1.6); T.run('z', x1 - 4.3, z0 + 19, z1 - 53, 'iron', 1.6); T.run('z', x1 - 4.3, z1 - 52, z1 - 5, 'high', 2.1, { hex: 0xd8d2c0, layer: STUCCO });
    };
    return list;
}

// ---- the wealthy district: mansion blocks of 6-9 storeys in pale stone round planted courts, set-back top floors
// with roof gardens, canopies and porticos over the doors. Four layouts.
function mansions(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, L = [x0 + 6, x1 - 6, z0 + 6, z1 - 6], k = c.j - 2, base = { noble: true, depth: 16, lot: 27, vary: 0.2, high: [5, 7], shops: 0, doors: 'canopy', roof: 'garden' };
    c.lawns.push([x0 + 8, x1 - 8, z0 + 3.4, z0 + 5.6]); if (k !== 1) c.lawns.push([x0 + 8, x1 - 8, z1 - 5.6, z1 - 3.4]);
    const list = perimeter(c, rnd, L, [
        // A closed court with one passage; a garden open to the south; one open to the avenue on the west; rows of mansions.
        { ...base, sides: [{}, {}, { doors: 'portico' }, { gap: 6 }] }, { ...base, high: [5, 6], sides: [null, { roof: 'mansard' }, { high: [7, 8] }, { roof: 'mansard' }] },
        { ...base, high: [6, 8], sides: [{ doors: 'portico' }, {}, { doors: 'portico' }, null] }, { ...base, high: [5, 6], lot: 17, sides: [{ roof: 'mansard' }, null, { roof: 'mansard' }, null], corners: 'all' }][k]);
    T.later = () => {
        garden(T, c.court, ['pool', 'pavilion', 'pool', 'pergola'][k]); borders(T, c);
        const r = c.court; for (const s of [0, 1]) for (let q = 0; q < 5; q++) { const x = r[0] + 3.4 + (r[1] - r[0] - 6.8) * q / 4, z = s ? r[3] - 2.6 : r[2] + 2.6; if (T.fits(x, z, 0.6) && Math.abs(x - c.cx) > 2) T.add('topiary', x, z); }
        if (k === 1) belt(T, c, 0); if (k === 2) belt(T, c, 3); if (k === 3) { belt(T, c, 1); belt(T, c, 3); }
    };
    return list;
}

// Trees, shrubs and beds on what is still bare lawn (nothing within 5.5 m).
function fill(T, c) {
    const [x0, x1, z0, z1] = c.slab, R = 5.5, far = (px, pz, x, z, r) => (px - x) ** 2 + (pz - z) ** 2 > r * r, blocks = c.paths.map(([p]) => { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, z); e = Math.max(e, z); } return [a, b, d, e]; }).filter(q => q[1] - q[0] > 2 || q[3] - q[2] > 2);
    for (let i = 0, x = x0 + 6; x < x1 - 5; x += 5, i++) for (let z = z0 + 6 + (i % 2) * 2.5; z < z1 - 5; z += 5) {
        if (!T.fits(x, z, 3.2) || blocks.some(q => x > q[0] - 1.6 && x < q[1] + 1.6 && z > q[2] - 1.6 && z < q[3] + 1.6)) continue;
        let bare = true;
        for (let k = 0; k < c.extras.length && bare; k++) { const e = c.extras[k]; bare = e.kind === 'fence' ? Math.abs(e.ry ? x - e.x : z - e.z) > 2 || Math.abs(e.ry ? z - e.z : x - e.x) > e.hx + 2 : far(e.x, e.z, x, z, R + (e.half || 0)); }
        for (let k = 0; k < c.fixed.length && bare; k++) bare = far(c.fixed[k][1], c.fixed[k][2], x, z, R);
        if (bare) { const k = T.rnd(); if (k < 0.6) T.put('tree', x, z, 0, 1 + Math.floor(k * 5)); else if (k < 0.8) T.add('bed', x, z, { r: 1.6 }); else for (const d of [-1, 0.4]) T.add('shrub', x + d, z + d * 0.6, { r: 0.8 }); }
    }
}
const BLOCKS = { plain, rows, flats, parade, school, church, sports, mansions };
export function edgeBlock(c, rnd) {
    const T = tools(c, rnd), kind = SPECIAL[c.i + ',' + c.j] || 'plain';
    c.special = kind;
    const list = BLOCKS[kind](c, rnd, T);
    c.buildings = list; T.sync();
    for (const p of c.passages) T.open.push([[p.u - p.half, p.u + p.half, p.at - p.d - 3, p.at], [p.at - p.d - 3, p.at, p.u - p.half, p.u + p.half], [p.u - p.half, p.u + p.half, p.at, p.at + p.d + 3], [p.at, p.at + p.d + 3, p.u - p.half, p.u + p.half]][p.front]);
    T.later?.(); fill(T, c);
    return list;
}
// The wedges beside the diagonal avenue: trees and beds on the paved ground between them.
export function edgeWedge(c, rnd) { const T = tools(c, rnd); c.special = 'wedge'; c.paved = true; T.sync(); fill(T, c); }

// ---- low-rise blocks: the court behind the houses and the gaps in the street front.
export function lowCourts(c, rnd) {
    if (!c.court) return;
    const T = tools(c, rnd), [x0, x1, z0, z1] = c.court, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, kind = (c.i * 3 + c.j) % 3, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    T.sync();
    for (const y of c.yards) {
        const x = (y[0] + y[1]) / 2, z = (y[2] + y[3]) / 2, w = (y[1] - y[0]) / 2, d = (y[3] - y[2]) / 2;
        if (rnd() < 0.5) { T.flat(rect(...inset(y, 0.8)), 'tar'); const n = Math.floor((2 * w - 2) / 2.8); for (let k = 0; k < n; k++) if (rnd() < 0.8) T.car(x - w + 1 + (k + 0.5) * 2.8, z, 0); }
        else { T.flat(round(x, z, Math.min(w, d) - 2.5, 14), 'setts'); T.add('bed', x, z, { r: 1.4 }); for (const s of [-1, 1]) { T.put('bench', x + s * 2.6, z, -s * E); T.put('tree', x + s * (w - 2), z + d - 2.2, 0, 1); T.put('tree', x + s * (w - 2), z - d + 2.2, 0, 1); } }
    }
    if (kind === 1) { T.flat(boxed(cx, cz + hz * 0.35, hx - 1, hz * 0.62), 'tar'); T.add('garages', cx, z1 - 4, { half: hx - 4, ry: Math.PI }); parking(T, x0 + 3, x1 - 3, cz - 1, 0, 0.7); for (let k = 0; k < 6; k++) T.put('tree', x0 + 4 + k * (2 * hx - 8) / 5, z0 + 4, 0, 1 + k % 3); T.add('bed', cx, z0 + 4.4, { r: 1.5 }); }
    else garden(T, [x0 + 1, x1 - 1, z0 + 1, z1 - 1], kind ? 'play' : ['urn', 'pergola', 'tables'][c.j % 3]);
}

// ---- open land at the end of the city: two short rows of townhouses on the lane, a green with trees behind them.
// x0-x1: the free front, z: the building line, clear(x, z): is the land free there?
export function outlying(c, rnd, ground, clear, x0, x1, z) {
    const skin = skins(rnd, STREET), mid = (x0 + x1) / 2 + rnd() * 10 - 5, D = 12, out = [];
    for (const [a, b] of [[x0, mid - 7], [mid + 7, x1]]) {
        const n = Math.floor((b - a) / 8.2), w = (b - a) / n, good = Array.from({ length: n }, (_, k) => { let lo = 99, hi = -99; for (const x of [a + k * w, a + (k + 0.5) * w, a + (k + 1) * w]) for (const v of [z - 1.5, z + D / 2, z + D + 1]) { if (!clear(x, v)) return false; const h = ground(x, v); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 0.7; });
        // The longest free stretch; a single house is not built.
        let best = [0, 0]; for (let k = 0, from = 0; k <= n; k++) if (!good[k]) { if (k - from > best[1] - best[0]) best = [from, k]; from = k + 1; }
        if (best[1] - best[0] < 2) continue;
        for (let k = best[0]; k < best[1]; k++) { const end = k === best[0] || k === best[1] - 1; out.push(address(rnd, skin(), [a + k * w, a + (k + 1) * w, z, z + D], end ? 3 : 2, 2, { roof: 'mansard' })); }
    }
    const add = (kind, x, v, o = {}) => { if (clear(x, v)) c.extras.push({ kind, x, z: v, ...o, lift: ground(x, v) - 0.16 }); }, tree = (x, v, k) => { if (clear(x, v)) c.fixed.push(['tree', x, v, 0, 1 + k % 3]); };
    c.tracks.push([mid - 1.3, mid + 1.3, c.box[2] + 4, z + D + 26]);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { tree(mid + s * 4, z + 2 + k * 9, k); if (k > 1) add('shrub', mid + s * 3, z + 6.5 + k * 9, { r: 0.8 }); }
    for (const s of [-1, 1]) { add('bed', mid + s * 6, z + D + 22, { r: 1.6 }); if (clear(mid + s * 2.4, z + D + 20)) c.fixed.push(['bench', mid + s * 2.4, z + D + 20, -s * E, 1]); }
    // Two belts of trees further out.
    for (let k = 0, x = c.box[0] + 7; x < c.box[1] - 5; x += 5.2, k++) for (const q of [0, 1]) if (rnd() < 0.8) tree(x + 2.4 * q, z + D + 34 + 14 * q + (k % 2) * 3 + rnd() * 2, k + q);
    return out;
}
