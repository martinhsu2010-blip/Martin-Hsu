// T-060: lights, garlands, fireworks and spray: points of light in one draw each, reckoned in the vertex shader from a clock, so that
// a frame costs nothing here. Also the figure in the middle of the central square.
import { TAU, NIGHT, FIREWORKS, WASH, LAKES, SPLASH, CASTLE, mix, ss, clamp } from './plan.js';
import { land } from './land.js';
import { KIND, hex } from './kit.js';
import { C, PAL } from './shapes.js';
import { star } from './houses.js';
import { bed, strip, oval, BLOOMS } from './things.js';
const { sin, cos, PI } = Math;
// The heart of the park: Twinkle, a small fox with a star, on a column in a ring of beds and fountain bowls. Its own figure.
export function heart(K, lod) {
    const n = lod === 2 ? 10 : 28, stone = hex(0xe6dcc8); K.pen(stone, KIND.WALL, 1); K.lathe(0, 0, [[5.6, -1], [5.6, 0.55], [5.2, 0.6], [5.2, 0.15]], n); K.pen(hex(0x3a9ab8), KIND.WATER, 4); K.disc(0, 0.42, 0, 5.2, n); K.pen(stone, KIND.WALL, 1); K.lathe(0, 0, [[2.3, 0], [2.3, 0.9], [1.7, 1.1], [1.5, 3.6], [2.2, 3.9], [2.2, 4.2], [0, 4.2]], n); K.pen(C.gold, KIND.METAL, 130); for (const y of [1.15, 3.5]) K.lathe(0, 0, [[1.62, y], [1.76, y + 0.1], [1.62, y + 0.2]], n);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8, b = a + TAU / 8 * 0.78, arc = r => Array.from({ length: 6 }, (_, k) => { const t = mix(a, b, k / 5); return [cos(t) * r, sin(t) * r]; }); strip(K, arc(7.0), arc(9.4), BLOOMS[[0, 1, 4, 3][i % 4]], lod, () => 0, 0.42); }
    const m = lod ? 8 : 16, fox = hex(0xd8a23a), pale = hex(0xf6e6b8); K.push(0, 4.2, 0, PI, 1.35); K.pen(fox, KIND.METAL, 100); for (const s of [-1, 1]) { K.tube([[s * 0.3, 0, 0.12], [s * 0.3, 0.7, 0.05], [s * 0.26, 1.2, 0]], 0.2, m); K.ball(s * 0.3, 0.14, 0.24, 0.24, m, 6, 0.6); } K.ball(0, 1.75, 0, 0.72, m, 9, 1.15); K.pen(pale, KIND.METAL, 100); K.ball(0, 1.7, 0.22, 0.58, m, 9, 1.1); K.pen(fox, KIND.METAL, 100); K.ball(0, 3.0, 0.05, 0.72, m, 9, 0.92); K.push(0, 2.88, 0.55); K.frame([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); K.lathe(0, 0, [[0.4, 0], [0.24, 0.34], [0.08, 0.62], [0, 0.66]], m); K.pop(); K.pop();
    for (const s of [-1, 1]) { K.push(s * 0.42, 3.45, 0, 0); K.frame([1, 0, 0], [s * 0.25, 1, 0], [0, 0, 1], [0, 0, 0]); K.lathe(0, 0, [[0.27, 0], [0.16, 0.5], [0, 0.86]], lod ? 5 : 9); K.pop(); K.pop(); K.pen(C.black, KIND.PAINT, 200); K.ball(s * 0.27, 3.1, 0.68, 0.09, 7, 5, 1.4); K.pen(fox, KIND.METAL, 100); } K.pen(C.black, KIND.PAINT, 180); K.ball(0, 2.92, 1.2, 0.09, 7, 5); K.pen(fox, KIND.METAL, 100); K.tube([[-0.6, 2.1, 0.1], [-1.0, 1.8, 0.35], [-0.95, 1.5, 0.6]], 0.17, m); K.tube([[0.6, 2.15, 0.1], [1.05, 2.7, 0.2], [1.25, 3.5, 0.25]], 0.17, m); K.tube([[0, 0.9, -0.5], [0, 0.8, -1.2], [0.1, 1.5, -1.7], [0.1, 2.4, -1.6]], t => 0.18 + 0.36 * sin(t * PI * 0.92), m); K.pen(hex(0xffe070), KIND.LIGHT, 170, 2); star(K, 1.3, 4.25, 0.25, 0.8, 0.2); K.pop(); K.bulb(-1.75, 9.9, -0.33, 1.9, 0xffd860, 2);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; K.bulb(cos(a) * 5.5, 0.7, sin(a) * 5.5, 0.2, i % 2 ? 0xffd890 : 0x9fdcff, 0); } for (let i = 0; i < 4; i++) K.bulb(cos(i * PI / 2) * 4, 0.8, sin(i * PI / 2) * 4, 0.9, 0xffe0b0, 9); void bed; void oval; void PAL;
}

