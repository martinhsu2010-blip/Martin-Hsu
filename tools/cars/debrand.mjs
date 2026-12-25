// Takes the maker's badges, lettering and plates off the two older player cars (T-042 stage 1).
//   node tools/cars/debrand.mjs porsche in.glb out.glb     node tools/cars/debrand.mjs ferrari in.glb out.glb
// Input: the files as they were on main at 94b826c (`git show 94b826c:models/ferrari.glb > in.glb`). Versions: package.json.
import fs from 'node:fs';
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, KHRDracoMeshCompression} from '@gltf-transform/extensions';
import {prune} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';

const [which, src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule()});

/** Splits a primitive into its connected pieces: [{tris:[first index of each triangle], lo, hi}] in world metres. */
function pieces(node, prim) {
    const P = prim.getAttribute('POSITION'), I = prim.getIndices(), m = node.getWorldMatrix(), W = [], id = [], par = [], key = new Map(), v = [];
    const root = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
    for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, v); const w = [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]), k = w.map(x => Math.round(x * 1e4)).join();
        W.push(w); if (!key.has(k)) { key.set(k, par.length); par.push(par.length); } id.push(key.get(k));
    }
    for (let i = 0; i < I.getCount(); i += 3) { const a = root(id[I.getScalar(i)]); par[root(id[I.getScalar(i + 1)])] = a; par[root(id[I.getScalar(i + 2)])] = root(a); }
    const out = new Map();
    for (let i = 0; i < I.getCount(); i += 3) {
        const r = root(id[I.getScalar(i)]); let c = out.get(r); if (!c) out.set(r, c = {tris: [], pts: [], lo: [9, 9, 9], hi: [-9, -9, -9]}); c.tris.push(i);
        for (let j = 0; j < 3; j++) c.pts.push(W[I.getScalar(i + j)]), W[I.getScalar(i + j)].forEach((x, k) => { c.lo[k] = Math.min(c.lo[k], x); c.hi[k] = Math.max(c.hi[k], x); });
    }
    return [...out.values()];
}
/** Keeps only the listed triangles and the vertices they use. */
function keep(doc, prim, tris) {
    const I = prim.getIndices(), map = new Map(), ix = [];
    for (const t of tris) for (let j = 0; j < 3; j++) { const v = I.getScalar(t + j); if (!map.has(v)) map.set(v, map.size); ix.push(map.get(v)); }
    for (const s of prim.listSemantics()) { const a = prim.getAttribute(s), n = a.getElementSize(), src_ = a.getArray(), r = new src_.constructor(map.size * n); for (const [v, k] of map) for (let j = 0; j < n; j++) r[k * n + j] = src_[v * n + j]; prim.setAttribute(s, doc.createAccessor().setType(a.getType()).setArray(r).setNormalized(a.getNormalized()).setBuffer(a.getBuffer())); }
    prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(map.size > 65535 ? new Uint32Array(ix) : new Uint16Array(ix)).setBuffer(I.getBuffer()));
}

