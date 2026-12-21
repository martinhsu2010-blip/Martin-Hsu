import { RIVER, RIVER2, ease } from './base.js';
import * as clipmapModule from './clipmap.js';

// A namespace import: meshGrid is new in T-032 MD and a test harness may serve an older clipmap.js.
const { meshHeightAt } = clipmapModule, meshGrid = clipmapModule.meshGrid || (terrain => terrain.grid);

const unit = t => Math.min(1, Math.max(0, t));
const snap64 = v => Math.round(v / 64) * 64;

export function riverCenter(x) {
    let i = 1;
    while (i < RIVER.length - 1 && RIVER[i][0] < x) i++;
    const a = RIVER[i - 1], b = RIVER[i];
    const p = RIVER[Math.max(0, i - 2)], q = RIVER[Math.min(i + 1, RIVER.length - 1)];
    const dx = b[0] - a[0], t = unit((x - a[0]) / dx);
    return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t) + dx * t * (1 - t) *
        ((1 - t) * (b[1] - p[1]) / (b[0] - p[0]) - t * (q[1] - a[1]) / (q[0] - a[0]));
}

export const riverWidth = x => 12 + 14 * ease(-800, -600, x) + 14 * ease(200, 480, x);

export const river2StartX = RIVER2[18][0];

// Index metre buckets once. Each bucket crosses at most one sample boundary.
const start2 = RIVER2[0][0], last2 = RIVER2.length - 1;
const buckets2 = new Uint16Array(Math.ceil(RIVER2[last2][0] - start2) + 1);
for (let m = 0, i = 0; m < buckets2.length; m++) {
    while (i < last2 - 1 && RIVER2[i + 1][0] <= start2 + m) i++;
    buckets2[m] = i;
}
function segment2(x) {
    const i = buckets2[Math.max(0, Math.min(buckets2.length - 1, Math.floor(x - start2)))];
    return i < last2 - 1 && x >= RIVER2[i + 1][0] ? i + 1 : i;
}

function interpolate2(x, column, i) {
    const a = RIVER2[i], b = RIVER2[i + 1];
    return a[column] + (b[column] - a[column]) * unit((x - a[0]) / (b[0] - a[0]));
}

export const river2Center = x => interpolate2(x, 1, segment2(x));
export const river2Width = x => interpolate2(x, 3, segment2(x));

