// T-037: plans the cliff town (?resort=1) and writes js/world2/resort/data.js.
//   node tools/world2/resort_plan.mjs [--dump plan.json]
// Deterministic: the same sources give the same bytes. Streets, squares, ground, houses, landmarks, walls and boats are
// placed here, once, so that the game only unpacks numbers; tools/world2/resort_check.mjs measures the result.
import fs from 'node:fs';
import { heightFn } from '../../js/world2/terrain.js';
import { createNet, along } from '../../js/world2/resort/net.js';
import { toText, packStreets, unpackStreets, packHouses, unpackHouses } from '../../js/world2/resort/codec.js';
import { TYPES, WALLS, TRADES, SERVES, FLOOR, GROUND } from '../../js/world2/resort/types.js';
import { T as TRADE, pickTrades } from '../../js/world2/shops.js';
import { ZONE, encode, decode, createGround, hills } from '../../js/world2/resort/ground.js';
import { HARB, authored, contours, links, smooth, solve, proj, random, GRADE } from './resort_net.mjs';

const dump = process.argv.includes('--dump') ? process.argv[process.argv.indexOf('--dump') + 1] : null, log = (...a) => console.log(...a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// ---- streets: joined, sampled, graded
const len = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); return l; };
const { streets: roads, squares } = authored(), streets = [];
function join(list) {
    for (const s of list) for (const end of ['a', 'b']) {
        if ((s.turn || '').includes(end) || s.n === 'coastN' && end === 'a' || s.n === 'coastS' && end === 'b') continue;
        const at = end === 'a' ? 0 : s.c.length - 1, p = s.c[at]; let best = { d: Infinity };
        for (const o of streets) { if (o === s || o.k === 'mole' || o.k === 'pier' || o.k === 'step' && s.k !== 'step') continue; const q = proj(o.p, p[0], p[1]); if (q.d < best.d) best = q; }
        if (squares.some(q => Math.hypot(p[0] - q.x, p[1] - q.z) < q.r * 0.8)) continue;
        if (best.d > 16) { log('loose end', s.n, end, p, best.d.toFixed(1)); continue; }
        s.c[at] = [best.x, best.z, p[2]];
    }
    for (const s of list) s.p = smooth(s.c, 3);
}
const enter = list => { for (const s of list) { s.p = smooth(s.c, 3); streets.push(s); } join(list); };
enter(roads);
let solved = solve(streets, squares);
log('drivable solved', solved);
for (const s of streets) s.fix = true;
enter(contours()); solved = solve(streets, squares, 1500);
for (const s of streets) s.fix = true;
// Links: the far end slides along its street until the flight fits.
{
    const rnd = random(5), out = [], lane = createNet(streets, squares);
    const on = (p, not) => { let best = { d: Infinity }; for (const o of streets) { if (o === not || o.k === 'mole' || o.k === 'pier') continue; const q = proj(o.p, p[0], p[1]); if (q.d < best.d) best = { ...q, o }; } for (const q of squares) { const d = Math.hypot(p[0] - q.x, p[1] - q.z); if (d < q.r && d < best.d) best = { d, x: p[0], z: p[1], y: q.y, sq: q, o: null }; } return best; };
    for (const l of links(rnd)) {
        const a = on(l.a), b0 = on(l.b, a.o); let pick = null;
        if (a.d > 14 || b0.d > 16 || !b0.o) { log('link off', l.n, l.a, a.d.toFixed(1), b0.d.toFixed(1)); continue; }
        const B = b0.o, S = [0]; for (let i = 1; i < B.p.length; i++) S.push(S[i - 1] + Math.hypot(B.p[i][0] - B.p[i - 1][0], B.p[i][2] - B.p[i - 1][2]));
        const s0 = S[b0.i] + b0.t * (S[b0.i + 1] - S[b0.i]), side = rnd() < 0.5 ? 1 : -1, ha = a.o ? a.o.w / 2 : 2;
        for (let k = 0; k < 34 && !pick; k++) for (const q of [side, -side]) {
            const s = s0 + q * k * 2.5; if (s < 0 || s > S.at(-1)) continue;
            let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++; const t = (s - S[i]) / (S[i + 1] - S[i] || 1), e = B.p[i], f = B.p[i + 1], b = { x: mix(e[0], f[0], t), z: mix(e[2], f[2], t), y: mix(e[1], f[1], t) };
            const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), free = L - ha - B.w / 2 - 1.6;
            if (free < 4 || Math.abs(b.y - a.y) > free * 0.47) continue;
            // no other street in the way, no other stairs beside it
            const bow = (rnd() - 0.5) * Math.min(7, L * 0.2), m = [(a.x + b.x) / 2 - dz / L * bow, (a.z + b.z) / 2 + dx / L * bow]; let ok = true;
            const P = smooth([[a.x, a.z, a.y], [...m, (a.y + b.y) / 2], [b.x, b.z, b.y]], 3);
            for (const p of P) { if (lane.depth(p[0], p[2], id => id === streets.indexOf(a.o) || id === streets.indexOf(B) || a.sq && id === a.sq.id) > -1.4 && Math.hypot(p[0] - a.x, p[2] - a.z) > ha + 3 && Math.hypot(p[0] - b.x, p[2] - b.z) > B.w / 2 + 3) ok = false; if (lane.depth(p[0], p[2]) < -0.5) for (const o of out) if (proj(o.p, p[0], p[2]).d < 7.5) ok = false; }
            if (ok) { pick = { n: l.n, k: 'step', w: l.w, c: [[a.x, a.z, a.y], [...m, (a.y + b.y) / 2], [b.x, b.z, b.y]], p: P }; break; }
        }
        if (!pick) { log('link dropped', l.n, l.a.map(Math.round), 'rise', (b0.y - a.y).toFixed(1)); continue; }
        out.push(pick);
    }
    streets.push(...out);
    solved = solve(streets, squares, 1200);
}
log('solved', solved);
for (const q of squares) for (const k of ['x', 'y', 'z', 'r']) q[k] = Math.round(q[k] * 100) / 100;
{ const back = unpackStreets(packStreets(streets)); streets.forEach((s, i) => { s.p = back[i].p; }); }      // from here on: the numbers the game gets
const net = createNet(streets, squares);
{
    const km = {}, worst = {};
    for (const s of streets) { const k = s.out ? 'coast' : s.k; km[k] = (km[k] || 0) + len(s.p) / 1000; for (let i = 0; i < s.p.length; i++) for (let j = i + 1; j < s.p.length; j++) { const d = s.S[j] - s.S[i]; if (d < 7.5) continue; const g = Math.abs(s.p[j][1] - s.p[i][1]) / d; if (g > (worst[k]?.[0] || 0)) worst[k] = [+g.toFixed(3), s.n, s.p[i].map(Math.round)]; break; } }
    log('km', km, 'worst grade over 8 m', worst, 'solver', solved);
}
if (dump) fs.writeFileSync(dump, JSON.stringify({ streets, squares }));

