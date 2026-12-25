"""Builds one of our own cars from code and packs it: python3 -B tools/cars/build.py coupe|patrol out.glb
Python makes the exact surfaces (numpy, scipy, scikit-image, pillow), pack.mjs simplifies them without cracks and writes the GLB. Versions: requirements.txt, package.json."""
import json, os, subprocess, sys, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); car_id, out = sys.argv[1], os.path.abspath(sys.argv[2]); sys.path[:0] = [HERE, os.path.join(HERE, car_id)]
from surf import join, mirror, tidy
from car import PAL, WY, AX, RW, car
from PIL import Image
OWN = {'paint': 'vh_Paint_Material', 'glass': 'vh_Window_Material', 'white': 'vh_white', 'lens': 'vh_lens', 'drl': 'vh_lamps', 'tail': 'vh_lamps', 'copR': 'vh_cop_red', 'copB': 'vh_cop_blue', 'line': 'vh_lines', 'decal': 'vh_livery'}   # everything else: one swatch material
BUDGET = {'coupe': 50000, 'patrol': 32300}                                    # triangles of the body without lines and lettering
SW = sorted(PAL); W_ = 32
srgb = lambda c: np.where(np.asarray(c) <= .0031308, np.asarray(c)*12.92, 1.055*np.maximum(np.asarray(c, float), 1e-9)**(1/2.4)-.055)
def swatches(tmp):
    base, orm, emi = (np.zeros((1, W_, 3), np.uint8) for _ in range(3))
    for i, n in enumerate(SW):
        p = PAL[n]; base[0, i] = np.round(255*srgb(p['col'])); orm[0, i] = [255, round(255*p.get('rough', .4)), round(255*p.get('metal', 0))]; e = p.get('emit', 0); emi[0, i] = np.round(255*srgb(np.array(p['col'])*e/4))
    for n, a in (('base', base), ('orm', orm), ('emissive', emi)): Image.fromarray(a).save(os.path.join(tmp, n+'.png'))
    u = np.abs(np.arange(64)+.5-32)*48/64; a = np.clip((4.3-u)/1.6, 0, 1); a = a*a*(3-2*a); L = np.zeros((8, 64, 4), np.uint8); L[..., :3] = 6; L[..., 3] = np.round(235*a); Image.fromarray(L).save(os.path.join(tmp, 'line.png'))
    if 'decal' in PAL: import decals; decals.atlas(os.path.join(tmp, 'livery.png'))
def main():
    b, W = car(); blob = bytearray(); nodes = []
    def put(a, ty): o = len(blob); blob.extend(np.ascontiguousarray(a, ty).tobytes()); return [o, a.size]
    def part(M, uv=None):
        r = []; names = np.array([OWN.get(m, 'vh_parts') for m in M.m])
        for n in sorted(set(names)):
            f = M.f[names == n]; m = M.m[names == n]; key = np.array([SW.index(q) if q in SW else 0 for q in m]); c = np.c_[f.ravel(), np.repeat(key, 3)]; u, inv = np.unique(c, axis=0, return_inverse=True); v = np.round(M.v[u[:, 0]], 4)[:, [1, 2, 0]]; nn = M.n[u[:, 0]][:, [1, 2, 0]]; nn = nn/(np.linalg.norm(nn, axis=1, keepdims=True)+1e-12)
            t = uv[u[:, 0]] if uv is not None else np.c_[(u[:, 1]+.5)/W_, np.full(len(u), .5)]; r.append(dict(mat=n, pos=put(v, '<f4'), nor=put(nn, '<f4'), uv=put(t, '<f4'), idx=put(inv.ravel(), '<u4')))
        return r
    cal = []
    for s, n in ((1, 'f'), (-1, 'r')):
        for sy, l in ((1, 'l'), (-1, 'r')):
            w = W[n][0]; w = w if sy > 0 else mirror(w); w = w.copy(); d = -(w.v[:, 1].min()+w.v[:, 1].max())/2; w.v[:, 1] += d; nodes.append(dict(name=f'wheel_{n}{l}', at=[float(WY[s]*sy-d), RW, float(s*AX)], parts=part(w)))
            c = W[n][1].copy(); c = c if sy > 0 else mirror(c); c.v += [s*AX, WY[s]*sy, RW]; cal.append(c)
    nodes.append(dict(name='body', at=[0, 0, 0], parts=part(tidy(join([b]+cal))), keep=part(join(b.keep)), overlay=[p for q in b.decals for p in part(q, q.uv)]))
    with tempfile.TemporaryDirectory() as tmp:
        swatches(tmp); open(os.path.join(tmp, 'mesh.bin'), 'wb').write(blob); mats = {}
        for n in sorted({OWN.get(m, 'vh_parts') for m in SW} | {'vh_lines'}):
            k = next((k for k, v in OWN.items() if v == n), None); mats[n] = PAL.get(k, {}) if k else {}
        json.dump(dict(car=car_id, budget=BUDGET[car_id], materials=mats, nodes=nodes), open(os.path.join(tmp, 'mesh.json'), 'w')); subprocess.run(['node', os.path.join(HERE, 'pack.mjs'), tmp, out], check=True)
main()
