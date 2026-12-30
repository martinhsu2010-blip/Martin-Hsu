// T-039: what World 2 needs of the city before the city itself is loaded: the island's roads without the pieces it replaces,
// the land levelled for it, the floors people and cars stand on, canal and sea. Pure numbers, no three.js; only with ?tokyo=1.
import { CUTS, GONE, SHRINE } from './data.js';
import { CURB, streets, byId, halfAt, along, nearest, streetAt, canal, WATER, canalAt, onRoad, inRing, toRing, bounds } from './net.js';

export const REPLACES = ['capeside', 'sol-village', 'plainview', 'foothill', 'ridgeview', 'northgate'];
export const FILES = ['land.js', 'data.js', 'net.js', 'index.js', 'worker.js', 'jobs.js', 'plan.js', 'kits.js', 'houses.js', 'geo.js', 'ground.js', 'facade.js', 'house.js', 'hulls.js', 'tower.js', 'old.js', 'landmarks.js', 'props.js', 'solids.js', 'signs.js', 'arena.js', 'material.js', 'paint.js'].map(f => 'tokyo/' + f)
    .concat('fountains.js', 'shops.js', ...['geometry', 'material', 'plan', 'signs', 'axes', 'homes', 'residences'].map(f => `cbd/${f}.js`), ...['geo', 'material', 'plan', 'land', 'streets', 'water'].map(f => `bay/${f}.js`));
const hyp = Math.hypot, ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;

// ---- the ground: one gentle plane from 6.8 m in the south-west down to 4.6 m at the northern quay (0.13 %), so that no street
// has a step or a hump and every building stands level.
export const plane = (x, z) => 6.8 - 2.2 * ((x - 400) * 1400 - (z + 600) * 1000) / 2958400;
// The city's own ground: inside this line the terrain is dug away and the city draws everything. SEA0..SEA1: points on the quay.
export const EDGE = [[1395, -1826], [1500, -1782], [1590, -1745], [1606, -1734], [1690, -1628], [1770, -1526], [1850, -1424], [1938, -1310], [1950, -1284], [1986, -1140], [2022, -996], [2054, -868], [2076, -780], [2072, -748],
    [1962, -742], [1948, -800], [1896, -846], [1860, -838], [1822, -818], [1780, -806], [1745, -770], [1690, -738], [1620, -712], [1572, -690], [1556, -640], [1500, -612], [1445, -604], [1365, -608], [1285, -600], [1205, -580], [1110, -558], [1030, -566], [940, -548], [835, -536], [735, -534], [640, -552], [548, -600], [440, -604], [416, -640],
    [420, -720], [430, -780], [430, -830], [412, -900], [408, -960], [432, -1055], [458, -1155], [480, -1224], [454, -1268], [428, -1340], [432, -1410], [452, -1474], [482, -1532], [525, -1590], [585, -1642], [660, -1690], [715, -1700], [790, -1696], [838, -1702], [872, -1735], [894, -1792], [912, -1812], [948, -1808], [1008, -1772], [1034, -1742], [1062, -1712], [1112, -1698], [1172, -1712], [1236, -1772], [1306, -1822]];
export const SEA = [0, 13];
const QUAY = EDGE.slice(SEA[0], SEA[1] + 1), BOX = bounds(EDGE);
export const inside = (x, z) => x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3] && inRing(EDGE, x, z);
export const toEdge = (x, z) => toRing(EDGE, x, z);
export const toQuay = (x, z) => { let b = Infinity; for (let i = 1; i < QUAY.length; i++) { const p = QUAY[i - 1], dx = QUAY[i][0] - p[0], dz = QUAY[i][1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, hyp(x - p[0] - dx * t, z - p[1] - dz * t)); } return b; };
// The canal is a pool behind a weir; the last metres before the quay belong to the sea.
export const WEIR = (() => { let q = canal.len; while (q > 0) { const a = along(canal, q); if (inside(a.x, a.z) && toQuay(a.x, a.z) > 12) return q; q -= 0.5; } return 0; })();
export const inCanal = (x, z, m = 0) => { const c = canalAt(x, z); return c && c.e < WATER.half + m && c.out < 0.01 + m ? c : null; };

