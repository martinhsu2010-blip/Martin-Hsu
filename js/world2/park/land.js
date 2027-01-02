// T-060 stage A (?park=1): what World 2 needs of the park before anything of it is drawn: the ground reshaped, the floors wheels and
// feet use, the water, the roads of the island that end or go. Pure numbers, no three.js.
//
// One height field H on the 4 m grid of the island, as in ../hill/land.js: at the rim it is the island's own ground, inside the old
// roads are smoothed away, squares and buildings stand level, paths, roads and rails lie on beds. Where the park draws its ground
// (`mask` > 0) the island's terrain lies below it.
import { SHORES, bedAt, WATER_DROP, REGION, BOX, inRing, toRing, clamp, mix, ss, LINES, lineOf, near, halfOf, PLAZAS, SITES, SITE, offSite, LAKES, RIVER, POOL, SPLASH, offEllipse, offRiver, offPool, off, along, nearestOn, landAt, REMOVE, TRIM, MOUTHS, TOWN_EDGE, GATE_ROAD, PARKING, RAIL_HALF } from './plan.js';
import { floorOf } from './decks.js';

export { REGION, BOX, inRing, toRing };
export const FILES = ['plan', 'land', 'decks', 'kit', 'shapes', 'tracks', 'motion', 'parade', 'machines', 'stations', 'houses', 'things', 'layout', 'ground', 'shore', 'rocks', 'castle', 'landmarks', 'signs', 'leaves', 'solids', 'material', 'show', 'sound', 'jobs', 'worker', 'index', 'seats', 'rider', 'cabin', 'cockpit', 'seat', 'rides', 'drive', 'posts', 'feel', 'hud', 'mates', 'photo', 'ride', 'wheels', 'cable', 'folk', 'people', 'visitors', 'poses', 'riders', 'carry', 'wallet', 'synth', 'booms', 'toys', 'panel', 'sfx', 'games', 'meals', 'snaps', 'manor', 'play', 'plays', 'around'].map(f => 'park/' + f + '.js').concat('forest/random.js', 'forest/trees.js', 'forest/paint.js', 'hill/trees.js', 'hill/paint.js', 'tokyo/arena.js', 'cbd/material.js', 'bay/material.js');
const hyp = Math.hypot; export const S = 4, G = { x0: BOX[0], z0: BOX[1], step: S, nx: (BOX[2] - BOX[0]) / S + 1, nz: (BOX[3] - BOX[1]) / S + 1 };
export const land = { H: null, mask: null, level: {}, digMs: 0 };
const cellOf = (x, z) => { const u = (x - G.x0) / S, v = (z - G.z0) / S; return u >= 0 && v >= 0 && u < G.nx - 1 && v < G.nz - 1; };
const read = (A, x, z) => { const u = (x - G.x0) / S, v = (z - G.z0) / S, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G.nx + i, p = A[k], q = A[k + G.nx + 1]; return a > b ? p + (A[k + 1] - p) * a + (q - A[k + 1]) * b : p + (A[k + G.nx] - p) * b + (q - A[k + G.nx]) * a; };      // the triangles of the picture
// The field H is the ground without its lakes; the bed of each is a smooth hollow in it (plan.js). NEAR: by cell, which one is near.
const NEAR = (() => { const A = new Uint8Array(G.nx * G.nz); SHORES.forEach((s, n) => { for (let j = 0; j < G.nz - 1; j++) { const z = G.z0 + (j + 0.5) * S; if (Math.abs(z - s.e.z) > s.e.rz + 8) continue; for (let i = 0; i < G.nx - 1; i++) { const x = G.x0 + (i + 0.5) * S; if (Math.abs(x - s.e.x) <= s.e.rx + 8 && s.at(x, z) < 5) A[j * G.nx + i] = n + 1; } } }); return A; })();
export function hollow(x, z) { const n = NEAR[Math.floor((z - G.z0) / S) * G.nx + Math.floor((x - G.x0) / S)]; if (!n) return 0; const s = SHORES[n - 1], d = s.at(x, z); return d < 0 ? bedAt(-d, s.deep) : 0; }
export const groundAt = (x, z) => { x = clamp(x, G.x0, BOX[2] - 0.01); z = clamp(z, G.z0, BOX[3] - 0.01); return read(land.H, x, z) - hollow(x, z); }, maskAt = (x, z) => cellOf(x, z) ? read(land.mask, x, z) : -99, holds = (x, z) => land.H !== null && maskAt(x, z) > 0;

