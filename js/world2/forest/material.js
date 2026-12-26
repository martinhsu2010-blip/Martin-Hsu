// T-045: the shaders of the forest. The ground, roads, signs and rails: one program over one buffer (ground.js gives the kinds).
// Trees and what grows under them have no vertex buffer: the vertex shader reads their quads from a texture (trees.js) and the
// place of each tree from four packed numbers. Sun, sky and fog come from the scene, headlights from its spot lights.
import { FAR } from './paint.js';
import { LAYERS, LAYER, SIZE } from './signs.js';
import { LAKE } from './data.js';
import { BOX } from './land.js';
export { lightMaterials } from '../cbd/material.js';
export { mirrorSky } from '../bay/material.js';

const f = v => Number.isInteger(v) ? v.toFixed(1) : String(v), HAZE = 0.72;
const HEAD = `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime;
const vec3 WARM = vec3( 1.0, 0.70, 0.42 );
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
${VARY}
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vec4 worldPosition = vec4( position, 1.0 ); vec3 worldNormal = normalize( normal );
    vWorld = position; vNorm = worldNormal; vTone = color; vMat = aMat; vUvw = uv;
    vec4 mvPosition = viewMatrix * worldPosition; vView = mvPosition.xyz;
    // Things that lie flat on one another: the upper one a hair nearer to the eye, at the same place of the picture.
    float up = aMat.x > 2.5 ? ( aMat.x < 3.5 ? 4.0 : 0.0 ) : aMat.x > 1.5 ? 1.2 - aMat.y : aMat.x > 0.5 ? 2.4 : 0.0, away = max( - mvPosition.z, 0.6 );
    vec4 nearer = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - up * ( 0.0006 + 0.003 / away ) ), 1.0 );
    gl_Position = projectionMatrix * mvPosition; if ( mvPosition.z < - 0.6 ) gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const GROUND_FRAG = low => `
