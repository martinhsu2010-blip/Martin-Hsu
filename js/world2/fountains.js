// T-035-1: moving water for every fountain, pool, pond and cascade of both cities.
//
// A fountain is data: surfaces (pools), falling sheets and jets. Two draw calls show all of them: one mesh
// of surfaces and sheets, one instanced ribbon for the jets with their drops and splashes. Everything moves
// in the shaders from one clock; a jet is a real throw: a parcel that left the nozzle at time e with speed v
// is at  nozzle + v (t - e) + g (t - e)^2 / 2, so a change of pressure climbs the jet, the pattern in it
// falls with the water, and it lands where design() says. No work and no garbage per frame on the CPU.
export const G = 9.81;
const TAU = Math.PI * 2, STEPS = 7, WRAP = 2048;

// ---- programs of the pressure: share of the full height at launch time e, for jet number i (an angle). The
// same functions in the shader (AMP) and here (reach of a jet, tests).
export const SHOW = 64;      // seconds until the show on the lake repeats
const AMP = `
float ease( float a, float b, float x ) { x = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return x * x * ( 3.0 - 2.0 * x ); }
float within( float a, float b, float x ) { return ease( a, a + 2.0, x ) * ( 1.0 - ease( b - 2.0, b, x ) ); }
float pressure( float p, float i, float e ) {
    if ( p < 0.5 ) return 0.97 + 0.03 * sin( e * 2.3 + i * 5.0 );
    if ( p < 1.5 ) return 0.84 + 0.16 * sin( e * 0.9 + i );
    if ( p < 2.5 ) { float w = 0.5 + 0.5 * sin( e * 1.5 - i ); return 0.38 + 0.62 * w * w; }
    if ( p < 3.5 ) { float k = fract( e * 0.36 - i / 6.2831853 ); return ease( 0.0, 0.03, k ) * ( 1.0 - ease( 0.46, 0.5, k ) ); }
    float s = mod( e, ${SHOW}.0 ), a = within( -2.0, 19.0, s ), b = within( 17.0, 36.0, s ), c = within( 34.0, 53.0, s ), d = within( 51.0, 62.0, s );
    if ( p < 4.5 ) { float w = 0.5 + 0.5 * sin( 3.0 * i - e * 1.3 ), v = 0.5 + 0.5 * sin( 2.0 * i + e * 1.1 ); return 0.12 + a * ( 0.08 + 0.75 * w * w ) + 0.30 * b + c * ( 0.40 + 0.40 * v ) + 0.86 * d; }
    if ( p < 5.5 ) { float v = 0.5 + 0.5 * sin( 4.0 * i + e * 1.6 ); return 0.12 + 0.22 * a + b * ( 0.50 + 0.30 * v ) + 0.62 * c + 0.86 * d; }
    if ( p < 6.5 ) { float w = 0.5 + 0.5 * cos( i * 2.2 - e * 1.9 ); return 0.05 + 0.10 * a + 0.16 * b + c * ( 0.22 + 0.42 * ease( 34.0, 50.0, s ) * ( 0.45 + 0.55 * w * w ) ) + 0.94 * d; }
    return 0.80 + 0.20 * sin( e * 1.2 + 6.0 * i );
}
// Swing of the nozzle, in parts of the exit speed.
float swing( float p, float i, float e ) {
    if ( p < 4.5 || p > 5.5 ) return 0.0;
    float s = mod( e, ${SHOW}.0 );
    return 0.16 * within( 17.0, 36.0, s ) * sin( e * 1.7 + i ) + 0.08 * within( 34.0, 53.0, s ) * sin( e * 2.1 - 2.0 * i );
}`;

