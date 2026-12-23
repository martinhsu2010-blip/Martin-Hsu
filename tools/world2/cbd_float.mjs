// T-032 L3a-3 CB10: does every separate piece of a building touch the building or the ground?
// A piece = triangles that share corner positions (a box, a cylinder, a kit part's shell). Two pieces
// touch when their surfaces come within REACH of each other, or one lies inside the box of a closed
// neighbour. Pure functions over the vertex data of a Geo (js/world2/cbd/geometry.js).
export const REACH = 0.06;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = v => Math.max(0, Math.min(1, v));
// Squared distance of segments p + s u, q + t v.
function segments(p, u, q, v) {
    const w = sub(p, q), a = dot(u, u), b = dot(u, v), c = dot(v, v), d = dot(u, w), e = dot(v, w), D = a * c - b * b;
    let s = D > 1e-12 ? clamp((b * e - c * d) / D) : 0, t = c > 0 ? clamp((b * s + e) / c) : 0;
    s = a > 0 ? clamp((b * t - d) / a) : 0;
    const r = [w[0] + s * u[0] - t * v[0], w[1] + s * u[1] - t * v[1], w[2] + s * u[2] - t * v[2]];
    return dot(r, r);
}
// Point p over the inside of triangle t: squared distance to its plane, else infinity.
function above(p, t) {
    const n = t.n, d = dot(sub(p, t.a), n);
    for (const [a, b] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) if (dot(cross(sub(b, a), sub(p, a)), n) < -1e-9) return Infinity;
    return d * d;
}
// Does segment a-b cross the inside of triangle t?
function pierces(a, b, t) {
    const da = dot(sub(a, t.a), t.n), db = dot(sub(b, t.a), t.n);
    if (da * db > 0 || da === db) return false;
    const f = da / (da - db), p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    return above(p, t) < Infinity;
}
export function near(s, t, reach) {
    for (let k = 0; k < 3; k++) if (s.lo[k] > t.hi[k] + reach || t.lo[k] > s.hi[k] + reach) return false;
    const r2 = reach * reach, A = [s.a, s.b, s.c], B = [t.a, t.b, t.c];
    for (const p of A) if (above(p, t) <= r2) return true;
    for (const p of B) if (above(p, s) <= r2) return true;
    for (let i = 0; i < 3; i++) if (pierces(A[i], A[(i + 1) % 3], t) || pierces(B[i], B[(i + 1) % 3], s)) return true;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (segments(A[i], sub(A[(i + 1) % 3], A[i]), B[j], sub(B[(j + 1) % 3], B[j])) <= r2) return true;
    return false;
}

// pos: xyz per vertex, index: triangles. ground(x, z): height that counts as ground there.
// Returns { pieces, loose: [{ lo, hi, triangles, gap }] }: the pieces that reach neither.
export function floating(pos, index, from, to, ground, reach = REACH) {
    const tri = [], ids = new Map(), up = [];
    const find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (i, j) => { i = find(i); j = find(j); if (i !== j) up[Math.max(i, j)] = Math.min(i, j); };
    const corner = i => { const k = Math.round(pos[i * 3] * 500) + ',' + Math.round(pos[i * 3 + 1] * 500) + ',' + Math.round(pos[i * 3 + 2] * 500); let v = ids.get(k); if (v === undefined) { v = up.length; up.push(v); ids.set(k, v); } return v; };
    up.push(0);                                                // 0 = the ground
    for (let i = from; i < to; i += 3) {
        const v = [index[i], index[i + 1], index[i + 2]], P = v.map(k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]), n = cross(sub(P[1], P[0]), sub(P[2], P[0])), l = Math.hypot(...n), c = v.map(corner);
        join(c[0], c[1]); join(c[1], c[2]);
        tri.push({ a: P[0], b: P[1], c: P[2], n: l > 0 ? n.map(q => q / l) : [0, 1, 0], id: c[0], lo: [0, 1, 2].map(k => Math.min(P[0][k], P[1][k], P[2][k])), hi: [0, 1, 2].map(k => Math.max(P[0][k], P[1][k], P[2][k])) });
    }
    const pieces = new Set(tri.map(t => find(t.id))).size;
    for (const t of tri) for (const p of [t.a, t.b, t.c]) if (p[1] <= ground(p[0], p[2]) + reach) { join(0, t.id); break; }
    // Candidates from a 3 m grid; pairs already joined are skipped, so most tests never run.
    const cells = new Map(), S = 3;
    tri.forEach((t, k) => { for (let x = Math.floor((t.lo[0] - reach) / S); x <= Math.floor((t.hi[0] + reach) / S); x++) for (let y = Math.floor((t.lo[1] - reach) / S); y <= Math.floor((t.hi[1] + reach) / S); y++) for (let z = Math.floor((t.lo[2] - reach) / S); z <= Math.floor((t.hi[2] + reach) / S); z++) { const q = x + ',' + y + ',' + z; let l = cells.get(q); if (!l) cells.set(q, l = []); l.push(k); } });
    for (const l of cells.values()) for (let i = 1; i < l.length; i++) for (let j = 0; j < i; j++) { const s = tri[l[i]], t = tri[l[j]]; if (find(s.id) !== find(t.id) && near(s, t, reach)) join(s.id, t.id); }
    const loose = new Map();
    for (const t of tri) { const r = find(t.id); if (r === find(0)) continue; let o = loose.get(r); if (!o) loose.set(r, o = { lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity], triangles: 0 }); o.triangles++; for (let k = 0; k < 3; k++) { o.lo[k] = Math.min(o.lo[k], t.lo[k]); o.hi[k] = Math.max(o.hi[k], t.hi[k]); } }
    return { pieces, loose: [...loose.values()].map(o => ({ triangles: o.triangles, lo: o.lo.map(v => +v.toFixed(2)), hi: o.hi.map(v => +v.toFixed(2)) })) };
}
