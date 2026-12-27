// T-046: the materials of the port. One for everything solid (what a face is made of comes with the vertex: KIND in geo.js),
// one for containers (instances), one for painted lines, one for the wire of the fence, one for the halos of the lamps. They
// take the sun, the sky, the fog and the shadows of the game; at night a small map of the lamps' light is added.
import { PAINT_AT } from './plan.js';
import { HIGH } from './brush.js';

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

// Trees: the place of a corner in the form of this tree; the lumps of a pine are flat, those of a cypress tall.
const FORM = { pars: 'attribute vec3 form1, form2, form3; attribute float form;\n', at: 'transformed = form < .5 ? transformed : form < 1.5 ? form1 : form < 2.5 ? form2 : form3;', normal: 'objectNormal = normalize( objectNormal * vec3( 1., form < .5 ? 1. : form < 1.5 ? 2. : form < 2.5 ? .55 : 1.05, 1. ) );' };
// Tall grass. blade: number, row (0 ground, 3 tip), side, a random number; at: place and dryness; mark: kind, size, turn, rank. The
// higher the rank, the farther from the eye a tuft still stands; it grows in over the last metres. Blades turn their broad side to the eye
// and are never thinner than a pixel or so. uBrush: reach, end of the fine form, blades of the coarse form, metres a pixel covers at 1 m.
const BRUSH = {
    pars: `attribute vec4 at, mark; uniform vec4 uBrush; uniform float uTime; varying vec3 vTint; varying vec3 vFrond;
float grown( float d ) { float lim = uBrush.x * ( .30 + .70 * mark.w / 255. ); return 1. - smoothstep( lim * .78, lim, d ); }
vec3 ground( float dry ) { return mix( vec3( .17, .31, .085 ), vec3( .37, .355, .135 ), dry ); }\n`,
    grass: `float d_ = distance( at.xyz, cameraPosition ), g_ = grown( d_ ), h_ = ( ${HIGH[0]} + ${HIGH[1]} * mark.y / 255. ), k_ = mark.x, t_ = blade.y / 3., r1 = fract( blade.w * 7.31 + mark.z * .0173 ), r2 = fract( blade.w * 13.7 + mark.z * .0671 ), r3 = fract( r1 * 9.7 + r2 * 3.1 );
bool fern = k_ > 2.5, head = !fern && k_ > .5 && mod( blade.x, k_ > 1.5 ? 2. : 3. ) < .5; if ( head ) t_ = blade.y < .5 ? 0. : blade.y < 1.5 ? ( k_ > 1.5 ? .90 : .74 ) : blade.y < 2.5 ? ( k_ > 1.5 ? .955 : .87 ) : 1.; else t_ = blade.y < .5 ? 0. : blade.y < 1.5 ? .42 : blade.y < 2.5 ? .76 : 1.;
if ( blade.x > uBrush.z - .5 ) g_ *= 1. - smoothstep( uBrush.y * .72, uBrush.y, d_ );
g_ *= smoothstep( .7, 1.7, distance( at.xyz + vec3( 0., .6, 0. ), cameraPosition ) );      // none against the lens
float az = 6.2832 * ( blade.w + mark.z / 256. ), lean = fern ? .85 : head ? .10 + .16 * r1 : .16 + .52 * r1, tall = h_ * g_ * ( fern ? .62 : head ? .92 + .22 * r2 : .62 + .38 * r2 ); vec2 out_ = vec2( cos( az ), sin( az ) );
float sway = ( sin( uTime * 1.5 + at.x * .31 + at.z * .23 ) + .45 * sin( uTime * 3.7 + at.x * .9 + r1 * 6. ) ) * .055 * t_ * t_;
vec3 p_ = vec3( out_ * ( ( fern ? .05 : .04 + .24 * r3 ) + lean * tall * t_ * t_ ) + vec2( .8, .6 ) * sway * tall, tall * t_ * ( 1. - .28 * lean * t_ ) ).xzy;
vec2 eye_ = normalize( cameraPosition.xz - at.xz - p_.xz + 1e-4 ), across = vec2( - out_.y, out_.x ), flat_ = vec2( eye_.y, - eye_.x ); if ( dot( across, flat_ ) < 0. ) across = - across; across = normalize( mix( across, flat_, fern ? .35 : .62 ) );
float w_ = fern ? .085 * ( blade.y < .5 ? .25 : blade.y < 1.5 ? 1. : .72 ) : head && blade.y > .5 ? ( blade.y < 1.5 ? .006 : k_ > 1.5 ? .034 : .017 ) : head ? .008 : .020 * ( 1. - .55 * t_ );
if ( ! fern ) w_ = max( w_, uBrush.w * d_ * ( head && blade.y > 1.5 && k_ > 1.5 ? 1.3 : .75 ) ); w_ *= min( 1., g_ * 1.6 ); transformed = at.xyz + p_ + vec3( across.x, 0., across.y ) * w_ * blade.z;
vec3 low_ = ground( at.w ), top_ = mix( low_ * vec3( 1.10, 1.14, .95 ), vec3( .46, .40, .17 ), .20 * r2 + .30 * at.w ); if ( fern ) { low_ = vec3( .06, .13, .035 ); top_ = vec3( .13, .27, .07 ) * ( .8 + .5 * r1 ); }
vTint = mix( low_ * mix( .42, .85, smoothstep( 8., 45., d_ ) ), top_, t_ ); if ( head && blade.y > 1.5 ) { float c_ = fract( mark.z * .173 ); vTint = k_ < 1.5 ? vec3( .56, .44, .22 ) : c_ < .34 ? vec3( .80, .78, .70 ) : c_ < .62 ? vec3( .78, .52, .05 ) : c_ < .82 ? vec3( .62, .10, .07 ) : vec3( .36, .24, .62 ); }
vTint *= .86 + .26 * fract( mark.z * .0371 ); vFrond = vec3( blade.z, t_, fern ? 1. : 0. );`,
    shrub: `float d_ = distance( at.xyz, cameraPosition ), s_ = ( .75 + 1.1 * mark.y / 255. ) * grown( d_ ), a_ = mark.z * .02454, c_ = cos( a_ ), q_ = sin( a_ ); vec3 p_ = position * s_ * vec3( 1., .8 + .4 * fract( mark.z * .137 ), 1. ); transformed = at.xyz + vec3( c_ * p_.x + q_ * p_.z, p_.y, c_ * p_.z - q_ * p_.x );
vTint = tint.rgb * ( .84 + .30 * fract( mark.z * .0713 ) ) * vec3( 1. + .25 * at.w, 1., .9 ) * ( .72 + .28 * smoothstep( 0., .5, position.y ) );`,
    turn: 'float a0_ = mark.z * .02454; objectNormal = vec3( cos( a0_ ) * normal.x + sin( a0_ ) * normal.z, normal.y, cos( a0_ ) * normal.z - sin( a0_ ) * normal.x );'
};
// Trees on a phone: only what leaves and wood need, with two looks into the noise instead of five.
const LEAVES = `vec3 nW = normalize( wN ), glow_ = vec3( 0. ), c = vTint * vTint; if ( vKind.x > 15.5 ) { vec3 a_ = texture2D( NZ, wP.xy * .47 + wP.z * .31 ).rgb, b_ = texture2D( NZ, wP.zy * 1.15 + wP.x * vec2( .83, .41 ) ).rgb; c *= .42 + .55 * a_.b + .40 * b_.r;
c *= .74 + .26 * smoothstep( -.7, .5, nW.y );      // no shadows of others on them: darker below instead
if ( abs( dot( nW, normalize( cameraPosition - wP ) ) ) < .55 * smoothstep( .36, .62, b_.b ) ) discard; } lampK = .22; diffuseColor.rgb = c;`;
const GRASS = `if ( vFrond.z > .5 && abs( vFrond.x ) > .30 + .62 * abs( fract( vFrond.y * 11. - abs( vFrond.x ) * .6 ) * 2. - 1. ) ) discard;
float rough_ = .95, metal_ = 0.; vec3 glow_ = vec3( 0. ), nW = vec3( 0., 1., 0. ); lampK = .24; diffuseColor.rgb = vTint;`;

