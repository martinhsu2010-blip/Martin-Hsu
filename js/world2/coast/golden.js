// T-052 stage 1: the beach of Golden Shore (../westcoast/): where it lies and what stands on it. Pure numbers.
import { makeShore, noise } from './shore.js';

const hyp = Math.hypot, ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export const FILES = ['coast/shore.js', 'coast/golden.js', 'coast/things.js', 'coast/worker.js', 'coast/jobs.js', 'coast/sand.js', 'coast/sea.js', 'coast/index.js', 'coast/light.js', 'coast/people.js'];
let shore = null, ground = null;
export const LIP = 1.2;      // metres from the promenade down to the sand
// Called by ../westcoast/land.js with what it knows of its beach.
export const bind = g => { ground = g; };
export function beach() {
    if (shore) return shore; const { SAND, sandX, inside, groundY, pierAt } = ground, z0 = SAND[0][1] + 1e-4, z1 = SAND.at(-1)[1] - 1e-4;
    const outer = z => { let a = sandX(z) + 30, b = a; while (inside(b + 1, z)) b += 1; a = b; b += 1; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (inside(m, z)) a = m; else b = m; } return a - 0.02; };
    return shore = makeShore({ z0, z1, rows: SAND.slice(1, -1).map(p => p[1]), inner: z => sandX(z) + LIP, outer, base: (x, z) => groundY(x, z) - 0.1, calm: (x, z) => pierAt(x, z, 1) ? 0 : pierAt(x, z, 7) ? 0.4 : 1, seed: 3 });
}
// The sheet of the sea that is made anew: from the inner edge to x1, from z0 to z1 (metres).
export const SEA = { x0: 1984, x1: 2330, over: 40 };

