"""T-032 TB2 town black-frame gates. Run at the repository root with Playwright 1.55.0.

The earlier town checks call renderer.render directly and so never ran the bloom chain of PHONE_MED;
these run the game's own EffectComposer.

BK2 every shed (Capeside) and hangar (Airport Town) from both ends, centred and at the left edge:
    no non-finite pixel in the HDR buffer, < 25 % of the canvas black (the reported frames are
    25-100 %; a camera pressed under dark eaves reaches 20 % with no bad pixel).
BK3 a 60 s drive around Capeside at 20-45 m/s through the real animate() with the camera swinging:
    no non-finite or black frame, no GL error, no empty frame; reports ms, calls, programs.
BK4 bounds of every instanced mesh contain its instances; programs/textures before and after the
    town shows; (BK3) Capeside is not added or removed again after `ready`.
BK5 ?diag=1 works and is absent without the flag; ?townfx bits 64-1024 do what they say.
BK6 frame cost paired with the base (<= +5 %), and townfx 35 against 3 (report only).
Usage: python3 tools/world2/town_black_check.py [--only bk2,bk3] [--town-js SHA] [--base SHA] [--shots DIR] [PROFILE ...]
--town-js SHA runs the gates on that commit's town.js (the baseline must fail BK2 and BK3).
"""
import argparse
import base64
import http.server
import json
import statistics
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
import town_check as tc
from hw2_check import Quiet

BASE = 'e18540e'   # main when TB2 started
# Keep a handle on animate(): hw2_check's INIT holds the loop after the first frame.
tc.INIT = tc.INIT.replace('if (window.firstFrame) return 0;', 'window.__animate = cb; if (window.firstFrame) return 0;')
assert '__animate' in tc.INIT

# Take the game's composer from its first render; count bad pixels per frame.
SETUP = """async () => {
    const {EffectComposer} = await import('three/addons/postprocessing/EffectComposer.js');
    const {renderer, scene, STATE} = __VH, gl = renderer.getContext(), P = EffectComposer.prototype, render = P.render;
    const S = window.S = {now: performance.now() + 1000, bad: 0, composer: null};
    P.render = function (...a) { S.composer = this; return render.apply(this, a); };
    S.tick = ms => __animate(S.now += ms);
    S.tick(1000);
    P.render = render;
    const bloom = S.composer && S.composer.passes.find(p => p.highPassUniforms);
    S.scan = true;
    if (bloom) {
        const run = bloom.render;
        bloom.render = function (r, write, read, ...rest) {
            if (S.scan) {
                const W = read.width, H = read.height;
                if (!S.half || S.half.length !== W * H * 4) S.half = new Uint16Array(W * H * 4);
                r.readRenderTargetPixels(read, 0, 0, W, H, S.half);
                S.bad = 0;
                for (let i = 0; i < S.half.length; i += 4)
                    if ((S.half[i] & 0x7c00) === 0x7c00 || (S.half[i + 1] & 0x7c00) === 0x7c00 || (S.half[i + 2] & 0x7c00) === 0x7c00) S.bad++;
            }
            return run.call(this, r, write, read, ...rest);
        };
    }
    S.black = () => {
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        if (!S.px || S.px.length !== W * H * 4) S.px = new Uint8Array(W * H * 4);
        renderer.setRenderTarget(null);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, S.px);
        let n = 0;
        for (let i = 0; i < S.px.length; i += 4) if (S.px[i] + S.px[i + 1] + S.px[i + 2] < 8) n++;
        return n / (W * H);
    };
    S.draw = () => STATE.usePostFX ? S.composer.render(1 / 30) : renderer.render(scene, __VH.camera);
    S.info = () => ({programs: renderer.info.programs.length, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries});
    return {postFX: STATE.usePostFX, bloom: !!bloom && bloom.enabled};
}"""

# side: which end (local x) of the building faces the camera; aim 0 centre, 1 building at the left edge.
SHOT = """([b, side, dist, aim, shot]) => {
    const {camera, renderer, world2: w} = __VH, [x, z, ry, width] = b;
    const ux = Math.cos(ry) * side, uz = -Math.sin(ry) * side, D = width / 2 + dist;
    const cx = x + ux * D, cz = z + uz * D;
    w.prime(cx, cz);
    camera.position.set(cx, w.heightAt(cx, cz) + 2.4, cz);
    camera.lookAt(x, w.heightAt(x, z) + 2.4, z);
    if (aim) camera.rotateY(-0.8 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
    camera.updateMatrixWorld(true);
    S.bad = 0; S.draw();
    return {bad: S.bad, black: +S.black().toFixed(3), png: shot ? renderer.domElement.toDataURL('image/png').split(',')[1] : null};
}"""

