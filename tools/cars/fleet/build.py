"""Build the fleet: python tools/cars/fleet/build.py <out.glb> [--only hatch,sedan] [--size 2048]. Everything is computed here; no outside model or picture is read."""
import argparse, json, os, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, map_coordinates
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.dirname(H)]
import shape as S, paint as A
from surf import Mesh, join, mirror, cut, tube, lathe, move
from models import MODELS, BY
SW = dict(black=(A.BLACK, 0, .7), rubber=((.021, .021, .022), 0, .85), plastic=(A.PLASTIC, 0, .6), gloss=(A.GLOSS, 0, .2), alu=((.70, .71, .71), 0, .42), chrome=(A.CHROME, 0, .06), paint=((1, 1, 1), 1, .30), steel=((.30, .30, .31), 0, .4), glass=(A.GLASS, 0, .13), mirror=((.35, .38, .42), 0, .05),
          teal=((.012, .195, .215), 0, .3), yellow=((.86, .47, .022), 0, .3), dark=((.004, .004, .004), 0, .9), amber=((.80, .28, .02), 0, .15, (0, 0, 1)), sign=((.90, .88, .80), 0, .4, (1, 0, 1)), red=((.42, .008, .008), 0, .13, (0, .6, 0)), lens=((.60, .62, .66), 0, .13, (.9, 0, 0)))
SWN = list(SW); RIMS = ['alloy5', 'alloy5b', 'alloy10', 'alloy6', 'aero', 'steel', 'truck', 'classic']
def solid(M, sw): M.m = np.full(len(M.f), 'sw:'+sw, object); return M
def rb(size, at, sw, r=.02, h=None, tris=None):
    """Rounded box."""
    s = np.array(size)/2; r = min(r, s.min()*.98); k = 2; V, N, F = [], [], []
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax+1) % 3, (ax+2) % 3; a = np.array([-1, -1, 1, 1.]); t = np.array([0, 1, 0, 1.]); g = []
            for i in range(4):
                for j in range(4):
                    p = np.zeros(3); n = np.zeros(3); p[ax] = sg*(s[ax]-r); n[ax] = sg
                    for q, w in ((u, i), (v, j)): p[q] = a[w]*(s[q]-r); n[q] = a[w]*(1 if w in (0, 3) else 0)
                    n /= np.linalg.norm(n); g.append((p+n*r, n))
            o = len(V); V += [q[0] for q in g]; N += [q[1] for q in g]
            for i in range(3):
                for j in range(3): p, q, c, d = o+i*4+j, o+i*4+4+j, o+i*4+5+j, o+i*4+1+j; F += [(p, q, c), (p, c, d)] if sg > 0 else [(p, c, q), (p, d, c)]
    return solid(Mesh(np.array(V)+at, N, F), sw)
