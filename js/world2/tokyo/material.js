// T-039: shaders of the city. Sun and sky per vertex, the game's sun shadow per fragment. One program draws all that is
// solid, one all that is cut out, both out of the same buffers (arena.js). aMat = (layer or style, kind, t, p); the kinds are
// made in geo.js:
//   0 tiled by world position, p = tile in decimetres, t = light of lamps near by     1 mapped by uv, p = glow of the alpha
//   2 painted wall: uv = [bays, storeys], p = size of a bay, t = seed                 3 the glass of a real window, same uv
//   4 light, p / 25 = strength       5 curtain wall, uv in metres, l = pattern, t = seed, p = tone of the frame
//   6 shop window (shops.js)         7 carriageway: uv = [metres from the middle, metres along], l = markings, t = neon near by
//   8 polished, p = reflection       9 sign                 10 screen of four pictures  11 running text
//  12 as 1, coloured where the alpha is low                 13 paint on the road
import { L, LAYERS, S } from './paint.js';
import { SHEET, SHEETS } from './signs.js';
import { shopGlsl, shopUniform, measure } from '../shops.js';
export { lightMaterials } from '../cbd/material.js';
export { mirrorSky } from '../bay/material.js';

// Openings of the painted walls: half width in parts of a bay, foot and head in parts of a storey, bars across.
const STYLE = { NONE: [0, 0, 0, 0], SASH: [0.33, 0.30, 0.80, 2], BALCONY: [0.42, 0.04, 0.82, 2], RIBBON: [0.47, 0.30, 0.80, 2], SQUARE: [0.24, 0.36, 0.76, 1], TALL: [0.27, 0.08, 0.86, 1], GRID: [0.43, 0.14, 0.88, 1], LATTICE: [0.37, 0.26, 0.82, 6], SHOJI: [0.44, 0.08, 0.82, 4], LOUVRE: [0.42, 0.18, 0.84, 9], GALLERY: [0.5, 0.0, 0.86, 3], PAIR: [0.38, 0.26, 0.82, 3] };
const f = v => Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(4)), names = Object.keys(S);
const HAZE = 0.55;

