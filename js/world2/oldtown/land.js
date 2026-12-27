// T-032 L3b-2: the ground of the old town, the European city on the south bank of the great river (../river).
// Loaded by ../index.js only with ?world=2&cbd=1. Pure data and arithmetic: no THREE, no DOM, no random source;
// index.js, the worker and the Node checks share it. World metres, +x east, +z south; y is absolute.
//
//   ground(x, z)   level of the pavement: that of the river walk at the quay, up a slope to the hill of the dome
//   STREETS        centre lines with the half width of the carriageway (h) and of the building line (b)
//   floorAt        what one stands on: the pavement, or KERB lower on a carriageway
import { GRID } from '../grid.js';
import { TOP, south as bank, southSlope, RIVER2S } from '../river/plan.js';

export let south = bank;
export const KERB = 0.12, SINK = 0.5;                    // pavement above the road; terrain below the pavement
export let EDGE = { west: -548, east: 400, south: 1304 };
export let QUAY = { off: 35.5, from: 28, line: 46 };   // the quay street behind the river wall: its middle, where the city begins, the building line
export const FILES = ['oldtown/land.js', 'oldtown/index.js', 'oldtown/worker.js', 'oldtown/jobs.js', 'oldtown/plan.js', 'oldtown/names.js', 'oldtown/place.js', 'oldtown/mesh.js', 'oldtown/houses.js', 'oldtown/ground.js', 'oldtown/squares.js', 'oldtown/props.js', 'oldtown/solids.js', 'oldtown/material.js', 'oldtown/paint.js', 'shops.js', 'fountains.js'];
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Straight between a and b with ends rounded over r: gentler than smooth() for the same rise.
const ramp = (a, b, r, v) => { const f = t => t <= -r ? 0 : t >= r ? t : (t + r) * (t + r) / (4 * r); return (f(v - a) - f(v - b)) / (b - a); };

// ---- squares: centre, radius of the building line; the open middle of the plan
export let SQUARES = [
    { id: 'river', x: -92, z: 642, r: 72, name: 'River Square', zh: '河岸廣場' },
    { id: 'circus', x: -92, z: 838, r: 46, name: 'The Circus', zh: '圓環廣場' },
    { id: 'church', x: -326, z: 772, r: 46, name: 'Clock Tower Square', zh: '鐘樓廣場' },
    { id: 'market', x: 178, z: 748, r: 44, name: 'Market Hall Square', zh: '市場廣場' },
    { id: 'park', x: 182, z: 985, r: 116, name: 'Market Park', zh: '市集公園' },
    { id: 'crescent', x: -318, z: 985, r: 46, name: 'The Crescent', zh: '新月廣場' },
    { id: 'west', x: -458, z: 662, r: 25, name: 'Fig Tree Place', zh: '無花果小廣場' },
    { id: 'east', x: 322, z: 668, r: 23, name: 'Lantern Place', zh: '提燈小廣場' },
    { id: 'dome', x: -92, z: 1172, r: 103, name: 'Dome Hill', zh: '圓頂山丘' }
];
export let SQ = Object.fromEntries(SQUARES.map(s => [s.id, s]));

// ---- height of the pavement
export function ground(x, z) {
    let y = TOP + 10 * ramp(898, 1088, 24, z) - 3 * smooth(1200, 1330, z);
    y += 7 * smooth(286, 416, x) * smooth(765, 925, z) * (1 - 0.75 * smooth(940, 1130, z));      // the hillside in the east
    y += 6.2 * ramp(440, 548, 14, -x) * smooth(600, 660, z) * (1 - 0.5 * smooth(860, 1000, z));    // and in the west
    // The park is a gentle even lawn; squares are level.
    const p = SQ.park, d = Math.hypot(x - p.x, z - p.z);
    if (d < 176) y += (TOP + 3.35 + 0.022 * (z - p.z) - y) * smooth(176, 119, d);
    const c = SQ.crescent, e = Math.hypot(x - c.x, z - c.z);
    if (e < 92) y += (TOP + 3.9 + 0.036 * (z - c.z) - y) * smooth(92, 38, e);
    const w = SQ.west, f = Math.hypot(x - w.x, z - w.z);
    if (f < 64) y += (TOP + 1.3 - y) * smooth(64, 18, f);
    const h = SQ.dome, r = Math.hypot(x - h.x, z - h.z);
    if (r < 158) y += (TOP + 9.6 - y) * smooth(158, 104, r) + 8 * smooth(100, 50, r);
    return y;
}

