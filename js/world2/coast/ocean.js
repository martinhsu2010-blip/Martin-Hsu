// T-052 stage 2: one sea round the island, only with ?shores=1. The endless sheet (../water.js) takes the colours of the sea before
// Golden Shore everywhere outside rivers and canals, with foam where waves reach a shore or rocks; it knows from a chart (made once
// in the worker) how far the shore is, how deep the water, how much it breaks and the place along the shore. The sheets with moving
// waves before the beaches (shores.js) and before Golden Shore lie on it and end in exactly this colour, so that no edge shows.
import { WAVES, FRAG as SAND, VERT as SAND_VERT, banded, shared } from './sand.js';
import { SWELL, LOOK, HEAD, VERT as SEA_VERT, MAIN, TAIL } from './sea.js';
import { SEA } from './golden.js';
import { GOLDEN } from './strands.js';
import { GRID } from '../grid.js';

const f = v => { const s = String(+v.toFixed(5)); return /\./.test(s) ? s : s + '.0'; }, swap = (s, a, b, all = false) => { if (!s.includes(a)) throw Error('coast: a shader has changed: ' + a.slice(0, 60)); return all ? s.replaceAll(a, b) : s.replace(a, b); };
export const HELD = 8;      // so many sheets of waves at once leave the endless sheet out
const CHART = `uniform sampler2D uChart; uniform highp sampler2D uAlong; uniform vec4 uChartAt;
float alongAt( vec2 p ) { vec2 q = ( p - uChartAt.xy ) * uChartAt.zw * vec2( textureSize( uAlong, 0 ) ) - 0.5, u = fract( q ); ivec2 i = clamp( ivec2( floor( q ) ), ivec2( 0 ), textureSize( uAlong, 0 ) - 2 ); vec4 a = vec4( texelFetch( uAlong, i, 0 ).r, texelFetch( uAlong, i + ivec2( 1, 0 ), 0 ).r, texelFetch( uAlong, i + ivec2( 0, 1 ), 0 ).r, texelFetch( uAlong, i + 1, 0 ).r );
    float b = max( max( a.x, a.y ), max( a.z, a.w ) ); if ( b - min( min( a.x, a.y ), min( a.z, a.w ) ) > 60.0 ) return u.x < 0.5 ? ( u.y < 0.5 ? a.x : a.z ) : ( u.y < 0.5 ? a.y : a.w ); return mix( mix( a.x, a.y, u.x ), mix( a.z, a.w, u.x ), u.y ); }`;