DRIVE = """([from, to, dtMs]) => {
    const {world2: w, STATE, CAM, renderer, scene} = __VH, plan = w.townOf('capeside').plan, [ux, uz] = plan.u, [ox, oz] = plan.origin;
    const gl = renderer.getContext(), local = ([x, z]) => [(x - ox) * ux + (z - oz) * uz, -(x - ox) * uz + (z - oz) * ux];
    const mid = s => local([(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]);
    const cross = plan.streets.filter(s => s.id.startsWith('cross')).map(s => mid(s)[0]).sort((a, b) => a - b);
    const g = mid(plan.streets.find(s => s.id === 'north'))[1], a0 = cross[0], a1 = cross.at(-1);
    const C = [[a0, g], [a1, g], [a1, 0], [a0, 0], [a0, -g], [a1, -g], [a1, 0], [a0, 0]].map(([a, b]) => [ox + a * ux - b * uz, oz + a * uz + b * ux]);
    const len = C.map((p, i) => Math.hypot(C[(i + 1) % 8][0] - p[0], C[(i + 1) % 8][1] - p[1])), total = len.reduce((s, l) => s + l);
    // Speed 20-45 m/s: distance is the integral of 32.5 + 12.5 sin(t / 4).
    const dist = t => 32.5 * t + 50 * (1 - Math.cos(t / 4));
    const at = d => { d %= total; let i = 0; while (d > len[i]) d -= len[i++]; const p = C[i], q = C[(i + 1) % 8], k = d / len[i];
        return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(q[0] - p[0], q[1] - p[1])]; };
    const names = () => new Map(scene.children.map(o => [o.uuid, o.name || o.type]));
    const out = {frames: 0, seconds: to - from, loopM: Math.round(total), maxMs: 0, ms: [], calls: [1e9, 0], programs: [1e9, 0], textures: [1e9, 0], empty: 0, glErrors: 0,
        nonFiniteFrames: 0, blackFrames: 0, worstBlack: 0, firstBlack: null, townChildren: [], added: {}, removed: {}};
    const s0 = at(dist(from));
    H.place(s0[0], s0[1], s0[2], 20);
    CAM.initialized = false;
    renderer.info.autoReset = false;
    while (gl.getError()) {}
    let prev = null;
    for (let t = from; t < to; t += dtMs / 1000) {
        const [x, z, yaw] = at(dist(t)), v = 32.5 + 12.5 * Math.sin(t / 4), b = H.b;
        b.position.set(x, w.heightAt(x, z) + 0.75, z); b.quaternion.setFromEuler(0, yaw, 0);
        b.velocity.set(v * Math.sin(yaw), 0, v * Math.cos(yaw)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true;
        CAM.yaw = yaw + 1.2 * Math.sin(t * 0.9); CAM.lastInput = STATE.time;
        renderer.info.reset(); S.bad = 0;
        const start = performance.now();
        S.tick(dtMs);
        const ms = performance.now() - start, i = renderer.info;
        out.frames++; out.ms.push(ms); out.maxMs = Math.max(out.maxMs, ms);
        for (const [k, n] of [['calls', i.render.calls], ['programs', i.programs.length], ['textures', i.memory.textures]]) out[k] = [Math.min(out[k][0], n), Math.max(out[k][1], n)];
        if (!i.render.calls || !i.render.triangles) out.empty++;
        if (gl.getError()) out.glErrors++;
        if (S.bad) out.nonFiniteFrames++;
        const black = S.black();
        out.worstBlack = Math.max(out.worstBlack, black);
        if (black >= 0.25) { out.blackFrames++; out.firstBlack ??= {t: +t.toFixed(2), black: +black.toFixed(3), badPixels: S.bad}; }
        const now = names();
        if (prev) {
            for (const [k, n] of now) if (!prev.has(k)) { out.added[n] = (out.added[n] || 0) + 1; if (n === 'W2 town capeside') out.townChildren.push('+' + n); }
            for (const [k, n] of prev) if (!now.has(k)) { out.removed[n] = (out.removed[n] || 0) + 1; if (n === 'W2 town capeside') out.townChildren.push('-' + n); }
        }
        prev = now;
    }
    renderer.info.autoReset = true;
    out.ms.sort((a, b) => a - b);
    out.p50 = +out.ms[out.ms.length >> 1].toFixed(1); out.p95 = +out.ms[Math.floor(out.ms.length * 0.95)].toFixed(1); out.maxMs = +out.maxMs.toFixed(1);
    out.worstBlack = +out.worstBlack.toFixed(3); out.resScale = STATE.resScale;
    delete out.ms;
    return out;
}"""

