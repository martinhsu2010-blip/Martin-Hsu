// T-032 L1 S2e-2 prototype (Claude): relief of the new land. Not wired into the game.
//   node tools/world2/relief_proto.mjs [out.png]     -> hillshaded PNG of the whole island + the measured gates
// The relief is injected into a copy of base.js just before the coast blend (so the coast still follows the
// polygon), weighted by the distance to the OLD (pre-S2e) polygon: it is exactly zero inside the old island.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { LAND, baseHeightFn as realBase, ease } from '../../js/world2/base.js';
import { heightFn as currentHeight } from '../../js/world2/terrain.js';

// v0.4: the island shrinks to what the plan fills (Martin 2026-12-18 "太多留白"): new polygon, 20 km2 -> about 13 km2
export const NEWPOLY = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-958,-1800],[-550,-2000],[300,-2100],[1000,-2000],[1600,-1750],[1950,-1300],[2100,-700],[2050,-100],[2150,500],[2000,1200],[2150,1800],[1850,2250],[1300,2450],[600,2400],[-100,2250],[-645,1900],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const OLD = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const unit = t => Math.min(1, Math.max(0, t));
const bump = (x, z, a, b, r, k = 1.6) => Math.exp(-k * ((x - a) ** 2 + (z - b) ** 2) / (r * r));

// ---- coarse signed distance fields (32 m, bilinear): positive outside, negative inside ----
const CS = 32, X0 = -1760, Z0 = -2900, CN = 150, CM = 200;
function segDist(poly, x, z) {
    let best = Infinity, inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[j], b = poly[i], dx = b[0] - a[0], dz = b[1] - a[1], u = x - a[0], v = z - a[1];
        if ((a[1] > z) !== (b[1] > z) && u < dx * v / dz) inside = !inside;
        const t = unit((u * dx + v * dz) / (dx * dx + dz * dz)), e = (u - t * dx) ** 2 + (v - t * dz) ** 2;
        if (e < best) best = e;
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
}
function field(poly) {
    const f = new Float32Array(CN * CM);
    for (let j = 0; j < CM; j++) for (let i = 0; i < CN; i++) f[j * CN + i] = segDist(poly, X0 + i * CS, Z0 + j * CS);
    return (x, z) => {
        const a = Math.min(CN - 1.001, Math.max(0, (x - X0) / CS)), b = Math.min(CM - 1.001, Math.max(0, (z - Z0) / CS));
        const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * CN + i;
        return (1 - v) * ((1 - u) * f[k] + u * f[k + 1]) + v * ((1 - u) * f[k + CN] + u * f[k + CN + 1]);
    };
}
export const dOld = field(OLD); const dNew = field(NEWPOLY);

// ---- features (the design): hills, north ridge, second river, east bay, beach ----
const HILLS = [ // name, x, z, height m, radius m
    ['Mount Sol', 1236, -420, 68, 250, .4],
    ['South-east Down', 1640, 1654, 56, 230, 2.1],
    ['Southern Rise', -150, 1950, 45, 200, 4.0],
    ['Lighthouse Cape', 1740, -1560, 22, 100, 0.7],
    ['North Knoll', -300, -1760, 55, 200, 1.3],
    ['Ridge End', 1450, -1560, 42, 200, 5.2],
];
const RIDGE = { a: [200, -1850], b: [900, -1900], h: 35, w: 110 }; // low ridge along the north
const BAY = { x: 2090, z: 300, rx: 300, rz: 160, depth: 6, rot: -.45 };
const SBAY = { x: 900, z: 2500, rx: 600, rz: 400, depth: 7, rot: 0 }; // south bay (the Dubai-style waterfront city sits on its north shore)
const PLAT = [ // flat building platforms: centre, half size, height m, fade distance m
    { name: 'airport', cx: 1050, cz: 1050, hx: 170, hz: 630, h: 7, fade: 170 },
    { name: 'southCity', cx: 900, cz: 1940, hx: 580, hz: 115, h: 4.5, fade: 150 },
];
const R2 = [[1388,-380,26],[1517,-300,19],[1646,-160,13],[1768,-20,8],[1882,120,3.5],[1981,230,0.4]]; // x, z, bed
// Catmull-Rom sampling of the river centreline every ~12 m: [x, z, bed, width]
const RS = (() => {
    const out = [], P = [R2[0], ...R2, R2[R2.length - 1]];
    for (let s = 1; s < P.length - 2; s++) for (let t = 0; t < 1; t += 0.04) {
        const f = k => { const [p0, p1, p2, p3] = [P[s - 1][k], P[s][k], P[s + 1][k], P[s + 2][k]];
            return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
        out.push([f(0), f(1), f(2)]);
    }
    out.push(R2[R2.length - 1]);
    out.forEach((p, i) => p[3] = 9 + 9 * i / (out.length - 1));
    return out;
})();
const softmin = (a, b, k = 1.2) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));

