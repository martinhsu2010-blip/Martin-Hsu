// T-035-1: shaders of the bay city. Sun and sky are per vertex (as downtown); everything that makes a
// facade is computed in the fragment from two numbers per point: bays round the building and storeys up.
// Each stripe is integrated over the pixel, so mullions and floor lines fade into their mean tone far
// away instead of flickering. No expression divides by zero and every normal has unit length (D-361).
//
// aMat = (layer or style, kind, tint or seed, parameter). Kinds:
//   0 tiled by world position, parameter = tile in decimetres    1 mapped by uv, parameter = glow of the alpha
//   2 facade: layer = style, seed, parameter = frame colour      3 shop front: uv = (64 * trade + metres, 0..1), layer = width in dm
//     (255: a room without ends), tint = name + 16 * variant (name 15 + 64: no sign), parameter = height in dm
//   4 light: parameter / 25 = strength, tint = group of the moving bands (0: steady)
//   5 lens of a traffic light                                    6 facade with moving colour bands
//   7 road: uv = metres (across, along), layer = lane marks      8 glass or polished metal, parameter = reflection
import { PALETTE } from './plan.js';
import { BAND } from './water.js';
import { lin } from '../cbd/geometry.js';
import { shopGlsl, shopUniform, measure, SET_GLSL } from '../shops.js';
export { lightMaterials } from '../cbd/material.js';
// The glass and the water mirror the sky of T-034 as downtown's do (sky/index.js, render): the zenith behind its
// clouds, and at night the moon in place of the sun.
export function mirrorSky(u, { look, L, moon, night }) {
    const cloud = 0.7 * look[L.cu], at = i => (look[L.z + i] + look[L.m + i]) / 2 * (1 - cloud) + (look[L.lit + i] + look[L.shade + i]) / 2 * cloud;
    u.uZenith.value.setRGB(at(0), at(1), at(2));
    if (night) u.uSunDir.value.fromArray(moon);
}

export const L = { PLASTER: 0, ASPHALT: 1, PAVING: 2, PLAZA: 3, SAND: 4, GRASS: 5, FLOWERS: 6, FROND: 7, LEAF: 8, TIMBER: 9, MOSAIC: 10, STONE: 11, GRAVEL: 12, BARK: 13, SIGNS: 14, NOISE: 15, SHOPS: 16 };
export const FRAME = Object.keys(PALETTE);

