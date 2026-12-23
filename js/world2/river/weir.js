// T-032 L3b-1: the weir where the old river drops into the great one: a fan of eight steps between paved
// terraces, its white water and its mist, and the boulders and reeds of the natural shores beside it.
import { LAYER } from '../cbd/plan.js';
import { mat, plain } from '../cbd/geometry.js';
import { WEIR, SHORE, fan, weirSide } from './plan.js';
import { COPE, CREAM, PAVE, KERB, ROCK, MOSS, SLATE, LICHEN, hash, boulder, reeds, along } from './stone.js';

export function* weirSteps(g, s, low) { yield* weir(g, s, low); yield* rocks(s, low); }
export function weirChunks(at) {
    const c = at('W', -585, 440);
    c.pts.push([-600, 380], [-530, 520], [-600, 480], [-540, 350]);
    c.fine.push(g => { const P = []; for (const [S, n] of [[SHORE.N, 9], [SHORE.S, 14]]) for (let k = 0; k < n; k++) { const [x, z, nx, nz] = along(S, (k + 0.3) / n); P.push([x + nx * (0.4 + hash(k) * 1.4), z + nz * (0.4 + hash(k) * 1.4)]); } reeds(g, P); });
}

// ---- the weir
function* weir(g, s, low) {
    const n = low ? 14 : 24, at = (r, k, y) => { const [x, z] = fan(r, WEIR.half * (k / n * 2 - 1)); return [x, y, z]; };
    for (let j = 0; j < WEIR.steps; j++) {
        const r = WEIR.r0 + j * WEIR.tread, y = WEIR.lip - WEIR.rise * j, r1 = r + WEIR.tread, lo = y - WEIR.rise;
        for (let k = 0; k < n; k++) {
            if (!j) s.quad(at(r - 1.4, k, y), at(r - 1.4, k + 1, y), at(r, k + 1, y), at(r, k, y), ROCK);
            // Every riser is broken by stones that stand a little proud, so the water does not fall as one ruled line.
            const e = 0.16 * hash(k * 3 + j * 17);
            s.quad(at(r + e, k + 1, lo), at(r + e, k, lo), at(r + e, k, y), at(r + e, k + 1, y), j > 5 ? MOSS : ROCK);
            s.quad(at(r, k, lo), at(r, k + 1, lo), at(r1, k + 1, lo), at(r1, k, lo), j > 5 ? MOSS : ROCK);
        }
        // Blocks on the treads split the sheet of water.
        if (j && j < 7) for (let k = 0; k < (low ? 4 : 9); k++) { const a = WEIR.half * (hash(j * 31 + k) * 1.9 - 0.95), q = r + 1.6 + 1.8 * hash(j * 7 + k * 5), [x, z] = fan(q, a), h = 0.16 + 0.2 * hash(k + j * 13); s.cylinder(x, lo - 0.1, z, 0.55 + 0.4 * hash(k * 9 + j), 0.3 + 0.25 * hash(k + 5), h + 0.1, 6, k % 3 ? ROCK : MOSS, true, k); }
    }
    yield;
    // Cheeks and terraces: a paved ramp beside the steps, stone towards the water.
    for (const q of [-1, 1]) {
        const m = low ? 5 : 9, P = (r, e, y) => { const [x, z] = fan(r, q * (WEIR.half + e / r)); return [x, y, z]; }, quad = (a, b, c, d, w) => q < 0 ? s.quad(a, b, c, d, w) : s.quad(b, a, d, c, w), pave = (a, b, c, d, w) => q < 0 ? g.quad(a, b, c, d, w) : g.quad(b, a, d, c, w);
        for (let k = 0; k < m; k++) {
            const r0 = 43 + 43 * k / m, r1 = 43 + 43 * (k + 1) / m, y0 = weirSide(r0), y1 = weirSide(r1);
            pave(P(r0, 0.6, y0), P(r1, 0.6, y1), P(r1, WEIR.side - 0.5, y1), P(r0, WEIR.side - 0.5, y0), PAVE); pave(P(r0, WEIR.side - 0.5, y0), P(r1, WEIR.side - 0.5, y1), P(r1, WEIR.side + 0.6, y1 - 0.3), P(r0, WEIR.side + 0.6, y0 - 0.3), KERB);
            quad(P(r1, 0, y1 + 0.45), P(r0, 0, y0 + 0.45), P(r0, 0, y0 - 5), P(r1, 0, y1 - 5), ASH2); quad(P(r0, 0, y0 + 0.45), P(r1, 0, y1 + 0.45), P(r1, 0.6, y1 + 0.45), P(r0, 0.6, y0 + 0.45), COPE); quad(P(r0, 0.6, y0 + 0.45), P(r1, 0.6, y1 + 0.45), P(r1, 0.6, y1 - 0.05), P(r0, 0.6, y0 - 0.05), COPE);
        }
        const y = weirSide(86); quad(P(86, 0, y + 0.45), P(86, 0, -1.4), P(86, WEIR.side + 0.6, -1.4), P(86, WEIR.side + 0.6, y - 0.3), ASH2);
        // A drum with a bowl of flowers ends each cheek.
        const [x, z] = fan(86.2, q * (WEIR.half + 0.3 / 86)); s.cylinder(x, -1.4, z, 1.1, 1.0, y + 2.3, 10, COPE); s.cylinder(x, y + 0.9, z, 0.35, 0.95, 0.6, 10, CREAM); s.cylinder(x, y + 1.45, z, 0.85, 0.4, 0.45, 8, mat(LAYER.FLOWERS, 0xffd9c0, 12));
        yield;
        const [u, w] = fan(43.5, q * (WEIR.half + 0.3 / 43.5)); s.cylinder(u, 2.5, w, 1.1, 1.0, 2.7, 10, COPE); s.cylinder(u, 5.2, w, 0.35, 0.95, 0.6, 10, CREAM); s.cylinder(u, 5.75, w, 0.85, 0.4, 0.45, 8, mat(LAYER.FLOWERS, 0xffffff, 12));
    }
}
const ASH2 = mat(LAYER.ASHLAR, 0xaaa291, 36);
// Boulders and reeds along the natural shores.
function* rocks(s, low) {
    const N = low ? 16 : 34;
    for (const [P, seed] of [[SHORE.N, 3], [SHORE.S, 50]]) for (let k = 0; k < N; k++) {
        if (k % 6 === 5) yield;
        const [x, z, nx, nz] = along(P, (k + 0.5 * hash(seed + k)) / N), d = (hash(seed + k * 3) - 0.35) * 5, r = 0.5 + 1.2 * hash(seed + k * 7) ** 2;
        boulder(s, x + nx * d, -0.45, z + nz * d, r * 1.1, 0.55 + r * 0.75, k * 1.3 + seed, k % 3 ? SLATE : LICHEN);
    }
    for (const q of [-1, 1]) for (let k = 0; k < (low ? 4 : 9); k++) { const [x, z] = fan(WEIR.r1 + 1.5 + 5 * hash(k + 9 * q + 20), q * WEIR.half * (0.45 + 0.5 * hash(k * 5 + q + 40))), r = 0.6 + 0.8 * hash(k * 11 + q); boulder(s, x, -0.7, z, r * 1.2, 0.8 + r * 0.8, k + q, k % 2 ? SLATE : LICHEN); }
}