precision highp sampler2DArray;
uniform sampler2DArray uLayers;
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
float line( float x, float at, float half_, float w ) { return clamp( ( half_ + 0.5 * w - abs( x - at ) ) / max( w, 0.0001 ), 0.0, 1.0 ) * min( 1.0, 2.0 * half_ / max( w, 0.0001 ) + 0.25 ); }
float dash( float x, float on, float every, float w ) { float p = mod( x, every ); return mix( clamp( min( p, on - p ) / w + 0.5, 0.0, 1.0 ), on / every, smoothstep( 0.35, 1.0, w / every ) ); }
vec3 floorAt( vec4 tone, out float rough ) {
    vec2 p = vWorld.xz; float a = noise( p * 0.23 ), b = noise( p * 0.047 + 7.0 ), c = length( vView ) < 70.0 ? noise( p * 1.7 + 3.0 ) : 0.5;
    vec4 t = texture( uLayers, vec3( p / 3.1, ${LAYER.FLOOR}.0 ) ); vec3 litter = t.rgb; if ( uReach.w < 0.5 ) litter = mix( litter, texture( uLayers, vec3( p.yx / 11.3 + 0.37, ${LAYER.FLOOR}.0 ) ).rgb, 0.35 );
    float lum = dot( litter, vec3( 0.5, 0.4, 0.1 ) ) * 6.5;
    // Needles and earth, moss, dry yellow grass; stone where it is steep.
    vec3 g = litter * mix( vec3( 1.00, 1.10, 1.18 ), vec3( 0.80, 0.98, 1.05 ), b );
    float moss = clamp( tone.b * 1.1 + ( a - 0.5 ) * 0.9 + ( t.a - 0.5 ) * 0.5 - 0.12, 0.0, 1.0 ); g = mix( g, vec3( 0.074, 0.098, 0.032 ) * ( 0.45 + lum ), moss * 0.78 );
    float gold = smoothstep( 0.22, 0.75, tone.r + ( a - 0.5 ) * 0.75 + ( c - 0.5 ) * 0.35 ); g = mix( g, mix( vec3( 0.30, 0.215, 0.066 ), vec3( 0.165, 0.165, 0.048 ), smoothstep( 0.35, 0.7, b + ( c - 0.5 ) * 0.3 ) ) * ( 0.42 + 0.95 * lum ), gold );
    float stone = smoothstep( 0.35, 0.75, tone.g + ( a - 0.5 ) * 0.6 ); if ( stone > 0.0 ) g = mix( g, textureLod( uLayers, vec3( p / 4.7, ${LAYER.GRAVEL}.0 ), clamp( log2( length( vView ) * 0.045 + 0.01 ), 0.0, 6.0 ) ).rgb * vec3( 0.80, 0.76, 0.70 ) * ( 0.7 + 0.5 * a ), stone );
    rough = lum; return g * ( 0.35 + 0.65 * tone.a );
}
void main() {
    float kind = floor( vMat.x + 0.5 ), dist = length( vView ); vec3 N = normalize( vNorm ), V = normalize( cameraPosition - vWorld ), c, glow = vec3( 0.0 ); float lamp = 0.0, shine = 0.0, back = 0.0;
    bool phone = uReach.w > 0.5; float shadow = phone && kind < 0.5 && vTone.a < 0.63 ? 1.0 : getShadowMask();
    if ( kind < 0.5 ) { float r; c = floorAt( vTone, r ); lamp = vMat.y / 255.0; if ( uReach.w > 0.5 ) shadow *= mix( 0.22, 1.0, smoothstep( 0.62, 0.80, vTone.a ) ); }
    else if ( kind < 2.5 ) {
        lamp = vTone.a; vec4 t = texture( uLayers, vec3( vWorld.xz / 2.7, ${LAYER.ROAD}.0 ) ); float wide = noise( vWorld.xz * 0.19 ), o = vUvw.x, w = length( vec2( dFdx( o ), dFdy( o ) ) ) * 1.1 + 0.0005;
        if ( kind < 1.5 ) {
            c = t.rgb * mix( vec3( 0.55, 0.56, 0.585 ), vec3( 0.72, 0.725, 0.735 ), 0.6 * wide + 0.4 * texture( uLayers, vec3( vWorld.zx / 23.0, ${LAYER.ROAD}.0 ) ).r * 2.0 );
            c *= vTone.rgb * 3.0 * ( 1.0 - 0.55 * t.a * smoothstep( 90.0, 20.0, dist ) );
            float flags = floor( vMat.y + 0.5 ), lane = vMat.z / 14.0, edge = vMat.w / 14.0, e = abs( o );
            if ( flags > 0.5 ) {
                bool four = flags > 6.5; float wheel = four ? min( abs( abs( e - lane * 0.5 ) - 0.85 ), abs( abs( e - ( lane + edge ) * 0.5 ) - 0.85 ) ) : abs( abs( e - edge * 0.5 ) - 0.85 );
                c *= 1.0 - 0.13 * smoothstep( 0.42, 0.05, wheel ); c = mix( c, c * vec3( 1.16, 1.12, 1.03 ), smoothstep( edge + 0.1, edge + 1.6, e ) );
                float y = line( e, 0.17, 0.065, w ), m = line( e, edge, 0.065, w ), a = length( vec2( dFdx( vUvw.y ), dFdy( vUvw.y ) ) ) + 0.001;
                if ( four ) m = max( m, line( e, lane, 0.065, w ) * dash( vUvw.y, 3.0, 12.0, a ) );
                float worn = 0.90 - 0.30 * smoothstep( 0.45, 0.62, t.r * 1.9 + 0.25 * wide );
                c = mix( c, vec3( 0.72, 0.42, 0.035 ), y * worn ); c = mix( c, vec3( 0.74, 0.74, 0.71 ), m * worn ); back = ( y + m ) * 0.35;
            }
            shine = 0.05;
        } else {
            vec3 g = mix( texture( uLayers, vec3( vWorld.xz / 1.9, ${LAYER.GRAVEL}.0 ) ).rgb, texture( uLayers, vec3( vWorld.zx / 7.3, ${LAYER.GRAVEL}.0 ) ).rgb, smoothstep( 15.0, 80.0, dist ) * 0.6 + 0.15 ) * vec3( 0.86, 0.79, 0.68 );
            float r = noise( vWorld.xz * 0.9 ), k = vMat.y < 0.5 ? 0.0 : 1.0; float steep = k * smoothstep( 0.20, 0.34, 1.0 - N.y ); vec3 wood = floorAt( vec4( 0.92 - 0.5 * steep, 0.05 + 0.95 * steep, 0.35, 1.0 ), r );
            float n1 = noise( vWorld.xz * 0.8 ), n2 = dist < 60.0 ? noise( vWorld.xz * 3.1 ) : 0.5, mixed = k < 0.5 ? smoothstep( 0.45, 1.15, vUvw.x + ( n1 - 0.5 ) * 0.9 + ( n2 - 0.5 ) * 0.4 ) * 0.75 : smoothstep( -0.35, 0.10, vUvw.x + ( n1 - 0.5 ) * 0.5 + ( n2 - 0.5 ) * 0.25 );
            c = mix( g, wood, mixed );
        }
    }
    else if ( kind < 3.5 ) { vec4 t = texture( uLayers, vec3( vWorld.xz / 2.7, ${LAYER.ROAD}.0 ) ); lamp = vTone.a; if ( t.r > 0.215 ) discard; c = vTone.rgb * vTone.rgb * ( 0.80 + 0.8 * t.r ); back = 0.3; }
    else if ( kind < 4.5 ) { lamp = vTone.a; float g = noise( vec2( dot( vWorld.xz, vec2( N.z, - N.x ) ) + vWorld.x * 0.2, vWorld.y + vWorld.z * 0.2 ) * 1.3 ), h = noise( vec2( vWorld.x + vWorld.z, vWorld.y ) * 9.0 ); c = vTone.rgb * vTone.rgb * ( 1.0 - vMat.z / 255.0 * ( 0.45 * g + 0.25 * h ) ); shine = vMat.y / 255.0 * 0.5; }
    else if ( kind < 5.5 ) { c = texture( uLayers, vec3( vUvw, ${LAYER.SIGNS}.0 ) ).rgb; glow = c * uNight * 0.10; back = 0.55; }
    else if ( kind < 6.5 ) { c = vTone.rgb; back = 6.0; glow = c * uNight * 0.05; }
    else { c = vTone.rgb; glow = c * ( 0.25 + 9.0 * uNight ); }
    vec3 light = mix( uGround, uSky, 0.5 * N.y + 0.5 ) * 1.2 + uSunCol * vec3( 0.08, 0.075, 0.07 ) + uSunCol * max( dot( N, uSunDir ), 0.0 ) * shadow + WARM * uNight * ( lamp * 2.1 + 0.012 ) + vec3( 0.022, 0.030, 0.044 ) * uNight;
    light += headlights( vView, normalize( ( viewMatrix * vec4( N, 0.0 ) ).xyz ), 0.0, back );
    c = c * light + glow; if ( shine > ( phone ? 0.06 : 0.0 ) ) { float g = 1.0 - max( dot( N, V ), 0.0 ), g2 = g * g; c += min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ) * shine * ( 0.25 + 0.75 * g2 * g2 ); }
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

