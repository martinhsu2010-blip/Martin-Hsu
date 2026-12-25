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
    B = surface(body, h); out = []; ay = lambda P: np.abs(P[:, 1])
    # wheel openings with dark wells and a rolled lip
    R = RW+.030; arch = lambda P: np.minimum(np.hypot(P[:, 0]-AX, P[:, 2]-RW), np.hypot(P[:, 0]+AX, P[:, 2]-RW))-R
    B, q = region(B, lambda P: arch(P)-.010, lambda P: ay(P) > .55, 0, 'paint', pre=[arch]); lip, w = region(q[0], arch, lambda P: ay(P) > .55, .34, 'black', 'black', axis=(0, -1, 0)); out += [lip, w[1]]
    for s in (1, -1):
        b = np.linspace(0, 2*np.pi, 32, endpoint=False); out.append(Mesh(np.vstack([[s*AX, .62, RW], np.c_[s*AX+R*np.cos(b), np.full(32, .62), np.maximum(.15, RW+R*np.sin(b))]]), np.tile([0, 1., 0], (33, 1)), [(0, 1+(i+1) % 32, 1+i) for i in range(32)], 'black'))
    bot = lambda P: .147+.05*step(np.abs(P[:, 0]), 1.7, 2.3)-P[:, 2]; B = refit(cut(B, bot)); B = B.sub(bot(B.center()) < 0)   # one flat floor instead
    # ---------- glass
    dlo = round_poly([(.40, .957, .08), (.10, 1.120, .22), (-.20, 1.205, .25), (-.62, 1.180, .25), (-1.13, 1.035, .03), (-1.05, .985, .05), (-.72, .950, .15)], .04); sideW = lambda P: (ay(P) > .45) & (P[:, 2] > .90) & (P[:, 0] < .60) & (P[:, 0] > -1.3) & (B_n(P) if False else True) & (ay(P) > .56-.18*np.clip(-P[:, 0]-.7, 0, 1))
    glassy = lambda poly, uv: (lambda P: poly_sd(uv(P), poly))
    f = glassy(dlo, xz); B, q = region(B, lambda P: f(P)-.016, sideW, 0, 'gloss', pre=[f]); fr = q[0]; fr, q = region(fr, f, sideW, .004, 'glass', 'gloss'); pil = lambda P: np.abs(P[:, 0]+.62+.25*(P[:, 2]-1.0))-.022
    g, p = region(q[0], pil, lambda P: P[:, 2] > 0, -.001, 'gloss', 'gloss', fn=lambda P: body(P)+.004, pre=[lambda P: pil(P) if 0 else P[:, 0]+.62+.25*(P[:, 2]-1.0)]); out += [fr, g]+p+q[1:]
    sx = lambda P: P[:, 0]+.17*(ay(P)/.75)**2.2*step(P[:, 0], -.3, .3)
    wid = lambda P: Cw(P[:, 0])-.50*np.clip(P[:, 2]-.90, 0, None)-.35*np.clip(P[:, 2]-1.08, 0, None)**2
    ws = lambda P: smax(np.maximum(sx(P)-.640, .055-sx(P)), ay(P)-wid(P)+.105, .03); w1 = lambda P: (P[:, 2] > .86) & (P[:, 0] > -.15) & on_canopy(P)
    B, q = region(B, lambda P: ws(P)-.014, w1, 0, 'gloss', pre=[ws]); fr, q = region(q[0], ws, w1, .004, 'glass', 'gloss'); out += [fr]+q
    rw = lambda P: smax(np.maximum(P[:, 0]+.74+.10*(ay(P)/.5)**2, -1.52-P[:, 0]), ay(P)-wid(P)+.115, .06); w2 = lambda P: (P[:, 2] > .94) & (P[:, 0] < -.55) & (ay(P) < .62)
    B, q = region(B, lambda P: rw(P)-.016, w2, 0, 'gloss', pre=[rw]); fr, q = region(q[0], rw, w2, .004, 'glass', 'gloss'); out += [fr]+q
    # ---------- face: slim lamps, hexagonal lower mouth with upright blades, corner slots
    F = lambda P: (P[:, 0] > 1.55) & (ay(P) > .30) & (P[:, 2] > .45)
    lamp = round_poly([(.47, .585, .02), (.90, .640, .10), (1.33, .742, .02), (1.30, .770, .02), (.92, .715, .12), (.52, .632, .03)], .02); fl = lambda P: poly_sd(nose(P), lamp)
    B, q = region(B, lambda P: fl(P)-.007, F, 0, 'gloss', pre=[fl], fine=1); fr, q = region(q[0], fl, F, 0, 'lens'); out += [fr]; lens = q[0]; out.append(lens)
    back = lens.copy(); back.v = back.v-back.n*.045; back.m[:] = 'black'; drl = spline([(.525, .612), (.90, .672), (1.24, .742)], 16); b2, dr = region(back, lambda P: line_d(nose(P), drl)-.0055, F, -.010, 'drl', 'drl', fn=lambda P: body(P)+.045, pre=[lambda P: line_s(nose(P), drl)], fine=1)
    out += [b2]+dr; o = lens; bd = border(o.f); wv, wn, wf = [], [], []
    for i, j in bd: q4 = [o.v[i], o.v[j], o.v[j]-o.n[j]*.045, o.v[i]-o.n[i]*.045]; n = np.cross(q4[1]-q4[0], q4[3]-q4[0]); n /= np.linalg.norm(n)+1e-12; k = len(wv); wv += q4; wn += [n]*4; wf += [(k, k+1, k+2), (k, k+2, k+3)]
    out.append(Mesh(wv, wn, wf, 'gloss'))
    for u, z in ((.74, .672), (.90, .700)):                                              # three projector eyes
        j = np.argmin(np.hypot(nose(back.v)[:, 0]-u, back.v[:, 2]-z)); p, n = back.v[j], np.array([.97, .20, .10]); e = lathe([(0, .014), (.012, .011), (.019, .001), (.022, .006), (.024, 0), (.024, -.02)], 'chrome', 20); e.m[:len(e.f)] = 'chrome'
        rot = np.stack([np.cross(n, [0, 0, 1.]), n, np.cross(np.cross(n, [0, 0, 1.]), n)], 1); rot /= np.linalg.norm(rot, axis=0); e.v = e.v@rot.T+p+n*.012; e.n = e.n@rot.T; out.append(e)
    F2 = lambda P: (P[:, 0] > 1.7) & (P[:, 2] < .56) & (P[:, 2] > .13) & (ay(P) < .93)
    mouth = round_poly([(-.1, .455, .001), (.40, .455, .06), (.585, .345, .05), (.50, .205, .05), (-.1, .205, .001)], .03); fm = lambda P: poly_sd(yz(P), mouth)
    B, q = region(B, lambda P: fm(P)-.012, F2, 0, 'gloss', pre=[fm]); fr, q = region(q[0], fm, F2, .11, 'black', 'gloss', axis=(-1, 0, 0)); out += [fr]+q
    for i in range(12):                                                                               # upright blades
        y = .024+i*.047; zl, zh = (.207, .455) if y < .40 else (.207+max(0, (y-.50))*1.6, .455-(y-.40)*.60)
        if zh-zl < .06: continue
        for z0, z1 in ((zl, zh),):
            zs = np.linspace(z0, z1, 7); yy = np.full(7, y); x = front(yy, zs)-.030; V = np.vstack([np.c_[x, yy-.0035, zs], np.c_[x, yy+.0035, zs], np.c_[x-.05, yy+.0035, zs], np.c_[x-.05, yy-.0035, zs]]); f4 = [(a*7+j, a*7+j+1, ((a+1) % 4)*7+j+1, ((a+1) % 4)*7+j) for a in range(4) for j in range(6)]; out.append(flat(V, [t[::-1] for t in f4], 'trim'))
    slot = round_poly([(.735, .470, .02), (.800, .490, .02), (.850, .300, .03), (.760, .215, .03), (.690, .235, .03), (.745, .330, .04)], .02); fs = lambda P: poly_sd(yz(P), slot)
    B, q = region(B, fs, F2, .07, 'black', 'gloss', axis=(-1, 0, 0), fine=1); out += q
    # ---------- tail: one dark blade across the back, light tube that turns down at the ends
    F3 = lambda P: (P[:, 0] < -1.78) & (P[:, 2] > .55) & (P[:, 2] < .93); tu = lambda P: np.stack([ay(P)+.9*np.clip(P[:, 0]+2.03, 0, None)*step(ay(P), .5, .85), P[:, 2]], 1)
    tl = round_poly([(-.1, .826, .001), (.60, .820, .1), (1.04, .800, .02), (1.02, .772, .02), (.915, .745, .02), (.865, .640, .015), (.820, .640, .015), (.800, .745, .04), (.60, .772, .1), (-.1, .778, .001)], .02); ft = lambda P: poly_sd(tu(P), tl)
    B, q = region(B, ft, F3, .018, 'gloss', 'gloss', fine=1); red = q[0]; out += q[1:]; fn = lambda P: body(P)+.018
    bar = np.array([(-.1, .803), (.60, .799), (.965, .789)]); hook = np.array([(.842, .790), (.842, .660)]); fr = lambda P: np.minimum(line_d(tu(P), bar)-.0075, line_d(tu(P), hook)-.0085)
    r2, q = region(red, fr, F3, -.009, 'tail', 'tail', fn=fn, pre=[lambda P: line_s(tu(P), bar), lambda P: line_s(tu(P), hook)], fine=1); out += [r2]+q
    dif = round_poly([(-.1, .395, .001), (.52, .395, .08), (.66, .300, .06), (.93, .300, .001), (.93, .05, .001), (-.1, .05, .001)], .02); F4 = lambda P: (P[:, 0] < -1.75) & (P[:, 2] < .50)
    fd = lambda P: poly_sd(yz(P), dif); B, q = region(B, fd, F4, .022, 'black', 'gloss', axis=(1, 0, 0)); out += q
    for y in (.14, .30, .46): xs = -rear(np.full(5, y), np.linspace(.145, .36, 5)); zs = np.linspace(.145, .36, 5); V = np.vstack([np.c_[xs-.012+.05*(zs-.145), np.full(5, y-.005), zs], np.c_[xs-.012+.05*(zs-.145), np.full(5, y+.005), zs], np.c_[xs+.14, np.full(5, y+.005), zs], np.c_[xs+.14, np.full(5, y-.005), zs]]); out.append(flat(V, [(a*5+j, a*5+j+1, ((a+1) % 4)*5+j+1, ((a+1) % 4)*5+j) for a in range(4) for j in range(4)]+[(4, 9, 14, 19)], 'gloss'))
    for y in (.535, .645): out.append(tail_pipe(y, .243, -rear(np.array([y]), np.array([.30]))[0]-.006))
    plate = round_poly([(-.1, .600, .001), (.27, .600, .02), (.25, .465, .02), (-.1, .465, .001)], .02); B, q = region(B, lambda P: poly_sd(yz(P), plate), lambda P: (P[:, 0] < -1.9) & (P[:, 2] < .7) & (P[:, 2] > .42), .020, 'black', 'gloss'); out += q
    pz = np.array([.482, .584]); px = -rear(np.array([.235]*2), pz)-.013; out.append(flat([(px[0], 0, pz[0]), (px[0], .235, pz[0]), (px[1], .235, pz[1]), (px[1], 0, pz[1])], [(3, 2, 1, 0)], 'plate'))
    # ---------- flank: vent behind the front wheel, shut lines, handle
    vent = round_poly([(.835, .640, .02), (.60, .600, .01), (.61, .585, .01), (.80, .575, .03), (.835, .430, .03), (.875, .440, .02), (.880, .600, .03)], .02); S = lambda P: (ay(P) > .7) & (P[:, 2] < .9)
    B, q = region(B, lambda P: poly_sd(xz(P), vent), S, .022, 'black', 'gloss', fine=1); out += q
    Sd = lambda P: (ay(P) > .60) & (np.abs(P[:, 0]) < 1.0) & (P[:, 2] < .985) & (P[:, 2] > .15) & ~on_canopy(P)
    door = np.vstack([spline([(.50, .97), (.545, .80), (.535, .50), (.47, .285)], 14), spline([(.40, .235), (-.35, .238), (-.50, .275)], 8), spline([(-.60, .40), (-.745, .62), (-.735, .80), (-.66, .97)], 12)])
    B, q = groove(B, door, xz, Sd); out += q
    hd = round_poly([(-.40, .800), (-.60, .806), (-.60, .782), (-.40, .776)], .011); B, q = groove(B, hd, xz, S, .020, True, 2); out += q
    # ---------- bonnet and boot shut lines, bonnet louvres
    Bn = lambda P: (P[:, 0] > .55) & (P[:, 2] > .62) & ~on_canopy(P); hood = np.vstack([spline([(2.045, -.05), (2.03, .25), (1.95, .47), (1.80, .60)], 14), spline([(1.60, .645), (1.2, .665), (.86, .70), (.60, .755)], 14)])
    B, q = groove(B, hood, xy, Bn); out += q
    for x0 in (1.13, 1.03): lv = round_poly([(x0, .30, .01), (x0-.045, .30, .01), (x0-.10, .50, .01), (x0-.06, .51, .01)], .01); B, q = region(B, lambda P: poly_sd(xy(P), lv), Bn, .018, 'black', 'black', axis=(0, 0, -1), fine=1); out += q
    Bt = lambda P: (P[:, 0] < -1.4) & (P[:, 2] > .85); boot = np.vstack([spline([(-1.60, -.05), (-1.61, .40), (-1.66, .56)], 10), spline([(-1.78, .635), (-2.02, .665), (-2.20, .67)], 8)]); B, q = groove(B, boot, xy, Bt); out += q
    F_ = lambda v: normals(body, v); out.append(('B', B))
    # ---------- add-ons: splitter, sills, floor, mirrors, interior
    ys = np.linspace(0, .86, 24); xo = front(ys, np.full(24, .17))+.030*(1-(ys/.87)**4)+.004; edge = np.r_[np.c_[xo, ys], [(1.76, .865), (1.76, 0)]]; out.append(slab(edge, .118, .134, 'black'))
    xs = np.linspace(-.93, .93, 24); yo = side(xs, np.full(24, .20))+.030*(1-(np.abs(xs)/.93)**4)-.022; out.append(slab(np.r_[np.c_[xs, yo], [(.93, .70), (-.93, .70)]],   .128, .172, 'black'))
    out.append(slab([(1.95, 0), (1.95, .60), (.93, .60), (.93, .84), (-.93, .84), (-.93, .60), (-1.72, .60), (-1.72, 0)], .134, .15, 'black'))
    out += door_mirror(.300, .977, 1.022, (.340, .800, .938), 'paint')
    out.append(flat([(-1.72, 0, .147), (-1.72, .84, .147), (-2.06, .74, .185), (-2.10, 0, .185)], [(0, 1, 2, 3)], 'black')); out += interior()
    out, lines = split_lines([q[1] if isinstance(q, tuple) else q for q in out]); return weld(join(out)), lines
