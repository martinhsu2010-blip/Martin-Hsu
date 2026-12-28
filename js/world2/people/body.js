// T-041 stage 2: the bodies of the pedestrians. A person is one mesh with one material and one atlas; the skeletons of all
// people are worked out here (34 joints each, no scene graph) and go to the GPU as one small float texture, a row a person.
// Files: tools/people/build_people.mjs.
export const JOINTS = 34, POS = 2.4;
const W = JOINTS * 4 + 3, ROW = JOINTS * 3;

const open = async url => { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); return r.arrayBuffer(); };
const split = buffer => { const n = new Uint32Array(buffer, 0, 1)[0]; return [JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), 4 + n]; };

// ---- clips: both skeletons, 16-bit rotations against the parent joint, the pelvis against the person
export async function loadClips(base) {
    const buffer = await open(base + 'clips.bin'), [head, from] = split(buffer), data = new Int16Array(buffer, from), out = { bytes: buffer.byteLength, parent: Int8Array.from(head.parent) };
    for (const sex of ['m', 'f']) { const s = out[sex] = {}; for (const [name, c] of Object.entries(head.sexes[sex].clips)) s[name] = { ...c, name, data, seconds: c.n / c.fps, travel: c.travel && Float32Array.from(c.travel), turn: c.turn && Float32Array.from(c.turn), speed: c.travel ? c.travel[c.n] * c.fps / c.n : 0 }; }
    return out;
}
// Value of a curve of a clip (metres gone, radians turned) at `t` seconds.
export function curve(c, a, t) { const f = Math.max(0, Math.min(c.n, t * c.fps)), i = Math.min(c.n - 1, f | 0); return a[i] + (a[i + 1] - a[i]) * (f - i); }

// ---- a person's file: vertices, three index lists behind each other, skeleton, soles
export async function loadBody(T, base, id) {
    const buffer = await open(base + 'cast/' + id + '.bin'), [h, from] = split(buffer), n = h.count; let at = from;
    const take = (A, k) => { const a = new A(buffer, at, k); at += a.byteLength; return a; };
    const place = take(Int16Array, n * 4), normal = take(Int8Array, n * 4), uv = take(Uint16Array, n * 2), joint = take(Uint8Array, n * 4), weight = take(Uint8Array, n * 4);
    const total = h.lods.reduce((a, b) => a + b, 0), index = new Uint16Array(total), ranges = []; let o = 0;
    for (const k of h.lods) { index.set(take(Uint16Array, k), o); if (k & 1) at += 2; ranges.push([o, k]); o += k; }
    const g = new T.BufferGeometry(), A = (name, a, k, norm) => g.setAttribute(name, new T.BufferAttribute(a, k, norm));
    A('position', place, 4, true); g.setAttribute('aPlace', g.attributes.position); A('normal', normal, 4, true); A('uv', uv, 2, true); A('aJoint', joint, 4, false); A('aWeight', weight, 4, true);
    g.setIndex(new T.BufferAttribute(index, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.25);
    // The arrays live on the GPU only; the file's buffer can go.
    for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; });
    const rest = new Float32Array(JOINTS * 3), bind = new Float32Array(JOINTS * 12);
    for (let i = 0; i < JOINTS; i++) { rest.set(h.joints[i].slice(0, 3), i * 3); const m = h.bind[i]; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) bind[i * 12 + r * 4 + c] = m[c * 4 + r]; }
    return { id, sex: h.sex, geometry: g, ranges, rest, bind, scale: h.scale, height: h.height, lift: h.lift, sit: h.sit, mean: h.mean, bytes: buffer.byteLength };
}

