// T-051 stage 1: Palm Harbour, the shore between the bay city and Golden Shore, as numbers: the line of the district, its
// streets, roundabouts and parks. x grows to the east, z to the south, metres.
const hyp = Math.hypot;
export const catmull = (P, step = 9) => {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
        const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(hyp(c[0] - b[0], c[1] - b[1]) / step));
        for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); }
    }
    out.push(P.at(-1).slice()); return out;
};
const foot = (P, [x, z]) => { let best = 1e9, r = null; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), d = hyp(x - a - dx * t, z - b - dz * t); if (d < best) { best = d; r = [a + dx * t, b + dz * t]; } } return r; };

// Pieces of street that Golden Shore gets where a dead end of it meets the district (westcoast/net.js adds them to its own
// streets, only with ?east=1): from the last point of that street over the edge. [id, points]
export const JOINTS = [['e5', [[1081, 1755], [1084.5, 1772], [1086.6, 1790], [1087, 1803]]], ['e88', [[1536, 1788], [1534.6, 1804], [1534.4, 1822], [1536, 1837]]], ['e80', [[1593, 1789], [1592, 1806], [1593.4, 1822], [1596, 1836]]]];
export const JOINT_STREETS = JOINTS.map(([id, p]) => ({ id, k: 'street', half: 3.5, p: catmull(p) }));
const joint = id => JOINTS.find(j => j[0] === id)[1];

// k: ave | drive | street; half = half width of the carriageway; from / to: the street an end lies on; skip: this much of the
// start is Golden Shore's own piece (the ribbon is drawn there); median: half width of the planted strip; sea: width of the
// promenade on its right side (seen along the points).
const S = [], P = {};
// out: the direction in which the older road goes on from the end; the last 3 m lie in it.
const put = (id, k, half, p, o = {}) => { if (o.from) p = [foot(P[o.from], p[0]), ...p.slice(1)]; if (o.to) p = [...p.slice(0, -1), foot(P[o.to], p.at(-1))]; const lead = o.joint ? joint(o.joint) : null, q = catmull(lead ? [...lead.slice(-2), ...p] : p); P[id] = lead ? [...catmull(lead).slice(0, -Math.max(1, Math.round(hyp(lead.at(-1)[0] - lead.at(-2)[0], lead.at(-1)[1] - lead.at(-2)[1]) / 9)) - 1), ...q] : q; if (o.out) { const e = p.at(-1), l = P[id]; while (hyp(l.at(-2)[0] - e[0], l.at(-2)[1] - e[1]) < 7) l.splice(-2, 1); l.splice(-1, 0, [e[0] - 3 * o.out[0], e[1] - 3 * o.out[1]]); } S.push({ id, k, half, p: P[id], ...o, skip: lead ? lead.slice(1).reduce((n, v, i) => n + hyp(v[0] - lead[i][0], v[1] - lead[i][1]), 0) : 0 }); };
put('shore', 'ave', 10, [[1488, 2288], [1498, 2293], [1520, 2292], [1560, 2276], [1640, 2238], [1716, 2196], [1786, 2146], [1848, 2090], [1899, 2030], [1941, 1968], [1976, 1904], [2006, 1838], [2029, 1772], [2031, 1720], [2022.5, 1693.1]], { median: 1.5, sea: 7.5, half0: 8, out: [-0.447, -0.894] });
put('avenue', 'ave', 8, [[1303, 2088.8], [1315, 2096], [1340, 2100], [1368, 2095], [1402, 2083], [1470, 2061], [1550, 2050], [1640, 2048], [1728, 2036], [1800, 2008], [1866, 1968], [1938, 1964]], { to: 'shore', half0: 5.4 });
put('drive', 'drive', 5, [[1090, 1818], [1108, 1838], [1150, 1853], [1230, 1868], [1330, 1884], [1430, 1906], [1520, 1928], [1610, 1937], [1700, 1922], [1778, 1884], [1842, 1826], [1874, 1766], [1897.2, 1733.5]], { joint: 'e5', half1: 17, out: [0.665, -0.747] });
put('ridge', 'street', 3.5, [[1540, 1850], [1554, 1882], [1584, 1932]], { joint: 'e88', to: 'drive' });
put('crest', 'street', 3.5, [[1602, 1850], [1622, 1886], [1672, 1928]], { joint: 'e80', to: 'drive' });
put('almond', 'street', 3.6, [[1228, 1868], [1262, 1922], [1328, 1980], [1370, 2032], [1392, 2085]], { from: 'drive', to: 'avenue' });
put('olive', 'street', 3.6, [[1384, 1896], [1398, 1946], [1424, 2004], [1444, 2069]], { from: 'drive', to: 'avenue' });
put('citron', 'street', 4.2, [[1500, 1923], [1496, 1984], [1492, 2058], [1498, 2130], [1516, 2204], [1548, 2274]], { from: 'drive', to: 'shore' });
put('terrace', 'street', 4.2, [[1626, 1936], [1614, 1988], [1612, 2049], [1626, 2112], [1654, 2170], [1692, 2210]], { from: 'drive', to: 'shore' });
put('marina', 'street', 4.2, [[1732, 1908], [1736, 1968], [1740, 2034], [1766, 2084], [1814, 2124]], { from: 'drive', to: 'shore' });
put('court', 'street', 3.6, [[1331, 1983], [1400, 1984], [1494, 1990], [1614, 1990], [1735, 1972], [1804, 1938], [1862, 1892], [1912, 1868], [1931, 1856], [1936.6, 1840]], { from: 'almond', half1: 5, out: [0.027, -1] });
put('breeze', 'street', 3.6, [[1868, 1888], [1908, 1908], [1974, 1908]], { from: 'court', to: 'shore' });
// The upper lane, behind the villas of the drive: a second row of plots between them and Golden Shore.
put('hibiscus', 'street', 3.6, [[1098, 1829], [1120, 1813], [1160, 1809], [1230, 1822], [1312, 1834], [1410, 1854], [1470, 1863], [1548, 1870], [1580, 1873], [1611, 1870], [1645, 1879], [1680, 1874], [1715, 1861], [1752, 1843], [1798, 1836], [1838, 1832]], { from: 'drive', to: 'drive' });
export const STREETS = S;
export const NAMES = { shore: ['Palm Harbour Boulevard', '棕櫚港大道'], avenue: ['Lantana Avenue', '馬纓丹大街'], drive: ['Bougainvillea Drive', '九重葛路'], ridge: ['Ridge Lane', '山脊巷'], crest: ['Crest Lane', '嶺頂巷'], almond: ['Almond Street', '杏仁街'], olive: ['Olive Street', '橄欖街'], citron: ['Citron Street', '香櫞街'], terrace: ['Terrace Street', '露臺街'], marina: ['Marina View Street', '望港街'], court: ['Court Street', '庭院街'], breeze: ['Breeze Street', '微風街'], hibiscus: ['Hibiscus Lane', '朱槿巷'] };
// Roundabouts on the boulevard: [streets that meet there, radius of the outer kerb, radius of the island].
export const ROUNDS = [['terrace', 'shore', 20, 8.5], ['avenue', 'shore', 20, 8.5]];
export const PARKS = [{ x: 1566, z: 2168, r: 38 }, { x: 1722, z: 2134, r: 27 }, { x: 1398, z: 2136, r: 24 }];

