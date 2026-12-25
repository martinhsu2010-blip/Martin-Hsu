// T-040: the shaders of the city in the north-east with a map of the light at night: red, green, blue = lamps and neon on the
// ground, alpha = height of the ground (64 m = 1), so that lamps light what stands near the ground, on hills too. And the marks
// of American streets: a yellow middle, the rails of the cable cars (marks + 10).
import { createMaterials as create } from '../tokyo/material.js';
import { LAYERS } from './paint.js';
import { SHEETS } from './signs.js';
export { lightMaterials, mirrorSky } from '../tokyo/material.js';

const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('west material: the shared shader has changed: ' + a.slice(0, 60)); return s.replace(a, b); };
const GLOW = `vec4 lamp_ = texture( uGlow, ( vWorld.xz - uGlowAt.xy ) * uGlowAt.zw ); float over = vWorld.y - lamp_.a * 64.0; light += uNight * ( WARM * 0.060 * smoothstep( 14.0, 4.0, over ) + vec3( 0.012, 0.016, 0.026 ) + lamp_.rgb * lamp_.rgb * 1.9 * smoothstep( 10.0, 0.5, over ) );`;
export function createMaterials(T, shade, low, wheel) {
    const M = create(T, shade, low, wheel); M.shared.uGlow = { value: null }; M.shared.uGlowAt = { value: new T.Vector4(0, 0, 1, 1) };
    for (const [m, name] of [[M.solid, 'solid'], [M.leaf, 'leaf'], [M.wheel, 'wheel'], [M.depth, 'depth'], [M.leafDepth, 'leaf depth']]) {
        if (!m) continue; m.name = 'W2 west ' + name; if (/depth/.test(name)) continue; m.uniforms.uGlow = M.shared.uGlow; m.uniforms.uGlowAt = M.shared.uGlowAt; let f = m.fragmentShader;
        f = swap(f, 'uniform sampler2DArray uLayers, uSigns;', 'uniform sampler2DArray uLayers, uSigns;\nuniform sampler2D uGlow;\nuniform vec4 uGlowAt;');
        if (name === 'leaf') f = swap(f, 'vec4 texel = texture( uLayers', GLOW + '\n    vec4 texel = texture( uLayers');
        else {
            f = swap(f, 'light += WARM * uNight * 0.055 * smoothstep( 14.0, 5.0, vWorld.y );', GLOW);
            f = swap(f, 'float marks = floor( vMat.x + 0.5 ), half_', 'float rails = step( 9.5, vMat.x ), marks = floor( vMat.x + 0.5 ) - 10.0 * rails, half_');
            f = swap(f, 'if ( marks > 0.5 && marks < 1.5 ) m = max( m,', 'if ( marks > 0.5 && marks < 1.5 ) yellow = max( yellow,');
            f = swap(f, 'if ( marks > 1.5 && marks < 2.5 ) { m = max( m, LINE( 0.5 * half_, 0.13 ) * cover( q.y / 10.0, 0.5, w.y / 10.0 ) ); yellow = LINE( 0.16, 0.13 ); }', 'if ( marks > 1.5 && marks < 2.5 ) { m = max( m, LINE( 0.5 * half_, 0.13 ) * cover( q.y / 10.0, 0.5, w.y / 10.0 ) ); yellow = LINE( 0.16, 0.13 ); }\n    float iron = 0.0, bed = 0.0; if ( rails > 0.5 ) { iron = max( max( LINE( 1.02, 0.09 ), LINE( 2.48, 0.09 ) ), LINE( 1.75, 0.05 ) ); bed = clamp( ( 1.05 - abs( e - 1.75 ) ) / w.x + 0.5, 0.0, 1.0 ); m *= 1.0 - bed * step( marks, 3.5 ); }');
            f = swap(f, 'c = mix( c, vec3( 0.80, 0.52, 0.10 ), yellow * 0.9 );', 'c = mix( c, vec3( 0.80, 0.52, 0.10 ), yellow * 0.9 ); c = mix( c, vec3( 0.30, 0.29, 0.27 ) * ( 0.8 + 0.4 * n.r ), bed * 0.55 * ( 1.0 - m ) ); c = mix( c, vec3( 0.42, 0.43, 0.45 ), iron );');
        }
        m.fragmentShader = f;
    }
    return M;
}
function array(T, data, size, layers, anisotropy) {
    const t = new T.DataArrayTexture(data, size, size, layers); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t;      // the bytes live on the GPU only
}
export const layerTexture = (T, data, size, a) => array(T, data, size, LAYERS, a);
export const signTexture = (T, data, size, a) => array(T, data, size, SHEETS, a);
export function glowTexture(T, data, size) { const t = new T.DataTexture(data, size, size, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }
