// T-035-1: the ground plan of the bay city that the world needs before the city itself is loaded: the
// canal, the lake, the edges of the paved land, what is dug out of the terrain, the floors people and
// cars stand on, and where water is. Pure numbers, no three.js. Loaded only with ?world=2&bay=1.
//
// Everything along the bay is placed by (s, d): s metres along the middle of the canal (east positive,
// 0 at x 900), d metres from it (inland positive). The canal is the ellipse f = 0.9 of the task.
import { ROADS2 } from '../roads.js';

// The two small towns that make room, and the files a first visit replays for the offline cache.
export const REPLACES = ['southgate', 'airport-town'];
export const FILES = ['bay/land.js', 'bay/index.js', 'bay/worker.js', 'bay/jobs.js', 'bay/plan.js', 'bay/streets.js', 'bay/solids.js', 'bay/geo.js', 'bay/ground.js', 'bay/shapes.js', 'bay/props.js', 'bay/material.js', 'bay/paint.js', 'bay/water.js', 'fountains.js', 'shops.js',
    'cbd/geometry.js', 'cbd/material.js', 'cbd/paint.js', 'cbd/signals.js', 'cbd/plan.js', 'cbd/city.js', 'cbd/signs.js', 'cbd/homes.js', 'cbd/residences.js'];
export const BASE = 4.62, KERB = 0.14, WALK = BASE + KERB;        // asphalt, pavement
export const CANAL = { half: 20, wall: 24, low: 1.0, bed: -3.6, level: 0, swim: -1.5 };
const CX = 900, CZ = 2500, A = 540, B = 360, N = 2048, TAU = Math.PI * 2;

// ---- (s, d) <-> (x, z)
const arc = new Float64Array(N + 1);
for (let i = 1; i <= N; i++) { const t = Math.PI + (i - 0.5) / N * Math.PI; arc[i] = arc[i - 1] + Math.hypot(A * Math.sin(t), B * Math.cos(t)) * Math.PI / N; }
const MID = arc[N / 2];
const angleAt = s => {
    const want = Math.min(arc[N], Math.max(0, s + MID));
    let a = 0, b = N;
    while (b - a > 1) { const m = (a + b) >> 1; if (arc[m] <= want) a = m; else b = m; }
    return Math.PI + (a + (want - arc[a]) / (arc[b] - arc[a])) / N * Math.PI;
};
export function at(s, d, out = [0, 0]) {
    const t = angleAt(s), c = Math.cos(t), q = Math.sin(t), l = Math.hypot(B * c, A * q);
    out[0] = CX + A * c + B * c / l * d; out[1] = CZ + B * q + A * q / l * d;
    return out;
}
// Unit vector inland at s (the one along the canal, eastwards, is [-n[1], n[0]]).
export function inland(s) { const t = angleAt(s), c = Math.cos(t), q = Math.sin(t), l = Math.hypot(B * c, A * q); return [B * c / l, A * q / l]; }
const SD = [0, 0];
export function sd(x, z, out = SD) {
    const px = x - CX, pz = z - CZ;
    let t = Math.atan2(pz / B, px / A);
    if (t > 0) t = t > Math.PI / 2 ? -Math.PI : 0;
    for (let k = 0; k < 5; k++) {
        const c = Math.cos(t), q = Math.sin(t), ex = px - A * c, ez = pz - B * q, f = ex * A * q - ez * B * c, g = A * A * q * q + B * B * c * c + ex * A * c + ez * B * q;
        t -= Math.max(-0.3, Math.min(0.3, f / (g || 1)));
    }
    const c = Math.cos(t), q = Math.sin(t), l = Math.hypot(B * c, A * q), u = Math.min(N, Math.max(0, (t + Math.PI) / Math.PI * N)), i = Math.min(N - 1, Math.floor(u));
    out[0] = arc[i] + (arc[i + 1] - arc[i]) * (u - i) - MID;
    out[1] = ((px - A * c) * B * c + (pz - B * q) * A * q) / l;
    return out;
}
// Points of a curve d(s), every `step` metres.
export function curve(d, s0, s1, step = 8) {
    const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / step)), f = typeof d === 'function' ? d : () => d;
    return Array.from({ length: n + 1 }, (_, i) => { const s = s0 + (s1 - s0) * i / n; return at(s, f(s)); });
}
// Catmull-Rom through hand-set points.
export function smooth(P, step = 8) {
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
        const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
        for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); }
    }
    out.push([...P[P.length - 1]]);
    return out;
}

