// T-050 stage 2 (?uptown=1): the plan of the uptown quarter, the villa road and the brook park as points on the map.
// tools/world2/uptown_bake.mjs lays the ground to it (data.js); land.js makes streets of it. World metres, +x east, +z south.
export const MINSTER = { x: -606, z: 853, loop: 22, front: 33, back: 43.5, church: -654 };       // the round church square: its lane, the arcades
const ring = (c, r, n) => Array.from({ length: n }, (_, k) => [c.x + r * Math.cos(k / n * 2 * Math.PI), c.z + r * Math.sin(k / n * 2 * Math.PI)]);
// id, kind, points, options: h half carriageway, b building line, g steepest grade, name [English, Chinese].
export const LINES = [
    ['rampart', 'street', [[-553, 742], [-553, 853], [-553, 930], [-553, 1008], [-553, 1093], [-553, 1150], [-553, 1218], [-553, 1288]], { h: 3.5, b: 7.6, name: ['Rampart Street', '城牆街'] }],
    ['quay-west', 'street', [[-548, 580.6], [-560, 575.6], [-580, 565.5], [-606, 552], [-640, 535], [-668, 521]], { h: 4.5, b: 10, name: ['Quai of Willows', '柳樹堤街'] }],
    ['ring-out', 'street', [[-668, 521], [-686, 570], [-703, 640], [-714, 710], [-721, 780], [-726, 850], [-738, 915], [-756, 985], [-768, 1055], [-764, 1120], [-742, 1175], [-690, 1212], [-620, 1222], [-553, 1218]], { name: ['Upper Ring', '上環街'] }],
    ['ring-in', 'street', [[-553, 742], [-600, 738], [-645, 752], [-675, 790], [-687, 845], [-692, 900], [-690, 950], [-668, 992], [-622, 1012], [-553, 1008]], { name: ['Lower Ring', '下環街'] }],
    ['minster', 'lane', ring(MINSTER, MINSTER.loop, 20), { loop: true, h: 3.5, b: 6, name: ['Minster Square', '大教堂廣場'] }],
    ['minster-e', 'lane', [[-584, 853], [-570, 853], [-553, 853]], { h: 3.2, b: 6, name: ['Rose Lane', '玫瑰巷'] }],
    ['north-axis', 'street', [[-606, 831], [-606, 785], [-601, 738], [-603, 680], [-606, 620], [-606, 552]], { h: 3.6, b: 8, name: ['Chapter Street', '修士街'] }],
    ['south-axis', 'street', [[-606, 875], [-608, 940], [-614, 1012], [-618, 1095], [-620, 1152], [-620, 1222]], { h: 3.6, b: 8, name: ['Vintner Street', '酒商街'] }],
    ['south-west', 'lane', [[-621.6, 868.6], [-640, 890], [-664, 912], [-691.5, 918]], { h: 3.2, name: ['Cooper Lane', '桶匠巷'] }],
    ['westgate', 'street', [[-548, 1092], [-580, 1094], [-618, 1095], [-690, 1088], [-767, 1070]], { name: ['Westgate', '西門街'] }],
    ['tanner', 'lane', [[-553, 1150], [-620, 1152], [-690, 1149], [-752, 1154]], { h: 3.2, name: ['Barrel Lane', '酒桶巷'] }],
    ['south-parade', 'street', [[-764, 1120], [-788, 1180], [-774, 1238], [-720, 1276], [-640, 1288], [-553, 1288]], { name: ['South Parade', '南城大道'] }]
];
// Roads on open land.
export const OPEN = [
    ['park-street', 'street', [[-600, 204], [-602, 245], [-624, 290], [-662, 324], [-690, 352], [-700, 386], [-704, 420], [-702, 455], [-690, 492], [-668, 521]], { b: 7, g: 0.075, name: ['Brook Park Road', '河谷公園路'] }],
    ['villa-road', 'street', [[-722.5, 800], [-737, 810], [-747, 850], [-767, 905], [-793, 960], [-830, 1003], [-862, 1040], [-884, 1080], [-898, 1118], [-890, 1140], [-868, 1136], [-842, 1106], [-815, 1072], [-796, 1040], [-780, 1014], [-757.5, 1002]], { h: 3, b: 5, g: 0.08, name: ['Villa Road', '別墅道'] }]
];
// T-057 (?hill=1): from the bend of the villa road to the rim of this land, where the mountain road begins (../hill/line.js). A worker is told by its
// name (index.js): its address loses what follows the ? when the service worker answers from the cache.
export const HILL = !!globalThis.__HILL || typeof document === 'undefined' && / hill$/.test(globalThis.name || '');
if (HILL) OPEN.push(['hill-gate', 'street', [[-920, 1121], [-913.38, 1116.51], [-898, 1118]], { h: 4.2, b: 5.4, g: 0.1, name: ['Mountain Road', '盤山公路'] }]);
// The rim of this land crosses the mountain road aslant: before the street begins a wedge of land would lie on its paving. There the
// paving of ../hill/ground.js goes on, and this land has neither ground nor floor. Corners of that piece, metres into it.
const GATE = [-920, 1121, 0.828, -0.561], OPENING = [6, 4.68];
export const gateway = HILL ? [[0, 1], [0, -1], [-1, -1], [-1, 1]].map(([a, b]) => [GATE[0] + GATE[2] * OPENING[0] * a - GATE[3] * OPENING[1] * b, GATE[1] + GATE[3] * OPENING[0] * a + GATE[2] * OPENING[1] * b, 0]) : null;
export const inGateway = (x, z) => { const u = (x - GATE[0]) * GATE[2] + (z - GATE[1]) * GATE[3], v = (z - GATE[1]) * GATE[2] - (x - GATE[0]) * GATE[3]; return HILL && u < 0 && u > -OPENING[0] && Math.abs(v) < OPENING[1]; };
// Beside the mountain road the old crest stood on as a thin ridge: no higher than this there. hill/land.js has the same line.
export const lip = (x, z) => 82.6 - 0.105 * (z - 953) - 0.3 * Math.max(0, x + 926) + 0.7 * Math.max(0, 992 - z);
// Into the old town: up to its kerbs, and as lanes through two openings between its houses that were foot passages. What lies
// west of x -548 belongs to the quarter, the rest is laid by the old town itself (oldtown/land.js, join()).
export const JOINED = [
    ['join-quay', 'street', [[-548, 580.6], [-540, 583.6], [-534, 584.9]], { h: 4.5, b: 10 }],
    ['join-westgate', 'street', [[-548, 1092], [-541, 1090.4], [-536, 1088.9]], { h: 4, b: 8.5 }],
    ['join-rose', 'lane', [[-548, 853], [-540, 853], [-534.5, 851.3], [-530, 847.7], [-516.7, 836], [-504.5, 825.2], [-499, 823.1], [-484.7, 824.5], [-466.5, 822]], { h: 1.9, b: 3 }],
    ['join-barrel', 'lane', [[-548, 1150], [-541, 1150], [-529.7, 1148.7], [-513.4, 1146.6], [-497, 1143.6], [-487.8, 1141.7], [-481.6, 1144], [-474.2, 1153], [-466.8, 1162.1], [-460, 1162.7], [-441.6, 1153.9], [-420.9, 1144], [-410.5, 1139]], { h: 1.9, b: 3 }]
];
export const STUBS = [['rose-out', 'lane', [[-553, 853], [-548, 853]], { h: 1.9, b: 3 }], ['barrel-out', 'lane', [[-553, 1150], [-548, 1150]], { h: 1.9, b: 3 }]];
// The brook: from a spring at the foot of the mountain into the river above the weir: x, z, half width.
export const BROOK = [[-818, 522, 1.2], [-796, 516, 1.5], [-775, 504, 1.7], [-755, 487, 1.9], [-736, 474, 2.1], [-716, 466, 2.3], [-702, 455, 2.5], [-690, 440, 2.8], [-680, 424, 3.4], [-674, 409, 4.4]];
// Stone bridges: street, where on the map its middle is, length of the span, arches, level of the crown.
export const BRIDGES = [
    { id: 'river', street: 'park-street', x: -700, z: 388, half: 27, arches: 3, top: 8.7 },
    { id: 'brook', street: 'park-street', x: -702, z: 455, half: 13, arches: 1, top: 9 },
    { id: 'foot', a: [-749.4, 474.2], b: [-741.4, 485.9], wide: 1.5, rise: 0.75, arches: 1 }
];
// Gravel walks of the park.
export const PATHS = [
    [[-708, 428], [-728, 432], [-748, 444], [-757, 460], [-749.4, 474.2]], [[-741.4, 485.9], [-728, 492], [-712, 493], [-697, 489]],
    [[-741.4, 485.9], [-752, 504], [-742, 526], [-716, 541], [-692, 541], [-682, 541]], [[-697, 474], [-684, 475], [-673, 486], [-665, 500], [-658, 520]], [[-710, 446], [-724, 449], [-738, 452], [-757, 460]]
];
// Villas beside the villa road: metres from its start, side (1: right of the way from Upper Ring), kind.
export const VILLAS = [[62, 1, 0], [122, 1, 1], [178, -1, 2], [236, 1, 0], [292, -1, 1], [352, 1, 2], [432, 1, 1]];
// The platform of the wine estate inside the bend of the villa road: middle, way it looks, half length and depth, level, the
// opening of its gate along its back; the drive climbs from the road over `drive` metres.
export const ESTATE = { x: -860, z: 1090, ry: Math.PI / 3, hu: 23, hv: 15, level: 44.5, gate: [-22.2, -17.4], drive: 6.5 };
export const REGION = [[-548, 1304], [-548, 566], [-578, 548], [-604, 533], [-634, 512], [-652, 478], [-668, 446], [-688, 428], [-691, 409], [-716, 408], [-724, 411], [-765, 404], [-806, 402], [-836, 430], [-846, 490], [-832, 545], [-796, 585], [-760, 620], [-756, 700], [-790, 770], [-836, 850], [-884, 940], [-912, 1010], [-922, 1090], [-918, 1160], [-880, 1186], [-830, 1196], [-808, 1230], [-790, 1262], [-748, 1296], [-700, 1304]];
