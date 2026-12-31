// T-060 stage A (?park=1): the plan of Starlight Park in world metres (x east, z south): roads, paths, squares, railway, water, rides
// and which land a place belongs to. Pure numbers, no three.js: used by the page, the workers and tools/world2/park_check.mjs.
export const TAU = 2 * Math.PI, hyp = Math.hypot;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---- where the park draws the ground. Outside of this line nothing of the island changes.
export const REGION = [[-110, 1303.6], [-81, 1303.6], [-81, 1307], [24, 1307], [44, 1346], [140, 1362], [262, 1402], [344, 1456], [396, 1526], [424, 1600], [428, 1700], [428, 2098], [431, 2112], [431, 2144], [402, 2166], [378, 2240], [366, 2300], [320, 2326], [200, 2308], [60, 2284], [-60, 2260], [-150, 2216], [-262, 2150], [-380, 2086], [-470, 2016], [-560, 1956], [-622, 1896], [-654, 1800], [-662, 1700], [-664, 1600], [-660, 1530], [-630, 1500], [-576, 1490], [-576, 1482], [-544, 1482], [-538, 1494], [-508, 1474], [-470, 1440], [-400, 1392], [-300, 1360], [-222, 1348], [-222, 1307], [-110, 1307]];
export const BOX = [-684, 1276, 444, 2340];
export const inRing = (P, x, z) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b]; if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
export const toRing = (P, x, z) => { let d = 1e9; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const p = P[a], q = P[b], u = q[0] - p[0], v = q[1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, (x - p[0] - t * u) ** 2 + (z - p[1] - t * v) ** 2); } return Math.sqrt(d); };

// ---- lines: smooth curves through points, one point every `step` metres.
export function curve(P, loop = false, step = 2) {
    const n = P.length, at = i => loop ? P[(i + n) % n] : P[clamp(i, 0, n - 1)], F = [], dim = P[0].length;
    for (let i = 0; i < (loop ? n : n - 1); i++) for (let k = 0; k < 24; k++) { const t = k / 24, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), o = []; for (let e = 0; e < dim; e++) o.push(b[e] + 0.5 * t * (c[e] - a[e] + t * (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e] + t * (3 * (b[e] - c[e]) + d[e] - a[e])))); F.push(o); }
    F.push(loop ? F[0].slice() : P[n - 1].slice()); const len = [0]; for (let i = 1; i < F.length; i++) { let d = 0; for (let e = 0; e < dim; e++) d += (F[i][e] - F[i - 1][e]) ** 2; len.push(len[i - 1] + Math.sqrt(d)); }
    const all = len.at(-1), m = Math.max(2, Math.round(all / step)), out = []; let j = 0; for (let i = 0; i <= m; i++) { const s = all * i / m; while (j < F.length - 2 && len[j + 1] < s) j++; const t = clamp((s - len[j]) / (len[j + 1] - len[j] || 1), 0, 1); out.push(F[j].map((v, e) => v + (F[j + 1][e] - v) * t)); } return out;
}

// ---- lands
export const LANDS = ['garden', 'fairy', 'speed', 'water', 'west', 'future'], GARDEN = 0, FAIRY = 1, SPEED = 2, WATER = 3, WEST = 4, FUTURE = 5;
export function landAt(x, z) {
    if (z > 1990 && x > -165 || z > 1968 && x > 20 && x < 300) return WEST;
    if (x > 272 && z > 1690) return FUTURE; if (x < -262 && z > 1806) return WATER; if (x < -345 && z > 1604 || x < -290 && z > 1660) return SPEED; if (x < -205 && z < 1604) return FAIRY; return GARDEN;
}