// ---- the roads of the island: some go, some end a few metres inside. net: { roads, junctions, decks }.
export function cut(net, terrain = null) {
    const roads = [], gone = new Set(REMOVE); for (const r of net.roads) { if (gone.has(r.id)) continue; const x = TRIM[r.id]; if (x === undefined) { roads.push(r); continue; } let n = r.pts.length; while (n > 2 && r.pts[n - 1][0] < x) n--; const a = r.pts[n - 1], b = r.pts[n], t = b ? (a[0] - x) / (a[0] - b[0]) : 0, last = b ? [a.map((v, i) => mix(v, b[i], t))] : [], ys = terrain?.profiles.get(r.id); if (ys && b) terrain.profiles.set(r.id, ys.constructor.from([...ys.slice(0, n), mix(ys[n - 1], ys[n], t)])); const { context, offset, exit, exitInset, rim, ...rest } = r; roads.push({ ...rest, pts: [...r.pts.slice(0, n), ...last] }); }
    const have = new Set(roads.map(r => r.id));
    return { ...net, roads, junctions: net.junctions.filter(j => !inRing(REGION, j.x, j.z)).map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length), decks: net.decks.filter(d => !gone.has(d.id)) };
}

// ---- heights
function blur(A, times, M) { const { nx, nz } = G; let a = A.slice(), b = a.slice(); for (let n = 0; n < times; n++) { for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (M[k] < 2) continue; b[k] = 0.25 * a[k] + 0.125 * (a[k - 1] + a[k + 1] + a[k - nx] + a[k + nx]) + 0.0625 * (a[k - nx - 1] + a[k - nx + 1] + a[k + nx - 1] + a[k + nx + 1]); } [a, b] = [b, a]; } return a; }
// townAt: level of a carriageway of the old town (../oldtown/land.js).
export function dig(terrain, townAt = null) {
    const t0 = performance.now(), { heights, quantum, offset, GRID: I } = terrain, { nx, nz } = G, K = nx * nz, node = (i, j) => (j + (G.z0 - I.z0) / S) * I.nx + i + (G.x0 - I.x0) / S, X = i => G.x0 + i * S, Z = j => G.z0 + j * S, M = new Float32Array(K), Own = new Float32Array(K);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { Own[k] = offset + quantum * heights[node(i, j)]; M[k] = (inRing(REGION, X(i), Z(j)) ? 1 : -1) * toRing(REGION, X(i), Z(j)); }
    let H = blur(Own, 34, M); for (let k = 0; k < K; k++) H[k] = mix(Own[k], H[k], ss(M[k] / 22));
    // Dry land under everything that stands near the sea.
    const low = (x, z) => { let d = Math.min(off(x, z, 'path rail road')); for (const s of SITES) d = Math.min(d, offSite(s, x, z)); return d; };
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) if (M[k] > 0 && H[k] < 3.2) { const d = low(X(i), Z(j)); if (d < 24) H[k] = mix(Math.max(H[k], 3.2), H[k], ss((d - 5) / 19)); }
    // Levelled squares and building plots, each at the mean of its ground.
    const level = land.level = {}; for (const s of SITES) { let sum = 0, n = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const x = s.x + u / 4 * s.hx, z = s.z + v / 4 * s.hz; if (offSite(s, x, z) > 0) continue; sum += read(H, x, z); n++; } level[s.id] = Math.max(3, sum / n); }
    level.house = level.mansion; level.river -= 2.6; level.pool = level.river - 2.4; level.kart -= 1; level.lake = level.centre = level.centre * 0.6 + level.lake * 0.4; level.north = null; level.south = null; level.stand = null; level.wood = null; level.parking = null; level.maze = level.maze - 0.4;
    const pads = [...SITES, ...PLAZAS.filter(p => !SITE[p.id])].filter(s => level[s.id] !== null && level[s.id] !== undefined);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { if (M[k] <= 0) continue; const x = X(i), z = Z(j); let W = 0, Y = 0, keep = 1; for (const s of pads) { const e = offSite(s, x, z) - 3; if (e > 34) continue; const y = level[s.id], far = clamp(8 + 1.6 * Math.abs(H[k] - y), 10, 34), f = e <= 0 ? 1 : 1 - ss(e / far); if (f <= 0) continue; const w = f / Math.max(0.5, e + 0.5) ** 2; W += w; Y += w * y; keep *= 1 - f; } if (W > 0) H[k] = mix(mix(Y / W, H[k], keep), H[k], 1 - ss(M[k] / 14)); }
    // Beds. Along a line the level follows the ground, smoothed; where lines meet the ends are pinned to what is there.
    const own = blur(H, 3, M), lineOn = (l, i) => pads.find(s => offSite(s, l.pts[i][0], l.pts[i][1]) < (s.id === 'river' ? 20 : 2)); for (const l of LINES) l.y = Float32Array.from(l.pts, p => read(own, p[0], p[1]));
    for (const l of LINES) { if (l.kind === 'path') continue; const n = l.pts.length, times = l.kind === 'rail' ? 700 : l.kind === 'road' ? 260 : 200; let y = l.y; for (let t = 0; t < times; t++) { const o = y.slice(); for (let i = 0; i < n; i++) { if (!l.loop && (i === 0 || i === n - 1)) continue; const a = l.loop && i === 0 ? n - 2 : i - 1, b = l.loop && i === n - 1 ? 1 : i + 1; y[i] = 0.5 * o[i] + 0.25 * (o[a] + o[b]); } } }
    // The net of paths: level on the squares, between them as even a slope as the net allows, leaning a little on the ground.
    const net = LINES.filter(l => l.kind === 'path'), rail = lineOf('rail'), street = net[0], pin = net.map(l => l.pts.map((p, i) => { const s = lineOn(l, i); return s ? level[s.id] : null; })), joint = [];
    { const [s] = nearestOn(rail, -100, 1474), at = along(rail, s).i; street.pts.forEach((p, i) => { if (Math.abs(p[1] - 1474) < 5) pin[0][i] = rail.y[at]; }); }
    net.forEach((l, a) => { for (const i of [0, l.pts.length - 1]) { if (pin[a][i] !== null) continue; let best = null, d = 9; net.forEach((m, b) => { if (b === a) return; m.pts.forEach((p, k) => { const e = hyp(p[0] - l.pts[i][0], p[1] - l.pts[i][1]); if (e < d - 1e-6) { d = e; best = [b, k]; } }); }); if (best) joint.push([a, i, ...best]); } });
    const base = net.map(l => l.y.slice()), F = net.map((l, a) => Float64Array.from(l.y, (v, i) => pin[a][i] ?? v)), fast = 1.9;
    for (let t = 0; t < 900; t++) {
        F.forEach((f, a) => { const m = f.length - 1; for (let i = 1; i < m; i++) if (pin[a][i] === null) f[i] += fast * ((f[i - 1] + f[i + 1]) * 0.4995 + base[a][i] * 0.001 - f[i]); });
        for (const [a, i, b, k] of joint) { const f = F[a], g = F[b], in_ = f[i ? i - 1 : 1], l = g[Math.max(0, k - 1)], r = g[Math.min(g.length - 1, k + 1)], v = pin[b][k] ?? (in_ + l + r) / 3; f[i] = v; g[k] = v; }
    }
    net.forEach((l, a) => { l.y = Float32Array.from(F[a]); });
    const lineY = h => mix(h.line.y[h.i], h.line.y[h.i + 1], h.t);
    const bed = kinds => { const O = H.slice(); for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { if (M[k] <= 0) continue; let W = 0, Y = 0, keep = 1; for (const h of near(X(i), Z(j))) { if (!kinds.includes(h.line.kind)) continue; const e = h.d - halfOf(h.line, h.s) - (h.line.kind === 'path' ? 2.5 : 3.5), y = lineY(h), far = clamp(5 + 1.8 * Math.abs(O[k] - y), 7, 26), f = e <= 0 ? 1 : 1 - ss(e / far); if (f <= 0) continue; const w = f / Math.max(0.4, e + 0.4) ** 2; W += w; Y += w * y; keep *= 1 - f; } if (W > 0) H[k] = mix(O[k], mix(Y / W, O[k], keep), ss((M[k] + 1) / 6)); } };
    bed('path'); bed('kart'); bed('rail'); bed('road');
    // Under the last metres of a road of the island lies the bed it was given, so that its surface goes on over the park's asphalt.
    for (const m of MOUTHS) for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { if (M[k] <= 0) continue; const a = (m.x - 3 - X(i)) / 14, e = (Math.abs(Z(j) - m.z) - m.half - 4) / 7; if (a < 1 && e < 1) H[k] = mix(Own[k], H[k], Math.max(ss(a), ss(e))); }
    // Where paths cross a square its level counts again.
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { if (M[k] <= 0) continue; for (const s of pads) { const e = offSite(s, X(i), Z(j)); if (e < 5 && !(off(X(i), Z(j), 'road rail') < 5)) H[k] = mix(level[s.id], H[k], ss((e - 1) / 4)); } }
    // The main street and the railway cross at one level.
    { const c = [-100, 1474], y = read(H, ...c); for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const d = hyp(X(i) - c[0], Z(j) - c[1]); if (d < 18) H[k] = mix(y, H[k], ss((d - 9) / 9)); } }
    // Water: the level is a hand below the rim; the ground round it is level with the rim, the bed is a hollow of its own (hollow()).
    for (const s of SHORES) { const y = level[{ centre: 'lake', splash: 'river' }[s.id] || s.id]; level[s.id + 'Water'] = y - WATER_DROP; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const d = s.at(X(i), Z(j)); if (d < 11) H[k] = d < 6 ? y : mix(y, H[k], ss((d - 6) / 5)); } }
    level.poolWater = level.pool - 0.3; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = X(i), z = Z(j); if (offPool(x, z) < -0.5) H[k] = level.pool - POOL.deep * ss((z - POOL.z + POOL.hz) / (2 * POOL.hz) * 1.25) - 0.02; }
    for (let k = 0; k < K; k++) if (M[k] <= 0) H[k] = Own[k];
    // The way in from the old town starts at the level of its carriageway.
    if (townAt) for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = X(i), z = Z(j), e = Math.abs(x - GATE_ROAD.pts.at(-1)[0]) - GATE_ROAD.h; if (e > 6 || z < TOWN_EDGE - S || z > TOWN_EDGE + 24) continue; H[k] = mix(townAt(x, Math.min(z, TOWN_EDGE)), H[k], Math.max(ss((z - TOWN_EDGE) / 24), ss((e - 2) / 4))); }
    Object.assign(land, { H, mask: M }); level.mine = groundAt(-33, 2102.4);      // at the foot of the stairs where the mine train halts (stations.js)
    for (const l of LINES) l.y = Float32Array.from(l.pts, p => groundAt(p[0], p[1]));
    { const l = lineOf('rail'), n = l.y.length; for (let t = 0; t < 40; t++) { const o = l.y.slice(); for (let i = 0; i < n; i++) l.y[i] = 0.5 * o[i] + 0.25 * (o[i ? i - 1 : n - 2] + o[i < n - 1 ? i + 1 : 1]); } }
    // The island's own terrain lies below: the lowest ground within reach of a coarse ring of the clipmap, less near the rim;
    // hardly at all where a road crosses the rim, or wheels would feel a dip there.
    const least = (A, n) => { const a = new Float32Array(K), b = new Float32Array(K); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = 1e9; for (let q = Math.max(0, i - n); q <= Math.min(nx - 1, i + n); q++) v = Math.min(v, A[j * nx + q]); a[j * nx + i] = v; } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let v = 1e9; for (let q = Math.max(0, j - n); q <= Math.min(nz - 1, j + n); q++) v = Math.min(v, a[q * nx + i]); b[j * nx + i] = v; } return b; };
    const F0 = H.slice(); for (let j = 0, k = 0; j < nz - 1; j++, k++) for (let i = 0; i < nx - 1; i++, k++) F0[k] -= hollow(X(i), Z(j));
    const L = [F0, least(F0, 1), least(F0, 2), least(F0, 4), least(F0, 8), least(F0, 16)];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const m = M[k]; if (m <= 0) continue; if (H[k] < 0.4) { heights[node(i, j)] = clamp(Math.floor((Math.min(Own[k], H[k]) - 0.3 - offset) / quantum), -32768, 32767); continue; } const n = m < 7 ? 1 : m < 13 ? 2 : m < 24 ? 3 : m < 48 ? 4 : 5, drop = m < 6 && MOUTHS.some(q => Math.abs(X(i) - q.x) < 9 && Math.abs(Z(j) - q.z) < q.half + 5) ? 0.04 : Math.min(3, 0.3 * m), y = Math.max(0.35, Math.min(H[k], drop < 0.1 ? 1e9 : L[n][k]) - drop); heights[node(i, j)] = clamp(Math.round((y - offset) / quantum), -32768, 32767); }
    land.digMs = performance.now() - t0; return land;
}
// For the worker: what dig() found.
export const state = () => ({ H: land.H, mask: land.mask, level: land.level, lines: LINES.map(l => l.y) });
export function restore(s) { land.H = s.H; land.mask = s.mask; land.level = s.level; LINES.forEach((l, i) => { l.y = s.lines[i]; }); return land; }
// Level of a line at s metres.
export function lineAt(l, s) { const p = along(l, s); return { ...p, y: mix(l.y[p.i], l.y[p.i + 1], p.t) }; }

