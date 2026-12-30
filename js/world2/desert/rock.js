// T-059: all rock of the desert: the beds it is made of, the walls of the canyon, buttes, towers, the ridge with the tunnel, the arch,
// boulders. The beds are one table by height, read by the shader (colour) and here (what is hard stands out, what is soft is hollow), so
// that a ledge is always the edge of a colour. aMat of rock = (0, how much sand lies on it, -, light that reaches it).
import { ROAD, footAt, rimAt, CAP, ARCH, BUTTES, RIDGE, TUNNEL, noise, mulberry } from './plan.js';
import { along, clamp, ss, mix } from './line.js';
import { capY, wallAt, groundAt } from './land.js';

const hyp = Math.hypot, TAU = 2 * Math.PI, C = ROAD.canyon;
// ---- a smooth noise that repeats, the same numbers here and in the texture of the shader
export const TILE = 128;
let tile = null;
export function noiseTile() {
    if (tile) return tile; const A = new Float32Array(TILE * TILE), rnd = mulberry(5921); let lo = 9, hi = -9;
    for (const [cells, w] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) { const L = Array.from({ length: cells * cells }, rnd), s = TILE / cells; for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const u = i / s, v = j / s, a = Math.floor(u), b = Math.floor(v), f = ss(u - a), g = ss(v - b), at = (p, q) => L[(q % cells) * cells + p % cells]; A[j * TILE + i] += w * mix(mix(at(a, b), at(a + 1, b), f), mix(at(a, b + 1), at(a + 1, b + 1), f), g); } }
    for (const v of A) { lo = Math.min(lo, v); hi = Math.max(hi, v); } tile = Uint8Array.from(A, v => Math.round(255 * (v - lo) / (hi - lo))); return tile;
}
// As a texture is read: u, v in repeats, from the middle of its texels.
export function tileAt(u, v) { const A = noiseTile(), x = (u - Math.floor(u)) * TILE - 0.5, y = (v - Math.floor(v)) * TILE - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, at = (a, b) => A[((b + TILE) % TILE) * TILE + (a + TILE) % TILE] / 255; return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g); }

// ---- the beds: 128 m of them, four steps to a metre. [r, g, b] linear, hardness.
export const BEDS_N = 512, BEDS_M = 128;
let beds = null;
export function bedTable() {
    if (beds) return beds; const R = mulberry(77), out = new Float32Array(BEDS_N * 4), K = [
        [[0.49, 0.150, 0.068], 0.45], [[0.60, 0.215, 0.088], 0.62], [[0.67, 0.285, 0.122], 0.72], [[0.37, 0.098, 0.050], 0.18], [[0.76, 0.52, 0.315], 0.95], [[0.63, 0.245, 0.100], 0.5], [[0.54, 0.175, 0.074], 0.35], [[0.80, 0.605, 0.395], 0.9]]; let y = 0, last = -1;
    const plan = []; while (y < BEDS_M - 3) { let k; do k = Math.floor(R() * K.length); while (k === last || k > 3 && (last === 4 || last === 7) && (k === 4 || k === 7)); last = k; const pale = k === 4 || k === 7, d = Math.min(BEDS_M - y, pale ? 0.8 + 1.7 * R() : k === 3 ? 0.7 + 1.5 * R() : 2.2 + 5.2 * R() * R() + 1.2 * R()); plan.push([y, y + d, K[k][0].map(c => c * (0.92 + 0.16 * R())), clamp(K[k][1] + 0.24 * (R() - 0.5), 0, 1)]); y += d; } plan.at(-1)[1] = BEDS_M;
    // Fine layers inside each bed; soft joints between two.
    const thin = Array.from({ length: BEDS_N }, R); let p = 0; for (let i = 0; i < BEDS_N; i++) { const h = (i + 0.5) * BEDS_M / BEDS_N; while (p < plan.length - 1 && plan[p][1] < h) p++; const b = plan[p], n = plan[(p + 1) % plan.length], t = ss((h - b[1] + 0.35) / 0.7) * 0.5, o = plan[(p + plan.length - 1) % plan.length], s = ss((b[0] + 0.35 - h) / 0.7) * 0.5, f = 0.90 + 0.20 * (0.6 * thin[i] + 0.4 * thin[(i + 1) % BEDS_N]); for (let e = 0; e < 3; e++) out[i * 4 + e] = (b[2][e] * (1 - t - s) + n[2][e] * t + o[2][e] * s) * f; out[i * 4 + 3] = clamp(b[3] * (1 - t - s) + n[3] * t + o[3] * s + 0.10 * (thin[i] - 0.5), 0, 1); }
    beds = out; return beds;
}
// The height in the table: the beds bend over hundreds of metres and wave over tens.
export const warp = (x, z) => (tileAt(x / 640, z / 640) - 0.5) * 26 + (tileAt(x / 93 + 0.31, z / 93 + 0.67) - 0.5) * 5.5;
const hard = y => { const B = bedTable(), u = y / BEDS_M * BEDS_N - 0.5, i = Math.floor(u), f = u - i, w = k => (k % BEDS_N + BEDS_N) % BEDS_N; return mix(B[w(i) * 4 + 3], B[w(i + 1) * 4 + 3], f); };

