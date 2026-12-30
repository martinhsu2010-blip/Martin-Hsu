// T-057 stage C: how the halls look: polished marble with inlay, gilding that shows the room, carving from the sheet of relief.js, silk, wood,
// crystal, flames. The programs are the same for all rooms; what a face is comes with its vertices (ornament.js), the light of day and lamps too.
// By day the light is that of the sky outside; where the sun reaches a window it lies on the floor in the shape of that window.
import { FIELDS } from './relief.js';

export const WINDOWS = 32;
const RECTS = Object.values(FIELDS).map(f => `vec4( ${f.map(v => (v / 4).toFixed(5)).join(', ')} )`), KINDS = Object.keys(FIELDS).length, field = n => Object.keys(FIELDS).indexOf(n);
const VERT = `
attribute vec4 aMat;
varying vec3 vP, vN;
varying vec4 vC;
varying vec2 vUv;
flat varying vec3 vK;
varying float vLamp;
void main() {
    vP = position; vN = normal; vC = color; vUv = uv; vK = aMat.xyz; vLamp = aMat.w / 255.0;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4( position, 1.0 );
}`;
// What a face is made of: kind by kind.
const KIND = {
    0: `{ gloss = vK.y / 255.0 * 0.10; soft = 0.55; \n#ifndef FLAT\n        c *= 0.975 + 0.05 * noise( vP.xz * 0.21 + vP.y * 0.17 ).r;\n#endif\n    }`,
    1: `{ metal = 1.0; soft = vK.y / 255.0; c *= 0.92 + 0.14 * noise( vP.xz * 0.9 + vP.yy * 0.7 ).r; }`,
    2: `{ float a; c = floorAt( int( vK.y + 0.5 ), vUv, a, bump ); gloss = 0.085 * a; soft = 0.06; mirror = a; soft = vK.y > 3.5 ? 0.42 : 0.10; }`,
    3: `{ vec3 d = vK.y > 1.5 ? c * 0.42 : c * vec3( 0.58, 0.46, 0.34 ); c = veins( vec2( vUv.x + vP.z * 0.3, vUv.y ) * ( vK.y > 1.5 ? 2.4 : 1.6 ), c, d, vK.y > 0.5 ? 0.75 : 0.18 ); gloss = 0.07; soft = 0.12; }`,
    4: `{ vec4 t = carving( ${field('damask')}, vUv * ( vK.y > 0.5 ? 5.0 : 2.8 ) ); float k = smoothstep( -0.15, 0.15, t.w ); if ( vK.y > 0.5 ) { c = mix( c * 0.88, c * 1.16, k ); gloss = 0.03; soft = 0.75; } else c = mix( c, c * 1.35 + 0.004, k * 0.55 ); sheen = vK.y > 0.5 ? 0.25 : 0.8; }`,
    5: `{ float n = noise( vec2( vUv.x * 2.2, vUv.y * 0.22 ) + vK.z * 0.13 ).r, h = noise( vec2( vUv.x * 9.0, vUv.y * 0.6 ) ).g; c *= 0.62 + 0.55 * n + 0.28 * h; gloss = 0.03; soft = 0.6; }`,
    6: `{ glow = c * ( 1.35 + 0.18 * sin( uTime * 9.0 + vP.x * 13.0 + vP.z * 7.0 ) ) * 2.1; c = vec3( 0.0 ); }`,
    7: `{ vec3 r = refract( - V, N, 0.72 ), a = around( vP, reflect( - V, N ), 0.05 ), b = around( vP, dot( r, r ) < 0.1 ? - V : r, 0.02 ); float s = hash( floor( vP.xz * 41.0 ) + floor( N.xz * 5.0 ) ); glow = ( a * 0.55 + b * 0.75 ) * mix( vec3( 1.0 ), 0.75 + 0.5 * vec3( s, fract( s * 7.0 ), fract( s * 13.0 ) ), 0.35 ) + uLampC * 1.6 * smoothstep( 0.86, 1.0, fract( s * 5.0 + dot( V.xz, vec2( 6.0, 9.0 ) ) ) ); c = vec3( 0.0 ); }`,
    8: `{ int id = int( vK.y + 0.5 ); vec4 t = carving( id, vUv ); float w = fwidth( t.w ) * 0.6; if ( t.w < - w * 0.2 ) discard; vec3 G = N; N = tilt( N, vP, vUv, t.xy * ( vK.z > 1.5 ? 1.15 : 1.35 ) ); metal = vK.z > 0.5 ? 1.0 : 0.0; soft = 0.20; ao = mix( 0.42, 1.0, smoothstep( 0.0, 0.34, t.w ) ) * ( 0.80 + 0.28 * t.z ); if ( metal < 0.5 ) { gloss = 0.03; soft = 0.5; } }`,
    9: `{ int id = int( vK.y + 0.5 ); vec2 q = vec2( float( id & 1 ) * 0.5, float( id >> 1 ) * 0.25 ) + clamp( vUv, 0.004, 0.996 ) * vec2( 0.5, 0.25 ); c = texture2D( uPictures, q ).rgb; c *= c; c = c * 1.75 + 0.012; gloss = 0.02; soft = 0.2; }`,
    10: `{      // books: a hand's width each, high and low, bands of gold
        float w = 0.043, k = floor( vUv.x / w ), f = fract( vUv.x / w ), s = floor( vUv.y / 0.36 ), h1 = hash( vec2( k, s ) ), h2 = hash( vec2( s, k + 9.0 ) ), v = fract( vUv.y / 0.36 ) * 0.36, top = 0.235 + 0.075 * h1, r = f * 2.0 - 1.0; vec3 b = h2 < 0.30 ? vec3( 0.26, 0.055, 0.035 ) : h2 < 0.52 ? vec3( 0.055, 0.085, 0.17 ) : h2 < 0.70 ? vec3( 0.060, 0.115, 0.060 ) : h2 < 0.88 ? vec3( 0.30, 0.165, 0.065 ) : vec3( 0.52, 0.42, 0.26 ); float on = step( v, top ) * step( abs( r ), 0.93 ), gold = ( line( v - top + 0.030, 0.004 ) + line( v - 0.035, 0.004 ) + step( abs( v - top * 0.68 ), 0.016 ) * step( abs( r ), 0.55 ) * step( 0.35, h1 ) + line( v - top * 0.42, 0.003 ) ); float near = smoothstep( 0.045, 0.012, fwidth( vUv.x ) ); float g = hash( vec2( floor( vUv.x / 0.17 ), s + 5.0 ) ); vec3 mean = g < 0.35 ? vec3( 0.21, 0.055, 0.035 ) : g < 0.6 ? vec3( 0.065, 0.085, 0.14 ) : g < 0.8 ? vec3( 0.25, 0.15, 0.065 ) : vec3( 0.07, 0.11, 0.06 );
        c = mix( vec3( 0.022, 0.013, 0.008 ), b * ( 0.55 + 0.5 * sqrt( max( 0.0, 1.0 - r * r ) ) ) * ( 0.85 + 0.3 * h1 ), on ); c = mix( c, vec3( 0.75, 0.52, 0.20 ), clamp( gold, 0.0, 1.0 ) * on * 0.8 ); c = mix( mean * smoothstep( 0.34, 0.26, v ), c, near ); if ( near > 0.1 ) N = tilt( N, vP, vUv, vec2( r * 0.6 * on, 0.0 ) ); gloss = 0.02; soft = 0.5; }`,
    12: `{ if ( vK.y < 0.5 ) { float r = acos( clamp( vUv.y, -1.0, 1.0 ) ) * 1.9, k = floor( r ), u = r - k, a = abs( fract( vUv.x * ( k < 0.5 ? 3.0 : 5.0 ) + k * 0.37 ) - 0.5 ) * 2.0; c *= mix( 0.42, 1.0, smoothstep( 0.0, 0.55, u + 0.30 * a * a ) ) * ( 0.80 + 0.35 * u ) * ( 1.0 - 0.45 * smoothstep( 0.86, 1.0, a ) ); } else if ( vK.y < 1.5 ) c *= 0.8 + 0.4 * vUv.y; else c *= 1.0 - 0.35 * smoothstep( 0.30, 0.5, abs( vUv.x - 0.5 ) ); sheen = 0.25; }`,
    13: `{      // the vault: a night with golden stars
        vec2 q = vK.y > 0.5 ? vUv * 1.7 : vUv * vec2( 7.0, 1.15 ), k = floor( q ), f = fract( q ) - 0.5; float h = hash( k ), r = ( 0.10 + 0.16 * h ); vec2 o = ( vec2( hash( k + 3.0 ), hash( k + 7.0 ) ) - 0.5 ) * 0.55; f -= o; float a = atan( f.y, f.x ), d = length( f ), s = fill( r * ( 0.62 + 0.38 * cos( a * ( h > 0.6 ? 8.0 : 5.0 ) + h * 6.0 ) ) - d ); c *= 0.8 + 0.5 * noise( vP.xz * 0.12 ).r; if ( s > 0.01 ) { metal = s; soft = 0.25; c = mix( c, vec3( 1.0, 0.72, 0.30 ), s ); glow = vec3( 0.30, 0.20, 0.07 ) * s * uLampC; } }`,
    14: `{      // gold ground of small stones, a round figure in it now and then
        vec2 q = vUv / 0.055, k = floor( q ), f = fract( q ); float h = hash( k ), g = min( min( f.x, 1.0 - f.x ), min( f.y, 1.0 - f.y ) ), w = fwidth( q.x ), near = smoothstep( 0.8, 0.25, w ); vec2 z = ( fract( ( k + 0.5 ) * 0.055 / vec2( 1.9, 1.9 ) ) - 0.5 ) * 1.9; float r = length( z ); vec3 t = vec3( 1.0, 0.74, 0.36 ); float fig = max( line( r - 0.55, 0.045 ), max( line( r - 0.40, 0.03 ), step( abs( z.x ) + abs( z.y ), 0.17 ) ) ); t = mix( t, vec3( 0.62, 0.36, 0.14 ), fig * 0.8 ); t = mix( t, vec3( 0.10, 0.17, 0.36 ), step( abs( abs( z.x ) - 0.95 ) + abs( abs( z.y ) - 0.95 ), 0.16 ) ); c = t * mix( 1.0, 0.78 + 0.45 * h, near ); c *= 1.0 - 0.45 * near * smoothstep( 0.10, 0.03, g ); metal = 0.82; soft = 0.34; if ( near > 0.05 ) N = normalize( N + ( vec3( hash( k + 1.0 ), hash( k + 2.0 ), hash( k + 5.0 ) ) - 0.5 ) * 0.20 * near ); }`,
    15: `{      // a carpet: x across from 0 to 1, y along in metres; aMat.y its width in decimetres
        float w = vK.y * 0.1, a = min( vUv.x, 1.0 - vUv.x ) * w; vec4 t = carving( ${field('damask')}, vec2( vUv.x * w, vUv.y ) * 2.4 ); float k = smoothstep( -0.12, 0.12, t.w ) * step( 0.24, a ); c = mix( c, c * 1.55 + vec3( 0.010, 0.008, 0.0 ), k * 0.7 ); vec3 g = vec3( 0.72, 0.50, 0.19 ); c = mix( c, g, fill( 0.045 - a ) + line( a - 0.215, 0.014 ) ); if ( a > 0.055 && a < 0.205 ) { vec4 b = carving( ${field('guilloche')}, vec2( vUv.y * 3.0, ( a - 0.055 ) / 0.15 * 0.5 ) ); c = mix( c, g * 0.95, smoothstep( -0.10, 0.10, b.w ) * 0.9 ); } float n = noise( vUv * vec2( w, 1.0 ) * 5.3 ).g; c *= 0.84 + 0.30 * n; sheen = 0.7; }`,
    16: `{ float w = vK.y * 0.01, n = vK.z > 0.5 ? 1.0 : max( 3.0, floor( w / 0.085 ) ), u = vK.z > 0.5 ? vUv.x / w : ( vUv.x / w * ( n + 0.7 ) - 0.35 ), f = fract( u ) * 2.0 - 1.0, on = vK.z > 0.5 ? 1.0 : step( 0.0, u ) * step( u, n ); float k = on * smoothstep( 0.78, 0.60, abs( f ) ), fade = smoothstep( 0.9, 0.25, fwidth( u ) ); N = tilt( N, vP, vUv, vec2( - f * 0.95 * k * fade, 0.0 ) ); ao = 1.0 - 0.34 * k * ( 1.0 - f * f * 0.8 ); gloss = 0.03; soft = 0.5; }`,
    17: `{      // a globe: seas and lands
        float t = noise( vec2( vUv.x * 0.16, vP.y * 0.42 ) ).r + 0.5 * noise( vec2( vUv.x * 0.5, vP.y * 1.3 ) ).g; c = mix( c * 0.8, vec3( 0.52, 0.38, 0.16 ) * ( 0.7 + 0.5 * noise( vUv * 2.0 ).b ), smoothstep( 0.705, 0.72, t ) ); c *= 1.0 - 0.4 * smoothstep( 0.02, 0.0, abs( t - 0.71 ) ); gloss = 0.05; soft = 0.3; }`,
    18: `{      // cut stone, light and smooth
        float h = 0.46, r = floor( vUv.y / h ), x = vUv.x / 0.92 + 0.5 * mod( r, 2.0 ), k = floor( x ); vec2 f = vec2( fract( x ) * 0.92, fract( vUv.y / h ) * h ); float d = min( min( f.x, 0.92 - f.x ), min( f.y, h - f.y ) ); c *= 0.90 + 0.16 * hash( vec2( k, r ) ) + 0.10 * ( noise( vUv * 0.7 ).r - 0.5 ); c *= 1.0 - 0.24 * smoothstep( 0.008 + fwidth( vUv.y ), 0.002, d ); }`
};
// Floors: 1 the hall (6 its gallery), 2 chequers, 3 the way to the throne, 4 basket squares and 5 herringbone of wood.
const FLOORS = {
    1: `// large slabs with small squares at their corners, a border along the walls, a star under the lustre
        vec2 q = p / 1.25, k = floor( q ), f = fract( q ); float d = min( min( f.x, 1.0 - f.x ), min( f.y, 1.0 - f.y ) ) * 1.25; c = veins( p + k * 3.7, mix( CREAM, PALE, 0.35 + 0.5 * hash( k ) ), TAN * 1.1, 0.34 ); vec2 z = abs( q - floor( q + 0.5 ) ) * 1.25; float dm = z.x + z.y; c = mix( c, veins( p, id == 6 ? INK * 1.6 : TAN * 0.9, BROWN, 0.5 ), fill( 0.17 - dm ) ); c = mix( c, GOLDEN, line( dm - 0.18, 0.012 ) ); c *= 1.0 - 0.35 * line( d, 0.004 ) * step( 0.18, dm );
        float b = fill( 0.98 - e ); c = mix( c, veins( p, PALE, TAN, 0.3 ), b ); c = mix( c, veins( p, BROWN * 1.6, BROWN * 0.7, 0.5 ), fill( 0.92 - e ) * fill( e - 0.80 ) + fill( 0.24 - e ) ); c = mix( c, INK * 1.6, fill( 0.74 - e ) * fill( e - 0.69 ) ); c = mix( c, GOLDEN, fill( 0.78 - e ) * fill( e - 0.765 ) );
        if ( e < 0.64 && e > 0.28 ) { float s = e2.x < e2.y ? p.y : p.x; vec2 g = vec2( fract( s / 0.36 ) - 0.5, ( e - 0.46 ) / 0.36 ); float m = abs( g.x ) + abs( g.y ); c = mix( c, TAN * 1.05, fill( 0.40 - m ) ); c = mix( c, PALE, fill( 0.22 - m ) ); c = mix( c, INK * 1.8, fill( 0.10 - m ) ); }
        STAR`,
    2: `// chequers of cream and honey
        vec2 q = p / 0.94, k = floor( q ), f = fract( q ); float o = mod( k.x + k.y, 2.0 ), d = min( min( f.x, 1.0 - f.x ), min( f.y, 1.0 - f.y ) ); c = o > 0.5 ? veins( p + k, PALE, TAN * 1.2, 0.30 ) : veins( p * 1.3 - k, vec3( 0.66, 0.50, 0.30 ), TAN * 0.8, 0.45 ); c *= 1.0 - 0.3 * line( d, 0.004 ); c = mix( c, veins( p, PALE, TAN, 0.3 ), fill( 0.50 - e ) ); c = mix( c, veins( p, BROWN * 1.6, BROWN, 0.5 ), fill( 0.42 - e ) * fill( e - 0.30 ) + fill( 0.10 - e ) ); c = mix( c, GOLDEN, line( e - 0.27, 0.012 ) );`,
    3: `// the way to the throne: squares in squares, a star, borders
        vec2 q = p / 1.18, k = floor( q ), f = abs( fract( q ) - 0.5 ) * 2.0; float d = max( f.x, f.y ), m = f.x + f.y, o = mod( k.x + k.y, 2.0 ); c = veins( p + k * 1.9, PALE, TAN * 1.1, 0.3 ); vec3 x = o > 0.5 ? INK * 1.7 : vec3( 0.36, 0.055, 0.045 ); c = mix( c, veins( p, x, x * 0.5, 0.5 ), fill( 0.66 - d ) * fill( d - 0.50 ) ); c = mix( c, veins( p, GOLDEN, TAN, 0.4 ), fill( 0.36 - m ) ); c = mix( c, PALE, fill( 0.18 - m ) ); c *= 1.0 - 0.3 * line( 1.0 - d, 0.006 );
        c = mix( c, veins( p, PALE, TAN, 0.3 ), fill( 0.55 - e ) ); c = mix( c, veins( p, BROWN * 1.5, BROWN, 0.5 ), fill( 0.46 - e ) * fill( e - 0.34 ) + fill( 0.12 - e ) ); c = mix( c, GOLDEN, line( e - 0.31, 0.012 ) ); STAR`,
    4: `// wood: 4 basket squares, 5 herringbone
        vec2 g; float seed, ed; if ( id == 4 ) { vec2 q = p / 0.72, k = floor( q ), f = fract( q ); bool t = mod( k.x + k.y, 2.0 ) > 0.5; if ( t ) f = f.yx; float n = floor( f.x * 5.0 ); g = vec2( f.x * 0.72, f.y * 0.72 ); seed = hash( k + n * 7.3 ); float u = fract( f.x * 5.0 ); ed = min( min( u, 1.0 - u ) * 0.144, min( f.y, 1.0 - f.y ) * 0.72 ); }
        else { vec2 r = vec2( p.x + p.y, p.y - p.x ) * 0.70711 / 0.115; float N = 5.0; vec2 k = floor( r ); float m = mod( k.x - k.y, 2.0 * N ); vec2 o; if ( m < N ) { o = vec2( k.x - m, k.y ); g = vec2( r.y - o.y, r.x - o.x ) * 0.115; ed = min( min( g.x, 0.115 - g.x ), min( g.y, N * 0.115 - g.y ) ); } else { m = mod( k.y - k.x, 2.0 * N ) ; o = vec2( k.x, k.y - mod( m + 0.0, N ) ); g = vec2( r.x - o.x, r.y - o.y ) * 0.115; ed = min( min( g.x, 0.115 - g.x ), g.y ); } seed = hash( o + 3.1 ); }
        float n = noise( vec2( g.x * 2.6 + seed * 7.0, g.y * 0.16 + seed ) ).r, h = noise( vec2( g.x * 11.0 + seed * 3.0, g.y * 0.35 ) ).g; c = mix( vec3( 0.20, 0.085, 0.030 ), vec3( 0.46, 0.25, 0.105 ), clamp( seed * 0.75 + ( n - 0.45 ) * 1.1, 0.0, 1.0 ) ) * ( 0.80 + 0.38 * h ); c *= 1.0 - 0.6 * smoothstep( 0.004 + fwidth( p.x ), 0.0, ed ); a = 0.55; float b = fill( 0.62 - e ); c = mix( c, vec3( 0.16, 0.062, 0.026 ) * ( 0.8 + 0.4 * h ), fill( 0.60 - e ) * fill( e - 0.50 ) ); c = mix( c, vec3( 0.50, 0.30, 0.13 ), fill( 0.50 - e ) * fill( e - 0.46 ) );`
}; FLOORS[5] = FLOORS[4];
// A program for each family of faces, not one for all: a phone (and a renderer in software) pays for every kind a program knows, whether the
// face is of it or not. rooms.js puts the faces of a room in this order; a floor has the program of its pattern
// (10 + its number, 20 + its number where the star under the lustre lies in it).
export const FAMILIES = [[0, 6], [1], [3, 5, 16, 18], [4, 15], [8], [7, 9, 10, 12, 13, 14, 17]];
export const familyOf = (kind, a) => kind === 2 ? 10 + (a === 6 ? 1 : a) : FAMILIES.findIndex(f => f.includes(kind));
const VEIN = '\n#ifdef DULL\n    { vec2 q = vK.x > 2.5 ? vec2( vUv.x + vP.z * 0.3, vUv.y ) * 1.8 : vUv; vec4 n = noise( q * 0.11 ), m = noise( q * 0.37 + n.xy * 0.22 ); vein = vec4( m.r, 0.0, n.b, n.g ); }\n#endif\n   ';
const frag = (kinds, floor, star) => `
precision highp float;
uniform sampler2D uRelief, uPictures, uNoise;
uniform vec3 uEye, uBox0, uBox1, uDay, uSkyIn, uLampC, uSunL, uSunC;
uniform vec4 uLamps[3], uWin[ ${WINDOWS} ], uMed, uFoot;
uniform ivec4 uSide;
uniform vec4 uRows, uBays;
uniform float uTime, uFlip, uPlane, uMirrorOn;
uniform sampler2D uMirror;
uniform vec2 uScreen;
varying vec3 vP, vN;
varying vec4 vC;
varying vec2 vUv;
flat varying vec3 vK;
varying float vLamp;
const vec4 RECT[ ${KINDS} ] = vec4[ ${KINDS} ]( ${RECTS.join(', ')} );
float hash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float sq( float x ) { return x * x; }
vec4 noise( vec2 p ) { return texture2D( uNoise, p ); }
float line( float d, float w ) { float e = fwidth( d ) * 0.75 + 1e-4; return 1.0 - smoothstep( w - e, w + e, abs( d ) ); }
float fill( float d ) { float e = fwidth( d ) * 0.75 + 1e-4; return smoothstep( -e, e, d ); }
// The sheet: uv in fields. x, y: slope, z: height, w: metres-free distance to the outline, > 0 inside.
vec4 carving( int id, vec2 uv ) { vec4 r = RECT[ id ]; vec2 k = uv * 0.25, s = r.zw, q = fract( k / s ); vec2 e = vec2( 0.6 ) / vec2( textureSize( uRelief, 0 ) ); vec4 t = textureGrad( uRelief, r.xy + clamp( q * s, e, s - e ), dFdx( k ), dFdy( k ) ); return vec4( t.xy * 2.0 - 1.004, t.z, t.w * 2.0 - 1.004 ); }
// Slopes along u and v as a normal.
vec3 tilt( vec3 N, vec3 p, vec2 uv, vec2 slope ) { vec3 a = dFdx( p ), b = dFdy( p ); vec2 u = dFdx( uv ), v = dFdy( uv ); vec3 x = cross( b, N ), y = cross( N, a ), T = x * u.x + y * v.x, B = x * u.y + y * v.y; float m = 1.0 / sqrt( max( max( dot( T, T ), dot( B, B ) ), 1e-20 ) ); return normalize( N + ( T * slope.x + B * slope.y ) * m ); }

// What a mirror at p sees in the direction r: the box of the room with its windows, cornices and lustres. soft: 0 polished, 1 dull.
vec3 around( vec3 p, vec3 r, float soft ) {
    vec3 s = sign( r ) * max( abs( r ), 1e-4 ), t3 = ( mix( uBox0, uBox1, step( 0.0, s ) ) - p ) / s; float t = max( 0.0, min( t3.x, min( t3.y, t3.z ) ) ); vec3 q = p + s * t, amb = uDay * 0.62 + uLampC * 0.52, c;
    float w = 0.02 + soft * 0.22, H = uBox1.y - uBox0.y;
    if ( t == t3.y ) { c = r.y > 0.0 ? amb * vec3( 0.95, 0.88, 0.74 ) : amb * vec3( 0.52, 0.45, 0.36 ); vec2 e = min( q.xz - uBox0.xz, uBox1.xz - q.xz ); if ( r.y > 0.0 ) c *= 0.72 + 0.28 * smoothstep( 0.4, 1.4 + soft, min( e.x, e.y ) ); }
    else { bool side = t == t3.x; float a = side ? q.z : q.x, y = q.y - uBox0.y; vec2 bay = side ? uBays.xy : uBays.zw; c = amb * vec3( 0.86, 0.78, 0.64 ); float u = abs( fract( ( a - bay.x ) / bay.y + 0.5 ) - 0.5 ) * bay.y, up = max( smoothstep( uRows.x - w, uRows.x + w, y ) * smoothstep( uRows.y + w, uRows.y - w, y ), smoothstep( uRows.z - w, uRows.z + w, y ) * smoothstep( uRows.w + w, uRows.w - w, y ) );
        c = mix( c, uSkyIn, up * smoothstep( 0.80 + w, 0.80 - w, u ) ); c *= 1.0 - 0.55 * ( 1.0 - smoothstep( 0.02, 0.10 + w, abs( u - bay.y * 0.5 ) ) ) * ( 1.0 - soft * 0.7 ); c *= 1.0 - 0.6 * ( smoothstep( 0.35 + w, 0.0, y ) + smoothstep( H - 0.8 - w, H - 0.2, y ) ) * ( 1.0 - soft * 0.6 ); }
    float k = mix( 340.0, 18.0, sqrt( soft ) ), e = mix( 5.0, 0.55, sqrt( soft ) ); for ( int i = 0; i < 3; i ++ ) { if ( uLamps[ i ].w <= 0.0 ) continue; vec3 d = uLamps[ i ].xyz - p; float l = length( d ); c += uLampC * uLamps[ i ].w * e * pow( max( dot( r, d ) / l, 0.0 ), min( k, 14.0 + k * l * 0.10 ) ); }
    return c;
}
#ifdef SUN
// Sunlight that came through a window of this room.
float sunAt( vec3 p ) {
#ifdef OPEN
    return 1.0;
#endif
    if ( uSunC.r < 0.01 ) return 0.0; vec3 L = uSunL, s = sign( L ) * max( abs( L ), 1e-4 ); float tx = ( ( s.x > 0.0 ? uBox1.x : uBox0.x ) - p.x ) / s.x, tz = ( ( s.z > 0.0 ? uBox1.z : uBox0.z ) - p.z ) / s.z, t = min( tx, tz ), y = p.y + t * s.y; if ( y > uBox1.y ) return 0.0;
    int i0, i1; float a; if ( tx < tz ) { a = p.z + t * s.z; if ( s.x > 0.0 ) { i0 = 0; i1 = uSide.x; } else { i0 = uSide.x; i1 = uSide.y; } } else { a = p.x + t * s.x; if ( s.z > 0.0 ) { i0 = uSide.y; i1 = uSide.z; } else { i0 = uSide.z; i1 = uSide.w; } }
#ifdef GALLERY
    { float u = ( 9.9 - p.y ) / s.y; if ( p.y < 9.3 && u < t ) { vec2 g = p.xz + s.xz * u; float o = abs( g.x - 10.0 ); if ( g.y > 54.0 || o > 9.95 && g.y > 44.0 ) return 0.0; } }
#endif
    float e = 0.012 + t * 0.006, b = 0.0; for ( int i = i0; i < i1; i ++ ) { vec4 w = uWin[ i ]; float d = abs( a - w.x ); if ( d > w.z + e || y < w.y - e || y > w.y + w.w + e ) continue; float r = y - ( w.y + w.w - w.z ), k = r > 0.0 ? w.z - length( vec2( d, r ) ) : min( w.z - d, y - w.y ); float bars = min( abs( d - ( w.z > 0.78 ? w.z / 3.0 : 0.0 ) ), abs( fract( ( y - w.y ) / 0.78 + 0.5 ) - 0.5 ) * 0.78 ); b = max( b, smoothstep( -e, e, k ) * ( 1.0 - 0.9 * smoothstep( 0.026 + e, 0.026 - e, bars ) ) ); } return b;
}
#endif
#ifdef DULL
// One look at the noise for all the veins of a face.
vec4 vein; vec3 veins( vec2 p, vec3 c, vec3 dark, float k ) { return mix( c * ( 0.93 + 0.14 * vein.b ), dark, k * 0.62 * smoothstep( 0.07, 0.0, abs( vein.r + 0.55 * vein.a - 0.76 ) ) ); }
#else
vec3 veins( vec2 p, vec3 c, vec3 dark, float k ) { vec4 n = noise( p * 0.11 ), m = noise( p * 0.37 + n.xy * 0.22 ); float v = abs( m.r + 0.55 * n.g - 0.76 ), f = abs( noise( p * 0.83 + n.zw * 0.4 ).g - 0.5 ); return mix( c * ( 0.93 + 0.14 * n.b ), dark, k * ( 0.62 * smoothstep( 0.07, 0.0, v ) + 0.25 * smoothstep( 0.05, 0.0, f ) ) ); }
#endif
// ---- floors, seen from above in metres. a: how much of a mirror.
const vec3 CREAM = vec3( 0.80, 0.73, 0.60 ), PALE = vec3( 0.86, 0.82, 0.73 ), TAN = vec3( 0.56, 0.38, 0.20 ), BROWN = vec3( 0.24, 0.115, 0.055 ), GOLDEN = vec3( 0.60, 0.42, 0.16 ), INK = vec3( 0.045, 0.085, 0.24 );
vec3 star( vec3 c, vec2 p, float R ) {
    float r = length( p ) / R, a = atan( p.y, p.x ), A = a / 6.28318; if ( r > 1.02 ) return c; vec3 o = c, b = veins( p * 1.4 + 3.0, BROWN * 1.5, BROWN * 0.6, 0.5 ), g = veins( p * 1.3, GOLDEN, TAN, 0.4 ), w = veins( p, PALE, TAN, 0.25 );
    c = w; c = mix( c, b, fill( r - 0.90 ) ); c = mix( c, g, fill( r - 0.905 ) * ( 1.0 - fill( r - 0.925 ) ) ); c = mix( c, g, fill( r - 0.975 ) );
    // A wreath in the pale ring: scrolls from the sheet, laid in brown and gold.
    if ( r > 0.60 && r < 0.90 ) { vec4 t = carving( ${field('frieze')}, vec2( A * 16.0, ( r - 0.62 ) / 0.26 ) ); float k = smoothstep( -0.06, 0.06, t.w ) * step( 0.62, r ) * step( r, 0.88 ); c = mix( c, mix( b, g, t.z * 1.2 ), k * 0.92 ); }
    c = mix( c, veins( p, INK * 1.5, INK, 0.4 ), fill( r - 0.555 ) * ( 1.0 - fill( r - 0.60 ) ) ); c = mix( c, g, line( r - 0.61, 0.006 ) + line( r - 0.545, 0.006 ) );
    // Rays of two lengths, each cut along its middle into a light and a dark half.
    if ( r < 0.545 ) { for ( int i = 0; i < 2; i ++ ) { float n = 12.0, f = ( A + ( i == 0 ? 0.5 / 12.0 : 0.0 ) ) * n, u = abs( fract( f ) - 0.5 ), side = step( 0.5, fract( f ) ), L = i == 0 ? 0.44 : 0.535, h = ( 0.46 - 0.42 * abs( r / L - 0.42 ) * 1.35 ) * step( r, L ), k = fill( h - 0.5 * h - u * 1.05 + 0.0 ); vec3 q = i == 0 ? mix( INK * 2.4, g, side ) : mix( b, g * 1.15, side ); c = mix( c, q, k * step( 0.14, r ) ); } c = mix( c, INK * 1.6, fill( 0.16 - r ) ); c = mix( c, g, line( r - 0.16, 0.007 ) + line( r - 0.085, 0.006 ) ); c = mix( c, w, fill( 0.075 - r ) ); }
    return mix( o, c, 1.0 - fill( r - 1.0 ) );
}
vec3 floorAt( int id, vec2 p, out float a, out vec2 bump ) {
    a = 1.0; bump = vec2( 0.0 ); vec2 e2 = min( p - uBox0.xz, uBox1.xz - p ); float e = min( e2.x, e2.y ); vec3 c;
    ${(FLOORS[floor] || '').replace('STAR', star ? 'c = star( c, p - uMed.xy, uMed.z );' : '')}
    return c;
}
void main() {
    if ( uFlip > 0.5 && vP.y < uPlane - 0.02 ) discard;
    vec3 N = normalize( vN ), V = normalize( uEye - vP ), c = vC.rgb * vC.rgb, glow = vec3( 0.0 ); if ( ! gl_FrontFacing ) N = -N; int kind = int( vK.x + 0.5 );${kinds.includes(2) || kinds.includes(3) ? VEIN : ''} float gloss = 0.0, soft = 0.4, metal = 0.0, mirror = 0.0, ao = 1.0, sheen = 0.0; vec2 bump;
    ${kinds.map((k, i) => (i ? 'else ' : '') + (kinds.length > 1 ? `if ( kind == ${k} ) ` : '') + KIND[k]).join('\n    ')}
    // The corners of a room are darker: near each of the six faces of its box, unless this is that face.
#ifdef DULL
    vec3 near = clamp( min( vP - uBox0, uBox1 - vP ), 0.0, 1.0 ), a0 = 1.0 - 0.32 * ( 1.0 - near * ( 2.0 - near ) ) * ( 1.0 - abs( N ) ); ao *= a0.x * a0.y * a0.z;
#else
    vec3 lo = vP - uBox0, hi = uBox1 - vP; vec3 a0 = mix( vec3( 1.0 ), 0.66 + 0.34 * smoothstep( vec3( 0.0 ), vec3( 1.1, 0.7, 1.1 ), max( lo, 0.0 ) ), 1.0 - abs( N ) ), a1 = mix( vec3( 1.0 ), 0.70 + 0.30 * smoothstep( vec3( 0.0 ), vec3( 1.1 ), max( hi, 0.0 ) ), 1.0 - abs( N ) ); ao *= a0.x * a0.y * a0.z * a1.x * a1.y * a1.z;
#endif
    // Whoever walks here stands on the floor, not over it.
    if ( N.y > 0.7 ) { float d = length( vP.xz - uFoot.xz ), h = uFoot.y - vP.y; if ( abs( h ) < 0.6 ) ao *= 1.0 - uFoot.w * 0.55 * exp( - sq( d / 0.34 ) * 1.6 ); }
    float up = 0.5 + 0.5 * N.y;
#ifdef OPEN
    vec3 light = uSkyIn * ( 0.55 + 0.35 * up ) * ao;
#else
    vec3 light = ( uDay * ( 0.17 + 0.95 * vC.a + 0.08 * up ) + uLampC * ( 0.12 + 1.05 * vLamp ) ) * ao;
#endif
#ifdef SUN
    float sun = sunAt( vP + N * 0.02 ) * max( dot( N, uSunL ), 0.0 ); light += uSunC * sun;
#endif
    vec3 col = c * light * ( 1.0 - metal ) + glow; float nv = max( dot( N, V ), 0.0 ), fr = pow( 1.0 - nv, 4.0 ); vec3 R = reflect( - V, N );
#if defined( FLAT )
#elif ! defined( DULL )
    if ( metal > 0.0 || gloss > 0.0 ) { vec3 e = around( vP, R, soft );
        if ( metal > 0.0 ) { vec3 one = uDay * 0.62 + uLampC * 0.52; float m = dot( e, vec3( 0.33 ) ) / dot( one, vec3( 0.33 ) ); e *= mix( 0.10, 1.25, smoothstep( 0.18, 1.05, m ) ); col += c * vec3( 1.0, 0.86, 0.66 ) * ( e * 0.92 + light * 0.10 ) * mix( ao, 1.0, 0.25 ) * metal; }
        else { float k = gloss + ( 0.55 - gloss ) * fr * ( 1.0 - soft * 0.7 ); if ( mirror > 0.0 ) k = mix( 0.10, 0.62, pow( 1.0 - nv, 2.4 ) ) * mirror;
#ifdef MIRROR
            if ( mirror > 0.0 && uMirrorOn > 0.5 && abs( vP.y - uPlane ) < 0.04 ) { vec2 q = gl_FragCoord.xy / uScreen + ( noise( vP.xz * 0.35 ).xy - 0.5 ) * 0.006; e = texture2D( uMirror, q ).rgb; }
#endif
            col = mix( col, e * mix( vec3( 1.0 ), c, 0.15 ), k * mix( ao, 1.0, 0.5 ) ); } }
#else
    if ( metal > 0.0 ) { float s = 0.5 + 0.5 * R.y, k = pow( max( dot( R, normalize( uLamps[ 0 ].xyz - vP ) ), 0.0 ), 9.0 ); vec3 e = mix( vec3( 0.30, 0.25, 0.18 ), vec3( 0.95, 0.88, 0.74 ), smoothstep( 0.25, 0.75, s ) ) * ( uDay * 0.62 + uLampC * 0.52 ) + uLampC * k * 0.8 + uSkyIn * 0.35 * pow( 1.0 - abs( R.y ), 6.0 ) * vC.a; col += c * ( e + light * 0.12 ) * ao * metal; } else if ( mirror > 0.0 ) col += ( uDay + uLampC ) * vec3( 0.8, 0.72, 0.6 ) * 0.30 * pow( 1.0 - nv, 3.0 ) * mirror;
#endif
    col += c * light * sheen * pow( 1.0 - nv, 2.5 ) * 1.3;
    gl_FragColor = vec4( col, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

// quality: 3 desktop, 2 tablet, 1 phone, 0 a slow phone.
export function createPaint(T, quality) {
    const V = () => new T.Vector3(), one = v => ({ value: v }), S = { uRelief: one(null), uPictures: one(null), uNoise: one(null), uMirror: one(null), uEye: one(V()), uDay: one(V()), uSkyIn: one(V()), uLampC: one(V()), uSunL: one(V()), uSunC: one(V()), uFoot: one(new T.Vector4()), uTime: one(0), uPlane: one(-99), uMirrorOn: one(0), uFlip: one(0), uScreen: one(new T.Vector2(1, 1)) };
    // The materials of a room, one for each family it has: they share its box, windows and lamps.
    const make = ({ gallery, open, ...room }, families) => { const uniforms = { ...S, ...room }; return families.map(f => new T.ShaderMaterial({ name: 'W2 palace ' + f, vertexColors: true, vertexShader: VERT, fragmentShader: f < 10 ? frag(FAMILIES[f], 0) : frag([2], f % 10, f > 19), uniforms, defines: { ...(quality > 1 ? { SUN: 1, ...(gallery ? { GALLERY: 1 } : {}) } : {}), ...(quality < 1 ? { DULL: 1 } : {}), ...(quality < 2 && !f ? { FLAT: 1 } : {}), ...(quality > 1 && f >= 10 ? { MIRROR: 1 } : {}), ...(open ? { OPEN: 1 } : {}) } })); };
    return { S, make };
}
export function sheet(T, { size, data }, { repeat = false, anisotropy = 1 } = {}) { const t = new T.DataTexture(data, size, size, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.onUpdate = () => { t.image = { ...t.image, data: null }; t.onUpdate = null; }; t.needsUpdate = true; return t; }
