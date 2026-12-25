// T-039: turns the approved plan (specs/T-039-ref/plan.json) into js/world2/tokyo/data.js: streets, avenues, the roads
// that join the island's own roads, canal, corridors that stage 2 needs. Usage: node tools/world2/tokyo_net.mjs [--check]
// Everything the plan leaves open is decided here and listed in the report at the end.
import fs from 'node:fs';
import { ROADS2 } from '../../js/world2/roads.js';

const root = new URL('../../', import.meta.url), ref = JSON.parse(fs.readFileSync(new URL('specs/T-039-ref/plan.json', root)));
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), r1 = v => Math.round(v * 10) / 10;
const len = P => P.slice(1).reduce((n, p, i) => n + hyp(P[i], p), 0);
// Ramer-Douglas-Peucker.
function thin(P, tol) {
    if (P.length < 3) return P;
    const a = P[0], b = P.at(-1), l = hyp(a, b) || 1; let best = 0, k = 0;
    for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((P[i][0] - a[0]) * (b[1] - a[1]) - (P[i][1] - a[1]) * (b[0] - a[0])) / l; if (d > best) { best = d; k = i; } }
    return best < tol ? [a, b] : [...thin(P.slice(0, k + 1), tol).slice(0, -1), ...thin(P.slice(k), tol)];
}
function curve(P, step = 9) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
        const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(hyp(b, c) / step));
        for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); }
    }
    out.push(P.at(-1)); return out;
}
const at = (P, s) => { for (let i = 1; i < P.length; i++) { const l = hyp(P[i - 1], P[i]); if (s <= l || i === P.length - 1) { const t = Math.min(1, s / l); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } s -= l; } };
// The plan's points are whole metres: a mean over 24 m, then a curve through it.
const soft = P => { const L = len(P), n = Math.max(2, Math.round(L / 26)), Q = []; for (let i = 0; i <= n; i++) { const s = i / n * L, w = Math.min(12, s, L - s), k = w < 1 ? 0 : 6; let x = 0, z = 0; for (let j = -k; j <= k; j++) { const p = at(P, s + (k ? j / k * w : 0)); x += p[0]; z += p[1]; } Q.push([x / (2 * k + 1), z / (2 * k + 1)]); } return thin(curve(Q, 6), 0.05); };
const near = (P, q) => { let best = { d: Infinity }, S = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], dx = P[i][0] - a[0], dz = P[i][1] - a[1], l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l2)), p = [a[0] + dx * t, a[1] + dz * t], d = hyp(p, q); if (d < best.d) best = { d, p, s: S + t * Math.sqrt(l2), i }; S += Math.sqrt(l2); } return best; };
const part = (P, a, b) => { const out = [at(P, a)]; let S = 0; for (let i = 1; i < P.length; i++) { S += hyp(P[i - 1], P[i]); if (S > a + 0.5 && S < b - 0.5) out.push(P[i]); } out.push(at(P, b)); return out; };

// ---- where the island's roads end: [id, point of the last kept piece, which end is kept]
export const CUTS = [
    { id: 'F6–I16#0', keep: 'start', i: 4 }, { id: 'I16–I15#14', keep: 'end', i: 129 }, { id: 'C3–C4#0', keep: 'start', i: 70 }, { id: 'C11–C12#0', keep: 'end', i: 59 },
    { id: 'Northgate–Ridgeview#0', keep: 'start', i: 66 }, { id: 'Plainview–Windridge#0', keep: 'end', i: 48 }, { id: 'Sol Village–East Gate#0', keep: 'end', i: 17 }];