// ---- roads: whole ones that go, others end where a street of the city takes over
export function cut(roads, junctions, decks) {
    const gone = new Set(GONE), out = [];
    for (const r of roads) {
        if (gone.has(r.id)) continue;
        const c = CUTS.find(k => k.id === r.id); if (!c) { out.push(r); continue; }
        const start = c.keep === 'start', o = { ...r, pts: start ? r.pts.slice(0, c.i + 1) : r.pts.slice(c.i) };
        for (const k of ['context', 'offset', start ? 'exit' : 'entry', start ? 'exitInset' : 'entryInset', 'rim']) delete o[k];
        o[start ? 'to' : 'from'] = null; out.push(o);
    }
    const have = new Set(out.map(r => r.id));
    const nodes = junctions.map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length && j.id !== 'I16');
    return { roads: out, junctions: nodes, decks: decks.filter(d => !gone.has(d.id) && d.id !== 'I16') };
}

// ---- the links: from the height of the older road to that of the plain, level again where the city's ground begins
const LINKS = streets.filter(s => s.k === 'link'); let link = null;
export const linkY = (s, q) => { const l = link && link.get(s.id); if (!l) return plane(along(s, q).x, along(s, q).z); if (q >= l.q) { const a = along(s, q); return plane(a.x, a.z); } const t = q / l.q, e = 0.2, u = t < e ? t * t / (2 * e) : t > 1 - e ? 1 - e - (1 - t) ** 2 / (2 * e) : t - e / 2; return l.y0 + (l.y1 - l.y0) * u / (1 - e); };
export const linkEnds = () => link, setLinkEnds = ends => { link = ends; };
function join(terrain) {
    link = new Map();
    for (const s of LINKS) {
        let q = s.len; while (q > 0) { const a = along(s, q), h = halfAt(s, q) * 1.1; if (![0, h, -h].some(o => inside(a.x + a.nx * o, a.z + a.nz * o))) break; q -= 0.5; }      // level where the first wheel is in the city
        const id = s.from, c = CUTS.find(k => k.id === id), P = terrain.profiles.get(id), a = along(s, q);
        link.set(s.id, { q, y0: (P ? c && c.keep === 'start' ? P[P.length - 1] : P[0] : terrain.heightAt(s.p[0][0], s.p[0][1])) + 0.05, y1: plane(a.x, a.z) });
    }
}

// ---- the shrine hill: a flat top, slopes all round, the steps from the avenue
export const HILL = { x: 950, z: -1860, a: 40, b: 27, top: 22, slope: 40 };
const hillOut = (x, z) => { const r = 14, dx = Math.max(0, Math.abs(x - HILL.x) - HILL.a + r), dz = Math.max(0, Math.abs(z - HILL.z) - HILL.b + r); return hyp(dx, dz) - r; };
export const hillY = (x, z) => { const d = hillOut(x, z); return d <= 0 ? HILL.top : d >= HILL.slope ? -9 : mix(HILL.top, 5.2, 0.45 * d / HILL.slope + 0.55 * ss(d / HILL.slope)); };
// The way up: [x, z, y]. Two flights with a landing between them.
export const STEPS = (() => { const P = [[980, -1762], [974, -1782], [966, -1796], [957, -1812], [954, -1818], [951, -1833.5]]; return { half: 2.7, p: P.map(([x, z], i) => [x, z, [plane(x, z) + CURB, plane(x, z) + CURB, 6.3, 13.2, 13.2, HILL.top + 0.06][i]]) }; })();
export function stepsAt(x, z, m = 0) {
    if (x < 940 || x > 992 || z < -1842 || z > -1754) return null; let best = null;
    for (let i = 1; i < STEPS.p.length; i++) { const a = STEPS.p[i - 1], b = STEPS.p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1), d = hyp(x - a[0] - dx * t, z - a[1] - dz * t); if (d <= STEPS.half + m && (!best || d < best.d)) best = { d, y: mix(a[2], b[2], t) }; }
    return best;
}