// ---- trees. T = packed place: x, z | y, scale, yaw | tint, lean, depth in the wood, variant (pack() below)
const PLACE = `
const vec4 BOX_ = vec4( ${f(BOX[0])}, ${f(BOX[1])}, ${f(BOX[2] - BOX[0])}, ${f(BOX[3] - BOX[1])} );
vec3 rootOf( uvec4 t ) { return vec3( BOX_.x + BOX_.z * float( t.x & 0xffffu ) / 65535.0, float( t.y & 0xffffu ) * 0.002 - 10.0, BOX_.y + BOX_.w * float( t.x >> 16u ) / 65535.0 ); }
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
    float h = p.y / 26.0, w = uWind.z * ( 1.0 - smoothstep( 60.0, 110.0, d ) ), gust = sin( uTime * 0.55 + root.x * 0.021 + root.z * 0.017 ) * 0.5 + 0.5; p.xz += uWind.xy * h * h * ( 0.16 + 0.34 * gust ) * w * ( 1.0 + 0.35 * sin( uTime * 1.35 + tint * 30.0 ) );
    p += flex * w * vec3( sin( uTime * 1.9 + p.y * 1.7 + root.x + p.z ), 0.9 * sin( uTime * 2.3 + p.x * 1.9 + p.z * 1.6 + root.z ), cos( uTime * 1.7 + p.y * 1.3 + p.x + root.z ) ) * ( 0.035 + 0.055 * gust );`}