// ---- roads for cars: [name, half width, points, joins]. The first and last points lie on another road or on a road of the island.
export const ROAD_HALF = 7;
const PARKWAY = [[-560, 1488], [-558, 1500], [-549, 1512], [-534, 1514], [-520, 1505], [-498, 1482], [-460, 1450], [-400, 1418], [-300, 1390], [-200, 1375], [-97, 1371], [20, 1376], [130, 1394], [236, 1430], [316, 1480], [370, 1546], [397, 1612], [404, 1680], [405, 1780], [405, 1900], [404, 2020], [402, 2068], [402, 2090], [403.5, 2103], [409, 2114.5], [418, 2123.5], [428, 2127.7], [440, 2128]];
export const ROADS = [
    { id: 'parkway', half: ROAD_HALF, end: [10, 10], pts: curve(PARKWAY) },
    { id: 'link', half: 6, end: [6, 6], pts: curve([[-96, 1304], [-96, 1320], [-97, 1371]]) },
    { id: 'east', half: 5, end: [5, 5], pts: curve([[403.4, 1665.4], [421.2, 1664.2], [429.3, 1664], [437.3, 1664]]) },
    { id: 'bay', half: 5, end: [5, 5], pts: curve([[404.7, 1966.4], [415.6, 1962.5], [423.2, 1959.8], [430.9, 1957.5], [438.7, 1955.2]]) }
];
// Where roads of the island come in: each goes on over the rim, over the park's asphalt, up to x (land.js: the ground there is its own bed).
export const MOUTHS = [{ id: 'east', road: 'Airport Town–Cargo Park#0', x: 424, z: 1664, half: 5 }, { id: 'bay', road: 'I14–I18#0', x: 424, z: 1959.6, half: 5 }, { id: 'parkway', road: 'C21–C22#19', x: 427, z: 2128, half: 10 }];
// The street of the old town that leads to the car park: laid through its pavement from the ring of the dome to its south edge.
export const TOWN_EDGE = 1304, GATE_ROAD = { id: 'join-park', kind: 'street', h: 6, b: 12, pts: [[-95.6, 1282], [-96, 1293], [-96, TOWN_EDGE]], loop: false, name: 'Park Gate Road' };
// Pieces of the island's roads that go, and those that end in the park: [id, last x].
export const REMOVE = ['F8–I18#0', 'West Rise–Vice Speedway#0', 'West Rise–Cargo Park#0', 'Airport Town–Cargo Park#55', 'Airport Town–Cargo Park#64', 'Vice Speedway–Cargo Park#0', 'Cargo Park–I18#0', 'Vice Speedway–I18#0', 'C22–C23#0', 'C23–C24#0'];
export const TRIM = Object.fromEntries(MOUTHS.map(m => [m.road, m.x]));
export const PARKING = [-214, 1317, 14, 1357];      // both sides of the link