// ---- steps out of the water: along the canal, along the quay. { x, z: foot corner, t: along, n: towards the water, len, w, y0, y1 }
export const FLIGHTS = [];
{
    const clear = (x, z) => { const s = streetAt(x, z); return !s || s.e > s.s.walk + 5; };
    for (let q = 50, side = 1; q < WEIR - 20; q += 6) { const a = along(canal, q), m = side * WATER.half, P = u => [a.x + a.tx * u + a.nx * m, a.z + a.tz * u + a.nz * m]; if (FLIGHTS.length && q - FLIGHTS.at(-1).q < 62) continue; if (![-7, 0, 7].every(u => clear(...P(u)))) continue; if ([-6, 6].some(u => { const b = along(canal, q + u); return Math.abs(b.tx * a.tz - b.tz * a.tx) > 0.03; })) continue; const f = P(-4.2); FLIGHTS.push({ q, x: f[0], z: f[1], t: [a.tx, a.tz], n: [-side * a.nx, -side * a.nz], len: 8.4, w: 2, y0: WATER.level - 1.1, y1: plane(...f) + CURB }); side = -side; }
    let S = 0; for (let i = 1; i < QUAY.length - 1; i++) { const a = QUAY[i - 1], b = QUAY[i], l = hyp(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]], s = inside(a[0] + t[0] * 5 + n[0], a[1] + t[1] * 5 + n[1]) ? -1 : 1; for (let u = 12; u < l - 22; u += 10) { if (S + u < 40) continue; const x = a[0] + t[0] * u, z = a[1] + t[1] * u, c = canalAt(x, z); if (c && c.e < 32) continue; S = -u - 90; FLIGHTS.push({ sea: true, x, z, t, n: [n[0] * s, n[1] * s], len: 13, w: 2.2, y0: -1.3, y1: plane(x, z) + CURB }); } S += l; }
}
export const flightAt = (x, z) => { for (const f of FLIGHTS) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue; const u = dx * f.t[0] + dz * f.t[1], v = dx * f.n[0] + dz * f.n[1]; if (u >= 0 && u <= f.len && v >= -0.05 && v <= f.w) return f.y1 + (f.y0 - f.y1) * clamp((u - 0.6) / (f.len - 0.6), 0, 1); } return null; };
// The pier of the harbour: a timber deck on posts beyond the quay.
export const PIER = { a: [2062, -836], b: [2098, -828], half: 5 };
{ const l = hyp(PIER.b[0] - PIER.a[0], PIER.b[1] - PIER.a[1]); PIER.len = l; PIER.t = [(PIER.b[0] - PIER.a[0]) / l, (PIER.b[1] - PIER.a[1]) / l]; PIER.y = plane(...PIER.a) + CURB; }
export const pierAt = (x, z, m = 0) => { const dx = x - PIER.a[0], dz = z - PIER.a[1], u = dx * PIER.t[0] + dz * PIER.t[1], v = dz * PIER.t[0] - dx * PIER.t[1]; return u > -m && u < PIER.len + m && Math.abs(v) < PIER.half + m; };