function shape(x, z, inland, wNew) {
    const land = ease(60, 220, inland) * wNew;
    let d = 0;
    // 2. gentle rolling terrain (+-1.9 m, wavelength 250-600 m), none on the beach
    d += (9 * (.5 + .5 * Math.sin(x / 520 + 1.3) * Math.sin(z / 460 + .4)) + 3.5 * (.5 + .5 * Math.sin(x / 190 + z / 230 + 2))) * ease(30, 150, inland) * wNew;
    // 3. five hills and a low ridge in the north
    for (const [, hx, hz, hh, hr, ph] of HILLS) { const b = bump(x, z, hx, hz, hr); d += hh * b * (1 + .24 * Math.sin(3 * Math.atan2(z - hz, x - hx) + ph) * (1 - b)) * land; }
    { const [ax, az] = RIDGE.a, [bx, bz] = RIDGE.b, ex = bx - ax, ez = bz - az, t = unit(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez));
      const dd = (x - ax - t * ex) ** 2 + (z - az - t * ez) ** 2;
      d += RIDGE.h * Math.exp(-1.6 * dd / (RIDGE.w * RIDGE.w)) * ease(0, .08, t) * ease(1, .92, t) * land; }
    return d;
}

// bed of the second river: the design profile, kept 0.8 m under the terrain it crosses and never rising downstream
let BEDS = null;
function beds() {
    if (BEDS) return BEDS;
    const prof = RS.map(p => p[2]);
    BEDS = new Float64Array(RS.length);
    let run = Infinity;
    for (let i = 0; i < RS.length; i++) {
        const x = RS[i][0], z = RS[i][1], w = ease(60, 220, dOld(x, z)), inl = -dNew(x, z);
        run = Math.min(run, prof[i], 2.2 + shape(x, z, inl, w) - 0.8);
        BEDS[i] = run;
    }
    for (let i = 0; i < RS.length; i++) BEDS[i] = Math.max(0.4, BEDS[i]);
    return BEDS;
}

