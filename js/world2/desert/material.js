// T-059: the shader of the desert: one program over one buffer (ground.js lists the kinds). The rock is computed for each pixel: its beds
// from a table by world height (rock.js), bent and frayed; grain, cracks and relief from the photograph textures/polyhaven/rock_face, seen
// from three sides so that nothing is stretched; rain streaks; sand on the ledges. Sand runs over ground and road in moving bands.
import { SIGNS, SHEET } from './props.js';
import { WIND, PLACES } from './plan.js';
export { lightMaterials } from '../cbd/material.js';
export { mirrorSky } from '../bay/material.js';

// With the places (stage B) the weakest phones do with fewer looks at the noise and the shadow map; what is lost is cracks in the asphalt and fine streaks.
const LIGHT = (low, rest) => PLACES ? `\n#ifdef PLAIN\n    ${low}\n#else\n    ${rest}\n#endif\n    ` : rest;
const f = v => Number.isInteger(v) ? v.toFixed(1) : String(v), HAZE = 0.72;
export const HEAD = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime, uGust;
uniform sampler2D uTile;
const vec3 SAND = vec3( 0.690, 0.415, 0.180 ), WARM = vec3( 1.0, 0.70, 0.42 );
const vec2 WIND = vec2( ${f(WIND[0])}, ${f(WIND[1])} );
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }`;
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
const VERT = `
attribute vec4 aMat;
${VARY}
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vec4 worldPosition = vec4( position, 1.0 ); vec3 worldNormal = normalize( normal );
    vWorld = worldPosition.xyz; vNorm = worldNormal; vTone = color; vMat = aMat; vUvw = uv;
    vec4 mvPosition = viewMatrix * worldPosition; vView = mvPosition.xyz;
    // The road lies on the ground: a hair nearer to the eye, at the same place of the picture.
    float up = aMat.x > 1.5 && aMat.x < 2.5 ? ( aMat.y > 127.5 ? - 1.0 : 2.0 ) : aMat.x > 0.5 && aMat.x < 1.5 && aMat.y > 0.0 ? 1.0 : 0.0, away = max( - mvPosition.z, 0.6 );
    vec4 nearer = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - up * ( 0.0006 + 0.003 / away ) ), 1.0 );
    gl_Position = projectionMatrix * mvPosition; if ( mvPosition.z < - 0.6 ) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const FRAG = `
${PLACES ? 'uniform sampler2D uGlow; uniform vec4 uGlowAt;\n' : ''}uniform sampler2D uRock, uBeds, uSigns;      // uRock: xy of the relief, z how bright the photograph is, w a coarser copy of that
${HEAD}
${VARY}
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${SPOT}
float tile( vec2 p ) { return texture2D( uTile, p ).r; }
float line( float x, float half_, float w ) { return clamp( ( half_ + 0.5 * w - abs( x ) ) / max( w, 0.0001 ), 0.0, 1.0 ) * min( 1.0, 2.0 * half_ / max( w, 0.0001 ) + 0.25 ); }
// A direction, also where the normals of a triangle cancel out.
vec3 unit( vec3 v ) { float l = dot( v, v ); return l > 1e-9 ? v * inversesqrt( l ) : vec3( 0.0, 1.0, 0.0 ); }
vec3 bed( float y ) { vec3 c = texture2D( uBeds, vec2( y / 128.0, 0.5 ) ).rgb; return c * c; }
// The rock at this pixel; N is given its relief.
vec3 rock( inout vec3 N, float dist, float ao ) {
    vec3 p = vWorld, w = abs( N ); w *= w; w *= w; w /= w.x + w.y + w.z; float near_ = smoothstep( 420.0, 60.0, dist ), close = smoothstep( 70.0, 12.0, dist ), steep = smoothstep( 0.86, 0.60, N.y );
    vec2 s = sign( N.xz + 0.0001 );
#ifdef PLAIN
    // The weakest phones: seen from the one side that faces most.
    bool sx = w.x > w.z, top = w.y > max( w.x, w.z ); vec2 q = top ? p.xz : sx ? p.zy : p.xy; vec4 a = texture2D( uRock, q / 9.0 ), b = a; vec2 t = ( a.xy * 2.0 - 1.0 ) * 0.9; vec3 bump = top ? vec3( t.x, 0.0, t.y ) : sx ? vec3( 0.0, t.y, t.x ) : vec3( t, 0.0 ); float lum = a.z, broad = a.w, h = sx ? p.z : p.x, st = tile( vec2( h / 11.0, p.y / 130.0 ) ), sf = st;
#else
    vec4 ax = texture2D( uRock, p.zy / 13.0 ), ay = texture2D( uRock, p.xz / 13.0 ), az = texture2D( uRock, p.xy / 13.0 ), a = ax * w.x + ay * w.y + az * w.z; vec2 tx = ax.xy * 2.0 - 1.0, ty = ay.xy * 2.0 - 1.0, tz = az.xy * 2.0 - 1.0;
    vec3 bump = vec3( 0.0, tx.y, tx.x ) * w.x + vec3( ty.x, 0.0, ty.y ) * w.y + vec3( tz, 0.0 ) * w.z; float lum = a.z, broad = a.w;
    if ( close > 0.0 ) { vec4 bx = texture2D( uRock, p.zy / 3.1 + 0.37 ), by = texture2D( uRock, p.xz / 3.1 + 0.37 ), bz = texture2D( uRock, p.xy / 3.1 + 0.37 ); tx = bx.xy * 2.0 - 1.0; ty = by.xy * 2.0 - 1.0; tz = bz.xy * 2.0 - 1.0; bump += close * 0.75 * ( vec3( 0.0, tx.y, tx.x ) * w.x + vec3( ty.x, 0.0, ty.y ) * w.y + vec3( tz, 0.0 ) * w.z ); lum = mix( lum, lum * 0.55 + 0.45 * ( bx.z * w.x + by.z * w.y + bz.z * w.z ), close ); }
    float k = w.x / ( w.x + w.z + 0.0001 ), st = mix( tile( vec2( p.x / 11.0, p.y / 130.0 ) ), tile( vec2( p.z / 11.0, p.y / 130.0 ) ), k ), sf = mix( tile( vec2( p.x / 2.7 + 0.5, p.y / 47.0 ) ), tile( vec2( p.z / 2.7 + 0.5, p.y / 47.0 ) ), k );
#endif
    lum = clamp( 0.5 + ( lum - 0.5 ) * 1.9, 0.0, 1.0 );
    // Beds: they bend with the land, their joints fray along the grain of the stone.
    float bend = ( tile( p.xz / 640.0 ) - 0.5 ) * 26.0 + ( tile( p.xz / 93.0 + vec2( 0.31, 0.67 ) ) - 0.5 ) * 5.5, y = p.y + bend + ( ( lum - 0.5 ) * 1.5 + ( broad - 0.5 ) * 2.4 ) * ( 0.25 + 0.75 * near_ ) + ( st - 0.5 ) * 2.6 + ( sf - 0.5 ) * 1.5;
    vec3 c = bed( y ); c = mix( c, bed( y + 0.55 ), 0.35 );
    c *= mix( 1.0, clamp( 0.32 + 1.36 * lum, 0.30, 1.60 ), 0.45 + 0.55 * near_ ) * ( 0.80 + 0.40 * broad );
    // Rain has drawn dark varnish and pale wash down the faces; fine cracks where the photograph is darkest.
    c *= 1.0 - steep * ( 0.30 * smoothstep( 0.60, 0.88, st ) + 0.18 * smoothstep( 0.58, 0.85, sf ) * near_ ); c = mix( c, vec3( 0.74, 0.46, 0.27 ), steep * 0.24 * smoothstep( 0.42, 0.16, st ) * smoothstep( 0.35, 0.6, sf ) );
    c *= 1.0 - 0.45 * near_ * smoothstep( 0.22, 0.04, lum );
    // Sand lies on ledges and at the foot.
    float drift = clamp( smoothstep( 0.55, 0.90, N.y + ( broad - 0.5 ) * 0.35 ) * 0.75 + smoothstep( 0.30, 0.75, vMat.y / 255.0 + ( broad - 0.5 ) * 0.7 ), 0.0, 1.0 ); c = mix( c, SAND * ( 0.78 + 0.34 * lum ), drift );
    N = unit( N + bump * ( 0.95 * near_ + 0.12 ) * ( 1.0 - 0.6 * drift ) ); return c * mix( 0.30, 1.0, ao );
}
// Bands of sand that the wind drives over the ground: how much of it is over this place now.
float drifting( vec2 p, float dist ) {
    vec2 q = vec2( dot( p, WIND ), p.y * WIND.x - p.x * WIND.y ); float t = uTime; q.y += 1.6 * sin( q.x * 0.06 + t * 0.5 ) + 0.5 * sin( q.x * 0.21 - t * 1.1 );
    float a = tile( vec2( q.x / 58.0 - t * 0.155, q.y / 9.5 ) ), ${LIGHT( 'b = a, g = 0.5;', 'b = tile( vec2( q.x / 21.0 - t * 0.52, q.y / 2.6 + 0.4 ) ), g = tile( vec2( q.x / 210.0 - t * 0.045, q.y / 120.0 ) );' )}
    return smoothstep( 0.60, 1.02, a * 0.62 + b * 0.48 * smoothstep( 160.0, 30.0, dist ) + 0.12 + ( g - 0.5 ) * 0.5 ) * ( 0.55 + 0.45 * uGust );
}
// The grass of the island's own ground (clipmap.js), and the part of a pixel that is this grass.
vec3 lawn = vec3( 0.0 );
vec3 plain( float y ) { return mix( mix( vec3( 0.17, 0.32, 0.09 ), vec3( 0.39, 0.38, 0.13 ), smoothstep( 10.0, 50.0, y ) ), vec3( 0.12, 0.19, 0.075 ), smoothstep( 65.0, 145.0, y ) ) * 0.8; }
vec3 earth( inout vec3 N, float dist, inout float fly ) {
    vec2 p = vWorld.xz; float w = vTone.r, salt = vTone.g, big = tile( p / 83.0 ), mid = tile( p.yx / 17.0 + 0.3 ), near_ = smoothstep( 110.0, 14.0, dist ), field = vMat.z / 255.0; vec4 g = texture2D( uRock, p / 5.3 );
    vec3 sand = SAND * mix( vec3( 0.86, 0.80, 0.74 ), vec3( 1.10, 1.12, 1.16 ), big ) * ( 0.86 + 0.28 * mid ); sand = mix( sand, vec3( 0.50, 0.205, 0.085 ) * ( 0.8 + 0.5 * mid ), 0.55 * smoothstep( 26.0, 44.0, vWorld.y ) + 0.30 * smoothstep( 0.62, 0.86, big ) );
    sand = mix( sand, vec3( 0.36, 0.265, 0.110 ), 0.42 * vTone.b * smoothstep( 0.35, 0.7, mid ) );
    vec3 dryg = vec3( 0.385, 0.290, 0.105 ) * ( 0.72 + 0.55 * mid ), green = mix( plain( vWorld.y ), vec3( 0.584, 0.472, 0.272 ), ( 1.0 - field ) * clamp( ( 2.5 - vWorld.y - 0.3 * smoothstep( 0.03, 0.0, field ) ) / 1.5, 0.0, 1.0 ) ) * mix( 1.0, 0.75 + 0.5 * mid, field ); float v = clamp( w + ( g.z - 0.5 ) * 0.35 * w * ( 1.0 - w ) * 4.0, 0.0, 1.0 );
    vec3 c = v < 0.5 ? mix( green, dryg, smoothstep( 0.02, 0.48, v ) ) : mix( dryg, sand, smoothstep( 0.50, 0.92, v ) ); c *= mix( 1.0, 0.74 + 0.52 * g.z, near_ * field );
    lawn = green * ( 1.0 - smoothstep( 0.02, 0.48, v ) );
    // Ripples, across the wind; small stones between them.
    float loose = smoothstep( 0.6, 0.95, v ) * ( 1.0 - salt );
    if ( near_ * loose > 0.01 ) { float u = dot( p, WIND ) + 1.7 * tile( p / 9.0 ) + 0.55 * tile( p.yx / 3.1 ), r = sin( u * 15.0 ), fade = near_ * loose * smoothstep( 0.20, 0.55, tile( p / 31.0 + 0.5 ) ) * smoothstep( 0.30, 0.04, fwidth( u ) ); N = unit( N + vec3( WIND.x, 0.0, WIND.y ) * cos( u * 15.0 ) * 0.17 * fade ); c *= 1.0 + 0.05 * r * fade; }
    c = mix( c, vec3( 0.40, 0.235, 0.145 ) * ( 0.45 + 1.0 * g.z ), smoothstep( 0.35, 0.8, vMat.y / 255.0 + ( g.z - 0.5 ) * 0.5 ) * 0.75 * field );
    if ( salt > 0.02 ) {
        float s = smoothstep( 0.18, 0.62, salt + ( mid - 0.5 ) * 0.5 ); vec3 white = vec3( 0.80, 0.755, 0.68 ) * ( 0.86 + 0.24 * mid );
#ifndef PLAIN
        if ( near_ > 0.0 ) { vec2 q = p / 2.7, i = floor( q ), r = q - i; float d1 = 9.0, d2 = 9.0; for ( int b = -1; b <= 1; b ++ ) for ( int a = -1; a <= 1; a ++ ) { vec2 o = vec2( float( a ), float( b ) ), e = o + vec2( hash( i + o ), hash( i + o + 17.3 ) ) * 0.86 - r; float d = dot( e, e ); if ( d < d1 ) { d2 = d1; d1 = d; } else if ( d < d2 ) d2 = d; } float rim = sqrt( d2 ) - sqrt( d1 ); white *= mix( 1.0, 0.82 + 0.30 * smoothstep( 0.16, 0.05, rim ) - 0.30 * smoothstep( 0.035, 0.0, rim ), near_ ); }
#endif
        c = mix( c, white, s );
    }
    fly *= smoothstep( 0.35, 0.9, v ); return c * vTone.a;
}
vec3 road( float dist, inout float fly ) {
    float x = vUvw.x, half_ = vMat.z / 20.0, w = max( fwidth( x ), 0.001 ), lines = floor( vMat.y + 0.5 ), mid = tile( vWorld.xz / 7.0 ), big = tile( vWorld.zx / 41.0 ), grain = texture2D( uRock, vWorld.xz / 1.9 ).z, near_ = smoothstep( 60.0, 8.0, dist ); float grey = step( 127.5, lines ); lines -= 128.0 * grey;${PLACES ? ' float bays = step( 63.5, lines ); lines -= 64.0 * bays; float zebra = step( 31.5, lines ); lines -= 32.0 * zebra;' : ''} vec3 c = mix( vec3( 0.066, 0.058, 0.053 ), vec3( 0.078, 0.077, 0.077 ), grey ) * ( 0.84 + 0.30 * big ) * mix( 1.0, 0.70 + 0.60 * grain, near_ );
    float lane = abs( abs( x ) - half_ * 0.5 ); c *= 1.0 - 0.16 * smoothstep( 0.55, 0.15, abs( lane - 0.78 ) ) * step( abs( x ), half_ ); ${LIGHT( '', 'c *= 1.0 - 0.30 * smoothstep( 0.012, 0.004, abs( tile( vWorld.xz / 23.0 ) - 0.5 ) ) * near_ * ( 1.0 - 0.5 * grey );' )}
    float worn = 0.62 + 0.38 * smoothstep( 0.28, 0.5, mid ), centre = mod( lines, 2.0 ), l = floor( mod( lines, 4.0 ) / 2.0 ), r = floor( mod( lines, 8.0 ) / 4.0 ), bar = floor( lines / 8.0 );
    c = mix( c, vec3( 0.63, 0.40, 0.055 ), worn * centre * ( line( x - 0.16, 0.06, w ) + line( x + 0.16, 0.06, w ) ) ); c = mix( c, vec3( 0.62, 0.59, 0.53 ), worn * ( l * line( x + half_ - 0.34, 0.07, w ) + r * line( x - half_ + 0.34, 0.07, w ) ) ); float on = bar > 1.5 ? - x : x; if ( bar > 0.5 && on > 0.35 && on < half_ - 0.4 ) c = mix( c, vec3( 0.62, 0.59, 0.53 ), worn );
${PLACES ? `    // Bays to park in, 3.1 m wide, aslant beside the main street (vTone.g); a zebra; oil where cars stand.
    if ( bays > 0.5 ) { float t = vUvw.y - x * 0.45 * vTone.g, g = mod( t, 3.1 ), v = max( fwidth( t ), 0.001 ); c = mix( c, vec3( 0.62, 0.59, 0.53 ), worn * ( line( g - 0.06, 0.05, v ) + line( g - 3.1, 0.05, v ) ) ); c *= 1.0 - 0.35 * smoothstep( 0.7, 0.1, abs( g - 1.55 ) ) * smoothstep( 0.35, 0.75, mid ); }
    if ( zebra > 0.5 ) c = mix( c, vec3( 0.62, 0.59, 0.53 ), worn * smoothstep( -w, w, abs( fract( x / 1.1 ) - 0.5 ) * 1.1 - 0.275 ) );