// ---- terrain: once, right after the bake
export function dig(terrain, kept = []) {
    join(terrain);
    const { heights, quantum, offset, GRID: G } = terrain, get = k => offset + quantum * heights[k], set = (k, y) => { heights[k] = clamp(Math.round((y - offset) / quantum), -32768, 32767); }, wide = 170;
    // The older roads that stay keep their beds.
    const cell = 32, near = new Map(), key = (i, j) => i * 4096 + j;
    for (const r of kept) for (let n = 1; n < r.pts.length; n++) { const [ax, az] = r.pts[n - 1], [bx, bz] = r.pts[n]; if (Math.max(ax, bx) < BOX[0] - 260 || Math.min(ax, bx) > BOX[2] + 260 || Math.max(az, bz) < BOX[1] - 260 || Math.min(az, bz) > BOX[3] + 260) continue; for (let i = Math.floor((Math.min(ax, bx) - 44) / cell); i <= (Math.max(ax, bx) + 44) / cell; i++) for (let j = Math.floor((Math.min(az, bz) - 44) / cell); j <= (Math.max(az, bz) + 44) / cell; j++) { const k = key(i + 200, j + 200); (near.get(k) || near.set(k, []).get(k)).push([ax, az, bx - ax, bz - az, r.half]); } }
    const free = (x, z) => { let b = 1; for (const [ax, az, dx, dz, h] of near.get(key(Math.floor(x / cell) + 200, Math.floor(z / cell) + 200)) || []) { const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); b = Math.min(b, ss((hyp(x - ax - dx * t, z - az - dz * t) - h - 5) / 26)); } return b; };
    for (let j = Math.ceil((BOX[1] - wide - G.z0) / G.step); j <= (BOX[3] + wide - G.z0) / G.step; j++) for (let i = Math.ceil((BOX[0] - wide - G.x0) / G.step); i <= (BOX[2] + wide - G.x0) / G.step && i < G.nx; i++) {
        const x = G.x0 + i * G.step, z = G.z0 + j * G.step, k = j * G.nx + i, h = get(k), g = plane(x, z), d = toEdge(x, z), within = inside(x, z); if (d > wide && !within) continue;
        let y = h;
        if (within) { y = toQuay(x, z) < 11 ? -3.2 : Math.max(0.9, g - 0.07 - 0.42 * d); const c = canalAt(x, z); if (c && c.e < 15 && c.q > WEIR - 1) y = -3.2; else if (c && c.e < 15) y = Math.min(y, 1.1); }
        else {
            const s = toQuay(x, z);
            if (s <= d + 0.01 && s < 60) y = Math.min(h, mix(-3.2, Math.min(h, -0.6), ss((s - 16) / 40)));
            else { const w = clamp(46 + 3.2 * Math.abs(h - g), 46, wide), low = g - 0.05; y = h > 0.3 ? mix(h, mix(low, h, ss(d / w)), free(x, z)) : h; }
        }
        const up = hillY(x, z); if (up > y && !within) y = up;
        if (y !== h) set(k, y);
    }
    // Beds of the links outside the city, and of the way up to the shrine.
    const bed = new Map(), lay = (P, half, reach) => { for (const [x0, z0, y, soft, s] of P) for (let b = Math.ceil((z0 - reach - G.z0) / G.step); b <= (z0 + reach - G.z0) / G.step; b++) for (let a = Math.ceil((x0 - reach - G.x0) / G.step); a <= (x0 + reach - G.x0) / G.step; a++) { const x = G.x0 + a * G.step, z = G.z0 + b * G.step; if (inside(x, z) && toEdge(x, z) > 3 || s && (x - s.p[0][0]) * s.T[0][0] + (z - s.p[0][1]) * s.T[0][1] < 0.5 && hyp(x - s.p[0][0], z - s.p[0][1]) < 60) continue; const d = hyp(x - x0, z - z0) - half, k = b * G.nx + a, o = bed.get(k); if (!o || d < o[0]) bed.set(k, [d, y, x, z, reach - half, soft]); } };
    for (const s of LINKS) { const l = link.get(s.id), P = []; for (let q = 0; q <= l.q + 6; q += 2) { const a = along(s, q); P.push([a.x, a.z, linkY(s, q), q < 5, s]); } lay(P, s.half0 > 12 ? 15 : s.half0 > 8 ? 10 : 7.6, 48); }
    for (const [d, y, x, z, r, soft] of bed.values()) { const k = Math.round((z - G.z0) / G.step) * G.nx + Math.round((x - G.x0) / G.step), h = get(k), e = Math.max(0, d - 4.5), low = soft ? 0.12 : 0.45, v = clamp(h, y - low - 0.5 * e, y - low + 0.62 * e), f = Math.min(free(x, z), 1); set(k, h + (v - h) * (d < 5 ? 1 : f) * ss((r - d) / 6)); }
    for (let i = 1; i < STEPS.p.length; i++) { const a = STEPS.p[i - 1], b = STEPS.p[i]; for (let z = Math.floor(b[1] / 4) * 4 - 4; z <= a[1] + 4; z += 4) for (let x = Math.floor((b[0] - 12) / 4) * 4; x <= a[0] + 12; x += 4) { const s = stepsAt(x, z, 4.5); if (!s) continue; const k = (z - G.z0) / G.step * G.nx + (x - G.x0) / G.step; if (Number.isInteger(k) && !inside(x, z)) set(k, Math.min(get(k), s.y - 0.55)); } }
}

