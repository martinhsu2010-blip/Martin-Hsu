"""What the surface of a car looks like at any point: colour, how much of it is body paint, roughness, lamps. Used to bake the atlas."""
import numpy as np
from surf import poly_sd, line_d, round_poly
from shape import step
BLACK, GLOSS, GLASS, CHROME, PLASTIC = (.018, .018, .020), (.010, .010, .012), (.012, .016, .020), (.80, .80, .82), (.042, .042, .045)
class Layer:
    """rgb linear, paint share, roughness (below .12 means bare metal), lamps: white, red, amber"""
    def __init__(s, n): s.rgb = np.ones((n, 3)); s.paint = np.ones(n); s.rough = np.full(n, .36); s.lamp = np.zeros((n, 3))
    def put(s, a, rgb=None, paint=0., rough=None, lamp=None):
        a = np.clip(a, 0, 1)
        if rgb is not None: s.rgb += (np.asarray(rgb)-s.rgb)*a[:, None]; s.paint += (paint-s.paint)*a
        if rough is not None: s.rough += (rough-s.rough)*a
        s.lamp += ((0, 0, 0) if lamp is None else np.asarray(lamp)-s.lamp*0)*a[:, None]-s.lamp*a[:, None] if rgb is not None or lamp is not None else 0
    def shade(s, a, k): s.rgb *= 1-np.clip(a, 0, 1)[:, None]*(1-k)
