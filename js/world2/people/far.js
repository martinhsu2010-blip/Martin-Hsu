// T-048: everybody who is not near, in two draws: up to 30 m and beyond. The light bodies (<id>.far.bin, at most 900 and 300 triangles) of a city lie in one
// integer texture, a corner a texel; the vertex shader fetches them by body and corner and bends them with the same skeleton
// texture as the near bodies. Their pictures lie side by side in one atlas, painted once from the pictures of the near bodies.
import { POS, FADE, spotCap } from './body.js';

// Corners of the two forms of a body, one behind the other: up to 30 m and beyond.
export const CORNERS = 2700, LIGHT = 900, WIDTH = 1024, REST = Math.ceil((CORNERS + LIGHT) / WIDTH), CLOTH = 96;
const FLOATS = 20;

// The file of a body, unfolded: four u32 for each corner of each triangle.
export async function loadFar(base, id) {
    const r = await fetch(base + 'cast/' + id + '.far.bin'); if (!r.ok) throw Error(id + '.far ' + r.status); const b = await r.arrayBuffer(), [n, t] = new Uint16Array(b, 0, 2), V = new Uint32Array(b, 4, n * 4), I = new Uint16Array(b, 4 + n * 16, t * 3), out = new Uint32Array(WIDTH * REST * 4);
    for (let k = 0; k < t * 3; k++) { const v = I[k] * 4, o = k * 4; out[o] = V[v]; out[o + 1] = V[v + 1]; out[o + 2] = V[v + 2]; out[o + 3] = V[v + 3]; }
    const from = 4 + n * 16 + t * 6, m = new Uint16Array(b, from, 1)[0], F = new Uint16Array(b, from + 2, m * 3); for (let k = 0; k < m * 3; k++) { const v = F[k] * 4, o = (CORNERS + k) * 4; out[o] = V[v]; out[o + 1] = V[v + 1]; out[o + 2] = V[v + 2]; out[o + 3] = V[v + 3]; }
    return { corners: out, triangles: t, light: m, bytes: b.byteLength };
}

const VERTEX = `
attribute vec4 iPlace; attribute vec4 iWho; attribute vec4 iTop; attribute vec4 iLow; attribute vec4 iMean;
uniform highp usampler2D uShape; uniform highp sampler2D uBones;
varying vec2 vPerson; flat varying vec4 vWho; flat varying vec4 vTop; flat varying vec4 vLow; flat varying vec2 vMean;
void bend( uint j, float w, inout vec4 a, inout vec4 b, inout vec4 c ) { ivec2 p = ivec2( int( j ) * 3, int( iWho.x + 0.5 ) ); a += w * texelFetch( uBones, p, 0 ); b += w * texelFetch( uBones, p + ivec2( 1, 0 ), 0 ); c += w * texelFetch( uBones, p + ivec2( 2, 0 ), 0 ); }
float snorm16( uint v ) { return float( int( v << 16u ) >> 16 ) / 32767.0; }
`;
const BODY = `
	int corner = int( position.x + 0.5 ); uvec4 raw = texelFetch( uShape, ivec2( corner % ${WIDTH}, int( iWho.y + 0.5 ) * ${REST} + corner / ${WIDTH} ), 0 );
	vec4 k0 = vec4( 0.0 ), k1 = vec4( 0.0 ), k2 = vec4( 0.0 ); { float w = float( ( raw.w >> 16u ) & 255u ) / 255.0; bend( raw.w & 255u, w, k0, k1, k2 ); if ( w < 0.999 ) bend( ( raw.w >> 8u ) & 255u, 1.0 - w, k0, k1, k2 ); }
	vec3 lean; { vec2 o = ( vec2( float( ( raw.y >> 16u ) & 255u ), float( raw.y >> 24u ) ) - 128.0 ) / 127.0; lean = vec3( o, 1.0 - abs( o.x ) - abs( o.y ) ); if ( lean.z < 0.0 ) lean.xy = ( 1.0 - abs( lean.yx ) ) * vec2( lean.x < 0.0 ? -1.0 : 1.0, lean.y < 0.0 ? -1.0 : 1.0 ); lean = normalize( lean ); }
	float tc = cos( iPlace.w ), ts = sin( iPlace.w );
	vec3 objectNormal = vec3( dot( k0.xyz, lean ), dot( k1.xyz, lean ), dot( k2.xyz, lean ) ); objectNormal = vec3( objectNormal.x * tc + objectNormal.z * ts, objectNormal.y, objectNormal.z * tc - objectNormal.x * ts );`;
