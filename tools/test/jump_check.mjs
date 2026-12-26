// T-044: offline verification of models/people/hero.glb jump clips, invariance against main,
// foot grounding in crouch/landing clips, and CMU attribution.
//   node tools/test/jump_check.mjs [--base REF]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {Matrix4, Quaternion, Vector3} from '../../libs/three/build/three.module.js';

const root = new URL('../../', import.meta.url);
const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const baseRef = baseIdx >= 0 ? args[baseIdx + 1] : 'main';
const sha = b => createHash('sha256').update(b).digest('hex');

let failed = 0;
function gate(id, fn) {
    try { console.log(id, 'PASS', JSON.stringify(fn() ?? '')); }
    catch (e) { failed++; console.error(id, 'FAIL', e.message); }
}

function parseGlb(b) {
    const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
    assert.equal(b.toString('latin1', 0, 4), 'glTF');
    assert.equal(b.readUInt32LE(8), b.length);
    const T = {
        5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767],
        5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 1], 5126: ['readFloatLE', 4, 1],
    };
    const W = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};
    const get = i => {
        const a = j.accessors[i], w = W[a.type], [read, size, max] = T[a.componentType];
        const out = Array.from({length: a.count}, () => Array(w).fill(0));
        const val = k => { const x = bin[read](k); return a.normalized ? Math.max(-1, x / max) : x; };
        if (a.bufferView !== undefined) {
            const bv = j.bufferViews[a.bufferView], at = (bv.byteOffset || 0) + (a.byteOffset || 0), s = bv.byteStride || w * size;
            out.forEach((r, k) => { for (let c = 0; c < w; c++) r[c] = val(at + k * s + c * size); });
        }
        if (a.sparse) {
            const {indices: I, values: V, count} = a.sparse;
            const bi = j.bufferViews[I.bufferView], bv = j.bufferViews[V.bufferView], [ri, si] = T[I.componentType];
            for (let k = 0; k < count; k++) {
                const at = bin[ri]((bi.byteOffset || 0) + (I.byteOffset || 0) + k * si);
                for (let c = 0; c < w; c++) out[at][c] = val((bv.byteOffset || 0) + (V.byteOffset || 0) + (k * w + c) * size);
            }
        }
        return out;
    };
    const image = i => {
        const v = j.bufferViews[j.images[i].bufferView];
        return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    };
    return {j, get, image, bytes: b.length, sha: sha(b)};
}

function arrEqual(a, b, eps = 1e-6) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i].length !== b[i].length) return false;
        for (let c = 0; c < a[i].length; c++) if (Math.abs(a[i][c] - b[i][c]) > eps) return false;
    }
    return true;
}

const headBuf = readFileSync(new URL('models/people/hero.glb', root));
let baseBuf;
try {
    baseBuf = execFileSync('git', ['show', `${baseRef}:models/people/hero.glb`], {cwd: root, maxBuffer: 10e6});
} catch {
    baseBuf = execFileSync('git', ['show', 'origin/main:models/people/hero.glb'], {cwd: root, maxBuffer: 10e6});
}
const H = parseGlb(headBuf), B = parseGlb(baseBuf);
const OLD_CLIPS = ['Idle', 'Walk', 'Run', 'Phone', 'Wave', 'Talk', 'Look'];
const NEW_CLIPS = ['JumpStandStart', 'JumpStandAir', 'JumpStandLand', 'JumpMoveStart', 'JumpMoveAir', 'JumpMoveLand', 'JumpFall', 'JumpLandDeep'];

gate('JA1 file budget & extensions', () => {
    assert.ok(H.bytes <= 2e6, `${H.bytes} bytes > 2,000,000`);
    assert.deepEqual(H.j.extensionsUsed, ['EXT_texture_webp']);
    assert.deepEqual(H.j.extensionsRequired, ['EXT_texture_webp']);
    return {bytes: H.bytes, deltaBytes: H.bytes - B.bytes, sha256: H.sha};
});

