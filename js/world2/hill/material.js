// T-057: the shaders of the mountain, after those of ../forest/material.js. The ground, the road and all solid things: one program over
// one buffer (ground.js gives the kinds). Trees have no vertex buffer: their quads and places are read from a texture; leaves get their
// autumn colour here. Water: stream, falls, foam and mist in one mesh (water.js).
import { FAR } from '../forest/paint.js';
import { BOX } from './land.js';
export { lightMaterials } from '../cbd/material.js';
export { mirrorSky } from '../bay/material.js';

const f = v => Number.isInteger(v) ? v.toFixed(1) : String(v), HAZE = 0.72;
const HEAD = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime;
const vec3 WARM = vec3( 1.0, 0.70, 0.42 ), LOWSUN = vec3( 1.13, 0.96, 0.74 );      // lamps; the sun on this mountain is that of a late afternoon
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float noise( vec2 p ) { vec2 i = floor( p ), u = p - i; u = u * u * ( 3.0 - 2.0 * u ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), u.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + vec2( 1, 1 ) ), u.x ), u.y ); }
vec3 skyAt( vec3 r ) { vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) ); float s = max( dot( r, uSunDir ), 0.0 ); s *= s; s *= s; s *= s; c += uSunCol * 0.20 * s; s *= s; s *= s; s *= s; return c + uSunCol * 1.1 * s; }`;
// Light of the car's headlights on a surface at view position p (towards the eye: -p) with the view normal n; wrap: leaves are lit from
// behind too. back: how much of it goes straight back (reflectors).
const SPOT = `
vec3 headlights( vec3 p, vec3 n, float wrap, float back ) {
    vec3 sum = vec3( 0.0 ); if ( uNight < 0.02 ) return sum;      // by day the lamps are off
#if NUM_SPOT_LIGHTS > 0
    IncidentLight one;
#pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) { getSpotLightInfo( spotLights[ i ], p, one ); sum += one.color * ( clamp( ( dot( n, one.direction ) + wrap ) / ( 1.0 + wrap ), 0.0, 1.0 ) * 0.318 + back ); }
#pragma unroll_loop_end
#endif
    return sum / ( 1.0 + 0.45 * max( sum.r, sum.b ) );      // the pool right before the bumper would be plain white
}`;
const VARY = `
varying vec3 vWorld, vNorm, vView;
varying vec4 vTone, vMat;
varying vec2 vUvw;`;
const GROUND_VERT = `
attribute vec4 aMat;
#ifdef CABIN
varying vec3 vLocal;
attribute vec4 iAt; attribute vec2 iWay;      // x, floor, z, doors; its way (ride.js)
#endif
${VARY}
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vec4 worldPosition = vec4( position, 1.0 ); vec3 worldNormal = normalize( normal );
#ifdef CABIN
    vLocal = position;
    float leaf = aMat.w > 1.5 ? 0.6 : aMat.w > 0.5 ? - 0.6 : 0.0; vec3 q_ = position + vec3( leaf * iAt.w, 0.0, 0.0 ); worldPosition.xyz = iAt.xyz + vec3( q_.x * iWay.x - q_.z * iWay.y, q_.y, q_.x * iWay.y + q_.z * iWay.x ); worldNormal = vec3( worldNormal.x * iWay.x - worldNormal.z * iWay.y, worldNormal.y, worldNormal.x * iWay.y + worldNormal.z * iWay.x );
#endif
    vWorld = worldPosition.xyz; vNorm = worldNormal; vTone = color; vMat = aMat; vUvw = uv;
    vec4 mvPosition = viewMatrix * worldPosition; vView = mvPosition.xyz;
    // Things that lie flat on one another: the upper one a hair nearer to the eye, at the same place of the picture.
    float up = aMat.x > 2.5 ? 0.0 : aMat.x > 1.5 ? 1.2 : aMat.x > 0.5 ? 2.4 : 0.0, away = max( - mvPosition.z, 0.6 );
    vec4 nearer = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - up * ( 0.0006 + 0.003 / away ) ), 1.0 );
    gl_Position = projectionMatrix * mvPosition; if ( mvPosition.z < - 0.6 ) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
#ifdef INSIDE
    // Give just the occupied shell a 3 cm near plane. Reserve the front
    // of the depth range for it without changing the world camera.
    gl_Position.z = -0.6 * gl_Position.w - 0.012;
