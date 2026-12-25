"""Builds the detailed coupe as named parts: {'body':Mesh,'wheel_f':Mesh,'wheel_r':Mesh}; half-body mirrored."""
import time
from shape import *
WY = {1: .925, -1: .958}                       # outer face of the tyres
def refit(M, fn=body): M.v = project(fn, M.v, 2); M.n = normals(fn, M.v); return M
def region(M, sd, where, depth=0, inner='black', wall='black', fn=body, axis=None, pre=(), fine=0):
    """Cut along sd = 0 inside where, take the inside out as its own part and close the step."""
    for i in range(fine): d = .028/2**i; M = refine(M, lambda C: where(C) & (np.abs(sd(C)) < d))
    for p in pre: M = refit(cut(M, p, where), fn)
    M = refit(cut(M, sd, where), fn); c = M.center(); m = (sd(c) < 0) & where(c)
    if not m.any(): print('empty region', inner); return M, []
    rest, In, W, R = recess(M, m, depth, inner, wall, axis); return rest, [In]+([W] if W is not None and depth else [])
def groove(M, line, uv, where, width=.048, closed=False, fine=0, lift=.0022):
    """A shut line: a strip of the panel itself, lifted a little; u runs across it, the dark line is in the texture, so mip levels fade it instead of breaking it up."""
    L = np.vstack([line, line[:1]]) if closed else line; near = lambda P: where(P) & (line_d(uv(P), L) < .06); q = M
    for i in range(fine): d = .028/2**i; q = refine(q, lambda C: near(C) & (line_d(uv(C), L) < d))
    q = refit(cut(q, (lambda P: poly_sd(uv(P), line)) if closed else (lambda P: line_s(uv(P), L)), near)); e = lambda P: line_d(uv(P), L)-width/2; q = refit(cut(q, e, near)); c = q.center(); q = q.sub((e(c) < 0) & near(c))
    u, k = np.unique(q.f, return_inverse=True); q = Mesh(q.v[u], q.n[u], k.reshape(-1, 3), q.m); q.uv = np.c_[.5+np.minimum(line_d(uv(q.v), L)/width, .5), np.full(len(q.v), .5)]; q.v = q.v+q.n*lift; q.m = np.full(len(q.f), 'line', object); return M, [q]
xz = lambda P: P[:, [0, 2]]
yz = lambda P: np.stack([np.abs(P[:, 1]), P[:, 2]], 1)
xy = lambda P: np.stack([P[:, 0], np.abs(P[:, 1])], 1)
nose = lambda P: np.stack([np.abs(P[:, 1])+.95*np.clip(2.12-P[:, 0], 0, None)*step(np.abs(P[:, 1]), .45, .85), P[:, 2]], 1)
def on_canopy(P): return (canopy(P[:, 0], P[:, 1], P[:, 2]) < lower(P[:, 0], P[:, 1], P[:, 2])+.004)
def box(c, s, mat, r=.0):
    x, y, z = np.array(s)/2; v = np.array([(a*x, b*y, d*z) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)])+np.array(c)
    return flat(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat)
def blob(fn, h, lo, hi, mat): return surface(fn, h, lo, hi, mat)
def rbox(c, s, r, rot=None):
    c, s = np.array(c), np.array(s)/2-r
    def f(P):
        q = P-c
        if rot is not None: q = q@rot
        q = np.abs(q)-s; return np.linalg.norm(np.maximum(q, 0), axis=-1)+np.minimum(q.max(-1), 0)-r
    return f
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([(c, 0, s), (0, 1, 0), (-s, 0, c)])
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([(1, 0, 0), (0, c, -s), (0, s, c)])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([(c, -s, 0), (s, c, 0), (0, 0, 1)])
def slab(outline, z0, z1, mat, smooth=False):
    """Extrude a plan outline (x, y) between two heights."""
    o = np.array(outline); a = (np.roll(o, -1, 0)[:, 1]*o[:, 0]-np.roll(o, -1, 0)[:, 0]*o[:, 1]).sum(); o = o if a > 0 else o[::-1]; k = len(o)
    from scipy.spatial import Delaunay
    V = np.vstack([np.c_[o, np.full(k, z0)], np.c_[o, np.full(k, z1)]]); f = [(i, (i+1) % k, k+(i+1) % k, k+i) for i in range(k)]; S = flat(V, f, mat)
    t = Delaunay(o).simplices; c = o[t].mean(1); t = t[poly_sd(c, o) < 0]; q = o[t]; ar = (q[:, 1, 0]-q[:, 0, 0])*(q[:, 2, 1]-q[:, 0, 1])-(q[:, 1, 1]-q[:, 0, 1])*(q[:, 2, 0]-q[:, 0, 0]); t[ar < 0] = t[ar < 0][:, ::-1]
    U = Mesh(np.c_[o, np.full(k, z1)], np.tile([0, 0, 1.], (k, 1)), t, mat); D = Mesh(np.c_[o, np.full(k, z0)], np.tile([0, 0, -1.], (k, 1)), t[:, ::-1], mat); J = join([S, U, D]); J.hard = True; return J