def paint(c, P, px, right=False):
    """c the car, P points on its surface (n x 3), px size of a texel in metres. right: the kerb side of the bus."""
    L = Layer(len(P)); x, y, z = P[:, 0], np.abs(P[:, 1]), P[:, 2]; cov = lambda sd: np.clip(.5-sd/px, 0, 1); soft = lambda sd, w: np.clip(.5-sd/w, 0, 1); ln = lambda sd, w=.0045: cov(np.abs(sd)-w)
    S = c.f_side(P); f, r = c.uf(P), c.ur(P); mid = (c.xf-c.xr)/2; fr = x > c.half+.12 if not c.bus_ else x > c.xf-.45; bk = x < -c.half-.05 if not c.bus_ else x < -c.xr+.30
    if c.box: bk = x < c.box[0]+.05; body = (x > c.box[1]+.02)
    else: body = np.ones(len(P), bool)
    # ---- liveries sit under everything else
    if c.livery == 'taxi':
        L.rgb[:] = (.86, .47, .022); L.paint[:] = 0; band = np.abs(z-.845)-.040; q = (np.floor(x/.040)+np.floor((z-.805)/.040)) % 2; on = S & (np.abs(x) < 1.75) & (z < .9)
        L.put(cov(band)*on, (.012, .012, .014)); L.put(cov(band)*on*(q > .5), (.80, .80, .78))
    if c.livery == 'bus':
        w = .92+.10*np.sin((x+1.0)*.62)+.55*step(-x, 1.2, 4.6); L.rgb[:] = (.80, .81, .80); L.paint[:] = 0; L.put(cov(z-w), (.012, .195, .215)); L.put(cov(np.abs(z-w-.045)-.022), (.86, .43, .05)); L.put(cov(np.abs(z-w-.115)-.010), (.012, .195, .215)); L.put(cov(2.62-z)*(~S*0+1), (.80, .81, .80))
    if c.box:
        bx = ~body; L.put(bx*1., (.70, .71, .71), rough=.42); rib = np.abs(((x-c.box[0]) % .46)-.23)-.004; L.shade(bx*S*cov(rib)*(z < 2.78)*(z > 1.02), .72); st = z-1.55-.30*step(x, -2.0, .8); L.put(bx*S*cov(np.abs(st)-.13)*(np.abs(x+.8) < 1.70), (1, 1, 1), 1.); L.put(bx*S*cov(np.abs(st-.20)-.022)*(np.abs(x+.8) < 1.70), (1, 1, 1), 1.)
        e = np.minimum(np.minimum(np.abs(z-c.box[4]), np.abs(z-c.box[3])), np.minimum(np.abs(x-c.box[0]), np.abs(x-c.box[1]))); L.put(bx*cov(e-.045), (.42, .43, .44), rough=.35); L.put(bx*cov(z-c.box[3]+.01), BLACK, rough=.7)
        if True: d = bk & (z > c.box[3]) & (np.abs(P[:, 0]-c.box[0]) < .03); L.shade(d*cov(np.abs(y)-.005), .25); L.shade(d*cov(np.abs(y-.62)-.012)*(z < 2.7), .55); L.put(d*cov(np.maximum(np.abs(y-.18)-.012, np.abs(z-1.35)-.22)), (.30, .30, .31), rough=.3)
    # ---- shade: sill, arches, underside
    L.shade(body*soft(z-(c.zb+.05), .10), .45); a = c.arch_sd(P); L.shade(S*body*soft(a-.004, .02), .35); L.put(S*body*cov(a+.012), BLACK, rough=.8)
    if c.clad:
        k = np.minimum(z-(c.zb+c.clad+.10), a-c.clad*.62) if S.any() else z-9; cl = np.where(S, k, z-(c.zb+c.clad+.12)); L.put(body*cov(cl), PLASTIC, rough=.62); L.shade(body*cov(np.abs(cl)-.003), .6)
    else: L.put(body*cov(z-c.floor(x)-.062), PLASTIC, rough=.6)
    # ---- shut lines
    sh = np.full(len(P), 9.); low = c.zb+(.17 if not c.clad else c.clad+.11); B = c.belt(x)
    for i, (x0, x1) in enumerate(c.doors):
        lean = lambda q: q+.05*np.clip((c.belt(q)-z)/.5, 0, 1)*(1 if q > c.half*.45 else 0)
        e0, e1 = np.abs(x-lean(x0)), np.abs(x-lean(x1)); inn = (x < x0+.05) & (x > x1); back_ = -c.half+c.rw+c.arch+.055
        if x1 < back_ and not c.box: e1 = np.where(z < c.rw+.38, np.abs(np.hypot(x+c.half, z-c.rw)-(c.rw+c.arch+.055)), e1); inn &= np.hypot(x+c.half, z-c.rw) > c.rw+c.arch+.05
        up = (z > low) & (z < B+.02); sh = np.minimum(sh, np.where(up, np.minimum(e0, np.where(inn | (z > c.rw+.38), e1, 9)), 9)); sh = np.minimum(sh, np.where(inn & (z < low+.3), np.abs(z-low), 9))
        hz = getattr(c, 'handles_z', None) or None; hx = x1+.13 if x1 > -2.2 else x1+.13; hz = (hz if hz else c.belt(hx)-.105); hd = np.maximum(np.abs(x-hx)-.085, np.abs(z-hz-.02*(x-hx))-.013); L.shade(S*soft(hd-.012, .02), .55); L.put(S*cov(hd), *(((.55, .55, .57), 0.) if c.livery or c.chrome_ else ((1, 1, 1), 1.)), rough=.25); L.shade(S*cov(np.maximum(np.abs(x-hx)-.085, np.abs(z-hz+.013)-.0025)), .3)
    L.shade(S*body*soft(sh-.004, .018)*.5, .6); L.shade(S*body*cov(sh-.0038), .07)
    if c.bus_ is False and not c.box and c.id != 'van': fc = np.hypot(x+c.half+.10, z-(c.belt(-c.half)-.17))-.075; L.shade(S*cov(np.abs(fc)-.003), .15)
    if c.id == 'van':
        for q in (-.95+.0, .42): L.shade(S*cov(np.abs(z-1.12-0*q)-.006)*(x < .40)*(x > -2.42), .35)
        pan = np.maximum(np.abs(x+1.72)-.62, np.abs(z-1.42)-.27); L.shade(S*cov(np.abs(pan)-.006), .55); pan = np.maximum(np.abs(x+.25)-.55, np.abs(z-1.42)-.27); L.shade(S*cov(np.abs(pan)-.006), .55)
    # bonnet, boot and tail door
    if c.hood_line and not c.box and not c.bus_:
        up = c.top(x, y, z)-z < .10; hd = np.maximum(np.maximum(y-.80*c.hw, c.ws[0]+.02-c.bent(x, y, z)), x-(c.xf-.23)+.26*(y/c.hw)**2.5); L.shade(up*cov(np.abs(hd)-.004)*(x > c.ws[0]+.03), .10)
        if c.rear and c.rear[0] == 'top': bt = np.maximum(np.maximum(y-.77*c.hw, x-(c.rear[1]-.03)), -x-c.xr-1); L.shade(up*cov(np.abs(bt)-.004)*(x < c.rear[1]), .10)
        g = r[:, 0]
        if c.id not in ('van', 'pickup'): w = .80*c.hw; e = np.where(z > .52, np.abs(g-w-.02*np.clip(z-.8, 0, 1)), 9); e = np.minimum(e, np.where(g < w, np.abs(z-.52), 9)); L.shade(bk*cov(e-.004)*(z < (1.0 if c.rear[0] == 'top' else c.H-.10)), .10)
        if c.id == 'van': L.shade(bk*cov(np.minimum(np.abs(y), np.where(z < 1.96, np.abs(y-.86), 9))-.005)*(z > .42)*(x < -c.xr+.16), .10); L.put(bk*cov(np.maximum(np.abs(y-.075)-.012, np.abs(z-1.03)-.09)), PLASTIC, rough=.4)
        if c.id == 'pickup': L.shade((x < -c.xr+.12)*cov(np.minimum(np.where(z > .66, np.abs(y-.80), 9), np.where(y < .8, np.abs(z-.66), 9))-.004), .10); L.put((x < -c.xr+.12)*cov(np.maximum(y-.10, np.abs(z-1.02)-.022)), PLASTIC, rough=.4)
        if c.id not in ('classic',): L.shade((x > c.half+.2)*S*0+(np.abs(z-c.bump_f-.24) < .3)*0., 1)
    if c.bus_:
        eng = np.maximum(y-.95, np.abs(z-1.12)-.36); L.shade(bk*cov(np.abs(eng)-.005), .15); L.shade(bk*cov(eng)*(((z*22) % 1) < .45)*(np.abs(z-1.0) < .20)*(y < .8), .45)
        for q in np.arange(-4.9, 4.8, 1.32): L.shade(S*cov(np.abs(x-q)-.0035)*(z < .93)*(z > .36), .4)
    # ---- glass
    t_ = lambda q: np.clip((q-1.0)/1.4, 0, 1)
    def glazing(sd, where, seats=True, dark=1.):
        L.put(where*cov(sd-.016), GLOSS, rough=.22); g = where*cov(sd); t = np.clip((z-c.belt(x))/max(.2, c.H-c.belt(0)), 0, 1); col = np.array(GLASS)*(1.0+1.7*t[:, None]); L.put(g, col, rough=.13)
        return g
    if c.win:
        sg = c.side_glass_sd(P)
        if c.bus_: sg = np.maximum(sg, 1.02-z)
        if c.id == 'van': sg = np.maximum(sg, .60-x+0*z)
        g = glazing(sg, S & body)
        for q in c.seats:                                                           # seats behind the glass, just enough to be guessed
            hb = c.belt(q); hh = .20 if not c.bus_ else .12; b = np.maximum(np.abs(x-q-.10*(z-hb))-(.115 if not c.bus_ else .19), z-hb-hh); h = np.hypot((x-q-.035)/.075, (z-hb-hh-.085)/.085)*.08-.08; L.put(g*soft(np.minimum(b, h), .03)*.8, (.058, .056, .056), rough=.13)
            if c.bus_ and q == c.seats[0]: L.lamp += (g*np.where(z > 1.02, .16+.22*t_(z), 0))[:, None]*(1, 1, 0)
            if c.bus_: L.put(g*soft(np.maximum(np.abs(x-q-.12)-.012, z-2.3), .02)*.6, (.30, .22, .03), rough=.13)
        if c.id not in ('bus',): L.put(g*soft(np.abs(z-c.belt(x)-c.gap)-.03, .05)*.6, (.03, .03, .031), rough=.13)
        pl = c.pillar_sd(P); L.put(S*cov(sg+.0)*cov(pl), GLOSS, rough=.20)
    if c.ws:
        sd = c.screen_sd(P); w_ = (z > c.belt(np.minimum(x, c.ws[0]))-.12) & (x > c.ws[1]-.5) & (x < c.xf-.05 if c.id not in ('truck', 'van') else True) & ~(S & (z < c.belt(x)+.02)); g = glazing(sd, w_); q = c.bent(x, y, z)
        L.put(g*soft(np.hypot((y-.38)/.16, (z-(c.H-.42))/.17)*.16-.16, .05)*.55, (.036, .035, .036), rough=.13); L.put(g*cov(np.maximum(np.abs(q-c.ws[1]-.10)-.035, y-.11)), (.015, .015, .016), rough=.3)
        for y0, sl in ((.02, .10), (.52, .13)): L.put(w_*cov(np.maximum(np.abs(q-(c.ws[0]-.055)+sl*(np.abs(P[:, 1])-y0-.25)*.5)-.007, np.abs(np.abs(P[:, 1])-y0-.24)-.22)), BLACK, rough=.5)
    if c.bus_:
        sd = np.maximum(np.maximum(1.18-z, z-2.52), y-1.06); glazing(sd, x > c.xf-.40); L.lamp += ((x > c.xf-.40)*cov(sd)*.07)[:, None]*(1, 1, 0); sd = np.maximum(np.maximum(2.56-z, z-2.82), y-.86); L.put((x > c.xf-.4)*cov(sd), GLOSS, rough=.2)
        dots = (np.abs(z-2.69) < .075) & (y < .74); q = ((P[:, 1]*28).astype(int)*7+((z*28).astype(int))*3) % 5; L.put((x > c.xf-.4)*dots*(q < 2)*(np.abs((P[:, 1]*28) % 1-.5) < .38)*(np.abs((z*28) % 1-.5) < .38), (.95, .50, .06), lamp=(.55, 0, 0))
        L.put((x > c.xf-.4)*cov(np.maximum(np.abs(y-.02)-.012, np.abs(z-1.85)-.66))*0., BLACK)
        if right:
            for q in (4.12, .0-.06):
                sd = np.maximum(np.abs(x-q)-.60, np.maximum(.36-z, z-2.44)); L.put(cov(sd-.02), GLOSS, rough=.3)
                for s in (-.30, .30): sd = np.maximum(np.abs(x-q-s)-.255, np.maximum(.50-z, z-2.36)); L.put(cov(sd), np.array(GLASS)*1.6, rough=.13, lamp=(.24, .24, 0)); L.put(cov(np.maximum(np.abs(x-q-s*.22)-.010, np.abs(z-1.4)-.35)), (.75, .55, .05), rough=.3)
    if c.rear:
        sd = c.rear_sd(P); w_ = np.ones(len(P), bool)
        if c.rear[0] == 'back_cab': sd = np.maximum(np.maximum(np.maximum(c.rear[1]-z, z-c.rear[2]), y-.60), 0*z); w_ = (x < -.70) & (x > -1.0)
        if c.id == 'van': sd = np.maximum(sd, .06-y)
        g = glazing(sd, w_ & (bk | (c.rear[0] != 'back')))
        if c.rear[0] == 'back': L.put(bk*cov(np.maximum(y-.17, np.abs(z-c.rear[2]-.035)-.010)), (.25, .004, .004), rough=.2, lamp=(0, .9, 0)); L.put(w_*bk*cov(np.maximum(np.abs(P[:, 1]-.02)-.26, np.abs(z-c.rear[1]-.03-.03*P[:, 1])-.007))*(c.id != 'van'), BLACK, rough=.5)
    # ---- nose
    F = fr & ~(S & (x < c.xf-.62))
    if c.mouth:
        sd = poly_sd(f, round_poly(c.mouth)); L.put(F*cov(sd-.012), GLOSS if not c.chrome_ else CHROME, rough=.2 if not c.chrome_ else .06); m = F*cov(sd); L.put(m, BLACK, rough=.6); bars = {'suv': .052, 'pickup': .075, 'estate': .026, 'taxi': .030, 'truck': .040}.get(c.id, .036); b = np.abs(((z-.012) % bars)-bars/2)-bars*.16
        if c.id in ('hatch',): b = np.abs(((z+f[:, 0]*.5) % .05)-.025)-.004; b = np.minimum(b, np.abs(((z-f[:, 0]*.5) % .05)-.025)-.004)
        if c.id != 'city': L.put(m*cov(b)*cov(sd+.012), (.075, .076, .080) if c.id not in ('estate', 'taxi', 'classic') else (.42, .42, .44), rough=.35)
        if c.livery == 'bus': pass
    if c.slit: sd = poly_sd(f, round_poly(c.slit)); L.put(F*cov(sd-.008), GLOSS, rough=.25); L.put(F*cov(sd), BLACK, rough=.6); L.put(F*cov(sd+.01)*cov(np.abs((z % .034)-.017)-.004), (.06, .06, .064), rough=.4)
    if not c.chrome_ and not c.bus_ and not c.box: L.shade(F*cov(np.abs(z-c.bump_f-.265+.03*(f[:, 0]/c.hw)**2)-.0028)*(f[:, 0] > .62)*(f[:, 0] < c.hw+.4), .35)
    if c.head:
        poly = round_poly(c.head); sd = poly_sd(f, poly); lo, hi = poly.min(0), poly.max(0); cx, cz = (lo+hi)/2; w, h = (hi-lo); g = F*cov(sd); L.put(F*cov(sd-.007), GLOSS, rough=.2); L.put(g, (.055, .057, .062), rough=.14); L.put(g*soft(-sd-.014, .02), (.16, .165, .175), rough=.14)
        R = min(w*.17, h*.36, .052)
        for k in ((-.20, .24) if w > 2.0*h else (0.0,)):
            q = np.hypot(f[:, 0]-cx-k*w, z-cz-.02*k)-R; L.put(g*cov(q-.006), (.50, .51, .53), rough=.08); L.put(g*cov(q), (.62, .65, .70), rough=.15, lamp=(.85, 0, 0)); L.put(g*cov(q+R*.62), (.92, .94, 1), rough=.15, lamp=(1, 0, 0))
        if c.drl: L.put(g*cov(line_d(f, np.array(c.drl))-.0075), (.86, .90, .95), rough=.15, lamp=(.75, 0, 0))
    if c.turn_f: L.put(F*cov(line_d(f, np.array(c.turn_f))-.011), (.80, .28, .02), rough=.15, lamp=(0, 0, 1))
    if S.any() and not c.box and not c.chrome_: L.put(S*cov(np.maximum(np.abs(x-c.half-c.rw-c.arch-.14)-.030, np.abs(z-c.belt(x)+.23)-.011)), (.80, .30, .02), rough=.15, lamp=(0, 0, 1))
    # ---- tail
    T_ = bk & ~(S & (x > -c.xr+.55) & (c.box is None))
    poly = round_poly(c.tail_); sd = poly_sd(r, poly); lo, hi = poly.min(0), poly.max(0); h = hi[1]-lo[1]; g = T_*cov(sd); L.put(T_*cov(sd-.006), GLOSS, rough=.2); L.put(g, (.14, .003, .004), rough=.13, lamp=(0, .10, 0)); L.put(g*cov(np.abs(sd+.022)-.008), (.70, .012, .010), rough=.13, lamp=(0, 1, 0))
    wide = (hi[0]-lo[0]) > h; t = (r[:, 0]-lo[0])/(hi[0]-lo[0]) if wide else (z-lo[1])/h; inn = g*cov(sd+.036); L.put(inn*(t > .62), (.42, .008, .008), rough=.13, lamp=(0, .55, 0)); L.put(inn*(t <= .62)*(t > .34), (.62, .20, .02), rough=.13, lamp=(0, 0, 1)); L.put(inn*(t <= .34), (.55, .56, .58), rough=.13)
    if c.tail_bar: y0, z0, w = c.tail_bar; sd = np.maximum(np.abs(z-z0)-w, y-c.tail_[0][0]-.02); L.put(T_*cov(sd-.012), GLOSS, rough=.2); L.put(T_*cov(sd), (.55, .01, .01), rough=.13, lamp=(0, .9, 0))
    if not c.box and not c.bus_:
        L.put(T_*cov(np.maximum(z-(c.zb+.20), y-.66*c.hw)), PLASTIC, rough=.6); rf = np.maximum(np.abs(r[:, 0]-.80*c.hw)-.075, np.abs(z-(c.zb+.265))-.012); L.put(T_*cov(rf), (.32, .006, .006), rough=.2, lamp=(0, .06, 0)); pr = np.maximum(y-.29, np.abs(z-c.plate_r)-.085); L.shade(T_*soft(pr, .05), .72)
    if c.bed: x0, x1, w, zf = c.bed; L.put((x < x1+.01)*(x > x0-.01)*(y < w+.004)*(z < 1.12), BLACK, rough=.7)
    if c.chrome_: L.put(S*cov(np.abs(z-.60-.0*x)-.007)*(np.abs(x) < 1.35), CHROME, rough=.08); L.put(S*cov(np.abs(c.side_glass_sd(P)-.022)-.006)*(x < c.ws[1]+.06)*(x > c.win[1]+.20), CHROME, rough=.08)
    return L