` : ''}    // Sand has blown in from the edges.
    float in_ = 1.0 - vMat.w / 255.0, edge = vTone.r * 12.0, lies = smoothstep( 0.75, -0.15, edge + ( mid - 0.42 ) * 1.5 + ( big - 0.4 ) * 0.9 ) * 0.85 + 0.07 * smoothstep( 0.55, 0.85, big ); c = mix( c, SAND * ( 0.72 + 0.3 * grain ), lies * in_ ); fly *= - in_; return c;
}
void main() {
    float kind = floor( vMat.x + 0.5 ), dist = length( vView ), ao = 1.0, back = 0.0, shine = 0.0, dark = 0.0, fly = 0.0, ${LIGHT( 'shadow = dist < 75.0 ? getShadowMask() : 1.0;', 'shadow = getShadowMask();' )} vec3 N = unit( vNorm ), V = normalize( cameraPosition - vWorld ), c, glow = vec3( 0.0 );
    if ( kind < 0.5 ) { ao = vMat.w / 255.0; c = rock( N, dist, ao ); }
    else if ( kind < 1.5 ) { fly = 1.0; vec3 M = N; float steep = smoothstep( 0.86, 0.72, N.y + ( tile( vWorld.xz / 6.0 ) - 0.5 ) * 0.10 ); c = earth( M, dist, fly ); if ( steep > 0.0 ) { vec3 R = N; vec4 keep = vMat; c = mix( c, rock( R, dist, vTone.a ), steep ); M = unit( mix( M, R, steep ) ); fly *= 1.0 - steep; lawn *= 1.0 - steep; } N = M; ao = 0.5 + 0.5 * vTone.a; }
    else if ( kind < 2.5 ) { fly = 1.0; c = road( dist, fly ); dark = vMat.w / 255.0; }
    else if ( kind < 3.5 ) { float g = texture2D( uRock, ( abs( N.y ) > 0.7 ? vWorld.xz : vec2( vWorld.x + vWorld.z, vWorld.y ) ) / 2.3 ).z; c = vTone.rgb * mix( 1.0, 0.45 + 1.1 * g, vMat.z / 255.0 ); shine = vMat.y / 255.0; dark = step( 0.5, vMat.w ); glow = c * WARM * vMat.w / 255.0 * 0.95; c = mix( c, SAND * 0.8, dark > 0.0 ? 0.0 : 0.30 * smoothstep( 0.7, 1.0, N.y ) ); }
    else if ( kind < 4.5 ) { c = texture2D( uSigns, vUvw ).rgb * ( 0.90 + 0.1 * tile( vUvw * 3.0 ) ); glow = c * ( 0.06 + 0.22 * uNight ); back = 0.6; }
    else if ( kind < 5.5 ) { c = vTone.rgb * vTone.rgb * 0.5; glow = vTone.rgb * vTone.rgb * ( vMat.y > 0.5 ? 1.3 + 1.2 * uNight : 0.25 + 2.6 * uNight ); }
    else { c = vTone.rgb * ( 0.80 + 0.35 * tile( vWorld.xz * 0.7 + vWorld.y ) ); back = vMat.y / 255.0; if ( dot( N, V ) < 0.0 && back > 0.3 ) N = -N; }
    float d = dot( N, uSunDir ), direct = kind > 5.5 ? max( 0.0, mix( d, 0.55 * abs( d ) + 0.45, back ) ) : max( d, 0.0 ), open = 1.0 - dark, side = 1.0 - abs( N.y );
    // Light from sun and sky; between red walls and over bright sand much comes back from below, warm.
    vec3 light = ( mix( uGround * vec3( 1.5, 0.92, 0.62 ), uSky, 0.5 * N.y + 0.5 ) * 1.05 + uSunCol * max( uSunDir.y, 0.0 ) * vec3( 0.36, 0.205, 0.105 ) * ( 0.35 + 0.65 * side + 1.1 * max( - N.y, 0.0 ) ) ) * mix( 0.45, 1.0, ao ) * ( kind < 0.5 ? 0.45 + 0.55 * ao : 1.0 ) + uSunCol * direct * shadow;
    light = light * mix( 1.0, 0.035, dark ) + vec3( 0.024, 0.030, 0.042 ) * uNight * open; if ( kind > 1.5 && kind < 2.5 ) light += WARM * 0.85 * dark;
    vec3 VN = normalize( ( viewMatrix * vec4( N, 0.0 ) ).xyz ); light += headlights( vView, VN, back );${PLACES ? ' if ( uNight > 0.01 ) { vec4 lamp_ = texture2D( uGlow, ( vWorld.xz - uGlowAt.xy ) * uGlowAt.zw ); light += lamp_.rgb * lamp_.rgb * 2.6 * uNight * open * smoothstep( 10.0, 0.5, vWorld.y - lamp_.a * 64.0 ); }' : ''}
    // Over asphalt (fly < 0) only the crests of the bands show.
    if ( abs( fly ) > 0.01 ) { float s = drifting( vWorld.xz, dist ) * abs( fly ) * smoothstep( 620.0, 240.0, dist ); if ( fly < 0.0 ) s = 0.15 * smoothstep( 0.20, 1.0, s ); vec3 lit = uSky * 0.95 + uSunCol * ( 0.35 + 0.5 * max( uSunDir.y, 0.0 ) ) * mix( 0.5, 1.0, shadow ) + vec3( 0.030, 0.034, 0.042 ) * uNight + headlights( vView, VN, 1.0 ) * 0.7; c = mix( c * light, vec3( 0.80, 0.555, 0.310 ) * lit, clamp( s * 0.62, 0.0, 0.62 ) ); }
    else c = c * light;
    // The island's ground is also lit by the sky picture; measured against it at five hours, so that no line shows where the two meet.
    { float low = 1.0 - clamp( uSunDir.y, 0.0, 1.0 ); low *= low; c += lawn * ( 0.446 * uZenith + vec3( 0.84, 0.49, 0.49 ) * low * low * uSunCol + vec3( 0.04, 0.04, 0.17 ) * uNight * ( 1.0 - low ) ) + lawn.g * 3.8 * vec3( 0.014, 0.0, 0.013 ) * uZenith; }
    c += glow; if ( shine > 0.05 ) { float g = 1.0 - max( dot( N, V ), 0.0 ); g *= g; c += mix( uHorizon, uZenith, clamp( reflect( -V, N ).y, 0.0, 1.0 ) ) * shine * 0.5 * ( 0.2 + 0.8 * g * g ) * open; }
    // One bad number would spread over the picture in the glow.
    if ( ! ( dot( c, vec3( 1.0 ) ) < 1000.0 ) ) c = vec3( 0.30, 0.16, 0.09 );
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
// In the shadow map: what stands, a little thinner than it is; the ground itself and the roads throw no shadow.
const SOLID_VERT = 'attribute vec4 aMat; void main() { gl_Position = aMat.x > 0.5 && aMat.x < 2.5 ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * viewMatrix * vec4( position - normalize( normal ) * ( aMat.x < 0.5 ? 0.45 : 0.02 ), 1.0 ); }', SOLID_FRAG = `
#include <packing>
void main() { gl_FragColor = packDepthToRGBA( gl_FragCoord.z ); }`;
export function createMaterials(T, low) {
    const S = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) }, uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uTime: { value: 0 }, uGust: { value: 0.6 }, uTile: { value: null }, uRock: { value: null }, uBeds: { value: null }, uSigns: { value: null } }; if (PLACES) { const dark = new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat); dark.needsUpdate = true; S.uGlow = { value: dark }; S.uGlowAt = { value: new T.Vector4(0, 0, 1, 1) }; }
    return { shared: S,
        ground: new T.ShaderMaterial({ name: 'W2 desert', uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, T.UniformsLib.lights]), ...S }, vertexShader: VERT, fragmentShader: FRAG, lights: true, fog: true, vertexColors: true, defines: low ? { PLAIN: 1 } : {} }),
        solid: new T.ShaderMaterial({ name: 'W2 desert solid', uniforms: {}, vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG }), ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) };
}
const once = t => { t.onUpdate = () => { t.image = { ...t.image, data: null }; t.onUpdate = null; }; t.needsUpdate = true; return t; };      // the bytes live on the GPU only
export function tileTexture(T, data, size) { const t = new T.DataTexture(data, size, size, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; return once(t); }
export function bedTexture(T, beds) { const n = beds.length / 4, d = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) d[i] = Math.round(255 * (i % 4 === 3 ? beds[i] : Math.sqrt(beds[i]))); const t = new T.DataTexture(d, n, 1, T.RGBAFormat); t.wrapS = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; return once(t); }
// The photograph and its relief in one: x, y of the normal, how bright, and the same evened out over 1/32 of it. Mean brightness 1/2.
export function* packRock(T, colour, relief, size, anisotropy) {
    const read = image => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, size, size); return g; }, A = read(colour); yield; const B = read(relief); yield; for (const i of [colour, relief]) i.close?.(); const out = new Uint8Array(size * size * 4), band = 64, N = 32, cell = size / N, sum = new Float32Array(N * N); let mean = 0;
    for (let y = 0; y < size; y += band) { const a = A.getImageData(0, y, size, band).data, b = B.getImageData(0, y, size, band).data; for (let k = 0; k < a.length; k += 4) { const o = y * size * 4 + k, l = (a[k] * 0.3 + a[k + 1] * 0.55 + a[k + 2] * 0.15); out[o] = b[k]; out[o + 1] = b[k + 1]; out[o + 2] = l; mean += l; const p = o / 4; sum[Math.floor(Math.floor(p / size) / cell) * N + Math.floor(p % size / cell)] += l; } yield; }
    mean /= size * size; const g = 128 / mean, wrap = v => (v + N) % N; for (let i = 0; i < N * N; i++) sum[i] *= g / (cell * cell); for (let y = 0; y < size; y++) { const v = (y + 0.5) / cell - 0.5, j = Math.floor(v), q = v - j; for (let x = 0; x < size; x++) { const u = (x + 0.5) / cell - 0.5, i = Math.floor(u), p = u - i, o = (y * size + x) * 4, m = (sum[wrap(j) * N + wrap(i)] * (1 - p) + sum[wrap(j) * N + wrap(i + 1)] * p) * (1 - q) + (sum[wrap(j + 1) * N + wrap(i)] * (1 - p) + sum[wrap(j + 1) * N + wrap(i + 1)] * p) * q; out[o + 2] = Math.min(255, out[o + 2] * g); out[o + 3] = Math.max(0, Math.min(255, 128 + (m - 128) * 2.2)); } if (y % 48 === 47) yield; }
    const t = new T.DataTexture(out, size, size, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; return once(t);
}
// The sheet of signs, painted on the canvas c: by the worker, whose first look for a font holds no frame up.
export const signSize = low => low ? 1024 : 2048;
export function* paintSigns(c) {
    const w = c.width, h = c.height, g = c.getContext('2d'), U = w / SHEET.cols, V = h / SHEET.rows; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const s of Object.values(SIGNS)) {
        // Drawn as wide as its board is, then pressed into its place on the sheet.
        const [a, b, n, m] = s.at, H = m * V, W = H * s.wide, style = s.style, pad = H * 0.07, L = s.lines; g.save(); g.translate(a * U, b * V); g.scale(n * U / W, 1); g.fillStyle = s.back; g.fillRect(0, 0, W, H); g.strokeStyle = s.ink; g.lineWidth = Math.max(2, H * 0.028); if (style !== 'diamond') g.strokeRect(pad, pad, W - 2 * pad, H - 2 * pad);
        if (style === 'marquee') { g.fillStyle = '#e2a13a'; for (let k = 0; k < 40; k++) for (const e of [0.17, 0.83]) { g.beginPath(); g.arc(W * (0.035 + 0.93 * k / 39), H * e, H * 0.022, 0, 7); g.fill(); } }
        g.fillStyle = s.ink; L.forEach((t, i) => { let e = H * (L.length > 1 ? s.wide > 1.3 ? 0.27 : 0.30 : 0.50); const font = () => { g.font = `${style === 'marquee' ? '700' : '600'} ${Math.round(e)}px ${style === 'marquee' ? 'Georgia, "Times New Roman", serif' : '"Helvetica Neue", Arial, sans-serif'}`; }; font(); while (g.measureText(t).width > W - 3.6 * pad && e > 8) { e *= 0.95; font(); } g.fillText(t, W / 2, H * (L.length > 1 ? 0.33 + 0.35 * i : 0.52)); }); g.restore(); yield;
    }
}
export function signTexture(T, image) {
    const t = new T.Texture(image); t.needsUpdate = true; t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
