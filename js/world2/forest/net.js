// T-045: the roads of the forest as one network of curves: centre lines, widths, junctions with their fillets. Pure numbers,
// the same on the main thread and in the worker.
import { ROADS, JUNCTIONS, CLASS, VERGE } from './data.js';

const hyp = Math.hypot, RAD = Math.PI / 180;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const inRing = (P, x, z) => { let inside = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) inside = !inside; } return inside; };
export const toRing = (P, x, z) => { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], u = P[i][0] - a[0], v = P[i][1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v), 0, 1); d = Math.min(d, hyp(x - a[0] - t * u, z - a[1] - t * v)); } return d; };

// Centripetal Catmull-Rom through the points, with a phantom point beyond each end.
function curve(P, first, last) {
    const Q = [first, ...P, last], out = [];
    for (let k = 1; k < Q.length - 2; k++) {
        const [a, b, c, d] = [Q[k - 1], Q[k], Q[k + 1], Q[k + 2]], t1 = Math.sqrt(hyp(b[0] - a[0], b[1] - a[1])), t2 = t1 + Math.sqrt(hyp(c[0] - b[0], c[1] - b[1])), t3 = t2 + Math.sqrt(hyp(d[0] - c[0], d[1] - c[1])), n = Math.max(6, Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / 0.5));
        for (let i = k === 1 ? 0 : 1; i <= n; i++) {
            const t = t1 + (t2 - t1) * i / n, L = (p, q, s, e) => { const u = (e - t) / (e - s); return [p[0] * u + q[0] * (1 - u), p[1] * u + q[1] * (1 - u)]; };
            const A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3); out.push(L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2));
        }
    }
    return out;
}
export const STEP = 2;
// Points every STEP metres (a little less), with tangent and normal (the normal points to the right of x towards z).
function sample(P) {
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const len = S.at(-1), n = Math.ceil(len / STEP), d = len / n, x = new Float64Array(n + 1), z = new Float64Array(n + 1), tx = new Float64Array(n + 1), tz = new Float64Array(n + 1);
    for (let i = 0, k = 1; i <= n; i++) { const s = Math.min(len, i * d); while (k < P.length - 1 && S[k] < s) k++; const u = (s - S[k - 1]) / (S[k] - S[k - 1]); x[i] = mix(P[k - 1][0], P[k][0], u); z[i] = mix(P[k - 1][1], P[k][1], u); }
    x[0] = P[0][0]; z[0] = P[0][1]; x[n] = P.at(-1)[0]; z[n] = P.at(-1)[1];
    for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), u = x[b] - x[a], v = z[b] - z[a], l = hyp(u, v); tx[i] = u / l; tz[i] = v / l; }
    return { len, n, d, x, z, tx, tz };
}
export function build(flags = {}) {
    const use = ROADS.filter(r => !r.need || flags[r.need]), roads = [], byId = {};
    for (const def of use) {
        let p = def.p.map(q => [...q]), from = def.from, to = def.to;
        // Without downtown the highway starts where the old one did.
        if (def.id === 'highway' && !flags.cbd) { p.splice(0, 2, [391.1, -172.3], [450, -169]); from = { half: 17, over: 110, dir: -4.6, join: 'East–I12#0' }; }
        if (def.id === 'tokyo-gate' && flags.tokyo) from = { ...from, half: 7.6, over: 130 };
        if (def.id === 'shore-east' && flags.west) p.pop();
        if (def.id === 'shore-west' && flags.west) p[0] = [716.8, 272.5];       // the city's street ends 5 cm beside the old road
        const n = p.length, gap = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
        const partner = (id, at) => { const o = ROADS.find(r => r.id === id), k = o.p.findIndex(q => gap(q, at) < 0.01); return k === 0 ? o.p[1] : o.p[k - 1]; };
        // The point beyond an end that makes the curve itself, not only its tangent, arrive in the direction asked for: as far
        // from the end as the point before it, the line between the two being parallel to that direction.
        const beyond = (end, inner, a) => { const u = Math.cos(a * RAD), v = Math.sin(a * RAD), l = 2 * ((end[0] - inner[0]) * u + (end[1] - inner[1]) * v); return [inner[0] + l * u, inner[1] + l * v]; };
        const first = from ? beyond(p[0], p[1], from.dir) : def.back ? partner(def.back, p[0]) : [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]];
        const last = to ? beyond(p[n - 1], p[n - 2], to.dir) : def.on ? partner(def.on, p[n - 1]) : [2 * p[n - 1][0] - p[n - 2][0], 2 * p[n - 1][1] - p[n - 2][1]];
        // Two that go through a junction as one share its tangent there.
        const c = sample(curve(p, first, last)), k = CLASS[def.cls]; if (from) { c.tx[0] = Math.cos(from.dir * RAD); c.tz[0] = Math.sin(from.dir * RAD); } if (to) { c.tx[c.n] = Math.cos(to.dir * RAD); c.tz[c.n] = Math.sin(to.dir * RAD); }
        const r = { id: def.id, i: roads.length, cls: def.cls, half: def.half || k.half, edge: k.edge, grade: k.grade, soft: def.soft || k.soft, from, to, bridge: !!def.bridge, wave: def.wave, ...c };
        r.box = [Math.min(...c.x), Math.min(...c.z), Math.max(...c.x), Math.max(...c.z)];
        roads.push(r); byId[r.id] = r;
    }
    const net = { roads, byId, junctions: [], hash: new Map() };
    for (const r of roads) for (let i = 0; i < r.n; i++) { const m = 40; for (let a = Math.floor((Math.min(r.x[i], r.x[i + 1]) - m) / 32); a <= (Math.max(r.x[i], r.x[i + 1]) + m) / 32; a++) for (let b = Math.floor((Math.min(r.z[i], r.z[i + 1]) - m) / 32); b <= (Math.max(r.z[i], r.z[i + 1]) + m) / 32; b++) { const k = a * 4096 + b; let l = net.hash.get(k); if (!l) net.hash.set(k, l = []); const e = l.at(-1); if (e && e[0] === r && e[2] === i) e[2] = i + 1; else l.push([r, i, i + 1]); } }
    for (const j of JUNCTIONS) meet(net, j);
    return net;
}
export const halfAt = (r, q) => { let h = r.half; if (r.from) h = mix(r.from.half, h, ss(q / r.from.over)); if (r.to) h = mix(r.to.half, h, ss((r.len - q) / r.to.over)); return h; };
export function along(r, q) { q = clamp(q, 0, r.len); const u = q / r.d, i = Math.min(r.n - 1, Math.floor(u)), t = u - i, tx = mix(r.tx[i], r.tx[i + 1], t), tz = mix(r.tz[i], r.tz[i + 1], t), l = hyp(tx, tz); return { x: mix(r.x[i], r.x[i + 1], t), z: mix(r.z[i], r.z[i + 1], t), tx: tx / l, tz: tz / l, nx: -tz / l, nz: tx / l }; }
// Nearest point of a road: arc length q, signed offset o (to the side of the normal), distance d.
export function nearest(r, x, z, i0 = 0, i1 = r.n) {
    let b = Infinity, q = 0, o = 0;
    for (let i = i0; i < i1; i++) { const ax = r.x[i], az = r.z[i], u = r.x[i + 1] - ax, v = r.z[i + 1] - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1), dx = x - ax - t * u, dz = z - az - t * v, d = dx * dx + dz * dz; if (d < b) { b = d; q = (i + t) * r.d; o = u * dz - v * dx < 0 ? -1 : 1; } }
    b = Math.sqrt(b); return { r, q, d: b, o: o * b };
}
// Roads within reach of a point (40 m), nearest point of each.
export function near(net, x, z) { const l = net.hash.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (!l) return NONE; const out = []; for (const [r, a, b] of l) { const n = nearest(r, x, z, a, b), e = out.find(m => m.r === r); if (!e) out.push(n); else if (n.d < e.d) Object.assign(e, n); } return out; }
const NONE = [];

