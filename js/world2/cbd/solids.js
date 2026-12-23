// T-032 L3a-3: the solid parts of the small structures of downtown (cell.extras), as data: for each kind the
// boxes that stop players and cars, [u, v, half u, half v, bottom, top, turn] in the structure's own axes
// (u along local x, v along local z, metres above the pavement). Geometry: pieces.js and geometry.js.
const TAU = Math.PI * 2;
export const FENCE = { iron: { h: 1.4, hz: 0.22 }, hedge: { h: 1.25, hz: 0.4 }, wall: { h: 0.95, hz: 0.18 }, picket: { h: 0.95, hz: 0.05 }, plank: { h: 1.75, hz: 0.06 }, high: { h: 2.1, hz: 0.16 } };
const disc = (r, h) => () => [[0, 0, r * 0.92, r * 0.92, 0, h], [0, 0, r * 0.7, r * 0.7, 0, h, Math.PI / 4]];
const posts = (n, r, q, h, phase = 0) => Array.from({ length: n }, (_, k) => { const a = phase + k / n * TAU; return [r * Math.sin(a), r * Math.cos(a), q, q, 0, h]; });
export const SOLID = {
    monument: () => [[0, 0, 3.86, 3.86, 0, 3], [0, 0, 1.29, 1.29, 0, 34]], flag: () => [[0, 0, 0.11, 0.11, 0, 4]],
    planter: e => [[0, 0, e.hx, e.hz, 0, 0.7]],
    fountain: disc(6.2, 0.75), fence: e => [[0, 0, e.hx, FENCE[e.style].hz, 0, e.h]],
    statue: () => [[0, 0, 1.5, 1.5, 0, 3], [0, 0, 2.6, 2.6, 0, 0.4]], bandstand: e => [[0, 0, e.big ? 4.4 : 3.6, e.big ? 4.4 : 3.6, 0, 0.8]], temple: () => posts(10, 4, 0.34, 4, TAU / 20),
    // The rim of a pond: one box per side, open where the bridge lands.
    shore: e => e.pts.flatMap((p, i) => { const q = e.pts[(i + 1) % e.pts.length], x = (p[0] + q[0]) / 2 - e.x, z = (p[1] + q[1]) / 2 - e.z; return Math.abs(x) < 2.4 ? [] : [[x, z, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, 0.25, 0, 0.7, Math.atan2(p[1] - q[1], q[0] - p[0])]]; }),
    bridge: e => [-1, 1].map(s => [0, s * 1.55, e.half, 0.08, 0, 1.9]), boat: () => [[0, 0, 0.6, 1.5, 0, 0.5]], reeds: () => [],
    bed: () => [], border: () => [], arc: () => [], parterre: () => [[0, 0, 0.4, 0.4, 0, 1.4]], jet: () => [], rocks: () => [], sphere: disc(3.7, 0.52), sculpture: () => [[0, 0, 0.92, 0.92, 0, 4]], urn: () => [[0, 0, 0.6, 0.6, 0, 1.6]], table: () => [[0, 0, 0.5, 0.5, 0, 0.8]], kiosk: () => [[0, 0, 1.5, 1.2, 0, 2.6]],
    pergola: e => [-1, 1].flatMap(s => Array.from({ length: 5 }, (_, k) => [s * 1.7, -e.half + k * e.half / 2, 0.1, 0.1, 0, 2.6])),
    arbor: e => [e.r - 1.1, e.r + 1.1].flatMap(r => Array.from({ length: (e.n || 5) + 1 }, (_, k) => { const t = e.from + (e.to - e.from) * k / (e.n || 5); return [r * Math.sin(t), r * Math.cos(t), 0.14, 0.14, 0, 2.6, t]; })),
    sandpit: () => [], swing: () => [-1.9, 1.9].flatMap(u => [-0.9, 0.9].map(v => [u, v, 0.08, 0.08, 0, 1.2])), slide: () => [[0, -1, 0.75, 0.75, 0, 2.6], [0, 1, 0.35, 1.4, 0, 0.6]], climb: () => [[0, 0, 1.4, 1.4, 0, 2]],
    // Pavements and Lantern Square (bright.js).
    hydrant: () => [[0, 0, 0.15, 0.15, 0, 0.76]], postbox: () => [[0, 0, 0.28, 0.24, 0, 1.15]], newsstand: () => [[0, -0.1, 1.6, 0.65, 0, 2.4]], busstop: () => [[0, -0.45, 1.95, 0.12, 0, 2.4], ...[-1.9, 1.9, 2.35].map(u => [u, 0.6, 0.06, 0.06, 0, 2.4])],
    subway: () => [[-1.15, 0, 0.12, 2.05, 0, 2.3], [1.15, 0, 0.12, 2.05, 0, 2.3], [0, -1.2, 1.2, 0.8, 0, 2.3]], clock: () => [[0, 0, 0.18, 0.18, 0, 4.4]], beacon: () => [[0, 0, 2.5, 2.5, 0, 0.9], [0, 0, 1.9, 1.9, 0, 9.9]],
    // Courts, school, church, sports ground (outskirts.js).
    shed: () => [[0, 0, 1.2, 1, 0, 2.2]], shrub: () => [], basin: e => e.r ? [[0, 0, e.r * 0.92, e.r * 0.92, 0, 0.4], [0, 0, e.r * 0.7, e.r * 0.7, 0, 0.4, Math.PI / 4]] : [[0, 0, e.hx + 0.3, e.hz + 0.3, 0, 0.4]],
    grave: () => [[0, 0, 0.35, 0.12, 0, 0.9]], goal: () => [[-2.4, 0, 0.08, 0.08, 0, 2.2], [2.4, 0, 0.08, 0.08, 0, 2.2], [0, -1.1, 2.4, 0.06, 0, 1.2]], floodlight: () => [[0, 0, 0.25, 0.25, 0, 14]], stand: e => [0, 1, 2, 3].map(k => [0, -k * 0.9, e.half, 0.47, 0, 0.45 + k * 0.42]), score: () => [-2.4, 2.4].map(u => [u, 0, 0.14, 0.14, 0, 3]), net: () => [[0, 0, 5.6, 0.05, 0, 1]],
    garages: e => [[0, 0, e.half, 2.8, 0, 2.7]], topiary: () => [[0, 0, 0.5, 0.5, 0, 1.4]], pavilion: () => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * 2.1, v * 2.1, 0.14, 0.14, 0, 2.7]),
    hoop: () => [[0, 0, 0.12, 0.12, 0, 3]], carousel: disc(4.4, 3)
};
// Boxes of one structure in world axes: [x, z, half u, half v, bottom, top, turn].
const FIXED = {};   // the boxes of the kinds that are always the same
export function solids(e) {
    const ry = e.ry || 0;
    if (e.kind === 'fence') return [[e.x, e.z, e.hx, FENCE[e.style].hz, 0, e.h, ry]];
    const c = Math.cos(ry), s = Math.sin(ry), make = SOLID[e.kind];
    return (make.length ? make(e) : FIXED[e.kind] ||= make()).map(([u, v, hx, hz, y0, y1, r = 0]) => [e.x + u * c + v * s, e.z - u * s + v * c, hx, hz, y0, y1, r + ry]);
}
