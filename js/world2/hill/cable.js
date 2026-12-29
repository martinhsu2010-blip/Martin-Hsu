// T-057: the cable car: two stations of stone and timber under red scale roofs, their squares, the round lookout on the summit, seven
// towers and the ropes; and one cabin, which ride.js draws many times. Made like castle.js, with the tools of masonry.js; the plan is in summit.js.
import { CABLE, TOWERS, PLAZAS, TERRACE, PLAZA_POSTS, KIOSK, onCable, ropeAt, ringOut } from './summit.js';
import { Mason, C, shade, frame, sides, circle, ASHLAR, FINE, SMOOTH, RUBBLE, SLATES, OAK, IRON, GILT, LAMP } from './masonry.js';
import { KERB, near, edgeAt, plazaLevel, groundAt, rim, bollards } from './land.js';
import { bench, scope } from './shapes.js';

const hyp = Math.hypot, PI = Math.PI, TAU = 2 * PI, UP = [0, 1, 0], RED = [0.56, 0.255, 0.185], TIMBER = [0.45, 0.33, 0.235], STEEL = [0.50, 0.53, 0.55], DARK = [0.17, 0.18, 0.20], PAINT = [0.62, 0.09, 0.075], CREAM = [0.90, 0.86, 0.76], LACQUER = [3, 80, 10], METAL = [3, 90, 40], WOOD = [3, 24, 90];
// ---- light of the lanterns in and before the stations
const LAMPS = [...PLAZA_POSTS.filter(p => p[2]).map(p => [p[0], p[1], 0, p[3]]), ...[[-1, 0], [5, 0], [11, 0]].flatMap(([a]) => [[...onCable(a, 0), 1], [...onCable(CABLE.len - a, 0), 1]])];
export function light(x, z, y) { let v = 0; for (const l of LAMPS) { const d = (l[0] - x) ** 2 + (l[1] - z) ** 2; if (d < 190) v += (l[2] ? 0.42 : 0.62) * Math.exp(-d / 30); } return Math.min(0.9, v * (y > 300 ? 0 : 1)); }
const world = K => { K.turn = null; K.ox = K.oz = 0; K.light = (x, y, z) => light(x, z, y); };
// The axes of a station: x along the line away from its wheel, z to its closed side.
const inStation = (K, far) => { const [x, z] = far ? CABLE.B : CABLE.A, k = far ? -1 : 1, c = CABLE.ax * k, s = CABLE.az * k; K.turn = [c, s]; K.ox = x; K.oz = z; K.light = (a, y, b) => light(a * c - b * s + x, a * s + b * c + z, y); };
const post = (K, x, z, h, y0, y1, c = TIMBER, m = WOOD) => { const S = sides(x - h, z - h, x + h, z + h); for (const k in S) K.poly([[-h, y0], [h, y0], [h, y1], [-h, y1]].map(([s, y]) => K.at(S[k], s, y, 0)), K.dir(S[k], 0, 0, 1), c, m); };
const block = (K, x0, z0, x1, z1, y0, y1, c, m, lid = true) => { const S = sides(x0, z0, x1, z1); for (const k in S) { const h = k === 'N' || k === 'S' ? (x1 - x0) / 2 : (z1 - z0) / 2; K.poly([[-h, y0], [h, y0], [h, y1], [-h, y1]].map(([s, y]) => K.at(S[k], s, y, 0)), K.dir(S[k], 0, 0, 1), c, m); } if (lid) K.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], UP, c, m); };