def interior():
    inn = lambda f: (lambda P: np.maximum(f(P), body(P)+.035)); q = []; seat = lambda y: lambda P: smin(smin(rbox((-.20, y, .47), (.52, .47, .17), .06, Ry(.10))(P), rbox((-.47, y, .76), (.13, .45, .62), .055, Ry(-.32))(P), .05), rbox((-.605, y, 1.085), (.075, .22, .13), .033, Ry(-.2))(P), .04)
    q.append(blob(seat(.37), .034, (-.85, .10, .30), (.15, .68, 1.22), 'interior'))
    dash = lambda P: smax(rbox((.56, 0, .82), (.55, 1.46, .20), .06, Ry(-.06))(P), P[..., 2]-.93+.1*np.clip(P[..., 0]-.5, 0, None), .03); q.append(blob(inn(dash), .045, (.20, 0, .66), (.92, .80, 1.0), 'interior'))
    q.append(blob(rbox((-.15, 0, .52), (1.1, .22, .26), .04), .045, (-.8, 0, .3), (.5, .2, .72), 'interior'))
    q.append(blob(inn(rbox((-1.05, 0, .84), (.75, 1.28, .10), .03)), .06, (-1.6, 0, .7), (-.5, .75, .95), 'interior')); q.append(slab([(.92, 0), (.92, .80), (-.92, .80), (-.92, 0)], .20, .22, 'black')); return q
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
    for i in range(5):
        a = i*2*np.pi/5; ca, sa = np.cos(a), np.sin(a)
        for s in (-1, 1):
            r = np.array([.045, .085, .13, .18, .218, .243]); off = s*np.array([.011, .012, .020, .040, .066, .086]); y = np.array([-.030, -.033, -.030, -.024, -.018, -.014]); pts = np.c_[r*ca-off*sa, y, r*sa+off*ca]; parts.append(arm(pts, .0125, .0085, .035))
    parts.append(lathe([(0, -.020), (.030, -.021), (.034, -.024), (.040, -.027), (.058, -.030), (.062, -.05)], 'rim', 20)); parts.append(lathe([(0, -.0185), (.026, -.0195), (.028, -.022)], 'gloss', 16))
    for i in range(5): a = (i+.5)*2*np.pi/5; n = lathe([(0, -.018), (.006, -.019), (.008, -.022), (.008, -.034)], 'chrome', 6, False); move(n, (.047*np.cos(a), 0, .047*np.sin(a))); parts.append(n)
    parts += [lathe([(.075, -.095), (.190, -.095), (.193, -.098), (.193, -.120), (.190, -.123), (.075, -.123)], 'disc', 28), lathe([(0, -.075), (.070, -.078), (.078, -.095)], 'dark', 16)]
    return join(parts)
