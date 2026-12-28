// T-035-1: the water of the bay city. The canal and the near bay are a sheet over the World 2 sea with its
// own flow, swell and foam; canal and lake mirror the city by walking a small map of it (distance to the
// nearest tower and podium, height, colour) and the five landmarks one by one, so no second picture of the scene is drawn. The show of the
// lake and the cascade are parts for ../fountains.js.
import { CANAL, CASCADE, ENDS, LAKE, EDGE, at, inland, lakeEdge } from './land.js';
import { throwJet, frameOf, poolOf, SKY } from '../fountains.js';

const TAU = Math.PI * 2;
// ---- the lake: five groups of jets on ellipses, inside the ring walk. Heights in metres at full pressure.
export function lakeShow() {
    const f = { id: 'lake', kind: 'parts', x: LAKE.x, z: LAKE.z, y: LAKE.level, ry: 0, near: 760, pools: [], sheets: [], jets: [] }, F = frameOf(f), E = (a, b, q) => [a * Math.cos(q), b * Math.sin(q)];
    f.pools.push(poolOf(F, f, Array.from({ length: 72 }, (_, k) => lakeEdge(k / 72 * TAU, 0.15)), 0, [3, 20.7, 2.07, 0.9], null, 1.5, 2, 4));
    const put = (n, from, to, o, i = q => q) => { for (let k = 0; k < n; k++) { const q = (k + 0.5) / n * TAU; f.jets.push(throwJet(F, f, ...E(...from, q), 0.05, { to: E(...to, q), land: 0, lamp: 4, i: i(q), ...o })); } };
    put(42, [62, 30], [54, 26], { h: 19, r: 0.11, prog: 4 });
    put(26, [41.4, 20], [40.4, 19.5], { h: 34, r: 0.14, prog: 5 });
    put(16, [17, 8.2], [33, 16], { h: 12, r: 0.10, prog: 7 });
    put(24, [73, 35.5], [64.5, 31.2], { h: 4.6, r: 0.07, prog: 2, lamp: 2 }, q => 6 * q);
    for (let k = -5; k <= 5; k++) f.jets.push(throwJet(F, f, k * 5.6, 0, 0.05, { h: 76 - 4.6 * Math.abs(k), land: 0, r: 0.34 - 0.015 * Math.abs(k), prog: 6, i: k, lamp: 4 }));
    return f;
}
// The lake runs out of the quay wall over two shelves into the canal.
export function cascade() {
    const h = CASCADE.half - 0.8, [x, z] = at(0, CANAL.wall), n = inland(0), out = [-n[0], -n[1]], f = { id: 'cascade', kind: 'parts', x, z, y: 0, ry: 0, near: 320, pools: [], sheets: [], jets: [] }, line = d => Array.from({ length: 5 }, (_, k) => at(-h + 2 * h * k / 4, d));
    const shelf = (d0, d1, y) => { const A = line(d0), B = line(d1); f.pools.push({ ring: [...A, ...B.reverse()], y, x, z, ry: 0, a: [4, CANAL.wall - d1 + 0.45, 0, 0.9], b: [0, 0, 0, 0], depth: 0.12, bed: 2, lamp: 2 }); };
    shelf(21.95, 24, 3.06); shelf(19.95, 22, 1.66);
    for (const [d, y0, y1, o] of [[23.92, 4.0, 3.07, 0.9], [21.93, 3.06, 1.67, 0.8], [19.93, 1.66, 0.04, 0.8]]) f.sheets.push({ line: line(d), y0, y1, out: o, dir: out, thin: 0.02, lamp: 2 });
    return f;
}

