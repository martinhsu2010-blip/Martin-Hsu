// T-052: the sea before the beach. A sheet of its own from where the waves run up to 300 m out (its near columns are those of the
// sand, so that the film of water lies on it), with waves that rise, break and run up; and the same colours in the old, endless
// sheet (../water.js), which leaves this piece out and fades back to its own look a kilometre away. Nothing here is asked by
// anybody who swims or drives: for them the water stays as it was, flat and at the same height.
import { WAVES, banded } from './sand.js';
import { SEA } from './golden.js';

const f = v => { const s = String(+v.toFixed(5)); return /\./.test(s) ? s : s + '.0'; };
// Height of the swell over the still level: h, and how much of a crest it is. calm: 0 at the borders of the sheet.
export const SWELL = /* glsl */`
vec2 swell( float seaward, float z, float t ) {
    float p = phaseOf( seaward, z, t ), q = fract( p ), a = sizeOf( floor( p + 0.5 ), z ), near = smoothstep( 60.0, 8.0, seaward ), k = 1.0 - pow( 1.0 - q, mix( 1.0, 0.62, near ) );
    float crest = pow( 0.5 + 0.5 * cos( 6.2831853 * k ), mix( 1.4, 4.0, near ) ), high = 0.10 + 0.24 * smoothstep( 140.0, 45.0, seaward ) + 0.34 * smoothstep( 45.0, 17.0, seaward ); high *= mix( 0.22, 1.0, smoothstep( 1.0, 14.0, seaward ) );
    return vec2( high * a * ( crest - mix( 0.42, 0.20, near ) ), crest );
}`;
export const LOOK = low => /* glsl */`
vec3 hills( vec2 p, float s, float d, float t ) { return texture2D( uWaves, p / s + t * vec2( cos( d ), sin( d ) ) / s ).rga - vec3( 0.5, 0.5, 0.5 ); }
// The colour of the sea at p: xyz, and how much it hides what lies under it.
vec4 coastSea( vec2 p, float y, float depth, float far, float lift, float crest, vec2 tilt, vec3 lamp ) {
    vec3 toEye = cameraPosition - vec3( p.x, y, p.y ); float dist = length( toEye ); vec3 V = toEye / max( dist, 0.01 );
    float calm = 1.0 / ( 1.0 + dist * 0.004 ), wide = smoothstep( 30.0, 260.0, dist );
    vec3 a = hills( p, 23.0, 2.6, uTime * 1.9 ), b = hills( p.yx, 9.3, 1.9, uTime * 1.25 ); vec2 sl = a.xy * 0.42 + b.yx * 0.40;
${low ? '' : '    vec3 c = hills( p + 3.7, 3.1, 3.4, uTime * 0.75 ), e = hills( p * vec2( 1.0, 0.7 ), 71.0, 2.9, uTime * 2.6 ); sl += c.xy * 0.42 * ( 1.0 - wide ) + e.xy * 0.45;'}
    sl *= mix( 0.35, 1.0, smoothstep( 0.05, 1.2, depth ) ) * ( 0.35 + 0.65 * calm ); vec3 N = normalize( vec3( - sl.x - tilt.x, 1.0, - sl.y - tilt.y ) );
    float NV = max( dot( N, V ), 0.03 ), g = 1.0 - NV, fres = 0.02 + 0.98 * g * g * g * g * g / ( 1.0 + 2.2 * wide );
    // Light that comes back out of the water: turquoise over the sand, then green-blue, then deep.
    vec3 light = uSky * 0.75 + uSunCol * ( 0.12 + 0.62 * max( uSunDir.y, 0.0 ) ), deep = mix( vec3( 0.095, 0.50, 0.475 ), vec3( 0.018, 0.235, 0.32 ), 1.0 - exp( - depth * 0.42 ) ); deep = mix( deep, vec3( 0.006, 0.070, 0.155 ), 1.0 - exp( - ( max( depth - 2.0, 0.0 ) * 0.22 + far * 0.008 ) ) );
    vec3 col = deep * light * ( 0.90 + 0.5 * a.z + 0.35 * b.z ); col += vec3( 0.05, 0.36, 0.32 ) * light * max( crest - 0.25, 0.0 ) * smoothstep( 0.05, 0.4, lift ) * 0.75;      // the sun shines through a crest
    vec3 R = reflect( - V, N ); R.y = abs( R.y ); vec3 sky = mix( uHorizon, uZenith, 1.0 - pow( 1.0 - clamp( R.y + 0.10 * wide, 0.0, 1.0 ), 3.0 ) ); sky *= mix( vec3( 1.0 ), vec3( 0.58, 0.80, 1.06 ), 1.0 - smoothstep( 0.08, 0.5, uSunDir.y ) );      // under a low sun the water stays bluer than the glow over it
    float seen = clamp( fres, 0.0, 0.80 ); col = mix( col, sky * 0.92, seen ) + lamp * ( 0.10 + 0.6 * fres );
    vec3 H = normalize( uSunDir + V ); float NH = max( dot( N, H ), 0.0 ), sharp = mix( 420.0, 60.0, wide ), glit = pow( NH, sharp ) * mix( 5.0, 0.75, wide ) + pow( NH, 24.0 ) * 0.05; col += uSunCol * glit * smoothstep( -0.02, 0.08, uSunDir.y ) * ( 0.25 + 0.75 * smoothstep( 0.02, 0.5, depth ) );
    return vec4( col, clamp( max( 1.0 - exp( - depth * 1.45 ), seen ), 0.0, 1.0 ) );
}`;
export const HEAD = `uniform vec3 uSunCol, uSky, uHorizon, uZenith; uniform float uNight; uniform sampler2D uWaves;`;
export const VERT = `
attribute vec2 aShore;
uniform float uTime;
varying vec3 vWorldPos;
varying float vDepth, vSeaward, vBed, vEdge;
#include <common>
#include <fog_pars_vertex>
${WAVES}
${SWELL}
void main() {
    // position.y is the sand; the water is put over it here.
    float s = aShore.x, z = position.z, bed = position.y, t = uTime, edge = smoothstep( ${f(SEA.z0 ?? 0)}, ${f((SEA.z0 ?? 0) + 34)}, z ) * smoothstep( ${f(SEA.z1 ?? 1)}, ${f((SEA.z1 ?? 1) - 34)}, z ) * smoothstep( ${f(SEA.x1)}, ${f(SEA.x1 - 90)}, position.x );
    float land = - s, up = runUp( z, t ).x * edge, y = swell( s, z, t ).x * edge;
    float film = bed + 0.02 + 0.11 * smoothstep( 0.0, 2.2, up - land ); if ( land > 0.0 ) y = land < up + 1.4 ? film - 0.10 * smoothstep( up, up + 1.4, land ) : bed - 0.3; else y = max( y, min( film, mix( film, y, smoothstep( 0.0, 3.0, s ) ) ) );
    vec4 wp = modelMatrix * vec4( position.x, y, z, 1.0 ); vWorldPos = wp.xyz; vDepth = max( - bed, 0.0 ); vSeaward = s; vBed = bed; vEdge = edge;
    vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
export const MAIN = `
void main() {
    vec3 toEye = cameraPosition - vWorldPos; float t = uTime, s = vSeaward, land = - s, z = vWorldPos.z, dist = length( toEye ); vec2 p = vWorldPos.xz;
    vec2 q = p / 6.3 + vec2( - t * 0.035, 0.012 * t ); vec4 l1 = texture2D( uWaves, q ), l2 = texture2D( uWaves, p.yx / 2.9 + vec2( 0.02 * t, t * 0.05 ) ); float wob = ( l1.a - 0.5 ) * 1.5 + ( l2.a - 0.5 ) * 0.5;
    vec4 run = runUp( z, t ); float front = run.x * vEdge - land + wob * 0.55; if ( land > -0.6 && front < 0.0 ) discard;
    float depth = max( vWorldPos.y - vBed, 0.0 );
    vec2 w0 = swell( s + wob * 0.8, z, t ), w1 = swell( s + wob * 0.8 + 0.5, z, t ), w2 = swell( s, z + 0.8, t ); vec2 tilt = vec2( ( w1.x - w0.x ) / 0.5, 0.0 ) * vEdge * smoothstep( -1.0, 2.0, s );
    vec4 lamp = vec4( 0.0 ); if ( uNight > 0.02 ) { vec2 lg = ( p + vec2( - 9.0, 0.0 ) - uGlowAt.xy ) * uGlowAt.zw, room = smoothstep( 0.5, 0.485, abs( lg - 0.5 ) ); lamp = texture2D( uGlow, lg ); lamp.rgb *= lamp.rgb * uNight * room.x * room.y; }
    vec4 c = coastSea( p, vWorldPos.y, depth, max( s - 55.0, 0.0 ), w0.x, w0.y * vEdge, tilt, lamp.rgb );
    // Foam. The breaker: a white front that tumbles from 19 m in, its lace torn apart behind it; then the edge of the run-up.
    float phase = phaseOf( s + wob * 1.1, z, t ), age = fract( phase ), n = floor( phase ), size = sizeOf( n, z ), breaks = smoothstep( 24.0 * size + 3.0, 10.0 * size + 3.0, s ), lace = l1.b * 0.75 + l2.b * 0.55;
    float ahead = fract( phase + 0.055 ), roll = breaks * smoothstep( 0.0, 0.03, ahead ) * smoothstep( 0.17, 0.05, ahead ) * smoothstep( -3.0, 1.5, s );
    float foam = roll * ( 0.75 + 0.6 * lace ); foam = max( foam, breaks * smoothstep( 0.95 - 0.75 * exp( - age * 3.2 ), 1.25 - 0.55 * exp( - age * 3.2 ), lace + 0.22 ) * smoothstep( 1.0, 0.75, age ) );
    foam = max( foam, smoothstep( 0.72, 0.95, w0.y ) * smoothstep( 46.0, 22.0, s ) * smoothstep( 0.45, 0.95, lace ) * 0.6 );
    float rim = smoothstep( 0.0, 0.08, front ) * smoothstep( 0.55 + 0.35 * size, 0.10, front ) * ( 0.55 + 0.45 * smoothstep( 0.9, 0.3, run.w ) ), swash = smoothstep( 3.4, -1.0, s );
    foam = max( foam, swash * max( rim * ( 0.55 + 0.7 * lace ), smoothstep( 0.50 + 0.55 * run.w, 0.95 + 0.4 * run.w, lace + 0.30 * exp( - front * 0.8 ) ) * 0.85 ) ); foam *= vEdge;
    vec3 white = vec3( 0.90, 0.93, 0.94 ) * ( uSky * 0.95 + uSunCol * ( 0.10 + 0.72 * max( uSunDir.y, 0.0 ) ) ) + lamp.rgb * 0.8; white *= ( 0.80 + 0.35 * l2.a + 0.12 * l1.b ) * ( 1.0 - 0.32 * uNight ); c.rgb = mix( c.rgb, white, clamp( foam, 0.0, 0.96 ) ); c.a = max( c.a, clamp( foam * 1.1, 0.0, 0.97 ) );
    c.a = max( c.a, 0.16 * smoothstep( 0.0, 0.2, front ) );
    vec4 old = vec4( 0.0 ); if ( vEdge < 0.999 ) { oldSea(); old = gl_FragColor; c = mix( old, c, max( vEdge, look( p ) ) ); }
    gl_FragColor = c;
`;
const CUT = `
void main() {
    vec2 p = vWorldPos.xz; if ( uCoast > 0.5 && p.x > ${f(SEA.x0)} && p.x < ${f(SEA.x1)} && p.y > uEnds.x && p.y < uEnds.y ) discard;
    oldSea(); float k = uCoast * look( p ); if ( k > 0.003 ) { vec4 lamp = vec4( 0.0 ); gl_FragColor = mix( gl_FragColor, coastSea( p, 0.0, max( vDepth, 0.0 ), clamp( ( p.x - 2090.0 ) * 1.0, 0.0, 400.0 ), 0.0, 0.0, vec2( 0.0 ), lamp.rgb ), k ); }
`;
// Where the new colours hold: all round the beach, fading out over the open sea and before the river and the harbour in the south.
const WHERE = `float look( vec2 p ) { vec2 d = vec2( max( abs( p.x - 2160.0 ) - 260.0, 0.0 ), max( abs( p.y - 1200.0 ) - 420.0, 0.0 ) ); return smoothstep( 900.0, 60.0, length( d ) ); }`;
export const TAIL = '#include <tonemapping_fragment>';

// The old sheet of water stays when the city goes: its material is changed once, and what it was is kept here.
const JOINED = new WeakMap();
let blank = null;
// ocean (./ocean.js, ?shores=1): the endless sheet and the colour that this one fades into are its affair, all round the island.
export function createSea(T, data, S, pictures, water, ends, low, zrows, ocean = null) {
    if (ocean) return ocean.golden(data, S, pictures, zrows);
    const old = water.meshes.sea.material, known = JOINED.get(old), text = known ? known.text : old.fragmentShader, cut = text.lastIndexOf(TAIL), start = text.indexOf('void main() {'); if (cut < 0 || start < 0) throw Error('coast: the shader of the sea has changed');
    const tail = text.slice(cut), pars = text.slice(0, start), body = text.slice(start, cut).replace('void main() {', 'void oldSea() {') + '}\n', uni = known ? known.uni : { ...old.uniforms };
    for (const k of ['uSunCol', 'uSky', 'uHorizon', 'uZenith', 'uNight', 'uGlow', 'uGlowAt']) uni[k] = S[k]; uni.uWaves = { value: pictures.sea }; uni.uCoast = { value: 0 }; uni.uEnds = { value: new T.Vector2(...ends) };
    const g = new T.BufferGeometry(), free = a => { a.onUpload(function () { this.array = null; }); return a; }; g.setAttribute('position', new T.BufferAttribute(data.pos, 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 2; free(g.attributes.position); g.setAttribute('aShore', free(new T.BufferAttribute(data.at, 2))); g.setIndex(free(new T.BufferAttribute(data.index, 1))); g.setDrawRange(0, data.near);
    const zs = VERT.replace(`smoothstep( 0.0, 34.0, z )`, `smoothstep( ${f(ends[0])}, ${f(ends[0] + 34)}, z )`).replace(`smoothstep( 1.0, -33.0, z )`, `smoothstep( ${f(ends[1])}, ${f(ends[1] - 34)}, z )`);
    const u = { ...uni }; const m = new T.ShaderMaterial({ name: 'W2 coast sea', uniforms: u, vertexShader: zs, fragmentShader: pars.replace('varying float vDepth;', 'varying float vDepth, vSeaward, vBed, vEdge; uniform sampler2D uGlow; uniform vec4 uGlowAt;') + HEAD + WAVES + SWELL + WHERE + LOOK(low) + body + MAIN + tail, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const mesh = new T.Mesh(g, m); mesh.name = 'W2 coast sea'; mesh.matrixAutoUpdate = false; mesh.raycast = () => {}; mesh.renderOrder = 0; banded(T, mesh, data, zrows, low ? 40 : 100);
    // The old sheet gets its second look once; `on` switches it (0: exactly as it was).
    const mine = pars + 'uniform float uCoast; uniform vec2 uEnds;' + HEAD + WHERE + LOOK(true) + body + CUT + tail; blank ||= new T.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    mesh.twin = new T.Mesh(g, new T.ShaderMaterial({ uniforms: uni, vertexShader: old.vertexShader, fragmentShader: mine, transparent: old.transparent, depthWrite: old.depthWrite, side: old.side, fog: old.fog, lights: old.lights })); mesh.twin.visible = false; mesh.join = on => { if (on && !JOINED.has(old)) { JOINED.set(old, { text, uni }); old.uniforms = uni; old.fragmentShader = mine; old.needsUpdate = true; } uni.uCoast.value = on ? 1 : 0; if (!on) uni.uWaves = uni.uGlow = { value: blank }; }; return mesh;
}