// ---- the shape of a face. a: metres along it, y: height above its foot, Y: height in the beds. How far the rock stands back (m; < 0:
// out), and in `shade` how much light reaches it: pillars with creases between them, hollows, beds.
let shade = 1;
const dice = (i, j, k) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 2147483647); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Pillars: flat faces some metres wide, each set back and turned by its own amount, a cleft between two. In storeys of a few beds, in which
// some of them stand further back: there a ledge is left.
function pillars(a, Y, k, wide) {
    const st = (Y + 2.2 * noise(a / 8 + k, 1, 26)) / 8.6, S = Math.floor(st), at = a / wide, edge = i => i + 0.62 * dice(i, 0, k + 5); let i = Math.floor(at); if (at < edge(i)) i--; const l = edge(i), r = edge(i + 1), t = (at - l) / (r - l), set = s => 0.72 * dice(i, 1, k) + 0.28 * dice(i, s + 40, k + 1) + (dice(i, 2, k) - 0.5) * 0.55 * (t - 0.5) * 2;
    const f = st - S, d = mix(set(S), set(S + 1), ss((f - 0.86) / 0.14)); pillars.cleft = Math.max(0, 1 - Math.min(at - l, r - at) * wide / 0.95) ** 1.5; return d;
}
function carve(a, y, Y, k, seed) {
    const id = Math.round(seed * 7) + 11, A = a + 2.6 * (noise(y / 13 + seed, a / 40, 27) - 0.5), big = noise(a / 31 + seed, y / 160 + 3, 11), s = noise(a / 1.9 + seed, y / 2.2, 14), m = noise(a / 5 + seed * 2.3, y / 7, 13), p = pillars(A, Y, id, 9.2), c = pillars.cleft, q = pillars(A * 1.7 + 300, Y + 4, id + 31, 5.4), e = pillars.cleft, h = 0.25 * hard(Y - 0.6) + 0.5 * hard(Y) + 0.25 * hard(Y + 0.6), low = hard(Y - 1.3), high = hard(Y + 1.4), cave = ss((noise(a / 17 + seed, y / 19, 15) - 0.68) / 0.12);
    shade = clamp(1.04 - 0.55 * c - 0.26 * e - 0.55 * Math.max(0, high - h) - 0.34 * cave - 0.20 * (0.5 - h), 0.25, 1);
    return k * ((big - 0.5) * 6 + (p - 0.42) * 5.2 + c * 2.0 + (q - 0.42) * 1.5 + e * 0.8 + (0.52 - h) * 1.9 + (0.5 - low) * 0.3 + cave * 2.2 + (m - 0.5) * 0.9 + (s - 0.5) * 0.5);
}
const cross = (p, q) => { const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = hyp(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }, minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// A net of points at(i, j) with the light and the sand on each: normals from the net, two triangles a square. flip: the other side is out.
function net(K, ni, nj, at, { flip = false, skip = null, seam = null } = {}) {
    const W = ni + 3, P = [], id = new Int32Array((ni + 1) * (nj + 1)); for (let j = -1; j <= nj + 1; j++) for (let i = -1; i <= ni + 1; i++) P.push(at(i, clamp(j, 0, nj)));
    const p = (i, j) => P[(j + 1) * W + i + 1];
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) { const c = p(i, j); let n = cross(minus(p(i + 1, j).p, p(i - 1, j).p), minus(p(i, j + 1).p, p(i, j - 1).p)); if (flip) n = [-n[0], -n[1], -n[2]]; if (c.n) n = c.n; id[j * (ni + 1) + i] = K.v(c.p, n, 0, 0, [1, 1, 1, 0], [0, c.sand * 255, 0, c.light * 255]); }
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { if (skip && skip(p(i, j).p, p(i + 1, j).p, p(i, j + 1).p, p(i + 1, j + 1).p)) continue; const a = id[j * (ni + 1) + i], b = a + 1, c = a + ni + 1, d = c + 1; if (flip) { K.tri(a, c, b); K.tri(b, c, d); } else { K.tri(a, b, c); K.tri(b, d, c); } }
    // Behind both ends a strip that goes back into the rock: where the next piece is drawn finer or coarser, no light comes through the seam.
    if (seam) for (const i of [0, ni]) { let a = -1, b = -1; for (let j = 0; j <= nj; j++) { const c = p(i, j), g = K.v(seam(c.p, i), [0, 1, 0], 0, 0, [1, 1, 1, 0], [0, c.sand * 255, 0, c.light * 150]), f = id[j * (ni + 1) + i]; if (j) { if ((i > 0) !== flip) { K.tri(a, b, f); K.tri(f, b, g); } else { K.tri(a, f, b); K.tri(f, g, b); } } a = f; b = g; } }
}

