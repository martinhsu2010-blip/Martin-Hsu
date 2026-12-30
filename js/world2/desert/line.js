// T-059: lines on the ground: roads of this desert and the older ones they meet. Pure numbers, the same in the game, in the worker
// and in Node. n points to the right of the way: (tx, tz) -> (-tz, tx).
const hyp = Math.hypot;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const inRing = (P, x, z) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b]; if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
export const toRing = (P, x, z) => { let d = 1e18; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b], u = q[0] - p[0], v = q[1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, (x - p[0] - t * u) ** 2 + (z - p[1] - t * v) ** 2); } return Math.sqrt(d); };

// Centripetal Catmull-Rom through points [x, z, y], sampled every half metre; y goes along linearly. from, to: a point [x, z] of the road that
// goes on beyond an end, so that the two lie in one line there.
function curve(P, from, to) {
    const e = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1], a[2]], Q = [from || e(P[0], P[1]), ...P, to || e(P.at(-1), P.at(-2))], out = [];
    for (let k = 1; k < Q.length - 2; k++) {
        const [a, b, c, d] = [Q[k - 1], Q[k], Q[k + 1], Q[k + 2]], t1 = Math.sqrt(hyp(b[0] - a[0], b[1] - a[1])), t2 = t1 + Math.sqrt(hyp(c[0] - b[0], c[1] - b[1])), t3 = t2 + Math.sqrt(hyp(d[0] - c[0], d[1] - c[1])), n = Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / 0.5);
        for (let i = k === 1 ? 0 : 1; i <= n; i++) { const t = t1 + (t2 - t1) * i / n, L = (p, q, s, f) => { const u = (f - t) / (f - s); return [p[0] * u + q[0] * (1 - u), p[1] * u + q[1] * (1 - u)]; }, A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3), p = L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2); out.push([p[0], p[1], mix(b[2], c[2], i / n)]); }
    }
    return out;
}
// A line with rows every `step` metres. half: half the paving. smooth: metres over which its height is evened out; the ends stay.
export function line(id, i, P, half, { step = 4, smooth = 0, bent = true, from = null, to = null } = {}) {
    const D = bent ? curve(P, from, to) : P, S = [0]; for (let k = 1; k < D.length; k++) S.push(S[k - 1] + hyp(D[k][0] - D[k - 1][0], D[k][1] - D[k - 1][1])); const len = S.at(-1), n = Math.ceil(len / step), F = () => new Float64Array(n + 1), r = { id, i, n, len, half, x: F(), z: F(), y: F(), tx: F(), tz: F(), d: len / n };
    for (let a = 0, k = 1; a <= n; a++) { const q = len * a / n; while (k < D.length - 1 && S[k] < q) k++; const u = (q - S[k - 1]) / (S[k] - S[k - 1] || 1); r.x[a] = mix(D[k - 1][0], D[k][0], u); r.z[a] = mix(D[k - 1][1], D[k][1], u); r.y[a] = mix(D[k - 1][2], D[k][2], u); }
    for (let k = 0; k <= n; k++) { const a = Math.max(0, k - 1), b = Math.min(n, k + 1), u = r.x[b] - r.x[a], v = r.z[b] - r.z[a], l = hyp(u, v) || 1; r.tx[k] = u / l; r.tz[k] = v / l; }
    if (smooth) { const w = Math.round(smooth / r.d), raw = r.y.slice(), get = k => k < 0 ? 2 * raw[0] - raw[Math.min(n, -k)] : k > n ? 2 * raw[n] - raw[Math.max(0, 2 * n - k)] : raw[k]; for (let k = 0; k <= n; k++) { let s = 0, m = 0; for (let e = -w; e <= w; e++) { const g = 1 - Math.abs(e) / (w + 1); s += g * get(k + e); m += g; } r.y[k] = s / m; } }
    return r;
}
export function along(r, q) { q = clamp(q, 0, r.len); const u = q / r.d, i = Math.min(r.n - 1, Math.floor(u)), t = u - i, tx = mix(r.tx[i], r.tx[i + 1], t), tz = mix(r.tz[i], r.tz[i + 1], t), l = hyp(tx, tz) || 1; return { x: mix(r.x[i], r.x[i + 1], t), z: mix(r.z[i], r.z[i + 1], t), y: mix(r.y[i], r.y[i + 1], t), tx: tx / l, tz: tz / l, nx: -tz / l, nz: tx / l, g: (r.y[i + 1] - r.y[i]) / r.d }; }
export const heightOn = (r, q) => { q = clamp(q, 0, r.len); const u = q / r.d, i = Math.min(r.n - 1, Math.floor(u)); return mix(r.y[i], r.y[i + 1], u - i); };
// The nearest place on the whole of one line: q along, d metres away, o to the side.
export function nearest(r, x, z) {
    let b = 1e18, q = 0, o = 1; for (let i = 0; i < r.n; i++) { const u = r.x[i + 1] - r.x[i], v = r.z[i + 1] - r.z[i], a = x - r.x[i], c = z - r.z[i], t = clamp((a * u + c * v) / (u * u + v * v), 0, 1), e = a - t * u, f = c - t * v, d = e * e + f * f; if (d < b) { b = d; q = (i + t) * r.d; o = u * c - v * a > 0 ? 1 : -1; } }
    b = Math.sqrt(b); return { r, q, d: b, o: o * b };
}
// Pieces of many lines by squares of 16 m, as far as `reach` metres.
export function hashed(lines, box, reach) {
    const C = 16, CX = Math.ceil((box[2] - box[0]) / C), CZ = Math.ceil((box[3] - box[1]) / C), bins = Array.from({ length: CX * CZ }, () => []), NONE = [], hits = lines.map(r => ({ r, d: 1e9, q: 0, o: 0 }));
    lines.forEach((r, k) => { for (let i = 0; i < r.n; i++) { const x0 = Math.min(r.x[i], r.x[i + 1]) - reach, x1 = Math.max(r.x[i], r.x[i + 1]) + reach, z0 = Math.min(r.z[i], r.z[i + 1]) - reach, z1 = Math.max(r.z[i], r.z[i + 1]) + reach; for (let b = Math.max(0, Math.floor((z0 - box[1]) / C)); b <= Math.min(CZ - 1, (z1 - box[1]) / C); b++) for (let a = Math.max(0, Math.floor((x0 - box[0]) / C)); a <= Math.min(CX - 1, (x1 - box[0]) / C); a++) bins[b * CX + a].push(k << 16 | i); } });
    // For each line near a point its nearest place, into the same list each time. d = 1e9: out of reach.
    return function near(x, z) {
        for (const h of hits) h.d = 1e18; const a = Math.floor((x - box[0]) / C), b = Math.floor((z - box[1]) / C), L = a < 0 || b < 0 || a >= CX || b >= CZ ? NONE : bins[b * CX + a];
        for (let k = 0; k < L.length; k++) { const h = hits[L[k] >> 16], r = h.r, i = L[k] & 0xffff, u = r.x[i + 1] - r.x[i], v = r.z[i + 1] - r.z[i], p = x - r.x[i], c = z - r.z[i], t = clamp((p * u + c * v) / (u * u + v * v), 0, 1), e = p - t * u, f = c - t * v, d = e * e + f * f; if (d < h.d) { h.d = d; h.q = (i + t) * r.d; h.o = u * c - v * p > 0 ? 1 : -1; } }
        for (const h of hits) if (h.d < 1e18) { h.d = Math.sqrt(h.d); h.o *= h.d; } else h.d = 1e9; return hits;
    };
}
