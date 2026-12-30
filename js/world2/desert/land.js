// T-059 stage A (?desert=1): what World 2 needs of the desert before anything of it is drawn: the ground reshaped (mesa, canyon, beds of
// the roads), the floors wheels and feet use, the older lanes that end at its roads. Pure numbers, no three.js.
//
// One height field H on the 4 m grid of the island, over the box of plan.js. Where the desert draws its ground (`mask` > 0) the terrain
// asked by physics is H, and the island's own grid lies below it, for its picture only.
import { S, G, REGION, MESA, HALF, VERGE, BANK, ROAD, roads, near, outside, levelAt, edgeAt, halfAt, dry, fbm, footAt, rimAt, STEP, CAP, ARCH, BUTTES, RIDGE, TUNNEL, SALT, saltAt, BUTTS, noise } from './plan.js';
import { along, heightOn, nearest, inRing, toRing, clamp, ss, mix } from './line.js';

export const FILES = ['line', 'plan', 'land', 'rock', 'shapes', 'ground', 'plants', 'props', 'material', 'sand', 'sound', 'jobs', 'worker', 'index'].map(f => 'desert/' + f + '.js').concat('forest/random.js', 'tokyo/arena.js', 'cbd/material.js', 'bay/material.js');
export const SPAWN = [-420, -1512, -Math.PI / 2];
const hyp = Math.hypot;
export const land = { H: null, mask: null, old: null, sides: null, digMs: 0 };
const cellOf = (x, z) => x >= G.x0 && z >= G.z0 && x < G.x0 + (G.nx - 1) * S && z < G.z0 + (G.nz - 1) * S;
const read = (A, x, z) => { const u = (x - G.x0) / S, v = (z - G.z0) / S, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G.nx + i, p = A[k], q = A[k + G.nx + 1]; return a > b ? p + (A[k + 1] - p) * a + (q - A[k + 1]) * b : p + (A[k + G.nx] - p) * b + (q - A[k + G.nx]) * a; };      // the triangles of the picture and of the physics
export const groundAt = (x, z) => read(land.H, x, z), maskAt = (x, z) => cellOf(x, z) ? read(land.mask, x, z) : -99, oldAt = (x, z) => cellOf(x, z) ? read(land.old, x, z) : 64, holds = (x, z) => maskAt(x, z) > 0;
// Whether a square of the grid has any ground of the desert.
const ours = (x, z) => { if (!cellOf(x, z)) return false; const k = Math.floor((z - G.z0) / S) * G.nx + Math.floor((x - G.x0) / S), M = land.mask; return M[k] > 0 || M[k + 1] > 0 || M[k + G.nx] > 0 || M[k + G.nx + 1] > 0; };

// ---- the older roads that end at those of the desert
export function cut(net, terrain = null) {
    const roads = [], P = terrain && terrain.profiles;
    for (const r of net.roads) { const b = BUTTS.find(b => b[2] === r.id); if (!b) { roads.push(r); continue; } if (!b[3]) continue; const o = { ...r, pts: r.pts.slice(0, b[3]), to: null }; for (const k of ['context', 'offset', 'exit', 'exitInset', 'rim']) delete o[k]; if (P && P.has(r.id)) P.set(r.id, P.get(r.id).slice(0, b[3])); roads.push(o); }
    const have = new Set(roads.map(r => r.id)); return { ...net, roads, junctions: net.junctions.map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length && j.id !== 'Windridge') };
}
// Metres to the paving of the nearest older road, up to 64. list: [{ half, pts: [[x, z], ...] }].
function gaps(list) {
    const A = new Float32Array(G.nx * G.nz).fill(64);
    for (const { half, pts } of list) for (let k = 1; k < pts.length; k++) {
        const [ax, az] = pts[k - 1], u = pts[k][0] - ax, v = pts[k][1] - az, l = u * u + v * v || 1, R = half + 64, i0 = Math.max(0, Math.ceil((Math.min(ax, ax + u) - R - G.x0) / S)), i1 = Math.min(G.nx - 1, Math.floor((Math.max(ax, ax + u) + R - G.x0) / S)), j0 = Math.max(0, Math.ceil((Math.min(az, az + v) - R - G.z0) / S)), j1 = Math.min(G.nz - 1, Math.floor((Math.max(az, az + v) + R - G.z0) / S));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = G.x0 + i * S - ax, z = G.z0 + j * S - az, t = clamp((x * u + z * v) / l, 0, 1), d = hyp(x - u * t, z - v * t) - half, n = j * G.nx + i; if (d < A[n]) A[n] = d; }
    }
    return A;
}

