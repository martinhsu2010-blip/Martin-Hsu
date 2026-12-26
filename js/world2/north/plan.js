// T-046: where everything of the port stands. World metres (x east, z south; the sea is north), from specs/T-046-ref/plan.json.
// Pure numbers, the same on every device: the geometry (jobs.js), the colliders and the checks read this one plan.
import { random } from './geo.js';

export const PORT = { level: 3, x0: -130, x1: 470, face: -2085, back: -1996.5 };
export const BOX = { len: 12.19, high: 2.75, wide: 2.44, tier: 2.77, row: 2.72, bay: 12.75 };
// The roads of the port as they will run (plan.json, corners rounded): nothing solid may stand on them. They are laid later.
export const ROAD = { half: 6.5, radius: 18, main: -1990, west: 10, east: 360, north: -2058 };
export const RAIL = { sea: PORT.face + 4.5, land: PORT.face + 35.5 };          // the two rails of the quay cranes
export const CRANES = [
    { id: 1, x: 42, boom: 0, trolley: 25, hook: 25 }, { id: 2, x: 170, boom: 0, trolley: 9, hook: 31 },
    { id: 3, x: 310, boom: 1.35, trolley: -20, hook: 12 }, { id: 4, x: 420, boom: 0, trolley: -8, hook: 22 }];
export const SHIP = { x: 23.5, z: PORT.face - 18.6, L: 250.5, B: 16, D: 13.2, bays: 12 };
export const TUG = { x: 312, z: PORT.face - 43, turn: 0.35 };
// Yard: two bands of stacks along the quay. Band A lies under the yard gantries with a lane beside the stacks.
export const BANDS = { A: { z: -2041.3, rows: 5 }, B: { z: -2015.2, rows: 4 } };
export const BLOCKS = [[-121, 4], [-60.5, 3], [31, 4], [96, 4], [161, 4], [226, 4], [291, 4], [376, 3], [424.5, 2]];     // west end, bays
export const GANTRY = { z: -2033.7, half: 10.5, high: 19 };
export const GANTRIES = [{ x: -95, row: 6.1, hook: 6 }, { x: 122, row: 6.1, hook: 9.5 }, { x: 252, row: -2.2, hook: 17 }, { x: 395, row: 6.1, hook: 12 }];
export const LANDED = [[120, 13.2, 5, 1], [133, 13.2, 2, 2], [133, 17.4, 7, 1], [262, 13.2, 1, 1], [262, 17.4, 4, 1], [340, 13.2, 3, 1], [389, 13.2, 6, 2], [389, 17.4, 0, 1], [-6, 13.2, 2, 1], [-19, 13.2, 4, 1], [-19, 17.4, 1, 1]];      // x, metres from the edge, livery, height
export const MASTS = [[-65.3, -2045.6], [-16, -2045.6], [89, -2045.6], [154, -2045.6], [219, -2045.6], [284, -2045.6], [370.5, -2045.6], [462, -2045.6], [-65.3, -2000.8], [89, -2000.8], [219, -2000.8], [284, -2000.8], [419.6, -2000.8]];
export const GATES = [{ id: 'main', x: ROAD.west, z: -2013 }, { id: 'east', x: ROAD.east, z: -2013 }];
export const FENCE = { z: -1998.2, x0: PORT.x0 + 1, x1: PORT.x1 - 1, high: 2.5, open: 13 };
export const PAINT_AT = [-170, -2160, 680, 170];        // the map of the lamps' light: x, z, width, depth

const hyp = Math.hypot;
// Metres from a point to the middle line of the port's roads (corners as arcs).
export function roadAt(x, z) {
    const { radius: r, west, east, north, main } = ROAD; let d = Math.abs(z - main);
    const run = (a, b, c, e) => { const t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, hyp(x - a - (c - a) * t, z - b - (e - b) * t)); };
    run(west, main, west, north + r); run(east, main, east, north + r); run(west + r, north, east - r, north);
    for (const [cx, s] of [[west + r, -1], [east - r, 1]]) { const dx = (x - cx) * s, dz = z - (north + r); if (dx >= 0 && dz <= 0) d = Math.min(d, Math.abs(hyp(dx, dz) - r)); }
    return d;
}

