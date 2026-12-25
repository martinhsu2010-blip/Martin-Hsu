"""Surface tools: smooth lofts, cutting by implicit functions, recesses. Half a car (y >= 0); units metres, x forward, z up."""
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline, BSpline
def curve(pts, smooth=True):
    p = np.array(sorted(pts)); f = (CubicSpline(p[:, 0], p[:, 1], bc_type='natural') if smooth else PchipInterpolator(p[:, 0], p[:, 1])); a, b = p[0, 0], p[-1, 0]
    return lambda x: f(np.clip(x, a, b))
def basis(k, m, w=None):
    t = np.concatenate([[0]*3, np.linspace(0, 1, k-2), [1]*3]); v = np.linspace(0, 1, m) if w is None else w
    return np.array([BSpline(t, np.eye(k)[i], 3)(np.minimum(v, 1-1e-9)) for i in range(k)]).T
class Mesh:
    def __init__(s, v, n, f, m=None): s.v, s.n, s.f = np.asarray(v, float), np.asarray(n, float), np.asarray(f, int).reshape(-1, 3); s.m = np.full(len(s.f), m, object) if not isinstance(m, np.ndarray) else m
    def sub(s, mask): return Mesh(s.v, s.n, s.f[mask], s.m[mask])
    def center(s): return s.v[s.f].mean(1)
    def copy(s): return Mesh(s.v.copy(), s.n.copy(), s.f.copy(), s.m.copy())
def join(ms):
    v, n, f, m, o = [], [], [], [], 0
    for q in ms: v.append(q.v); n.append(q.n); f.append(q.f+o); m.append(q.m); o += len(q.v)
    return Mesh(np.concatenate(v), np.concatenate(n), np.concatenate(f), np.concatenate(m))
def loft(ctrl, B, mat, flip=False):
    """ctrl: rows x cols x 3."""
    P = np.einsum('mk,rkc->rmc', B, ctrl); r, m, _ = P.shape
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); n = np.cross(du, dv); l = np.linalg.norm(n, axis=2, keepdims=True); n = n/np.maximum(l, 1e-12)
    if flip: n = -n
    i = np.arange(r*m).reshape(r, m); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    f = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    if flip: f = f[:, ::-1]
    V = P.reshape(-1, 3); q = V[f]; ok = np.linalg.norm(np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]), axis=1) > 1e-9
    return Mesh(V, n.reshape(-1, 3), f[ok], mat)
def cut(M, fn, where=None):
    """Insert edges along fn = 0. Returns the mesh; ask fn at face centres for the side."""
    s = fn(M.v); eps = 1e-7; s = np.where(np.abs(s) < 1e-6, eps, s); f = M.f; sg = s[f] > 0; mixed = sg.any(1) & ~sg.all(1)
    if where is not None: mixed &= where(M.center())
    keep = M.f[~mixed]; km = M.m[~mixed]; V, N = list(M.v), list(M.n); E = {}; nf, nm = [], []
    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in E:
            t = s[k[0]]/(s[k[0]]-s[k[1]]); E[k] = len(V); V.append(M.v[k[0]]*(1-t)+M.v[k[1]]*t); n = M.n[k[0]]*(1-t)+M.n[k[1]]*t; N.append(n/(np.linalg.norm(n)+1e-12))
        return E[k]
    for t, g, mt in zip(f[mixed], sg[mixed], M.m[mixed]):
        lone = int(np.argmax(g)) if g.sum() == 1 else int(np.argmin(g)); a, b, c = t[lone], t[(lone+1) % 3], t[(lone+2) % 3]; p, q = mid(a, b), mid(a, c)
        nf += [(a, p, q), (p, b, c), (p, c, q)]; nm += [mt]*3
    if nf: keep = np.concatenate([keep, np.array(nf)]); km = np.concatenate([km, np.array(nm, object)])
    return Mesh(np.array(V), np.array(N), keep, km)
def border(f):
    c = {}
    for t in f:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): c[(a, b)] = 1
    return [(a, b) for a, b in c if (b, a) not in c]
def recess(M, mask, depth, inner, wall, axis=None, sym=True):
    """Push the masked faces in by depth and close the side with a wall."""
    R = M.sub(mask); rest = M.sub(~mask); used = np.unique(R.f); d = -R.n*depth if axis is None else np.broadcast_to(np.asarray(axis, float)*depth, R.v.shape)
    v = R.v+d; In = Mesh(v, R.n, R.f, inner); wv, wn, wf = [], [], []
    E = [(a, b) for a, b in border(R.f) if not (sym and abs(R.v[a][1]) < 1e-4 and abs(R.v[b][1]) < 1e-4)]; fn = {}; at = {}
    for a, b in E:
        n = np.cross(R.v[b]-R.v[a], v[a]-R.v[a]); fn[(a, b)] = n/(np.linalg.norm(n)+1e-12); at.setdefault(a, []).append((a, b)); at.setdefault(b, []).append((a, b))
    for a, b in E:                                                                          # the wall is smooth along the rim except at real corners
        q = [R.v[a], R.v[b], v[b], v[a]]; g = fn[(a, b)]; m = []
        for p in (a, b): n = g+sum((fn[e] for e in at[p] if fn[e]@g > .8), np.zeros(3)); m.append(n/(np.linalg.norm(n)+1e-12))
        o = len(wv); wv += q; wn += [m[0], m[1], m[1], m[0]]; wf += [(o, o+1, o+2), (o, o+2, o+3)]
    W = Mesh(wv, wn, wf, wall) if wf else None
    return rest, In, W, R