// The line of the district, clockwise as seen on the map: Golden Shore's own corners, the three roads that end here, the sea
// side of the boulevard, the paved line of the bay city.
const sea = (() => { const p = P.shore, out = []; for (let i = 2; i < p.length - 2; i++) { const a = p[i - 1], b = p[i + 1], l = hyp(b[0] - a[0], b[1] - a[1]), o = 24; out.push([p[i][0] - (b[1] - a[1]) / l * o, p[i][1] + (b[0] - a[0]) / l * o]); } return out; })();
const W = [[1071.4, 1800.6], [1088.6, 1800.6], [1113.7, 1785.7], [1124, 1764], [1138.9, 1751.4], [1273.7, 1790.3], [1348, 1804], [1481.7, 1806.3], [1493.1, 1810.9], [1514.9, 1829.1], [1533.1, 1834.9], [1664.6, 1832.6], [1687.4, 1823.4], [1729.7, 1817.7], [1760.6, 1792.6], [1773.1, 1789.1], [1802.9, 1786.9], [1818.9, 1778.9], [1841.7, 1745.7]];
const B = [[1424.5, 2212], [1409.5, 2193.2], [1390, 2180.7], [1369, 2178.6], [1360, 2172], [1322, 2124], [1306, 2097], [1319, 2066], [1288, 2012], [1190, 1948], [1110, 1896]];
// Where an older road goes on the line lies square across it, 5 cm inside of the end of the street: o metres to the right.
const cap = (p, end, o) => { const a = end ? p.at(-1) : p[0], b = end ? p.at(-2) : p[1], l = hyp(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, d = end ? -1 : 1; return [a[0] + u * 0.05 - v * d * o, a[1] + v * 0.05 + u * d * o]; };
export const EDGE = [...W, [1862, 1725.3], cap(P.drive, 1, -20), cap(P.drive, 1, 20), cap(P.court, 1, -14), cap(P.court, 1, 14), [1990, 1770], cap(P.shore, 1, -16), cap(P.shore, 1, 19), ...sea.slice().reverse(), cap(P.shore, 0, 20), cap(P.shore, 0, -14), [1482, 2266], [1462, 2246], [1446, 2224], ...B, [1062, 1863.6]];
// Outer line of the promenade: like the edge, but this far from the middle of the boulevard.
export const LINES = { west: W.length, sea: sea.length };
export const CENTRES = { heart: [1650, 2050], north: [1250, 1860] };