// ---- ground: the land as it should be, then made to meet the streets
const { x0: X0, z0: Z0, step: ST, nx: NX, nz: NZ } = ZONE, natural = (x, z) => heightFn(Math.max(-1664, x), z) + hills(x, z);
const COVES = [[-1604, 314, 56, 'S'], [-1612, -522, 52, 'N']];
const shape = (x, z) => {
    // a rough cliff line: the coast wanders, and ledges run through the rock
    const west = 1 - ease((x + 1545) / 40), warp = west * (9 * Math.sin(z * 0.046 + 0.6) + 5 * Math.sin(z * 0.131 + 1) + 3 * Math.sin(z * 0.31));
    let h = natural(x + warp, z);
    if (h > -10 && west > 0) h += west * ease((h + 6) / 14) * (2.6 * Math.sin((x + z) * 0.11) + 1.6 * Math.sin(x * 0.29 - z * 0.21));
    // the harbour bowl
    const dx = x - HARB.x, dz = z - HARB.z, r = Math.hypot(dx, dz / 0.85), d = Math.hypot(dx / HARB.a, dz / HARB.b);
    if (r < 176 && x > -1610) h = Math.min(h, r < 163 ? -8.5 : 2.4); else if (d < 1.02) h = Math.min(h, -8.5);
    else if (d < 1.9) h = Math.min(h, 2.6 + Math.max(0, d - 1.1) * 74 * ease((x + 1610) / 60));
    // the two coves: sand that comes up out of the water, a rock face behind
    for (const [cx, cz, R] of COVES) { const q = Math.hypot(x - cx, (z - cz) * 0.92) / R, s = (x - cx) / R; if (q < 1.55) h = Math.min(h, q < 1 ? mix(-7, 3.1, ease((s + 0.75) / 1.6)) + 0.3 * Math.sin(z * 0.2) : 3 + (q - 1) * R * 1.9); }
    // the platform of the fort and the feet of the moles stand in walls of their own
    return h;
};
// Level ground under the landmarks: [x, z, radius, height].
const PADS = [[-1383, 285, 29, 55.8], [-1361, 285, 20, 55.8], [-1402, 285, 19, 55.8], [-1300, 16, 21, 21], [-1556, -327, 12, 25], [-1539, -214, 6, 30.5], [-1549, -226, 6, 32.5], [-1545, -252, 6, 34], [-1604, -186, 23, 4], [-1541, -512, 17, 35], [-1546, 246, 17, 40.6]];
const pad = (x, z) => { for (const [a, b, r, y] of PADS) if (Math.hypot(x - a, z - b) < r + 2) return y; return null; };
const wet = (x, z) => { const dx = x - HARB.x, dz = z - HARB.z; return Math.hypot(dx, dz / 0.85) < 163 && x > -1610 || Math.hypot(dx / HARB.a, dz / HARB.b) < 1.02; };
const h = new Float32Array(NX * NZ), m = new Float32Array(NX * NZ), want = new Float32Array(NX * NZ), edge = new Float32Array(NX * NZ).fill(99), lock = new Uint8Array(NX * NZ);
{
    // Nearest edge and mean height of the streets round each node (the coast road beyond the town and the moles do not shape the land).
    const yw = new Float64Array(NX * NZ), ww = new Float64Array(NX * NZ), put = (x, z, y, half) => {
        const R = half + 46;
        for (let j = Math.max(0, Math.ceil((z - R - Z0) / ST)); j <= Math.min(NZ - 1, (z + R - Z0) / ST); j++) for (let i = Math.max(0, Math.ceil((x - R - X0) / ST)); i <= Math.min(NX - 1, (x + R - X0) / ST); i++) {
            const d = Math.hypot(X0 + i * ST - x, Z0 + j * ST - z), e = d - half, k = j * NX + i, w = 1 / (1 + Math.max(0, e)) ** 4;
            if (e < edge[k]) edge[k] = e; yw[k] += w * y; ww[k] += w;
        }
    };
    for (const s of streets) { if (s.k === 'mole' || s.k === 'pier') continue; for (const p of s.p) if (!(s.n === 'coastS' && p[2] > 362)) put(p[0], p[2], p[1], s.half); }
    for (const q of squares) if (!['lamp', 'horn'].includes(q.key)) put(q.x, q.z, q.y, q.r);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const k = j * NX + i, x = X0 + i * ST, z = Z0 + j * ST, e = edge[k]; let y = shape(x, z);
        if (e < 60 && !wet(x, z)) {
            const Y = yw[k] / ww[k], up = z > 345 ? 1.15 : x > -1300 ? 0.4 : 0.22, cove = COVES.some(([a, b, R]) => Math.hypot(x - a, z - b) < R * 1.4);
            y = Math.min(y, Y + up * Math.max(0, e - 3)); if (!cove) y = Math.max(y, Y - 0.62 * Math.max(0, e - 5));
        }
        want[k] = h[k] = y;
        if (i === NX - 1 || j === 0 || j === NZ - 1) { h[k] = natural(x, z); lock[k] = 2; continue; }
        const sy = net.depth(x, z, id => streets[id] && (streets[id].k === 'mole' || streets[id].k === 'pier' || streets[id].n === 'coastS' && z > 362) || squares[id - streets.length] && ['lamp', 'horn'].includes(squares[id - streets.length].key)) > -1.2 ? net.heightAt(x, z, null, 1.5) : null;
        const py = sy === null ? pad(x, z) : null;
        if (sy !== null) { h[k] = sy; lock[k] = 1; } else if (py !== null) { h[k] = py; lock[k] = 3; } else if (i === 0 || wet(x, z)) lock[k] = 2;
    }
    for (let it = 0; it < 600; it++) for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
        const k = j * NX + i; if (lock[k] || edge[k] > 40) continue;
        let s = 0, n = 0; for (const q of [k - 1, k + 1, k - NX, k + NX]) if (lock[q] !== 2) { s += h[q]; n++; }
        const l = 0.03 + 0.8 * ease((edge[k] - 8) / 26); h[k] = (s / (n || 1) + l * want[k]) / (1 + l);
    }
    // Terraces between the streets of the town, not on cliffs, beaches or in water.
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const k = j * NX + i, x = X0 + i * ST; if (h[k] < 3.4 || lock[k] >= 2) continue;
        const g = Math.max(Math.abs(h[Math.min(k + 1, h.length - 1)] - h[k]), Math.abs(h[Math.min(k + NX, h.length - 1)] - h[k])) / ST;
        m[k] = ease((34 - edge[k]) / 12) * ease((h[k] - 3.4) / 1.6) * (g > 1.3 && edge[k] > 6 ? 0 : 1) * (x < -1560 && edge[k] > 7 ? 0 : 1);
    }
}
// Beside deep water the slope of the raster lies under the paving, not outside the quay wall.
{ const deep = Array.from(h, (v, k) => lock[k] === 2 && v < -4); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; if (lock[k] === 1 && [-1, 0, 1].some(a => [-1, 0, 1].some(b => deep[k + a * NX + b]))) { h[k] = -8.5; m[k] = 0; } } }
const coded = encode(h, m), ground = createGround(decode(coded));
log('raster', coded.length, 'characters');
if (dump) fs.writeFileSync(dump, JSON.stringify({ streets, squares, R: { x0: X0, z0: Z0, s: ST, nx: NX, nz: NZ, q: 10, h: Array.from(h, (v, k) => Math.round(10 * ground.at(X0 + (k % NX) * ST, Z0 + Math.floor(k / NX) * ST))) } }));

