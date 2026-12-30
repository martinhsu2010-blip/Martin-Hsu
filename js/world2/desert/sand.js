// T-059: sand in the air, one draw of soft sprites over the ground of the desert.
//   0 streaks   low ribbons that the wind drives along the ground       1 grains   near the eye
//   2 clouds    wide rolls of dust over the open plain                    3 devils   whirls that wander over the flats
//   4 puffs     behind wheels and under running feet; their place, way and birth are written once, the shader does the rest
// What of it a place has says a small texture over the region: height of the ground, how much sand, how open to the wind, how far from paving.
import { G, S, dry, near, TUNNEL, WIND, ROAD, halfAt, outside } from './plan.js';
import { land, groundAt, holds, wallAt, roadFloor } from './land.js';
import { ss, clamp } from './line.js';
import { mulberry } from '../forest/random.js';
import { HEAD } from './material.js';

const hyp = Math.hypot;
// By profile: streaks, grains, clouds, sprites of each devil, puffs; size of the sprites. The weakest phone has few and large ones.
export const AMOUNT = { PHONE_LOW: [80, 110, 12, 18, 90, 1.5], PHONE_MED: [150, 210, 18, 30, 170, 1.2], TABLET: [280, 380, 24, 44, 260, 1.05], IGPU: [280, 380, 24, 44, 260, 1.05], DESKTOP: [420, 760, 38, 64, 420, 1] };
const DEVILS = 3, PUFF = 4;