AUDIT = """() => {
    const {world2: w, scene, THREE: T} = __VH, t = w.townOf('capeside'), P = t.plan, rows = [];
    for (const m of t.group.children) {
        if (!m.isInstancedMesh) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); rows.push({name: m.name, culled: m.frustumCulled, center: m.geometry.boundingSphere.center.toArray().map(v => +v.toFixed(1)), radius: +m.geometry.boundingSphere.radius.toFixed(1)}); continue; }
        rows.push({name: m.name, culled: m.frustumCulled, count: m.count, center: m.boundingSphere.center.toArray().map(v => +v.toFixed(1)), radius: +m.boundingSphere.radius.toFixed(1), outside: 0});
    }
    // Every planned item lies inside the bounds of the mesh that draws it, so a visible instance
    // cannot be culled with its mesh.
    return import('/js/world2/town.js').then(({ARCH}) => {
        for (const it of [...P.buildings, ...P.props]) {
            const row = rows.find(r => r.name === 'W2 town ' + ARCH[it.arch].id), [x, y, z] = row.center;
            const h = it.h || 0, r = it.w ? Math.hypot(it.w, it.d) / 2 : 0, base = it.baseY ?? it.y;
            const far = Math.max(Math.hypot(it.x - x, base - y, it.z - z) , Math.hypot(it.x - x, base + h - y, it.z - z));
            if (far > row.radius + 1e-3) row.outside++;
        }
        return rows;
    });
}"""

COST = """async ([poses, n]) => {
    const {camera, renderer, world2: w} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = [];
    S.scan = false;
    for (const [x, z, lx, lz, dy] of poses) {
        w.prime(x, z);
        camera.position.set(x, w.heightAt(x, z) + dy, z); camera.lookAt(lx, w.heightAt(lx, lz) + 1.5, lz); camera.updateMatrixWorld(true);
        const ms = [];
        renderer.info.autoReset = false;
        for (let i = 0; i < n + 3; i++) {
            renderer.info.reset();
            const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (i >= 3) ms.push(performance.now() - t);
        }
        const i = renderer.info;
        out.push({ms, calls: i.render.calls, triangles: i.render.triangles, ...S.info()});
        renderer.info.autoReset = true;
    }
    return out;
}"""


def show(sha, path):
    return subprocess.check_output(['git', 'show', sha + ':' + path])


class Pages:
    """Opens pages; `town` / `index` serve that commit's file instead of the working tree's."""
    def __init__(self, browser, url):
        self.browser, self.url = browser, url

    def open(self, profile, query, viewport=(844, 390), town=None, index=None, setup=True, town_id='capeside'):
        new = self.browser.new_context

        def patched(**kw):
            ctx = new(**kw)
            for sha, path, kind in ((town, 'js/world2/town.js', 'text/javascript'), (index, 'js/world2/index.js', 'text/javascript')):
                if sha:
                    body = show(sha, path)
                    ctx.route('**/' + path + '*', lambda route, request=None, *, b=body, k=kind: route.fulfill(body=b, content_type=k))
            return ctx
        self.browser.new_context = patched
        try:
            ctx, page, errors, _ = tc.open_page(self.browser, self.url, profile, query=query, viewport=viewport)
        finally:
            self.browser.new_context = new
        if town_id:
            page.evaluate(tc.READY, town_id)
        if setup:
            page.evaluate(SETUP)
        return ctx, page, errors


