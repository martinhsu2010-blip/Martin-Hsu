// T-050 stage 1: the blocks of the Foundry Quarter as data: red-brick warehouses, lofts and mills of four to nine storeys
// wall to wall along the streets, cobbled service lanes with loading docks behind them. Pure and deterministic, on the
// cells of ../cbd/city.js (c.slab, c.extras, c.fixed, c.drives, ...). Geometry: works.js.
import { rect } from '../cbd/plan.js';
import { tier, raise, split, carve, rounded, area } from '../cbd/city.js';
import { T as TRADE } from '../shops.js';
import { L } from './paint.js';

export const GROUND = 5, PIER = 0.6;      // height of the ground floor; width of the solid ends of a wall
// ---- facades: [family, brick, trim, frames of the windows, cloth]
const SKIN = [['foundry-red', 0xb0553c, 0xdccab0, 0x25302e, 0x8c2f2a], ['ox-blood', 0x8a4236, 0xcbb79a, 0x3c5a50, 0x2f5a4c], ['tile-orange', 0xc9724a, 0xe8dcc4, 0x2b2f33, 0x27465f], ['peat-brown', 0x7d5544, 0xc8b394, 0x5a2f28, 0xb98a2e],
    ['straw-buff', 0xcfae80, 0x8d5a44, 0x2f4a45, 0x7a3a34], ['plum-dark', 0x70463f, 0xd2c2aa, 0xb9b4a6, 0x31597a], ['lime-white', 0xe2dccd, 0x9c4f3c, 0x2b2f33, 0x9c4a3c], ['rose-red', 0xbd7660, 0xeadfcb, 0x35404a, 0x2c6e49], ['soot-red', 0x94503f, 0x9d968a, 0x6b7a76, 0xc28f4c]];
// Which arch over which windows; what crowns the wall; what stands on the roof.
const ARCHES = ['top', 'all', 'none', 'giant', 'ground', 'top', 'none', 'round'], CORNICE = ['corbel', 'stone', 'dentil', 'stepped'], TOPS = ['tank', 'saw', 'monitor', 'attic', 'tank', 'gable', 'plant', 'saw'];

// The plan of each block: how its lots lie. lane: a lane from west to east; cross: from north to south; yard: buildings round a
// yard with one gate; mill: one long mill in the north and houses in the south.
const BLOCKS = { '-2,2': 'cross', '-1,2': 'mill', '0,2': 'lane', '1,2': 'yard', '-2,3': 'lane', '-1,3': 'yard', '0,3': 'cross', '0,4': 'lane', '0,5': 'mill', '-2,6': 'mill', '-1,6': 'cross', '-2,7': 'yard', '-2,8': 'lane', '-1,8': 'cross', '0,8': 'mill' };

