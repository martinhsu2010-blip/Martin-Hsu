// Second half of build.py: simplify the exact surfaces to the budget and write the GLB.
// All materials of a body are simplified as one mesh, so neighbours collapse together and no crack opens between them.
import fs from 'node:fs';
import path from 'node:path';
import {Document, NodeIO, TextureInfo} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP, KHRMaterialsClearcoat, KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions';
import {dedup, prune, quantize} from '@gltf-transform/functions';
import {MeshoptSimplifier as S} from 'meshoptimizer';
import sharp from 'sharp';

const [tmp, out] = process.argv.slice(2), J = JSON.parse(fs.readFileSync(path.join(tmp, 'mesh.json'))), bin = fs.readFileSync(path.join(tmp, 'mesh.bin'));
const arr = (T, [o, n]) => new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * 4));
await S.ready;
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('car');
doc.getRoot().getAsset().generator = 'Vice Horizon tools/cars (own work)';
const coatX = doc.createExtension(KHRMaterialsClearcoat), glowX = doc.createExtension(KHRMaterialsEmissiveStrength);
const tex = async (n, webp) => { const f = path.join(tmp, n + '.png'); let b = fs.readFileSync(f); if (webp) { doc.createExtension(EXTTextureWebP).setRequired(true); b = await sharp(b).webp({quality: 90, alphaQuality: 95, exact: true}).toBuffer(); } return doc.createTexture(n).setImage(new Uint8Array(b)).setMimeType(webp ? 'image/webp' : 'image/png'); };
const T = {base: await tex('base'), orm: await tex('orm'), emissive: await tex('emissive'), line: await tex('line')}; if (fs.existsSync(path.join(tmp, 'livery.png'))) T.livery = await tex('livery', true);
const nearest = i => i.setMagFilter(TextureInfo.MagFilter.NEAREST).setMinFilter(TextureInfo.MinFilter.NEAREST).setWrapS(33071).setWrapT(33071);
const smooth = i => i.setMagFilter(TextureInfo.MagFilter.LINEAR).setMinFilter(TextureInfo.MinFilter.LINEAR_MIPMAP_LINEAR).setWrapS(33071).setWrapT(33071);
const mats = {};
for (const [name, p] of Object.entries(J.materials)) {
    const m = mats[name] = doc.createMaterial(name);
    if (name === 'vh_parts' || name === 'vh_lamps') {
        m.setBaseColorTexture(T.base).setMetallicRoughnessTexture(T.orm).setMetallicFactor(1).setRoughnessFactor(1); nearest(m.getBaseColorTextureInfo()); nearest(m.getMetallicRoughnessTextureInfo());
        if (name === 'vh_lamps') { m.setEmissiveTexture(T.emissive).setEmissiveFactor([1, 1, 1]).setExtension('KHR_materials_emissive_strength', glowX.createEmissiveStrength().setEmissiveStrength(4)); nearest(m.getEmissiveTextureInfo()); }
    } else if (name === 'vh_lines' || name === 'vh_livery') {
        m.setBaseColorTexture(name === 'vh_lines' ? T.line : T.livery).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(name === 'vh_lines' ? .8 : .45); smooth(m.getBaseColorTextureInfo());
    } else {
        m.setBaseColorFactor([...p.col, p.alpha ?? 1]).setMetallicFactor(p.metal ?? 0).setRoughnessFactor(p.rough ?? .4); if (p.alpha) m.setAlphaMode('BLEND');
        if (p.coat) m.setExtension('KHR_materials_clearcoat', coatX.createClearcoat().setClearcoatFactor(p.coat).setClearcoatRoughnessFactor(p.coat_rough ?? .04));
    }
}
function reduce(parts, target, weight, error) { // -> parts with fewer triangles
    const P = parts.map(q => ({...q, p: arr(Float32Array, q.pos), n: arr(Float32Array, q.nor), t: arr(Float32Array, q.uv), i: arr(Uint32Array, q.idx)})), nv = P.reduce((a, q) => a + q.p.length / 3, 0);
    const pos = new Float32Array(nv * 3), att = new Float32Array(nv * 5), idx = []; let o = 0;
    for (const q of P) { q.o = o; pos.set(q.p, o * 3); for (let k = 0; k < q.p.length / 3; k++) att.set([q.n[k * 3], q.n[k * 3 + 1], q.n[k * 3 + 2], q.t[k * 2], q.t[k * 2 + 1]], (o + k) * 5); for (const i of q.i) idx.push(i + o); o += q.p.length / 3; }
    let ix = new Uint32Array(idx), err = 0; if (target && target * 3 < ix.length) [ix, err] = S.simplifyWithAttributes(ix, pos, 3, att, 5, weight, null, target * 3, error, ['ErrorAbsolute']);
    return P.map(q => { const a = q.o, b = q.o + q.p.length / 3, map = new Map(), f = []; for (let k = 0; k < ix.length; k += 3) if (ix[k] >= a && ix[k] < b) for (let j = 0; j < 3; j++) { const v = ix[k + j]; if (!map.has(v)) map.set(v, map.size); f.push(map.get(v)); }
        const pick = (A, w) => { const r = new Float32Array(map.size * w); for (const [v, k] of map) for (let j = 0; j < w; j++) r[k * w + j] = A[(v - a) * w + j]; return r; }; return {mat: q.mat, p: pick(q.p, 3), n: pick(q.n, 3), t: pick(q.t, 2), i: new Uint32Array(f), err}; }).filter(q => q.i.length);
}
const report = {};
for (const n of J.nodes) {
    const body = n.name === 'body', groups = [...reduce(n.parts, body ? J.budget : 0, [.05, .05, .05, 0, 0], .004)];
    for (const k of reduce(n.keep ?? [], 0)) { const g = groups.find(q => q.mat === k.mat), o = g.p.length / 3, j = (a, b) => { const r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }; g.p = j(g.p, k.p); g.n = j(g.n, k.n); g.t = j(g.t, k.t); g.i = new Uint32Array([...g.i, ...[...k.i].map(i => i + o)]); }
    if (body) { report.error_mm = +(groups[0].err * 1000).toFixed(2); for (const m of ['vh_lines', 'vh_livery']) { const o = n.overlay.filter(q => q.mat === m); if (o.length) { const total = o.reduce((a, q) => a + q.idx[1] / 3, 0), r = reduce(o, Math.round(total * .3), [.05, .05, .05, .3, .3], .0006), all = {mat: m, p: [], n: [], t: [], i: []}; for (const q of r) { const k = all.p.length / 3; all.p.push(...q.p); all.n.push(...q.n); all.t.push(...q.t); all.i.push(...[...q.i].map(i => i + k)); } groups.push({mat: m, p: new Float32Array(all.p), n: new Float32Array(all.n), t: new Float32Array(all.t), i: new Uint32Array(all.i)}); } } }
    const mesh = doc.createMesh(n.name), acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(buffer);
    for (const q of groups) {
        const pr = doc.createPrimitive().setMaterial(mats[q.mat]).setAttribute('POSITION', acc(q.p, 'VEC3')).setAttribute('NORMAL', acc(q.n, 'VEC3')).setIndices(acc(q.p.length / 3 > 65535 ? q.i : new Uint16Array(q.i), 'SCALAR'));
        if (mats[q.mat].getBaseColorTexture()) pr.setAttribute('TEXCOORD_0', acc(q.t, 'VEC2')); mesh.addPrimitive(pr); report[n.name + ' ' + q.mat] = q.i.length / 3;
    }
    scene.addChild(doc.createNode(n.name).setMesh(mesh).setTranslation(n.at));
}
await doc.transform(dedup(), prune({keepExtras: false, keepSolidTextures: true}), quantize({quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 12}));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(out, doc);
const tris = Object.entries(report).filter(([k]) => k !== 'error_mm').reduce((a, [, v]) => a + v, 0), draws = doc.getRoot().listMeshes().reduce((a, m) => a + m.listPrimitives().length, 0);
console.log(JSON.stringify({file: path.basename(out), tris, draws, materials: doc.getRoot().listMaterials().length, bytes: fs.statSync(out).size, ...report}));
