// T-042 stage 1: the car files and the shipped text, without a browser. Usage: node tools/world2/cars_check.mjs
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

let failed = 0;
const gate = (id, fn) => { try { console.log(id, 'PASS', JSON.stringify(fn() ?? '')); } catch (e) { failed++; console.error(id, 'FAIL', e.message); } };
const MIB = 2 ** 20;

function glb(file) {
    const b = readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
    const view = i => { const v = j.bufferViews[i]; return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };
    return {file, bytes: b.length, j, view};
}
const mul = (a, b) => Array.from({length: 16}, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + i % 4] * b[(i >> 2) * 4 + k], 0));
function local(n) {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
        2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
// Every vertex of a mesh, in metres.
function points(g, node, m, out) {
    const M = mul(m, local(node)), {j} = g;
    if (node.mesh !== undefined) for (const p of j.meshes[node.mesh].primitives) {
        const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], d = g.view(a.bufferView), T = {5120: ['readInt8', 1, 127], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5126: ['readFloatLE', 4, 1]}[a.componentType], step = v.byteStride || 3 * T[1];
        for (let i = 0; i < a.count; i++) { const q = [0, 1, 2].map(k => d[T[0]]((a.byteOffset || 0) + i * step + k * T[1]) / (a.normalized ? T[2] : 1)); out.push([0, 1, 2].map(r => M[r] * q[0] + M[4 + r] * q[1] + M[8 + r] * q[2] + M[12 + r])); }
    }
    for (const c of node.children || []) points(g, j.nodes[c], M, out);
    return out;
}
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const box = P => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } return {lo, hi, mid: lo.map((v, k) => (v + hi[k]) / 2)}; };
function imageSize(d) {
    if (d.readUInt32BE(0) === 0x89504e47) return [d.readUInt32BE(16), d.readUInt32BE(20)];
    const kind = d.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)];
    if (kind === 'VP8L') { const b = d.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
    if (kind === 'VP8 ') return [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff];
    throw Error('unknown image');
}
const imagesOf = g => (g.j.images || []).map(i => imageSize(g.view(i.bufferView)));
const LIMIT = {vesper_gt: {tris: 70000, atlas: [1024, 1024]}, ridgeback_patrol: {tris: 52000, atlas: [2048, 1024]}};

for (const [name, limit] of Object.entries(LIMIT)) {
    const g = glb(`models/cars/${name}.glb`), {j} = g, top = j.scenes[j.scene || 0].nodes.map(i => j.nodes[i]);
    gate(`CF1 ${name} limits`, () => {
        const uses = []; const walk = n => { if (n.mesh !== undefined) uses.push(...j.meshes[n.mesh].primitives); (n.children || []).forEach(c => walk(j.nodes[c])); }; top.forEach(walk);
        const tris = uses.reduce((s, p) => s + j.accessors[p.indices].count / 3, 0), size = imagesOf(g);
        assert.ok(tris <= limit.tris, `${tris} triangles`); assert.ok(uses.length <= 26, `${uses.length} draws`); assert.ok(j.materials.length <= 14); assert.ok(g.bytes <= 2 * MIB, `${g.bytes} bytes`);
        assert.ok(size.every(([w, h]) => w <= limit.atlas[0] && h <= limit.atlas[1]) && size.filter(([w]) => w > 1024).length <= 1, 'textures ' + JSON.stringify(size));
        assert.ok(!(j.extensionsUsed || []).some(e => /meshopt|basisu|transmission/i.test(e)), 'extension');
        return {tris, draws: uses.length, materials: j.materials.length, bytes: g.bytes, textures: size};
    });
    gate(`CF2 ${name} nodes and stance`, () => {
        const wheel = ['fl', 'fr', 'rl', 'rr'].map(k => { const n = top.filter(n => n.name === 'wheel_' + k); assert.equal(n.length, 1, 'wheel_' + k); return box(points(g, n[0], I, [])); });
        const [fl, fr, rl, rr] = wheel.map(b => b.mid), near = (a, b) => assert.ok(Math.abs(a - b) <= .01, `${a} / ${b}`);
        assert.ok(fl[0] > 0 && fr[0] < 0 && rl[0] > 0 && rr[0] < 0 && fl[2] > 0 && rl[2] < 0, 'left is +x, nose +z');
        near(fl[2], fr[2]); near(rl[2], rr[2]); near(fl[2], -rl[2]); near(fl[0], -fr[0]); near(rl[0], -rr[0]);
        for (const b of wheel) { near(b.lo[1], 0); near(b.mid[1], fl[1]); near(b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]); }
        const body = box(top.filter(n => !/^wheel_/.test(n.name)).flatMap(n => points(g, n, I, []))); assert.ok(body.lo[1] > .05, 'body low ' + body.lo[1]);
        return {wheelbase: +(fl[2] - rl[2]).toFixed(4), track: [fl[0] - fr[0], rl[0] - rr[0]].map(v => +v.toFixed(4)), diameter: +(2 * fl[1]).toFixed(4), size: body.hi.map((v, k) => +(v - body.lo[k]).toFixed(3)), clear: +body.lo[1].toFixed(3)};
    });
    gate(`CF3 ${name} one paint`, () => { const paint = j.materials.filter(m => /paint/i.test(m.name)); assert.equal(paint.length, 1); return paint[0].name; });
}

