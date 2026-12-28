// T-052 stage 2: the island's shore as numbers. Builds the whole default world without a browser, follows the line where the land
// meets the sea once round the island, evens it out and writes js/world2/coast/ring.js: every 8 m a point, the direction to the
// sea, how wide the sand is, how much the sea breaks there; and the list of the beaches (strands).
// node tools/world2/shores_plan.mjs [--print]     run it again when the shore itself is changed.
import { writeFileSync } from 'node:fs';
export async function world() {
    globalThis.__VH_EAST = true; globalThis.__COAST = true; const at = f => import(`../../js/world2/${f}.js`);
    const [{ bakeTerrain, GRID }, { ROADS2, JUNCTIONS, DECKS }] = await Promise.all([at('terrain'), at('roads')]), [BAY, RESORT, TOKYO, WEST, FOREST, NORTH, GROW, EAST, RIVER, OLD, UP] = await Promise.all(['bay/land', 'resort/land', 'tokyo/land', 'westcoast/land', 'forest/land', 'north/land', 'grow/land', 'east/land', 'river/world', 'oldtown/land', 'uptown/land'].map(at));
    OLD.join(UP.joints()); const NC = WEST.cut(TOKYO.cut(ROADS2, JUNCTIONS, DECKS)), flags = { cbd: true, tokyo: true, west: true }, NET = FOREST.cut(NC, flags), t = bakeTerrain({ roads: NC.roads, junctions: NC.junctions });
    RIVER.dig(t); OLD.dig(t, NC.roads); BAY.dig(t); RESORT.dig(t); TOKYO.dig(t, NC.roads); WEST.dig(t, NC.roads); EAST.dig(t, EAST.cut(NC).roads); FOREST.dig(t, { flags, TOKYO, WEST, net: NC, decks: NC.decks }); GROW.dig(t); UP.dig(t); NORTH.dig(t, { net: NET, flags });
    const net = EAST.cut(NORTH.cut(NET, t)); let landAt = t.heightAt; for (const C of [RESORT, TOKYO, WEST, FOREST, NORTH, EAST]) landAt = C.withTown(landAt);
    return { terrain: t, GRID, net, landAt, BAY, RESORT, TOKYO, WEST, FOREST, NORTH, EAST };
}
const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, STEP = 8;
// Mouths of the canal of the bay city: the shore goes straight across them.
const DAMS = [[380, 2310, 470, 2390], [1370, 2390, 1450, 2350]], off = (a, b, c, d, x, z) => { const u = c - a, w = d - b, t = clamp(((x - a) * u + (z - b) * w) / (u * u + w * w || 1), 0, 1); return hyp(x - a - u * t, z - b - w * t); };
// The line between sea and land on a grid of 4 m, clockwise as seen on the map.
function trace(h) {
    const S = 4, x0 = -1800, z0 = -2240, nx = 1031, nz = 1221, H = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * S, z = z0 + j * S; H[j * nx + i] = DAMS.some(d => off(...d, x, z) < 7) ? 3 : h(x, z); }
    const flood = (from, go) => { const on = new Uint8Array(nx * nz), st = [from]; on[from] = 1; while (st.length) { const k = st.pop(), i = k % nx, j = (k - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b, m = q * nx + p; if (p >= 0 && q >= 0 && p < nx && q < nz && !on[m] && go(m)) { on[m] = 1; st.push(m); } } } return on; }, sea = flood(0, k => H[k] < 0), land = flood(-z0 / S * nx - x0 / S, k => !sea[k]), F = H.map((v, k) => land[k] ? Math.max(v, 0.02) : sea[k] ? v : -0.5);
    const P = new Map(), next = new Map(); for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => F[b * nx + a]), keys = [(j * nx + i) * 2, (j * nx + i + 1) * 2 + 1, ((j + 1) * nx + i) * 2, (j * nx + i) * 2 + 1], out = [], into = [];
        for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; if (v[e] > 0 === v[f] > 0) continue; const t = v[e] / (v[e] - v[f]); P.set(keys[e], [x0 + (c[e][0] + (c[f][0] - c[e][0]) * t) * S, z0 + (c[e][1] + (c[f][1] - c[e][1]) * t) * S]); (v[e] > 0 ? out : into).push(keys[e]); }
        out.forEach((k, n) => next.set(k, into[n]));
    }
    let best = []; const seen = new Set(); for (const k of next.keys()) { const L = []; for (let q = k; q !== undefined && !seen.has(q); q = next.get(q)) { seen.add(q); L.push(P.get(q)); } if (L.length > best.length) best = L; } return best;
}
// Beaches: name, box of the waterline [x0, x1, z0, z1], city that makes and drops it, and whether things and people may be there.
const BEACHES = [
    { id: 'northEast', box: [492, 1345, -2110, -1860] }, { id: 'east', box: [2020, 2140, -676, 150] }, { id: 'eastSouth', box: [1990, 2160, 440, 864] }, { id: 'palm', box: [1476, 2220, 1528, 2420], plain: true },
    { id: 'bay', box: [486, 1300, 2230, 2420], city: 'bay' }, { id: 'south', box: [-690, 336, 1800, 2350] }, { id: 'northWest', box: [-1010, -146, -2090, -1590] },
    { id: 'coveSouth', box: [-1604, -1574, 262, 354], city: 'resort' }, { id: 'coveNorth', box: [-1612, -1574, -566, -500], city: 'resort' }
];
export async function plan() {
    const W = await world(), h = W.landAt, golden = (await import('../../js/world2/coast/golden.js')).beach(), T = trace(h), G0 = 864, G1 = 1528, wl = z => golden.waterline(clamp(z, golden.zs[0], golden.zs.at(-1)));
    // From the north end of Golden Shore's beach backwards and from its south end onwards, both in steps of 8 m; they meet at the port.
    const near = (x, z) => T.reduce((b, p, i) => hyp(p[0] - x, p[1] - z) < hyp(T[b][0] - x, T[b][1] - z) ? i : b, 0), i0 = near(wl(G0), G0), i1 = near(wl(G1), G1), cut = near(180, -2084), n = T.length;
    const walk = (from, dir) => { const out = []; let p = T[from], left = STEP; for (let i = from; i !== cut;) { const j = (i + dir + n) % n, q = T[j], l = hyp(q[0] - p[0], q[1] - p[1]); if (l < left) { left -= l; p = q; i = j; } else { p = [p[0] + (q[0] - p[0]) * left / l, p[1] + (q[1] - p[1]) * left / l]; out.push(p); left = STEP; } } return out; };
    const before = walk(i0, -1).reverse(), after = walk(i1, 1), G = Array.from({ length: (G1 - G0) / STEP + 1 }, (_, i) => [wl(G0 + i * STEP), G0 + i * STEP]), A0 = G0 - before.length * STEP, raw = [...before, ...G, ...after], N = raw.length, g0 = before.length, g1 = g0 + G.length - 1, mine = i => i >= g0 && i <= g1;
    const cove = i => raw[i][0] < -1560 && raw[i][1] > -580 && raw[i][1] < 380, smooth = (A, s) => A.map((_, i) => { const q = s(i), r = Math.ceil(q * 3), o = A[i].map(() => 0); let w = 0; for (let k = Math.max(-r, -i); k <= Math.min(r, N - 1 - i); k++) { const e = Math.exp(-0.5 * (k / q) ** 2); A[i + k].forEach((v, c) => { o[c] += v * e; }); w += e; } return o.map(v => v / w); });
    const line = smooth(raw, i => mine(i) ? 0.01 : cove(i) ? 0.8 : 1.6), dir = smooth(line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(N - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), i => cove(i) ? 1.6 : 5), points = line.map(([x, z], i) => {
        let [u, w] = dir[i]; const k = mine(i) ? 1 : ss(1 - Math.min(Math.abs(i - g0), Math.abs(i - g1)) / 7); u += (1 - u) * k; w *= 1 - k; const l = hyp(u, w); return { x, z, u: u / l, w: w / l };
    });
    // Width of the sand: to where the rule of clipmap.js ends (1.75 m, not steep), short of a road; the sea breaks where it is shallow.
    const roads = W.net.roads.filter(r => !r.deck), steep = (x, z) => hyp(h(x - 4, z) - h(x + 4, z), h(x, z - 4) - h(x, z + 4)) / 8, toRoad = (x, z, all) => { let m = 1e9; for (const r of all ? W.net.roads : roads) for (let i = 1; i < r.pts.length; i++) m = Math.min(m, off(...r.pts[i - 1], ...r.pts[i], x, z)); return m; };
    const walls = [], widths = points.map((p, i) => { if (mine(i)) return 60; const [q, d] = W.BAY.sd(p.x, p.z); if (Math.abs(d + 113) < 8 && q > W.BAY.SOUTH[0] - 20 && q < W.BAY.SOUTH[1] + 20) { walls[i] = true; return W.BAY.EDGE.steps + 2.5 - d; } const top = cove(i) ? 2.75 : 1.85; let w = 0; for (let k = 2; k <= 46; k += 1) { const x = p.x - p.u * k, z = p.z - p.w * k; if (h(x, z) >= top || k > 6 && steep(x, z) > 0.477 || W.WEST.inside(x, z) || W.EAST.inside(x, z) || toRoad(x, z) < 9) break; w = k; } return w; }), even = smooth(widths.map(v => [v]), () => 1.2).map((v, i) => Math.min(v[0], widths[i] + 3));
    const surf = smooth(points.map((p, i) => [mine(i) ? 1 : ss((5.6 + h(p.x + p.u * 24, p.z + p.w * 24)) / 2.6)]), () => 2).map(v => v[0]), aim = i => A0 + i * STEP;
    const strands = []; for (const b of BEACHES) {
        const [a, c, e, f] = b.box, on = points.map((p, i) => p.x >= a && p.x <= c && p.z >= e && p.z <= f && !mine(i) && i), I = on.filter(v => v !== false); let from = I[0], to = I.at(-1); if (b.id === 'eastSouth') to = g0; if (b.id === 'palm') from = g1; if (to - from !== I.length - (b.id === 'eastSouth' || b.id === 'palm' ? 0 : 1)) console.error('gap in', b.id, from, to, I.length);
        const parts = Math.max(1, Math.round((to - from) * STEP / 560)); for (let k = 0; k < parts; k++) {
            const p = from + Math.round((to - from) * k / parts), q = from + Math.round((to - from) * (k + 1) / parts); let out = 150; for (let i = Math.max(1, p - 2); i <= Math.min(N - 2, q + 2); i++) { const A = points[i - 1], B = points[i + 1]; for (let s = 20; s <= out; s += 5) { const t = [B.x + B.u * s - A.x - A.u * s, B.z + B.w * s - A.z - A.w * s]; if (-t[0] * points[i].w + t[1] * points[i].u < 3) { out = s - 5; break; } } }
            const full = []; for (let i = p; i <= q; i++) { const P = points[i], w = even[i], near_ = !b.plain && (b.city === 'resort' || b.city === 'bay' || toRoad(P.x - P.u * w, P.z - P.w * w, true) <= 150); if (near_) { if (full.length && full.at(-1)[1] === aim(i - 1)) full.at(-1)[1] = aim(i); else full.push([aim(i), aim(i)]); } }
            const steps = points.map((P, i) => i >= p && i <= q && b.city === 'bay' && walls[i] ? aim(i) : null).filter(v => v !== null);
            strands.push({ id: b.id + (parts > 1 ? k + 1 : ''), beach: b.id, a0: aim(p), a1: aim(q), out, open: [k > 0 ? 2 : b.id === 'palm' ? 1 : 0, k < parts - 1 ? 2 : b.id === 'eastSouth' ? 1 : 0], ...(b.city ? { city: b.city } : {}), ...(steps.length ? { wall: [steps[0], steps.at(-1)] } : {}), full: full.filter(f => f[1] - f[0] >= 24) });
        }
    }
    return { W, points, widths: even, surf, strands, A0, N, line, toRoad };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
    const { points, widths, surf, strands, A0, N } = await plan(), data = new Int16Array(N * 5); points.forEach((p, i) => data.set([p.x * 10, p.z * 10, Math.atan2(p.w, p.u) * 10000, widths[i] * 10, surf[i] * 1000].map(Math.round), i * 5));
    for (const s of strands) { const w = widths.slice((s.a0 - A0) / 8, (s.a1 - A0) / 8 + 1), a = points[(s.a0 - A0) / 8], b = points[(s.a1 - A0) / 8]; console.log(s.id.padEnd(12), s.a0, s.a1, `(${a.x.toFixed(0)}, ${a.z.toFixed(0)}) to (${b.x.toFixed(0)}, ${b.z.toFixed(0)})`, 'width', Math.min(...w).toFixed(0), Math.max(...w).toFixed(0), 'out', s.out, 'full', JSON.stringify(s.full)); }
    if (!process.argv.includes('--print')) writeFileSync(new URL('../../js/world2/coast/ring.js', import.meta.url), `// T-052 stage 2: the shore round the island, written by tools/world2/shores_plan.mjs. Five numbers every ${STEP} m, clockwise on the map:
// x, z (dm), direction to the sea (1e-4 rad), width of the sand (dm), how much the sea breaks there (0..1000). The place of a point
// along the shore (m) is A0 + 8 i; along Golden Shore's beach that is its z.
export const STEP = ${STEP}, A0 = ${A0}, N = ${N};
export const DATA = '${Buffer.from(data.buffer).toString('base64')}';
// Beaches: from, to (m along), how far out the moving sea reaches, what goes on at either end (2 the next piece, 1 Golden Shore's beach), the city that makes and
// drops it, where the sand ends under steps (wall), and where things and people are (a road or walkway within 150 m).
export const STRANDS = ${JSON.stringify(strands).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=\S)/g, ', ').replace(/\}, \{/g, ' },\n    { ').replace('[{', '[\n    { ').replace(/\}\]$/, ' }\n]')};
`);
    console.log('points', N, 'from', A0);
}