// The sea without waves of its own: colour by depth and distance, foam that comes and goes with the same waves as on the beaches.
const FAR = low => `
vec4 farSea( vec2 p, vec4 m, vec3 lamp ) {
    float s = m.x, depth = m.z, t = uTime; vec4 c = coastSea( p, 0.0, depth, clamp( s - 55.0, 0.0, 400.0 ), 0.0, 0.0, vec2( 0.0 ), lamp );
    if ( s < 40.0 && s > -14.0 && m.y > 0.01 && depth < 9.0 ) {
        float z = alongAt( p ), S = max( s, depth * 1.6 ); vec4 l1 = texture2D( uWaves, p / 6.3 + vec2( - t * 0.035, 0.012 * t ) ), l2 = texture2D( uWaves, p.yx / 2.9 + vec2( 0.02 * t, t * 0.05 ) ); float wob = ( l1.a - 0.5 ) * 1.5 + ( l2.a - 0.5 ) * 0.5, lace = l1.b * 0.75 + l2.b * 0.55;
        float phase = phaseOf( S + wob * 1.1, z, t ), age = fract( phase ), size = sizeOf( floor( phase ), z ), breaks = smoothstep( 24.0 * size + 3.0, 10.0 * size + 3.0, S ) * smoothstep( 8.5, 5.0, depth ), ahead = fract( phase + 0.055 ), roll = breaks * smoothstep( 0.0, 0.03, ahead ) * smoothstep( 0.17, 0.05, ahead );
        float foam = roll * ( 0.75 + 0.6 * lace ); foam = max( foam, breaks * smoothstep( 0.95 - 0.75 * exp( - age * 3.2 ), 1.25 - 0.55 * exp( - age * 3.2 ), lace + 0.22 ) * smoothstep( 1.0, 0.75, age ) );
        foam = max( foam, smoothstep( 1.1, 0.1, depth + 0.5 * ( wob - 0.4 ) - 0.35 * sin( 6.2831853 * age ) ) * smoothstep( 0.25, 0.9, lace ) ) * m.y * smoothstep( -14.0, -8.0, s );
        vec3 white = vec3( 0.90, 0.93, 0.94 ) * ( uSky * 0.95 + uSunCol * ( 0.10 + 0.72 * max( uSunDir.y, 0.0 ) ) ) * ( 0.80 + 0.35 * l2.a + 0.12 * l1.b ) * ( 1.0 - 0.32 * uNight ); c.rgb = mix( c.rgb, white, clamp( foam, 0.0, 0.96 ) ); c.a = max( c.a, clamp( foam * 1.1, 0.0, 0.97 ) );
    }
    return c;
}`;
const CUT = `
uniform vec4 uHeld[${HELD}]; uniform vec4 uGolden;
void main() {
    vec2 p = vWorldPos.xz; if ( p.x > uGolden.x && p.x < uGolden.y && p.y > uGolden.z && p.y < uGolden.w ) discard;
    vec4 m = texture2D( uChart, ( p - uChartAt.xy ) * uChartAt.zw ); if ( m.x < 160.0 && m.x > -20.0 && uHeld[ 0 ].z > 0.0 ) { float a = alongAt( p ); for ( int i = 0; i < ${HELD}; i ++ ) if ( a > uHeld[ i ].x && a < uHeld[ i ].y && m.x < uHeld[ i ].z ) discard; }
    float k = smoothstep( -18.0, -5.0, m.x ); if ( k < 0.999 ) oldSea(); if ( k > 0.003 ) { vec4 c = farSea( p, m, vec3( 0.0 ) ); gl_FragColor = k > 0.999 ? c : mix( gl_FragColor, c, k ); }
`;
const VARY = 'varying float vDepth, vSeaward, vBed, vEdge, vMix; varying vec3 vDir; uniform sampler2D uGlow; uniform vec4 uGlowAt;';
// The sheets of the beaches: the shaders of Golden Shore, turned so that `along` and the direction to the sea come with the net.
const seaVert = (() => { let s = SEA_VERT; const a = s.indexOf('edge = smoothstep('), b = s.indexOf(';', a); s = s.slice(0, a) + 'edge = aShore.y * aDir.w' + s.slice(b); s = swap(s, 'attribute vec2 aShore;', 'attribute vec2 aShore; attribute vec4 aDir;'); s = swap(s, 'z = position.z', 'z = aDir.x'); s = swap(s, 'vec4( position.x, y, z, 1.0 )', 'vec4( position.x, y, position.z, 1.0 )'); s = swap(s, 'varying float vDepth, vSeaward, vBed, vEdge;', 'varying float vDepth, vSeaward, vBed, vEdge, vMix; varying vec3 vDir;'); return swap(s, 'vEdge = edge;', 'vEdge = edge; vMix = aShore.y; vDir = aDir.xyz;'); })();
const LAST = 'if ( vEdge < 0.999 ) { oldSea(); old = gl_FragColor; c = mix( old, c, max( vEdge, look( p ) ) ); }', TURNED = '; tilt = tilt.x * vDir.yz;';
const seaMain = (() => { let s = swap(MAIN, 'z = vWorldPos.z', 'z = vDir.x'); s = swap(s, ', s ), lace =', ', s ) * smoothstep( 8.5, 5.0, depth ), lace =');      // no breakers over deep water
    s = swap(s, '* smoothstep( -1.0, 2.0, s );', '* smoothstep( -1.0, 2.0, s )' + TURNED); s = swap(s, 'p + vec2( - 9.0, 0.0 )', 'p - 9.0 * vDir.yz'); return swap(s, LAST, 'if ( vMix < 0.999 ) { vec4 m = texture2D( uChart, ( p - uChartAt.xy ) * uChartAt.zw ); c = mix( farSea( p, m, lamp.rgb ), c, vMix ); }'); })();