def tubular(path, r, mat, n=10, k=30, closed=False):
    t = np.linspace(0, 2*np.pi, n, endpoint=False); p = spline(path, k, closed); return tube(p, np.c_[r*np.cos(t), r*np.sin(t)], mat, closed=closed, up=(1, 0, 0))
def decal(M, key, uv, lo, hi, where, flip=False, lift=.0022):
    """A piece of the panel itself, cut to a rectangle in the uv plane, lifted a little, with atlas coordinates."""
    from decals import RECT, W, H
    f = lambda P: np.maximum(np.abs(uv(P)[:, 0]-(lo[0]+hi[0])/2)-(hi[0]-lo[0])/2, np.abs(uv(P)[:, 1]-(lo[1]+hi[1])/2)-(hi[1]-lo[1])/2)
    q = refit(cut(M, f, where)); c = q.center(); q = q.sub((f(c) < 0) & where(c)); u, i = np.unique(q.f, return_inverse=True); q = Mesh(q.v[u], q.n[u], i.reshape(-1, 3), q.m); t = (uv(q.v)-np.array(lo))/(np.array(hi)-np.array(lo)); x0, y0, x1, y1 = RECT[key]; s = t[:, 0]
    q.uv = np.c_[(x0+(1-s if flip else s)*(x1-x0))/W, (y0+(1-t[:, 1])*(y1-y0))/H]; q.v = q.v+q.n*lift; q.m[:] = 'decal'; return q
def door_mirror(cx, cy, cz, base, mat):
    """Full rounded shell on a stout arm that starts on the door and ends inside the shell; glass set in a rim."""
    def f(P):
        y = P[..., 1]-cy; x = P[..., 0]-cx+.22*y; z = P[..., 2]-cz-.03*y; c = .070*(1-.9*y); return .070*(((np.abs(x)/.100)**2.2+(np.abs(y)/.122)**3.2+(np.abs(z)/c)**2.9)**(1/2.75)-1)
    back = lambda P: cx-.040-.22*(P[..., 1]-cy)-P[..., 0]; M = blob(lambda P: smax(f(P), back(P), .010), .011, (cx-.14, cy-.17, cz-.11), (cx+.16, cy+.17, cz+.11), mat)
    a = np.linspace(0, 2*np.pi, 40, endpoint=False); sq = lambda q, n: np.sign(q)*np.abs(q)**(2/n); gy = .100*sq(np.cos(a), 3.0)-.002; gz = .82*.070*(1-.9*gy)*sq(np.sin(a), 3.0)+.03*gy
    ring = np.c_[cx-.0425-.22*gy, cy+gy, cz+gz]; G_ = Mesh(np.vstack([[cx-.0425, cy, cz], ring]), np.tile(np.array([-1, -.22, 0])/np.hypot(1, .22), (41, 1)), [(0, 1+(k+1) % 40, 1+k) for k in range(40)], 'mirror'); G_.hard = True; t = np.linspace(0, 2*np.pi, 12, endpoint=False); b = np.array(base); e = np.array([cx+.012, cy-.055, cz-.030])
    p = np.array([b+[0, -.03, -.006], b, b*.5+e*.5+[0, 0, -.008], e]); A = tube(spline(p, 12), np.c_[.040*np.cos(t), .017*np.sin(t)], 'gloss', up=(0, 0, 1), scale=np.linspace(1.25, .8, 12)); return [M, G_, A]
def tail_pipe(y, z, x0, r=.046):
    """Round tail pipe: polished rolled tip, black bore; axis along x, the opening faces back (-x), x0 is where the body ends."""
    N = 28; q = lathe([(r-.012, .13), (r-.012, .004), (r-.009, -.010), (r-.004, -.015), (r+.001, -.011), (r+.003, -.002), (r+.002, .16)], 'chrome', N); d = Mesh(np.vstack([[0, .045, 0], np.c_[(r-.0115)*np.cos(np.linspace(0, 2*np.pi, N, False)), np.full(N, .045), (r-.0115)*np.sin(np.linspace(0, 2*np.pi, N, False))]]), np.tile([0, -1., 0], (N+1, 1)), [(0, 1+i, 1+(i+1) % N) for i in range(N)], 'black')
    e = join([q, d]); inner = np.linalg.norm(e.v[e.f].mean(1)[:, [0, 2]], axis=1) < r-.0088; e.m[inner & (e.m == 'chrome')] = 'black'; e.v = np.c_[e.v[:, 1]+x0, e.v[:, 0]+y, e.v[:, 2]+z]; e.n = np.c_[e.n[:, 1], e.n[:, 0], e.n[:, 2]]
    c = e.v[e.f]; g = np.cross(c[:, 1]-c[:, 0], c[:, 2]-c[:, 0]); bad = (g*e.n[e.f].sum(1)).sum(1) < 0; e.f[bad] = e.f[bad][:, ::-1]; e.keep = True; return e