gate('JA2 mesh, textures, skin unchanged vs main', () => {
    assert.equal(H.j.images.length, B.j.images.length, 'image count');
    for (let i = 0; i < B.j.images.length; i++) {
        assert.equal(sha(H.image(i)), sha(B.image(i)), `image ${i} changed`);
    }
    assert.equal(H.j.meshes.length, B.j.meshes.length, 'mesh count');
    for (let m = 0; m < B.j.meshes.length; m++) {
        assert.equal(H.j.meshes[m].name, B.j.meshes[m].name);
        const hp = H.j.meshes[m].primitives, bp = B.j.meshes[m].primitives;
        assert.equal(hp.length, bp.length);
        for (let p = 0; p < bp.length; p++) {
            assert.ok(arrEqual(H.get(hp[p].indices), B.get(bp[p].indices), 0), `mesh ${m} indices`);
            for (const attr of Object.keys(bp[p].attributes)) {
                assert.ok(arrEqual(H.get(hp[p].attributes[attr]), B.get(bp[p].attributes[attr]), 1e-6), `mesh ${m} ${attr}`);
            }
            const ht = hp[p].targets || [], bt = bp[p].targets || [];
            assert.equal(ht.length, bt.length, 'morph target count');
            for (let t = 0; t < bt.length; t++) {
                assert.ok(arrEqual(H.get(ht[t].POSITION), B.get(bt[t].POSITION), 1e-6), `mesh ${m} target ${t}`);
            }
        }
    }
    assert.equal(H.j.skins.length, B.j.skins.length);
    assert.deepEqual(H.j.skins[0].joints.map(i => H.j.nodes[i].name), B.j.skins[0].joints.map(i => B.j.nodes[i].name));
    assert.ok(arrEqual(H.get(H.j.skins[0].inverseBindMatrices), B.get(B.j.skins[0].inverseBindMatrices), 1e-6), 'IBM changed');
    return {imagesIdentical: B.j.images.length, meshesIdentical: B.j.meshes.length};
});

gate('JA3 old clips unchanged vs main', () => {
    const byName = (G, name) => G.j.animations.find(a => a.name === name);
    for (const clipName of OLD_CLIPS) {
        const ha = byName(H, clipName), ba = byName(B, clipName);
        assert.ok(ha && ba, `missing ${clipName}`);
        const mapTracks = (G, a) => Object.fromEntries(a.channels.map(c => {
            const s = a.samplers[c.sampler], key = `${G.j.nodes[c.target.node].name}:${c.target.path}`;
            return [key, {t: G.get(s.input), v: G.get(s.output), mode: s.interpolation || 'LINEAR'}];
        }));
        const ht = mapTracks(H, ha), bt = mapTracks(B, ba);
        assert.deepEqual(Object.keys(ht).sort(), Object.keys(bt).sort(), `${clipName} channels`);
        for (const k of Object.keys(bt)) {
            assert.equal(ht[k].mode, bt[k].mode, `${clipName} ${k} mode`);
            assert.ok(arrEqual(ht[k].t, bt[k].t, 1e-6), `${clipName} ${k} times`);
            assert.ok(arrEqual(ht[k].v, bt[k].v, 1e-4), `${clipName} ${k} values`);
        }
    }
    return {unchangedOldClips: OLD_CLIPS.length};
});

gate('JA4 new jump clips structure & naming', () => {
    const animNames = H.j.animations.map(a => a.name);
    for (const n of NEW_CLIPS) assert.ok(animNames.includes(n), `missing ${n}`);
    for (const k of ['idle', 'agree', 'walk', 'run']) {
        const hits = animNames.filter(n => n.toLowerCase().includes(k));
        assert.equal(hits.length, k === 'agree' ? 0 : 1, `substring ${k} matched ${hits}`);
    }
    const durations = {};
    for (const n of NEW_CLIPS) {
        const a = H.j.animations.find(x => x.name === n);
        let dur = 0;
        for (const c of a.channels) {
            const s = a.samplers[c.sampler], t = H.get(s.input).map(x => x[0]);
            assert.equal(t[0], 0, `${n} starts at ${t[0]}`);
            assert.ok(t.every((x, i) => !i || x > t[i - 1]), `${n} non-monotonic times`);
            dur = Math.max(dur, t[t.length - 1]);
        }
        durations[n] = +dur.toFixed(3);
    }
    assert.equal(durations.JumpLandDeep, 0.6);
    return durations;
});

