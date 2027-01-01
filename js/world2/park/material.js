// T-060: the shaders of the park. One program paints the ground (from the charts of ground.js) and everything solid (kinds: kit.js);
// with MOVER it takes the place of a vertex from the bones of motion.js. A second one is for leaves. What lies finer than a pixel fades
// to its mean, so nothing crawls. Light as on the mountain (../hill/material.js): sun with shadow, sky, lamps, the car's headlights.
import { LAKES, BOX, PLAZAS, FALLS, WASH } from './plan.js';
const FOAM = [...FALLS, WASH];
import { CW, CH, TEXEL } from './ground.js';
export { lightMaterials } from '../cbd/material.js';
export { mirrorSky } from '../bay/material.js';

const f = v => Number.isInteger(v) ? v.toFixed(1) : String(v), HAZE = 0.72;
const HEAD = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime, uFlash, uStage;
const vec3 WARM = vec3( 1.0, 0.70, 0.42 ), SUNTONE = vec3( 1.08, 0.98, 0.84 );
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec3 skyAt( vec3 r ) { vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) ); float s = max( dot( r, uSunDir ), 0.0 ); s *= s; s *= s; s *= s; c += uSunCol * 0.20 * s; s *= s; s *= s; s *= s; return c + uSunCol * 1.1 * s; }`;
const SPOT = `
vec3 headlights( vec3 p, vec3 n, float wrap ) {
    vec3 sum = vec3( 0.0 ); if ( uNight < 0.02 ) return sum;
#if NUM_SPOT_LIGHTS > 0
    IncidentLight one;
#pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) { getSpotLightInfo( spotLights[ i ], p, one ); sum += one.color * clamp( ( dot( n, one.direction ) + wrap ) / ( 1.0 + wrap ), 0.0, 1.0 ) * 0.318; }
#pragma unroll_loop_end
#endif
    return sum / ( 1.0 + 0.45 * max( sum.r, sum.b ) );
}`;
const VARY = `
varying vec3 vWorld, vNorm, vView;
varying vec4 vTone, vMat;
varying vec2 vUvw;`;
const BONES = `
uniform highp sampler2D uBones;
vec4 row_( int i ) { return texelFetch( uBones, ivec2( i & 127, i >> 7 ), 0 ); }`;
const VERT = `
attribute vec4 aMat;
#ifdef MOVER
${BONES}
#endif
${VARY}
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vec4 worldPosition = vec4( position, 1.0 ); vec3 worldNormal = normalize( normal ); vMat = aMat;
#ifdef MOVER
    int bone = int( aMat.z + 256.0 * aMat.w + 0.5 ) * 3; vec4 r0 = row_( bone ), r1 = row_( bone + 1 ), r2 = row_( bone + 2 ); worldPosition = vec4( dot( r0, worldPosition ), dot( r1, worldPosition ), dot( r2, worldPosition ), 1.0 ); worldNormal = vec3( dot( r0.xyz, worldNormal ), dot( r1.xyz, worldNormal ), dot( r2.xyz, worldNormal ) ); vMat.zw = vec2( 0.0 );