// ---- the canal: open to the sea at both ends.
export const ENDS = [-572, 572];                        // where the quays end (s)
export const EDGE = { corniche: -94, steps: -99.5, shore: -113 };   // the bay front (d)
export const SOUTH = [-196, 322];                       // paved corniche quarter between the two landings of the coast road (s)
// Crossings: s, half width of the deck (streets) or of the arch (on foot).
export const BRIDGES = [{ id: 'x1', s: -172, half: 9 }, { id: 'x2', s: 185, half: 9 }, { id: 'x3', s: 300, half: 7 }];
export const ARCHES = [{ id: 'p1', s: -96, half: 2.8 }, { id: 'p2', s: 96, half: 2.8 }];
export const HUMP = 1.0, ARCH = { reach: 31, rise: 2.5 };
export const deckY = d => { const k = 1 - (d / 24) ** 2; return BASE + (k > 0 ? HUMP * k * k : 0); };
export const archY = d => { const k = 1 - (d / ARCH.reach) ** 2; return WALK + (k > 0 ? ARCH.rise * k : 0); };

// Stairs from the upper to the lower walk, and steps from the lower walk into the water. Never under a crossing.
const clearOf = (s, m) => BRIDGES.every(b => Math.abs(s - b.s) > b.half + m) && ARCHES.every(b => Math.abs(s - b.s) > b.half + m);
const CASCADE = { s: 0, half: 13 };                     // the lake falls into the canal here; the lower north walk is interrupted
const coastGap = s => Math.min(Math.abs(s + 320), Math.abs(s - 443)) > 25;    // landings of the coast road (s of its middle on the canal)
export const STAIR = { long: 8.4, wide: 2.2 }, SWIM = { long: 6, wide: 2.4 };
export const stairs = [], swims = [];
for (const side of [1, -1]) {
    for (let s = -540 + (side > 0 ? 0 : 34); s <= 545; s += 68) {
        let q = s;
        for (let k = 0; k < 12 && !(clearOf(q, 8) && coastGap(q) && (side < 0 || Math.abs(q - CASCADE.s) > 24)); k++) q = s + (k % 2 ? 1 : -1) * 4 * (k + 1);
        swims.push({ s: q, side, dir: side });
        if (Math.round((s + 540) / 68) % 2 === 0) { const w = q + 16; stairs.push({ s: clearOf(w, 7) && coastGap(w) && (side < 0 || Math.abs(w) > 24) ? w : q - 16, side, dir: side }); }
    }
}
// Steps close to the open ends as well: never more than 45 m to swim along a wall.
for (const side of [1, -1]) for (const e of ENDS) if (!swims.some(t => t.side === side && Math.abs(t.s - e) < 44)) swims.push({ s: e - Math.sign(e) * 14, side, dir: side });
// Two flights beside the cascade: the way round it.
stairs.push({ s: -20.5, side: 1, dir: 1 }, { s: 20.5, side: 1, dir: -1 });
export { CASCADE };

