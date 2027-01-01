// T-060: the courses of the rides that run on rails or in troughs: curves in space with their banking, the speed along them and a table
// of time, for the meshes (machines.js), the running rides (motion.js) and later the riders. Pure numbers; needs the ground (land.js).
import { curve, clamp, mix, ss, lineOf, STATIONS, nearestOn, along, KART, LAKES } from './plan.js';
import { land, groundAt } from './land.js';
import { unit, cross, sub, add } from './kit.js';
const hyp = Math.hypot, G = 9.81;

// P: points [x, y, z] of a closed line, one per metre or so. min(s): the least speed (lifts, stations); loss: of the energy per metre.
function course(id, P, { min = () => 3, max = 60, loss = 0.0016, bank = 1, stop = null, turn = 5, gauge = 0.55 } = {}) {
    const n = P.length - 1, S = new Float32Array(n + 1); for (let i = 1; i <= n; i++) S[i] = S[i - 1] + hyp(...sub(P[i], P[i - 1])); const len = S[n], at = i => P[(i % n + n) % n];
    // Speed: twice round, so that the end meets the start.
    const V = new Float32Array(n + 1).fill(3); let e = 9; for (let r = 0; r < 2; r++) for (let i = 1; i <= n; i++) { const d = S[i] - S[i - 1]; e += 2 * G * (P[i - 1][1] - P[i][1]) - loss * e * d; const lo = min(S[i], len); if (e < lo * lo) e = lo * lo; const hi = typeof max === 'function' ? max(S[i], len) : max; if (e > hi * hi) e = hi * hi; V[i] = Math.sqrt(e); } V[0] = V[n];
    // The up of a car: against the force its riders feel, evened out.
    let U = []; for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), t = unit(sub(c, a)), d = hyp(...sub(c, a)) / 2, k = [(a[0] - 2 * b[0] + c[0]) / d / d, (a[1] - 2 * b[1] + c[1]) / d / d, (a[2] - 2 * b[2] + c[2]) / d / d], v = V[i] * V[i] * bank; let u = [k[0] * v, k[1] * v + G, k[2] * v]; const q = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = add(u, t, -q); U.push(u); }
    for (let r = 0; r < turn; r++) U = U.map((u, i) => { const a = U[(i - 1 + n) % n], b = U[(i + 1) % n], c = U[(i - 2 + n) % n], d = U[(i + 2) % n]; return [0, 1, 2].map(k => (c[k] + 2 * a[k] + 2 * u[k] + 2 * b[k] + d[k]) / 8); });
    const F = new Float32Array((n + 1) * 9); for (let i = 0; i <= n; i++) { const t = unit(sub(at(i + 1), at(i - 1))), u0 = U[i % n], q = u0[0] * t[0] + u0[1] * t[1] + u0[2] * t[2], u = unit(add(u0, t, -q)), r = cross(t, u); F.set(t, i * 9); F.set(u, i * 9 + 3); F.set(r, i * 9 + 6); }
    // Time at each point; a stop at the station.
    const W = new Float32Array(n + 1); let clock = 0; const halts = stop ? stop.map(h => ({ ...h, i: 0 })) : []; for (const h of halts) { let b = 1e9; for (let i = 0; i < n; i++) if (Math.abs(S[i] - h.s) < b) { b = Math.abs(S[i] - h.s); h.i = i; } }
    for (let i = 0; i <= n; i++) { if (i) clock += (S[i] - S[i - 1]) / Math.max(0.35, (V[i] + V[i - 1]) / 2); W[i] = clock; const h = halts.find(h => h.i === i); if (h && i < n) clock += h.wait; }
    return { id, n, P, S, F, V, W, len, time: clock, halts, gauge };
}
// The metres a car has gone at a time, with its stops. It neither stops nor starts at a stroke: the brakes and the wheels below it take EASE seconds,
// half of them of the time it stands.
export const EASE = 1.6;
export function sAt(c, t) { t = ((t % c.time) + c.time) % c.time; const W = c.W; for (const h of c.halts) { const a = t - W[h.i], b = a - h.wait; if (Math.abs(a) < EASE / 2) { t = W[h.i] - (EASE / 2 - a) ** 2 / (2 * EASE); break; } if (Math.abs(b) < EASE / 2) { t = W[h.i] + h.wait + (b + EASE / 2) ** 2 / (2 * EASE); break; } } let a = 0, b = c.n; while (b - a > 1) { const m = a + b >> 1; if (W[m] <= t) a = m; else b = m; } let from = W[a]; const h = c.halts.length ? c.halts.find(h => h.i === a) : null; if (h) { from += h.wait; if (t < from) return c.S[a]; } const f = clamp((t - from) / (W[b] - from || 1), 0, 1); return mix(c.S[a], c.S[b], f); }
// Place and axes at s metres: into out = [x, y, z, t3, u3, r3, speed].
export function poseAt(c, s, out) { s = ((s % c.len) + c.len) % c.len; let a = Math.min(c.n - 1, Math.floor(s / c.len * c.n)); while (a > 0 && c.S[a] > s) a--; while (a < c.n - 1 && c.S[a + 1] <= s) a++; const f = clamp((s - c.S[a]) / (c.S[a + 1] - c.S[a] || 1), 0, 1), p = c.P[a], q = c.P[a + 1]; for (let k = 0; k < 3; k++) out[k] = mix(p[k], q[k], f); for (let k = 0; k < 9; k++) out[3 + k] = mix(c.F[a * 9 + k], c.F[a * 9 + 9 + k], f); out[12] = mix(c.V[a], c.V[a + 1], f); return out; }