let cached = null;
export function plan() {
    if (cached) return cached;
    const rnd = random(4611), pick = n => Math.floor(rnd() * n), Q = PORT.level, boxes = [], tops = {};      // boxes: x, bottom, z, turned, livery
    for (const [band, { z, rows }] of Object.entries(BANDS)) for (const [i, [x0, bays]] of BLOCKS.entries()) {
        // Heights hang together: a block is mostly full, half empty or nearly cleared, with a hole here and there.
        const fill = [4.4, 3.3, 4.6, 2.6, 4.1, 5.0, 3.1, 3.9, 2.4][(i + (band === 'B' ? 4 : 0)) % 9], limit = band === 'A' ? 5 : 4;
        for (let b = 0; b < bays; b++) { const lean = (rnd() - 0.5) * 1.6; for (let r = 0; r < rows; r++) {
            const h = rnd() < 0.07 ? 0 : Math.max(1, Math.min(limit, Math.round(fill + lean + (rnd() - 0.5) * 2.2))), same = rnd() < 0.42 ? pick(8) : -1, x = x0 + BOX.len / 2 + b * BOX.bay, zz = z + r * BOX.row;
            for (let k = 0; k < h; k++) boxes.push([x, Q + k * BOX.tier, zz, pick(2), same < 0 ? pick(8) : same]); tops[`${band}${i}.${b}.${r}`] = h;
        } }
    }
    // Boxes set down under the cranes, waiting for the ship or for the yard.
    for (const [x, d, l, n] of LANDED) for (let k = 0; k < n; k++) boxes.push([x, Q + k * BOX.tier, PORT.face + d, k & 1, (l + k * 3) % 8]);
    const yard = boxes.length, S = SHIP, deck = S.D - 1.1, cargo = [];
    for (let i = 0; i < S.bays; i++) {
        const X = S.x + (i ? 64.6 + (i - 1) * 13.6 : 32), n = i > 10 ? 8 : i > 9 ? 10 : 12, H = [5, 6, 6, 5, 4, 6, 5, 3, 5, 5, 4, 3][i]; cargo.push([X, n]);
        for (let k = 0; k < n; k++) { const h = Math.max(1, H - (rnd() < 0.35 ? 1 : 0) - (rnd() < 0.12 ? 1 : 0)), same = rnd() < 0.25 ? pick(8) : -1; for (let m = 0; m < h; m++) boxes.push([X, deck + 2.05 + m * BOX.tier, S.z + (k - (n - 1) / 2) * 2.5, pick(2), same < 0 ? pick(8) : same]); }
    }
    const aboard = boxes.length;
    for (const c of CRANES) boxes.push([c.x, Q + c.hook - BOX.high, PORT.face - c.trolley, 0, [0, 2, 5, 7][c.id - 1]]);
    for (const g of GANTRIES) boxes.push([g.x, Q + g.hook - BOX.high, GANTRY.z + g.row, 0, [3, 4, 1, 6][GANTRIES.indexOf(g)]]);
    return cached = { boxes, yard, aboard, cargo, tops, solids: solids(boxes, yard) };
}

// Lamps: x, z, radius, colour, strength.
export function POOLS() {
    const L = []; for (const [x, z] of MASTS) L.push([x, z, 56, '255,196,120', 0.78]);
    for (const c of CRANES) for (const d of [-8, 10, 28]) L.push([c.x, PORT.face + d, 34, '255,214,160', 0.62]);
    for (const g of GANTRIES) L.push([g.x, GANTRY.z, 24, '255,232,190', 0.55]);
    for (const g of GATES) L.push([g.x, g.z, 24, '235,240,255', 0.34]);
    for (let x = PORT.x0 + 20; x < PORT.x1; x += 62) L.push([x, PORT.face + 18, 46, '255,205,145', 0.42]);
    L.push([TUG.x, TUG.z, 30, '255,225,190', 0.3]); return L;
}