function relief(x, z, h, sea) {
    if (sea >= 160) return h;
    const wNew = ease(60, 220, dOld(x, z)), bw = ease(220, 380, dOld(x, z)); // beach weight: same inside and outside the polygon
    if (wNew <= 0) return h;
    const inland = sea > 0 ? 0 : -dNew(x, z); // metres inside the new coast
    // 1. beach: the plain rises from ~0.9 m at the new coast to its own height over ~70 m
    { const b = sea === 0 ? ease(0, 70, inland) : 0; h = (0.9 + (h - 0.9) * b) * bw + h * (1 - bw); } // also outside, so the blend starts from 0.9 m at the edge
    h += shape(x, z, inland, wNew);
    for (const p of PLAT) { // 3b. platforms
        const dx = Math.max(Math.abs(x - p.cx) - p.hx, 0), dz = Math.max(Math.abs(z - p.cz) - p.hz, 0), w = ease(p.fade, 0, Math.hypot(dx, dz)) * wNew * ease(30, 150, inland);
        h += (p.h - h) * w; }
    // 4. second river valley (nearest sample of the centreline)
    if (x > 1250 && x < 2150 && z > -520 && z < 340) {
        let best = Infinity, k = 0;
        for (let i = 0; i < RS.length; i++) { const e = (x - RS[i][0]) ** 2 + (z - RS[i][1]) ** 2; if (e < best) { best = e; k = i; } }
        const bed = beds()[k], wd = RS[k][3], dist = Math.sqrt(best), src = ease(0, .16, k / (RS.length - 1)); // the carve fades in from the spring
        if (h > bed) h = h + (bed + (h - bed) * ease(wd, wd + 70, dist) - h) * src;
    }
    { const bx = x - SBAY.x, bz = z - SBAY.z, r = Math.hypot(bx / SBAY.rx, bz / SBAY.rz);
      if (r < 1.4) h += (softmin(h, -SBAY.depth + (SBAY.depth + 5) * ease(0, 1.15, r)) - h) * ease(1.4, 1.1, r); // fades out: no cliff at r = 1.4 }
    // 5. east bay: an elliptical depression open to the sea
    { const bx = x - BAY.x, bz = z - BAY.z, c = Math.cos(BAY.rot), s = Math.sin(BAY.rot), r = Math.hypot((bx * c + bz * s) / BAY.rx, (-bx * s + bz * c) / BAY.rz);
      if (r < 1.4) h += (softmin(h, -BAY.depth + (BAY.depth + 3) * ease(0, 1.25, r)) - h) * ease(1.4, 1.1, r); }
    return h;
}

// ---- patched copy of base.js with the hook ----
const src = readFileSync(new URL('../../js/world2/base.js', import.meta.url), 'utf8');
const hook = 'return h+(-29.4-h)*ease(0,160,sea);';
if (!src.includes(hook)) throw Error('base.js changed: update the hook');
const tmp = mkdtempSync(path.join(tmpdir(), 'relief-'));
writeFileSync(path.join(tmp, 'base.mjs'), src.replace('h = relief(x,z,h,sea);', '').replace(hook, 'h=globalThis.__RELIEF(x,z,h,sea); ' + hook).replace(/^const LAND = .*$/m, 'const LAND = ' + JSON.stringify(NEWPOLY) + ';'));
globalThis.__RELIEF = relief;
const patched = await import(pathToFileURL(path.join(tmp, 'base.mjs')).href);
const baseNew = patched.baseHeightFn;
export const newHeight = (x, z) => baseNew(x, z) + (currentHeight(x, z) - realBase(x, z)); // + the Cresta delta

// ---- measurements ----
const S = 8, X1 = 2800, Z1 = 3420, W = Math.ceil((X1 - X0) / S), H = Math.ceil((Z1 - Z0) / S);
const hn = new Float32Array(W * H), inNew = new Uint8Array(W * H);
let maxMove = 0, moved = 0, oldPts = 0, t0 = performance.now();
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i * S, z = Z0 + j * S, h = newHeight(x, z);
    hn[j * W + i] = h;
}
const ms = performance.now() - t0;
// nothing moves: every lattice point inside the old polygon (and 40 m outside it)
for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) {
    const x = X0 + i * S, z = Z0 + j * S;
    if (dOld(x, z) > 60) continue;
    oldPts++;
    const dv = Math.abs(hn[j * W + i] - currentHeight(x, z));
    if (dv > 1e-4) { moved++; if (dv > maxMove) maxMove = dv; }
}
const newLand = (i, j) => hn[j * W + i] >= 0 && dOld(X0 + i * S, Z0 + j * S) > 60 && dNew(X0 + i * S, Z0 + j * S) < 0;
let area = 0, hi = -1e9, slopeOk = 0, slopeN = 0; const hiAt = [0, 0];
const slopes = [];
for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    if (!newLand(i, j)) continue;
    area++;
    const gx = (hn[j * W + i + 1] - hn[j * W + i - 1]) / (2 * S), gz = (hn[(j + 1) * W + i] - hn[(j - 1) * W + i]) / (2 * S), s = Math.hypot(gx, gz);
    slopeN++; if (s <= 0.35) slopeOk++; slopes.push(s);
    const h = hn[j * W + i]; if (h > hi) { hi = h; hiAt[0] = X0 + i * S; hiAt[1] = Z0 + j * S; }
}
slopes.sort((a, b) => a - b);
// sea reachability: flood the below-zero cells from the map border; count components of water not reached
const lab = new Int32Array(W * H); let comps = 0; const lakes = [];
for (let s = 0; s < W * H; s++) {
    if (hn[s] >= 0 || lab[s]) continue;
    comps++; let n = 0, touches = false; const q = [s]; lab[s] = comps; let sx = 0, sz = 0;
    while (q.length) { const c = q.pop(), ci = c % W, cj = (c / W) | 0; n++; sx += ci; sz += cj;
        if (ci === 0 || cj === 0 || ci === W - 1 || cj === H - 1) touches = true;
        for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const ni = ci + a, nj = cj + b; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
            const k = nj * W + ni; if (!lab[k] && hn[k] < 0) { lab[k] = comps; q.push(k); } } }
    if (!touches) lakes.push({ cells: n, at: [Math.round(X0 + sx / n * S), Math.round(Z0 + sz / n * S)] });
}
// river bed monotone and the bed under the carve
let mono = true; for (let i = 1; i < RS.length; i++) if (beds()[i] > beds()[i - 1] + 1e-9) mono = false;
// bay water area
let bay = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i * S, z = Z0 + j * S;
    if (hn[j * W + i] < 0 && Math.hypot((x - BAY.x) / BAY.rx, (z - BAY.z) / BAY.rz) < 1.6 && dNew(x, z) < 0) bay++; }
