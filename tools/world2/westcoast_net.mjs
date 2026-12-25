// T-040: turns the approved plan (specs/T-040-ref/plan.json) into js/world2/westcoast/data.js: avenues, streets, the pieces that
// join the island's own roads, the line of the city and the grid of its ground. Usage:
//   node tools/world2/westcoast_net.mjs            writes the file and lists what was decided here
//   node tools/world2/westcoast_net.mjs --check    fails if the file is not what the plan gives
import fs from 'node:fs';
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';
import { bakeTerrain } from '../../js/world2/terrain.js';

const root = new URL('../../', import.meta.url), ref = JSON.parse(fs.readFileSync(new URL('specs/T-040-ref/plan.json', root)));
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const len = P => P.slice(1).reduce((n, p, i) => n + hyp(P[i], p), 0);
function thin(P, tol) {      // Ramer-Douglas-Peucker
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
// The plan's points are whole metres, some streets run in teeth: a mean over 28 m, then a curve through it.
const soft = (P, wide = 14) => { const L = len(P), n = Math.max(2, Math.round(L / 28)), Q = []; for (let i = 0; i <= n; i++) { const s = i / n * L, w = Math.min(wide, s, L - s), k = w < 1 ? 0 : 7; let x = 0, z = 0; for (let j = -k; j <= k; j++) { const p = at(P, s + (k ? j / k * w : 0)); x += p[0]; z += p[1]; } Q.push([x / (2 * k + 1), z / (2 * k + 1)]); } return thin(curve(Q, 6), 0.06); };
const near = (P, q) => { let best = { d: Infinity }, S = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], dx = P[i][0] - a[0], dz = P[i][1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l2, 0, 1), p = [a[0] + dx * t, a[1] + dz * t], d = hyp(p, q); if (d < best.d) best = { d, p, s: S + t * Math.sqrt(l2), i }; S += Math.sqrt(l2); } return best; };
const part = (P, a, b) => { const out = [at(P, a)]; let S = 0; for (let i = 1; i < P.length; i++) { S += hyp(P[i - 1], P[i]); if (S > a + 0.5 && S < b - 0.5) out.push(P[i]); } out.push(at(P, b)); return out; };

// ---- where the island's roads end: [id, point of the last kept piece, which end is kept]
const last = id => ROADS2.find(r => r.id === id).pts.length - 1;
export const CUTS = [
    { id: 'SE–I13#0', keep: 'start', i: 3 }, { id: 'Hillcrest–I13#0', keep: 'start', i: 9 }, { id: 'Airport Town–Cargo Park#0', keep: 'end', i: 16 }, { id: 'Airport Town–Hillcrest#0', keep: 'start', i: 1 },
    { id: 'Airport2–I14#0', keep: 'end', i: 9 }, { id: 'Midvale–I12#0', keep: 'end', i: 4 }, { id: 'Midvale–Solar Fields#0', keep: 'end', i: 15 }, { id: 'Farmgate–Solar Fields#21', keep: 'end', i: 3 },
    { id: 'I15–I17#0', keep: 'start', i: last('I15–I17#0') }, { id: 'I15–I17#24', keep: 'end', i: 215 }, { id: 'C14–C15#0', keep: 'start', i: last('C14–C15#0') }, { id: 'C16–C17#0', keep: 'end', i: 15 }, { id: 'Downside–Vice Land#90', keep: 'end', i: 1 }];
// Roads that disappear with the towns they served.
const GONE = ['I13–Airport1#0', 'Airport1–Airport2#0', 'Airport Town–Hillcrest#67', 'Airport Town–Hillcrest#101', 'Airport Town–I13#0', 'Farmgate–Solar Fields#0', 'Farmgate–Solar Fields#11', 'Farmgate–I15#0', 'Farmgate–I15#29', 'Eastfield–Farmgate#0', 'Eastfield–Downside#0', 'Eastfield–Downside#14', 'Eastfield–Downside#25', 'Downside–Vice Land#0', 'Downside–Vice Land#63', 'C14–C15#8', 'C15–C16#0'];
for (const id of [...GONE, ...CUTS.map(c => c.id)]) if (!ROADS2.some(r => r.id === id)) throw new Error('no road ' + id);
const road = id => ROADS2.find(r => r.id === id), end = c => { const P = road(c.id).pts; return { p: P[c.i], q: c.keep === 'start' ? P[c.i - 1] : P[c.i + 1], half: road(c.id).half }; };

