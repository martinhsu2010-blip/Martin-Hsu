// T-038: one way by car round the island and through its four cities, for the car tour of default_check.py: the roads of
// the island (roads.js), the avenues of downtown and the streets of the other cities, joined where they meet (a gap of up
// to 60 m is driven over the ground). The great river has bridgeheads but no bridges yet: the way goes round it. route(from, to) = [[x, z, road], ...], a point about every 8 m.
import { ROADS2 } from '../../js/world2/roads.js';
import { streets } from '../../js/world2/resort/land.js';
import { STREETS as OLD } from '../../js/world2/oldtown/land.js';
import { STREETS as BAY } from '../../js/world2/bay/streets.js';

const lines = [], V = [], E = [], STEP = 8, REACH = 60;
for (const r of ROADS2) if (!r.needsDeck || r.deck) lines.push([r.id, r.pts.map(p => [p[0], p[1]])]);
for (const s of streets) if (['main', 'prom', 'lane'].includes(s.k)) lines.push(['resort ' + (s.n || s.k), s.p.map(p => [p[0], p[2]])]);
for (const s of OLD) if (s.kind !== 'lane') lines.push(['old ' + s.id, s.loop ? [...s.line, s.line[0]] : s.line]);
for (const k in BAY) lines.push(['bay ' + k, BAY[k].pts]);
// Downtown's grid of 120 m, from the outer avenue to the quay street.
for (let i = 1; i <= 9; i++) {
    const x = -840 + 120 * i, z = -880 + 120 * i;
    lines.push(['cbd x ' + x, [[x, -760], [x, 345]]]);
    if (z <= 320) lines.push(['cbd z ' + z, [[-720, z], [360, z]]]);
}
for (const [id, p] of lines) {
    let prev = -1;
    for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[i + 1] || a, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
        for (let k = 0; k < n; k++) {
            const j = V.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, id]) - 1;
            E.push([]);
            if (prev >= 0) { const d = Math.hypot(V[prev][0] - V[j][0], V[prev][1] - V[j][1]); E[prev].push([j, d]); E[j].push([prev, d]); }
            prev = j;
        }
    }
}
const cells = new Map(), key = (x, z) => Math.floor(x / REACH) + ',' + Math.floor(z / REACH);
V.forEach((v, i) => { const k = key(v[0], v[1]); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); });
V.forEach((v, i) => {
    const best = new Map();     // the nearest point of every other road in reach
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of cells.get(key(v[0] + REACH * a, v[1] + REACH * b)) || []) {
        if (V[j][2] === v[2]) continue;
        const d = Math.hypot(V[j][0] - v[0], V[j][1] - v[1]);
        if (d < REACH && !(best.get(V[j][2])?.[1] <= d)) best.set(V[j][2], [j, d]);
    }
    for (const [j, d] of best.values()) { const cost = d < 6 ? d + 1 : d * 5 + 20; E[i].push([j, cost]); E[j].push([i, cost]); }
});
const near = ([x, z]) => { let b = 0, m = Infinity; V.forEach((v, i) => { const d = Math.hypot(v[0] - x, v[1] - z); if (d < m) { m = d; b = i; } }); return b; };

export function route(from, to) {
    const s = near(from), t = near(to), D = new Float64Array(V.length).fill(Infinity), P = new Int32Array(V.length).fill(-1), H = [[0, s]];
    const swap = (a, b) => { [H[a], H[b]] = [H[b], H[a]]; };
    D[s] = 0;
    while (H.length) {
        const [d, i] = H[0], last = H.pop();
        if (H.length) { H[0] = last; for (let k = 0; ;) { let c = 2 * k + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[k][0]) break; swap(c, k); k = c; } }
        if (d > D[i]) continue;
        if (i === t) break;
        for (const [j, w] of E[i]) if (d + w < D[j]) { D[j] = d + w; P[j] = i; H.push([d + w, j]); for (let q = H.length - 1; q && H[(q - 1) >> 1][0] > H[q][0]; q = (q - 1) >> 1) swap(q, (q - 1) >> 1); }
    }
    if (D[t] === Infinity) return null;
    const out = [];
    for (let i = t; i >= 0; i = P[i]) out.push(V[i]);
    return out.reverse();
}

// Round the island: downtown, the old town, the bay city, the cliff town, then the north and east coast and home.
export const STOPS = [['downtown', 0, -40], ['old town', 2, 640], ['bay city', 905, 1960], ['cliff town', -1452, -255], ['north west', -704, -1504], ['north', 600, -1700], ['downtown', 240, 320], ['downtown', 0, -40]];
export function tour() {
    const out = [];
    for (let i = 1; i < STOPS.length; i++) { const r = route(STOPS[i - 1].slice(1), STOPS[i].slice(1)); if (!r) throw Error('no way to ' + STOPS[i][0]); out.push(...(i > 1 ? r.slice(1) : r)); }
    return out;
}
// The i-th of n pieces of the tour, by length; each begins 60 m before the end of the one before it.
export function piece(i, n) {
    const T = tour(), S = [0];
    for (let k = 1; k < T.length; k++) S.push(S[k - 1] + Math.hypot(T[k][0] - T[k - 1][0], T[k][1] - T[k - 1][1]));
    return T.filter((_, k) => S[k] >= S.at(-1) * i / n - (i ? 60 : 0) && S[k] <= S.at(-1) * (i + 1) / n);
}