const PLACE = `
	vec4 place = vec4( vec3( snorm16( raw.x ), snorm16( raw.x >> 16u ), snorm16( raw.y ) ) * ${POS.toFixed(1)}, 1.0 );
	vec3 transformed = vec3( dot( k0, place ), dot( k1, place ), dot( k2, place ) ); transformed = vec3( transformed.x * tc + transformed.z * ts, transformed.y, transformed.z * tc - transformed.x * ts ) + iPlace.xyz;
	vPerson = vec2( float( raw.z & 65535u ), float( raw.z >> 16u ) ) / 65535.0; vWho = iWho; vTop = iTop; vLow = iLow; vMean = iMean.xy;`;
const FRAGMENT = `
varying vec2 vPerson; flat varying vec4 vWho; flat varying vec4 vTop; flat varying vec4 vLow; flat varying vec2 vMean; uniform sampler2D uPeople; uniform sampler2D uMask; uniform vec2 uGrid; uniform vec3 uWarm;${FADE}
vec3 dye( vec3 c, vec4 to, float mean, float k ) { float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); return mix( c, to.rgb * clamp( ( l + 0.05 ) / ( mean + 0.05 ), 0.0, 2.4 ), k * to.a ); }
// Coarser levels stop where the neighbour in the atlas would shine through.
vec4 tile( sampler2D map, float size, float most ) { vec2 p = vPerson * size, a = dFdx( p ), b = dFdy( p ); float l = clamp( 0.5 * log2( max( dot( a, a ), dot( b, b ) ) + 1e-6 ), 0.0, most ), m = 0.5 * exp2( ceil( l ) ) / size; vec2 cell = vec2( mod( vWho.y + 0.5, uGrid.x ) - 0.5, floor( ( vWho.y + 0.5 ) / uGrid.x ) ); return textureLod( map, ( floor( cell + 0.5 ) + clamp( vPerson, m, 1.0 - m ) ) / uGrid, l ); }`;

