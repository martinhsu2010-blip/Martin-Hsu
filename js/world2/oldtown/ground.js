// T-032 L3b-2: carriageways with kerbs, pavements, setts, squares and the lawns of the park, cut out of a grid so
// that no two surfaces lie on one another. Everything follows ground() of land.js; pieces are split where it bends.
import { STREETS, SQ, EDGE, QUAY, APRONS, KERB, ground, inside, quad, spans, south, onRoad, lineGap, TOWN, JOINS } from './land.js';
import { TOP, RIVER2S } from '../river/plan.js';
import { tile } from './mesh.js';
import { L } from './paint.js';
import { clip, area, contains, overlap, inset, inradius, planCity } from './plan.js';
import { PARK } from './place.js';

const TAU = Math.PI * 2, disc = (c, r, n) => Array.from({ length: n }, (_, k) => [c.x + r * Math.cos(k / n * TAU), c.z + r * Math.sin(k / n * TAU), 0]);
// ---- sectors: the city in squares that are built, shown and dropped together
export const SECT = TOWN ? TOWN.sect : { nx: 4, nz: 3, x0: EDGE.west, z0: 560, w: (EDGE.east - EDGE.west) / 4, d: (EDGE.south - 560) / 3 };
// Carriageways that are laid: those of the plan, then those that were opened later.
const laid = () => JOINS.length ? STREETS.concat(JOINS) : STREETS;
export const sectorOf = (x, z) => Math.max(0, Math.min(SECT.nx - 1, Math.floor((x - SECT.x0) / SECT.w))) + SECT.nx * Math.max(0, Math.min(SECT.nz - 1, Math.floor((z - SECT.z0) / SECT.d)));
export const sectorBox = i => { const x = SECT.x0 + (i % SECT.nx) * SECT.w, z = SECT.z0 + Math.floor(i / SECT.nx) * SECT.d; return [x, x + SECT.w, z, z + SECT.d]; };

