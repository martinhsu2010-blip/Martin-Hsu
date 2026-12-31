// T-059 stage A: where things are in the northwest desert. World metres, x east, z south. Pure numbers.
//
// Six places where it meets what was there before (measured from the maps of those districts, 2026-12-30):
//   west    the coast road of the cliff town (../resort, 10 m wide) at (-1418.6, -1180.6), 8.46 m, and at (-1428.4, -1009.8), 6.22 m
//   main    the coast road C0-C1 of the island (20 m) at (-718.4, -1532.8), 17.6 m
//   north   the coast road C2-C3 of the island (20 m) at (48.1, -1920), 11.5 m; port-main leaves it 248 m to the west at (-200, -1920)
//   east    the street "windridge" of the large city (../tokyo, there 10 m wide, 7 m from 70 m on) at (389, -1325.5), 3.48 m
//   south   the crossing x = -120, z = -880 of downtown (10 m), whose asphalt ends at z = -885, 2.46 m
//   lanes   two lanes of the island, taken up where they came into the old crossing of Windridge
import { line, along, nearest, hashed, heightOn, clamp, ss, mix } from './line.js';
import { noise, mulberry } from '../forest/random.js';

const hyp = Math.hypot;
export const BOX = [-1560, -1924, 424, -868], S = 4, G = { x0: BOX[0], z0: BOX[1], step: S, nx: (BOX[2] - BOX[0]) / S + 1, nz: (BOX[3] - BOX[1]) / S + 1 };
// What this district draws. Its south, east and north sides lie on land: there the desert begins softly (LANDSIDE); in the west is the sea.
export const REGION = [[-1548, -893], [-1548, -1120], [-1480, -1400], [-1330, -1500], [-1120, -1556], [-990, -1552], [-880, -1560], [-690, -1596], [-530, -1574], [-470, -1574], [-430, -1588], [-400, -1592], [-200, -1612], [-14, -1614], [24, -1618], [28, -1908], [70, -1908], [72, -1618], [180, -1612], [250, -1592], [306, -1556], [402, -1480], [406, -893]];
const LANDSIDE = [[-990, -1552], [-880, -1560], [-690, -1596], [-530, -1574], [-470, -1574], [-430, -1588], [-400, -1592], [-200, -1612], [-14, -1614], [180, -1612], [250, -1592], [306, -1556], [402, -1480], [406, -893], [-1548, -893]], BLEND = 92;
const toLine = (P, x, z) => { let d = 1e18; for (let i = 1; i < P.length; i++) { const p = P[i - 1], u = P[i][0] - p[0], v = P[i][1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v), 0, 1); d = Math.min(d, (x - p[0] - t * u) ** 2 + (z - p[1] - t * v) ** 2); } return Math.sqrt(d); };
const CORE = [...LANDSIDE, [-1700, -893], [-1700, -1552]];
// 0 where the old land begins, 1 where all is desert: the change takes BLEND metres.
export function dry(x, z) { let c = false; for (let a = 0, b = CORE.length - 1; a < CORE.length; b = a++) { const p = CORE[a], q = CORE[b]; if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c ? ss((toLine(LANDSIDE, x, z) - 3) / BLEND) : 0; }

// T-059 stage B (?places=1): the town and the other places. The flag stands before this module is loaded: ../index.js sets it, or places/worker.js.
// places/plan.js fills MORE in; without the flag nothing of that folder is loaded and MORE stays empty:
//   gap(x, z) metres to the nearest yard (< 0: on it), bed(H, mask) shapes the land under the yards, floor(x, z, hits) what one stands on there,
//   draw(K, id, lod) their paving, opens(road, q, side) whether a yard opens on that side of a road, cuts(road) where they begin and end,
//   water(w) the pool of the motel, name(x, z) of a place
export const PLACES = !!globalThis.__PLACES, MORE = { gap: null };
// ---- roads [x, z, height]
export const HALF = { canyon: 6.5, main: 7, north: 5.5, knoll: 5, gate: 5, flats: 5, south: 5.5, rim: 4.6 }, VERGE = 2.4, BANK = 4;
const WAYS = {
    canyon: [[-1418.6, -1180.6, 8.46], [-1390, -1180, 8.7], [-1335, -1190, 10.5], [-1160, -1262, 13], [-960, -1228, 14.2], [-800, -1330, 15.2], [-640, -1300, 16.2], [-500, -1217, 17], [-330, -1262, 18], [-170, -1345, 18.6], [-20, -1290, 18.4], [110, -1325, 17.6], [192, -1391, 16.2], [236, -1428, 15.2]],
    main: [[-718.4, -1532.8, 17.6], [-692, -1545, 17.9], [-650, -1541, 18.7], [-560, -1517, 19.8], [-430, -1515, 20.2], [-300, -1510, 19.6], [-150, -1503, 17.8], [20, -1502, 16.2], [120, -1498, 16.7], [186, -1478, 17.0], [236, -1428, 15.2], [268, -1394, 12.6], [306, -1371.5, 9.6], [345, -1351, 6.4], [389, -1325.5, 3.48]],
    north: [[44, -1502, 16.2], [46, -1540, 14.1], [50, -1600, 12.7], [48, -1696, 11.55], [54, -1760, 11.8], [50, -1850, 11.8], [48.1, -1920, 11.5]],
    knoll: [[-415.9, -1569.3, 20.8], [-399, -1557, 20.8], [-387, -1538, 20.5], [-384, -1514, 20.15]],
    gate: [[213.5, -1563, 12.1], [206, -1546, 13], [194, -1514, 15.4], [181, -1480, 17]],
    flats: [[206, -1402.8, 15.9], [224, -1379, 14.9], [238, -1330, 11.6], [234, -1235, 7.8], [202, -1130, 6.8], [130, -1046, 6.4], [20, -998, 6], [-120, -978, 5.6], [-260, -992, 6.2], [-420, -1016, 7.2], [-580, -1004, 6.8], [-740, -975, 6], [-900, -966, 5.8], [-1060, -988, 6.4], [-1200, -1012, 7], [-1330, -1020, 6.8], [-1428.4, -1009.8, 6.22]],
    south: [[-120, -978, 5.6], [-120, -940, 4], [-120, -884.6, 2.46]],
    rim: [[-900, -966, 5.8], [-894, -986, 6.6], [-866, -1016, 8.9], [-780, -1056, 15.6], [-640, -1106, 27.5], [-520, -1138, 38], [-430, -1168, 46], [-330, -1186, 51], [-210, -1236, 52], [-110, -1252, 52], [-20, -1218, 50.6], [50, -1192, 46.4], [82, -1170, 43.6], [84, -1140, 41], [52, -1122, 38.2], [-60, -1120, 28.8], [-176, -1108, 18.8], [-238, -1080, 13], [-274, -1040, 9.2], [-283, -995.5, 6.35]]
};
// The back street of the town, a loop on the north side of the main street; both its ends lie on that.
if (PLACES) { HALF.back = 3.8; WAYS.back = [[-279, -1508.9, 19.35], [-279, -1530, 19.3], [-278, -1546, 19.3], [-270, -1560, 19.2], [-253, -1567, 19], [-200, -1567, 18.2], [-150, -1566.5, 17.6], [-98, -1566, 16.9], [-81, -1560, 16.8], [-72.5, -1546, 16.8], [-71, -1528, 16.95], [-71, -1502.2, 17.05]]; }
// Where the older road that goes on beyond an end comes from: both lie in one line there.
const BEYOND = { knoll: { from: [-423.4, -1572] }, gate: { from: [217.1, -1570.2] }, main: { to: [401.5, -1319.3] } };
export const roads = Object.entries(WAYS).map(([id, P], i) => line(id, i, P, HALF[id], { smooth: 26, ...BEYOND[id] })), ROAD = Object.fromEntries(roads.map(r => [r.id, r]));
// The main street is narrower beyond the crossing and as narrow as the city's street where it ends.
const hub = nearest(ROAD.main, 236, -1428).q;
export const HUB = hub;
export const halfAt = (r, q) => r === ROAD.main ? mix(mix(7, 5.5, ss((q - hub - 14) / 34)), 5, ss((q - r.len + 46) / 40)) : r === ROAD.south ? mix(5.5, 5, ss((q - 30) / 40)) : r.half;
// ---- where they meet. The older roads near those places, [half, [x, z, height of the paving]], as their own files have them (desert_check.mjs compares).
const OLDER = {
    cliffs: [5, [[-1412.63, -1237.31, 8.75], [-1414.25, -1228.44, 8.68], [-1415.63, -1219.5, 8.63], [-1416.63, -1210.56, 8.58], [-1417.38, -1201.63, 8.54], [-1417.94, -1192.63, 8.51], [-1418.44, -1183.63, 8.47], [-1418.81, -1174.63, 8.43], [-1419.19, -1165.63, 8.39], [-1419.63, -1156.63, 8.33], [-1420.13, -1147.63, 8.27], [-1420.69, -1138.63, 8.19], [-1421.19, -1129.63, 8.1]]],
    cove: [5, [[-1424.19, -1066.63, 7.26], [-1424.81, -1057.69, 7.11], [-1425.56, -1048.69, 6.95], [-1426.38, -1039.69, 6.78], [-1427.19, -1030.75, 6.61], [-1427.81, -1021.75, 6.44], [-1428.31, -1012.75, 6.27], [-1428.5, -1003.75, 6.1], [-1428.31, -994.75, 5.94], [-1427.69, -985.75, 5.79], [-1426.75, -976.81, 5.64], [-1425.63, -967.88, 5.5], [-1424.31, -958.94, 5.36]]],
    cape: [10, [[-704, -1504, 20.14], [-711.21, -1518.41, 18.87], [-718.41, -1532.83, 17.6], [-725.62, -1547.24, 16.32], [-732.83, -1561.66, 15.05], [-740.04, -1576.07, 13.78]]],
    coast: [10, [[-8.06, -1920, 11.1], [24.01, -1920, 11.34], [48.07, -1920, 11.53], [72.13, -1920, 11.72], [104.2, -1920, 11.98]]],
    lane: [5, [[109.09, -1696, 11.35], [85.15, -1696, 11.41], [69.19, -1696, 11.47], [61.21, -1696, 11.52], [53.23, -1696, 11.58], [45.25, -1696, 11.66], [37.27, -1696, 11.75], [29.28, -1696, 11.87], [21.3, -1696, 12.02], [5.34, -1696, 12.4], [-10.62, -1695.88, 12.91]]]
};
export const older = Object.fromEntries(Object.entries(OLDER).map(([id, [half, P]]) => [id, line(id, -1, P, half, { bent: false })]));
// A road (its start: 0, its end: 1) comes to another one; `null`: it crosses it on the level. R: radius of the corners.
export const JOINS = [['canyon', 0, older.cliffs, 10], ['canyon', 1, 'main', 11], ['main', 0, older.cape, 12], ['north', 0, 'main', 10], ['north', null, older.lane, 9], ['north', 1, older.coast, 12], ['knoll', 1, 'main', 9], ['gate', 1, 'main', 9], ['flats', 0, 'canyon', 9], ['flats', 1, older.cove, 9], ['south', 0, 'flats', 10], ['rim', 0, 'flats', 9], ['rim', 1, 'flats', 9], ...(PLACES ? [['back', 0, 'main', 8], ['back', 1, 'main', 8]] : [])].map(([id, end, o, R]) => { const r = ROAD[id], to = ROAD[o] || o; let q = end ? r.len : 0; if (end === null) { let b = 1e9; for (let i = 0; i <= r.n; i++) { const d = nearest(to, r.x[i], r.z[i]).d; if (d < b) { b = d; q = i * r.d; } } } return { r, end, o: to, R, q, old: !ROAD[o] }; });
const joinsOf = roads.map(r => JOINS.filter(j => j.r === r)), NEAR = 44;
// Ends that go straight on in an older road: [road, end, the older road, how many of its points stay (from its start)].
export const BUTTS = [['main', 1, 'Plainview–Windridge#0', 0], ['south', 1, 'x-120', 0], ['knoll', 0, 'Knoll–Windridge#0', 22], ['gate', 0, 'Northgate–Windridge#0', 61]];
// Metres outside the paving of the road of hit h (< 0: on it), with the round corners where it meets another one.
export function outside(h, x, z) {
    const r = h.r; let e = h.d - halfAt(r, h.q);
    if (h.q <= 1e-6 || h.q >= r.len - 1e-6) { const k = h.q <= 1e-6 ? 0 : r.n, over = ((x - r.x[k]) * r.tx[k] + (z - r.z[k]) * r.tz[k]) * (k ? 1 : -1); if (over > 0.01) return Math.max(e, over); }
    if (e > 0) for (const j of joinsOf[r.i]) if (Math.abs(h.q - j.q) < NEAR && e < j.R) { const n = nearest(j.o, x, z), f = n.d - (j.old ? j.o.half : halfAt(j.o, n.q)); if (f < j.R && f > -0.5) e = Math.min(e, j.R - hyp(j.R - e, j.R - Math.max(0, f))); }
    return e;
}
// Its height there: at a meeting it goes over into that of the other road.
export function levelAt(r, q, x, z) { let y = heightOn(r, q); for (const j of joinsOf[r.i]) if (Math.abs(q - j.q) < NEAR) { const n = nearest(j.o, x, z), f = n.d - (j.old ? j.o.half : halfAt(j.o, n.q)); if (f < 15) y = mix(heightOn(j.o, n.q) + (j.end === null ? 0.03 : 0), y, ss(f / 15)); } return y; }
// Half the paving on one side (-1, 1), corners included, every metre.
const probe = { r: null, d: 0, q: 0, o: 0 };
export const wide = roads.map(r => [-1, 1].map(s => { const n = Math.ceil(r.len), A = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { const q = Math.min(r.len, i), h = halfAt(r, q); let w = h; if (joinsOf[r.i].some(j => Math.abs(j.q - q) < 34)) { const a = along(r, q); probe.r = r; probe.q = q; while (w < h + 16) { probe.d = w + 0.2; if (outside(probe, a.x + a.nx * s * probe.d, a.z + a.nz * s * probe.d) > 0) break; w += 0.2; } } A[i] = w; } return A; }));
export const edgeAt = (r, q, s) => { const A = wide[r.i][s < 0 ? 0 : 1], u = clamp(q, 0, A.length - 1.001), i = Math.floor(u); return mix(A[i], A[i + 1], u - i); };
export const near = hashed(roads, BOX, 46);
export const gapAt = (x, z) => gapOf(near(x, z));
export const ARCH_AT = nearest(ROAD.canyon, -588, -1264).q;

// ---- the mesa and the canyon through it
export const MESA = [[-1322, -1140], [-1336, -1250], [-1290, -1364], [-1190, -1412], [-1040, -1428], [-700, -1436], [-300, -1432], [40, -1428], [140, -1412], [196, -1362], [204, -1290], [186, -1206], [110, -1158], [-20, -1172], [-170, -1160], [-330, -1138], [-460, -1160], [-640, -1150], [-900, -1118], [-1120, -1122], [-1240, -1118]];
export const fbm = (x, z, k = 0) => 0.55 * noise(x, z, k) + 0.29 * noise(x * 2.07, z * 2.07, k + 1) + 0.16 * noise(x * 4.13, z * 4.13, k + 2);
// The walls: how far from the middle of the road the rock begins at its foot (F) and at its rim (R), on one side (-1, 1).
const openAt = (q, s) => 14.5 + 9 * noise(q / 62 + 9 * s, 3.7, 20) + 3 * noise(q / 19 + 5 * s, 1.3, 21);
export const footAt = (q, s) => { const near = Math.abs(q - ARCH_AT); return mix(18.5, openAt(q, s), ss((near - 14) / 26)); };
export const rimAt = (q, s) => footAt(q, s) + 4 + 4.5 * noise(q / 37 + 4 * s, 8.1, 22);
export const STEP = 10, CAP = 17;      // beyond the rim: where the height field climbs (D0), and how far the rock covers it
// The natural arch over the canyon road. o: metres to the side of the middle; its lower and its upper line, above the road.
export const ARCH = (() => { const q = ARCH_AT, a = along(ROAD.canyon, q), span = 19.5, up = o => { const t = Math.abs(o) / 27; return t >= 1 ? null : a.y + 13 + 18 * Math.sqrt(1 - t * t); }; return { q, ...a, half: 4.6, span, top: o => up(o), under: o => { const t = Math.abs(o) / span; return t >= 1 ? null : a.y - 2 + 25 * Math.sqrt(1 - t * t); } }; })();

// ---- rock that stands by itself: [x, z, radius, height, kind, seed]. kind 0 butte, 1 hoodoo (a neck under a cap), 2 tower of the gate
export const BUTTES = [
    [-1232, -1072, 27, 66, 0], [-1128, -1050, 12, 47, 0], [-560, -1052, 20, 44, 0], [-20, -1052, 13, 33, 0], [318, -1150, 27, 50, 0], [336, -1012, 14, 34, 0], [120, -960, 11, 24, 0], [-1010, -930, 12, 27, 0], [-330, -946, 9, 20, 0],
    [-430, -1392, 22, 34, 0], [-930, -1382, 26, 40, 0], [44, -1392, 19, 30, 0], [-1218, -1340, 24, 30, 0], [-700, -1196, 12, 24, 0],
    [-1346, -1163, 11.5, 47, 2], [-1338, -1217, 12.5, 53, 2],
    [-1106, -1092, 4.4, 21, 1], [-1088, -1078, 3.4, 16, 1], [-1150, -1024, 3.8, 18, 1], [-618, -1036, 3.6, 17, 1], [-604, -1062, 4.8, 23, 1], [-520, -1034, 3.2, 14, 1], [-664, -1468, 4.4, 17, 1], [-648, -1478, 3.2, 12, 1], [-250, -1466, 4, 15, 1], [94, -1436, 4.2, 18, 1], [270, -1230, 4.2, 20, 1], [286, -1246, 3.4, 15, 1], [290, -1080, 4.6, 19, 1], [164, -1010, 3.6, 15, 1], [-20, -1016, 3, 11, 1], [-812, -1000, 3.6, 15, 1], [-800, -988, 3, 12, 1], [-836, -1062, 4.6, 21, 1], [-1296, -1066, 4, 18, 1], [-140, -1040, 3.4, 13, 1]
].map((b, i) => ({ x: b[0], z: b[1], r: b[2], h: b[3], kind: b[4], seed: 11 + i * 7.3 }));
// The ridge before the large city, with the tunnel through it.
export const TUNNEL = (() => { const r = ROAD.main, m = nearest(r, 309, -1370), a = along(r, m.q); return { q: m.q, q0: m.q - 37, q1: m.q + 37, x: a.x, z: a.z, tx: a.tx, tz: a.tz, nx: a.nx, nz: a.nz, long: 86, thick: 29, h: 37, half: 6.9, high: 7.3 }; })();
export const RIDGE = { x: TUNNEL.x, z: TUNNEL.z, r: TUNNEL.long, r2: TUNNEL.thick, ry: Math.atan2(TUNNEL.nz, TUNNEL.nx), h: TUNNEL.h, kind: 3, seed: 401.5 };
export const SALT = { x: 74, z: -1563, a: 96, b: 40, y: 13.2 };
export const saltAt = (x, z) => { const u = (x - SALT.x) / SALT.a, v = (z - SALT.z) / SALT.b, d = hyp(u, v) + (noise(x / 24, z / 24, 40) - 0.5) * 0.35; return 1 - ss((d - 0.52) / 0.62); };

// Metres from the edge of the nearest road of ours, by a list of near().
export const gapOf = hits => { let g = 1e9; for (const h of hits) if (h.d < 1e8) g = Math.min(g, h.d - halfAt(h.r, h.q)); return g; };
export const rockGap = (x, z) => { let d = 1e9; for (const b of BUTTES) d = Math.min(d, hyp(x - b.x, z - b.z) - b.r * 1.35); const u = (x - RIDGE.x) * TUNNEL.nx + (z - RIDGE.z) * TUNNEL.nz, v = (x - RIDGE.x) * TUNNEL.tx + (z - RIDGE.z) * TUNNEL.tz; return Math.min(d, (hyp(u / RIDGE.r, v / RIDGE.r2) - 1.15) * RIDGE.r2); };
export const WIND = (() => { const l = hyp(1, 0.35); return [1 / l, 0.35 / l]; })();
export { mulberry, noise };
