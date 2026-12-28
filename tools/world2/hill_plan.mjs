// T-057 stage A: lays the mountain road over the island's own ground and writes js/world2/hill/data.js.
//   node tools/world2/hill_plan.mjs [--json out.json]
// A leg follows the slope at a steady grade between two hairpins; the levels are then the least change of the ground that
// keeps the grade limit. What the road still stands above or below the old ground, land.js takes up in the ground around it.
import fs from 'node:fs';
const W2 = new URL('../../js/world2/', import.meta.url), at = f => import(new URL(f, W2));
globalThis.__VH_EAST = true; globalThis.__COAST = true;
const { bakeTerrain } = await at('terrain.js'), { ROADS2, JUNCTIONS, DECKS } = await at('roads.js'), L = {};
for (const f of ['river/world', 'oldtown/land', 'bay/land', 'resort/land', 'tokyo/land', 'westcoast/land', 'east/land', 'forest/land', 'grow/land', 'uptown/land', 'north/land']) L[f.split('/')[0]] = await at(f + '.js');
const { toText } = await at('resort/codec.js');

// ---- the island as index.js digs it with every district on
export function island() {
    const { river, oldtown, bay, resort, tokyo, westcoast, east, forest, grow, uptown, north } = L, flags = { cbd: true, tokyo: true, west: true };
    oldtown.join(uptown.joints()); const NC = westcoast.cut(tokyo.cut(ROADS2, JUNCTIONS, DECKS)), NET = forest.cut(NC, flags), t = bakeTerrain({ roads: NC.roads, junctions: NC.junctions });
    river.dig(t); oldtown.dig(t, NC.roads); bay.dig(t); resort.dig(t); tokyo.dig(t, NC.roads); westcoast.dig(t, NC.roads); east.dig(t, east.cut(NC).roads); forest.dig(t, { flags, TOKYO: tokyo, WEST: westcoast, net: NC, decks: NC.decks }); grow.dig(t); uptown.dig(t); north.dig(t, { net: NET, flags });
    return t;
}
const t = island(), above = L.resort.withTown((x, z) => t.heightAt(x, z)), X0 = -1664, Z0 = 300, S = 4, NX = 236, NZ = 281;
let H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = above(X0 + i * S, Z0 + j * S);
for (let n = 0; n < 14; n++) { const a = H.slice(); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; H[k] = (a[k] * 4 + (a[k - 1] + a[k + 1] + a[k - NX] + a[k + NX]) * 2 + a[k - NX - 1] + a[k - NX + 1] + a[k + NX - 1] + a[k + NX + 1]) / 16; } }
const h = (x, z) => { const u = Math.max(0, Math.min(NX - 1.001, (x - X0) / S)), v = Math.max(0, Math.min(NZ - 1.001, (z - Z0) / S)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + NX] * (1 - f) + H[k + NX + 1] * f) * g; };

