"""Implicit body of our own GT coupe. x forward, y left, z up, metres, origin between the axles on the ground."""
import numpy as np
from surf import *
from skimage.measure import marching_cubes
AX, RW = 1.36, .352
def smax(a, b, k): return .5*(a+b+np.sqrt((a-b)**2+k*k))
def smin(a, b, k): return -smax(-a, -b, k)
def G(x, c, s): return np.exp(-((x-c)/s)**2)
def step(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*t*(t*(6*t-15)+10)
T = curve([(2.5, .665), (2.2, .735), (2.0, .785), (1.7, .840), (1.36, .882), (.9, .935), (.5, .978), (0, .995), (-.6, 1.0), (-1.2, 1.005), (-1.7, .998), (-2.0, .990), (-2.4, .990)])
Wp = curve([(2.5, .87), (2.1, .905), (1.75, .938), (1.36, .955), (.9, .940), (.45, .922), (0, .918), (-.45, .925), (-.9, .955), (-1.36, .985), (-1.75, .975), (-2.1, .945), (-2.5, .91)])
Zr = curve([(1.3, .62), (.95, .845), (.72, .985), (.4, 1.155), (.1, 1.282), (-.1, 1.330), (-.4, 1.352), (-.8, 1.328), (-1.2, 1.240), (-1.6, 1.110), (-1.95, 1.005), (-2.3, .84)])
Cw = curve([(1.4, .72), (.9, .79), (.4, .81), (0, .81), (-.4, .795), (-.8, .765), (-1.2, .71), (-1.6, .62), (-2.0, .52), (-2.4, .44)])
def sp(t, k): return .5*(t+np.sqrt(t*t+k*k))-.5*k                                              # soft hinge
def cabin_w(x, z): return Cw(x)-.46*np.clip(z-.96, 0, None)-.35*np.clip(z-1.14, 0, None)**2
def top(x, y):
    y = np.abs(y); z = T(x)-.095*(y/.93)**3.2
    z = z+.034*G(y, .74, .15)*G(x, 1.30, .70)+.026*G(y, .82, .16)*G(x, -1.30, .60)
    b = .022*(1-step(y, .24, .33))*step(x, .55, .95)*(1-step(x, 1.80, 2.12)); z = z+b            # power bulge
    return z+.030*step(-x, 2.05, 2.25)*(1-(y/1.05)**4)
def side(x, z):
    w = Wp(x)-.075*np.clip((.56-z)/.42, 0, None)**2-.42*sp(z-.80, .05)                            # hard shoulder
    w = w-.030*G(z, .40, .13)*G(x, -.05, .74)+.010*(G(x, AX, .50)+1.6*G(x, -AX, .52))*G(z, .58, .30)
    return w-.016*G(z, .70, .055)*G(x, .10, .70)+.022*G(x, -AX-.10, .60)*G(z, .82, .09)            # flank scoop and hip
def front(y, z):
    y = np.abs(y); return 2.225-.25*(y/.9)**2.8-.055*np.clip((z-.60)/.12, 0, None)**2-.05*np.clip((.42-z)/.26, 0, None)**2
def rear(y, z):
    y = np.abs(y); return 2.31-.14*(y/.9)**2.8-.085*G(z, .80, .12)-.30*np.clip(.34-z, 0, None)
def lower(x, y, z):
    d = smax(np.abs(y)-side(x, z), z-top(x, y), .055); d = smax(d, x-front(y, z), .055); d = smax(d, -x-rear(y, z), .045)
    return smax(d, .135+.05*step(np.abs(x), 1.7, 2.3)-z, .018)
def canopy(x, y, z):
    ay = np.abs(y); sx = x+.17*(ay/.75)**2.2*step(x, -.3, .3)
    zc = Zr(sx)-.045*(ay/.6)**2; wc = cabin_w(x, z)
    slope = np.sqrt(1+((Zr(sx+.01)-Zr(sx-.01))/.02)**2)
    return np.maximum(np.maximum(smax((ay-wc)*.90, (z-zc)/slope, .060), .88-z), -1.98-x)
def body(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; k = .012+.15*step(-x, .55, 1.5)
    return smin(lower(x, y, z), canopy(x, y, z), k)
def grad(fn, P, h=2e-4):
    g = np.empty(P.shape)
    for i in range(3): e = np.zeros(3); e[i] = h; g[..., i] = (fn(P+e)-fn(P-e))/(2*h)
    return g
def project(fn, P, it=4, plane=True):
    P = P.copy(); sy = np.abs(P[:, 1]) < 1e-6
    for _ in range(it):
        g = grad(fn, P)
        if plane: g[sy, 1] = 0
        P -= g*(fn(P)/np.maximum((g*g).sum(1), 1e-6))[:, None]
    return P
def normals(fn, P): g = grad(fn, P); g[np.abs(P[:, 1]) < 1e-6, 1] = 0; return g/(np.linalg.norm(g, axis=1, keepdims=True)+1e-12)
def surface(fn, h, lo=(-2.4, 0, .08), hi=(2.4, 1.10, 1.42), mat='paint'):
    n = [int(round((b-a)/h))+1 for a, b in zip(lo, hi)]; ax = [a+h*np.arange(k) for a, k in zip(lo, n)]
    F = fn(np.stack(np.meshgrid(*ax, indexing='ij'), -1)); v, f, _, _ = marching_cubes(F, 0, spacing=(h, h, h)); v = v+np.array(lo)
    v[np.abs(v[:, 1]) < 1e-5, 1] = 0; v = project(fn, v); N = normals(fn, v); q = v[f]; c = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]); flip = (c*N[f].sum(1)).sum(1) < 0; f = f.copy(); f[flip] = f[flip][:, ::-1]
    return Mesh(v, N, f, mat)