// ---- the land as it is without those roads
const KEPT = ROADS2.filter(r => !GONE.includes(r.id)).map(r => { const c = CUTS.find(k => k.id === r.id); if (!c) return r; const o = { ...r, pts: c.keep === 'start' ? r.pts.slice(0, c.i + 1) : r.pts.slice(c.i) }; for (const k of ['context', 'offset', c.keep === 'start' ? 'exit' : 'entry', c.keep === 'start' ? 'exitInset' : 'entryInset', 'rim']) delete o[k]; o[c.keep === 'start' ? 'to' : 'from'] = null; return o; });
const have = new Set(KEPT.map(r => r.id)), nodes = JUNCTIONS.map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length);
const land = bakeTerrain({ roads: KEPT, junctions: nodes }), low = land.heightAt;

const report = [], streets = [];
const put = (id, k, half, P, extra = {}) => { const s = { id, k, half, p: P.map(p => p.slice(0, 2)), ...extra }; streets.push(s); return s; }, S = id => streets.find(s => s.id === id);
const A = ref.avenues, ave = (id, P) => put(id, 'ave', 7.6, P);
const sunset = soft(A.sunsetBlvd), market = soft(A.marketStreet), palm = soft(A.palmAvenue), coast = soft(A.coastRoad), cable = soft(A.cableStreet);
ave('sunset', part(sunset, near(sunset, [628, 1628]).s, len(sunset))); ave('market', part(market, near(market, [588, 949]).s, near(market, [1640, 352]).s)); ave('palm', palm); ave('coast', part(coast, near(coast, [612, 1605]).s, len(coast))); ave('cable', cable); S('cable').tracks = true;
ref.streets.forEach((P, i) => put('s' + i, 'street', 3.5, soft(P)));

// ---- links to the island's roads: from the cut end (its own width), straight on for 11 m, to a street or avenue of the city
const link = (id, cut, via, to, toHalf, side = null) => {
    const c = CUTS.find(k => k.id === cut), e = end(c), dir = [e.p[0] - e.q[0], e.p[1] - e.q[1]], l = Math.hypot(...dir), a = [e.p[0] + dir[0] / l * 11, e.p[1] + dir[1] / l * 11], P = [e.p, a, ...via], T = S(to).p, t = side ? near(T, side) : near(T, P.at(-1)); P.push(t.p);
    put(id, 'link', toHalf, [P[0], ...thin([a, ...curve(P, 6).filter(p => (p[0] - e.p[0]) * dir[0] / l + (p[1] - e.p[1]) * dir[1] / l > 13 || Math.hypot(p[0] - e.p[0], p[1] - e.p[1]) > 24)], 0.05)], { from: cut, half0: e.half });
};
link('west', 'SE–I13#0', [[528, 979], [560, 960]], 'market', 7.6, [588, 949]);
link('hillcrest', 'Hillcrest–I13#0', [[562, 910], [592, 922], [612, 936]], 'market', 3.5, [617, 945]);
link('cargo', 'Airport Town–Cargo Park#0', [[602, 1650]], 'sunset', 7.6, [628, 1628]);
link('airport', 'Airport Town–Hillcrest#0', [], 'coast', 3.5, [672, 1597]);
link('airfield', 'Airport2–I14#0', [[864, 1680]], 'coast', 7.6, [861, 1612]);
link('midvale', 'Midvale–I12#0', [[702, 303]], 's54', 3.5, [692, 322]);
link('solar', 'Midvale–Solar Fields#0', [[794, 294], [783, 308]], 's54', 3.5, [779, 343]);
link('north', 'Farmgate–Solar Fields#21', [[1420, 412], [1448, 434]], 'market', 3.5, [1478, 446]);
link('bay', 'I15–I17#0', [[1728, 361], [1685, 352]], 'market', 7.6, [1640, 352]);
link('shore', 'C14–C15#0', [[2044, 566], [2020, 598], [1982, 614]], 'coast', 7.6, [1940, 620]);
link('freeway', 'I15–I17#24', [[1921, 1660], [1914, 1618], [1895, 1586]], 'coast', 7.6, [1866, 1552]);
link('southcoast', 'C16–C17#0', [[1980, 1618], [1966, 1590], [1944, 1556]], 'coast', 7.6, [1901, 1492]);
link('vice', 'Downside–Vice Land#90', [[1938, 1784], [1937, 1736], [1941, 1690], [1944, 1640], [1936, 1590]], 'southcoast', 3.5, [1924, 1526]);

