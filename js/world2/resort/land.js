// T-037: what World 2 needs of the cliff town before the town itself is loaded: the land dug and raised for it,
// the floors people and cars stand on, and where the sea is. Pure numbers, no three.js; only with ?resort=1.
import { enabled, halfAt } from './highway.js';
import { RASTER, STREETS, SQUARES } from './data.js';
import { unpackStreets } from './codec.js';
import { createNet, along } from './net.js';
import { ZONE, DEEP, decode, createGround, hills } from './ground.js';

export const FILES = ['land.js', 'highway.js', 'data.js', 'codec.js', 'net.js', 'ground.js', 'types.js', 'index.js', 'worker.js', 'jobs.js', 'plan.js', 'geo.js', 'streets.js', 'house.js', 'landmarks.js', 'props.js', 'solids.js', 'material.js', 'paint.js'].map(f => 'resort/' + f).concat('fountains.js', 'shops.js', 'cbd/geometry.js', 'cbd/material.js', 'bay/geo.js', 'bay/material.js', 'bay/props.js', 'bay/paint.js');
// T-057 (?hill=1): the mountain road leaves through the southern row of houses; one house makes room. ../hill/line.js gives the numbers. A worker is
// told by its name (index.js), not by its address: that loses what follows the ? when the service worker answers from the cache.
export const HILL = globalThis.__HILL || typeof document === 'undefined' && / hill$/.test(globalThis.name || '') ? { house: 260, street: { n: 'hillS', k: 'main', w: 10, p: [[-1332, 52.6, 358], [-1329.95, 52.78, 362], [-1327.89, 52.97, 366], [-1325.83, 53.19, 370], [-1323.79, 53.46, 374], [-1321.72, 53.76, 378], [-1319.66, 54.1, 382], [-1317.6, 54.48, 386], [-1315.55, 54.88, 390], [-1313.5, 55.3, 394], [-1311.44, 55.73, 398], [-1309.38, 56.16, 402], [-1308.36, 56.38, 404]] } } : null;
export const streets = unpackStreets(STREETS).concat(HILL ? [HILL.street] : []), squares = SQUARES.map(q => ({ ...q }));
// T-059 (?desert=1): beyond z = -670, where no square of the town reaches, the coast road belongs to the desert (its rails, its trees), and its first
// 30 m are paved there too: they lay up to 0.4 m over the cape road, which they meet in a bend.
export const DESERT = globalThis.__DESERT || typeof document === 'undefined' && / desert\b/.test(globalThis.name || '') ? { z: -670, start: streets.find(st => st.n === 'coastN').p.splice(0, 10) } : null;
export const highway = enabled && streets.find(st => st.n === 'coastS');
if (highway) {
    // Turn into C23–C24 along its tangent, clear of the old grass wedge.
    const p = highway.p, start = p.length - 79, [x,y,z] = p[start];
    for (let i = start + 1; i < p.length; i++) {
        const t = (i-start)/78, u = 1-t;
        p[i] = [x*u**3 + 3*(x+100)*t*u*u - 560*t*t*(3-2*t),
            y + (10.75-y)*t*(2-t), z*u**3 + 3*(z+51)*t*u*u + 3*1408*t*t*u + 1488*t**3];
    }
    highway.w = 22;
    highway.halfAt = halfAt;
}
export const net = createNet(streets, squares);
export const ground = createGround(decode(RASTER));
export const COAST = ['coastN', 'coastS'], SPAWN = [-1428, 6];
const { x0, z0, step, nx, nz } = ZONE, X1 = x0 + (nx - 1) * step, Z1 = z0 + (nz - 1) * step;
// The town, its harbour and the two coast roads.
export const REGION = { x0: -1900, x1: -1170, z0: -700, z1: 460 };
const coast = streets.filter(s => COAST.includes(s.n)), coastIds = new Set(coast.map(s => streets.indexOf(s)));
export const isDeck = (id, x, z) => id < streets.length && streets[id].n === 'coastS' && z > 362 && x < -760;
const pierIds = new Set(streets.map((s, i) => s.k === 'pier' || s.k === 'mole' ? i : -1).filter(i => i >= 0));

