// T-050 stage 2: what ../oldtown/ needs to plan and to build the uptown quarter: its bounds and manner, the church square,
// what the ground is made of. Loaded by build.js only.
import * as U from './land.js';
import { STREETS as LINES, ROADS, OUT, MINSTER, EDGE, OUTLINES, BRIDGES, base, covers, inside, onRoad, ground, KERB, inEstate } from './land.js';
import { PATHS, ESTATE, HILL, gateway } from './map.js';

// Nothing of ../oldtown but land.js may be imported here: its files read TOWN when they are loaded (see build.js).
for (const s of ROADS) { s.bare = true; s.soft = s.id === 'villa-road' || s.id === 'hill-gate'; s.plain = s.id === 'hill-gate'; }
const SQUARES = [{ id: 'minster', x: MINSTER.x, z: MINSTER.z, r: 49 }, { id: 'close', x: MINSTER.church - 1, z: MINSTER.z - 2, r: 21 }], SQ = Object.fromEntries(SQUARES.map(s => [s.id, s]));
const DIAG = Math.SQRT1_2, half = (x0, x1, z0, z1) => Math.max(x1 - x0, z1 - z0) * DIAG;
const slope = (x, z, r = 1.5) => Math.hypot(base(x + r, z) - base(x - r, z), base(x, z + r) - base(x, z - r)) / (2 * r);
// The sides of the outlines: [a, b, inward normal, offset].
const SIDES = OUTLINES.flatMap(P => { let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); const s = Math.sign(A); return P.map((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * s, nz = (b[0] - a[0]) / l * s; return { a, b, nx, nz, c: nx * a[0] + nz * a[1], turn: s, strip: P === OUTLINES[1] }; }); });
// The two outlines meet at z 372: each has its own side of that line.
const own = (e, z) => e.strip === z < 372;
const crosses = (e, x0, x1, z0, z1) => { let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[e.a[0], e.b[0] - e.a[0], x0, x1], [e.a[1], e.b[1] - e.a[1], z0, z1]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; } let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; } return true; };
// Soil between the vines, meadow, the stone of steep banks, steps.
let EARTH, MEADOW, LAWN, DRY, GRAVEL;
function floor(P, STUFF) {
    let x = 0, z = 0; for (const p of P) { x += p[0] / P.length; z += p[1] / P.length; }
    const s = slope(x, z);
    if (inside(x, z) > 0.2) return s > 0.75 ? DRY : STUFF.setts;
    return z < 640 ? LAWN : x < -775 && z > 700 && z < 1190 ? EARTH : MEADOW;
}
const strip = (add, line, w, m, rank) => { for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w; add([[a[0] + nx, a[1] + nz, 0], [b[0] + nx, b[1] + nz, 0], [b[0] - nx, b[1] - nz, 0], [a[0] - nx, a[1] - nz, 0]], m, rank); add(Array.from({ length: 8 }, (_, k) => [b[0] + w * Math.cos(k * Math.PI / 4), b[1] + w * Math.sin(k * Math.PI / 4), 0]), m, rank); } };