def poly_sd(P, poly):
    """Signed distance to a closed polygon, negative inside."""
    A = np.asarray(poly, float); B = np.roll(A, -1, 0); d = np.full(len(P), 1e9); ins = np.zeros(len(P), bool)
    for a, b in zip(A, B):
        e = b-a; w = P-a; t = np.clip((w@e)/(e@e+1e-15), 0, 1); d = np.minimum(d, np.linalg.norm(w-t[:, None]*e, axis=1))
        c = (a[1] > P[:, 1]) != (b[1] > P[:, 1]); ins ^= c & (P[:, 0] < (b[0]-a[0])*(P[:, 1]-a[1])/((b[1]-a[1]) if abs(b[1]-a[1]) > 1e-12 else 1e-12)+a[0])
    return np.where(ins, -d, d)
def line_d(P, line):
    A = np.asarray(line, float); d = np.full(len(P), 1e9)
    for a, b in zip(A[:-1], A[1:]): e = b-a; w = P-a; t = np.clip((w@e)/(e@e+1e-15), 0, 1); d = np.minimum(d, np.linalg.norm(w-t[:, None]*e, axis=1))
    return d
def round_poly(pts, r=.02, n=5):
    """Corners rounded by quadratic curves; a point may carry its own radius."""
    out = []; k = len(pts)
    for i in range(k):
        p = np.array(pts[i][:2], float); q = np.array(pts[i-1][:2], float); s = np.array(pts[(i+1) % k][:2], float); rr = pts[i][2] if len(pts[i]) > 2 else r
        a = p+(q-p)*min(.48, rr/(np.linalg.norm(q-p)+1e-9)); b = p+(s-p)*min(.48, rr/(np.linalg.norm(s-p)+1e-9))
        for t in np.linspace(0, 1, n): out.append(a*(1-t)**2+2*p*t*(1-t)+b*t*t)
    return np.array(out)
def spline(pts, n=40, closed=False):
    p = np.array(pts, float)
    if closed: p = np.vstack([p, p[:1]])
    t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); return CubicSpline(t, p, bc_type='periodic' if closed else 'natural')(np.linspace(0, t[-1], n+closed))[:n if closed else None]
def flat(*a, **k): M = _flat(*a, **k); M.hard = True; return M
def _flat(v, f, mat, smooth=False):
    v = np.asarray(v, float); t = []
    for q in f: t += [(q[0], q[i], q[i+1]) for i in range(1, len(q)-1)]
    t = np.array(t)
    if smooth:
        n = np.zeros_like(v); c = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])
        for i in range(3): np.add.at(n, t[:, i], c)
        return Mesh(v, n/(np.linalg.norm(n, axis=1, keepdims=True)+1e-12), t, mat)
    w = v[t].reshape(-1, 3); c = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); c /= np.linalg.norm(c, axis=1, keepdims=True)+1e-12
    return Mesh(w, np.repeat(c, 3, 0), np.arange(len(w)).reshape(-1, 3), mat)
def tube(path, prof, mat, closed=False, up=(0, 0, 1), smooth=True, cap=True, scale=None):
    """Sweep a closed 2D profile (side, up) along a path."""
    P = np.array(path, float); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0)-np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True)+1e-12; U = np.array(up, float); S = np.cross(T, U); S /= np.linalg.norm(S, axis=1, keepdims=True)+1e-12; W = np.cross(S, T)
    q = np.array(prof, float); k = len(q); sc = np.ones(len(P)) if scale is None else np.asarray(scale); V = (P[:, None]+S[:, None]*(q[None, :, :1]*sc[:, None, None])+W[:, None]*(q[None, :, 1:]*sc[:, None, None])).reshape(-1, 3); f = []; r = len(P)
    for i in range(r if closed else r-1):
        for j in range(k): a, b = i*k+j, i*k+(j+1) % k; c, d = ((i+1) % r)*k+(j+1) % k, ((i+1) % r)*k+j; f.append((a, b, c, d))
    if cap and not closed: f += [tuple(range(k))[::-1], tuple((r-1)*k+j for j in range(k))]
    area = sum(q[i][0]*q[(i+1) % k][1]-q[(i+1) % k][0]*q[i][1] for i in range(k))
    if area > 0: f = [t[::-1] for t in f]
    M = flat(V, f, mat, smooth); return M
