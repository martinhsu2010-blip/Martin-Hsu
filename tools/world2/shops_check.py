"""T-036 browser gates of the shops. Run at the repository root with Playwright 1.55.0; S1 and S5 of the plans: shops_check.mjs.

s2    contact sheet of all trades by day and by night: every two trades differ by at least 0.07 (0.05 on PHONE_LOW, which has no window display; RMS over a 45 x 27
      picture, 0..1), and so do no two variations of a trade more than that is worth reporting.
s3    16 shopfronts of each city by day and night, seen from 8 m: at most 2 % of the glass above 0.97, by day darker than
      the pavement before it, no black or non-finite pixel; then a step to the side of 0.3 pixels at 0.5-60 m: few pixels
      may jump there and back (flicker), at most 2 % of the glass more than on main. The black piers of a tower
      are no black pixels of a shop: more than 2 % of them are compared with main.
s4    shopRoom over a texture of thin lines: the distance of every plane behind the glass, from how far its lines move
      when the eye moves 0.4 m. At least three planes apart (two on PHONE_LOW), each where shops.js says.
s5    a person runs and a car drives at one set of every kind in each city: neither gets into it.
s6    without the flags (?world=2): the same files are fetched as on main, byte for byte, and none of the shops.
cost  against main in turn in one browser, day and night, in the shopping streets with the most sets: draw calls,
      triangles, frame time (>= 9 rounds; main against itself gives 0.95-1.04, so the fullest street by day and by night
      and the median of all count, limit 1.05), texture layers, slices of the painting. PHONE_MED decides.
heap  js heap in each city and after leaving it, against main.
shots pictures into tools/world2/shops_compare/.
Usage: python3 tools/world2/shops_check.py [--only s2,s3] [--city bay] [--rounds 9] [--baseline] [PROFILE ...]
--baseline runs s2-s5 on main (they must fail there).
"""
import argparse
import base64
import hashlib
import http.server
import json
import re
import subprocess
import threading
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright
import bay_check as bc
import cbd_check as cc
import town_black_check as tb
import town_check as tc
from hw2_check import Quiet

BASE = 'e3eaacf04beabfd3662f02dc86002f8cba1343fc'     # main this branch was merged with
OUT = Path('tools/world2/shops_compare')
MIB = 2 ** 20


def old_files():
    """{path: BASE} for every js/world2 file of main that this branch changes."""
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', BASE, '--', 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    return {f: BASE for f in out}


def session(a, city, profile, old=False, viewport=(1266, 585), query=None, help=True):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query or f'?world=2&{city}=1', viewport=viewport, serve=old_files() if old else None)
    bc.preset(page, profile)
    page.evaluate(tb.SETUP)
    if help:
        page.evaluate((cc if city == 'cbd' else bc).HELP)
        page.evaluate(COMMON)
    return ctx, page, errors, cdp