const STUFF = {
    slabs: tile(L.SLABS, 0xd6cebf, 32), setts: tile(L.SETTS, 0xd8cdb8, 34), warm: tile(L.SETTS, 0xecd8b4, 40), pale: tile(L.SLABS, 0xe6dcc6, 40), dark: tile(L.SETTS, 0xb4aa9b, 34),
    lawn: tile(L.GRASS, 0xf0d8c4, 50), lawn2: tile(L.GRASS, 0xdccbb0, 50), gravel: tile(L.SLABS, 0xeedfbd, 56), yard: tile(L.SETTS, 0xdccbb0, 30), kerb: tile(L.ASHLAR, 0xd6cfc2, 30)
};
// What lies where, the first that fits. Convex outlines, clockwise.
let zones = null;
function table() {
    if (zones) return zones;
    const list = [], bins = new Map(), add = (P, m, rank) => { const p = area(P) < 0 ? P.slice().reverse() : P; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } const o = { P: p, m, rank, box: [x0, x1, z0, z1] }; list.push(o); };
    laid().forEach((s, r) => { for (let i = 0; i < spans(s); i++) { const b = TOWN && TOWN.bridged(s, i); if (b) { if (b.shut(s, i)) add(quad(s, i, 0, b.wide), null, 0); continue; } add(quad(s, i), null, 0); } void r; });
    const rs = SQ.river, c = SQ.circus, p = SQ.park, city = planCity();
    if (TOWN) TOWN.zones(add, disc); else {
    // River square: rings of light and dark round the column, beams of stone out to the arcades.
    for (const [r, m, n] of [[8.5, 'dark', 20], [20, 'pale', 24], [22, 'dark', 28], [48, 'warm', 36], [50.5, 'pale', 36], [73, 'slabs', 48]]) add(disc({ x: rs.x, z: 637 }, r, n), m, 1);
    for (const [r, m, n] of [[10.5, 'pale', 20], [16.2, 'lawn', 24], [SQ.circus.r - 22, 'gravel', 32]]) add(disc(c, r, n), m, 1);
    // The park: fountain place, cross of walks, ring walk between lawns, the round pavement.
    const V = PARK, x = p.x, z = p.z, far = V.lawn; add(disc(p, V.plaza, 32), 'gravel', 1);
    add([[x - far, z - V.cross, 0], [x + far, z - V.cross, 0], [x + far, z + V.cross, 0], [x - far, z + V.cross, 0]], 'gravel', 1); add([[x - V.cross, z - far, 0], [x + V.cross, z - far, 0], [x + V.cross, z + far, 0], [x - V.cross, z + far, 0]], 'gravel', 1);
    add(disc(p, V.ring - V.half, 40), 'lawn', 1); add(disc(p, V.ring + V.half, 40), 'gravel', 1); add(disc(p, V.lawn, 48), 'lawn2', 1);
    for (const q of ['church', 'market', 'west', 'east']) { add(disc(SQ[q], SQ[q].r * 0.52, 20), 'warm', 2); add(disc(SQ[q], SQ[q].r * 0.58, 20), 'dark', 2); add(disc(SQ[q], SQ[q].r - 0.5, 24), 'pale', 2); }
    add(disc(SQ.crescent, 27, 24), 'lawn', 2); add(disc(SQ.crescent, 30.5, 28), 'gravel', 2);
    add(disc(SQ.dome, 36, 28), 'pale', 2); for (const [a, b] of [[54, 'lawn'], [60, 'gravel'], [96, 'lawn2'], [102, 'gravel']]) add(disc(SQ.dome, a, 36), b, 2);
    }
    for (const g of city.gardens) if (inradius(g.poly) > 2.6) add(g.poly, 'lawn', 2);
    for (const y of city.yards) add(y.core, y.kind === 'court' ? 'lawn' : 'yard', 2);
    for (const s of STREETS) if (s.kind !== 'lane' && !s.soft) for (let i = 0; i < spans(s); i++) if (!TOWN || !TOWN.bridged(s, i)) add(quad(s, i, 0, s.b), 'slabs', 3);
    list.sort((a, b) => a.rank - b.rank);
    list.forEach((o, i) => { o.order = i; for (let a = Math.floor(o.box[0] / 32); a <= o.box[1] / 32; a++) for (let b = Math.floor(o.box[2] / 32); b <= o.box[3] / 32; b++) { const k = a * 4096 + b; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o); } });
    // Blocks that are built over completely: nothing under them.
    const solid = city.blocks.filter(b => !b.open && b.kind !== 'split' && b.kind !== 'arcade').map(b => ({ P: inset(b.poly, 2.6), x: b.x, z: b.z })).filter(b => b.P);
    return zones = { bins, solid };
}
export const forgetGround = () => { zones = null; };
export { STUFF, split, lay };
const near = (z, box) => { const seen = new Set(), out = []; for (let a = Math.floor(box[0] / 32); a <= box[1] / 32; a++) for (let b = Math.floor(box[2] / 32); b <= box[3] / 32; b++) for (const o of z.bins.get(a * 4096 + b) || []) if (!seen.has(o)) { seen.add(o); if (o.box[0] < box[1] && o.box[1] > box[0] && o.box[2] < box[3] && o.box[3] > box[2]) out.push(o); } return out.sort((p, q) => p.order - q.order); };
// P without Q: convex pieces outside to out, returns the part inside.
function split(P, Q, out) {
    const n = Q.length;
    for (let i = 0; i < n && P.length > 2; i++) {
        const a = Q[i], b = Q[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue;
        const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, c = nx * a[0] + nz * a[1];
        let lo = Infinity; for (const p of P) lo = Math.min(lo, p[0] * nx + p[1] * nz - c); if (lo > -1e-4) continue;
        const o = clip(P, -nx, -nz, -c, 0); if (o.length > 2 && Math.abs(area(o)) > 0.004) out.push(o);
        P = clip(P, nx, nz, c, 0);
    }
    return P.length > 2 && Math.abs(area(P)) > 0.004 ? P : null;
}
const level = TOWN ? TOWN.base : ground;               // under a bridge the land goes on
const bent = (x0, x1, z0, z1) => { const a = level(x0, z0), b = level(x1, z0), c = level(x1, z1), d = level(x0, z1); return Math.max(Math.abs(level((x0 + x1) / 2, (z0 + z1) / 2) - (a + b + c + d) / 4), Math.abs(level((x0 + x1) / 2, z0) - (a + b) / 2), Math.abs(level(x1, (z0 + z1) / 2) - (b + c) / 2), Math.abs(level((x0 + x1) / 2, z1) - (c + d) / 2), Math.abs(level(x0, (z0 + z1) / 2) - (a + d) / 2)); };
const lay = (g, P, m) => { const V = P.map(p => [p[0], level(p[0], p[1]), p[1]]); for (let k = 1; k < V.length - 1; k++) g.facet(V[0], V[k + 1], V[k], m); };

// ---- one sector in full
export function* buildGround(g, id) {
    const z = table(), [X0, X1, Z0, Z1] = sectorBox(id), S = 16;
    const cell = (x0, x1, z0, z1) => {
        if (TOWN ? !TOWN.lies(x0, x1, z0, z1) : Math.min(...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => -inside(p[0], p[1]))) > 0) return;
        if (x1 - x0 > (TOWN ? 1.5 : 3) && (TOWN ? TOWN.finer(x0, x1, z0, z1, bent) : bent(x0, x1, z0, z1) > 0.03)) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; cell(x0, mx, z0, mz); cell(mx, x1, z0, mz); cell(x0, mx, mz, z1); cell(mx, x1, mz, z1); return; }
        let P = [[x0, z0, 0], [x1, z0, 0], [x1, z1, 0], [x0, z1, 0]];
        // Cut at the outline of the town.
        if (TOWN) { P = TOWN.trim(P, clip); if (P.length < 3) return; }
        else if (z0 < 640) { const mx = (x0 + x1) / 2, s = (south(mx + 2) - south(mx - 2)) / 4, l = Math.hypot(1, s); P = clip(P, -s / l, 1 / l, (south(mx) + QUAY.from - s * mx) / l, 0); if (P.length < 3) return; }
        for (const b of z.solid) if (Math.abs(b.x - x0) < 60 && Math.abs(b.z - z0) < 60 && P.every(p => contains(b.P, p[0], p[1]))) return;
        let rest = [P];
        for (const o of near(z, [x0, x1, z0, z1])) { const next = []; for (const p of rest) { if (!overlap(p, o.P, 1e-3)) { next.push(p); continue; } const q = split(p, o.P, next); if (q && o.m) lay(g, q, STUFF[o.m] || o.m); } rest = next; if (!rest.length) return; }
        for (const p of rest) lay(g, p, TOWN ? TOWN.floor(p, STUFF) : STUFF.setts);
    };
    let n = 0;
    for (let x = X0; x < X1 - 0.01; x += S) for (let zz = Z0; zz < Z1 - 0.01; zz += S) { cell(x, Math.min(X1, x + S), zz, Math.min(Z1, zz + S)); if (++n % 12 === 0) yield; }
    // Carriageways: a street gives way to those before it in the list where they meet; its kerbs stop there.
    const roads = laid();
    for (let r = 0; r < roads.length; r++) {
        const s = roads[r];
        for (let i = 0; i < spans(s); i++) {
            const Q = quad(s, i), mx = (Q[0][0] + Q[2][0]) / 2, mz = (Q[0][1] + Q[2][1]) / 2; if (sectorOf(mx, mz) !== id) continue;
            carriageway(g, s, i, Q, r);
        }
        if (r % 4 === 3) yield;
    }
    yield* seal(g);
    if (TOWN) TOWN.edge(g, id, sectorOf, STUFF); else edge(g, id);
    aprons(g, id);
}
// Where the land bends, a corner of one piece lies some millimetres above or below the side of the piece next to it:
// one saw the grass under the town through that gap as a line of dots. The gap is closed by the upright sliver between
// the side and the corner, lit and tiled as the paving round it.
function* seal(g) {
    const n = g.n, at = new Map(), cell = 4, key = (i, j) => i * 65536 + j, p = i => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], flat = i => g.nor[i * 4 + 1] > 90;
    for (let i = 0; i < g.count; i++) { if (i % 2500 === 2499) yield; if (!flat(i)) continue; const v = p(i), k = key(Math.floor(v[0] / cell), Math.floor(v[2] / cell)); let l = at.get(k); if (!l) at.set(k, l = []); if (!l.some(q => Math.abs(q[0] - v[0]) + Math.abs(q[1] - v[1]) + Math.abs(q[2] - v[2]) < 2e-3)) l.push(v); }
    yield;
    for (let t = 0; t < n; t += 3) {
        if (t && t % 900 === 0) yield;
        if (!flat(g.i[t])) continue;
        for (let e = 0; e < 3; e++) {
            const ia = g.i[t + e], ib = g.i[t + (e + 1) % 3], a = p(ia), b = p(ib), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); if (l < 0.3) continue;
            const on = [], x0 = Math.floor((Math.min(a[0], b[0]) - 0.01) / cell), x1 = Math.floor((Math.max(a[0], b[0]) + 0.01) / cell), z0 = Math.floor((Math.min(a[2], b[2]) - 0.01) / cell), z1 = Math.floor((Math.max(a[2], b[2]) + 0.01) / cell);
            for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) for (const v of at.get(key(i, j)) || []) { const u = ((v[0] - a[0]) * dx + (v[2] - a[2]) * dz) / l; if (u < 0.02 || u > l - 0.02 || Math.abs((v[0] - a[0]) * dz - (v[2] - a[2]) * dx) > 0.005 * l) continue; const up = v[1] - a[1] - (b[1] - a[1]) * u / l; if (Math.abs(up) < (TOWN ? 0.2 : 0.045)) on.push([u / l, up, v]); }
            if (!on.some(o => Math.abs(o[1]) > 0.0015)) continue;
            on.sort((q, r) => q[0] - r[0]);
            const m = { l: g.mat[ia * 4], k: g.mat[ia * 4 + 1], t: g.mat[ia * 4 + 2], p: g.mat[ia * 4 + 3], c: [0, 1, 2].map(k => g.col[ia * 4 + k] / 255) }, uv = f => [0, 1].map(k => g.tex[ia * 2 + k] + (g.tex[ib * 2 + k] - g.tex[ia * 2 + k]) * f), c = p(g.i[t + (e + 2) % 3]), s = (c[0] - a[0]) * -dz + (c[2] - a[2]) * dx > 0 ? 1 / l : -1 / l, into = [-dz * s, dx * s];
            for (let k = 0, q = a, fq = 0; k <= on.length; k++) {
                // The sliver from a over this corner to the next; it faces the lower side.
                if (k === 0) { q = on[0][2]; fq = on[0][0]; continue; }
                const [r, fr] = k === on.length ? [b, 1] : [on[k][2], on[k][0]], up = on[k - 1][1] || on[Math.min(k, on.length - 1)][1], w = up > 0 ? 0.3 : -0.3, N = [into[0] * w, 0.954, into[1] * w], first = g.count, ux = r[0] - a[0], uy = r[1] - a[1], uz = r[2] - a[2], wx = q[0] - a[0], wy = q[1] - a[1], wz = q[2] - a[2], turn = (uy * wz - uz * wy) * N[0] + (ux * wy - uy * wx) * N[2], V = turn > 0 ? [[a, 0], [r, fr], [q, fq]] : [[a, 0], [q, fq], [r, fr]];
                if (Math.abs(turn) < 1e-5) { q = r; fq = fr; continue; }
                for (const [v, f] of V) g.vertex(v, ...N, ...uv(f), m); for (const o of [0, 1, 2]) g.index(first + o);
                q = r; fq = fr;
            }
        }
    }
}
const rivals = new Map();
function carriageway(g, s, i, Q, r) {
    const a = s.line[i], b = s.line[(i + 1) % s.line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], lane = s.kind === 'lane';
    const m = { l: lane ? 4 : s.kind === 'ring' || s.id === 'crescent' || s.id === 'arc' ? 0.0 : 1, k: 7, t: 0, p: Math.round(s.h * 10), c: lane ? STUFF.dark.c : [1, 1, 1] }, zebra = { ...m, l: 2, c: [1, 1, 1] };
    const N = Math.max(1, Math.ceil(l / 6)), uv = p => { const d = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]; return [-(p[0] - a[0]) * u[1] + (p[1] - a[1]) * u[0], s.s[i] + d]; };
    if (!rivals.has(s)) rivals.set(s, laid().slice(0, laid().indexOf(s)).filter(o => o.line.some(p => lineGap(s, p[0], p[1]) < 40) || s.line.some(p => lineGap(o, p[0], p[1]) < 22)));
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0], put = (P, mat) => { const V = P.map(p => [p[0], ground(p[0], p[1]) - KERB, p[1]]), T = P.map(uv); for (let k = 1; k < V.length - 1; k++) g.facet(V[0], V[k + 1], V[k], mat, T[0], T[k + 1], T[k]); };
    void r;
    for (let k = 0; k < N; k++) for (const side of [0, 1]) {
        const L0 = mix(Q[0], Q[1], k / N), L1 = mix(Q[0], Q[1], (k + 1) / N), R0 = mix(Q[3], Q[2], k / N), R1 = mix(Q[3], Q[2], (k + 1) / N), M0 = mix(L0, R0, 0.5), M1 = mix(L1, R1, 0.5);
        let P = side ? [M0, M1, L1, L0] : [R0, R1, M1, M0]; if (area(P) < 0) P.reverse();
        let rest = [P]; for (const o of rivals.get(s)) for (let q = 0; q < spans(o) && rest.length; q++) { const p0 = o.line[q]; if (Math.abs(p0[0] - M0[0]) > 30 || Math.abs(p0[1] - M0[1]) > 30) continue; const T = quad(o, q), W = area(T) < 0 ? T.slice().reverse() : T, next = []; for (const p of rest) { if (!overlap(p, W, 1e-3)) next.push(p); else split(p, W, next); } rest = next; }
        const walk = !lane && s.id !== 'quay' && !s.loop && !s.plain && [s.s[i] + (k + 0.5) / N * l, s.length - s.s[i] - (k + 0.5) / N * l].some((d, e) => s.join[e] && d > 12.5 && d < 12.5 + l / N);
        for (const p of rest) put(p, walk ? zebra : m);
        // The kerb: its face, seen from the road.
        const [e, f] = side ? [L0, L1] : [R0, R1], mid = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2], c = [(M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2], o = Math.hypot(mid[0] - c[0], mid[1] - c[1]);
        const dx = (mid[0] - c[0]) / o, dz = (mid[1] - c[1]) / o; if (onRoad(mid[0] + dx * 0.05, mid[1] + dz * 0.05)) continue;
        const V = (p, d) => [p[0], ground(p[0], p[1]) + d, p[1]], [p, q] = (f[1] - e[1]) * dx - (f[0] - e[0]) * dz > 0 ? [e, f] : [f, e]; g.panel(V(p, -KERB), V(q, -KERB), V(q, 0), V(p, 0), STUFF.kerb);
    }
}
// The outline of the town goes down into the land.
function edge(g, id) {
    const P = []; for (let x = EDGE.west; x < EDGE.east; x += 12) P.push([x, south(x) + QUAY.from]); P.push([EDGE.east, south(EDGE.east) + QUAY.from]);
    for (let z = 640; z < EDGE.south; z += 14) P.push([EDGE.east, z]); for (let x = EDGE.east; x > EDGE.west; x -= 14) P.push([x, EDGE.south]); for (let z = EDGE.south; z > 625; z -= 14) P.push([EDGE.west, z]);
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], h = p => ground(p[0], p[1]) - (onRoad(p[0], p[1]) ? KERB : 0); if (sectorOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) !== id) continue; g.panel([b[0], h(b) - 1.4, b[1]], [a[0], h(a) - 1.4, a[1]], [a[0], h(a), a[1]], [b[0], h(b), b[1]], STUFF.kerb); }
}
// Paved places behind the river walk.
function aprons(g, id) {
    for (const [x0, x1] of APRONS) {
        const n = Math.ceil((x1 - x0) / 10), at = (k, back) => { const x = x0 + (x1 - x0) * k / n; return [x, south(x) + back]; }, lo = RIVER2S.walk - 0.4;
        for (let k = 0; k < n; k++) { const m = at(k + 0.5, 20); if (sectorOf(...m) !== id) continue; const a = at(k, lo), b = at(k + 1, lo), c = at(k + 1, QUAY.from), d = at(k, QUAY.from), V = (p, y = TOP + 0.004) => [p[0], y, p[1]]; g.panel(V(d), V(c), V(b), V(a), STUFF.pale); g.panel(V(b, TOP - 1.2), V(a, TOP - 1.2), V(a), V(b), STUFF.kerb); if (k === 0) g.panel(V(a, TOP - 1.2), V(d, TOP - 1.2), V(d), V(a), STUFF.kerb); if (k === n - 1) g.panel(V(c, TOP - 1.2), V(b, TOP - 1.2), V(b), V(c), STUFF.kerb); }
    }
}
// ---- the same from far away: a sheet with the streets half a metre above it
export function farGround(g, id) {
    const [X0, X1, Z0, Z1] = sectorBox(id), pave = tile(L.SETTS, 0xd2c7b2, 80), road = tile(L.ASPHALT, 0xffffff, 60), low = 0.55;
    if (TOWN) TOWN.sheet(g, sectorBox(id), STUFF); else for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const x0 = X0 + (X1 - X0) * i / 6, x1 = X0 + (X1 - X0) * (i + 1) / 6, z = (x, k) => Math.max(south(x) + QUAY.from, Z0 + (Z1 - Z0) * (j + k) / 7), V = (x, w) => [x, ground(x, w) - low, w]; g.panel(V(x0, z(x0, 1)), V(x1, z(x1, 1)), V(x1, z(x1, 0)), V(x0, z(x0, 0)), pave); }
    for (const s of laid()) for (let i = 0; i < spans(s); i++) { const Q = quad(s, i, 0, s.h); if (sectorOf((Q[0][0] + Q[2][0]) / 2, (Q[0][1] + Q[2][1]) / 2) !== id) continue; const V = p => [p[0], ground(p[0], p[1]) - KERB, p[1]]; if (area(Q) < 0) Q.reverse(); g.panel(V(Q[3]), V(Q[2]), V(Q[1]), V(Q[0]), s.kind === 'lane' ? STUFF.dark : road); }
    if (TOWN) return;
    const p = SQ.park; if (sectorOf(p.x, p.z) === id) g.plate(disc(p, PARK.lawn, 24), (x, z) => ground(x, z) - 0.3, STUFF.lawn2);
    const d = SQ.dome; if (sectorOf(d.x, d.z) === id) for (let k = 0; k < 24; k++) { const P = r => [d.x + r * Math.cos(k / 24 * TAU), d.z + r * Math.sin(k / 24 * TAU)], Q = r => [d.x + r * Math.cos((k + 1) / 24 * TAU), d.z + r * Math.sin((k + 1) / 24 * TAU)], V = (q, y = 0) => [q[0], ground(q[0], q[1]) - 0.2 + y, q[1]]; for (const [a, b] of [[100, 75], [75, 50], [50, 1]]) g.panel(V(P(a)), V(P(b)), V(Q(b)), V(Q(a)), STUFF.lawn2); }
}