const HEAD = `
precision highp sampler2DArray;
uniform sampler2DArray uLayers, uSigns;
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime;
const vec3 WARM = vec3( 1.0, 0.70, 0.42 );
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// Part of [x - w/2, x + w/2] covered by a stripe [0, d) that repeats every 1.
float cover( float x, float d, float w ) { w = max( w, 0.0005 ); vec2 e = vec2( x - 0.5 * w, x + 0.5 * w ), i = floor( e ) * d + min( fract( e ), vec2( d ) ); return clamp( ( i.y - i.x ) / w, 0.0, 1.0 ); }
vec3 skyAt( vec3 r ) { vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) ); float s = max( dot( r, uSunDir ), 0.0 ); s *= s; s *= s; s *= s; c += uSunCol * 0.20 * s; s *= s; s *= s; s *= s; return c + uSunCol * 1.1 * s; }`;
const VERT = `
attribute vec4 aMat;
uniform vec3 uSunDir, uSunCol, uSky, uGround;
uniform float uTime, uTurn, uHide;
varying vec2 vUvw;
varying vec3 vWorld, vNorm, vTone, vAmb, vSun;
varying vec4 vMat;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
#ifdef WHEEL
    // The big wheel: the rim turns, the cabins (their number in the alpha of the colour) stay upright.
    float turn = uTime * 0.035 + uTurn, k = floor( color.a * 255.0 + 0.5 ); vec3 at = position, side = normal;
    if ( k > 254.5 ) { mat2 r = mat2( cos( turn ), - sin( turn ), sin( turn ), cos( turn ) ); at.xy = r * at.xy; side.xy = r * side.xy; }
    else { float a = k * 6.2831853 / WHEEL + turn; at.xy += RADIUS * vec2( sin( a ), cos( a ) ); if ( k == uHide ) at = vec3( 0.0 ); }
#else
    vec3 at = position, side = normal;
#endif
    vec4 worldPosition = modelMatrix * vec4( at, 1.0 );
    vec3 worldNormal = normalize( mat3( modelMatrix ) * side );
    vMat = aMat; vTone = color.rgb; vUvw = uv;
#ifdef LEAFY
    if ( aMat.z > 0.5 ) { float h = 0.12 * aMat.z / 255.0; worldPosition.x += h * sin( uTime * 1.3 + position.x * 0.8 + position.z * 0.3 ); worldPosition.z += h * sin( uTime * 1.7 + position.z ); }
#endif
    if ( aMat.y < 0.5 ) {
        vec3 a = abs( worldNormal );
        vec2 plane = a.y > 0.7 ? vec2( worldPosition.x, - worldPosition.z ) : vec2( dot( worldPosition.xz, vec2( worldNormal.z, - worldNormal.x ) ), worldPosition.y );
        vUvw = plane * 10.0 / max( aMat.w, 1.0 );
    }
    vWorld = worldPosition.xyz; vNorm = worldNormal;
    vAmb = mix( uGround, uSky, 0.5 * worldNormal.y + 0.5 ) + uSunCol * vec3( 0.105, 0.100, 0.094 ) * ( 0.3 + 0.7 * max( uSunDir.y, 0.0 ) ) * ( 1.0 - 0.6 * abs( worldNormal.y ) );
    vSun = uSunCol * max( dot( worldNormal, uSunDir ), 0.0 );
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const SOLID = low => `
const vec4 STYLE[ ${names.length} ] = vec4[]( ${names.map(k => `vec4( ${STYLE[k].map(f).join(', ')} )`).join(', ')} );
float blurred = 0.0;      // 1: windows smaller than a pixel, only their mean is left
// The room behind a window: at = metres from its left foot, size = width and height, d = view ray (x right, y up, z in).
vec3 roomAt( vec2 at, vec2 size, float deep, vec3 d, float who, vec3 day, float share, float cool ) {
    float r1 = hash( vec2( who, 3.7 ) ), r2 = hash( vec2( who, 9.1 ) ), r3 = hash( vec2( who, 5.3 ) );
    float lit = step( r1, share ) * smoothstep( 0.05, 0.40, uNight + 0.12 * r2 );
    vec3 lamp = mix( mix( vec3( 1.0, 0.66, 0.34 ), vec3( 1.0, 0.86, 0.62 ), r2 ), vec3( 0.80, 0.92, 1.0 ), cool * step( 0.35, r3 ) );
    vec3 inv = 1.0 / max( abs( d ), vec3( 0.03 ) ), t = vec3( d.x > 0.0 ? size.x - at.x : at.x, d.y > 0.0 ? size.y - at.y : at.y, deep ) * inv;
    float s = max( min( t.x, min( t.y, t.z ) ), 0.0 ); vec3 p = vec3( at, 0.0 ) + d * s;
    vec3 wall = mix( vec3( 0.62, 0.56, 0.47 ), mix( vec3( 0.42, 0.50, 0.54 ), vec3( 0.66, 0.45, 0.36 ), r2 ), r3 ), c = wall;
    float glow = 0.55 + 0.45 * p.y / size.y;
    if ( s == t.y ) { if ( d.y > 0.0 ) { c = vec3( 0.75 ); glow = 0.8 + 1.8 * smoothstep( 0.5, 0.25, length( vec2( p.x - 0.5 * size.x, p.z - 0.45 * deep ) ) ); } else { c = mix( vec3( 0.30, 0.20, 0.13 ), vec3( 0.34 ), cool ); glow = 0.6; } }
    else if ( s == t.z ) { float shelf = step( 0.55, fract( p.x / size.x * 1.0 + r1 ) ) * step( p.y, size.y * 0.68 ); c = mix( c, mix( vec3( 0.20, 0.13, 0.09 ), vec3( 0.16, 0.22, 0.25 ), r3 ) * ( 0.7 + 0.6 * step( 0.4, fract( p.y * 2.6 ) ) ), shelf ); c = mix( c, wall * 0.42, step( p.y, 0.75 ) * ( 1.0 - shelf ) * step( 0.3, r2 ) ); }
    return c * ( day * ( 0.16 - 0.10 * p.z / deep ) + lamp * lit * glow * ( 0.85 + 0.5 * r2 ) );
}
// Glass with blinds or curtains and a room behind; q = the coordinates of the wall, st = its opening.
vec3 windowAt( vec2 q, vec2 cell, vec4 st, vec2 size, vec3 d, vec3 N, vec3 V, vec3 light, float seed, float dist, float cool ) {
    float who = cell.x * 3.0 + cell.y * 17.0 + seed * 1.7, r = hash( vec2( who, 1.3 ) ), r2 = hash( vec2( who, 6.1 ) ), g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), g2 = g * g, share = mix( 0.50, 0.62, cool );
    vec2 at = ( q - cell ) * size; vec3 room;
    if ( dist < ${low ? '30.0' : '95.0'} ) room = roomAt( at, size, 3.4, d, who, light, share, cool );
    else { float lit = mix( step( hash( vec2( who, 3.7 ) ), share ), share, blurred ) * smoothstep( 0.05, 0.40, uNight + 0.12 * hash( vec2( who, 9.1 ) ) ); room = vec3( 0.030, 0.034, 0.038 ) * light * 1.6 + mix( mix( vec3( 0.62, 0.40, 0.20 ), vec3( 0.66, 0.54, 0.38 ), hash( vec2( who, 9.1 ) ) ), vec3( 0.46, 0.56, 0.62 ), cool * step( 0.35, hash( vec2( who, 5.3 ) ) ) ) * lit * 0.85; }
    // Curtains drawn to the side, or a blind part of the way down.
    float x = abs( q.x - cell.x - 0.5 ) / max( st.x, 0.01 ), y = ( q.y - cell.y - st.y ) / max( st.z - st.y, 0.01 ), on = r < 0.42 ? step( 0.52 + 0.4 * r2, x ) : r < 0.74 ? step( 1.0 - ( 0.15 + 0.75 * r2 ), y ) : 0.0;
    vec3 cloth = mix( vec3( 0.80, 0.76, 0.68 ), mix( vec3( 0.55, 0.62, 0.62 ), vec3( 0.72, 0.52, 0.42 ), r2 ), 0.55 * r2 ) * ( r < 0.42 ? 0.80 + 0.20 * sin( q.x * size.x * 34.0 ) : 0.86 + 0.14 * step( 0.3, fract( q.y * size.y * 9.0 ) ) );
    float lit = step( hash( vec2( who, 3.7 ) ), share ) * smoothstep( 0.05, 0.40, uNight );
    room = mix( room, cloth * ( light * 0.34 + vec3( 0.85, 0.60, 0.34 ) * lit * 0.55 ), on );
    room = mix( room, vec3( 0.05 ) * light + vec3( 0.52, 0.40, 0.25 ) * share * uNight, blurred );
    return mix( room, min( skyAt( reflect( - V, N ) ), vec3( 3.0 ) ), 0.10 + 0.75 * g2 * g2 );
}
vec2 sizeOf( float p ) { float a = floor( p / 16.0 + 0.001 ); return vec2( 1.2 + a * 0.25, 2.4 + ( p - 16.0 * a ) * 0.15 ); }
vec3 wallAt( vec3 light, vec3 N, vec3 V, vec3 d, float dist ) {
    int id = int( vMat.x + 0.5 ); vec4 st = STYLE[ min( id, ${names.length - 1} ) ];
    vec2 q = vUvw, w = max( abs( dFdx( q ) ) + abs( dFdy( q ) ), vec2( 0.001 ) ), cell = floor( q ), size = sizeOf( floor( vMat.w + 0.5 ) );
    float seed = floor( vMat.z + 0.5 ); blurred = smoothstep( 0.35, 1.1, max( w.x, w.y ) );
    vec3 grain = texture( uLayers, vec3( vec2( dot( vWorld.xz, vec2( N.z, - N.x ) ), vWorld.y ) / 2.6, ${L.PLASTER}.0 ) ).rgb, body = vTone * grain * light * ( 0.94 + 0.06 * hash( vec2( cell.y, seed ) ) );
    body *= 1.0 - 0.16 * smoothstep( 0.16, 0.0, 1.0 - fract( q.y ) ) * ( 1.0 - smoothstep( 0.1, 0.5, w.y ) );       // shade below each slab
    body = mix( body, vTone * 1.18 * light, cover( q.y, 0.045, w.y ) );
    if ( st.x < 0.01 ) return body;
    vec2 o = vec2( st.x, st.z - st.y );
    float inX = cover( q.x - 0.5 + st.x, 2.0 * st.x, w.x ), inY = cover( q.y - st.y, o.y, w.y ), open = inX * inY;
    vec3 trim = mix( vec3( 0.62, 0.63, 0.62 ), vec3( 0.09, 0.095, 0.10 ), step( 0.5, fract( seed * 0.37 ) ) ) * light;
    if ( id == ${S.LATTICE} || id == ${S.SHOJI} ) trim = vec3( 0.20, 0.055, 0.035 ) * light * 1.5;
    float sill = cover( q.y - st.y + 0.035, 0.035, w.y ) * cover( q.x - 0.5 + st.x + 0.03, 2.0 * st.x + 0.06, w.x );
    vec3 c = mix( body, mix( vTone * light * 1.15, trim, 0.25 ), sill );
    if ( open > 0.002 ) {
        // The glass lies back in the wall: its picture shifts against the opening, the reveal shows.
        vec2 deep = d.xy / max( d.z, 0.25 ) * ( id == ${S.GALLERY} || id == ${S.BALCONY} ? 0.9 : 0.16 ) / size, b = q + deep, e = b - cell - vec2( 0.5, st.y );
        float side = step( st.x, abs( e.x ) ) , head = step( o.y, e.y ), foot = step( e.y, 0.0 ), hid = max( side, max( head, foot ) );
        vec3 glass;
        if ( id == ${S.LOUVRE} ) glass = vTone * light * ( 0.30 + 0.5 * cover( q.y * size.y * 7.0, 0.5, w.y * size.y * 7.0 ) );
        else {
            glass = windowAt( clamp( b, cell + vec2( 0.01 ), cell + vec2( 0.99 ) ), cell, st, size, d, N, V, light, seed, dist, id == ${S.GRID} || id == ${S.RIBBON} ? 1.0 : 0.0 );
            float n = st.w, u = ( e.x / st.x * 0.5 + 0.5 ) * n, wu = w.x / st.x * 0.5 * n, bar = max( cover( u + 0.05 * n / 2.0, 0.05 * n, wu ), cover( e.y / o.y + 0.03, 0.06, w.y / o.y ) );
            if ( id == ${S.LATTICE} || id == ${S.SHOJI} ) bar = max( bar, cover( e.y / o.y * 4.0 + 0.06, 0.12, w.y / o.y * 4.0 ) );
            glass = mix( glass, trim, clamp( bar, 0.0, 1.0 ) );
        }
        glass = mix( glass, vTone * light * ( head > 0.5 ? 0.35 : foot > 0.5 ? 1.05 : 0.62 ), hid * ( 1.0 - smoothstep( 0.05, 0.4, max( w.x, w.y ) ) ) );
        // The railing before a balcony or an open gallery.
        if ( id == ${S.GALLERY} || id == ${S.BALCONY} ) { float y = q.y - cell.y, rail = cover( y, 0.34, w.y ), solid = step( 0.45, fract( seed * 0.61 ) ); glass = mix( glass, mix( mix( glass, trim * 1.4, cover( q.x * size.x * 8.0, 0.24, w.x * size.x * 8.0 ) ), vTone * light * 1.06, max( solid, cover( y - 0.31, 0.03, w.y ) ) ), rail ); }
        c = mix( c, glass, open );
    }
    return c;
}
// Curtain wall. Patterns: 0 fins, 1 grid, 2 bands, 3 diagonal net, 4 a wall of light, 5 stone piers, 6 scales.
vec3 curtainAt( vec3 light, vec3 N, vec3 V, vec3 d, float dist ) {
    float style = floor( vMat.x + 0.5 ), seed = floor( vMat.z + 0.5 ), tone = vMat.w / 255.0, g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), g2 = g * g;
    vec2 pitch = vec2( style > 4.5 && style < 5.5 ? 3.0 : 1.5, 4.0 ), q = vUvw / pitch, w = max( abs( dFdx( q ) ) + abs( dFdy( q ) ), vec2( 0.001 ) ), cell = floor( q );
    float span = style > 1.5 && style < 2.5 ? 0.34 : style > 4.5 && style < 5.5 ? 0.26 : 0.20, sp = cover( q.y, span, w.y ), wide = style < 0.5 ? 0.10 : style > 4.5 && style < 5.5 ? 0.30 : 0.055, mull = cover( q.x + 0.5 * wide, wide, w.x );
    if ( style > 1.5 && style < 2.5 ) mull *= 0.35;
    float office = floor( q.x / 3.0 ), who = office * 5.0 + cell.y * 13.0 + seed, h1 = hash( vec2( who, 2.1 ) ), h2 = hash( vec2( who, 7.7 ) ), many = 0.46 + 0.22 * hash( vec2( cell.y, seed ) ), lit = mix( step( h1, many ), many, smoothstep( 0.35, 1.1, max( w.x * 0.4, w.y ) ) ) * smoothstep( 0.05, 0.40, uNight + 0.15 * h2 );
    vec3 lamp = mix( vec3( 1.0, 0.80, 0.52 ), vec3( 0.80, 0.93, 1.0 ), step( 0.45, h2 ) );
    vec3 inside = ( dist < ${low ? '25.0' : '80.0'} ? roomAt( vec2( ( q.x - office * 3.0 ) * pitch.x, fract( q.y ) * pitch.y ), vec2( 3.0 * pitch.x, pitch.y ), 5.0, d, who, light, 0.55, 1.0 ) : vec3( 0.035, 0.042, 0.048 ) * light + lamp * lit * 0.42 * ( 0.7 + 0.5 * fract( q.y ) ) );
    // Panes are never quite level: each mirrors a slightly different piece of the sky.
    vec3 n = normalize( N + ( hash( cell + seed ) - 0.5 ) * 0.045 * vec3( N.z, 0.6, - N.x ) );
    vec3 c = mix( inside * mix( vec3( 1.0 ), vTone * 2.0, 0.55 ), min( skyAt( reflect( - V, n ) ), vec3( 3.0 ) ) * mix( vTone * 1.8, vec3( 1.0 ), g2 ), 0.34 + 0.60 * g2 * g2 );
    vec3 frame = mix( vec3( 0.055, 0.060, 0.068 ), vec3( 0.80, 0.80, 0.78 ), tone ) * light;
    c = mix( c, vTone * 0.45 * light + 0.18 * min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ), sp );
    c = mix( c, frame, max( mull, cover( q.y - span + 0.012, 0.024, w.y ) ) );
    if ( style > 2.5 && style < 3.5 ) { vec2 k = vec2( vUvw.x / 9.0 + vUvw.y / 16.0, vUvw.x / 9.0 - vUvw.y / 16.0 ), kw = max( fwidth( k ), vec2( 0.001 ) ); c = mix( c, frame * 1.15, max( cover( k.x, 0.07, kw.x ), cover( k.y, 0.07, kw.y ) ) ); }
    if ( style > 5.5 ) { float a = abs( fract( q.x * 0.5 + 0.5 * mod( cell.y, 2.0 ) ) - 0.5 ) * 2.0; c = mix( c, frame, cover( fract( q.y ) - a * 0.9, 0.06, w.y ) * 0.8 ); }
    if ( style > 3.5 && style < 4.5 ) {
        // Light bands wander up the front: a city that shows off.
        float a = uTime * 0.22 + seed, u = vUvw.x * 0.05, v = vUvw.y * 0.035, wave = 0.5 + 0.5 * sin( v * 6.0 - a * 3.0 + 1.6 * sin( u * 4.0 + a ) );
        vec3 hue = 0.55 + 0.45 * cos( 6.2831853 * ( vec3( 0.0, 0.33, 0.67 ) + v * 0.35 + 0.15 * sin( a * 0.7 + u ) ) );
        c += hue * wave * wave * ( 0.05 + 0.95 * uNight ) * max( mull, cover( q.y - span, 0.10, w.y ) ) * 1.5;
    }
    return c;
}
${shopGlsl({ layer: L.SHOPS, low })}
vec3 shopPane( vec3 light, vec3 N, vec3 V, float dist ) {
    float trade = floor( vUvw.x / 64.0 + 0.0001 ), x = max( vUvw.x - 64.0 * trade, 0.0 ), y = max( vUvw.y, 0.0 ), code = floor( vMat.z + 0.5 ), variant = floor( code / 80.0 ), n = max( floor( vMat.w + 0.5 ) * 0.01, 0.2 );
    vec2 w = max( fwidth( vUvw ), vec2( 0.0005 ) );
    float bar = max( cover( ( x - ( code - 80.0 * variant ) * 0.025 + 0.022 ) / n, 0.044 / n, w.x / n ), clamp( ( 0.022 - abs( y - 2.15 ) ) / w.y + 0.5, 0.0, 1.0 ) * min( 1.0, 0.044 / w.y ) );
    float facing = max( dot( N, V ), 0.05 ), away = ( 1.0 - facing ) * ( 1.0 - facing );
    vec3 room = shopRoom( vec2( x, y ), vec2( floor( vMat.x + 0.5 ) * 0.1, 3.0 ), trade, variant, vec3( V.x * -N.z + V.z * N.x, - V.y, facing ), uPixel * dist, dist, vAmb + vSun * 0.3 );
    room = mix( room, min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ) * 0.7, 0.07 + 0.75 * away * away );
    return mix( room, vTone * ( light + WARM * uNight * 0.3 ), bar );
}
// Asphalt with its markings; at night a wet sheen of the signs above it.
vec3 roadAt( vec3 light, vec3 V, float dist ) {
    float marks = floor( vMat.x + 0.5 ), half_ = vMat.w * 0.1; vec2 q = vUvw, w = max( fwidth( q ), vec2( 0.002 ) );
    vec3 a = texture( uLayers, vec3( vec2( vWorld.x, - vWorld.z ) / 3.4, ${L.ASPHALT}.0 ) ).rgb, n = texture( uLayers, vec3( vWorld.xz / 37.0, ${L.NOISE}.0 ) ).rgb, c = a * vTone * ( 0.80 + 0.40 * n.b );
    float e = abs( q.x ), m = 0.0, yellow = 0.0;
    #define LINE( at, wide ) clamp( ( 0.5 * ( wide ) - abs( e - ( at ) ) ) / w.x + 0.5, 0.0, 1.0 ) * min( 1.0, ( wide ) / w.x )
    if ( marks > 0.5 && marks < 3.5 ) m = LINE( half_ - 0.32, 0.13 );
    if ( marks > 0.5 && marks < 1.5 ) m = max( m, clamp( ( 0.07 - e ) / w.x + 0.5, 0.0, 1.0 ) * min( 1.0, 0.14 / w.x ) * cover( q.y / 9.0, 0.5, w.y / 9.0 ) );
    if ( marks > 1.5 && marks < 2.5 ) { m = max( m, LINE( 0.5 * half_, 0.13 ) * cover( q.y / 10.0, 0.5, w.y / 10.0 ) ); yellow = LINE( 0.16, 0.13 ); }
    if ( marks > 3.5 && marks < 4.5 ) m = cover( ( q.x + half_ ) / 0.95, 0.5, w.x / 0.95 ) * step( e, half_ - 0.35 );
    if ( marks > 4.5 && marks < 5.5 ) m = step( e, half_ - 0.3 );
    if ( marks > 5.5 && marks < 6.5 ) m = cover( q.y / 1.0, 0.5, w.y ) * smoothstep( 0.0, 0.05, half_ - e );
    m *= 0.80 + 0.20 * n.r;
    c = mix( c, vec3( 0.74, 0.74, 0.71 ), m * 0.92 ); c = mix( c, vec3( 0.80, 0.52, 0.10 ), yellow * 0.9 );
    float g = 1.0 - max( V.y, 0.0 ), g3 = g * g * g, neon = vMat.z / 255.0;
    vec3 o = c * ( light + WARM * uNight * ( 0.05 + 0.22 * neon ) );
    // Coloured light on the asphalt: narrow streaks, long towards the eye.
    vec2 f = normalize( V.xz + vec2( 0.0001 ) ), k = vec2( atan( f.y, f.x ) * 0.95493, length( cameraPosition.xz - vWorld.xz ) / 160.0 ); float h = texture( uLayers, vec3( k, ${L.NOISE}.0 ) ).r, h2 = texture( uLayers, vec3( k * vec2( 2.0, 1.3 ) + 0.4, ${L.NOISE}.0 ) ).g, h3 = texture( uLayers, vec3( k * vec2( 3.0, 1.4 ) + 0.7, ${L.NOISE}.0 ) ).b;
    vec3 hue = mix( mix( vec3( 1.0, 0.22, 0.46 ), vec3( 0.20, 0.66, 1.0 ), smoothstep( 0.44, 0.56, h ) ), vec3( 1.0, 0.70, 0.34 ), smoothstep( 0.46, 0.56, h2 ) );
    return o + hue * uNight * neon * ( 0.012 + 0.20 * g3 * g ) * smoothstep( 0.40, 0.70, h3 ) + uHorizon * 0.05 * g3 * ( 1.0 - m );
}
// Signs and screens.
vec3 signAt( vec3 light ) {
    vec4 t = texture( uSigns, vec3( vUvw, floor( vMat.x + 0.5 ) ) ); float k = vMat.w / 255.0, id = floor( vMat.z + 0.5 ), pulse = id < 0.5 ? 1.0 : id < 1.5 ? 0.35 + 0.65 * step( 0.12, fract( uTime * 0.9 + hash( floor( vWorld.xz ) ) ) ) : 0.70 + 0.30 * sin( uTime * 2.2 + id );
    float pale = dot( t.rgb, vec3( 0.3, 0.6, 0.1 ) ); return t.rgb * ( light * 0.80 + 0.10 ) + t.rgb * ( 0.30 + 0.9 * t.a ) * k * ( 0.10 + 1.75 * uNight ) / ( 1.0 + 2.2 * pale * uNight ) * pulse;
}
vec3 screenAt( vec3 light, float dist ) {
    float layer = floor( vMat.x + 0.5 ), seed = floor( vMat.z + 0.5 ), k = vMat.w / 255.0, e = uTime / 3.4 + seed * 0.37, n = floor( e ), x = fract( e ); bool wide = layer < ${SHEET.PORT - 1}.5;
    vec2 lo = wide ? vec2( floor( vUvw.x * 2.0 ) * 0.5, 0.0 ) : vec2( 0.0, floor( vUvw.y * 2.0 ) * 0.5 ), cell = wide ? vec2( 0.5, 0.25 ) : vec2( 0.25, 0.5 ), p = clamp( ( vUvw - lo ) / cell, 0.004, 0.996 );
    float in_ = smoothstep( 0.86, 1.0, x ), way = mod( n + seed, 3.0 ), edge = way < 0.5 ? step( p.x, in_ ) : way < 1.5 ? step( 1.0 - p.y, in_ ) : step( hash( floor( p * vec2( 14.0, 9.0 ) ) ), in_ ), fr = mod( n + edge * step( 0.001, in_ ), 4.0 );
    vec2 zoom = ( p - 0.5 ) * ( 0.97 - 0.05 * x ) + 0.5, at = lo + cell * ( ( wide ? vec2( 0.0, fr ) : vec2( fr, 0.0 ) ) + zoom );
    vec3 t = textureGrad( uSigns, vec3( at, layer ), dFdx( vUvw ), dFdy( vUvw ) ).rgb;
    // Dots of light when one stands close.
    vec2 dot_ = abs( fract( zoom * ( wide ? vec2( 192.0, 96.0 ) : vec2( 96.0, 192.0 ) ) ) - 0.5 ); float led = mix( 1.0, 1.35 * smoothstep( 0.5, 0.22, max( dot_.x, dot_.y ) ) + 0.12, 1.0 - smoothstep( 6.0, 26.0, dist ) );
    return t * led * k * ( 1.05 + 1.05 * uNight ) + vec3( 0.016 ) * light;
}
vec3 tickerAt( vec3 light, float dist ) {
    vec2 q = vec2( vUvw.x + uTime * vMat.z * 0.0006, vUvw.y ); vec4 t = textureGrad( uSigns, vec3( q, floor( vMat.x + 0.5 ) ), dFdx( vUvw ), dFdy( vUvw ) );
    return t.rgb * vMat.w / 255.0 * ( 1.2 + 1.2 * uNight ) + vec3( 0.012 ) * light;
}`;
const FRAG = (leaf, shade, low) => `
${HEAD}
varying vec2 vUvw;
varying vec3 vWorld, vNorm, vTone, vAmb, vSun;
varying vec4 vMat;
#include <common>
#include <fog_pars_fragment>
${shade ? `#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>` : ''}
${leaf ? '' : SOLID(low)}
void main() {
    float kind = floor( vMat.y + 0.5 );
    vec3 light = vAmb;
    if ( vSun.r + vSun.g > 0.002 ) light += vSun${shade ? ' * getShadowMask()' : ''};
    ${leaf ? '' : 'light += WARM * uNight * 0.055 * smoothstep( 14.0, 5.0, vWorld.y );'}
    vec3 V = cameraPosition - vWorld; float dist = length( V ); V /= max( dist, 0.01 );
    ${leaf ? `vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
    vec2 px = max( abs( dFdx( vUvw ) ), abs( dFdy( vUvw ) ) ) * 256.0;
    if ( texel.a < 0.42 / ( 1.0 + 0.30 * max( log2( max( max( px.x, px.y ), 0.001 ) ), 0.0 ) ) ) discard;
    vec3 c = texel.rgb * vTone * ( light * 1.1 + 0.20 * uSky + mix( WARM, vec3( 1.0, 0.72, 0.62 ), 0.5 ) * uNight * vMat.w / 255.0 );` : `vec3 c, N = normalize( vNorm ), d = vec3( V.x * -N.z + V.z * N.x, - V.y, max( dot( N, V ), 0.02 ) );
    if ( kind < 1.5 || kind > 11.5 && kind < 12.5 ) {
        vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
        vec3 all = light + WARM * uNight * ( 0.030 + 0.85 * vMat.z / 255.0 );
        if ( kind < 0.5 ) c = texel.rgb * vTone * all * ( 0.88 + 0.24 * texture( uLayers, vec3( vec2( vWorld.x + vWorld.y * 0.7, vWorld.z + vWorld.y * 0.4 ) / 43.0, ${L.NOISE}.0 ) ).b );
        else { c = texel.rgb * ( kind > 11.0 ? mix( vTone, vec3( 1.0 ), texel.a ) : vTone ) * all + texel.rgb * texel.a * ( vMat.w / 255.0 ) * ( 0.05 + 1.5 * uNight ); }
    }
    else if ( kind < 2.5 ) c = wallAt( light, N, V, d, dist );
    else if ( kind < 3.5 ) { vec2 size = sizeOf( floor( vMat.w + 0.5 ) ), cell = floor( vUvw ); int id = min( int( vMat.x + 0.5 ), ${names.length - 1} ); c = windowAt( vUvw, cell, STYLE[ id ], size, d, N, V, light, floor( vMat.z + 0.5 ), dist, id == ${S.GRID} || id == ${S.RIBBON} ? 1.0 : 0.0 ); }
    else if ( kind < 4.5 ) c = mix( vec3( 0.80 ), vTone, 0.35 + 0.65 * uNight ) * ( 0.62 * light * ( 1.0 - uNight ) + ( 0.06 + uNight ) * vMat.w / 25.0 * ( vMat.z < 0.5 ? 1.0 : 0.75 + 0.25 * sin( uTime * 1.5 + vMat.z ) ) );
    else if ( kind < 5.5 ) c = curtainAt( light, N, V, d, dist );
    else if ( kind < 6.5 ) c = shopPane( light, N, V, dist );
    else if ( kind < 7.5 ) c = roadAt( light, V, dist );
    else if ( kind < 8.5 ) { float g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), k = vMat.w / 255.0; c = vTone * ( light * ( 1.0 - 0.6 * k ) + WARM * uNight * 0.05 ) + min( skyAt( reflect( - V, N ) ), vec3( 3.0 ) ) * mix( vTone, vec3( 1.0 ), 0.4 ) * ( k + ( 1.0 - k ) * g * g * g * g * 0.8 ); }
    else if ( kind < 9.5 ) c = signAt( light );
    else if ( kind < 10.5 ) c = screenAt( light, dist );
    else if ( kind < 11.5 ) c = tickerAt( light, dist );
    else c = vTone * ( light + WARM * uNight * 0.12 ) * 0.9;`}
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

function array(T, data, size, layers, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, layers);
    t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };      // the bytes live on the GPU only
    return t;
}
export const layerTexture = (T, data, size, a) => array(T, data, size, LAYERS, a);
export const signTexture = (T, data, size, a) => array(T, data, size, SHEETS, a);
// Depth of the sun's shadow map: with the holes of the cut-outs, or without.
const DEPTH_VERT = `
varying vec2 vUvw;
varying float vLayer;
attribute vec4 aMat;
void main() { vUvw = uv; vLayer = aMat.x; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const DEPTH_FRAG = leaf => `
precision highp sampler2DArray;
uniform sampler2DArray uLayers;
varying vec2 vUvw;
varying float vLayer;
#include <common>
#include <packing>
void main() { ${leaf ? 'if ( texture( uLayers, vec3( vUvw, floor( vLayer + 0.5 ) ) ).a < 0.4 ) discard; ' : ''}gl_FragColor = packDepthToRGBA( gl_FragCoord.z ); }`;
export function createMaterials(T, shade = true, low = false, wheel = null) {
    const shared = {
        uLayers: { value: null }, uSigns: { value: null }, uShop: shopUniform(), uPixel: { value: 0.001 }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) },
        uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uTime: { value: 0 },
        uTurn: { value: 0 }, uHide: { value: -1 }      // the big wheel, when somebody rides it (../park/wheels.js)
    };
    const make = (name, leaf, options = {}, head = '') => { const m = new T.ShaderMaterial({ name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, shade ? T.UniformsLib.lights : {}]), ...shared }, vertexShader: head + (leaf ? '#define LEAFY\n' : '') + VERT, fragmentShader: FRAG(leaf, shade, low), vertexColors: true, fog: true, lights: shade, ...options }); if (!leaf) m.onBeforeRender = measure(shared.uPixel); return m; };
    const depth = leaf => new T.ShaderMaterial({ name: 'W2 tokyo depth', uniforms: leaf ? { uLayers: shared.uLayers } : {}, vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG(leaf), side: leaf ? T.DoubleSide : T.FrontSide });
    return { shared, solid: make('W2 tokyo solid', false), leaf: make('W2 tokyo leaf', true, { side: T.DoubleSide }), depth: depth(false), leafDepth: depth(true), wheel: wheel ? make('W2 tokyo wheel', false, {}, `#define WHEEL ${f(wheel.cabins)}\n#define RADIUS ${f(wheel.R)}\n`) : null };
}
