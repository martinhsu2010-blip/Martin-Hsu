// T-032 L3a-3: what fills the outskirts of downtown, as data. A garden block is divided into lots with front
// boundaries, side and back fences, back-yard things and a shared green in its middle; a dozen blocks are
// something else: townhouse rows, apartment houses, a shop parade, a school, a church, a sports ground and
// the wealthy district (villas). Everything lands in the cell: extras, paths, fixed (see parks.js).
import { rect, inset } from './plan.js';
import { tier, raise, masonry, edges, house, block, split, MASONRY } from './city.js';
import { ribbon, round, boxed } from './parks.js';
import { LAYER } from './plan.js';

const E = Math.PI / 2, RY = [0, E, 2 * E, -E], SOUTH = 300;   // no new thing south of z 300 (the riverfront is L3b)
export const SPECIAL = { '3,1': 'rows', '1,3': 'rows', '8,7': 'rows', '6,1': 'flats', '9,7': 'flats', '7,1': 'parade', '8,8': 'parade', '2,2': 'school', '1,5': 'church', '8,1': 'sports', '9,2': 'villas', '9,3': 'villas', '9,4': 'villas', '9,5': 'villas' };
const { BRICK, ASHLAR, STUCCO } = LAYER;

// Local axes of a lot or a building: u along the street, v towards it (front 0 south, 1 east, 2 north, 3 west).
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
const LOW = [['picket', 0.95], ['hedge', 0.9], ['wall', 0.8, { hex: 0xb4775a, layer: BRICK }], ['iron', 1.1], ['picket', 0.95], ['wall', 0.75]];
const FENCES = [0xb08a62, 0x9a8468, 0xc4a988, 0x8c7a66];