let landOld = 0, landNew = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i * S, z = Z0 + j * S; if (currentHeight(x, z) >= 0) landOld++; if (hn[j * W + i] >= 0) landNew++; }
const f = (v, n = 3) => +v.toFixed(n);
const peak = ([, hx, hz]) => { let m = -1e9, at = [0, 0]; for (let dz = -120; dz <= 120; dz += 8) for (let dx = -120; dx <= 120; dx += 8) { const h = newHeight(hx + dx, hz + dz); if (h > m) { m = h; at = [hx + dx, hz + dz]; } } return { peakM: f(m, 1), at }; };
const beach = (x, z, dx, dz) => { // (south probe walks +z from the city: sign handled below) // walk inland from the waterline along (dx, dz): distance from h=0 to h=1.75 (sand) and to h=2.0
    let s0 = null, s1 = null, s2 = null; for (let t = -120; t <= 300; t += 1) { const h = newHeight(x + dx * t, z + dz * t); if (s0 === null && h >= 0) s0 = t; if (s1 === null && h >= 1.75) s1 = t; if (s2 === null && h >= 2.0) s2 = t; }
    return { waterlineAt: s0, sandWidthM: s1 === null ? null : s1 - s0, to2mM: s2 === null ? null : s2 - s0 }; };
const diffs = RS.map((p, i) => newHeight(p[0], p[1]) - beds()[i]);
let sandFar = 0, sandAt = null; // new-land cells with 0 <= h < 1.75 and no h < 0 cell within 96 m
for (let j = 12; j < H - 12; j++) for (let i = 12; i < W - 12; i++) {
    const h = hn[j * W + i]; if (h < 0 || h >= 1.75 || !newLand(i, j)) continue;
    let near = false; for (let b = -12; b <= 12 && !near; b++) for (let a = -12; a <= 12; a++) if (hn[(j + b) * W + i + a] < 0) { near = true; break; }
    if (!near) { sandFar++; sandAt ??= [Math.round(X0 + i * S), Math.round(Z0 + j * S)]; } }
const maxima = []; for (let j = 4; j < H - 4; j++) for (let i = 4; i < W - 4; i++) { const h = hn[j * W + i]; if (h < 40 || !newLand(i, j)) continue;
    let top = true; for (let b = -4; b <= 4 && top; b++) for (let a = -4; a <= 4; a++) if ((a || b) && hn[(j + b) * W + i + a] > h) { top = false; break; }
    if (top) maxima.push([Math.round(X0 + i * S), Math.round(Z0 + j * S), f(h, 1)]); }
const extras = {
    riverDiff: { minAll: f(Math.min(...diffs), 2), maxAbs30to90: f(Math.max(...diffs.slice(30, 91).map(Math.abs)), 3) },
    inlandSandCells: { n: sandFar, first: sandAt }, localMaxima: maxima,

    hillPeaks: Object.fromEntries(HILLS.map(h => [h[0], peak(h)])),
    riverBedCheck: [0, 15, 30, 45, 60, 75, 90, 105, 125].map(i => ({ x: Math.round(RS[i][0]), z: Math.round(RS[i][1]), bed: f(beds()[i], 2), heightAt: f(newHeight(RS[i][0], RS[i][1]), 2) })),
    beach: { east: beach(2300, -700, -1, 0), north: beach(300, -2300, 0, 1), south: beach(900, 2420, 0, -1) },
};
console.log(JSON.stringify({
    ...extras,
    gridMs: f(ms, 0), lattice: `${W}x${H} @ ${S} m`,
    nothingMoves: { pointsChecked: oldPts, moved, maxMoveM: maxMove },
    newLand: { km2: f(area * S * S / 1e6, 2), maxHeightM: f(hi, 1), maxAt: hiAt.map(Math.round), slopeLe035: f(slopeOk / slopeN), slopeP90: f(slopes[(slopes.length * .9) | 0]), slopeP99: f(slopes[(slopes.length * .99) | 0]) },
    landKm2: { before: f(landOld * S * S / 1e6, 3), after: f(landNew * S * S / 1e6, 3) },
    hills: HILLS.map(h => `${h[0]} ${h[3]} m`),
    river2: { samples: RS.length, bedMonotone: mono, bedTop: f(beds()[0], 1), bedMouth: f(beds().at(-1), 1), lengthM: Math.round(RS.reduce((s, p, i) => i ? s + Math.hypot(p[0] - RS[i - 1][0], p[1] - RS[i - 1][1]) : 0, 0)) },
    bay: { km2: f(bay * S * S / 1e6, 3) },
    closedWater: lakes.map(l => ({ km2: f(l.cells * S * S / 1e6, 3), at: l.at })),
}, null, 1));

