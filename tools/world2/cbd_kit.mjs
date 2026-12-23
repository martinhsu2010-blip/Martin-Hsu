// T-032 L3a-3: the parts of assets/kit/kit-near.glb in Node, as loadKit() of js/world2/cbd/geometry.js
// returns them in the browser: { name: { p, n, rgb, index } }. Used by cbd_check.mjs (CB10).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const root = new URL('../../', import.meta.url), require = createRequire(import.meta.url);
export async function kitParts() {
    // The plain JavaScript build is a CommonJS script; the repository's package scope would make it a module.
    const module = { exports: {} };
    new Function('module', 'exports', 'require', '__dirname', '__filename', readFileSync(new URL('libs/draco/draco_decoder.js', root), 'utf8'))(module, module.exports, require, '.', 'draco_decoder.js');
    const D = await module.exports({}), decoder = new D.Decoder(), file = readFileSync(new URL('assets/kit/kit-near.glb', root)), size = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + size)), bin = file.subarray(28 + size), parts = {};
    for (const node of json.nodes) {   // nodes share meshes (bays 3-5 use the glass of 0-2)
        const mesh = json.meshes[node.mesh], e = mesh.primitives[0].extensions.KHR_draco_mesh_compression, view = json.bufferViews[e.bufferView], bytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), buffer = new D.DecoderBuffer(), m = new D.Mesh();
        buffer.Init(new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length), bytes.length);
        const s = decoder.DecodeBufferToMesh(buffer, m);
        if (!s.ok()) throw Error('kit part ' + node.name);
        const read = (id, n, scale = 1) => { const a = new D.DracoFloat32Array(), at = decoder.GetAttributeByUniqueId(m, id); decoder.GetAttributeFloatForAllPoints(m, at, a); const w = at.num_components(), out = new Float32Array(m.num_points() * n); for (let i = 0; i < m.num_points(); i++) for (let k = 0; k < n; k++) out[i * n + k] = a.GetValue(i * w + k) / scale; D.destroy(a); return out; };
        const index = new Uint32Array(m.num_faces() * 3), f = new D.DracoInt32Array();
        for (let i = 0; i < m.num_faces(); i++) { decoder.GetFaceFromMesh(m, i, f); for (let k = 0; k < 3; k++) index[i * 3 + k] = f.GetValue(k); }
        parts[node.name] = { p: read(e.attributes.POSITION, 3), n: read(e.attributes.NORMAL, 3), rgb: read(e.attributes.COLOR_0, 3, 65535), index };
        D.destroy(f); D.destroy(m); D.destroy(buffer);
    }
    return parts;
}