// ---- the yard things. (u, w): along the street, inwards from the kerb.
function yard(T, f, u0, u1, w0, w1) {
    const { rnd, fits, add, put, flat } = T, W = u1 - u0, P = (u, w) => f.at(u, -w), pick = Math.floor(rnd() * 7), mid = (u0 + u1) / 2, w = (w0 + w1) / 2, at = (kind, u, v, r, o) => { const [x, z] = P(u, v); if (fits(x, z, r)) { add(kind, x, z, o); return true; } return false; };
    at('shed', rnd() < 0.5 ? u0 + 2 : u1 - 2, w1 - 1.7, 1.4, { ry: f.ry + Math.PI });
    if (pick === 0) { at('swing', mid, w, 2.1, { ry: f.ry }); }
    else if (pick === 1) { const [x, z] = P(mid, w0 + 2.4); if (fits(x, z, 2)) { flat(boxed(x, z, 2.4, 1.9), 'setts'); add('table', x, z, {}); } }
    else if (pick === 2) for (const k of [-1.5, 0.3, 2.1]) at('veg', mid + k * 1.6, w + 0.4, 1.1, { ry: f.ry });
    else if (pick === 3) at('trampoline', mid, w, 1.8);
    else if (pick === 4) at('clothes', mid, w, 1.6, { ry: f.ry });
    else if (pick === 5) { at('bed', mid, w, 1.3, { r: 1.2 }); at('bed', mid + 3, w, 1, { r: 0.8, roses: true }); }
    else { const [x, z] = P(mid, w); if (fits(x, z, 2.2)) { flat(round(x, z, 2.1, 10), 'water', 0.05); add('basin', x, z, { r: 2.1 }); } }
    for (const u of [u0 + W * (0.22 + 0.1 * rnd()), u1 - W * (0.2 + 0.1 * rnd())]) { const [x, z] = P(u, w1 - 1.8 - rnd() * 2); if (fits(x, z, 1)) put('tree', x, z, 0, 5); }
}
// One lot of a garden house.
function lot(T, f, u0, u1, depth, b) {
    const { rnd, fits, add, put } = T, P = (u, w) => f.at(u, -w), [style, h, o] = LOW[Math.floor(rnd() * LOW.length)], line = (at, a, q, s, y, r) => { const [p, e] = [P(a, at), P(q, at)]; f.side ? T.run('z', p[0], Math.min(p[1], e[1]), Math.max(p[1], e[1]), s, y, r) : T.run('x', p[1], Math.min(p[0], e[0]), Math.max(p[0], e[0]), s, y, r); };
    line(2.85, u0 + 0.15, u1 - 0.15, style, h, o);
    line(depth, u0, u1, 'plank', 1.75, { hex: FENCES[Math.floor(rnd() * 4)] });
    if (b) {
        yard(T, f, u0 + 0.6, u1 - 0.6, 23, depth - 0.3);
        // Front garden: a tree, shrubs against the boundary, a letter box by the path.
        const [x, z] = P(u0 + 2.4 + rnd() * 1.5, 6.2 + rnd()); if (fits(x, z, 1)) put('tree', x, z, 0, 4);
        for (let k = 0; k < 3; k++) { const [p, q] = P(u0 + (u1 - u0) * (0.3 + 0.2 * k + 0.1 * rnd()), 4.4 + 1.5 * rnd()); if (fits(p, q, 0.6)) add(k === 1 && rnd() < 0.5 ? 'bed' : 'shrub', p, q, k === 1 ? { r: 0.9 } : { r: 0.5 + 0.35 * rnd() }); }
        const e = f.side ? b.z : b.x, [mx, mz] = P(e + 1.25, 3.4); if (fits(mx, mz, 0.2)) add('mailbox', mx, mz, { ry: f.ry });
    } else {
        // A free lot is a small orchard with a bench.
        const mid = (u0 + u1) / 2; for (const du of [-5.5, 0, 5.5]) for (const w of [8, 14.5, 21]) { const [x, z] = P(mid + du, w); if (fits(x, z, 1.2)) put('tree', x, z, 0, 5); }
        const [x, z] = P(mid + 2.7, 11); if (fits(x, z, 1)) put('bench', x, z, f.ry); const [p, q] = P(mid - 2.7, 11); if (fits(p, q, 1.6)) add('bed', p, q, { r: 1.5 });
    }
}
// Half of the middle of a block: [x0, x1, z0, z1].
function green(T, r, kind) {
    const { rnd, fits, add, put, flat } = T, [x0, x1, z0, z1] = r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, bed = (k, x, z, m, o) => { if (fits(x, z, m)) add(k, x, z, o); }, tree = (x, z) => { if (fits(x, z, 1)) put('tree', x, z, 0, 5); };
    if (kind === 'plots') {
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const x = x0 + 4.6 + i * (2 * hx - 9.2) / 4, z = z0 + 4 + j * (2 * hz - 8) / 2; if (i === 4 && j === 1) bed('shed', x, z, 1.4, { ry: j * Math.PI }); else for (const s of [-1.35, 1.35]) bed('veg', x + s, z, 1.1, { ry: 0 }); }
        flat(boxed(cx, z0 + hz * 0.53, hx - 2.4, 0.6), 'path'); flat(boxed(cx, z1 - hz * 0.53, hx - 2.4, 0.6), 'path'); T.ring(inset(r, 0.6), 'picket', 0.95);
    } else if (kind === 'play') {
        if (fits(cx, cz, 7)) { flat(round(cx - 6, cz, 6.4, 16), 'rubber'); add('swing', cx - 8, cz + 2, { ry: 0.4 }); add('slide', cx - 4.5, cz - 2, { ry: -0.8 }); add('climb', cx - 9.3, cz - 2.6, {}); flat(boxed(cx + 11, cz, 5.4, 7), 'court3'); flat(boxed(cx + 11, cz, 5, 0.05), 'line', 0.045); add('hoop', cx + 11, cz + 6.9, { ry: Math.PI }); add('hoop', cx + 11, cz - 6.9, {}); }
        for (const s of [-1, 1]) { if (fits(cx + 2.7, cz + s * 3, 1)) put('bench', cx + 2.7, cz + s * 3, -E); for (const x of [x0 + 2, cx - 14, cx + 2, x1 - 2]) tree(x, cz + s * (hz - 2)); }
        T.ring(inset(r, 0.6), 'hedge', 0.8);
    } else if (kind === 'orchard') {
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if (i !== 2 || j !== 1) tree(x0 + 4 + i * (2 * hx - 8) / 4 + (j % 2), z0 + 3.5 + j * (hz - 3.5));
        if (fits(cx, cz, 4)) { flat(round(cx, cz, 4, 12), 'setts'); add('table', cx + 1.4, cz, {}); add('urn', cx - 1.8, cz, {}); } T.ring(inset(r, 0.6), 'wall', 0.7);
    } else {
        if (fits(cx, cz, 5)) { flat(round(cx, cz, 5.4, 16), 'path'); add('pergola', cx, cz, { ry: E, half: 4.4 }); for (const s of [-1, 1]) { add('bed', cx + s * 8, cz, { r: 2 }); add('bed', cx + s * 11.5, cz + 2.5, { r: 1.3, roses: true }); add('bed', cx + s * 11.5, cz - 2.5, { r: 1.3, roses: true }); put('bench', cx + s * 3, cz + 3.6 * s, s > 0 ? Math.PI : 0); } }
        for (const x of [x0 + 2.5, x0 + 9, x1 - 9, x1 - 2.5]) for (const s of [-1, 1]) tree(x, cz + s * (hz - 2.4)); T.ring(inset(r, 0.6), 'hedge', 1);
    }
}
// Lots, yards and the middle of a normal garden block; b.at = [row, k] was noted when it was built.
export function gardens(c, rnd, n, W) {
    const T = tools(c, rnd), [x0, x1, z0, z1] = c.slab, cz = c.cz, D = 29.5;
    T.sync();
    T.open.push([x0, x1, cz - 1, cz + 1]);
    const of = (row, k) => c.buildings.find(b => b.lot && b.lot[0] === row && b.lot[1] === k);
    for (const s of [0, 1]) {
        const f = frame(0, s ? z1 : z0, s ? 0 : 2);
        for (let k = 0; k < n; k++) lot(T, f, x0 + 2.5 + k * W, x0 + 2.5 + (k + 1) * W, D, of(s ? 'S' : 'N', k));
        // Between the lots: low in front, boards behind the houses.
        for (let k = 0; k <= n; k++) { const x = k === 0 ? x0 + 2.85 : k === n ? x1 - 2.85 : x0 + 2.5 + k * W, z = w => s ? z1 - w : z0 + w, r = (a, b, ...o) => T.run('z', x, Math.min(z(a), z(b)), Math.max(z(a), z(b)), ...o); if (k === 0 || k === n) r(3.1, D, rnd() < 0.5 ? 'hedge' : 'plank', 1.4); else { r(3.1, 11, 'hedge', 0.9); r(11, D, 'plank', 1.75, { hex: FENCES[k % 4] }); } }
        const g = frame(s ? x1 : x0, 0, s ? 1 : 3);
        for (const k of [-1, 1]) lot(T, g, k < 0 ? z0 + D : cz + 1.4, k < 0 ? cz - 1.4 : z1 - D, 31, of(s ? 'E' : 'W', k));
    }
    if (c.diagonal) { fill(T, c); return; }
    T.open.pop();
    for (const p of [[x0 + 0.4, x0 + 31.6], [x1 - 31.6, x1 - 0.4]]) T.flat(boxed((p[0] + p[1]) / 2, cz, (p[1] - p[0]) / 2, 0.95), 'path');
    T.flat(boxed(c.cx, cz, (x1 - x0) / 2 - 31.6, 0.95), 'path'); T.open.push([x0, x1, cz - 1, cz + 1]);
    for (const s of [-1, 1]) { const [x, z] = [c.cx + s * 14, cz + s * 1.6]; if (T.fits(x, z, 0.3)) T.put('lamp', x, z, s > 0 ? Math.PI : 0); }
    const kinds = ['plots', 'play', 'orchard', 'roses'], a = (c.id * 7 + c.j) % 4;
    green(T, [x0 + 32, x1 - 32, z0 + D + 0.6, cz - 1.6], kinds[a]); green(T, [x0 + 32, x1 - 32, cz + 1.6, z1 - D - 0.6], kinds[(a + 1 + c.i % 3) % 4]);
}

