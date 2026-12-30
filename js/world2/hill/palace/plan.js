// T-057 stage C (?palace=1): the plan of the halls inside the castle. Pure numbers for the floors, the walls that stop a person, the camera
// (view.js) and the geometry (shell.js and the rooms), so that all of them agree.
//
// Axes of the castle (../summit.js): x east, z south, in metres from CASTLE; heights here are metres above HIGH, the pavement of the ward.
// Everything is one place, without a jump: the rooms lie in the buildings one sees from outside, and their windows are the windows there.
//
//   ground floor (G)   front door - grand hall - west door, passage, banquet hall (west wing) - east door, throne room (east wing)
//   gallery (U)        up the two curved stairs; round three sides of the hall
//   upper rooms (V)    west: passage with steps - library (over the banquet hall) - bridge - great tower
//                      east: steps - window gallery (over the throne room)
//   great tower        two stairs wind round one another: one from the library up to the terrace (T), one from the terrace down to the wall
//   wall walk          along the parapet of the ward round the castle to the stair turret, which leads up into the window gallery
import { CASTLE, HIGH } from '../summit.js';

const hyp = Math.hypot, PI = Math.PI, DEG = PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const OX = CASTLE.x, OZ = CASTLE.z, OY = HIGH;
export const G = 0.9, U = 9.9, V = 12.3, T = 34.55, DOOR = 45.95;      // DOOR: z of the doors east and west, on both floors

// ---- rooms. Boxes of air [x0, z0, x1, z1], floor and ceiling. `id` is what the names, the culling and the checks use.
export const HALL = { x0: -2.2, z0: 34.8, x1: 22.2, z1: 64.2, y0: G, y1: 17.2, cx: 10 };
export const BANQUET = { x0: -21.2, z0: 26.8, x1: -9.8, z1: 51.2, y0: G, y1: 11.4, cx: -15.5, stage: 31.3, up: 0.5 };
export const LIBRARY = { x0: -21.2, z0: 26.8, x1: -9.8, z1: 51.2, y0: V, y1: 18.2, crown: 21.0, cx: -15.5 };
export const THRONE = { x0: 23.8, z0: 42.8, x1: 33.2, z1: 61.2, y0: G, y1: 9.1, cx: 28.5, nave: 2.65, dais: 56.4, up: 0.9, west: 9.1, east: 10.9 };
export const VIEW = { x0: 23.8, z0: 42.8, x1: 33.2, z1: 61.2, y0: V, y1: 17.6, cx: 28.5, pit: { x1: 25.75, z0: 44.5, foot: 47.3, head: 50.9 } };
export const PASSAGE = { x0: -8.6, z0: 44.2, x1: -3.4, z1: 47.7, low: 5.5, y1: 16.0, foot: -4.2, head: -7.8 };      // between the palace and the west wing: two floors
export const BRIDGE = { x0: -21.4, z0: 22.4, x1: -18.6, z1: 25.6, y0: V, y1: 16.0, cx: -20, arch: 21.0 };
export const TOWER = { x: -20, z: 16, r: 4.05, core: 0.85, pitch: 13.24, y1: 40.6, door: 0.95 };
export const TURRET = { x: 26.4, z: 39.6, r: 2.75, core: 0.3, y1: 16.6, a: -50 * DEG };      // the stair turret; a: its door to the ward
const helix = (from, to, y0, y1) => ({ from, to, y0, y1 });      // degrees, clockwise seen from above
export const UPWARD = helix(115, 720, V, T), DOWNWARD = helix(320.6, 1260, 0, T), SIDE = helix(0, 785, 0, V);
export const DOORS = [[45, 'up'], [225, 'down']];      // from the head of the tower to the terrace, in degrees
export const POSTS = { x: [9.05, 10.95], z: 32.5, y: 0.9 };      // before the open front door: people pass between them, cars do not
export const DECK = 6.35;      // half the terrace, to the inner face of its battlements

// ---- the two curved stairs of the hall: the right one as points of its middle line [metres from the axis, z], the left one mirrored
export const STAIRS = (() => {
    const P = [[3.3, 41.3], [7.7, 42.9], [8.6, 48.4], [8.0, 54.7]], n = 44, L = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; L.push([0, 1].map(k => a * P[0][k] + b * P[1][k] + c * P[2][k] + d * P[3][k])); }
    const S = [0]; for (let i = 1; i <= n; i++) S.push(S[i - 1] + hyp(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { line: L, s: S, len: S[n], half: 1.45, steps: 45 };
})();
export const flare = t => { const e = Math.max(0, 1 - t / 0.16); return STAIRS.half + 0.5 * e * e; };      // half its width
// Where on it: { t: 0 at the foot to 1 at the head, side } or null.
const spot = { t: 0, side: 0 };
export function onStair(o, z, extra = 0) {
    if (o < 1 || o > 10.4 || z < 39 || z > 54.7) return null; const { line, s, len } = STAIRS; let best = 1e9, q = 0, side = 0;
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v, w = ((o - a[0]) * u + (z - a[1]) * v) / l, t = clamp(w, i === 1 ? -9 : 0, 1), d = (o - a[0] - t * u) ** 2 + (z - a[1] - t * v) ** 2; if (d < best) { best = d; q = s[i - 1] + t * (s[i] - s[i - 1]); side = u * (z - a[1]) - v * (o - a[0]); } }
    const t = q / len; if (t < 0 || t > 1 || best > (flare(t) + extra) ** 2) return null; spot.t = t; spot.side = Math.sign(side) * Math.sqrt(best); return spot;
}
// A place on the stair: t along it, e across it (-1 the inner edge, 1 the outer), as [metres from the axis, z, direction].
export function stairAt(t, e = 0) { const { line, s, len } = STAIRS, q = clamp(t, 0, 1) * len; let i = 1; while (i < line.length - 1 && s[i] < q) i++; const a = line[i - 1], b = line[i], w = (q - s[i - 1]) / (s[i] - s[i - 1]), at = k => { const p = line[Math.max(0, k - 1)], r = line[Math.min(line.length - 1, k + 1)], l = hyp(r[0] - p[0], r[1] - p[1]); return [(r[0] - p[0]) / l, (r[1] - p[1]) / l]; }, A = at(i - 1), B = at(i), u = A[0] + (B[0] - A[0]) * w, v = A[1] + (B[1] - A[1]) * w, l = hyp(u, v), n = [v / l, -u / l], d = e * flare(t); return [a[0] + (b[0] - a[0]) * w + n[0] * d, a[1] + (b[1] - a[1]) * w + n[1] * d, u / l, v / l, n[0], n[1]]; }