// ---- streets that run beside an avenue or on top of another street give way
const angle = (s, q, o, n) => { const a = at(s.p, Math.max(0, q - 5)), b = at(s.p, Math.min(len(s.p), q + 5)), c = o.p[n.i - 1], d = o.p[n.i], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]]; return Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)); };
for (const s of [...streets]) {
    if (s.k !== 'street') continue; const L = len(s.p), free = [], step = 3;
    for (let q = 0; q <= L + 0.01; q += step) { const p = at(s.p, q); free.push(low(p[0], p[1]) > 1.9 && !streets.some(o => { if (o === s || o.k === 'link' && o.id !== 'southcoast' && o.id !== 'airfield' && o.id !== 'freeway' && o.id !== 'shore' || o.k === 'street' && +o.id.slice(1) < +s.id.slice(1)) return false; const n = near(o.p, p); return n.d < (o.k === 'street' ? 13 : 20) && angle(s, q, o, n) > 0.87; })); }
    let best = [0, -1], a = null; free.forEach((f, i) => { if (f && a === null) a = i; if ((!f || i === free.length - 1) && a !== null) { const b = f ? i : i - 1; if (b - a > best[1] - best[0]) best = [a, b]; a = null; } });
    const q0 = best[0] * step, q1 = Math.min(L, best[1] * step); if (q1 - q0 < 42) { streets.splice(streets.indexOf(s), 1); report.push(`${s.id} left out (${Math.round(L)} m, lies on another street or at the water)`); continue; }
    if (q0 > 1 || q1 < L - step) { report.push(`${s.id} shorter by ${Math.round(L - (q1 - q0))} m (beside a larger street, or the water)`); s.p = part(s.p, q0, q1 < L - step ? q1 : L); }
}
// The tails of three streets where an older road comes in.
for (const [id, side, onto] of [['s73', 1, 'coast'], ['s45', 1, 'coast'], ['s63', 1, 'freeway'], ['s95', 1, 'freeway']]) { const s = S(id); if (!s) continue; const L = len(s.p); let best = null; for (let q = 0; q <= L; q += 1) { const n = near(S(onto).p, at(s.p, q)); if (!best || n.d < best.d) best = { d: n.d, q }; } if (best.d < 2 && best.q > 42) { s.p = side ? part(s.p, 0, best.q) : part(s.p, best.q, L); report.push(`${id} ends at ${onto}, ${Math.round(L - best.q)} m shorter`); } }
// Not over the older roads that stay, and not onto the sand: the beach is free.
const cutAt = (id, onto) => { const s = S(id), L = len(s.p); let best = null; for (let q = 0; q <= L; q += 0.5) { const n = near(S(onto).p, at(s.p, q)); if (!best || n.d < best.d) best = { d: n.d, q }; } return best.d < 2 ? best.q : -1; };
for (const [id, onto, keep] of [['s4', 's65', 'end'], ['s12', 's58', 'start'], ['s63', 's93', 'start'], ['s48', 'freeway', 'start']]) { const q = cutAt(id, onto), s = S(id); if (q < 0) { report.push(`${id} does not meet ${onto}`); continue; } s.p = keep === 'end' ? part(s.p, q, len(s.p)) : part(s.p, 0, q); s.fixed = true; report.push(`${id} ends at ${onto}`); }
for (const id of ['s72', 's95', 's96']) { const i = streets.findIndex(s => s.id === id); if (i >= 0) { streets.splice(i, 1); report.push(id + ' left out (behind the ramps of older roads)'); } }
// The edge of the sand: 31 m from the middle of the coast road, which leaves room for one row of cottages and the promenade.
const SAND = []; { const P = S('coast').p, a = near(P, [1955, 838]).s, b = near(P, [1880, 1530]).s; for (let q = Math.min(a, b); q <= Math.max(a, b); q += 24) { const p = at(P, q), n = at(P, q + 6), l = hyp(p, n), z = [-(n[1] - p[1]) / l, (n[0] - p[0]) / l], d = z[0] > 0 ? 1 : -1; SAND.push([p[0] + z[0] * d * 31, p[1] + z[1] * d * 31]); } SAND.sort((a, b) => a[1] - b[1]); for (const p of SAND) while (low(p[0], p[1]) > 3.4) p[0] += 1; for (let k = 0; k < 2; k++) for (let i = 1; i < SAND.length - 1; i++) SAND[i][0] = (SAND[i - 1][0] + 2 * SAND[i][0] + SAND[i + 1][0]) / 4; }
const sandX = z => { if (z < SAND[0][1] || z > SAND.at(-1)[1]) return 1e9; for (let i = 1; i < SAND.length; i++) if (z <= SAND[i][1]) { const [a, b] = [SAND[i - 1], SAND[i]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return 1e9; };
for (const s of streets) if (s.k === 'street') { const L = len(s.p), dry = q => { const p = at(s.p, q); return p[0] < sandX(p[1]) - 0.5; }; let a = 0, b = L; while (a < L && !dry(a)) a += 1; while (b > a && !dry(b)) b -= 1; if (b - a < 30) { report.push(`${s.id} lies on the beach`); s.drop = true; continue; } if (a > 0 || b < L) { s.p = part(s.p, a, b); s.fixed = true; report.push(`${s.id} ends at the promenade, ${Math.round(L - b + a)} m shorter`); } }
for (let i = streets.length - 1; i >= 0; i--) if (streets[i].drop) streets.splice(i, 1);
// Ends within 46 m of another street are joined to it; short stubs beyond a crossing go.
const joinEnds = reach => { for (const s of streets) if (s.k !== 'link') for (const e of [0, 1]) {
    if (s.k === 'ave' && s.id !== 'cable' && s.id !== 'palm') continue; if (e === 0 && (s.id === 'palm' || s.id === 'cable')) continue;
    { const L = len(s.p); for (let q = 1; q < Math.min(26, L - 45); q++) { const p = at(s.p, e ? L - q : q), o = streets.find(v => v !== s && (() => { const n = near(v.p, p); return n.d < 0.8 && angle(s, e ? L - q : q, v, n) < 0.8; })()); if (o) { s.p = e ? part(s.p, 0, L - q) : part(s.p, q, L); break; } } }
    const P = s.p, a = e ? P.at(-1) : P[0], b = e ? P.at(-2) : P[1], u = [(a[0] - b[0]) / hyp(a, b), (a[1] - b[1]) / hyp(a, b)]; let best = null;
    for (const o of streets) { if (o === s) continue; const inner = near(o.p, a); if (inner.d < o.half + 2) { best = { t: 0, o, p: inner.p }; break; } if (o.k === 'link' || s.fixed) continue; for (let t = 2; t < reach; t += 1) { const p = [a[0] + u[0] * t, a[1] + u[1] * t], n = near(o.p, p); if (n.d < 1.4) { if (!best || t < best.t) best = { t, o, p: n.p }; break; } } }
    if (!best) continue; const d = hyp(a, best.p); if (low(...best.p) < 1.9) continue;
    if (d > 1.5) { if (d > 15) report.push(`${s.id} ${e ? 'end' : 'start'} goes on ${Math.round(d)} m to ${best.o.id}`); if (e) P.push(best.p); else P.unshift(best.p); } else P[e ? P.length - 1 : 0] = best.p;
} };
joinEnds(46);
for (const s of streets) for (const e of [0, 1]) { const P = s.p; if (e) P.reverse(); while (P.length > 2) { const [a, b, c] = P, l = hyp(a, b), m = hyp(b, c); if (l > 9 || ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) > 0.5 * l * m) break; P.splice(1, 1); } if (e) P.reverse(); }
const touch = (a, b) => a.p.some((p, i) => i && Array.from({ length: Math.ceil(hyp(a.p[i - 1], p) / 3) + 1 }, (_, k, n = Math.ceil(hyp(a.p[i - 1], p) / 3)) => [a.p[i - 1][0] + (p[0] - a.p[i - 1][0]) * k / n, a.p[i - 1][1] + (p[1] - a.p[i - 1][1]) * k / n]).some(q => near(b.p, q).d < 2.2));
const groupsOf = () => { const group = new Map(streets.map((s, i) => [s.id, i])); for (let pass = 0; pass < 6; pass++) for (const a of streets) for (const b of streets) if (a !== b && group.get(a.id) !== group.get(b.id) && (touch(a, b) || touch(b, a))) { const x = group.get(a.id), y = group.get(b.id), m = Math.min(x, y); for (const [k, v] of group) if (v === x || v === y) group.set(k, m); } const g = {}; for (const [k, v] of group) (g[v] ||= []).push(k); return Object.values(g).sort((a, b) => b.length - a.length); };
// Islands of streets are tied to the rest by the shortest way.
for (let pass = 0; pass < 8; pass++) { const G = groupsOf(); if (G.length === 1) break; const g = G.at(-1); let best = null; for (const id of g) for (const e of [0, 1]) { const a = e ? S(id).p.at(-1) : S(id).p[0]; for (const o of streets) if (!g.includes(o.id)) { const n = near(o.p, a); if (!best || n.d < best.d) best = { d: n.d, id, e, p: n.p, o: o.id }; } } const P = S(best.id).p; if (best.e) P.push(best.p); else P.unshift(best.p); report.push(`${best.id} goes on ${Math.round(best.d)} m to ${best.o} so that it leads somewhere`); }

// ---- the ground: land, the three raised hills, no slope above G; a grid of 16 m for a smooth surface (cubic B-spline)
const STEP = 16, X0 = 400, Z0 = 224, NX = 112, NZ = 104, G = 0.142;
const hill = (x, z) => ref.extraHills.reduce((n, h) => { const t = Math.hypot(x - h.x, z - h.z) / (h.radius * 1.55); return n + (t < 1 ? h.height * (0.5 + 0.5 * Math.cos(Math.PI * t)) : 0); }, 0);
const raw = new Float64Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * STEP, z = Z0 + j * STEP; let y = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) y += low(x + a * 6, z + b * 6) / 9; raw[j * NX + i] = Math.max(-6, y) + hill(x, z); }
const up = raw.slice(), down = raw.slice(), R8 = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a || b) R8.push([a, b, Math.hypot(a, b) * STEP * G]);
for (let pass = 0; pass < 60; pass++) { let moved = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; for (const [a, b, d] of R8) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const h = v * NX + u; if (up[h] - d > up[k] + 1e-6) { up[k] = up[h] - d; moved++; } if (down[h] + d < down[k] - 1e-6) { down[k] = down[h] + d; moved++; } } } if (!moved) break; }
const ctrl = raw.map((_, k) => 0.55 * up[k] + 0.45 * down[k]);
// At the shores the land keeps its own height, and what rises from them rises no faster than G.
for (let k = 0; k < ctrl.length; k++) { const own = low(X0 + k % NX * STEP, Z0 + Math.floor(k / NX) * STEP), t = clamp((own - 0.5) / 1.5, 0, 1); ctrl[k] = own <= 0.5 ? raw[k] = Math.max(-6, own) : own + (ctrl[k] - own) * t; }
{ const top = ctrl.map(v => Math.max(v, 0.6)); for (let pass = 0; pass < 60; pass++) { let moved = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (ctrl[k] <= 0.6) continue; for (const [a, b, d] of R8) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const h = v * NX + u; if (top[h] + d < top[k] - 1e-6) { top[k] = top[h] + d; moved++; } } } if (!moved) break; } for (let k = 0; k < ctrl.length; k++) if (ctrl[k] > 0.6) ctrl[k] = top[k]; }