#endif
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const GROUND_FRAG = `
uniform sampler2D uNoise;      // grain, clouds, cracks, fallen leaves
uniform vec4 uReach;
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
#ifdef CABIN
varying vec3 vLocal;
#endif
float line( float x, float half_, float w ) { return clamp( ( half_ + 0.5 * w - abs( x ) ) / max( w, 0.0001 ), 0.0, 1.0 ) * min( 1.0, 2.0 * half_ / max( w, 0.0001 ) + 0.25 ); }
// Golden grass, earth under fallen leaves, bare rock where it is steep.
vec3 ground( vec4 tone, vec3 N, float dist, float field ) {
    vec2 p = vWorld.xz; vec4 a = texture2D( uNoise, p / 7.3 ), b = texture2D( uNoise, p.yx / 61.0 + 0.3 ), c = texture2D( uNoise, p / 23.0 + 0.7 ); float lum = 0.62 + 0.55 * ( a.r - 0.5 ) + 0.75 * ( a.g - 0.5 ) + 0.35 * ( c.g - 0.5 );
    vec3 g = mix( vec3( 0.150, 0.150, 0.045 ), vec3( 0.430, 0.285, 0.085 ), clamp( tone.r + 1.0 * ( b.g - 0.5 ) + 0.4 * ( c.g - 0.5 ), 0.0, 1.0 ) ) * ( 0.55 + 0.75 * lum );
    float drift = clamp( tone.b * 1.25 + ( c.g - 0.5 ) * 1.1, 0.0, 1.0 ), leaf = LITE ? max( a.a, 0.2 ) : max( a.a, dist < 90.0 ? texture2D( uNoise, p.yx / 4.1 + 0.4 ).a : 0.35 );
    vec3 litter = mix( vec3( 0.36, 0.115, 0.026 ), vec3( 0.52, 0.27, 0.050 ), b.r * 0.5 + c.g * 0.5 ); g = mix( g, mix( vec3( 0.135, 0.075, 0.034 ) * ( 0.6 + 0.7 * lum ), litter, 0.30 + 0.70 * leaf ), drift );
    float bare = smoothstep( 0.36, 0.66, tone.g + ( a.g - 0.5 ) * 0.35 + ( c.g - 0.5 ) * 0.3 );
#ifdef PLAIN
    if ( bare > 0.0 ) {
        // The weakest phones: the beds and the large cracks, seen along one axis.
        vec2 q = vec2( abs( N.x ) > abs( N.z ) ? p.y : p.x, vWorld.y ); vec4 r = texture2D( uNoise, q / vec2( 71.0, 53.0 ) ), s = texture2D( uNoise, q / vec2( 15.0, 21.0 ) + 0.5 ); float l = texture2D( uNoise, vec2( 0.11, ( vWorld.y + 14.0 * b.g + 4.0 * s.g ) / 23.0 ) ).g;
        vec3 k = mix( vec3( 0.235, 0.172, 0.122 ), vec3( 0.560, 0.440, 0.300 ), clamp( 1.25 * l - 0.15 + 0.75 * ( s.g - 0.5 ) + 0.55 * ( r.g - 0.5 ), 0.0, 1.0 ) ) * ( 0.66 + 0.34 * smoothstep( 0.0, 0.10, r.b ) ) * ( 0.62 + 0.30 * smoothstep( 0.0, 0.14, s.b ) ); g = mix( g, mix( k, vec3( 0.11, 0.105, 0.085 ), 0.75 * smoothstep( 5.0, 0.5, vWorld.y ) ), bare );
    }
#else
    if ( bare > 0.0 ) {
        // Beds that dip and bend, joints across them; bleached where the sun reaches, dark in the cracks.
        // Seen along x and along z, and mixed at the corners between.
        vec2 q = vec2( p.x, vWorld.y ), o = vec2( p.y, vWorld.y ); float side = smoothstep( 0.38, 0.62, abs( N.x ) / ( abs( N.x ) + abs( N.z ) + 0.0001 ) );
        vec4 r = mix( texture2D( uNoise, q / vec2( 71.0, 53.0 ) ), texture2D( uNoise, o / vec2( 71.0, 53.0 ) ), side ), s = mix( texture2D( uNoise, q / vec2( 15.0, 21.0 ) + 0.5 ), texture2D( uNoise, o / vec2( 15.0, 21.0 ) + 0.5 ), side ), u = mix( texture2D( uNoise, q.yx / vec2( 6.1, 4.3 ) ), texture2D( uNoise, o.yx / vec2( 6.1, 4.3 ) ), side ); float bed = vWorld.y + p.x * 0.05 - p.y * 0.03 + 14.0 * noise( p / 60.0 ) + 4.0 * s.g;
        float l = texture2D( uNoise, vec2( 0.37, bed / 97.0 ) ).g, m = texture2D( uNoise, vec2( 0.11, bed / 23.0 ) ).g, near_ = smoothstep( 260.0, 40.0, dist ), crack = ( 0.66 + 0.34 * smoothstep( 0.0, 0.10, r.b ) ) * ( 0.70 + 0.30 * smoothstep( 0.0, 0.14, s.b ) ) * mix( 1.0, 0.75 + 0.25 * smoothstep( 0.0, 0.16, u.b ), near_ );
        vec3 k = mix( vec3( 0.235, 0.172, 0.122 ), vec3( 0.560, 0.440, 0.300 ), clamp( 0.80 * l + 0.60 * m - 0.22 + 0.75 * ( s.g - 0.5 ) + 0.55 * ( r.g - 0.5 ) + 0.10, 0.0, 1.0 ) ); k = mix( k, vec3( 0.36, 0.345, 0.31 ), 0.60 * smoothstep( 0.50, 0.78, r.g ) ); k = mix( k, vec3( 0.40, 0.235, 0.120 ), 0.45 * smoothstep( 0.62, 0.85, s.g ) );
        k *= crack * mix( 1.0, 0.70 + 0.60 * u.r, near_ ); k = mix( k, vec3( 0.11, 0.105, 0.085 ), 0.75 * smoothstep( 5.0, 0.5, vWorld.y ) );
        g = mix( g, k, bare );
    }
#endif
    // At the rim the plain green and yellow of the island.
    float y = vWorld.y; vec3 plain = mix( mix( vec3( 0.17, 0.32, 0.09 ), vec3( 0.39, 0.38, 0.13 ), smoothstep( 10.0, 50.0, y ) ), vec3( 0.12, 0.19, 0.075 ), smoothstep( 65.0, 145.0, y ) ) * 0.62; g = mix( mix( plain, g, max( bare, 0.0 ) ), g, field ); return g * mix( 0.42 + 0.58 * tone.a, 0.25 + 0.95 * tone.a, bare );
}
// What the mason and the roofer made (masonry.js): stones, bricks, slates, leaded glass, gilding, clipped green. uv in metres on the face;
// what is smaller than a pixel fades to its mean. tint: colour of what it mirrors.
float joints( vec2 u, vec2 half_, vec2 w ) { vec2 e = min( u, 1.0 - u ), g = smoothstep( half_ - 0.4 * w, half_ + w, e ); return 1.0 - min( g.x, g.y ); }
vec3 masonry( float kind, vec3 c, vec2 p, float dist, inout float shine, inout vec3 glow, inout vec3 tint ) {
    vec4 a = texture2D( uNoise, p / 3.7 ); c *= c;
#ifndef PLAIN
    vec4 b = texture2D( uNoise, vec2( p.x / 2.6, p.y / 29.0 ) );      // rain has run down the walls
#else
    vec4 b = vec4( 0.5 );
#endif
    if ( kind < 7.5 ) {
        float h = vMat.y / 100.0, rough = vMat.z / 255.0; c *= 1.0 + rough * ( 0.42 * ( a.g - 0.5 ) + 0.30 * ( a.r - 0.5 ) ) - 0.20 * smoothstep( 0.52, 0.85, b.g ) * min( 1.0, 2.0 * rough );
        if ( h > 0.0 ) {
            vec2 s = vec2( h * 1.9, h ), q = p / s, w = fwidth( q ); float r = floor( q.y ), far_ = 1.0 - smoothstep( 0.22, 0.75, max( w.x, w.y ) ); q.x += 0.5 * mod( r, 2.0 ) + 0.34 * hash( vec2( r, 3.0 ) ); vec2 u = fract( q ); float one = hash( vec2( floor( q.x ), r ) ), two = fract( one * 7.7 );
            c *= mix( vec3( 1.0 ), vec3( 0.87 + 0.22 * one, 0.87 + 0.21 * one, 0.86 + 0.18 * one + 0.03 * two ), far_ * ( 0.45 + 0.9 * rough ) ); c *= 1.0 - joints( u, vec2( 0.011 ) / s, w ) * 0.36 * far_; c *= 1.0 + 0.11 * far_ * ( smoothstep( 0.80, 0.97, u.y ) - smoothstep( 0.20, 0.03, u.y ) );
        }
    } else if ( kind < 8.5 ) {
        vec2 s = vec2( 0.44, 0.155 ), q = p / s, w = fwidth( q ); float r = floor( q.y ), far_ = 1.0 - smoothstep( 0.25, 0.8, w.y ), head = mod( r, 2.0 ); q.x = q.x * ( 1.0 + head ) + 0.5 * head + 0.25; vec2 u = fract( q ), i = vec2( floor( q.x ), r ); float one = hash( i );
        // Burnt bricks draw a net of lozenges over the wall.
        vec2 m = vec2( ( i.x + 0.5 ) / ( 1.0 + head ) * s.x, r * s.y ), d = abs( fract( vec2( m.x + m.y, m.x - m.y ) / 2.6 ) - 0.5 ); float net = smoothstep( 0.075, 0.055, min( d.x, d.y ) );
        c *= mix( 0.94, ( 0.74 + 0.50 * one ) * ( 1.0 - 0.42 * net ), far_ ) * ( 1.0 + 0.5 * ( a.g - 0.5 ) ) * ( 1.0 - 0.22 * smoothstep( 0.5, 0.85, b.g ) ); c = mix( c, vec3( 0.52, 0.46, 0.38 ), joints( u, vec2( 0.018, 0.05 ), w * vec2( 1.0 + head, 1.0 ) ) * 0.55 * far_ + 0.05 * ( 1.0 - far_ ) );
    } else if ( kind < 9.5 ) {
        vec2 q = p / vec2( 0.30, 0.24 ), w = fwidth( q ); float r = floor( q.y ), far_ = 1.0 - smoothstep( 0.25, 0.9, max( w.x, w.y ) ); q.x += 0.5 * mod( r, 2.0 ); vec2 u = fract( q ); float bow = u.x - 0.5, y = u.y - 1.5 * bow * bow; if ( y < 0.0 ) { r -= 1.0; q.x += 0.5; } float one = hash( vec2( floor( q.x ), r ) );
        c *= mix( 1.0, ( 0.72 + 0.56 * one ) * ( y < 0.0 ? 0.86 : 0.55 + 0.45 * smoothstep( 0.0, 0.16 + w.y, y ) ), far_ ) * ( 1.0 + 0.55 * ( a.g - 0.5 ) + 0.4 * ( b.g - 0.5 ) ); c = mix( c, c * vec3( 0.86, 1.08, 0.92 ), step( 0.86, one ) * far_ ); shine = 0.10 + 0.05 * one * far_;
    } else if ( kind < 10.5 ) {
        float seed = vMat.y; vec2 q = vec2( p.x + p.y * 0.62, p.x - p.y * 0.62 ) / 0.27, w = fwidth( q ); float far_ = 1.0 - smoothstep( 0.2, 0.7, max( w.x, w.y ) ), lead = joints( fract( q ), vec2( 0.035 ), w ) * far_, pane = hash( floor( q ) + seed ), lit = step( 0.30, hash( vec2( seed, 7.0 ) ) ) * ( vMat.z > 127.0 ? 0.4 : 1.0 );
        c *= ( 0.55 + 0.5 * mix( 0.5, pane, far_ ) ) * ( 1.0 - 0.75 * lead ); shine = ( 0.62 + 0.25 * ( pane - 0.5 ) * far_ ) * ( 1.0 - lead ); tint = vec3( 0.86, 0.93, 1.0 );
        glow = mix( vec3( 1.0, 0.56, 0.22 ), vec3( 1.0, 0.70, 0.40 ), hash( vec2( seed, 3.0 ) ) ) * lit * uNight * ( 0.95 + 0.35 * mix( 0.5, pane, far_ ) ) * ( 1.0 - 0.85 * lead ) * ( 0.75 + 0.35 * smoothstep( 3.5, 0.0, p.y ) );
    } else if ( kind < 11.5 ) { shine = 0.85; tint = c * 1.25; c *= 0.55; }
    else { float leaf = vMat.y > 0.5 ? a.r : a.g; c *= 0.62 + 0.75 * leaf + 0.35 * ( texture2D( uNoise, vWorld.xz / 1.3 + vWorld.y ).r - 0.5 ); }
    return c;
}
void main() {
    float kind = floor( vMat.x + 0.5 ), dist = length( vView ); vec3 N = normalize( vNorm ), V = normalize( cameraPosition - vWorld ), c, glow = vec3( 0.0 ); float lamp = 0.0, shine = 0.0, back = 0.0, field = 1.0, shadow = getShadowMask(); bool phone = uReach.w > 0.5; vec3 tint = vec3( 1.0 );
    if ( kind < 0.5 ) {
        lamp = vMat.y / 255.0; field = vMat.z / 255.0; c = ground( vTone, N, dist, field );
        // The shadow map knows the slope without its rocks: on a cliff its shadow would be stripes.
        shadow = mix( shadow, 1.0, smoothstep( 0.72, 0.50, N.y ) );
        // Grain in the slope of the ground: the light plays on it near by.
        if ( ! LITE && dist < 160.0 ) { vec2 p = vWorld.xz / 3.7; float h = texture2D( uNoise, p ).g; N = normalize( N + vec3( h - texture2D( uNoise, p + vec2( 0.02, 0.0 ) ).g, 0.0, h - texture2D( uNoise, p + vec2( 0.0, 0.02 ) ).g ) * 2.2 * smoothstep( 160.0, 40.0, dist ) * smoothstep( 0.45, 0.80, N.y ) ); }
    } else if ( kind < 2.5 ) {
        lamp = vTone.a; vec4 a = texture2D( uNoise, vWorld.xz / 2.9 ), b = texture2D( uNoise, vWorld.zx / 37.0 ); float o = vUvw.x, e = abs( o ), w = fwidth( o ) + 0.0005, leaves = texture2D( uNoise, vWorld.xz / 5.3 + 0.2 ).a * smoothstep( 70.0, 20.0, dist );
        if ( kind < 1.5 ) {
            c = vec3( 0.052, 0.053, 0.058 ) * ( 0.70 + 0.45 * a.r + 0.45 * b.g ); float wheel = abs( abs( e - 2.45 ) - 0.85 ); c *= 1.0 - 0.14 * smoothstep( 0.45, 0.05, wheel ) + 0.10 * smoothstep( 4.2, 5.0, e );
            c = mix( c, vec3( 0.34, 0.12, 0.028 ), smoothstep( 0.45, 0.7, leaves ) * smoothstep( 3.4, 5.2, e + 1.6 * ( b.g - 0.5 ) ) * 0.85 );
            float worn = 0.92 - 0.30 * smoothstep( 0.55, 0.85, a.g ), y = vMat.y > 0.5 ? line( o, 0.075, w ) : 0.0, m = vMat.y > 0.5 ? line( e - 4.62, 0.06, w ) : 0.0; c = mix( c, vec3( 0.80, 0.42, 0.030 ), y * worn ); c = mix( c, vec3( 0.66, 0.64, 0.58 ), m * worn * 0.85 ); back = ( y + m ) * 0.35; shine = 0.05;
            // At a gate: a course of light flags across the road, then setts as in the street of the town.
            if ( vMat.w > 0.5 ) {
                float d = vMat.z / 8.0, S = vMat.w > 1.5 ? 7.0 : 10.0, wd = fwidth( d ) + 0.0005, on = smoothstep( S + 0.9 + wd, S + 0.9 - wd, d );
                if ( on > 0.0 ) {
                    float flag = max( smoothstep( S - wd, S + wd, d ), vMat.w > 1.5 ? smoothstep( 0.9 + wd, 0.9 - wd, d ) : 0.0 ), far_ = smoothstep( 45.0, 12.0, dist );
                    vec2 q = vec2( vUvw.x / 0.22, d / 0.17 ); float r = floor( q.y ); q.x += 0.5 * mod( r, 2.0 ); vec2 u = abs( fract( q ) - 0.5 ), k = fwidth( q ), g = smoothstep( vec2( 0.40 ) - k, vec2( 0.5 ), u ); float gap = max( g.x, g.y ) * far_, one = hash( vec2( floor( q.x ), r ) );
                    vec3 setts = vec3( 0.232, 0.182, 0.112 ) * ( 0.80 + 0.30 * mix( 0.5, one, far_ ) + 0.22 * a.r + 0.16 * b.g ) * ( 1.0 - 0.50 * gap );
                    float x = abs( fract( vUvw.x / 0.9 ) - 0.5 ), joint = smoothstep( 0.485 - fwidth( vUvw.x ) / 0.9, 0.5, x ) * far_; vec3 slab = vec3( 0.42, 0.355, 0.265 ) * ( 0.82 + 0.30 * a.r + 0.2 * hash( vec2( floor( vUvw.x / 0.9 ), S ) ) ) * ( 1.0 - 0.4 * joint );
                    c = mix( c, mix( setts, slab, flag ), on ); back *= 1.0 - on; shine *= 1.0 - 0.6 * on;
                }
            }
        } else if ( vMat.y > 1.5 ) {
            // Setts of the castle: small stones in rows, darker in the tracks of the wheels.
            vec2 q = vUvw / vec2( 0.21, 0.165 ), k = fwidth( q ); float r = floor( q.y ), far_ = 1.0 - smoothstep( 0.25, 0.8, max( k.x, k.y ) ); q.x += 0.5 * mod( r, 2.0 ) + 0.2 * hash( vec2( r, 1.0 ) ); float one = hash( vec2( floor( q.x ), r ) );
            c = mix( vec3( 0.275, 0.245, 0.205 ), vec3( 0.335, 0.300, 0.250 ), b.g ) * ( 0.80 + 0.40 * mix( 0.5, one, far_ ) + 0.24 * ( a.r - 0.5 ) ) * ( 1.0 - 0.52 * joints( fract( q ), vec2( 0.06, 0.075 ), k ) * far_ ); c = mix( c, vec3( 0.42, 0.15, 0.030 ), smoothstep( 0.62, 0.8, leaves ) * 0.55 );
        } else {
            vec2 q = vMat.y > 0.5 ? vWorld.xz / 1.25 : vec2( o / 1.2, vUvw.y / 1.6 ), i = floor( q ), u = abs( fract( q ) - 0.5 ); float tile = hash( i ), gap = smoothstep( 0.5 - 0.02 - 0.9 * fwidth( q.y ), 0.5, max( u.x, u.y ) ) * smoothstep( 60.0, 15.0, dist );
            c = vec3( 0.42, 0.355, 0.265 ) * ( 0.74 + 0.30 * tile * smoothstep( 90.0, 20.0, dist ) + 0.28 * a.r + 0.2 * ( b.g - 0.5 ) ) * ( 1.0 - 0.45 * gap ); c = mix( c, vec3( 0.42, 0.15, 0.030 ), smoothstep( 0.45, 0.7, leaves ) * 0.8 );
        }
    }
    else if ( kind < 3.5 ) { vec2 q = vec2( dot( vWorld.xz, vec2( N.z, - N.x ) ) + vWorld.x * 0.2, vWorld.y + vWorld.z * 0.2 ); vec4 a = texture2D( uNoise, q / 3.1 ); c = vTone.rgb * vTone.rgb * ( 1.0 - vMat.z / 255.0 * ( 0.55 * a.r + 0.35 * ( 1.0 - smoothstep( 0.0, 0.25, a.b ) ) ) ); shine = vMat.y / 255.0 * 0.5; }
    else if ( kind < 4.5 ) { c = vTone.rgb * vTone.rgb; glow = c * uNight * 0.10; back = 0.55; }
    else if ( kind < 5.5 ) { c = vTone.rgb; back = 6.0; glow = c * uNight * 0.05; }
    else if ( kind < 6.5 ) { c = vTone.rgb; glow = c * ( 0.25 + 9.0 * uNight ); }
    else { lamp = vTone.a; c = masonry( kind, vTone.rgb, vUvw, dist, shine, glow, tint ); }
#ifdef INSIDE
    vec3 delta = vec3( abs( vLocal.x ) - 0.61, vLocal.y - 2.15, vLocal.z );
    lamp = 0.19 + 0.64 / ( 1.0 + dot( delta, delta ) );
    if ( kind == 6.0 ) glow = c * ( 0.15 + 1.35 * uNight );
    if ( kind == 3.0 && vMat.z >= 90.0 ) {
        vec2 wood = vec2( vLocal.x + vLocal.y, vLocal.z + vLocal.y );
        float grain = texture2D( uNoise, wood * vec2( 0.37, 5.2 ) ).r;
        c = vTone.rgb * vTone.rgb * ( 0.75 + 0.45 * grain + 0.055 * sin( 385.0 * wood.y + grain * 13.0 ) );
    }
#endif
    vec3 sun = uSunCol * mix( vec3( 1.0 ), LOWSUN, field ), light = mix( uGround, uSky, 0.5 * N.y + 0.5 ) * 1.2 + sun * 0.075 + sun * max( dot( N, uSunDir ), 0.0 ) * shadow + WARM * uNight * ( lamp * 1.7 + 0.012 ) + vec3( 0.022, 0.030, 0.044 ) * uNight;
    light += headlights( vView, normalize( ( viewMatrix * vec4( N, 0.0 ) ).xyz ), 0.0, back );
    c = c * light + glow; if ( shine > ( phone ? 0.06 : 0.0 ) ) { float g = 1.0 - max( dot( N, V ), 0.0 ), g2 = g * g; c += min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ) * tint * shine * ( 0.25 + 0.75 * g2 * g2 ); }
#ifdef PANE
    float rim = pow( 1.0 - abs( dot( N, V ) ), 3.0 );
    gl_FragColor = vec4( mix( uHorizon, WARM, uNight * 0.38 ), 0.055 + 0.24 * rim );
#else
    gl_FragColor = vec4( c, 1.0 );
#endif
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

// ---- trees. T = packed place: x, z | y, scale, yaw | tint, lean, depth in the wood, variant (pack() below)
const PLACE = `
const vec4 BOX_ = vec4( ${f(BOX[0])}, ${f(BOX[1])}, ${f(BOX[2] - BOX[0])}, ${f(BOX[3] - BOX[1])} );
vec3 rootOf( uvec4 t ) { return vec3( BOX_.x + BOX_.z * float( t.x & 0xffffu ) / 65535.0, float( t.y & 0xffffu ) * 0.005 - 10.0, BOX_.y + BOX_.w * float( t.x >> 16u ) / 65535.0 ); }
float byte_( uint v, uint at ) { return float( ( v >> at ) & 255u ); }`;
const LEAF_VARY = `
varying vec3 vNorm, vView, vWorld;
varying vec4 vLeaf;      // uv, shade, fade
varying vec3 vLight;     // sun, sky and headlights, tinted; the same all over a leaf, so it is reckoned at the corners
flat varying vec4 vKind; // picture, tint, side of the dither, depth in the wood`;
const PULL = mode => `
precision highp usampler2D;
uniform highp usampler2D uShapes;
uniform vec4 uReach;      // end of the near form, of the middle form, of what grows below, 1 = phone
uniform vec3 uWind;
${HEAD}
uniform vec2 uSize[ 16 ];
uniform ivec4 uBase;      // first texel of near, middle, low, places; ${mode}
${PLACE}
${mode === 'far' ? '' : 'attribute uvec4 iPlace;'}
${LEAF_VARY}
#include <common>
#include <fog_pars_vertex>
${mode === 'far' ? '' : `#include <lights_pars_begin>
${SPOT}`}
uvec4 texel( int i ) { return texelFetch( uShapes, ivec2( i & 1023, i >> 10 ), 0 ); }
// Gold, orange, rust and red, with some olive leaves left.
vec3 autumn( float t ) { vec3 c = mix( vec3( 0.36, 0.33, 0.07 ), vec3( 0.86, 0.50, 0.065 ), smoothstep( 0.06, 0.30, t ) ); c = mix( c, vec3( 0.88, 0.30, 0.035 ), smoothstep( 0.36, 0.58, t ) ); c = mix( c, vec3( 0.62, 0.145, 0.026 ), smoothstep( 0.62, 0.80, t ) ); return mix( c, vec3( 0.47, 0.078, 0.032 ), smoothstep( 0.84, 0.97, t ) ); }
void main() {
${mode === 'far' ? 'uvec4 t = texel( uBase.w + ( gl_VertexID >> 2 ) ); int corner = gl_VertexID & 3;' : 'uvec4 t = iPlace;'}
    vec3 root = rootOf( t ); float size = byte_( t.y, 16u ) / 255.0 * 1.5 + 0.25, yaw = byte_( t.y, 24u ) / 256.0 * 6.2831853, tint = byte_( t.z, 0u ) / 255.0, lean = byte_( t.z, 8u ) / 255.0 * 0.0525, deep = byte_( t.z, 16u ) / 255.0; int v = int( t.z >> 24u );
    float d = distance( root.xz, cameraPosition.xz ), c = cos( yaw ), s = sin( yaw ), fade = 1.0, side = 0.0; vec3 p, n; vec2 uv_; float shade = 1.0, picture = 0.0;
${mode === 'far' ? `
    fade = clamp( ( d - uReach.y + 14.0 ) / 7.0, 0.0, 1.0 ); side = 1.0;
    vec2 way = root.xz - cameraPosition.xz; way /= max( length( way ), 0.01 ); vec3 right = vec3( - way.y, 0.0, way.x );
    float a = corner == 0 || corner == 3 ? -1.0 : 1.0, up = corner > 1 ? 1.0 : 0.0; int n_ = v * 2 + int( byte_( t.y, 24u ) ) % 2; vec2 cell = vec2( float( n_ % ${FAR.cols} ), float( n_ / ${FAR.cols} ) ) * vec2( ${f(FAR.w)}, ${f(FAR.h)} );
    float m = byte_( t.y, 25u ) > 63.5 ? 1.0 : -1.0; uv_ = ( cell + vec2( 0.5 + ${f(FAR.w - 1)} * ( 0.5 + 0.5 * a * m ), 0.5 + ${f(FAR.h - 1)} * ( 1.0 - up ) ) ) / ${f(FAR.size)}; p = right * a * uSize[ v ].x + vec3( 0.0, up * uSize[ v ].y, 0.0 ); p.xz += vec2( cos( tint * 40.0 ), sin( tint * 40.0 ) ) * lean * p.y;
    n = normalize( right * a * 0.95 + vec3( - way.x, 0.0, - way.y ) * 0.55 + vec3( 0.0, 0.62, 0.0 ) ); p *= size; picture = 1.0; if ( fade <= 0.0 ) p = vec3( 0.0, -500.0, 0.0 );`
        : `
    int kind = ${mode === 'near' ? 'uBase.x + v * QUADS * 4' : mode === 'mid' ? 'uBase.y + v * QUADS * 4' : 'uBase.z + v * QUADS * 4'}; uvec4 q = texel( kind + gl_VertexID );
    p = vec3( unpackHalf2x16( q.x ), unpackHalf2x16( q.y & 0xffffu ).x ); float flex = byte_( q.y, 16u ) / 255.0; picture = float( q.y >> 24u );
    n = vec3( byte_( q.z, 0u ), byte_( q.z, 8u ), byte_( q.z, 16u ) ) / 127.0 - 128.0 / 127.0; shade = float( q.z >> 24u ) / 255.0 * 1.3; uv_ = vec2( float( q.w & 0xffffu ), float( q.w >> 16u ) ) / 65535.0;
    n = vec3( c * n.x + s * n.z, n.y, - s * n.x + c * n.z ); p = vec3( c * p.x + s * p.z, p.y, - s * p.x + c * p.z );