// The gallery: across the south of the hall and along its two sides as far as the doors. Its front bows towards the hall in the middle.
export const GALLERY = { z: 54.6, bow: 0.9, inner: 6.5, strip: 9.95, end: 44.0, thick: 0.55 };
export const front = o => o < GALLERY.inner ? GALLERY.z - GALLERY.bow * (1 - (o / GALLERY.inner) ** 2) : GALLERY.z;
export const inGallery = (o, z) => z >= front(o) || o >= GALLERY.strip && z >= GALLERY.end;

// ---- floors. Every level at a place: [top, underside] pairs into `out`; the number of them. Heights above HIGH.
const turn = a => (a % 360 + 360) % 360, HEADROOM = 2.1, wind = (h, a, out, n, thick) => { for (let q = a; q <= h.to; q += 360) if (q >= h.from) { const y = h.y0 + (q - h.from) / (h.to - h.from) * (h.y1 - h.y0); out[n++] = y; out[n++] = h.y0 === 0 && y - thick < HEADROOM ? DEEP : y - thick; } return n; };
// Where one can stand under the first turn of a winding stair; what is before that is closed off (degrees).
export const closet = (h, thick) => h.from + (HEADROOM + thick) / (h.y1 - h.y0) * (h.to - h.from);
const slope = (v, a, b) => clamp((v - a) / (b - a), 0, 1), DEEP = -60;
export function levels(x, z, out) {
    let n = 0; const put = (y, under = DEEP) => { out[n++] = y; out[n++] = under; };
    if (x > -26.9 && x < -13.1 && z > 9.1 && z < 22.9) {      // the great tower
        const dx = x - TOWER.x, dz = z - TOWER.z, r = hyp(dx, dz), a = turn(Math.atan2(dz, dx) / DEG); if (z > 22 || x > -26 && x < -14 && z > 10) put(0);      // elsewhere the terrace hangs over the court and the crag
        if (r < TOWER.r + 0.02) { if (a >= 65 && a <= 115) put(V, V - 0.4); n = wind(UPWARD, a, out, n, 0.4); n = wind(DOWNWARD, a, out, n, 0.4); if (a <= 90 || a >= 180 && a <= 270) put(T, T - 0.35); }
        else { if (Math.abs(dx) < 1.45 && dz > 0) put(V, V - 0.4); put(T, 16); } return n;
    }
    if (x > -22 && x < -18 && z >= 22.9 && z <= 26) { put(0); put(V, V - 0.45); return n; }      // under the bridge and on it
    if (x >= -22 && x <= -9 && z >= 26 && z <= 52) { put(G + BANQUET.up * Math.ceil(3 * slope(-z, -BANQUET.stage - 0.9, -BANQUET.stage) - 1e-6) / 3); put(V, BANQUET.y1); return n; }
    if (x > -9 && x < -3 && z > 43.4 && z < 48.5) { put(G); put(U + (V - U) * slope(-x, -PASSAGE.foot, -PASSAGE.head), PASSAGE.low); return n; }
    if (x > 23 && x <= 34 && z >= 42.4 && z <= 62) {
        put(G + THRONE.up * slope(z, THRONE.dais, THRONE.dais + 1.6)); const P = VIEW.pit; if (x < P.x1 && z > P.z0 && z < P.head) put(U + (V - U) * slope(z, P.foot, P.head), 9.5); else if (x < 23.8) put(U, 9.5); else put(V, 11.9); return n;
    }
    if (x >= -3 && x <= 23 && z >= 34 && z <= 65) {
        put(G); const o = Math.abs(x - HALL.cx); if (inGallery(o, z)) put(U, U - GALLERY.thick); else { const q = onStair(o, z); if (q) { const y = G + (U - G) * q.t; put(y, Math.max(G, y - 0.6)); } } return n;
    }
    { const dx = x - TURRET.x, dz = z - TURRET.z, r = hyp(dx, dz); if (r < 3.3) { const a = turn(Math.atan2(dz, dx) / DEG); put(0); if (r < TURRET.r + 0.05 || Math.abs(dx) < 0.85 && dz > 0) { if (a >= 65 && a <= 115) put(V, V - 0.35); if (r < TURRET.r + 0.05) n = wind(SIDE, a, out, n, 0.3); } return n; } }
    return 0;
}
// The floor under a body whose middle is at y (1.22 above its feet), heights in the world; null: not in here.
const list = new Float64Array(24), grounded = n => { for (let i = 1; i < n; i += 2) if (list[i] === DEEP) return true; return false; };
export function floorAt(X, Z, y = NaN) {
    const x = X - OX, z = Z - OZ; if (x < -27 || x > 34.1 || z < 9 || z > 65.1) return null; const n = levels(x, z, list); if (!n) return null; const top = y === y ? y - OY - 0.66 : -1e9; let best = -1e9, low = 1e9;
    for (let i = 0; i < n; i += 2) { const v = list[i]; if (v < low) low = v; if (v <= top && v > best) best = v; } if (best < -1e8 && !grounded(n)) return null; return OY + (best > -1e8 ? best : low);
}