// ---- houses: rows along every street, party wall to party wall
const hr = random(77), between = (a, b) => a + (b - a) * hr(), pickOf = a => a[Math.floor(hr() * a.length)];
const houses = [], cells = new Map(), CELL = 14;
const near = (x, z, r) => { const out = new Set(); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const k of cells.get(i + ',' + j) || []) out.add(k); return out; };
const file = (q, k) => { const xs = q.map(p => p[0]), zs = q.map(p => p[1]); for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) { const c = i + ',' + j; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(k); } };
// Overlap of two convex outlines by more than `tol` metres.
export function overlaps(P, Q, tol = 0.06) {
    for (const [A, B] of [[P, Q], [Q, P]]) for (let i = 0; i < A.length; i++) {
        const a = A[i], b = A[(i + 1) % A.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const p of A) { const v = p[0] * nx + p[1] * nz; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
        for (const p of B) { const v = p[0] * nx + p[1] * nz; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
        if (a1 - b0 < tol || b1 - a0 < tol) return false;
    }
    return true;
}
const zoneOf = (x, z) => z < (x < -1480 ? -218 : -258) ? 'w' : z > (x < -1440 ? 176 : x < -1352 ? 150 : 30) ? 'o' : 'h';
const KEEP = PADS.map(([x, z, r]) => [x, z, x < -1590 && z < -100 && z > -300 ? 38 : r]).concat([[-1530, 226, 13], [-1520, -500, 12]]);
const LAND_FORM = (x, z) => ground.at(x, z);
// Point on the edge of a street: s metres along, `off` metres outside its edge on side q (+1: left of its direction seen from above).
function rim(st, s, q, off) {
    const a = along(st, Math.max(0, s - 2.2)), b = along(st, Math.min(st.length, s + 2.2)), c = along(st, s); let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = dz * q, nz = -dx * q; return { x: c.x + nx * (st.half + off), z: c.z + nz * (st.half + off), nx, nz, y: c.y, dx, dz };
}
const BARE = new Set(['jettyN', 'jetty', 'jettyS', 'slipN', 'slipS', 'coveS', 'coveN', 'cliff', 'orchard', 'orchard2', 'orchard3', 'coastN', 'coastS', 'moleN', 'moleS']);
function tryLot(st, q, s, w, type, zone) {
    const off = st.k === 'prom' ? 0.3 : 0.12, A = rim(st, s, q, off), B = rim(st, s + w, q, off), F = Math.hypot(B.x - A.x, B.z - A.z);
    if (F < 4.2) return null;
    const white = zone === 'w', depths = white ? [8.2, 7.4, 6.6, 5.8, 5.2] : [10.5, 9.6, 8.6, 7.6, 6.6, 5.6];
    for (const d0 of depths) {
        const d = d0 * (0.94 + 0.12 * ((s * 7.13) % 1)), P = [[A.x, A.z], [B.x, B.z], [B.x + B.nx * d, B.z + B.nz * d], [A.x + A.nx * d, A.z + A.nz * d]];
        if (Math.hypot(P[2][0] - P[3][0], P[2][1] - P[3][1]) < 3.4 || (P[2][0] - P[3][0]) * (B.x - A.x) + (P[2][1] - P[3][1]) * (B.z - A.z) <= 0) continue;
        const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cz = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
        if (KEEP.some(([a, b, r]) => P.some(p => Math.hypot(p[0] - a, p[1] - b) < r) || Math.hypot(cx - a, cz - b) < r + 2)) continue;
        let clear = true, lo = Infinity, hi = -Infinity;
        for (let i = 0; i <= 5 && clear; i++) for (let j = 0; j <= 5; j++) {
            const u = i / 5, v = j / 5, x = mix(mix(P[0][0], P[1][0], u), mix(P[3][0], P[2][0], u), v), z = mix(mix(P[0][1], P[1][1], u), mix(P[3][1], P[2][1], u), v);
            if (net.depth(x, z) > (j ? -0.3 : -0.02) || !ground.inside(x, z)) { clear = false; break; }
            const g = LAND_FORM(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g);
        }
        if (!clear) continue;
        const y0 = net.heightAt(...rimPoint(A, B, 0.0), null, 1), front = [0.1, 0.5, 0.9].map(t => net.heightAt(...rimPoint(A, B, t), null, 1.2)).filter(v => v !== null);
        if (y0 === null || !front.length) continue;
        const ya = Math.min(...front), yb = Math.max(...front), y = st.k === 'step' ? mix(ya, yb, 0.25) : mix(ya, yb, 0.5) + 0.04;
        if (lo < 2.2 || y - lo > (white ? 5.5 : 7.5) || hi - y > 6.5) continue;
        if (white && lo > y - 0.5 && hi - y > 3.4) continue;
        let hit = false; for (const k of near(cx, cz, 14)) if (overlaps(P, houses[k].q)) { hit = true; break; }
        if (!hit) return { q: P, y, lo: Math.min(lo, ya), hi, d, cx, cz };
    }
    return null;
    function rimPoint(a, b, t) { return [mix(a.x, b.x, t) - a.nx * 0.5, mix(a.z, b.z, t) - a.nz * 0.5]; }
}
const RANK = { prom: 0, main: 1, lane: 2, step: 3 };
const order = streets.map((s, i) => i).filter(i => !BARE.has(streets[i].n)).sort((a, b) => RANK[streets[a].k] - RANK[streets[b].k] || a - b);
for (const id of order) for (const q of [1, -1]) {
    const st = streets[id];
    // The sea side of the front stays open; so does the outer side of the main road above the cliffs for a view here and there.
    if (st.k === 'prom') { const e = rim(st, st.length / 2, q, 4); if (Math.hypot(e.x - HARB.x, e.z - HARB.z) < 170) continue; }
    let s = 0.6, last = -1, lastEnd = -9, run = 0;
    while (s < st.length - 4.4) {
        const p = rim(st, s + 3, q, 3), zone = zoneOf(p.x, p.z);
        if (st.n === 'mainN' && p.z < -545) { s += 4; continue; }
        const pool = TYPES.map((t, i) => i).filter(i => (TYPES[i].zone === zone || TYPES[i].zone === 's' && zone !== 'w' && hr() < 0.30) && i !== last && !(TYPES[i].ground === 'gate' && st.k === 'step') && !(TYPES[i].roof === 'tower' && hr() > 0.35) && !(st.k === 'prom' && ['lowShed', 'eavesHouse'].includes(TYPES[i].id)));
        let type = pickOf(pool); const t = TYPES[type]; let w = between(...t.w), lot = null;
        for (const f of [1, 0.88, 0.76]) { const ww = Math.max(4.7, w * f); if (s + ww > st.length - 0.4) continue; lot = tryLot(st, q, s, ww, t, zone); if (lot) { w = ww; break; } }
        if (!lot) { s += 1.2; continue; }
        // unlike every house it touches or nearly touches
        const around = [...near(lot.cx, lot.cz, 9)].map(k => houses[k]).filter(o => Math.hypot(o.cx - lot.cx, o.cz - lot.cz) < 11.5);
        if (around.some(o => o.type === type)) { const free = pool.filter(i => !around.some(o => o.type === i) && TYPES[i].w[0] - 0.8 <= w && w <= TYPES[i].w[1] + 1); if (free.length) type = pickOf(free); }
        const T = TYPES[type], walls = WALLS[zone], freeWall = walls.map((_, i) => i).filter(i => !around.some(o => o.wall === i && o.zone === zone)), wall = pickOf(freeWall.length ? freeWall : walls.map((_, i) => i));
        let floors = Math.round(between(T.floors[0] - 0.49, T.floors[1] + 0.49)); if (st.k === 'step' && floors > 3 && T.roof !== 'tower') floors--;
        if (st.k === 'prom') floors = Math.max(4, floors);
        const prev = lastEnd > s - 0.3 ? houses.at(-1) : null;
        if (prev && prev.floors === floors && T.roof !== 'tower') floors = Math.max(T.floors[0] - (T.floors[0] > 1 ? 1 : 0), floors + (hr() < 0.5 ? -1 : 1));
        floors = Math.max(1, floors);
        const lift = Math.round(between(-2, 3)) * 0.12;
        houses.push({ ...lot, zone, type, wall, floors, lift, st: id, side: q, s, w, seed: Math.floor(hr() * 250), party: 0, shop: 0 });
        file(lot.q, houses.length - 1); if (prev) { prev.party |= 2; houses.at(-1).party |= 1; }
        last = type; s += w; lastEnd = s; run++;
        if (zone === 'w' && hr() < 0.30) { s += between(1.4, 3.4); lastEnd = -9; } else if (st.k !== 'prom' && hr() < 0.03) { s += between(1.6, 2.6); lastEnd = -9; }
    }
}
// Shops: the ground floors that have a shop front, on drivable streets and squares. No shop has the trade of another
// one within 16 m; the seafront is for eating and drinking first. Of the names of a trade, the one used least.
{
    const list = houses.filter(o => ['shop', 'arcade'].includes(TYPES[o.type].ground)), at = o => [(o.q[0][0] + o.q[1][0]) / 2, (o.q[0][1] + o.q[1][1]) / 2], P = list.map(at), all = [...new Set(TRADES.map(t => TRADE[t[0]]))], eat = SERVES.map(t => TRADE[t]), used = TRADES.map(() => 0);
    const shops = list.map((o, i) => ({ o, trade: -1, near: list.flatMap((_, k) => k !== i && Math.hypot(P[k][0] - P[i][0], P[k][1] - P[i][1]) < 16 ? [k] : []) }));
    pickTrades(shops, 3737, s => { const taken = s.near.map(k => shops[k].trade), food = streets[s.o.st].k === 'prom' ? eat.filter(t => !taken.includes(t)) : []; return food.length ? food : all; });
    for (const s of shops) { let best = -1; TRADES.forEach((t, k) => { if (TRADE[t[0]] === s.trade && (best < 0 || used[k] < used[best])) best = k; }); used[best]++; s.o.shop = best + 1; }
}
{
    const by = {}; for (const o of houses) by[TYPES[o.type].id] = (by[TYPES[o.type].id] || 0) + 1;
    const z = { h: 0, w: 0, o: 0 }; for (const o of houses) z[o.zone]++;
    log('houses', houses.length, z, by, 'party', houses.filter(o => o.party).length, 'shops', houses.filter(o => o.shop).length);
}

// ---- what joins two houses over a lane: rooms, thin arches and washing lines
const spans = [];
{
    const top = o => o.y + GROUND[o.zone] + (o.floors - 1) * FLOOR[o.zone], hit = (x, z) => { for (const k of near(x, z, 1)) { let c = true; const q = houses[k].q; for (let i = 0; i < 4 && c; i++) { const a = q[i], b = q[(i + 1) % 4], s = Math.sign((q[1][0] - q[0][0]) * (q[2][1] - q[1][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[1][0])); if (((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) * s < 0) c = false; } if (c) return houses[k]; } return null; };
    const rs = random(11), n = [0, 0, 0], most = [18, 40, 90];
    streets.forEach((st, id) => {
        if (st.k !== 'lane' && st.k !== 'step' || BARE.has(st.n)) return;
        for (let s = 7 + rs() * 6; s < st.length - 7; s += 5 + rs() * 9) {
            const c = along(st, s), l = Math.hypot(c.dx, c.dz) || 1, nx = c.dz / l, nz = -c.dx / l, room = rs();
            const both = [-1.7, 0, 1.7].map(t => [1, -1].map(q => hit(c.x + c.dx * t + nx * q * (st.half + 0.6), c.z + c.dz * t + nz * q * (st.half + 0.6)))), mid = both[1];
            if (!mid[0] || !mid[1] || net.depth(c.x, c.z, i => i === id) > -1.4) continue;
            const high = Math.min(top(mid[0]), top(mid[1])) - c.y, clear = st.k === 'lane' ? 4.7 : 3.3;
            const kind = room < 0.26 && high > clear + 3.2 && both.every(b => b[0] && b[1]) ? 0 : room < 0.6 && high > clear + 1.4 ? 1 : high > clear + 1 ? 2 : -1;
            if (kind < 0 || n[kind] >= most[kind] || spans.some(o => Math.hypot(o[0] - c.x, o[2] - c.z) < (kind === 2 ? 5 : 11) && (o[6] < 2 || kind === 2))) continue;
            n[kind]++; spans.push([c.x, c.y + clear + (kind === 2 ? 1.2 * rs() : 0), c.z, Math.atan2(nx, nz) + Math.PI / 2, st.w + 0.3, kind === 0 ? 3.4 : 0.55, kind, mid[0].wall, 'hwo'.indexOf(mid[0].zone)].map(v => Math.round(v * 1000) / 1000));
        }
    });
    log('rooms, arches, lines over lanes', n);
}

// ---- boats: moored alongside the jetties, bows out, and riding at anchor
const boats = [];
{
    const rb = random(23), bed = (x, z) => net.depth(x, z) > 0 ? 9 : ground.inside(x, z) ? ground.at(x, z) : -20;
    const fits = (x, z, ry, L, W) => { for (const u of [-0.5, -0.17, 0.17, 0.5]) for (const v of [-0.5, 0, 0.5]) { const a = x + Math.sin(ry) * u * L + Math.cos(ry) * v * W, b = z + Math.cos(ry) * u * L - Math.sin(ry) * v * W; if (bed(a, b) > -1.6) return false; } return boats.every(o => Math.hypot(o[0] - x, o[1] - z) > (o[4] || 0) + 1); };
    const LEN = [5.6, 8.6, 10.5, 7.0], WID = [1.9, 2.7, 3.2, 2.3];
    for (const n of ['jettyN', 'jetty', 'jettyS']) { const st = streets.find(s => s.n === n); for (const q of [1, -1]) for (let s = 12, k = 0; s < st.length - 2; k++) { const kind = [0, 1, 0, 3, 1, 2][(k + (q > 0 ? 0 : 2) + n.length) % 6], w = LEN[kind] + 1.0, c = along(st, s + w / 2), nx = c.dz * q, nz = -c.dx * q, off = st.half + 0.45 + WID[kind] / 2, x = c.x + nx * off, z = c.z + nz * off, ry = Math.atan2(c.dx, c.dz); if (s + w < st.length && fits(x, z, ry, LEN[kind], WID[kind])) boats.push([x, z, ry, kind, WID[kind] / 2]); s += w + (rb() < 0.15 ? 3 : 0.3); } }
    let tries = 0; const free = [];
    while (free.length < 26 && tries++ < 3000) { const x = -1650 + rb() * 190, z = -130 + rb() * 200, kind = rb() < 0.55 ? 1 : rb() < 0.5 ? 2 : 0, ry = 0.7 + rb() * 0.7; if (Math.hypot((x + 1590) / 142, (z + 30) / 116) > 1 || free.some(o => Math.hypot(o[0] - x, o[1] - z) < 16) || boats.some(o => Math.hypot(o[0] - x, o[1] - z) < 13) || x < -1660 && z > -92 && z < 20) continue; if (fits(x, z, ry, LEN[kind], WID[kind])) free.push([x, z, ry, kind, 7]); }
    boats.push(...free);
    for (const [x, z, ry, kind] of [[-1800, -60, 1.9, 1], [-1850, 90, 2.3, 1], [-1760, -330, 0.4, 1], [-1725, 330, 2.9, 2], [-1640, 330, 1.2, 0], [-1650, -500, 0.6, 0], [-1690, -560, 1.7, 1]]) boats.push([x, z, ry, kind, 7]);
    boats.forEach(b => { b.length = 4; b.forEach((v, i) => { b[i] = Math.round(v * 100) / 100; }); });
    log('boats', boats.length);
}

// ---- trees: orchards and vines on the terraces behind the town, pines on the hills and the headlands, cypresses along the roads
const trees = [];
{
    const rt = random(31), KIND = { cypress: 0, pine: 1, olive: 2, lemon: 3, vine: 4, bush: 5 }, ids = new Map();
    const yAt = (x, z) => ground.inside(x, z) ? ground.at(x, z) : natural(x, z), slope = (x, z) => Math.hypot(yAt(x + 3, z) - yAt(x - 3, z), yAt(x, z + 3) - yAt(x, z - 3)) / 6;
    const inHouse = (x, z, r) => { for (const k of near(x, z, r + 1)) { const q = houses[k].q; if (overlaps(q, [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], 0.01)) return true; } return false; };
    const off = (x, z) => { const d = net.depth(x, z); if (d > -1.5) return -d; if (!ground.inside(x, z)) return 99; return Math.max(1.5, edge[Math.round((z - Z0) / ST) * NX + Math.round((x - X0) / ST)] - 1.5); };
    const put = (kind, x, z, s, gap, soft = 1.3) => {
        if (off(x, z) < soft || KEEP.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 1)) return false;
        const c = Math.floor(x / 8) + ',' + Math.floor(z / 8); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of ids.get((Math.floor(x / 8) + i) + ',' + (Math.floor(z / 8) + j)) || []) if (Math.hypot(t[1] - x, t[3] - z) < gap) return false;
        if (inHouse(x, z, kind === 4 ? 0.5 : 0.8) || yAt(x, z) < 2.6 || Math.hypot(x + 704, z + 1504) < 30) return false;
        const t = [kind, Math.round(x * 10) / 10, 0, Math.round(z * 10) / 10, Math.round(s * 100), Math.floor(rt() * 628)]; t[2] = Math.round((Math.min(yAt(t[1], t[3]), yAt(t[1] + 0.4, t[3]), yAt(t[1], t[3] + 0.4)) - 0.05) * 50) / 50;
        trees.push(t); if (!ids.has(c)) ids.set(c, []); ids.get(c).push(t); return true;
    };
    // orchards and vines: rows along the contours
    for (let z = -600; z < 128; z += 5.2) for (let x = -1352; x < -1222; x += 5.2) { const p = Math.sin(x * 0.03 + 2) + Math.sin(z * 0.027) + 0.6 * Math.sin((x + z) * 0.05), k = p > 0.75 ? KIND.vine : p > -0.35 ? KIND.olive : KIND.lemon; if (k !== KIND.vine && rt() < 0.45 || slope(x, z) > 0.75) continue; put(k, x + (k === 4 ? 0 : rt() * 2 - 1), z + (k === 4 ? 0 : rt() * 2 - 1), 0.85 + rt() * 0.35, k === 4 ? 4 : 5.5, 3); }
    // courtyards and gardens inside the town
    for (let i = 0; i < 2600; i++) { const x = -1590 + rt() * 340, z = -560 + rt() * 930, a = rt(); if ( slope(x, z) > 1.1) continue; put(a < 0.24 ? 0 : a < 0.36 ? 1 : a < 0.56 ? 2 : a < 0.76 ? 3 : 5, x, z, 0.65 + rt() * 0.35, 6.5, 1.5); }
    // cliffs and headlands
    for (let i = 0; i < 700; i++) { const x = -1610 + rt() * 390, z = -650 + rt() * 1040, a = rt(); if (slope(x, z) > 0.9) continue; put(a < 0.45 ? 1 : a < 0.6 ? 0 : 5, x, z, 0.8 + rt() * 0.5, 9, 4); }
    // the hills
    for (let i = 0; i < 1500; i++) { const x = -1216 + rt() * 190, z = -610 + rt() * 700; if (hills(x, z) < 5) continue; const a = rt(); put(a < 0.62 ? 1 : a < 0.84 ? 0 : 5, x, z, 0.85 + rt() * 0.6, 8.5, 6); }
    // cypresses along the north road
    { const st = streets.find(s => s.n === 'coastN'); for (let s = st.length - 420; s < st.length; s += 11) for (const q of [1, -1]) { const p = rim(st, s, q, 3.4); put(0, p.x, p.z, 0.9 + rt() * 0.25, 5, 2.4); } }
    const n = {}; for (const t of trees) n[t[0]] = (n[t[0]] || 0) + 1; log('trees', trees.length, Object.keys(KIND).map(k => k + ' ' + (n[KIND[k]] || 0)).join(', '));
}

// ---- the file the game reads
const squareData = squares.map(({ key, x, y, z, r, zh, en }) => ({ key, x, y, z, r, zh, en }));
const text = `// T-037: the plan of the cliff town. Written by tools/world2/resort_plan.mjs; do not edit by hand.
// Ground raster, streets, houses as 16-bit numbers (codec.js, ground.js); squares; what spans the lanes; boats.
export const RASTER = '${coded}';
export const STREETS = ${JSON.stringify(packStreets(streets))};
export const HOUSES = '${packHouses(houses)}';
export const SQUARES = ${JSON.stringify(squareData)};
export const SPANS = ${JSON.stringify(spans)};
export const BOATS = ${JSON.stringify(boats)};
export const TREES = '${toText(trees.flatMap(t => [t[0], Math.round(t[1] * 10), Math.round(t[2] * 50), Math.round(t[3] * 10), t[4], t[5]]))}';
`;
fs.writeFileSync(new URL('../../js/world2/resort/data.js', import.meta.url), text);
log('data.js', text.length, 'bytes');
if (unpackHouses(packHouses(houses)).length !== houses.length) throw Error('houses');
if (dump) { const d = JSON.parse(fs.readFileSync(dump)); d.houses = houses.map(o => ({ q: o.q.flat(), z: o.zone })); d.keep = KEEP; fs.writeFileSync(dump, JSON.stringify(d)); }