// ---- blocks of another kind. Wings: [u0, u1, v0, v1, floors, options] in the frame of the building.
const CREAM = 0xf6f3ea;
function wings(f, list, d) {
    const t = list.map(([u0, u1, v0, v1, floors, o = {}]) => { const y0 = o.y0 || 0, r = f.box(u0, u1, v0, v1), high = o.h || floors * 3.3; return tier(y0, y0 + high + (y0 ? 0 : 0.3), o.disc ? round((r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, o.disc) : rect(...r), { floors, ...o, ...(o.ridge ? { ridge: f.axis(o.ridge) } : {}) }); });
    return raise({ id: '', type: 'home', use: 'house', alone: true, trim: CREAM, awn: 0x31597a, door: 0x33424a, bay: 0, floors: list[0][4], wall: [STUCCO, 0xe8dcc2], roof: 0x55575c, family: 'home', ...d }, t);
}
const BROWN = [[BRICK, 0x9c5f49], [BRICK, 0x7e5a58], [ASHLAR, 0xc9a596], [BRICK, 0xc2a273], [STUCCO, 0xd8d4ca], [BRICK, 0x75594b], [STUCCO, 0xa9bcc6], [BRICK, 0xb4775a], [STUCCO, 0xe0cf8e]];
// Two terraces of town houses back to back, with walled gardens.
function rows(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, out = [], w = 6.7, D = 11;
    for (const s of [0, 1]) {
        const f = frame(0, s ? z1 : z0, s ? 0 : 2); let at = x0 + 5;
        for (const n of [4, 5, 4]) {
            if (at + n * w > x1 - 4) break;
            const first = (Math.floor(rnd() * 3) * 3 + out.length * 2) % 9, high = rnd() < 0.4, list = Array.from({ length: n }, (_, k) => [at + k * w, at + (k + 1) * w, -7 - D, -7 + (k % 2 ? 0.25 : 0), high && k % 3 === 1 ? 4 : 3, { wall: BROWN[(first + k * 2 + (k > 3 ? 1 : 0)) % 9], roof: 'flat', bay: (first + k) % 3, cornice: true }]);
            const b = wings(f, list, { front: s ? 0 : 2, family: 'terrace-' + first, style: 'stoop', bay: first % 3 });
            b.doors = list.map(q => [...f.at((q[0] + q[1]) / 2, q[3]), f.ry, 0x33424a]);
            b.chimneys = list.filter((_, k) => k % 2).map(q => [...f.at(q[0], -7 - D * 0.55), 0.3 + 3.3 * 3 + 1.6]);
            out.push(b);
            for (let k = 0; k < n; k++) {
                const u = at + (k + 0.5) * w, P = (du, v) => f.at(u + du, -v);
                T.flat(boxed(...P(0, 3.4), 0.8, 2.9), 'setts'); T.open.push([...[u - 0.8, u + 0.8], ...(s ? [z1 - 6, z1] : [z0, z0 + 6])]);
                T.add('shrub', ...P(2.2, 4.6), { r: 0.6 }); if (k % 2) T.add('bed', ...P(-2.1, 4.6), { r: 0.8 });
                const [tx, tz] = P(1.4, 27); T.put('tree', tx, tz, 0, 5); if (k % 3 === 0) T.add('table', ...P(-0.8, 21), {}); else if (k % 3 === 1) T.add('shed', ...P(-1.4, 28.4), { ry: f.ry + Math.PI }); else for (const q of [-1.2, 1]) T.add('veg', ...P(q, 23), { ry: E });
            }
            for (let k = 0; k <= n; k++) { const x = at + k * w, z = [s ? z1 - 30 : z0 + 18.1, s ? z1 - 18.1 : z0 + 30]; T.walls ||= []; T.walls.push(['z', x, z[0], z[1], 'plank', 1.7, { hex: FENCES[k % 4] }]); }
            T.walls.push(['x', s ? z1 - 30 : z0 + 30, at, at + n * w, 'wall', 1.6, { hex: 0xa87860, layer: BRICK }], ['x', s ? z1 - 2.95 : z0 + 2.95, at, at + n * w, 'iron', 1]);
            at += n * w + 3.2;
        }
    }
    T.later = () => { T.walls.forEach(w => T.run(...w)); T.flat(boxed(c.cx, c.cz, (x1 - x0) / 2 - 3, 1.6), 'setts'); green(T, [x0 + 8, c.cx - 2, c.cz + 2.2, z1 - 31], 'plots'); green(T, [c.cx + 2, x1 - 8, c.cz + 2.2, z1 - 31], 'play'); green(T, [x0 + 8, c.cx - 2, z0 + 31, c.cz - 2.2], 'roses'); green(T, [c.cx + 2, x1 - 8, z0 + 31, c.cz - 2.2], 'orchard'); };
    return out;
}
// Parking bays along x: cars side by side, white lines between them.
function parking(T, x0, x1, z, dir, fill = 0.75) { const n = Math.floor((x1 - x0) / 2.8); for (let k = 0; k <= n; k++) T.flat(boxed(x0 + k * 2.8, z, 0.05, 2.4), 'line', 0.045); for (let k = 0; k < n; k++) if (T.rnd() < fill) T.car(x0 + (k + 0.5) * 2.8, z + dir * 0.15, 0); }
function flats(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, out = [], hues = [[BRICK, 0xb07a5e], [STUCCO, 0xe6cfae], [BRICK, 0x8f8a80], [STUCCO, 0xc9d6d2]];
    [[0, 2], [1, 2], [0, 0], [1, 0]].forEach(([k, front], q) => {
        const x = k ? x1 - 27 : x0 + 27, f = frame(x, front ? z0 + 15 : z1 - 15, front), floors = [4, 3, 5, 4][(q + c.j) % 4], w = 17 + rnd() * 2, wall = hues[(q + c.i) % 4];
        out.push(wings(f, [[-w, w, -6.5, 6.5, floors, { roof: floors === 3 ? 'hip' : 'flat', rise: 3.2, cornice: true, wall }], [-2.4, 2.4, 6.5, 8.1, floors, { roof: 'flat', wall: [wall[0], 0xf0e8d8], h: floors * 3.3 + 1.2 }]], { front, family: 'flats' + q, style: 'lobby', balconies: true, bay: q % 3, use: 'apartment', roof: [0x7a4a3a, 0x55575c][q % 2] }));
        const b = out.at(-1), [dx, dz] = f.at(0, 8.1); b.door2 = [dx, dz, f.ry];
        T.flat(boxed(x, front ? z0 + 3.6 : z1 - 3.6, 1.2, 3.3), 'setts'); T.open.push([x - 1.2, x + 1.2, front ? z0 : z1 - 8, front ? z0 + 8 : z1]);
        for (const s of [-1, 1]) { for (const u of [6, 11, 16]) T.add('shrub', ...f.at(s * u, 8), { r: 0.7 }); T.put('tree', ...f.at(s * 9, 9.4), 0, 5); T.add('bed', ...f.at(s * 4.2, 9.3), { r: 1 }); }
        T.put('bench', ...f.at(3.4, 11.4), f.ry + Math.PI / 2);
    });
    // Car park across the middle, entered from the west; lawns, play corner and bins behind the houses.
    T.flat(boxed(c.cx, c.cz, (x1 - x0) / 2 - 3.2, 8.4), 'tar'); T.flat(boxed(x0 + 1.8, c.cz, 1.5, 3), 'tar'); T.open.push([x0, x0 + 8, c.cz - 3, c.cz + 3]);
    parking(T, x0 + 6, x1 - 6, c.cz - 5.6, -1); parking(T, x0 + 6, x1 - 6, c.cz + 5.6, 1);
    T.later = () => {
        T.ring([x0 + 2.9, x1 - 2.9, z0 + 2.9, z1 - 2.9], 'hedge', 0.85); T.run('x', c.cz - 9.2, x0 + 3, x1 - 3, 'hedge', 1); T.run('x', c.cz + 9.2, x0 + 3, x1 - 3, 'hedge', 1);
        for (const s of [-1, 1]) { const z = c.cz + s * 17; if (s > 0) { T.flat(round(c.cx, z, 6, 14), 'rubber'); T.add('swing', c.cx - 2, z + 2, {}); T.add('climb', c.cx + 2.6, z - 1.6, {}); } else { T.flat(round(c.cx, z, 5, 14), 'setts'); T.add('pergola', c.cx, z, { ry: E, half: 4 }); } for (const u of [-42, -32, -22, -12, 12, 22, 32, 42]) if (T.fits(c.cx + u, z + (u % 4 ? 2 : -2), 1)) T.put('tree', c.cx + u, z + (u % 4 ? 2 : -2), 0, 5); for (const u of [-37, -17, 17, 37]) if (T.fits(c.cx + u, z, 1.6)) T.add('bed', c.cx + u, z, { r: 1.5 }); }
    };
    return out;
}
// Small shops on the north side with a car park behind; garden houses keep the south side.
function parade(c, rnd, T, garden) {
    const [x0, x1, z0, z1] = c.slab, out = [], used = new Set();
    for (const [a, b] of split(rnd, x0 + 6, x1 - 6, 6, 1.6, 0.5)) { const f = MASONRY[Math.floor(rnd() * 16)], k = used.has(f[0]) ? MASONRY[(MASONRY.indexOf(f) + 5) % 16] : f; used.add(k[0]); const n = rnd() < 0.55 ? 1 : 2, d = 12 + rnd() * 2; out.push(raise(masonry(k, { id: '', type: 'mixed', use: 'mixed', floors: n, front: 2, bay: Math.floor(rnd() * 6), shop: Math.floor(rnd() * 4), sign: Math.floor(rnd() * 16) }), [tier(0, 4.5 + 3.3 * n, rect(a, b, z0 + 7, z0 + 7 + d))])); }
    T.flat(rect(x0 + 2.5, x1 - 2.5, z0 + 2.2, z0 + 7), 'setts'); T.flat(rect(x0 + 2.5, x1 - 2.5, z0 + 23, z0 + 41), 'tar'); T.flat(rect(x0 + 0.4, x0 + 2.6, z0 + 29, z0 + 35), 'tar'); T.open.push([x0, x0 + 6, z0 + 29, z0 + 35]);
    parking(T, x0 + 6, x1 - 4, z0 + 25.8, -1, 0.7); parking(T, x0 + 6, x1 - 4, z0 + 38.2, 1, 0.7);
    for (let k = 0; k < 4; k++) { const x = x0 + 16 + k * 25; T.add('table', x, z0 + 4.6, {}); T.add('table', x + 3.4, z0 + 4.4, {}); }
    const old = c.slab; c.slab = [x0, x1, z0 + 42, z1]; out.push(...garden(c, rnd, 'S')); c.slab = old;
    T.later = () => { const W = (x1 - x0 - 5) / 5, f = frame(0, z1, 0); for (let k = 0; k < 5; k++) { lot(T, f, x0 + 2.5 + k * W, x0 + 2.5 + (k + 1) * W, 29.5, out.find(b => b.lot && b.lot[1] === k)); if (k) T.run('z', x0 + 2.5 + k * W, z1 - 29.5, z1 - 3, 'plank', 1.6, { hex: FENCES[k % 4] }); } for (const x of [x0 + 2.9, x1 - 2.9]) T.run('z', x, z1 - 29.5, z1 - 3, 'hedge', 1.2); green(T, [x0 + 3, c.cx - 1, z0 + 43.4, z1 - 30.4], 'play'); green(T, [c.cx + 1, x1 - 3, z0 + 43.4, z1 - 30.4], 'roses'); T.run('x', z0 + 42.4, x0 + 3, x1 - 3, 'plank', 1.75); T.run('z', x0 + 2.9, z0 + 22, z0 + 42, 'hedge', 0.9); T.run('z', x1 - 2.9, z0 + 22, z0 + 42, 'hedge', 0.9); };
    return out;
}
function school(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, f = frame(c.cx - 6, z0 + 22, 2), brick = [BRICK, 0xb4775a], stone = [STUCCO, 0xe9dfc8];
    const b = wings(f, [[-30, 30, -7, 7, 2, { roof: 'hip', rise: 3.4, wall: brick }], [-30, -18, -27, -7, 2, { roof: 'hip', rise: 3, wall: brick }], [16, 34, -29, -7, 1, { roof: 'gable', ridge: 'v', rise: 3.2, h: 6.6, wall: stone, blank: true }], [-3.4, 3.4, 7, 9.4, 3, { roof: 'gable', ridge: 'v', rise: 2.2, wall: stone }]], { front: 2, family: 'school', roof: 0x7a4a3a, bay: 1, use: 'school', style: 'lobby', landmark: 'school', clock: f.at(0, 9.4).concat(f.ry, 8.2) });
    const [dx, dz] = f.at(0, 9.4); b.door2 = [dx, dz, f.ry];
    T.flat(rect(dx - 2, dx + 2, z0 + 0.4, dz + 0.2), 'setts'); T.open.push([dx - 2, dx + 2, z0, dz]);
    // Yard: tarmac with painted games, a court, climbing things, a running lawn; staff cars on the east side.
    const X = x0 + 5, Z = z0 + 54; T.flat(rect(x0 + 14, x0 + 50, z0 + 50, z0 + 76), 'tar'); T.flat(round(x0 + 24, z0 + 60, 4, 16), 'rubber', 0.045); for (let k = 0; k < 6; k++) T.flat(boxed(x0 + 34 + k * 1.3, z0 + 56, 0.5, 0.5), 'line', 0.045);
    T.flat(boxed(x0 + 34, z1 - 18, 13, 8), 'court3'); for (const s of [-1, 1]) { T.flat(boxed(x0 + 34 + s * 12.6, z1 - 18, 0.05, 7.6), 'line', 0.045); T.flat(boxed(x0 + 34, z1 - 18 + s * 7.6, 12.6, 0.05), 'line', 0.045); T.add('hoop', x0 + 34 + s * 12.9, z1 - 18, { ry: -s * E }); }
    T.flat(boxed(x0 + 34, z1 - 18, 0.05, 7.6), 'line', 0.045); T.add('swing', x0 + 21, z0 + 71, {}); T.add('slide', x0 + 43, z0 + 70, { ry: 1 }); T.add('climb', x0 + 36, z0 + 71, {}); for (const s of [0, 1, 2]) T.put('bench', x0 + 28 + s * 7, z0 + 51.5, 0);
    T.flat(rect(x1 - 19, x1 - 4, z0 + 56, z1 - 4), 'tar'); T.flat(rect(x1 - 4.1, x1 - 0.4, z0 + 70, z0 + 76), 'tar'); T.open.push([x1 - 6, x1, z0 + 70, z0 + 76]);
    for (let k = 0; k < 12; k++) { const z = z0 + 59 + k * 2.8; T.flat(boxed(x1 - 16.4, z - 1.4, 2.4, 0.05), 'line', 0.045); if (rnd() < 0.8) T.car(x1 - 16.4, z, E); }
    T.flat(boxed(x0 + 65, z1 - 20, 14, 10), 'turf'); for (const s of [-1, 1]) { T.add('goal', x0 + 65 + s * 12.6, z1 - 20, { ry: -s * E }); T.flat(boxed(x0 + 65 + s * 13, z1 - 20, 0.05, 9.4), 'line', 0.045); T.flat(boxed(x0 + 65, z1 - 20 + s * 9.4, 13, 0.05), 'line', 0.045); } T.flat(boxed(x0 + 65, z1 - 20, 0.05, 9.4), 'line', 0.045);
    for (const u of [-14, -9, 9, 14]) T.add('flag', ...f.at(u, 13), {});
    for (const [x, z] of [[X + 3, Z], [X + 3, Z + 10], [X + 3, Z + 20], [X + 3, Z + 32], [x0 + 56, z1 - 36], [x0 + 66, z1 - 38], [x0 + 76, z1 - 36], [x1 - 6, z0 + 8], [x1 - 6, z0 + 16], [x1 - 7, z0 + 26], [x0 + 7, z0 + 8], [x0 + 7, z0 + 16], [x0 + 7, z0 + 26], [x0 + 8, z0 + 38], [c.cx, z0 + 44], [c.cx - 12, z0 + 44]]) T.put('tree', x, z, 0, 5);
    for (const u of [-24, -16, 16, 24]) T.add('bed', ...f.at(u, 11), { r: 1.4 });
    T.later = () => { T.ring([x0 + 2.95, x1 - 2.95, z0 + 2.95, z1 - 2.95], 'iron', 1.5); T.run('z', x1 - 21, z0 + 54, z1 - 3, 'hedge', 1.1); };
    return [b];
}
function church(c, rnd, T, garden) {
    const [x0, x1, z0, z1] = c.slab, x = x0 + 40, f = frame(x, z0 + 34, 2), stone = [ASHLAR, 0xd0c6b0], o = { wall: stone, blank: true, rise: 6 };
    const b = wings(f, [[-3.2, 3.2, 14, 20.4, 1, { wall: stone, blank: true, h: 19, roof: 'spire', rise: 13 }], [-6.2, 6.2, -14, 14, 1, { ...o, h: 8, roof: 'gable', ridge: 'v', lancets: true }], [-12.5, -6.2, -8, 1, 1, { ...o, h: 8, roof: 'gable', ridge: 'u', rise: 4.4, lancets: true }], [6.2, 12.5, -8, 1, 1, { ...o, h: 8, roof: 'gable', ridge: 'u', rise: 4.4, lancets: true }], [-4.6, 4.6, -18.6, -14, 1, { ...o, h: 6, roof: 'hip', rise: 3.4 }]], { front: 2, family: 'church', roof: 0x4c5560, use: 'church', style: 'church', landmark: 'church with a spire', clock: f.at(0, 20.4).concat(f.ry, 15) });
    const [dx, dz] = f.at(0, 20.4);
    T.flat(rect(dx - 1.8, dx + 1.8, z0 + 0.4, dz), 'setts'); T.open.push([dx - 1.8, dx + 1.8, z0, dz]); T.flat(boxed(x, z0 + 56, 34, 1), 'path'); T.flat(boxed(x - 18, z0 + 34, 1, 21), 'path');
    // Churchyard: stones in rows under old trees; a lawn with a round garden; the parsonage on the east side.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i * 5 + j * 3) % 7) T.add('grave', x0 + 9 + i * 5.4, z0 + 61 + j * 5.2, { size: (i + j) % 3 });
    for (const [px, pz] of [[7, 10], [7, 22], [7, 36], [7, 48], [26, 8], [55, 8], [62, 20], [62, 34], [62, 48], [12, 86], [26, 88], [40, 86], [54, 88], [60, 66], [60, 78], [33, 64], [16, 72], [46, 70]]) T.put('tree', x0 + px, z0 + pz, 0, 5);
    for (const s of [-1, 1]) { T.add('bed', x + s * 5, z0 + 9, { r: 1.6 }); T.put('bench', x + s * 3.4, z0 + 11.4, -s * E); T.add('shrub', x + s * 8.4, z0 + 11, { r: 0.8 }); }
    const old = c.slab; c.slab = [x0 + 66, x1, z0, z1]; const g = garden(c, rnd, 'E'); c.slab = old;
    T.later = () => { T.ring([x0 + 2.95, x0 + 67, z0 + 2.95, z1 - 2.95], 'wall', 0.9); T.run('x', c.cz, x0 + 67.4, x1 - 3, 'hedge', 1); for (const z of [z0 + 2.95, z1 - 2.95]) T.run('x', z, x0 + 67.4, x1 - 3, 'picket', 0.95); T.run('z', x1 - 2.95, z0 + 3, z1 - 3, 'picket', 0.95); for (const [px, pz] of [[74, 8], [82, 10], [74, 46], [90, 54], [76, 62], [76, 100], [88, 100], [73, 80]]) if (T.fits(x0 + px, z0 + pz, 1)) T.put('tree', x0 + px, z0 + pz, 0, 5); for (const pz of [12, 52, 96]) if (T.fits(x0 + 82, z0 + pz, 1.4)) T.add(pz === 52 ? 'clothes' : 'bed', x0 + 82, z0 + pz, { r: 1.4 }); if (T.fits(x0 + 73, z0 + 30, 1.4)) T.add('shed', x0 + 73, z0 + 30, { ry: E }); if (T.fits(x0 + 73, z0 + 72, 1.4)) T.add('trampoline', x0 + 73, z0 + 72, {}); };
    return [b, ...g];
}
function sports(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, X = c.cx - 8, Z = c.cz + 6, hx = 26, hz = 17;
    // Running track round a pitch: straights along x and two half circles.
    const oval = (r, n = 12) => { const p = []; for (const s of [1, -1]) for (let k = 0; k <= n; k++) { const a = Math.PI * (k / n + (s > 0 ? 0 : 1)); p.push([X + s * (hx - 8) + r * Math.sin(a), Z + r * Math.cos(a)]); } return p; };
    for (const p of ribbon(oval(hz + 5.2), 3.2, true)) T.flat(p, 'rubber'); for (const d of [2.6, 4.3, 5.9, 7.6]) for (const p of ribbon(oval(hz + d), 0.05, true)) T.flat(p, 'line', 0.045);
    const L = (x, z, a, b) => T.flat(boxed(x, z, a, b), 'line', 0.045); T.flat(boxed(X, Z, hx, hz), 'turf');
    for (const s of [-1, 1]) { L(X, Z + s * (hz - 1.5), hx - 1.5, 0.06); L(X + s * (hx - 1.5), Z, 0.06, hz - 1.5); L(X + s * (hx - 8), Z, 0.06, 8); for (const q of [-1, 1]) L(X + s * (hx - 4.75), Z + q * 8, 3.25, 0.06); T.add('goal', X + s * (hx - 1.4), Z, { ry: -s * E }); } L(X, Z, 0.06, hz - 1.5); for (const p of ribbon(round(X, Z, 5, 16), 0.06, true)) T.flat(p, 'line', 0.045);
    for (const [x, z, ry] of [[X - 30, Z - 25, 0.8], [X + 30, Z - 25, -0.8], [X - 30, Z + 25, 2.3], [X + 30, Z + 25, -2.3]]) T.add('floodlight', x, z, { ry });
    T.add('stand', X, Z + hz + 12.4, { ry: Math.PI, half: 20 }); T.add('score', X - 2, Z - hz - 10.6, {});
    // Courts and car park on the east side, club house by the entrance.
    for (const z of [z1 - 16, z1 - 41]) { T.flat(boxed(x1 - 13, z, 7.5, 10.5), 'court3'); for (const s of [-1, 1]) { L(x1 - 13, z + s * 10, 5.5, 0.05); L(x1 - 13 + s * 5.5, z, 0.05, 10); L(x1 - 13, z + s * 5.5, 5.5, 0.05); } T.add('net', x1 - 13, z, {}); }
    const f = frame(x1 - 22, z0 + 14, 2), b = wings(f, [[-13, 13, -5.5, 5.5, 1, { roof: 'hip', rise: 3, wall: [STUCCO, 0xf0ebdf] }], [-4, 4, 5.5, 8, 1, { roof: 'gable', ridge: 'v', rise: 1.8, wall: [BRICK, 0xb4775a] }]], { front: 2, family: 'club', roof: 0x3f6f66, style: 'lobby', use: 'club', bay: 1 }), [dx, dz] = f.at(0, 8);
    b.door2 = [dx, dz, f.ry]; T.flat(rect(dx - 1.6, dx + 1.6, z0 + 0.4, dz), 'setts'); T.open.push([dx - 1.6, dx + 1.6, z0, dz]);
    T.flat(rect(x0 + 6, x0 + 56, z0 + 4, z0 + 20), 'tar'); T.flat(rect(x0 + 57 - 8, x0 + 57 - 2, z0 + 0.4, z0 + 4.1), 'tar'); T.open.push([x0 + 49, x0 + 55, z0, z0 + 8]); parking(T, x0 + 8, x0 + 46, z0 + 7, -1, 0.7); parking(T, x0 + 8, x0 + 55, z0 + 17, 1, 0.7);
    for (let k = 0; k < 7; k++) T.put('tree', x0 + 5, z0 + 26 + k * 12, 0, 5); for (const z of [36, 44, 52]) T.put('tree', x1 - 14 + (z % 3) * 3, z0 + z - 6, 0, 5); for (const u of [-9, 9]) T.add('bed', ...f.at(u, 9), { r: 1.3 });
    T.later = () => { T.ring([x0 + 2.95, x1 - 2.95, z0 + 2.95, z1 - 2.95], 'iron', 1.6); };
    return [b];
}

// ---- the wealthy district: four lots a block, five designs, no two neighbours alike.
const VILLA = {
    riviera: [[[-9, 9, -6, 6, 2, { roof: 'hip', rise: 2.6 }], [-16, -9, -5, 4, 1, { roof: 'hip', rise: 1.7 }], [5, 10, 6, 10, 3, { roof: 'hip', rise: 1.6 }], [9, 16, -5, 3.5, 1, { roof: 'hip', rise: 1.7, garage: true }]], { wall: [STUCCO, 0xf0d9b0], roof: 0xb8613c, bay: 1, style: 'arch', door: 0x6a3f28 }],
    cubist: [[[-13, 7, -6, 5, 1, { roof: 'slab', glass: true }], [-8, 11, -5, 3.5, 1, { y0: 3.6, roof: 'slab', glass: true, over: true }], [7, 14.5, -4, 4.5, 1, { roof: 'slab', garage: true }], [-13, -11, 5, 7.5, 1, { roof: 'slab', h: 4.6, blank: true, wall: [ASHLAR, 0xb9ab98] }]], { wall: [STUCCO, 0xf4f2ec], roof: 0x3a3d40, bay: 1, style: 'plain', door: 0x8a5a34 }],
    georgian: [[[-10, 10, -6, 6, 2, { roof: 'hip', rise: 3.4 }], [-16.5, -10, -4.5, 3, 1, { roof: 'slab' }], [10, 17, -4.5, 3, 1, { roof: 'slab', garage: true }]], { wall: [BRICK, 0xa8684f], roof: 0x50555c, bay: 0, style: 'portico', door: 0x22303a, chimney: 2 }],
    chateau: [[[-9, 9, -5.5, 5.5, 2, { roof: 'hip', rise: 5.6 }], [-12, -6.6, 3, 8.4, 2, { disc: 12, roof: 'cone', rise: 6.2, h: 8.4 }], [6.6, 12, 3, 8.4, 2, { disc: 12, roof: 'cone', rise: 6.2, h: 8.4 }], [9, 17, -5, 2.4, 1, { roof: 'hip', rise: 2.6, garage: true }]], { wall: [STUCCO, 0xe9e2d0], roof: 0x46525a, bay: 2, style: 'arch', door: 0x3a2c22, chimney: 2 }],
    tudor: [[[-9, 9, -5, 5, 2, { roof: 'gable', ridge: 'u', rise: 4.6 }], [-8.4, -2.6, 5, 9, 2, { roof: 'gable', ridge: 'v', rise: 3.4 }], [9, 16.5, -4.4, 3.4, 1, { roof: 'gable', ridge: 'u', rise: 3, garage: true }]], { wall: [STUCCO, 0xe6d8bc], roof: 0x6d4a38, bay: 2, style: 'timber', door: 0x4a2c1c, chimney: 1 }]
};
export const DESIGNS = Object.keys(VILLA);
function villas(c, rnd, T) {
    const [x0, x1, z0, z1] = c.slab, out = [], n = DESIGNS.length, deep = (z1 - z0) / 2 - 0.4, wide = (x1 - x0) / 2;
    T.walls = [];
    for (const s of [0, 1]) for (const k of [0, 1]) {
        const ux = x0 + wide * (k + 0.5), f = frame(ux, s ? z1 : z0, s ? 0 : 2), P = (u, w) => f.at(u, -w), name = DESIGNS[(c.j * 2 + k + s * 2 + (s && k ? 1 : 0)) % n], [list, d] = VILLA[name], gu = k ? -12 : 12, H = 24.5, g = frame(...P(0, H), s ? 0 : 2);
        const b = wings(g, list, { ...d, front: s ? 0 : 2, family: 'villa-' + name, villa: name, use: 'villa' });
        if (d.chimney) b.chimneys = [[...g.at(-7.4, -1.5), 0.3 + 6.6 + (list[0][5].rise || 2) * 0.8 + 0.9], [...g.at(7.4, -1.5), 0.3 + 6.6 + (list[0][5].rise || 2) * 0.8 + 0.9]].slice(0, d.chimney);
        out.push(b);
        // Front: wall with a gate, a drive curving to a round forecourt, a spur to the garage.
        const door = P(0, 11.2), G = u => [P(u, 0.4), P(u, 4)], line = [...G(gu), P(gu * 0.93, 7), P(gu * 0.72, 9.6), P(gu * 0.44, 11)];
        for (const p of ribbon(line, 1.9)) T.flat(p, 'setts'); T.flat(round(...door, 6.3, 20), 'setts', 0.036); T.add('bed', ...door, { r: 1.9 }); T.add(k === s ? 'urn' : 'topiary', ...door, {});
        const wing = list.find(w => w[5].garage), gc = (wing[0] + wing[1]) / 2, gv = wing[3]; for (const p of ribbon([P(4.5, 12.4), P(9, 13.6), P(gc, 16), P(gc, H - gv)], 1.8)) T.flat(p, 'setts', 0.027);
        if (rnd() < 0.85) T.car(...P(gc, H - gv - 3.4), f.ry); T.fixedCar = 1; T.car(...P(-4.4, 12.6), f.ry + E * 0.4);
        const open = [ux + gu - 2.3, ux + gu + 2.3, s ? z1 - 5 : z0, s ? z1 : z0 + 5]; T.open.push(open); T.add('gate', ...P(gu, 3), { ry: f.ry, half: 2.3, h: 2.6 });
        T.add('mailbox', ...P(gu + 3.6, 2.65), { ry: f.ry });
        for (const u of [-20, -15, -9, 4, 9, 15, 20]) if (Math.abs(u - gu) > 4 && Math.abs(u) + 3 < wide) { T.put('tree', ...P(u, 5.4), 0, 5); }
        for (const u of d.style === 'timber' ? [4.8, 7.6] : [-4.8, 4.8]) T.add('topiary', ...g.at(u, d.style === 'timber' ? 6.4 : 7.6), {});
        for (const u of [-1, 1]) { T.add('bed', ...P(u * 8.6, 7.6), { r: 1.3, roses: u > 0 }); if (wide > 25) for (const w of [9.5, 14.5]) T.put('tree', ...P(-Math.sign(gu) * 18 + u * 2.4, w + u), 0, 5); }
        // Behind the house: terrace, pool with loungers, clipped hedges, a pavilion or a pergola, old trees.
        const back = H + 6.6; T.flat(turnedBox(P, -11, 11, back, back + 4.2), 'plaza'); T.add('table', ...P(-6, back + 2.2), {}); T.add('table', ...P(-2.5, back + 2.2), {}); for (const u of [3, 8]) T.add('topiary', ...P(u, back + 3.4), {});
        const pu = k ? 9 : -9, pw = back + 10; T.flat(turnedBox(P, pu - 7.6, pu + 7.6, pw - 4.4, pw + 4.4), 'plaza', 0.024); T.flat(turnedBox(P, pu - 5, pu + 5, pw - 2.3, pw + 2.3), 'pool', 0.05); T.add('basin', ...P(pu, pw), { hx: 5, hz: 2.3 }); for (const u of [-4, -1.4, 1.2]) T.add('lounger', ...P(pu + u, pw - 3.5), { ry: f.ry });
        const qu = -pu; T.add(name === 'cubist' || name === 'tudor' ? 'pergola' : 'pavilion', ...P(qu, pw + 1), { ry: f.ry + E, half: 3.4 }); for (const u of [-6, 6]) for (const w of [-3, 3]) T.add('bed', ...P(qu + u, pw + w), { r: 1.2, roses: w > 0 });
        for (const u of [-22, -17.5, 17.5, 22]) for (const w of [26, 33, 40, 47]) if (Math.abs(u) + 2.2 < wide && (Math.abs(u) > 20 || w > 30) && Math.abs(P(u, w)[0] - P(pu, w)[0]) > 9.4) T.put('tree', ...P(u, w), 0, 5);
        for (const u of [-1, 1]) for (let q = 0; q < 3; q++) T.add('shrub', ...P(u * (wide - 4.2), 9 + q * 5), { r: 0.9 });
    }
    T.later = () => { const o = { hex: 0xe9e2d2, layer: STUCCO }; T.ring([x0 + 3, x1 - 3, z0 + 3, z1 - 3], 'high', 2.1, o); T.run('z', c.cx, z0 + 3.2, z1 - 3.2, 'hedge', 2.1); T.run('x', c.cz, x0 + 3.2, x1 - 3.2, 'high', 2.1, o); };
    return out;
}
const turnedBox = (P, u0, u1, w0, w1) => { const a = P(u0, w0), b = P(u1, w1); return rect(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])); };