// ---- the walls of the canyon, in pieces of WALL_M metres of the road on each side
export const WALL_M = 40, WALLS = []; { const n = Math.ceil(C.len / WALL_M); for (const s of [-1, 1]) for (let i = 0; i < n; i++) WALLS.push({ s, i, q0: i * C.len / n, q1: (i + 1) * C.len / n }); }
const FINE = [[1.25, 1.15], [2.5, 2.3], [6.7, 6]];      // metres between columns and rows
const memo = new Map(), rowOf = (q, s) => { const k = Math.round(q * 1000) * 2 + (s > 0 ? 1 : 0); let r = memo.get(k); if (r) return r; if (memo.size > 6000) memo.clear(); q = clamp(q, 0, C.len); const a = along(C, q), f = wallAt(q, s), F = footAt(q, s), R = rimAt(q, s), top = capY(q, s); r = { a, f, F, R, top, h: Math.max(0, top - a.y) * f }; memo.set(k, r); return r; };
// Metres from the middle of the road to the rock, y above the road.
export function faceAt(q, s, y) { const { a, F, R, h } = rowOf(q, s); const t = clamp(y / Math.max(h, 6), 0, 1), o = F + (R - F) * t, x = a.x + a.nx * s * o, z = a.z + a.nz * s * o, k = 0.35 + 0.65 * ss(y / 5), end = 1 - 0.5 * ss((t - 0.86) / 0.14); return Math.max(13.1, o + carve(q + s * 700, y, a.y + y + warp(x, z), k * end, 0) - 2.4 * Math.max(0, 1 - y / 5) ** 2); }
export function wall({ s, q0, q1 }, lod, K) {
    let tall = 0; for (let q = q0; q <= q1; q += 5) tall = Math.max(tall, rowOf(q, s).h); if (tall < 1) return false;
    const [dq, dy] = FINE[lod], ni = Math.max(2, Math.round((q1 - q0) / dq)), nr = Math.max(3, Math.round(tall / dy)), over = lod === 2 ? [6, CAP] : lod ? [1.5, 5, 10, CAP] : [0.7, 2, 4.5, 8, 12, CAP], nj = nr + over.length + 1;
    net(K, ni, nj, (i, j) => {
        const q = q0 + (q1 - q0) * i / ni, r = rowOf(q, s), { a, R, h } = r, put = (o, y) => [a.x + a.nx * s * o, y, a.z + a.nz * s * o];
        if (j <= nr) { const y = j === 0 ? -2.5 : h * (j / nr) ** 1.04, o = faceAt(q, s, Math.max(0, y)) + (j === 0 ? -0.4 : 0); return { p: put(o, a.y + y), light: shade * (0.62 + 0.38 * ss(y / 9)), sand: 0.85 * ss((2.6 - y) / 2.4) }; }
        // Over the rim and down into the ground behind it.
        const e = nj - j, end = e === 0, d = end ? CAP + 1.2 : over[j - nr - 1], o = Math.max(R + d + (j === nr + 1 ? 0.6 * (noise(q / 3, s, 16) - 0.3) : 0), faceAt(q, s, h) + 0.45 * d), p = put(o, 0), g = groundAt(p[0], p[2]); p[1] = end ? g - 1.5 : r.f < 0.98 ? Math.max(a.y + h, g + 0.06) : Math.max(r.top + (d < 6 ? 0.5 * (noise(p[0] / 4, p[2] / 4, 17) - 0.5) - 0.35 * (1 - d / 6) : 0), g + 0.06); return { p, light: 1, sand: 0.55 * ss((d - 3) / 9) };
    }, { flip: s > 0, seam: (p, i) => { const { a } = rowOf(q0 + (q1 - q0) * i / ni, s); return [p[0] + a.nx * s * 3, p[1] - 1.5, p[2] + a.nz * s * 3]; } }); return true;
}