${mode === 'low' ? `    float grow = 1.0 - smoothstep( uReach.z * 0.72, uReach.z, d ); p *= size * grow; p.xz += flex * ( 0.05 + 0.05 * sin( root.x * 0.7 ) ) * p.y * sin( uTime * 1.7 + root.x * 0.5 + root.z * 0.3 ) * uWind.z; if ( grow <= 0.0 ) p = vec3( 0.0, -500.0, 0.0 );`
        : `    p.xz += vec2( cos( tint * 40.0 ), sin( tint * 40.0 ) ) * lean * p.y; p *= size;
    // Wind: the whole tree bends a little, its boughs swing on their own.
    float h = p.y / 18.0, w = uWind.z * ( 1.0 - smoothstep( 60.0, 110.0, d ) ), gust = sin( uTime * 0.55 + root.x * 0.021 + root.z * 0.017 ) * 0.5 + 0.5; p.xz += uWind.xy * h * h * ( 0.16 + 0.34 * gust ) * w * ( 1.0 + 0.35 * sin( uTime * 1.35 + tint * 30.0 ) );
    p += flex * w * vec3( sin( uTime * 1.9 + p.y * 1.7 + root.x + p.z ), 0.9 * sin( uTime * 2.3 + p.x * 1.9 + p.z * 1.6 + root.z ), cos( uTime * 1.7 + p.y * 1.3 + p.x + root.z ) ) * ( 0.035 + 0.055 * gust );`}