// ---- streets. kind: axis, avenue, street, quay (all with a kerb), lane (setts, narrow walks)
const TYPE = { axis: [6, 16], avenue: [5, 11], street: [4, 8.5], lane: [3.5, 5.4], quay: [4.5, 10.5], ring: [5.5, 17] };
const quayAt = x => [x, south(x) + QUAY.off], arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [c.x + r * Math.cos(a), c.z + r * Math.sin(a)]; });
const range = (a, b, s) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => a + (b - a) * i / Math.round((b - a) / s));
const S = (id, kind, pts, o = {}) => ({ id, kind, h: o.h || TYPE[kind][0], b: o.b || TYPE[kind][1], pts, loop: !!o.loop, name: o.name || '' });
const HILL = 110;
export let STREETS = [
    S('quay', 'quay', range(-536, 384, 46).map(quayAt), { name: 'Quai of Lamps' }),
    S('arc', 'street', [quayAt(-186), ...arc(SQ.river, 94, 180, 0, 14), quayAt(2)], { b: 8, name: 'Arcade Row' }),
    S('axis-n', 'axis', [[-92, 736], [-92, 764], [-92, 810]], { name: 'Dome Avenue' }),
    S('circus', 'ring', arc(SQ.circus, 29, 0, 360, 24).slice(0, -1), { loop: true }),
    S('axis-s', 'axis', [[-92, 866], [-92, 940], [-92, 1010], [-92, 1172 - HILL]], { name: 'Dome Avenue' }),
    S('west-blvd', 'avenue', [[-119, 827], [-175, 809], [-228, 803], [-270, 786]], { name: 'Clockmaker Avenue' }),
    S('bridge-c', 'avenue', [quayAt(-325), [-324, 655], [-311, 700], [-284, 733], [-269, 772], [-276, 804], [-296, 850], [-312, 900], [-318, 937]], { name: 'Bellfounder Avenue' }),
    S('east-blvd', 'avenue', [[-65, 827], [-10, 810], [50, 790], [96, 772], [126, 783], [150, 798], [178, 804], [206, 797], [227, 776], [234, 748], [231, 716], [250, 682], [270, 648], quayAt(275)], { name: 'Marketgate Avenue' }),
    S('park-ave', 'avenue', [[178, 804], [180, 840], [182, 880]], { name: 'Parkgate' }),
    S('park-ring', 'street', arc(SQ.park, 105, 0, 360, 40).slice(0, -1), { loop: true, h: 4.5, b: 11, name: 'Park Ring' }),
    S('south-east', 'avenue', [[-74, 860], [-30, 888], [20, 915], [84, 948]], { b: 10, name: 'Orchard Avenue' }),
    S('south-west', 'avenue', [[-110, 860], [-160, 893], [-215, 926], [-279, 969]], { b: 10, name: 'Printer Avenue' }),
    S('west-street', 'street', [quayAt(-424), [-424, 650], [-420, 705], [-440, 762], [-468, 820], [-456, 885], [-404, 932], [-357, 968]], { name: 'Vine Street' }),
    S('east-street', 'street', [quayAt(368), [368, 680], [350, 742], [312, 792], [300, 850], [257, 911]], { name: 'Ferry Street' }),
    S('hill-street', 'street', [[312, 792], [350, 840], [380, 890], [405, 920]], { name: 'Hillcrest Road' }),
    S('park-east', 'street', [[287, 985], [330, 1008], [352, 1070], [330, 1150], [262, 1212], [160, 1240], [60, 1258], [-14, 1250]], { name: 'Terrace Street' }),
    S('park-south', 'street', [[182, 1090], [168, 1135], [118, 1168], [62, 1174], [-92 + HILL, 1172]], { name: 'Weaver Street' }),
    S('hill-ring', 'street', arc(SQ.dome, HILL, 0, 360, 40).slice(0, -1), { loop: true, name: 'Dome Ring' }),
    S('crescent', 'street', arc(SQ.crescent, 38, 0, 360, 20).slice(0, -1), { loop: true, h: 3.5, b: 8, name: 'The Crescent' }),
    S('south-street', 'street', [[-318, 1023], [-300, 1075], [-256, 1122], [-92 - HILL, 1172]], { name: 'Tanner Street' }),
    S('west-road', 'street', [[-356, 985], [-420, 1040], [-480, 1072], [-540, 1090]], { name: 'Westgate' }),
    S('back-street', 'street', [[-420, 1040], [-412, 1130], [-350, 1210], [-250, 1246], [-170, 1250]], { name: 'Ropewalk' }),
    // Lanes one can drive through.
    S('lane-1', 'lane', [[-315, 686], [-284, 700], [-252, 682], [-218, 696], [-176, 684]], { name: 'Copper Lane' }),
    S('lane-2', 'lane', [[2, 662], [40, 645], [78, 668], [118, 647], [160, 664], [206, 648], [260, 665]], { name: 'Lantern Lane' }),
    S('lane-3', 'lane', [[-180, 808], [-197, 778], [-170, 754], [-193, 727], [-166, 700]], { name: 'Bookbinder Lane' }),
    S('lane-4', 'lane', [[-2, 807], [6, 843], [44, 857], [58, 890], [92, 890], [108, 911]], { name: 'Orchard Lane' }),
    S('lane-5', 'lane', [[-446, 775], [-412, 790], [-392, 828], [-348, 838], [-292, 842]], { name: 'Bell Lane' }),
    S('lane-6', 'lane', [[50, 790], [64, 752], [38, 726], [68, 700], [78, 668]], { name: 'Potter Lane' }),
    S('lane-7', 'lane', [[234, 750], [262, 772], [276, 742], [312, 736], [345, 750]], { name: 'Salt Lane' }),
    S('lane-8', 'lane', [[-92, 934], [-50, 948], [-26, 990], [18, 1002], [77, 985]], { name: 'Baker Lane' }),
    S('lane-9', 'lane', [[-92, 962], [-138, 974], [-164, 1012], [-226, 1004], [-280, 985]], { name: 'Mint Lane' })
];
// Smooth centre lines: Catmull-Rom through the points, one sample every ~11 m. Tangent continuous, passes every point.
export function curve(P, loop, step = 11) {
    const n = P.length, at = k => loop ? P[(k + n) % n] : k < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : k >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[k], out = [];
    for (let k = 0; k < (loop ? n : n - 1); k++) {
        const a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2), l = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(1, Math.round(l / step));
        const la = Math.min(1, l / Math.hypot(b[0] - a[0], b[1] - a[1])), lc = Math.min(1, l / Math.hypot(d[0] - c[0], d[1] - c[1]));
        for (let i = 0; i < m; i++) {
            const t = i / m, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2;
            out.push([0, 1].map(e => h0 * b[e] + h1 * (c[e] - a[e]) / 2 * la + h2 * c[e] + h3 * (d[e] - b[e]) / 2 * lc));
        }
    }
    if (!loop) out.push(P[n - 1].slice());
    return out;
}
export function weave(list, all = list) {
    for (const s of list) measure(s);
    for (const s of list) widen(s, all);
    return list;
}
function measure(s) {
    const P = s.line = curve(s.pts, s.loop), n = P.length;
    s.s = [0]; for (let i = 1; i < n + (s.loop ? 1 : 0); i++) s.s.push(s.s[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
    s.length = s.s.at(-1);
    // Unit normals (to the right of the direction of travel) at the samples, mitred.
    s.n = P.map((p, i) => { const a = s.loop ? P[(i + n - 1) % n] : P[Math.max(0, i - 1)], b = s.loop ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
}
// Kerbs turn into the street a road ends at: the carriageway widens over its last metres.
const segmentGap = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
export const lineGap = (s, x, z) => { let d = Infinity; const n = s.line.length; for (let i = 0; i < (s.loop ? n : n - 1); i++) d = Math.min(d, segmentGap(x, z, s.line[i], s.line[(i + 1) % n])); return d; };
function widen(s, list) {
    const flare = e => { if (s.loop) return 0; const p = e ? s.line.at(-1) : s.line[0]; let best = null, bd = 9; for (const o of list) if (o !== s) { const d = lineGap(o, p[0], p[1]); if (d < bd) { bd = d; best = o; } } return best ? best.h : 0; };
    const h0 = flare(0), h1 = flare(1), turn = (d, h) => h && d < h + 6 ? 3.4 * ((h + 6 - Math.max(d, h - 0.5)) / 6.5) ** 2 : 0;
    // More samples where it widens.
    if (!s.loop) for (const [e, h] of [[0, h0], [1, h1]]) if (h) for (const d of [h - 0.5, h + 1.5, h + 3.5, h + 6.2]) insert(s, e ? s.length - d : d);
    s.w = s.line.map((p, i) => s.h + Math.max(turn(s.s[i], h0), turn(s.length - s.s[i], h1)));
    s.join = [h0 > 0, h1 > 0];
}
function insert(s, at) {
    let i = 1; while (i < s.s.length - 1 && s.s[i] < at) i++;
    if (Math.min(Math.abs(s.s[i] - at), Math.abs(s.s[i - 1] - at)) < 0.7) return;
    const t = (at - s.s[i - 1]) / (s.s[i] - s.s[i - 1]), mix = (a, b) => a.map((v, k) => v + (b[k] - v) * t), n = mix(s.n[i - 1], s.n[i]), l = Math.hypot(...n);
    s.line.splice(i, 0, mix(s.line[i - 1], s.line[i])); s.n.splice(i, 0, n.map(v => v / l)); s.s.splice(i, 0, at);
}
weave(STREETS);
// The carriageway between two samples as a quad, counter-clockwise from above, d metres wider.
export function quad(s, i, d = 0, half = null) {
    const n = s.line.length, j = (i + 1) % n, a = s.line[i], b = s.line[j], p = s.n[i], r = s.n[j], u = half ?? s.w[i] + d, v = half ?? s.w[j] + d;
    return [[a[0] + p[0] * u, a[1] + p[1] * u], [b[0] + r[0] * v, b[1] + r[1] * v], [b[0] - r[0] * v, b[1] - r[1] * v], [a[0] - p[0] * u, a[1] - p[1] * u]];
}
export const spans = s => s.loop ? s.line.length : s.line.length - 1;

// ---- where the town is: distance inside its outline (positive inside)
export let inside = (x, z) => Math.min(x - EDGE.west, EDGE.east - x, EDGE.south - z, (z - south(x) - QUAY.from) / Math.hypot(1, southSlope(x)));
// Paved from the quay street to the river walk: in front of the river square, at the bridgeheads and where people sit.
// [x0, x1, what for]. Between them the lawn of the embankment stays as it is.
export let APRONS = [[-408, -384, 'cafe'], [-340, -310, 'head'], [-288, -262, 'cafe'], [-168, -16, 'square'], [-12, 18, 'head'], [58, 90, 'cafe'], [186, 212, 'cafe'], [260, 290, 'head'], [326, 350, 'cafe']];
export const onApron = (x, z, m = 0) => { const d = z - south(x); return d > RIVER2S.walk - 0.5 && d <= QUAY.from + 0.5 && APRONS.some(a => x > a[0] - m && x < a[1] + m); };
// Clear places for the bridges of L3c: the middle on the wall of each bank and the width kept free.
export let HEADS = [
    { id: 'A', south: [2, south(2)], north: [0, RIVER2S.north], half: 11 }, { id: 'B', south: [275, south(275)], north: [240, RIVER2S.north], half: 11 }, { id: 'C', south: [-325, south(-325)], north: [-360, RIVER2S.north], half: 11 }
];
// Nothing may stand here: from the wall back to the street behind the walk (26 m on the north bank).
export const inHead = (x, z, m = 0) => HEADS.some(h => Math.abs(x - h.south[0]) < h.half + m && z > h.south[1] - 2 && z < h.south[1] + QUAY.off + 6 || Math.abs(x - h.north[0]) < h.half + m && z < h.north[1] + 2 && z > h.north[1] - 26);

// Furniture of the banks (../river/plan.js props) that goes: all of it at a bridgehead, the trees behind the lawn where
// the town has paved.
export const keepClear = (kind, x, z) => inHead(x, z, kind === 'pool' ? -2 : 0) || (kind === 'tree' || kind === 'bin') && z - south(x) > RIVER2S.walk && onApron(x, z, 2) || z - south(x) > QUAY.from - 0.6 && z - south(x) < 60 && x > EDGE.west && x < EDGE.east;

// ---- carriageways in squares of 16 m for floorAt
const CELL = 16, key = (i, j) => i * 4096 + j;
export function paver() {
    const bins = new Map();
    return {
        pave(list) {
            for (const s of list) for (let i = 0; i < spans(s); i++) {
                const Q = quad(s, i), E = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
                for (let k = 0; k < 4; k++) { const a = Q[k], b = Q[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-6) { const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; E.push(nx, nz, nx * a[0] + nz * a[1]); } x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]); }
                const e = Float64Array.from(E);
                for (let a = Math.floor(x0 / CELL); a <= x1 / CELL; a++) for (let b = Math.floor(z0 / CELL); b <= z1 / CELL; b++) { const k = key(a + 2048, b); let l = bins.get(k); if (!l) bins.set(k, l = []); l.push(e); }
            }
        },
        onRoad(x, z) {
            const l = bins.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL)));
            if (l) for (const e of l) { let hit = true; for (let k = 0; k < e.length && hit; k += 3) hit = e[k] * x + e[k + 1] * z - e[k + 2] <= 1e-6; if (hit) return true; }
            return false;
        }
    };
}
const paved = paver(); paved.pave(STREETS);
export let onRoad = paved.onRoad;
// Level of the pavement or the road; null outside the town. yRef is not needed: nothing here lies above anything else.
export function floorAt(x, z) {
    if (z < 560 || x < EDGE.west || x > EDGE.east || z > EDGE.south) return null;
    if (inside(x, z) < 0) return onApron(x, z) ? TOP : null;
    const y = ground(x, z);
    return onRoad(x, z) ? y - KERB : y;
}