const VERT = `
attribute vec4 iA, iB; attribute vec2 iC;
uniform sampler2D uPlace; uniform vec4 uBox, uDevil[ ${DEVILS} ];
uniform float uSize, uBlow;
${HEAD}
varying vec2 vUv; varying vec4 vHow; varying vec3 vLit; varying float vUp;
#include <common>
#include <fog_pars_vertex>
vec4 place( vec2 p ) { return texture2D( uPlace, ( p - uBox.xy ) / uBox.zw ); }
void main() {
    float kind = iC.x, r = iC.y, a = 0.0, wide = 1.0, high = 1.0, up = 0.0, along_ = 0.0, t = uTime; vec3 c = vec3( 0.0 ); vec4 m; vec2 side = vec2( - WIND.y, WIND.x ), q = position.xy, eye = cameraPosition.xz;
    if ( kind < 2.5 ) {
        // A square of sprites round the eye (the fewer they are, the smaller) that the wind carries on; what leaves it on one side comes in on the other.
        float R = kind < 0.5 ? 120.0 / ( uSize * uSize ) : kind < 1.5 ? 34.0 / uSize : 460.0 / ( uSize * uSize ), v = ( kind < 0.5 ? 9.0 : kind < 1.5 ? 13.0 : 6.5 ) * ( 0.75 + 0.5 * iB.x ); vec2 p = iA.xy * R + WIND * v * t + side * sin( t * ( 0.3 + iB.y ) + iB.z * 40.0 ) * ( kind < 1.5 ? 1.2 : 5.0 ); p = eye + mod( p - eye + 0.5 * R, R ) - 0.5 * R; m = place( p ); float d = length( p - eye );
        a = m.g * smoothstep( 0.5 * R, 0.36 * R, d ) * ( 0.45 + 0.55 * uGust );
        if ( kind < 0.5 ) { float life = 0.5 + 0.5 * sin( t * ( 0.8 + iB.z ) + iB.w * 40.0 ); wide = ( 3.2 + 5.5 * iB.z ) * uSize; high = ( 0.16 + 0.55 * iB.w * iB.w ) * uSize; up = high * 0.42; along_ = 1.0; a *= 0.95 * min( m.a, min( place( p + WIND * wide * 0.8 ).a, place( p - WIND * wide * 0.8 ).a ) ) * life * smoothstep( 1.5, 5.0, d ); }
        else if ( kind < 1.5 ) { float h = iB.z * iB.z * iB.z * 2.6; wide = ( 0.12 + 0.24 * iB.w ) * ( 0.6 + 0.4 * uSize ); high = ( 0.012 + 0.012 * iB.y ) * uSize; up = 0.04 + h + 0.12 * sin( t * 7.0 + iB.w * 30.0 ); along_ = 1.0; high *= 1.0 + d * 0.05; a *= 0.85 * ( 0.5 + 0.5 * m.a ) * smoothstep( 0.6, 1.6, d ); }
        else { float life = 0.5 + 0.5 * sin( t * ( 0.10 + 0.08 * iB.z ) + iB.w * 40.0 ); wide = ( 13.0 + 17.0 * iB.z ) * uSize * ( 0.40 + 0.60 * m.b ); high = ( 3.4 + 5.0 * iB.w ) * uSize * ( 0.55 + 0.45 * m.b ) * ( 0.75 + 0.35 * life ); up = high * 0.62; a *= 0.55 * life * ( 0.55 + 0.45 * m.b ) * smoothstep( wide * 0.7, wide * 2.4, d ); }
        c = vec3( p.x, m.r + up, p.y );
    } else if ( kind < 3.5 ) {
        vec4 D = uDevil[ int( iB.w + 0.5 ) ]; float H = 24.0 + 13.0 * iB.w, h = fract( iA.x + t * 0.085 ), w = 1.0 + 7.5 * pow( h, 1.7 ), g = iA.y * 6.2831853 + t * ( 5.2 - 3.4 * h ); c = vec3( D.x + cos( g ) * w + sin( h * 5.0 + t * 0.7 ) * 2.2 * h, D.y + h * H, D.z + sin( g ) * w + cos( h * 4.0 + t * 0.5 ) * 2.2 * h );
        wide = high = ( 1.5 + 4.6 * h ) * ( 0.8 + 0.5 * iB.x ); a = 0.42 * D.w * smoothstep( 0.0, 0.05, h ) * smoothstep( 1.0, 0.55, h );
    } else {
        // iA: place and birth; iB: way it was given, and size (below 0: under a foot).
        float age = t - iA.w, foot = step( iB.w, 0.0 ), size = abs( iB.w ), life = mix( 2.6 + 0.55 * size, 0.85, foot ), k = age / life; if ( age < 0.0 || k > 1.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
        float slow = ( 1.0 - exp( - 2.4 * age ) ) / 2.4; c = iA.xyz + iB.xyz * slow; c.xz += WIND * uBlow * age * age / ( age + 1.2 ) * 1.5; c.y += size * 0.26 * age; wide = high = size * ( 0.32 + 1.5 * sqrt( k ) ) * uSize; m = place( c.xz ); c.y = max( c.y, m.r + high * 0.30 );
        a = mix( 0.62, 0.42, foot ) * smoothstep( 0.0, 0.05, k ) * pow( 1.0 - k, 1.5 ); r += age * 0.35;
    }
    if ( a < 0.004 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    vec3 look = normalize( cameraPosition - c ), right, top; if ( along_ > 0.5 ) { right = vec3( WIND.x, 0.0, WIND.y ); top = normalize( cross( look, right ) ); if ( top.y < 0.0 ) top = - top; } else { right = normalize( vec3( look.z, 0.0, - look.x ) ); top = normalize( cross( look, right ) ); if ( kind > 2.5 ) { float s = sin( r * 6.28 ), o = cos( r * 6.28 ); vec3 x = right * o + top * s; top = top * o - right * s; right = x; } }
    vec3 at_ = c + right * q.x * wide + top * q.y * high; vec4 mvPosition = viewMatrix * vec4( at_, 1.0 );
    // Close to the eye a sprite would be a flat sheet over the picture.
    float close = along_ > 0.5 ? 1.0 : smoothstep( 0.4 * wide, 1.6 * wide, - ( viewMatrix * vec4( c, 1.0 ) ).z ); if ( kind > 2.5 ) close = max( close, 0.10 ); m = kind > 2.5 ? place( c.xz ) : m; vUp = kind > 3.5 ? ( at_.y - m.r ) / ( 0.12 + 0.45 * high ) : 1.0;
    vUv = q; vHow = vec4( a * close, kind, r, along_ > 0.5 ? wide / max( high, 0.01 ) : 1.0 ); float open = 0.45 + 0.55 * m.b;
    vLit = uSky * 0.80 + uGround * 0.35 + uSunCol * ( 0.26 + 0.42 * max( uSunDir.y, 0.0 ) + 0.25 * pow( max( dot( - look, uSunDir ), 0.0 ), 4.0 ) ) * open + vec3( 0.036, 0.040, 0.048 ) * uNight; if ( kind > 2.5 ) vLit *= 0.80 + 0.28 * q.y;
    gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
#ifdef USE_FOG
    vFogDepth *= 0.72;
#endif
}`;
const FRAG = `
${HEAD}
varying vec2 vUv; varying vec4 vHow; varying vec3 vLit; varying float vUp;   // vUp: height over the ground, so that no puff is cut by it
#include <common>
#include <fog_pars_fragment>
void main() {
    float kind = vHow.y, a; vec2 p = vUv;
    if ( kind > 0.5 && kind < 1.5 ) a = ( 1.0 - p.x * p.x ) * ( 1.0 - p.y * p.y );
    else {
        float d = dot( p, p ); if ( d > 1.0 ) discard; float soft = 1.0 - d;
        if ( kind < 0.5 ) { float n = texture2D( uTile, vec2( p.x * 0.45 + vHow.z - uTime * 0.12, p.y * 0.10 + vHow.z * 7.0 ) ).r; a = soft * soft * smoothstep( 0.22, 0.80, n ) * smoothstep( -1.0, -0.2, p.y ) * 1.35; }
        else { float n = texture2D( uTile, p * 0.17 + vec2( vHow.z, vHow.z * 3.7 ) ).r, m = texture2D( uTile, p * 0.40 + vec2( vHow.z * 5.0 - uTime * 0.02, vHow.z ) ).r; a = soft * smoothstep( 0.12, 0.72, n * 0.65 + m * 0.35 + soft * 0.42 - 0.20 ); if ( kind < 2.5 ) a *= smoothstep( -1.0, -0.45, p.y ); a *= smoothstep( 0.0, 1.0, vUp ); }
    }
    a *= vHow.x; if ( a < 0.004 ) discard;
    gl_FragColor = vec4( mix( vec3( 0.96, 0.75, 0.50 ), vec3( 0.86, 0.66, 0.43 ), clamp( kind * 0.5, 0.0, 1.0 ) ) * vLit, min( a, 0.85 ) );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

// Height, sand, openness and distance from paving, one texel for each point of the grid.
export function* placeTexture(T) {
    const { nx, nz } = G, D = new Uint16Array(nx * nz * 4), half = T.DataUtils.toHalfFloat, C = ROAD.canyon; for (let j = 0, k = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++, k += 4) {
            const x = G.x0 + i * S, z = G.z0 + j * S; D[k] = half(land.H[k / 4]); D[k + 3] = half(1); if (!holds(x, z)) continue; let sand = ss((dry(x, z) - 0.28) / 0.5), open = 1;
            const u = (x - TUNNEL.x) * TUNNEL.tx + (z - TUNNEL.z) * TUNNEL.tz, v = (x - TUNNEL.x) * TUNNEL.nx + (z - TUNNEL.z) * TUNNEL.nz; if (Math.abs(v) < 12) sand *= ss((Math.abs(u) - 40) / 22);
            const L = near(x, z); if (L.some(h => h.d < 13)) { const y = roadFloor(x, z, L); if (y !== null && y > land.H[k / 4]) D[k] = half(y); }      // a road lies above the ground
            for (const h of L) if (h.r === C && h.d < 45) { const w = Math.max(wallAt(h.q, 1), wallAt(h.q, -1)); open = 1 - w * (1 - ss((h.d - 26) / 16)); sand *= 1 - 0.12 * w; }
            // Over dark paving a pale ribbon looks like light between the shadows of trees: there it is faint.
            let e = land.old[k / 4]; for (const h of L) if (h.d < 1e8) e = Math.min(e, h.d - halfAt(h.r, h.q)); D[k + 1] = half(sand); D[k + 2] = half(open); D[k + 3] = half(0.16 + 0.84 * ss((e - 1) / 9));
        } if (j % 6 === 5) yield;
    }
    const t = new T.DataTexture(D, nx, nz, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
export const sandAt = (x, z) => holds(x, z) ? ss((dry(x, z) - 0.28) / 0.5) : 0;

export function createSand(T, shared, profile, place) {
    const device = profile.split('_')[0], [streaks, grains, clouds, each, ring, size] = AMOUNT[profile] || AMOUNT[device === 'PHONE' ? 'PHONE_MED' : device] || AMOUNT.TABLET, still = clouds + streaks + grains + each * DEVILS, all = still + ring, A = new Float32Array(all * 4), B = new Float32Array(all * 4), K = new Float32Array(all * 2), rnd = mulberry(5903); let n = 0;
    const put = (kind, w = rnd()) => { A.set([rnd(), rnd(), rnd(), 0], n * 4); B.set([rnd(), rnd(), rnd(), w], n * 4); K[n * 2] = kind; K[n * 2 + 1] = rnd(); n++; };
    for (let i = 0; i < clouds; i++) put(2); for (let d = 0; d < DEVILS; d++) for (let i = 0; i < each; i++) put(3, d); for (let i = 0; i < ring; i++) { put(PUFF); A[n * 4 - 1] = -1e6; } for (let i = 0; i < streaks; i++) put(0); for (let i = 0; i < grains; i++) put(1);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new T.InstancedBufferAttribute(A, 4), b = new T.InstancedBufferAttribute(B, 4); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.setAttribute('iC', new T.InstancedBufferAttribute(K, 2)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); g.instanceCount = all;
    const own = { uPlace: { value: place }, uBox: { value: new T.Vector4(G.x0 - S / 2, G.z0 - S / 2, G.nx * S, G.nz * S) }, uDevil: { value: Array.from({ length: DEVILS }, () => new T.Vector4()) }, uSize: { value: size }, uBlow: { value: 3 } };
    const material = new T.ShaderMaterial({ name: 'W2 desert sand', uniforms: { ...T.UniformsUtils.merge([T.UniformsLib.fog]), ...shared, ...own }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, side: T.DoubleSide });
    const mesh = new T.Mesh(g, material); mesh.name = 'W2 desert sand'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.raycast = () => {}; mesh.renderOrder = 12; mesh.onBeforeRender = (r, s, c, geo, used) => { if (used !== material) g.instanceCount = 0; }; mesh.onAfterRender = () => { g.instanceCount = all; };
    const first = clouds + each * DEVILS, stats = { sprites: all, puffs: 0, level: 0, live: 0 }; let next = 0, from = -1, to = -1;
    // One puff: where, which way it is thrown (metres a second), how large; below 0: of a foot.
    function puff(t, x, y, z, u, v, w, s) { const i = first + next; A[i * 4] = x; A[i * 4 + 1] = y; A[i * 4 + 2] = z; A[i * 4 + 3] = t; B[i * 4] = u; B[i * 4 + 1] = v; B[i * 4 + 2] = w; B[i * 4 + 3] = s; if (from < 0) { from = to = next; } else { from = Math.min(from, next); to = Math.max(to, next); } next = (next + 1) % ring; stats.puffs++; }
    const wake = new Map(), foot = { x: NaN, z: NaN, y: 0, way: 0, side: 1 };
    // A car: the faster, the more often and the larger. On the road there is less to raise than beside it.
    function car(v, t, dt, ex, ez) {
        const c = v.chassisBody; if (!c) return; const p = c.position; if ((p.x - ex) ** 2 + (p.z - ez) ** 2 > 260 * 260) return; const sand = sandAt(p.x, p.z); if (sand < 0.05) return; const u = c.velocity, speed = hyp(u.x, u.z); if (speed < 2.5) return; const ground = groundAt(p.x, p.z); if (p.y - ground > 2.6) return;
        if (Math.abs((p.x - TUNNEL.x) * TUNNEL.nx + (p.z - TUNNEL.z) * TUNNEL.nz) < 10 && Math.abs((p.x - TUNNEL.x) * TUNNEL.tx + (p.z - TUNNEL.z) * TUNNEL.tz) < 40) return;
        let off = true; for (const h of near(p.x, p.z)) if (h.d < 1e8 && outside(h, p.x, p.z) < 0) off = false; let w = wake.get(v); if (!w) wake.set(v, w = { left: 0, side: 1 }); const k = clamp(speed / 32, 0, 1.25), rate = (ring > 200 ? 30 : ring > 100 ? 17 : 9) * (0.35 + 0.65 * k); w.left = Math.min(3, w.left + rate * dt); const tx = u.x / speed, tz = u.z / speed;
        while (w.left >= 1) { w.left--; w.side = -w.side; const lag = rnd() * speed * dt, o = w.side * (0.75 + 0.25 * rnd()), x = p.x - tx * (1.9 + lag) - tz * o, z = p.z - tz * (1.9 + lag) + tx * o, s = (off ? 1 : 0.72) * sand * (0.8 + 0.4 * rnd()) * (0.75 + 3.0 * k); puff(t, x, groundAt(x, z) + 0.18, z, u.x * 0.16 - tz * w.side * (0.6 + 1.4 * k) * rnd(), (0.5 + 2.6 * k) * (0.5 + rnd() * 0.7), u.z * 0.16 + tx * w.side * (0.6 + 1.4 * k) * rnd(), s); }
    }
    function feet(p, t, dt) {
        const dx = p.x - foot.x, dz = p.z - foot.z, d = hyp(dx, dz), speed = d / Math.max(dt, 1e-3); foot.x = p.x; foot.z = p.z; if (!(d < 3) || speed < 3.2) return; const g = groundAt(p.x, p.z), sand = sandAt(p.x, p.z); if (sand < 0.1 || p.y - g > 1.9) return; foot.way += d; if (foot.way < 0.95) return; foot.way = 0; foot.side = -foot.side; const l = d || 1, x = p.x - dz / l * 0.14 * foot.side, z = p.z + dx / l * 0.14 * foot.side;
        for (let i = 0; i < 2; i++) puff(t, x, g + 0.05, z, -dx / l * (0.3 + rnd()), 0.35 + 0.4 * rnd(), -dz / l * (0.3 + rnd()), -(0.34 + 0.26 * rnd()) * sand);
    }
    // The whirls: slow loops over the open ground, each coming and going.
    const LOOPS = [[-640, -1004, 150, 42, 0.021, 0], [-150, -1004, 110, 40, 0.026, 2.1], [170, -1130, 38, 52, 0.030, 4.4]];
    function whirls(t) { for (let i = 0; i < DEVILS; i++) { const [x, z, a, b, w, f] = LOOPS[i], g = t * w + f, d = own.uDevil.value[i], X = x + a * Math.cos(g), Z = z + b * Math.sin(g * 1.7); d.set(X, groundAt(X, Z), Z, ss((Math.sin(t * 0.045 + f) + 0.55) / 0.6)); } }
    return { mesh, material, stats, puff, amounts: { streaks, grains, clouds, each, ring },
        update({ t, dt, eye, vehicles, player, walking, gust }) {
            if (!(dt > 0)) return; own.uBlow.value = 2 + 4 * gust; const [ex, , ez] = eye; stats.level = sandAt(ex, ez); whirls(t); if (vehicles) for (let i = 0; i < vehicles.length; i++) car(vehicles[i], t, dt, ex, ez); if (walking && player) feet(player, t, dt); else foot.x = NaN;
            if (from >= 0) { for (const x of [a, b]) { x.clearUpdateRanges(); x.addUpdateRange((first + from) * 4, (to - from + 1) * 4); x.needsUpdate = true; } from = to = -1; }
        },
        rewind() { for (let i = 0; i < ring; i++) A[(first + i) * 4 + 3] = -1e6; from = 0; to = ring - 1; wake.clear(); },
        dispose() { g.dispose(); material.dispose(); place.dispose(); wake.clear(); } };
}