// ---- paths for people: [land, half width, points]. Ends lie on squares or on other paths.
const P = (land, half, ...pts) => ({ land, half, pts: curve(pts) });
export const PATHS = [
    P(GARDEN, 11, [-100, 1424], [-100, 1505], [-112, 1600]),      // the main street
    P(GARDEN, 7.5, [-112, 1610], [-190, 1580], [-262, 1580]), P(GARDEN, 7.5, [-112, 1610], [-30, 1548], [70, 1520]), P(GARDEN, 8, [-112, 1610], [50, 1622], [150, 1645], [230, 1668]),
    P(GARDEN, 7.5, [230, 1668], [196, 1708], [120, 1726], [40, 1716], [-40, 1730], [-82, 1716], [-103, 1698], [-111, 1668], [-112, 1610]), P(GARDEN, 7, [96, 1726], [90, 1790], [76, 1870], [70, 1990]),
    P(GARDEN, 7, [70, 1520], [150, 1505], [244, 1508], [298, 1552], [300, 1612], [230, 1668]),
    P(SPEED, 7, [-262, 1580], [-326, 1650], [-330, 1750]), P(GARDEN, 7, [-330, 1750], [-240, 1752], [-150, 1744], [-96, 1704]), P(SPEED, 7, [-262, 1580], [-370, 1598], [-440, 1622]),
    P(FAIRY, 7, [-262, 1580], [-334, 1534], [-430, 1545]), P(FAIRY, 7, [-430, 1545], [-386, 1496], [-326, 1473], [-230, 1472], [-160, 1480], [-101, 1484]), P(FAIRY, 6.5, [-430, 1545], [-486, 1558], [-516, 1584], [-506, 1614], [-440, 1622]),
    P(WATER, 7, [-330, 1750], [-338, 1804], [-396, 1826], [-462, 1846], [-478, 1898], [-450, 1948], [-385, 1964], [-322, 1964], [-284, 1998], [-256, 2040], [-176, 2084], [-60, 2112]), P(WATER, 6, [-338, 1804], [-304, 1846], [-296, 1900], [-322, 1964]), P(WATER, 4, [-478, 1898], [-440, 1906], [-385, 1918], [-335, 1908], [-296, 1900]),
    P(WEST, 7, [-60, 2112], [-14, 2050], [70, 1990], [150, 2004], [240, 2008], [336, 1975]), P(WEST, 7, [-60, 2112], [14, 2200], [140, 2216], [256, 2202], [318, 2110], [336, 1975]),
    P(GARDEN, 4.5, [70, 1520], [48, 1486], [10, 1478], [-46, 1484], [-101, 1487]),
    P(FUTURE, 7, [336, 1975], [335, 1880], [314, 1800], [290, 1728], [230, 1668]),
    P(GARDEN, 13, [-100, 1377.5], [-100, 1424])      // the forecourt, from the crossing to the gate
];
// Round squares: [id, land, x, z, r].
export const PLAZAS = [['gate', 0, -100, 1424, 40], ['centre', 0, -112, 1610, 58], ['ferris', 0, 230, 1668, 56], ['carousel', 1, -262, 1580, 36], ['tower', 2, -330, 1750, 32], ['bumper', 0, 70, 1520, 38], ['teacups', 1, -430, 1545, 27], ['mansion', 4, -60, 2112, 30], ['swing', 5, 336, 1975, 27], ['ship', 5, 335, 1880, 30],
    ['stage', 5, 344, 1768, 26], ['hotel', 0, 214, 1523, 14], ['station', 0, 40, 1728, 14], ['landing', 0, 150, 1737, 14], ['family', 1, -262, 1484, 10], ['south', 4, 60, 2224, 11], ['stand', 2, -470, 1626, 10], ['maze', 1, -528, 1590, 9]].map(([id, land, x, z, r]) => ({ id, land, x, z, r }));
export const PLAZA = Object.fromEntries(PLAZAS.map(p => [p.id, p]));

// ---- the railway round the park, a closed line; its two stations (s along it is found in rail.js).
export const RAIL = curve([[-100, 1474], [-180, 1458], [-270, 1442], [-360, 1450], [-430, 1492], [-490, 1532], [-560, 1543], [-614, 1572], [-636, 1640], [-634, 1745], [-600, 1845], [-520, 1937], [-440, 1996], [-350, 2054], [-240, 2106], [-120, 2192], [-20, 2222], [80, 2240], [235, 2242], [334, 2178], [370, 2070], [378, 1960], [379, 1850], [378, 1730], [350, 1612], [298, 1518], [228, 1472], [130, 1454], [10, 1462]], true);
export const RAIL_HALF = 2.4, STATIONS = [{ id: 'north', x: 10, z: 1462, side: 1, name: 'MAIN STREET STATION' }, { id: 'south', x: 60, z: 2237, side: -1, name: 'FRONTIER STATION' }];

// ---- water: ellipses [id, x, z, rx, rz]; the level is that of the rim (land.js).
export const LAKES = [{ id: 'centre', x: -35, z: 1668, rx: 46, rz: 27, deep: 1.3 }, { id: 'flume', x: 186, z: 1878, rx: 44, rz: 28, deep: 0.9 }, { id: 'creek', x: 6, z: 2066, rx: 18, rz: 11, deep: 0.8 }];
export const RIVER = { x: -385, z: 1893, rx: 66, rz: 50, wide: 13, deep: 0.9 };      // the lazy river: a ring whose outer rim is the ellipse
export const POOL = { x: -354, z: 2005, hx: 33, hz: 19, deep: 1.7 };      // wave pool: deep in the south, a beach in the north
export const SPLASH = { x: -362, z: 1886, rx: 13, rz: 10, deep: 0.8 };      // where the slides end