// ---- terrain: once, right after the bake
// Under the town the terrain sinks below everything the town draws (the lowest ground within reach of a coarse
// ring of the clipmap, less a margin); at the rim of the zone it meets the town's own ground again.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function dig(terrain) {
    const { heights, quantum, offset, GRID: G } = terrain, node = (i, j) => (j + (z0 - G.z0) / step) * G.nx + i + (x0 - G.x0) / step;
    const get = k => offset + quantum * heights[k], set = (k, y) => { heights[k] = clamp(Math.round((y - offset) / quantum), -32768, 32767); };
    // the hills in the east
    for (let j = Math.ceil((-640 - G.z0) / step); j <= (130 - G.z0) / step; j++) for (let i = Math.max(0, Math.ceil((-1330 - G.x0) / step)); i <= (-990 - G.x0) / step; i++) { const y = hills(G.x0 + i * step, G.z0 + j * step); if (y > 0.01) { const k = j * G.nx + i; set(k, get(k) + y); } }
    // lowest ground within r nodes: rows, then columns, for a few radii
    const surf = new Float32Array(nx * nz); for (let k = 0; k < surf.length; k++) surf[k] = ground.at(x0 + k % nx * step, z0 + Math.floor(k / nx) * step);
    const least = r => { const a = new Float32Array(nx * nz), b = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = Infinity; for (let q = Math.max(0, i - r); q <= Math.min(nx - 1, i + r); q++) v = Math.min(v, surf[j * nx + q]); a[j * nx + i] = v; } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let v = Infinity; for (let q = Math.max(0, j - r); q <= Math.min(nz - 1, j + r); q++) v = Math.min(v, a[q * nx + i]); b[j * nx + i] = v; } return b; };
    const L = [surf, least(1), least(2), least(4), least(8), least(16)];
    const first = Math.max(0, (G.x0 - x0) / step);
    for (let j = 0; j < nz; j++) for (let i = first; i < nx; i++) {
        const k = j * nx + i, t = Math.min(nx - 1 - i, j, nz - 1 - j), y = surf[k];
        if (t === 0) continue;
        const q = z0 + j * step >= 352 ? 1 : t < 2 ? 1 : t < 3 ? 1 : t < 5 ? 2 : t < 9 ? 3 : t < 17 ? 4 : 5, low = L[q][k];
        // Deep water keeps its own bed: there the terrain itself is what one sees.
        set(node(i, j), y < DEEP ? Math.min(y, L[1][k] - 0.3) : Math.min(y, low) - Math.min(2.2, 0.5 * t));
    }
    // the coast roads outside the zone: a bed for the road, slopes that meet the land; the viaduct touches nothing
    const reach = 34, bed = new Map();
    for (const s of coast) for (let i = 0; i < s.p.length; i++) {
        const p = s.p[i]; if (s === highway ? s.S[i] > 180 && s.S[i] < 1680 : isDeck(streets.indexOf(s), p[0], p[2])) continue;
        for (let b = Math.ceil((p[2] - reach - G.z0) / step); b <= (p[2] + reach - G.z0) / step; b++) for (let a = Math.max(0, Math.ceil((p[0] - reach - G.x0) / step)); a <= (p[0] + reach - G.x0) / step; a++) {
            const x = G.x0 + a * step, z = G.z0 + b * step; if (x < X1 && z > z0 && z < Z1 && (s !== highway || z < 384)) continue;
            const d = Math.hypot(x - p[0], z - p[2]), k = b * G.nx + a, o = bed.get(k); if (!o) bed.set(k, [d, p[1], x, z, s === highway]); else if (d < o[0]) { o[0] = d; o[1] = p[1]; }
        }
    }
    const joint = (x, z) => ss((Math.min(Math.hypot(x + 704, z + 1504), Math.hypot(x + 560, z - 1488)) - 12) / 16);      // the ends of the older roads keep their own bed
    for (const [k, [d, y, x, z, wide]] of bed) { const h = get(k), e = Math.max(0, d - (wide ? 16 : 7.4)), v = clamp(h, y - 0.34 - 0.55 * e, y - 0.34 + 0.6 * e); const target = wide ? Math.min(h, v - 0.52) : v;
        set(k, h + (target - h) * joint(x, z) * ss((reach - d) / 6)); }
}