${mode === 'near' ? '    fade = 1.0 - clamp( ( d - uReach.x + 3.0 ) / 3.0, 0.0, 1.0 );' : mode === 'mid' ? '    side = d < uReach.x + 1.0 ? 1.0 : 0.0; fade = side > 0.5 ? clamp( ( d - uReach.x + 6.0 ) / 3.0, 0.0, 1.0 ) : 1.0 - clamp( ( d - uReach.y + 7.0 ) / 7.0, 0.0, 1.0 );' : ''}`}
    // Two forms change over one after the other: the next is whole before the last begins to go, so nothing shows through.
    // Inside the wood little light reaches the lower half of a tree.
    float height = p.y; shade *= mix( 1.0, ${mode === 'low' ? '0.62' : 'mix( 0.52, 1.0, smoothstep( 0.5, 9.0, height ) )'}, deep );
    vec4 worldPosition = vec4( root + p, 1.0 ), mvPosition = viewMatrix * worldPosition; vWorld = worldPosition.xyz; vView = mvPosition.xyz; vNorm = n; vLeaf = vec4( uv_, shade, fade ); vKind = vec4( picture, tint, side, float( v ) );
    vec3 N = normalize( vNorm ), V = normalize( cameraPosition - vWorld ); float sun = dot( N, uSunDir );
    // Needles and leaves: soft round light, and light through them against the sun.
    float through = pow( clamp( dot( - V, uSunDir ), 0.0, 1.0 ), 4.0 ), gold = ${mode === 'low' ? '0.0' : 'v == 3 || v == 4 || v == 5 || v == 8 || v == 9 ? 1.0 : 0.0'};
    ${mode === 'low' ? `vec3 tint_ = v == 4 || v == 5 || v == 11 ? mix( vec3( 1.55, 1.18, 0.62 ), vec3( 1.25, 1.12, 0.60 ), vKind.y ) : v == 2 || v == 3 || v == 6 ? mix( vec3( 2.2, 1.0, 0.45 ), vec3( 1.5, 1.25, 0.6 ), vKind.y ) : vec3( 1.10, 1.0, 0.88 );`
        : `vec3 tint_ = mix( vec3( 0.66, 0.76, 0.70 ), vec3( 1.02, 0.98, 0.80 ), vKind.y );
    // Leaves are painted white: here they get their autumn. Bark keeps its own colour.
    ${mode === 'far' ? '' : 'if ( picture < 0.5 && uv_.y > 0.75 && uv_.x > 0.12 && uv_.x < 0.26 ) gold = 0.0;'} if ( gold > 0.5 ) tint_ = autumn( vKind.y );`}
    float key = clamp( sun * 0.62 + 0.38, 0.0, 1.0 ); key *= key; float s2 = vLeaf.z * vLeaf.z;
    vec3 light = uSunCol * LOWSUN * ( key * 1.12 * mix( s2, vLeaf.z, 0.45 ) + through * 0.42 * ( 0.35 + 1.5 * gold ) * vLeaf.z ) + mix( uGround, uSky, 0.5 * N.y + 0.5 ) * vLeaf.z * 1.45 + vec3( 0.026, 0.037, 0.054 ) * uNight + WARM * uNight * ( 0.010 + byte_( t.w, 0u ) / 255.0 * 0.50 * smoothstep( 9.0, 3.0, height ) * vLeaf.z );
${mode === 'far' ? '' : `    if ( uNight > 0.02 ) light += headlights( vView, normalize( ( viewMatrix * vec4( N, 0.0 ) ).xyz ), 0.8, 0.02 ) * ( 0.35 + 0.65 * vLeaf.z );      // they reach 70 m
`}    vLight = tint_ * light; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const LEAF_FRAG = mode => `
uniform sampler2D uSheet, uFar;
uniform float uSoft;      // 1: several samples a pixel, alpha becomes coverage
${HEAD}
${LEAF_VARY}
#include <common>
#include <fog_pars_fragment>
void main() {
${mode === 'low' ? '' : `    if ( vLeaf.w < 0.999 ) { float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); if ( vKind.z > 0.5 ? g < 1.0 - vLeaf.w : g >= vLeaf.w ) discard; }`}
#ifdef PLAIN
    vec4 t = ${mode === 'far' ? 'texture2D( uFar, vLeaf.xy, - 0.35 )' : mode === 'mid' ? '( vKind.x > 0.5 ? texture2D( uFar, vLeaf.xy, - 0.35 ) : texture2D( uSheet, vLeaf.xy, - 0.35 ) )' : 'texture2D( uSheet, vLeaf.xy, - 0.35 )'}; if ( t.a < 0.5 ) discard;
    gl_FragColor = vec4( t.rgb * vLight + vec3( 0.0022, 0.0030, 0.0042 ) * uNight, 1.0 );
#else
    vec2 size = vec2( 1024.0 ), dx = dFdx( vLeaf.xy ) * size, dy = dFdy( vLeaf.xy ) * size; float level = max( 0.0, 0.5 * log2( max( max( dot( dx, dx ), dot( dy, dy ) ), 1.0 ) ) - 0.35 );
    vec4 t = ${mode === 'far' ? 'textureLod( uFar, vLeaf.xy, min( level, 5.0 ) )' : mode === 'mid' ? '( vKind.x > 0.5 ? textureLod( uFar, vLeaf.xy, min( level, 5.0 ) ) : textureLod( uSheet, vLeaf.xy, min( level, 5.0 ) ) )' : 'textureLod( uSheet, vLeaf.xy, min( level, 5.0 ) )'};
${mode === 'near' ? `    // A spray seen from its edge is only a streak: it gives way.
    vec3 flat_ = normalize( cross( dFdx( vView ), dFdy( vView ) ) ); t.a *= mix( 0.45, 1.0, smoothstep( 0.10, 0.34, abs( dot( flat_, normalize( vView ) ) ) ) );
` : ''}    float a = clamp( ( t.a - 0.5 ) / max( fwidth( t.a ), 0.04 ) + 0.5, 0.0, 1.0 ); if ( a < ( uSoft > 0.5 ? 0.05 : 0.5 ) ) discard;
    gl_FragColor = vec4( t.rgb * vLight + vec3( 0.0022, 0.0030, 0.0042 ) * uNight, uSoft > 0.5 ? a : 1.0 );
#endif
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
// The shadow of what is built, from its coarsest form, a little thinner than what one sees.
const SOLID_VERT = 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4( position - normalize( normal ) * 0.14, 1.0 ); }', SOLID_FRAG = `
#include <packing>
void main() { gl_FragColor = packDepthToRGBA( gl_FragCoord.z ); }`;
// Shadows: the picture of the tree on a card across the light.
const SHADE_VERT = `
precision highp usampler2D;
uniform highp usampler2D uShapes;
uniform vec3 uSunDir;
uniform vec4 uReach;
uniform vec2 uSize[ 16 ];
uniform ivec4 uBase;
${PLACE}
varying vec2 vCut;
void main() {
    int i = uBase.w + ( gl_VertexID >> 2 ), corner = gl_VertexID & 3; uvec4 t = texelFetch( uShapes, ivec2( i & 1023, i >> 10 ), 0 ); vec3 root = rootOf( t ); float size = byte_( t.y, 16u ) / 255.0 * 1.5 + 0.25; int v = int( t.z >> 24u );
    float a = corner == 0 || corner == 3 ? -1.0 : 1.0, up = corner > 1 ? 1.0 : 0.0; int n_ = v * 2; vec2 cell = vec2( float( n_ % ${FAR.cols} ), float( n_ / ${FAR.cols} ) ) * vec2( ${f(FAR.w)}, ${f(FAR.h)} ); vCut = ( cell + vec2( 0.5 + ${f(FAR.w - 1)} * ( 0.5 + 0.5 * a ), 0.5 + ${f(FAR.h - 1)} * ( 1.0 - up ) ) ) / ${f(FAR.size)};
    vec2 way = normalize( uSunDir.xz + vec2( 0.0001, 0.0 ) ); vec3 p = root + size * ( vec3( - way.y, 0.0, way.x ) * a * uSize[ v ].x + vec3( 0.0, up * uSize[ v ].y, 0.0 ) );
    if ( uReach.w > 0.5 && byte_( t.z, 16u ) > 190.0 ) p = vec3( 0.0, -500.0, 0.0 );      // phones: only the trees by the road; the ground deep in the wood is dark anyway
    gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;
const SHADE_FRAG = `
uniform sampler2D uFar;
varying vec2 vCut;
#include <packing>
void main() { if ( texelFetch( uFar, ivec2( vCut * ${f(FAR.size / 4)} ), 2 ).a < 0.5 ) discard; gl_FragColor = packDepthToRGBA( gl_FragCoord.z ); }`;

// ---- water. aFlow = (kind, a, b, c): 0 stream: uv = across (-1 to 1), metres along; a = how rough
//   1 falls: uv = across, seconds of falling; a = height left / 230, b = layer    2 foam on the sea: uv = place about its middle
//   3 mist: the four corners of a card stand on one place; uv = corner, a = size, b = phase, c = how high it rises
const WATER_VERT = `
attribute vec4 aFlow;
varying vec3 vWorld; varying vec2 vUvw; varying vec4 vFlow;
uniform float uTime;
#include <common>
#include <fog_pars_vertex>
void main() {
    vec3 p = position; vUvw = uv; vFlow = aFlow; vec4 mvPosition;
    if ( aFlow.x > 2.5 ) { float t = fract( uTime * 0.085 + aFlow.z ); p += vec3( sin( aFlow.z * 40.0 ) * 9.0 * t, aFlow.w * t, 7.0 * t ); vFlow.w = sin( 3.14159 * t ); mvPosition = viewMatrix * vec4( p, 1.0 ); float a = aFlow.z * 9.0 + t; mvPosition.xy += mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * uv * aFlow.y * ( 0.55 + 0.9 * t ); }
    else mvPosition = viewMatrix * vec4( p, 1.0 );
    vWorld = p; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const WATER_FRAG = `
uniform sampler2D uNoise;
${HEAD}
varying vec3 vWorld; varying vec2 vUvw; varying vec4 vFlow;
#include <common>
#include <fog_pars_fragment>
void main() {
    vec3 V = normalize( cameraPosition - vWorld ), light = uSky * 1.25 + uSunCol * LOWSUN * ( 0.35 + 0.55 * max( uSunDir.y, 0.0 ) ) + vec3( 0.02, 0.028, 0.04 ) * uNight, c; float a;
    if ( vFlow.x < 0.5 ) {
        vec2 p = vec2( vUvw.x * 2.6, vUvw.y ); float n = texture2D( uNoise, vec2( p.x / 7.0, ( p.y - uTime * 1.9 ) / 13.0 ) ).g, m = texture2D( uNoise, vec2( p.x / 3.0 + 0.4, ( p.y - uTime * 2.8 ) / 6.0 ) ).g, e = abs( vUvw.x ); vec3 N = normalize( vec3( ( n - 0.5 ) * 0.9, 1.0, ( m - 0.5 ) * 0.9 ) ); float fr = 0.05 + 0.95 * pow( 1.0 - max( dot( N, V ), 0.0 ), 5.0 );
        float foam = smoothstep( 0.60 - 0.22 * vFlow.y, 0.80, 0.6 * n + 0.4 * m + 0.18 * smoothstep( 0.5, 1.0, e ) ); c = mix( mix( vec3( 0.050, 0.075, 0.060 ), vec3( 0.13, 0.11, 0.07 ), e * e ) * light, min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ), fr ); c = mix( c, vec3( 0.86, 0.90, 0.92 ) * light, foam ); a = smoothstep( 1.0, 0.86, e ) * mix( 0.80, 1.0, max( foam, fr ) );
    } else if ( vFlow.x < 1.5 ) {
        float t = vUvw.y - uTime * 0.62, e = abs( vUvw.x ), n = texture2D( uNoise, vec2( vUvw.x * 0.21 + vFlow.z * 0.37, t * 0.50 ) ).g, m = texture2D( uNoise, vec2( vUvw.x * 0.62 + vFlow.z * 0.61, t * 0.93 ) ).r, s = texture2D( uNoise, vec2( vUvw.x * 0.9, vUvw.y * 0.07 + vFlow.z ) ).g, d = 0.52 * n + 0.22 * m + 0.42 * s;
        float body = smoothstep( 1.0, 0.45, e + 0.55 * ( n - 0.5 ) ); a = body * smoothstep( 0.30 + 0.10 * vFlow.z, 0.62, d ) * ( vFlow.z < 0.5 ? 0.97 : 0.80 ); c = mix( vec3( 0.56, 0.66, 0.72 ), vec3( 0.96, 0.97, 0.98 ), smoothstep( 0.40, 0.72, d ) ) * light;
    } else if ( vFlow.x < 2.5 ) {
        float r = length( vUvw ), n = texture2D( uNoise, normalize( vUvw + 0.0001 ) * 0.6 + vec2( r * 0.7 - uTime * 0.10 ) ).g, m = texture2D( uNoise, vWorld.xz / 9.0 + uTime * vec2( 0.03, 0.05 ) ).b; a = smoothstep( 1.0, 0.15, r + 0.5 * ( n - 0.5 ) ) * ( 0.25 + 0.75 * smoothstep( 0.55, 0.05, m * r * 1.6 ) ); c = vec3( 0.90, 0.94, 0.95 ) * light;
    } else { float r = length( vUvw ), n = texture2D( uNoise, vUvw * 0.19 + vFlow.z ).g; a = smoothstep( 1.0, 0.1, r + 0.7 * ( n - 0.5 ) ) * vFlow.w * 0.26; c = vec3( 0.93, 0.95, 0.97 ) * light; }
    if ( a < 0.01 ) discard; gl_FragColor = vec4( c, a );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

export function createMaterials(T, { sizes, base, quads, plain = false }) {      // plain: without the grain that only shows near by
    const S = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) }, uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uTime: { value: 0 },
        uNoise: { value: null }, uSheet: { value: null }, uFar: { value: null }, uShapes: { value: null }, uSoft: { value: 0 }, uReach: { value: new T.Vector4(35, 120, 50, 0) }, uWind: { value: new T.Vector3(0.83, 0.55, 1) }, uBase: { value: base }, uSize: { value: Array.from({ length: 16 }, (_, i) => sizes[i] || new T.Vector2()) } };
    const make = (name, vert, frag, options = {}, lights = true) => new T.ShaderMaterial({ name: 'W2 hill ' + name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, lights ? T.UniformsLib.lights : {}]), ...S }, vertexShader: vert, fragmentShader: frag, lights, fog: true, ...options });
    const leaf = (mode, n) => make(mode, PULL(mode), LEAF_FRAG(mode), { side: T.DoubleSide, defines: { ...(n ? { QUADS: n } : {}), ...(plain ? { PLAIN: 1 } : {}) } });
    return { shared: S,
        interior: make('interior', GROUND_VERT, GROUND_FRAG, { vertexColors: true, defines: { CABIN: 1, INSIDE: 1 } }),
        glass: make('glass', GROUND_VERT, GROUND_FRAG, { vertexColors: true, transparent: true, depthWrite: false, defines: { CABIN: 1, INSIDE: 1, PANE: 1 } }),
        ground: make('ground', GROUND_VERT, GROUND_FRAG, { vertexColors: true, defines: plain ? { PLAIN: 1 } : {} }), cabin: make('cabin', GROUND_VERT, GROUND_FRAG, { vertexColors: true, defines: { CABIN: 1, ...(plain ? { PLAIN: 1 } : {}) } }), solid: new T.ShaderMaterial({ name: 'W2 hill solid', uniforms: {}, vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG }), near: leaf('near', quads[0]), mid: leaf('mid', quads[1]), low: leaf('low', quads[2]), far: leaf('far', 0),
        water: make('water', WATER_VERT, WATER_FRAG, { transparent: true, depthWrite: false, side: T.DoubleSide }, false), shade: new T.ShaderMaterial({ name: 'W2 hill shade', uniforms: S, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, side: T.DoubleSide }), ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) };
}
const once = t => { t.onUpdate = () => { t.image = { ...t.image, data: null }; t.mipmaps = []; t.onUpdate = null; }; t.needsUpdate = true; return t; };      // the bytes live on the GPU only
export function noiseTexture(T, data, anisotropy) { const t = new T.DataTexture(data, 256, 256, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; return once(t); }
export function sheetTexture(T, { size, levels }) { const t = new T.DataTexture(levels[0], size, size, T.RGBAFormat); t.mipmaps = levels.map((data, i) => ({ data, width: size >> i, height: size >> i })); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapNearestFilter; t.generateMipmaps = false; return once(t); }
export function shapeTexture(T, data) { const t = new T.DataTexture(data, 1024, data.length / 4096, T.RGBAIntegerFormat, T.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; return once(t); }
