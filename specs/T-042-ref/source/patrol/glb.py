import json, struct, pickle, sys, numpy as np
from surf import join, mirror, Mesh
from car import PAL, WY, AX, RW
from decim import weld
NAME = {'paint': 'vh_Paint_Material', 'glass': 'vh_Window_Material', 'tyre': 'vh_tyre'}
def lin(c): return [float(q) for q in c]
def write(path, b, W):
    J = dict(asset=dict(version='2.0', generator='vice-horizon car builder'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[], extensionsUsed=['KHR_materials_emissive_strength', 'KHR_materials_clearcoat']); B = bytearray(); mats = {}
    def mat(n):
        if n not in mats:
            p = PAL[n]; e = p.get('emit', 0); a = p.get('alpha', 1); m = dict(name=NAME.get(n, 'vh_'+n), pbrMetallicRoughness=dict(baseColorFactor=lin(p['col'])+[a], metallicFactor=p.get('metal', 0), roughnessFactor=p.get('rough', .4)))
            if e: m['emissiveFactor'] = lin(p['col']); m['extensions'] = dict(KHR_materials_emissive_strength=dict(emissiveStrength=e*.5))
            if p.get('coat'): m.setdefault('extensions', {})['KHR_materials_clearcoat'] = dict(clearcoatFactor=p['coat'], clearcoatRoughnessFactor=.04)
            if n == 'decal': m['alphaMode'] = 'BLEND'; m['pbrMetallicRoughness']['baseColorTexture'] = dict(index=0)
            if a < 1: m['alphaMode'] = 'BLEND'
            mats[n] = len(J['materials']); J['materials'].append(m)
        return mats[n]
    def acc(a, ct, ty, tgt, mm=False):
        while len(B) % 4: B.append(0)
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes, target=tgt)); B.extend(a.tobytes()); q = dict(bufferView=len(J['bufferViews'])-1, componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty)
        if mm: q['min'] = a.min(0).tolist(); q['max'] = a.max(0).tolist()
        J['accessors'].append(q); return len(J['accessors'])-1
    def node(name, M, pos=None):
        pr = []
        for n in sorted(set(M.m.tolist())):
            s = M.sub(M.m == n); u, inv = np.unique(s.f, return_inverse=True); v = s.v[u][:, [1, 2, 0]].astype('<f4'); nn = s.n[u][:, [1, 2, 0]]; nn = (nn/(np.linalg.norm(nn, axis=1, keepdims=True)+1e-12)).astype('<f4'); ix = inv.reshape(-1).astype('<u4' if len(u) > 65535 else '<u2')
            pr.append(dict(attributes=dict(POSITION=acc(v, 5126, 'VEC3', 34962, True), NORMAL=acc(nn, 5126, 'VEC3', 34962)), indices=acc(ix, 5125 if ix.itemsize == 4 else 5123, 'SCALAR', 34963), material=mat(n)))
        J['meshes'].append(dict(name=name, primitives=pr)); nd = dict(name=name, mesh=len(J['meshes'])-1)
        if pos: nd['translation'] = pos
        J['nodes'].append(nd); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    cal = []
    for s, n in ((1, 'f'), (-1, 'r')):
        for sy, l in ((1, 'l'), (-1, 'r')):
            w = weld(W[n][0]); w = w if sy > 0 else mirror(w); d = .245/2 if s > 0 else .285/2; w = w.copy(); w.v[:, 1] += d*sy; node(f'wheel_{n}{l}', w, [float((WY[s]-d)*sy), RW, float(s*AX)])
            c = W[n][1].copy(); c = c if sy > 0 else mirror(c); c.v += [s*AX, WY[s]*sy, RW]; cal.append(c)
    node('body', join([b]+cal)); D = b.decals; o = 0; vs, ns, us, fs = [], [], [], []
    for q in D: vs.append(q.v); ns.append(q.n); us.append(q.uv); fs.append(q.f+o); o += len(q.v)
    v, nn, u, ix = np.concatenate(vs)[:, [1, 2, 0]].astype('<f4'), np.concatenate(ns)[:, [1, 2, 0]].astype('<f4'), np.concatenate(us).astype('<f4'), np.concatenate(fs).ravel().astype('<u2'); J['meshes'][-1]['primitives'].append(dict(attributes=dict(POSITION=acc(v, 5126, 'VEC3', 34962, True), NORMAL=acc(nn, 5126, 'VEC3', 34962), TEXCOORD_0=acc(u, 5126, 'VEC2', 34962)), indices=acc(ix, 5123, 'SCALAR', 34963), material=mat('decal')))
    from PIL import Image; import io; im = io.BytesIO(); Image.open('atlas.png').save(im, 'WEBP', quality=88); im = im.getvalue()
    while len(B) % 4: B.append(0)
    J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=len(im))); B.extend(im); J['images'] = [dict(bufferView=len(J['bufferViews'])-1, mimeType='image/webp', name='livery')]; J['textures'] = [dict(extensions=dict(EXT_texture_webp=dict(source=0)))]; J['samplers'] = []; del J['samplers']; J['extensionsUsed'].append('EXT_texture_webp'); print('decal tris', len(ix)//3); J['buffers'] = [dict(byteLength=len(B))]
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' '*(-len(j) % 4); B += b'\0'*(-len(B) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12+8+len(j)+8+len(B))+struct.pack('<I4s', len(j), b'JSON')+j+struct.pack('<I4s', len(B), b'BIN\0')+bytes(B)); print(path, round((28+len(j)+len(B))/1e6, 2), 'MB', 'tris', len(b.f)+4*len(W['f'][0].f), 'materials', len(mats))
if __name__ == '__main__': write('sample.glb', *pickle.load(open('car.pkl', 'rb')))