// ---- junctions. Arms = roads leaving the middle, in the order of their angle (x towards z). side +1: towards the next arm.
const TURN = [[30, 2.2], [50, 3], [65, 6], [150, 11], [181, 14]];
function meet(net, def) {
    const arms = [];
    for (const r of net.roads) {
        const n = nearest(r, def.x, def.z); if (n.d > 0.5) continue; const q = n.q;
        if (q < r.len - 3) arms.push({ r, q0: q, s: 1, len: r.len - q }); if (q > 3) arms.push({ r, q0: q, s: -1, len: q });
    }
    const J = { ...def, arms, flat: 0, ring: [], corners: [] };
    J.at = (a, u, off = 0) => { const p = along(a.r, a.q0 + a.s * u); return [p.x + p.nx * off * a.s, p.z + p.nz * off * a.s]; };
    for (const a of arms) { const p = J.at(a, 14); a.th = Math.atan2(p[1] - def.z, p[0] - def.x); a.open = [0, 0]; a.through = arms.some(b => b !== a && b.r === a.r); }
    // Two arms with one tangent are one road, too (the ends of data.js `on` and `back`).
    for (const a of arms) if (!a.through) { const p = along(a.r, a.q0), b = arms.find(b => b !== a && !b.through && (() => { const o = along(b.r, b.q0); return a.s * b.s * (p.tx * o.tx + p.tz * o.tz) < -0.985; })()); if (b) { a.pair = b; b.pair = a; } }
    arms.sort((a, b) => a.th - b.th);
    const H = (a, u) => halfAt(a.r, a.q0 + a.s * u), n = arms.length;
    arms.forEach((a, k) => {
        const b = arms[(k + 1) % n]; let w = b.th - a.th; if (w <= 0) w += 2 * Math.PI; const deg = w / RAD, one = a.r === b.r || a.pair === b;
        const R = TURN.find(t => deg <= t[0])?.[1] ?? 0;
        if (deg > 165 && one || !R) { J.corners.push({ a, b, R: 0, sa: 0, sb: 0 }); return; }
        // The middle of the fillet: R beyond the edges of both roads; the last such place seen from far away.
        let u = Math.min(90, a.len), c = null, m = null; const probe = v => { c = J.at(a, v, H(a, v) + R); m = nearest(b.r, c[0], c[1]); return m.d - halfAt(b.r, m.q) - R; };
        while (u > 0.5 && probe(u) > 0) u -= 0.5; let lo = u, hi = u + 0.5; for (let i = 0; i < 20; i++) { const v = (lo + hi) / 2; if (probe(v) > 0) hi = v; else lo = v; } probe(hi);
        const sb = Math.abs(m.q - b.q0), arc = [], p0 = J.at(a, hi, H(a, hi)), p1 = J.at(b, sb, -H(b, sb)); let a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]), a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]), da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const steps = Math.max(4, Math.ceil(Math.abs(da) * R / 1.6)); for (let i = 0; i <= steps; i++) arc.push(a0 + da * i / steps);
        a.open[1] = hi; b.open[0] = sb; J.corners.push({ a, b, R, c, arc, sa: hi, sb });
    });
    for (const a of arms) { a.mouth = Math.max(a.open[0], a.open[1]) + 0.5; J.flat = Math.max(J.flat, a.mouth + 9); }
    for (const a of arms) a.level = Math.min(a.len, a.mouth + (a.r.soft < 9 ? 0 : 9));
    // The paved outline, once round.
    const edge = (a, side, u0, u1) => { const m = Math.max(1, Math.ceil(Math.abs(u1 - u0) / 2)); for (let i = 0; i <= m; i++) { const u = mix(u0, u1, i / m), p = J.at(a, u, side * H(a, u)), l = J.ring.at(-1); if (!l || hyp(p[0] - l[0], p[1] - l[1]) > 0.05) J.ring.push(p); } };
    arms.forEach((a, k) => { edge(a, -1, a.open[0], a.mouth); edge(a, 1, a.mouth, a.open[1]); const e = J.corners[k]; if (e.R) for (const t of e.arc.slice(1, -1)) J.ring.push([e.c[0] + e.R * Math.cos(t), e.c[1] + e.R * Math.sin(t)]); });
    const f = J.ring[0], l = J.ring.at(-1); if (hyp(f[0] - l[0], f[1] - l[1]) < 0.05) J.ring.pop();
    J.box = [Math.min(...J.ring.map(p => p[0])) - 1, Math.min(...J.ring.map(p => p[1])) - 1, Math.max(...J.ring.map(p => p[0])) + 1, Math.max(...J.ring.map(p => p[1])) + 1];
    net.junctions.push(J);
}
export const paved = (J, x, z) => x > J.box[0] && x < J.box[2] && z > J.box[1] && z < J.box[3] && inRing(J.ring, x, z);
void VERGE;