// ---- openings. Doors [room side ...] are what the walls leave free: axis 'x': through a wall that faces east or west. a, b: along the wall; w0, w1: the thickness it cuts.
// cells: what it joins, the west or north side first ('' = outside). Heights above HIGH; the arch above belongs to the opening.
export const GATES = [
    { id: 'front', axis: 'z', a: 8.4, b: 11.6, w0: 33.2, w1: 34.8, y0: G, y1: 6.3, cells: ['', 'hall'] },
    { id: 'west', axis: 'x', a: DOOR - 1.2, b: DOOR + 1.2, w0: -3.4, w1: -2.2, y0: G, y1: 5.0, cells: ['passage', 'hall'] },
    { id: 'banquet', axis: 'x', a: DOOR - 1.2, b: DOOR + 1.2, w0: -9.8, w1: -8.6, y0: G, y1: 5.0, cells: ['banquet', 'passage'] },
    { id: 'throne', axis: 'x', a: DOOR - 1.1, b: DOOR + 1.1, w0: 22.2, w1: 23.8, y0: G, y1: 5.0, cells: ['hall', 'throne'] },
    { id: 'west up', axis: 'x', a: DOOR - 1.0, b: DOOR + 1.0, w0: -3.4, w1: -2.2, y0: U, y1: 13.4, cells: ['steps', 'hall'] },
    { id: 'library', axis: 'x', a: DOOR - 1.0, b: DOOR + 1.0, w0: -9.8, w1: -8.6, y0: V, y1: 15.7, cells: ['library', 'steps'] },
    { id: 'view', axis: 'x', a: DOOR - 1.0, b: DOOR + 1.0, w0: 22.2, w1: 23.8, y0: U, y1: 13.4, cells: ['hall', 'view'] },
    { id: 'bridge', axis: 'z', a: -20.95, b: -19.05, w0: 25.6, w1: 26.8, y0: V, y1: 15.6, cells: ['bridge', 'library'] },
    { id: 'tower', axis: 'z', a: -20.95, b: -19.05, w0: 19.6, w1: 22.4, y0: V, y1: 15.6, cells: ['tower', 'bridge'] },
    { id: 'wall', axis: 'z', a: -21, b: -19, w0: 19.6, w1: 23.4, y0: 0, y1: 3.5, cells: ['tower', ''] },
    { id: 'turret', axis: 'z', a: 25.55, b: 27.25, w0: 41.9, w1: 42.8, y0: V, y1: 15.1, cells: ['turret', 'view'] }
];
// Doors in round walls: middle of the tower, way it faces (degrees), half width, from and to which radius.
export const ROUND_GATES = [
    { id: 'terrace up', c: TOWER, a: 45, half: 0.75, r0: 3.6, r1: 5.3, y0: T, y1: T + 2.75, cells: ['tower', ''] },
    { id: 'terrace down', c: TOWER, a: 225, half: 0.75, r0: 3.6, r1: 5.3, y0: T, y1: T + 2.75, cells: ['tower', ''] },
    { id: 'ward', c: TURRET, a: -50, half: 0.7, r0: 2.3, r1: 4.1, y0: 0, y1: 2.7, cells: ['turret', ''] }
];

// ---- windows, where the outside has them (../castle.js): [side, place along the wall (x or z), sill, width, height to the crown]
const rows = (side, at, ...R) => R.flatMap(([y, w, h]) => at.map(s => ({ side, s, y, w, h })));
export const WINDOWS = {
    hall: [...rows('N', [0.8, 5.1, 14.9, 19.2], [2.6, 1.7, 3.7]), ...rows('N', [0.8, 5.1, 10, 14.9, 19.2], [10.6, 1.9, 4.6]), ...rows('S', [0.8, 5.1, 10, 14.9], [2.6, 1.7, 3.7], [10.4, 2.3, 5.0]), ...rows('W', [37.4, 41.57, 49.9, 54.07, 58.23], [2.6, 1.6, 3.6], [10.6, 1.7, 4.4]), ...rows('E', [36.6], [2.6, 1.6, 3.6], [10.6, 1.7, 4.4])],
    banquet: [...rows('W', [28.6, 32.07, 35.53, 39, 42.47, 45.93, 49.4], [2.0, 1.35, 3.0], [7.6, 1.35, 3.2]), ...rows('E', [28.6, 32.07, 35.53, 39, 42.47, 49.4], [2.0, 1.35, 3.0], [7.6, 1.35, 3.2]), ...rows('S', [-19.2, -15.5, -11.8], [2.0, 1.45, 3.1], [7.6, 1.45, 3.3])],
    library: [...rows('W', [28.6, 32.07, 35.53, 39, 42.47, 45.93, 49.4], [13.6, 1.2, 2.9]), ...rows('E', [28.6, 32.07, 35.53, 39, 42.47, 49.4], [13.6, 1.2, 2.9]), ...rows('S', [-19.2, -15.5, -11.8], [13.6, 1.35, 3.0]), ...rows('N', [-15.5, -11.8], [13.6, 1.35, 3.0])],
    throne: [...rows('E', [44.6, 48.3, 55.7], [2.0, 1.4, 3.0], [7.4, 1.4, 3.2]), ...rows('N', [31.4], [2.0, 1.4, 3.0])],
    // The outside of the window gallery has wider windows with the halls open than without (../castle.js): the view is what the room is for.
    view: [...rows('E', [44.6, 48.3, 55.7, 59.4], [12.65, 2.0, 4.2]), ...rows('S', [24.95, 28.1, 31.4], [12.65, 1.7, 4.2]), ...rows('N', [31.4], [12.65, 1.7, 4.2])],
    steps: [...rows('N', [-6], [12.9, 1.3, 2.4]), ...rows('S', [-6], [12.9, 1.3, 2.4])], passage: [...rows('N', [-6], [2.2, 1.5, 2.6]), ...rows('S', [-6], [2.2, 1.5, 2.6])],
    bridge: [...rows('W', [24], [13.2, 1.1, 2.2]), ...rows('E', [24], [13.2, 1.1, 2.2])]
};
export const ROOMS = { hall: HALL, banquet: BANQUET, library: LIBRARY, throne: THRONE, view: VIEW, passage: { ...PASSAGE, y0: G, y1: PASSAGE.low - 0.5 }, steps: { ...PASSAGE, y0: U, y1: PASSAGE.y1 }, bridge: BRIDGE, tower: TOWER, turret: TURRET };
export const CELLS = Object.keys(ROOMS);