// ---- PNG ----
const out = process.argv[2];
if (out) {
    const SC = 2, PW = W * SC, PH = H * SC, px = Buffer.alloc((PW * 4 + 1) * PH);
    const hs = (i, j) => hn[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
    const colour = h => {
        if (h < 0) { const t = unit(-h / 20); return [60 - 40 * t, 130 - 70 * t, 160 - 60 * t]; }
        if (h < 1.8) return [214, 198, 150];
        if (h < 12) return [118 + 20 * unit((h - 2) / 10), 156 - 10 * unit((h - 2) / 10), 92];
        if (h < 45) { const t = unit((h - 12) / 33); return [138 + 40 * t, 146 - 20 * t, 92 + 20 * t]; }
        const t = unit((h - 45) / 120); return [178 - 20 * t, 126 + 40 * t, 112 + 50 * t];
    };
    for (let y = 0; y < PH; y++) {
        px[y * (PW * 4 + 1)] = 0;
        for (let x = 0; x < PW; x++) {
            const i = Math.min(W - 1, (x / SC) | 0), j = Math.min(H - 1, (y / SC) | 0), h = hn[j * W + i];
            const sx = (hs(i + 1, j) - hs(i - 1, j)) / (2 * S), sz = (hs(i, j + 1) - hs(i, j - 1)) / (2 * S);
            let c = colour(h); const shade = h < 0 ? 1 : 1 + 2.2 * (-0.6 * sx - 0.8 * sz) * 0.5 * Math.min(1, 3 / (1 + Math.abs(h) * 0.03));
            let s = Math.min(1.35, Math.max(0.55, shade));
            if (h >= 0 && Math.abs(h % 10) < 0.12 && h > 8) s *= 0.82; // 10 m contours
            const o = y * (PW * 4 + 1) + 1 + x * 4;
            px[o] = Math.min(255, c[0] * s); px[o + 1] = Math.min(255, c[1] * s); px[o + 2] = Math.min(255, c[2] * s); px[o + 3] = 255;
        }
    }
    // the second river centreline in blue, the old polygon in white
    const dot = (x, z, col) => { const i = Math.round((x - X0) / S * SC), j = Math.round((z - Z0) / S * SC);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const xx = i + a, yy = j + b; if (xx < 0 || yy < 0 || xx >= PW || yy >= PH) continue;
            const o = yy * (PW * 4 + 1) + 1 + xx * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; } };
    for (const p of RS) dot(p[0], p[1], [40, 110, 230]);
    for (let i = 0, j = OLD.length - 1; i < OLD.length; j = i++) { const a = OLD[j], b = OLD[i];
        for (let t = 0; t < 1; t += 0.004) dot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, [255, 255, 255]); }
    const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4); data.copy(b, 8);
        b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)) >>> 0, 8 + data.length); return b; };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(PW, 0); ihdr.writeUInt32BE(PH, 4); ihdr[8] = 8; ihdr[9] = 6;
    writeFileSync(out, Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(px)), chunk('IEND', Buffer.alloc(0))]));
    console.log('wrote', out, `${PW}x${PH}`);
}

// ---- heightmaps for the 3D preview page: BIN=tools/world_preview node tools/world2/relief_proto.mjs ----
if (process.env.BIN) {
    const nx = Math.ceil(W / 2), nz = Math.ceil(H / 2), a = new Int16Array(nx * nz), b = new Int16Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        a[j * nx + i] = Math.round(currentHeight(X0 + i * 2 * S, Z0 + j * 2 * S) * 10);
        b[j * nx + i] = Math.round(hn[Math.min(H - 1, 2 * j) * W + Math.min(W - 1, 2 * i)] * 10);
    }
    writeFileSync(path.join(process.env.BIN, 'island_now.bin'), Buffer.from(a.buffer));
    writeFileSync(path.join(process.env.BIN, 'island_s2e2.bin'), Buffer.from(b.buffer));
    console.log('bins', nx, nz, 'x0', X0, 'z0', Z0, 'step', 2 * S);
}