export function createMaterials(T, { low = false, sharp = 4, normals = !low } = {}) {
    const shared = { NZ: { value: null }, LT: { value: null }, SG: { value: null }, LQ: { value: new T.Vector4(...PAINT_AT) }, uNight: { value: 0 }, uTime: { value: 0 }, uBrush: { value: new T.Vector4(60, 20, 4, 0.002) } };
    const make = (key, opts, surface, { pars = '', vpars = '', vert = '', shape = '', normal = '', flat = false } = {}) => {
        const m = low ? new T.MeshLambertMaterial(opts) : new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, envMapIntensity: 0.75, ...opts }); m.name = 'W2 north ' + key;
        m.onBeforeCompile = s => {
            Object.assign(s.uniforms, shared); const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('north material: ' + a); s[k] = s[k].replace(a, b); };
            put('vertexShader', '#include <common>', '#include <common>\nvarying vec3 wP; varying vec3 wN;\n' + vpars); put('vertexShader', '#include <uv_vertex>', '#include <uv_vertex>\n' + vert);
            put('vertexShader', '#include <fog_vertex>', '#include <fog_vertex>\nvec4 wq = vec4( transformed, 1. ); vec3 nq = objectNormal;\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq; nq = mat3( instanceMatrix ) * nq;\n#endif\nwP = ( modelMatrix * wq ).xyz; wN = mat3( modelMatrix ) * nq;');
            if (shape) put('vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\n' + shape); if (normal) put('vertexShader', '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + normal);
            if (flat) put('fragmentShader', '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );');      // both sides of a blade take the light of the ground they stand on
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
        leaf: make('leaf', {}, low ? LEAVES : SOLID + 'if ( kd == 16 ) { float e = abs( dot( nW, normalize( cameraPosition - wP ) ) ), q = leaves( wP * 2.3 ); if ( e < .55 * smoothstep( .36, .62, q ) ) discard; }', { pars, vpars: vpars + FORM.pars, vert, shape: FORM.at, normal: FORM.normal }),
        grass: make('grass', { side: T.DoubleSide }, GRASS, { pars: 'varying vec3 vTint; varying vec3 vFrond;\n', vpars: 'attribute vec4 blade;' + BRUSH.pars, shape: BRUSH.grass, normal: 'objectNormal = vec3( 0., 1., 0. );', flat: true }),
        shrub: make('shrub', {}, 'float rough_ = .95, metal_ = 0.; vec3 glow_ = vec3( 0. ), nW = normalize( wN ), c = vTint * vTint * ( .42 + .95 * leaves( wP * 1.6 ) ); lampK = .22; { float e = abs( dot( nW, normalize( cameraPosition - wP ) ) ), q = leaves( wP * 3.1 ); if ( e < .6 * smoothstep( .36, .62, q ) ) discard; } diffuseColor.rgb = c;', { pars: 'varying vec3 vTint;\n', vpars: 'attribute vec4 tint;' + BRUSH.pars, shape: BRUSH.shrub, normal: BRUSH.turn }),
        over: make('over', { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -5 }, SOLID, { pars, vpars, vert }),      // laid over the older roads
        lines: make('lines', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -11, polygonOffsetUnits: -8 }, DECAL, { pars, vpars, vert }),
        marks: make('marks', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, DECAL, { pars, vpars, vert }),
        wire: make('wire', { transparent: true, depthWrite: false, side: T.DoubleSide }, WIRE),
        box: make('box', { map: new T.Texture(), normalMap: normals ? new T.Texture() : null }, BOXES, { vpars: 'attribute float livery;', vert: 'vMapUv.y = ( livery + vMapUv.y ) / 8.;' }),
        // Halos: round points in front of the lamps, only at night.
        halo: new T.ShaderMaterial({ name: 'W2 north halo', transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNight: shared.uNight, uScale: { value: 400 } },
            vertexShader: 'attribute vec4 lamp; varying vec3 c; uniform float uScale, uNight; void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); float d = -p.z; p.xyz *= 1. - min( .8 / max( d, 1. ), .3 ); gl_Position = projectionMatrix * p; gl_PointSize = clamp( lamp.w * 3.4 * uScale / max( d, 1. ), 2., 180. ); c = lamp.rgb * uNight * min( 1., 900. / max( d, 1. ) ); }',
            fragmentShader: 'varying vec3 c; void main() { float r = length( gl_PointCoord - .5 ) * 2.; float a = max( 0., 1. - r ), q = a * a * a; gl_FragColor = vec4( c * ( .20 * a * a + .75 * q * q * q ), 1. );\n#include <colorspace_fragment>\n}' }) };
    // The shadow of a tree has its form.
    M.shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); M.shade.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FORM.pars).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FORM.at); }; M.shade.customProgramCacheKey = () => 'north shade';
    if (M.box.normalMap) M.box.normalScale.set(0.9, 0.9);
    // Pictures arrive as bitmaps; on the GPU they need nothing of the page's memory.
    M.take = (name, image) => {
        const t = name === 'containers' ? M.box.map : name === 'relief' ? M.box.normalMap : new T.Texture(); if (!t) { image.close?.(); return null; }
        t.image = image; t.flipY = false; t.name = 'W2 north ' + name; if (name === 'containers' || name === 'signs') t.colorSpace = T.SRGBColorSpace; if (name === 'noise' || name === 'relief') t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = name === 'light' || name === 'noise' && sharp < 8 ? 1 : sharp;
        t.onUpdate = () => { image.close?.(); t.onUpdate = null; }; t.needsUpdate = true; const slot = { noise: 'NZ', light: 'LT', signs: 'SG' }[name]; if (slot) shared[slot].value = t; return t;
    };
    M.dispose = () => { for (const t of [M.box.map, M.box.normalMap, shared.NZ.value, shared.LT.value, shared.SG.value]) t?.dispose(); for (const k of ['solid', 'leaf', 'over', 'lines', 'marks', 'wire', 'box', 'halo', 'grass', 'shrub', 'shade']) M[k].dispose(); };
    return M;
}