#endif
    vWorld = worldPosition.xyz; vNorm = worldNormal; vTone = color; vUvw = uv; vec4 mvPosition = viewMatrix * worldPosition; vView = mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
    // Paint on the road: a hair nearer to the eye at the same place of the picture.
    if ( aMat.x > 17.5 && mvPosition.z < - 0.6 ) { float away = - mvPosition.z; vec4 nearer = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - 1.6 * ( 0.0007 + 0.004 / away ) ), 1.0 ); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const FRAG = `
uniform sampler2D uNoise, uSigns, uChartA, uChartB, uRock;
uniform vec4 uPlaza[ ${PLAZAS.length + 1} ], uCastle, uBurst[ 3 ]; uniform vec3 uBurstTone[ 3 ];
${HEAD}
${VARY}
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${SPOT}
#ifdef PLAIN
#define LITE true
#else
#define LITE false
#endif
const float TURN = 6.2831853;
float seam( vec2 u, vec2 half_, vec2 w ) { vec2 e = min( u, 1.0 - u ), g = smoothstep( half_ - 0.4 * w, half_ + w, e ); return 1.0 - min( g.x, g.y ); }      // 1 in the joints
float near_( vec2 w ) { return 1.0 - smoothstep( 0.22, 0.75, max( w.x, w.y ) ); }
float bond( vec2 p, vec2 s, float shift, vec2 half_, out float one, out float far_ ) { vec2 q = p / s, w = fwidth( q ); far_ = near_( w ); float r = floor( q.y ); q.x += shift * mod( r, 2.0 ); one = hash( vec2( floor( q.x ), r ) ); return seam( fract( q ), half_, w ) * far_; }

#ifndef MOVER
// ---- the show on the castle: light in three colours from below, patterns that move over its faces, one after the other for 11 s each. q: metres from the middle
// of its foot, x to the left as one sees it from the main street. Light like any other: it falls on the stone, so stones and windows stay to be read.
vec3 washed( vec3 q, vec3 N ) {
    float t = uTime / 11.0, one = floor( mod( t, 3.0 ) ), next = floor( mod( t + 1.0, 3.0 ) ), k = smoothstep( 0.82, 1.0, fract( t ) ), l = smoothstep( 1.0, 15.0, q.x ), r = smoothstep( 1.0, 15.0, - q.x ); vec3 sum = vec3( 0.0 );
    for ( int n = 0; n < 2; n ++ ) {
        float s = n == 0 ? one : next, p; vec3 a, b, c;
        if ( s < 0.5 ) { a = vec3( 1.0, 0.13, 0.50 ); b = vec3( 1.0, 0.56, 0.20 ); c = vec3( 0.07, 0.36, 1.0 ); p = 0.52 + 0.48 * smoothstep( - 0.35, 0.55, sin( q.x * 0.24 + q.y * 0.20 - uTime * 1.2 ) ); }      // slanting bands climb
        else if ( s < 1.5 ) { a = vec3( 0.20, 0.42, 1.0 ); b = vec3( 0.66, 0.34, 1.0 ); c = vec3( 0.10, 0.80, 0.72 ); vec2 g = ( q.xy + vec2( uTime * 0.9, - uTime * 0.6 ) ) / 3.6, i = floor( g ), u = fract( g ) - 0.5; float h = hash( i ), e = atan( u.y, u.x ) + h * 6.0, d = length( u ) * ( 1.0 + 0.32 * cos( e * 5.0 ) ), size = 0.17 + 0.16 * h; p = 0.55 + 0.75 * smoothstep( size + 0.05, size - 0.05, d ) * step( 0.34, h ) * ( 0.6 + 0.4 * sin( uTime * 3.0 + h * 40.0 ) ); }      // stars drift
        else { a = vec3( 1.0, 0.72, 0.20 ); b = vec3( 1.0, 0.34, 0.44 ); c = vec3( 0.42, 0.90, 0.36 ); p = 0.50 + 0.50 * smoothstep( - 0.3, 0.6, sin( length( q.xy - vec2( 0.0, 22.0 ) ) * 0.42 - uTime * 1.9 ) ); }      // rings run out from the rose window
        sum += ( b * ( 1.0 - l - r ) + a * l + c * r ) * p * ( n == 0 ? 1.0 - k : k );
    }
    return sum * ( 0.42 + 0.58 * abs( N.z ) ) * mix( 1.0, 0.72, clamp( q.y / 70.0, 0.0, 1.0 ) );
}
// ---- paving of the lands: stones of a path; q: metres. ring: over a square, metres from its middle (0: on a path)
vec3 paving( float land, vec2 p, vec3 ring, vec4 a, vec4 b ) {
    vec3 c; float one, far_, j; vec2 q = ring.z > 0.5 ? vec2( ring.y * ring.x, ring.x ) : p; float grain = 0.86 + 0.20 * a.r + 0.10 * b.g;
    if ( land < 0.5 ) {      // cream and rose flags; on squares rings and a star
        j = bond( q, vec2( 1.2, 0.8 ), 0.5, vec2( 0.012, 0.018 ), one, far_ ); c = mix( vec3( 0.52, 0.44, 0.35 ), vec3( 0.60, 0.51, 0.41 ), mix( 0.5, one, far_ ) ); c = mix( c, vec3( 0.46, 0.25, 0.20 ), step( 0.84, one ) * far_ * 0.55 );
        if ( ring.z > 0.5 ) { float r = ring.x, w = fwidth( r ) + 0.002, star = abs( fract( ring.y / TURN * 8.0 ) - 0.5 ) * 2.0, edge = mix( 0.40, 1.0, pow( star, 1.4 ) ) * ring.z * 0.60; c = mix( c, vec3( 0.40, 0.19, 0.155 ) * ( 0.85 + 0.3 * one * far_ ), smoothstep( edge + 0.05 + w, edge + 0.05 - w, r ) ); c = mix( c, vec3( 0.60, 0.47, 0.22 ), smoothstep( 0.22 + w, 0.22 - w, abs( r - edge ) ) ); float band = smoothstep( 0.8 + w, 0.8 - w, abs( r - ring.z * 0.72 ) ); c = mix( c, vec3( 0.23, 0.30, 0.36 ), band ); }
    } else if ( land < 1.5 ) {      // round cobbles in rose, lilac and cream
        vec2 s = p / 0.42, w = fwidth( s ); far_ = near_( w ); float r = floor( s.y ); s.x += 0.5 * mod( r, 2.0 ); vec2 i = vec2( floor( s.x ), r ), u = fract( s ) - 0.5; one = hash( i ); j = smoothstep( 0.36, 0.50, length( u ) ) * far_; float t = fract( one * 5.3 + 0.0 ); c = t < 0.4 ? vec3( 0.55, 0.36, 0.37 ) : t < 0.75 ? vec3( 0.57, 0.48, 0.39 ) : vec3( 0.42, 0.33, 0.47 ); c = mix( vec3( 0.52, 0.40, 0.40 ), c, far_ );
        if ( ring.z > 0.5 ) { float g = sin( ring.x * 0.62 + sin( ring.y * 6.0 ) * 1.3 ); c *= mix( vec3( 1.0 ), vec3( 0.66, 0.60, 0.80 ), smoothstep( 0.1, 0.35, g ) ); }
    } else if ( land < 2.5 ) {      // dark slabs with a chequered strip
        j = bond( q, vec2( 1.6, 1.6 ), 0.0, vec2( 0.010 ), one, far_ ); c = vec3( 0.235, 0.245, 0.265 ) * ( 0.88 + 0.24 * mix( 0.5, one, far_ ) ); if ( ring.z > 0.5 ) { float r = ring.x - ring.z * 0.62, w = fwidth( r ) + 0.002, on = smoothstep( 1.4 + w, 1.4 - w, abs( r ) ); vec2 k = vec2( ring.y / TURN * 72.0, r / 0.7 ); c = mix( c, mod( floor( k.x ) + floor( k.y ), 2.0 ) < 0.5 ? vec3( 0.62 ) : vec3( 0.045 ), on * far_ ); c = mix( c, vec3( 0.55, 0.06, 0.04 ), smoothstep( 0.3 + w, 0.3 - w, abs( r - 2.1 ) ) ); }
    } else if ( land < 3.5 ) {      // pale boards of stone, waves of teal
        j = bond( q, vec2( 2.2, 0.42 ), 0.5, vec2( 0.004, 0.022 ), one, far_ ); c = mix( vec3( 0.56, 0.49, 0.38 ), vec3( 0.66, 0.59, 0.47 ), mix( 0.5, one, far_ ) ); float w1 = sin( ( p.x + p.y * 0.35 ) * 0.42 + 1.6 * sin( p.y * 0.23 ) ); c = mix( c, vec3( 0.13, 0.40, 0.43 ), smoothstep( 0.80, 0.86, w1 ) * 0.8 );
    } else if ( land < 4.5 ) {      // boardwalk of the frontier
        j = bond( q.yx * vec2( 1.0, 1.0 ), vec2( 3.4, 0.24 ), 0.5, vec2( 0.003, 0.045 ), one, far_ ); c = mix( vec3( 0.235, 0.150, 0.088 ), vec3( 0.340, 0.235, 0.145 ), mix( 0.5, one, far_ ) ) * ( 0.80 + 0.40 * texture2D( uNoise, q.yx * vec2( 0.09, 1.3 ) ).r ); c = mix( c, vec3( 0.42, 0.31, 0.19 ), smoothstep( 0.52, 0.8, b.g ) * 0.6 );
    } else {      // hexagons, some of them lit from below
        vec2 s = p / 1.5; const vec2 R = vec2( 1.0, 1.7320508 ); vec2 A = mod( s, R ) - 0.5 * R, B = mod( s - 0.5 * R, R ) - 0.5 * R, g = dot( A, A ) < dot( B, B ) ? A : B, i = s - g; vec2 h = abs( g ); float e = 0.5 - max( dot( h, vec2( 0.5, 0.8660254 ) ), h.x ), w = fwidth( e ); one = hash( floor( i * 4.0 + 0.5 ) ); far_ = 1.0 - smoothstep( 0.05, 0.25, w ); j = smoothstep( 0.022 + w, 0.022 - w * 0.4, e ) * far_; c = mix( vec3( 0.44, 0.47, 0.52 ), vec3( 0.58, 0.61, 0.66 ), mix( 0.5, one, far_ ) ); c = mix( c, vec3( 0.24, 0.24, 0.42 ), step( 0.86, one ) * far_ );
    }
    return c * grain * ( 1.0 - 0.42 * j );
}
vec3 borderOf( float land ) { return land < 0.5 ? vec3( 0.33, 0.24, 0.20 ) : land < 1.5 ? vec3( 0.56, 0.50, 0.46 ) : land < 2.5 ? vec3( 0.55, 0.075, 0.05 ) : land < 3.5 ? vec3( 0.12, 0.36, 0.40 ) : land < 4.5 ? vec3( 0.16, 0.095, 0.055 ) : vec3( 0.66, 0.68, 0.72 ); }
float lineOn( float d, float half_ ) { float w = fwidth( d ) + 0.0005; return clamp( ( half_ + 0.5 * w - abs( d ) ) / w, 0.0, 1.0 ) * min( 1.0, 2.0 * half_ / w + 0.2 ); }
// The floor: grass, earth, sand, ballast, asphalt and the paths over them.
vec3 floor_( vec3 N, float dist, out vec3 lamp, inout float shine, inout vec3 glow ) {
    vec2 p = vWorld.xz, at = ( p - vec2( ${f(BOX[0])}, ${f(BOX[1])} ) ) / ${f(TEXEL)}, size = vec2( ${f(CW)}, ${f(CH)} ); vec4 A = texture2D( uChartA, at / size ) * 255.0, B = texture2D( uChartB, at / size ), id = texelFetch( uChartA, ivec2( clamp( at, vec2( 0.0 ), size - 1.0 ) ), 0 ) * 255.0; lamp = B.rgb * B.rgb * 4.0; vec3 d = ( A.rgb - 128.0 ) / 20.0; float who = floor( id.a + 0.5 ), plaza = floor( who / 8.0 ), land = who - 8.0 * plaza, what = floor( texelFetch( uChartB, ivec2( clamp( at, vec2( 0.0 ), size - 1.0 ) ), 0 ).a * 2.55 + 0.5 );
#ifndef PLAIN
    // Between two lands the seam runs smoothly, not in steps of the chart.
    { vec2 g = at - 0.5, i = floor( g ), u = g - i; vec4 k; for ( int n = 0; n < 4; n ++ ) k[ n ] = floor( texelFetch( uChartA, ivec2( clamp( i + vec2( n & 1, n >> 1 ), vec2( 0.0 ), size - 1.0 ) ), 0 ).a * 255.0 + 0.5 ); if ( k.x != k.y || k.x != k.z || k.x != k.w ) { vec4 w = vec4( ( 1.0 - u.x ) * ( 1.0 - u.y ), u.x * ( 1.0 - u.y ), ( 1.0 - u.x ) * u.y, u.x * u.y ); float best = - 1.0; for ( int n = 0; n < 4; n ++ ) { float s = dot( w, vec4( equal( k, vec4( k[ n ] ) ) ) ); if ( s > best ) { best = s; who = k[ n ]; } } plaza = floor( who / 8.0 ); land = who - 8.0 * plaza; } }
#endif
    vec4 a = texture2D( uNoise, p / 7.3 ), b = texture2D( uNoise, p.yx / 61.0 + 0.3 ), c = texture2D( uNoise, p / 23.0 + 0.7 ); float lum = 0.62 + 0.55 * ( a.r - 0.5 ) + 0.55 * ( a.g - 0.5 ) + 0.35 * ( c.g - 0.5 ), ragged = ( a.g - 0.5 ) * 0.9 + ( c.g - 0.5 ) * 0.8;
    // Lawns with the stripes of the mower; the frontier is dry, the lagoon sandy.
    float dry = land > 3.5 && land < 4.5 ? 0.62 : 0.10, mown = land < 4.5 && land > 3.5 ? 0.0 : 0.075; vec3 g = mix( vec3( 0.075, 0.155, 0.028 ), vec3( 0.135, 0.215, 0.045 ), clamp( 0.5 + 1.2 * ( b.g - 0.5 ) + 0.6 * ( c.g - 0.5 ), 0.0, 1.0 ) ); g = mix( g, vec3( 0.33, 0.255, 0.115 ), clamp( dry + 1.2 * ( b.g - 0.5 ) * dry + 0.4 * ( c.g - 0.5 ) * dry, 0.0, 1.0 ) ); float stripe = sin( ( p.x * 0.8 + p.y * 0.6 ) * 1.05 ); g *= ( 0.62 + 0.70 * lum ) * ( 1.0 + mown * smoothstep( - 0.35, 0.35, stripe ) * smoothstep( 420.0, 120.0, dist ) );
    float steep = smoothstep( 0.80, 0.62, N.y ); if ( steep > 0.0 ) { float bed = texture2D( uNoise, vec2( 0.11, ( vWorld.y + 6.0 * b.g ) / 19.0 ) ).g; g = mix( g, mix( vec3( 0.23, 0.18, 0.13 ), vec3( 0.46, 0.38, 0.28 ), clamp( 1.3 * bed - 0.2 + 0.6 * ( a.g - 0.5 ), 0.0, 1.0 ) ), steep ); }
    // Worn earth along the paths; then sand, soil or ballast.
    g = mix( g, vec3( 0.205, 0.150, 0.088 ) * ( 0.7 + 0.6 * lum ), 0.55 * smoothstep( - 0.9, - 0.1, d.x + 0.35 * ragged ) );
    if ( d.z > - 1.5 ) { float w = fwidth( d.z ), e = d.z + 0.55 * ragged; vec3 s = what > 1.5 ? vec3( 0.36, 0.27, 0.165 ) * ( 0.75 + 0.45 * lum ) : what > 0.5 ? vec3( 0.72, 0.61, 0.42 ) * ( 0.86 + 0.26 * a.r ) : vec3( 0.255, 0.235, 0.215 ) * ( 0.55 + 0.95 * texture2D( uNoise, p / 1.3 ).r ); g = mix( g, s, smoothstep( - 0.25 - w, 0.25 + w, e ) ); }
    // Asphalt with a kerb.
    if ( d.y > - 1.0 ) { float w = fwidth( d.y ) + 0.004; vec3 s = vec3( 0.066, 0.067, 0.072 ) * ( 0.72 + 0.42 * a.r + 0.42 * b.g ); g = mix( g, vec3( 0.40, 0.39, 0.37 ) * ( 0.85 + 0.25 * a.r ), smoothstep( - 0.30 - w, - 0.30 + w, d.y ) ); g = mix( g, s, smoothstep( - w, w, d.y ) ); shine = 0.04 * step( 0.0, d.y ); }
    // Paths. Over a square its own circle is exact.
    float way = d.x; vec3 ring = vec3( 0.0 ); if ( plaza > 0.5 ) { vec4 P = uPlaza[ int( plaza + 0.5 ) ]; vec2 q = p - P.xy; float r = length( q ), on = P.z - r; if ( on > - 1.5 ) { ring = vec3( r, atan( q.y, q.x ), P.z ); way = on > 1.2 ? on : max( on, d.x > 1.4 ? d.x : on ); if ( on < 0.0 ) ring = vec3( 0.0 ); } }
    if ( way > - 0.6 ) { float w = fwidth( way ) + 0.003; if ( w > 1.0 ) w = 0.05; vec3 s = paving( land, p, ring, a, b ), e = borderOf( land ) * ( 0.85 + 0.3 * a.r ); float border = smoothstep( 0.42 + w, 0.42 - w, way ), join = lineOn( way - 0.42, 0.02 ) * smoothstep( 40.0, 10.0, dist ); s = mix( s, e, border ) * ( 1.0 - 0.5 * join );
        if ( land > 4.5 ) { float l = lineOn( way - 0.8, 0.045 ); s = mix( s, vec3( 0.30, 0.55, 0.62 ), l ); glow += vec3( 0.10, 0.62, 0.95 ) * l * uNight * 1.6; }
        // Wear and damp in large patches: no floor is one colour.
        s *= 0.90 + 0.22 * ( c.g - 0.5 ) * 2.0 + 0.10 * b.r; float on = smoothstep( - w, w, way ); g = mix( g, s, on ); shine = mix( shine, land > 4.5 ? 0.10 : 0.035, on ); }
    return g;
}
#endif

// ---- walls: style in vMat.y, seed in vMat.z; uv in metres on the face
vec3 wall( float style, vec3 c, vec2 p, vec4 a, inout float shine, inout vec3 glow, inout vec3 tint ) {
    float one, far_, j; vec4 b = LITE ? vec4( 0.5 ) : texture2D( uNoise, vec2( p.x / 2.6, p.y / 29.0 ) ); float dirt = 1.0 - 0.16 * smoothstep( 0.52, 0.85, b.g );
    if ( style < 1.5 ) { j = bond( p, vec2( 0.92, 0.46 ), 0.5, vec2( 0.012, 0.024 ), one, far_ ); return c * dirt * ( 0.90 + 0.22 * mix( 0.5, one, far_ ) + 0.22 * ( a.g - 0.5 ) ) * ( 1.0 - 0.36 * j ); }
    if ( style < 2.5 ) { j = bond( p, vec2( 0.44, 0.15 ), 0.5, vec2( 0.022, 0.06 ), one, far_ ); c *= dirt * mix( 1.0, 0.72 + 0.56 * one, far_ ) * ( 1.0 + 0.35 * ( a.g - 0.5 ) ); return mix( c, vec3( 0.55, 0.50, 0.44 ), j * 0.6 + 0.06 * ( 1.0 - far_ ) ); }
    if ( style < 3.5 ) { float q = p.y / 0.19, w = fwidth( q ), u = fract( q ); far_ = 1.0 - smoothstep( 0.25, 0.8, w ); return c * dirt * ( 1.0 - far_ * ( 0.34 * smoothstep( 0.20, 0.0, u ) - 0.05 * u ) ) * ( 0.94 + 0.14 * a.r + 0.08 * far_ * hash( vec2( floor( q ), 3.0 ) ) ); }
    if ( style < 4.5 ) return c * dirt * ( 0.92 + 0.22 * a.r * 0.6 + 0.16 * ( a.g - 0.5 ) );
    if ( style < 5.5 ) {      // half-timbered: posts, rails and braces before plaster
        vec2 s = vec2( 1.35, 1.7 ), q = p / s, i = floor( q ), u = ( fract( q ) - 0.5 ) * s; float w = fwidth( p.x ) + fwidth( p.y ), e = min( abs( abs( u.x ) - 0.675 ), abs( abs( u.y ) - 0.85 ) ), h = hash( i + vMat.z ), k = h < 0.35 ? abs( u.x * 0.78 - u.y * 0.62 ) : h < 0.7 ? abs( u.x * 0.78 + u.y * 0.62 ) : 9.0, on = max( smoothstep( 0.10 + w, 0.10 - w * 0.5, e ), smoothstep( 0.08 + w, 0.08 - w * 0.5, k ) ); return mix( c * dirt * ( 0.94 + 0.16 * a.r ), vec3( 0.075, 0.042, 0.024 ) * ( 0.8 + 0.6 * a.r ), on * 0.94 ); }
    if ( style < 6.5 ) {      // floors of a hotel: a window with a rim and a sill in each bay
        vec2 s = vec2( 3.05, 3.15 ), q = p / s, i = floor( q ), u = fract( q ) * s; vec2 w = fwidth( p ); far_ = 1.0 - smoothstep( 0.5, 1.6, max( w.x, w.y ) ); vec2 lo = vec2( 0.78, 0.75 ), hi = vec2( 2.27, 2.68 ), e = min( u - lo, hi - u ); float in_ = smoothstep( - w.x, w.x, e.x ) * smoothstep( - w.y, w.y, e.y ), rim = smoothstep( - 0.17 - w.x, - 0.17 + w.x, e.x ) * smoothstep( - 0.17 - w.y, - 0.17 + w.y, e.y ), h = hash( i + vMat.z * 1.7 ), bar = max( smoothstep( 0.045 + w.x, 0.045 - w.x * 0.5, abs( u.x - 1.525 ) ), smoothstep( 0.04 + w.y, 0.04 - w.y * 0.5, abs( u.y - 2.05 ) ) );
        c *= dirt * ( 0.94 + 0.14 * a.r ); c = mix( c, c * 0.80, smoothstep( 0.16 + w.y, 0.16 - w.y, u.y ) * 0.8 ); vec3 pane = mix( vec3( 0.035, 0.045, 0.060 ), vec3( 0.34, 0.27, 0.20 ), step( 0.72, h ) * 0.6 ); float lit = step( 0.38, fract( h * 7.3 ) ); c = mix( c, vec3( 0.80, 0.75, 0.66 ), rim ); c = mix( c, pane, in_ * ( 1.0 - bar ) ); shine = 0.62 * in_ * ( 1.0 - bar ); glow = mix( vec3( 1.0, 0.60, 0.26 ), vec3( 1.0, 0.78, 0.50 ), h ) * lit * uNight * in_ * ( 1.0 - 0.8 * bar ) * ( 0.75 + 0.5 * a.g ); return c; }
    if ( style < 7.5 ) {      // the haunted house: weathered boards
        float q = p.x / 0.24, w = fwidth( q ), u = fract( q ); far_ = 1.0 - smoothstep( 0.25, 0.8, w ); one = hash( vec2( floor( q ), floor( p.y / 3.1 + hash( vec2( floor( q ), 2.0 ) ) ) ) ); return c * ( 0.62 + 0.42 * mix( 0.5, one, far_ ) + 0.5 * ( texture2D( uNoise, vec2( p.x * 1.3, p.y * 0.11 ) ).r - 0.4 ) ) * ( 1.0 - 0.55 * far_ * smoothstep( 0.12, 0.0, min( u, 1.0 - u ) ) ) * dirt; }
    j = bond( p, vec2( 1.2, 2.4 ), 0.0, vec2( 0.012, 0.006 ), one, far_ ); shine = 0.16; return c * ( 0.95 + 0.10 * mix( 0.5, one, far_ ) ) * ( 1.0 - 0.5 * j );
}
// ---- water. The bed is not a surface of its own: what one sees of it is worked out here from the depth, which grows with the distance from the shore
// (vUvw.x). Modes: 0 lake, 1 river (flows along vUvw.y), 2 water in a trough or on a slide, 3 wave pool, 4 bowl, 5 a fall,
// 6 the trough of the flume (as the river, faster), 7 the same where it is white.
vec3 falling( float mode, vec3 V, vec3 light ) {
    float w = mode > 3.5 ? vMat.z / 10.0 : 0.0, e = mode > 3.5 ? min( vUvw.x, w - vUvw.x ) : 1.0, run = uTime * ( mode > 3.5 ? 5.2 : 6.0 ); vec4 a = texture2D( uNoise, vec2( vUvw.x / 1.9, ( vUvw.y - run ) / 9.0 ) ); float b = LITE ? a.r : texture2D( uNoise, vec2( vUvw.x / 0.7 + 0.4, ( vUvw.y - run * 1.25 ) / 6.0 ) ).g, k = 0.55 * a.g + 0.5 * b;
    float veil = k + 0.55 * smoothstep( 0.0, 0.30 * w + 0.15, e ) - 0.13 * vMat.w; if ( mode > 3.5 && veil < 0.86 ) discard;
    vec3 c = mix( mode > 3.5 ? vec3( 0.16, 0.34, 0.41 ) : vec3( 0.20, 0.46, 0.54 ), mode > 3.5 ? vec3( 0.70, 0.80, 0.84 ) : vec3( 0.86, 0.94, 0.97 ), smoothstep( 0.36, 0.66, k ) ); return c * light + skyAt( reflect( - V, normalize( vNorm + vec3( a.r - 0.5, b - 0.5, 0.0 ) ) ) ) * 0.06;
}
const vec4 FALLS[ ${FOAM.length} ] = vec4[ ${FOAM.length} ]( ${FOAM.map(v => `vec4( ${v.map(f).join(', ')} )`).join(', ')} );
// ---- the park in the water by night. The mirrored line of sight r is followed to the height of the lamps, where the chart tells how bright it is; to the plane
// through the castle, whose outline and coloured light are known; and to the last three bursts. Ripples (in r) break it all up. No second picture is drawn.
vec3 lampsAt( vec2 p ) { vec3 l = texture2D( uChartB, ( p - vec2( ${f(BOX[0])}, ${f(BOX[1])} ) ) / ( ${f(TEXEL)} * vec2( ${f(CW)}, ${f(CH)} ) ) ).rgb; l *= l * 4.0; return l * l; }
vec3 mirrored( vec2 p, vec3 r, float still ) {
    float flat_ = max( length( r.xz ), 0.02 ); vec2 h = r.xz / flat_; float slope = max( r.y, 0.045 ) / flat_; vec3 sum = lampsAt( p + h * min( 3.7 / slope, 75.0 ) ) * vec3( 0.95, 0.86, 0.76 ); if ( ! LITE ) sum += lampsAt( p + h * min( 6.5 / slope, 90.0 ) ) * 0.5;
#ifndef MOVER
    if ( still > 0.5 ) { vec2 d = uCastle.xz - p; float along = dot( d, h ); if ( along > 8.0 && along < 190.0 ) { float u = abs( d.x * h.y - d.y * h.x ), y = r.y / flat_ * along + vWorld.y - uCastle.y, w = y < 19.0 ? mix( 15.0, uCastle.w, abs( h.y ) ) : y < 33.0 ? 14.0 - 0.35 * ( y - 19.0 ) : y < 47.0 ? 5.0 : 5.6 * ( 63.0 - y ) / 16.0, on = smoothstep( 1.2, - 0.6, u - w ) * step( 0.0, y ); vec2 q = p + h * along - uCastle.xz; vec3 lit = mix( vec3( 0.30, 0.22, 0.13 ), washed( vec3( q.x, y, q.y ), vec3( 0.0, 0.0, 1.0 ) ) * 0.95, uStage ); lit += vec3( 0.7, 0.5, 0.25 ) * smoothstep( 0.72, 0.9, sin( u * 1.15 ) * sin( y * 0.95 ) ); sum += lit * on * 1.25; } }
#endif
    if ( ! LITE || still > 0.5 ) for ( int n = 0; n < 3; n ++ ) if ( uBurst[ n ].w > 0.01 ) { float c = max( dot( r, normalize( uBurst[ n ].xyz - vWorld ) ), 0.0 ); sum += uBurstTone[ n ] * uBurst[ n ].w * ( 1.5 * pow( c, 90.0 ) + 0.30 * pow( c, 12.0 ) ); }
    return sum;
}
// Light under the water: a hem along the shore, and in the lake by the castle rings of changing colours under the fountains.
vec3 sunken( vec2 p, vec3 tone, float t, float ripple ) {
    vec3 c = ( tone * 0.95 + vec3( 0.0, 0.08, 0.09 ) ) * ( exp( - max( t - 0.3, 0.0 ) * 0.55 ) + 0.10 ) * ( 0.55 + 0.9 * ripple ); vec2 d = p - vec2( ${f(LAKES[0].x)}, ${f(LAKES[0].z)} );
    if ( uStage > 0.0 && abs( d.x ) < ${f(LAKES[0].rx)} && abs( d.y ) < ${f(LAKES[0].rz)} ) { float a = atan( d.y, d.x ), r1 = ( length( d / vec2( 9.0, 6.5 ) ) - 1.0 ) * 7.5, r2 = ( length( d / vec2( 32.0, 17.0 ) ) - 1.0 ) * 22.0, l = length( d ); vec3 one = 0.5 + 0.5 * cos( 6.2832 * ( uTime * 0.045 + vec3( 0.0, 0.33, 0.67 ) ) ), two = 0.5 + 0.5 * cos( a * 2.0 - uTime * 0.6 + 6.2832 * vec3( 0.55, 0.88, 0.22 ) ); c += uStage * ( 0.55 + 0.9 * ripple ) * ( one * ( 0.75 * exp( - r1 * r1 * 0.11 ) + 0.6 * exp( - l * l * 0.10 ) ) + two * 0.55 * exp( - r2 * r2 * 0.09 ) ); }
    // In the other lakes: lamps on the bed, 14 m apart, each of its own colour, that breathe.
    else { vec2 g = p / 14.0, i = floor( g ), u = g - i - 0.5 + 0.10 * ( ripple - 0.4 ); float h = hash( i ); c += ( 0.45 + 0.9 * ripple ) * ( 0.75 + 0.25 * sin( uTime * 0.7 + h * 40.0 ) ) * exp( - dot( u, u ) * 21.0 ) * smoothstep( 1.0, 5.0, t ) * ( h < 0.34 ? vec3( 0.95, 0.42, 0.10 ) : h < 0.67 ? vec3( 0.10, 0.75, 0.62 ) : vec3( 0.62, 0.20, 0.85 ) ) * 0.85; }
    return c;
}
vec3 water( float mode, vec3 tone, vec3 V, vec3 light, float shadow, float dist ) {
    float race = 0.0, churn = 0.0; if ( mode > 5.5 ) { race = 1.0; churn = clamp( vMat.y - 6.0, 0.0, 1.0 ); mode = 1.0; }
    if ( mode > 1.5 && mode < 2.5 || mode > 4.5 ) return falling( mode, V, light );
    bool river = mode > 0.5 && mode < 1.5, pool = mode > 2.5 && mode < 3.5, tiled = river || pool; vec2 p = vWorld.xz, q = river ? vec2( vUvw.y - uTime * mix( 0.75, 2.2, race ), vMat.z / 18.0 ) : p, o = river ? vec2( - 0.02, 0.012 ) * uTime : vec2( 0.045, 0.030 ) * uTime; float t = vUvw.x, near = 1.0 / ( 1.0 + dist * 0.012 );
    // Ripples of three sizes that run across each other.
    vec2 A = texture2D( uNoise, q / 6.1 + o ).rg, B = texture2D( uNoise, q.yx / 3.3 - o * 1.7 ).gr, s = A + B - vec2( 0.93, 0.93 ); if ( ! LITE ) s += 0.7 * ( texture2D( uNoise, q / 1.45 + o.yx * 2.6 ).rg - vec2( 0.45, 0.47 ) ) * smoothstep( 60.0, 12.0, dist );
    s *= 1.0 + 0.5 * race; vec3 N = vec3( s.x * 0.34, 1.0, s.y * 0.34 ); float foam = 0.0, crest = 0.0; if ( pool ) { float f = vWorld.z * 0.62 + uTime * 1.5 + 0.8 * A.x; crest = smoothstep( 0.80, 1.0, sin( f ) ); N.z += 0.20 * cos( f ); }
    // White water: a broken hem at the shore, and rings and froth under a fall.
    if ( mode < 3.5 ) { foam = 0.55 * smoothstep( 0.50 + 0.30 * sin( uTime * 0.8 + 3.0 * A.y + q.x * 0.7 ), 0.0, t ) * smoothstep( 0.40, 0.62, 0.55 * A.x + 0.5 * B.y + 0.10 ); if ( pool ) foam = max( foam, crest * smoothstep( 0.42, 0.62, 0.5 * A.y + 0.5 * B.x + 0.12 ) * smoothstep( 6.0, 1.0, t ) + foam );
        if ( race > 0.5 ) { float u = vUvw.y - uTime * 2.6, x = vMat.z / 18.0, k = 0.62 * texture2D( uNoise, vec2( u / 8.0, x / 1.5 ) ).r + 0.38 * texture2D( uNoise, vec2( ( u - uTime * 0.7 ) / 2.4, x / 0.7 + 0.3 ) ).g; foam = max( 0.85 * smoothstep( mix( 0.62, 0.43, churn ), mix( 0.74, 0.62, churn ), k ), 0.7 * smoothstep( 0.24, 0.02, t ) * smoothstep( 0.36, 0.56, k ) ); }
        for ( int n = 0; n < ${FOAM.length}; n ++ ) { vec2 r = p - FALLS[ n ].xy; r.x = sign( r.x ) * max( 0.0, abs( r.x ) - FALLS[ n ].z ); float l = length( r ), R = FALLS[ n ].w; if ( l < R ) { float k = 1.0 - l / R; foam = max( foam, smoothstep( 0.62, 0.30, 1.0 - k * k + 0.55 * ( A.x - B.x ) + 0.1 * sin( l * 4.0 - uTime * 7.0 ) ) ); N.xz += r / max( l, 0.1 ) * 0.22 * k * sin( l * 4.0 - uTime * 7.0 ); } } }
    N = normalize( N ); float facing = clamp( dot( N, V ), 0.0, 1.0 ), fres = min( 0.62, 0.025 + 0.975 * pow( 1.0 - facing, 5.0 ) );
    // The bed, seen through the ripples: sand and pebbles, or the pale floor of a pool, with the net of light that the waves throw on it.
    float deep = mode > 3.5 ? 0.35 : vMat.w / 80.0, h = mode > 3.5 ? 0.35 : race > 0.5 ? deep * smoothstep( 0.0, 0.4, t ) : clamp( ( t - 0.17 ) * 0.42, 0.02, deep ), way = h * ( 1.0 + 0.8 * ( 1.0 - V.y ) ); vec2 at = p - V.xz / max( V.y, 0.28 ) * h * 0.72 + s * h * 0.55; vec4 g = texture2D( uNoise, at / 2.6 ); vec3 bed = tiled || mode > 3.5 ? vec3( 0.42, 0.48, 0.43 ) * ( 0.84 + 0.30 * g.r ) : mix( vec3( 0.30, 0.25, 0.16 ), vec3( 0.52, 0.45, 0.31 ), smoothstep( 0.25, 0.75, g.r ) ) * ( 0.70 + 0.5 * g.g );
    vec3 sun = light; if ( ! LITE ) { float c = abs( texture2D( uNoise, at / 3.1 + o * 2.0 ).g - texture2D( uNoise, at.yx / 2.7 - o * 2.3 ).g ); sun += uSunCol * SUNTONE * shadow * max( uSunDir.y, 0.0 ) * smoothstep( 0.10, 0.0, c ) * ( 0.45 * smoothstep( 0.05, 0.45, h ) ) * smoothstep( 80.0, 25.0, dist ); }
    vec3 clear = exp( - way * ( vec3( 1.0 ) - tone ) * ( tiled ? 2.3 : 3.0 ) ), body = tone * tone * ( tiled ? 0.45 : 0.36 ); vec3 c = bed * sun * clear + body * light * ( 1.0 - clear.g ) * ( 0.80 + 0.30 * ( A.y + B.y ) );
    // The sky, and near the horizon the trees round the water.
    vec3 r = reflect( - V, N ); r.y = abs( r.y ); vec3 sky = min( skyAt( r ), vec3( 2.2 ) ); if ( mode < 3.5 ) sky = mix( sky, vec3( 0.075, 0.115, 0.045 ) * light, 0.62 * smoothstep( 0.20, 0.03, r.y + 0.10 * ( A.x - 0.45 ) ) );
    c = mix( c, sky * vec3( 0.66, 0.80, 0.92 ), fres ); if ( ! LITE ) c += uSunCol * shadow * 2.2 * pow( max( dot( N, normalize( uSunDir + V ) ), 0.0 ), 260.0 ) * near;
    if ( uNight > 0.02 ) c += uNight * ( mirrored( p, r, mode < 0.5 ? 1.0 : 0.0 ) * ( 0.17 + 0.95 * fres ) + ( mode < 0.5 || mode < 1.5 && ! LITE ? sunken( p, tone, t, A.x + B.y - 0.45 ) * ( 1.0 - fres ) * ( river ? 0.24 : 0.55 ) : vec3( 0.0 ) ) );
    return mix( c, vec3( 0.84, 0.90, 0.92 ) * light, clamp( foam, 0.0, 0.92 ) ) + ( body * 0.5 + 0.02 * tone ) * uNight * ( tiled || mode > 3.5 ? 0.42 : 0.20 );
}
// ---- rock: vMat = (kind, style, moss, light in the clefts). Grain and relief from the photograph textures/polyhaven/rock_face, seen from the side that
// faces most (phones) or from two; beds by height for the frontier.
vec3 rock( float style, vec3 c, float dist, inout vec3 N ) {
    vec3 n = abs( N ); vec2 q = n.x > n.z ? vec2( vWorld.z * sign( N.x ), vWorld.y ) : vec2( - vWorld.x * sign( N.z ), vWorld.y ); float up = smoothstep( 0.62, 0.86, n.y ); vec4 a = texture2D( uRock, q / 5.2 ), top = texture2D( uRock, vWorld.xz / 5.2 ); a = mix( a, top, up ); vec4 b = LITE ? a : mix( texture2D( uRock, q / 1.35 + 0.37 ), texture2D( uRock, vWorld.xz / 1.35 ), up ); vec4 m = texture2D( uNoise, vec2( vWorld.x + vWorld.z, vWorld.z - vWorld.x ) / 31.0 );
    float fine = LITE ? 0.0 : smoothstep( 55.0, 12.0, dist ), y = vWorld.y + 1.7 * ( m.g - 0.5 ) + 0.9 * ( a.a - 0.5 ); vec2 s = ( a.rg - 0.5 ) * 1.5 + ( b.rg - 0.5 ) * 1.3 * fine; float lum = ( 0.42 + 1.12 * a.b ) * mix( 1.0, 0.55 + 0.88 * b.b, 0.75 * fine );
    if ( style > 0.5 && style < 1.5 ) { float w = max( fwidth( y ), 0.001 ), f = texture2D( uNoise, vec2( 0.13, y / 38.0 ) ).g, k = texture2D( uNoise, vec2( 0.61, y / 13.0 ) ).r, i = floor( y / 1.65 ), one = mix( hash( vec2( i, 3.0 ) ), hash( vec2( i + 1.0, 3.0 ) ), smoothstep( 0.90 - w * 0.6, 0.90 + w * 0.6, fract( y / 1.65 ) ) ); vec3 d = mix( vec3( 0.43, 0.115, 0.055 ), vec3( 0.66, 0.27, 0.115 ), smoothstep( 0.25, 0.75, 0.6 * one + 0.5 * f ) ); d = mix( d, vec3( 0.80, 0.56, 0.345 ), smoothstep( 0.80, 0.86, one ) ); d = mix( d, vec3( 0.30, 0.075, 0.045 ), smoothstep( 0.14, 0.09, one ) * 0.7 ); c = d * ( 0.84 + 0.32 * k ); }
    else c *= 0.80 + 0.40 * smoothstep( 0.3, 0.7, texture2D( uNoise, vec2( 0.31, y / 9.0 ) ).g ) * ( style > 1.5 ? 1.0 : 0.6 );
    c *= lum * ( vMat.w > 0.5 ? vMat.w / 255.0 : 1.0 ) * 1.12; float moss = vMat.z / 255.0; c = mix( c, style > 0.5 && style < 1.5 ? vec3( 0.52, 0.25, 0.12 ) * lum : vec3( 0.105, 0.155, 0.040 ) * ( 0.6 + 0.7 * b.b ), moss * smoothstep( 0.45, 0.85, N.y ) * smoothstep( 0.35, 0.60, m.g + 0.4 * ( a.a - 0.5 ) + 0.15 ) );
    vec3 side = n.x > n.z ? vec3( 0.0, 0.0, sign( N.x ) ) : vec3( - sign( N.z ), 0.0, 0.0 ); N = normalize( N - ( mix( side * s.x + vec3( 0.0, s.y, 0.0 ), vec3( s.x, 0.0, s.y ), up ) ) * smoothstep( 260.0, 40.0, dist ) ); return c;
}
void main() {
    float kind = floor( vMat.x + 0.5 ), dist = length( vView ), shine = 0.0, one, far_, j, shadow = getShadowMask(); vec3 N = normalize( vNorm ), V = normalize( cameraPosition - vWorld ), c = vTone.rgb * vTone.rgb, glow = vec3( 0.0 ), tint = vec3( 1.0 ), lamp = WARM * vTone.a * 0.85; vec2 p = vUvw; vec4 a = texture2D( uNoise, p / 3.7 );
#ifndef MOVER
    if ( kind < 0.5 ) { c = floor_( N, dist, lamp, shine, glow ); if ( ! LITE && dist < 90.0 ) { vec2 q = vWorld.xz / 3.7; float h = texture2D( uNoise, q ).g; N = normalize( N + vec3( h - texture2D( uNoise, q + vec2( 0.02, 0.0 ) ).g, 0.0, h - texture2D( uNoise, q + vec2( 0.0, 0.02 ) ).g ) * 1.2 * smoothstep( 90.0, 25.0, dist ) ); } }
    else
#endif
    if ( kind < 1.5 ) { shine = 0.10 + 0.50 * vMat.y / 255.0; c *= 0.96 + 0.08 * a.r; }
    else if ( kind < 2.5 ) { shine = 0.25 + 0.65 * vMat.y / 255.0; tint = mix( vec3( 1.0 ), c * 2.0, 0.65 ); c *= 0.62 + 0.20 * a.r; }
    else if ( kind < 3.5 ) { float g = texture2D( uNoise, vec2( p.x * 0.13, p.y * 2.1 ) ).r; c *= 0.68 + 0.42 * g + 0.22 * ( a.g - 0.5 ); }
    else if ( kind < 4.5 ) c = wall( vMat.y, c, p, a, shine, glow, tint );
    else if ( kind < 5.5 ) {
        if ( vMat.y < 0.5 ) { vec2 q = p / vec2( 0.34, 0.27 ), w = fwidth( q ); float r = floor( q.y ); far_ = 1.0 - smoothstep( 0.25, 0.9, max( w.x, w.y ) ); q.x += 0.5 * mod( r, 2.0 ); vec2 u = fract( q ); float bow = u.x - 0.5, y = u.y - 1.3 * bow * bow; if ( y < 0.0 ) { r -= 1.0; q.x += 0.5; } one = hash( vec2( floor( q.x ), r ) ); c *= mix( 1.0, ( 0.78 + 0.44 * one ) * ( y < 0.0 ? 0.84 : 0.60 + 0.40 * smoothstep( 0.0, 0.18 + w.y, y ) ), far_ ) * ( 1.0 + 0.35 * ( a.g - 0.5 ) ); shine = vMat.z / 255.0 * 0.35; }
        else if ( vMat.y < 1.5 ) { float q = p.x / 0.5, w = fwidth( q ), u = abs( fract( q ) - 0.5 ); c *= ( 0.94 + 0.12 * a.r ) * ( 1.0 - 0.38 * smoothstep( 0.44 - w, 0.5, u ) * ( 1.0 - smoothstep( 0.3, 0.9, w ) ) ); shine = 0.10 + vMat.z / 255.0 * 0.5; }
        else { float g = texture2D( uNoise, vec2( p.x * 1.9, p.y * 0.16 ) ).r, u = fract( p.y / 0.75 ); c *= ( 0.58 + 0.75 * g ) * ( 0.80 + 0.25 * smoothstep( 0.0, 0.25, u ) ); }
    }
    else if ( kind < 6.5 ) {
        float mode = floor( vMat.z + 0.5 ), seed = vMat.y; if ( mode > 2.5 ) { if ( mod( floor( gl_FragCoord.x ) + floor( gl_FragCoord.y ), 2.0 ) < 0.5 ) discard; c = vec3( 0.30, 0.38, 0.40 ); shine = 0.7; }
        else if ( mode > 1.5 ) { c *= 0.25; shine = 0.95; }
        else { float lit = mode > 0.5 ? 0.75 : step( 0.22, hash( vec2( seed, 7.0 ) ) ), up = smoothstep( 3.2, 0.0, p.y ); shine = 0.55; c = c * 0.35 + vec3( 0.02, 0.026, 0.034 ); glow = mix( vec3( 1.0, 0.58, 0.24 ), vec3( 1.0, 0.76, 0.48 ), hash( vec2( seed, 3.0 ) ) ) * lit * uNight * ( 0.70 + 0.35 * up ) * ( 0.75 + 0.5 * a.g ); if ( vTone.g > vTone.r * 1.25 && vTone.g > vTone.b * 1.1 ) glow = vec3( 0.30, 1.0, 0.36 ) * uNight * ( 0.45 + 0.35 * sin( uTime * 1.9 + seed ) * sin( uTime * 3.1 ) ); }
    }
    else if ( kind < 7.5 ) { float k = vMat.y / 255.0, s = 1.0; if ( vMat.z > 1.5 ) s = 0.72 + 0.28 * sin( uTime * 1.6 + vWorld.x * 0.2 ); else if ( vMat.z > 0.5 ) s = step( 0.5, fract( uTime * 0.8 ) ); glow = c * k * s * ( 0.30 + 2.6 * uNight ); c *= 0.75; shine = 0.12; }
    else if ( kind < 8.5 ) { vec4 t = texture2D( uSigns, p, - 0.4 ); c = t.rgb; glow = c * uNight * ( 0.42 + 0.6 * vMat.y / 255.0 ); shine = 0.05; }
    else if ( kind < 9.5 ) { if ( vMat.y > 0.5 ) { float q = p.x * vMat.y / TURN, w = fwidth( q ), u = abs( fract( q ) - 0.5 ) * 2.0; if ( w > 0.7 ) { u = 0.5; w = 1.0; } c = mix( c, vec3( 0.80, 0.77, 0.70 ), smoothstep( 0.5 - w, 0.5 + w, u ) ); } c *= 0.90 + 0.16 * a.r; glow = c * 0.22 * uNight * vTone.a + c * uSunCol * 0.10 * max( dot( - N, uSunDir ), 0.0 ); }
    else if ( kind < 10.5 ) { vec3 light = uSky * 1.25 + uSunCol * SUNTONE * ( 0.25 + 0.75 * max( uSunDir.y, 0.0 ) * shadow ) + ( lamp * 1.4 + vec3( 0.02, 0.028, 0.04 ) ) * uNight; gl_FragColor = vec4( water( floor( vMat.y + 0.5 ), vTone.rgb, V, light, shadow, dist ) + uFlash * vec3( 0.10, 0.07, 0.10 ), 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
        return; }
    else if ( kind < 11.5 ) c = rock( floor( vMat.y + 0.5 ), c, dist, N );
    else if ( kind < 12.5 ) { vec2 q = abs( N.y ) > 0.6 ? vWorld.xz : abs( N.x ) > abs( N.z ) ? vWorld.zy : vWorld.xy; vec4 r = texture2D( uNoise, q / 1.7 ), s = texture2D( uNoise, q.yx / 0.83 + 0.3 ); float k = smoothstep( 70.0, 20.0, dist ); c *= mix( 0.92, 0.38 + 0.80 * r.r + 0.42 * s.r, 0.35 + 0.65 * k ) * ( 0.86 + 0.28 * r.g ); if ( ! LITE ) N = normalize( N + ( vec3( r.r, s.r, r.g ) - 0.5 ) * 0.7 * k ); }
    else if ( kind < 13.5 ) {      // a bed: blooms over leaves, in drifts
        vec2 q = vWorld.xz / 0.17, w = fwidth( q ), i = floor( q ), u = fract( q ) - 0.5; float h = hash( i + vMat.y ), k = 1.0 - smoothstep( 0.35, 1.1, max( w.x, w.y ) ), drift = texture2D( uNoise, vWorld.xz / 5.0 + vMat.y * 0.13 ).g, on = step( 0.30, h + 0.55 * ( drift - 0.5 ) ) * smoothstep( 0.52, 0.34, length( u + ( vec2( h, fract( h * 9.7 ) ) - 0.5 ) * 0.35 ) ); on = mix( 0.62, on, k ); vec3 leaf = vec3( 0.045, 0.110, 0.022 ) * ( 0.55 + 0.9 * a.r ); c = mix( leaf, c * ( 0.80 + 0.45 * mix( 0.5, fract( h * 5.1 ), k ) ), on ); N = normalize( N + vec3( h - 0.5, 0.4, fract( h * 3.7 ) - 0.5 ) * 0.5 * k ); }
#ifndef MOVER
    else if ( kind < 14.5 ) { vec4 b = texture2D( uNoise, p.yx / 23.0 + 0.7 ); if ( vMat.y < 0.5 ) { j = bond( p, vec2( 0.95, 0.40 ), 0.5, vec2( 0.012, 0.03 ), one, far_ ); c *= ( 0.90 + 0.18 * mix( 0.5, one, far_ ) + 0.16 * ( a.g - 0.5 ) ) * ( 1.0 - 0.35 * j ); } else if ( vMat.y < 1.5 ) { float q = p.x / 1.8, w = fwidth( q ); c *= ( 0.86 + 0.24 * a.r + 0.10 * ( b.g - 0.5 ) ) * ( 1.0 - 0.3 * smoothstep( 0.49 - w, 0.5, abs( fract( q ) - 0.5 ) ) * smoothstep( 0.6, 0.2, w ) ); } else c = paving( vMat.y - 2.0, vWorld.xz, vec3( 0.0 ), a, b ); shine = 0.03; }
    else if ( kind < 15.5 ) c = vec3( 0.066, 0.067, 0.072 ) * ( 0.8 + 0.5 * a.r );
#endif
    else if ( kind < 16.5 ) {
        if ( vMat.y < 1.5 ) { j = bond( p, vec2( 2.8, 0.19 ), 0.5, vec2( 0.003, 0.05 ), one, far_ ); c *= ( 0.80 + 0.36 * mix( 0.5, one, far_ ) ) * ( 0.80 + 0.36 * texture2D( uNoise, p * vec2( 0.13, 2.1 ) ).r ) * ( 1.0 - 0.5 * j ); shine = 0.05; }
        else if ( vMat.y < 2.5 ) { vec2 q = p / 0.9, w = fwidth( q ); float k = near_( w ); c = mix( c, mod( floor( q.x ) + floor( q.y ), 2.0 ) < 0.5 ? c : vec3( 0.78, 0.75, 0.68 ), mix( 0.5, 1.0, k ) ); shine = 0.14; }
        else if ( vMat.y < 3.5 ) { vec2 q = p / 0.16, w = fwidth( q ); float k = near_( w ), t = mod( floor( q.x ) + floor( q.y ), 2.0 ) < 0.5 ? abs( fract( q.x ) - 0.5 ) : abs( fract( q.y ) - 0.5 ); c *= 0.82 + 0.16 * a.r + 0.22 * k * smoothstep( 0.18, 0.08, t ); shine = 0.22; }
        else { c *= 0.90 + 0.16 * a.r; shine = 0.10; }
    }
    else if ( kind < 17.5 ) {      // lattice, trusses, wire: holes in a sheet
        float w = max( fwidth( p.x ), fwidth( p.y ) ), t; if ( vMat.y < 0.5 ) { vec2 q = abs( fract( vec2( p.x + p.y, p.x - p.y ) / 2.4 ) - 0.5 ) * 2.4; t = min( min( q.x, q.y ) - 0.10, abs( fract( p.y / 2.6 ) - 0.5 ) * 2.6 - 0.10 ); } else if ( vMat.y < 1.5 ) { vec2 q = abs( fract( vec2( p.x + p.y, p.x - p.y ) / 3.0 ) - 0.5 ) * 3.0; t = min( min( q.x, q.y ) - 0.09, abs( fract( p.y / 3.0 ) - 0.5 ) * 3.0 - 0.10 ); } else { vec2 q = abs( fract( vec2( p.x + p.y, p.x - p.y ) / 0.16 ) - 0.5 ) * 0.16; t = min( q.x, q.y ) - 0.006; }
        float on = clamp( 0.5 - t / max( w, 0.001 ), 0.0, 1.0 ), mean = vMat.y > 1.5 ? 0.30 : 0.34; on = mix( on, mean, smoothstep( 0.15, 0.9, w * ( vMat.y > 1.5 ? 12.0 : 0.8 ) ) ); if ( on < 0.5 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) >= on ) discard; c *= 0.85 + 0.25 * a.r; shine = 0.10; }
    else { c *= 0.86 + 0.20 * a.r; c *= 1.0 - 0.25 * smoothstep( 0.5, 0.8, texture2D( uNoise, vWorld.xz / 2.3 ).g ); }
    vec3 light = mix( uGround, uSky, 0.5 * N.y + 0.5 ) * 1.2 + uSunCol * SUNTONE * ( 0.07 + max( dot( N, uSunDir ), 0.0 ) * shadow ) + ( lamp * 1.7 + WARM * 0.012 + vec3( 0.024, 0.032, 0.050 ) ) * uNight + uFlash * vec3( 0.10, 0.075, 0.10 ) * ( 0.4 + 0.6 * max( N.y, 0.0 ) );
#ifndef MOVER
    if ( uStage > 0.0 && kind > 0.5 ) { vec3 q = vec3( vWorld.x - uCastle.x, vWorld.y - uCastle.y, vWorld.z - uCastle.z ); if ( abs( q.x ) < uCastle.w + 3.0 && abs( q.z ) < 19.0 && q.y > - 0.4 ) { float on = uStage * uNight; light = light * ( 1.0 - 0.80 * on ) + washed( q, N ) * 0.66 * on;
        // The gilt of arches, gable, ridges and the rims of the roofs is lit from within: a light runs up along it.
        if ( kind > 1.5 && kind < 2.5 && vTone.r > vTone.b * 2.0 ) glow += vec3( 1.0, 0.56, 0.16 ) * on * ( 0.34 + 0.40 * smoothstep( 0.2, 1.0, sin( q.y * 0.42 - uTime * 2.4 ) ) ); } }
#endif
    light += headlights( vView, normalize( ( viewMatrix * vec4( N, 0.0 ) ).xyz ), 0.0 ); c = c * light + glow;
    if ( shine > ( LITE ? 0.09 : 0.0 ) ) { float g = 1.0 - max( dot( N, V ), 0.0 ), g2 = g * g; c += min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ) * tint * shine * ( 0.22 + 0.78 * g2 * g2 ); }
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

// ---- leaves: the corners are lit, the picture is cut out of its sheet
const LEAF_VERT = `
attribute vec4 aMat; uniform vec3 uWind;
${HEAD}
varying vec3 vLight, vView; varying vec3 vCut;
#include <common>
#include <fog_pars_vertex>
#include <lights_pars_begin>
${SPOT}
void main() {
    vec3 p = position, N = normalize( normal ); float flex = aMat.y / 255.0, d = distance( p, cameraPosition ), w = uWind.z * ( 1.0 - smoothstep( 60.0, 110.0, d ) ), gust = sin( uTime * 0.55 + p.x * 0.021 + p.z * 0.017 ) * 0.5 + 0.5;
    p += flex * w * vec3( sin( uTime * 1.9 + p.y * 1.7 + p.x ), 0.9 * sin( uTime * 2.3 + p.x * 1.9 + p.z * 1.6 ), cos( uTime * 1.7 + p.y * 1.3 + p.z ) ) * ( 0.035 + 0.055 * gust );
    vec4 mvPosition = viewMatrix * vec4( p, 1.0 ); vView = mvPosition.xyz; vCut = vec3( uv, aMat.x > 20.5 ? 1.0 : 0.0 ); vec3 V = normalize( cameraPosition - p ), c = color.rgb * color.rgb * 2.0; float sun = dot( N, uSunDir ), key = clamp( sun * 0.62 + 0.38, 0.0, 1.0 ), through = pow( clamp( dot( - V, uSunDir ), 0.0, 1.0 ), 4.0 );
    vLight = c * ( uSunCol * SUNTONE * ( key * key * 1.12 + through * 0.40 ) + mix( uGround, uSky, 0.5 * N.y + 0.5 ) * 1.4 + ( vec3( 0.026, 0.037, 0.054 ) + WARM * ( 0.012 + color.a * 0.95 ) ) * uNight + uFlash * vec3( 0.09, 0.07, 0.09 ) );
    if ( uNight > 0.02 ) vLight += c * headlights( vView, normalize( ( viewMatrix * vec4( N, 0.0 ) ).xyz ), 0.8 );
    gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const LEAF_FRAG = `
uniform sampler2D uSheet, uFar; uniform float uSoft, uNight; varying vec3 vLight, vView; varying vec3 vCut;
#include <common>
#include <fog_pars_fragment>
void main() {
#ifdef PLAIN
    vec4 t = vCut.z > 0.5 ? texture2D( uFar, vCut.xy, - 0.35 ) : texture2D( uSheet, vCut.xy, - 0.35 ); if ( t.a < 0.5 ) discard; float a = 1.0;
#else
    vec2 dx = dFdx( vCut.xy ) * 1024.0, dy = dFdy( vCut.xy ) * 1024.0; float level = min( 5.0, max( 0.0, 0.5 * log2( max( max( dot( dx, dx ), dot( dy, dy ) ), 1.0 ) ) - 0.35 ) ); vec4 t = vCut.z > 0.5 ? textureLod( uFar, vCut.xy, level ) : textureLod( uSheet, vCut.xy, level );
    vec3 flat_ = normalize( cross( dFdx( vView ), dFdy( vView ) ) ); t.a *= mix( 0.45, 1.0, smoothstep( 0.06, 0.30, abs( dot( flat_, normalize( vView ) ) ) ) );
    float a = clamp( ( t.a - 0.5 ) / max( fwidth( t.a ), 0.04 ) + 0.5, 0.0, 1.0 ); if ( a < ( uSoft > 0.5 ? 0.05 : 0.5 ) ) discard; if ( uSoft < 0.5 ) a = 1.0;
#endif
    gl_FragColor = vec4( t.rgb * vLight + vec3( 0.0022, 0.0030, 0.0042 ) * uNight, a );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
// ---- shadows, in the shadow map only
const SHADE_VERT = `
attribute vec4 aMat;
#ifdef MOVER
${BONES}
#endif
varying vec3 vCut;
void main() { vec4 p = vec4( position, 1.0 ); vCut = vec3( uv, aMat.x );
#ifdef MOVER
    int bone = int( aMat.z + 256.0 * aMat.w + 0.5 ) * 3; p = vec4( dot( row_( bone ), p ), dot( row_( bone + 1 ), p ), dot( row_( bone + 2 ), p ), 1.0 );
#endif
#ifdef THIN
    p.xyz -= normalize( normal ) * 0.08;
#endif
    gl_Position = projectionMatrix * viewMatrix * p; }`, SHADE_FRAG = `
uniform sampler2D uFar; varying vec3 vCut;
#include <packing>
void main() {
#ifdef LEAFY
    if ( textureLod( uFar, vCut.xy, 1.0 ).a < 0.5 ) discard;
#endif
    gl_FragColor = packDepthToRGBA( gl_FragCoord.z ); }`;

export function createMaterials(T, plain) {
    const P = [new T.Vector4(), ...PLAZAS.map(p => new T.Vector4(p.x, p.z, p.r, p.land))], col = (r, g, b) => ({ value: new T.Color(r, g, b) }), S = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: col(0, 0, 0), uSky: col(0.3, 0.3, 0.3), uGround: col(0.1, 0.1, 0.1), uHorizon: col(0.6, 0.6, 0.6), uZenith: col(0.2, 0.3, 0.6), uNight: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uStage: { value: 0 }, uBurst: { value: [0, 1, 2].map(() => new T.Vector4()) }, uBurstTone: { value: [0, 1, 2].map(() => new T.Vector3()) }, uCastle: { value: new T.Vector4(0, 0, 0, 0) }, uPixels: { value: 800 }, uHidden: { value: -1 }, uSoft: { value: 0 }, uWind: { value: new T.Vector3(0.83, 0.55, 1) }, uPlaza: { value: P } };
    for (const k of ['uNoise', 'uSigns', 'uChartA', 'uChartB', 'uRock', 'uBones', 'uSheet', 'uFar']) S[k] = { value: null };
    const make = (name, vert, frag, defines = {}, more = {}) => new T.ShaderMaterial({ name: 'W2 park ' + name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, T.UniformsLib.lights]), ...S }, vertexShader: vert, fragmentShader: frag, lights: true, fog: true, vertexColors: true, defines: { ...(plain ? { PLAIN: 1 } : {}), ...defines }, ...more }), shade = (name, defines) => new T.ShaderMaterial({ name: 'W2 park shade ' + name, uniforms: S, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, side: T.DoubleSide, defines });
    return { shared: S, solid: make('solid', VERT, FRAG), mover: make('mover', VERT, FRAG, { MOVER: 1 }), leaf: make('leaf', LEAF_VERT, LEAF_FRAG, {}, { side: T.DoubleSide }), bulk: shade('solid', { THIN: 1 }), moving: shade('mover', { MOVER: 1 }), leafy: shade('leaf', { LEAFY: 1 }), ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) };
}
const once = t => { t.onUpdate = () => { t.image = { ...t.image, data: null }; t.mipmaps = []; t.onUpdate = null; }; t.needsUpdate = true; return t; };      // the bytes live on the GPU only
export function noiseTexture(T, data, anisotropy) { const t = new T.DataTexture(data, 256, 256, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; return once(t); }
export function sheetTexture(T, { size, levels }) { const t = new T.DataTexture(levels[0], size, size, T.RGBAFormat); t.mipmaps = levels.map((data, i) => ({ data, width: size >> i, height: size >> i })); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapNearestFilter; t.generateMipmaps = false; return once(t); }
export function chartTexture(T, data, w, h) { const t = new T.DataTexture(data, w, h, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.generateMipmaps = false; return once(t); }
export function boneTexture(T, M) { const t = new T.DataTexture(M, 128, M.length / 512, T.RGBAFormat, T.FloatType); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
export function signTexture(T, canvas, anisotropy) { const t = new T.CanvasTexture(canvas); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = anisotropy; return t; }

// The photograph of a rock face and its relief as one picture: relief x and y, brightness round one half, brightness of a larger patch.
export function* rockTexture(T, colour, relief, size, anisotropy = 1) {
    const read = image => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, size, size); image.close?.(); return g; }, A = read(colour); yield; const B = read(relief); yield; const out = new Uint8Array(size * size * 4), N = 16, cell = size / N, sum = new Float32Array(N * N), band = 64; let mean = 0;
    for (let y = 0; y < size; y += band) { const a = A.getImageData(0, y, size, band).data, b = B.getImageData(0, y, size, band).data; for (let k = 0; k < a.length; k += 4) { const o = y * size * 4 + k, l = a[k] * 0.3 + a[k + 1] * 0.55 + a[k + 2] * 0.15, p = o / 4; out[o] = b[k]; out[o + 1] = b[k + 1]; out[o + 2] = l; mean += l; sum[Math.floor(Math.floor(p / size) / cell) * N + Math.floor(p % size / cell)] += l; } yield; }
    const g = 128 / (mean / size / size), w = v => (v + N) % N; for (let i = 0; i < N * N; i++) sum[i] *= g / (cell * cell);
    for (let y = 0; y < size; y++) { const v = (y + 0.5) / cell - 0.5, j = Math.floor(v), q = v - j; for (let x = 0; x < size; x++) { const u = (x + 0.5) / cell - 0.5, i = Math.floor(u), p = u - i, o = (y * size + x) * 4, m = (sum[w(j) * N + w(i)] * (1 - p) + sum[w(j) * N + w(i + 1)] * p) * (1 - q) + (sum[w(j + 1) * N + w(i)] * (1 - p) + sum[w(j + 1) * N + w(i + 1)] * p) * q; out[o + 2] = Math.min(255, out[o + 2] * g); out[o + 3] = Math.max(0, Math.min(255, 128 + (m - 128) * 2)); } if (y % 48 === 47) yield; }
    const t = new T.DataTexture(out, size, size, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true; return t;
}