// ---- floors
let basins = [], blocks = null;
export const setBasins = list => { basins = list || []; };
const basinAt = (x, z) => { for (const b of basins) if (b.r ? (x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r : inRing(b.ring, x, z)) return b; return null; };
const REACHX = [BOX[0] - 230, BOX[2] + 40, BOX[1] - 130, BOX[3] + 260];
// Arc length whose cross-section goes through the point, as the ribbon of the road is drawn (no jump inside of a bend); -1 off it.
const acrossAt = (s, x, z) => { const n = nearest(s, x, z), m = halfAt(s, n.q) + 0.02; if (n.d > m * 1.3) return -1; const last = s.T.length - 1; let q = -1; for (const i of [n.i, n.i - 1, n.i + 1, n.i - 2, n.i + 2]) { if (i < 0 || i > last) continue; const a = s.p[i], t = s.T[i], u = (x - a[0]) * t[0] + (z - a[1]) * t[1], o = -(x - a[0]) * t[1] + (z - a[1]) * t[0], l = s.S[i + 1] - s.S[i], b = o * (s.N[i][0] * t[0] + s.N[i][1] * t[1]), e = l + o * (s.N[i + 1][0] * t[0] + s.N[i + 1][1] * t[1]), k = (u - b) / Math.max(0.01, e - b); if (Math.abs(o) > m || k < -0.02 || k > 1.02) continue; q = s.S[i] + clamp(k, 0, 1) * l; break; } return q; };
const linkAt = (x, z) => { for (const s of LINKS) { const l = link && link.get(s.id); if (!l) continue; const b = s.box ||= bounds(s.p); if (x < b[0] - 18 || x > b[2] + 18 || z < b[1] - 18 || z > b[3] + 18) continue; const q = acrossAt(s, x, z); if (q >= 0) return linkY(s, q); } return null; };
// The city's own surface at street level; null outside of it.
export function surfaceAt(x, z) {
    if (x < REACHX[0] || x > REACHX[1] || z < REACHX[2] || z > REACHX[3]) return null;
    const s = stepsAt(x, z); if (s) return s.y;
    if (inside(x, z)) return onRoad(x, z) ? plane(x, z) : plane(x, z) + CURB;
    return linkAt(x, z);
}
// yRef: height of the body that asks; the highest floor it can stand on wins (a bridge over the canal, the pier over the sea).
export function floorAt(x, z, yRef = NaN) {
    if (x < REACHX[0] || x > REACHX[1] || z < REACHX[2] || z > REACHX[3]) return null;
    const top = yRef === yRef ? yRef + 0.7 : Infinity; let best = null, least = null; const put = y => { if (y === null) return; if (y <= top && (best === null || y > best)) best = y; if (least === null || y < least) least = y; };
    const f = flightAt(x, z), c = inCanal(x, z); if (f !== null) put(f);
    if (c && inside(x, z)) { put(c.q > WEIR ? -3.2 : WATER.bed); if (onDeck(x, z)) put(surfaceAt(x, z)); return best ?? least; }
    if (pierAt(x, z)) { put(PIER.y); if (!inside(x, z)) return best; }
    const b = basins.length && basinAt(x, z); if (b) put(b.floor); else put(surfaceAt(x, z));
    return best ?? least;
}
// Over the canal only streets and their pavements carry.
export const onDeck = (x, z) => { const s = streetAt(x, z); return !!s && s.e <= s.s.walk; };
export const withTown = heightAt => (x, z) => { if (x < REACHX[0] || x > REACHX[1] || z < REACHX[2] || z > REACHX[3]) return heightAt(x, z); const c = inCanal(x, z); if (c && inside(x, z)) return c.q > WEIR ? -3.2 : WATER.bed; const y = surfaceAt(x, z); return y === null ? heightAt(x, z) : y; };

// ---- water
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        if (x < BOX[0] || x > REACHX[1] || z < BOX[1] || z > BOX[3]) return sea(x, z, out);
        const f = flightAt(x, z), b = basins.length ? basinAt(x, z) : null, c = b ? null : inCanal(x, z);
        const give = (level, floor, kind, u, v) => { if (floor >= level) return null; const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = level; o.depth = level - floor; o.kind = kind; o.flow[0] = u; o.flow[1] = v; return o; };
        if (b) return give(b.level, b.floor, 'pool', 0, 0);
        if (c && inside(x, z)) { const t = canal.T[c.i]; return c.q > WEIR ? give(0, f ?? -3.2, 'pool', 0, 0) : give(WATER.level, f ?? WATER.bed, 'pool', t[0] * 0.12, t[1] * 0.12); }
        if (inside(x, z)) return null;
        const r = sea(x, z, out); if (r && f !== null) { if (f >= 0) return null; r.depth = r.level - f; }
        return r;
    };
}
// Where a towed car (or a swimmer who gives up) goes: the walk beside the canal, the street along the quay.
export function landing(x, z) {
    const c = inCanal(x, z, 1);
    if (c && inside(x, z)) { let best = null; for (let k = 0; k < 24; k++) { const q = clamp(c.q + (k >> 1) * 6 * (k & 1 ? 1 : -1), 12, WEIR - 12), a = along(canal, q), s = c.d > 0 ? 1 : -1, p = [a.x + a.nx * s * 14.6, a.z + a.nz * s * 14.6]; if (inside(...p) && !onRoad(p[0], p[1], 3)) { best = { x: p[0], z: p[1], y: plane(...p) + CURB, yaw: Math.atan2(a.tx, a.tz) }; break; } } return best; }
    if (!inside(x, z) && x > 1330 && toQuay(x, z) < 90) { const n = nearest(byId.bund, x, z), m = nearest(byId.cape, x, z), [s, r] = n.d < m.d ? [byId.bund, n] : [byId.cape, m], a = along(s, clamp(r.q, 12, s.len - 12)); return { x: a.x + a.nx * 1.7, z: a.z + a.nz * 1.7, y: plane(a.x, a.z), yaw: Math.atan2(a.tx, a.tz) }; }
    return null;
}
export const SPAWN = [818, -1262], REGION = BOX;