// ---- terrain: the town stands SINK above it; outside it runs into the land over REACH metres. Roads of World 2 and
// their verges keep every sample they had.
export const REACH = 46, KEEP = [16, 27];
export function landY(x, z, h, away = Infinity) {
    const d = inside(x, z);
    if (d <= -REACH || away <= KEEP[0]) return h;
    // Behind the walk the river has shaped the land itself: only the last metres before the quay street rise.
    const back = z - south(x), high = h > TOP + 0.4; if (back < QUAY.from - (high ? 9 : 2)) return h;
    // Beside the lawn of the embankment the step up to the pavement is no higher than that of the walk.
    const sink = SINK - 0.3 * smooth(QUAY.from + 8, QUAY.from + 2, back);
    return h + (ground(Math.min(EDGE.east, Math.max(EDGE.west, x)), Math.min(EDGE.south, z)) - sink - h) * smooth(-REACH, 2, d) * smooth(KEEP[0], KEEP[1], away) * (high ? smooth(QUAY.from - 9, QUAY.from - 3, back) : 1);
}
export const BOX = [EDGE.west - REACH, EDGE.east + REACH, 570, EDGE.south + REACH];
export function dig(terrain, roads = []) {
    const { heights, quantum, offset } = terrain, { x0, z0, step, nx } = GRID, near = [];
    for (const r of roads) for (let i = 0; i < r.pts.length; i++) { const p = r.pts[i], o = r.pts[Math.min(i + 1, r.pts.length - 1)]; if (p[0] > BOX[0] - 70 && p[0] < BOX[1] + 70 && p[1] > BOX[2] - 70 && p[1] < BOX[3] + 70) near.push([p, o]); }
    let changed = 0;
    for (let z = Math.ceil((BOX[2] - z0) / step) * step + z0; z <= BOX[3]; z += step) for (let x = Math.ceil((BOX[0] - x0) / step) * step + x0; x <= BOX[1]; x += step) {
        const k = (z - z0) / step * nx + (x - x0) / step, h = offset + quantum * heights[k];
        let away = Infinity;
        if (x > EDGE.east - 60) for (const [a, b] of near) away = Math.min(away, segmentGap(x, z, a, b));
        const y = landY(x, z, h, away);
        if (y !== h) { heights[k] = Math.max(-32768, Math.min(32767, Math.floor((y - offset) / quantum + 0.5))); changed++; }
    }
    return changed;
}
// Shallow water of the fountains for wading and splashes: [{x, z, r | hx, hz, c, s, level, depth}].
let basins = [];
export const setBasins = list => { basins = list || []; };
const POOL = { level: 0, depth: 0, flow: [0, 0], kind: 'pool' };
export function waterAt(x, z, out) {
    for (const b of basins) {
        const dx = x - b.x, dz = z - b.z;
        if (b.r ? dx * dx + dz * dz > b.r * b.r : Math.abs(dx * b.c - dz * b.s) > b.hx || Math.abs(dx * b.s + dz * b.c) > b.hz) continue;
        const o = out || POOL; o.level = b.level; o.depth = b.depth; o.kind = 'pool'; if (!o.flow) o.flow = [0, 0]; o.flow[0] = o.flow[1] = 0;
        return o;
    }
    return null;
}

// ---- T-050 stage 2 (?uptown=1). JOINS: pieces of carriageway laid after the town is planned, so that its houses stand where
// they stood. TOWN: another quarter of the same city, planned and built by these files in a worker of its own (../uptown).
export let JOINS = [], TOWN = null;
export function join(list) { if (JOINS.length) return; JOINS = list; paved.pave(list); }
export function use(town) {
    TOWN = town; JOINS = town.JOINS || [];
    ({ EDGE, QUAY, south, SQUARES, SQ, STREETS, inside, APRONS, HEADS, onRoad } = town); ground = town.ground;
}
