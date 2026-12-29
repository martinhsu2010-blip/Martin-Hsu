// T-057: the lines of the mountain road as arrays, and its two ends on the land of other districts: ../resort/land.js and
// ../uptown/map.js lay those as streets of their own. Pure numbers.
import { fromText } from '../resort/codec.js';
import { LINES } from './data.js';

const hyp = Math.hypot;
// Through the samples of data.js: [x, z, level] about every 1.5 m.
function points(id) {
    const v = fromText(LINES[id]), n = v.length / 3, P = Array.from({ length: n }, (_, i) => [v[i * 3] / 20 - 1100, v[i * 3 + 1] / 20 + 900, v[i * 3 + 2] / 100]), loop = id === 'loop', out = [];
    const at = i => loop ? P[(i + n - 1) % (n - 1)] : P[i] || [0, 1, 2].map(k => i < 0 ? 2 * P[0][k] - P[1][k] : 2 * P[n - 1][k] - P[n - 2][k]);
    // Samples lie on a raster: a light mean takes its steps out of the line.
    const Q = P.map((p, i) => !loop && (i === 0 || i === n - 1) ? p : [0, 1, 2].map(k => (at(i - 1)[k] + 2 * p[k] + at(i + 1)[k]) / 4)), get = i => loop ? Q[(i + n - 1) % (n - 1)] : Q[i] || [0, 1, 2].map(k => i < 0 ? 2 * Q[0][k] - Q[1][k] : 2 * Q[n - 1][k] - Q[n - 2][k]);
    for (let i = 0; i < n - 1; i++) for (const t of [0, 0.5]) { const a = get(i - 1), b = get(i), c = get(i + 1), d = get(i + 2); out.push([0, 1, 2].map(k => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))))); }
    out.push(get(n - 1).slice()); return out;
}
export const EDGE_Z = 404;      // the southern rim of the cliff town: there the mountain begins
const way = points('up'), first = way.findIndex(p => p[1] >= EDGE_Z);
{ const a = way[first - 1], b = way[first], t = (EDGE_Z - a[1]) / (b[1] - a[1]); if (t < 0.999) way.splice(first, 0, [a[0] + (b[0] - a[0]) * t, EDGE_Z, a[2] + (b[2] - a[2]) * t]); }
export const WAYS = { up: way.slice(first), loop: points('loop'), down: points('down') };
// In the cliff town: from its southern street through the row of houses to the rim. [x, level, z]
export const IN_TOWN = { n: 'hillS', k: 'main', w: 10, p: way.slice(0, first + 1).filter((_, i, l) => i % 3 === 0 && i < l.length - 2 || i === l.length - 1).map(p => [p[0], p[2], p[1]]) };
// The house that stands in the way: its middle.
export const HOUSE = [-1330.8, 369];
// In the vineyards: from the bend of the villa road to the rim of the uptown land.
const e = WAYS.down.at(-1), f = WAYS.down.at(-4), l = hyp(e[0] - f[0], e[1] - f[1]), u = (e[0] - f[0]) / l, v = (e[1] - f[1]) / l;
export const IN_VINES = ['hill-gate', 'street', [[e[0], e[1]], [e[0] + 8 * u, e[1] + 8 * v], [-898, 1118]], { h: 4.2, b: 5.4, g: 0.1, name: ['Mountain Road', '盤山公路'] }];
export const VINES_LEVEL = [e[2], 43.55];      // at its ends