// Points [x, z, metres over the ground] or, with a fourth value 1, [x, z, level].
const rise = (P, step = 1) => curve(P.map(p => p[3] ? [p[0], p[2], p[1]] : [p[0], groundAt(p[0], p[1]) + p[2], p[1]]), true, step);
// Never nearer to the ground than `free` metres, without a kink.
const over = (Q, free) => { const n = Q.length - 1, least = typeof free === 'function' ? free : () => free; let L = Q.map(p => Math.max(0, groundAt(p[0], p[2]) + least(p) - p[1])); if (!L.some(v => v > 0)) return Q; for (let r = 0; r < 60; r++) L = L.map((v, i) => Math.max(v * 0.999, (L[(i - 1 + n) % n] + L[(i + 1) % n]) / 2 * 0.985)); return Q.map((p, i) => [p[0], p[1] + L[i], p[2]]); };

const even = (Q, times) => { const n = Q.length - 1; for (let r = 0; r < times; r++) { Q = Q.map((p, i) => { const a = Q[(i - 1 + n) % n], b = Q[(i + 1) % n]; return [0, 1, 2].map(k => (a[k] + 2 * p[k] + b[k]) / 4); }); Q[n] = Q[0].slice(); } return Q; };

let made = null;
// All courses. The page takes them as its worker found them: take().
export function tracks() { if (made && made.H === land.H) return made; const it = laying(); let r; while (!(r = it.next()).done); return r.value; }
export function take(T) { T.H = land.H; return made = T; }
function* laying() {
    if (made && made.H === land.H) return made; const L = land.level, T = { H: land.H };
    // ---- the steel coaster: over the hill, down its west side, a loop at its northern foot, back over its shoulder.
    { const y0 = L.station + 1.5, yl = L.loop + 2.6, loop = []; for (let i = 1; i < 24; i++) { const a = i / 24 * 2 * Math.PI, f = Math.sin(a / 2) ** 2, r = mix(23, 15, f); loop.push([-196 + r * Math.sin(a) * 0.86, 1787 + 7 * i / 24 - 3.5, yl + mix(21, 19.5, f) * (1 - Math.cos(a)), 1]); }
        const P = [[52, 1749, y0, 1], [26, 1749, y0, 1], [-4, 1751, y0 + 0.4, 1], [-34, 1766, y0 + 6, 1], [-62, 1796, 38, 1], [-100, 1846, 62, 1], [-140, 1898, 86, 1], [-164, 1930, 97, 1], [-190, 1952, 98, 1], [-222, 1950, 86, 1], [-246, 1928, 62, 1], [-262, 1896, 40, 1], [-272, 1856, yl + 7, 1], [-268, 1816, yl + 1.5, 1], [-246, 1789, yl, 1], [-226, 1784, yl, 1], [-214, 1783.5, yl, 1], [-207, 1783.5, yl, 1], [-201, 1783.5, yl, 1], ...loop, [-191, 1790.5, yl, 1], [-185, 1790.5, yl, 1], [-178, 1790.5, yl, 1], [-166, 1790, yl + 0.8, 1], [-146, 1787, yl + 3, 1], [-110, 1793, 33, 1], [-72, 1821, 38, 1], [-24, 1864, 47, 1], [20, 1886, 35, 1], [46, 1914, 25, 1], [38, 1950, 27, 1], [2, 1968, 45, 1], [-32, 1942, 62, 1], [-38, 1898, 72, 1], [-6, 1862, 62, 1], [32, 1838, 36, 1], [58, 1806, 19, 1], [72, 1778, y0 + 4, 1], [68, 1756, y0 + 0.7, 1]];
        const Q = even(over(rise(P), p => Math.abs(p[2] - 1749) < 9 && p[0] < 62 ? mix(1.3, 3.4, clamp((18 - p[0]) / 24, 0, 1)) : 3.4), 14), first = nearIndex(Q, -190, 1952), lift = nearIndex(Q, -4, 1751); let sTop = 0, sLift = 0, s = 0; for (let i = 1; i < Q.length; i++) { s += hyp(...sub(Q[i], Q[i - 1])); if (i === first) sTop = s; if (i === lift) sLift = s; }
        T.steel = course('steel', Q, { min: (s, l) => s < sLift ? 2.6 : s < sTop ? 5.2 : s > l - 26 ? 3 : 8, max: (s, l) => s < 40 ? 3.2 : s > l - 60 ? mix(4, 34, clamp((l - s) / 60, 0, 1)) : 31, loss: 0.0011, stop: [{ s: 20, wait: 60 }], turn: 7, gauge: 0.62 }); T.steel.lift = [sLift, sTop]; }
    yield;
    // ---- the wooden coaster: two rounds, the inner one low.
    { const P = [[112, 2034, 1.7], [150, 2033, 1.7], [190, 2033, 1.8], [228, 2038, 2.4], [256, 2060, 9], [264, 2098, 20], [254, 2138, 28], [222, 2166, 27], [184, 2174, 7], [146, 2172, 17], [104, 2174, 5], [62, 2162, 14.5], [42, 2130, 8], [48, 2092, 16], [80, 2068, 9], [122, 2064, 4.6], [164, 2072, 12], [204, 2084, 5], [226, 2110, 10], [206, 2140, 5], [160, 2148, 9.5], [112, 2142, 4], [80, 2120, 6.5], [70, 2090, 3.6], [68, 2058, 3], [84, 2038, 2]];
        const Q = even(over(rise(P), 1.6), 8), a = nearIndex(Q, 256, 2060), b = nearIndex(Q, 254, 2138); let s = 0, sa = 0, sb = 0; for (let i = 1; i < Q.length; i++) { s += hyp(...sub(Q[i], Q[i - 1])); if (i === a) sa = s; if (i === b) sb = s; }
        T.wood = course('wood', Q, { min: (s, l) => s < sa ? 2.6 : s < sb ? 4 : s > l - 30 ? 3 : 7, max: (s, l) => s < 60 ? 3.4 : s > l - 40 ? mix(4, 26, clamp((l - s) / 40, 0, 1)) : 26, loss: 0.0016, stop: [{ s: 50, wait: 52 }], bank: 0.55, turn: 9, gauge: 0.6 }); T.wood.lift = [sa, sb]; }
    yield;
    // ---- the family coaster of the fairytale land.
    { const P = [[-280, 1494, 1.5], [-262, 1494, 1.5], [-244, 1495, 1.6], [-231, 1503, 3], [-230, 1517, 6.5], [-241, 1528, 8.5], [-256, 1530, 8], [-268, 1524, 4], [-274, 1514, 3.2], [-283, 1510.5, 5], [-290.5, 1513.5, 6.2], [-296.5, 1510, 5.6], [-297, 1502, 4], [-290.5, 1495.3, 2.2]];
        T.family = course('family', rise(P), { min: (s, l) => s < 40 ? 2.2 : s < 70 ? 2.8 : 3.2, max: 9, loss: 0.004, stop: [{ s: 23, wait: 24 }], turn: 5, gauge: 0.45, bank: 0.7 }); T.family.lift = [36, 70]; }
    yield;
    // ---- the mine train of the frontier: once round the mountain over the creek, up its west side, through it and round again (landmarks.js).
    { const w = L.creekWater, at = L.mine + 1.5 - w, P = [[-27, 2107, at], [-27, 2098, at], [-27, 2089.5, at], [-25, 2082, at + 1.1], [-20, 2075.5, 2.5], [-9, 2069, 3.9], [8, 2065.5, 5.0], [22, 2070, 6.4], [33, 2080, 7.4], [37.5, 2094, 7.4], [36, 2110, 6.4], [30, 2126, 5.0], [16, 2139, 3.6], [-6, 2143, 3.4], [-24, 2136, 5.2], [-33, 2120, 8.0], [-31, 2103, 10.8], [-20, 2091, 13.2], [-6, 2092, 14.6], [8, 2097, 15.0], [22, 2098, 14.8], [35, 2100, 14.2], [38.5, 2112, 13.2], [32, 2127, 12.0], [17, 2137, 10.6], [0, 2138, 9.0], [-9, 2129, 6.6], [-15, 2119, 3.2], [-23, 2113, at + 0.4]];
        const Q = even(over(P.length ? curve(P.map(p => [p[0], w + p[2], p[1]]), true, 1) : [], 1.1), 5), a = nearIndex(Q, -24, 2136), b = nearIndex(Q, 8, 2097); let s = 0, sa = 0, sb = 0; for (let i = 1; i < Q.length; i++) { s += hyp(...sub(Q[i], Q[i - 1])); if (i === a) sa = s; if (i === b) sb = s; }
        T.mine = course('mine', Q, { min: s => s > sa && s < sb ? 3.6 : 4.4, max: (s, l) => s < 22 ? 2.4 : s > l - 28 ? mix(2.4, 11, (l - s) / 28) : 11, loss: 0.003, stop: [{ s: 16, wait: 22 }], turn: 7, gauge: 0.45, bank: 0.6 }); T.mine.lift = [sa, sb]; }
    yield;
    // ---- the log flume: a trough on trestles, a drop into its lake.
    { const y = L.flumeWater + 0.12, P = [[136, 1757, 1.25], [152, 1757, 1.25], [170, 1757, 1.25], [186, 1757, 1.5], [232, 1766, 3], [258, 1790, 7], [265, 1826, 15], [260, 1866, 21], [244, 1904, 24], [214, 1932, 24], [174, 1940, 23.5], [136, 1934, 23], [114, 1912, 22.5], [108, 1890, 21], [116, 1879, 15], [130, 1877, y + 4, 1], [146, 1877, y, 1], [186, 1877, y, 1], [212, 1874, y, 1], [232, 1862, 1.2], [230, 1838, 1.4], [204, 1824, 1.5], [168, 1818, 1.6], [134, 1806, 1.7], [120, 1784, 1.6], [122, 1764, 1.4]];
        const Q = over(rise(P), 1).map(p => p); T.flume = course('flume', Q.map(p => { const e = LAKES[1], w = hyp((p[0] - e.x) / e.rx, (p[2] - e.z) / e.rz) < 0.98; return w && p[1] < y + 3 ? [p[0], Math.max(y, p[1]), p[2]] : p; }), { min: () => 2.6, max: (s, l) => s < 28 ? 1.4 : s > l - 16 ? mix(1.4, 4, (l - s) / 16) : 17, loss: 0.012, stop: [{ s: 9, wait: 10 }, { s: 19, wait: 13 }], bank: 0, turn: 3, gauge: 0.8 }); const Qn = T.flume.P, a = nearIndex(Qn, 240, 1770), b = nearIndex(Qn, 262, 1850), c = nearIndex(Qn, 108, 1890), d = nearIndex(Qn, 146, 1877), e = nearIndex(Qn, 218, 1871); T.flume.lift = [T.flume.S[a], T.flume.S[b]]; T.flume.drop = [T.flume.S[c], T.flume.S[d]]; T.flume.lake = [T.flume.S[d], T.flume.S[e]]; }
    yield;
    // ---- the railway: at the level of its bed.
    { const l = lineOf('rail'), Q = l.pts.map((p, i) => [p[0], l.y[i] + 0.42, p[1]]), halts = STATIONS.map(st => { const [s] = nearestOn(l, st.x, st.z); return { id: st.id, s: (s + 16) % l.len, wait: 16 }; }).sort((a, b) => a.s - b.s), slow = s => { let d = 1e9; for (const h of halts) { const e = Math.abs(((s - h.s + l.len * 1.5) % l.len) - l.len / 2); d = Math.min(d, e); } return clamp(0.8 + Math.sqrt(0.5 * d) * 0.9, 0.8, 7.5); };
        T.train = course('train', Q, { min: slow, max: slow, stop: halts, bank: 0, turn: 1, gauge: 0.5 }); }
    yield;
    // ---- the go-kart track.
    { const l = lineOf('kart'), Q = l.pts.map((p, i) => [p[0], l.y[i], p[1]]), n = KART.length - 1, K = Q.map((_, i) => { const a = KART[(i - 4 + n) % n], b = KART[i % n], c = KART[(i + 4) % n], u = unit([b[0] - a[0], 0, b[1] - a[1]]), v = unit([c[0] - b[0], 0, c[1] - b[1]]); return clamp(4 / Math.sqrt(Math.max(1e-4, 1 - (u[0] * v[0] + u[2] * v[2]))) , 7, 15); }), k = l.len / n, slow = s => { let v = 99; for (let j = -3; j <= 9; j++) v = Math.min(v, K[((Math.round(s / k) + j) % n + n) % n] + Math.max(0, j) * 0.6); return v; };
        T.kart = course('kart', Q, { min: slow, max: slow, bank: 0, turn: 1 }); }
    yield; return made = T;
}
function nearIndex(Q, x, z) { let b = 1e9, k = 0; Q.forEach((p, i) => { const d = hyp(p[0] - x, p[2] - z); if (d < b) { b = d; k = i; } }); return k; }
void ss; void along;
