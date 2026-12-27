// T-032 L3b-1: the water of the great river: one level sheet with its own shader. Everything the shader needs besides light is baked once into four small textures:
//   ripple  256 x 256   slopes, foam cells and long streaks; tiles, mipmapped (no shimmer far away)
//   map     512 x 160   metres to the nearest stone, depth, stream line, turbulence
//   city    512 x 128   both banks as seen from the river: colour, cover and lit windows
//   lights  512 x 2     lamps and shop fronts along each bank, for the streaks at night
// No second scene render, no allocation per frame.
import { SHEET, RIVER2S, WEIR, ISLAND, FEATURES, LANDINGS, BASTION, BOATS, HULL, ROUND, TOP, fan, floorAt, middle, toStone } from './plan.js';

const TAU = Math.PI * 2, unit = t => Math.min(1, Math.max(0, t)), ss = (a, b, x) => { const t = unit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const f1 = v => Number.isInteger(v) ? v.toFixed(1) : String(v);
export const STRIP = { x0: -700, x1: 580, north: 96, south: 32, yN: 150, yS: 20, zN: 304, zS: 14 };   // metres covered by the city texture
const MAP = [512, 160], CELLS = [48, 16];

// ---- ripple: a sum of waves with whole numbers of periods, so it tiles without a seam
function* ripplePixels() {
    const n = 256, rnd = random(77031), px = new Uint8Array(n * n * 4), acc = Array.from({ length: 4 }, () => new Float32Array(n * n));
    const sin = Float32Array.from({ length: n }, (_, k) => Math.sin(k / n * TAU)), waves = [];
    for (let k = 0; k < 44; k++) {   // wind waves: most run along the river, all lengths between 1/4 and 1/36 of the tile
        const a = (rnd() - 0.5) * 2.5 + (rnd() < 0.5 ? Math.PI : 0) + 0.3, f = 4 * Math.pow(9, Math.pow(rnd(), 1.25)), x = Math.round(f * Math.cos(a)), z = Math.round(f * Math.sin(a)), l = Math.hypot(x, z);
        if (l > 2) waves.push([x, z, Math.floor(rnd() * n), Math.pow(l, -1.45), 0]);
    }
    for (let k = 0; k < 26; k++) waves.push([Math.floor(rnd() * 7) - 3, (2 + Math.floor(rnd() * 15)) * (rnd() < 0.5 ? -1 : 1), Math.floor(rnd() * n), 0.6 + 0.5 * rnd(), 1]);
    // Row by row: waves with the same |kx| add up to one cosine and one sine of it, and both halves of a row
    // follow from the same two sums. Channels: slope x, slope z, height, current lines.
    const K = [...new Set(waves.map(w => Math.abs(w[0])))], at = waves.map(w => K.indexOf(Math.abs(w[0]))), m = K.length, even = new Float64Array(m * 4), odd = new Float64Array(m * 4);
    for (let j = 0; j < n; j++) {
        even.fill(0); odd.fill(0);
        for (let w = 0; w < waves.length; w++) {
            const [kx, kz, phase, amp, streak] = waves[w], a = kz * j + phase, S = sin[a & 255] * amp, C = sin[a + 64 & 255] * amp, q = Math.sign(kx), o = at[w] * 4;
            if (streak) { even[o + 3] += S; odd[o + 3] += q * C; continue; }
            even[o] += kx * C; odd[o] -= kx * q * S; even[o + 1] += kz * C; odd[o + 1] -= kz * q * S; even[o + 2] += S; odd[o + 2] += q * C;
        }
        for (let x = 0; x <= n / 2; x++) {
            let e0 = 0, e1 = 0, e2 = 0, e3 = 0, o0 = 0, o1 = 0, o2 = 0, o3 = 0;
            for (let k = 0, o = 0; k < m; k++, o += 4) {
                const a = K[k] * x, c = sin[a + 64 & 255], d = sin[a & 255];
                e0 += even[o] * c; e1 += even[o + 1] * c; e2 += even[o + 2] * c; e3 += even[o + 3] * c;
                o0 += odd[o] * d; o1 += odd[o + 1] * d; o2 += odd[o + 2] * d; o3 += odd[o + 3] * d;
            }
            const l = j * n + x, r = j * n + (n - x & 255);
            acc[0][l] = e0 + o0; acc[1][l] = e1 + o1; acc[2][l] = e2 + o2; acc[3][l] = e3 + o3;
            acc[0][r] = e0 - o0; acc[1][r] = e1 - o1; acc[2][r] = e2 - o2; acc[3][r] = e3 - o3;
        }
        if (j % 2) yield;
    }
    for (let c = 0; c < 4; c++) {
        const a = acc[c]; let s = 0;
        for (let i = 0; i < a.length; i++) s += a[i] * a[i];
        const k = 127 / (3 * Math.sqrt(s / a.length));
        yield;
        for (let i = 0; i < a.length; i++) { px[i * 4 + c] = Math.max(0, Math.min(255, Math.round(127.5 + a[i] * k))); if (i % 16384 === 16383) yield; }
    }
    return px;
}

// ---- map: distances are exact (not a transform of pixels), so the foam line along a wall is straight.
const boxDistance = (u, v, u0, u1, v0, v1) => { const x = Math.max(u0 - u, u - u1), z = Math.max(v0 - v, v - v1); return x > 0 && z > 0 ? Math.sqrt(x * x + z * z) : Math.max(x, z); };
function* mapPixels(T, bedAt) {
    const [w, h] = MAP, half = T.DataUtils.toHalfFloat, px = new Uint16Array(w * h * 4), dist = new Float32Array(w * h), wade = new Uint8Array(w * h), churn = new Float32Array(w * h), sx = (SHEET.x1 - SHEET.x0) / w, sz = (SHEET.z1 - SHEET.z0) / h;
    const X = i => SHEET.x0 + (i + 0.5) * sx, Z = j => SHEET.z0 + (j + 0.5) * sz;
    for (let j = 0, k = 0; j < h; j++) { for (let i = 0; i < w; i++, k++) dist[k] = Math.min(60, toStone(X(i), Z(j))); yield; }
    // Stamps: everything that stands or lies in the water.
    const stamp = (x, z, r, f, wash = 0) => {
        const i0 = Math.max(0, Math.floor((x - r - SHEET.x0) / sx)), i1 = Math.min(w - 1, Math.ceil((x + r - SHEET.x0) / sx)), j0 = Math.max(0, Math.floor((z - r - SHEET.z0) / sz)), j1 = Math.min(h - 1, Math.ceil((z + r - SHEET.z0) / sz));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * w + i, d = f(X(i), Z(j)); dist[k] = Math.min(dist[k], d); if (wash) churn[k] = Math.max(churn[k], wash * (1 - ss(0, 5, d))); }
    };
    for (const f of [...FEATURES, ...LANDINGS]) {
        const c = Math.cos(f.ry), s = Math.sin(f.ry), at = g => (x, z) => { const dx = x - f.x, dz = z - f.z; return g(dx * c - dz * s, dx * s + dz * c); };
        if (f.kind === 'round') stamp(f.x, f.z, ROUND + 14, at((u, v) => Math.hypot(u, v) - ROUND));
        else for (const r of f.floors) { if (f.kind === 'pier' && Math.max(r[4], r[5]) < TOP - 0.1 && r[4] === r[5]) continue; stamp(f.x, f.z, f.reach + 12, at((u, v) => boxDistance(u, v, r[0], r[1], r[2], r[3]))); }
        yield;
    }
    for (const b of [BASTION.N, BASTION.S]) stamp(b.x, b.z, b.r + 16, (x, z) => Math.hypot(x - b.x, z - b.z) - b.r);
    for (const [kind, x, z, ry] of BOATS) { const [l, q] = HULL[kind], c = Math.cos(ry), s = Math.sin(ry); stamp(x, z, l + 8, (px, pz) => { const dx = px - x, dz = pz - z, u = Math.abs(dx * c - dz * s), v = Math.abs(dx * s + dz * c); return Math.max(u - q * (1 - ss(0.55, 1.05, v / l) * 0.8), v - l); }); }
    yield;
    // Stream line: metres from the middle, spread round the island.
    const mids = Float64Array.from({ length: w }, (_, i) => middle(X(i))), pushes = mids.map((_, i) => ISLAND.b * Math.max(0, 1 - ((X(i) - ISLAND.x) / (ISLAND.a + 14)) ** 2) * 0.9);
    const angle = (x, z) => Math.abs(((Math.atan2(z - WEIR.z, x - WEIR.x) - WEIR.phi + 3 * Math.PI) % TAU) - Math.PI);
    for (let j = 0, k = 0; j < h; j++) {
        const z = Z(j);
        for (let i = 0; i < w; i++, k++) {
            const x = X(i), dx = x - WEIR.x, dz = z - WEIR.z, out = Math.sqrt(dx * dx + dz * dz) - WEIR.r1;
            const boil = out >= 46 ? 0 : out > -3 ? (1 - ss(2, 46, out)) * (1 - ss(WEIR.half - 0.05, WEIR.half + 0.25, angle(x, z))) : 1;
            const push = pushes[i], off = z - mids[i], psi = push ? off - Math.sign(off || 1) * push * Math.exp(-Math.abs(off) / 50) : off;
            // Over the steps that go down into the river the water is as deep as they are.
            const step = dist[k] < 0 ? floorAt(x, z, 0.4) : null, bed = step !== null && step < 0 ? step : bedAt(x, z);
            wade[k] = step !== null && step < 0 ? 1 : 0;
            px[k * 4] = half(Math.max(-20, dist[k])); px[k * 4 + 1] = half(Math.max(-1, Math.min(6, -bed))); px[k * 4 + 2] = half(psi); px[k * 4 + 3] = half(Math.max(boil, churn[k]));
        }
        yield;
    }
    // What each cell of the sheet holds: 0 open water, 1 a shallow edge (natural shore or steps), 2 no water at all.
    const [cw, ch] = CELLS, cells = new Uint8Array(cw * ch).fill(2), depth = k => T.DataUtils.fromHalfFloat(px[k * 4 + 1]);
    for (let j = 0, k = 0; j < h; j++) {
        for (let i = 0; i < w; i++, k++) {
            const d = depth(k), edge = d < 1 && d > -0.99 && (dist[k] > -0.5 || wade[k]) || i && dist[k] > -0.5 && (d > 0) !== (depth(k - 1) > 0) || j && dist[k] > -0.5 && (d > 0) !== (depth(k - w) > 0);
            if (d <= -0.5 && !edge) continue;
            for (let b = Math.max(0, Math.floor((j - 2) * ch / h)); b <= Math.min(ch - 1, Math.floor((j + 2) * ch / h)); b++) for (let a = Math.max(0, Math.floor((i - 2) * cw / w)); a <= Math.min(cw - 1, Math.floor((i + 2) * cw / w)); a++) if (edge) cells[b * cw + a] = 1; else if (cells[b * cw + a] === 2) cells[b * cw + a] = 0;
        }
        if (j % 16 === 15) yield;
    }
    return { px, cells };
}