def lathe(prof, mat, n=48, smooth=True, axis_y=0.0):
    """Revolve (radius, y) about the y axis."""
    q = np.array(prof, float); a = np.linspace(0, 2*np.pi, n, endpoint=False); k = len(q); V = np.stack([np.outer(np.cos(a), q[:, 0]), np.broadcast_to(q[:, 1], (n, k)), np.outer(np.sin(a), q[:, 0])], 2).reshape(-1, 3)
    f = [(i*k+j, i*k+j+1, ((i+1) % n)*k+j+1, ((i+1) % n)*k+j) for i in range(n) for j in range(k-1)]
    return flat(V, f, mat, smooth)
def move(M, d): M.v = M.v+np.asarray(d, float); return M
def mirror(M):
    return Mesh(M.v*[1, -1, 1], M.n*[1, -1, 1], M.f[:, ::-1], M.m.copy())

def line_s(P, line):
    """Signed distance to an open polyline (left positive)."""
    A = np.asarray(line, float); d = np.full(len(P), 1e9); g = np.ones(len(P))
    for a, b in zip(A[:-1], A[1:]):
        e = b-a; w = P-a; t = np.clip((w@e)/(e@e+1e-15), 0, 1); q = np.linalg.norm(w-t[:, None]*e, axis=1); m = q < d; d[m] = q[m]; g[m] = np.where(e[0]*w[m, 1]-e[1]*w[m, 0] > 0, 1, -1)
    return d*g

def refine(M, where):
    """Split every edge of the faces in where once, neighbours follow, so no cracks."""
    E = {}; V, N = list(M.v), list(M.n); w = where(M.center())
    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in E: E[k] = len(V); V.append((M.v[a]+M.v[b])/2); n = M.n[a]+M.n[b]; N.append(n/(np.linalg.norm(n)+1e-12))
        return E[k]
    for t in M.f[w]: mid(t[0], t[1]); mid(t[1], t[2]); mid(t[2], t[0])
    ks = {k for k in E}; nf, nm, keep = [], [], np.ones(len(M.f), bool); touched = np.zeros(len(M.v), bool); touched[list({i for k in ks for i in k})] = True
    for i in np.nonzero(touched[M.f].sum(1) >= 2)[0]:
        a, b, c = (int(q) for q in M.f[i]); g = lambda p, q: E.get((p, q) if p < q else (q, p)); ab, bc, ca = g(a, b), g(b, c), g(c, a); k = sum(q is not None for q in (ab, bc, ca))
        if not k: continue
        keep[i] = False
        if k == 3: r = [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
        else:
            while not (ab is not None and (k == 1 or bc is not None)): a, b, c, ab, bc, ca = b, c, a, bc, ca, ab
            r = [(a, ab, c), (ab, b, c)] if k == 1 else [(a, ab, c), (ab, b, bc), (ab, bc, c)]
        nf += r; nm += [M.m[i]]*len(r)
    if not nf: return M
    return Mesh(np.array(V), np.array(N), np.concatenate([M.f[keep], np.array(nf)]), np.concatenate([M.m[keep], np.array(nm, object)]))

def weld(M):
    """Merge equal vertices (place and normal), drop empty triangles."""
    k = np.round(np.c_[M.v, M.n*.2], 4); _, i, j = np.unique(k, axis=0, return_index=True, return_inverse=True); j = j.ravel(); f = j[M.f]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    M = Mesh(M.v[i], M.n[i], f[ok], M.m[ok]); q = M.v[M.f]; a = np.linalg.norm(np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]), axis=1); return M.sub(a > 1e-9)

def tidy(M, dist=2.5e-4, angle=14):
    """Before simplifying: places closer than dist become one, and so do normals of one material within angle at one place."""
    from scipy.spatial import cKDTree
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    pr = cKDTree(M.v).query_pairs(dist, output_type='ndarray'); n = len(M.v); _, c = connected_components(coo_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), (n, n)), directed=False); _, first = np.unique(c, return_index=True); P = M.v[first]
    f = c[M.f]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f = f[ok]; m = M.m[ok]; N = M.n[M.f[ok]].reshape(-1, 3); names, mi = np.unique(m.astype(str), return_inverse=True)
    key = f.ravel()*len(names)+np.repeat(mi, 3); order = np.argsort(key, kind='stable'); k = key[order]; cut_ = np.flatnonzero(np.r_[True, k[1:] != k[:-1], True]); ix = np.empty(len(key), int); V, Q, lim = [], [], np.cos(np.radians(angle))
    for a, b in zip(cut_[:-1], cut_[1:]):
        g = order[a:b]; left = N[g]; todo = np.arange(b-a)
        while len(todo):
            near = left[todo]@left[todo[0]] > lim; near[0] = True; t = todo[near]; q = left[t].sum(0); ix[g[t]] = len(V); V.append(P[f.ravel()[g[0]]]); Q.append(q/(np.linalg.norm(q)+1e-12)); todo = todo[~near]
    f2 = ix.reshape(-1, 3); _, u = np.unique(np.sort(f, 1), axis=0, return_index=True); return Mesh(np.array(V), np.array(Q), f2[np.sort(u)], m[np.sort(u)])