// Roads that disappear with the towns they served.
const GONE = ROADS2.filter(r => !CUTS.some(c => c.id === r.id) && (/Ridgeview|Capeside|Plainview|Foothill|Orchards|Northfield|Sol Village|Eastside Works/.test(r.link) || /^(F6–I16|I16–I15#0|C4–C5|C5–C6|C6–I16|I16–C8|C8–C9|C9–C10|C10–C11)/.test(r.id))).map(r => r.id);
const road = id => ROADS2.find(r => r.id === id), end = c => { const P = road(c.id).pts; return { p: P[c.i], q: c.keep === 'start' ? P[c.i - 1] : P[c.i + 1], half: road(c.id).half }; };

const report = [], streets = [];
const put = (id, k, half, P, extra = {}) => streets.push({ id, k, half, p: P.map(p => p.slice(0, 2)), ...extra });
// ---- avenues
const [A0, A1, A2, A3] = ref.avenues;
// The central avenue goes on to the East Gate, where the older road to the south begins.
const gate = road('East Gate–I12#0').pts[0];
const long = soft(A0.slice(1)), kerb = near(long, [452, -642]).s; // The observation tower stands beside it in the plan, 17 m from its axis: the avenue swings round the foot, 12 to 18 m further south.
put('central', 'ave', 7.6, [...part(long, kerb, near(long, [1478, -1606]).s), ...curve([[1478, -1606], [1499, -1616], [1526, -1627], [1554, -1635.5], [1582, -1643], [1602, -1658], [1608, -1682]], 7).slice(1)]);
put('sakura', 'ave', 7.6, soft(A1)); put('shrine', 'ave', 7.6, soft(A2)); put('south', 'ave', 7.6, soft(A3));
// ---- streets, thinned
ref.streets.forEach((P, i) => put('s' + i, 'street', 3.5, soft(P)));
const S = id => streets.find(s => s.id === id);

// ---- links to the island's roads: from the cut end (its own width) to a street or avenue of the city
const link = (id, cut, via, to, toHalf, side = null) => {
    const e = end(CUTS.find(c => c.id.startsWith(cut))), dir = [e.p[0] - e.q[0], e.p[1] - e.q[1]], l = Math.hypot(...dir), a = [e.p[0] + dir[0] / l * 14, e.p[1] + dir[1] / l * 14], P = [e.p, a, ...via], t = near(S(to).p, side || P.at(-1)); P.push(t.p);
    const C = thin(curve(P, 6), 0.05); put(id, 'link', toHalf, C, { from: CUTS.find(c => c.id.startsWith(cut)).id, half0: e.half }); return C;
};
link('west', 'F6', [[400, -833], [455, -823], [510, -806]], 'central', 7.6, [566, -767]);
link('southeast', 'I16–I15', [[1822, -768], [1818, -812]], 'south', 7.6, [1798, -866]);
link('north', 'C3', [[908, -1919], [962, -1922], [1016, -1909], [1056, -1866], [1062, -1815], [1048, -1768], [1016, -1737]], 'shrine', 7.6, [975, -1712]);
link('east', 'C11', [[1911, -806], [1876, -838]], 'south', 6.4, [1826, -884]);
link('hill', 'Northgate–Ridgeview', [[838, -1690]], 's50', 3.5, [846, -1626]);
link('windridge', 'Plainview–Windridge', [[448, -1292]], 'sakura', 3.5, [520, -1240]);
{ const e = near(long, [452, -642]).p; put('eastgate', 'link', 7.6, thin(curve([gate, [446, -346], [372, -392], [331, -450], [332, -515], [372, -562], [418, -608], e], 6), 0.05), { from: 'East Gate–I12#0', half0: 5 }); }

// ---- not in the plan: streets that join the loose ends, so that every street leads somewhere. The waterfront one takes
// the place of the older coast road.
const edge = (id, P) => put(id, 'street', 3.5, thin(curve(P, 7), 0.05), { edge: true });
edge('bund', [[1612, -1684], [1668, -1628], [1722, -1545], [1768, -1455], [1808, -1370], [1852, -1282], [1912, -1195], [1968, -1112], [1962, -1030], [1912, -918]]);
edge('cape', [[1343, -1788], [1425, -1767], [1500, -1752], [1560, -1732], [1606, -1682]]);
edge('neonwest', [[520, -1240], [492, -1290], [498, -1345], [518, -1400], [545, -1458], [584, -1512], [632, -1562], [690, -1604], [712, -1649]]);
edge('neonmid', [[655, -1307], [668, -1364], [676, -1415], [690, -1469], [706, -1527], [724, -1583], [744, -1641]]);
edge('field', [[520, -1240], [497, -1150], [470, -1050], [447, -960], [440, -900], [452, -823]]);
edge('garden', [[452, -642], [548, -640], [640, -592], [735, -562], [835, -560], [940, -590], [1030, -606], [1110, -600]]);
link('sol', 'Sol Village', [], 'garden', 3.5, [806, -556]);
edge('terrace', [[1110, -600], [1205, -622], [1285, -642], [1365, -650], [1445, -646], [1502, -672], [1524, -728]]);

// ---- the hill in the south stays outside: what lies beyond the last street along it is left out
for (const s of streets) if (s.k === 'street' && !s.edge) for (const e of [0, 1]) { const T = streets.find(o => o.id === 'terrace'), L = len(s.p); let hit = -1; for (let q = 0; q < Math.min(95, L * 0.5); q++) if (near(T.p, at(s.p, e ? L - q : q)).d < 1.6) hit = q; if (hit > 1) { s.p = e ? part(s.p, 0, L - hit) : part(s.p, hit, L); report.push(`${s.id} ends at the street along the southern hill, ${hit} m shorter`); } }

{ const s = S('s16'); let best = null; const L = len(s.p); for (let q = 0; q <= L; q++) { const n = near(S('south').p, at(s.p, q)); if (!best || n.d < best.d) best = { d: n.d, q }; } s.p = part(s.p, 0, best.q); report.push(`s16 ends at the southern avenue, ${Math.round(L - best.q)} m shorter`); }

// ---- streets that run along a link or an avenue give way; ends within 40 m of another street are joined to it
const drop = [];
for (const s of [...streets]) {
    if (s.k !== 'street' || s.edge) continue;
    const L = len(s.p), step = 3, free = [];
    for (let q = 0; q <= L; q += step) { const p = at(s.p, q); free.push(!streets.some(o => (o.k === 'link' || o.k === 'ave' || o.edge) && (() => { const n = near(o.p, p); if (n.d > 16) return false; const a = at(s.p, Math.max(0, q - 4)), b = at(s.p, Math.min(L, q + 4)), c = o.p[n.i - 1], d = o.p[n.i], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]]; return Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) > 0.87; })())); }
    // the longest free run
    let best = [0, -1], a = null; free.forEach((f, i) => { if (f && a === null) a = i; if ((!f || i === free.length - 1) && a !== null) { const b = f ? i : i - 1; if (b - a > best[1] - best[0]) best = [a, b]; a = null; } });
    const q0 = best[0] * step, q1 = Math.min(L, best[1] * step);
    if (q1 - q0 < 45) { drop.push(s.id); continue; }
    if (q0 > 1 || q1 < L - step) { report.push(`${s.id} shortened by ${Math.round(L - (q1 - q0))} m (runs beside an avenue)`); s.p = part(s.p, q0, q1 < L - step ? q1 : L); }
}
for (const id of drop) { streets.splice(streets.findIndex(s => s.id === id), 1); report.push(id + ' left out (lies on an avenue)'); }