// ---- the line. legs: { to, until, R } towards a point; { turn, side, g, until, R } along the slope (after a hairpin that way
// round); { herm: [x, z, angle] } one bend to a place; { spline: points }.
const D = Math.PI / 180, STEP = 2, HAIRPIN = 17, wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }, hyp = Math.hypot;
function trace(x, z, a, legs) {
    const P = [[x, z]];
    for (const l of legs) {
        if (l.herm) { const [X, Z, B, k = 1] = l.herm, d = hyp(X - x, Z - z) * k, n = Math.ceil(d * 1.2 / STEP), [a0, x0, z0] = [a, x, z]; for (let i = 1; i <= n; i++) { const t = i / n, q = t * t, c = q * t, A = 2 * c - 3 * q + 1, E = c - 2 * q + t, F = 3 * q - 2 * c, G = c - q; P.push([A * x0 + E * d * Math.cos(a0) + F * X + G * d * Math.cos(B), A * z0 + E * d * Math.sin(a0) + F * Z + G * d * Math.sin(B)]); } [x, z] = P.at(-1); a = B; continue; }
        if (l.spline) { P.push(...spline([[x - Math.cos(a) * 20, z - Math.sin(a) * 20], [x, z], ...l.spline]).slice(1)); const e = P.at(-1), f = P.at(-3); a = Math.atan2(e[1] - f[1], e[0] - f[0]); [x, z] = e; continue; }
        let turning = !!l.turn;
        for (let n = 0; ; n++) {
            if (n > 900) throw Error('a leg never ends: ' + JSON.stringify(l)); let want;
            if (l.to) want = Math.atan2(l.to[1] - z, l.to[0] - x); else { const gx = (h(x + 8, z) - h(x - 8, z)) / 16, gz = (h(x, z + 8) - h(x, z - 8)) / 16, m = hyp(gx, gz) || 1e-6; want = Math.atan2(gz, gx) + l.side * Math.acos(Math.max(-1, Math.min(1, l.g / m))); }
            let e = wrap(want - a); if (turning) { if (l.turn > 0 && e < 0) e += 2 * Math.PI; if (l.turn < 0 && e > 0) e -= 2 * Math.PI; if (Math.abs(e) < 0.1 || Math.abs(e) > 6.1) { turning = false; e = wrap(e); } }
            const R = turning ? HAIRPIN : l.R; a += Math.max(-STEP / R, Math.min(STEP / R, e)); x += Math.cos(a) * STEP; z += Math.sin(a) * STEP; P.push([x, z]); if (!turning && l.until(x, z)) break;
        }
    }
    return P;
}
// A smooth line from the second point of Q to its last one (centripetal Catmull-Rom); closed: through all of them and back.
function spline(Q, closed = false) {
    const m = Q.length, at = i => closed ? Q[(i + m) % m] : Q[i] || [2 * Q[m - 1][0] - Q[m - 2][0], 2 * Q[m - 1][1] - Q[m - 2][1]], out = [closed ? Q[0] : Q[1]], d = (a, b) => Math.sqrt(hyp(a[0] - b[0], a[1] - b[1]));
    for (let i = closed ? 0 : 1; i < (closed ? m : m - 1); i++) { const p = [at(i - 1), at(i), at(i + 1), at(i + 2)], T = [0]; for (let k = 1; k < 4; k++) T.push(T[k - 1] + d(p[k - 1], p[k])); const K = Math.ceil(hyp(p[2][0] - p[1][0], p[2][1] - p[1][1]) / STEP); for (let k = 1; k <= K; k++) { const t = T[1] + (T[2] - T[1]) * k / K, A = (u, v, a, b) => [(u[0] * (b - t) + v[0] * (t - a)) / (b - a), (u[1] * (b - t) + v[1] * (t - a)) / (b - a)], a1 = A(p[0], p[1], T[0], T[1]), a2 = A(p[1], p[2], T[1], T[2]), a3 = A(p[2], p[3], T[2], T[3]); out.push(A(A(a1, a2, T[0], T[2]), A(a2, a3, T[1], T[3]), T[1], T[2])); } }
    return out;
}
const N = 1, G1 = 0.061, G2 = 0.063, Rh = 45, NORTH = 248, EAST = 241.5;      // levels where the way up and the way down meet the loop
const up = trace(-1332, 358, 62 * D, [
    { to: [-1295, 430], until: (x, z) => z > 408, R: 60 }, { side: -N, g: 0.069, until: x => x > -905, R: 50 },
    { turn: 1, side: N, g: G1, until: x => x < -1458, R: Rh }, { turn: -1, side: -N, g: G1, until: x => x > -1165, R: Rh },
    { turn: 1, side: N, g: G1, until: x => x < -1440, R: Rh }, { turn: -1, side: -N, g: G1, until: x => x > -1265, R: Rh },
    { turn: 1, side: N, g: G1, until: x => x < -1325, R: Rh }, { herm: [-1362, 955, 90 * D, 1.2] }]);
const loop = spline([[-1362, 955], [-1420, 960], [-1464, 988], [-1482, 1040], [-1464, 1090], [-1415, 1117], [-1360, 1121], [-1308, 1112], [-1262, 1086], [-1240, 1036], [-1240, 985], [-1264, 962], [-1312, 955]], true).slice(0, -1);
const down = trace(-1240, 985, 0, [
    { herm: [-1185, 965, -60 * D] }, { side: 1, g: -G2, until: (x, z) => z < 838, R: 40 }, { turn: 1, side: -1, g: -G2, until: (x, z) => z > 1050, R: Rh },
    { turn: -1, side: 1, g: -G2, until: (x, z) => z < 790, R: Rh },
    { spline: [[-1065, 773], [-1057, 758], [-1041, 751], [-1025, 757], [-1017, 772], [-1016, 800], [-1017, 850], [-1012, 900], [-1008, 925], [-998, 940], [-983, 945], [-969, 937], [-962, 920], [-961, 895], [-963, 860], [-957, 812], [-934, 755], [-908, 695], [-894, 668], [-874, 656], [-854, 665], [-843, 690], [-840, 735], [-845, 790], [-862, 850], [-885, 905], [-907, 965], [-925, 1015], [-932, 1055], [-938, 1088], [-957, 1113], [-990, 1122], [-1026, 1124], [-1046, 1138], [-1048, 1160], [-1030, 1175], [-995, 1172], [-957, 1146], [-920, 1121]] }]);