// Trees, shrubs and beds on what is still bare lawn (nothing within 5.5 m).
function fill(T, c) {
    const [x0, x1, z0, z1] = c.slab, R = 5.5, far = (px, pz, x, z, r) => (px - x) ** 2 + (pz - z) ** 2 > r * r, blocks = c.paths.map(([p]) => { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, z); e = Math.max(e, z); } return [a, b, d, e]; }).filter(q => q[1] - q[0] > 2 || q[3] - q[2] > 2);
    for (let i = 0, x = x0 + 6; x < x1 - 5; x += 5, i++) for (let z = z0 + 6 + (i % 2) * 2.5; z < z1 - 5; z += 5) {
        if (!T.fits(x, z, 3.2) || blocks.some(q => x > q[0] - 3 && x < q[1] + 3 && z > q[2] - 3 && z < q[3] + 3)) continue;
        let bare = true;
        for (let k = 0; k < c.extras.length && bare; k++) { const e = c.extras[k]; bare = e.kind === 'fence' ? Math.abs(e.ry ? x - e.x : z - e.z) > 2 || Math.abs(e.ry ? z - e.z : x - e.x) > e.hx + 2 : far(e.x, e.z, x, z, R + (e.half || 0)); }
        for (let k = 0; k < c.fixed.length && bare; k++) bare = far(c.fixed[k][1], c.fixed[k][2], x, z, R);
        if (bare) { const k = T.rnd(); if (k < 0.6) T.put('tree', x, z, 0, 5); else if (k < 0.8) T.add('bed', x, z, { r: 1.6 }); else for (const d of [-1, 0.4]) T.add('shrub', x + d, z + d * 0.6, { r: 0.8 }); }
    }
}
const BLOCKS = { rows, flats, parade, school, church, sports, villas };
export function specialBlock(c, rnd, garden) {
    const T = tools(c, rnd), kind = SPECIAL[c.i + ',' + c.j];
    c.special = kind;
    const list = BLOCKS[kind](c, rnd, T, garden);
    c.buildings = list; T.sync(); T.later?.(); fill(T, c);
    return list;
}