// ---- the fountain lake
export const LAKE = { x: 905, z: 2040, a: 106, b: 64, level: 4.1, bed: 2.6, rim: 0.5 };
export const lakeR = q => { const c = Math.abs(Math.cos(q)) / LAKE.a, s = Math.abs(Math.sin(q)) / LAKE.b; return (c ** 2.4 + s ** 2.4) ** (-1 / 2.4) * (1 + 0.035 * Math.sin(2 * q + 0.9) + 0.02 * Math.cos(3 * q)); };
export const lakeEdge = (q, off = 0) => { const r = lakeR(q) + off; return [LAKE.x + r * Math.cos(q), LAKE.z + r * Math.sin(q)]; };
export const inLake = (x, z, m = 0) => { const dx = x - LAKE.x, dz = z - LAKE.z; return Math.abs(dx) < 125 && Math.abs(dz) < 82 && Math.hypot(dx, dz) < lakeR(Math.atan2(dz, dx)) + m; };
// The raised ring walk over the water, and its four ramps to the shore.
export const RING = { a: 84, b: 45, half: 2.4, y: 9.3 };
export const ringAt = (q, off = 0) => { const c = Math.cos(q), s = Math.sin(q), l = Math.hypot(RING.b * c, RING.a * s); return [LAKE.x + RING.a * c + RING.b * c / l * off, LAKE.z + RING.b * s + RING.a * s / l * off]; };
export const ramps = [0.23, 0.77, 1.2, 1.8].map(k => {
    const q = k * Math.PI, c = Math.cos(q), s = Math.sin(q), l = Math.hypot(RING.b * c, RING.a * s), n = [RING.b * c / l, RING.a * s / l], a = ringAt(q, RING.half - 0.1);
    let r = 6;
    while (inLake(a[0] + n[0] * r, a[1] + n[1] * r, 1.2)) r += 0.5;
    r = Math.max(r, 14);
    return { x: a[0], z: a[1], n, long: r, half: 2, y0: RING.y, y1: WALK };
});

// ---- the coast road of World 2 stays as it is: the paving ends at its edge, nothing stands on it or within a
// margin m of it, and the terrain under it is not touched where it lies on the ground.
const COAST = ROADS2.filter(r => r.cls === 'coast').flatMap(r => r.pts.slice(1).map((p, i) => [...r.pts[i], ...p, r.deck ? 1 : 0])).filter(e => e[0] > 300 && e[0] < 1500 && e[1] > 1700);
const off = ([a, b, c, d], x, z) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - dx * t, z - b - dz * t); };
export const onCoastRoad = (x, z, m) => COAST.some(e => off(e, x, z) < 10 + m);
const FLAT = COAST.filter(e => !e[4] && (e[0] < 600 && e[0] > 420 || e[0] > 1340)), toCoastRoad = (x, z) => x > 600 && x < 1340 ? Infinity : FLAT.reduce((m, e) => Math.min(m, off(e, x, z)), Infinity);

// ---- the paved land: two polygons and the strips along the canal. Terrain below them is dug away.
export const LANE = [[880, 1830], [924.6, 1848], [968.5, 1867.2], [1008.5, 1893.7], [1048.6, 1920.2], [1088.7, 1946.7], [1128.8, 1973.3], [1169, 1999.9], [1209.6, 2026.8], [1249.7, 2053.4], [1289.8, 2080]];   // the middle of I14-I17
const north = () => {
    const P = curve(24, -300, 426, 10);
    P.push([1333, 2246], [1345, 2236], [1356, 2225], [1367, 2214], [1376, 2205.5], [1383, 2203], [1397, 2202.8], [1404, 2205.8], [1410.2, 2211.8], [1421.3, 2222.8], [1431.5, 2233], [1424.5, 2212], [1409.5, 2193.2], [1390, 2180.7], [1369, 2178.6], [1360, 2172], [1322, 2124], [1306, 2097]);     // beside the coast road, the end of the boulevard
    P.push([1319, 2066], [1288, 2012], [1190, 1948], [1110, 1896], [1030, 1842], [985, 1821], [945, 1806], [927, 1842], [905, 1836]);     // 46 m beyond the avenue
    P.push([890, 1844], [866, 1838], [800, 1855], [740, 1872.4], [660, 1895], [580, 1918.4], [494, 1943]);     // along I14-I18
    P.push([541, 2058], [553, 2090], [545, 2092.3], [519, 2095.6], [500, 2102.4], [474, 2118.4], [540, 2118.4], [549.5, 2121.2], [558, 2130], [566, 2143], [573, 2158], [580, 2172], [589, 2184]);
    return P;
};
const south = () => [...curve(-24, SOUTH[0], SOUTH[1], 10), ...curve(-94, SOUTH[1], SOUTH[0], 10)];
const pack = P => { const a = new Float64Array(P.length * 2), b = [Infinity, -Infinity, Infinity, -Infinity]; P.forEach(([x, z], i) => { a[2 * i] = x; a[2 * i + 1] = z; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); }); return { P, a, b }; };
export const GROUND = [pack(north()), pack(south())];
export function inside({ a, b }, x, z) {
    if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false;
    let c = false;
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if ((a[i + 1] > z) !== (a[j + 1] > z) && x < (a[j] - a[i]) * (z - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) c = !c;
    return c;
}
export function toEdge({ a }, x, z) {
    let best = Infinity;
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
        const dx = a[i] - a[j], dz = a[i + 1] - a[j + 1], t = Math.min(1, Math.max(0, ((x - a[j]) * dx + (z - a[j + 1]) * dz) / (dx * dx + dz * dz || 1))), u = x - a[j] - t * dx, w = z - a[j + 1] - t * dz;
        best = Math.min(best, u * u + w * w);
    }
    return Math.sqrt(best);
}
// The paving meets the older roads at their own heights: [x, z, radius, rise].
const JOINS = [[1412, 2210, 54, 0.3], [505, 2112, 62, -0.09], [902, 1839, 30, -0.1], [769, 1862, 22, -0.1], [502, 1938, 22, -0.1], [1300, 2086, 20, -0.06]];
export function lift(x, z) {
    let y = 0;
    for (const [a, b, r, h] of JOINS) { const q = 1 - ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (q > 0) y += h * (q > 0.45 ? 1 : q / 0.45 * (2 - q / 0.45)); }
    return y;
}
export const STRIP = 58;     // |d| up to which the quay strips reach outside the two polygons
export const paved = (x, z) => {
    if (x < 380 || x > 1420 || z < 1815 || z > 2420) return false;
    if (inside(GROUND[0], x, z) || inside(GROUND[1], x, z)) return true;
    const [s, d] = sd(x, z), e = Math.abs(d);
    return e >= CANAL.wall && e <= STRIP && s > ENDS[0] && s < ENDS[1];
};
// Streets of part 2 outside the paved land lie on it like a carpet: [points, half width]. Set in streets.js.