const COMMON = `
#define TURN 6.2831853
uniform highp sampler2DArray uLayers;
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uBase, uTime;
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// Part of [x - w/2, x + w/2] covered by a stripe [0, d) that repeats every 1.
float cover( float x, float d, float w ) { w = max( w, 0.0005 ); vec2 e = vec2( x - 0.5 * w, x + 0.5 * w ), i = floor( e ) * d + min( fract( e ), vec2( d ) ); return clamp( ( i.y - i.x ) / w, 0.0, 1.0 ); }
vec3 skyAt( vec3 r ) {
    vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) );
    float s = max( dot( r, uSunDir ), 0.0 );
    s *= s; s *= s; s *= s;
    c += uSunCol * 0.20 * s;
    s *= s; s *= s; s *= s; s *= s;
    return c + uSunCol * 1.3 * s;
}`;
const VERT = `
#define HAZE 0.42
attribute vec4 aMat;
#ifdef USE_INSTANCING
attribute vec4 iCell;
#endif
uniform vec3 uSunDir, uSunCol, uSky, uGround;
uniform float uTime;
uniform vec4 uNearTrees;
varying vec2 vUvw;
varying vec3 vWorld, vNorm, vTone, vAmb, vSun;
varying vec4 vMat;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vec4 worldPosition = vec4( position, 1.0 );
    vec3 objectNormal = normal;
    vMat = aMat;
    vTone = color.rgb;
    vUvw = uv;
#ifdef USE_INSTANCING
    // Boats ride on the swell: up and down, and a slow roll.
    if ( iCell.w > 2.5 && iCell.w < 7.5 ) { float a = uTime * 1.1 + iCell.z; worldPosition.y += 0.07 * sin( a ) + worldPosition.z * 0.018 * sin( a * 0.8 + 1.0 ) + worldPosition.x * 0.006 * cos( a * 0.63 ); }
    // Palms and trees move in the wind.
    if ( iCell.w > 0.5 && iCell.w < 2.5 ) { float h = max( position.y - 2.5, 0.0 ); worldPosition.x += h * 0.011 * sin( uTime * 1.3 + iCell.z + position.x * 0.8 ) ; worldPosition.z += h * 0.009 * sin( uTime * 1.7 + iCell.z * 1.7 + position.z ); }
    worldPosition = instanceMatrix * worldPosition;
    objectNormal = mat3( instanceMatrix ) * objectNormal;
    ${SET_GLSL}
    if ( aMat.y > 4.5 && aMat.y < 5.5 ) { float ch = floor( uv.x ); vMat.w = abs( ch - ( ch < 2.5 ? iCell.x : iCell.y ) ) < 0.5 ? 1.0 : 0.0; }
    // Far palms collapse inside the circle of the near ones, in the frame of the swap.
    if ( iCell.w > 1.5 && iCell.w < 2.5 ) { vec2 away = vec2( instanceMatrix[ 3 ].x, instanceMatrix[ 3 ].z ) - uNearTrees.xy; if ( dot( away, away ) < uNearTrees.z ) worldPosition = vec4( instanceMatrix[ 3 ].xyz, 1.0 ); }
#endif
#ifdef USE_INSTANCING_COLOR
    if ( mod( aMat.z, 10.0 ) > 0.5 && ( aMat.y < 1.5 || aMat.y > 7.5 ) ) vTone *= instanceColor;
#endif
    vec3 worldNormal = normalize( objectNormal );
    if ( aMat.y < 0.5 ) {
        vec3 a = abs( worldNormal );
        vec2 plane = a.y > 0.7 ? worldPosition.xz : vec2( dot( worldPosition.xz, vec2( worldNormal.z, - worldNormal.x ) ), worldPosition.y );
        vUvw = plane * 10.0 / max( aMat.w, 1.0 );
    }
    vWorld = worldPosition.xyz;
    vNorm = worldNormal;
    vAmb = mix( uGround, uSky, 0.5 * worldNormal.y + 0.5 );
    vSun = uSunCol * max( dot( worldNormal, uSunDir ), 0.0 );
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= HAZE;      // thinner haze than the open country: the skyline is what one comes to see
#endif
}`;
const f = v => Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(4));
const palette = FRAME.map(k => `vec3( ${lin(PALETTE[k][1]).map(f).join(', ')} )`).join(', ');
// Styles: (mullion of a bay, floor band of a storey, reflection, share of lit windows).
const STYLES = [[0.07, 0.17, 0.60, 0.40], [0.13, 0.30, 0.26, 0.56], [0.30, 0.07, 0.52, 0.38], [0.035, 0.36, 0.58, 0.42], [0.24, 0.24, 0.48, 0.46], [0.06, 0.10, 0.72, 0.36],
    [0.05, 0.12, 0.60, 0.42], [0.03, 0.055, 0.80, 0.34], [0.34, 0.42, 0.34, 0.52], [0.10, 0.10, 0.66, 0.60]];