// ---- both banks, seen from the middle of the river. Alpha: 0 sky, 0.5 stone, up to 1 a lit window.
function* cityPixels(T, city, trees, lamps) {
    const w = 512, h = STRIP.north + STRIP.south, px = new Uint8Array(w * h * 4), lights = new Uint8Array(w * 2 * 4), glow = new Float32Array(w * 2 * 3), kx = w / (STRIP.x1 - STRIP.x0), rnd = random(9127);
    const curve = Uint8Array.from({ length: 256 }, (_, k) => { const v = k / 255; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255 + 0.5; }), rgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];
    const put = (i, row, c, k, a) => { if (i < 0 || i >= w || row < 0 || row >= h) return; const o = (row * w + i) * 4; px[o] = c[0] * k; px[o + 1] = c[1] * k; px[o + 2] = c[2] * k; px[o + 3] = a; };
    const eye = 470, near = eye - STRIP.zN, ky = STRIP.north / STRIP.yN;
    let n = 0;
    yield;
    const buildings = [...city.buildings].sort((p, q) => p.z - q.z);
    yield;
    for (const b of buildings) {
        const scale = near / (eye - b.r[3]), cx = (b.r[0] + b.r[1]) / 2, half = (b.r[1] - b.r[0]) / 2 * scale, c = rgb(typeof b.wall[1] === 'number' ? b.wall[1] : 0xb0a898), x0 = Math.floor((cx - half - STRIP.x0) * kx), x1 = Math.ceil((cx + half - STRIP.x0) * kx), glassy = b.type === 'glass', tone = glassy ? 0.5 : 0.74;
        for (const t of b.tiers) {
            const f = (t.rect[1] - t.rect[0]) / (b.r[1] - b.r[0]), m = (x0 + x1) / 2, hw = (x1 - x0) / 2 * f, y0 = Math.floor((t.y0 + 2) * scale * ky), y1 = Math.round((t.y1 + 2) * scale * ky);
            for (let row = Math.max(0, y0); row <= y1 && row < STRIP.north; row++) for (let i = Math.floor(m - hw); i < Math.ceil(m + hw); i++) { const window = (i + row) % 2 === 0, lit = window && rnd() < 0.42; put(i, row, c, tone * (window ? 0.72 : 1) * (row === y1 ? 0.8 : 1), lit ? 255 : 132); }
        }
        if (b.z > 180) for (let i = Math.max(0, x0); i < Math.min(w, x1); i++) if ((i * 7 + b.index) % 5 < 2) { glow[i * 3] += 0.30; glow[i * 3 + 1] += 0.18; glow[i * 3 + 2] += 0.075; }
        if (++n % 8 === 0) yield;
    }
    // Quay walls, trees and lamps in front.
    const wall = [150, 143, 128], leaf = [58, 88, 40], kS = STRIP.south / STRIP.yS;
    for (let i = 0; i < w; i++) {
        const x = STRIP.x0 + (i + 0.5) / kx;
        if (x > RIVER2S.west && x < RIVER2S.east) { for (let r = 0; r < 2; r++) put(i, r, wall, 0.62 + 0.2 * r, 128); for (let r = 0; r < 4; r++) put(i, STRIP.north + r, wall, 0.55 + 0.1 * r, 128); }
        else for (let r = 0; r < 5; r++) { if (r < 2) put(i, r, leaf, 0.9, 128); put(i, STRIP.north + r, leaf, 0.9, 128); }
        for (let r = 4; r < 6; r++) put(i, STRIP.north + r, leaf, 1, 128);
    }
    yield;
    const { data } = trees;
    for (let q = 0; q < data.length; q += 5) {
        if (q % 125 === 0) yield;
        const x = data[q], z = data[q + 2], tall = data[q + 4] === 2, mid = tall ? 7.4 : 6.9, rx = tall ? 1.3 : 2.4, ry = tall ? 3.6 : 2, S = z > 520, k = S ? kS : ky * near / Math.max(60, eye - z);
        if (!S && (z < 300 || z > 350) || x < STRIP.x0 || x > STRIP.x1) continue;
        for (let row = Math.floor((mid - ry) * k); row <= (mid + ry) * k; row++) for (let i = Math.floor((x - rx - STRIP.x0) * kx); i <= (x + rx - STRIP.x0) * kx; i++) if (row >= 0 && row < (S ? STRIP.south : STRIP.north)) put(i, row + (S ? STRIP.north : 0), leaf, 0.75 + 0.35 * rnd(), 128);
    }
    yield;
    for (let q = 0; q < lamps.data.length; q += 5) {
        const x = lamps.data[q], z = lamps.data[q + 2], S = z > 520 ? 1 : 0; if (z < 300 || z > 380 && !S && Math.abs(z - ISLAND.z) < 60) continue;
        const i = Math.floor((x - STRIP.x0) * kx), o = (S * w + i) * 3, warm = 0.8 + 0.3 * rnd();
        if (i < 0 || i >= w) continue;
        glow[o] += 1.6 * warm; glow[o + 1] += 0.92 * warm; glow[o + 2] += 0.36 * warm;
    }
    for (let i = 0; i < w * 2; i++) { lights[i * 4] = Math.min(255, glow[i * 3] * 110); lights[i * 4 + 1] = Math.min(255, glow[i * 3 + 1] * 110); lights[i * 4 + 2] = Math.min(255, glow[i * 3 + 2] * 110); lights[i * 4 + 3] = 255; }
    yield;
    for (let i = 0; i < px.length; i += 4) { px[i] = curve[px[i]]; px[i + 1] = curve[px[i + 1]]; px[i + 2] = curve[px[i + 2]]; }
    return { px, lights };
}