// ---- what stands by itself
// Radius at the angle g and the part t of its height.
const PROFILE = [
    t => 1.28 - 0.42 * ss(t / 0.3) - 0.14 * t + 0.05 * ss((t - 0.55) / 0.05),
    t => t < 0.5 ? 1.2 - 0.62 * ss(t / 0.5) : t < 0.7 ? 0.58 : t < 0.93 ? 0.58 + 0.62 * ss((t - 0.70) / 0.09) : 1.2 - 0.5 * ss((t - 0.93) / 0.07),
    t => 1.12 - 0.22 * ss(t / 0.2) - 0.26 * t, t => 1.22 - 0.30 * ss(t / 0.35) - 0.16 * t];
export const BODIES = [...BUTTES, RIDGE];
export const topOf = (b, c) => b.kind === 3 ? b.h * (0.42 + 0.58 * ss((1 - Math.abs(c)) / 0.55)) : b.h;
export function skin(b, g, t) {
    const cs = Math.cos(g), sn = Math.sin(g), r2 = b.r2 || b.r, flat = b.kind === 3 ? 1 / hyp(cs / b.r, sn / r2) : b.r, k = clamp(b.r / 13, 0.16, 1), y = t * topOf(b, cs), arc = g * (b.kind === 3 ? 46 : b.r), f = PROFILE[b.kind](t);
    // The angle runs round: two carvings mixed so that its ends meet.
    const x0 = b.x, z0 = b.z, Y = b.base + y + warp(x0 + cs * b.r, z0 + sn * b.r), p = ss((g / TAU - 0.86) / 0.14); let d = carve(arc, y, Y, k, b.seed), l = shade; if (p > 0) { d = mix(d, carve(arc - TAU * (b.kind === 3 ? 46 : b.r), y, Y, k, b.seed), p); l = mix(l, shade, p); }
    const lump = 1 + 0.26 * (noise(cs * 1.7 + b.seed, sn * 1.7 + t * 1.4, 18) - 0.5); skin.light = l; return Math.max(b.r * 0.12, flat * f * lump - d * (b.kind === 1 ? 0.8 : 1));
}
export function place(b) { if (b.base !== undefined) return b; let lo = 1e9; for (let k = 0; k < 12; k++) for (const f of [0.3, 0.9, 1.2]) { const u = Math.cos(k / 12 * TAU) * b.r * f, v = Math.sin(k / 12 * TAU) * (b.r2 || b.r) * f, c = Math.cos(b.ry || 0), s = Math.sin(b.ry || 0); lo = Math.min(lo, groundAt(b.x + u * c - v * s, b.z + u * s + v * c)); } b.base = b.kind === 3 ? TUNNEL_Y - 0.5 : lo - 0.4; return b; }
const TUNNEL_Y = along(ROAD.main, TUNNEL.q).y;
export function body(b, lod, K) {
    place(b); const c = Math.cos(b.ry || 0), s = Math.sin(b.ry || 0), size = b.r2 ? 70 : b.r, step = [1.3, 2.6, 6.5][lod] * (size < 7 ? 0.55 : 1), ni = clamp(Math.round(TAU * size / step), 7, 420), nr = Math.max(4, Math.round(b.h / step * (size < 7 ? 1 : 1.1))), caps = [0.86, 0.6, 0.28, 0.02], nj = nr + caps.length;
    // The mouths of the tunnel: no rock there (props.js sets the portal round it).
    const T = TUNNEL, hole = b.kind === 3 ? (...P) => P.some(p => Math.abs((p[0] - T.x) * T.nx + (p[2] - T.z) * T.nz) < T.half + 1.5 && p[1] < TUNNEL_Y + T.high + 2.2) : null;
    net(K, ni, nj, (i, j) => { const g = ((i + ni) % ni) / ni * TAU, cs = Math.cos(g), sn = Math.sin(g), H = topOf(b, cs), t = Math.min(1, j / nr) ** 1.03; let r = skin(b, g, t), y = b.base + (j === 0 ? -3 : t * H), light = skin.light; if (j > nr) { const f = caps[j - nr - 1]; r *= f; y += (1 - f) * Math.min(1.6, b.r * 0.1) * (0.5 + noise(cs * f * 4 + b.seed, sn * f * 4, 19)); light = 1; } const u = cs * r, v = sn * r, p = [b.x + u * c - v * s, y, b.z + u * s + v * c]; return { p, light: light * (0.66 + 0.34 * ss((y - b.base) / 8)), sand: Math.max(0.8 * ss((2.2 - (y - b.base)) / 2.4), j > nr ? 0.4 : 0) }; }, { flip: true, skip: hole });
}
// The arch: a bridge of rock from wall to wall.
export function arch(lod, K) {
    const n = [54, 30, 14][lod], m = [22, 14, 8][lod], A = ARCH;
    net(K, m, n, (i, j) => { const th = mix(-0.09, Math.PI + 0.09, j / n), cs = Math.cos(th), sn = Math.sin(th), a = [A.span * cs, A.y - 2 + 25 * sn], b = [27 * cs, A.y + 13 + 18 * sn], g = ((i + m) % m) / m * TAU, mo = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, eo = (b[0] - a[0]) / 2, ey = (b[1] - a[1]) / 2, u0 = Math.cos(g), v0 = Math.sin(g), sq = Math.min(1.16, 1 / Math.max(Math.abs(u0), Math.abs(v0))), thick = 4.4 + 1.6 * noise(j / n * 7, 4, 23) + 1.8 * Math.abs(cs), o = mo + eo * v0 * sq, y = my + ey * v0 * sq, x0 = A.x + A.nx * o, z0 = A.z + A.nz * o, d = carve(o * 1.1 + u0 * 9, y - A.y, y + warp(x0, z0), 0.42, 90 + (u0 > 0 ? 7 : 0)), w = u0 * sq * Math.max(1.6, thick - d) + (noise(j / 4, i / 3, 24) - 0.5) * 0.5, up = v0 > 0.5 ? 0 : -0.25 * d * v0; return { p: [x0 + A.tx * w, y + up * (v0 < 0 ? -1 : 0), z0 + A.tz * w], light: shade * (v0 < -0.4 ? 0.55 : 1), sand: v0 > 0.7 ? 0.35 : 0 }; }, { flip: true });
}

