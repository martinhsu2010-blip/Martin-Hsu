// T-037: the streets of the cliff town, drawn by hand after specs/T-037-ref/road-plan.jpg, and the solver of their
// heights. Used by resort_plan.mjs only; nothing here runs in the game.
export const HARB = { x: -1590, z: -30, a: 155, b: 130 }, CATH = [-1383, 285];
export const pol = (r, a, y) => [HARB.x + Math.cos(a) * r, HARB.z + Math.sin(a) * r * 0.85, y];
export function random(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;

// Centripetal Catmull-Rom through control points [x, z, y?], resampled every `step` metres to [x, y, z].
export function smooth(P, step = 3) {
    const n = P.length, out = [], ys = P.map(p => p[2]);
    { let last = -1; for (let i = 0; i < n; i++) if (ys[i] !== undefined) { for (let k = last + 1; k < i; k++) ys[k] = last < 0 ? ys[i] : lerp(ys[last], ys[i], (k - last) / (i - last)); last = i; } for (let k = last + 1; k < n; k++) ys[k] = last < 0 ? NaN : ys[last]; }
    const dense = [];
    for (let i = 0; i < n - 1; i++) {
        const p1 = P[i], p2 = P[i + 1], p0 = P[i - 1] || [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = P[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
        const k = (a, b) => Math.sqrt(Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]))), t0 = 0, t1 = k(p0, p1), t2 = t1 + k(p1, p2), t3 = t2 + k(p2, p3), m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.75));
        for (let j = i ? 1 : 0; j <= m; j++) {
            const u = j / m, t = t1 + (t2 - t1) * u, q = [0, 1].map(c => {
                const A1 = ((t1 - t) * p0[c] + (t - t0) * p1[c]) / (t1 - t0), A2 = ((t2 - t) * p1[c] + (t - t1) * p2[c]) / (t2 - t1), A3 = ((t3 - t) * p2[c] + (t - t2) * p3[c]) / (t3 - t2);
                return ((t2 - t) * (((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0)) + (t - t1) * (((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1))) / (t2 - t1);
            });
            dense.push([q[0], q[1], lerp(ys[i], ys[i + 1], u)]);
        }
    }
    const S = [0]; for (let i = 1; i < dense.length; i++) S.push(S[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const N = Math.max(1, Math.round(S.at(-1) / step)); let k = 0;
    for (let i = 0; i <= N; i++) { const s = S.at(-1) * i / N; while (k < S.length - 2 && S[k + 1] < s) k++; const t = (s - S[k]) / (S[k + 1] - S[k] || 1); out.push([lerp(dense[k][0], dense[k + 1][0], t), lerp(dense[k][2], dense[k + 1][2], t), lerp(dense[k][1], dense[k + 1][1], t)]); }
    return out;
}
const arc = (r, a0, a1, y, amp = 4, k = 0, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n), fade = Math.min(1, i / 2, (n - i) / 2), q = r + fade * (amp * Math.sin(a * 7 + k * 2.1) + amp * 0.5 * Math.sin(a * 17 + k)); return pol(q, a, typeof y === 'function' ? y(a) : y); });

// Heights wanted along the three ring lanes: low in the middle, where the bowl opens to the plain, high at both ends.
const ringY = (y0, r, m) => a => y0 + 0.082 * r * Math.max(0, Math.abs(a) - m);
export const PROM = 2.9;