// ---- the pose of a person: up to two clips mixed; writes 34 matrices of 3 x 4 into `out`
const world = new Float32Array(JOINTS * 12), A = new Float32Array(W), B = new Float32Array(W);
function read(c, t, to) {
    let f = t * c.fps; if (c.loop) { f %= c.n; if (f < 0) f += c.n; } else f = f < 0 ? 0 : f > c.n ? c.n : f;
    const i = Math.min(c.n - 1, f | 0), k = f - i, d = c.data, p = c.at + i * W, q = p + W;
    for (let j = 0; j < W; j++) { const a = d[p + j]; to[j] = a + (d[q + j] - a) * k; }
}
export function pose(out, at, parent, body, a, ta, b, tb, mix) {
    read(a, ta, A); let lift = body.lift[a.name];
    if (b && mix > 0) {
        read(b, tb, B); lift += (body.lift[b.name] - lift) * mix; const e = 1 - mix;
        for (let j = 0; j < JOINTS * 4; j += 4) { const s = A[j] * B[j] + A[j + 1] * B[j + 1] + A[j + 2] * B[j + 2] + A[j + 3] * B[j + 3] < 0 ? -mix : mix; A[j] = A[j] * e + B[j] * s; A[j + 1] = A[j + 1] * e + B[j + 1] * s; A[j + 2] = A[j + 2] * e + B[j + 2] * s; A[j + 3] = A[j + 3] * e + B[j + 3] * s; }
        for (let j = W - 3; j < W; j++) A[j] = A[j] * e + B[j] * mix;
    }
    const { rest, bind } = body, u = body.scale * 2 / 32767;
    for (let j = 0; j < JOINTS; j++) {
        let x = A[j * 4], y = A[j * 4 + 1], z = A[j * 4 + 2], w = A[j * 4 + 3]; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); x *= l; y *= l; z *= l; w *= l;
        const r0 = 1 - 2 * (y * y + z * z), r1 = 2 * (x * y - w * z), r2 = 2 * (x * z + w * y), r4 = 2 * (x * y + w * z), r5 = 1 - 2 * (x * x + z * z), r6 = 2 * (y * z - w * x), r8 = 2 * (x * z - w * y), r9 = 2 * (y * z + w * x), r10 = 1 - 2 * (x * x + y * y), o = j * 12, p = parent[j];
        if (p < 0) { world[o] = r0; world[o + 1] = r1; world[o + 2] = r2; world[o + 3] = A[W - 3] * u; world[o + 4] = r4; world[o + 5] = r5; world[o + 6] = r6; world[o + 7] = A[W - 2] * u + lift; world[o + 8] = r8; world[o + 9] = r9; world[o + 10] = r10; world[o + 11] = A[W - 1] * u; }
        else {
            const tx = rest[j * 3], ty = rest[j * 3 + 1], tz = rest[j * 3 + 2], q = p * 12;
            for (let r = 0; r < 12; r += 4) { const m0 = world[q + r], m1 = world[q + r + 1], m2 = world[q + r + 2]; world[o + r] = m0 * r0 + m1 * r4 + m2 * r8; world[o + r + 1] = m0 * r1 + m1 * r5 + m2 * r9; world[o + r + 2] = m0 * r2 + m1 * r6 + m2 * r10; world[o + r + 3] = m0 * tx + m1 * ty + m2 * tz + world[q + r + 3]; }
        }
        for (let r = 0; r < 12; r += 4) { const m0 = world[o + r], m1 = world[o + r + 1], m2 = world[o + r + 2], b0 = bind, k = o, t = at + o + r; out[t] = m0 * b0[k] + m1 * b0[k + 4] + m2 * b0[k + 8]; out[t + 1] = m0 * b0[k + 1] + m1 * b0[k + 5] + m2 * b0[k + 9]; out[t + 2] = m0 * b0[k + 2] + m1 * b0[k + 6] + m2 * b0[k + 10]; out[t + 3] = m0 * b0[k + 3] + m1 * b0[k + 7] + m2 * b0[k + 11] + world[o + r + 3]; }
    }
}
// T-055 (fall.js): the last pose once more, after `change` has moved its joints.
export function again(out, at, body, change) {
    change(world); const { bind } = body;
    for (let o = 0; o < JOINTS * 12; o += 12) for (let r = 0; r < 12; r += 4) { const m0 = world[o + r], m1 = world[o + r + 1], m2 = world[o + r + 2], t = at + o + r; for (let c = 0; c < 4; c++) out[t + c] = m0 * bind[o + c] + m1 * bind[o + 4 + c] + m2 * bind[o + 8 + c]; out[t + 3] += world[o + r + 3]; }
}
// Where a joint of the last pose is, in the person's own axes (tests, props).
export const jointAt = (j, out = [0, 0, 0]) => { out[0] = world[j * 12 + 3]; out[1] = world[j * 12 + 7]; out[2] = world[j * 12 + 11]; return out; };

// ---- the texture of all skeletons
export function createBones(T, rows) {
    const data = new Float32Array(ROW * 4 * rows), texture = new T.DataTexture(data, ROW, rows, T.RGBAFormat, T.FloatType);
    texture.minFilter = texture.magFilter = T.NearestFilter; texture.generateMipmaps = false; texture.needsUpdate = true;
    return { data, texture, row: i => i * ROW * 4 };
}