function station(K, far) {
    inStation(K, far); const y = far ? CABLE.high : CABLE.low, h = CABLE.half, x0 = -CABLE.back, x1 = CABLE.front, L = K.lod, eave = y + 6.6, ridge = y + 12.6, mid = (x0 + x1) / 2, half = (x1 - x0) / 2, PX = [-5.8, 0.6, 7, 13], BAY = [-2.6, 3.8, 10];
    // The closed side and the back: stone, windows seen from both sides, a plinth and a string course.
    const S = frame(mid, h + 0.1, 0, 1), N = frame(mid, h - 0.3, 0, -1), W = frame(x0 - 0.1, h / 2 - 0.3, -1, 0), I = frame(x0 + 0.3, h / 2 - 0.3, 1, 0), wh = h / 2 + 0.3;
    K.wall(S, -half - 0.1, half, y - 5, eave, BAY.map(a => K.window(S, a - mid, y + 1.5, 2.5, 3.5, 'three', { hood: 1, key: 1 })).filter(Boolean), C.WHITE, ASHLAR); if (L < 2) K.wall(N, -half, half, y, eave, BAY.map(a => K.window(N, mid - a, y + 1.5, 2.5, 3.5, 'three', {})).filter(Boolean), C.PALE, FINE);
    K.wall(W, -wh, wh, y - 5, eave, [-1.7, 1.7].map(s => K.window(W, s, y + 1.5, 1.5, 3.4, 'two', { hood: 1 })).filter(Boolean), C.WHITE, ASHLAR); if (L < 2) { K.wall(I, -wh, wh, y, eave, [-1.7, 1.7].map(s => K.window(I, s, y + 1.5, 1.5, 3.4, 'two', {})).filter(Boolean), C.PALE, FINE); K.poly([[x0 - 0.1, y - 1, -0.6], [x0 + 0.3, y - 1, -0.6], [x0 + 0.3, eave, -0.6], [x0 - 0.1, eave, -0.6]], [0, 0, -1], C.PALE, SMOOTH); K.poly([[x1, y - 5, h - 0.3], [x1, y - 5, h + 0.1], [x1, eave, h + 0.1], [x1, eave, h - 0.3]], [1, 0, 0], C.PALE, SMOOTH); }
    { const P = [[x1, h + 0.1], [x0 - 0.1, h + 0.1], [x0 - 0.1, -0.6]]; K.sweep(P, false, [[0.30, y - 5], [0.30, y + 0.55], [0, y + 0.8]], C.GREY, RUBBLE, { out: -1 }); K.cornice(P, false, y + 1.2, 0.26, 0.14, C.PALE, { out: -1 }); if (L < 2) K.corbels(P, false, eave - 0.8, 0.8, 0.34, 0.8, C.PALE, { out: -1 }); if (!L) K.quoins(x0 - 0.1, h + 0.1, -1, 1, y + 1.2, eave - 0.8); }
    // Piers with carved heads, timber on them, braces like an arch between.
    for (const a of PX) for (const s of [-1, 1]) {
        const b = s * (h - 0.2); if (s > 0) { if (L < 2) { block(K, a - 0.35, h + 0.1, a + 0.35, h + 0.75, y - 5, y + 3.4, C.PALE, FINE); K.poly([[a - 0.35, y + 3.4, h + 0.75], [a + 0.35, y + 3.4, h + 0.75], [a + 0.35, y + 4.5, h + 0.1], [a - 0.35, y + 4.5, h + 0.1]], [0, 0.5, 0.86], C.PALE, SMOOTH); } }
        else { block(K, a - 0.36, b - 0.36, a + 0.36, b + 0.36, y - 1, y + 0.7, C.GREY, FINE); if (L) post(K, a, b, 0.24, y + 0.7, eave - 0.3); else { K.lathe(a, b, [[0.46, y + 0.7], [0.46, y + 0.8], [0.30, y + 0.95], [0.27, y + 1.1], [0.25, y + 3.3], [0.29, y + 3.35], [0.29, y + 3.45], [0.25, y + 3.5], [0.27, y + 3.62], [0.42, y + 3.95], [0.46, y + 4.05]], 10, C.PALE, SMOOTH); for (let i = 0; i < 8; i++) { const w = i / 8 * TAU; K.blob(a + Math.cos(w) * 0.33, y + 3.82, b + Math.sin(w) * 0.33, 0.07, 0.16, 0.07, 0, C.PALE, SMOOTH, 4); } block(K, a - 0.46, b - 0.46, a + 0.46, b + 0.46, y + 4.05, y + 4.2, C.PALE, SMOOTH); post(K, a, b, 0.2, y + 4.2, eave - 0.3); } }
        if (L < 2) for (const e of [-1, 1]) { if (a + e * 1.8 < x0 || a + e * 1.8 > x1 + 0.3) continue; if (s < 0) for (let i = 0; i < (L ? 1 : 4); i++) { const n = L ? 1 : 4, q = t => [a + e * 1.8 * (1 - Math.cos(t * PI / 2)), y + 4.6 + 1.65 * Math.sin(t * PI / 2), b]; K.bar(q(i / n), q((i + 1) / n), 0.09, 0.12, TIMBER, WOOD); } }
        if (L < 2) { const q = t => [a, y + 4.5 + 1.6 * Math.sin(t * PI / 2), (h - 0.3) * s - s * 1.9 * (1 - Math.cos(t * PI / 2))], n = L ? 1 : 4; for (let i = 0; i < n; i++) K.bar(q(i / n), q((i + 1) / n), 0.09, 0.12, TIMBER, WOOD); }
    }
    // Eaves, trusses, boards under the roof, the scales on it.
    for (const s of [-1, 1]) K.bar([x0 - 0.5, eave - 0.15, s * (h - 0.2)], [x1 + 0.5, eave - 0.15, s * (h - 0.2)], 0.17, 0.2, TIMBER, WOOD, true);
    if (L < 2) for (const a of PX) { K.bar([a, eave - 0.05, -h], [a, eave - 0.05, h], 0.14, 0.2, TIMBER, WOOD); K.bar([a, eave, 0], [a, ridge - 0.4, 0], 0.13, 0.13, TIMBER, WOOD); for (const s of [-1, 1]) { K.bar([a, eave - 0.05, s * h], [a, ridge - 0.45, 0], 0.11, 0.16, TIMBER, WOOD); if (!L) K.bar([a, eave + 1.0, 0], [a, eave + 3.0, s * h * 0.46], 0.09, 0.1, TIMBER, WOOD); } }
    { const g = (ridge - eave) / h, l = hyp(1, g); for (const s of [-1, 1]) K.poly([[x0 - 0.55, eave - 0.75 * g - 0.14, s * (h + 0.75)], [x1 + 0.75, eave - 0.75 * g - 0.14, s * (h + 0.75)], [x1 + 0.75, ridge - 0.14, 0], [x0 - 0.55, ridge - 0.14, 0]], [0, -1 / l, -s * g / l], shade(TIMBER, 0.9), WOOD); }
    K.roof(x0 - 0.1, -h, x1 + 0.3, h, 'x', eave, ridge, { over: 0.75, c: RED, ends: 0.45 }); for (const a of [2, 8.4]) K.gilt(a, 0, ridge + 0.1, 1.5);
    // Both gables: boards with a carved rose, the arms of the mountain; barge boards.
    for (const [F, back] of [[frame(x1, 0, 1, 0), 0], [frame(x0 - 0.05, 0, -1, 0), 1]]) { K.gable(F, h, eave, ridge, [], back ? C.WHITE : TIMBER, back ? ASHLAR : WOOD); if (!back && L < 2) K.gable(frame(x1 - 0.2, 0, -1, 0), h, eave, ridge, [], TIMBER, WOOD); K.rake(F, h + 0.7, eave - 0.56, ridge + 0.05, 'gilt', back ? C.PALE : shade(TIMBER, 0.8), 0.3); K.rose(F, 0, eave + 3.4, 0.62, 0, back ? C.PALE : CREAM); if (!back) { K.shield(F, 0, eave + 0.55, 1.35, 1.5, 0.06, C.BLUE, !L); if (!L) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = s * (1.6 + i * 1.25), t = eave + (h - Math.abs(p)) * (ridge - eave) / h - 0.4; if (t > eave + 0.4) K.box(F, p - 0.07, p + 0.07, eave, t, 0, 0.09, shade(TIMBER, 0.75), WOOD, 'wt'); } K.box(F, -h, h, eave - 0.35, eave + 0.1, -0.1, 0.16, shade(TIMBER, 0.8), WOOD, ''); } }
    // Carved lace along the eave of the open side.
    if (!L) for (let a = x0 - 0.2; a < x1 + 0.4; a += 0.42) { const e = -(h + 0.72), yy = eave - 0.75 * (ridge - eave) / h - 0.12; for (const n of [-1, 1]) K.poly([[a, yy, e], [a + 0.38, yy, e], [a + 0.38, yy - 0.16, e], [a + 0.19, yy - 0.34, e], [a, yy - 0.16, e]], [0, 0, n], CREAM, SMOOTH); }
    // The parapets of front and side, with openings for the cabins.
    const low = (a0, b0, a1, b1) => { block(K, a0, b0, a1, b1, y - 1, y + 0.95, C.WHITE, FINE); block(K, a0 - 0.06, b0 - 0.06, a1 + 0.06, b1 + 0.06, y + 0.95, y + 1.07, C.PALE, SMOOTH); };
    low(x1 - 0.5, -h, x1 - 0.2, -4.35); low(x1 - 0.5, -1.2, x1 - 0.2, 1.2); low(x1 - 0.5, 4.2, x1 - 0.2, h - 0.3); low(7.4, -h, x1 - 0.5, -h + 0.25); low(x0, -h, -3.2, -h + 0.25);
    // The machine in the middle: a panelled house, the drive, the great wheel over it with its spokes.
    { const top = y + 3.2; block(K, 0, -1.4, 5.6, 1.4, y - 0.5, y + 0.6, C.GREY, FINE, false); block(K, 0.04, -1.36, 5.56, 1.36, y + 0.6, top, TIMBER, WOOD); block(K, -0.1, -1.5, 5.7, 1.5, top - 0.08, top + 0.08, shade(TIMBER, 0.8), WOOD); K.lathe(-0.02, 0, [[1.05, y - 0.5], [1.05, y + 0.6], [0.95, y + 0.7], [0.95, top - 0.1], [1.05, top + 0.05], [0.4, top + 0.3], [0.32, y + 4.3]], K.pick(16, 10, 6), PAINT, METAL);
        if (L < 2) for (const s of [-1, 1]) { const F = frame(2.8, s * 1.36, 0, s); for (const p of [-1.8, 0, 1.8]) { K.box(F, p - 0.72, p + 0.72, y + 1.5, y + 2.75, 0, 0.05, shade(TIMBER, 0.75), WOOD, 'w'); K.poly([[p - 0.6, y + 1.62], [p + 0.6, y + 1.62], [p + 0.6, y + 2.63], [p - 0.6, y + 2.63]].map(([u, v]) => K.at(F, u, v, 0.06)), K.dir(F, 0, 0, 1), C.GLASS, [10, 30 + p * 9 | 0, 0], [[0, 0], [1.2, 0], [1.2, 1], [0, 1]]); } if (!L) { K.shield(F, 0, y + 0.66, 0.5, 0.6, 0.02, C.RED, false); K.lantern(F, -2.75, y + 2.6, 0.02, 0.8); K.lantern(F, 2.75, y + 2.6, 0.02, 0.8); } }
        const w = y + CABLE.hang, r = CABLE.side, n = K.pick(40, 20, 10); K.lathe(0, 0, [[r - 0.30, w - 0.13], [r + 0.06, w - 0.13], [r - 0.02, w], [r + 0.06, w + 0.13], [r - 0.30, w + 0.13], [r - 0.30, w - 0.13]], n, PAINT, METAL); if (L < 2) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.bar([0.3 * Math.cos(a), w, 0.3 * Math.sin(a)], [(r - 0.28) * Math.cos(a), w, (r - 0.28) * Math.sin(a)], 0.07, 0.07, PAINT, METAL); } K.lathe(0, 0, [[0.42, w - 0.35], [0.42, w + 0.35], [0.12, w + 0.4], [0.12, eave - 0.2]], K.pick(10, 6, 4), DARK, METAL);
        for (const s of [-1, 1]) { K.bar([x1 + 0.3, w + 0.45, s * r - s * 0.35], [0, w + 0.45, s * r - s * 0.35], 0.07, 0.10, STEEL, METAL, true); if (!L) for (let a = 1.2; a < x1; a += 1.55) { K.bar([a, w + 0.4, s * r - s * 0.35], [a, w - 0.12, s * r - s * 0.2], 0.03, 0.03, STEEL, METAL); K.lathe(a, s * r - s * 0.2, [[0.16, w - 0.17], [0.16, w - 0.05]], 8, DARK, METAL); } }
        if (L < 2) for (const s of [-1, 1]) for (const e of [-0.75, 0.75]) K.bar([0, y + 0.02, s * r + e], [x1 - 0.1, y + 0.02, s * r + e], 0.05, 0.03, [0.72, 0.60, 0.26], METAL); }
    if (L < 2) { for (const a of [-2.6, 3.8, 10]) { K.lathe(a, 5.4, [[0.02, y + 6.2], [0.02, y + 4.9]], 4, DARK, METAL); K.lathe(a, 5.4, [[0.12, y + 4.3], [0.24, y + 4.45], [0.26, y + 4.8], [0.05, y + 4.95]], 8, C.LIGHT, LAMP); K.lathe(a, -5.4, [[0.02, y + 6.2], [0.02, y + 4.9]], 4, DARK, METAL); K.lathe(a, -5.4, [[0.12, y + 4.3], [0.24, y + 4.45], [0.26, y + 4.8], [0.05, y + 4.95]], 8, C.LIGHT, LAMP); } for (const a of [-3.6, 2.4, 8.4]) bench(K, { x: a, y, z: h - 0.75, nx: 0, nz: -1 }); }
}