const BRAND = /ferrari|porsche|carrera|lexus|\bford\b|shelby|gt ?-?500|\blc ?-?500|michelin|pirelli|goodrich|brembo|cavallino|pininfarina|\bvcpd\b|v8|convertible|敞篷|保時捷|法拉利|凌志|福特/i;
gate('CF4 names inside the car files', () => {
    const out = {};
    for (const f of ['models/ferrari.glb', ...readdirSync('models/cars').filter(f => !/^(lexuslc500|fordgt500cop)\.glb$/.test(f)).map(f => 'models/cars/' + f)]) {
        const {j} = glb(f), words = []; JSON.stringify(j, (k, v) => { if ((k === 'name' || k === 'copyright' || k === 'extras') && v) words.push(typeof v === 'string' ? v : JSON.stringify(v)); return v; });
        const hits = words.filter(w => BRAND.test(w) && !/kenney/i.test(f)); assert.deepEqual(hits, [], f); out[f] = words.length;
    }
    return out;
});
gate('CF5 shipped text', () => {
    // What a player can read: both text tables, the page's own words and what the scripts write. File names, keys and comments are not read by anyone.
    const html = readFileSync('index.html', 'utf8'), hits = []; let strings = 0;
    const clean = s => s.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const look = (file, s) => { if (/^[\w+/=]{200,}$/.test(s)) return; /* packed map data */ strings++; if (BRAND.test(s)) hits.push(file + ': ' + s.slice(0, 80)); };
    const code = (file, src) => { for (const m of clean(src).matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) { const s = m[1] ?? m[2]; if (/^[\w./-]*$/.test(s) && !/\s/.test(s) && !/^[A-Z][a-z]+$/.test(s)) continue; look(file, s); } };
    for (const m of html.matchAll(/^ {8}"(\w+)": "(.*)",?$/gm)) look('text ' + m[1], m[2]);
    const rest = html.replace(/^ {8}"\w+": ".*",?$/gm, ''), page = rest.replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
    for (const m of clean(page).matchAll(/>([^<>]+)</g)) if (m[1].trim()) look('page', m[1].trim());
    for (const m of page.matchAll(/(?:title|aria-label|alt|placeholder|content)="([^"]*)"/g)) look('page', m[1]);
    for (const m of rest.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) code('index.html', m[1]);
    const walk = d => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : /\.js$/.test(e.name) ? [d + '/' + e.name] : []);
    for (const f of walk('js')) code(f, readFileSync(f, 'utf8'));
    for (const f of readdirSync('.').filter(f => /webmanifest$/.test(f))) look(f, readFileSync(f, 'utf8'));
    assert.deepEqual(hits, []); assert.ok(strings > 1000, strings + ' strings'); assert.ok(BRAND.test('Lexus LC 500') && BRAND.test('VCPD Unit #'));
    return {strings};
});
gate('CF6 credits', () => {
    const c = readFileSync('CREDITS.txt', 'utf8'), line = re => { const l = c.split('\n').find(l => re.test(l)); assert.ok(l, String(re)); return l; };
    const p = line(/porsche911\.glb/); for (const w of ['lionsharp', 'https://sketchfab.com/', 'https://creativecommons.org/licenses/by-sa/4.0/', '修改']) assert.ok(p.includes(w), w);
    const f = line(/^- ferrari\.glb/); assert.ok(/vicent091036/.test(f) && /licence not proven/.test(f)); line(/vesper_gt\.glb.*ridgeback_patrol\.glb.*自製/); assert.ok(!/lexus|ford|shelby/i.test(c));
    return c.split('\n').length;
});
console.log('RESULT:', failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