COMMON = """(() => {
    const {world2: w, camera, PLAYER, renderer} = __VH, K = window.K = {bay: !!w.bay};
    // Every plain shop of the city: middle and both ends of its glass at the pavement, normal, direction, trade.
    K.shops = async () => {
        const S = await import('/js/world2/shops.js'), out = [];
        if (K.bay) { const {rim} = await import('/js/world2/bay/plan.js'); for (const b of w.bay.plan.buildings) if (b.part === 1) for (const s of b.shops) {
            if (s.corner || s.lobby) continue; const p = rim(b.hx, b.hz, 4).at((s.s0 + s.s1) / 2), c = Math.cos(b.ry), q = Math.sin(b.ry), n = [p[2] * c + p[3] * q, p[3] * c - p[2] * q];
            out.push({trade: S.TRADES[s.trade], variant: s.variant, x: b.x + p[0] * c + p[1] * q, z: b.z - p[0] * q + p[1] * c, y: 4.76, n, half: (s.s1 - s.s0) / 2 - 0.3, y0: 0.3, y1: Math.min(5.2, b.podiumH) * 0.75, of: b.id}); } }
        else for (const b of w.cbd.plan.buildings) for (const r of b.tiers[0].runs) if (!r.hidden && !r.quiet) for (const s of r.shops || []) { const t = r.pier + (s.from + s.n / 2) * 3.6; out.push({trade: S.TRADES[s.trade], variant: s.variant, x: r.a[0] + r.u[0] * t, z: r.a[1] + r.u[1] * t, y: w.cbd.base + (b.lift || 0), n: r.n, half: s.n * 1.8 - 0.3, y0: 0.5, y1: 3.3, of: b.id}); }
        return out;
    };
    K.eye = (s, d, side = 0.2) => { const u = [s.n[1], -s.n[0]]; return [s.x + s.n[0] * d + u[0] * d * side, s.y + 1.65, s.z + s.n[1] * d + u[1] * d * side, s.x, s.y + 1.75, s.z]; };
    // Nothing between the eye and the glass, and room for the eye.
    K.clear = (s, d, side = 0.2) => { const boxes = K.bay ? w.bay.spots : w.cbd.spots, e = K.eye(s, d, side), hit = (x, y, z) => boxes.some(g => { if (Math.hypot(g.x - x, g.z - z) > g.r + 0.5) return false; const a = g.items, o = K.bay ? 0 : w.cbd.base; for (let i = 0; i < a.length; i += 7) { if (Math.abs(a[i + 1] + o - y) > a[i + 4] + 0.2) continue; const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), q = Math.sin(a[i + 6]); if (Math.abs(dx * c - dz * q) < a[i + 3] + 0.3 && Math.abs(dx * q + dz * c) < a[i + 5] + 0.3) return true; } return false; });
        for (let t = 0, step = 0.3 / d; t < 1 - 0.6 / d; t += step) for (const k of [0, -0.5, 0.5, -1, 1]) if (hit(e[0] + (e[3] + s.n[1] * s.half * k - e[0]) * t, s.y + 1.4, e[2] + (e[5] - s.n[0] * s.half * k - e[2]) * t)) return false; return true; };
    K.put = v => { PLAYER.group.visible = false; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
    // Which pixels show the glass: [x0, x1, y0, y1, inside(x, y)] in the rows of readPixels.
    K.mask = s => { const V = camera.position.clone(), W = renderer.domElement.width, H = renderer.domElement.height, u = [s.n[1], -s.n[0]], P = [[-1, s.y0], [1, s.y0], [1, s.y1], [-1, s.y1]].map(([k, y]) => { V.set(s.x + u[0] * k * s.half, s.y + y, s.z + u[1] * k * s.half).project(camera); return [(V.x + 1) / 2 * W, (V.y + 1) / 2 * H, V.z]; }), list = [];
        const x0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[0])))), x1 = Math.min(W, Math.ceil(Math.max(...P.map(p => p[0])))), y0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[1])))), y1 = Math.min(H, Math.ceil(Math.max(...P.map(p => p[1]))));
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let c = false; for (let i = 0, j = 3; i < 4; j = i++) if ((P[i][1] > y + 0.5) !== (P[j][1] > y + 0.5) && x + 0.5 < (P[j][0] - P[i][0]) * (y + 0.5 - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; if (c) list.push((y * W + x) * 4); }
        return list; };
    K.luma = (p, i) => (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) / 255;
})()"""