// ---- the go-kart track, a closed line.
export const KART_HALF = 5, KART = curve([[-568, 1672], [-480, 1656], [-408, 1688], [-432, 1732], [-394, 1782], [-448, 1816], [-505, 1770], [-562, 1796], [-598, 1730]], true);

// ---- rides and large buildings: a foot that is levelled [x, z, half x, half z, turn], and what stands there.
export const SITES = [
    ['gate', -100, 1424, 41, 41], ['centre', -112, 1610, 60, 60], ['ferris', 230, 1668, 58, 58], ['carousel', -262, 1580, 38, 38], ['tower', -330, 1750, 34, 34], ['bumper', 70, 1520, 40, 40], ['teacups', -430, 1545, 29, 29], ['mansion', -60, 2112, 32, 32], ['swing', 336, 1975, 29, 29], ['ship', 335, 1880, 32, 32],
    ['house', -84, 2160, 30, 20, 0, 1], ['maze', -568, 1595, 35, 33, 0, 1], ['family', -262, 1512, 36, 23, 0, 1], ['kart', -500, 1738, 120, 94], ['stand', -470, 1637, 27, 7, 0, 1], ['river', -385, 1893, 72, 56], ['pool', -354, 2005, 40, 26, 0, 1], ['hotel', 214, 1558, 46, 24, 0, 1], ['stage', 344, 1768, 27, 27], ['wood', 150, 2108, 60, 40], ['station', 40, 1749, 26, 10, 0, 1], ['flume', 186, 1878, 50, 34], ['landing', 152, 1757, 16, 10, 0, 1], ['lake', -35, 1668, 54, 35], ['loop', -196, 1789, 44, 13], ['parking', -100, 1337, 116, 21, 0, 1], ['north', 10, 1462, 18, 8, 0, 1], ['south', 60, 2237, 18, 8, 0, 1],
    ['tree', -345, 1508, 13, 13], ['start', -383, 1722, 10, 10], ['spire', 286, 1818, 11, 11], ['glass', 112, 1702, 19, 10, 0, 1], ['creek', 6, 2066, 26, 18]
].map(([id, x, z, hx, hz, a = 0, box = 0]) => ({ id, x, z, hx, hz, a, box }));
export const SITE = Object.fromEntries(SITES.map(s => [s.id, s]));
// Metres outside a site (negative inside).
export function offSite(s, x, z) { const u = Math.abs(x - s.x), v = Math.abs(z - s.z); if (s.box) { const a = u - s.hx, b = v - s.hz; return a > 0 && b > 0 ? hyp(a, b) : Math.max(a, b); } const q = hyp(u / s.hx, v / s.hz); return (q - 1) * Math.min(s.hx, s.hz) * (q < 1 ? 1 : hyp(u, v) / (q * Math.min(s.hx, s.hz) || 1)); }
// ---- the landmarks (stage A2): the castle at the end of the main street, its front to the north; the figure of Twinkle in the garden behind it;
// a mountain for the frontier, rocks for the lagoon. Falls: [x, z of the foot, half width, reach of the foam], along x.
export const CASTLE = { x: -111, z: 1628, hx: 35, hz: 17 }, HEART = { x: -136, z: 1658 }, FALLS = [[-364, 1858.6, 3.2, 5], [-355, 1878.8, 2.4, 4], [8, 2074.4, 4, 6]], WASH = [150.5, 1877, 5, 5.5];      // WASH: where the logs plunge into their lake
// The show: from 19:00 to 05:00 over midnight (hours of the game). The fireworks rise behind the castle, seen from the main street.
export const NIGHT = { from: 19, to: 5 }, FIREWORKS = { x: CASTLE.x, z: CASTLE.z + 88 };