// ---- heights
// The land without mesa and canyon: between the heights of the roads round it, by nearness; on a grid of 16 m.
function plains(Own, M) {
    const T = 4, w = Math.ceil((G.nx - 1) / T) + 1, h = Math.ceil((G.nz - 1) / T) + 1, F = new Float32Array(w * h), from = [];
    for (const r of roads) { if (r.id === 'rim') continue; for (let q = 0; q <= r.len; q += 12) { if (r.id === 'canyon' && q > 70 && q < r.len - 60) continue; const a = along(r, q); from.push(a.x, a.z, a.y); } }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = G.x0 + i * S * T, z = G.z0 + j * S * T; let W = 0, Y = 0; for (let k = 0; k < from.length; k += 3) { const d = (x - from[k]) ** 2 + (z - from[k + 1]) ** 2 + 60, c = 1 / (d * Math.sqrt(d)); W += c; Y += c * from[k + 2]; } F[j * w + i] = Y / W; }
    return (i, j) => { const u = i / T, v = j / T, a = Math.min(w - 2, u | 0), b = Math.min(h - 2, v | 0), f = u - a, g = v - b, k = b * w + a; return (F[k] * (1 - f) + F[k + 1] * f) * (1 - g) + (F[k + w] * (1 - f) + F[k + w + 1] * f) * g; };
}
// How high the mesa stands above that land, 0 to 1: a slope of fallen rock, a cliff, the flat top.
const mesaAt = (x, z) => { if (x < -1440 || x > 300 || z < -1530 || z > -1010) return 0; const m = (inRing(MESA, x, z) ? 1 : -1) * toRing(MESA, x, z) + (noise(x / 46, z / 46, 50) - 0.5) * 34 + (noise(x / 15, z / 15, 51) - 0.5) * 9; return 0.42 * ss((m + 58) / 60) + 0.58 * ss((m + 1) / 13); };
const topAt = (x, z) => 53 + 6 * (fbm(x / 120, z / 120, 52) - 0.5) + 2 * ss((-1290 - z) / 60);
// Heaps of fallen rock round everything that stands by itself.
function heap(x, z) {
    let y = 0; for (const b of BUTTES) { if (b.kind === 1) continue; const d = hyp(x - b.x, z - b.z); if (d > b.r * 2.7) continue; y = Math.max(y, b.h * 0.17 * (1 - ss((d - b.r * 0.7) / (b.r * 2)))); }
    const u = (x - RIDGE.x) * TUNNEL.nx + (z - RIDGE.z) * TUNNEL.nz, v = (x - RIDGE.x) * TUNNEL.tx + (z - RIDGE.z) * TUNNEL.tz, d = hyp(u / RIDGE.r, v / RIDGE.r2); return d < 2 ? Math.max(y, 9 * (1 - ss((d - 0.72) / 0.85))) : y;
}
// Metres into a road of ours that goes on where an older one was cut: there the land is ours, close as the end of the older one is.
const beyondCut = L => { let t = 0; for (const [id, end] of BUTTS) { const h = L[ROAD[id].i]; if (id === 'south' || h.d > halfAt(h.r, h.q) + 5) continue; const v = end ? h.r.len - h.q : h.q; if (v < 16) t = Math.max(t, v); } return t; };
export function dig(terrain, others) {
    const t0 = performance.now(), { heights, quantum, offset, GRID: I, heightAt: was } = terrain, { nx, nz } = G, K = nx * nz, node = (i, j) => (j + (G.z0 - I.z0) / S) * I.nx + i + (G.x0 - I.x0) / S, H = new Float32Array(K), M = new Float32Array(K), Own = new Float32Array(K), E = gaps(others), C = ROAD.canyon;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = G.x0 + i * S, z = G.z0 + j * S; Own[k] = offset + quantum * heights[node(i, j)]; M[k] = (inRing(REGION, x, z) ? 1 : -1) * toRing(REGION, x, z); }
    const low = plains(Own, M);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
        if (M[k] <= 0) { H[k] = Own[k]; continue; }
        const x = G.x0 + i * S, z = G.z0 + j * S, L = near(x, z); let gap = 1e9, W = 0, D = 0; for (const h of L) if (h.d < 1e8) gap = Math.min(gap, h.d - halfAt(h.r, h.q));
        const free = ss((gap - 5) / 16), up = mesaAt(x, z), base = low(i, j); let y = base + (topAt(x, z) - base) * up + free * heap(x, z);
        // Dunes and hollows; on the mesa bare humps.
        y += free * (1 - up) * ((noise(x / 58 + z / 160, z / 34, 54) - 0.45) * 2.6 + (noise(x / 21, z / 17, 55) - 0.5) * 0.9) + free * up * (noise(x / 24, z / 24, 56) - 0.5) * 2.6;
        { const s = saltAt(x, z); if (s > 0) y = mix(y, SALT.y, s); }
        // Along a road the whole slope follows it, not its bed alone.
        for (const h of L) { if (h.d > 45 || h.r === C) continue; const w = 1 - ss((h.d - 6) / 39); W += w; D += w * (heightOn(h.r, h.q) - y); } if (W > 0) y += D / Math.max(1, W);
        // The canyon: its floor, scree at the foot of the walls; behind them (rock.js) the ground climbs to the mesa.
        const c = L[C.i]; if (c.d < 1e8) { const s = c.o < 0 ? -1 : 1, F = footAt(c.q, s), R = rimAt(c.q, s), f = heightOn(C, c.q) + 0.1 + 2.3 * ss((c.d - 8.5) / (F - 7.5)) * (0.7 + 0.6 * noise(x / 9, z / 9, 57)); if (y > f) y = mix(f, y, ss((c.d - R - STEP) / 7)); }
        // Near older roads, at the rim and by the sea the old land stays.
        const keep = ss((E[k] - 5) / 30) * ss((M[k] - 5) / 62) * ss((Own[k] - 1.2) / 3); H[k] = mix(Own[k], y, keep);
    }
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) if (M[k] > 0 && E[k] < 12) { const t = beyondCut(near(G.x0 + i * S, G.z0 + j * S)); if (t > 0) E[k] = Math.max(E[k], 0.5 + 0.6 * t); }
    // Beds: the level of the road under it, a slope beside it as long as it is high. Between two roads both count, by their nearness.
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
        if (M[k] <= 0) continue; const x = G.x0 + i * S, z = G.z0 + j * S; let W = 0, Y = 0, keep = 1, close = 1e9;
        for (const h of near(x, z)) { if (h.d > 1e8) continue; const e = outside(h, x, z) - VERGE, y = levelAt(h.r, h.q, x, z), far = clamp(6 + 1.7 * Math.abs(H[k] - y), 6, 30), f = e <= 0 ? 1 : 1 - ss(e / far); if (f <= 0) continue; const w = f / Math.max(0.35, e + 0.35) ** 2; W += w; Y += w * y; keep *= 1 - f; close = Math.min(close, e); }
        if (W > 0) { const f = ss((E[k] - 0.5) / 5); H[k] = mix(H[k], mix(Y / W, H[k], keep), f); if (close < 7) H[k] -= 0.62 * (1 - ss((close - 0.4) / 6)) * ss((M[k] - 1) / 5) * f; }
    }
    Object.assign(land, { H, mask: M, old: E });
    land.sides = roads.map(r => [-1, 1].map(s => { const n = Math.ceil(r.len), A = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { const q = Math.min(i, r.len), a = along(r, q), o = s * (edgeAt(r, q, s) + VERGE + BANK), x = a.x + a.nx * o, z = a.z + a.nz * o; A[i] = cellOf(x, z) ? groundAt(x, z) : was(x, z); } return A; }));
    // The island's own grid, now for the picture alone, lies lower: under the lowest ground within reach of a coarse ring of the clipmap.
    const least = (A, n) => { const a = new Float32Array(K), b = new Float32Array(K); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = 1e9; for (let q = Math.max(0, i - n); q <= Math.min(nx - 1, i + n); q++) v = Math.min(v, A[j * nx + q]); a[j * nx + i] = v; } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let v = 1e9; for (let q = Math.max(0, j - n); q <= Math.min(nz - 1, j + n); q++) v = Math.min(v, a[q * nx + i]); b[j * nx + i] = v; } return b; };
    const L = [H, least(H, 1), least(H, 2), least(H, 4), least(H, 8), least(H, 16)];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const m = M[k]; if (m <= 0 || H[k] < 0.4) continue; const n = m < 7 ? 1 : m < 13 ? 2 : m < 24 ? 3 : m < 48 ? 4 : 5, y = Math.max(0.35, Math.min(Own[k], L[n][k]) - Math.min(3, 0.3 * m)); heights[node(i, j)] = clamp(Math.round((y - offset) / quantum), -32768, 32767); }
    // Physics, roads, water and the other districts ask here from now on. `was` still reads the old heights of squares that are not ours.
    terrain.heightAt = (x, z) => ours(x, z) ? read(H, x, z) : was(x, z);
    // The picture of the old ground beside us keeps its colour: no pale line along the rim.
    terrain.hueHeight = (x, z, h) => { const i = Math.round((x - G.x0) / S), j = Math.round((z - G.z0) / S); return i >= 0 && j >= 0 && i < nx && j < nz && M[j * nx + i] > 0 ? Own[j * nx + i] : h; };
    land.digMs = performance.now() - t0; return land;
}
export const state = () => ({ H: land.H, mask: land.mask, old: land.old, sides: land.sides });
export const restore = s => Object.assign(land, s);

