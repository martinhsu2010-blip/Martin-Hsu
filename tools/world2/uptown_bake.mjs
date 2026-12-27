// T-050 stage 2: lays the ground of the uptown quarter (js/world2/uptown/map.js) on the mountain foot as it is and writes
// js/world2/uptown/data.js. The land keeps its shape; streets, squares and the villa road are benches cut into it whose
// grades stay below the limits of the plan.   node tools/world2/uptown_bake.mjs [--print]
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../js/world2/', import.meta.url)), I = f => import(ROOT + f);
const { bakeTerrain } = await I('terrain.js'), { ROADS2, JUNCTIONS, DECKS } = await I('roads.js');
const [river, old, bay, resort, tokyo, west, grow] = await Promise.all(['river/world.js', 'oldtown/land.js', 'bay/land.js', 'resort/land.js', 'tokyo/land.js', 'westcoast/land.js', 'grow/land.js'].map(I));
const { LINES, OPEN, MINSTER, BRIDGES: SPANS, BROOK, REGION } = await I('uptown/map.js'), { toText } = await I('resort/codec.js');
// The mountain without the old town's own apron west of its edge, or the new ground would follow that.
const net = west.cut(tokyo.cut(ROADS2, JUNCTIONS, DECKS)), terrain = bakeTerrain({ roads: net.roads, junctions: net.junctions });
river.dig(terrain); bay.dig(terrain); resort.dig(terrain); grow.dig(terrain);
const BRIDGES = SPANS.filter(b => b.street), land = terrain.heightAt, X0 = -940, Z0 = 188, S = 4, NX = 101, NZ = 285, N = NX * NZ, H = new Float64Array(N), F = new Float64Array(N), W = new Float64Array(N), X = i => X0 + i % NX * S, Z = i => Z0 + Math.floor(i / NX) * S;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const wall = (x, z) => old.ground(-548, z);
for (let i = 0; i < N; i++) H[i] = X(i) >= -549 && Z(i) > 570 ? wall(X(i), Z(i)) : land(X(i), Z(i));
const nature = H.slice();
// ---- streets as rows of samples about 3 m apart
const { curve } = old, ways = [...LINES, ...OPEN].map(([id, kind, pts, o]) => {
    const line = curve(pts, o.loop, 3), n = line.length, s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    return { id, line, s, loop: !!o.loop, g: o.g || 0.085, h: o.h || (kind === 'lane' ? 3.5 : 4), wide: OPEN.some(q => q[0] === id) ? 1.6 : kind === 'lane' ? 1.4 : 3, y: line.map(p => land(p[0], p[1])) };
});
const by = Object.fromEntries(ways.map(w => [w.id, w])), locate = (w, x, z) => { let b = 0, d = 1e9; w.line.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; b = i; } }); return [b, d]; };
const ties = []; for (const w of ways) if (!w.loop) for (const e of [0, w.line.length - 1]) { const p = w.line[e]; for (const o of ways) if (o !== w) { const [k, d] = locate(o, ...p); if (d < 5) ties.push([w, e, o, k]); } }
for (const w of ways) w.line.forEach((p, i) => { for (const o of ways) if (o !== w && ways.indexOf(o) > ways.indexOf(w)) { const [k, d] = locate(o, ...p); if (d < 1.6 && !ties.some(t => t[0] === w && t[2] === o && Math.abs(t[1] - i) < 4 || t[0] === o && t[2] === w)) ties.push([w, i, o, k]); } });
// Where the villa road runs into the ring the two are one surface.
by['villa-road'].line.forEach((p, i) => { const o = by['ring-out'], [k, d] = locate(o, ...p); if (d < 9.5) ties.push([by['villa-road'], i, o, k]); });
const fixed = (w, i, y) => { (w.fix ||= new Map()).set(i, y); };
by.rampart.line.forEach((p, i) => { if (p[1] > 600) fixed(by.rampart, i, wall(...p)); });
fixed(by['quay-west'], 0, wall(-548, 580.6)); fixed(by.westgate, 0, wall(-548, 1092)); fixed(by['park-street'], 0, 2.36);
for (const b of BRIDGES) { const w = by[b.street], [k] = locate(w, b.x, b.z); fixed(w, k, b.top); }
for (const b of BRIDGES) { const w = by[b.street], [k] = locate(w, b.x, b.z); w.gap ||= w.line.map(() => false); w.line.forEach((p, i) => { if (Math.abs(w.s[i] - w.s[k]) < b.half) w.gap[i] = true; }); }
const level = Number(process.env.SQUARE || 10.4);
for (const w of [by.minster]) w.line.forEach((p, i) => fixed(w, i, level));
// Level for a moment where a street ends at another one; the lanes of the square lie as deep as the square.
for (const w of ways) w.steep = w.line.map((p, i) => { const e = Math.min(w.s[i], w.s.at(-1) - w.s[i]); return !w.loop && e < 9 && w.id !== 'minster-e' && !w.fix?.has(0) ? 0.035 : w.g * 0.97; });
for (const w of ways) w.line.forEach((p, i) => { if (Math.hypot(p[0] - MINSTER.x, p[1] - MINSTER.z) < 30) fixed(w, i, level); });
const steep = w => { const n = w.line.length, y = w.y, fix = w.fix, one = i => { const d = y[i] - y[i - 1], m = w.steep[i] * (w.s[i] - w.s[i - 1]), e = Math.abs(d) - m; if (e <= 0) return; const a = fix?.has(i), b = fix?.has(i - 1), v = e * Math.sign(d); if (a && b) return; if (a) y[i - 1] += v; else if (b) y[i] -= v; else { y[i] -= v / 2; y[i - 1] += v / 2; } }; for (let i = 1; i < n; i++) one(i); for (let i = n - 1; i > 0; i--) one(i); };
const tie = () => { for (const [w, i, o, k] of ties) { const a = w.fix?.has(i), b = o.fix?.has(k), v = a ? w.y[i] : b ? o.y[k] : (w.y[i] + o.y[k]) / 2; w.y[i] = v; o.y[k] = v; } };
for (let turn = 0; turn < 9000; turn++) {
    const soft = Math.min(1, (9000 - turn) / 3000);
    for (const w of ways) {
        const n = w.line.length, y = w.y, o = y.slice(), at = i => w.loop ? o[(i + n) % n] : o[Math.min(n - 1, Math.max(0, i))]; w.want ||= y.slice();
        for (let i = 0; i < n; i++) y[i] += soft * (0.1 * (4 * (at(i - 1) + at(i + 1)) - at(i - 2) - at(i + 2) - 6 * o[i]) + 0.004 * (w.want[i] - o[i]));
        if (w.fix) for (const [i, v] of w.fix) y[i] = v;
        steep(w); steep(w);
    }
    tie();
}
// The crown of a bridge is round.
for (const b of BRIDGES) { const w = by[b.street], [k] = locate(w, b.x, b.z); for (let q = 0; q < 30; q++) { const o = w.y.slice(); for (let i = k - 5; i <= k + 5; i++) w.y[i] = (o[i - 1] + 2 * o[i] + o[i + 1]) / 4; } }
for (const w of ways) { let g = 0, at = 0, cut = 0, fill = 0; for (let i = 1; i < w.y.length; i++) { const e = Math.abs(w.y[i] - w.y[i - 1]) / (w.s[i] - w.s[i - 1]); if (e > g) { g = e; at = i; } const d = w.y[i] - land(...w.line[i]); cut = Math.min(cut, d); fill = Math.max(fill, d); } console.log(w.id.padEnd(13), 'length', w.s.at(-1).toFixed(0).padStart(4), 'y', Math.min(...w.y).toFixed(1), Math.max(...w.y).toFixed(1), 'grade', (100 * g).toFixed(1) + '%', 'at', w.line[at].map(Math.round).join(), 'cut', cut.toFixed(1), 'fill', fill.toFixed(1)); }
// ---- the benches of the streets, the square and the edges are fixed; between them the land is as near to nature as it can be
for (let i = 0; i < N; i++) {
    const x = X(i), z = Z(i); let sum = 0, all = 0, best = 0;
    for (const w of ways) { const hw = w.h + w.wide; let d = 1e9, y = 0; for (let k = 1; k < w.line.length + (w.loop ? 1 : 0); k++) { const j = k % w.line.length; if (w.gap && w.gap[k - 1] && w.gap[j]) continue; const a = w.line[k - 1], b = w.line[j], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), e = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (e < d) { d = e; y = w.y[k - 1] + (w.y[j] - w.y[k - 1]) * t; } }
        if (d < hw + 3.2) { const v = (1 - Math.min(1, Math.max(0, d - hw) / 3.2)) ** 2 + 1e-6, q = v * v / (1 + d * d * 0.05); sum += q * y; all += q; best = Math.max(best, d < hw + 1.6 ? 1 : 0); } }
    if (best) { H[i] = sum / all; F[i] = 1; }
    const r = Math.hypot(x - MINSTER.x, z - MINSTER.z); if (r < MINSTER.back + 3 || z > MINSTER.z - 19 && z < MINSTER.z + 12 && x < MINSTER.x && x > MINSTER.x - 71) if (!F[i]) { H[i] = level; F[i] = 1; }
    if (x >= -549 && z > 570 || !inside(REGION, x, z) && !best) F[i] = 1;
    W[i] = nature[i];
}
for (let turn = 0; turn < 4000; turn++) for (let j = 1; j < NZ - 1; j++) for (let k = 1; k < NX - 1; k++) { const i = j * NX + k; if (F[i]) continue; const v = (H[i - 1] + H[i + 1] + H[i - NX] + H[i + NX]) / 4; H[i] += 1.5 * ((v + 0.02 * W[i]) / 1.02 - H[i]); }
// ---- the brook: its level falls from the spring to the pool above the weir and lies a little below the land beside it
const ordinary = (await I('water.js')).createWaterData(terrain).waterAt, brook = curve(BROOK.map(p => [p[0], p[1]]), false, 4), at = (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * NX + i; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + NX] * (1 - f) + H[k + NX + 1] * f) * g; };
const sea = waterLevel(...brook.at(-1)) + 0.03, flow = brook.map(p => Math.max(sea, Math.min(land(...p), at(...p)) - 0.6)); flow[flow.length - 1] = sea;
function waterLevel(x, z) { return ordinary(x, z, { flow: [0, 0] }).level; }
for (let i = 1; i < flow.length; i++) flow[i] = Math.min(flow[i], flow[i - 1] - 0.004); for (let i = flow.length - 2; i >= 0; i--) flow[i] = Math.min(flow[i], flow[i + 1] + 1.4);
console.log('brook', flow.map(v => v.toFixed(1)).join(' '), 'river', waterLevel(...brook.at(-1)).toFixed(2), [388, 380, 400].map(z => ordinary(-700, z, { flow: [0, 0] })?.level.toFixed(2)).join());
const Q = Array.from(H, v => Math.round(v * 200)); if (process.argv.includes('--print')) process.exit();
fs.writeFileSync(ROOT + 'uptown/data.js', `// T-050 stage 2: levels of the uptown ground every ${S} m from (${X0}, ${Z0}), 1/200 m; written by tools/world2/uptown_bake.mjs.\nexport const GRID = { x0: ${X0}, z0: ${Z0}, step: ${S}, nx: ${NX}, nz: ${NZ}, unit: 200, square: ${level} };\nexport const LEVELS = '${toText(Q)}';\n// Levels along the middle of each street, a sample about every 3 m, and of the water of the brook, every 4 m.\nexport const PROFILES = {\n${ways.map(w => `    '${w.id}': '${toText(w.y.map(v => Math.round(v * 200)))}'`).join(',\n')}\n};\nexport const FLOW = '${toText(flow.map(v => Math.round(v * 200)))}';\n`);
