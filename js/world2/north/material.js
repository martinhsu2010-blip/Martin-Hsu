// T-046: the materials of the port. One for everything solid (what a face is made of comes with the vertex: KIND in geo.js),
// one for containers (instances), one for painted lines, one for the wire of the fence, one for the halos of the lamps. They
// take the sun, the sky, the fog and the shadows of the game; at night a small map of the lamps' light is added.
import { PAINT_AT } from './plan.js';

const HEAD = /* glsl */`
varying vec3 wP; varying vec3 wN; uniform sampler2D NZ, LT; uniform vec4 LQ; uniform float uNight;
// A painted or cut line every "gap" metres, "w" wide, fading out before it would flicker.
float seam( float x, float gap, float w ) { float d = abs( fract( x / gap + .5 ) - .5 ) * gap, a = max( fwidth( x ), 1e-4 ); return ( 1. - smoothstep( w * .5, w * .5 + a, d ) ) * min( 1., w / a ); }
float leaves( vec3 p ) { return texture2D( NZ, p.xy * .47 + p.z * .11 ).b * .5 + texture2D( NZ, p.zy * .61 + p.x * .13 ).r * .5; }
// k: how much of the lamps' light the thing takes; below 1 for ground, whose light would else drown the lamps themselves.
float lampK = 1.;
vec3 lampLight( vec3 n ) { vec2 u = ( wP.xz - LQ.xy ) / LQ.zw; if ( u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ) return vec3( 0. ); float k = lampK < 1. ? lampK : 1. - .82 * smoothstep( .7, 1., n.y ) * step( 2.9, wP.y ) * step( wP.y, 3.8 ); return texture2D( LT, u ).rgb * k * 2.3 * exp( -max( wP.y - 12., 0. ) * .032 ); }
`;
const SURFACE = /* glsl */`
vec3 nW = normalize( wN ), aN = abs( nW ); vec2 gu = aN.y > .6 ? wP.xz : aN.x > aN.z ? wP.zy : wP.xy; float upright = 1. - aN.y;
#ifdef LITE
vec3 nq_ = texture2D( NZ, gu * .16 ).rgb; float n1 = nq_.r, n3 = nq_.b;
#else
float n1 = texture2D( NZ, gu * .055 ).r, n3 = texture2D( NZ, gu * .45 ).r;
#endif
float n2 = upright > .05 ? texture2D( NZ, gu * vec2( .6, .045 ) + .3 ).r : 0.;
float dirt = smoothstep( .42, .72, n1 * .55 + n3 * .45 ), streak = smoothstep( .56, .74, n2 ) * upright, chip = smoothstep( .63, .68, n3 ) * smoothstep( .5, .6, n1 );
`;
const RUST = 'vec3( .23, .105, .045 )';
// Ground, roads and leaves come first: they need nothing of the steel's dirt and streaks, and they fill the picture.
const SOLID = /* glsl */`
int kd = int( vKind.x + .5 ); float lit = vKind.y / 255., rough_ = .58, metal_ = .12; vec3 c = vTint * vTint, glow_ = vec3( 0. ), nW = normalize( wN );
if ( kd == 13 ) {                                           // asphalt of the roads: grain, wheel tracks, patches, oil
    
#ifdef LITE
    vec2 two = texture2D( NZ, wP.xz * .7 ).gb; float grain = two.x, fine = two.y; vec2 old = texture2D( NZ, wP.xz * .025 + .7 ).rb;
#else
    float grain = texture2D( NZ, wP.xz * .31 ).g, fine = texture2D( NZ, wP.xz * 1.3 + .5 ).g; vec2 old = vec2( texture2D( NZ, wP.xz * .009 ).r, texture2D( NZ, wP.xz * .06 + .7 ).b );
#endif
    float wear = old.x; c *= .80 + .24 * grain + .22 * ( fine - .5 ); c *= .84 + .32 * wear; c *= 1. - .10 * smoothstep( .6, .75, old.y ); rough_ = .93; metal_ = 0.; lampK = .9;
}
else if ( kd == 14 ) { float a = texture2D( NZ, wP.xz * .031 ).r, b = texture2D( NZ, wP.xz * .19 ).b, d = texture2D( NZ, wP.xz * .9 ).g; c *= .70 + .30 * a + .26 * b + .34 * ( d - .5 ); c *= mix( vec3( 1. ), vec3( 1.12, 1.02, .80 ), smoothstep( .45, .62, a ) * .5 ); lampK = .13; rough_ = .97; metal_ = 0.; }
else if ( kd == 15 ) { float a = texture2D( NZ, wP.xz * .8 ).g, b = texture2D( NZ, wP.xz * .13 ).r; c *= .52 + .55 * a + .22 * b; c = mix( c, vec3( .115, .15, .06 ), smoothstep( .50, .62, b ) * .75 ); lampK = .22; rough_ = .98; metal_ = 0.; }
else if ( kd == 16 ) { float a = leaves( wP ); c *= .42 + .95 * a; lampK = .22; rough_ = .95; metal_ = 0.; }
else {
${ SURFACE.replace('vec3 nW = normalize( wN ), aN', 'vec3 aN') }if ( kd == 5 || kd == 4 ) {                                      // the hull; plates and letters
    float board = 0.;
    if ( kd == 4 ) { vec3 s = texture2D( SG, vSheet ).rgb; if ( lit > .5 ) c = mix( c, vec3( .84, .81, .74 ), smoothstep( .3, .7, s.r ) ); else { c = s; board = 1.; } }
    if ( board < .5 ) {
        c *= 1. - .20 * seam( gu.x, 7.2, .12 ) - .16 * seam( gu.y, 2.4, .10 ); c *= 1. + .05 * seam( gu.x + .16, 7.2, .16 ); c *= .90 + .22 * texture2D( NZ, floor( gu / vec2( 7.2, 2.4 ) ) * .137 ).r;
        float run_ = smoothstep( .54, .70, n2 ) * upright; c = mix( c, ${RUST}, run_ * .30 * smoothstep( .40, .66, n1 ) ); c = mix( c, vec3( .20, .085, .035 ), chip * .22 );
        float tide = exp( -abs( wP.y - 1.0 ) * 1.1 ); c = mix( c, vec3( .10, .11, .075 ), tide * ( .35 + .5 * n3 ) ); c = mix( c, vec3( .5, .52, .52 ), .10 * smoothstep( .55, .75, texture2D( NZ, gu * vec2( .02, .5 ) ).r ) ); rough_ = .46 + .2 * dirt;
    } else c *= 1. - .25 * dirt;
}
else if ( kd == 12 ) {                                           // paving of the yard
#ifdef LITE
    vec3 big = texture2D( NZ, wP.xz * .021 + .4 ).rgb; float wear = big.b, grain = nq_.g, wet = smoothstep( .625, .675, big.r ), oil = smoothstep( .66, .74, nq_.b );
#else
    float wear = texture2D( NZ, wP.xz * .012 ).r, grain = texture2D( NZ, wP.xz * .22 ).g, wet = smoothstep( .625, .675, texture2D( NZ, wP.xz * .021 + .4 ).r ), oil = smoothstep( .66, .74, texture2D( NZ, wP.xz * .083 + .7 ).b );
#endif
    float fine = texture2D( NZ, wP.xz * .9 + .5 ).g; c *= vec3( 1.95, 1.83, 1.70 ) * ( .40 + .62 * grain + .55 * ( fine - .5 ) );
    c *= 1. - .30 * dirt; c *= .72 + .6 * wear; float ty = smoothstep( .55, .75, texture2D( NZ, vec2( wP.x * .006, wP.z * .75 ) ).r ); c *= 1. - .24 * ty; c *= 1. - .5 * max( seam( wP.x, 5., .05 ), seam( wP.z, 5., .05 ) );
    float slab = texture2D( NZ, floor( wP.xz / 5. ) * .173 + .05 ).r; c *= .86 + .28 * slab; c *= 1. - .35 * oil;
    c *= 1. - .45 * wet; rough_ = mix( .92, .07, wet ); metal_ = 0.;
}
else if ( kd == 1 ) { metal_ = 0.; rough_ = .9; c *= .74 + .5 * n1; c *= 1. - .18 * dirt; c *= 1. - .28 * smoothstep( .52, .72, n2 ) * upright; c *= 1. - .3 * seam( gu.x, 6., .05 ); float foot = upright * smoothstep( 1.6, .2, wP.y ) * step( wP.y, 2.9 ); c = mix( c, vec3( .055, .062, .042 ), foot * .8 ); }
else if ( kd == 2 ) { rough_ = .06; metal_ = .4; glow_ = uNight * lit * vec3( 1.7, .86, .30 ) * ( .65 + .5 * n1 ); }
else if ( kd == 3 ) { rough_ = .4; glow_ = c * ( c.g < .3 * c.r ? .5 : .12 ) * ( 1. - uNight ) + c * 1.9 * uNight; }
else if ( kd == 6 ) { float t = fract( gu.x * 4. ), a = min( 1., .12 / max( fwidth( gu.x ), 1e-4 ) ); c *= mix( .92, .74 + .34 * smoothstep( .05, .35, t ) * ( 1. - smoothstep( .85, 1., t ) ), a ); c *= 1. - .3 * dirt; c = mix( c, ${RUST}, streak * .22 ); }
else if ( kd == 7 ) { rough_ = .93; metal_ = 0.; c *= .8 + .5 * n3; }
else if ( kd == 8 ) { c *= 1. - .16 * dirt; c = mix( c, ${RUST}, streak * .13 + chip * .10 ); rough_ = .5; }
else if ( kd == 9 ) { rough_ = .5; metal_ = .4; c *= .8 + .4 * n3; }
else if ( kd == 11 ) { rough_ = .95; metal_ = 0.; c *= .7 + .6 * texture2D( NZ, gu * vec2( .5, 4. ) ).b; }
else { c *= 1. - .36 * dirt; c = mix( c, ${RUST}, streak * .30 ); c = mix( c, vec3( .19, .08, .035 ), chip * .44 ); rough_ = .52 + .2 * dirt; }
}
diffuseColor.rgb = c;
`;
const DECAL = SURFACE + 'float rough_ = .8, metal_ = 0.; vec3 glow_ = vec3( 0. ); diffuseColor.rgb = vTint * vTint * ( 1. - .25 * dirt ); diffuseColor.a = .92 * smoothstep( .72, .50, n3 * .6 + n1 * .4 );';
const WIRE = SURFACE + /* glsl */`float rough_ = .5, metal_ = .4; vec3 glow_ = vec3( 0. ); diffuseColor.rgb = vec3( .36, .39, .41 );
vec2 q = vec2( gu.x + gu.y, gu.x - gu.y ) / .085, e = abs( fract( q ) - .5 ), a = max( fwidth( q ), vec2( 1e-4 ) ); vec2 l = 1. - smoothstep( vec2( .03 ), .03 + a, .5 - e ); diffuseColor.a = mix( max( l.x, l.y ), .17, smoothstep( .35, 1.0, max( a.x, a.y ) ) ) * .9;`;
const BOXES = `#ifdef LITE
vec3 nW = normalize( wN ), aN = abs( nW ), nq_ = texture2D( NZ, ( aN.y > .6 ? wP.xz : aN.x > aN.z ? wP.zy : wP.xy ) * vec2( .5, .07 ) + .3 ).rgb; float dirt = smoothstep( .40, .70, nq_.g * .4 + nq_.b * .6 ), streak = smoothstep( .56, .74, nq_.r ) * ( 1. - aN.y ), chip = 0.;
#else
${ SURFACE }#endif
` + 'float rough_ = .62, metal_ = .15; vec3 glow_ = vec3( 0. ); diffuseColor.rgb *= 1. - .30 * dirt; diffuseColor.rgb = mix( diffuseColor.rgb, ' + RUST + ', streak * .20 + chip * .25 );';