def bk2(pages, profile, a):
    rows, errs = [], []
    for town, kind, dists in (('capeside', 'shed', (8, 25)), ('airport-town', 'hangar', (12, 40))):
        ctx, page, errors = pages.open(profile, '?world=2&town=' + town, town=a.town_js, town_id=town)
        items = page.evaluate("([id, kind]) => __VH.world2.townOf(id).plan.buildings.filter(b => b.kind === kind).map(b => [b.x, b.z, b.ry, b.w])", [town, kind])
        assert items, kind
        for i, b in enumerate(items):
            for side in (1, -1):
                for dist in dists:
                    for aim in (0, 1):
                        shot = a.shots and i == 0 and side == 1
                        r = page.evaluate(SHOT, [b, side, dist, aim, bool(shot)])
                        png = r.pop('png')
                        if png:
                            Path(a.shots, f'{profile}-BK2-{kind}-{dist}-{aim}{"-base" if a.town_js else ""}.png').write_bytes(base64.b64decode(png))
                        rows.append(dict(kind=kind, item=i, side=side, dist=dist, aim=aim, **r))
        errs += errors
        ctx.close()
    bad = [r for r in rows if r['bad'] or r['black'] >= 0.25]
    return tc.gate('BK2', not bad and not errs, dict(profile=profile, views=len(rows), nonFiniteViews=sum(r['bad'] > 0 for r in rows),
                   blackViews=sum(r['black'] >= 0.25 for r in rows), worstBlack=max(r['black'] for r in rows), sample=bad[:3], errors=errs[:3]))


def bk3(pages, profile, a):
    ctx, page, errors = pages.open(profile, '?world=2&town=capeside', viewport=(480, 222), town=a.town_js)
    lo, hi = map(float, a.span.split('-'))
    r = page.evaluate(DRIVE, [lo, hi, 1000 / 30 + 0.01])
    ctx.close()
    ok = not (r['nonFiniteFrames'] or r['blackFrames'] or r['empty'] or r['glErrors'] or r['townChildren'] or errors)
    return tc.gate('BK3', ok, dict(profile=profile, **r, errors=errors[:3]))


def bk4(pages, profile, a):
    ctx, page, errors = pages.open(profile, '?world=2', town=a.town_js, town_id=None)
    around = '''([x, z]) => { const {camera, world2: w} = __VH; camera.position.set(x, w.heightAt(x, z) + 3, z);
        for (let k = 0; k < 8; k++) { camera.rotation.set(0, k * Math.PI / 4, 0); camera.updateMatrixWorld(true); S.draw(); } return S.info(); }'''
    info = {}
    spawn = page.evaluate("__VH.world2.TOWNS.find(t => t.id === 'capeside').map.spawn")
    info['before'] = page.evaluate(around, spawn)   # same views, terrain only: the town is not loaded yet
    page.evaluate("([x, z]) => { const p = __VH.PLAYER.body.position; p.set(x, __VH.world2.heightAt(x, z) + 1.22, z); __VH.world2.prime(x, z); }", spawn)
    page.evaluate(tc.READY, 'capeside')
    info['shown'] = page.evaluate(around, spawn)
    rows = page.evaluate(AUDIT)
    ctx.close()
    ok = all(r.get('outside', 0) == 0 for r in rows) and not errors
    return tc.gate('BK4', ok, dict(profile=profile, counts=info, meshes=rows, errors=errors[:3]))