// ---- floors. yRef: height of the body that asks; a deck above its head is not its floor.
export function floorAt(x, z, yRef = NaN) {
    if (!holds(x, z)) return null; const g = groundAt(x, z), top = yRef === yRef ? yRef + 0.7 : Infinity, d = floorOf(x, z, top, g); return d === null ? g : Math.max(d, g);
}
// The street through the pavement of the old town, for join() of its land.js. town: that module.
export const joints = town => town.weave([{ ...GATE_ROAD }], [...town.STREETS]);
export const withTown = heightAt => (x, z) => holds(x, z) ? groundAt(x, z) : heightAt(x, z);

// ---- water: lakes, river, pools. The sea at the south rim is the island's own.
const bodies = [...SHORES.map(s => [s.id, s.at, -0.05]), ['pool', offPool, -0.4]];
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        if (!holds(x, z)) return sea(x, z, out); const g = groundAt(x, z); if (g < 0.2) return sea(x, z, out);
        for (const [id, at, from] of bodies) { if (at(x, z) > from) continue; const level = land.level[id + 'Water'], f = floorOf(x, z, Infinity, g); if (g >= level || f !== null && f > level) return null; const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = level; o.depth = level - g; o.kind = 'river'; if (id === 'river') { const u = x - RIVER.x, v = z - RIVER.z, l = hyp(u, v) || 1; o.flow[0] = -v / l * 0.7; o.flow[1] = u / l * 0.7; } else o.flow[0] = o.flow[1] = 0; return o; }
        return null;
    };
}
// Where a towed car goes: the nearest road.
export function landing(x, z) { if (!holds(x, z)) return null; let b = 1e9, r = null, s = 0; for (const l of LINES) { if (l.kind !== 'road') continue; const [q, d] = nearestOn(l, x, z); if (d < b) { b = d; r = l; s = clamp(q, Math.min(12, l.len / 2), Math.max(l.len - 12, l.len / 2)); } } const a = lineAt(r, s); return { x: a.x - a.tz * 3, y: a.y, z: a.z + a.tx * 3, yaw: Math.atan2(a.tx, a.tz) }; }