// ---- air: where the middle of a ball of radius m can be (view.js: the camera; index.js: the last resort that keeps a person inside).
const OUT = [[-3, 34, 23, 65, 55], [-22, 26, -9, 52, 31], [23, 42, 34, 62, 27.5], [-9, 43.5, -3, 48.4, 18.4], [-22, 22, -18, 26, 17.4, 9.2], [-26, 10, -14, 22, T]];
export function ceiling(id, x, z) {
    if (id === 'throne') { const d = Math.abs(x - THRONE.cx); return d < THRONE.nave ? THRONE.y1 + Math.sqrt(THRONE.nave ** 2 - d * d) : x < THRONE.cx ? THRONE.west : THRONE.east; }
    if (id === 'library') { const d = clamp((x - LIBRARY.cx) / 5.7, -1, 1); return LIBRARY.y1 + (LIBRARY.crown - LIBRARY.y1) * Math.sqrt(1 - d * d); }
    return ROOMS[id].y1;
}
const within = (R, x, z, m) => x > R.x0 + m && x < R.x1 - m && z > R.z0 + m && z < R.z1 - m;
// Which room a place is in (its box, without its doors), '' outside.
export function cellAt(x, y, z) {
    if (hyp(x - TOWER.x, z - TOWER.z) < TOWER.r + 0.2 && y > -0.5 && y < TOWER.y1) return 'tower'; if (hyp(x - TURRET.x, z - TURRET.z) < TURRET.r + 0.2 && y > -0.5 && y < TURRET.y1) return 'turret';
    if (within(VIEW, x, z, -0.1) && (y > V - 0.2 && y < VIEW.y1 + 0.2 || x < VIEW.pit.x1 && z > VIEW.pit.z0 - 0.1 && z < VIEW.pit.head && y > U - 0.2)) return y < VIEW.y1 + 0.2 ? 'view' : '';
    for (const id of ['hall', 'banquet', 'library', 'throne', 'passage', 'steps', 'bridge']) { const R = ROOMS[id]; if (y > R.y0 - 0.2 && y < ceiling(id, x, z) + 0.2 && within(R, x, z, -0.1)) return id; }
    for (const g of GATES) { const a = g.axis === 'x' ? z : x, w = g.axis === 'x' ? x : z; if (a > g.a - 0.1 && a < g.b + 0.1 && w >= g.w0 && w <= g.w1 && y > g.y0 - 0.2 && y < g.y1 + 0.1) { const mid = (g.w0 + g.w1) / 2, near = g.cells[w > mid ? 1 : 0]; return near; } }
    for (const g of ROUND_GATES) if (inRound(g, x, y, z, 0)) return hyp(x - g.c.x, z - g.c.z) < (g.r0 + g.r1) / 2 ? g.cells[0] : ''; return '';
}
function inRound(g, x, y, z, m) { const a = g.a * DEG, u = (x - g.c.x) * Math.cos(a) + (z - g.c.z) * Math.sin(a), v = -(x - g.c.x) * Math.sin(a) + (z - g.c.z) * Math.cos(a); return u > g.r0 && u < g.r1 && Math.abs(v) < g.half - m && y > g.y0 && y < g.y1 - m; }
const near = new Float64Array(24);
export function air(x, y, z, m, floors = true) {
    let ok = false;
    // The rooms, each less m at its walls and its ceiling; the doors reach into them on both sides.
    for (const id of ['hall', 'banquet', 'throne', 'library', 'view', 'passage', 'steps', 'bridge']) { const R = ROOMS[id]; if (within(R, x, z, m) && y > R.y0 - (id === 'view' ? 3 : 0.4) && y < ceiling(id, x, z) - m) { ok = id !== 'throne' || y < 9.2 - m || Math.abs(x - THRONE.cx) < THRONE.nave - m || x > THRONE.cx + THRONE.nave; if (id === 'view' && y < V && !(x < VIEW.pit.x1 && z > VIEW.pit.z0 + m && z < VIEW.pit.head)) ok = false; if (ok) break; } }
    if (!ok) { const r = hyp(x - TOWER.x, z - TOWER.z); if (r < TOWER.r - m && r > TOWER.core + m && y > -0.3 && y < TOWER.y1 - m) ok = true; }
    if (!ok) { const r = hyp(x - TURRET.x, z - TURRET.z); if (r < TURRET.r - m && r > TURRET.core + Math.min(m, 0.2) && y > -0.3 && y < TURRET.y1 - m) ok = true; }
    if (!ok) for (const g of GATES) { const a = g.axis === 'x' ? z : x, w = g.axis === 'x' ? x : z; if (a > g.a + m && a < g.b - m && w > g.w0 - m - 0.1 && w < g.w1 + m + 0.1 && y > g.y0 - 0.4 && y < g.y1 - m) { ok = true; break; } }
    if (!ok) for (const g of ROUND_GATES) if (inRound(g, x, y, z, m)) { ok = true; break; }
    if (!ok) {      // out of doors
        ok = y > -4; for (const [x0, z0, x1, z1, top, under = -9] of OUT) if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m && y < top + m && y > under - m) { ok = false; break; }
        if (ok) { const r = hyp(x - TOWER.x, z - TOWER.z); if (r < 4.95 + m && y > T - 1 || hyp(x - TURRET.x, z - TURRET.z) < 3.25 + m) ok = false; }
    }
    if (!ok || !floors) return ok; if (!open(x, y, z, m)) return false;
    // Beside a stair or the edge of a gallery the ball must clear the edge as well.
    if (m > 0.15 && (x > -2.4 && x < 27 && z > 37 && y < V + 2 || x < -14 && z < 22)) { const e = m * 0.7; return open(x - e, y, z, 0.06) && open(x + e, y, z, 0.06) && open(x, y, z - e, 0.06) && open(x, y, z + e, 0.06); } return true;
}
const open = (x, y, z, m) => { const n = levels(x, z, near); for (let i = 0; i < n; i += 2) if (y < near[i] + m * 0.8 && y > near[i + 1] - m) return false; return true; };