// ---- the levels
const bend = (P, w = 6) => P.map((p, i) => { const a = P[Math.max(0, i - w)], b = P[Math.min(P.length - 1, i + w)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) / (hyp(...u) / 2 + hyp(...v) / 2 || 1); });
// pins: [index, level]. Grade: 9.6 %, in the bends of the hairpins 7 %.
function levels(P, pins, steep = 0.096, slow = 0.07, soft = 30) {
    const n = P.length, K = bend(P), s = [0], C = [0], g = K.map(k => k > 1 / 28 ? slow : steep); for (let i = 1; i < n; i++) { const d = hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); s.push(s[i - 1] + d); C.push(C[i - 1] + d * Math.min(g[i], g[i - 1])); }
    let Y = P.map(p => h(...p)); const hold = () => { for (let i = 0; i < n; i++) for (const [k, y] of pins) Y[i] = Math.max(y - Math.abs(C[i] - C[k]), Math.min(y + Math.abs(C[i] - C[k]), Y[i])); }; hold();
    const U = Y.slice(), V = Y.slice(); for (let i = 1; i < n; i++) { const c = C[i] - C[i - 1]; U[i] = Math.min(U[i], U[i - 1] + c); V[i] = Math.max(V[i], V[i - 1] - c); } for (let i = n - 2; i >= 0; i--) { const c = C[i + 1] - C[i]; U[i] = Math.min(U[i], U[i + 1] + c); V[i] = Math.max(V[i], V[i + 1] - c); }
    Y = U.map((u, i) => (u + V[i]) / 2); hold(); const w = Math.round(soft / 2 / (s[n - 1] / (n - 1)));
    for (let q = 0; q < 2; q++) { const o = Y.slice(), at = i => i < 0 ? 2 * o[0] - o[-i] : i >= n ? 2 * o[n - 1] - o[2 * n - 2 - i] : o[i]; for (let i = 0; i < n; i++) { let t = 0; for (let j = -w; j <= w; j++) t += at(i + j); Y[i] = t / (2 * w + 1); } }
    if (process.env.SPARE) for (let i = 1; i < pins.length; i++) console.log('spare metres', (Math.abs(C[pins[i][0]] - C[pins[i - 1][0]]) - Math.abs(pins[i][1] - pins[i - 1][1])).toFixed(1));
    return { s, Y };
}
const even = P => { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const n = Math.round(s.at(-1) / STEP); let j = 1; return Array.from({ length: n + 1 }, (_, i) => { const q = s.at(-1) * i / n; while (j < P.length - 1 && s[j] < q) j++; const f = (q - s[j - 1]) / (s[j] - s[j - 1] || 1); return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f]; }); };
const GATE = 45.4;
const out = {}, add = (id, P, pins, o) => { const { s, Y } = levels(P, pins, ...(o || [])); out[id] = P.map((p, i) => [p[0], p[1], Y[i], s[i]]); };
const upLine = even(up), ring = even([...loop, loop[0]]), downLine = even(down);
const flat = (n, y) => Array.from({ length: 13 }, (_, k) => [Math.abs(n - k), y]);      // level before the loop
add('up', upLine, [[0, 52.6], ...flat(upLine.length - 1, NORTH)]);
{ let i = 0; ring.forEach((p, k) => { if (hyp(p[0] + 1240, p[1] - 985) < hyp(ring[i][0] + 1240, ring[i][1] - 985)) i = k; }); const n = ring.length - 1, pins = []; for (let k = 0; k <= 5; k++) pins.push([k, NORTH], [n - k, NORTH], [i - k, EAST], [i + k, EAST]); add('loop', ring, pins, [0.055, 0.055, 30]); }
add('down', downLine, [...flat(0, EAST), [downLine.length - 1, GATE]]);

// ---- samples every 3 m: decimetres are too coarse for a bend, 1/20 m is not
const pitch = 3, texts = {}, report = {};
for (const [id, P] of Object.entries(out)) {
    const len = P.at(-1)[3], n = Math.round(len / pitch), v = []; let j = 1, steep = 0, last = null;
    for (let i = 0; i <= n; i++) { const q = len * i / n; while (j < P.length - 1 && P[j][3] < q) j++; const a = P[j - 1], b = P[j], f = (q - a[3]) / (b[3] - a[3] || 1), p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * f); if (last) steep = Math.max(steep, Math.abs(p[2] - last[2]) / hyp(p[0] - last[0], p[1] - last[1])); last = p; v.push(Math.round((p[0] + 1100) * 20), Math.round((p[1] - 900) * 20), Math.round(p[2] * 100)); }
    texts[id] = toText(v); const K = bend(P), e = P.map(p => p[2] - h(p[0], p[1])); report[id] = { metres: Math.round(len), steepest: +(100 * steep).toFixed(2) + ' %', radius: +(1 / Math.max(...K)).toFixed(1), above: +Math.max(...e).toFixed(1), below: +Math.min(...e).toFixed(1) };
}
console.log(report);
fs.writeFileSync(new URL('hill/data.js', W2), `// T-057: the middle of the mountain road, written by tools/world2/hill_plan.mjs: x + 1100 and z - 900 in 1/20 m, level in 1/100 m,\n// a sample about every ${pitch} m.\nexport const LINES = {\n${Object.entries(texts).map(([k, v]) => `    ${k}: '${v}'`).join(',\n')}\n};\n`);
const json = process.argv.indexOf('--json'); if (json > 0) fs.writeFileSync(process.argv[json + 1], JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, P]) => [k, P.map(p => [+p[0].toFixed(1), +p[1].toFixed(1), +p[2].toFixed(1), +(p[2] - h(p[0], p[1])).toFixed(1)])]))));
