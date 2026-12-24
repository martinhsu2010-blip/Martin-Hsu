// T-032 L3b-2: shaders of the old town. Sun and sky are per vertex (as downtown and in the bay city). A facade is one
// quad per side: windows, frames, shutters, string courses, plinth and shop front are computed in the fragment from
// two numbers, bays along the wall and storeys up. Every stripe is integrated over the pixel and far away the mean
// colour of the facade remains, so that nothing flickers. No expression divides by zero, every normal has unit length.
//
// aMat = (layer, kind, tint or seed, parameter). Kinds:
//   0 tiled by world position, parameter = tile in decimetres      1 mapped by uv, parameter = glow of the picture at night
//   2 facade: layer = wall + 4 * window style, seed, parameter = accent + 8 * storeys + 64 * shop front
//   3 shop window or door: uv = (64 * trade + metres, metres above the floor), layer = width of the shop in dm, tint = variant,
//     parameter = height of its ceiling in dm; the room behind it is that of T-036 (../shops.js)
//   4 light: parameter / 25 = strength      5 letters over a board: parameter = colour of the letters
//   6 striped cloth, uv.x = stripes          7 road: uv = metres (across, along), layer = marks, parameter = half width in dm
//   8 glass or polished metal, parameter = reflection              9 railing: uv.x = bars
import { L } from './paint.js';
import { SHUTTER } from './plan.js';
import { lin } from '../cbd/geometry.js';
import { shopGlsl, shopUniform, measure, SET_GLSL } from '../shops.js';
export { lightMaterials } from '../cbd/material.js';
export { L };
// The glass mirrors the sky of T-034 as downtown's does (sky/index.js, render): the zenith behind its clouds, at night the moon.
export function mirrorSky(u, { look, L: k, moon, night }) {
    const cloud = 0.7 * look[k.cu], at = i => (look[k.z + i] + look[k.m + i]) / 2 * (1 - cloud) + (look[k.lit + i] + look[k.shade + i]) / 2 * cloud;
    u.uZenith.value.setRGB(at(0), at(1), at(2));
    if (night) u.uSunDir.value.fromArray(moon);
}
// The painted layers. The bytes live on the GPU only; a lost context disposes and rebuilds the city.
export function layerTexture(T, data, size, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, data.length / (size * size * 4));
    t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
    return t;
}

const f = v => Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(4));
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
    if ( iCell.w > 0.5 && iCell.w < 2.5 ) { float h = max( position.y - 2.2, 0.0 ); worldPosition.x += h * 0.011 * sin( uTime * 1.3 + iCell.z + position.x * 0.8 ); worldPosition.z += h * 0.009 * sin( uTime * 1.7 + iCell.z * 1.7 + position.z ); }
    worldPosition = instanceMatrix * worldPosition;
    objectNormal = mat3( instanceMatrix ) * objectNormal;
    // Far trees fold away inside the circle of the near ones, in the frame of the swap.
    if ( iCell.w > 1.5 && iCell.w < 2.5 ) { vec2 away = vec2( instanceMatrix[ 3 ].x, instanceMatrix[ 3 ].z ) - uNearTrees.xy; if ( dot( away, away ) < uNearTrees.z ) worldPosition = vec4( instanceMatrix[ 3 ].xyz, 1.0 ); }
    // Goods: one mesh holds several sets; iCell.x says which one is shown (aMat.z = 10 * set).
    if ( iCell.w > 3.5 && iCell.w < 4.5 && aMat.z > 9.0 && abs( aMat.z * 0.1 - iCell.x ) > 0.45 ) worldPosition = vec4( instanceMatrix[ 3 ].xyz, 1.0 );
    ${SET_GLSL}
#endif
#ifdef USE_INSTANCING_COLOR
    if ( abs( mod( aMat.z, 10.0 ) - 1.0 ) < 0.5 && aMat.y != 2.0 ) vTone *= instanceColor;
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
    vFogDepth *= HAZE;