export function createMaterials(T, { low = false, sharp = 4, normals = !low } = {}) {
    const shared = { NZ: { value: null }, LT: { value: null }, SG: { value: null }, LQ: { value: new T.Vector4(...PAINT_AT) }, uNight: { value: 0 } };
    const make = (key, opts, surface, { pars = '', vpars = '', vert = '' } = {}) => {
        const m = low ? new T.MeshLambertMaterial(opts) : new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, envMapIntensity: 0.75, ...opts }); m.name = 'W2 north ' + key;
        m.onBeforeCompile = s => {
            Object.assign(s.uniforms, shared); const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('north material: ' + a); s[k] = s[k].replace(a, b); };
            put('vertexShader', '#include <common>', '#include <common>\nvarying vec3 wP; varying vec3 wN;\n' + vpars); put('vertexShader', '#include <uv_vertex>', '#include <uv_vertex>\n' + vert);
            put('vertexShader', '#include <fog_vertex>', '#include <fog_vertex>\nvec4 wq = vec4( transformed, 1. ); vec3 nq = normal;\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq; nq = mat3( instanceMatrix ) * nq;\n#endif\nwP = ( modelMatrix * wq ).xyz; wN = mat3( modelMatrix ) * nq;');
            put('fragmentShader', '#include <common>', '#include <common>\n' + (low ? '#define LITE\n' : '') + HEAD + pars); put('fragmentShader', '#include <color_fragment>', '#include <color_fragment>\n' + surface);
            if (!low) { put('fragmentShader', '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rough_;'); put('fragmentShader', '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = metal_;'); }
            // Phones: the edge of a shadow from four points of its map instead of seventeen.
            if (low) put('fragmentShader', '#include <shadowmap_pars_fragment>', T.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', '#if 1\n\tvec2 one = 1. / shadowMapSize, st = shadowCoord.xy * shadowMapSize - .5, in_ = fract( st ), at_ = ( floor( st ) + .5 ) * one; shadow = mix( mix( texture2DCompare( shadowMap, at_, shadowCoord.z ), texture2DCompare( shadowMap, at_ + vec2( one.x, 0. ), shadowCoord.z ), in_.x ), mix( texture2DCompare( shadowMap, at_ + vec2( 0., one.y ), shadowCoord.z ), texture2DCompare( shadowMap, at_ + one, shadowCoord.z ), in_.x ), in_.y );\n#elif defined( SHADOWMAP_TYPE_PCF )'));
            // More of the game's sky light on the shaded sides, as in the reference sheet; Lambert (LOW) also gets none from the environment map.
            put('fragmentShader', '#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nirradiance *= ' + (low ? '1.9' : '1.5') + ';');
            put('fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow_; if ( uNight > .01 ) totalEmissiveRadiance += uNight * diffuseColor.rgb * lampLight( nW );');
        }; m.customProgramCacheKey = () => 'north ' + key + (low ? ' low' : ''); return m;
    };
    const vpars = 'attribute vec4 tint, kind; attribute vec2 sheet; varying vec3 vTint; varying vec2 vSheet; flat varying vec4 vKind;', pars = 'varying vec3 vTint; varying vec2 vSheet; flat varying vec4 vKind; uniform sampler2D SG;\n', vert = 'vTint = tint.rgb; vSheet = sheet; vKind = kind;';
    const M = { shared,
        solid: make('solid', {}, SOLID, { pars, vpars, vert }),
        // Trees: where one looks along the skin of the crown it is ragged.
        leaf: make('leaf', {}, SOLID + 'if ( kd == 16 ) { float e = abs( dot( nW, normalize( cameraPosition - wP ) ) ), q = leaves( wP * 2.3 ); if ( e < .55 * smoothstep( .36, .62, q ) ) discard; }', { pars, vpars, vert }),
        over: make('over', { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -5 }, SOLID, { pars, vpars, vert }),      // laid over the older roads
        lines: make('lines', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -11, polygonOffsetUnits: -8 }, DECAL, { pars, vpars, vert }),
        marks: make('marks', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, DECAL, { pars, vpars, vert }),
        wire: make('wire', { transparent: true, depthWrite: false, side: T.DoubleSide }, WIRE),
        box: make('box', { map: new T.Texture(), normalMap: normals ? new T.Texture() : null }, BOXES, { vpars: 'attribute float livery;', vert: 'vMapUv.y = ( livery + vMapUv.y ) / 8.;' }),
        // Halos: round points in front of the lamps, only at night.
        halo: new T.ShaderMaterial({ name: 'W2 north halo', transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNight: shared.uNight, uScale: { value: 400 } },
            vertexShader: 'attribute vec4 lamp; varying vec3 c; uniform float uScale, uNight; void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); float d = -p.z; p.xyz *= 1. - min( .8 / max( d, 1. ), .3 ); gl_Position = projectionMatrix * p; gl_PointSize = clamp( lamp.w * 3.4 * uScale / max( d, 1. ), 2., 180. ); c = lamp.rgb * uNight * min( 1., 900. / max( d, 1. ) ); }',
            fragmentShader: 'varying vec3 c; void main() { float r = length( gl_PointCoord - .5 ) * 2.; float a = max( 0., 1. - r ), q = a * a * a; gl_FragColor = vec4( c * ( .20 * a * a + .75 * q * q * q ), 1. );\n#include <colorspace_fragment>\n}' }) };
    if (M.box.normalMap) M.box.normalScale.set(0.9, 0.9);
    // Pictures arrive as bitmaps; on the GPU they need nothing of the page's memory.
    M.take = (name, image) => {
        const t = name === 'containers' ? M.box.map : name === 'relief' ? M.box.normalMap : new T.Texture(); if (!t) { image.close?.(); return null; }
        t.image = image; t.flipY = false; t.name = 'W2 north ' + name; if (name === 'containers' || name === 'signs') t.colorSpace = T.SRGBColorSpace; if (name === 'noise' || name === 'relief') t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = name === 'light' || name === 'noise' && sharp < 8 ? 1 : sharp;
        t.onUpdate = () => { image.close?.(); t.onUpdate = null; }; t.needsUpdate = true; const slot = { noise: 'NZ', light: 'LT', signs: 'SG' }[name]; if (slot) shared[slot].value = t; return t;
    };
    M.dispose = () => { for (const t of [M.box.map, M.box.normalMap, shared.NZ.value, shared.LT.value, shared.SG.value]) t?.dispose(); for (const k of ['solid', 'leaf', 'over', 'lines', 'marks', 'wire', 'box', 'halo']) M[k].dispose(); };
    return M;
}
