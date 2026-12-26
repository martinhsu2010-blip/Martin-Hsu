// T-046 stage 1: the new roads of the north coast as curves, and the six places where they join others. Pure numbers, the same
// on the main thread, in the worker and in Node.
//   port-main  from the coast road past the port and back to it      port-yard  through the port, from gate to gate
//   knoll-west from the two lanes that met in the village of Knoll to the west coast road
const hyp = Math.hypot;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const inRing = (P, x, z) => { let inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) inside = !inside; } return inside; };
export const toRing = (P, x, z) => { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], u = P[i][0] - a[0], v = P[i][1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, hyp(x - a[0] - t * u, z - a[1] - t * v)); } return d; };

// half: paved half width; line: metres from the middle to the white line at the edge.
export const WIDE = { port: { half: 6.5, line: 3.65 }, lane: { half: 5, line: 3.65 }, coast: { half: 10, line: 7.3 } };
export const VERGE = 1.6;

// Straights and arcs through corners [x, z, radius].
function corners(P) {
    const out = [P[0].slice(0, 2)]; for (let i = 1; i < P.length - 1; i++) {
        const [x, z, R] = P[i], a = P[i - 1], b = P[i + 1], la = hyp(a[0] - x, a[1] - z), lb = hyp(b[0] - x, b[1] - z), u = [(a[0] - x) / la, (a[1] - z) / la], v = [(b[0] - x) / lb, (b[1] - z) / lb], half = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2, T = R / Math.tan(half), m = [u[0] + v[0], u[1] + v[1]], lm = hyp(...m), c = [x + m[0] / lm * R / Math.sin(half), z + m[1] / lm * R / Math.sin(half)], a0 = Math.atan2(z + u[1] * T - c[1], x + u[0] * T - c[0]); let d = Math.atan2(z + v[1] * T - c[1], x + v[0] * T - c[0]) - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const n = Math.ceil(Math.abs(d) * R / 0.5); for (let k = 0; k <= n; k++) out.push([c[0] + R * Math.cos(a0 + d * k / n), c[1] + R * Math.sin(a0 + d * k / n)]);
    }
    out.push(P.at(-1).slice(0, 2)); return out;
}
// Centripetal Catmull-Rom, with a phantom point beyond each end.
function curve(P) {
    const e = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]], Q = [e(P[0], P[1]), ...P, e(P.at(-1), P.at(-2))], out = [];
    for (let k = 1; k < Q.length - 2; k++) {
        const [a, b, c, d] = [Q[k - 1], Q[k], Q[k + 1], Q[k + 2]], t1 = Math.sqrt(hyp(b[0] - a[0], b[1] - a[1])), t2 = t1 + Math.sqrt(hyp(c[0] - b[0], c[1] - b[1])), t3 = t2 + Math.sqrt(hyp(d[0] - c[0], d[1] - c[1])), n = Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / 0.5);
        for (let i = k === 1 ? 0 : 1; i <= n; i++) { const t = t1 + (t2 - t1) * i / n, L = (p, q, s, f) => { const u = (f - t) / (f - s); return [p[0] * u + q[0] * (1 - u), p[1] * u + q[1] * (1 - u)]; }, A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3); out.push(L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2)); }
    }
    return out;
}
// A line on wheels: points with arc length, tangent, half width. step: new points every so many metres; 0 keeps those given.
export function line(id, P, wide, step = 2, y = null) {
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); let pts = P, s = S, h = y;
    if (step) { const len = S.at(-1), n = Math.ceil(len / step); pts = []; s = []; for (let i = 0, k = 1; i <= n; i++) { const q = len * i / n; while (k < P.length - 1 && S[k] < q) k++; const u = (q - S[k - 1]) / (S[k] - S[k - 1] || 1); pts.push([mix(P[k - 1][0], P[k][0], u), mix(P[k - 1][1], P[k][1], u)]); s.push(q); } h = null; }
    const n = pts.length - 1, L = { id, n, len: s[n], x: Float64Array.from(pts, p => p[0]), z: Float64Array.from(pts, p => p[1]), s: Float64Array.from(s), tx: new Float64Array(n + 1), tz: new Float64Array(n + 1), y: h ? Float64Array.from(h) : new Float64Array(n + 1), ...wide };
    for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), u = L.x[b] - L.x[a], v = L.z[b] - L.z[a], l = hyp(u, v) || 1; L.tx[i] = u / l; L.tz[i] = v / l; }
    L.x0 = Math.min(...L.x) - 60; L.x1 = Math.max(...L.x) + 60; L.bins = Array.from({ length: Math.ceil((L.x1 - L.x0) / 16) }, () => [n, 0]);      // which pieces matter for a place, by x (60 m and nearer)
    for (let i = 0; i < n; i++) for (let k = Math.max(0, Math.floor((Math.min(L.x[i], L.x[i + 1]) - 60 - L.x0) / 16)); k <= Math.min(L.bins.length - 1, (Math.max(L.x[i], L.x[i + 1]) + 60 - L.x0) / 16); k++) { L.bins[k][0] = Math.min(L.bins[k][0], i); L.bins[k][1] = Math.max(L.bins[k][1], i + 1); }
    return L;
}
const spot = (L, q) => { q = clamp(q, 0, L.len); let i = Math.min(L.n - 1, Math.floor(q / L.len * L.n)); while (i > 0 && L.s[i] > q) i--; while (i < L.n - 1 && L.s[i + 1] < q) i++; return [i, (q - L.s[i]) / (L.s[i + 1] - L.s[i] || 1)]; };
export function along(L, q) { const [i, t] = spot(L, q), tx = mix(L.tx[i], L.tx[i + 1], t), tz = mix(L.tz[i], L.tz[i + 1], t), l = hyp(tx, tz); return { x: mix(L.x[i], L.x[i + 1], t), z: mix(L.z[i], L.z[i + 1], t), tx: tx / l, tz: tz / l, nx: -tz / l, nz: tx / l }; }
export const heightOn = (L, q) => { const [i, t] = spot(L, q); return mix(L.y[i], L.y[i + 1], t); };
// Nearest place of a line: arc length q, signed distance o (+: right of the way it runs), distance d. all: look at every piece.
export function nearest(L, x, z, all = false) {
    let b = Infinity, q = 0, o = 1, i0 = 0, i1 = L.n; if (!all) { const e = L.bins[clamp(Math.floor((x - L.x0) / 16), 0, L.bins.length - 1)]; if (x >= L.x0 && x < L.x1 && e[1] > e[0]) [i0, i1] = e; }
    for (let i = i0; i < i1; i++) { const ax = L.x[i], az = L.z[i], u = L.x[i + 1] - ax, v = L.z[i + 1] - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v || 1), 0, 1), dx = x - ax - t * u, dz = z - az - t * v, d = dx * dx + dz * dz; if (d < b) { b = d; q = mix(L.s[i], L.s[i + 1], t); o = u * dz - v * dx < 0 ? -1 : 1; } }
    b = Math.sqrt(b); return { q, d: b, o: o * b };
}