const goldenMain = swap(swap(MAIN, 'float depth = max( vWorldPos.y - vBed, 0.0 );', 'float depth = max( vWorldPos.y - vBed, 0.0 ); if ( s > 24.0 ) depth = mix( depth, texture2D( uChart, ( p - uChartAt.xy ) * uChartAt.zw ).z, smoothstep( 24.0, 50.0, s ) );'), LAST, 'if ( vEdge < 0.999 ) { vec4 m = texture2D( uChart, ( p - uChartAt.xy ) * uChartAt.zw ); c = mix( farSea( p, m, lamp.rgb ), c, vEdge ); }');
const sandVert = swap(swap(SAND_VERT, 'attribute vec2 aShore;', 'attribute vec2 aShore; attribute vec3 aDir; varying vec3 vDir;'), 'vShore = aShore;', 'vShore = aShore; vDir = aDir;');
const sandFrag = low => {
    let s = swap(SAND(low), 'varying vec2 vShore;', 'varying vec2 vShore; varying vec3 vDir;'); s = swap(s, 'vWorld.z', 'vDir.x', true);
    s = swap(s, 'in_ = smoothstep( 0.17, 0.12, e ) * dry;', 'in_ = smoothstep( 0.17, 0.12, e ) * dry * smoothstep( 6.0, 11.0, vShore.y );');
    s = swap(s, 'slope += vec2( smoothstep( 0.08, 0.15, e ) * sign( side ) * 0.6, tread * 0.42 * near ) * in_;', 'vec2 rut = vec2( smoothstep( 0.08, 0.15, e ) * sign( side ) * 0.6, tread * 0.42 * near ) * in_; slope += rut.x * vDir.yz + rut.y * vec2( - vDir.z, vDir.y );');
    // The inner edge runs out in tongues over the grass; the far sand lets the land's own colour through.
    return swap(s, 'gl_FragColor = vec4( o, 1.0 );', 'gl_FragColor = vec4( o, smoothstep( 0.15, 1.0, vShore.y * 0.55 + ( soft( p / 5.1 ) - 0.5 ) * 2.2 + ( soft( p / 1.7 ) - 0.5 ) * 0.9 - 0.35 ) );');
};