// ---- terrain: called once, right after the bake. Only lowers land below what the city draws, digs the
// canal and shapes the beach; nothing outside the box changes.
const mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const BOX = [340, 1460, 1800, 2470];
export function landY(x, z, h) {
    const c = toCoastRoad(x, z);
    if (c < 13) return h;
    if (c < 24 && toEdge(GROUND[0], x, z) < 24) return mix(Math.min(h, BASE + lift(x, z) - 0.12), dug(x, z, h), ramp(16, 24, c));
    return dug(x, z, h);
}
function dug(x, z, h) {
    const [s, d] = sd(x, z), e = Math.abs(d), low = 3.3;
    let y = h;
    const P = inside(GROUND[0], x, z) ? GROUND[0] : inside(GROUND[1], x, z) ? GROUND[1] : null;
    if (inLake(x, z, 14)) return 1.1;
    if (P) y = Math.min(4.42, mix(4.42, low, ramp(3, 11, toEdge(P, x, z))));
    else if (z > 1900 && toEdge(GROUND[0], x, z) < 14) y = Math.min(y, 4.45);
    // Bay front of the corniche quarter: under the seat steps, then the beach.
    if (d < -86 && d > -150 && s > SOUTH[0] - 40 && s < SOUTH[1] + 40) {
        const f = d > -100 ? mix(2.35, low, ramp(-100, -90, d)) : d > -113 ? 2.35 * (d + 113) / 13 : (d + 113) * 0.075;
        const k = ramp(SOUTH[0] - 40, SOUTH[0] - 4, s) * (1 - ramp(SOUTH[1] + 4, SOUTH[1] + 40, s)) * (1 - ramp(-128, -150, d));
        y = mix(P ? y : h, f, P ? 1 : k);
    }
    // The quay strips of part 2 stand on raised land.
    const along = ramp(ENDS[0] - 6, ENDS[0] + 10, s) * (1 - ramp(ENDS[1] - 10, ENDS[1] + 6, s));
    if (!P && along > 0 && e < 100) y = d > 0 ? mix(y, 4.45, along * (1 - ramp(60, 74, d)) * (y < 4.45 ? 1 : 1)) : Math.max(y, mix(y, 4.45, along * (1 - ramp(62, 98, -d))));
    // The canal, and the hollow behind its walls: the coarse rings of the terrain must never cover the water.
    if (e < 56) { const bed = Math.min(h, CANAL.bed), k = 1 - ramp(43, 56, e), sea = h < CANAL.bed ? 1 : along; y = mix(y, bed, k * Math.max(sea, s < ENDS[0] || s > ENDS[1] ? 1 - ramp(20, 40, e) : 0)); }
    return y;
}
export function dig(terrain) {
    const { heights, quantum, offset, GRID: G } = terrain;
    for (let j = Math.ceil((BOX[2] - G.z0) / G.step); j <= (BOX[3] - G.z0) / G.step; j++) for (let i = Math.ceil((BOX[0] - G.x0) / G.step); i <= (BOX[1] - G.x0) / G.step; i++) {
        const k = j * G.nx + i, h = offset + quantum * heights[k], y = landY(G.x0 + i * G.step, G.z0 + j * G.step, h);
        if (y !== h) heights[k] = Math.max(-32768, Math.min(32767, Math.round((y - offset) / quantum)));
    }
}

