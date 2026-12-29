// T-057: the plan of the castle, of its two drives and of the cable car: where walls, floors, stations and towers are. Pure numbers for
// land.js (ground, floors, colliders), castle.js and cable.js (geometry), ride.js (the cabins). No import, so that every one of them can use it.
//
// The castle has its own axes: x east, z south, in metres from CASTLE. One drives through it: up from the west onto the round bastion,
// through the gatehouse into the court, round the fountain and out through the east gate down to the ring road again.
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const CASTLE = { x: -1397, z: 1030 }, LOW = 252, HIGH = 258.2;      // floor of bastion and court; of the upper ward
export const BASTION = { x: -4, z: -39, r: 22, wall: 1.1, lawn: 5.6, gx: 0, gz: -49.2 }, GATE = { x: 18, z0: -30, z1: -19, half: 3.3, high: 6.6 }, COURT = { x: 24, z0: -19, z1: 17, wall: 1.3 };      // GATE.half: of the passage
export const EXIT = { z: -5, half: 3.6, x0: 21.4, x1: 27.4, high: 6 }, FOUNTAIN = { x: 1, z: -5.5, r: 3.3, nozzle: 1.85, mouth: 2.28 }, STAIR = { x: 4, half: 6, z0: 4.6, z1: 17, steps: 40 };
export const ROUND = [[-21, -24.5, 4.5], [21, -24.5, 4.5]];      // the two towers of the gatehouse
// The upper ward: a wall that bends with the crag; its north side is the wall above the court.
const corner = (P, n) => { for (let k = 0; k < n; k++) { const o = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (i) o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i + 2 < P.length) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(P.at(-1)); P = o; } return P; };
export const WARD = corner([[24, 17], [33, 20], [39.5, 32], [41, 48], [38, 64], [27, 73], [8, 75.5], [-13, 71], [-25, 60], [-30, 44], [-30, 27], [-24, 17]], 2);      // from the north-east round by the south to the north-west
// Buildings: what one cannot enter yet. [name, x0, z0, x1, z1, height] and the round ones [name, x, z, r, height].
export const BLOCKS = [['tower', -26, 10, -14, 22, 52], ['wing', -22, 26, -9, 52, 24], ['palace', -3, 34, 23, 65, 40], ['east', 23, 42, 34, 62, 22]];
export const DRUMS = [['spire', 19.5, 66.5, 4.2, 62], ['stairs', 26.4, 39.6, 3.2, 44], ['south', -4.2, 63.6, 2.9, 46], ['corner', 24, 17, 3, 14]];
// Lanterns on posts [x, level, z], stone posts before the stair, small trees in tubs.
export const POSTS = [[-13, LOW, 3], [15.5, LOW, 3], [-19, LOW, -12], [19, LOW, -14.5], [-7, HIGH, 22], [15, HIGH, 22], [30, HIGH, 28], [-26.5, HIGH, 36], [36.5, HIGH, 52], [-15, LOW, -53], [7, LOW, -53]];
export const BOLLARDS = Array.from({ length: 8 }, (_, i) => STAIR.x - STAIR.half + 0.4 + i * (2 * STAIR.half - 0.8) / 7);
export const TUBS = [[-6.5, 31.5], [3.4, 29.5], [16.6, 29.5], [26, 30], [-11, 21], [20, 20.5], [-26, 30], [-26.4, 52], [36, 40], [30, 66], [4, 71]];
const inWard = (x, z) => { let c = false; for (let a = 0, b = WARD.length - 1; a < WARD.length; b = a++) { const p = WARD[a], q = WARD[b]; if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
const toLine = (P, x, z, closed) => { let d = 1e9; for (let a = closed ? 0 : 1; a < P.length; a++) { const p = P[a], q = P[a ? a - 1 : P.length - 1], u = q[0] - p[0], v = q[1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, (x - p[0] - t * u) ** 2 + (z - p[1] - t * v) ** 2); } return Math.sqrt(d); };
const box = (x, z, x0, z0, x1, z1) => { const u = Math.max(x0 - x, x - x1), v = Math.max(z0 - z, z - z1); return u > 0 && v > 0 ? hyp(u, v) : Math.max(u, v); };
// Metres outside the walls (negative within), in the axes of the castle: of the lower part, of the upper ward, of both.
export const lowOut = (x, z) => Math.min(hyp(x - BASTION.x, z - BASTION.z) - BASTION.r - BASTION.wall, box(x, z, -COURT.x - 1.2, GATE.z0, COURT.x + 1.2, COURT.z1), box(x, z, EXIT.x0, EXIT.z - 6.4, EXIT.x1, EXIT.z + 6.4), ...ROUND.map(t => hyp(x - t[0], z - t[1]) - t[2])), highOut = (x, z) => (inWard(x, z) ? -1 : 1) * toLine(WARD, x, z, true) - 0.7;
export const outside = (x, z) => { const u = x - CASTLE.x, v = z - CASTLE.z; if (Math.abs(u) > 160 || v < -150 || v > 170) return 1e3; return Math.min(lowOut(u, v), highOut(u, v)); };
// The floor inside the walls, solid all the way down; null outside.
export function castleFloor(x, z) {
    const u = x - CASTLE.x, v = z - CASTLE.z; if (u < -34 || u > 45 || v < -64 || v > 78) return null;
    if (Math.abs(u - STAIR.x) < STAIR.half && v > STAIR.z0 && v < STAIR.z1 + 0.4) return LOW + (HIGH - LOW) * Math.min(1, Math.ceil((v - STAIR.z0) / (STAIR.z1 - STAIR.z0) * STAIR.steps) / STAIR.steps);
    if (v < 34 && v > 30 && Math.abs(u - 10) < 6) { const i = Math.max(0, Math.ceil(Math.max((Math.abs(u - 10) - 3.4) / 0.34, (32.1 - v) / 0.34) - 1e-6)); if (i < 6) return HIGH + 0.9 - i * 0.15; }      // the steps of the palace
    if (hyp(u - BASTION.gx, v - BASTION.gz) < BASTION.lawn) return LOW + 0.17;      // the round bed before the gate
    if (v >= COURT.z1 && highOut(u, v) < 0) return HIGH; return lowOut(u, v) < 0 ? LOW : highOut(u, v) < 0 ? HIGH : null;
}
// How the crag stands round it: the height of the ground at the foot of the walls and beyond, given the ground that would be there (y).
export function crag(x, z, y, road, rough) {
    const u = x - CASTLE.x, v = z - CASTLE.z, d = outside(x, z); if (d > 46) return y; if (d < 0.9) return (highOut(u, v) > -0.9 || v < COURT.z1 + 4.6 ? LOW : HIGH) - 2.2;
    const base = y + (Math.min(y, road - 1.2) - y) * (1 - ss((d - 20) / 24)), hi = highOut(u, v), lo = lowOut(u, v), rock = Math.max(HIGH - 6.5 - Math.max(0, hi - 1.5) * (1.25 + 0.9 * rough), LOW - 5.2 - Math.max(0, lo - 1.2) * (1.0 + 0.5 * rough)); return Math.max(base, Math.min(rock, base + 14));
}

// ---- the two drives, as rows of a line like those of line.js: a smooth curve through points, level at its ends, evenly steep between
const curve = P => { const at = i => P[clamp(i, 0, P.length - 1)], o = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / 1); for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(e => b[e] + 0.5 * t * (c[e] - a[e] + t * (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e] + t * (3 * (b[e] - c[e]) + d[e] - a[e]))))); } } o.push(P.at(-1)); const S = [0]; for (let i = 1; i < o.length; i++) S.push(S[i - 1] + hyp(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); const len = S.at(-1), m = Math.round(len / 3); return Array.from({ length: m + 1 }, (_, k) => { const s = len * k / m; let i = 0; while (i + 2 < S.length && S[i + 1] < s) i++; const t = clamp((s - S[i]) / (S[i + 1] - S[i]), 0, 1); return [o[i][0] + t * (o[i + 1][0] - o[i][0]), o[i][1] + t * (o[i + 1][1] - o[i][1]), s]; }); };
// y0 at the ring road until `flat` metres, then up to LOW, eased over `soft` metres at both ends.
const climb = (P, y0, flat, soft, rev) => { const len = P.at(-1)[2], run = len - flat, g = (LOW - y0) / (run - soft), rise = s => { s -= flat; if (s <= 0) return 0; if (s < soft) return g * s * s / (2 * soft); if (s < run - soft) return g * (s - soft / 2); const e = run - s; return g * (run - soft) - g * e * e / (2 * soft); }; return P.map(([x, z, s]) => [x, z, y0 + rise(rev ? len - s : s)]); };
export const DRIVES = {
    ascent: climb(curve([[-1474.2, 1003], [-1459, 1000.4], [-1441, 996.2], [-1423.4, 992.6]]), 248.65, 9, 6, false),
    descent: climb(curve([[-1370.2, 1025], [-1357, 1023.6], [-1345, 1016.5], [-1336, 1004], [-1328.5, 989], [-1318, 974], [-1309.5, 963], [-1305, 954.6]]), 245.07, 9, 7, true)
};