def mirror_uv(q): r = mirror(q); r.uv = q.uv.copy(); return r
KEEP = []                                                                           # packed as modelled, never simplified: tail pipes
def split_lines(out):
    """Shut lines carry texture coordinates and are packed apart from the body."""
    a = [q for q in out if hasattr(q, 'uv')]; KEEP[:] = [r for q in out if hasattr(q, 'keep') for r in (q, mirror(q))]; return [q for q in out if not hasattr(q, 'uv') and not hasattr(q, 'keep')], a+[mirror_uv(q) for q in a]
def build(h=.030):
    B = surface(body, h); out = []; dec = []; ay = lambda P: np.abs(P[:, 1]); F_ = lambda v: normals(body, v)
    R = RW+.032; arch = lambda P: np.minimum(np.hypot(P[:, 0]-AX, P[:, 2]-RW), np.hypot(P[:, 0]+AX, P[:, 2]-RW))-R
    B, q = region(B, lambda P: arch(P)-.012, lambda P: ay(P) > .55, 0, 'paint', pre=[arch]); lip, w = region(q[0], arch, lambda P: ay(P) > .55, .34, 'black', 'black', axis=(0, -1, 0)); out += [lip, w[1]]
    for s in (1, -1): b = np.linspace(0, 2*np.pi, 32, endpoint=False); out.append(Mesh(np.vstack([[s*AX, .62, RW], np.c_[s*AX+R*np.cos(b), np.full(32, .62), np.maximum(.15, RW+R*np.sin(b))]]), np.tile([0, 1., 0], (33, 1)), [(0, 1+(i+1) % 32, 1+i) for i in range(32)], 'black'))
    bot = lambda P: .147+.05*step(np.abs(P[:, 0]), 1.7, 2.3)-P[:, 2]; B = refit(cut(B, bot)); B = B.sub(bot(B.center()) < 0)
    # ---------- glass
    dlo = round_poly([(.36, 1.008, .08), (.07, 1.180, .20), (-.22, 1.262, .22), (-.62, 1.245, .25), (-1.12, 1.095, .03), (-1.04, 1.045, .05), (-.72, 1.006, .15)], .04); sideW = lambda P: (ay(P) > .45) & (P[:, 2] > .965) & (P[:, 0] < .60) & (P[:, 0] > -1.3) & (ay(P) > .56-.18*np.clip(-P[:, 0]-.7, 0, 1))
    f = lambda P: poly_sd(xz(P), dlo); B, q = region(B, lambda P: f(P)-.016, sideW, 0, 'gloss', pre=[f]); fr, q = region(q[0], f, sideW, .004, 'glass', 'gloss'); cl = lambda P: P[:, 0]+.66+.22*(P[:, 2]-1.0)
    g, p = region(q[0], lambda P: np.abs(cl(P))-.030, lambda P: P[:, 2] > 0, -.001, 'gloss', 'gloss', fn=lambda P: body(P)+.004, pre=[cl]); out += [fr, g]+p+q[1:]
    sx = lambda P: P[:, 0]+.17*(ay(P)/.75)**2.2*step(P[:, 0], -.3, .3); wid = lambda P: cabin_w(P[:, 0], P[:, 2])
    ws = lambda P: smax(np.maximum(sx(P)-.655, .055-sx(P)), ay(P)-wid(P)+.105, .03); w1 = lambda P: (P[:, 2] > .93) & (P[:, 0] > -.15) & on_canopy(P)
    B, q = region(B, lambda P: ws(P)-.014, w1, 0, 'gloss', pre=[ws]); fr, q = region(q[0], ws, w1, .004, 'glass', 'gloss'); out += [fr]+q
    rw = lambda P: smax(np.maximum(P[:, 0]+.80+.08*(ay(P)/.5)**2, -1.55-P[:, 0]), ay(P)-wid(P)+.125, .05); w2 = lambda P: (P[:, 2] > 1.0) & (P[:, 0] < -.55) & (ay(P) < .66)
    B, q = region(B, lambda P: rw(P)-.016, w2, 0, 'gloss', pre=[rw]); fr, q = region(q[0], rw, w2, .004, 'glass', 'gloss'); out += [fr]+q
    # ---------- white roof, between the two screens and above the side glass
    zr = curve([(.4, 1.14), (.07, 1.205), (-.22, 1.284), (-.62, 1.268), (-.95, 1.185)]); rf = lambda P: smax(np.maximum(sx(P)-.036, -.775-.08*(ay(P)/.5)**2-P[:, 0]), zr(P[:, 0])-P[:, 2], .03); w3 = lambda P: (P[:, 2] > 1.10) & on_canopy(P)
    B, q = region(B, rf, w3, 0, 'white', fine=1); roof = q[0]
    # ---------- face: a black visor from lamp to lamp, twin light bars, plain lower mouth and corner pods
    F = lambda P: (P[:, 0] > 1.55) & (P[:, 2] > .45) & (P[:, 2] < .75); vis = round_poly([(-.1, .672, .001), (.58, .672, .05), (.95, .700, .10), (1.16, .712, .015), (1.13, .680, .015), (.93, .600, .05), (.55, .560, .06), (-.1, .560, .001)], .02); fv = lambda P: poly_sd(nose(P), vis)
    B, q = region(B, fv, F, .030, 'black', 'gloss', fine=1); vb = q[0]; out += q[1:]; fn = lambda P: body(P)+.030
    for L in ([(.62, .646), (.92, .664), (1.10, .690)], [(.62, .610), (.86, .622), (.97, .644)]):
        L = spline(L, 12); vb, q = region(vb, lambda P: line_d(nose(P), L)-.0085, F, -.016, 'drl', 'drl', fn=fn, pre=[lambda P: line_s(nose(P), L)], fine=1); out += q
    out.append(vb)
    for z in (.590, .616, .642): ys = np.linspace(0, .53, 10); out.append(tube(np.c_[front(ys, np.full(10, z))-.020, ys, np.full(10, z)], [(-.012, -.004), (-.012, .004), (.012, .004), (.012, -.004)], 'trim', smooth=False))
    F2 = lambda P: (P[:, 0] > 1.7) & (P[:, 2] < .56) & (P[:, 2] > .13) & (ay(P) < .95); mouth = round_poly([(-.1, .470, .001), (.50, .470, .05), (.56, .400, .04), (.50, .225, .04), (-.1, .225, .001)], .03); fm = lambda P: poly_sd(yz(P), mouth)
    B, q = region(B, lambda P: fm(P)-.012, F2, 0, 'gloss', pre=[fm]); fr, q = region(q[0], fm, F2, .09, 'black', 'gloss', axis=(-1, 0, 0)); out += [fr]+q
    for z in (.275, .325, .375, .425): e = .50+.055*np.clip((z-.225)/.175, 0, 1)-.02; ys = np.linspace(0, e, 10); out.append(tube(np.c_[front(ys, np.full(10, z))-.035, ys, np.full(10, z)], [(-.022, -.004), (-.022, .004), (.022, .006), (.022, -.006)], 'trim', smooth=False))
    pod = round_poly([(.655, .455, .02), (.86, .490, .03), (.895, .400, .03), (.845, .235, .03), (.685, .225, .03), (.640, .330, .04)], .02); fp = lambda P: poly_sd(yz(P), pod); B, q = region(B, fp, F2, .05, 'black', 'gloss', axis=(-1, 0, 0), fine=1); out += q
    # ---------- tail: black panel, a ring of light at each end
    F3 = lambda P: (P[:, 0] < -1.78) & (P[:, 2] > .60) & (P[:, 2] < .95); tu = lambda P: np.stack([ay(P)+.9*np.clip(P[:, 0]+2.08, 0, None)*step(ay(P), .5, .85), P[:, 2]], 1)
    tl = round_poly([(-.1, .885, .001), (.82, .885, .03), (.965, .870, .03), (.985, .800, .02), (.930, .725, .03), (.52, .725, .04), (.46, .760, .04), (-.1, .760, .001)], .02); ft = lambda P: poly_sd(tu(P), tl); B, q = region(B, ft, F3, .020, 'gloss', 'gloss', fine=1); red = q[0]; out += q[1:]; fn = lambda P: body(P)+.020
    ring = round_poly([(.545, .858), (.895, .850), (.930, .800), (.885, .750), (.560, .750), (.525, .800)], .02, 4); r2, q = region(red, lambda P: np.abs(poly_sd(tu(P), ring))-.0095, F3, -.012, 'tail', 'tail', fn=fn, pre=[lambda P: poly_sd(tu(P), ring)], fine=1); out += q
    r2, q = region(r2, lambda P: np.maximum(np.abs(tu(P)[:, 0]-.728)-.10, np.abs(P[:, 2]-.803)-.007), F3, -.006, 'drl', 'drl', fn=fn, pre=[lambda P: P[:, 2]-.803], fine=1); out += [r2]+q
    dif = round_poly([(-.1, .390, .001), (.50, .390, .08), (.64, .330, .06), (.96, .330, .001), (.96, .05, .001), (-.1, .05, .001)], .02); B, q = region(B, lambda P: poly_sd(yz(P), dif), lambda P: (P[:, 0] < -1.75) & (P[:, 2] < .50), .022, 'black', 'gloss', axis=(1, 0, 0)); out += q
    for y in (.12, .28, .44): zs = np.linspace(.17, .36, 5); xs = -rear(np.full(5, y), zs)+.012+.05*(zs-.145); V = np.vstack([np.c_[xs, np.full(5, y-.005), zs], np.c_[xs, np.full(5, y+.005), zs], np.c_[xs+.14, np.full(5, y+.005), zs], np.c_[xs+.14, np.full(5, y-.005), zs]]); out.append(flat(V, [(a*5+j, a*5+j+1, ((a+1) % 4)*5+j+1, ((a+1) % 4)*5+j) for a in range(4) for j in range(4)]+[(4, 9, 14, 19)], 'gloss'))
    for y in (.570, .688): out.append(tail_pipe(y, .250, -rear(np.array([y]), np.array([.30]))[0]+.006, .048))
    plate = round_poly([(-.1, .640, .001), (.27, .640, .02), (.25, .490, .02), (-.1, .490, .001)], .02); B, q = region(B, lambda P: poly_sd(yz(P), plate), lambda P: (P[:, 0] < -1.9) & (P[:, 2] < .72) & (P[:, 2] > .42), .022, 'black', 'gloss'); out += q
    # ---------- white door with shut line; vent, sill, handle
    S = lambda P: (ay(P) > .7) & (P[:, 2] < .99); vent = round_poly([(.835, .585, .02), (.62, .560, .01), (.62, .545, .01), (.80, .525, .03), (.835, .400, .02), (.865, .400, .02), (.875, .560, .03)], .02); B, q = region(B, lambda P: poly_sd(xz(P), vent), S, .020, 'black', 'gloss', fine=1); out += q
    Sd = lambda P: (ay(P) > .60) & (np.abs(P[:, 0]) < 1.0) & (P[:, 2] < 1.032) & (P[:, 2] > .15); d0 = spline([(.47, 1.10), (.475, .99), (.505, .82), (.50, .50), (.455, .285)], 16); d1 = spline([(.38, .235), (-.35, .238), (-.52, .280)], 8); d2 = spline([(-.63, .42), (-.770, .64), (-.765, .84), (-.70, .99), (-.68, 1.10)], 14); door = np.vstack([d0, d1, d2])
    B = refit(cut(B, lambda P: P[:, 2]-1.032, lambda P: (ay(P) > .6) & (np.abs(P[:, 0]) < 1.0) & (np.abs(P[:, 2]-1.032) < .06))); B, q = groove(B, door, xz, Sd); out += q; B = refit(cut(B, lambda P: poly_sd(xz(P), door), Sd)); c = B.center(); m = (poly_sd(xz(c), door) < 0) & Sd(c); D = B.sub(m); B = B.sub(~m); D.m[:] = 'white'
    hd = round_poly([(-.43, .842), (-.64, .846), (-.64, .818), (-.43, .814)], .013); D, q = groove(D, hd, xz, S, .020, True, 2); out += q
    dd = lambda key, M, lo, hi, w: (decal(M, key, xz, lo, hi, w, True), decal(M, key, xz, lo, hi, w, False)); out_side = lambda P: (ay(P) > .62) & (P[:, 2] < 1.0)
    dec += [dd('door', D, (-.680, .257), (.460, .964), lambda P: (ay(P) > .62) & (P[:, 2] < 1.02)), dd('police', B, (-1.56, .800), (-1.02, .931), lambda P: (ay(P) > .6) & (P[:, 2] < .99)), dd('num', B, (.60, .660), (.79, .810), out_side), dd('unit', B, (-2.05, .540), (-1.79, .625), lambda P: (ay(P) > .6) & (P[:, 2] < .7))]
    # ---------- shut lines on bonnet and boot, bonnet vents
    Bn = lambda P: (P[:, 0] > .55) & (P[:, 2] > .66) & ~on_canopy(P); hood = np.vstack([spline([(2.045, -.05), (2.035, .28), (1.98, .52), (1.86, .66)], 14), spline([(1.65, .705), (1.2, .720), (.86, .745), (.62, .785)], 14)]); B, q = groove(B, hood, xy, Bn); out += q
    lv = round_poly([(1.55, .355, .02), (1.18, .365, .02), (1.14, .47, .02), (1.42, .455, .02)], .02); B, q = region(B, lambda P: poly_sd(xy(P), lv), Bn, .016, 'black', 'gloss', axis=(0, 0, -1), fine=1); out += q
    B, q = groove(B, np.vstack([spline([(-1.64, -.05), (-1.65, .42), (-1.70, .60)], 10), spline([(-1.82, .675), (-2.05, .705), (-2.24, .71)], 8)]), xy, lambda P: (P[:, 0] < -1.4) & (P[:, 2] > .90)); out += q
    out.append(('B', B)); out += [('W', D), ('W', roof)]
    # ---------- splitter, sills, floor, lip spoiler, mirrors
    ys = np.linspace(0, .88, 24); xo = front(ys, np.full(24, .17))+.030*(1-(ys/.89)**4)+.004; out.append(slab(np.r_[np.c_[xo, ys], [(1.76, .885), (1.76, 0)]], .118, .136, 'black')); xs = np.linspace(-.93, .93, 24); out.append(slab(np.r_[np.c_[xs, side(xs, np.full(24, .20))+.030*(1-(np.abs(xs)/.93)**4)-.022], [(.93, .70), (-.93, .70)]], .128, .175, 'black'))
    out.append(slab([(1.95, 0), (1.95, .60), (.93, .60), (.93, .84), (-.93, .84), (-.93, .60), (-1.72, .60), (-1.72, 0)], .134, .15, 'black')); out.append(flat([(-1.72, 0, .147), (-1.72, .84, .147), (-2.10, .76, .185), (-2.14, 0, .185)], [(0, 1, 2, 3)], 'black'))
    ys = np.linspace(0, .80, 16); zt = top(np.full(16, -2.16), ys); out.append(tube(np.c_[-2.19+.10*(ys/.8)**3, ys, zt+.022-.018*(ys/.8)**6], [(-.055, .012), (.055, -.020), (.055, -.030), (-.058, .002)], 'gloss', smooth=False))
    out += door_mirror(.300, .976, 1.068, (.335, .815, .990), 'gloss')
    # ---------- push bar with four lamps
    xf = 2.300; out.append(tubular([(xf-.10, .285, .20), (xf-.01, .285, .245), (xf+.015, .285, .33), (xf+.015, .285, .62), (xf-.005, .285, .735), (xf-.07, .285, .775)], .024, 'bar', 10, 26))
    for z in (.300, .500, .705): out.append(tube([(xf+.012, 0, z), (xf+.012, .15, z), (xf+.012, .285, z)], [(-.012, -.020), (-.012, .020), (.012, .020), (.012, -.020)], 'bar', smooth=False))
    out.append(tubular([(xf+.012, .285, .690), (xf-.002, .40, .692), (xf-.022, .505, .660), (xf-.030, .535, .560), (xf-.028, .530, .440), (xf-.018, .490, .345), (xf-.002, .40, .318), (xf+.012, .285, .318)], .017, 'bar', 9, 34))
    for z in (.500, .705): out.append(blob(rbox((xf+.030, .150, z), (.030, .135, .034), .010), .011, (xf, .06, z-.04), (xf+.07, .24, z+.04), 'copR')); out.append(blob(rbox((xf+.018, .150, z), (.034, .155, .050), .008), .013, (xf-.02, .05, z-.045), (xf+.06, .25, z+.045), 'gloss'))
    # ---------- roof bar
    zb = 1.328; out.append(blob(rbox((-.33, 0, zb+.040), (.26, 1.14, .026), .012), .022, (-.50, 0, zb), (-.15, .62, zb+.08), 'gloss')); out.append(blob(rbox((-.33, .42, zb+.012), (.10, .08, .06), .012), .022, (-.42, .34, zb-.05), (-.24, .50, zb+.06), 'gloss'))
    sw = lambda P: np.stack([P[..., 0]+.05*(np.abs(P[..., 1])/.57)**2.5, P[..., 1], P[..., 2]], -1)
    for y, l, mt in ((.055, .095, 'copW'), (.182, .140, 'copR'), (.330, .140, 'copR'), (.482, .150, 'copR')): fb = rbox((-.32, y, zb+.078), (.215, l, .060), .022); out.append(blob(lambda P: fb(sw(P)), .017, (-.50, y-l/2-.03, zb+.03), (-.15, y+l/2+.03, zb+.13), mt))
    out += interior()
    out, L = split_lines([q[1] if isinstance(q, tuple) else q for q in out]); H = weld(join(out))
    for l, r in dec: L += [l, mirror_uv(r)]
    def px(y, z, d): x = np.linspace(-2.4, -1.9, 2501); f = body(np.c_[x, np.full(2501, y), np.full(2501, z)]); return x[np.nonzero(f < 0)[0].min()]+d
    from decals import RECT, W, H as AH
    def quad(key, y0, y1, z0, z1, off=0):
        x0, t0, x1, t1 = RECT[key]; ys = np.linspace(y0, y1, 13); k = 13; v = np.vstack([np.c_[[px(abs(y), z, off) for y in ys], ys, np.full(k, z)] for z in (z0, z1)]); u = np.linspace(1, 0, k); q = Mesh(v, np.tile([-1., 0, 0], (2*k, 1)), [t for i in range(k-1) for t in ((i, i+k, i+k+1), (i, i+k+1, i+1))], 'decal'); q.uv = np.vstack([np.c_[(x0+u*(x1-x0))/W, np.full(k, t1/AH)], np.c_[(x0+u*(x1-x0))/W, np.full(k, t0/AH)]]); return q
    L.append(quad('plate', -.225, .225, .494, .636, .008)); L.append(quad('tail', -.36, .36, .778, .868, .018)); return H, L