// ---- floors. yRef: height of the body that asks; the highest floor it can stand on wins, so the lower walk,
// the bridges over it and the ring walk over the lake never compete. Null: the terrain is the floor.
let kerbs = null;           // set by the city when it is loaded: (x, z) -> true on a pavement or plaza
export const setKerbs = f => { kerbs = f; };
const REACH = 0.6;
export function floorAt(x, z, yRef = NaN) {
    if (x < 380 || x > 1420 || z < 1815 || z > 2420) return null;
    const top = yRef === yRef ? yRef + REACH : Infinity;
    let best = -Infinity, least = Infinity;
    const put = y => { if (y <= top && y > best) best = y; if (y < least) least = y; };
    const [s, d] = sd(x, z), e = Math.abs(d), side = d > 0 ? 1 : -1;
    if (inLake(x, z)) {
        put(LAKE.bed);
        const dx = (x - LAKE.x) / RING.a, dz = (z - LAKE.z) / RING.b, q = Math.atan2(dz, dx), p = ringAt(q);
        if (Math.abs(Math.hypot(x - LAKE.x, z - LAKE.z) - Math.hypot(p[0] - LAKE.x, p[1] - LAKE.z)) < 9 && ringGap(x, z, q) <= RING.half + 0.05) put(RING.y);
    }
    if (Math.abs(x - LAKE.x) < 120 && Math.abs(z - LAKE.z) < 80) for (const r of ramps) {
        const dx = x - r.x, dz = z - r.z, u = dx * r.n[0] + dz * r.n[1], v = dx * r.n[1] - dz * r.n[0];
        if (u >= 0 && u <= r.long && Math.abs(v) <= r.half + 0.05) put(mix(r.y0, r.y1, u / r.long));
    }
    if (e <= ARCH.reach) {
        if (e < CANAL.wall + 1) for (const b of BRIDGES) if (Math.abs(s - b.s) <= b.half + 0.6) put(deckY(d) + (Math.abs(s - b.s) > b.half - 2 ? KERB : 0));
        for (const b of ARCHES) if (Math.abs(s - b.s) <= b.half) put(archY(d));
    }
    if (e < CANAL.wall && s > ENDS[0] && s < ENDS[1]) {
        const gap = side > 0 && Math.abs(s - CASCADE.s) < CASCADE.half;
        if (e >= CANAL.half) {
            if (!gap) put(CANAL.low);
            if (e >= CANAL.wall - STAIR.wide) for (const t of stairs) if (t.side === side && Math.abs(s - t.s) <= STAIR.long / 2) put(mix(CANAL.low, WALK, Math.min(1, Math.max(0, ((s - t.s) * t.dir + STAIR.long / 2) / (STAIR.long - 1.2)))));
        } else {
            put(CANAL.bed);
            if (e >= CANAL.half - SWIM.wide) for (const t of swims) if (t.side === side && Math.abs(s - t.s) <= SWIM.long / 2) put(mix(CANAL.swim, CANAL.low, Math.min(1, Math.max(0, ((s - t.s) * t.dir + SWIM.long / 2) / (SWIM.long - 1)))));
        }
    } else if (e >= CANAL.wall && !inLake(x, z)) {
        const pool = basins.length ? basinAt(x, z) : null;
        if (pool) put(pool.floor); else if (paved(x, z)) put((kerbs ? kerbs(x, z) ? WALK : BASE : WALK) + lift(x, z));
        else if (d < EDGE.corniche && d > EDGE.steps && s > SOUTH[0] && s < SOUTH[1]) put(mix(2.35, WALK, (d - EDGE.steps) / (EDGE.corniche - EDGE.steps)));
    }
    return best > -Infinity ? best : least < Infinity ? least : null;
}
// Distance from the middle line of the ring walk.
export function ringGap(x, z, q = Math.atan2((z - LAKE.z) / RING.b, (x - LAKE.x) / RING.a)) {
    const px = x - LAKE.x, pz = z - LAKE.z, a = RING.a, b = RING.b;
    for (let k = 0; k < 3; k++) { const c = Math.cos(q), s = Math.sin(q), ex = px - a * c, ez = pz - b * s, f = ex * a * s - ez * b * c, g = a * a * s * s + b * b * c * c + ex * a * c + ez * b * s; q -= Math.max(-0.4, Math.min(0.4, f / (g || 1))); }
    return Math.hypot(px - a * Math.cos(q), pz - b * Math.sin(q));
}

