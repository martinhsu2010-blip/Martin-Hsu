"""Welds, simplifies the smooth surfaces and keeps exact normals; feature edges stay."""
import bpy, numpy as np
from surf import Mesh
def weld(M):
    k = np.round(np.c_[M.v, M.n*.2], 4); _, i, j = np.unique(k, axis=0, return_index=True, return_inverse=True); j = j.ravel(); f = j[M.f]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    M = Mesh(M.v[i], M.n[i], f[ok], M.m[ok]); q = M.v[M.f]; a = np.linalg.norm(np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]), axis=1); return M.sub(a > 1e-9)
def decimate(M, ratio, nfn=None):
    """Edge collapse on one part; open borders are kept. Normals: from nfn (exact surface) or nearest original vertex."""
    from scipy.spatial import cKDTree
    M = weld(M); me = bpy.data.meshes.new('d'); u, i, j = np.unique(np.round(M.v, 6), axis=0, return_index=True, return_inverse=True); me.from_pydata(M.v[i].tolist(), [], j.ravel()[M.f].tolist()); me.update(); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o)
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); g = o.vertex_groups.new(name='g'); bi = {v.index for e in bm.edges if len(e.link_faces) != 2 for v in e.verts}; bm.free(); g.add([v.index for v in me.vertices if v.index not in bi], 1.0, 'REPLACE'); g.add(list(bi), 0.0, 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.vertex_group = 'g'; m.vertex_group_factor = 4; m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles()
    v = np.array([p.co[:] for p in e.vertices]); f = np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(o)
    if nfn: return Mesh(v, nfn(v), f, M.m[0])
    c = v[f]; g = np.cross(c[:, 1]-c[:, 0], c[:, 2]-c[:, 0]); g /= np.linalg.norm(g, axis=1, keepdims=True)+1e-12; t = cKDTree(M.v); D, I = t.query(c.reshape(-1, 3), k=8); fn = np.repeat(g, 3, 0); a = np.einsum('ijk,ik->ij', M.n[I], fn); a = np.where(D < D[:, :1]+2e-3, a, -2); b = a.argmax(1); n = M.n[I[np.arange(len(b)), b]]; bad = a.max(1) < .5; n[bad] = fn[bad]
    return weld(Mesh(c.reshape(-1, 3), n, np.arange(len(n)).reshape(-1, 3), M.m[0]))
