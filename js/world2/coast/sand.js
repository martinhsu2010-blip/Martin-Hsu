// T-052: the look of the sand. Lit like the city beside it (../westcoast/material.js: its sun, sky, lamps at night, the game's
// shadow); its own: grain and wind ripples as slopes, footprints and tyre tracks, the band that the waves keep wet and the
// film of water that shines behind each of them.
import { WAVE } from './shore.js';

const f = v => { const s = String(+v.toFixed(5)); return /\./.test(s) ? s : s + '.0'; };
// The waves, the same formulas as in shore.js. seaward = metres from the still waterline, z along it, t seconds.
export const WAVES = /* glsl */`
float phaseOf( float seaward, float z, float t ) { float s = max( seaward, 0.0 ); return t / ${f(WAVE.T)} + 1.1 * ( 1.0 - exp( - s / 20.0 ) ) + s / 32.0 + 0.26 * sin( z * 0.021 ) + 0.13 * sin( z * 0.057 + 1.3 ); }
float sizeOf( float n, float z ) { return 0.72 + 0.28 * sin( n * 2.4 + z * 0.045 ) * sin( n * 1.7 - z * 0.019 + 0.8 ); }
// x: how far the water has run up, y: the farthest of this wave so far, z: that of the one before, w: the age of this wave 0..1
vec4 runUp( float z, float t ) { float p = phaseOf( 0.0, z, t ), n = floor( p ), q = p - n, a = ${f(WAVE.run)} * sizeOf( n, z ), up = a * sin( 3.14159265 * pow( q, 0.72 ) ); return vec4( up, q < 0.382 ? up : a, ${f(WAVE.run)} * sizeOf( n - 1.0, z ), q ); }`;
const SHADE = `#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>`;
export const VERT = `
attribute vec2 aShore;
uniform vec3 uSunDir, uSunCol, uSky, uGround;
varying vec3 vWorld, vNorm;
varying vec2 vShore;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vec4 worldPosition = modelMatrix * vec4( position, 1.0 ); vWorld = worldPosition.xyz; vNorm = normalize( normal ); vShore = aShore;
    vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition; vec3 transformedNormal = normalize( ( viewMatrix * vec4( normal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= 0.55;
#endif
}`;
export const SKY = /* glsl */`
vec3 skyAt( vec3 r ) { vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.62, r.y ) ); float s = max( dot( r, uSunDir ), 0.0 ); s *= s; s *= s; s *= s; c += uSunCol * 0.20 * s; s *= s; s *= s; s *= s; return c + uSunCol * 1.1 * s; }`;
export const FRAG = low => `
uniform vec3 uSunDir, uSunCol, uHorizon, uZenith, uSky, uGround;
uniform float uNight, uTime;
uniform sampler2D uGrain, uRipple, uPrint, uGlow;
uniform vec4 uGlowAt;
varying vec3 vWorld, vNorm;
varying vec2 vShore;
#include <common>
#include <fog_pars_fragment>
${SHADE}
${WAVES}
${SKY}
float soft( vec2 p ) { return textureLod( uRipple, p, 0.0 ).b; }      // smooth by itself: no mipmaps, no derivatives, so it may stand in a branch
void main() {
    vec2 p = vWorld.xz; float land = - vShore.x, dist = length( cameraPosition - vWorld ); vec3 V = ( cameraPosition - vWorld ) / max( dist, 0.01 );
    // Wet: what the last waves have reached; it dries behind them, a damp band stays.
    float broken = ( soft( p / 9.0 ) - 0.5 ) * 0.9 + ( soft( p / 2.3 ) - 0.5 ) * 0.35; vec4 run = vec4( - 20.0, - 20.0, - 20.0, 1.0 ); if ( land < ${f(WAVE.run + 3)} ) run = runUp( vWorld.z, uTime ); float l = land + broken * 0.6;
    float fresh = max( smoothstep( 0.25, -0.15, l - run.y ), smoothstep( 0.25, -0.15, l - run.z ) * ( 1.0 - 0.55 * run.w ) ), damp = smoothstep( 2.6, 0.2, l - ${f(WAVE.run)} + broken * 1.4 ), wet = max( fresh, 0.55 * damp );
    float film = smoothstep( 0.1, -0.3, l - run.y ) * smoothstep( 0.95, 0.35, run.w ) * step( -0.2, land );
    float dry = smoothstep( 5.0, 11.0, l );
    // Slopes: grain, ripples (strong and broad under water, low and in patches where it is dry), feet, tyres.
    float near = 1.0 - smoothstep( 14.0, 70.0, dist ), patches = smoothstep( 0.42, 0.68, soft( p / 31.0 + 0.3 ) );
    // What only shows close by, or only on the dry sand, is read only there.
    vec4 g = vec4( 0.5 ), feet = g, more = g; float tone = 0.5; if ( near > 0.0 ) { g = texture2D( uGrain, p / 1.13 ); tone = texture2D( uGrain, p / 0.41 ).b; feet = texture2D( uPrint, p / 7.0 );${low ? '' : ' more = texture2D( uPrint, vec2( p.y, - p.x ) / 9.1 + 0.37 );'} }
    vec4 r = texture2D( uRipple, p / 4.7 + 0.02 * vec2( broken ) ), r2 = texture2D( uRipple, vec2( p.y, p.x ) / 13.7 + 0.31 );
    float ripples = mix( smoothstep( 0.0, 1.2, - land ) * 0.9, 0.28 + 0.62 * patches, step( 0.0, land ) * dry ) * ( land > 0.0 ? dry : 1.0 );
    vec2 slope = ( g.rg - 0.5 ) * ( 0.85 - 0.6 * wet ) * near + ( ( r.rg - 0.5 ) * 0.62 * ripples + ( r2.gr - 0.5 ) * 0.34 * dry ) * mix( 0.42, 1.0, smoothstep( 0.10, 0.62, uSunDir.y ) );      // a low sun draws them long enough
    float trod = smoothstep( 0.36, 0.60, soft( p / 47.0 + 0.7 ) + 0.10 * dry ) * smoothstep( 0.7, 1.8, land - run.x ) * ( 1.0 - 0.5 * fresh ) * ( 1.0 - 0.65 * smoothstep( 24.0, 60.0, land ) ); float hole = 0.0;
    slope += ( feet.rg - 0.5 ) * 2.1 * trod * near; hole = ( feet.b - 0.5 ) * trod;
${low ? '' : `    float crowd = trod * smoothstep( 0.45, 0.7, soft( p / 23.0 ) ); slope += ( more.rg - 0.5 ) * 1.9 * crowd * near; hole = max( hole, ( more.b - 0.5 ) * crowd );`}
    // The lifeguards' car drives along the berm, up and down.
    for ( int i = 0; i < 2; i ++ ) { float k = float( i ), o = land - ( 17.4 + 4.2 * k + 1.7 * sin( vWorld.z / ( 31.0 + 9.0 * k ) + k * 2.0 ) ), e = abs( abs( o ) - 0.78 ), in_ = smoothstep( 0.17, 0.12, e ) * dry; if ( in_ > 0.0 ) { in_ *= smoothstep( 0.30, 0.44, soft( p / 19.0 + k ) ); float side = ( abs( o ) - 0.78 ) * sign( o ), tread = sin( ( vWorld.z + 0.55 * abs( side ) * 2.0 ) * 48.0 ); slope += vec2( smoothstep( 0.08, 0.15, e ) * sign( side ) * 0.6, tread * 0.42 * near ) * in_; hole = max( hole, 0.24 * in_ ); } }
    slope *= mix( 1.0, 0.35, fresh ); slope *= mix( 0.62, 1.0, smoothstep( 0.10, 0.60, uSunDir.y ) ); vec3 N = normalize( vNorm + vec3( - slope.x, 0.0, - slope.y ) );
    // Light: as in the city.
    vec3 amb = mix( uGround, uSky, 0.5 * N.y + 0.5 ) + uSunCol * vec3( 0.105, 0.100, 0.094 ) * ( 0.3 + 0.7 * max( uSunDir.y, 0.0 ) ) * ( 1.0 - 0.6 * abs( N.y ) ); float sun = dot( N, uSunDir ), shade = 1.0; vec3 light = amb * ( 1.0 - 0.55 * max( hole, 0.0 ) );
    if ( sun > 0.0 ) { shade = getShadowMask(); light += uSunCol * sun * shade; }
    if ( uNight > 0.02 ) { vec4 lamp = texture2D( uGlow, ( p - uGlowAt.xy ) * uGlowAt.zw ); light += uNight * ( vec3( 0.012, 0.016, 0.026 ) + lamp.rgb * lamp.rgb * 1.9 ); }
    // Colour: pale and warm when dry, grey-brown when wet; heavy dark grains lie in the troughs.
    float broad = soft( p / 61.0 ) * 0.6 + soft( p / 17.0 + 0.4 ) * 0.4; vec3 c = mix( vec3( 0.60, 0.455, 0.29 ), vec3( 0.71, 0.565, 0.385 ), broad ); c *= 0.86 + 0.28 * mix( 0.5, tone, near ); c *= 1.0 - 0.10 * ( 1.0 - r.a ) * ripples; c *= 1.0 - 0.12 * smoothstep( 0.62, 0.9, g.a ) * near;
    if ( l < ${f(WAVE.run + 3.6)} ) { float wrack = smoothstep( 0.5, 0.0, abs( l - ${f(WAVE.run + 1.1)} - 0.9 * sin( vWorld.z * 0.13 ) - 0.5 * broken ) ) * smoothstep( 0.45, 0.7, soft( p * vec2( 1.3, 0.35 ) ) ); c = mix( c, vec3( 0.20, 0.155, 0.10 ), 0.45 * wrack ); }
    c *= mix( vec3( 1.0 ), vec3( 0.40, 0.385, 0.38 ), wet );
    vec3 o = c * light;
    // The film mirrors the sky; wet sand a little.
    if ( fresh + film > 0.0 ) { float g1 = 1.0 - max( dot( normalize( mix( N, vNorm, 0.75 ) ), V ), 0.0 ), g5 = g1 * g1; g5 *= g5 * g1; vec3 R = reflect( - V, normalize( mix( N, vNorm, 0.6 + 0.35 * film ) ) ); R.y = abs( R.y );
    o = mix( o, skyAt( R ) * ( 0.75 + 0.25 * shade ), ( 0.05 + 0.80 * g5 ) * ( 0.30 * fresh + 0.62 * film ) ); }
    vec3 H = normalize( uSunDir + V ); float glint = step( 0.985, g.a ) * pow( max( dot( normalize( N + ( g.rgb - 0.5 ) * 1.4 ), H ), 0.0 ), 60.0 ) * ( 1.0 - smoothstep( 6.0, 22.0, dist ) ); o += uSunCol * glint * shade * 0.8;
    gl_FragColor = vec4( o, 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

export const texture = (T, data, aniso = 1) => { const n = Math.sqrt(data.length / 4), t = new T.DataTexture(data, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
// The uniforms that the city's light gives, shared, so that they are set once a frame.
export const shared = (T, S) => { const u = T.UniformsUtils.merge([T.UniformsLib.fog, T.UniformsLib.lights]); for (const k of ['uSunDir', 'uSunCol', 'uSky', 'uGround', 'uHorizon', 'uZenith', 'uNight', 'uGlow', 'uGlowAt']) u[k] = S[k]; return u; };
// A net is drawn fine for so many metres (`reach`) before and behind the eye and coarse beyond, from one buffer in three ranges: `detail(far, z)`
// chooses them, by blocks of rows in which the fine and the coarse net both end; blocks out of the picture at either end are left out.
export function banded(T, mesh, data, zs, reach) {
    const g = mesh.geometry, { near, far, rows, step } = data, BLOCK = 28, N = Math.ceil((rows - 1) / BLOCK), across = data.pos.length / 3 / rows, balls = Array.from({ length: N }, (_, i) => { const b = new T.Box3(), p = new T.Vector3(); for (let j = i * BLOCK; j <= Math.min(rows - 1, i * BLOCK + BLOCK); j++) for (const k of [0, across - 1]) b.expandByPoint(p.fromArray(data.pos, (j * across + k) * 3)); const s = b.getBoundingSphere(new T.Sphere()); s.radius += 8; return s; }), strips = step.map(d => Math.ceil((rows - 1) / d)), size = [near / strips[0], far / strips[1]], row = z => { let i = 0; while (i < rows - 1 && zs[i] < z) i++; return i; };
    const wings = [0, 1].map(() => { const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere; const m = new T.Mesh(h, mesh.material); m.name = mesh.name + ' far'; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; m.matrixAutoUpdate = false; m.raycast = () => {}; m.visible = false; mesh.add(m); return m; });
    let was = null, at = 0, from = -1, to = -1, near0 = 0, near1 = 0; const draw = (g, m, i, j, k) => { const s = r => r >= rows - 1 ? strips[k] : r / step[k]; m.visible = j > i; if (j > i) g.setDrawRange((k ? near : 0) + s(i) * size[k], (s(j) - s(i)) * size[k]); };
    mesh.detail = (wide, z, frustum) => {
        let v0 = 0, v1 = N; if (frustum && !wide) { while (v0 < N && !frustum.intersectsSphere(balls[v0])) v0++; while (v1 > v0 && !frustum.intersectsSphere(balls[v1 - 1])) v1--; }
        if (wide === was && (wide || Math.abs(z - at) < 4 && v0 === from && v1 === to)) return; if (wide !== was || Math.abs(z - at) >= 4) { at = z; near0 = Math.floor(row(z - reach) / BLOCK) * BLOCK, near1 = Math.min(rows - 1, Math.ceil(row(z + reach) / BLOCK) * BLOCK); } was = wide; from = v0; to = v1; if (wide) { mesh.visible = true; g.setDrawRange(near, far); wings[0].visible = wings[1].visible = false; return; }
        const p = v0 * BLOCK, q = Math.min(rows - 1, v1 * BLOCK), a = Math.max(near0, p), b = Math.min(near1, q); g.setDrawRange(0, 0); mesh.visible = q > p; if (b > a) draw(g, mesh, a, b, 0); draw(wings[0].geometry, wings[0], p, Math.min(q, near0), 1); draw(wings[1].geometry, wings[1], Math.max(p, near1), q, 1);
    }; mesh.detail(true, 0); return mesh;
}
export function createSand(T, data, S, pictures, time, low, zs) {
    const g = new T.BufferGeometry(), free = a => { a.onUpload(function () { this.array = null; }); return a; }; g.boundingSphere = null;
    g.setAttribute('position', new T.BufferAttribute(data.pos, 3)); g.computeBoundingSphere(); free(g.attributes.position); g.setAttribute('normal', free(new T.BufferAttribute(data.nor, 4, true))); g.setAttribute('aShore', free(new T.BufferAttribute(data.at, 2))); g.setIndex(free(new T.BufferAttribute(data.index, 1))); g.setDrawRange(0, data.near);
    const u = Object.assign(shared(T, S), { uTime: time, uGrain: { value: pictures.grain }, uRipple: { value: pictures.ripple }, uPrint: { value: pictures.print } }), m = new T.ShaderMaterial({ name: 'W2 coast sand', uniforms: u, vertexShader: VERT, fragmentShader: FRAG(low), fog: true, lights: true });
    const mesh = new T.Mesh(g, m); mesh.name = 'W2 coast sand'; mesh.receiveShadow = true; mesh.renderOrder = -5.5; mesh.matrixAutoUpdate = false; mesh.raycast = () => {}; return banded(T, mesh, data, zs, low ? 40 : 100);
}
