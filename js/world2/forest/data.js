// T-045: the forest between downtown, the city in the north-east and the west-coast city, as data. Metres, x east, z south.
// Source: specs/T-045-ref/plan.json. Points were moved only where grade, radius or a join asked for it (README of the PR).
export const REGION = [[440, -640], [1900, -640], [1900, 260], [1750, 330], [1400, 395], [1100, 330], [700, 275], [440, -100]];

// Half widths: paved; the gravel verge beyond it is VERGE wide, the bank after that BANK.
export const VERGE = 3, BANK = 6;
// by class: paved half, offset of the edge line, steepest grade, window of the vertical curve (metres to each side)
export const CLASS = { highway: { half: 9, edge: 7, grade: 0.066, soft: 34 }, forest: { half: 6.5, edge: 4, grade: 0.105, soft: 17 } };
// from / to: how an end meets what is there. half: half width of the older road at that end, over: metres of the taper,
// dir: heading there (degrees, x towards z) so that no join has a kink. `with` / `not`: city flags an end depends on.
// tone: the paving there beside this one's, so that the colour changes over some fifty metres instead of at a line.
const OLD = [2.38, 2.33, 2.28];
export const ROADS = [
    { id: 'highway', cls: 'highway', p: [[360, -160], [440, -161], [540, -147], [640, -118], [760, -62], [900, -40], [1060, -15], [1220, 12], [1380, 48], [1520, 97], [1650, 152], [1745, 191.5], [1787, 218.5], [1822.989, 251.768]],
        from: { half: 7, over: 100, dir: 0, join: 'downtown', tone: [0.72, 0.66, 0.58] }, to: { half: 17, over: 110, dir: 48.9, join: 'I12–I15#159', tone: [1.0, 0.93, 0.86] }, wave: { from: 640, to: 1610, high: 2.7, long: 262 } },
    { id: 'touge', cls: 'forest', p: [[900, -40], [985, -105], [1075, -165], [1080, -227], [991, -285], [1004, -346], [1103, -353], [1136, -367], [1145, -402], [1126, -430], [1101, -457], [1102, -489], [1133, -513], [1226, -523], [1319, -479], [1432, -448], [1435, -412], [1353, -347], [1375, -285], [1485, -290], [1530, -235], [1560, -110]], on: 'river-east' },
    { id: 'lake', cls: 'forest', p: [[900, -40], [890, 60], [912, 145], [884, 222], [930, 283], [1000, 305], [1100, 312], [1205, 288], [1290, 230]], on: 'river-west' },
    { id: 'shore-east', cls: 'forest', p: [[1290, 230], [1345, 305], [1392.0155, 384.0155], [1408.857, 400.857]], to: { half: 5, over: 45, dir: 45, join: 'Farmgate–Solar Fields#11', tone: OLD } },
    { id: 'shore-link', cls: 'forest', p: [[818.3125, 288], [862, 281], [930, 283]], from: { half: 5, over: 45, dir: 0, join: 'Midvale–Solar Fields#0', tone: OLD } },
    { id: 'shore-west', cls: 'forest', p: [[716.8424, 272.5354], [742, 231], [784, 163], [826, 94], [867, 25], [900, -40]], from: { half: 5, over: 45, dir: -58.5, join: 'Midvale–I12#0', tone: OLD } },
    { id: 'tokyo-gate', cls: 'forest', p: [[532.3125, -304.9375], [604, -268], [674, -230], [743, -188], [806, -138], [863, -82], [900, -40]], from: { half: 6.5, over: 1, dir: 27.5 } },
    // Lies on the last metres of the street that comes from that city, so that the junction at its end is one surface.
    { id: 'tokyo-in', cls: 'forest', need: 'tokyo', half: 7.6, p: [[481.3, -328.4], [499.9, -319.8], [516.1, -312.3], [532.3125, -304.9375]], from: { half: 7.6, over: 1, dir: 24.8, join: 'tokyo street', tone: [2.2, 2.3, 2.4] }, to: { half: 7.6, over: 1, dir: 27.5 } },
    { id: 'tokyo-lane', cls: 'forest', p: [[782.0285, -526.0285], [759, -503], [720, -464], [680, -424], [634, -394], [587, -363], [532.3125, -304.9375]], from: { half: 5, over: 45, dir: 135, join: 'Sol Village–East Gate#0', tone: OLD } },
    { id: 'river-west', cls: 'forest', p: [[1560, -110], [1499, -59], [1442, -2], [1391, 49], [1320, 130], [1290, 230]], on: 'lake', bridge: true },
    { id: 'river-east', cls: 'forest', p: [[1560, -110], [1640, -32], [1720, 52], [1800, 136], [1867.548, 203.548]], back: 'touge', to: { half: 5, over: 45, dir: 46.4, join: 'Riverside–I15#55', tone: [1.13, 1.07, 0.96] } },
    { id: 'downtown-east', cls: 'forest', need: 'cbd', soft: 3, p: [[475, -291.571], [500, -298], [516, -301.4], [532.3125, -304.9375]], from: { half: 4, over: 30, dir: -12.9, join: 'downtown country road', tone: [0.62, 0.62, 0.64] } }
];
export const JUNCTIONS = [
    { id: 'I12', x: 900, z: -40, y: 9.7 }, { id: 'solarFields', x: 1290, z: 230, y: 15.3 }, { id: 'riverside', x: 1560, z: -110, y: 9 },
    { id: 'shoreT', x: 930, z: 283, y: 15.1 }, { id: 'eastGate', x: 532.3125, z: -304.9375, y: 5.21 }
];
// What the forest takes from the island's roads: whole pieces, and [id, points kept]: the part between an old town and the city end.
export const GONE = ['East–I12#0', 'I12–I15#0', 'I12–Sol#0', 'Solar Fields–I12#0', 'East Gate–I12#0', 'Riverside–Solar Fields#0', 'Riverside–Solar Fields#36', 'Riverside–Solar Fields#46', 'Riverside–I15#0', 'Farmgate–Solar Fields#21'];
export const STUBS = [['Midvale–I12#0', 'west', 4], ['Midvale–Solar Fields#0', 'west', 15], ['Sol Village–East Gate#0', 'tokyo', 17]];
export const TOWNS_GONE = ['riverside'];

export const LAKE = { x: 1095, z: 190, rx: 158, rz: 80, level: 13, deep: 7.5, rim: 14.9 };
// The concrete dam across the gap in the north-east: angles on the shore line (degrees), crest half width, height over the water.
export const DAM = { a0: -62, a1: -14, half: 2.6, over: 2.2 };
export const SUMMIT = { x: 1225, z: -430 };
export const RIDGES = [[1660, -300, 200, 150, 34], [1330, 270, 150, 170, 40], [840, 270, 120, 180, 30], [1000, -220, 140, 110, 14], [1560, 110, 170, 90, 16], [1010, 430, 220, 90, 20]];

// Signs: [Chinese, English]. All of them face the driver and are written here once (paint.js draws them, plan.js puts them up).
export const PLACES = { tokyo: ['東京城', 'Tokyo City'], west: ['金岸城', 'Golden Shore'], centre: ['市中心', 'Downtown'], i15: ['I15', 'East Coast'], summit: ['山頂', 'Summit'], lake: ['水庫', 'Reservoir'], forest: ['森林公路', 'Forest Highway'] };
