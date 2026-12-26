// Second half of build.py: one GLB with the whole fleet, one material, two pictures.
// Nodes: <car> / near / body + wheel_fl .. wheel_rr, <car> / mid, <car> / far. Nose +Z, left +X, road y = 0.
import fs from 'node:fs';
import path from 'node:path';
import {Document, NodeIO, TextureInfo} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTTextureWebP} from '@gltf-transform/extensions';
import {dedup, prune, quantize} from '@gltf-transform/functions';
import sharp from 'sharp';
const [tmp, out] = process.argv.slice(2), J = JSON.parse(fs.readFileSync(path.join(tmp, 'mesh.json'))), bin = fs.readFileSync(path.join(tmp, 'mesh.bin'));
const arr = (T, o, n) => new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * 4));
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('fleet'); doc.getRoot().getAsset().generator = 'Vice Horizon tools/cars/fleet (own work)'; doc.createExtension(EXTTextureWebP).setRequired(true);
const tex = async (n, o) => doc.createTexture(n).setImage(new Uint8Array(await sharp(path.join(tmp, n + '.png')).webp({exact: true, effort: 6, ...o}).toBuffer())).setMimeType('image/webp');
const colour = await tex('colour', {quality: 90, alphaQuality: 90}), mask = await tex('mask', {lossless: true});
// colour.a: share of body paint; mask: r white lamp, g red, b amber, r+g cabin light, r+b roof sign, a roughness (js/world2/cars/fleet.js)
const mat = doc.createMaterial('vh_fleet').setBaseColorTexture(colour).setEmissiveTexture(mask).setEmissiveFactor([1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(.4);
for (const i of [mat.getBaseColorTextureInfo(), mat.getEmissiveTextureInfo()]) i.setMagFilter(TextureInfo.MagFilter.LINEAR).setMinFilter(TextureInfo.MinFilter.LINEAR_MIPMAP_LINEAR).setWrapS(33071).setWrapT(33071);
const acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(buffer), report = {};
const mesh = (name, {o, v, f}) => { const ix = arr(Uint32Array, o + v * 32, f * 3); return doc.createMesh(name).addPrimitive(doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc(arr(Float32Array, o, v * 3), 'VEC3')).setAttribute('NORMAL', acc(arr(Float32Array, o + v * 12, v * 3), 'VEC3')).setAttribute('TEXCOORD_0', acc(arr(Float32Array, o + v * 24, v * 2), 'VEC2')).setIndices(acc(v > 65535 ? ix : new Uint16Array(ix), 'SCALAR'))); };
for (const c of J) {
    const car = doc.createNode(c.id), near = doc.createNode('near'), wheel = mesh(c.id + '_wheel', c.wheel); scene.addChild(car.addChild(near)); car.setExtras({livery: c.livery, size: c.size.map(x => +x.toFixed(3))}); near.addChild(doc.createNode('body').setMesh(mesh(c.id + '_body', c.near)));
    for (const [n, x, z] of [['fl', 1, 1], ['fr', -1, 1], ['rl', 1, -1], ['rr', -1, -1]]) near.addChild(doc.createNode('wheel_' + n).setMesh(wheel).setTranslation([x * c.yw, c.rw, z * c.half]).setRotation(x > 0 ? [0, 0, 0, 1] : [0, 1, 0, 0]));
    if (c.rack) car.addChild(doc.createNode('rack').setMesh(mesh(c.id + '_rack', c.rack)));
    for (const l of ['mid', 'far']) car.addChild(doc.createNode(l).setMesh(mesh(c.id + '_' + l, c[l]))); report[c.id] = [c.near.f + 4 * c.wheel.f, c.mid.f, c.far.f];
}
await doc.transform(dedup(), prune({keepExtras: true, keepSolidTextures: true}), quantize({quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14}));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(out, doc);
console.log(JSON.stringify({bytes: fs.statSync(out).size, colour: colour.getImage().length, mask: mask.getImage().length, tris: report}));