// ---- floors. yRef: height of the body that asks; what is above its head is not its floor.
const sideAt = (r, q, s) => { const A = land.sides[r.i][s < 0 ? 0 : 1], u = clamp(q, 0, A.length - 1.001), i = Math.floor(u); return mix(A[i], A[i + 1], u - i); };
// Lanes lie on the island's ground, tilted as it is: where one of ours goes on in one, its paving begins on that ground.
export const seamY = (r, q, x, z, y) => (r === ROAD.knoll || r === ROAD.gate) && q < 9 && cellOf(x, z) ? mix(groundAt(x, z) + 0.03, y, ss(q / 9)) : y;
// The paving, its shoulder and the bank down to the ground.
export function roadFloor(x, z, L = near(x, z)) {
    let best = null, e0 = 1e9; for (const h of L) { if (h.d > 40) continue; const e = outside(h, x, z); if (e < e0) { e0 = e; best = h; } }
    if (!best || e0 > VERGE + BANK) return null; const y = seamY(best.r, best.q, x, z, levelAt(best.r, best.q, x, z)); if (e0 <= VERGE) return y; const g = sideAt(best.r, best.q, best.o), t = (e0 - VERGE) / BANK; return Math.max(mix(y, g, t), cellOf(x, z) ? groundAt(x, z) : -99);
}
// The rock over the edge of the canyon (rock.js draws it), or null: its level is that of the mesa behind it.
export const capY = (q, s) => { const C = ROAD.canyon, a = along(C, q), o = s * (rimAt(q, s) + STEP + 8.5); return groundAt(a.x + a.nx * o, a.z + a.nz * o); };
export const WALL = 9;      // the least height of a wall
// How much of a wall stands at q: none where another road comes in, or where the land is no higher.
export function wallAt(q, s) { const C = ROAD.canyon; if (q < 40 || q > C.len - 26) return 0; const a = along(C, q); let f = ss((capY(q, s) - a.y - WALL) / 6); if (f > 0) for (const o of [footAt(q, s), rimAt(q, s), rimAt(q, s) + CAP]) for (const h of near(a.x + a.nx * o * s, a.z + a.nz * o * s)) if (h.r !== C && h.d < 1e8) f = Math.min(f, ss((h.d - halfAt(h.r, h.q) - 5) / 7)); return f; }
export function floorAt(x, z, yRef = NaN) {
    if (!land.H || !cellOf(x, z)) return null; const L = near(x, z), road = land.old && oldAt(x, z) < -0.3 && !(beyondCut(L) > 0.05) && !(z > -1704 && z < -1688 && x > 38 && x < 60) ? null : roadFloor(x, z, L);
    if (yRef === yRef) { const c = L[ROAD.canyon.i]; if (c.d < 45) { const s = c.o < 0 ? -1 : 1, R = rimAt(c.q, s); if (c.d > R - 0.8 && c.d < R + CAP) { if (yRef > road + 12 || road === null) { const y = capY(c.q, s); if (yRef > y - 2.2 && wallAt(c.q, s) > 0.6) return Math.max(y, cellOf(x, z) ? groundAt(x, z) : y); } } const u = c.q - ARCH.q; if (Math.abs(u) < ARCH.half) { const y = ARCH.top(c.o); if (y !== null && yRef > y - 2.2) return y; } } }
    return road;
}
export const withTown = heightAt => (x, z) => floorAt(x, z) ?? heightAt(x, z);
export const joinWater = () => {}, landing = () => null, hold = () => false;
export const NAMES = { desert: ['Dust Creek Desert', '塵溪沙漠'], canyon: ['Red Canyon', '紅岩峽谷'], mesa: ['Mesa Overlook', '平頂山觀景路'], salt: ['Salt Flat', '白鹽灘'], gate: ['Red Gate', '紅門'], tunnel: ['Shinmachi Tunnel', '新町隧道'], town: ['Dust Creek', '塵溪鎮'] };
export const say = n => n[globalThis.document?.documentElement.lang === 'en' ? 0 : 1];
export function districtAt(x, z) {
    if (!land.H || !holds(x, z) || dry(x, z) < 0.3) return null; if (saltAt(x, z) > 0.4) return say(NAMES.salt); const T = TUNNEL, u = (x - T.x) * T.tx + (z - T.z) * T.tz, v = (x - T.x) * T.nx + (z - T.z) * T.nz; if (Math.abs(u) < 60 && Math.abs(v) < 12) return say(NAMES.tunnel);
    for (const h of near(x, z)) if (h.d < 30) { if (h.r === ROAD.canyon) return say(h.q < 90 ? NAMES.gate : NAMES.canyon); if (h.r === ROAD.rim && groundAt(x, z) > 40) return say(NAMES.mesa); if (h.r === ROAD.main && h.q > 90 && h.q < 470) return say(NAMES.town); } return say(NAMES.desert);
}
// Trees and street furniture of downtown (cbd/index.js clearRows): none where the grass has ended, none on the road that comes in there.
export const keepClear = before => Object.assign((kind, x, z) => !!before && before(kind, x, z) || holds(x, z) && (dry(x, z) > 0.3 || near(x, z).some(h => h.d < 1e8 && outside(h, x, z) < 2.5)), { everywhere: true });
// Plants of a neighbour (points of `stride` numbers, x y z first) on land that the desert has reshaped: down below on its roads, else on the new ground.
export function settle(P, stride, gap) { for (let i = 0; i < P.length; i += stride) { const x = P[i], z = P[i + 2]; if (!holds(x, z)) continue; let d = 1e9; for (const h of near(x, z)) if (h.d < 1e8) d = Math.min(d, outside(h, x, z)); const y = groundAt(x, z); if (d < gap) P[i + 1] = -500; else if (Math.abs(P[i + 1] - y) > 0.12) P[i + 1] = y - 0.05; } return P; }
// Metres to a way of the desert, for the sand under the wheels: 0 on the paving.
export { ROAD, roads, along, nearest, HALF };