${mode === 'near' ? '    fade = 1.0 - clamp( ( d - uReach.x + 3.0 ) / 3.0, 0.0, 1.0 );' : mode === 'mid' ? '    side = d < uReach.x + 1.0 ? 1.0 : 0.0; fade = side > 0.5 ? clamp( ( d - uReach.x + 6.0 ) / 3.0, 0.0, 1.0 ) : 1.0 - clamp( ( d - uReach.y + 7.0 ) / 7.0, 0.0, 1.0 );' : ''}`}
    // Two forms change over one after the other: the next is whole before the last begins to go, so nothing shows through.
    // Inside the wood little light reaches the lower half of a tree.
    float height = p.y; shade *= mix( 1.0, ${mode === 'low' ? '0.62' : 'mix( 0.55, 1.0, smoothstep( 1.0, 17.0, height ) )'}, deep );
    vec4 worldPosition = vec4( root + p, 1.0 ), mvPosition = viewMatrix * worldPosition; vWorld = worldPosition.xyz; vView = mvPosition.xyz; vNorm = n; vLeaf = vec4( uv_, shade, fade ); vKind = vec4( picture, tint, side, float( v ) );
    vec3 N = normalize( vNorm ), V = normalize( cameraPosition - vWorld ); float sun = dot( N, uSunDir );
    // Needles and leaves: soft round light, and light through them against the sun.
    float through = pow( clamp( dot( - V, uSunDir ), 0.0, 1.0 ), 4.0 ), gold = ${mode === 'low' ? '0.0' : 'step( 11.5, vKind.w )'};
    vec3 tint_ = mix( vec3( 0.80, 0.88, 0.84 ), vec3( 1.20, 1.12, 0.92 ), vKind.y ); ${mode === 'low' ? '' : 'tint_ = mix( tint_, mix( vec3( 1.05, 0.80, 0.62 ), vec3( 1.10, 1.06, 0.95 ), vKind.y ), gold );'}
    float key = clamp( sun * 0.62 + 0.38, 0.0, 1.0 ); key *= key; float s2 = vLeaf.z * vLeaf.z;
    vec3 light = uSunCol * ( key * 1.12 * mix( s2, vLeaf.z, 0.45 ) + through * 0.35 * ( 0.35 + gold ) * vLeaf.z ) + mix( uGround, uSky, 0.5 * N.y + 0.5 ) * vLeaf.z * 1.45 + vec3( 0.026, 0.037, 0.054 ) * uNight + WARM * uNight * ( 0.010 + byte_( t.w, 0u ) / 255.0 * 0.50 * smoothstep( 12.0, 3.0, height ) * vLeaf.z );      // the street lamps stand 7.6 m high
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
    vec2 size = vec2( 1024.0 ), dx = dFdx( vLeaf.xy ) * size, dy = dFdy( vLeaf.xy ) * size; float level = max( 0.0, 0.5 * log2( max( max( dot( dx, dx ), dot( dy, dy ) ), 1.0 ) ) - 0.35 );
    vec4 t = ${mode === 'far' ? 'textureLod( uFar, vLeaf.xy, min( level, 5.0 ) )' : mode === 'mid' ? '( vKind.x > 0.5 ? textureLod( uFar, vLeaf.xy, min( level, 5.0 ) ) : textureLod( uSheet, vLeaf.xy, min( level, 5.0 ) ) )' : 'textureLod( uSheet, vLeaf.xy, min( level, 5.0 ) )'};
    float a = clamp( ( t.a - 0.5 ) / max( fwidth( t.a ), 0.04 ) + 0.5, 0.0, 1.0 ); if ( a < ( uSoft > 0.5 ? 0.05 : 0.5 ) ) discard;
    gl_FragColor = vec4( t.rgb * vLight + vec3( 0.0022, 0.0030, 0.0042 ) * uNight, uSoft > 0.5 ? a : 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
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

// ---- the reservoir
const LAKE_VERT = `
varying vec3 vWorld; varying vec2 vUvw;
#include <common>
#include <fog_pars_vertex>
void main() { vWorld = position; vUvw = uv; vec4 mvPosition = viewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= ${f(HAZE)};
#endif
}`;
const LAKE_FRAG = `
${HEAD}
varying vec3 vWorld; varying vec2 vUvw;
#include <common>
#include <fog_pars_fragment>
vec2 wave( vec2 p, vec2 d, float k, float s ) { return d * cos( dot( p, d ) * k + uTime * s ); }
void main() {
    vec3 V = cameraPosition - vWorld; float dist = length( V ); V /= max( dist, 0.01 ); vec2 p = vWorld.xz, q = p + 1.6 * vec2( noise( p * 0.11 + uTime * 0.05 ), noise( p.yx * 0.13 - uTime * 0.04 ) );
    vec2 g = wave( q, vec2( 0.8, 0.6 ), 0.9, 1.1 ) * 0.6 + wave( q, vec2( -0.35, 0.94 ), 1.7, 1.6 ) * 0.45 + wave( q, vec2( 0.96, -0.28 ), 3.1, 2.3 ) * 0.32 + ( vec2( noise( q * 1.3 + uTime * 0.6 ), noise( q.yx * 1.3 - uTime * 0.5 ) ) - 0.5 ) * 1.7 + ( vec2( noise( q * 4.3 + uTime ), noise( q.yx * 4.1 - uTime * 0.9 ) ) - 0.5 ) * 1.1 * smoothstep( 60.0, 10.0, dist );
    float calm = 0.3 + 0.7 * noise( p * 0.021 + uTime * 0.01 ); vec3 N = normalize( vec3( g.x * 0.045 * calm, 1.0, g.y * 0.045 * calm ) ), r = reflect( - V, N ); r.y = abs( r.y ) + 0.01;
    // The woods on the far shore stand in the water: how far away it is along the mirrored ray, and how high the ray is there.
    vec2 c = ( p - vec2( ${f(LAKE.x)}, ${f(LAKE.z)} ) ) / vec2( ${f(LAKE.rx)}, ${f(LAKE.rz)} ), e = r.xz / vec2( ${f(LAKE.rx)}, ${f(LAKE.rz)} ); float A = dot( e, e ), B = dot( c, e ), t = ( - B + sqrt( max( B * B + A * ( 1.0 - dot( c, c ) ), 0.0 ) ) ) / max( A, 1e-7 ) + 14.0; vec2 at = p + r.xz * t; float wood = 17.0 + 11.0 * noise( vec2( atan( at.y - ${f(LAKE.z)}, at.x - ${f(LAKE.x)} ) * 46.0, 3.0 ) ), high = r.y * t;
    vec3 light = uSky + uSunCol * max( uSunDir.y, 0.0 ) * 0.6, dark = mix( vec3( 0.030, 0.046, 0.024 ), vec3( 0.085, 0.080, 0.035 ), smoothstep( 7.0, 0.0, high ) ) * light, sky = mix( dark, min( skyAt( r ), vec3( 3.0 ) ), smoothstep( wood - 5.0, wood + 2.0, high ) );
    float fr = 0.03 + 0.97 * pow( 1.0 - max( dot( N, V ), 0.0 ), 5.0 ), deep = 1.0 - exp( - vUvw.y * 0.55 ); vec3 body = mix( vec3( 0.13, 0.13, 0.075 ), vec3( 0.014, 0.050, 0.050 ), deep ) * light;
    float s = max( dot( normalize( uSunDir + V ), N ), 0.0 ); s = pow( s, 420.0 ) * 6.0; float foam = smoothstep( 0.55, 0.05, vUvw.x + 0.35 * sin( uTime * 0.8 + noise( p * 0.4 ) * 6.0 ) ) * 0.35;
    vec3 col = mix( body, sky, fr ) + uSunCol * s + foam * light * 0.5; gl_FragColor = vec4( col, clamp( 0.25 + deep * 0.95 + fr, 0.0, 1.0 ) * smoothstep( 0.0, 0.10, vUvw.y ) );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

export function createMaterials(T, { low, sizes, base, quads }) {
    const S = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) }, uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uTime: { value: 0 },
        uLayers: { value: null }, uSheet: { value: null }, uFar: { value: null }, uShapes: { value: null }, uSoft: { value: 0 }, uReach: { value: new T.Vector4(35, 120, 50, 0) }, uWind: { value: new T.Vector3(0.83, 0.55, 1) }, uBase: { value: base }, uSize: { value: sizes } };
    const make = (name, vert, frag, options = {}, lights = true) => new T.ShaderMaterial({ name: 'W2 forest ' + name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, lights ? T.UniformsLib.lights : {}]), ...S }, vertexShader: vert, fragmentShader: frag, lights, fog: true, ...options });
    const leaf = (mode, n) => make(mode, PULL(mode), LEAF_FRAG(mode), { side: T.DoubleSide, defines: n ? { QUADS: n } : {} });
    return { shared: S, ground: make('ground', GROUND_VERT, GROUND_FRAG(low), { vertexColors: true }), near: leaf('near', quads[0]), mid: leaf('mid', quads[1]), low: leaf('low', quads[2]), far: leaf('far', 0),
        lake: make('reservoir', LAKE_VERT, LAKE_FRAG, { transparent: true, depthWrite: false }, false), shade: new T.ShaderMaterial({ name: 'W2 forest shade', uniforms: S, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, side: T.DoubleSide }), ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) };
}
const once = t => { t.onUpdate = () => { t.image = { ...t.image, data: null }; t.mipmaps = []; t.onUpdate = null; }; t.needsUpdate = true; return t; };      // the bytes live on the GPU only
export function layerTexture(T, data, anisotropy) { const t = new T.DataArrayTexture(data, SIZE, SIZE, LAYERS); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; return once(t); }
export function sheetTexture(T, { size, levels }) { const t = new T.DataTexture(levels[0], size, size, T.RGBAFormat); t.mipmaps = levels.map((data, i) => ({ data, width: size >> i, height: size >> i })); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapNearestFilter; t.generateMipmaps = false; return once(t); }
export function shapeTexture(T, data) { const t = new T.DataTexture(data, 1024, data.length / 4096, T.RGBAIntegerFormat, T.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; return once(t); }