// ---- the cable car. A and B: the middle of the wheels in the lower and the upper station; a cabin runs up on the right of the line, down on the left.
export const CABLE = { A: [-1328, 421], B: [-1400, 929], low: 58.7, high: 249.1, side: 2.7, hang: 4.7, back: 6.2, front: 13.5, half: 7.6, stop: 5 };
{ const u = CABLE.B[0] - CABLE.A[0], v = CABLE.B[1] - CABLE.A[1]; CABLE.len = hyp(u, v); CABLE.ax = u / CABLE.len; CABLE.az = v / CABLE.len; }
export const onCable = (a, b) => [CABLE.A[0] + CABLE.ax * a - CABLE.az * b, CABLE.A[1] + CABLE.az * a + CABLE.ax * b], toCable = (x, z) => { const u = x - CABLE.A[0], v = z - CABLE.A[1]; return [u * CABLE.ax + v * CABLE.az, -u * CABLE.az + v * CABLE.ax]; };
// Towers: metres from A, height of the rope there.
export const TOWERS = [[66, 103.5], [128, 131], [196, 164], [262, 193], [330, 217], [396, 236], [452, 250]];
const HOLD = [[CABLE.front, CABLE.low + CABLE.hang], ...TOWERS, [CABLE.len - CABLE.front, CABLE.high + CABLE.hang]];
export function ropeAt(a) { if (a <= HOLD[0][0]) return HOLD[0][1]; for (let i = 1; i < HOLD.length; i++) { const p = HOLD[i - 1], q = HOLD[i]; if (a <= q[0]) { const t = (a - p[0]) / (q[0] - p[0]), l = q[0] - p[0]; return p[1] + (q[1] - p[1]) * t - 4 * t * (1 - t) * l * l / 5200; } } return HOLD.at(-1)[1]; }      // it sags a little between them
// The two squares before the stations. level: of their paving; ring: convex. Beside the road (land.js) they take its level.
export const PLAZAS = [
    { id: 'harbour', road: 'up', level: CABLE.low, ring: [[-1339, 412.5], [-1314, 410.5], [-1296, 424.5], [-1300, 435], [-1312, 441], [-1339, 441]] },
    { id: 'summit', road: 'loop', level: CABLE.high, ring: [[-1427, 918.5], [-1408, 914], [-1392.5, 912], [-1386, 930], [-1386, 951], [-1425, 953], [-1434, 940]] }
];
export const TERRACE = { x: -1430, z: 923, r: 11, a: Math.PI };      // the round lookout on the summit square; a: it looks north
export const ringOut = (P, x, z) => { let d = -1e9; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[b], q = P[a], u = q[0] - p[0], v = q[1] - p[1]; d = Math.max(d, ((x - p[0]) * v - (z - p[1]) * u) / hyp(u, v)); } return d; };      // metres outside a convex ring (negative within)
// The rim of a square where a wall stands: from point to point of its ring but not along the road, and round the lookout.
export function plazaEdge(p) {
    const out = [], P = p.ring; if (p.id === 'harbour') { for (const [a, b] of [[3, 4], [4, 5], [5, 0], [0, 1]]) out.push([P[a], P[b]]); return out; }
    const t = TERRACE, n = 20, near = q => ringOut(P, ...q) < 0.2, C = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI; return [t.x + t.r * Math.cos(a), t.z + t.r * Math.sin(a)]; }); for (let i = 0; i < n; i++) if (!near(C[i]) || !near(C[i + 1])) out.push([C[i], C[i + 1]]);
    const cut = (a, b) => { let k = 0; while (k < 1 && hyp(a[0] + (b[0] - a[0]) * k - t.x, a[1] + (b[1] - a[1]) * k - t.z) < t.r - 0.1) k += 0.01; return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], b]; }; out.push(cut(P[0], P[1]), [P[2], P[3]], [P[3], P[4]], cut(P[6], P[5])); return out;
}
// On the squares: posts [x, z, what, height]: 0 stone posts between them and the bays, 1 lanterns; the kiosks with the tickets [x, z, yaw, level].
export const PLAZA_POSTS = [[-1311.2, 418.5, 1, 3.6], [-1306, 432.5, 1, 3.6], [-1316, 437.5, 1, 3.6], [-1424, 944, 1, 3.6], [-1410, 944.5, 1, 3.6], [-1389, 944, 1, 3.6], [-1421, 930, 1, 3.6], [-1430, 914.2, 1, 3.6], [-1438.7, 923, 1, 3.6]];
export const KIOSK = [[-1313.5, 429.5, -1.42, CABLE.low], [-1390.5, 939.5, -0.14, CABLE.high]];