// ---- designs. Local u to the right, v to the front of the fountain; heights above f.y.
const frame = f => { const c = Math.cos(f.ry || 0), s = Math.sin(f.ry || 0); return { c, s, at: (u, v) => [f.x + u * c + v * s, f.z - u * s + v * c], dir: (u, v) => [u * c + v * s, -u * s + v * c] }; };
const circle = (F, r, n = 32) => Array.from({ length: n }, (_, k) => F.at(r * Math.cos(k / n * TAU), -r * Math.sin(k / n * TAU)));
const box = (F, hu, hv, v0 = 0) => [F.at(hu, v0 + hv), F.at(hu, v0 - hv), F.at(-hu, v0 - hv), F.at(-hu, v0 + hv)];
// a, b: where water lands: [mode, R, n, strength]. 1: n points on a circle R (0: all of it); 2: rows at
// u = +-R, every n metres of v; 3: rings of the lake; 4: along the line v = R.
const pool = (F, f, ring, y, a = null, b = null, depth = 0.4, bed = 0, lamp = 1, turn = 0) => ({ ring, y: f.y + y, x: f.x, z: f.z, ry: (f.ry || 0) + turn, a: a || [0, 0, 0, 0], b: b || [0, 0, 0, 0], depth, bed, lamp });
export function throwOf(h, drop) { const v = Math.sqrt(2 * G * h); return { v, t: (v + Math.sqrt(v * v + 2 * G * Math.max(0, drop))) / G }; }
function jet(F, f, u, v, y, { to = null, h, land = y, r = 0.05, prog = 0, i = 0, lamp = 1 }) {
    const [x, z] = F.at(u, v), k = throwOf(h, y - land), d = to ? F.dir(to[0] - u, to[1] - v) : F.dir(0.001, 0);
    return { x, y: f.y + y, z, up: k.v, dx: d[0] / k.t, dz: d[1] / k.t, land: f.y + land, r, prog, i, lamp, h, time: k.t };
}
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const DESIGN = {
    // Three bowls over a basin: water spills from bowl to bowl, twelve jets reach in from the rim.
    tiered(f, F, o) {
        const k = f.r / 5.8, R = [[2.1, 2.5], [3.45, 1.55], [4.5, 0.8]].map(([y, r]) => [y * k, r * k]), base = 0.44 * k + (f.basin || 0);
        o.pools.push(pool(F, f, circle(F, f.r), base, [1, 2.72 * k, 0, 0.65], [1, 3.15 * k, 12, 0.7], 0.4, f.bed ?? 1, 1));
        R.forEach(([y, r], n) => { o.pools.push(pool(F, f, circle(F, r * 0.97, 24), y + 0.035, n < 2 ? [1, R[n + 1][1] * 1.09, 0, 0.8] : [1, 0, 1, 0.8], null, 0.16, 0, 1)); o.sheets.push({ line: circle(F, r, 36), closed: true, y0: f.y + y + 0.03, y1: f.y + (n ? R[n - 1][0] + 0.04 : base), out: 0.42 * Math.sqrt(k), centre: [f.x, f.z], thin: 0.35 }); });
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12; o.jets.push(jet(F, f, ...polar(5.1 * k, a), base, { to: polar(3.15 * k, a), h: 1.75 * k, r: 0.045, prog: 1, i: i * TAU / 6 })); }
        o.jets.push(jet(F, f, 0, 0, R[2][0], { h: 1.5 * k, r: 0.075, prog: 1 }));
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6; o.jets.push(jet(F, f, ...polar(0.1, a), R[2][0], { to: polar(0.52 * k, a), h: 0.75 * k, r: 0.03, prog: 0, i: a })); }
    },
    // A round basin: arcs from the rim to a tall plume in the middle.
    ring(f, F, o) {
        const n = Math.max(8, Math.round(f.r * 2.4)), base = f.basin ?? 0.36, h = Math.min(2.8, f.r * 0.42);
        o.pools.push(pool(F, f, circle(F, f.r, 40), base, [1, f.r * 0.26, n, 1], [1, 0, 1, 1.4], 0.45, f.bed ?? (f.r > 6 ? 2 : 0), f.lamp ?? 2));
        for (let i = 0; i < n; i++) { const a = i * TAU / n; o.jets.push(jet(F, f, ...polar(f.r * 0.86, a), base, { to: polar(f.r * 0.26, a), h, r: 0.05, prog: 2, i: 2 * a, lamp: f.lamp ?? 2 })); }
        o.jets.push(jet(F, f, 0, 0, base, { h: f.r * 0.85, r: 0.13, prog: 1, lamp: f.lamp ?? 2 }));
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; o.jets.push(jet(F, f, ...polar(0.18, a), base, { to: polar(f.r * 0.11, a), h: f.r * 0.5, r: 0.055, prog: 1, i: a, lamp: f.lamp ?? 2 })); }
    },
    // A long shallow channel with low springs down its middle, an odd number: landing() counts its rings from the middle one.
    channel(f, F, o) {
        const long = f.hz >= f.hx, L = long ? f.hz : f.hx, W = long ? f.hx : f.hz, n = Math.round(L / 3.4) * 2 | 1, gap = 2 * L / n, base = f.basin ?? 0.28, P = v => long ? [0, v] : [v, 0];
        o.pools.push(pool(F, f, box(F, f.hx, f.hz), base, [2, 0, gap, 1], null, 0.3, f.bed ?? 0, f.lamp ?? 1, long ? 0 : Math.PI / 2));
        for (let i = 0; i < n; i++) for (const q of [-1, 0, 1]) { const v = (i + 0.5 - n / 2) * gap, p = P(v); o.jets.push(jet(F, f, ...p, base, { to: q ? (long ? [q * Math.min(0.5, W * 0.4), v] : [v, q * Math.min(0.5, W * 0.4)]) : null, h: (q ? 0.7 : 1.15) * (f.high ?? 1), r: q ? 0.035 : 0.055, prog: 1, i: i * 0.9 + q, lamp: f.lamp ?? 1 })); }
    },
    // Water that leaps from side to side in short lengths, one after the other.
    arches(f, F, o) {
        const n = Math.round(f.hz / 1.7) * 2 | 1, gap = 2 * f.hz / n, base = f.basin ?? 0.3, R = f.hx * 0.76;
        o.pools.push(pool(F, f, box(F, f.hx, f.hz), base, [2, R, gap, 1], null, 0.35, 2, f.lamp ?? 2));
        for (let i = 0; i < n; i++) { const v = (i + 0.5 - n / 2) * gap, q = i % 2 ? 1 : -1; o.jets.push(jet(F, f, q * R, v, base, { to: [-q * R, v], h: 2.7, r: 0.065, prog: 3, i: i * 0.55, lamp: f.lamp ?? 2 })); }
    },
    // A swimming pool: only the surface moves.
    pool(f, F, o) { o.pools.push(pool(F, f, box(F, f.hx, f.hz), f.basin ?? 0.12, null, null, 1.3, 1, 3)); },
    // A flight of five wide steps into a basin with a row of springs.
    steps(f, F, o) {
        const N = 5, rise = 0.42, base = f.basin ?? 0.36, deep = 1.15, z = i => -f.hz + i * deep, y = i => base + (N - i) * rise, front = z(N);
        for (let i = 0; i < N; i++) {
            o.pools.push(pool(F, f, box(F, f.hx - 0.3, deep / 2, z(i) + deep / 2), y(i), i ? [4, z(i) + 0.16, 0, 1] : null, null, 0.1, 2, 1));
            o.sheets.push({ line: [F.at(-f.hx + 0.3, z(i + 1)), F.at(f.hx - 0.3, z(i + 1))], y0: f.y + y(i), y1: f.y + (i + 1 < N ? y(i + 1) : base), out: 0.5, dir: F.dir(0, 1), thin: 0.05 });
        }
        o.pools.push(pool(F, f, box(F, f.hx, (f.hz - front) / 2, (f.hz + front) / 2), base, [4, front + 0.3, 0, 1], [2, 0, 2.1, 0], 0.45, 2, 1));
        const n = Math.round(f.hx * 2 / 2.2); for (let i = 0; i < n; i++) o.jets.push(jet(F, f, (i + 0.5 - n / 2) * 2.2, (front + f.hz) / 2 + 0.4, base, { h: 2.6, r: 0.07, prog: 2, i: Math.abs(i + 0.5 - n / 2) * 0.8, lamp: 1 }));
    },
    // ---- the first city (cbd/pieces.js holds their stone)
    fountain(f, F, o) { DESIGN.tiered({ ...f, r: 5.8 }, F, o); },
    sphere(f, F, o) {
        o.pools.push(pool(F, f, circle(F, 3.08), 0.33, [1, 1.62, 10, 1], null, 0.3, 0, 1));
        for (let i = 0; i < 10; i++) { const a = i * TAU / 10; o.jets.push(jet(F, f, ...polar(2.85, a), 0.33, { to: polar(1.62, a), h: 1.15, r: 0.035, prog: 2, i: a })); }
    },
    jet(f, F, o) {
        const base = f.basin ?? 0.1, h = f.h || 3.4; o.jets.push(jet(F, f, 0, 0, base + 0.1, { h, land: base, r: 0.12, prog: 1, i: f.x }));
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; o.jets.push(jet(F, f, ...polar(0.14, a), base + 0.1, { to: polar(1.5, a), h: h * 0.62, land: base, r: 0.05, prog: 1, i: a + f.x })); }
    },
    basin(f, F, o) {
        const base = f.basin ?? 0.13;
        if (f.r) {
            const n = Math.max(6, Math.round(f.r * 3)); o.pools.push(pool(F, f, circle(F, f.r - 0.1), base, [1, f.r * 0.3, n, 1], [1, 0, 1, 1], 0.25, 0, 1));
            for (let i = 0; i < n; i++) { const a = i * TAU / n; o.jets.push(jet(F, f, ...polar(f.r * 0.8, a), base, { to: polar(f.r * 0.3, a), h: Math.min(1.3, f.r * 0.5), r: 0.035, prog: 2, i: a })); }
            o.jets.push(jet(F, f, 0, 0, base, { h: Math.min(2.4, f.r), r: 0.07, prog: 1 })); return;
        }
        const long = f.hx >= f.hz, L = long ? f.hx : f.hz, W = long ? f.hz : f.hx, P = (a, b) => long ? [a, b] : [b, a], gap = L * 0.4;
        o.pools.push(pool(F, f, box(F, f.hx, f.hz), base, [2, 0, gap, 1], null, 0.25, 0, 1, long ? Math.PI / 2 : 0));
        for (let k = -2; k <= 2; k++) { const h = 0.9 + 0.35 * (2 - Math.abs(k)); o.jets.push(jet(F, f, ...P(k * gap, 0), base, { h, r: 0.055, prog: 1, i: k })); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.jets.push(jet(F, f, ...P(k * gap, 0), base, { to: P(k * gap + a * 0.42, b * Math.min(0.42, W * 0.4)), h: h * 0.62, r: 0.03, prog: 1, i: k + a })); }
    },
    // Open water with a given outline [x, z].
    pond(f, F, o) { o.pools.push(pool(F, f, f.ring, f.basin ?? 0, f.a || null, f.b || null, f.depth ?? 0.9, f.bed ?? 2, f.lamp ?? 1)); },
    parts(f, F, o) { for (const k of ['pools', 'sheets', 'jets']) for (const p of f[k] || []) o[k].push(p); }
};
export { jet as throwJet, frame as frameOf, pool as poolOf };
export function design(f) {
    const o = { id: f.id || f.kind, x: f.x, z: f.z, y: f.y, pools: [], sheets: [], jets: [], near: f.near || 125 };
    DESIGN[f.kind](f, frame(f), o);
    return o;
}