// ---- the map the water looks into: 4 m cells. r: metres to the nearest tower / 160, g: its height / 480,
// b: metres to the nearest podium / 160, a: palette of the tower.
export const MAP = { x0: 372, z0: 1784, step: 4, nx: 264, nz: 176 };
export function* cityMap(city, names) {
    const { x0, z0, step, nx, nz } = MAP, px = new Uint8Array(nx * nz * 4), B = [...city.buildings.map(b => ({ x: b.x, z: b.z, c: Math.cos(b.ry), s: Math.sin(b.ry), a: b.landmark ? b.id === 'gate' ? 25 : b.r * 0.8 : b.w * 0.42, d: b.landmark ? b.id === 'gate' ? 10 : b.r * 0.8 : b.q * 0.42, u: b.hx, v: b.hz, h: b.h, k: names.indexOf(b.pal) })), ...city.low.map(b => ({ x: b.x, z: b.z, c: Math.cos(b.ry), s: Math.sin(b.ry), a: b.hx, d: b.hz, u: b.hx, v: b.hz, h: b.kind === 'opera' ? 30 : 5, k: 10 }))];
    for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
            const x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step; let t = 1e9, p = 1e9, best = null;
            for (const b of B) {
                const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) > 230 || Math.abs(dz) > 230) continue;
                const u = Math.abs(dx * b.c - dz * b.s), v = Math.abs(dx * b.s + dz * b.c), e = Math.hypot(Math.max(0, u - b.a), Math.max(0, v - b.d)), q = Math.hypot(Math.max(0, u - b.u), Math.max(0, v - b.v));
                if (e < t) { t = e; best = b; } if (q < p) p = q;
            }
            const o = 4 * (j * nx + i); px[o] = Math.min(255, t / 160 * 255); px[o + 1] = best ? Math.min(255, best.h / 480 * 255) : 0; px[o + 2] = Math.min(255, p / 160 * 255); px[o + 3] = best ? best.k : 0;
        }
        if (j % 8 === 7) yield;
    }
    return px;
}
const f = v => Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(4));
// Colour of the moving bands: two slow waves up the tower through sea green, blue, violet and amber.
export const BAND = `vec3 band( float h, float seed ) {
    float a = h * 0.021 - uTime * 0.10 + seed, b = h * 0.008 + uTime * 0.045 + seed * 1.7;
    vec3 c = 0.5 + 0.5 * cos( 6.2831853 * ( vec3( 0.02, 0.36, 0.62 ) + 0.55 * sin( b ) + 0.12 * a ) );
    return mix( c, vec3( 0.25, 0.75, 1.0 ), 0.28 ) * ( 0.42 + 0.58 * smoothstep( -0.2, 0.9, sin( a * 3.1415927 ) ) );
}`;
// The seed of these two goes into the mirror, so that the picture in the water has the colours of the tower above it.
export const BANDED = ['needle', 'lantern'];
// marks: { x, z, r, h, tint, seed } of the landmarks. They are the farthest the water looks and what one looks for
// in it, so a ray meets them exactly, as upright cylinders, whatever the walk over the map found.
export const mirrorOf = (steps, tints, marks) => `
${BAND}
uniform highp sampler2D uCity;
const vec4 MARKS[${marks.length}] = vec4[]( ${marks.map(m => `vec4( ${[m.x, m.z, m.r, m.h].map(f).join(', ')} )`).join(', ')} );
const vec2 MARK2[${marks.length}] = vec2[]( ${marks.map(m => `vec2( ${f(m.tint)}, ${f(m.seed)} )`).join(', ')} );
const vec3 TINTS[${tints.length}] = vec3[]( ${tints.map(c => `vec3( ${c.map(f).join(', ')} )`).join(', ')} );
float hash2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// What a ray from the water sees: a tower, the shops of a podium, or the sky.
vec3 mirror( vec3 at, vec3 r ) {
    r.y = max( r.y, 0.015 );
    vec3 sky = skyAt( r );
    float flat_ = max( length( r.xz ), 0.05 ), t = 0.5;
    vec2 size = vec2( ${f(MAP.nx * MAP.step)}, ${f(MAP.nz * MAP.step)} ), base = ( at.xz - vec2( ${f(MAP.x0)}, ${f(MAP.z0)} ) ) / size, go = r.xz / size;
    vec2 p = base; float seen = 0.0, y = 0.0;      // seen: 1 podium, 2 tower
    vec4 n = vec4( 0.0 );
    for ( int i = 0; i < ${steps}; i++ ) {
        p = base + go * t;
        vec4 c = texelFetch( uCity, ivec2( clamp( p, 0.0, 0.9999 ) * vec2( ${f(MAP.nx)}, ${f(MAP.nz)} ) ), 0 );       // outside the map the edge says: nothing within 160 m
        y = at.y + r.y * t - 4.7;
        float foot = y < 9.0 ? c.b * 160.0 : 199.0, d = min( c.r * 160.0, foot );
        if ( d < 1.6 ) {
            n = texelFetch( uCity, ivec2( p * vec2( ${f(MAP.nx)}, ${f(MAP.nz)} ) ), 0 );
            seen = foot < c.r * 160.0 ? 1.0 : y < n.g * 480.0 ? 2.0 : 0.0;
            if ( seen > 0.5 ) break;
            d = 9.0;
        }
        t += max( d, 1.5 ) / flat_;
    }
    float tone = mod( floor( n.a * 255.0 + 0.5 ), 16.0 ), roof = n.g * 480.0, seed = 0.0, far = 1.0 - smoothstep( 300.0, 720.0, t );
    vec2 dir = r.xz / flat_;
    for ( int i = 0; i < ${marks.length}; i++ ) {
        vec2 to = MARKS[ i ].xy - at.xz;
        float along = dot( to, dir ), s = MARKS[ i ].z, off = to.x * dir.y - to.y * dir.x;
        if ( along < 0.0 || abs( off ) > s ) continue;
        float u = ( along - sqrt( s * s - off * off ) ) / flat_, up = at.y + r.y * u - 4.7, slim = s * ( 1.0 - 0.45 * up / MARKS[ i ].w );
        if ( abs( off ) < slim && up < MARKS[ i ].w && ( seen < 0.5 || u < t - 2.0 / flat_ ) ) { t = u; y = up; seen = 2.0; roof = MARKS[ i ].w; tone = MARK2[ i ].x; seed = MARK2[ i ].y; far = 1.0 - smoothstep( 600.0, 1100.0, u ); }
    }
    // Shaded once, after the search.
    float pod = step( seen, 1.5 ), shopFloor = step( y, 4.8 ), row = floor( y / 3.6 );
    vec3 hit = at + r * t, tint = mix( TINTS[ int( tone ) ], vec3( 0.55, 0.52, 0.46 ), pod );
    float w = hash2( vec2( floor( dot( hit.xz, vec2( 0.31, 0.27 ) ) ), row * ( 1.0 - pod ) ) );
    float windows = mix( mix( 0.24, 0.85 * step( 0.58, w ), exp( - t * 0.006 ) ), ( 0.55 + 0.45 * w ) * mix( 0.35, 1.15, shopFloor ), pod );
    vec3 c2 = tint * ( uSky * 0.80 + uSunCol * 0.36 ) * mix( 0.75, 0.55, pod ) + uHorizon * 0.20 * ( 1.0 - pod ) + vec3( 1.0, 0.76, 0.47 ) * uNight * windows;
    // The moving bands of two landmarks; crown lights of all towers.
    if ( seed > 0.0 ) c2 += uNight * band( hit.y, seed ) * 0.9;
    c2 += uNight * ( 1.0 - pod ) * 1.2 * smoothstep( -9.0, -2.0, y - roof );
    return mix( sky, c2, step( 0.5, seen ) * far );
}`;

