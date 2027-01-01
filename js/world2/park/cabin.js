// T-060 stage B: what the vehicle one sits in is drawn with. It is seen from 30 cm, so it has a material of its own, lit by the sun, the sky and the shadows of
// the game like the player's hands beside it: leather with its grain, brushed steel, lacquer, oiled wood, chequer plate, rubber. Geometry comes as the blocks of
// kit.js, in the axes of the vehicle; aMat = (kind, shine, variant, -), the alpha of the colour is the light of its own lamps at night.
// It needs nothing of the streamed park, so the wheels by the sea and the cable car use it as well.
import { KIND } from './kit.js';
const SHAPES = `
float sq( float x ) { return x * x; }
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float cells( vec2 p ) { vec2 i = floor( p ), f = fract( p ); float a = 9.0, b = 9.0; for ( int y = -1; y < 2; y ++ ) for ( int x = -1; x < 2; x ++ ) { vec2 g = vec2( x, y ), o = g + 0.5 + 0.42 * ( vec2( h21( i + g ), h21( i + g + 7.7 ) ) * 2.0 - 1.0 ) - f; float d = dot( o, o ); if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d; } return sqrt( b ) - sqrt( a ); }
// How high the surface stands, in metres, and how dark its hollows are.
vec2 relief( vec2 u, float kind, float way ) {
    if ( kind == 9.0 ) { if ( way == 1.0 ) { vec2 w = u * 420.0; float k = sin( w.x ) * sin( w.y ); return vec2( 0.00012 * k, 0.86 + 0.14 * k ); } if ( way == 2.0 ) { float r = smoothstep( 0.2, 0.5, abs( fract( u.y * 90.0 ) - 0.5 ) ); return vec2( - 0.0006 * r, 1.0 - 0.35 * r ); } float c = smoothstep( 0.0, 0.24, cells( u * 190.0 ) ), w = vn( u * 9.0 ); return vec2( 0.00022 * c + 0.0016 * w * vn( u * 31.0 ), 0.8 + 0.2 * c ); }
    if ( kind == 2.0 ) { float s = vn( vec2( u.x * 900.0, u.y * 7.0 ) ); return vec2( 0.000016 * s, 0.9 + 0.1 * s ); }
    if ( kind == 3.0 ) { float g = vn( vec2( u.x * 3.0 + 0.4 * vn( u * 6.0 ), u.y * 46.0 ) ), h = vn( vec2( u.x * 14.0, u.y * 420.0 ) ); return vec2( 0.00018 * h, 0.62 + 0.3 * g + 0.16 * h ); }
    if ( kind == 16.0 ) { if ( way == 1.0 ) { float j = smoothstep( 0.0, 0.05, abs( fract( u.x * 9.0 ) - 0.5 ) ), g = vn( vec2( u.x * 70.0, u.y * 4.0 ) ); return vec2( 0.002 * j, ( 0.45 + 0.55 * j ) * ( 0.72 + 0.3 * g ) ); } if ( way == 2.0 ) { vec2 q = fract( u * 34.0 ) - 0.5; float r = 1.0 - smoothstep( 0.24, 0.34, length( q ) ); return vec2( 0.0011 * r, 0.8 + 0.2 * r ); }
        vec2 q = u * 26.0, k = floor( q ); vec2 f = fract( q ) - 0.5; if ( mod( k.x + k.y, 2.0 ) > 0.5 ) f = f.yx; f = vec2( f.x + f.y, f.x - f.y ) * 0.7071; float r = 1.0 - smoothstep( 0.85, 1.1, length( f * vec2( 2.3, 7.5 ) ) ); return vec2( 0.0011 * r, 0.82 + 0.18 * r ); }
    return vec2( 0.00003 * vn( u * 130.0 ), 1.0 );
}`;
export function createCabinMaterial(T, low = false) {
    const uniforms = { uPlate: { value: null }, uNight: { value: 0 }, uShow: { value: 1 } }, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }); m.name = 'W2 park cabin'; m.cabin = uniforms;
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; attribute float aLamp; attribute vec2 aTex; varying vec3 vMade; varying float vLamp; varying vec2 vTex;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMade = aMat.xyz; vLamp = aLamp; vTex = aTex;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMade; varying float vLamp; varying vec2 vTex; uniform sampler2D uPlate; uniform float uNight;' + SHAPES)
            .replace('#include <color_fragment>', `float kind = floor( vMade.x + 0.5 ), shine = vMade.y / 255.0, way = floor( vMade.z + 0.5 ); vec2 cut = relief( vTex, kind, way ); float fine = 1.0 - smoothstep( 0.002, 0.012, max( fwidth( vTex.x ), fwidth( vTex.y ) ) ); cut = mix( vec2( 0.0, 0.93 ), cut, fine );
    vec3 tone = vColor.rgb * vColor.rgb; if ( kind == 8.0 ) { tone = texture2D( uPlate, vTex ).rgb; tone *= tone; } else if ( kind != 7.0 ) tone *= cut.y * ( 0.9 + 0.2 * vn( vTex * 3.1 ) ); diffuseColor.rgb = tone;`)
            .replace('#include <roughnessmap_fragment>', `float roughnessFactor = kind == 2.0 ? 0.52 - 0.34 * shine : kind == 1.0 ? 0.55 - 0.42 * shine : kind == 9.0 ? 0.62 - 0.2 * shine + 0.1 * cut.y : kind == 3.0 ? 0.62 - 0.35 * shine : kind == 16.0 ? 0.62 : kind == 8.0 ? 0.3 : 0.6; roughnessFactor = clamp( roughnessFactor + 0.12 * ( vn( vTex * 17.0 ) - 0.5 ), 0.05, 1.0 );`)
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kind == 2.0 ? 0.88 : kind == 16.0 && way == 0.0 ? 0.55 : 0.0;')
            .replace('#include <normal_fragment_maps>', low ? '' : `{ vec3 px = dFdx( vViewPosition ), py = dFdy( vViewPosition ), r1 = cross( py, normal ), r2 = cross( normal, px ); float det = dot( px, r1 ); vec2 dh = vec2( dFdx( cut.x ), dFdy( cut.x ) ); vec3 g = sign( det ) * ( dh.x * r1 + dh.y * r2 ); normal = normalize( abs( det ) * normal + g ); }`)
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += kind == 7.0 ? tone * ( 0.35 + 2.2 * shine * ( 0.25 + uNight ) ) : diffuseColor.rgb * vec3( 1.0, 0.78, 0.52 ) * vLamp * uNight * 0.55;');
    }; m.customProgramCacheKey = () => 'w2-park-cabin' + (low ? '-low' : ''); return m;
}
export function createGlassMaterial(T) { const m = new T.MeshStandardMaterial({ color: 0xcfe2ea, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }); m.name = 'W2 park cabin glass'; return m; }