def lone():
    """Parts on one side only: aerials."""
    o = []
    for x, y, l in ((-1.78, .30, .42), (-1.90, -.34, .34)): z = float(body_top(x, abs(y))); o.append(tubular([(x, y, z-.01), (x-.01, y, z+l*.5), (x-.035, y, z+l)], .0035, 'black', 6, 8)); b = lathe([(.016, 0), (.014, .015), (.006, .03), (0, .032)], 'gloss', 12); b.v = np.c_[b.v[:, 0]+x, b.v[:, 2]+y, b.v[:, 1]+z-.004]; b.n = np.c_[b.n[:, 0], b.n[:, 2], b.n[:, 1]]; b.f = b.f[:, ::-1]; o.append(b)
    return o
def body_top(x, y):
    z = np.linspace(.8, 1.4, 2401); f = body(np.c_[np.full(2401, x), np.full(2401, y), z]); return z[np.nonzero(f < 0)[0].max()]
def interior():
    inn = lambda f: (lambda P: np.maximum(f(P), body(P+np.array([0, 0, .035]))+.035)); q = []; seat = lambda y: lambda P: smin(smin(rbox((-.20, y, .47), (.52, .47, .17), .06, Ry(.10))(P), rbox((-.47, y, .76), (.13, .45, .62), .055, Ry(-.32))(P), .05), rbox((-.605, y, 1.085), (.075, .22, .13), .033, Ry(-.2))(P), .04)
    q.append(blob(seat(.37), .034, (-.85, .10, .30), (.15, .68, 1.22), 'interior'))
    dash = lambda P: smax(rbox((.56, 0, .82), (.55, 1.46, .20), .06, Ry(-.06))(P), P[..., 2]-.93+.1*np.clip(P[..., 0]-.5, 0, None), .03); q.append(blob(inn(dash), .045, (.20, 0, .66), (.92, .80, 1.0), 'interior'))
    q.append(blob(rbox((-.15, 0, .52), (1.1, .22, .26), .04), .045, (-.8, 0, .3), (.5, .2, .72), 'interior'))
    q.append(blob(inn(rbox((-1.05, 0, .84), (.75, 1.28, .10), .03)), .06, (-1.6, 0, .7), (-.5, .75, .95), 'interior')); q.append(slab([(.92, 0), (.92, .80), (-.92, .80), (-.92, 0)], .20, .22, 'black')); 
    for s in q: s.v = s.v+[0, 0, .035]
    return q