// ---- canal; streets that do not cross it wholly stop short of its walk
const canal = thin([...ref.canal.filter(p => p[0] < 1780), ...curve([ref.canal.filter(p => p[0] < 1780).at(-1), [1838, -906], [1888, -878], [1950, -858], [2010, -850], [2110, -846]], 8).slice(1)], 0.15), WATER = 10.5, WALK = 9;
const crosses = s => { const L = len(s.p); let wet = 0; for (let q = 0; q <= L; q += 2) if (near(canal, at(s.p, q)).d < WATER + 2) wet += 2; return wet; };
for (const s of [...streets]) {
    if (s.k !== 'street') continue;
    const L = len(s.p), D = q => near(canal, at(s.p, q)).d; if (!crosses(s)) continue;
    // a crossing at a good angle with 30 m on both sides stays; else the longer dry part
    let a = 0, b = L; while (a < L && D(a) > WATER + 2) a += 1; while (b > 0 && D(b) > WATER + 2) b -= 1;
    if (a > 34 && L - b > 34 && b - a < 34) { s.bridge = true; continue; }
    const left = a - WALK - 3, right = L - b - WALK - 3; report.push(`${s.id} ends at the canal walk`); s.p = left >= right ? part(s.p, 0, Math.max(20, left)) : part(s.p, L - Math.max(20, right), L);
}
// Too many bridges in a row look like a lid on the canal: at least 60 m between two of them.
{
    const X = streets.filter(s => s.bridge || s.k === 'ave' || s.k === 'link').flatMap(s => { const L = len(s.p); const out = []; let q0 = null; for (let q = 0; q <= L; q += 1) { const n = near(canal, at(s.p, q)); if (n.d < 1.2 && q0 === null) { out.push({ s, at: n.s }); q0 = q; } } return out; }).sort((a, b) => a.at - b.at), keep = X.filter(x => x.s.k !== 'street');
    for (const x of X) if (x.s.k === 'street') { if (keep.some(k => Math.abs(k.at - x.at) < 62)) { x.s.bridge = false; const L = len(x.s.p); let a = 0, b = L; while (near(canal, at(x.s.p, a)).d > WATER + 2) a += 1; while (near(canal, at(x.s.p, b)).d > WATER + 2) b -= 1; const l = a - WALK - 3, r = L - b - WALK - 3, P = x.s.p; x.s.p = part(P, 0, l); streets.push({ ...x.s, id: x.s.id + 'b', p: part(P, L - r, L) }); report.push(`${x.s.id} cut in two at the canal (no bridge within 62 m of another)`); } else keep.push(x); }
}
for (const s of streets) if (s.k === 'street') for (const e of [0, 1]) {
    const P = s.p, a = e ? P.at(-1) : P[0], b = e ? P.at(-2) : P[1], u = [(a[0] - b[0]) / hyp(a, b), (a[1] - b[1]) / hyp(a, b)]; let best = null;
    for (const o of streets) { if (o === s) continue; const inner = near(o.p, a); if (inner.d < o.half + 2) { best = { t: 0, o, p: inner.p }; break; } for (let t = 2; t < 44; t += 1) { const p = [a[0] + u[0] * t, a[1] + u[1] * t], n = near(o.p, p); if (n.d < 1.4) { if (!best || t < best.t) best = { t, o, p: n.p }; break; } } }
    if (!best) continue;
    const wet = near(canal, best.p).d < WATER + 10 || Array.from({ length: 9 }, (_, k) => near(canal, [a[0] + (best.p[0] - a[0]) * k / 8, a[1] + (best.p[1] - a[1]) * k / 8]).d).some(d => d < WATER + 4); if (wet) continue;
    if (hyp(a, best.p) > 1.5) { if (hyp(a, best.p) > 15) report.push(`${s.id} ${e ? 'end' : 'start'} goes on ${Math.round(hyp(a, best.p))} m to ${best.o.id}`); if (e) P.push(best.p); else P.unshift(best.p); } else P[e ? P.length - 1 : 0] = best.p;
}
// An end put on the axis of the other street can lie behind the last point: no hook there.
for (const s of streets) for (const e of [0, 1]) { const P = s.p; if (e) P.reverse(); while (P.length > 2) { const [a, b, c] = P, l = hyp(a, b), m = hyp(b, c); if (l > 9 || ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) > 0.5 * l * m) break; P.splice(1, 1); } if (e) P.reverse(); }
// ---- one component? smallest gaps are listed, dead ends stay as they are (cul-de-sacs)
const touch = (a, b) => a.p.some((p, i) => i && Array.from({ length: Math.ceil(hyp(a.p[i - 1], p) / 3) + 1 }, (_, k, n = Math.ceil(hyp(a.p[i - 1], p) / 3)) => [a.p[i - 1][0] + (p[0] - a.p[i - 1][0]) * k / n, a.p[i - 1][1] + (p[1] - a.p[i - 1][1]) * k / n]).some(q => near(b.p, q).d < 2.2));
const group = new Map(streets.map((s, i) => [s.id, i])); for (let pass = 0; pass < 6; pass++) for (const a of streets) for (const b of streets) if (a !== b && group.get(a.id) !== group.get(b.id) && (touch(a, b) || touch(b, a))) { const m = Math.min(group.get(a.id), group.get(b.id)), x = group.get(a.id), y = group.get(b.id); for (const [k, v] of group) if (v === x || v === y) group.set(k, m); }
const groups = {}; for (const [k, v] of group) (groups[v] ||= []).push(k);