// A block of kit.js as an ordinary geometry; the colour is kept as it was written (the shader squares it), its alpha is the lamp.
export function geometryOf(T, { n, m, data }) {
    const f = new Float32Array(data, 0, n * 8), s = new Int8Array(data, 0, n * 32), u = new Uint8Array(data, 0, n * 32), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), X = new Float32Array(n * 2), A = new Uint8Array(n * 4), L = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const k = i * 8, q = i * 32; P[i * 3] = f[k]; P[i * 3 + 1] = f[k + 1]; P[i * 3 + 2] = f[k + 2]; X[i * 2] = f[k + 5]; X[i * 2 + 1] = f[k + 6]; for (let j = 0; j < 3; j++) { N[i * 4 + j] = s[q + 12 + j]; C[i * 4 + j] = u[q + 16 + j]; } C[i * 4 + 3] = 255; for (let j = 0; j < 4; j++) A[i * 4 + j] = u[q + 28 + j]; L[i * 4] = u[q + 19]; }
    const g = new T.BufferGeometry(), put = (name, a, size, norm) => g.setAttribute(name, new T.BufferAttribute(a, size, norm)); put('position', P, 3, false); put('normal', N, 4, true); put('color', C, 4, true); put('aTex', X, 2, false); put('aMat', A, 4, false); put('aLamp', L, 4, true); g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(new Uint32Array(data, n * 32, m)) : new Uint32Array(data.slice(n * 32, n * 32 + m * 4)), 1)); g.computeBoundingSphere(); return g;
}

