// T-037: shaders of the cliff town. Sun and sky per vertex, the game's sun shadow per fragment, one fetch of the array
// texture; one program for everything that is solid. No expression divides by zero and every normal has unit length.
//
// aMat = (layer or style, kind, t, p). Kinds:
//   0 tiled by world position, p = tile in decimetres, t = light of the lamps near by (0-255), baked by jobs.js
//   1 mapped by uv, p = glow of the alpha at night, t as for 0      2 far wall: uv = [bays, storeys], painted windows, t = seed, p = shutters
//   3 window: glass where alpha is set, t = seed                    4 light: p / 25 = strength
//   5 mapped by uv, the colour goes where alpha is set, t as for 0  6 shop window: the room of shops.js, encoded by room() in geo.js
//   8 polished metal or glass, p = reflection
// Instances: t = 1 marks what takes the colour of the instance. Alpha of the vertex colour: sector (255: none); a far
// house or tree folds away in the frame in which its sector shows a nearer level.
import { lin } from '../cbd/geometry.js';
import { L, LAYERS } from './paint.js';
import { SHUTTERS } from './types.js';
import { shopGlsl, shopUniform, measure } from '../shops.js';
export { lightMaterials } from '../cbd/material.js';
export { mirrorSky } from '../bay/material.js';

export const HUES = [...SHUTTERS.h, ...SHUTTERS.w, ...SHUTTERS.o];
export const hueOf = (zone, i) => ({ h: 0, w: SHUTTERS.h.length, o: SHUTTERS.h.length + SHUTTERS.w.length })[zone] + i % SHUTTERS[zone].length;
// Painted windows of the far walls: half width in parts of a bay, foot and head in parts of a storey, width of a shutter.
export const STYLE = { tall: [0.20, 0.26, 0.80, 0.15], small: [0.17, 0.36, 0.74, 0.13], deep: [0.15, 0.38, 0.74, 0.12], french: [0.22, 0.08, 0.80, 0.16], round: [0.17, 0.34, 0.78, 0.11], gothic: [0.19, 0.24, 0.80, 0], brick: [0.18, 0.28, 0.78, 0.13], slit: [0.09, 0.36, 0.72, 0], none: [0, 0, 0, 0] };
export const STYLES = Object.keys(STYLE);
const f = v => Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(4));
const HAZE = 0.62;

