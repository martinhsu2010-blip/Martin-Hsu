// T-059 stage B: where people walk, wait, eat and sit in the desert, for ../../people/ (see people/places.js for what a place is): the pavements of
// Dust Creek and its zebras, the diner, the filling station and the motel, a few at the camp, the homes, the drive-in and the ranch.
import { ROAD, near, gapOf, edgeAt } from '../plan.js';
import { along } from '../line.js';
import { groundAt, floorAt } from '../land.js';
import { ZEBRAS, KERB, FRONT, yardAt, slabAt, yards } from './plan.js';

// How many are about, a part of what a full street holds: by day and at night.
const BUSY = { oldtown: [0.2, 0.15], south1: [0.22, 0.17], south2: [0.17, 0.12], south3: [0.18, 0.1], north2: [0.18, 0.1], diner: [0.3, 0.26], fuel: [0.2, 0.12], motel: [0.24, 0.14], feed: [0.08, 0.01], camp: [0.14, 0.08], stand: [0.1, 0.02], homes: [0.08, 0.02], junk: [0.03, 0], cinema: [0.05, 0.16], mine: [0.015, 0], ranch: [0.04, 0.01] };
const MAIN = [192, 762], TOWN = new Set(['oldtown', 'south1', 'south2', 'south3', 'north2']);
// On the side of the main street where there is no yard: a strip beside the paving, so that no pavement ends in the open.
const strip = h => h.r === ROAD.main && h.q > MAIN[0] && h.q < MAIN[1] ? h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1) : 1e9;
export function place(plan, walls, zebra) {
    const solids = [], things = [...plan.things]; const put = (x, z, hx, hz, ry, y0, y1) => { if (Math.max(hx, hz) < 0.36 && y1 - y0 > 1) things.push(x, z, Math.max(hx, hz) + 0.12); else solids.push(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry); }; for (let i = 0; i < plan.solids.length; i += 7) put(...plan.solids.subarray(i, i + 7)); for (const w of walls) if (!w.of) put(...w);
    const crossings = ZEBRAS.map((q, i) => { const p = along(ROAD.main, q), end = s => { const y = yards.find(y => y.r === ROAD.main && y.s === s && q > y.q0 && q < y.q1), u = s * (y && slabAt(y, q, KERB + 0.5) ? KERB : edgeAt(ROAD.main, q, s) + 0.4); return [p.x + p.nx * u, p.z + p.nz * u]; }; return { a: end(-1), b: end(1), half: 1.5, go: () => zebra(i) }; });
    const B = [1e9, 1e9, -1e9, -1e9]; for (const y of yards) for (const q of [y.q0, (y.q0 + y.q1) / 2, y.q1]) for (const u of [0, y.deep]) { const p = along(y.r, q), x = p.x + p.nx * y.s * u, z = p.z + p.nz * y.s * u; B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], z); B[2] = Math.max(B[2], x); B[3] = Math.max(B[3], z); }
    const busy = (x, z, night) => { const h = yardAt(x, z), b = h.e < 1 && TOWN.has(h.y.name) && h.u > FRONT + 5 ? [0.05, 0.02] : h.e < 1 ? BUSY[h.y.name] : h.e < 40 ? [0.12, 0.05] : [0.03, 0]; return b[0] + (b[1] - b[0]) * night; };
    return {
        box: B, solids: [Float32Array.from(solids)], prisms: [], things, crossings, seats: plan.seats, tables: plan.tables, doors: plan.doors, cafes: plan.cafes, lamps: plan.lamps, beaches: [],
        floorAt: (x, z) => floorAt(x, z) ?? groundAt(x, z),
        walkAt(x, z) {
            const h = yardAt(x, z); if (h.e < -0.4) { const { y, q, u } = h; if (TOWN.has(y.name)) return u > KERB + 0.1 && (u < FRONT || slabAt(y, q, FRONT - 0.5) || u < FRONT + 11); if (y.bays.some(b => q > b[0] - 0.3 && q < b[1] + 0.3 && u > b[2] - 0.2 && u < b[3] + 0.1)) return false; return u > edgeAt(y.r, q, y.s) + 1.1 && !(y.name === 'cinema' && u > 72); }
            let e = 1e9; for (const n of near(x, z)) e = Math.min(e, strip(n)); return e > 0.7 && e < 3.2 && gapOf(near(x, z)) > 0.6;
        },
        route: (x, z) => { const h = yardAt(x, z); return h.e < 0 && (TOWN.has(h.y.name) || slabAt(h.y, h.q, h.u)) ? 'pavement' : 'park'; },
        // Rather along the fronts than over the open yard.
        like: (x, z) => { for (const c of crossings) for (const e of [c.a, c.b]) if (Math.abs(e[0] - x) < 4 && Math.abs(e[1] - z) < 4) return 2.4; const h = yardAt(x, z); return h.e < 0 && slabAt(h.y, h.q, h.u) ? 0.7 : h.e > 0 ? -0.6 : 0; },
        busy, base: 0.1, glow: (x, z) => { const h = yardAt(x, z); return h.e < 0 && (TOWN.has(h.y.name) || h.y.top === 'asphalt') ? 0.22 : 0; }, cast: 'west', lean: true, spare: [1, 1]
    };
}
// Near enough to a place for its people.
export function holds(x, z, m = 0) { if (yardAt(x, z).e < 45 + m) return true; for (const h of near(x, z)) if (h.r === ROAD.main && h.q > 40 && h.q < 900 && h.d < 60 + m) return true; return false; }