// ---- floors
export const inZone = (x, z) => x > x0 && x < X1 && z > z0 && z < Z1;
const onCoast = id => coastIds.has(id), noDeck = (x, z) => id => !isDeck(id, x, z);
// The picture's own surface: streets, then the ground between them. Null outside, and where the terrain is the sea bed.
export function surfaceAt(x, z) {
    if (!inZone(x, z)) return null;
    const s = net.heightAt(x, z, z > 362 ? noDeck(x, z) : null);
    if (s !== null) return s;
    const y = ground.at(x, z);
    return y < DEEP ? null : y;
}
// What a body stands on. yRef: its own height; a deck, mole or jetty above its head is not its floor.
export function floorAt(x, z, yRef = NaN) {
    if (x > REGION.x1 && z > -700 && z < 1200 || x < REGION.x0 || z < -1530 || z > 1500 || x > -540) return null;
    const top = yRef === yRef ? yRef + 0.9 : Infinity, zone = inZone(x, z);
    if (!zone) { const y = net.heightAt(x, z, onCoast); return y !== null && y <= top ? y : waysAt(x, z, top); }
    const s = net.heightAt(x, z);
    if (s !== null && s <= top) return s;
    const y = ground.at(x, z), low = y < DEEP ? null : y;
    if (s === null) return low;
    // Below a street: only decks, moles and jetties have something under them.
    const o = net.owner(x, z); return o && (pierIds.has(o.id) || isDeck(o.id, x, z)) ? low : s;
}
function waysAt(x, z, top) { if (x > -1590 || x < -1720 || z < -190 || z > 130) return null; const y = net.heightAt(x, z, id => pierIds.has(id) || id >= streets.length); return y !== null && y <= top ? y : null; }
// Heights of the world with the town in it: for the sea, swimming, the camera and the shadow light.
export const withTown = heightAt => (x, z) => { const y = inZone(x, z) ? surfaceAt(x, z) : null; return y === null ? heightAt(x, z) : y; };

// ---- the sea: the harbour, the coves and the coast lie in reach (index.js holds everyone within 40 m of the old coast otherwise)
export const atSea = (x, z) => x > -1960 && x < -1180 && z > -760 && z < 640;
export const nearCoast = (x, z) => { if (atSea(x, z)) return true; if (x < -1660 || x > -540 || z > 1520 || z < -1530) return false; const c = coast[z > 0 ? 1 : 0]; for (let i = 0; i < c.p.length; i += 4) if (Math.hypot(c.p[i][0] - x, c.p[i][2] - z) < 34) return true; return false; };
// Keeps a swimmer or a boat inside the open water of the town. `out(x, z)`: metres off the old coast. True where the
// 40 m rule of index.js does not count.
export function hold(body, out) {
    const p = body.position, v = body.velocity, y = floorAt(p.x, p.z, p.y);
    if (y !== null && p.y > y - 1) return true;          // on a street, a jetty or the viaduct
    if (p.x < -1950 && p.x > -2000 && p.z > -800 && p.z < 700) { p.x = -1950; v.x = Math.max(0, v.x); body.aabbNeedsUpdate = true; }
    for (const [z, q] of [[-752, 1], [632, -1]]) if ((p.z - z) * q < 0 && (p.z - z) * q > -30 && p.x < -1180 && out(p.x, p.z) > 38) { p.z = z; v.z = q > 0 ? Math.max(0, v.z) : Math.min(0, v.z); body.aabbNeedsUpdate = true; }
    return nearCoast(p.x, p.z);
}
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        // Jetties and moles stand in the water; their walls keep a swimmer out, the paving itself is dry.
        const r = sea(x, z, out);
        if (r && x > -1720 && x < -1410 && z > -190 && z < 130) { const y = net.heightAt(x, z); if (y !== null) { if (y > 0) { if (!pierAt(x, z)) return null; } else { r.depth = -y; r.level = 0; } } }
        return r;
    };
}
const pierAt = (x, z) => { const o = net.owner(x, z); return !!o && pierIds.has(o.id); };
// Where a towed car goes: the seafront beside the nearest part of the harbour, else a street above the coast.
const parks = [];
for (const [n, d] of [['prom', 26], ['white1', 60], ['mainS', 60], ['hotelN', 60], ['coastS', 90], ['coastN', 120]]) { const s = streets.find(o => o.n === n); if (s) for (let a = 20; a < s.length - 10; a += d) { const c = along(s, a); const o = s === highway ? 2.4 : 0; parks.push({ x: c.x - c.dz*o, y: c.y, z: c.z + c.dx*o, yaw: Math.atan2(c.dx, c.dz) }); } }
export function landing(x, z) {
    if (!nearCoast(x, z)) return null;
    let best = null, bd = Infinity; for (const p of parks) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = p; } }
    return bd < 420 ** 2 ? best : null;
}

const southOnly = id => streets[id] === highway;
export function onHighway(p) {
    if (p.x > -546 || p.x < -1620 || p.z < 320 || p.z > 1500) return false;
    const y = net.heightAt(p.x,p.z,southOnly);
    return y !== null && p.y >= y-1;
}