// Evaluate skinned sole height across all new jump clips.
const j = H.j, get = H.get;
const parent = {}; j.nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
const baseNode = n => ({t: new Vector3(...(n.translation || [0, 0, 0])), r: new Quaternion(...(n.rotation || [0, 0, 0, 1])), s: new Vector3(...(n.scale || [1, 1, 1]))});
const tracks = Object.fromEntries(j.animations.map(a => [a.name, a.channels.map(c => {
    const s = a.samplers[c.sampler];
    return {node: c.target.node, path: c.target.path, t: get(s.input).map(x => x[0]), v: get(s.output)};
})]));
const clipLen = c => Math.max(...tracks[c].map(k => k.t.at(-1)));
function evalPose(clip, time) {
    const local = j.nodes.map(baseNode);
    for (const k of tracks[clip]) {
        if (k.path === 'weights') continue;
        let i = 0; while (i < k.t.length - 2 && k.t[i + 1] <= time) i++;
        const f = k.t.length < 2 ? 0 : Math.min(1, Math.max(0, (time - k.t[i]) / (k.t[i + 1] - k.t[i])));
        const a = k.v[i], b = k.v[Math.min(i + 1, k.v.length - 1)];
        if (k.path === 'rotation') local[k.node].r.set(...a).normalize().slerp(new Quaternion(...b).normalize(), f);
        else local[k.node].t.set(...a).lerp(new Vector3(...b), f);
    }
    const world = [], of = i => world[i] ||= (parent[i] === undefined ? new Matrix4() : of(parent[i]).clone()).multiply(new Matrix4().compose(local[i].t, local[i].r, local[i].s));
    j.nodes.forEach((_, i) => of(i));
    return world;
}
const inverse = get(j.skins[0].inverseBindMatrices).map(m => new Matrix4().fromArray(m));
const bodyPrim = j.meshes.find(m => m.name === 'Body').primitives[0];
const bPos = get(bodyPrim.attributes.POSITION), bJ = get(bodyPrim.attributes.JOINTS_0), bW = get(bodyPrim.attributes.WEIGHTS_0);
const footIdx = [];
for (let i = 0; i < bPos.length; i++) if (bPos[i][1] < 0.25) footIdx.push(i);
const minSole = world => {
    const M = j.skins[0].joints.map((n, i) => new Matrix4().multiplyMatrices(world[n], inverse[i])), v = new Vector3();
    let lo = 1e9;
    for (const i of footIdx) {
        let y = 0;
        for (let k = 0; k < 4; k++) if (bW[i][k]) y += bW[i][k] * v.set(...bPos[i]).applyMatrix4(M[bJ[i][k]]).y;
        if (y < lo) lo = y;
    }
    return lo * 1.02;
};

gate('JA5 grounded soles in crouch/landing & JumpFall seam', () => {
    const grounded = ['JumpStandStart', 'JumpStandLand', 'JumpMoveStart', 'JumpMoveLand', 'JumpLandDeep'];
    const soleRange = {};
    for (const c of grounded) {
        const L = clipLen(c);
        let lo = 1e9, hi = -1e9;
        for (let s = 0; s <= 12; s++) {
            const y = minSole(evalPose(c, L * s / 12));
            lo = Math.min(lo, y); hi = Math.max(hi, y);
        }
        assert.ok(lo >= -0.015 && hi <= 0.015, `${c} sole [${lo.toFixed(4)}, ${hi.toFixed(4)}]`);
        soleRange[c] = [+lo.toFixed(4), +hi.toFixed(4)];
    }
    // Deep landing compresses pelvis noticeably deeper than normal standing landing.
    const pelvisIdx = j.nodes.findIndex(n => n.name === 'Bip01 Pelvis');
    const minPelvis = c => {
        const L = clipLen(c); let lo = 1e9;
        for (let s = 0; s <= 12; s++) lo = Math.min(lo, new Vector3().setFromMatrixPosition(evalPose(c, L * s / 12)[pelvisIdx]).y);
        return lo;
    };
    const deepPel = minPelvis('JumpLandDeep'), normPel = minPelvis('JumpStandLand');
    assert.ok(deepPel < normPel - 0.08, `deepPel ${deepPel.toFixed(3)} not deeper than normPel ${normPel.toFixed(3)}`);
    // JumpFall loop seam
    for (const k of tracks.JumpFall) {
        const a = k.v[0], b = k.v.at(-1);
        if (k.path === 'rotation') {
            const deg = new Quaternion(...a).normalize().angleTo(new Quaternion(...b).normalize()) * 180 / Math.PI;
            assert.ok(deg <= 0.1, `JumpFall seam ${deg} deg`);
        } else {
            const mm = Math.hypot(...a.map((v, i) => v - b[i])) * 1000;
            assert.ok(mm <= 0.1, `JumpFall seam ${mm} mm`);
        }
    }
    return {soleRange, deepPelvisY: +deepPel.toFixed(3), normalLandPelvisY: +normPel.toFixed(3)};
});

gate('JA6 CMU attribution in CREDITS.md', () => {
    const txt = readFileSync(new URL('models/people/CREDITS.md', root), 'utf8');
    assert.ok(txt.includes('Motion capture data from mocap.cs.cmu.edu; the database was created with funding from NSF EIA-0196217.'), 'CMU credit missing');
    return {credited: true};
});

console.log('RESULT:', failed ? 'FAIL' : 'PASS');
process.exitCode = failed ? 1 : 0;
