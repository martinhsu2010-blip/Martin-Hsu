"""Implicit body of our own GT coupe. x forward, y left, z up, metres, origin between the axles on the ground."""
import numpy as np
from surf import *
from skimage.measure import marching_cubes
AX, RW = 1.36, .352
def smax(a, b, k): return .5*(a+b+np.sqrt((a-b)**2+k*k))
def smin(a, b, k): return -smax(-a, -b, k)
def G(x, c, s): return np.exp(-((x-c)/s)**2)
def step(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*t*(t*(6*t-15)+10)
T = curve([(2.5, .60), (2.2, .665), (2.0, .735), (1.7, .805), (1.36, .853), (.9, .905), (.5, .935), (0, .945), (-.6, .95), (-1.2, .955), (-1.7, .945), (-2.0, .935), (-2.4, .935)])
Wp = curve([(2.5, .84), (2.1, .885), (1.75, .925), (1.36, .948), (.9, .928), (.45, .905), (0, .90), (-.45, .912), (-.9, .955), (-1.36, .985), (-1.75, .972), (-2.1, .93), (-2.5, .88)])
Zr = curve([(1.3, .55), (.95, .79), (.72, .915), (.4, 1.085), (.1, 1.213), (-.1, 1.262), (-.4, 1.287), (-.8, 1.258), (-1.2, 1.170), (-1.6, 1.055), (-1.95, .950), (-2.3, .80)])
Cw = curve([(1.4, .70), (.9, .775), (.4, .80), (0, .80), (-.4, .785), (-.8, .745), (-1.2, .675), (-1.6, .57), (-2.0, .44), (-2.4, .35)])
def top(x, y):
    y = np.abs(y); z = T(x)-.125*(y/.93)**3
    z = z+.052*G(y, .70, .17)*G(x, 1.30, .62)+.030*G(y, .80, .20)*G(x, -1.30, .60)         # fender crests
    z = z-.012*G(y, .40, .13)*step(x, .55, 1.0)*(1-step(x, 1.8, 2.15))                      # bonnet valleys
    d = y-(.27+.14*np.clip((1.9-x)/1.3, 0, 1)); z = z+.011*np.exp(-np.sqrt(d*d+3e-5)/.075)*step(x, .6, .9)*(1-step(x, 1.75, 2.1))  # bonnet creases
    return z+.040*step(-x, 2.02, 2.25)*(1-(y/1.05)**4)                                      # kicked-up tail edge
def side(x, z):
    w = Wp(x); w = w-.075*np.clip((.58-z)/.42, 0, None)**2-.13*np.clip((z-.60)/.34, 0, None)**2
    w = w-.040*G(z, .37, .15)*G(x, -.05, .72)**1                                             # hollow between the wheels
    w = w+.012*(G(x, AX, .48)+1.4*G(x, -AX, .50))*G(z, .58, .30)                              # wheel arches stand out
    return w+.030*G(x, -AX-.05, .55)*G(z, .74, .10)                                        # haunch line
def front(y, z):
    y = np.abs(y); return 2.25-.33*(y/.9)**2.5-.10*np.clip((z-.50)/.2, 0, None)**2-.10*np.clip((.46-z)/.30, 0, None)**2
def rear(y, z):
    y = np.abs(y); return 2.235-.20*(y/.9)**2.6-.17*smax(.87-z, 0*z, .04)+.055*step(.66-z, 0, .30)-.42*np.clip(.36-z, 0, None)
def lower(x, y, z):
    d = smax(np.abs(y)-side(x, z), z-top(x, y), .085); d = smax(d, x-front(y, z), .075); d = smax(d, -x-rear(y, z), .045)
    return smax(d, .135+.05*step(np.abs(x), 1.7, 2.3)-z, .018)
def canopy(x, y, z):
    ay = np.abs(y); sx = x+.17*(ay/.75)**2.2*step(x, -.3, .3)
    zc = Zr(sx)-.045*(ay/.6)**2; wc = Cw(x)-.50*np.clip(z-.90, 0, None)-.35*np.clip(z-1.08, 0, None)**2
    slope = np.sqrt(1+((Zr(sx+.01)-Zr(sx-.01))/.02)**2)
    return np.maximum(np.maximum(smax((ay-wc)*.90, (z-zc)/slope, .060), .80-z), -1.95-x)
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
def surface(fn, h, lo=(-2.4, 0, .08), hi=(2.4, 1.10, 1.36), mat='paint'):
    n = [int(round((b-a)/h))+1 for a, b in zip(lo, hi)]; ax = [a+h*np.arange(k) for a, k in zip(lo, n)]
    F = fn(np.stack(np.meshgrid(*ax, indexing='ij'), -1)); v, f, _, _ = marching_cubes(F, 0, spacing=(h, h, h)); v = v+np.array(lo)
    v[np.abs(v[:, 1]) < 1e-5, 1] = 0; v = project(fn, v); N = normals(fn, v); q = v[f]; c = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]); flip = (c*N[f].sum(1)).sum(1) < 0; f = f.copy(); f[flip] = f[flip][:, ::-1]
    return Mesh(v, N, f, mat)