// A junction: arms leave the middle; between two neighbours a fillet of radius R. arms: { L, q0, s (+1 along the line), yield }.
function meet(id, x, z, list, R) {
    const J = { id, x, z, arms: list, ring: [], corners: [] }, H = a => a.L.half; J.at = (a, u, off = 0) => { const p = along(a.L, a.q0 + a.s * u); return [p.x + p.nx * off * a.s, p.z + p.nz * off * a.s]; };
    for (const a of list) { const p = J.at(a, 14); a.th = Math.atan2(p[1] - z, p[0] - x); a.open = [0, 0]; a.fix = [[0, 0], [0, 0]]; } list.sort((a, b) => a.th - b.th);
    list.forEach((a, k) => {
        const b = list[(k + 1) % list.length]; let w = b.th - a.th; if (w <= 0) w += 2 * Math.PI; if (w > 2.75) { J.corners.push({ a, b, R: 0 }); return; }
        let u = 60, c, m; const probe = v => { c = J.at(a, v, H(a) + R); m = nearest(b.L, c[0], c[1], true); return m.d - H(b) - R; }; while (u > 0.5 && probe(u) > 0) u -= 0.5; let lo = u, hi = u + 0.5; for (let i = 0; i < 24; i++) { const v = (lo + hi) / 2; if (probe(v) > 0) hi = v; else lo = v; } probe(hi);
        const sb = Math.abs(m.q - b.q0), p0 = J.at(a, hi, H(a)), p1 = J.at(b, sb, -H(b)), a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]); let d = Math.atan2(p1[1] - c[1], p1[0] - c[0]) - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        { const e = [c[0] + R * Math.cos(a0 + d), c[1] + R * Math.sin(a0 + d)]; b.fix[0] = [e[0] - p1[0], e[1] - p1[1]]; } const n = Math.max(5, Math.ceil(Math.abs(d) * R / 1.4)); a.open[1] = hi; b.open[0] = sb; J.corners.push({ a, b, R, c, sa: hi, sb, arc: Array.from({ length: n + 1 }, (_, i) => a0 + d * i / n) });
    });
    for (const a of list) a.mouth = Math.max(a.open[0], a.open[1]) + 1;
    const put = p => { const l = J.ring.at(-1); if (!l || hyp(p[0] - l[0], p[1] - l[1]) > 0.05) J.ring.push(p); }, edge = (a, side, u0, u1) => { const m = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 1.5)); const f = a.fix[side < 0 ? 0 : 1], o = a.open[side < 0 ? 0 : 1]; for (let i = 0; i <= m; i++) { const u = mix(u0, u1, i / m), k = clamp((a.mouth - u) / (a.mouth - o || 1), 0, 1), p = J.at(a, u, side * H(a)); put([p[0] + f[0] * k, p[1] + f[1] * k]); } };
    list.forEach((a, k) => { edge(a, -1, a.open[0], a.mouth); for (let i = 1; i < 4; i++) put(J.at(a, a.mouth, H(a) * (i / 2 - 1))); edge(a, 1, a.mouth, a.open[1]); const e = J.corners[k]; if (e.R) for (const t of e.arc.slice(1, -1)) put([e.c[0] + e.R * Math.cos(t), e.c[1] + e.R * Math.sin(t)]); });
    J.box = [Math.min(...J.ring.map(p => p[0])), Math.min(...J.ring.map(p => p[1])), Math.max(...J.ring.map(p => p[0])), Math.max(...J.ring.map(p => p[1]))]; return J;
}
export const paved = (J, x, z) => x > J.box[0] && x < J.box[2] && z > J.box[1] && z < J.box[3] && inRing(J.ring, x, z);