export function createOcean({ T, water, lamps, low, time }) {
    const sheet = water.meshes.sea.material, text = sheet.fragmentShader, cut = text.lastIndexOf(TAIL), start = text.indexOf('void main() {'); if (cut < 0 || start < 0) throw Error('coast: the shader of the sea has changed');
    const tail = text.slice(cut), pars = text.slice(0, start), body = text.slice(start, cut).replace('void main() {', 'void oldSea() {') + '}\n', cell = low ? 16 : 8, x0 = -2112, z0 = -2816, nx = 4960 / cell, nz = 6240 / cell, at = new T.Vector4(x0, z0, 1 / (nx * cell), 1 / (nz * cell));
    const uni = { ...sheet.uniforms }, held = Array.from({ length: HELD }, () => new T.Vector4(0, 0, 0, 0)), golden = new T.Vector4(0, 0, 0, 0), own = { uChart: { value: null }, uAlong: { value: null }, uChartAt: { value: at }, uWaves: { value: null } }; let ready = false, textures = [];
    for (const k of ['uSunCol', 'uSky', 'uHorizon', 'uZenith', 'uNight']) uni[k] = lamps[k]; Object.assign(uni, own, { uHeld: { value: held }, uGolden: { value: golden } });
    const args = heightAt => { const bed = new Float32Array(nx * nz), X1 = GRID.x0 + (GRID.nx - 1) * GRID.step, Z1 = GRID.z0 + (GRID.nz - 1) * GRID.step; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell; bed[j * nx + i] = heightAt(Math.max(GRID.x0, Math.min(X1, x)), Math.max(GRID.z0, Math.min(Z1, z))); } return { x0, z0, nx, nz, cell, bed }; };
    // The chart and the picture of the waves are there: from now on the sheet has its new look, for good.
    function open({ F, along }, waves) {
        const a = new T.DataTexture(F, nx, nz, T.RGBAFormat, T.HalfFloatType), b = new T.DataTexture(along, nx, nz, T.RedFormat, T.FloatType); a.magFilter = a.minFilter = T.LinearFilter; b.magFilter = b.minFilter = T.NearestFilter; for (const t of [a, b]) { t.needsUpdate = true; t.onUpdate = null; } textures = [a, b]; own.uChart.value = a; own.uAlong.value = b; own.uWaves.value = waves;
        sheet.uniforms = uni; sheet.fragmentShader = pars + HEAD + CHART + WAVES + LOOK(true) + FAR(low) + body + CUT + tail; sheet.needsUpdate = true; ready = true;
    }
    const free = a => { a.onUpload(function () { this.array = null; }); return a; };
    function geometry(data, attributes) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(data.pos, 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 2; free(g.attributes.position); for (const [k, a, n, norm] of attributes) g.setAttribute(k, free(new T.BufferAttribute(a, n, !!norm))); g.setIndex(free(new T.BufferAttribute(data.index, 1))); g.setDrawRange(0, data.near); return g; }
    const pad = pars.replace('varying float vDepth;', VARY), whole = { transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
    // One program each for all beaches; what a beach adds is its net.
    const sea = new T.ShaderMaterial({ name: 'W2 shores sea', uniforms: { ...sheet.uniforms, ...uni, uGlow: lamps.uGlow, uGlowAt: lamps.uGlowAt }, vertexShader: seaVert, fragmentShader: pad + HEAD + CHART + WAVES + SWELL + LOOK(low) + FAR(low) + seaMain + tail, ...whole });
    const sandy = P => new T.ShaderMaterial({ name: 'W2 shores sand', uniforms: Object.assign(shared(T, lamps), { uTime: time, uGrain: { value: P.grain }, uRipple: { value: P.ripple }, uPrint: { value: P.print } }), vertexShader: sandVert, fragmentShader: sandFrag(low), fog: true, lights: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    function mesh(data, material, name, zs, order, attributes) { const m = new T.Mesh(geometry(data, attributes), material); m.name = name; m.matrixAutoUpdate = false; m.raycast = () => {}; m.renderOrder = order; m.receiveShadow = !!material.lights; return banded(T, m, data, zs, low ? 40 : 100); }
    return {
        args, open, get ready() { return ready; }, uni, material: { sea, sandy }, lamps,
        sea: (data, zs) => mesh(data, sea, 'W2 shores sea', zs, 0, [['aShore', data.at, 2], ['aDir', data.dir, 4]]),
        sand: (data, zs, material) => mesh(data, material, 'W2 shores sand', zs, -5.5, [['normal', data.nor, 4, true], ['aShore', data.at, 2], ['aDir', data.dir, 3]]),
        // Which beaches have their own sheet now: [[from, to, reach], ...].
        hold(list) { held.forEach((v, i) => { const s = list[i]; if (s) v.set(s[0], s[1], s[2], 0); else v.set(0, 0, 0, 0); }); },
        // The sheet before Golden Shore with this sea at its edges. It is cut off at both ends, where the waves run on in the next sheet.
        golden(data, S, pictures, zs) {
            let v = SEA_VERT; const a = v.indexOf('edge = smoothstep('), b = v.indexOf(';', a); v = v.slice(0, a) + `edge = smoothstep( ${f(SEA.x1)}, ${f(SEA.x1 - 90)}, position.x )` + v.slice(b);
            const u = { ...uni }; for (const k of ['uSunCol', 'uSky', 'uHorizon', 'uZenith', 'uNight', 'uGlow', 'uGlowAt']) u[k] = S[k]; u.uWaves = { value: pictures.sea };
            const m = new T.ShaderMaterial({ name: 'W2 coast sea', uniforms: u, vertexShader: v, fragmentShader: pars.replace('varying float vDepth;', 'varying float vDepth, vSeaward, vBed, vEdge; uniform sampler2D uGlow; uniform vec4 uGlowAt;') + HEAD + CHART + WAVES + SWELL + LOOK(low) + FAR(low) + swap(goldenMain, 'void main() {', `void main() { if ( vWorldPos.z < ${f(GOLDEN[0])} || vWorldPos.z > ${f(GOLDEN[1])} ) discard;`) + tail, ...whole }), s = mesh(data, m, 'W2 coast sea', zs, 0, [['aShore', data.at, 2]]);
            s.twin = new T.Mesh(s.geometry, new T.MeshBasicMaterial()); s.twin.visible = false; s.join = on => { if (on) golden.set(SEA.x0, SEA.x1, GOLDEN[0], GOLDEN[1]); else golden.set(0, 0, 0, 0); }; return s;
        },
        dispose() { sheet.uniforms = uni; textures.forEach(t => t.dispose()); sea.dispose(); }
    };
}
