// T-060: the floor of the park. The mesh follows land.H; what a place is made of stands in two charts of a texel per 2 m that the
// shader reads (material.js): borders are distances, so that kerbs are sharp at any scale.
//   chart A: metres inside of paths and squares, of asphalt, of ballast, sand or soil (128 + 20 d); which land and square (nearest)
//   chart B: light of the lamps by night (root of it), what the third kind is (nearest)
import { BOX, REGION, inRing, PLAZAS, LINES, PARKING, RAIL_HALF, SPLASH, POOL, SITE, STATIONS, near, halfOf, landAt, clamp, mix, along, offSite, LAKES, RIVER, offEllipse, TAU, KART_HALF, SPEED, MOUTHS, onAsphalt } from './plan.js';
import { land, G, S, groundAt } from './land.js';
import { Kit, KIND, hex } from './kit.js';
import { C, PAL } from './shapes.js';
const hyp = Math.hypot; export const TEXEL = 2, CW = Math.ceil((BOX[2] - BOX[0]) / TEXEL), CH = Math.ceil((BOX[3] - BOX[1]) / TEXEL), BALLAST = 0, SAND = 1, DIRT = 2;
export function* chart(lamps) {
    const A = new Uint8Array(CW * CH * 4), B = new Uint8Array(CW * CH * 4), L = new Float32Array(CW * CH * 3), enc = d => clamp(Math.round(128 + 20 * d), 0, 255);
    // Lamps: [x, y over the ground, z, r, g, b, reach].
    for (const [x, h, z, r, g, b, R] of lamps) { const i0 = Math.max(0, Math.floor((x - R - BOX[0]) / TEXEL)), i1 = Math.min(CW - 1, Math.ceil((x + R - BOX[0]) / TEXEL)), j0 = Math.max(0, Math.floor((z - R - BOX[1]) / TEXEL)), j1 = Math.min(CH - 1, Math.ceil((z + R - BOX[1]) / TEXEL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = BOX[0] + (i + 0.5) * TEXEL - x, v = BOX[1] + (j + 0.5) * TEXEL - z, d = u * u + v * v; if (d > R * R) continue; const f = (1 - d / (R * R)) ** 2 * (h * h + 4) / (h * h + 4 + d), k = (j * CW + i) * 3; L[k] += r * f; L[k + 1] += g * f; L[k + 2] += b * f; } } yield;
    for (let j = 0; j < CH; j++) { for (let i = 0; i < CW; i++) {
        const x = BOX[0] + (i + 0.5) * TEXEL, z = BOX[1] + (j + 0.5) * TEXEL, k = (j * CW + i) * 4; let path = -7, road = -7, third = -7, what = 0, plaza = 0, best = -1e9; const zone = landAt(x, z); let of = zone;
        for (const h of near(x, z)) { const d = halfOf(h.line, h.s) - h.d; if (h.line.kind === 'path') { if (d > path) path = d; } else if (h.line.kind === 'rail') { if (d > third) { third = d; what = BALLAST; } } else if (h.line.kind === 'kart') road = Math.max(road, d); }
        for (let p = 0; p < PLAZAS.length; p++) { const q = PLAZAS[p], d = q.r - hyp(x - q.x, z - q.z); if (d > path) path = d; if (d > -4 && d > best) { best = d; plaza = p + 1; of = q.land; } }
        const asphalt = onAsphalt(x, z); path = Math.min(path, -asphalt);      // a path stops at the kerb; the crossing before the gate is painted on the road
        road = Math.max(road, asphalt, Math.min(x - PARKING[0], PARKING[2] - x, z - PARKING[1], PARKING[3] - z)); const sand = Math.max(5 - offEllipse(SPLASH, x, z), Math.min(4 - Math.max(Math.abs(x - POOL.x) - POOL.hx, POOL.z - POOL.hz - 7 - z, z - POOL.z - POOL.hz), 30)); if (sand > third) { third = sand; what = SAND; } for (const id of ['maze', 'house']) { const d = 1 - offSite(SITE[id], x, z); if (d > third) { third = d; what = DIRT; } }
        A[k] = enc(path); A[k + 1] = enc(road); A[k + 2] = enc(third); A[k + 3] = of + plaza * 8; for (let e = 0; e < 3; e++) B[k + e] = clamp(Math.sqrt(L[(j * CW + i) * 3 + e] / 4) * 255, 0, 255); B[k + 3] = what * 100;
    } if (j % 24 === 23) yield; }
    return { A, B, w: CW, h: CH };
}
// The light of the lamps at a place, 0 to 1, for the vertices of things; from chart B.
export const lightOf = B => (x, z) => { const i = clamp(Math.floor((x - BOX[0]) / TEXEL), 0, CW - 1), j = clamp(Math.floor((z - BOX[1]) / TEXEL), 0, CH - 1), k = (j * CW + i) * 4, l = (B[k] + B[k + 1] + B[k + 2]) / 765; return Math.min(1, l * l * 2.4); };

// ---- the mesh: squares of 64 m, 4 m or (where nothing is near) 8 m fine, cut off where the park ends
export const TILE = 64, TX = Math.ceil((BOX[2] - BOX[0]) / TILE), TZ = Math.ceil((BOX[3] - BOX[1]) / TILE);
export function tile(K, id, lod) {
    const n = TILE / S, i0 = id % TX * n, j0 = Math.floor(id / TX) * n, { nx, nz } = G, H = land.H, M = land.mask, at = new Map(), X = i => G.x0 + i * S, Z = j => G.z0 + j * S; K.pen([1, 1, 1], KIND.GROUND);
    const normal = (i, j) => { const a = H[j * nx + Math.max(0, i - 1)], b = H[j * nx + Math.min(nx - 1, i + 1)], c = H[Math.max(0, j - 1) * nx + i], d = H[Math.min(nz - 1, j + 1) * nx + i]; return [(a - b) / (2 * S), 1, (c - d) / (2 * S)]; };
    const v = (i, j) => { const k = j * nx + i; let q = at.get(k); if (q === undefined) at.set(k, q = K.v([X(i), H[k], Z(j)], normal(i, j), X(i), Z(j))); return q; };
    const cutTri = P => { let R = []; for (let a = 0; a < 3; a++) { const p = P[a], q = P[(a + 1) % 3], m = M[p[1] * nx + p[0]], o = M[q[1] * nx + q[0]]; if (m > 0) R.push([p[0], p[1]]); if (m > 0 !== o > 0) { const t = m / (m - o); R.push([mix(p[0], q[0], t), mix(p[1], q[1], t), mix(H[p[1] * nx + p[0]], H[q[1] * nx + q[0]], t)]); } } if (R.length < 3) return; const V = R.map(r => r.length === 2 ? v(r[0], r[1]) : K.v([X(r[0]), r[2], Z(r[1])], normal(Math.round(r[0]), Math.round(r[1])), X(r[0]), Z(r[1]))); for (let a = 2; a < V.length; a++) K.tri(V[0], V[a - 1], V[a]); };
    const step = lod === 2 ? 2 : 1;
    for (let j = j0; j < Math.min(j0 + n, nz - 1); j += step) for (let i = i0; i < Math.min(i0 + n, nx - 1); i += step) {
        const deep = (a, b, m) => { for (let q = 0; q <= m; q++) for (let p = 0; p <= m; p++) { const x = a + p, z = b + q; if (x >= nx || z >= nz || M[z * nx + x] <= 0) return false; } return true; };
        if (step === 2 && deep(i, j, 2)) { const a = v(i, j), b = v(i + 2, j), c = v(i, j + 2), d = v(i + 2, j + 2); K.tri(a, d, b); K.tri(a, c, d); continue; }
        for (let q = 0; q < step; q++) for (let p = 0; p < step; p++) { const a = i + p, b = j + q; if (a >= nx - 1 || b >= nz - 1) continue; if (deep(a, b, 1)) { const e = v(a, b), f = v(a + 1, b), g = v(a, b + 1), h = v(a + 1, b + 1); K.tri(e, h, f); K.tri(e, g, h); } else { cutTri([[a, b], [a + 1, b + 1], [a + 1, b]]); cutTri([[a, b], [a, b + 1], [a + 1, b + 1]]); } }
    }
}
export function tiles() { const out = [], { nx, nz } = G, n = TILE / S; for (let id = 0; id < TX * TZ; id++) { const i0 = id % TX * n, j0 = Math.floor(id / TX) * n; let lo = 1e9, hi = -1e9; for (let j = j0; j <= Math.min(j0 + n, nz - 1); j++) for (let i = i0; i <= Math.min(i0 + n, nx - 1); i++) { const k = j * nx + i; if (land.mask[k] <= 0) continue; lo = Math.min(lo, land.H[k]); hi = Math.max(hi, land.H[k]); } if (hi > -1e8) out.push({ id, box: [G.x0 + i0 * S, lo - 0.5, G.z0 + j0 * S, G.x0 + (i0 + n) * S, hi + 0.5, G.z0 + (j0 + n) * S] }); } return out; }

// ---- water: what lies level. WATER a: 0 lake, 1 river, 3 wave pool
export function water(K, id, lod) {
    const L = land.level, n = lod === 2 ? 24 : 56; if (id === 'centre' || id === 'flume') { const l = LAKES.find(q => q.id === id); K.pen(id === 'centre' ? hex(0x2f7f92) : hex(0x35726a), KIND.WATER, 0); ring(K, l.x, l.z, 0, 0, l.rx + 1.2, l.rz + 1.2, L[id + 'Water'], n); return; }
    if (id === 'river') { K.pen(hex(0x46b4d0), KIND.WATER, 1); ring(K, RIVER.x, RIVER.z, RIVER.rx - RIVER.wide - 1, RIVER.rz - RIVER.wide - 1, RIVER.rx + 1, RIVER.rz + 1, L.riverWater, n + 8); K.pen(hex(0x46b4d0), KIND.WATER, 0); return; }
    if (id === 'splash') { K.pen(hex(0x46b4d0), KIND.WATER, 0); ring(K, SPLASH.x, SPLASH.z, 0, 0, SPLASH.rx + 1, SPLASH.rz + 1, L.splashWater, 24); return; }
    K.pen(hex(0x49bcd6), KIND.WATER, 3); const y = L.poolWater, X0 = POOL.x - POOL.hx, Z0 = POOL.z - POOL.hz - 1, m = lod === 2 ? 10 : 30, V = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= 8; i++) V.push(K.v([X0 + i / 8 * 2 * POOL.hx, y, mix(Z0, POOL.z + POOL.hz, j / m)], [0, 1, 0], X0 + i / 8 * 2 * POOL.hx, mix(Z0, POOL.z + POOL.hz, j / m))); for (let j = 0; j < m; j++) for (let i = 0; i < 8; i++) { const a = j * 9 + i; K.tri(V[a], V[a + 10], V[a + 1]); K.tri(V[a], V[a + 9], V[a + 10]); }
}
function ring(K, x, z, a0, b0, a1, b1, y, n) { const R = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); R.push([K.v([x + c * a0, y, z + s * b0], [0, 1, 0], x + c * a0, z + s * b0), K.v([x + c * a1, y, z + s * b1], [0, 1, 0], x + c * a1, z + s * b1)]); } for (let i = 0; i < n; i++) { const [p, q] = R[i], [r, s] = R[i + 1]; if (a0 > 0) K.tri(p, r, s); K.tri(p, s, q); } }
export const WATERS = ['centre', 'flume', 'river', 'splash', 'pool'];
export const waterBox = id => { const l = LAKES.find(q => q.id === id) || (id === 'river' ? RIVER : id === 'splash' ? SPLASH : null), y = land.level[id + 'Water']; return l ? [l.x - l.rx - 2, y - 0.5, l.z - l.rz - 2, l.x + l.rx + 2, y + 0.5, l.z + l.rz + 2] : [POOL.x - POOL.hx, y - 0.8, POOL.z - POOL.hz - 2, POOL.x + POOL.hx, y + 1.2, POOL.z + POOL.hz]; };