// What stops cars and people: boxes [x, y, z, half x, half y, half z, turn, kind]. For the physics of the later stage.
function solids(boxes, yard) {
    const Q = PORT.level, out = [], add = (kind, x0, x1, y0, y1, z0, z1, ry = 0) => out.push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, ry, kind]);
    const cols = new Map(); for (let i = 0; i < yard; i++) { const [x, y, z] = boxes[i], k = x + '|' + z; cols.set(k, Math.max(cols.get(k) || 0, y + BOX.high)); }
    const heights = new Map(); for (const [k, top] of cols) { const [x, z] = k.split('|').map(Number), q = x + '|' + top; if (!heights.has(q)) heights.set(q, []); heights.get(q).push(z); }
    for (const [k, list] of heights) { const [x, top] = k.split('|').map(Number); list.sort((a, b) => a - b); let a = list[0], b = a; for (let i = 1; i <= list.length; i++) { if (i < list.length && list[i] - b < BOX.row + 0.1) { b = list[i]; continue; } add('stack', x - BOX.len / 2, x + BOX.len / 2, Q, top, a - BOX.wide / 2, b + BOX.wide / 2); a = b = list[i]; } }
    for (const c of CRANES) for (const z of [RAIL.sea, RAIL.land]) { for (const s of [-1, 1]) { add('crane', c.x + s * 10.2 - 3.6, c.x + s * 10.2 + 3.6, Q, Q + 2.5, z - 0.6, z + 0.6); add('crane', c.x + s * 9 - 0.8, c.x + s * 9 + 0.8, Q + 2.4, Q + 43, z - 0.9, z + 0.9); } add('crane', c.x - 12.5, c.x + 12.5, Q + 2.4, Q + 4.2, z - 0.7, z + 0.7); }
    for (const g of GANTRIES) for (const s of [-1, 1]) { const z = GANTRY.z + s * GANTRY.half; for (const t of [-1, 1]) add('gantry', g.x + t * 4.5 - 1.6, g.x + t * 4.5 + 1.6, Q, Q + 2, z - 0.5, z + 0.5); add('gantry', g.x - 5.2, g.x + 5.2, Q + 1.7, Q + 2.7, z - 0.45, z + 0.45); }
    for (const [x, z] of MASTS) { add('mast', x - 0.9, x + 0.9, Q, Q + 1, z - 0.9, z + 0.9); add('mast', x - 0.26, x + 0.26, Q + 1, Q + 33, z - 0.26, z + 0.26); }
    for (let x = PORT.x0 + 12; x < PORT.x1; x += 24) add('bollard', x - 0.34, x + 0.34, Q, Q + 0.88, PORT.face + 0.75, PORT.face + 1.4);
    for (const [x0, x1, z0, z1] of fences()) add('fence', Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, Q, Q + FENCE.high, Math.min(z0, z1) - 0.06, Math.max(z0, z1) + 0.06);
    for (const g of GATES) { const w = g.id === 'main'; for (const s of [-1, 1]) for (const d of [-3.4, 3.4]) add('gate', g.x + s * 8.2 - 0.25, g.x + s * 8.2 + 0.25, Q, Q + 6.6, g.z + d - 0.25, g.z + d + 0.25); if (w) add('gate', g.x - 19.5, g.x - 9.4, Q, Q + 3.9, g.z - 3.4, g.z + 3.4); else add('gate', g.x + 9.2, g.x + 11.8, Q, Q + 3, g.z - 1.6, g.z + 1.6); }
    for (const p of THINGS()) add(p.kind, p.x - p.w / 2, p.x + p.w / 2, Q, Q + p.h, p.z - p.d / 2, p.z + p.d / 2);
    add('ship', SHIP.x, SHIP.x + SHIP.L * 0.9, -2, SHIP.D, SHIP.z - SHIP.B, SHIP.z + SHIP.B); add('tug', TUG.x - 14, TUG.x + 13, -1, 3, TUG.z - 4.6, TUG.z + 4.6, TUG.turn);
    return out;
}
// Runs of fence: x from, x to, z from, z to. Open at the two gates, wide enough for the view from there.
export function fences() {
    const { z, x0, x1, open } = FENCE, Z = PORT.face + 3; return [[x0, ROAD.west - open - 9, z, z], [ROAD.west + open + 9, ROAD.east - open - 9, z, z], [ROAD.east + open + 9, x1, z, z], [x0, x0, Z, z], [x1, x1, Z, z]];
}
// Loose things on the quay and beside the stacks. Hatch covers of the ship lie under the back of the cranes.
export function THINGS() {
    const T = [], add = (kind, x, z, w, h, d, o = {}) => T.push({ kind, x, z, w, h, d, ...o }), F = PORT.face;
    for (const [x, n] of [[96, 3], [226, 2], [374, 2]]) add('hatch', x, F + 26 - 14.5, 12.4, n * 0.75, 11, { n });
    for (const [x, z] of [[64, RAIL.land + 2.2], [67.6, RAIL.land + 2.3], [198, RAIL.land + 2.2], [338, RAIL.land + 2.4], [446, RAIL.land + 2.2], [-40, F + 11]]) add('bin', x, z, 2.4, 1.1, 1.6);
    for (const [x, z] of [[206, RAIL.land + 2.3], [208.2, RAIL.land + 2.1], [-52, F + 12], [-49.6, F + 12.4], [349.5, -2030], [349.5, -2027.5]]) add('pallet', x, z, 1.2, 0.5, 1.1);
    for (const [x, z, c] of [[211, RAIL.land + 2.2, 0x2a5d86], [211.7, RAIL.land + 1.9, 0x2a5d86], [211.3, RAIL.land + 2.7, 0xb03a26], [-46.8, F + 12.2, 0x2f6e4f], [349.2, -2025, 0x2a5d86], [350, -2024.8, 0xe0a823]]) add('drum', x, z, 0.6, 0.9, 0.6, { c });
    for (let i = 0; i < 12; i++) add('barrier', 252 + i * 3.1, RAIL.land + 2.1, 2.9, 0.85, 0.55, { odd: i % 2 });
    add('spreader', -88, F + 13, 12, 1, 2.4); add('spreader', -88, F + 17.5, 12, 1, 2.4);
    return T;
}