/** Covers the pocket a badge sat in: fits a smooth surface to the panel around the badge plate and lays a thin lid on it. ax: the axis the lid faces (0 = x, 1 = y), sign: which way. World metres. */
function lid(node, prim, plate, ax, sign) {
    const P = prim.getAttribute('POSITION'), I = prim.getIndices(), m = node.getWorldMatrix(), W = i => { const v = P.getElement(i, []); return [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]); };
    const U = ax === 0 ? 1 : 0, V = 2, flat = plate.map(w => [w[U], w[V]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = L => { const h = []; for (const q of L) { while (h.length > 1 && cr(h.at(-2), h.at(-1), q) <= 1e-10) h.pop(); h.push(q); } h.pop(); return h; }, hull = [...half(flat), ...half([...flat].reverse())]; // counter-clockwise
    const dist = q => { let d = 1e9, inside = true; hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length], e = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * e[0] + (q[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2))); d = Math.min(d, Math.hypot(q[0] - a[0] - t * e[0], q[1] - a[1] - t * e[1])); if (cr(a, b, q) < 0) inside = false; }); return inside ? -d : d; };
    const c = [0, 1].map(k => hull.reduce((s, q) => s + q[k], 0) / hull.length), row = q => { const u = (q[0] - c[0]) * 20, v = (q[1] - c[1]) * 20; return [1, u, v, u * u, u * v, v * v]; }, depth = Math.max(...plate.map(w => sign * w[ax])), S = [];
    for (let i = 0; i < I.getCount(); i += 3) {
        const w = [0, 1, 2].map(j => W(I.getScalar(i + j))), a = w[1].map((x, k) => x - w[0][k]), b = w[2].map((x, k) => x - w[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-12 || sign * n[ax] / l < .4) continue;
        for (const q of w) { const d = dist([q[U], q[V]]); if (d > .008 && d < (ax ? .07 : .026) && Math.abs(sign * q[ax] - depth) < .06) S.push(q); }
    }
    const solve = L => { const A = Array.from({length: 6}, () => Array(7).fill(0)); for (const q of L) { const r = row([q[U], q[V]]); for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) A[i][j] += r[i] * r[j]; A[i][6] += r[i] * q[ax]; } } for (let i = 3; i < 6; i++) A[i][i] += 1e-6 * L.length; for (let i = 0; i < 6; i++) { let k = i; for (let j = i; j < 6; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; [A[i], A[k]] = [A[k], A[i]]; for (let j = 0; j < 6; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let q = i; q < 7; q++) A[j][q] -= f * A[i][q]; } } return A.map((r, i) => r[6] / r[i]); };
    let use = S, k; const at = q => row(q).reduce((s, x, i) => s + x * k[i], 0), err = q => Math.abs(at([q[U], q[V]]) - q[ax]);
    for (let r = 0; r < 6; r++) { k = solve(use); const e = S.map(err).sort((a, b) => a - b), t = Math.max(.0006, e[e.length * .7 | 0]); use = S.filter(q => err(q) <= t); } // leaves out seams and creases
    const rms = Math.sqrt(use.reduce((s, q) => s + err(q) ** 2, 0) / use.length), pos = [], nor = [], tri = [], N = 48, R = 5;
    const edge = i => { const a = i / N * 2 * Math.PI, d = [Math.cos(a), Math.sin(a)]; let lo = 0, hi = .2; for (let j = 0; j < 30; j++) { const t = (lo + hi) / 2; dist([c[0] + d[0] * t, c[1] + d[1] * t]) < .0065 ? lo = t : hi = t; } return [d[0] * lo, d[1] * lo]; };
    const put = (u, v, lift) => { const q = [c[0] + u, c[1] + v], h = 1e-4, g = [(at([q[0] + h, q[1]]) - at([q[0] - h, q[1]])) / 2 / h, (at([q[0], q[1] + h]) - at([q[0], q[1] - h])) / 2 / h], n = [0, 0, 0]; n[ax] = sign; n[U] = -g[0] * sign; n[V] = -g[1] * sign; const l = Math.hypot(...n), w = [0, 0, 0]; w[ax] = at(q); w[U] = q[0]; w[V] = q[1]; pos.push(w.map((x, k) => x + n[k] / l * lift)); nor.push(n.map(x => x / l)); };
    put(0, 0, .0007); for (let r = 1; r <= R; r++) for (let i = 0; i < N; i++) { const e = edge(i); put(e[0] * r / R, e[1] * r / R, r === R ? .0002 : .0007); }
    const id = (r, i) => r ? 1 + (r - 1) * N + i % N : 0, add = (a, b, d) => { const e = [1, 2].map(j => pos[[a, b, d][j]].map((x, k) => x - pos[a][k])), n = e[0][U] * e[1][V] - e[0][V] * e[1][U]; tri.push(...((ax === 0 ? n : -n) * sign > 0 ? [a, b, d] : [a, d, b])); };
    for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) { add(id(r, i), id(r + 1, i), id(r + 1, i + 1)); if (r) add(id(r, i), id(r + 1, i + 1), id(r, i + 1)); }
    console.log('lid', tri.length / 3, 'panel points', use.length, '/', S.length, 'fit', (rms * 1000).toFixed(2), 'mm'); return [pos, nor, tri];
}