// ---- what is painted on the ground: strips that follow it, a hair above. MARK: material.js pulls them to the eye.
export const MARK = 18; const flat = (K, P, Q) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], c = Q[i], d = Q[i - 1], y = p => [p[0], groundAt(p[0], p[1]) + 0.012, p[1]]; K.face(y(a), y(b), y(c), y(d), [0, 1, 0]); } };
const lane = (K, l, s0, s1, o, w, dash = 0, gap = 0) => { if (dash) { for (let s = s0; s < s1; s += dash + gap) lane(K, l, s, Math.min(s1, s + dash), o, w); return; } const n = Math.max(1, Math.ceil((s1 - s0) / 2.5)), P = [], Q = []; for (let i = 0; i <= n; i++) { const q = along(l, mix(s0, s1, i / n)); P.push([q.x - q.tz * (o - w), q.z + q.tx * (o - w)]); Q.push([q.x - q.tz * (o + w), q.z + q.tx * (o + w)]); } flat(K, P, Q); };
const STOP = 12.5;
// The white line at the side of a road, with the kerb where it opens, broken where another road comes in; none on the bed of the island's own.
function edge(K, l, a, b, e) {
    const P = []; let run = []; for (let s = a; s <= b + 0.01; s += Math.max(0.5, (b - a) / Math.max(1, Math.round((b - a) / 1.5)))) { const q = along(l, s), w = halfOf(l, s) - 0.45; let o = w, x, z; do { x = q.x - q.tz * e * o; z = q.z + q.tx * e * o; o += 0.1; } while (o < w + 4 && onAsphalt(x, z) > 0.5); const open = o >= w + 4 || MOUTHS.some(m => x > m.x - 0.5 && Math.abs(z - m.z) < m.half + 2); if (open) { P.push(run); run = []; } else run.push([x, z, -q.tz, q.tx]); }
    P.push(run); for (const R of P) if (R.length > 1) flat(K, R.map(r => [r[0] - r[2] * 0.075, r[1] - r[3] * 0.075]), R.map(r => [r[0] + r[2] * 0.075, r[1] + r[3] * 0.075]));
}
export const marks = () => { const out = []; for (const l of LINES) { if (l.kind !== 'road' && l.kind !== 'kart') continue; const n = Math.max(1, Math.round(l.len / 60)); for (let i = 0; i < n; i++) { const a = l.len * i / n, b = l.len * (i + 1) / n, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let s = a; s <= b; s += 5) { const q = along(l, s), y = groundAt(q.x, q.z); B[0] = Math.min(B[0], q.x - 8); B[1] = Math.min(B[1], y - 1); B[2] = Math.min(B[2], q.z - 8); B[3] = Math.max(B[3], q.x + 8); B[4] = Math.max(B[4], y + 1); B[5] = Math.max(B[5], q.z + 8); } out.push({ line: l.i, a, b, box: B }); } } out.push({ line: -1, box: [PARKING[0], 0, PARKING[1], PARKING[2], 30, 1388] }); return out; };
export function mark(K, { line, a, b }, lod) {
    const Y = hex(0xf0b429), W = hex(0xf2f2ee), pen = c => K.pen(c, MARK, 0); if (line < 0) {
        pen(W); if (lod < 2) for (const [z0, z1] of [[1318.4, 1324], [1332.4, 1338], [1337.6, 1343], [1350.4, 1356]]) for (let x = PARKING[0] + 3.6; x < PARKING[2] - 3; x += 2.75) if (Math.abs(x + 97) > 9) flat(K, [[x - 0.06, z0], [x - 0.06, (z0 + z1) / 2], [x - 0.06, z1]], [[x + 0.06, z0], [x + 0.06, (z0 + z1) / 2], [x + 0.06, z1]]);
        for (let i = 0; i < 12; i++) { const x = -110 + i * 2; flat(K, [[x, 1364.2], [x, 1371], [x, 1378.6]], [[x + 1, 1364.2], [x + 1, 1371], [x + 1, 1378.6]]); } return;      // the crossing before the gate
    }
    const l = LINES[line]; if (l.kind === 'road') { pen(Y); if (l.half > 5.5) lane(K, l, Math.max(a, 9), Math.min(b, l.len - 9), 0, 0.075, lod === 2 ? 0 : 3.2, 4.2); pen(W); for (const e of [-1, 1]) edge(K, l, a, b, e);
        // Side roads stop at the parkway: a bar across the lane that comes to it (one drives on the right).
        if ((l.id === 'east' || l.id === 'bay') && a <= STOP) lane(K, l, STOP, STOP + 0.45, -l.half / 2, l.half / 2 - 0.35); if (l.id === 'link' && b > l.len - STOP) lane(K, l, l.len - STOP - 0.45, l.len - STOP, l.half / 2, l.half / 2 - 0.35); return; }
    pen(W); for (const e of [-1, 1]) lane(K, l, a, b, e * (KART_HALF - 0.35), 0.07); for (let s = Math.ceil(a / 1.5) * 1.5; s < b; s += 1.5) { const q = along(l, s), r = along(l, s + 7), t = q.tx * r.tz - q.tz * r.tx; if (Math.abs(t) < 0.09) continue; pen(Math.round(s / 1.5) % 2 ? hex(0xd02a26) : W); for (const e of [-1, 1]) lane(K, l, s, s + 1.5, e * (KART_HALF + 0.12), 0.42); }
    // The start: a chequered band and boxes of the grid.
    const s0 = 60; if (a <= s0 && b > s0) { for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { pen((i + j) % 2 ? C.black : W); lane(K, l, s0 + j * 0.7, s0 + (j + 1) * 0.7, mix(-KART_HALF + 0.4, KART_HALF - 0.4, (i + 0.5) / 14), 0.33); } pen(W); for (let i = 0; i < 6; i++) lane(K, l, s0 - 5 - i * 5, s0 - 4.85 - i * 5, i % 2 ? 1.8 : -1.8, 0.9); }
}
void PAL; void RAIL_HALF; void STATIONS; void SPEED; void Kit; void C; void inRing; void REGION;