// ---- boulders: a lump of a few faces, pressed and turned
const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = hyp(...v); return v.map(c => c / l); }), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], finer = ({ V, F }) => { const W = V.slice(), M = new Map(), mid = (a, b) => { const k = a < b ? a * 4096 + b : b * 4096 + a; if (!M.has(k)) { const p = [0, 1, 2].map(e => W[a][e] + W[b][e]), l = hyp(...p); M.set(k, W.push(p.map(c => c / l)) - 1); } return M.get(k); }, G = []; for (const [a, b, c] of F) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); G.push([a, p, r], [b, q, p], [c, r, q], [p, q, r]); } return { V: W, F: G }; }, L0 = { V, F }, L1 = finer(L0); return [finer(L1), L1, L0]; })();
export function boulder(K, b, lod) {
    const M = ICO[b.s > 0.75 ? lod : Math.min(2, lod + 1)], c = Math.cos(b.a), s = Math.sin(b.a), P = M.V.map(([x, y, z]) => { const k = 0.70 + 0.62 * noise(x * 1.35 + b.seed, y * 1.35 + z * 1.35 + b.seed * 0.7, 25) + 0.16 * (noise(x * 4.1 + b.seed, y * 3.7 - z * 4.1 + 40, 28) - 0.5), f = Math.min(1, 0.78 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) * 1.12) * k, u = x * f * b.s, v = z * f * b.s * b.w, h = y * f * b.s * b.t; return [b.x + u * c - v * s, b.y + h, b.z + u * s + v * c]; }), N = P.map(() => [0, 0, 0]);
    for (const [i, j, k] of M.F) { const n = cross(minus(P[j], P[i]), minus(P[k], P[i])); for (const v of [i, j, k]) for (let e = 0; e < 3; e++) N[v][e] += n[e]; }
    const id = P.map((p, i) => { const l = hyp(...N[i]) || 1, y = (p[1] - b.y) / b.s; return K.v(p, N[i].map(v => v / l), 0, 0, [1, 1, 1, 0], [0, 255 * 0.75 * ss((0.05 - y) / 0.3), 0, 255 * (0.55 + 0.45 * ss((y + 0.4) / 0.7))]); }); for (const [i, j, k] of M.F) K.tri(id[i], id[j], id[k]);
}