def caliper(s):
    a = np.linspace(-.55, .55, 10)+(np.pi if s > 0 else 0)*1.0; V, f = [], []
    for t in a:
        for r, y in ((.125, -.080), (.135, -.066), (.205, -.066), (.212, -.080), (.212, -.140), (.125, -.140)): V.append((r*np.cos(t), y, r*np.sin(t)))
    k = 6; f = [(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(9) for j in range(k)]+[tuple(range(k))[::-1], tuple(9*k+j for j in range(k))]; M = flat(V, f, 'caliper'); c = M.v[M.f]; g = np.cross(c[:, 1]-c[:, 0], c[:, 2]-c[:, 0]); ctr = np.array([.168*np.cos(a.mean()), -.10, .168*np.sin(a.mean())]); bad = (g*(c.mean(1)-ctr)).sum(1) < 0; M.f[bad] = M.f[bad][:, ::-1]; M.n[M.f[bad].ravel()] *= -1; return M
PAL = {'paint': dict(col=(.012, .085, .105), rough=.30, metal=.55, coat=1), 'gloss': dict(col=(.008, .008, .009), rough=.12, coat=.6), 'black': dict(col=(.012, .012, .013), rough=.75), 'trim': dict(col=(.10, .10, .11), rough=.35, metal=.8), 'glass': dict(col=(.02, .025, .03), rough=.02, alpha=.62), 'lens': dict(col=(.03, .035, .04), rough=.04, alpha=.16),
  'drl': dict(col=(.85, .93, 1), emit=6), 'tail': dict(col=(1, .025, .015), rough=.2, emit=3), 'chrome': dict(col=(.75, .75, .77), rough=.24, metal=1), 'mirror': dict(col=(.75, .8, .85), rough=.03, metal=1), 'interior': dict(col=(.045, .032, .026), rough=.62), 'tyre': dict(col=(.018, .018, .019), rough=.82), 'rim': dict(col=(.62, .62, .64), rough=.28, metal=.75), 'dark': dict(col=(.03, .03, .033), rough=.35, metal=.7), 'plate': dict(col=(.55, .56, .57), rough=.45), 'disc': dict(col=(.30, .30, .31), rough=.35, metal=1), 'caliper': dict(col=(.55, .10, .02), rough=.35, coat=.5)}
def car(h=.030):
    H, L = build(h); b = join([H, mirror(H), steering()]); b.decals = L; b.keep = KEEP; return b, {n: (wheel(s > 0), caliper(s)) for s, n in ((1, 'f'), (-1, 'r'))}