def both(M): return join([M, mirror(M)])
def ysurf(c, x, z):
    """Side of the body at (x, z), outermost."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); Y = np.linspace(c.wm+.08, 0, 90); F = np.stack([c(np.stack([x, np.full(x.shape, y), z], -1)) for y in Y]); i = np.argmax(F < 0, 0); return np.where((F < 0).any(0), Y[i], c.hw-.05)
def body(c, h, whole=False):
    M = S.surface(c, h, (c.x0-.08, 0, c.zb-.06), (c.x1+.08, c.wm+.09, c.Hm+.07), 'body'); yi = c.hw-.34-(.22 if c.bus else 0); M = cut(M, c.arch_sd, lambda q: q[:, 1] > yi-.1); M = cut(M, lambda p: p[:, 1]-yi, lambda q: c.arch_sd(q) < .02)
    if whole: return M
    q = M.center(); gone = (c.arch_sd(q) < 0) & (q[:, 1] > yi); gone |= (q[:, 2] < c.zb+.02) & (q[:, 1] < 0); return M.sub(~gone), yi
def liner(c, yi, n=22):
    out = []
    for a in (c.half, -c.half):
        if c.box and a < 0: continue
        R = c.rw+c.arch; lo = np.arcsin(np.clip((c.zb-c.rw)/R, -1, 1)); t = np.linspace(lo, np.pi-lo, n); x, z = a+R*np.cos(t), c.rw+R*np.sin(t); z = np.maximum(z, c.floor(x)+.004); yo = ysurf(c, x+.012*np.cos(t), z+.012*np.sin(t)); V = np.r_[np.c_[x, yo, z], np.c_[x, np.full(n, yi), z], [[a, yi, max(c.zb, c.floor(a))+.004]]]; N = np.r_[np.c_[-np.cos(t), 0*t, -np.sin(t)], np.c_[-np.cos(t), 0*t, -np.sin(t)], [[0, 1, 0]]]; F = []
        for i in range(n-1): F += [(i, i+1, n+i+1), (i, n+i+1, n+i), (n+i, n+i+1, 2*n)]
        out.append(Mesh(V, N, F, 'sw:dark'))
    return join(out)
def orient(M):
    q = M.v[M.f]; k = (np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0])*M.n[M.f].sum(1)).sum(1) < 0; M.f = M.f.copy(); M.f[k] = M.f[k][:, ::-1]; return M
def face(c, front, y, z):
    """x of the nose or the tail at (y, z)."""
    X = np.linspace(c.x1+.1, 0, 700) if front else np.linspace(c.x0-.1, 0, 700); F = c(np.stack([X, np.full(700, y), np.full(700, z)], -1)); return X[np.argmax(F < 0)]
def bits(c):
    """Parts that stand off the body: mirrors, handles, plates, rails, sign."""
    out = []; m = c.livery; skin = 'plastic' if c.id in ('van', 'truck') else 'paint' if not m else {'taxi': 'yellow'}.get(m, 'plastic')
    for front in (True, False):                                                     # number plates follow the face
        z = c.plate_f if front else c.plate_r; w, h = (.33/2, .165/2) if not c.chrome else (.26/2, .13/2); xs = [face(c, front, y, zz) for y in (0, w*.95) for zz in (z-h*.9, z, z+h*.9)]; x = (max(xs)+.012) if front else (min(xs)-.012); sg = 1 if front else -1
        V = [(x, -w*sg, z-h), (x, w*sg, z-h), (x, w*sg, z+h), (x, -w*sg, z+h)]; q = Mesh(V, [(sg, 0, 0)]*4, [(0, 1, 2), (0, 2, 3)], 'plate'); q.uvp = np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float); out.append(q); out.append(rb((.022, 2*w+.02, 2*h+.02), (x-sg*.0125, 0, z), 'black', .008))
    if c.bus:
        for y in (1, -1): out += [solid(tube([(c.xf-.10, y*1.10, 2.62), (c.xf+.16, y*1.20, 2.60), (c.xf+.24, y*1.24, 2.42)], [(.018*np.cos(t), .018*np.sin(t)) for t in np.linspace(0, 2*np.pi, 6, endpoint=False)], 'x'), 'plastic'), rb((.13, .23, .42), (c.xf+.24, y*1.24, 2.20), 'plastic', .045), Mesh([(c.xf+.173, y*1.24+a, 2.20+b) for a, b in ((-.09, -.17), (.09, -.17), (.09, .17), (-.09, .17))], [(-1, 0, 0)]*4, [(0, 1, 2), (0, 2, 3)], 'sw:mirror')]
        out += [rb((2.2, 1.7, .16), (-1.6, 0, 3.06), 'alu', .06), rb((1.3, 1.5, .13), (2.1, 0, 3.05), 'alu', .05), rb((.9, 1.6, .20), (-4.4, 0, 3.05), 'steel', .05)]
    elif c.id == 'truck':
        for y in (1, -1): out += [solid(tube([(2.42, y*.90, 1.86), (2.62, y*1.06, 1.88), (2.62, y*1.10, 1.40), (2.50, y*.94, 1.30)], [(.012*np.cos(t), .012*np.sin(t)) for t in np.linspace(0, 2*np.pi, 6, endpoint=False)], 'x'), 'plastic'), rb((.08, .20, .34), (2.61, y*1.10, 1.64), 'plastic', .035), Mesh([(2.567, y*1.10+a, 1.64+b) for a, b in ((-.08, -.14), (.08, -.14), (.08, .14), (-.08, .14))], [(-1, 0, 0)]*4, [(0, 1, 2), (0, 2, 3)], 'sw:mirror')]
        t = np.linspace(.25, np.pi-.25, 9)
        out += [both(solid(tube([(-c.half+.47*np.cos(a), .80, .36+.47*np.sin(a)) for a in t], [(-.18, -.008), (.18, -.008), (.18, .008), (-.18, .008)], 'x'), 'plastic')), both(rb((1.0, .32, .34), (.10, .70, .60), 'steel', .05)), both(rb((2.0, .02, .10), (-.55, .98, .60), 'alu', .009)), both(rb((2.0, .02, .10), (-.55, .98, .76), 'alu', .009)), rb((.12, 1.9, .10), (-2.60, 0, .48), 'steel', .02), rb((3.3, .5, .16), (-.9, 0, .66), 'black', .02)]
        return out+[]
    else:
        x = c.win[0]-(.24 if c.id != 'van' else .16) if c.id != 'classic' else c.half-.12; z = c.belt(x)+(.050 if c.id != 'classic' else -.02); y = float(ysurf(c, x, c.belt(x)-.06))-.012; k = 1.45 if c.id == 'van' else 1.15 if c.id in ('suv', 'pickup') else .62 if c.chrome else 1.08; s = np.array((.10, .20, .135))*k if c.id != 'van' else np.array((.12, .17, .30)); yy = y-.004+s[1]/2
        sk = 'chrome' if c.chrome else skin; o = [rb(s, (x+.02, yy, z+s[2]*.25), sk, min(s)*.46), rb((.06, .12, .05), (x+.02, y+.03, z-.055), 'plastic' if not c.chrome else 'chrome', .016), Mesh([(x+.02-s[0]/2-.002, yy+a*s[1]*.40, z+s[2]*.25+b*s[2]*.36) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(-1, 0, 0)]*4, [(0, 1, 2), (0, 2, 3)], 'sw:mirror')]
        if not c.chrome: o.append(rb((.022, .07, .014), (x+.02+s[0]/2-.006, yy+s[1]*.18, z+s[2]*.25), 'amber', .006))
        out += [both(orient(q)) for q in o]
    for x0, x1 in c.doors:                                                            # pull handles
        hx = x1+.13; z = c.handles_z or c.belt(hx)-.105; y = float(ysurf(c, hx, z)); out.append(both(rb((.17, .022, .024), (hx, y+.014, z), 'chrome' if c.livery or c.chrome else 'paint', .010)))
    if c.rails:
        a, b = c.rails; X = np.linspace(a, b, 9); out.append(both(solid(tube([(x, c.side(x, c.zt(x)-.03)-.07, c.top(x, c.side(x, c.zt(x)-.03)-.07)+.040-(.045 if i in (0, 8) else 0)) for i, x in enumerate(X)], [(-.014, -.012), (.014, -.012), (.014, .012), (-.014, .012)], 'x'), 'plastic' if c.id == 'suv' else 'chrome')))
    if c.sign: x, z = c.sign; out += [rb((.15, .46, .13), (x, 0, z+.065), 'sign', .03), rb((.17, .50, .02), (x, 0, z+.0), 'black', .008)]
    if c.id not in ('taxi', 'bus', 'truck', 'van', 'pickup', 'classic', 'city'): x = c.rear[2]+.16 if c.rear[0] == 'top' else c.win[1]+.30; out.append(rb((.17, .034, .055), (x, 0, float(c.top(x, 0.))+.018), 'paint', .015))
    if c.chrome:
        for front in (True, False): Y = np.linspace(-.66, .66, 11); out.append(solid(tube([(face(c, front, abs(y), .40)+(.045 if front else -.045) if abs(y) < .6 else face(c, front, .60, .40)-(.02 if front else -.02), y, .40) for y in Y], [(-.020, -.045), (.020, -.045), (.034, 0), (.020, .045), (-.020, .045)], 'x'), 'chrome'))
        u, v, r = c.round_lamp; x = face(c, True, u, v)+.004
        for prof, sw in (([(r+.012, -.10), (r+.016, .0), (r+.008, .018), (r-.006, .012)], 'chrome'), ([(r-.004, .010), (r*.72, .030), (r*.35, .042), (0, .046)], 'lens')):
            a = np.linspace(0, 2*np.pi, 20, endpoint=False); q = np.array(prof); k = len(q); V = np.stack([np.broadcast_to(q[:, 1], (20, k))+x, u+np.outer(np.cos(a), q[:, 0]), v+np.outer(np.sin(a), q[:, 0])], -1).reshape(-1, 3); T = np.gradient(q, axis=0); m = np.stack([-T[:, 0], T[:, 1]], 1); m /= np.linalg.norm(m, axis=1, keepdims=True); N = np.stack([np.broadcast_to(m[:, 0], (20, k)), np.outer(np.cos(a), m[:, 1]), np.outer(np.sin(a), m[:, 1])], -1).reshape(-1, 3)
            out.append(both(orient(solid(Mesh(V, N, [t for i in range(20) for j in range(k-1) for t in ((i*k+j, (i+1) % 20*k+j, (i+1) % 20*k+j+1), (i*k+j, (i+1) % 20*k+j+1, i*k+j+1))]), sw))))
    return out
def rack(c):
    """What some cars carry on the roof: a box on two bars, or a ladder on a van."""
    if c.id not in ('estate', 'suv', 'van'): return []
    X = (.0, -1.1, -2.1) if c.id == 'van' else (-.35, -1.25); w = c.side(X[0], c.zt(X[0])-.03)-.05; z = float(c.top(X[0], 0.))+.075; o = []
    for x in X: h = float(c.top(x, w)); o += [rb((.05, 2*w, .028), (x, 0, z), 'plastic', .012), both(rb((.05, .05, z-h+.05), (x, w-.03, (z+h)/2-.02), 'plastic', .012))]
    if c.id != 'van': return o+[rb((1.55, .78, .17), (-.80, .0, z+.10), 'black', .075), rb((1.50, .72, .20), (-.80, .0, z+.20), 'gloss', .095)]
    o += [rb((2.9, .05, .07), (-1.0, y, z+.05), 'alu', .012) for y in (.10, .52)]; return o+[rb((.035, .40, .035), (.30-.28*i, .31, z+.05), 'alu', .010) for i in range(10)]
def wheel(c, lod):
    R, w = c.rw, c.tw/2; n = (30, 14, 8)[lod]; ri = R-(.105 if c.rw < .36 else .115) if not c.chrome else R-.075; ri = R*.70 if c.rim_ in ('steel', 'truck') and not c.bus else ri
    if lod == 0: prof = [(ri, w-.012), (ri+.012, w), (R-.03, w), (R-.010, w-.016), (R, w-.045), (R, -w+.045), (R-.010, -w+.016), (R-.03, -w), (ri*.6, -w)]
    elif lod == 1: prof = [(ri, w), (R-.012, w), (R, w-.03), (R, -w+.03), (R-.02, -w)]
    else: prof = [(ri, w), (R, w), (R, -w)]
    a = np.linspace(0, 2*np.pi, n, endpoint=False); P = np.array(prof); k = len(P); T = np.gradient(P, axis=0); N2 = np.stack([-T[:, 1], T[:, 0]], 1); N2 /= np.linalg.norm(N2, axis=1, keepdims=True); N2 *= np.sign((N2*(P-[R*.8, 0])).sum(1))[:, None]
    V = np.stack([np.outer(np.cos(a), P[:, 0]), np.broadcast_to(P[:, 1], (n, k)), np.outer(np.sin(a), P[:, 0])], -1).reshape(-1, 3); N = np.stack([np.outer(np.cos(a), N2[:, 0]), np.broadcast_to(N2[:, 1], (n, k)), np.outer(np.sin(a), N2[:, 0])], -1).reshape(-1, 3); F = []
    for i in range(n):
        for j in range(k-1): p, q = i*k+j, ((i+1) % n)*k+j; F += [(p, q, q+1), (p, q+1, p+1)]
    ty = orient(Mesh(V, N, F, 'sw:rubber')); rr = [(ri, w-.012), (ri*.93, w-.022), (ri*.86, w-.055), (ri*.5, w-.040), (ri*.17, w-.030), (0, w-.026)] if lod == 0 else [(ri, w), (ri*.5, w-.02), (0, w-.015)] if lod == 1 else [(ri, w), (0, w)]
    if c.rim_ == 'truck' and lod < 2: rr = [(ri, w-.01), (ri*.9, w-.05), (ri*.6, w-.085), (ri*.42, w-.02), (ri*.2, w-.01), (0, w-.01)][::1 if lod == 0 else 1]
    if c.rim_ in ('classic', 'steel') and lod == 0: rr = [(ri, w-.012), (ri*.92, w-.03), (ri*.62, w-.028), (ri*.5, w-.012), (0, w+.004)]
    rr = np.array(rr); k = len(rr); V = np.stack([np.outer(np.cos(a), rr[:, 0]), np.broadcast_to(rr[:, 1], (n, k)), np.outer(np.sin(a), rr[:, 0])], -1).reshape(-1, 3); T = np.gradient(rr, axis=0); nn = np.stack([T[:, 1], -T[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True); N = np.stack([np.outer(np.cos(a), nn[:, 0]), np.broadcast_to(nn[:, 1], (n, k)), np.outer(np.sin(a), nn[:, 0])], -1).reshape(-1, 3); F = []
    for i in range(n):
        for j in range(k-1):
            p, q = i*k+j, ((i+1) % n)*k+j; F += [(p, q, q+1)] if j == k-2 else [(p, q, q+1), (p, q+1, p+1)]
    d = orient(Mesh(V, N, F, 'rim')); d.uvp = d.v[:, [0, 2]]/ri/2+.5; return ty, d
CH = dict(side=(0, 2, 1), top=(0, 1, 2), front=(1, 2, 0), rear=(1, 2, 0))
def rects(c):
    x0, x1, h = c.x0-.02, c.x1+.03, c.Hm+.03; w = c.wm+.03; z = c.zb-.03; k = .52 if c.bus else .75 if c.id == 'truck' else 1.; r = {'side': (x0, x1, z, h, k), 'top': (x0, x1, -.01, w, k*.64), 'front': (-.01, w, z, h, k*1.4), 'rear': (-.01, w, z, h, k*1.2)}
    if c.bus: r['right'] = r['side']
    return r
def depth(c, ch, st=.016):
    """Where the body is hit when looked at from outside: positions on a grid."""
    a0, a1, b0, b1, _ = rects(c)['side' if ch == 'right' else ch]; ia, ib, ic = CH['side' if ch == 'right' else ch]; ua, ub = np.arange(a0-.05, a1+.05, st), np.arange(b0-.05, b1+.05, st); U, V = np.meshgrid(ua, ub, indexing='ij')
    T = dict(side=np.linspace(c.wm+.05, 0, 46), top=np.linspace(c.Hm+.05, c.zb, 70), front=np.linspace(c.x1+.06, c.x1-min(3.2, c.x1-c.x0-1), 90), rear=np.linspace(c.x0-.06, c.x0+min(2.6, c.x1-c.x0-1), 80))['side' if ch == 'right' else ch]
    def f(t): P = np.empty(U.shape+(3,)); P[..., ia], P[..., ib], P[..., ic] = U, V, t; return c(P)
    lo, hi, done = np.full(U.shape, np.nan), np.full(U.shape, np.nan), np.zeros(U.shape, bool); p = T[0]
    for t in T[1:]: hit = (f(t) < 0) & ~done; lo[hit], hi[hit] = p, t; done |= hit; p = t
    l, q = np.nan_to_num(lo), np.nan_to_num(hi)
    for _ in range(9): m = (l+q)/2; s = f(m) < 0; q = np.where(s, m, q); l = np.where(s, l, m)
    i = distance_transform_edt(~done, return_distances=False, return_indices=True); return (l+q)[tuple(i)]/2, a0-.05, b0-.05, st, done
def charts(c, M, D, plain=False):
    """Give every triangle its picture: returns mesh with uv in chart metres and chart names."""
    q = M.v[M.f]; n = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)+1e-12; m = M.n[M.f].mean(1); m = m*.5+n*.5; ce = M.center(); W = np.stack([np.abs(m[:, 1]), m[:, 2]*1.02, m[:, 0]*.98, -m[:, 0]*.98], 1); W[:, 2] *= 1+.75*(ce[:, 0] > c.x1-.62); W[:, 3] *= 1+.6*(ce[:, 0] < c.x0+.45)*(c.box is None); W[:, 0] *= 1+1.2*(np.abs(c.arch_sd(ce)-.04) < .10)*(np.abs(m[:, 1]) > .3); k = np.argmax(W, 1); names = np.array(['side', 'top', 'front', 'rear'], object)[k]
    out = names.copy(); out[n[:, 2] < -.55] = 'sw:dark'
    for ch in ('side', 'top', 'front', 'rear'):
        g = out == ch
        if not g.any(): continue
        d, a, b, st, _ = D[ch]; ia, ib, ic = CH[ch]; p = np.abs(ce[g]) if False else ce[g].copy(); p[:, 1] = np.abs(p[:, 1]); t = map_coordinates(d, [(p[:, ia]-a)/st, (p[:, ib]-b)/st], order=1, mode='nearest'); far = np.abs(t-p[:, ic]) > (.16 if not plain else .3); w = np.flatnonzero(g)[far]
        out[w] = np.where((ce[w, 0] < c.box[1]+.06) & (ce[w, 2] > c.box[3]), 'sw:alu', 'sw:plastic') if c.box else 'sw:plastic' if c.bed else 'sw:dark'
    if c.box: out[(np.abs(ce[:, 0]-c.box[1]) < (.15 if plain else .035)) & (ce[:, 2] > c.box[3]) & (n[:, 0] > .5)] = 'sw:alu'
    if c.bed: x0, x1, w, zf = c.bed; out[(ce[:, 0] > x0-.01) & (ce[:, 0] < x1+.01) & (np.abs(ce[:, 1]) < w+.006) & (ce[:, 2] < 1.125)] = 'sw:plastic'
    if c.bus: out[(out == 'side') & (ce[:, 1] < 0)] = 'right'
    M.m = out; return M
def simplify(jobs):
    """jobs: [(mesh, triangles, error)] through meshoptimizer."""
    d = tempfile.mkdtemp(); J = []; B = b''
    for M, t, e in jobs: J.append(dict(v=len(M.v), f=len(M.f), o=len(B), target=int(t), error=e)); B += M.v.astype('<f4').tobytes()+M.n.astype('<f4').tobytes()+M.f.astype('<u4').tobytes()
    open(d+'/in.bin', 'wb').write(B); json.dump(J, open(d+'/in.json', 'w')); subprocess.run(['node', H+'/simplify.mjs', d], check=True); o = np.fromfile(d+'/out.bin', '<u4'); R = json.load(open(d+'/out.json')); out = []; p = 0
    for (M, _, _), r in zip(jobs, R): f = o[p:p+r['n']].reshape(-1, 3); p += r['n']; u, i = np.unique(f, return_inverse=True); out.append((Mesh(M.v[u], M.n[u], i.reshape(-1, 3), 'body'), r['error']))
    return out
def attach(c, half, ln, extra, D, lod):
    B = charts(c, orient(join([half, mirror(half)])), D, lod == 2); B.uvp = np.zeros((len(B.v), 2)); parts = [B]
    if ln is not None: parts += [both(orient(ln))]
    return parts+extra
def model(id):
    """All geometry of one car, charts still in metres. -> {near, mid, far, wheel}"""
    c = BY[id]; c.rim_ = c.wheel; big = c.bus or c.id == 'truck'; half, yi = body(c, .045 if c.bus else .034 if big else .026); solid_ = half if c.id == 'truck' else body(c, .06 if c.bus else .045, True); D = {k: depth(c, k, .03 if c.bus else .016) for k in CH}; t = (5200, 660, 240) if c.bus else (3300, 540 if c.id == "truck" else 680, 170); L = simplify([(half, t[0], .004), (half, t[1], .015), (solid_, t[2]*.5 if c.bus else 105, .10)])
    B = bits(c); near = attach(c, L[0][0], liner(c, yi), B, D, 0); mids = [q for q in B if q.m[0] in ('plate', 'sw:sign') or (len(q.v) and np.ptp(q.v[:, 1]) > c.hw*1.95 and c.id != 'classic')]; big_ = [q for q in mids if len(q.f) > 40]; rest = [q for q in mids if len(q.f) <= 40]
    if big_: rest += [r[0] if False else _keep(q, r[0]) for q, r in zip(big_, simplify([(q, 60, .03) for q in big_]))]
    mid = attach(c, L[1][0], liner(c, yi, 9), rest, D, 1); far = attach(c, L[2][0], None, [], D, 2); wh = [wheel(c, i) for i in range(3)]; yw = c.hw-c.tw/2-.035-(.02 if c.bus else 0)
    def set_(w, lod):
        o = []
        for x in (c.half, -c.half):
            for s in (1, -1):
                twin = [0, .24] if (c.rear_twin or c.bus) and x < 0 and lod == 0 else [0]
                for q in w:
                    for e in twin:
                        if e and q.m[0] == 'rim': continue
                        k = Mesh(q.v.copy(), q.n.copy(), q.f.copy(), q.m.copy()); k.v = k.v*[s, s, 1]; k.n = k.n*[s, s, 1]; k.v = k.v+[x, s*(yw-e+(.055 if lod == 2 else 0)), c.rw]
                        if hasattr(q, 'uvp'): k.uvp = q.uvp
                        o.append(k)
        return o
    return id, dict(near=near, **(dict(rack=rack(c)) if rack(c) else {}), mid=mid+set_(wh[1], 1), far=far+set_(wh[2], 2), wheel=list(wh[0])), dict(yw=yw, err=[r[1] for r in L]), D
def _keep(q, r): r.m = np.full(len(r.f), q.m[0], object); return r
def pack_atlas(size):
    """Shelf packing of all pictures at the largest common scale that fits."""
    R = [(c.id, k, v) for c in MODELS for k, v in rects(c).items()]; rim = 176; best = None
    for den in np.arange(120, 330, 1.5):
        items = [(i, k, int(np.ceil((v[1]-v[0])*den*v[4]))+4, int(np.ceil((v[3]-v[2])*den*v[4]))+4) for i, k, v in R]+[('rim', k, rim, rim) for k in RIMS]+[('plate', c.id, 128, 64) for c in MODELS]+[('sw', k, 48, 48) for k in SWN]; items.sort(key=lambda q: (-q[3], -q[2])); shelves = []; y = 0; pos = {}; ok = True
        for i, k, w, h in items:
            for s in shelves:
                if s[2] >= h and size-s[1] >= w: pos[i, k] = (s[1], s[0], w, h); s[1] += w; break
            else:
                if y+h > size: ok = False; break
                shelves.append([y, w, h]); pos[i, k] = (0, y, w, h); y += h
        if not ok: break
        best = den, pos
    return best
PLATES = dict(zip([m.id for m in MODELS], ['VH 2047', 'VH 5180', 'VH 3316', 'VH 8092', 'VH 1204', 'VH 7731', 'VH 4460', 'VH 6625', 'VH 9013', 'VH 1958', 'VH 0071']))
def plate(t, w, h):
    from PIL import ImageFont
    k = 4; I = Image.new('RGB', (w*k, h*k), (236, 238, 234)); d = ImageDraw.Draw(I); d.rounded_rectangle((6, 6, w*k-7, h*k-7), 14, outline=(28, 74, 58), width=7); f = ImageFont.load_default(size=int(h*k*.50)); b = d.textbbox((0, 0), t, font=f); d.text(((w*k-b[2]-b[0])/2, h*k*.56-(b[3]+b[1])/2), t, font=f, fill=(24, 66, 52), stroke_width=3, stroke_fill=(24, 66, 52)); d.text((w*k*.5, h*k*.17), 'VICE HORIZON', font=ImageFont.load_default(size=int(h*k*.15)), fill=(24, 66, 52), anchor='mm'); return np.asarray(I.resize((w, h), Image.LANCZOS))
def bake(args):
    """Picture of one chart: rgb (srgb), paint, lamps, roughness."""
    id, ch, den, w, h, D = args; c = BY[id]; a0, a1, b0, b1, k = rects(c)[ch]; s = den*k; d, a, b, st, _ = D; ia, ib, ic = CH['side' if ch == 'right' else ch]; o = 2 if not c.bus else 1; u, v = np.meshgrid(a0+(np.arange(w*o)+.5-2*o)/s/o, b0+(np.arange(h*o)+.5-2*o)/s/o, indexing='xy'); t = map_coordinates(d, [(u-a)/st, (v-b)/st], order=1, mode='nearest'); P = np.empty((u.size, 3)); P[:, ia], P[:, ib], P[:, ic] = u.ravel(), v.ravel(), t.ravel()
    if ch == 'right': P[:, 1] *= -1
    L = [A.paint(c, q, 1/s/o, ch == 'right') for q in np.array_split(P, max(1, len(P)//120000))]; X = np.concatenate([np.c_[l.rgb, l.paint, l.lamp, l.rough] for l in L]).reshape(h, o, w, o, 8).mean((1, 3)); return id, ch, X.astype('f4')
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x*12.92, 1.055*x**(1/2.4)-.055)
def main():
    p = argparse.ArgumentParser(); p.add_argument('out'); p.add_argument('--only'); p.add_argument('--size', type=int, default=2048); p.add_argument('--tmp'); a = p.parse_args(); ids = a.only.split(',') if a.only else [m.id for m in MODELS]; tmp = a.tmp or tempfile.mkdtemp(); os.makedirs(tmp, exist_ok=True); den, pos = pack_atlas(a.size); print('texel %.1f mm' % (1000/den), flush=True)
    T = np.zeros((a.size, a.size, 8), 'f4'); T[..., 7] = .5
    def put(key, X): x, y, w, h = pos[key]; T[y:y+h, x:x+w] = X[:h, :w]
    with ProcessPoolExecutor(4) as ex:
        R = {}; DD = {}
        for id, G, info, D in ex.map(model, ids): R[id] = G, info; DD[id] = D; print(id, {k: sum(len(q.f) for q in v) for k, v in G.items()}, 'mm', [round(e*1000, 1) for e in info['err']], flush=True)
        for id, ch, X in ex.map(bake, [(i, ch, den, pos[i, ch][2], pos[i, ch][3], DD[i]['side' if ch == 'right' else ch]) for i in ids for ch in rects(BY[i])]): put((id, ch), X)
    for k in RIMS: L = A.rim(k, 176*2); put(('rim', k), np.c_[L.rgb, L.paint, L.lamp, L.rough].reshape(176, 2, 176, 2, 8).mean((1, 3))[::-1])
    for k in SWN: q = SW[k]; put(('sw', k), np.broadcast_to(np.r_[q[0], q[1], q[3] if len(q) > 3 else (0, 0, 0), q[2]], (48, 48, 8)))
    for i in ids: q = (plate(PLATES[i], 128, 64)/255.)[::-1]; q = np.where(q <= .04045, q/12.92, ((q+.055)/1.055)**2.4); put(('plate', i), np.dstack([q, np.zeros((64, 128, 4)), np.full((64, 128), .45)]))
    col = np.dstack([srgb(T[..., :3]), T[..., 3]*.9+.1]); Image.fromarray((np.clip(col, 0, 1)[::-1]*255+.5).astype('u1'), 'RGBA').save(tmp+'/colour.png'); m = T[..., 4:]; m = m.reshape(a.size//2, 2, a.size//2, 2, 4).mean((1, 3)); Image.fromarray((np.clip(m, 0, 1)[::-1]*255+.5).astype('u1'), 'RGBA').save(tmp+'/mask.png')
    J = []; blob = b''; S_ = a.size
    def flat_(id, parts):
        nonlocal blob
        c = BY[id]; P, N, UV, F = [], [], [], []; o = 0
        for M in parts:
            for ch in dict.fromkeys(M.m):
                f = M.f[M.m == ch]; u, i = np.unique(f, return_inverse=True); v = M.v[u]
                if ch.startswith('sw:'): x, y, w, h = pos['sw', ch[3:]]; t = np.tile([(x+24)/S_, (y+24)/S_], (len(u), 1))
                elif ch == 'plate': x, y, w, h = pos['plate', id]; t = (np.array([x+1, y+1])+M.uvp[u]*[w-2, h-2])/S_
                elif ch == 'rim': x, y, w, h = pos['rim', c.wheel]; t = (np.array([x, y])+M.uvp[u]*[w, h])/S_
                else: x, y, w, h = pos[id, ch]; a0, a1, b0, b1, k = rects(c)[ch]; ia, ib, _ = CH['side' if ch == 'right' else ch]; q = v.copy(); q[:, 1] = np.abs(q[:, 1]); t = (np.array([x+2, y+2])+(q[:, [ia, ib]]-[a0, b0])*den*k)/S_
                P.append(v[:, [1, 2, 0]]); N.append(M.n[u][:, [1, 2, 0]]); t = t.copy(); t[:, 1] = 1-t[:, 1]; UV.append(t); F.append(i.reshape(-1, 3)+o); o += len(u)
        P, N, UV, F = map(np.concatenate, (P, N, UV, F)); N = N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); r = dict(o=len(blob), v=len(P), f=len(F)); blob += P.astype('<f4').tobytes()+N.astype('<f4').tobytes()+UV.astype('<f4').tobytes()+F.astype('<u4').tobytes(); return r
    for i in ids: G, info = R[i]; c = BY[i]; J.append(dict(id=i, half=c.half, rw=c.rw, yw=info['yw'], livery=c.livery or '', size=[2*c.hw, c.Hm, c.x1-c.x0], ends=[c.x1, c.x0], **{k: flat_(i, G[k]) for k in G}))
    open(tmp+'/mesh.bin', 'wb').write(blob); json.dump(J, open(tmp+'/mesh.json', 'w')); subprocess.run(['node', H+'/pack.mjs', tmp, a.out], check=True)
if __name__ == '__main__': main()