# ---- the room alone, without a city.
SHEET = """async o => {
    const T = await import('three'), S = await import('/js/world2/shops.js'), size = o.size || 256, W = o.w || 360, H = o.h || 220, low = !!o.low;
    const data = new Uint8Array(size * size * 4 * 2); for (const _ of S.paintShops(data, size, 0));
    if (o.lines) {       // red: one line in each tile of a back wall; green: of what stands in the room; blue: of the window display
        for (let l = 0; l < 2; l++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (l * size * size + y * size + x) * 4, w = size / 4, on = Math.abs(x % w + 0.5 - w / 2) < w / 32, c = l ? y < size / 2 ? 1 : 2 : 0; data[i] = data[i + 1] = data[i + 2] = 0; if (on) data[i + c] = 255; data[i + 3] = l ? on ? 255 : 0 : 128; }
    }
    const tex = new T.DataArrayTexture(data, size, size, 2); tex.colorSpace = T.SRGBColorSpace; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    const c = document.createElement('canvas'), wide = o.wide || 7.2; c.width = W * 4; c.height = H * 4;
    const R = new T.WebGLRenderer({canvas: c, preserveDrawingBuffer: true, antialias: false}); R.autoClear = false; R.setSize(W * 4, H * 4, false); R.setScissorTest(true);
    const mat = new T.ShaderMaterial({glslVersion: T.GLSL3, uniforms: {uLayers: {value: tex}, uShop: S.shopUniform(), uPixel: {value: 2 * Math.tan(25 * Math.PI / 180) / H}, uNight: {value: o.night}, trade: {value: 0}, variant: {value: o.variant || 0}, wide: {value: wide}},
        vertexShader: 'out vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
        fragmentShader: 'precision highp float; precision highp sampler2DArray; uniform sampler2DArray uLayers; uniform float uNight, trade, variant, wide; in vec3 vP; layout(location=0) out vec4 o;' + S.shopGlsl({layer: 0, low}) + 'void main() { vec3 V = cameraPosition - vP; float dist = length( V ); V /= dist; float px = uPixel * dist; vec3 c = shopRoom( vec2( vP.x + wide * 0.5, vP.y ), vec2( wide, 3.4 ), trade, variant, vec3( - V.x, - V.y, V.z ), px, dist, vec3( ( 1.0 - uNight ) * 1.2 ) ); o = vec4( pow( c, vec3( 1.0 / 2.2 ) ), 1.0 ); }'});
    const g = new T.PlaneGeometry(wide, 3.4); g.translate(0, 1.7, 0);
    const scene = new T.Scene(); scene.add(new T.Mesh(g, mat)); scene.background = new T.Color(0x556070);
    const cam = new T.PerspectiveCamera(50, W / H, 0.1, 200), eyes = o.eyes || [o.eye || [1.2, 1.65, 5.2]], shots = [], gl = R.getContext(); let url = null, err = 0;
    for (const e of eyes) {
        cam.position.set(...e); if (o.lines) cam.rotation.set(0, 0, 0); else cam.lookAt(...(o.at || [0, 1.6, 0]));
        for (let i = 0; i < 16; i++) { const x = (i % 4) * W, y = (3 - (i >> 2)) * H; R.setViewport(x, y, W, H); R.setScissor(x, y, W, H); mat.uniforms.trade.value = i; R.render(scene, cam); }
        const px = new Uint8Array(W * H * 256); gl.readPixels(0, 0, W * 4, H * 4, gl.RGBA, gl.UNSIGNED_BYTE, px); shots.push(px); err ||= gl.getError(); url ||= c.toDataURL('image/png');
    }
    const at = (px, i, x, y) => ((3 - (i >> 2)) * H + y) * W * 16 + ((i % 4) * W + x) * 4, out = {err, url, trades: S.TRADES};
    if (!o.lines) {
        // 45 x 27 cells of each picture: things of 20 cm, as one sees them from across the street.
        const small = S.TRADES.map((_, i) => { const a = new Float32Array(45 * 27 * 3), n = W * H / 1215; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (Math.floor(y * 27 / H) * 45 + Math.floor(x * 45 / W)) * 3, q = at(null, i, x, y); for (let c = 0; c < 3; c++) a[k + c] += shots[0][q + c] / 255 / n; } return a; });
        out.small = small.map(a => Array.from(a)); out.bright = shots[0].reduce((m, v, i) => i % 4 !== 3 && v > m ? v : m, 0) / 255;
    } else {
        // Where on the pane (metres) the lines of one colour are, in the rows where only their plane can be: the nearest line in both pictures.
        const E = eyes[0][2], m = 2 * E * Math.tan(25 * Math.PI / 180) / H, F = S.shopForm;
        out.planes = S.TRADES.map((name, i) => [[0, S.DEPTH, 2.15, 2.85], [1, F(i), 0.15, 0.7], [2, S.SHOWN, 0.15, 0.7]].map(([c, z, lo, hi]) => {
            if (low && c === 2) return null;
            const find = (px, ex) => { const col = new Float32Array(W); for (let y = 0; y < H; y++) { const p = eyes[0][1] + (y + 0.5 - H / 2) * m, up = eyes[0][1] + (p - eyes[0][1]) * (E + z) / E; if (up < lo || up > hi) continue; for (let x = 0; x < W; x++) { const q = at(px, i, x, y), v = px[q + c], o = Math.max(px[q + (c + 1) % 3], px[q + (c + 2) % 3]); if (v > 40 && v > 2.2 * o) col[x] += v; } }
                const L = []; for (let x = 0; x < W; x++) if (col[x]) { let s = 0, t = 0; while (x < W && col[x]) { s += col[x]; t += col[x] * (x + 0.5); x++; } L.push([(t / s - W / 2) * m + ex, s]); } const top = Math.max(0, ...L.map(l => l[1])); return L.filter(l => l[1] > top * 0.5).map(l => l[0]); };
            const A = find(shots[0], eyes[0][0]), B = find(shots[1], eyes[1][0]), move = eyes[1][0] - eyes[0][0], got = A.map(a => { const b = B.reduce((o, v) => Math.abs(v - a) < Math.abs(o - a) ? v : o, 99); return (b - a) / move; }).filter(s => s > 0.01 && s < 0.9).sort((a, b) => a - b); if (!got.length) return [z, null];
            const s = got[got.length >> 1]; return [z, +(E * s / (1 - s)).toFixed(2)]; }));
    }
    R.dispose(); return out;
}"""