const HEAD = `
uniform highp sampler2DArray uLayers;
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime;
const vec3 WARM = vec3( 1.0, 0.68, 0.38 );
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// Part of [x - w/2, x + w/2] covered by a stripe [0, d) that repeats every 1.
float cover( float x, float d, float w ) { w = max( w, 0.0005 ); vec2 e = vec2( x - 0.5 * w, x + 0.5 * w ), i = floor( e ) * d + min( fract( e ), vec2( d ) ); return clamp( ( i.y - i.x ) / w, 0.0, 1.0 ); }
vec3 skyAt( vec3 r ) { vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) ); float s = max( dot( r, uSunDir ), 0.0 ); s *= s; s *= s; s *= s; c += uSunCol * 0.20 * s; s *= s; s *= s; s *= s; return c + uSunCol * 1.1 * s; }`;
const VERT = `
attribute vec4 aMat;
#ifdef USE_INSTANCING
attribute vec4 iCell;
#endif
uniform vec3 uSunDir, uSunCol, uSky, uGround;
uniform float uTime;
uniform uvec4 uHidden[ 6 ];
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
    // Boats ride on the swell; crowns move in the wind; sails and blades turn with uTime.
    if ( iCell.w > 2.5 && iCell.w < 3.5 ) { float a = uTime * 1.1 + iCell.z; worldPosition.y += 0.06 * sin( a ) + worldPosition.z * 0.018 * sin( a * 0.8 + 1.0 ) + worldPosition.x * 0.006 * cos( a * 0.63 ); }
    if ( iCell.w > 0.5 && iCell.w < 1.5 ) { float h = max( position.y - 1.5, 0.0 ); worldPosition.x += h * 0.010 * sin( uTime * 1.3 + iCell.z + position.x * 0.8 ); worldPosition.z += h * 0.008 * sin( uTime * 1.7 + iCell.z * 1.7 + position.z ); }
    if ( iCell.w > 3.5 && iCell.w < 4.5 ) { float a = uTime * 0.45 + iCell.z, c = cos( a ), s = sin( a ); worldPosition.xy = mat2( c, s, - s, c ) * worldPosition.xy; objectNormal.xy = mat2( c, s, - s, c ) * objectNormal.xy; }
    worldPosition = instanceMatrix * worldPosition;
    objectNormal = mat3( instanceMatrix ) * objectNormal;
#endif
#ifdef USE_INSTANCING_COLOR
    if ( aMat.z > 0.5 && aMat.z < 1.5 && ( aMat.y < 1.5 || aMat.y > 4.5 ) ) vTone *= instanceColor;
#endif
    // Three lists of 256 bits, chosen by the instance: far houses, houses of the middle distance, far trees.
    uint cell = uint( color.a * 255.0 + 0.5 ), bank = 0u;
#ifdef USE_INSTANCING
    if ( iCell.w > 9.5 ) bank = uint( iCell.w - 9.5 ) * 2u;
#endif
    if ( cell < 255u && ( ( uHidden[ bank + ( cell >> 7u ) ][ ( cell >> 5u ) & 3u ] >> ( cell & 31u ) ) & 1u ) == 1u ) worldPosition = vec4( 0.0, - 400.0, 0.0, 1.0 );
    vec3 worldNormal = normalize( objectNormal );
    if ( aMat.y < 0.5 ) {
        vec3 a = abs( worldNormal );
        vec2 plane = a.y > 0.7 ? worldPosition.xz : vec2( dot( worldPosition.xz, vec2( worldNormal.z, - worldNormal.x ) ), - worldPosition.y );
        vUvw = plane * 10.0 / max( aMat.w, 1.0 );
    }
    vWorld = worldPosition.xyz;
    vNorm = worldNormal;
    // Sunlight thrown back by paving and houses opposite: walls in the shade of a lane stay light and warm.
    vAmb = mix( uGround, uSky, 0.5 * worldNormal.y + 0.5 ) + uSunCol * vec3( 0.130, 0.115, 0.094 ) * ( 0.3 + 0.7 * max( uSunDir.y, 0.0 ) ) * ( 1.0 - 0.6 * abs( worldNormal.y ) );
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
${leaf ? '' : `
const vec4 STYLE[ ${STYLES.length} ] = vec4[]( ${STYLES.map(k => `vec4( ${STYLE[k].map(f).join(', ')} )`).join(', ')} );
const vec3 HUE[ ${HUES.length} ] = vec3[]( ${HUES.map(h => `vec3( ${lin(h).map(f).join(', ')} )`).join(', ')} );
vec3 glassy( vec3 N, vec3 V, float who, float up ) {
    float g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), g2 = g * g, r1 = hash( vec2( who, 3.7 ) ), r2 = hash( vec2( who, 9.1 ) );
    vec3 inside = vec3( 0.030, 0.034, 0.038 ) * ( 0.6 + 0.8 * r1 ) * ( vAmb + 0.5 * vSun ) * 3.0;
    vec3 c = mix( inside, min( skyAt( reflect( - V, N ) ), vec3( 3.0 ) ), 0.16 + 0.70 * g2 * g2 );
    float lit = step( r1, 0.50 ) * smoothstep( 0.05, 0.45, uNight );
    return c + mix( vec3( 1.0, 0.62, 0.28 ), vec3( 1.0, 0.80, 0.52 ), r2 ) * lit * ( 0.40 + 0.70 * r2 ) * ( 0.55 + 0.45 * up );
}
${shopGlsl({ layer: L.SHOPS, low })}
vec3 shopPane( vec3 light, vec3 N, vec3 V, float dist ) {
    float trade = floor( vUvw.x / 64.0 + 0.0001 ), x = max( vUvw.x - 64.0 * trade, 0.0 ), y = max( vUvw.y, 0.0 ), code = floor( vMat.z + 0.5 ), variant = floor( code / 80.0 ), n = max( floor( vMat.w + 0.5 ) * 0.01, 0.2 );
    vec2 w = max( fwidth( vUvw ), vec2( 0.0005 ) );
    float bar = max( cover( ( x - ( code - 80.0 * variant ) * 0.025 + 0.022 ) / n, 0.044 / n, w.x / n ), clamp( ( 0.022 - abs( y - 2.06 ) ) / w.y + 0.5, 0.0, 1.0 ) * min( 1.0, 0.044 / w.y ) );
    float facing = max( dot( N, V ), 0.05 ), away = ( 1.0 - facing ) * ( 1.0 - facing );
    vec3 room = shopRoom( vec2( x, y ), vec2( floor( vMat.x + 0.5 ) * 0.1, 2.9 ), trade, variant, vec3( V.x * -N.z + V.z * N.x, - V.y, facing ), uPixel * dist, dist, vAmb + vSun * 0.3 );
    room = mix( room, min( skyAt( reflect( - V, N ) ), vec3( 2.0 ) ) * 0.7, 0.08 + 0.75 * away * away );
    return mix( room, vTone * ( light + WARM * uNight * 0.3 ), bar );
}
vec3 farWall( vec3 light, vec3 N, vec3 V ) {
    int id = int( vMat.x + 0.5 ); bool front = id > 15; if ( front ) id -= 16;
    vec4 st = STYLE[ min( id, ${STYLES.length - 1} ) ];
    vec2 q = vUvw, w = max( abs( dFdx( q ) ) + abs( dFdy( q ) ), vec2( 0.001 ) ), cell = floor( q );
    float who = cell.x * 3.0 + cell.y * 17.0 + floor( vMat.z + 0.5 ), r = hash( vec2( who, 1.3 ) );
    vec3 body = vTone * light * ( 0.90 + 0.10 * smoothstep( 0.0, 0.25, q.y ) );
    if ( st.x < 0.01 ) return body;
    if ( front && cell.y < 0.5 && cell.y > - 0.5 ) st = vec4( 0.36, 0.05, 0.74, 0.0 );
    float y = cover( q.y - st.y, st.z - st.y, w.y ), glass = cover( q.x - 0.5 + st.x, 2.0 * st.x, w.x ) * y, wide = cover( q.x - 0.5 + st.x + st.w, 2.0 * ( st.x + st.w ), w.x ) * y;
    float sill = cover( q.y - st.y + 0.05, 0.05, w.y ) * cover( q.x - 0.5 + st.x + 0.04, 2.0 * st.x + 0.08, w.x );
    vec3 hue = HUE[ min( int( vMat.w + 0.5 ), ${HUES.length - 1} ) ] * light, frame = vec3( 0.80, 0.76, 0.68 ) * light, c = mix( body, mix( body, frame, 0.7 ), sill );
    c = mix( c, st.w > 0.01 ? hue : frame, wide - glass );
    float closed = step( 0.86, r ) * step( 0.01, st.w );
    return mix( c, mix( glassy( N, V, who, fract( q.y ) ), hue, closed ), glass * 0.94 );
}`}
void main() {
    float kind = floor( vMat.y + 0.5 );
    // What the sun does not reach needs no look at the shadow map.
    vec3 light = vAmb;
    if ( vSun.r + vSun.g > 0.002 ) light += vSun${shade ? ' * getShadowMask()' : ''};
    vec3 V = cameraPosition - vWorld; float dist = length( V ); V /= max( dist, 0.01 );
    ${leaf ? `vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
    vec2 px = max( abs( dFdx( vUvw ) ), abs( dFdy( vUvw ) ) ) * 256.0;
    if ( texel.a < 0.42 / ( 1.0 + 0.30 * max( log2( max( max( px.x, px.y ), 0.001 ) ), 0.0 ) ) ) discard;
    vec3 c = texel.rgb * vTone * ( light * 1.1 + 0.22 * uSky + WARM * uNight * 0.05 );` : `vec3 c, N = normalize( vNorm );
    if ( kind > 1.5 && kind < 2.5 ) c = farWall( light, N, V );
    else if ( kind > 5.5 && kind < 6.5 ) c = shopPane( light, N, V, dist );
    else if ( kind > 3.5 && kind < 4.5 ) c = vTone * ( 0.45 * light + uNight * vMat.w / 25.0 );
    else if ( kind > 7.5 ) { float g = 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), k = vMat.w / 255.0; c = vTone * ( light * ( 1.0 - 0.6 * k ) + WARM * uNight * 0.05 ) + min( skyAt( reflect( - V, N ) ), vec3( 3.0 ) ) * mix( vTone, vec3( 1.0 ), 0.4 ) * ( k + ( 1.0 - k ) * g * g * g * g * 0.8 ); }
    else {
        vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
        float lamp = kind > 2.5 && kind < 3.5 ? 0.10 : vMat.z / 255.0;
        vec3 all = light + WARM * uNight * ( 0.030 + 0.95 * lamp );
        if ( kind > 2.5 && kind < 3.5 ) c = mix( texel.rgb * all, glassy( N, V, floor( vMat.z + 0.5 ), 1.0 - fract( vUvw.y * 2.0 ) ), texel.a );
        else if ( kind > 4.5 ) c = texel.rgb * mix( vec3( 1.0 ), vTone, texel.a ) * all;
        else {
            c = texel.rgb * vTone * all;
            // A second, larger scale of tone, so that no tile pattern shows from afar.
            if ( kind < 0.5 ) c *= 0.88 + 0.24 * texture( uLayers, vec3( vec2( vWorld.x + vWorld.y * 0.7, vWorld.z + vWorld.y * 0.4 ) / 43.0, ${L.NOISE}.0 ) ).b;
            else c += texel.rgb * texel.a * ( vMat.w / 255.0 ) * ( 0.06 + 1.7 * uNight );
        }
    }`}
    gl_FragColor = vec4( c, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
// Shadows of what folds away or is cut out: the same places as in the picture.
const DEPTH_VERT = `attribute vec4 aMat;
varying vec3 vCut;
void main() {
    vCut = vec3( uv, aMat.x );
    vec4 p = vec4( position, 1.0 );
#ifdef USE_INSTANCING
    p = instanceMatrix * p;
#endif
    gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const DEPTH_FRAG = `uniform highp sampler2DArray uLayers;
varying vec3 vCut;
#include <packing>
void main() {
    if ( texture( uLayers, vCut ).a < 0.40 ) discard;
    gl_FragColor = packDepthToRGBA( gl_FragCoord.z );
}`;

export function layerTexture(T, data, size, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, LAYERS);
    t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };      // the bytes live on the GPU only
    return t;
}
export function createMaterials(T, layers, shade = true, low = false) {
    const shared = {
        uLayers: { value: layers }, uShop: shopUniform(), uPixel: { value: 0.001 }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) }, uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) },
        uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uTime: { value: 0 }, uHidden: { value: new Uint32Array(24) }
    };
    const make = (name, leaf, options = {}) => { const m = new T.ShaderMaterial({ name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, shade ? T.UniformsLib.lights : {}]), ...shared }, vertexShader: VERT, fragmentShader: FRAG(leaf, shade, low), vertexColors: true, fog: true, lights: shade, ...options }); if (!leaf) m.onBeforeRender = measure(shared.uPixel); return m; };
    return { shared, solid: make('W2 resort solid', false), leaf: make('W2 resort leaf', true, { side: T.DoubleSide }),
        leafDepth: new T.ShaderMaterial({ name: 'W2 resort leaf depth', uniforms: { uLayers: shared.uLayers }, side: T.DoubleSide, vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG }) };
}