// ---- pictures
// options.resize is decoded off the main thread; a browser that does not know it gives the full size, which works as well.
export async function picture(blob, size) {
    try { return await createImageBitmap(blob, { resizeWidth: size, resizeHeight: size, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
    catch (_) { return createImageBitmap(blob); }
}
export function texture(T, bitmap, colour, sharp = 1) {
    const t = new T.Texture(bitmap); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = sharp;
    t.size = bitmap.width; t.onUpdate = () => { bitmap.close?.(); t.onUpdate = null; }; t.needsUpdate = true; return t;
}

// ---- material
// Who comes or goes far away does it pixel by pixel.
export const FADE = `
bool faded( float k ) { return k < 0.999 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) >= k; }`;
const VERTEX = `
attribute vec4 aPlace; attribute vec4 aJoint; attribute vec4 aWeight;
uniform highp sampler2D uBones; uniform float uRow; uniform float uBlink;
void bone( float j, float w, inout vec4 a, inout vec4 b, inout vec4 c ) { if ( w <= 0.0 ) return; int x = int( j + 0.5 ) * 3, y = int( uRow + 0.5 ); a += w * texelFetch( uBones, ivec2( x, y ), 0 ); b += w * texelFetch( uBones, ivec2( x + 1, y ), 0 ); c += w * texelFetch( uBones, ivec2( x + 2, y ), 0 ); }
void skin( out vec4 a, out vec4 b, out vec4 c ) { a = b = c = vec4( 0.0 ); bone( aJoint.x, aWeight.x, a, b, c ); bone( aJoint.y, aWeight.y, a, b, c ); bone( aJoint.z, aWeight.z, a, b, c ); bone( aJoint.w, aWeight.w, a, b, c ); }
`;
const PLACE = `vec4 place = vec4( aPlace.xyz * ${POS.toFixed(1)}, 1.0 ); place.y += aPlace.w * ${POS.toFixed(1)} * uBlink;`;
// The player's headlights are a very strong spot light, made for the road: on people it is held down, or they shine white.
export const spotCap = T => T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', '$& directLight.color = min( directLight.color, vec3( 1.5 ) );');

export function createMaterial(T, bones) {
    const u = { uBones: { value: bones.texture }, uRow: { value: 0 }, uBlink: { value: 0 }, uPeople: { value: null }, uMask: { value: null }, uTop: { value: new T.Vector4() }, uLow: { value: new T.Vector4() }, uMean: { value: new T.Vector2(1, 1) }, uFade: { value: 1 }, uGlow: { value: new T.Color(0, 0, 0) } };
    const m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.name = 'W2 person'; m.people = u;
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPerson;' + VERTEX)
            .replace('#include <beginnormal_vertex>', 'vec4 k0, k1, k2; skin( k0, k1, k2 ); vec3 objectNormal = vec3( dot( k0.xyz, normal ), dot( k1.xyz, normal ), dot( k2.xyz, normal ) );')
            .replace('#include <begin_vertex>', PLACE + ' vec3 transformed = vec3( dot( k0, place ), dot( k1, place ), dot( k2, place ) ); vPerson = uv;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vPerson; uniform sampler2D uPeople; uniform sampler2D uMask; uniform vec4 uTop; uniform vec4 uLow; uniform vec2 uMean; uniform vec3 uGlow; uniform float uFade;${FADE}
vec3 dye( vec3 c, vec4 to, float mean, float k ) { float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); return mix( c, to.rgb * clamp( ( l + 0.05 ) / ( mean + 0.05 ), 0.0, 2.4 ), k * to.a ); }`)
            .replace('#include <map_fragment>', `if ( faded( uFade ) ) discard; vec4 own = texture2D( uPeople, vPerson ); if ( own.a < 0.42 ) discard;
	vec2 cloth = texture2D( uMask, vPerson ).rg; own.rgb = dye( dye( own.rgb, uTop, uMean.x, cloth.r ), uLow, uMean.y, cloth.g ); diffuseColor.rgb = own.rgb * 0.975 + 0.022;      // no cloth is quite black`)
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uGlow;')
            .replace('#include <lights_fragment_begin>', spotCap(T));
    };
    m.customProgramCacheKey = () => 'w2-person';
    return m;
}
export function createDepth(T, bones, row) {
    const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.name = 'W2 person shadow';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uBones: { value: bones.texture }, uRow: row, uBlink: { value: 0 } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERTEX).replace('#include <begin_vertex>', 'vec4 k0, k1, k2; skin( k0, k1, k2 ); ' + PLACE + ' vec3 transformed = vec3( dot( k0, place ), dot( k1, place ), dot( k2, place ) );'); };
    m.customProgramCacheKey = () => 'w2-person-shadow';
    return m;
}