async function porsche() {
    const doc = await io.read(src), root = doc.getRoot(), body = root.listNodes().find(n => n.getName() === 'body'), mat = n => root.listMaterials().find(m => m.getName() === n);
    const tex = p => root.listTextures().find(t => t.getName().startsWith(p));
    // The badge on the bonnet.
    for (const p of body.getMesh().listPrimitives()) if (p.getMaterial().getName() === 'logo') p.dispose();
    // The body has no texture coordinates, so its textures only ever gave the colour of their first pixel. Use that colour; the pictures (script, shield, German plate) go.
    const first = async t => { const {data} = await sharp(t.getImage()).removeAlpha().extract({left: 0, top: 0, width: 1, height: 1}).raw().toBuffer({resolveWithObject: true}); return [...data].slice(0, 3).map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); };
    const shiny = mat('tex_shiny'), c = await first(shiny.getBaseColorTexture()), e = await first(shiny.getEmissiveTexture()); console.log('tex_shiny colour', c, 'emissive', e);
    shiny.setBaseColorTexture(null).setBaseColorFactor([...c, 1]).setEmissiveTexture(null).setEmissiveFactor(e).setName('tail_panel');
    // Plain plates.
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="112"><rect width="512" height="112" fill="#e9ebee"/><rect x="5" y="5" width="502" height="102" rx="10" fill="none" stroke="#16243f" stroke-width="4"/><text x="256" y="85" font-family="Inter Display" font-weight="700" font-size="84" text-anchor="middle" fill="#16243f">VH 9110</text></svg>';
    mat('license').setBaseColorTexture(doc.createTexture('plate').setMimeType('image/webp').setImage(new Uint8Array(await sharp(Buffer.from(svg)).webp({quality: 92}).toBuffer()))).setName('plate');
    for (const p of body.getMesh().listPrimitives()) if (p.getMaterial().getName() === 'plate') {
        const P = p.getAttribute('POSITION'), I = p.getIndices(), uv = new Float32Array(P.getCount() * 2), v = [];
        for (const s of [1, -1]) {
            const set = new Set(); for (let i = 0; i < I.getCount(); i++) { P.getElement(I.getScalar(i), v); if (Math.sign(v[2]) === s) set.add(I.getScalar(i)); }
            const q = [...set].map(i => [i, ...P.getElement(i, [])]), lo = k => Math.min(...q.map(a => a[k])), hi = k => Math.max(...q.map(a => a[k])); console.log('plate', s > 0 ? 'front' : 'rear', 'w/h', ((hi(1) - lo(1)) / (hi(2) - lo(2))).toFixed(2));
            for (const [i, x, y] of q) { const u = (x - lo(1)) / (hi(1) - lo(1)); uv[i * 2] = s > 0 ? u : 1 - u; uv[i * 2 + 1] = (hi(2) - y) / (hi(2) - lo(2)); }
        }
        p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(P.getBuffer()));
    }
    // Tyres: the sidewall square of the texture carries a tyre maker's name. Fill it with its own middle colour, tread untouched.
    const rub = mat('rubber');
    for (const [t, n] of [[rub.getBaseColorTexture(), 'tyre_base'], [rub.getNormalTexture(), 'tyre_normal']]) {
        const {data, info} = await sharp(t.getImage()).raw().toBuffer({resolveWithObject: true}), w = info.width, h = info.height, ch = info.channels, at = (Math.round(.73 * h) * w + Math.round(.27 * w)) * ch, x0 = Math.round(.015 * w), x1 = Math.round(.535 * w), y0 = Math.round(.47 * h), y1 = Math.round(.985 * h);
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.copy(data, (y * w + x) * ch, at, at + 3);
        t.setImage(new Uint8Array(await sharp(data, {raw: {width: w, height: h, channels: ch}}).webp({quality: 88}).toBuffer())).setMimeType('image/webp').setName(n);
    }
    await doc.transform(prune({keepAttributes: false, keepSolidTextures: true})); await io.write(dst, doc);
}