// A lot with its corner on the crossing cut or rounded. k: 0 cut, 1 round.
function corner([x0, x1, z0, z1], sx, sz, r, round) {
    const P = rect(x0, x1, z0, z1), at = P.findIndex(p => p[0] === (sx < 0 ? x0 : x1) && p[1] === (sz < 0 ? z0 : z1)), n = 4, a = P[(at + 3) % 4], c = P[at], b = P[(at + 1) % 4], to = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l * r, (q[1] - p[1]) / l * r]; }, u = to(c, a), v = to(c, b), A = [c[0] + u[0], c[1] + u[1]], B = [c[0] + v[0], c[1] + v[1]], pts = [];
    if (!round) pts.push(A, B); else for (let k = 0; k <= n; k++) { const t = k / n * Math.PI / 2, s = 1 - Math.sin(t), q = 1 - Math.cos(t); pts.push([c[0] + u[0] * s + v[0] * q, c[1] + u[1] * s + v[1] * q]); }
    return [...P.slice(0, at), ...pts, ...P.slice(at + 1)];
}
export function block(c, rnd) {
    const [X0, X1, Z0, Z1] = c.slab, A = X0 + 4, B = X1 - 4, C = Z0 + 4, D = Z1 - 4, kind = BLOCKS[c.i + ',' + c.j], lots = [], n = k => Math.floor(rnd() * k), add = (r, front, o = {}) => lots.push({ r, front, ...o });
    c.holes = []; c.docks = [];
    if (kind === 'lane' || kind === 'cross') {
        // Two rows back to back on a lane; behind some lots a small yard for the lorries.
        const X = kind === 'lane', [a0, a1, b0, b1] = X ? [A, B, C, D] : [C, D, A, B], mid = (b0 + b1) / 2 + (rnd() - 0.5) * 9, w = 5.6, box = (a, b, p, q) => X ? [a, b, p, q] : [p, q, a, b];
        for (const s of [0, 1]) { const parts = split(rnd, a0, a1, 3 + n(2), 0, 0.7); parts.forEach(([a, b], k) => { const back = k && k < parts.length - 1 && rnd() < 0.6 ? 7 + rnd() * 5 : 0; add(s ? box(a, b, mid + w + back, b1) : box(a, b, b0, mid - w - back), X ? (s ? 0 : 2) : (s ? 1 : 3), { dock: X ? (s ? 2 : 0) : (s ? 3 : 1) }); if (back) c.holes.push([s ? box(a, b, mid + w, mid + w + back) : box(a, b, mid - w - back, mid - w), 'cobble', back]); }); }
        c.holes.push([X ? [X0 + 0.32, X1 - 0.32, mid - w, mid + w] : [mid - w, mid + w, Z0 + 0.32, Z1 - 0.32], 'cobble']);
        c.lane = { X, at: mid, w }; c.drives.push(X ? [X0 - 1, X0 + 6, mid - 4, mid + 4] : [mid - 4, mid + 4, Z0 - 1, Z0 + 6], X ? [X1 - 6, X1 + 1, mid - 4, mid + 4] : [mid - 4, mid + 4, Z1 - 6, Z1 + 1]);
    } else if (kind === 'mill') {
        const deep = 33 + rnd() * 4, lane = C + deep, w = 11.5;
        const at = A + 22 + rnd() * 8; add([A, at, C, lane], 2, { dock: 0 }); add([at, B, C, lane], 2, { dock: 0, mill: true });
        split(rnd, A, B, 3, 0, 0.6).forEach(([a, b], k) => { const back = k === 1 ? 6 + rnd() * 5 : 0; add([a, b, lane + w + back, D], 0, { dock: 2 }); if (back) c.holes.push([[a, b, lane + w, lane + w + back], 'cobble', back]); });
        c.holes.push([[X0 + 0.32, X1 - 0.32, lane, lane + w], 'cobble']); c.lane = { X: true, at: lane + w / 2, w: w / 2 };
        c.drives.push([X0 - 1, X0 + 6, lane + 2, lane + w - 2], [X1 - 6, X1 + 1, lane + 2, lane + w - 2]);
    } else {
        // Buildings round a yard; the gate is in the south street.
        const dn = 21 + rnd() * 4, ds = 19 + rnd() * 4, dw = 20 + rnd() * 3, gate = A + 30 + rnd() * 24, g = 9;
        split(rnd, A, B, 3, 0, 0.6).forEach(([a, b]) => add([a, b, C, C + dn], 2, { dock: 0 }));
        add([A, gate, D - ds, D], 0, { dock: 2 }); add([gate + g, B, D - ds, D], 0, { dock: 2 });
        const m = C + dn + (D - ds - C - dn) * (0.42 + 0.16 * rnd());
        add([A, A + dw, C + dn, m], 3, { dock: 1 }); add([A, A + dw + 3, m, D - ds], 3, { dock: 1 }); add([B - dw, B, C + dn, D - ds], 1, { dock: 3 });
        c.holes.push([[A + dw, B - dw, C + dn, m], 'cobble'], [[A + dw + 3, B - dw, m, D - ds], 'cobble'], [[gate, gate + g, D - ds, Z1 - 0.32], 'cobble']);
        c.yard = [A + dw + 3, B - dw, C + dn, D - ds]; c.gate = gate + g / 2; c.drives.push([gate, gate + g, Z1 - 6, Z1 + 1]);
    }
    // Nobody looks like his neighbour: skins, heights, arches and roofs go round in steps of their own.
    const s0 = n(SKIN.length), a0 = n(8), t0 = n(8); let last = 0;
    return lots.map((o, k) => {
        const [x0, x1, z0, z1] = o.r, sx = x0 < A + 0.1 ? -1 : x1 > B - 0.1 ? 1 : 0, sz = z0 < C + 0.1 ? -1 : z1 > D - 0.1 ? 1 : 0, atCorner = sx && sz, skin = SKIN[(s0 + k * 2) % SKIN.length];
        let floors = (o.mill ? 6 : 3 + n(6)) + (atCorner ? 1 : 0); if (Math.abs(floors - last) < 1) floors += floors > 6 ? -2 : 2; floors = Math.min(8, floors); last = floors;      // above the ground floor: 4 to 9 storeys
        const fh = 3.7 + 0.15 * n(4), y = GROUND + floors * fh, style = atCorner ? ['cut', 'tower', 'round', 'cut'][(k + c.id) % 4] : '', w = Math.min(x1 - x0, z1 - z0);
        const poly = style === 'cut' ? corner(o.r, sx, sz, 5.2, false) : style === 'round' ? corner(o.r, sx, sz, 8.5, true) : rect(...o.r), tiers = [tier(0, y, poly)];
        let top = o.mill ? 'saw' : TOPS[(t0 + k * 3) % 8]; if (atCorner && top === 'gable') top = 'tank'; if (style === 'tower') { const q = 8.4; tiers.push(tier(y, y + 7.4, rect(sx < 0 ? x0 : x1 - q, sx < 0 ? x0 + q : x1, sz < 0 ? z0 : z1 - q, sz < 0 ? z0 + q : z1))); if (top !== 'tank') top = 'plant'; }
        return raise({ id: '', type: 'works', use: 'office', wall: [L.BRICKS, skin[1]], trim: skin[2], steel: skin[3], awn: skin[4], family: skin[0], floors, fh, front: o.front, dock: o.dock, mill: !!o.mill, sign: 0, shop: 0, bay: 0, corner: 0, style, sx, sz,
            mod: 3.7 + 0.35 * n(5), arch: ARCHES[(a0 + k * 3) % 8], cornice: CORNICE[(a0 + k) % 4], top: w < 13 ? 'tank' : top, tank: false, pw: 0.7 + 0.12 * n(5), name: k % 3 === 0 || o.mill }, tiers);
    });
}
// After cbd/plan.js finish(): windows as wide as this house has them; which walls look to a street, which have docks.
export function fit(c) {
    if (!c.buildings.length) return; const [X0, X1, Z0, Z1] = c.slab;
    for (const b of c.buildings) b.tiers.forEach((t, ti) => t.runs.forEach(r => {
        const x = (r.a[0] + r.b[0]) / 2, z = (r.a[1] + r.b[1]) / 2; r.bays = r.len < 2.6 ? 0 : Math.max(1, Math.round((r.len - 2 * PIER) / b.mod)); r.pier = r.bays ? Math.min(PIER, r.len * 0.1) : 0; r.mod = r.bays ? (r.len - 2 * r.pier) / r.bays : 1;
        r.street = Math.min(x - X0, X1 - x, z - Z0, Z1 - z) < 5.5; r.quiet = !ti && !r.street; r.dock = !ti && !r.hidden && !r.street && r.side === b.dock;
    }));
}
// The door: in the cut or round corner, else in the middle of the front.
export function entranceOf(b) {
    const all = b.tiers[0].runs, turn = all.filter(q => q.side === -1), r = turn.length ? turn[turn.length >> 1] : all.find(q => q.side === b.front && q.street) || all.find(q => q.street) || all[0], mid = r.bays >> 1, t = r.pier + (mid + 0.5) * r.mod;
    return { building: b.index, x: r.a[0] + r.u[0] * t, z: r.a[1] + r.u[1] * t, n: r.n, u: r.u, ry: r.ry, bay: mid, wide: false };
}
// ---- names. The signs are painted in paint.js; the first twelve belong to shops, the others to whole buildings.
const KIND = [TRADE.bar, TRADE.cafe, TRADE.gallery, TRADE.restaurant, TRADE.deli, TRADE.bar, TRADE.records, TRADE.books, TRADE.cafe, TRADE.gym, TRADE.gallery], OF = { [TRADE.bar]: [0, 1], [TRADE.cafe]: [2, 3], [TRADE.gallery]: [4, 5, 11], [TRADE.deli]: [6], [TRADE.restaurant]: [7], [TRADE.books]: [8], [TRADE.records]: [9], [TRADE.gym]: [10] };
export function name(c) {
    let k = c.id * 5, used = [];
    for (const b of c.buildings) {
        b.sign = 12 + (b.index * 7 + c.id) % 4;
        for (const r of b.tiers[0].runs) if (r.shops) { let from = 0; const list = []; while (from < r.bays) { let w = Math.min(r.bays - from, 2 + (k % 2)); if (r.bays - from - w === 1) w++; const trade = KIND[k % KIND.length], names = OF[trade], variant = k % 3; let sign = names[k % names.length]; if (used.includes(sign)) sign = names.find(q => !used.includes(q)) ?? -1; if (sign >= 0) { used.push(sign); if (used.length > 5) used.shift(); } list.push({ from, n: w, trade, variant, sign, code: w + 8 * variant }); from += w; k++; } r.shops = list; }
    }
}
// ---- the ground: pavement along the streets, setts in lanes and yards; and what stands there.
export function lay(c) {
    const put = (polys, m) => { for (const p of polys) if (p.length > 2 && area(p) > 0.02) c.decks.push({ poly: p, m }); };
    let rest = [rounded(c.outlines[0], c.radius, 0.32)]; for (const [r, m] of c.holes) { const p = rect(...r); put([p], m); rest = carve(rest, p); } put(rest, 'pave');
}
export function yards(c, rnd) {
    const add = (kind, x, z, o = {}) => c.extras.push({ kind, x, z, ...o }), free = (x, z, m) => !c.buildings.some(b => x > b.r[0] - m && x < b.r[1] + m && z > b.r[2] - m && z < b.r[3] + m);
    // Platforms before the dock doors.
    for (const b of c.buildings) for (const r of b.tiers[0].runs) if (r.dock && r.bays > 1) { r.from = r.bays > 5 ? 1 : 0; r.to = Math.min(r.bays, r.from + 5); const hx = (r.to - r.from) * r.mod / 2, s = r.pier + (r.from + r.to) / 2 * r.mod; add('dock', r.a[0] + r.u[0] * s + r.n[0] * 1.05, r.a[1] + r.u[1] * s + r.n[1] * 1.05, { ry: r.ry, half: hx, hx: hx + 1.4, hz: 1.2, hex: b.wall[1] }); }
    const E = Math.PI / 2;
    if (c.yard) {
        const [x0, x1, z0, z1] = c.yard, cx = (x0 + x1) / 2;
        add('stack', x0 + 5, z0 + 6, { r1: 3, h1: 38, h: 34 + rnd() * 5, far: null }); for (const k of [0, 1, 2]) add('vat', x1 - 5.5, z0 + 6.5 + k * 5.6, { r1: 3, h1: 13, h: 9 + (k % 2) * 1.6 });
        for (let k = 0; k < 7; k++) { const x = x0 + 5 + k * 4.2; if (x < x1 - 4 && Math.abs(x - c.gate) > 5) c.fixed.push([k % 3 ? 'van' : 'car', x, z1 - 8.5, 0, 1]); }      // the way in stays free
        for (let k = 0; k < 5; k++) { const x = x0 + 4 + rnd() * 6, z = z0 + 15 + k * 3.6; if (z < z1 - 5) add(k % 2 ? 'casks' : 'crates', x, z, { ry: rnd() * 0.5, seed: k }); }
        c.fixed.push(['lamp', cx, z0 + 2.4, 0, 1], ['lamp', x0 + 3, z1 - 3.4, E, 1]);
    }
    for (const [r, , back] of c.holes) if (back) { const x = (r[0] + r[1]) / 2, z = (r[2] + r[3]) / 2, wide = r[1] - r[0] > r[3] - r[2], w = Math.max(r[1] - r[0], r[3] - r[2]); for (const s of [-0.4, 0.4]) { const p = wide ? [x + s * w, z] : [x, z + s * w]; add(s < 0 ? 'crates' : 'casks', ...p, { ry: rnd(), seed: 3 }); } }
    if (c.lane) { const { X, at, w } = c.lane, [a, b] = X ? [c.slab[0], c.slab[1]] : [c.slab[2], c.slab[3]]; for (let t = a + 17, k = 0; t < b - 14; t += 22, k++) { const o = (k % 2 ? 1 : -1) * (w - 3.2), p = X ? [t + 6, at + o] : [at + o, t + 6]; if (k % 2 && free(...p, 2.4) && !c.extras.some(e => e.kind === 'dock' && Math.hypot(e.x - p[0], e.z - p[1]) < e.hx + 3.5)) c.fixed.push(['van', ...p, X ? E : 0, 1]); } }
}

