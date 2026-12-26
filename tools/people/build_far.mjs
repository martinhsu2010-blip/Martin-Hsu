// T-048: the light form of the pedestrians for the shared draw of everybody who is not near. Made from the shipped files alone:
//   models/people/cast/<id>.bin  ->  models/people/cast/<id>.far.bin
//
//   cd tools/people && npm install && node build_far.mjs [--only id,id]
//
// File: u16 vertices, u16 triangles, then 16 bytes a vertex (four u32), then three u16 a triangle; then the same body once
// more for people beyond 30 m: u16 triangles (at most LIGHT), three u16 a triangle, of the same vertices. A vertex:
//   x, y | z, normal (octahedron, 2 x 8 bits) | u, v | joint 0, joint 1, weight of joint 0 (8 bits each)
// Positions are 16 bits at full scale POS of js/world2/people/body.js. Every body has at most TRIANGLES.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MeshoptSimplifier as S} from 'meshoptimizer';

const TRIANGLES = 900, LIGHT = 300, dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../models/people/cast');
const i = process.argv.indexOf('--only'), only = i < 0 ? null : process.argv[i + 1].split(',');
await S.ready;
let all = 0;
for (const f of readdirSync(dir).filter(f => /^[A-Za-z0-9_]+\.bin$/.test(f)).sort()) {
    const id = f.slice(0, -4); if (only && !only.includes(id)) continue;
    const b = readFileSync(join(dir, f)), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)), N = h.count; let at = 4 + n;
    const take = (A, k) => { const a = new A(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + k * A.BYTES_PER_ELEMENT)); at += a.byteLength; return a; };
    const P = take(Int16Array, N * 4), Q = take(Int8Array, N * 4), U = take(Uint16Array, N * 2), J = take(Uint8Array, N * 4), W = take(Uint8Array, N * 4), lists = h.lods.map(k => { const a = take(Uint16Array, k); if (k & 1) at += 2; return a; });
    // From the middle form, without the telephone at its end.
    const from = Uint32Array.from(lists[1].subarray(0, h.lods[1] - h.phone)), pos = Float32Array.from({length: N * 3}, (_, k) => P[(k / 3 | 0) * 4 + k % 3] / 32767 * 2.4), attr = new Float32Array(N * 5);
    for (let k = 0; k < N; k++) { for (let c = 0; c < 3; c++) attr[k * 5 + c] = Q[k * 4 + c] / 127; attr[k * 5 + 3] = U[k * 2] / 65535; attr[k * 5 + 4] = U[k * 2 + 1] / 65535; }
    let [list, error] = S.simplifyWithAttributes(from, pos, 3, attr, 5, [.12, .12, .12, .7, .7], null, TRIANGLES * 3, 1, []);
    if (list.length > TRIANGLES * 3) [list, error] = S.simplifyWithAttributes(from, pos, 3, attr, 5, [.05, .05, .05, .2, .2], null, TRIANGLES * 3, 1, ['Permissive']);
    if (list.length > TRIANGLES * 3) throw Error(`${id}: ${list.length / 3} triangles`);
    let [light] = S.simplifyWithAttributes(list, pos, 3, attr, 5, [.05, .05, .05, .25, .25], null, LIGHT * 3, 1, ['Permissive']);
    if (light.length > LIGHT * 3) [light] = S.simplifySloppy(list, pos, 3, null, LIGHT * 3, 1);
    if (light.length > LIGHT * 3 || light.length < 600) throw Error(`${id}: light form ${light.length / 3} triangles`);
    const known = new Map(), order = [], tri = Uint16Array.from(list, v => { if (!known.has(v)) { known.set(v, order.length); order.push(v); } return known.get(v); }), out = new Uint32Array(order.length * 4), byte = v => Math.max(0, Math.min(255, Math.round(v))), s16 = v => v & 0xffff;
    order.forEach((v, k) => {
        let [x, y, z] = [0, 1, 2].map(c => Q[v * 4 + c]); const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
        const w = [0, 1, 2, 3].map(c => [W[v * 4 + c], J[v * 4 + c]]).sort((a, c) => c[0] - a[0]);
        out[k * 4] = (s16(P[v * 4]) | s16(P[v * 4 + 1]) << 16) >>> 0; out[k * 4 + 1] = (s16(P[v * 4 + 2]) | byte(x * 127 + 128) << 16 | byte(y * 127 + 128) << 24) >>> 0;
        out[k * 4 + 2] = (U[v * 2] | U[v * 2 + 1] << 16) >>> 0; out[k * 4 + 3] = (w[0][1] | w[1][1] << 8 | byte(255 * w[0][0] / (w[0][0] + w[1][0])) << 16) >>> 0;
    });
    const last = Uint16Array.from([light.length / 3, ...Array.from(light, v => known.get(v))]);
    const file = Buffer.concat([Buffer.from(Uint16Array.of(order.length, tri.length / 3).buffer), Buffer.from(out.buffer), Buffer.from(tri.buffer), Buffer.from(last.buffer)]); writeFileSync(join(dir, id + '.far.bin'), file); all += file.length;
    console.log(id, tri.length / 3, 'and', light.length / 3, 'triangles', order.length, 'vertices', (error * 1000).toFixed(1), 'error', file.length, 'bytes');
}
console.log('all', all);