async function ferrari() {
    // Two meshes and two colours change. Every other Draco block is copied byte for byte, so the rest of the car is exactly what it was.
    const doc = await io.read(src), glb = fs.readFileSync(src), jl = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + jl)), bin = glb.subarray(28 + jl);
    const node = n => doc.getRoot().listNodes().find(q => q.getName() === n && q.getMesh()), box = (c, x0, x1, y0, y1, z0, z1) => { const ax = c.lo[0] >= 0 ? [c.lo[0], c.hi[0]] : c.hi[0] <= 0 ? [-c.hi[0], -c.lo[0]] : [0, Math.max(-c.lo[0], c.hi[0])]; return ax[0] >= x0 && ax[1] <= x1 && c.lo[1] >= y0 && c.hi[1] <= y1 && c.lo[2] >= z0 && c.hi[2] <= z1; };
    const marks = {
        chrome: [['front horse', 0, .04, .24, .34, -2.21, -2.19], ['rear horse', 0, .04, .78, .90, 2.16, 2.21], ['rear deck script', 0, .11, .94, .955, 1.90, 1.94], ['side script', .915, .935, .355, .385, .84, 1.0], ['dashboard script', .43, .53, .785, .805, -.60, -.58], ['bonnet badge frame', 0, .025, .57, .605, -2.13, -2.06], ['wing shield frame', .88, .95, .69, .785, -.85, -.755]],
        interior_dark: [['side script backing', .915, .935, .355, .385, .84, 1.0]],
        yellow_trim: [['bonnet badge', 0, .025, .57, .605, -2.13, -2.06], ['wing shield', .88, .95, .69, .785, -.85, -.755]]
    };
    const clean = new Document(); clean.createBuffer(); clean.createScene(); clean.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, quantizationBits: {POSITION: 16, NORMAL: 12}, encodeSpeed: 1, decodeSpeed: 5});
    for (const [name, list] of Object.entries(marks)) {
        const n = node(name), p = n.getMesh().listPrimitives()[0], gone = {}, left = [], plates = [];
        for (const c of pieces(n, p)) { const m = list.find(([, ...b]) => box(c, ...b)); if (m) gone[m[0]] = (gone[m[0]] || 0) + c.tris.length; if (m && name === 'yellow_trim') plates.push([c.pts, m[1] > .5 ? 0 : 1, m[1] > .5 ? Math.sign(c.lo[0]) : 1]); if (!m) left.push(...c.tris); }
        console.log(name, 'removed', JSON.stringify(gone), 'left', left.length); if (Object.keys(gone).length !== list.length) throw new Error('a mark was not found');
        keep(doc, p, left); if (name === 'yellow_trim') { // the badge plates give way to lids; this mesh holds them and the tachometer face
            const b = node('body'), bp = b.getMesh().listPrimitives()[0], M = n.getWorldMatrix(), rot = (v, w) => [0, 1, 2].map(k => { const d = [0, 1, 2].map(r => v[r] - w * M[12 + r]); return M[4 * k] * d[0] + M[4 * k + 1] * d[1] + M[4 * k + 2] * d[2]; }), pos = [...p.getAttribute('POSITION').getArray()], nor = [...p.getAttribute('NORMAL').getArray()], uv = [...p.getAttribute('TEXCOORD_0').getArray()], ix = [...p.getIndices().getArray()];
            for (const [plate, ax, sign] of plates) { const o = pos.length / 3, [q, w, f] = lid(b, bp, plate, ax, sign); pos.push(...q.flatMap(v => rot(v, 1))); nor.push(...w.flatMap(v => rot(v, 0))); uv.push(...q.flatMap(v => [v[ax ? 0 : 1], v[2]])); ix.push(...f.map(i => i + o)); }
            const acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(p.getIndices().getBuffer()); p.setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array(uv), 'VEC2')).setIndices(acc(new Uint16Array(ix), 'SCALAR'));
        }
        const q = clean.createPrimitive(); for (const [s, a] of [...p.listSemantics().map(s => [s, p.getAttribute(s)]), [null, p.getIndices()]]) { const k = clean.createAccessor().setType(a.getType()).setArray(a.getArray()).setBuffer(clean.getRoot().listBuffers()[0]); s ? q.setAttribute(s, k) : q.setIndices(k); }
        clean.getRoot().listScenes()[0].addChild(clean.createNode(name).setMesh(clean.createMesh(name).addPrimitive(q)));
    }
    const packed = Buffer.from(await io.writeBinary(clean)), pl = packed.readUInt32LE(12), K = JSON.parse(packed.subarray(20, 20 + pl)), kb = packed.subarray(28 + pl), swap = new Map();
    for (const m of K.meshes) {
        const a = J.meshes.find(q => q.name === m.name).primitives[0], b = m.primitives[0], D = 'KHR_draco_mesh_compression', v = K.bufferViews[b.extensions[D].bufferView];
        swap.set(a.extensions[D].bufferView, kb.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); a.extensions[D].attributes = b.extensions[D].attributes;
        for (const s of Object.keys(b.attributes)) { const {count, min, max} = K.accessors[b.attributes[s]]; Object.assign(J.accessors[a.attributes[s]], {count}, min ? {min, max} : {}); } J.accessors[a.indices].count = K.accessors[b.indices].count; J.accessors[a.indices].componentType = K.accessors[b.indices].componentType;
    }
    const y = J.materials.find(m => m.name === 'Ferrari_Yellow'); y.name = 'Trim_Graphite'; y.pbrMetallicRoughness.baseColorFactor = [.09, .095, .105, 1];
    // The lids over the badge pockets (and the tachometer face, the rest of this mesh) take the car's paint: the game paints every material called "body".
    const body = structuredClone(J.materials.find(m => m.name === 'Body_Color')); body.name = 'body'; J.materials.push(body); J.meshes.find(q => q.name === 'yellow_trim').primitives[0].material = J.materials.length - 1;
    J.asset.extras = {changes: 'Badges and lettering removed, yellow parts recoloured (tools/cars/debrand.mjs)'};
    const parts = []; let o = 0; J.bufferViews.forEach((v, i) => { const b = swap.get(i) ?? bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), pad = (4 - b.length % 4) % 4; v.byteOffset = o; v.byteLength = b.length; parts.push(b, Buffer.alloc(pad)); o += b.length + pad; }); J.buffers[0].byteLength = o;
    let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const head = Buffer.alloc(20), h2 = Buffer.alloc(8);
    head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + o, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); h2.writeUInt32LE(o, 0); h2.writeUInt32LE(0x004e4942, 4);
    fs.writeFileSync(dst, Buffer.concat([head, js, h2, ...parts]));
}
await ({porsche, ferrari})[which]();
console.log(dst, fs.statSync(src).size, '->', fs.statSync(dst).size);