def plain_page(a):
    """A page with the import map of the game and nothing else."""
    im = re.search(r'<script type="importmap">.*?</script>', Path('index.html').read_text(), re.S).group(0)
    ctx = a.browser.new_context()
    page = ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
    page.route('**/blank.html', lambda r: r.fulfill(content_type='text/html', body=im))
    if a.baseline:
        page.route('**/js/world2/shops.js*', lambda r: r.fulfill(status=404))
    page.goto(a.url.replace('index.html', 'blank.html'))
    return ctx, page, errors


def save(name, url):
    OUT.mkdir(exist_ok=True)
    from io import BytesIO
    from PIL import Image
    Image.open(BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB').save(OUT / f'{name}.jpg', quality=86)


def s2(a, profile):
    ctx, page, errors = plain_page(a)
    out, ok = {}, True
    for name, night in (('day', 0), ('night', 1)):
        S = [page.evaluate(SHEET, dict(night=night, variant=v, low=profile == 'PHONE_LOW')) for v in ((0,) if profile == 'PHONE_LOW' else (0, 1, 2))]
        dist = lambda p, q: (sum((x - y) ** 2 for x, y in zip(p, q)) / len(p)) ** 0.5
        T, R = S[0]['trades'], S[0]['small']
        pairs = sorted((round(dist(R[i], R[j]), 3), T[i], T[j]) for i in range(16) for j in range(i))
        same = sorted((round(dist(R[i], S[-1]['small'][i]), 3), T[i]) for i in range(16))
        out[name] = dict(nearest=pairs[:4], median=pairs[len(pairs) // 2][0], variations=same[:2] + same[-1:], brightest=round(S[0]['bright'], 3))
        ok &= pairs[0][0] >= (0.05 if profile == 'PHONE_LOW' else 0.07) and not any(s['err'] for s in S)
        if a.save:
            for v, s in enumerate(S[::2] if len(S) > 1 else S):
                save(f'sheet-{name}' + ('-variation' if v else ''), s['url'])
    ctx.close()
    return ok and not errors, dict(**out, errors=errors[:3])


def s4(a, profile):
    ctx, page, errors = plain_page(a)
    low = profile == 'PHONE_LOW'
    r = page.evaluate(SHEET, dict(night=1, lines=True, low=low, w=480, h=300, wide=12, eyes=[[0.3, 1.6, 4], [0.7, 1.6, 4]]))
    ctx.close()
    bad, rows = [], {}
    for t, planes in zip(r['trades'], r['planes']):
        got = [p for p in planes if p and p[1] is not None and abs(p[1] - p[0]) <= 0.12 * p[0] + 0.08]
        rows[t] = [p and p[1] for p in planes]
        if len(got) < (2 if low else 3):
            bad.append([t, planes])
    return not bad and not errors and not r['err'], dict(metresBehindGlass=rows, bad=bad[:4], errors=errors[:3])


# One shop of every trade, the nearest to the middle of the city that can be seen freely from 8 m, spread over the variations.
PICK = """async n => { const L = (await K.shops()).filter(s => s.half < 9), o = K.bay ? [905, 2090] : [-180, -240], d = s => Math.hypot(s.x - o[0], s.z - o[1]), out = []; L.sort((a, b) => d(a) - d(b));
    for (let v = 0; v < 3 && out.length < n; v++) for (const t of [...new Set(L.map(s => s.trade))]) { if (out.length >= n) break; const s = L.find(s => s.trade === t && s.variant === v && !out.includes(s) && K.clear(s, 8)); if (s) out.push(s); } return out; }"""

BURNT = """async ([shops, hours, dist]) => { const out = [];
    for (const s of shops) { const v = K.eye(s, dist); for (const h of hours) { C.hour(h); await C.view(v); C.hour(h); K.put(v); S.bad = 0; S.draw(); const black = S.black(), M = K.mask(s); let hot = 0, sum = 0, dead = 0; for (const i of M) { const l = K.luma(S.px, i); sum += l; if (l > 0.97) hot++; if (S.px[i] + S.px[i + 1] + S.px[i + 2] < 3) dead++; }
        // The pavement 1.5 m in front of the glass.
        const V = __VH.camera.position.clone(), W = __VH.renderer.domElement.width, H = __VH.renderer.domElement.height; let road = 0, n = 0; for (let k = -1; k <= 1; k += 0.1) { V.set(s.x + s.n[0] * 2.2 + s.n[1] * k * s.half, s.y, s.z + s.n[1] * 2.2 - s.n[0] * k * s.half).project(__VH.camera); const x = Math.floor((V.x + 1) / 2 * W), y = Math.floor((V.y + 1) / 2 * H); if (x >= 0 && y >= 0 && x < W && y < H) { road += K.luma(S.px, (y * W + x) * 4); n++; } }
        out.push({trade: s.trade, of: s.of, h, hot: +(hot / M.length).toFixed(4), mean: +(sum / M.length).toFixed(3), pavement: +(road / Math.max(1, n)).toFixed(3), dead: +(dead / M.length).toFixed(4), bad: S.bad, black: +black.toFixed(3), px: M.length}); } }
    return out; }"""

# Five pictures, each 0.3 pixels further along the pavement. A pixel that jumps and jumps back flickers.
SEEN = """async ([from, dists]) => { const every = (await K.shops()).filter(s => s.half < 9), out = {};
    // Six shops that can be seen freely from there, of six trades.
    for (const d of dists) { const shops = out[d] = []; for (let i = from; i < every.length + from && shops.length < 6; i++) { const s = every[i % every.length]; if (!shops.some(o => o.trade === s.trade) && K.clear(s, d, 0.9)) shops.push(s); } }
    return out; }"""
FLICKER = """async ([seen, hour]) => { const out = {}, H = __VH.renderer.domElement.height, px = 2 * Math.tan(__VH.camera.fov * Math.PI / 360) / H; C.hour(hour);
    for (const [d, shops] of Object.entries(seen)) { let jump = 0, all = 0;
        for (const s of shops) { const v = K.eye(s, d, 0.9); await C.view(v); C.hour(hour); const F = [], u = [s.n[1], -s.n[0]]; let M = null;
        for (let k = 0; k < 5; k++) { const o = k * 0.3 * px * d * 1.35, e = [v[0] + u[0] * o, v[1], v[2] + u[1] * o, v[3] + u[0] * o, v[4], v[5] + u[1] * o]; K.put(e); if (!k) M = K.mask(s); S.draw(); S.black(); F.push(Float32Array.from(M, i => K.luma(S.px, i))); }
        for (let i = 0; i < M.length; i++) { all++; for (let k = 1; k < 4; k++) { const a = F[k][i] - F[k - 1][i], b = F[k][i] - F[k + 1][i]; if (a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 0.06) { jump++; break; } } } }
        out[d] = +(jump / Math.max(1, all)).toFixed(4); }
    return out; }"""


def s3(a, profile):
    out, ok = {}, True
    for city in a.cities:
        ctx, page, errors, _ = session(a, city, profile)
        page.evaluate('C.enter()')
        shops = page.evaluate(PICK, 16)
        seen = page.evaluate(SEEN, [97, [0.5, 2, 6, 15, 30, 60]])
        pages = [('main', *session(a, city, profile, old=True)[:3])] if a.baseline else [('new', ctx, page, errors), ('main', *session(a, city, profile, old=True)[:3])]
        r = out[city] = dict(shops=len(shops))
        for side, c, p, e in pages:
            if side == 'main':
                p.evaluate('C.enter()')
            rows = p.evaluate(BURNT, [shops, [12, 21], 8]) if side == 'new' or a.baseline else []
            d = r[side] = dict(flicker=p.evaluate(FLICKER, [seen, 21]), errors=e[:3])
            if rows:
                d.update(hottest=sorted(([q['hot'], q['trade'], q['h']] for q in rows), reverse=True)[:3], darkByDay=round(sum(q['mean'] < q['pavement'] for q in rows if q['h'] == 12) / (len(rows) / 2), 2),
                         meanDay=round(sum(q['mean'] for q in rows if q['h'] == 12) / len(rows) * 2, 3), meanNight=round(sum(q['mean'] for q in rows if q['h'] == 21) / len(rows) * 2, 3), dead=max(q['dead'] for q in rows), bad=sum(q['bad'] for q in rows), black=max(q['black'] for q in rows), leastPixels=min(q['px'] for q in rows))
                ok &= len(shops) == 16 and max(q['hot'] for q in rows) <= 0.02 and d['darkByDay'] == 1 and not d['bad'] and d['black'] < 0.25 and not e
                dark = [q for q in rows if q['dead'] > 0.02]
            if side == 'main' and not a.baseline and dark:
                was = {(q['trade'], q['of'], q['h']): q['dead'] for q in p.evaluate(BURNT, [[s for s in shops if any((q['trade'], q['of']) == (s['trade'], s['of']) for q in dark)], sorted({q['h'] for q in dark}), 8])}
                r['deadMoreThanMain'] = round(max(q['dead'] - was[q['trade'], q['of'], q['h']] for q in dark), 4)
                ok &= r['deadMoreThanMain'] <= 0.02
            c.close()
        if not a.baseline:
            r['flickerOk'] = all(r['new']['flicker'][k] <= r['main']['flicker'][k] + 0.02 for k in r['new']['flicker'])
            ok &= r['flickerOk']
        else:
            ctx.close()
    return ok, out


# At one set of every kind: a run from the walking strip (or the street) at it, and a car at 12 m/s.
SOLID = """async () => { const M = await import('/js/world2/shops.js'), {world2: w, PLAYER, INPUT, CAM} = __VH, P = PLAYER.body.position, out = {foot: 0, car: 0, kinds: [], entered: [], notReached: []}, D = K.bay ? w.bay.plan.props.set.map(e => [e[0], e[1], e[2], e[3]]) : (d => Array.from({length: d.length / 5}, (_, i) => [d[i * 5], d[i * 5 + 2], d[i * 5 + 3], d[i * 5 + 4]]))(w.cbd.plan.props.set.data);
    const floor = (x, z) => w.deckHeightAt(x, z, 12) ?? w.heightAt(x, z);
    for (let k = 0; k < M.SET_KINDS.length; k++) { const s = D.filter(e => e[3] === k)[1] || D.find(e => e[3] === k); if (!s) continue; const kind = M.SET_KINDS[k], [x, z, ry] = s, c = Math.cos(ry), q = Math.sin(ry), at = (u, v) => [x + u * c + v * q, z - u * q + v * c]; out.kinds.push(kind);
        const deep = (px, pz, m) => { const dx = px - x, dz = pz - z, u = dx * c - dz * q, v = dx * q + dz * c; return M.SET_SOLID[kind].some(([a, b, hu, hv]) => Math.abs(u - a) < hu - m && Math.abs(v - b) < hv - m); }, front = M.SET[kind].wall ? 1 : -1;
        for (const u of M.SET_SOLID[kind].map(b => b[0])) { const [px, pz] = at(u, front * 1.75), [tx, tz] = at(u, 0), yaw = Math.atan2(tx - px, tz - pz); H.foot(px, pz, yaw); P.y = floor(px, pz) + 1.22; w.prime(px, pz); out.foot++; let near = 9; for (let i = 0; i < 90; i++) { H.step(); near = Math.min(near, Math.hypot(P.x - tx, P.z - tz)); if (deep(P.x, P.z, 0.02) && P.y - 1.22 < floor(px, pz) + 0.4) { out.entered.push([kind, 'foot']); break; } } if (near > 1.1) out.notReached.push([kind, +near.toFixed(2)]); }
        INPUT.joyActive = false; INPUT.joyY = 0;
        for (const v of [12]) { const f = 1, [sx, sz] = at(0, f * 6.5), yaw = Math.atan2(x - sx, z - sz), b = H.b; H.place(sx, sz, yaw, v); b.position.y = floor(sx, sz) + 0.9; w.prime(sx, sz); out.car++; for (let i = 0; i < 70; i++) { INPUT.forward = true; H.step(); if (deep(b.position.x, b.position.z, 0.1)) { out.entered.push([kind, 'car']); break; } } INPUT.forward = false; }
    }
    return out; }"""


def s5(a, profile):
    out, ok = {}, True
    for city in a.cities:
        ctx, page, errors, _ = session(a, city, profile, old=a.baseline, viewport=(320, 148))
        page.evaluate('C.enter()')
        r = out[city] = page.evaluate(SOLID)
        r['errors'] = errors[:3]
        ctx.close()
        ok &= len(r['kinds']) >= 8 and not r['entered'] and not r['notReached'] and not errors
    return ok, out


def s6(a, profile):
    got = {}
    for side in ('new', 'main'):
        seen = {}
        ctx = a.browser.new_context(viewport=dict(width=640, height=296), service_workers='block', user_agent='Android Mobile')
        page = ctx.new_page()
        page.on('response', lambda r: seen.__setitem__(re.sub(r'^https?://[^/]+/', '', r.url).split('?')[0], r) if '/js/' in r.url or r.url.endswith('.html') else None)
        for path, sha in (old_files() if side == 'main' else {}).items():
            body = subprocess.check_output(['git', 'show', sha + ':' + path])
            ctx.route('**/' + path + '*', lambda route, request=None, *, b=body: route.fulfill(body=b, content_type='text/javascript'))
        page.goto(a.url + '?world=2', wait_until='networkidle')
        got[side] = {k: hashlib.sha256(r.body()).hexdigest()[:12] for k, r in seen.items()}
        ctx.close()
    n, m = got['new'], got['main']
    differ = sorted(k for k in set(n) | set(m) if n.get(k) != m.get(k))
    # The files of this branch against main itself, not only against the routed copies.
    changed = [f for f in old_files() if f in n]
    return not differ and not changed and len(n) > 15 and 'js/world2/index.js' in n and not any('shops' in k or '/cbd/' in k or '/bay/' in k for k in n), dict(files=len(n), differ=differ[:6], changedAndLoaded=changed)


# The places with the most sets, and the middle of a shopping street.
STREETS = """async () => { const M = await import('/js/world2/shops.js'), w = __VH.world2, D = K.bay ? w.bay.plan.props.set.map(e => [e[0], e[1], e[2]]) : (d => Array.from({length: d.length / 5}, (_, i) => [d[i * 5], d[i * 5 + 2], d[i * 5 + 3]]))(w.cbd.plan.props.set.data), y = K.bay ? 4.76 : w.cbd.base, out = [];
    const rank = D.map(s => [D.filter(e => Math.hypot(e[0] - s[0], e[1] - s[1]) < 45).length, s]).sort((a, b) => b[0] - a[0]);
    for (const [n, s] of rank) { if (out.some(o => Math.hypot(o.v[0] - s[0], o.v[2] - s[1]) < 60)) continue; const f = [Math.sin(s[2]), Math.cos(s[2])], u = [f[1], -f[0]]; let best = null; for (const k of [1, -1]) { const o = K.bay ? 5 : 9, e = [s[0] + f[0] * o - u[0] * k * 14, s[1] + f[1] * o - u[1] * k * 14]; if (C.solid(e[0], y + 1.7, e[1], 0)) continue; const c = D.filter(q => { const dx = q[0] - e[0], dz = q[1] - e[1]; return Math.hypot(dx, dz) < 50 && (dx * (u[0] * k - f[0] * 0.5) + dz * (u[1] * k - f[1] * 0.5)) / Math.hypot(dx, dz) > 0.8; }).length; if (!best || c > best.sets) best = {sets: c, v: [e[0], y + 1.75, e[1], s[0] + u[0] * k * 2, y + 2.4, s[1] + u[1] * k * 2].map(q => +q.toFixed(2))}; } if (best) out.push(best); if (out.length >= 6) break; }
    return out.sort((a, b) => b.sets - a.sets); }"""

TIME = """async ([v, h, n]) => { const {renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), ms = []; S.scan = false; C.hour(h); await C.view(v); C.hour(h); K.put(v); S.draw(); S.draw();
    for (let i = 0; i < n; i++) { const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); } return ms.sort((a, b) => a - b)[n >> 1]; }"""
COUNT = """async v => { C.hour(21); await C.view(v); K.put(v); S.draw(); return C.count(); }"""
LAYERS = """() => { let t = null; __VH.scene.traverse(o => { const m = o.material; for (const q of Array.isArray(m) ? m : [m]) { const u = q?.uniforms?.uLayers; if (u && /cbd|bay/.test(q.name)) t = u.value; } }); return [t.image.width, t.image.height, t.image.depth]; }"""
PAINT = """async size => { const M = await import('/js/world2/shops.js'), least = []; for (let r = 0; r < 5; r++) { const data = new Uint8Array(size * size * 8), it = M.paintShops(data, size, 0); for (let i = 0; ; i++) { const t = performance.now(), e = it.next(), ms = performance.now() - t; least[i] = Math.min(least[i] ?? 99, ms); if (e.done) break; } } return {steps: least.length, longest: +Math.max(...least).toFixed(2), all: +least.reduce((a, b) => a + b, 0).toFixed(1)}; }"""


def cost(a, profile):
    out, ok = {}, True
    for city in a.cities:
        P = {side: session(a, city, profile, old=side == 'main', viewport=(844, 390)) for side in ('new', 'main')}
        for p in P.values():
            p[1].evaluate('C.enter()')
        streets = P['new'][1].evaluate(STREETS)
        views = [s['v'] for s in streets] + (cc.VIEWS + cc.CITY_VIEWS if city == 'cbd' else bc.VIEWS)
        counts = {k: [p[1].evaluate(COUNT, v) for v in views] for k, p in P.items()}
        calls = [n[0] - m[0] for n, m in zip(counts['new'], counts['main'])]
        tris = [n[1] - m[1] for n, m in zip(counts['new'], counts['main'])]
        rows, timed = {}, [(s['v'], h) for s in streets[:a.views] for h in (12, 21)]
        for r in range(a.rounds):
            for v in range(len(timed)):
                for side in (('new', 'main') if (r + v) % 2 else ('main', 'new')):
                    rows.setdefault((v, side), []).append(P[side][1].evaluate(TIME, [*timed[v], 5]))
        ms = [[round(median(rows[v, s]), 1) for s in ('main', 'new')] for v in range(len(timed))]
        ratio = [round(median(n / m for n, m in zip(rows[v, 'new'], rows[v, 'main'])), 3) for v in range(len(timed))]
        tex = {k: p[1].evaluate(LAYERS) for k, p in P.items()}
        more = tex['new'][2] - tex['main'][2]
        paint = P['new'][1].evaluate(PAINT, tex['new'][0])
        errors = [e for p in P.values() for e in p[2]]
        for p in P.values():
            p[0].close()
        out[city] = dict(sets=[s['sets'] for s in streets], moreCalls=max(calls), callsInStreets=calls[:len(streets)], moreTriangles=max(tris), trianglesInStreets=tris[:len(streets)], mostCalls=max(n[0] for n in counts['new']), mostTriangles=max(n[1] for n in counts['new']),
                         layers=[tex['main'], tex['new']], moreMiB=round(more * tex['new'][0] * tex['new'][1] * 4 * 4 / 3 / MIB, 2), msMainNew=ms, ratio=ratio, worst=max(ratio), overall=round(median(ratio), 3), paint=paint, errors=errors[:3])
        ok &= max(calls) <= 3 and max(tris) <= 15000 and more <= 2 and (a.rounds < 9 or max(ratio[:2] + [median(ratio)]) <= 1.05) and paint['longest'] <= 4 and not errors
    return ok, out


def heap(a, profile):
    out, ok = {}, True
    for city in a.cities:
        stop = [bc.BAY if city == 'bay' else bc.CITY]
        got = {}
        for side in ('main', 'new'):
            ctx, page, errors, cdp = session(a, city, profile, old=side == 'main', viewport=(320, 148), help=False)
            for _ in range(3):
                page.evaluate(bc.TRIP, stop + [bc.FAR])
            rows = []
            for _ in range(3):
                page.evaluate(bc.TRIP, stop)
                inside = bc.settled(page, cdp)
                far = page.evaluate(bc.TRIP, [bc.FAR])[0]
                rows.append((inside / MIB, bc.settled(page, cdp) / MIB, far['bodies'], far['geometries'], far['textures']))
            got[side] = [round(median(r[i] for r in rows), 2) for i in range(5)]
            ctx.close()
        out[city] = dict(insideMiB=[got['main'][0], got['new'][0]], awayMiB=[got['main'][1], got['new'][1]], moreInside=round(got['new'][0] - got['main'][0], 2), moreAway=round(got['new'][1] - got['main'][1], 2), leftBehind=[got['main'][2:], got['new'][2:]])
        ok &= out[city]['moreInside'] <= 1.5 and out[city]['moreAway'] <= 0.25 + 1.5 and got['main'][2:] == got['new'][2:]
    return ok, out


SNAP = """async ([v, h]) => { C.hour(h); await C.view(v); C.hour(h); K.put(v); __VH.world2.update(v[0], v[2], 0); K.put(v); S.bad = 0; S.draw(); return [__VH.renderer.domElement.toDataURL('image/png'), S.bad]; }"""


def shots(a, profile):
    bad = {}
    a.save = True
    s2(a, profile)
    for city in a.cities:
        P = {side: session(a, city, profile, old=side == 'before', viewport=(1200, 585)) for side in ('after', 'before')}
        for p in P.values():
            p[1].evaluate('C.enter()')
        street = P['after'][1].evaluate(STREETS)[2]['v']
        ref = [1022.9, 6.5, 2174.2, 1022.3, 7.2, 2184.7] if city == 'bay' else [-60, 4.2, -47.5, -62, 6.4, -28]
        for name, (v, h) in dict(reference=(ref, 18.6 if city == 'bay' else 17.6), day=(ref, 12), street=(street, 21)).items():
            for side, p in P.items():
                url, n = p[1].evaluate(SNAP, [v, h])
                bad[f'{city} {name} {side}'] = n
                save(f'{city}-{name}-{side}', url)
        for p in P.values():
            p[0].close()
    return not any(bad.values()), dict(pictures=len(list(OUT.glob('*.jpg'))), bad=bad)


GATES = dict(s2=s2, s3=s3, s4=s4, s5=s5, s6=s6, cost=cost, heap=heap, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default='s2,s3,s4,s5,s6,cost,heap')
    p.add_argument('--city', default='cbd,bay')
    p.add_argument('--rounds', type=int, default=9)
    p.add_argument('--views', type=int, default=2)
    p.add_argument('--baseline', action='store_true')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    a.cities, a.save, ok = a.city.split(','), False, True
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        a.url = f'http://127.0.0.1:{server.server_port}/index.html'
        a.browser = tc.launch(pw)
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, detail = GATES[name](a, profile)
                except Exception as e:
                    good, detail = False, dict(error=str(e)[:400])
                ok &= tc.gate(name.upper(), bool(good), dict(profile=profile, **detail))
        a.browser.close()
    raise SystemExit(0 if ok else 1)


if __name__ == '__main__':
    main()
