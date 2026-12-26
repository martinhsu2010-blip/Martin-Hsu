// T-042 stage 2: gates of models/cars/fleet.glb that need no browser. node tools/world2/fleet_check.mjs [file]
import fs from 'node:fs';
import {FLEET_COLOURS, FLEET_MODELS, fleetColour} from '../../js/world2/cars/fleet.js';
const file = process.argv[2] ?? 'models/cars/fleet.glb', b = fs.readFileSync(file), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), bin = b.subarray(28 + b.readUInt32LE(12)), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
const node = n => J.nodes[n], kids = n => Object.fromEntries((n.children ?? []).map(i => [node(i).name, node(i)])), tris = m => J.meshes[m].primitives.reduce((a, p) => a + J.accessors[p.indices].count / 3, 0);
const T = {5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5126: ['readFloatLE', 4, 1]};
const turn = (q, v) => { const [x, y, z, w] = q, [a, c, d] = v, i = w * a + y * d - z * c, j = w * c + z * a - x * d, k = w * d + x * c - y * a, l = -x * a - y * c - z * d; return [i * w - l * x - j * z + k * y, j * w - l * y - k * x + i * z, k * w - l * z - i * y + j * x]; };
function box(n) { // of one mesh node, in the car's metres
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], s = n.scale ?? [1, 1, 1], t = n.translation ?? [0, 0, 0], r = n.rotation ?? [0, 0, 0, 1];
    for (const p of J.meshes[n.mesh].primitives) { const a = J.accessors[p.attributes.POSITION], v = J.bufferViews[a.bufferView], [f, z, m] = T[a.componentType], st = v.byteStride ?? 3 * z, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        for (let i = 0; i < a.count; i++) turn(r, [0, 1, 2].map(k => bin[f](o + i * st + k * z) / (a.normalized ? m : 1) * s[k])).forEach((q, k) => { lo[k] = Math.min(lo[k], q + t[k]); hi[k] = Math.max(hi[k], q + t[k]); }); }
    return [lo, hi];
}
ok(b.length <= 5e6, 'file ' + b.length); ok(J.materials.length === 1, 'materials ' + J.materials.length); ok(J.images.length === 2, 'pictures ' + J.images.length);
for (const e of J.extensionsRequired ?? []) ok(['EXT_texture_webp', 'KHR_mesh_quantization', 'KHR_draco_mesh_compression'].includes(e), 'needs ' + e);
for (const i of J.images) { const v = J.bufferViews[i.bufferView], w = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), k = w.toString('latin1', 12, 16), n = k === 'VP8X' ? 1 + w.readUIntLE(24, 3) : k === 'VP8L' ? 1 + (w.readUInt32LE(21) & 0x3fff) : 0; ok(n > 0 && n <= 2048, `picture ${i.name} ${k} ${n}`); }
ok(!/toyota|honda|nissan|mazda|suzuki|lexus|ford|tesla|mercedes|benz|bmw|audi|volkswagen|\bvw\b|porsche|ferrari|fiat|hino|isuzu|volvo|hyundai|kia|crown|corolla|prius/i.test(JSON.stringify(J)), 'a real name in the file');
const cars = J.scenes[0].nodes.map(node), rows = {}; ok(cars.length >= 10, 'models ' + cars.length); ok(cars.map(c => c.name).sort().join() === Object.keys(FLEET_MODELS).sort().join(), 'names differ from fleet.js');
for (const c of cars) {
    const k = kids(c), n = kids(k.near), bus = c.name === 'bus', near = Object.values(n).reduce((a, q) => a + tris(q.mesh), 0), mid = tris(k.mid.mesh), far = tris(k.far.mesh), B = box(n.body), [w, h, l] = c.extras.size, say = t => c.name + ' ' + t;
    rows[c.name] = {near, mid, far, metres: [w, h, l]}; ok(near >= 6000 && near <= (bus ? 16000 : 12000), say('near ' + near)); ok(mid >= 1500 && mid <= 2500, say('mid ' + mid)); ok(far <= 400, say('far ' + far));
    const W = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].map(q => box(n[q])), at = W.map(([a, z]) => a.map((v, i) => (v + z[i]) / 2));
    ok(W.every(([a]) => Math.abs(a[1]) < .012), say('wheels off the road ' + W.map(q => q[0][1].toFixed(3)))); ok(at[0][0] > 0 && at[0][2] > 0 && at[1][0] < 0 && at[1][2] > 0 && at[2][0] > 0 && at[2][2] < 0 && at[3][0] < 0 && at[3][2] < 0, say('wheel names')); ok(Math.abs(at[0][2] + at[2][2]) < .02, say('origin not between the axles'));
    ok(B[0][1] > .1 && W.every(([a, z]) => Math.max(z[0], -a[0]) < w / 2 + .03), say('body on the road or wheels outside'));
    for (const [q, m] of [['mid', .06], ['far', .16]]) { const M = box(k[q]); ok(Math.min(Math.abs(M[1][2] - M[0][2] - l), Math.abs(M[1][2] - M[0][2] - B[1][2] + B[0][2])) < m && Math.abs(M[0][1]) < .05 && M[1][1] > h - .12, say(q + ' size ' + JSON.stringify(M.map(v => v.map(x => +x.toFixed(2)))))); }
    ok(!FLEET_MODELS[c.name].length === !!c.extras.livery || c.name === 'truck', say('livery')); if (!['taxi', 'bus'].includes(c.name)) ok(FLEET_MODELS[c.name].length >= 8, say('colours'));
}
const n = {}; for (let i = 0; i < 1000; i++) { const [c] = fleetColour('sedan', (i + .5) / 1000); n[c] = (n[c] ?? 0) + 1; } ok(n.white + n.black + n.silver + n.grey > 700, 'colour shares ' + JSON.stringify(n)); ok(FLEET_COLOURS.length >= 8, 'colours');
console.log(JSON.stringify({bytes: b.length, models: cars.length, colours: FLEET_COLOURS.length, rows})); if (bad.length) console.log(bad.join('\n')); console.log(`RESULT: ${bad.length ? 'FAIL' : 'PASS'} fleet file`); process.exit(bad.length ? 1 : 0);