// ---- the line of the city: 47 m round every street, the beach, without the ends of the older roads
const M = 8, W = 224, H = 208, bit = new Uint8Array(W * H), px = (i, j) => [400 + i * M, 224 + j * M];
const seg = streets.filter(s => s.k !== 'link').concat(streets.filter(s => ['southcoast', 'freeway'].includes(s.id)).map(s => ({ ...s, p: part(s.p, 100, len(s.p)) })));
const bite = streets.filter(s => s.k === 'link').map(s => part(s.p, 0, Math.min(['freeway', 'southcoast', 'solar'].includes(s.id) ? 84 : 44, len(s.p) * 0.62)));
const own = streets.filter(s => s.k !== 'link');      // a street of the city keeps its ground beside the end of an older road
const BEACH = [...SAND.map(p => [p[0] - 6, p[1]]), [2120, SAND.at(-1)[1]], [2120, SAND[0][1]]], inRing = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [x, z] = px(i, j), y = low(x, z); let on = seg.some(s => near(s.p, [x, z]).d < 47) || inRing(BEACH, x, z); if (y < (inRing(BEACH, x, z) ? -1.7 : 1.1)) on = false; if (on && bite.some(P => near(P, [x, z]).d < 26) && !own.some(t => near(t.p, [x, z]).d < t.half + 11)) on = false; if (on && !own.some(t => near(t.p, [x, z]).d < t.half + 7) && KEPT.some(r => r.pts.some(p => Math.abs(p[0] - x) < 34 + r.half && Math.abs(p[1] - z) < 34 + r.half && hyp(p, [x, z]) < 14 + r.half))) on = false; bit[j * W + i] = on ? 1 : 0; }
{   // holes are filled, then the longest outline; opened once so that no sliver stays
    const out = new Uint8Array(W * H), q = [0]; out[0] = 1; while (q.length) { const k = q.pop(), i = k % W, j = (k / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; const h = v * W + u; if (!bit[h] && !out[h]) { out[h] = 1; q.push(h); } } } for (let k = 0; k < bit.length; k++) bit[k] = out[k] ? 0 : 1;
    for (const want of [0, 1]) { const o = bit.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (o[k + a + b * W] === want) bit[k] = want; } }
    const lab = new Int32Array(W * H).fill(-1); let big = [0, -1]; for (let k0 = 0, n = 0; k0 < bit.length; k0++) if (bit[k0] && lab[k0] < 0) { const st = [k0]; lab[k0] = n; let c = 0; while (st.length) { const k = st.pop(); c++; for (const h of [k + 1, k - 1, k + W, k - W]) if (bit[h] && lab[h] < 0) { lab[h] = n; st.push(h); } } if (c > big[0]) big = [c, n]; n++; } for (let k = 0; k < bit.length; k++) if (lab[k] !== big[1]) bit[k] = 0;
}
const on = (i, j) => i >= 0 && j >= 0 && i < W && j < H && bit[j * W + i]; let edges = new Map(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (on(i, j)) for (const [a, b, p, q] of [[0, -1, [0, 0], [1, 0]], [1, 0, [1, 0], [1, 1]], [0, 1, [1, 1], [0, 1]], [-1, 0, [0, 1], [0, 0]]]) if (!on(i + a, j + b)) { const k = (i + p[0]) + ',' + (j + p[1]); (edges.get(k) || edges.set(k, []).get(k)).push([i + q[0], j + q[1]]); }
let ring = [], k0 = [...edges.keys()].sort((a, b) => { const [x, y] = a.split(',').map(Number), [u, v] = b.split(',').map(Number); return y - v || x - u; })[0], cur = k0; do { const [i, j] = cur.split(',').map(Number); ring.push([400 + i * M - M / 2, 224 + j * M - M / 2]); const n = edges.get(cur).shift(); cur = n[0] + ',' + n[1]; } while (cur !== k0 && ring.length < 5000);
{ const n = ring.length, s = ring.map((_, i) => { let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const p = ring[(i + k + n) % n]; x += p[0] / 7; z += p[1] / 7; } return [x, z]; }), h = n >> 1; ring = [...thin(s.slice(0, h + 1), 2.6).slice(0, -1), ...thin([...s.slice(h), s[0]], 2.6).slice(0, -1)]; }