// ---- what stands on the sand. { k, x, z, ry, r (room it takes), i (variety), ... }; `heavy` things are built into the city's own
// blocks and stop a car, light ones (light.js) are knocked away by it.
export const LIGHT = ['umbrella', 'lounger', 'chair', 'towel', 'cooler', 'bag'];
let things = null;
export function layout() {
    if (things) return things; const S = beach(), { sandX, pierAt } = ground, heavy = [], light = [], groups = [], taken = [];
    const free = (x, z, r) => !pierAt(x, z, r + 1) && taken.every(t => hyp(t[0] - x, t[1] - z) > t[2] + r), put = (list, k, x, z, ry, r, o = {}) => { const q = { k, x, z, ry, y: S.yAt(x, z), r, i: Math.floor(noise(x, z, 21) * 1000), ...o }; list.push(q); if (r) taken.push([x, z, r]); return q; }, zA = S.zs[0], zB = S.zs.at(-1), E = Math.PI / 2;
    // The bar on the widest stretch, near the pier; towers every 105 m on the berm; courts, racks, showers, bins by the promenade.
    { const z = 1096, x = sandX(z) + 13; put(heavy, 'bar', x, z, E, 8.5); }
    { const z = 1318, x = sandX(z) + 14; put(heavy, 'bar', x, z, E, 8.5, { i: 1 }); }
    for (let z = zA + 48, i = 0; z < zB - 30; z += 105, i++) { const x = S.waterline(z) - 13; if (free(x, z, 5) && x - sandX(z) > 9) put(heavy, 'tower', x, z, E, 5.2, { i }); }
    for (const z of [930, 990, 1386, 1470]) { const x = (sandX(z) + S.waterline(z)) / 2 - 4; if (free(x, z, 10)) { put(heavy, 'net', x, z, 0, 0); taken.push([x - 4.5, z, 5.5], [x + 4.5, z, 5.5]); groups.push({ k: 'play', x, z, r: 5 }); } }
    for (const z of [905, 1030, 1110, 1262, 1345, 1440]) { const x = sandX(z) + 6; if (free(x, z, 2.4)) put(heavy, 'rack', x, z, E, 2.4); }
    for (let z = zA + 20, i = 0; z < zB - 12; z += 47, i++) { const x = sandX(z) + 2.6; if (free(x, z, 1)) put(heavy, 'shower', x, z, E, 1.1); }
    for (let z = zA + 9, i = 0; z < zB - 6; z += 31, i++) { const x = sandX(z) + 2.1; if (free(x, z, 0.6)) put(heavy, 'bin', x, z, E, 0.6, { i }); }
    // Grass on the dunes.
    for (let z = zA + 4; z < zB - 4; z += 1.95) for (let d = 1.8; d < 21; d += 1.95) { const x = sandX(z) + d + 1.4 * noise(d, z, 31), Z = z + 1.4 * noise(z, d, 32), h = S.dune(x, Z); if (h > 0.17 && noise(x / 3, Z / 3, 33) < 0.2 + 0.8 * h && free(x, Z, 0.5)) put(heavy, 'grass', x, Z, 6 * noise(x, Z, 34), 0, { s: 0.75 + 0.5 * noise(x, Z, 35) }); }
    // The wrack line: shells, pebbles and weed where the highest waves end.
    for (let z = zA + 6; z < zB - 6; z += 2.6) { const x = S.waterline(z) - 5.1 - 1.7 * noise(z / 6, 1, 41); if (!pierAt(x, z, 1)) put(heavy, 'shells', x, z, 6 * noise(x, z, 42), 0); }
    // Camps: umbrella with loungers, chairs or towels round it, towards the water; denser near it and near the bars.
    for (let z = zA + 14, j = 0; z < zB - 10; z += 6.6, j++) {
        const a = sandX(z), w = S.waterline(z), n = Math.floor((w - a - 26) / 7.2); for (let i = 0; i <= n; i++) {
            const x = w - 13.5 - i * 7.2 - 2.6 * noise(i, j, 51), Z = z + 3 * (noise(i, j, 52) - 0.5), v = noise(i, j, 53), full = 0.62 - 0.05 * i + 0.25 * Math.exp(-(((Z - 1100) / 90) ** 2)); if (v > full || !free(x, Z, 2.7) || S.dune(x, Z) > 0.12) continue; taken.push([x, Z, 2.7]);
            const kind = Math.floor(noise(i, j, 54) * 4), ry = E + 0.7 * (noise(i, j, 55) - 0.5), c = Math.cos(ry), s = Math.sin(ry), at = (u, q) => [x + u * c + q * s, Z - u * s + q * c], add = (k, u, q, t, o = {}) => { const p = at(u, q); return put(light, k, p[0], p[1], ry + t, 0, { hue: Math.floor(noise(p[0], p[1], 56) * 97), ...o }); }, seats = [];
            if (kind < 3 || v < 0.2) add('umbrella', 0, -0.35, noise(i, j, 57) * 6);
            const tilt = q => 0.16 * (noise(i + q, j, 58) - 0.5);
            if (kind === 0) { seats.push(add('lounger', -0.85, 0.35, tilt(1))); if (v > 0.12) seats.push(add('lounger', 0.85, 0.35, tilt(2))); }
            else if (kind === 1) { seats.push(add('chair', -0.8, 0.3, 0.12 + tilt(1))); seats.push(add('chair', 0.8, 0.3, -0.12 + tilt(2))); }
            else { seats.push(add('towel', -0.85, 0.5, tilt(1))); if (v > 0.15) seats.push(add('towel', 0.75, 0.6, tilt(2))); if (v > 0.4) seats.push(add('towel', 2.0, 0.3, 0.2 + tilt(3))); }
            if (noise(i, j, 59) < 0.6) add('cooler', kind === 0 ? 1.75 : -1.75, -0.35, tilt(4)); if (noise(i, j, 60) < 0.7) add('bag', 0.25, -1.0, 2 * tilt(5));
            groups.push({ k: 'camp', x, z: Z, r: 3, seats });
        }
    }
    return things = { heavy, light, groups };
}
export const dropLayout = () => { things = null; };