const VERT = `
#include <common>
#include <fog_pars_vertex>
varying vec3 vWorld;
void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}`;
// rim: the cells of the sheet with a natural shore, where the water thins out over the ground.
const FRAG = (low, rim) => `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uRipple, uMap${low ? '' : ', uCity'}, uLights;
uniform vec3 uSunDir, uSunCol, uSky, uHorizon, uZenith;
uniform float uTime, uNight;
uniform vec4 uWake[2];   // tour boats: position, heading
uniform vec2 uWay;
varying vec3 vWorld;
const vec2 MAP0 = vec2(${f1(SHEET.x0)}, ${f1(SHEET.z0)}), MAPS = vec2(${f1(SHEET.x1 - SHEET.x0)}, ${f1(SHEET.z1 - SHEET.z0)});
const float STRIP0 = ${f1(STRIP.x0)}, STRIPS = ${f1(STRIP.x1 - STRIP.x0)};

void main() {
    vec2 p = vWorld.xz;
    vec4 m = texture2D(uMap, (p - MAP0) / MAPS);   // metres to stone, depth, stream line, turbulence
${rim ? '    float shore = smoothstep(0.0, 0.45, m.y);\n    if (shore < 0.004) discard;' : ''}
    vec3 eye = cameraPosition - vWorld;
    float dist = length(eye);
    vec3 V = eye / max(dist, 0.001);
    // The stream coordinate runs along the banks and parts round the island.
    vec2 q = vec2(p.x, m.z);
    float t = uTime;

    // Long current lines: two stretched layers at different speeds, never the same twice in view.
    float lineA = texture2D(uRipple, vec2((q.x - t * 0.55) / 310.0, q.y / 61.0)).a;
    float lineB = texture2D(uRipple, vec2((q.x - t * 0.80) / 127.0 + 0.37, q.y / 23.0 + 0.11)).a;
    float lines = smoothstep(0.30, 0.72, mix(lineA * 0.62 + lineB * 0.38, lineA * 0.8 + 0.1, smoothstep(60.0, 260.0, dist)));

    // Fine ripples in three sizes, turned against each other; the largest also makes the gusts.
    vec4 gust = texture2D(uRipple, vec2(q.x * 0.921 - q.y * 0.389 - t * 0.9, q.x * 0.389 + q.y * 0.921) / 71.0);
    vec4 r1 = texture2D(uRipple, vec2(q.x - t * 1.05, q.y + t * 0.16) / 13.7);
    vec4 r2 = texture2D(uRipple, vec2(q.x * 0.788 + q.y * 0.616 - t * 0.7, q.y * 0.788 - q.x * 0.616 + t * 0.22) / 5.1);
    float calm = 0.45 + 0.55 * smoothstep(0.5, 9.0, m.x);
    float rough = (0.45 + 0.75 * smoothstep(0.35, 0.68, gust.b)) * (1.0 - 0.45 * lines) * calm + 1.3 * m.w;
    float far = smoothstep(30.0, 420.0, dist);
    vec2 slope = ((r1.rg - 0.5) * 0.62 + (r2.rg - 0.5) * 0.55 * (1.0 - far) + (gust.rg - 0.5) * 0.30) * rough;
    vec3 N = normalize(vec3(-slope.x * mix(0.34, 0.15, far), 1.0, -slope.y * mix(0.34, 0.15, far)));
    float facing = clamp(dot(N, V), 0.0, 1.0), g = 1.0 - facing, g2 = g * g;
    float fresnel = (0.02 + 0.98 * g2 * g2 * g) * mix(0.92, 0.58, far);

    // Body: clear jade over the stones of the wall, blue-green, then dark teal in the fairway.
    float deep = 1.0 - exp(-max(m.y, 0.0) / 1.5), fair = smoothstep(3.0, 62.0, m.x);
    vec3 body = mix(vec3(0.100, 0.300, 0.235), vec3(0.028, 0.176, 0.176), deep * smoothstep(0.0, 11.0, m.x));
    body = mix(body, vec3(0.007, 0.080, 0.105), 0.86 * fair);
    float day = max(uSunDir.y, 0.0);
    vec3 light = uSky * 0.62 + uSunCol * (0.10 + 0.52 * day);
    body *= 1.0 + 0.30 * (lines - 0.5) + 0.75 * (r1.b - 0.5) * (1.0 - 0.85 * far) + 0.35 * (gust.b - 0.5);
    vec3 col = body * light;

    // Mirror: a rough surface shows a band of sky, so it is taken higher than the ray itself.
    vec3 R = reflect(-V, N);
    R.y = abs(R.y) + 0.035;
    vec3 sky = mix(uHorizon, uZenith * 1.25 + uHorizon * 0.12, smoothstep(-0.05, 0.42, R.y + 0.10)) * vec3(0.72, 0.93, 1.01);
    vec3 mirror = sky;
    float north = step(R.z, 0.0);
    ${low ? '' : `
    float bank = mix(${f1((575 + 14))}, ${f1(STRIP.zN)}, north);
    float run = (bank - p.y) / (abs(R.z) < 0.02 ? (R.z < 0.0 ? -0.02 : 0.02) : R.z);
    vec2 hit = vec2((p.x + R.x * run - STRIP0) / STRIPS, R.y * run * 0.92 - 0.6);
    // Rows of the strip: metres of height to texture rows, south above north.
    float top = mix(${f1(STRIP.yS)}, ${f1(STRIP.yN)}, north), v0 = mix(${f1(STRIP.north / (STRIP.north + STRIP.south))}, 0.0, north), vs = mix(${f1(STRIP.south / (STRIP.north + STRIP.south))}, ${f1(STRIP.north / (STRIP.north + STRIP.south))}, north);
    float inside = step(0.0, run) * step(abs(hit.x - 0.5), 0.5);
    float h1 = clamp(hit.y / top, 0.004, 0.994), h2 = clamp(hit.y * 1.22 / top + 0.006, 0.004, 0.994);
    vec4 c1 = texture2D(uCity, vec2(hit.x, v0 + vs * h1)), c2 = texture2D(uCity, vec2(hit.x, v0 + vs * h2));
    vec4 c = 0.55 * c1 + 0.45 * c2;
    float cover = clamp(c.a * 2.0, 0.0, 1.0) * inside * (1.0 - smoothstep(0.90, 1.0, hit.y / top));
    vec3 stone = c.rgb * (uSky * 0.75 + uSunCol * 0.55) + vec3(1.0, 0.60, 0.28) * max(c.a - 0.52, 0.0) * 2.4 * uNight;
    // A ray along the river meets neither bank: there both reflections fade into the sky.
    mirror = mix(sky, stone, cover * 0.92 * smoothstep(0.02, 0.22, abs(R.z) / max(length(R.xz), 0.001)));`}
    col = mix(col, mirror, fresnel);

    // Sun: the mean path of light and its glitter. need: the slope that mirrors the sun into the eye.
    vec3 H = normalize(V + uSunDir);
    vec2 need = H.xz / max(H.y, 0.05), have = N.xz / N.y;
    vec2 miss = need - have * 1.7;
    float up = smoothstep(0.0, 0.05, uSunDir.y);
    float path = exp(-dot(need, need) / 0.030), glint = exp(-dot(miss, miss) / 0.0016);
    col += uSunCol * up * (0.10 * path + (0.35 + 1.5 * path) * glint * mix(1.0, 0.45, far)) * (0.35 + 1.4 * fresnel + 0.25 * day);

    // Night: every lamp draws a long streak towards the eye, broken by the ripples.
    if (uNight > 0.02) {
        vec2 dir = -V.xz / max(length(V.xz), 0.001);
        float level = V.y / max(length(V.xz), 0.001);
        vec3 sum = vec3(0.0);
        float wob = (r1.r - 0.5) * 2.2 + (gust.r - 0.5) * 3.2, dash = 0.30 + 1.5 * smoothstep(0.42, 0.74, r1.b * 0.55 + r2.b * 0.45);
        float side = step(dir.y, 0.0), z = mix(588.0, 335.0, side), run2 = (z - p.y) / (abs(dir.y) < 0.03 ? (dir.y < 0.0 ? -0.03 : 0.03) : dir.y);
        float x = p.x + dir.x * run2 + wob * (0.5 + run2 * 0.012);
        vec3 lamp = texture2D(uLights, vec2((x - STRIP0) / STRIPS, 0.75 - 0.5 * side)).rgb;
        float rise = (7.0 / max(run2, 4.0) - level) * 0.5;
        sum += lamp * exp(-rise * rise / 0.0095) / (1.0 + run2 * 0.0055) * step(0.0, run2);
        col += sum * dash * uNight * 1.15;
    }

    // Foam: a thin line on every stone edge, and the boil below the weir.
    float edgeNoise = (r2.b - 0.5) * 0.9 + (r1.b - 0.5) * 0.7;
    float line = smoothstep(0.62, 0.10, m.x + edgeNoise * 0.8) * smoothstep(-0.55, -0.1, m.x) * (0.25 + 0.6 * r2.b) + smoothstep(0.34, 0.0, abs(m.x - 1.15 + edgeNoise * 1.1)) * 0.07;
    float beach = (1.0 - smoothstep(0.02, 0.16, m.y + edgeNoise * 0.16)) * mix(0.14, 0.42, smoothstep(0.4, 2.0, m.x));
    float boil = 0.0, wake = 0.0;
    ${low ? '' : `for (int i = 0; i < 2; i++) {
        vec2 off = p - uWake[i].xy, h = uWake[i].zw;
        float back = -dot(off, h), side = abs(off.x * h.y - off.y * h.x);
        float trail = smoothstep(14.0, 17.0, back) * (1.0 - smoothstep(20.0, 95.0, back)) * smoothstep(2.4 + 0.02 * back, 0.6, side);
        float arm = smoothstep(1.1, 0.0, abs(side - 2.7 - max(back + 14.0, 0.0) * 0.17)) * smoothstep(-16.0, -10.0, back) * (1.0 - smoothstep(0.0, 62.0, back));
        wake += (trail * 0.55 + arm * 0.6) * (i == 0 ? uWay.x : uWay.y);
    }`}
    if (m.w + wake > 0.003) {   // most of the river has neither
        float n1 = texture2D(uRipple, vec2(p.x - t * 1.7, p.y + t * 0.2) / 19.0).b, n2 = texture2D(uRipple, vec2(p.x * 0.6 + p.y * 0.8 - t * 1.1, p.y * 0.6 - p.x * 0.8) / 6.3).b;
        float cells = n1 * 0.40 + n2 * 0.36 + r2.b * 0.24;
        // Close to the falls a broken blanket, then a lace of foam that tears and fades down the stream.
        float lace = smoothstep(0.62, 1.0, 1.0 - 5.0 * abs(n1 * 0.55 + n2 * 0.45 - 0.5)) * smoothstep(0.10, 0.75, m.w) * smoothstep(0.42, 0.68, r1.b * 0.5 + r2.b * 0.5);
        boil = max(smoothstep(0.98 - 0.52 * m.w, 1.06 - 0.36 * m.w, cells) * (0.55 + 0.7 * r2.b), lace * 0.42) * smoothstep(0.0, 0.12, m.w);
        wake *= smoothstep(0.38, 0.66, cells);
    }
    float foam = clamp(line + beach + boil + wake, 0.0, 0.94) * (1.0 - 0.75 * far * (1.0 - m.w));
    col = mix(col, vec3(0.78, 0.86, 0.86) * (uSky * 0.85 + uSunCol * (0.16 + 0.55 * day) + vec3(0.05, 0.04, 0.03) * uNight), foam);

    gl_FragColor = vec4(col, ${rim ? 'shore' : '1.0'});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // The haze of the air, thinner over the water so that it keeps its colour to the other bank.
    float haze = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze * 0.52);
}`;

