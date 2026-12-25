// T-039: one vertex and one index buffer on the GPU for everything the city shows. Pieces come and go in it (a building in one
// of its three forms, a square of street), nothing of them stays in the heap, and a frame draws any number of them with one
// call: a mesh on the multi-draw path of three.js whose lists of ranges are written here before each frame.
export const STRIDE = 32;
class Space {      // first fit in a sorted list of holes
    constructor(size) { this.size = size; this.at = [0]; this.len = [size]; this.used = 0; }
    take(n) { for (let i = 0; i < this.at.length; i++) if (this.len[i] >= n) { const a = this.at[i]; if (this.len[i] === n) { this.at.splice(i, 1); this.len.splice(i, 1); } else { this.at[i] += n; this.len[i] -= n; } this.used += n; return a; } return -1; }
    give(a, n) {
        if (!n) return; this.used -= n; let lo = 0, hi = this.at.length; while (lo < hi) { const m = lo + hi >> 1; if (this.at[m] < a) lo = m + 1; else hi = m; }
        const before = lo > 0 && this.at[lo - 1] + this.len[lo - 1] === a, after = lo < this.at.length && a + n === this.at[lo];
        if (before && after) { this.len[lo - 1] += n + this.len[lo]; this.at.splice(lo, 1); this.len.splice(lo, 1); } else if (before) this.len[lo - 1] += n; else if (after) { this.at[lo] = a; this.len[lo] += n; } else { this.at.splice(lo, 0, a); this.len.splice(lo, 0, n); }
    }
}
export function createArena(T, gl, vertices, indices) {
    const V = new Space(vertices), I = new Space(indices), make = (target, bytes) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, bytes, gl.STATIC_DRAW); gl.bindBuffer(target, null); return b; };
    // An index buffer must be bound as one first; that binding belongs to the current vertex array, so none is current meanwhile.
    const vbo = make(gl.COPY_WRITE_BUFFER, vertices * STRIDE), array = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); const ibo = make(gl.ELEMENT_ARRAY_BUFFER, indices * 4); gl.bindVertexArray(array);
    // Interleaved views of a buffer that three.js did not make: to its two kinds of attribute at once, each its own "data".
    const attribute = (type, size, itemSize, offset, normalized = false) => { const a = { isBufferAttribute: true, isGLBufferAttribute: true, isInterleavedBufferAttribute: true, buffer: vbo, type, elementSize: size, stride: STRIDE / size, itemSize, offset, normalized, count: vertices, version: 0, name: '' }; a.data = a; return a; };
    const geometry = new T.BufferGeometry(); geometry.name = 'W2 tokyo arena';
    geometry.setAttribute('position', attribute(gl.FLOAT, 4, 3, 0)); geometry.setAttribute('normal', attribute(gl.BYTE, 1, 4, 12, true)); geometry.setAttribute('color', attribute(gl.UNSIGNED_BYTE, 1, 4, 16, true)); geometry.setAttribute('uv', attribute(gl.FLOAT, 4, 2, 5)); geometry.setAttribute('aMat', attribute(gl.UNSIGNED_BYTE, 1, 4, 28));
    const index = new T.GLBufferAttribute(ibo, gl.UNSIGNED_INT, 1, 4, indices); geometry.index = index; geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    return {
        geometry, V, I,
        // A block of jobs.js -> its range, or null when there is no room. An empty block needs none.
        put({ n, m, data }) {
            if (!m) return { v: 0, n: 0, i: 0, m: 0 };
            const v = V.take(n); if (v < 0) return null; const i = I.take(m); if (i < 0) { V.give(v, n); return null; }
            const list = new Uint32Array(data, n * STRIDE, m); if (v) for (let k = 0; k < m; k++) list[k] += v;
            gl.bindBuffer(gl.COPY_WRITE_BUFFER, vbo); gl.bufferSubData(gl.COPY_WRITE_BUFFER, v * STRIDE, new Uint8Array(data, 0, n * STRIDE)); gl.bindBuffer(gl.COPY_WRITE_BUFFER, ibo); gl.bufferSubData(gl.COPY_WRITE_BUFFER, i * 4, list); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
            return { v, n, i, m };
        },
        drop(r) { if (r && r.m) { V.give(r.v, r.n); I.give(r.i, r.m); } },
        dispose() { geometry.dispose(); gl.deleteBuffer(vbo); gl.deleteBuffer(ibo); }
    };
}
// A mesh whose ranges are listed anew for each frame, nearest first.
export function createBatch(T, geometry, material, name, cap) {
    const mesh = new T.Mesh(geometry, material), key = new Float32Array(cap), from = new Int32Array(cap), many = new Int32Array(cap), order = new Uint16Array(cap); let n = 0;
    Object.assign(mesh, { name: 'W2 tokyo ' + name, isBatchedMesh: true, _multiDrawStarts: new Int32Array(cap), _multiDrawCounts: new Int32Array(cap), _multiDrawCount: 0, _matricesTexture: null, frustumCulled: false, matrixAutoUpdate: false, triangles: 0, overflow: 0 });
    mesh.raycast = () => {};
    mesh.begin = () => { n = 0; };
    mesh.add = (start, count, d) => { if (!count) return; if (n && from[n - 1] + many[n - 1] === start) { many[n - 1] += count; return; } if (n >= cap) { mesh.overflow++; return; } key[n] = d; from[n] = start; many[n] = count; n++; };
    mesh.end = (sorted = true) => { let t = 0; for (let i = 0; i < n; i++) order[i] = i; if (sorted) order.subarray(0, n).sort((a, b) => key[a] - key[b]); for (let i = 0; i < n; i++) { mesh._multiDrawStarts[i] = from[order[i]] * 4; mesh._multiDrawCounts[i] = many[order[i]]; t += many[order[i]]; } mesh._multiDrawCount = n; mesh.triangles = t / 3; };
    return mesh;
}