#endif
}`;
const accents = SHUTTER.map(h => `vec3( ${lin(h).map(f).join(', ')} )`).join(', ');
// Windows: (half width in bays, foot, head, width of the shutters). Paris, Barcelona, London, Munich as flavours of one town.
const WIN = [[0.185, 0.05, 0.80, 0.0], [0.17, 0.07, 0.82, 0.16], [0.19, 0.27, 0.80, 0.0], [0.155, 0.26, 0.78, 0.15]];
const COMMON = `
uniform highp sampler2DArray uLayers;
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uBase, uTime;
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// Part of [x - w/2, x + w/2] covered by a stripe [0, d) that repeats every 1.
float cover( float x, float d, float w ) { w = max( w, 0.0005 ); vec2 e = vec2( x - 0.5 * w, x + 0.5 * w ), i = floor( e ) * d + min( fract( e ), vec2( d ) ); return clamp( ( i.y - i.x ) / w, 0.0, 1.0 ); }
// Part of the pixel of width w round x inside [a, b].
float span( float x, float a, float b, float w ) { return clamp( ( min( x + 0.5 * w, b ) - max( x - 0.5 * w, a ) ) / w, 0.0, 1.0 ); }
vec3 skyAt( vec3 r ) { vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) ); float s = max( dot( r, uSunDir ), 0.0 ); s *= s; s *= s; s *= s; c += uSunCol * 0.20 * s; s *= s; s *= s; s *= s; s *= s; return c + uSunCol * 1.3 * s; }`;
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
${mode === 'solid' ? shopGlsl({ layer: L.ROOMS, low }) + `
const vec3 ACCENT[8] = vec3[]( ${accents} );
const vec4 WIN[4] = vec4[]( ${WIN.map(w => `vec4( ${w.map(f).join(', ')} )`).join(', ')} );
const vec3 TRIM = vec3( 0.83, 0.78, 0.68 );
vec3 facade( vec3 N, vec3 V ) {
    int id = int( vMat.x + 0.5 ), wall = id & 3, style = id >> 2, p = int( vMat.w + 0.5 ), top = ( p >> 3 ) & 7;
    bool shop = ( p & 64 ) != 0;
    vec3 accent = ACCENT[ p & 7 ], light = vAmb + vSun, T = vec3( N.z, 0.0, - N.x );
    vec2 q = vUvw, w = max( abs( dFdx( q ) ) + abs( dFdy( q ) ), vec2( 0.001 ) ), cell = floor( q ), u = q - cell;
    float seed = floor( vMat.z + 0.5 ), h = hash( cell + seed ), h2 = hash( cell * 1.7 + 17.3 + seed ), storey = cell.y, x = u.x - 0.5;
    // The wall in its own colour; stone below the first floor and at the foot.
    vec2 at = vec2( dot( vWorld, T ), vWorld.y );
    bool roof = wall == 3;
    vec3 tex = texture( uLayers, vec3( at / ( wall == 0 ? 4.6 : wall == 1 ? 3.4 : wall == 2 ? 2.2 : 2.6 ), float( wall ) ) ).rgb;
    float stain = texture( uLayers, vec3( at / vec2( 23.0, 31.0 ), ${L.NOISE}.0 ) ).g;
    vec3 body = vTone * tex * ( 0.88 + 0.2 * stain );
    float foot = roof ? 0.0 : clamp( ( 0.0 - q.y ) / w.y + 0.5, 0.0, 1.0 ), low = roof ? 0.0 : clamp( ( 1.0 - q.y ) / w.y + 0.5, 0.0, 1.0 );
    if ( wall != 3 ) { vec3 ash = texture( uLayers, vec3( at / 3.0, ${L.ASHLAR}.0 ) ).rgb; body = mix( body, mix( vTone, TRIM, 0.5 ) * ash * 0.92, low * ( style == 0 || style == 3 ? 0.9 : 0.55 ) ); body = mix( body, vec3( 0.40, 0.37, 0.33 ) * ash, foot ); }
    // The window of this bay and storey.
    vec4 win = WIN[ style ];
    bool attic = storey > 0.5 && storey > float( top ) - 1.5 && top > 3, front = storey < 0.5;
    float a = win.x, y0 = win.y, y1 = win.z - 0.02 * max( storey - 1.0, 0.0 ), sh = win.w;
    if ( attic ) { y0 = max( y0, 0.28 ); y1 = min( y1, 0.70 ); }
    if ( roof ) { a = 0.17; y0 = 0.22; y1 = 0.72; sh = 0.0; }
    if ( front ) { a = shop ? 0.455 : 0.17; y0 = shop ? 0.13 : 0.34; y1 = shop ? 0.72 : 0.76; sh = 0.0; }
    if ( q.y < 0.0 || q.y > float( top ) ) a = -1.0;       // plinth and parapet
    float arch = style == 1 && ! roof && ! ( front && shop ) ? 0.10 : 0.0, head = y1 - arch * clamp( x * x / ( a * a + 0.0001 ), 0.0, 1.0 );
    float inX = span( x, - a, a, w.x ), inY = span( u.y, y0, head, w.y ), open = a > 0.0 ? inX * inY : 0.0;
    float rim = a > 0.0 ? span( x, - a - 0.045, a + 0.045, w.x ) * span( u.y, y0 - 0.035, head + 0.05, w.y ) : 0.0;
    float near = 1.0 - smoothstep( 0.35, 0.9, max( w.x, w.y ) );
    vec3 trim = mix( TRIM, vTone * 1.15, 0.25 );
    float wing = sh > 0.0 && a > 0.0 ? ( span( abs( x ), a + 0.015, a + 0.015 + sh, w.x ) ) * inY : 0.0;
    vec3 c = mix( body, trim, max( rim * ( style == 2 ? 0.7 : 0.95 ), 0.0 ) );
    float slats = cover( u.y * 24.0, 0.45, w.y * 24.0 );
    c = mix( c, accent * ( 1.0 - 0.35 * slats ), wing );
    // String courses at the floors, a cornice line under the top.
    float line_ = storey > 0.5 && ! roof ? span( u.y, 0.0, 0.055, w.y ) * ( storey < 1.5 || style == 0 || style == 3 ? 1.0 : 0.35 ) : 0.0;
    c = mix( c, trim, line_ * 0.85 );
    if ( shop && front ) c = mix( c, accent * 0.8, span( u.y, 0.76, 0.96, w.y ) );
    vec3 flat_ = c * ( light + WARM * uNight * 0.10 );
    // Depth of the reveal: the pane lies 0.2 m behind the wall, moved by the view direction.
    float facing = max( dot( N, V ), 0.12 );
    vec2 back = vec2( x, u.y ) - vec2( dot( V, T ) * 0.075, V.y * 0.065 ) / facing * near;
    float pane = span( back.x, - a, a, w.x ) * span( back.y, y0, head, w.y );
    vec3 side = body * 0.62 * light;
    // Behind it a dark room, curtains, some lamps; before it the mirrored sky.
    float curtain = step( 0.35, h ) * smoothstep( 0.0, 0.03, abs( back.x ) - a * ( 0.35 + 0.5 * h2 ) );
    vec3 room = mix( vec3( 0.050, 0.055, 0.060 ) + 0.06 * h2, vec3( 0.55, 0.52, 0.46 ), front ? 0.0 : curtain * 0.8 );
    vec3 r = reflect( - V, normalize( N + near * ( T * ( h - 0.5 ) * 0.05 + vec3( 0.0, ( h2 - 0.5 ) * 0.03, 0.0 ) ) ) );
    float g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), g2 = g * g, fres = 0.10 + 0.9 * g2 * g2 * g;
    vec3 sky = mix( uHorizon * 0.42 + uSky * 0.12, skyAt( r ), smoothstep( -0.05, 0.35, r.y + 0.10 * ( h - 0.5 ) + 0.03 * storey ) );
    float dusk = smoothstep( 0.02, 0.35, uNight ), lit = front && shop ? 1.0 : step( h2 * 0.8 + 0.2 * hash( vec2( storey, seed ) ), 0.46 );
    vec3 lamp = mix( vec3( 1.0, 0.66, 0.34 ), vec3( 1.0, 0.84, 0.60 ), hash( cell + 5.1 + seed ) );
    vec3 glow = lamp * lit * dusk * ( front && shop ? 0.9 : 0.30 + 0.75 * h ) * ( 0.65 + 0.35 * u.y ) * mix( 1.0, 0.72, curtain );
    vec3 glass = mix( room * ( 0.5 * light + 0.1 ) + glow, min( sky, vec3( 4.0 ) ), fres );
    // Glazing bars.
    vec2 g3 = front && shop ? vec2( 1.5, 0.0 ) : vec2( 1.0, style == 2 ? 2.0 : 3.0 );
    float bx = back.x / max( a, 0.05 ) * 0.5 + 0.5, by = ( u.y - y0 ) / max( y1 - y0, 0.05 ), wx = w.x / max( 2.0 * a, 0.1 ), wy = w.y / max( y1 - y0, 0.05 );
    float bars = max( cover( bx * ( g3.x + 1.0 ) + 0.05, 0.10, wx * ( g3.x + 1.0 ) ), g3.y > 0.5 ? cover( by * g3.y + 0.03, 0.06, wy * g3.y ) : 0.0 );
    glass = mix( glass, ( front && shop ? accent * 0.5 : vec3( 0.80, 0.78, 0.73 ) ) * light * 0.85, bars * ( 0.4 + 0.6 * near ) );
    // Iron in front of French windows.
    if ( ( style == 0 || style == 1 ) && ! front && ! roof && ! attic ) glass = mix( glass, vec3( 0.045, 0.05, 0.055 ) * ( light + 0.2 ), span( u.y, y0, y0 + 0.24, w.y ) * max( cover( x * 14.0, 0.30, w.x * 14.0 ), span( u.y, y0 + 0.215, y0 + 0.24, w.y ) ) );
    vec3 inside = mix( side, glass, pane );
    c = mix( flat_, inside, open );
    // Far away: the mean of the bay.
    float share = roof ? 0.17 : 0.26;
    vec3 mean = mix( mix( body, trim, 0.16 ), accent, sh > 0.0 ? 0.13 : 0.0 ) * ( light + WARM * uNight * 0.10 ) * ( 1.0 - share ) + share * ( vec3( 0.06 ) * light + min( sky, vec3( 3.0 ) ) * 0.16 + vec3( 1.0, 0.75, 0.47 ) * dusk * 0.34 );
    if ( q.y < 0.0 || q.y > float( top ) ) mean = flat_;
    c = mix( mean, c, 1.0 - smoothstep( 0.45, 1.3, max( w.x, w.y ) ) );
    // Darker toward the foot: the streets are narrow.
    return c * mix( 0.74, 1.0, smoothstep( -0.5, 3.0, q.y + ( roof ? 9.0 : 0.0 ) ) );
}
// The pane of a shop: the room of its trade (../shops.js) behind glass that mirrors the sky.
vec3 pane( vec3 N, vec3 V, float dist ) {
    float trade = floor( vUvw.x / 64.0 + 0.0001 ), g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 );
    vec3 T = vec3( N.z, 0.0, - N.x ), room = shopRoom( vec2( vUvw.x - 64.0 * trade, vUvw.y ), vec2( vMat.x * 0.1, max( vMat.w * 0.1, 2.6 ) ), trade, floor( vMat.z + 0.5 ), vec3( - dot( V, T ), - V.y, max( dot( N, V ), 0.10 ) ), uPixel * dist, dist, vAmb + vSun * 0.3 );
    return mix( room, min( skyAt( reflect( - V, N ) ), vec3( 3.0 ) ) * 0.7, 0.08 + 0.8 * g * g * g * g );
}` : ''}
${mode === 'ground' ? `
float line( float x, float at, float half_, float w ) { return clamp( ( min( x + w, at + half_ ) - max( x - w, at - half_ ) ) / ( 2.0 * w ), 0.0, 1.0 ); }
// Marks: 1 dashes in the middle, 2 a zebra, 3 parking strip in setts at both sides, 4 lane of setts with a gutter in the middle.
vec3 road( vec3 c, float shade ) {
    float type = vMat.x, x = vUvw.x, ax = abs( x ), wx = max( 0.5 * ( abs( dFdx( x ) ) + abs( dFdy( x ) ) ), 0.004 ), wy = abs( dFdx( vUvw.y ) ) + abs( dFdy( vUvw.y ) ), half_ = vMat.w * 0.1;
    float worn = 0.70 + 0.30 * shade;
    if ( type > 3.5 ) return c * ( 1.0 - 0.30 * line( ax, 0.0, 0.16, wx ) - 0.22 * line( ax, half_ - 0.16, 0.12, wx ) );
    if ( type > 1.5 && type < 2.5 ) return mix( c, vec3( 0.74, 0.73, 0.68 ), cover( ( x + 0.3 ) / 1.1, 0.5, wx * 2.0 / 1.1 ) * worn );
    float gutter = line( ax, half_ - 0.2, 0.16, wx );
    c = mix( c, vec3( 0.30, 0.28, 0.25 ), gutter * 0.8 );
    if ( type > 0.5 ) c = mix( c, vec3( 0.74, 0.73, 0.68 ), line( ax, 0.0, 0.06, wx ) * cover( vUvw.y / 7.5, 0.34, wy / 7.5 ) * worn );
    return c;
}` : ''}
void main() {
    float kind = floor( vMat.y + 0.5 );
    vec3 light = vAmb + vSun${mode === 'ground' ? ' * getShadowMask()' : ''};
    float above = max( vWorld.y - uBase, 0.0 );
    vec3 spill = WARM * uNight * ( 0.36 / ( 1.0 + 0.02 * above * above ) + 0.03 );
    ${mode === 'leaf' ? `vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
    // Mip levels lose coverage: the threshold follows them, so crowns keep their body far away.
    vec2 px = max( abs( dFdx( vUvw ) ), abs( dFdy( vUvw ) ) ) * 256.0;
    if ( texel.a < 0.42 / ( 1.0 + 0.30 * max( log2( max( max( px.x, px.y ), 0.001 ) ), 0.0 ) ) ) discard;
    gl_FragColor = vec4( texel.rgb * vTone * ( light * 1.1 + 0.25 * uSky + spill * 0.3 ), 1.0 );`
        : mode === 'ground' ? `vec3 n2 = texture( uLayers, vec3( vWorld.xz / 83.0, ${L.NOISE}.0 ) ).rgb;
    bool lane = kind > 6.5 && vMat.x > 3.5;
    vec3 c = vTone * texture( uLayers, vec3( kind > 6.5 ? vWorld.xz / ( lane ? 3.4 : 5.0 ) : vUvw, kind > 6.5 ? ( lane ? ${L.SETTS}.0 : ${L.ASPHALT}.0 ) : floor( vMat.x + 0.5 ) ) ).rgb;
    if ( kind > 6.5 ) c = road( c, n2.b );
    c *= 0.84 + 0.18 * n2.r + 0.14 * n2.g;      // larger scales of tone, so that no tile pattern shows from the air
    gl_FragColor = vec4( c * ( light + spill * 0.45 ), 1.0 );`
        : `vec3 c;
    vec3 N = normalize( vNorm ), V = cameraPosition - vWorld;
    float dist = length( V );
    V /= max( dist, 0.01 );
    if ( kind > 1.5 && kind < 2.5 ) c = facade( N, V );
    else if ( kind > 2.5 && kind < 3.5 ) c = pane( N, V, dist );
    else if ( kind > 3.5 && kind < 4.5 ) c = vTone * ( 0.72 * light + 0.05 + uNight * vMat.w / 25.0 );
    else if ( kind > 4.5 && kind < 5.5 ) {
        float on = texture( uLayers, vec3( vUvw, ${L.FONT}.0 ) ).a;
        vec3 ink = vMat.w < 0.5 ? vec3( 0.93, 0.88, 0.74 ) : vMat.w < 1.5 ? vec3( 0.85, 0.60, 0.20 ) : vec3( 0.05, 0.05, 0.06 );
        c = mix( vTone * ( light + spill ), ink * ( light + vec3( 0.9, 0.75, 0.5 ) * uNight ), on );
    }
    else if ( kind > 5.5 && kind < 6.5 ) c = mix( vTone, vec3( 0.86, 0.83, 0.76 ), cover( vUvw.x, 0.5, abs( dFdx( vUvw.x ) ) + abs( dFdy( vUvw.x ) ) ) ) * ( light + spill + WARM * uNight * 0.12 );
    else if ( kind > 8.5 ) c = mix( vTone * 0.62, vec3( 0.035, 0.04, 0.045 ), max( cover( vUvw.x, 0.24, abs( dFdx( vUvw.x ) ) + abs( dFdy( vUvw.x ) ) ), span( vUvw.y, 0.90, 1.0, max( abs( dFdx( vUvw.y ) ) + abs( dFdy( vUvw.y ) ), 0.001 ) ) ) ) * ( light + spill );
    else if ( kind > 7.5 ) {
        float g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), k = vMat.w / 255.0;
        c = vTone * ( light * ( 1.0 - 0.6 * k ) + spill ) + min( skyAt( reflect( - V, N ) ), vec3( 4.0 ) ) * mix( vTone, vec3( 1.0 ), 0.4 ) * ( k + ( 1.0 - k ) * g * g * g * g * 0.8 );
    } else {
        vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
        c = texel.rgb * vTone * ( light + spill );
        if ( kind > 0.5 ) c += texel.rgb * vTone * ( vMat.w / 255.0 ) * ( 0.05 + 1.6 * uNight );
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
// Light on the ground brightens what is there (colour x (1 + light)): setts stay setts and a lawn stays green.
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

export function createMaterials(T, layers, low = false) {
    const shared = {
        uLayers: { value: layers }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) },
        uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uBase: { value: 2.4 }, uTime: { value: 0 }, uNearTrees: { value: new T.Vector4(0, 0, 0, 0) },
        uPixel: { value: 0.001 }, uShop: shopUniform()
    };
    const make = (name, mode, options = {}) => new T.ShaderMaterial({ name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, options.lights ? T.UniformsLib.lights : {}]), ...shared }, vertexShader: VERT, fragmentShader: FRAG(mode, low), vertexColors: true, fog: true, ...options });
    const pool = new T.ShaderMaterial({ name: 'W2 old town pool', uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uNight: shared.uNight }, vertexShader: POOL_VERT, fragmentShader: POOL_FRAG, vertexColors: true, fog: true, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    const leafDepth = new T.ShaderMaterial({ name: 'W2 old town leaf depth', uniforms: { uLayers: shared.uLayers }, side: T.DoubleSide,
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
    const solid = make('W2 old town solid', 'solid'); solid.onBeforeRender = measure(shared.uPixel);
    return { shared, leafDepth, pool, solid, leaf: make('W2 old town leaf', 'leaf', { side: T.DoubleSide }),
        ground: make('W2 old town ground', 'ground', { lights: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
}