// ---- its water. The pool above the crest continues the ribbon of the old river (../water.js FLOW_*); then a
// thin sheet over every tread and riser with a shader of its own: strands that run down the flow, white where
// it falls, thin and green on the treads so that the stone shows through.
const N = 28;
function sheetGeometry(T, rows, arc = 0) {
    const pos = [], norm = [], uv = [], alpha = [], rapid = [], idx = [];
    rows.forEach(([at, a, foam, out, up, solid = 1], j) => {
        for (let i = 0; i <= N; i++) {
            const s = i / N * 2 - 1, p = at(s), t = WEIR.phi + s * WEIR.half;
            pos.push(...p); norm.push(out * Math.cos(t), up, out * Math.sin(t)); uv.push(arc + a, arc ? s * 0.86 : s * WEIR.half * 62); alpha.push(solid); rapid.push(foam);
            if (i < N && j < rows.length - 1) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
        }
    });
    const g = new T.BufferGeometry();
    for (const [name, a, n] of [['position', pos, 3], ['normal', norm, 3], ['uv', uv, 2], ['alpha', alpha, 1], ['rapid', rapid, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(a, n));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
}
const VERT = `
attribute float alpha, rapid;
varying vec3 vWorld, vNorm;
varying vec2 vUvw;
varying float vAlpha, vFoam;
#include <common>
#include <fog_pars_vertex>
void main() {
    vWorld = position; vNorm = normal; vUvw = uv; vAlpha = alpha; vFoam = rapid;
    vec4 mvPosition = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}`;
const FRAG = `
uniform sampler2D uRipple;
uniform vec3 uSunDir, uSunCol, uSky, uHorizon;
uniform float uTime, uNight;
varying vec3 vWorld, vNorm;
varying vec2 vUvw;
varying float vAlpha, vFoam;
#include <common>
#include <fog_pars_fragment>
void main() {
    float a = texture2D(uRipple, vec2(vUvw.y / 11.0, (vUvw.x - uTime * 2.3) / 31.0)).b, b = texture2D(uRipple, vec2(vUvw.y / 3.7 + 0.3, (vUvw.x - uTime * 3.0) / 12.0)).b, c = texture2D(uRipple, vec2(vUvw.y / 1.3, (vUvw.x - uTime * 3.4) / 5.0)).b;
    float strands = a * 0.38 + b * 0.36 + c * 0.26, white = smoothstep(0.88 - 0.62 * vFoam, 1.02 - 0.42 * vFoam, strands);
    vec3 V = normalize(cameraPosition - vWorld), Nn = normalize(vNorm);
    float g = 1.0 - clamp(dot(Nn, V), 0.0, 1.0), day = max(uSunDir.y, 0.0), lit = max(dot(Nn, uSunDir), 0.0);
    vec3 col = vec3(0.045, 0.205, 0.190) * (uSky * 0.7 + uSunCol * (0.12 + 0.5 * day)) * (0.75 + 0.6 * b);
    col = mix(col, uHorizon * vec3(0.75, 0.92, 0.96), 0.55 * g * g * g);
    vec3 foam = vec3(0.70, 0.79, 0.79) * (uSky * (0.55 + 0.35 * Nn.y) + uSunCol * (0.10 + 0.5 * lit) + vec3(0.06, 0.045, 0.03) * uNight) * (0.72 + 0.55 * c);
    gl_FragColor = vec4(mix(col, foam, white), vAlpha * mix(0.52, 0.96, max(white, 0.7 * g * g)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float haze = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze * 0.62);
}`;
function rowsOf(heightAt, centre, width) {
    const line = s => { const z = centre(WEIR.from) + s * width(WEIR.from); return [WEIR.from, heightAt(WEIR.from, z) + 0.25, z]; }, crest = (r, y) => s => { const [x, z] = fan(r, s * WEIR.half); return [x, y, z]; };
    const lip = WEIR.lip + 0.16, brink = crest(WEIR.r0 - 0.3, lip), pool = [[line, 0, 0, 0, 1]], fall = [[brink, 0, 0.15, 0.2, 0.98]];
    for (const k of [0.33, 0.66]) pool.push([s => { const a = line(s), b = crest(WEIR.r0, lip)(s); return a.map((v, i) => v + (b[i] - v) * k); }, 14 * k, 0.1 * k, 0, 1]);
    pool.push([brink, 21, 0.2, 0.2, 0.98]);
    for (let k = 0; k < WEIR.steps; k++) {
        const r = WEIR.r0 + k * WEIR.tread, y = WEIR.lip - WEIR.rise * (k + 1) + 0.10, d = 1 + k * 5;
        fall.push([crest(r + 0.20, y + WEIR.rise), d, 0.72, 0.5, 0.86], [crest(r + 0.74, y + 0.04), d + 0.9, 1, 0.75, 0.66], [crest(r + 1.7, y), d + 1.9, 0.86, 0.1, 1], [crest(r + WEIR.tread - 0.25, y), d + 4.4, 0.42, 0.1, 1]);
    }
    fall.push([crest(WEIR.r1 + 1.6, 0.03), 41, 0.9, 0, 1, 0]);
    return [pool, fall];
}
function mistMesh(T, material) {
    const n = 26, quad = new T.PlaneGeometry(1, 1), meta = new Float32Array(n * 4), rnd = ((k) => () => hash(++k))(400), m = new T.Matrix4();
    const mesh = new T.InstancedMesh(quad, material, n);
    for (let i = 0; i < n; i++) { const [x, z] = fan(WEIR.r1 - 5 + rnd() * 9, (rnd() * 2 - 1) * WEIR.half * 0.95); mesh.setMatrixAt(i, m.makeTranslation(x, 0.5 + rnd() * 0.8, z)); meta.set([i / n, 0.10 + rnd() * 0.12, 1.6 + rnd() * 2.2, 4 + rnd() * 4.5], i * 4); }
    quad.setAttribute('aMist', new T.InstancedBufferAttribute(meta, 4));
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius += 9;
    return mesh;
}

// The materials of the cascade and its mist; like those of the city they outlive a disposal.
export function weirMaterials(T, shared, water) {
    const uniforms = { ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime: water.shared.uTime, uRipple: { value: null } };
    for (const k of ['uSunDir', 'uSunCol', 'uSky', 'uHorizon', 'uNight']) uniforms[k] = shared[k];
    return {
        fall: new T.ShaderMaterial({ name: 'W2 river weir', uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true }),
        mist: new T.ShaderMaterial({ name: 'W2 river mist', uniforms: water.shared.makeUniforms(), vertexShader: water.shared.mist.vertexShader, fragmentShader: water.shared.mist.fragmentShader.replace('puff * vFade', 'puff * vFade * 0.5'), transparent: true, depthWrite: false, fog: true })
    };
}
// Pool, cascade and mist.
export function weirWater({ T, heightAt, water, materials, centre, width }) {
    const [pool, fall] = rowsOf(heightAt, centre, width);
    const meshes = [new T.Mesh(sheetGeometry(T, pool, water.shared.arc), water.shared.flowMat), new T.Mesh(sheetGeometry(T, fall), materials.fall), mistMesh(T, materials.mist)];
    meshes.forEach((m, i) => { m.name = 'W2 river ' + ['pool', 'weir', 'mist'][i]; m.renderOrder = i < 2 ? 1 : 2; });
    return meshes;
}