// ---- a small texture that tiles: slope x, slope z, height, foam cells.
// Rows of the noise in plain functions: a loop inside a generator stays slow.
function wave(acc, sin, size, from, to, x, z, p, w) {
    const q = size >> 2, m = size - 1;
    for (let j = from, o = from * size; j < to; j++) for (let i = 0; i < size; i++, o++) { const f = x * i + z * j + p, s = sin[f & m] * w, c = sin[f + q & m] * w; acc[0][o] += x * c; acc[1][o] += z * c; acc[2][o] += s; }
}
function cells(px, P, n, size, from, to) {
    for (let j = from; j < to; j++) for (let i = 0; i < size; i++) {
        let a = 1e9, b = 1e9; const ci = Math.floor(i / size * n), cj = Math.floor(j / size * n);
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const w = P[(cj + v + n) % n * n + (ci + u + n) % n]; let dx = Math.abs(w[0] - i), dz = Math.abs(w[1] - j); if (dx > size / 2) dx = size - dx; if (dz > size / 2) dz = size - dz; const d = dx * dx + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        px[(j * size + i) * 4 + 3] = Math.max(0, 255 - (Math.sqrt(b) - Math.sqrt(a)) / size * n * 330);
    }
}
export function* noisePixels(size = 128) {
    let seed = 991; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const px = new Uint8Array(size * size * 4), sin = Float32Array.from({ length: size }, (_, i) => Math.sin(i / size * TAU)), acc = [0, 1, 2].map(() => new Float32Array(size * size));
    for (let k = 0; k < 26; k++) {
        const a = rnd() * TAU, l = 2.2 * Math.pow(8, Math.pow(rnd(), 1.1)), x = Math.round(l * Math.cos(a)), z = Math.round(l * Math.sin(a)), r = Math.hypot(x, z), p = Math.floor(rnd() * size);
        if (r < 1.5) continue;
        const w = Math.pow(r, -1.3);
        for (let j = 0; j < size; j += 32) { wave(acc, sin, size, j, j + 32, x, z, p, w); yield; }
    }
    for (let c = 0; c < 3; c++) { yield; let s = 0; for (const v of acc[c]) s += v * v; const f = 127 / (3 * Math.sqrt(s / (size * size))); for (let i = 0; i < size * size; i++) px[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + acc[c][i] * f)); }
    const n = 9, P = Array.from({ length: n * n }, (_, i) => [(i % n + rnd()) / n * size, (Math.floor(i / n) + rnd()) / n * size]);
    for (let j = 0; j < size; j += 8) { yield; cells(px, P, n, size, j, j + 8); }
    return px;
}
function noiseTexture(T, px, size = Math.sqrt(px.length / 4)) {
    const t = new T.DataTexture(px, size, size, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapNearestFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
    return t;
}

// ---- shaders
export const SKY = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime;
uniform sampler2D uNoise;
vec3 skyAt( vec3 r ) {
    vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) );
    float s = max( dot( r, uSunDir ), 0.0 );
    s *= s; s *= s; s *= s;
    c += uSunCol * 0.18 * s;
    s *= s; s *= s; s *= s; s *= s; s *= s;
    return c + uSunCol * 2.2 * s;
}`;
// What water mirrors without a map of its surroundings: the sky over trees and house fronts of uneven height.
const STREET = `vec3 mirror( vec3 at, vec3 ray ) {
    ray.y = abs( ray.y );
    float a = atan( ray.z, ray.x ) * 0.159155, up = ray.y / max( length( ray.xz ), 0.05 );
    vec4 n = texture2D( uNoise, vec2( floor( a * 26.0 ) / 26.0 + 0.013, 0.37 ) ), m = texture2D( uNoise, vec2( a * 5.0, 0.71 ) );
    vec3 wall = uHorizon * 0.24 + ( uSky * 0.55 + uSunCol * 0.12 ) * mix( vec3( 0.55, 0.47, 0.40 ), vec3( 0.42, 0.50, 0.54 ), n.x ), tree = ( uSky * 0.6 + uSunCol * 0.22 ) * vec3( 0.16, 0.26, 0.10 );
    wall += vec3( 1.0, 0.76, 0.47 ) * uNight * 0.55 * step( 0.62, fract( sin( dot( floor( vec2( a * 190.0, up * 26.0 ) ), vec2( 12.99, 78.23 ) ) ) * 437.58 ) );
    vec3 c = mix( wall, skyAt( ray ), smoothstep( 0.0, 0.05, up - 0.34 - 0.75 * n.z ) );
    return mix( tree, c, smoothstep( 0.0, 0.06, up - 0.04 - 0.22 * m.z ) );
}`;
// Lamps under the water: 1 warm white, 2 sea green to blue, 3 pool blue, 4 the colours of the show.
const LAMP = `
vec3 lampOf( float g, float i, float e ) {
    if ( g < 1.5 ) return vec3( 1.0, 0.78, 0.50 );
    if ( g < 2.5 ) return mix( vec3( 0.20, 0.85, 0.80 ), vec3( 0.25, 0.50, 1.0 ), 0.5 + 0.5 * sin( e * 0.35 + i ) );
    if ( g < 3.5 ) return vec3( 0.25, 0.78, 0.95 );
    float s = mod( e, ${SHOW}.0 ) / ${SHOW}.0;
    vec3 c = 0.55 + 0.45 * cos( 6.2831853 * ( vec3( 0.95, 0.30, 0.55 ) + s * 1.0 + 0.10 * sin( i + e * 0.25 ) ) );
    return mix( c, vec3( 1.0, 0.88, 0.70 ), 0.25 );
}`;
const WATER_VERT = `
attribute vec4 aLocal, aA, aB, aLook;
varying vec3 vWorld;
varying vec4 vLocal, vA, vB, vLook;
#include <common>
#include <fog_pars_vertex>
void main() {
    vWorld = position; vLocal = aLocal; vA = aA; vB = aB; vLook = aLook;
    vec4 mvPosition = viewMatrix * vec4( position, 1.0 );
    gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const waterFrag = mirror => `
varying vec3 vWorld;
varying vec4 vLocal, vA, vB, vLook;
#include <common>
#include <fog_pars_fragment>
${SKY}
${LAMP}
${mirror}
// Rings that run out from where water lands, and the foam there. xy: slope, z: foam, w: light of the lamp.
vec4 landing( vec4 A, vec2 q, float px ) {
    if ( A.x < 0.5 ) return vec4( 0.0 );
    vec2 d;
    if ( A.x < 1.5 ) {
        float r = max( length( q ), 0.001 );
        if ( A.z < 0.5 ) d = q / r * ( r - A.y );
        else { float s = 6.2831853 / A.z, a = atan( q.y, q.x ), b = ( fract( a / s + 0.5 ) - 0.5 ) * s, k = a - b; vec2 e = r * vec2( cos( b ), sin( b ) ) - vec2( A.y, 0.0 ); d = vec2( e.x * cos( k ) - e.y * sin( k ), e.x * sin( k ) + e.y * cos( k ) ); }
    } else if ( A.x < 2.5 ) d = vec2( ( abs( q.x ) - A.y ) * ( q.x < 0.0 ? -1.0 : 1.0 ), ( fract( q.y / A.z + 0.5 ) - 0.5 ) * A.z );
    else if ( A.x < 3.5 ) { float r = length( q * vec2( 1.0, A.z ) ), n = min( floor( r / A.y + 0.5 ), 3.0 ); d = q / max( length( q ), 0.001 ) * ( r - n * A.y ) * 0.6; }
    else d = vec2( 0.0, q.y - A.y );
    float l = length( d ) + 0.001, big = A.x > 2.5 && A.x < 3.5 ? 0.30 : 1.0, e = exp( - l * 1.25 * big ) * A.w;
    float w = l * 9.0 * big - uTime * 9.5 * mix( 0.6, 1.0, big );
    return vec4( d / l * ( cos( w ) + 0.5 * cos( w * 1.73 + 1.0 ) ) * e * 0.42 * ( 1.0 - smoothstep( 0.10, 0.36, px * big ) ), exp( - l * l * 3.2 * big * big ) * A.w, exp( - l * 0.55 * big ) * A.w );
}
void main() {
    vec3 V = cameraPosition - vWorld;
    float dist = length( V );
    V /= max( dist, 0.01 );
    vec3 light = uSky + uSunCol * ( 0.30 + 0.70 * max( uSunDir.y, 0.0 ) ), c;
    if ( vLook.x < 0.0 ) {
        // A falling sheet: vLocal = (metres along the lip, seconds since the lip, seconds to the foot, thinness).
        float fall = clamp( vLocal.y / vLocal.z, 0.0, 1.0 ), e = uTime - vLocal.y;
        float a = texture2D( uNoise, vec2( vLocal.x * 0.21, e * 0.55 ) ).b, b = texture2D( uNoise, vec2( vLocal.x * 0.83 + 0.37, e * 1.25 ) ).b, n = 0.55 * a + 0.45 * b;
        // Below the lip a thin sheet parts into strands that run down to the foot, and those into drops.
        if ( vLocal.w > 0.06 ) {
            float strand = 0.70 * texture2D( uNoise, vec2( vLocal.x * 1.55 + 0.11, e * 0.21 ) ).b + 0.30 * b;
            if ( strand < ( 0.18 + vLocal.w * 0.76 ) * smoothstep( 0.02, 0.45, fall ) + 0.11 * fall * fall ) discard;
        }
        vec3 N = normalize( vec3( vA.x, 0.25, vA.y ) );
        if ( dot( N, V ) < 0.0 ) N = - N;
        N = normalize( N + 0.5 * ( vec3( vA.y, 0.0, - vA.x ) * ( a - 0.5 ) * 2.0 + vec3( 0.0, b - 0.5, 0.0 ) ) );
        float white = smoothstep( 0.52, 0.86, n + 0.16 * fall ), thread = texture2D( uNoise, vec2( vLocal.x * 2.6, e * 0.42 ) ).b;
        light *= 0.62 + 0.38 * max( dot( N, uSunDir ), 0.0 );
        vec3 glass = mix( vec3( 0.13, 0.25, 0.28 ) * light, skyAt( reflect( - V, N ) ), 0.16 );
        c = mix( glass, vec3( 0.80, 0.90, 0.93 ) * light * ( 0.42 + 0.65 * b ), clamp( 0.10 + 0.66 * white + 1.05 * ( thread - 0.5 ), 0.0, 1.0 ) );
        c += lampOf( vLook.z, 0.0, uTime ) * uNight * ( 0.30 + 0.75 * white ) * ( 0.65 + 0.35 * fall );
    } else {
        vec2 q = vLocal.xy, w = vWorld.xz;
        float px = length( fwidth( w ) );
        vec4 A = vec4( 0.0 ), B = vec4( 0.0 );
        for ( int i = 0; i < 2; i++ ) { B = A; A = landing( i == 0 ? vB : vA, q, px ); }
        vec2 drift = vec2( 0.021, 0.013 ) * uTime, flow = vLook.w * vec2( vLocal.w, vLocal.z ) * uTime * 0.35;
        vec4 n1 = texture2D( uNoise, w * 0.23 + drift - flow * 0.23 ), n2 = texture2D( uNoise, w.yx * 0.61 - drift * 2.1 - flow.yx * 0.61 );
        vec2 s = A.xy + B.xy;
        s = vec2( s.x * vLocal.z + s.y * vLocal.w, - s.x * vLocal.w + s.y * vLocal.z );
        s += ( n1.xy - 0.5 ) * 0.20 + ( n2.xy - 0.5 ) * 0.17;
        vec3 N = normalize( vec3( - s.x, 1.0, - s.y ) );
        float g = 1.0 - max( dot( N, V ), 0.0 ), g2 = g * g, fres = 0.025 + 0.975 * g2 * g2 * g;
        // The bed, seen through the moving surface: stone slabs or mosaic, with a net of light on it.
        vec3 rd = refract( - V, N, 0.752 );
        vec2 at = w + rd.xz / max( - rd.y, 0.35 ) * vLook.x;
        float bed = vLook.y, size = bed > 0.5 && bed < 1.5 ? 0.34 : 0.8;
        vec2 t = at / size, f = abs( fract( t ) - 0.5 );
        float tone = fract( sin( dot( floor( t ), vec2( 12.99, 78.23 ) ) ) * 437.58 ), joint = smoothstep( 0.44, 0.48, max( f.x, f.y ) ) * ( 1.0 - smoothstep( 0.10, 0.45, px / size ) );
        vec3 stone = bed < 0.5 ? vec3( 0.52, 0.49, 0.42 ) : bed < 1.5 ? mix( vec3( 0.16, 0.50, 0.56 ), vec3( 0.36, 0.72, 0.74 ), tone ) : bed < 2.5 ? vec3( 0.17, 0.25, 0.27 ) : mix( vec3( 0.13, 0.13, 0.08 ), vec3( 0.30, 0.27, 0.17 ), texture2D( uNoise, at * 0.31 ).b );
        if ( bed > 2.5 ) { joint = 0.0; tone = texture2D( uNoise, at * 1.7 ).b; }
        stone *= ( 0.86 + 0.28 * mix( 0.5, tone, 1.0 - smoothstep( 0.2, 0.8, px / size ) ) ) * ( 1.0 - 0.35 * joint );
        float net = 0.3;
        if ( vLook.x < 1.2 ) net = texture2D( uNoise, at * 0.42 + drift * 1.7 ).a * texture2D( uNoise, at.yx * 0.37 - drift * 1.3 ).a;
        vec3 through = exp( - vec3( 1.05, 0.30, 0.22 ) * vLook.x * 1.15 );
        vec3 lamp = lampOf( vLook.z, 0.0, uTime ), below = stone * ( uSky * 0.85 + uSunCol * max( uSunDir.y, 0.0 ) * ( 0.55 + 1.5 * net ) );
        below += stone * lamp * uNight * ( 0.55 + 1.6 * ( A.w + B.w ) );
        below = below * through + ( bed > 2.5 ? vec3( 0.030, 0.062, 0.040 ) : vec3( 0.03, 0.12, 0.13 ) ) * light * ( 1.0 - through.g );
        vec3 ray = reflect( - V, N );
        c = mix( below, fres > 0.055 ? mirror( vWorld, ray ) : skyAt( abs( ray ) ), fres );       // looking down into it: hardly a reflection
        // Foam: thick where water lands, then torn to cells that drift away.
        float cells = 0.5 * n1.a + 0.5 * n2.a, foam = clamp( A.z + B.z, 0.0, 1.0 ), torn = clamp( ( A.w + B.w ) * 0.45, 0.0, 1.0 );
        if ( vA.x > 2.5 && vA.x < 3.5 ) foam *= smoothstep( 0.40, 0.78, 0.55 * n1.b + 0.45 * cells ) * 0.95;       // the wide rings of the lake: lace, not a band
        foam = max( smoothstep( 0.30, 0.95, foam * 1.15 + cells * 0.35 - 0.12 ), torn * smoothstep( 0.40, 0.85, cells ) * 0.65 );
        c = mix( c, vec3( 0.84, 0.92, 0.94 ) * light + lamp * uNight * 0.8, foam * 0.9 );
    }
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

// Jets. aPart: (kind, a, b, c). Kind 0: ribbon, a = side -1..1, b = 0..1 of the flight; 1 drop, 2 splash,
// 3 veil of mist: a, b = corner, c = number of the drop.
const JET_VERT = `
attribute vec4 aPart, iFrom, iGo, iWay;
uniform vec4 uView;
varying vec4 vPart;
varying vec3 vTone, vWorld;
varying float vAlpha;
#include <common>
#include <fog_pars_vertex>
${SKY}
${LAMP}
${AMP}
const float GRAV = ${G};
float h1( float n ) { return fract( sin( n * 12.9898 ) * 43758.547 ); }
// iFrom: nozzle xyz, up speed. iGo: horizontal speed x z, height of the landing, radius. iWay: program, number, lamp, seed.
vec3 speedAt( float e, out float a ) { a = pressure( iWay.x, iWay.y, e ); float k = sqrt( max( a, 0.0 ) ), s = swing( iWay.x, iWay.y, e ) * iFrom.w; vec2 r = normalize( iGo.xy ); return vec3( iGo.x * k + r.x * s, iFrom.w * k, iGo.y * k + r.y * s ); }
float flight( float vy ) { return ( vy + sqrt( max( vy * vy + 2.0 * GRAV * ( iFrom.y - iGo.z ), 0.0 ) ) ) / GRAV; }
void main() {
    float a, kind = aPart.x, t = uTime, big = clamp( iFrom.w * iFrom.w / 600.0, 0.0, 1.0 );
    vec3 v = speedAt( t, a ), p, along;
    float T = flight( v.y );
    v = speedAt( t - T, a ); T = flight( v.y );
    vPart = aPart; vAlpha = 1.0;
    float age;
    vec3 eye = cameraPosition;
    float far = distance( eye, iFrom.xyz );
    if ( kind < 0.5 ) {
        age = aPart.z * T;
        v = speedAt( t - age, a );
        p = iFrom.xyz + v * age; p.y -= 0.5 * GRAV * age * age;
        p.y = max( p.y, iGo.z );
        along = vec3( v.x, v.y - GRAV * age, v.z );
        vec3 look = normalize( eye - p ), side = cross( along + vec3( 0.0001, 0.001, 0.0 ), look );
        side /= max( length( side ), 0.001 );
        float top = clamp( v.y / GRAV, 0.05, 9.0 ), over = max( age - top, 0.0 ) / top;
        float upright = smoothstep( 0.16, 0.05, length( v.xz ) / max( v.y, 0.1 ) );
        float r = iGo.w * ( 0.65 + 1.5 * min( age / top, 1.0 ) * age / top + ( 0.5 + 0.5 * big ) * over );
        r = max( r, far * uView.x );
        p += side * ( r * aPart.y + upright * over * iGo.w * 2.2 * ( h1( iWay.y * 7.0 + iFrom.x ) > 0.5 ? 1.0 : - 1.0 ) );       // an upright jet falls beside its stream
        vPart = vec4( 0.0, aPart.y, ( t - age ) * mix( 2.1, 1.15, big ), aPart.z );
        vAlpha = smoothstep( 0.015, 0.06, a ) * mix( 1.0, 0.55, clamp( over, 0.0, 1.0 ) ) * mix( 1.0, smoothstep( 0.04, 0.40, abs( age / top - 1.0 ) ), upright );
        // A jet that stands upright has no arc to turn over in: near its top it frays and comes apart.
        vPart.w = max( aPart.z, 1.9 * smoothstep( 0.45, 1.05, age / top ) * upright );
    } else {
        float n = aPart.w, life = kind < 1.5 ? T : kind < 2.5 ? 0.42 + 0.35 * big : T, q = t / max( life, 0.05 ) + h1( n + iWay.w ), c = floor( q ), seed = mod( c, 97.0 ) * 1.37 + n * 3.1 + iWay.w, size;
        vec3 rnd = vec3( h1( seed ), h1( seed + 7.1 ), h1( seed + 3.7 ) ) - 0.5;
        age = fract( q ) * life;
        if ( kind > 1.5 && kind < 2.5 ) {       // splash: thrown up from the landing point
            v = speedAt( t - age - T, a );
            float down = sqrt( v.y * v.y + 2.0 * GRAV * ( iFrom.y - iGo.z ) ), up = down * ( 0.20 + 0.16 * rnd.y );
            p = vec3( iFrom.x + v.x * T, iGo.z, iFrom.z + v.z * T ); along = vec3( rnd.x, 0.0, rnd.z ) * down * 0.42; along.y = up - GRAV * age;
            p += vec3( along.x * age, up * age - 0.5 * GRAV * age * age, along.z * age );
            size = 0.018 + 0.035 * sqrt( iGo.w ) + 0.045 * big;
        } else if ( kind < 1.5 ) {              // drops that leave the stream
            v = speedAt( t - age, a ); v += rnd * vec3( 0.13, 0.06, 0.13 ) * iFrom.w;
            p = iFrom.xyz + v * age; p.y -= 0.5 * GRAV * age * age; along = vec3( v.x, v.y - GRAV * age, v.z );
            size = ( 0.014 + 0.04 * sqrt( iGo.w ) + 0.055 * big ) * ( 0.7 + rnd.y );
        } else {                                // veil: large and faint, only of the tall jets
            float top = v.y / GRAV; age = top * ( 0.75 + 0.9 * fract( q ) ); v = speedAt( t - age, a );
            p = iFrom.xyz + v * age; p.y -= 0.5 * GRAV * age * age; p.xz += rnd.xz * 3.0 * big * age; along = vec3( 0.0, 1.0, 0.0 );
            size = big > 0.12 && h1( iFrom.x + iFrom.z ) > 0.6 ? ( 1.0 + 3.8 * big ) * ( 0.6 + 0.7 * fract( q ) ) : 0.0;       // every other jet
            vAlpha = ( 0.30 - 0.16 * uNight ) * sin( 3.14159 * fract( q ) );
        }
        if ( a < 0.05 || p.y < iGo.z || kind < 2.5 && far > uView.y ) size = 0.0;
        vec3 look = normalize( eye - p ), side = cross( along + vec3( 0.0001, 0.001, 0.0 ), look );
        side /= max( length( side ), 0.001 );
        vec3 up = normalize( cross( look, side ) );
        float speed = length( along - look * dot( along, look ) );
        size = size > 0.0 ? max( size, far * uView.x * 0.8 ) : 0.0;
        p += side * size * aPart.y + up * aPart.z * ( size + ( kind < 2.5 ? speed * 0.011 : 0.0 ) );
        vPart = vec4( kind, aPart.y, aPart.z, 0.0 );
    }
    vWorld = p;
    vec3 V = normalize( eye - p );
    float through = pow( max( dot( - V, uSunDir ), 0.0 ), 5.0 );
    vTone = vec3( 0.84, 0.94, 0.97 ) * ( uSky * 0.95 + uSunCol * ( 0.40 + 0.50 * through ) );
    float h = max( p.y - iFrom.y, 0.0 );
    vTone += lampOf( iWay.z, iWay.y, t ) * uNight * ( 0.35 + 1.25 / ( 1.0 + h * mix( 0.45, 0.035, big ) ) );
    vec4 mvPosition = viewMatrix * vec4( p, 1.0 );
    gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const JET_FRAG = `
varying vec4 vPart;
varying vec3 vTone, vWorld;
varying float vAlpha;
uniform sampler2D uNoise;
#include <common>
#include <fog_pars_fragment>
void main() {
    float a;
    vec3 tint = vec3( 1.0 );
    if ( vPart.x < 0.5 ) {
        // The pattern belongs to the parcels: it is a function of the time each of them left the nozzle.
        float x = vPart.y, age = vPart.w, d = 1.0 - x * x;
        vec4 grain = texture2D( uNoise, vec2( x * 0.26 + 0.31, vPart.z ) );
        float n = 0.72 * grain.b + 0.28 * grain.a;
        float torn = smoothstep( 0.12, 0.85, age ), frayed = max( age - 0.95, 0.0 );
        a = smoothstep( 0.0, 0.55, d - torn * 0.9 * ( 0.75 - n ) ) * mix( 0.94, smoothstep( 0.34, 0.56, n + 0.10 * d - 0.16 * frayed ), torn ) * ( 1.0 - 0.45 * min( frayed, 1.0 ) );
        // Clear water between bright threads: the stream reads against a white sky as well as against a dark wall.
        float bright = smoothstep( 0.40, 0.68, n + 0.16 * x );
        tint = mix( vec3( 0.17, 0.33, 0.42 ), vec3( 1.25 ), bright );
        a *= mix( 0.78, 1.0, bright );
    } else {
        float d = 1.0 - dot( vPart.yz, vPart.yz );
        if ( d <= 0.0 ) discard;
        a = smoothstep( 0.0, 0.6, d ) * 0.85;
        if ( vPart.x > 2.5 ) { a = texture2D( uNoise, vWorld.xy * 0.045 + vWorld.zz * 0.031 ).b; a = d * d * d * ( 0.25 + 0.9 * a ); }       // mist, without an edge
    }
    a *= vAlpha;
    if ( a < ( vPart.x > 2.5 ? 0.004 : 0.03 ) ) discard;
    gl_FragColor = vec4( vTone * tint, a );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
}`;

// shared: the light uniforms of the city (uSunDir, uSunCol, uSky, uGround, uHorizon, uZenith, uNight).
// kept: an object of the caller in which materials and clock outlive a disposal (their programs are small,
// linking them again is the hitch of a return). mirror: { uniforms, glsl } with vec3 mirror( vec3 at, vec3 ray ) for what the surfaces reflect.
// The slow half, in slices (or on another thread): the noise of the ripples, the pools and falling sheets as plain arrays.
export function* prepare(features, low = false) {
    const noise = yield* noisePixels(), list = features.map(design), pos = [], local = [], A = [], B = [], look = [], index = [];
    const vertex = (x, y, z, l, a, b, k) => { pos.push(x, y, z); local.push(...l); A.push(...a); B.push(...b); look.push(...k); return pos.length / 3 - 1; };
    for (const f of list) {
        for (const p of f.pools) {
            const c = Math.cos(p.ry), s = Math.sin(p.ry), put = ([x, z]) => { const dx = x - p.x, dz = z - p.z; return vertex(x, p.y, z, [dx * c - dz * s, dx * s + dz * c, c, s], p.a, p.b, [p.depth, p.bed, p.lamp, p.flow || 0]); };
            const mid = put([p.ring.reduce((v, q) => v + q[0], 0) / p.ring.length, p.ring.reduce((v, q) => v + q[1], 0) / p.ring.length]), e = p.ring.map(put), up = area(p.ring) < 0;
            for (let i = 0; i < e.length; i++) { const q = e[(i + 1) % e.length]; up ? index.push(mid, e[i], q) : index.push(mid, q, e[i]); }
        }
        for (const s of f.sheets) {
            const n = s.closed ? s.line.length : s.line.length - 1, T0 = Math.sqrt(2 * Math.max(0.01, s.y0 - s.y1) / G), rows = low ? 4 : STEPS;
            let run = 0; const row = [];
            for (let i = 0; i <= n; i++) {
                const p = s.line[i % s.line.length], q = s.line[(i + 1) % s.line.length], b = s.line[(i + s.line.length - 1) % s.line.length];
                let dx, dz; if (s.dir) [dx, dz] = s.dir; else { const l = Math.hypot(p[0] - s.centre[0], p[1] - s.centre[1]) || 1; dx = (p[0] - s.centre[0]) / l; dz = (p[1] - s.centre[1]) / l; }
                if (i) run += Math.hypot(p[0] - b[0], p[1] - b[1]); void q;
                const col = [];
                for (let k = -1; k <= rows; k++) { const t = Math.max(0, k) / rows * T0, o = k < 0 ? -0.18 : s.out * t; col.push(vertex(p[0] + dx * o, k < 0 ? s.y0 + 0.012 : s.y0 + 0.02 - 0.5 * G * t * t, p[1] + dz * o, [run, k < 0 ? -0.18 / s.out : t, T0, s.thin ?? 0.2], [dx, dz, 0, 0], [0, 0, 0, 0], [-1, 0, s.lamp ?? 1, 0])); }
                row.push(col);
            }
            yield;
            for (let i = 0; i < n; i++) for (let k = 0; k <= rows; k++) { const a = row[i][k], b = row[i + 1][k]; index.push(a, b, b + 1, a, b + 1, a + 1); }
        }
        yield;
    }
    return { noise, index: new Uint32Array(index), ...Object.fromEntries(Object.entries({ pos, local, A, B, look }).map(([k, v]) => [k, new Float32Array(v)])) };
}
export function createFountains(T, { shared, features, data, low = false, name = '', mirror = null, order = 0, kept = {} }) {
    const list = features.map(design), { pos, local, A, B, look, index } = data, time = kept.time ||= { value: 0 }, texture = noiseTexture(T, data.noise);
    const every = new T.Sphere(new T.Vector3(list[0]?.x || 0, 0, list[0]?.z || 0), 6000), uniforms = () => ({ ...T.UniformsUtils.clone(T.UniformsLib.fog), ...pick(shared), uTime: time, uNoise: { value: texture } });
    const surface = new T.BufferGeometry();
    for (const [n, a, w] of [['position', pos, 3], ['aLocal', local, 4], ['aA', A, 4], ['aB', B, 4], ['aLook', look, 4]]) surface.setAttribute(n, new T.BufferAttribute(a, w));
    surface.setIndex(new T.BufferAttribute(index, 1)); surface.boundingSphere = every;
    const wet = new T.Mesh(surface, kept.water ||= new T.ShaderMaterial({ name: `W2 water ${name}`, uniforms: { ...uniforms(), ...(mirror ? mirror.uniforms : {}) }, vertexShader: WATER_VERT, fragmentShader: waterFrag(mirror ? mirror.glsl : STREET), fog: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    // The template of a jet: ribbon, drops, splashes, two veils.
    const part = [], tri = [], seg = low ? 9 : 13, drops = low ? 5 : 9, spray = low ? 2 : 4, veils = low ? 0 : 1;
    for (let i = 0; i <= seg; i++) { const s = i / seg; part.push(0, -1, s, 0, 0, 1, s, 0); if (i) { const k = 2 * i; tri.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }
    const quads = (kind, n) => { for (let i = 0; i < n; i++) { const k = part.length / 4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) part.push(kind, a, b, i + kind * 40); tri.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
    quads(3, veils); quads(1, drops); quads(2, spray);
    const all = Math.max(1, list.reduce((n, f) => n + f.jets.length, 0)), g = new T.InstancedBufferGeometry(), slots = {};
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(part.length / 4 * 3), 3));
    g.setAttribute('aPart', new T.BufferAttribute(new Float32Array(part), 4));
    g.setIndex(tri);
    for (const n of ['iFrom', 'iGo', 'iWay']) g.setAttribute(n, slots[n] = new T.InstancedBufferAttribute(new Float32Array(all * 4), 4).setUsage(T.DynamicDrawUsage));
    g.instanceCount = 0; g.boundingSphere = every;
    const view = kept.view ||= { value: new T.Vector4(0.0011, low ? 90 : 150, 0, 0) };
    const spout = new T.Mesh(g, kept.jets ||= new T.ShaderMaterial({ name: `W2 jets ${name}`, uniforms: { ...uniforms(), uView: view }, vertexShader: JET_VERT, fragmentShader: JET_FRAG, fog: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation }));
    // The jets read the same picture with the plainest filter: they are narrow and many, one behind the other.
    const grain = texture.clone(); grain.anisotropy = 1; grain.needsUpdate = true;
    wet.material.uniforms.uNoise.value = texture; spout.material.uniforms.uNoise.value = grain;
    if (mirror) for (const n in mirror.uniforms) wet.material.uniforms[n].value = mirror.uniforms[n].value;
    // Far jets first: they are drawn behind the near ones.
    let lx = NaN, lz = NaN;
    const order_ = list.map((_, i) => i), stats = { fountains: 0, jets: 0, all, surfaceTriangles: index.length / 3, jetTriangles: tri.length / 3 };
    const sq = i => (list[i].x - lx) ** 2 + (list[i].z - lz) ** 2, byFar = (a, b) => sq(b) - sq(a);
    function update(x, z, force = false) {
        if (!force && (x - lx) ** 2 + (z - lz) ** 2 < 64) return;
        lx = x; lz = z;
        order_.sort(byFar);
        const { iFrom, iGo, iWay } = slots; let n = 0, seen = 0;
        for (const i of order_) {
            const f = list[i]; if (!f.jets.length || sq(i) > (low ? f.near * 0.75 : f.near) ** 2) continue;
            seen++;
            for (const j of f.jets) { const k = n++ * 4; iFrom.array[k] = j.x; iFrom.array[k + 1] = j.y; iFrom.array[k + 2] = j.z; iFrom.array[k + 3] = j.up; iGo.array[k] = j.dx; iGo.array[k + 1] = j.dz; iGo.array[k + 2] = j.land; iGo.array[k + 3] = j.r; iWay.array[k] = j.prog; iWay.array[k + 1] = j.i; iWay.array[k + 2] = j.lamp; iWay.array[k + 3] = n * 0.731 % 13; }
        }
        for (const a of [iFrom, iGo, iWay]) { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
        g.instanceCount = n; spout.visible = n > 0; stats.jets = n; stats.fountains = seen;
    }
    for (const [m, n, o] of [[wet, 'water ', order], [spout, 'jets ', order + 20]]) { m.name = 'W2 ' + n + name; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = o; }
    return { meshes: [wet, spout], materials: [wet.material, spout.material], list, stats, time, noise: texture, update, tick(dt) { time.value = (time.value + dt) % WRAP; },
        dispose() { surface.dispose(); g.dispose(); for (const m of [wet.material, spout.material]) m.uniforms.uNoise.value = null; if (mirror) for (const n in mirror.uniforms) wet.material.uniforms[n].value = null; grain.dispose(); texture.dispose(); } };
}
const pick = s => Object.fromEntries(['uSunDir', 'uSunCol', 'uSky', 'uGround', 'uHorizon', 'uZenith', 'uNight'].map(k => [k, s[k]]));
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; } return s; };