// ---- how far a place is from paths, roads and rails: pieces of all lines by squares of 16 m.
const CELL = 16, NX = Math.ceil((BOX[2] - BOX[0]) / CELL), NZ = Math.ceil((BOX[3] - BOX[1]) / CELL), REACH = 28;
export const LINES = [
    ...ROADS.map(r => ({ kind: 'road', land: 0, half: r.half, end: r.end, pts: r.pts, id: r.id })), ...PATHS.map((p, i) => ({ kind: 'path', land: p.land, half: p.half, pts: p.pts, id: 'path' + i })),
    { kind: 'rail', land: 0, half: RAIL_HALF, pts: RAIL, loop: true, id: 'rail' }, { kind: 'kart', land: SPEED, half: KART_HALF, pts: KART, loop: true, id: 'kart' }];
LINES.forEach((l, i) => { l.i = i; const s = l.s = [0]; for (let k = 1; k < l.pts.length; k++) s.push(s[k - 1] + hyp(l.pts[k][0] - l.pts[k - 1][0], l.pts[k][1] - l.pts[k - 1][1])); l.len = s.at(-1); });
const bins = Array.from({ length: NX * NZ }, () => []);
for (const l of LINES) for (let i = 0; i < l.pts.length - 1; i++) { const [a, b] = l.pts[i], [c, d] = l.pts[i + 1]; for (let p = Math.max(0, Math.floor((Math.min(a, c) - REACH - BOX[0]) / CELL)); p <= Math.min(NX - 1, (Math.max(a, c) + REACH - BOX[0]) / CELL); p++) for (let q = Math.max(0, Math.floor((Math.min(b, d) - REACH - BOX[1]) / CELL)); q <= Math.min(NZ - 1, (Math.max(b, d) + REACH - BOX[1]) / CELL); q++) bins[q * NX + p].push(l.i << 16 | i); }
export const hits = LINES.map(line => ({ line, d: 1e9, s: 0, i: 0, t: 0 })), NONE = [], touched = [];
// The lines near a place (within REACH of their middle): for each the nearest point. The list is reused.
export function near(x, z) {
    for (const h of touched) h.d = 1e9; touched.length = 0; const a = Math.floor((x - BOX[0]) / CELL), b = Math.floor((z - BOX[1]) / CELL); if (a < 0 || b < 0 || a >= NX || b >= NZ) return touched; const L = bins[b * NX + a];
    for (let k = 0; k < L.length; k++) { const h = hits[L[k] >> 16], l = h.line, i = L[k] & 0xffff, p = l.pts[i], q = l.pts[i + 1], u = q[0] - p[0], v = q[1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1), 0, 1), e = x - p[0] - t * u, f = z - p[1] - t * v, d = e * e + f * f; if (h.d === 1e9) touched.push(h); if (d < h.d) { h.d = d; h.i = i; h.t = t; } }
    for (const h of touched) { h.d = Math.sqrt(h.d); h.s = h.line.s[h.i] + h.t * (h.line.s[h.i + 1] - h.line.s[h.i]); } return touched;
}
export const halfOf = (l, s) => l.end ? Math.max(l.half, mix(l.end[0], l.half, ss(s / 40)), mix(l.end[1], l.half, ss((l.len - s) / 40))) : l.half;
// Metres inside the asphalt of the roads (negative: beside it). Where two meet, their kerbs run together in an arc of CORNER metres;
// the end of a side road, in the middle of the parkway, does not reach through to its other kerb.
const CORNER = 7;
export function onAsphalt(x, z) {
    let a = 99, b = 99; for (const h of near(x, z)) { if (h.line.kind !== 'road' || h.line.id !== 'parkway' && (h.line.id === 'link' ? h.line.len - h.s : h.s) < 1) continue; const d = h.d - halfOf(h.line, h.s); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return b < CORNER ? -(Math.max(CORNER, a) - hyp(CORNER - a, CORNER - b)) : -a;
}
// Metres outside of paved ground of a kind (negative: on it).
export function off(x, z, kinds = 'path') {
    let d = 99; for (const h of near(x, z)) if (kinds.includes(h.line.kind)) d = Math.min(d, h.d - halfOf(h.line, h.s));
    if (kinds.includes('path')) for (const p of PLAZAS) d = Math.min(d, hyp(x - p.x, z - p.z) - p.r);
    if (kinds.includes('road')) d = Math.min(d, -onAsphalt(x, z), Math.max(PARKING[0] - x, x - PARKING[2], PARKING[1] - z, z - PARKING[3])); return d;
}
// Where a line is at s metres: x, z, and its direction.
export function along(l, s) { if (l.loop) s = ((s % l.len) + l.len) % l.len; else s = clamp(s, 0, l.len); let a = 0, b = l.s.length - 1; while (b - a > 1) { const m = a + b >> 1; if (l.s[m] <= s) a = m; else b = m; } const p = l.pts[a], q = l.pts[a + 1], d = l.s[a + 1] - l.s[a] || 1, t = (s - l.s[a]) / d; return { x: mix(p[0], q[0], t), z: mix(p[1], q[1], t), tx: (q[0] - p[0]) / d, tz: (q[1] - p[1]) / d, i: a, t }; }
export const lineOf = id => LINES.find(l => l.id === id);
export function nearestOn(l, x, z) { let b = 1e9, s = 0; for (let i = 0; i < l.pts.length - 1; i++) { const p = l.pts[i], u = l.pts[i + 1][0] - p[0], v = l.pts[i + 1][1] - p[1], t = clamp(((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v || 1), 0, 1), d = (x - p[0] - t * u) ** 2 + (z - p[1] - t * v) ** 2; if (d < b) { b = d; s = l.s[i] + t * (l.s[i + 1] - l.s[i]); } } return [s, Math.sqrt(b)]; }
// Water: metres from the shore, negative in it.
export const offEllipse = (e, x, z) => { const u = (x - e.x) / e.rx, v = (z - e.z) / e.rz, q = hyp(u, v); if (q < 1e-6) return -Math.min(e.rx, e.rz); const g = hyp(u / e.rx, v / e.rz) / q; return (q - 1) / g; };
export const offRiver = (x, z) => { const o = offEllipse(RIVER, x, z); return Math.abs(o + RIVER.wide / 2) - RIVER.wide / 2; };
export const offPool = (x, z) => Math.max(Math.abs(x - POOL.x) - POOL.hx, Math.abs(z - POOL.z) - POOL.hz);
export function offWater(x, z) { return Math.min(offEllipse(LAKES[0], x, z), offEllipse(LAKES[1], x, z), offEllipse(LAKES[2], x, z), offRiver(x, z), offPool(x, z), offEllipse(SPLASH, x, z)); }
// Lakes, pools and the river have a shore: a smooth line, the same for the picture (shore.js), for feet and wheels (land.js) and for the gate `water`.
// at: metres outside of it; ways: [ellipse, metres from its rim] of each of its lines; bank: 1 stone coping, 0 stones and reeds.
const lake = (l, bank) => ({ id: l.id, e: l, deep: l.deep, bank, at: (x, z) => offEllipse(l, x, z), lines: [[l, 0, 1]] });
export const SHORES = [lake(LAKES[0], 1), lake(LAKES[1], 0), lake(LAKES[2], 0), { id: 'river', e: RIVER, deep: RIVER.deep, bank: 1, at: offRiver, lines: [[RIVER, 0, 1], [RIVER, -RIVER.wide, -1]] }, { ...lake(SPLASH, 1), id: 'splash' }];
// The place at the angle t, d metres outside of the rim of an ellipse as offEllipse() counts them.
export function onRim(e, t, d = 0) { const c = Math.cos(t), s = Math.sin(t), k = hyp(c / e.rx, s / e.rz), g = hyp(c / e.rx / e.rx, s / e.rz / e.rz) / k, r = (1 + d * g) / k; return [e.x + c * r, e.z + s * r]; }
// How far the bed lies below the rim, t metres inside of the shore: WATER_DROP to the water, then a slope.
export const WATER_DROP = 0.28, bedAt = (t, deep) => t <= 0 ? 0 : t < 0.2 ? 1.5 * t : Math.min(deep + WATER_DROP, 0.3 + (t - 0.2) * 0.42);