// ---- canal and bay
const VERT = `
attribute vec4 aSea;
attribute vec2 aInland;
varying vec4 vSea;
varying vec2 vInland;
varying vec3 vWorld;
#include <common>
#include <fog_pars_vertex>
void main() {
    vWorld = position; vSea = aSea; vInland = aInland;
    vec4 mvPosition = viewMatrix * vec4( position, 1.0 );
    gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
// vSea: (s, d, 0 canal .. 1 bay, opacity).
const frag = mirror => `
varying vec4 vSea;
varying vec2 vInland;
varying vec3 vWorld;
#include <common>
#include <fog_pars_fragment>
${SKY}
${mirror}
void main() {
    vec3 V = cameraPosition - vWorld;
    float dist = length( V ); V /= max( dist, 0.01 );
    vec2 w = vWorld.xz, tide = vec2( - vInland.y, vInland.x ) * uTime * ( 1.0 - vSea.z );
    float px = length( fwidth( w ) );
    // Three scales of waves that cross each other: long swell, chop, ripples. The canal runs with the tide.
    vec4 a = texture2D( uNoise, w * vec2( 0.021, 0.024 ) + vec2( 0.0045, 0.006 ) * uTime - tide * 0.010 ), b = texture2D( uNoise, w.yx * 0.083 + vec2( -0.011, 0.014 ) * uTime - tide.yx * 0.050 ), c = texture2D( uNoise, w * 0.31 + vec2( 0.030, -0.026 ) * uTime - tide * 0.21 );
    float swell = mix( 0.045, 0.10, vSea.z ), fine_ = 1.0 - smoothstep( 0.4, 2.6, px );
    vec2 s = ( a.xy - 0.5 ) * swell * 1.2 + ( b.xy - 0.5 ) * 0.12 + ( c.xy - 0.5 ) * 0.13 * fine_;
    vec3 N = normalize( vec3( - s.x, 1.0, - s.y ) );
    float g = 1.0 - max( dot( N, V ), 0.0 ), g2 = g * g, fres = 0.022 + 0.978 * g2 * g2 * g;
    vec3 light = uSky + uSunCol * ( 0.25 + 0.75 * max( uSunDir.y, 0.0 ) );
    float shore = - vSea.y - ${f(-EDGE.shore)}, deep = vSea.z > 0.5 ? smoothstep( 0.0, 60.0, shore ) : 0.75;
    vec3 body = mix( vec3( 0.085, 0.33, 0.33 ), vec3( 0.010, 0.075, 0.110 ), deep ) * light * ( 0.75 + 0.5 * a.b );
    vec3 r = reflect( - V, N ), seen = vec3( 0.0 );
    r.y = abs( r.y ) + 0.004;
    bool wall = false;
    if ( vSea.z < 0.5 ) {
        // In the canal the quay wall hides what lies low behind it.
        float k = dot( r.xz, vInland ), side = k < 0.0 ? -1.0 : 1.0, t = ( ${f(CANAL.half)} - vSea.y * side ) / max( abs( k ), 0.02 ), y = r.y * t;
        if ( y < ${f(CANAL.low)} || y < 4.7 && y + r.y * 4.0 / max( abs( k ), 0.02 ) < 4.7 ) {
            wall = true;
            float upper = step( ${f(CANAL.low)}, y ), yy = y + upper * r.y * 4.0 / max( abs( k ), 0.02 );
            seen = vec3( 0.46, 0.43, 0.37 ) * light * ( 0.55 + 0.4 * b.b ) + uNight * ( vec3( 1.0, 0.66, 0.34 ) * ( 1.9 * ( 1.0 - smoothstep( 0.0, 0.55, abs( yy - 4.2 ) ) ) + 0.16 * upper ) + vec3( 0.35, 0.75, 1.0 ) * 1.5 * ( 1.0 - smoothstep( 0.0, 0.35, abs( y - 0.64 ) ) ) );
        }
    }
    if ( ! wall ) seen = mirror( vWorld, r );
    vec3 col = mix( body, seen, fres );
    // Glitter of the sun on the small waves.
    float spec = max( dot( normalize( uSunDir + V ), N ), 0.0 );
    col += uSunCol * pow( spec, 420.0 ) * 5.0 * smoothstep( -0.02, 0.05, uSunDir.y );
    // Foam: along the quays, below the cascade, and waves that run up the beach.
    float cells = 0.55 * b.a + 0.45 * c.a, foam = 0.0;
    if ( vSea.z < 0.5 ) {
        foam = ( 1.0 - smoothstep( 0.0, 1.3, ${f(CANAL.half)} - abs( vSea.y ) ) ) * 0.42 * smoothstep( 0.35, 0.8, cells + 0.25 * sin( uTime * 0.9 + vSea.x * 0.2 ) );
        float fall = ( 1.0 - smoothstep( 0.5, 9.0, ${f(CANAL.half)} - vSea.y ) ) * ( 1.0 - smoothstep( ${f(CASCADE.half - 1)}, ${f(CASCADE.half + 3)}, abs( vSea.x ) ) );
        foam = max( foam, smoothstep( 0.35, 0.95, fall * 1.1 + cells * 0.5 - 0.3 ) );
    } else {
        float run = shore + 1.8 * ( a.b - 0.5 ) + 1.2 * sin( vSea.x * 0.05 ), q = fract( run / 9.0 + uTime * 0.085 ), wave = smoothstep( 0.80, 0.97, q ) * ( 1.0 - smoothstep( 0.97, 1.0, q ) );
        foam = max( wave * ( 1.0 - smoothstep( 3.0, 26.0, shore ) ) * smoothstep( 0.25, 0.7, cells ), ( 1.0 - smoothstep( 0.2, 2.4, shore + 0.9 * sin( uTime * 0.53 + vSea.x * 0.08 ) ) ) * smoothstep( 0.2, 0.6, cells ) ) * 0.85;
    }
    col = mix( col, vec3( 0.86, 0.92, 0.93 ) * light + vec3( 0.10, 0.12, 0.15 ) * uNight, foam );
    gl_FragColor = vec4( col, vSea.w );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
export function canalMesh(T, { shared, noise, time, map, mirror, order = -3, kept = {}, shores = false }) {
    const P = [], S = [], I = [], X = [], y = 0.05, add = (x, z, s, d, k, o, n) => { P.push(x, y, z); S.push(s, d, k, o); I.push(n[0], n[1]); return P.length / 3 - 1; };
    const grid = (rows, cols, f) => { const base = P.length / 3; for (let i = 0; i <= rows; i++) for (let k = 0; k < cols; k++) f(i, k); for (let i = 0; i < rows; i++) for (let k = 0; k + 1 < cols; k++) { const a = base + i * cols + k, b = a + cols; X.push(a, a + 1, b + 1, a, b + 1, b); } };
    // The canal, a little beyond its mouths; then the bay from the beach outwards.
    const D = [-20.05, -10, 0, 10, 20.05], s0 = ENDS[0] - 26, s1 = ENDS[1] + 26, n = 128;
    grid(n, D.length, (i, k) => { const s = s0 + (s1 - s0) * i / n, m = Math.max(-575, Math.min(575, s)), a = at(m, D[k]), q = inland(m), o = Math.min(1, (26 - Math.abs(s - m)) / 26); add(a[0] - q[1] * (s - m), a[1] + q[0] * (s - m), s, D[k], 0, Math.max(0, o), q); });
    const R = [0, 6, 14, 26, 44, 74, 120, 190, 290, 420], A = -470, Z = 500, m = 60;
    if (!shores) grid(m, R.length, (i, k) => {      // shores: the sea is that of ../coast/ocean.js
        const s = A + (Z - A) * i / m, a = at(s, -109), to = [900 + (s - 15) * 1.75, 3060], l = Math.hypot(to[0] - a[0], to[1] - a[1]), t = R[k] / l, side = Math.min(1, Math.min(s - A, Z - s) / 150), far = k > 6 ? (R[9] - R[k]) / (R[9] - R[6]) : 1;
        add(a[0] + (to[0] - a[0]) * t, a[1] + (to[1] - a[1]) * t, s, -109 - R[k], 1, Math.max(0, Math.min(side, far)), inland(s));
    });
    // Two meshes: the sheet itself hides the sea below it (drawn first, it saves drawing that); its rim, where it fades
    // into the open sea, is drawn after the sea.
    const body = [], rim = [], A3 = { position: new T.BufferAttribute(new Float32Array(P), 3), aSea: new T.BufferAttribute(new Float32Array(S), 4), aInland: new T.BufferAttribute(new Float32Array(I), 2) };
    for (let i = 0; i < X.length; i += 3) (Math.min(S[X[i] * 4 + 3], S[X[i + 1] * 4 + 3], S[X[i + 2] * 4 + 3]) < 1 ? rim : body).push(X[i], X[i + 1], X[i + 2]);
    const material = kept.canal ||= new T.ShaderMaterial({ name: 'W2 bay canal', uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...shared, uTime: time, uNoise: { value: noise }, uCity: { value: map } }, vertexShader: VERT, fragmentShader: frag(mirror), fog: true, transparent: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 });
    material.uniforms.uNoise.value = noise; material.uniforms.uCity.value = map;
    const mesh = (index, name, z) => {
        const g = new T.BufferGeometry(); for (const k in A3) g.setAttribute(k, A3[k]);
        g.setIndex(index); g.computeBoundingSphere();
        const m = new T.Mesh(g, material); m.name = 'W2 bay ' + name; m.matrixAutoUpdate = false; m.renderOrder = z;
        return m;
    };
    return { material, meshes: [mesh(body, 'canal', order), mesh(rim, 'bay rim', 0.5)] };
}