def steering():
    a = np.linspace(0, 2*np.pi, 36, endpoint=False); t = np.linspace(0, 2*np.pi, 8, endpoint=False); n = np.array([-.92, 0, .39]); u = np.array([.39, 0, .92]); c = np.array([.20, .37, .86])
    p = c+.170*np.cos(a)[:, None]*np.array([0, 1., 0])+.165*np.sin(a)[:, None]*u; r = tube(p, np.c_[.014*np.cos(t), .014*np.sin(t)], 'black', closed=True, up=n); s = [tube([c+n*-.01, c+d*.165], [(-.02, -.006), (-.02, .006), (.02, .006), (.02, -.006)], 'trim', up=n, smooth=False) for d in (np.array([0, 1., 0]), np.array([0, -1., 0]), -u)]; return join([r]+s)
def wheel(front_=True):
    """Tyre and rim around the y axis, outer face at y = 0, axle centre at the origin. Five forked spokes."""
    w = .245 if front_ else .285; ro = .250; hw = w/2; side_ = [(ro-.004, .022), (ro+.012, .006), (ro+.030, 0), (ro+.052, .001), (ro+.074, .010), (RW-.013, .023), (RW-.003, .048)]; rib = [(RW-.001, .078), (RW-.008, .080), (RW-.008, .088), (RW, .090)]
    prof = [(r, -y) for r, y in side_+rib]; prof = [(r, -w-y) for r, y in prof]+prof[::-1]; ty = lathe(prof, 'tyre', 40)
    rim = lathe([(ro-.016, -.030), (ro-.006, -.010), (ro+.001, -.008), (ro+.003, -.012), (ro-.002, -.022)], 'rim', 40); bar = lathe([(ro-.026, -w+.02), (ro-.030, -.08), (ro-.016, -.030)], 'dark', 24); parts = [ty, rim, bar]
    def arm(pts, w0, w1, d): 
        p = np.array(pts, float); k = len(p); T_ = np.gradient(p, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); Sx = np.c_[-T_[:, 2], 0*T_[:, 0], T_[:, 0]]; Sx /= np.linalg.norm(Sx, axis=1, keepdims=True); W = np.linspace(w0, w1, k)[:, None]; up = np.array([0, 1., 0]); V = np.stack([p-Sx*W*1.15-up*d, p-Sx*W-up*.004, p-Sx*W*.82, p+Sx*W*.82, p+Sx*W-up*.004, p+Sx*W*1.15-up*d], 1).reshape(-1, 3); f = [(i*6+j, i*6+j+1, i*6+j+7, i*6+j+6) for i in range(k-1) for j in range(5)]
        M = flat(V, f, 'dark'); c = M.v[M.f]; g = np.cross(c[:, 1]-c[:, 0], c[:, 2]-c[:, 0]); mid = np.repeat(p[:-1]+np.diff(p, axis=0)/2, 10, 0); out_ = c.mean(1)-mid-np.array([0, -.03, 0]); bad = (g*out_).sum(1) < 0; M.f[bad] = M.f[bad][:, ::-1]; M.n[M.f[bad].ravel()] *= -1; face = M.n[M.f[:, 0]][:, 1] > .93; M.m[face] = 'rim'; return M
    for i in range(6):
        a = i*2*np.pi/6; ca, sa = np.cos(a), np.sin(a)
        for s in (-1, 1):
            r = np.array([.045, .085, .13, .18, .218, .243]); off = s*np.array([.014, .017, .021, .025, .030, .034]); y = np.array([-.030, -.033, -.030, -.024, -.018, -.014]); pts = np.c_[r*ca-off*sa, y, r*sa+off*ca]; parts.append(arm(pts, .0135, .0115, .035))
    parts.append(lathe([(0, -.020), (.030, -.021), (.034, -.024), (.040, -.027), (.058, -.030), (.062, -.05)], 'rim', 20)); parts.append(lathe([(0, -.0185), (.026, -.0195), (.028, -.022)], 'gloss', 16))
    for i in range(5): a = (i+.5)*2*np.pi/5; n = lathe([(0, -.018), (.006, -.019), (.008, -.022), (.008, -.034)], 'chrome', 6, False); move(n, (.047*np.cos(a), 0, .047*np.sin(a))); parts.append(n)
    parts += [lathe([(.075, -.095), (.190, -.095), (.193, -.098), (.193, -.120), (.190, -.123), (.075, -.123)], 'disc', 28), lathe([(0, -.075), (.070, -.078), (.078, -.095)], 'dark', 16)]
    return join(parts)
