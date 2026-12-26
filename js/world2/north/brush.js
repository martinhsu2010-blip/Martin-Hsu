// T-049: tall grass with seed heads, wild flowers, ferns and shrubs along the roads of the north coast, on the bank and under the trees.
// Where they stand is planned once, in the worker; index.js draws those round the eye. A tuft is a handful of blades, each a bent
// strip shaped in the vertex shader (material.js). Nothing here can be bumped into.
import { KIND, Mesh, random, lump } from './geo.js';
import { land, bankY } from './land.js';
import { nearest, paved } from './net.js';
import { slopeOf } from './roads.js';
import { views, patch, soil } from './trees.js';

const hyp = Math.hypot;
export const PLANT = { GRASS: 0, SEED: 1, FLOWER: 2, FERN: 3, SHRUB: 4 }, HIGH = [0.4, 0.7];      // HIGH: a size of 0 is 0.4 m, of 255 1.1 m
export const CELL = 16, FIELD = { x0: -800, z0: -2016, nx: 104, nz: 29 };
const BAND = 44, DENSE = 3.3, STEP = 2;

// Blades for one tuft: number, height along it, side, a random number. fine: with a bend, else two pieces.
export function blades(count, fine) {
    const B = [], I = [], rows = fine ? [0, 1, 2] : [0, 2]; for (let b = 0; b < count; b++) { const r = (b * 0.61803 + 0.137) % 1, i0 = B.length / 4; for (const k of rows) for (const s of [-1, 1]) B.push(b, k, s, r); B.push(b, 3, 0, r); for (let k = 0; k < rows.length - 1; k++) { const a = i0 + k * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } const a = i0 + rows.length * 2 - 2; I.push(a, a + 1, a + 2); }
    return { blade: new Float32Array(B), index: new Uint16Array(I) };
}
// Returned as a mesh (the shrub) with at (x, y, z, dryness), mark (kind, size, turn, rank) for every plant and cells, the first of each cell.
export function* brush() {
    const { net } = land, { main, knoll, old } = net, F = FIELD, rnd = random(40961), V = views(), all = [main, knoll, ...Object.values(old)], W = F.nx * CELL / STEP, H = F.nz * CELL / STEP, D = new Float32Array(W * H).fill(99);
    // Metres to the edge of the nearest road on a grid of 2 m; of the two lanes from Knoll only their first part.
    for (const L of all) { yield; const end = L === old.windridge || L === old.northgate ? 170 : L.len, r = Math.ceil((BAND + L.half) / STEP); let last = -9; for (let i = 0; i <= L.n && L.s[i] < end; i++) { if (L.s[i] - last < 1.5) continue; if (i % 40 === 39) yield; const more = i ? L.s[i] - last : 0; last = L.s[i]; for (let q = 0; q < Math.max(1, more); q += 2) { const x = L.x[i] - L.tx[i] * q, z = L.z[i] - L.tz[i] * q, a = Math.round((x - F.x0) / STEP), b = Math.round((z - F.z0) / STEP); for (let v = Math.max(0, b - r); v <= Math.min(H - 1, b + r); v++) for (let u = Math.max(0, a - r); u <= Math.min(W - 1, a + r); u++) { const d = Math.sqrt((F.x0 + u * STEP - x) ** 2 + (F.z0 + v * STEP - z) ** 2) - L.half, k = v * W + u; if (d < D[k]) D[k] = d; } } } }
    const A = [], M = [], cells = new Uint32Array(F.nx * F.nz + 1);
    for (let c = 0; c < F.nx * F.nz; c++) {
        cells[c] = A.length / 4; if (c % 4 === 3) yield; const cx = F.x0 + c % F.nx * CELL, cz = F.z0 + Math.floor(c / F.nx) * CELL; let least = 99; for (let v = 0; v <= 8; v++) for (let u = 0; u <= 8; u++) least = Math.min(least, D[Math.min(H - 1, (cz - F.z0) / STEP + v) * W + Math.min(W - 1, (cx - F.x0) / STEP + u)]); if (least > BAND) continue;
        const near = all.filter(L => nearest(L, cx + 8, cz + 8).d < L.half + 16), joins = net.junctions.filter(j => hyp(j.x - cx - 8, j.z - cz - 8) < 70);
        for (let i = 0; i < CELL * CELL * DENSE; i++) {
            const x = cx + rnd() * CELL, z = cz + rnd() * CELL, a = rnd(), b = rnd(), s = rnd(), t = rnd(), rank = rnd(); let d = D[Math.floor((z - F.z0) / STEP) * W + Math.floor((x - F.x0) / STEP)]; if (d > BAND || d < -2.5) continue;
            const wood = patch(x, z), tuft = 0.5 + 0.5 * Math.sin(x * 0.21 + 2 * Math.sin(z * 0.13)) * Math.sin(z * 0.19 + 1.4 * Math.sin(x * 0.11)), keep = d < 9 ? 0.55 + 0.6 * tuft : (0.10 + 0.32 * tuft) * (1.15 - d / BAND) * (0.6 + 0.8 * wood) * (x > -240 && x < 560 && z < -1900 ? 1.7 : 1); if (a > keep) continue;
            if (d < 5) { d = 99; for (const L of near) d = Math.min(d, nearest(L, x, z, true).d - L.half); if (d < 0.45) continue; } if (joins.length && (joins.some(j => paved(j, x, z)) || V.corner(x, z) < 1) || V.sign(x, z) < (V.post(x, z) < 20 ? 2.6 : 0.6)) continue;
            const f = soil(x, z); if (!f) continue; const w = f === bankY && nearest(main, x, z).d - main.half; if (f === bankY && w < 2.3) continue; const n = slopeOf(f, x, z); if (n[1] < 0.66) continue;
            // Joins again, a little wider: the rounded corners have a rim of gravel.
            if (joins.some(j => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(q => paved(j, x + q[0], z + q[1])))) continue;
            const bloom = Math.sin(x * 0.071 + 5) * Math.sin(z * 0.083 + 1.7), shade = d > 7 && wood > 0.45, shrub = d > 2.6 && b < 0.022 && V.sign(x, z) > 3.2 && (!joins.length || V.corner(x, z) > 2.5), kind = shrub ? PLANT.SHRUB : shade && b < 0.26 ? PLANT.FERN : b < 0.30 + (bloom > 0.15 ? 0.16 : 0) && b > 0.26 ? PLANT.FLOWER : b > 0.66 ? PLANT.SEED : PLANT.GRASS, y = f(x, z), high = d < 1.6 ? 0.28 : 1;
            A.push(x, y - 0.03, z, Math.min(1, Math.max(0, (y - 10) / 40 + (1 - n[1] - 0.035) * 3 + 0.25 * (tuft - 0.5)))); M.push(kind, Math.round(255 * high * Math.min(1, 0.15 + 0.45 * s + 0.5 * s * tuft)), Math.floor(t * 256), Math.floor(rank * 256));
        }
    }
    cells[F.nx * F.nz] = A.length / 4;
    // The shrub: three lumps close to the ground, a metre and a half across.
    const g = new Mesh(1), q = random(99); g.of(KIND.LEAF, () => { for (const [x, y, z, r] of [[0, 0.42, 0, 0.62], [0.55, 0.28, 0.2, 0.44], [-0.4, 0.3, -0.36, 0.5]]) lump(g, x, y, z, r, 6, 3, q, [0x5c6e33], 0.9, 0.22, 0); });
    const v = g.done(); v.at = new Float32Array(A); v.mark = new Uint8Array(M); v.cells = cells; return v;
}
