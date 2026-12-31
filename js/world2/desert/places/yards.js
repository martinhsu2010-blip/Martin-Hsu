// T-059 stage B: the paving of the yards (plan.js), in the ground of the desert itself: the far grade of that is always loaded, so a yard is
// there before anything that stands on it. Layout and kinds of vertices: ../ground.js; line bits 32 (a zebra) and 64 (bays to park in): ../material.js.
import { MORE, edgeAt } from '../plan.js';
import { along, clamp } from '../line.js';
import { tone, cellAt, CELLS } from '../ground.js';
import { yards, levelOf, LIFT, ZEBRAS } from './plan.js';

const STEP = [4, 8, 16], LEN = 16, CURB = [0.46, 0.41, 0.34], FLAG = [0.40, 0.335, 0.26];
const sorted = a => a.sort((p, q) => p - q).filter((v, i, L) => !i || v - L[i - 1] > 0.05);
// The blocks of 16 m along a yard, by the square of the ground in which they lie.
let cells = null; const blocksOf = id => { if (!cells) { cells = Array.from({ length: CELLS }, () => []); for (const y of yards) for (let a = y.q0; a < y.q1 - 0.05; a += LEN) { const p = along(y.r, Math.min(y.q1, a + LEN / 2)), u = y.s * y.deep / 2; cells[cellAt(p.x + p.nx * u, p.z + p.nz * u)].push([y, a]); } } return cells[id]; };
function block(K, y, from, lod) {
    const to = Math.min(y.q1, from + LEN), { r, s } = y, stone = y.top === 'asphalt', inside = q => q > from && q < to, Q = [from, to]; for (let q = from + STEP[lod]; q < to - 1; q += STEP[lod]) Q.push(q);
    for (const c of [...y.bays, ...(y.hole ? [y.hole] : [])]) for (const q of [c[0], c[1]]) if (inside(q)) Q.push(q); sorted(Q);
    const at = (q, u, d) => { const p = along(r, q); return [p.x + p.nx * s * u, levelOf(y, q) - d, p.z + p.nz * s * u]; }, up = [0, 1, 0];
    const v = (q, u, lines, g) => { const p = at(q, u, 0.012); return stone ? K.v(p, up, s * u, q, [clamp(Math.min(y.deep - u, q - y.q0, y.q1 - q), 0, 12) / 12, g, 1, 1], [2, lines, 0, 0]) : K.v(p, up, p[0], p[2], tone(p[0], p[2]), [1, 225, 255, 0]); };
    // Seen from above the corners run a, b, c, d against the clock.
    const quad = (a, b, c, d) => { if (s < 0) { K.tri(a, b, c); K.tri(a, c, d); } else { K.tri(a, c, b); K.tri(a, d, c); } };
    for (let k = 1; k < Q.length; k++) {
        const q0 = Q[k - 1], q1 = Q[k], m = (q0 + q1) / 2, e = edgeAt(r, m, s), U = [e, y.deep], here = y.bays.filter(b => m > b[0] && m < b[1]), hole = y.hole && m > y.hole[0] && m < y.hole[1] ? y.hole : null;
        for (const b of here) U.push(b[2], b[3]); if (hole) U.push(hole[2], hole[3]); if (lod < 2) for (let u = 16; u < y.deep - 4; u += 16) U.push(u); sorted(U);
        for (let j = 1; j < U.length; j++) {
            const u0 = U[j - 1], u1 = U[j], w = (u0 + u1) / 2; if (hole && w > hole[2] && w < hole[3]) continue; const b = here.find(b => w > b[2] && w < b[3]), lines = b ? 64 : 0, g = b ? b[4] : 0, c0 = j === 1 ? edgeAt(r, q0, s) - 0.25 : u0, c1 = j === 1 ? edgeAt(r, q1, s) - 0.25 : u0;
            quad(v(q0, c0, lines, g), v(q1, c1, lines, g), v(q1, u1, lines, g), v(q0, u1, lines, g));
        }
        verge(q => [q, y.deep], [0, 1], q0, q1);
    }
    // Gravel along the borders, down into the ground; the corners with them.
    function verge(P, way, t0, t1) {
        const row = t => [[0, 0.02, 255], [1.7, 0.16, 190], [4.2, 1.2, 0]].map(([o, d, g]) => { const [q, u] = P(t), p = along(r, clamp(q + way[0] * o, 0, r.len)), over = q + way[0] * o - clamp(q + way[0] * o, 0, r.len), w = s * (u + way[1] * o), x = p.x + p.nx * w + p.tx * over, z = p.z + p.nz * w + p.tz * over; return K.v([x, levelOf(y, q) - d, z], [0, 1, 0], x, z, tone(x, z), [1, g, 255, 0]); }), A = row(t0), B = row(t1);
        for (let i = 1; i < 3; i++) if (way[0] < 0) quad(A[i], A[i - 1], B[i - 1], B[i]); else if (way[0]) quad(A[i - 1], A[i], B[i], B[i - 1]); else quad(A[i - 1], B[i - 1], B[i], A[i]);
    }
    for (const [q, w] of [[y.q0, -1], [y.q1, 1]]) if (Math.abs(q - (w < 0 ? from : to)) < 0.01) {
        for (let u = edgeAt(r, q, s) - 0.2; u < y.deep - 0.01;) { const n = Math.min(y.deep, u + [6, 12, 90][lod]); verge(t => [q, t], [w, 0], u, n); u = n; }
        const c = (a, b, d, g) => { const p = along(r, clamp(q + w * a, 0, r.len)), x = p.x + p.nx * s * (y.deep + b), z = p.z + p.nz * s * (y.deep + b); return K.v([x, levelOf(y, q) - d, z], up, x, z, tone(x, z), [1, g, 255, 0]); }, C = [[0, 0, 0.02, 255], [4.2, 0, 1.2, 0], [3, 3, 1.2, 0], [0, 4.2, 1.2, 0]].map(a => c(...a)); if (w > 0) quad(...C); else quad(C[0], C[3], C[2], C[1]);
    }
    // Kerbed pavements: flags of 3.2 m near by, the kerb of a lighter stone.
    for (const [a, b, o0, o1] of y.slabs) {
        const q0 = Math.max(a, from), q1 = Math.min(b, to); if (q1 - q0 < 0.05) continue; const n = Math.max(1, Math.ceil((q1 - q0) / [3.2, 8, 16][lod])), P = (q, u, d) => at(q, u, d - LIFT), k = 0.28, tint = (c, f) => [c[0] * f, c[1] * f, c[2] * f, 1], M = [3, 14, 120, 0];
        // Open over the pool.
        const H = y.hole && y.hole[2] > o0 && y.hole[3] < o1 ? y.hole : null, T = Array.from({ length: n + 1 }, (_, i) => q0 + (q1 - q0) * i / n); if (H) for (const q of [H[0], H[1]]) if (q > q0 && q < q1) T.push(q); T.sort((e, f) => e - f);
        for (let i = 0; i + 1 < T.length; i++) {
            const u = T[i], w = T[i + 1], f = 0.95 + 0.10 * ((Math.imul((u * 7 | 0) + y.i * 13, 2654435761) >>> 24) / 255), open = H && (u + w) / 2 > H[0] && (u + w) / 2 < H[1]; if (w - u < 0.01) continue; for (const [e, d] of open ? [[o0 + k, H[2]], [H[3], o1]] : [[o0 + k, o1]]) K.face(P(u, e, 0), P(w, e, 0), P(w, d, 0), P(u, d, 0), up, tint(FLAG, f), M); K.face(P(u, o0, 0), P(w, o0, 0), P(w, o0 + k, 0), P(u, o0 + k, 0), up, tint(CURB, 1), M);
            const c = along(r, u), N = [-c.nx * s, 0, -c.nz * s]; K.face(P(u, o0, 0), P(w, o0, 0), P(w, o0, LIFT + 0.05), P(u, o0, LIFT + 0.05), N, tint(CURB, 0.8), M); if (lod < 2) K.face(P(u, o1, 0), P(w, o1, 0), P(w, o1, LIFT + 0.05), P(u, o1, LIFT + 0.05), N.map(v => -v), tint(CURB, 0.8), M);
        }
        for (const [q, w] of [[a, -1], [b, 1]]) if (q >= from - 0.01 && q <= to + 0.01 && (w < 0 ? q < to : q > from)) { const c = along(r, q); K.face(P(q, o0, 0), P(q, o1, 0), P(q, o1, LIFT + 0.05), P(q, o0, LIFT + 0.05), [c.tx * w, 0, c.tz * w], tint(CURB, 0.8), M); }
    }
}
MORE.draw = (K, id, lod) => { for (const [y, a] of blocksOf(id)) block(K, y, a, lod); };
MORE.zebra = (r, q) => r.id === 'main' && ZEBRAS.some(z => Math.abs(z - q) < 1.7);