const FRAG = (mode, low) => `
${COMMON}
varying vec2 vUvw;
varying vec3 vWorld, vNorm, vTone, vAmb, vSun;
varying vec4 vMat;
#include <common>
#include <fog_pars_fragment>
${mode === 'ground' ? `#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>` : ''}
const vec3 WARM = vec3( 1.0, 0.70, 0.40 );
${mode === 'solid' ? `
const vec3 FRAMES[${FRAME.length}] = vec3[]( ${palette} );
const vec4 STYLE[${STYLES.length}] = vec4[]( ${STYLES.map(s => `vec4( ${s.map(f).join(', ')} )`).join(', ')} );
${BAND}
vec3 facade( vec3 N, vec3 V, float dist ) {
    int id = int( vMat.x + 0.5 ), fc = int( vMat.w + 0.5 ), k = min( id, ${STYLES.length - 1} );
    vec4 st = STYLE[ k ];
    vec2 q = vUvw, w = max( abs( dFdx( q ) ) + abs( dFdy( q ) ), vec2( 0.0008 ) ), cell = floor( q );
    float seed = floor( vMat.z + 0.5 ), near = 1.0 - smoothstep( 0.35, 1.1, max( w.x, w.y ) );
    float mull = cover( q.x + 0.5 * st.x, st.x, w.x ), slab = cover( q.y + 0.02, st.y, w.y ), frame;
    if ( id == 6 || id == 9 ) {          // diagonal lattice over the glass
        float g = id == 6 ? 0.25 : 0.5, m = id == 6 ? 0.11 : 0.13;
        float a = cover( q.x * g + q.y * g * 0.5, m, ( w.x + 0.5 * w.y ) * g ), b = cover( q.x * g - q.y * g * 0.5, m, ( w.x + 0.5 * w.y ) * g );
        frame = max( max( a, b ), 0.55 * max( mull, slab ) );
    } else frame = 1.0 - ( 1.0 - mull ) * ( 1.0 - slab );
    // Mechanical storeys: a darker belt every 17 floors.
    float belt = cover( ( q.y + seed ) / 17.0, 0.065, w.y / 17.0 );
    vec3 metal = FRAMES[ min( fc, ${FRAME.length - 1} ) ], light = vAmb + vSun;
    vec3 body = metal * ( light + WARM * uNight * 0.05 );
    // Glass: the tint of the coating, a mirrored sky bent a little per pane, neighbours low in the mirror.
    float h = hash( cell + seed ), h2 = hash( cell * 1.7 + 17.3 + seed );
    // Rooms: three to a bay. They get lights of their own.
    vec2 room = vec2( floor( q.x * 3.0 ), cell.y ); float r1 = hash( room * 1.13 + seed ), r2 = hash( room * 2.31 + 9.7 + seed ), wide = 1.0 - smoothstep( 0.30, 1.0, max( w.x * 3.0, w.y ) );
    vec3 T = normalize( vec3( N.z, 0.0001, - N.x ) );
    vec3 r = reflect( - V, normalize( N + near * ( T * ( h - 0.5 ) * 0.035 + vec3( 0.0, ( h2 - 0.5 ) * 0.02, 0.0 ) ) ) );
    float face = clamp( dot( N, V ), 0.0, 1.0 ), g = 1.0 - face, g2 = g * g, fres = st.z + ( 1.0 - st.z ) * g2 * g2 * g;
    vec3 sky = skyAt( r );
    vec2 cloudAt = r.xz / ( abs( r.y ) + 0.35 );
    sky *= 0.86 + 0.42 * smoothstep( 0.42, 0.72, texture( uLayers, vec3( cloudAt * 0.19 + 0.003 * uTime * 0.1, ${L.NOISE}.0 ) ).b ) * ( 1.0 - uNight );
    float up = vWorld.y - uBase + r.y / max( dot( r, N ), 0.12 ) * 46.0, alongN = dot( vWorld, T ) + dot( r, T ) * 60.0;
    float roof = 26.0 + 70.0 * hash( vec2( floor( alongN / 23.0 ), 3.0 ) );
    vec3 town = uHorizon * vec3( 0.52, 0.56, 0.60 ) + uSky * 0.16 + WARM * uNight * 0.16 * step( 0.6, hash( floor( vec2( alongN * 0.4, up * 0.3 ) ) ) );
    sky = mix( sky, town, 0.75 * smoothstep( -6.0, 6.0, roof - up ) );
    vec3 tint = vTone, inside = tint * ( 0.30 * light + 0.05 * uSky ) * ( 0.80 + 0.4 * h );
    // Curtains and blinds in some windows by day.
    inside = mix( inside, vec3( 0.80, 0.78, 0.72 ) * light * 0.55, near * step( 0.74, h2 ) * smoothstep( 0.0, 0.05, fract( q.y ) - 0.35 - 0.5 * h ) * ( 1.0 - st.z ) );
    vec3 glass = mix( inside, min( sky, vec3( 4.0 ) ) * mix( tint * ( fc == ${FRAME.indexOf('gold')} ? 1.7 : 1.25 ), vec3( 1.0 ), ( fc == ${FRAME.indexOf('gold')} ? 0.04 : 0.30 ) + 0.5 * g2 ), fres );
    // Windows: lit by chance, whole storeys more often than not. Far away only the mean remains.
    float floorLit = hash( vec2( cell.y * 1.31 + seed, 4.0 ) ), lit = step( 0.72 * r1 + 0.28 * floorLit, st.w * ( 0.30 + 0.70 * uNight ) ) * smoothstep( 0.02, 0.35, uNight );
    float mean = st.w * 0.62 * uNight;
    vec3 lamp = mix( mix( vec3( 1.0, 0.70, 0.38 ), vec3( 1.0, 0.86, 0.64 ), r2 ), vec3( 0.66, 0.84, 1.0 ), step( 0.84, r2 ) );
    glass += mix( vec3( 1.0, 0.80, 0.55 ) * mean * 0.62, lamp * lit * ( 0.22 + 1.15 * r2 * r2 ) * ( 0.62 + 0.38 * fract( q.y ) ), wide ) * ( 1.0 - 0.75 * belt );
    vec3 c = mix( glass, body, frame );
    c = mix( c, body * 0.62, belt * 0.8 );
    return c;
}
${shopGlsl({ layer: L.SHOPS, low })}
vec3 shop( vec3 N, vec3 V, float dist ) {
    float trade = floor( vUvw.x / 64.0 + 0.0001 ), x = max( vUvw.x - 64.0 * trade, 0.0 ), high = vMat.w * 0.1, y = vUvw.y * high, wide = floor( vMat.x + 0.5 ) * 0.1, code = floor( vMat.z + 0.5 );
    float mute = step( 63.5, code ), variant = floor( mod( code, 64.0 ) / 16.0 ), name = mod( code, 16.0 ), whole = step( 25.4, wide );
    vec2 w = max( fwidth( vUvw ) * vec2( 1.0, high ), 0.0005 );
    vec3 T = vec3( N.z, 0.0, - N.x ), light = vAmb + vSun;
    float facing = max( dot( N, V ), 0.05 ), top = 0.77 * high;
    // Mullions about every 1.6 m, a plinth, a door with a rail over it, a pier between two shops.
    float n = whole > 0.5 ? 1.8 : wide / max( floor( wide / 1.6 + 0.5 ), 1.0 ), pane = floor( x / n ), end = min( x, wide - x );
    float frame = max( cover( x / n + 0.018, 0.036, w.x / n ), 1.0 - smoothstep( 0.16 - w.y, 0.16 + w.y, y ) );
    float at = whole > 0.5 ? mod( pane, 6.0 ) : pane, door = trade < 13.5 ? 1.0 - step( 0.5, abs( at - 1.0 ) ) : 0.0, u = fract( x / n ) * n;
    if ( door > 0.5 ) frame = max( frame, max( clamp( ( 0.05 - abs( y - 2.35 ) ) / w.y + 0.5, 0.0, 1.0 ) * min( 1.0, 0.1 / w.y ), max( clamp( ( 0.09 - min( u, n - u ) ) / w.x + 0.5, 0.0, 1.0 ), min( 1.0, 0.03 / w.x ) * clamp( ( 0.02 - abs( u - 0.24 ) ) / w.x + 0.5, 0.0, 1.0 ) * step( abs( y - 1.1 ), 0.22 ) ) ) );
    // The room is one box behind the whole front (shops.js); all round a pavilion it has no ends. Not where the fascia hides it.
    vec3 glass = vec3( 0.0 );
    float pier = whole > 0.5 ? 0.0 : clamp( ( 0.17 - end ) / w.x + 0.5, 0.0, 1.0 );
    if ( y < top + 0.03 && max( frame, pier ) < 0.99 ) {
        vec3 room = shopRoom( vec2( x + whole * 216.0, y ), vec2( mix( wide, 512.0, whole ), max( 0.71 * high, 2.6 ) ), trade, variant, vec3( - dot( V, T ), - V.y, facing ), uPixel * dist, dist, vAmb + vSun * 0.3 );
        vec3 r = reflect( - V, N ); float away = ( 1.0 - facing ) * ( 1.0 - facing ); glass = mix( room, min( skyAt( r ), vec3( 2.0 ) ) * 0.7, 0.10 + 0.75 * away * away );
    }
    vec3 c = mix( glass, vec3( 0.16, 0.17, 0.18 ) * light, frame );
    c = mix( c, vec3( 0.60, 0.55, 0.47 ) * ( light + WARM * uNight * 0.3 ), pier );
    if ( y < top - 0.03 ) return c;
    // Fascia with the glowing name; round a corner one on each street, all round a pavilion one every 10.8 m.
    float half_ = 0.353 * high, mid = whole > 0.5 ? ( floor( x / 10.8 + 0.5 ) ) * 10.8 : wide > 11.3 ? ( x < 0.5 * wide ? 2.1 : wide - 2.1 ) : 0.5 * wide;
    vec2 s = vec2( ( x - mid ) / ( 2.0 * half_ ) + 0.5, ( vUvw.y - 0.80 ) / 0.15 );
    // (Pixels at the edge of this branch, whose mip level may be wrong, lie outside of the letters.)
    vec4 t = texture( uLayers, vec3( ( vec2( mod( name, 2.0 ), floor( name / 2.0 ) ) + clamp( vec2( s.x, 1.0 - s.y ), 0.01, 0.99 ) ) / vec2( 2.0, 8.0 ), ${L.SIGNS}.0 ) );
    float h = hash( vec2( name, 3.0 + variant ) ), h2 = hash( vec2( name * 3.1, 5.0 ) );
    vec3 fascia = mix( FRAMES[ 5 ], mix( vec3( 0.10, 0.22, 0.26 ), vec3( 0.36, 0.13, 0.10 ), h2 ), step( 0.4, h ) * ( 1.0 - mute ) ) * ( light + WARM * uNight * 0.3 );
    float on = t.a * ( 1.0 - mute ) * step( 0.0, s.x ) * step( s.x, 1.0 ) * step( 0.0, s.y ) * step( s.y, 1.0 ) * ( 1.0 - smoothstep( 0.11, 0.55, w.x ) );
    fascia = mix( fascia, t.rgb * ( 0.35 + light * 0.6 + 1.5 * uNight ), on );
    return mix( c, fascia, smoothstep( top - 0.03, top + 0.03, y ) );
}` : ''}
${mode === 'ground' ? `
// Lane marks: x metres from the middle, y metres along. Integrated over the pixel like the facades.
float line( float x, float at, float half_, float w ) { return clamp( ( min( x + w, at + half_ ) - max( x - w, at - half_ ) ) / ( 2.0 * w ), 0.0, 1.0 ); }
vec3 road( vec3 c ) {
    float type = vMat.x, x = vUvw.x, ax = abs( x ), wx = max( 0.5 * ( abs( dFdx( x ) ) + abs( dFdy( x ) ) ), 0.004 ), wy = abs( dFdx( vUvw.y ) ) + abs( dFdy( vUvw.y ) );
    float dash = cover( vUvw.y / 9.0, 0.36, wy / 9.0 ), white = 0.0, amber = 0.0, half_ = vMat.w * 0.1;
    if ( type < 0.5 ) return c;
    if ( type < 1.5 ) { amber = line( ax, 0.12, 0.05, wx ); white = line( ax, half_ - 0.35, 0.06, wx ); }
    else if ( type < 2.5 ) { amber = line( ax, 0.13, 0.05, wx ); white = max( line( ax, half_ - 2.35, 0.06, wx ), line( ax, 0.5 * ( half_ - 2.35 ) + 0.06, 0.06, wx ) * dash * step( 6.0, half_ - 2.35 ) ); white = max( white, step( half_ - 2.35, ax ) * cover( vUvw.y / 6.6, 0.018, wy / 6.6 ) ); }
    else if ( type < 3.5 ) { white = max( line( ax, 1.75, 0.06, wx ), max( line( ax, half_ - 2.4, 0.06, wx ), line( ax, 0.5 * ( half_ - 2.4 + 1.75 ), 0.06, wx ) * dash ) ); white = max( white, step( half_ - 2.4, ax ) * cover( vUvw.y / 6.6, 0.018, wy / 6.6 ) ); }
    else if ( type < 4.5 ) white = cover( ( x + 0.3 ) / 1.2, 0.5, wx * 2.0 / 1.2 ) * step( ax, half_ - 0.5 );     // zebra
    else white = 1.0;                                                                                              // stop line
    float worn = 0.72 + 0.28 * texture( uLayers, vec3( vWorld.xz * 0.21, ${L.NOISE}.0 ) ).b;
    c = mix( c, vec3( 0.80, 0.79, 0.74 ), white * worn );
    return mix( c, vec3( 0.72, 0.47, 0.10 ), amber * worn );
}` : ''}
void main() {
    float kind = floor( vMat.y + 0.5 );
    vec3 light = vAmb + vSun${mode === 'ground' ? ' * getShadowMask()' : ''};
    float above = max( vWorld.y - uBase, 0.0 );
    vec3 spill = WARM * uNight * ( 0.42 / ( 1.0 + 0.03 * above * above ) + 0.015 );
    ${mode === 'leaf' ? `vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
    // Mip levels lose coverage: the threshold follows them, so crowns keep their body far away.
    vec2 px = max( abs( dFdx( vUvw ) ), abs( dFdy( vUvw ) ) ) * 256.0;
    if ( texel.a < 0.42 / ( 1.0 + 0.30 * max( log2( max( px.x, px.y ) ), 0.0 ) ) ) discard;
    gl_FragColor = vec4( texel.rgb * vTone * ( light * 1.1 + 0.25 * uSky + spill ), 1.0 );`
        : mode === 'ground' ? `vec3 c = vTone * texture( uLayers, vec3( kind > 6.5 ? vWorld.xz / 5.0 : vUvw, kind > 6.5 ? ${L.ASPHALT}.0 : floor( vMat.x + 0.5 ) ) ).rgb;
    if ( kind > 6.5 ) c = road( c );
    // A second, larger scale of tone, so that no tile pattern shows from the air.
    c *= 0.86 + 0.28 * texture( uLayers, vec3( vWorld.xz / 97.0, ${L.NOISE}.0 ) ).b;
    // Pools of light under the lamps come from their own mesh; here only the general glow of the streets.
    gl_FragColor = vec4( c * ( light + spill * 0.42 ), 1.0 );`
        : `vec3 c;
    vec3 N = normalize( vNorm ), V = cameraPosition - vWorld;
    float dist = length( V );
    V /= max( dist, 0.01 );
    if ( kind > 1.5 && kind < 2.5 ) c = facade( N, V, dist );
    else if ( kind > 5.5 && kind < 6.5 ) { c = facade( N, V, dist ) + band( vWorld.y, vMat.z ) * uNight * ( 0.16 + 2.6 * cover( vUvw.y + 0.02, 0.18, max( abs( dFdx( vUvw.y ) ) + abs( dFdy( vUvw.y ) ), 0.0008 ) ) ); }
    else if ( kind > 2.5 && kind < 3.5 ) c = shop( N, V, dist );
    else if ( kind > 3.5 && kind < 4.5 ) {
        // Halls (layer 1): lamps at the floor, darker upwards, mullions and storeys in front.
        vec2 w = abs( dFdx( vUvw ) ) + abs( dFdy( vUvw ) );
        float hall = vMat.x < 0.5 ? 1.0 : ( 0.10 + 0.95 * exp( - max( vUvw.y, 0.0 ) * 0.75 ) ) * ( 1.0 - 0.8 * cover( vUvw.x, 0.16, w.x ) ) * ( 1.0 - 0.7 * cover( vUvw.y, 0.12, w.y ) );
        vec3 e = vMat.z > 0.5 ? band( vWorld.y + dot( vWorld.xz, vec2( 0.31, 0.17 ) ), vMat.z ) : vTone; c = ( vMat.z > 0.5 ? vec3( 0.75 ) : vTone ) * 0.45 * light + e * uNight * vMat.w / 25.0 * hall; }
    else if ( kind > 4.5 && kind < 5.5 ) c = vTone * mix( 0.05 + 0.10 * light, vec3( 1.5 + 0.9 * uNight ), vMat.w );
    else if ( kind > 7.5 ) {
        float g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), k = vMat.w / 255.0;
        c = vTone * ( light * ( 1.0 - 0.6 * k ) + spill ) + min( skyAt( reflect( - V, N ) ), vec3( 4.0 ) ) * mix( vTone, vec3( 1.0 ), 0.4 ) * ( k + ( 1.0 - k ) * g * g * g * g * 0.8 );
    } else {
        vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
        light *= mix( 0.72, 1.0, smoothstep( 0.0, 10.0, above ) );
        c = texel.rgb * vTone * ( light + spill );
        if ( kind > 0.5 ) c += texel.rgb * texel.a * ( vMat.w / 255.0 ) * ( 0.12 + 2.4 * uNight );
    }
    gl_FragColor = vec4( c, 1.0 );`}
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

const POOL_VERT = `#include <common>
varying vec2 vUvw;
varying vec3 vTone;
#include <fog_pars_vertex>
void main() {
    vUvw = uv;
    vTone = instanceColor;
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
    gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const POOL_FRAG = `uniform float uNight;
varying vec2 vUvw;
varying vec3 vTone;
#include <common>
#include <fog_pars_fragment>
void main() {
    vec2 q = max( 1.0 - vUvw * vUvw, vec2( 0.0 ) );
    float a = q.x * q.x * q.y * q.y * uNight;
#ifdef USE_FOG
    a *= exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
#endif
    gl_FragColor = vec4( vTone * a, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

// The painted layers. The bytes live on the GPU only; a lost context disposes and rebuilds the city.
export function layerTexture(T, data, size, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, data.length / (size * size * 4));
    t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
    return t;
}

export function createMaterials(T, layers, low = false) {
    const shared = {
        uLayers: { value: layers }, uShop: shopUniform(), uPixel: { value: 0.001 }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) },
        uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uBase: { value: 4.7 }, uTime: { value: 0 }, uNearTrees: { value: new T.Vector4(0, 0, 0, 0) }
    };
    const make = (name, mode, options = {}) => { const m = new T.ShaderMaterial({ name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, options.lights ? T.UniformsLib.lights : {}]), ...shared },
        vertexShader: VERT, fragmentShader: FRAG(mode, low), vertexColors: true, fog: true, ...options }); if (mode === 'solid') m.onBeforeRender = measure(shared.uPixel); return m; };
    const pool = new T.ShaderMaterial({ name: 'W2 bay pool', uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uNight: shared.uNight }, vertexShader: POOL_VERT, fragmentShader: POOL_FRAG,
        vertexColors: true, fog: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    const leafDepth = new T.ShaderMaterial({ name: 'W2 bay leaf depth', uniforms: { uLayers: shared.uLayers }, side: T.DoubleSide,
        vertexShader: `attribute vec4 aMat;
varying vec3 vCut;
void main() {
    vCut = vec3( uv, aMat.x );
    vec4 p = vec4( position, 1.0 );
#ifdef USE_INSTANCING
    p = instanceMatrix * p;
#endif
    gl_Position = projectionMatrix * modelViewMatrix * p;
}`,
        fragmentShader: `uniform highp sampler2DArray uLayers;
varying vec3 vCut;
#include <packing>
void main() {
    if ( texture( uLayers, vCut ).a < 0.40 ) discard;
    gl_FragColor = packDepthToRGBA( gl_FragCoord.z );
}` });
    return { shared, leafDepth, pool, solid: make('W2 bay solid', 'solid'), leaf: make('W2 bay leaf', 'leaf', { side: T.DoubleSide }),
        ground: make('W2 bay ground', 'ground', { lights: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
}
export { COMMON };