def rim(kind, n=192):
    """Face of a wheel as seen from outside, radius 1 = edge of the rim. Dark gaps, lit spokes."""
    v = (np.arange(n)+.5)/n*2-1; X, Z = np.meshgrid(v, v[::-1]); r = np.hypot(X, Z).ravel(); a = np.arctan2(Z, X).ravel(); px = 2/n; L = Layer(n*n); cov = lambda sd: np.clip(.5-sd/px, 0, 1); al = (.52, .53, .55); dk = (.022, .022, .024)
    L.rgb[:] = dk; L.paint[:] = 0; L.rough[:] = .5; saw = lambda k, o=0: np.abs((a+o) % (2*np.pi/k)-np.pi/k)*r; disc = cov(np.abs(r-.46)-.20); L.put(disc, (.10, .10, .105), rough=.4)
    def spokes(k, w0, w1, col=al, o=0, off=0): sd = np.abs(saw(k, o)-off)-(w0+(w1-w0)*r); L.shade(cov(sd-.05)*(r < .93)*.5, .4); L.put(cov(sd)*(r < .93)*(r > .1), col, rough=.10); L.shade(cov(np.abs(sd)-.012)*(r < .9), .6)
    if kind == 'alloy5': spokes(5, .13, .19)
    if kind == 'alloy5b': spokes(5, .055, .06, off=.085)
    if kind == 'alloy10': spokes(10, .035, .055)
    if kind == 'alloy6': spokes(6, .10, .15); L.put(cov(np.abs(r-.62)-.03)*0., al)
    if kind == 'aero': L.put(cov(r-.92), (.40, .41, .43), rough=.2); L.put(cov(np.abs(saw(7))-.022-.05*r)*cov(np.abs(r-.62)-.22), dk, rough=.5)
    if kind == 'steel': L.put(cov(r-.92), (.36, .37, .385), rough=.25); L.put(cov(np.hypot((r-.66), saw(9)*.8)-.075), dk, rough=.5); L.shade(cov(np.abs(r-.46)-.012), .5)
    if kind == 'truck': L.put(cov(r-.95), (.40, .40, .41), rough=.35); L.shade(cov(np.abs(r-.52)-.03), .45); L.put(cov(np.hypot(r-.70, saw(8))-.085), dk, rough=.6); L.put(cov(np.hypot(r-.38, saw(8, .4))-.035), (.60, .60, .60), rough=.09)
    if kind == 'classic': L.put(cov(r-.95), (.62, .60, .54), rough=.3); L.put(cov(r-.60), CHROME, rough=.06); L.shade(cov(np.abs(r-.60)-.02), .4); L.shade(cov(np.abs(r-.33)-.01), .7)
    L.put(cov(np.abs(r-.955)-.045), al if kind not in ('steel', 'truck') else (.30, .30, .31), rough=.10 if kind.startswith('alloy') else .3)
    if kind not in ('classic', 'truck'):
        L.put(cov(r-.17), (.30, .31, .32), rough=.25); L.shade(cov(np.abs(r-.17)-.012), .4)
        if kind.startswith('alloy'): L.put(cov(np.hypot(r-.235, saw(5, .6))-.026), dk, rough=.4)
    L.shade(np.clip(1-(r*1.0), 0, 1)*.25, .6); return L
