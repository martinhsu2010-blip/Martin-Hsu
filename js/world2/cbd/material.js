// T-032 L3a: shaders of downtown. Vertex-lit like the town material (D-360): sun and sky per
// vertex, one array-texture fetch per fragment. Glass is computed, not reflected: a sky gradient
// with the sun and a procedural street skyline along the mirrored view ray (it changes with the
// view angle), over a box-shaped room behind each pane whose light switches on per window.
// Every normal is unit length by construction (geometry.js throws otherwise) and no expression
// divides by zero: a NaN pixel would spread through bloom (D-361).
//
// aMat = (layer, kind, tint, param). kind: 0 tiled by world position, param = tile size in
// decimetres; 1 mapped by uv, param/255 = glow of the alpha mask; 2 window wall (glass where the
// layer's alpha is set), param/255 = coating; 3 pane, param/255 = coating; 4 light fitting;
// 5 lens of a traffic light, floor(uv.x) = channel.
// uv of kinds 2-3 counts window cells: floor(uv) identifies the window in both levels of detail.
const VERT = `
attribute vec4 aMat;
#ifdef USE_INSTANCING
attribute vec4 iCell;
#endif
uniform vec3 uSunDir, uSunCol, uSky, uGround;
uniform uvec4 uHidden;
uniform vec3 uTrees;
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
    worldPosition = instanceMatrix * worldPosition;
    objectNormal = mat3( instanceMatrix ) * objectNormal;
    if ( aMat.x > 254.0 ) vMat.x = iCell.z;
    if ( aMat.y > 1.5 && aMat.y < 3.5 ) vUvw += iCell.xy;
    // Lens of a traffic light: channel 0-2 is lit by iCell.x, 3 and 4 (stop, walk) by iCell.y.
    if ( aMat.y > 4.5 ) { float ch = floor( uv.x ); vMat.w = abs( ch - ( ch < 2.5 ? iCell.x : iCell.y ) ) < 0.5 ? 1.0 : 0.0; }
#endif
#ifdef USE_INSTANCING_COLOR
    if ( aMat.z > 0.5 ) vTone *= instanceColor;
#endif
#ifdef USE_INSTANCING
    // The far level (far.js): silhouettes whose block is in full detail (aMat.z = cell) and trees
    // inside the circle of the near trees collapse to a point, in the frame of the swap.
    if ( iCell.w > 1.5 ) {
        vec2 away = vec2( instanceMatrix[ 3 ].x, instanceMatrix[ 3 ].z ) - uTrees.xy;
        if ( dot( away, away ) < uTrees.z ) worldPosition = vec4( instanceMatrix[ 3 ].xyz, 1.0 );
    } else if ( iCell.w > 0.5 ) {
        uint cell = uint( aMat.z + 0.5 );
        if ( ( ( uHidden[ cell >> 5u ] >> ( cell & 31u ) ) & 1u ) == 1u ) worldPosition = vec4( 0.0, -100.0, 0.0, 1.0 );
    }
#endif
    vec3 worldNormal = normalize( objectNormal );
    if ( aMat.y < 0.5 ) {
        vec3 a = abs( worldNormal );
        // Unrolled along the wall, so 45 degree corners tile as well.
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
}`;