// ---- low-rise blocks: the court behind the houses and the gaps in the street front.
export function lowCourts(c, rnd) {
    if (!c.court) return;
    const T = tools(c, rnd), [x0, x1, z0, z1] = c.court, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, kind = (c.i * 3 + c.j) % 3, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    T.sync();
    for (const y of c.yards) {
        const x = (y[0] + y[1]) / 2, z = (y[2] + y[3]) / 2, w = (y[1] - y[0]) / 2, d = (y[3] - y[2]) / 2;
        if (rnd() < 0.5) { T.flat(rect(...inset(y, 0.8)), 'tar'); const n = Math.floor((2 * w - 2) / 2.8); for (let k = 0; k < n; k++) if (rnd() < 0.8) T.car(x - w + 1 + (k + 0.5) * 2.8, z, 0); }
        else { T.flat(round(x, z, Math.min(w, d) - 2.5, 14), 'setts'); T.add('bed', x, z, { r: 1.4 }); for (const s of [-1, 1]) { T.put('bench', x + s * 2.6, z, -s * E); T.put('tree', x + s * (w - 2), z + d - 2.2, 0, 5); T.put('tree', x + s * (w - 2), z - d + 2.2, 0, 5); } }
    }
    if (kind === 0) { green(T, [x0 + 1, cx - 0.6, z0 + 1, z1 - 1], 'plots'); green(T, [cx + 0.6, x1 - 1, z0 + 1, z1 - 1], 'roses'); }
    else if (kind === 1) { T.flat(boxed(cx, cz + hz * 0.35, hx - 1, hz * 0.62), 'tar'); T.add('garages', cx, z1 - 4, { half: hx - 4, ry: Math.PI }); parking(T, x0 + 3, x1 - 3, cz - 1, 0, 0.7); for (let k = 0; k < 6; k++) T.put('tree', x0 + 4 + k * (2 * hx - 8) / 5, z0 + 4, 0, 5); T.add('bed', cx, z0 + 4.4, { r: 1.5 }); }
    else green(T, [x0 + 1, x1 - 1, z0 + 1, z1 - 1], 'play');
}