// ---- the sheet of small signs: number plate, name, notice, lap board. Places as [u0, v0, u1, v1] from below.
export const PLATE = { number: [0, 0.5, 0.25, 1], name: [0.25, 0.75, 1, 1], notice: [0.25, 0.5, 1, 0.75], dial: [0, 0, 0.25, 0.5], board: [0.25, 0.25, 1, 0.5], arrow: [0.25, 0, 0.5, 0.25], star: [0.5, 0, 0.75, 0.25], cloth: [0.75, 0, 1, 0.25] };
export function createPlate(T, { number = 7, name = 'Starlight Park', notice = 'Keep hands and arms inside', colour = '#8a1f28', gold = '#e9c46a', board = 'STARLIGHT  PARK' } = {}) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), F = '"Trebuchet MS", "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#20242c'; g.fillRect(0, 0, 1024, 512);
    const fit = (text, x, y, w, size, weight = 'bold') => { g.font = `${weight} ${size}px ${F}`; const l = g.measureText(text).width; if (l > w) g.font = `${weight} ${Math.floor(size * w / l)}px ${F}`; g.fillText(text, x, y); }, screw = (x, y) => { g.fillStyle = '#c9a75a'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = '#5a4520'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 5, y - 3); g.lineTo(x + 5, y + 3); g.stroke(); };
    g.fillStyle = colour; g.fillRect(0, 0, 256, 256); g.strokeStyle = gold; g.lineWidth = 12; g.strokeRect(16, 16, 224, 224); g.fillStyle = gold; fit(String(number).padStart(2, '0'), 128, 136, 190, 170); for (const [x, y] of [[34, 34], [222, 34], [34, 222], [222, 222]]) screw(x, y);
    g.fillStyle = colour; g.fillRect(256, 0, 768, 128); g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(266, 10, 748, 108); g.fillStyle = gold; fit(name, 640, 66, 660, 66); screw(284, 64); screw(996, 64);
    g.fillStyle = '#f2ead6'; g.fillRect(256, 128, 768, 128); g.fillStyle = '#b3261e'; g.fillRect(256, 128, 120, 128); g.fillStyle = '#fff'; fit('!', 316, 196, 90, 104); g.fillStyle = '#26221c'; fit(notice, 696, 194, 600, 44);
    g.fillStyle = '#101318'; g.fillRect(0, 256, 256, 256); g.strokeStyle = '#d8dde4'; g.lineWidth = 5; g.beginPath(); g.arc(128, 384, 112, 0, 7); g.stroke(); for (let i = 0; i <= 10; i++) { const a = (-220 + i * 26) * Math.PI / 180, r = i % 2 ? 96 : 88; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 384 + Math.sin(a) * r); g.lineTo(128 + Math.cos(a) * 106, 384 + Math.sin(a) * 106); g.stroke(); } g.fillStyle = '#d8dde4'; fit('km/h', 128, 430, 80, 24); g.strokeStyle = '#ff4a3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 384); g.lineTo(62, 330); g.stroke();
    g.fillStyle = '#0c0f14'; g.fillRect(256, 256, 768, 128); g.fillStyle = '#ffc24a'; fit(board, 640, 322, 680, 62); g.fillStyle = '#16324a'; g.fillRect(256, 384, 256, 128); g.fillStyle = '#9fe0ff'; fit('> > >', 384, 448, 200, 76); g.fillStyle = colour; g.fillRect(512, 384, 256, 128); g.fillStyle = gold; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 22 : 52; g.lineTo(640 + Math.cos(a) * r, 448 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#3a4150'; g.fillRect(768, 384, 256, 128);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t;
}
void KIND;