// The materials outlive a disposal of the city, as its other materials do: compiling them again would be a hitch.
// The open river is opaque and drawn before the ground, so that nothing is spent on the bed below it; only the
// cells with a natural shore blend. shared: uniforms of ../cbd/material.js; water: ../water.js.
export function waterMaterials(T, shared, water, low) {
    const uniforms = { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: water.shared.uTime, uRipple: { value: null }, uMap: { value: null }, uCity: { value: null }, uLights: { value: null },
        uWake: { value: [new T.Vector4(1e4, 1e4, 0, 1), new T.Vector4(1e4, 1e4, 0, 1)] }, uWay: { value: new T.Vector2() } };
    for (const k of ['uSunDir', 'uSunCol', 'uSky', 'uHorizon', 'uZenith', 'uNight']) uniforms[k] = shared[k];
    const make = (name, rim) => new T.ShaderMaterial({ name, uniforms, vertexShader: VERT, fragmentShader: FRAG(low, rim), transparent: rim, depthWrite: !rim, fog: true });
    return { water: make('W2 river', false), shore: make('W2 river shore', true) };
}

// The river above the weir is the ribbon of ../water.js (position, normal, uv = metres along and -1..1 across, alpha,
// rapid). With this city it is drawn as the great river is: the same body colours, ripples, mirror of the sky and
// sun, with the green of its banks in the edges, and nearly opaque.
export function upperMaterial(T, uniforms, like) {
    return new T.ShaderMaterial({ name: 'W2 river upper', uniforms, transparent: true, depthWrite: like.depthWrite, side: like.side, fog: true,
        vertexShader: `
attribute float alpha, rapid;
varying vec3 vWorld, vNorm;
varying vec2 vUvw;
varying float vAlpha, vRapid;
#include <common>
#include <fog_pars_vertex>
void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vNorm = normalize(mat3(modelMatrix) * normal); vUvw = uv; vAlpha = alpha; vRapid = rapid;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}`,
        fragmentShader: `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uRipple;
uniform vec3 uSunDir, uSunCol, uSky, uHorizon, uZenith;
uniform float uTime;
varying vec3 vWorld, vNorm;
varying vec2 vUvw;
varying float vAlpha, vRapid;
void main() {
    if (vAlpha <= 0.002) discard;
    vec3 eye = cameraPosition - vWorld;
    float dist = length(eye), t = uTime, across = abs(vUvw.y), far = smoothstep(30.0, 420.0, dist);
    vec3 V = eye / max(dist, 0.001);
    vec2 q = vec2(vUvw.x - t * 1.6 * vRapid, vUvw.y * 13.0);
    float lineA = texture2D(uRipple, vec2((q.x - t * 0.55) / 310.0, q.y / 61.0)).a;
    float lineB = texture2D(uRipple, vec2((q.x - t * 0.80) / 127.0 + 0.37, q.y / 23.0 + 0.11)).a;
    float lines = smoothstep(0.30, 0.72, lineA * 0.62 + lineB * 0.38);
    vec4 gust = texture2D(uRipple, vec2(q.x * 0.921 - q.y * 0.389 - t * 0.9, q.x * 0.389 + q.y * 0.921) / 71.0);
    vec4 r1 = texture2D(uRipple, vec2(q.x - t * 1.05, q.y + t * 0.16) / 13.7);
    vec4 r2 = texture2D(uRipple, vec2(q.x * 0.788 + q.y * 0.616 - t * 0.7, q.y * 0.788 - q.x * 0.616 + t * 0.22) / 5.1);
    float rough = (0.45 + 0.75 * smoothstep(0.35, 0.68, gust.b)) * (1.0 - 0.45 * lines) * (1.0 - 0.4 * smoothstep(0.55, 0.95, across)) + 1.3 * vRapid;
    vec2 slope = ((r1.rg - 0.5) * 0.62 + (r2.rg - 0.5) * 0.55 * (1.0 - far) + (gust.rg - 0.5) * 0.30) * rough;
    vec3 N = normalize(vNorm + vec3(-slope.x, 0.0, -slope.y) * mix(0.34, 0.15, far));
    float g = 1.0 - clamp(dot(N, V), 0.0, 1.0), g2 = g * g;
    float fresnel = (0.02 + 0.98 * g2 * g2 * g) * mix(0.92, 0.58, far);
    vec3 body = mix(vec3(0.028, 0.176, 0.176), vec3(0.100, 0.300, 0.235), smoothstep(0.72, 0.98, across));
    body = mix(body, vec3(0.007, 0.080, 0.105), 0.86 * (1.0 - smoothstep(0.25, 0.85, across)));
    float day = max(uSunDir.y, 0.0);
    body *= 1.0 + 0.30 * (lines - 0.5) + 0.75 * (r1.b - 0.5) * (1.0 - 0.85 * far) + 0.35 * (gust.b - 0.5);
    vec3 col = body * (uSky * 0.62 + uSunCol * (0.10 + 0.52 * day));
    vec3 R = reflect(-V, N);
    R.y = abs(R.y) + 0.035;
    vec3 mirror = mix(uHorizon, uZenith * 1.25 + uHorizon * 0.12, smoothstep(-0.05, 0.42, R.y + 0.10)) * vec3(0.72, 0.93, 1.01);
    mirror = mix(mirror, vec3(0.050, 0.095, 0.035) * (uSky * 0.75 + uSunCol * 0.55), 0.75 * smoothstep(0.55, 0.92, across + (r1.r - 0.5) * 0.3));
    col = mix(col, mirror, fresnel);
    vec3 H = normalize(V + uSunDir);
    vec2 need = H.xz / max(H.y, 0.05), have = N.xz / max(N.y, 0.2), miss = need - have * 1.7;
    float path = exp(-dot(need, need) / 0.030), glint = exp(-dot(miss, miss) / 0.0016);
    col += uSunCol * smoothstep(0.0, 0.05, uSunDir.y) * (0.10 * path + (0.35 + 1.5 * path) * glint * mix(1.0, 0.45, far)) * (0.35 + 1.4 * fresnel + 0.25 * day);
    float cells = r1.b * 0.5 + r2.b * 0.5;
    float foam = clamp(smoothstep(0.90, 0.99, across + (cells - 0.5) * 0.14) * 0.35 * cells + vRapid * smoothstep(0.42, 0.72, cells), 0.0, 0.9) * (1.0 - 0.6 * far);
    col = mix(col, vec3(0.78, 0.86, 0.86) * (uSky * 0.85 + uSunCol * (0.16 + 0.55 * day)), foam);
    gl_FragColor = vec4(col, max(0.95, foam) * vAlpha * (1.0 - smoothstep(0.90, 1.0, across)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float haze = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze * 0.52);
}` });
}