export const SHADER = { VERTEX, BODY, PLACE, FRAGMENT };      // T-060: ../park/riders.js draws the same bodies in moving seats
export function createFar(T, bones, bodies, rows, TILE = 176) {
    let cols = 1; for (let k = 2; k < 8; k++) if (k * Math.ceil(bodies / k) + Math.abs(k - bodies / k) * 0.1 < cols * Math.ceil(bodies / cols) + Math.abs(cols - bodies / cols) * 0.1) cols = k;
    const lines = Math.ceil(bodies / cols), shape = new T.DataTexture(new Uint32Array(WIDTH * REST * bodies * 4), WIDTH, REST * bodies, T.RGBAIntegerFormat, T.UnsignedIntType);
    shape.internalFormat = 'RGBA32UI'; shape.minFilter = shape.magFilter = T.NearestFilter; shape.generateMipmaps = false; shape.unpackAlignment = 4; shape.needsUpdate = true;
    const target = (size, options) => new T.WebGLRenderTarget(cols * size, lines * size, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, ...options });
    const colour = target(TILE, { colorSpace: T.SRGBColorSpace }), cloth = target(CLOTH, { format: T.RGFormat });
    const u = { uShape: { value: shape }, uBones: { value: bones.texture }, uPeople: { value: colour.texture }, uMask: { value: cloth.texture }, uGrid: { value: new T.Vector2(cols, lines) }, uWarm: { value: new T.Color(1.0, 0.74, 0.48) } };
    const material = new T.MeshLambertMaterial({ side: T.DoubleSide }); material.name = 'W2 people far';
    material.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERTEX).replace('#include <beginnormal_vertex>', BODY).replace('#include <begin_vertex>', PLACE);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FRAGMENT)
            .replace('#include <map_fragment>', `if ( faded( vWho.w ) ) discard; vec4 own = tile( uPeople, ${TILE}.0, 3.0 ); if ( own.a < 0.36 ) discard;
	vec2 cloth = tile( uMask, ${CLOTH}.0, 3.0 ).rg; own.rgb = dye( dye( own.rgb, vTop, vMean.x, cloth.r ), vLow, vMean.y, cloth.g ); diffuseColor.rgb = own.rgb * 0.975 + 0.022;`)
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uWarm * vWho.z;')
            .replace('#include <lights_fragment_begin>', spotCap(T));
    };
    material.customProgramCacheKey = () => 'w2-people-far' + TILE;
    const forms = [[0, CORNERS], [CORNERS, LIGHT]].map(([from, corners], form) => {
        const g = new T.InstancedBufferGeometry(), ids = new Uint16Array(corners), data = new Float32Array(rows * FLOATS), buffer = new T.InstancedInterleavedBuffer(data, FLOATS); buffer.setUsage(T.DynamicDrawUsage);
        for (let i = 0; i < corners; i++) ids[i] = from + i; g.setAttribute('position', new T.BufferAttribute(ids, 1)); ['iPlace', 'iWho', 'iTop', 'iLow', 'iMean'].forEach((name, k) => g.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, k * 4))); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
        const mesh = new T.Mesh(g, material); mesh.name = 'W2 people far'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.receiveShadow = true; mesh.renderOrder = -3; mesh.visible = false; if (form) mesh.name += ' light'; return { mesh, g, data, buffer, corners, n: 0 };
    }), group = new T.Group(); group.name = 'W2 people shared'; group.matrixAutoUpdate = group.matrixWorldAutoUpdate = false; for (const f of forms) group.add(f.mesh);

    // ---- one body after the other: its corners, its picture, its cloth
    let paint = null, cam = null; const at = new T.Vector2();
    function enter(renderer, slot, body) {
        if (!paint) { paint = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const m = new T.ShaderMaterial({ uniforms: { map: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform sampler2D map; varying vec2 v; void main() { gl_FragColor = texture2D( map, v ); }' }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; paint.add(q); paint.matrixWorldAutoUpdate = false; }
        // The empty texture is made once; after that only the rows of this body go up, and no copy stays here.
        if (shape.image.data) { renderer.initTexture(shape); shape.image.data = null; }
        const part = new T.DataTexture(body.far.corners, WIDTH, REST, T.RGBAIntegerFormat, T.UnsignedIntType); renderer.copyTextureToTexture(at.set(0, slot * REST), part, shape); body.far.corners = null;
        const was = renderer.getRenderTarget(), clear = renderer.autoClear, q = paint.children[0]; renderer.autoClear = false;
        for (const [t, size, map] of [[colour, TILE, body.map], [cloth, CLOTH, body.mask]]) { t.viewport.set(slot % cols * size, Math.floor(slot / cols) * size, size, size); t.scissor.copy(t.viewport); t.scissorTest = true; q.material.uniforms.map.value = map; renderer.setRenderTarget(t); renderer.render(paint, cam); }
        q.material.uniforms.map.value = null; renderer.setRenderTarget(was); renderer.autoClear = clear;
    }
    return {
        mesh: group, material, uniforms: u, tile: TILE, enter, begin() { for (const f of forms) f.n = 0; },
        put(p, slot, glow, fade, light) {
            const f = forms[light ? 1 : 0], data = f.data, o = f.n++ * FLOATS, b = p.body, c = p.dye; data[o] = p.x; data[o + 1] = p.y; data[o + 2] = p.z; data[o + 3] = p.yaw; data[o + 4] = p.row; data[o + 5] = slot; data[o + 6] = glow; data[o + 7] = fade;
            for (let i = 0; i < 8; i++) data[o + 8 + i] = c[i]; data[o + 16] = b.lum[0]; data[o + 17] = b.lum[1];
        },
        // Only what is used goes up; returns the triangles.
        end() { let s = 0; for (const f of forms) { f.g.instanceCount = f.n; f.mesh.visible = f.n > 0; if (f.n) { f.buffer.clearUpdateRanges(); f.buffer.addUpdateRange(0, f.n * FLOATS); f.buffer.needsUpdate = true; } s += f.n * f.corners / 3; } return s; },
        show(v) { for (const f of forms) f.mesh.visible = v; },
        get count() { return forms[0].n + forms[1].n; }, get draws() { return (forms[0].n ? 1 : 0) + (forms[1].n ? 1 : 0); },
        bytes: WIDTH * REST * bodies * 16 + cols * lines * (TILE * TILE * 4 + CLOTH * CLOTH * 2) * 4 / 3,
        dispose() { shape.dispose(); colour.dispose(); cloth.dispose(); for (const f of forms) f.g.dispose(); material.dispose(); if (paint) { paint.children[0].geometry.dispose(); paint.children[0].material.dispose(); paint = null; } }
    };
}