export const TOWN = {
    ...U, EDGE, QUAY: { off: 0, from: 0, line: 2 }, south: () => EDGE.north, SQUARES, SQ, STREETS: [...LINES, ...OUT, ...ROADS], inside, APRONS: [], HEADS: [], onRoad, ground, JOINS: [], base,
    seed: 20271226, floors: 2.7, roofs: ['tile', 'tile', 'tile', 'tile', 'brown', 'slate'],
    arcade: { square: 'minster', r0: MINSTER.front, r1: MINSTER.back, deep: 3.4, arms: [[-73, -17], [17, 73], [212, 252]], count: [3, 3, 2], floors: 4, roof: 'tile' },
    sect: { nx: 2, nz: 5, x0: -926, z0: 200, w: 189, d: 221 },
    lies: (x0, x1, z0, z1) => covers((x0 + x1) / 2, (z0 + z1) / 2) > -half(x0, x1, z0, z1) - 1,
    // Cells of the ground: small where it bends, at the outline and where the water runs.
    finer(x0, x1, z0, z1, bent) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, S = x1 - x0; if (S > 8.1 || S > 4.1 && covers(x, z) < half(x0, x1, z0, z1)) return true; return bent(x0, x1, z0, z1) > (S < 3 ? 0.1 : inside(x, z) > -10 ? 0.035 : 0.05); },
    trim(P, clip) {
        const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1])), z = (z0 + z1) / 2; let cut = false;
        // Where the outline turns inwards two cuts would take too much: such a cell stays whole.
        const met = SIDES.filter(e => own(e, z) && crosses(e, x0, x1, z0, z1)); if (met.some(e => met.some(o => o !== e && o.a[0] === e.b[0] && o.a[1] === e.b[1] && o.nx * (e.a[0] - o.a[0]) + o.nz * (e.a[1] - o.a[1]) < -0.05))) return P;
        for (const e of met) { P = clip(P, e.nx, e.nz, e.c, 0); cut = true; if (P.length < 3) return P; }
        return cut || covers((x0 + x1) / 2, z) > 0 ? P : [];
    },
    bridged: (s, i) => { const m = (s.s[i] + s.s[i + 1]) / 2; return BRIDGES.find(b => b.street === s && m > b.s0 && m < b.s1); },
    floor,
    zones(add, disc) {
        const c = MINSTER; for (const [r, m, n] of [[7.6, 'dark', 20], [17, 'pale', 28], [27, 'warm', 40], [32.4, 'pale', 40], [48, 'slabs', 48]]) add(disc(c, r, n), m, 1);
        add([[c.church - 24, c.z - 17, 0], [c.church + 22, c.z - 17, 0], [c.church + 22, c.z + 11, 0], [c.church - 24, c.z + 11, 0]], 'pale', 1);
        // The court of the estate, cut out along its walls so that the ground steps down behind them, and its drive.
        const e = ESTATE, at = (u, v) => [e.x + u * Math.cos(e.ry) + v * Math.sin(e.ry), e.z - u * Math.sin(e.ry) + v * Math.cos(e.ry), 0], court = (a, b, c, d) => add([at(a, c), at(b, c), at(b, d), at(a, d)], GRAVEL, 1);
        for (const t of [-0.03, 0.05]) { court(-e.hu - t, e.hu + t, -e.hv - t, e.hv + t); court(e.gate[0] - t, e.gate[1] + t, -e.hv - e.drive, -e.hv + 1); }
        if (gateway) add(gateway, null, 0);
        for (const p of PATHS) strip(add, p, 1.3, 'gravel', 2);
    },
    // The outline goes down into the land.
    edge(g, id, sectorOf) {
        // Open land is lit as one round surface, not facet by facet.
        for (let i = 0; i < g.count; i++) { if (g.nor[i * 4 + 1] < 30 || ![EARTH, MEADOW, LAWN].some(m => m.l === g.mat[i * 4] && m.p === g.mat[i * 4 + 3])) continue; const x = g.pos[i * 3], z = g.pos[i * 3 + 2], nx = base(x - 1.2, z) - base(x + 1.2, z), nz = base(x, z - 1.2) - base(x, z + 1.2), l = Math.hypot(nx, 2.4, nz); g.nor[i * 4] = Math.round(nx / l * 127); g.nor[i * 4 + 1] = Math.round(2.4 / l * 127); g.nor[i * 4 + 2] = Math.round(nz / l * 127); }
        for (const e of SIDES) {
            if (e.a[0] === EDGE.east && e.b[0] === EDGE.east) continue;
            const l = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), n = Math.max(1, Math.round(l / 6)), at = k => { const x = e.a[0] + (e.b[0] - e.a[0]) * k / n, z = e.a[1] + (e.b[1] - e.a[1]) * k / n; return [x, base(x, z) - (onRoad(x, z) ? KERB : 0), z]; };
            for (let k = 0; k < n; k++) { let a = at(k), b = at(k + 1); const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2; if (sectorOf(mx, mz) !== id || !own(e, mz) || covers(mx + e.nx * -3, mz + e.nz * -3) > 0) continue; if (e.turn > 0) [a, b] = [b, a]; const low = mz < 430 ? 3.4 : HILL && mx < -840 ? 7 : 1.6;      // the mountain lies lower there than the old land did
                g.panel([a[0], a[1] - low, a[2]], [b[0], b[1] - low, b[2]], b, a, DRY); }
        }
    },
    // From far away: the land in squares of 12 m, finer where the rows of vines stand on it.
    sheet(g, [X0, X1, Z0, Z1], STUFF) {
        const S = X1 < -700 && Z0 > 600 ? 6.3 : 12, low = 0.55, V = (x, z) => [x, base(x, z) - low, z];
        for (let x = X0; x < X1 - 0.1; x += S) for (let z = Z0; z < Z1 - 0.1; z += S) { const u = Math.min(X1, x + S), w = Math.min(Z1, z + S); if (covers((x + u) / 2, (z + w) / 2) < 1) continue; g.panel(V(x, w), V(u, w), V(u, z), V(x, z), floor([[x, z], [u, w]], STUFF)); }
    },
    // Kinds of trees of its own: set by build.js before ../oldtown/props.js is loaded.
    trees: () => ({}),
    dress({ tile, L }, furnish) { EARTH = tile(L.PLASTER, 0x9c9b62, 60); MEADOW = tile(L.GRASS, 0xfff6d8, 52); LAWN = tile(L.GRASS, 0xffffff, 46); DRY = tile(L.ASHLAR, 0xb3a68f, 26); GRAVEL = tile(L.PLASTER, 0xdccba6, 14); this.squares = furnish; }
};