// ---- what stops a person: upright boxes [x, z, half length, half thickness, yaw, foot, top, kind] as in ../walls.js but above HIGH and in the
// axes of the castle. kind 0: walls (the camera knows them from air()), 1: columns and furniture, 2: railings.
export function solids() {
    const out = [], box = (x0, z0, x1, z1, y0, y1, kind = 0) => out.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1, kind]), bar = (a, b, half, y0, y1, kind, more = 0) => { const u = b[0] - a[0], v = b[1] - a[1]; out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, hyp(u, v) / 2 + more, half, -Math.atan2(v, u), y0, y1, kind]); };
    // Walls of a building with rooms in it: its shell between the inner and the outer face, less the gates.
    const wall = (axis, w0, w1, a0, a1, y0, y1, ids) => {
        const cuts = GATES.filter(g => ids.includes(g.id)).sort((p, q) => p.a - q.a), put = (a, b, y, t) => { if (b - a > 0.01 && t - y > 0.01) axis === 'x' ? box(w0, a, w1, b, y, t) : box(a, w0, b, w1, y, t); }; let from = a0;
        const spans = []; for (const g of cuts) { const s = spans.find(s => s.a < g.b && g.a < s.b); if (s) { s.a = Math.min(s.a, g.a); s.b = Math.max(s.b, g.b); s.g.push(g); } else spans.push({ a: g.a, b: g.b, g: [g] }); }
        for (const s of spans) { put(from, s.a, y0, y1); let y = y0; for (const g of s.g.sort((p, q) => p.y0 - q.y0)) { put(s.a, s.b, y, g.y0 - 0.05); y = g.y1; } put(s.a, s.b, y, y1); for (const g of s.g) { if (g.a > s.a + 0.01) put(s.a, g.a, g.y0 - 0.05, g.y1); if (g.b < s.b - 0.01) put(g.b, s.b, g.y0 - 0.05, g.y1); } from = s.b; } put(from, a1, y0, y1);
    };
    const H = HALL, B = BANQUET, E = THRONE, P = PASSAGE;
    wall('z', 33.4, H.z0, -3.6, 23.6, -2, 40, ['front']); wall('z', H.z1, 65.9, -3.6, 23.6, -2, 40, []); wall('x', -3.4, H.x0, 34, 65, -2, 40, ['west', 'west up']); wall('x', H.x1, E.x0, 34, 65, -2, 40, ['throne', 'view']); box(23.6, 34, 23.8, 42, -2, 40);
    wall('x', -22.35, B.x0, 25.6, 52.4, -2, 24, []); wall('x', B.x1, -8.6, 25.6, 52.4, -2, 24, ['banquet', 'library']); wall('z', 25.6, B.z0, -22.35, -8.65, -2, 24, ['bridge']); wall('z', B.z1, 52.35, -22.35, -8.65, -2, 24, []);
    wall('x', E.x1, 34.35, 41.7, 62.35, -2, 22, []); wall('z', 41.7, E.z0, 23.6, 34.35, -2, 22, ['turret']); wall('z', E.z1, 62.35, 23.6, 34.35, -2, 22, []);
    for (const [z0, z1] of [[43.3, P.z0], [P.z1, 48.6]]) box(P.x0, z0, P.x1, z1, -2, 18.4); for (const [x0, x1] of [[-22.1, BRIDGE.x0], [BRIDGE.x1, -17.9]]) box(x0, 22, x1, 25.8, V - 0.5, 17.4);
    // Round walls: a ring of boxes with gaps at the doors; the spindle in the middle.
    const ring = (c, r, thick, y0, y1, gaps, n = 20) => { const k = DEG * 360 / n; for (let i = 0; i < n; i++) { const a = (i + 0.5) * k, x = c.x + (r + thick / 2) * Math.cos(a), z = c.z + (r + thick / 2) * Math.sin(a), half = (r + thick) * Math.tan(k / 2) + 0.02, cut = gaps.filter(g => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) < k / 2 + Math.asin(g.half / r)); const put = (y, t) => { if (t - y > 0.02) out.push([x, z, half, thick / 2, PI / 2 - a, y, t, 0]); }; let y = y0; for (const g of cut.sort((p, q) => p.y0 - q.y0)) { put(y, g.y0 - 0.05); y = Math.max(y, g.y1); const m = (r + thick / 2) * Math.tan(Math.atan2(Math.sin(g.a - a), Math.cos(g.a - a))); for (const [s0, s1] of [[-half, m - g.half - 0.03], [m + g.half + 0.03, half]]) if (s1 - s0 > 0.03) { const o = (s0 + s1) / 2; out.push([x - Math.sin(a) * o, z + Math.cos(a) * o, (s1 - s0) / 2, thick / 2, PI / 2 - a, g.y0 - 0.05, g.y1, 0]); } } put(y, y1); } };
    ring(TOWER, TOWER.r, 0.5, -1, T - 0.4, [{ a: PI / 2, half: 1.0, y0: V, y1: 15.6 }, { a: PI / 2, half: 1.0, y0: 0, y1: 3.5 }]); ring(TOWER, TOWER.r, 0.9, T - 0.4, 42, [...ROUND_GATES.slice(0, 2).map(g => ({ a: g.a * DEG, half: g.half, y0: g.y0, y1: g.y1 }))]);
    for (const s of [-1, 1]) { box(-20 + (s < 0 ? -2.3 : 1.0), 19.2, -20 + (s < 0 ? -1.0 : 2.3), 22.75, -1, 3.5); box(-20 + (s < 0 ? -2.3 : 0.95), 19.2, -20 + (s < 0 ? -0.95 : 2.3), 22.4, V - 0.5, 15.6); }
    // The great tower outside of its stair: three sides whole, the south with its two doors.
    box(-26.75, 9.25, -24.4, 22.75, -8, T - 0.2); box(-15.6, 9.25, -13.25, 22.75, -8, T - 0.2); box(-24.4, 9.25, -15.6, 11.6, -8, T - 0.2); box(-24.4, 20.4, -22.1, 22.75, -8, T - 0.2); box(-17.9, 20.4, -15.6, 22.75, -8, T - 0.2); box(-22.1, 20.4, -17.9, 22.75, 3.5, V - 0.5); box(-22.1, 20.4, -17.9, 22.4, 15.6, T - 0.2);
    for (const g of ROUND_GATES) { const a = g.a * DEG, c = Math.cos(a), s = Math.sin(a), r0 = g.c === TOWER ? 3.95 : 2.7, r1 = g.c === TOWER ? 4.95 : 3.4; for (const e of [-1, 1]) { const o = e * (g.half + 0.2), r = (r0 + r1) / 2; out.push([g.c.x + c * r - s * o, g.c.z + s * r + c * o, (r1 - r0) / 2, 0.2, -a, g.y0 - 0.3, g.y1, 0]); } }
    const spindle = (c, r, y) => { for (const a of [0, PI / 4]) out.push([c.x, c.z, r * 0.924, r * 0.924, a, -1, y, 0]); }; spindle(TOWER, TOWER.core, 41); spindle(TURRET, TURRET.core, 17);
    ring(TURRET, TURRET.r, 0.5, -1, 18, [{ a: TURRET.a, half: 0.8, y0: 0, y1: 2.7 }, { a: PI / 2, half: 0.95, y0: V, y1: 15.1 }], 18);
    for (const [c, h, k] of [[TOWER, DOWNWARD, 0.4], [TURRET, SIDE, 0.3]]) { const a = closet(h, k) * DEG; bar([c.x + 0.4 * Math.cos(a), c.z + 0.4 * Math.sin(a)], [c.x + (c.r + 0.1) * Math.cos(a), c.z + (c.r + 0.1) * Math.sin(a)], 0.06, -0.5, HEADROOM, 0); }      // under the first steps
    // The rest of what the closed buildings were (../walls.js): the turret above, the battlements of the terrace with its corner turrets, the porch.
    const deck = DECK + 0.25; for (const [a, b] of [[[-deck, -deck], [deck, -deck]], [[deck, -deck], [deck, deck]], [[deck, deck], [-deck, deck]], [[-deck, deck], [-deck, -deck]]]) bar([a[0] + TOWER.x, a[1] + TOWER.z], [b[0] + TOWER.x, b[1] + TOWER.z], 0.3, T - 1, T + 2.6, 2, 0.3); for (const u of [-6.55, 6.55]) for (const v of [-6.55, 6.55]) for (const a of [0, PI / 4]) out.push([TOWER.x + u, TOWER.z + v, 1.15, 1.15, a, T - 2, T + 4, 1]);
    for (const s of [-1, 1]) box(10 + s * 2.95 - 0.5, 32.05, 10 + s * 2.95 + 0.5, 34, 0, 9, 1);
    for (const x of POSTS.x) box(x - 0.18, POSTS.z - 0.18, x + 0.18, POSTS.z + 0.18, -0.5, POSTS.y + 1.15, 1);
    // Railings where a floor ends over a stair or a lower one.
    const rail = (a, b, y, kind = 2) => bar(a, b, 0.07, y - 0.3, y + 1.6, kind), spoke = (c, r0, r1, a, y) => rail([c.x + r0 * Math.cos(a * DEG), c.z + r0 * Math.sin(a * DEG)], [c.x + r1 * Math.cos(a * DEG), c.z + r1 * Math.sin(a * DEG)], y);
    for (const a of [90, 270]) spoke(TOWER, 0.8, 4.1, a, T); spoke(TOWER, 0.8, 4.1, 65, V); { const t = VIEW.pit; rail([t.x1 + 0.05, t.z0 - 0.05], [t.x1 + 0.05, t.head], V); rail([23.8, t.z0 - 0.05], [t.x1 + 0.05, t.z0 - 0.05], V); box(t.x1, t.z0 - 0.2, t.x1 + 0.12, t.head, U - 0.4, V, 0); box(23.8, t.z0 - 0.15, t.x1, t.z0, U - 0.4, V, 0); }
    for (const s of [-1, 1]) {
        const X = o => H.cx + s * o; rail([X(GALLERY.strip), GALLERY.z + 0.05], [X(GALLERY.strip), GALLERY.end], U); rail([X(GALLERY.strip), GALLERY.end], [X(12.2), GALLERY.end], U);
        for (let i = 0; i < 6; i++) { const a = 6.55 * i / 6, b = 6.55 * (i + 1) / 6; rail([X(a), front(Math.min(a, 6.49))], [X(b), front(b)], U); }
        // The curved stairs: a railing on both edges, and below the body of the stair as far as one cannot walk under it.
        const n = 18; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = G + (U - G) * t0, low = (U - G) * t1 - 0.6; for (const e of [-1, 1]) { const p = stairAt(t0, e * 1.04), q = stairAt(t1, e * 1.04); bar([X(p[0]), p[1]], [X(q[0]), q[1]], 0.08, y - 0.7, y + 0.5 + 1.55, 2, 0.03); } if (low < 2.3) { const p = stairAt(t0), q = stairAt(t1); bar([X(p[0]), p[1]], [X(q[0]), q[1]], flare(t0) * 1.02, G - 0.5, Math.max(G, y - 0.45), 1, 0.05); } }
        { const p = stairAt(0, -1.1), q = stairAt(0, 1.1); for (const e of [p, q]) box(X(e[0]) - 0.28, e[1] - 0.28, X(e[0]) + 0.28, e[1] + 0.28, G, G + 1.7, 2); }
        for (const o of [2.7, 6.3]) box(X(o) - 0.36, 55.0 - 0.36, X(o) + 0.36, 55.0 + 0.36, G, U - 0.4, 1);      // under the gallery
        // The leaves of the front door stand open against the wall.
        { const a = X(1.62), b = X(3.2); box(Math.min(a, b), H.z0, Math.max(a, b), H.z0 + 0.14, G, 6, 1); }
    }
    for (const f of FURNITURE()) out.push(f); return out;
}
// Large things in the rooms: [x, z, half length, half thickness, yaw, foot, top, 1].
export const ARCADE = [44.2, 47.7, 50.1, 52.5, 54.9, 57.3];      // z of the columns of the throne room
export const TABLE = { x: -15.5, z0: 34.0, z1: 47.2, half: 0.95, chairs: 1.42 }, ROUND = { x: 10, z: 39.2, r: 0.95, star: 3.4 };
// What stands about: [kind, x, z, yaw, foot, more], looking south at yaw 0. sizes: half its width and depth, height.
const S = PI, E = PI / 2, W = -PI / 2, SIZE = { console: [0.78, 0.25, 1.4], chair: [0.37, 0.34, 1.1], bust: [0.27, 0.27, 1.7], bench: [0.86, 0.27, 0.62], sofa: [1.05, 0.40, 1.1], torch: [0.15, 0.15, 1.8], shelf: [0.88, 0.23, 5.1], globe: [0.42, 0.42, 1.2], desk: [1.6, 0.62, 0.85], scope: [0.3, 0.3, 1.5], chest: [0.55, 0.36, 0.75], flowers: [0.24, 0.24, 1.7], lectern: [0.32, 0.28, 1.2], fire: [0, 0, 0] };
export const SET = {
    hall: [['console', 21.93, 41.6, W], ['chair', 21.72, 40.1, W], ['chair', 21.72, 43.0, W], ['console', 21.93, 50.1, W], ['bust', 21.75, 52.0, W], ['bust', 21.75, 56.15, W], ['console', 21.93, 58.2, W], ['bust', 21.75, 48.2, W], ['bust', -1.75, 39.5, E], ['bust', -1.75, 43.7, E], ['bust', -1.75, 48.2, E], ['bust', -1.75, 52.0, E], ['bust', -1.75, 56.15, E], ['bench', -1.75, 49.95, E], ['bench', -1.75, 54.07, E], ['bench', -1.75, 58.23, E], ['console', 2.95, 35.07, 0], ['console', 17.05, 35.07, 0], ['chair', 7.0, 35.35, 0], ['chair', 13.0, 35.35, 0], ['flowers', 7.55, 63.75, S], ['flowers', 12.45, 63.75, S], ['console', 19.2, 63.93, S], ['chair', 2.95, 63.6, S], ['chair', 17.05, 63.6, S]].map(q => [...q, G]).concat([['chair', -1.7, 60.3, E, U], ['chair', 21.7, 60.3, W, U], ['console', 21.93, 57.6, W, U], ['bust', 7.55, 63.75, S, U], ['bust', 12.45, 63.75, S, U]]),
    banquet: [['console', -10.07, 40.73, W, G], ['console', -20.93, 40.73, E, G], ['chair', -20.7, 50.6, E, G], ['torch', -20.6, 32.7, 0, G], ['torch', -10.4, 32.7, 0, G]],
    throne: [...[46.0, 48.9, 51.3, 53.7].flatMap(z => (z === 46.0 ? [1] : [-1, 1]).map(s => ['torch', 28.5 + s * 2.62, z, 0, G])), ['torch', 26.0, 58.9, 0, G + 0.9], ['torch', 31.0, 58.9, 0, G + 0.9], ['bust', 24.25, 51.6, E, G], ['bust', 24.25, 55.0, E, G], ['bench', 32.85, 52.0, W, G], ['chair', 32.7, 60.3, W, G + 0.9], ['chair', 24.3, 60.3, E, G + 0.9]],
    view: [['sofa', 28.7, 48.4, E, V], ['sofa', 28.7, 56.6, E, V], ['scope', 32.0, 52.1, E, V], ['bust', 24.25, 53.6, E, V], ['console', 24.07, 56.4, E, V], ['bust', 24.25, 59.2, E, V], ['flowers', 32.7, 42.3 + 1.0, 0, V]],
    library: [...[30.33, 33.8, 37.27, 40.73, 47.67].flatMap(z => [['shelf', -20.96, z, E, V], ['shelf', -10.04, z, W, V]]), ['shelf', -20.96, 44.2, E, V], ['desk', -15.5, 37.3, E, V], ['desk', -15.5, 44.6, E, V], ['globe', -15.5, 41.0, 0, V], ['chair', -16.75, 37.9, E, V], ['chair', -14.25, 36.7, W, V], ['chair', -16.75, 44.0, E, V], ['chair', -14.25, 45.2, W, V], ['chest', -15.5, 50.1, S, V], ['chair', -18.2, 49.9, S, V], ['chair', -12.7, 49.9, S, V], ['lectern', -13.6, 27.6, 0, V], ['bust', -17.7, 27.2, 0, V]],
    terrace: [['chest', -14.75, 11.6, 0, T]]
};
export const CHESTS = [SET.terrace[0], SET.library.find(q => q[0] === 'chest')];
export function FURNITURE() {
    const out = [], put = (x, z, a, b, yaw, y, h) => out.push([x, z, a, b, yaw, y, y + h, 1]);
    for (const a of [0, PI / 4]) put(ROUND.x, ROUND.z, 0.9, 0.9, a, G, 1.0);      // the round table
    for (const s of [-1, 1]) for (const z of ARCADE) put(THRONE.cx + s * (THRONE.nave + 0.12), z, 0.27, 0.27, 0, G, 8);
    put(THRONE.cx, 60.0, 0.75, 0.6, 0, G + THRONE.up, 2.4); put(TABLE.x, (TABLE.z0 + TABLE.z1) / 2, 1.72, (TABLE.z1 - TABLE.z0) / 2 + 0.75, 0, G, 1.0);
    for (const o of [-4.2, -1.4, 1.4, 4.2]) put(BANQUET.cx + o, 31.45, 0.2, 0.2, 0, G, 8);
    for (const k in SET) for (const [kind, x, z, yaw, y] of SET[k]) { const [a, b, h] = SIZE[kind]; put(x, z, a, b, yaw, y, h); }
    return out;
}
// ---- light: the lustres of a room [x, lowest point, z, radius], its smaller lamps [x, y, z, strength], how its walls look in a mirror:
// rows of windows [foot, crown, foot, crown] above the floor, bays [a window, the next one] of the walls that face east or west, north or south.
export const LUSTRES = {
    hall: [[10, 8.7, 44.6, 2.35], [1.0, 11.0, 39.4, 1.15], [19.0, 11.0, 39.4, 1.15], [3.2, 12.6, 59.4, 1.1], [16.8, 12.6, 59.4, 1.1]], banquet: [[-15.5, 5.6, 35.5, 1.35], [-15.5, 5.6, 40.7, 1.35], [-15.5, 5.6, 45.9, 1.35]], throne: [[28.5, 6.3, 48.9, 1.3], [28.5, 6.3, 54.0, 1.3]],
    view: [[30.0, 14.9, 51.8, 1.05]], library: [[-15.5, 16.6, 33.6, 1.05], [-15.5, 16.6, 44.4, 1.05]], passage: [[-6, 4.15, 45.95, 0.42]], steps: [[-6, 13.7, 45.95, 0.5]], bridge: [[-20, 14.75, 24, 0.4]], tower: [], turret: []
};
const spiral = (c, h, r, step, from) => { const o = []; for (let a = h.from + from; a < h.to; a += step) o.push([c.x + r * Math.cos(a * DEG), h.y0 + (h.y1 - h.y0) * (a - h.from) / (h.to - h.from) + 2.0, c.z + r * Math.sin(a * DEG), a]); return o; };
export const TOWER_LAMPS = [...spiral(TOWER, UPWARD, TOWER.r - 0.12, 100, 50), ...spiral(TOWER, DOWNWARD, TOWER.r - 0.12, 100, 100)], TURRET_LAMPS = spiral(TURRET, SIDE, TURRET.r - 0.12, 130, 170);
export const MIRROR = { hall: [[1.7, 5.4, 9.7, 14.1], [49.9, 4.15, 0.8, 4.4]], banquet: [[1.1, 4.1, 6.7, 9.9], [28.6, 3.467, -19.2, 3.7]], throne: [[1.1, 4.1, 6.5, 9.7], [44.6, 3.7, 31.4, 9]], view: [[0.35, 4.55, 9, 9], [44.6, 3.7, 24.95, 3.2]], library: [[1.3, 4.2, 9, 9], [28.6, 3.467, -19.2, 3.7]], passage: [[1.3, 3.9, 9, 9], [30, 60, -6, 9]], steps: [[3.0, 5.4, 9, 9], [30, 60, -6, 9]], bridge: [[0.9, 3.1, 9, 9], [24, 9, 30, 60]], tower: [[90, 91, 90, 91], [0, 60, 0, 60]], turret: [[90, 91, 90, 91], [0, 60, 0, 60]] };