// The paving of a square: metre by metre where it meets the road, clipped to its ring.
const cut = (P, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], d = p => (p[0] - a[0]) * v - (p[1] - a[1]) * u, o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], e = d(p), f = d(q); if (e <= 1e-6) o.push(p); if (e < -1e-6 && f > 1e-6 || e > 1e-6 && f < -1e-6) { const t = e / (e - f); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
function pave(K, p, R) {
    const step = K.pick(1, 2, 4), X = R.map(q => q[0]), Z = R.map(q => q[1]), at = new Map(), inRoad = (x, z) => { for (const h of near(x, z)) if (h.d < 1e8 && h.d - edgeAt(h.r, h.q, h.o < 0 ? -1 : 1) < KERB + 0.02) return true; return false; };
    const vert = ([x, z]) => { const id = Math.round(x * 100) + ',' + Math.round(z * 100); if (at.has(id)) return at.get(id); const road = inRoad(x, z), i = K.v([x, plazaLevel(p, x, z) - (road ? 0.07 : 0), z], UP, x, z, [1, 1, 1, light(x, z, 0)], [2, 1]); at.set(id, i); return i; };
    for (let z = Math.floor(Math.min(...Z)); z < Math.max(...Z); z += step) for (let x = Math.floor(Math.min(...X)); x < Math.max(...X); x += step) { let P = [[x, z], [x, z + step], [x + step, z + step], [x + step, z]]; if (P.every(q => inRoad(...q))) continue; for (let i = 0; i < R.length && P.length; i++) P = cut(P, R[i], R[(i + 1) % R.length]); if (P.length < 3) continue; const I = P.map(vert); for (let i = 1; i + 1 < I.length; i++) K.tri(I[0], I[i], I[i + 1]); }
}
function square(K, p) {
    world(K); const L = K.lod, far = p.id === 'summit', y = p.level, t = TERRACE, disc = circle(t.x, t.z, t.r, 28); pave(K, p, p.ring); if (far) pave(K, p, disc);
    // Walls that carry it, with a course on top; balusters between stone posts over the drop.
    const mid = [p.ring.reduce((s, q) => s + q[0], 0) / p.ring.length, p.ring.reduce((s, q) => s + q[1], 0) / p.ring.length];
    const chains = []; for (const [a, b, v] of rim(p)) { const last = chains.at(-1), e = last && last.at(-1); if (e && hyp(e[0] - a[0], e[1] - a[1]) < 0.05 && Math.abs(last.y - v) < 0.05) last.push(b); else { const c = [a, b]; c.y = v; chains.push(c); } }
    for (const P of chains) { const a = P[0], b = P[1], n = [b[1] - a[1], a[0] - b[0]], round = far && P.length > 5, c = round ? [t.x, t.z] : mid, out = (a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] > 0 ? 1 : -1, foot = P.y; K.sweep(P, false, [[0.75, y - 9], [0.28, foot - 0.02]], C.GREY, RUBBLE, { out, round }); K.cornice(P, false, foot + 0.02, 0.4, 0.42, C.PALE, { out, round }); if (hyp(P.at(-1)[0] - a[0], P.at(-1)[1] - a[1]) < 1.7 && !round) K.sweep(P, false, [[0.2, foot - 0.4], [0.2, foot + 0.9], [0.28, foot + 0.92], [0.28, foot + 1.05], [-0.28, foot + 1.05], [-0.28, foot + 0.92], [-0.2, foot + 0.9], [-0.2, foot - 0.4]], C.PALE, SMOOTH, { out, caps: true }); else K.balustrade(P, false, foot, { out, pier: round ? 4.3 : 3.8, step: 0.34 }); if (round && L < 2) K.corbels(P, false, y - 1.7, 1.3, 0.4, 1.1, C.PALE, { out, round }); }
    if (L < 2) for (const [x, z, , h] of PLAZA_POSTS) if ((z > 700) === far) K.post(x, z, plazaLevel(p, x, z), h);
    for (const [x, z] of bollards(p)) { const v = plazaLevel(p, x, z); K.lathe(x, z, [[0.22, v - 0.1], [0.22, v + 0.16], [0.16, v + 0.26], [0.14, v + 0.68], [0.20, v + 0.76], [0.19, v + 0.86], [0.01, v + 0.98]], K.pick(9, 5, 3), C.PALE, SMOOTH); }
    for (const [x, z, a, yy] of KIOSK) if ((z > 700) === far) kiosk(K, x, z, a, yy); world(K);
    if (!far) return;
    // The stone of the summit in the middle of the lookout: a column on steps, a rose of the winds, a golden sun.
    K.lathe(t.x, t.z, [[1.5, y - 0.1], [1.5, y + 0.12], [1.15, y + 0.12], [1.15, y + 0.26], [0.72, y + 0.26], [0.72, y + 0.42], [0.55, y + 0.6], [0.52, y + 1.5], [0.66, y + 1.62], [0.66, y + 1.8], [0.40, y + 1.95], [0.34, y + 2.2], [0.27, y + 6.4], [0.36, y + 6.5], [0.36, y + 6.62], [0.30, y + 6.7], [0.50, y + 7.1], [0.54, y + 7.3], [0.1, y + 7.35]], K.pick(18, 10, 6), C.PALE, SMOOTH); K.gilt(t.x, t.z, y + 7.3, 2.6, L ? 0 : 0.5);
    if (L < 2) { for (let i = 0; i < 4; i++) { const w = i * PI / 2 + PI / 4, F = frame(t.x + Math.cos(w) * 0.55, t.z + Math.sin(w) * 0.55, Math.cos(w), Math.sin(w)); K.shield(F, 0, y + 0.72, 0.5, 0.62, 0.02, i % 2 ? C.RED : C.BLUE, false); } for (let i = 0; i < 8; i++) { const w = i / 8 * TAU, r = i % 2 ? 1.9 : 2.9, q = 0.32; for (const s of [-1, 1]) K.poly([[t.x + Math.cos(w) * 1.5, y + 0.03, t.z + Math.sin(w) * 1.5], [t.x + Math.cos(w + s * q / 1.7) * 1.6, y + 0.03, t.z + Math.sin(w + s * q / 1.7) * 1.6], [t.x + Math.cos(w) * (1.5 + r), y + 0.03, t.z + Math.sin(w) * (1.5 + r)]], UP, s > 0 ? [0.62, 0.36, 0.26] : [0.38, 0.40, 0.44], [3, 8, 60]); }
        for (const w of [-2.5, -1.9, -1.25]) { const x = t.x + Math.cos(w) * (t.r - 1.1), z = t.z + Math.sin(w) * (t.r - 1.1); scope(K, { x, z, y, nx: Math.cos(w), nz: Math.sin(w) }); } for (const w of [-2.2, -1.57, 2.6, 3.1]) bench(K, { x: t.x + Math.cos(w) * (t.r - 3.6), z: t.z + Math.sin(w) * (t.r - 3.6), y, nx: Math.cos(w), nz: Math.sin(w) }); }
}
// Where tickets are sold: a stone foot, oak and glass, a pointed roof.
function kiosk(K, x, z, a, y) {
    K.turn = [Math.cos(a), Math.sin(a)]; K.ox = x; K.oz = z; K.light = (u, h) => 0.5 * Math.exp(-((h - y - 2) ** 2) / 6); const S = sides(-1.35, -1.05, 1.35, 1.05); block(K, -1.45, -1.15, 1.45, 1.15, y - 1.5, y + 0.35, C.GREY, FINE); block(K, -1.35, -1.05, 1.35, 1.05, y + 0.35, y + 2.7, TIMBER, WOOD);
    for (const k in S) { const w = k === 'N' || k === 'S' ? 1.05 : 0.75, F = S[k]; if (K.lod < 2) { K.box(F, -w - 0.1, w + 0.1, y + 1.15, y + 2.45, 0, 0.05, CREAM, SMOOTH, 'w'); K.poly([[-w, y + 1.25], [w, y + 1.25], [w, y + 2.35], [-w, y + 2.35]].map(([s, v]) => K.at(F, s, v, 0.06)), K.dir(F, 0, 0, 1), C.GLASS, [10, 60 + x & 63, 0], [[0, 0], [2 * w, 0], [2 * w, 1.1], [0, 1.1]]); if (k === 'S') K.box(F, -w - 0.2, w + 0.2, y + 1.02, y + 1.12, 0, 0.4, shade(TIMBER, 0.8), WOOD, 'w'); } }
    K.lathe(0, 0, [[2.35, y + 2.6], [1.7, y + 3.0], [0.04, y + 4.6]], 4, RED, SLATES, PI / 4); K.lathe(0, 0, [[1.6, y + 2.6], [2.35, y + 2.6]], 4, shade(TIMBER, 0.7), WOOD, PI / 4); K.gilt(0, 0, y + 4.5, 0.9);
}

// ---- towers and ropes
function line(K) {
    const L = K.lod, s0 = CABLE.side, dir = (a, b, y) => { const [x, z] = onCable(a, b); return [x, y, z]; }; K.light = null; K.turn = null; K.ox = K.oz = 0; const c4 = c => [...c, 0];
    for (const [a, top] of TOWERS) {
        const [x, z] = onCable(a, 0), g = groundAt(x, z), n = K.pick(14, 8, 5), yaw = Math.atan2(CABLE.az, CABLE.ax), head = top + 0.95; K.lathe(x, z, [[1.35, g - 3], [1.35, g + 0.5], [1.15, g + 0.75], [0.72, g + 0.8]], K.pick(8, 8, 4), c4(C.GREY), RUBBLE, yaw); K.lathe(x, z, [[0.64, g + 0.7], [0.40, head]], n, c4(STEEL), METAL);
        if (L < 2) for (let h = g + 6; h < head - 2; h += 7) K.lathe(x, z, [[0.62, h], [0.66, h + 0.05], [0.66, h + 0.2], [0.6, h + 0.25]], n, c4(shade(STEEL, 0.85)), METAL);
        K.bar(dir(a, -s0 - 0.7, head), dir(a, s0 + 0.7, head), 0.22, 0.26, c4(PAINT), METAL, true); for (const s of [-1, 1]) { K.bar(dir(a, 0, head - 1.5), dir(a, s * 1.6, head - 0.15), 0.1, 0.1, c4(STEEL), METAL); K.bar(dir(a, s * (s0 - 0.4), head), dir(a, s * (s0 - 0.4), top - 0.1), 0.07, 0.09, c4(STEEL), METAL); const t = ropeAt(a + 1.6) - ropeAt(a - 1.6); K.bar(dir(a - 1.6, s * (s0 - 0.3), top - 0.22 - t / 2), dir(a + 1.6, s * (s0 - 0.3), top - 0.22 + t / 2), 0.05, 0.12, c4(DARK), METAL, true);
            if (!L) { for (let i = -3; i <= 3; i++) { const q = a + i * 0.5, yy = top - 0.17 + t * i / 6.4, P = Array.from({ length: 8 }, (_, k) => [Math.cos(k / 8 * TAU) * 0.15, Math.sin(k / 8 * TAU) * 0.15]); for (const e of [-1, 1]) K.poly(P.map(([u, v]) => dir(q + u, s * s0 + e * 0.06, yy + v)), [-CABLE.az * e, 0, CABLE.ax * e], c4(DARK), METAL); for (let k = 0; k < 8; k++) { const [u, v] = P[k], [w, h] = P[(k + 1) % 8]; K.poly([dir(q + u, s * s0 - 0.06, yy + v), dir(q + w, s * s0 - 0.06, yy + h), dir(q + w, s * s0 + 0.06, yy + h), dir(q + u, s * s0 + 0.06, yy + v)], [CABLE.ax * (u + w) * 3.3, (v + h) * 3.3, CABLE.az * (u + w) * 3.3], c4(DARK), METAL); } }
                K.bar(dir(a - 1.5, s * (s0 + 0.9), head + 0.2), dir(a + 1.5, s * (s0 + 0.9), head + 0.2), 0.3, 0.03, c4(STEEL), METAL, true); for (const e of [-1.45, 0, 1.45]) K.bar(dir(a + e, s * (s0 + 1.18), head + 0.2), dir(a + e, s * (s0 + 1.18), head + 1.25), 0.025, 0.025, c4(STEEL), METAL); for (const h of [0.75, 1.25]) K.bar(dir(a - 1.5, s * (s0 + 1.18), head + h), dir(a + 1.5, s * (s0 + 1.18), head + h), 0.025, 0.025, c4(STEEL), METAL); } }
        if (!L) { for (const s of [-1, 1]) K.bar(dir(a - 0.85, s * 0.2, g + 0.8), dir(a - 0.6, s * 0.2, head), 0.025, 0.025, c4(STEEL), METAL); for (let h = g + 1.2; h < head; h += 0.42) { const o = -0.85 + 0.25 * (h - g) / (head - g); K.bar(dir(a + o, -0.2, h), dir(a + o, 0.2, h), 0.018, 0.018, c4(STEEL), METAL); } }
        else if (L < 2) K.lathe(x, z, [[0.3, head], [0.05, head + 0.7]], 6, c4(STEEL), METAL);
    }
    const step = K.pick(4, 9, 22), hw = K.pick(0.032, 0.05, 0.09); for (const s of [-1, 1]) { let p = dir(0, s * s0, ropeAt(0)); const stops = [CABLE.front, ...TOWERS.map(t => t[0]), CABLE.len - CABLE.front, CABLE.len]; let a = 0; for (const e of stops) { const n = Math.max(1, Math.round((e - a) / step)); for (let i = 1; i <= n; i++) { const v = a + (e - a) * i / n, q = dir(v, s * s0, ropeAt(v)); K.bar(p, q, hw, hw, c4([0.13, 0.135, 0.14]), METAL); p = q; } a = e; } }
}

const PARTS = [K => { square(K, PLAZAS[0]); station(K, false); }, K => { square(K, PLAZAS[1]); station(K, true); }, line];
const box = (R, y0, y1) => [Math.min(...R.map(p => p[0])) - 2, y0, Math.min(...R.map(p => p[1])) - 2, Math.max(...R.map(p => p[0])) + 2, y1, Math.max(...R.map(p => p[1])) + 2];
export const PART = ['harbour', 'summit', 'line'], BOUNDS = [box(PLAZAS[0].ring, CABLE.low - 10, CABLE.low + 17), box([...PLAZAS[1].ring, ...circle(TERRACE.x, TERRACE.z, TERRACE.r, 12)], CABLE.high - 10, CABLE.high + 17), box([CABLE.A, CABLE.B].map(p => [p[0], p[1]]), 40, 275)]; BOUNDS[2][0] -= 6; BOUNDS[2][3] += 6;
export function part(i, lod) { const K = new Mason(lod); PARTS[i](K); return K.block(); }

// ---- the cabin: x forward, z to the doors, its floor at 0, the rope at CABLE.hang. The leaves of the door carry their number in the last
// number of aMat: 1 slides back, 2 forward. ride.js turns and moves it.
export const CABIN = { long: 1.42, wide: 1.0, high: 2.28, door: 0.62 };
export function cabin(lod, mode = 'outside') {
    const K = new Mason(lod), { long: l, wide: w, high: h, door: d } = CABIN, c4 = c => [...c, 0.35], P = c4(PAINT), G = c4([0.86, 0.66, 0.28]), I = c4(CREAM), T = c4(TIMBER), sill = 0.92, head = 1.92, r = 0.42;
    if (mode !== 'outside') {
        furnish(K, mode === 'glass', sill, head);
        if (mode === 'glass') return K.block();
    }
    // The outline seen from above: rounded corners.
    const ring = (e, n) => { const o = []; for (const [cx, cz, a0] of [[l - r, w - r, 0], [-l + r, w - r, PI / 2], [-l + r, -w + r, PI], [l - r, -w + r, 1.5 * PI]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; o.push([cx + (r + e) * Math.cos(a), cz + (r + e) * Math.sin(a)]); } return o; }, n = lod ? 2 : 5, R = ring(0, n), S = ring(-0.06, n), N = R.length, gap = (a, b) => a[1] > w - 0.01 && b[1] > w - 0.01 && Math.abs(a[0] + b[0]) < 0.1;
    const wall = (y0, y1, c, m, skip = null, Q = R, V = S) => { for (let i = 0; i < N; i++) { const a = Q[i], b = Q[(i + 1) % N], p = V[i], q = V[(i + 1) % N]; let runs = [[a, b, p, q]]; if (gap(a, b)) { const at = x => [[x, a[1]], [x, p[1]]]; const [f, g] = at(d), [u, v] = at(-d); runs = [[a, f, p, g], [u, b, v, q]]; } for (const [e, f, g, k] of runs) { const nx = f[1] - e[1], nz = e[0] - f[0], t = hyp(nx, nz); if (t < 1e-4) continue; if (skip && skip(e, f)) continue; K.poly([[e[0], y0, e[1]], [f[0], y0, f[1]], [f[0], y1, f[1]], [e[0], y1, e[1]]], [nx / t, 0, nz / t], c, m); K.poly([[g[0], y0, g[1]], [k[0], y0, k[1]], [k[0], y1, k[1]], [g[0], y1, g[1]]], [-nx / t, 0, -nz / t], y0 < sill - 0.05 ? T : I, y0 < sill - 0.05 ? WOOD : SMOOTH); } } };
    const slab = (Q, y, up, c, m) => K.poly(Q.map(p => [p[0], y, p[1]]), [0, up, 0], c, m), band = (y, k, e) => K.sweep(ring(e, n), true, [[0, y], [0.03, y + k * 0.3], [0.03, y + k * 0.7], [0, y + k]], G, GILT, { out: -1 });
    slab(R, -0.16, -1, c4(DARK), METAL); slab(S, 0, 1, T, WOOD); K.sweep(R, true, [[-0.02, -0.16], [0.04, -0.08], [0.04, 0.02], [0, 0.04]], c4(DARK), METAL, { out: -1 }); wall(0, sill, P, LACQUER); wall(sill, head, P, LACQUER, (a, b) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return !(Math.abs(x) > l - r - 0.01 && Math.abs(z) > w - r - 0.01 && !(hyp(a[0] - b[0], a[1] - b[1]) > 0.4)); }); wall(head, h, P, LACQUER);
    if (lod < 2) { band(sill - 0.04, 0.07, 0.005); band(head - 0.03, 0.06, 0.005); }
    // Slender posts in the windows, a rail to hold, the closed upper light of the opening.
    for (const x of [-0.45, 0.45]) K.bar([x, sill, -w + 0.03], [x, head, -w + 0.03], 0.03, 0.03, P, LACQUER); for (const x of [-d - 0.04, d + 0.04]) K.bar([x, 0, w - 0.03], [x, head, w - 0.03], 0.04, 0.035, P, LACQUER); for (const s of [-1, 1]) K.bar([s * (l - 0.03), sill, 0], [s * (l - 0.03), head, 0], 0.03, 0.03, P, LACQUER); K.poly([[-d, head, w], [d, head, w], [d, h, w], [-d, h, w]], [0, 0, 1], P, LACQUER); K.poly([[-d, head, w - 0.06], [d, head, w - 0.06], [d, h, w - 0.06], [-d, h, w - 0.06]], [0, 0, -1], I, SMOOTH); K.poly([[-d, head, w - 0.06], [d, head, w - 0.06], [d, head, w], [-d, head, w]], [0, -1, 0], P, LACQUER);
    if (lod < 2) { K.bar([-l + 0.3, 1.02, -w + 0.14], [l - 0.3, 1.02, -w + 0.14], 0.02, 0.02, G, GILT); }
    if (lod < 2 && mode === 'outside') { K.bar([-0.85, 0.44, -w + 0.30], [0.85, 0.44, -w + 0.30], 0.2, 0.03, T, WOOD, true); K.bar([-0.8, 0.2, -w + 0.30], [0.8, 0.2, -w + 0.30], 0.14, 0.2, T, WOOD, true); }
    // The roof: a low dome with a gilt edge; a lamp under it; the arm to the rope.
    slab(S, h - 0.01, -1, I, SMOOTH); K.sweep(ring(0.06, n), true, [[0, h - 0.04], [0.05, h], [0, h + 0.06]], G, GILT, { out: -1 }); { const A = ring(0.05, n), M = A.map(p => [p[0] * 0.62, p[1] * 0.62]); for (let i = 0; i < N; i++) { const a = A[i], b = A[(i + 1) % N], c = M[i], e = M[(i + 1) % N], u = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = hyp(...u); K.poly([[a[0], h + 0.05, a[1]], [b[0], h + 0.05, b[1]], [e[0], h + 0.26, e[1]], [c[0], h + 0.26, c[1]]], [u[0] / t * 0.38, 0.92, u[1] / t * 0.38], I, LACQUER); } slab(M, h + 0.26, 1, I, LACQUER); }
    K.lathe(0, 0, [[0.05, h - 0.18], [0.11, h - 0.12], [0.11, h - 0.02]], 8, C.LIGHT, LAMP); const y = CABLE.hang, arm = [[0, h + 0.24, 0], [0, h + 0.75, 0], [0, h + 1.05, 0.30], [0, y - 0.35, 0.34], [0, y - 0.02, 0.22], [0, y + 0.02, 0]]; for (let i = 1; i < arm.length; i++) K.bar(arm[i - 1], arm[i], 0.07, 0.07, c4(STEEL), METAL, true); K.bar([-0.32, y, 0], [0.32, y, 0], 0.075, 0.085, c4(DARK), METAL, true); K.lathe(0, 0, [[0.26, h + 0.24], [0.2, h + 0.4], [0.09, h + 0.48]], 8, G, GILT);
    if (!lod) { const F = frame(0, -w, 0, -1); K.shield(F, 0, 0.24, 0.42, 0.5, 0.01, C.BLUE, false); }
    // Two leaves with a window each.
    for (const s of [-1, 1]) { const m = q => [q[0], q[1], q[2] || 0, s < 0 ? 1 : 2], F = frame(s * d / 2, w + 0.045, 0, 1), e = d / 2; K.box(F, -e, e, 0.02, sill, -0.04, 0, P, m(LACQUER), ''); K.box(F, -e, e, head - 0.10, head + 0.04, -0.04, 0, P, m(LACQUER), ''); for (const k of [-1, 1]) K.box(F, k * (e - 0.035) - 0.035, k * (e - 0.035) + 0.035, sill, head - 0.1, -0.04, 0, P, m(LACQUER), 'tb'); if (!lod) K.box(F, -s * (e - 0.06) - 0.012, -s * (e - 0.06) + 0.012, 0.8, 1.15, 0, 0.03, G, m(GILT), 'w'); }
    return K.block();
}

// Only the occupied cabin needs the inside faces, trim and glass. All dimensions
// are in cabin space. Door hardware and panes use the same leaf IDs as the shell.
function furnish(K, glass, sill, head) {
    const oak = [0.56, 0.33, 0.17], leather = [0.15, 0.37, 0.35], brass = C.GILT;
    const { long: l, wide: w, door: d, high: h } = CABIN;
    const box = (x, y, z, a, b, e, c, m, leaf = 0) =>
        K.box(frame(x, z, 0, 1), -a / 2, a / 2, y - b / 2, y + b / 2, -e / 2, e / 2, c, [...m.slice(0, 3), leaf], '');
    const pane = (x, z, nx, nz, half, top, leaf = 0) => {
        const F = frame(x, z, nx, nz);
        K.poly([[-half, sill], [half, sill], [half, top], [-half, top]].map(([a, y]) => K.at(F, a, y)), [nx, 0, nz], C.GLASS, [3, 0, 0, leaf]);
    };
    if (glass) {
        pane(0, -0.97, 0, 1, 1, head);
        for (const s of [-1, 1]) {
            pane(1.39 * s, 0, -s, 0, 0.58, head);
            pane(0.81 * s, 0.97, 0, -1, 0.19, head);
            pane(s * d / 2, 1.02, 0, -1, d / 2 - 0.06, head - 0.1, s < 0 ? 1 : 2);
        }
        return;
    }
    const pole = (x, z, a, b) => {
        K.lathe(x, z, [[0.041, a], [0.041, a + 0.043], [0.022, a + 0.064],
            [0.022, b - 0.064], [0.041, b - 0.043], [0.041, b]], 12, brass, GILT);
    };
    // Walnut planks with brass threshold and a narrow shadow joint.
    for (let i = -7; i <= 7; i++) {
        const end = Math.abs(i) === 7 ? 1.13 : Math.abs(i) === 6 ? 1.26 : 1.33;
        box(0, 0.009, i * 0.124, end * 2, 0.016, 0.121, shade(oak, 0.9 + 0.09 * Math.cos(i * 7)), OAK);
    }
    box(0, 0.021, 0.95, 1.3, 0.038, 0.12, brass, GILT);
    // Slatted seat and curved, piped upholstery swept along the bench.
    for (let i = 0; i < 5; i++) box(0, 0.435, -0.87 + i * 0.1, 1.96, 0.056, 0.094, oak, WOOD);
    for (const s of [-1, 1]) {
        box(s * 0.78, 0.225, -0.67, 0.09, 0.42, 0.38, oak, WOOD);
        pole(s * 0.94, -0.49, 0.46, 0.71);
        K.bar([s * 0.94, 0.71, -0.9], [s * 0.94, 0.71, -0.46], 0.034, 0.023, oak, WOOD, true);
    }
    for (const x of [-0.59, 0, 0.59]) {
        const cushion = (z, y, depth, height) => {
            const path = [], profile = [];
            for (let j = 0; j < 4; j++) for (let i = 0; i <= 4; i++) {
                const a = (j + i / 4) * PI / 2;
                path.push([x + (j === 0 || j === 3 ? 0.24 : -0.24) + 0.05 * Math.cos(a),
                    z + (j < 2 ? 1 : -1) * (depth - 0.05) + 0.05 * Math.sin(a)]);
            }
            for (const [e, t] of [[-0.025, 0], [0, 0.022], [0, height - 0.028], [-0.012, height - 0.01], [-0.03, height]]) profile.push([e, y + t]);
            K.sweep(path, true, profile, leather, LACQUER, { round: true });
            K.sweep(path, true, [[0.002, y + height - 0.038], [0.002, y + height - 0.031]], brass, GILT, { round: true });
            const { M } = K.rail_(path, true, 1);
            for (const [offset, level, normal] of [[0.03, height, UP], [0.025, 0, [0, -1, 0]]])
                K.poly(path.map(([u, v], i) => [u - M[i][0] * offset, y + level, v - M[i][1] * offset]), normal, leather, LACQUER);
        };
        cushion(-0.65, 0.46, 0.21, 0.11);
        cushion(-0.86, 0.535, 0.078, 0.35);
    }
    for (const s of [-1, 1]) {
        // Deep reveals close the gap between the outer lacquer and the lining.
        for (const y of [sill, head]) {
            box(s * (l - 0.05), y, 0, 0.114, 0.045, 1.19, oak, WOOD);
            box(s * 0.81, y, 0.95, 0.4, 0.045, 0.11, oak, WOOD);
        }
        box(s * 1.35, 1.42, 0, 0.038, 1.01, 0.056, brass, GILT);
        for (const z of [-0.57, 0.57]) {
            box(s * 1.36, 1.42, z, 0.09, 1.02, 0.065, oak, WOOD);
            box(0.99 * s, 1.42, Math.sign(z) * 0.95, 0.065, 1.02, 0.1, oak, WOOD);
            pole(s * 1.21, z, 0.04, h - 0.02);
        }
        K.bar([s * 1.21, 1.03, -0.57], [s * 1.21, 1.03, 0.57], 0.023, 0.023, brass, GILT, true);
        box(0, s < 0 ? sill : head, -0.95, 2.02, 0.045, 0.11, oak, WOOD);
        box(s * 0.45, 1.42, -0.936, 0.048, 1, 0.036, brass, GILT);
        box(s * 0.66, 0.97, w - 0.065, 0.09, 1.94, 0.085, oak, WOOD);
        pole(s * 0.73, 0.82, 0.04, h - 0.025);
        const leaf = s < 0 ? 1 : 2;
        box(s * 0.033, 0.97, 0.998, 0.055, 1.9, 0.02, DARK, METAL, leaf);
        box(s * 0.31, 0.47, 0.995, 0.49, 0.71, 0.022, oak, WOOD, leaf);
        for (const y of [0.86, 1.23]) box(s * 0.093, y, 0.97, 0.04, 0.038, 0.08, brass, GILT, leaf);
        box(s * 0.093, 1.045, 0.935, 0.032, 0.4, 0.034, brass, GILT, leaf);
        box(0, h - 0.045, s * 0.63, 2.58, 0.07, 0.075, oak, WOOD);
        box(s * 0.96, h - 0.046, 0, 0.073, 0.074, 1.82, oak, WOOD);
        K.lathe(s * 0.61, 0, [[0, 2.135], [0.115, 2.15], [0.158, 2.19]], 24, C.LIGHT, LAMP);
        K.lathe(s * 0.61, 0, [[0.15, 2.185], [0.178, 2.19], [0.185, 2.215], [0.16, 2.23], [0.21, 2.27]], 24, brass, GILT);
    }
    // Cap the existing octagonal pendant and frame it in a turned oak rosette.
    K.lathe(0, 0, [[0, 2.083], [0.038, 2.085], [0.056, 2.102], [0.055, 2.115]], 16, brass, GILT);
    K.lathe(0, 0, [[0.103, 2.151], [0.12, 2.16], [0.12, 2.174], [0.108, 2.18]], 16, brass, GILT);
    K.lathe(0, 0, [[0.106, 2.235], [0.158, 2.235], [0.19, 2.255], [0.244, 2.255], [0.26, 2.27]], 32, oak, WOOD);
    K.lathe(0, 0, [[0.19, 2.254], [0.20, 2.247], [0.21, 2.255]], 32, brass, GILT);
    for (const s of [-1, 1]) {
        box(s * 0.335, 2.248, 0, 0.044, 0.05, 1.26, oak, WOOD);
        box(0, 2.248, s * 0.36, 1.92, 0.05, 0.044, oak, WOOD);
    }
    box(0, 1.97, 0.94, 1.32, 0.11, 0.125, oak, WOOD);
}