const COMMON = `
attribute vec4 aColour; attribute float aBone;
uniform highp sampler2D uBones; uniform float uNight, uTime, uPixels, uHidden;
varying vec4 vColour; varying float vCore;
#include <common>
#include <fog_pars_vertex>
vec3 placed( vec3 p ) { if ( aBone < - 0.5 ) return p; int b = int( aBone + 0.5 ) * 3; vec4 q = vec4( p, 1.0 ), r0 = texelFetch( uBones, ivec2( b & 127, b >> 7 ), 0 ), r1 = texelFetch( uBones, ivec2( ( b + 1 ) & 127, ( b + 1 ) >> 7 ), 0 ), r2 = texelFetch( uBones, ivec2( ( b + 2 ) & 127, ( b + 2 ) >> 7 ), 0 ); return vec3( dot( r0, q ), dot( r1, q ), dot( r2, q ) ); }`;
// ---- bulbs: a small ball by day, a ball with a glow by night. Modes: 0 steady, 1 runs round, 2 breathes, 3 flickers, 4-7 shows, 8 lamp, 9 light of a room.
const GLOW_VERT = `${COMMON}
void main() {
    vec4 world = vec4( placed( position ), 1.0 ), mvPosition = viewMatrix * world; float mode = aColour.a, id = float( gl_VertexID ), on = 1.0, size = normal.x;
    if ( mode > 0.5 && mode < 1.5 ) on = 0.35 + 0.65 * step( 0.34, fract( id * 0.3333 - floor( uTime * 5.0 ) * 0.3333 ) ); else if ( mode > 1.5 && mode < 2.5 ) on = 0.72 + 0.28 * sin( uTime * 1.7 + id ); else if ( mode > 2.5 && mode < 3.5 ) on = 0.55 + 0.45 * sin( uTime * 9.0 + id ) * sin( uTime * 5.3 + id * 1.7 ); else if ( mode > 3.5 && mode < 6.5 ) on = 0.3 + 0.7 * smoothstep( - 0.2, 0.6, sin( uTime * 2.2 - id * 0.35 ) );
    bool room = mode > 7.5; float glow = room ? 3.4 : 2.7, dist = max( - mvPosition.z, 0.5 ), px = size * glow * uPixels / dist * mix( 0.42, 1.0, uNight ); vColour = vec4( aColour.rgb, on ); vCore = room && mode > 8.5 ? 0.0 : 1.0;
    if ( aBone > - 0.5 && abs( aBone - uHidden ) < 0.5 ) px = 0.0; // the car the player sits in: its lamps belong to the cockpit
    if ( uNight < 0.04 && ( mode > 7.5 || px < 1.6 ) ) px = 0.0; float least = 1.5; if ( px < least ) { vColour.a *= max( 0.0, px / least ); px = px > 0.12 ? least : 0.0; }
    gl_PointSize = min( px, 220.0 ); gl_Position = px > 0.0 ? projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - min( 0.4, size ) / dist ), 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
#include <fog_vertex>
}`;
const GLOW_FRAG = `
uniform float uNight; varying vec4 vColour; varying float vCore;
#include <common>
#include <fog_pars_fragment>
void main() {
    float r = length( gl_PointCoord - 0.5 ) * 2.0, edge = mix( 0.9, 0.30, uNight ), core = smoothstep( edge + 0.12, edge - 0.12, r ) * vCore, halo = pow( max( 0.0, 1.0 - r ), 2.6 ) * uNight; float a = core * mix( 0.85, 0.9, uNight ); if ( a + halo < 0.004 ) discard;
    vec3 c = vColour.rgb * ( core * mix( 0.55, 2.6, uNight ) + halo * ( vCore > 0.5 ? 0.75 : 0.42 ) ) * vColour.a;
    gl_FragColor = vec4( c, a * vColour.a );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#ifdef USE_FOG
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth * 0.3 ); gl_FragColor *= 1.0 - fogFactor;
#endif
}`;
// ---- the bulbs mirrored in still water: each at the place of the surface where the eye sees its image, as a trembling streak. uLakes: ellipse; its level.
const MIRROR_VERT = `${COMMON}
uniform vec4 uLakes[ 4 ]; uniform float uLevels[ 4 ];
void main() {
    vec3 p = placed( position ), at = p; float px = 0.0, mode = aColour.a, id = float( gl_VertexID ), d = distance( p.xz, cameraPosition.xz ); vColour = vec4( aColour.rgb, 1.0 ); vCore = id;
    if ( d < 230.0 ) for ( int n = 0; n < 4; n ++ ) { float a = cameraPosition.y - uLevels[ n ], b = p.y - uLevels[ n ]; if ( a < 0.1 || b < 0.05 || b > 45.0 ) continue; vec2 x = mix( cameraPosition.xz, p.xz, a / ( a + b ) ), e = ( x - uLakes[ n ].xy ) / uLakes[ n ].zw; if ( dot( e, e ) > 0.985 ) continue; at = vec3( x.x, uLevels[ n ] + 0.06, x.y ); px = normal.x * ( mode > 7.5 ? 5.5 : 5.0 ) * uPixels / max( length( vec2( d, a + b ) ), 1.0 ); break; }
    if ( mode > 8.5 ) px = 0.0; vColour.a = smoothstep( 230.0, 120.0, d ) * min( 1.0, px / 5.0 ) * ( mode > 7.5 ? 1.0 : 0.62 ); px = px < 1.2 ? 0.0 : clamp( px, 5.0, 150.0 ); vec4 mvPosition = viewMatrix * vec4( at, 1.0 ); gl_PointSize = px; gl_Position = px > 0.0 ? projectionMatrix * mvPosition : vec4( 2.0, 2.0, 2.0, 1.0 );
}`, MIRROR_FRAG = `
uniform float uNight, uTime; varying vec4 vColour; varying float vCore;
void main() {
    vec2 q = ( gl_PointCoord - 0.5 ) * 2.0; float s = q.y * 7.0 + vCore, bend = 0.16 * sin( s * 1.7 - uTime * 2.3 ) + 0.09 * sin( s * 3.9 + uTime * 3.1 ), x = ( q.x - bend * ( 0.4 + abs( q.y ) ) ) * 4.2, a = exp( - x * x ) * ( 1.0 - q.y * q.y ) * ( 0.55 + 0.45 * sin( s * 2.6 - uTime * 2.9 ) ); if ( a < 0.01 ) discard;
    gl_FragColor = vec4( vColour.rgb * a * vColour.a * uNight * 0.85, 0.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// ---- fireworks: a shell is SPARKS stars, each with a tail of points (position.z: how far back in it). Where and when each one goes up is worked out
// here (shellOf), so that the light on the park and the bang come from the very shell one sees. Waves of WAVE seconds: a fan of five over the towers,
// singles and pairs, a finish; between the last burst of a wave and the first of the next at most 3.4 s. Two sets of shells take turns.
export const SHELLS = 26, SPARKS = 150, WAVE = 12, RISE = 1.9, LIFE = 6.2;
const SET = SHELLS / 2, AT = [0, 0.25, 0.5, 0.25, 0, 2.3, 3.5, 4.1, 5.4, 6.6, 7.9, 8.2, 8.6], FAN = [[-100, 72, 0.62], [-54, 98, 0.36], [0, 124, 0.86], [54, 100, 0.95], [100, 74, 0.17]], HUES = [0.95, 0.86, 0.36, 0.62, 0.17, 0.5];
const dice = n => { const v = sin(n * 91.3458) * 47453.5453; return v - Math.floor(v); };
// The shell i of the wave w: seconds after the start, where it bursts over the place of FIREWORKS (metres), hue, kind, speed, how long it glows.
export function shellOf(w, i) { const s = w * 17.3 + i * 7.13, fan = i < 5 ? FAN[i] : null; return { at: w * WAVE + AT[i], x: fan ? fan[0] + 14 * (dice(s) - 0.5) : 210 * (dice(s) - 0.5), y: fan ? fan[1] + 12 * (dice(s + 1) - 0.5) : 72 + 62 * dice(s + 1), z: 70 * (dice(s + 2) - 0.3), hue: fan && w % 2 === 0 ? fan[2] : HUES[Math.floor(dice(s + 3) * 6)], kind: fan ? 0 : Math.floor(4 * dice(s + 4)), speed: (fan ? 58 : 48) + 26 * dice(s + 5), life: 2.6 + 1.2 * dice(s + 6) }; }
const FIRE_VERT = `
attribute vec4 aColour; uniform float uPixels; uniform vec3 uFrom; uniform vec4 uTop[ ${SHELLS} ], uShell[ ${SHELLS} ]; varying vec4 vColour;
#include <common>
void main() {
    int i = int( position.x + 0.5 ); float spark = position.y, tail = position.z, t = uTop[ i ].w, rise = ${RISE}; vec4 mvPosition; float px = 0.0; vColour = vec4( 0.0 );
    if ( t > 0.0 ) {
        vec3 top = uFrom + uTop[ i ].xyz, start = uFrom + vec3( uTop[ i ].x * 0.55, 0.0, 0.0 ), p; float k = uShell[ i ].x, kind = uShell[ i ].y; vec3 colour = 0.55 + 0.45 * cos( 6.2832 * ( k + vec3( 0.0, 0.33, 0.67 ) ) );
        if ( t < rise ) { float lag = spark * 0.012, q = clamp( ( t - lag ) / rise, 0.0, 1.0 ); p = mix( start, top, 1.0 - ( 1.0 - q ) * ( 1.0 - q ) ); if ( spark < 14.0 && tail < 0.5 ) { vColour = vec4( vec3( 1.0, 0.72, 0.38 ) * ( 1.0 - spark / 14.0 ), 1.0 ); px = 0.55; } }
        else {
            float e = max( 0.0, t - rise - tail * 0.10 * min( 1.0, ( t - rise ) * 1.4 ) ), life = uShell[ i ].w, z = 1.0 - 2.0 * ( spark + 0.5 ) / ${SPARKS}.0, a = spark * 2.39996, w = sqrt( 1.0 - z * z ); vec3 d = vec3( cos( a ) * w, z, sin( a ) * w ); if ( kind > 2.5 ) d = normalize( vec3( cos( a ), sin( a ), 0.0 ) + 0.03 * d ); else if ( kind > 1.5 ) d *= 0.55 + 0.45 * step( 0.5, fract( spark * 0.5 ) );
            float drag = 1.7; p = top + d * uShell[ i ].z * ( 1.0 - exp( - drag * e ) ) / drag - vec3( 0.0, 2.6 * e * e, 0.0 ); float f = clamp( 1.0 - e / life, 0.0, 1.0 ), tw = kind > 0.5 && kind < 1.5 ? 0.5 + 0.5 * sin( e * 40.0 + spark * 7.0 ) : 1.0; vec3 second = 0.55 + 0.45 * cos( 6.2832 * ( k + 0.4 + vec3( 0.0, 0.33, 0.67 ) ) );
            vColour = vec4( mix( mix( colour, second, step( 0.5, fract( spark * 0.5 ) ) * step( 1.5, kind ) ), vec3( 1.0, 0.95, 0.8 ), smoothstep( 0.35, 0.0, e ) ) * f * f * tw * 3.4 * exp( - tail * 0.62 ), 1.0 ); px = f > 0.0 ? 2.3 - 0.2 * tail : 0.0;
            if ( spark < 0.5 && tail < 0.5 && e < 0.5 ) { p = top; px = 70.0; vColour = vec4( mix( colour, vec3( 1.0 ), 0.4 ) * 0.5 * ( 1.0 - e * 2.0 ), 1.0 ); }
        }
        mvPosition = viewMatrix * vec4( p, 1.0 ); px *= uPixels / max( - mvPosition.z, 1.0 ); gl_PointSize = clamp( px, 1.6, 200.0 );
    }
    gl_Position = px > 0.0 ? projectionMatrix * mvPosition : vec4( 2.0, 2.0, 2.0, 1.0 );
}`;
const FIRE_FRAG = `
varying vec4 vColour;
void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0, a = max( 0.0, 1.0 - r ); gl_FragColor = vec4( vColour.rgb * ( a * a * 1.3 + smoothstep( 0.35, 0.1, r ) ), 0.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// ---- spray: drops on their way out of nozzles; lit by colours at night. position: nozzle; normal: speed; aColour: phase, life, size, kind
const SPRAY_VERT = `
attribute vec4 aColour; uniform float uTime, uPixels, uNight, uStage; uniform vec2 uPlunge; varying vec4 vColour;
#include <common>
#include <fog_pars_vertex>
void main() {
    float life = aColour.y, t = fract( uTime / life + aColour.x ) * life, kind = aColour.w, dance = 0.5 + 0.5 * sin( uTime * 0.26 ), beat = kind < 0.5 ? mix( 0.40, 0.42 + 0.58 * abs( sin( uTime * mix( 0.8, 1.6, dance ) + position.x * mix( 0.35, 0.09, dance ) + position.z * 0.2 ) ), uStage ) : kind < 1.5 ? mix( 0.45, 0.55 + 0.45 * sin( uTime * 0.52 ) * sin( uTime * 0.52 ), uStage ) : 1.0; vec3 v = normal * vec3( sqrt( beat ) ); float e = t * sqrt( beat ); vec3 p = position + normal * vec3( 1.0, 1.0, 1.0 ) * e * sqrt( beat ) - vec3( 0.0, 4.9 * e * e, 0.0 ); if ( kind > 1.5 ) p = position + normal * t + vec3( 0.0, - 2.2 * t * t, 0.0 ); void_( v );
    // Kind 3: the drops a log throws up as it plunges into the lake. uPlunge: when the first one does, seconds from one to the next; aColour.x: how long after it.
    if ( kind > 2.5 ) { t = mod( uTime - uPlunge.x, uPlunge.y ) - aColour.x; e = max( t, 0.0 ); p = position + normal * e - vec3( 0.0, 4.9 * e * e, 0.0 ); if ( t < 0.0 || t > life ) t = 0.0; }
    vec4 mvPosition = viewMatrix * vec4( p, 1.0 ); float px = aColour.z * ( 0.7 + 0.9 * t / life ) * uPixels / max( - mvPosition.z, 1.0 ); vec3 tint = 0.6 + 0.4 * cos( 6.2832 * ( uTime * 0.03 + position.x * 0.013 + vec3( 0.0, 0.33, 0.67 ) ) );
    vColour = vec4( mix( vec3( 0.86, 0.93, 0.97 ), kind > 1.5 ? vec3( 0.34, 0.38, 0.42 ) : mix( vec3( 0.30, 0.34, 0.38 ), tint * 1.05, uStage ), uNight ), ( kind > 2.5 ? 0.62 : kind > 1.5 ? 0.20 : 0.42 ) * smoothstep( 0.0, 0.05, t / life ) * smoothstep( 1.0, 0.72, t / life ) ); if ( p.y < position.y - 0.3 && ( kind < 1.5 || kind > 2.5 ) ) vColour.a = 0.0; if ( px < 1.3 ) { vColour.a *= px / 1.3; px = 1.3; } gl_PointSize = min( px, 60.0 ); gl_Position = vColour.a > 0.004 ? projectionMatrix * mvPosition : vec4( 2.0, 2.0, 2.0, 1.0 );
#include <fog_vertex>
}`.replace('void main', 'void void_( vec3 v ) {}\nvoid main'), SPRAY_FRAG = `
uniform float uNight; uniform vec3 uSky, uSunCol; varying vec4 vColour;
#include <common>
#include <fog_pars_fragment>
void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; float a = vColour.a * smoothstep( 1.0, 0.1, r ); if ( a < 0.004 ) discard; gl_FragColor = vec4( vColour.rgb * ( uSky * 1.1 + uSunCol * 0.55 + uNight * 0.55 ), a );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
// ---- searchlights behind the castle: six beams that sway, each a long quad turned to the eye. position: beam, side, along.
export const BEAMS = 6; const BEAM_VERT = `
uniform float uTime; uniform vec3 uFrom; varying vec2 vAt; varying vec3 vTint;
void main() {
    float i = position.x, k = i - ${(BEAMS - 1) / 2}, t = position.z; vec3 from = uFrom + vec3( k * 13.0, 0.0, - 58.0 + 5.0 * abs( k ) ), dir = normalize( vec3( k * 0.17 + 0.26 * sin( uTime * 0.31 + i * 1.9 ), 1.0, 0.10 + 0.16 * sin( uTime * 0.23 + i * 2.7 ) ) ), p = from + dir * t * 210.0, side = normalize( cross( dir, cameraPosition - p ) );
    vAt = vec2( position.y, t ); vTint = mod( i, 3.0 ) < 0.5 ? vec3( 0.62, 0.78, 1.0 ) : mod( i, 3.0 ) < 1.5 ? vec3( 1.0, 0.70, 0.86 ) : vec3( 1.0, 0.88, 0.62 ); gl_Position = projectionMatrix * viewMatrix * vec4( p + side * position.y * ( 0.7 + 9.0 * t ), 1.0 );
}`, BEAM_FRAG = `
uniform float uStage, uNight; varying vec2 vAt; varying vec3 vTint;
// At the rim of a triangle vAt may lie a hair outside of its range: never the root of less than 0.
void main() { float a = max( 0.0, 1.0 - abs( vAt.x ) ), f = max( 0.0, 1.0 - vAt.y ); gl_FragColor = vec4( vTint * a * a * f * sqrt( f ) * 0.26 * uStage * uNight, 0.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// Nozzles of the lake: a ring, a crown in the middle, arcs along the shore; the fall of the flume; the slides' ends.
export function nozzles(low, foot) {
    let seed = 1; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, N = [], l = LAKES[0], y = land.level.centreWater, drop = (p, v, life, size, kind, n) => { for (let i = 0; i < n; i++) { const j = 0.04 * Math.hypot(...v); N.push([...p, v[0] + (rnd() - 0.5) * j, v[1] + (rnd() - 0.5) * j * 0.7, v[2] + (rnd() - 0.5) * j, (i + rnd() * 0.6) / n, life, size, kind]); } }, m = low ? 0.4 : 1;
    const jet = (p, vy, a, vr, kind, n, size = 0.34) => drop(p, [cos(a) * vr, vy, sin(a) * vr], 2 * vy / 9.8, size, kind, Math.round(n * m)); jet([l.x, y, l.z], 21, 0, 0.2, 1, 150, 0.62); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; jet([l.x + cos(a) * 9, y, l.z + sin(a) * 6.5], 13, a + PI, 1.7, 0, 60, 0.42); } for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; jet([l.x + cos(a) * 32, y, l.z + sin(a) * 17], 8.4, a, -2.6, 0, 34, 0.32); }
    for (const [x, h, z, r, k] of foot) for (let i = 0; i < 120 * m * k; i++) { const a = rnd() * TAU, q = rnd() * r; N.push([x + cos(a) * q, h, z + sin(a) * q, cos(a) * 1.4, 2.2 + 2.6 * rnd(), sin(a) * 1.4, rnd(), 1.5, 0.75, 2]); }
    // The plunge: two wings of water that run along with the log for a second and sink again.
    for (let i = 0, n = Math.round(520 * m); i < n; i++) { const late = rnd() ** 1.4 * 1.15, s = i % 2 ? 1 : -1, up = (2.5 + 5.5 * rnd()) * (1 - 0.5 * late); N.push([WASH[0] - 4.5 + 15 * late, land.level.flumeWater, WASH[1] + s * (0.5 + 0.5 * rnd()), 3 + 5 * rnd(), up, s * (0.8 + 4.2 * rnd()) * (1 - 0.4 * late), late, 2 * up / 9.8 + 0.12, low ? 0.62 : 0.5, 3]); }
    return N;
}
// In three steps: lamps, fireworks, water.
export function* createShow(T, { shared, lights, low, foot, plunge = [0, 1e6] }) {
    const points = (n, data, name, order, vert, frag, extra, blend) => { const g = new T.BufferGeometry(); for (const [k, size, a] of data) g.setAttribute(k, new T.BufferAttribute(a, size)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); const m = new T.ShaderMaterial({ name: 'W2 park ' + name, uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog]), ...shared, ...extra }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: !!blend.fog, ...blend.how }), p = new T.Points(g, m); p.frustumCulled = false; p.matrixAutoUpdate = false; p.raycast = () => {}; p.renderOrder = order; p.name = 'W2 park ' + name; return p; };
    const over = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, n = lights.length / 9, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 4), B = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i * 9; P.set(lights.subarray(k, k + 3), i * 3); N[i * 3] = lights[k + 3]; A.set(lights.subarray(k + 4, k + 8), i * 4); B[i] = lights[k + 8]; }
    const glow = points(n, [['position', 3, P], ['normal', 3, N], ['aColour', 4, A], ['aBone', 1, B]], 'lights', 28, GLOW_VERT, GLOW_FRAG, {}, { fog: true, how: over });
    yield; const tail = low ? 3 : 7, all = SHELLS * SPARKS * tail, F = new Float32Array(all * 3); for (let i = 0; i < all; i++) { const j = Math.floor(i / tail); F[i * 3] = Math.floor(j / SPARKS); F[i * 3 + 1] = j % SPARKS; F[i * 3 + 2] = i % tail; } const uFrom = { value: new T.Vector3(FIREWORKS.x, land.level.centre, FIREWORKS.z) }, uTop = { value: Array.from({ length: SHELLS }, () => new T.Vector4(0, 0, 0, -1)) }, uShell = { value: Array.from({ length: SHELLS }, () => new T.Vector4()) }, fire = points(0, [['position', 3, F], ['aColour', 4, new Float32Array(all * 4)]], 'fireworks', 29, FIRE_VERT, FIRE_FRAG, { uFrom, uTop, uShell }, { fog: false, how: over }); fire.visible = false;
    // Rockets, stars and beams stay within 280 m of a point over the castle's garden: not drawn when one looks away.
    const sky = new T.Sphere(new T.Vector3(FIREWORKS.x, land.level.centre + 90, FIREWORKS.z), 280); fire.geometry.boundingSphere = sky; fire.frustumCulled = true;
    const lakes = [...LAKES, SPLASH], mirror = new T.Points(glow.geometry, new T.ShaderMaterial({ name: 'W2 park mirrored lights', uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog]), ...shared, uLakes: { value: lakes.map(l => new T.Vector4(l.x, l.z, l.rx, l.rz)) }, uLevels: { value: [...LAKES.map(l => land.level[l.id + 'Water']), land.level.splashWater] } }, vertexShader: MIRROR_VERT, fragmentShader: MIRROR_FRAG, transparent: true, depthWrite: false, ...over })); mirror.frustumCulled = false; mirror.matrixAutoUpdate = false; mirror.raycast = () => {}; mirror.renderOrder = 25; mirror.name = 'W2 park mirrored lights'; mirror.visible = false;
    const rays = low ? 4 : BEAMS, Q = new Float32Array(rays * 12), J = []; for (let i = 0; i < rays; i++) { const b = low ? i + 1 : i; Q.set([b, -1, 0, b, 1, 0, b, 1, 1, b, -1, 1], i * 12); J.push(...[0, 1, 2, 0, 2, 3].map(v => v + i * 4)); } const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(Q, 3)); bg.setIndex(J); bg.boundingSphere = sky;
    const beams = new T.Mesh(bg, new T.ShaderMaterial({ name: 'W2 park searchlights', uniforms: { ...shared, uFrom }, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, ...over })); beams.matrixAutoUpdate = false; beams.raycast = () => {}; beams.renderOrder = 26; beams.name = 'W2 park searchlights'; beams.visible = false; shared.uCastle.value.set(CASTLE.x, land.level.centre, CASTLE.z, CASTLE.hx);
    yield; const Z = nozzles(low, foot); yield; const sp = new Float32Array(Z.length * 3), sv = new Float32Array(Z.length * 3), sa = new Float32Array(Z.length * 4); Z.forEach((q, i) => { sp.set(q.slice(0, 3), i * 3); sv.set(q.slice(3, 6), i * 3); sa.set(q.slice(6, 10), i * 4); }); const spray = points(0, [['position', 3, sp], ['normal', 3, sv], ['aColour', 4, sa]], 'spray', 27, SPRAY_VERT, SPRAY_FRAG, { uPlunge: { value: new T.Vector2(...plunge) } }, { fog: true, how: {} });
    let began = -1, over_ = -1, was = -1, flash = 0; const slot = []; return { meshes: [glow, fire, spray, beams, mirror], materials: [glow.material, fire.material, spray.material, beams.material, mirror.material], glow, fire, spray, beams, mirror, lakes, count: n, bursts: [], launches: [], stats: { waves: 0, bursts: 0, sinceBurst: 0, longestPause: 0 },
        // hour of the game; clock in seconds. After the last launch the stars that are in the air burn out. bursts: places [x, y, z] of what went off since the last call.
        tick(hour, clock) {
            const on = hour >= NIGHT.from || hour < NIGHT.to, dt = clamp(clock - was, 0, 0.5), S = this.stats; if (clock < was) began = over_ = -1; was = clock; this.bursts.length = this.launches.length = 0; if (on && began < 0) { began = clock; over_ = -1; S.sinceBurst = 0; } if (!on && began >= 0 && over_ < 0) over_ = hour < NIGHT.to + 0.6 ? clock : clock - LIFE; if (over_ >= 0 && clock >= over_ + LIFE) began = over_ = -1;
            shared.uStage.value = clamp(shared.uStage.value + (on ? dt : -dt) / 2.5, 0, 1); beams.visible = shared.uStage.value > 0; fire.visible = began >= 0; flash *= Math.exp(-2.6 * dt); for (const b of shared.uBurst.value) b.w = b.w < 0.01 ? 0 : b.w * Math.exp(-0.75 * dt);
            if (began >= 0) { const t = clock - began, w = Math.floor(t / WAVE); S.waves = w + 1; S.sinceBurst += dt; for (let j = 0; j < SHELLS; j++) { const set = j < SET ? 0 : 1, wave = (w & 1) === set ? w : w - 1, i = j % SET, top = uTop.value[j]; if (wave < 0) { top.w = -1; continue; } let q = slot[j]; if (!q || q.wave !== wave || q.began !== began) { q = slot[j] = { ...shellOf(wave, i), wave, began, done: false }; top.set(q.x, q.y, q.z, -1); uShell.value[j].set(q.hue, q.kind, q.speed, q.life); }
                const age = t - q.at; top.w = age > LIFE || over_ >= 0 && began + q.at > over_ ? -1 : age; if (!q.gone && top.w >= 0) { q.gone = true; if (age < 0.5) this.launches.push([uFrom.value.x + q.x * 0.55, uFrom.value.y, uFrom.value.z, { seed: wave * 31 + i }]); } if (!q.done && top.w >= RISE) { q.done = true; if (age < RISE + 0.6) { this.bursts.push([uFrom.value.x + q.x, uFrom.value.y + q.y, uFrom.value.z + q.z, { seed: wave * 31 + i, kind: q.kind, size: clamp((q.speed - 48) / 36, 0, 1) }]); flash = Math.min(1, flash + 0.42); const o = S.bursts % 3; shared.uBurst.value[o].set(...this.bursts.at(-1).slice(0, 3), 1); shared.uBurstTone.value[o].set(...[0, 0.33, 0.67].map(v => 0.55 + 0.45 * Math.cos(TAU * (q.hue + v)))); S.bursts++; S.longestPause = Math.max(S.longestPause, S.sinceBurst); S.sinceBurst = 0; } } } }
            shared.uFlash.value = flash; return fire.visible;
        },
        // The logs of the flume run late by so many seconds, because somebody rode them.
        plunge(shift) { spray.material.uniforms.uPlunge.value.x = ((plunge[0] - shift) % plunge[1] + plunge[1]) % plunge[1]; },
        dispose() { for (const m of [glow, fire, spray, beams, mirror]) { m.geometry.dispose(); m.material.dispose(); } } };
}
void ss;