def bk5(pages, profile, a):
    ok, out = True, {}
    ctx, page, errors = pages.open(profile, '?world=2&town=capeside')
    off = page.evaluate("({diag: !!window.__diag, box: !!document.getElementById('frame-diag')})")
    ok &= not off['diag'] and not off['box'] and not errors
    ctx.close()
    ctx, page, errors = pages.open(profile, '?world=2&town=capeside&diag=1')
    page.evaluate('if (!window.__diag) throw Error("no diag"); for (let i = 0; i < 45; i++) S.tick(40)')
    d = page.evaluate('__diag.snapshot()')
    good = d['probes'] >= 3 and d['blackFrames'] == 0 and d['nanFrames'] == 0 and d['glErrors'] == 0 and d['rows'][-1][3] > 5
    # Forced fault: a NaN material and a black canvas must be counted.
    page.evaluate("""() => { const {THREE: T, scene, camera} = __VH;
        const m = new T.Mesh(new T.PlaneGeometry(3, 3), new T.ShaderMaterial({uniforms: {z: {value: 0}}, side: 2, depthTest: false,
            vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
            fragmentShader: 'uniform float z; void main() { gl_FragColor = vec4(vec3(z / z), 1.0); }'}));
        m.name = 'BK5 fault'; m.frustumCulled = false; m.renderOrder = 1e6; scene.add(m); for (let i = 0; i < 25; i++) S.tick(40); scene.remove(m); }""")
    f = page.evaluate('__diag.snapshot()')
    good &= f['blackFrames'] >= 2 and (f['nanFrames'] >= 2 or not d['postFX'])
    out['diag'] = {k: d[k] for k in ('frames', 'probes', 'blackFrames', 'nanFrames', 'glErrors', 'loseContext', 'gpuTimer', 'probeMs', 'town')}
    out['fault'] = {k: f[k] for k in ('blackFrames', 'nanFrames', 'lastBlack')}
    if a.shots:
        page.screenshot(path=str(Path(a.shots, f'{profile}-BK5-diag.png')))
    ok &= good and not errors
    ctx.close()
    want = {99: 'visible 0', 163: 'bodies 0', 291: 'culled 0', 547: 'atlas 1', 1059: 'instanced visible 1'}
    for fx in want:
        ctx, page, errors = pages.open(profile, f'?world=2&town=capeside&townfx={fx}')
        r = page.evaluate("""() => { S.draw(); const t = __VH.world2.town, c = t.group.children, m = c.filter(o => o.isInstancedMesh), M = m[0].material;
            const map = M.map || M.uniforms.map.value;
            return {fx: t.fx, visible: c.filter(o => o.visible).length, meshes: m.length, instances: m.reduce((s, o) => s + o.count, 0), buildings: t.plan.buildings.length,
                bodies: t.stats.live, culled: c.filter(o => o.frustumCulled).length, atlas: map.image.width, glError: __VH.renderer.getContext().getError()}; }""")
        good = r['fx'] == fx and not r['glError'] and not errors
        good &= {99: r['visible'] == 0 and r['bodies'] > 0, 163: r['bodies'] == 0 and r['visible'] > 1, 291: r['culled'] == 0, 547: r['atlas'] == 1,
                 1059: r['meshes'] == 1 and r['visible'] == 1 and abs(r['instances'] - r['buildings'] / 4) <= 1}[fx]
        ok &= good
        out[want[fx]] = r
        ctx.close()
    return tc.gate('BK5', ok, dict(profile=profile, off=off, **out))


def bk6(pages, profile, a):
    """Interleaved rounds of the same poses: base (main's town.js and index.js), head, head with townfx 3."""
    sides = dict(base=dict(town=a.base, index=a.base, q=''), head=dict(q=''), fx3=dict(q='&townfx=3'))
    opened, poses = {}, None
    for k, v in sides.items():
        opened[k] = pages.open(profile, '?world=2&town=capeside' + v['q'], town=v.get('town'), index=v.get('index'))
        if poses is None:
            p = opened[k][1].evaluate(tc.POSES, 'capeside')
            poses = [p['street'][:5], p['church'][:5], p['aerial'][:5]]
    ms = {k: [[] for _ in poses] for k in sides}
    last = {}
    for r in range(a.rounds):
        for k in (list(sides) if r % 2 else list(sides)[::-1]):
            last[k] = opened[k][1].evaluate(COST, [poses, 10])
            for i, row in enumerate(last[k]):
                ms[k][i] += row.pop('ms')
    med = {k: [round(statistics.median(x), 2) for x in v] for k, v in ms.items()}
    ratio = sum(med['head']) / sum(med['base'])
    errors = [e for o in opened.values() for e in o[2]]
    for o in opened.values():
        o[0].close()
    # programs/geometries also vary between two loads of main (async car and character models): reported only.
    same = all(all(h[k] == b[k] for k in ('calls', 'triangles')) for h, b in zip(last['head'], last['base']))
    return tc.gate('BK6', ratio <= 1.05 and same and not errors, dict(profile=profile, medianMs=med, headOverBase=round(ratio, 3),
                   fx35OverFx3=round(sum(med['head']) / sum(med['fx3']), 3), counts=last, errors=errors[:3]))


GATES = dict(bk2=bk2, bk3=bk3, bk4=bk4, bk5=bk5, bk6=bk6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only')
    ap.add_argument('--town-js')
    ap.add_argument('--base', default=BASE)
    ap.add_argument('--shots')
    ap.add_argument('--span', default='0-60', help='BK3 seconds of the drive (parts can run in parallel)')
    ap.add_argument('--rounds', type=int, default=6)
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    if a.shots:
        Path(a.shots).mkdir(parents=True, exist_ok=True)
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = tc.launch(pw)
        pages, passed = Pages(browser, f'http://127.0.0.1:{server.server_port}/index.html'), True
        for profile in a.profiles or ['PHONE_MED']:
            for g in (a.only.split(',') if a.only else GATES):
                passed &= GATES[g](pages, profile, a)
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