// ---- water: the canal is sea (its bed lies below 0); the hollow behind the quays is not water; the lake is.
// Fountain basins: { x, z, r } or { x, z, c, s, hx, hz } with level and floor. Set with the plan.
let basins = [];
export function setBasins(list) { basins = list || []; }
function basinAt(x, z) {
    for (const b of basins) { const dx = x - b.x, dz = z - b.z; if (b.r ? dx * dx + dz * dz < b.r * b.r : Math.abs(dx * b.c - dz * b.s) < b.hx && Math.abs(dx * b.s + dz * b.c) < b.hz) return b; }
    return null;
}
const lake = { level: LAKE.level, depth: LAKE.level - LAKE.bed, flow: [0, 0], kind: 'pool' };
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        if (x < 380 || x > 1420 || z < 1815 || z > 2420) return sea(x, z, out);
        if (inLake(x, z)) { if (!out) return { ...lake, flow: [0, 0] }; out.level = lake.level; out.depth = lake.depth; out.kind = lake.kind; out.flow[0] = out.flow[1] = 0; return out; }
        const b = basinAt(x, z);
        if (b) { const o = out || { flow: [0, 0] }; o.level = b.level; o.depth = b.level - b.floor; o.kind = 'pool'; o.flow[0] = o.flow[1] = 0; return o; }
        const [s, d] = sd(x, z), e = Math.abs(d);
        if (e >= CANAL.half && s > ENDS[0] && s < ENDS[1] && (e <= CANAL.wall || paved(x, z))) return null;
        const r = sea(x, z, out);
        if (r && e >= CANAL.half - SWIM.wide && e < CANAL.half) for (const t of swims) if (t.side === (d > 0 ? 1 : -1) && Math.abs(s - t.s) <= SWIM.long / 2) { const y = floorAt(x, z, 0.4); if (y !== null && y > -1.6) { if (y >= 0) return null; r.depth = -y; } }
        return r;
    };
}
// Where a towed car goes: from the canal to the walk above, from the lake to the plaza beside it.
export function landing(x, z) {
    if (x < 380 || x > 1420 || z < 1815 || z > 2420) return null;
    if (inLake(x, z, 1)) {
        const q = Math.atan2(z - LAKE.z, x - LAKE.x), east = Math.cos(q) > 0, p = east ? [1052, 2046] : [742, 2010];
        return { x: p[0], y: WALK, z: p[1], yaw: 0 };
    }
    const [s, d] = sd(x, z);
    if (Math.abs(d) >= CANAL.half || s < ENDS[0] || s > ENDS[1]) return null;
    const side = d > 0 ? 1 : -1, p = at(Math.max(ENDS[0] + 12, Math.min(ENDS[1] - 12, s)), side * 28.6), n = inland(s);
    return { x: p[0], y: WALK, z: p[1], yaw: Math.atan2(-n[1], n[0]) };
}
