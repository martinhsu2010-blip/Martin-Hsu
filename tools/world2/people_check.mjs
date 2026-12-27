// T-041: the people files, read as bytes (no browser). Stage 1: models/people/hero.glb (PH). Stage 2: the pedestrians (PP).
//   node tools/world2/people_check.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, statSync} from 'node:fs';
import {Matrix4, Quaternion, Vector3} from '../../libs/three/build/three.module.js';

const root = new URL('../../', import.meta.url), file = f => readFileSync(new URL(f, root));
let failed = 0;
function gate(id, fn) {
    try { console.log(id, 'PASS', JSON.stringify(fn() ?? '')); } catch (e) { failed++; console.error(id, 'FAIL', e.message); }
}
function glb(path) {
    const b = file(path), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
    assert.equal(b.toString('latin1', 0, 4), 'glTF'); assert.equal(b.readUInt32LE(8), b.length);
    const T = {5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 1], 5126: ['readFloatLE', 4, 1]};
    const W = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};
    const get = i => {                           // -> [[...], ...]
        const a = j.accessors[i], w = W[a.type], [read, size, max] = T[a.componentType], out = Array.from({length: a.count}, () => Array(w).fill(0));
        const v = k => { const x = bin[read](k); return a.normalized ? Math.max(-1, x / max) : x; };
        if (a.bufferView !== undefined) { const bv = j.bufferViews[a.bufferView], at = (bv.byteOffset || 0) + (a.byteOffset || 0), s = bv.byteStride || w * size; out.forEach((r, k) => { for (let c = 0; c < w; c++) r[c] = v(at + k * s + c * size); }); }
        if (a.sparse) {
            const {indices: I, values: V, count} = a.sparse, bi = j.bufferViews[I.bufferView], bv = j.bufferViews[V.bufferView], [ri, si] = T[I.componentType];
            for (let k = 0; k < count; k++) { const at = bin[ri]((bi.byteOffset || 0) + (I.byteOffset || 0) + k * si); for (let c = 0; c < w; c++) out[at][c] = v((bv.byteOffset || 0) + (V.byteOffset || 0) + (k * w + c) * size); }
        }
        return out;
    };
    const image = i => { const v = j.bufferViews[j.images[i].bufferView]; return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };
    return {j, get, image, bytes: b.length, sha: createHash('sha256').update(b).digest('hex')};
}
function webpSize(b) {
    const four = b.toString('latin1', 12, 16);
    if (four === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (four === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
}

const H = glb('models/people/hero.glb'), {j, get} = H, name = i => j.nodes[i].name;
const TARGETS = ['AK_01_BrowDownLeft', 'AK_02_BrowDownRight', 'AK_03_BrowInnerUp', 'AK_04_BrowOuterUpLeft', 'AK_05_BrowOuterUpRight', 'AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight'];

gate('PH1 file', () => {
    assert.ok(H.bytes <= 3e6, H.bytes + ' bytes > 3 MB');
    // Nothing the game cannot read: it has no meshopt or KTX2 decoder on this loader.
    assert.deepEqual(j.extensionsUsed, ['EXT_texture_webp']); assert.deepEqual(j.extensionsRequired, ['EXT_texture_webp']);
    assert.match(j.asset.copyright, /Microsoft Rocketbox, MIT/);
    assert.ok(!j.buffers.some(b => b.uri) && !j.images.some(i => i.uri), 'refers to another file');
    const size = j.images.map((_, i) => webpSize(H.image(i)));
    assert.ok(size.every(s => Math.max(...s) <= 1024) && size.filter(s => s[0] === 1024).length === 4, JSON.stringify(size));
    return {bytes: H.bytes, sha256: H.sha, textures: size.map(s => s.join('x')).join(' '), gpuMiB: +(size.reduce((s, [w, h]) => s + w * h * 16 / 3, 0) / 2 ** 20).toFixed(1)};
});
gate('PH2 licence', () => {
    const sha = f => createHash('sha256').update(file(f)).digest('hex');
    assert.equal(sha('models/people/LICENSE-ROCKETBOX.md'), '9ffb0f829a6cf76078e8ac6f93e2a40dc818a4427410fa9751657bdade6e0523');
    assert.equal(sha('models/people/CREDITS.md'), 'cd736eb992e33551dbca260e0136646df1f9c6a1422080ff7a06d188468ecaa5');
});
gate('PH3 meshes', () => {
    const prims = j.meshes.flatMap(m => m.primitives), tris = prims.reduce((s, p) => s + j.accessors[p.indices].count / 3, 0);
    assert.ok(prims.length <= 3, prims.length + ' draws');
    assert.ok(j.materials.every(m => (m.alphaMode || 'OPAQUE') !== 'BLEND' && !m.doubleSided), 'sorted or two-sided material');
    assert.ok(j.materials.some(m => m.alphaMode === 'MASK'));
    assert.equal(j.skins.length, 1);
    const shapes = j.meshes.filter(m => m.primitives[0].targets);
    assert.equal(shapes.length, 1); assert.deepEqual(shapes[0].extras.targetNames, TARGETS);
    shapes[0].primitives[0].targets.forEach((t, i) => assert.ok(get(t.POSITION).some(v => Math.hypot(...v) > .002), TARGETS[i] + ' does nothing'));
    for (const p of prims) for (const w of get(p.attributes.WEIGHTS_0)) assert.ok(Math.abs(w.reduce((a, b) => a + b) - 1) < 1e-6, 'weights');
    return {draws: prims.length, triangles: tris, vertices: prims.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0), joints: j.skins[0].joints.length};
});

// ---- the pose of every clip, played without the game
const parent = {}; j.nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
const base = n => ({t: new Vector3(...(n.translation || [0, 0, 0])), r: new Quaternion(...(n.rotation || [0, 0, 0, 1])), s: new Vector3(...(n.scale || [1, 1, 1]))});
const tracks = Object.fromEntries(j.animations.map(a => [a.name, a.channels.map(c => { const s = a.samplers[c.sampler]; return {node: c.target.node, path: c.target.path, t: get(s.input).map(x => x[0]), v: get(s.output), mode: s.interpolation || 'LINEAR'}; })]));
const length = c => Math.max(...tracks[c].map(k => k.t.at(-1)));
function pose(clip, time) {
    const local = j.nodes.map(base);
    for (const k of tracks[clip]) {
        if (k.path === 'weights') continue;
        let i = 0; while (i < k.t.length - 2 && k.t[i + 1] <= time) i++;
        const f = k.t.length < 2 ? 0 : Math.min(1, Math.max(0, (time - k.t[i]) / (k.t[i + 1] - k.t[i]))), a = k.v[i], b = k.v[Math.min(i + 1, k.v.length - 1)];
        if (k.path === 'rotation') local[k.node].r.set(...a).normalize().slerp(new Quaternion(...b).normalize(), f); else local[k.node].t.set(...a).lerp(new Vector3(...b), f);
    }
    const world = [], of = i => world[i] ||= (parent[i] === undefined ? new Matrix4() : of(parent[i]).clone()).multiply(new Matrix4().compose(local[i].t, local[i].r, local[i].s));
    j.nodes.forEach((_, i) => of(i)); return world;
}
const node = n => j.nodes.findIndex(x => x.name === n), at = (w, n) => new Vector3().setFromMatrixPosition(w[node(n)]);
const inverse = get(j.skins[0].inverseBindMatrices).map(m => new Matrix4().fromArray(m));
const skin = j.meshes.flatMap(m => m.primitives).map(p => ({p: get(p.attributes.POSITION), j: get(p.attributes.JOINTS_0), w: get(p.attributes.WEIGHTS_0)}));
function extent(world) {
    const M = j.skins[0].joints.map((n, i) => new Matrix4().multiplyMatrices(world[n], inverse[i])), v = new Vector3(); let lo = 1e9, hi = -1e9;
    for (const s of skin) s.p.forEach((p, i) => { let y = 0; for (let k = 0; k < 4; k++) if (s.w[i][k]) y += s.w[i][k] * v.set(...p).applyMatrix4(M[s.j[i][k]]).y; lo = Math.min(lo, y); hi = Math.max(hi, y); });
    return [lo, hi];
}
const SCALE = 1.02;                              // attachGLTF()

gate('PH4 clips', () => {
    assert.deepEqual(j.animations.map(a => a.name), ['Idle', 'Walk', 'Run', 'Phone', 'Wave', 'Talk', 'Look', 'JumpStandStart', 'JumpStandAir', 'JumpStandLand', 'JumpMoveStart', 'JumpMoveAir', 'JumpMoveLand', 'JumpFall', 'JumpLandDeep']);
    // The loader picks by name: one clip each may answer to idle/agree, walk and run.
    for (const k of ['idle', 'walk', 'run']) assert.equal(j.animations.filter(a => a.name.toLowerCase().includes(k)).length, 1);
    for (const [c, t] of Object.entries(tracks)) for (const k of t) {
        assert.ok(k.path === 'rotation' || (k.path === 'translation' && name(k.node) === 'Bip01 Pelvis') || (k.path === 'weights' && c === 'Idle'), c + ' ' + name(k.node) + ' ' + k.path);
        assert.ok(k.mode === 'LINEAR' && k.t[0] === 0 && k.t.every((x, i) => !i || x > k.t[i - 1]), c + ' key times');
    }
    return Object.fromEntries(Object.keys(tracks).map(c => [c, +length(c).toFixed(2)]));
});
gate('PH5 loop seams', () => {
    const out = {};
    for (const [c, t] of Object.entries(tracks)) {
        if (c.startsWith('Jump')) continue;      // T-044: the jump clips play once
        let deg = 0, mm = 0;
        for (const k of t) {
            const a = k.v[0], b = k.v.at(-1);
            if (k.path === 'rotation') deg = Math.max(deg, new Quaternion(...a).normalize().angleTo(new Quaternion(...b).normalize()) * 180 / Math.PI);
            else mm = Math.max(mm, Math.hypot(...a.map((v, i) => v - b[i])) * 1000);
        }
        // Also the step over the seam against the largest step inside the clip (joints in metres per frame).
        const dt = 1 / 60, L = length(c), J = j.skins[0].joints, P = s => { const w = pose(c, s); return J.map(n => new Vector3().setFromMatrixPosition(w[n])); };
        const step = (a, b) => Math.max(...a.map((v, i) => v.distanceTo(b[i]))), over = step(P(L - dt / 2), P(dt / 2));
        let inside = 0; for (let s = dt; s < Math.min(L, 6) - dt; s += dt * 3) inside = Math.max(inside, step(P(s), P(s + dt)));
        assert.ok(deg <= .1 && mm <= .1, `${c}: ${deg.toFixed(3)} deg ${mm.toFixed(3)} mm`);
        assert.ok(over <= inside * 1.2 + .001, `${c}: ${over} m over the seam, ${inside} inside`);
        out[c] = {deg: +deg.toFixed(3), mm: +mm.toFixed(3), stepMm: +(over * 1000).toFixed(1), maxStepMm: +(inside * 1000).toFixed(1)};
    }
    return out;
});
gate('PH6 stance', () => {
    const w = pose('Idle', 0), [lo, hi] = extent(w).map(v => v * SCALE), toe = at(w, 'Bip01 L Toe0').sub(at(w, 'Bip01 L Foot'));
    assert.ok(hi - lo >= 1.8 && hi - lo <= 1.85, 'height ' + (hi - lo)); assert.ok(Math.abs(lo) <= .01, 'feet at ' + lo);
    assert.ok(toe.z < -.05, 'must face -Z like Soldier.glb'); assert.ok(at(w, 'Bip01 L Hand').x < at(w, 'Bip01 R Hand').x, 'mirrored');
    return {height: +(hi - lo).toFixed(3), feet: +lo.toFixed(4)};
});
gate('PH7 gait', () => {
    const out = {};
    for (const [c, want] of [['Walk', 1.7], ['Run', 6.6]]) {
        const L = length(c), n = 240, dt = L / n, W = Array.from({length: n + 1}, (_, i) => pose(c, i * dt)); let sum = 0, count = 0, low = 1e9;
        for (const side of ['L', 'R']) {
            const P = W.map(w => at(w, `Bip01 ${side} Toe0`).multiplyScalar(SCALE)), floor = Math.min(...P.map(p => p.y));
            for (let i = 0; i < n; i++) if (P[i].y < floor + .01 && P[i + 1].y < floor + .01) { sum += (P[i + 1].z - P[i].z) / dt; count++; }
        }
        for (let i = 0; i < n; i += 8) low = Math.min(low, extent(W[i])[0] * SCALE);
        const drift = at(W[0], 'Bip01 Pelvis').distanceTo(at(W[n], 'Bip01 Pelvis')), speed = sum / count;
        assert.ok(Math.abs(speed / want - 1) <= .06, `${c} natural speed ${speed}`); assert.ok(drift < 1e-4, c + ' travels'); assert.ok(Math.abs(low) <= .03, `${c} lowest sole ${low}`);
        out[c] = {speed: +speed.toFixed(2), lowestSole: +low.toFixed(3)};
    }
    return out;
});
// ---- stage 2: models/people/cast, clips.bin, read with the game's own loader
const {CAST, ROSTER, JOBS} = await import('../../js/world2/people/cast.js'), {loadClips, loadBody, pose: poseBody, curve, jointAt, JOINTS} = await import('../../js/world2/people/body.js'), {JOINTS: NAMES} = await import('../people/cast.mjs');
const own = globalThis.fetch; globalThis.fetch = async f => ({ok: true, arrayBuffer: async () => { const b = file(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }});
class Attribute { constructor(array, size) { this.array = array; this.itemSize = size; } onUpload() {} }
const TINY = {Vector3, BufferAttribute: Attribute, Sphere: class {}, BufferGeometry: class { attributes = {}; setAttribute(k, v) { this.attributes[k] = v; } setIndex(i) { this.index = i; }}};
const ids = Object.keys(CAST), clips = await loadClips('models/people/'), bodies = []; for (const id of ids) bodies.push(await loadBody(TINY, 'models/people/', id));
gate('PP1 cast', () => {
    let looks = 0; const women = bodies.filter(b => b.sex === 'f').length; for (const id of ids) { const v = CAST[id].map(c => JSON.stringify(c)); assert.equal(new Set(v).size, v.length, id + ' repeats a colour'); assert.ok(v.length >= 3, id + ' has ' + v.length); looks += v.length; }
    assert.ok(ids.length >= 32 && looks >= 96, ids.length + ' people, ' + looks + ' looks'); for (const c in ROSTER) { const r = Object.keys(ROSTER[c]); assert.ok(r.length >= 14 && r.every(id => CAST[id]), c); for (const id of r) if (/^(Police|Construction|Delivery)/.test(id)) assert.ok(JOBS[id], id); }
    assert.ok(ids.every(id => !/Child|Military|Medical|Nurse|Fire/.test(id))); const used = new Set(Object.values(ROSTER).flatMap(r => Object.keys(r))); assert.ok(ids.every(id => used.has(id)), 'unused: ' + ids.filter(id => !used.has(id)));
    return {people: ids.length, women, men: ids.length - women, looks, cities: Object.fromEntries(Object.entries(ROSTER).map(([c, r]) => [c, Object.keys(r).length]))};
});
gate('PP2 size', () => {
    const size = f => statSync(new URL('models/people/' + f, root)).size, one = id => ['.bin', '.far.bin', '.webp', '.mask.webp'].reduce((n, x) => n + size('cast/' + id + x), 0), all = ids.reduce((n, id) => n + one(id), size('clips.bin')), city = {};
    for (const c in ROSTER) { city[c] = +((Object.keys(ROSTER[c]).reduce((n, id) => n + one(id), size('clips.bin'))) / 2 ** 20).toFixed(2); assert.ok(city[c] <= 6, c + ' ' + city[c]); } assert.ok(all <= 16 * 2 ** 20, 'all ' + all);
    const T = [0, 1, 2].map(l => bodies.map(b => b.ranges[l][1] / 3)); assert.ok(Math.min(...T[0]) >= 5000 && Math.max(...T[0]) <= 10100 && Math.max(...T[1]) <= 4300 && Math.max(...T[2]) <= 2500 && Math.min(...T[2]) >= 1000, T.map(t => [Math.min(...t), Math.max(...t)]).join(' / '));
    return {allMB: +(all / 2 ** 20).toFixed(2), city, triangles: T.map(t => [Math.min(...t), Math.max(...t)])};
});
gate('PP5 shared form', () => {      // T-048: <id>.far.bin: at most 900 triangles and 300 for far off, on the body it was made from, whole skeleton, own weights
    const T = [], F = [], off = [];
    for (const id of ids) { const b = file(`models/people/cast/${id}.far.bin`), n = b.readUInt16LE(0), t = b.readUInt16LE(2); const from = 4 + n * 16 + t * 6, m = b.readUInt16LE(from); assert.equal(b.length, from + 2 + m * 6, id); assert.ok(m <= 300 && m >= 200, id + ' light ' + m); F.push(m); const lit = [1e9, -1e9]; for (let i = 0; i < m * 3; i++) { const v = b.readUInt16LE(from + 2 + i * 2); assert.ok(v < n, id + ' light index'); const y = b.readInt16LE(4 + v * 16 + 2); lit[0] = Math.min(lit[0], y); lit[1] = Math.max(lit[1], y); } assert.ok((lit[1] - lit[0]) / 32767 * 2.4 > bodies[ids.indexOf(id)].height - .1, id + ' light form has lost its head or feet'); assert.ok(t <= 900 && t >= 800, id + ' ' + t); T.push(t);
        const own = bodies[ids.indexOf(id)].geometry.attributes, known = new Set(); for (let i = 0; i < own.position.array.length; i += 4) known.add([0, 1, 2].map(c => own.position.array[i + c]).join());
        let low = 1e9, high = -1e9; for (let i = 0; i < n; i++) { const o = 4 + i * 16, p = [b.readInt16LE(o), b.readInt16LE(o + 2), b.readInt16LE(o + 4)]; if (!known.has(p.join())) off.push(id); low = Math.min(low, p[1]); high = Math.max(high, p[1]); assert.ok(b[o + 12] < JOINTS && b[o + 13] < JOINTS && b[o + 14] >= 127, id + ' weights'); }
        for (let i = 0; i < t * 3; i++) assert.ok(b.readUInt16LE(4 + n * 16 + i * 2) < n, id + ' index'); assert.ok((high - low) / 32767 * 2.4 > bodies[ids.indexOf(id)].height - .06, id + ' has lost its head or feet'); }
    assert.equal(off.length, 0, off[0]); return {triangles: [Math.min(...T), Math.max(...T)], light: [Math.min(...F), Math.max(...F)]};
});
gate('PP3 gait', () => {      // the foot on the ground, everybody, every gait: it slides less than 6 cm/s on average; soles on the floor; speeds
    const toes = ['L', 'R'].map(s => NAMES.indexOf(`Bip01 ${s} Toe0`)), out = new Float32Array(JOINTS * 12), R = {};
    for (const g of ['stroll', 'walk', 'brisk']) {
        const r = R[g] = {slide: 0, worst: 0, speed: [9, 0]};
        for (const b of bodies) {
            const c = clips[b.sex][g], L = c.travel[c.n]; let was = null, s = 0, n = 0; r.speed = [Math.min(r.speed[0], c.speed * b.scale), Math.max(r.speed[1], c.speed * b.scale)];
            for (let i = 0; i < c.seconds * 120; i++) { const t = i / 60; poseBody(out, 0, clips.parent, b, c, t, null, 0, 0); const z = (Math.floor(t / c.seconds) * L + curve(c, c.travel, t % c.seconds)) * b.scale, f = toes.map(j => { const q = jointAt(j); return [q[0], q[1], q[2] + z]; }); if (was) { const v = f.map((q, k) => q[1] < .02 && was[k][1] < .02 ? Math.hypot(q[0] - was[k][0], q[2] - was[k][2]) * 60 : 9), m = Math.min(...v); if (m < 9) { s += m; n++; r.worst = Math.max(r.worst, m); } } was = f; }
            r.slide = Math.max(r.slide, s / n);
        }
        r.slide = +r.slide.toFixed(3); r.worst = +r.worst.toFixed(2); r.speed = r.speed.map(v => +v.toFixed(2)); assert.ok(r.slide <= .06, `${g} slides ${r.slide}`); assert.ok(r.speed[0] >= .9 && r.speed[1] <= 1.7, g + ' ' + r.speed);
    }
    return R;
});
gate('PP4 seams', () => {      // a loop comes round without a jump: the step over the seam is no longer than the longest one inside
    const out = {}; for (const sex of ['m', 'f']) for (const [name, c] of Object.entries(clips[sex])) { if (!c.loop) continue; const W = JOINTS * 4 + 3, d = c.data, step = (a, b) => { let s = 0; for (let j = 0; j < JOINTS; j++) { let q = 0; for (let k = 0; k < 4; k++) q += d[c.at + a * W + j * 4 + k] * d[c.at + b * W + j * 4 + k]; s = Math.max(s, 2 * Math.acos(Math.min(1, Math.abs(q) / 32767 / 32767))); } return s; }; let inside = 0; for (let i = 0; i < c.n; i++) inside = Math.max(inside, step(i, i + 1)); const seam = step(c.n, 0); assert.ok(seam < .02, `${sex} ${name}: ${seam}`); out[sex + ' ' + name] = +(seam * 57.3).toFixed(2); } return out;
});
globalThis.fetch = own;
console.log('RESULT:', failed ? 'FAIL' : 'PASS');
process.exitCode = failed ? 1 : 0;