def caliper(s):
    a = np.linspace(-.55, .55, 10)+(np.pi if s > 0 else 0)*1.0; V, f = [], []
    for t in a:
        for r, y in ((.125, -.080), (.135, -.066), (.205, -.066), (.212, -.080), (.212, -.140), (.125, -.140)): V.append((r*np.cos(t), y, r*np.sin(t)))
    k = 6; f = [(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(9) for j in range(k)]+[tuple(range(k))[::-1], tuple(9*k+j for j in range(k))]; M = flat(V, f, 'caliper'); c = M.v[M.f]; g = np.cross(c[:, 1]-c[:, 0], c[:, 2]-c[:, 0]); ctr = np.array([.168*np.cos(a.mean()), -.10, .168*np.sin(a.mean())]); bad = (g*(c.mean(1)-ctr)).sum(1) < 0; M.f[bad] = M.f[bad][:, ::-1]; M.n[M.f[bad].ravel()] *= -1; return M
PAL = {'paint': dict(col=(.010, .011, .013), rough=.40, metal=.2, coat=.6, coat_rough=.14), 'gloss': dict(col=(.008, .008, .009), rough=.12, coat=.6), 'black': dict(col=(.012, .012, .013), rough=.75), 'trim': dict(col=(.10, .10, .11), rough=.35, metal=.8), 'glass': dict(col=(.02, .025, .03), rough=.02, alpha=.62), 'lens': dict(col=(.8, .85, .9), rough=.02, alpha=.12),
  'drl': dict(col=(.80, .90, 1), emit=2.2), 'tail': dict(col=(1, .012, .006), rough=.2, emit=2), 'chrome': dict(col=(.75, .75, .77), rough=.24, metal=1), 'mirror': dict(col=(.75, .8, .85), rough=.03, metal=1), 'interior': dict(col=(.045, .032, .026), rough=.62), 'tyre': dict(col=(.018, .018, .019), rough=.82), 'rim': dict(col=(.045, .045, .05), rough=.45, metal=.6), 'dark': dict(col=(.03, .03, .033), rough=.35, metal=.7), 'plate': dict(col=(.55, .56, .57), rough=.45), 'disc': dict(col=(.30, .30, .31), rough=.35, metal=1), 'caliper': dict(col=(.10, .10, .11), rough=.4, metal=.5), 'white': dict(col=(.46, .47, .48), rough=.42, coat=.2, coat_rough=.16), 'bar': dict(col=(.016, .016, .018), rough=.42, metal=.3), 'copR': dict(col=(1, .02, .02), rough=.15, emit=1.8), 'copB': dict(col=(.02, .10, 1), rough=.15, emit=2.4), 'copW': dict(col=(.95, .97, 1), rough=.15, emit=1.2), 'spot': dict(col=(.85, .87, .9), rough=.08, metal=.6), 'decal': dict(col=(1, 1, 1), rough=.45)}
def car(h=.030):
    b_, L = build(h); Mr = mirror(b_); Mr.m[Mr.m == 'copR'] = 'copB'; st = steering(); st.v[:, 2] += .035; b = join([b_, Mr, st]+lone()); b.decals = L; b.keep = KEEP; return b, {n: (wheel(s > 0), caliper(s)) for s, n in ((1, 'f'), (-1, 'r'))}