// ---- names
export const NAMES = { park: ['Starlight Park', '星光樂園'], lands: [['Starlight Gardens', '星光花園'], ['Fairytale Woods', '童話森林'], ['Speedway', '極速區'], ['Splash Lagoon', '水上樂園'], ['Frontier Creek', '西部小鎮'], ['Tomorrow Pier', '未來碼頭']], gate: ['Starlight Park, Main Gate', '星光樂園大門'], road: ['Starlight Parkway', '星光大道'], parking: ['Starlight Park Car Park', '星光樂園停車場'], ferris: ['Starlight Wheel', '星光摩天輪'], hotel: ['Starlight Hotel', '星光飯店'] };
export const say = n => n[globalThis.document?.documentElement.lang === 'en' ? 0 : 1];
export function districtAt(x, z) { if (!holds(x, z)) return null; if (off(x, z, 'road') < 2) return say(x > PARKING[0] && x < PARKING[2] && z < PARKING[3] + 2 && z > PARKING[1] ? NAMES.parking : NAMES.road); if (hyp(x + 100, z - 1424) < 42) return say(NAMES.gate); if (hyp(x - 230, z - 1668) < 58) return say(NAMES.ferris); if (offSite(SITE.hotel, x, z) < 3) return say(NAMES.hotel); return say(NAMES.park) + ' · ' + say(NAMES.lands[landAt(x, z)]); }
export const SPAWN = [-100, 1392, 0];      // before the gate, facing it
void RAIL_HALF;