export const MAIN_Z = -1990, ENDS = { west: [-200, -1920], east: [540, -1952] };
// old: the older roads they join, as lines (land.js): coast (C2 to C4), cape (C0 to C1), windridge and northgate (from Knoll).
export function build(old) {
    const [wx, wz] = ENDS.west, [ex, ez] = ENDS.east, W = WIDE.port, snap = p => { const n = nearest(old.cape, p[0], p[1], true), a = along(old.cape, n.q); return [a.x, a.z]; };
    const main = line('port-main', corners([[wx, wz], [-169, MAIN_Z, 60], [530, MAIN_Z, 40], [ex, ez]]), W, 2);
    const yard = line('port-yard', corners([[10, MAIN_Z], [10, -2058, 18], [360, -2058, 18], [360, MAIN_Z]]), W, 2), knoll = line('knoll-west', curve([[-560, -1650], [-610, -1652], [-668, -1642], [-715, -1622], snap([-760, -1615])]), WIDE.lane, 2);
    const roads = [main, yard, knoll], J = [], arm = (L, q0, s, o = {}) => ({ L, q0, s, ...o });
    const through = (id, L, x, z, side, R) => { const n = nearest(L, x, z, true); J.push(meet(id, x, z, [arm(L, n.q, 1), arm(L, n.q, -1), side], R)); };
    through('west', old.coast, wx, wz, arm(main, 0, 1, { yield: 'stop' }), 10); through('east', old.coast, ex, ez, arm(main, main.len, -1, { yield: 'stop' }), 10);
    through('gate-west', main, 10, MAIN_Z, arm(yard, 0, 1, { yield: 'way' }), 10); through('gate-east', main, 360, MAIN_Z, arm(yard, yard.len, -1, { yield: 'way' }), 10);
    { const a = along(knoll, knoll.len); through('cape', old.cape, a.x, a.z, arm(knoll, knoll.len, -1, { yield: 'stop' }), 9); }
    J.push(meet('knoll', -560, -1650, [arm(knoll, 0, 1), arm(old.windridge, 0, 1), arm(old.northgate, 0, 1, { yield: 'stop' })], 10));
    return { roads, main, yard, knoll, old, junctions: J, by: Object.fromEntries(J.map(j => [j.id, j])) };
}