// ---- corridors of stage 2: the elevated loop and the sea bridge
const px = (x, y) => [x + 360, y - 2070];       // roads.png -> world
const bridge = curve([[1640, -1700], px(1345, 285), px(1392, 232), px(1440, 210), px(1560, 250), px(1660, 340), px(1715, 500), px(1745, 690), px(1735, 800), px(1650, 1010), [1930, -900]], 16);
const ring = P => { const k = P.length >> 1; return [...thin(P.slice(0, k + 1), 0.15).slice(0, -1), ...thin(P.slice(k), 0.15)]; };
const pack = P => P.map(p => [r1(p[0]), r1(p[1])]);
const data = { streets: streets.map(s => ({ ...s, p: pack(s.p) })), canal: pack(canal), loop: pack(ring(ref.elevated)), bridge: pack(thin(bridge, 0.3)), cuts: CUTS, gone: GONE, square: ref.square, tower: ref.tower, shrine: ref.shrine, wheel: [1985, -792], districts: ref.districts };
const text = '// Generated by tools/world2/tokyo_net.mjs from specs/T-039-ref/plan.json. Do not edit.\n' + Object.entries(data).map(([k, v]) => `export const ${k.toUpperCase()} = ${k === 'streets' ? '[\n' + v.map(s => JSON.stringify(s)).join(',\n') + '\n]' : JSON.stringify(v)};`).join('\n') + '\n';
const file = new URL('js/world2/tokyo/data.js', root);
if (process.argv.includes('--check')) { const same = fs.readFileSync(file, 'utf8') === text; console.log(same ? 'PASS data.js is what the plan gives' : 'FAIL data.js differs from the plan'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, text);
console.log(report.join('\n')); console.log('streets', streets.length, 'km', r1(streets.reduce((n, s) => n + len(s.p), 0) / 1000), 'bridges', streets.filter(s => s.bridge).map(s => s.id).join(' '), 'groups', JSON.stringify(Object.values(groups)), 'gone', GONE.length, 'bytes', text.length);