const FRAG = mode => `
uniform highp sampler2DArray uLayers;
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky;
uniform float uNight, uBase;
varying vec2 vUvw;
varying vec3 vWorld, vNorm, vTone, vAmb, vSun;
varying vec4 vMat;
#include <common>
#include <fog_pars_fragment>
${mode === 'ground' ? `#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>` : ''}
const vec3 WARM = vec3( 1.0, 0.66, 0.36 );
${mode === 'solid' ? `
float hash( vec2 p ) {
    vec3 q = fract( vec3( p.xyx ) * 0.1031 );
    q += dot( q, q.yzx + 33.33 );
    return fract( ( q.x + q.y ) * q.z );
}
vec3 skyAt( vec3 r ) {
    vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.6, r.y ) );
    float s = max( dot( r, uSunDir ), 0.0 );
    s *= s; s *= s; s *= s;
    c += uSunCol * 0.22 * s;
    s *= s; s *= s; s *= s; s *= s;
    return c + uSunCol * 1.5 * s;
}
vec3 pane( bool shop, float coat, vec3 tint, vec3 N, vec3 V, float dist ) {
    vec2 cell = floor( vUvw ), f = vUvw - cell;
    float h = hash( cell ), h2 = hash( cell + 17.3 ), floorLit = hash( vec2( cell.y * 1.7, floor( cell.x / 24.0 ) + 5.0 ) );
    vec3 T = vec3( N.z, 0.0, - N.x );
    float facing = clamp( dot( N, V ), 0.02, 1.0 );
    vec3 room = mix( vec3( 0.62, 0.56, 0.48 ), vec3( 0.42, 0.50, 0.55 ), h2 ), flatRoom = room * 0.55;
    // The room: 3.6 x 3.3 m, 4 m deep, hit by the view ray. Far away its details are smaller than
    // a pixel: only its mean tone is kept (cheaper, and the glass does not shimmer).
    if ( dist < 75.0 ) {
    vec3 d = vec3( - dot( V, T ), - V.y, facing );
    vec3 inv = 1.0 / max( abs( d ), vec3( 0.02 ) );
    vec2 size = vec2( 3.6, 3.3 ), o = f * size;
    float tx = ( d.x > 0.0 ? size.x - o.x : o.x ) * inv.x, ty = ( d.y > 0.0 ? size.y - o.y : o.y ) * inv.y, tz = 4.0 * inv.z;
    float t = min( tx, min( ty, tz ) );
    vec3 at = vec3( o, 0.0 ) + d * t;
    if ( t == ty ) room = d.y > 0.0 ? vec3( 0.95 ) : vec3( 0.24, 0.19, 0.15 );
    else if ( t == tz ) room *= at.y < 0.9 + 0.6 * step( 0.5, fract( at.x * 0.7 + h * 7.0 ) ) ? 0.45 : 1.0;
    if ( shop ) {
        // Shelves with goods on the back and side walls, a display in the window, a bright ceiling.
        vec2 shelf = t == tz ? at.xy : vec2( at.z, at.y );
        if ( t != ty ) {
            vec2 g = vec2( shelf.x * 4.6, shelf.y * 2.3 ), id = floor( g ) + cell * 9.0;
            float stocked = step( 0.38, hash( vec2( floor( cell.x / 3.0 ), 61.0 ) ) );   // the others are lobbies and cafes
            float k = hash( id ), full = step( fract( g.y ), 0.35 + 0.45 * hash( id + 3.1 ) ) * step( 0.12, fract( g.x ) ) * step( 0.18, k ) * step( at.y, 2.5 ) * stocked;
            vec3 goods = mix( vec3( 0.34, 0.17, 0.13 ), mix( vec3( 0.13, 0.20, 0.24 ), vec3( 0.42, 0.36, 0.25 ), hash( id + 7.7 ) ), step( 0.4, k ) );
            room = mix( mix( vec3( 0.26, 0.20, 0.15 ), vec3( 0.27, 0.29, 0.30 ), hash( vec2( floor( cell.x / 3.0 ), 7.0 ) ) ), goods, full );
            room *= 1.0 - 0.5 * step( fract( g.y ), 0.07 ) * step( at.y, 2.5 ) * stocked;
        }
        vec2 near = o + d.xy / d.z * 0.8;
        float slot = floor( near.x / 0.72 ), sx = fract( near.x / 0.72 ) - 0.5, k = hash( vec2( slot, h * 91.0 ) );
        float tall = 0.55 + 0.55 * k, body = step( abs( sx ), 0.34 ) * step( near.y, tall ) + step( k, 0.3 ) * step( abs( sx ), 0.13 * ( 1.6 - abs( near.y - tall - 0.35 ) * 1.6 ) ) * step( near.y, tall + 0.85 );
        if ( near.x > 0.0 && near.x < size.x && t > 0.8 / d.z ) room = mix( room, near.y > tall ? mix( vec3( 0.34, 0.22, 0.17 ), vec3( 0.13, 0.17, 0.24 ), h ) : vec3( 0.30, 0.24, 0.19 ), clamp( body, 0.0, 1.0 ) );
    }
    room = mix( room * ( 1.0 - 0.10 * at.z ), flatRoom, smoothstep( 45.0, 75.0, dist ) );
    } else room = flatRoom;
    // Blinds drawn part of the way down some windows.
    float blind = shop ? 0.0 : step( 0.62, h2 ) * smoothstep( 0.0, 0.02, f.y - 1.0 + ( h2 - 0.55 ) * 1.4 );
    room = mix( room, vec3( 0.78, 0.74, 0.66 ), blind );
    float on = shop ? smoothstep( 0.0, 0.25, uNight ) : step( 0.6 * h + 0.4 * floorLit, 0.16 + 0.34 * uNight ) * smoothstep( 0.02, 0.3, uNight );
    vec3 lamp = shop ? vec3( 1.0, 0.82, 0.60 ) * 1.05 : mix( WARM * 1.15, vec3( 0.80, 0.90, 1.0 ), step( 0.7, h2 ) ) * ( 0.65 + 0.6 * h );
    vec3 inside = room * ( lamp * on + ( vAmb + vSun * 0.3 ) * 0.16 ) * mix( vec3( 1.0 ), tint, coat );
    // The mirrored ray, bent a little per pane (real curtain walls are never flat).
    vec3 r = reflect( - V, normalize( N + T * ( h - 0.5 ) * 0.022 + vec3( 0.0, ( h2 - 0.5 ) * 0.016, 0.0 ) ) );
    float out1 = max( dot( r, N ), 0.12 );
    float along = dot( vWorld, T ) + dot( r, T ) / out1 * 42.0, up = vWorld.y - uBase + r.y / out1 * 42.0;
    float lot = floor( along / 19.0 ), roof = 12.0 + 46.0 * hash( vec2( lot, 3.0 + floor( vNorm.x * 3.0 + 0.5 ) ) );
    vec3 sky = skyAt( r );
    vec3 town = uHorizon * 0.30 + uSky * 0.10 + ( uNight > 0.0 ? WARM * uNight * 0.35 * step( 0.72, hash( floor( vec2( along * 0.45, up * 0.3 ) ) ) ) : vec3( 0.0 ) );
    sky = mix( sky, town * ( 0.7 + 0.3 * hash( vec2( lot, 9.0 ) ) ), smoothstep( -1.0, 1.0, roof - up ) );
    float g = 1.0 - facing, g2 = g * g, fresnel = coat + ( 1.0 - coat ) * g2 * g2 * g;
    return mix( inside, min( sky, vec3( 5.0 ) ) * mix( vec3( 1.0 ), tint, 0.8 * ( 1.0 - g2 ) * step( 0.2, coat ) ), clamp( fresnel, 0.0, 1.0 ) );
}` : ''}
void main() {
    float kind = floor( vMat.y + 0.5 );
    vec4 texel = texture( uLayers, vec3( vUvw, floor( vMat.x + 0.5 ) ) );
    vec3 light = vAmb + vSun${mode === 'ground' ? ' * getShadowMask()' : ''};
    float above = max( vWorld.y - uBase, 0.0 );
    // Street light spill on the lower storeys, and less sky between the buildings.
    vec3 spill = WARM * uNight * ( 0.5 / ( 1.0 + 0.035 * above * above ) + 0.018 );
    ${mode === 'leaf' ? `if ( texel.a < 0.42 ) discard;
    gl_FragColor = vec4( texel.rgb * vTone * ( light * 1.15 + spill ), 1.0 );`
        : mode === 'ground' ? `gl_FragColor = vec4( texel.rgb * vTone * ( light + spill * 0.35 ), 1.0 );`
        : `light *= mix( 0.62, 1.0, smoothstep( 0.0, 14.0, above ) );
    vec3 tone = texel.rgb * vTone;
    vec3 c = tone * ( light + spill );
    if ( kind > 4.5 ) c = vTone * mix( 0.05 + 0.10 * light, vec3( 1.5 + 0.9 * uNight ), vMat.w );
    else if ( kind > 3.5 ) c = vTone * ( 0.25 * light + 2.2 * uNight );
    else if ( kind > 1.5 ) {
        float coat = vMat.w / 255.0, glass = kind > 2.5 ? 1.0 : texel.a;
        if ( glass > 0.05 ) {
            vec3 N = normalize( vNorm ), V = cameraPosition - vWorld;
            float dist = length( V );
            V /= max( dist, 0.01 );
            vec3 tint = coat > 0.2 ? vTone : vec3( 0.86, 0.95, 1.0 );
            vec3 p = pane( abs( vMat.x - 8.0 ) < 0.5, coat, tint, N, V, dist );
            // Alpha 0.5 is the opaque spandrel: coated, no room behind it.
            vec3 spandrel = mix( tone * light, skyAt( reflect( - V, N ) ) * tint, 0.22 );
            c = mix( c, mix( spandrel, p, smoothstep( 0.62, 0.9, glass ) ), smoothstep( 0.05, 0.4, glass ) );
        }
    } else if ( kind > 0.5 ) c += texel.rgb * texel.a * ( vMat.w / 255.0 ) * ( 0.12 + 2.6 * uNight );
    gl_FragColor = vec4( c, 1.0 );`}
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

// Additive light pools under lamps and in front of shops: uv in [-1, 1].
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

export function createMaterials(T, layers, base) {
    const shared = {
        uLayers: { value: layers }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) },
        uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) },
        uHorizon: { value: new T.Color(0.6, 0.6, 0.6) }, uZenith: { value: new T.Color(0.2, 0.3, 0.6) }, uNight: { value: 0 }, uBase: { value: base },
        uHidden: { value: new Uint32Array(4) }, uTrees: { value: new T.Vector3(0, 0, 0) }
    };
    const make = (name, mode, options = {}) => {
        const m = new T.ShaderMaterial({ name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog, options.lights ? T.UniformsLib.lights : {}]), ...shared },
            vertexShader: VERT, fragmentShader: FRAG(mode), vertexColors: true, fog: true, ...options });
        return m;
    };
    const pool = new T.ShaderMaterial({ name: 'W2 cbd pool', uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uNight: shared.uNight }, vertexShader: POOL_VERT, fragmentShader: POOL_FRAG,
        vertexColors: true, fog: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    // Shadow pass of the leaf cards: the cut-out of the leaf layer.
    const leafDepth = new T.ShaderMaterial({ name: 'W2 cbd leaf depth', uniforms: { uLayers: shared.uLayers }, side: T.DoubleSide,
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
    if ( texture( uLayers, vCut ).a < 0.42 ) discard;
    gl_FragColor = packDepthToRGBA( gl_FragCoord.z );
}` });
    return {
        shared, leafDepth,
        solid: make('W2 cbd solid', 'solid'),
        leaf: make('W2 cbd leaf', 'leaf', { side: T.DoubleSide }),
        ground: make('W2 cbd ground', 'ground', { lights: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
        pool
    };
}

// Per frame, without allocation: sun, sky and fog of the scene into the shared uniforms.
export function lightMaterials(u, sunVector, sun, hemi, fog) {
    let up = 1;
    if (sunVector && sunVector.lengthSq() > 0) { u.uSunDir.value.copy(sunVector).normalize(); up = u.uSunDir.value.y; }
    if (sun) u.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
    if (hemi) {
        u.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI);
        u.uGround.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / Math.PI);
    }
    const day = Math.min(1, Math.max(0, (up + 0.12) / 0.5));
    if (fog) u.uHorizon.value.copy(fog.color).multiplyScalar(0.45 + 0.4 * day);
    u.uZenith.value.setRGB(0.014 + 0.15 * day, 0.019 + 0.23 * day, 0.04 + 0.34 * day);
    // Windows and lamps come on while the sun is still up (17.6 h, the start of World 2: about 0.4).
    u.uNight.value = Math.min(1, Math.max(0, (0.40 - up) / 0.42));
}