// S2c-4: the lagoon current, shared by the sea shader (ripple speed) and swim.js (0.5x of it drifts swimmers).
// Surface speed mix(v0, v1, (x - x0) / len) m/s inside the corridor around the riverCenter(x) polynomial fit
// LZ (u = (x - 220) / 280, within 5.2 m for x -45..470).
export const LAGOON = Object.freeze({ x0: -24.5, len: 464.5, v0: 1.0, v1: 0.25 });
const LZ = [445.9309, 37.1390, 88.0987, -106.5967, -73.9400, 81.9124, 13.0698];
const glsl = v => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const smooth = (a, b, x) => { const t = unit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function lagoonCurrent(x, z, dir) {
    if (x <= -45 || x >= 470) return 0;
    const u = (x - 220) / 280;
    let zc = 0, dz = 0;
    for (let k = LZ.length - 1; k >= 0; k--) { dz = dz * u + zc; zc = zc * u + LZ[k]; }
    const corr = smooth(-45, -30, x) * (1 - smooth(440, 470, x)) * (1 - smooth(110, 170, Math.abs(z - zc)));
    if (corr <= 0) return 0;
    const slope = dz / 280, inv = 1 / Math.sqrt(1 + slope * slope);
    dir[0] = inv;
    dir[1] = slope * inv;
    return (LAGOON.v0 + (LAGOON.v1 - LAGOON.v0) * unit((x - LAGOON.x0) / LAGOON.len)) * corr;
}

function findRiverEndX(heightAt) {
    let x = -1080;
    while (x <= 480 && heightAt(x, riverCenter(x)) >= 0.05) x += 0.5;
    return x;
}

// T-032 MD: grid is the terrain's Int16 level handle (meshGrid), not a Float32 copy of the grid.
export function createWaterData(terrain) {
    const grid = meshGrid(terrain), { heightAt } = terrain;
    const riverEndX = findRiverEndX(heightAt);
    let river2EndX = river2StartX;
    while (river2EndX < RIVER2[RIVER2.length - 1][0] && heightAt(river2EndX, river2Center(river2EndX)) >= 0.05)
        river2EndX += 0.5;
    const shared = { level: 0.1, depth: 0.1, flow: [0.1, 0.1], kind: 'sea' };

    function waterAt(x, z, out) {
        const h = heightAt(x, z);
        if (h < 0) {
            const r = out === undefined ? shared : out;
            let f = r.flow;
            if (!f) f = r.flow = [0.0, 0.0];
            r.level = 0.0;
            r.depth = -h;
            f[0] = 0.0;
            f[1] = 0.0;
            r.kind = 'sea';
            return r;
        }
        if (x >= -1080 && x <= riverEndX) {
            const zc = riverCenter(x), hw = riverWidth(x);
            if (Math.abs(z - zc) <= hw) {
                const r = out === undefined ? shared : out;
                let f = r.flow;
                if (!f) f = r.flow = [0.0, 0.0];
                const x0 = Math.max(-1080, x - 0.5), x1 = Math.min(480, x + 0.5);
                const dx = x1 - x0, dz = riverCenter(x1) - riverCenter(x0);
                const inv = 1 / Math.sqrt(dx * dx + dz * dz);
                f[0] = dx * inv;
                f[1] = dz * inv;
                if (x >= -890 && x <= -870) {
                    r.level = meshHeightAt(grid, x, z) + 0.25;
                    r.depth = 0.5;
                    r.kind = 'fall';
                } else {
                    r.level = heightAt(x, zc) + 0.25;
                    r.depth = 0.5;
                    r.kind = 'river';
                }
                return r;
            }
        }
        if (x >= river2StartX && x <= river2EndX) {
            const i = segment2(x), a = RIVER2[i], b = RIVER2[i + 1];
            const dx = b[0] - a[0], dz = b[1] - a[1], t = (x - a[0]) / dx;
            const zc = a[1] + t * dz;
            if (Math.abs(z - zc) <= a[3] + t * (b[3] - a[3])) {
                const inv = 1 / Math.sqrt(dx * dx + dz * dz);
                const r = out === undefined ? shared : out;
                const f = r.flow || (r.flow = [0.0, 0.0]);
                f[0] = dx * inv;
                f[1] = dz * inv;
                r.level = heightAt(x, zc) + 0.25;
                r.depth = 0.5;
                r.kind = 'river';
                return r;
            }
        }
        return null;
    }

    return { waterAt, riverCenter, riverWidth, riverEndX, river2Center, river2Width, river2EndX };
}

// S2c-3: same 45 x 45 vertices / 3,872 triangles as before, but the 22 rings of cells grow
// geometrically from 16 m at the centre (the camera, snapped to 64 m) to the old 2,816 m half-size, so the
// per-vertex water depth (the translucent sea's alpha source) is fine where the player looks.
const SEA_CELLS = 44, SEA_HALF = 2816, SEA_FIRST = 16;
function seaOffsets() {
    const n = SEA_CELLS / 2;
    let lo = 1.0001, hi = 2;
    for (let i = 0; i < 60; i++) {
        const r = (lo + hi) / 2;
        if (SEA_FIRST * (r ** n - 1) / (r - 1) > SEA_HALF) hi = r; else lo = r;
    }
    const r = (lo + hi) / 2, off = new Float64Array(SEA_CELLS + 1);
    for (let k = 0; k <= SEA_CELLS; k++) {
        const m = Math.abs(k - n);
        off[k] = Math.sign(k - n) * (m === n ? SEA_HALF : SEA_FIRST * (r ** m - 1) / (r - 1));
    }
    return off;
}

function buildSeaGeometry(T) {
    const cells = SEA_CELLS, off = seaOffsets();
    const side = cells + 1;
    const pos = new Float32Array(side * side * 3);
    const indices = [];
    let p = 0;
    for (let j = 0; j < side; j++) {
        const z = off[j];
        for (let i = 0; i < side; i++, p += 3) {
            pos[p] = off[i];
            pos[p + 1] = 0;
            pos[p + 2] = z;
            if (i < cells && j < cells) {
                const a = j * side + i;
                indices.push(a, a + side, a + 1, a + 1, a + side, a + side + 1);
            }
        }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const depth = new T.BufferAttribute(new Float32Array(side * side), 1);
    depth.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('depth', depth);
    geo.setIndex(indices);
    return geo;
}

function appendStripSection(xs, heightSample, endFadeX, state, second = false) {
    const startRow = state.rows;
    const isFall = endFadeX === null;
    const center = second ? river2Center : riverCenter, width = second ? river2Width : riverWidth;
    for (let k = 0; k < xs.length; k++) {
        const x = xs[k], zc = center(x), hw = width(x);
        if (k > 0) {
            const px = xs[k - 1], pzc = center(px);
            state.arc += Math.hypot(x - px, zc - pzc);
        }
        const xL = second ? x - 8 : Math.max(-1080, x - 1), xR = second ? x + 8 : Math.min(480, x + 1);
        const slopeX = (heightSample(xL, center(xL)) - heightSample(xR, center(xR))) / (xR - xL);
        const fade = second ? unit((x - river2StartX) / 20) : 1;
        const alpha = isFall ? 1 : fade * unit((endFadeX - x) / 20);
        const rapid = second ? 0.65 * smooth(0.02, 0.08, slopeX) : isFall
            ? (x < -884 ? 0.3 + 0.7 * ease(-890, -884, x) : 1 - 0.35 * ease(-874, -870, x))
            : (x <= -890 ? 0.3 * ease(-906, -890, x) : 0.65 * (1 - ease(-870, -844, x)));
        const nLen = Math.hypot(slopeX, 1);
        const nx = slopeX / nLen, ny = 1 / nLen;
        for (const s of [-1, 0, 1]) {
            const z = zc + s * hw;
            const y = heightSample(x, z) + 0.25;
            state.pos.push(x, y, z);
            state.norm.push(nx, ny, 0);
            state.uv.push(state.arc, s);
            state.alpha.push(alpha);
            state.rapid.push(rapid);
        }
        state.rows++;
    }
    for (let r = startRow; r < state.rows - 1; r++) {
        const a = r * 3;
        state.idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
        state.idx.push(a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
}

function makeStripGeometry(T, state) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(state.pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(state.norm, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(state.uv, 2));
    geo.setAttribute('alpha', new T.Float32BufferAttribute(state.alpha, 1));
    geo.setAttribute('rapid', new T.Float32BufferAttribute(state.rapid, 1));
    geo.setIndex(state.idx);
    geo.computeBoundingSphere();
    return geo;
}

function buildRiverAndFallGeometries(T, grid, heightAt, riverEndX, river2EndX) {
    const riverState = { pos: [], norm: [], uv: [], alpha: [], rapid: [], idx: [], rows: 0, arc: 0 };
    const upperXs = [];
    for (let x = -1080; x < -890; x += 8) upperXs.push(x);
    upperXs.push(-890);
    appendStripSection(upperXs, heightAt, riverEndX, riverState);

    const fallState = { pos: [], norm: [], uv: [], alpha: [], rapid: [], idx: [], rows: 0, arc: riverState.arc };
    const fallXs = [];
    for (let x = -890; x <= -870; x += 2) fallXs.push(x);
    appendStripSection(fallXs, (x, z) => meshHeightAt(grid, x, z), null, fallState);

    // Keep flow UV arc-length continuous across both waterfall seams (-890 and -870).
    riverState.arc = fallState.arc;
    const lowerXs = [];
    for (let x = -870; x < riverEndX - 0.25; x += 8) lowerXs.push(x);
    lowerXs.push(riverEndX);
    appendStripSection(lowerXs, heightAt, riverEndX, riverState);

    const firstCount = riverState.idx.length;
    const firstPos = new T.BufferAttribute(new Float32Array(riverState.pos), 3);
    // Continue the UV distance, but start a separate index range.
    const secondXs = [];
    for (let x = river2StartX; x < river2EndX; x += 8) secondXs.push(x);
    secondXs.push(river2EndX);
    appendStripSection(secondXs, heightAt, river2EndX, riverState, true);

    return {
        firstCount, firstPos,
        riverGeo: makeStripGeometry(T, riverState),
        fallGeo: makeStripGeometry(T, fallState),
    };
}

const SEA_VERT = `
#include <common>
#include <fog_pars_vertex>
attribute float depth;
varying vec3 vWorldPos;
varying float vDepth;
void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vDepth = depth;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}
`;

const FLOW_VERT = `
#include <common>
#include <fog_pars_vertex>
attribute float alpha;
attribute float rapid;
varying vec3 vWorldPos;
varying vec3 vNorm;
varying vec2 vFlowUv;
varying float vAlpha;
varying float vRapid;

void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNorm = normalize(mat3(modelMatrix) * normal);
    vFlowUv = uv;
    vAlpha = alpha;
    vRapid = rapid;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}
`;

const FLOW_FRAG = `
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
varying vec3 vWorldPos;
varying vec3 vNorm;
varying vec2 vFlowUv;
varying float vAlpha;
varying float vRapid;

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 345.45));
    p += dot(p, p + 34.345);
    return fract(p.x * p.y);
}

float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// S2c-2: speeds in metres per second along the arc length (vFlowUv.x, metres). Two ripple layers
// (about 1.5 m and 4 m along the flow, 3.5x longer than wide), each advected with the two-phase cross-fade
// (phase = fract(t / T), triangle weights) so the pattern never resets or stretches visibly. The time maths
// stays in fract()/floor() form on the shared uTime (no wrap): displacement is bounded by speed * T.
const float FLOW_T = 2.4;

float flowLayer(vec2 p0, vec2 p1, float w0) {
    float a = vnoise(p0), b = vnoise(p1);
    // Keep the contrast constant through the cross-fade (two blended noises lose variance at w = 0.5).
    return 0.5 + ((a - 0.5) * w0 + (b - 0.5) * (1.0 - w0)) * inversesqrt(w0 * w0 + (1.0 - w0) * (1.0 - w0));
}

void main() {
    if (vAlpha <= 0.002) discard;
    float arc = vFlowUv.x;
    float cross = vFlowUv.y;
    float cross2 = cross * cross;
    float speed = (1.3 + 3.4 * smoothstep(0.0, 0.65, vRapid)) * (1.0 - 0.35 * cross2);

    float cyc = uTime / FLOW_T;
    float ph0 = fract(cyc), ph1 = fract(cyc + 0.5);
    float w0 = 1.0 - abs(1.0 - 2.0 * ph0);
    vec2 j0 = fract(floor(cyc) * vec2(0.6180340, 0.3819660)) * vec2(37.0, 23.0);
    vec2 j1 = fract(floor(cyc + 0.5) * vec2(0.6180340, 0.3819660)) * vec2(37.0, 23.0) + vec2(11.3, 5.7);
    float d0 = arc - speed * FLOW_T * ph0;
    float d1 = arc - speed * FLOW_T * ph1;
    // Across coordinate in metres (the river runs along +x); the along axis is sheared by it to hide the
    // value-noise grid. The shear never moves the pattern sideways: time only enters the along axis.
    float sA = vWorldPos.z / 0.43, sB = vWorldPos.z / 1.15;
    float rA = flowLayer(vec2(d0 / 1.5 + 0.37 * sA, sA) + j0, vec2(d1 / 1.5 + 0.37 * sA, sA) + j1, w0);
    float rB = flowLayer(vec2(d0 / 4.0 - 0.29 * sB, sB) + j1.yx, vec2(d1 / 4.0 - 0.29 * sB, sB) + j0.yx, w0);

    vec3 toEye = cameraPosition - vWorldPos;
    float dist = length(toEye);
    vec3 V = toEye / max(dist, 0.001);
    float amp = mix(1.0, 0.3, smoothstep(40.0, 240.0, dist));
    float ripple = 0.5 + ((rA - 0.5) * 0.55 + (rB - 0.5) * 0.45) * amp;
    // Slow, elongated current lines that follow the banks (no noise call).
    float current = 0.5 + 0.5 * sin(cross * 7.0 + 1.3 * sin(arc * 0.06) + 2.0 * sin(arc * 0.017 + cross * 2.0));

    vec3 N = normalize(vNorm + vec3((rA - 0.5) * 0.20 * amp, 0.0, (rB - 0.5) * 0.20 * amp));
    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.4);

    float light = 0.34 + 0.80 * max(uSunDir.y, 0.08);
    float depthK = smoothstep(0.05, 0.85, 1.0 - cross2);
    vec3 bankCol = vec3(0.270, 0.340, 0.300);
    vec3 deepCol = vec3(0.120, 0.230, 0.200);
    vec3 col = mix(bankCol, deepCol, depthK) * light;
    col *= 0.64 + 0.72 * ripple;
    col *= 0.93 + 0.14 * current;
    col = mix(col, uSkyColor * 0.80, clamp(0.08 + 0.60 * fresnel, 0.0, 0.78));

    float bankEdge = smoothstep(0.76, 0.99, abs(cross));
    float steep = clamp((1.0 - vNorm.y) * 3.0, 0.0, 1.0);
    float cascadeFoam = vRapid * clamp(0.12 + 0.16 * steep + 0.72 * smoothstep(0.38, 0.72, ripple), 0.0, 0.84);
    float foam = clamp(bankEdge * (0.24 + 0.32 * ripple) + cascadeFoam, 0.0, 0.92);
    vec3 foamCol = (vec3(0.84, 0.91, 0.95) * 0.65 + uSkyColor * 0.35) * clamp(light + 0.22, 0.3, 1.22);
    col = mix(col, foamCol, foam * 0.78);

    vec3 H = normalize(uSunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 90.0) * max(uSunDir.y + 0.1, 0.0) * (1.0 - 0.6 * foam);
    col += uSunColor * spec * 1.15;

    float body = 0.55 + 0.37 * (1.0 - cross2);
    float edgeSoft = 1.0 - smoothstep(0.90, 1.0, abs(cross)) * (1.0 - vRapid * 0.35);
    gl_FragColor = vec4(col, max(body, foam) * vAlpha * edgeSoft);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
}
`;

// S2c-3: the river ripple functions (hash21, vnoise, FLOW_T, flowLayer), shared by the river and the sea.
// Taken from FLOW_FRAG so the two can never drift apart (the river shader itself is unchanged).
const FLOW_RIPPLE = FLOW_FRAG.slice(FLOW_FRAG.indexOf('float hash21('), FLOW_FRAG.indexOf('void main()'));

// S2c-3 sea: translucent by depth (per-vertex attribute), and inside the river-mouth corridor (the lagoon,
// x -45..470, within 110-170 m of the river centreline) the river's ripples and colours, advected
// downstream (+x) at 1.0 m/s at the river end (x = -24.5) falling linearly to 0.25 m/s at x = 440.
const SEA_FRAG = `
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
varying vec3 vWorldPos;
varying float vDepth;
${FLOW_RIPPLE}
// riverCenter(x) for x -45..470: least-squares polynomial in u = (x - 220) / 280, within 5.2 m.
${LZ.map((c, k) => `const float LZ${k} = ${c.toFixed(4)};`).join('\n')}
const float LAGOON_X0 = ${glsl(LAGOON.x0)};
const float LAGOON_LEN = ${glsl(LAGOON.len)};
const float LAGOON_V0 = ${glsl(LAGOON.v0)};
const float LAGOON_V1 = ${glsl(LAGOON.v1)};
const float LAGOON_T = 12.0; // the lagoon speed field is almost uniform, so a long cycle cannot stretch

void main() {
    vec2 p = vWorldPos.xz;
    float t = uTime;
    float w1 = sin(dot(p, vec2(0.083, 0.049)) + t * 1.25);
    float w2 = sin(dot(p, vec2(-0.041, 0.097)) - t * 1.05);
    float w3 = sin(dot(p, vec2(0.165, -0.118)) + t * 1.85) * 0.55;
    float w4 = cos(dot(p, vec2(-0.23, -0.19)) - t * 1.45) * 0.45;
    vec3 toEye = cameraPosition - vWorldPos;
    float dist = length(toEye);
    vec3 V = toEye / max(dist, 0.001);
    float atten = 1.0 / (1.0 + dist * 0.0055);
    vec3 N = normalize(vec3((w1 * 0.028 + w3 * 0.022 - w4 * 0.018) * atten, 1.0, (w2 * 0.028 - w3 * 0.020 + w4 * 0.018) * atten));

    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.2);
    // S2c-4: clear turquoise over the shallow bed, absorbed to deep blue with depth.
    vec3 shoreCol = vec3(0.048, 0.34, 0.33);
    vec3 midCol = vec3(0.02, 0.19, 0.28);
    vec3 deepCol = vec3(0.0064, 0.060, 0.180);
    vec3 waterCol = mix(shoreCol, midCol, 1.0 - exp(-vDepth / 2.5));
    waterCol = mix(waterCol, deepCol, 1.0 - exp(-vDepth / 9.0));
    float swell = clamp(0.5 + 0.16 * w1 + 0.16 * w2 + 0.10 * w3 + 0.08 * w4, 0.0, 1.0);
    vec3 baseWater = waterCol * (0.88 + 0.24 * swell) * (0.36 + 0.84 * max(uSunDir.y, 0.08));
    vec3 reflCol = mix(uSkyColor * 0.54, uSkyColor * 0.94 + uSunColor * 0.14, fresnel);
    vec3 col = mix(baseWater, reflCol, clamp(0.04 + 0.78 * fresnel, 0.0, 0.94));

    vec3 H = normalize(uSunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 180.0) * max(uSunDir.y + 0.12, 0.0);
    col += uSunColor * spec * 1.65;

    float alpha = mix(0.62, 0.94, smoothstep(0.0, 8.0, vDepth));

    float x = p.x;
    float u = (x - 220.0) / 280.0;
    float zc = LZ0 + u * (LZ1 + u * (LZ2 + u * (LZ3 + u * (LZ4 + u * (LZ5 + u * LZ6)))));
    float corr = smoothstep(-45.0, -30.0, x) * (1.0 - smoothstep(440.0, 470.0, x)) *
        (1.0 - smoothstep(110.0, 170.0, abs(p.y - zc)));
    if (corr > 0.001) {
        float speed = mix(LAGOON_V0, LAGOON_V1, clamp((x - LAGOON_X0) / LAGOON_LEN, 0.0, 1.0));
        float cyc = uTime / LAGOON_T;
        float ph0 = fract(cyc), ph1 = fract(cyc + 0.5);
        float w0 = 1.0 - abs(1.0 - 2.0 * ph0);
        vec2 j0 = fract(floor(cyc) * vec2(0.6180340, 0.3819660)) * vec2(37.0, 23.0);
        vec2 j1 = fract(floor(cyc + 0.5) * vec2(0.6180340, 0.3819660)) * vec2(37.0, 23.0) + vec2(11.3, 5.7);
        float d0 = x - speed * LAGOON_T * ph0;
        float d1 = x - speed * LAGOON_T * ph1;
        float sA = p.y / 0.43, sB = p.y / 1.15;
        float rA = flowLayer(vec2(d0 / 1.5 + 0.37 * sA, sA) + j0, vec2(d1 / 1.5 + 0.37 * sA, sA) + j1, w0);
        float rB = flowLayer(vec2(d0 / 4.0 - 0.29 * sB, sB) + j1.yx, vec2(d1 / 4.0 - 0.29 * sB, sB) + j0.yx, w0);
        float amp = mix(1.0, 0.3, smoothstep(40.0, 240.0, dist));
        float ripple = 0.5 + ((rA - 0.5) * 0.55 + (rB - 0.5) * 0.45) * amp;
        float cross = clamp((p.y - zc) / 26.0, -1.0, 1.0);
        float cross2 = cross * cross;
        float current = 0.5 + 0.5 * sin(cross * 7.0 + 1.3 * sin(x * 0.06) + 2.0 * sin(x * 0.017 + cross * 2.0));
        vec3 Nr = normalize(vec3((rA - 0.5) * 0.20 * amp, 1.0, (rB - 0.5) * 0.20 * amp));
        float fr = pow(1.0 - clamp(dot(Nr, V), 0.0, 1.0), 3.4);
        float light = 0.34 + 0.80 * max(uSunDir.y, 0.08);
        float depthK = smoothstep(0.05, 0.85, 1.0 - cross2);
        // Toward the mouth the lagoon body colour shades into the sea; the ripples keep moving to the end.
        float toSea = smoothstep(330.0, 470.0, x);
        vec3 lag = mix(vec3(0.270, 0.340, 0.300), vec3(0.120, 0.230, 0.200), depthK) * light;
        lag = mix(lag, baseWater, toSea);
        lag *= 0.64 + 0.72 * ripple;
        lag *= 0.93 + 0.14 * current;
        // Sky reflection kept but capped at 0.55 so the lagoon never reads as sand from a car.
        lag = mix(lag, mix(uSkyColor, vec3(0.42, 0.58, 0.66), 0.6) * 0.80, clamp(0.06 + 0.45 * fr, 0.0, 0.28));
        vec3 Hr = normalize(uSunDir + V);
        lag += uSunColor * pow(max(dot(Nr, Hr), 0.0), 90.0) * max(uSunDir.y + 0.1, 0.0) * 1.15;
        col = mix(col, lag, corr);
        // The river's body alpha, starting at its end-fade value (about 0.75) at the seam.
        float body = (0.55 + 0.37 * (1.0 - cross2)) * mix(0.75, 1.0, smoothstep(-24.5, 60.0, x));
        alpha = mix(alpha, max(alpha, body), corr * (1.0 - toSea));
    }

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
}
`;

const MIST_VERT = `
#include <common>
#include <fog_pars_vertex>
attribute vec4 aMist;
uniform float uTime;
varying vec2 vQuad;
varying float vFade;

void main() {
    vQuad = position.xy * 2.0;
    float life = fract(aMist.x + uTime * aMist.y);
    vec3 base = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
    base.y += life * aMist.z;
    base.x += life * 4.5;
    base.z += sin(uTime * 1.4 + aMist.x * 6.2831) * 1.6;
    float scale = aMist.w * (0.65 + life * 0.85);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec4 wp = vec4(base + (right * position.x + up * position.y) * scale, 1.0);
    vFade = sin(life * 3.14159265) * 0.42;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}
`;

const MIST_FRAG = `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uSkyColor;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
varying vec2 vQuad;
varying float vFade;

void main() {
    float r2 = dot(vQuad, vQuad);
    if (r2 >= 1.0) discard;
    float puff = (1.0 - r2) * (1.0 - r2);
    float light = clamp(0.45 + 0.75 * max(uSunDir.y, 0.05), 0.35, 1.2);
    vec3 col = (vec3(0.86, 0.91, 0.95) * 0.7 + uSkyColor * 0.2 + uSunColor * 0.1) * light;
    gl_FragColor = vec4(col, puff * vFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
}
`;

function buildMistMesh(T, grid, sharedUniforms, detailLayer) {
    const count = 40;
    const quad = new T.PlaneGeometry(1, 1);
    const meta = new Float32Array(count * 4);
    let seed = 4032;
    const rnd = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const mat = new T.ShaderMaterial({
        uniforms: sharedUniforms,
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        transparent: true,
        depthWrite: false,
        fog: true,
    });
    const mist = new T.InstancedMesh(quad, mat, count);
    mist.name = 'W2 water mist';
    mist.layers.set(detailLayer);
    mist.castShadow = false;
    mist.receiveShadow = false;
    mist.renderOrder = 2;

    const zBase = riverCenter(-872), hw = riverWidth(-872);
    const m4 = new T.Matrix4();
    for (let i = 0; i < count; i++) {
        const x = -875 + rnd() * 7.5;
        const z = zBase + (rnd() * 2 - 1) * (hw * 0.92);
        const y = meshHeightAt(grid, x, z) + 0.9 + rnd() * 1.8;
        m4.makeTranslation(x, y, z);
        mist.setMatrixAt(i, m4);
        meta[i * 4] = i / count;
        meta[i * 4 + 1] = 0.22 + rnd() * 0.24;
        meta[i * 4 + 2] = 4.5 + rnd() * 5.5;
        meta[i * 4 + 3] = 4.2 + rnd() * 4.0;
    }
    quad.setAttribute('aMist', new T.InstancedBufferAttribute(meta, 4));
    mist.instanceMatrix.needsUpdate = true;
    mist.computeBoundingSphere();
    if (mist.boundingSphere) mist.boundingSphere.radius += 16;
    return mist;
}

export function installWater(T, scene, terrain, hooks = {}) {
    const grid = meshGrid(terrain), { heightAt } = terrain;
    const data = createWaterData(terrain);
    const detailLayer = typeof hooks.detailLayer === 'number' ? hooks.detailLayer : 1;
    const sunLight = hooks.sunLight || scene.children?.find(c => c.isDirectionalLight) || null;
    const hemiLight = scene.children?.find(c => c.isHemisphereLight) || null;
    const sunVector = hooks.sunVector || null;

    const uTime = { value: 0 };
    const uSunDir = { value: new T.Vector3(0.35, 0.82, 0.45).normalize() };
    const uSunColor = { value: new T.Color(0xfff1e6) };
    const uSkyColor = { value: new T.Color(0xbae6fd) };

    const makeUniforms = () => {
        const u = T.UniformsUtils.clone(T.UniformsLib.fog);
        u.uTime = uTime;
        u.uSunDir = uSunDir;
        u.uSunColor = uSunColor;
        u.uSkyColor = uSkyColor;
        return u;
    };

    const seaMat = new T.ShaderMaterial({
        uniforms: makeUniforms(),
        vertexShader: SEA_VERT,
        fragmentShader: SEA_FRAG,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 4,
        // S2c-3: translucent; drawn first among the transparent water (renderOrder 0 < river/fall 1 < mist 2).
        transparent: true,
        depthWrite: false,
        fog: true,
    });
    const sea = new T.Mesh(buildSeaGeometry(T), seaMat);
    sea.name = 'W2 water sea';
    sea.frustumCulled = false;
    sea.castShadow = false;
    sea.receiveShadow = false;

    const flowMat = new T.ShaderMaterial({
        uniforms: makeUniforms(),
        vertexShader: FLOW_VERT,
        fragmentShader: FLOW_FRAG,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
        transparent: true,
        depthWrite: false,
        fog: true,
    });
    const { riverGeo, fallGeo, firstCount, firstPos } = buildRiverAndFallGeometries(T, grid, heightAt, data.riverEndX, data.river2EndX);
    // A single sphere spanning both valleys defeats culling even when looking away
    // from the first river. Keep its original range and sphere beyond 1.3 km from river 2.
    const bothBounds = riverGeo.boundingSphere;
    const firstBounds = new T.Sphere();
    new T.Box3().setFromBufferAttribute(firstPos).getCenter(firstBounds.center);
    const point = new T.Vector3();
    for (let i = 0; i < firstPos.count; i++)
        firstBounds.radius = Math.max(firstBounds.radius, point.fromBufferAttribute(firstPos, i).distanceTo(firstBounds.center));
    function riverRange(x) {
        const distant = x < river2StartX - 1300;
        riverGeo.boundingSphere = distant ? firstBounds : bothBounds;
        riverGeo.setDrawRange(0, distant ? firstCount : riverGeo.index.count);
    }
    const river = new T.Mesh(riverGeo, flowMat);
    river.name = 'W2 water river';
    river.castShadow = false;
    river.receiveShadow = false;
    river.renderOrder = 1;

    const fall = new T.Mesh(fallGeo, flowMat);
    fall.name = 'W2 water fall';
    fall.castShadow = false;
    fall.receiveShadow = false;
    fall.renderOrder = 1;

    const mist = buildMistMesh(T, grid, makeUniforms(), detailLayer);

    scene.add(sea, river, fall, mist);

    function syncLighting() {
        if (sunVector && (sunVector.x || sunVector.y || sunVector.z)) {
            uSunDir.value.copy(sunVector).normalize();
        } else if (sunLight) {
            uSunDir.value.copy(sunLight.position).normalize();
        }
        if (sunLight && sunLight.color) uSunColor.value.copy(sunLight.color);
        if (hemiLight && hemiLight.color) uSkyColor.value.copy(hemiLight.color);
        else if (scene.fog && scene.fog.color) uSkyColor.value.copy(scene.fog.color);
    }

    const seaPos = sea.geometry.getAttribute('position'), seaDepth = sea.geometry.getAttribute('depth');
    function placeSea(sx, sz) {
        sea.position.set(sx, 0, sz);
        const d = seaDepth.array, p = seaPos.array;
        for (let i = 0, k = 0; i < d.length; i++, k += 3) {
            const h = heightAt(sx + p[k], sz + p[k + 2]);
            d[i] = h < 0 ? -h : 0;
        }
        seaDepth.needsUpdate = true;
    }
    placeSea(0, 0);

    function prime(x, z) {
        riverRange(x);
        placeSea(snap64(x), snap64(z));
        syncLighting();
    }

    function update(x, z, dt = 1 / 60) {
        riverRange(x);
        uTime.value += dt;
        const sx = snap64(x), sz = snap64(z);
        if (sea.position.x !== sx || sea.position.z !== sz) placeSea(sx, sz);
        syncLighting();
    }

    syncLighting();
    return {
        waterAt: data.waterAt,
        riverEndX: data.riverEndX,
        river2EndX: data.river2EndX,
        prime,
        update,
        meshes: { sea, river, fall, mist },
    };
}