const pack = P => P.map(p => [r1(p[0]), r1(p[1])]), b64 = a => Buffer.from(Int16Array.from(a, v => Math.round(v * 200)).buffer).toString('base64');
const data = { streets: streets.map(({ fixed, ...s }) => ({ ...s, p: pack(s.p) })), edge: pack(ring), cuts: CUTS, gone: GONE, bridge: ref.bridge, centres: ref.centres, parks: ref.parks, marks: ref.landmarks, sand: pack(SAND), grid: { x0: X0, z0: Z0, step: STEP, nx: NX, nz: NZ }, ground: b64(ctrl) };
const text = '// Generated by tools/world2/westcoast_net.mjs from specs/T-040-ref/plan.json. Do not edit.\n' + Object.entries(data).map(([k, v]) => `export const ${k.toUpperCase()} = ${k === 'streets' ? '[\n' + v.map(s => JSON.stringify(s)).join(',\n') + '\n]' : JSON.stringify(v)};`).join('\n') + '\n';
const file = new URL('js/world2/westcoast/data.js', root);
if (process.argv.includes('--check')) { const same = fs.readFileSync(file, 'utf8') === text; console.log(same ? 'PASS data.js is what the plan gives' : 'FAIL data.js differs from the plan'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, text);
console.log(report.join('\n')); console.log('streets', streets.length, 'km', r1(streets.reduce((n, s) => n + len(s.p), 0) / 1000), 'groups', groupsOf().map(g => g.length > 9 ? g.length : g.join('+')).join(' '), 'edge', ring.length, 'bytes', text.length);
