"""One implicit body for every car of the fleet, driven by a table of measures (models.py). x forward, y left, z up, metres, origin between the axles on the road.
The same functions cut the mesh and paint the atlas, so glass, lamps and shut lines of both always agree."""
import numpy as np
from surf import curve, poly_sd, line_d, round_poly, Mesh
from skimage.measure import marching_cubes
def smax(a, b, k): return .5*(a+b+np.sqrt((a-b)**2+k*k))
def smin(a, b, k): return -smax(-a, -b, k)
def step(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*t*(t*(6*t-15)+10)
def G(x, c, s): return np.exp(-((x-c)/s)**2)
def rbox(q, s, r): q = np.abs(q)-(np.array(s)/2-r); return np.linalg.norm(np.maximum(q, 0), axis=-1)+np.minimum(q.max(-1), 0)-r

class Car:
    """Measures of one model: see models.py for what each name means."""
    def __init__(s, id, **k):
        d = dict(id=id, tw=.20, zb=.17, crown=.045, hood_crown=.08, ins=.012, tum=.30, tuck=.05, kr=.075, round_f=.20, round_r=.13, pow_f=2.6, pow_r=3.2, bend_f=.13, bend_r=.09, flare=.018, crease=[], arch=.055, rail=.075, pillar=.062, slant=.0,
                 pillars=[], doors=[], bump_f=.42, bump_r=.44, clad=0, skirt=.0, bed=None, box=None, fogs=True, handles=[], extra={}, livery=None, wheel='alloy5', gap=.03, side_glass=True, hatch=None, mirror=(.0, 1.0), hood_line=True, seats=(-.05, -.95), sharp=0, kf=.05, plate_f=.42, plate_r=None, window_top=None, quarter=None, tailgate=True, round_lamp=None, sign=None, rails=None, handles_z=None, bus=False, chrome=False, rear_twin=False, split_tail=False)
        d.update(k); s.__dict__.update(d); s.half = s.wb/2; s.zt = curve(s.roof, False); s.belt = curve(s.belt_, False); s.W = curve(s.plan); s.fz = curve(s.face, False); s.rz = curve(s.back, False); s.H = float(max(z for _, z in s.roof)); s.bus_, s.chrome_ = s.bus, s.chrome; s.Hm = max(s.H, s.box[4] if s.box else 0); s.wm = max(s.hw, s.box[2] if s.box else 0); s.x0 = -(s.xr if not s.box else -s.box[0]); s.x1 = s.xf
    # ---- surfaces
    def bent(s, x, y, z):
        r = (y/s.hw)**2; up = step(z, .55, .95); return x+up*r*(s.bend_f*step(x, s.mid-.15, s.mid+.35)-s.bend_r*step(-x, -s.mid+.15, -s.mid+.65))
    def top(s, x, y, z=9.): q = s.bent(x, y, z); t = s.zt(q); c = s.hood_crown+(s.crown-s.hood_crown)*step(t, s.H-.45, s.H-.10); return t-c*np.abs(y/s.hw)**2.6
    def side(s, x, z):
        b = s.belt(x); g = z-b; w = s.W(x)-s.tuck*np.clip((.58-z)/.40, 0, None)**2-s.ins*step(g, -.02, .035)-s.tum*np.clip(g, 0, None)-.16*np.clip(g-.22, 0, None)**2
        for z0, d, sg, x0, sx in s.crease: w = w+d*np.exp(-np.abs((z-z0)/sg)**1.6)*G(x, x0, sx)
        for a in (s.half, -s.half): r = np.hypot(x-a, z-s.rw); w = w+s.flare*G(r, s.rw+s.arch, .085)*(z < s.rw+.45)
        return w
    def floor(s, x): return s.zb+.05*step(np.abs(x-(s.xf-s.xr)/2), (s.xf+s.xr)/2-.6, (s.xf+s.xr)/2)
    def nose(s, y, z): return s.xf+s.fz(z)-s.round_f*np.abs(y/s.hw)**s.pow_f
    def tail(s, y, z): return s.xr+s.rz(z)-s.round_r*np.abs(y/s.hw)**s.pow_r
    def __call__(s, P):
        x, y, z = P[..., 0], np.abs(P[..., 1]), P[..., 2]; e = .02; q = s.bent(x, y, z); sl = np.sqrt(1+((s.zt(q+e)-s.zt(q-e))/(2*e))**2)
        d = smax(y-s.side(x, z), (z-s.top(x, y, z))/sl, s.kr); d = smax(d, x-s.nose(y, z), s.kf); d = smax(d, -x-s.tail(y, z), s.kf); d = smax(d, s.floor(x)-z, .02)
        if s.bed: x0, x1, w, zf = s.bed; d = smax(d, -np.maximum(np.maximum(x0-x, x-x1), np.maximum(y-w, zf-z)), .012)
        if s.box:
            x0, x1, w, z0, z1 = s.box; c = np.stack([x-(x0+x1)/2, y, z-(z0+z1)/2], -1); d = np.minimum(smax(d, x1+.15-x, .05), rbox(c, (x1-x0, 2*w, z1-z0), .025)); fr = np.stack([x-(x0+x1-.1)/2, y, z-(z0-.07)], -1); d = np.minimum(d, rbox(fr, (x1-x0-.1, .9, .20), .02))
            tb = np.stack([x-x0-.05, y, z-.745], -1); d = np.minimum(d, rbox(tb, (.10, 1.98, .15), .02))
            br = np.stack([x-(x1+.10), y, z-z0+.05], -1); d = np.minimum(d, rbox(br, (.5, .86, .20), .02))
        return d
    # ---- regions on the surface, negative inside
    def f_side(s, P): return (np.abs(P[..., 1]) > .62*s.side(P[..., 0], P[..., 2]))
    def side_glass_sd(s, P):
        x, z = P[..., 0], P[..., 2]; top = s.zt(x-.02)-s.rail if s.window_top is None else np.minimum(s.zt(x-.02)-s.rail, s.window_top); a, b = s.win; sl = s.slant*(z-s.belt(x))
        d = smax(s.belt(x)+s.gap-z, (z-top)*.85, .05); d = smax(d, x-a, .03); return smax(d, b+sl-x, .05)
    def pillar_sd(s, P):
        d = np.full(P.shape[:-1], 9.)
        for x, w, k in s.pillars: d = np.minimum(d, np.abs(P[..., 0]-x-k*(P[..., 2]-1.))-w)
        return d
    def screen_sd(s, P):
        x, y, z = P[..., 0], np.abs(P[..., 1]), P[..., 2]; q = s.bent(x, y, z); a, b = s.ws; d = np.maximum(b-q, q-a); return smax(d, y-(s.side(x, z)-s.pillar), .05)
    def rear_sd(s, P):
        x, y, z = P[..., 0], np.abs(P[..., 1]), P[..., 2]
        if s.rear is None: return np.full(x.shape, 9.)
        kind, a, b, m = s.rear
        if kind == 'top': q = s.bent(x, y, z); d = np.maximum(a-q, q-b); return smax(d, y-(s.side(x, z)-m), .06)
        d = np.maximum(a-z, z-b); d = smax(d, y-(s.side(x, z)-m), .06); return np.where(x < -s.xr*.55, d, 9.)
    def arch_sd(s, P):
        x, z = P[..., 0], P[..., 2]; R = s.rw+s.arch; return np.minimum(np.hypot(x-s.half, (z-s.rw)*(1 if not s.sharp else 1.04)), np.hypot(x+s.half, z-s.rw))-R
    def uf(s, P): y = np.abs(P[..., 1]); return np.stack([y+s.wrap_f*np.clip(s.nose(0, P[..., 2])-.0-s.round_f*.55-P[..., 0], 0, None)*step(y, .45*s.hw, .85*s.hw), P[..., 2]], -1)
    def ur(s, P):
        y = np.abs(P[..., 1])
        if s.box: return np.stack([y, P[..., 2]], -1)
        return np.stack([y+s.wrap_r*np.clip(P[..., 0]+s.tail(0, P[..., 2])-s.round_r*.55, 0, None)*step(y, .45*s.hw, .85*s.hw), P[..., 2]], -1)
    wrap_f = 1.0; wrap_r = 1.0

def grad(fn, P, h=3e-4):
    g = np.empty(P.shape)
    for i in range(3): e = np.zeros(3); e[i] = h; g[..., i] = (fn(P+e)-fn(P-e))/(2*h)
    return g
def project(fn, P, it=5, cap=.03):
    P = P.copy(); sy = np.abs(P[:, 1]) < 1e-6
    for _ in range(it):
        g = grad(fn, P); g[sy, 1] = 0; d = g*(fn(P)/np.maximum((g*g).sum(1), .05))[:, None]; l = np.linalg.norm(d, axis=1, keepdims=True); P -= d*np.minimum(1, cap/np.maximum(l, 1e-9))
    return P
def normals(fn, P): g = grad(fn, P, 1.5e-3); g[np.abs(P[:, 1]) < 1e-6, 1] = 0; return g/(np.linalg.norm(g, axis=1, keepdims=True)+1e-12)
def surface(fn, h, lo, hi, mat):
    n = [int(np.ceil((b-a)/h))+1 for a, b in zip(lo, hi)]; ax = [a+h*np.arange(k) for a, k in zip(lo, n)]
    F = np.concatenate([fn(np.stack(np.meshgrid(q, ax[1], ax[2], indexing='ij'), -1)) for q in np.array_split(ax[0], max(1, n[0]//40))]); v, f, _, _ = marching_cubes(F, 0, spacing=(h, h, h)); v = v+np.array(lo)
    v[np.abs(v[:, 1]) < 1e-5, 1] = 0; v = project(fn, v); N = normals(fn, v); q = v[f]; c = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]); flip = (c*N[f].sum(1)).sum(1) < 0; f = f.copy(); f[flip] = f[flip][:, ::-1]
    return Mesh(v, N, f, mat)