// ---- farms and cottages on open land: hedged plots, sheds or barns, a gravel drive to the road.
export function farms(c, rnd, ground, flatAt) {
    const T = { put: (kind, x, z, ry, size) => c.fixed.push([kind, x, z, ry, size]), add: (kind, x, z, o = {}) => { c.extras.push({ kind, x, z, ...o, lift: ground(x, z) - 0.16 }); } };
    for (const b of c.buildings) {
        const x = b.x, z = b.z, z0 = c.box[2] + 9, z1 = b.r[3] + 17, w = 13.2, ok = (px, pz) => flatAt(px, pz) && ground(px, pz) - b.lift < 0.7 && b.lift - ground(px, pz) < 0.7;
        // Hedge in pieces of 4.4 m so that it follows the land.
        const hedge = (px, pz, ry) => { if (ok(px, pz)) T.add('fence', px, pz, { style: 'hedge', hx: 2.25, h: 1.05, ry }); };
        for (let k = -2.5; k <= 2.5; k++) { if (Math.abs(k) > 1) hedge(x + k * 4.4, z0, 0); hedge(x + k * 4.4, z1, 0); }
        for (let q = z0 + 2.2; q < z1; q += 4.4) for (const s of [-1, 1]) hedge(x + s * w, q, E);
        c.tracks.push([x - 1.6, x + 1.6, c.box[2] + 2, b.r[2] - 0.4]);
        if (ok(x + 6, b.r[3] + 10)) T.add(rnd() < 0.5 ? 'barn' : 'shed', x + 6, b.r[3] + 10, { ry: Math.PI });
        for (const k of [-1, 0, 1]) if (ok(x - 6 + k * 2.4, b.r[3] + 9)) T.add('veg', x - 6 + k * 2.4, b.r[3] + 9, {});
        if (rnd() < 0.7) c.fixed.push([rnd() < 0.5 ? 'van' : 'car', x, b.r[2] - 4.5, rnd() < 0.5 ? 0 : Math.PI, 1]);
        for (const s of [-1, 1]) T.put('tree', x + s * 9, z0 + 3.5, 0, 5);
    }
}
