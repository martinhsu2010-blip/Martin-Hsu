// Fewer triangles for a list of surfaces (called by build.py): node simplify.mjs <dir with in.json and in.bin>
import fs from 'node:fs';
import {MeshoptSimplifier as S} from 'meshoptimizer';
const d = process.argv[2], J = JSON.parse(fs.readFileSync(d + '/in.json')), b = fs.readFileSync(d + '/in.bin'), out = [], rep = [];
await S.ready;
const arr = (T, o, n) => new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * 4));
for (const {v, f, o, target, error} of J) {
    const p = arr(Float32Array, o, v * 3), n = arr(Float32Array, o + v * 12, v * 3), i = arr(Uint32Array, o + v * 24, f * 3);
    const [ix, e] = S.simplifyWithAttributes(i, p, 3, n, 3, [.05, .05, .05], null, target * 3, error, ['ErrorAbsolute']); out.push(Buffer.from(ix.buffer, ix.byteOffset, ix.byteLength)); rep.push({n: ix.length, error: e});
}
fs.writeFileSync(d + '/out.bin', Buffer.concat(out)); fs.writeFileSync(d + '/out.json', JSON.stringify(rep));
