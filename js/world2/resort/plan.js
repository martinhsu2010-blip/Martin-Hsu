// T-037: everything of the cliff town that follows from its plan (data.js): walls along the streets, what stands on
// squares and in lanes, landmarks, sectors, colliders. Runs in the worker (jobs.js) and in the checks; no three.js.
import { HOUSES, SPANS, BOATS, TREES } from './data.js';
import { unpackHouses, fromText } from './codec.js';
import { along } from './net.js';
import { net, streets, squares, ground, surfaceAt, isDeck, inZone, HILL } from './land.js';
import { TYPES, FLOOR, GROUND, TRADES, SERVES } from './types.js';
import { sides, prisms, openings } from './house.js';

export const CELL = 34, WOOD = 46;
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
export function random(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- landmarks: x, z, turn (local +z is the front), ground height
export const LANDMARKS = {
    cathedral: { x: -1379, z: 285, ry: -Math.PI / 2, y: 55.8 }, brick: { x: -1301.5, z: 15, ry: -0.49, y: 21 }, blue: { x: -1556, z: -327.5, ry: 0, y: 25 },
    mills: [[-1539, -214, 30.5, 0.4], [-1549, -226, 32.5, 0.1], [-1545, -252, 34, -0.3]], fort: { x: -1604, z: -193, y: 4 }, light: { x: -1701, z: 21.5, y: 2.8 }, horn: { x: -1693.5, z: -90, y: 2.8 },
    hotelN: { x: -1541, z: -513, ry: -2.0, y: 35 }, hotelS: { x: -1547, z: 247, ry: -1.15, y: 40.6 }
};
// Rocks in the sea: x, z, radius, height, seed; the arch: x, z, turn, span, height.
export const STACKS = [[-1668, -292, 9, 21, 1], [-1684, -312, 6, 13, 2], [-1652, -404, 7, 17, 3], [-1662, -424, 4, 7, 4], [-1676, -232, 5, 9, 5], [-1655, 178, 6, 15, 6], [-1672, 196, 8, 24, 7], [-1690, 176, 4, 8, 8], [-1668, 398, 9, 22, 9], [-1684, 420, 5, 11, 10], [-1660, -590, 8, 18, 11], [-1680, -612, 5, 9, 12], [-1745, -205, 5, 6, 13],
    [-1640, -350, 3, 2.2, 14], [-1648, -338, 2.4, 1.2, 15], [-1636, -446, 3, 1.8, 16], [-1645, 236, 3.4, 2.4, 17], [-1652, 250, 2.2, 1, 18], [-1646, 372, 3, 2, 19], [-1705, -150, 3, 1.6, 20], [-1716, 60, 3.2, 1.8, 21], [-1724, 44, 2, 0.8, 22]];
export const ARCH = { x: -1640, z: 208, ry: 0.35, span: 17, h: 19 };
export const BEACHES = [{ x: -1600, z: 314, r: 46 }, { x: -1606, z: -522, r: 42 }];

const GAPS = [[-1418.6, -1180.6, 16.5, 1, 0.04], [-1428.4, -1009.8, 14, 0.99, -0.11]];      // T-059: ends of the canyon road and of the flats loop (desert/plan.js JOINS)
let cached = null;
export const forget = () => { cached = null; };
export function town() { return cached || (cached = make()); }

const sideOf = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
function make() {
    const houses = unpackHouses(HOUSES).filter(h => !HILL || h.id !== HILL.house), rnd = random(404);
    // ---- houses: lookup, frame, heights
    const cells = new Map(), C = 12;
    for (const h of houses) {
        const [fl, fr, br, bl] = h.q, w = Math.hypot(fr[0] - fl[0], fr[1] - fl[1]);
        h.turn = Math.sign(sideOf(fl, fr, br[0], br[1])) || 1; h.w = w; h.t = TYPES[h.type];
        h.ux = (fr[0] - fl[0]) / w; h.uz = (fr[1] - fl[1]) / w; h.nx = h.turn > 0 ? h.uz : -h.uz; h.nz = h.turn > 0 ? -h.ux : h.ux;      // n points to the street
        h.d = Math.min((bl[0] - fl[0]) * -h.nx + (bl[1] - fl[1]) * -h.nz, (br[0] - fr[0]) * -h.nx + (br[1] - fr[1]) * -h.nz);
        h.ry = Math.atan2(h.nx, h.nz); h.base = h.y + 0.02; h.g0 = GROUND[h.zone]; h.fh = FLOOR[h.zone] + (h.lift % 0.36) * 0.2; h.top = h.base + h.g0 + (h.floors - 1) * h.fh + h.lift;
        h.foot = Math.min(h.lo, h.y) - 0.35; 
        const X = h.q.map(p => p[0]), Z = h.q.map(p => p[1]);
        for (let i = Math.floor(Math.min(...X) / C); i <= Math.floor(Math.max(...X) / C); i++) for (let j = Math.floor(Math.min(...Z) / C); j <= Math.floor(Math.max(...Z) / C); j++) { const k = i * 4096 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(h); }
    }
    const inside = (h, x, z, m = 0) => { for (let i = 0; i < 4; i++) { const a = h.q[i], b = h.q[(i + 1) % 4]; if (sideOf(a, b, x, z) * h.turn < -m * Math.hypot(b[0] - a[0], b[1] - a[1])) return false; } return true; };
    const houseAt = (x, z, m = 0) => { for (const h of cells.get(Math.floor(x / C) * 4096 + Math.floor(z / C)) || []) if (inside(h, x, z, m)) return h; return null; };
    // Height of the neighbour that hides a side wall (party walls), for windows above the lower roof only.
    for (const h of houses) { h.left = h.party & 1 ? neighbour(h, 0) : 0; h.right = h.party & 2 ? neighbour(h, 1) : 0; }
    function neighbour(h, right) { const a = right ? h.q[1] : h.q[0], q = right ? 1 : -1, o = houseAt(a[0] + h.ux * q * 0.4 - h.nx * 2, a[1] + h.uz * q * 0.4 - h.nz * 2); return o && o !== h ? o.top : 0; }

    // ---- edges of the paving: open where another paving begins, a house front, or a wall
    // T-059 (?desert=1): the two roads of the desert that meet the coast road need its guard wall open: [x, z, reach, the way they leave].
    const gaps = globalThis.__DESERT || typeof document === 'undefined' && / desert\b/.test(globalThis.name || '') ? GAPS : null;
    const walls = [], rim = (st, s, q, off) => { const a = along(st, Math.max(0, s - 1.6)), b = along(st, Math.min(st.length, s + 1.6)), c = along(st, s); let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; return { x: c.x + dz / l * q * (st.half + off), z: c.z - dx / l * q * (st.half + off), nx: dz / l * q, nz: -dx / l * q, y: c.y }; };
    const landY = (x, z) => inZone(x, z) ? ground.at(x, z) : NaN;
    streets.forEach((st, id) => {
        if (st.k === 'pier' || st.halfAt) return;
        const deck = st.n === 'coastS', out = st.n === 'coastN' || deck, unit = out ? 6 : 2.6, zone = st.p[0];
        for (const q of [1, -1]) {
            const N = Math.max(1, Math.round(st.length / unit));
            const piece = (s0, s1, depth) => {
                const m = (s0 + s1) / 2, probe = [s0 + 0.05, m, s1 - 0.05].map(s => rim(st, s, q, 0.3)), open = probe.map(p => net.depth(p.x, p.z, i => i === id) > -0.12), front = probe.map(p => !!houseAt(p.x + p.nx * 0.5, p.z + p.nz * 0.5));
                const hid = open.map((v, i) => v || front[i]);
                if (hid.every(v => v)) return;
                if (hid.some(v => v) && depth < 2) { const k = depth ? 2 : 3; for (let i = 0; i < k; i++) piece(mix(s0, s1, i / k), mix(s0, s1, (i + 1) / k), depth + 1); return; }
                if (hid[1]) return;
                if (gaps && out) for (const [x, z, r, dx, dz] of gaps) { const c = rim(st, m, q, 0); if (c.nx * dx + c.nz * dz < 0.3) continue; if (s1 - s0 > 1.6 && Math.hypot(c.x - x, c.z - z) < r + 8) { for (let i = 0; i < 4; i++) piece(mix(s0, s1, i / 4), mix(s0, s1, (i + 1) / 4), depth); return; } if (Math.hypot(c.x - x, c.z - z) < r) return; }
                const A = rim(st, s0, q, 0), B = rim(st, s1, q, 0), M = rim(st, m, q, 1.5), ya = net.heightAt(A.x - A.nx * 0.05, A.z - A.nz * 0.05) ?? A.y, yb = net.heightAt(B.x - B.nx * 0.05, B.z - B.nz * 0.05) ?? B.y, sea = st.k === 'prom' && Math.hypot(M.x + 1590, (M.z + 30) / 0.85) < 176 || st.k === 'mole';
                let g = landY(M.x, M.z); if (g !== g) g = isDeck(id, M.x, M.z) ? -30 : (ya + yb) / 2 - 0.3;
                const y = (ya + yb) / 2, drop = y - g; let kind, high, foot;
                if (sea) { kind = st.k === 'mole' ? 'kerb' : 'quay'; high = st.k === 'mole' ? 0.32 : 0.5; foot = -8.9; }
                else if (out) { kind = isDeck(id, M.x, M.z) ? 'deck' : 'guard'; high = 0.85; foot = kind === 'deck' ? y - 1.5 : y - 1.4; }
                else if (drop < -0.7) { kind = 'retain'; high = -drop + 0.5; foot = y - 0.6; if (high > 7) high = 7; }
                else if (drop > 0.7) { kind = 'parapet'; high = 0.95; foot = g - 0.7; }
                else if (st.n === 'hillS') { kind = 'parapet'; high = 0.95; foot = Math.min(y, g) - 0.7; }
                else { kind = 'garden'; high = st.k === 'step' ? 1.25 : 1.5 + 0.7 * ((Math.floor(s0 / 13) * 0.37 + id * 0.61) % 1); foot = Math.min(y, g) - 0.7; }
                walls.push({ ax: A.x, az: A.z, bx: B.x, bz: B.z, ya, yb, high, foot, kind, nx: (A.nx + B.nx) / 2, nz: (A.nz + B.nz) / 2, white: zone && M.z < (M.x < -1480 ? -218 : -258) && !out ? 1 : 0, step: st.k === 'step' ? 1 : 0, st: id });
            };
            for (let i = 0; i < N; i++) piece(st.length * i / N, st.length * (i + 1) / N, 0);
        }
    });
    squares.forEach((sq, k) => {
        const id = streets.length + k, n = Math.max(16, Math.round(sq.r * TAU / 1.6));
        for (let i = 0; i < n; i++) {
            const P = a => [sq.x + Math.sin(a) * sq.r, sq.z + Math.cos(a) * sq.r], a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2, nx = Math.sin(am), nz = Math.cos(am), at = o => [sq.x + nx * (sq.r + o), sq.z + nz * (sq.r + o)];
            const m = at(0.3); if (net.depth(m[0], m[1], q => q === id) > -0.1 || houseAt(...at(0.8))) continue;
            const g0 = at(1.5), g1 = landY(...g0), g = g1 === g1 ? g1 : -3, A = P(a0), B = P(a1), drop = sq.y - g, sea = g < 0 || g1 !== g1 || sq.key === 'market' || sq.key === 'light' && nx < 0.2;
            walls.push({ ax: A[0], az: A[1], bx: B[0], bz: B[1], ya: sq.y, yb: sq.y, high: ['lamp', 'horn'].includes(sq.key) ? 0.32 : sea ? 0.5 : drop < -0.7 ? Math.min(6, 0.5 - drop) : drop > 0.7 ? 0.95 : 0.8, foot: sea ? -8.9 : Math.min(g, sq.y) - 0.7, kind: ['lamp', 'horn'].includes(sq.key) ? 'kerb' : sea ? 'quay' : drop < -0.7 ? 'retain' : 'parapet', nx, nz, white: sq.z < -258 ? 1 : 0, step: 0, st: id });
        }
    });

    // ---- free places: the drive lanes stay clear, and so do doors and flights of stairs
    const WAY = { main: 3.9, prom: 3.6, lane: 2.55, step: 1.6, mole: 1.6, pier: 1.4 };
    const drives = (x, z, skip = -1) => { let best = 9; for (const k of net.near(x, z)) { const g = net.segs[k]; if (g.disc || g.id === skip) continue; const u = x - g.x, v = z - g.z, t = Math.max(0, Math.min(1, (u * g.dx + v * g.dz) / g.l2)); best = Math.min(best, Math.hypot(u - t * g.dx, v - t * g.dz) - WAY[streets[g.id].k]); } return best; };
    const taken = [], clear = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r), take = (x, z, r) => { taken.push([x, z, r]); };
    const y = (x, z) => surfaceAt(x, z) ?? 0, props = { cafe: [], bench: [], post: [], wall: [], pot: [], car: [], palm: [], tree: [], bollard: [], barrel: [], parasol: [], sunbed: [], scooter: [], crate: [] }, add = (id, x, z, ry = 0, k = 0, yy = y(x, z)) => props[id].push([x, yy, z, ry, k]);
    const doorWay = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of cells.get((Math.floor(x / C) + i) * 4096 + Math.floor(z / C) + j) || []) { const px = (h.q[0][0] + h.q[1][0]) / 2, pz = (h.q[0][1] + h.q[1][1]) / 2; if (Math.hypot(px - x, pz - z) < r + 1.1) return true; } return false; };

    // Fountains: one design for each square, on the freest spot of its disc.
    const KIND = { cathedral: ['tiered', 3.0], market: ['ring', 3.4], brick: ['basin', 1.7], white: ['tiered', 1.8], south: ['jet', 1.9], north: ['ring', 2.0], wash: ['channel', 0.9, 3.0], palms: ['arches', 1.3, 1.6], lemon: ['basin', 1.5], well: ['tiered', 1.6], blue: ['jet', 1.4], mills: ['basin', 0.8, 1.5] };
    const features = [];
    for (const sq of squares) {
        const F = KIND[sq.key]; if (!F) continue;
        const R = F[2] ? 2.2 : F[1]; let best = null;
        for (let d = 0; d <= sq.r - R - 0.9; d += 0.5) for (let a = 0; a < 24; a++) { const x = sq.x + Math.sin(a / 24 * TAU) * d, z = sq.z + Math.cos(a / 24 * TAU) * d, v = Math.min(drives(x, z) - R - 0.45, 1.6) - 0.06 * d; if (!best || v > best.v) best = { x, z, v, a: a / 24 * TAU }; }
        const f = { kind: F[0], x: best.x, z: best.z, y: sq.y, ry: Math.atan2(sq.x - best.x, sq.z - best.z) || 0, near: 60, key: sq.key, slack: best.v };
        if (F[2]) { f.hx = F[1]; f.hz = F[2]; f.ry = 0; } else f.r = F[1]; if (F[0] === 'basin') f.basin = 0.4;
        features.push(f); take(f.x, f.z, R + 0.5);
    }
    // Tables and trees of the squares.
    for (const sq of squares) {
        if (['fort', 'light', 'valley', 'lamp', 'horn', 'hotelN', 'hotelS'].includes(sq.key)) { if (sq.key === 'lamp' || sq.key === 'horn') continue; }
        let tables = 0, trees = 0; const most = sq.r > 13 ? 14 : 7;
        for (const ring of [sq.r - 1.9, sq.r - 4.6, sq.r - 7.3]) for (let a = 0, n = Math.floor(ring * TAU / 2.7); a < n && ring > 1.5; a++) {
            const t = a / n * TAU + ring, x = sq.x + Math.sin(t) * ring, z = sq.z + Math.cos(t) * ring, tree = ring > sq.r - 2 && a % 4 === 1 && trees < 6;
            if (drives(x, z) < (tree ? 0.5 : 1.15) || !clear(x, z, tree ? 0.5 : 1.15) || doorWay(x, z, tree ? 0.7 : 1.1)) continue;
            if (tree) { trees++; add('tree', x, z, t, ['palms', 'lemon'].includes(sq.key) ? 3 : sq.r > 13 && sq.key !== 'market' ? 0 : 2); take(x, z, 0.5); } else if (tables < most && sq.key !== 'fort') { tables++; add('cafe', x, z, rnd() * 6, Math.floor(rnd() * 5)); take(x, z, 1.15); }
        }
    }
    // Along the streets: lamps, pots, benches, parked cars, tables in front of the shops on the seafront.
    streets.forEach((st, id) => {
        const main = st.k === 'main', prom = st.k === 'prom', out = st.n === 'coastN' || st.n === 'coastS', len = st.length;
        if (st.k === 'pier') { for (let s = 12; s < len; s += 15) { const p = rim(st, s, 1, -0.18); if (!st.n.startsWith('slip')) add('post', p.x, p.z, 0, 0, p.y); } return; }
        if (out) return;
        const every = prom ? 19 : main ? 25 : st.k === 'mole' ? 30 : 21;
        for (let s = 8, k = 0; s < len - 4; s += every, k++) {
            const q = prom ? seaSide(st, s) : k % 2 ? 1 : -1, p = rim(st, s, q, -0.3), h = houseAt(p.x + p.nx * 0.8, p.z + p.nz * 0.8);
            if (net.depth(p.x, p.z, i => i === id) > -0.4) continue;
            if ((prom || main || st.k === 'mole') && drives(p.x, p.z) > 0.15) { if (clear(p.x, p.z, 0.4)) { add('post', p.x, p.z, 0, prom ? 1 : 0); take(p.x, p.z, 0.3); } }
            else if (h && !main) add('wall', p.x + p.nx * 0.42, p.z + p.nz * 0.42, Math.atan2(-p.nx, -p.nz), 0, h.base + (h.zone === 'w' ? 2.35 : 3.1));
        }
        if (prom) for (let s = 14; s < len - 14; s += 9.5) {
            const q = seaSide(st, s), p = rim(st, s, q, -1.5); if (net.depth(p.x, p.z, i => i === id) < -1 && clear(p.x, p.z, 0.8)) { add('palm', p.x, p.z, rnd() * 6, 0.85 + rnd() * 0.3); take(p.x, p.z, 0.5); }
            const b = rim(st, s + 4.7, q, -1.3); if (net.depth(b.x, b.z, i => i === id) < -1 && clear(b.x, b.z, 1)) { add('bench', b.x, b.z, Math.atan2(b.nx, b.nz)); take(b.x, b.z, 1); }
        }
        if (main && !out && st.n !== 'hillS' || prom) for (let s = 20; s < len - 16; s += 7.4) {
            if (rnd() > (prom ? 0.45 : 0.30)) continue; const q = prom ? -seaSide(st, s) : st.n === 'mainS' ? 1 : -1, p = rim(st, s, q, prom ? -3.6 : -1.15), a = along(st, s);
            if ([-2.6, 0, 2.6].some(t => net.depth(p.x + a.dx * t, p.z + a.dz * t, i => i === id) > -1.2) || !clear(p.x, p.z, 2.6) || prom && Math.abs(s - len / 2) < 60) continue;
            if (!prom && net.near(p.x, p.z).some(k => net.segs[k].id !== id)) continue;
            const b0 = along(st, s - 7), b1 = along(st, s + 7), turn = Math.atan2(b0.dx * b1.dz - b0.dz * b1.dx, b0.dx * b1.dx + b0.dz * b1.dz); if (!prom && Math.abs(turn) > 0.16) continue;      // no parking in a bend
            add('car', p.x, p.z, Math.atan2(a.dx, a.dz) + (rnd() < 0.5 ? Math.PI : 0), Math.floor(rnd() * 8)); take(p.x, p.z, 2.6);
        }
    });
    function seaSide(st, s) { const p = rim(st, s, 1, 2); return Math.hypot(p.x + 1590, p.z + 30) < Math.hypot(along(st, s).x + 1590, along(st, s).z + 30) ? 1 : -1; }
    // Middle of the door in metres from the first corner of the lot, and half its width: nothing is put before it.
    function doorOf(h) { const { Y, list } = prisms(h), W = sides(list[0].ring)[0], o = openings(h, list[0], W, Y).find(o => o.k === 0 && (o.kind === 'door' || o.door)), p = W.P(o.s, 0, 0); return [(p[0] - h.q[0][0]) * h.ux + (p[2] - h.q[0][1]) * h.uz, Math.min(0.62, o.w / 2)]; }
    for (const h of houses) {
        const st = streets[h.st], step = st.k === 'step', shop = h.shop > 0, door = doorOf(h), beside = (u, r) => [u, 1 - u].find(v => Math.abs(v * h.w - door[0]) > door[1] + r), P = (u, v) => [mix(h.q[0][0], h.q[1][0], u) + h.nx * v, mix(h.q[0][1], h.q[1][1], u) + h.nz * v];
        if (h.seed % 5 < 2 && !(step && h.turn < 0)) { const u = beside(h.seed % 2 ? 0.1 : 0.9, 0.3), p = P(u ?? 0, step ? 0.25 : 0.34); if (u !== undefined && clear(p[0], p[1], 0.3) && net.depth(p[0], p[1]) > 0 && drives(p[0], p[1]) > (step ? -0.45 : 0.25)) { add('pot', p[0], p[1], h.seed, h.seed % 4); take(p[0], p[1], 0.28); } }
        if (shop && st.k === 'prom' && SERVES.includes(TRADES[h.shop - 1][0])) for (const u of [0.2, 0.8]) { const p = P(u, 2.5); if (clear(p[0], p[1], 1.1) && drives(p[0], p[1]) > 1.1) { add('cafe', p[0], p[1], h.seed, h.seed % 5); take(p[0], p[1], 1.1); } }
        else if (shop && st.k === 'main' && h.seed % 3 === 0) { const u = beside(0.82, 0.4), p = P(u ?? 0, 0.55); if (u !== undefined && clear(p[0], p[1], 0.5) && drives(p[0], p[1]) > 0.4) { add(h.seed % 2 ? 'crate' : 'barrel', p[0], p[1], h.ry); take(p[0], p[1], 0.5); } }
        else if (st.k === 'lane' && h.seed % 11 === 0) { const u = beside(0.75, 0.9), p = P(u ?? 0, 0.45); if (u !== undefined && clear(p[0], p[1], 0.9) && drives(p[0], p[1]) > -0.1 && net.depth(p[0], p[1], i => i === h.st) < -1.4) { add('scooter', p[0], p[1], h.ry + Math.PI / 2, h.seed % 5); take(p[0], p[1], 0.8); } }
    }
    // Stones that keep cars out of stair lanes, moles and jetties.
    streets.forEach((st, id) => {
        if (st.k !== 'step' && st.k !== 'mole' && st.k !== 'pier' || st.n.startsWith('slip')) return;
        for (const end of [0, 1]) {
            for (let e = 0; e < Math.min(26, st.length / 2); e += 0.4) {
                const s = end ? st.length - e : e, c = along(st, s), d = net.depth(c.x, c.z, i => i === id || i < streets.length && ['step', 'mole', 'pier'].includes(streets[i].k)), any = net.depth(c.x, c.z, i => i === id);
                if (e === 0 && any <= -1.5) { const q = along(st, end ? st.length - 1 : 1); add('bollard', q.x, q.z, 0, 0, q.y); break; }      // the foot of a stair on the beach
                if (any > -1.5 && d <= (st.k === 'step' ? 0.35 : -0.7)) { if (d > -1.5) { const n = st.w > 4 ? 3 : 1, l = Math.hypot(c.dx, c.dz) || 1; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * st.w / n; add('bollard', c.x + c.dz / l * o, c.z - c.dx / l * o, 0, 0, c.y); } } break; }
                if (any <= -1.5) break;
            }
        }
    });
    // The beaches.
    const shores = globalThis.__SHORES || / shores\b/.test(globalThis.name || '');      // T-052 stage 2: ../coast/ furnishes the beaches
    for (const b of BEACHES) for (let i = 0; i < 90; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * b.r * 0.8, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d, h = ground.inside(x, z) ? ground.at(x, z) : -9; if (h < 0.7 || h > 3 || !clear(x, z, 2) || net.depth(x, z) > -1.2) continue; if (!shores) { add('parasol', x, z, 0, i % 5, h); add('sunbed', x + 1.1, z + 0.3, 1.4, 0, ground.at(x + 1.1, z + 0.3)); add('sunbed', x - 1.1, z + 0.3, 1.4, 0, ground.at(x - 1.1, z + 0.3)); } take(x, z, 2.2); }

    const T = fromText(TREES), trees = []; // T-050 (?grow=1): where downtown's West Park has cut the back of the hill the old wood is gone; index.js names the worker after the line.
    const east = Number(/^woods:(-?\d+)(?: shores)?(?: highway)?(?: desert)?(?: hill)?$/.exec(globalThis.__VH_WOODS || globalThis.name || '')?.[1] ?? Infinity);
    for (let i = 0; i < T.length; i += 6) if (T[i + 1] / 10 < east) trees.push([T[i], T[i + 1] / 10, T[i + 2] / 50, T[i + 3] / 10, T[i + 4] / 100, T[i + 5] / 100]);
    if (HILL) { const free = trees.filter(t => net.depth(t[1], t[3], id => streets[id]?.n !== 'hillS') < -1.4); trees.length = 0; trees.push(...free); }
    for (const [x, yy, z, ry, k] of props.tree) trees.push([k, x, yy, z, k === 0 ? 0.8 : 0.7, ry]);
    // ---- cells of 34 m built at the near level together, sectors of 2 x 2 cells at the middle level
    const group = (size, items) => { const m = new Map(); for (const [x, z, h] of items) { const a = Math.floor(x / size), b = Math.floor(z / size), k = a * 4096 + b; if (!m.has(k)) m.set(k, { key: k, up: Math.floor(a / 2) * 4096 + Math.floor(b / 2), cells: [], houses: [], box: [1e9, -1e9, 1e9, -1e9], y0: 1e9, y1: -1e9 }); const c = m.get(k); if (h) { c.houses.push(place ? place.get(h) : h.id); c.y0 = Math.min(c.y0, h.foot); c.y1 = Math.max(c.y1, h.top + 4); for (const [a, b] of h.q) { c.box[0] = Math.min(c.box[0], a); c.box[1] = Math.max(c.box[1], a); c.box[2] = Math.min(c.box[2], b); c.box[3] = Math.max(c.box[3], b); } } else { const y0 = y(x, z); c.y0 = Math.min(c.y0, y0 - 2); c.y1 = Math.max(c.y1, y0 + 4); c.box[0] = Math.min(c.box[0], x - 2); c.box[1] = Math.max(c.box[1], x + 2); c.box[2] = Math.min(c.box[2], z - 2); c.box[3] = Math.max(c.box[3], z + 2); } } return [...m.values()].sort((a, b) => a.key - b.key); };
    const place = HILL ? new Map(houses.map((h, i) => [h, i])) : null, items = houses.map(h => [h.cx, h.cz, h]); for (const st of streets) if (st.k === 'step') for (let s = 2; s < st.length; s += 6) { const c = along(st, s); items.push([c.x, c.z, null]); } for (const id in props) if (id !== 'tree' && id !== 'palm') for (const e of props[id]) items.push([e[0], e[2], null]);
    const cells34 = group(CELL, items), list = group(CELL * 2, items), index = new Map(cells34.map((c, i) => [c.key, i])); cells34.forEach((c, i) => { c.index = i; for (const h of c.houses) houses[h].cell = i; });
    list.forEach((s, i) => { s.index = i; s.cells = cells34.filter(c => c.up === s.key).map(c => c.index); });
    const cellAt = (x, z) => index.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? -1;
    for (const [x, yy, z, ry, k] of props.palm) trees.push([6, x, yy, z, k, ry]);
    const woods = new Map(); for (const t of trees) { const k = Math.floor(t[1] / WOOD) * 4096 + Math.floor(t[3] / WOOD); if (!woods.has(k)) woods.set(k, { x: (Math.floor(t[1] / WOOD) + 0.5) * WOOD, z: (Math.floor(t[3] / WOOD) + 0.5) * WOOD, trees: [] }); woods.get(k).trees.push(t); }
    return { houses, houseAt, inside, walls, props, features, spans: SPANS, boats: BOATS, trees, cells: cells34, cellAt, sectors: list, woods: [...woods.values()], squares, streets, taken, trades: TRADES };
}