// Bakes the textures in slices (yields); returns the sheet.
export function* waterSteps({ T, city, bedAt, materials, low, name }) {
    const texture = (data, w, h, options = {}) => {
        const x = new T.DataTexture(data, w, h, T.RGBAFormat, options.type || T.UnsignedByteType);
        x.magFilter = T.LinearFilter; x.minFilter = options.mip ? T.LinearMipmapLinearFilter : T.LinearFilter; x.generateMipmaps = !!options.mip;
        x.wrapS = x.wrapT = options.mip ? T.RepeatWrapping : T.ClampToEdgeWrapping;
        if (options.mip) x.anisotropy = low ? 1 : 2;
        x.needsUpdate = true;
        x.onUpdate = () => { x.image.data = null; x.onUpdate = null; };
        return x;
    };
    name('ripples');
    const ripple = texture(yield* ripplePixels(), 256, 256, { mip: true });
    yield;
    name('water map');
    const { px, cells } = yield* mapPixels(T, bedAt), map = texture(px, ...MAP, { type: T.HalfFloatType });
    yield;
    name('reflections');
    const strip = yield* cityPixels(T, city, city.props.tree, city.props.lamp), view = low ? null : texture(strip.px, 512, STRIP.north + STRIP.south), lights = texture(strip.lights, 512, 2);
    yield;
    name('water');
    const u = materials.water.uniforms;
    u.uRipple.value = ripple; u.uMap.value = map; u.uCity.value = view; u.uLights.value = lights;
    const plane = new T.PlaneGeometry(SHEET.x1 - SHEET.x0, SHEET.z1 - SHEET.z0, ...CELLS);
    plane.rotateX(-Math.PI / 2);
    plane.translate((SHEET.x0 + SHEET.x1) / 2, 0, (SHEET.z0 + SHEET.z1) / 2);
    plane.computeBoundingSphere();
    // Cells of the open river first, then those with a shallow edge; dry ones are left out.
    // Two meshes, so that the first use of either program falls in a frame of its own.
    const old = plane.index.array, [sheet, shore] = [0, 1].map(side => {
        const geo = new T.BufferGeometry(), index = [];
        for (const k in plane.attributes) geo.setAttribute(k, plane.attributes[k]);
        cells.forEach((r, c) => { if (r === side) for (let i = 0; i < 6; i++) index.push(old[c * 6 + i]); });
        geo.setIndex(index); geo.boundingSphere = plane.boundingSphere.clone();
        const mesh = new T.Mesh(geo, side ? materials.shore : materials.water);
        mesh.name = side ? 'W2 river shore' : 'W2 river sheet'; mesh.renderOrder = -1;
        return mesh;
    });
    return { sheet, shore, ripple, textures: [ripple, map, view, lights].filter(Boolean) };
}