export function authored() {
    const S = [], Q = [], add = (n, k, w, pts, o = {}) => { S.push({ n, k, w, c: pts, ...o }); return S.at(-1); };
    // ---- main roads
    add('mainN', 'main', 10, [[-1300, -610, 14], [-1318, -582, 17], [-1352, -562, 20.5], [-1376, -530, 25], [-1392, -496, 28], [-1430.4, -471, 32], [-1478, -444, 36.5], [-1499, -398, 40], [-1500, -356, 43], [-1488, -318, 45], [-1470, -284, 45], [-1452, -255, 42.5]], { gate: 'a' });
    add('mainE', 'main', 9, [[-1452, -255, 42.5], [-1418, -240, 39.5], [-1381.5, -215, 36], [-1350, -184, 32.5], [-1322, -148, 29], [-1303, -106, 25.5], [-1294, -60, 23], [-1302, -14, 21.5], [-1328, 24, 20.5], [-1338, 52, 20.5], [-1322, 82, 21], [-1316, 110, 23], [-1334, 138, 26], [-1346, 168, 29.5], [-1330, 200, 34], [-1303, 228, 38], [-1287, 262, 42], [-1284, 300, 46], [-1300, 334, 50], [-1332, 358, 53]]);
    add('mainS', 'main', 10, [[-1332, 358, 53], [-1378, 371, 54.5], [-1430, 367, 54], [-1470, 348, 51.5], [-1498, 312, 48], [-1505, 268, 44.5], [-1493, 226, 41.5], [-1470, 196, 38.5], [-1456, 166, 35.5]]);
    // ---- the seafront and its two arms
    add('prom', 'prom', 16, [[-1604, -166, 4], [-1580, -170, 3.6], [-1548, -168, 3.1], [-1516, -159, PROM], ...arc(170, -0.92, 0.9, PROM, 0), [-1517, 100, PROM], [-1552, 107, PROM], [-1592, 108, PROM]], { turn: 'ab', flat: true });
    // ---- harbour quarter: three terraced ring lanes, slanting links between them
    add('ring1', 'lane', 6.5, arc(202, -1.1, 1.1, ringY(8, 202, 0.16), 3.5, 1));
    add('ring2', 'lane', 6.5, arc(232, -1.1, 1.1, ringY(13, 232, 0.14), 4, 2));
    add('ring3', 'lane', 6.5, [[-1452, -255, 42.5], [-1449, -236, 40.6], ...arc(264, -0.96, 0.26, a => 18 + 24.5 * Math.max(0, Math.abs(a) - 0.12), 3.5, 3, 18), [-1336, 38, 20.3]]);
    add('ring3s', 'lane', 6.5, [[-1338, 52, 20.5], ...arc(264, 0.46, 1.0, a => 21 + 25 * (a - 0.38), 8, 3, 9), [-1456, 166, 35.5]]);
    add('link1', 'lane', 6, [pol(170, -0.34, PROM), pol(181, -0.255, 4.2), pol(189, -0.14, 6), pol(202, -0.05, 8)]);
    add('link2', 'lane', 6, [pol(170, 0.46, PROM), pol(182, 0.36, 4.3), pol(190, 0.22, 6.2), pol(202, 0.09, 8)]);
    add('link3', 'lane', 6, [pol(202, -0.24, 8.8), pol(212, -0.15, 10), pol(221, -0.04, 11.6), pol(232, 0.05, 13)]);
    add('link4', 'lane', 6, [pol(232, 0.32, 15.5), pol(243, 0.23, 16.5), pol(251, 0.13, 17.4), pol(264, 0.04, 18)]);
    add('link5', 'lane', 6, [pol(264, -0.42, 25), [-1330, -116, 26], [-1303, -106, 25.5]]);
    add('endsN', 'lane', 6, [pol(202, -1.1, 25), [-1520, -188, 27], [-1531, -202, 29.4], [-1517, -214, 31.8], [-1500, -216, 33], pol(232, -1.1, 33.5)]);
    add('endsS', 'lane', 6, [pol(202, 1.1, 24), [-1516, 134, 26.4], [-1521, 150, 28.6], [-1506, 160, 30.6], pol(232, 1.1, 32), [-1470, 156, 34], [-1456, 166, 35.5]]);
    // ---- white village: lanes along the contours
    const W = (x, z, y) => [x + 6 * Math.sin(z * 0.043) + 3 * Math.sin(z * 0.11), z, y];
    add('white1', 'lane', 6, [[-1482, -436, 37], [-1506, -446, 35.5], [-1530, -440, 33.8], [-1540, -418, 32], [-1536, -390, 30.2], [-1542, -362, 29.5], [-1535, -334, 30], [-1540, -306, 31.5], [-1536, -280, 33.5], [-1521, -260, 35.5], [-1512, -238, 35.5], [-1500, -216, 33]]);
    add('white2', 'lane', 6, [[-1450, -459, 33.5], [-1452, -432, 36], [-1462, -402, 38.5], [-1456, -372, 40.8], [-1462, -342, 43], [-1484, -322, 45]]);
    add('white3', 'lane', 6, [[-1457, -424, 36.6], [-1432, -430, 34.5], [-1402, -424, 31.5], [-1384, -400, 29], [-1390, -370, 29.5], [-1386, -342, 31.5], [-1404, -320, 33.5], [-1428, -314, 36.5], [-1448, -298, 40], [-1474, -292, 45]]);
    add('white4', 'lane', 6, [[-1452, -256, 42.5], [-1482, -246, 40], [-1504, -250, 37], [-1519, -262, 35.3]]);
    add('hotelN', 'lane', 6, [[-1531, -440, 33.8], [-1540, -458, 34], [-1533, -480, 34.5], [-1520, -500, 35], [-1494, -514, 34.4], [-1462, -512, 33], [-1434, -524, 31], [-1410, -518, 29.5], [-1392, -496, 28]]);
    add('white5', 'lane', 6, [[-1404, -231, 38.2], [-1392, -254, 36.4], [-1370, -272, 34.6], [-1366, -304, 32.6], [-1386, -342, 31.5]]);
    // ---- hill town: a lane that winds up to the cathedral, and the ring round it
    add('hill1', 'lane', 6.5, [[-1330, 200, 34], [-1354, 199, 36.5], [-1384, 193, 39.5], [-1416, 200, 43], [-1440, 220, 46], [-1456, 250, 49], [-1456, 284, 52], [-1440, 312, 54], [-1420, 328, 55]]);
    add('hill2', 'lane', 6, [[-1420, 285, 56], [-1428, 262, 56], [-1414, 240, 55.6], [-1386, 233, 55], [-1354, 238, 54], [-1334, 262, 54], [-1330, 292, 54.4], [-1340, 320, 55], [-1366, 333, 55.4], [-1396, 335, 55.4], [-1420, 328, 55], [-1430, 306, 55.8], [-1420, 285, 56]]);
    add('hill3', 'lane', 6, [[-1366, 333, 55.4], [-1362, 350, 55], [-1372, 370, 54.5]]);
    add('hill4', 'lane', 6, [[-1505, 262, 44.2], [-1488, 252, 45.4], [-1472, 258, 47.4], [-1456, 254, 49.3]]);
    add('hill5', 'lane', 6, [[-1334, 262, 54], [-1316, 272, 51.6], [-1306, 292, 49], [-1300, 316, 48.6], [-1296, 328, 49.2]]);
    add('hill6', 'lane', 6, [[-1384, 193, 39.5], [-1396, 172, 38], [-1420, 166, 36.8], [-1440, 172, 36], [-1457, 168, 35.5]]);
    add('valley', 'lane', 6, [[-1318, 104, 22.5], [-1346, 112, 24], [-1372, 128, 26], [-1396, 146, 28.5], [-1408, 134, 28.8], [-1408, 114, 28]]);
    // ---- round the brick church
    add('church', 'lane', 6, [[-1337, 48, 20.5], [-1314, 52, 20.8], [-1288, 48, 21], [-1270, 28, 21], [-1268, 0, 21], [-1278, -24, 21.6], [-1297, -36, 22.2]]);
    // ---- clifftop hotel in the south
    add('hotelS', 'lane', 6, [[-1497, 238, 42.4], [-1514, 230, 41.6], [-1530, 226, 40.6], [-1541, 208, 38.6], [-1534, 188, 36.6], [-1546, 170, 34.8], [-1564, 154, 32.6], [-1548, 140, 30.6], [-1521, 146, 28.4]]);
    // ---- coast roads
    add('coastN', 'main', 10, [[-704, -1504, 20.1], [-760, -1500, 20.6], [-830, -1492, 21], [-900, -1494, 21], [-980, -1480, 20.5], [-1060, -1470, 20], [-1150, -1456, 18.5], [-1230, -1440, 15.5], [-1300, -1408, 12.5], [-1356, -1362, 10.5], [-1394, -1300, 9.4], [-1414, -1230, 8.6], [-1420, -1150, 8.4], [-1424, -1070, 7.4], [-1428, -990, 5.8], [-1412, -910, 4.6], [-1376, -840, 3.8], [-1332, -776, 4.4], [-1300, -716, 7], [-1288, -660, 10.6], [-1300, -610, 14]], { out: true });
    add('coastS', 'main', 10, [[-1486, 332, 49.8], [-1510, 350, 48], [-1534, 376, 46], [-1552, 412, 43.6], [-1566, 460, 41], [-1577, 520, 38.4], [-1584, 600, 35.4], [-1588, 700, 32], [-1589, 800, 29], [-1589, 900, 26.4], [-1589, 1000, 24], [-1586, 1090, 22], [-1566, 1168, 20.4], [-1520, 1234, 18.8], [-1450, 1284, 17], [-1366, 1318, 15], [-1270, 1344, 13], [-1170, 1358, 11.4], [-1070, 1362, 10], [-970, 1362, 9], [-880, 1374, 8.6], [-800, 1400, 9], [-730, 1436, 9.8], [-660, 1466, 10.6], [-600, 1482, 10.8], [-560, 1488, 10.75]], { out: true, deck: true });
    // ---- moles (on foot)
    add('moleS', 'mole', 6, [[-1592, 108, 2.9], [-1630, 104, 2.8], [-1664, 86, 2.8], [-1688, 56, 2.8], [-1698, 20, 2.8]], { turn: 'b' });
    add('moleN', 'mole', 6, [[-1612, -170, 4], [-1640, -170, 3.2], [-1670, -152, 2.8], [-1688, -122, 2.8], [-1692, -92, 2.8]], { turn: 'b' });

    // ---- in the harbour: three jetties and two slipways (the way out of the water)
    for (const [n, a] of [['jettyN', -0.44], ['jetty', -0.07], ['jettyS', 0.6]]) add(n, 'pier', 2.8, [pol(166, a, PROM), pol(159, a, 2.2), pol(152, a, 1.5), pol(130, a, 1.5), pol(108, a, 1.5)], { turn: 'ab' });
    for (const [n, a] of [['slipN', -0.8], ['slipS', 0.8]]) add(n, 'pier', 5, [pol(166, a, PROM), pol(161, a, 2.6), pol(150, a, 0.4), pol(138, a, -2)], { turn: 'ab' });

    // ---- squares: x, z, radius, height wanted, name, what stands on it
    const sq = (id, x, z, r, y, zh, en, o = {}) => Q.push({ key: id, x, z, r, y, zh, en, ...o });
    sq('cathedral', -1423, 285, 17, 56, '大教堂廣場', 'Cathedral Square'); sq('market', -1430, 4, 15, PROM, '港口市集廣場', 'Market Quay', { flat: true });
    sq('brick', -1316, 42, 11, 20.7, '紅磚教堂前庭', 'Brick Church Court'); sq('blue', -1557, -304, 10, 25, '藍頂教堂平台', 'Blue Dome Terrace', { foot: true });
    sq('mills', -1532, -236, 11, 36.5, '風車觀景台', 'Windmill Lookout', { foot: true }); sq('white', -1490, -322, 10, 45, '白村噴泉廣場', 'White Village Fountain');
    sq('south', -1452, 356, 11, 53, '南端觀景台', 'South Lookout'); sq('north', ...pol(232, -0.8).slice(0, 2), 10, 26.5, '北門小廣場', 'North Gate Square');
    sq('wash', ...pol(202, 0.8).slice(0, 2), 9, 18.8, '洗衣池廣場', 'Washhouse Square'); sq('palms', ...pol(264, -0.7).slice(0, 2), 8.5, 30, '橄欖廣場', 'Olive Square');
    sq('lemon', -1390, -386, 9, 29.2, '檸檬廣場', 'Lemon Square'); sq('well', -1384, 193, 8.5, 39.5, '古井廣場', 'Old Well Square');
    // Turning places at the ends of lanes.
    sq('fort', -1604, -166, 10, 4, '海防堡壘', 'Sea Fort', { turn: true }); sq('light', -1592, 108, 10, PROM, '南堤廣場', 'South Mole', { turn: true, flat: true });
    sq('hotelN', -1520, -500, 8.5, 35, '北崖飯店', 'North Cliff Hotel'); sq('hotelS', -1530, 226, 8.5, 40.6, '南崖飯店', 'South Cliff Hotel');
    sq('valley', -1408, 114, 8, 28, '谷底小廣場', 'Valley Court', { turn: true });
    sq('lamp', -1698, 20, 6.5, 2.8, '燈塔', 'Lighthouse', { foot: true }); sq('horn', -1692, -92, 5.5, 2.8, '北堤燈', 'North Mole Light', { foot: true });
    return { streets: S, squares: Q };
}
// Stair lanes that run along the slope or down a cliff, with the heights wanted.
export function contours() {
    const S = [], add = (n, w, c, o = {}) => S.push({ n, k: 'step', w, c, ...o });
    const W = [[-1566, 0], [-1514, 2], [-1424, 4]], wx = (i, z) => W[i][0] + 6 * Math.sin(z * 0.043 + W[i][1]) + 3 * Math.sin(z * 0.11 + i);
    const run = (i, z0, z1, y) => { const P = [], n = Math.round(Math.abs(z1 - z0) / 17); for (let k = 0; k <= n; k++) { const z = lerp(z0, z1, k / n); P.push([wx(i, z), z, y(k / n)]); } return P; };
    add('wLow', 3.4, [[-1541, -424, 32.4], [-1556, -420, 27], ...run(0, -402, -322, t => 21 - 3 * Math.sin(t * 3.1)), [-1559, -306, 24.6]]);
    add('wLow2', 3.4, [[-1557, -302, 24.8], [-1566, -286, 22], [-1566, -268, 23], [-1558, -252, 28], [-1545, -240, 34], [-1534, -236, 36]]);
    add('wMid', 3.2, [[-1517, -444, 34.6], ...run(1, -424, -262, t => 36.5 + 3 * Math.sin(t * 3.1)), [-1512, -248, 36.6]]);
    add('wEast', 3.2, [[-1432, -429, 34.5], ...run(2, -408, -330, t => 36 - 1.5 * Math.sin(t * 3.1)), [-1428, -315, 36.5]]);
    add('ringStep', 3.2, [[-1318, 214, 43], [-1345, 219, 46], [-1383, 212, 47], [-1412, 219, 49], [-1430, 236, 51], [-1439, 262, 52.5], [-1438, 286, 54], [-1430, 304, 55.4]]);
    add('ringStep2', 3.2, [[-1318, 214, 43], [-1308, 238, 45.5], [-1304, 262, 48], [-1296, 282, 47]]);
    add('ringStep3', 3.2, [[-1434, 316, 54.6], [-1444, 334, 54], [-1424, 350, 54.4], [-1396, 353, 54.6], [-1364, 349, 55]]);
    add('ringStep4', 3.2, [[-1362, 347, 55], [-1334, 342, 53.4], [-1318, 326, 51.4], [-1303, 312, 48.8]]);
    add('v1', 3.4, [[-1338, 56, 20.5], [-1352, 72, 21], [-1362, 92, 23], [-1364, 122, 25.4]]); add('v3', 3.2, [[-1372, 128, 26], [-1366, 150, 31], [-1376, 172, 36], [-1380, 193, 39.4]]);
    add('v6', 3.2, [[-1402, 140, 28.7], [-1420, 146, 32], [-1430, 156, 35], [-1426, 167, 36.5]]);
    add('w6', 3, [[-1428, -314, 36.6], [-1420, -286, 38], [-1428, -262, 39.5], [-1424, -243, 40]]);
    add('cliff', 3.2, [[-1566, -276, 22.4], [-1575, -256, 21], [-1570, -230, 22], [-1556, -212, 25], [-1542, -206, 28], [-1531, -202, 29.4]]);
    add('orchard', 3.2, [[-1303, -106, 25.5], [-1282, -112, 21], [-1262, -96, 17.5], [-1258, -66, 17.4], [-1266, -40, 20], [-1277, -22, 21.5]]);
    add('orchard2', 3.2, [[-1322, -148, 29], [-1300, -156, 24.5], [-1278, -140, 20.5], [-1272, -108, 19.4]]);
    add('orchard3', 3.2, [[-1366, -304, 32.6], [-1346, -300, 28], [-1334, -274, 26.5], [-1340, -244, 28.5], [-1334, -214, 30], [-1340, -174, 31.4]]);
    // down to the coves, zig-zag on the cliff
    add('coveS', 3.2, [[-1503, 276, 45.2], [-1518, 282, 41], [-1526, 300, 34], [-1520, 318, 27.5], [-1531, 334, 21], [-1543, 322, 15.5], [-1542, 304, 9.5], [-1553, 296, 5.4], [-1562, 302, 3.6]], { turn: 'b' });
    add('coveN', 3.2, [[-1527, -500, 34.8], [-1540, -492, 31], [-1552, -478, 25.5], [-1562, -470, 20.5], [-1574, -476, 15], [-1572, -490, 10], [-1580, -502, 5.2], [-1590, -510, 1.8]], { turn: 'b' });
    return S;
}
// Stair lanes across the slope: [from, to, width]; resort_plan.mjs moves the far end along its street until the flight is not too steep.
export function links(rnd) {
    const S = [], add = (n, a, b, w = 3) => S.push({ n, a, b, w }), rr = (a, b) => a + (b - a) * rnd(), R = [170, 202, 232, 264], xz = p => p.slice(0, 2);
    for (let i = 0; i < 3; i++) for (let a = -1.0 + i * 0.03; a < 1.06; a += rr(0.10, 0.135)) { if (i === 0 && Math.abs(a) > 0.92 || i === 2 && a > 0.2 && a < 0.5) continue; add('h' + i, xz(pol(R[i], a)), xz(pol(R[i + 1], a)), i ? 3.2 : 3.4); }
    for (const a of [-0.86, -0.62, -0.2, -0.06, 0.08]) add('h3', xz(pol(264, a)), xz(pol(306, a)), 3.2);
    for (const z of [-398, -370, -342]) add('w0', [-1539, z], [-1564, z + 8]);
    add('w0', [-1539, -312], [-1557, -304]); add('w0', [-1538, -286], [-1564, -278]); add('w0', [-1521, -262], [-1532, -236]);
    for (const z of [-418, -388, -360, -332, -302, -276]) add('w1', [-1538, z], [-1514, z - 10]);
    for (const z of [-414, -386, -358, -328, -300, -272]) add('w2', [-1514, z], [-1494, z + rr(-5, 5)]);
    for (const z of [-416, -378, -350]) add('w3', [-1499, z], [-1458, z + rr(-5, 5)]);
    for (const z of [-406, -376, -348]) add('w4', [-1458, z], [-1424, z + rr(-3, 3)]);
    for (const z of [-402, -368, -338]) add('w5', [-1424, z], [-1388, z + rr(-4, 4)]);
    add('w7', [-1424, -275], [-1392, -254]); add('w8', [-1370, -272], [-1362, -196], 3.2); add('w9', [-1478, -514], [-1462, -466]); add('w9', [-1430, -524], [-1424, -478]);
    const C = CATH, cp = (r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
    for (const a of [-1.95, -1.35, -0.75, -2.55, 2.75]) add('hr', cp(52, a), cp(72, a));
    for (const a of [-2.2, -1.62, -1.1]) add('hs', cp(72, a), cp(91, a));
    for (const a of [1.85, 0.75, 1.4]) add('hr', cp(50, a), cp(70, a)); for (const a of [1.95, 1.62, 0.95]) add('hs', cp(68, a), cp(86, a));
    for (const a of [-0.42, -0.1]) add('hr', cp(52, a), cp(78, a)); for (const a of [-0.5, -0.2]) add('hs', cp(76, a), cp(98, a));
    for (const [z, x] of [[238, -1458], [278, -1458], [302, -1448], [212, -1432]]) add('hw', [-1502, z + 4], [x, z]);
    add('v2', [-1396, 146], [-1396, 172], 3.4); add('v4', [-1410, 112], [-1424, 96]); add('v5', [-1360, 118], [-1338, 150]); add('v7', [-1540, 206], [-1490, 214]); add('v8', [-1548, 142], [-1534, 186]);
    return S;
}

// ---- joining ends and solving heights
const proj = (P, x, z) => { let best = { d: Infinity }; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - t * dx, z - a[2] - t * dz); if (d < best.d) best = { d, i: i - 1, t, x: a[0] + t * dx, z: a[2] + t * dz, y: a[1] + t * (b[1] - a[1]) }; } return best; };
export { proj };
export const GRADE = { main: 0.09, prom: 0.03, lane: 0.098, mole: 0.03, step: 0.52, pier: 0.24 };
export function solve(streets, squares, iterations = 2500) {
    // unknowns: the heights of every sample
    const N = []; for (const s of streets) { s.at = N.length; for (const p of s.p) N.push({ x: p[0], z: p[2], y: p[1], w: s.p.length, fix: !!s.fix, s }); }
    const sq = squares.map(q => { const n = { x: q.x, z: q.z, y: q.y, fix: !!q.flat, w0: 0.02 }; N.push(n); return n; });
    // The inner wheel track of a bend is shorter than the centre line: there the centre line rises more gently.
    const inner = (s, i) => { const a = s.p[Math.max(0, i - 3)], b = s.p[i - 1], c = s.p[i], d = s.p[Math.min(s.p.length - 1, i + 2)], u = Math.atan2(b[0] - a[0], b[2] - a[2]), v = Math.atan2(d[0] - c[0], d[2] - c[2]), l = Math.hypot(d[0] - a[0], d[2] - a[2]) || 1, turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) / l; return i > 2 ? Math.max(0.5, 1 - 0.75 * (s.half ?? s.w / 2) * turn * 1.3) : 1; };
    const grade = [], same = [];
    for (const s of streets) for (let i = 1; i < s.p.length; i++) grade.push([s.at + i - 1, s.at + i, Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][2] - s.p[i - 1][2]) * GRADE[s.k] * (s.k === 'lane' || s.k === 'main' ? inner(s, i) : 1)]);
    // inside a square, and inside a wider or earlier street, a sample lies on that surface
    const rank = s => ({ prom: 4, main: 3, lane: 2, mole: 2, step: 0, pier: -1 })[s.k];
    streets.forEach((s, si) => s.p.forEach((p, i) => {
        squares.forEach((q, k) => { if (Math.hypot(p[0] - q.x, p[2] - q.z) < q.r + 0.4) same.push([s.at + i, streets.length ? N.length - squares.length + k : 0, -1, 0]); });
        streets.forEach((o, oi) => {
            if (o === s || rank(o) < rank(s) || rank(o) === rank(s) && oi > si) return;
            const b = o.box ||= [Math.min(...o.p.map(q => q[0])), Math.max(...o.p.map(q => q[0])), Math.min(...o.p.map(q => q[2])), Math.max(...o.p.map(q => q[2]))];
            if (p[0] < b[0] - 9 || p[0] > b[1] + 9 || p[2] < b[2] - 9 || p[2] > b[3] + 9) return;
            const q = proj(o.p, p[0], p[2]);
            if (q.d < o.w / 2 + 0.6) same.push([s.at + i, o.at + q.i, o.at + q.i + 1, q.t]);
        });
    }));
    for (const s of streets) if (s.flat) for (let i = 0; i < s.p.length; i++) if (Math.abs(s.p[i][1] - PROM) < 0.02) N[s.at + i].fix = true;
    const want = N.map(n => n.y);
    let worst = 0;
    for (let it = 0; it < iterations; it++) {
        const pull = 0.02 * (1 - it / iterations) ** 2; worst = 0;
        if (it < iterations * 0.8) { N.forEach((n, i) => { if (!n.fix) n.y += pull * (want[i] - n.y); });
            for (const s of streets) for (let i = 1; i < s.p.length - 1; i++) { const n = N[s.at + i]; if (!n.fix) n.y += 0.2 * ((N[s.at + i - 1].y + N[s.at + i + 1].y) / 2 - n.y); } }
        for (const [a, b, m] of grade) { const A = N[a], B = N[b], d = B.y - A.y, e = Math.abs(d) - m; if (e <= 0) continue; worst = Math.max(worst, e / m); const q = Math.sign(d) * e * 0.5; if (!A.fix) A.y += B.fix ? 2 * q : q; if (!B.fix) B.y -= A.fix ? 2 * q : q; }
        for (const [a, b, c, t] of same) { const A = N[a], B = N[b], y = c < 0 ? B.y : B.y + t * (N[c].y - B.y), d = y - A.y, light = A.s && (A.s.k === 'step' || A.s.k === 'pier') ? 1 : 0.5; if (!A.fix) A.y += d * light; if (light < 1 && !B.fix) { B.y -= d * (c < 0 ? 0.12 : 0.5 * (1 - t)); if (c >= 0 && !N[c].fix) N[c].y -= d * 0.5 * t; } else if (A.fix && !B.fix) B.y -= d * 0.5; }
    }
    streets.forEach(s => s.p.forEach((p, i) => { p[1] = N[s.at + i].y; }));
    squares.forEach((q, i) => { q.y = sq[i].y; });
    return { worst, coupled: same.length };
}