// ---- holes for ../castle.js: what of the outside goes where one walks through [x0, y0, z0, x1, y1, z1], above HIGH.
export const HOLES = [
    [8.4, G, 33.2, 11.6, 6.3, 35], [-3.9, G, PASSAGE.z0, -2.3, 5.4, PASSAGE.z1], [-9.7, G, PASSAGE.z0, -8.1, 5.4, PASSAGE.z1], [-3.9, U - 0.05, PASSAGE.z0, -2.3, 16, PASSAGE.z1], [-9.7, U - 0.05, PASSAGE.z0, -8.1, 16, PASSAGE.z1],
    [22.3, G, DOOR - 1.4, 24, 5.4, DOOR + 1.4], [22.3, U, DOOR - 1.4, 24, 13.8, DOOR + 1.4], [-21.4, V, 24.9, -18.6, 16, 26.8], [-21.4, V, 21, -18.6, 16, 23.2], [-21, 0, 21, -19, 3.5, 23.2], [25.4, V, 41.3, 27.4, 15.3, 43]
];
export const ROUND_HOLES = ROUND_GATES.map(g => ({ x: g.c.x, z: g.c.z, a: g.a * DEG, half: g.half, r0: g.r0, r1: g.r1 + 0.4, y0: g.y0, y1: g.y1 }));

export const NAMES = { hall: ['Grand Hall', '宮廷大廳'], banquet: ['Banquet Hall', '宴會廳'], throne: ['Throne Room', '王座廳'], view: ['Window Gallery', '觀景畫廊'], library: ['Library', '圖書室'], tower: ['Great Tower', '主塔'], turret: ['Stair Turret', '側梯'], terrace: ['Tower Terrace', '塔頂露台'], wall: ['Wall Walk', '城牆走道'], passage: ['West Passage', '西側走道'], steps: ['West Passage', '西側走道'], bridge: ['Tower Bridge Passage', '塔樓廊橋'] };
export const FILES = ['plan', 'view', 'relief', 'ornament', 'paint', 'lid', 'shell', 'rooms', 'carve', 'outside', 'jobs', 'worker', 'index'].map(f => 'hill/palace/' + f + '.js');
